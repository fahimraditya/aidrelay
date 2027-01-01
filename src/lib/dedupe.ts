import { computePriority } from "./priority";
import {
  NEEDS,
  VULNERABLE,
  type ClusterAction,
  type ClusterCase,
  type Need,
  type Report,
  type Urgency,
  type Vulnerable,
} from "./types";

const STOPWORDS = new Set([
  "yang", "dan", "di", "ke", "dari", "untuk", "pada", "dengan", "ini", "itu", "ada", "kami",
  "kita", "saya", "aku", "kak", "kakak", "pak", "bu", "mas", "mbak", "bang", "teh", "nya",
  "sudah", "belum", "tidak", "gak", "ga", "enggak", "bukan", "juga", "lagi", "masih", "akan",
  "bisa", "mohon", "tolong", "bantu", "butuh", "banget", "sekali", "dong", "ya", "yaa", "sih",
  "deh", "nih", "tuh", "kalo", "kalau", "biar", "supaya", "karena", "soalnya", "jadi", "atau",
  "sama", "buat", "dalam", "luar", "atas", "bawah", "orang", "warga", "rumah", "daerah",
  "tempat", "sekarang", "segera", "hari", "jam", "pagi", "siang", "malam", "besok", "info",
  "the", "and", "for", "from", "with", "this", "that", "these", "those", "have", "has", "had",
  "are", "was", "were", "our", "we", "us", "my", "me", "you", "your", "they", "them", "their",
  "there", "here", "been", "being", "will", "would", "can", "could", "should", "not", "but",
  "still", "need", "needs", "needed", "help", "please", "urgent", "urgently", "immediately",
  "right", "now", "just", "also", "very", "some", "any", "all", "about", "into", "over",
  "under", "after", "before", "today", "tonight", "yesterday", "tomorrow", "morning", "evening",
  "night", "people", "person", "family", "families", "residents", "area", "building", "flat",
  "floor", "since", "because", "who", "what", "when", "where", "how", "does", "did", "anyone",
  "someone", "everyone", "know", "update", "thanks", "thank",
  "el", "la", "los", "las", "un", "una", "unos", "unas", "de", "del", "al", "en", "que", "por",
  "para", "con", "sin", "se", "su", "sus", "mi", "mis", "nuestro", "nuestra", "es", "son",
  "está", "están", "estamos", "hay", "muy", "más", "pero", "como", "lo", "le", "les", "ya",
  "nos", "te", "tu", "tus", "también", "cuando", "donde", "desde", "hasta", "sobre", "entre",
  "todo", "todos", "todas", "hace", "ser", "tiene", "tenemos", "favor", "gracias", "señor",
  "señora", "vecino", "vecinos", "familia", "personas", "persona", "estamos", "somos", "aquí",
]);

export function contentTokens(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/\[[a-z_]+\]/g, " ")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 3 && !STOPWORDS.has(t));
}

export function tokenJaccard(a: string, b: string): number {
  const A = new Set(contentTokens(a));
  const B = new Set(contentTokens(b));
  if (A.size === 0 || B.size === 0) return 0;
  let inter = 0;
  for (const t of A) if (B.has(t)) inter += 1;
  return inter / (A.size + B.size - inter);
}

export function trigramDice(a: string, b: string): number {
  const na = contentTokens(a).join("");
  const nb = contentTokens(b).join("");
  if (na.length < 3 || nb.length < 3) return 0;
  const grams = (s: string) => {
    const m = new Map<string, number>();
    for (let i = 0; i < s.length - 2; i += 1) {
      const g = s.slice(i, i + 3);
      m.set(g, (m.get(g) ?? 0) + 1);
    }
    return m;
  };
  const ga = grams(na);
  const gb = grams(nb);
  let inter = 0;
  for (const [g, count] of ga) inter += Math.min(count, gb.get(g) ?? 0);
  const total = na.length - 2 + (nb.length - 2);
  return total > 0 ? (2 * inter) / total : 0;
}

export function textSimilarity(a: string, b: string): number {
  return 0.5 * (tokenJaccard(a, b) + trigramDice(a, b));
}

const placeKey = (s: string | undefined) => (s ?? "").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

export function sameArea(a: Report, b: Report): boolean {
  const la = a.locationNormalized;
  const lb = b.locationNormalized;
  if (!la || !lb) return false;
  const areaA = placeKey(la.area);
  const areaB = placeKey(lb.area);
  const cityA = placeKey(la.city);
  const cityB = placeKey(lb.city);
  if (areaA && areaB) return areaA === areaB && cityA === cityB;
  // One or both only resolved to a city / pin: merge only at city level.
  return !areaA && !areaB && Boolean(cityA) && cityA === cityB;
}

export function sharesNeed(a: Report, b: Report): boolean {
  return a.needs.some((n) => b.needs.includes(n));
}

export const SIMILARITY_THRESHOLD = 0.36;
export const DUPLICATE_WINDOW_HOURS = 36;

export function withinTimeWindow(a: Report, b: Report): boolean {
  if (!a.sourceTimestamp || !b.sourceTimestamp) return true;
  const ta = Date.parse(a.sourceTimestamp);
  const tb = Date.parse(b.sourceTimestamp);
  if (Number.isNaN(ta) || Number.isNaN(tb)) return true;
  return Math.abs(ta - tb) <= DUPLICATE_WINDOW_HOURS * 3_600_000;
}

