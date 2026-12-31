import { LABELS, SAMPLE_CHAT, type DatasetLabel } from "../data/sample";
import { buildCases } from "./dedupe";
import { extractReports } from "./extractor";
import { parseWhatsAppChat } from "./parser";
import { redactMessages } from "./redact";
import type { Report } from "./types";

export const EVAL_NOW = new Date("2026-12-31T06:00:00.000Z"); // 13:00 WIB, after the sample chat

function prf(tp: number, fp: number, fn: number) {
  const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
  const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
  const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;
  return { precision, recall, f1, tp, fp, fn };
}

const r3 = (n: number) => Math.round(n * 1000) / 1000;

export function evaluate(
  labels: DatasetLabel[] = LABELS,
  raw: string = SAMPLE_CHAT,
  now: Date = EVAL_NOW,
) {
  const parsed = parseWhatsAppChat(raw);
  const { messages } = redactMessages(parsed);
  const reports = extractReports(messages, now.toISOString());
  const byMessage = new Map(reports.map((r) => [r.messageId, r]));

  let tp = 0;
  let fp = 0;
  let fn = 0;
  let tn = 0;
  for (const label of labels) {
    const predicted = byMessage.has(label.messageId);
    if (label.is_report && predicted) tp += 1;
    else if (label.is_report && !predicted) fn += 1;
    else if (!label.is_report && predicted) fp += 1;
    else tn += 1;
  }

  const trueLabels = labels.filter((l) => l.is_report);
  let urgencyCorrect = 0;
  let urgencyTotal = 0;
  let needTp = 0;
  let needFp = 0;
  let needFn = 0;
  let locCorrect = 0;
  let locTotal = 0;
  for (const label of trueLabels) {
    const pred = byMessage.get(label.messageId);
    if (label.urgency) {
      urgencyTotal += 1;
      if (pred?.urgency === label.urgency) urgencyCorrect += 1;
    }
    if (label.needs) {
      const truth = new Set(label.needs);
      const predicted = new Set(pred?.needs ?? []);
      for (const n of predicted) {
        if (truth.has(n)) needTp += 1;
        else needFp += 1;
      }
      for (const n of truth) if (!predicted.has(n)) needFn += 1;
    }
    if (label.kelurahan) {
      locTotal += 1;
      if (pred?.locationNormalized?.kelurahan === label.kelurahan) locCorrect += 1;
    }
  }

  const cases = buildCases(reports, [], now);
  const caseByReport = new Map<string, string>();
  for (const c of cases) for (const id of c.reportIds) caseByReport.set(id, c.id);

  let dTp = 0;
  let dFp = 0;
  let dFn = 0;
  for (let i = 0; i < trueLabels.length; i += 1) {
    for (let j = i + 1; j < trueLabels.length; j += 1) {
      const a = trueLabels[i];
      const b = trueLabels[j];
      const sameTruth = Boolean(a.incident && a.incident === b.incident);
      const ra = byMessage.get(a.messageId);
      const rb = byMessage.get(b.messageId);
      const samePred = Boolean(ra && rb && caseByReport.get(ra.id) === caseByReport.get(rb.id));
      if (sameTruth && samePred) dTp += 1;
      else if (!sameTruth && samePred) dFp += 1;
      else if (sameTruth && !samePred) dFn += 1;
    }
  }

  const bands = { P1: 0, P2: 0, P3: 0 };
  for (const c of cases) bands[c.priority.band] += 1;

  const filter = prf(tp, fp, fn);
  const needs = prf(needTp, needFp, needFn);
  const dedupe = prf(dTp, dFp, dFn);

  return {
    dataset: {
      messages: parsed.length,
      labeled: labels.length,
      trueReports: trueLabels.length,
      predictedReports: reports.length,
    },
    filter: { ...filter, precision: r3(filter.precision), recall: r3(filter.recall), f1: r3(filter.f1), tn },
    urgency: { accuracy: r3(urgencyTotal ? urgencyCorrect / urgencyTotal : 0), correct: urgencyCorrect, total: urgencyTotal },
    needs: { ...needs, precision: r3(needs.precision), recall: r3(needs.recall), f1: r3(needs.f1) },
    location: { accuracy: r3(locTotal ? locCorrect / locTotal : 0), correct: locCorrect, total: locTotal },
    dedupe: { ...dedupe, precision: r3(dedupe.precision), recall: r3(dedupe.recall), f1: r3(dedupe.f1) },
    priorityBands: bands,
    clusters: {
      total: cases.length,
      mergedDuplicates: cases.filter((c) => c.mergedCount > 1).length,
    },
  };
}

export type EvalResults = ReturnType<typeof evaluate>;

/** For reports flagged earlier but not caught, used by dev checks. */
export function missingReports(labels: DatasetLabel[], reports: Report[]): string[] {
  const predicted = new Set(reports.map((r) => r.messageId));
  return labels.filter((l) => l.is_report && !predicted.has(l.messageId)).map((l) => l.messageId);
}
