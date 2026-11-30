// Seed data and incentive rates for the prototype.
// Rates are SAMPLE values for the demo - real rates differ by state and are set in this config.
(function (root) {
  const RATES = {
    ANC: { amount: 100, label: "गर्भवती जाँच (ANC)" },
    newborn: { amount: 50, label: "नवजात गृह भ्रमण" },
    vaccination: { amount: 75, label: "टीकाकरण" },
    TB: { amount: 40, label: "TB दवा जाँच" },
  };

  // aliases: every way the name may come back from speech recognition (Devanagari + Roman)
  const BENEFICIARIES = [
    { id: "b1", name: "रेखा देवी", roman: "Rekha Devi", aliases: ["रेखा देवी", "रेखा", "rekha devi", "rekha"], type: "ANC", pregnancyMonth: 8, dueOffset: 0, note: "8 महीने की जाँच" },
    { id: "b2", name: "रेखा कुमारी", roman: "Rekha Kumari", aliases: ["रेखा कुमारी", "rekha kumari"], type: "ANC", pregnancyMonth: 4, dueOffset: 6, note: "4 महीने की जाँच" },
    { id: "b3", name: "पिंकी कुमारी", roman: "Pinki Kumari", aliases: ["पिंकी कुमारी", "पिंकी", "pinki kumari", "pinki", "pinky"], type: "newborn", dueOffset: 0, bornDaysAgo: 7, note: "नवजात - 7वाँ दिन" },
    { id: "b4", name: "सुनीता देवी", roman: "Sunita Devi", aliases: ["सुनीता देवी", "सुनीता", "sunita devi", "sunita"], type: "ANC", pregnancyMonth: 5, dueOffset: 1, note: "5 महीने की जाँच" },
    { id: "b5", name: "रमेश यादव", roman: "Ramesh Yadav", aliases: ["रमेश यादव", "रमेश", "ramesh yadav", "ramesh"], type: "TB", dueOffset: 0, note: "TB दवा" },
    { id: "b6", name: "मीना देवी", roman: "Meena Devi", aliases: ["मीना देवी", "मीना", "meena devi", "meena", "mina"], type: "vaccination", dueOffset: 0, note: "बच्चे का टीका" },
  ];

  // Hindi names of the danger signs, used by the app and the ANM dashboard
  const DANGER_HI = {
    bleeding: "खून आना", "high fever": "तेज़ बुखार", swelling: "सूजन", "severe headache": "तेज़ सिर दर्द", "blurred vision": "धुंधला दिखना",
    "severe abdominal pain": "पेट में तेज़ दर्द", "baby moving less": "बच्चे का कम हिलना", "waters broken": "पानी की थैली फटना",
    "baby not feeding": "बच्चा दूध नहीं पी रहा", "baby limp": "बच्चा सुस्त या ढीला", jaundice: "पीलिया",
    "breathing difficulty": "साँस की तकलीफ़", "fits / unconscious": "दौरा / बेहोशी", "high BP": "बीपी बहुत ज़्यादा",
    "baby hot or cold": "बच्चा बहुत गर्म या ठंडा", "cord pus": "नाल में मवाद", "eye pus": "आँख में मवाद", "skin pustules": "त्वचा पर मवाद वाले दाने",
    "mother fever": "माँ को बुखार", "foul discharge": "बदबूदार स्राव", "mother fits": "माँ को दौरा", "breast problem": "स्तन की तकलीफ़",
    "low birth weight": "बच्चे का वज़न 1.8 किलो से कम",
  };

  const WORKER = { name: "सुनीता जी", anmName: "ANM दीदी", anmPhone: "+919999999999" };

  // A few visits already done this month, so the ledger is not empty in the demo.
  function seedHistory(today) {
    const d = (n) => {
      const x = new Date(today);
      x.setDate(Math.max(1, x.getDate() - n));
      return x.toISOString().slice(0, 10);
    };
    const mk = (id, bid, type, daysAgo, status) => ({
      id, beneficiaryId: bid, visit_type: type, date: d(daysAgo), amount: RATES[type].amount, status, synced: true, fields: {},
    });
    return [
      mk("s1", "b1", "ANC", 20, "paid"), mk("s2", "b4", "ANC", 18, "paid"), mk("s3", "b5", "TB", 15, "claimed"),
      mk("s4", "b6", "vaccination", 12, "claimed"), mk("s5", "b5", "TB", 8, "pending"), mk("s6", "b3", "newborn", 5, "pending"),
      mk("s7", "b2", "ANC", 3, "pending"), mk("s8", "b5", "TB", 1, "pending"),
    ];
  }

  root.ASHA_DATA = { RATES, BENEFICIARIES, WORKER, DANGER_HI, seedHistory };
  if (typeof module !== "undefined") module.exports = root.ASHA_DATA;
})(typeof window !== "undefined" ? window : globalThis);
