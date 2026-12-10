import type { Metadata } from "next";
import { CsvDownload } from "@/components/CsvDownload";
import { byPerson, monthLabel, OrdersByDay, OrdersByMonth, presidentLabel, RevokedByNext } from "@/components/ExecutiveOrderCharts";
import { PresidentOrders } from "@/components/PresidentOrders";
import { ChartCard, DataTable, SectionHeading } from "@/kit";
import { insightBySlug } from "@/lib/insights";
import { share } from "@/lib/share";
import { ExecutiveOrderExplorer } from "@/components/ExecutiveOrderExplorer";
import { TopicShares } from "@/components/TopicShares";
import { TOPIC_LABELS, topicLabel } from "@/lib/executiveOrderTopics";
import data from "@/data/executive-orders.json";
import list from "@/data/executive-orders-list.json";
import history from "@/data/executive-orders-presidents.json";
import pace from "@/data/executive-orders-pace.json";
import topics from "@/data/executive-orders-topics.json";

// A static analysis of the Federal Register's executive orders, rebuilt by hand with `npm run data:executive-orders`.
const insight = insightBySlug("executive-orders")!;
const URL = "https://www.kadoa.com/potus/insights/executive-orders";
const REGISTER = "https://www.federalregister.gov/presidential-documents/executive-orders";
const APP = "https://www.presidency.ucsb.edu/statistics/data/executive-orders";

export const metadata: Metadata = {
  title: insight.seoTitle,
  description: insight.seoDescription,
  alternates: { canonical: URL },
  ...share({ url: URL, title: insight.seoTitle, description: insight.seoDescription, image: "executive-orders" }),
};

type Term = { name: string; start: string; end: string; days: number[] };
type Month = { month: string; count: number };
type President = { name: string; party: string; orders: number; years: number };
type Classified = { topic: string; p: number; revokes: number[]; amends: number[] };

