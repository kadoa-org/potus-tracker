import type { Metadata } from "next";
import { CsvDownload } from "@/components/CsvDownload";
import { monthLabel, OrdersByMonth, OrdersByTerm, presidentLabel } from "@/components/ExecutiveOrderCharts";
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

const date = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export default function ExecutiveOrdersPage() {
  const terms = data.terms as Term[];
  const months = data.months as Month[];
  const current = terms.at(-1)!;
  const first = terms.find((t) => t.name === "Trump, 1st term")!;
  const biden = terms.find((t) => t.name === "Biden")!;
  const now = current.days.length;
  const nowDay = Math.round((Date.parse(data.latest) - Date.parse(current.start)) / 86_400_000);
  const monthsIn = Math.round(nowDay / 30.44);
  const firstYear = current.days.filter((d) => d < 365).length;
  const first100 = current.days.filter((d) => d < 100).length;
  const since = now - firstYear;
  const sinceMonths = Math.max(1, monthsIn - 12);
  const perMonth = (t: Term) => (t.days.length / 48).toFixed(1);
  const finished = terms.slice(0, -1);
  // The whole history, from the American Presidency Project.
  const presidents = history.presidents as President[];
  const perYear = (p: President) => (p.years ? p.orders / p.years : 0);
  const most = presidents.reduce((a, b) => (b.orders > a.orders ? b : a));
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
          Trump has signed {now} executive orders since he returned to office in January 2025, counted to {date(data.latest)}. In
          four full years, his first term had {first.days.length} and Biden&apos;s {biden.days.length}.
        </p>
      </div>

      <div className="nights-card">
        <ChartCard
          id="terms-title"
          title={`${now} orders in ${monthsIn} months, more than any four-year term since 1997`}
          description={`Executive orders signed since inauguration, each term since Clinton's second. The most in a finished term: ${Math.max(...finished.map((t) => t.days.length))}.`}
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
          id="months-title"
          title="Executive orders per month in his second term"
          description={`${first100} in his first 100 days and ${firstYear} in his first year. ${since} in the ${sinceMonths} months since, about ${(since / sinceMonths).toFixed(0)} a month, against ${perMonth(first)} in his first term and ${perMonth(biden)} under Biden. The latest month is faded: orders reach the Register a few days after signing.`}
          date={`January 2025 to ${monthLabel(months.at(-1)!.month)}`}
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
          id="presidents-title"
          title="Executive orders by president since Washington"
          description={`${presidentLabel(most.name)} signed the most: ${most.orders.toLocaleString("en-US")} in ${Math.round(most.years)} years. At ${Math.round(perYear(now2))} a year so far, Trump's second term is the fastest pace since ${presidentLabel(faster.at(-1)!.name).split(" ").at(-1)}, whose was ${Math.round(perYear(faster.at(-1)!))}. Counts before 1900 are incomplete: early orders were not numbered or kept centrally.`}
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
          id="orders-title"
          title="Every executive order since 1997"
          description="Pick a term or search by title or order number. Each title links to the order's official text in the Federal Register."
          date={`To ${date(data.latest)}`}
        >
          <ExecutiveOrderExplorer orders={list} terms={terms} />
        </ChartCard>
      </div>

      <section className="insight-notes">
        <SectionHeading title="About the data" />
        <ul>
          <li>
            Every executive order in the <a className="dk-link" href={REGISTER}>Federal Register</a>, by the date it was signed and counted
            from inauguration day. Each order number counts once: the Register sometimes republishes an order as a correction.
          </li>
          <li>
            The Register&apos;s online records start in 1994, so the comparison starts with Clinton&apos;s second term. Earlier counts from the{" "}
            <a className="dk-link" href={APP}>American Presidency Project</a>: about 200 in Clinton&apos;s first term, 381 in Reagan&apos;s two
            terms and 320 in Carter&apos;s one.
          </li>
          <li>
            The history since Washington is the <a className="dk-link" href={history.source}>American Presidency Project</a>&apos;s count, with its years in
            office for the per-year figures. Its counts since 1997 match the Federal Register&apos;s.
          </li>
          <li>
            A count is not a measure of impact. Many orders amend or revoke earlier ones, and presidents also act through memoranda and
            proclamations, tariffs among them, which are not counted here.
          </li>
          <li>Orders signed in the last few days may be missing: the Register publishes them a few days after signing.</li>
        </ul>
      </section>
    </main>
  );
}
