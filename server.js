// AshaVaani server
// - Serves the voice-first web app from /public
// - Optional AI extraction (/api/extract) if an LLM key is set; the app works fully without it
// - Simple sync endpoint (/api/sync) that stores records in data/records.json

const express = require("express");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const PORT = process.env.PORT || 3000;
const LLM_API_KEY = process.env.LLM_API_KEY || "";
const LLM_BASE_URL = process.env.LLM_BASE_URL || "https://api.openai.com/v1";
const LLM_MODEL = process.env.LLM_MODEL || "gpt-4o-mini";
const SYNC_KEY = process.env.SYNC_KEY || "";
const DATA_FILE = process.env.DATA_FILE || path.join(__dirname, "data", "records.json");

const app = express();
app.disable("x-powered-by");
app.use((req, res, next) => {
  res.set({
    "Content-Security-Policy": "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
  });
  if (req.path.startsWith("/api/")) res.set("Cache-Control", "no-store");
  next();
});

// The Android app's pages come from https://localhost, so it alone may call the API from another origin
const APP_ORIGIN = "https://localhost";
app.use("/api", (req, res, next) => {
  if (req.get("origin") !== APP_ORIGIN) return next();
  res.set({ "Access-Control-Allow-Origin": APP_ORIGIN, "Access-Control-Allow-Headers": "Content-Type, X-Sync-Key", Vary: "Origin" });
  return req.method === "OPTIONS" ? res.sendStatus(204) : next();
});

// At most 60 API calls a minute from one address
const hits = new Map();
setInterval(() => hits.clear(), 60000).unref();
app.use("/api", (req, res, next) => {
  const n = (hits.get(req.ip) || 0) + 1;
  hits.set(req.ip, n);
  return n > 60 ? res.status(429).json({ error: "too_many_requests" }) : next();
});

// With SYNC_KEY set, data and AI endpoints need the same code in the X-Sync-Key header
const digest = (v) => crypto.createHash("sha256").update(v).digest();
function keyMatches(req) {
  let given = "";
  try { given = decodeURIComponent(req.get("x-sync-key") || ""); } catch { return false; }
  return crypto.timingSafeEqual(digest(given), digest(SYNC_KEY));
}
const requireKey = (req, res, next) => (!SYNC_KEY || keyMatches(req) ? next() : res.status(401).json({ error: "bad_key" }));

app.use(express.json({ limit: "200kb" }));
app.use(express.static(path.join(__dirname, "public")));

// Tells the browser which optional features are switched on.
app.get("/api/config", (req, res) => {
  res.json({ llmEnabled: Boolean(LLM_API_KEY), model: LLM_API_KEY ? LLM_MODEL : null });
});

app.get("/api/health", (req, res) => res.json({ ok: true, time: new Date().toISOString() }));

const names = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === "string").slice(0, 200).map((x) => x.slice(0, 60)) : []);

// Optional: ask an LLM to turn a transcript into register fields.
// Without a key we return 501 and the browser keeps using its built-in parser.
app.post("/api/extract", requireKey, async (req, res) => {
  if (!LLM_API_KEY) {
    return res.status(501).json({ error: "key not set", message: "LLM_API_KEY not set - using built-in parser" });
  }
  const { transcript, beneficiaries } = req.body || {};
  if (!transcript || typeof transcript !== "string" || transcript.length > 1000) {
    return res.status(400).json({ error: "transcript required" });
  }
  const system =
    "You convert an ASHA health worker's spoken visit note (Hindi, Bhojpuri, Maithili or English, often mixed, " +
    "Devanagari or Roman script) into JSON. Return ONLY JSON with keys: beneficiary_name (choose from the list or null), " +
    "visit_type (ANC|newborn|vaccination|TB|null), pregnancy_month (1-9 or null), bp_systolic, bp_diastolic (numbers or null), " +
    "medicines (array of: IFA, calcium, TB_dose, ORS, vaccine), danger_signs (array of short English strings), " +
    "next_visit_date (YYYY-MM-DD or null). Never guess values that were not said. Today is " +
    new Date().toISOString().slice(0, 10) + ".";
  try {
    const r = await fetch(`${LLM_BASE_URL}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${LLM_API_KEY}` },
      signal: AbortSignal.timeout(8000),
      body: JSON.stringify({
        model: LLM_MODEL,
        temperature: 0,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: system },
          { role: "user", content: `Beneficiaries: ${JSON.stringify(names(beneficiaries))}\nNote: ${transcript}` },
        ],
      }),
    });
    if (!r.ok) return res.status(502).json({ error: "llm_failed", status: r.status });
    const data = await r.json();
    const fields = JSON.parse(data.choices[0].message.content);
    res.json({ fields });
  } catch (err) {
    console.error("AI extraction failed:", err.name);
    res.status(502).json({ error: "llm_failed" });
  }
});

