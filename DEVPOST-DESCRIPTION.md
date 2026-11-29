# Masrof (مصروف) — Devpost submission description (DRAFT)

Prepared 2026-11-28 for #BuildHybridAI 2026. Edit before pasting into Devpost.

## Short description

Masrof is a receipt scanner for small Egyptian shops: photograph any receipt and
the app reads the vendor, date, line items and total, files it in a monthly
ledger, and gives you an AI summary of the month's spending. No typing, no
spreadsheets — snap, check, save.

## What it does

- **Snap a receipt** (camera or upload, or try the built-in sample receipt).
  Masrof extracts vendor, date, line items and total, and shows the result for
  editing before saving.
- **Monthly ledger**: every saved receipt lands in a local ledger with totals
  and category bars, so a shop owner sees where the money went.
- **AI monthly summary**: one tap gives a plain-language summary of the
  month's spending.
- **Arabic-receipt friendly**: item names stay in the receipt's own language.
- **Works offline where it matters**: receipts are stored on-device
  (localStorage); only the receipt photo is sent to the AI for extraction
  (the monthly summary sends receipt details to the cloud).

## How Firebase AI Logic is used (hybrid inference)

Every AI call in Masrof goes through Firebase AI Logic (`firebase/ai`) — no
other model API is called anywhere.

- **Receipt extraction** uses `getGenerativeModel({ mode: "prefer_on_device",
  inCloudParams: { model: "gemini-3.5-flash-lite" } })`: Chrome runs it on
  **Gemini Nano on-device** when built-in AI is available (fast, private, works
  offline) and falls back seamlessly to **Gemini 3.5 Flash-Lite in the cloud** when
  it is not.
- The UI shows an honest engine badge: it checks
  `LanguageModel.availability()` before the call, and each saved receipt
  records which engine was preferred (on-device or cloud) — the SDK does not
  report which backend actually ran a given request, so the label is a
  preference, not a proof.
- **Monthly summaries** use the same SDK with `mode: "prefer_in_cloud"`
  (cloud when online, on-device when offline).
- **App Check** is wired with the debug provider on localhost; debug tokens
  are accepted for hackathon submissions.

## Who it is for

Small shops and households in Egypt that track spending on paper receipts and
cannot afford bookkeeping software — a phone camera is the whole input device.

## Links (fill in before submitting)

- Public repo: https://github.com/mohamedrabea104/masrof
- Live demo: https://masrof-buildhybridai.web.app (deployed 2026-11-29 07:06 Cairo)
- Demo video: public YouTube, ≤ 3 min (TO RECORD — desktop Chrome is best
  for on-device Nano; if Nano is unavailable on the recording machine the
  same flow runs in the cloud and the badge says so — the handoff is the
  point)
