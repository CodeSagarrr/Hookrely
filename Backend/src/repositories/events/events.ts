import type { Client } from "pg";
import pool from "../../configs/db.js";

export const createEvent = async (
  db: Client,
  tenant_id: string,
  endpoint_id: string,
  event_type: string,
  payload: any,
  idempotencyKey: string | null,
) => {
  const { rows } = await db.query(
    `INSERT INTO events(tenant_id , endpoint_id , event_type , payload , idempotency_key) VALUES
        ($1 , $2, $3 , $4 , $5)
        ON CONFLICT (tenant_id, idempotency_key)
        WHERE idempotency_key IS NOT NULL
        DO NOTHING
        RETURNING id , event_type , payload, idempotency_key , created_at;`,
    [tenant_id, endpoint_id, event_type, payload, idempotencyKey],
  );
  return rows[0];
};

export const findEventByKey = async (
  db: Client,
  tenant_id: string,
  key: string,
) => {
  const { rows } = await db.query(
    `SELECT id , event_type , payload , created_at
    FROM events 
    WHERE tenant_id = $1 AND idempotency_key = $2
    ORDER BY created_at DESC;`,
    [tenant_id, key],
  );

  return rows[0];
};

export const findFilteredEvents = async (
  query : string,
  values : string[]
) => {
  const { rows } = await pool.query(
    query,
    values,
  );

  return rows;
};

export const findOneEventsById = async (
  tenant_id: string,
  event_id: string,
) => {
  const { rows } = await pool.query(
    `SELECT e.id event_id, e.payload, e.created_at event_created_at , d.id delivery_id , d.status delivery_status, d.attempt_count , d.delivered_at , d.created_at delivery_created_at
    FROM events e
    LEFT JOIN deliveries d ON e.id = d.event_id AND e.tenant_id = d.tenant_id
    WHERE e.id = $1 AND e.tenant_id = $2
    ORDER BY e.created_at DESC
    LIMIT 1;`,
    [event_id, tenant_id],
  );

  return rows[0];
};

export const findEventsByIdWithDeliveryOrEndpoint = async (
  tenant_id: string,
  event_id: string,
) => {
  const { rows } = await pool.query(
    `SELECT e.id event_id, e.payload, e.created_at event_created_at , d.id delivery_id , d.status delivery_status, d.attempt_count , d.delivered_at , d.created_at delivery_created_at, ep.id endpoint_id , ep.status endpoint_status, ep.created_at endpoint_created_at
    FROM events e
    LEFT JOIN deliveries d ON e.id = d.event_id AND e.tenant_id = d.tenant_id
    LEFT JOIN endpoints ep ON ep.id = e.endpoint_id AND ep.tenant_id = e.tenant_id
    WHERE e.id = $1 AND e.tenant_id = $2
    ORDER BY e.created_at DESC
    LIMIT 1;`,
    [event_id, tenant_id],
  );

  return rows[0];
};