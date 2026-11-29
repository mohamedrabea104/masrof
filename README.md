# Masrof (مصروف) — Snap a receipt, get your books done

Built for **#BuildHybridAI 2026** (Firebase AI Logic hybrid inference hackathon).

Masrof is a web app for small shops and households: photograph any receipt and the
app reads the vendor, date, line items and total, files it in a monthly ledger, and
gives you an AI summary of the month's spending. It is Arabic-receipt friendly —
item names stay in the receipt's own language.

## The hybrid story

Every AI call in this app goes through **Firebase AI Logic** (`firebase/ai`) — no
other model API is called anywhere.

- **Receipt extraction** uses `getGenerativeModel({ mode: "prefer_on_device",
  inCloudParams: { model: "gemini-3.5-flash-lite" } })`: Chrome runs it on
  **Gemini Nano on-device** when built-in AI is available (fast, private, works
  offline) and falls back seamlessly to **Gemini 3.5 Flash-Lite in the cloud** when
  it is not. (Note: with a hybrid `mode`, the SDK ignores a top-level `model` —
  it must live inside `inCloudParams`, or the cloud leg silently falls back to
  `gemini-3.5-flash-lite`.)
- The UI shows an honest engine badge: it checks `LanguageModel.availability()`
  before the call, and each saved receipt records which engine was preferred
  (on-device or cloud) — the SDK does not report which backend actually ran a
  given request, so the label is a preference, not a proof.
- **Monthly summaries** use the same SDK with `mode: "prefer_in_cloud"` (cloud
  when online, on-device when offline).
- **App Check** is wired with the debug provider on localhost; debug tokens are
  accepted for hackathon submissions.

Receipts are stored on-device in `localStorage`. Only the receipt photo is sent to
the AI for extraction; the monthly summary also sends receipt dates, vendors,
categories and totals to the cloud.

## Quickstart

### 1. Create a Firebase project (5 minutes, free)

1. Go to the [Firebase console](https://console.firebase.google.com) and create a project.
2. **AI Services → AI Logic → Get started**, choose the **Gemini Developer API**
   provider (no billing required).
3. **Build → Web app** ( `</>` ): register the app, copy the `firebaseConfig` values.
4. **App Check**: enable it for the web app. For local development, run the app once,
   copy the debug token printed in the browser console, and register it under
   **App Check → Apps → Manage debug tokens**.

### 2. Configure and run

```bash
cp src/firebase-config.example.js src/firebase-config.js
# paste your firebaseConfig values into src/firebase-config.js
npm install
npm run dev        # http://localhost:5173
npm run build      # production build into dist/
```

### 3. Deploy the demo (optional, preferred for the submission)

```bash
npm install -g firebase-tools
firebase login
firebase init hosting   # point it at dist/
npm run build && firebase deploy
```

## Demo video script (≤ 3 min)

1. Open Masrof in Chrome — the badge shows "On-device ready · Gemini Nano".
2. Photograph a real receipt (or use the built-in sample receipt).
3. Extraction runs — the result screen says where it ran and how long it took.
4. Save it; the dashboard totals and category bars update.
5. Tap "AI summary of this month" for the spending summary.
6. (If Nano is unavailable on the recording machine, the same flow runs in the
   cloud and the badge says so — the handoff is the point.)

## Submission checklist

- [ ] Public repo (GitHub/GitLab) with MIT license — this repo.
- [ ] `firebase/ai` imported and called at runtime — see `src/firebase.js`, `src/ai.js`.
- [ ] Demo video (≤ 3 min, public YouTube, English or English subtitles).
- [ ] Text description on Devpost: features, value, how Firebase AI Logic is used.
- [ ] Working demo link (Firebase Hosting URL from step 3).

## License

MIT — see `LICENSE`.
