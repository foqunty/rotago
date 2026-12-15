"use client";
import { useT } from "./LangProvider";
export function PrintButton() {
  const t = useT();
  return <button className="btn btn-primary" onClick={() => window.print()}>{t("Yazdır ya da PDF olarak kaydet", "Print or save as PDF")}</button>;
}
