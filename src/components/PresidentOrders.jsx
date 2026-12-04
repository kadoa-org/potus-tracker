"use client";

import { useState } from "react";
import { byPerson, OrdersByPresident } from "@/components/ExecutiveOrderCharts";
import { FilterSelect } from "@/kit";

// The presidents chart with its sort and length: most orders first by default, or the most recent presidents first;
// the top INITIAL rows, with a button for all of them (a phone would otherwise scroll past 47 bars to reach the next card).
const INITIAL = 15;

export function PresidentOrders({ presidents, perYear = false }) {
  const [sort, setSort] = useState("most");
  const [all, setAll] = useState(false);
  // Totals are per person; per-year rates per presidency, with non-consecutive terms apart (see OrdersByPresident), so the counts differ by two.
  const count = perYear ? presidents.length : byPerson(presidents).length;
  return (
    <>
      {/* Sorting is not a filter: the kit's inline select beside the count, as on the other sites. */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <p className="m-0 text-[16px]">{count} {perYear ? "presidencies" : "presidents"}</p>
        <FilterSelect
          label="Sort by"
          className="dk-filter--inline"
          value={sort}
          onChange={setSort}
          options={[
            ["most", perYear ? "Most per year" : "Most orders"],
            ["recent", "Most recent"],
          ]}
        />
      </div>
      <OrdersByPresident presidents={presidents} perYear={perYear} sort={sort} limit={all ? count : INITIAL} />
      <button type="button" className="mt-3 min-h-[44px] cursor-pointer text-[16px] font-bold underline" onClick={() => setAll((v) => !v)}>
        {all ? "Show fewer" : `Show all ${count}`}
      </button>
    </>
  );
}
