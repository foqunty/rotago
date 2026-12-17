import { afterEach, expect, it, vi } from "vitest";
import { readDone } from "./client";

afterEach(() => vi.unstubAllGlobals());
it("reads only a plain object from rg_done", () => {
  for (const [raw, want] of [["null", {}], ["[1]", {}], ["7", {}], ["{bad", {}], [null, {}], ['{"a:1:x":1}', { "a:1:x": 1 }]] as const) {
    vi.stubGlobal("localStorage", { getItem: () => raw });
    expect(readDone()).toEqual(want);
  }
});

it("reads saved places only from an array of objects with an id, notes as text", async () => {
  const { getSaved } = await import("./client");
  for (const [raw, want] of [["{}", []], ["null", []], ['[null,{"id":3}]', []], ['[{"id":"x","note":42}]', [{ id: "x", note: "" }]], ['[{"id":"y","note":"a"}]', [{ id: "y", note: "a" }]]] as const) {
    vi.stubGlobal("localStorage", { getItem: () => raw });
    expect(getSaved()).toEqual(want);
  }
});
