// Worker lifecycle management and loop implementation
import dotenv from 'dotenv';
dotenv.config();
export const WORKER_CONCURRENCY = Number(process.env.WORKER_CONCURRENCY) || 20;
export const WORKER_POLL_INTERVAL_MS = Number(process.env.WORKER_POLL_INTERVAL_MS) || 1000;
export const WORKER_HEARTBEAT_INTERVAL_MS = Number(process.env.WORKER_HEARTBEAT_INTERVAL_MS) || 30000;
export const WORKER_SHUTDOWN_TIMEOUT_MS = Number(process.env.WORKER_SHUTDOWN_TIMEOUT_MS) || 15000;
//# sourceMappingURL=worker-loop.js.map