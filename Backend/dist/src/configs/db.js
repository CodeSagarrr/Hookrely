import pg from "pg";
const { Pool } = pg;
import dotenv from "dotenv";
dotenv.config();
const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
});
export async function withTransaction(fn) {
    const client = await pool.connect();
    try {
        await client.query("BEGIN");
        const result = await fn(client);
        await client.query("COMMIT");
        return result;
    }
    catch (error) {
        await client.query("ROLLBACK");
        throw error;
    }
    finally {
        client.release(); // always give the connection back
    }
}
pool.on("error", (error) => {
    console.error("Unexpected PostgreSQL error:", error);
    process.exit(1);
});
export default pool;
//# sourceMappingURL=db.js.map