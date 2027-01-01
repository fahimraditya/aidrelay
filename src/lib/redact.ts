import type { RedactionHit, RedactionResult, WaMessage } from "./types";

const NIK_RE = /(?<![\d-])(?:\d[\s.-]?){15}\d(?![\d-])/g;
// International (+91 98200 12345), grouped local ((415) 555-0199, 612 345 678) and Indonesian (0812-…).
const PHONE_RE =
  /(?<![\d+])(?:\+\d{1,3}(?:[\s.-]?\(?\d{1,5}\)?){1,4}[\s.-]?\d{2,5}|(?:\(\d{2,4}\)[\s.-]?|\d{3,5}[\s.-])\d{3,5}[\s.-]?\d{3,4}|(?:62|0)[\s.-]?8(?:[\s.-]?\d){7,11})(?!\d)/g;
const EMAIL_RE = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
const HOUSE_RE =
  /\b(?:No\.?|Number|Nomor|Número|Nomer|Rumah|House|Hse\.?|Flat|Apt\.?|Apartment|Unit|Room|Suite|Plot|Door|Portal|Piso|Puerta|Blok|Block|Bldg\.?|Building|Kav\.?|Kavling)\s*(?:[A-Z]{1,2}[\s.-]?)?\d+[A-Za-z]?(?:[-/]\s?[A-Za-z0-9]{1,4})?(?:,?\s*(?:Wing|Block|Tower)\s*[A-Z0-9]{1,3})?/gi;

export const REDACTION_TOKENS: Record<string, string> = {
  phone: "[PHONE]",
  email: "[EMAIL]",
  nik: "[ID_NUMBER]",
  house: "[HOUSE_NO]",
  name: "[NAME]",
  manual: "[MASKED]",
};

function escapeRegExp(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function lettersFor(n: number): string {
  let out = "";
  let x = n;
  do {
    out = String.fromCharCode(65 + (x % 26)) + out;
    x = Math.floor(x / 26) - 1;
  } while (x >= 0);
  return out;
}

function redactText(
  text: string,
  messageId: string,
  hits: RedactionHit[],
  realNames: string[],
) {
  let out = text;
  const add = (type: RedactionHit["type"], token: string, count: number) => {
    if (count > 0) hits.push({ type, token, messageId, count });
  };

  let n = 0;
  out = out.replace(NIK_RE, () => {
    n += 1;
    return REDACTION_TOKENS.nik;
  });
  add("nik", REDACTION_TOKENS.nik, n);

  n = 0;
  out = out.replace(PHONE_RE, () => {
    n += 1;
    return REDACTION_TOKENS.phone;
  });
  add("phone", REDACTION_TOKENS.phone, n);

  n = 0;
  out = out.replace(EMAIL_RE, () => {
    n += 1;
    return REDACTION_TOKENS.email;
  });
  add("email", REDACTION_TOKENS.email, n);

  n = 0;
  out = out.replace(HOUSE_RE, () => {
    n += 1;
    return REDACTION_TOKENS.house;
  });
  add("house", REDACTION_TOKENS.house, n);

  for (const name of realNames) {
    if (name.length < 3) continue;
    const re = new RegExp(`\\b${escapeRegExp(name)}\\b`, "gi");
    n = 0;
    out = out.replace(re, () => {
      n += 1;
      return REDACTION_TOKENS.name;
    });
    add("name", REDACTION_TOKENS.name, n);
  }
  return out;
}

/**
 * Redacts direct identifiers before any text leaves the browser.
 * Raw senders/numbers are never returned or stored; only tokens and counts.
 */
export function redactMessages(messages: WaMessage[]): RedactionResult {
  const hits: RedactionHit[] = [];
  const senderTokens = new Map<string, string>();
  const realNames: string[] = [];

  for (const m of messages) {
    const key = m.sender.trim().toLowerCase();
    if (!senderTokens.has(key)) {
      if (key && key !== "resident") realNames.push(m.sender.trim());
      senderTokens.set(key, `Resident ${lettersFor(senderTokens.size)}`);
    }
  }

  let senderHitCount = 0;
  const out = messages.map((m) => {
    const key = m.sender.trim().toLowerCase();
    let sender = senderTokens.get(key) ?? "Resident A";
    // Pasted chats have a generic sender: keep it readable, not a fake identity.
    if (key === "resident") sender = "Resident";
    senderHitCount += 1;
    return {
      ...m,
      sender,
      text: redactText(m.text, m.id, hits, realNames),
    };
  });

  if (senderHitCount > 0) {
    hits.unshift({
      type: "sender",
      token: "Resident A/B/C…",
      messageId: "*",
      count: senderHitCount,
    });
  }
  return { messages: out, hits };
}

/** Replace the first occurrence of a chosen word in one message. */
export function maskWord(messages: WaMessage[], messageId: string, word: string): RedactionResult {
  if (/^\[[A-Z_]+\]$/.test(word.trim())) return { messages, hits: [] };
  const clean = word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
  if (!clean) return { messages, hits: [] };
  let hit: RedactionHit | null = null;
  const out = messages.map((m) => {
    if (m.id !== messageId || hit) return m;
    const re = new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegExp(clean)}(?![\\p{L}\\p{N}])`, "u");
    if (!re.test(m.text)) return m;
    hit = { type: "manual", token: REDACTION_TOKENS.manual, messageId, count: 1 };
    return { ...m, text: m.text.replace(re, REDACTION_TOKENS.manual) };
  });
  return { messages: out, hits: hit ? [hit] : [] };
}
