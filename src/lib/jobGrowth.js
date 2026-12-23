// Arithmetic and geometry for the job growth insight, shared by the page's charts, its link preview and the shareable image.
// One strong colour, for the term still running, as on the executive orders page. In the line chart every other presidency
// has a muted colour (TONES) so crossing lines can be followed; its name is in a darker shade of it. In bars they are grey.
export const C = { now: "#D55E00", nowText: "#A84A00", other: "#b0b6ba", otherText: "#505a5f" };
export const PARTY = { D: "Democrat", R: "Republican" };
export const isCurrent = (p) => p.to === null;

// Muted hues, each used by at most two presidencies whose lines mostly stay apart. Trump's first term is a softer version of the
// orange of the second, the term still running.
const HUES = {
  softOrange: { line: "#e8a47c", text: "#94573a" },
  blue: { line: "#7ba7d4", text: "#2b6199" },
  teal: { line: "#62b5aa", text: "#176d64" },
  green: { line: "#9cbf73", text: "#4a7223" },
  purple: { line: "#a892d0", text: "#654c9c" },
  pink: { line: "#d998bb", text: "#96406d" },
  sand: { line: "#c4aa72", text: "#765c24" },
  slate: { line: "#94a3b0", text: "#4b5a67" },
};
const TONES = {
  obama: "blue", trump1: "softOrange", biden: "teal", bush41: "teal", clinton: "green", eisenhower: "green", carter: "purple", truman: "purple",
  johnson: "pink", reagan: "pink", nixon: "sand", bush43: "sand", kennedy: "slate", ford: "slate",
};
export const toneOf = (p) => (isCurrent(p) ? { line: C.now, text: C.nowText } : HUES[TONES[p.id]]);
// The bars are grey except for Trump's two terms, which keep the orange they have as lines.
export const barTone = (p) => (isCurrent(p) || p.id === "trump1" ? toneOf(p).line : C.other);
export const growth = (p, month) => (month < p.jobs.length ? (p.jobs[month] / p.jobs[0] - 1) * 100 : null);
export const lastMonth = (p) => p.jobs.length - 1;
export const pct = (v) => { const s = Math.abs(v).toFixed(1); return `${s === "0.0" ? "" : v < 0 ? "−" : "+"}${s}%`; };
export const years = (p) => `${p.start.slice(0, 4)} to ${p.to ? p.to.slice(0, 4) : "now"}`;

const MONTH = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const monthName = (m) => `${MONTH[+m.slice(5) - 1]} ${m.slice(0, 4)}`;
export const calendarMonth = (p, i) => { const t = +p.start.slice(0, 4) * 12 + +p.start.slice(5) - 1 + i; return `${MONTH[t % 12]} ${Math.floor(t / 12)}`; };

// Average growth a year over a president's whole time in office so far, compounded, which evens out terms of different length.
export const perYear = (p) => ((p.jobs.at(-1) / p.jobs[0]) ** (12 / lastMonth(p)) - 1) * 100;
export const rankPerYear = (presidents) => presidents.map((p) => ({ ...p, value: perYear(p) })).sort((a, b) => b.value - a.value);

// Everyone who served this many months, most growth first.
export const rankAt = (presidents, month) => presidents.filter((p) => month <= lastMonth(p)).map((p) => ({ ...p, value: growth(p, month) })).sort((a, b) => b.value - a.value);

// One pair of axes for every presidency: months in office across, percent up.
export const TICKS = [-10, 0, 10, 20];
const MIN = -12, MAX = 24, MONTHS = 96;
export function linesScale({ width, height, right, bottom = 26 }) {
  const x = (m) => (m / MONTHS) * (width - right);
  const y = (v) => ((MAX - v) / (MAX - MIN)) * (height - bottom);
  const path = (p) => p.jobs.map((_, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(growth(p, i)).toFixed(1)}`).join("");
  const monthAt = (px) => Math.max(0, Math.min(MONTHS, Math.round((px / (width - right)) * MONTHS)));
  return { x, y, path, monthAt, end: width - right };
}

// A name and final value for every line. Full eight-year terms are named in a column at the right, `gap` apart at
// least; the others by their last point, moved by hand to where the lines leave room and joined by a leader line.
const SPOTS = {
  truman: { at: [92.5, 22.5], anchor: "middle" },
  johnson: { at: [62, 22.6], anchor: "middle" },
  nixon: { at: [68.5, 11.4], anchor: "start", leader: true },
  carter: { at: [51.5, 14], anchor: "middle" },
  biden: { at: [49.2, 10.5], anchor: "start" },
  kennedy: { at: [30.5, -6.5], anchor: "middle", leader: true },
  ford: { at: [22.7, -4.6], anchor: "start", leader: true },
  bush41: { at: [49.2, 2.3], anchor: "start" },
  trump1: { at: [49.2, -2.2], anchor: "start" },
  trump2: { at: [22, -8.6], anchor: "middle", leader: true },
};
export function endLabels(presidents, s, gap) {
  const text = (p) => ({ p, name: p.short, value: pct(growth(p, lastMonth(p))) });
  const column = presidents.filter((p) => !SPOTS[p.id]).map((p) => ({ ...text(p), x: s.end + 9, y: s.y(growth(p, lastMonth(p))) + 5, anchor: "start" })).sort((a, b) => a.y - b.y);
  for (let i = 1; i < column.length; i++) column[i].y = Math.max(column[i].y, column[i - 1].y + gap);
  const rest = presidents.filter((p) => SPOTS[p.id]).map((p) => {
    const { at: [m, v], anchor, leader } = SPOTS[p.id], end = lastMonth(p), x = s.x(m), y = s.y(v) + 5;
    return { ...text(p), x, y, anchor, leader: leader && { x1: s.x(end), y1: s.y(growth(p, end)), x2: p.id === "nixon" ? x - 3 : s.x(end), y2: p.id === "nixon" ? y - 5 : y - 15 } };
  });
  return [...column, ...rest];
}
