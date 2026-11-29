// Link previews for the tracker's own pages (home, the three tabs, the insights index), in the shared layout of
// og-insight.mjs. Vercel builds have no Chrome, so run `npm run og:pages` locally and commit public/og/*.png.
// Each card is a snapshot: the key line names the period it counts, so a card shared weeks later still reads true.
import { join, resolve } from 'node:path';
import { renderOgImages } from './og-insight.mjs';
import { CATEGORIES, nightsByCategory } from '../src/lib/travel.js';
import { loadTravel } from '../src/lib/travelData.js';
import trades from '../src/data/trump-trades.json' with { type: 'json' };

const API = 'https://www.kadoa.com/potus/api';
const DAYS = 30;
const out = (name) => join(resolve(import.meta.dirname, '..'), 'public/og', `${name}.png`);
const fmt = (n) => n.toLocaleString('en-US');
const day = (d) => d.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
// The feed's category names, cut to fit the card's label column.
const SHORT = { 'Nominations & Appointments': 'Nominations', 'Presidential Memoranda': 'Memoranda' };
const BLUE = '#1d70b8', ORANGE = '#e2560f';

const now = new Date();
const since = new Date(now.getTime() - DAYS * 864e5).toISOString();
const period = `${new Date(since).toLocaleDateString('en-US', { day: 'numeric', month: 'short', timeZone: 'UTC' })} to ${day(now)}`;

// Feed items newer than `from`, newest first, paging until the feed passes it.
async function feedSince(type, from) {
  const items = [];
  for (let page = 1; ; page++) {
    const r = await fetch(`${API}/feed?page=${page}&limit=100&type=${type}`);
    if (!r.ok) throw new Error(`feed ${type} page ${page}: ${r.status}`);
    const { data, totalPages } = await r.json();
    items.push(...data.filter((d) => d.timestamp >= from));
    if (!data.length || data.at(-1).timestamp < from || page >= totalPages) return items;
  }
}
const countBy = (items, key) => items.reduce((m, i) => m.set(i[key], (m.get(i[key]) ?? 0) + 1), new Map());

const posts = await feedSince('truth_social', since);
const bySignal = countBy(posts, 'signal');
// The White House feed is sparser than the posts, so it counts a longer window.
const NEWS_DAYS = 90;
const news = await feedSince('news', new Date(now.getTime() - NEWS_DAYS * 864e5).toISOString());
const byCategory = [...countBy(news, 'category')].sort((a, b) => b[1] - a[1]);
const travel = await loadTravel(now, { days: DAYS });
const nights = nightsByCategory(travel);

const images = [
  {
    out: out('schedule'),
    title: "Trump's public schedule today",
    key: `Where he spent the nights, ${period}.`,
    rows: CATEGORIES.filter((c) => nights[c.key]).map((c) => ({ label: c.label, value: nights[c.key], text: `${nights[c.key]} night${nights[c.key] === 1 ? '' : 's'}` }))
      .sort((a, b) => b.value - a.value)
      .map((r, i) => ({ ...r, strong: i === 0 })),
  },
  {
    out: out('truth'),
    title: "Trump's Truth Social posts, ranked by impact",
    key: `${fmt(posts.length)} posts, ${period}.`,
    rows: [
      { label: 'High impact', value: bySignal.get('high') ?? 0, text: fmt(bySignal.get('high') ?? 0), colour: ORANGE, strong: true },
      { label: 'Medium impact', value: bySignal.get('medium') ?? 0, text: fmt(bySignal.get('medium') ?? 0) },
      { label: 'Low impact', value: bySignal.get('low') ?? 0, text: fmt(bySignal.get('low') ?? 0) },
    ],
  },
  {
    out: out('whitehouse'),
    title: 'White House presidential actions',
    key: `${fmt(news.length)} releases in the past ${NEWS_DAYS} days, to ${day(now)}.`,
    rows: byCategory.slice(0, 5).map(([label, n], i) => ({ label: SHORT[label] ?? label, value: n, text: fmt(n), strong: i === 0 })),
  },
  {
    out: out('home'),
    title: "Trump's schedule, posts and White House actions",
    key: period,
    figures: [
      { value: fmt(posts.length), label: 'Truth Social posts', colour: BLUE },
      { value: fmt(DAYS - nights.washington), label: 'Nights away from Washington', colour: ORANGE },
      { value: fmt(news.filter((n) => n.timestamp >= since).length), label: 'White House releases' },
    ],
  },
  {
    out: out('insights'),
    title: 'Analysis of Trump\'s schedule, trades and posts',
    key: 'Disclosed trades, January 2025 to August 2026.',
    figures: [
      { value: fmt(trades.totals.trump), label: "Trades by Trump's accounts", colour: BLUE },
      { value: fmt(trades.totals.congress), label: 'Trades by all of Congress' },
    ],
  },
];

renderOgImages({ name: 'POTUS Tracker', url: 'kadoa.com/potus' }, images);
