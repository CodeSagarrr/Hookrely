import pool from "../../configs/db.js";

export const createApiKey = async (
  tenant_id: string,
  tenant_name: string,
  key_prefix: string,
  key_hash: string,
) => {
  const { rows } = await pool.query(
    `INSERT INTO api_keys(tenant_id , tenant_name , key_prefix , key_hash) values ($1 , $2 , $3 , $4) RETURNING id , tenant_name , key_prefix`,
    [tenant_id, tenant_name, key_prefix, key_hash],
  );

  return rows[0];
};

export const getApiKey = async (tenant_id: string) => {
  const { rows } = await pool.query(
    `SELECT id, tenant_name, key_prefix, created_at, last_used_at
        FROM api_keys 
        WHERE tenant_id = $1 AND revoked_at IS NULL;`,
    [tenant_id],
  );

  return rows[0];
};

export const getApiKeysCount = async (tenant_id: string) => {
  const { rows } = await pool.query(
    `SELECT COUNT(*) as count
        FROM api_keys 
        WHERE tenant_id = $1 AND revoked_at IS NULL;`,
    [tenant_id],
  );

  return rows[0];
};

export const revokeApiKey = async (id: string, tenant_id: string) => {
  const { rows } = await pool.query(
    `UPDATE api_keys SET revoked_at = now() WHERE id = $1 AND tenant_id = $2 AND revoked_at IS NULL RETURNING id , tenant_id , revoked_at;`,
    [id, tenant_id],
  );

  return rows[0];
};
