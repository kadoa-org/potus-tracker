// A year of presidential travel, built on the same steps as his current location (whereabouts.js). Steps within 80 km of
// where he landed are one stop; a flight is a move from one stop to the next. A stop is named after the place he spent
// the most time at, airports aside, so a landing at Newark for a game at MetLife Stadium is East Rutherford and one
// for a weekend at his club is Bedminster. A night is where he was at 4 AM Eastern the next morning, or where he
// landed next if he was in the air.
import { easternNow } from "./schedule";
import { km, NEAR_KM, walk } from "./whereabouts";

export { km };

// Two stops named after places this close to each other are the same place on the map.
const SAME_PLACE_KM = 8;

// Today's date in Washington.
export const etDate = (now = new Date()) => easternNow(now).slice(0, 10);
// The schedule stores Eastern wall-clock times labelled +00:00, so an event's date is the date as written.
export const eventDay = (iso) => iso.slice(0, 10);

export const addDays = (date, n) => {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

export const CATEGORIES = [
  { key: "washington", label: "Washington" },
  { key: "maralago", label: "Mar-a-Lago" },
  { key: "bedminster", label: "Bedminster" },
  { key: "property", label: "Other Trump properties" },
  { key: "us", label: "Elsewhere in the US" },
  { key: "abroad", label: "Abroad" },
];

// Seeded first so these clusters centre on the places themselves rather than on a nearby airport.
const SEEDS = [
  { lat: 38.8977, lon: -77.0365, name: "The White House" },
  { lat: 26.677, lon: -80.037, name: "Mar-a-Lago" },
  { lat: 40.64, lon: -74.66, name: "Trump National Golf Club Bedminster" },
];

const TRUMP_PROPERTY = /\bTrump (National|International)\b|\bMar-a-Lago\b|\bTurnberry\b|\bTrump Tower\b/i;
const inUS = (p) => p.lat > 18 && p.lon < -60 && p.lon > -170;

function categoryOf(place, index) {
  if (index === 0) return "washington";
  if (index === 1) return "maralago";
  if (index === 2) return "bedminster";
  // Landing near one of his properties is not a stay there: only a night counts.
  if (place.nights > 0 && TRUMP_PROPERTY.test(place.name)) return "property";
  return inUS(place) ? "us" : "abroad";
}

const PLACE_NAMES = [
  [/\bMar-a-Lago\b/i, "Mar-a-Lago"],
  [/Bedminster/i, "Bedminster"],
  [/\bDoral\b/i, "Doral"],
  [/Doonbeg/i, "Doonbeg"],
  [/Turnberry/i, "Turnberry"],
  [/White House|Andrews/i, "Washington"],
  [/Camp David/i, "Camp David"],
  [/Anchorage/i, "Anchorage"],
];
const US_STATES = new Set(
  "AL AK AZ AR CA CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY DC Alabama Alaska Arizona Arkansas California Colorado Connecticut Delaware Florida Georgia Hawaii Idaho Illinois Indiana Iowa Kansas Kentucky Louisiana Maine Maryland Massachusetts Michigan Minnesota Mississippi Missouri Montana Nebraska Nevada Ohio Oklahoma Oregon Pennsylvania Tennessee Texas Utah Vermont Virginia Washington Wisconsin Wyoming"
    .split(" ")
    .concat(["New Hampshire", "New Jersey", "New Mexico", "New York", "North Carolina", "North Dakota", "Rhode Island", "South Carolina", "South Dakota", "West Virginia"]),
);
const regionNames = new Intl.DisplayNames(["en"], { type: "region" });
const COUNTRIES = new Set();
for (const a of "ABCDEFGHIJKLMNOPQRSTUVWXYZ") for (const b of "ABCDEFGHIJKLMNOPQRSTUVWXYZ") {
  try {
    const name = regionNames.of(a + b);
    if (name && name !== a + b) COUNTRIES.add(name);
  } catch {}
}
// Common English names that differ from the CLDR region names.
for (const name of ["China", "Turkey", "Czech Republic", "UK", "England", "Scotland", "Wales", "USA", "Holland", "Vatican"]) COUNTRIES.add(name);
const isRegion = (s) => US_STATES.has(s) || COUNTRIES.has(s);
const VENUE_WORDS = /\b(Four Seasons Hotel|InterContinental|Hilton|Arts Cent(re|er)|Hotel|Resort|Convention Cent(re|er)|Congress Cent(re|er)|Presidential Compound|US Fleet Activities|(Palace|Port)( of)?|The)\b/gi;
const PLACE_SUFFIX = /\s*\b((International|Regional|Municipal)\s+)?Airport\b.*$/i;
// "Trump National Golf Club Los Angeles" is in Los Angeles.
const TRUMP_CLUB = /^Trump (National|International) (Golf Club|Hotel)\s+(?=\S)/i;
const clean = (s) => s.replace(TRUMP_CLUB, "").replace(PLACE_SUFFIX, "").replace(VENUE_WORDS, "").replace(/\s+/g, " ").trim();
// A short place label from a schedule location ("Bestepe Presidential Compound, Ankara, Turkey" is "Ankara"): known
// places by name, then the city part of the location, then the venue with brand and building words removed.
export function shortLabel(name) {
  for (const [re, label] of PLACE_NAMES) if (re.test(name)) return label;
  const parts = name.split(",").map((s) => s.trim()).filter(Boolean);
  while (parts.length > 1 && isRegion(parts.at(-1))) parts.pop();
  const city = parts.length > 1 ? parts.at(-1) : null;
  return city ?? (clean(parts[0] ?? name) || parts[0] || name);
}

const AIRPORT = /\b(air ?port|air (force|reserve|national guard)? ?base|joint (reserve )?base|air ?field|international)\b/i;
const isAirport = (name) => AIRPORT.test(name) && !TRUMP_PROPERTY.test(name);

// His stops: runs of steps within 80 km of the first one, each with the place he spent the most time at.
function stopsOf(steps, end) {
  const stops = [];
  steps.forEach((step, i) => {
    let stop = stops.at(-1);
    if (!stop || km(stop.anchor, step) > NEAR_KM) stops.push((stop = { anchor: step, at: step.at, places: new Map() }));
    const place = stop.places.get(step.name) ?? { name: step.name, lat: step.lat, lon: step.lon, minutes: 0 };
    if (step.status === "at") place.minutes += Math.max(0, (Date.parse(`${steps[i + 1]?.at ?? end}Z`) - Date.parse(`${step.at}Z`)) / 60000);
    stop.places.set(step.name, place);
  });
  return stops.map(({ at, places }) => {
    const all = [...places.values()].sort((a, b) => b.minutes - a.minutes);
    return { at, ...(all.find((p) => !isAirport(p.name)) ?? all[0]) };
  });
}

/**
 * @param {{ event_details: string, event_datetime: string, location_name: string, latitude: number|null, longitude: number|null, created_at?: string }[]} rows
 * @param {{ from: string, to: string }} range Eastern-time dates, inclusive; rows from before `from` say where he started
 */
export function buildTravel(rows, { from, to }) {
  const end = `${addDays(to, 1)}T04:00`;
  const steps = walk(rows);
  const stops = stopsOf(steps, end);

  const places = SEEDS.map((s, id) => ({ id, ...s, nights: 0, visits: 0 }));
  const placeOf = (stop) => {
    // His Washington stops are all one place, whichever room, park or golf club filled most of the day.
    let p = places.find((p) => km(p, stop) < (p.id === 0 ? NEAR_KM / 2 : shortLabel(p.name) === shortLabel(stop.name) ? NEAR_KM : SAME_PLACE_KM));
    if (!p) places.push((p = { id: places.length, lat: stop.lat, lon: stop.lon, name: stop.name, nights: 0, visits: 0 }));
    return p.id;
  };
  for (const stop of stops) stop.place = placeOf(stop);

  const flights = [];
  stops.forEach((stop, i) => {
    const date = eventDay(stop.at);
    if (i === 0 || date < from || date > to || stop.place === stops[i - 1].place) return;
    flights.push({ from: stops[i - 1].place, to: stop.place, date });
    places[stop.place].visits++;
  });

  const calendar = [];
  for (let day = from; day <= to; day = addDays(day, 1)) {
    const morning = `${addDays(day, 1)}T04:00`;
    const inAir = steps.findLast((s) => s.at <= morning)?.status === "traveling";
    const i = stops.findLastIndex((s) => s.at <= morning);
    // In the air at 4 AM: the stop he lands at next, unless he turns out to have stayed around where he left from.
    const next = stops[i + 1];
    const landing = inAir && next && Date.parse(`${next.at}Z`) - Date.parse(`${morning}Z`) < 864e5 / 2 ? next : null;
    const place = (landing ?? stops[i])?.place ?? 0;
    places[place].nights++;
    calendar.push({ date: day, place });
  }

  const used = new Set([0, 1, 2, ...calendar.map((n) => n.place), ...flights.flatMap((f) => [f.from, f.to])]);
  const index = new Map([...used].sort((a, b) => a - b).map((id, i) => [id, i]));
  const kept = places
    .filter((p) => used.has(p.id))
    .map((p, id) => ({ ...p, id, label: id === 0 ? "Washington" : shortLabel(p.name), category: categoryOf(p, id) }));
  for (const f of flights) [f.from, f.to] = [index.get(f.from), index.get(f.to)];
  for (const n of calendar) n.place = index.get(n.place);

  const totalKm = flights.reduce((a, f) => a + km(kept[f.from], kept[f.to]), 0);
  const weekends = calendar.filter((n) => new Date(`${n.date}T12:00:00Z`).getUTCDay() === 6);
  const owned = new Set(["maralago", "bedminster", "property"]);
  return {
    from,
    to,
    places: kept,
    flights,
    calendar,
    totalKm: Math.round(totalKm),
    weekends: weekends.length,
    weekendsAtProperties: weekends.filter((n) => owned.has(kept[n.place].category)).length,
  };
}

export function nightsByCategory(travel) {
  const counts = Object.fromEntries(CATEGORIES.map((c) => [c.key, 0]));
  for (const n of travel.calendar) counts[travel.places[n.place].category]++;
  return counts;
}

// Per place: each run of consecutive nights there as a stay, and the dates of each flight that landed there.
export function placeHistory(travel) {
  const history = travel.places.map(() => ({ stays: [], arrivals: [] }));
  let run = null;
  for (const n of travel.calendar) {
    if (run && run.place === n.place) run.to = n.date;
    else {
      run = { place: n.place, from: n.date, to: n.date };
      history[n.place].stays.push(run);
    }
  }
  for (const f of travel.flights) history[f.to].arrivals.push(f.date);
  return history.map(({ stays, arrivals }) => ({ stays: stays.map(({ from, to }) => [from, to]), arrivals }));
}

// Where he flies from and back to. A trip starts at the last departure from one of these.
const HOMES = new Set(["washington", "maralago", "bedminster", "property"]);

// The trip that ends with his latest flight: its legs, back to his last departure from a home (Washington or a Trump
// property), within a week. Empty when that flight is more than `recentDays` before `to`, so a map of where he is now
// never draws an old route as if it were current.
export function latestTrip({ places, flights, to }, { recentDays = 3, maxSpanDays = 7 } = {}) {
  const last = flights.at(-1);
  if (!last || !to || last.date < addDays(to, -recentDays)) return [];
  const legs = [];
  for (let i = flights.length - 1; i >= 0; i--) {
    const f = flights[i];
    if (f.date < addDays(last.date, -maxSpanDays)) break;
    legs.unshift(f);
    if (HOMES.has(places[f.from]?.category)) break;
  }
  return legs;
}


const clockPlus = (clock, hours) => {
  const d = new Date(`${clock}:00Z`);
  d.setUTCHours(d.getUTCHours() + hours);
  return d.toISOString().slice(0, 16);
};

// His next scheduled stop away from where he is now: the first upcoming event at least `minKm` from `here`, within
// `hours`. The threshold is lower than the 80 km that joins places in his travel history, so a day trip to Baltimore
// counts. Schedule times are Eastern wall-clock labelled +00:00; a 00:00 time is a date-only placeholder, so such an
// event counts for its whole day and carries no time.
export function nextStop(events, here, now, { minKm = 30, hours = 36 } = {}) {
  if (!here) return null;
  const until = clockPlus(now, hours);
  const away = events
    .filter((e) => e.location && e.time && km({ lat: e.location.lat, lon: e.location.lng }, here) >= minKm)
    .map((e) => ({ e, day: e.time.slice(0, 10), clock: e.time.slice(0, 16), dateOnly: e.time.slice(11, 16) === "00:00" }));
  const timed = away.filter((c) => !c.dateOnly && c.clock > now && c.clock <= until).sort((a, b) => a.clock.localeCompare(b.clock))[0];
  // A placeholder stands in only while that day has no timed event at the same place; once one exists, it replaces it,
  // so a trip that has already happened today is not shown as next.
  const timedThere = (c) => away.some((t) => !t.dateOnly && t.day === c.day && km({ lat: t.e.location.lat, lon: t.e.location.lng }, { lat: c.e.location.lat, lon: c.e.location.lng }) < minKm);
  const undated = away.filter((c) => c.dateOnly && c.day >= now.slice(0, 10) && c.day <= until.slice(0, 10) && !timedThere(c)).sort((a, b) => a.day.localeCompare(b.day))[0];
  // A placeholder only wins when it falls on an earlier day than the first event with a real time.
  const pick = undated && (!timed || undated.day < timed.day) ? undated : timed;
  if (!pick) return null;
  return { lat: pick.e.location.lat, lon: pick.e.location.lng, label: shortLabel(pick.e.locationStr ?? ""), date: pick.day, time: pick.dateOnly ? null : pick.e.time };
}
