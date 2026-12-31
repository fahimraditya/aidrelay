import type { WaMessage } from "./types";

// [31/12/26, 08.15] Budi: text   OR   31/12/2026, 08.15 - Budi: text
const BRACKET_RE =
  /^\[(\d{1,2})[/.](\d{1,2})[/.](\d{2,4})[,\s]+(\d{1,2})[.:](\d{2})(?:[.:]\d{2})?\]\s*([^:]{1,60}):\s*([\s\S]*)$/;
const DASH_RE =
  /^(\d{1,2})[/.](\d{1,2})[/.](\d{2,4})[,\s]+(\d{1,2})[.:](\d{2})(?:[.:]\d{2})?\s*[-–]\s*([^:]{1,60}):\s*([\s\S]*)$/;
// System line: "31/12/26, 08.15 - Budi added you" (no "Sender:" part)
const SYSTEM_RE = /^\[?\d{1,2}[/.]\d{1,2}[/.]\d{2,4}[,\s]+\d{1,2}[.:]\d{2}/;

function toJakartaIso(
  day: string,
  month: string,
  year: string,
  hour: string,
  minute: string,
): string | undefined {
  const d = Number(day);
  const mo = Number(month);
  let y = Number(year);
  if (y < 100) y += 2000;
  const h = Number(hour);
  const mi = Number(minute);
  if (mo < 1 || mo > 12 || d < 1 || d > 31 || h > 23 || mi > 59) return undefined;
  const check = new Date(Date.UTC(y, mo - 1, d));
  if (check.getUTCMonth() !== mo - 1 || check.getUTCDate() !== d) return undefined;
  // WhatsApp exports local time; the project targets Jakarta (UTC+7).
  return new Date(Date.UTC(y, mo - 1, d, h - 7, mi)).toISOString();
}

export function parseWhatsAppChat(raw: string): WaMessage[] {
  const lines = raw.replace(/\r\n?/g, "\n").split("\n");
  const messages: WaMessage[] = [];
  let current: WaMessage | null = null;
  let counter = 0;

  for (const rawLine of lines) {
    const line = rawLine.replace(/[\u200e\u200f\ufeff]/g, "").trimEnd();
    if (!line.trim()) continue;

    const m = BRACKET_RE.exec(line) ?? DASH_RE.exec(line);
    if (m) {
      const [, day, month, year, hour, minute, sender, text] = m;
      counter += 1;
      current = {
        id: `m${counter}`,
        timestamp: toJakartaIso(day, month, year, hour, minute),
        sender: sender.trim(),
        text: text.trim(),
      };
      messages.push(current);
      continue;
    }
    if (SYSTEM_RE.test(line.trim())) {
      current = null;
      continue;
    }
    if (current) {
      current.text = `${current.text}\n${line.trim()}`.trim();
    }
  }

  if (messages.length > 0) return messages;

  // Pasted chat without timestamps: one line = one message.
  return lines
    .map((l) => l.replace(/[\u200e\u200f\ufeff]/g, "").trim())
    .filter(Boolean)
    .map((text, i) => ({ id: `m${i + 1}`, sender: "Resident", text }));
}

/** Rebuild a readable chat from parsed messages (used by the redaction preview). */
export function formatChatPreview(messages: WaMessage[]): string {
  return messages
    .map((m) => {
      const time = m.timestamp
        ? new Date(m.timestamp).toLocaleString("en-GB", {
            timeZone: "Asia/Jakarta",
            day: "2-digit",
            month: "short",
            hour: "2-digit",
            minute: "2-digit",
          })
        : "no time";
      return `[${time}] ${m.sender}: ${m.text}`;
    })
    .join("\n");
}