const ordinal = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[n % 10] ?? "th"}`;
const monthName = (m: string) =>
  new Date(`${m}-01`).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
const date = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export default function ExecutiveOrdersPage() {
  const terms = data.terms as Term[];
  const months = data.months as Month[];
  const current = terms.at(-1)!;
  const now = current.days.length;
  const nowDay = Math.round((Date.parse(data.latest) - Date.parse(current.start)) / 86_400_000);
  const monthsIn = Math.round(nowDay / 30.44);
  const firstYear = current.days.filter((d) => d < 365).length;
  const first100 = current.days.filter((d) => d < 100).length;
  const since = now - firstYear;
  const sinceMonths = Math.max(1, monthsIn - 12);
  // The day-in-office comparison: each presidency's first four years since 1933, at the current term's day.
  const presidencies = pace.presidencies;
  const sameDay = (t: { days: number[] }) => t.days.filter((d) => d <= nowDay).length;
  const aheadAtSameDay = presidencies.filter((p) => sameDay(p) > now).sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
  // The whole history, from the American Presidency Project.
  const presidents = history.presidents as President[];
  const perYear = (p: President) => (p.years ? p.orders / p.years : 0);
  // Trump's two terms together, and the most recent president with more orders in all.
  const people = byPerson(presidents) as President[];
  // A surname alone, unless two presidents share it (Roosevelt, Adams, Johnson, Harrison, Bush).
  const surname = (name: string) => {
    const last = (n: string) => presidentLabel(n).split(" ").at(-1);
    return people.filter((p) => last(p.name) === last(name)).length > 1 ? presidentLabel(name) : last(name);
  };
  const trump = people.find((p) => p.name === "Donald J. Trump")!;
  const ahead = people.filter((p) => p.orders > trump.orders).at(-1)!;
  const now2 = presidents.find((p) => p.name === "Donald J. Trump - II")!;
  const now1 = presidents.find((p) => p.name === "Donald J. Trump - I")!;
  const rateRank = (p: President) => presidents.filter((q) => perYear(q) > perYear(p)).length + 1;
  // Presidents with a faster pace than the current term, in order of office; the last is the most recent one.
  const faster = presidents.filter((p) => p !== now2 && perYear(p) > perYear(now2));
  // Each order's policy area, from scripts/executive-order-topics.mjs. An order without one fails the build, so a
  // data refresh cannot ship unclassified orders.
  const classified = topics as Record<string, Classified>;
  const orders = list.map((o) => {
    const c = classified[o.n];
    if (!c) throw new Error(`EO ${o.n} has no topic: run scripts/executive-order-topics.mjs`);
    topicLabel(c.topic);
    return { ...o, c: c.topic };
  });
  const inTerm = (t: Term) => orders.filter((o) => o.d >= t.start && o.d < t.end);
  const topicCounts = Object.fromEntries(
    terms.map((t) => [t.name, Object.fromEntries(Object.keys(TOPIC_LABELS).map((k) => [k, inTerm(t).filter((o) => o.c === k).length]))]),
  );
  // The current term's most distinctive area: the largest rise in share over every earlier term together.
  const earlier = terms.slice(0, -1).flatMap(inTerm);
  const nowOrders = inTerm(current);
  const shareOf = (os: typeof orders, k: string) => os.filter((o) => o.c === k).length / os.length;
  const rise = (k: string) => shareOf(nowOrders, k) - shareOf(earlier, k);
  const topNow = Object.keys(TOPIC_LABELS).reduce((a, b) => (rise(b) > rise(a) ? b : a));
  const topicRows = Object.keys(TOPIC_LABELS).map((k) => ({ topic: k, ...Object.fromEntries(terms.map((t) => [t.name, topicCounts[t.name][k]])) }));
  // Each change of president: how many of the outgoing president's orders (every term of theirs in the data) the
  // incoming term revoked, from the Register's disposition notes. Clinton's data starts with his second term.
  const president = (t: Term) => t.name.split(",")[0];
  const revokedBy = (t: Term) => new Set(inTerm(t).flatMap((o) => classified[o.n].revokes));
  const handovers = terms.slice(1).flatMap((t, i) => {
    const from = president(terms[i]);
    if (from === president(t)) return [];
    const theirs = terms.filter((x) => president(x) === from && x.start < t.start);
    const outgoing = theirs.flatMap(inTerm);
    const revoked = revokedBy(t);
    return [{
      from: theirs.length === 1 && theirs[0].name.includes(",") ? theirs[0].name : from,
      to: t.name,
      orders: outgoing.length,
      revoked: outgoing.filter((o) => revoked.has(o.n)).length,
    }];
  });
  const lastHandover = handovers.at(-1)!;
  const mostBefore = Math.max(...handovers.slice(0, -2).map((h) => h.revoked));
  const rows = [...presidencies.map((p) => ({ name: p.name, sameDay: sameDay(p), total: p.days.length as number | null })), { name: "Donald Trump, second term", sameDay: now, total: null }].sort(
    (a, b) => b.sameDay - a.sameDay,
  );

  return (
    <main>
      <div className="title-block">
        <h1 className="dk-h1">{insight.title}</h1>
        <p className="lede">
          Trump&apos;s second term so far averages {Math.round(perYear(now2))} a year, the highest rate since{" "}
          {surname(faster.at(-1)!.name)}. His first term ranks {ordinal(rateRank(now1))} of {presidents.length} presidencies.
          Counted to {history.through}.
        </p>
      </div>

      <div className="nights-card">
        <ChartCard
          id="by-president"
          title="Executive orders by president since Washington"
          description={`Orders signed divided by years in office; non-consecutive terms are shown separately. Across both terms Trump has signed ${trump.orders}, the most since ${surname(ahead.name)}.`}
          date={`George Washington to ${history.through}`}
          tabs={[
            { label: "Per year in office", short: "Per year", content: <PresidentOrders presidents={presidents} perYear /> },
            { label: "Total", content: <PresidentOrders presidents={presidents} /> },
            {
              label: "Tabular data",
              short: "Tabular",
              scroll: true,
              content: (
                <DataTable
                  rows={presidents}
                  rowKey={(p: President) => p.name}
                  columns={[
                    { key: "name", header: "President", render: (p: President) => presidentLabel(p.name) },
                    { key: "orders", header: "Executive orders", align: "right", render: (p: President) => p.orders.toLocaleString("en-US") },
                    { key: "years", header: "Years in office", align: "right", render: (p: President) => p.years },
                    { key: "rate", header: "Per year", align: "right", render: (p: President) => (p.years ? perYear(p).toFixed(1) : "") },
                  ]}
                />
              ),
            },
            {
              label: "Download",
              content: (
                <CsvDownload
                  intro="Executive orders by president as a CSV, from the American Presidency Project."
                  file="executive-orders-by-president.csv"
                  header={["president", "party", "executive_orders", "years_in_office", "per_year"]}
                  rows={presidents.map((p) => [presidentLabel(p.name), p.party, p.orders, p.years, p.years ? perYear(p).toFixed(1) : ""])}
                />
              ),
            },
          ]}
        />
      </div>

      <div className="nights-card">
        <ChartCard
          id="by-term"
          title="Executive orders signed by day in office, US presidents since 1933"
          description={`After ${nowDay} days, Trump's second term has signed ${now}. ${aheadAtSameDay.length ? `Only ${aheadAtSameDay.map((p) => p.name).join(" and ")} had signed more by then.` : "No president since 1933 had signed more by then."} Each line is a presidency's first four years.`}
          date={`1933 to ${date(data.latest)}`}
          tabs={[
            { label: "Chart", content: <OrdersByDay presidencies={presidencies} current={current} latest={data.latest} /> },
            {
              label: "Tabular data",
              short: "Tabular",
              scroll: true,
              content: (
                <DataTable
                  rows={rows}
                  rowKey={(r: (typeof rows)[number]) => r.name}
                  columns={[
                    { key: "name", header: "President", render: (r: (typeof rows)[number]) => r.name },
                    { key: "sameDay", header: `By day ${nowDay} in office`, align: "right", render: (r: (typeof rows)[number]) => r.sameDay },
                    { key: "total", header: "First four years", align: "right", render: (r: (typeof rows)[number]) => r.total ?? "in office" },
                  ]}
                />
              ),
            },
            {
              label: "Download",
              content: (
                <CsvDownload
                  intro="Executive orders per presidency since 1933 as a CSV: the count at the same point in office and the total in the first four years."
                  file="executive-orders-by-day-in-office.csv"
                  header={["president", `by_day_${nowDay}`, "first_four_years"]}
                  rows={rows.map((r) => [r.name, r.sameDay, r.total ?? ""])}
                />
              ),
            },
          ]}
        />
      </div>

      <div className="nights-card">
        <ChartCard
          id="by-month"
          title="Executive orders per month in his second term"
          description={`${first100} in his first 100 days and ${firstYear} in his first year, then about ${(since / sinceMonths).toFixed(0)} a month.`}
          date={`January 2025 to ${monthName(months.at(-1)!.month)}`}
          tabs={[
            { label: "Chart", content: <OrdersByMonth months={months} /> },
            {
              label: "Tabular data",
              short: "Tabular",
              scroll: true,
              content: (
                <DataTable
                  rows={months}
                  rowKey={(m: Month) => m.month}
                  columns={[
                    { key: "month", header: "Month", render: (m: Month) => monthLabel(m.month) },
                    { key: "count", header: "Executive orders", align: "right", render: (m: Month) => m.count },
                  ]}
                />
              ),
            },
            {
              label: "Download",
              content: (
                <CsvDownload
                  intro="Executive orders signed per month in Trump's second term as a CSV."
                  file="trump-executive-orders-by-month.csv"
                  header={["month", "executive_orders"]}
                  rows={months.map((m) => [m.month, m.count])}
                />
              ),
            },
          ]}
        />
      </div>

      <div className="nights-card">
        <ChartCard
          id="by-topic"
          title="Executive orders by topic, each term since 1997"
          description={`${topicLabel(topNow)}: ${Math.round(shareOf(nowOrders, topNow) * 100)}% of his second-term orders, against ${Math.round(shareOf(earlier, topNow) * 100)}% across the terms before it. Each order has one topic, assigned from its text.`}
          date={`1997 to ${date(data.latest)}`}
          tabs={[
            { label: "Chart", content: <TopicShares counts={topicCounts} terms={terms.map((t) => t.name)} /> },
            {
              label: "Tabular data",
              short: "Tabular",
              scroll: true,
              content: (
                <DataTable
                  rows={topicRows}
                  rowKey={(r: (typeof topicRows)[number]) => r.topic}
                  columns={[
                    { key: "topic", header: "Topic", render: (r: (typeof topicRows)[number]) => topicLabel(r.topic) },
                    ...terms.map((t) => ({
                      key: t.name,
                      header: t.name,
                      align: "right",
                      render: (r: (typeof topicRows)[number]) => (r as unknown as Record<string, number>)[t.name],
                    })),
                  ]}
                />
              ),
            },
            {
              label: "Download",
              content: (
                <CsvDownload
                  intro="Executive orders per topic and term as a CSV. Each order has one topic, assigned by a classifier from its text."
                  file="executive-orders-by-topic.csv"
                  header={["topic", ...terms.map((t) => t.name)]}
                  rows={topicRows.map((r) => [topicLabel(r.topic), ...terms.map((t) => (r as unknown as Record<string, number>)[t.name])])}
                />
              ),
            },
          ]}
        />
      </div>

      <div className="nights-card">
        <ChartCard
          id="revoked"
          title="Executive orders revoked by the next president"
          description={`Trump revoked ${lastHandover.revoked} of Biden's ${lastHandover.orders} orders, and Biden ${handovers.at(-2)!.revoked} of Trump's ${handovers.at(-2)!.orders}. No earlier president since 1997 revoked more than ${mostBefore}.`}
          date={`1997 to ${date(data.latest)}`}
          tabs={[
            { label: "Chart", content: <RevokedByNext handovers={handovers} /> },
            {
              label: "Tabular data",
              short: "Tabular",
              content: (
                <DataTable
                  rows={handovers}
                  rowKey={(h: (typeof handovers)[number]) => h.to}
                  columns={[
                    { key: "to", header: "Term", render: (h: (typeof handovers)[number]) => h.to },
                    { key: "from", header: "Revoking orders of", render: (h: (typeof handovers)[number]) => h.from },
                    { key: "revoked", header: "Revoked", align: "right", render: (h: (typeof handovers)[number]) => h.revoked },
                    { key: "orders", header: "Of", align: "right", render: (h: (typeof handovers)[number]) => h.orders },
                  ]}
                />
              ),
            },
            {
              label: "Download",
              content: (
                <CsvDownload
                  intro="Orders revoked at each change of president as a CSV, from the Federal Register's notes on each order."
                  file="executive-orders-revoked-by-next-president.csv"
                  header={["term", "revoking_orders_of", "revoked", "orders"]}
                  rows={handovers.map((h) => [h.to, h.from, h.revoked, h.orders])}
                />
              ),
            },
          ]}
        />
      </div>


      <div className="nights-card">
        <ChartCard
          id="all-orders"
          title="Every executive order since 1997"
          description="Each title links to the order's official text in the Federal Register."
          date={`To ${date(data.latest)}`}
        >
          <ExecutiveOrderExplorer orders={orders} terms={terms} />
        </ChartCard>
      </div>

      <section className="insight-notes">
        <SectionHeading title="About the data" />
        <ul>
          <li>
            Sources: the <a className="dk-link" href={REGISTER}>Federal Register</a> for every order since 1997, and the{" "}
            <a className="dk-link" href={APP}>American Presidency Project</a> for every president since Washington.
          </li>
          <li>Orders are counted by the date they were signed, from inauguration day, each order number once.</li>
          <li>The Register&apos;s online records start in 1994, so the term comparison starts with Clinton&apos;s second term.</li>
          <li>Counts before 1900 are incomplete, as early orders were not numbered or kept centrally.</li>
          <li>
            Topics: one per order, assigned by a classifier (TypeSafe Jev) from the order&apos;s text. An order touching
            several areas gets the one it mainly serves.
          </li>
          <li>Revocations are those the Federal Register records against each order; orders revoked by proclamation or memorandum are not counted.</li>
          <li>A count is not a measure of impact: many orders amend earlier ones, and memoranda and proclamations are not counted.</li>
          <li>Orders reach the Register a few days after signing, so the latest month is incomplete.</li>
        </ul>
      </section>
    </main>
  );
}
