import { NextResponse, connection } from "next/server";

export async function GET() {
  await connection();
  const apiKey =
    process.env.GOOGLE_MAPS_JS_API_KEY?.trim() ||
    process.env.NEXT_PUBLIC_GOOGLE_MAPS_JS_API_KEY?.trim() ||
    "";
  return NextResponse.json(
    { apiKey },
    { headers: { "Cache-Control": "no-store" } }
  );
}
