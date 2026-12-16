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

/** Mail to a visitor (student code). Needs a sender on a domain verified in Resend (MAIL_FROM, e.g. "RotaGo <kod@rotago.app>"):
 * Resend's test sender can only mail the account's own address. Without it: false, and the caller says the feature is off. */
export const mailReady = () => !!process.env.RESEND_API_KEY && !!process.env.MAIL_FROM;
export async function sendMail(to: string, subject: string, text: string): Promise<boolean> {
  if (!mailReady()) return false;
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, "content-type": "application/json" },
      body: JSON.stringify({ from: process.env.MAIL_FROM, to: [to], subject, text }),
      signal: AbortSignal.timeout(5000),
    });
    return r.ok;
  } catch { return false; }
}
