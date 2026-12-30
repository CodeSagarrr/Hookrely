import type { PoolClient } from "pg";
declare const pool: import("pg").Pool;
export declare function withTransaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T>;
export default pool;
//# sourceMappingURL=db.d.ts.map