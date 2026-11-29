# Codex review of Masrof — 2026-11-29

Static review by Codex CLI (gpt-6.1-terra) of the six app files, run with the
code pasted in (the Codex file tools were unavailable: `codex-code-mode-host`
binary is missing from this machine). Full raw output: `/tmp/codex-masrof-review.txt`.

**Verdict: fix the spending calculations, scan race, CSV injection, and privacy
disclosures before submitting.** The core flow is understandable, but these
issues can produce incorrect ledger entries or mislead users about where their
data goes.

## Findings

1. **High — Spending totals mix currencies.** `src/main.js:36–43`, `src/ledger.js:39–42`
   Dashboard adds EGP/USD/SAR/AED/EUR together and labels the result EGP.
   Fix: group totals and summaries by currency.
2. **High — A pending scan can save the wrong receipt.** `src/main.js:125–146, 150–165`
   Removing/changing the photo mid-scan lets the stale result populate the form.
   Fix: scan token, ignore results when the photo changed.
3. **High — CSV export permits spreadsheet formula injection.** `src/ledger.js:45–60`
   Fields starting with `= + - @` are executed by spreadsheets.
   Fix: neutralize formula-like text fields.
4. **High — Privacy and engine claims are unreliable.** `src/ai.js:60–75, 79–86`,
   `index.html:33–34, 111–112`
   `LanguageModel.availability()` is capability, not proof of backend; the monthly
   summary sends receipt data to the cloud, contrary to "Nothing else is sent anywhere".
   Fix: label as preference/availability; disclose cloud sends.
5. **Medium — Editing items can silently change the amount paid.** `src/main.js:97–111`
   Item edits/deletes replace the total with the item sum, dropping tax/discounts/tips;
   deleting an item also resets unsaved form fields. Fix: keep the total independent.
6. **Medium — Stored data interpolated into HTML without consistent escaping.**
   `src/main.js:44–50, 58–64` Fix: escape stored values; validate stored receipts.
7. **Medium — Invalid/unreadable values become plausible ledger data.**
   `src/ai.js:26–44`, `src/main.js:117–122` Unreadable prices become 0, missing total
   becomes item sum, missing date becomes today; save ignores `min` constraints.
   Fix: validate a real date and a finite positive total before saving.
8. **Medium — Storage failures leave no recovery path.** `src/ledger.js:13–15`,
   `src/main.js:177–185` Fix: catch storage errors, keep the form, show a message.
9. **Low — Scan errors can be invisible.** `index.html:41–47`, `src/main.js:160–166`
   `scanStatus` sits inside the hidden preview wrapper. Fix: move it outside.
10. **Low — Photo object URLs accumulate.** `src/main.js:115–122`
    Fix: revoke the previous preview URL when replacing/clearing it.

## Status

All 10 fixed on 2026-11-29 (commit: codex-review-fixes): per-currency totals
(`totalsByCurrency`, grouped category totals), scan token + stale-result drop,
CSV formula neutralization, honest engine/privacy copy in app + README + Devpost
description, independent receipt total, escaped stored values, save validation,
storage-error handling, visible scan status, object-URL revocation.

Caveat from Codex: static review only — Firebase config, SDK compatibility, the
cloud model, and end-to-end behavior cannot be verified from pasted files alone;
test those with the actual deployment before the demo.
