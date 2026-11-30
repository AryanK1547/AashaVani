// Database: accounts, families, visits and monthly reports in one SQLite file (built into Node, nothing to install).
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const { DatabaseSync } = require("node:sqlite");
const { RATES, BENEFICIARIES, seedHistory } = require("./public/data.js");

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY, phone TEXT NOT NULL UNIQUE, name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('asha','anm','officer')), area TEXT NOT NULL,
  salt BLOB NOT NULL, hash BLOB NOT NULL, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS people (
  asha_id INTEGER NOT NULL REFERENCES users(id), id TEXT NOT NULL, updated_at INTEGER NOT NULL, data TEXT NOT NULL,
  PRIMARY KEY (asha_id, id));
CREATE TABLE IF NOT EXISTS reports (
  id INTEGER PRIMARY KEY, asha_id INTEGER NOT NULL REFERENCES users(id), month TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('submitted','returned','approved','paid')),
  visits INTEGER NOT NULL, total INTEGER NOT NULL, remark TEXT NOT NULL DEFAULT '',
  submitted_at TEXT NOT NULL, reviewed_by TEXT, reviewed_at TEXT, paid_by TEXT, paid_at TEXT);
CREATE TABLE IF NOT EXISTS visits (
  asha_id INTEGER NOT NULL REFERENCES users(id), id TEXT NOT NULL, person_id TEXT NOT NULL, visit_type TEXT NOT NULL,
  date TEXT NOT NULL, amount INTEGER NOT NULL, status TEXT NOT NULL CHECK (status IN ('pending','claimed','paid')),
  deleted INTEGER NOT NULL DEFAULT 0, updated_at INTEGER NOT NULL, report_id INTEGER REFERENCES reports(id), data TEXT NOT NULL,
  PRIMARY KEY (asha_id, id));
CREATE INDEX IF NOT EXISTS visits_by_month ON visits (asha_id, date);
`;

const TYPES = Object.keys(RATES);
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const date = (v) => (typeof v === "string" && ISO_DATE.test(v) && !isNaN(Date.parse(v)) && new Date(v).toISOString().startsWith(v) ? v : null);
const num = (v) => (Number.isFinite(v) ? v : null);
const shortId = (v, max) => (typeof v === "string" && v.length <= max && /^[a-z0-9]+$/i.test(v) ? v : null);
// free text is shown on other people's screens, so markup characters are dropped
const clean = (v, max) => (typeof v === "string" ? v.replace(/[<>&"'`\\\u0000-\u001f]/g, "").trim().slice(0, max) : "");
const words = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === "string" && /^[\w /]{1,40}$/.test(x)).slice(0, 10) : []);
const answers = (v) => Object.fromEntries(Object.entries(v && typeof v === "object" ? v : {})
  .filter(([k, a]) => /^[a-z_]{1,30}$/.test(k) && (a === "yes" || a === "no")).slice(0, 60));

// Copies only known fields with expected types. Returns null for anything else.
function cleanPerson(p) {
  if (!p || typeof p !== "object") return null;
  const id = shortId(p.id, 20), name = clean(p.name, 60);
  if (!id || name.length < 2 || !TYPES.includes(p.type)) return null;
  const month = num(p.pregnancyMonth);
  return {
    id, name, type: p.type, village: clean(p.village, 60), pregnancyMonth: month >= 1 && month <= 9 ? month : null,
    birthDate: date(p.birthDate), due: date(p.due), note: clean(p.note, 60), roman: clean(p.roman, 60),
    aliases: (Array.isArray(p.aliases) ? p.aliases : []).map((a) => clean(a, 60).toLowerCase()).filter(Boolean).slice(0, 8),
    updatedAt: num(p.updatedAt) || 0,
  };
}
function cleanVisit(r) {
  if (!r || typeof r !== "object") return null;
  const id = shortId(r.id, 40), beneficiaryId = shortId(r.beneficiaryId, 20);
  if (!id || !beneficiaryId || !TYPES.includes(r.visit_type) || !["pending", "claimed", "paid"].includes(r.status) || !date(r.date)) return null;
  const f = r.fields && typeof r.fields === "object" ? r.fields : {};
  return {
    id, beneficiaryId, visit_type: r.visit_type, date: r.date,
    amount: RATES[r.visit_type].amount, // the rate is decided here, never by the phone
    status: r.status === "pending" ? "pending" : "claimed", // only the block officer can mark money as paid
    deleted: r.deleted === true, updatedAt: num(r.updatedAt) || 0, consentDate: date(r.consentDate),
    confirmedAt: typeof r.confirmedAt === "string" ? clean(r.confirmedAt, 30) : null,
    // a deleted visit keeps no health details
    fields: r.deleted === true ? {} : {
      pregnancy_month: num(f.pregnancy_month), bp_systolic: num(f.bp_systolic), bp_diastolic: num(f.bp_diastolic),
      medicines: words(f.medicines), danger: words(f.danger), next_visit_date: date(f.next_visit_date),
      answers: answers(f.answers), hbnc_day: num(f.hbnc_day), hb: num(f.hb), weight: num(f.weight), temperature: num(f.temperature),
    },
  };
}

