// AshaVaani server
// - Serves the voice-first web app from /public
// - Accounts with three roles (ASHA, ANM, block officer), stored in SQLite
// - Offline-first sync of families and visits, monthly reports with approval and payment, CSV export
// - Optional AI extraction (/api/extract) if an LLM key is set; the app works fully without it

const express = require("express");
const path = require("path");
const { openDatabase, clean } = require("./db");
const CSV = require("./public/csv.js");

const PORT = process.env.PORT || 3000;
// the placeholder from .env.example counts as "no key"
const LLM_API_KEY = process.env.LLM_API_KEY === "your-key-here" ? "" : process.env.LLM_API_KEY || "";
const LLM_BASE_URL = process.env.LLM_BASE_URL || "https://api.openai.com/v1";
const LLM_MODEL = process.env.LLM_MODEL || "gpt-4o-mini";
const DB_FILE = process.env.DB_FILE || path.join(__dirname, "data", "ashavaani.db");
// Demo logins are on unless DEMO_ACCOUNTS=0, so judges can try every role
const DEMO = process.env.DEMO_ACCOUNTS !== "0";
const DEMO_PASSWORD = "demo1234";
// ANM and officer accounts need this code. With demo off and no code set, they cannot be created.
const STAFF_CODE = process.env.STAFF_CODE || (DEMO ? "demo-staff" : "");

const db = openDatabase(DB_FILE);
if (DEMO) db.seedDemo(DEMO_PASSWORD);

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
  res.set({ "Access-Control-Allow-Origin": APP_ORIGIN, "Access-Control-Allow-Headers": "Content-Type, Authorization", Vary: "Origin" });
  return req.method === "OPTIONS" ? res.sendStatus(204) : next();
});

// Limits per address each minute: sign-in attempts are held much tighter than the rest
function limit(max) {
  const hits = new Map();
  setInterval(() => hits.clear(), 60000).unref();
  return (req, res, next) => {
    const n = (hits.get(req.ip) || 0) + 1;
    hits.set(req.ip, n);
    return n > max ? res.status(429).json({ error: "too_many_requests" }) : next();
  };
}
app.use("/api", limit(300));
const signInLimit = limit(30);

const token = (req) => (req.get("authorization") || "").replace(/^Bearer /, "");
// requireUser("anm", "officer") lets only those roles through
const requireUser = (...roles) => (req, res, next) => {
  const user = token(req) && db.userForToken(token(req));
  if (!user) return res.status(401).json({ error: "sign_in" });
  if (roles.length && !roles.includes(user.role)) return res.status(403).json({ error: "not_allowed" });
  req.user = user;
  next();
};

app.use(express.json({ limit: "400kb" }));
app.use(express.static(path.join(__dirname, "public")));

// Tells the browser which optional features are switched on.
app.get("/api/config", (req, res) => {
  res.json({ llmEnabled: Boolean(LLM_API_KEY), model: LLM_API_KEY ? LLM_MODEL : null, demo: DEMO });
});

app.get("/api/health", (req, res) => res.json({ ok: true, time: new Date().toISOString() }));

const names = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === "string").slice(0, 200).map((x) => x.slice(0, 60)) : []);

