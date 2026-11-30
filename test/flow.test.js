// Drives public/app.js with a stub page against a real server. Run with: npm test
const assert = require("assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const vm = require("vm");
const { spawn } = require("child_process");

const ROOT = path.join(__dirname, "..");
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), "ashavaani-"));
const DATA = path.join(DIR, "records.json");
const PORT = 3000 + Math.floor(Math.random() * 20000) + 1000;
const BASE = `http://localhost:${PORT}`, KEY = "test-key";
const server = spawn(process.execPath, [path.join(ROOT, "server.js")], {
  env: { ...process.env, PORT: String(PORT), SYNC_KEY: KEY, DATA_FILE: DATA, LLM_API_KEY: "" }, stdio: "ignore",
});

// A page with just enough DOM for app.js
function openPage(storage = {}) {
  const els = {};
  const el = () => {
    let html = "";
    const classes = new Set();
    const e = {
      textContent: "", value: "", children: [], dataset: {}, style: {}, open: false,
      classList: { add: (c) => classes.add(c), remove: (c) => classes.delete(c), contains: (c) => classes.has(c), toggle: (c, on = !classes.has(c)) => (on ? classes.add(c) : classes.delete(c)) },
      appendChild(c) { this.children.push(c); }, querySelectorAll: () => [],
    };
    return Object.defineProperty(e, "innerHTML", { get: () => html, set: (v) => { html = v; e.children = []; } });
  };
  const $ = (id) => (els[id] ||= el());
  const ctx = {
    console, setTimeout, clearTimeout, AbortController, URLSearchParams,
    document: { getElementById: $, createElement: el, querySelectorAll: () => [] },
    localStorage: { getItem: (k) => storage[k] ?? null, setItem: (k, v) => (storage[k] = v) },
    navigator: { onLine: true }, location: { hash: "#key=" + KEY, pathname: "/" }, history: { replaceState() {} },
    fetch: (u, o) => fetch(BASE + u, o), addEventListener() {},
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  for (const f of ["native.js", "data.js", "parser.js", "app.js"]) vm.runInContext(fs.readFileSync(path.join(ROOT, "public", f), "utf8"), ctx);
  const wait = () => new Promise((r) => setTimeout(r, 100));
  return {
    $, storage, wait,
    async say(text) { $("typeInput").value = text; $("typeForm").onsubmit({ preventDefault() {} }); await wait(); return $("reply").textContent; },
    records: () => JSON.parse(storage.asha_records),
    live() { return this.records().filter((r) => !r.deleted); },
    shown: (id) => !$(id).classList.contains("hidden"),
  };
}

const api = (url, { key = KEY, body, raw } = {}) => fetch(BASE + url, {
  method: body !== undefined || raw !== undefined ? "POST" : "GET",
  headers: { "Content-Type": "application/json", "X-Sync-Key": key }, body: raw ?? (body && JSON.stringify(body)),
});
const onServer = async () => (await (await api("/api/records")).json()).records;

let passed = 0;
async function check(name, fn) {
  try { await fn(); passed++; console.log("  ok  " + name); }
  catch (e) { console.log("  FAIL " + name + "\n       " + e.message); process.exitCode = 1; }
}

(async () => {
  for (let i = 0; i < 50; i++) { try { await fetch(BASE + "/api/health"); break; } catch { await new Promise((r) => setTimeout(r, 100)); } }
  const page = openPage();
  await page.wait();
  const start = page.live().length;
  let saved;

  await check("Consent, correction and save", async () => {
    assert.match(await page.say("रेखा देवी आठ महीना बीपी 120 बाय 80 आयरन की गोली दी अगली विज़िट 15 दिसंबर"), /पूछिए/);
    assert.match(await page.say("हाँ"), /सही है/);
    await page.say("हाँ पर महीना सात है");
    await page.say("नहीं आयरन की गोली नहीं दी");
    assert.strictEqual(page.live().length, start);
    await page.say("हाँ सही है");
    saved = page.live().at(-1);
    assert.strictEqual(page.live().length, start + 1);
    assert.deepStrictEqual([saved.fields.pregnancy_month, saved.fields.medicines.length, Boolean(saved.consentDate)], [7, 0, true]);
    assert.ok((await onServer()).some((r) => r.id === saved.id));
  });

  await check("The same visit twice is corrected, not paid twice", async () => {
    assert.match(await page.say("रेखा देवी आठ महीना बीपी 130 बाय 85"), /पहले से दर्ज/);
    assert.match(await page.say("हाँ"), /बदल दी/);
    assert.strictEqual(page.live().length, start + 1);
    assert.strictEqual(page.live().at(-1).fields.bp_systolic, 130);
  });

  await check("Claim and undo reach the server", async () => {
    await page.say("क्लेम फॉर्म बनाओ"); await page.wait();
    assert.strictEqual((await onServer()).find((r) => r.id === saved.id).status, "claimed");
    await page.say("पिछला हटाओ"); await page.say("हाँ"); await page.wait();
    assert.ok(!(await onServer()).some((r) => r.id === saved.id));
    assert.strictEqual(page.live().length, start);
  });

  await check("Unlisted name asks; cancel saves nothing", async () => {
    assert.match(await page.say("Anita Devi 5 mahina BP 110 by 70"), /\?/);
    await page.say("रद्द");
    assert.strictEqual(page.live().length, start);
  });

  await check("Refused consent saves nothing but keeps the danger alert", async () => {
    assert.match(await page.say("Sunita Devi 5 mahina BP 150 by 100"), /खतरे/);
    await page.say("नहीं");
    assert.strictEqual(page.live().length, start);
    assert.ok(page.shown("dangerBanner"));
  });

  await check("Impossible date and misheard BP are asked again", async () => {
    await page.say("रेखा देवी आठ महीना बीपी 120 बाय 80 अगली विज़िट 31 फरवरी");
    assert.match(page.$("reply").textContent, /कैलेंडर/);
    await page.say("15 दिसंबर"); await page.say("रद्द करो हटा दो");
    assert.match(await page.say("Rekha Devi 8 mahina BP 1200 by 80"), /120/);
    await page.say("haan"); await page.say("theek hai");
    assert.strictEqual(page.live().at(-1).fields.bp_systolic, 120);
  });

  await check("BP 210/135 saves with an alert; unmeasured BP does not block", async () => {
    assert.match(await page.say("रेखा देवी आठ महीना बीपी 210 बाय 135"), /खतरे/);
    await page.say("हाँ");
    assert.strictEqual(page.live().at(-1).fields.bp_systolic, 210);
    assert.match(await page.say("रेखा देवी आठ महीना आयरन की गोली दी"), /सही है/);
    await page.say("रद्द करो हटा दो");
    assert.match(await page.say("रेखा देवी आठ महीना बीपी 150"), /बीपी कितना/);
    assert.match(await page.say("नहीं नापा"), /सही है/);
    await page.say("रद्द करो हटा दो");
  });

  await check("A doubtful reading never hides a danger sign", async () => {
    assert.match(await page.say("रेखा देवी आठ महीना बीपी 1200 बाय 80 खून आ रहा है"), /खतरे/);
    assert.ok(page.shown("dangerBanner"));
    await page.say("रद्द करो हटा दो");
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
    const full = openPage({ ...page.storage });
    await full.wait();
    await full.say("रमेश यादव टीबी की दवा खिलाई"); await full.say("हाँ");
    full.storage.__proto__ = {};
    Object.defineProperty(full.storage, "asha_records", { set() { throw new Error("full"); }, get: () => "[]", configurable: true });
    assert.match(await full.say("हाँ"), /सेव नहीं/);
  });

  await check("Server needs the code", async () => {
    for (const [url, body] of [["/api/sync", { records: [] }], ["/api/extract", {}], ["/api/records", undefined]])
      assert.strictEqual((await api(url, { key: "wrong", body })).status, 401, url);
    assert.strictEqual((await fetch(BASE + "/data/records.json")).status, 404);
  });

  await check("Only the Android app may call from another origin", async () => {
    const preflight = (origin) => fetch(BASE + "/api/sync", { method: "OPTIONS", headers: { Origin: origin, "Access-Control-Request-Method": "POST" } });
    const ok = await preflight("https://localhost");
    assert.deepStrictEqual([ok.status, ok.headers.get("access-control-allow-origin")], [204, "https://localhost"]);
    assert.strictEqual((await preflight("https://example.com")).headers.get("access-control-allow-origin"), null);
  });

  await check("Server rejects bad input without leaking details", async () => {
    const bad = await api("/api/sync", { raw: "{oops" });
    assert.strictEqual(bad.status, 400);
    assert.deepStrictEqual(await bad.json(), { error: "bad_request" });
    const r = await (await api("/api/sync", { body: { records: [{ id: "a1", beneficiaryId: "b1", visit_type: "ANC", status: "pending", amount: 100, date: "2026-02-31" }, null] } })).json();
    assert.deepStrictEqual([r.added, r.rejected, r.rejectedIds], [0, 2, ["a1"]]);
  });

  await check("A damaged records file is never overwritten", async () => {
    fs.writeFileSync(DATA, "{damaged");
    assert.strictEqual((await api("/api/sync", { body: { records: [] } })).status, 500);
    assert.strictEqual(fs.readFileSync(DATA, "utf8"), "{damaged");
  });

  console.log(`\n${passed} flow checks passed`);
  server.kill();
  fs.rmSync(DIR, { recursive: true, force: true });
  process.exit(process.exitCode || 0);
})();
