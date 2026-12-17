import { afterEach, expect, it, vi } from "vitest";
import { readDone } from "./client";

afterEach(() => vi.unstubAllGlobals());
it("reads only a plain object from rg_done", () => {
  for (const [raw, want] of [["null", {}], ["[1]", {}], ["7", {}], ["{bad", {}], [null, {}], ['{"a:1:x":1}', { "a:1:x": 1 }]] as const) {
    vi.stubGlobal("localStorage", { getItem: () => raw });
    expect(readDone()).toEqual(want);
  }
});
