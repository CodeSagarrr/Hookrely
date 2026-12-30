/*
 * Deterministic in-memory database fixtures for dashboard development.
 * Rows use stable IDs and a fixed timestamp so screenshots remain repeatable.
 * Keep relationships valid: events reference endpoints and deliveries reference events.
 */
import type {
  ApiKey,
  Delivery,
  DeliveryAttempt,
  Endpoint,
  Event,
  Tenant,
  User,
} from "../types/db";

const tenantId = "tenant_0001";
const baseTime = Date.parse("2026-12-29T12:00:00.000Z");
const iso = (offsetMs: number) => new Date(baseTime + offsetMs).toISOString();
const id = (kind: string, number: number) =>
  `${kind}_${String(number).padStart(4, "0")}`;

export const tenants: Tenant[] = [
  {
    id: tenantId,
    tenantName: "Hookrelay Demo",
    created_at: iso(-90 * 86400000),
  },
];
export const users: User[] = [
  {
    id: "user_0001",
    tenant_id: tenantId,
    email: "demo@hookrelay.dev",
    password_hash: "demo-password-hash",
    created_at: iso(-90 * 86400000),
  },
];

export const endpoints: Endpoint[] = Array.from({ length : 6 }, (_, index) => ({
  id: id("endpoint", index + 1),
  tenant_id: tenantId,
  url:
    index === 4
      ? `https://hooks.example.com/${"very-long-segment/".repeat(9)}receiver`
      : `https://api.example.com/webhooks/${index + 1}`,
  description:
    index === 2
      ? null
      : [
          "Orders production",
          "Billing events",
          "",
          "User updates",
          "Long URL endpoint",
          "Disabled legacy endpoint",
        ][index],
  signing_secret_enc: `enc_demo_secret_${index + 1}`,
  status: index === 5 ? "disabled" : "active",
  created_at: iso(-(45 - index) * 86400000),
  updated_at: iso(-(2 + index) * 3600000),
}));

export const apiKeys: ApiKey[] = Array.from({ length: 4 }, (_, index) => ({
  id: id("key", index + 1),
  tenant_id: tenantId,
  tenant_name: "Hookrelay Demo",
  key_prefix: ["hr_live_a1b2", "hr_live_c3d4", "hr_live_e5f6", "hr_live_7788"][
    index
  ],
  key_hash: `demo_hash_${index + 1}`,
  last_used_at: index === 2 ? null : iso(-(index + 1) * 86400000),
  revoked_at: index === 3 ? iso(-86400000) : null,
  created_at: iso(-(35 - index * 4) * 86400000),
}));

const eventTypes = [
  "order.created",
  "invoice.paid",
  "user.signup",
  "order.updated",
  "subscription.cancelled",
  "customer.verified",
];
export const events: Event[] = Array.from({ length: 60 }, (_, index) => ({
  id: id("event", index + 1),
  tenant_id: tenantId,
  endpoint_id: id("endpoint", (index % 6) + 1),
  event_type:
    index === 0
      ? `organization.membership.permission.changed.${"extended.".repeat(8)}v2`
      : eventTypes[index % eventTypes.length],
  payload:
    index === 58
      ? {
          message: "<script>alert(1)</script>",
          order_id: id("order", index + 1),
        }
      : {
          id: id("record", index + 1),
          sequence: index + 1,
          source: eventTypes[index % eventTypes.length],
        },
  idempotency_key: index % 7 === 0 ? `idem_${index + 1}` : null,
  created_at: iso(
    -((index % 10) * 86400000 + Math.floor(index / 10) * 3600000),
  ),
}));

const attemptPlans = [0, 2, 1, 2, 3];
export const deliveries: Delivery[] = Array.from({ length: 70 }, (_, index) => {
  const group = index % 5;
  const status = (
    ["pending", "in_progress", "succeeded", "dead"] as const
  )[group];
  const attempts = attemptPlans[group] + (index % 3 === 0 && group > 1 ? 1 : 0);
  const created = iso(-(index % 10) * 86400000 - index * 60000);
  return {
    id: id("delivery", index + 1),
    tenant_id: tenantId,
    event_id: id("event", (index % events.length) + 1),
    endpoint_id: id("endpoint", (index % 6) + 1),
    status,
    attempt_count: attempts,
    max_attempts: 5,
    next_attempt_at:
      status === "pending" ? iso((group === 0 ? 0 : 15) * 60000) : null,
    last_error: status === "dead" ? "Remote server returned an error." : null,
    delivered_at: status === "succeeded" ? iso(-index * 30000) : null,
    is_replay: index % 13 === 0,
    created_at: created,
    updated_at: created,
  };
});

export const deliveryAttempts: DeliveryAttempt[] = deliveries.flatMap(
  (delivery, index) =>
    Array.from({ length: delivery.attempt_count }, (_, attemptIndex) => {
      const attemptNumber = attemptIndex + 1;
      const timedOut = (index + attemptNumber) % 7 === 0;
      const responseStatus = [200, 500, 404][(index + attemptNumber) % 3];
      return {
        id: (index + 1) * 10 + attemptNumber,
        tenant_id: tenantId,
        delivery_id: delivery.id,
        attempt_number: attemptNumber,
        started_at: iso(-((index + attemptNumber) * 60000)),
        duration_ms: timedOut ? null : 180 + index * 3,
        response_status: timedOut ? null : responseStatus,
        response_body_snippet:
          index === 21 && attemptNumber === 1
            ? "Remote error: " + "details ".repeat(28)
            : responseStatus === 200
              ? '{"ok":true}'
              : "Request could not be completed.",
        error_type: timedOut ? "timeout" : null,
        error_message: timedOut ? "Connection timed out" : null,
      };
    }),
);

export const seed = {
  tenants,
  users,
  apiKeys,
  endpoints,
  events,
  deliveries,
  deliveryAttempts,
};
