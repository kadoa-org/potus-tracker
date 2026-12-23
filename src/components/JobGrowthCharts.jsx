"use client";

import { useEffect, useRef, useState } from "react";
import { FilterSelect } from "@/kit";
import { barTone, C, calendarMonth, endLabels, growth, isCurrent, lastMonth, linesScale, PARTY, pct, rankAt, rankPerYear, TICKS, toneOf, years } from "@/lib/jobGrowth";

// Charts for the job growth insight: every presidency as a line on one pair of axes, named where it ends, and every
// president at the same month in office. The term still running has the one strong colour.
const INK = "#0b0c0c", MUTED = "#505a5f";
const HALO = { paintOrder: "stroke", stroke: "#fff", strokeWidth: 5, strokeLinejoin: "round" };
const KEYS = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"];
const CARD = { w: 236, h: 148 };
const SIZES = { wide: { width: 876, height: 600, right: 176 }, narrow: { width: 320, height: 420, right: 84 } };

function Lines({ presidents, active, wide }) {
  const dims = SIZES[wide ? "wide" : "narrow"], { width: W, height: H } = dims, s = linesScale(dims), size = wide ? 16 : 14;
  const current = presidents.at(-1), on = active && presidents.find((p) => p.id === active.id);
  // The current term and the line pointed at are drawn last, over the others.
  const order = [...presidents.filter((p) => p !== current && p !== on), current, ...(on && on !== current ? [on] : [])];
  const line = (p) => (p === on ? toneOf(p).text : toneOf(p).line);
  const trump1 = presidents.find((p) => p.id === "trump1"), low = trump1.jobs.indexOf(Math.min(...trump1.jobs));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full overflow-visible" aria-hidden="true" fontSize={size}>
      {TICKS.map((v) => <line key={v} x1={0} x2={s.end} y1={s.y(v)} y2={s.y(v)} stroke={v ? "rgba(0,0,0,.08)" : "#8a9196"} />)}
      {[0, 2, 4, 6, 8].map((y) => <text key={y} x={s.x(y * 12)} y={H - 4} fill={MUTED} textAnchor={y === 0 ? "start" : y === 8 ? "end" : "middle"}>{y === 0 ? "Start" : wide || y === 8 ? `${y} years` : y}</text>)}
      {order.map((p) => (
        <g key={p.id} opacity={on && p !== on ? 0.25 : 1}>
          <path d={s.path(p)} fill="none" stroke="#fff" strokeWidth={p === current || p === on ? 7 : 3.5} strokeLinejoin="round" />
          <path d={s.path(p)} fill="none" stroke={line(p)} strokeWidth={p === current || p === on ? 4 : 2} strokeLinejoin="round" />
          <circle cx={s.x(lastMonth(p))} cy={s.y(growth(p, lastMonth(p)))} r={p === current ? 5.5 : 3.5} fill={line(p)} stroke="#fff" strokeWidth={1.5} />
        </g>
      ))}
      {TICKS.filter((v) => v).map((v) => <text key={v} x={0} y={s.y(v) - 5} fill={MUTED} style={HALO}>{pct(v).replace(".0", "")}</text>)}
      <text x={s.x(low) + 10} y={s.y(growth(trump1, low)) + 5} fill={MUTED} style={HALO}>Pandemic</text>
      {/* A phone has room for the names at the right, Johnson and the current term; the card names the rest. */}
      {endLabels(presidents, s, size + 4).filter((l) => wide || l.x > s.end || l.p === current || l.p.id === "johnson").map(({ p, name, value, x, y, anchor, leader }) => (
        <g key={p.id} opacity={on && p !== on ? 0.35 : 1} fill={toneOf(p).text}>
          {leader && <line {...leader} stroke={toneOf(p).text} />}
          <text x={x} y={!wide && p === current ? y - 16 : y} textAnchor={anchor} fontSize={p === current ? size : 14} fontWeight={700} style={HALO}>{name}{wide && <tspan fontWeight={p === current ? 700 : 400}>{` ${value}`}</tspan>}</text>
        </g>
      ))}
      {on && <circle cx={s.x(active.month)} cy={s.y(growth(on, active.month))} r={6} fill="#fff" stroke={INK} strokeWidth={2.5} />}
    </svg>
  );
}

