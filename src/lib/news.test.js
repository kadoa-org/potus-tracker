import { expect, test } from "bun:test";
import { onePerRelease, readableTitle, sameRelease, sharedTitles } from "./news";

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

test("a title in capitals is set like the others, and no other title changes", () => {
  expect(readableTitle("PROTECTING THE INTEGRITY OF THE SUPPLEMENTAL NUTRITION ASSISTANCE PROGRAM")).toBe("Protecting the Integrity of the Supplemental Nutrition Assistance Program");
  expect(readableTitle("MARTIN LUTHER KING, JR., FEDERAL HOLIDAY, 2026")).toBe("Martin Luther King, Jr., Federal Holiday, 2026");
  expect(readableTitle("PROTECTING THE EXECUTIVE’S PRIVILEGES IN U.S. AI AND FOREIGN-OWNED FIRMS")).toBe("Protecting the Executive’s Privileges in U.S. AI and Foreign-Owned Firms");
  expect(readableTitle("ORDER PURSUANT TO SECTION 251A")).toBe("Order Pursuant to Section 251A");
  expect(readableTitle("Statement on NASA and the SNAP Program")).toBe("Statement on NASA and the SNAP Program");
});
