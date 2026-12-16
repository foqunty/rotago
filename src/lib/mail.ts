import "server-only";

/** Forwards a site message to the team inbox through Resend. The address lives only in env (FEEDBACK_TO), never on a page.
 * No key or no address: does nothing (the message is still saved and listed on /stats). Never throws. */
export async function forwardMessage(text: string, replyTo?: string): Promise<boolean> {
  const key = process.env.RESEND_API_KEY, to = process.env.FEEDBACK_TO;
  if (!key || !to) return false;
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      // onboarding@resend.dev: Resend's test sender, allowed to mail the account's own address without a domain
      body: JSON.stringify({ from: "RotaGo <onboarding@resend.dev>", to: [to], subject: "RotaGo: siteden mesaj", text, ...(replyTo ? { reply_to: replyTo } : {}) }),
      signal: AbortSignal.timeout(5000),
    });
    return r.ok;
  } catch { return false; }
}

/** A plausible reply address or undefined: one line, no spaces, one @, a dot in the domain. */
export const replyAddress = (v: unknown) =>
  typeof v === "string" && v.length <= 200 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? v.trim() : undefined;
