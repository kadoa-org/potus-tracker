// Charts for the executive orders insight: orders signed by day in office for every term since 1997, and orders per
// month in Trump's second term. Colours: second term vermilion, first term blue, other presidents grey (Okabe-Ito,
// checked for colour blindness; every line is also named in the legend or at its end).
export const C = { now: "#D55E00", nowText: "#A84A00", first: "#0072B2", other: "#9aa0a6", otherText: "#505a5f", muted: "#505a5f" };

const MONTH = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const monthLabel = (m) => `${MONTH[+m.slice(5) - 1]} ${m.slice(0, 4)}`;
const TERM_DAYS = 1461;
const dayOf = (start, date) => Math.round((Date.parse(date) - Date.parse(start)) / 86_400_000);

function Legend({ items }) {
  return (
    <div className="mb-3 flex flex-wrap gap-x-6 gap-y-1 text-[16px]">
      {items.map((it) => (
        <span key={it.label} className="flex items-center gap-2">
          <i className="block h-[4px] w-5 rounded-[2px]" style={{ background: it.colour }} />
          {it.label} <b style={{ color: it.text }}>{it.value}</b>
        </span>
      ))}
    </div>
  );
}

// Cumulative orders by day in office, one step line per term. Finished terms run flat to four years; the current
// term stops at the latest order in the Register.
export function OrdersByTerm({ terms, latest }) {
  const current = terms.at(-1);
  const first = terms.find((t) => t.name === "Trump, 1st term");
  return (
    <figure className="m-0">
      <Legend
        items={[
          { label: "Trump, 2nd term", value: current.days.length, colour: C.now, text: C.nowText },
          { label: "Trump, 1st term", value: first.days.length, colour: C.first, text: C.first },
          { label: "Other presidents since 1997", value: "", colour: C.other },
        ]}
      />
      <div className="hidden sm:block"><Steps terms={terms} latest={latest} W={860} H={400} ends /></div>
      <div className="sm:hidden"><Steps terms={terms} latest={latest} W={320} H={280} /></div>
    </figure>
  );
}

function Steps({ terms, latest, W, H, ends = false }) {
  const R = ends ? 150 : 8, T = 14, B = 30, YMAX = 300;
  const pw = W - R;
  const x = (d) => (d / TERM_DAYS) * pw;
  const y = (v) => T + (1 - v / YMAX) * (H - T - B);
  const current = terms.at(-1);
  const first = terms.find((t) => t.name === "Trump, 1st term");
  const others = terms.filter((t) => t !== current && t !== first);
  const path = (t, end) => {
    let d = `M0,${y(0)}`;
    t.days.forEach((day, i) => {
      d += `H${x(day).toFixed(1)}V${y(i + 1).toFixed(1)}`;
    });
    return `${d}H${x(end).toFixed(1)}`;
  };
  const nowDay = dayOf(current.start, latest);
  // end labels for finished terms, pushed apart so none overlap
  const labels = [...others, first].map((t) => ({ t, at: y(t.days.length) + 5 })).sort((a, b) => a.at - b.at);
  for (let i = 1; i < labels.length; i++) labels[i].at = Math.max(labels[i].at, labels[i - 1].at + 18);
  const years = ends ? [[0, "Inauguration"], [365, "1 year"], [730, "2 years"], [1096, "3 years"], [TERM_DAYS, "4 years"]] : [[0, "Inauguration"], [730, "2 years"], [TERM_DAYS, "4 years"]];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label="Executive orders signed by day in office, each term since 1997">
      {[0, 100, 200, 300].map((v) => (
        <line key={v} x1={0} x2={pw} y1={y(v)} y2={y(v)} stroke={v ? "rgba(0,0,0,.08)" : "#b1b4b6"} />
      ))}
      {years.map(([d, l]) => (
        <text key={d} x={x(d)} y={H - 8} fontSize={14} fill={C.muted} textAnchor={d === 0 ? "start" : d === TERM_DAYS ? "end" : "middle"}>{l}</text>
      ))}
      {others.map((t) => (
        <path key={t.name} d={path(t, TERM_DAYS)} fill="none" stroke={C.other} strokeOpacity={0.75} strokeWidth={1.5}>
          <title>{`${t.name}: ${t.days.length} executive orders`}</title>
        </path>
      ))}
      {[
        [first, C.first, TERM_DAYS],
        [current, C.now, nowDay],
      ].map(([t, colour, end]) => (
        <g key={t.name}>
          <path d={path(t, end)} fill="none" stroke="#fff" strokeWidth={6} strokeLinejoin="round" />
          <path d={path(t, end)} fill="none" stroke={colour} strokeWidth={3} strokeLinejoin="round">
            <title>{`${t.name}: ${t.days.length} executive orders${t === current ? ` by ${latest}` : ""}`}</title>
          </path>
        </g>
      ))}
      <circle cx={x(nowDay)} cy={y(current.days.length)} r={5} fill={C.now} stroke="#fff" strokeWidth={2} />
      {ends && (
        <text x={x(nowDay) + 12} y={y(current.days.length) + 5} fontSize={15} fontWeight={700} fill={C.nowText} paintOrder="stroke" stroke="#fff" strokeWidth={4}>
          {`${current.days.length} so far`}
        </text>
      )}
      {ends &&
        labels.map(({ t, at }) => (
          <text key={t.name} x={pw + 10} y={at} fontSize={14} fontWeight={t === first ? 700 : 400} fill={t === first ? C.first : C.otherText}>
            {`${t.name.replace(" term", "")}: ${t.days.length}`}
          </text>
        ))}
      {/* y tick labels last, over the lines: the current term climbs steeply at the left edge */}
      {[0, 100, 200, 300].map((v) => (
        <text key={v} x={0} y={y(v) - 5} fontSize={14} fill={C.muted} paintOrder="stroke" stroke="#fff" strokeWidth={4}>{v}</text>
      ))}
    </svg>
  );
}

