"use client";

import { useState } from "react";
import { OrdersByPresident } from "@/components/ExecutiveOrderCharts";
import { FilterSelect } from "@/kit";

// The presidents chart with its sort: most orders first by default, or in order of office, which shows how the count
// rose in the early 1900s and fell after the Second World War.
export function PresidentOrders({ presidents, perYear = false }) {
  const [sort, setSort] = useState("most");
  return (
    <>
      <div className="mb-4">
        <FilterSelect
          label="Sort by"
          value={sort}
          onChange={setSort}
          options={[
            ["most", perYear ? "Most orders per year" : "Most orders"],
            ["office", "Order of office"],
          ]}
        />
      </div>
      <OrdersByPresident presidents={presidents} perYear={perYear} sort={sort} />
    </>
  );
}
