import { NextResponse } from "next/server";
import { z } from "zod";
import { normalizeExtraction, type NormalizedExtraction } from "@/lib/llm-normalize";
import type { Extraction } from "@/lib/types";

const requestSchema = z.object({
  messages: z
    .array(
      z.object({
        id: z.string().min(1).max(20),
        timestamp: z.string().max(40).optional(),
        sender: z.string().max(80),
        text: z.string().min(1).max(2000),
      }),
    )
    .min(1)
    .max(200),
});

const NEEDS = ["medical", "evacuation", "clean_water", "food", "medicine", "clothing", "shelter", "electricity", "communication", "other"];
const VULNERABLE = ["elderly", "infant_child", "pregnant", "disability", "ill"];

const SYSTEM_PROMPT = `You triage WhatsApp messages for flood-relief volunteers working in any city or country.
Messages may be written in any language (for example English, Indonesian, Spanish, Hindi, Tagalog) and have already been redacted. Extract ONLY actionable requests for help from residents or field volunteers.

Ignore: greetings, prayers, announcements, news, warnings, logistics/volunteer coordination, donation drives, "stock is available" notices, thanks, and questions that are not requests for help.
is_report = true only when a specific person/group needs aid or rescue.

Return strict JSON: {"reports":[{"message_id":"...","is_report":true,"summary":"...","needs":[...],"vulnerable":[...],"people_count":3,"urgency":"immediate|urgent|routine","location_text":"...","needs_clarification":false,"clarification_reason":"...","confidence":0.8}]}
Include one object for EVERY message id, including non-reports (is_report:false with empty/default fields).

Field rules:
- summary: one short neutral sentence in the message's own language (max 160 chars), no names or phone numbers.
- needs: subset of [${NEEDS.join(", ")}].
- vulnerable: subset of [${VULNERABLE.join(", ")}].
- urgency: "immediate" = life-threatening / rescue now / trapped / severe breathing / labor / rising water; "urgent" = aid needed today but not life-threatening right now; "routine" = scheduled or low-urgency logistics.
- location_text: copy the place wording from the message in its original language (neighbourhood, village, street, landmark, city, country). Never invent a location.
- people_count: only when the message states a number; otherwise omit.
- needs_clarification: true if location is missing/ambiguous or the report is too vague to act on.
- confidence: 0 to 1 for your extraction.`;

function buildUserPrompt(messages: z.infer<typeof requestSchema>["messages"]) {
  return messages
    .map((m) => `[${m.id}] timestamp=${m.timestamp ?? "unknown"} sender=${m.sender}\n${m.text}`)
    .join("\n\n");
}

function parseJsonContent(content: string) {
  const stripped = content.trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "");
  const candidates: string[] = [stripped];
  const objStart = stripped.indexOf("{");
  const objEnd = stripped.lastIndexOf("}");
  if (objStart >= 0 && objEnd > objStart) candidates.push(stripped.slice(objStart, objEnd + 1));
  const arrStart = stripped.indexOf("[");
  const arrEnd = stripped.lastIndexOf("]");
  if (arrStart >= 0 && arrEnd > arrStart) candidates.push(stripped.slice(arrStart, arrEnd + 1));
  for (const candidate of candidates) {
    try {
      return JSON.parse(candidate) as unknown;
    } catch {
      // Try the next extraction window.
    }
  }
  throw new Error("Model did not return JSON");
}

async function callModel(
  messages: z.infer<typeof requestSchema>["messages"],
  config: { base: string; key: string; model: string },
) {
  const res = await fetch(`${config.base.replace(/\/$/, "")}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.key}`,
    },
    body: JSON.stringify({
      model: config.model,
      temperature: 0.1,
      max_tokens: 3000,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: buildUserPrompt(messages) },
      ],
    }),
    signal: AbortSignal.timeout(50_000),
    cache: "no-store",
  });
  if (!res.ok) {
    if (res.status === 429) throw new Error("The AI provider is rate-limiting requests — try again in a minute");
    if (res.status === 503) throw new Error("The AI provider is temporarily unavailable");
    throw new Error(`The AI provider returned an error (${res.status})`);
  }
  const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new Error("Empty model response");
  const { reports } = normalizeExtraction(parseJsonContent(content));
  if (!reports.length) throw new Error("Model response had no usable reports");
  return reports;
}

export async function POST(req: Request) {
  const length = Number(req.headers.get("content-length") ?? 0);
  if (length > 250_000) return NextResponse.json({ error: "Payload too large" }, { status: 413 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid messages payload" }, { status: 400 });

  const base = process.env.LLM_API_BASE;
  const key = process.env.LLM_API_KEY;
  const model = process.env.LLM_MODEL;
  if (!base || !key || !model) {
    return NextResponse.json(
      {
        mode: "unavailable",
        reports: [],
        reason: "No AI provider is configured on this deployment (set LLM_API_BASE, LLM_API_KEY and LLM_MODEL)",
      },
      { status: 503 },
    );
  }

  try {
    const reports: NormalizedExtraction[] = [];
    for (let i = 0; i < parsed.data.messages.length; i += 30) {
      const batch = parsed.data.messages.slice(i, i + 30);
      reports.push(...(await callModel(batch, { base, key, model })));
    }
    const ids = new Set(parsed.data.messages.map((m) => m.id));
    return NextResponse.json({ mode: "llm", model, reports: reports.filter((r) => ids.has(r.message_id)) });
  } catch (error) {
    // No message content is logged; only a generic failure reason.
    const reason = error instanceof Error ? error.message.slice(0, 120) : "LLM error";
    return NextResponse.json({ mode: "error", reports: [], reason }, { status: 502 });
  }
}

/** Server-side mapping helper kept next to the schema for future server-side callers. */
export type LlmExtraction = Extraction & { message_id: string };