// Orders per month in the second term. The latest month is faded: the Register publishes orders a few days after they
// are signed, so it is not complete yet.
export function OrdersByMonth({ months }) {
  return (
    <figure className="m-0">
      <div className="hidden sm:block"><MonthBars months={months} W={860} H={300} every={3} /></div>
      <div className="sm:hidden"><MonthBars months={months} W={320} H={220} every={6} /></div>
    </figure>
  );
}

function MonthBars({ months, W, H, every }) {
  const L = 30, T = 14, B = 30, YMAX = 50;
  const n = months.length, gw = (W - L) / n, bw = gw * 0.7;
  const y = (v) => T + (1 - v / YMAX) * (H - T - B);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label="Executive orders per month in Trump's second term">
      {[0, 10, 20, 30, 40, 50].map((v) => (
        <g key={v}>
          <line x1={0} x2={W} y1={y(v)} y2={y(v)} stroke={v ? "rgba(0,0,0,.08)" : "#b1b4b6"} />
          <text x={0} y={y(v) - 5} fontSize={14} fill={C.muted}>{v}</text>
        </g>
      ))}
      {months.map((m, i) => {
        const cx = L + i * gw + gw / 2, last = i === n - 1;
        return (
          <g key={m.month} opacity={last ? 0.45 : 1}>
            <rect x={cx - bw / 2} y={y(m.count)} width={bw} height={y(0) - y(m.count)} rx={1.5} fill={C.now}>
              <title>{`${monthLabel(m.month)}: ${m.count} executive orders${last ? " (incomplete)" : ""}`}</title>
            </rect>
            {i % every === 0 && <text x={cx} y={H - 8} fontSize={14} fill={C.muted} textAnchor="middle">{monthLabel(m.month)}</text>}
          </g>
        );
      })}
    </svg>
  );
}

