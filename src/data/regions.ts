/**
 * Bundled region packs: a small, offline gazetteer so triage works with no
 * network. Places outside these packs are resolved online (OpenStreetMap) or
 * by dropping a pin on the map; a missing place never blocks triage.
 */

export interface RegionPlace {
  name: string;
  district?: string;
  city: string;
  lat: number;
  lng: number;
  aliases: string[];
  kind: "area" | "landmark";
}

export interface RegionPack {
  id: "tangerang" | "mumbai" | "valencia";
  label: string;
  cityLabel: string;
  regionLabel: string;
  center: [number, number];
  zoom: number;
  timezone: string;
  places: RegionPlace[];
}

const TANGERANG: RegionPlace[] = [
  { name: "Sukasari", district: "Tangerang", city: "Kota Tangerang", lat: -6.1783, lng: 106.6256, aliases: ["sukasari", "stasiun tangerang"], kind: "area" },
  { name: "Cikokol", district: "Tangerang", city: "Kota Tangerang", lat: -6.185, lng: 106.634, aliases: ["cikokol"], kind: "area" },
  { name: "Kelapa Indah", district: "Tangerang", city: "Kota Tangerang", lat: -6.1835, lng: 106.6415, aliases: ["kelapa indah"], kind: "area" },
  { name: "Tanah Tinggi", district: "Tangerang", city: "Kota Tangerang", lat: -6.176, lng: 106.643, aliases: ["tanah tinggi"], kind: "area" },
  { name: "Bugel", district: "Karawaci", city: "Kota Tangerang", lat: -6.1885, lng: 106.612, aliases: ["bugel"], kind: "area" },
  { name: "Karawaci", district: "Karawaci", city: "Kota Tangerang", lat: -6.198, lng: 106.618, aliases: ["karawaci"], kind: "area" },
  { name: "Cipondoh", district: "Cipondoh", city: "Kota Tangerang", lat: -6.186, lng: 106.674, aliases: ["cipondoh"], kind: "area" },
  { name: "Gondrong", district: "Cipondoh", city: "Kota Tangerang", lat: -6.196, lng: 106.69, aliases: ["gondrong"], kind: "area" },
  { name: "Ciledug", district: "Ciledug", city: "Kota Tangerang", lat: -6.232, lng: 106.708, aliases: ["ciledug"], kind: "area" },
  { name: "Pinang", district: "Pinang", city: "Kota Tangerang", lat: -6.226, lng: 106.686, aliases: ["pinang", "alam sutera"], kind: "area" },
  { name: "Kunciran", district: "Pinang", city: "Kota Tangerang", lat: -6.214, lng: 106.678, aliases: ["kunciran"], kind: "area" },
  { name: "Benda", district: "Benda", city: "Kota Tangerang", lat: -6.136, lng: 106.657, aliases: ["benda"], kind: "area" },
  { name: "Batuceper", district: "Batuceper", city: "Kota Tangerang", lat: -6.16, lng: 106.66, aliases: ["batuceper", "batu ceper"], kind: "area" },
  { name: "Neglasari", district: "Neglasari", city: "Kota Tangerang", lat: -6.143, lng: 106.634, aliases: ["neglasari"], kind: "area" },
  { name: "Jatiuwung", district: "Jatiuwung", city: "Kota Tangerang", lat: -6.19, lng: 106.58, aliases: ["jatiuwung", "jati uwung"], kind: "area" },
  { name: "Periuk", district: "Periuk", city: "Kota Tangerang", lat: -6.17, lng: 106.59, aliases: ["periuk"], kind: "area" },
  { name: "Cibodas", district: "Cibodas", city: "Kota Tangerang", lat: -6.2, lng: 106.6, aliases: ["cibodas"], kind: "area" },
  { name: "Kelapa Dua", district: "Kelapa Dua", city: "Kabupaten Tangerang", lat: -6.236, lng: 106.607, aliases: ["kelapa dua", "lippo karawaci", "gading serpong"], kind: "area" },
  { name: "Curug", district: "Curug", city: "Kabupaten Tangerang", lat: -6.22, lng: 106.57, aliases: ["curug"], kind: "area" },
  { name: "Cikupa", district: "Cikupa", city: "Kabupaten Tangerang", lat: -6.25, lng: 106.54, aliases: ["cikupa"], kind: "area" },
  { name: "Balaraja", district: "Balaraja", city: "Kabupaten Tangerang", lat: -6.2, lng: 106.47, aliases: ["balaraja"], kind: "area" },
  { name: "Tigaraksa", district: "Tigaraksa", city: "Kabupaten Tangerang", lat: -6.25, lng: 106.48, aliases: ["tigaraksa"], kind: "area" },
  { name: "Pasar Kemis", district: "Pasar Kemis", city: "Kabupaten Tangerang", lat: -6.18, lng: 106.53, aliases: ["pasar kemis"], kind: "area" },
  { name: "Rajeg", district: "Rajeg", city: "Kabupaten Tangerang", lat: -6.15, lng: 106.49, aliases: ["rajeg"], kind: "area" },
  { name: "Sepatan", district: "Sepatan", city: "Kabupaten Tangerang", lat: -6.1, lng: 106.58, aliases: ["sepatan"], kind: "area" },
  { name: "Teluknaga", district: "Teluknaga", city: "Kabupaten Tangerang", lat: -6.08, lng: 106.64, aliases: ["teluknaga", "teluk naga"], kind: "area" },
  { name: "Kosambi", district: "Kosambi", city: "Kabupaten Tangerang", lat: -6.1, lng: 106.7, aliases: ["kosambi"], kind: "area" },
  { name: "Pakuhaji", district: "Pakuhaji", city: "Kabupaten Tangerang", lat: -6.05, lng: 106.6, aliases: ["pakuhaji"], kind: "area" },
  { name: "Cisauk", district: "Cisauk", city: "Kabupaten Tangerang", lat: -6.32, lng: 106.64, aliases: ["cisauk"], kind: "area" },
  { name: "Serpong", district: "Serpong", city: "Tangerang Selatan", lat: -6.32, lng: 106.665, aliases: ["serpong", "bsd"], kind: "area" },
  { name: "Serpong Utara", district: "Serpong Utara", city: "Tangerang Selatan", lat: -6.27, lng: 106.67, aliases: ["serpong utara"], kind: "area" },
  { name: "Pondok Aren", district: "Pondok Aren", city: "Tangerang Selatan", lat: -6.26, lng: 106.72, aliases: ["pondok aren", "bintaro"], kind: "area" },
  { name: "Ciputat", district: "Ciputat", city: "Tangerang Selatan", lat: -6.31, lng: 106.75, aliases: ["ciputat"], kind: "area" },
  { name: "Ciputat Timur", district: "Ciputat Timur", city: "Tangerang Selatan", lat: -6.3, lng: 106.77, aliases: ["ciputat timur"], kind: "area" },
  { name: "Pamulang", district: "Pamulang", city: "Tangerang Selatan", lat: -6.34, lng: 106.74, aliases: ["pamulang"], kind: "area" },
  { name: "Setu", district: "Setu", city: "Tangerang Selatan", lat: -6.33, lng: 106.68, aliases: ["setu"], kind: "area" },
];

