import pg, { Client } from "pg";
import { fileURLToPath } from "node:url";
import { setTimeout as sleep } from "node:timers/promises";
import { logger } from "../../utils/logger.js";
import { sign } from "../../utils/encryption/hmac_sha256.js";
import { sendSafeHttpRequest } from "../safe-http-sender.js";
import { decryptSecret } from "../../utils/encryption/aes-256-gcm.js";
const { Pool } = pg;
export const MAX_WORKER_CONCURRENCY = Number(process.env.WORKER_CONCURRENCY) || 20;
export const WORKER_POLL_INTERVAL_MS = Number(process.env.WORKER_POLL_INTERVAL_MS) || 1000;
export const WORKER_HEARTBEAT_INTERVAL_MS = Number(process.env.WORKER_HEARTBEAT_INTERVAL_MS) || 30000;
export const WORKER_SHUTDOWN_TIMEOUT_MS = Number(process.env.WORKER_SHUTDOWN_TIMEOUT_MS) || 15000;
const KEY = process.env.ENCRYPTION_KEY;
const shutdownController = new AbortController();
const jobAbortController = new AbortController();
let interval;
let sweeperInterval;
const activeJobs = new Set();
// DB connection
const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
});
async function connectToDatabase() {
    async function withTransaction(fn) {
        const client = await pool.connect();
        try {
            await client.query("BEGIN");
            const result = await fn(client);
            await client.query("COMMIT");
            return result;
        }
        catch (error) {
            try {
                await client.query("ROLLBACK");
            }
            catch (rollbackError) {
                logger.error({ rollbackError }, "Rollback failed");
            }
            throw error;
        }
        finally {
            client.release(); // always give the connection back
        }
    }
    logger.info(`[Worker] Database initialized`);
    return {
        query: async (sql, values) => withTransaction((client) => client.query(sql, values)),
        disconnect: async () => {
            await pool.end();
        },
    };
}
// Helper: Resolves immediately if aborted, otherwise resolves on 'abort' event without leaking listeners
function waitForShutdown(signal) {
    if (signal.aborted)
        return Promise.resolve();
    return new Promise((resolve) => {
        const onAbort = () => resolve();
        signal.addEventListener("abort", onAbort, { once: true });
    });
}
//heartBeat log and lease sweep
function startHeartbeat() {
    interval = setInterval(() => {
        logger.info({
            active_jobs: activeJobs.size,
            concurrency: MAX_WORKER_CONCURRENCY,
            shutting_down: shutdownController.signal.aborted,
        }, `Heartbeat log after ${Math.floor(WORKER_HEARTBEAT_INTERVAL_MS / 1000)} sec.`);
    }, WORKER_HEARTBEAT_INTERVAL_MS);
    interval.unref(); // Allow the process to exit if this is the only active timer
}
function stopHeartBeat() {
    if (interval) {
        clearInterval(interval);
        interval = null;
        logger.info("Heartbeat is going to be stop.");
    }
}
function startLeaseSweeper(db) {
    void recoverExpiredJobs(db);
    sweeperInterval = setInterval(() => {
        void recoverExpiredJobs(db);
    }, 60000);
}
function stopLeaseSweeper() {
    if (sweeperInterval) {
        clearInterval(sweeperInterval);
        sweeperInterval = null;
    }
}
// Drains active jobs with a strict 15-second deadline
async function drainActiveJobsWithTimeout(timeoutMs) {
    if (activeJobs.size === 0)
        return true;
    logger.info({ ms: timeoutMs, activeJobs: activeJobs.size }, `Shutdown initiated. Waiting up to ${timeoutMs / 1000}s for ${activeJobs.size} active jobs...`);
    let timeoutId;
    const timeOutPromise = new Promise((_, reject) => {
        timeoutId = setTimeout(() => {
            reject(new Error("SHUTDOWN_TIMEOUT"));
        }, timeoutMs);
    });
    try {
        await Promise.race([Promise.allSettled(activeJobs), timeOutPromise]);
        logger.info({ activeJobs: activeJobs.size }, "All active jobs drained gracefully.");
        return true;
    }
    catch (error) {
        if (error.message === "SHUTDOWN_TIMEOUT") {
            logger.warn({ ms: timeoutMs, activeJobs: activeJobs.size }, `Shutdown timed out after ${timeoutMs / 1000}s with ${activeJobs.size} jobs still running. Forcing exit.`);
            // 1. Signal all running tasks to abort in-flight work
            jobAbortController.abort();
            return false;
        }
        throw error;
    }
    finally {
        clearTimeout(timeoutId);
    }
}
// Safely claim one pending webhook delivery so that only one worker can process it at a time.
export async function processNextJob(db) {
    let query = `WITH next_job AS (SELECT id , event_id
    FROM deliveries
    WHERE (status = 'pending' OR (status = 'in_progress' AND next_attempt_at <= NOW())) AND (next_attempt_at IS NULL OR next_attempt_at <= NOW())
    ORDER BY COALESCE(next_attempt_at, created_at) ASC
    LIMIT $1
    FOR UPDATE SKIP LOCKED )
    UPDATE deliveries d SET status = 'in_progress' , attempt_count = d.attempt_count + 1 ,
    next_attempt_at = NOW() + INTERVAL '60 seconds', updated_at = NOW() 
    FROM next_job nj
    INNER JOIN events e ON e.id = nj.event_id
    WHERE d.id = nj.id
    RETURNING d.id delivery_id, d.tenant_id, d.status, d.endpoint_id, d.attempt_count , d.max_attempts , d.next_attempt_at , e.id event_id , e.event_type , e.payload , e.created_at event_created_at;`;
    if (shutdownController.signal.aborted)
        return null;
    const limit = Math.min(10, MAX_WORKER_CONCURRENCY - activeJobs.size);
    const { rows } = await db.query(query, [limit]);
    if (!rows || rows.length === 0) {
        return null;
    }
    return rows ?? null;
}
async function recoverExpiredJobs(db) {
    const query = `
    UPDATE deliveries
    SET 
      status = CASE 
        WHEN attempt_count < max_attempts THEN 'pending' 
        ELSE 'dead' 
      END,
      last_error = 'Worker lease expired while in_progress',
      updated_at = NOW()
    WHERE status = 'in_progress'
      AND updated_at < NOW() - INTERVAL '2 minutes';
  `;
    const { rowCount } = await db.query(query);
    if (rowCount && rowCount > 0) {
        logger.warn(`[Worker] Recovered ${rowCount} expired in_progress jobs`);
    }
}
export function calculateBackoffMS(attempt, baseDelayMs = 30000, maxDelayMs = 3600000) {
    const exponentialDelay = Math.min(maxDelayMs, baseDelayMs * Math.pow(2, attempt - 1));
    return Math.floor(exponentialDelay * (0.8 + Math.random() * 0.4));
}
async function handleDeliveryFailure(db, job, details) {
    const canRetry = job.attempt_count < job.max_attempts && details.isRetryable;
    const nextStatus = canRetry ? "pending" : "dead";
    const delayMs = canRetry ? calculateBackoffMS(job.attempt_count) : null;
    const responseBodySnippet = details.response_body_snippet
        ? details.response_body_snippet.slice(0, 1000)
        : null;
    const query = `WITH updated_job AS (UPDATE deliveries 
    SET status = $1,
    last_error = $2, 
    next_attempt_at = CASE 
        WHEN $3::BIGINT IS NOT NULL THEN NOW() + ($3::BIGINT * INTERVAL '1 millisecond')
        ELSE NULL
    END,
        updated_at = NOW()
    WHERE id = $4 AND tenant_id = $5 AND status = 'in_progress' AND attempt_count = $6
    RETURNING id , tenant_id , attempt_count)
    INSERT INTO delivery_attempts(
      tenant_id,
      delivery_id,
      attempt_number,
      started_at,
      duration_ms,
      response_status,
      response_body_snippet,
      error_type,
      error_message
    ) SELECT 
     tenant_id,
     id,
     attempt_count,
     $7,
     $8,
     $9,
     $10,
     $11,
     $12
     FROM updated_job
     RETURNING response_status  ,response_body_snippet, error_type , error_message`;
    const last_error = `${details.error_type} : ${details.error_message.slice(0, 300)}`;
    const { rows } = await db.query(query, [
        nextStatus,
        last_error,
        delayMs,
        job.delivery_id,
        job.attempt_count,
        job.tenant_id,
        details.started_at,
        Math.round(details.duration_ms),
        details.response_status ?? null,
        responseBodySnippet,
        details.error_type,
        details.error_message,
    ]);
    return rows[0] ?? null;
}
async function MarkJobSuccess(db, ...args) {
    const { rows } = await db.query(`WITH update_delivery AS (
      UPDATE deliveries SET status = 'succeeded', delivered_at = NOW() , updated_at = NOW()
      WHERE id = $1 AND tenant_id = $2 AND status = 'in_progress' AND attempt_count = $3
      RETURNING id , tenant_id , attempt_count
    )
    INSERT INTO delivery_attempts(tenant_id , delivery_id , attempt_number , started_at , duration_ms, response_status , response_body_snippet , error_type , error_message) SELECT tenant_id , id , attempt_count , $4 , $5 , $6 , $7 , null , null 
    FROM update_delivery
    RETURNING id;`, args);
    return rows[0] ?? null;
}
// Executes a single job and cleans up its slot automatically
// : Promise<void>
function dispatchJob(db, job) {
    const startedMS = Date.now();
    const startedAtDate = new Date(startedMS);
    let result;
    const jobPromise = (async () => {
        try {
            if (job.attempt_count > job.max_attempts) {
                await handleDeliveryFailure(db, job, {
                    isRetryable: false,
                    started_at: startedAtDate,
                    duration_ms: performance.now() - startedMS,
                    response_status: 400,
                    response_body_snippet: null,
                    error_type: "crash_limit",
                    error_message: "Limit has reached!",
                });
            }
            logger.info({ job_id: job.delivery_id }, `[Job ${job.delivery_id}] Started (Active: ${activeJobs.size + 1}/${MAX_WORKER_CONCURRENCY})`);
            // start performTask(payLoad of Job)
            if (!job.delivery_id || !job.endpoint_id) {
                throw new Error("job is probably null");
            }
            const { rows } = await pool.query(`SELECT id , url , signing_secret_enc , status
        FROM endpoints
        WHERE id = $1 AND tenant_id = $2 AND status = 'active'
        ORDER BY created_at ASC
        LIMIT 1`, [job.endpoint_id, job.tenant_id]);
            if (!rows || rows.length === 0) {
                throw new Error(`Endpoint ${job.endpoint_id} not found or inactive for tenant ${job.tenant_id}`);
            }
            const firstEntry = rows[0];
            const payLoad = {
                id: job.event_id,
                type: job.event_type,
                data: job.payload,
                created_at: job.event_created_at,
            };
            const signing_secret_enc = JSON.parse(firstEntry.signing_secret_enc);
            const decrypt_secret = decryptSecret(signing_secret_enc, Buffer.from(KEY));
            const signature = sign(decrypt_secret, `${startedAtDate}`, Buffer.from(JSON.stringify(payLoad)));
            if (!signature) {
                throw new Error(`Failed to generate signature for job ${job.delivery_id}`);
            }
            result = await sendSafeHttpRequest(firstEntry.url, {
                method: "POST",
                headers: {
                    "User-Agent": "Hookrelay/1.0",
                    "Content-Type": "application/json",
                    "Hookrelay-Event-Id": `${job.event_id}`,
                    "Hookrelay-Delivery-Id": `${job.delivery_id}`,
                    "Hookrelay-Event-Type": `${job.event_type}`,
                    "Hookrelay-Attempt": `${job.attempt_count}`,
                    "X-HookRelay-Signature": signature,
                },
                body: JSON.stringify(payLoad),
                signal: jobAbortController.signal,
            });
            if (!result) {
                throw new Error(`Failed to send HTTP request for job ${job.delivery_id}`);
            }
            // Mark as complete
            if (result.ok) {
                const response = await MarkJobSuccess(db, job.delivery_id, job.tenant_id, job.attempt_count, startedAtDate, result.durationMs, result.status, result.snippet);
                result.ok &&
                    logger.info({ job_id: job.delivery_id, attempt_id: response }, `[Job ${job.delivery_id}] Attempt recorded successfully`);
            }
            else {
                const retry = !(result.status >= 200 && result.status < 300) || true;
                const response = await handleDeliveryFailure(db, job, {
                    isRetryable: retry,
                    started_at: startedAtDate,
                    duration_ms: result.durationMs,
                    response_status: result.status,
                    response_body_snippet: result.snippet,
                    error_type: result.errorType,
                    error_message: result.errorMessage,
                });
                response &&
                    logger.info({ failureHandleData: response }, `[Job ${job.delivery_id}] Failure attempt recorded (retryable=${retry})`);
            }
        }
        catch (error) {
            logger.error({ error }, `[Job ${job.delivery_id}] Failed`);
            // Handle error jobs
            const durationMs = Date.now() - startedMS;
            const errorMessage = error instanceof Error ? error.message : String(error);
            const isPermanentConfigError = errorMessage.includes("not found or inactive") ||
                errorMessage.includes("Failed to generate signature") ||
                errorMessage.includes("job is probably null");
            // Fix #3: Nested try/catch prevents UnhandledPromiseRejection if DB is down
            try {
                await handleDeliveryFailure(db, job, {
                    isRetryable: !isPermanentConfigError,
                    started_at: startedAtDate, // Fix #2
                    duration_ms: durationMs,
                    response_status: null,
                    response_body_snippet: null,
                    error_type: isPermanentConfigError
                        ? "CONFIGURATION_ERROR"
                        : "INTERNAL_ERROR",
                    error_message: errorMessage,
                });
            }
            catch (dbError) {
                logger.error({ dbError, job_id: job.delivery_id }, `[Job ${job.delivery_id}] Failed to record failure in database`);
            }
        }
    })().finally(() => {
        // cleaning up the slot
        activeJobs.delete(jobPromise);
    });
    activeJobs.add(jobPromise);
}
async function startWorkerLoop(db) {
    logger.info({ concurrency: MAX_WORKER_CONCURRENCY }, "Worker started");
    startHeartbeat();
    startLeaseSweeper(db);
    while (!shutdownController.signal.aborted) {
        try {
            // 1. Check available concurrency
            if (activeJobs.size >= MAX_WORKER_CONCURRENCY) {
                // Wait until at least one running job finishes to free a slot
                await Promise.race([
                    ...activeJobs,
                    waitForShutdown(shutdownController.signal),
                ]);
                continue;
            }
            const hadWorks = await processNextJob(db);
            if (hadWorks) {
                for (let job of hadWorks) {
                    dispatchJob(db, job);
                }
            }
            else {
                // 4. Interruptible wait when there is no work
                const interruptibleSleep = sleep(WORKER_POLL_INTERVAL_MS, null, {
                    signal: shutdownController.signal,
                });
                // 4. Wait when there is no work
                if (activeJobs.size > 0) {
                    // Wake up early if a running job finishes OR when poll timer expires
                    await Promise.race([
                        interruptibleSleep,
                        ...activeJobs,
                        waitForShutdown(shutdownController.signal),
                    ]);
                }
                else {
                    await interruptibleSleep;
                }
            }
        }
        catch (fatalLoopError) {
            // Ignore AbortError caused by shutdown signal waking up sleep()
            if (fatalLoopError.name === "AbortError")
                break;
            logger.error({ fatalLoopError: fatalLoopError.message }, `Worker loop error`);
            // Interruptible error backoff
            try {
                await sleep(5000, null, { signal: shutdownController.signal });
            }
            catch (backoffErr) {
                if (backoffErr.name === "AbortError")
                    break;
            }
        }
    }
}
async function main() {
    // DB connection
    let db = null;
    // Graceful Shutdown Listeners
    process.on("SIGTERM", () => {
        if (shutdownController.signal.aborted)
            return;
        logger.info("SIGTERM received. Finishing current job...");
        shutdownController.abort();
    });
    process.on("SIGINT", () => {
        if (shutdownController.signal.aborted)
            return;
        logger.info("SIGINT received. Finishing current job...");
        shutdownController.abort();
    });
    // start the worker loop
    try {
        db = await connectToDatabase();
        await startWorkerLoop(db);
    }
    catch (error) {
        logger.error(error, "Worker startup failed");
    }
    finally {
        logger.info("[Worker] shut down cleanly.");
        // Graceful shutdown: wait for all in-flight jobs to settle
        logger.info({ activeJobs: activeJobs.size }, `Shutdown initiated. Waiting for ${activeJobs.size} active jobs to finish...`);
        stopHeartBeat();
        db && stopLeaseSweeper();
        // Graceful shutdown drain
        const drainedCleanly = await drainActiveJobsWithTimeout(WORKER_SHUTDOWN_TIMEOUT_MS);
        if (!drainedCleanly) {
            logger.error({ activeJobs: activeJobs.size }, `Forcing immediate process exit with ${activeJobs.size} unfinished jobs.`);
            process.exit(1); // Hard-kills any non-cooperative background promises
        }
        logger.info("All jobs finished. Disconnecting...");
        db && (await db.disconnect());
    }
}
// Importing the worker module in tests must not also launch a worker process.
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
    void main();
}
//# sourceMappingURL=worker.js.map