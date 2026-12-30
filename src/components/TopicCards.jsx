import Link from "next/link";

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

/** Three across: a linked title and one or two sentences. */
export function TopicCards({ items }) {
  return (
    <ul className="topic-cards">
      {items.map((item) => (
        <li key={item.href} className="topic-card">
          <h3 className="topic-card__title"><Link href={item.href}>{item.title}</Link></h3>
          <p className="topic-card__desc">{item.desc}</p>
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
