import { findLocation } from "./gazetteer";
import type { Need, Report, Urgency, Vulnerable, WaMessage } from "./types";

export function cleanText(text: string): string {
  return text
    .replace(/\[(?:PHONE|ID_NUMBER|HOUSE_NO|NAME|MASKED)\]/g, " ")
    .replace(/\b(hubungi|kontak|call|wa|whatsapp)\s*(?=[.,;!?]|$)/gi, "")
    .replace(/\s+([.,;!?])/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

const NEED_PATTERNS: Array<[Need, RegExp]> = [
  ["medical", /\b(sakit|demam|diare|muntah|sesak|pusing|luka|patah|infeksi|dokter|puskesmas|klinik|bidan|perawat|medis|kesehatan|dbd|tifus|kritis|koma|kejang|ambulans|ambulance|mulas|lahiran|melahirkan|persalinan)\b/i],
  ["evacuation", /\b(evakuasi|dievakuasi|diselamatkan|terjebak|terkurung|tidak bisa keluar|gak bisa keluar|ga bisa keluar|air naik|air sudah naik|air masuk|rumah tenggelam|tenggelam|hanyut|arus deras|darurat|harus keluar|bantu angkat|masih di atap|di lantai (2|dua|atas))\b/i],
  ["clean_water", /\b(air bersih|air minum|air matang|kehabisan air|tidak ada air|gak ada air|ga ada air|belum ada air|air pdam|pdam mati|sumber air|butuh air)\b/i],
  ["food", /\b(makanan|makan|nasi|roti|mi instan|mie instan|indomie|lapar|kelaparan|sembako|beras|telur|susu|bubur|buah|galon)\b/i],
  ["medicine", /\b(obat|obatan|insulin|resep|apotek|p3k|antibiotik|paracetamol|panadol|salep|inhaler|vitamin)\b/i],
  ["clothing", /\b(pakaian|baju|selimut|popok|diapers|pampers|handuk|kain|sandal|sepatu|jaket|sprei)\b/i],
  ["shelter", /\b(mengungsi|pengungsian|tempat tinggal|tempat tidur|tenda|atap bocor|atap rusak|rumah roboh|rumah ambruk|rumah rusak|tidak bisa pulang|belum bisa pulang|butuh tempat|tidur di|masih di atap|di lantai (2|dua|atas))\b/i],
  ["electricity", /\b(listrik|pln|genset|lampu|senter|power bank)\b/i],
  ["communication", /\b(sinyal|hp mati|ponsel mati|telepon|komunikasi|charger|cas hp|tidak bisa dihubungi|sulit dihubungi)\b/i],
];

const VULNERABLE_PATTERNS: Array<[Vulnerable, RegExp]> = [
  ["elderly", /\b(lansia|nenek|kakek|orang tua|ortu|sepuh|jompo|manula|usia lanjut)\b/i],
  ["infant_child", /\b(bayi|balita|anak|anak-anak|adik|batita|neonatus|bayiku|anakku)\b/i],
  ["pregnant", /\b(hamil|bumil|mengandung|melahirkan|lahiran)\b/i],
  ["disability", /\b(disabilitas|difabel|lumpuh|kursi roda|tuna|autis|buta|tuli|tidak bisa jalan)\b/i],
  ["ill", /\b(sakit|demam|diare|muntah|sesak|pusing|luka|infeksi|kritis|kejang|diabetes|hipertensi|asma|dbd|tifus|stroke|koma)\b/i],
];

const IMMEDIATE_RE =
  /\b(segera|darurat|sekarang|saat ini juga|terjebak|terkurung|air naik|air sudah naik|hanyut|tenggelam|kritis|sesak|kejang|melahirkan|lahiran|nyawa|tidak bisa keluar|gak bisa keluar|ga bisa keluar|masih di atap|di atap|butuh evakuasi|harus evakuasi|segera evakuasi)\b/i;

const ROUTINE_RE =
  /\b(besok|lusa|nanti sore|nanti malam|minggu depan|persiapan|rutin|stok habis|stok menipis|kehabisan stok)\b/i;

const POSITIVE_RE =
  /\b(butuh|mohon|tolong|bantu|bantuan|kehabisan|habis|terjebak|terkurung|tidak ada|gak ada|ga ada|belum ada|belum dapat|belum menerima|sakit|demam|diare|sesak|luka|hamil|melahirkan|lansia|nenek|kakek|bayi|balita|evakuasi|diselamatkan|air naik|tenggelam|darurat|segera|kritis|mengungsi|pengungsian|kelaparan|lapar|haus|kehilangan|insulin|selimut|pakaian|charger|sinyal|listrik mati|atap bocor|rumah roboh|obat|tidak bisa keluar|gak bisa keluar|ga bisa keluar|masih di atap|air bersih|air minum|makanan|nasi)\b/i;

const STRONG_NON_REPORT_RE =
  /\b(sudah ada|sudah cukup|sudah terpenuhi|sudah disalurkan|sudah kami|sudah buka|sudah siap|sudah datang|sudah dapat|sudah menerima|sudah dievakuasi|sudah surut|tidak usah|tidak perlu|jangan|hati-hati|waspada|pengumuman|infonya|donasi|relawan sudah|posko sudah|stok masih|stok cukup|masih ada|sudah nyala|semoga|terima kasih|makasih|yang butuh bantuan silakan|hubungi|share|chat pribadi|forward|kirim ke|sebarkan|viral|berita|jam buka|pendaftaran|open donasi|lowongan|latihan|rapat|kerja bakti|gotong royong)\b/i;

const SOFT_NON_REPORT_RE = /\b(hati-hati|waspada|semoga|stok|akan ada|besok|nanti|info|pengumuman|jangan|tidak usah|tidak perlu|surut)\b/i;

const SATISFIED_RE = /\b(sudah ada|sudah cukup|sudah terpenuhi|sudah disalurkan|sudah dapat|sudah menerima|sudah dievakuasi|sudah surut|stok masih|stok cukup|stok aman|sudah nyala|tidak hujan|terima kasih|makasih|semoga)\b/i;

const UNMET_RE = /\b(butuh|mohon|tolong|kehabisan|habis|belum ada|belum dapat|sakit|terjebak|evakuasi|segera|makanan|air bersih|obat|selimut|pakaian|susu|popok)\b/i;

const FIRST_PERSON_RE = /\b(saya|kami|keluarga|rumah kami|istri|suami|anak saya|anakku|orang tua saya|nenek saya|kakek saya|adik saya|bayi saya|tetangga saya|warga kami|di sini|disini|kampung kami|rt kami)\b/i;

export function isLikelyReport(text: string): boolean {
  const t = cleanText(text);
  if (t.length < 8) return false;
  const positive = POSITIVE_RE.test(t);
  if (!positive) return false;
  const firstPerson = FIRST_PERSON_RE.test(t);
  const asksForInfo = /\?\s*$/.test(t) && !firstPerson && !IMMEDIATE_RE.test(t);
  if (asksForInfo) return false;
  if (/^(info|pengumuman|hati-hati|waspada|assalamualaikum|selamat|halo|hi|pagi|siang|malam|permisi|terima kasih|makasih|update|open donasi)\b/i.test(t) && !firstPerson && !IMMEDIATE_RE.test(t)) {
    return false;
  }
  if (SATISFIED_RE.test(t) && !(firstPerson && UNMET_RE.test(t) && !/\b(stok masih|stok cukup|masih ada|sudah ada|sudah cukup|terima kasih|makasih|semoga|tidak hujan)\b/i.test(t))) {
    // "sudah 2 hari tidak ada air" is unmet, not satisfied.
    if (!/\b(sudah \d+ hari|sudah \d+ jam)\b/i.test(t)) return false;
  }
  if (STRONG_NON_REPORT_RE.test(t)) {
    if (!(firstPerson && UNMET_RE.test(t) && !SATISFIED_RE.test(t))) return false;
  }
  if (SOFT_NON_REPORT_RE.test(t) && !firstPerson) return false;
  return true;
}

export function detectNeeds(text: string): Need[] {
  const t = cleanText(text);
  const out: Need[] = [];
  for (const [need, re] of NEED_PATTERNS) if (re.test(t)) out.push(need);
  if (out.length === 0) out.push("other");
  return out;
}

export function detectVulnerable(text: string): Vulnerable[] {
  const t = cleanText(text);
  return VULNERABLE_PATTERNS.filter(([, re]) => re.test(t)).map(([v]) => v);
}

export function detectUrgency(text: string): Urgency {
  const t = cleanText(text);
  if (IMMEDIATE_RE.test(t)) return "immediate";
  if (ROUTINE_RE.test(t) && !/\b(segera|darurat|sakit|bayi|lansia|hamil|terjebak|evakuasi|air naik|kritis|obat)\b/i.test(t)) return "routine";
  return "urgent";
}

export function detectPeopleCount(text: string): number | undefined {
  const t = cleanText(text);
  const numeric = /\b(\d{1,3})\s*(?:orang|jiwa|warga|anggota)\b/i.exec(t);
  if (numeric) {
    const n = Number(numeric[1]);
    if (n >= 1 && n <= 500) return n;
  }
  const words: Array<[RegExp, number]> = [
    [/\bberdua\b/i, 2],
    [/\bbertiga\b/i, 3],
    [/\bberempat\b/i, 4],
    [/\bberlima\b/i, 5],
    [/\bberenam\b/i, 6],
  ];
  for (const [re, n] of words) if (re.test(t)) return n;
  if (/\b(saya sendiri|sendirian|hidup sendiri)\b/i.test(t)) return 1;
  return undefined;
}

function guessLocationText(text: string): string {
  const cleaned = cleanText(text);
  const m = /\b(?:di|daerah|wilayah|kampung|kelurahan|kecamatan)\s+((?:RT|RW|Jl\.?|Jalan|Gg\.?|Gang)?\s*[A-Z][\w'-]*(?:\s+[A-Z][\w'-]*){0,3})/.exec(
    cleaned,
  );
  return m ? m[1].trim() : "";
}

export function extractReport(msg: WaMessage, importedAt: string): Report | null {
  if (!isLikelyReport(msg.text)) return null;
  const cleaned = cleanText(msg.text);
  const loc = findLocation(cleaned);
  const needs = detectNeeds(cleaned);
  const vulnerable = detectVulnerable(cleaned);
  const urgency = detectUrgency(cleaned);
  const peopleCount = detectPeopleCount(cleaned);
  const locationText = loc?.alias ?? guessLocationText(msg.text);
  const needsClarification = !loc || urgency === "immediate";
  const reason = !loc
    ? "Location not found in the Tangerang gazetteer — confirm the pin on the map."
    : urgency === "immediate"
      ? "Urgent report — call the sender / verify before dispatch."
      : undefined;

  const summary = cleaned.length > 160 ? `${cleaned.slice(0, 157).trimEnd()}…` : cleaned;

  return {
    id: `r-${msg.id}`,
    messageId: msg.id,
    sourceTimestamp: msg.timestamp ?? importedAt,
    importedAt,
    sourceExcerptRedacted: msg.text.slice(0, 500),
    summary,
    needs,
    vulnerable,
    peopleCount,
    urgency,
    locationText,
    locationNormalized: loc?.location ?? null,
    locationConfidence: loc?.location.confidence ?? 0,
    confidence: Math.min(0.9, 0.5 + (loc ? 0.25 : 0) + (vulnerable.length ? 0.08 : 0) + (peopleCount ? 0.05 : 0)),
    needsClarification,
    clarificationReason: reason,
    extractionSource: "rules",
  };
}

export function extractReports(messages: WaMessage[], importedAt = new Date().toISOString()): Report[] {
  return messages.map((m) => extractReport(m, importedAt)).filter((r): r is Report => r !== null);
}
