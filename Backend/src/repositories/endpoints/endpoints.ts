import pool from "../../configs/db.js";

export const createEndpoint = async (
  tenant_id: string,
  url: string,
  signing_secret_enc: string,
  description: string = "",
) => {
  const { rows } = await pool.query(
    `INSERT INTO endpoints (
      tenant_id,
      url,
      description,
      signing_secret_enc
    )
    VALUES ($1, $2, $3, $4)
    RETURNING id, tenant_id, url, status, created_at;`,
    [tenant_id, url, description, signing_secret_enc],
  );

  return rows[0] ?? null;
};

export const getEndpointsCount = async(tenant_id : string) => {
    const { rows } = await pool.query(
        `SELECT COUNT(*) as total_endpoints 
        FROM endpoints
        WHERE tenant_id = $1;`,
        [tenant_id]
    );

    return rows[0].total_endpoints;
};

export const getEndpoints = async(tenant_id : string) => {
  const { rows } = await pool.query(
    `SELECT id, url, status, created_at 
    FROM endpoints 
    WHERE tenant_id = $1
    ORDER BY created_at DESC;`,
    [tenant_id]
  );

  return rows ?? null;
}

export const getEndpointById = async(tenant_id : string , id : string) => {
  const { rows } = await pool.query(
    `SELECT id , url , status , description , created_at
    FROM endpoints
    WHERE id = $1 AND tenant_id = $2;`,
    [id , tenant_id]
  );
  return rows[0] ?? null;
};

export const getEndpointByIdAndUpdate = async(query : string , values : any[]) => {
  const { rows } = await pool.query(
    query,
    values
  );
  return rows[0] ?? null;
};

export const rotateSecretByEndpointId = async(tenant_id : string , id :string , signing_secret_enc : string) => {
  const { rows } = await pool.query(
   `UPDATE endpoints SET updated_at = NOW(), signing_secret_enc = $1
   WHERE id = $2 AND tenant_id = $3
   RETURNING id , updated_at , status;`,
   [signing_secret_enc , id , tenant_id]
  );
  return rows[0] ?? null;
};