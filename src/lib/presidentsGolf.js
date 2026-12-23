// Golf days by day in office. Each term in presidents-golf.json has either a list of days (Trump, Biden) or dated
// running totals from the press (Obama, for whom no list of days was available).
export const TERM_DAYS = 1461;
export const termName = (t) => `${t.name} ${t.years}`;
export const KIND = {
  played: { label: "Reported playing", colour: "#A84A00" },
  visit: { label: "Two hours or more at a golf club", colour: "#E8833A" },
  unclear: { label: "Marked as golf, no detail", colour: "#F6CDAE" },
};

/** The count by a day in office: { n, about }, or null once the term has no more data. */
export function countAt(term, day) {
  if (day > term.end) return null;
  if (term.days) {
    return { n: term.days.filter((d) => d.day <= day).length, about: false };
  }
  const i = term.counts.findIndex((c) => c.day >= day);
  const b = term.counts[i] ?? term.counts.at(-1);
  const a = i > 0 ? term.counts[i - 1] : b;
  const known = b.day <= day || b.n === a.n;
  const n = known ? b.n : Math.round(a.n + ((b.n - a.n) * (day - a.day)) / (b.day - a.day));
  return { n, about: !known };
}

export const countText = (c) => (c ? `${c.about ? "about " : ""}${c.n}` : "");

/** The running total as [day, count] corners. Days are steps; press totals are joined by straight lines. */
export function runningTotal(term) {
  if (term.counts) {
    const last = term.counts.at(-1);
    return [...term.counts.map((c) => [c.day, c.n]), ...(last.day < TERM_DAYS ? [[TERM_DAYS, last.n]] : [])];
  }
  const points = [[0, 0]];
  let n = 0;
  for (const d of term.days) points.push([d.day, n], [d.day, ++n]);
  return [...points, [term.end, n]];
}