// Readers know presidents by short names; the American Presidency Project's two-term rows get the term instead. Kept
// to about 20 characters so a name fits the label column on a phone.
export const presidentLabel = (name) =>
  name
    .replace(/^Donald J\. Trump - I$/, "Donald Trump (1st)")
    .replace(/^Donald J\. Trump - II$/, "Donald Trump (2nd)")
    .replace(/^Grover Cleveland - I$/, "Grover Cleveland (1st)")
    .replace(/^Grover Cleveland - II$/, "Grover Cleveland (2nd)")
    .replace(/, Jr\.$/, "")
    .replace(/^William J\. Clinton$/, "Bill Clinton")
    .replace(/^George Bush$/, "George H. W. Bush")
    .replace(/^Martin van Buren$/, "Martin Van Buren")
    .replace(/^William Henry Harrison$/, "William H. Harrison")
    .replace(/^Dwight D\. Eisenhower$/, "Dwight Eisenhower");

// The American Presidency Project lists each non-consecutive term as its own president ("Grover Cleveland - I",
// "Donald J. Trump - II"). One row per person instead, with that person's terms in order, so a two-term president is
// one bar whether the terms were consecutive (FDR, Obama) or not. Ordered by each person's last term.
export function byPerson(presidents) {
  const people = new Map();
  for (const p of presidents) {
    const name = p.name.replace(/ - I+$/, "");
    const person = people.get(name) ?? { name, orders: 0, years: 0, terms: [] };
    people.delete(name);
    people.set(name, { ...person, orders: person.orders + p.orders, years: person.years + p.years, terms: [...person.terms, p] });
  }
  return [...people.values()];
}

const CURRENT = "Donald J. Trump - II";
const termColour = (t) => (t.name === CURRENT ? C.now : t.name === "Donald J. Trump - I" ? C.first : C.other);
// Years in office as readers say them: whole years plainly, months under a year (Harrison served one).
const tenure = (y) =>
  y < 1 ? `${Math.max(1, Math.round(y * 12))} mo` : `${Number.isInteger(y) || y >= 10 ? Math.round(y) : y.toFixed(1)} yrs`;

// Every president since Washington, one bar each: total orders, split into terms where a president's terms were
// non-consecutive, or orders per year in office (which evens out terms of different length) with every term on its
// own, since a two-term average would hide the current term's pace. Years in office sit in their own column, so a
// short presidency reads as short. "most" sorts by the measure shown, "recent" by order of office, newest first.
// Trump's terms are coloured, the rest grey.
export function OrdersByPresident({ presidents: source, perYear = false, sort = "most", limit }) {
  const all = perYear ? source.map((p) => ({ ...p, terms: [p] })) : byPerson(source);
  const value = (p) => (perYear ? (p.years ? p.orders / p.years : 0) : p.orders);
  const max = Math.max(...all.map(value));
  const ordered = sort === "most" ? [...all].sort((a, b) => value(b) - value(a)) : [...all].reverse();
  // A short list still reaches the last Trump row, so both highlighted terms are always on screen.
  const reach = ordered.findLastIndex((p) => p.terms.some((t) => termColour(t) !== C.other)) + 1;
  const rows = ordered.slice(0, Math.max(limit ?? all.length, reach));
  const fmt = (v) => (perYear ? (v < 10 ? v.toFixed(1) : Math.round(v).toLocaleString("en-US")) : v.toLocaleString("en-US"));
  const label = (p) => (perYear ? presidentLabel(p.name) : presidentLabel(p.name.replace(/^Donald J\. Trump$/, "Donald Trump")));
  const trumpTerms = all.find((p) => p.name === "Donald J. Trump")?.terms;
  return (
    <figure className="m-0">
      {!perYear && trumpTerms && (
        <Legend
          items={trumpTerms.map((t) => ({
            label: t.name === CURRENT ? "Trump, 2nd term so far" : "Trump, 1st term",
            colour: termColour(t),
            text: t.name === CURRENT ? C.nowText : C.first,
            value: t.orders,
          }))}
        />
      )}
      <div className="grid grid-cols-[132px_minmax(0,1fr)_48px] items-center gap-x-2 gap-y-1 sm:grid-cols-[210px_minmax(0,1fr)_64px] sm:gap-x-3">
        {rows.map((p) => {
          const v = value(p);
          const current = p.terms.some((t) => t.name === CURRENT);
          const hl = p.terms.some((t) => termColour(t) !== C.other);
          const text = current ? C.nowText : hl ? C.first : C.otherText;
          const parts = p.terms.length > 1 ? ` (${p.terms.map((t) => t.orders).join(" and ")} by term)` : "";
          return (
            <div key={p.name} className="contents">
              <div className={`truncate text-right text-[14px] sm:text-[15px] ${hl ? "font-bold" : ""}`} title={label(p)}>
                {label(p)}
              </div>
              <div className="flex items-center gap-2">
                {/* Terms side by side with a 2px gap; the scale is the whole bar, so terms read as parts of one total. The
                    longest bar leaves room for its label: 58% of the column on a phone, 78% wider up. */}
                <div
                  className="flex h-[14px] w-[calc(var(--share)*58%)] shrink-0 gap-[2px] sm:w-[calc(var(--share)*78%)]"
                  style={{ "--share": v / max, minWidth: v > 0 ? 2 : 0 }}
                  role="img"
                  aria-label={`${label(p)}: ${fmt(v)}${perYear ? " a year" : ""}${current ? " so far" : ""}${parts}`}
                >
                  {p.terms.map((t, i) => (
                    <div
                      key={t.name}
                      className={i === p.terms.length - 1 ? "rounded-r-[2px]" : ""}
                      style={{ flex: `${perYear ? 1 : t.orders} 1 0`, minWidth: 1, background: termColour(t) }}
                    />
                  ))}
                </div>
                <span className={`whitespace-nowrap text-[14px] ${hl ? "font-bold" : ""}`} style={{ color: text }}>
                  {fmt(v)}
                  {current ? " so far" : ""}
                </span>
              </div>
              <div className="text-right text-[14px] text-[#505a5f]">{tenure(p.years)}</div>
            </div>
          );
        })}
      </div>
    </figure>
  );
}

