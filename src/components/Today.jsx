"use client";

import Link from "next/link";
import { useMemo } from "react";
import { govDate, govDateTime } from "../lib/feed";
import { mainClause } from "../lib/figures";
import { INSIGHTS } from "../lib/insights";
import { eventTimeLabel, isUpcoming, splitDays } from "../lib/schedule";
import { stepAt } from "../lib/whereabouts";
import { ScheduleTimeline } from "./ScheduleTimeline.jsx";
import { CATEGORY_LABEL } from "./Impact.jsx";
import { SummaryFigures, TopicCards, TopicSection } from "./TopicCards.jsx";
import { useEasternClock, WhereNow } from "./WhereNow.jsx";

// A busy day has 15 or more entries; eight fill about the height of the five posts beside them.
const SCHEDULE_CAP = 8;

// White House categories arrive plural ("Executive Orders"); a single release reads as one.
const singular = (c) => {
  const raw = c || "News";
  // Only a one-kind category is made singular; "Nominations & Appointments" stays as it is.
  const one = raw.includes("&") ? raw : raw.replace(/ies$/, "y").replace(/s$/, "");
  // Labels in sentence case: "Executive order".
  return one.charAt(0).toUpperCase() + one.slice(1).toLowerCase();
};

export function Today({ initial }) {
  const { schedule, steps, truth, news, figures } = initial;
  const clock = useEasternClock(initial.clock);
  const today = clock.slice(0, 10);
  const todaysEvents = useMemo(() => splitDays(schedule, today).today, [schedule, today]);

  // Cap the schedule panel: a busy day runs 15+ entries and the column grows far past the Truth Social panel beside
  // it. What is still ahead is kept in full; past events only fill leftover slots, most recent first, so in the
  // evening the panel is not just history. Events without a time count as upcoming.
  const scheduleView = useMemo(() => {
    if (todaysEvents.length <= SCHEDULE_CAP) return { events: todaysEvents, hidden: 0 };
    const upcoming = todaysEvents.filter((e) => isUpcoming(e, clock)).slice(0, SCHEDULE_CAP);
    const past = todaysEvents.filter((e) => !isUpcoming(e, clock));
    const fill = past.slice(Math.max(0, past.length - (SCHEDULE_CAP - upcoming.length)));
    const events = [...fill, ...upcoming];
    return { events, hidden: todaysEvents.length - events.length };
  }, [todaysEvents, clock]);

  // Only events with a known time count as still ahead; a date-only entry may already have happened.
  const remaining = todaysEvents.filter((e) => eventTimeLabel(e.time) && isUpcoming(e, clock)).length;

  return (
    <main className="potus-today">
      <WhereNow title="President Trump today" steps={steps} clock={clock}>
        {remaining ? `${remaining} more ${remaining === 1 ? "event is" : "events are"} scheduled today.` : "No more events are scheduled today."}
      </WhereNow>

      <SummaryFigures
        items={[
          figures.orders && { label: "Executive orders this term", value: figures.orders.total, href: "/insights/executive-orders", detail: `${figures.orders.month} in the past 30 days` },
          figures.posts && { label: "Truth Social posts, 7 days", value: figures.posts.all, href: "/truth", detail: `${figures.posts.high} high impact` },
          { label: "Trump's disclosed trades", value: figures.trades.trump.toLocaleString("en-US"), href: "https://www.kadoa.com/congress/insights/trump-trades", detail: `Congress: ${figures.trades.congress.toLocaleString("en-US")}` },
          { label: "Days left in term", value: figures.daysLeft, detail: "Ends January 2029" },
        ].filter(Boolean)}
      />

      <div className="today-columns">
        <TopicSection title="Today's schedule" href="/schedule" className="today-schedule">
          {todaysEvents.length === 0 ? (
            <div className="dk-empty">No events scheduled today.</div>
          ) : (
            <>
              <ScheduleTimeline events={scheduleView.events} compact clock={clock} location={stepAt(steps, clock)} />
              {scheduleView.hidden > 0 && (
                <p className="mt-3 text-[16px]">
                  <Link href="/schedule" className="dk-link">
                    {scheduleView.hidden} more events today
                  </Link>
                </p>
              )}
            </>
          )}
        </TopicSection>

        <TopicSection title="High-impact posts" href="/truth?impact=high" desc="From Truth Social, rated and summarized by AI.">
          {truth.length === 0 ? (
            <div className="dk-empty">No high-impact posts yet.</div>
          ) : (
            <div className="dwp-timeline dwp-timeline--compact">
              <ol className="dwp-timeline__items">
                {truth.map((p) => (
                  <li key={p.id} className="dwp-timeline__item">
                    <p className="dwp-timeline__datetime" suppressHydrationWarning>
                      {govDateTime(p.timestamp).replace(/ \d{4} at /, ", ")} ET · {CATEGORY_LABEL[p.category] ?? "Other"}
                    </p>
                    {/* /truth?post= pins the full post with its impact analysis and the link to Truth Social. */}
                    <h3 className="dwp-timeline__heading">
                      <Link href={`/truth?post=${encodeURIComponent(p.id)}`} className="dk-link">{mainClause(p.why_it_matters)}</Link>
                    </h3>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </TopicSection>
      </div>

      <TopicSection title="Latest from the White House" href="/whitehouse" desc="Official actions and releases, summarized by AI.">
        {/* A document list: a linked title, a short description and a metadata line of type and date, one release
            under the next. It replaces three grey cards, whose titles ran from one line to five and left the cards
            ragged or, aligned, full of gaps; documents of uneven length read better as a list than in a grid. */}
        <ul className="doc-list">
          {news.map((n) => (
            <li key={n.id} className="doc-list__item">
              <h3 className="doc-list__title">
                {n.link ? (
                  <a href={n.link} target="_blank" rel="noreferrer" className="dk-link">
                    {n.title}
                    <span className="dk-visually-hidden"> (opens the official release)</span>
                  </a>
                ) : (
                  n.title
                )}
              </h3>
              <p className="doc-list__desc line-clamp-2">{n.summary}</p>
              <p className="doc-list__meta">
                {singular(n.category)} <span aria-hidden="true">·</span> {govDate(n.timestamp)}
              </p>
            </li>
          ))}
        </ul>
      </TopicSection>

      <TopicSection title="Latest insights" href="/insights">
        <TopicCards items={INSIGHTS.slice(0, 3).map((i) => ({ title: i.title, href: `/insights/${i.slug}`, desc: i.summary }))} />
      </TopicSection>
    </main>
  );
}
