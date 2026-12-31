import type { LocationInfo } from "./types";

export interface GazetteerEntry {
  kelurahan: string;
  kecamatan: string;
  city: "Kota Tangerang" | "Kabupaten Tangerang" | "Tangerang Selatan";
  lat: number;
  lng: number;
  aliases: string[];
  kind: "kelurahan" | "area";
}

// Approximate centroids for Tangerang Raya; pins are a starting point for volunteers to confirm.
export const GAZETTEER: GazetteerEntry[] = [
  { kelurahan: "Sukasari", kecamatan: "Tangerang", city: "Kota Tangerang", lat: -6.1783, lng: 106.6256, aliases: ["sukasari", "stasiun tangerang"], kind: "kelurahan" },
  { kelurahan: "Cikokol", kecamatan: "Tangerang", city: "Kota Tangerang", lat: -6.185, lng: 106.634, aliases: ["cikokol"], kind: "kelurahan" },
  { kelurahan: "Kelapa Indah", kecamatan: "Tangerang", city: "Kota Tangerang", lat: -6.1835, lng: 106.6415, aliases: ["kelapa indah"], kind: "kelurahan" },
  { kelurahan: "Tanah Tinggi", kecamatan: "Tangerang", city: "Kota Tangerang", lat: -6.176, lng: 106.643, aliases: ["tanah tinggi"], kind: "kelurahan" },
  { kelurahan: "Bugel", kecamatan: "Karawaci", city: "Kota Tangerang", lat: -6.1885, lng: 106.612, aliases: ["bugel"], kind: "kelurahan" },
  { kelurahan: "Karawaci", kecamatan: "Karawaci", city: "Kota Tangerang", lat: -6.198, lng: 106.618, aliases: ["karawaci"], kind: "kelurahan" },
  { kelurahan: "Cipondoh", kecamatan: "Cipondoh", city: "Kota Tangerang", lat: -6.186, lng: 106.674, aliases: ["cipondoh"], kind: "kelurahan" },
  { kelurahan: "Gondrong", kecamatan: "Cipondoh", city: "Kota Tangerang", lat: -6.196, lng: 106.69, aliases: ["gondrong"], kind: "kelurahan" },
  { kelurahan: "Ciledug", kecamatan: "Ciledug", city: "Kota Tangerang", lat: -6.232, lng: 106.708, aliases: ["ciledug"], kind: "area" },
  { kelurahan: "Pinang", kecamatan: "Pinang", city: "Kota Tangerang", lat: -6.226, lng: 106.686, aliases: ["pinang", "alam sutera"], kind: "area" },
  { kelurahan: "Kunciran", kecamatan: "Pinang", city: "Kota Tangerang", lat: -6.214, lng: 106.678, aliases: ["kunciran"], kind: "kelurahan" },
  { kelurahan: "Benda", kecamatan: "Benda", city: "Kota Tangerang", lat: -6.136, lng: 106.657, aliases: ["benda"], kind: "kelurahan" },
  { kelurahan: "Batuceper", kecamatan: "Batuceper", city: "Kota Tangerang", lat: -6.16, lng: 106.66, aliases: ["batuceper", "batu ceper"], kind: "area" },
  { kelurahan: "Neglasari", kecamatan: "Neglasari", city: "Kota Tangerang", lat: -6.143, lng: 106.634, aliases: ["neglasari"], kind: "kelurahan" },
  { kelurahan: "Jatiuwung", kecamatan: "Jatiuwung", city: "Kota Tangerang", lat: -6.19, lng: 106.58, aliases: ["jatiuwung", "jati uwung"], kind: "area" },
  { kelurahan: "Periuk", kecamatan: "Periuk", city: "Kota Tangerang", lat: -6.17, lng: 106.59, aliases: ["periuk"], kind: "kelurahan" },
  { kelurahan: "Cibodas", kecamatan: "Cibodas", city: "Kota Tangerang", lat: -6.2, lng: 106.6, aliases: ["cibodas"], kind: "area" },
  { kelurahan: "Kelapa Dua", kecamatan: "Kelapa Dua", city: "Kabupaten Tangerang", lat: -6.236, lng: 106.607, aliases: ["kelapa dua", "lippo karawaci", "gading serpong"], kind: "area" },
  { kelurahan: "Curug", kecamatan: "Curug", city: "Kabupaten Tangerang", lat: -6.22, lng: 106.57, aliases: ["curug"], kind: "area" },
  { kelurahan: "Cikupa", kecamatan: "Cikupa", city: "Kabupaten Tangerang", lat: -6.25, lng: 106.54, aliases: ["cikupa"], kind: "area" },
  { kelurahan: "Balaraja", kecamatan: "Balaraja", city: "Kabupaten Tangerang", lat: -6.2, lng: 106.47, aliases: ["balaraja"], kind: "area" },
  { kelurahan: "Tigaraksa", kecamatan: "Tigaraksa", city: "Kabupaten Tangerang", lat: -6.25, lng: 106.48, aliases: ["tigaraksa"], kind: "area" },
  { kelurahan: "Pasar Kemis", kecamatan: "Pasar Kemis", city: "Kabupaten Tangerang", lat: -6.18, lng: 106.53, aliases: ["pasar kemis"], kind: "area" },
  { kelurahan: "Rajeg", kecamatan: "Rajeg", city: "Kabupaten Tangerang", lat: -6.15, lng: 106.49, aliases: ["rajeg"], kind: "area" },
  { kelurahan: "Sepatan", kecamatan: "Sepatan", city: "Kabupaten Tangerang", lat: -6.1, lng: 106.58, aliases: ["sepatan"], kind: "area" },
  { kelurahan: "Teluknaga", kecamatan: "Teluknaga", city: "Kabupaten Tangerang", lat: -6.08, lng: 106.64, aliases: ["teluknaga", "teluk naga"], kind: "area" },
  { kelurahan: "Kosambi", kecamatan: "Kosambi", city: "Kabupaten Tangerang", lat: -6.1, lng: 106.7, aliases: ["kosambi"], kind: "kelurahan" },
  { kelurahan: "Pakuhaji", kecamatan: "Pakuhaji", city: "Kabupaten Tangerang", lat: -6.05, lng: 106.6, aliases: ["pakuhaji"], kind: "area" },
  { kelurahan: "Cisauk", kecamatan: "Cisauk", city: "Kabupaten Tangerang", lat: -6.32, lng: 106.64, aliases: ["cisauk"], kind: "area" },
  { kelurahan: "Serpong", kecamatan: "Serpong", city: "Tangerang Selatan", lat: -6.32, lng: 106.665, aliases: ["serpong", "bsd"], kind: "area" },
  { kelurahan: "Serpong Utara", kecamatan: "Serpong Utara", city: "Tangerang Selatan", lat: -6.27, lng: 106.67, aliases: ["serpong utara"], kind: "area" },
  { kelurahan: "Pondok Aren", kecamatan: "Pondok Aren", city: "Tangerang Selatan", lat: -6.26, lng: 106.72, aliases: ["pondok aren", "bintaro"], kind: "area" },
  { kelurahan: "Ciputat", kecamatan: "Ciputat", city: "Tangerang Selatan", lat: -6.31, lng: 106.75, aliases: ["ciputat"], kind: "area" },
  { kelurahan: "Ciputat Timur", kecamatan: "Ciputat Timur", city: "Tangerang Selatan", lat: -6.3, lng: 106.77, aliases: ["ciputat timur"], kind: "area" },
  { kelurahan: "Pamulang", kecamatan: "Pamulang", city: "Tangerang Selatan", lat: -6.34, lng: 106.74, aliases: ["pamulang"], kind: "area" },
  { kelurahan: "Setu", kecamatan: "Setu", city: "Tangerang Selatan", lat: -6.33, lng: 106.68, aliases: ["setu"], kind: "area" },
];

