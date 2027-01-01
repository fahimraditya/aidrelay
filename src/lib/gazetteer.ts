import { REGION_PACKS, type RegionPack, type RegionPlace } from "@/data/regions";
import type { LocationInfo } from "./types";

export interface PlaceOption {
  id: string;
  label: string;
  location: LocationInfo;
}

function escapeRegExp(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalize(s: string): string {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

export function placeToLocation(pack: RegionPack, place: RegionPlace, confidence = place.kind === "area" ? 0.9 : 0.72): LocationInfo {
  return {
    area: place.name,
    district: place.district,
    city: place.city,
    region: pack.regionLabel,
    lat: place.lat,
    lng: place.lng,
    confidence,
    timezone: pack.timezone,
    source: "pack",
  };
}

function cityToLocation(pack: RegionPack): LocationInfo {
  return {
    city: pack.cityLabel,
    region: pack.regionLabel,
    lat: pack.center[0],
    lng: pack.center[1],
    confidence: 0.6,
    timezone: pack.timezone,
    source: "pack",
  };
}

/** Longest alias wins so "Lippo Karawaci" resolves to Kelapa Dua, not Karawaci. */
export function findLocation(text: string, packId?: RegionPack["id"]): { location: LocationInfo; alias: string } | null {
  const hay = text.toLowerCase();
  const packs = packId ? REGION_PACKS.filter((p) => p.id === packId) : REGION_PACKS;
  let best: { pack: RegionPack; place: RegionPlace; alias: string } | null = null;
  for (const pack of packs) {
    for (const place of pack.places) {
      for (const alias of place.aliases) {
        const re = new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegExp(alias)}(?![\\p{L}\\p{N}])`, "iu");
        if (!re.test(hay)) continue;
        if (!best || alias.length > best.alias.length) best = { pack, place, alias };
      }
    }
  }
  if (best) return { alias: best.alias, location: placeToLocation(best.pack, best.place) };
  // City-level fallback: "Kami di Bandung" stays null, "in Mumbai" resolves to the city centre.
  for (const pack of packs) {
    const city = pack.cityLabel;
    const re = new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegExp(city)}(?![\\p{L}\\p{N}])`, "iu");
    if (re.test(hay)) return { alias: city, location: cityToLocation(pack) };
  }
  return null;
}

/**
 * Offline place search over the bundled region packs. Matches place names and
 * aliases, plus the pack's city (e.g. "Mumbai") as a city-level result.
 */
export function searchPackPlaces(query: string, limit = 8): PlaceOption[] {
  const q = normalize(query);
  if (q.length < 2) return [];
  const scored: Array<{ score: number; option: PlaceOption }> = [];
  for (const pack of REGION_PACKS) {
    for (const place of pack.places) {
      const names = [place.name, ...place.aliases].map(normalize);
      let score = 0;
      for (const n of names) {
        if (n === q) score = Math.max(score, 3);
        else if (n.startsWith(q)) score = Math.max(score, 2);
        else if (n.includes(q)) score = Math.max(score, 1);
      }
      if (!score) continue;
      const location = placeToLocation(pack, place);
      scored.push({ score, option: { id: `${pack.id}:${place.name}`, label: locationLabel(location), location } });
    }
    const city = normalize(pack.cityLabel);
    if (q.length >= 3 && (city.startsWith(q) || q.startsWith(city) || normalize(pack.label).includes(q))) {
      const location = cityToLocation(pack);
      scored.push({ score: city === q ? 4 : 2, option: { id: `${pack.id}:city`, label: locationLabel(location), location } });
    }
  }
  return scored
    .sort((a, b) => b.score - a.score || a.option.label.localeCompare(b.option.label))
    .slice(0, limit)
    .map((s) => s.option);
}

export function locationLabel(loc: LocationInfo | null | undefined): string {
  if (!loc) return "Location not confirmed";
  const parts = [loc.area, loc.district, loc.city, loc.region].filter((p): p is string => Boolean(p && p.trim()));
  const unique = parts.filter((p, i) => parts.indexOf(p) === i);
  return unique.length ? unique.join(", ") : `${loc.lat.toFixed(3)}, ${loc.lng.toFixed(3)}`;
}