// Pointing near a line brings it forward and opens a card with its numbers that month. One tab stop: left and right
// change the month, up and down the president, Escape closes the card.
export function JobLines({ presidents, label }) {
  const [active, setActive] = useState(null); // { id, month }
  const [box, setBox] = useState({ w: 0, h: 0 });
  const frame = useRef(null), pointer = useRef("mouse");
  const p = active && presidents.find((o) => o.id === active.id), open = Boolean(p);
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && setActive(null);
    const onDown = (e) => !frame.current?.contains(e.target) && setActive(null);
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("pointerdown", onDown); };
  }, [open]);
  const measure = () => { const r = frame.current.getBoundingClientRect(); setBox({ w: r.width, h: r.height }); return r; };
  const scaleFor = (w) => { const size = SIZES[window.matchMedia("(min-width: 40rem)").matches ? "wide" : "narrow"]; return { s: linesScale(size), k: w / size.width }; };
  const point = (e) => {
    const r = measure(), { s, k } = scaleFor(r.width), y = (e.clientY - r.top) / k, m = s.monthAt((e.clientX - r.left) / k);
    const gap = (o) => Math.hypot(Math.max(0, m - lastMonth(o)) * (s.x(1) - s.x(0)), s.y(growth(o, Math.min(m, lastMonth(o)))) - y);
    const near = presidents.reduce((a, b) => (gap(b) < gap(a) ? b : a));
    setActive({ id: near.id, month: Math.min(m, lastMonth(near)) });
  };
  const onKeyDown = (e) => {
    if (!KEYS.includes(e.key)) return;
    e.preventDefault();
    measure();
    if (!p) { const first = presidents.at(-1); return setActive({ id: first.id, month: lastMonth(first) }); }
    const step = { ArrowUp: -1, ArrowDown: 1 }[e.key];
    if (!step) return setActive({ id: p.id, month: Math.max(0, Math.min(lastMonth(p), active.month + (e.key === "ArrowRight" ? 1 : -1))) });
    const next = presidents[(presidents.indexOf(p) + step + presidents.length) % presidents.length];
    setActive({ id: next.id, month: Math.min(active.month, lastMonth(next)) });
  };
  let card = null;
  if (p && box.w) {
    const { s, k } = scaleFor(box.w), x = s.x(active.month) * k, y = s.y(growth(p, active.month)) * k;
    const left = x + 18 + CARD.w <= box.w ? x + 18 : x - 18 - CARD.w;
    // Beside the point where it fits; on a phone, above or below it.
    card = left >= 0 ? { left, top: Math.max(0, Math.min(box.h - CARD.h, y - CARD.h / 2)) } : { left: Math.max(0, Math.min(box.w - CARD.w, x - CARD.w / 2)), top: y > box.h / 2 ? y - CARD.h - 16 : y + 16 };
  }
  const added = p && p.jobs[active.month] - p.jobs[0];
  const jobs = p && `${Math.abs(added / 1000).toFixed(1)} million ${added < 0 ? "fewer" : "more"} jobs than at the start`;
  return (
    <figure className="m-0">
      <p className="mb-6 text-[16px] text-[#505a5f]">Point at or tap a line for its numbers, or use the arrow keys.</p>
      <div
        ref={frame}
        className="relative focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-[#fd0]"
        role="group"
        aria-label={label}
        tabIndex={0}
        onKeyDown={onKeyDown}
        onBlur={() => setActive(null)}
        onPointerDown={(e) => { pointer.current = e.pointerType; }}
        onPointerMove={(e) => e.pointerType === "mouse" && point(e)}
        onPointerLeave={(e) => e.pointerType === "mouse" && setActive(null)}
        onClick={(e) => { if (pointer.current !== "mouse") point(e); }}
      >
        <div className="hidden sm:block"><Lines presidents={presidents} active={active} wide /></div>
        <div className="sm:hidden"><Lines presidents={presidents} active={active} /></div>
        {card && (
          <div className="pointer-events-none absolute z-10 flex flex-col border-2 border-[#0b0c0c] bg-white px-3 py-2 text-[16px] leading-[20px]" style={{ ...card, width: CARD.w }} aria-hidden="true">
            <strong>{p.name}</strong>
            <span className="text-[#505a5f]">{PARTY[p.party]}, {years(p)}</span>
            <span className="text-[#505a5f]">Month {active.month}, {calendarMonth(p, active.month)}</span>
            <b className="mt-1 text-[24px] leading-[28px] tabular-nums">{pct(growth(p, active.month))}</b>
            <span className="text-[#505a5f]">{jobs}</span>
          </div>
        )}
        <span className="dk-visually-hidden" aria-live="polite">{p && `${p.name}, month ${active.month}: ${pct(growth(p, active.month))}, ${jobs}`}</span>
      </div>
    </figure>
  );
}

