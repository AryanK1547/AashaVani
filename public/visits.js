// Guided home-visit checklists, kept as data so they can be reviewed and changed without touching the screen code.
// Content follows the ASHA training lists summarised in reports/. A medical officer must approve it before real use.
// An answer is "yes", "no" or missing. Missing means "not asked" and is never read as "no".
(function (root) {
  // bad: the answer that is a danger sign. sign: its name in DANGER_HI. heard: parser signs that give that answer.
  const danger = (id, text, sign, heard = [sign], bad = "yes") => ({ id, text, sign, heard, bad });
  const care = (id, text, med) => ({ id, text, med });

  const VISITS = {
    ANC: {
      title: "गर्भवती जाँच",
      source: "ASHA प्रशिक्षण मॉड्यूल 6",
      sections: [
        { title: "खतरे के संकेत", items: [
          danger("bleeding", "योनि से खून आ रहा है?", "bleeding"),
          danger("abdomen", "पेट में तेज़ दर्द है?", "severe abdominal pain"),
          danger("movement", "बच्चे का हिलना कम या बंद है?", "baby moving less"),
          danger("head", "तेज़ सिर दर्द या धुंधला दिखता है?", "severe headache", ["severe headache", "blurred vision"]),
          danger("swelling", "चेहरे या हाथों पर सूजन है?", "swelling"),
          danger("fits", "दौरा पड़ा है?", "fits / unconscious"),
          danger("fever", "तेज़ बुखार है?", "high fever"),
          danger("waters", "पानी की थैली फटी है?", "waters broken"),
        ] },
        { title: "देखभाल और तैयारी", items: [
          care("card", "एम.सी.पी. कार्ड देखा?"),
          care("iron", "आयरन की गोली ले रही हैं?", "IFA"),
          care("calcium", "कैल्शियम ले रही हैं?", "calcium"),
          care("tt", "टी.टी. का टीका लगा है?"),
          care("transport", "प्रसव के लिए गाड़ी तय है?"),
          care("facility", "प्रसव के लिए अस्पताल तय है?"),
          care("companion", "साथ जाने वाला तय है?"),
        ] },
      ],
      numbers: [
        { id: "pregnancy_month", label: "गर्भ का महीना", min: 1, max: 9, step: 1 },
        { id: "bp_systolic", label: "बीपी ऊपर (वैकल्पिक)", min: 60, max: 260, step: 1 },
        { id: "bp_diastolic", label: "बीपी नीचे (वैकल्पिक)", min: 30, max: 160, step: 1 },
        { id: "hb", label: "एच.बी. कार्ड से (वैकल्पिक)", min: 3, max: 20, step: 0.1 },
        { id: "weight", label: "वज़न किलो (वैकल्पिक)", min: 25, max: 150, step: 0.1 },
      ],
    },
    newborn: {
      title: "नवजात गृह भ्रमण",
      source: "HBNC ASHA जॉब एड",
      days: [1, 3, 7, 14, 21, 28, 42],
      sections: [
        { title: "बच्चे के खतरे के संकेत", items: [
          danger("feeding", "बच्चा अच्छे से दूध पी रहा है?", "baby not feeding", ["baby not feeding"], "no"),
          danger("limp", "बच्चा सुस्त, ढीला या धीमा रो रहा है?", "baby limp"),
          danger("breathing", "साँस तेज़ है या पसली धँसती है?", "breathing difficulty"),
          danger("temperature", "बच्चा बुखार से गर्म या बहुत ठंडा है?", "baby hot or cold", []),
          danger("jaundice", "आँख या त्वचा पीली है?", "jaundice"),
          danger("cord", "नाल में मवाद है?", "cord pus", []),
          danger("eyes", "आँख में मवाद है?", "eye pus", []),
          danger("skin", "त्वचा पर मवाद वाले दाने हैं?", "skin pustules", []),
          danger("baby_fits", "बच्चे को दौरा पड़ा है?", "fits / unconscious"),
        ] },
        { title: "माँ की जाँच", items: [
          danger("m_bleeding", "माँ को बहुत खून आ रहा है?", "bleeding"),
          danger("m_fever", "माँ को बुखार है?", "mother fever", []),
          danger("m_discharge", "बदबूदार स्राव है?", "foul discharge", []),
          danger("m_fits", "माँ को दौरा पड़ा है?", "mother fits", []),
          danger("m_breast", "स्तन में दर्द, सूजन या दूध में दिक्कत है?", "breast problem", []),
          care("m_meals", "माँ भरपेट खाना खा रही है?"),
        ] },
      ],
      numbers: [
        { id: "weight", label: "बच्चे का वज़न किलो", min: 0.5, max: 8, step: 0.1, referBelow: 1.8, sign: "low birth weight" },
        { id: "temperature", label: "तापमान °F (वैकल्पिक)", min: 90, max: 108, step: 0.1 },
      ],
    },
  };

  const items = (type) => VISITS[type].sections.flatMap((s) => s.items);

  // Turns what was said into answers. Only what was actually said is filled in.
  function applyHeard(type, answers, f) {
    const out = { ...answers };
    for (const q of items(type)) {
      if (q.sign) {
        if (q.heard.some((s) => (f.danger_denied || []).includes(s))) out[q.id] = q.bad === "yes" ? "no" : "yes";
        if (q.heard.some((s) => (f.danger_signs || []).includes(s))) out[q.id] = q.bad;
      } else if (q.med) {
        if ((f.medicines || []).includes(q.med)) out[q.id] = "yes";
        if ((f.medicines_denied || []).includes(q.med)) out[q.id] = "no";
      }
    }
    return out;
  }

  // Danger signs from answers and measurements, plus anything heard that no answer has ruled out
  function dangerSigns(type, answers, values, heard = []) {
    const found = new Set();
    const ruledOut = new Set();
    for (const q of items(type)) {
      if (!q.sign || !answers[q.id]) continue;
      if (answers[q.id] === q.bad) found.add(q.sign);
      else [q.sign, ...q.heard].forEach((s) => ruledOut.add(s));
    }
    for (const n of VISITS[type].numbers) if (n.referBelow && values[n.id] != null && values[n.id] < n.referBelow) found.add(n.sign);
    const asked = new Set(items(type).filter((q) => q.sign && answers[q.id] === q.bad).flatMap((q) => q.heard));
    for (const s of heard) if (!ruledOut.has(s) && !asked.has(s)) found.add(s);
    return [...found];
  }

  const unaskedDanger = (type, answers) => items(type).filter((q) => q.sign && !answers[q.id]).length;
  // The next HBNC day after this one, or null when the schedule is complete
  const nextDay = (day) => VISITS.newborn.days.find((d) => d > day) || null;

  const api = { VISITS, items, applyHeard, dangerSigns, unaskedDanger, nextDay };
  root.AshaVisits = api;
  if (typeof module !== "undefined") module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
