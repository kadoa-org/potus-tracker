import { expect, test } from "bun:test";
import data from "../data/presidents-golf.json";
import { countAt, countText, KIND, runningTotal, TERM_DAYS } from "./presidentsGolf";

const term = (id) => data.terms.find((t) => t.id === id);

test("days are unique, in order, inside the term and of a known kind", () => {
  for (const t of data.terms.filter((x) => x.days)) {
    expect(new Set(t.days.map((d) => d.date)).size).toBe(t.days.length);
    t.days.forEach((d, i) => {
      expect(KIND[d.kind]).toBeDefined();
      expect(d.day).toBe(Math.round((Date.parse(d.date) - Date.parse(t.start)) / 86_400_000) + 1);
      expect(d.day).toBeLessThanOrEqual(t.end);
      if (i) expect(d.day).toBeGreaterThan(t.days[i - 1].day);
    });
  }
});

test("counts by a day match the published totals and the ends of the lines", () => {
  for (const t of data.terms) {
    expect(countAt(t, data.day)).toMatchObject({ n: t.sameDay });
    const last = Math.min(t.end, TERM_DAYS);
    expect(countAt(t, last)).toMatchObject({ n: t.total });
    expect(runningTotal(t).at(-1)[1]).toBe(t.total);
  }
});

test("a count, an estimate and a day without data read differently", () => {
  expect(countText(countAt(term("trump2"), data.day))).toBe("167");
  expect(countText(countAt(term("obama2"), data.day))).toBe("about 98");
  expect(countText(countAt(term("obama2"), TERM_DAYS))).toBe("220");
  expect(countAt(term("trump2"), data.day + 1)).toBeNull();
});
