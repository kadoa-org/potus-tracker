import { describe, expect, test } from "bun:test";
import { easternIso, easternNow, govTime, inDayOrder, isUpcoming, mergeDuplicateEvents, splitDays } from "./schedule";

describe("mergeDuplicateEvents", () => {
  const game = "The President attends the University of Tennessee vs. University of Texas College Football Game";
  test("keeps the venue over the White House default for the same time and title", () => {
    const rows = [
      { id: "a", time: "2026-09-26T12:00:00+00:00", title: game, locationStr: "The White House" },
      { id: "b", time: "2026-09-26T12:00:00+00:00", title: game, locationStr: "Neyland Stadium, Knoxville, TN" },
      { id: "c", time: "2026-09-26T09:00:00+00:00", title: "Executive Time", locationStr: "The White House" },
    ];
    expect(mergeDuplicateEvents(rows).map((e) => e.id)).toEqual(["b", "c"]);
  });

  test("keeps the first row when neither location is more specific, and leaves distinct events alone", () => {
    const rows = [
      { id: "a", time: "2026-09-26T12:00:00+00:00", title: "TBD: Lunch", locationStr: "Oval Office" },
      { id: "b", time: "2026-09-26T12:00:00+00:00", title: "Lunch", locationStr: "Cabinet Room" },
      { id: "c", time: "2026-09-26T13:00:00+00:00", title: "Lunch", locationStr: "Cabinet Room" },
    ];
    expect(mergeDuplicateEvents(rows).map((e) => e.id)).toEqual(["a", "c"]);
  });
});

test("two versions of an arrival in the same minute are one event, the one collected last", () => {
  const rows = [
    { id: "old", time: "2026-07-15T14:32:00+00:00", title: "The President arrives at Joint Base Andrews", locationStr: "Joint Base Andrews", collected: "2026-07-15T19:00" },
    { id: "new", time: "2026-07-15T14:32:00+00:00", title: "The President arrives at the U.S. Army War College", locationStr: "Carlisle, PA", collected: "2026-07-15T19:30" },
    { id: "out", time: "2026-07-15T14:32:00+00:00", title: "The President departs the U.S. Army War College", locationStr: "Carlisle, PA", collected: "2026-07-15T19:30" },
  ];
  expect(mergeDuplicateEvents(rows).map((e) => e.id)).toEqual(["new", "out"]);
});

describe("easternIso", () => {
  test("labels a stored Eastern time with Washington's offset on that day", () => {
    expect(easternIso("2026-12-22T17:00:00+00:00")).toBe("2026-12-22T17:00:00-05:00");
    expect(easternIso("2026-07-04T21:45:00+00:00")).toBe("2026-07-04T21:45:00-04:00");
  });
  test("changes offset at the switch to and from daylight saving time", () => {
    expect(easternIso("2026-03-08T01:59:00+00:00")).toBe("2026-03-08T01:59:00-05:00");
    expect(easternIso("2026-03-08T03:00:00+00:00")).toBe("2026-03-08T03:00:00-04:00");
    expect(easternIso("2026-11-01T00:30:00+00:00")).toBe("2026-11-01T00:30:00-04:00");
    expect(easternIso("2026-11-01T02:00:00+00:00")).toBe("2026-11-01T02:00:00-05:00");
  });
});

test("splitDays puts today first, days ahead nearest first and past days newest first, whole", () => {
  const at = (day, n) => Array.from({ length: n }, (_, i) => ({ id: `${day}-${i}`, time: `${day}T${String(8 + i).padStart(2, "0")}:00:00+00:00` }));
  const days = splitDays([...at("2026-12-16", 14), ...at("2026-12-20", 2), ...at("2026-12-22", 3), ...at("2026-12-24", 1), ...at("2026-12-23", 1)], "2026-12-22");
  expect(days.today).toHaveLength(3);
  expect(days.ahead.map((d) => d.date)).toEqual(["2026-12-23", "2026-12-24"]);
  expect(days.before.map((d) => [d.date, d.events.length])).toEqual([["2026-12-20", 2], ["2026-12-16", 14]]);
});

describe("isUpcoming", () => {
  // 20:30 UTC on 26 September 2026 is 4:30 PM in Washington (EDT).
  const now = easternNow(new Date("2026-09-26T20:30:00Z"));
  test("reads schedule times as Eastern wall clock", () => {
    expect(isUpcoming({ time: "2026-09-26T16:00:00+00:00" }, now)).toBe(false);
    expect(isUpcoming({ time: "2026-09-26T17:00:00+00:00" }, now)).toBe(true);
  });
  test("treats a date-only event as upcoming through its day", () => {
    expect(isUpcoming({ time: "2026-09-26T00:00:00+00:00" }, now)).toBe(true);
    expect(isUpcoming({ time: "2026-09-25T00:00:00+00:00" }, now)).toBe(false);
  });
});

describe("inDayOrder", () => {
  test("puts timed events in order and date-only events last", () => {
    const rows = [
      { id: "tbd", time: "2026-09-26T00:00:00+00:00" },
      { id: "noon", time: "2026-09-26T12:00:00+00:00" },
      { id: "eight", time: "2026-09-26T08:00:00+00:00" },
    ];
    expect(inDayOrder(rows).map((e) => e.id)).toEqual(["eight", "noon", "tbd"]);
    expect(govTime("2026-09-26T08:05:00+00:00")).toBe("8:05am");
  });
});
