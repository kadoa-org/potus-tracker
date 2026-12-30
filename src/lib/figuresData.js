import { unstable_cache } from "next/cache";
import { ordersSince, truthInWeek } from "./feedData";
import { daysLeft, latestApproval, orderFigures, TERM_START } from "./figures";
import { addDays } from "./travel";

const HOURLY = { revalidate: 3600 };

async function json(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(5000), cache: "no-store" });
  if (!res.ok) throw new Error(`${new URL(url).host} answered ${res.status}`);
  return res.json();
}

const register = unstable_cache(
  async () => {
    const query = new URLSearchParams([
      ["conditions[presidential_document_type][]", "executive_order"],
      ["conditions[president][]", "donald-trump"],
      ["conditions[signing_date][gte]", TERM_START],
      ["fields[]", "signing_date"],
      ["order", "newest"],
      ["per_page", "100"],
    ]);
    const { count, results } = await json(`https://www.federalregister.gov/api/v1/documents.json?${query}`);
    return { total: count, dates: results.map((r) => r.signing_date).filter(Boolean) };
  },
  ["federal-register-orders"],
  HOURLY,
);

const approval = unstable_cache(async () => latestApproval(await json("https://polling.votehub.com/averages/trump_approval/values")), ["approval"], HOURLY);

// A source that is down costs its own figure, not the page.
const optional = (promise) =>
  promise.catch((error) => {
    console.error(`Front page figure: ${error.message}`);
    return null;
  });

export async function loadFigures(today) {
  const [rating, posts, orders] = await Promise.all([
    optional(approval()),
    optional(truthInWeek()),
    optional(Promise.all([register(), ordersSince(addDays(today, -60))]).then(([r, releases]) => orderFigures(r, releases, today))),
  ]);
  return { rating, posts, orders, daysLeft: daysLeft(today) };
}
