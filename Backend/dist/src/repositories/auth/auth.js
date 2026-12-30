import { Pool } from "pg";
import pool from "../../configs/db.js";
export const insertTenant = async (db, name) => {
    const { rows } = await db.query("INSERT INTO tenants(tenantName) VALUES ($1) RETURNING id, tenantName, created_at", [name]);
    return rows[0];
};
export const insertUser = async (db, tenant_id, email, password_hash) => {
    const { rows } = await db.query("INSERT INTO users(tenant_id , email , password_hash) VALUES ($1 , $2 , $3) RETURNING  id, email, tenant_id, created_at", [tenant_id, email, password_hash]);
    return rows[0];
};
export const findByEmail = async (email) => {
    const { rows } = await pool.query("SELECT id, email, password_hash FROM users WHERE email = $1", [email]);
    return rows[0];
};
export const findUserById = async (userId) => {
    const { rows } = await pool.query("SELECT id, tenant_id FROM users WHERE id = $1", [userId]);
    return rows[0];
};
export const findUserBySessionId = async (id) => {
    const { rows } = await pool.query(`SELECT u.id , u.email , t.tenantName AS tenant_name , u.created_at AS created_at from users u
        INNER JOIN sessions s ON u.id = s.user_id
        LEFT JOIN tenants t ON u.tenant_id = t.id
        WHERE s.token_hash = $1  AND expire_at > NOW()`, [id]);
    return rows[0];
};
export const findByApiKey = async (hash_key) => {
    const { rows } = await pool.query(`SELECT id , tenant_id FROM api_keys 
    WHERE key_hash = $1 AND revoked_at IS NULL LIMIT 1;`, [hash_key]);
    return rows[0];
};
//# sourceMappingURL=auth.js.map