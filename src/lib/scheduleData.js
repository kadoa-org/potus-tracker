import { unstable_cache } from "next/cache";
import { easternNow, mergeDuplicateEvents } from "./schedule";
import { allRows, supabase } from "./supabase";
import { addDays, etDate } from "./travel";
import { stepAt, walk, withCoordinates } from "./whereabouts";

const COLUMNS = "id,event_details,event_datetime,location_name,latitude,longitude,created_at";

/** Schedule rows from an Eastern date on, oldest first. */
export const scheduleSince = (from, until = "9999-12-31") =>
  allRows(() =>
    supabase()
      .from("schedule")
      .select(COLUMNS)
      .gte("event_datetime", `${from}T00:00:00Z`)
      .lte("event_datetime", `${until}T23:59:59Z`)
      .order("event_datetime", { ascending: true })
      .order("id", { ascending: true }),
  );

const DAYS_SHOWN = 7;
// Two more weeks than the page shows, so his location is known even after days without events.
const cachedRows = unstable_cache((from) => scheduleSince(from), ["schedule-rows"], { revalidate: 120 });

/**
 * The schedule as every page and API route reads it: whole days (today, the six before and all that is announced), and
 * his whereabouts. The rows are cached for two minutes; the location is worked out at the time of the request.
 */
export async function loadSchedule(now = new Date()) {
  const clock = easternNow(now);
  const first = addDays(etDate(now), -(DAYS_SHOWN - 1));
  const rows = withCoordinates(await cachedRows(addDays(first, -14)));
  const steps = walk(rows);
  const current = steps.findLastIndex((s) => s.at <= clock);
  const events = mergeDuplicateEvents(
    rows
      .filter((r) => r.event_datetime.slice(0, 10) >= first)
      .map((r) => ({
        id: r.id,
        title: r.event_details,
        time: r.event_datetime,
        locationStr: r.location_name,
        location: { lat: r.latitude, lng: r.longitude },
        collected: r.created_at,
      })),
  ).map(({ collected: _collected, ...event }) => event);
  return {
    clock,
    events,
    // From the current step on, so an open page moves along with the schedule.
    steps: steps.slice(Math.max(current, 0)),
    location: stepAt(steps, clock),
    updated: rows.reduce((a, r) => (r.created_at > a ? r.created_at : a), "") || null,
  };
}
