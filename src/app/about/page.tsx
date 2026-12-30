import type { Metadata } from "next";
import { AboutPage as KitAboutPage } from "@/kit";
import { share } from "@/lib/share";

export const metadata: Metadata = {
  title: "About the Data | POTUS Tracker",
  description:
    "Where the POTUS Tracker gets its data: White House actions, Truth Social posts rated by impact and the president's public schedule.",
  alternates: { canonical: "https://www.kadoa.com/potus/about" },
  ...share({
    url: "https://www.kadoa.com/potus/about",
    title: "About the Data | POTUS Tracker",
    description: "White House actions, Truth Social posts scored by impact, and the president's public schedule, collected with Kadoa.",
    image: "home",
  }),
};

const REPO = "https://github.com/kadoa-org/potus-tracker";

// The root layout already wraps every page in .dk-container, so the page renders the kit component directly.
export default function AboutPage() {
  return (
    <KitAboutPage
      dataset="potus"
      lede="White House actions, Trump's Truth Social posts and the president's public schedule, in one live record."
      sources={[
        { name: "White House", href: "https://www.whitehouse.gov/news/", what: "News, executive orders and other actions" },
        { name: "Trump's Truth", href: "https://www.trumpstruth.org/", what: "Archive of Truth Social posts" },
        { name: "Factbase", href: "https://rollcall.com/factbase/trump/topic/calendar/", what: "The president's public schedule" },
        { name: "Federal Register", href: "https://www.federalregister.gov/presidential-documents/executive-orders", what: "The number of executive orders" },
        { name: "VoteHub", href: "https://votehub.com/polls/api/", what: "The approval rating average (CC BY 4.0)" },
      ]}
      steps={[
        { title: "Monitor", text: "Kadoa checks the White House, Truth Social and the public schedule for new items." },
        { title: "Extract", text: "It pulls out each action, post and event with its date and link." },
        { title: "Enrich", text: "AI summarizes each action, rates each post's impact and places each event on the map." },
        { title: "Link", text: "Every item links back to its original source." },
      ]}
      methods={[
        {
          title: "Limits",
          body: [
            "New items can take a while to appear.",
            "White House releases are presidential actions only: orders, proclamations, memoranda and nominations. Articles, fact sheets and remarks are not included.",
            "The schedule lists only public events, and some have no time.",
            "Summaries, impact ratings and locations come from AI and can be wrong. Check the linked source.",
          ],
        },
        {
          title: "Impact ratings",
          body: [
            "Each Truth Social post is rated high, medium or low by its real-world effect, not its tone.",
            "High is a concrete action or a statement that moves markets or foreign relations now, such as a tariff with terms or a firing. Medium is a credible sign of coming action or real policy comment. Low covers campaign posts, praise, attacks and reposts.",
          ],
        },
        {
          title: "Front page figures",
          body: [
            "The approval rating is VoteHub's average of national polls, rounded. Other averages differ by a few points.",
            "Executive orders are the Federal Register's count since January 20, 2025, plus orders the White House has released that are not published there yet.",
          ],
        },
        {
          title: "Travel map",
          body: [
            "A stop is named after the place he spent the most time at. A flight is a move of more than 80 km between two stops.",
            "A night is where he was at 4am Eastern the next morning, or where he landed if he was in the air. The map covers the last 365 nights.",
          ],
        },
        {
          title: "Current location",
          body: [
            "The latest arrival, departure or event on his public schedule that has already started, in Eastern time. Plans at another city count only after a reported departure.",
            "Unannounced trips appear once the press pool reports them, often a few hours later.",
          ],
        },
      ]}
      corrections={
        <>
          Found an error? <a href={`${REPO}/issues`}>Open an issue on GitHub</a>.
        </>
      }
    />
  );
}
