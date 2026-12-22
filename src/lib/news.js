// whitehouse.gov sometimes publishes one release twice, under two addresses: again once its executive order number is
// known ("…-john-wayne" and "…-john-wayne-5f4c"). Two releases with the same title and date are one when every word of
// the one text is in the other and they are about as long. Different releases can share a title and date (nominations,
// permits for several pipelines), and those keep a row each.
const titleKey = (n) => `${String(n.date).slice(0, 10)}|${String(n.title ?? "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()}`;
const words = (n) => new Set(String(n.content ?? "").toLowerCase().match(/[a-z0-9]+/g) ?? []);

export function sameRelease(a, b) {
  if (titleKey(a) !== titleKey(b)) return false;
  const lengths = [a, b].map((n) => String(n.content ?? "").length).sort((x, y) => x - y);
  if (!lengths[0] || lengths[0] / lengths[1] < 0.95) return false;
  const [A, B] = [words(a), words(b)];
  return [...A].every((w) => B.has(w)) || [...B].every((w) => A.has(w));
}

/** Ids of rows whose title and date another row shares: the only ones whose text has to be read. */
export function sharedTitles(rows) {
  const counts = new Map();
  for (const r of rows) counts.set(titleKey(r), (counts.get(titleKey(r)) ?? 0) + 1);
  return rows.filter((r) => counts.get(titleKey(r)) > 1).map((r) => r.id);
}

/** One row per release, keeping the longer text (the one with the order's number). Order is preserved. */
export function onePerRelease(rows) {
  const kept = [];
  for (const row of rows) {
    const i = kept.findIndex((k) => sameRelease(k, row));
    if (i < 0) kept.push(row);
    else if (String(row.content).length > String(kept[i].content).length) kept[i] = row;
  }
  return kept;
}
