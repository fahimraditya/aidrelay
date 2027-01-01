import { z } from "zod";
import { NEEDS, STATUSES, URGENCY, VULNERABLE, type WorkspaceState } from "./types";

const locationSchema = z
  .object({
    area: z.string().optional(),
    district: z.string().optional(),
    city: z.string().optional(),
    region: z.string().optional(),
    timezone: z.string().optional(),
    source: z.enum(["pack", "search", "pin"]).optional(),
    // Legacy fields from backups made before the global location model.
    kelurahan: z.string().optional(),
    kecamatan: z.string().optional(),
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
    confidence: z.number().min(0).max(1),
  })
  .transform((l) => ({
    ...(l.area ?? l.kelurahan ? { area: l.area ?? l.kelurahan } : {}),
    ...(l.district ?? l.kecamatan ? { district: l.district ?? l.kecamatan } : {}),
    ...(l.city ? { city: l.city } : {}),
    ...(l.region ? { region: l.region } : {}),
    ...(l.timezone ? { timezone: l.timezone } : {}),
    ...(l.source ? { source: l.source } : {}),
    lat: l.lat,
    lng: l.lng,
    confidence: l.confidence,
  }))
  .nullable();

const reportSchema = z.object({
  id: z.string().min(1),
  messageId: z.string(),
  sourceTimestamp: z.string().optional(),
  importedAt: z.string(),
  sourceExcerptRedacted: z.string(),
  summary: z.string(),
  needs: z.array(z.enum(NEEDS)),
  vulnerable: z.array(z.enum(VULNERABLE)),
  peopleCount: z.number().int().min(1).max(500).optional(),
  urgency: z.enum(URGENCY),
  locationText: z.string(),
  locationNormalized: locationSchema,
  locationConfidence: z.number().min(0).max(1),
  confidence: z.number().min(0).max(1),
  needsClarification: z.boolean(),
  clarificationReason: z.string().optional(),
  userEdited: z.boolean().optional(),
  extractionSource: z.enum(["rules", "llm", "manual"]),
});

const actionSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("merge"), reportIds: z.tuple([z.string(), z.string()]) }),
  z.object({ type: z.literal("split"), reportId: z.string() }),
]);

const metaSchema = z.object({
  status: z.enum(STATUSES).catch("new"),
  assignedTo: z.string().optional(),
  notes: z.string().optional(),
});

const workspaceSchema = z.object({
  reports: z.array(reportSchema).max(5000),
  actions: z.array(actionSchema).max(20000).default([]),
  meta: z.record(z.string(), metaSchema).default({}),
  lastImportAt: z.string().optional(),
  extractionSource: z.enum(["rules", "llm", "mixed", "manual"]).optional(),
});

const backupSchema = z.union([
  z.object({ app: z.literal("aidrelay"), version: z.number(), workspace: workspaceSchema }),
  workspaceSchema,
]);

/** Returns the workspace from a backup file, or null when the file is not a valid AidRelay backup. */
export function parseBackup(text: string): WorkspaceState | null {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  const parsed = backupSchema.safeParse(raw);
  if (!parsed.success) return null;
  return "workspace" in parsed.data ? (parsed.data.workspace as WorkspaceState) : (parsed.data as WorkspaceState);
}

export function serializeBackup(ws: WorkspaceState, now: Date): string {
  return JSON.stringify({ app: "aidrelay", version: 1, exportedAt: now.toISOString(), workspace: ws }, null, 2);
}
