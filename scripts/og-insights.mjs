// Link previews for the insight pages, built from the same data the pages use, with the shared layout in og-insight.mjs.
// Vercel builds have no Chrome, so run `npm run og` locally and commit public/og/<slug>.png. The travel numbers change
// daily: each run is a snapshot of the past year as the schedule stood when it ran.
import { join, resolve } from 'node:path';
import { renderOgImages } from './og-insight.mjs';
import { INSIGHTS } from '../src/lib/insights.js';
import { nightsByCategory } from '../src/lib/travel.js';
import { loadTravel } from '../src/lib/travelData.js';
import trades from '../src/data/trump-trades.json' with { type: 'json' };
import orders from '../src/data/executive-orders.json' with { type: 'json' };
import pace from '../src/data/executive-orders-pace.json' with { type: 'json' };
import golf from '../src/data/presidents-golf.json' with { type: 'json' };
import { countAt, countText, termName } from '../src/lib/presidentsGolf.js';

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

// ExecutiveOrderCharts.jsx colour for the current term.
const NOW = '#D55E00';
// The page's lead chart: executive orders signed by day in office. The card ranks every presidency since 1933 at the
// current term's day, the current term in the page's vermilion.
const nowTerm = orders.terms.at(-1);
const nowDay = Math.round((Date.parse(orders.latest) - Date.parse(nowTerm.start)) / 86_400_000);
const byDay = [...pace.presidencies.map((p) => ({ name: p.name, n: p.days.filter((d) => d <= nowDay).length })), { name: 'Trump, second term', n: nowTerm.days.length, now: true }]
  .sort((a, b) => b.n - a.n);
images.push({
  out: out('executive-orders'), title: title('executive-orders'), source: 'American Presidency Project, Federal Register',
  key: `Executive orders signed in the first ${nowDay} days in office.`,
  rows: byDay.slice(0, 8).map((p) => ({ label: p.name, value: p.n, text: fmt(p.n), strong: p.now, colour: p.now ? NOW : undefined })),
});

// The golf page's lead chart at the current term's day.
images.push({
  out: out('presidents-golf'), title: title('presidents-golf'), source: 'Factba.se, White House digests, CBS News',
  key: `Golf days in the first ${golf.day} days of each term.`,
  rows: golf.terms.map((g) => ({ g, c: countAt(g, golf.day) })).sort((a, b) => b.c.n - a.c.n)
    .map(({ g, c }) => ({ label: termName(g), value: c.n, text: countText(c), strong: g.id === 'trump2', colour: g.id === 'trump2' ? NOW : undefined })),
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
