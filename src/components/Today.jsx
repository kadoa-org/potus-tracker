"use client";

import Link from "next/link";
import { useMemo } from "react";
import { etDay, govDate, govDateTime } from "../lib/feed";
import { cleanEventTitle, dayLabel, eventTimeLabel, govTime, isUpcoming, splitDays } from "../lib/schedule";
import { stepAt } from "../lib/whereabouts";
import { ScheduleTimeline } from "./ScheduleTimeline.jsx";
import { KeyFigures, SectionHeading } from "../kit";
import { CATEGORY_LABEL } from "./Impact.jsx";
import { useEasternClock, WhereNow } from "./WhereNow.jsx";

/**
 * Panel caps. These two sit side by side on desktop, so they are balanced by
 * visual height, not item count: a Truth Social item (badge row + a clamped
 * summary + meta) is about twice as tall as a schedule row, so 5 posts fill
 * roughly the same column as 8 schedule rows plus the overflow footer. Both
 * panels are a taste that defers to a deep page, not the archive.
 */
const TRUTH_CAP = 5;
const SCHEDULE_CAP = 8;

// Headline cells hold at most two short lines under the value. Schedule entries all open with "The President",
// which says nothing on a page about the President, so it is dropped: "Attends the University of Tennessee ...".
const shortEvent = (title) => {
  const t = cleanEventTitle(title).replace(/^the president\s+/i, "");
  return t.charAt(0).toUpperCase() + t.slice(1);
};
// White House categories arrive plural ("Executive Orders"); a single release reads as one.
const singular = (c) => {
  const raw = c || "News";
  // Only a one-kind category is made singular; "Nominations & Appointments" stays as it is.
  const one = raw.includes("&") ? raw : raw.replace(/ies$/, "y").replace(/s$/, "");
  // Labels in sentence case: "Executive order".
  return one.charAt(0).toUpperCase() + one.slice(1).toLowerCase();
};

const More = ({ href, children }) => (
  <Link href={href} className="dk-link text-[16px] whitespace-nowrap">
    {children}
  </Link>
);

export function Today({ initial }) {
  const { schedule, steps, truth, news, ordersInMonth } = initial;
  const clock = useEasternClock(initial.clock);
  const today = clock.slice(0, 10);
  const todaysEvents = useMemo(() => splitDays(schedule, today).today, [schedule, today]);
  const topSignal = truth.slice(0, TRUTH_CAP);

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

  // Headlines are facts that fit a headline cell: what is next, and two counts that link to their feeds.
  const matteredToday = truth.filter((p) => etDay(p.timestamp) === today);
  const next = useMemo(
    () => schedule.filter((e) => eventTimeLabel(e.time) && isUpcoming(e, clock)).sort((a, b) => a.time.localeCompare(b.time))[0] ?? null,
    [schedule, clock],
  );
  const lastEvent = todaysEvents.findLast((e) => eventTimeLabel(e.time) && !isUpcoming(e, clock)) ?? null;
  // Always "Next event": the next one with a known time, today or on a later day; when nothing more is scheduled,
  // the cell says so and names the last event instead.
  const eventCell = next
    ? {
        label: "Next event",
        value: next.time.startsWith(today) ? `${govTime(next.time)} ET` : `${dayLabel(next.time.slice(0, 10)).replace(/,.*/, "")}, ${govTime(next.time)}`,
        note: <span className="line-clamp-2">{shortEvent(next.title)}</span>,
      }
    : {
        label: "Next event",
        value: "None today",
        note: lastEvent ? <span className="line-clamp-2">Last: {govTime(lastEvent.time)}, {shortEvent(lastEvent.title)}</span> : "Nothing on the public schedule",
      };
  // Only events with a known time count as still ahead; a date-only entry may already have happened.
  const remaining = todaysEvents.filter((e) => eventTimeLabel(e.time) && isUpcoming(e, clock)).length;

  return (
    <main className="potus-today">
      <WhereNow title="Where is President Trump today?" steps={steps} clock={clock}>
        {remaining ? `${remaining} more ${remaining === 1 ? "event is" : "events are"} scheduled today.` : "No more events are scheduled today."}
      </WhereNow>

      {/* Today's schedule comes first on a phone, right under the answer; on desktop the headline cells sit above the
          two columns. */}
      <div className="flex flex-col">
        <div className="order-2 md:order-1">
          <KeyFigures
            items={[
              eventCell,
              {
                label: "Truth Social posts today",
                value: (
                  <Link href="/truth" className="dk-link">
                    {matteredToday.length}
                  </Link>
                ),
                note: "High or medium impact",
              },
              {
                label: "Executive orders, 30 days",
                value: (
                  <Link href="/whitehouse" className="dk-link">
                    {ordersInMonth.count}
                  </Link>
                ),
                note: ordersInMonth.latest ? `Latest ${govDate(ordersInMonth.latest).replace(/ \d{4}$/, "")}` : "None in the past 30 days",
              },
            ]}
          />
        </div>
      <div className="order-1 grid gap-x-10 md:order-2 md:grid-cols-2">
        <section className="dk-section today-schedule">
          <SectionHeading
            title="Today's schedule"
            right={<More href="/schedule">Full schedule</More>}
          />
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
        </section>

        <section className="dk-section">
          {/* The description carries the AI disclosure once for the whole list: every item is a model-written
              summary, so it belongs in the heading rather than on each row. */}
          <SectionHeading
            title="Truth Social"
            description="AI summaries of high and medium impact posts only."
            right={<More href="/truth">All posts</More>}
          />
          {topSignal.length === 0 ? (
            <div className="dk-empty">No high or medium impact posts yet.</div>
          ) : (
            // The same timeline as the Truth Social page. No impact tag: this panel only lists high and medium
            // impact posts, as its description says, so a tag on every row would repeat it.
            <div className="dwp-timeline dwp-timeline--compact">
              <ol className="dwp-timeline__items">
                {topSignal.map((p) => (
                  <li key={p.id} className="dwp-timeline__item">
                    <p className="dwp-timeline__datetime" suppressHydrationWarning>
                      {govDateTime(p.timestamp)}
                    </p>
                    {/* Clamped so one long summary cannot unbalance the column; the post link carries the full text. */}
                    <h3 className="dwp-timeline__heading line-clamp-3">{p.why_it_matters}</h3>
                    <p className="dwp-timeline__by-line">Topic: {CATEGORY_LABEL[p.category] ?? "Other"}</p>
                    {/* Internal on purpose: /truth?post= pins the full post with its impact analysis and the Truth
                        Social link, which serves "show me the post" better than sending the reader off-site cold. */}
                    <Link href={`/truth?post=${encodeURIComponent(p.id)}`} className="dwp-timeline__link">
                      View post
                      <span className="dk-visually-hidden"> from {govDateTime(p.timestamp)}</span>
                    </Link>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </section>
      </div>
      </div>

      {/* Latest White House news, three grey cards across on desktop. */}
      <section className="dk-section">
        <SectionHeading
          title="Latest from the White House"
          description="Official actions and releases, each summarized by AI."
          right={<More href="/whitehouse">All news</More>}
        />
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
      </section>
    </main>
  );
}
