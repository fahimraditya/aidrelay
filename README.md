# AidRelay

**From WhatsApp chaos to a prioritized aid map.**

AidRelay is a triage layer for the WhatsApp groups that neighbourhood volunteer posts (*posko*) already use during a flood. Paste the group chat, review the automatic redactions, and get a deduplicated, scored, mappable aid queue — plus a clean summary to copy back into WhatsApp.

Built solo for **Cosmo Hacks 2026** (Middle/High School division).

- **Live demo:** https://aidrelay.vercel.app
- **Source:** https://github.com/fahimraditya/aidrelay

> The public demo currently runs the built-in **rules fallback** because no LLM provider key is attached to the Vercel deployment. The LLM path (`AI extraction · LLM`) is implemented and was verified locally against an OpenAI-compatible gateway; add the three env variables below on Vercel to enable it there.

![AidRelay landing page](docs/screenshots/landing.png)

## The problem

When floodwater rises in Tangerang Raya, the local WhatsApp group fills with forwards, prayers, duplicated pleas, and one-line requests buried between announcements. A volunteer coordinator has to scroll through hundreds of messages to answer three questions:

1. Who is in danger right now?
2. Where are they?
3. Who is already on the way?

Existing flood maps show water levels. Chatbots answer questions. Neither turns the group chat a posko already has into an ordered action list. AidRelay is that missing triage step.

**Why now (cited on the landing page):**

- BNPB recorded 2,601 disaster events in Indonesia between 1 Jan and 8 Dec 2026, with floods dominating (via Kompas, 8 Dec 2026).
- UNICEF reported 171 million students worldwide had schooling disrupted by climate hazards in 2025 (10 Sep 2026).
- BMKG's seasonal outlook points to the peak of the rainy season in January 2027; Tangerang flooded and closed schools in January 2026 (Pemkot Tangerang).

## What it does

- **Paste / upload / sample.** Paste a WhatsApp chat, upload a `.txt` export, load the 50-message synthetic flood chat, or add a phone report manually.
- **Redact in the browser, then review.** Phone numbers, 16-digit NIK/KK numbers, house/block numbers, sender names and sender mentions are replaced with tokens before anything is sent. Click any word in the preview to mask it manually.
- **Extract structured requests.** An LLM (any OpenAI-compatible `/chat/completions` endpoint) or the built-in deterministic rules engine extracts needs, vulnerable groups, people count, urgency, location and clarification flags.
- **Deduplicate the same incident only.** Reports are grouped only when they share a kelurahan, an overlapping need, similar wording and fall within 36 hours. Different households in the same area stay separate. Every merge can be split, and any two cases can be merged manually.
- **Score transparently.** Each case gets a 0–100 priority score with a visible breakdown and a P1/P2/P3 band.
- **Work the queue on a map.** Leaflet + OpenStreetMap pins coloured by band, search and filters, a detail panel, editable triage fields, status (New / Assigned / Done), volunteer assignment, team notes, and manual location correction from a Tangerang Raya gazetteer.
- **Export back to WhatsApp.** Copy a grouped priority summary (status, assignee and notes included) to paste into the group.
- **Keep it local.** The workspace lives in IndexedDB in the browser. JSON backup export/import is available for handover; there is no account and no server-side database.

![AidRelay workspace after AI extraction](docs/screenshots/workspace.png)

## How it works

```mermaid
flowchart LR
  A[WhatsApp .txt / pasted chat] --> B[Parser<br/>browser]
  B --> C[Redactor<br/>phone, NIK/KK, house no, names<br/>browser]
  C --> D{Human review<br/>click to mask more}
  D --> E[POST /api/extract<br/>redacted text only]
  E --> F{LLM configured<br/>and reachable?}
  F -- yes --> G[LLM extraction<br/>JSON + schema normalization]
  F -- no / error --> H[Rules extractor<br/>browser fallback]
  G --> I[Dedupe + priority score<br/>browser]
  H --> I
  I --> J[Queue + map + detail panel]
  J --> K[IndexedDB workspace]
  J --> L[WhatsApp summary / JSON backup]
```

