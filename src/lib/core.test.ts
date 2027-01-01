import { describe, expect, it } from "vitest";
import { parseBackup, serializeBackup } from "./backup";
import { buildCases } from "./dedupe";
import { evaluate } from "./eval";
import { extractReport, extractReports, isLikelyReport } from "./extractor";
import { findLocation, searchPackPlaces } from "./gazetteer";
import { mapNominatimReverse, mapNominatimSearch } from "./geocode";
import { normalizeExtraction } from "./llm-normalize";
import { parseWhatsAppChat } from "./parser";
import { computePriority } from "./priority";
import { maskWord, redactMessages } from "./redact";
import { extractionResponseSchema, type Report, type WorkspaceState } from "./types";

describe("WhatsApp parser", () => {
  it("parses bracket exports, multiline text, and Jakarta timestamps", () => {
    const msgs = parseWhatsAppChat(
      "[31/12/26, 07.12] Yanti: Mohon bantu\nbaris kedua\n[31/12/26, 07.15] Budi: Siap\n31/12/26, 07.16 - Relawan: Sudah jalan",
      "Asia/Jakarta",
    );
    expect(msgs).toHaveLength(3);
    expect(msgs[0].timestamp).toBe("2026-12-31T00:12:00.000Z");
    expect(msgs[0].text).toContain("baris kedua");
    expect(msgs[2].sender).toBe("Relawan");
  });

  it("drops system lines and parses dash exports", () => {
    const msgs = parseWhatsAppChat(
      "31/12/2026, 08.05 - Budi: Halo\n31/12/2026, 08.06 - Budi added you\n31/12/2026, 08.07 - Sari: Butuh air",
    );
    expect(msgs.map((m) => m.sender)).toEqual(["Budi", "Sari"]);
  });

  it("falls back to line-based messages when pasted without timestamps", () => {
    const msgs = parseWhatsAppChat("Mohon bantu, butuh air bersih\nDi Cikokol\n\nTerima kasih");
    expect(msgs).toHaveLength(3);
    expect(msgs[0].timestamp).toBeUndefined();
    expect(msgs[0].sender).toBe("Resident");
  });
});

describe("PII redaction", () => {
  const raw =
    "[31/12/26, 07.12] Yanti: Nenek saya sakit, hubungi 0812-3456-7890 atau +628123456789. NIK 3603012345678901. Rumah Blok C3 No. 12. Yanti yang kirim.";
  const parsed = parseWhatsAppChat(raw);
  const { messages, hits } = redactMessages(parsed);

  it("removes phone numbers, NIK, house numbers, sender names and mentions", () => {
    const text = messages[0].text;
    expect(text).not.toMatch(/0812|62812|3603012345678901|Blok C3|No\. 12|Yanti/);
    expect(text).toContain("[PHONE]");
    expect(text).toContain("[ID_NUMBER]");
    expect(text).toContain("[HOUSE_NO]");
    expect(messages[0].sender).toBe("Resident A");
    expect(hits.find((h) => h.type === "phone")?.count).toBe(2);
  });

  it("does not leak the original sender into the token list", () => {
    expect(JSON.stringify(hits)).not.toContain("Yanti");
    expect(JSON.stringify(hits)).not.toContain("0812");
  });

  it("lets a user mask a chosen word and ignores existing tokens", () => {
    const masked = maskWord(messages, messages[0].id, "Nenek");
    expect(masked.messages[0].text).toContain("[MASKED]");
    const noop = maskWord(messages, messages[0].id, "[PHONE]");
    expect(noop.messages).toBe(messages);
    expect(noop.hits).toHaveLength(0);
  });
});

