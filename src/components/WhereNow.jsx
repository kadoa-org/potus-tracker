"use client";

import { useEffect, useState } from "react";
import { dayLabel, easternNow, govTime } from "../lib/schedule";
import { stepAt, whereSentence } from "../lib/whereabouts";

/**
 * Washington's wall-clock time. It starts at the server's time, so the first render is the server's, and then follows
 * the reader's clock.
 */
export function useEasternClock(initial) {
  const [clock, seasternNow] = useState(initial);
  useEffect(() => {
    const tick = () => seasternNow(easternNow());
    tick();
    const timer = setInterval(tick, 30_000);
    return () => clearInterval(timer);
  }, []);
  return clock;
}

const stamp = (clock, today) => {
  const day = clock.slice(0, 10);
  const time = govTime(clock) ?? "12:00am";
  return day === today ? `${time} ET today` : `${time} ET, ${dayLabel(day)}`;
};

/** The page's answer: where he is, as of when, and by which event. `children` continues the sentence. */
export function WhereNow({ title, steps, clock, children }) {
  const location = stepAt(steps, clock);
  return (
    <div className="mb-8">
      <h1 className="dk-h1">{title}</h1>
      <p className="lede">
        {whereSentence(location)} {children}
      </p>
      <p className="dk-hint mt-2 mb-0 text-[16px]">
        As of {govTime(clock) ?? "12:00am"} ET, {dayLabel(clock.slice(0, 10))}, by his public schedule.
        {location && ` Last event there: ${stamp(location.since, clock.slice(0, 10))}.`}
      </p>
    </div>
  );
}
