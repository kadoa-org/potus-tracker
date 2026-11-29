import type { Metadata } from "next";

// A page's Open Graph and Twitter tags, complete. Next merges metadata one key deep: a page that sets `openGraph` at
// all replaces the layout's whole object, image and site name included, so every page builds its tags here instead.
// The images are made by scripts/og-pages.mjs and og-insights.mjs (npm run og) and committed, since Vercel builds
// have no Chrome.
export function share({ url, title, description, image }: { url: string; title: string; description: string; image: string }) {
  const src = `https://www.kadoa.com/potus/og/${image}.png`;
  return {
    openGraph: {
      type: "website",
      locale: "en_US",
      siteName: "POTUS Tracker",
      url,
      title,
      description,
      images: [{ url: src, width: 1200, height: 630, alt: title }],
    },
    twitter: { card: "summary_large_image", title, description, images: [src], creator: "@kadoa" },
  } satisfies Pick<Metadata, "openGraph" | "twitter">;
}