// Optional: ask an LLM to turn a transcript into register fields.
// Without a key we return 501 and the browser keeps using its built-in parser.
app.post("/api/extract", requireUser(), async (req, res) => {
  if (!LLM_API_KEY) {
    return res.status(501).json({ error: "key not set", message: "LLM_API_KEY not set - using built-in parser" });
  }
  const { transcript, beneficiaries } = req.body || {};
  if (!transcript || typeof transcript !== "string" || transcript.length > 1000) {
    return res.status(400).json({ error: "transcript required" });
  }
  const system =
    "You convert an ASHA health worker's spoken visit note (Hindi, Marathi, Bhojpuri, Maithili or English, often mixed, " +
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

// ---------- Accounts ----------
const signedIn = (user) => ({ token: db.startSession(user.id), user, anmPhone: user.role === "asha" ? db.anmFor(user.area)?.phone || "" : "" });
const text = (v) => (typeof v === "string" ? v : "");

app.post("/api/signup", signInLimit, (req, res) => {
  const b = req.body || {};
  const role = ["asha", "anm", "officer"].includes(b.role) ? b.role : null;
  const phone = text(b.phone).trim(), password = text(b.password), name = clean(b.name, 60);
  const area = role === "officer" ? "BLOCK" : clean(b.area, 30).toUpperCase();
  if (!role || !/^\d{10}$/.test(phone) || password.length < 6 || password.length > 100 || name.length < 2 || area.length < 2) return res.status(400).json({ error: "bad_input" });
  if (role !== "asha" && (!STAFF_CODE || b.staffCode !== STAFF_CODE)) return res.status(403).json({ error: "bad_staff_code" });
  const user = db.createUser({ phone, name, role, area, password });
  return user ? res.status(201).json(signedIn(user)) : res.status(409).json({ error: "phone_taken" });
});
app.post("/api/login", signInLimit, (req, res) => {
  const user = db.checkLogin(text(req.body?.phone).trim(), text(req.body?.password).slice(0, 100));
  return user ? res.json(signedIn(user)) : res.status(401).json({ error: "bad_login" });
});
app.post("/api/logout", requireUser(), (req, res) => { db.endSession(token(req)); res.json({ ok: true }); });

// ---------- ASHA: offline-first sync ----------
// The phone saves locally first, then sends what changed and receives the server's copy. No audio, no location.
const list = (v) => (Array.isArray(v) ? v.slice(0, 500) : []);
app.post("/api/sync", requireUser("asha"), (req, res) => {
  const result = db.sync(req.user.id, list(req.body?.people), list(req.body?.records));
  res.json({ ...result, anmPhone: db.anmFor(req.user.area)?.phone || "" });
});

// ---------- Monthly reports ----------
const month = (v) => (typeof v === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(v) ? v : null);
const thisMonth = () => new Date().toISOString().slice(0, 7);
const idOf = (v) => (/^\d{1,9}$/.test(v) ? Number(v) : 0);

app.post("/api/reports", requireUser("asha"), (req, res) => {
  const m = month(req.body?.month);
  if (!m) return res.status(400).json({ error: "bad_input" });
  const report = db.submitReport(req.user.id, m);
  return report ? res.status(201).json({ report }) : res.status(409).json({ error: "nothing_to_submit" });
});
app.get("/api/reports", requireUser(), (req, res) => res.json({ reports: db.reportsFor(req.user) }));
app.get("/api/reports/:id", requireUser(), (req, res) => {
  const report = idOf(req.params.id) && db.reportsFor(req.user, idOf(req.params.id))[0];
  return report ? res.json({ report, rows: db.register(req.user, { reportId: report.id }) }) : res.status(404).json({ error: "not_found" });
});
app.post("/api/reports/:id/action", requireUser("anm", "officer"), (req, res) => {
  const id = idOf(req.params.id);
  if (!id) return res.status(404).json({ error: "not_found" });
  const out = db.actOnReport(req.user, id, text(req.body?.action), req.body?.remark);
  return out.error ? res.status(out.status).json({ error: out.error }) : res.json(out);
});

// ---------- Supervisors ----------
app.get("/api/overview", requireUser("anm", "officer"), (req, res) => {
  const m = month(req.query.month) || thisMonth();
  res.json({ user: req.user, month: m, ashas: db.ashasFor(req.user), reports: db.reportsFor(req.user), danger: db.dangerFor(req.user, m) });
});

// The deliverable: a register file for the month, or for one report
app.get("/api/export.csv", requireUser(), (req, res) => {
  const reportId = req.query.report ? idOf(req.query.report) : null;
  if (reportId === 0 || (req.query.month && !month(req.query.month))) return res.status(400).json({ error: "bad_input" });
  if (reportId && !db.reportsFor(req.user, reportId)[0]) return res.status(404).json({ error: "not_found" });
  const rows = db.register(req.user, { reportId, month: month(req.query.month) });
  res.type("text/csv; charset=utf-8").attachment(reportId ? `ashavaani-report-${reportId}.csv` : `ashavaani-${month(req.query.month) || "all"}.csv`);
  res.send(CSV.build(rows.map((r) => CSV.row(r.visit, r.person, r.asha))));
});

// Errors are logged here and never sent to the caller in detail
app.use((err, req, res, next) => {
  const status = err.status >= 400 && err.status < 500 ? err.status : 500;
  if (status === 500) console.error("Request failed:", err.message);
  res.status(status).json({ error: status === 500 ? "server_error" : "bad_request" });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`AshaVaani running on http://localhost:${PORT}`);
  if (DEMO) console.log(`Demo logins ON (9000000001 ASHA, 9000000002 ANM, 9000000003 officer; password ${DEMO_PASSWORD}). Set DEMO_ACCOUNTS=0 before real use.`);
  console.log(LLM_API_KEY ? `AI extraction ON (${LLM_MODEL})` : "AI key not set - built-in Hindi, Hinglish and Marathi parser in use");
});
