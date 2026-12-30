import session from "express-session";
import { Pool } from "pg";
declare const store: typeof session.Store;
export declare class PostgresSessionStore extends store {
    private readonly pool;
    constructor(pool: Pool);
    get(sessionId: string, callback: (error?: Error | null, session?: session.SessionData | null) => void): void;
    set(sessionId: string, sessionData: session.SessionData, callback?: (err?: Error | null) => void): void;
    destroy(sessionId: string, callback?: (err?: Error | null) => void): void;
    touch(sessionId: string, sessionData: session.SessionData, callback?: (err?: Error | null) => void): void;
}
export {};
//# sourceMappingURL=postgres-session-store.d.ts.map