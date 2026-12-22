"use client";

import { useSyncExternalStore } from "react";
import { cleanEventTitle, govTime, localTime, nowIndex } from "../lib/schedule";
import { placeName } from "../lib/whereabouts";

// The reader's time zone. The server does not know it, so the first render shows Eastern times only.
const never = () => () => {};
const useTimeZone = () => useSyncExternalStore(never, () => Intl.DateTimeFormat().resolvedOptions().timeZone, () => null);

// "8:00am ET", and for readers whose clock shows another time, "8:00am ET (2:00pm your time)".
function Time({ stored, zone }) {
  const local = zone && localTime(stored, zone);
  return (
    <>
      {govTime(stored) ?? "12:00am"} ET
      {local && <span className="dwp-timeline__local"> ({local} your time)</span>}
    </>
  );
}

function Now({ clock, zone, location }) {
  const place = location && placeName(location.name);
  return (
    <li className="dwp-timeline__item dwp-timeline__item--now">
      <p className="dwp-timeline__datetime">
        <strong>Now</strong> <Time stored={clock} zone={zone} />
      </p>
      {place && <p className="dwp-timeline__by-line">{location.status === "at" ? `At ${place}` : `Last reported at ${place}`}</p>}
    </li>
  );
}

// A day's public schedule as a timeline: the time, the event, and where it is, in the component's order of
// date and time, heading and by-line. Shared by the dashboard and the schedule page so both read the same.
// `headingLevel` follows the page outline: h3 under a section heading. `compact` is the dashboard column size.
// `clock`, for today's events only, is the current Eastern time; it adds the "Now" line with `location`.
export function ScheduleTimeline({ events, headingLevel: H = "h3", compact = false, clock = null, location = null }) {
  const zone = useTimeZone();
  const items = events.map((e) => {
    const timed = govTime(e.time);
    return (
      <li key={e.id} className="dwp-timeline__item">
        <p className={`dwp-timeline__datetime${timed ? "" : " text-[#505a5f]"}`}>{timed ? <Time stored={e.time} zone={zone} /> : "Time not announced"}</p>
        <H className="dwp-timeline__heading">{cleanEventTitle(e.title)}</H>
        {e.locationStr && <p className="dwp-timeline__by-line">{e.locationStr}</p>}
      </li>
    );
  });
  if (clock) items.splice(nowIndex(events, clock), 0, <Now key="now" clock={clock} zone={zone} location={location} />);
  return (
    <div className={`dwp-timeline${compact ? " dwp-timeline--compact" : ""}`}>
      <ol className="dwp-timeline__items">{items}</ol>
    </div>
  );
}
