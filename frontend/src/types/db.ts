/*
 * Database row types mirrored from Backend/migrations/1793632460811_init-schema.sql.
 * UUID values are strings and timestamptz columns are ISO date strings.
 * Keep database column names intact so the mock layer matches the future API.
 */
export type DeliveryStatus = "pending" | "in_progress" | "succeeded" | "dead";
export type EndpointStatus = "active" | "disabled";

export interface Tenant {
  id: string;
  tenantName: string;
  created_at: string;
}

export interface User {
  id: string;
  tenant_id: string;
  email: string;
  password_hash: string;
  created_at: string;
}

export interface ApiKey {
  id: string;
  tenant_id: string;
  tenant_name: string;
  key_prefix: string;
  key_hash: string;
  last_used_at: string | null;
  revoked_at: string | null;
  created_at: string;
}

export interface Endpoint {
  id: string;
  tenant_id: string;
  url: string;
  description: string | null;
  signing_secret_enc: string;
  status: EndpointStatus;
  created_at: string;
  updated_at: string;
}

export interface Event {
  id: string;
  tenant_id: string;
  endpoint_id: string;
  event_type: string;
  payload: Record<string, unknown>;
  idempotency_key: string | null;
  created_at: string;
}

export interface Delivery {
  id: string;
  tenant_id: string;
  event_id: string;
  endpoint_id: string;
  status: DeliveryStatus;
  attempt_count: number;
  max_attempts: number;
  next_attempt_at: string | null;
  last_error: string | null;
  delivered_at: string | null;
  is_replay: boolean;
  created_at: string;
  updated_at: string;
}

export interface DeliveryAttempt {
  id: number;
  tenant_id: string;
  delivery_id: string;
  attempt_number: number;
  started_at: string;
  duration_ms: number | null;
  response_status: number | null;
  response_body_snippet: string | null;
  error_type: string | null;
  error_message: string | null;
}
