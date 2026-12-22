import { expect, test } from "bun:test";
import { onePerRelease, sameRelease, sharedTitles } from "./news";

const title = "RENAMING GEOGRAPHIC FEATURES IN CALIFORNIA";
const body = "By the authority vested in me as President by the Constitution and the laws of the United States of America it is hereby ordered ".repeat(4);
const release = (id, content, over = {}) => ({ id, title, date: "2026-12-04T00:00:00+00:00", content, ...over });

test("the same order published again with its number is one release, and the numbered text stays", () => {
  const rows = [release("a", body), release("b", `Executive Order 14438 ${body}`)];
  expect(onePerRelease(rows).map((r) => r.id)).toEqual(["b"]);
  expect(sharedTitles(rows)).toEqual(["a", "b"]);
});

test("different releases that share a title and date stay apart", () => {
  const permit = (year) => `${body} permit of ${year} for the pipeline`;
  expect(sameRelease(release("a", permit("June 1994")), release("b", permit("July 1998")))).toBe(false);
  expect(sameRelease(release("a", body), release("b", `${body} ${"nominee ".repeat(200)}`))).toBe(false);
  expect(sameRelease(release("a", body), release("b", body, { date: "2026-12-05" }))).toBe(false);
  expect(sameRelease(release("a", ""), release("b", ""))).toBe(false);
});
