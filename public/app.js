// AshaVaani app: voice loop, conversation state machine, ledger and claim form.
(function () {
  const P = window.AshaParser;
  const V = window.AshaVisits;
  const { RATES, seedHistory } = window.ASHA_DATA;
  const CSV = window.AshaCsv;
  const LANG = window.AshaLang;
  const $ = (id) => document.getElementById(id);
  const native = window.AshaNative || null; // set only inside the Android app

  // ---------- State (saved in localStorage so it works offline) ----------
  const today = new Date();
  const todayIso = P.iso(today);
  const addDays = (n) => { const d = new Date(today); d.setDate(d.getDate() + n); return P.iso(d); };
  // "npm run phone" tests with sample data under other names, so the real records are never read or changed
  const testRun = (() => { try { return sessionStorage.getItem("asha_test") === "1"; } catch { return false; } })();
  const BASE = testRun ? "ashatest_" : "asha_";
  const box = (prefix) => ({
    get(k, fallback) { try { const v = localStorage.getItem(prefix + k); return v ? JSON.parse(v) : fallback; } catch { return fallback; } },
    set(k, v) { try { localStorage.setItem(prefix + k, JSON.stringify(v)); return true; } catch { return false; } }, // full or blocked
  });
  const device = box(BASE); // settings of this phone: sign-in, server address, language
  // The signed-in ASHA. Each account keeps its own data on the phone. Without one the app runs on sample data.
  const session = device.get("session", null);
  const user = session && session.user && session.user.role === "asha" ? session.user : null;
  const store = box(user ? `${BASE}u${user.id}_` : BASE);
  const SAMPLE = window.ASHA_DATA.BENEFICIARIES;
  const added = store.get("people", []);
  // the families this ASHA looks after: from her account, or the samples plus any added here
  const BENEFICIARIES = user ? [...added] : [...SAMPLE, ...added];
  const WORKER = user ? { name: user.name, anmPhone: session.anmPhone || "" } : window.ASHA_DATA.WORKER;
  function loadRecords() {
    const saved = store.get("records", null);
    if (!Array.isArray(saved)) return user ? [] : seedHistory(today);
    return saved.filter((r) => r && typeof r.date === "string" && RATES[r.visit_type] && BENEFICIARIES.some((b) => b.id === r.beneficiaryId));
  }
  const state = {
    records: loadRecords(),
    due: store.get("due", {}),
    doneToday: store.get("done_" + todayIso, []),
    consent: store.get("consent", {}), // beneficiary id -> date permission was given
    born: store.get("born", {}),
    reports: store.get("reports", []),
    mode: "idle", // idle | ask_name | ask_consent | ask_field | confirm_value | checklist | confirm | confirm_undo
    draft: null, pending: null, fails: 0, llm: false,
    lang: LANG[device.get("lang", "hi")] ? device.get("lang", "hi") : "hi",
  };
  // next visit and birth date of a family that has none recorded yet
  function fillDates() {
    for (const b of BENEFICIARIES) {
      if (state.due[b.id] === undefined) state.due[b.id] = b.due || addDays(b.dueOffset || 0);
      if (state.born[b.id] === undefined && (b.birthDate || b.bornDaysAgo != null)) state.born[b.id] = b.birthDate || addDays(-b.bornDaysAgo);
    }
  }
  fillDates();
  const T = () => LANG[state.lang]; // the language of the screen, the voice and the listening
  const UI = () => T().ui;
  const intentOf = (text) => P.detectIntent(text, state.lang);
  // true only if everything reached storage
  const persist = () => [store.set("records", state.records), store.set("due", state.due), store.set("done_" + todayIso, state.doneToday), store.set("consent", state.consent), store.set("born", state.born),
    store.set("people", user ? BENEFICIARIES : BENEFICIARIES.filter((b) => !SAMPLE.includes(b))), store.set("reports", state.reports)].every(Boolean);
  const live = () => state.records.filter((r) => !r.deleted); // deleted visits stay only so the server learns of it
  const byId = (id) => BENEFICIARIES.find((b) => b.id === id);
  // what the visit is for, in the chosen language
  const noteFor = (b) => (b.note ? T().note(b) : [T().types[b.type], b.type === "ANC" && b.pregnancyMonth ? T().readMonth(b.pregnancyMonth) : "", b.village].filter(Boolean).join(", "));
  const fmtDate = (isoStr) => { const d = new Date(isoStr + "T00:00:00"); return `${d.getDate()} ${T().months[d.getMonth()]}`; };
  const rupee = (n) => "₹" + n.toLocaleString("en-IN");

  // ---------- Speaking back (text-to-speech + on-screen bubble) ----------
  const voiceFor = (code) => { const v = speechSynthesis.getVoices(); return v.find((x) => x.lang === code) || v.find((x) => x.lang.startsWith(code.slice(0, 2))) || null; };
  let lastReply = "", speechTurn = 0, voiceTurn = false; // voiceTurn: the ASHA last answered with the mic
  function say(text) {
    lastReply = text;
    $("reply").textContent = text;
    showStep();
    speak(text);
  }
  const listenAfter = (turn) => { if (turn === speechTurn && voiceTurn && state.mode !== "idle" && $("autoListen").checked) startListening(); };
  function speak(text) {
    if (native) {
      const turn = ++speechTurn;
      return native.stop().then(() => turn === speechTurn && native.speak(text, T().code).then(() => listenAfter(turn))).catch(() => {});
    }
    if (!("speechSynthesis" in window)) return;
    const turn = ++speechTurn;
    speechSynthesis.cancel();
    const sentences = text.split(/(?<=[।?!])\s+/);
    sentences.forEach((sentence, i) => {
      const u = new SpeechSynthesisUtterance(sentence);
      u.lang = T().code; u.rate = 0.95;
      const voice = voiceFor(u.lang);
      if (voice) u.voice = voice;
      // open the mic only after the last sentence of a question that is still current
      if (i === sentences.length - 1) u.onend = () => listenAfter(turn);
      speechSynthesis.speak(u);
    });
  }
  function stopSpeaking() { speechTurn++; if (native) native.stop(); else if ("speechSynthesis" in window) speechSynthesis.cancel(); }

  // ---------- Readout language ----------
  async function checkVoice() {
    const { code, noVoice } = T();
    let found = true;
    if (native) found = await native.hasVoice(code).catch(() => true);
    else if ("speechSynthesis" in window) found = !speechSynthesis.getVoices().length || Boolean(voiceFor(code));
    if (code === T().code) $("voiceNote").textContent = found ? "" : noVoice;
  }
  let shownDangers = [];
  // Puts every fixed label on screen into the chosen language, and listens in it too
  function showLang() {
    const ui = UI();
    for (const code of Object.keys(LANG)) $("lang-" + code).setAttribute("aria-pressed", String(code === state.lang));
    const each = (attr, apply) => document.querySelectorAll(`[${attr}]`).forEach((el) => apply(el, ui[el.getAttribute(attr)]));
    each("data-t", (el, text) => (el.textContent = text));
    each("data-t-label", (el, text) => el.setAttribute("aria-label", text));
    each("data-t-placeholder", (el, text) => el.setAttribute("placeholder", text));
    if (document.documentElement) document.documentElement.lang = state.lang;
    document.title = ui.title;
    $("dangerText").textContent = shownDangers.map((d) => T().danger[d] || d).join(", ");
    if (rec) rec.lang = T().code; else $("micHint").textContent = ui.noSpeech;
    showSamples();
    showAccount();
  }
  function setLang(code) {
    if (code === state.lang) return;
    state.lang = code; device.set("lang", code);
    if (listening) { gotResult = true; rec.stop(); }
    voiceTurn = false; $("syncNote").textContent = ""; showLang(); renderAll(); updateNet(); checkVoice(); reprompt();
  }
  // An open question is asked again in the new language, so it is not lost
  function reprompt() {
    if (state.mode === "confirm_undo") return askUndo();
    if (state.draft) {
      const p = state.pending;
      if (state.mode === "ask_name") return askName(p.options, p.ambiguous);
      if (state.mode === "ask_consent") return askConsent();
      if (state.mode === "ask_field") return askField(p.field);
      if (state.mode === "confirm_value") return askImplausible(p.issue);
      if (state.mode === "confirm") return showConfirm();
      if (state.mode === "checklist") refreshChecklist();
    }
    say(T().switched);
  }

  // Where the visit stands: 1 speak, 2 consent, 3 check, 4 saved
  const STEP_OF = { ask_name: 1, ask_consent: 2, ask_field: 3, confirm_value: 3, checklist: 3, confirm: 3 };
  let shownStep = 0;
  function showStep(done) {
    const step = done || (state.draft ? STEP_OF[state.mode] : 0);
    $("steps").classList.toggle("hidden", !step);
    $("overview").classList.toggle("hidden", Boolean(state.draft));
    Array.from($("steps").children).forEach((li, i) => { li.classList.toggle("now", i + 1 === step && !done); li.classList.toggle("past", i + 1 < step || Boolean(done)); });
    $("checklist").classList.toggle("hidden", state.mode !== "checklist");
    document.body.classList.toggle("visiting", state.mode === "checklist");
    if (step && (step !== shownStep || done)) $("scroll").scrollTop = 0;
    shownStep = step;
  }
  function setChoices(items) {
    const box = $("choices"); box.innerHTML = "";
    items.forEach(({ label, onClick, kind }) => { const b = document.createElement("button"); b.textContent = label; b.className = kind || ""; b.onclick = () => { voiceTurn = false; stopListening(); onClick(); }; box.appendChild(b); });
  }
  const yesNo = (yesLabel, noLabel, onYes, onNo) => setChoices([{ label: yesLabel, kind: "yes", onClick: onYes }, { label: noLabel, kind: "no", onClick: onNo }]);

  // ---------- Listening (browser speech recognition, Hindi) ----------
  const SR = native ? native.Recognition : window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null, listening = false, gotResult = false, discard = false;
  // closes the mic when the question it was opened for is over; anything half heard is thrown away
  function stopListening() {
    if (!rec || !listening) return;
    discard = true; gotResult = true;
    if (rec.abort) rec.abort(); else rec.stop();
    setListening(false);
  }
  if (SR) {
    rec = new SR();
    rec.lang = T().code; rec.interimResults = true; rec.maxAlternatives = 1; rec.continuous = false;
    rec.onresult = (e) => {
      if (discard) return;
      const r = e.results[e.results.length - 1];
      $("liveText").textContent = "“" + r[0].transcript + "”";
      if (r.isFinal) { gotResult = true; voiceTurn = true; handleTranscript(r[0].transcript, r[0].confidence); }
    };
    rec.onerror = (e) => {
      if (discard) return;
      gotResult = true; // the error message replaces the "no speech" message
      if (e.error === "no-speech") handleNoise();
      else if (e.error === "not-allowed") say(T().micPermission);
      else if (e.error === "audio-capture") say(T().noMic);
      else if (e.error === "network") { say(T().needNetwork); $("typeBox").open = true; }
      else if (e.error !== "aborted") { say(T().voiceDown); $("typeBox").open = true; }
    };
    rec.onend = () => { setListening(false); if (!gotResult) handleNoise(); };
  }
  function setListening(on) { listening = on; $("micBtn").classList.toggle("listening", on); $("micHint").textContent = on ? UI().listening : ""; }
  function startListening() {
    if (!rec || listening) return;
    stopSpeaking();
    gotResult = false; discard = false; $("liveText").textContent = "";
    try { rec.start(); setListening(true); } catch { /* already started */ }
  }
  $("micBtn").onclick = () => {
    if (!rec) { $("typeBox").open = true; return; }
    if (listening) { gotResult = true; voiceTurn = false; rec.stop(); return; } // stopping on purpose is not noise; speech already heard still arrives
    startListening();
  };
  $("repeatBtn").onclick = () => speak(lastReply || $("reply").textContent);
  $("typeBtn").onclick = () => { voiceTurn = false; stopSpeaking(); $("typeBox").open = !$("typeBox").open; };
  $("autoListen").checked = store.get("auto", true);
  $("autoListen").onchange = () => store.set("auto", $("autoListen").checked);

  // ---------- Noise / silence handling ----------
  function handleNoise() {
    state.fails++;
    if (state.fails >= 2) {
      say(T().noiseAgain);
      showManualFallback();
    } else {
      say(T().noiseFirst);
    }
  }

  // ---------- Main conversation loop ----------
  let busy = false; // true while waiting for the optional AI
  async function handleTranscript(text, confidence) {
    if (busy) return;
    if (!text || !text.trim() || (confidence > 0 && confidence < 0.6)) return handleNoise();
    state.fails = 0;
    hideManual();
    const intent = intentOf(text);

    if (intent === "undo" && state.mode !== "confirm_undo") return askUndo();

    switch (state.mode) {
      case "ask_name": return answerName(text);
      case "ask_consent": return answerConsent(intent);
      case "ask_field": return answerField(text);
      case "confirm_value": return answerImplausible(text, intent);
      case "confirm_undo": return intent === "yes" ? undoLast() : (state.mode = "idle", setChoices([]), say(T().nothingRemoved));
      case "confirm": return answerConfirm(text, intent);
      case "confirm_submit": return intent === "yes" ? submitReport() : cancelSubmit();
      case "checklist": return answerChecklist(text, intent);
    }

    // idle: is this a visit note or a command?
    const { fields, match } = P.extractVisit(text, BENEFICIARIES, today);
    if (match.status === "none" && ["earnings", "today", "tomorrow", "claim", "submit"].includes(intent)) return runCommand(intent);
    if (match.status === "none" && !P.hasVisitData(fields)) return say(T().notUnderstood);
    const draft = (state.draft = { fields, match });
    switchTab("home"); // the visit is shown on the first screen, wherever it was spoken
    busy = true;
    try { await enrichWithAI(text); } finally { busy = false; }
    if (state.draft === draft) processDraft();
  }

  // Optional AI: only fills fields the built-in parser left empty.
  async function enrichWithAI(text) {
    if (!state.llm) return;
    try {
      const ctrl = new AbortController(); setTimeout(() => ctrl.abort(), 4000);
      const r = await fetch(server() + "/api/extract", {
        method: "POST", headers: headers(), signal: ctrl.signal,
        body: JSON.stringify({ transcript: text, beneficiaries: BENEFICIARIES.map((b) => b.roman) }),
      });
      if (!r.ok) return;
      const { fields: raw } = await r.json();
      if (!state.draft) return;
      const f = state.draft.fields;
      // The AI may only suggest a name. The ASHA still chooses it.
      if (!f.beneficiary_id && raw && raw.beneficiary_name) {
        const x = BENEFICIARIES.find((y) => y.roman.toLowerCase() === String(raw.beneficiary_name).toLowerCase());
        if (x) state.draft.match = { status: "ambiguous", options: [x.id] };
      }
      const ai = P.sanitizeAI(raw, text);
      for (const k of ["visit_type", "pregnancy_month", "bp_systolic", "bp_diastolic", "next_visit_date"]) if (f[k] == null && ai[k] != null) f[k] = ai[k];
      if (!f.medicines.length && ai.medicines) f.medicines = ai.medicines;
    } catch { /* timeout or offline: keep the built-in result */ }
  }

  function processDraft(changedKeys) {
    const d = state.draft, f = d.fields;
    $("visitCard").classList.add("hidden"); hideManual(); setChoices([]); // shown again only when relevant
    // 1. Who was visited?
    if (!f.beneficiary_id) {
      const opts = d.match.status === "ambiguous" ? d.match.options : dueToday().map((b) => b.id).slice(0, 4);
      return askName(opts, d.match.status === "ambiguous");
    }
    if (!f.visit_type) f.visit_type = byId(f.beneficiary_id).type;
    if (!state.consent[f.beneficiary_id]) return askConsent();
    const warned = showDanger(f); // shown before any question, so nothing can delay it
    // 2. Anything that sounds misheard?
    const issues = P.implausible(f, today);
    if (issues.length) return askImplausible(issues[0], warned);
    if (f.invalid_date) { f.invalid_date = false; return askField("next_visit_date", T().dateInvalid); }
    const person = byId(f.beneficiary_id);
    if (f.visit_type === "ANC" && f.pregnancy_month == null) f.pregnancy_month = person.pregnancyMonth ?? null; // editable on the checklist
    // 3. Anything required that is missing?
    const missing = P.missingFields(f);
    if (missing.length) return askField(missing[0]);
    // 4. Pregnancy and newborn visits continue on the checklist; others are read back
    if (V.VISITS[f.visit_type]) return openChecklist();
    showConfirm(changedKeys);
  }

  // Spoken permission, asked once per beneficiary before anything is saved
  function askConsent() {
    state.mode = "ask_consent";
    const f = state.draft.fields, name = byId(f.beneficiary_id).name;
    const warned = showDanger(f);
    say(warned + T().consent(name));
    yesNo(T().consentYes, T().consentNo, () => answerConsent("yes"), () => answerConsent("no"));
  }
  function answerConsent(intent) {
    if (state.mode !== "ask_consent") return;
    if (intent === "yes") {
      state.consent[state.draft.fields.beneficiary_id] = todayIso; persist();
      setChoices([]); state.mode = "idle"; return processDraft();
    }
    if (intent === "no") { const warned = showDanger(state.draft.fields); dropDraft(true); return say(warned + T().consentRefused); }
    say(T().consentRepeat);
  }
  // A danger sign is shown even if nothing gets saved
  function showDanger(f) {
    const dangers = dangerList(f);
    $("dangerBanner").classList.toggle("hidden", !dangers.length);
    if (!dangers.length) return "";
    shownDangers = dangers;
    $("dangerText").textContent = dangers.map((d) => T().danger[d] || d).join(", ");
    return T().dangerWarning($("dangerText").textContent);
  }
  function dropDraft(keepDanger) {
    stopListening();
    state.draft = null; state.mode = "idle"; setChoices([]); hideManual();
    $("visitCard").classList.add("hidden");
    $("checklist").classList.add("hidden");
    if (!keepDanger) $("dangerBanner").classList.add("hidden");
    showStep();
  }

  function askName(optionIds, ambiguous) {
    state.mode = "ask_name"; state.pending = { options: optionIds, ambiguous };
    const names = optionIds.map((id) => byId(id).name);
    say(!ambiguous ? T().whoUnknown : names.length > 1 ? T().whoOf(names) : T().whoOne(names[0]));
    setChoices([...optionIds.map((id) => ({ label: byId(id).name, onClick: () => chooseName(id) })),
      { label: T().noneOfThese, kind: "no", onClick: () => { dropDraft(); say(T().notRecorded); } }]);
  }
  function answerName(text) {
    const t = P.normalize(text);
    const opts = state.pending.options;
    if (/(रद्द|radd|cancel|कोई नहीं|कोणी नाही|koi nahi)/.test(t)) { dropDraft(); return say(T().notRecorded); }
    if (opts.length === 1 && intentOf(text) === "yes") return chooseName(opts[0]);
    if (/(pehla|पहला|पहली|first)/.test(t) && opts[0]) return chooseName(opts[0]);
    if (/(doosra|dusra|दूसरा|दूसरी|second)/.test(t) && opts[1]) return chooseName(opts[1]);
    const m = P.matchBeneficiary(P.convertNumbers(text), BENEFICIARIES);
    if (m.status === "matched") return chooseName(m.id);
    const words = t.split(" ");
    // a surname picks someone only if exactly one option has it ("देवी" is shared by many)
    const hits = opts.filter((id) => byId(id).aliases.some((a) => words.includes(a.split(" ").pop())));
    if (hits.length === 1 && m.status === "none") return chooseName(hits[0]);
    say(T().nameAgain);
  }
  function chooseName(id) {
    setChoices([]);
    state.draft.fields.beneficiary_id = id; state.draft.match = { status: "matched", id };
    state.mode = "idle"; processDraft();
  }

  function askField(field, prefix = "") {
    state.mode = "ask_field"; state.pending = { field };
    say(prefix + T().ask[field]);
    if (field === "bp") setChoices([{ label: T().bpNotMeasured, kind: "no", onClick: skipBP }]);
    if (state.fails >= 2) showManual(field);
  }
  const NOT_MEASURED = /(नहीं नापा|नही नापा|नहीं लिया|पता नहीं|मोजला नाही|मोजले नाही|माहीत नाही|माहित नाही|nahi napa|nahi naapa|nahi liya|pata nahi|not measured|skip)/;
  function skipBP() {
    if (state.mode !== "ask_field" && state.mode !== "confirm_value") return;
    state.draft.fields.bp_systolic = null; state.draft.fields.bp_diastolic = null;
    state.fails = 0; state.mode = "idle"; processDraft();
  }
  function answerField(text) {
    if (state.mode !== "ask_field") return;
    const { field } = state.pending, f = state.draft.fields;
    const nums = (P.convertNumbers(text).match(/\d+/g) || []).map(Number);
    if (field === "bp") {
      if (NOT_MEASURED.test(P.normalize(text))) return skipBP();
      const ex = P.extractVisit("बीपी " + text, [], today).fields;
      if (ex.bp_systolic && ex.bp_diastolic) { f.bp_systolic = ex.bp_systolic; f.bp_diastolic = ex.bp_diastolic; }
      else if (nums.length >= 2) { f.bp_systolic = nums[0]; f.bp_diastolic = nums[1]; }
      else return say(T().bpBothNumbers);
    } else if (field === "pregnancy_month") {
      if (!nums.length) return say(T().monthAsNumber);
      f.pregnancy_month = nums[0];
    } else if (field === "next_visit_date") {
      const date = P.extractDate(P.convertNumbers(text), today);
      if (!date) return say(T().sayDate);
      f.next_visit_date = date;
    }
    state.fails = 0; state.mode = "idle"; processDraft([field === "bp" ? "bp_systolic" : field]);
  }

  function askImplausible(issue, warned = "") {
    const { field, value } = issue;
    state.mode = "confirm_value"; state.pending = { issue };
    if (field === "bp_systolic" && value > 260 && value / 10 >= 60 && value / 10 <= 260) {
      state.pending.suggest = Math.round(value / 10);
      yesNo(T().yes, T().no, () => answerImplausible("हाँ", "yes"), () => answerImplausible("नहीं", "no"));
      return say(warned + T().bpDoubt(value, state.pending.suggest));
    }
    if (field === "next_visit_date") { state.draft.fields.next_visit_date = null; return askField("next_visit_date", T().datePast); }
    if (field === "pregnancy_month") { state.draft.fields.pregnancy_month = null; return askField("pregnancy_month", T().monthRange(value)); }
    state.draft.fields.bp_systolic = null; state.draft.fields.bp_diastolic = null;
    askField("bp", warned + T().bpWrong(value));
  }
  function answerImplausible(text, intent) {
    const { issue, suggest } = state.pending;
    setChoices([]);
    if (intent === "yes" && suggest) { state.draft.fields[issue.field] = suggest; state.mode = "idle"; return processDraft([issue.field]); }
    const nums = (P.convertNumbers(text).match(/\d+/g) || []).map(Number).filter((n) => n >= 30 && n <= 260);
    if (nums.length >= 2) state.draft.fields.bp_diastolic = nums[1];
    if (nums.length) { state.draft.fields.bp_systolic = nums[0]; state.mode = "idle"; return processDraft(["bp_systolic"]); }
    state.draft.fields.bp_systolic = null; askField("bp", T().okay);
  }

  // ---------- Guided checklist (pregnancy and newborn) ----------
  const daysSince = (isoDate) => Math.round((new Date(todayIso) - new Date(isoDate)) / 86400000);
  const birthDate = (id) => state.born[id] || null;

  function openChecklist() {
    const d = state.draft, f = d.fields, type = f.visit_type;
    const first = !d.answers;
    if (first) {
      const existing = sameToday(f);
      const old = (existing && existing.fields) || {};
      d.answers = { ...(old.answers || {}) };
      for (const n of V.VISITS[type].numbers) if (f[n.id] == null && old[n.id] != null) f[n.id] = old[n.id];
      d.answers = V.applyHeard(type, d.answers, f);
      d.heard = [...f.danger_signs];
      if (type === "newborn") {
        const born = birthDate(f.beneficiary_id);
        f.hbnc_day = old.hbnc_day || (born ? daysSince(born) : null);
      }
      d.cursor = null;
    }
    state.mode = "checklist";
    const had = dangerList(f);
    refreshChecklist();
    const name = byId(f.beneficiary_id).name;
    const warned = had.length || dangerList(f).length ? showDanger(f) : "";
    say(warned + (sameToday(f) ? T().changesToday : "") + T().fillChecklist(name));
  }

  const currentQuestion = () => {
    const d = state.draft, list = V.items(d.fields.visit_type);
    return list.find((q) => q.id === d.cursor) || list.find((q) => !d.answers[q.id]) || null;
  };

  function refreshChecklist() {
    const d = state.draft, f = d.fields, visit = V.VISITS[f.visit_type];
    f.danger_signs = V.dangerSigns(f.visit_type, d.answers, f, d.heard);
    for (const q of V.items(f.visit_type)) {
      if (!q.med) continue;
      if (d.answers[q.id] === "yes" && !f.medicines.includes(q.med)) f.medicines.push(q.med);
      if (d.answers[q.id] === "no") f.medicines = f.medicines.filter((m) => m !== q.med);
    }
    showDanger(f);
    const current = currentQuestion();
    const all = V.items(f.visit_type);
    const done = all.filter((q) => d.answers[q.id]).length;
    const option = (q, value, label) => `<button data-q="${q.id}" data-v="${value}" aria-pressed="${(d.answers[q.id] || "") === value}">${label}</button>`;
    const row = (q) => {
      const answer = d.answers[q.id];
      const state_ = !answer ? "blank" : q.sign && answer === q.bad ? "alert" : "done";
      return `<li class="q ${state_}${current && current.id === q.id ? " current" : ""}"><p>${T().question(q)}</p><div class="opts">${option(q, "yes", T().answers.yes)}${option(q, "no", T().answers.no)}${option(q, "", T().answers.skip)}</div></li>`;
    };
    const number = (n) => `<label>${T().numberLabel(n)}<input type="number" inputmode="decimal" step="${n.step}" data-n="${n.id}" value="${f[n.id] ?? ""}"></label>`;
    const days = visit.days ? `<div class="days"><span>${UI().whichDay}</span>${visit.days.map((n) => `<button data-day="${n}" aria-pressed="${f.hbnc_day === n}">${n}</button>`).join("")}</div>` : "";
    $("checklist").innerHTML =
      `<div class="visithead"><h2>${byId(f.beneficiary_id).name}</h2><p>${T().label(visit.title)}${f.hbnc_day != null ? `, ${UI().birthDay} ${f.hbnc_day}` : ""}</p>
        <div class="meter"><i style="width:${Math.round((done / all.length) * 100)}%"></i></div><small>${done} / ${all.length} ${UI().answered}</small></div>${days}` +
      visit.sections.map((s) => `<h3>${T().label(s.title)}</h3><ul class="qlist">${s.items.map(row).join("")}</ul>`).join("") +
      `<h3>${UI().measures}</h3><div class="numbers">${visit.numbers.map(number).join("")}</div>
       <p class="source">${UI().source}: ${T().label(visit.source)}. ${UI().demoList}</p>
       <div class="actions"><button class="ghost" data-act="cancel">${UI().cancelVisit}</button><button class="primary" data-act="save">${UI().saveVisit}</button></div>`;
  }

  // One new danger sign is announced once, as soon as it is recorded
  function changeAnswers(change) {
    const f = state.draft.fields, before = dangerList(f);
    change();
    state.draft.gapsOk = false;
    refreshChecklist();
    const added = dangerList(f).filter((s) => !before.includes(s));
    if (added.length) say(showDanger(f));
    return added.length > 0;
  }
  function setAnswer(id, value) {
    return changeAnswers(() => {
      const d = state.draft;
      if (value) d.answers[id] = value; else delete d.answers[id];
      const q = V.items(d.fields.visit_type).find((x) => x.id === id);
      if (q.sign) d.heard = d.heard.filter((s) => !q.heard.includes(s) && s !== q.sign); // a tapped answer replaces what was heard
      d.cursor = null;
    });
  }
  function setNumber(id, raw) {
    const f = state.draft.fields, spec = V.VISITS[f.visit_type].numbers.find((n) => n.id === id);
    const value = raw === "" ? null : Number(raw);
    if (value != null && !(value >= spec.min && value <= spec.max)) { refreshChecklist(); return say(T().numberWrong(T().numberLabel(spec), raw)); }
    changeAnswers(() => (f[id] = value));
  }

  const SKIP = /(नहीं पूछा|नही पूछा|पता नहीं|विचारले नाही|विचारलं नाही|माहीत नाही|nahi pucha|nahi poocha|pata nahi|skip|आगे|पुढे|aage)/;
  function answerChecklist(text, intent) {
    const d = state.draft, f = d.fields, t = P.normalize(text);
    if (/(सेव|save)/.test(t)) return saveChecklist();
    if (/(रद्द|radd|cancel)/.test(t)) { dropDraft(); return say(T().visitCancelled); }
    const q = currentQuestion();
    if (SKIP.test(t)) {
      const list = V.items(f.visit_type);
      const next = q && list.slice(list.indexOf(q) + 1).find((x) => !d.answers[x.id]);
      d.cursor = next ? next.id : null; refreshChecklist();
      return say(next ? T().question(next) : T().noMoreQuestions);
    }
    const { fields: ex, match } = P.extractVisit(text, BENEFICIARIES, today);
    if (match.status === "matched" && match.id !== f.beneficiary_id) return say(T().finishFirst);
    if (P.hasVisitData({ ...ex, visit_type: null })) {
      if (ex.bp_systolic != null && P.implausible(ex, today).some((i) => i.field.startsWith("bp"))) return say(T().bpUnclear);
      const alerted = changeAnswers(() => {
        d.answers = V.applyHeard(f.visit_type, d.answers, ex);
        d.heard = [...d.heard.filter((s) => !ex.danger_denied.includes(s)), ...ex.danger_signs];
        for (const k of ["pregnancy_month", "bp_systolic", "bp_diastolic", "next_visit_date"]) if (ex[k] != null) f[k] = ex[k];
        f.medicines = [...new Set([...f.medicines, ...ex.medicines])].filter((m) => !ex.medicines_denied.includes(m));
        d.cursor = null;
      });
      return alerted ? undefined : say(T().noted);
    }
    if (q && (intent === "yes" || intent === "no") && t.split(" ").length <= 3) {
      if (!setAnswer(q.id, intent)) { const next = currentQuestion(); say(next ? T().question(next) : T().allAnswered); }
      return;
    }
    say(T().checklistHelp);
  }

  function saveChecklist() {
    if (state.mode !== "checklist") return;
    const d = state.draft, f = d.fields;
    if ((f.bp_systolic == null) !== (f.bp_diastolic == null)) return say(T().bpHalf);
    const gaps = V.unaskedDanger(f.visit_type, d.answers);
    if (gaps && !d.gapsOk) { d.gapsOk = true; return say(T().unasked(gaps)); }
    if (f.visit_type === "newborn" && !f.next_visit_date) {
      const born = birthDate(f.beneficiary_id), day = f.hbnc_day != null && V.nextDay(f.hbnc_day);
      if (born && day) { const x = new Date(born + "T00:00:00"); x.setDate(x.getDate() + day); const due = P.iso(x); if (due > todayIso) f.next_visit_date = due; }
    }
    f.answers = d.answers;
    state.mode = "confirm";
    saveVisit();
  }

  // ---------- Read back + confirm ----------
  function readback(f, keys) {
    const parts = [];
    const want = (k) => !keys || keys.includes(k);
    if (!keys) parts.push(byId(f.beneficiary_id).name);
    if (want("pregnancy_month") && f.pregnancy_month) parts.push(T().readMonth(f.pregnancy_month));
    if ((want("bp_systolic") || want("bp_diastolic")) && f.bp_systolic) parts.push(T().readBP(f.bp_systolic, f.bp_diastolic ?? "?"));
    if (want("medicines") && f.medicines.length) parts.push(T().readMeds(f.medicines.map((m) => T().meds[m]).join(", ")));
    if (want("next_visit_date") && f.next_visit_date) parts.push(T().readNext(fmtDate(f.next_visit_date)));
    if (!keys && !f.medicines.length && f.visit_type) parts.push(T().types[f.visit_type]);
    return parts.join(", ") + T().isCorrect;
  }
  function dangerList(f) { const list = [...f.danger_signs]; if (P.highBP(f)) list.push("high BP"); return list; }

  function showConfirm(changedKeys) {
    const f = state.draft.fields;
    state.mode = "confirm";
    renderVisitCard(f, changedKeys);
    yesNo(T().yesSave, T().cancel, saveVisit, () => { dropDraft(); say(T().visitCancelled); });
    const dangers = dangerList(f);
    let msg = readback(f, changedKeys);
    if (!changedKeys && sameToday(f)) msg = T().changesOnYes + msg;
    const warned = showDanger(f);
    if (dangers.length && !changedKeys) msg = warned + msg;
    say(msg);
  }
  function renderVisitCard(f, changed = []) {
    const ui = UI();
    const rows = [
      ["user", ui.name, byId(f.beneficiary_id).name, "beneficiary_id"], ["clipboard", ui.work, T().types[f.visit_type], "visit_type"],
      ["calendar", ui.month, f.pregnancy_month ? T().readMonth(f.pregnancy_month) : "-", "pregnancy_month"],
      ["heart", ui.bp, f.bp_systolic ? `${f.bp_systolic}/${f.bp_diastolic ?? "?"}` : "-", "bp_systolic"],
      ["pill", ui.medicine, f.medicines.map((m) => T().meds[m]).join(", ") || "-", "medicines"],
      ["calendar", ui.nextVisit, f.next_visit_date ? fmtDate(f.next_visit_date) : "-", "next_visit_date"],
      ["wallet", ui.incentive, rupee(RATES[f.visit_type].amount), "x"],
    ];
    $("visitFields").innerHTML = rows.map(([icon, k, v, key]) => `<div class="f"><dt><svg class="ic"><use href="#i-${icon}"/></svg>${k}</dt><dd class="${(changed || []).includes(key) ? "changed" : ""}">${v}</dd></div>`).join("");
    $("visitCard").classList.remove("hidden");
    $("confirmState").textContent = ui.confirmPending;
  }
  // Corrections always win over "yes"
  function answerConfirm(text, intent) {
    const { fields: ex, match } = P.extractVisit(text, BENEFICIARIES, today);
    const f = state.draft.fields, changed = [];
    for (const k of ["pregnancy_month", "bp_systolic", "bp_diastolic", "next_visit_date"]) if (ex[k] != null && ex[k] !== f[k]) { f[k] = ex[k]; changed.push(k); }
    const meds = (ex.medicines.length ? ex.medicines : f.medicines).filter((m) => !ex.medicines_denied.includes(m));
    if (meds.join() !== f.medicines.join()) { f.medicines = meds; changed.push("medicines"); }
    if (ex.beneficiary_id && ex.beneficiary_id !== f.beneficiary_id) { f.beneficiary_id = ex.beneficiary_id; changed.push("beneficiary_id"); }
    if (ex.invalid_date) f.invalid_date = true;
    if (changed.length || f.invalid_date) return processDraft(changed);
    if (match.status === "ambiguous" && !match.options.includes(f.beneficiary_id)) return askName(match.options, true);
    if (intent === "no") return say(T().whatToChange);
    // "yes" with a number we could not place is not safe to save
    const heard = (P.convertNumbers(text).match(/\d{2,}/g) || []).map(Number);
    const known = [f.pregnancy_month, f.bp_systolic, f.bp_diastolic, Number((f.next_visit_date || "").slice(8))];
    if (intent === "yes" && heard.every((n) => known.includes(n))) return saveVisit();
    say(T().confirmFirst);
  }

  const sameToday = (f) => live().find((r) => r.date === todayIso && r.beneficiaryId === f.beneficiary_id && r.visit_type === f.visit_type);

  function saveVisit() {
    if (!state.draft || state.mode !== "confirm") return;
    const { invalid_date, medicines_denied, danger_denied, ...f } = state.draft.fields;
    const details = {
      consentDate: state.consent[f.beneficiary_id], confirmedAt: new Date().toISOString(),
      fields: { ...f, danger: dangerList(f) }, // transcript and audio are NOT stored
    };
    // Saying the same visit again corrects it. It is never paid twice.
    const existing = sameToday(f);
    if (existing && existing.reportId) { dropDraft(); return say(T().alreadySubmitted); }
    if (existing) touch(existing, details);
    else state.records.push({
      id: "r" + Date.now() + Math.random().toString(36).slice(2, 8), beneficiaryId: f.beneficiary_id, visit_type: f.visit_type, date: todayIso,
      amount: RATES[f.visit_type].amount, status: "pending", synced: false, updatedAt: Date.now(),
      prevDue: state.due[f.beneficiary_id], ...details,
    });
    state.due[f.beneficiary_id] = f.next_visit_date || addDays(30);
    if (!state.doneToday.includes(f.beneficiary_id)) state.doneToday.push(f.beneficiary_id);
    const stored = persist();
    dropDraft();
    renderAll(); sync();
    voiceTurn = false;
    if (!stored) return say(T().notStored);
    const refer = details.fields.danger.length > 0;
    say(T().saved(Boolean(existing), byId(f.beneficiary_id).name, fmtDate(state.due[f.beneficiary_id]), !f.next_visit_date, refer));
    if (refer) showDanger({ danger_signs: details.fields.danger.filter((x) => x !== "high BP"), bp_systolic: f.bp_systolic, bp_diastolic: f.bp_diastolic });
    showStep(4);
  }

  const lastToday = () => [...live()].reverse().find((r) => r.date === todayIso);
  // Every change to a saved record is queued for the server again
  function touch(r, changes) { Object.assign(r, changes, { synced: false, updatedAt: Math.max(Date.now(), (r.updatedAt || 0) + 1) }); }
  function askUndo() {
    if (state.draft) { dropDraft(); return say(T().draftCancelled); }
    const last = lastToday();
    if (!last) return say(T().nothingToRemove);
    state.mode = "confirm_undo";
    yesNo(T().yesRemove, T().no, undoLast, () => { state.mode = "idle"; setChoices([]); say(T().nothingRemoved); });
    say(T().removeAsk(byId(last.beneficiaryId).name));
  }
  function undoLast() {
    state.mode = "idle"; setChoices([]);
    const removed = lastToday();
    if (!removed) return;
    if (removed.reportId) return say(T().alreadySubmitted);
    touch(removed, { deleted: true, fields: {} });
    const id = removed.beneficiaryId;
    if (!live().some((r) => r.date === todayIso && r.beneficiaryId === id)) state.doneToday = state.doneToday.filter((x) => x !== id);
    if (removed.prevDue) state.due[id] = removed.prevDue;
    persist(); renderAll(); sync();
    say(T().removed(byId(id).name));
  }

  // ---------- Commands ----------
  function runCommand(intent) {
    if (intent === "earnings") { const s = totals(); return say(T().earnings(rupee(s.earned), rupee(s.paid), rupee(s.claimed - s.paid), rupee(s.pending))); }
    if (intent === "today") return briefing();
    if (intent === "tomorrow") return say(T().tomorrow(homes(BENEFICIARIES.filter((b) => state.due[b.id] === addDays(1)))));
    if (intent === "claim") { switchTab("claim"); return makeClaim(); }
    if (intent === "submit") { switchTab("claim"); return askSubmit(); }
  }
  function dueToday() { return BENEFICIARIES.filter((b) => state.due[b.id] <= todayIso && !state.doneToday.includes(b.id)); }
  const homes = (list) => list.map((b) => `${b.name}, ${noteFor(b)}`);
  function briefing() { say(T().briefing(WORKER.name, homes(dueToday()))); }

  // ---------- Ledger + claim ----------
  const thisMonth = () => live().filter((r) => r.date.slice(0, 7) === todayIso.slice(0, 7));
  function totals() {
    const m = thisMonth(), sum = (arr) => arr.reduce((a, r) => a + r.amount, 0);
    return { earned: sum(m), pending: sum(m.filter((r) => r.status === "pending")), claimed: sum(m.filter((r) => r.status !== "pending")), paid: sum(m.filter((r) => r.status === "paid")) };
  }
  function makeClaim() {
    const pend = thisMonth().filter((r) => r.status === "pending");
    if (!pend.length) { renderClaim(); return say(T().nothingToClaim); }
    pend.forEach((r) => touch(r, { status: "claimed" }));
    persist(); renderAll(); sync();
    const all = thisMonth().filter((r) => r.status !== "pending");
    say(T().claimReady(all.length, rupee(all.reduce((a, r) => a + r.amount, 0))));
  }

  // ---------- Monthly report to the supervisors, and the file export ----------
  const month = todayIso.slice(0, 7);
  const unsent = () => thisMonth().filter((r) => !r.reportId && r.status !== "paid");
  function askSubmit() {
    if (state.draft) return say(T().finishFirst);
    if (!user) return say(T().needAccount);
    const list = unsent();
    if (!list.length) return say(T().nothingToSubmit);
    state.mode = "confirm_submit";
    yesNo(T().yesSubmit, T().cancel, submitReport, cancelSubmit);
    say(T().submitAsk(list.length, rupee(list.reduce((a, r) => a + r.amount, 0))));
  }
  function cancelSubmit() { state.mode = "idle"; setChoices([]); say(T().notSubmitted); }
  async function submitReport() {
    if (state.mode !== "confirm_submit") return;
    state.mode = "idle"; setChoices([]);
    // everything saved on the phone must reach the server first
    await sync();
    if (state.records.some((r) => !r.synced)) return say(T().submitOffline);
    const r = await api("/api/reports", { month });
    if (!r.ok) return say(r.status === 409 ? T().nothingToSubmit : T().submitOffline);
    await sync();
    say(T().reportSent(r.data.report.visits, rupee(r.data.report.total)));
  }

  function monthCsv() {
    const asha = user ? { name: user.name, phone: user.phone, area: user.area } : { name: WORKER.name };
    return CSV.build([...thisMonth()].map((r) => CSV.row(r, byId(r.beneficiaryId), asha)));
  }
  function downloadCsv() {
    const name = `ashavaani-${month}.csv`, text = monthCsv();
    // the Android app opens the share sheet, so the file can go straight to WhatsApp or email
    if (native) return native.share(name, text).catch(() => say(T().csvFailed));
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
    link.download = name; document.body.appendChild(link); link.click(); link.remove();
    say(T().csvReady);
  }
  function renderReports() {
    $("reportList").innerHTML = state.reports.map((r) =>
      `<li><div><b>${UI().reportNo} ${r.id}</b><small>${r.visits} ${UI().visitsWord}, ${rupee(r.total)}${r.remark && r.status === "returned" ? ". " + r.remark : ""}</small></div><span class="st ${r.status}">${T().reportStatus[r.status]}</span></li>`).join("")
      || `<li><small>${user ? UI().noReports : UI().guestNoReports}</small></li>`;
  }

  // names are written into the page, so markup characters are dropped
  const tidy = (v) => String(v || "").replace(/[<>&"'`\\]/g, "").trim().slice(0, 60);
  function addPerson(input) {
    const name = tidy(input.name);
    if (name.length < 2) return say(T().personNeedsName);
    const type = RATES[input.type] ? input.type : "ANC", monthNo = Number(input.pregnancyMonth);
    const lower = name.toLowerCase(), first = lower.split(" ")[0];
    const person = {
      id: "p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name, roman: name, type, village: tidy(input.village),
      pregnancyMonth: type === "ANC" && monthNo >= 1 && monthNo <= 9 ? monthNo : null, birthDate: type === "newborn" ? input.birthDate || null : null,
      due: input.due || todayIso, aliases: [...new Set([lower, first])], updatedAt: Date.now(), synced: false,
    };
    BENEFICIARIES.push(person); fillDates();
    const stored = persist(); renderAll(); sync();
    $("personForm").reset?.(); $("addBox").open = false;
    say(stored ? T().personAdded(name) : T().notStored);
  }

  // ---------- Manual fallback (after 2 failed tries) ----------
  function hideManual() { $("manualPanel").classList.add("hidden"); }
  function showManualFallback() {
    if (state.mode === "ask_field") return showManual(state.pending.field);
    if (["ask_consent", "ask_name", "confirm_undo"].includes(state.mode)) return; // keep what is on screen
    if (state.mode === "confirm_value") { state.draft.fields.bp_systolic = null; return askField("bp"); }
    if (state.mode === "confirm") return; // save and cancel buttons are already showing
    setChoices(dueToday().map((b) => ({ label: b.name, onClick: () => { switchTab("home"); state.draft = { fields: P.extractVisit("", [], today).fields, match: { status: "none" } }; chooseName(b.id); } })));
    $("typeBox").open = true;
  }
  function showManual(field) {
    const body = $("manualBody");
    $("manualPanel").classList.remove("hidden");
    if (field === "bp") {
      $("manualTitle").textContent = UI().typeBP;
      body.innerHTML = `<div class="row"><input id="mSys" inputmode="numeric" placeholder="${UI().upper}"><input id="mDia" inputmode="numeric" placeholder="${UI().lower}"><button class="primary" id="mOk">${UI().ok}</button></div>`;
      $("mOk").onclick = () => answerField(`${$("mSys").value} बाय ${$("mDia").value}`);
    } else if (field === "pregnancy_month") {
      $("manualTitle").textContent = UI().chooseMonth;
      body.innerHTML = `<div class="numpad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button data-n="${n}">${n}</button>`).join("")}</div>`;
      body.querySelectorAll("button").forEach((b) => (b.onclick = () => answerField(b.dataset.n + " महीना")));
    } else {
      $("manualTitle").textContent = UI().nextDate;
      body.innerHTML = `<div class="row"><input type="date" id="mDate" min="${todayIso}"><button class="primary" id="mOk">${UI().ok}</button></div>`;
      $("mOk").onclick = () => {
        const value = $("mDate").value;
        if (state.mode !== "ask_field" || !value) return say(T().pickDate);
        state.draft.fields.next_visit_date = value; state.fails = 0; state.mode = "idle"; processDraft(["next_visit_date"]);
      };
    }
  }

  // ---------- Accounts and offline-first sync ----------
  // The website talks to its own server. The Android app needs the address typed in once.
  const server = () => (native ? device.get("server", "") : "");
  const canReachServer = () => !native || Boolean(server());
  // health data goes only over HTTPS; plain HTTP is allowed for a computer on the USB cable
  function setServer(value) {
    if (!native) return true;
    const url = String(value || "").trim().replace(/\/+$/, "");
    if (!/^(https:\/\/.+|http:\/\/localhost(:\d+)?)$/i.test(url)) return false;
    return device.set("server", url);
  }
  const headers = () => ({ "Content-Type": "application/json", ...(session ? { Authorization: "Bearer " + session.token } : {}) });
  async function api(path, body) {
    const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), 10000);
    try {
      const r = await fetch(server() + path, { method: body ? "POST" : "GET", headers: headers(), body: body && JSON.stringify(body), signal: ctrl.signal });
      return { ok: r.ok, status: r.status, data: await r.json().catch(() => ({})) };
    } catch {
      return { ok: false, status: 0, data: {} };
    } finally { clearTimeout(timer); }
  }

  // Takes the server's copy, but keeps anything changed here that has not been sent yet
  function merge(local, incoming) {
    for (const item of incoming) {
      const mine = local.find((x) => x.id === item.id);
      if (!mine) local.push({ ...item, synced: true });
      else if (mine.synced !== false || item.reportId) Object.assign(mine, item, { synced: true });
    }
  }
  let syncing = null;
  function sync() {
    if (syncing) return syncing.then(sync);
    if (!user || !navigator.onLine || !canReachServer()) { updateNet(); return Promise.resolve(); }
    syncing = exchange().finally(() => (syncing = null));
    return syncing.then((more) => (more ? sync() : undefined));
  }
  // one round: send up to 100 changes, receive everything. Returns true if changes are still waiting.
  async function exchange() {
    updateNet();
    const unsent = (list) => list.filter((x) => x.synced === false).slice(0, 100).map((x) => ({ ...x })); // snapshot of what is sent
    const people = unsent(BENEFICIARIES), records = unsent(state.records);
    const r = await api("/api/sync", { people, records });
    $("syncNote").textContent = r.status === 401 ? UI().signInAgain : "";
    if (!r.ok) return false;
    const rejected = r.data.rejectedIds || [];
    // something changed while the request was in flight stays queued
    for (const [list, sent] of [[BENEFICIARIES, people], [state.records, records]])
      sent.forEach((s) => { const x = list.find((y) => y.id === s.id); if (x && x.updatedAt === s.updatedAt && !rejected.includes(s.id)) x.synced = true; });
    merge(BENEFICIARIES, r.data.people || []);
    merge(state.records, r.data.records || []);
    state.reports = r.data.reports || [];
    if (r.data.anmPhone !== undefined) { WORKER.anmPhone = r.data.anmPhone; $("callAnm").href = "tel:" + WORKER.anmPhone; }
    fillDates();
    // a visit recorded on another phone also counts for today
    for (const x of live()) if (x.date === todayIso && !state.doneToday.includes(x.beneficiaryId)) state.doneToday.push(x.beneficiaryId);
    persist(); renderAll();
    if (rejected.length) { $("syncNote").textContent = UI().rejected; return false; }
    return [...BENEFICIARIES, ...state.records].some((x) => x.synced === false);
  }
  function updateNet() {
    const on = navigator.onLine, waiting = user ? [...BENEFICIARIES, ...state.records].filter((x) => x.synced === false).length : 0;
    $("netBadge").textContent = on ? UI().online : UI().offline;
    $("netBadge").className = "badge " + (on ? "ok" : "off");
    $("syncBadge").textContent = `${UI().syncPending}: ${waiting}`;
    $("syncBadge").classList.toggle("hidden", waiting === 0);
  }

  function signIn(data) {
    device.set("session", data); device.set("guest", false);
    if (data.user.role === "asha") {
      try { localStorage.removeItem("asha_staff"); } catch { /* nothing kept */ }
      return location.reload();
    }
    // supervisors work on the dashboard
    try { localStorage.setItem("asha_staff", JSON.stringify(data)); } catch { /* sign in again there */ }
    device.set("session", null);
    location.href = "dashboard.html";
  }
  function signOut() {
    const leave = () => { device.set("session", null); device.set("guest", false); location.reload(); };
    if (!user) return leave();
    // visits not yet sent stay on the phone and go with the next sign-in
    api("/api/logout", {}).then(leave);
  }
  function guest() { device.set("guest", true); document.body.classList.remove("signedout"); say(T().idle); }
  function showAccount() {
    $("accountName").textContent = user ? `${user.name} (${user.phone}), ${UI().area} ${user.area}` : UI().guestAccount;
    $("signOut").textContent = user ? UI().signOut : UI().login;
    $("topSignOut").textContent = user ? UI().signOut : UI().login;
  }
  window.addEventListener("online", sync);
  window.addEventListener("focus", () => { if (!state.draft && P.iso(new Date()) !== todayIso) location.reload(); });
  window.addEventListener("offline", () => updateNet());

  // ---------- Rendering ----------
  function renderAll() {
    const s = totals();
    $("doneCount").textContent = state.doneToday.length; $("leftCount").textContent = dueToday().length;
    $("lEarned").textContent = rupee(s.earned); $("lClaimed").textContent = rupee(s.claimed); $("lPaid").textContent = rupee(s.paid);
    const due = BENEFICIARIES.filter((b) => state.due[b.id] <= todayIso || state.doneToday.includes(b.id));
    $("dueList").innerHTML = due.map((b) => {
      const done = state.doneToday.includes(b.id);
      return `<li class="${done ? "done" : ""}"><button data-visit="${b.id}"><span class="avatar">${done ? "✓" : b.name.charAt(0)}</span><span class="who"><b>${b.name}</b><small>${noteFor(b)}</small></span>${done ? `<span class="st paid">${UI().done}</span>` : ""}</button></li>`;
    }).join("") || `<li>${UI().noVisits}</li>`;
    $("ledgerRows").innerHTML = [...thisMonth()].reverse().map((r) =>
      `<tr><td>${fmtDate(r.date)}</td><td>${byId(r.beneficiaryId).name}</td><td>${T().types[r.visit_type]}</td><td>${r.amount}</td>
       <td><span class="st ${r.status}">${T().status[r.status]}</span>${r.status === "claimed" && !user ? ` <button class="ghost" data-pay="${r.id}">${UI().markPaid}</button>` : ""}</td></tr>`).join("");
    document.querySelectorAll("[data-pay]").forEach((b) => (b.onclick = () => { touch(state.records.find((r) => r.id === b.dataset.pay), { status: "paid" }); persist(); renderAll(); sync(); }));
    $("todayText").textContent = fmtDate(todayIso);
    $("peopleCount").textContent = BENEFICIARIES.length;
    $("allPeople").innerHTML = BENEFICIARIES.map((b) => `<li><button data-visit="${b.id}"><span class="avatar">${b.name.charAt(0)}</span><span class="who"><b>${b.name}</b><small>${noteFor(b)}. ${UI().nextVisit}: ${fmtDate(state.due[b.id])}</small></span></button></li>`).join("")
      || `<li><small>${UI().noFamilies}</small></li>`;
    renderReports();
    renderClaim();
  }
  function renderClaim() {
    const rows = thisMonth().filter((r) => r.status !== "pending");
    $("cWorker").textContent = WORKER.name; $("cMonth").textContent = `${T().months[today.getMonth()]} ${today.getFullYear()}`;
    $("claimRows").innerHTML = rows.map((r, i) => `<tr><td>${i + 1}</td><td>${fmtDate(r.date)}</td><td>${byId(r.beneficiaryId).name}</td><td>${T().rates[r.visit_type]}</td><td>${r.amount}</td></tr>`).join("") || `<tr><td colspan="5">${UI().noClaims}</td></tr>`;
    $("claimTotal").textContent = rows.reduce((a, r) => a + r.amount, 0);
  }
  function switchTab(name) {
    document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("active", t.dataset.tab === name));
    document.querySelectorAll(".panel").forEach((p) => p.classList.toggle("hidden", p.id !== "tab-" + name));
    $("scroll").scrollTop = 0;
  }

  // ---------- Wiring ----------
  function startVisit(id) {
    if (state.draft) return;
    voiceTurn = false;
    const b = byId(id);
    if (!V.VISITS[b.type]) return say(T().tellWork(b.name, noteFor(b)));
    const fields = { ...P.extractVisit("", [], today).fields, beneficiary_id: id, visit_type: b.type };
    state.draft = { fields, match: { status: "matched", id } };
    switchTab("home");
    processDraft();
  }
  $("dueList").onclick = $("allPeople").onclick = (e) => { const b = e.target.closest("[data-visit]"); if (b) startVisit(b.dataset.visit); };
  $("personForm").onsubmit = (e) => {
    e.preventDefault();
    addPerson({ name: $("pName").value, type: $("pType").value, village: $("pVillage").value, pregnancyMonth: $("pMonth").value, birthDate: $("pBirth").value, due: $("pDue").value });
    for (const id of ["pName", "pVillage", "pMonth", "pBirth", "pDue"]) $(id).value = "";
  };
  $("submitReport").onclick = () => { voiceTurn = false; askSubmit(); };
  $("downloadCsv").onclick = downloadCsv;
  $("checklist").onclick = (e) => {
    const b = e.target.closest("button");
    if (!b || state.mode !== "checklist") return;
    voiceTurn = false;
    const { q, v, day, act } = b.dataset;
    if (q) return setAnswer(q, v);
    if (day) { state.draft.fields.hbnc_day = Number(day); return refreshChecklist(); }
    if (act === "save") return saveChecklist();
    if (act === "cancel") { dropDraft(); say(T().visitCancelled); }
  };
  $("checklist").onchange = (e) => { if (state.mode === "checklist" && e.target.dataset.n) setNumber(e.target.dataset.n, e.target.value.trim()); };
  // moving to another screen closes the mic and drops a question that belonged to the old one
  function openTab(name) {
    stopListening(); voiceTurn = false;
    if (state.mode === "confirm_submit" || state.mode === "confirm_undo") { stopSpeaking(); state.mode = "idle"; setChoices([]); $("reply").textContent = T().idle; }
    if (!state.draft) { setChoices([]); showStep(); }
    switchTab(name);
    if (name === "claim") sync();
  }
  document.querySelectorAll(".tab").forEach((t) => (t.onclick = () => openTab(t.dataset.tab)));
  $("startBtn").onclick = () => { voiceTurn = false; briefing(); };
  $("workerName").textContent = WORKER.name;
  $("testBadge").classList.toggle("hidden", !testRun);
  $("callAnm").href = "tel:" + WORKER.anmPhone;
  $("makeClaim").onclick = makeClaim;
  $("printClaim").onclick = () => (native ? native.print().catch(() => say(T().printFailed)) : window.print());
  $("speakLedger").onclick = () => runCommand("earnings");
  $("typeForm").onsubmit = (e) => { e.preventDefault(); voiceTurn = false; $("typeBox").open = false; const v = $("typeInput").value; $("typeInput").value = ""; $("liveText").textContent = "“" + v + "”"; handleTranscript(v, 1); };
  function showSamples() {
    $("samples").innerHTML = "";
    UI().samples.forEach((s) => { const b = document.createElement("button"); b.textContent = s; b.onclick = () => { voiceTurn = false; $("typeBox").open = false; $("liveText").textContent = "“" + s + "”"; handleTranscript(s, 1); }; $("samples").appendChild(b); });
  }

  function loadConfig() {
    if (!canReachServer()) return;
    fetch(server() + "/api/config").then((r) => r.json()).then((c) => {
      $("demoRow").classList.toggle("hidden", c.demo === false);
      state.llm = c.llmEnabled;
      $("aiNote").classList.toggle("hidden", !c.llmEnabled);
      $("aiBadge").classList.toggle("hidden", !c.llmEnabled);
    }).catch(() => {});
  }
  loadConfig();

  if (native) {
    $("serverField").classList.remove("hidden");
    $("authServer").value = server() || "http://localhost:3000";
  } else if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
  for (const code of Object.keys(LANG)) $("lang-" + code).onclick = () => setLang(code);
  showLang(); $("reply").textContent = T().idle; checkVoice();
  document.body.classList.toggle("signedout", !user && !device.get("guest", false));
  window.AshaApp = { T, api, setServer, signIn, signOut, guest, addPerson, sync };
  // an ANM or officer who is still signed in goes back to the dashboard when the app is opened again
  let staff = null;
  try { staff = JSON.parse(localStorage.getItem("asha_staff")); } catch { /* not signed in */ }
  if (!user && !device.get("guest", false) && staff) return location.replace("dashboard.html");
  if ("speechSynthesis" in window) speechSynthesis.onvoiceschanged = checkVoice;
  persist(); renderAll(); updateNet(); sync();
})();
