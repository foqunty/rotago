import { getFares } from "@/lib/data";
import { getTransport } from "@/lib/venues";
import type { Lang } from "@/lib/lang";
import { locale, pick } from "@/lib/lang";

const Src = ({ href, at, lang }: { href: string | null; at?: string; lang: Lang }) => href
  ? <p className="mt-2 text-xs text-muted"><a className="underline" href={href} target="_blank" rel="noopener noreferrer">{pick(lang)("Kaynak", "Source")}</a>{at && `, ${at}`}</p> : null;

const Box = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="rounded-2xl bg-white border border-line p-5"><h2 className="font-display text-xl font-bold text-pine">{title}</h2>{children}</section>
);
const Row = ({ k, v }: { k: string; v: string }) => <div className="flex justify-between gap-4 py-1.5 border-b border-line last:border-0"><dt>{k}</dt><dd className="tnum font-semibold">{v}</dd></div>;

export function Transport({ lang }: { lang: Lang }) {
  const t = pick(lang);
  const f = getFares();
  const tr = getTransport();
  const tl = (n: number | null) => (n == null ? t("bilinmiyor", "unknown") : `${n.toLocaleString(locale(lang), { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })} TL`);
  return (
    <div className="mt-6 grid gap-4 md:grid-cols-2">
      <Box title={t("Havalimanından şehre", "Airport to the city")}>
        <dl className="mt-3 text-sm">{tr.airport.map((a) => <Row key={a.from + a.to + a.by} k={`${a.from} → ${a.to} (${a.by})`} v={tl(a.priceTRY)} />)}</dl>
        <Src href={tr.airportSource} at={tr.airportCheckedAt} lang={lang} />
      </Box>
      <Box title="İstanbulkart">
        <dl className="mt-3 text-sm">
          <Row k={t("Tam biniş", "Full fare")} v={tl(f.istanbulkartFullTRY)} />
          <Row k={t("Öğrenci binişi", "Student fare")} v={tl(f.istanbulkartStudentTRY)} />
          {tr.transfers.full.map((n, i) => <Row key={i} k={t(`${i + 1}. aktarma (tam / öğrenci)`, `Transfer ${i + 1} (full / student)`)} v={`${tl(n)} / ${tl(tr.transfers.student[i])}`} />)}
        </dl>
        <Src href={f.fareSource ?? null} at={f.fareCheckedAt} lang={lang} />
      </Box>
      <Box title={t("Kartsız: Elektronik Bilet", "No card: Electronic Ticket")}>
        <dl className="mt-3 text-sm">{tr.electronic.rides.map(([n, p]) => <Row key={n} k={t(`${n} geçiş`, `${n} ride${n > 1 ? "s" : ""}`)} v={tl(p)} />)}</dl>
        <Src href={tr.electronic.source} at={tr.electronic.checkedAt} lang={lang} />
      </Box>
      <Box title={t("Vapur (tam / öğrenci)", "Ferry (full / student)")}>
        <dl className="mt-3 text-sm">{tr.ferries.lines.map(([l, a, s]) => <Row key={l} k={l} v={`${tl(a)} / ${tl(s)}`} />)}</dl>
        <Src href={tr.ferries.source} at={tr.ferries.checkedAt} lang={lang} />
      </Box>
      <Box title={t("Taksi (sarı)", "Taxi (yellow)")}>
        <dl className="mt-3 text-sm">
          <Row k={t("Açılış", "Start")} v={tl(f.taxi.openingTRY)} />
          <Row k={t("Kilometre", "Per km")} v={tl(f.taxi.perKmTRY)} />
          <Row k={t("En az", "Minimum")} v={tl(f.taxi.minimumTRY)} />
        </dl>
        <Src href={f.taxi.source} at={f.taxi.checkedAt} lang={lang} />
      </Box>
    </div>
  );
}
