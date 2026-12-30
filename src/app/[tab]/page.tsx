import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactElement } from "react";
import { Feed } from "@/components/Feed";
import { Schedule } from "@/components/Schedule";
import { TruthSocial } from "@/components/TruthSocial";
import { loadNews, loadTruth, newsUpdated } from "@/lib/feedData";
import { cleanEventTitle, easternIso, eventTimeLabel } from "@/lib/schedule";
import { loadSchedule } from "@/lib/scheduleData";
import { share } from "@/lib/share";

const tabs = {
  whitehouse: {
    title: "White House News Today: Executive Orders and Actions",
    description:
      "Every presidential action and executive order the White House publishes, newest first, with a short summary and a link to the release.",
  },
  truth: {
    title: "What Did Trump Post Today? Truth Social by Impact",
    description:
      "Every Trump Truth Social post, rated by its real-world impact, with one sentence on why it matters. Filter by impact and topic.",
  },
  schedule: {
    title: "Trump's Schedule Today: Events, Times and Location",
    description:
      "President Trump's public schedule today with times in ET, where he is right now, what is coming up and the past six days.",
  },
} as const;

type TabKey = keyof typeof tabs;

// The tab's data is read on the server, so the page ships real content in its HTML. A failed read is an error page, not
// an empty one.
type ScheduleRow = { title: string; time: string; locationStr?: string };

export async function generateMetadata({ params }: { params: Promise<{ tab: string }> }): Promise<Metadata> {
  const key = (await params).tab as TabKey;
  const tab = tabs[key];
  if (!tab) return {};
  const url = `https://www.kadoa.com/potus/${key}`;
  // No date stamp in the title. It was meant to signal freshness, but the SERP
  // shows whatever Google last crawled, so on every day except the crawl day it
  // advertised a stale date next to competitors showing today's. /potus/schedule
  // ranks position ~6.5 for "trump schedule today" and converts at 1.6%, while
  // this site's own pages at the same position convert at 5-6%. The word "today"
  // carries the query match and never goes stale.
  const { title } = tab;
  return {
    title,
    description: tab.description,
    alternates: { canonical: url },
    ...share({ url, title, description: tab.description, image: key }),
  };
}

export default async function TabPage({
  params,
  searchParams,
}: {
  params: Promise<{ tab: string }>;
  searchParams: Promise<{ post?: string; impact?: string }>;
}) {
  const key = (await params).tab as TabKey;
  const tab = tabs[key];

  if (!tab) {
    notFound();
  }

  let content: ReactElement;
  let updated: string | undefined;
  let schedule: { clock: string; events: ScheduleRow[] } | null = null;
  if (key === "schedule") {
    const { clock, events, steps, updated: collected } = await loadSchedule();
    schedule = { clock, events };
    updated = collected ?? undefined;
    content = <Schedule initial={{ clock, events, steps }} />;
  } else if (key === "whitehouse") {
    updated = await newsUpdated();
    content = <Feed initial={await loadNews()} />;
  } else {
    // /truth?post=<id> pins that post above the feed (dashboard "View post" links land here), in the HTML; the canonical
    // stays /potus/truth, so these URLs never compete with the tab.
    const { post, impact: asked } = await searchParams;
    // /truth?impact=high opens the feed with that filter set.
    const impact = ["high", "medium", "low"].includes(asked ?? "") ? asked : undefined;
    const [first, linked] = await Promise.all([loadTruth(impact ? { signal: impact } : {}), post ? loadTruth({ id: post, limit: 1 }) : null]);
    updated = first.data[0]?.timestamp;
    content = <TruthSocial initial={{ ...first, pinned: linked?.data[0] }} postId={post} impact={impact} />;
  }

  // Dataset schema (matches the sibling trackers, which earned "Datasets" rich
  // results). This is an open dataset we present, not NewsArticle, which would
  // wrongly claim authorship of the external sources we aggregate.
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: tab.title,
    description: tab.description,
    url: `https://www.kadoa.com/potus/${key}`,
    isAccessibleForFree: true,
    ...(updated ? { dateModified: new Date(updated).toISOString() } : {}),
    creator: { "@type": "Organization", name: "Kadoa", url: "https://www.kadoa.com" },
  };

  // For the schedule, also an ItemList of today's and the announced events, so search engines can read the agenda. Only
  // events with a time and a place, at most 20; times carry Washington's UTC offset.
  const agenda = (schedule?.events ?? [])
    .filter((e) => e.time.slice(0, 10) >= schedule!.clock.slice(0, 10) && eventTimeLabel(e.time) && e.locationStr)
    .slice(0, 20);
  const scheduleLd = agenda.length > 0 && {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "President Trump's public schedule",
    itemListElement: agenda.map((e, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: {
        "@type": "Event",
        name: cleanEventTitle(e.title),
        startDate: easternIso(e.time),
        eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
        location: { "@type": "Place", name: e.locationStr },
      },
    })),
  };

  // Single full-width column. The alert CTA lives in the header (AlertModal),
  // not in the content flow, so there is no side-rail and nothing to reflow
  // while data loads.
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      {scheduleLd && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(scheduleLd) }} />
      )}
      {content}
    </>
  );
}

export async function generateStaticParams() {
  return Object.keys(tabs).map((tab) => ({
    tab,
  }));
}

// Force dynamic rendering for all routes to avoid SSR issues with client components
export const dynamic = "force-dynamic";
