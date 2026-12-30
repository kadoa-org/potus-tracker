import { expect, test } from "bun:test";
import { daysLeft, latestApproval, mainClause, orderFigures } from "./figures";

test("days left run to 20 January 2029", () => {
  expect(daysLeft("2026-12-30")).toBe(752);
  expect(daysLeft("2029-01-20")).toBe(0);
  expect(daysLeft("2029-02-01")).toBe(0);
});

test("orders the Federal Register has not published yet are added once", () => {
  const register = { total: 299, dates: ["2026-12-11", "2026-12-10", "2026-11-20"] };
  const releases = [{ date: "2026-12-23T00:00:00+00:00" }, { date: "2026-12-11T00:00:00+00:00" }, { date: "2026-10-22T00:00:00+00:00" }];
  expect(orderFigures(register, releases, "2026-12-30")).toEqual({ total: 300, month: 3 });
});

test("the approval rating is the newest day, and an empty answer is an error", () => {
  const day = (approve, disapprove) => ({ approve: { average: approve }, disapprove: { average: disapprove } });
  expect(latestApproval({ "2026-12-29": day(36.2, 61.2), "2026-12-28": day(36.5, 61) })).toEqual({ day: "2026-12-29", approve: 36, disapprove: 61 });
  expect(() => latestApproval({})).toThrow();
});

test("a summary keeps its main clause", () => {
  expect(mainClause("President Trump announced a Russia-Ukraine prisoner swap and New Year's ceasefire, signaling potential diplomatic momentum toward ending the war.")).toBe(
    "President Trump announced a Russia-Ukraine prisoner swap and New Year's ceasefire",
  );
  expect(mainClause("Enacting the farm bill sets federal agricultural subsidies, food assistance funding, and rural policy for the coming years.")).toBe(
    "Enacting the farm bill sets federal agricultural subsidies, food assistance funding, and rural policy for the coming years",
  );
  expect(mainClause("The order covers fourteen federal agencies and their staff, including the FBI.")).toBe("The order covers fourteen federal agencies and their staff, including the FBI");
});
