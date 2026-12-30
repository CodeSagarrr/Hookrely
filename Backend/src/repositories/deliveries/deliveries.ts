import { Client } from "pg";
import pool from "../../configs/db.js";

interface parametersType {
  tenant_id: string;
  event_id: string;
  endpoint_id: string;
  max_attempts: number;
}


export const createDelivery = async (
  db: Client,
  parameters: parametersType,
) => {
  const { tenant_id, event_id, endpoint_id, max_attempts } =
    parameters;
  const { rows } = await db.query(
    `INSERT INTO deliveries(tenant_id , event_id , endpoint_id, max_attempts) 
    VALUES ($1 , $2 , $3 , $4)
    RETURNING id , status , delivered_at ,created_at`,
    [tenant_id, event_id, endpoint_id, max_attempts],
  );

  return rows[0];
};

export const createDeliveryReplay = async(...args : (string | number | boolean)[]) => {
  const { rows } = await pool.query(
    `INSERT INTO deliveries(tenant_id , event_id , endpoint_id, max_attempts , is_replay) 
    VALUES ($1 , $2 , $3 , $4 , $5)
    RETURNING id , status , max_attempts, is_replay ,created_at;`,
    args
  );

  return rows[0]
}

export const findDeliveryById = async (db : Client , tenant_id : string , event_id: string) => {
  const { rows } = await db.query(
    `SELECT id , status , delivered_at  , created_at
    FROM deliveries 
    WHERE tenant_id = $1 AND event_id = $2
    ORDER BY created_at DESC;`,
    [tenant_id , event_id]
  );

  return rows;
}

export const getFilterDeliveries = async(query : string , values : string[]) => {
  const { rows } = await pool.query(query , values);

  return rows;
}

export const findOneDeliveryById = async (tenant_id : string , delivery_id: string) => {
  const { rows } = await pool.query(
    `SELECT id delivery_id , status , attempt_count  , delivered_at  , created_at
    FROM deliveries 
    WHERE tenant_id = $1 AND id = $2
    ORDER BY created_at DESC;`,
    [tenant_id , delivery_id]
  );

  return rows[0];
}
