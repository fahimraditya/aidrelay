import type { z } from "zod";
import { NEEDS, URGENCY, VULNERABLE, extractionReportSchema, type Need, type Urgency, type Vulnerable } from "./types";

export type NormalizedExtraction = z.infer<typeof extractionReportSchema>;

// Small models drift from the enum wording; map common variants instead of dropping the whole batch.
const URGENCY_ALIASES: Record<string, Urgency> = {
  critical: "immediate", emergency: "immediate", high: "immediate", now: "immediate", life_threatening: "immediate",
  medium: "urgent", moderate: "urgent", soon: "urgent", today: "urgent",
  low: "routine", normal: "routine", later: "routine", non_urgent: "routine",
};

const NEED_ALIASES: Record<string, Need> = {
  medical_care: "medical", health: "medical", healthcare: "medical", doctor: "medical",
  rescue: "evacuation", evacuate: "evacuation", evacuation_rescue: "evacuation",
  water: "clean_water", drinking_water: "clean_water", clean_water_supply: "clean_water",
  meals: "food", food_supply: "food", groceries: "food",
  medication: "medicine", medications: "medicine", medical_supplies: "medicine", drugs: "medicine",
  clothes: "clothing", clothing_bedding: "clothing", blankets: "clothing", bedding: "clothing",
  housing: "shelter", temporary_shelter: "shelter",
  power: "electricity", electricity_supply: "electricity",
  phone: "communication", signal: "communication", connectivity: "communication",
  other_needs: "other", assistance: "other", aid: "other",
};

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function asString(v: unknown, max: number): string {
  if (typeof v === "string") return v.trim().slice(0, max);
  if (typeof v === "number" || typeof v === "boolean") return String(v).slice(0, max);
  return "";
}

function asBool(v: unknown): boolean {
  if (typeof v === "boolean") return v;
  if (typeof v === "string") return ["true", "yes", "ya", "1"].includes(v.trim().toLowerCase());
  if (typeof v === "number") return v === 1;
  return false;
}

function asList(v: unknown): unknown[] {
  if (Array.isArray(v)) return v;
  if (typeof v === "string" && v.trim()) return v.split(/[,;/]/);
  return [];
}

function normalizeWord(v: unknown): string {
  return String(v ?? "").trim().toLowerCase().replace(/[\s-]+/g, "_");
}

function matchUrl<T extends string>(v: unknown, allowed: readonly T[], aliases: Record<string, T>): T | undefined {
  const w = normalizeWord(v);
  if ((allowed as readonly string[]).includes(w)) return w as T;
  return aliases[w];
}

function matchNeeds(v: unknown): Need[] {
  const out = new Set<Need>();
  for (const item of asList(v)) {
    const direct = matchUrl(item, NEEDS, NEED_ALIASES);
    if (direct) {
      out.add(direct);
      continue;
    }
    const w = normalizeWord(item);
    const fuzzy: Array<[RegExp, Need]> = [
      [/evac|rescue|trapped/, "evacuation"],
      [/water|drink/, "clean_water"],
      [/medic|doctor|health|sick|injur/, "medical"],
      [/drug|medicine|medication|obat/, "medicine"],
      [/food|meal|eat|grocer/, "food"],
      [/cloth|blanket|bedding/, "clothing"],
      [/shelter|housing|roof/, "shelter"],
      [/electric|power|light/, "electricity"],
      [/commun|phone|signal|internet/, "communication"],
    ];
    const hit = fuzzy.find(([re]) => re.test(w));
    if (hit) out.add(hit[1]);
  }
  return [...out];
}

function matchVulnerable(v: unknown): Vulnerable[] {
  const out = new Set<Vulnerable>();
  for (const item of asList(v)) {
    const w = normalizeWord(item);
    const direct = matchUrl(item, VULNERABLE, {});
    if (direct) {
      out.add(direct);
      continue;
    }
    const fuzzy: Array<[RegExp, Vulnerable]> = [
      [/elder|old|senior|lansia/, "elderly"],
      [/infant|child|baby|bayi|anak|balita/, "infant_child"],
      [/pregnan|hamil|maternity/, "pregnant"],
      [/disab|difabel|special_needs/, "disability"],
      [/ill|sick|injur|wound|sakit/, "ill"],
    ];
    const hit = fuzzy.find(([re]) => re.test(w));
    if (hit) out.add(hit[1]);
  }
  return [...out];
}

function normalizeReport(raw: unknown): NormalizedExtraction | null {
  if (!isRecord(raw)) return null;
  const id = raw.message_id ?? raw.messageId ?? raw.id;
  if (typeof id !== "string" && typeof id !== "number") return null;
  const messageId = String(id).trim().slice(0, 20);
  if (!messageId) return null;

  const isReport = asBool(raw.is_report ?? raw.isReport);
  const confidenceRaw = Number(raw.confidence);
  const confidence = Number.isFinite(confidenceRaw)
    ? Math.min(1, Math.max(0, confidenceRaw > 1 && confidenceRaw <= 100 ? confidenceRaw / 100 : confidenceRaw))
    : isReport ? 0.6 : 0;
  const peopleRaw = raw.people_count ?? raw.peopleCount;
  const peopleNum = Number(peopleRaw);
  const peopleCount = peopleRaw !== null && peopleRaw !== undefined && peopleRaw !== "" && Number.isFinite(peopleNum)
    ? Math.max(1, Math.min(500, Math.round(peopleNum)))
    : null;

  const reason = asString(raw.clarification_reason ?? raw.clarificationReason, 160);

  return {
    message_id: messageId,
    is_report: isReport,
    summary: asString(raw.summary, 240),
    needs: matchNeeds(raw.needs),
    vulnerable: matchVulnerable(raw.vulnerable),
    people_count: peopleCount,
    urgency: matchUrl(raw.urgency, URGENCY, URGENCY_ALIASES) ?? (isReport ? "urgent" : "routine"),
    location_text: asString(raw.location_text ?? raw.locationText, 160),
    needs_clarification: asBool(raw.needs_clarification ?? raw.needsClarification),
    clarification_reason: reason || undefined,
    confidence,
  };
}

/** Accepts a model response as an array, `{reports: [...]}` or a single report, and coerces field drift. */
export function normalizeExtraction(raw: unknown): { reports: NormalizedExtraction[] } {
  const list = Array.isArray(raw)
    ? raw
    : isRecord(raw) && Array.isArray(raw.reports)
      ? raw.reports
      : isRecord(raw) && ("message_id" in raw || "messageId" in raw)
        ? [raw]
        : [];
  return { reports: list.map(normalizeReport).filter((r): r is NormalizedExtraction => r !== null) };
}
