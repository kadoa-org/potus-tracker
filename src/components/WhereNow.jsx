"use client";

import { useEffect, useState } from "react";
import { dayLabel, easternNow, govTime } from "../lib/schedule";
import { stepAt, whereSentence } from "../lib/whereabouts";

/**
 * Washington's wall-clock time. It starts at the server's time, so the first render is the server's, and then follows
 * the reader's clock.
 */
export function useEasternClock(initial) {
  const [clock, setClock] = useState(initial);
  useEffect(() => {
    const tick = () => setClock(easternNow());
    tick();
    const timer = setInterval(tick, 30_000);
    return () => clearInterval(timer);
  }, []);
  return clock;
}

/** The page's answer: where he is and as of when. `children` continues the sentence. */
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
      </p>
    </div>
  );
}
