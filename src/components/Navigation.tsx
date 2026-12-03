"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AlertModal } from "@/components/AlertModal";
import { GitHubButton, NavBar, PhaseBanner, SiteHeader } from "@/kit";
import { INSIGHTS } from "@/lib/insights";

// The newest insight with a banner message, announced under the navigation on every other page until its date.
const ANNOUNCE = INSIGHTS.find((i) => i.announce);

const navItems = [
  { href: "/", label: "Today" },
  { href: "/schedule", label: "Schedule" },
  { href: "/truth", label: "Truth Social" },
  { href: "/whitehouse", label: "White House" },
  { href: "/insights", label: "Insights", section: true },
  { href: "/about", label: "About the data", end: true },
];

// Kit chrome passes both `href` and its `to` alias to LinkComponent; strip
// `to` so it never lands on the DOM.
const NavLink = ({ to: _to, ...props }: { to?: string; [key: string]: unknown }) => (
  <Link {...(props as React.ComponentProps<typeof Link>)} />
);

export function Navigation() {
  const pathname = usePathname();

  // Insights is a section: its index and every insight page under it mark the tab.
  const isActive = (path: string, section = false) => pathname === path || (section && pathname.startsWith(`${path}/`));

  return (
    <>
      <SiteHeader
        brand={
          <>
            <img className="dk-brand-logo" src="/potus/favicon.svg" alt="" width={22} height={22} />
            <span className="dk-brand-name">POTUS Tracker</span>
          </>
        }
        LinkComponent={NavLink}
        brandSuffix={
          <a href="https://www.kadoa.com" target="_blank" rel="noreferrer" className="dk-header-link">
            by Kadoa
          </a>
        }
        right={
          <span style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <GitHubButton repo="kadoa-org/potus-tracker" />
            <AlertModal />
          </span>
        }
      />
      <NavBar
        LinkComponent={NavLink}
        collapse
        items={navItems.map((it) => ({ href: it.href, label: it.label, end: it.end, active: isActive(it.href, "section" in it) }))}
      />
      {/* w-full: the layout is a flex column, where the banner's centred container would shrink to its text (see layout.tsx) */}
      {ANNOUNCE && pathname !== `/insights/${ANNOUNCE.slug}` && new Date().toISOString().slice(0, 10) <= ANNOUNCE.announce.until && (
        <div className="w-full">
          <PhaseBanner tag="New" label="Insight:" href={`/insights/${ANNOUNCE.slug}`} LinkComponent={NavLink}>
            {ANNOUNCE.announce.text}
          </PhaseBanner>
        </div>
      )}
    </>
  );
}
