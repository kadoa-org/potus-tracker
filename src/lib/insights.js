// One entry per insight page (/insights/<slug>), as on the Congress Trading Monitor: the index lists them as cards and
// each page sets its own title and description so a link shares well. `published` and `updated` date the page itself;
// `format` is "research" or "chart", for the insights feed at /potus/insights.json.
export const INSIGHTS = [
  {
    slug: "job-growth-by-president",
    format: "research",
    published: "2026-12-23",
    title: "US job growth under each president since 1945",
    summary: "The change in jobs by month in office for every president from Truman to Trump, through November 2026.",
    seoTitle: "US Job Growth by President, 1945 to 2026",
    seoDescription: "How much the number of US jobs changed under each president since 1945, month by month in office, with data through November 2026.",
  },
  {
    slug: "presidents-golf",
    format: "chart",
    published: "2026-12-23",
    title: "Days of golf by US presidents since 2009",
    summary: "Obama, Trump and Biden compared at the same day in office, and a calendar of Trump's golf days since January 2025.",
    seoTitle: "How Often Has Trump Golfed as President?",
    seoDescription: "Trump had 167 days of golf in the first 701 days of his second term. Compare Obama, Biden and his first term at the same day in office.",
  },
  {
    slug: "executive-orders",
    format: "research",
    published: "2026-12-03",
    updated: "2026-12-10",
    // 70 characters at most, so it fits two lines on a phone; the ranking is in the lede.
    title: "Executive orders signed by US presidents",
    summary: "After 669 days, Trump's second term has signed 293 executive orders. Only Franklin Roosevelt and Harry Truman had signed more by then.",
    seoTitle: "How Many Executive Orders Has Trump Signed?",
    seoDescription: "Trump signed 293 executive orders in the first 669 days of his second term. Only Franklin Roosevelt and Harry Truman signed more in that time.",
    // The banner under the navigation on every other page, until the date given.
    announce: { text: "293 executive orders in 669 days, behind only Roosevelt and Truman", until: "2027-01-31" },
  },
  {
    slug: "trump-trades",
    format: "research",
    published: "2026-10-23",
    // The same analysis is on the congress site, which links to it most and earns its backlinks, so that copy ranks.
    canonical: "https://www.kadoa.com/congress/insights/trump-trades",
    title: "Trump's accounts made more trades than all of Congress combined",
    summary: "31,877 disclosed trades since January 2025, against 21,640 by all of Congress, spread across hundreds of stocks.",
    seoTitle: "Trump's Stock Trades vs Congress",
    seoDescription: "Trump's accounts made 31,877 disclosed trades from January 2025 to August 2026, more than all of Congress combined.",
  },
  {
    slug: "travel-map",
    format: "chart",
    published: "2026-10-03",
    updated: "2026-12-22",
    title: "Where Trump traveled and slept",
    summary: "Every flight of the past year on a globe you can rotate, and where he spent each night.",
    // The old /travel page's title and description, which it ranked with.
    seoTitle: "Trump Travel Map: Flights and Nights in the Past Year",
    seoDescription: "Where President Trump traveled and slept over the past year: each trip on a globe and a calendar of nights, from his public schedule.",
  },
];
export const insightBySlug = (slug) => INSIGHTS.find((i) => i.slug === slug);

const SITE = "https://www.kadoa.com/potus";
const KADOA = { "@type": "Organization", name: "Kadoa", url: "https://www.kadoa.com", logo: "https://www.kadoa.com/images/kadoa-icon.svg" };
export const insightUrl = (i) => `${SITE}/insights/${i.slug}`;
export const insightImage = (i) => `${SITE}/og/${i.slug}.png`;

export function articleLd(i) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: i.title,
    description: i.seoDescription,
    image: insightImage(i),
    datePublished: i.published,
    ...(i.updated ? { dateModified: i.updated } : {}),
    author: KADOA,
    publisher: KADOA,
    mainEntityOfPage: i.canonical ?? insightUrl(i),
    isPartOf: { "@type": "WebSite", name: "POTUS Tracker", url: SITE },
  };
}

/** The manifest at /potus/insights.json, in the shape every dataset site shares; kadoa.com/insights reads it. */
export function insightsManifest() {
  return {
    version: 1,
    site: { key: "potus", name: "POTUS Tracker", url: SITE },
    // An article whose canonical copy is on another site is listed by that site.
    items: INSIGHTS.filter((i) => !i.canonical)
      .map((i) => ({ slug: i.slug, url: insightUrl(i), title: i.title, description: i.summary, image: insightImage(i), format: i.format, published: i.published, ...(i.updated ? { updated: i.updated } : {}) }))
      .sort((a, b) => b.published.localeCompare(a.published)),
  };
}
