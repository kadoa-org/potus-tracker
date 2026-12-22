import { easternNow } from "./schedule";
import { scheduleSince } from "./scheduleData";
import { addDays, buildTravel, etDate } from "./travel";

// The last `days` complete nights, ending yesterday in Eastern time. Two weeks more are read to know where he started.
export async function loadTravel(now = new Date(), { days = 365 } = {}) {
  const to = addDays(etDate(now), -1);
  const from = addDays(to, -(days - 1));
  const clock = easternNow(now);
  const rows = (await scheduleSince(addDays(from, -14), etDate(now))).filter((r) => r.event_datetime.slice(0, 16) <= clock);
  return buildTravel(rows, { from, to });
}

// The slim shape the globe needs, so client payloads carry only coordinates, labels and dates.
export function globeData(travel, history) {
  return {
    to: travel.to,
    places: travel.places.map(({ id, lat, lon, label, name, category, nights, visits }, i) => ({ id, lat, lon, label, name, category, nights, visits, ...(history?.[i] ?? {}) })),
    flights: travel.flights.map(({ from, to, date }) => ({ from, to, date })),
  };
}
