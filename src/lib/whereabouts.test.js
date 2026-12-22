import { describe, expect, test } from "bun:test";
import { destinationOf, locationAt, stepAt, walk, whereSentence } from "./whereabouts";

const WH = ["The White House", 38.8977, -77.0365];
const OVAL = ["Oval Office", 38.8974, -77.0374];
const ANDREWS = ["Joint Base Andrews", 38.8108, -76.867];
const NEWARK = ["Newark Liberty International Airport", 40.6895, -74.1745];
const METLIFE = ["MetLife Stadium, East Rutherford, NJ", 40.8135, -74.0745];
const MAL = ["Mar-a-Lago", 26.677, -80.037];
const row = (time, details, [location_name, latitude, longitude], created_at = "") => ({ event_datetime: `${time}:00+00:00`, event_details: details, location_name, latitude, longitude, created_at });
const at = (rows, clock) => stepAt(walk(rows), clock);

// 12 December 2026, as the schedule has it.
const gameDay = [
  row("2026-12-12T00:00", "TBD: The President arrives East Rutherford, New Jersey", METLIFE),
  row("2026-12-12T08:00", "The President participates in Executive Time", WH),
  row("2026-12-12T11:05", "Out-of-Town Travel Pool Call Time", ANDREWS),
  row("2026-12-12T12:33", "The President departs The White House en route to Joint Base Andrews", WH),
  row("2026-12-12T12:48", "The President arrives at Joint Base Andrews", ANDREWS),
  row("2026-12-12T13:05", "The President departs Joint Base Andrews for Newark Liberty International Airport", ANDREWS),
  row("2026-12-12T13:51", "The President arrives at Newark Liberty International Airport", NEWARK),
  row("2026-12-12T14:27", "The President arrives at MetLife Stadium, East Rutherford, NJ", METLIFE),
  row("2026-12-12T15:00", "The President attends the 127th Army-Navy Football Game", METLIFE),
];

describe("locationAt", () => {
  test("compares Eastern times with Eastern times: at 10:45 AM he is still at the White House", () => {
    expect(locationAt(gameDay, new Date("2026-12-12T15:45:00Z"))).toMatchObject({ status: "at", name: "The White House", since: "2026-12-12T08:00" });
    expect(locationAt(gameDay, new Date("2026-12-12T19:30:00Z"))).toMatchObject({ status: "at", name: METLIFE[0] });
  });

  test("holds on both sides of the daylight saving changes", () => {
    for (const [day, before, after] of [["2026-03-07", "2026-03-08T00:29:00Z", "2026-03-08T00:31:00Z"], ["2026-03-08", "2026-03-08T23:29:00Z", "2026-03-08T23:31:00Z"], ["2026-10-31", "2026-10-31T23:29:00Z", "2026-10-31T23:31:00Z"], ["2026-11-01", "2026-11-02T00:29:00Z", "2026-11-02T00:31:00Z"]]) {
      const rows = [row(`${day}T08:00`, "The President participates in Executive Time", WH), row(`${day}T19:30`, "The President arrives at the National Mall", ["National Mall", 38.8896, -77.023])];
      expect(locationAt(rows, new Date(before)).name).toBe("The White House");
      expect(locationAt(rows, new Date(after)).name).toBe("National Mall");
    }
  });

  test("is unknown without usable rows", () => {
    expect(locationAt([], new Date())).toBeNull();
    expect(whereSentence(null)).toContain("does not say");
  });
});

