import type { Metadata } from "next";
import { getLang } from "@/lib/lang-server";
import { pick } from "@/lib/lang";
import { LocalClient } from "./LocalClient";

export async function generateMetadata(props: PageProps<"/local">): Promise<Metadata> {
  const t = pick(await getLang());
  const intent = (await props.searchParams).intent;
  const title = intent === "food" ? t("Ne yesek, nerede kahve içsek?", "Where shall we eat?") : intent === "stay" ? t("Nerede kalsam?", "Where should I stay?") : intent === "surprise" ? t("Bana sürpriz yap", "Surprise me") : t("Bugün ne yapsak?", "What shall we do today?");
  return { title };
}

/** Free local mode, no account and no payment: ?intent=today|food|fun|outdoor|stay|surprise&city=Gaziantep */
export default async function Local(props: PageProps<"/local">) {
  const sp = await props.searchParams;
  const s = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string).slice(0, 40) : "");
  const shared = Object.fromEntries(["city", "district", "who", "group", "budget", "time", "cats", "seed", "go"].map((k) => [k, typeof sp[k] === "string" ? (sp[k] as string).slice(0, 300) : undefined]));
  return <LocalClient intent={s("intent")} city={s("city")} shared={shared} />;
}
