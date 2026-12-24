"use client";

import { useEffect, useRef, useState } from "react";
import { countAt, countText, KIND, runningTotal, TERM_DAYS, termName } from "@/lib/presidentsGolf";

// Okabe-Ito: Trump orange and vermilion, Obama light and dark blue, Biden green. Every line is also named at its end.
const C = {
  trump2: { line: "#D55E00", text: "#A84A00" },
  trump1: { line: "#E69F00", text: "#8A5F00" },
  obama2: { line: "#0072B2", text: "#0072B2" },
  obama1: { line: "#56B4E9", text: "#2874A6" },
  biden: { line: "#009E73", text: "#00785A" },
};
const MUTED = "#505a5f", INK = "#0b0c0c";
const halo = { paintOrder: "stroke", stroke: "#fff", strokeWidth: 4, strokeLinejoin: "round" };
const KEYS = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"];
// Official White House portraits, one per president, cropped to a square: Obama 2012 (Pete Souza), Trump 2017, Biden
// 2021 (Adam Schultz).
const portrait = (t) => `/potus/portraits/${t.name.toLowerCase()}.jpg`;
const GRASS = "#2F7A4B", STRIPE = "#348053", HOLE = "#143d25";
// The golfer of Mapbox's Maki icons (CC0), drawn on a 15 by 15 grid with the feet at the bottom.
const GOLFER = "M3.3999,1.1c0,0.1,0,0.2,0,0.2c0,0.4,0.3,0.7,0.7,0.7c0.3,0,0.5-0.2,0.6-0.5l0,0L4.9,1l5.6,2.3L6.6,6C6.2,6.3,6.2,6.7,6.3,7.1l0.9,2.1l-1.3,3.9C5.7,13.6,6.1,14,6.5,14c0.3,0,0.5-0.1,0.6-0.5l1.4-4l0.1,0.3v3.5c0,0,0,0.7,0.7,0.7s0.7-0.7,0.7-0.7V10c0-0.2,0-0.3-0.1-0.5L8.5,6.1l2.7-1.9c0.2-0.2,0.4-0.3,0.4-0.6s-0.2-0.5-0.4-0.6L4,0.1c-0.0878,0-0.118,0.0179-0.2001,0.1L3.3999,1.1z M5.5,3C4.7,3,4,3.7,4,4.5S4.7,6,5.5,6S7,5.3,7,4.5S6.2999,3,5.5,3z";
const DIMPLES = [[-3.5, -3.5], [1.5, -5], [5, -0.5], [-0.5, 0], [-5, 1.5], [3, 4.5], [-2, 5]];
const longDate = (iso) => new Date(iso).toLocaleDateString("en-US", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

// An SVG with one active item, shown in a card beside it. Mouse, tap and arrow keys all move the same item, and Escape
// closes it. `at` gives the item's place in the viewBox, `pick` the item under a point and `step` the next one by key.
function Explorable({ W, H, label, hint, at, pick, step, card, children, className = "" }) {
  const [active, setActive] = useState(null);
  const frame = useRef(null);
  const open = active !== null;
  useEffect(() => {
    if (!open) return undefined;
    const key = (e) => e.key === "Escape" && setActive(null);
    const outside = (e) => !frame.current?.contains(e.target) && setActive(null);
    document.addEventListener("keydown", key);
    document.addEventListener("pointerdown", outside);
    return () => {
      document.removeEventListener("keydown", key);
      document.removeEventListener("pointerdown", outside);
    };
  }, [open]);
  const under = (e) => {
    const box = e.currentTarget.getBoundingClientRect();
    return pick(((e.clientX - box.left) / box.width) * W, ((e.clientY - box.top) / box.height) * H);
  };
  const spot = open ? at(active) : null;
  // The card sits right of the item, or left of it past the middle, and never leaves the frame.
  const left = spot && (spot.x < W / 2 ? `min(calc(${(spot.x / W) * 100}% + 16px), calc(100% - 288px))` : `max(calc(${(spot.x / W) * 100}% - 304px), 0px)`);
  const low = spot && spot.y > H / 2;
  return (
    <div className={className}>
      <p className="mb-3 text-[16px] text-[#505a5f]">{hint}</p>
      <div
        ref={frame}
        className="relative"
        role="group"
        aria-label={label}
        tabIndex={0}
        onKeyDown={(e) => {
          if (!KEYS.includes(e.key)) return;
          e.preventDefault();
          setActive((was) => step(was, e.key));
        }}
        onBlur={() => setActive(null)}
      >
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="block h-auto w-full"
          aria-hidden="true"
          onPointerMove={(e) => e.pointerType === "mouse" && setActive(under(e))}
          onPointerLeave={(e) => e.pointerType === "mouse" && setActive(null)}
          onPointerUp={(e) => e.pointerType !== "mouse" && setActive(under(e))}
        >
          {children(active)}
        </svg>
        {open && (
          <div
            className="pointer-events-none absolute z-10 w-[288px] border-2 border-[#0b0c0c] bg-white px-3.5 py-2.5 text-[16px] leading-[22px]"
            style={{ left, top: `${(spot.y / H) * 100}%`, transform: low ? "translateY(calc(-100% - 12px))" : "translateY(12px)" }}
            aria-hidden="true"
          >
            {card(active).content}
          </div>
        )}
        <span className="dk-visually-hidden" aria-live="polite">{open && card(active).text}</span>
      </div>
    </div>
  );
}

export function GolfByDay({ terms, day }) {
  return (
    <figure className="m-0">
      <GolfLines terms={terms} day={day} W={860} H={650} ends className="hidden sm:block" />
      <div className="sm:hidden">
        <GolfLines terms={terms} day={day} W={320} H={372} />
        <ul className="mt-3 text-[16px]">
          {[...terms].sort((a, b) => b.total - a.total).map((t) => (
            <li key={t.id} className="mb-2 flex items-center gap-3">
              <img src={portrait(t)} alt="" width={40} height={40} className="flex-none rounded-full border-[3px]" style={{ borderColor: C[t.id].line }} />
              <span><b style={{ color: C[t.id].text }}>{termName(t)}</b> {t.total} days{t.id === "trump2" ? " so far" : ""}</span>
            </li>
          ))}
        </ul>
      </div>
    </figure>
  );
}

// A golf ball with its centre on the value, where a line stands now or where the term ended.
function Ball({ x, y, r, colour }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill="#fff" stroke={colour} strokeWidth={r / 3.6} />
      {DIMPLES.map(([a, b]) => <circle key={`${a},${b}`} cx={x + (a * r) / 11} cy={y + (b * r) / 11} r={r / 9.5} fill="#aeb4b8" />)}
    </g>
  );
}

