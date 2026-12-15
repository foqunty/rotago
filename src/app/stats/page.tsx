import { store } from "@/lib/store";
import { safeEqual } from "@/lib/session";
export const metadata = { title: "Ölçüm", robots: { index: false } };

const FUNNEL = ["landing_viewed", "onboarding_started", "onboarding_completed", "preview_viewed", "paywall_viewed", "checkout_started", "payment_completed"];

export default async function Stats(props: PageProps<"/stats">) {
  const { key } = await props.searchParams;
  const admin = process.env.ADMIN_KEY;
  if (!admin || typeof key !== "string" || !safeEqual(key, admin)) return <p className="p-10">Yetkisiz.</p>;
  const ev = store.events();
  const users = (name: string, filter?: (p: Record<string, unknown> | undefined) => boolean) =>
    new Set(ev.filter((e) => e.name === name && (!filter || filter(e.props))).map((e) => e.sid)).size;
  const steps = Array.from({ length: 19 }, (_, i) => ({ i, n: users("onboarding_step_completed", (p) => p?.step === i) }));
  const top = FUNNEL.map((name) => ({ name, n: users(name) }));
  const max = Math.max(1, ...top.map((t) => t.n), ...steps.map((s) => s.n));
  const fb = store.feedback().slice(-30).reverse();
  return (
    <div className="mx-auto max-w-4xl px-5 pt-8">
      <h1 className="font-display text-3xl font-bold text-forest">Funnel (tekil tarayıcı)</h1>
      <p className="text-sm text-muted">Gerçek olaylardan sayılır; örneklem küçükse sonuçlar ipucudur.</p>
      {[["Ana akış", top.map((t) => ({ label: t.name, n: t.n }))], ["Onboarding adımları", steps.map((s) => ({ label: `adım ${s.i + 1}`, n: s.n }))]].map(([title, rows]) => (
        <section key={title as string} className="mt-6">
          <h2 className="font-display text-xl font-bold">{title as string}</h2>
          <ul className="mt-2 space-y-1">
            {(rows as { label: string; n: number }[]).map((r) => (
              <li key={r.label} className="grid grid-cols-[11rem_1fr_3rem] items-center gap-2 text-sm tnum">
                <span>{r.label}</span><span className="h-4 rounded bg-forest" style={{ width: `${(r.n / max) * 100}%`, minWidth: 2 }} /><span className="text-right">{r.n}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <section className="mt-8">
        <h2 className="font-display text-xl font-bold">Son anonim mesajlar</h2>
        <ul className="mt-2 space-y-2 text-sm">{fb.map((f) => <li key={f.at} className="rounded-xl bg-white border border-line p-3"><span className="text-muted">{f.at.slice(0, 16)}</span> {f.message}</li>)}</ul>
      </section>
    </div>
  );
}
