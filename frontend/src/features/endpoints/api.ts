/*
 * Endpoint list and detail access backed by the deterministic mock seed.
 * Mutations update shared in-memory rows and return fake one-time secrets.
 * Mock modes provide empty, error and slow review states.
 */
import { endpoints } from "@/mocks/seed";
import { delay, type MockMode } from "@/mocks/utils";
import type { Endpoint, EndpointStatus } from "@/types/db";
import type { CreatedEndpoint, EndpointInput } from "./types";
let endpointSequence = 6;
let secretSequence = 0;

export async function listEndpoints(mock: MockMode = null): Promise<Endpoint[]> {
  await delay(mock);
  return mock === "empty" ? [] : [...endpoints];
}
export async function getEndpoint(id: string, mock: MockMode = null): Promise<Endpoint | null> {
  await delay(mock);
  if (mock === "empty") return null;
  return endpoints.find((endpoint) => endpoint.id === id) ?? null;
}
export async function createEndpoint(input: EndpointInput): Promise<CreatedEndpoint> {
  await delay();
  if (endpoints.length >= 20) throw new Error("Endpoint limit reached. Remove an endpoint before adding another.");
  if (!input.url.startsWith("https://")) throw new Error("Endpoint URL must start with https://.");
  if (input.url.includes("localhost")) throw new Error("The endpoint service rejected localhost URLs because they cannot receive production webhooks.");
  endpointSequence += 1;
  secretSequence += 1;
  const createdAt = "2026-12-29T12:00:00.000Z";
  const endpoint: Endpoint = { id: `endpoint_${String(endpointSequence).padStart(4, "0")}`, tenant_id: "tenant_0001", url: input.url, description: input.description, signing_secret_enc: `enc_new_secret_${secretSequence}`, status: "active", created_at: createdAt, updated_at: createdAt };
  endpoints.unshift(endpoint);
  return { endpoint, secret: `whsec_demo_created_${String(secretSequence).padStart(4, "0")}` };
}
export async function updateEndpoint(id: string, input: EndpointInput): Promise<Endpoint> {
  await delay();
  if (!input.url.startsWith("https://")) throw new Error("Endpoint URL must start with https://.");
  const endpoint = endpoints.find((row) => row.id === id);
  if (!endpoint) throw new Error("Endpoint not found.");
  endpoint.url = input.url;
  endpoint.description = input.description;
  endpoint.updated_at = "2026-12-29T12:00:00.000Z";
  return endpoint;
}
export async function setEndpointStatus(id: string, status: EndpointStatus): Promise<Endpoint> {
  await delay();
  const endpoint = endpoints.find((row) => row.id === id);
  if (!endpoint) throw new Error("Endpoint not found.");
  endpoint.status = status;
  endpoint.updated_at = "2026-12-29T12:00:00.000Z";
  return endpoint;
}
export async function rotateEndpointSecret(id: string): Promise<string> {
  await delay();
  if (!endpoints.some((row) => row.id === id)) throw new Error("Endpoint not found.");
  secretSequence += 1;
  return `whsec_demo_rotated_${String(secretSequence).padStart(4, "0")}`;
}