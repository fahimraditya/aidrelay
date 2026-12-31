import type { Band, Need, Priority, PriorityBreakdownItem, Urgency, Vulnerable } from "./types";

export const URGENCY_POINTS: Record<Urgency, number> = { immediate: 50, urgent: 30, routine: 10 };

export interface PriorityInput {
  urgency: Urgency;
  vulnerable: Vulnerable[];
  needs: Need[];
  peopleCount?: number;
  sourceTimestamp?: string;
  importedAt?: string;
}

export function bandFor(score: number): Band {
  if (score >= 70) return "P1";
  if (score >= 40) return "P2";
  return "P3";
}

export function waitingHours(sourceTimestamp: string | undefined, now: Date): number {
  if (!sourceTimestamp) return 0;
  const t = Date.parse(sourceTimestamp);
  if (Number.isNaN(t)) return 0;
  return Math.max(0, (now.getTime() - t) / 3_600_000);
}

export function computePriority(input: PriorityInput, now: Date = new Date()): Priority {
  const urgencyPts = URGENCY_POINTS[input.urgency];
  const vulnPts = Math.min(30, input.vulnerable.length * 15);
  const hasMedical = input.needs.includes("medical") || input.needs.includes("medicine");
  const medicalPts = hasMedical ? 10 : 0;
  const people = input.peopleCount ?? 0;
  const peoplePts = people >= 5 ? 10 : 0;
  const hours = waitingHours(input.sourceTimestamp ?? input.importedAt, now);
  const waitPts = Math.min(10, Math.round(hours * 2));

  const breakdown: PriorityBreakdownItem[] = [
    { label: "Urgency", points: urgencyPts, max: 50, detail: input.urgency },
    {
      label: "Vulnerable groups",
      points: vulnPts,
      max: 30,
      detail: input.vulnerable.length ? `${input.vulnerable.length} group(s) × 15` : "none identified",
    },
    {
      label: "Medical need",
      points: medicalPts,
      max: 10,
      detail: hasMedical ? "medical care or medicine needed" : "no medical need",
    },
    {
      label: "Group size",
      points: peoplePts,
      max: 10,
      detail: people ? `${people} people` : "not stated",
    },
    {
      label: "Waiting time",
      points: waitPts,
      max: 10,
      detail: hours >= 5 ? `${Math.floor(hours)}h since first report` : `${Math.floor(hours)}h since first report (2 pts/hour)`,
    },
  ];

  const score = Math.min(100, breakdown.reduce((sum, b) => sum + b.points, 0));
  return { score, band: bandFor(score), breakdown };
}
