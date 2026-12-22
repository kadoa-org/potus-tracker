"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { apiUrl } from "../lib/basePath";
import { dayLabel, eventTimeLabel, isUpcoming, splitDays } from "../lib/schedule";
import { addDays, latestTrip, nextStop } from "../lib/travel";
import { placeName, stepAt } from "../lib/whereabouts";
import { ChartCard, SectionHeading } from "../kit";
import { ScheduleTimeline } from "./ScheduleTimeline.jsx";
import { useEasternClock, WhereNow } from "./WhereNow.jsx";

const REFRESH_MS = 5 * 60 * 1000;

// The same globe as the Travel page, zoomed in on where he is now with the last two weeks of flights.
const loadGlobe = () => import("./TravelGlobe").then((mod) => mod.TravelGlobe);
const MapSkeleton = () => <div className="h-[240px] w-full animate-pulse bg-[#e5e6e7] min-[640px]:h-[320px] min-[900px]:h-[400px]" aria-label="Loading map" />;
const TravelGlobe = dynamic(loadGlobe, { ssr: false, loading: MapSkeleton });

const DayGroup = ({ date, events, today }) => (
  <div className="mb-6">
    <h3 className="font-bold text-[19px] mb-5">
      {date === addDays(today, 1) ? "Tomorrow, " : date === addDays(today, -1) ? "Yesterday, " : ""}
      {dayLabel(date)}
    </h3>
    <ScheduleTimeline events={events} headingLevel="h4" />
  </div>
);

export function Schedule({ initial }) {
  const [{ events, steps }, setSchedule] = useState(initial);
  const [recent, setRecent] = useState(null);
  const [recentDone, setRecentDone] = useState(false);
  const clock = useEasternClock(initial.clock);
  const today = clock.slice(0, 10);

  useEffect(() => {
    loadGlobe();
    // The last two weeks of flights for the globe; the card still renders without them.
    const fetchRecent = async () => {
      try {
        const response = await fetch(apiUrl("/api/travel/recent"));
        if (response.ok) setRecent((await response.json()).data);
      } finally {
        setRecentDone(true);
      }
    };
    // A failed refresh keeps the schedule the page came with.
    const refresh = async () => {
      const response = await fetch(apiUrl("/api/schedule"));
      if (!response.ok) return;
      const fresh = await response.json();
      setSchedule({ events: fresh.data, steps: fresh.steps });
    };
    const quietly = (load) => load().catch((error) => console.warn("Schedule refresh failed:", error));
    quietly(fetchRecent);
    const interval = setInterval(() => quietly(refresh), REFRESH_MS);
    return () => clearInterval(interval);
  }, []);

  const days = useMemo(() => splitDays(events, today), [events, today]);
  const location = stepAt(steps, clock);
  const { lat, lon, name } = location ?? {};
  const now = useMemo(() => (name ? { lat, lon, label: placeName(name) } : null), [lat, lon, name]);
  // The map shows only his latest trip, so it never mixes in older routes.
  const trip = useMemo(() => (recent ? latestTrip(recent) : []), [recent]);
  // His next scheduled stop away from here, drawn dashed: "Baltimore · 4:00 PM", "tomorrow 9:00 AM" or "time TBD".
  const next = useMemo(() => {
    const stop = nextStop(events, now, clock);
    if (!stop) return null;
    const day = stop.date === today ? "" : stop.date === addDays(today, 1) ? "tomorrow " : `${dayLabel(stop.date).replace(/^\w+, /, "")} `;
    return { ...stop, text: `${stop.label} · ${day}${eventTimeLabel(stop.time) ?? "time TBD"}` };
  }, [now, events, clock, today]);
  const remaining = days.today.filter((e) => eventTimeLabel(e.time) && isUpcoming(e, clock)).length;
  const count = days.today.length;

  return (
    <main>
      <WhereNow title="President Trump's schedule today" steps={steps} clock={clock}>
        {count ? `${count} ${count === 1 ? "event is" : "events are"} on his schedule today${remaining && remaining < count ? `, ${remaining} still ahead` : ""}.` : "No events are on his schedule today."}
      </WhereNow>

      {/* The map above today's events on a phone, beside them on a wide screen (globals.css). */}
      <div className="schedule-today">
        {/* The map fills its panel edge to edge (globals.css). */}
        {now && (
          <div className="location-card">
            <ChartCard
              id="location-title"
              title={location.status === "at" ? `Current location: ${placeName(name)}` : `Last stop: ${placeName(name)}`}
              footer={
                <p>
                  Source: the President&apos;s public schedule from{" "}
                  <a className="dk-link" href="https://rollcall.com/factbase/trump/topic/calendar/">
                    Factbase
                  </a>
                  .{" "}
                  <Link href="/insights/travel-map" className="dk-link">
                    See the travel history
                  </Link>
                </p>
              }
            >
              {recentDone ? (
                <TravelGlobe places={recent?.places ?? []} flights={recent?.flights ?? []} to={recent?.to} now={now} compact startZoom={3} trip={trip} next={next} />
              ) : (
                <MapSkeleton />
              )}
            </ChartCard>
          </div>
        )}

        <section className="dk-section today-schedule">
          <SectionHeading title={`Today, ${dayLabel(today)}`} />
          {count ? <ScheduleTimeline events={days.today} clock={clock} location={location} /> : <div className="dk-empty">No events scheduled today.</div>}
        </section>
      </div>

      {days.ahead.length > 0 && (
        <section className="dk-section">
          <SectionHeading title="Coming up" />
          {days.ahead.map((d) => <DayGroup key={d.date} {...d} today={today} />)}
        </section>
      )}
      <section className="dk-section">
        <SectionHeading title="Past six days" description="Newest day first." />
        {days.before.map((d) => <DayGroup key={d.date} {...d} today={today} />)}
      </section>
    </main>
  );
}
