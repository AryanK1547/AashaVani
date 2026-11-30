// Build, install and test the Android app on a phone connected by USB.
//   npm run phone            build, install, test once
//   npm run phone:watch      stay running; do it each time a phone is plugged in
//   options: --no-build  --no-test
// The test runs in the app's test mode with sample data. The real records are not read or changed.
//   ANDROID_SERIAL=<serial> picks one device when several are connected
const { execFileSync, spawn } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const APP_ID = "in.ashavaani.app";
const APK = path.join(ROOT, "android/app/build/outputs/apk/debug/app-debug.apk");
const OUT = path.join(ROOT, "test-results");
const PORT = 3961, DEBUG_PORT = 9341;
const args = new Set(process.argv.slice(2));
const windows = process.platform === "win32";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const sdk = process.env.ANDROID_HOME || (windows ? path.join(process.env.LOCALAPPDATA || "", "Android/Sdk") : path.join(os.homedir(), "Android/Sdk"));
const ADB = path.join(sdk, "platform-tools", windows ? "adb.exe" : "adb");

// ---------- Build ----------
// Uses an installed Gradle (8.9+) if there is one, so no download is needed
function installedGradle() {
  const dists = path.join(os.homedir(), ".gradle/wrapper/dists");
  const found = [];
  for (const dist of fs.existsSync(dists) ? fs.readdirSync(dists) : []) {
    const version = /^gradle-8\.(\d+)/.exec(dist);
    if (!version || Number(version[1]) < 9) continue;
    for (const hash of fs.readdirSync(path.join(dists, dist))) {
      for (const dir of fs.readdirSync(path.join(dists, dist, hash))) {
        const bin = path.join(dists, dist, hash, dir, "bin", windows ? "gradle.bat" : "gradle");
        if (fs.existsSync(bin)) found.push({ minor: Number(version[1]), bin });
      }
    }
  }
  return found.sort((a, b) => b.minor - a.minor)[0]?.bin;
}

function run(command, params, options = {}) {
  // .bat files need the shell on Windows; quote every part because paths contain spaces
  if (windows && /\.(bat|cmd)$/i.test(command)) {
    return execFileSync(`"${command}"`, params.map((p) => `"${p}"`), { stdio: "inherit", shell: true, ...options });
  }
  return execFileSync(command, params, { stdio: "inherit", ...options });
}

function build() {
  console.log("\n[1/3] Building the app...");
  run(process.execPath, [path.join(ROOT, "node_modules/@capacitor/cli/bin/capacitor"), "sync", "android"], { cwd: ROOT });
  const android = path.join(ROOT, "android");
  const localProps = path.join(android, "local.properties");
  if (!fs.existsSync(localProps)) fs.writeFileSync(localProps, `sdk.dir=${sdk.replace(/\\/g, "/").replace(":", "\\:")}\n`);
  const env = { ...process.env };
  const cache = path.join(ROOT, "..", ".gradle-home"); // optional build cache on the same drive as the project
  if (fs.existsSync(cache)) {
    const tmp = path.join(cache, "tmp");
    fs.mkdirSync(tmp, { recursive: true });
    Object.assign(env, { GRADLE_USER_HOME: cache, TMP: tmp, TEMP: tmp });
  }
  const gradle = installedGradle() || path.join(android, windows ? "gradlew.bat" : "gradlew");
  run(gradle, ["assembleDebug", "--console=plain", "--quiet"], { cwd: android, env });
  console.log("      Built.");
}

// ---------- Phone ----------
const adb = (serial, ...params) => execFileSync(ADB, ["-s", serial, ...params], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 1 << 26 });
function devices() {
  return execFileSync(ADB, ["devices"], { encoding: "utf8" }).split("\n").slice(1)
    .map((line) => line.trim().split(/\s+/)).filter((p) => p.length === 2).map(([serial, state]) => ({ serial, state }));
}
// A real phone is preferred over a virtual one. ANDROID_SERIAL picks a particular device.
const pick = (list) => list.filter((d) => d.state === "device" && (!process.env.ANDROID_SERIAL || d.serial === process.env.ANDROID_SERIAL))
  .sort((a, b) => a.serial.startsWith("emulator") - b.serial.startsWith("emulator"))[0];

