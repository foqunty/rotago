"use client";
import { useState } from "react";
import { track } from "@/lib/client";
import { useT } from "./LangProvider";

export function Feedback() {
  const t = useT();
  const [msg, setMsg] = useState("");
  const [reply, setReply] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error" | "short" | "limit">("idle");
  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (msg.trim().length < 2) { setState("short"); return; }
    setState("sending");
    try {
      const r = await fetch("/api/feedback", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ message: msg, replyTo: reply.trim() || undefined }) });
      if (r.status === 429) { setState("limit"); return; }
      if (!r.ok) throw new Error();
      track("feedback_submitted");
      setState("sent"); setMsg(""); setReply("");
    } catch { setState("error"); }
  }
  return (
    <form onSubmit={send} className="space-y-2" aria-labelledby="fb-title">
      <p id="fb-title" className="font-semibold">{t("Bize yaz", "Write to us")}</p>
      <p className="text-sm text-muted">{t("Ne eksik, ne bozuk, ne işine yaradı? İade için planının sayfasındaki “İade iste”yi kullan; kullanamıyorsan (verini sildiysen ya da ödeme incelemedeyse) buraya ödeme tarihini ve tutarını yaz. Cevap istersen e-postanı ekle.", "What’s missing, broken or useful? For a refund use “Ask for a refund” on your plan page; if you can’t (you deleted your data or the payment is under review), write the payment date and amount here. Add your e-mail if you want a reply.")}</p>
      <label htmlFor="fb" className="sr-only">{t("Mesajın", "Your message")}</label>
      <textarea id="fb" placeholder={t("Mesajın", "Your message")} value={msg} onChange={(e) => setMsg(e.target.value)} rows={3} maxLength={2000}
        className="w-full rounded-xl border border-line bg-white p-3 text-base" />
      <label htmlFor="fb-reply" className="sr-only">{t("Cevap için e-posta (isteğe bağlı)", "E-mail for a reply (optional)")}</label>
      <input id="fb-reply" type="email" autoComplete="email" placeholder={t("Cevap için e-posta (isteğe bağlı)", "E-mail for a reply (optional)")} value={reply} onChange={(e) => setReply(e.target.value)} maxLength={200}
        className="w-full rounded-xl border border-line bg-white p-3 text-base" />
      <div className="flex items-center gap-3">
        <button className="btn btn-primary" disabled={state === "sending"}>{state === "sending" ? t("Gönderiliyor", "Sending") : t("Gönder", "Send")}</button>
        <span role="status" className="text-sm">{state === "sent" ? t("Mesajın ulaştı, teşekkürler.", "Message received, thank you.") : state === "error" ? t("Gönderilemedi. Bağlantını kontrol edip tekrar dene.", "Couldn’t send. Check your connection and try again.") : state === "short" ? t("Biraz daha yaz, en az 2 karakter.", "Write a bit more, at least 2 characters.") : state === "limit" ? t("Bu ağdan çok mesaj geldi. Birkaç dakika sonra tekrar dene.", "Too many messages from this network. Try again in a few minutes.") : ""}</span>
      </div>
    </form>
  );
}
