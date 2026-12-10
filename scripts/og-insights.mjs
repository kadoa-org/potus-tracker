// Link previews for the insight pages, built from the same data the pages use, with the shared layout in og-insight.mjs.
// Vercel builds have no Chrome, so run `npm run og` locally and commit public/og/<slug>.png. The travel numbers change
// daily: each run is a snapshot of the past year as the schedule stood when it ran.
import { join, resolve } from 'node:path';
import { renderOgImages } from './og-insight.mjs';
import { INSIGHTS } from '../src/lib/insights.js';
import { nightsByCategory } from '../src/lib/travel.js';
import { loadTravel } from '../src/lib/travelData.js';
import trades from '../src/data/trump-trades.json' with { type: 'json' };
import history from '../src/data/executive-orders-presidents.json' with { type: 'json' };

const out = (slug) => join(resolve(import.meta.dirname, '..'), 'public/og', `${slug}.png`);
const title = (slug) => INSIGHTS.find((i) => i.slug === slug).title;
const fmt = (n) => n.toLocaleString('en-US');
// The pages' own colours: C in TradeCharts.jsx, RECENT_BLUE in TravelGlobe.jsx and COLORS in travelColors.js.
const TRUMP = '#0072B2', CONGRESS = '#505a5f', FLIGHT = '#1d70b8', MARALAGO = '#e2560f';
const images = [];

const t = trades.totals;
images.push({
  out: out('trump-trades'), title: title('trump-trades'), source: 'OGE, House and Senate disclosures, Truth Social',
  key: "Disclosed trades, January 2025 to August 2026.",
  figures: [
    { value: fmt(t.trump), label: `Trump's ${t.accounts} accounts`, colour: TRUMP },
    { value: fmt(t.congress), label: `${t.members} members of Congress`, colour: CONGRESS },
  ],
});

// ExecutiveOrderCharts.jsx colours: second term vermilion, first term blue.
const NOW = '#D55E00';
// The page's lead chart: executive orders per year in office, the top eight presidencies, the current term in the
// page's vermilion. Rates from the American Presidency Project, as on the page.
const rate = (p) => p.orders / p.years;
const ordinal = (n) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' })[n % 10] ?? 'th'}`;
const ranked = history.presidents.filter((p) => p.years).sort((a, b) => rate(b) - rate(a));
const label = (name) => name.replace(/^Donald J\. Trump - II$/, 'Trump, 2nd term').replace(/^William Howard Taft$/, 'William H. Taft');
images.push({
  out: out('executive-orders'), title: title('executive-orders'), source: 'American Presidency Project',
  key: `Trump's second term so far ranks ${ordinal(ranked.findIndex((p) => p.name === 'Donald J. Trump - II') + 1)} of ${ranked.length}.`,
  rows: ranked.slice(0, 8).map((p) => {
    const now = p.name === 'Donald J. Trump - II';
    return { label: label(p.name), value: rate(p), text: `${Math.round(rate(p))}${now ? ' so far' : ''}`, strong: now, colour: now ? NOW : undefined };
  }),
});

const travel = await loadTravel();
const nights = nightsByCategory(travel);
const owned = nights.maralago + nights.bedminster + nights.property;
images.push({
  out: out('travel-map'), title: title('travel-map'), source: 'Factbase public schedule',
  key: `The past year: ${fmt(Math.round(travel.totalKm / 1.609))} miles flown and ${travel.calendar.length} nights.`,
  figures: [
    { value: fmt(travel.flights.length), label: 'Flights', colour: FLIGHT },
    { value: fmt(nights.washington), label: 'Nights in Washington' },
    { value: fmt(owned), label: 'Nights at his properties', colour: MARALAGO },
  ],
});

renderOgImages({ name: 'POTUS Tracker', url: 'kadoa.com/potus' }, images);
