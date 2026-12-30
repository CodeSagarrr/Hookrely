/*
 * Dead-letter table shape derived from delivery, event and endpoint rows.
 * The item includes readable event and endpoint fields for the list view.
 * Mutations operate on the associated delivery ID.
 */
import type { Delivery } from "@/types/db";
export type DeadLetterItem = Delivery & { event_type: string; endpoint_url: string };