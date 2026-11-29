# Masrof demo video — shot list + voiceover (≤ 3 min)

Prepared 2026-11-29 for #BuildHybridAI 2026. Deadline: Tue 1 Dec 2026 00:00 Cairo.
Record on desktop Chrome at https://masrof-buildhybridai.web.app — that is where
on-device Gemini Nano can run. Upload to YouTube (public or unlisted) and paste
the link into the Devpost submission.

## Before you press record

- **Record only after a successful extraction test.** The 15:00 retest today
  decides this: if it passes, record right away while the cloud model is
  responding. If it fails again, do not record a fake success — decide with
  Muse first (the standing plan is no further auto-retest after 15:00).
- **Budget takes carefully.** Free quota is 20 cloud requests/day, shared
  with testing. Plan for 2 takes max. Use the built-in sample receipt, not a
  new photo each take.
- **Clear the ledger first** (Clear ledger button), so the video starts empty
  and the first save is visible.
- Close other tabs, hide bookmarks bar, zoom the page to 100–110%, and keep
  the mouse still except when clicking. Record screen + voice, no face needed.
- Voiceover is in English — the judges are international. The receipt on
  screen stays Arabic; that is the point (Arabic-receipt friendly).

## Shots (total ≈ 2:45)

### 1. The problem — 0:00–0:20
- On screen: the live app, empty ledger ("No receipts yet").
- Say: "Small shops in Egypt track spending on paper receipts. Masrof turns
  a photo of a receipt into a monthly ledger — no typing, no spreadsheets."

### 2. The hybrid engine — 0:20–0:45
- On screen: point at the engine badge at the top ("On-device ready · Gemini
  Nano" or "Cloud mode · gemini-3.5-flash-lite").
- Say: "Every AI call goes through Firebase AI Logic. If this browser has
  Gemini Nano, the scan runs on-device — private, free, and offline. If not,
  it falls back to Gemini 3.5 Flash-Lite in the cloud. The badge always shows
  which engine is about to run — nothing is hidden."

### 3. Scan a receipt — 0:45–1:30
- On screen: click **"Try the sample receipt"**, then **"✨ Extract with AI"**.
  Wait for the result. Point at vendor, date, line items and total as they
  appear. Fix one item price by hand to show editing is possible.
- Say: "Snap or upload a receipt. The AI reads the vendor, the date, every
  line item and the total. You check it and correct it before anything is
  saved — the app never files a guess silently."

### 4. Save to the ledger — 1:30–2:00
- On screen: click **"💾 Save to ledger"**. Scroll to the ledger: the receipt
  appears with its total, item count, and its engine label (on-device or
  cloud). Point at the category bars / totals.
- Say: "One tap and it is in the monthly ledger, stored on the device, with
  totals by category — so a shop owner sees where the money went."

### 5. AI summary + export — 2:00–2:30
- On screen: click **"✨ AI summary of this month"**, read one line of the
  summary aloud. Then click **"⬇ Export CSV"** and show the downloaded file.
- Say: "One more tap gives a plain-language summary of the month, and the
  whole ledger exports to CSV for the accountant."

### 6. Close — 2:30–2:45
- On screen: back to the full app, ledger visible.
- Say: "Masrof — snap, check, save. Built with Firebase AI Logic, hybrid
  on-device and cloud, for the shops that run on paper."

## If something goes wrong on camera

- Extraction spins or errors: stop, wait 30 seconds, try once more. If it
  fails twice, stop recording — do not narrate over an error as if it worked.
  Tell Muse what the error said; the video is redone only after a clean test.
- Badge says "Cloud mode": that is fine — say the cloud line out loud
  ("running in the cloud today") instead of claiming on-device. The handoff
  itself is the demo.
- Never show a real receipt with a real person's name, phone number, or card
  digits. The sample receipt exists for this reason — use it.

## Submission checklist (after upload)

- [ ] Video ≤ 3 min, public/unlisted on YouTube
- [ ] Devpost description pasted from DEVPOST-DESCRIPTION.md (edit the
      "Demo video" line to the real link)
- [ ] Repo link: https://github.com/mohamedrabea104/masrof
- [ ] Live demo link: https://masrof-buildhybridai.web.app
- [ ] Submit before Tue 1 Dec 2026 00:00 Cairo