// Presidents ranked by growth after a chosen number of months, or by average growth a year over their whole time in
// office, on one scale with zero marked.
export function SameMonth({ presidents, now }) {
  const [by, setBy] = useState(String(now));
  const month = by === "year" ? null : Number(by);
  const rows = month === null ? rankPerYear(presidents) : rankAt(presidents, month);
  const missing = presidents.filter((p) => !rows.some((o) => o.id === p.id));
  const months = [...new Set([12, now, 24, 36, 48])].filter((m) => m <= 48).sort((a, b) => a - b);
  const [MIN, MAX] = month === null ? [-1.6, 5.2] : [-7, 19], at = (v) => ((v - MIN) / (MAX - MIN)) * 100;
  return (
    <figure className="m-0">
      <FilterSelect
        label="Compare by"
        value={by}
        onChange={setBy}
        options={[...months.map((m) => [String(m), m % 12 ? `After ${m} months (latest)` : `After ${m / 12} year${m > 12 ? "s" : ""}`]), ["year", "Average per year in office"]]}
      />
      <div className="grid grid-cols-[124px_minmax(0,1fr)] items-center gap-x-3 gap-y-1 sm:grid-cols-[330px_minmax(0,1fr)]">
        {rows.map((p) => (
          <div key={p.id} className="contents">
            <div className={`text-[15px] leading-tight sm:text-right sm:text-[16px] ${isCurrent(p) ? "font-bold" : ""}`}>
              <span className="hidden sm:inline">{p.name} <span className="font-normal text-[#505a5f]">{years(p)}</span></span><span className="sm:hidden">{p.short}</span>
            </div>
            <div className="relative h-7" role="img" aria-label={`${p.name}, ${PARTY[p.party]}: ${pct(p.value)}`}>
              <i className="absolute -bottom-1 top-0 w-px bg-[#8a9196]" style={{ left: `${at(0)}%` }} />
              <i className="absolute bottom-1 top-1" style={{ left: `${at(Math.min(0, p.value))}%`, width: `${at(Math.abs(p.value)) - at(0)}%`, background: barTone(p) }} />
              <b className="absolute top-1/2 -translate-y-1/2 whitespace-nowrap text-[16px] tabular-nums" style={{ color: isCurrent(p) ? C.nowText : INK, ...(p.value < 0 ? { right: `calc(${100 - at(p.value)}% + 6px)` } : { left: `calc(${at(p.value)}% + 6px)` }) }}>{pct(p.value)}</b>
            </div>
          </div>
        ))}
      </div>
      {missing.length > 0 && <p className="mb-0 mt-4 text-[16px] text-[#505a5f]">Not in office that long: {missing.map((p) => p.name).join("; ")}.</p>}
    </figure>
  );
}
