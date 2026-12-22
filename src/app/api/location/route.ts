import { NextResponse } from "next/server";
import { loadSchedule } from "@/lib/scheduleData";

// Cached for a minute only: the answer changes when he leaves or arrives.
const EDGE_CACHE = { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=60" };

// `time` is the Eastern wall-clock time of the last event that places him there; `asOf` the time of this answer.
export async function GET() {
  try {
    const { location, clock } = await loadSchedule();
    const data = location && {
      lat: location.lat,
      lon: location.lon,
      time: location.since,
      asOf: clock,
      timeZone: "America/New_York",
      locationName: location.name,
      status: location.status,
      to: location.to,
    };
    return NextResponse.json({ data }, { headers: EDGE_CACHE });
  } catch (error) {
    console.error("Error fetching location data:", error);
    return NextResponse.json({ error: "Failed to fetch location data" }, { status: 500 });
  }
}
