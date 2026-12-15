import type { Photo } from "@/lib/photos";

export function PhotoCredit({ p, label }: { p: Photo; label: string }) {
  return (
    <span>
      {label}: <a className="underline" href={p.page} target="_blank" rel="noopener noreferrer">{p.author || "Wikimedia Commons"}</a>,{" "}
      {p.licenseUrl ? <a className="underline" href={p.licenseUrl} target="_blank" rel="noopener noreferrer">{p.license}</a> : p.license}
    </span>
  );
}
