"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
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
  Sparkles,
  Split,
  Trash2,
  Upload,
  UserPlus,
  X,
} from "lucide-react";
import { SAMPLE_CHAT } from "@/data/sample";
import { parseBackup, serializeBackup } from "@/lib/backup";
import { emptyWorkspace, loadWorkspace, saveWorkspace } from "@/lib/db";
import { buildCases } from "@/lib/dedupe";
import { buildExportText, BAND_STYLES, formatRelative, formatWib, STATUS_STYLES } from "@/lib/format";
import { locationFromKelurahan, locationLabel, uniqueLocations } from "@/lib/gazetteer";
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
    <div className="flex h-full w-full items-center justify-center rounded-[22px] border border-line bg-[#e9e4d8] text-sm text-muted">
      <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading map…
    </div>
  ),
});

type Stage = "input" | "redact" | "results";

const REDACTION_LABELS: Record<RedactionHit["type"], string> = {
  sender: "Sender names",
  phone: "Phone numbers",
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

export default function Workspace() {
  const [stage, setStage] = useState<Stage>("input");
  const [raw, setRaw] = useState("");
  const [draft, setDraft] = useState<WaMessage[]>([]);
  const [hits, setHits] = useState<RedactionHit[]>([]);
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

  function prepare(rawInput: string) {
    const msgs = parseWhatsAppChat(rawInput);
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
      setDraft([]);
      setHits([]);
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
    setToast("Backup downloaded. Keep it private — it contains redacted reports, not raw chats.");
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
    setToast(`Backup restored — ${imported.reports.length} report(s).`);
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
    setDraft([]);
    setHits([]);
  }

  function startNewChat() {
    setStage("input");
    setRaw("");
    setDraft([]);
    setHits([]);
    window.setTimeout(() => document.getElementById("workspace")?.scrollIntoView({ behavior: "smooth", block: "start" }), 30);
  }

  const source = ws.extractionSource;
  const isRulesOnly = source === "rules" || source === "manual";
  const hasReports = ws.reports.length > 0;

  return (
    <div className="space-y-4">
      {stage === "input" && (
        <InputStage
          raw={raw}
          setRaw={setRaw}
          hasReports={hasReports}
          fileRef={fileRef}
          onFile={handleFile}
          onSample={() => {
            setRaw(SAMPLE_CHAT);
            prepare(SAMPLE_CHAT);
          }}
          onPrepare={() => prepare(raw)}
          onManual={() => setManualOpen(true)}
        />
      )}

      {stage === "redact" && (
        <RedactStage
          messages={draft}
          counts={redactionCounts}
          loading={loading}
          onBack={() => setStage("input")}
          onMask={handleMask}
          onTriage={handleTriage}
        />
      )}

      {stage === "results" && (
        <div className="space-y-4">
          <div className="flex flex-col gap-4 rounded-[26px] border border-line bg-paper p-5 shadow-[0_18px_50px_-30px_rgba(21,35,31,0.45)] sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-cream px-3 py-1 text-[11px] font-bold tracking-wide text-muted uppercase">
                    <Sparkles className="h-3.5 w-3.5 text-forest" /> Triage workspace
                  </span>
                  {source && (
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold ${
                        isRulesOnly ? "border-[#ecd2a0] bg-[#fbf0da] text-[#8a5a12]" : "border-[#b1d8cd] bg-[#e2f0ec] text-[#1d6557]"
                      }`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${isRulesOnly ? "bg-amber" : "bg-forest"}`} />
                      {SOURCE_LABELS[source]}
                    </span>
                  )}
                </div>
                <h3 className="mt-2 font-display text-3xl leading-tight text-ink sm:text-4xl">Your aid queue, sorted by who needs help first.</h3>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={startNewChat} className="inline-flex items-center gap-2 rounded-full border border-line bg-cream px-4 py-2 text-sm font-bold text-ink transition hover:border-forest/40 hover:bg-white">
                  <Plus className="h-4 w-4" /> New chat
                </button>
                <button type="button" onClick={() => setManualOpen(true)} className="inline-flex items-center gap-2 rounded-full border border-line bg-cream px-4 py-2 text-sm font-bold text-ink transition hover:border-forest/40 hover:bg-white">
                  <FileText className="h-4 w-4" /> Add manually
                </button>
                <button type="button" onClick={() => setExportOpen(true)} disabled={!cases.length} className="inline-flex items-center gap-2 rounded-full bg-forest px-4 py-2 text-sm font-bold text-white transition hover:bg-forest-deep disabled:opacity-40">
                  <Copy className="h-4 w-4" /> Export to WhatsApp
                </button>
                <button type="button" onClick={exportBackup} title="Download JSON backup" aria-label="Download JSON backup" className="inline-flex items-center justify-center rounded-full border border-line bg-cream p-2.5 text-muted transition hover:border-forest/40 hover:text-forest">
                  <Download className="h-4 w-4" />
                </button>
                <button type="button" onClick={() => backupRef.current?.click()} title="Restore from JSON backup" aria-label="Restore from JSON backup" className="inline-flex items-center justify-center rounded-full border border-line bg-cream p-2.5 text-muted transition hover:border-forest/40 hover:text-forest">
                  <Upload className="h-4 w-4" />
                </button>
                <input ref={backupRef} type="file" accept=".json,application/json" className="hidden" onChange={(e) => { void importBackup(e.target.files?.[0]); e.target.value = ""; }} />
                <button type="button" onClick={resetWorkspace} title="Clear workspace" aria-label="Clear workspace" className="inline-flex items-center justify-center rounded-full border border-line bg-cream p-2.5 text-muted transition hover:border-clay/40 hover:text-clay">
                  <RotateCcw className="h-4 w-4" />
                </button>
              </div>
            </div>

            {note && (
              <div className="flex items-start gap-2 rounded-2xl border border-[#ecd2a0] bg-[#fbf6e9] px-4 py-3 text-xs leading-relaxed text-[#74511a]">
                <Info className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  <strong className="font-bold">Rules fallback.</strong> {note.replace(/\.$/, "")}. Redaction still runs first, and the queue below is usable — retry the same chat when AI extraction is available.
                </span>
              </div>
            )}

            {!hasReports ? (
              <div className="rounded-2xl border border-dashed border-line bg-cream/60 px-5 py-10 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-white text-forest shadow-sm">
                  <FileText className="h-5 w-5" />
                </div>
                <p className="mt-3 font-display text-2xl">No actionable requests yet.</p>
                <p className="mx-auto mt-1 max-w-md text-sm text-muted">This chat may only contain announcements or coordination. Try another chat, or add a report you received by phone.</p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  <button type="button" onClick={startNewChat} className="rounded-full bg-forest px-4 py-2 text-sm font-bold text-white hover:bg-forest-deep">Try another chat</button>
                  <button type="button" onClick={() => setManualOpen(true)} className="rounded-full border border-line bg-white px-4 py-2 text-sm font-bold text-ink hover:border-forest/40">Add manually</button>
                </div>
              </div>
            ) : (
              <>
                <StatsRow cases={cases} metaFor={metaFor} />
                <div className="flex flex-col gap-3 rounded-2xl border border-line bg-cream/60 p-3 lg:flex-row lg:items-center lg:justify-between">
                  <div className="relative w-full lg:max-w-xs">
                    <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
                    <input
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Search needs, place, summary…"
                      aria-label="Search cases"
                      className="w-full rounded-full border border-line bg-white py-2 pr-3 pl-9 text-sm text-ink placeholder:text-muted/70"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex rounded-full border border-line bg-white p-1" role="group" aria-label="Filter by priority">
                      {(["all", "P1", "P2", "P3"] as const).map((b) => (
                        <button
                          key={b}
                          type="button"
                          onClick={() => setBandFilter(b)}
                          aria-pressed={bandFilter === b}
                          className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${bandFilter === b ? "bg-ink text-white" : "text-muted hover:text-ink"}`}
                        >
                          {b === "all" ? "All priorities" : `${b} · ${BAND_LABELS[b]}`}
                        </button>
                      ))}
                    </div>
                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value as "all" | Status)}
                      aria-label="Filter by status"
                      className="rounded-full border border-line bg-white px-3 py-2 text-xs font-bold text-ink"
                    >
                      <option value="all">All statuses</option>
                      {(["new", "assigned", "done"] as const).map((s) => (
                        <option key={s} value={s}>{STATUS_LABELS[s]}</option>
                      ))}
                    </select>
                    <span className="text-xs font-semibold text-muted">{filtered.length} of {cases.length}</span>
                  </div>
                </div>

                <div className="grid gap-4 lg:grid-cols-[minmax(0,330px)_minmax(0,1fr)] xl:grid-cols-[minmax(0,350px)_minmax(0,1fr)_minmax(0,390px)]">
                  <div className="scroll-thin order-1 max-h-[430px] space-y-2.5 overflow-y-auto pr-1 lg:row-span-2 lg:max-h-[660px] xl:row-span-1 xl:max-h-[700px]">
                    {filtered.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-line bg-cream/50 px-4 py-8 text-center text-sm text-muted">
                        No cases match these filters.
                        <button type="button" onClick={() => { setBandFilter("all"); setStatusFilter("all"); setQuery(""); }} className="mt-2 block w-full font-bold text-forest underline underline-offset-2">Clear filters</button>
                      </div>
                    ) : (
                      filtered.map((c) => (
                        <CaseCard key={c.id} c={c} meta={metaFor(c.id)} now={now} selected={c.id === selected?.id} onSelect={() => setSelectedId(c.id)} />
                      ))
                    )}
                  </div>

                  <div className="order-2 h-[390px] min-h-[320px] sm:h-[440px] xl:order-2 xl:h-[700px]">
                    <TriageMap cases={filtered} selectedId={selected?.id ?? null} onSelect={setSelectedId} />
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
                      />
                    ) : (
                      <div className="flex h-full min-h-[220px] items-center justify-center rounded-[22px] border border-dashed border-line bg-cream/50 p-6 text-center text-sm text-muted">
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
        <div className="fixed inset-0 z-[1200] flex items-center justify-center bg-ink/45 p-4 backdrop-blur-sm" role="alert" aria-live="assertive">
          <div className="w-full max-w-sm rounded-[26px] border border-white/20 bg-paper p-6 text-center shadow-2xl">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-forest text-white">
              <Loader2 className="h-5 w-5 animate-spin" />
            </div>
            <p className="mt-4 font-display text-2xl">Triage in progress</p>
            <p className="mt-1 text-sm leading-relaxed text-muted">{loadingLabel}</p>
            <p className="mt-3 text-[11px] font-semibold text-muted">Only the redacted text is being processed. Keep this tab open.</p>
          </div>
        </div>
      )}

      {exportOpen && <ExportModal cases={sorted} meta={ws.meta} now={now} onClose={() => setExportOpen(false)} onCopied={() => setToast("Summary copied — paste it into your WhatsApp group.")} />}
      {manualOpen && <ManualReportModal onClose={() => setManualOpen(false)} onAdd={addManualReport} />}

      {toast && (
        <div className="fixed bottom-5 left-1/2 z-[1300] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 rounded-2xl bg-ink px-4 py-3 text-center text-sm font-semibold text-white shadow-2xl" role="status">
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
  onSample: () => void;
  onPrepare: () => void;
  onManual: () => void;
}) {
  return (
    <div className="overflow-hidden rounded-[28px] border border-line bg-paper shadow-[0_24px_70px_-38px_rgba(21,35,31,0.55)]">
      <div className="grid gap-0 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="p-5 sm:p-7">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold tracking-[0.16em] text-forest uppercase">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-forest text-[11px] text-white">1</span>
            Paste the chat
          </div>
          <h3 className="mt-3 font-display text-3xl leading-[1.05] text-ink sm:text-[2.5rem]">Give AidRelay the group chat you are drowning in.</h3>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
            Copy a WhatsApp conversation or upload an exported <code className="rounded bg-cream px-1.5 py-0.5 text-xs">.txt</code>. Timestamps are read when present. Nothing is sent anywhere until you have reviewed the redactions.
          </p>

          <label htmlFor="wa-chat" className="sr-only">WhatsApp chat</label>
          <textarea
            id="wa-chat"
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
            placeholder={"[31/12/26, 07.12] Warga: Mohon bantu, nenek saya sakit dan butuh obat. Kami di Kelapa Dua…\n\nPaste the messy version — forwards, greetings, duplicates and all."}
            className="scroll-thin mt-5 h-64 w-full resize-y rounded-2xl border border-line bg-white p-4 text-base leading-relaxed text-ink shadow-inner placeholder:text-muted/55 sm:h-72"
          />

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-2 rounded-full border border-line bg-cream px-4 py-2.5 text-sm font-bold text-ink transition hover:border-forest/40 hover:bg-white">
              <Upload className="h-4 w-4" /> Upload .txt
            </button>
            <input ref={fileRef} type="file" accept=".txt,text/plain" className="hidden" onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ""; }} />
            <button type="button" onClick={onSample} className="inline-flex items-center gap-2 rounded-full border border-line bg-cream px-4 py-2.5 text-sm font-bold text-ink transition hover:border-forest/40 hover:bg-white">
              <FileText className="h-4 w-4" /> Load sample chat
            </button>
            <button type="button" onClick={onPrepare} disabled={!raw.trim()} className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-bold text-white transition hover:bg-forest disabled:cursor-not-allowed disabled:opacity-35">
              Preview &amp; redact <ArrowRight className="h-4 w-4" />
            </button>
          </div>
          <p className="mt-3 text-xs text-muted">
            {hasReports ? "Your existing workspace is saved in this browser. A new chat is added to it." : "No account, no upload to a database. The workspace lives in this browser."}
          </p>
        </div>

        <aside className="flex flex-col justify-between gap-6 border-t border-line bg-[#efe8da] p-5 sm:p-7 lg:border-t-0 lg:border-l">
          <div>
            <p className="text-[11px] font-bold tracking-[0.16em] text-muted uppercase">What will happen</p>
            <ol className="mt-4 space-y-4">
              {[
                ["Redact in your browser", "Phone numbers, NIK/KK, house numbers and names are replaced with tokens before anything leaves the page."],
                ["Review every message", "Click any word to mask it too. You decide what the AI is allowed to read."],
                ["Get a sorted aid queue", "Actionable requests become cases, duplicates merge, and a transparent score puts the most urgent first."],
              ].map(([title, body], i) => (
                <li key={title} className="flex gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-forest/25 bg-paper font-display text-lg text-forest">{i + 1}</span>
                  <div>
                    <p className="text-sm font-bold text-ink">{title}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-muted">{body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <div className="rounded-2xl border border-forest/15 bg-paper/80 p-4">
            <div className="flex items-center gap-2 text-sm font-bold text-forest">
              <ShieldCheck className="h-4 w-4" /> Try it with the sample chat
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-muted">
              50 synthetic Indonesian messages from a flood WhatsApp group: urgent rescues, duplicates, announcements, and fake PII to test redaction.
            </p>
            <button type="button" onClick={onManual} className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-forest underline underline-offset-4 hover:text-forest-deep">
              <UserPlus className="h-3.5 w-3.5" /> Or add a phone report manually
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
            <mark key={i} className="mx-0.5 rounded-md border border-[#b1d8cd] bg-[#e2f0ec] px-1.5 py-0.5 font-mono text-[11px] font-bold text-[#1d6557]">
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
              className="-mx-0.5 rounded px-0.5 transition-colors hover:bg-[#fbe6df] hover:text-[#a3361c]"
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
  loading,
  onBack,
  onMask,
  onTriage,
}: {
  messages: WaMessage[];
  counts: Partial<Record<RedactionHit["type"], number>>;
  loading: boolean;
  onBack: () => void;
  onMask: (messageId: string, word: string) => void;
  onTriage: () => void;
}) {
  const chips = (Object.keys(REDACTION_LABELS) as RedactionHit["type"][]).filter((k) => (counts[k] ?? 0) > 0);
  return (
    <div className="overflow-hidden rounded-[28px] border border-line bg-paper shadow-[0_24px_70px_-38px_rgba(21,35,31,0.55)]">
      <div className="flex flex-col gap-4 border-b border-line p-5 sm:p-7 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold tracking-[0.16em] text-forest uppercase">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-forest text-[11px] text-white">2</span>
            Review before sending
          </div>
          <h3 className="mt-3 font-display text-3xl leading-tight text-ink sm:text-4xl">This is exactly what the AI will see.</h3>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
            Direct identifiers are already replaced. Click any word to mask it as <code className="rounded bg-cream px-1.5 py-0.5 text-xs">[MASKED]</code>. The raw chat stays in this tab and is never sent or saved.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {chips.length === 0 ? (
              <span className="text-xs font-semibold text-muted">No direct identifiers found. Still skim for names and sensitive details.</span>
            ) : (
              chips.map((k) => (
                <span key={k} className="inline-flex items-center gap-1.5 rounded-full border border-[#b1d8cd] bg-[#e2f0ec] px-2.5 py-1 text-[11px] font-bold text-[#1d6557]">
                  <Check className="h-3 w-3" /> {counts[k]} {REDACTION_LABELS[k].toLowerCase()}
                </span>
              ))
            )}
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button type="button" onClick={onBack} disabled={loading} className="inline-flex items-center gap-2 rounded-full border border-line bg-cream px-4 py-2.5 text-sm font-bold text-ink hover:border-forest/40 hover:bg-white disabled:opacity-40">
            <ArrowLeft className="h-4 w-4" /> Edit chat
          </button>
          <button type="button" onClick={onTriage} disabled={loading || !messages.length} className="inline-flex items-center gap-2 rounded-full bg-forest px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-forest-deep disabled:opacity-40">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />} Triage {messages.length} messages
          </button>
        </div>
      </div>

      <div className="grid gap-0 lg:grid-cols-[minmax(0,1fr)_270px]">
        <div className="scroll-thin max-h-[560px] space-y-2 overflow-y-auto p-4 sm:p-5">
          {messages.map((m) => (
            <div key={m.id} className="rounded-2xl border border-line bg-white px-4 py-3">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-muted">
                <span className="rounded-full bg-cream px-2 py-0.5 text-ink">{m.sender}</span>
                <span>{m.timestamp ? `${formatWib(m.timestamp)} WIB` : "no timestamp"}</span>
                <span className="text-muted/50">#{m.id}</span>
              </div>
              <p className="mt-1.5 text-sm leading-7 text-ink">
                <MaskedText text={m.text} onMask={(word) => onMask(m.id, word)} />
              </p>
            </div>
          ))}
        </div>
        <aside className="border-t border-line bg-[#efe8da] p-5 lg:border-t-0 lg:border-l">
          <p className="text-[11px] font-bold tracking-[0.16em] text-muted uppercase">Privacy checklist</p>
          <ul className="mt-3 space-y-3 text-xs leading-relaxed text-muted">
            <li className="flex gap-2"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-forest" /><span><strong className="text-ink">Automatic:</strong> phone numbers, 16-digit NIK/KK, house/block numbers, sender names and sender mentions.</span></li>
            <li className="flex gap-2"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber" /><span><strong className="text-ink">Not automatic:</strong> names of neighbours, street names, medical details, plate numbers. Mask them manually if needed.</span></li>
            <li className="flex gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-forest" /><span><strong className="text-ink">Keep:</strong> kelurahan/kecamatan and landmarks — volunteers need them to route aid. House numbers are masked.</span></li>
            <li className="flex gap-2"><Info className="mt-0.5 h-4 w-4 shrink-0 text-muted" /><span><strong className="text-ink">Health:</strong> needs stay as categories (medical, medicine, etc.) — not diagnoses.</span></li>
          </ul>
          <div className="mt-5 rounded-2xl border border-forest/15 bg-paper/80 p-3 text-[11px] leading-relaxed text-muted">
            <strong className="text-ink">Fallback:</strong> if no AI provider is configured, the built-in rules engine extracts the cases in your browser so the demo never dead-ends.
          </div>
        </aside>
      </div>
    </div>
  );
}

function StatsRow({ cases, metaFor }: { cases: ClusterCase[]; metaFor: (id: string) => CaseMeta }) {
  const open = cases.filter((c) => metaFor(c.id).status !== "done");
  const stats = [
    { label: "Open critical", value: open.filter((c) => c.priority.band === "P1").length, hint: "P1 cases still open", accent: "text-clay" },
    { label: "Open cases", value: open.length, hint: `${cases.length} total`, accent: "text-ink" },
    { label: "Duplicates merged", value: cases.reduce((s, c) => s + (c.mergedCount - 1), 0), hint: "repeat reports folded in", accent: "text-ink" },
    { label: "Marked done", value: cases.length - open.length, hint: "closed by volunteers", accent: "text-forest" },
  ];
  return (
    <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
      {stats.map((s) => (
        <div key={s.label} className="rounded-2xl border border-line bg-cream/60 px-4 py-3">
          <p className="text-[10px] font-bold tracking-[0.12em] text-muted uppercase">{s.label}</p>
          <p className={`mt-1 font-display text-4xl leading-none ${s.accent}`}>{s.value}</p>
          <p className="mt-1 text-[11px] text-muted">{s.hint}</p>
        </div>
      ))}
    </div>
  );
}

function CaseCard({ c, meta, now, selected, onSelect }: { c: ClusterCase; meta: CaseMeta; now: Date; selected: boolean; onSelect: () => void }) {
  const band = BAND_STYLES[c.priority.band];
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={`w-full rounded-2xl border p-4 text-left transition ${
        selected ? "border-forest bg-white shadow-[0_12px_30px_-18px_rgba(15,92,75,0.65)] ring-1 ring-forest/20" : "border-line bg-white/70 hover:border-forest/30 hover:bg-white"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-extrabold ${band.bg} ${band.text} ${band.border}`}>
          <span className={`h-1.5 w-1.5 rounded-full ${band.dot}`} /> {c.priority.band} · {c.priority.score}
        </span>
        <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${STATUS_STYLES[meta.status]}`}>{STATUS_LABELS[meta.status]}</span>
      </div>
      <p className="mt-2.5 line-clamp-2 text-sm leading-snug font-bold text-ink">{c.summary}</p>
      <div className="mt-2 flex items-start gap-1.5 text-xs text-muted">
        <MapPin className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${c.locationNormalized ? "text-forest" : "text-clay"}`} />
        <span className="line-clamp-1">{c.locationNormalized ? locationLabel(c.locationNormalized) : "Location unconfirmed — needs a pin"}</span>
      </div>
      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {c.needs.slice(0, 3).map((n) => (
          <span key={n} className="rounded-md bg-cream px-1.5 py-0.5 text-[10px] font-semibold text-muted">{NEED_LABELS[n]}</span>
        ))}
        {c.needs.length > 3 && <span className="rounded-md bg-cream px-1.5 py-0.5 text-[10px] font-semibold text-muted">+{c.needs.length - 3}</span>}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-semibold text-muted">
        <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" /> {formatRelative(c.earliestTimestamp, now)}</span>
        {c.mergedCount > 1 && <span className="rounded-full bg-[#e2f0ec] px-2 py-0.5 text-[#1d6557]">{c.mergedCount} reports merged</span>}
        {c.peopleCount ? <span>{c.peopleCount} people</span> : null}
        {meta.assignedTo && <span className="inline-flex items-center gap-1"><UserPlus className="h-3 w-3" /> {meta.assignedTo}</span>}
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
}) {
  const band = BAND_STYLES[c.priority.band];
  const members = c.reportIds.map((id) => reports.find((r) => r.id === id)).filter((r): r is Report => Boolean(r));
  const others = allCases.filter((x) => x.id !== c.id);
  const locations = useMemo(() => uniqueLocations(), []);
  const locValue = c.locationNormalized ? `${c.locationNormalized.kecamatan}|${c.locationNormalized.kelurahan}` : "";

  function toggleNeed(n: Need) {
    onPatch({ needs: c.needs.includes(n) ? c.needs.filter((x) => x !== n) : [...c.needs, n] });
  }
  function toggleVulnerable(v: Vulnerable) {
    onPatch({ vulnerable: c.vulnerable.includes(v) ? c.vulnerable.filter((x) => x !== v) : [...c.vulnerable, v] });
  }

  return (
    <div className="scroll-thin flex max-h-none flex-col gap-4 rounded-[22px] border border-line bg-white p-5 xl:max-h-[700px] xl:overflow-y-auto">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-extrabold ${band.bg} ${band.text} ${band.border}`}>
              {c.priority.band} · {BAND_LABELS[c.priority.band]} · {c.priority.score}/100
            </span>
            {c.locationConfidence >= 0.7 ? (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-forest"><CheckCircle2 className="h-3 w-3" /> Location matched</span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-clay"><AlertTriangle className="h-3 w-3" /> Confirm location</span>
            )}
          </div>
          <h4 className="mt-2.5 font-display text-2xl leading-tight text-ink">{c.summary}</h4>
        </div>
        <button type="button" onClick={onDelete} title="Delete this case" aria-label="Delete this case" className="shrink-0 rounded-full border border-line p-2 text-muted transition hover:border-clay/40 hover:text-clay">
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      {c.needsClarification && (
        <div className="flex items-start gap-2 rounded-xl border border-[#ecd2a0] bg-[#fbf6e9] px-3 py-2.5 text-xs leading-relaxed text-[#74511a]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{c.clarificationReason ?? "Needs clarification before dispatch."}</span>
        </div>
      )}

      <div className="rounded-2xl border border-line bg-cream/60 p-4">
        <div className="flex items-center justify-between">
          <p className="text-[11px] font-bold tracking-[0.12em] text-muted uppercase">Why this score</p>
          <p className={`font-display text-3xl leading-none ${band.text}`}>{c.priority.score}</p>
        </div>
        <div className="mt-3 space-y-2.5">
          {c.priority.breakdown.map((b) => (
            <div key={b.label}>
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-bold text-ink">{b.label} <span className="font-medium text-muted">· {b.detail}</span></span>
                <span className="ml-2 shrink-0 font-extrabold text-ink">{b.points}/{b.max}</span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white">
                <div className={`h-full rounded-full ${band.dot}`} style={{ width: `${Math.round((b.points / b.max) * 100)}%` }} />
              </div>
            </div>
          ))}
        </div>
        <p className="mt-3 text-[11px] leading-relaxed text-muted">Waiting time is measured from the earliest source message ({c.earliestTimestamp ? `${formatWib(c.earliestTimestamp)} WIB` : "import time"}, {formatRelative(c.earliestTimestamp, now)}). Rubric: P1 ≥ 70, P2 40–69, P3 &lt; 40.</p>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {(["new", "assigned", "done"] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => onMeta({ status: s })}
            aria-pressed={meta.status === s}
            className={`rounded-xl border px-2 py-2 text-xs font-bold transition ${
              meta.status === s ? "border-forest bg-forest text-white" : "border-line bg-cream/60 text-muted hover:border-forest/30 hover:text-ink"
            }`}
          >
            {STATUS_LABELS[s]}
          </button>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
        <label className="block text-xs font-bold text-ink">
          Assigned volunteer
          <input
            value={meta.assignedTo ?? ""}
            onChange={(e) => {
              const v = e.target.value;
              onMeta({ assignedTo: v || undefined, ...(v && meta.status === "new" ? { status: "assigned" as Status } : {}) });
            }}
            placeholder="e.g. Fajar / Tim PMR"
            className="mt-1.5 w-full rounded-xl border border-line bg-cream/50 px-3 py-2 text-sm font-medium text-ink placeholder:text-muted/60"
          />
        </label>
        <label className="block text-xs font-bold text-ink">
          Notes for the team
          <textarea
            value={meta.notes ?? ""}
            onChange={(e) => onMeta({ notes: e.target.value || undefined })}
            rows={2}
            placeholder="Called sender, pin confirmed, needs insulin…"
            className="mt-1.5 w-full resize-y rounded-xl border border-line bg-cream/50 px-3 py-2 text-sm font-medium text-ink placeholder:text-muted/60"
          />
        </label>
      </div>

      <div className="border-t border-line pt-4">
        <p className="text-[11px] font-bold tracking-[0.12em] text-muted uppercase">Triage fields <span className="font-medium normal-case">· edits apply to this case</span></p>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <label className="block text-xs font-bold text-ink">
            Urgency
            <select value={c.urgency} onChange={(e) => onPatch({ urgency: e.target.value as Urgency })} className="mt-1.5 w-full rounded-xl border border-line bg-cream/50 px-2.5 py-2 text-xs font-semibold text-ink">
              {(["immediate", "urgent", "routine"] as const).map((u) => <option key={u} value={u}>{URGENCY_LABELS[u]}</option>)}
            </select>
          </label>
          <label className="block text-xs font-bold text-ink">
            People in group
            <input
              type="number"
              min={1}
              max={500}
              value={c.peopleCount ?? ""}
              placeholder="Not stated"
              onChange={(e) => onPatch({ peopleCount: e.target.value === "" ? undefined : Math.max(1, Math.min(500, Number(e.target.value))) })}
              className="mt-1.5 w-full rounded-xl border border-line bg-cream/50 px-2.5 py-2 text-xs font-semibold text-ink"
            />
          </label>
        </div>

        <label className="mt-3 block text-xs font-bold text-ink">
          Confirmed location (Tangerang Raya)
          <select
            value={locValue}
            onChange={(e) => {
              const v = e.target.value;
              if (!v) {
                onPatch({ locationNormalized: null, locationText: "", locationConfidence: 0, needsClarification: true, clarificationReason: "No confirmed location — set the pin manually." });
                return;
              }
              const [kecamatan, kelurahan] = v.split("|");
              const loc = locationFromKelurahan(kelurahan, kecamatan);
              if (loc) onPatch({ locationNormalized: loc, locationText: kelurahan, locationConfidence: 1, needsClarification: false, clarificationReason: undefined });
            }}
            className="mt-1.5 w-full rounded-xl border border-line bg-cream/50 px-2.5 py-2 text-xs font-semibold text-ink"
          >
            <option value="">— Unconfirmed; needs a pin —</option>
            {locations.map((l) => (
              <option key={`${l.kecamatan}|${l.kelurahan}`} value={`${l.kecamatan}|${l.kelurahan}`}>
                {l.kelurahan} · {l.kecamatan} ({l.city})
              </option>
            ))}
          </select>
          {c.locationNormalized && (
            <span className="mt-1 block text-[10px] font-medium text-muted">Approximate centroid: {c.locationNormalized.lat.toFixed(4)}, {c.locationNormalized.lng.toFixed(4)}. Confirm before dispatch.</span>
          )}
        </label>

        <p className="mt-3 text-[11px] font-bold text-ink">Needs</p>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {NEEDS.map((n) => {
            const active = c.needs.includes(n);
            return (
              <button key={n} type="button" onClick={() => toggleNeed(n)} aria-pressed={active} className={`rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${active ? "border-forest bg-forest text-white" : "border-line bg-cream/50 text-muted hover:border-forest/30 hover:text-ink"}`}>
                {NEED_LABELS[n]}
              </button>
            );
          })}
        </div>

        <p className="mt-3 text-[11px] font-bold text-ink">Vulnerable groups</p>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {VULNERABLE.map((v) => {
            const active = c.vulnerable.includes(v);
            return (
              <button key={v} type="button" onClick={() => toggleVulnerable(v)} aria-pressed={active} className={`rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${active ? "border-[#8a5a12] bg-[#fbf0da] text-[#8a5a12]" : "border-line bg-cream/50 text-muted hover:border-[#ecd2a0] hover:text-ink"}`}>
                {VULNERABLE_LABELS[v]}
              </button>
            );
          })}
        </div>
      </div>

      <div className="border-t border-line pt-4">
        <div className="flex items-center justify-between">
          <p className="text-[11px] font-bold tracking-[0.12em] text-muted uppercase">Source messages · {members.length}</p>
          {members.length > 1 && <span className="text-[10px] font-semibold text-muted">Merged as one incident</span>}
        </div>
        <div className="mt-2.5 space-y-2">
          {members.map((r, i) => (
            <div key={r.id} className="rounded-xl border border-line bg-cream/50 p-3">
              <div className="flex items-center justify-between gap-2 text-[10px] font-bold text-muted">
                <span>Report {i + 1} · {r.sourceTimestamp ? `${formatWib(r.sourceTimestamp)} WIB` : "no timestamp"} · {r.extractionSource}</span>
                {members.length > 1 && (
                  <button type="button" onClick={() => onSplit(r.id)} className="inline-flex items-center gap-1 rounded-full border border-line bg-white px-2 py-0.5 text-[10px] font-bold text-ink transition hover:border-forest/40 hover:text-forest">
                    <Split className="h-3 w-3" /> Split
                  </button>
                )}
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-ink">{r.sourceExcerptRedacted}</p>
            </div>
          ))}
        </div>

        {others.length > 0 && (
          <label className="mt-3 block text-[11px] font-bold text-muted">
            <span className="inline-flex items-center gap-1"><Merge className="h-3.5 w-3.5" /> Same household as another case? Merge manually</span>
            <select
              value=""
              onChange={(e) => {
                const v = e.target.value;
                if (v) {
                  onMerge(v);
                  e.currentTarget.value = "";
                }
              }}
              className="mt-1.5 w-full rounded-xl border border-line bg-cream/50 px-2.5 py-2 text-xs font-semibold text-ink"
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
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        AidRelay is a triage assistant, not an emergency dispatch service. A human must confirm every case before sending volunteers.
      </p>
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

  return (
    <div className="fixed inset-0 z-[1100] flex items-center justify-center bg-ink/50 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="export-title" onClick={onClose}>
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-[26px] border border-line bg-paper shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-4 border-b border-line p-5 sm:p-6">
          <div>
            <p className="text-[11px] font-bold tracking-[0.16em] text-forest uppercase">Ready to paste</p>
            <h3 id="export-title" className="mt-1 font-display text-3xl text-ink">WhatsApp priority summary</h3>
            <p className="mt-1 text-xs text-muted">Grouped by priority, with status, volunteer and notes. Redacted content only.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close export" className="rounded-full border border-line p-2 text-muted hover:bg-cream hover:text-ink"><X className="h-4 w-4" /></button>
        </div>
        <pre className="scroll-thin flex-1 overflow-auto whitespace-pre-wrap break-words bg-white p-5 font-mono text-[12px] leading-relaxed text-ink">{text}</pre>
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line p-4">
          <button type="button" onClick={onClose} className="rounded-full border border-line bg-cream px-4 py-2.5 text-sm font-bold text-ink hover:bg-white">Close</button>
          <button type="button" onClick={copy} className="inline-flex items-center gap-2 rounded-full bg-forest px-5 py-2.5 text-sm font-bold text-white hover:bg-forest-deep">
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {copied ? "Copied!" : "Copy summary"}
          </button>
        </div>
      </div>
    </div>
  );
}

function ManualReportModal({ onClose, onAdd }: { onClose: () => void; onAdd: (r: Report) => void }) {
  const locations = useMemo(() => uniqueLocations(), []);
  const [summary, setSummary] = useState("");
  const [needs, setNeeds] = useState<Need[]>(["food"]);
  const [vulnerable, setVulnerable] = useState<Vulnerable[]>([]);
  const [urgency, setUrgency] = useState<Urgency>("urgent");
  const [locKey, setLocKey] = useState("");
  const [people, setPeople] = useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const text = summary.trim();
    if (!text) return;
    const nowIso = new Date().toISOString();
    const [kecamatan, kelurahan] = locKey ? locKey.split("|") : ["", ""];
    const loc = locKey ? locationFromKelurahan(kelurahan, kecamatan) : null;
    const count = people === "" ? undefined : Math.max(1, Math.min(500, Number(people)));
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
      locationText: loc?.kelurahan ?? "",
      locationNormalized: loc,
      locationConfidence: loc ? 1 : 0,
      confidence: 1,
      needsClarification: !loc,
      clarificationReason: loc ? undefined : "No confirmed location — set the pin manually.",
      userEdited: true,
      extractionSource: "manual",
    });
  }

  return (
    <div className="fixed inset-0 z-[1100] flex items-center justify-center bg-ink/50 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="manual-title" onClick={onClose}>
      <form onSubmit={submit} className="scroll-thin max-h-[90vh] w-full max-w-lg space-y-4 overflow-y-auto rounded-[26px] border border-line bg-paper p-5 shadow-2xl sm:p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold tracking-[0.16em] text-forest uppercase">Phone / verbal report</p>
            <h3 id="manual-title" className="mt-1 font-display text-3xl text-ink">Add a report manually</h3>
          </div>
          <button type="button" onClick={onClose} aria-label="Close manual report" className="rounded-full border border-line p-2 text-muted hover:bg-cream hover:text-ink"><X className="h-4 w-4" /></button>
        </div>
        <label className="block text-xs font-bold text-ink">
          What does the resident need?
          <textarea required value={summary} onChange={(e) => setSummary(e.target.value)} rows={3} placeholder="e.g. Six people trapped on the roof, one infant, need evacuation and clean water." className="mt-1.5 w-full rounded-xl border border-line bg-white p-3 text-sm font-medium text-ink placeholder:text-muted/60" />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-xs font-bold text-ink">
            Urgency
            <select value={urgency} onChange={(e) => setUrgency(e.target.value as Urgency)} className="mt-1.5 w-full rounded-xl border border-line bg-white px-3 py-2 text-sm font-semibold text-ink">
              {(["immediate", "urgent", "routine"] as const).map((u) => <option key={u} value={u}>{URGENCY_LABELS[u]}</option>)}
            </select>
          </label>
          <label className="block text-xs font-bold text-ink">
            People in group
            <input type="number" min={1} max={500} value={people} onChange={(e) => setPeople(e.target.value)} placeholder="Not stated" className="mt-1.5 w-full rounded-xl border border-line bg-white px-3 py-2 text-sm font-semibold text-ink placeholder:text-muted/60" />
          </label>
        </div>
        <label className="block text-xs font-bold text-ink">
          Location (Tangerang Raya)
          <select value={locKey} onChange={(e) => setLocKey(e.target.value)} className="mt-1.5 w-full rounded-xl border border-line bg-white px-3 py-2 text-sm font-semibold text-ink">
            <option value="">— Unknown; flag for confirmation —</option>
            {locations.map((l) => <option key={`${l.kecamatan}|${l.kelurahan}`} value={`${l.kecamatan}|${l.kelurahan}`}>{l.kelurahan} · {l.kecamatan} ({l.city})</option>)}
          </select>
        </label>
        <div>
          <p className="text-xs font-bold text-ink">Needs</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {NEEDS.map((n) => {
              const active = needs.includes(n);
              return (
                <button key={n} type="button" onClick={() => setNeeds((prev) => (prev.includes(n) ? prev.filter((x) => x !== n) : [...prev, n]))} aria-pressed={active} className={`rounded-full border px-2.5 py-1 text-[11px] font-bold ${active ? "border-forest bg-forest text-white" : "border-line bg-white text-muted"}`}>{NEED_LABELS[n]}</button>
              );
            })}
          </div>
        </div>
        <div>
          <p className="text-xs font-bold text-ink">Vulnerable groups</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {VULNERABLE.map((v) => {
              const active = vulnerable.includes(v);
              return (
                <button key={v} type="button" onClick={() => setVulnerable((prev) => (prev.includes(v) ? prev.filter((x) => x !== v) : [...prev, v]))} aria-pressed={active} className={`rounded-full border px-2.5 py-1 text-[11px] font-bold ${active ? "border-[#8a5a12] bg-[#fbf0da] text-[#8a5a12]" : "border-line bg-white text-muted"}`}>{VULNERABLE_LABELS[v]}</button>
              );
            })}
          </div>
        </div>
        <div className="flex justify-end gap-2 border-t border-line pt-4">
          <button type="button" onClick={onClose} className="rounded-full border border-line bg-cream px-4 py-2.5 text-sm font-bold text-ink hover:bg-white">Cancel</button>
          <button type="submit" disabled={!summary.trim()} className="inline-flex items-center gap-2 rounded-full bg-forest px-5 py-2.5 text-sm font-bold text-white hover:bg-forest-deep disabled:opacity-40">
            <Plus className="h-4 w-4" /> Add report
          </button>
        </div>
      </form>
    </div>
  );
}
