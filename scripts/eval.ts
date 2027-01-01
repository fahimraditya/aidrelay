import { writeFileSync } from "node:fs";
import { evaluate } from "../src/lib/eval";

const results = evaluate();
writeFileSync(new URL("../src/data/eval-results.json", import.meta.url), `${JSON.stringify(results, null, 2)}\n`);

const pct = (n: number) => `${(n * 100).toFixed(1)}%`;
console.log("AidRelay evaluation — trilingual synthetic dev set (rules extractor, no LLM)");
console.log(`Samples: ${results.dataset.samples} | messages: ${results.dataset.messages} | labeled: ${results.dataset.labeled} | true reports: ${results.dataset.trueReports}`);
console.log(`Report filter   P ${pct(results.filter.precision)}  R ${pct(results.filter.recall)}  F1 ${pct(results.filter.f1)}`);
console.log(`Urgency         acc ${pct(results.urgency.accuracy)} (${results.urgency.correct}/${results.urgency.total})`);
console.log(`Needs (micro)   P ${pct(results.needs.precision)}  R ${pct(results.needs.recall)}  F1 ${pct(results.needs.f1)}`);
console.log(`Location        acc ${pct(results.location.accuracy)} (${results.location.correct}/${results.location.total})`);
console.log(`Dedupe (pairs)  P ${pct(results.dedupe.precision)}  R ${pct(results.dedupe.recall)}  F1 ${pct(results.dedupe.f1)}`);
console.log(`Clusters: ${results.clusters.total} | merged duplicates: ${results.clusters.mergedDuplicates} | bands:`, results.priorityBands);
