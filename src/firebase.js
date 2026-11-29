// Firebase setup for Masrof.
// ALL AI in this app goes through Firebase AI Logic (firebase/ai) — no other
// model API is called anywhere. See README.md for the console setup steps.
import { initializeApp } from "firebase/app";
import { getAI, getGenerativeModel, GoogleAIBackend } from "firebase/ai";
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from "firebase/app-check";
import { firebaseConfig } from "./firebase-config.js";

/** Cloud model used when on-device Gemini Nano is unavailable. No billing required.
 *  Switched 2026-11-29 from gemini-3.8-flash: the flash model was overloaded
 *  (repeated 503 "Deadline expired") on demo day, so the cloud leg uses the
 *  lighter flash-lite model instead — same Firebase AI Logic path. */
export const CLOUD_MODEL = "gemini-3.5-flash-lite";

let app = null;
let ai = null;

export function isConfigured() {
  return Boolean(firebaseConfig.apiKey) && !firebaseConfig.apiKey.includes("YOUR_");
}

export function initFirebase() {
  if (app) return app;
  if (!isConfigured()) return null;
  app = initializeApp(firebaseConfig);

  // App Check: on localhost the official debug flow prints a debug token in the
  // console — register it under Firebase console > App Check > Manage debug tokens.
  // (Debug tokens are accepted for #BuildHybridAI submissions.)
  try {
    const local = location.hostname === "localhost" || location.hostname === "127.0.0.1";
    if (local) self.FIREBASE_APPCHECK_DEBUG_TOKEN = true;
    const siteKey = firebaseConfig.recaptchaSiteKey;
    if (siteKey && !siteKey.includes("YOUR_")) {
      initializeAppCheck(app, {
        provider: new ReCaptchaEnterpriseProvider(siteKey),
        isTokenAutoRefreshEnabled: true,
      });
    }
  } catch (e) {
    console.warn("App Check init skipped:", e);
  }

  ai = getAI(app, {
    backend: new GoogleAIBackend(),
    useLimitedUseAppCheckTokens: true,
  });
  return app;
}

function ensureAI() {
  if (!ai) initFirebase();
  if (!ai) {
    throw new Error(
      "Firebase is not configured yet. Copy src/firebase-config.example.js to src/firebase-config.js and fill in your project values (see README).",
    );
  }
  return ai;
}

/**
 * Hybrid model: tries Gemini Nano on-device first, falls back to the cloud
 * model seamlessly when built-in AI is unavailable or the device is offline.
 */
export function getHybridModel(generationConfig) {
  const service = ensureAI();
  try {
    // NOTE: with a hybrid `mode`, the SDK ignores top-level `model` and
    // `generationConfig` — they must live inside inCloudParams, or the cloud
    // leg silently falls back to gemini-3.5-flash-lite.
    return getGenerativeModel(service, {
      mode: "prefer_on_device",
      inCloudParams: { model: CLOUD_MODEL, generationConfig },
    });
  } catch {
    // Older SDKs without hybrid mode: plain cloud model, same Firebase AI Logic path.
    return getGenerativeModel(service, { model: CLOUD_MODEL, generationConfig });
  }
}

/** Cloud-first model (used for long summaries): cloud when online, on-device when offline. */
export function getCloudModel(generationConfig) {
  const service = ensureAI();
  try {
    // Same hybrid-params rule as getHybridModel: model/generationConfig must
    // live inside inCloudParams, or the SDK ignores them.
    return getGenerativeModel(service, {
      mode: "prefer_in_cloud",
      inCloudParams: { model: CLOUD_MODEL, generationConfig },
    });
  } catch {
    return getGenerativeModel(service, { model: CLOUD_MODEL, generationConfig });
  }
}

/**
 * Honest engine label: checks Chrome's built-in AI (Prompt API / Gemini Nano)
 * availability so the UI can say where `prefer_on_device` will actually run.
 * Returns "available" | "downloadable" | "downloading" | "unavailable" | "unsupported".
 */
export async function detectOnDevice() {
  try {
    if (typeof self.LanguageModel !== "undefined" && self.LanguageModel?.availability) {
      return await self.LanguageModel.availability();
    }
  } catch (e) {
    console.warn("On-device check failed:", e);
  }
  return "unsupported";
}
