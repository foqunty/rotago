"use client";
import { useEffect } from "react";
import { track } from "@/lib/client";

/** Error tracking without an extra account (instead of Sentry): uncaught browser errors go to /api/events as
 * client_error and are listed on /stats. Message cut to 60 chars, ids masked; at most 5 per page view. */
export const reportError = (msg: unknown, file = "", line = 0) => {
  if ((window as { __rgErr?: number }).__rgErr! >= 5) return;
  (window as { __rgErr?: number }).__rgErr = ((window as { __rgErr?: number }).__rgErr ?? 0) + 1;
  const mask = (s: string) => s.replace(/[0-9a-f]{8}-[0-9a-f-]{27,}/gi, ":id").replace(/\d{4,}/g, "#");
  track("client_error", { msg: mask(String(msg ?? "")).slice(0, 60), file: mask(file.split("/").pop() ?? "").slice(0, 60), line, path: mask(location.pathname).slice(0, 60) });
};

export function ErrorTrack() {
  useEffect(() => {
    const onErr = (e: ErrorEvent) => reportError(e.message, e.filename, e.lineno);
    const onRej = (e: PromiseRejectionEvent) => reportError(e.reason instanceof Error ? e.reason.message : e.reason, "promise");
    window.addEventListener("error", onErr); window.addEventListener("unhandledrejection", onRej);
    return () => { window.removeEventListener("error", onErr); window.removeEventListener("unhandledrejection", onRej); };
  }, []);
  return null;
}
