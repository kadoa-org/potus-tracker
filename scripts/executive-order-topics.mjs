// The policy area of every executive order since 1997, and which earlier orders it revokes or amends, for the
// executive orders insight. Run after `npm run data:executive-orders` and `node scripts/executive-order-texts.mjs`:
//   TYPESAFE_API_KEY=... node scripts/executive-order-topics.mjs            classify orders not classified yet
//   TYPESAFE_API_KEY=... node scripts/executive-order-topics.mjs --sample=50   print a stable sample, write nothing
//   TYPESAFE_API_KEY=... node scripts/executive-order-topics.mjs --all         ask again about every order
// Both steps run as `npm run data:executive-order-topics` (the key in the environment). Writes src/data/executive-orders-topics.json, keyed by order number. Answers are kept, so a refresh only asks about
// new orders and a rerun gives the same topics; delete an entry to ask again.
//
// Topic: one TypeSafe Jev choice per order, from its title and the opening of its text (the title alone is often
// "Amending Executive Order 13xxx"). Revokes and amends: the Federal Register's own disposition notes, not a model.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

export const TOPICS = {
  trade: 'Tariffs, trade agreements, import and export rules, and trade remedies.',
  immigration: 'Immigration, the border, visas, refugees, asylum and citizenship.',
  energy_environment: 'Energy production, mining and critical minerals, climate, pollution, public lands, water and wildlife.',
  economy: 'The economy, business and finance, taxes, labor and jobs, housing, transport, infrastructure and manufacturing.',
  science_technology: 'Science, technology, artificial intelligence, space, telecommunications and digital assets.',
  health: 'Health care, drug prices, public health, pandemics and food safety.',
  education_society: 'Education, families, veterans, social programs, charities and faith-based programs, culture, the arts, national symbols and place names, and sport.',
  civil_rights: 'Civil rights and discrimination of any kind (including by race, sex, gender identity or religion), diversity and equity programs, voting and elections, and free speech. An order about who may take part in something, such as women\'s sport, belongs here.',
  justice: 'Crime, policing, prisons, courts, drugs and law enforcement.',
  national_security: 'The military, defense, intelligence, cybersecurity, terrorism, emergency management and homeland security.',
  foreign_affairs: 'Sanctions on foreign countries, people or groups, foreign aid, diplomacy and international organizations.',
  government: 'How the federal government is run, when the order sets new policy: agencies and their structure, federal employees, hiring and firing, the regulatory process, contracting, spending, records and ethics.',
  routine: 'Routine administration with no new policy: closing federal offices for a day, annual pay tables, orders of succession within a department, renewing or extending advisory committees, and similar housekeeping.',
};

const QUESTION = {
  topic: {
    type: 'choice',
    instructions:
      'Which policy area is the US executive order in `order` mainly about? Judge by what the order does and its stated purpose, not by the agencies it names. An order that changes how an earlier order works is about the earlier order\'s subject.',
    criteria: TOPICS,
  },
};
const MODEL = 'jev-1.14.0'; // pinned, so a rerun gives comparable answers

const root = resolve(import.meta.dirname, '..');
const OUT = join(root, 'src/data/executive-orders-topics.json');
// Orders whose text is cached; scripts/executive-order-texts.mjs fetches the rest.
const list = JSON.parse(readFileSync(join(root, 'src/data/executive-orders-list.json'), 'utf8')).filter((o) =>
  existsSync(join(root, '.cache/executive-orders', `${o.n}.json`)),
);
const cached = (n) => JSON.parse(readFileSync(join(root, '.cache/executive-orders', `${n}.json`), 'utf8'));
const all = process.argv.includes('--all'); // ask again about every order, after changing the criteria
const sample = Number(process.argv.find((a) => a.startsWith('--sample='))?.split('=')[1] ?? 0);

// The order from its own heading on: the Register's copy opens with page furniture.
function body(text) {
  const start = text.search(/Executive Order \d{5} of /);
  return (start >= 0 ? text.slice(start) : text).replace(/\s+/g, ' ').replace(/\[\[Page \d+\]\]/g, '').trim();
}
const clip = (s, n) => (s.length > n ? `${s.slice(0, n)}…` : s).toWellFormed();

// Earlier orders this one revokes or amends, by number, from lines like "Revokes: EO 13985, January 20, 2021; ...".
function disposition(notes) {
  const out = { revokes: [], amends: [] };
  // The notes use Windows line endings.
  for (const line of (notes ?? '').split(/\r?\n/)) {
    const [, verb, rest] = line.match(/^\s*([A-Za-z ]+?):\s*(.*)$/) ?? [];
    if (!verb) continue;
    const key = /^(Revokes|Rescinds|Partially revokes|Terminates)$/.test(verb) ? 'revokes' : /^(Amends|Supersedes|Partially supersedes)$/.test(verb) ? 'amends' : null;
    if (key) out[key].push(...[...rest.matchAll(/EO (\d{4,5})/g)].map((m) => Number(m[1])));
  }
  return out;
}

// The System One endpoint reports tokens, not dollars; the run's total input goes to the log.
let tokens = 0;
async function ask(state) {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch('https://api.typesafe.ai/v1/systemone', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.TYPESAFE_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ state, model: MODEL, questions: QUESTION }),
    }).catch(() => null);
    if (res?.ok) {
      const json = await res.json();
      tokens += json.usage?.input_tokens ?? 0;
      return json.answers.topic;
    }
    if (res && res.status !== 429 && res.status < 500) throw new Error(`TypeSafe ${res.status}: ${(await res.text()).slice(0, 300)}`);
    if (attempt >= 8) throw new Error(`TypeSafe ${res?.status ?? 'network error'}`);
    await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
  }
}

if (!process.env.TYPESAFE_API_KEY) throw new Error('TYPESAFE_API_KEY is required');
const topics = existsSync(OUT) && !sample && !all ? JSON.parse(readFileSync(OUT, 'utf8')) : {};
// A stable sample: every k-th order, so reruns of --sample see the same orders.
let todo = sample ? list.filter((_, i) => i % Math.floor(list.length / sample) === 0).slice(0, sample) : list.filter((o) => !topics[o.n]);
console.log({ orders: list.length, todo: todo.length, model: MODEL });

let done = 0;
await Promise.all(
  Array.from({ length: 8 }, async () => {
    while (todo.length) {
      const o = todo.shift();
      const c = cached(o.n);
      const a = await ask({ order: { title: o.t, signed: o.d, text: clip(body(c.text), 6000) } });
      topics[o.n] = { topic: a.choice, p: Math.round(a.confidence * 100) / 100, ...disposition(c.notes) };
      if (sample) console.log(`${o.n}\t${a.choice}\t${a.confidence.toFixed(2)}\t${o.t.slice(0, 90)}`);
      if (++done % 100 === 0) console.log(done);
    }
  }),
);
if (!sample) {
  const sorted = Object.fromEntries(Object.entries(topics).sort(([a], [b]) => Number(b) - Number(a)));
  writeFileSync(OUT, `${JSON.stringify(sorted)}\n`);
}
console.log({ classified: done, inputTokens: tokens });