const MUMBAI: RegionPlace[] = [
  { name: "Dharavi", district: "Mumbai City", city: "Mumbai", lat: 19.043, lng: 72.8544, aliases: ["dharavi"], kind: "area" },
  { name: "Sion", district: "Mumbai City", city: "Mumbai", lat: 19.04, lng: 72.863, aliases: ["sion", "sion east", "sion west"], kind: "area" },
  { name: "Kurla", district: "Mumbai Suburban", city: "Mumbai", lat: 19.0726, lng: 72.8845, aliases: ["kurla", "kurla east", "kurla west"], kind: "area" },
  { name: "Andheri", district: "Mumbai Suburban", city: "Mumbai", lat: 19.1197, lng: 72.8464, aliases: ["andheri", "andheri east", "andheri west"], kind: "area" },
  { name: "Bandra", district: "Mumbai Suburban", city: "Mumbai", lat: 19.0596, lng: 72.8295, aliases: ["bandra", "bandra east", "bandra west"], kind: "area" },
  { name: "Santacruz", district: "Mumbai Suburban", city: "Mumbai", lat: 19.081, lng: 72.838, aliases: ["santacruz", "santa cruz"], kind: "area" },
  { name: "Khar", district: "Mumbai Suburban", city: "Mumbai", lat: 19.07, lng: 72.837, aliases: ["khar"], kind: "area" },
  { name: "Worli", district: "Mumbai City", city: "Mumbai", lat: 19.0176, lng: 72.817, aliases: ["worli"], kind: "area" },
  { name: "Dadar", district: "Mumbai City", city: "Mumbai", lat: 19.0186, lng: 72.8442, aliases: ["dadar", "dadar east", "dadar west"], kind: "area" },
  { name: "Mahim", district: "Mumbai Suburban", city: "Mumbai", lat: 19.041, lng: 72.84, aliases: ["mahim"], kind: "area" },
  { name: "Matunga", district: "Mumbai City", city: "Mumbai", lat: 19.028, lng: 72.847, aliases: ["matunga"], kind: "area" },
  { name: "Parel", district: "Mumbai City", city: "Mumbai", lat: 19.005, lng: 72.838, aliases: ["parel", "lower parel"], kind: "area" },
  { name: "Byculla", district: "Mumbai City", city: "Mumbai", lat: 18.975, lng: 72.833, aliases: ["byculla"], kind: "area" },
  { name: "Sewri", district: "Mumbai City", city: "Mumbai", lat: 18.98, lng: 72.857, aliases: ["sewri"], kind: "area" },
  { name: "Wadala", district: "Mumbai City", city: "Mumbai", lat: 19.017, lng: 72.862, aliases: ["wadala"], kind: "area" },
  { name: "Govandi", district: "Mumbai Suburban", city: "Mumbai", lat: 19.053, lng: 72.915, aliases: ["govandi"], kind: "area" },
  { name: "Mankhurd", district: "Mumbai Suburban", city: "Mumbai", lat: 19.047, lng: 72.931, aliases: ["mankhurd"], kind: "area" },
  { name: "Chembur", district: "Mumbai Suburban", city: "Mumbai", lat: 19.0522, lng: 72.8994, aliases: ["chembur"], kind: "area" },
  { name: "Ghatkopar", district: "Mumbai Suburban", city: "Mumbai", lat: 19.086, lng: 72.9081, aliases: ["ghatkopar"], kind: "area" },
  { name: "Vikhroli", district: "Mumbai Suburban", city: "Mumbai", lat: 19.107, lng: 72.927, aliases: ["vikhroli"], kind: "area" },
  { name: "Bhandup", district: "Mumbai Suburban", city: "Mumbai", lat: 19.145, lng: 72.937, aliases: ["bhandup"], kind: "area" },
  { name: "Mulund", district: "Mumbai Suburban", city: "Mumbai", lat: 19.172, lng: 72.956, aliases: ["mulund"], kind: "area" },
  { name: "Malad", district: "Mumbai Suburban", city: "Mumbai", lat: 19.186, lng: 72.848, aliases: ["malad", "malad west", "malad east"], kind: "area" },
  { name: "Borivali", district: "Mumbai Suburban", city: "Mumbai", lat: 19.2307, lng: 72.8567, aliases: ["borivali", "borivali west", "borivali east"], kind: "area" },
  { name: "Colaba", district: "Mumbai City", city: "Mumbai", lat: 18.9067, lng: 72.8147, aliases: ["colaba"], kind: "area" },
];

