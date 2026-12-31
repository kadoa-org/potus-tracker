import type { Metadata } from "next";
import Link from "next/link";
import { govDate } from "@/lib/feed";
import { INSIGHTS } from "@/lib/insights";
import { share } from "@/lib/share";

const URL = "https://www.kadoa.com/potus/insights";
const TITLE = "Insights | POTUS Tracker";
const DESCRIPTION = "Analysis built on President Trump's public schedule, posts and financial disclosures.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: URL },
  ...share({ url: URL, title: TITLE, description: DESCRIPTION, image: "insights" }),
};

// The index of insight pages, newest first, as on the other Kadoa dataset sites.
export default function InsightsPage() {
  return (
    <main>
      <div className="title-block">
        <h1 className="dk-h1">Insights</h1>
        <p className="lede">Presidents in office: jobs, executive orders, travel and trades.</p>
      </div>
      <ul className="insight-list">
        {INSIGHTS.map((i) => (
          <li key={i.slug}>
            <h2 className="insight-list__title">
              <Link href={`/insights/${i.slug}`}>{i.title}</Link>
            </h2>
            <p className="insight-list__summary">{i.summary}</p>
            <p className="insight-list__date">{govDate(i.published)}</p>
          </li>
        ))}
      </ul>
    </main>
  );
}
