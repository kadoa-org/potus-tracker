// Mock Truth Social posts for the /truth page. Mirrors the shape the
// revamped backend will produce so the UI is exercised without Supabase.
// Gated behind NEXT_PUBLIC_POTUS_MOCK; never used in production builds.
//
//   signal          "high" | "medium" | "low": relevance of the POST only
//   category        enum (see CATEGORY_META in TruthSocial)
//   why_it_matters  one plain sentence
//   entities        [{ type, name }] grounded named entities (people, orgs,
//                    companies, tickers, countries, agencies, places)

const iso = (mins) => new Date(Date.now() - mins * 60_000).toISOString();

export function getMockTruth() {
  return [
    {
      id: "t-1",
      text: "From this point forward, any time the Islamic Republic of Iran shoots at a ship in the Strait of Hormuz, the United States will respond with overwhelming force. Thank you for your attention to this matter!",
      timestamp: iso(75),
      original_post_link: "https://truthsocial.com/@realDonaldTrump",
      signal: "high",
      category: "foreign_policy",
      why_it_matters:
        "A direct military threat over Strait of Hormuz shipping: an escalation and oil-market risk, not rhetoric.",
      sentiment: "negative",
      entities: [
        { type: "country", name: "Iran" },
        { type: "place", name: "Strait of Hormuz" },
      ],
      isMedia: false,
    },
    {
      id: "t-2",
      text: "I am imposing an ADDITIONAL 50% TARIFF on Canadian dairy, effective August 19th, to offset their unfair treatment of American farmers. Canada has taken advantage of us for FAR too long!",
      timestamp: iso(140),
      original_post_link: "https://truthsocial.com/@realDonaldTrump",
      signal: "high",
      category: "market_moving",
      why_it_matters: "A concrete tariff action with a date that moves trade policy and hits dairy and ag markets.",
      sentiment: "negative",
      entities: [{ type: "country", name: "Canada" }],
      isMedia: false,
    },
    {
      id: "t-3",
      text: "I have directed the Treasury and Commerce Departments to review all semiconductor imports for national security implications. A decision will be announced shortly.",
      timestamp: iso(220),
      original_post_link: "https://truthsocial.com/@realDonaldTrump",
      signal: "medium",
      category: "policy_action",
      why_it_matters: "Signals imminent action on chip tariffs: a heads-up that a market-moving decision is coming.",
      sentiment: "neutral",
      entities: [
        { type: "agency", name: "Treasury Department" },
        { type: "agency", name: "Commerce Department" },
      ],
      isMedia: false,
    },
    {
      id: "t-4",
      text: "The Fed must CUT RATES. Inflation is DEAD and we are being held back by people who have no idea what they are doing!",
      timestamp: iso(300),
      original_post_link: "https://truthsocial.com/@realDonaldTrump",
      signal: "medium",
      category: "market_moving",
      why_it_matters: "Renewed pressure on the Fed ahead of the rate decision. Bond and rates traders watch this.",
      sentiment: "negative",
      entities: [{ type: "agency", name: "Federal Reserve" }],
      isMedia: false,
    },
    {
      id: "t-5",
      text: "Heading to Dover Air Force Base to HONOR OUR HEROES. God bless our troops! President DJT",
      timestamp: iso(360),
      original_post_link: "https://truthsocial.com/@realDonaldTrump",
      signal: "medium",
      category: "other",
      why_it_matters: "Confirms a same-day travel and schedule change, useful for whereabouts, not policy.",
      sentiment: "positive",
      entities: [{ type: "place", name: "Dover Air Force Base" }],
      isMedia: false,
    },
    {
      id: "t-6",
      text: "MAGA CANDIDATES WON EVERYTHING LAST NIGHT IN ARIZONA, A COMPLETE SWEEP!!! The Radical Left is in total disarray. CONGRATULATIONS TO ALL!",
      timestamp: iso(440),
      original_post_link: "https://truthsocial.com/@realDonaldTrump",
      signal: "low",
      category: "campaign",
      why_it_matters: "Campaign commentary on election results, with no action or policy signal.",
      sentiment: "positive",
      entities: [{ type: "place", name: "Arizona" }],
      isMedia: false,
    },
    {
      id: "t-7",
      text: "A Crooked Election System! SAVE AMERICA!!!",
      timestamp: iso(520),
      original_post_link: "https://truthsocial.com/@realDonaldTrump",
      signal: "low",
      category: "campaign",
      why_it_matters: "General campaign slogan: high volume, low information.",
      sentiment: "negative",
      entities: [],
      isMedia: false,
    },
    {
      id: "t-8",
      text: "",
      timestamp: iso(600),
      original_post_link: "https://truthsocial.com/@realDonaldTrump",
      signal: "low",
      category: "other",
      why_it_matters: "Media-only repost with no text and no informational content.",
      sentiment: "neutral",
      entities: [],
      isMedia: true,
    },
  ];
}
