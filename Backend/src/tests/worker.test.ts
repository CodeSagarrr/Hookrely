import "dotenv/config";
import { afterAll, beforeAll, expect, it } from "vitest";
import { Pool } from "pg";
import { spawn, type ChildProcess } from "node:child_process";
import { createServer } from "node:net";
import { setTimeout as delay } from "node:timers/promises";
import { resolve } from "node:path";
import { generateSigningSecret } from "../utils/encryption/aes-256-gcm.js";

const databaseUrl = process.env.DATABASE_URL;
const keep_test_data = process.env.KEEP_TEST_DATA;
const pool = databaseUrl ? new Pool({ connectionString: databaseUrl }) : null;
let receiverPort = 0;
let receiverOrigin = "";
const receiverEntry = resolve("tools/mock-reciever/src/server.ts");
const workerEntry = resolve("src/services/workers/worker.ts");
const timeoutMs = 45_000;

let receiver: ChildProcess | undefined;
const seededTenantIds: string[] = [];

async function waitUntil<T>(
  read: () => Promise<T>,
  predicate: (value: T) => boolean,
  timeoutDetails?: () => Promise<string>,
): Promise<T> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const value = await read();
    if (predicate(value)) return value;
    await delay(150);
  }
  const details = timeoutDetails ? await timeoutDetails() : "";
  throw new Error(
    `Timed out after ${timeoutMs}ms waiting for deliveries. ${details}`,
  );
}

function waitForExit(child: ChildProcess): Promise<void> {
  return new Promise((resolveExit) => {
    if (child.exitCode !== null || child.signalCode !== null)
      return resolveExit();
    child.once("exit", () => resolveExit());
  });
}

async function findAvailablePort(): Promise<number> {
  const server = createServer();
  await new Promise<void>((resolveListen, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolveListen);
  });
  const address = server.address();
  if (!address || typeof address === "string")
    throw new Error("Could not reserve a receiver port");
  const port = address.port;
  await new Promise<void>((resolveClose, reject) =>
    server.close((error) => (error ? reject(error) : resolveClose())),
  );
  return port;
}

