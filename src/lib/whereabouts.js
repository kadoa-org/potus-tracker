// Where the President is at a given moment, worked out from his public schedule. One function for every caller: the
// pages, the API and the travel map all read `walk`.
//
// The schedule stores Eastern wall-clock times labelled +00:00, so moments are compared as Eastern "YYYY-MM-DDTHH:MM"
// strings, never as instants. That holds across daylight saving time without any offset arithmetic.
//
// The schedule mixes plans with what the press pool reported, so not every row says where he is:
// - rows without a time, "TBD" rows, press pool call times, lids and other people's events are not used;
// - when rows of the same minute disagree, the one collected last is the correction;
// - a move of more than 80 km counts only after a reported departure, or once a second row places him there too. Plans
//   carry the White House as a default location, so plans alone return him there only when they span two days;
// - a move faster than an aircraft flies is a mix-up in the source and is not used, unless it is the reported arrival
//   after a departure (then only the reported times are off).
import { easternNow, eventTimeLabel } from "./schedule";

const EARTH_KM = 6371;
const RAD = Math.PI / 180;
export const NEAR_KM = 80;
const MAX_KMH = 1000;
// An event he could only make at full cruising speed, door to door, is a plan he is running late for.
const PLAN_KMH = 850;
// A plan for a place he has just flown out of stays in the schedule; it is not evidence that he is back.
const STALE_PLAN_HOURS = 3;
// How long a departure without a reported arrival still counts as traveling.
const MAX_TRAVEL_HOURS = 20;

export const km = (a, b) =>
  2 *
  EARTH_KM *
  Math.asin(
    Math.sqrt(
      Math.sin(((b.lat - a.lat) * RAD) / 2) ** 2 +
        Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.sin(((b.lon - a.lon) * RAD) / 2) ** 2,
    ),
  );

// Fixed coordinates for the places he uses most. The geocoder returned none for some White House rooms and for Palm
// Beach's airport since its renaming, and put Morristown's airport 49 km off once.
const FIXED_PLACES = [
  [/^(the white house|oval office|private dining room|grand foyer|east room|cabinet room|roosevelt room|rose garden|south lawn|state dining room|the sticks)\b/i, 38.8977, -77.0365],
  [/^joint base andrews/i, 38.8108, -76.867],
  [/^(president donald j\.? trump|palm beach) international airport/i, 26.6832, -80.0956],
  [/^mar-a-lago/i, 26.677, -80.037],
  [/^trump national golf club bedminster/i, 40.6447, -74.6958],
  [/^morristown (municipal )?airport/i, 40.7994, -74.4149],
];

/** Fills and corrects the coordinates of schedule rows: a fixed place first, then the same location's most common ones. */
export function withCoordinates(rows) {
  const seen = new Map();
  for (const r of rows) {
    if (r.latitude == null || r.longitude == null) continue;
    const counts = seen.get(r.location_name) ?? new Map();
    const key = `${r.latitude.toFixed(2)},${r.longitude.toFixed(2)}`;
    const entry = counts.get(key) ?? { n: 0, lat: r.latitude, lon: r.longitude };
    entry.n++;
    counts.set(key, entry);
    seen.set(r.location_name, counts);
  }
  return rows.map((r) => {
    const fixed = FIXED_PLACES.find(([re]) => re.test(r.location_name ?? ""));
    if (fixed) return { ...r, latitude: fixed[1], longitude: fixed[2] };
    const best = [...(seen.get(r.location_name)?.values() ?? [])].sort((a, b) => b.n - a.n)[0];
    return best ? { ...r, latitude: best.lat, longitude: best.lon } : r;
  });
}

const ABOUT_HIM = /\bthe president\b(?! of\b)|\b(president|donald) trump\b/i;
const NOT_HIM = /\bvice president\b|^press briefing\b|^white house press office\b|\bpool call time\b/i;
const IN_THE_AIR = /\b(aboard|on board) (air force one|marine one)\b/i;
const kindOf = (details) => (/\barrives\b/i.test(details) ? "arrives" : /\bdeparts\b/i.test(details) ? "departs" : "event");
const wall = (iso) => String(iso).slice(0, 16);
const hoursBetween = (a, b) => (Date.parse(`${b}:00Z`) - Date.parse(`${a}:00Z`)) / 3.6e6;

