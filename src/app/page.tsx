import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Check,
  Clock3,
  FileText,
  HeartHandshake,
  LockKeyhole,
  Map,
  MessageSquareText,
  ShieldCheck,
  Sparkles,
  TriangleAlert,
  Users,
} from "lucide-react";
import evalResults from "@/data/eval-results.json";
import Workspace from "@/components/Workspace";

const GITHUB_URL = "https://github.com/fahimraditya/aidrelay";

function GitHubIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56v-2.17c-3.2.7-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.69 1.25 3.35.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.05 0 0 .96-.31 3.16 1.18a10.9 10.9 0 0 1 5.75 0c2.19-1.49 3.15-1.18 3.15-1.18.63 1.59.23 2.76.12 3.05.74.81 1.18 1.83 1.18 3.09 0 4.41-2.69 5.38-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
    </svg>
  );
}

function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-forest text-white shadow-sm">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
          <path d="M4 8.5c4.8 0 4.8 7 9.6 7 2.4 0 3.6-1.4 5.4-4" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M4 14.5c2.2 0 3.3-1.2 4.4-3" stroke="#f2b38a" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="19" cy="11.5" r="1.6" fill="#f2b38a" />
        </svg>
      </span>
      <span className="text-[19px] font-extrabold tracking-[-0.03em] text-ink">AidRelay</span>
    </span>
  );
}

function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-line bg-cream/85 backdrop-blur-md">
      <div className="mx-auto flex h-[68px] max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <a href="#top" aria-label="AidRelay home" className="shrink-0"><Logo /></a>
        <nav className="hidden items-center gap-7 text-sm font-semibold text-muted md:flex" aria-label="Main">
          <a href="#how" className="transition hover:text-ink">How it works</a>
          <a href="#workspace" className="transition hover:text-ink">Workspace</a>
          <a href="#privacy" className="transition hover:text-ink">Privacy</a>
          <a href="#evaluation" className="transition hover:text-ink">Evaluation</a>
        </nav>
        <div className="flex items-center gap-2">
          <span className="hidden rounded-full border border-line bg-paper px-3 py-1.5 text-[11px] font-bold text-muted lg:inline-flex">Cosmo Hacks 2026</span>
          <a href={GITHUB_URL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full border border-line bg-paper px-3.5 py-2 text-xs font-bold text-ink transition hover:border-forest/40 hover:bg-white">
            <GitHubIcon className="h-4 w-4" /> <span className="hidden sm:inline">Source</span>
          </a>
        </div>
      </div>
    </header>
  );
}