// Offline-first sync: the browser always saves locally first, then sends records here when online.
// A missing file means no records yet. A damaged file is an error: never overwrite it.
function readStore() {
  let text;
  try {
    text = fs.readFileSync(DATA_FILE, "utf8");
  } catch (err) {
    if (err.code === "ENOENT") return { records: [] };
    throw err;
  }
  const store = JSON.parse(text);
  if (!Array.isArray(store.records)) throw new Error("records file has no records list");
  return store;
}
// Copies only known fields with expected types. Returns null for anything else.
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const oneOf = (v, list) => (list.includes(v) ? v : null);
const num = (v) => (Number.isFinite(v) ? v : null);
const date = (v) => (typeof v === "string" && ISO_DATE.test(v) && !isNaN(Date.parse(v)) && new Date(v).toISOString().startsWith(v) ? v : null);
const words = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === "string" && /^[\w /]{1,40}$/.test(x)).slice(0, 10) : []);
const answers = (v) => Object.fromEntries(Object.entries(v && typeof v === "object" ? v : {})
  .filter(([k, a]) => /^[a-z_]{1,30}$/.test(k) && (a === "yes" || a === "no")).slice(0, 60));
const shortId = (v, max) => (typeof v === "string" && v.length <= max && /^[a-z0-9]+$/i.test(v) ? v : null);
function cleanRecord(r) {
  if (!r || typeof r !== "object") return null;
  const id = shortId(r.id, 40), beneficiaryId = shortId(r.beneficiaryId, 20);
  const visit_type = oneOf(r.visit_type, ["ANC", "newborn", "vaccination", "TB"]);
  const status = oneOf(r.status, ["pending", "claimed", "paid"]);
  const amount = num(r.amount);
  if (!id || !beneficiaryId || !visit_type || !status || !date(r.date) || amount === null || amount < 0 || amount > 100000) return null;
  const f = r.fields && typeof r.fields === "object" ? r.fields : {};
  return {
    id, beneficiaryId, visit_type, status, amount, date: r.date,
    deleted: r.deleted === true, updatedAt: num(r.updatedAt) || 0, consentDate: date(r.consentDate),
    confirmedAt: typeof r.confirmedAt === "string" ? r.confirmedAt.slice(0, 30) : null,
    // a deleted visit keeps no health details
    fields: r.deleted === true ? {} : {
      pregnancy_month: num(f.pregnancy_month), bp_systolic: num(f.bp_systolic), bp_diastolic: num(f.bp_diastolic),
      medicines: words(f.medicines), danger: words(f.danger), next_visit_date: date(f.next_visit_date),
      answers: answers(f.answers), hbnc_day: num(f.hbnc_day), hb: num(f.hb), weight: num(f.weight), temperature: num(f.temperature),
    },
  };
}

app.post("/api/sync", requireKey, (req, res) => {
  const incoming = Array.isArray(req.body?.records) ? req.body.records.slice(0, 500) : [];
  const store = readStore();
  const byId = new Map(store.records.map((r) => [r.id, r]));
  let added = 0, updated = 0, rejected = 0;
  const rejectedIds = [];
  for (const raw of incoming) {
    const rec = cleanRecord(raw);
    if (!rec) { rejected++; if (typeof raw?.id === "string") rejectedIds.push(raw.id); continue; }
    const old = byId.get(rec.id);
    if (old && (old.updatedAt || 0) >= rec.updatedAt) continue;
    if (old) updated++; else added++;
    // Only structured fields are stored. No audio, no location.
    byId.set(rec.id, { ...rec, syncedAt: new Date().toISOString() });
  }
  store.records = [...byId.values()];
  try {
    fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
    fs.writeFileSync(DATA_FILE + ".tmp", JSON.stringify(store, null, 2));
    fs.renameSync(DATA_FILE + ".tmp", DATA_FILE);
  } catch (err) {
    return res.status(500).json({ error: "write_failed" });
  }
  res.json({ added, updated, rejected, rejectedIds, total: store.records.length });
});

// ANM dashboard. Reading health records always needs a key, so it is off until SYNC_KEY is set.
app.get("/api/records", (req, res) => {
  if (!SYNC_KEY) return res.status(501).json({ error: "dashboard_off", message: "Set SYNC_KEY to use the dashboard" });
  if (!keyMatches(req)) return res.status(401).json({ error: "bad_key" });
  res.json({ records: readStore().records.filter((r) => !r.deleted) });
});

// Errors are logged here and never sent to the caller in detail
app.use((err, req, res, next) => {
  const status = err.status >= 400 && err.status < 500 ? err.status : 500;
  if (status === 500) console.error("Request failed:", err.message);
  res.status(status).json({ error: status === 500 ? "server_error" : "bad_request" });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`AshaVaani running on http://localhost:${PORT}`);
  if (!SYNC_KEY) console.log("WARNING: SYNC_KEY not set - /api/sync accepts anyone. Set it before putting this online.");
  console.log(LLM_API_KEY ? `AI extraction ON (${LLM_MODEL})` : "AI key not set - built-in Hindi/Hinglish parser in use");
});
