/*
 * Defines the stable TanStack Query keys used by all feature hooks.
 * Key shapes follow the frontend API specification and include list filters.
 * Feature hooks import keys here instead of assembling their own arrays.
 */
export type EventFilters = Readonly<
  Record<string, string | number | boolean | undefined>
>;
export type DeliveryFilters = Readonly<{ status?: string }>;

export const queryKeys = {
  events: (filters: EventFilters = {}) => ["events", filters] as const,
  event: (id: string) => ["event", id] as const,
  delivery: (id: string) => ["delivery", id] as const,
  deliveries: (filters: DeliveryFilters = {}) =>
    ["deliveries", filters] as const,
  endpoints: () => ["endpoints"] as const,
  endpoint: (id: string) => ["endpoint", id] as const,
  apiKeys: () => ["api-keys"] as const,
  stats: () => ["stats"] as const,
  me: () => ["me"] as const,
};
