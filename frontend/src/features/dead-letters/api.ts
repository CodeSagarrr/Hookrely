/*
 * Mock access functions for the dead-letter delivery list.
 * Only failed deliveries are returned and rows join their event and endpoint.
 * Replay changes the delivery in the shared in-memory seed.
 */
import { deliveries, endpoints, events } from "@/mocks/seed";
import { delay, type MockMode } from "@/mocks/utils";
import type { DeadLetterItem } from "./types";

export async function listDeadLetters(mock: MockMode = null): Promise<DeadLetterItem[]> {
  await delay(mock);
  if (mock === "empty") return [];
  return deliveries.filter((delivery) => delivery.status === "dead").map((delivery) => ({ ...delivery, event_type: events.find((event) => event.id === delivery.event_id)?.event_type ?? "Unknown event", endpoint_url: endpoints.find((endpoint) => endpoint.id === delivery.endpoint_id)?.url ?? "" }));
}
export async function replayDeadLetter(id: string): Promise<void> {
  await delay();
  const delivery = deliveries.find((row) => row.id === id && row.status === "dead");
  if (!delivery) throw new Error("Dead letter not found.");
  delivery.status = "pending";
  delivery.is_replay = true;
  delivery.next_attempt_at = delivery.updated_at;
}