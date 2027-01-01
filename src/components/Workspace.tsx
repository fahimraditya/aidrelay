"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileText,
  Info,
  Loader2,
  MapPin,
  Merge,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Split,
  Trash2,
  Upload,
  UserPlus,
  X,
} from "lucide-react";
import { SAMPLE_CHATS, type ChatSample } from "@/data/sample";
import { parseBackup, serializeBackup } from "@/lib/backup";
import { emptyWorkspace, loadWorkspace, saveWorkspace } from "@/lib/db";
import { buildCases } from "@/lib/dedupe";
import { buildExportText, BAND_STYLES, formatRelative, formatTime, STATUS_STYLES, timeZoneLabel } from "@/lib/format";
import { locationLabel } from "@/lib/gazetteer";
import { reversePlace, searchPlaces, type GeocodePlace } from "@/lib/geocode";
import { parseWhatsAppChat } from "@/lib/parser";
import { runExtraction } from "@/lib/pipeline";
import { maskWord, redactMessages } from "@/lib/redact";
import {
  BAND_LABELS,
  NEED_LABELS,
  NEEDS,
  STATUS_LABELS,
  URGENCY_LABELS,
  VULNERABLE,
  VULNERABLE_LABELS,
  type Band,
  type CaseMeta,
  type ClusterAction,
  type ClusterCase,
  type LocationInfo,
  type Need,
  type RedactionHit,
  type Report,
  type Status,
  type Urgency,
  type Vulnerable,
  type WaMessage,
  type WorkspaceState,
} from "@/lib/types";

const TriageMap = dynamic(() => import("./TriageMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center rounded-[4px] border border-line-strong bg-[#e6dfd0] text-sm text-muted">
      <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading map…
    </div>
  ),
});

type Stage = "input" | "redact" | "results";

const REDACTION_LABELS: Record<RedactionHit["type"], string> = {
  sender: "Sender names",
  phone: "Phone numbers",
  email: "Email addresses",
  nik: "ID / NIK numbers",
  house: "House numbers",
  name: "Names in text",
  manual: "Manually masked",
};

const SOURCE_LABELS: Record<NonNullable<WorkspaceState["extractionSource"]>, string> = {
  llm: "AI extraction · LLM",
  rules: "Rules engine · demo fallback",
  mixed: "Mixed · AI + rules",
  manual: "Manual entries",
};

function sortCases(cases: ClusterCase[], meta: Record<string, CaseMeta>) {
  const weight = (c: ClusterCase) => (meta[c.id]?.status === "done" ? -1000 : 0);
  return [...cases].sort((a, b) => weight(b) - weight(a) || b.priority.score - a.priority.score || b.mergedCount - a.mergedCount);
}

/**
 * Opens a native <dialog> modally. The browser handles inertness, Esc, focus
 * return and (where `closedby` is supported) light dismiss; the pointer
 * fallback covers browsers without `closedby`.
 */
function useModalDialog() {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    dialog.showModal();
    dialog.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    if ("closedBy" in HTMLDialogElement.prototype) return;

    const outside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let pressedOutside = false;
    const onDown = (e: PointerEvent) => { pressedOutside = outside(e); };
    const onUp = (e: PointerEvent) => { if (pressedOutside && outside(e)) dialog.close(); };
    dialog.addEventListener("pointerdown", onDown);
    dialog.addEventListener("pointerup", onUp);
    return () => {
      dialog.removeEventListener("pointerdown", onDown);
      dialog.removeEventListener("pointerup", onUp);
    };
  }, []);

  return ref;
}