// The rows that say where he is, in order.
function evidence(rows) {
  const usable = withCoordinates(rows)
    .filter((r) => r.latitude != null && r.longitude != null && eventTimeLabel(r.event_datetime))
    .filter((r) => {
      const d = r.event_details ?? "";
      return !/^\s*TBD/i.test(d) && ABOUT_HIM.test(d) && !NOT_HIM.test(d) && !IN_THE_AIR.test(d);
    })
    .map((r) => ({ at: wall(r.event_datetime), kind: kindOf(r.event_details), name: (r.location_name ?? "").trim(), lat: r.latitude, lon: r.longitude, details: r.event_details, collected: r.created_at ?? "" }));
  const byMinute = new Map();
  for (const e of usable) byMinute.set(e.at, [...(byMinute.get(e.at) ?? []), e]);
  const order = { arrives: 0, event: 1, departs: 2 };
  return [...byMinute.keys()].sort().flatMap((at) => {
    const group = byMinute.get(at);
    const latest = group.reduce((a, b) => (b.collected > a.collected ? b : a));
    return group.filter((e) => km(e, latest) < 1).sort((a, b) => order[a.kind] - order[b.kind]);
  });
}

// "The President departs Joint Base Andrews for Miami International Airport [5:19 PM Local]" is going to
// "Miami International Airport".
export function destinationOf(details) {
  const m = String(details ?? "").match(/\bdeparts\b.*?\s(?:en route(?: to)?|for)\s+(.+)$/i);
  if (!m) return null;
  const place = m[1].replace(/\s*[[(].*$/, "").replace(/\s+-\s+ETA.*$/i, "").replace(/,?\s+(en route|via)\s.*$/i, "").replace(/^the (?=white house)/i, "The ").trim();
  return place && !/^(his|a|an)\s/i.test(place) ? place : null;
}

/**
 * Every change of his whereabouts, oldest first. Each step only uses rows up to its own time, so the last step at or
 * before a moment is what was known at that moment.
 * @returns {{ at: string, status: "at" | "traveling", name: string, lat: number, lon: number, to: string | null }[]}
 */
export function walk(rows) {
  const steps = [];
  let pending = null;
  for (const e of evidence(rows)) {
    const last = steps.at(-1);
    if (last) {
      const dist = km(last, e);
      const hours = Math.max(hoursBetween(last.at, e.at), 1 / 60);
      if (dist > NEAR_KM) {
        const landed = last.status === "traveling" && e.kind === "arrives";
        if (!landed && dist / hours > (e.kind === "event" ? PLAN_KMH : MAX_KMH)) continue;
        const second = pending && km(pending, e) < NEAR_KM;
        const reported = e.kind !== "event" || pending?.kind !== "event";
        const likely = placeName(e.name) !== "The White House" || pending?.at.slice(0, 10) !== e.at.slice(0, 10);
        if (last.status !== "traveling" && !(second && (reported || likely))) {
          if (!second) pending = e;
          continue;
        }
      } else if (last.status === "traveling" && last.far && e.kind !== "arrives" && hours < STALE_PLAN_HOURS) continue;
    }
    pending = null;
    const traveling = e.kind === "departs";
    const to = traveling ? destinationOf(e.details) : null;
    steps.push({ at: e.at, status: traveling ? "traveling" : "at", name: e.name, lat: e.lat, lon: e.lon, to, far: traveling && /\b(airport|air ?base|joint base|air force base)\b/i.test(e.name) });
  }
  return steps;
}

/**
 * The step that holds at an Eastern wall-clock time, or null. A departure with no arrival after MAX_TRAVEL_HOURS reads
 * "left": he is known to have gone, not where to.
 */
export function stepAt(steps, clock) {
  const step = steps.findLast((s) => s.at <= clock);
  if (!step) return null;
  const stuck = step.status === "traveling" && hoursBetween(step.at, clock) > MAX_TRAVEL_HOURS;
  return { status: stuck ? "left" : step.status, name: step.name, lat: step.lat, lon: step.lon, to: step.to, since: step.at };
}

/** Where he is at `now`: every caller's answer to "where is Trump". */
export const locationAt = (rows, now = new Date()) => stepAt(walk(rows), easternNow(now));

const WHITE_HOUSE_ROOM = /^(the white house|white house|oval office|private dining room|grand foyer|east room|cabinet room|roosevelt room|rose garden|south lawn|state dining room)$/i;
/** The place as a headline: a White House room is "The White House". */
export const placeName = (name) => (WHITE_HOUSE_ROOM.test(name ?? "") ? "The White House" : name);
const inSentence = (name) => placeName(name).replace(/^The (?=[A-Z])/, "the ");

/** One plain sentence: "President Trump is at the White House." */
export function whereSentence(location) {
  if (!location) return "President Trump's public schedule does not say where he is right now.";
  if (location.status === "at") return `President Trump is at ${inSentence(location.name)}.`;
  const from = inSentence(location.name);
  if (location.status === "left") return `President Trump was last reported leaving ${from}.`;
  return location.to ? `President Trump is traveling from ${from} to ${inSentence(location.to)}.` : `President Trump has left ${from}.`;
}