**Pipeline in code:**

| Step | Where | File |
|---|---|---|
| Parse WhatsApp export formats and raw pastes into timestamped messages | Browser | `src/lib/parser.ts` |
| Redact direct identifiers; manual word masking | Browser | `src/lib/redact.ts` |
| Stateless LLM proxy, batching (30 messages), timeout, generic error reasons | Server route | `src/app/api/extract/route.ts` |
| Coerce drifted model output (enum synonyms, string numbers, missing fields) instead of dropping a batch | Shared | `src/lib/llm-normalize.ts` |
| Rules fallback extractor | Browser | `src/lib/extractor.ts` |
| Normalize locations against the Tangerang Raya gazetteer | Browser | `src/lib/gazetteer.ts` |
| Cluster duplicates and apply manual split/merge actions | Browser | `src/lib/dedupe.ts` |
| Priority rubric + breakdown | Browser | `src/lib/priority.ts` |
| IndexedDB persistence and JSON backup validation | Browser | `src/lib/db.ts`, `src/lib/backup.ts` |
| UI: landing, workspace, map, export | Browser | `src/app/page.tsx`, `src/components/Workspace.tsx`, `src/components/TriageMap.tsx` |

### Priority rubric

| Component | Points | Notes |
|---|---|---|
| Urgency | Immediate 50 · Urgent 30 · Routine 10 | Derived by the extractor; editable per case |
| Vulnerable groups | +15 per group, max 30 | Elderly, infant/child, pregnant, disability, ill/injured |
| Medical need | +10 | `medical` or `medicine` in needs |
| Group size | +10 | 5 or more people stated |
| Waiting time | +2 per hour, max 10 | From the earliest original message timestamp; falls back to import time |
| **Bands** | **P1 ≥ 70 · P2 40–69 · P3 < 40** | Breakdown is shown in the detail panel |

### Dedupe rule

Two reports merge only if **all** of these hold:

- same normalized kelurahan and kecamatan (or same kecamatan when both are kelurahan-level unknown),
- at least one overlapping need,
- combined token-Jaccard + trigram-Dice similarity of summaries ≥ 0.36,
- timestamps within 36 hours (missing timestamps skip this check).

`peopleCount` for a case is the maximum reported in the cluster. Manual splits and merges are stored as actions and re-applied whenever the workspace is rebuilt — they survive reloads and later imports.

## Screenshots

| Workspace | Evaluation |
|---|---|
| ![Workspace](docs/screenshots/workspace.png) | ![Evaluation](docs/screenshots/evaluation.png) |

The workspace screenshot shows the LLM extraction path on the 50-message sample chat. The default public deployment without LLM environment variables shows the rules fallback with the same flow.

## Privacy and safety

**What happens before the network:**

- Raw chat text stays in the browser tab. It is not written to IndexedDB and not included in JSON backups.
- Before `POST /api/extract`, the browser replaces phone numbers, 16-digit NIK/KK numbers, house/block numbers (`No.`, `Nomor`, `Rumah`, `Blok`, `Kav.`), sender names and sender mentions with tokens such as `[PHONE]`, `[ID_NUMBER]`, `[HOUSE_NO]`, `[NAME]`, `[MASKED]`, and `Resident A/B/C`.
- The preview step shows exactly what will be sent; clicking any word masks it too.

**What the server does:**

- `/api/extract` accepts only redacted messages (validated with Zod, max 200 messages), forwards them to the configured LLM, normalizes the result and returns it.
- It is stateless: no database writes, no message-content logging. Errors return generic reasons (provider error status, unreachable, schema failure) rather than echoing chat content.
- API keys are read from server environment variables and never reach the browser.

**What stays local:**

- Reports, cases, notes, assignments and statuses are stored in IndexedDB in this browser only. JSON backups contain redacted reports and metadata — not raw chats.
- There is no login, analytics, or third-party chat integration.

**Honest limits:**

