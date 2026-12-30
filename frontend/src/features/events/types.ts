/*
 * Event list and detail contracts for the mock access layer.
 * Database columns stay snake_case to match the real API response.
 * Delivery attempt rows remain nested under their parent delivery.
 */
import type { Delivery, DeliveryAttempt, DeliveryStatus, Endpoint, Event } from "@/types/db";

export type EventStatusLabel = "Queued" | "Retrying" | "Sending" | "Delivered" | "Failed";
export type EventListItem = Event & { endpoint_url: string; delivery_status: DeliveryStatus | null; status_label: EventStatusLabel; attempt_count: number };
export type EventListPage = { items: EventListItem[]; next_cursor: string | null };
export type EventDeliveryView = Delivery & { attempts: DeliveryAttempt[] };
export type EventDetailView = { event: Event; endpoint: Endpoint; deliveries: EventDeliveryView[] };