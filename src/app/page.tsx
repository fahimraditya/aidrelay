import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Check,
  Clock3,
  FileText,
  HeartHandshake,
  LockKeyhole,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react";
import evalResults from "@/data/eval-results.json";
import LandingMotion from "@/components/LandingMotion";
import Workspace from "@/components/Workspace";

const GITHUB_URL = "https://github.com/fahimraditya/aidrelay";

const STATEMENT =
  "A busy chat hides the cases that matter. AidRelay turns noise into a ranked queue, so volunteers know who is in danger, who is nearby, and what is already on the way.";

function GitHubIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56v-2.17c-3.2.7-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.69 1.25 3.35.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.05 0 0 .96-.31 3.16 1.18a10.9 10.9 0 0 1 5.75 0c2.19-1.49 3.15-1.18 3.15-1.18.63 1.59.23 2.76.12 3.05.74.81 1.18 1.83 1.18 3.09 0 4.41-2.69 5.38-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
    </svg>
  );
}

function Mark({ light = false }: { light?: boolean }) {
  return (
    <span
      className={`flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-[6px] ${
        light ? "bg-paper" : "bg-forest"
      }`}
    >
      <svg viewBox="0 0 40 40" className="h-full w-full" fill="none" aria-hidden="true">
        <path
          d="M-1 21.4C2 20.5 3.2 13.2 7.4 13.2C12.2 13.2 12.4 22.8 17.6 22.8C22.8 22.8 24.4 20 30.8 20"
          stroke={light ? "#0e4b3c" : "#f3eee3"}
          strokeWidth="3.4"
          strokeLinecap="round"
        />
        <circle cx="34.2" cy="20" r="3.4" fill="#d9582d" />
      </svg>
    </span>
  );
}

function Logo({ light = false }: { light?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <Mark light={light} />
      <span className={`font-display text-[20px] leading-none font-extrabold tracking-[-0.035em] ${light ? "text-paper" : "text-ink"}`}>
        AidRelay
      </span>
    </span>
  );
}

function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-line-strong bg-paper">
      <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between gap-4 px-5 sm:px-8">
        <a href="#top" aria-label="AidRelay home" className="flex shrink-0 items-center gap-3">
          <Logo />
          <span className="hidden border-l border-line-strong pl-3 font-display text-[10px] font-bold tracking-[0.16em] text-muted uppercase xl:inline-block">
            Flood triage
          </span>
        </a>
        <nav className="hidden items-center gap-7 text-[13px] font-semibold text-muted md:flex" aria-label="Main">
          <a href="#how" className="transition-colors hover:text-ink">How it works</a>
          <a href="#workspace" className="transition-colors hover:text-ink">Workspace</a>
          <a href="#privacy" className="transition-colors hover:text-ink">Privacy</a>
          <a href="#evaluation" className="transition-colors hover:text-ink">Evaluation</a>
        </nav>
        <div className="flex items-center gap-2">
          <a href="#workspace" className="btn btn-ink px-3 text-xs sm:px-4">
            Open workspace
          </a>
          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noreferrer"
            aria-label="AidRelay source on GitHub"
            className="btn btn-outline hidden px-3 text-xs sm:inline-flex"
          >
            <GitHubIcon className="h-4 w-4" />
            <span className="hidden lg:inline">Source</span>
          </a>
        </div>
      </div>
    </header>
  );
}

function Tokenized({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\[[A-Z_]+\])/g).map((part, i) =>
        /^\[[A-Z_]+\]$/.test(part) ? (
          <span key={i} className="rounded-[2px] bg-[#dbe9e2] px-1 font-mono text-[10px] font-bold text-[#175044]">
            {part}
          </span>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  );
}

const INBOX = [
  { time: "07.20", text: "Air naik ke atap. 6 orang terjebak, ada bayi.", dup: false },
  { time: "07.23", text: "Air makin tinggi, kami sekeluarga terjebak…", dup: true },
  { time: "07.35", text: "Istri saya hamil 9 bulan, sudah mulas.", dup: false },
  { time: "07.42", text: "Butuh air bersih & obat untuk lansia di Kelapa Dua. HP [PHONE]", dup: false },
];