describe("global gazetteer", () => {
  it("prefers the longest alias in Tangerang", () => {
    expect(findLocation("Kami di Lippo Karawaci")?.location.area).toBe("Kelapa Dua");
    expect(findLocation("rumahnya di Karawaci")?.location.area).toBe("Karawaci");
    expect(findLocation("Kami di Bintaro")?.location.district).toBe("Pondok Aren");
  });

  it("resolves Mumbai and Valencia places with their timezones", () => {
    const mumbai = findLocation("Our building in Kurla East is flooded");
    expect(mumbai?.location.area).toBe("Kurla");
    expect(mumbai?.location.district).toBe("Mumbai Suburban");
    expect(mumbai?.location.timezone).toBe("Asia/Kolkata");
    const valencia = findLocation("En Paiporta el agua sube");
    expect(valencia?.location.area).toBe("Paiporta");
    expect(valencia?.location.timezone).toBe("Europe/Madrid");
  });

  it("stays null outside bundled packs and resolves known city names", () => {
    expect(findLocation("Kami di Bandung")).toBeNull();
    expect(findLocation("Kota Tangerang")?.location.city).toBe("Tangerang");
    expect(findLocation("Flooding in Mumbai")?.location.city).toBe("Mumbai");
    expect(findLocation("Cikokol")?.location.lat).toBeLessThan(0);
  });

  it("searches bundled places offline", () => {
    expect(searchPackPlaces("kurla")[0].location.area).toBe("Kurla");
    expect(searchPackPlaces("paiporta")[0].location.city).toBe("Paiporta");
    expect(searchPackPlaces("mumbai").some((p) => p.id === "mumbai:city")).toBe(true);
  });

  it("maps Nominatim search and reverse results defensively", () => {
    const results = mapNominatimSearch([
      { place_id: 1, lat: "19.07", lon: "72.88", address: { suburb: "Kurla", city: "Mumbai", state: "Maharashtra", country: "India" } },
      { place_id: 2, lat: "nope", lon: "72.88" },
      { nope: true },
    ]);
    expect(results).toHaveLength(1);
    expect(results[0].location).toMatchObject({ area: "Kurla", city: "Mumbai", source: "search" });
    expect(mapNominatimSearch("not an array")).toEqual([]);
    const pin = mapNominatimReverse({ address: { suburb: "Bandra", city: "Mumbai" } }, 19.06, 72.83);
    expect(pin.source).toBe("pin");
    expect(pin.lat).toBe(19.06);
    expect(mapNominatimReverse(null, 1, 2)).toEqual({ lat: 1, lng: 2, confidence: 0.8, source: "pin" });
  });
});

describe("priority score", () => {
  const now = new Date("2026-12-31T06:00:00.000Z"); // 13:00 WIB

  it("adds urgency, vulnerability cap, medical, group size, and waiting time", () => {
    const p = computePriority(
      {
        urgency: "immediate",
        vulnerable: ["elderly", "infant_child", "pregnant"],
        needs: ["medical"],
        peopleCount: 6,
        sourceTimestamp: "2026-12-31T04:00:00.000Z",
      },
      now,
    );
    expect(p.breakdown.map((b) => b.points)).toEqual([50, 30, 10, 10, 4]);
    expect(p.score).toBe(100);
    expect(p.band).toBe("P1");
  });

  it("uses band thresholds and handles missing or future timestamps", () => {
    expect(computePriority({ urgency: "urgent", vulnerable: ["elderly"], needs: ["food"], sourceTimestamp: new Date(now.getTime() + 8 * 3_600_000).toISOString() }, now).score).toBe(45);
    expect(computePriority({ urgency: "urgent", vulnerable: [], needs: ["food"] }, now).band).toBe("P3");
    expect(computePriority({ urgency: "urgent", vulnerable: [], needs: ["medical"] }, now).band).toBe("P2");
    expect(computePriority({ urgency: "routine", vulnerable: [], needs: ["food"] }, now).band).toBe("P3");
    expect(computePriority({ urgency: "immediate", vulnerable: [], needs: ["food"], sourceTimestamp: "2026-12-30T00:00:00.000Z" }, now).score).toBe(60);
  });
});

function report(id: string, text: string, timestamp: string, overrides: Partial<Report> = {}): Report {
  const base = extractReport({ id, text: `${text} di Cikokol`, timestamp, sender: "Resident A" }, timestamp);
  if (!base) throw new Error(`not a report: ${text}`);
  return { ...base, id: `r-${id}`, ...overrides };
}