function HeroMock() {
  return (
    <div className="relative mx-auto w-full max-w-[460px]">
      <div className="absolute -inset-3 -z-10 rounded-[36px] bg-[radial-gradient(circle_at_30%_20%,rgba(15,92,75,0.22),transparent_60%),radial-gradient(circle_at_80%_80%,rgba(217,93,57,0.18),transparent_55%)] blur-2xl" />
      <div className="rounded-[28px] border border-line bg-paper p-4 shadow-[0_36px_80px_-42px_rgba(21,35,31,0.65)] sm:p-5">
        <div className="flex items-center justify-between border-b border-line pb-3">
          <div className="flex items-center gap-2 text-xs font-bold text-ink"><MessageSquareText className="h-4 w-4 text-forest" /> Warga RW 05 · 137 pesan</div>
          <span className="rounded-full bg-[#fbe6df] px-2 py-0.5 text-[10px] font-extrabold text-[#a3361c]">overflowing</span>
        </div>
        <div className="mt-3 space-y-2">
          {[
            ["07.20", "SEGERA! Air sudah naik ke atap, kami terjebak 6 orang di [lokasi]…", true],
            ["07.23", "Di [lokasi] air makin tinggi, kami sekeluarga terjebak…", true],
            ["07.35", "Info: stok makanan di posko sudah cukup, terima kasih 🙏", false],
            ["07.42", "Istri saya hamil 9 bulan, sudah mulas mau lahiran…", true],
          ].map(([time, text, hot]) => (
            <div key={String(time)} className={`rounded-2xl rounded-tl-md px-3.5 py-2.5 text-[12px] leading-relaxed ${hot ? "bg-[#efe8da] text-ink" : "bg-white text-muted"}`}>
              <span className="mr-1.5 font-bold text-forest">{time}</span>{text}
            </div>
          ))}
        </div>

        <div className="my-3 flex items-center gap-3">
          <span className="h-px flex-1 bg-line" />
          <span className="inline-flex items-center gap-1.5 rounded-full bg-forest px-3 py-1 text-[10px] font-extrabold tracking-wide text-white uppercase"><Sparkles className="h-3 w-3" /> AidRelay</span>
          <span className="h-px flex-1 bg-line" />
        </div>

        <div className="space-y-2">
          {[
            ["P1", "6 people trapped on a roof — infant with them", "Evacuation · Clean water · Food", "bg-[#d95d39]", "bg-[#fbe6df] text-[#a3361c]"],
            ["P1", "Pregnant resident, 9 months, contractions", "Medical care · Immediate", "bg-[#d95d39]", "bg-[#fbe6df] text-[#a3361c]"],
            ["P2", "Clean water and food for 4, elderly at home", "Deduped from 2 reports", "bg-[#c9861f]", "bg-[#fbf0da] text-[#8a5a12]"],
          ].map(([band, title, sub, dot, pill]) => (
            <div key={String(title)} className="flex items-center gap-3 rounded-2xl border border-line bg-white px-3.5 py-2.5">
              <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-[11px] font-extrabold text-white ${dot}`}>{band}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[12px] font-bold text-ink">{title}</p>
                <p className="truncate text-[10px] text-muted">{sub}</p>
              </div>
              <span className={`hidden shrink-0 rounded-full px-2 py-0.5 text-[9px] font-extrabold sm:inline ${pill}`}>{band}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="absolute -bottom-5 -left-2 hidden rotate-[-3deg] rounded-2xl border border-line bg-paper px-3.5 py-2.5 text-[11px] font-bold text-ink shadow-xl sm:block">
        <span className="mr-1.5 text-forest">✓</span> 4 duplicate reports merged · 2 P1 cases surfaced
      </div>
    </div>
  );
}

function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div className="topo pointer-events-none absolute inset-0 opacity-50" aria-hidden="true" />
      <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 pt-14 pb-12 sm:px-6 sm:pt-20 sm:pb-16 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-10">
        <div>
          <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-forest/20 bg-paper/80 px-3 py-1.5 text-[11px] font-bold text-forest">
            <span className="relative flex h-2 w-2"><span className="pulse-dot absolute inline-flex h-full w-full rounded-full bg-forest opacity-60" /><span className="relative inline-flex h-2 w-2 rounded-full bg-forest" /></span>
            Cosmo Hacks 2026 · Middle/High School division
          </div>
          <h1 className="mt-5 font-display text-[3.35rem] leading-[0.92] tracking-[-0.02em] text-ink sm:text-[4.8rem] lg:text-[5.25rem]">
            From WhatsApp chaos to a <em className="text-forest">prioritized aid map.</em>
          </h1>
          <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-muted sm:text-base">
            During a flood, the neighbourhood WhatsApp group becomes hundreds of forwards, voice notes and repeated pleas. AidRelay reads the chat, protects residents&apos; identities, and hands your <strong className="font-bold text-ink">posko volunteers</strong> a short list of who needs help first — and where.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <a href="#workspace" className="inline-flex items-center gap-2 rounded-full bg-forest px-6 py-3.5 text-sm font-bold text-white shadow-[0_16px_30px_-16px_rgba(15,92,75,0.9)] transition hover:bg-forest-deep">
              Open the triage workspace <ArrowDown className="h-4 w-4" />
            </a>
            <a href="#how" className="inline-flex items-center gap-2 rounded-full border border-line bg-paper px-5 py-3.5 text-sm font-bold text-ink transition hover:border-forest/40 hover:bg-white">
              See how it works <ArrowRight className="h-4 w-4" />
            </a>
          </div>
          <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-xs font-semibold text-muted">
            <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-forest" /> Redacted in your browser</span>
            <span className="inline-flex items-center gap-1.5"><LockKeyhole className="h-4 w-4 text-forest" /> No login, no database</span>
            <span className="inline-flex items-center gap-1.5"><Users className="h-4 w-4 text-forest" /> Human confirms every dispatch</span>
          </div>
        </div>
        <HeroMock />
      </div>
    </section>
  );
}

function EvidenceStrip() {
  const stats = [
    { value: "2,601", label: "disaster events in Indonesia, 1 Jan–8 Dec 2026 — floods dominate", source: "BNPB via Kompas, 8 Dec 2026" },
    { value: "171M", label: "students worldwide had schooling disrupted by climate hazards in 2025", source: "UNICEF, 10 Sep 2026" },
    { value: "Jan 2027", label: "predicted peak of the rainy season; Tangerang flooded and closed schools in Jan 2026", source: "BMKG; Pemkot Tangerang" },
  ];
  return (
    <section className="border-y border-line bg-paper/60">
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 sm:px-6 md:grid-cols-3">
        {stats.map((s) => (
          <div key={s.value} className="flex gap-4">
            <p className="min-w-[92px] font-display text-3xl leading-none text-forest">{s.value}</p>
            <div>
              <p className="text-xs leading-relaxed font-semibold text-ink">{s.label}</p>
              <p className="mt-1 text-[10px] font-medium text-muted">{s.source}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function HowItWorks() {
  const steps = [
    { icon: MessageSquareText, n: "01", title: "Paste the chat you already have", body: "No new app for residents to install and no WhatsApp Business API. Copy the group chat or upload a .txt export — greetings, forwards, duplicates and all." },
    { icon: ShieldCheck, n: "02", title: "Redact, then review", body: "Phone numbers, 16-digit IDs, house numbers and names are masked before anything leaves your browser. Skim the preview and click any extra word to mask it yourself." },
    { icon: Sparkles, n: "03", title: "Get a queue, not a transcript", body: "An LLM (or the built-in rules fallback) pulls out the need, place, vulnerable groups and urgency. Duplicate reports fold into one case; the score shows exactly why it ranks where it does." },
    { icon: Map, n: "04", title: "Act, then reply in the group", body: "Assign a volunteer, mark progress, correct a pin, and copy a clean priority summary back into WhatsApp so everyone sees what is still open." },
  ];
  return (
    <section id="how" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
      <div className="max-w-2xl">
        <p className="text-[11px] font-bold tracking-[0.18em] text-forest uppercase">How it works</p>
        <h2 className="mt-3 font-display text-4xl leading-[1.02] text-ink sm:text-5xl">A triage layer for the group chat your posko already uses.</h2>
        <p className="mt-4 text-sm leading-relaxed text-muted sm:text-base">
          AidRelay is not another flood map and not a chatbot. It sits between the noise and the volunteers: turning the messages residents already send into structured cases, with a human deciding what happens next.
        </p>
      </div>
      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((s) => (
          <div key={s.n} className="flex flex-col rounded-[24px] border border-line bg-paper p-5 shadow-[0_18px_44px_-34px_rgba(21,35,31,0.5)]">
            <div className="flex items-center justify-between">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-forest text-white"><s.icon className="h-5 w-5" /></span>
              <span className="font-display text-2xl text-forest/35">{s.n}</span>
            </div>
            <h3 className="mt-4 text-base leading-snug font-extrabold text-ink">{s.title}</h3>
            <p className="mt-2 text-xs leading-relaxed text-muted">{s.body}</p>
          </div>
        ))}
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 rounded-2xl border border-dashed border-forest/25 bg-paper/60 px-5 py-4 text-xs font-semibold text-muted">
        <span className="inline-flex items-center gap-1.5 text-forest"><Check className="h-4 w-4" /> Transparent P1/P2/P3 scoring</span>
        <span className="inline-flex items-center gap-1.5 text-forest"><Check className="h-4 w-4" /> Same-household dedupe, not &ldquo;everything in one area&rdquo;</span>
        <span className="inline-flex items-center gap-1.5 text-forest"><Check className="h-4 w-4" /> Manual split, merge and pin correction</span>
        <span className="inline-flex items-center gap-1.5 text-forest"><Check className="h-4 w-4" /> Export back to WhatsApp</span>
      </div>
    </section>
  );
}

function WorkspaceSection() {
  return (
    <section id="workspace" className="mx-auto max-w-6xl scroll-mt-24 px-4 pb-16 sm:px-6 sm:pb-20">
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="max-w-2xl">
          <p className="text-[11px] font-bold tracking-[0.18em] text-clay uppercase">Live workspace · no login</p>
          <h2 className="mt-3 font-display text-4xl leading-[1.02] text-ink sm:text-5xl">Try it with a flood chat.</h2>
          <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">Click <strong className="font-bold text-ink">Load sample chat</strong> to see 50 synthetic messages turn into a prioritized aid queue. Your workspace is stored only in this browser.</p>
        </div>
        <div className="inline-flex items-center gap-2 self-start rounded-full border border-line bg-paper px-3.5 py-2 text-[11px] font-bold text-muted sm:self-auto">
          <Clock3 className="h-3.5 w-3.5 text-forest" /> Demo takes ~30 seconds
        </div>
      </div>
      <Workspace />
    </section>
  );
}

function PrivacySection() {
  const promises = [
    { icon: LockKeyhole, title: "Redaction happens before the network", body: "Phone numbers, 16-digit NIK/KK, house/block numbers, sender names and sender mentions are replaced with tokens in the browser. Only the redacted text is sent to the extraction endpoint." },
    { icon: ShieldCheck, title: "Stateless server, no message logs", body: "The API route forwards redacted text to the configured LLM and returns structured JSON. It does not write chats to a database or log message content. API keys stay server-side." },
    { icon: FileText, title: "Your workspace stays on your device", body: "Cases, notes and assignments live in IndexedDB in this browser. There is no account and no cloud sync; export/import JSON is there for backups and handover." },
    { icon: HeartHandshake, title: "Human-in-the-loop by design", body: "AidRelay never auto-dispatches. Low-confidence locations are flagged, scores can be edited, merges can be split, and every action is reversible except deletion." },
  ];
  return (
    <section id="privacy" className="relative overflow-hidden bg-forest-deep text-[#f3eee4]">
      <div className="topo pointer-events-none absolute inset-0 opacity-[0.14]" aria-hidden="true" />
      <div className="relative mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div>
          <p className="text-[11px] font-bold tracking-[0.18em] text-[#f2b38a] uppercase">Privacy &amp; trust</p>
          <h2 className="mt-3 font-display text-4xl leading-[1.02] sm:text-5xl">Built so raw chats never leave the browser.</h2>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-[#c9d8d3]">
            In a flood, a leaked NIK or an exposed safe house is a real harm. Privacy is not a policy page here — it is the first step of the pipeline.
          </p>
          <div className="mt-7 rounded-[22px] border border-[#f2b38a]/35 bg-black/15 p-5">
            <p className="flex items-center gap-2 text-sm font-extrabold text-[#f2b38a]"><TriangleAlert className="h-4 w-4" /> Honest limits</p>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#d7e3df]">
              <li>• Automatic redaction does not catch every name, street, plate number or medical detail. The review step exists for a reason.</li>
              <li>• Map pins are approximate kelurahan centroids, not house locations. Confirm before sending anyone.</li>
              <li>• Without an LLM key configured, the rules fallback runs — useful for demos, less flexible on unusual wording.</li>
              <li>• AidRelay is not an emergency service. For life-threatening emergencies, contact local BPBD / 112 directly.</li>
            </ul>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {promises.map((p) => (
            <div key={p.title} className="rounded-[22px] border border-white/12 bg-white/[0.06] p-5 backdrop-blur-sm">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#f3eee4] text-forest"><p.icon className="h-5 w-5" /></span>
              <h3 className="mt-4 text-sm font-extrabold text-white">{p.title}</h3>
              <p className="mt-2 text-xs leading-relaxed text-[#c9d8d3]">{p.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function MetricBar({ label, value, detail }: { label: string; value: number; detail: string }) {
  const pct = Math.round(value * 100);
  return (
    <div className="rounded-2xl border border-line bg-paper p-4">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-xs font-extrabold text-ink">{label}</p>
        <p className="font-display text-3xl leading-none text-forest">{pct}%</p>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#e7e0d2]">
        <div className="h-full rounded-full bg-forest" style={{ width: `${Math.max(2, pct)}%` }} />
      </div>
      <p className="mt-2 text-[11px] leading-relaxed text-muted">{detail}</p>
    </div>
  );
}

function EvaluationSection() {
  const e = evalResults;
  return (
    <section id="evaluation" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
        <div>
          <p className="text-[11px] font-bold tracking-[0.18em] text-forest uppercase">Evaluation</p>
          <h2 className="mt-3 font-display text-4xl leading-[1.02] text-ink sm:text-5xl">Measured on a synthetic dev set — not a victory lap.</h2>
          <p className="mt-4 text-sm leading-relaxed text-muted">
            We hand-labeled {e.dataset.labeled} of {e.dataset.messages} synthetic WhatsApp messages, including {e.dataset.trueReports} real aid requests and {e.clusters.mergedDuplicates} duplicate clusters. The numbers below come from the deterministic rules extractor, run by <code className="rounded bg-paper px-1.5 py-0.5 text-xs">npm run eval</code>.
          </p>
          <div className="mt-5 rounded-2xl border border-[#ecd2a0] bg-[#fbf6e9] p-4 text-xs leading-relaxed text-[#74511a]">
            <strong className="font-extrabold">Read this carefully.</strong> The rules and labels were refined together, so these scores show development-set fit, not generalization to unseen chats. The LLM path changes the extractor; this table is not a claim about its accuracy. Real-flood use needs a held-out set and volunteer review — which is exactly why every case stays editable.
          </div>
          <div className="mt-5 flex flex-wrap gap-2 text-[11px] font-bold">
            <span className="rounded-full border border-line bg-paper px-3 py-1.5 text-ink">{e.dataset.labeled} labeled messages</span>
            <span className="rounded-full border border-line bg-paper px-3 py-1.5 text-ink">{e.dataset.trueReports} true reports</span>
            <span className="rounded-full border border-line bg-paper px-3 py-1.5 text-ink">{e.clusters.total} cases after dedupe</span>
            <span className="rounded-full border border-line bg-paper px-3 py-1.5 text-ink">{e.priorityBands.P1} P1 · {e.priorityBands.P2} P2 · {e.priorityBands.P3} P3</span>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <MetricBar label="Report filter · F1" value={e.filter.f1} detail={`Precision ${(e.filter.precision * 100).toFixed(1)}% · Recall ${(e.filter.recall * 100).toFixed(1)}% · ${e.filter.tp} true positives, ${e.filter.fp} false positives`} />
          <MetricBar label="Urgency accuracy" value={e.urgency.accuracy} detail={`${e.urgency.correct} of ${e.urgency.total} reports classified immediate / urgent / routine`} />
          <MetricBar label="Needs extraction · F1" value={e.needs.f1} detail={`Micro-averaged over needs tags: precision ${(e.needs.precision * 100).toFixed(1)}%, recall ${(e.needs.recall * 100).toFixed(1)}%`} />
          <MetricBar label="Location match accuracy" value={e.location.accuracy} detail={`${e.location.correct} of ${e.location.total} place-labeled reports resolved to the right kelurahan; unlabeled-location reports are flagged separately`} />
          <MetricBar label="Duplicate detection · F1" value={e.dedupe.f1} detail={`Pairwise over labeled reports: ${e.dedupe.tp} true duplicate pairs, ${e.dedupe.fp} false merges`} />
          <div className="rounded-2xl border border-line bg-forest p-4 text-[#f3eee4]">
            <p className="text-xs font-extrabold">How to reproduce</p>
            <p className="mt-2 text-[11px] leading-relaxed text-[#c9d8d3]">Run <code className="rounded bg-black/20 px-1.5 py-0.5">npm run eval</code> to regenerate <code className="rounded bg-black/20 px-1.5 py-0.5">src/data/eval-results.json</code>, shown live on this page. <code className="rounded bg-black/20 px-1.5 py-0.5">npm test</code> covers parser, redaction, gazetteer, scoring, dedupe and schema.</p>
            <p className="mt-3 text-[10px] text-[#f2b38a]">A rule-based fallback scoring well on its own dev set is expected — judge us on the pipeline, not just the table.</p>
          </div>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="mt-auto border-t border-white/10 bg-ink text-[#d7e3df]">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-start md:justify-between">
        <div className="max-w-sm">
          <div className="flex items-center gap-2.5 text-white">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#f3eee4] text-forest">
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden="true"><path d="M4 8.5c4.8 0 4.8 7 9.6 7 2.4 0 3.6-1.4 5.4-4" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /><circle cx="19" cy="11.5" r="1.6" fill="#d95d39" /></svg>
            </span>
            <span className="font-extrabold tracking-[-0.02em]">AidRelay</span>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-[#9fb3ac]">From WhatsApp chaos to a prioritized aid map. Built solo for Cosmo Hacks 2026 (Middle/High School division). Not an emergency dispatch service — in a life-threatening emergency, call 112 or your local BPBD.</p>
        </div>
        <div className="flex flex-wrap gap-x-10 gap-y-4 text-xs">
          <div className="space-y-2">
            <p className="text-[10px] font-bold tracking-[0.16em] text-[#7f9890] uppercase">Project</p>
            <a href="#workspace" className="block font-semibold text-white/90 hover:text-[#f2b38a]">Triage workspace</a>
            <a href={GITHUB_URL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-white/90 hover:text-[#f2b38a]">GitHub repository <ArrowUpRight className="h-3.5 w-3.5" /></a>
            <a href="#evaluation" className="block font-semibold text-white/90 hover:text-[#f2b38a]">Evaluation method</a>
          </div>
          <div className="max-w-[260px] space-y-2">
            <p className="text-[10px] font-bold tracking-[0.16em] text-[#7f9890] uppercase">Evidence cited</p>
            <p className="leading-relaxed text-[#9fb3ac]">BNPB via Kompas (8 Dec 2026) · BMKG seasonal outlook · UNICEF (10 Sep 2026) · Pemkot Tangerang (Jan 2026). See README for links.</p>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default function Home() {
  return (
    <div id="top" className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">
        <Hero />
        <EvidenceStrip />
        <HowItWorks />
        <WorkspaceSection />
        <PrivacySection />
        <EvaluationSection />
      </main>
      <Footer />
    </div>
  );
}
