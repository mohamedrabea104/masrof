// All AI calls in Masrof — receipt extraction and monthly summaries — go through
// Firebase AI Logic (getHybridModel / getCloudModel in firebase.js).
import { getHybridModel, getCloudModel, detectOnDevice, CLOUD_MODEL } from "./firebase.js";

const RECEIPT_PROMPT = `You are a precise receipt parser. Look at the receipt photo and return ONLY a valid JSON object — no markdown fences, no extra text:
{"vendor": string or null, "date": "YYYY-MM-DD" or null, "currency": "EGP" or "USD" or "SAR" or "AED" or "EUR" or null, "items": [{"name": string, "qty": number, "price": number}], "subtotal": number or null, "tax": number or null, "total": number or null, "category": one of Groceries, Dining, Transport, Utilities, Shopping, Health, Other, "confidence": 0 to 1}
Rules: read prices exactly as printed; if a value is unreadable use null; keep item names in the receipt's own language (Arabic stays Arabic); "total" is the amount actually paid; pick the category that best fits the vendor.`;

function fileToGenerativePart(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      resolve({ inlineData: { data: reader.result.split(",")[1], mimeType: file.type } });
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function parseReceiptJson(text) {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) throw new Error("The AI did not return receipt data. Try a clearer photo.");
  const raw = JSON.parse(text.slice(start, end + 1));
  const num = (v) => (typeof v === "number" && isFinite(v) ? v : null);
  const items = Array.isArray(raw.items)
    ? raw.items
        .filter((it) => it && typeof it.name === "string")
        .map((it) => ({
          name: it.name.slice(0, 80),
          qty: num(it.qty) ?? 1,
          price: Math.round((num(it.price) ?? 0) * 100) / 100,
        }))
        .slice(0, 40)
    : [];
  const total = num(raw.total) ?? items.reduce((s, it) => s + it.qty * it.price, 0);
  return {
    vendor: typeof raw.vendor === "string" ? raw.vendor.slice(0, 80) : "Unknown vendor",
    date: typeof raw.date === "string" ? raw.date.slice(0, 10) : new Date().toISOString().slice(0, 10),
    currency: ["EGP", "USD", "SAR", "AED", "EUR"].includes(raw.currency) ? raw.currency : "EGP",
    items,
    subtotal: num(raw.subtotal),
    tax: num(raw.tax),
    total: Math.round(total * 100) / 100,
    category: ["Groceries", "Dining", "Transport", "Utilities", "Shopping", "Health", "Other"].includes(raw.category)
      ? raw.category
      : "Other",
    confidence: typeof raw.confidence === "number" ? Math.round(raw.confidence * 100) / 100 : null,
  };
}

/**
 * Extract a receipt. Returns { data, engine, engineLabel, ms }.
 * NOTE: `engine`/`engineLabel` describe the *preference* (Nano available?)
 * — the SDK does not report which backend actually ran a given request,
 * so the label never claims a scan definitely ran on-device.
 */
export async function extractReceipt(file) {
  const started = performance.now();
  const availability = await detectOnDevice();
  const onDevice = availability === "available";
  const model = getHybridModel({ temperature: 0.1, maxOutputTokens: 2048 });
  const imagePart = await fileToGenerativePart(file);
  const result = await model.generateContent([RECEIPT_PROMPT, imagePart]);
  const data = parseReceiptJson(result.response.text());
  return {
    data,
    engine: onDevice ? "on-device" : "cloud",
    engineLabel: onDevice
      ? "Gemini Nano · on-device preferred"
      : `${CLOUD_MODEL} · cloud`,
    ms: Math.round(performance.now() - started),
  };
}

/** Short spending summary for the current month's receipts (cloud-first model). */
export async function summarizeMonth(receipts) {
  const model = getCloudModel({ temperature: 0.5, maxOutputTokens: 1024 });
  const lines = receipts
    .map((r) => `- ${r.date} | ${r.vendor} | ${r.category} | ${r.total} ${r.currency}`)
    .join("\n");
  const prompt = `You are a friendly money coach. These are one person's receipts this month (amounts mostly in EGP):\n${lines}\n\nWrite a short summary in English, max 8 lines: total spent, top 3 categories with amounts, one pattern you notice, and one practical saving tip. Amounts are in different currencies — never add them together; report each currency separately. No markdown headings, plain lines only.`;
  const result = await model.generateContent(prompt);
  return result.response.text().trim();
}
