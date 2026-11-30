# Technical and regulatory feasibility of a voice-first Android app for ASHA workers (as of 30 November 2026)

## Q1. What accuracy can be expected for rural Hindi, Bhojpuri and Maithili, especially for numbers and names?

### Takeaway
On benchmarks, the best systems reach roughly 4-6% word error on conversational Hindi but about 11-35% on Bhojpuri and Maithili, depending on model, test set and scoring, and some systems are far worse. I found no benchmark that reports error rates for numbers, names, ASHA clinical vocabulary or true field noise in these languages, so these must be measured in the pilot.

### Cited Findings
**Voice of India benchmark** (unscripted two-person telephone conversations; 15 languages, 306,230 utterances, 536 hours, 36,691 speakers; closed-source with a public submission pipeline; IIT Madras and Josh Talks; orthography-tolerant WER). WER %, from [Voice of India paper](https://arxiv.org/html/2604.19151):

| System | Hindi | Bhojpuri | Maithili |
|---|---|---|---|
| Sarvam Audio | 5.0 | 20.9 | 24.8 |
| Gemini 3 Pro | 6.0 | 18.4 | 25.6 |
| Saarika 2.5 (Sarvam) | 6.2 | 29.6 | n/r |
| Amazon Transcribe | 6.8 | 36.0 | n/r |
| IndicConformer | 8.2 | 35.4 | 24.7 |
| Microsoft STT | 11.4 | 38.1 | n/r |
| Deepgram Nova 3 | 13.0 | 45.8 | n/r |
| GPT-4o Transcribe | 33.9 | 49.0 | 60.4 |

- Whisper was not evaluated as a system in that paper; Google's Speech-to-Text API was not reported either — [Voice of India paper](https://arxiv.org/html/2604.19151)
- Audio quality effect (all-language figures, by DNSMOS quality quartile, not a noise-condition test): ElevenLabs Scribe WER rises from 15.31% to 25.20% and Gemini 3 Pro from 13.42% to 23.44% from best to worst quartile — [Voice of India paper](https://arxiv.org/html/2604.19151)
- The paper reports no separate scores for code-mixing, numbers or named entities, and no rural-versus-urban split (only that metropolitan districts tend to have lower error) — [Voice of India paper](https://arxiv.org/html/2604.19151)

**Newer vendor self-report.** Bodhan AI's model card reports, on Voice of India (orthographically-informed WER): Indic-Transcribe-core Hindi 3.5 / Bhojpuri 13.3 / Maithili 11.3; Indic-Transcribe-flex 4.1 / 18.5 / 15.1; Saaras V3 3.8 / 17.9 / 14.2; IndicConformer 6.5 / 30.3 / 16.3; Gemini 3 Pro 9.3 / 24.1 / 27.2 — [Indic-Transcribe-core card](https://huggingface.co/bodhan-ai/indic-transcribe-core). These baseline numbers **differ from the paper's table** for the same benchmark name (e.g., IndicConformer Maithili 16.3 vs 24.7; Gemini 3 Pro Hindi 9.3 vs 6.0). The card gives no code-mixed or noise numbers despite claiming robustness in noisy conditions.

**SraVaani 1.0 paper** (different datasets, standard comparison; self-reported by the model's authors) — [SraVaani paper](https://arxiv.org/html/2608.08235v1):

| Language (scope) | Gemini 3 Flash | Sarvam Saaras v3 | IndicConformer-600M | SraVaani-1.0 |
|---|---|---|---|---|
| Hindi (mean of 8 datasets) | 14.5 | 14.5 | 13.8 | 14.0 |
| Maithili (mean of 2 datasets) | 50.0 | 44.0 | 46.0 | 27.5 |
| Bhojpuri (Vaani only) | 45.0 | 49.2 | 48.9 | 34.8 |

- The paper reports no noisy-condition breakdown and says its evaluation is in-domain, so out-of-domain generalisation is untested — [SraVaani paper](https://arxiv.org/html/2608.08235v1)
- Off-the-shelf IndicWav2Vec-Hindi scored 73.2% WER on Bhojpuri and 69.6% on Maithili; a fine-tuned model reached 41.2% on a pooled Bihari-dialect test set (search-summary reading, not fetched in full) — [Dialect Matters](https://arxiv.org/pdf/2601.04373)
- Whisper-small results on the Vaani test set: Bhojpuri 44.2, Maithili 21.0 (search-summary reading; protocol not checked) — [Vaani paper](https://arxiv.org/html/2603.28714v2)

**Real clinical audio in India** (162 doctor-patient interviews, psychiatric/neurological hospital, busy wards with background noise). Hindi WER: Gemini 2.5 Pro 18.5, Sarvam (Saarika 2.5) 39.0, Vaani Whisper 43.6, Omnilingual 44.4, Gemma3n 48.1, IndicWhisper 70.3, Whisper large-v3 71.7, Google STT 85.6 — [ASR Under the Stethoscope](https://arxiv.org/html/2512.10967)
- In the same study patient speech had higher median WER than doctor speech (56.75% vs 50.45%, Sarvam, all languages); Sarvam showed high insertion rates (about 37-39%), which the authors link to hallucination; no separate number or medical-term analysis was reported — [ASR Under the Stethoscope](https://arxiv.org/html/2512.10967)

**Numbers and names**
- Sarvam proposes an "Entity Preservation Score" (share of names, places, numbers, dates transcribed correctly) because plain WER can mislead (metric definition, not an independent result) — [Sarvam blog](https://www.sarvam.ai/blogs/evaluating-indian-language-asr)
- In an agricultural-domain Indian ASR benchmark, frequent errors involved domain terms (crop, chemical, pest names) and units/measurements (preprint; search-summary reading) — [Agricultural ASR benchmark](https://arxiv.org/html/2602.03868v1)

### Inferences
- A defensible planning range for field Hindi is "high single digits to well over 20% WER": benchmark telephone speech is about 4-8% for good systems, noisy clinical audio was 18.5% at best. For Bhojpuri and Maithili plan for roughly 1 word in 4 to 1 in 2 being wrong on open or on-device models in unfavourable conditions, until measured.
- Free-form dictation should not write directly into records. Numbers (BP, Hb, weight, dates, phone/ID numbers) and beneficiary names need read-back by TTS, explicit confirmation, constrained prompts (one field at a time, number grammar, range checks), selection of names from the ASHA's existing beneficiary list instead of open transcription, and a touch fallback.
- Model rankings flip across benchmarks, so choose models from a pilot-specific test set (district speakers, outdoor and household noise, target phones, entity-level scoring).
- IndicConformer-600M's published language list has no Bhojpuri (see Q2); Bhojpuri scores for it presumably come from running it with another language code (likely Hindi). This should be verified.

### Gaps
- No number, digit, date, drug or person-name error rates for Hindi, Bhojpuri or Maithili were found.
- No benchmark specific to ASHA speech, rural women speakers, household noise, or Hindi-English / Bhojpuri-Hindi code-mixing with numbers.
- AI4Bharat's own per-language IndicConformer WER table was not retrieved.
- The Voice of India vs model-card discrepancy is unexplained (different subset or scoring version is possible but unconfirmed).

## Q2. What runs offline on a 3-4 GB RAM Android phone today (ASR, TTS, extraction), with size, licence and cost?

### Takeaway
Offline Hindi ASR is realistic with a roughly 40-140 MB model (Vosk small, or an int8 IndicConformer-Hindi export for sherpa-onnx); Maithili and Bhojpuri offline are possible only with 0.65-0.9 GB models or community quantisations that have not been validated on this class of phone. A general LLM on a 3 GB phone is not a safe assumption, so extraction should be rule-based/grammar-based offline, with any LLM server-side or optional.

### Cited Findings
**Android built-in recognisers**
- The default `SpeechRecognizer` implementation "is likely to stream audio to remote servers" and is not intended for continuous recognition — [Android reference](https://developer.android.com/reference/android/speech/SpeechRecognizer)
- `createOnDeviceSpeechRecognizer` and `isOnDeviceRecognitionAvailable` need API 31; `checkRecognitionSupport` and `triggerModelDownload` need API 33; the on-device factory throws if no on-device service is available — [Android reference](https://developer.android.com/reference/android/speech/SpeechRecognizer)
- ML Kit GenAI Speech Recognition has a "Basic" mode using the traditional on-device model (generally available on most devices at API 31+) and an "Advanced" GenAI mode with broader coverage — [ML Kit docs](https://developers.google.com/ml-kit/genai/speech-recognition/android)

**IndicConformer (AI4Bharat)**
- IndicConformer-600M: MIT licence, gated Hugging Face access, about 600M parameters, 22 languages including Hindi and Maithili, Bhojpuri not listed; ONNX with 22 quantised variants; the card now recommends Indic-Transcribe for better quality — [model card](https://huggingface.co/ai4bharat/indic-conformer-600m-multilingual)
- Community Hindi int8 sherpa-onnx export: 137,507,239 bytes, MIT (AI4Bharat copyright); no WER, RAM or real-time factor stated — [community export](https://huggingface.co/daxpatel235/sherpa-onnx-indicconformer-hi-ctc-int8)
- Another community Hindi export reports 493 MB to 140 MB with int8 at about 1 point WER cost (search-summary reading) — [community export](https://huggingface.co/ngiftsun/indicconformer-hi-int8-sherpa)
- Community int8 of the full multilingual encoder: about 2.4 GB to 0.65 GB — [Thunai-edge card](https://huggingface.co/Thunai-edge/indic-conformer-600m-int8). A different community quantisation reports WER rising from about 0.15-0.16 (FP32) to about 0.29 (int8), no language breakdown — [atharva-again card](https://huggingface.co/atharva-again/indic-conformer-600m-quantized)
- A sherpa-onnx user report: a 239 MB int8 SenseVoice model used about 570-730 MB RAM on Android (different model) — [sherpa-onnx issue 4056](https://github.com/k2-fsa/sherpa-onnx/issues/4056)

**Other ASR**
- Vosk small models are typically about 50 MB and need about 300 MB runtime memory; the small Hindi model is about 42 MB — [Vosk models](https://alphacephei.com/vosk/models)
- whisper.cpp commonly quoted figures: tiny 75 MB disk / ~273 MB RAM, base 142 MB / ~388 MB, small 466 MB / ~852 MB (secondary reproduction of the README, not verified directly) — [secondary review](https://www.promptquorum.com/power-local-llm/whisper-cpp-review)
- SraVaani-1.0: MIT, about 430M parameters, about 900 MB FP16, 65 Indian languages and dialects, gated access, ONNX export via a Drive link, quantised variants listed — [model card](https://huggingface.co/ARTPARK-IISc/SraVaani-1.0)
- Indic-Transcribe-core: 1.2B parameters, 4.6 GB checkpoint, Indic Open Model License v1.0 (royalty-free including government and commercial use; attribution and pass-on conditions; use restrictions; Bodhan AI written sign-off needed to host it as an API for others, with exceptions including nonprofit, government and academic users; separate licence above 500M MAU or USD 250M revenue); base model nvidia/canary-1b-v2 has its own terms — [model card](https://huggingface.co/bodhan-ai/indic-transcribe-core)
- Unofficial community builds exist, e.g. a ~0.70 GB INT4 ONNX of Core — [community build](https://huggingface.co/kazuto098/indic-transcribe-core-int4-onnx)

**Cloud ASR/TTS and cost**
- Sarvam official pay-as-you-go: speech-to-text real-time and batch Rs 0.49/min (Rs 0.38 Business tier), batch with diarisation Rs 0.59/min; TTS Bulbul V3 Rs 3.00 per 1,000 characters, Bulbul V4 Flash Rs 2.00; Sarvam 105B LLM Rs 10 input / Rs 25 output per 1M tokens (introductory); Rs 100 free credit — [Sarvam pricing](https://www.sarvam.ai/api-pricing)
- Third-party reporting says Saaras V4 was not yet self-hostable (self-host docs covered v3) — [Mindcat comparison](https://mindcat.ai/blog/sarvam-saaras-v4-speech-to-text)
- Bhashini lists ASR services for Hindi, Bhojpuri (IIT Madras, IISc, Bodhan) and Maithili (AI4Bharat, IISc, Bodhan), and TTS for Hindi, Bhojpuri (IISc SYSPIN) and Maithili (IITM, IISc); the page gives no price, terms or offline option; the listed service IDs include GPU-suffixed server models — [Bhashini model list](https://dibd-bhashini.gitbook.io/bhashini-apis/available-models-for-usage)
- Third-party claim that Bhashini API is free for non-commercial and discounted for commercial use (unverified) — [third-party post](https://caller.digital/blog/open-source-voice-ai-india-sarvam-ai4bharat-bhasini-2026)

**TTS offline**
- Indic Parler-TTS: Apache 2.0, includes Hindi and Maithili — [model card](https://huggingface.co/ai4bharat/indic-parler-tts-pretrained); a comparison puts it at ~0.9B parameters / ~3.8 GB, and quotes Piper voices at ~63 MB (medium) to ~114 MB (high), MMS-TTS Hindi as CC BY-NC 4.0 (non-commercial), and reports conflicting Piper licence information (per-voice terms) — [TTS licence/hardware comparison](https://www.sonexlabs.com/blog/best-open-source-hindi-tts) (these figures come from a search summary across several pages; verify each voice card)

**On-device LLM**
- Google states Gemma 3n E2B can run with as little as 2 GB of memory (model working memory, via Per-Layer Embeddings) — [Google developer guide](https://developers.googleblog.com/en/introducing-gemma-3n-developer-guide/)
- For Gemma 4 E2B, third-party guides cite a ~2.58 GB file and 6-8 GB device minimum (inconsistent; no official figure confirmed) — [third-party guide](https://dev.to/rahul_patwa_f99f19cd1519b/gemma-4-on-android-complete-developer-guide-to-on-device-ai-f5b)

### Inferences
- Suggested offline tiering for 3-4 GB phones: (1) Hindi int8 IndicConformer (~140 MB) or Vosk small (~42 MB) for command and field capture; (2) Maithili/Bhojpuri via a quantised SraVaani / multilingual IndicConformer only after RAM, latency, battery and accuracy tests; (3) pre-recorded human audio clips for fixed prompts, read-backs of digits and danger-sign advice (avoids TTS licence and quality problems, especially Bhojpuri); (4) deterministic parsing offline; (5) queue audio for server re-transcription when connected, only with consent and retention limits.
- If RAM is ~2.5x file size (single anecdote), a 0.65-0.9 GB model could need 1.6-2.3 GB, which is marginal on a 3 GB phone. A 2 GB LLM working set on a 3-4 GB phone, alongside Android and ASR, is not realistic for production.
- On-device system recognition depends on phone maker, Android version and installed language packs; ASHA phones below Android 12 cannot use the on-device API. Bundling the model is more predictable.
- Cost illustration (assumption: 10 audio minutes per ASHA per working day, 25 days): 250 min x Rs 0.49 = about Rs 123 per ASHA per month for cloud STT alone; about Rs 12 lakh per month for 10,000 ASHAs, before TTS/LLM, tax or discounts.

### Gaps
- No measured RAM, latency, battery or WER for any of these models on a 3-4 GB Android phone.
- Official documentation of Hindi/Bhojpuri/Maithili on-device support in Google's recogniser or ML Kit not found.
- Android built-in TTS offline voice coverage for these languages not researched.
- Bhashini commercial terms, pricing, SLA and data retention not found; no Sarvam on-device/edge offering confirmed.

## Q3. LLM or rule-based structured extraction from spoken notes: what is the safety evidence?

### Takeaway
Published LLM extraction error rates are low but not zero, omissions occur, and none of the studies involve community health workers in Indian rural languages. The safest supported pattern is LLM or ASR for extraction only, deterministic clinician-authored rules for danger signs, and human confirmation.

### Cited Findings
- Nursing voice-documentation study (ASR + LLM with schema-guided structuring, nurse verification before upload) reported a 2.51% hallucination rate, versus a mean 8.98% in a zero-shot ASR condition (search-summary reading; check the definitions) — [JMIR Nursing 2026](https://nursing.jmir.org/2026/1/e88567/PDF)
- Expert review of 2,555 LLM-extracted values from oncology consultation notes: hallucinations 0.16% (all judged low impact), extraction accuracy 81.1% — [PMC study](https://pmc.ncbi.nlm.nih.gov/articles/PMC13195338/)
- Clinician-annotated LLM clinical note generation: 1.47% hallucination, 3.45% omission — [npj Digital Medicine 2025](https://www.nature.com/articles/s41746-025-01670-7.pdf)
- A preprint argues LLM judges detect what is present but miss omissions in AI clinical notes — [arXiv 2608.31016](https://arxiv.org/pdf/2608.31016)
- TRACE (Noora Health, India WhatsApp triage): LLM (Gemini 2.5 Flash) extracts symptoms into a clinician vocabulary (745 phrasings, 184 symptoms), 231 clinician-authored rules decide emergencies; test set 427 queries (147 emergencies): recall 0.810, F1 0.702, vs 0.565 recall for an LLM knowledge-base baseline and 0.837 for an LLM-with-rules variant (overlapping intervals) — [TRACE paper](https://arxiv.org/html/2609.09356)
- TRACE in deployment flagged 18.7% of 152,421 queries; nurses marked 17.8% of flags as over-escalations; no deployment missed-emergency rate is given and patient outcomes are not yet validated; errors came from translation, vocabulary gaps, wrong patient context (e.g. mother vs fetus) and rule gaps — [TRACE paper](https://arxiv.org/html/2609.09356)

### Inferences
- About 1 in 5 test emergencies missed in a clinician-built hybrid (text input, no ASR) shows that "no alert" must never be presented as "safe". ASR errors would add to this.
- Recommended design: closed schema; each extracted value linked to the transcript span; "not mentioned" distinct from "no"; negation tests; mandatory spoken/visual confirmation; danger signs asked as explicit yes/no checklist items aligned to official MCP card / HBNC protocols and signed off by medical officers; rules versioned and auditable; report sensitivity per danger sign, not only WER.
- For structured ANC/PNC/HBNC forms, a rules/grammar approach is feasible offline and easier to validate under a medical-device quality system than a generative model.

### Gaps
- No study of LLM or rule-based extraction from Hindi/Bhojpuri/Maithili ASHA voice notes, and no randomised evaluation of ASHA decision support with LLMs was found.
- No head-to-head rule-based versus LLM extraction comparison on Indian-language speech found.
- Official MoHFW danger-sign protocols were not retrieved in this research strand.

## Q4. What are the ABDM/ABHA integration steps?

### Takeaway
Integration runs through the NHA sandbox (M1 ABHA create/verify, M2 health information provider, M3 health information user), functional testing, a security audit and an exit demonstration before production credentials; most process detail found is from vendors and must be confirmed with NHA.

### Cited Findings
- The NHA sandbox portal offers HIE-CM (ABHA and consented record exchange), UHI and NHCX sandboxes; support line 14477 — [NHA sandbox](https://sandbox.nha.gov.in/)
- M1 = ABHA creation/verification (incl. Scan and Share); M2 = act as Health Information Provider with consent; M3 = Health Information User — [vendor guide](https://nirmitee.io/blog/abdm-integration-milestones-m1-m2-m3-m4-multi-software-guide/)
- Vendor sources, citing NHA Integration Support on the developer forum, say at least two milestones are required to exit the sandbox (not confirmed in official documentation) — [vendor article](https://nirmitee.io/blog/abdm-m1-only-certificate-minimum-two-milestones-rule/)
- Exit sequence: functional testing, WASA security audit, demo to NHA, exit form, production credentials — [vendor guide](https://verticomply.com/blog/abdm-m1-m2-m3-integration-guide); the audit is done by a CERT-In empanelled auditor — [vendor description](https://sicherten.com/blog-abha-wasa-audit-process.html)
- One vendor case study: M1-M3 implementation approved May 2026, demo July 2026, production August 2026 (single example) — [case study](https://nirmitee.io/case-study/abdm-sandbox-exit-m1-m2-m3-screening-platform-case-study/)
- Technical items (unofficial mirror of docs, may be dated): each client ID is one software instance with one callback URL; ABHA APIs need the `hid` role; each facility needs a Health Facility Registry ID that serves as HIP ID; OTP/Aadhaar fields RSA-encrypted; V3 APIs were sandbox-only at the mirror's date — [ABDM docs mirror](https://kiranma72.github.io/abdm-docs/1-basics/working_with_abdm_apis/index.html)
- NHA publishes a Milestone 3 sandbox document (v2.5, March 2025) describing the gateway managing ABHA addresses, links and consents — [M3 document](https://sandboxcms.abdm.gov.in/uploads/M3_Dcoument_03_03_2025_faf0c9aecb.pdf)

### Inferences
- An early pilot can defer ABDM or do M1 only in sandbox; since M1 alone reportedly does not earn production access, budget for M1+M2 and several months.
- Records created by ASHAs would need an HFR-registered facility (e.g. sub-centre/PHC under the state) as HIP, so the state must be the integrating or sponsoring party.
- Offline ABHA creation is unlikely to work because creation/verification is API/OTP-based; plan ABHA as optional and deferred, never a gate to care.

### Gaps
- Official current exit criteria, fees, Health Data Management Policy obligations, FHIR profile requirements and whether ABDM consent artefacts satisfy DPDP were not retrieved (official guideline PDF fetch failed).
- Integration rules between ABDM and RCH portal / ANMOL / state ASHA apps not researched or found.

## Q5. What is legally required before piloting with real patient data (DPDP Act 2023, Rules 2025, current law, ethics)?

### Takeaway
On 30 November 2026 the main DPDP duties are not yet in force (expected 13 May 2027, unless shortened), and the IT Act s.43A / SPDI Rules 2011 regime still covers health data held by bodies corporate; a pilot should nevertheless be built to DPDP standard, with a written state data-fiduciary arrangement, ethics approval and informed consent. Health and State exemptions exist but are narrow.

### Cited Findings
**Timeline**
- Rule 1: Rules 1, 2 and 17-21 commenced on gazette publication; Rule 4 (Consent Managers) after one year; Rules 3, 5-16, 22 and 23 after eighteen months — [Rule 1](https://dpdpa.com/dpdparules/rule1.html)
- Notification date 13 November 2025, giving a computed main date of 13 May 2027 (the tracker labels this an interpretation) — [dpdprules.org](https://dpdprules.org/rules/second-schedule)
- In January 2026 MeitY consulted on compressing 18 months to 12 (reported focus: Significant Data Fiduciaries and some provisions) — [Business Standard](https://www.business-standard.com/technology/tech-news/meity-may-cut-compliance-timeline-for-key-dpdp-rules-to-12-months-126012201293_1.html); a tracker (reported dated 24 October 2026) found no notification changing the dates — [dpdprules.org](https://dpdprules.org/blog/dpdp-18-months-to-12-months-proposal)
- Until 13 May 2027, IT Act s.43A and the SPDI Rules 2011 remain operative, including for health data handled by bodies corporate; DPDP s.44(2) then omits s.43A — [dpdprules.org SPDI note](https://dpdprules.org/blog/spdi-rules-2011-and-the-dpdp-act), [Legal500](https://www.legal500.com/intelligence/india/privacy/what-happens-to-existing-spdi-rules-after-full-dpdp-enforcement)

**Grounds for processing (from commencement)**
- s.7 non-consent "legitimate uses" include: (a) voluntarily provided data for the specified purpose; (b) State benefits/services where previously consented or data is in a notified government database; (c) State functions under law; (f) medical emergency threatening life or immediate health; (g) medical treatment/health services during an epidemic, outbreak or other public health threat; (h) disaster/public order — [s.7](https://dpdpa.com/dpdpa2023/chapter-2/section7.html)
- Rule 5 and the Second Schedule govern State processing under s.7(b): lawfulness, purpose limitation, minimisation, accuracy, retention limits, security, notice with a contact and rights route, accountability — [Rule 5](https://dpdpa.com/dpdparules/rule5.html), [Second Schedule](https://dpdprules.org/rules/second-schedule)
- s.17(2)(a) allows Central Government-notified State instrumentalities to be exempted on sovereignty/security/public order grounds; s.17(2)(b) exempts research/statistical processing if not used for decisions about a specific person and prescribed standards are met; s.17(3) permits notified fiduciaries/startups relief from some duties; s.17(4) disapplies s.8(7) and s.12(3) (and s.12(2) in non-decision cases) for State processing — [s.17](https://dpdpa.com/dpdpa2023/chapter-4/section17.html)

**Children**
- s.9: verifiable parental/guardian consent before processing a child's data; no processing likely to harm well-being; no tracking, behavioural monitoring or targeted ads; exemptions to (1) and (3) by rule — [s.9](https://dpdpa.com/dpdpa2023/chapter-2/section9.html)
- Rule 10: technical and organisational measures for verifiable consent; check the parent is an identifiable adult (18+) using reliable details held, details voluntarily provided, or a token from an authorised entity (including via Digital Locker) — [Rule 10](https://dpdpa.com/dpdparules/rule10.html)
- Rule 12 / Fourth Schedule: clinical establishments, mental health establishments and healthcare professionals are exempt from s.9(1) and 9(3) only to the extent needed to provide health services to the child to protect her health; allied healthcare professionals only to carry out a treatment and referral plan they recommended; Part B also covers legal powers/duties in a child's interest and s.7(b) benefits/services — [Fourth Schedule](https://dpdprules.org/rules/fourth-schedule)
- s.9(2) (no detrimental effect on well-being) is not exempted — [children's data note](https://dpdprules.org/blog/dpdp-childrens-data-rules)

**Security, breach, penalties**
- Rule 6 minimum safeguards: encryption/masking/tokenisation; access control; access logging and review; backups/continuity; retain logs and personal data for one year unless other law differs; processor contract security terms; organisational measures — [Rule 6](https://dpdpa.com/dpdparules/rule6.html)
- Rule 7: notify each affected person without delay (nature, consequences, mitigation, protective steps, contact); notify the Board without delay and give a detailed report within 72 hours (extendable) — [Rule 7](https://dpdpa.com/dpdparules/rule7.html)
- Penalty caps: security safeguards Rs 250 crore; breach notification Rs 200 crore; children's obligations Rs 200 crore; other breaches Rs 50 crore — [PIB document](https://static.pib.gov.in/WriteReadData/specificdocs/documents/2025/nov/doc20251117695301.pdf), [Schedule](https://dpdpa.com/theschedule.html) (one secondary page wrongly or inconsistently shows Rs 200 crore for security)

**Research ethics**
- ICMR's 2017 National Ethical Guidelines for biomedical and health research on human participants were reported by ICMR as mandatory from April 2019, requiring review by an ethics committee constituted under them (search-summary reading) — [ICMR press release](https://icmr.gov.in/icmrobject/custom_data/1702896024_accepted-track-press-release-handbook-27-03-2019.pdf); [guidelines](https://ethics.ncdirindia.org/asset/pdf/ICMR_National_Ethical_Guidelines.pdf)
- ICMR 2023 AI ethics guidelines cover consent, ethics review and governance for AI in biomedical research and healthcare, including consent before enrolment — [ICMR page](https://main.icmr.nic.in/content/ethical-guidelines-application-artificial-intelligence-biomedical-research-and-healthcare)

### Inferences (pre-pilot checklist; legal advice needed)
1. Fix roles in writing: State Health Society / health department as data fiduciary; developer and ASR/LLM/cloud vendors as processors with security, deletion, breach and no-training clauses.
2. Written state permission, and ethics committee approval for any evaluation involving women and children.
3. Plain-language notice and recorded consent in Hindi/Bhojpuri/Maithili (spoken option), separately for audio recording, cloud processing and any model training; withdrawal route; refusal must not affect services. Even if s.7 or health exemptions could apply, do not rely on them for voice retention or model improvement.
4. Children: guardian consent for pregnant minors and infants. An ASHA may or may not count as an "allied healthcare professional" under the imported statutory definition, and the app developer is not itself a healthcare professional; the exemption should not be assumed. A pregnant woman under 18 is a "child" for this purpose.
5. Reminders, location capture or behaviour analytics involving minors need a check against the s.9(3) tracking ban and the exact exemption conditions.
6. The s.17(2)(b) research route does not fit a pilot that gives alerts or decisions about identified individuals.
7. Rule 6 controls from day one; minimise data; delete audio quickly where possible (reconcile with the one-year log/data retention rule once in force); India hosting on a MeitY-empanelled cloud; until May 2027 follow SPDI obligations if the operator is a body corporate.
8. Develop and test with synthetic or consented volunteer data first.
9. A pilot running past 13 May 2027 must be fully DPDP-compliant at that date.

### Gaps
- SPDI Rules' specific duties (e.g. written consent, privacy policy, transfer limits) were not retrieved from the primary text.
- CERT-In incident-reporting directions (timelines, log retention) were not researched.
- Official gazette/India Code and MeitY PDFs returned HTTP 403; DPDP provisions here come from unofficial mirrors. Statutory definitions of "child" and "healthcare professional / allied healthcare professional", and whether ASHAs qualify, were not verified.
- Aadhaar Act obligations, telecom/recording consent norms, state-specific health data rules, CTRI registration need, and ICMR text on research with pregnant women/minors (assent) were not verified.
- Whether the DPDP s.44(3) / RTI or other amendments, or any 2026 amendment to the Rules, affect this was not checked beyond one reported corrigendum.

## Q6. Could danger-sign alerts or decision support make the app a regulated medical device under CDSCO rules?

### Takeaway
Yes, very likely: CDSCO's final software guidance (CDSCO/MD/GD/MDSW/01/2026) treats software used for triage, screening, monitoring or alerting as medical device software; pure record-keeping is excluded. A pregnancy/newborn danger-sign alert used by ASHAs plausibly falls in Class B or C (my assessment, to be confirmed by CDSCO).

### Cited Findings
All from the [CDSCO Guidance Document on Medical Device Software](https://cdsco.gov.in/opencms/export/sites/CDSCO_WEB/Pdf-documents/Guidance-document-on-Medical-Device-Software-under-MDR-2017.pdf) unless noted. Its own notice says it is for awareness and the Drugs and Cosmetics Act and Medical Devices Rules 2017 govern.
- Issued 21 July 2026 (date from a secondary report) — [Lexology](https://www.lexology.com/library/detail.aspx?g=0049fff8-5f9c-469c-8701-0a30b009a4c5)
- Mobile apps, AI/ML and cloud software meeting the medical device definition are medical device software; definition covers diagnosis, prevention, monitoring, treatment or alleviation of disease, and prediction may also count as a medical purpose.
- Not covered: software solely for teaching/training; transfer, storage, archiving, conversion, communication, simple search; health information systems only for patient data management/scheduling/billing/communication. If such a system adds a medical-purpose function (e.g. quantifying parameters for clinical decisions, monitoring) it may be a device.
- Software that measures, estimates or reports physiological values for screening, diagnosis, monitoring, alerting or management is not "general wellness".
- Non-medical functions in a larger system may not be regulated, but their impact on the device function must be justified.
- Intended use (incl. whether it is decision support, intended users, population, environment, autonomy) drives classification; the risk class is confirmed by CDSCO; CDSCO publishes risk-class lists and unlisted software can apply for classification.
- Standalone software risk table (significance: treat/diagnose | drive management | inform management): Critical = D | C | B; Serious = C | B | A; Non-serious = B | A | A.
- "Drive clinical management" includes triage or identifying early signs of disease.
- "Critical" includes life-threatening or time-critical conditions and fragile target populations; software used by non-clinical users in a serious condition without specialist support may be treated as critical.
- QMS: Fifth Schedule undertaking for domestic manufacturers; IEC 62304, ISO 14971, IEC 82304-1 expectations; SBOM; lifecycle performance monitoring; listed standards include ISO 13485, IEC 62366-1, ISO/IEC 23894 and 42001.
- Usability validation should reflect Indian clinical workflows, language accessibility, training variability and infrastructure limits; justification is expected where models are trained/validated on non-Indian data.
- Commercialisation licences: manufacturing licence from State Licensing Authority for Class A/B, Central for C/D; non-sterile, non-measuring Class A is exempt from licensing and only needs registration.
- Test licence (apply Form MD-12 via NSWS, licence MD-13) to make software for clinical investigation, test, evaluation, demonstration or training, not for sale; number of installations is declared; multi-site test licence can be filed in parallel with a clinical investigation application.
- Investigational (no predicate / new intended use) device software needs Central permission for clinical investigation (the guidance cites Form MD-23), then permission (MD-27) before a manufacturing licence.
- SaaS applicants should state whether hosting is on a MeitY-empanelled cloud.

### Inferences
- Dictation + form filling + storage + non-clinical reminders is the lowest-risk scope. Adding automated danger-sign flags or referral advice is a medical purpose.
- ASHA use for pregnant women and newborns: time-critical, fragile population, non-clinician user. A triage flag ("refer now") reads as "drive clinical management" in a "critical" situation = Class C; if it only displays official protocol information for the ASHA to judge, an argument for "inform" = Class B (or lower) exists but is not assured.
- A real-patient pilot of alert functionality likely needs at least a test licence and possibly clinical investigation permission plus ethics approval; obtain a written classification/CDSCO view before piloting. Hosting by a state government does not obviously remove these duties.
- Practical staging: Phase 1 documentation-only (no alerts); Phase 2 verbatim checklist from official protocol after classification advice; Phase 3 licensed decision support.

### Gaps
- No CDSCO example or listed classification for ASHA/maternal danger-sign software was checked (the online risk-class lists were not opened).
- Whether a deterministic digitised government protocol is exempt is not addressed in the text I reviewed (only parts of the 62-page document were read).
- Transition timelines/enforcement practice for already-deployed government apps, and licence fees/processing times, not retrieved.

## Q7. What are the realistic routes to deployment with a state NHM (approvals, procurement, data hosting)?

### Takeaway
I found no published NHM procedure for admitting a third-party voice app; the realistic route (inference) is a state-sponsored, small-block pilot with a technical partner, integrated with the state's existing app, then scale through the state PIP and government procurement.

### Cited Findings
- Uttar Pradesh piloted the e-Kavach primary healthcare app with a technical support unit in Bahua block, Fatehpur (July 2021), then expanded to all 75 districts under NHM — [IHAT](https://www.ihat.in/resources/e-kavach/); NHM-UP owns the application and bears state-end hosting cost — [IHAT support note](https://www.ihat.in/wp-content/uploads/2023/12/Support-on-Digital-Health-Application-eKavach-rollout-in-UP.pdf)
- Bihar runs the NIC-developed Ashwin portal (ASHA incentives/payments) with State Health Society Bihar input — [SHS Bihar](https://shs.bihar.gov.in/nhm-programme-details?id=MQ%3D%3D&page=asha)
- A published paper describes innovation assessment feeding public-programme pilot/uptake or health technology assessment, with state innovation hubs in State Health Resource Centres encouraged via the NHM Programme Implementation Plan — [Frontiers Digital Health](https://www.frontiersin.org/journals/digital-health/articles/10.3389/fdgth.2023.1268010/full) (search-summary reading)
- HTAIn (Department of Health Research) is the nodal health technology assessment body informing state adoption (same search summary) — [ICMR HTA hub](https://nirwoh.icmr.gov.in/health-technology-assessment-resource-hub-copy-2-2-2/)
- An NHM Uttarakhand role document refers to e-procurement under GFR, State Procurement Rules and NHM procurement guidelines — [NHM Uttarakhand](https://cdnbbsr.s3waas.gov.in/s37993e11204b215b27694b6f139e34ce8/uploads/2026/04/202604011824593643.pdf)
- MeitY runs a cloud service provider empanelment process — [MeitY 2026](https://www.meity.gov.in/static/uploads/2026/07/c3cbbbbe793deb83de3b3d7151aa94c3.pdf); provider description of empanelment (STQC audit, India data localisation) — [AWS MeitY page](https://aws.amazon.com/compliance/MeitY/)
- A July 2026 ORF commentary proposes (does not announce) a voice-first, offline-first AI assistant for ASHAs under MoHFW/NHA/MeitY with IndiaAI funding — [ORF](https://www.orfonline.org/expert-speak/protocol-in-every-pocket-ai-at-india-s-healthcare-frontline)

### Inferences
- Likely sequence: NGO/academic/technical-support partner; expression of interest to the Mission Director NHM; MoU with a no-cost pilot in one block; ethics approval; CDSCO view; security audit and India hosting (preferably State Data Centre or MeitY-empanelled cloud); evaluation; PIP line item; tender/GeM or amendment to the incumbent app vendor contract.
- Being a voice input layer/SDK for the incumbent state app (rather than another app that duplicates entry) is probably the most acceptable proposition; double entry would be a major adoption risk.
- Open-licence models (MIT; Indic Open Model License with its conditions) ease self-hosting and procurement lock-in concerns.
- Timeline from first approach to scaled procurement is likely more than a year; DPDP commencement (May 2027) will fall inside it.

### Gaps
- No official NHM/state rules found on app pilot approvals, MoU templates, PIP submission for software, GeM categories, or state data-residency mandates.
- No official 2026 ASHA voice-AI pilot or tender was found (searches surfaced mainly student/hackathon prototypes).
- Specific current Bihar ASHA apps, ASHA phone specifications/ownership in target states, and RCH/ANMOL integration APIs not established.
