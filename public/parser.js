// AshaVaani built-in parser.
// Turns a spoken visit note (Hindi / Bhojpuri / English mixed, Devanagari or Roman script)
// into structured register fields. Works with no API key and no internet.
(function (root) {
  // ---------- 1. Normalising text ----------
  const DEV_DIGITS = { "०": "0", "१": "1", "२": "2", "३": "3", "४": "4", "५": "5", "६": "6", "७": "7", "८": "8", "९": "9" };

  function normalize(text) {
    return String(text || "")
      .toLowerCase()
      .replace(/[०-९]/g, (d) => DEV_DIGITS[d])
      .replace(/(\d)\s*\/\s*(\d)/g, "$1 by $2") // 120/80 -> 120 by 80
      .replace(/[.,!?।;:"'()\-]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  // ---------- 2. Number words -> digits ----------
  // Synonym lists: every spelling a speech engine or a dialect speaker might produce.
  const NUM = {};
  const add = (n, words) => words.forEach((w) => (NUM[w] = n));
  add(1, ["ek", "एक", "one"]); add(2, ["दो", "two"]); add(3, ["teen", "तीन", "three"]);
  add(4, ["char", "chaar", "चार", "four"]); add(5, ["paanch", "panch", "पांच", "पाँच", "five"]);
  add(6, ["chhe", "chhah", "छह", "छः", "छे", "six"]); add(7, ["saat", "सात", "seven"]);
  add(8, ["aath", "आठ", "eight"]); add(9, ["nau", "नौ", "nine"]); add(10, ["das", "दस", "ten"]);
  add(11, ["gyarah", "ग्यारह", "eleven"]); add(12, ["barah", "बारह", "twelve"]); add(13, ["terah", "तेरह"]);
  add(14, ["chaudah", "चौदह"]); add(15, ["pandrah", "pandra", "पंद्रह", "पन्द्रह", "fifteen"]); add(16, ["solah", "सोलह"]);
  add(17, ["satrah", "सत्रह"]); add(18, ["atharah", "अठारह"]); add(19, ["unnis", "उन्नीस"]); add(20, ["bees", "बीस", "twenty"]);
  add(21, ["ikkees", "इक्कीस"]); add(22, ["baais", "बाईस"]); add(23, ["teis", "तेईस"]); add(24, ["chaubees", "चौबीस"]);
  add(25, ["pachchees", "पच्चीस"]); add(26, ["chhabbees", "छब्बीस"]); add(27, ["sattaees", "सत्ताईस"]);
  add(28, ["atthaees", "अट्ठाईस"]); add(29, ["untees", "उनतीस"]); add(30, ["tees", "तीस", "thirty"]); add(31, ["iktees", "इकतीस"]);
  add(40, ["chalis", "chaalis", "चालीस", "forty"]); add(50, ["pachaas", "pachas", "पचास", "fifty"]);
  add(60, ["साठ", "sixty"]); add(70, ["sattar", "सत्तर", "seventy"]); add(80, ["assi", "अस्सी", "eighty"]);
  add(90, ["nabbe", "नब्बे", "ninety"]);
  // Marathi words that differ from Hindi
  add(2, ["दोन"]); add(5, ["पाच"]); add(6, ["सहा"]); add(9, ["नऊ"]); add(10, ["दहा"]); add(15, ["पंधरा"]); add(20, ["वीस"]);
  add(11, ["अकरा"]); add(12, ["बारा"]); add(14, ["चौदा"]); add(16, ["सोळा"]); add(17, ["सतरा"]); add(18, ["अठरा"]); add(19, ["एकोणीस"]);
  add(21, ["एकवीस"]); add(22, ["बावीस"]); add(23, ["तेवीस"]); add(24, ["चोवीस"]); add(25, ["पंचवीस"]); add(26, ["सव्वीस"]); add(27, ["सत्तावीस"]);
  add(28, ["अठ्ठावीस"]); add(29, ["एकोणतीस"]); add(31, ["एकतीस"]); add(40, ["चाळीस"]); add(50, ["पन्नास"]); add(80, ["ऐंशी", "ऐशी"]); add(90, ["नव्वद"]);
  const HUNDRED = new Set(["sau", "सौ", "hundred", "शे", "शंभर"]);
  const ENGLISH_SMALL = new Set(["one", "two"]);
  const ENGLISH_TENS = new Set(["ten", "eleven", "twelve", "fifteen", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"]);

  // Ordinals used for pregnancy month: "saatwa mahina" -> 7
  const ORDINAL = {};
  const addO = (n, words) => words.forEach((w) => (ORDINAL[w] = n));
  addO(1, ["pehla", "पहला"]); addO(2, ["doosra", "dusra", "दूसरा"]); addO(3, ["teesra", "tisra", "तीसरा"]);
  addO(4, ["chautha", "चौथा"]); addO(5, ["panchwa", "paanchwa", "पांचवां", "पाँचवाँ", "पांचवा"]);
  addO(6, ["chhatha", "chhatwa", "छठा", "छठवां"]); addO(7, ["satwa", "saatwa", "satwan", "satva", "saatva", "saatvan", "सातवां", "सातवाँ", "सातवा"]);
  addO(1, ["पहिला", "पहिल्या"]); addO(2, ["दुसरा", "दुसऱ्या"]); addO(3, ["तिसरा", "तिसऱ्या"]); addO(4, ["चौथ्या"]); addO(5, ["पाचवा", "पाचव्या"]);
  addO(6, ["सहावा", "सहाव्या"]); addO(7, ["सातव्या"]); addO(8, ["आठव्या"]); addO(9, ["नववा", "नवव्या"]);
  addO(8, ["athwa", "aathwa", "athva", "aathva", "aathvan", "आठवां", "आठवाँ", "आठवा"]); addO(9, ["nauwa", "nauvan", "नौवां", "नौवाँ", "नौवा"]);

  // "saath" (60 / with) and "do" (2 / give) are numbers only next to a number context
  const CONTEXT_NUM = { saath: 60, do: 2 };
  const BEFORE_NUM = new Set(["by", "बाय", "bp", "बीपी", "sau", "सौ", "hundred"]);
  const AFTER_NUM = new Set(["by", "बाय", "mahina", "mahine", "month", "months", "महीना", "महीने", "महिना", "महिने", "tarikh", "tareekh", "तारीख"]);

  function convertNumbers(text) {
    // Marathi joins the hundreds into one word: "एकशे वीस" is 120
    const tokens = normalize(text).replace(/(एक|दोन)शे(?=\s|$)/g, "$1 शे").split(" ");
    tokens.forEach((t, i) => {
      if (CONTEXT_NUM[t] && (BEFORE_NUM.has(tokens[i - 1]) || AFTER_NUM.has(tokens[i + 1]))) tokens[i] = String(CONTEXT_NUM[t]);
    });
    const out = [];
    for (let i = 0; i < tokens.length; i++) {
      const t = tokens[i];
      if (ORDINAL[t] !== undefined) { out.push(String(ORDINAL[t])); continue; }
      let val = /^\d+$/.test(t) ? Number(t) : NUM[t];
      if (val === undefined && !HUNDRED.has(t)) { out.push(t); continue; }
      // "ek sau bees" -> 120, "sau" alone -> 100
      if (HUNDRED.has(t)) val = 1;
      let j = i + 1;
      if (HUNDRED.has(t) || HUNDRED.has(tokens[j])) {
        if (HUNDRED.has(tokens[j])) j++;
        let total = val * 100;
        const next = /^\d+$/.test(tokens[j] || "") ? Number(tokens[j]) : NUM[tokens[j]];
        if (next !== undefined && next < 100) { total += next; j++; }
        out.push(String(total)); i = j - 1; continue;
      }
      // English "one twenty" -> 120 (BP style)
      if (ENGLISH_SMALL.has(t) && ENGLISH_TENS.has(tokens[j])) {
        out.push(String(val * 100 + NUM[tokens[j]])); i = j; continue;
      }
      out.push(String(val));
    }
    return out.join(" ");
  }

  // ---------- 3. Fuzzy name matching ----------
  function levenshtein(a, b) {
    const dp = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) dp[0][j] = j;
    for (let i = 1; i <= a.length; i++)
      for (let j = 1; j <= b.length; j++)
        dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return dp[a.length][b.length];
  }
  const similarity = (a, b) => 1 - levenshtein(a, b) / Math.max(a.length, b.length, 1);

  // Everyday visit words that sit close to a name ("महीना" is one letter away from "मीना")
  const NOT_NAMES = new Set(["महीना", "महीने", "महिना", "महिने", "महिन्यात", "महिन्याची", "महिन्याचा", "mahina", "mahine", "month", "months"]);

  function matchBeneficiary(text, list) {
    const words = text.split(" ").map((w) => (NOT_NAMES.has(w) ? "_" : w));
    const scored = list.map((b) => {
      let best = 0, bestAlias = "", bestHeard = "";
      for (const alias of b.aliases) {
        const n = alias.split(" ").length;
        for (let i = 0; i + n <= words.length; i++) {
          const heard = words.slice(i, i + n).join(" ");
          const s = similarity(heard, alias);
          if (s > best || (s === best && alias.length > bestAlias.length)) { best = s; bestAlias = alias; bestHeard = heard; }
        }
      }
      return { b, score: best, alias: bestAlias, heard: bestHeard };
    }).sort((x, y) => y.score - x.score || y.alias.length - x.alias.length);

    const top = scored[0];
    if (!top || top.score < 0.6) return { status: "none" };
    // Two different people named in full or by an unshared name: never pick one silently
    const other = top.score === 1 && scored.slice(1).find((s) => s.score === 1 && !top.alias.includes(s.alias) && !s.alias.includes(top.alias));
    if (other) return { status: "ambiguous", options: [top.b.id, other.b.id] };
    // Only a first name was heard ("रेखा") and two people share it -> ask which one
    const firstName = top.alias.split(" ").length === 1 ? top.alias : null;
    const sameFirst = firstName ? list.filter((b) => b.aliases.some((a) => a.split(" ")[0] === firstName)) : [];
    if (sameFirst.length > 1) return { status: "ambiguous", options: sameFirst.map((b) => b.id) };
    const second = scored[1];
    // "Anita" is not "Sunita": a near match must have a close first name with the same first letter
    const [h, a] = [top.heard.split(" ")[0], top.alias.split(" ")[0]];
    const safe = top.score === 1 || (h[0] === a[0] && similarity(h, a) >= 0.75);
    if (!safe) return { status: "ambiguous", options: scored.filter((s) => s.score >= 0.6).slice(0, 2).map((s) => s.b.id), unsure: true };
    if (top.score >= 0.8 && (!second || second.score < top.score - 0.1 || top.score === 1)) return { status: "matched", id: top.b.id, score: top.score };
    return { status: "ambiguous", options: scored.slice(0, 2).map((s) => s.b.id) };
  }

  // ---------- 4. Keyword lists ----------
  const has = (text, list) => list.some((k) => text.includes(k));
  const KW = {
    yes: ["haan", "han", "haa", "हाँ", "हां", "हा", "sahi", "सही", "theek", "thik", "ठीक", "yes", "ok", "okay", "जी हाँ", "bilkul", "बिल्कुल"],
    no: ["nahi", "nahin", "नहीं", "नही", "galat", "गलत", "no", "wrong", "badlo", "बदलो"],
    earnings: ["paisa", "paise", "पैसा", "पैसे", "kamai", "कमाई", "kamaya", "कमाया", "earning", "कितना बना", "kitna bana", "कमावले", "किती झाले", "किती मिळाले"],
    schedule: ["kiske", "किसके", "kahan", "कहाँ", "कहां", "kaun", "कौन", "jaana hai", "जाना है", "list", "लिस्ट", "कोणाकडे", "कुठे", "जायचे", "यादी"],
    submit: ["रिपोर्ट भेजो", "रिपोर्ट भेज दो", "report bhejo", "सबमिट", "submit", "अहवाल पाठवा", "रिपोर्ट पाठवा"],
    claim: ["claim", "क्लेम", "फॉर्म", "फार्म", "form"],
    undo: ["pichla hatao", "pichhla hatao", "पिछला हटाओ", "पिछली हटाओ", "undo", "hata do", "हटा दो", "शेवटची भेट काढा", "शेवटची काढा", "काढून टाका"],
    but: ["lekin", "लेकिन", "magar", "मगर", "par", "पर", "but", "ruko", "रुको"],
    tomorrow: ["kal", "कल", "tomorrow", "उद्या"],
    ANC: ["garbh", "गर्भ", "pregnant", "प्रेग्नेंट", "anc", "महीना", "महीने", "mahina", "mahine", "महिना", "महिने", "महिन्या", "गरोदर"],
    newborn: ["navjat", "नवजात", "newborn", "hbnc", "नवजात शिशु", "बच्चा पैदा"],
    vaccination: ["teeka", "tika", "टीका", "टीके", "vaccine", "वैक्सीन", "sui", "सुई", "injection", "इंजेक्शन", "polio", "पोलियो", "bcg", "penta", "पेंटा", "खसरा", "measles", "लस", "गोवर"],
    TB: ["tb", "टीबी", "टी बी", "tuberculosis", "क्षयरोग"],
  };
  // Answers used only while the app is speaking Marathi ("हो" also means other things in Hindi)
  const MARATHI = { yes: ["होय", "हो", "बरोबर", "चालेल"], no: ["नाही", "नको", "चूक", "चुकीचे", "बदला"] };
  const MEDS = {
    IFA: ["iron", "आयरन", "आइरन", "ifa", "खून की गोली", "khoon ki goli", "लाल गोली", "आयर्न", "लोहाच", "लाल गोळी"],
    calcium: ["calcium", "कैल्शियम", "कैल्सियम", "कॅल्शियम", "कॅल्शिअम"],
    TB_dose: ["tb ki dawa", "टीबी की दवा", "dose", "डोज", "dawai khilayi", "दवा खिलाई", "दवाई खिलाई", "दवा दी", "दवाई दी", "टीबीचे औषध", "टीबीची गोळी", "औषध दिले"],
    ORS: ["ors", "ओआरएस", "घोल"],
    vaccine: ["teeka", "tika", "टीका", "vaccine", "वैक्सीन", "sui", "सुई", "injection", "इंजेक्शन", "polio", "पोलियो", "bcg", "penta", "लस"],
  };
  // Danger signs from the ASHA training lists for pregnancy and newborns (research report, step 1).
  // Phrases describe the problem, never just the body function: "saans" alone is not a sign.
  const DANGER = {
    "bleeding": ["khoon aa raha", "khoon ja raha", "खून आ रहा", "खून जा रहा", "खून बह", "bleeding", "ब्लीडिंग"],
    "high fever": ["tez bukhar", "तेज बुखार", "बहुत बुखार", "high fever"],
    "swelling": ["sujan", "soojan", "सूजन", "swelling"],
    "severe headache": ["sir dard", "sar dard", "sir me dard", "सिर दर्द", "सिरदर्द", "सर दर्द", "सिर में दर्द", "headache"],
    "blurred vision": ["dhundhla", "dhundla", "धुंधला", "blurred", "blurry"],
    "severe abdominal pain": ["pet me tez dard", "pet mein tez dard", "pet me bahut dard", "पेट में तेज दर्द", "पेट में बहुत दर्द", "severe abdominal pain"],
    "baby moving less": ["hil nahi", "kam hil", "halchal kam", "halchal nahi", "हिल नहीं", "हिल नही", "कम हिल", "हलचल कम", "हलचल नहीं", "not moving", "moving less"],
    "waters broken": ["pani toot", "paani toot", "pani ki thaili", "pani gir raha", "पानी टूट", "पानी की थैली", "पानी गिर रहा", "water broke", "waters broke"],
    "baby not feeding": ["doodh nahi", "दूध नहीं", "दूध नही", "not feeding"],
    "baby limp": ["sust", "सुस्त", "dheela pad", "ढीला पड़", "limp"],
    "jaundice": ["piliya", "peeliya", "पीलिया", "jaundice"],
    "breathing difficulty": ["saans tez", "tez saans", "saans phool", "saans ruk", "saans lene me", "saans me dikkat", "saans me takleef", "pasli chal", "pasli dhans",
      "सांस तेज", "तेज सांस", "सांस फूल", "सांस रुक", "सांस लेने में", "सांस में दिक्कत", "सांस में तकलीफ", "पसली चल", "पसली धंस",
      "breathing difficulty", "difficulty breathing", "fast breathing", "chest indrawing"],
    "fits / unconscious": ["daura", "दौरा", "jhatke", "झटके", "behosh", "बेहोश", "fits"],
  };
  const MARATHI_DANGER = {
    "bleeding": ["रक्तस्राव", "रक्त येत", "रक्त जात", "अंगावरून जात"],
    "high fever": ["जास्त ताप", "खूप ताप", "तीव्र ताप"],
    "swelling": ["सूज"],
    "severe headache": ["डोकेदुखी", "डोके दुख", "डोकं दुख"],
    "blurred vision": ["धूसर", "अंधुक"],
    "severe abdominal pain": ["पोटात तीव्र", "पोटात खूप दुख", "पोटात जोरात दुख"],
    "baby moving less": ["हालचाल कमी", "हालचाल बंद", "बाळ हलत नाही"],
    "waters broken": ["पाणमोट फुट", "पाण्याची पिशवी फुट"],
    "baby not feeding": ["दूध पीत नाही", "दूध पित नाही"],
    "baby limp": ["लुळे", "लुळं"],
    "jaundice": ["कावीळ"],
    "breathing difficulty": ["श्वास घेण्यास त्रास", "श्वास घ्यायला त्रास", "धाप लाग", "श्वास जलद", "जलद श्वास"],
    "fits / unconscious": ["बेशुद्ध"],
  };
  for (const [sign, words] of Object.entries(MARATHI_DANGER)) DANGER[sign].push(...words);
  // "तेज़"/"तेज" and "साँस"/"सांस" are the same word to a listener
  const fold = (s) => s.replace(/\u093c/g, "").replace(/\u0901/g, "\u0902");
  const MONTHS = [
    ["january", "jan", "जनवरी", "जानेवारी"], ["february", "feb", "फरवरी", "फेब्रुवारी"], ["march", "मार्च"], ["april", "अप्रैल", "एप्रिल"], ["may", "मई", "मे"],
    ["june", "जून"], ["july", "जुलाई", "जुलै"], ["august", "अगस्त", "ऑगस्ट"], ["september", "सितंबर", "सितम्बर", "सप्टेंबर"], ["october", "अक्टूबर", "ऑक्टोबर"],
    ["november", "nov", "नवंबर", "नवम्बर", "नोव्हेंबर"], ["december", "dec", "दिसंबर", "दिसम्बर", "डिसेंबर"],
  ];

  // ---------- Negation ----------
  // "सूजन नहीं है" / "no swelling" must not count as swelling.
  const NEG_AFTER = new Set(["nahi", "nahin", "nai", "नहीं", "नही", "नाही", "नाहीत", "नाहीये", "not"]);
  const NEG_BEFORE = new Set(["no", "not", "bina", "बिना", "without"]);
  // A "nahi" beyond these words belongs to something else ("khoon aa raha hai, ruk nahi raha")
  const NEG_STOP = new Set(["hai", "है", "tha", "था", "thi", "थी", "aur", "और", "lekin", "लेकिन", "par", "पर", "but", "magar", "मगर",
    "ruk", "रुक", "band", "बंद", "kam", "कम", "bp", "बीपी", "आहे", "होता", "होती", "आणि", "पण", "रक्तदाब"]);

  // "iron aur calcium dono nahi di" denies both
  const BOTH_DENIED = /^(?:aur|और) .{0,40}?(?:dono|दोनों|दोनो) (?:nahi|nahin|नहीं|नही)/;

  function negatedAt(text, start, end, isMedicine) {
    const before = text.slice(0, start).trim().split(" ").pop();
    if (NEG_BEFORE.has(before)) return true;
    const keywords = [...Object.values(MEDS), ...Object.values(DANGER)].flat();
    // skip the rest of a partly matched word, then look at the next few words
    let rest = text.slice(end).replace(/^\S+/, "").trim();
    // Medicines listed back to back ("iron calcium nahi di") share the denial
    if (isMedicine) {
      const next = Object.values(MEDS).flat().find((k) => rest.startsWith(k + " "));
      if (next) rest = rest.slice(next.length).trim();
    }
    for (let n = 0; n < 3 && rest; n++) {
      const word = rest.split(" ")[0];
      if (BOTH_DENIED.test(rest)) return true;
      if (NEG_AFTER.has(word)) return true;
      if (NEG_STOP.has(word) || /\d/.test(word) || keywords.some((k) => rest.startsWith(k))) return false;
      rest = rest.slice(word.length).trim();
    }
    return false;
  }

  // "said": at least one mention is positive. "denied": at least one mention is negated.
  function mention(text, list, isMedicine) {
    let said = false, denied = false;
    for (const k of list) {
      for (let i = text.indexOf(k); i !== -1; i = text.indexOf(k, i + 1)) {
        if (negatedAt(text, i, i + k.length, isMedicine)) denied = true; else said = true;
      }
    }
    return { said, denied };
  }

  // ---------- 5. Field extraction ----------
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

  function extractDate(text, today) {
    const t0 = new Date(today); t0.setHours(0, 0, 0, 0);
    for (let m = 0; m < 12; m++) {
      for (const name of MONTHS[m]) {
        const re = new RegExp(`(\\d{1,2})\\s*${name}(?=\\s|$)`);
        const hit = text.match(re);
        if (hit) {
          const d = new Date(t0.getFullYear(), m, Number(hit[1]));
          if (d.getMonth() !== m) return null; // "31 february" does not exist
          // Early-year date said in Nov/Dec means next year
          if (d < t0 && t0.getMonth() >= 10 && m <= 2) d.setFullYear(d.getFullYear() + 1);
          return iso(d);
        }
      }
    }
    const tarikh = text.match(/(\d{1,2})\s*(tarikh|tareekh|तारीख|तारीक|तारिख|तारखे|date)/);
    if (tarikh) {
      const d = new Date(t0.getFullYear(), t0.getMonth(), Number(tarikh[1]));
      if (d <= t0) d.setMonth(d.getMonth() + 1, Number(tarikh[1]));
      return d.getDate() === Number(tarikh[1]) ? iso(d) : null;
    }
    const days = text.match(/(\d{1,2})\s*(din|दिन|दिवस|days?)\s*(baad|बाद|me|में|later|ांनी|ानंतर|नंतर)/);
    if (days) { const d = new Date(t0); d.setDate(d.getDate() + Number(days[1])); return iso(d); }
    if (has(text, ["agle hafte", "अगले हफ्ते", "अगले हफ़्ते", "next week", "पुढच्या आठवड्यात"])) { const d = new Date(t0); d.setDate(d.getDate() + 7); return iso(d); }
    if (has(text, ["agli", "अगली", "next", "फिर", "phir", "पुढ", "पुन्हा"]) && has(text, KW.tomorrow)) { const d = new Date(t0); d.setDate(d.getDate() + 1); return iso(d); }
    return null;
  }

  function extractVisit(rawText, beneficiaries, today = new Date()) {
    const text = convertNumbers(rawText);
    const fields = {
      beneficiary_id: null, visit_type: null, pregnancy_month: null, bp_systolic: null, bp_diastolic: null,
      medicines: [], medicines_denied: [], danger_signs: [], danger_denied: [], next_visit_date: null, invalid_date: false,
    };
    const match = matchBeneficiary(text, beneficiaries);
    if (match.status === "matched") fields.beneficiary_id = match.id;

    // BP: "120 by 80", "120 बाय 80", or "bp 120 80"
    let bp = text.match(/(\d{2,4})\s*(?:by|बाय|बटा|बट्टा|upon|over|पर)\s*(\d{2,3})/);
    if (!bp) bp = text.match(/(?:bp|बीपी|बी पी|ब्लड प्रेशर|रक्तदाब|blood pressure)\s*(\d{2,4})\s+(?:(?:aur|और|आणि|and)\s+)?(\d{2,3})/);
    if (bp) { fields.bp_systolic = Number(bp[1]); fields.bp_diastolic = Number(bp[2]); }
    else {
      const single = text.match(/(?:bp|बीपी|बी पी|ब्लड प्रेशर|रक्तदाब)\s*(\d{2,4})/);
      if (single) fields.bp_systolic = Number(single[1]);
    }

    const pm = text.match(/(\d{1,2})\s*(?:va|वां|वाँ)?\s*(mahina|mahine|mahina|महीना|महीने|महिना|महिने|महिन्या|माह|maah|month|months|मास)/);
    if (pm) fields.pregnancy_month = Number(pm[1]);
    else {
      const after = text.match(/(?:mahina|mahine|महीना|महीने|महिना|महिने|month)\s+(\d{1,2})(?=\s|$)/); // "महीना 7 है"
      if (after) fields.pregnancy_month = Number(after[1]);
    }

    fields.next_visit_date = extractDate(text, today);
    fields.invalid_date = !fields.next_visit_date &&
      MONTHS.some((names) => names.some((n) => new RegExp(`\\d{1,2}\\s*${n}(?=\\s|$)`).test(text)));
    // For medicines any denial wins: never record a dose that may not have been given
    for (const [med, words] of Object.entries(MEDS)) {
      const { said, denied } = mention(text, words, true);
      if (denied) fields.medicines_denied.push(med); else if (said) fields.medicines.push(med);
    }
    // For danger signs one positive mention is enough: a missed alarm is worse than a false one
    const folded = fold(text);
    for (const [sign, words] of Object.entries(DANGER)) {
      const { said, denied } = mention(folded, words.map(fold));
      if (said) fields.danger_signs.push(sign); else if (denied) fields.danger_denied.push(sign);
    }

    for (const type of ["TB", "vaccination", "newborn", "ANC"]) if (has(text, KW[type])) { fields.visit_type = type; break; }
    if (fields.pregnancy_month || fields.bp_systolic) fields.visit_type = fields.visit_type === "vaccination" || fields.visit_type === "TB" ? fields.visit_type : "ANC";
    return { fields, match, normalized: text };
  }

  // ---------- 6. Checks ----------
  // Wide on purpose: a dangerously high reading is real and must be saved and alerted, not rejected
  const BP_RANGE = { systolic: [60, 260], diastolic: [30, 160] };
  const inRange = (v, [low, high]) => v >= low && v <= high;

  // Values that are possible to say but almost certainly misheard
  function implausible(f, today = new Date()) {
    const issues = [];
    if (f.bp_systolic != null && !inRange(f.bp_systolic, BP_RANGE.systolic)) issues.push({ field: "bp_systolic", value: f.bp_systolic });
    if (f.bp_diastolic != null && !inRange(f.bp_diastolic, BP_RANGE.diastolic)) issues.push({ field: "bp_diastolic", value: f.bp_diastolic });
    if (!issues.length && f.bp_systolic != null && f.bp_diastolic != null && f.bp_diastolic >= f.bp_systolic) issues.push({ field: "bp_diastolic", value: f.bp_diastolic });
    if (f.pregnancy_month != null && (f.pregnancy_month < 1 || f.pregnancy_month > 9)) issues.push({ field: "pregnancy_month", value: f.pregnancy_month });
    if (f.next_visit_date) {
      const t0 = new Date(today); t0.setHours(0, 0, 0, 0);
      if (new Date(f.next_visit_date + "T00:00:00") < t0) issues.push({ field: "next_visit_date", value: f.next_visit_date });
    }
    return issues;
  }

  // Required fields depend on the visit type
  function missingFields(f) {
    const missing = [];
    if (f.visit_type === "ANC") {
      if (f.pregnancy_month == null) missing.push("pregnancy_month");
      if ((f.bp_systolic == null) !== (f.bp_diastolic == null)) missing.push("bp"); // BP is optional; half a reading is not
    }
    return missing;
  }

  function highBP(f) {
    const high = (v, limit, range) => v != null && v >= limit && v <= range[1];
    return high(f.bp_systolic, 140, BP_RANGE.systolic) || high(f.bp_diastolic, 90, BP_RANGE.diastolic);
  }

  const hasVisitData = (f) => Boolean(f.visit_type || f.pregnancy_month || f.bp_systolic || f.next_visit_date || f.invalid_date ||
    f.medicines.length || f.medicines_denied.length || f.danger_signs.length || f.danger_denied.length);

  // Commands and yes/no answers
  function detectIntent(rawText, lang) {
    const text = normalize(rawText);
    const words = text.split(" ");
    const hasWord = (list) => list.some((k) => (k.includes(" ") ? text.includes(k) : words.includes(k)));
    if (hasWord(KW.undo)) return "undo";
    if (hasWord(KW.submit)) return "submit";
    if (hasWord(KW.claim)) return "claim";
    if (hasWord(KW.earnings)) return "earnings";
    if (hasWord(KW.schedule)) return hasWord(KW.tomorrow) ? "tomorrow" : "today";
    const extra = lang === "mr" ? MARATHI : { yes: [], no: [] };
    if (hasWord(KW.no) || hasWord(KW.but) || hasWord(extra.no)) return "no";
    if (hasWord(KW.yes) || hasWord(extra.yes) || text === "ji" || text === "जी") return "yes";
    return null;
  }

  // Keeps only AI values that are well formed AND backed by what was actually said
  function sanitizeAI(ai, transcript) {
    const text = convertNumbers(transcript);
    const said = new Set((text.match(/\d+/g) || []).map(Number));
    const out = {};
    if (!ai || typeof ai !== "object") return out;
    if (["ANC", "newborn", "vaccination", "TB"].includes(ai.visit_type)) out.visit_type = ai.visit_type;
    for (const k of ["pregnancy_month", "bp_systolic", "bp_diastolic"]) if (Number.isInteger(ai[k]) && said.has(ai[k])) out[k] = ai[k];
    const d = ai.next_visit_date;
    if (typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d)) {
      const date = new Date(d + "T00:00:00");
      if (!isNaN(date) && iso(date) === d && said.has(date.getDate())) out.next_visit_date = d;
    }
    if (Array.isArray(ai.medicines)) {
      const denied = extractVisit(transcript, []).fields.medicines_denied;
      out.medicines = ai.medicines.filter((m) => Object.prototype.hasOwnProperty.call(MEDS, m) && !denied.includes(m));
    }
    return out;
  }

  const api = { hasVisitData, sanitizeAI, normalize, convertNumbers, similarity, matchBeneficiary, extractVisit, extractDate, implausible, missingFields, highBP, detectIntent, iso };
  root.AshaParser = api;
  if (typeof module !== "undefined") module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