function openDatabase(file) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec("PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 3000;");
  db.exec(SCHEMA);
  const q = (sql) => db.prepare(sql);
  const inTransaction = (work) => {
    db.exec("BEGIN IMMEDIATE");
    try { const out = work(); db.exec("COMMIT"); return out; } catch (err) { db.exec("ROLLBACK"); throw err; }
  };

  // ---------- Accounts ----------
  const scrypt = (password, salt) => crypto.scryptSync(password, salt, 32);
  const digest = (v) => crypto.createHash("sha256").update(v).digest("hex");
  const publicUser = (u) => u && { id: Number(u.id), phone: u.phone, name: u.name, role: u.role, area: u.area };
  function createUser({ phone, name, role, area, password }) {
    if (q("SELECT 1 FROM users WHERE phone = ?").get(phone)) return null;
    const salt = crypto.randomBytes(16);
    const { lastInsertRowid } = q("INSERT INTO users (phone, name, role, area, salt, hash, created_at) VALUES (?,?,?,?,?,?,?)")
      .run(phone, name, role, area, salt, scrypt(password, salt), new Date().toISOString());
    return publicUser(q("SELECT * FROM users WHERE id = ?").get(lastInsertRowid));
  }
  function checkLogin(phone, password) {
    const u = q("SELECT * FROM users WHERE phone = ?").get(phone);
    // the same work is done for an unknown number, so timing does not reveal which numbers exist
    const hash = scrypt(password, u ? u.salt : Buffer.alloc(16));
    return u && crypto.timingSafeEqual(hash, Buffer.from(u.hash)) ? publicUser(u) : null;
  }
  function startSession(userId) {
    const token = crypto.randomBytes(32).toString("base64url");
    q("DELETE FROM sessions WHERE expires_at < ?").run(Date.now());
    q("INSERT INTO sessions VALUES (?,?,?)").run(digest(token), userId, Date.now() + 30 * 86400000);
    return token;
  }
  const userForToken = (token) => publicUser(q("SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?").get(digest(token), Date.now()));
  const endSession = (token) => q("DELETE FROM sessions WHERE token_hash = ?").run(digest(token));
  const anmFor = (area) => publicUser(q("SELECT * FROM users WHERE role = 'anm' AND area = ? ORDER BY id LIMIT 1").get(area));

  // ---------- Families and visits ----------
  const asPerson = (row) => JSON.parse(row.data);
  const asVisit = (row) => ({
    ...JSON.parse(row.data), id: row.id, beneficiaryId: row.person_id, visit_type: row.visit_type, date: row.date, amount: Number(row.amount),
    status: row.status, deleted: Boolean(row.deleted), updatedAt: Number(row.updated_at), reportId: row.report_id == null ? null : Number(row.report_id),
  });
  const peopleOf = (ashaId) => q("SELECT data FROM people WHERE asha_id = ? ORDER BY rowid").all(ashaId).map(asPerson);
  const visitsOf = (ashaId) => q("SELECT * FROM visits WHERE asha_id = ? ORDER BY date, updated_at").all(ashaId).map(asVisit);

  function savePerson(ashaId, p) {
    q(`INSERT INTO people VALUES (?,?,?,?) ON CONFLICT (asha_id, id) DO UPDATE SET updated_at = excluded.updated_at, data = excluded.data
       WHERE excluded.updated_at > people.updated_at`).run(ashaId, p.id, p.updatedAt, JSON.stringify(p));
  }
  function saveVisit(ashaId, v) {
    const data = JSON.stringify({ consentDate: v.consentDate, confirmedAt: v.confirmedAt, fields: v.fields });
    // a visit that is inside a report belongs to the supervisors and is not changed by the phone
    q(`INSERT INTO visits (asha_id, id, person_id, visit_type, date, amount, status, deleted, updated_at, data) VALUES (?,?,?,?,?,?,?,?,?,?)
       ON CONFLICT (asha_id, id) DO UPDATE SET person_id = excluded.person_id, visit_type = excluded.visit_type, date = excluded.date, amount = excluded.amount,
       status = excluded.status, deleted = excluded.deleted, updated_at = excluded.updated_at, data = excluded.data
       WHERE visits.report_id IS NULL AND excluded.updated_at > visits.updated_at`)
      .run(ashaId, v.id, v.beneficiaryId, v.visit_type, v.date, v.amount, v.status, v.deleted ? 1 : 0, v.updatedAt, data);
  }
  function sync(ashaId, people = [], visits = []) {
    return inTransaction(() => {
      const rejectedIds = [];
      for (const raw of people) { const p = cleanPerson(raw); if (p) savePerson(ashaId, p); else if (typeof raw?.id === "string") rejectedIds.push(raw.id); }
      for (const raw of visits) {
        const v = cleanVisit(raw);
        if (v && q("SELECT 1 FROM people WHERE asha_id = ? AND id = ?").get(ashaId, v.beneficiaryId)) saveVisit(ashaId, v);
        else if (typeof raw?.id === "string") rejectedIds.push(raw.id);
      }
      return { rejectedIds, people: peopleOf(ashaId), records: visitsOf(ashaId), reports: reportsFor({ id: ashaId, role: "asha" }) };
    });
  }

  // ---------- Monthly reports ----------
  // ASHA sees her own, an ANM sees her area, the block officer sees all
  function scope(user) {
    if (user.role === "asha") return ["u.id = ?", [user.id]];
    if (user.role === "anm") return ["u.area = ?", [user.area]];
    return ["1 = 1", []];
  }
  const asReport = (r) => ({
    id: Number(r.id), month: r.month, status: r.status, visits: Number(r.visits), total: Number(r.total), remark: r.remark,
    submittedAt: r.submitted_at, reviewedBy: r.reviewed_by, reviewedAt: r.reviewed_at, paidBy: r.paid_by, paidAt: r.paid_at,
    asha: { name: r.asha_name, phone: r.asha_phone, area: r.asha_area },
  });
  function reportsFor(user, id) {
    const [where, args] = scope(user);
    return q(`SELECT r.*, u.name AS asha_name, u.phone AS asha_phone, u.area AS asha_area FROM reports r JOIN users u ON u.id = r.asha_id
              WHERE ${where}${id ? " AND r.id = ?" : ""} ORDER BY r.id DESC`).all(...args, ...(id ? [id] : [])).map(asReport);
  }
  function submitReport(ashaId, month) {
    return inTransaction(() => {
      const open = "asha_id = ? AND substr(date, 1, 7) = ? AND report_id IS NULL AND deleted = 0 AND status != 'paid'";
      const sum = q(`SELECT COUNT(*) AS n, COALESCE(SUM(amount), 0) AS total FROM visits WHERE ${open}`).get(ashaId, month);
      if (!Number(sum.n)) return null;
      const { lastInsertRowid } = q("INSERT INTO reports (asha_id, month, status, visits, total, submitted_at) VALUES (?,?,'submitted',?,?,?)")
        .run(ashaId, month, sum.n, sum.total, new Date().toISOString());
      q(`UPDATE visits SET report_id = ?, status = 'claimed', updated_at = MAX(updated_at + 1, ?) WHERE ${open}`).run(lastInsertRowid, Date.now(), ashaId, month);
      return reportsFor({ id: ashaId, role: "asha" }, Number(lastInsertRowid))[0];
    });
  }
  // Who may do what, and from which state
  const ACTIONS = {
    approve: { role: "anm", from: "submitted", to: "approved" },
    return: { role: "anm", from: "submitted", to: "returned" },
    pay: { role: "officer", from: "approved", to: "paid" },
  };
  function actOnReport(user, id, action, remark) {
    const rule = Object.hasOwn(ACTIONS, action) ? ACTIONS[action] : null;
    if (!rule) return { error: "bad_request", status: 400 };
    if (user.role !== rule.role) return { error: "not_allowed", status: 403 };
    return inTransaction(() => {
      const report = reportsFor(user, id)[0];
      if (!report) return { error: "not_found", status: 404 };
      if (report.status !== rule.from) return { error: "wrong_state", status: 409 };
      const now = new Date().toISOString();
      if (action === "pay") q("UPDATE reports SET status = 'paid', paid_by = ?, paid_at = ? WHERE id = ?").run(user.name, now, id);
      else q("UPDATE reports SET status = ?, remark = ?, reviewed_by = ?, reviewed_at = ? WHERE id = ?").run(rule.to, clean(remark, 200), user.name, now, id);
      if (action === "pay") q("UPDATE visits SET status = 'paid', updated_at = MAX(updated_at + 1, ?) WHERE report_id = ?").run(Date.now(), id);
      // returned visits go back to the ASHA so she can correct and send them again
      if (action === "return") q("UPDATE visits SET report_id = NULL, status = 'pending', updated_at = MAX(updated_at + 1, ?) WHERE report_id = ?").run(Date.now(), id);
      return { report: reportsFor(user, id)[0] };
    });
  }
  // Visits with the family and ASHA they belong to, limited to what this user may see
  function register(user, { month, reportId } = {}) {
    const [where, args] = scope(user);
    const filters = [where, "v.deleted = 0"], values = [...args];
    if (month) { filters.push("substr(v.date, 1, 7) = ?"); values.push(month); }
    if (reportId) { filters.push("v.report_id = ?"); values.push(reportId); }
    // supervisors see only what has been submitted to them
    if (user.role !== "asha") filters.push("v.report_id IS NOT NULL");
    return q(`SELECT v.*, u.name AS asha_name, u.phone AS asha_phone, u.area AS asha_area, p.data AS person
              FROM visits v JOIN users u ON u.id = v.asha_id LEFT JOIN people p ON p.asha_id = v.asha_id AND p.id = v.person_id
              WHERE ${filters.join(" AND ")} ORDER BY v.date, u.name`).all(...values)
      .map((r) => ({ visit: asVisit(r), person: r.person ? JSON.parse(r.person) : {}, asha: { name: r.asha_name, phone: r.asha_phone, area: r.asha_area } }));
  }
  // Danger signs are shown to supervisors as soon as they sync, without waiting for the monthly report
  function dangerFor(user, month) {
    const [where, args] = scope(user);
    return q(`SELECT v.*, u.name AS asha_name, u.phone AS asha_phone, p.data AS person
              FROM visits v JOIN users u ON u.id = v.asha_id LEFT JOIN people p ON p.asha_id = v.asha_id AND p.id = v.person_id
              WHERE ${where} AND v.deleted = 0 AND substr(v.date, 1, 7) = ? ORDER BY v.date DESC`).all(...args, month)
      .map((r) => ({ visit: asVisit(r), person: r.person ? JSON.parse(r.person) : {}, asha: { name: r.asha_name, phone: r.asha_phone } }))
      .filter((x) => x.visit.fields?.danger?.length);
  }
  const ashasFor = (user) => {
    const [where, args] = scope(user);
    return q(`SELECT u.* FROM users u WHERE u.role = 'asha' AND ${where} ORDER BY u.name`).all(...args).map(publicUser);
  };

  // ---------- Demo accounts, so every role can be tried without setting anything up ----------
  function seedDemo(password) {
    if (q("SELECT 1 FROM users WHERE phone = '9000000001'").get()) return;
    const area = "DEMO-1", today = new Date();
    const asha = createUser({ phone: "9000000001", name: "सुनीता जी", role: "asha", area, password });
    createUser({ phone: "9000000002", name: "अनीता सिस्टर", role: "anm", area, password });
    createUser({ phone: "9000000003", name: "ब्लॉक अधिकारी", role: "officer", area: "BLOCK", password });
    const day = (offset) => { const d = new Date(today); d.setDate(d.getDate() + offset); return d.toISOString().slice(0, 10); };
    for (const b of BENEFICIARIES) {
      savePerson(asha.id, cleanPerson({ ...b, village: "डेमो गाँव", due: day(b.dueOffset), birthDate: b.bornDaysAgo == null ? null : day(-b.bornDaysAgo), updatedAt: 1 }));
    }
    const history = seedHistory(today);
    for (const r of history) saveVisit(asha.id, { ...r, status: "pending", deleted: false, updatedAt: 1, consentDate: r.date, confirmedAt: null, fields: {} });
    // one report already paid and one waiting for the ANM
    for (const [status, ids] of [["paid", ["s1", "s2"]], ["submitted", ["s3", "s4"]]]) {
      const total = history.filter((r) => ids.includes(r.id)).reduce((a, r) => a + r.amount, 0);
      const { lastInsertRowid } = q("INSERT INTO reports (asha_id, month, status, visits, total, submitted_at) VALUES (?,?,?,?,?,?)")
        .run(asha.id, history[0].date.slice(0, 7), status, ids.length, total, today.toISOString());
      for (const id of ids) q("UPDATE visits SET report_id = ?, status = ? WHERE asha_id = ? AND id = ?").run(lastInsertRowid, status === "paid" ? "paid" : "claimed", asha.id, id);
    }
  }

  return { createUser, checkLogin, startSession, userForToken, endSession, anmFor, sync, submitReport, reportsFor, actOnReport, register, dangerFor, ashasFor, seedDemo, close: () => db.close() };
}

module.exports = { openDatabase, clean };