const QUEUE = [
  { band: "P1", colour: "bg-clay", title: "Six people trapped on a roof, infant with them", meta: "Evacuation · 2 reports merged" },
  { band: "P1", colour: "bg-clay", title: "Pregnant resident, 9 months, contractions", meta: "Medical · immediate" },
  { band: "P2", colour: "bg-amber", title: "Clean water & medicine for an elderly resident", meta: "Kelapa Dua · 3 needs" },
];

function DispatchSheet() {
  return (
    <div data-hero-sheet className="relative mx-auto w-full max-w-[620px] lg:mx-0 lg:justify-self-end">
      <div className="border border-ink bg-paper shadow-[8px_8px_0_0_var(--color-forest)]">
        <div className="flex items-center justify-between gap-3 border-b border-ink bg-ink px-4 py-2.5 text-paper">
          <span className="font-display text-[11px] font-bold tracking-[0.18em] uppercase">Triage sheet / RW 05</span>
          <span className="num text-[11px] font-medium tracking-[0.04em] text-paper/70">31.12.26 · 07:42 WIB</span>
        </div>

        <div className="grid sm:grid-cols-2">
          <div className="border-b border-line-strong p-4 sm:border-r sm:border-b-0 sm:p-5">
            <div className="flex items-baseline justify-between gap-2">
              <p className="font-display text-[11px] font-bold tracking-[0.18em] text-ink uppercase">Inbox</p>
              <p className="num text-[11px] font-semibold text-muted">50 messages</p>
            </div>
            <div className="mt-4 space-y-3">
              {INBOX.map((m) => (
                <div key={m.time} data-sheet-row className={`border-l-2 pl-3 ${m.dup ? "border-clay" : "border-line-strong"}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="num font-display text-[10px] font-bold text-forest">{m.time}</span>
                    {m.dup && <span className="text-[9px] font-bold tracking-[0.12em] text-[#a83a1c] uppercase">dup</span>}
                  </div>
                  <p className="mt-0.5 text-[12px] leading-[1.5] text-ink">
                    <Tokenized text={m.text} />
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="p-4 sm:p-5">
            <div className="flex items-baseline justify-between gap-2">
              <p className="font-display text-[11px] font-bold tracking-[0.18em] text-ink uppercase">Sorted queue</p>
              <p className="num text-[11px] font-semibold text-muted">13 cases</p>
            </div>
            <div className="mt-4 space-y-3.5">
              {QUEUE.map((q) => (
                <div key={q.title} data-sheet-row className="flex items-start gap-3">
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[3px] ${q.colour} font-display text-[12px] font-extrabold text-white`}>
                    {q.band}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[12px] leading-snug font-bold text-ink">{q.title}</p>
                    <p className="mt-0.5 text-[10px] leading-relaxed font-medium text-muted">{q.meta}</p>
                  </div>
                </div>
              ))}
            </div>
            <div data-sheet-stamp className="mt-4 flex items-center justify-between gap-2 border-t border-line-strong pt-3 text-[10px] font-bold tracking-[0.1em] uppercase">
              <span className="text-forest">4 duplicates merged</span>
              <span className="text-[#a83a1c]">6 P1 flagged</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-line-strong bg-paper-2 px-4 py-2.5 text-[10px] font-semibold tracking-[0.1em] text-muted uppercase">
          <span>Raw chat stays in the browser</span>
          <span className="text-forest">Only tokens are sent</span>
        </div>
      </div>
      <p className="mt-4 text-[10px] font-medium tracking-[0.12em] text-muted uppercase sm:text-right">
        Illustrative triage of the 50-message sample chat
      </p>
    </div>
  );
}

