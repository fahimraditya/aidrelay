import { NextResponse } from "next/server";
import { mapNominatimReverse, mapNominatimSearch } from "@/lib/geocode";

// shortcut: in-memory per-instance cache; move to a shared KV if geocoding traffic outgrows a demo.
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const CACHE_MAX = 300;
const cache = new Map<string, { at: number; value: unknown }>();

function cached(key: string): unknown | undefined {
  const hit = cache.get(key);
  if (!hit) return undefined;
  if (Date.now() - hit.at > CACHE_TTL_MS) {
    cache.delete(key);
    return undefined;
  }
  return hit.value;
}

function remember(key: string, value: unknown) {
  if (cache.size >= CACHE_MAX) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(key, { at: Date.now(), value });
}

const NOMINATIM = "https://nominatim.openstreetmap.org";
const HEADERS = {
  "User-Agent": "AidRelay/0.1 (flood-relief triage demo; https://aidrelay.vercel.app)",
  "Accept-Language": "en",
};

async function nominatim(path: string): Promise<unknown> {
  const res = await fetch(`${NOMINATIM}${path}`, { headers: HEADERS, signal: AbortSignal.timeout(6000), cache: "no-store" });
  if (!res.ok) throw new Error(`Geocoder returned ${res.status}`);
  return res.json();
}

export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const q = params.get("q")?.trim();
  const latRaw = params.get("lat");
  const lngRaw = params.get("lng");

  try {
    if (q) {
      if (q.length < 2 || q.length > 120) return NextResponse.json({ results: [], reason: "Search needs 2–120 characters" }, { status: 400 });
      const key = `s:${q.toLowerCase()}`;
      let results = cached(key);
      if (!results) {
        const raw = await nominatim(`/search?format=jsonv2&addressdetails=1&limit=5&q=${encodeURIComponent(q)}`);
        results = mapNominatimSearch(raw);
        remember(key, results);
      }
      return NextResponse.json({ results });
    }

    const lat = Number(latRaw);
    const lng = Number(lngRaw);
    if (latRaw !== null && lngRaw !== null && Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
      const key = `r:${lat.toFixed(4)},${lng.toFixed(4)}`;
      let result = cached(key);
      if (!result) {
        const raw = await nominatim(`/reverse?format=jsonv2&addressdetails=1&zoom=16&lat=${lat}&lon=${lng}`);
        result = mapNominatimReverse(raw, lat, lng);
        remember(key, result);
      }
      return NextResponse.json({ result });
    }
    return NextResponse.json({ error: "Provide q or lat and lng" }, { status: 400 });
  } catch {
    // No chat content ever reaches this route; only place queries or coordinates.
    return NextResponse.json({ results: [], result: null, reason: "Place search is unavailable right now" }, { status: 502 });
  }
}
