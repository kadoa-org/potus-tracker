import type { Metadata } from "next";
import { Today } from "@/components/Today";
import { loadNews, loadTruth, ordersSince } from "@/lib/feedData";
import { cleanEventTitle, dayLabel, eventTimeLabel, govTime, isUpcoming } from "@/lib/schedule";
import { loadSchedule } from "@/lib/scheduleData";
import { share } from "@/lib/share";
import { addDays } from "@/lib/travel";
import { whereSentence } from "@/lib/whereabouts";

// The front door: one page answering "where is trump today" and "president schedule today", with his latest posts and
// the White House's releases under it. No date stamp in the title: a search result shows whatever Google last crawled,
// so a date would be stale on every other day. "Today" carries the query match and never goes stale.
const TITLE = "Where Is Trump Today? Live Location and Schedule";
const DESCRIPTION = "Where President Trump is right now, his public schedule today with times in ET, and his latest Truth Social posts rated by impact.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "https://www.kadoa.com/potus" },
  ...share({ url: "https://www.kadoa.com/potus", title: TITLE, description: DESCRIPTION, image: "home" }),
};

export const dynamic = "force-dynamic";

async function getData() {
  const { clock, events, steps, location } = await loadSchedule();
  const [truth, news, orders] = await Promise.all([
    // Thirty high and medium impact posts, so the headline can count today's; the panel shows five.
    loadTruth({ signal: "high,medium", limit: 30 }),
    loadNews({ limit: 3 }),
    ordersSince(addDays(clock.slice(0, 10), -30)),
  ]);
  return {
    location,
    initial: {
      clock,
      // The page shows today and what is next.
      schedule: events.filter((e: Event) => e.time.slice(0, 10) >= clock.slice(0, 10)),
      steps,
      truth: truth.data.map(({ id, timestamp, category, why_it_matters }: Post) => ({ id, timestamp, category, why_it_matters })),
      news: news.data,
      ordersInMonth: { count: orders.length, latest: orders[0]?.date ?? null },
    },
  };
}
type Event = { title: string; time: string; locationStr?: string };
type Post = { id: string; timestamp: string; category: string; why_it_matters: string };

// The two questions people search for, answered from the same data as the page.
function buildFaq(location: unknown, clock: string, schedule: Event[]) {
  const next = schedule.filter((e) => eventTimeLabel(e.time) && isUpcoming(e, clock)).sort((a, b) => a.time.localeCompare(b.time))[0];
  const scheduleAnswer = next
    ? `Next: ${cleanEventTitle(next.title)}${next.locationStr ? `, ${next.locationStr}` : ""}, ${govTime(next.time)} ET${next.time.startsWith(clock.slice(0, 10)) ? " today" : ` on ${dayLabel(next.time.slice(0, 10))}`}.`
    : "No more events are on his public schedule today.";
  const question = (name: string, text: string) => ({ "@type": "Question", name, acceptedAnswer: { "@type": "Answer", text } });
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      question("Where is President Trump right now?", `${whereSentence(location)} As of ${govTime(clock) ?? "12:00am"} ET, ${dayLabel(clock.slice(0, 10))}, by his public schedule.`),
      question("What is on President Trump's schedule today?", scheduleAnswer),
    ],
  };
}

export default async function Page() {
  const { location, initial } = await getData();
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(buildFaq(location, initial.clock, initial.schedule)) }} />
      <Today initial={initial} />
    </>
  );
}
