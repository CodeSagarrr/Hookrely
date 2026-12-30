import "dotenv/config";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Pool } from "pg";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { resolve } from "node:path";
import { generateSigningSecret } from "../utils/encryption/aes-256-gcm.js";
import { calculateBackoffMS } from "../services/workers/worker.js";
const databaseUrl = process.env.DATABASE_URL;
const encryptionKey = process.env.ENCRYPTION_KEY;
const port = Number(process.env.MOCK_RECEIVER_PORT) || 3000;
const receiverUrl = `http://127.0.0.1:${port}/webhook`;
const pool = databaseUrl ? new Pool({ connectionString: databaseUrl }) : null;
const workerEntry = resolve("src/services/workers/worker.ts");
const receiverEntry = resolve("tools/mock-reciever/src/server.ts");
const testTimeout = 90_000;
let receiver;
const tenantIds = [];
function waitForExit(child) {
    return new Promise((resolveExit) => {
        if (child.exitCode !== null || child.signalCode !== null)
            return resolveExit();
        child.once("exit", () => resolveExit());
    });
}
async function waitUntil(read, done) {
    const deadline = Date.now() + testTimeout;
    while (Date.now() < deadline) {
        const value = await read();
        if (done(value))
            return value;
        await delay(150);
    }
    throw new Error("Timed out waiting for worker state");
}
function startWorker(overrides = {}) {
    return spawn(process.execPath, ["--import", "tsx", workerEntry], {
        cwd: resolve("."),
        env: {
            ...process.env,
            WORKER_CONCURRENCY: "4",
            WORKER_POLL_INTERVAL_MS: "100",
            WORKER_HEARTBEAT_INTERVAL_MS: "1000",
            ...overrides,
        },
        stdio: "ignore",
    });
}
async function seedDeliveries(count, delayMs = 0) {
    if (!pool)
        throw new Error("DATABASE_URL is required for worker integration tests");
    if (!encryptionKey)
        throw new Error("ENCRYPTION_KEY is required for worker integration tests");
    const tenant = await pool.query("INSERT INTO tenants(tenantName) VALUES ($1) RETURNING id", [`vitest-worker-${crypto.randomUUID()}`]);
    const tenantId = tenant.rows[0].id;
    tenantIds.push(tenantId);
    const secret = generateSigningSecret();
    const endpoint = await pool.query(`INSERT INTO endpoints(tenant_id, url, description, signing_secret_enc)
     VALUES ($1, $2, $3, $4) RETURNING id`, [tenantId, `${receiverUrl}?delay=${delayMs}`, "Vitest mock receiver", JSON.stringify(secret.enc_key)]);
    const endpointId = endpoint.rows[0].id;
    const eventIds = [];
    for (let i = 0; i < count; i += 1) {
        const event = await pool.query(`INSERT INTO events(tenant_id, endpoint_id, event_type, payload)
       VALUES ($1, $2, $3, $4) RETURNING id`, [tenantId, endpointId, "worker.test", JSON.stringify({ index: i })]);
        eventIds.push(event.rows[0].id);
        await pool.query(`INSERT INTO deliveries(tenant_id, event_id, endpoint_id, max_attempts, next_attempt_at)
       VALUES ($1, $2, $3, 5, NOW())`, [tenantId, eventIds[i], endpointId]);
    }
    return { tenantId, eventIds };
}
async function stats() {
    const response = await fetch(`http://127.0.0.1:${port}/stats`);
    return (await response.json());
}
describe("worker", () => {
    beforeAll(async () => {
        if (!pool)
            return;
        receiver = spawn(process.execPath, ["--import", "tsx", receiverEntry], {
            cwd: resolve("."),
            env: { ...process.env, MOCK_RECEIVER_PORT: String(port) },
            stdio: "ignore",
        });
        await waitUntil(async () => fetch(`http://127.0.0.1:${port}/stats`).then((r) => r.ok).catch(() => false), Boolean);
    }, testTimeout);
    afterAll(async () => {
        for (const tenantId of tenantIds) {
            await pool?.query("DELETE FROM tenants WHERE id = $1", [tenantId]);
        }
        if (receiver?.exitCode === null) {
            receiver.kill("SIGTERM");
            await waitForExit(receiver);
        }
        await pool?.end();
    });
    it("keeps exponential backoff within its jitter bounds", () => {
        const random = Math.random;
        try {
            Math.random = () => 0;
            expect(calculateBackoffMS(1, 1000, 5000)).toBe(800);
            Math.random = () => 0.999999;
            expect(calculateBackoffMS(1, 1000, 5000)).toBeLessThanOrEqual(1200);
            expect(calculateBackoffMS(1, 1000, 5000)).toBeGreaterThanOrEqual(800);
            expect(calculateBackoffMS(20, 1000, 5000)).toBeLessThanOrEqual(6000);
            expect(calculateBackoffMS(20, 1000, 5000)).toBeGreaterThanOrEqual(4000);
        }
        finally {
            Math.random = random;
        }
    });
    it.skipIf(!pool)("delivers 200 events once across two worker processes", async () => {
        const { tenantId, eventIds } = await seedDeliveries(200);
        const workers = [startWorker(), startWorker()];
        try {
            await waitUntil(async () => {
                const result = await pool.query("SELECT status, count(*) FROM deliveries WHERE tenant_id = $1 GROUP BY status", [tenantId]);
                return result.rows.reduce((sum, row) => sum + (row.status === "succeeded" ? Number(row.count) : 0), 0);
            }, (successCount) => successCount === 200);
            const received = (await stats()).events ?? {};
            for (const eventId of eventIds)
                expect(received[eventId]).toBe(1);
        }
        finally {
            workers.forEach((worker) => worker.kill("SIGTERM"));
            await Promise.all(workers.map(waitForExit));
        }
    }, testTimeout);
    it.skipIf(!pool || process.platform === "win32")("recovers a delivery after a worker is killed", async () => {
        const { tenantId, eventIds: [eventId] } = await seedDeliveries(1, 10_000);
        const crashedWorker = startWorker({ WORKER_CONCURRENCY: "1" });
        try {
            const delivery = await waitUntil(async () => {
                const result = await pool.query("SELECT id, status FROM deliveries WHERE tenant_id = $1 LIMIT 1", [tenantId]);
                return result.rows[0];
            }, (row) => row?.status === "in_progress");
            crashedWorker.kill("SIGKILL");
            await waitForExit(crashedWorker);
            await pool.query("UPDATE deliveries SET updated_at = NOW() - INTERVAL '3 minutes' WHERE id = $1", [delivery.id]);
            const replacement = startWorker({ WORKER_CONCURRENCY: "1" });
            try {
                await waitUntil(async () => pool.query("SELECT status, attempt_count FROM deliveries WHERE id = $1", [delivery.id]).then((result) => result.rows[0]), (row) => row?.status === "succeeded");
            }
            finally {
                replacement.kill("SIGTERM");
                await waitForExit(replacement);
            }
            expect((await stats()).events?.[eventId]).toBeGreaterThanOrEqual(1);
        }
        finally {
            if (crashedWorker.exitCode === null)
                crashedWorker.kill("SIGKILL");
        }
    }, testTimeout);
});
//# sourceMappingURL=worker.test.js.map