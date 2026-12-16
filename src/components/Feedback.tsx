"use client";
import { useState } from "react";
import { track } from "@/lib/client";
import { useT } from "./LangProvider";

export function Feedback() {
  const t = useT();
  const [msg, setMsg] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error" | "short" | "limit">("idle");
  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (msg.trim().length < 2) { setState("short"); return; }
    setState("sending");
    try {
      const r = await fetch("/api/feedback", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ message: msg }) });
      if (r.status === 429) { setState("limit"); return; }
      if (!r.ok) throw new Error();
      const key = process.env.NEXT_PUBLIC_WEB3FORMS_KEY;
      if (key) { // e-mail copy only once our server accepted it (not on a rate-limit refusal, no duplicates on retry)
        await fetch("https://api.web3forms.com/submit", {
          method: "POST", headers: { "content-type": "application/json", accept: "application/json" },
          body: JSON.stringify({ access_key: key, subject: "RotaGo anonim mesaj", message: msg }),
        }).catch(() => {});
      }
      track("feedback_submitted");
      setState("sent"); setMsg("");
    } catch { setState("error"); }
  }
  return (
    <form onSubmit={send} className="space-y-2" aria-labelledby="fb-title">
      <p id="fb-title" className="font-semibold">{t("Anonim mesaj bırak", "Leave an anonymous message")}</p>
      <p className="text-sm text-muted">{t("İsim ya da e-posta istemiyoruz. Ne eksik, ne bozuk, ne işine yaradı?", "We don’t ask for your name or e-mail. What’s missing, broken or useful?")}</p>
      <label htmlFor="fb" className="sr-only">{t("Mesajın", "Your message")}</label>
      <textarea id="fb" placeholder={t("Mesajın", "Your message")} value={msg} onChange={(e) => setMsg(e.target.value)} rows={3} maxLength={2000}
        className="w-full rounded-xl border border-line bg-white p-3 text-base" />
      <div className="flex items-center gap-3">
        <button className="btn btn-primary" disabled={state === "sending"}>{state === "sending" ? t("Gönderiliyor", "Sending") : t("Gönder", "Send")}</button>
        <span role="status" className="text-sm">{state === "sent" ? t("Mesajın ulaştı, teşekkürler.", "Message received, thank you.") : state === "error" ? t("Gönderilemedi. Bağlantını kontrol edip tekrar dene.", "Couldn’t send. Check your connection and try again.") : state === "short" ? t("Biraz daha yaz, en az 2 karakter.", "Write a bit more, at least 2 characters.") : state === "limit" ? t("Bu ağdan çok mesaj geldi. Birkaç dakika sonra tekrar dene.", "Too many messages from this network. Try again in a few minutes.") : ""}</span>
      </div>
    </form>
  );
}
