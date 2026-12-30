import { afterEach, describe, expect, it, vi } from "vitest";
import { calculateBackoffMS } from "../services/workers/worker.js";

describe("calculateBackoffMS", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("keeps jitter between 80% and 120% of the exponential delay", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    expect(calculateBackoffMS(1, 1000, 5000)).toBe(800);

    vi.spyOn(Math, "random").mockReturnValue(0.999999);
    const upperBound = calculateBackoffMS(1, 1000, 5000);
    expect(upperBound).toBe(1199);
    expect(upperBound).toBeLessThan(1200);
  });

  it("caps the final jittered delay at maxDelayMs", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.999999);
    expect(calculateBackoffMS(20, 1000, 5000)).toBe(5000);
  });
});
