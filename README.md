# PensionReady

A voice-first, facilitator-assisted **pension application preparation** tool for older adults at CSC / e-Sevai / NGO help desks.

PensionReady asks a short set of scheme questions out loud (English, Hindi, Tamil), reads each answer back for confirmation, runs a small deterministic rules check against a versioned scheme profile, and produces a document checklist plus a printable preparation sheet with official source links.

It is a preparation aid only. It does **not** decide eligibility, does **not** submit applications, and does **not** access any government or bank records. Every result is one of: **possible match**, **possible mismatch**, or **needs verification** — the office decides.

## What it collects

- Answers the person speaks or types (age, BPL status, work status)
- The state/jurisdiction selected at setup
- The status the facilitator marks for each document (have / missing / not sure)

It never asks for or stores Aadhaar numbers, OTPs, bank credentials, account numbers, or document scans. Audio is handled by the browser's speech API and is not recorded or stored by this app. Sessions are in-memory only and clear automatically after 5 minutes of inactivity (or via *End and clear session*).

## Quick start

Requires Node 24+ and pnpm (corepack is fine).

```bash
corepack pnpm install
corepack pnpm dev        # http://localhost:3000
```

Production build and preview:

```bash
corepack pnpm build
corepack pnpm preview    # serves dist/ on http://localhost:3000
```

Docker (single exposed port, no secrets required):

```bash
docker compose up --build
# open http://localhost:3000
```

The image is a multi-stage build: `node:24-alpine` builds `dist/`, `nginx:1.27-alpine` serves it on port 3000 with an SPA fallback.

## Tests and verification

```bash
corepack pnpm test       # rules engine, parsers, session machine (node --test)
corepack pnpm typecheck
corepack pnpm verify     # headless Chrome walkthrough of the whole UI
```

`pnpm verify` (scripts/verify-ui.mjs) starts a headless Chrome against a running dev/preview server on port 3000, drives the full flow in English and Tamil, checks the Hindi result screen, checks the central-profile caveat for an uncovered state, prints the preparation sheet to `artifacts/preparation-sheet.pdf`, and writes screenshots to `artifacts/`. It needs Google Chrome installed; override the binary with `CHROME_PATH` and the target with `APP_URL`. `artifacts/` is gitignored.

## Languages and browsers

- UI and speech: **English**, **Hindi**, **Tamil**
- Voice input needs a browser with the Web Speech API: **Chrome or Edge on desktop/Android**. Firefox and Safari do not support speech recognition here.
- When speech is unavailable, the app automatically offers a text-input mode, so every flow works without a microphone.

## Scheme data

Scheme data lives in `src/data/schemes/*.json` and is versioned in git. Each rule and document carries an official `source_url`; each profile carries `source_page_updated`, `last_verified_at`, and `verified_by`.

| Profile | Status | Sources |
| --- | --- | --- |
| Tamil Nadu — IGNOAPS (Revenue Pension, e-Sevai) | Verified profile with documents | [Chennai district OAP eligibility](https://chennai.nic.in/oap-eligibility/) (page updated 02.10.2021), [TN e-Sevai](https://www.tnesevai.tn.gov.in/) |
| Central — IGNOAPS (all other states) | Partial: age and BPL rules only, **no document list** | [NSAP FAQ](https://nsap.dord.gov.in/circular.do?method=faq) |

The central profile deliberately does not list documents or state-specific conditions, and the app says so on screen and on the printed sheet. State rules are never reused across states; uncovered states fall back to the central profile with an explicit caveat.

Rules are intentionally simple (`min_age`, `equals`) and read only from the profile. Unknown, unconfirmed, or unparseable answers are treated as *unknown* — never as satisfied. Precedence: possible mismatch > needs verification > possible match.

## How a session runs

1. Choose language and state (preview shows the profile status and caveat).
2. Answer each question by voice or text; every answer is read back and must be confirmed.
3. See the outcome, the per-condition reasoning, and official source links; edit answers if something was misheard.
4. Walk the document checklist (have / missing / not sure).
5. Print the preparation sheet — it states it is not an official eligibility decision or application receipt, lists what to bring, and points to the official application channel.
6. End the session; nothing is kept.

Facilitator affordances: large mic control, listening indicator, repeat / slower replay, spoken commands ("repeat", "slower", "help"), sound on/off, and *End and clear session*.

## Project layout

```
src/
  components/     UI screens (setup, question, confirmation, result, checklist, sheet)
  conversation/   session state machine + spoken-answer parsers
  data/           scheme profiles (JSON) and profile lookup
  i18n/           en / hi / ta strings
  rules/          deterministic eligibility evaluation
  speech/         Web Speech recognition + speech synthesis adapters
tests/            node --test suites for parsers, rules, session machine
scripts/          verify-ui.mjs headless Chrome walkthrough, render-deck.mjs
deck/             pitch deck source (HTML) and 3-minute demo script
```

## Pitch deck

`pitch-deck.pdf` is generated from `deck/pitch-deck.html`:

```bash
node scripts/render-deck.mjs   # writes pitch-deck.pdf + per-slide PNGs in artifacts/
```

The recording shot list is in `deck/demo-script.md`.

## Scope and honesty

- Not affiliated with, endorsed by, or partnered with any government body, CSC, or e-Sevai. It is a prototype built for a hackathon.
- No claim of "guaranteed eligibility" or of being the "first/only" tool of its kind.
- Only Tamil Nadu is a verified state profile; everywhere else gets the central profile with fewer rules and no document list.
- No network calls at runtime; everything runs in the browser from bundled JSON.