function startWorker(concurrency = 10): {
  child: ChildProcess;
  logs: () => string;
} {
  const child = spawn(process.execPath, ["--import", "tsx", workerEntry], {
    cwd: resolve("."),
    env: {
      ...process.env,
      WORKER_CONCURRENCY: String(concurrency),
      WORKER_POLL_INTERVAL_MS: "100",
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let output = "";
  child.stdout?.on("data", (chunk: Buffer) => {
    output = `${output}${chunk}`.slice(-8000);
  });
  child.stderr?.on("data", (chunk: Buffer) => {
    output = `${output}${chunk}`.slice(-8000);
  });
  return { child, logs: () => output };
}

async function seedDeliveries(
  count: number,
  delayMs = 0,
): Promise<{ tenantId: string; eventIds: string[] }> {
  if (!pool)
    throw new Error("Set DATABASE_URL to run the worker integration test");
  if (!process.env.ENCRYPTION_KEY)
    throw new Error("Set ENCRYPTION_KEY to run the worker integration test");

  const tenantResult = await pool.query<{ id: string }>(
    "INSERT INTO tenants (tenantName) VALUES ($1) RETURNING id",
    [`vitest-worker-${crypto.randomUUID()}`],
  );
  const tenantId = tenantResult.rows[0]!.id;
  seededTenantIds.push(tenantId);

  const signingSecret = generateSigningSecret();
  const endpointResult = await pool.query<{ id: string }>(
    `INSERT INTO endpoints (tenant_id, url, description, signing_secret_enc)
     VALUES ($1, $2, $3, $4) RETURNING id`,
    [
      tenantId,
      `${receiverOrigin}/webhook?delay=${delayMs}`,
      "Vitest mock receiver",
      JSON.stringify(signingSecret.enc_key),
    ],
  );
  const endpointId = endpointResult.rows[0]!.id;
  const eventIds: string[] = [];

  for (let i = 0; i < count; i += 1) {
    const eventResult = await pool.query<{ id: string }>(
      `INSERT INTO events (tenant_id, endpoint_id, event_type, payload)
       VALUES ($1, $2, $3, $4) RETURNING id`,
      [tenantId, endpointId, "worker.test", JSON.stringify({ index: i })],
    );
    const eventId = eventResult.rows[0]!.id;
    eventIds.push(eventId);

    await pool.query(
      `INSERT INTO deliveries (tenant_id, event_id, endpoint_id, max_attempts, next_attempt_at)
       VALUES ($1, $2, $3, 5, NOW())`,
      [tenantId, eventId, endpointId],
    );
  }

  return { tenantId, eventIds };
}

async function startReceiver() {
  receiver = spawn(process.execPath, ["--import", "tsx", receiverEntry], {
    cwd: resolve("."),
    env: { ...process.env, MOCK_RECEIVER_PORT: String(receiverPort) },
    stdio: "ignore",
  });

  await waitUntil(
    async () =>
      fetch(`${receiverOrigin}/stats`)
        .then((response) => response.ok)
        .catch(() => false),
    Boolean,
  );
}

it.skipIf(!pool)(
  "two workers deliver 200 events once each",
  async () => {
    const { tenantId, eventIds } = await seedDeliveries(200);

    const workers = [startWorker(), startWorker()];

    try {
      await waitUntil(
        async () => {
          const exitedWorker = workers.find(
            ({ child }) => child.exitCode !== null,
          );
          if (exitedWorker) {
            throw new Error(
              `Worker exited (${exitedWorker.child.exitCode}): ${exitedWorker.logs()}`,
            );
          }
          const result = await pool!.query<{ succeeded: string }>(
            `SELECT count(*) AS succeeded
         FROM deliveries
         WHERE tenant_id = $1 AND status = 'succeeded'`,
            [tenantId],
          );
          return Number(result.rows[0]!.succeeded);
        },
        (succeeded) => succeeded === 200,
        async () => {
          const state = await pool!.query(
            `SELECT status, count(*)::int AS count, array_agg(DISTINCT last_error) FILTER (WHERE last_error IS NOT NULL) AS errors
       FROM deliveries WHERE tenant_id = $1 GROUP BY status ORDER BY status`,
            [tenantId],
          );
          return `Delivery state: ${JSON.stringify(state.rows)}. Worker logs: ${workers.map(({ logs }) => logs()).join("\n")}`;
        },
      );

      const statsResponse = await fetch(`${receiverOrigin}/stats`);
      expect(statsResponse.ok).toBe(true);
      const stats = (await statsResponse.json()) as {
        events?: Record<string, number>;
      };

      expect(Object.keys(stats.events ?? {})).toEqual(
        expect.arrayContaining(eventIds),
      );
      expect(Object.keys(stats.events ?? {})).toHaveLength(200);
      for (const eventId of eventIds) {
        expect(
          stats.events?.[eventId],
          `event ${eventId} should be received once`,
        ).toBe(1);
      }
    } finally {
      workers.forEach(({ child }) => child.kill("SIGTERM"));
      await Promise.all(workers.map(({ child }) => waitForExit(child)));
    }
  },
  timeoutMs + 10_000,
);

it.skipIf(!pool)(
  "recovers a delivery after its worker is force-killed",
  async () => {
    const {
      tenantId,
      eventIds: [eventId],
    } = await seedDeliveries(1, 6_000);
    const firstWorker = startWorker(1);

    try {
      await waitUntil(
        async () => {
          const statsResponse = await fetch(`${receiverOrigin}/stats`);
          const stats = (await statsResponse.json()) as {
            events?: Record<string, number>;
          };
          const delivery = await pool!.query<{
            status: string;
            attempt_count: number;
          }>(
            `SELECT status, attempt_count FROM deliveries WHERE tenant_id = $1`,
            [tenantId],
          );
          return {
            received: stats.events?.[eventId!] ?? 0,
            status: delivery.rows[0]?.status,
            attemptCount: delivery.rows[0]?.attempt_count,
          };
        },
        (state) =>
          state.received >= 1 &&
          state.status === "in_progress" &&
          state.attemptCount === 1,
      );

      firstWorker.child.kill("SIGKILL");
      await waitForExit(firstWorker.child);

      // Simulate the two-minute lease timeout without making the test sleep for two minutes.
      await pool!.query(
        "UPDATE deliveries SET next_attempt_at = NOW() - INTERVAL '3 minutes' WHERE tenant_id = $1",
        [tenantId],
      );

      const replacementWorker = startWorker(1);
      try {
        const recovered = await waitUntil(
          async () => {
            const result = await pool!.query<{
              status: string;
              attempt_count: number;
            }>(
              "SELECT status, attempt_count FROM deliveries WHERE tenant_id = $1",
              [tenantId],
            );
            return result.rows[0];
          },
          (delivery) => delivery?.status === "succeeded",
        );

        expect(recovered?.attempt_count).toBe(2);
        const statsResponse = await fetch(`${receiverOrigin}/stats`);
        const stats = (await statsResponse.json()) as {
          events?: Record<string, number>;
        };
        // The first request reached the receiver before the worker died, so at-least-once
        // delivery may cause the receiver to observe the event again after recovery.
        expect(stats.events?.[eventId!]).toBe(2);
      } finally {
        replacementWorker.child.kill("SIGTERM");
        await waitForExit(replacementWorker.child);
      }
    } finally {
      if (firstWorker.child.exitCode === null) {
        firstWorker.child.kill("SIGKILL");
        await waitForExit(firstWorker.child);
      }
    }
  },
  timeoutMs + 10_000,
);

beforeAll(async () => {
  if (!pool) return;
  await pool.query("SELECT 1");

  receiverPort = await findAvailablePort();
  receiverOrigin = `http://127.0.0.1:${receiverPort}`;
  await startReceiver();
}, timeoutMs);

afterAll(async () => {
  try {
    if (!keep_test_data) {
      for (const tenantId of seededTenantIds) {
        await pool?.query("DELETE FROM deliveries WHERE tenant_id = $1", [
          tenantId,
        ]);
        await pool?.query("DELETE FROM events WHERE tenant_id = $1", [
          tenantId,
        ]);
        await pool?.query("DELETE FROM endpoints WHERE tenant_id = $1", [
          tenantId,
        ]);
        await pool?.query("DELETE FROM tenants WHERE id = $1", [tenantId]);
      }
    }
  } finally {
    if (receiver?.exitCode === null) {
      receiver.kill("SIGTERM");
      await waitForExit(receiver);
    }
    await pool?.end();
  }
});
