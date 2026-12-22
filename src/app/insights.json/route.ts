import { NextResponse } from "next/server";
import { insightsManifest } from "@/lib/insights";

export const dynamic = "force-static";
export const GET = () => NextResponse.json(insightsManifest());
