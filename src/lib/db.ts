import type { LocationInfo, WorkspaceState } from "./types";

// Dexie is imported lazily so server rendering never touches IndexedDB.
interface WorkspaceRow {
  id: string;
  state: WorkspaceState;
  updatedAt: string;
}

let dbPromise: Promise<{ workspaces: { get(id: string): Promise<WorkspaceRow | undefined>; put(row: WorkspaceRow): Promise<string> } }> | null = null;

function getDb() {
  if (typeof window === "undefined") return null;
  if (!dbPromise) {
    dbPromise = import("dexie").then(({ default: Dexie }) => {
      const db = new Dexie("aidrelay") as unknown as {
        version(n: number): { stores(schema: Record<string, string>): unknown };
        workspaces: { get(id: string): Promise<WorkspaceRow | undefined>; put(row: WorkspaceRow): Promise<string> };
      };
      db.version(1).stores({ workspaces: "id" });
      return db;
    });
  }
  return dbPromise;
}

const KEY = "default";

type LegacyLocation = LocationInfo & { kelurahan?: string; kecamatan?: string };

/** Older saves stored Indonesian-only location fields; carry them into the global model. */
function upgrade(state: WorkspaceState): WorkspaceState {
  return {
    ...state,
    reports: state.reports.map((r) => {
      const l = r.locationNormalized as LegacyLocation | null;
      if (!l || l.area || l.district || (!l.kelurahan && !l.kecamatan)) return r;
      const { kelurahan, kecamatan, ...rest } = l;
      return { ...r, locationNormalized: { ...rest, area: l.area ?? kelurahan, district: l.district ?? kecamatan } };
    }),
  };
}

export async function loadWorkspace(): Promise<WorkspaceState | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  try {
    const saved = (await db.workspaces.get(KEY))?.state;
    return saved ? upgrade(saved) : undefined;
  } catch {
    return undefined;
  }
}

export async function saveWorkspace(state: WorkspaceState): Promise<void> {
  const db = await getDb();
  if (!db) return;
  try {
    await db.workspaces.put({ id: KEY, state, updatedAt: new Date().toISOString() });
  } catch {
    // Storage full or private mode: the session still works in memory.
  }
}

export function emptyWorkspace(): WorkspaceState {
  return { reports: [], actions: [], meta: {} };
}
