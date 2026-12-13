import { describe, it, expect } from "vitest";
import { createRateLimiter, retryText } from "./rate-limit";

describe("rate limiter", () => {
  it("allows up to the limit, then blocks until the window ends", () => {
    let t = 0;
    const rl = createRateLimiter(3, 1000, () => t);
    expect([rl.hit("a").ok, rl.hit("a").ok, rl.hit("a").ok]).toEqual([true, true, true]);
    const blocked = rl.hit("a");
    expect(blocked.ok).toBe(false);
    expect(blocked.retryAfterMs).toBe(1000);
    t = 999;
    expect(rl.hit("a").ok).toBe(false);
    t = 1000;
    expect(rl.hit("a").ok).toBe(true);
  });

  it("keys are independent and reset clears a key", () => {
    const rl = createRateLimiter(1, 1000, () => 0);
    expect(rl.hit("a").ok).toBe(true);
    expect(rl.hit("b").ok).toBe(true);
    expect(rl.hit("a").ok).toBe(false);
    rl.reset("a");
    expect(rl.hit("a").ok).toBe(true);
  });

  it("formats wait time in whole minutes", () => {
    expect(retryText(1)).toBe("1 perc múlva");
    expect(retryText(61_000)).toBe("2 perc múlva");
  });
});
