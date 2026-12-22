import { NextResponse } from "next/server";
import { loadNews, loadTruth } from "@/lib/feedData";

// Public read data: each URL (query included) is cached at Vercel's edge, so scraping is served from there.
const EDGE_CACHE = { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" };
const MAX_LIMIT = 100;
const number = (value: string | null, fallback: number, max: number) => {
  const n = Number.parseInt(value ?? "", 10);
  return n > 0 ? Math.min(n, max) : fallback;
};

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const page = number(q.get("page"), 1, 100_000);
  const limit = number(q.get("limit"), 10, MAX_LIMIT);
  const type = q.get("type");
  if (type !== "news" && type !== "truth_social")
    return NextResponse.json({ error: 'type must be "news" or "truth_social"' }, { status: 400 });
  try {
    const result =
      type === "news"
        ? await loadNews({ page, limit })
        : await loadTruth({ page, limit, signal: q.get("signal"), category: q.get("category"), id: q.get("id") });
    return NextResponse.json(result, { headers: EDGE_CACHE });
  } catch (error) {
    console.error("Error fetching feed data:", error);
    return NextResponse.json({ error: "Failed to fetch feed data" }, { status: 500 });
  }
}
