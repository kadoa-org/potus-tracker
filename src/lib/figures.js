import { dateOnly } from "./feed.js";
import { addDays } from "./travel.js";

// Pure parts of the front page figures; figuresData.js loads what they need.

export const TERM_START = "2025-01-20";
export const TERM_END = "2029-01-20";

/** Whole days from an Eastern date to the end of the term. */
export const daysLeft = (today) => Math.max(0, Math.round((Date.parse(TERM_END) - Date.parse(today)) / 864e5));

/**
 * Executive orders this term. The Federal Register has the full count but publishes an order days after it is signed, so
 * White House releases dated after its newest signing are added.
 * @param {{ total: number, dates: string[] }} register its count and the newest signing dates
 * @param {{ date: string }[]} releases executive orders from the White House, newest first
 */
export function orderFigures(register, releases, today) {
  const newest = register.dates.reduce((a, d) => (d > a ? d : a), "");
  const waiting = releases.map((r) => dateOnly(r.date)).filter((d) => d > newest);
  const from = addDays(today, -30);
  return { total: register.total + waiting.length, month: [...register.dates, ...waiting].filter((d) => d >= from).length };
}

/** The newest day of an average given as { "2026-12-29": { approve: { average }, disapprove: { average } } }. */
export function latestApproval(values) {
  const day = Object.keys(values).sort().at(-1);
  const { approve, disapprove } = values[day] ?? {};
  if (!Number.isFinite(approve?.average) || !Number.isFinite(disapprove?.average)) throw new Error("No approval average");
  return { day, approve: Math.round(approve.average), disapprove: Math.round(disapprove.average) };
}

/** The main clause of an AI summary: "…a ceasefire, signaling potential momentum." loses its closing comment. */
export function mainClause(summary) {
  const text = String(summary ?? "");
  const cut = text.match(/^(.{40,}?), (?:[a-z]+ly )?(?!including\b|according\b)[a-z]+ing\b.*$/s);
  return (cut ? cut[1] : text).replace(/\.$/, "");
}
