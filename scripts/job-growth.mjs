// Data for the job growth insight: total nonfarm jobs (BLS, seasonally adjusted, thousands) for every president who took
// office since the series began in 1939, from FRED. Run `npm run data:job-growth` after a jobs report.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

// The month each president took office and the month they left it (the next one's first month).
const TERMS = [
  ['truman', 'Harry Truman', 'Truman', 'D', '1945-04', '1953-01'],
  ['eisenhower', 'Dwight Eisenhower', 'Eisenhower', 'R', '1953-01', '1961-01'],
  ['kennedy', 'John F. Kennedy', 'Kennedy', 'D', '1961-01', '1963-11'],
  ['johnson', 'Lyndon Johnson', 'Johnson', 'D', '1963-11', '1969-01'],
  ['nixon', 'Richard Nixon', 'Nixon', 'R', '1969-01', '1974-08'],
  ['ford', 'Gerald Ford', 'Ford', 'R', '1974-08', '1977-01'],
  ['carter', 'Jimmy Carter', 'Carter', 'D', '1977-01', '1981-01'],
  ['reagan', 'Ronald Reagan', 'Reagan', 'R', '1981-01', '1989-01'],
  ['bush41', 'George H. W. Bush', 'G. H. W. Bush', 'R', '1989-01', '1993-01'],
  ['clinton', 'Bill Clinton', 'Clinton', 'D', '1993-01', '2001-01'],
  ['bush43', 'George W. Bush', 'G. W. Bush', 'R', '2001-01', '2009-01'],
  ['obama', 'Barack Obama', 'Obama', 'D', '2009-01', '2017-01'],
  ['trump1', 'Donald Trump, first term', 'Trump, 1st term', 'R', '2017-01', '2021-01'],
  ['biden', 'Joe Biden', 'Biden', 'D', '2021-01', '2025-01'],
  ['trump2', 'Donald Trump, second term', 'Trump, 2nd term', 'R', '2025-01', null],
];

const series = async (id) => {
  const res = await fetch(`https://fred.stlouisfed.org/graph/fredgraph.csv?id=${id}`);
  if (!res.ok) throw new Error(`FRED ${id}: HTTP ${res.status}`);
  const rows = (await res.text()).trim().split('\n').slice(1).map((l) => l.split(',')).filter(([, v]) => v && v !== '.');
  return new Map(rows.map(([date, v]) => [date.slice(0, 7), Number(v)]));
};
const addMonths = (month, n) => { const [y, m] = month.split('-').map(Number), t = y * 12 + m - 1 + n; return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`; };

const jobs = await series('PAYEMS');
const latest = [...jobs.keys()].at(-1);
const presidents = TERMS.map(([id, name, short, party, start, to]) => {
  const end = to ?? latest, levels = [];
  for (let i = 0, m = start; m <= end; m = addMonths(start, ++i)) {
    if (!jobs.has(m)) throw new Error(`No jobs figure for ${m}`);
    levels.push(jobs.get(m));
  }
  return { id, name, short, party, start, to, jobs: levels };
});
writeFileSync(join(import.meta.dirname, '..', 'src/data/job-growth.json'), `${JSON.stringify({ latest, presidents }, null, 1).replace(/\[[\d,\s]*\]/g, (a) => a.replace(/\s+/g, ''))}\n`);
console.log(`Jobs to ${latest}: ${presidents.map((p) => `${p.id} ${p.jobs.length - 1}`).join(', ')}`);