describe("dedupe and clustering", () => {
  const now = new Date("2026-12-31T06:00:00.000Z");
  const a = report("m1", "Air sudah naik, kami terjebak 6 orang. Ada bayi. Butuh evakuasi sekarang, air bersih dan makanan", "2026-12-31T00:20:00.000Z");
  const b = report("m2", "Air makin tinggi, kami terjebak di lantai 2. Ada bayi. Tolong evakuasi segera, air bersih", "2026-12-31T00:23:00.000Z");
  const otherFamily = report("m3", "Butuh air bersih untuk 5 orang, sumur kami keruh", "2026-12-31T03:18:00.000Z");
  const otherNeed = report("m4", "Bayi kami kehabisan susu dan popok, mohon bantuan makanan", "2026-12-31T01:40:00.000Z");
  const noLocation = report("m5", "Mohon bantu, tetangga saya sakit keras dan butuh obat", "2026-12-31T02:58:00.000Z", { locationNormalized: null });

  it("merges same-incident duplicates and keeps other families separate", () => {
    const cases = buildCases([a, b, otherFamily, otherNeed, noLocation], [], now);
    expect(cases).toHaveLength(4);
    const merged = cases.find((c) => c.reportIds.length === 2)!;
    expect(merged.reportIds).toEqual(["r-m1", "r-m2"]);
    expect(merged.peopleCount).toBe(6);
    expect(merged.priority.band).toBe("P1");
  });

  it("supports manual split and merge, with peopleCount as max", () => {
    const split = buildCases([a, b, otherFamily], [{ type: "split", reportId: "r-m2" }], now);
    expect(split).toHaveLength(3);
    const merged = buildCases(
      [a, b, otherFamily, otherNeed],
      [
        { type: "split", reportId: "r-m2" },
        { type: "merge", reportIds: ["r-m1", "r-m4"] },
      ],
      now,
    );
    const manual = merged.find((c) => c.reportIds.includes("r-m4"))!;
    expect(manual.reportIds.sort()).toEqual(["r-m1", "r-m4"]);
    expect(manual.peopleCount).toBe(6);
  });
});

