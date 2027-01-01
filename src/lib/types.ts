import { z } from "zod";

export const NEEDS = [
  "medical",
  "evacuation",
  "clean_water",
  "food",
  "medicine",
  "clothing",
  "shelter",
  "electricity",
  "communication",
  "other",
] as const;
export const VULNERABLE = ["elderly", "infant_child", "pregnant", "disability", "ill"] as const;
export const URGENCY = ["immediate", "urgent", "routine"] as const;
export const STATUSES = ["new", "assigned", "done"] as const;

export type Need = (typeof NEEDS)[number];
export type Vulnerable = (typeof VULNERABLE)[number];
export type Urgency = (typeof URGENCY)[number];
export type Status = (typeof STATUSES)[number];
export type Band = "P1" | "P2" | "P3";

export const NEED_LABELS: Record<Need, string> = {
  medical: "Medical care",
  evacuation: "Evacuation",
  clean_water: "Clean water",
  food: "Food",
  medicine: "Medicine",
  clothing: "Clothing & bedding",
  shelter: "Shelter",
  electricity: "Electricity",
  communication: "Communication",
  other: "Other",
};

export const VULNERABLE_LABELS: Record<Vulnerable, string> = {
  elderly: "Elderly",
  infant_child: "Infant / child",
  pregnant: "Pregnant",
  disability: "Disability",
  ill: "Ill / injured",
};

export const URGENCY_LABELS: Record<Urgency, string> = {
  immediate: "Immediate",
  urgent: "Urgent",
  routine: "Routine",
};

export const STATUS_LABELS: Record<Status, string> = {
  new: "New",
  assigned: "Assigned",
  done: "Done",
};

export const BAND_LABELS: Record<Band, string> = {
  P1: "Critical",
  P2: "High",
  P3: "Routine",
};

export interface WaMessage {
  id: string;
  timestamp?: string; // ISO 8601
  sender: string;
  text: string;
}

export interface RedactionHit {
  type: "phone" | "email" | "nik" | "sender" | "house" | "name" | "manual";
  token: string;
  messageId: string;
  count: number;
}

export interface RedactionResult {
  messages: WaMessage[];
  hits: RedactionHit[];
}

export interface LocationInfo {
  /** Neighbourhood, village, or locality (kelurahan, colony, barrio). */
  area?: string;
  /** County, sub-district, or borough (kecamatan, taluka, district). */
  district?: string;
  city?: string;
  /** State/province and country, e.g. "Maharashtra, India". */
  region?: string;
  lat: number;
  lng: number;
  confidence: number;
  /** IANA timezone when the source knows it (bundled region packs). */
  timezone?: string;
  source?: "pack" | "search" | "pin";
}

export interface Extraction {
  is_report: boolean;
  summary: string;
  needs: Need[];
  vulnerable: Vulnerable[];
  people_count?: number;
  urgency: Urgency;
  location_text: string;
  needs_clarification: boolean;
  clarification_reason?: string;
  confidence: number;
}

export const extractionSchema = z.object({
  is_report: z.boolean(),
  summary: z.string().max(240),
  needs: z.array(z.enum(NEEDS)),
  vulnerable: z.array(z.enum(VULNERABLE)),
  people_count: z.number().int().min(1).max(500).optional(),
  urgency: z.enum(URGENCY),
  location_text: z.string().max(160),
  needs_clarification: z.boolean(),
  clarification_reason: z.string().max(160).optional(),
  confidence: z.number().min(0).max(1),
});

export const extractionReportSchema = z.object({
  message_id: z.string(),
  is_report: z.boolean(),
  summary: z.string().max(240),
  needs: z.array(z.enum(NEEDS)),
  vulnerable: z.array(z.enum(VULNERABLE)),
  people_count: z.number().int().min(1).max(500).nullable().optional(),
  urgency: z.enum(URGENCY),
  location_text: z.string().max(160),
  needs_clarification: z.boolean(),
  clarification_reason: z.string().max(160).nullable().optional(),
  confidence: z.number().min(0).max(1),
});

export const extractionResponseSchema = z.object({
  reports: z.array(extractionReportSchema),
});

export interface PriorityBreakdownItem {
  label: string;
  points: number;
  max: number;
  detail: string;
}

export interface Priority {
  score: number;
  band: Band;
  breakdown: PriorityBreakdownItem[];
}

export interface Report {
  id: string;
  messageId: string;
  sourceTimestamp?: string;
  importedAt: string;
  sourceExcerptRedacted: string;
  summary: string;
  needs: Need[];
  vulnerable: Vulnerable[];
  peopleCount?: number;
  urgency: Urgency;
  locationText: string;
  locationNormalized: LocationInfo | null;
  locationConfidence: number;
  confidence: number;
  needsClarification: boolean;
  clarificationReason?: string;
  userEdited?: boolean;
  extractionSource: "rules" | "llm" | "manual";
}

export interface ClusterCase {
  id: string;
  reportIds: string[];
  mergedCount: number;
  summary: string;
  needs: Need[];
  vulnerable: Vulnerable[];
  peopleCount?: number;
  urgency: Urgency;
  locationText: string;
  locationNormalized: LocationInfo | null;
  locationConfidence: number;
  needsClarification: boolean;
  clarificationReason?: string;
  sourceTimestamp?: string;
  earliestTimestamp?: string;
  priority: Priority;
  primaryReportId: string;
}

export interface CaseMeta {
  status: Status;
  assignedTo?: string;
  notes?: string;
}

export type ClusterAction =
  | { type: "merge"; reportIds: [string, string] }
  | { type: "split"; reportId: string };

export interface WorkspaceState {
  reports: Report[];
  actions: ClusterAction[];
  meta: Record<string, CaseMeta>;
  lastImportAt?: string;
  extractionSource?: "rules" | "llm" | "mixed" | "manual";
}
