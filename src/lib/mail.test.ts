import { expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { replyAddress } from "./mail";

it("reply address: only a plain single address passes", () => {
  expect(replyAddress(" ali@ornek.com ")).toBe("ali@ornek.com");
  for (const bad of ["", "ali", "ali@ornek", "a b@c.de", "a@b.c\nBcc: x@y.z", 5, null, "x".repeat(200) + "@a.co"]) expect(replyAddress(bad)).toBeUndefined();
});

it("forwards to the env address with reply_to, and is silent without a key", async () => {
  const { forwardMessage } = await import("./mail");
  const f = vi.fn(async () => new Response("{}", { status: 200 }));
  vi.stubGlobal("fetch", f);
  vi.stubEnv("RESEND_API_KEY", ""); vi.stubEnv("FEEDBACK_TO", "ekip@ornek.com");
  expect(await forwardMessage("x")).toBe(false);
  expect(f).not.toHaveBeenCalled();
  vi.stubEnv("RESEND_API_KEY", "re_test");
  expect(await forwardMessage("iade lütfen", "ali@ornek.com")).toBe(true);
  const body = JSON.parse((f.mock.calls[0] as unknown as [string, RequestInit])[1].body as string);
  expect(body).toMatchObject({ to: ["ekip@ornek.com"], text: "iade lütfen", reply_to: "ali@ornek.com" });
  f.mockResolvedValueOnce(new Response("{}", { status: 403 }));
  expect(await forwardMessage("y")).toBe(false);
  vi.unstubAllEnvs(); vi.unstubAllGlobals();
});
