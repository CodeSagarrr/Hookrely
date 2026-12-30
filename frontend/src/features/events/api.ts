/*
 * Deterministic event list and detail access for the dashboard UI phase.
 * It joins event rows with endpoints, deliveries and attempt rows from seed.
 * Replay and auto-flip mutations update the in-memory mock seed.
 */
import { deliveryAttempts, deliveries, endpoints, events } from "@/mocks/seed";
import { delay, type MockMode } from "@/mocks/utils";
import type { Delivery, DeliveryStatus } from "@/types/db";
import type { EventDetailView, EventListItem, EventListPage, EventStatusLabel } from "./types";

export type EventListParams = { status?: string; endpointId?: string; cursor?: string; mock?: MockMode };
export type EventEndpointOption = { value: string; label: string };
let replayCounter = 0;

function latestDeliveries(): Map<string, Delivery> {
  const ordered = [...deliveries].sort((left, right) => right.created_at.localeCompare(left.created_at));
  const latest = new Map<string, Delivery>();
  for (const delivery of ordered) if (!latest.has(delivery.event_id)) latest.set(delivery.event_id, delivery);
  return latest;
}
function statusLabel(status: DeliveryStatus | null, attempts: number): EventStatusLabel {
  if (status === "in_progress") return "Sending";
  if (status === "succeeded") return "Delivered";
  if (status === "dead") return "Failed";
  return status === "pending" && attempts > 0 ? "Retrying" : "Queued";
}
export function getEventEndpointOptions(): EventEndpointOption[] {
  return [{ value: "all", label: "All endpoints" }, ...endpoints.map((endpoint) => ({ value: endpoint.id, label: endpoint.url }))];
}
export async function listEvents(params: EventListParams = {}): Promise<EventListPage> {
  await delay(params.mock ?? null);
  if (params.mock === "empty") return { items: [], next_cursor: null };
  const endpointById = new Map(endpoints.map((endpoint) => [endpoint.id, endpoint.url]));
  const latestByEvent = latestDeliveries();
  const rows: EventListItem[] = events.map((event) => {
    const delivery = latestByEvent.get(event.id);
    const status = delivery?.status ?? null;
    const attempts = delivery?.attempt_count ?? 0;
    return { ...event, endpoint_url: endpointById.get(event.endpoint_id) ?? "", delivery_status: status, status_label: statusLabel(status, attempts), attempt_count: attempts };
  }).sort((left, right) => right.created_at.localeCompare(left.created_at));
  const filtered = rows.filter((row) => (!params.endpointId || params.endpointId === "all" || row.endpoint_id === params.endpointId) && (!params.status || params.status === "all" || (row.delivery_status ?? "pending") === params.status));
  const offset = Math.max(0, Number.parseInt(params.cursor ?? "0", 10) || 0);
  const items = filtered.slice(offset, offset + 20);
  return { items, next_cursor: offset + items.length < filtered.length ? String(offset + items.length) : null };
}
export async function getEventDetail(id: string, mock: MockMode = null): Promise<EventDetailView | null> {
  await delay(mock);
  if (mock === "empty") return null;
  const event = events.find((row) => row.id === id);
  const endpoint = endpoints.find((row) => row.id === event?.endpoint_id);
  if (!event || !endpoint) return null;
  const rows = deliveries.filter((row) => row.event_id === id).sort((left, right) => right.created_at.localeCompare(left.created_at));
  const detailRows = rows.map((delivery) => ({ ...delivery, attempts: deliveryAttempts.filter((attempt) => attempt.delivery_id === delivery.id) }));
  return { event, endpoint, deliveries: detailRows };
}
export async function replayEvent(id: string): Promise<Delivery> {
  await delay();
  const event = events.find((row) => row.id === id);
  const endpoint = endpoints.find((row) => row.id === event?.endpoint_id);
  const current = deliveries.filter((row) => row.event_id === id);
  if (!event || !endpoint) throw new Error("Event not found.");
  if (endpoint.status !== "active" || current.some((row) => row.status === "pending" || row.status === "in_progress")) throw new Error("This event cannot be replayed right now.");
  replayCounter += 1;
  const createdAt = event.created_at;
  const delivery: Delivery = { id: `delivery_replay_${String(replayCounter).padStart(4, "0")}`, tenant_id: event.tenant_id, event_id: event.id, endpoint_id: endpoint.id, status: "pending", attempt_count: 0, max_attempts: 5, next_attempt_at: createdAt, last_error: null, delivered_at: null, is_replay: true, created_at: createdAt, updated_at: createdAt };
  deliveries.unshift(delivery);
  return delivery;
}
export function markActiveDeliverySucceeded(eventId: string): boolean {
  const delivery = deliveries.find((row) => row.event_id === eventId && row.status === "in_progress");
  if (!delivery) return false;
  delivery.status = "succeeded";
  delivery.delivered_at = delivery.updated_at;
  return true;
}