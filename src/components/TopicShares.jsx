"use client";

import { useState } from "react";
import { C } from "@/components/ExecutiveOrderCharts";
import { FilterSelect } from "@/kit";
import { TOPIC_LABELS } from "@/lib/executiveOrderTopics";

// Share of one term's executive orders in each policy area, against the same share across every other term since
// 1997: a thick bar for the term, a thin light bar under it for the others. Shares, not counts, because terms differ
// in length and pace. Areas are sorted by the chosen term's share. The term's colour follows the other charts
// (second term vermilion, first term blue); any other term is dark grey.
const OTHERS = "#b1b4b6";
const termColour = (name) => (name === "Trump, 2nd term" ? C.now : name === "Trump, 1st term" ? C.first : C.muted);
const termText = (name) => (name === "Trump, 2nd term" ? C.nowText : name === "Trump, 1st term" ? C.first : C.muted);
const pct = (v) => `${Math.round(v * 100)}%`;

// counts: { [term name]: { [topic]: orders } }, terms in order of office.
export function TopicShares({ counts, terms }) {
  const [term, setTerm] = useState(terms.at(-1));
  const total = (c) => Object.values(c).reduce((a, b) => a + b, 0);
  const mine = counts[term];
  const others = {};
  for (const t of terms) if (t !== term) for (const [k, v] of Object.entries(counts[t])) others[k] = (others[k] ?? 0) + v;
  const share = (c, k) => (c[k] ?? 0) / total(c);
  const topics = Object.keys(TOPIC_LABELS).sort((a, b) => share(mine, b) - share(mine, a) || share(others, b) - share(others, a));
  const max = Math.max(...topics.flatMap((k) => [share(mine, k), share(others, k)]));
  const legend = [
    { label: term, colour: termColour(term) },
    { label: "All other terms since 1997", colour: OTHERS },
  ];
  return (
    <figure className="m-0">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="flex flex-wrap gap-x-6 gap-y-1 text-[16px]">
          {legend.map((l) => (
            <span key={l.label} className="flex items-center gap-2">
              <i className="block h-[10px] w-5 rounded-[2px]" style={{ background: l.colour }} />
              {l.label}
            </span>
          ))}
        </div>
        <FilterSelect label="Term" className="dk-filter--inline" value={term} onChange={setTerm} options={[...terms].reverse().map((t) => [t, t])} />
      </div>
      <div className="grid grid-cols-[132px_minmax(0,1fr)] items-center gap-x-2 gap-y-2 sm:grid-cols-[230px_minmax(0,1fr)] sm:gap-x-3">
        {topics.map((k) => {
          const m = share(mine, k), o = share(others, k);
          return (
            <div key={k} className="contents">
              <div className="text-right text-[14px] leading-tight sm:text-[15px]">{TOPIC_LABELS[k]}</div>
              <div
                className="flex flex-col gap-[2px]"
                role="img"
                aria-label={`${TOPIC_LABELS[k]}: ${pct(m)} of ${term} orders (${mine[k] ?? 0}), ${pct(o)} of all other terms`}
              >
                <div className="flex items-center gap-2">
                  <div className="h-[12px] shrink-0 rounded-r-[2px] w-[calc(var(--share)*70%)] sm:w-[calc(var(--share)*85%)]" style={{ "--share": m / max, minWidth: m ? 2 : 0, background: termColour(term) }} />
                  <span className="whitespace-nowrap text-[14px] font-bold" style={{ color: termText(term) }}>
                    {pct(m)} <span className="font-normal text-[#505a5f]">({mine[k] ?? 0})</span>
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-[5px] shrink-0 rounded-r-[2px] w-[calc(var(--share)*70%)] sm:w-[calc(var(--share)*85%)]" style={{ "--share": o / max, minWidth: o ? 2 : 0, background: OTHERS }} />
                  <span className="whitespace-nowrap text-[13px] text-[#505a5f]">{pct(o)}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </figure>
  );
}
