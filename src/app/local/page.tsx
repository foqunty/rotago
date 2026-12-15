import type { Metadata } from "next";
import { getLang } from "@/lib/lang-server";
import { pick } from "@/lib/lang";
import { LocalClient } from "./LocalClient";

export async function generateMetadata(): Promise<Metadata> { return { title: pick(await getLang())("Bugün ne yapsak?", "What shall we do today?") }; }

/** Free local mode, no account and no payment: ?intent=today|food|fun|outdoor|stay|surprise&city=Gaziantep */
export default async function Local(props: PageProps<"/local">) {
  const sp = await props.searchParams;
  const s = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string).slice(0, 40) : "");
  return <LocalClient intent={s("intent")} city={s("city")} />;
}
