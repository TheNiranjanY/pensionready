# PensionReady — 3-minute demo script

Target: **2:45–2:55**, uploaded to YouTube as Public or Unlisted. Deliverable rule: under 3:00.

## Before recording

- Start the app: `docker compose up --build` (or `corepack pnpm dev`) and open `http://localhost:3000`.
- Use a fresh Chrome window: bookmarks bar hidden, zoom 100%, notifications off, other tabs closed. Record at 1920×1080.
- Use synthetic answers only (age 62, BPL yes, work yes). No real names, Aadhaar numbers, or documents on screen.
- Keep the app's sound **on for the first question** so the voice is audible, then click **Sound off** so your narration is clean. If the Tamil/Hindi voice is not installed on the recording machine, demo the main flow in English — the language switch still shows on screen.
- Have the terminal open in another window with the `docker compose up --build` output visible for the last 10 seconds (proves the one-command start), or skip it if time is tight.

## Shot list

| Time | On screen | Say (roughly) |
| --- | --- | --- |
| 0:00–0:12 | Title card (deck slide 1) | “Older Indians are entitled to a pension. The barrier is the paperwork — and the digital process expects a phone and a skill set they may not have. PensionReady is a voice-first preparation desk.” |
| 0:12–0:25 | App setup screen. Choose **English**, select **Tamil Nadu**. Point at the verified-profile tag and the caveat line. | “A facilitator starts a fresh session on a shared device. No account, no app on the applicant's phone. Tamil Nadu has a verified scheme profile; every other state gets an honest caveat.” |
| 0:25–0:45 | Click **Start**. Age question appears. Speak **“62”** into the mic. Read-back card appears; click **Yes**. | “The applicant speaks — not the facilitator. Answers are read back and must be confirmed before they count.” |
| 0:45–1:05 | Answer **BPL card** with **“yes”**, confirm. Answer **regular paid work** with **“no”**, confirm. Result: *possible mismatch*. | “Now a deliberate mistake: ‘not doing paid work — no’. The rules engine flags a possible mismatch and points at the exact condition.” |
| 1:05–1:20 | Click **Edit answers**, switch work status to **Yes**. Result flips to *possible match*. | “One correction, and it flips to ‘possible match’. It never says approved — it says the office still verifies every detail.” |
| 1:20–1:33 | Scroll the condition cards and official source links. | “Every condition shows the official requirement, a source link, and when the page was last checked.” |
| 1:33–1:55 | Click **Next: documents**. Mark Photo **have**, ration card **missing**, Aadhaar **have**, Voter ID **not sure**, Bank passbook **have**, BPL number **have**. | “The document checklist is personalised to the profile. Missing and unsure items are called out — this is what prevents repeat visits.” |
| 1:55–2:15 | Preparation sheet. Scroll to next steps and sources. Click **Print sheet**, show the print preview for 3 seconds, cancel. | “What the applicant takes away: a printable sheet with what they have, what is missing, where to apply, and the official sources. The sheet states it is not an official decision or receipt.” |
| 2:15–2:30 | Switch language to **Hindi** (or Tamil) briefly on a new session if time allows; otherwise show the Tamil result screenshot from `artifacts/08-result-ta.png`. Then click **End and clear session**. | “The same flow runs in Hindi and Tamil. One tap clears the session — no applicant data stays on the shared device.” |
| 2:30–2:40 | Setup screen with **Bihar** selected: the amber “does not have a verified profile” caveat. | “Uncovered states are labelled, not guessed. We never reuse another state's rules.” |
| 2:40–2:52 | Back to title card or repo page. | “PensionReady prepares, it does not submit or approve. Code, tests and scheme sources are in the repository. Thank you.” |

## After recording

- Trim to under 3:00, export 1080p, upload as **Public** or **Unlisted**.
- Paste the URL into the submission form. Keep the title: `PensionReady — voice-first pension application preparation (hackathon demo)`.
- Do not add claims in the description beyond the prototype: no partnership, no approval guarantee, no impact numbers.
