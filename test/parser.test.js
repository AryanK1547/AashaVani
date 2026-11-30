// Run with: npm test
// Checks the built-in parser on the kinds of sentences ASHAs actually say.
const assert = require("assert");
const P = require("../public/parser.js");
const { BENEFICIARIES } = require("../public/data.js");

const today = new Date("2026-11-30T10:00:00");
let passed = 0;
function check(name, fn) {
  try { fn(); passed++; console.log("  ok  " + name); }
  catch (e) { console.log("  FAIL " + name + "\n       " + e.message); process.exitCode = 1; }
}

check("Roman Hinglish full note", () => {
  const { fields, match } = P.extractVisit("Rekha Devi, saatwa mahina, BP ek sau bees by assi, iron ki goli di, agli visit pandrah December", BENEFICIARIES, today);
  assert.strictEqual(match.status, "matched"); assert.strictEqual(fields.beneficiary_id, "b1");
  assert.strictEqual(fields.pregnancy_month, 7); assert.strictEqual(fields.bp_systolic, 120); assert.strictEqual(fields.bp_diastolic, 80);
  assert.deepStrictEqual(fields.medicines, ["IFA"]); assert.strictEqual(fields.next_visit_date, "2026-12-15"); assert.strictEqual(fields.visit_type, "ANC");
});

check("Devanagari output from Chrome hi-IN", () => {
  const { fields } = P.extractVisit("रेखा देवी आठ महीना बीपी 120/80 आयरन की गोली दी अगली विजिट 15 दिसंबर", BENEFICIARIES, today);
  assert.strictEqual(fields.beneficiary_id, "b1"); assert.strictEqual(fields.pregnancy_month, 8);
  assert.strictEqual(fields.bp_systolic, 120); assert.strictEqual(fields.next_visit_date, "2026-12-15");
});

check("English numbers 'one twenty by eighty'", () => {
  const { fields } = P.extractVisit("Sunita Devi five months BP one twenty by eighty", BENEFICIARIES, today);
  assert.strictEqual(fields.bp_systolic, 120); assert.strictEqual(fields.bp_diastolic, 80); assert.strictEqual(fields.pregnancy_month, 5);
});

check("First name only, shared by two people -> ambiguous", () => {
  const { match } = P.extractVisit("रेखा सात महीना बीपी 110 बाय 70", BENEFICIARIES, today);
  assert.strictEqual(match.status, "ambiguous"); assert.deepStrictEqual(match.options.sort(), ["b1", "b2"]);
});

check("Misheard name still matches (Sunitha -> Sunita)", () => {
  const { match } = P.extractVisit("sunitha devi 5 mahina bp 110 by 70", BENEFICIARIES, today);
  assert.strictEqual(match.id, "b4");
});

check("BP is optional, but half a reading is asked again", () => {
  assert.deepStrictEqual(P.missingFields(P.extractVisit("Sunita Devi 5 mahina iron di", BENEFICIARIES, today).fields), []);
  assert.deepStrictEqual(P.missingFields(P.extractVisit("Sunita Devi 5 mahina bp 150", BENEFICIARIES, today).fields), ["bp"]);
});

check("Implausible BP 1200 flagged", () => {
  const { fields } = P.extractVisit("Rekha Devi 8 mahina BP 1200 by 80", BENEFICIARIES, today);
  assert.strictEqual(P.implausible(fields, today)[0].field, "bp_systolic");
});

check("Danger signs: bleeding + high BP", () => {
  const { fields } = P.extractVisit("रेखा देवी आठ महीना बीपी 150 बाय 100 खून आ रहा है", BENEFICIARIES, today);
  assert.ok(fields.danger_signs.includes("bleeding")); assert.ok(P.highBP(fields));
});

check("Iron 'khoon ki goli' is NOT a bleeding alarm", () => {
  const { fields } = P.extractVisit("Rekha Devi 8 mahina khoon ki goli di", BENEFICIARIES, today);
  assert.strictEqual(fields.danger_signs.length, 0); assert.ok(fields.medicines.includes("IFA"));
});

check("TB visit type from keywords", () => {
  const { fields } = P.extractVisit("रमेश यादव टीबी की दवा खिलाई", BENEFICIARIES, today);
  assert.strictEqual(fields.visit_type, "TB"); assert.ok(fields.medicines.includes("TB_dose"));
});

check("'15 tarikh' rolls to next month if passed", () => {
  assert.strictEqual(P.extractDate(P.convertNumbers("agli visit pandrah tarikh"), today), "2026-12-15");
});

