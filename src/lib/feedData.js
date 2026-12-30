import { unstable_cache } from "next/cache";
import { onePerRelease, readableTitle, sharedTitles } from "./news";
import { allRows, supabase } from "./supabase";

const REVALIDATE = { revalidate: 300 };

// The whole list without its texts (under 1 MB); the text is read only for rows that may be the same release twice.
const newsList = unstable_cache(
  async () => {
    const rows = await allRows(() =>
      supabase().from("news").select("id,title,summary,author,link,date,category,created_at").order("date", { ascending: false }).order("id", { ascending: true }),
    );
    const { data, error } = await supabase().from("news").select("id,content").in("id", sharedTitles(rows));
    if (error) throw error;
    const text = new Map(data.map((d) => [d.id, d.content]));
    return onePerRelease(rows.map((r) => ({ ...r, content: text.get(r.id) }))).map(({ content: _content, ...r }) => r);
  },
  ["news-list"],
  REVALIDATE,
);

export async function loadNews({ page = 1, limit = 10 } = {}) {
  const rows = await newsList();
  const data = rows.slice((page - 1) * limit, page * limit).map((r) => ({
    id: r.id,
    title: readableTitle(r.title),
    summary: r.summary,
    source: r.author,
    link: r.link,
    timestamp: r.date,
    type: "News",
    category: r.category,
  }));
  return { data, totalPages: Math.ceil(rows.length / limit), currentPage: page };
}

/** Executive orders signed since an ISO date, newest first. */
export async function ordersSince(date) {
  return (await newsList()).filter((r) => /executive order/i.test(r.category ?? "") && String(r.date).slice(0, 10) >= date);
}

/** When the newest release was collected. */
export const newsUpdated = async () => (await newsList()).reduce((a, r) => (r.created_at > a ? r.created_at : a), "");

/** Posts of the past seven days: all of them, and those rated high impact. */
export const truthInWeek = unstable_cache(
  async () => {
    const count = async (narrow) => {
      const { count, error } = await narrow(supabase().from("truth_social").select("id", { count: "exact", head: true }).gte("date", new Date(Date.now() - 7 * 864e5).toISOString()));
      if (error) throw error;
      return count ?? 0;
    };
    const [all, high] = await Promise.all([count((q) => q), count((q) => q.eq("signal", "high"))]);
    return { all, high };
  },
  ["truth-week"],
  REVALIDATE,
);

// Filtered in the query so pages stay correct across the whole dataset. `signal` takes a comma list ("high,medium");
// `id` is one post, for /truth?post=<id>.
export const loadTruth = unstable_cache(
  async ({ page = 1, limit = 10, signal = null, category = null, id = null } = {}) => {
    let query = supabase().from("truth_social").select("*", { count: "exact" }).order("date", { ascending: false });
    if (id) query = query.eq("id", id);
    const signals = (signal ?? "").split(",").map((s) => s.trim()).filter(Boolean);
    if (signals.length) query = query.in("signal", signals);
    if (category) query = query.eq("category", category);
    const { data, error, count } = await query.range((page - 1) * limit, page * limit - 1);
    if (error) throw error;
    return {
      data: data.map((r) => ({
        id: r.id,
        title: "Truth Social Post",
        text: r.content,
        source: "Truth Social",
        link: r.link,
        original_post_link: r.original_post_link,
        timestamp: r.date,
        type: "Truth Social",
        signal: r.signal,
        category: r.category,
        why_it_matters: r.why_it_matters,
        sentiment: r.sentiment,
        entities: r.entities,
        media: r.media ?? null,
        media_description: r.media_description ?? null,
      })),
      totalPages: Math.ceil((count ?? 0) / limit),
      currentPage: page,
    };
  },
  ["truth-posts"],
  { revalidate: 120 },
);
