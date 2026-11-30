// Drives public/app.js with a stub page against a real server. Run with: npm test
const assert = require("assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const vm = require("vm");
const { spawn } = require("child_process");

const ROOT = path.join(__dirname, "..");
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), "ashavaani-"));
const DATA = path.join(DIR, "test.db");
const PORT = 3000 + Math.floor(Math.random() * 20000) + 1000;
const BASE = `http://localhost:${PORT}`;
const server = spawn(process.execPath, [path.join(ROOT, "server.js")], {
  env: { ...process.env, PORT: String(PORT), DB_FILE: DATA, DEMO_ACCOUNTS: "1", STAFF_CODE: "", LLM_API_KEY: "" }, stdio: "ignore",
});

// A page with just enough DOM for app.js
function openPage(storage = {}, session = {}) {
  const els = {};
  const el = () => {
    let html = "";
    const classes = new Set();
    const e = {
      textContent: "", value: "", children: [], dataset: {}, style: {}, open: false,
      classList: { add: (c) => classes.add(c), remove: (c) => classes.delete(c), contains: (c) => classes.has(c), toggle: (c, on = !classes.has(c)) => (on ? classes.add(c) : classes.delete(c)) },
      appendChild(c) { this.children.push(c); }, querySelectorAll: () => [], setAttribute() {}, click() {}, remove() {},
    };
    return Object.defineProperty(e, "innerHTML", { get: () => html, set: (v) => { html = v; e.children = []; } });
  };
  const $ = (id) => (els[id] ||= el());
  const ctx = {
    console, setTimeout, clearTimeout, AbortController, URLSearchParams,
    document: { getElementById: $, createElement: el, querySelectorAll: () => [], body: el() },
    localStorage: { getItem: (k) => storage[k] ?? null, setItem: (k, v) => (storage[k] = v) },
    sessionStorage: { getItem: (k) => session[k] ?? null },
    navigator: { onLine: true }, location: { reload() {} },
    fetch: (u, o) => fetch(BASE + u, o), addEventListener() {},
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  for (const f of ["native.js", "data.js", "lang.js", "parser.js", "visits.js", "csv.js", "app.js", "account.js"]) vm.runInContext(fs.readFileSync(path.join(ROOT, "public", f), "utf8"), ctx);
  const wait = () => new Promise((r) => setTimeout(r, 100));
  // each account keeps its own data on the phone
  const saved = storage.asha_session && JSON.parse(storage.asha_session);
  const prefix = saved ? `asha_u${saved.user.id}_` : "asha_";
  return {
    $, storage, wait, ctx, prefix,
    async say(text) { $("typeInput").value = text; $("typeForm").onsubmit({ preventDefault() {} }); await wait(); return $("reply").textContent; },
    records() { return JSON.parse(storage[prefix + "records"]); },
    live() { return this.records().filter((r) => !r.deleted); },
    shown: (id) => !$(id).classList.contains("hidden"),
  };
}

const api = (url, { token, body, raw } = {}) => fetch(BASE + url, {
  method: body !== undefined || raw !== undefined ? "POST" : "GET",
  headers: { "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) }, body: raw ?? (body && JSON.stringify(body)),
});
const json = async (url, options) => (await api(url, options)).json();
const signIn = (phone, password = "demo1234") => json("/api/login", { body: { phone, password } });
let asha; // the demo ASHA's session
const onServer = async () => (await json("/api/sync", { token: asha.token, body: {} })).records.filter((r) => !r.deleted);

let passed = 0;
async function check(name, fn) {
  try { await fn(); passed++; console.log("  ok  " + name); }
  catch (e) { console.log("  FAIL " + name + "\n       " + e.message); process.exitCode = 1; }
}

(async () => {
  for (let i = 0; i < 50; i++) { try { await fetch(BASE + "/api/health"); break; } catch { await new Promise((r) => setTimeout(r, 100)); } }
  asha = await signIn("9000000001");
  const page = openPage({ asha_session: JSON.stringify(asha) });
  for (let i = 0; i < 30 && !page.storage[page.prefix + "records"]?.includes('"s1"'); i++) await page.wait();
  const start = page.live().length;
  let saved;

  const tap = async (dataset) => { page.$("checklist").onclick({ target: { closest: () => ({ dataset }) } }); await page.wait(); return page.$("reply").textContent; };
  const type = async (n, value) => { page.$("checklist").onchange({ target: { dataset: { n }, value } }); await page.wait(); return page.$("reply").textContent; };
  const save = async () => { await page.say("सेव करो"); return page.say("सेव करो"); };

  await check("Consent opens the checklist, prefilled with what was said", async () => {
    assert.match(await page.say("रेखा देवी आठ महीना आयरन की गोली दी सूजन नहीं है"), /पूछिए/);
    assert.match(await page.say("हाँ"), /सवाल भरिए/);
    assert.ok(page.shown("checklist"));
    assert.match(page.$("checklist").innerHTML, /data-q="iron" data-v="yes" aria-pressed="true"/);
    assert.match(page.$("checklist").innerHTML, /data-q="swelling" data-v="no" aria-pressed="true"/);
    assert.match(page.$("checklist").innerHTML, /data-q="bleeding" data-v="" aria-pressed="true"/);
  });

  await check("Spoken yes and no answer the questions in order; gaps are announced before saving", async () => {
    await page.say("नहीं"); await page.say("नहीं");
    assert.match(await page.say("सेव करो"), /नहीं पूछे/);
    assert.strictEqual(page.live().length, start);
    assert.match(await page.say("सेव करो"), /अगली विज़िट/);
    assert.doesNotMatch(page.$("reply").textContent, /₹/);
    saved = page.live().at(-1);
    assert.deepStrictEqual(saved.fields.answers, { iron: "yes", swelling: "no", bleeding: "no", abdomen: "no" });
    assert.deepStrictEqual(saved.fields.danger, []);
    assert.strictEqual((await onServer()).find((r) => r.id === saved.id).fields.answers.iron, "yes");
  });

  await check("The same visit twice is corrected, not paid twice, and keeps earlier answers", async () => {
    assert.match(await page.say("रेखा देवी आठ महीना बीपी 130 बाय 85"), /पहले से दर्ज/);
    await save();
    assert.strictEqual(page.live().length, start + 1);
    assert.deepStrictEqual([page.live().at(-1).fields.bp_systolic, page.live().at(-1).fields.answers.iron], [130, "yes"]);
  });

  await check("Claim and undo reach the server", async () => {
    await page.say("क्लेम फॉर्म बनाओ"); await page.wait();
    assert.strictEqual((await onServer()).find((r) => r.id === saved.id).status, "claimed");
    await page.say("पिछला हटाओ"); await page.say("हाँ"); await page.wait();
    assert.ok(!(await onServer()).some((r) => r.id === saved.id));
    assert.strictEqual(page.live().length, start);
  });

  await check("Tapping answers raises and clears the alert", async () => {
    await page.say("रेखा देवी");
    await page.say("रेखा देवी आठ महीना");
    if (!page.shown("checklist")) await tap({});
    assert.match(await tap({ q: "movement", v: "yes" }), /खतरे/);
    assert.ok(page.shown("dangerBanner"));
    await tap({ q: "movement", v: "no" });
    assert.ok(!page.shown("dangerBanner"));
    await tap({ act: "cancel" });
    assert.ok(!page.shown("checklist"));
  });

  await check("BP 210/135 saves with an alert; BP stays optional; half a reading is refused", async () => {
    assert.match(await page.say("रेखा देवी आठ महीना बीपी 210 बाय 135"), /खतरे/);
    assert.match(await save(), /रेफ़र/);
    assert.strictEqual(page.live().at(-1).fields.bp_systolic, 210);
    await page.say("पिछला हटाओ"); await page.say("हाँ");
    await page.say("रेखा देवी आठ महीना");
    await type("bp_systolic", "150");
    assert.match(await page.say("सेव करो"), /दोनों नंबर/);
    assert.match(await type("bp_systolic", "900"), /सही नहीं/);
    await page.say("रद्द");
  });

  await check("A newborn visit gets its day and the next HBNC date", async () => {
    await page.say("पिंकी कुमारी नवजात"); await page.say("हाँ");
    assert.match(page.$("checklist").innerHTML, /data-day="7" aria-pressed="true"/);
    assert.match(await page.say("बच्चा सुस्त है"), /खतरे/);
    await save();
    const r = page.live().at(-1);
    assert.deepStrictEqual([r.visit_type, r.fields.hbnc_day, r.fields.danger], ["newborn", 7, ["baby limp"]]);
    const gap = (new Date(r.fields.next_visit_date) - new Date(r.date)) / 86400000;
    assert.strictEqual(gap, 7);
  });

  await check("Unlisted name asks; cancel saves nothing", async () => {
    const n = page.live().length;
    assert.match(await page.say("Anita Devi 5 mahina BP 110 by 70"), /\?/);
    await page.say("रद्द");
    assert.strictEqual(page.live().length, n);
  });

  await check("Refused consent saves nothing but keeps the danger alert", async () => {
    const n = page.live().length;
    assert.match(await page.say("Sunita Devi 5 mahina BP 150 by 100"), /खतरे/);
    await page.say("नहीं");
    assert.strictEqual(page.live().length, n);
    assert.ok(page.shown("dangerBanner"));
  });

  await check("Impossible date and misheard BP are asked again", async () => {
    await page.say("रेखा देवी आठ महीना बीपी 120 बाय 80 अगली विज़िट 31 फरवरी");
    assert.match(page.$("reply").textContent, /कैलेंडर/);
    await page.say("15 दिसंबर"); await page.say("रद्द");
    assert.match(await page.say("Rekha Devi 8 mahina BP 1200 by 80"), /120/);
    await page.say("haan"); await save();
    assert.strictEqual(page.live().at(-1).fields.bp_systolic, 120);
  });

  await check("A doubtful reading never hides a danger sign", async () => {
    assert.match(await page.say("रेखा देवी आठ महीना बीपी 1200 बाय 80 खून आ रहा है"), /खतरे/);
    assert.ok(page.shown("dangerBanner"));
    await page.say("रद्द करो हटा दो");
  });

  await check("Other visit types are still read back and confirmed", async () => {
    const n = page.live().length;
    await page.say("रमेश यादव टीबी की दवा खिलाई");
    if (/पूछिए/.test(page.$("reply").textContent)) await page.say("हाँ");
    assert.match(page.$("reply").textContent, /सही है/);
    assert.match(await page.say("हाँ"), /अगली विज़िट/);
    assert.strictEqual(page.live().length, n + 1);
  });

  await check("Small talk and a stray yes start nothing", async () => {
    for (const s of ["आज मौसम अच्छा है", "हाँ"]) assert.match(await page.say(s), /समझ नहीं आया/);
  });

  await check("Damaged phone storage does not crash the app", async () => {
    const broken = openPage({ asha_records: JSON.stringify([null, { id: "x", visit_type: "??" }]) });
    await broken.wait();
    assert.match(await broken.say("मेरा पैसा कितना बना"), /₹0/);
    assert.ok(openPage({ asha_records: "{not json" }).records().length > 0);
  });

  await check("Failed phone storage is announced", async () => {
    const full = openPage({});
    await full.wait();
    await full.say("रमेश यादव टीबी की दवा खिलाई");
    await full.say("हाँ"); // permission, then the read-back
    full.storage.__proto__ = {};
    Object.defineProperty(full.storage, "asha_records", { set() { throw new Error("full"); }, get: () => "[]", configurable: true });
    assert.match(await full.say("हाँ"), /सेव नहीं/);
  });

  await check("A phone test run never reads or changes the real records", async () => {
    const storage = { ...page.storage };
    const real = () => JSON.stringify(Object.entries(storage).filter(([k]) => !k.startsWith("ashatest_")).sort());
    const before = real();
    const run = openPage(storage, { asha_test: "1" });
    await run.wait();
    await run.say("रमेश यादव टीबी की दवा खिलाई");
    await run.say("हाँ"); // consent: a real record of it must not carry over
    await run.say("हाँ"); await run.wait();
    assert.ok(JSON.parse(storage.ashatest_records).length > JSON.parse(storage.ashatest_records).filter((r) => r.id.startsWith("s")).length);
    assert.strictEqual(real(), before);
    assert.ok(run.shown("testBadge") && !page.shown("testBadge"));
  });

  await check("Marathi readout speaks and understands Marathi, and is remembered", async () => {
    const storage = {};
    const m = openPage(storage);
    await m.wait();
    m.$("lang-mr").onclick(); await m.wait();
    assert.match(m.$("reply").textContent, /मराठीत/);
    assert.match(await m.say("रेखा देवी आठ महिने"), /यांना विचारा/);
    assert.match(await m.say("होय"), /तपासणीचे प्रश्न/);
    assert.match(m.$("checklist").innerHTML, /योनीतून रक्तस्राव/);
    await m.say("नाही");
    assert.match(m.$("checklist").innerHTML, /data-q="bleeding" data-v="no" aria-pressed="true"/);
    assert.match(await m.say("विचारले नाही"), /का\?/);
    assert.match(await m.say("सेव्ह करा"), /विचारले नाहीत/);
    assert.match(await m.say("सेव्ह करा"), /पुढची भेट/);
    const again = openPage(storage);
    await again.wait();
    assert.match(again.$("reply").textContent, /भेटीनंतर/);
  });

  await check("A whole visit can be dictated in Marathi, with a Marathi record on screen", async () => {
    const m = openPage({ asha_lang: '"mr"' });
    await m.wait();
    assert.strictEqual(m.$("netBadge").textContent, "ऑनलाइन");
    await m.say("रमेश यादव टीबीचे औषध दिले");
    assert.match(await m.say("होय"), /बरोबर आहे का/);
    assert.match(m.$("visitFields").innerHTML, /भेट/);
    assert.match(m.$("visitFields").innerHTML, /टीबीचे औषध/);
    assert.match(await m.say("होय"), /पुढची भेट/);
    assert.match(m.$("claimRows").innerHTML, /टीबी औषध तपासणी/);
    await m.say("रेखा देवी आठवा महिना रक्तदाब एकशे पन्नास बाय शंभर रक्तस्राव होत आहे");
    assert.match(m.$("dangerText").textContent, /रक्तस्राव/);
    await m.say("होय");
    assert.match(m.$("checklist").innerHTML, /धोक्याची लक्षणे/);
    assert.match(m.$("checklist").innerHTML, /भेट सेव्ह करा/);
  });

  await check("Marathi sentences are understood", async () => {
    const P = require("../public/parser.js");
    const { BENEFICIARIES } = require("../public/data.js");
    const heard = (s) => P.extractVisit(s, BENEFICIARIES, new Date("2026-11-30T10:00:00")).fields;
    const f = heard("रेखा देवी आठव्या महिन्यात बीपी 120 बाय 80 लोहाची गोळी दिली पुढची भेट 15 डिसेंबर");
    assert.deepStrictEqual([f.beneficiary_id, f.visit_type, f.pregnancy_month, f.bp_systolic, f.bp_diastolic, f.next_visit_date], ["b1", "ANC", 8, 120, 80, "2026-12-15"]);
    assert.deepStrictEqual(f.medicines, ["IFA"]);
    assert.deepStrictEqual(heard("लोहाची गोळी दिली नाही").medicines, []);
    assert.deepStrictEqual(heard("सूज नाही").danger_signs, []);
    assert.deepStrictEqual(heard("चेहऱ्यावर सूज आहे").danger_signs, ["swelling"]);
    assert.deepStrictEqual(heard("बाळ दूध पीत नाही").danger_signs, ["baby not feeding"]);
    assert.strictEqual(heard("मीना देवी च्या बाळाला लस दिली").visit_type, "vaccination");
    assert.deepStrictEqual([P.detectIntent("उद्या कोणाकडे जायचे आहे", "mr"), P.detectIntent("माझे पैसे किती झाले", "mr"), P.detectIntent("शेवटची भेट काढा", "mr")], ["tomorrow", "earnings", "undo"]);
  });

  await check("Changing language asks the open question again", async () => {
    const m = openPage({});
    await m.wait();
    assert.match(await m.say("रेखा देवी आठ महीना"), /पूछिए/);
    m.$("lang-mr").onclick(); await m.wait();
    assert.match(m.$("reply").textContent, /यांना विचारा/);
    m.$("lang-hi").onclick(); await m.wait();
    assert.match(m.$("reply").textContent, /पूछिए/);
    assert.strictEqual(m.$("choices").children.length, 2);
  });

  await check("Every spoken line, question and danger sign exists in Marathi", async () => {
    const data = require("../public/data.js");
    global.ASHA_DATA = data;
    const { hi, mr } = require("../public/lang.js");
    const visits = require("../public/visits.js");
    assert.deepStrictEqual(Object.keys(mr).sort(), Object.keys(hi).sort());
    assert.deepStrictEqual(Object.keys(mr.danger).sort(), Object.keys(data.DANGER_HI).sort());
    assert.deepStrictEqual(Object.keys(mr.ui).sort(), Object.keys(hi.ui).sort());
    // every label named in the pages exists
    for (const page of ["index.html", "dashboard.html"])
      for (const [, key] of fs.readFileSync(path.join(ROOT, "public", page), "utf8").matchAll(/data-t(?:-label|-placeholder)?="(\w+)"/g)) assert.ok(key in hi.ui, page + ": " + key);
    for (const type of Object.keys(visits.VISITS))
      for (const text of [visits.VISITS[type].title, ...visits.VISITS[type].sections.map((s) => s.title)]) assert.notStrictEqual(mr.label(text), text, text);
    for (const type of Object.keys(visits.VISITS)) {
      for (const q of visits.items(type)) assert.notStrictEqual(mr.question(q), q.text, q.id);
      for (const n of visits.VISITS[type].numbers) assert.notStrictEqual(mr.numberLabel(n), n.label, n.id);
    }
    for (const b of data.BENEFICIARIES) assert.ok(mr.note(b) !== b.note, b.id);
  });

  const post = (url, token, body) => api(url, { token, body });

  await check("Data needs a sign-in, and each role may do only its own work", async () => {
    for (const [url, body] of [["/api/sync", {}], ["/api/extract", {}], ["/api/reports"], ["/api/overview"], ["/api/export.csv"]])
      assert.strictEqual((await api(url, { token: "wrong", body })).status, 401, url);
    assert.strictEqual((await api("/api/overview", { token: asha.token })).status, 403);
    const anm = await signIn("9000000002");
    assert.strictEqual((await post("/api/sync", anm.token, {})).status, 403);
    assert.strictEqual((await post("/api/reports", anm.token, { month: "2026-11" })).status, 403);
    assert.strictEqual((await api("/api/login", { body: { phone: "9000000001", password: "wrong-one" } })).status, 401);
    assert.strictEqual((await fetch(BASE + "/data/ashavaani.db")).status, 404);
  });

  await check("Sign-up creates an ASHA with her own empty register; staff need the code", async () => {
    const body = { name: "कविता पाटील", phone: "9111111111", password: "secret12", role: "asha", area: "pune-7" };
    const made = await post("/api/signup", null, body);
    assert.strictEqual(made.status, 201);
    const kavita = await made.json();
    assert.strictEqual(kavita.user.area, "PUNE-7");
    assert.strictEqual((await post("/api/signup", null, body)).status, 409);
    assert.strictEqual((await post("/api/signup", null, { ...body, phone: "12" })).status, 400);
    assert.strictEqual((await post("/api/signup", null, { ...body, phone: "9222222222", role: "anm", staffCode: "guess" })).status, 403);
    assert.deepStrictEqual((await json("/api/sync", { token: kavita.token, body: {} })).records, []);
    // an ANM of another area sees nothing of the demo area
    const other = await json("/api/signup", { body: { ...body, phone: "9333333333", role: "anm", staffCode: "demo-staff" } });
    assert.deepStrictEqual((await json("/api/reports", { token: other.token })).reports, []);
    assert.strictEqual((await api("/api/reports/1", { token: other.token })).status, 404);
    assert.strictEqual((await post("/api/reports/2/action", other.token, { action: "approve" })).status, 404);
  });

  await check("A family added in the app is saved to the account and can be visited by voice", async () => {
    const kavita = await signIn("9111111111", "secret12");
    const app = openPage({ asha_session: JSON.stringify(kavita) });
    await app.wait();
    app.ctx.AshaApp.addPerson({ name: "लता शिंदे <b>", type: "TB", village: "वडगाव" });
    await app.wait(); await app.wait();
    assert.match(app.$("allPeople").innerHTML, /लता शिंदे b/);
    assert.match(await app.say("लता शिंदे टीबी की दवा खिलाई"), /पूछिए/);
    await app.say("हाँ"); await app.say("हाँ"); await app.wait(); await app.wait();
    const stored = await json("/api/sync", { token: kavita.token, body: {} });
    assert.deepStrictEqual([stored.people.length, stored.records.length, stored.records[0].amount], [1, 1, 40]);
  });

  await check("Report goes by voice from ASHA to ANM to block officer, and the status comes back", async () => {
    const kavita = await signIn("9111111111", "secret12");
    const app = openPage({ asha_session: JSON.stringify(kavita) });
    await app.wait(); await app.wait();
    assert.match(await app.say("रिपोर्ट भेजो"), /भेज दूँ/);
    await app.say("हाँ");
    for (let i = 0; i < 30 && !/भेज दी/.test(app.$("reply").textContent); i++) await app.wait();
    assert.match(app.$("reply").textContent, /भेज दी/);
    const anm = await json("/api/signup", { body: { name: "ANM पुणे", phone: "9444444444", password: "secret12", role: "anm", area: "PUNE-7", staffCode: "demo-staff" } });
    const officer = await signIn("9000000003");
    const [report] = (await json("/api/overview", { token: anm.token })).reports;
    assert.deepStrictEqual([report.status, report.visits, report.total], ["submitted", 1, 40]);
    const act = (who, action, remark) => post(`/api/reports/${report.id}/action`, who.token, { action, remark });
    assert.strictEqual((await act(officer, "pay")).status, 409);
    assert.strictEqual((await act(officer, "approve")).status, 403);
    assert.strictEqual((await act(anm, "approve")).status, 200);
    assert.strictEqual((await act(officer, "pay")).status, 200);
    await app.ctx.AshaApp.sync();
    assert.strictEqual(app.records()[0].status, "paid");
    assert.match(app.$("reportList").innerHTML, /भुगतान हुआ/);
  });

  await check("A returned report can be corrected and sent again; a submitted visit cannot be changed", async () => {
    const me = await signIn("9000000001"), anm = await signIn("9000000002");
    const month = new Date().toISOString().slice(0, 7);
    const visit = { id: "z1", beneficiaryId: "b5", visit_type: "TB", status: "paid", amount: 99999, date: month + "-01", updatedAt: Date.now() };
    const first = await json("/api/sync", { token: me.token, body: { records: [visit] } });
    const mine = first.records.find((r) => r.id === "z1");
    assert.deepStrictEqual([mine.status, mine.amount], ["claimed", 40]); // the phone cannot set money
    const { report } = await json("/api/reports", { token: me.token, body: { month } });
    const locked = await json("/api/sync", { token: me.token, body: { records: [{ ...visit, deleted: true, updatedAt: Date.now() + 99999 }] } });
    assert.strictEqual(locked.records.find((r) => r.id === "z1").deleted, false);
    await post(`/api/reports/${report.id}/action`, anm.token, { action: "return", remark: "तारीख जाँचिए <script>" });
    const back = await json("/api/sync", { token: me.token, body: {} });
    assert.deepStrictEqual([back.records.find((r) => r.id === "z1").reportId, back.reports.find((r) => r.id === report.id).remark], [null, "तारीख जाँचिए script"]);
    assert.strictEqual((await api("/api/reports", { token: me.token, body: { month } })).status, 201);
  });

  await check("The CSV register is limited to the signed-in role and safe to open", async () => {
    const me = await signIn("9111111111", "secret12");
    await post("/api/sync", me.token, { people: [{ id: "p9", name: "=HYPERLINK(1)", type: "TB", updatedAt: 1 }], records: [{ id: "y1", beneficiaryId: "p9", visit_type: "TB", status: "pending", date: "2026-11-02", updatedAt: 1 }] });
    const bytes = Buffer.from(await (await api("/api/export.csv?month=2026-11", { token: me.token })).arrayBuffer());
    assert.deepStrictEqual([...bytes.subarray(0, 3)], [0xef, 0xbb, 0xbf]);
    const file = bytes.toString("utf8");
    assert.match(file, /ASHA name/);
    assert.match(file, /'=HYPERLINK/);
    assert.doesNotMatch(file, /रेखा देवी/);
    const demoAnm = await signIn("9000000002");
    const theirs = await (await api("/api/export.csv", { token: demoAnm.token })).text();
    assert.doesNotMatch(theirs, /कविता/);
    assert.strictEqual((await api("/api/export.csv?report=999", { token: demoAnm.token })).status, 404);
  });

  await check("Only the Android app may call from another origin", async () => {
    const preflight = (origin) => fetch(BASE + "/api/sync", { method: "OPTIONS", headers: { Origin: origin, "Access-Control-Request-Method": "POST" } });
    const ok = await preflight("https://localhost");
    assert.deepStrictEqual([ok.status, ok.headers.get("access-control-allow-origin")], [204, "https://localhost"]);
    assert.strictEqual((await preflight("https://example.com")).headers.get("access-control-allow-origin"), null);
  });

  await check("Server rejects bad input without leaking details", async () => {
    const bad = await api("/api/sync", { token: asha.token, raw: "{oops" });
    assert.strictEqual(bad.status, 400);
    assert.deepStrictEqual(await bad.json(), { error: "bad_request" });
    const r = await json("/api/sync", { token: asha.token, body: { records: [{ id: "a1", beneficiaryId: "b1", visit_type: "ANC", status: "pending", date: "2026-02-31" }, null, { id: "a2", beneficiaryId: "nobody", visit_type: "ANC", status: "pending", date: "2026-11-01" }] } });
    assert.deepStrictEqual(r.rejectedIds, ["a1", "a2"]);
  });

  console.log(`\n${passed} flow checks passed`);
  server.kill();
  await new Promise((r) => server.once("exit", r));
  fs.rmSync(DIR, { recursive: true, force: true });
  process.exit(process.exitCode || 0);
})();
