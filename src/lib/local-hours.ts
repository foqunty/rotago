import { fits, hoursOn } from "./province-plan";
import type { LocalPlace } from "./local";

const DOW = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const parts = (d: Date) => Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Istanbul", weekday: "short", month: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(d).map((x) => [x.type, x.value]));

/** The local planner's "is it open then?" check, in Türkiye time whatever the device's zone.
 * Weekend = Saturday+Sunday: from now on Saturday, from 10:00 on the coming Saturday on other days, and only what is left
 * of today on a Sunday (days becomes 1). OSM hours are read for the planned day's weekday and month; a visit must fit
 * inside one window (not across a lunch break); after midnight the previous evening's late window also counts. */
export function localHours(now: Date, weekend: boolean) {
  const p = parts(now), today = DOW.indexOf(p.weekday);
  const sunday = weekend && today === 6;
  const dow = sunday ? 6 : weekend ? 5 : today;
  const lead = weekend && !sunday && today !== 5 ? 5 - today : 0; // days from today to the plan's first day
  const nowMin = weekend && !sunday && today !== 5 ? 10 * 60 : Number(p.hour) * 60 + Number(p.minute);
  const month = (offset: number) => Number(parts(new Date(now.getTime() + offset * 86_400_000)).month) - 1;
  /** The planned weekday (0 = Monday), month (0 = January) and minute of day of a visit. */
  const when = (day: number, startMin: number) => {
    const abs = (day ? 10 * 60 : nowMin) + startMin; // a weekend's second day starts at 10:00
    const roll = Math.floor(abs / 1440), off = lead + day + roll;
    return { dow: (dow + day + roll) % 7, month: month(off), prevMonth: month(off - 1), min: abs % 1440, roll };
  };
  const open = (pl: LocalPlace, day: number, startMin: number, minutes: number, cat?: string) => {
    const w0 = when(day, startMin);
    if (cat === "breakfast" && (w0.min < 6 * 60 || w0.min >= 12 * 60)) return false; // a "Kahvaltı" stop after dinner contradicts its label
    const box = pl.official?.boxOffice; // muze.gov.tr's last entry: no visit starts after it
    if (box && w0.min > +box.slice(0, 2) * 60 + +box.slice(3)) return false;
    // Always also yesterday's window: at 00:30 an "11:00-04:00" place is still open from the evening before.
    const prev = hoursOn(pl.openingHours, (w0.dow + 6) % 7, w0.prevMonth);
    // A window over 20 hours ("11:00-10:00") is a typo, not a 23-hour döner shop; "22:00-07:00" is a real night venue.
    const typo = prev && (prev.parts ?? [prev]).some((x) => x.close - x.open > 20 * 60);
    if (prev && !typo && fits(prev, w0.min + 1440, minutes)) return true;
    const w = hoursOn(pl.openingHours, w0.dow, w0.month);
    if (w === false) return false;
    if (!w) return true; // unknown hours: stays in, shown as unverified
    return fits(w, w0.min, minutes);
  };
  return { open, when, days: (wanted: 1 | 2): 1 | 2 => (sunday ? 1 : wanted) };
}