function Face({ term, x, y, r }) {
  return (
    <>
      <clipPath id={`golf-face-${term.id}`}><circle cx={x} cy={y} r={r} /></clipPath>
      <image href={portrait(term)} x={x - r} y={y - r} width={2 * r} height={2 * r} clipPath={`url(#golf-face-${term.id})`} />
      <circle cx={x} cy={y} r={r} fill="none" stroke={C[term.id].line} strokeWidth={3} />
      <text x={x + r + 11} y={y - 13} fontSize={17} style={halo}>
        <tspan fontWeight={700} fill={C[term.id].text}>{term.name}</tspan>
        <tspan x={x + r + 11} dy={19} fontWeight={700} fill={C[term.id].text}>{term.years}</tspan>
        <tspan x={x + r + 11} dy={20} fill={INK}>{term.total} days{term.id === "trump2" ? " so far" : ""}</tspan>
      </text>
    </>
  );
}

// The lines tee off from a golfer at day zero and end in golf balls. The ground is the zero line, mown in half-year
// stripes, with a hole and a flag at each year. The portraits need the width of a desktop; phones have them below.
function GolfLines({ terms, day, W, H, ends = false, className }) {
  const STEP = ends ? 50 : 100, YMAX = 350;
  const L = ends ? 60 : 32, R = ends ? 186 : 9, T = 24, B = ends ? 66 : 50, pw = W - L - R, FACE = 32;
  const x = (d) => L + (d / TERM_DAYS) * pw;
  const y = (v) => T + (1 - v / YMAX) * (H - T - B);
  const path = (points) => points.map(([d, n], i) => `${i ? "L" : "M"}${x(d).toFixed(1)},${y(n).toFixed(1)}`).join("");
  const now = terms.find((t) => t.id === "trump2");
  const ticks = Array.from({ length: Math.floor(YMAX / STEP) + 1 }, (_, i) => i * STEP);
  const years = [[365, "1 year"], [730, "2 years"], [1096, "3 years"], [TERM_DAYS, "4 years"]];
  const ground = y(0), hole = ground + (ends ? 40 : 24), golfer = ends ? 5.2 : 2.6;
  const jump = { ArrowRight: 7, ArrowUp: 30, ArrowLeft: -7, ArrowDown: -30 };
  return (
    <Explorable
      W={W}
      H={H}
      className={className}
      label="Golf days by day in office. Use the arrow keys to move through the term."
      hint={ends ? "Point at the chart to compare the same day in each term, or use the arrow keys." : "Tap the chart to compare the same day in each term."}
      at={(d) => ({ x: x(d), y: T })}
      pick={(px) => Math.max(1, Math.min(TERM_DAYS, Math.round(((px - L) / pw) * TERM_DAYS)))}
      step={(was, key) => (key === "Home" ? 1 : key === "End" ? TERM_DAYS : was === null ? day : Math.max(1, Math.min(TERM_DAYS, was + jump[key])))}
      card={(d) => {
        const rows = terms.map((t) => ({ t, c: countAt(t, d) })).filter((r) => r.c).sort((a, b) => b.c.n - a.c.n);
        return {
          text: `Day ${d} in office. ${rows.map((r) => `${termName(r.t)}: ${countText(r.c)}`).join(". ")}`,
          content: (
            <>
              <strong className="mb-1 block">Day {d.toLocaleString("en-US")} in office</strong>
              {rows.map((r) => (
                <span key={r.t.id} className="flex items-center gap-2 whitespace-nowrap">
                  <i className="block h-[4px] w-3 flex-none" style={{ background: C[r.t.id].line }} />
                  {termName(r.t)}
                  <b className="ml-auto">{countText(r.c)}</b>
                </span>
              ))}
            </>
          ),
        };
      }}
    >
      {(active) => (
        <>
          {ticks.slice(1).map((v) => <line key={v} x1={L} x2={L + pw} y1={y(v)} y2={y(v)} stroke="rgba(0,0,0,.08)" />)}
          <rect x={0} y={ground} width={W} height={B} fill={GRASS} />
          {[0, 2, 4, 6].map((k) => <rect key={k} x={x((k * TERM_DAYS) / 8)} y={ground} width={pw / 8} height={B} fill={STRIPE} />)}
          <text x={L} y={ends ? hole + 5 : H - 8} fontSize={15} fill="#fff">{ends ? "Inauguration" : "Start"}</text>
          {years.map(([d, l], i) => (
            <g key={d}>
              <ellipse cx={x(d)} cy={hole} rx={ends ? 7 : 5} ry={ends ? 2.8 : 2} fill={HOLE} />
              <line x1={x(d)} x2={x(d)} y1={ground + 7} y2={hole} stroke="#fff" strokeWidth={ends ? 2 : 1.5} />
              <path d={ends ? `M${x(d)},${ground + 6}l17,6l-17,6Z` : `M${x(d)},${ground + 6}l${i === 3 ? -9 : 9},3.5l${i === 3 ? 9 : -9},3.5Z`} fill="#fff" />
              {ends && <text x={x(d) + 13} y={hole + 5} fontSize={15} fill="#fff">{l}</text>}
              {!ends && i % 2 === 1 && <text x={i === 3 ? W - 6 : x(d)} y={H - 8} fontSize={15} fill="#fff" textAnchor={i === 3 ? "end" : "middle"}>{l}</text>}
            </g>
          ))}
          <path transform={`translate(${ends ? -12 : -6} ${ground - 14.1 * golfer}) scale(${golfer})`} d={GOLFER} fill={GRASS} />
          {[...terms].reverse().map((t) => (
            <g key={t.id} fill="none" stroke={C[t.id].line} strokeLinejoin="round">
              <path d={path(runningTotal(t))} strokeWidth={t === now ? 3 : 2.25} />
              {t.counts?.slice(1, -1).map((c) => <circle key={c.date} cx={x(c.day)} cy={y(c.n)} r={ends ? 3.5 : 2.5} fill={C[t.id].line} stroke="#fff" strokeWidth={1} />)}
            </g>
          ))}
          {/* The line of the active day runs under the balls and labels, so they stay readable. */}
          {active !== null && <line x1={x(active)} x2={x(active)} y1={T} y2={H - B} stroke={INK} strokeWidth={1.5} />}
          {terms.map((t) => <Ball key={t.id} x={x(Math.min(t.end, TERM_DAYS))} y={y(t.total)} r={ends ? 9 : 6} colour={C[t.id].line} />)}
          {/* Each portrait is level with the end of its line; Biden's is raised to clear the ground. */}
          {ends && terms.filter((t) => t !== now).map((t) => <Face key={t.id} term={t} x={L + pw + 20 + FACE} y={Math.min(y(t.total), ground - FACE - 6)} r={FACE} />)}
          {ends && <Face term={now} x={x(now.end) - 146} y={y(now.total) - 47} r={FACE} />}
          {ticks.slice(1).map((v) => (
            <text key={v} x={L} y={y(v) - 5} fontSize={15} fill={MUTED} style={halo}>{v}{v === ticks.at(-1) ? " days of golf" : ""}</text>
          ))}
        </>
      )}
    </Explorable>
  );
}

