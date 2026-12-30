import pg, { Client, type PoolClient, type QueryResult } from "pg";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { logger } from "../../utils/logger.js";
import { sign } from "../../utils/encryption/hmac_sha256.js";
import { sendSafeHttpRequest } from "../safe-http-sender.js";
import {
  decryptSecret,
  ENCRYPTION_KEY_BYTES,
} from "../../utils/encryption/aes-256-gcm.js";
const { Pool } = pg;

export const MAX_WORKER_CONCURRENCY =
  Number(process.env.WORKER_CONCURRENCY)! ?? 20;
export const WORKER_POLL_INTERVAL_MS =
  Number(process.env.WORKER_POLL_INTERVAL_MS)! ?? 1000;
export const WORKER_HEARTBEAT_INTERVAL_MS =
  Number(process.env.WORKER_HEARTBEAT_INTERVAL_MS)! ?? 30000;
export const WORKER_SHUTDOWN_TIMEOUT_MS =
  Number(process.env.WORKER_SHUTDOWN_TIMEOUT_MS!) ?? 15000;
export const RETENTION_DAYS = Number(process.env.RETENTION_DAYS!) ?? 15000;

export interface DBClient {
  query: (
    sql: string,
    values?: (string | number | boolean | Date | null)[],
  ) => Promise<QueryResult<any[]>>;
  disconnect: () => Promise<void>;
}

interface claimedJobTypes {
  delivery_id: string;
  tenant_id: string;
  status: "pending" | "in_progress" | "success" | "dead";
  endpoint_id: string;
  attempt_count: number;
  max_attempts: number;
  next_attempt_at: string;
  event_id: string;
  event_type: string;
  payload: string;
  event_created_at: string;
}

interface EndpointesdataTypes {
  id: string;
  url: string;
  signing_secret_enc: string;
  status: "active" | "disabled";
}

interface FailureDetails {
  isRetryable: boolean;
  started_at: Date;
  duration_ms: number;
  response_status: number | null;
  response_body_snippet: string | null;
  error_type: string;
  error_message: string;
}

const shutdownController = new AbortController();
const jobAbortController = new AbortController();
let interval: NodeJS.Timeout | null;
let sweeperInterval: NodeJS.Timeout | null;
let CleanupInterval: NodeJS.Timeout | null;
const activeJobs = new Set<Promise<void>>();
const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

// DB connection
const pool = new Pool({
  connectionString: process.env.DATABASE_URL!,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

async function connectToDatabase() {
  async function withTransaction<T>(
    fn: (client: PoolClient) => Promise<T>,
  ): Promise<T> {
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const result = await fn(client);
      await client.query("COMMIT");
      return result;
    } catch (error) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        logger.error({ rollbackError }, "Rollback failed");
      }
      throw error;
    } finally {
      client.release(); // always give the connection back
    }
  }

  logger.info(`[Worker] Database initialized`);
  return {
    query: async <T extends QueryResult = any>(
      sql: string,
      values?: (string | number | boolean | Date | null)[],
    ): Promise<QueryResult<T[]>> =>
      withTransaction((client: Client) => client.query(sql, values)),
    disconnect: async (): Promise<void> => {
      await pool.end();
    },
  };
}

// Helper: Resolves immediately if aborted, otherwise resolves on 'abort' event without leaking listeners
function waitForShutdown(signal: AbortSignal): Promise<void> {
  if (signal.aborted) return Promise.resolve();

  return new Promise((resolve) => {
    const onAbort = () => resolve();
    signal.addEventListener("abort", onAbort, { once: true });
  });
}