describe("extraction rules and schema", () => {
  it("ignores announcements but keeps first-person needs", () => {
    expect(isLikelyReport("Info: stok makanan di posko sudah cukup, terima kasih.")).toBe(false);
    expect(isLikelyReport("Posko sudah buka, yang butuh bantuan silakan datang.")).toBe(false);
    expect(isLikelyReport("Di Cikokol butuh air bersih untuk 5 orang, sumur kami keruh.")).toBe(true);
  });

  it("flags urgent reports and missing locations for clarification", () => {
    const urgent = extractReport(
      { id: "m9", sender: "A", text: "SEGERA! Air sudah naik ke atap, kami terjebak 6 orang di Cikokol. Ada bayi. Butuh evakuasi sekarang, air bersih dan makanan.", timestamp: "2026-12-31T00:20:00.000Z" },
      "2026-12-31T00:20:00.000Z",
    )!;
    expect(urgent.urgency).toBe("immediate");
    expect(urgent.needs).toEqual(expect.arrayContaining(["evacuation", "clean_water", "food"]));
    expect(urgent.peopleCount).toBe(6);

    const noLoc = extractReports(parseWhatsAppChat("Mohon bantu, tetangga saya sakit keras dan butuh obat. Kami tidak tahu harus ke mana."))[0];
    expect(noLoc.locationNormalized).toBeNull();
    expect(noLoc.needsClarification).toBe(true);
  });

  it("validates LLM output shape and rejects unknown enum values", () => {
    const ok = extractionResponseSchema.safeParse({ reports: [{ message_id: "m1", is_report: true, summary: "x", needs: ["food"], vulnerable: [], urgency: "urgent", location_text: "Cikokol", needs_clarification: false, confidence: 0.8 }] });
    expect(ok.success).toBe(true);
    const bad = extractionResponseSchema.safeParse({ reports: [{ message_id: "m1", is_report: true, summary: "x", needs: ["teleport"], vulnerable: [], urgency: "urgent", location_text: "Cikokol", needs_clarification: false, confidence: 0.8 }] });
    expect(bad.success).toBe(false);
  });

  it("coerces drifted LLM output instead of dropping the batch", () => {
    const { reports } = normalizeExtraction([
      {
        message_id: 7,
        is_report: "true",
        summary: "  Butuh air dan obat  ",
        needs: ["medical_care", "water", "teleport"],
        vulnerable: ["children", "old"],
        people_count: "6",
        urgency: "High",
        location_text: "Cikokol",
        needs_clarification: "false",
        confidence: 87,
      },
      { message_id: "m2", is_report: false },
      { nope: true },
    ]);
    expect(reports).toHaveLength(2);
    expect(reports[0]).toMatchObject({
      message_id: "7",
      is_report: true,
      summary: "Butuh air dan obat",
      needs: ["medical", "clean_water"],
      vulnerable: expect.arrayContaining(["elderly", "infant_child"]),
      people_count: 6,
      urgency: "immediate",
      confidence: 0.87,
    });
    expect(reports[1]).toMatchObject({ message_id: "m2", is_report: false, urgency: "routine", needs: [] });
    expect(normalizeExtraction({ reports: "nope" }).reports).toEqual([]);
  });

  it("round-trips workspace backups and rejects invalid files", () => {
    const ws: WorkspaceState = {
      reports: [
        {
          id: "r1",
          messageId: "m1",
          importedAt: "2026-12-31T00:00:00.000Z",
          sourceExcerptRedacted: "butuh air bersih di [MASKED]",
          summary: "Butuh air bersih",
          needs: ["clean_water"],
          vulnerable: ["elderly"],
          urgency: "urgent",
          locationText: "Cikokol",
          locationNormalized: {
            area: "Cikokol",
            district: "Tangerang",
            city: "Kota Tangerang",
            region: "Banten, Indonesia",
            timezone: "Asia/Jakarta",
            source: "pack",
            lat: -6.18,
            lng: 106.63,
            confidence: 0.9,
          },
          locationConfidence: 0.9,
          confidence: 0.8,
          needsClarification: false,
          extractionSource: "llm",
        },
      ],
      actions: [{ type: "merge", reportIds: ["r1", "r2"] }],
      meta: { c1: { status: "assigned", assignedTo: "Fajar" } },
      lastImportAt: "2026-12-31T00:00:00.000Z",
      extractionSource: "llm",
    };
    const text = serializeBackup(ws, new Date("2026-12-31T01:00:00.000Z"));
    expect(parseBackup(text)).toEqual(ws);
    expect(parseBackup(JSON.stringify(ws))).toEqual(ws);
    expect(parseBackup("not json")).toBeNull();
    expect(parseBackup(JSON.stringify({ reports: [{ id: "x" }] }))).toBeNull();

    // Backups made before the global location model still restore.
    const legacy = JSON.parse(text);
    legacy.workspace.reports[0].locationNormalized = { kelurahan: "Cikokol", kecamatan: "Tangerang", lat: -6.18, lng: 106.63, confidence: 0.9 };
    expect(parseBackup(JSON.stringify(legacy))?.reports[0].locationNormalized).toMatchObject({ area: "Cikokol", district: "Tangerang" });
  });

  it("reproduces the trilingual synthetic dev-set metrics", () => {
    const r = evaluate();
    expect(r.dataset.samples).toBe(3);
    expect(r.dataset.messages).toBe(118);
    expect(r.dataset.labeled).toBe(97);
    expect(r.dataset.trueReports).toBe(53);
    expect(r.filter.f1).toBeGreaterThan(0.9);
    expect(r.urgency.accuracy).toBeGreaterThan(0.9);
    expect(r.needs.f1).toBeGreaterThan(0.9);
    expect(r.location.accuracy).toBeGreaterThan(0.9);
    expect(r.dedupe.fp).toBe(0);
    expect(r.dedupe.f1).toBeGreaterThan(0.9);
  });
});
