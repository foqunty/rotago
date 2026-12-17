import { expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined, set: () => {} }) }));
process.env.APP_SECRET ??= "x".repeat(40);
const { isEdu, issueCode, checkCode, issueProof, validProof } = await import("./student");

it("only .edu / .edu.xx school addresses", () => {
  for (const ok of ["ali@std.yildiz.edu.tr", "a.b@ogr.itu.edu.tr", "x@mit.edu", "y@uni.edu.au"]) expect(isEdu(ok)).toBe(true);
  for (const no of ["ali@gmail.com", "x@edu.com", "x@school.education", "x@foo.edu.tr.evil.com", "nope", "", null]) expect(isEdu(no)).toBe(false);
});
it("code: right code passes, wrong code / other address / expired fail", () => {
  const now = 1_800_000_000_000;
  const { code, token } = issueCode("Ali@itu.edu.tr", "o1", now);
  expect(code).toMatch(/^\d{8}$/);
  expect(checkCode("ali@itu.edu.tr", code, token, "o1", now + 1000)).toBe(true);
  expect(checkCode("ali@itu.edu.tr", code === "00000000" ? "00000001" : "00000000", token, "o1", now)).toBe(false);
  expect(checkCode("veli@itu.edu.tr", code, token, "o1", now)).toBe(false);
  expect(checkCode("ali@itu.edu.tr", code, token, "o2", now)).toBe(false); // another browser
  expect(checkCode("ali@itu.edu.tr", code, token, "o1", now + 16 * 60_000)).toBe(false);
  expect(checkCode("ali@itu.edu.tr", code, token + ".x", "o1", now)).toBe(false); // padded token: not accepted, so no fresh rate-limit key
});
it("proof is tied to one browser and expires", () => {
  const p = issueProof("owner-a", 0);
  expect(validProof(p, "owner-a", 1000)).toBe(true);
  expect(validProof(p, "owner-b", 1000)).toBe(false);
  expect(validProof(p, "owner-a", 25 * 3600_000)).toBe(false);
  expect(validProof("123.abc", "owner-a", 0)).toBe(false);
});

it("No APP_SECRET: student codes and proofs are refused, never signed with an empty key", async () => {
  const { issueProof } = await import("./student");
  const saved = process.env.APP_SECRET;
  process.env.APP_SECRET = "";
  try { expect(() => issueProof("o")).toThrow(); } finally { process.env.APP_SECRET = saved; }
});
