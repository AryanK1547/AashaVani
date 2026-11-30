---
name: edge-case-grill
description: Stress-test AshaVaani against field edge cases (noise, dialects, Hinglish, misheard numbers and names, invented text, offline, consent, wrong records, rejected claims). Use when asked to grill, stress-test or find edge cases, before a demo, or after changing parser.js or the conversation flow.
---

# Edge-case grill

The cost of failure: a wrong health record, a missed danger sign, a rejected claim, or an ASHA blamed for any of these.

## Method

1. For each case below, find out what the code does **now**. Run `public/parser.js` from a throwaway Node script (outside the repo) for anything about extraction or intent; read `public/app.js` and `server.js` for flow, storage and privacy.
2. Mark each case **pass**, **fail** or **untested**. A verdict needs evidence: the input and output, or the file and line. Anything needing a real mic, phone or village noise is **untested** here; give the user the exact sentence and steps to try.
3. Rank failures: wrong data saved silently > missed or false danger sign > lost data or money > friction.
4. Report first. Fix only what the user asks for, adding a check to `test/parser.test.js` for each parser fix, then run `npm test`.

If the user wants to be grilled instead, ask one case at a time ("What happens when...?"), then compare their answer with the code.

## Cases

| Area | Probe |
|---|---|
| Noise and dialect | Low confidence, silence, half sentences; Bhojpuri and Maithili wording |
| Code-mixing | Roman, Devanagari and English in one sentence; Roman "do" (2 or "gave"), "saath" (60 or "with") |
| Negation | "आयरन की गोली नहीं दी", "सूजन नहीं है", "koi bleeding nahi" |
| Confirm step | "हाँ, पर बीपी 130 था" must apply the correction before saving; "ठीक नहीं है"; unrelated speech |
| Numbers | BP, month, weight, haemoglobin; swapped systolic and diastolic; impossible dates ("31 february") |
| Names | Unknown name close to a listed one ("Anita" vs "Sunita"); shared first names; relative's name in the note |
| Invented text | Transcript with words never said; LLM fields not present in the transcript, wrong types or unknown values |
| Offline | Reload with no network; sync fails midway; undo or status change after sync; full or cleared storage |
| Consent | Is the beneficiary asked? Is refusal handled? Where do audio and text go, and does the on-screen privacy text match? |
| Blame | Can a saved record be traced, corrected and shown as confirmed by the ASHA? Duplicate visit on one day |
| Claims | Every field a claim needs is present; no duplicate or deleted visit is claimed |
| Server | Who can call `/api/sync` and `/api/extract`? What is stored, and is input validated? |