- Automatic redaction does **not** catch every name, street address, licence plate, medical detail, or unusual NIK/phone format. The manual review step exists for that reason; do not skip it.
- Map pins are approximate kelurahan centroids from a 40-entry Tangerang Raya gazetteer, not household locations. Confirm the pin before sending anyone.
- Anything sent to an LLM leaves the browser and is subject to that provider's data policy. Configure a provider you trust with redacted resident data.
- AidRelay is not an emergency dispatch service and never dispatches automatically. In a life-threatening emergency, call 112 or the local BPBD.

## AI disclosure

- **In the product:** when `LLM_API_BASE`, `LLM_API_KEY` and `LLM_MODEL` are set, `/api/extract` sends the redacted chat to an OpenAI-compatible chat-completions model with a strict JSON instruction and low temperature. If no provider is configured, the request fails, times out, or returns unusable output, AidRelay falls back to the deterministic rules engine so the queue still works. The active source is shown on the workspace badge (`AI extraction · LLM`, `Rules engine · demo fallback`, `Mixed · AI + rules`, or `Manual entries`) and in each case's source messages.
- **Model output handling:** model JSON is treated as untrusted input. `src/lib/llm-normalize.ts` maps common enum wording drift, clamps numbers, drops unusable rows, and never executes model text as HTML.
- **During development:** AidRelay was built with an AI coding assistant (OpenCode) as a pair programmer, with browser testing and automated tests used to verify behavior. All product copy, data and code are original to this project; the synthetic dataset was written for this project and contains no real resident data.
- **No fabricated accuracy claim:** the evaluation below measures the rules extractor on a synthetic dev set, not the LLM path. See [Evaluation](#evaluation).

## Evaluation

A 50-message synthetic Indonesian flood WhatsApp chat is included (`src/data/sample.ts`): 29 messages are hand-labelled, including 17 true aid requests, 12 non-reports and 4 duplicate pairs. `npm run eval` runs the deterministic rules extractor over that chat at a fixed clock (`31 Dec 2026, 13:00 WIB`) and writes `src/data/eval-results.json`, which the landing page renders live.

| Metric | Result |
|---|---|
| Report filter | Precision 100.0% · Recall 100.0% · **F1 100.0%** (17 TP, 0 FP, 0 FN) |
| Urgency classification | **94.1%** (16 of 17 reports) |
| Needs extraction (micro) | Precision 100.0% · Recall 100.0% · **F1 100.0%** (31 tags) |
| Location match | **100.0%** (16 of 16 place-labelled reports) |
| Duplicate detection (pairwise) | Precision 100.0% · Recall 100.0% · **F1 100.0%** (4 TP, 0 FP) |
| Cases after dedupe | 13 (4 duplicates merged) — 6 P1 · 5 P2 · 2 P3 |

**Read this carefully.** The rules and labels were refined together on the same 50-message dev set, so these numbers show development-set fit — not generalization to unseen chats. The LLM path changes the extractor entirely; this table makes no claim about its accuracy. Real-flood use needs a held-out set, real (consented) chats and volunteer review, which is exactly why every case remains editable.

![Evaluation section](docs/screenshots/evaluation.png)

Reproduce with:

```bash
npm run eval   # regenerates src/data/eval-results.json and prints the table
npm test       # parser, redaction, gazetteer, priority, dedupe, LLM normalization, backup, schema
```

## Run locally

Requirements: Node.js 20+ (built on Node 26), npm.

```bash
cd aidrelay
npm install
cp .env.example .env.local   # optional; leave empty to use the rules fallback
npm run dev                  # http://localhost:3000
```

`npm run dev` starts the landing page and the `/api/extract` route. Without env variables the whole flow works on the rules fallback.

### LLM configuration

`.env.local` (server-side only — never prefix these with `NEXT_PUBLIC_`):

```bash
LLM_API_BASE=https://your-provider.example/v1
LLM_API_KEY=your-key
LLM_MODEL=your-model
```

The endpoint must be OpenAI-compatible (`POST {LLM_API_BASE}/chat/completions`). The route sends `response_format: {type: "json_object"}`, batches up to 30 messages per call, and times out after 50 seconds per batch. During development the AI path was tested against a local OpenAI-compatible gateway (`FreeLLMAPI`, model `auto`), which produced 10 cases from the sample chat and the `AI extraction · LLM` badge.

### Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Local development server |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm test` | Vitest unit suite |
| `npm run eval` | Regenerate evaluation metrics and JSON |
| `npm run lint` | ESLint (Next.js config) |
| `npm run typecheck` | TypeScript, no emit |

### Deploy

The app is a standard Next.js App Router project and deploys to Vercel with no extra configuration. The live demo at https://aidrelay.vercel.app was deployed with `vercel --prod`. Add `LLM_API_BASE`, `LLM_API_KEY`, `LLM_MODEL` in the Vercel project settings to enable the LLM path; otherwise the deployment runs the rules fallback. A local gateway such as `http://127.0.0.1:31415/v1` is not reachable from Vercel — use a publicly reachable provider there.

## Known limitations and what was not built

- **Voice notes are not transcribed.** The stretch goal was cut; a transcript would need to be pasted as text.
- **Screenshots of chats are not OCR'd**, and there is no WhatsApp bot / API integration — AidRelay works on copied text or `.txt` exports.
- **No accounts, cloud sync or multi-device collaboration.** One workspace per browser; JSON backup is the handover mechanism.
- **Gazetteer coverage is Tangerang Raya only** (40 kelurahan entries with approximate centroids). Locations outside those entries are flagged for manual confirmation, and the manual pin selector is limited to that gazetteer.
- **Redaction is pattern-based** for NIK, phone numbers, house numbers and sender names; it can miss unusual formats, street names, plates and medical details. Manual masking is mandatory in the workflow, not optional polish.
- **No push notifications, routing or dispatch.** AidRelay deliberately stops at a human-confirmed priority list and WhatsApp summary.
- **The included evaluation is a rules-extractor dev-set check**, not an LLM benchmark or a field study with real posko volunteers. Usability testing with high-school friends and a held-out evaluation remain future work.
- **The LLM path depends on a configured provider.** Free/rate-limited providers can return 429/503; AidRelay then falls back to rules and says so on screen. Error handling is generic and does not retry automatically.

## Credits and sources

- **Libraries:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Leaflet 1.9 + react-leaflet 5, Dexie 4 (IndexedDB), Zod 4, lucide-react, Vitest 5, tsx.
- **Maps:** OpenStreetMap contributors (tile data) and Leaflet.
- **Fonts:** Instrument Serif and Plus Jakarta Sans via `next/font` (Google Fonts).
- **Evidence cited on the landing page:**
  - BNPB disaster count via Kompas, “BNPB Catat 2.601 Kejadian Bencana di Indonesia hingga …”, 8 Dec 2026 — [nasional.kompas.com](https://nasional.kompas.com), [bnpb.go.id](https://www.bnpb.go.id).
  - UNICEF, “171 million students had schooling disrupted by climate hazards in 2025”, 10 Sep 2026 — [unicef.org](https://www.unicef.org).
  - BMKG seasonal outlook, peak of the rainy season January 2027 — [bmkg.go.id](https://www.bmkg.go.id).
  - Pemkot Tangerang, remote schooling and school flooding in January 2026 — [tangerang.kota.go.id](https://www.tangerang.kota.go.id).
- **Data:** all chat messages, names, phone numbers, NIKs and locations in the sample dataset are synthetic and written for this project. No real resident data was used.

## Prior work

AidRelay was built from scratch for Cosmo Hacks 2026; there is no earlier codebase or reused project code. It is intentionally not another flood map or a chat wrapper: the contribution is the redaction-first triage pipeline (parse → redact → review → extract → conservative dedupe → transparent scoring → human-confirmed queue → WhatsApp export) designed around the workflow of an Indonesian neighbourhood posko. The priority rubric and dedupe thresholds are the project's own design choices, not taken from an existing product.

## License

No license has been added yet. The source is public for judging and review; add a license before redistributing or reusing the code.
