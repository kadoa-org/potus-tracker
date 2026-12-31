import Link from "next/link";
import { govDate } from "@/lib/feed";

/** A front page section. The heading links to the page with everything on the subject. */
export function TopicSection({ title, href, desc, className = "", children }) {
  return (
    <section className={`topic-section ${className}`.trim()}>
      <h2>{href ? <Link href={href}>{title}</Link> : title}</h2>
      {desc && <p className="topic-section__desc">{desc}</p>}
      {children}
    </section>
  );
}

/** Insights as a news list: a linked title, a summary and the date. */
export function InsightList({ insights }) {
  return (
    <ul className="insight-list">
      {insights.map((i) => (
        <li key={i.slug}>
          <h3 className="insight-list__title"><Link href={`/insights/${i.slug}`}>{i.title}</Link></h3>
          <p className="insight-list__summary">{i.summary}</p>
          <p className="insight-list__date">{govDate(i.published)}</p>
        </li>
      ))}
    </ul>
  );
}

/** The page's main figures in one row under the introduction. Every label says what its figure is, so the row needs no
 *  heading. */
export function SummaryFigures({ items }) {
  return (
    <dl className="summary">
      {items.map((item) => (
        <div key={item.label} className="summary__item">
          <dt>{item.label}</dt>
          <dd className="summary__value">{item.href ? <Link href={item.href}>{item.value}</Link> : item.value}</dd>
          <dd className="summary__detail">{item.detail}</dd>
        </div>
      ))}
    </dl>
  );
}
