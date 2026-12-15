import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { allow } from "./ratelimit";

describe("allow", () => {
  it("blocks after max in the window and frees up after it", () => {
    expect(allow("t:a", 2, 1000, 0).ok).toBe(true);
    expect(allow("t:a", 2, 1000, 10).ok).toBe(true);
    const r = allow("t:a", 2, 1000, 20);
    expect(r.ok).toBe(false);
    expect(r.retryAfter).toBe(1);
    expect(allow("t:a", 2, 1000, 1001).ok).toBe(true);
    expect(allow("t:b", 2, 1000, 20).ok).toBe(true); // keys are separate
  });
});