//heartBeat log and lease sweep
function startHeartbeat() {
  interval = setInterval(() => {
    logger.info(
      {
        active_jobs: activeJobs.size,
        concurrency: MAX_WORKER_CONCURRENCY,
        shutting_down: shutdownController.signal.aborted,
      },
      `Heartbeat log after ${Math.floor(WORKER_HEARTBEAT_INTERVAL_MS / 1000)} sec.`,
    );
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

function startLeaseSweeper(db: DBClient) {
  void recoverExpiredJobs(db);
  sweeperInterval = setInterval(() => {
    void recoverExpiredJobs(db);
  }, 15000);
}

function stopLeaseSweeper() {
  if (sweeperInterval) {
    clearInterval(sweeperInterval);
    sweeperInterval = null;
  }
}

function startCleanupSweeper(db: DBClient) {
  void cleanupExpiredData(db);
  CleanupInterval = setInterval(() => {
    void cleanupExpiredData(db);
  },  TWENTY_FOUR_HOURS_MS);
}

function stopCleanupSweeper() {
  if (CleanupInterval) {
    clearInterval(CleanupInterval);
    CleanupInterval = null;
  }
}

// Drains active jobs with a strict 15-second deadline
async function drainActiveJobsWithTimeout(timeoutMs: number) {
  if (activeJobs.size === 0) return true;

  logger.info(
    { ms: timeoutMs, activeJobs: activeJobs.size },
    `Shutdown initiated. Waiting up to ${timeoutMs / 1000}s for ${activeJobs.size} active jobs...`,
  );

  let timeoutId: NodeJS.Timeout | undefined;
  const timeOutPromise = new Promise((_, reject) => {
    timeoutId = setTimeout(() => {
      reject(new Error("SHUTDOWN_TIMEOUT"));
    }, timeoutMs);
  });

  try {
    await Promise.race([Promise.allSettled(activeJobs), timeOutPromise]);
    logger.info(
      { activeJobs: activeJobs.size },
      "All active jobs drained gracefully.",
    );
    return true;
  } catch (error: any) {
    if (error.message === "SHUTDOWN_TIMEOUT") {
      logger.warn(
        { ms: timeoutMs, activeJobs: activeJobs.size },
        `Shutdown timed out after ${timeoutMs / 1000}s with ${activeJobs.size} jobs still running. Forcing exit.`,
      );
      // 1. Signal all running tasks to abort in-flight work
      jobAbortController.abort();
      return false;
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

// Safely claim one pending webhook delivery so that only one worker can process it at a time.
export async function processNextJob(db: DBClient) {
  let query = `WITH next_job AS (SELECT id , event_id
    FROM deliveries
    WHERE status = 'pending' AND (next_attempt_at IS NULL OR next_attempt_at <= NOW())
    ORDER BY COALESCE(next_attempt_at, created_at) ASC
    LIMIT $1
    FOR UPDATE SKIP LOCKED )
    UPDATE deliveries d SET status = 'in_progress' , attempt_count = d.attempt_count + 1 ,
    next_attempt_at = NOW() + INTERVAL '60 seconds', updated_at = NOW() 
    FROM next_job nj
    INNER JOIN events e ON e.id = nj.event_id
    WHERE d.id = nj.id
    RETURNING d.id delivery_id, d.tenant_id, d.status, d.endpoint_id, d.attempt_count , d.max_attempts , d.next_attempt_at , e.id event_id , e.event_type , e.payload , e.created_at event_created_at;`;

  if (shutdownController.signal.aborted) return null;
  const limit = Math.min(10, MAX_WORKER_CONCURRENCY - activeJobs.size);

  const { rows } = await db.query(query, [limit]);

  if (!rows || rows.length === 0) {
    return null;
  }

  return (rows as unknown as claimedJobTypes[]) ?? null;
}

async function recoverExpiredJobs(db: DBClient) {
  const query = `
    UPDATE deliveries
    SET
      status = CASE
        WHEN attempt_count < max_attempts THEN 'pending'
        ELSE 'dead'
      END,
      next_attempt_at = CASE
        WHEN attempt_count < max_attempts THEN NOW()
        ELSE NULL
      END,
      last_error = 'Worker lease expired while in_progress',
      updated_at = NOW()
    WHERE status = 'in_progress'
      AND next_attempt_at < NOW() - INTERVAL '2 minutes';
  `;

  const { rowCount } = await db.query(query);
  if (rowCount && rowCount > 0) {
    logger.warn(`[Worker] Recovered ${rowCount} expired in_progress jobs`);
  }
  return;
}

export async function cleanupExpiredData(db: DBClient) {
  let query = `
  WITH batch AS (
  SELECT id FROM events e
  WHERE e.created_at < NOW() - ($1::int * INTERVAL '1 day')
    AND NOT EXISTS (
      SELECT 1 FROM deliveries d
      WHERE d.event_id = e.id AND d.status IN ('pending', 'in_progress')
    )
  ORDER BY e.created_at
  LIMIT 1000
  FOR UPDATE SKIP LOCKED
)
DELETE FROM events WHERE id IN (SELECT id FROM batch);`;

  let totalEvents = 0;
  while (!shutdownController.signal.aborted) {
    const { rowCount } = await db.query(query, [RETENTION_DAYS]);
    totalEvents += rowCount ?? 0;
    if (rowCount ?? 0 < 10) break;
  }

  const sessions = await db.query(
    "DELETE FROM sessions WHERE expires_at < NOW()",
  );
  if (totalEvents > 0 || (sessions.rowCount ?? 0) > 0) {
    logger.info(
      { events: totalEvents, sessions: sessions.rowCount },
      "[Worker] Retention cleanup finished",
    );
  }
}

export function calculateBackoffMS(
  attempt: number,
  baseDelayMs: number = 30000,
  maxDelayMs: number = 3600000,
) {
  const exponentialDelay = Math.min(
    maxDelayMs,
    baseDelayMs * Math.pow(2, attempt - 1),
  );

  const jitteredDelay = exponentialDelay * (0.8 + Math.random() * 0.4);
  return Math.floor(Math.min(maxDelayMs, jitteredDelay));
}

async function handleDeliveryFailure(
  db: DBClient,
  job: claimedJobTypes,
  details: FailureDetails,
) {
  const canRetry = job.attempt_count < job.max_attempts && details.isRetryable;
  const nextStatus = canRetry ? "pending" : "dead";
  const delayMs = canRetry ? calculateBackoffMS(job.attempt_count) : null;
  const responseBodySnippet = details.response_body_snippet
    ? details.response_body_snippet.slice(0, 2048)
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
    job.tenant_id,
    job.attempt_count,
    details.started_at,
    Math.round(details.duration_ms),
    details.response_status ?? null,
    responseBodySnippet,
    details.error_type,
    details.error_message,
  ]);

  return rows[0] ?? null;
}

async function MarkJobSuccess(
  db: DBClient,
  ...args: (string | number | boolean | Date | null)[]
) {
  const { rows } = await db.query(
    `WITH update_delivery AS (
      UPDATE deliveries SET status = 'succeeded', delivered_at = NOW() , updated_at = NOW()
      WHERE id = $1 AND tenant_id = $2 AND status = 'in_progress' AND attempt_count = $3
      RETURNING id , tenant_id , attempt_count
    )
    INSERT INTO delivery_attempts(tenant_id , delivery_id , attempt_number , started_at , duration_ms, response_status , response_body_snippet , error_type , error_message) SELECT tenant_id , id , attempt_count , $4 , $5 , $6 , $7 , null , null 
    FROM update_delivery
    RETURNING id;`,
    args,
  );

  return rows[0] ?? null;
}

// Executes a single job and cleans up its slot automatically
// : Promise<void>
function dispatchJob(db: DBClient, job: claimedJobTypes) {
  const startedMS = Date.now();
  const startedAtDate = new Date(startedMS);
  let result;
  const jobPromise = (async (): Promise<void> => {
    try {
      if (job.attempt_count > job.max_attempts) {
        await handleDeliveryFailure(db, job, {
          isRetryable: false,
          started_at: startedAtDate,
          duration_ms: Date.now() - startedMS,
          response_status: null,
          response_body_snippet: null,
          error_type: "crash_limit",
          error_message: "Limit has reached!",
        });

        return;
      }
      logger.info(
        { job_id: job.delivery_id },
        `[Job ${job.delivery_id}] Started (Active: ${activeJobs.size + 1}/${MAX_WORKER_CONCURRENCY})`,
      );

      // start performTask(payLoad of Job)
      if (!job.delivery_id || !job.endpoint_id) {
        throw new Error("job is probably null");
      }

      const { rows } = await pool.query(
        `SELECT id , url , signing_secret_enc , status
        FROM endpoints
        WHERE id = $1 AND tenant_id = $2 AND status = 'active'
        ORDER BY created_at ASC
        LIMIT 1`,
        [job.endpoint_id, job.tenant_id],
      );

      if (!rows || rows.length === 0) {
        throw new Error(
          `Endpoint ${job.endpoint_id} not found or inactive for tenant ${job.tenant_id}`,
        );
      }

      const firstEntry = rows[0] as EndpointesdataTypes;

      const payLoad = {
        id: job.event_id,
        type: job.event_type,
        data: job.payload,
        created_at: job.event_created_at,
      };

      const signing_secret_enc = JSON.parse(firstEntry.signing_secret_enc);

      const decrypt_secret = decryptSecret(
        signing_secret_enc,
        ENCRYPTION_KEY_BYTES,
      );

      const timestamp = Math.floor(startedMS / 1000);

      const signature = sign(
        decrypt_secret,
        `${timestamp}`,
        Buffer.from(JSON.stringify(payLoad)),
      );

      if (!signature) {
        throw new Error(
          `Failed to generate signature for job ${job.delivery_id}`,
        );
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
        signal: AbortSignal.any([
          jobAbortController.signal,
          AbortSignal.timeout(10_000),
        ]),
      });

      if (!result) {
        throw new Error(
          `Failed to send HTTP request for job ${job.delivery_id}`,
        );
      }

      // Mark as complete

      if (result.ok) {
        const response = await MarkJobSuccess(
          db,
          job.delivery_id,
          job.tenant_id,
          job.attempt_count,
          startedAtDate,
          result.durationMs,
          result.status,
          result.snippet,
        );

        result.ok &&
          logger.info(
            { job_id: job.delivery_id, attempt_id: response },
            `[Job ${job.delivery_id}] Attempt recorded successfully`,
          );
      } else {
        const response = await handleDeliveryFailure(db, job, {
          isRetryable: true,
          started_at: startedAtDate,
          duration_ms: result.durationMs,
          response_status: result.status,
          response_body_snippet: result.snippet,
          error_type: result.errorType!,
          error_message: result.errorMessage!,
        });

        response &&
          logger.warn(
            { failureHandleData: response },
            `[Job ${job.delivery_id}] Failure attempt recorded (retryable=${true})`,
          );
      }
    } catch (error: unknown) {
      logger.error({ error }, `[Job ${job.delivery_id}] Failed`);
      // Handle error jobs

      const durationMs = Date.now() - startedMS;
      const errorMessage =
        error instanceof Error ? error.message : String(error);

      const isPermanentConfigError =
        errorMessage.includes("not found or inactive") ||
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
      } catch (dbError) {
        logger.error(
          { dbError, job_id: job.delivery_id },
          `[Job ${job.delivery_id}] Failed to record failure in database`,
        );
      }
    }
  })().finally(() => {
    // cleaning up the slot
    activeJobs.delete(jobPromise);
  });

  activeJobs.add(jobPromise);
}

async function startWorkerLoop(db: DBClient) {
  logger.info({ concurrency: MAX_WORKER_CONCURRENCY }, "Worker started");
  startHeartbeat();
  startLeaseSweeper(db);
  startCleanupSweeper(db)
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
      } else {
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
        } else {
          await interruptibleSleep;
        }
      }
    } catch (fatalLoopError: any) {
      // Ignore AbortError caused by shutdown signal waking up sleep()
      if (fatalLoopError.name === "AbortError") break;
      logger.error(
        { fatalLoopError: fatalLoopError.message },
        `Worker loop error`,
      );
      // Interruptible error backoff
      try {
        await sleep(5000, null, { signal: shutdownController.signal });
      } catch (backoffErr: any) {
        if (backoffErr.name === "AbortError") break;
      }
    }
  }
}