/** Same incident/household only: same area + overlapping need + similar wording + close in time. */
export function areDuplicates(a: Report, b: Report): boolean {
  return sameArea(a, b) && sharesNeed(a, b) && withinTimeWindow(a, b) && textSimilarity(a.summary, b.summary) >= SIMILARITY_THRESHOLD;
}

function autoGroups(reports: Report[]): string[][] {
  const groups: string[][] = [];
  for (const r of reports) {
    const match = groups.find((g) => g.some((id) => areDuplicates(reports.find((x) => x.id === id)!, r)));
    if (match) match.push(r.id);
    else groups.push([r.id]);
  }
  return groups;
}

function applyActions(reports: Report[], actions: ClusterAction[]): string[][] {
  let groups = autoGroups(reports);
  const known = new Set(reports.map((r) => r.id));
  for (const action of actions) {
    if (action.type === "split") {
      if (!known.has(action.reportId)) continue;
      const group = groups.find((g) => g.includes(action.reportId));
      if (group && group.length > 1) {
        const rest = group.filter((id) => id !== action.reportId);
        groups = groups.filter((g) => g !== group);
        groups.push(rest, [action.reportId]);
      }
    } else {
      const [a, b] = action.reportIds;
      if (!known.has(a) || !known.has(b) || a === b) continue;
      const ga = groups.find((g) => g.includes(a));
      const gb = groups.find((g) => g.includes(b));
      if (!ga || !gb || ga === gb) continue;
      ga.push(...gb);
      groups = groups.filter((g) => g !== gb);
    }
  }
  // Drop empty groups and normalize order to report order.
  const order = new Map(reports.map((r, i) => [r.id, i]));
  return groups
    .filter((g) => g.length > 0)
    .map((g) => g.sort((x, y) => (order.get(x) ?? 0) - (order.get(y) ?? 0)))
    .sort((x, y) => (order.get(x[0]) ?? 0) - (order.get(y[0]) ?? 0));
}

const URGENCY_RANK: Record<Urgency, number> = { immediate: 3, urgent: 2, routine: 1 };

export function clusterIdFor(reportIds: string[]): string {
  return `case-${reportIds[0]}`;
}

export function buildCase(reportIds: string[], reports: Report[], now: Date): ClusterCase {
  const byId = new Map(reports.map((r) => [r.id, r]));
  const members = reportIds.map((id) => byId.get(id)).filter((r): r is Report => Boolean(r));
  const primary = [...members].sort(
    (a, b) =>
      URGENCY_RANK[b.urgency] - URGENCY_RANK[a.urgency] ||
      b.vulnerable.length - a.vulnerable.length ||
      (b.peopleCount ?? 0) - (a.peopleCount ?? 0),
  )[0];

  const needs = NEEDS.filter((n) => members.some((m) => m.needs.includes(n))) as Need[];
  const vulnerable = VULNERABLE.filter((v) => members.some((m) => m.vulnerable.includes(v))) as Vulnerable[];
  const counts = members.map((m) => m.peopleCount).filter((n): n is number => typeof n === "number");
  const peopleCount = counts.length ? Math.max(...counts) : undefined;
  const urgency = members.reduce<Urgency>((best, m) => (URGENCY_RANK[m.urgency] > URGENCY_RANK[best] ? m.urgency : best), "routine");
  const locMember = [...members]
    .filter((m) => m.locationNormalized)
    .sort((a, b) => b.locationConfidence - a.locationConfidence)[0];
  const locationNormalized = locMember?.locationNormalized ?? null;
  const times = members
    .map((m) => m.sourceTimestamp)
    .filter((t): t is string => Boolean(t))
    .sort((a, b) => Date.parse(a) - Date.parse(b));
  const earliestTimestamp = times[0];
  const flagged = members.find((m) => m.needsClarification);

  const importedTimes = members.map((m) => m.importedAt).filter(Boolean).sort((a, b) => Date.parse(a) - Date.parse(b));
  const priority = computePriority(
    { urgency, vulnerable, needs, peopleCount, sourceTimestamp: earliestTimestamp, importedAt: importedTimes[0] },
    now,
  );

  return {
    id: clusterIdFor(reportIds),
    reportIds,
    mergedCount: reportIds.length,
    summary: primary.summary,
    needs,
    vulnerable,
    peopleCount,
    urgency,
    locationText: locMember?.locationText ?? primary.locationText,
    locationNormalized,
    locationConfidence: locMember?.locationConfidence ?? Math.max(0, ...members.map((m) => m.locationConfidence)),
    needsClarification: !locationNormalized || members.some((m) => m.needsClarification),
    clarificationReason: flagged?.clarificationReason ?? (!locationNormalized ? "No confirmed location — search for the place or drop a pin on the map." : undefined),
    sourceTimestamp: primary.sourceTimestamp,
    earliestTimestamp,
    priority,
    primaryReportId: primary.id,
  };
}

export function buildCases(reports: Report[], actions: ClusterAction[], now: Date = new Date()): ClusterCase[] {
  return applyActions(reports, actions).map((ids) => buildCase(ids, reports, now));
}
