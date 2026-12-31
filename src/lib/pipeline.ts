import { findLocation } from "./gazetteer";
import { cleanText, extractReports } from "./extractor";
import { normalizeExtraction, type NormalizedExtraction } from "./llm-normalize";
import type { Report, WaMessage } from "./types";

function reportFromLlm(
  ext: NormalizedExtraction,
  msg: WaMessage,
  importedAt: string,
): Report {
  const loc = findLocation(`${ext.location_text} ${cleanText(msg.text)}`);
  const summary = cleanText(ext.summary).slice(0, 200) || cleanText(msg.text).slice(0, 160);
  return {
    id: `r-${msg.id}`,
    messageId: msg.id,
    sourceTimestamp: msg.timestamp ?? importedAt,
    importedAt,
    sourceExcerptRedacted: msg.text.slice(0, 500),
    summary,
    needs: ext.needs.length ? ext.needs : ["other"],
    vulnerable: ext.vulnerable,
    peopleCount: ext.people_count ?? undefined,
    urgency: ext.urgency,
    locationText: ext.location_text || loc?.alias || "",
    locationNormalized: loc?.location ?? null,
    locationConfidence: loc?.location.confidence ?? 0,
    confidence: ext.confidence,
    needsClarification: ext.needs_clarification || !loc,
    clarificationReason:
      ext.clarification_reason ??
      (!loc ? "Location not found in the Tangerang gazetteer — confirm the pin on the map." : undefined),
    extractionSource: "llm",
  };
}

export interface ExtractionRun {
  reports: Report[];
  source: "llm" | "rules";
  note?: string;
}

/**
 * Tries the LLM proxy first (only redacted text leaves the browser), then falls back
 * to the deterministic rules extractor so the workspace still works without API keys.
 */
export async function runExtraction(
  messages: WaMessage[],
  importedAt = new Date().toISOString(),
  fetchImpl: typeof fetch = fetch,
): Promise<ExtractionRun> {
  try {
    const res = await fetchImpl("/api/extract", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages }),
    });
    if (res.ok) {
      const data = (await res.json()) as { mode?: string; reports?: unknown };
      if (data.mode === "llm") {
        const parsed = normalizeExtraction({ reports: data.reports ?? [] });
        const byId = new Map(messages.map((m) => [m.id, m]));
        const reports = parsed.reports
          .filter((r) => r.is_report && byId.has(r.message_id))
          .map((r) => reportFromLlm(r, byId.get(r.message_id)!, importedAt));
        return { reports, source: "llm" };
      }
    }
    const data = await res.json().catch(() => ({}));
    return {
      reports: extractReports(messages, importedAt),
      source: "rules",
      note: typeof data.reason === "string" ? data.reason : "The AI provider returned an unexpected response",
    };
  } catch {
    return {
      reports: extractReports(messages, importedAt),
      source: "rules",
      note: "AI provider unreachable — used the built-in rules engine",
    };
  }
}
