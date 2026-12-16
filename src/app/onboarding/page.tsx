import { getLang } from "@/lib/lang-server";
import { pick } from "@/lib/lang";
import type { Metadata } from "next";
import { Suspense } from "react";
import { getPlaces } from "@/lib/data";
import { Wizard } from "./Wizard";
export async function generateMetadata(): Promise<Metadata> { return { title: pick(await getLang())("Rotanı planla", "Plan your trip") }; }
export default function Onboarding() {
  const options = getPlaces().filter((p) => p.category !== "food" && p.category !== "cafe").map((p) => ({ id: p.id, name: p.name, zone: p.zone }));
  return <Suspense><Wizard options={options} /></Suspense>;
}
