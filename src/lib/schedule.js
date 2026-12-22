// The FactBase schedule feed carries two kinds of noise that read as low
// quality in search results and on the page: a leading "TBD:" in the event
// details, and a midnight timestamp when only the date (not the time) is known.
// These helpers normalize both so the schedule reads like an authoritative
// source (and matches the clean "8:00 AM · Executive Time" rich snippet Google
// features for competitors).

export function cleanEventTitle(title) {
  return (title || "").replace(/^\s*TBD\s*[:\-–]\s*/i, "").trim();
}

// Wall-clock time label (e.g. "8:55 PM"), or null when the source only had a
// date (stored as 00:00) so callers can show "Time TBD" instead of "12:00 AM".
export function eventTimeLabel(iso) {
  if (!iso) return null;
  const m = String(iso).match(/T(\d{2}):(\d{2})/);
  if (!m) return null;
  const h = parseInt(m[1], 10);
  const min = m[2];
  if (h === 0 && min === "00") return null; // date-only placeholder, not a real time
  const period = h >= 12 ? "PM" : "AM";
  const hr = h === 0 ? 12 : h > 12 ? h - 12 : h;
  return `${hr}:${min} ${period}`;
}

// One event can be stored more than once: the source lists it at the White House, its default location, until the real
// venue is known, and rewords arrivals and departures after the fact. Rows with the same time and title are one event,
// and so are two arrivals (or two departures) in the same minute. The specific venue wins over the White House default,
// then the row collected last. Order is preserved.
const DEFAULT_LOCATION = /^the white house$/i;
const isDefault = (e) => DEFAULT_LOCATION.test((e.locationStr || "").trim());
const moveKind = (title) => title.match(/^the president (arrives|departs)\b/)?.[1];
export function mergeDuplicateEvents(events) {
  const kept = new Map();
  for (const e of events) {
    const title = cleanEventTitle(e.title).toLowerCase();
    const move = eventTimeLabel(e.time) ? moveKind(title) : null;
    const key = `${e.time}|${move ?? title}`;
    const seen = kept.get(key);
    if (!seen) kept.set(key, e);
    else if (isDefault(seen) !== isDefault(e) ? isDefault(seen) && e.locationStr : (e.collected ?? "") > (seen.collected ?? "")) kept.set(key, e);
  }
  const winners = new Set(kept.values());
  return events.filter((e) => winners.has(e));
}

// The schedule's days for a page: today, the days ahead (nearest first) and the days before (newest first).
export function splitDays(events, today) {
  const byDay = new Map();
  for (const e of events) {
    const day = e.time.slice(0, 10);
    byDay.set(day, [...(byDay.get(day) ?? []), e]);
  }
  const days = [...byDay.keys()].sort().map((date) => ({ date, events: inDayOrder(byDay.get(date)) }));
  return {
    today: days.find((d) => d.date === today)?.events ?? [],
    ahead: days.filter((d) => d.date > today),
    before: days.filter((d) => d.date < today).reverse(),
  };
}

const LONG_DAY = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "long", month: "long", day: "numeric" });
export const dayLabel = (date) => LONG_DAY.format(new Date(`${date}T12:00:00Z`));

// Schedule times are Eastern wall-clock times stored with a +00:00 offset ("12:00:00+00:00" is noon in Washington),
// so parsing them as instants put every event four or five hours early. Events are compared with the current
// Eastern wall-clock time as "YYYY-MM-DDTHH:MM" strings instead.
export function easternNow(now = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(now)
      .map((p) => [p.type, p.value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}
// True when the event has not started yet. An event with only a date (no time) counts as upcoming for its whole day.
// `current` is the Eastern wall-clock time to compare with.
export function isUpcoming(event, current = easternNow()) {
  if (!event?.time) return false;
  const wall = String(event.time).slice(0, 16);
  return eventTimeLabel(event.time) ? wall >= current : wall.slice(0, 10) >= current.slice(0, 10);
}

// Time in lowercase without a space, "8:00am", or null for a date-only event.
export const govTime = (iso) => eventTimeLabel(iso)?.replace(" ", "").toLowerCase() ?? null;

// A day's events in the order they happen, with the ones whose time was not announced at the end.
export function inDayOrder(events) {
  const timed = events.filter((e) => eventTimeLabel(e.time)).sort((a, b) => a.time.localeCompare(b.time));
  return [...timed, ...events.filter((e) => !eventTimeLabel(e.time))];
}

// A stored time as the instant it means, for structured data: "2026-12-22T17:00:00+00:00", which is 5 PM in
// Washington, is "2026-12-22T17:00:00-05:00". The offset is the one in force in Washington at that time.
export function easternIso(stored) {
  const wall = String(stored).slice(0, 19);
  const asUtc = Date.parse(`${wall}Z`);
  const offset = [4, 5].find((h) => easternNow(new Date(asUtc + h * 3.6e6)) === wall.slice(0, 16)) ?? 5;
  return `${wall}-0${offset}:00`;
}

// A stored Eastern time on the reader's clock: "2:00pm", with the weekday when it falls on another day there
// ("Wed 1:00am"), or null when the reader's clock shows the same time as Washington's.
export function localTime(stored, timeZone) {
  const wall = String(stored).slice(0, 16);
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone, weekday: "short", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(new Date(easternIso(`${wall}:00`)))
      .map((p) => [p.type, p.value]),
  );
  const local = `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
  if (local === wall) return null;
  const time = govTime(local) ?? "12:00am";
  return local.slice(0, 10) === wall.slice(0, 10) ? time : `${parts.weekday} ${time}`;
}

// Where "now" belongs in a day's events: before the first one with a known time that has not started, otherwise after
// the last one with a known time. Events without a time stay at the end.
export function nowIndex(events, clock) {
  const next = events.findIndex((e) => eventTimeLabel(e.time) && isUpcoming(e, clock));
  return next >= 0 ? next : events.findLastIndex((e) => eventTimeLabel(e.time)) + 1;
}
