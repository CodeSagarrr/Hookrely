/*
 * Shared controls for deterministic mock responses and artificial latency.
 * Call delay from feature access functions before returning fixture data.
 * The mock switch is read from a URL query string supplied by the caller.
 */
export type MockMode = "empty" | "error" | "slow" | null;

export function mockModeFromSearch(search: string): MockMode {
  const value = new URLSearchParams(search).get("mock");
  return value === "empty" || value === "error" || value === "slow"
    ? value
    : null;
}

export async function delay(mode: MockMode = null): Promise<void> {
  await new Promise((resolve) =>
    setTimeout(resolve, mode === "slow" ? 3000 : 400),
  );
  if (mode === "error")
    throw new Error("Mock request failed. Please try again.");
}