describe("what counts as evidence", () => {
  test("pool call times, lids, other people's events and undated plans do not move him", () => {
    expect(at(gameDay, "2026-12-12T11:30").name).toBe("The White House");
    expect(at(gameDay, "2026-12-12T00:30")).toBeNull();
    const other = [...gameDay.slice(1, 2), row("2026-12-12T09:00", "The First Lady participates in a Luncheon", MAL), row("2026-12-12T09:30", "White House Press Office: Travel/Photo lid called", MAL)];
    expect(at(other, "2026-12-12T10:00").name).toBe("The White House");
  });

  test("a departure is travel until the arrival, and no longer than a day", () => {
    expect(at(gameDay, "2026-12-12T13:30")).toMatchObject({ status: "traveling", name: "Joint Base Andrews", to: "Newark Liberty International Airport" });
    expect(at(gameDay.slice(0, 6), "2026-12-14T08:00").status).toBe("left");
  });

  test("a plan in another city does not move him before a reported departure", () => {
    const rows = [row("2026-03-01T08:00", "The President participates in Executive Time", MAL), row("2026-03-01T14:00", "The President participates in a Policy Meeting", OVAL), row("2026-03-01T16:00", "The President participates in a Policy Meeting", OVAL)];
    expect(at(rows, "2026-03-01T16:05").name).toBe("Mar-a-Lago");
    // Two days of plans there do: the trip went unreported.
    expect(at([...rows, row("2026-03-02T08:00", "The President participates in Executive Time", WH)], "2026-03-02T09:00").name).toBe("The White House");
  });

  test("a plan he is running late for does not land him early", () => {
    const dalton = ["Dalton Municipal Airport, Dalton, GA", 34.7228, -84.8708];
    const rows = [row("2026-10-16T13:52", "The President departs Joint Base Andrews for Dobbins Air Reserve Base", ANDREWS), row("2026-10-16T14:45", "The President holds a political rally in Dalton, Georgia", dalton), row("2026-10-16T16:16", "The President arrives at Dalton Municipal Airport, Dalton, GA", dalton)];
    expect(at(rows, "2026-10-16T15:00").status).toBe("traveling");
    expect(at(rows, "2026-10-16T16:20").name).toBe(dalton[0]);
  });

  test("a correction in the same minute replaces the earlier row", () => {
    const rows = [row("2026-07-15T14:32", "The President arrives at Joint Base Andrews", ANDREWS, "2026-07-15T19:00"), row("2026-07-15T14:32", "The President arrives at Fort McNair", ["Fort McNair", 38.8683, -77.0161], "2026-07-15T19:30")];
    expect(at(rows, "2026-07-15T15:00").name).toBe("Fort McNair");
  });

  test("a renamed airport without coordinates is still placed", () => {
    const rows = [row("2026-12-12T17:59", "The President departs Newark Liberty International Airport", NEWARK), row("2026-12-12T20:14", "The President arrives", ["President Donald J. Trump International Airport, West Palm Beach, FL", null, null])];
    expect(at(rows, "2026-12-12T20:15")).toMatchObject({ status: "at", lat: 26.6832 });
  });
});

test("no step depends on rows after it", () => {
  for (const clock of ["2026-12-12T09:00", "2026-12-12T12:50", "2026-12-12T13:30", "2026-12-12T14:30"])
    expect(at(gameDay, clock)).toEqual(at(gameDay.filter((r) => r.event_datetime.slice(0, 16) <= clock), clock));
});

test.each([
  ["The President departs Joint Base Andrews for Miami International Airport [5:19 PM Local]", "Miami International Airport"],
  ["The President departs Joint Base Andrews for Joint Base Elmendorf-Richardson, AK, en route to Ninoy-Aquino International Airport, Manila", "Joint Base Elmendorf-Richardson, AK"],
  ["The President departs the White House en route Joint Base Andrews", "Joint Base Andrews"],
  ["The President departs Mar-a-Lago for his golf club", null],
  ["The President departs the Davos Congress Centre", null],
])("destination of %s", (details, to) => expect(destinationOf(details)).toBe(to));

test("sentences read as English", () => {
  const base = { name: "Oval Office", to: null, since: "" };
  expect(whereSentence({ ...base, status: "at" })).toBe("President Trump is at the White House.");
  expect(whereSentence({ ...base, status: "traveling", to: "Joint Base Andrews" })).toBe("President Trump is traveling from the White House to Joint Base Andrews.");
  expect(whereSentence({ ...base, status: "left" })).toBe("President Trump was last reported leaving the White House.");
});
