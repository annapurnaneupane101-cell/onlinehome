import { NextRequest, NextResponse } from "next/server";
import { syncAllRoomSewaDataToSupabaseAction } from "@/lib/jobsewa/roomsewa";

export async function GET(request: NextRequest) {
  const force = request.nextUrl.searchParams.get("force") === "true";
  const result = await syncAllRoomSewaDataToSupabaseAction({ force });
  return NextResponse.json(result);
}

export async function POST(request: NextRequest) {
  const force = request.nextUrl.searchParams.get("force") === "true";
  const result = await syncAllRoomSewaDataToSupabaseAction({ force });
  return NextResponse.json(result);
}

