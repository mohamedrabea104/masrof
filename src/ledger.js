// Ledger stored on-device (localStorage) — receipts never leave the user's browser
// except for the single AI extraction call, which is the product's point.
const KEY = "masrof.receipts.v1";

export function loadReceipts() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

export function saveReceipts(list) {
  localStorage.setItem(KEY, JSON.stringify(list));
}

export function addReceipt(data, engine) {
  const list = loadReceipts();
  const entry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    savedAt: new Date().toISOString(),
    engine: engine || "cloud",
    ...data,
  };
  list.unshift(entry);
  saveReceipts(list);
  return entry;
}

export function removeReceipt(id) {
  saveReceipts(loadReceipts().filter((r) => r.id !== id));
}

export function clearReceipts() {
  localStorage.removeItem(KEY);
}

export function thisMonth(list) {
  const prefix = new Date().toISOString().slice(0, 7);
  return list.filter((r) => typeof r.date === "string" && r.date.startsWith(prefix));
}

export function totalsByCurrency(list) {
  const out = {};
  for (const r of list) {
    const cur = r.currency || "EGP";
    out[cur] = (out[cur] || 0) + (r.total || 0);
  }
  return Object.entries(out).sort((a, b) => b[1] - a[1]);
}

// Category totals are grouped by currency — never add EGP + USD + … together.
export function totalsByCategory(list) {
  const out = {};
  for (const r of list) {
    const key = `${r.category || "Other"} · ${r.currency || "EGP"}`;
    out[key] = (out[key] || 0) + (r.total || 0);
  }
  return Object.entries(out)
    .map(([key, amt]) => {
      const [name, cur] = key.split(" · ");
      return [name, amt, cur];
    })
    .sort((a, b) => b[1] - a[1]);
}

export function toCsv(list) {
  // Neutralize spreadsheet formula injection: a leading =, +, -, @ (even
  // after whitespace/control chars) would be executed by Excel/Sheets.
  const safe = (v) => {
    let s = String(v ?? "").replace(/^[\s\u0000-\u001F]+/, "");
    if (/^[=+\-@]/.test(s)) s = "'" + s;
    return s;
  };
  const esc = (v) => (typeof v === "number" ? String(v) : `"${safe(v).replace(/"/g, '""')}"`);
  const rows = [["date", "vendor", "category", "total", "currency", "items", "engine"]];
  for (const r of list) {
    rows.push([
      r.date,
      r.vendor,
      r.category,
      r.total,
      r.currency,
      (r.items || []).map((i) => `${i.qty}x ${i.name} @ ${i.price}`).join("; "),
      r.engine,
    ]);
  }
  return rows.map((row) => row.map(esc).join(",")).join("\n");
}
