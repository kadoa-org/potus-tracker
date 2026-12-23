import { expect, test } from "bun:test";
import { existsSync } from "node:fs";
import { articleLd, INSIGHTS, insightsManifest } from "./insights";

test("every insight has dates, a format, a preview image and search texts that are not cut off", () => {
  for (const i of INSIGHTS) {
    expect(i.published).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(["research", "chart"]).toContain(i.format);
    expect(existsSync(`${import.meta.dir}/../../public/og/${i.slug}.png`)).toBe(true);
    expect(i.seoTitle.length).toBeLessThanOrEqual(60);
    expect(i.seoDescription.length).toBeLessThanOrEqual(155);
    expect(articleLd(i).datePublished).toBe(i.published);
  }
});

test("the manifest lists the articles this site is the canonical home of", () => {
  const { version, items } = insightsManifest();
  expect(version).toBe(1);
  expect(items.map((i) => i.slug)).toEqual(["job-growth-by-president", "presidents-golf", "executive-orders", "travel-map"]);
  for (const i of items) expect(i.url).toStartWith("https://www.kadoa.com/potus/");
});
