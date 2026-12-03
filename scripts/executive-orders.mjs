// Executive orders per presidential term, from the Federal Register API, for the executive orders insight. Run by hand
// (`npm run data:executive-orders`) and commit src/data/executive-orders.json; the page is static between runs.
//
// Each order counts once, by its executive order number: the Register sometimes republishes an order as a correction
// (EO 14388 appears twice). Documents without a number are corrections or notices, not orders. The API's records start
// in 1994, so Clinton's first term is incomplete and the comparison starts with his second.
import { writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const TERMS = [
  { name: 'Clinton, 2nd term', start: '1997-01-20', end: '2001-01-20' },
  { name: 'Bush, 1st term', start: '2001-01-20', end: '2005-01-20' },
  { name: 'Bush, 2nd term', start: '2005-01-20', end: '2009-01-20' },
  { name: 'Obama, 1st term', start: '2009-01-20', end: '2013-01-20' },
  { name: 'Obama, 2nd term', start: '2013-01-20', end: '2017-01-20' },
  { name: 'Trump, 1st term', start: '2017-01-20', end: '2021-01-20' },
  { name: 'Biden', start: '2021-01-20', end: '2025-01-20' },
  { name: 'Trump, 2nd term', start: '2025-01-20', end: '2029-01-20' },
];

const docs = [];
for (let page = 1; ; page++) {
  const params = new URLSearchParams([
    ['conditions[presidential_document_type][]', 'executive_order'],
    ['conditions[type][]', 'PRESDOCU'],
    ['fields[]', 'executive_order_number'],
    ['fields[]', 'signing_date'],
    ['fields[]', 'title'],
    ['fields[]', 'document_number'],
    ['per_page', '1000'],
    ['page', String(page)],
    ['order', 'oldest'],
  ]);
  const res = await fetch(`https://www.federalregister.gov/api/v1/documents.json?${params}`);
  if (!res.ok) throw new Error(`Federal Register ${res.status}`);
  const json = await res.json();
  docs.push(...(json.results ?? []));
  if (page >= (json.total_pages ?? 1)) break;
}

// Keyed by order number, so a republished correction replaces the earlier copy rather than counting twice.
const byNumber = new Map();
for (const d of docs) if (d.executive_order_number && d.signing_date) byNumber.set(d.executive_order_number, d);
const dates = [...byNumber.values()].map((d) => d.signing_date).sort();
const day = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);

const terms = TERMS.map((t) => ({
  ...t,
  // days in office (0 = inauguration day) on which each order was signed
  days: dates.filter((d) => d >= t.start && d < t.end).map((d) => day(t.start, d)),
}));
const current = TERMS.at(-1);
const months = {};
for (const d of dates.filter((d) => d >= current.start)) months[d.slice(0, 7)] = (months[d.slice(0, 7)] ?? 0) + 1;

const out = {
  fetched: new Date().toISOString().slice(0, 10),
  latest: dates.at(-1),
  terms,
  months: Object.entries(months).map(([month, count]) => ({ month, count })),
};
const dataDir = join(resolve(import.meta.dirname, '..'), 'src/data');
writeFileSync(join(dataDir, 'executive-orders.json'), `${JSON.stringify(out)}\n`);
// Every order since the first term counted above, for the explorer: number, signing date, title and the Register's
// document number (its page is federalregister.gov/d/<doc>). Short keys keep the page light.
const list = [...byNumber.values()]
  .filter((d) => d.signing_date >= TERMS[0].start)
  .sort((a, b) => Number(b.executive_order_number) - Number(a.executive_order_number))
  .map((d) => ({ n: Number(d.executive_order_number), d: d.signing_date, t: d.title.trim(), doc: d.document_number }));
writeFileSync(join(dataDir, 'executive-orders-list.json'), `${JSON.stringify(list)}\n`);
console.log({ listed: list.length });
console.log({ documents: docs.length, orders: dates.length, latest: out.latest });
for (const t of terms) console.log(t.name.padEnd(18), t.days.length);