const DAY = 86_400_000;
const iso = (ms) => new Date(ms).toISOString().slice(0, 10);

// One square per day of the current term, a column per week with Sunday first: a block per year, or per half year on
// phones.
export function GolfCalendar({ term, asOf }) {
  const count = (k) => term.days.filter((d) => d.kind === k).length;
  return (
    <figure className="m-0">
      <ul className="mb-4 flex flex-wrap gap-x-6 gap-y-1 text-[16px]">
        {Object.entries(KIND).map(([k, v]) => (
          <li key={k} className="flex items-center gap-2">
            <i className="block h-[14px] w-[14px] flex-none rounded-[2px]" style={{ background: v.colour }} />
            <span>{v.label} <b>{count(k)}</b></span>
          </li>
        ))}
      </ul>
      <Calendar term={term} asOf={asOf} months={12} cell={13} className="hidden sm:block" />
      <Calendar term={term} asOf={asOf} months={6} cell={8.6} className="sm:hidden" />
    </figure>
  );
}

function Calendar({ term, asOf, months, cell, className }) {
  const GAP = months === 12 ? 2.6 : 2, STEP = cell + GAP, LEFT = 38, HEAD = 46, BLOCK = HEAD + 7 * STEP + 16;
  const byDate = new Map(term.days.map((d) => [d.date, d]));
  const from = Date.parse(term.start), to = Date.parse(asOf), firstYear = new Date(from).getUTCFullYear();
  const cells = [], heads = [], names = [];
  let block = -1, start = 0;
  for (let ms = Date.UTC(firstYear, 0, 1); ms <= to; ms += DAY) {
    const d = new Date(ms), m = d.getUTCMonth();
    if (d.getUTCDate() === 1 && m % months === 0) {
      block++;
      start = ms - d.getUTCDay() * DAY;
      heads.push({ y: block * BLOCK + 15, text: months === 12 ? `${d.getUTCFullYear()}` : `${m ? "July to December" : "January to June"} ${d.getUTCFullYear()}` });
    }
    const x = LEFT + Math.floor((ms - start) / (7 * DAY)) * STEP, y = block * BLOCK + HEAD + d.getUTCDay() * STEP;
    if (d.getUTCDate() === 1) names.push({ x: d.getUTCDay() ? x + STEP : x, y: block * BLOCK + 38, text: d.toLocaleString("en-US", { month: "short", timeZone: "UTC" }) });
    if (ms >= from) cells.push({ date: iso(ms), x, y, golf: byDate.get(iso(ms)) });
  }
  const W = LEFT + (months === 12 ? 53 : 27) * STEP, H = (block + 1) * BLOCK - 14;
  const jump = { ArrowRight: 7, ArrowLeft: -7, ArrowUp: -1, ArrowDown: 1 };
  return (
    <Explorable
      W={W}
      H={H}
      className={className}
      label="Calendar of golf days in Trump's current term. Use the arrow keys to move by day and week."
      hint={months === 12 ? "Point at a day for details, or use the arrow keys." : "Tap a day for details."}
      at={(i) => ({ x: cells[i].x + cell / 2, y: cells[i].y + cell / 2 })}
      pick={(px, py) => {
        const i = cells.findIndex((c) => px >= c.x - GAP / 2 && px < c.x + cell + GAP / 2 && py >= c.y - GAP / 2 && py < c.y + cell + GAP / 2);
        return i < 0 ? null : i;
      }}
      step={(was, key) => (key === "Home" ? 0 : key === "End" || was === null ? cells.length - 1 : Math.max(0, Math.min(cells.length - 1, was + jump[key])))}
      card={(i) => {
        const { date, golf } = cells[i];
        const what = golf ? KIND[golf.kind].label : "No golf found";
        const hours = golf?.hours ? `About ${golf.hours.toFixed(1)} hours at the club` : "";
        return {
          text: [longDate(date), what, hours].filter(Boolean).join(". "),
          content: (
            <>
              <strong className="block">{longDate(date)}</strong>
              <span className="block">{what}</span>
              {hours && <span className="block text-[#505a5f]">{hours}</span>}
            </>
          ),
        };
      }}
    >
      {(active) => (
        <>
          {heads.map((h) => <text key={h.text} x={0} y={h.y} fontSize={16} fontWeight={700} fill={INK}>{h.text}</text>)}
          {names.map((n) => <text key={`${n.x}-${n.y}`} x={n.x} y={n.y} fontSize={14} fill={MUTED}>{n.text}</text>)}
          {heads.map((h, b) => [[0, "Sun"], [3, "Wed"], [6, "Sat"]].map(([row, l]) => (
            <text key={`${b}-${l}`} x={0} y={b * BLOCK + HEAD + row * STEP + cell / 2 + 5} fontSize={14} fill={MUTED}>{l}</text>
          )))}
          {cells.map((c) => <rect key={c.date} x={c.x} y={c.y} width={cell} height={cell} rx={2} fill={c.golf ? KIND[c.golf.kind].colour : "#e9ebec"} />)}
          {active !== null && <rect x={cells[active].x - 1} y={cells[active].y - 1} width={cell + 2} height={cell + 2} rx={2} fill="none" stroke={INK} strokeWidth={2.5} />}
        </>
      )}
    </Explorable>
  );
}
