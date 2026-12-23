import type { Metadata } from "next";
import { CsvDownload } from "@/components/CsvDownload";
import { JobLines, SameMonth } from "@/components/JobGrowthCharts";
import { ChartCard, DataTable, SectionHeading } from "@/kit";
import { articleLd, insightBySlug } from "@/lib/insights";
import { calendarMonth, growth, lastMonth, monthName, PARTY, pct, perYear, rankAt, years } from "@/lib/jobGrowth";
import { share } from "@/lib/share";
import data from "@/data/job-growth.json";

// Payroll jobs by month in office, rebuilt by hand with `npm run data:job-growth` after a jobs report.
const insight = insightBySlug("job-growth-by-president")!;
const URL = "https://www.kadoa.com/potus/insights/job-growth-by-president";

export const metadata: Metadata = {
  title: insight.seoTitle,
  description: insight.seoDescription,
  alternates: { canonical: URL },
  ...share({ url: URL, title: insight.seoTitle, description: insight.seoDescription, image: "job-growth-by-president" }),
};

type President = (typeof data.presidents)[number];
const million = (thousands: number) => `${thousands < 0 ? "−" : ""}${Math.abs(thousands / 1000).toFixed(1)}M`;

export default function JobGrowthPage() {
  const presidents = data.presidents as President[];
  const current = presidents.at(-1)!;
  const now = lastMonth(current);
  const added = (p: President) => p.jobs.at(-1)! - p.jobs[0];
  const byName = (id: string) => presidents.find((p) => p.id === id)!;
  const final = (id: string) => pct(growth(byName(id), lastMonth(byName(id)))!);
  const ranked = rankAt(presidents, now);
  const through = monthName(data.latest);

  return (
    <main>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleLd(insight)) }} />
      <div className="title-block">
        <h1 className="dk-h1">{insight.title}</h1>
        <p className="lede">
          Jobs grew most under Johnson ({final("johnson")}), Truman ({final("truman")}) and Clinton ({final("clinton")}). After {now} months of Trump&apos;s
          second term, the number of jobs is up {pct(growth(current, now)!).slice(1)}.
        </p>
      </div>

      <div className="nights-card">
        <ChartCard
          id="by-month"
          title="Change in jobs since each president took office"
          description="Percent change from the month each president took office. The thick orange line is the term still running."
          date={`April 1945 to ${through}`}
          tabs={[
            { label: "Chart", content: <JobLines presidents={presidents} label="Change in jobs by months in office, one line per president" /> },
            {
              label: "Tabular data",
              short: "Tabular",
              scroll: true,
              content: (
                <DataTable
                  rows={presidents}
                  rowKey={(p: President) => p.id}
                  columns={[
                    { key: "name", header: "President", render: (p: President) => p.name },
                    { key: "party", header: "Party", render: (p: President) => PARTY[p.party as "D" | "R"] },
                    { key: "years", header: "In office", render: (p: President) => years(p) },
                    { key: "start", header: "Jobs at start", align: "right", render: (p: President) => million(p.jobs[0]) },
                    { key: "end", header: "At end or latest", align: "right", render: (p: President) => million(p.jobs.at(-1)!) },
                    { key: "added", header: "Change", align: "right", render: (p: President) => million(added(p)) },
                    { key: "pct", header: "Percent", align: "right", render: (p: President) => pct(growth(p, lastMonth(p))!) },
                    { key: "perYear", header: "Per year", align: "right", render: (p: President) => pct(perYear(p)) },
                  ]}
                />
              ),
            },
            {
              label: "Download",
              content: (
                <CsvDownload
                  intro="Jobs in every month of each presidency since 1945 as a CSV, in thousands, with the change since the first month."
                  file="job-growth-by-president.csv"
                  header={["president", "party", "month_in_office", "month", "jobs_thousands", "change_percent"]}
                  rows={presidents.flatMap((p) => p.jobs.map((j, i) => [p.name, PARTY[p.party as "D" | "R"], i, calendarMonth(p, i), j, growth(p, i)!.toFixed(2)]))}
                />
              ),
            },
          ]}
        />
      </div>

      <div className="nights-card">
        <ChartCard
          id="same-month"
          title="Job growth compared at the same point in office"
          description={`Trump's second term is ${now} months in, so this compares every president after the same time.`}
          date={`Up to and including ${through}`}
          tabs={[
            { label: "Chart", content: <SameMonth presidents={presidents} now={now} /> },
            {
              label: "Tabular data",
              short: "Tabular",
              content: (
                <DataTable
                  rows={ranked}
                  rowKey={(p: President) => p.id}
                  columns={[
                    { key: "name", header: "President", render: (p: President) => p.name },
                    ...[12, now, 48].map((m) => ({
                      key: `m${m}`,
                      header: `${m} months`,
                      align: "right",
                      render: (p: President) => { const v = growth(p, m); return v === null ? "" : pct(v); },
                    })),
                  ]}
                />
              ),
            },
          ]}
        />
      </div>

      <section className="insight-notes">
        <SectionHeading title="About the data" />
        <ul>
          <li>
            Sources: <a className="dk-link" href="https://fred.stlouisfed.org/series/PAYEMS">total nonfarm jobs</a> from the Bureau of Labor Statistics, seasonally adjusted.
          </li>
          <li>The jobs series starts in 1939, so Truman is the first president it covers from the month he took office.</li>
          <li>Growth is measured from the month each president took office. Starting a month earlier or later can swap presidents who are close together.</li>
          <li>Presidents have limited control over jobs. Recessions, interest rates, Congress and the economy they inherit all matter.</li>
          <li>Truman&apos;s first months include the end of the Second World War, and the 2020 drop in Trump&apos;s first term is the pandemic shutdowns.</li>
          <li>The population grew faster in earlier decades. Per resident, Trump&apos;s second term ranks 8th of 13 after 21 months instead of 10th, counting presidents since Kennedy.</li>
          <li>The last two months are preliminary. A yearly revision due in February 2027 is expected to lower the March 2026 count by about 79,000 jobs.</li>
        </ul>
      </section>
    </main>
  );
}
