"use client";

import { useMemo, useState } from "react";
import { CsvDownload } from "@/components/CsvDownload";
import { DataTable, FilterSearch, FilterSelect } from "@/kit";
import { TOPIC_LABELS } from "@/lib/executiveOrderTopics";

// Every executive order since 1997, to browse by term and topic (`c`, the classifier's policy area) and search by
// title or number. Newest first, shown in pages of
// PAGE rows; each title links to the order's official text in the Federal Register. The download takes the filtered
// rows, all of them, not only the page shown.
const PAGE = 25;
const date = (iso) => new Date(iso).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const registerUrl = (doc) => `https://www.federalregister.gov/d/${doc}`;

export function ExecutiveOrderExplorer({ orders, terms }) {
  const [term, setTerm] = useState(terms.at(-1).name);
  const [topic, setTopic] = useState("all");
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(PAGE);

  const rows = useMemo(() => {
    const t = terms.find((x) => x.name === term);
    const q = query.trim().toLowerCase().replace(/^eo\s*/, "");
    return orders.filter(
      (o) =>
        (!t || (o.d >= t.start && o.d < t.end)) &&
        (topic === "all" || o.c === topic) &&
        (!q || o.t.toLowerCase().includes(q) || String(o.n).startsWith(q)),
    );
  }, [orders, terms, term, topic, query]);
  const page = rows.slice(0, shown);
  const reset = (fn) => (v) => {
    fn(v);
    setShown(PAGE);
  };

  return (
    <div>
      {/* The kit's filter bar: every control labelled, the same height and border, side by side (stacked on phones). */}
      <div className="dk-filter-bar">
        <FilterSelect
          label="Term"
          value={term}
          onChange={reset(setTerm)}
          options={[...[...terms].reverse().map((t) => [t.name, t.name]), ["all", "All terms since 1997"]]}
        />
        <FilterSelect
          label="Topic"
          value={topic}
          onChange={reset(setTopic)}
          options={[["all", "All topics"], ...Object.entries(TOPIC_LABELS)]}
        />
        <FilterSearch label="Search" value={query} onChange={reset(setQuery)} placeholder="tariffs or 14439" />
      </div>
      <p className="mb-3 text-[16px]">
        {rows.length.toLocaleString("en-US")} {rows.length === 1 ? "order" : "orders"}
        {rows.length > page.length ? `, newest ${page.length} shown` : ""}
      </p>
      {/* Phones: one stacked row per order, the title across the full width; a three-column table leaves the title
          about 150px and clips it. */}
      <ol className="m-0 list-none p-0 sm:hidden">
        {page.length === 0 && <li className="py-3 text-[16px]">No orders match.</li>}
        {page.map((o) => (
          <li key={o.n} className="border-b border-[#b1b4b6] py-3 first:border-t">
            <a className="dk-link text-[16px] leading-snug" href={registerUrl(o.doc)} target="_blank" rel="noreferrer">
              {o.t}
            </a>
            <div className="mt-1 text-[16px] text-[#505a5f]">
              EO {o.n} · {date(o.d)} · {TOPIC_LABELS[o.c]}
            </div>
          </li>
        ))}
      </ol>
      <div className="hidden sm:block">
        <DataTable
          rows={page}
          rowKey={(o) => o.n}
          empty="No orders match."
          columns={[
            { key: "d", header: "Signed", render: (o) => <span className="whitespace-nowrap">{date(o.d)}</span> },
            { key: "n", header: "Order", render: (o) => <span className="whitespace-nowrap">EO {o.n}</span> },
            { key: "c", header: "Topic", render: (o) => TOPIC_LABELS[o.c] },
            {
              key: "t",
              header: "Title",
              render: (o) => (
                <a className="dk-link" href={registerUrl(o.doc)} target="_blank" rel="noreferrer">
                  {o.t}
                </a>
              ),
            },
          ]}
        />
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-6">
        {rows.length > shown && (
          <button type="button" className="min-h-[44px] cursor-pointer text-[16px] font-bold underline" onClick={() => setShown((n) => n + PAGE * 4)}>
            Show {Math.min(PAGE * 4, rows.length - shown)} more
          </button>
        )}
      </div>
      <div className="mt-6">
        <CsvDownload
          intro={`The ${rows.length.toLocaleString("en-US")} orders above as a CSV, with a link to each in the Federal Register.`}
          file="executive-orders.csv"
          header={["executive_order", "signing_date", "topic", "title", "federal_register_url"]}
          rows={rows.map((o) => [o.n, o.d, TOPIC_LABELS[o.c], o.t, registerUrl(o.doc)])}
        />
      </div>
    </div>
  );
}