function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div className="mx-auto grid max-w-[1320px] items-center gap-12 px-5 pt-12 pb-16 sm:px-8 sm:pt-16 sm:pb-20 lg:grid-cols-[minmax(0,1.02fr)_minmax(0,0.98fr)] lg:gap-10 lg:pt-20 lg:pb-24 xl:gap-16">
        <div>
          <p data-hero-meta className="flex flex-wrap items-center gap-x-3 gap-y-2 font-display text-[11px] font-bold tracking-[0.16em] uppercase">
            <span className="text-forest">Flood triage for neighbourhood posts</span>
            <span className="hidden h-px w-8 bg-line-strong sm:block" aria-hidden="true" />
            <span className="text-muted">Cosmo Hacks 2026</span>
          </p>

          <h1 className="mt-6 font-display text-[clamp(2.85rem,7vw,6.3rem)] leading-[0.88] font-black tracking-[-0.045em] text-ink">
            <span className="block overflow-hidden pb-[0.04em]">
              <span data-hero-line className="block">The group chat</span>
            </span>
            <span className="block overflow-hidden pb-[0.04em]">
              <span data-hero-line className="block">is not a</span>
            </span>
            <span className="block overflow-hidden pb-[0.04em]">
              <span data-hero-line className="block text-forest">
                triage queue<span className="text-[#a83a1c]">.</span>
              </span>
            </span>
          </h1>

          <p data-hero-meta className="mt-6 max-w-[54ch] text-[16px] leading-[1.65] text-muted sm:text-[17px]">
            Flood reports arrive as forwards, prayers, and repeated pleas. AidRelay turns the WhatsApp group your{" "}
            <strong className="font-semibold text-ink">neighbourhood volunteers</strong> already use into a redacted,
            deduplicated list of who needs help first, and where.
          </p>

          <div data-hero-meta className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
            <a href="#workspace" className="btn btn-primary min-h-12 px-5 text-[15px]">
              Open the triage workspace <ArrowDown className="h-4 w-4" />
            </a>
            <a
              href="#how"
              className="group inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-ink underline decoration-line-strong underline-offset-[6px] transition-colors hover:decoration-forest"
            >
              See how it works
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </a>
          </div>

          <div data-hero-meta className="mt-8 flex flex-wrap gap-x-6 gap-y-2 border-t border-line-strong pt-4 text-[10px] font-bold tracking-[0.1em] text-muted uppercase sm:text-[11px]">
            <span className="inline-flex items-center gap-2"><span className="h-1.5 w-1.5 bg-forest" aria-hidden="true" /> Redacted in-browser</span>
            <span className="inline-flex items-center gap-2"><span className="h-1.5 w-1.5 bg-forest" aria-hidden="true" /> No login, no database</span>
            <span className="inline-flex items-center gap-2"><span className="h-1.5 w-1.5 bg-clay" aria-hidden="true" /> Human-confirmed, never auto-dispatched</span>
          </div>
        </div>

        <DispatchSheet />
      </div>
    </section>
  );
}

