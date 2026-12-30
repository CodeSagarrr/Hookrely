/*
 * Endpoint form and mutation contracts for the dummy access layer.
 * Secret values are returned only by create and rotation operations.
 * Database row fields remain snake_case.
 */
import type { Endpoint } from "@/types/db";
export type EndpointInput = { url: string; description: string | null };
export type CreatedEndpoint = { endpoint: Endpoint; secret: string };