const VALENCIA: RegionPlace[] = [
  { name: "Paiporta", district: "Horta Sud", city: "Paiporta", lat: 39.428, lng: -0.418, aliases: ["paiporta"], kind: "area" },
  { name: "Catarroja", district: "Horta Sud", city: "Catarroja", lat: 39.403, lng: -0.367, aliases: ["catarroja"], kind: "area" },
  { name: "Alfafar", district: "Horta Sud", city: "Alfafar", lat: 39.423, lng: -0.381, aliases: ["alfafar"], kind: "area" },
  { name: "Sedaví", district: "Horta Sud", city: "Sedaví", lat: 39.426, lng: -0.389, aliases: ["sedaví", "sedavi"], kind: "area" },
  { name: "Massanassa", district: "Horta Sud", city: "Massanassa", lat: 39.413, lng: -0.375, aliases: ["massanassa"], kind: "area" },
  { name: "Benetússer", district: "Horta Sud", city: "Benetússer", lat: 39.423, lng: -0.397, aliases: ["benetússer", "benetusser"], kind: "area" },
  { name: "Picanya", district: "Horta Sud", city: "Picanya", lat: 39.436, lng: -0.435, aliases: ["picanya"], kind: "area" },
  { name: "Torrent", district: "Horta Sud", city: "Torrent", lat: 39.437, lng: -0.465, aliases: ["torrent"], kind: "area" },
  { name: "Albal", district: "Horta Sud", city: "Albal", lat: 39.397, lng: -0.413, aliases: ["albal"], kind: "area" },
  { name: "Mislata", district: "Horta Sud", city: "Mislata", lat: 39.475, lng: -0.418, aliases: ["mislata"], kind: "area" },
  { name: "Xirivella", district: "Horta Sud", city: "Xirivella", lat: 39.466, lng: -0.428, aliases: ["xirivella"], kind: "area" },
  { name: "Benimaclet", district: "Valencia", city: "Valencia", lat: 39.486, lng: -0.36, aliases: ["benimaclet"], kind: "area" },
  { name: "El Cabanyal", district: "Valencia", city: "Valencia", lat: 39.467, lng: -0.33, aliases: ["cabanyal", "el cabanyal"], kind: "area" },
  { name: "Malvarrosa", district: "Valencia", city: "Valencia", lat: 39.47, lng: -0.323, aliases: ["malvarrosa", "la malvarrosa"], kind: "area" },
  { name: "Patraix", district: "Valencia", city: "Valencia", lat: 39.45, lng: -0.39, aliases: ["patraix"], kind: "area" },
  { name: "Campanar", district: "Valencia", city: "Valencia", lat: 39.48, lng: -0.395, aliases: ["campanar"], kind: "area" },
  { name: "Quatre Carreres", district: "Valencia", city: "Valencia", lat: 39.45, lng: -0.365, aliases: ["quatre carreres"], kind: "area" },
];

export const REGION_PACKS: RegionPack[] = [
  {
    id: "tangerang",
    label: "Tangerang, Indonesia",
    cityLabel: "Tangerang",
    regionLabel: "Banten, Indonesia",
    center: [-6.21, 106.62],
    zoom: 11,
    timezone: "Asia/Jakarta",
    places: TANGERANG,
  },
  {
    id: "mumbai",
    label: "Mumbai, India",
    cityLabel: "Mumbai",
    regionLabel: "Maharashtra, India",
    center: [19.076, 72.8777],
    zoom: 11,
    timezone: "Asia/Kolkata",
    places: MUMBAI,
  },
  {
    id: "valencia",
    label: "Valencia, Spain",
    cityLabel: "Valencia",
    regionLabel: "Valencian Community, Spain",
    center: [39.44, -0.38],
    zoom: 11,
    timezone: "Europe/Madrid",
    places: VALENCIA,
  },
];
