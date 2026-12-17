import { NextResponse } from "next/server";
import { store } from "@/lib/store";
import { limited } from "@/lib/ratelimit";

// payment_completed is written only by settle() after iyzico confirms, never by the browser.
const ALLOWED = new Set([
  "landing_viewed", "personal_note_added", "explore_opened", "search_performed", "location_viewed", "location_saved", "onboarding_started",
  "onboarding_step_completed", "onboarding_completed", "itinerary_generated", "preview_viewed", "paywall_viewed",
  "package_selected", "checkout_started", "payment_success_viewed", "payment_failed", "itinerary_unlocked",
  "external_navigation_launched", "calendar_downloaded", "print_opened", "feedback_submitted", "stop_swapped", "stop_swap_undone", "local_plan_created", "local_plan_shared", "app_install_clicked", "app_installed", "login_started", "login_completed", "welcome_guest",
  "resume_clicked", "stop_marked_done", "local_to_plan_clicked", "shared_guest_plan_clicked", "saved_undo", // 17.12 UX changes, no props (counted on /stats)
  "client_error", // ErrorTrack: uncaught browser errors (masked message, file, line, path)
]);

export async function POST(req: Request) {
  const blocked = limited(req, "events", 300, 60_000, "Too many events.");
  if (blocked) return blocked;
  const b = await req.json().catch(() => null);
  if (!b || !ALLOWED.has(b.name) || typeof b.sid !== "string" || b.sid.length > 64) return NextResponse.json({ ok: false }, { status: 400 });
  // Only flat, short, non-location props are stored (no coordinates, no free text).
  const props: Record<string, string | number | boolean> = {};
  for (const [k, v] of Object.entries(b.props ?? {}).slice(0, 8)) {
    if (/lat|lng|coord|email|name|place|trip|answer|days|people|budget|city|district|interest|date/i.test(k)) continue; // privacy notice: no places, trips or answers in analytics
    if (typeof v === "number" || typeof v === "boolean" || (typeof v === "string" && v.length <= 60)) props[k] = v;
  }
  await store.addEvent({ name: b.name, sid: b.sid, at: new Date().toISOString(), props });
  return NextResponse.json({ ok: true });
}
