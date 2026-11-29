// Masrof UI wiring — no AI calls happen here; they live in ai.js (Firebase AI Logic only).
import { initFirebase, isConfigured, detectOnDevice, CLOUD_MODEL } from "./firebase.js";
import { extractReceipt, summarizeMonth } from "./ai.js";
import {
  loadReceipts,
  addReceipt,
  removeReceipt,
  clearReceipts,
  thisMonth,
  totalsByCategory,
  totalsByCurrency,
  toCsv,
} from "./ledger.js";

const $ = (id) => document.getElementById(id);
const money = (n, cur = "EGP") =>
  `${Number(n || 0).toLocaleString("en-US", { maximumFractionDigits: 2 })} ${cur}`;

let currentFile = null;
let currentData = null;
let currentObjectUrl = null;
let scanToken = 0; // bumped whenever the photo changes — stale scan results are ignored

function setBadge(text, cls) {
  const b = $("engineBadge");
  b.textContent = text;
  b.className = `badge ${cls}`;
}

async function refreshEngineBadge() {
  const status = await detectOnDevice();
  if (status === "available") setBadge("On-device ready · Gemini Nano", "badge-ondevice");
  else if (status === "downloadable" || status === "downloading")
    setBadge("On-device downloading · will use cloud meanwhile", "badge-cloud");
  else setBadge(`Cloud mode · ${CLOUD_MODEL}`, "badge-cloud");
}

function renderDashboard() {
  const all = loadReceipts();
  const month = thisMonth(all);
  // Totals are per currency — different currencies are never added together.
  const byCur = totalsByCurrency(month);
  $("statTotal").textContent = byCur.length ? byCur.map(([cur, amt]) => money(amt, cur)).join(" + ") : money(0);
  $("statCount").textContent = String(month.length);
  $("statAvg").textContent = byCur.length
    ? byCur.map(([cur, amt]) => money(amt / month.length, cur)).join(" + ")
    : "—";
  const cats = totalsByCategory(month);
  const max = cats.length ? cats[0][1] : 0;
  $("catBars").innerHTML = cats
    .map(
      ([name, amt, cur]) => `<div class="catbar"><span>${escapeHtml(name)} · ${escapeHtml(cur)}</span>
        <span class="track"><span class="fill" style="display:block;width:${max ? Math.round((amt / max) * 100) : 0}%"></span></span>
        <span class="amt">${money(amt, cur)}</span></div>`,
    )
    .join("");
}

function renderLedger() {
  const all = loadReceipts();
  $("ledgerEmpty").classList.toggle("hidden", all.length > 0);
  $("ledgerList").innerHTML = all
    .map(
      (r) => `<li>
        <div><strong>${escapeHtml(r.vendor)}</strong> · ${escapeHtml(r.category)}
          <div class="meta">${escapeHtml(r.date)} · ${(r.items || []).length} items · ${r.engine === "on-device" ? "📱 on-device" : "☁️ cloud"}</div>
        </div>
        <div style="display:flex;align-items:center;gap:6px">
          <span class="amt">${money(r.total, r.currency)}</span>
          <button class="del" data-id="${escapeHtml(r.id)}" title="Delete">×</button>
        </div>
      </li>`,
    )
    .join("");
  $("ledgerList").querySelectorAll(".del").forEach((btn) =>
    btn.addEventListener("click", () => {
      removeReceipt(btn.dataset.id);
      renderDashboard();
      renderLedger();
    }),
  );
}