function EvidenceStrip() {
  const stats = [
    { value: "2,601", label: "disaster events in Indonesia, 1 Jan to 8 Dec 2026: floods dominate", source: "BNPB via Kompas, 8 Dec 2026" },
    { value: "171M", label: "students worldwide had schooling disrupted by climate hazards in 2025", source: "UNICEF, 10 Sep 2026" },
    { value: "Jan 2027", label: "predicted peak of the rainy season; Tangerang flooded and closed schools in Jan 2026", source: "BMKG; Pemkot Tangerang" },
  ];
  return (
    <section className="border-y border-line-strong bg-paper-2/60">
      <div className="mx-auto grid max-w-[1320px] gap-6 px-5 py-8 sm:px-8 lg:grid-cols-[150px_repeat(3,minmax(0,1fr))] lg:gap-10 lg:py-10">
        <p className="font-display text-[11px] leading-relaxed font-bold tracking-[0.18em] uppercase">
          <span className="block text-forest">Why now</span>
          <span className="mt-1 block text-muted">Dec 2026</span>
        </p>
        {stats.map((s) => (
          <div key={s.value} className="border-t border-ink/70 pt-3">
            <p className="num font-display text-4xl leading-none font-extrabold tracking-[-0.03em] text-ink">{s.value}</p>
            <p className="mt-2 text-[13px] leading-snug font-medium text-ink">{s.label}</p>
            <p className="mt-1.5 text-[10px] font-medium tracking-[0.08em] text-muted uppercase">{s.source}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function StatementBand() {
  return (
    <section className="bg-forest-deep text-paper">
      <div className="mx-auto max-w-[1320px] px-5 py-20 sm:px-8 sm:py-28">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-paper/20 pb-4">
          <p className="font-display text-[11px] font-bold tracking-[0.18em] text-[#f2b38a] uppercase">02 / The gap</p>
          <p className="font-display text-[10px] font-semibold tracking-[0.14em] text-paper/65 uppercase">
            Not another flood map · Not a chatbot
          </p>
        </div>
        <p className="mt-10 max-w-5xl font-display text-[clamp(2rem,4.8vw,4.1rem)] leading-[1.02] font-bold tracking-[-0.035em]">
          {STATEMENT.split(" ").map((word, i) => (
            <span key={`${word}-${i}`}>
              <span data-fill-word style={{ "--i": i } as React.CSSProperties} className="inline-block text-paper">{word}</span>{" "}
            </span>
          ))}
        </p>
        <div className="mt-10 flex max-w-4xl flex-col gap-4 border-t border-paper/20 pt-5 text-[13px] leading-relaxed text-paper/65 sm:flex-row sm:justify-between sm:gap-10">
          <p className="max-w-md">
            AidRelay sits between the noise and the volunteers: messages become cases, duplicates fold together, and a
            person decides what happens next.
          </p>
          <p className="num shrink-0 font-display text-[11px] font-bold tracking-[0.16em] text-paper/65 uppercase">
            01 inbox → 01 queue
          </p>
        </div>
      </div>
    </section>
  );
}

function HowItWorks() {
  const steps = [
    {
      n: "01",
      title: "Paste the chat you already have",
      body: "Copy the group chat or upload a .txt export. No new app for residents, no WhatsApp Business API. Greetings, forwards, duplicates and all.",
    },
    {
      n: "02",
      title: "Redact, then review every message",
      body: "Phone numbers, 16-digit IDs, house numbers and names are masked before anything leaves the browser. Click any extra word to mask it yourself.",
    },
    {
      n: "03",
      title: "Get a ranked queue, not a transcript",
      body: "An LLM (or the built-in rules fallback) pulls out the need, place, vulnerable groups and urgency. Duplicate reports fold into one case, with the score shown in the open.",
    },
    {
      n: "04",
      title: "Act, then reply in the group",
      body: "Assign a volunteer, mark progress, correct a pin, and copy a clean priority summary back into WhatsApp so everyone sees what is still open.",
    },
  ];
  const points = [
    "Transparent P1/P2/P3 scoring",
    "Same-household dedupe, not whole-area merges",
    "Manual split, merge and pin correction",
    "Export back to WhatsApp",
  ];
  return (
    <section id="how" className="mx-auto max-w-[1320px] px-5 py-20 sm:px-8 sm:py-28">
      <div data-reveal className="grid gap-6 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:items-end lg:gap-16">
        <div>
          <p className="kicker">03 / How it works</p>
          <h2 className="mt-4 max-w-xl font-display text-[clamp(2.4rem,4.6vw,4rem)] leading-[0.95] font-extrabold tracking-[-0.04em] text-ink">
            From forwarded plea to a case someone owns.
          </h2>
        </div>
        <p className="max-w-xl text-[15px] leading-relaxed text-muted lg:justify-self-end">
          AidRelay is not another flood map and not a chatbot. It is the triage step between the group chat residents
          already use and the volunteers deciding where to go next.
        </p>
      </div>

      <ol className="mt-12 border-t border-ink">
        {steps.map((s) => (
          <li
            key={s.n}
            data-reveal
            className="grid gap-2 border-b border-line-strong py-6 sm:grid-cols-[56px_minmax(0,260px)_minmax(0,1fr)] sm:gap-6 lg:grid-cols-[80px_minmax(0,340px)_minmax(0,1fr)] lg:gap-10 lg:py-8"
          >
            <span className="num font-display text-[13px] font-bold text-forest">{s.n}</span>
            <h3 className="font-display text-2xl leading-[1.05] font-bold tracking-[-0.025em] text-ink sm:text-[26px]">
              {s.title}
            </h3>
            <p className="max-w-2xl text-[14px] leading-[1.7] text-muted">{s.body}</p>
          </li>
        ))}
      </ol>

      <div data-reveal className="mt-8 grid gap-3 text-[12px] font-semibold text-ink sm:grid-cols-2 lg:grid-cols-4">
        {points.map((p) => (
          <p key={p} className="flex items-start gap-2">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
            <span>{p}</span>
          </p>
        ))}
      </div>
    </section>
  );
}

function WorkspaceSection() {
  return (
    <section id="workspace" className="scroll-mt-20 border-t border-line-strong bg-paper-2/45">
      <div className="mx-auto max-w-[1440px] px-4 py-16 sm:px-8 sm:py-24">
        <div data-reveal className="mb-8 grid gap-5 px-1 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
          <div>
            <p className="kicker">04 / Live workspace</p>
            <h2 className="mt-4 font-display text-[clamp(2.4rem,4.6vw,4rem)] leading-[0.95] font-extrabold tracking-[-0.04em] text-ink">
              Try it with a flood chat.
            </h2>
            <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-muted">
              Pick a sample group chat (<strong className="font-semibold text-ink">Indonesian, English or Spanish</strong>) to
              watch a synthetic flood conversation become a prioritized aid queue. No login; the workspace stays in this browser.
            </p>
          </div>
          <p className="inline-flex items-center gap-2 font-display text-[11px] font-bold tracking-[0.14em] text-muted uppercase">
            <Clock3 className="h-4 w-4 text-forest" aria-hidden="true" /> Demo takes ~30 seconds
          </p>
        </div>
        <Workspace />
      </div>
    </section>
  );
}

function PrivacySection() {
  const promises = [
    {
      icon: LockKeyhole,
      title: "Redaction happens before the network",
      body: "Phone numbers, 16-digit NIK/KK, house/block numbers, sender names and sender mentions are replaced with tokens in the browser. Only the redacted text is sent to the extraction endpoint.",
    },
    {
      icon: ShieldCheck,
      title: "Stateless server, no message logs",
      body: "The API route forwards redacted text to the configured LLM and returns structured JSON. It does not write chats to a database or log message content. API keys stay server-side.",
    },
    {
      icon: FileText,
      title: "Your workspace stays on your device",
      body: "Cases, notes and assignments live in IndexedDB in this browser. There is no account and no cloud sync; export/import JSON is there for backups and handover.",
    },
    {
      icon: HeartHandshake,
      title: "Human-in-the-loop by design",
      body: "AidRelay never auto-dispatches. Low-confidence locations are flagged, scores can be edited, merges can be split, and every action is reversible except deletion.",
    },
  ];
  const limits = [
    "Automatic redaction does not catch every name, street, plate number or medical detail. The review step exists for a reason.",
    "Map pins are approximate neighbourhood centroids or geocoded places, not house locations. Confirm before sending anyone.",
    "Place search uses bundled region packs offline and OpenStreetMap when online; a missing place never blocks triage; drop a pin instead.",
    "Without an LLM key configured, the rules fallback runs, useful for demos, less flexible on unusual wording.",
    "AidRelay is not an emergency service. For life-threatening emergencies, contact local emergency services or call 112 directly.",
  ];
  return (
    <section id="privacy" className="bg-ink text-paper">
      <div className="mx-auto grid max-w-[1320px] gap-12 px-5 py-20 sm:px-8 sm:py-28 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-20">
        <div data-reveal>
          <p className="font-display text-[11px] font-bold tracking-[0.18em] text-[#f2b38a] uppercase">05 / Privacy &amp; trust</p>
          <h2 className="mt-4 max-w-xl font-display text-[clamp(2.4rem,4.8vw,4.2rem)] leading-[0.95] font-extrabold tracking-[-0.04em]">
            Raw chats never leave the browser.
          </h2>
          <p className="mt-5 max-w-md text-[15px] leading-relaxed text-paper/70">
            In a flood, a leaked NIK or an exposed safe house is a real harm. Privacy is not a policy page here: it is
            the first step of the pipeline.
          </p>
          <div className="mt-8 border border-[#f2b38a]/40 p-5">
            <p className="flex items-center gap-2 font-display text-xs font-bold tracking-[0.14em] text-[#f2b38a] uppercase">
              <TriangleAlert className="h-4 w-4" aria-hidden="true" /> Honest limits
            </p>
            <ol className="mt-4 space-y-3 text-[13px] leading-relaxed text-paper/75">
              {limits.map((limit, i) => (
                <li key={limit} className="flex gap-3">
                  <span className="num shrink-0 font-display text-[11px] font-bold text-paper/60">0{i + 1}</span>
                  <span>{limit}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <div data-reveal className="border-t border-paper/25">
          {promises.map((p, i) => (
            <div key={p.title} className="grid gap-3 border-b border-paper/20 py-6 sm:grid-cols-[36px_24px_minmax(0,1fr)] sm:gap-4 sm:py-7">
              <span className="num font-display text-[11px] font-bold text-paper/60">0{i + 1}</span>
              <p.icon className="h-5 w-5 text-[#f2b38a]" aria-hidden="true" />
              <div>
                <h3 className="font-display text-xl leading-tight font-bold tracking-[-0.02em] text-paper">{p.title}</h3>
                <p className="mt-2 max-w-xl text-[13px] leading-[1.7] text-paper/65">{p.body}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function EvaluationSection() {
  const e = evalResults;
  const pct = (value: number) => `${(value * 100).toFixed(1).replace(/\.0$/, "")}%`;
  const rows = [
    {
      label: "Report filter · F1",
      value: e.filter.f1,
      detail: `Precision ${pct(e.filter.precision)} · recall ${pct(e.filter.recall)} · ${e.filter.tp} true positives, ${e.filter.fp} false positives`,
    },
    {
      label: "Urgency accuracy",
      value: e.urgency.accuracy,
      detail: `${e.urgency.correct} of ${e.urgency.total} reports classified immediate / urgent / routine`,
    },
    {
      label: "Needs extraction · F1",
      value: e.needs.f1,
      detail: `Micro-averaged over ${e.needs.tp} need tags · precision ${pct(e.needs.precision)} · recall ${pct(e.needs.recall)}`,
    },
    {
      label: "Location match accuracy",
      value: e.location.accuracy,
      detail: `${e.location.correct} of ${e.location.total} place-labelled reports resolved to the right neighbourhood or district`,
    },
    {
      label: "Duplicate detection · F1",
      value: e.dedupe.f1,
      detail: `Pairwise over labelled reports · ${e.dedupe.tp} true duplicate pairs, ${e.dedupe.fp} false merges`,
    },
  ];
  return (
    <section id="evaluation" className="mx-auto max-w-[1320px] px-5 py-20 sm:px-8 sm:py-28">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-16">
        <div data-reveal>
          <p className="kicker">06 / Evaluation</p>
          <h2 className="mt-4 max-w-lg font-display text-[clamp(2.3rem,4.2vw,3.7rem)] leading-[0.95] font-extrabold tracking-[-0.04em] text-ink">
            Measured on a synthetic dev set. Not a victory lap.
          </h2>
          <p className="mt-5 max-w-lg text-[14px] leading-[1.7] text-muted">
            We hand-labeled {e.dataset.labeled} of {e.dataset.messages} synthetic WhatsApp messages across{" "}
            {e.dataset.samples} flood chats (Indonesian, English and Spanish), including {e.dataset.trueReports} true aid
            requests and {e.clusters.mergedDuplicates} duplicate pairs. The numbers come from the deterministic rules
            extractor, run by{" "}
            <code className="rounded-[2px] bg-paper-2 px-1.5 py-0.5 font-mono text-[12px] text-ink">npm run eval</code>.
          </p>
          <div className="mt-5 border-l-2 border-amber bg-[#f1e8d3] px-4 py-3 text-[12px] leading-relaxed text-[#65470f]">
            <strong className="font-bold">Read this carefully.</strong> The rules and labels were refined together, so
            these scores show development-set fit, not generalization to unseen chats. The LLM path changes the
            extractor; this table is not a claim about its accuracy. Real-flood use needs a held-out set and volunteer
            review, which is exactly why every case stays editable.
          </div>
          <p className="num mt-5 text-[11px] leading-relaxed font-semibold tracking-[0.08em] text-muted uppercase">
            {e.dataset.labeled} labeled · {e.dataset.trueReports} true reports · {e.clusters.total} cases ·{" "}
            {e.priorityBands.P1} P1 / {e.priorityBands.P2} P2 / {e.priorityBands.P3} P3
          </p>
        </div>

        <div data-reveal>
          <table className="w-full border-collapse text-left">
            <caption className="sr-only">Rules extractor evaluation on the synthetic development set</caption>
            <thead>
              <tr className="border-y border-ink font-display text-[10px] tracking-[0.14em] text-muted uppercase">
                <th scope="col" className="py-3 pr-3 font-bold">Metric</th>
                <th scope="col" className="py-3 pr-3 font-bold">Score</th>
                <th scope="col" className="hidden py-3 font-bold sm:table-cell">Basis</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.label} className="border-b border-line-strong align-baseline">
                  <th scope="row" className="py-4 pr-3 text-[13px] font-semibold text-ink">
                    {r.label}
                    <span className="mt-1 block text-[11px] leading-relaxed font-normal text-muted sm:hidden">{r.detail}</span>
                  </th>
                  <td className="num py-4 pr-3 align-baseline font-display text-[26px] leading-none font-extrabold tracking-[-0.03em] whitespace-nowrap text-forest">
                    {pct(r.value)}
                  </td>
                  <td className="hidden py-4 text-[12px] leading-relaxed text-muted sm:table-cell">{r.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mt-6 border border-line-strong bg-paper-2/50 p-4">
            <p className="font-display text-[11px] font-bold tracking-[0.14em] text-ink uppercase">Reproduce</p>
            <p className="mt-2 text-[12px] leading-relaxed text-muted">
              Run{" "}
              <code className="rounded-[2px] bg-ink px-1.5 py-0.5 font-mono text-[11px] text-paper">npm run eval</code>{" "}
              to regenerate the results shown live on this page.{" "}
              <code className="rounded-[2px] bg-ink px-1.5 py-0.5 font-mono text-[11px] text-paper">npm test</code>{" "}
              covers parser, redaction, gazetteer, scoring, dedupe and schema.
            </p>
            <p className="mt-3 text-[11px] leading-relaxed text-[#65470f]">
              A rule-based fallback scoring well on its own dev set is expected. Judge the pipeline, not just the table.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="mt-auto bg-ink text-paper">
      <div className="mx-auto grid max-w-[1320px] gap-8 px-5 py-12 sm:px-8 md:grid-cols-[minmax(0,1.1fr)_minmax(0,0.5fr)_minmax(0,0.7fr)]">
        <div className="max-w-sm">
          <Logo light />
          <p className="mt-4 text-[12px] leading-relaxed text-paper/60">
            From WhatsApp chaos to a prioritized aid map. Built solo for Cosmo Hacks 2026 (Middle/High School division).
            Not an emergency dispatch service. In a life-threatening emergency, call 112 or your local BPBD.
          </p>
        </div>
        <div>
          <p className="font-display text-[10px] font-bold tracking-[0.16em] text-paper/60 uppercase">Project</p>
          <div className="mt-3 space-y-2 text-[13px] font-medium">
            <a href="#workspace" className="block text-paper/85 transition-colors hover:text-[#f2b38a]">Triage workspace</a>
            <a href={GITHUB_URL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-paper/85 transition-colors hover:text-[#f2b38a]">
              GitHub repository <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
            <a href="#evaluation" className="block text-paper/85 transition-colors hover:text-[#f2b38a]">Evaluation method</a>
          </div>
        </div>
        <div>
          <p className="font-display text-[10px] font-bold tracking-[0.16em] text-paper/60 uppercase">Evidence cited</p>
          <p className="mt-3 text-[12px] leading-relaxed text-paper/55">
            BNPB via Kompas (8 Dec 2026) · BMKG seasonal outlook · UNICEF (10 Sep 2026) · Pemkot Tangerang (Jan 2026).
            See README for links.
          </p>
        </div>
      </div>
      <div className="border-t border-paper/10">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-2 px-5 py-4 font-display text-[10px] font-semibold tracking-[0.12em] text-paper/60 uppercase sm:px-8">
          <span>AidRelay · Cosmo Hacks 2026</span>
          <span>Redact first · Human confirms</span>
        </div>
      </div>
    </footer>
  );
}

export default function Home() {
  return (
    <LandingMotion>
      <div id="top" className="flex min-h-screen flex-col">
        <SiteHeader />
        <main className="flex-1">
          <Hero />
          <EvidenceStrip />
          <StatementBand />
          <HowItWorks />
          <WorkspaceSection />
          <PrivacySection />
          <EvaluationSection />
        </main>
        <Footer />
      </div>
    </LandingMotion>
  );
}
