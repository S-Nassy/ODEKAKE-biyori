import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

type Mode = "transit" | "walk" | "car" | "bicycle";

const modes: Record<Mode, { label: string; speed: number; googleMode: string }> = {
  transit: { label: "電車・バス", speed: 28, googleMode: "transit" },
  walk: { label: "徒歩", speed: 4.8, googleMode: "walking" },
  car: { label: "車", speed: 35, googleMode: "driving" },
  bicycle: { label: "自転車", speed: 15, googleMode: "bicycling" },
};

function distanceKm(lat1: number, lng1: number, lat2: number, lng2: number) {
  const rad = (value: number) => value * Math.PI / 180;
  const dLat = rad(lat2 - lat1);
  const dLng = rad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export async function GET(request: NextRequest) {
  try {
    const originLat = Number(request.nextUrl.searchParams.get("originLat"));
    const originLng = Number(request.nextUrl.searchParams.get("originLng"));
    const origin = request.nextUrl.searchParams.get("origin") || "出発地";
    const destination = request.nextUrl.searchParams.get("destination")?.trim();
    const modeKey = request.nextUrl.searchParams.get("mode") as Mode;
    const mode = modes[modeKey] || modes.transit;
    if (!Number.isFinite(originLat) || !Number.isFinite(originLng) || !destination) throw new Error("出発地または目的地を確認してください");

    const geocodeUrl = new URL("https://nominatim.openstreetmap.org/search");
    geocodeUrl.searchParams.set("q", destination);
    geocodeUrl.searchParams.set("format", "jsonv2");
    geocodeUrl.searchParams.set("limit", "1");
    geocodeUrl.searchParams.set("countrycodes", "jp");
    const geocodeResponse = await fetch(geocodeUrl, { signal: AbortSignal.timeout(8000), headers: { "user-agent": "ODEKAKE-biyori/1.0 (travel planner)" } });
    const places = await geocodeResponse.json() as Array<{ lat: string; lon: string }>;
    if (!geocodeResponse.ok || !places[0]) throw new Error("目的地が見つかりませんでした。スポット名やエリアを詳しく入力してください");

    const lat = Number(places[0].lat);
    const lng = Number(places[0].lon);
    const directDistance = distanceKm(originLat, originLng, lat, lng);
    const routeFactor = modeKey === "walk" ? 1.18 : modeKey === "bicycle" ? 1.22 : 1.3;
    const distance = Math.max(0.1, directDistance * routeFactor);
    const extraMinutes = modeKey === "transit" ? 10 : modeKey === "car" ? 5 : 0;
    const minutes = Math.max(1, Math.round(distance / mode.speed * 60 + extraMinutes));
    const directions = new URL("https://www.google.com/maps/dir/");
    directions.searchParams.set("api", "1");
    directions.searchParams.set("origin", origin);
    directions.searchParams.set("destination", destination);
    directions.searchParams.set("travelmode", mode.googleMode);

    return NextResponse.json({
      transport: mode.label,
      travelTime: `目安 約${minutes}分`,
      distance: distance < 1 ? `目安 約${Math.round(distance * 1000)}m` : `目安 約${distance.toFixed(1)}km`,
      route: modeKey === "transit" ? "Googleマップで最適な路線を確認" : `${mode.label}ルート`,
      station: modeKey === "transit" ? `${origin} → ${destination}` : "",
      walk: modeKey === "walk" ? `徒歩約${minutes}分` : "",
      directionsUrl: directions.href,
      lat,
      lng,
    });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "交通手段を検索できませんでした" }, { status: 400 });
  }
}
