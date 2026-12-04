// The full text and the Federal Register's disposition notes of every order in src/data/executive-orders-list.json,
// cached in .cache/executive-orders/ (one JSON file per order, never committed) for the topic classifier. Only orders
// not cached yet are fetched, so a refresh costs a few requests.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const cache = join(root, '.cache/executive-orders');
mkdirSync(cache, { recursive: true });
const list = JSON.parse(readFileSync(join(root, 'src/data/executive-orders-list.json'), 'utf8'));
const missing = list.filter((o) => !existsSync(join(cache, `${o.n}.json`)));
console.log({ orders: list.length, missing: missing.length });

async function get(url, as = 'json') {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url).catch((e) => ({ ok: false, status: e.message }));
    if (res.ok) return as === 'json' ? res.json() : res.text();
    // The Register answers 429 under a few parallel requests; wait it out rather than fail the run.
    if (attempt >= 10) throw new Error(`${url}: ${res.status}`);
    await new Promise((r) => setTimeout(r, 5000 * (attempt + 1)));
  }
}

// The Register's plain-text copy wraps the order in <html><body><pre>; strip the tags and its entities.
const plain = (s) =>
  s
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#(\d+);/g, (_, c) => String.fromCharCode(Number(c)))
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

// Notes and text links for every order in two bulk requests, so the rate-limited part is only the texts.
const meta = new Map();
for (let page = 1; ; page++) {
  const params = new URLSearchParams([
    ['conditions[presidential_document_type][]', 'executive_order'],
    ['conditions[type][]', 'PRESDOCU'],
    ['conditions[signing_date][gte]', list.at(-1).d],
    ['fields[]', 'document_number'],
    ['fields[]', 'executive_order_notes'],
    ['fields[]', 'raw_text_url'],
    ['per_page', '1000'],
    ['page', String(page)],
  ]);
  const json = await get(`https://www.federalregister.gov/api/v1/documents.json?${params}`);
  for (const d of json.results ?? []) meta.set(d.document_number, d);
  if (page >= (json.total_pages ?? 1)) break;
}

let done = 0;
const workers = Array.from({ length: 2 }, async () => {
  while (missing.length) {
    const o = missing.shift();
    const doc = meta.get(o.doc);
    if (!doc?.raw_text_url) throw new Error(`no text link for EO ${o.n} (${o.doc})`);
    const text = plain(await get(doc.raw_text_url, 'text'));
    writeFileSync(join(cache, `${o.n}.json`), JSON.stringify({ n: o.n, notes: doc.executive_order_notes ?? null, text }));
    if (++done % 50 === 0) console.log(done);
  }
});
await Promise.all(workers);
console.log({ fetched: done });
