import type { Metadata } from "next";
import { CsvDownload } from "@/components/CsvDownload";
import { GolfByDay, GolfCalendar } from "@/components/GolfCharts";
import { ChartCard, DataTable, SectionHeading } from "@/kit";
import data from "@/data/presidents-golf.json";
import { articleLd, insightBySlug } from "@/lib/insights";
import { countAt, countText, KIND, termName } from "@/lib/presidentsGolf";
import { share } from "@/lib/share";

// A static snapshot: the schedule's golf days and the White House digests, classified by hand-checked rules.
const insight = insightBySlug("presidents-golf")!;
const URL = "https://www.kadoa.com/potus/insights/presidents-golf";

export const metadata: Metadata = {
  title: insight.seoTitle,
  description: insight.seoDescription,
  alternates: { canonical: URL },
  ...share({ url: URL, title: insight.seoTitle, description: insight.seoDescription, image: "presidents-golf" }),
};

type Day = { date: string; day: number; kind: keyof typeof KIND; hours: number | null };
type Term = { id: string; name: string; years: string; start: string; end: number; days?: Day[]; counts?: { date: string; day: number; n: number }[]; total: number };

const date = (iso: string) => new Date(iso).toLocaleDateString("en-US", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const weekday = (iso: string) => new Date(iso).toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" });

export default function PresidentsGolfPage() {
  const terms = data.terms as Term[];
  const term = (id: string) => terms.find((t) => t.id === id)!;
  const byNow = (id: string) => countText(countAt(term(id), data.day));
  const now = term("trump2");
  const days = now.days!;
  const weekend = days.filter((d) => [0, 6].includes(new Date(d.date).getUTCDay())).length;
  const rows = terms.map((t) => ({ name: termName(t), sameDay: countText(countAt(t, data.day)), total: t === now ? "in office" : t.total }));
  type Row = (typeof rows)[number];

  return (
    <main>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleLd(insight)) }} />
      <div className="title-block">
        <h1 className="dk-h1">{insight.title}</h1>
        <p className="lede">
          In {data.day} days, Trump&apos;s second term has had {byNow("trump2")} days of golf. By the same day, Obama had {byNow("obama1")} in his
          first term and {byNow("obama2")} in his second, and Biden had {byNow("biden")}.
        </p>
      </div>

      <div className="nights-card">
        <ChartCard
          id="by-day"
          title="Days of golf by day in office, each term since 2009"
          description="Trump's count is days his public schedule marks as golf or shows two hours or more at a golf club. Obama's dots are totals published by the press."
          date={`January 2009 to ${date(data.asOf)}`}
          tabs={[
            { label: "Chart", content: <GolfByDay terms={terms} day={data.day} /> },
            {
              label: "Tabular data",
              short: "Tabular",
              scroll: true,
              content: (
                <DataTable
                  rows={rows}
                  rowKey={(r: Row) => r.name}
                  columns={[
                    { key: "name", header: "Term", render: (r: Row) => r.name },
                    { key: "sameDay", header: `By day ${data.day}`, align: "right", render: (r: Row) => r.sameDay },
                    { key: "total", header: "Full term", align: "right", render: (r: Row) => r.total },
                  ]}
                />
              ),
            },
            {
              label: "Download",
              content: (
                <CsvDownload
                  intro="Every golf day of Trump and Biden, and the dated press counts for Obama, as a CSV."
                  file="presidents-golf-days.csv"
                  header={["term", "date", "day_in_office", "basis", "hours_at_club", "press_running_total"]}
                  rows={terms.flatMap((t) => [
                    ...(t.days ?? []).map((d) => [termName(t), d.date, d.day, KIND[d.kind].label, d.hours ?? "", ""]),
                    ...(t.counts ?? []).slice(1).map((c) => [termName(t), c.date, c.day, "Press count", "", c.n]),
                  ])}
                />
              ),
            },
          ]}
        />
      </div>

      <div className="nights-card">
        <ChartCard
          id="calendar"
          title="Trump's golf days in his current term"
          description={`${weekend} of the ${days.length} days were a Saturday or Sunday.`}
          date={`${date(now.start)} to ${date(data.asOf)}`}
          tabs={[
            { label: "Chart", content: <GolfCalendar term={now} asOf={data.asOf} /> },
            {
              label: "Tabular data",
              short: "Tabular",
              scroll: true,
              content: (
                <DataTable
                  rows={[...days].reverse()}
                  rowKey={(d: Day) => d.date}
                  columns={[
                    { key: "date", header: "Date", render: (d: Day) => `${weekday(d.date)}, ${date(d.date)}` },
                    { key: "kind", header: "Basis", render: (d: Day) => KIND[d.kind].label },
                    { key: "hours", header: "Hours at the club", align: "right", render: (d: Day) => d.hours?.toFixed(1) ?? "" },
                  ]}
                />
              ),
            },
            {
              label: "Download",
              content: (
                <CsvDownload
                  intro="Trump's golf days since January 2025 as a CSV, with the basis for each day."
                  file="trump-golf-days-second-term.csv"
                  header={["date", "day_in_office", "basis", "hours_at_club"]}
                  rows={days.map((d) => [d.date, d.day, KIND[d.kind].label, d.hours ?? ""])}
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
            Sources: Trump&apos;s <a className="dk-link" href="https://rollcall.com/factbase/trump/calendar/">public schedule</a> on Factba.se, the White House&apos;s{" "}
            <a className="dk-link" href="https://www.govinfo.gov/app/collection/cpd">daily digests</a>, and press counts for Obama, most by Mark Knoller of CBS News.
          </li>
          <li>The White House rarely says whether Trump played, so some of his days may not have included a round. Both of his terms are counted by the same rules.</li>
          <li>Most days without detail are stays at his club in Bedminster, New Jersey, where arrivals and departures were not logged.</li>
          <li>No day-by-day list of Obama&apos;s rounds was available, so his line joins totals the press published, one round per day.</li>
          <li>Biden&apos;s days are those in the digests, plus two from his public schedule.</li>
          <li>Earlier presidents are left out because no dated count was found.</li>
          <li>The portraits are official White House photos.</li>
        </ul>
      </section>
    </main>
  );
}
