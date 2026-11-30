// AshaVaani app: voice loop, conversation state machine, ledger and claim form.
(function () {
  const P = window.AshaParser;
  const V = window.AshaVisits;
  const { RATES, BENEFICIARIES, WORKER, DANGER_HI, seedHistory } = window.ASHA_DATA;
  const $ = (id) => document.getElementById(id);
  const native = window.AshaNative || null; // set only inside the Android app
  const HI_MONTHS = ["जनवरी", "फरवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"];
  const MED_HI = { IFA: "आयरन की गोली", calcium: "कैल्शियम", TB_dose: "टीबी की दवा", ORS: "ओआरएस", vaccine: "टीका" };
  const TYPE_HI = { ANC: "गर्भवती जाँच", newborn: "नवजात भ्रमण", vaccination: "टीकाकरण", TB: "टीबी दवा" };

  // ---------- State (saved in localStorage so it works offline) ----------
  const today = new Date();
  const todayIso = P.iso(today);
  const addDays = (n) => { const d = new Date(today); d.setDate(d.getDate() + n); return P.iso(d); };
  const store = {
    get(k, fallback) { try { const v = localStorage.getItem("asha_" + k); return v ? JSON.parse(v) : fallback; } catch { return fallback; } },
    set(k, v) { try { localStorage.setItem("asha_" + k, JSON.stringify(v)); return true; } catch { return false; } }, // full or blocked
  };
  // Records that this version cannot read are left out instead of crashing the app
  function loadRecords() {
    const saved = store.get("records", null);
    if (!Array.isArray(saved)) return seedHistory(today);
    return saved.filter((r) => r && typeof r.date === "string" && RATES[r.visit_type] && BENEFICIARIES.some((b) => b.id === r.beneficiaryId));
  }
  const state = {
    records: loadRecords(),
    due: store.get("due", null) || Object.fromEntries(BENEFICIARIES.map((b) => [b.id, addDays(b.dueOffset)])),
    doneToday: store.get("done_" + todayIso, []),
    consent: store.get("consent", {}), // beneficiary id -> date permission was given
    born: store.get("born", null) || Object.fromEntries(BENEFICIARIES.filter((b) => b.bornDaysAgo != null).map((b) => [b.id, addDays(-b.bornDaysAgo)])),
    mode: "idle", // idle | ask_name | ask_consent | ask_field | confirm_value | checklist | confirm | confirm_undo
    draft: null, pending: null, fails: 0, llm: false,
  };
  // true only if everything reached storage
  const persist = () => [store.set("records", state.records), store.set("due", state.due), store.set("done_" + todayIso, state.doneToday), store.set("consent", state.consent), store.set("born", state.born)].every(Boolean);
  const live = () => state.records.filter((r) => !r.deleted); // deleted visits stay only so the server learns of it
  const byId = (id) => BENEFICIARIES.find((b) => b.id === id);
  const fmtDate = (isoStr) => { const d = new Date(isoStr + "T00:00:00"); return `${d.getDate()} ${HI_MONTHS[d.getMonth()]}`; };
  const rupee = (n) => "₹" + n.toLocaleString("en-IN");

  // ---------- Speaking back (text-to-speech + on-screen bubble) ----------
  let hiVoice = null;
  function pickVoice() { const v = speechSynthesis.getVoices(); hiVoice = v.find((x) => x.lang === "hi-IN") || v.find((x) => x.lang.startsWith("hi")) || null; }
  if ("speechSynthesis" in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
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
      return native.stop().then(() => turn === speechTurn && native.speak(text).then(() => listenAfter(turn))).catch(() => {});
    }
    if (!("speechSynthesis" in window)) return;
    const turn = ++speechTurn;
    speechSynthesis.cancel();
    const sentences = text.split(/(?<=[।?!])\s+/);
    sentences.forEach((sentence, i) => {
      const u = new SpeechSynthesisUtterance(sentence);
      u.lang = "hi-IN"; u.rate = 0.95;
      if (hiVoice) u.voice = hiVoice;
      // open the mic only after the last sentence of a question that is still current
      if (i === sentences.length - 1) u.onend = () => listenAfter(turn);
      speechSynthesis.speak(u);
    });
  }
  function stopSpeaking() { speechTurn++; if (native) native.stop(); else if ("speechSynthesis" in window) speechSynthesis.cancel(); }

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
    items.forEach(({ label, onClick, kind }) => { const b = document.createElement("button"); b.textContent = label; b.className = kind || ""; b.onclick = () => { voiceTurn = false; onClick(); }; box.appendChild(b); });
  }
  const yesNo = (yesLabel, noLabel, onYes, onNo) => setChoices([{ label: yesLabel, kind: "yes", onClick: onYes }, { label: noLabel, kind: "no", onClick: onNo }]);

  // ---------- Listening (browser speech recognition, Hindi) ----------
  const SR = native ? native.Recognition : window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null, listening = false, gotResult = false;
  if (SR) {
    rec = new SR();
    rec.lang = "hi-IN"; rec.interimResults = true; rec.maxAlternatives = 1; rec.continuous = false;
    rec.onresult = (e) => {
      const r = e.results[e.results.length - 1];
      $("liveText").textContent = "“" + r[0].transcript + "”";
      if (r.isFinal) { gotResult = true; voiceTurn = true; handleTranscript(r[0].transcript, r[0].confidence); }
    };
    rec.onerror = (e) => {
      gotResult = true; // the error message replaces the "no speech" message
      if (e.error === "no-speech") handleNoise();
      else if (e.error === "not-allowed") say("माइक की अनुमति दीजिए, फिर दोबारा दबाइए।");
      else if (e.error === "audio-capture") say("माइक नहीं मिला। नीचे लिखकर भेज सकती हैं।");
      else if (e.error === "network") { say("आवाज़ पहचानने के लिए इंटरनेट चाहिए। अभी नीचे लिखकर भेजिए, रिकॉर्ड फ़ोन में सेव रहेगा।"); $("typeBox").open = true; }
      else if (e.error !== "aborted") { say("आवाज़ अभी नहीं चल रही। नीचे लिखकर भेजिए।"); $("typeBox").open = true; }
    };
    rec.onend = () => { setListening(false); if (!gotResult) handleNoise(); };
  } else {
    $("micHint").textContent = "इस ब्राउज़र में आवाज़ नहीं चलती - Chrome खोलिए, या नीचे लिखिए";
  }
  function setListening(on) { listening = on; $("micBtn").classList.toggle("listening", on); $("micHint").textContent = on ? "सुन रही हूँ... बोलिए" : "दबाइए और बोलिए"; }
  function startListening() {
    if (!rec || listening) return;
    stopSpeaking();
    gotResult = false; $("liveText").textContent = "";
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
      say("आवाज़ फिर साफ़ नहीं आई। नीचे बटन से चुन लीजिए।");
      showManualFallback();
    } else {
      say("आवाज़ साफ़ नहीं आई। फ़ोन मुँह के पास लाकर दोबारा बोलिए।");
    }
  }

  // ---------- Main conversation loop ----------
  let busy = false; // true while waiting for the optional AI
  async function handleTranscript(text, confidence) {
    if (busy) return;
    if (!text || !text.trim() || (confidence > 0 && confidence < 0.6)) return handleNoise();
    state.fails = 0;
    hideManual();
    const intent = P.detectIntent(text);

    if (intent === "undo" && state.mode !== "confirm_undo") return askUndo();

    switch (state.mode) {
      case "ask_name": return answerName(text);
      case "ask_consent": return answerConsent(intent);
      case "ask_field": return answerField(text);
      case "confirm_value": return answerImplausible(text, intent);
      case "confirm_undo": return intent === "yes" ? undoLast() : (state.mode = "idle", setChoices([]), say("ठीक है, कुछ नहीं हटाया।"));
      case "confirm": return answerConfirm(text, intent);
      case "checklist": return answerChecklist(text, intent);
    }

    // idle: is this a visit note or a command?
    const { fields, match } = P.extractVisit(text, BENEFICIARIES, today);
    if (match.status === "none" && ["earnings", "today", "tomorrow", "claim"].includes(intent)) return runCommand(intent);
    if (match.status === "none" && !P.hasVisitData(fields)) return say("समझ नहीं आया। विज़िट ऐसे बोलिए: “रेखा देवी, आठ महीना, बीपी 120 बाय 80”।");
    const draft = (state.draft = { fields, match });
    busy = true;
    try { await enrichWithAI(text); } finally { busy = false; }
    if (state.draft === draft) processDraft();
  }

  // Optional AI: only fills fields the built-in parser left empty.
  async function enrichWithAI(text) {
    if (!state.llm) return;
    try {
      const ctrl = new AbortController(); setTimeout(() => ctrl.abort(), 4000);
      const r = await fetch(apiUrl("/api/extract"), {
        method: "POST", headers: apiHeaders(), signal: ctrl.signal,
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
    if (f.invalid_date) { f.invalid_date = false; return askField("next_visit_date", "ये तारीख कैलेंडर में नहीं है। "); }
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
    say(`${warned}${name} से पूछिए: क्या उनकी सेहत की जानकारी दर्ज करके ANM के साथ साझा करें? हाँ या नहीं?`);
    yesNo("हाँ, अनुमति दी", "मना किया", () => answerConsent("yes"), () => answerConsent("no"));
  }
  function answerConsent(intent) {
    if (state.mode !== "ask_consent") return;
    if (intent === "yes") {
      state.consent[state.draft.fields.beneficiary_id] = todayIso; persist();
      setChoices([]); state.mode = "idle"; return processDraft();
    }
    if (intent === "no") { const warned = showDanger(state.draft.fields); dropDraft(true); return say(warned + "ठीक है, कुछ दर्ज नहीं किया।"); }
    say("अनुमति के लिए “हाँ” या “नहीं” बोलिए।");
  }
  // A danger sign is shown even if nothing gets saved
  function showDanger(f) {
    const dangers = dangerList(f);
    $("dangerBanner").classList.toggle("hidden", !dangers.length);
    if (!dangers.length) return "";
    $("dangerText").textContent = dangers.map((d) => DANGER_HI[d] || d).join(", ");
    return `ध्यान दीजिए, ये खतरे का संकेत है: ${$("dangerText").textContent}। ANM को अभी फ़ोन कीजिए। `;
  }
  function dropDraft(keepDanger) {
    state.draft = null; state.mode = "idle"; setChoices([]); hideManual();
    $("visitCard").classList.add("hidden");
    $("checklist").classList.add("hidden");
    if (!keepDanger) $("dangerBanner").classList.add("hidden");
    showStep();
  }

  function askName(optionIds, ambiguous) {
    state.mode = "ask_name"; state.pending = { options: optionIds };
    const names = optionIds.map((id) => byId(id).name);
    say(!ambiguous ? "नाम समझ नहीं आया। किसके घर गई थीं?"
      : names.length > 1 ? `${names.join(" या ")}? कौन?` : `क्या ${names[0]}? “हाँ” या “रद्द” बोलिए।`);
    setChoices([...optionIds.map((id) => ({ label: byId(id).name, onClick: () => chooseName(id) })),
      { label: "इनमें से कोई नहीं", kind: "no", onClick: () => { dropDraft(); say("ठीक है, ये विज़िट दर्ज नहीं की।"); } }]);
  }
  function answerName(text) {
    const t = P.normalize(text);
    const opts = state.pending.options;
    if (/(रद्द|radd|cancel|कोई नहीं|koi nahi)/.test(t)) { dropDraft(); return say("ठीक है, ये विज़िट दर्ज नहीं की।"); }
    if (opts.length === 1 && P.detectIntent(text) === "yes") return chooseName(opts[0]);
    if (/(pehla|पहला|पहली|first)/.test(t) && opts[0]) return chooseName(opts[0]);
    if (/(doosra|dusra|दूसरा|दूसरी|second)/.test(t) && opts[1]) return chooseName(opts[1]);
    const m = P.matchBeneficiary(P.convertNumbers(text), BENEFICIARIES);
    if (m.status === "matched") return chooseName(m.id);
    const words = t.split(" ");
    // a surname picks someone only if exactly one option has it ("देवी" is shared by many)
    const hits = opts.filter((id) => byId(id).aliases.some((a) => words.includes(a.split(" ").pop())));
    if (hits.length === 1 && m.status === "none") return chooseName(hits[0]);
    say("फिर से नाम बोलिए, या नीचे बटन दबाइए।");
  }
  function chooseName(id) {
    setChoices([]);
    state.draft.fields.beneficiary_id = id; state.draft.match = { status: "matched", id };
    state.mode = "idle"; processDraft();
  }

  const FIELD_Q = { bp: "बीपी कितना था?", pregnancy_month: "कितने महीने की गर्भवती हैं?", next_visit_date: "अगली विज़िट कब है?" };
  function askField(field, prefix = "") {
    state.mode = "ask_field"; state.pending = { field };
    say(prefix + FIELD_Q[field]);
    if (field === "bp") setChoices([{ label: "बीपी नहीं नापा", kind: "no", onClick: skipBP }]);
    if (state.fails >= 2) showManual(field);
  }
  const NOT_MEASURED = /(नहीं नापा|नही नापा|नहीं लिया|पता नहीं|nahi napa|nahi naapa|nahi liya|pata nahi|not measured|skip)/;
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
      else return say("दोनों नंबर बोलिए, जैसे: 120 बाय 80");
    } else if (field === "pregnancy_month") {
      if (!nums.length) return say("महीना नंबर में बोलिए, जैसे: सात महीना");
      f.pregnancy_month = nums[0];
    } else if (field === "next_visit_date") {
      const date = P.extractDate(P.convertNumbers(text), today);
      if (!date) return say("तारीख बोलिए, जैसे: 15 दिसंबर");
      f.next_visit_date = date;
    }
    state.fails = 0; state.mode = "idle"; processDraft([field === "bp" ? "bp_systolic" : field]);
  }

  function askImplausible(issue, warned = "") {
    const { field, value } = issue;
    state.mode = "confirm_value"; state.pending = { issue };
    if (field === "bp_systolic" && value > 260 && value / 10 >= 60 && value / 10 <= 260) {
      state.pending.suggest = Math.round(value / 10);
      yesNo("हाँ", "नहीं", () => answerImplausible("हाँ", "yes"), () => answerImplausible("नहीं", "no"));
      return say(`${warned}मैंने बीपी ${value} सुना। क्या ${state.pending.suggest} है?`);
    }
    if (field === "next_visit_date") { state.draft.fields.next_visit_date = null; return askField("next_visit_date", "ये तारीख बीत चुकी है। "); }
    if (field === "pregnancy_month") { state.draft.fields.pregnancy_month = null; return askField("pregnancy_month", `महीना ${value} सुना, ये 1 से 9 के बीच होना चाहिए। `); }
    state.draft.fields.bp_systolic = null; state.draft.fields.bp_diastolic = null;
    askField("bp", `${warned}बीपी ${value} सही नहीं लगता। `);
  }
  function answerImplausible(text, intent) {
    const { issue, suggest } = state.pending;
    setChoices([]);
    if (intent === "yes" && suggest) { state.draft.fields[issue.field] = suggest; state.mode = "idle"; return processDraft([issue.field]); }
    const nums = (P.convertNumbers(text).match(/\d+/g) || []).map(Number).filter((n) => n >= 30 && n <= 260);
    if (nums.length >= 2) state.draft.fields.bp_diastolic = nums[1];
    if (nums.length) { state.draft.fields.bp_systolic = nums[0]; state.mode = "idle"; return processDraft(["bp_systolic"]); }
    state.draft.fields.bp_systolic = null; askField("bp", "ठीक है। ");
  }

  // ---------- Guided checklist (pregnancy and newborn) ----------
  const daysSince = (isoDate) => Math.round((new Date(todayIso) - new Date(isoDate)) / 86400000);
  function birthDate(id) { const b = byId(id); return b.bornDaysAgo == null ? null : state.born[id]; }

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
    say(`${warned}${sameToday(f) ? "आज की विज़िट पहले से दर्ज है, सेव करने पर बदल जाएगी। " : ""}${name}: जाँच के सवाल भरिए, या बोलिए।`);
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
      return `<li class="q ${state_}${current && current.id === q.id ? " current" : ""}"><p>${q.text}</p><div class="opts">${option(q, "yes", "हाँ")}${option(q, "no", "नहीं")}${option(q, "", "नहीं पूछा")}</div></li>`;
    };
    const number = (n) => `<label>${n.label}<input type="number" inputmode="decimal" step="${n.step}" data-n="${n.id}" value="${f[n.id] ?? ""}"></label>`;
    const days = visit.days ? `<div class="days"><span>कौन सा दिन?</span>${visit.days.map((n) => `<button data-day="${n}" aria-pressed="${f.hbnc_day === n}">${n}</button>`).join("")}</div>` : "";
    $("checklist").innerHTML =
      `<div class="visithead"><h2>${byId(f.beneficiary_id).name}</h2><p>${visit.title}${f.hbnc_day != null ? `, जन्म का दिन ${f.hbnc_day}` : ""}</p>
        <div class="meter"><i style="width:${Math.round((done / all.length) * 100)}%"></i></div><small>${done} / ${all.length} सवाल भरे</small></div>${days}` +
      visit.sections.map((s) => `<h3>${s.title}</h3><ul class="qlist">${s.items.map(row).join("")}</ul>`).join("") +
      `<h3>माप</h3><div class="numbers">${visit.numbers.map(number).join("")}</div>
       <p class="source">स्रोत: ${visit.source}। डेमो सूची, चिकित्सा जाँच बाकी।</p>
       <div class="actions"><button class="ghost" data-act="cancel">रद्द करें</button><button class="primary" data-act="save">विज़िट सेव करें</button></div>`;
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
    if (value != null && !(value >= spec.min && value <= spec.max)) { refreshChecklist(); return say(`${spec.label}: ${raw} सही नहीं लगता। दोबारा देखिए।`); }
    changeAnswers(() => (f[id] = value));
  }

  const SKIP = /(नहीं पूछा|नही पूछा|पता नहीं|nahi pucha|nahi poocha|pata nahi|skip|आगे|aage)/;
  function answerChecklist(text, intent) {
    const d = state.draft, f = d.fields, t = P.normalize(text);
    if (/(सेव|save)/.test(t)) return saveChecklist();
    if (/(रद्द|radd|cancel)/.test(t)) { dropDraft(); return say("विज़िट रद्द कर दी।"); }
    const q = currentQuestion();
    if (SKIP.test(t)) {
      const list = V.items(f.visit_type);
      const next = q && list.slice(list.indexOf(q) + 1).find((x) => !d.answers[x.id]);
      d.cursor = next ? next.id : null; refreshChecklist();
      return say(next ? next.text : "आगे कोई सवाल नहीं।");
    }
    const { fields: ex, match } = P.extractVisit(text, BENEFICIARIES, today);
    if (match.status === "matched" && match.id !== f.beneficiary_id) return say("पहले इस विज़िट को सेव या रद्द कीजिए।");
    if (P.hasVisitData({ ...ex, visit_type: null })) {
      if (ex.bp_systolic != null && P.implausible(ex, today).some((i) => i.field.startsWith("bp"))) return say("बीपी सही नहीं सुना। दोनों नंबर दोबारा बोलिए।");
      const alerted = changeAnswers(() => {
        d.answers = V.applyHeard(f.visit_type, d.answers, ex);
        d.heard = [...d.heard.filter((s) => !ex.danger_denied.includes(s)), ...ex.danger_signs];
        for (const k of ["pregnancy_month", "bp_systolic", "bp_diastolic", "next_visit_date"]) if (ex[k] != null) f[k] = ex[k];
        f.medicines = [...new Set([...f.medicines, ...ex.medicines])].filter((m) => !ex.medicines_denied.includes(m));
        d.cursor = null;
      });
      return alerted ? undefined : say("दर्ज कर लिया। स्क्रीन पर जाँच लीजिए।");
    }
    if (q && (intent === "yes" || intent === "no") && t.split(" ").length <= 3) {
      if (!setAnswer(q.id, intent)) { const next = currentQuestion(); say(next ? next.text : "सब सवाल भर गए। “सेव करो” बोलिए।"); }
      return;
    }
    say("“हाँ” या “नहीं” बोलिए, जो देखा वो बताइए, या “सेव करो” कहिए।");
  }

  function saveChecklist() {
    if (state.mode !== "checklist") return;
    const d = state.draft, f = d.fields;
    if ((f.bp_systolic == null) !== (f.bp_diastolic == null)) return say("बीपी के दोनों नंबर भरिए, या दोनों खाली छोड़िए।");
    const gaps = V.unaskedDanger(f.visit_type, d.answers);
    if (gaps && !d.gapsOk) { d.gapsOk = true; return say(`खतरे के ${gaps} सवाल नहीं पूछे गए। फिर भी सेव करना हो तो दोबारा “सेव” कीजिए।`); }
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
    if (want("pregnancy_month") && f.pregnancy_month) parts.push(`${f.pregnancy_month} महीने`);
    if ((want("bp_systolic") || want("bp_diastolic")) && f.bp_systolic) parts.push(`बीपी ${f.bp_systolic} बाय ${f.bp_diastolic ?? "?"}`);
    if (want("medicines") && f.medicines.length) parts.push(f.medicines.map((m) => MED_HI[m]).join(", ") + " दी");
    if (want("next_visit_date") && f.next_visit_date) parts.push(`अगली विज़िट ${fmtDate(f.next_visit_date)}`);
    if (!keys && !f.medicines.length && f.visit_type) parts.push(TYPE_HI[f.visit_type]);
    return parts.join(", ") + "। सही है?";
  }
  function dangerList(f) { const list = [...f.danger_signs]; if (P.highBP(f)) list.push("high BP"); return list; }

  function showConfirm(changedKeys) {
    const f = state.draft.fields;
    state.mode = "confirm";
    renderVisitCard(f, changedKeys);
    yesNo("हाँ, सेव करें", "रद्द करें", saveVisit, () => { dropDraft(); say("विज़िट रद्द कर दी।"); });
    const dangers = dangerList(f);
    let msg = readback(f, changedKeys);
    if (!changedKeys && sameToday(f)) msg = "आज की ये विज़िट पहले से दर्ज है, “हाँ” कहने पर बदल जाएगी। " + msg;
    const warned = showDanger(f);
    if (dangers.length && !changedKeys) msg = warned + msg;
    say(msg);
  }
  function renderVisitCard(f, changed = []) {
    const rows = [
      ["user", "नाम", byId(f.beneficiary_id).name, "beneficiary_id"], ["clipboard", "काम", TYPE_HI[f.visit_type], "visit_type"],
      ["calendar", "महीना", f.pregnancy_month ? f.pregnancy_month + " महीने" : "-", "pregnancy_month"],
      ["heart", "बीपी", f.bp_systolic ? `${f.bp_systolic}/${f.bp_diastolic ?? "?"}` : "-", "bp_systolic"],
      ["pill", "दवा", f.medicines.map((m) => MED_HI[m]).join(", ") || "-", "medicines"],
      ["calendar", "अगली विज़िट", f.next_visit_date ? fmtDate(f.next_visit_date) : "-", "next_visit_date"],
      ["wallet", "प्रोत्साहन", rupee(RATES[f.visit_type].amount), "x"],
    ];
    $("visitFields").innerHTML = rows.map(([icon, k, v, key]) => `<div class="f"><dt><svg class="ic"><use href="#i-${icon}"/></svg>${k}</dt><dd class="${(changed || []).includes(key) ? "changed" : ""}">${v}</dd></div>`).join("");
    $("visitCard").classList.remove("hidden");
    $("confirmState").textContent = "पुष्टि बाकी";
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
    if (intent === "no") return say("क्या बदलना है? जैसे: बीपी 130 बाय 85");
    // "yes" with a number we could not place is not safe to save
    const heard = (P.convertNumbers(text).match(/\d{2,}/g) || []).map(Number);
    const known = [f.pregnancy_month, f.bp_systolic, f.bp_diastolic, Number((f.next_visit_date || "").slice(8))];
    if (intent === "yes" && heard.every((n) => known.includes(n))) return saveVisit();
    say("पहले इस विज़िट की पुष्टि कीजिए: “हाँ” या “नहीं”।");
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
    if (!stored) return say("ध्यान दीजिए: फ़ोन में सेव नहीं हो पाया। ऐप बंद मत कीजिए, जगह खाली कीजिए या ANM को बताइए।");
    const refer = details.fields.danger.length ? " खतरे का संकेत है: ANM को बताइए और रेफ़र कीजिए।" : "";
    say(`${existing ? "विज़िट बदल दी।" : "विज़िट जुड़ गई।"} ${byId(f.beneficiary_id).name} की अगली विज़िट ${f.next_visit_date ? "" : "लगभग "}${fmtDate(state.due[f.beneficiary_id])}।${refer}`);
    if (refer) showDanger({ danger_signs: details.fields.danger.filter((x) => x !== "high BP"), bp_systolic: f.bp_systolic, bp_diastolic: f.bp_diastolic });
    showStep(4);
  }

  const lastToday = () => [...live()].reverse().find((r) => r.date === todayIso);
  // Every change to a saved record is queued for the server again
  function touch(r, changes) { Object.assign(r, changes, { synced: false, updatedAt: Math.max(Date.now(), (r.updatedAt || 0) + 1) }); }
  function askUndo() {
    if (state.draft) { dropDraft(); return say("ठीक है, ये विज़िट रद्द कर दी।"); }
    const last = lastToday();
    if (!last) return say("आज की कोई विज़िट हटाने के लिए नहीं है।");
    state.mode = "confirm_undo";
    yesNo("हाँ, हटाएँ", "नहीं", undoLast, () => { state.mode = "idle"; setChoices([]); say("ठीक है, कुछ नहीं हटाया।"); });
    say(`पिछली विज़िट, ${byId(last.beneficiaryId).name}, हटा दूँ? हाँ या नहीं?`);
  }
  function undoLast() {
    state.mode = "idle"; setChoices([]);
    const removed = lastToday();
    if (!removed) return;
    touch(removed, { deleted: true, fields: {} });
    const id = removed.beneficiaryId;
    if (!live().some((r) => r.date === todayIso && r.beneficiaryId === id)) state.doneToday = state.doneToday.filter((x) => x !== id);
    if (removed.prevDue) state.due[id] = removed.prevDue;
    persist(); renderAll(); sync();
    say(`${byId(id).name} की विज़िट हटा दी।`);
  }

  // ---------- Commands ----------
  function runCommand(intent) {
    if (intent === "earnings") { const s = totals(); return say(`इस महीने ${rupee(s.earned)} कमाए। ${rupee(s.paid)} मिल चुके, ${rupee(s.claimed - s.paid)} क्लेम में हैं, और ${rupee(s.pending)} का क्लेम बाकी है।`); }
    if (intent === "today") return briefing();
    if (intent === "tomorrow") {
      const list = BENEFICIARIES.filter((b) => state.due[b.id] === addDays(1));
      return say(list.length ? `कल ${list.length} घर जाना है: ${list.map((b) => `${b.name}, ${b.note}`).join("। ")}।` : "कल कोई विज़िट तय नहीं है।");
    }
    if (intent === "claim") { switchTab("claim"); return makeClaim(); }
  }
  function dueToday() { return BENEFICIARIES.filter((b) => state.due[b.id] <= todayIso && !state.doneToday.includes(b.id)); }
  function briefing() {
    const list = dueToday();
    say(list.length
      ? `नमस्ते ${WORKER.name}। आज ${list.length} घर जाना है: ${list.map((b) => `${b.name}, ${b.note}`).join("। ")}।`
      : `नमस्ते ${WORKER.name}। आज के सब घर हो गए। बहुत बढ़िया!`);
  }

  // ---------- Ledger + claim ----------
  const thisMonth = () => live().filter((r) => r.date.slice(0, 7) === todayIso.slice(0, 7));
  function totals() {
    const m = thisMonth(), sum = (arr) => arr.reduce((a, r) => a + r.amount, 0);
    return { earned: sum(m), pending: sum(m.filter((r) => r.status === "pending")), claimed: sum(m.filter((r) => r.status !== "pending")), paid: sum(m.filter((r) => r.status === "paid")) };
  }
  const STATUS_HI = { pending: "बाकी", claimed: "क्लेम किया", paid: "मिला" };
  function makeClaim() {
    const pend = thisMonth().filter((r) => r.status === "pending");
    if (!pend.length) { renderClaim(); return say("क्लेम के लिए कोई नया काम बाकी नहीं है।"); }
    pend.forEach((r) => touch(r, { status: "claimed" }));
    persist(); renderAll(); sync();
    const all = thisMonth().filter((r) => r.status !== "pending");
    say(`इस महीने ${all.length} काम, कुल ${rupee(all.reduce((a, r) => a + r.amount, 0))}। फॉर्म ANM को दिखाने के लिए तैयार है।`);
  }

  // ---------- Manual fallback (after 2 failed tries) ----------
  function hideManual() { $("manualPanel").classList.add("hidden"); }
  function showManualFallback() {
    if (state.mode === "ask_field") return showManual(state.pending.field);
    if (["ask_consent", "ask_name", "confirm_undo"].includes(state.mode)) return; // keep what is on screen
    if (state.mode === "confirm_value") { state.draft.fields.bp_systolic = null; return askField("bp"); }
    if (state.mode === "confirm") return; // save and cancel buttons are already showing
    setChoices(dueToday().map((b) => ({ label: b.name, onClick: () => { state.draft = { fields: P.extractVisit("", [], today).fields, match: { status: "none" } }; chooseName(b.id); } })));
    $("typeBox").open = true;
  }
  function showManual(field) {
    const body = $("manualBody");
    $("manualPanel").classList.remove("hidden");
    if (field === "bp") {
      $("manualTitle").textContent = "बीपी टाइप करें";
      body.innerHTML = `<div class="row"><input id="mSys" inputmode="numeric" placeholder="ऊपर (120)"><input id="mDia" inputmode="numeric" placeholder="नीचे (80)"><button class="primary" id="mOk">ठीक</button></div>`;
      $("mOk").onclick = () => answerField(`${$("mSys").value} बाय ${$("mDia").value}`);
    } else if (field === "pregnancy_month") {
      $("manualTitle").textContent = "महीना चुनें";
      body.innerHTML = `<div class="numpad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button data-n="${n}">${n}</button>`).join("")}</div>`;
      body.querySelectorAll("button").forEach((b) => (b.onclick = () => answerField(b.dataset.n + " महीना")));
    } else {
      $("manualTitle").textContent = "अगली विज़िट की तारीख";
      body.innerHTML = `<div class="row"><input type="date" id="mDate" min="${todayIso}"><button class="primary" id="mOk">ठीक</button></div>`;
      $("mOk").onclick = () => {
        const value = $("mDate").value;
        if (state.mode !== "ask_field" || !value) return say("तारीख चुनिए।");
        state.draft.fields.next_visit_date = value; state.fails = 0; state.mode = "idle"; processDraft(["next_visit_date"]);
      };
    }
  }

  // ---------- Offline-first sync ----------
  // Access code for the server, given once as /#key=CODE and then remembered on this phone
  const hashKey = new URLSearchParams(location.hash.slice(1)).get("key");
  if (hashKey) { store.set("key", hashKey); history.replaceState(null, "", location.pathname); }
  // The website talks to its own server. The Android app needs the address typed in once.
  const server = () => (native ? store.get("server", "") : "");
  const apiUrl = (path) => server() + path;
  const canReachServer = () => !native || Boolean(server());
  function apiHeaders() { return { "Content-Type": "application/json", "X-Sync-Key": encodeURIComponent(store.get("key", "")) }; }

  let syncing = false;
  async function sync() {
    const unsynced = state.records.filter((r) => !r.synced);
    updateNet(unsynced.length);
    if (syncing || !unsynced.length || !navigator.onLine || !canReachServer()) return;
    const batch = unsynced.slice(0, 100).map((r) => ({ ...r })); // snapshot of what is sent
    syncing = true;
    let ok = false, rejected = [];
    const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), 10000);
    try {
      const r = await fetch(apiUrl("/api/sync"), { method: "POST", headers: apiHeaders(), body: JSON.stringify({ records: batch }), signal: ctrl.signal });
      if (r.ok) rejected = (await r.json()).rejectedIds || [];
      ok = r.ok;
      $("syncNote").textContent = r.status === 401 ? "सिंक कोड गलत है या नहीं डाला गया" : "";
    } catch { /* stay queued */ }
    clearTimeout(timer);
    syncing = false;
    if (!ok) return;
    // a record changed while the request was in flight stays queued
    batch.forEach((sent) => { const x = state.records.find((r) => r.id === sent.id); if (x && x.updatedAt === sent.updatedAt && !rejected.includes(sent.id)) x.synced = true; });
    persist();
    if (rejected.length) { $("syncNote").textContent = "कुछ रिकॉर्ड सर्वर ने नहीं लिए। ANM को बताइए।"; return updateNet(); }
    return sync();
  }
  function updateNet(unsyncedCount = state.records.filter((r) => !r.synced).length) {
    const on = navigator.onLine;
    $("netBadge").textContent = on ? "ऑनलाइन" : "ऑफ़लाइन";
    $("netBadge").className = "badge " + (on ? "ok" : "off");
    $("syncBadge").textContent = `सिंक बाकी: ${unsyncedCount}`;
    $("syncBadge").classList.toggle("hidden", unsyncedCount === 0);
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
    $("dueCount").textContent = `(${dueToday().length} बाकी)`;
    $("dueList").innerHTML = due.map((b) => {
      const done = state.doneToday.includes(b.id);
      return `<li class="${done ? "done" : ""}"><button data-visit="${b.id}"><span class="avatar">${done ? "✓" : b.name.charAt(0)}</span><span class="who"><b>${b.name}</b><small>${b.note}</small></span><span class="st ${done ? "paid" : "pending"}">${done ? "हो गया" : "बाकी"}</span></button></li>`;
    }).join("") || "<li>आज कोई विज़िट नहीं</li>";
    $("ledgerRows").innerHTML = [...thisMonth()].reverse().map((r) =>
      `<tr><td>${fmtDate(r.date)}</td><td>${byId(r.beneficiaryId).name}</td><td>${TYPE_HI[r.visit_type]}</td><td>${r.amount}</td>
       <td><span class="st ${r.status}">${STATUS_HI[r.status]}</span>${r.status === "claimed" ? ` <button class="ghost" data-pay="${r.id}" style="padding:2px 8px;font-size:13px">मिला ✔</button>` : ""}</td></tr>`).join("");
    document.querySelectorAll("[data-pay]").forEach((b) => (b.onclick = () => { touch(state.records.find((r) => r.id === b.dataset.pay), { status: "paid" }); persist(); renderAll(); sync(); }));
    renderClaim();
  }
  function renderClaim() {
    const rows = thisMonth().filter((r) => r.status !== "pending");
    $("cWorker").textContent = WORKER.name; $("cMonth").textContent = `${HI_MONTHS[today.getMonth()]} ${today.getFullYear()}`;
    $("claimRows").innerHTML = rows.map((r, i) => `<tr><td>${i + 1}</td><td>${fmtDate(r.date)}</td><td>${byId(r.beneficiaryId).name}</td><td>${RATES[r.visit_type].label}</td><td>${r.amount}</td></tr>`).join("") || `<tr><td colspan="5">अभी कोई क्लेम नहीं - "क्लेम फॉर्म बनाओ" बोलिए</td></tr>`;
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
    if (!V.VISITS[b.type]) return say(`${b.name}: ${b.note}। माइक दबाकर बताइए क्या किया।`);
    const fields = { ...P.extractVisit("", [], today).fields, beneficiary_id: id, visit_type: b.type };
    state.draft = { fields, match: { status: "matched", id } };
    processDraft();
  }
  $("dueList").onclick = (e) => { const b = e.target.closest("[data-visit]"); if (b) startVisit(b.dataset.visit); };
  $("checklist").onclick = (e) => {
    const b = e.target.closest("button");
    if (!b || state.mode !== "checklist") return;
    voiceTurn = false;
    const { q, v, day, act } = b.dataset;
    if (q) return setAnswer(q, v);
    if (day) { state.draft.fields.hbnc_day = Number(day); return refreshChecklist(); }
    if (act === "save") return saveChecklist();
    if (act === "cancel") { dropDraft(); say("विज़िट रद्द कर दी।"); }
  };
  $("checklist").onchange = (e) => { if (state.mode === "checklist" && e.target.dataset.n) setNumber(e.target.dataset.n, e.target.value.trim()); };
  document.querySelectorAll(".tab").forEach((t) => (t.onclick = () => switchTab(t.dataset.tab)));
  $("startBtn").onclick = () => { voiceTurn = false; briefing(); };
  $("workerName").textContent = WORKER.name;
  $("todayText").textContent = fmtDate(todayIso);
  $("callAnm").href = "tel:" + WORKER.anmPhone;
  $("makeClaim").onclick = makeClaim;
  $("printClaim").onclick = () => (native ? native.print().catch(() => say("प्रिंट नहीं हो पाया।")) : window.print());
  $("speakLedger").onclick = () => runCommand("earnings");
  $("typeForm").onsubmit = (e) => { e.preventDefault(); voiceTurn = false; $("typeBox").open = false; const v = $("typeInput").value; $("typeInput").value = ""; $("liveText").textContent = "“" + v + "”"; handleTranscript(v, 1); };
  const SAMPLES = [
    "रेखा देवी आठ महीना बीपी 120 बाय 80 आयरन की गोली दी अगली विज़िट 15 दिसंबर",
    "Sunita Devi paanch mahina iron di", "रेखा सात महीना बीपी 110 बाय 70", "Rekha Devi 8 mahina BP 1200 by 80",
    "रेखा देवी आठ महीना बीपी 150 बाय 100 खून आ रहा है", "रमेश यादव टीबी की दवा खिलाई", "मीना देवी के बच्चे को पेंटा का टीका लगाया",
    "हाँ सही है", "नहीं, बीपी 130 बाय 85 था", "मेरा पैसा कितना बना", "कल किसके घर जाना है", "क्लेम फॉर्म बनाओ", "पिछला हटाओ",
  ];
  SAMPLES.forEach((s) => { const b = document.createElement("button"); b.textContent = s; b.onclick = () => { voiceTurn = false; $("typeBox").open = false; $("liveText").textContent = "“" + s + "”"; handleTranscript(s, 1); }; $("samples").appendChild(b); });

  function loadConfig() {
    if (!canReachServer()) return;
    fetch(apiUrl("/api/config")).then((r) => r.json()).then((c) => {
      state.llm = c.llmEnabled;
      $("aiNote").classList.toggle("hidden", !c.llmEnabled);
      $("aiBadge").classList.toggle("hidden", !c.llmEnabled);
    }).catch(() => {});
  }
  loadConfig();

  if (native) {
    $("serverBox").classList.remove("hidden");
    $("serverUrl").value = server();
    $("serverKey").value = store.get("key", "");
    $("serverForm").onsubmit = (e) => {
      e.preventDefault();
      const url = $("serverUrl").value.trim().replace(/\/+$/, "");
      // health data goes only over HTTPS; plain HTTP is allowed for a computer on the USB cable
      if (url && !/^(https:\/\/.+|http:\/\/localhost(:\d+)?)$/i.test(url)) return say("सर्वर का पता https:// से शुरू होना चाहिए।");
      store.set("server", url); store.set("key", $("serverKey").value.trim());
      $("syncNote").textContent = "";
      say("सर्वर सेटिंग सेव हो गई।");
      loadConfig(); sync();
    };
  } else if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
  persist(); renderAll(); updateNet(); sync();
})();
