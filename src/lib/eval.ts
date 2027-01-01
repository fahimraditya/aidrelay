import { SAMPLE_CHATS, type ChatSample, type DatasetLabel } from "../data/sample";
import { buildCases } from "./dedupe";
import { extractReports } from "./extractor";
import { parseWhatsAppChat } from "./parser";
import { redactMessages } from "./redact";
import type { Report } from "./types";

function prf(tp: number, fp: number, fn: number) {
  const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
  const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
  const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;
  return { precision, recall, f1, tp, fp, fn };
}

const r3 = (n: number) => Math.round(n * 1000) / 1000;

/**
 * Runs the deterministic rules extractor over the bundled dev chats (Indonesian,
 * English, Spanish) and reports one aggregate table. `sample.now` is the clock
 * for waiting-time scoring so the numbers are reproducible on any day.
 */
export function evaluate(samples: ChatSample[] = SAMPLE_CHATS) {
  let messages = 0;
  let labeled = 0;
  let trueReportCount = 0;
  let predictedReportCount = 0;
  let tp = 0;
  let fp = 0;
  let fn = 0;
  let tn = 0;
  let urgencyCorrect = 0;
  let urgencyTotal = 0;
  let needTp = 0;
  let needFp = 0;
  let needFn = 0;
  let locCorrect = 0;
  let locTotal = 0;
  let dTp = 0;
  let dFp = 0;
  let dFn = 0;
  let clusterTotal = 0;
  let mergedClusters = 0;
  const bands = { P1: 0, P2: 0, P3: 0 };

  for (const sample of samples) {
    const now = new Date(sample.now);
    const parsed = parseWhatsAppChat(sample.chat, sample.timeZone);
    messages += parsed.length;
    labeled += sample.labels.length;
    const { messages: redacted } = redactMessages(parsed);
    const reports = extractReports(redacted, sample.now);
    predictedReportCount += reports.length;
    const byMessage = new Map(reports.map((r) => [r.messageId, r]));

    for (const label of sample.labels) {
      const predicted = byMessage.has(label.messageId);
      if (label.is_report && predicted) tp += 1;
      else if (label.is_report && !predicted) fn += 1;
      else if (!label.is_report && predicted) fp += 1;
      else tn += 1;
    }

    const trueLabels = sample.labels.filter((l) => l.is_report);
    trueReportCount += trueLabels.length;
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
      if (label.area) {
        locTotal += 1;
        const loc = pred?.locationNormalized;
        if (loc?.area === label.area && (!label.district || loc.district === label.district)) locCorrect += 1;
      }
    }

    const cases = buildCases(reports, [], now);
    clusterTotal += cases.length;
    mergedClusters += cases.filter((c) => c.mergedCount > 1).length;
    for (const c of cases) bands[c.priority.band] += 1;
    const caseByReport = new Map<string, string>();
    for (const c of cases) for (const id of c.reportIds) caseByReport.set(id, c.id);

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
  }

  const filter = prf(tp, fp, fn);
  const needs = prf(needTp, needFp, needFn);
  const dedupe = prf(dTp, dFp, dFn);

  return {
    dataset: {
      samples: samples.length,
      messages,
      labeled,
      trueReports: trueReportCount,
      predictedReports: predictedReportCount,
    },
    filter: { ...filter, precision: r3(filter.precision), recall: r3(filter.recall), f1: r3(filter.f1), tn },
    urgency: { accuracy: r3(urgencyTotal ? urgencyCorrect / urgencyTotal : 0), correct: urgencyCorrect, total: urgencyTotal },
    needs: { ...needs, precision: r3(needs.precision), recall: r3(needs.recall), f1: r3(needs.f1) },
    location: { accuracy: r3(locTotal ? locCorrect / locTotal : 0), correct: locCorrect, total: locTotal },
    dedupe: { ...dedupe, precision: r3(dedupe.precision), recall: r3(dedupe.recall), f1: r3(dedupe.f1) },
    priorityBands: bands,
    clusters: {
      total: clusterTotal,
      mergedDuplicates: mergedClusters,
    },
  };
}

export type EvalResults = ReturnType<typeof evaluate>;

/** For reports flagged earlier but not caught, used by dev checks. */
export function missingReports(labels: DatasetLabel[], reports: Report[]): string[] {
  const predicted = new Set(reports.map((r) => r.messageId));
  return labels.filter((l) => l.is_report && !predicted.has(l.messageId)).map((l) => l.messageId);
}
