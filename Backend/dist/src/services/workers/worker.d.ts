import { type QueryResult } from "pg";
export declare const MAX_WORKER_CONCURRENCY: number;
export declare const WORKER_POLL_INTERVAL_MS: number;
export declare const WORKER_HEARTBEAT_INTERVAL_MS: number;
export declare const WORKER_SHUTDOWN_TIMEOUT_MS: number;
export interface DBClient {
    query: (sql: string, values?: (string | number | boolean | Date | null)[]) => Promise<QueryResult<any[]>>;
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
export declare function processNextJob(db: DBClient): Promise<claimedJobTypes[] | null>;
export declare function calculateBackoffMS(attempt: number, baseDelayMs?: number, maxDelayMs?: number): number;
export {};
//# sourceMappingURL=worker.d.ts.map