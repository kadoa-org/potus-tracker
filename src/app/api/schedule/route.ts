import { NextResponse } from "next/server";
import { loadSchedule } from "@/lib/scheduleData";

const EDGE_CACHE = { "Cache-Control": "public, s-maxage=120, stale-while-revalidate=300" };

// The last seven days, today and every announced day ahead, newest first. Times are Eastern wall-clock times with a
// +00:00 label, as stored.
export async function GET() {
  try {
    const { events, steps } = await loadSchedule();
    return NextResponse.json({ data: events.reverse(), steps }, { headers: EDGE_CACHE });
  } catch (error) {
    console.error("Error fetching schedule data:", error);
    return NextResponse.json({ error: "Failed to fetch schedule data" }, { status: 500 });
  }
}