async function waitForPhone() {
  let said = "";
  for (;;) {
    const list = devices();
    const ready = pick(list);
    if (ready) return ready.serial;
    const message = list.some((d) => d.state === "unauthorized")
      ? "Phone found. Unlock it and tap ALLOW on the 'USB debugging' question."
      : "Waiting for a phone. Use a data cable, switch on USB debugging and choose 'File transfer' on the phone.";
    if (message !== said) console.log(message);
    said = message;
    await sleep(2000);
  }
}

function install(serial) {
  console.log("\n[2/3] Installing on the phone... (accept any prompt on the screen)");
  try {
    adb(serial, "install", "-r", APK);
  } catch (err) {
    const text = String(err.stderr || "") + String(err.stdout || "");
    if (/USER_RESTRICTED/.test(text)) throw new Error("The phone blocked the install. On Xiaomi/Redmi: Developer options > switch on 'Install via USB', then try again.");
    if (/UPDATE_INCOMPATIBLE/.test(text)) throw new Error("An app signed differently is already installed. Uninstall आशा वाणी on the phone (this deletes its data), then try again.");
    throw new Error("Install failed: " + text.trim());
  }
  console.log("      Installed.");
}

// ---------- Test ----------
async function connect(serial) {
  adb(serial, "shell", "am", "start", "-n", `${APP_ID}/.MainActivity`);
  for (let i = 0; i < 40; i++) {
    await sleep(750);
    try {
      const pid = adb(serial, "shell", "pidof", APP_ID).trim();
      adb(serial, "forward", `tcp:${DEBUG_PORT}`, `localabstract:webview_devtools_remote_${pid}`);
      const page = (await (await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/list`)).json()).find((t) => t.type === "page");
      if (!page) continue;
      const ws = new WebSocket(page.webSocketDebuggerUrl);
      await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
      return ws;
    } catch { /* app still starting */ }
  }
  throw new Error("Could not reach the app. Keep the phone unlocked with the app on screen.");
}

// Runs in the page: a fingerprint of everything except test data, to prove the test left it alone
const FINGERPRINT = `(() => {
  const text = JSON.stringify(Object.entries(localStorage).filter(([k]) => !k.startsWith("ashatest_")).sort());
  let hash = 0;
  for (let i = 0; i < text.length; i++) hash = (Math.imul(hash, 31) + text.charCodeAt(i)) | 0;
  return text.length + ":" + hash;
})()`;
const CLEAR_TEST = `Object.keys(localStorage).filter((k) => k.startsWith("ashatest_")).forEach((k) => localStorage.removeItem(k))`;

async function test(serial) {
  console.log("\n[3/3] Testing on the phone (keep it unlocked)...");
  // a test left running earlier would answer in place of this one and spoil the checks
  if (await fetch(`http://localhost:${PORT}/api/health`).then(() => true, () => false)) {
    throw new Error(`Port ${PORT} is busy, probably an earlier "npm run phone" that is still running. Close it and try again.`);
  }
  const dataFile = path.join(os.tmpdir(), `asha-phone-${Date.now()}.db`);
  const server = spawn(process.execPath, [path.join(ROOT, "server.js")], { env: { ...process.env, PORT: String(PORT), DB_FILE: dataFile, DEMO_ACCOUNTS: "1", LLM_API_KEY: "" }, stdio: "ignore" });
  const errors = [];
  let ws, js, before = null, failed = 0, shots = 0;
  const check = (name, ok, detail = "") => { console.log(`      ${ok ? "pass" : "FAIL"}  ${name}${ok || !detail ? "" : "  -> " + detail}`); if (!ok) failed++; };
  try {
    adb(serial, "reverse", `tcp:${PORT}`, `tcp:${PORT}`);
    ws = await connect(serial);
    let id = 0;
    const waiting = {};
    ws.onmessage = (m) => {
      const d = JSON.parse(m.data);
      if (d.id) waiting[d.id](d.result);
      // the Android shell can call into the page while it is still reloading; that is not an error in the app
      if (d.method === "Runtime.exceptionThrown" && !(d.params.exceptionDetails.url || "").length && /reading .triggerEvent/.test(JSON.stringify(d.params.exceptionDetails))) return;
      if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.exception?.value || JSON.stringify(d.params.exceptionDetails).slice(0, 300));
    };
    const cmd = (method, params = {}, limit = 20000) => new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("The phone stopped answering")), limit);
      waiting[++id] = (r) => { clearTimeout(timer); resolve(r); };
      ws.send(JSON.stringify({ id, method, params }));
    });
    js = async (expression) => {
      const r = await cmd("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || "page error");
      return r.result.value;
    };
    await cmd("Runtime.enable");
    const reload = async () => { await js("setTimeout(() => location.reload(), 50)"); await sleep(3000); };

    await sleep(2000); // let the app finish starting before the fingerprint is taken
    before = await js(FINGERPRINT);
    const api = (url, token, body) => fetch(`http://localhost:${PORT}${url}`, {
      method: body ? "POST" : "GET", body: body && JSON.stringify(body),
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) },
    }).then((r) => r.json());
    const session = await api("/api/login", null, { phone: "9000000001", password: "demo1234" });
    await js(`${CLEAR_TEST};
      localStorage.setItem("ashatest_server", JSON.stringify("http://localhost:${PORT}"));
      localStorage.setItem("ashatest_session", JSON.stringify(${JSON.stringify(session)}));
      sessionStorage.setItem("asha_test", "1")`);
    await reload();
    await sleep(2000); // the families and visits arrive from the server
    if (!(await js(`document.getElementById("testBadge")?.classList.contains("hidden") === false`))) {
      throw new Error("The app did not switch to test mode, so nothing was tested. Run again without --no-build.");
    }

    const text = (selector) => js(`document.querySelector(${JSON.stringify(selector)})?.textContent || ""`);
    const shown = (elementId) => js(`!document.getElementById("${elementId}").classList.contains("hidden")`);
    const click = async (selector) => { await js(`document.querySelector(${JSON.stringify(selector)}).click()`); await sleep(900); };
    // only the app's own screen is captured, never the status bar or notifications
    const shot = async (name) => {
      try {
        const picture = await cmd("Page.captureScreenshot", {}, 8000);
        if (!picture?.data) return;
        fs.mkdirSync(OUT, { recursive: true });
        fs.writeFileSync(path.join(OUT, name + ".png"), Buffer.from(picture.data, "base64"));
        shots++;
      } catch { /* not every phone can capture; no check depends on it */ }
    };

    check("App started with the Android bridge", await js("Boolean(window.AshaNative)"));
    check("Speech recognition available", await js("Capacitor.Plugins.SpeechRecognition.available().then(r => r.available, () => false)"));
    let voice = false; // the voice engine can take a few seconds to start
    for (let i = 0; i < 6 && !voice; i++) {
      if (i) await sleep(2000);
      voice = await js("Capacitor.Plugins.TextToSpeech.isLanguageSupported({ lang: 'hi-IN' }).then(r => r.supported, () => false)");
    }
    check("Hindi voice available", voice);
    check("Marathi voice available", await js("Capacitor.Plugins.TextToSpeech.isLanguageSupported({ lang: 'mr-IN' }).then(r => r.supported, () => false)"),
      "download Marathi in the phone's Text-to-speech settings");
    check("Today's list is shown", (await js("document.querySelectorAll('#dueList [data-visit]').length")) >= 3);
    await shot("1-home");

    await click('[data-visit="b1"]');
    check("Consent is asked first", (await text("#reply")).includes("पूछिए"));
    await click("#choices button.yes");
    check("Pregnancy checklist opens", await shown("checklist"));
    await click('[data-q="bleeding"][data-v="no"]');
    await click('[data-q="movement"][data-v="yes"]');
    check("Danger answer raises the alert", await shown("dangerBanner"));
    await shot("2-checklist");
    await click('[data-act="save"]');
    check("Unasked danger questions are announced", (await text("#reply")).includes("नहीं पूछे"));
    await click('[data-act="save"]');
    check("Visit saved", (await text("#reply")).includes("विज़िट जुड़ गई"), await text("#reply"));

    await click('[data-visit="b3"]');
    if (await js("Boolean(document.querySelector('#choices button.yes'))")) await click("#choices button.yes");
    check("Newborn checklist opens on day 7", await js(`Boolean(document.querySelector('[data-day="7"][aria-pressed="true"]'))`));
    await click('[data-act="cancel"]');

    await sleep(2000);
    const synced = await api("/api/sync", session.token, {});
    const today = synced.records.filter((r) => r.beneficiaryId === "b1" && !r.deleted && r.fields?.answers?.movement === "yes");
    check("Visit reached the server over USB", today.length === 1, JSON.stringify(synced).slice(0, 200));
    await click('[data-tab="claim"]'); await click("#makeClaim");
    check("Claim form fills", (await js("document.querySelectorAll('#claimRows tr').length")) > 1);
    await shot("3-claim");
    await click("#submitReport"); await click("#choices button.yes"); await sleep(2000);
    check("Monthly report reaches the supervisor", (await api("/api/reports", session.token)).reports.length === 3, await text("#reply"));
    await click('[data-tab="ledger"]');
    await shot("4-earnings");
    await click('[data-tab="home"]'); await click("#lang-mr");
    check("Marathi readout switches on", (await text("#reply")).includes("मराठीत"));
    await shot("5-marathi");
    check("No errors in the app", errors.length === 0, errors.join(" | "));
  } finally {
    if (before !== null) {
      try {
        await sleep(1000);
        check("Your app data was not touched", (await js(FINGERPRINT)) === before);
        await js(`sessionStorage.removeItem("asha_test"); ${CLEAR_TEST}; setTimeout(() => location.reload(), 50)`);
      } catch {
        console.log("      The phone stopped answering. Close and reopen the app to leave test mode.");
        failed++;
      }
    }
    ws?.close();
    if (server.exitCode === null) { const gone = new Promise((resolve) => server.once("exit", resolve)); server.kill(); await gone; }
    fs.rmSync(dataFile, { force: true });
    try { adb(serial, "reverse", "--remove", `tcp:${PORT}`); adb(serial, "forward", "--remove", `tcp:${DEBUG_PORT}`); } catch { /* unplugged */ }
  }
  const pictures = shots ? " Screenshots: test-results/" : "";
  console.log(failed ? `\n${failed} check(s) FAILED.${pictures}` : `\nAll phone checks passed.${pictures}`);
  console.log("Check by hand: speak a visit in Hindi, listen to the reply, and try the ANM call button.");
  return failed === 0;
}

// ---------- Main ----------
async function deploy(serial) {
  install(serial);
  return args.has("--no-test") ? true : test(serial);
}

(async () => {
  if (!fs.existsSync(ADB)) throw new Error(`adb not found at ${ADB}. Set ANDROID_HOME to your Android SDK folder.`);
  if (!args.has("--no-build")) build();
  if (!args.has("--watch")) process.exit((await deploy(await waitForPhone())) ? 0 : 1);

  console.log("\nWatching. Every time you plug the phone in, the latest app is built, installed and tested. Press Ctrl+C to stop.");
  const handled = new Set();
  for (;;) {
    const list = devices();
    for (const serial of handled) if (!list.some((d) => d.serial === serial)) handled.delete(serial);
    const ready = pick(list.filter((d) => !handled.has(d.serial)));
    if (ready) {
      handled.add(ready.serial);
      try {
        if (!args.has("--no-build")) build();
        await deploy(ready.serial);
      } catch (err) {
        console.log("\n" + err.message);
      }
      console.log("\nUnplug and plug in again to repeat.");
    }
    await sleep(2000);
  }
})().catch((err) => { console.error("\n" + err.message); process.exit(1); });