// Each change of president since 1997: the share of the outgoing president's orders (all terms) that the incoming one
// revoked by executive order during their first term in office. One bar per handover, coloured by who revoked.
// handovers: [{ from, to, orders, revoked }], oldest first; `from` is the outgoing president as the label reads.
export function RevokedByNext({ handovers }) {
  const colour = (h) => (h.to === "Trump, 2nd term" ? C.now : h.to === "Trump, 1st term" ? C.first : C.other);
  const text = (h) => (h.to === "Trump, 2nd term" ? C.nowText : h.to === "Trump, 1st term" ? C.first : C.otherText);
  const max = Math.max(...handovers.map((h) => h.revoked / h.orders));
  return (
    <figure className="m-0">
      <div className="grid grid-cols-[132px_minmax(0,1fr)] items-center gap-x-2 gap-y-3 sm:grid-cols-[230px_minmax(0,1fr)] sm:gap-x-3">
        {[...handovers].reverse().map((h) => {
          const share = h.revoked / h.orders;
          const hl = colour(h) !== C.other;
          return (
            <div key={h.to} className="contents">
              <div className={`text-right text-[14px] leading-tight sm:text-[15px] ${hl ? "font-bold" : ""}`}>
                {h.to.replace(/, (\w+) term$/, " ($1)")}
                <span className="block font-normal text-[#505a5f]">revoking {h.from}</span>
              </div>
              <div className="flex items-center gap-2">
                <div
                  className="h-[14px] shrink-0 rounded-r-[2px] w-[calc(var(--share)*36%)] sm:w-[calc(var(--share)*75%)]"
                  style={{ "--share": share / max, minWidth: 2, background: colour(h) }}
                  role="img"
                  aria-label={`${h.to} revoked ${h.revoked} of ${h.from}'s ${h.orders} orders`}
                />
                <span className={`whitespace-nowrap text-[14px] ${hl ? "font-bold" : ""}`} style={{ color: text(h) }}>
                  {Math.round(share * 100)}% <span className="font-normal text-[#505a5f]">({h.revoked} of {h.orders})</span>
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </figure>
  );
}