check("Intents", () => {
  assert.strictEqual(P.detectIntent("haan sahi hai"), "yes");
  assert.strictEqual(P.detectIntent("नहीं, बीपी 130 था"), "no");
  assert.strictEqual(P.detectIntent("मेरा पैसा कितना बना"), "earnings");
  assert.strictEqual(P.detectIntent("kal kiske ghar jaana hai"), "tomorrow");
  assert.strictEqual(P.detectIntent("claim form banao"), "claim");
  assert.strictEqual(P.detectIntent("पिछला हटाओ"), "undo");
});

const note = (s) => P.extractVisit(s, BENEFICIARIES, today);

check("'Yes, but...' is not a yes", () => {
  assert.strictEqual(P.detectIntent("haan lekin BP 130 by 85 tha"), "no");
  assert.strictEqual(P.detectIntent("हाँ पर महीना सात है"), "no");
  assert.strictEqual(note("हाँ पर महीना सात है").fields.pregnancy_month, 7);
});

check("Denied medicine is not recorded", () => {
  const { fields } = note("रेखा देवी आठ महीना बीपी 120 बाय 80 आयरन की गोली नहीं दी");
  assert.deepStrictEqual(fields.medicines, []); assert.deepStrictEqual(fields.medicines_denied, ["IFA"]);
});

check("A denial applies only to its own item", () => {
  const { fields } = note("rekha devi iron ki goli di sujan nahi hai");
  assert.deepStrictEqual(fields.medicines, ["IFA"]); assert.deepStrictEqual(fields.danger_signs, []);
});

check("Denied danger signs raise no alarm", () => {
  for (const s of ["सूजन नहीं है खून नहीं आ रहा", "koi bleeding nahi", "no swelling"]) assert.deepStrictEqual(note(s).fields.danger_signs, [], s);
});

check("Real danger signs near 'nahi' still raise an alarm", () => {
  for (const s of ["bleeding ruk nahi rahi", "खून आ रहा है रुक नहीं रहा", "sujan kam nahi hui", "बच्चा दूध नहीं पी रहा", "sujan hai iron nahi di", "nahi bleeding hai"])
    assert.ok(note(s).fields.danger_signs.length, s);
});

check("Unlisted names are asked about, not auto-matched", () => {
  assert.strictEqual(note("Anita Devi 5 mahina").match.status, "ambiguous");
  assert.strictEqual(note("Anita Devi 5 mahina").fields.beneficiary_id, null);
  assert.strictEqual(note("pinky kumari").match.id, "b3");
});

check("Impossible dates are rejected", () => {
  for (const s of ["agli visit 31 february", "agli visit 31 tarikh"]) assert.strictEqual(P.extractDate(s, new Date("2027-02-10T10:00:00")), null, s);
  assert.strictEqual(note("agli visit 31 february").fields.invalid_date, true);
  assert.strictEqual(note("agli visit 15 december").fields.invalid_date, false);
});

check("'saath' and 'do' are numbers only in number context", () => {
  assert.strictEqual(note("BP ek sau das by saath").fields.bp_diastolic, 60);
  assert.strictEqual(note("sunita do mahina").fields.pregnancy_month, 2);
  assert.strictEqual(P.convertNumbers("dawai do uske saath"), "dawai do uske saath");
});

check("Swapped BP is flagged", () => {
  assert.strictEqual(P.implausible({ bp_systolic: 80, bp_diastolic: 120 }, today)[0].field, "bp_diastolic");
});

check("AI values that were never said are dropped", () => {
  const ai = { visit_type: "surgery", pregnancy_month: 7, bp_systolic: 120, bp_diastolic: "80", medicines: ["IFA", "calcium", "x"], next_visit_date: "2026-02-31" };
  assert.deepStrictEqual(P.sanitizeAI(ai, "BP 120 iron nahi di"), { bp_systolic: 120, medicines: ["calcium"] });
});

check("'महीना' is not heard as the name 'मीना'", () => {
  for (const s of ["हाँ पर महीना सात है", "महीना आठ", "mahina saat hai"]) assert.strictEqual(note(s).match.status, "none", s);
  assert.strictEqual(note("मीना देवी महीना आठ").match.id, "b6");
});

check("Both denied medicines are left out", () => {
  for (const s of ["sunita ko iron aur calcium dono nahi di", "iron calcium nahi di", "आयरन कैल्शियम नहीं दी"]) assert.deepStrictEqual(note(s).fields.medicines, [], s);
  assert.deepStrictEqual(note("iron di calcium nahi di").fields.medicines, ["IFA"]);
});

check("Listed danger signs are still checked one by one", () => {
  assert.ok(note("tez bukhar sujan nahi hai").fields.danger_signs.includes("high fever"));
});

