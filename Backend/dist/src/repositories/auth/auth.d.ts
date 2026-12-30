import { Pool, type PoolClient } from "pg";
type DB = Pool | PoolClient;
export declare const insertTenant: (db: DB, name: string) => Promise<any>;
export declare const insertUser: (db: DB, tenant_id: string, email: string, password_hash: string) => Promise<any>;
export declare const findByEmail: (email: string) => Promise<any>;
export declare const findUserById: (userId: string) => Promise<any>;
export declare const findUserBySessionId: (id: string) => Promise<any>;
export declare const findByApiKey: (hash_key: string) => Promise<any>;
export {};
//# sourceMappingURL=auth.d.ts.map