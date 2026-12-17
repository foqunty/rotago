import crypto from "node:crypto";
import { STEP_NAMES, STEP_ORDER } from "@/lib/onboarding";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { store } from "@/lib/store";
import { safeEqual } from "@/lib/session";
import { allow, clientKey } from "@/lib/ratelimit";
import { abRow, cameBack, paywallToCheckout } from "@/lib/ab-stats";
import { DEMO_COOKIE, demoCookie, isDemo } from "@/lib/demo";

// Admin key is posted once; the browser keeps only an HMAC of it in an httpOnly cookie (never in the URL or Referer).
const adminToken = (key: string) => crypto.createHmac("sha256", process.env.APP_SECRET!).update("admin:" + key).digest("hex");

async function login(form: FormData) {
  "use server";
  const admin = process.env.ADMIN_KEY, key = form.get("key");
  // Key guessing: 10 tries per IP per 15 minutes (per instance, like every limit here).
  if (!allow(`stats-login:${clientKey(new Request("http://x", { headers: await headers() }))}`, 10, 15 * 60_000).ok) redirect("/stats");
  if (admin && typeof key === "string" && safeEqual(key, admin)) {
    (await cookies()).set("rg_admin", adminToken(admin), { httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", maxAge: 8 * 3600, path: "/stats" });
  }
  redirect("/stats");
}
/** Demo view: the owner's own plans open fully on screen for a presentation; nothing is paid or saved. */
async function demo(form: FormData) {
  "use server";
  const jar = await cookies(), admin = process.env.ADMIN_KEY, c = jar.get("rg_admin")?.value;
  if (!admin || !c || !safeEqual(c, adminToken(admin))) redirect("/stats");
  if (form.get("on") === "1") { const d = demoCookie(); jar.set(d.name, d.value, d.options); } else jar.delete(DEMO_COOKIE);
  redirect("/stats");
}
export const metadata = { title: "Ölçüm", robots: { index: false } };

// 17.12 UX commits: a before/after cut at their deploy, not an A/B test.
const UX_SINCE = "2026-12-17T14:15:00.000Z";
const CUT = Date.parse(UX_SINCE); // compare instants: the database may return "+00:00" instead of "Z" // first deploy with these commits (9632e14); main: set to the exact deploy time if it differs
const UX_EVENTS = ["resume_clicked", "stop_marked_done", "local_to_plan_clicked", "shared_guest_plan_clicked", "saved_undo"];
const FUNNEL = ["landing_viewed", "onboarding_started", "onboarding_completed", "preview_viewed", "paywall_viewed", "checkout_started", "payment_completed"];

export default async function Stats() {
  const admin = process.env.ADMIN_KEY;
  const c = (await cookies()).get("rg_admin")?.value;
  if (!admin || !c || !safeEqual(c, adminToken(admin))) return (
    <form action={login} className="mx-auto max-w-sm px-5 pt-16 space-y-3">
      <label className="block font-semibold" htmlFor="key">Yönetici anahtarı</label>
      <input id="key" name="key" type="password" autoComplete="off" className="w-full rounded-xl border border-line px-3 py-2" />
      <button className="btn btn-primary">Gir</button>
    </form>
  );
  const ev = (await store.events());
  const users = (name: string, filter?: (p: Record<string, unknown> | undefined) => boolean) =>
    new Set(ev.filter((e) => e.name === name && (!filter || filter(e.props))).map((e) => e.sid)).size;
  const steps = STEP_ORDER.slice(0, -1).map((i) => ({ i, n: users("onboarding_step_completed", (p) => p?.step === i) })); // screen order; the last screen submits
  const top = FUNNEL.map((name) => ({ name, n: users(name) }));
  const max = Math.max(1, ...top.map((t) => t.n), ...steps.map((s) => s.n));
  const fb = (await store.feedback()).slice(-30).reverse();
  const refunds = (await store.refundRequests()).slice().reverse(); // all of them, not cut: each is money to send back
  const hooks = ev.filter((e) => e.name === "webhook_received").slice(-20).reverse();
  const errs = ev.filter((e) => e.name === "client_error").slice(-30).reverse();
  return (
    <div className="mx-auto max-w-4xl px-5 pt-8">
      <form action={demo} className="mb-6 rounded-xl border border-line p-4 text-sm">
        <p className="font-semibold">Demo modu {await isDemo() ? "açık" : "kapalı"}</p>
        <p className="text-muted mt-1">Açıkken bu tarayıcıda oluşturduğun planların tüm günleri ekranda açılır (8 saat). Ödeme yapılmış sayılmaz, hiçbir şey kaydedilmez; takvim ve paylaşım linki gibi ücretli işlemler çalışmaz.</p>
        <input type="hidden" name="on" value={await isDemo() ? "0" : "1"} />
        <button className="btn btn-primary mt-2">{await isDemo() ? "Demo modunu kapat" : "Demo modunu aç"}</button>
      </form>
      <h1 className="font-display text-3xl font-bold text-pine">Funnel (tekil tarayıcı)</h1>
      <p className="text-sm text-muted">Gerçek olaylardan sayılır; örneklem küçükse sonuçlar ipucudur.</p>
      {[["Ana akış", top.map((t) => ({ label: t.name, n: t.n }))], ["Onboarding adımları", steps.map((s) => ({ label: STEP_NAMES[s.i], n: s.n }))]].map(([title, rows]) => (
        <section key={title as string} className="mt-6">
          <h2 className="font-display text-xl font-bold">{title as string}</h2>
          <ul className="mt-2 space-y-1">
            {(rows as { label: string; n: number }[]).map((r) => (
              <li key={r.label} className="grid grid-cols-[11rem_1fr_3rem] items-center gap-2 text-sm tnum">
                <span>{r.label}</span><span className="h-4 rounded bg-pine" style={{ width: `${(r.n / max) * 100}%`, minWidth: 2 }} /><span className="text-right">{r.n}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <section className="mt-8">
        <h2 className="font-display text-xl font-bold">Paywall deneyi (T10)</h2>
        <p className="text-sm text-muted">A: yalnız toplam fiyat. B: aynı toplam fiyat, altında küçük “gün başına yaklaşık” satırı (16.12’ye kadar B önce gün başına fiyatı büyük gösteriyordu). Tarayıcı başına sabit. Hepsi bu sürümü gören tarayıcılar üzerinden sayılır: “Ödemeye geçti” yükseltmeleri saymaz, “Ödedi” = bu sürümü görüp ödeme sonrası sayfaya dönen tarayıcı. 17.12’den önceki kayıtlarda tek kilitli günlü planlar A’ya, yükseltmeler ödemeye geçişe karışmış olabilir; o günlerin verisini ayrı okuyun. Örneklem küçük: sonuç ipucudur.</p>
        <table className="mt-2 w-full text-sm tnum"><thead><tr className="text-left text-muted"><th>Sürüm</th><th>Paywall gördü</th><th>Ödemeye geçti</th><th>Ödedi</th><th>Gördü → ödedi</th></tr></thead>
          <tbody>{(["A", "B"] as const).map((v) => {
            const { seen, went, paid: paidN } = abRow(ev, v);
            return <tr key={v} className="border-t border-line"><td className="font-semibold">{v}</td><td>{seen}</td><td>{went}</td><td>{paidN}</td><td>{seen ? `%${Math.round((paidN / seen) * 100)}` : "—"}</td></tr>;
          })}</tbody></table>
      </section>
      <section className="mt-8">
        <h2 className="font-display text-xl font-bold">17.12 değişiklikleri: önce / sonra</h2>
        <p className="text-sm text-muted">Önce/sonra karşılaştırması, A/B değil: başka şeyler de değişti ve örneklem küçükken yalnız ipucudur. Ayrım: {UX_SINCE.slice(0, 16).replace("T", " ")} UTC. Dikkat: 17.12 ~15:30 UTC’de 2 günlük fiyat kademesi (Tam 80 / Grup 140) geldi; paywall → ödeme farkının bir kısmı fiyattan olabilir.</p>
        <table className="mt-2 w-full text-sm tnum"><thead><tr className="text-left text-muted"><th>Ölçü</th><th>Önce</th><th>Sonra</th></tr></thead>
          <tbody>
            {([["Paywall gördü → ödemeye geçti", paywallToCheckout], ["Tarayıcı → 2+ farklı günde geldi", cameBack]] as const).map(([label, f]) => (
              <tr key={label} className="border-t border-line"><td>{label}</td>{[f(ev.filter((e) => Date.parse(e.at) < CUT)), f(ev.filter((e) => Date.parse(e.at) >= CUT))].map(([n, k], i) => <td key={i}>{k}/{n}{n ? ` (%${Math.round((k / n) * 100)})` : ""}</td>)}</tr>
            ))}
            {UX_EVENTS.map((name) => <tr key={name} className="border-t border-line"><td>{name}</td><td>—</td><td>{users(name)}</td></tr>)}
          </tbody></table>
      </section>
      <section className="mt-8">
        <h2 className="font-display text-xl font-bold">Tarayıcı hataları (son 30)</h2>
        {errs.length === 0 ? <p className="text-sm text-muted mt-2">Henüz hata yok.</p> : (
          <table className="mt-2 w-full text-sm tnum"><thead><tr className="text-left text-muted"><th>Zaman</th><th>Sayfa</th><th>Hata</th><th>Yer</th></tr></thead>
            <tbody>{errs.map((h, i) => <tr key={i} className="border-t border-line">
              <td>{h.at.slice(0, 19).replace("T", " ")}</td><td>{String(h.props?.path ?? "—")}</td><td>{String(h.props?.msg ?? "—")}</td><td>{`${h.props?.file ?? ""}:${h.props?.line ?? ""}`}</td>
            </tr>)}</tbody></table>
        )}
      </section>
      <section className="mt-8">
        <h2 className="font-display text-xl font-bold">iyzico bildirimleri (son 20)</h2>
        {hooks.length === 0 ? <p className="text-sm text-muted mt-2">Henüz bildirim gelmedi.</p> : (
          <table className="mt-2 w-full text-sm tnum"><thead><tr className="text-left text-muted"><th>Zaman</th><th>Olay</th><th>Durum</th><th>Sipariş</th><th>İmza</th></tr></thead>
            <tbody>{hooks.map((h, i) => <tr key={i} className="border-t border-line">
              <td>{h.at.slice(0, 19).replace("T", " ")}</td><td>{String(h.props?.eventType ?? "—")}</td><td>{String(h.props?.status ?? "—")}</td><td>{String(h.props?.order ?? "—")}</td>
              <td className={h.props?.valid ? "text-pine font-semibold" : "text-signal-ink font-semibold"}>{h.props?.valid ? "V3 geçerli" : h.props?.signed ? "imza hatalı" : "imza yok"}</td>
            </tr>)}</tbody></table>
        )}
      </section>
      <section className="mt-8">
        <h2 className="font-display text-xl font-bold">İade istekleri ({refunds.length})</h2>
        <p className="text-sm text-muted">Sunucu yazar, sahibi ve 14 gün kontrol edilmiştir. İadeyi iyzico panelinden ödeme numarasıyla yap.</p>
        <ul className="mt-2 space-y-2 text-sm">{refunds.map((r) => <li key={r.sid} className="rounded-xl bg-white border border-line p-3"><span className="text-muted">{r.at.slice(0, 16)}</span> {r.sid} · {String(r.props?.packageId)} · {String(r.props?.amountTRY)} TL · iyzico {String(r.props?.paymentId)} · ödeme {String(r.props?.paidAt).slice(0, 10)}</li>)}</ul>
      </section>
      <section className="mt-8">
        <h2 className="font-display text-xl font-bold">Son anonim mesajlar</h2>
        <ul className="mt-2 space-y-2 text-sm">{fb.map((f) => <li key={f.at} className="rounded-xl bg-white border border-line p-3"><span className="text-muted">{f.at.slice(0, 16)}</span> {f.message}</li>)}</ul>
      </section>
    </div>
  );
}