async function main() {
  // DB connection
  let db: DBClient | null = null;

  // Graceful Shutdown Listeners
  process.on("SIGTERM", () => {
    if (shutdownController.signal.aborted) return;
    logger.info("SIGTERM received. Finishing current job...");
    shutdownController.abort();
  });

  process.on("SIGINT", () => {
    if (shutdownController.signal.aborted) return;
    logger.info("SIGINT received. Finishing current job...");
    shutdownController.abort();
  });

  // start the worker loop
  try {
    db = await connectToDatabase();
    await startWorkerLoop(db);
  } catch (error) {
    logger.error(error, "Worker startup failed");
  } finally {
    logger.info("[Worker] shut down cleanly.");

    // Graceful shutdown: wait for all in-flight jobs to settle
    logger.info(
      { activeJobs: activeJobs.size },
      `Shutdown initiated. Waiting for ${activeJobs.size} active jobs to finish...`,
    );
    stopHeartBeat();
    db && stopLeaseSweeper();
    db && stopCleanupSweeper();

    // Graceful shutdown drain
    const drainedCleanly = await drainActiveJobsWithTimeout(
      WORKER_SHUTDOWN_TIMEOUT_MS,
    );

    if (!drainedCleanly) {
      logger.error(
        { activeJobs: activeJobs.size },
        `Forcing immediate process exit with ${activeJobs.size} unfinished jobs.`,
      );
      process.exit(1); // Hard-kills any non-cooperative background promises
    }
    logger.info("All jobs finished. Disconnecting...");
    db && (await db.disconnect());
  }
}

// Importing the worker module in tests must not also launch a worker process.
if (
  process.argv[1] &&
  resolve(fileURLToPath(import.meta.url)) === resolve(process.argv[1])
) {
  void main();
}
