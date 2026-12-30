-- Up Migration
CREATE TABLE tenants(
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenantName TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE users(
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    email TEXT NOT NULL UNIQUE CHECK (email = lower(email)),
    password_hash TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE sessions(
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    expire_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
); 
CREATE INDEX sessions_expire_idx ON sessions(expire_at);
CREATE INDEX sessions_user_idx ON sessions(user_id);

CREATE TABLE api_keys(
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    tenant_name TEXT NOT NULL,
    key_prefix TEXT NOT NULL,
    key_hash TEXT NOT NULL UNIQUE,
    last_used_at TIMESTAMPTZ DEFAULT NULL,
    revoked_at TIMESTAMPTZ DEFAULT NULL,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX api_keys_tenant_idx ON api_keys(tenant_id);

CREATE TABLE endpoints (
    id  UUID PRIMARY KEY NOT NULL DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    url TEXT NOT NULL,
    description TEXT,
    signing_secret_enc TEXT NOT NULL,
    status  TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active' , 'disabled')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (tenant_id, id)
);
CREATE INDEX endpoints_tenant_idx ON endpoints(tenant_id);

CREATE TABLE events (
    id UUID PRIMARY KEY NOT NULL DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    endpoint_id UUID NOT NULL,
    event_type text NOT NULL,
    payload JSONB NOT NULL,
    idempotency_key TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (tenant_id, id),
    FOREIGN KEY (tenant_id, endpoint_id) REFERENCES endpoints (tenant_id, id)
);

CREATE UNIQUE INDEX uq_events_idempotency ON events (tenant_id, idempotency_key) WHERE idempotency_key IS NOT NULL;
CREATE INDEX idx_events_list ON events (tenant_id, created_at DESC, id DESC);

CREATE TABLE deliveries (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id        uuid NOT NULL,
  event_id         uuid NOT NULL,
  endpoint_id      uuid NOT NULL,
  status           text NOT NULL DEFAULT 'pending'
                   CHECK (status IN ('pending', 'in_progress', 'succeeded', 'dead')),
  attempt_count    int  NOT NULL DEFAULT 0,
  max_attempts     int  NOT NULL,
  next_attempt_at  timestamptz DEFAULT now(),
  last_error       text,
  delivered_at     timestamptz,
  is_replay        boolean NOT NULL DEFAULT false,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, id),
  FOREIGN KEY (tenant_id, event_id)    REFERENCES events (tenant_id, id) ON DELETE CASCADE,
  FOREIGN KEY (tenant_id, endpoint_id) REFERENCES endpoints (tenant_id, id)
);
-- the queue index: only active jobs are indexed
CREATE INDEX idx_deliveries_due ON deliveries (next_attempt_at)
  WHERE status IN ('pending', 'in_progress');
CREATE INDEX idx_deliveries_event  ON deliveries (tenant_id, event_id, created_at DESC);
CREATE INDEX idx_deliveries_status ON deliveries (tenant_id, status, created_at DESC);


CREATE TABLE delivery_attempts (
  id                     bigserial PRIMARY KEY,
  tenant_id              uuid NOT NULL,
  delivery_id            uuid NOT NULL,
  attempt_number         int  NOT NULL,
  started_at             timestamptz NOT NULL,
  duration_ms            int,
  response_status        int,
  response_body_snippet  text,
  error_type             text,
  error_message          text,
  FOREIGN KEY (tenant_id, delivery_id) REFERENCES deliveries (tenant_id, id) ON DELETE CASCADE
);

 -- Down Migration
DROP TABLE sessions;
DROP TABLE users;
DROP TABLE tenants;
DROP TABLE api_keys;
DROP TABLE endpoints;
DROP TABLE events;
DROP TABLE deliveries;
DROP TABLE delivery_attempts;

DROP INDEX sessions_expire_idx;
DROP INDEX sessions_user_idx;
DROP INDEX api_keys_tenant_idx;
DROP INDEX endpoints_tenant_idx;
DROP INDEX uq_events_idempotency;
DROP INDEX idx_events_list;
DROP INDEX idx_deliveries_due;
DROP INDEX idx_deliveries_event;
DROP INDEX idx_deliveries_status;