function escapeHtml(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function fillResultForm(data) {
  $("fVendor").value = data.vendor || "";
  $("fDate").value = data.date || "";
  $("fCurrency").value = data.currency || "EGP";
  $("fCategory").value = data.category || "Other";
  $("fTotal").value = data.total == null ? "" : Number(data.total).toFixed(2);
  $("fConfidence").value = data.confidence == null ? "—" : `${Math.round(data.confidence * 100)}%`;
  renderItems(data.items || []);
}

function renderItems(items) {
  $("itemsBody").innerHTML = items
    .map(
      (it, i) => `<tr>
        <td><input data-i="${i}" data-k="name" value="${escapeHtml(it.name)}" /></td>
        <td><input data-i="${i}" data-k="qty" type="number" step="1" min="0" value="${it.qty}" /></td>
        <td><input data-i="${i}" data-k="price" type="number" step="0.01" min="0" value="${it.price}" /></td>
        <td><button class="del" data-i="${i}" title="Remove item">×</button></td>
      </tr>`,
    )
    .join("");
  $("itemsBody").querySelectorAll("input").forEach((inp) =>
    inp.addEventListener("change", () => {
      const i = Number(inp.dataset.i);
      const k = inp.dataset.k;
      currentData.items[i][k] = k === "name" ? inp.value : Number(inp.value) || 0;
      // The receipt total is the amount actually paid — editing line items
      // must not silently rewrite it (tax/discounts/tips are not in the items).
    }),
  );
  $("itemsBody").querySelectorAll(".del").forEach((btn) =>
    btn.addEventListener("click", () => {
      currentData.items.splice(Number(btn.dataset.i), 1);
      renderItems(currentData.items); // re-render items only; keep the form (incl. total) as the user left it
    }),
  );
}

function readForm() {
  return {
    ...currentData,
    vendor: $("fVendor").value.trim() || "Unknown vendor",
    date: $("fDate").value || new Date().toISOString().slice(0, 10),
    currency: $("fCurrency").value,
    category: $("fCategory").value,
    total: Number($("fTotal").value) || 0,
  };
}

function setStatus(msg, isError = false) {
  const el = $("scanStatus");
  el.textContent = msg;
  el.classList.toggle("error", isError);
}

function showPhoto(file) {
  currentFile = file;
  scanToken++; // invalidate any scan still in flight for the previous photo
  if (currentObjectUrl) URL.revokeObjectURL(currentObjectUrl);
  const url = URL.createObjectURL(file);
  currentObjectUrl = url;
  $("previewImg").src = url;
  $("previewWrap").classList.remove("hidden");
  $("resultCard").classList.add("hidden");
  setStatus("");
}

async function runExtraction() {
  if (!currentFile) return;
  if (!isConfigured()) {
    setStatus("Firebase is not configured yet — fill in src/firebase-config.js first (see README).", true);
    return;
  }
  const btn = $("extractBtn");
  btn.disabled = true;
  setStatus("Reading your receipt…");
  const myToken = scanToken;
  const file = currentFile;
  try {
    const { data, engine, engineLabel, ms } = await extractReceipt(file);
    if (myToken !== scanToken || currentFile !== file) return; // photo changed mid-scan — drop this stale result
    currentData = { ...data, engine };
    fillResultForm(data);
    $("resultCard").classList.remove("hidden");
    $("engineLine").textContent = `Extracted in ${(ms / 1000).toFixed(1)}s — ${engineLabel}. Check the details, then save.`;
    setStatus("");
    setBadge(
      engineLabel.includes("on-device") ? "Last scan: on-device · Gemini Nano" : `Last scan: cloud · ${CLOUD_MODEL}`,
      engineLabel.includes("on-device") ? "badge-ondevice" : "badge-cloud",
    );
  } catch (e) {
    console.error(e);
    setStatus(`Could not read this receipt: ${e.message}`, true);
  } finally {
    btn.disabled = false;
  }
}

// --- events ---
$("fileInput").addEventListener("change", (e) => {
  const file = e.target.files?.[0];
  if (file) showPhoto(file);
});
$("clearPhotoBtn").addEventListener("click", () => {
  currentFile = null;
  scanToken++;
  if (currentObjectUrl) {
    URL.revokeObjectURL(currentObjectUrl);
    currentObjectUrl = null;
  }
  $("fileInput").value = "";
  $("previewWrap").classList.add("hidden");
  $("resultCard").classList.add("hidden");
});
$("extractBtn").addEventListener("click", runExtraction);
$("sampleBtn").addEventListener("click", async () => {
  try {
    const res = await fetch("./sample-receipt.png");
    if (!res.ok) throw new Error("sample receipt not found");
    const blob = await res.blob();
    showPhoto(new File([blob], "sample-receipt.png", { type: "image/png" }));
  } catch (e) {
    setStatus("Sample receipt is missing — add public/sample-receipt.png.", true);
  }
});
$("addItemBtn").addEventListener("click", () => {
  if (!currentData || !Array.isArray(currentData.items)) return;
  currentData.items.push({ name: "New item", qty: 1, price: 0 });
  renderItems(currentData.items);
});
$("saveBtn").addEventListener("click", () => {
  const data = readForm();
  if (!Number.isFinite(data.total) || data.total <= 0) {
    setStatus("Please check the total before saving — it must be a number above zero.", true);
    return;
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data.date) || Number.isNaN(Date.parse(data.date))) {
    setStatus("Please check the date before saving.", true);
    return;
  }
  try {
    addReceipt(data, currentData?.engine || "cloud");
  } catch (e) {
    setStatus("Could not save this receipt — browser storage is unavailable or full. Your form is kept; try exporting a copy instead.", true);
    return;
  }
  $("resultCard").classList.add("hidden");
  $("previewWrap").classList.add("hidden");
  $("fileInput").value = "";
  currentFile = null;
  renderDashboard();
  renderLedger();
});
$("discardBtn").addEventListener("click", () => $("resultCard").classList.add("hidden"));
$("exportBtn").addEventListener("click", () => {
  const csv = toCsv(loadReceipts());
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "masrof-ledger.csv";
  a.click();
  URL.revokeObjectURL(url);
});
$("summaryBtn").addEventListener("click", async () => {
  const month = thisMonth(loadReceipts());
  if (!month.length) {
    $("summaryOut").textContent = "No receipts this month yet — scan one first.";
    return;
  }
  if (!isConfigured()) {
    $("summaryOut").textContent = "Firebase is not configured yet — fill in src/firebase-config.js first.";
    return;
  }
  const btn = $("summaryBtn");
  btn.disabled = true;
  $("summaryOut").textContent = "Thinking…";
  try {
    $("summaryOut").textContent = await summarizeMonth(month);
  } catch (e) {
    $("summaryOut").textContent = `Summary failed: ${e.message}`;
  } finally {
    btn.disabled = false;
  }
});
$("clearLedgerBtn").addEventListener("click", () => {
  if (confirm("Delete all saved receipts?")) {
    clearReceipts();
    renderDashboard();
    renderLedger();
  }
});

// --- boot ---
if (!isConfigured()) $("setupBanner").classList.remove("hidden");
else initFirebase();
refreshEngineBadge();
renderDashboard();
renderLedger();
