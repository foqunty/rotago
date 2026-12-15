"use client";
import { useState } from "react";
import { track } from "@/lib/client";

export function Feedback() {
  const [msg, setMsg] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (msg.trim().length < 2) return;
    setState("sending");
    try {
      const r = await fetch("/api/feedback", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ message: msg }) });
      const key = process.env.NEXT_PUBLIC_WEB3FORMS_KEY;
      if (key) {
        await fetch("https://api.web3forms.com/submit", {
          method: "POST", headers: { "content-type": "application/json", accept: "application/json" },
          body: JSON.stringify({ access_key: key, subject: "RotaGo anonim mesaj", message: msg }),
        }).catch(() => {});
      }
      if (!r.ok) throw new Error();
      track("feedback_submitted");
      setState("sent"); setMsg("");
    } catch { setState("error"); }
  }
  return (
    <form onSubmit={send} className="space-y-2" aria-labelledby="fb-title">
      <p id="fb-title" className="font-semibold">Anonim mesaj bırak</p>
      <p className="text-sm text-muted">İsim ya da e-posta istemiyoruz. Ne eksik, ne bozuk, ne işine yaradı?</p>
      <label htmlFor="fb" className="sr-only">Mesajın</label>
      <textarea id="fb" value={msg} onChange={(e) => setMsg(e.target.value)} rows={3} maxLength={2000}
        className="w-full rounded-xl border border-line bg-white p-3 text-base" placeholder="Mesajın" />
      <div className="flex items-center gap-3">
        <button className="btn btn-primary" disabled={state === "sending"}>{state === "sending" ? "Gönderiliyor" : "Gönder"}</button>
        <span role="status" className="text-sm">{state === "sent" ? "Mesajın ulaştı, teşekkürler." : state === "error" ? "Gönderilemedi. Bağlantını kontrol edip tekrar dene." : ""}</span>
      </div>
    </form>
  );
}
