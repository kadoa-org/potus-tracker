import type { MetadataRoute } from "next";
import { loadTruth, newsUpdated } from "@/lib/feedData";
import { INSIGHTS } from "@/lib/insights";
import { loadSchedule } from "@/lib/scheduleData";
import { addDays, etDate } from "@/lib/travel";

const BASE = "https://www.kadoa.com/potus";
export const revalidate = 3600;

// lastmod is the change date of a page's data: when the newest event, post or release came in, or an article's own
// date. The travel map gains a night every morning. An article whose canonical copy is on another site is left out.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [schedule, truth, whitehouse] = await Promise.all([
    loadSchedule().then((s) => s.updated),
    loadTruth({ limit: 1 }).then((t) => t.data[0]?.timestamp),
    newsUpdated(),
  ]);
  const newest = [schedule, truth, whitehouse].filter(Boolean).map((d) => new Date(d!)).sort((a, b) => b.getTime() - a.getTime())[0];
  const insights = INSIGHTS.filter((i) => !i.canonical).map((i) => ({
    url: `${BASE}/insights/${i.slug}`,
    lastModified: i.slug === "travel-map" ? addDays(etDate(), -1) : (i.updated ?? i.published),
  }));
  return [
    { url: BASE, lastModified: newest },
    { url: `${BASE}/schedule`, lastModified: schedule ?? undefined },
    { url: `${BASE}/truth`, lastModified: truth },
    { url: `${BASE}/whitehouse`, lastModified: whitehouse },
    { url: `${BASE}/insights`, lastModified: INSIGHTS.map((i) => i.updated ?? i.published).sort().at(-1) },
    ...insights,
    { url: `${BASE}/about` },
  ];
}
