import type { Metadata } from "next";
import { CsvDownload } from "@/components/CsvDownload";
import { byPerson, monthLabel, OrdersByMonth, OrdersByTerm, presidentLabel } from "@/components/ExecutiveOrderCharts";
import { PresidentOrders } from "@/components/PresidentOrders";
import { ChartCard, DataTable, SectionHeading } from "@/kit";
import { insightBySlug } from "@/lib/insights";
import { share } from "@/lib/share";
import { ExecutiveOrderExplorer } from "@/components/ExecutiveOrderExplorer";
import data from "@/data/executive-orders.json";
import list from "@/data/executive-orders-list.json";
import history from "@/data/executive-orders-presidents.json";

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

const MULTIPLE: Record<number, string> = { 2: "twice", 3: "three times", 4: "four times" };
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
  // The lede's comparison: every earlier term at the same day in office.
  const sameDay = (t: Term) => t.days.filter((d) => d <= nowDay).length;
  const runnerUp = terms.slice(0, -1).reduce((a, b) => (sameDay(b) > sameDay(a) ? b : a));
  const nextBest = sameDay(runnerUp);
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
  // Presidents with a faster pace than the current term, in order of office; the last is the most recent one.
  const faster = presidents.filter((p) => p !== now2 && perYear(p) > perYear(now2));
  const rows = terms.map((t) => ({
    name: t.name,
    sameDay: t.days.filter((d) => d <= nowDay).length,
    total: t === current ? null : t.days.length,
  }));

  return (
    <main>
      <div className="title-block">
        <h1 className="dk-h1">{insight.title}</h1>
        <p className="lede">
          That is almost {MULTIPLE[Math.round(now / nextBest)]} as many as any president since 1997 at the same point in office:{" "}
          {runnerUp.name} had signed {nextBest}. Counted to {date(data.latest)}.
        </p>
      </div>

      <div className="nights-card">
        <ChartCard
          id="by-term"
          title={`${now} orders in ${monthsIn} months, more than any four-year term since 1997`}
          description="Executive orders signed since inauguration, each term since Clinton's second."
          date={`1997 to ${date(data.latest)}`}
          tabs={[
            { label: "Chart", content: <OrdersByTerm terms={terms} latest={data.latest} /> },
            {
              label: "Tabular data",
              short: "Tabular",
              scroll: true,
              content: (
                <DataTable
                  rows={rows}
                  rowKey={(r: (typeof rows)[number]) => r.name}
                  columns={[
                    { key: "name", header: "Term", render: (r: (typeof rows)[number]) => r.name },
                    { key: "sameDay", header: `By day ${nowDay} in office`, align: "right", render: (r: (typeof rows)[number]) => r.sameDay },
                    { key: "total", header: "Full term", align: "right", render: (r: (typeof rows)[number]) => r.total ?? "in office" },
                  ]}
                />
              ),
            },
            {
              label: "Download",
              content: (
                <CsvDownload
                  intro="Executive orders per term as a CSV: the count at the same point in office and the full-term total."
                  file="executive-orders-by-term.csv"
                  header={["term", `by_day_${nowDay}`, "full_term"]}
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
          id="by-president"
          title="Executive orders by president since Washington"
          description={`Trump has signed ${trump.orders} across both terms so far, the most since ${surname(ahead.name)}. His second term, at ${Math.round(perYear(now2))} a year, is the fastest since ${surname(faster.at(-1)!.name)}.`}
          date={`George Washington to ${history.through}`}
          tabs={[
            { label: "Total", content: <PresidentOrders presidents={presidents} /> },
            { label: "Per year in office", short: "Per year", content: <PresidentOrders presidents={presidents} perYear /> },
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
          id="all-orders"
          title="Every executive order since 1997"
          description="Each title links to the order's official text in the Federal Register."
          date={`To ${date(data.latest)}`}
        >
          <ExecutiveOrderExplorer orders={list} terms={terms} />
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
          <li>A count is not a measure of impact: many orders amend earlier ones, and memoranda and proclamations are not counted.</li>
          <li>Orders reach the Register a few days after signing, so the latest month is incomplete.</li>
        </ul>
      </section>
    </main>
  );
}
