// One entry per insight page (/insights/<slug>), as on the Congress Trading Monitor: the index lists them as cards and
// each page sets its own title and description so a link shares well.
export const INSIGHTS = [
  {
    slug: "executive-orders",
    // 70 characters at most, so it fits two lines on a phone; the ranking is in the lede.
    title: "Executive orders per year in office, by US president",
    summary: "Trump's second term so far averages 160 orders a year, the highest rate since Franklin Roosevelt. His first term ranks 16th.",
    seoTitle: "How Many Executive Orders Has Trump Signed? Second Term vs Past Presidents",
    seoDescription: "Trump signed 293 executive orders in the first 22 months of his second term, more than any president in a full four-year term since 1997, by Federal Register data. 229 came in his first year back.",
    // The banner under the navigation on every other page, until the date given.
    announce: { text: "160 executive orders a year so far, the highest rate since Franklin Roosevelt", until: "2027-01-31" },
  },
  {
    slug: "trump-trades",
    title: "Trump's accounts made more trades than all of Congress combined",
    summary: "31,877 disclosed trades since January 2025, against 20,973 by all of Congress, spread across hundreds of stocks.",
    seoTitle: "Trump's Stock Trades vs Congress",
    seoDescription: "Trump's investment accounts made 31,877 disclosed trades from January 2025 to August 2026, more than all 175 trading members of Congress combined. Most were stocks in big companies.",
  },
  {
    slug: "travel-map",
    title: "Where Trump traveled and slept",
    summary: "Every flight of the past year on a globe you can rotate, and where he spent each night.",
    // The old /travel page's title and description, which it ranked with.
    seoTitle: "Trump Travel Map: Every Flight and Night in the Past Year",
    seoDescription: "Where President Trump traveled and slept over the past year: every flight on a globe you can rotate, and a calendar of each night, from his public schedule.",
  },
];
export const insightBySlug = (slug) => INSIGHTS.find((i) => i.slug === slug);
