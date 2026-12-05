import { NextResponse } from "next/server";

export async function GET() {
  const apiKey =
    process.env.GOOGLE_MAPS_JS_API_KEY?.trim() ||
    process.env.NEXT_PUBLIC_GOOGLE_MAPS_JS_API_KEY?.trim() ||
    "";
  return NextResponse.json({ apiKey });
}