check("Two women in one note -> ask", () => {
  for (const s of ["sunita devi ke pati ramesh ne bataya", "रेखा देवी और सुनीता देवी के घर गई"]) assert.strictEqual(note(s).match.status, "ambiguous", s);
  assert.strictEqual(note("रेखा कुमारी").match.id, "b2");
});

check("'aathva mahina' and 'BP 120 aur 80'", () => {
  const { fields } = note("rekha devi aathva mahina blood pressure 120 aur 80 phir kal aana");
  assert.deepStrictEqual([fields.pregnancy_month, fields.bp_systolic, fields.bp_diastolic, fields.next_visit_date], [8, 120, 80, "2026-12-01"]);
});

check("A bare 'pichla' does not mean delete", () => {
  assert.strictEqual(P.detectIntent("पिछला महीना सात था"), null);
  assert.strictEqual(P.detectIntent("pichla hatao"), "undo");
  assert.strictEqual(P.detectIntent("ji"), "yes");
});

check("Small talk is not a visit", () => {
  assert.strictEqual(P.hasVisitData(note("आज मौसम अच्छा है").fields), false);
  assert.strictEqual(P.hasVisitData(note("iron nahi di").fields), true);
});

check("A dangerously high BP is accepted and alerted", () => {
  const { fields } = note("rekha devi 8 mahina bp 210 by 135");
  assert.deepStrictEqual(P.implausible(fields, today), []); assert.ok(P.highBP(fields));
  assert.strictEqual(P.highBP({ bp_systolic: 1200, bp_diastolic: null }), false);
});

check("Official pregnancy and newborn danger signs are heard", () => {
  const cases = {
    "rekha devi bacha hil nahi raha": "baby moving less", "बच्चे की हलचल कम है": "baby moving less",
    "pani toot gaya": "waters broken", "पानी की थैली फट गई": "waters broken",
    "sir dard aur dhundhla dikh raha": "severe headache", "धुंधला दिख रहा है": "blurred vision",
    "पेट में तेज़ दर्द": "severe abdominal pain", "baby sust hai": "baby limp", "बच्चे को पीलिया": "jaundice",
    "बच्चा तेज़ साँस ले रहा है": "breathing difficulty", "saans lene me dikkat": "breathing difficulty", "पसली चल रही है": "breathing difficulty",
  };
  for (const [s, sign] of Object.entries(cases)) assert.ok(note(s).fields.danger_signs.includes(sign), s + " -> " + note(s).fields.danger_signs);
});

check("Normal findings raise no danger sign", () => {
  for (const s of ["pinki baby ki saans theek hai", "साँस ठीक चल रही है", "सांस लेने में कोई दिक्कत नहीं", "sir dard nahi hai", "bacha hil raha hai", "पीलिया नहीं है"])
    assert.deepStrictEqual(note(s).fields.danger_signs, [], s);
});

check("A woman's weight does not make it a newborn visit", () => {
  assert.notStrictEqual(note("rekha devi wajan 52 kilo").fields.visit_type, "newborn");
});

const V = require("../public/visits.js");

check("What is said fills the checklist; the rest stays unasked", () => {
  const f = note("rekha devi iron ki goli di sujan nahi hai pani toot gaya").fields;
  assert.deepStrictEqual(V.applyHeard("ANC", {}, f), { iron: "yes", swelling: "no", waters: "yes" });
});

check("A good answer rules a sign out, a bad one raises it", () => {
  assert.deepStrictEqual(V.dangerSigns("newborn", { feeding: "no" }, {}), ["baby not feeding"]);
  assert.deepStrictEqual(V.dangerSigns("newborn", { feeding: "yes" }, {}, ["baby not feeding"]), []);
  assert.deepStrictEqual(V.dangerSigns("ANC", {}, {}, ["blurred vision"]), ["blurred vision"]);
  assert.deepStrictEqual(V.dangerSigns("newborn", {}, { weight: 1.6 }), ["low birth weight"]);
  assert.deepStrictEqual(V.dangerSigns("newborn", {}, { weight: 2.4 }), []);
});

check("Unasked danger questions are counted, HBNC days follow the schedule", () => {
  assert.strictEqual(V.unaskedDanger("ANC", { bleeding: "no", card: "yes" }), 7);
  assert.deepStrictEqual([V.nextDay(7), V.nextDay(42)], [14, null]);
});

check("Every sign on a checklist has a Hindi name", () => {
  const { DANGER_HI } = require("../public/data.js");
  for (const type of Object.keys(V.VISITS)) {
    const signs = [...V.items(type).flatMap((q) => (q.sign ? [q.sign, ...q.heard] : [])), ...V.VISITS[type].numbers.filter((n) => n.sign).map((n) => n.sign)];
    for (const s of signs) assert.ok(DANGER_HI[s], s);
  }
});

console.log(`\n${passed} checks passed`);