export default function Workspace() {
  const [stage, setStage] = useState<Stage>("input");
  const [raw, setRaw] = useState("");
  const [chatTimeZone, setChatTimeZone] = useState<string | undefined>(undefined);
  const [draft, setDraft] = useState<WaMessage[]>([]);
  const [hits, setHits] = useState<RedactionHit[]>([]);
  const [pinPicking, setPinPicking] = useState(false);
  const [ws, setWs] = useState<WorkspaceState>(emptyWorkspace);
  const [hydrated, setHydrated] = useState(false);
  // Deterministic during prerender; set to the real clock after mount.
  const [now, setNow] = useState(() => new Date(0));
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [bandFilter, setBandFilter] = useState<"all" | Band>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | Status>("all");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingLabel, setLoadingLabel] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const backupRef = useRef<HTMLInputElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    if (stage !== "results") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const cards = rootRef.current?.querySelectorAll("[data-case-card]");
    if (!cards?.length) return;
    gsap.from(cards, { y: 12, autoAlpha: 0, duration: 0.35, stagger: 0.03, ease: "power2.out" });
  }, { scope: rootRef, dependencies: [stage], revertOnUpdate: true });

  useEffect(() => {
    let alive = true;
    loadWorkspace().then((saved) => {
      if (!alive) return;
      if (saved && saved.reports.length > 0) {
        setWs(saved);
        setStage("results");
      }
      setNow(new Date());
      setHydrated(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (hydrated) void saveWorkspace(ws);
  }, [ws, hydrated]);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  const cases = useMemo(() => buildCases(ws.reports, ws.actions, now), [ws.reports, ws.actions, now]);
  const sorted = useMemo(() => sortCases(cases, ws.meta), [cases, ws.meta]);
  const metaFor = (caseId: string): CaseMeta => ws.meta[caseId] ?? { status: "new" };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sorted.filter((c) => {
      if (bandFilter !== "all" && c.priority.band !== bandFilter) return false;
      if (statusFilter !== "all" && metaFor(c.id).status !== statusFilter) return false;
      if (!q) return true;
      const hay = [c.summary, locationLabel(c.locationNormalized), c.locationText, ...c.needs.map((n) => NEED_LABELS[n])]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sorted, bandFilter, statusFilter, query, ws.meta]);

  // Fall back to the top case when nothing is selected (or the selected case disappeared).
  const selected = cases.find((c) => c.id === selectedId) ?? sorted[0] ?? null;

  const redactionCounts = useMemo(() => {
    const counts: Partial<Record<RedactionHit["type"], number>> = {};
    for (const h of hits) counts[h.type] = (counts[h.type] ?? 0) + h.count;
    return counts;
  }, [hits]);

  function prepare(rawInput: string, timeZone: string | undefined = chatTimeZone) {
    const msgs = parseWhatsAppChat(rawInput, timeZone);
    if (!msgs.length) {
      setToast("No messages found. Paste a WhatsApp chat first.");
      return;
    }
    const result = redactMessages(msgs);
    setDraft(result.messages);
    setHits(result.hits);
    setStage("redact");
  }

  async function handleFile(file: File | undefined) {
    if (!file) return;
    if (file.size > 300_000) {
      setToast("File is too large (max 300 KB). Paste the chat instead.");
      return;
    }
    const text = await file.text();
    setRaw(text);
    prepare(text);
  }

  function handleMask(messageId: string, word: string) {
    const result = maskWord(draft, messageId, word);
    if (!result.hits.length) return;
    setDraft(result.messages);
    setHits((prev) => [...prev, ...result.hits]);
  }

  async function handleTriage() {
    if (!draft.length || loading) return;
    setLoading(true);
    setLoadingLabel(`Reading ${draft.length} messages and separating aid requests…`);
    try {
      const importedAt = new Date().toISOString();
      const run = await runExtraction(draft, importedAt);
      const batch = Date.now().toString(36);
      const newReports: Report[] = run.reports.map((r) => ({ ...r, id: `r-${batch}-${r.messageId}`, importedAt }));
      const mergedSource: WorkspaceState["extractionSource"] = ws.reports.length === 0
        ? run.source
        : ws.extractionSource === run.source
          ? run.source
          : "mixed";
      setWs({
        reports: [...ws.reports, ...newReports],
        actions: ws.actions,
        meta: ws.meta,
        lastImportAt: importedAt,
        extractionSource: mergedSource,
      });
      setNote(run.source === "rules" ? run.note ?? "The built-in rules engine handled this chat." : null);
      setStage("results");
      setSelectedId(null);
      setNow(new Date());
      setRaw("");
      setChatTimeZone(undefined);
      setDraft([]);
      setHits([]);
      setPinPicking(false);
      setToast(newReports.length ? `${newReports.length} aid request${newReports.length > 1 ? "s" : ""} added.` : "No actionable aid requests found in this chat.");
    } catch {
      setToast("Triage failed unexpectedly. Your existing workspace was not changed.");
    } finally {
      setLoading(false);
    }
  }

  function setCaseMeta(caseId: string, patch: Partial<CaseMeta>) {
    setWs((prev) => {
      const current: CaseMeta = prev.meta[caseId] ?? { status: "new" };
      return { ...prev, meta: { ...prev.meta, [caseId]: { ...current, ...patch } } };
    });
  }

  function updateCase(c: ClusterCase, patch: Partial<Report>) {
    setWs((prev) => ({
      ...prev,
      reports: prev.reports.map((r) => (c.reportIds.includes(r.id) ? { ...r, ...patch, userEdited: true } : r)),
    }));
  }

  function splitReport(c: ClusterCase, reportId: string) {
    setWs((prev) => {
      const actions: ClusterAction[] = [...prev.actions, { type: "split", reportId }];
      const nextCases = buildCases(prev.reports, actions, now);
      const oldMeta = prev.meta[c.id];
      const meta = { ...prev.meta };
      if (oldMeta) {
        for (const nc of nextCases) {
          if (nc.reportIds.some((id) => c.reportIds.includes(id)) && !meta[nc.id]) meta[nc.id] = oldMeta;
        }
      }
      return { ...prev, actions, meta };
    });
    setToast("Report split into its own case.");
  }

  function mergeCases(c: ClusterCase, targetId: string) {
    const target = cases.find((x) => x.id === targetId);
    if (!target) return;
    const actions: ClusterAction[] = [...ws.actions, { type: "merge", reportIds: [c.reportIds[0], target.reportIds[0]] }];
    const nextCases = buildCases(ws.reports, actions, now);
    const merged = nextCases.find((nc) => nc.reportIds.includes(c.reportIds[0]) && nc.reportIds.includes(target.reportIds[0]));
    const meta = { ...ws.meta };
    if (merged) meta[merged.id] = ws.meta[c.id] ?? ws.meta[target.id] ?? { status: "new" };
    setWs({ ...ws, actions, meta });
    if (merged) setSelectedId(merged.id);
    setToast("Cases merged. You can still split individual reports.");
  }

  function deleteCase(c: ClusterCase) {
    if (!window.confirm(`Delete ${c.mergedCount} report${c.mergedCount > 1 ? "s" : ""} in this case? This cannot be undone.`)) return;
    setWs((prev) => {
      const removed = new Set(c.reportIds);
      const meta = { ...prev.meta };
      delete meta[c.id];
      return {
        ...prev,
        reports: prev.reports.filter((r) => !removed.has(r.id)),
        actions: prev.actions.filter((a) => (a.type === "split" ? !removed.has(a.reportId) : !removed.has(a.reportIds[0]) && !removed.has(a.reportIds[1]))),
        meta,
      };
    });
    if (selectedId === c.id) setSelectedId(null);
    setToast("Case deleted.");
  }

  function addManualReport(report: Report) {
    setWs((prev) => ({
      ...prev,
      reports: [...prev.reports, report],
      extractionSource: prev.reports.length === 0 ? "manual" : prev.extractionSource,
      lastImportAt: report.importedAt,
    }));
    setManualOpen(false);
    setStage("results");
    setNote(null);
    setSelectedId(null);
    setToast("Manual report added.");
  }

  function exportBackup() {
    const blob = new Blob([serializeBackup(ws, new Date())], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `aidrelay-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setToast("Backup downloaded. Keep it private: it contains redacted reports, not raw chats.");
  }

  async function importBackup(file: File | undefined) {
    if (!file) return;
    if (file.size > 2_000_000) {
      setToast("Backup file is too large (max 2 MB).");
      return;
    }
    const imported = parseBackup(await file.text());
    if (!imported) {
      setToast("That file is not a valid AidRelay backup.");
      return;
    }
    if (!window.confirm(`Replace the current workspace with ${imported.reports.length} report(s) from this backup?`)) return;
    setWs(imported);
    setSelectedId(null);
    setReviewEmpty();
    setStage(imported.reports.length ? "results" : "input");
    setNote(null);
    setNow(new Date());
    setToast(`Backup restored: ${imported.reports.length} report(s).`);
  }

  function resetWorkspace() {
    if (!window.confirm("Clear the whole workspace (all reports, notes and assignments)? This cannot be undone.")) return;
    setWs(emptyWorkspace());
    setSelectedId(null);
    setReviewEmpty();
    setToast("Workspace cleared.");
  }

  function setReviewEmpty() {
    setStage("input");
    setRaw("");
    setChatTimeZone(undefined);
    setDraft([]);
    setHits([]);
    setPinPicking(false);
  }

  function startNewChat() {
    setStage("input");
    setRaw("");
    setChatTimeZone(undefined);
    setDraft([]);
    setHits([]);
    setPinPicking(false);
    window.setTimeout(() => document.getElementById("workspace")?.scrollIntoView({ behavior: "smooth", block: "start" }), 30);
  }

  async function handleMapPick(lat: number, lng: number) {
    if (!selected) return;
    setPinPicking(false);
    const { location } = await reversePlace(lat, lng);
    updateCase(selected, {
      locationNormalized: location,
      locationText: location.area ?? location.city ?? `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
      locationConfidence: 1,
      needsClarification: false,
      clarificationReason: undefined,
    });
    setToast("Pin set on the map.");
  }

  useEffect(() => {
    if (!pinPicking) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPinPicking(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pinPicking]);

  const source = ws.extractionSource;
  const isRulesOnly = source === "rules" || source === "manual";
  const hasReports = ws.reports.length > 0;

  return (
    <div ref={rootRef} className="space-y-4">
      {stage === "input" && (
        <InputStage
          raw={raw}
          setRaw={setRaw}
          hasReports={hasReports}
          fileRef={fileRef}
          onFile={handleFile}
          onSample={(sample) => {
            setRaw(sample.chat);
            setChatTimeZone(sample.timeZone);
            prepare(sample.chat, sample.timeZone);
          }}
          onPrepare={() => prepare(raw)}
          onManual={() => setManualOpen(true)}
        />
      )}

      {stage === "redact" && (
        <RedactStage
          messages={draft}
          counts={redactionCounts}
          timeZone={chatTimeZone}
          loading={loading}
          onBack={() => setStage("input")}
          onMask={handleMask}
          onTriage={handleTriage}
        />
      )}

      {stage === "results" && (
        <div className="overflow-hidden rounded-[6px] border border-line-strong bg-paper">
          <div className="border-b border-line-strong p-5 sm:p-6">
            <div className="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
              <div>
                <p className="kicker">Triage workspace</p>
                <h3 className="mt-2 max-w-2xl font-display text-[clamp(1.9rem,3.2vw,2.9rem)] leading-[0.95] font-extrabold tracking-[-0.04em] text-ink">
                  Your aid queue, sorted by who needs help first.
                </h3>
                {source && (
                  <p className="mt-3 inline-flex items-center gap-2 text-[12px] font-medium text-muted">
                    <span className={`h-2 w-2 rounded-full ${isRulesOnly ? "bg-amber" : "bg-forest"}`} aria-hidden="true" />
                    {SOURCE_LABELS[source]}
                  </p>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={startNewChat} className="btn btn-outline px-3 text-[13px]">
                  <Plus className="h-4 w-4" aria-hidden="true" /> New chat
                </button>
                <button type="button" onClick={() => setManualOpen(true)} className="btn btn-outline px-3 text-[13px]">
                  <FileText className="h-4 w-4" aria-hidden="true" /> Add manually
                </button>
                <button type="button" onClick={() => setExportOpen(true)} disabled={!cases.length} className="btn btn-primary px-3 text-[13px]">
                  <Copy className="h-4 w-4" aria-hidden="true" /> Export to WhatsApp
                </button>
                <span className="mx-1 hidden h-6 w-px bg-line-strong sm:block" aria-hidden="true" />
                <button type="button" onClick={exportBackup} title="Download JSON backup" aria-label="Download JSON backup" className="btn-icon">
                  <Download className="h-4 w-4" aria-hidden="true" />
                </button>
                <button type="button" onClick={() => backupRef.current?.click()} title="Restore from JSON backup" aria-label="Restore from JSON backup" className="btn-icon">
                  <Upload className="h-4 w-4" aria-hidden="true" />
                </button>
                <input ref={backupRef} type="file" accept=".json,application/json" className="hidden" onChange={(e) => { void importBackup(e.target.files?.[0]); e.target.value = ""; }} />
                <button type="button" onClick={resetWorkspace} title="Clear workspace" aria-label="Clear workspace" className="btn-icon hover:border-clay hover:text-[#a83a1c]">
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          <div className="p-4 sm:p-5 lg:p-6">
            {note && (
              <div className="mb-5 flex items-start gap-2 border-l-2 border-amber bg-[#f6ecd9] px-4 py-3 text-xs leading-relaxed text-[#65470f]">
                <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  <strong className="font-bold">Rules fallback.</strong> {note.replace(/\.$/, "")}. Redaction still runs first, and the queue below is usable. Retry the same chat when AI extraction is available.
                </span>
              </div>
            )}

            {!hasReports ? (
              <div className="flex flex-col items-center px-4 py-16 text-center">
                <span className="flex h-12 w-12 items-center justify-center rounded-[4px] border border-line-strong text-forest">
                  <FileText className="h-5 w-5" aria-hidden="true" />
                </span>
                <p className="mt-4 font-display text-2xl font-bold tracking-[-0.02em]">No actionable requests yet.</p>
                <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">This chat may only contain announcements or coordination. Try another chat, or add a report you received by phone.</p>
                <div className="mt-5 flex flex-wrap justify-center gap-2">
                  <button type="button" onClick={startNewChat} className="btn btn-primary">Try another chat</button>
                  <button type="button" onClick={() => setManualOpen(true)} className="btn btn-outline">Add manually</button>
                </div>
              </div>
            ) : (
              <>
                <StatsRow cases={cases} metaFor={metaFor} />

                <div className="mt-5 flex flex-col gap-3 border-b border-line-strong pb-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="relative w-full lg:max-w-[280px]">
                    <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
                    <input
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Search needs, place, summary…"
                      aria-label="Search cases"
                      className="field h-11 py-2 pr-3 pl-9"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex rounded-[4px] border border-line-strong bg-paper p-0.5" role="group" aria-label="Filter by priority">
                      {(["all", "P1", "P2", "P3"] as const).map((b) => (
                        <button
                          key={b}
                          type="button"
                          onClick={() => setBandFilter(b)}
                          aria-pressed={bandFilter === b}
                          className={`min-h-10 rounded-[3px] px-2.5 font-display text-[11px] font-bold tracking-[0.05em] uppercase transition-colors sm:px-3 ${
                            bandFilter === b ? "bg-ink text-paper" : "text-muted hover:bg-paper-2 hover:text-ink"
                          }`}
                        >
                          {b === "all" ? "All" : `${b} · ${BAND_LABELS[b]}`}
                        </button>
                      ))}
                    </div>
                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value as "all" | Status)}
                      aria-label="Filter by status"
                      className="h-11 rounded-[4px] border border-line-strong bg-paper px-2.5 font-display text-[11px] font-bold tracking-[0.05em] text-ink uppercase"
                    >
                      <option value="all">All statuses</option>
                      {(["new", "assigned", "done"] as const).map((s) => (
                        <option key={s} value={s}>{STATUS_LABELS[s]}</option>
                      ))}
                    </select>
                    <span className="num px-1 text-[11px] font-semibold tracking-[0.08em] text-muted uppercase">
                      {filtered.length} of {cases.length}
                    </span>
                  </div>
                </div>

                <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)] xl:grid-cols-[minmax(0,340px)_minmax(0,1fr)_minmax(0,400px)]">
                  <div className="scroll-thin order-1 max-h-[460px] space-y-2 overflow-y-auto pr-1 lg:row-span-2 lg:max-h-[760px] xl:row-span-1 xl:max-h-[760px]">
                    {filtered.length === 0 ? (
                      <div className="border border-dashed border-line-strong px-4 py-10 text-center text-sm text-muted">
                        No cases match these filters.
                        <button type="button" onClick={() => { setBandFilter("all"); setStatusFilter("all"); setQuery(""); }} className="mt-2 block w-full font-semibold text-forest underline underline-offset-2">Clear filters</button>
                      </div>
                    ) : (
                      filtered.map((c) => (
                        <CaseCard key={c.id} c={c} meta={metaFor(c.id)} now={now} selected={c.id === selected?.id} onSelect={() => setSelectedId(c.id)} />
                      ))
                    )}
                  </div>

                  <div className="order-2 h-[400px] min-h-[320px] sm:h-[460px] xl:order-2 xl:h-[760px]">
                    <TriageMap
                      cases={filtered}
                      selectedId={selected?.id ?? null}
                      onSelect={setSelectedId}
                      pickMode={pinPicking}
                      onPick={(lat, lng) => void handleMapPick(lat, lng)}
                    />
                  </div>

                  <div className="order-3 lg:col-span-2 xl:col-span-1">
                    {selected ? (
                      <DetailPanel
                        c={selected}
                        meta={metaFor(selected.id)}
                        now={now}
                        allCases={sorted}
                        reports={ws.reports}
                        onMeta={(patch) => setCaseMeta(selected.id, patch)}
                        onPatch={(patch) => updateCase(selected, patch)}
                        onSplit={(reportId) => splitReport(selected, reportId)}
                        onMerge={(targetId) => mergeCases(selected, targetId)}
                        onDelete={() => deleteCase(selected)}
                        pinPicking={pinPicking}
                        onPickPin={() => setPinPicking((v) => !v)}
                      />
                    ) : (
                      <div className="flex h-full min-h-[220px] items-center justify-center rounded-[4px] border border-dashed border-line-strong p-6 text-center text-sm text-muted">
                        Select a case to see its priority breakdown and source messages.
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {loading && (
        <div className="fixed inset-0 z-[1200] flex items-center justify-center bg-ink/60 p-4" role="alert" aria-live="assertive">
          <div className="w-full max-w-sm rounded-[6px] border border-line-strong bg-paper p-6 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[4px] bg-forest text-white">
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
            </div>
            <p className="mt-4 font-display text-2xl font-bold tracking-[-0.02em]">Triage in progress</p>
            <p className="mt-1 text-sm leading-relaxed text-muted">{loadingLabel}</p>
            <p className="mt-3 text-[11px] font-medium text-muted">Only the redacted text is being processed. Keep this tab open.</p>
          </div>
        </div>
      )}

      {exportOpen && <ExportModal cases={sorted} meta={ws.meta} now={now} onClose={() => setExportOpen(false)} onCopied={() => setToast("Summary copied. Paste it into your WhatsApp group.")} />}
      {manualOpen && <ManualReportModal onClose={() => setManualOpen(false)} onAdd={addManualReport} />}

      {toast && (
        <div className="fixed bottom-5 left-1/2 z-[1300] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 rounded-[4px] border border-white/10 bg-ink px-4 py-3 text-center text-sm font-semibold text-paper shadow-xl" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}

function InputStage({
  raw,
  setRaw,
  hasReports,
  fileRef,
  onFile,
  onSample,
  onPrepare,
  onManual,
}: {
  raw: string;
  setRaw: (s: string) => void;
  hasReports: boolean;
  fileRef: React.RefObject<HTMLInputElement | null>;
  onFile: (f: File | undefined) => void;
  onSample: (sample: ChatSample) => void;
  onPrepare: () => void;
  onManual: () => void;
}) {
  return (
    <div className="overflow-hidden rounded-[6px] border border-line-strong bg-paper">
      <div className="grid gap-0 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="p-5 sm:p-7 lg:p-9">
          <p className="kicker">01 / Paste the chat</p>
          <h3 className="mt-3 max-w-xl font-display text-[clamp(1.9rem,3vw,2.8rem)] leading-[0.96] font-extrabold tracking-[-0.04em] text-ink">
            Give AidRelay the group chat you are drowning in.
          </h3>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted">
            Copy a WhatsApp conversation or upload an exported{" "}
            <code className="rounded-[2px] bg-paper-2 px-1.5 py-0.5 font-mono text-xs text-ink">.txt</code>. Timestamps are read when present. Nothing is sent anywhere until you have reviewed the redactions.
          </p>

          <label htmlFor="wa-chat" className="sr-only">WhatsApp chat</label>
          <textarea
            id="wa-chat"
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
            placeholder={"[31/12/26, 07.12] Warga: Mohon bantu, nenek saya sakit dan butuh obat. Kami di Kelapa Dua…\n\nPaste the messy version: forwards, greetings, duplicates and all."}
            className="scroll-thin field mt-5 h-64 resize-y p-4 text-base leading-relaxed sm:h-72"
          />

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => fileRef.current?.click()} className="btn btn-outline">
              <Upload className="h-4 w-4" aria-hidden="true" /> Upload .txt
            </button>
            <input ref={fileRef} type="file" accept=".txt,text/plain" className="hidden" onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ""; }} />
            <button type="button" onClick={onPrepare} disabled={!raw.trim()} className="btn btn-primary sm:ml-auto">
              Preview &amp; redact <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <p className="mt-3 text-xs text-muted">
            {hasReports ? "Your existing workspace is saved in this browser. A new chat is added to it." : "No account, no upload to a database. The workspace lives in this browser."}
          </p>
        </div>

        <aside className="flex flex-col justify-between gap-6 border-t border-line-strong bg-paper-2/70 p-5 sm:p-7 lg:border-t-0 lg:border-l">
          <div>
            <p className="font-display text-[11px] font-bold tracking-[0.16em] text-muted uppercase">What will happen</p>
            <ol className="mt-4 space-y-4">
              {[
                ["Redact in your browser", "Phone numbers, NIK/KK, house numbers and names are replaced with tokens before anything leaves the page."],
                ["Review every message", "Click any word to mask it too. You decide what the AI is allowed to read."],
                ["Get a sorted aid queue", "Actionable requests become cases, duplicates merge, and a transparent score puts the most urgent first."],
              ].map(([title, body], i) => (
                <li key={title} className="flex gap-3">
                  <span className="num w-5 shrink-0 font-display text-[13px] font-bold text-forest">0{i + 1}</span>
                  <div>
                    <p className="text-sm font-semibold text-ink">{title}</p>
                    <p className="mt-1 text-xs leading-relaxed text-muted">{body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <div className="border-t border-ink/20 pt-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-ink">
              <ShieldCheck className="h-4 w-4 text-forest" aria-hidden="true" /> Try a sample group chat
            </div>
            <p className="mt-2 text-xs leading-relaxed text-muted">
              Realistic synthetic flood chats with urgent rescues, duplicates, announcements and fake PII to test redaction. Pick a region and language:
            </p>
            <div className="mt-3 space-y-2">
              {SAMPLE_CHATS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onSample(s)}
                  className="block w-full rounded-[4px] border border-line-strong bg-white px-3 py-2 text-left transition-colors hover:border-forest"
                >
                  <span className="flex items-center justify-between gap-2 text-xs font-semibold text-ink">
                    {s.label}
                    <span className="rounded-[2px] bg-paper-2 px-1.5 py-0.5 text-[10px] font-bold tracking-[0.06em] text-muted uppercase">{s.language}</span>
                  </span>
                  <span className="mt-1 block text-[11px] leading-snug text-muted">{s.context}</span>
                </button>
              ))}
            </div>
            <button type="button" onClick={onManual} className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-forest underline underline-offset-4 hover:text-forest-deep">
              <UserPlus className="h-3.5 w-3.5" aria-hidden="true" /> Or add a phone report manually
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}

function MaskedText({ text, onMask }: { text: string; onMask: (word: string) => void }) {
  const parts = text.split(/(\[[A-Z_]+\])/g);
  return (
    <>
      {parts.map((part, i) => {
        if (/^\[[A-Z_]+\]$/.test(part)) {
          return (
            <mark key={i} className="mx-0.5 rounded-[2px] border border-[#a9c9bd] bg-[#dbe9e2] px-1.5 py-0.5 font-mono text-[11px] font-bold text-[#175044]">
              {part}
            </mark>
          );
        }
        return part.split(/(\s+)/).map((word, j) => {
          if (!word.trim()) return <span key={`${i}-${j}`}>{word}</span>;
          const clean = word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
          if (!clean) return <span key={`${i}-${j}`}>{word}</span>;
          return (
            <button
              key={`${i}-${j}`}
              type="button"
              onClick={() => onMask(clean)}
              title="Click to mask this word"
              className="-mx-0.5 rounded-[2px] px-0.5 transition-colors hover:bg-[#f6e1d9] hover:text-[#9a3215]"
            >
              {word}
            </button>
          );
        });
      })}
    </>
  );
}

function RedactStage({
  messages,
  counts,
  timeZone,
  loading,
  onBack,
  onMask,
  onTriage,
}: {
  messages: WaMessage[];
  counts: Partial<Record<RedactionHit["type"], number>>;
  timeZone?: string;
  loading: boolean;
  onBack: () => void;
  onMask: (messageId: string, word: string) => void;
  onTriage: () => void;
}) {
  const chips = (Object.keys(REDACTION_LABELS) as RedactionHit["type"][]).filter((k) => (counts[k] ?? 0) > 0);
  return (
    <div className="overflow-hidden rounded-[6px] border border-line-strong bg-paper">
      <div className="flex flex-col gap-4 border-b border-line-strong p-5 sm:p-7 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="kicker">02 / Review before sending</p>
          <h3 className="mt-3 max-w-2xl font-display text-[clamp(1.9rem,3vw,2.8rem)] leading-[0.96] font-extrabold tracking-[-0.04em] text-ink">
            This is exactly what the AI will see.
          </h3>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted">
            Direct identifiers are already replaced. Click any word to mask it as{" "}
            <code className="rounded-[2px] bg-paper-2 px-1.5 py-0.5 font-mono text-xs text-ink">[MASKED]</code>. The raw chat stays in this tab and is never sent or saved.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] font-semibold text-forest">
            {chips.length === 0 ? (
              <span className="text-muted">No direct identifiers found. Still skim for names and sensitive details.</span>
            ) : (
              chips.map((k) => (
                <span key={k} className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5" aria-hidden="true" /> {counts[k]} {REDACTION_LABELS[k].toLowerCase()}
                </span>
              ))
            )}
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button type="button" onClick={onBack} disabled={loading} className="btn btn-outline">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Edit chat
          </button>
          <button type="button" onClick={onTriage} disabled={loading || !messages.length} className="btn btn-primary">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null} Triage {messages.length} messages
          </button>
        </div>
      </div>

      <div className="grid gap-0 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="scroll-thin max-h-[600px] space-y-2 overflow-y-auto p-4 sm:p-5">
          {messages.map((m) => (
            <div key={m.id} className="rounded-[4px] border border-line bg-white px-4 py-3">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-medium text-muted">
                <span className="font-semibold text-ink">{m.sender}</span>
                <span className="num">{m.timestamp ? `${formatTime(m.timestamp, timeZone)} ${timeZoneLabel(m.timestamp, timeZone)}` : "no timestamp"}</span>
                <span className="num text-muted/60">#{m.id}</span>
              </div>
              <p className="mt-1.5 text-sm leading-7 text-ink">
                <MaskedText text={m.text} onMask={(word) => onMask(m.id, word)} />
              </p>
            </div>
          ))}
        </div>
        <aside className="border-t border-line-strong bg-paper-2/70 p-5 lg:border-t-0 lg:border-l">
          <p className="font-display text-[11px] font-bold tracking-[0.16em] text-muted uppercase">Privacy checklist</p>
          <ul className="mt-4 space-y-3.5 text-xs leading-relaxed text-muted">
            <li className="flex gap-2.5"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-forest" aria-hidden="true" /><span><strong className="font-semibold text-ink">Automatic:</strong> phone numbers, email addresses, 16-digit NIK/KK, house/block numbers, sender names and sender mentions.</span></li>
            <li className="flex gap-2.5"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber" aria-hidden="true" /><span><strong className="font-semibold text-ink">Not automatic:</strong> names of neighbours, street names, medical details, plate numbers. Mask them manually if needed.</span></li>
            <li className="flex gap-2.5"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-forest" aria-hidden="true" /><span><strong className="font-semibold text-ink">Keep:</strong> neighbourhood, district and landmark names; volunteers need them to route aid. House numbers are masked.</span></li>
            <li className="flex gap-2.5"><Info className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden="true" /><span><strong className="font-semibold text-ink">Health:</strong> needs stay as categories (medical, medicine, etc.), not diagnoses.</span></li>
          </ul>
          <div className="mt-5 border-t border-ink/20 pt-3 text-[11px] leading-relaxed text-muted">
            <strong className="font-semibold text-ink">Fallback:</strong> if no AI provider is configured, the built-in rules engine extracts the cases in your browser so the demo never dead-ends.
          </div>
        </aside>
      </div>
    </div>
  );
}

function StatsRow({ cases, metaFor }: { cases: ClusterCase[]; metaFor: (id: string) => CaseMeta }) {
  const open = cases.filter((c) => metaFor(c.id).status !== "done");
  const stats = [
    { label: "Open critical", value: open.filter((c) => c.priority.band === "P1").length, hint: "P1 cases still open", accent: "text-[#a83a1c]" },
    { label: "Open cases", value: open.length, hint: `${cases.length} total`, accent: "text-ink" },
    { label: "Duplicates merged", value: cases.reduce((s, c) => s + (c.mergedCount - 1), 0), hint: "repeat reports folded in", accent: "text-ink" },
    { label: "Marked done", value: cases.length - open.length, hint: "closed by volunteers", accent: "text-forest" },
  ];
  return (
    <dl className="grid grid-cols-2 border-t border-l border-line-strong lg:grid-cols-4">
      {stats.map((s) => (
        <div key={s.label} className="border-r border-b border-line-strong bg-paper px-4 py-3.5">
          <dt className="font-display text-[10px] font-bold tracking-[0.14em] text-muted uppercase">{s.label}</dt>
          <dd className={`num mt-1.5 font-display text-4xl leading-none font-extrabold tracking-[-0.03em] ${s.accent}`}>{s.value}</dd>
          <dd className="mt-1.5 text-[11px] text-muted">{s.hint}</dd>
        </div>
      ))}
    </dl>
  );
}

function CaseCard({ c, meta, now, selected, onSelect }: { c: ClusterCase; meta: CaseMeta; now: Date; selected: boolean; onSelect: () => void }) {
  const band = BAND_STYLES[c.priority.band];
  return (
    <button
      type="button"
      data-case-card
      onClick={onSelect}
      aria-pressed={selected}
      className={`relative w-full rounded-[4px] border p-3.5 text-left transition-colors ${
        selected ? "border-forest bg-white" : "border-line-strong bg-paper hover:border-ink/50 hover:bg-white/60"
      }`}
    >
      {selected && <span className="absolute top-0 left-0 h-full w-[3px] bg-forest" aria-hidden="true" />}
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5">
          <span className={`inline-flex items-center justify-center rounded-[2px] px-1.5 py-0.5 font-display text-[10px] font-extrabold text-white ${band.dot}`}>
            {c.priority.band}
          </span>
          <span className={`num font-display text-[11px] font-bold ${band.text}`}>{c.priority.score}<span className="font-medium text-muted">/100</span></span>
          <span className={`ml-1 text-[10px] font-bold tracking-[0.08em] uppercase ${STATUS_STYLES[meta.status]}`}>{STATUS_LABELS[meta.status]}</span>
        </span>
        <span className="num text-[10px] font-medium text-muted">{formatRelative(c.earliestTimestamp, now)}</span>
      </div>
      <p className="mt-2 line-clamp-2 text-[13px] leading-snug font-semibold text-ink">{c.summary}</p>
      <div className="mt-2 flex items-start gap-1.5 text-[11px] leading-snug text-muted">
        <MapPin className={`mt-px h-3.5 w-3.5 shrink-0 ${c.locationNormalized ? "text-forest" : "text-[#a83a1c]"}`} aria-hidden="true" />
        <span className="line-clamp-1">{c.locationNormalized ? locationLabel(c.locationNormalized) : "Location unconfirmed: needs a pin"}</span>
      </div>
      <div className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[10px] font-semibold tracking-[0.04em] text-muted uppercase">
        <span>{c.needs.slice(0, 3).map((n) => NEED_LABELS[n]).join(" · ")}{c.needs.length > 3 ? ` +${c.needs.length - 3}` : ""}</span>
        {c.mergedCount > 1 && <span className="text-forest">{c.mergedCount} reports merged</span>}
        {c.peopleCount ? <span>{c.peopleCount} people</span> : null}
        {meta.assignedTo && <span className="inline-flex items-center gap-1"><UserPlus className="h-3 w-3" aria-hidden="true" /> {meta.assignedTo}</span>}
      </div>
    </button>
  );
}

function DetailPanel({
  c,
  meta,
  now,
  allCases,
  reports,
  onMeta,
  onPatch,
  onSplit,
  onMerge,
  onDelete,
  pinPicking,
  onPickPin,
}: {
  c: ClusterCase;
  meta: CaseMeta;
  now: Date;
  allCases: ClusterCase[];
  reports: Report[];
  onMeta: (patch: Partial<CaseMeta>) => void;
  onPatch: (patch: Partial<Report>) => void;
  onSplit: (reportId: string) => void;
  onMerge: (targetId: string) => void;
  onDelete: () => void;
  pinPicking: boolean;
  onPickPin: () => void;
}) {
  const band = BAND_STYLES[c.priority.band];
  const members = c.reportIds.map((id) => reports.find((r) => r.id === id)).filter((r): r is Report => Boolean(r));
  const others = allCases.filter((x) => x.id !== c.id);
  const tz = c.locationNormalized?.timezone ?? members.find((r) => r.locationNormalized?.timezone)?.locationNormalized?.timezone;

  function toggleNeed(n: Need) {
    onPatch({ needs: c.needs.includes(n) ? c.needs.filter((x) => x !== n) : [...c.needs, n] });
  }
  function toggleVulnerable(v: Vulnerable) {
    onPatch({ vulnerable: c.vulnerable.includes(v) ? c.vulnerable.filter((x) => x !== v) : [...c.vulnerable, v] });
  }

  const field = "mt-1.5 w-full rounded-[4px] border border-line-strong bg-white px-2.5 py-2 text-xs font-medium text-ink placeholder:text-muted/60 focus:border-forest";

  return (
    <div className="scroll-thin flex max-h-none flex-col gap-4 rounded-[4px] border border-line-strong bg-paper p-4 sm:p-5 xl:max-h-[760px] xl:overflow-y-auto">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <span className={`inline-flex items-center gap-1.5 font-display text-[11px] font-bold tracking-[0.06em] uppercase ${band.text}`}>
              <span className={`inline-flex items-center rounded-[2px] px-1.5 py-0.5 text-white ${band.dot}`}>{c.priority.band}</span>
              {BAND_LABELS[c.priority.band]} · <span className="num">{c.priority.score}/100</span>
            </span>
            {c.locationConfidence >= 0.7 ? (
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-forest"><CheckCircle2 className="h-3 w-3" aria-hidden="true" /> Location matched</span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#a83a1c]"><AlertTriangle className="h-3 w-3" aria-hidden="true" /> Confirm location</span>
            )}
          </div>
          <h4 className="mt-2 font-display text-[22px] leading-[1.08] font-bold tracking-[-0.02em] text-ink">{c.summary}</h4>
        </div>
        <button type="button" onClick={onDelete} title="Delete this case" aria-label="Delete this case" className="btn-icon h-9 w-9 shrink-0 hover:border-clay hover:text-[#a83a1c]">
          <Trash2 className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {c.needsClarification && (
        <div className="flex items-start gap-2 border-l-2 border-amber bg-[#f6ecd9] px-3 py-2.5 text-xs leading-relaxed text-[#65470f]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{c.clarificationReason ?? "Needs clarification before dispatch."}</span>
        </div>
      )}

      <div className="border border-line-strong bg-paper-2/50 p-4">
        <div className="flex items-baseline justify-between">
          <p className="font-display text-[11px] font-bold tracking-[0.14em] text-muted uppercase">Why this score</p>
          <p className={`num font-display text-3xl leading-none font-extrabold ${band.text}`}>{c.priority.score}</p>
        </div>
        <div className="mt-3 space-y-2.5">
          {c.priority.breakdown.map((b) => (
            <div key={b.label}>
              <div className="flex items-center justify-between gap-3 text-[11px]">
                <span className="text-ink"><span className="font-semibold">{b.label}</span> <span className="text-muted">· {b.detail}</span></span>
                <span className="num shrink-0 font-bold text-ink">{b.points}/{b.max}</span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-[1px] bg-white">
                <div className={`h-full ${band.dot}`} style={{ width: `${Math.round((b.points / b.max) * 100)}%` }} />
              </div>
            </div>
          ))}
        </div>
        <p className="mt-3 text-[11px] leading-relaxed text-muted">Waiting time is measured from the earliest source message ({c.earliestTimestamp ? `${formatTime(c.earliestTimestamp, tz)} ${timeZoneLabel(c.earliestTimestamp, tz)}` : "import time"}, {formatRelative(c.earliestTimestamp, now)}). Rubric: P1 ≥ 70, P2 40–69, P3 &lt; 40.</p>
      </div>

      <div className="grid grid-cols-3 border border-line-strong" role="group" aria-label="Case status">
        {(["new", "assigned", "done"] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => onMeta({ status: s })}
            aria-pressed={meta.status === s}
            className={`min-h-10 border-r border-line-strong px-2 font-display text-[11px] font-bold tracking-[0.06em] uppercase transition-colors last:border-r-0 ${
              meta.status === s ? "bg-forest text-white" : "text-muted hover:bg-paper-2 hover:text-ink"
            }`}
          >
            {STATUS_LABELS[s]}
          </button>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
        <label className="block text-[11px] font-semibold text-ink">
          Assigned volunteer
          <input
            value={meta.assignedTo ?? ""}
            onChange={(e) => {
              const v = e.target.value;
              onMeta({ assignedTo: v || undefined, ...(v && meta.status === "new" ? { status: "assigned" as Status } : {}) });
            }}
            placeholder="e.g. Fajar / Tim PMR"
            className={field}
          />
        </label>
        <label className="block text-[11px] font-semibold text-ink">
          Notes for the team
          <textarea
            value={meta.notes ?? ""}
            onChange={(e) => onMeta({ notes: e.target.value || undefined })}
            rows={2}
            placeholder="Called sender, pin confirmed, needs insulin…"
            className={`${field} resize-y leading-relaxed`}
          />
        </label>
      </div>

      <div className="border-t border-line-strong pt-4">
        <p className="font-display text-[11px] font-bold tracking-[0.14em] text-muted uppercase">Triage fields <span className="font-sans font-medium tracking-normal normal-case">· edits apply to this case</span></p>

        <div className="mt-3 grid grid-cols-2 gap-2.5">
          <label className="block text-[11px] font-semibold text-ink">
            Urgency
            <select value={c.urgency} onChange={(e) => onPatch({ urgency: e.target.value as Urgency })} className={field}>
              {(["immediate", "urgent", "routine"] as const).map((u) => <option key={u} value={u}>{URGENCY_LABELS[u]}</option>)}
            </select>
          </label>
          <label className="block text-[11px] font-semibold text-ink">
            People in group
            <input
              type="number"
              min={1}
              max={500}
              value={c.peopleCount ?? ""}
              placeholder="Not stated"
              onChange={(e) => onPatch({ peopleCount: e.target.value === "" ? undefined : Math.max(1, Math.min(500, Number(e.target.value))) })}
              className={field}
            />
          </label>
        </div>

        <div className="mt-3 text-[11px] font-semibold text-ink">
          <LocationPicker
            key={`${c.locationNormalized?.lat ?? ""},${c.locationNormalized?.lng ?? ""}`}
            label="Confirmed location"
            value={c.locationNormalized}
            onSelect={(loc) => {
              if (!loc) {
                onPatch({ locationNormalized: null, locationText: "", locationConfidence: 0, needsClarification: true, clarificationReason: "No confirmed location. Set the pin manually." });
                return;
              }
              onPatch({
                locationNormalized: loc,
                locationText: loc.area ?? loc.city ?? locationLabel(loc),
                locationConfidence: 1,
                needsClarification: false,
                clarificationReason: undefined,
              });
            }}
          />
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <span className="text-[10px] font-medium text-muted">
              {c.locationNormalized
                ? `Approx. centroid: ${c.locationNormalized.lat.toFixed(4)}, ${c.locationNormalized.lng.toFixed(4)}. Confirm before dispatch.`
                : "Pick from the search above or drop a pin on the map."}
            </span>
            <button
              type="button"
              onClick={onPickPin}
              aria-pressed={pinPicking}
              className={`inline-flex min-h-8 items-center gap-1 rounded-[3px] border px-2 py-1 text-[10px] font-bold uppercase tracking-[0.06em] transition-colors ${pinPicking ? "border-forest bg-forest text-white" : "border-line-strong bg-white text-ink hover:border-forest hover:text-forest"}`}
            >
              <MapPin className="h-3 w-3" aria-hidden="true" /> {pinPicking ? "Click map to place…" : "Set pin on map"}
            </button>
          </div>
        </div>

        <p className="mt-3 text-[11px] font-semibold text-ink">Needs</p>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {NEEDS.map((n) => {
            const active = c.needs.includes(n);
            return (
              <button key={n} type="button" onClick={() => toggleNeed(n)} aria-pressed={active} className={`rounded-[3px] border px-2 py-1 text-[11px] font-semibold transition-colors ${active ? "border-forest bg-forest text-white" : "border-line-strong bg-white text-muted hover:border-forest hover:text-ink"}`}>
                {NEED_LABELS[n]}
              </button>
            );
          })}
        </div>

        <p className="mt-3 text-[11px] font-semibold text-ink">Vulnerable groups</p>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {VULNERABLE.map((v) => {
            const active = c.vulnerable.includes(v);
            return (
              <button key={v} type="button" onClick={() => toggleVulnerable(v)} aria-pressed={active} className={`rounded-[3px] border px-2 py-1 text-[11px] font-semibold transition-colors ${active ? "border-[#8a5a12] bg-[#fbf0da] text-[#8a5a12]" : "border-line-strong bg-white text-muted hover:border-[#c9861f] hover:text-ink"}`}>
                {VULNERABLE_LABELS[v]}
              </button>
            );
          })}
        </div>
      </div>

      <div className="border-t border-line-strong pt-4">
        <div className="flex items-center justify-between gap-2">
          <p className="font-display text-[11px] font-bold tracking-[0.14em] text-muted uppercase">Source messages · {members.length}</p>
          {members.length > 1 && <span className="text-[10px] font-medium text-muted">Merged as one incident</span>}
        </div>
        <div className="mt-2.5 space-y-2">
          {members.map((r, i) => (
            <div key={r.id} className="border border-line-strong bg-white p-3">
              <div className="flex items-center justify-between gap-2 text-[10px] font-semibold text-muted">
                <span className="num">Report {i + 1} · {r.sourceTimestamp ? `${formatTime(r.sourceTimestamp, tz)} ${timeZoneLabel(r.sourceTimestamp, tz)}` : "no timestamp"} · {r.extractionSource}</span>
                {members.length > 1 && (
                  <button type="button" onClick={() => onSplit(r.id)} className="inline-flex shrink-0 items-center gap-1 rounded-[3px] border border-line-strong bg-paper px-2 py-0.5 text-[10px] font-bold text-ink transition-colors hover:border-forest hover:text-forest">
                    <Split className="h-3 w-3" aria-hidden="true" /> Split
                  </button>
                )}
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-ink">{r.sourceExcerptRedacted}</p>
            </div>
          ))}
        </div>

        {others.length > 0 && (
          <label className="mt-3 block text-[11px] font-semibold text-muted">
            <span className="inline-flex items-center gap-1"><Merge className="h-3.5 w-3.5" aria-hidden="true" /> Same household as another case? Merge manually</span>
            <select
              value=""
              onChange={(e) => {
                const v = e.target.value;
                if (v) {
                  onMerge(v);
                  e.currentTarget.value = "";
                }
              }}
              className={field}
            >
              <option value="">Choose a case to merge…</option>
              {others.map((o) => (
                <option key={o.id} value={o.id}>{o.priority.band} · {o.summary.slice(0, 64)}…</option>
              ))}
            </select>
          </label>
        )}
      </div>

      <p className="flex items-start gap-1.5 text-[10px] leading-relaxed text-muted">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        AidRelay is a triage assistant, not an emergency dispatch service. A human must confirm every case before sending volunteers.
      </p>
    </div>
  );
}

function LocationPicker({ label, value, onSelect }: { label: string; value: LocationInfo | null; onSelect: (loc: LocationInfo | null) => void }) {
  const current = value ? locationLabel(value) : "";
  const [query, setQuery] = useState(current);
  const [options, setOptions] = useState<GeocodePlace[]>([]);
  const [online, setOnline] = useState<boolean | null>(null);
  const [searching, setSearching] = useState(false);
  const [open, setOpen] = useState(false);
  const q = query.trim();
  const canSearch = open && q.length >= 2 && q !== current;

  useEffect(() => {
    if (!canSearch) return;
    let alive = true;
    const timer = setTimeout(async () => {
      setSearching(true);
      const res = await searchPlaces(q);
      if (!alive) return;
      setOptions(res.places);
      setOnline(res.online);
      setSearching(false);
    }, 250);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [q, canSearch]);

  const field = "mt-1.5 w-full rounded-[4px] border border-line-strong bg-white px-2.5 py-2 text-xs font-medium text-ink placeholder:text-muted/60 focus:border-forest";
  return (
    <div className="relative">
      <label className="block">
        <span className="flex items-center justify-between gap-2">
          {label}
          {value && (
            <button
              type="button"
              onClick={() => {
                onSelect(null);
                setQuery("");
                setOptions([]);
              }}
              className="text-[10px] font-semibold text-muted underline underline-offset-2 hover:text-[#a83a1c]"
            >
              Clear
            </button>
          )}
        </span>
        <span className="relative mt-1.5 block">
          <MapPin className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setOptions([]);
              setSearching(false);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={(e) => {
              if (e.key === "Escape") setOpen(false);
              if (e.key === "Enter") e.preventDefault();
            }}
            placeholder="Search a town, district or neighbourhood…"
            aria-label={label}
            className={`${field} mt-0 pr-16 pl-8`}
          />
          {searching && <Loader2 className="absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 animate-spin text-muted" aria-hidden="true" />}
        </span>
      </label>
      {canSearch && (
        <div className="scroll-thin absolute z-[30] mt-1 max-h-52 w-full overflow-y-auto rounded-[4px] border border-line-strong bg-paper shadow-lg">
          {options.length === 0 ? (
            <div className="px-3 py-2.5 text-[11px] leading-relaxed text-muted">
              {searching
                ? "Searching…"
                : online === false
                  ? "Place search is offline right now. Try a known town name, or drop a pin on the map."
                  : "No places found. Try a nearby town, or drop a pin on the map."}
            </div>
          ) : (
            options.map((p) => (
              <button
                key={p.id}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  onSelect(p.location);
                  setQuery(p.label);
                  setOpen(false);
                }}
                className="flex w-full items-start justify-between gap-2 border-b border-line px-3 py-2 text-left text-[11px] font-medium text-ink last:border-b-0 hover:bg-paper-2"
              >
                <span>{p.label}</span>
                <span className="shrink-0 text-[9px] font-bold tracking-[0.06em] text-muted uppercase">{p.online ? "OSM" : "Offline pack"}</span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}

function ExportModal({ cases, meta, now, onClose, onCopied }: { cases: ClusterCase[]; meta: Record<string, CaseMeta>; now: Date; onClose: () => void; onCopied: () => void }) {
  const text = useMemo(() => buildExportText(cases, meta, now), [cases, meta, now]);
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopied(true);
    onCopied();
    setTimeout(() => setCopied(false), 2200);
  }

  const dialogRef = useModalDialog();
  const close = () => dialogRef.current?.close();

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby="export-title"
      onClose={onClose}
      className="m-auto max-h-[88vh] w-[calc(100%-2rem)] max-w-2xl overflow-hidden rounded-[6px] border border-line-strong bg-paper p-0 text-ink open:flex open:flex-col"
    >
      <div className="flex items-start justify-between gap-4 border-b border-line-strong p-5 sm:p-6">
        <div>
          <p className="kicker">Ready to paste</p>
          <h1 id="export-title" className="mt-1 font-display text-3xl font-extrabold tracking-[-0.03em] text-ink">WhatsApp priority summary</h1>
          <p className="mt-1 text-xs text-muted">Grouped by priority, with status, volunteer and notes. Redacted content only.</p>
        </div>
        <button type="button" onClick={close} aria-label="Close export" className="btn-icon h-9 w-9 shrink-0"><X className="h-4 w-4" aria-hidden="true" /></button>
      </div>
      <pre className="scroll-thin flex-1 overflow-auto whitespace-pre-wrap break-words border-b border-line-strong bg-white p-5 font-mono text-[12px] leading-relaxed text-ink">{text}</pre>
      <div className="flex flex-wrap items-center justify-end gap-2 p-4">
        <button type="button" onClick={close} className="btn btn-outline">Close</button>
        <button type="button" onClick={copy} data-autofocus className="btn btn-primary">
          {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />} {copied ? "Copied!" : "Copy summary"}
        </button>
      </div>
    </dialog>
  );
}

function ManualReportModal({ onClose, onAdd }: { onClose: () => void; onAdd: (r: Report) => void }) {
  const [summary, setSummary] = useState("");
  const [needs, setNeeds] = useState<Need[]>(["food"]);
  const [vulnerable, setVulnerable] = useState<Vulnerable[]>([]);
  const [urgency, setUrgency] = useState<Urgency>("urgent");
  const [loc, setLoc] = useState<LocationInfo | null>(null);
  const [people, setPeople] = useState("");

  const dialogRef = useModalDialog();
  const close = () => dialogRef.current?.close();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const text = summary.trim();
    if (!text) return;
    const nowIso = new Date().toISOString();
    const count = people === "" ? undefined : Math.max(1, Math.min(500, Number(people)));
    close();
    onAdd({
      id: `r-manual-${Date.now().toString(36)}`,
      messageId: "manual",
      sourceTimestamp: nowIso,
      importedAt: nowIso,
      sourceExcerptRedacted: text,
      summary: text.length > 160 ? `${text.slice(0, 157).trimEnd()}…` : text,
      needs: needs.length ? needs : ["other"],
      vulnerable,
      peopleCount: count,
      urgency,
      locationText: loc ? (loc.area ?? loc.city ?? locationLabel(loc)) : "",
      locationNormalized: loc,
      locationConfidence: loc ? 1 : 0,
      confidence: 1,
      needsClarification: !loc,
      clarificationReason: loc ? undefined : "No confirmed location. Set the pin manually.",
      userEdited: true,
      extractionSource: "manual",
    });
  }

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby="manual-title"
      onClose={onClose}
      className="m-auto max-h-[90vh] w-[calc(100%-2rem)] max-w-lg overflow-hidden rounded-[6px] border border-line-strong bg-paper p-0 text-ink open:block"
    >
      <form onSubmit={submit} className="scroll-thin max-h-[90vh] space-y-4 overflow-y-auto p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="kicker">Phone / verbal report</p>
            <h1 id="manual-title" className="mt-1 font-display text-3xl font-extrabold tracking-[-0.03em] text-ink">Add a report manually</h1>
          </div>
          <button type="button" onClick={close} aria-label="Close manual report" className="btn-icon h-9 w-9 shrink-0"><X className="h-4 w-4" aria-hidden="true" /></button>
        </div>
        <label className="block text-[11px] font-semibold text-ink">
          What does the resident need?
          <textarea data-autofocus required value={summary} onChange={(e) => setSummary(e.target.value)} rows={3} placeholder="e.g. Six people trapped on the roof, one infant, need evacuation and clean water." className="field mt-1.5 p-3 font-medium" />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-[11px] font-semibold text-ink">
            Urgency
            <select value={urgency} onChange={(e) => setUrgency(e.target.value as Urgency)} className="field mt-1.5">
              {(["immediate", "urgent", "routine"] as const).map((u) => <option key={u} value={u}>{URGENCY_LABELS[u]}</option>)}
            </select>
          </label>
          <label className="block text-[11px] font-semibold text-ink">
            People in group
            <input type="number" min={1} max={500} value={people} onChange={(e) => setPeople(e.target.value)} placeholder="Not stated" className="field mt-1.5" />
          </label>
        </div>
        <div className="text-[11px] font-semibold text-ink">
          <LocationPicker key={loc ? `${loc.lat},${loc.lng}` : "none"} label="Location" value={loc} onSelect={setLoc} />
        </div>
        <div>
          <p className="text-[11px] font-semibold text-ink">Needs</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {NEEDS.map((n) => {
              const active = needs.includes(n);
              return (
                <button key={n} type="button" onClick={() => setNeeds((prev) => (prev.includes(n) ? prev.filter((x) => x !== n) : [...prev, n]))} aria-pressed={active} className={`rounded-[3px] border px-2 py-1 text-[11px] font-semibold transition-colors ${active ? "border-forest bg-forest text-white" : "border-line-strong bg-white text-muted hover:border-forest hover:text-ink"}`}>{NEED_LABELS[n]}</button>
              );
            })}
          </div>
        </div>
        <div>
          <p className="text-[11px] font-semibold text-ink">Vulnerable groups</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {VULNERABLE.map((v) => {
              const active = vulnerable.includes(v);
              return (
                <button key={v} type="button" onClick={() => setVulnerable((prev) => (prev.includes(v) ? prev.filter((x) => x !== v) : [...prev, v]))} aria-pressed={active} className={`rounded-[3px] border px-2 py-1 text-[11px] font-semibold transition-colors ${active ? "border-[#8a5a12] bg-[#fbf0da] text-[#8a5a12]" : "border-line-strong bg-white text-muted hover:border-[#c9861f] hover:text-ink"}`}>{VULNERABLE_LABELS[v]}</button>
              );
            })}
          </div>
        </div>
        <div className="flex justify-end gap-2 border-t border-line-strong pt-4">
          <button type="button" onClick={close} className="btn btn-outline">Cancel</button>
          <button type="submit" disabled={!summary.trim()} className="btn btn-primary">
            <Plus className="h-4 w-4" aria-hidden="true" /> Add report
          </button>
        </div>
      </form>
    </dialog>
  );
}
