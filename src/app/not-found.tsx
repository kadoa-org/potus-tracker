import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Page not found | POTUS Tracker",
  description: "This page does not exist on the POTUS Tracker.",
  robots: { index: false, follow: true },
};

const LINKS = [
  ["/", "Where President Trump is today"],
  ["/schedule", "His public schedule"],
  ["/truth", "Truth Social posts"],
  ["/whitehouse", "White House releases"],
  ["/insights", "Insights"],
];

export default function NotFound() {
  return (
    <main>
      <h1 className="dk-h1">Page not found</h1>
      <p className="lede">Check the address, or go to one of these pages.</p>
      <ul className="mt-6 list-disc pl-5">
        {LINKS.map(([href, label]) => (
          <li key={href} className="mb-2">
            <Link href={href} className="dk-link">
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
