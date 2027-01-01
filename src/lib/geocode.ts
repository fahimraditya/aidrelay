import { locationLabel, searchPackPlaces, type PlaceOption } from "./gazetteer";
import type { LocationInfo } from "./types";

export interface GeocodePlace extends PlaceOption {
  online: boolean;
}

interface NominatimAddress {
  neighbourhood?: string;
  suburb?: string;
  quarter?: string;
  residential?: string;
  village?: string;
  hamlet?: string;
  city_district?: string;
  district?: string;
  borough?: string;
  county?: string;
  city?: string;
  town?: string;
  municipality?: string;
  state?: string;
  country?: string;
}

interface NominatimItem {
  place_id?: number;
  display_name?: string;
  name?: string;
  lat?: string;
  lon?: string;
  address?: NominatimAddress;
}

function toLocation(item: NominatimItem, confidence: number, source: LocationInfo["source"]): LocationInfo | null {
  const lat = Number(item.lat);
  const lng = Number(item.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  const a = item.address ?? {};
  const area = a.neighbourhood ?? a.suburb ?? a.quarter ?? a.residential ?? a.hamlet ?? a.village ?? undefined;
  const district = a.city_district ?? a.district ?? a.borough ?? a.county ?? undefined;
  const city = a.city ?? a.town ?? a.municipality ?? a.village ?? a.hamlet ?? a.county ?? undefined;
  const region = [a.state, a.country].filter(Boolean).join(", ") || undefined;
  return {
    ...(area ? { area } : {}),
    ...(district ? { district } : {}),
    ...(city ? { city } : {}),
    ...(region ? { region } : {}),
    lat,
    lng,
    confidence,
    source,
  };
}

/** Maps Nominatim search JSON to place options; tolerates missing or odd fields. */
export function mapNominatimSearch(raw: unknown): PlaceOption[] {
  if (!Array.isArray(raw)) return [];
  const out: PlaceOption[] = [];
  for (const entry of raw.slice(0, 6)) {
    if (!entry || typeof entry !== "object") continue;
    const item = entry as NominatimItem;
    const location = toLocation(item, 0.7, "search");
    if (!location) continue;
    if (!location.area && !location.city) location.area = item.name ?? item.display_name?.split(",")[0]?.trim();
    out.push({ id: `osm:${item.place_id ?? out.length}`, label: locationLabel(location), location });
  }
  return out;
}

/** Maps a Nominatim reverse result to a pin location (falls back to raw coordinates). */
export function mapNominatimReverse(raw: unknown, lat: number, lng: number): LocationInfo {
  const fallback: LocationInfo = { lat, lng, confidence: 0.8, source: "pin" };
  if (!raw || typeof raw !== "object") return fallback;
  const item = raw as NominatimItem;
  const location = toLocation({ ...item, lat: String(lat), lon: String(lng) }, 0.85, "pin");
  if (!location || (!location.area && !location.city)) return fallback;
  return location;
}

/**
 * Place search that always works offline: bundled region packs answer first,
 * then OpenStreetMap (via /api/geocode) adds anything else when reachable.
 */
export async function searchPlaces(query: string, fetchImpl: typeof fetch = fetch): Promise<{ places: GeocodePlace[]; online: boolean }> {
  const local = searchPackPlaces(query).map((p) => ({ ...p, online: false }));
  let remote: GeocodePlace[] = [];
  let online = false;
  try {
    const res = await fetchImpl(`/api/geocode?q=${encodeURIComponent(query)}`);
    if (res.ok) {
      const data = (await res.json()) as { results?: unknown };
      remote = mapNominatimSearch(data.results).map((p) => ({ ...p, online: true }));
      online = true;
    }
  } catch {
    // Offline or proxy unavailable: bundle results (if any) are still returned.
  }
  const seen = new Set<string>();
  const places = [...local, ...remote].filter((p) => {
    const key = `${p.location.lat.toFixed(2)},${p.location.lng.toFixed(2)}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return { places, online };
}

/** Turns map coordinates into a named location when the geocoder is reachable. */
export async function reversePlace(lat: number, lng: number, fetchImpl: typeof fetch = fetch): Promise<{ location: LocationInfo; online: boolean }> {
  try {
    const res = await fetchImpl(`/api/geocode?lat=${lat.toFixed(5)}&lng=${lng.toFixed(5)}`);
    if (res.ok) {
      const data = (await res.json()) as { result?: unknown };
      return { location: mapNominatimReverse(data.result, lat, lng), online: true };
    }
  } catch {
    // Fall through to a coordinate-only pin.
  }
  return { location: { lat, lng, confidence: 0.8, source: "pin" }, online: false };
}
