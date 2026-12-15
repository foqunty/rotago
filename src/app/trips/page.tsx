"use client";
import Link from "next/link";
import { useEffect, useState } from "react";

export default function Trips() {
  const [ids, setIds] = useState<string[] | null>(null);
  useEffect(() => { try { setIds(JSON.parse(localStorage.getItem("rg_trips") ?? "[]")); } catch { setIds([]); } }, []);
  if (!ids) return null;
  return (
    <div className="mx-auto max-w-3xl px-5 pt-8">
      <h1 className="font-display text-4xl font-bold text-forest">Rotalarım</h1>
      {ids.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-line p-8 text-center">
          <p className="font-semibold">Bu tarayıcıda henüz rota yok.</p>
          <Link href="/onboarding" className="btn btn-accent mt-4">Rotanı oluştur</Link>
        </div>
      ) : (
        <ul className="mt-6 space-y-2">
          {ids.map((id, i) => (
            <li key={id}><Link href={`/trips/${id}`} className="block rounded-2xl bg-white border border-line p-4 font-semibold hover:border-forest">Rota {ids.length - i}</Link></li>
          ))}
        </ul>
      )}
    </div>
  );
}