function escapeRegExp(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Longest alias wins so "Lippo Karawaci" resolves to Kelapa Dua, not Karawaci. */
export function findLocation(text: string): { location: LocationInfo; alias: string } | null {
  const hay = text.toLowerCase();
  let best: { entry: GazetteerEntry; alias: string } | null = null;
  for (const entry of GAZETTEER) {
    for (const alias of entry.aliases) {
      const re = new RegExp(`(?<![a-z])${escapeRegExp(alias)}(?![a-z])`, "i");
      if (!re.test(hay)) continue;
      if (!best || alias.length > best.alias.length) best = { entry, alias };
    }
  }
  if (!best) return null;
  const { entry, alias } = best;
  return {
    alias,
    location: {
      kelurahan: entry.kelurahan,
      kecamatan: entry.kecamatan,
      city: entry.city,
      lat: entry.lat,
      lng: entry.lng,
      confidence: entry.kind === "kelurahan" ? 0.9 : 0.72,
    },
  };
}

export function locationFromKelurahan(kelurahan: string, kecamatan: string): LocationInfo | null {
  const e = GAZETTEER.find((x) => x.kelurahan === kelurahan && x.kecamatan === kecamatan);
  if (!e) return null;
  return {
    kelurahan: e.kelurahan,
    kecamatan: e.kecamatan,
    city: e.city,
    lat: e.lat,
    lng: e.lng,
    confidence: 1,
  };
}

export function locationLabel(loc: LocationInfo | null | undefined): string {
  if (!loc) return "Location not confirmed";
  return [loc.kelurahan, loc.kecamatan, loc.city].filter(Boolean).join(", ");
}

export function uniqueLocations() {
  const seen = new Set<string>();
  return GAZETTEER.filter((e) => {
    const key = `${e.kecamatan}|${e.kelurahan}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).sort((a, b) => a.kecamatan.localeCompare(b.kecamatan) || a.kelurahan.localeCompare(b.kelurahan));
}
