# AshaVaani session log

## 2026-11-30 - Accounts, roles, database, reports

**Done:** Sign-up and login for ASHA, ANM and block officer; SQLite (`db.js`); own families; offline-first sync both ways; monthly report with approve / return / pay; CSV from app (share sheet on Android) and dashboard. The access code (`SYNC_KEY`) and `records.json` are gone. Verified: `npm test` (37 parser, 29 flow), headless Chrome walkthrough of all roles, Docker image without keys, `npm run phone` 17/17. A copy of the earlier version is in `../backup-before-accounts`.

**Pending:** Try the Android CSV share sheet and Marathi speech by hand; commit and push to a public repo; video; pitch deck. Deadline 30 Nov 23:59.

## 2026-11-30 - Full Marathi interface (round 2 submission)

**Done:** Whole screen, dashboard, replies and recognition follow the Hindi/Marathi switch; Marathi dictation in the parser. Verified: `npm test` (37 parser, 25 flow), Docker image serves the app without keys, `npm run phone` 16/16 on a Redmi Note 9 Pro Max. A stale phone test holding port 3961 caused false failures; the script now reports a busy port.

**Pending:** Speak Marathi on the phone by hand; Marathi wording review; commit, push to a public GitHub repo (no remote yet), video, pitch deck. Deadline 30 Nov 23:59.

## 2026-11-30 - Marathi readout and roomier layout

**Done:** Hindi / Marathi switch for spoken replies, answer buttons and checklist questions (`public/lang.js`). Larger spacing and text, smaller voice dock, earnings as blocks. Verified: `npm test` (37 parser, 23 flow); headless Chrome at 393x820 and 360x640, no sideways overflow or errors.

**Pending:** Run `npm run phone` with the phone connected (it dropped off USB before the test), check the Marathi voice. Marathi wording review. Recognition is still Hindi only.

## 2026-11-30 - Install and test over USB

**Done:** `npm run phone` and `npm run phone:watch` (`scripts/phone.js`) build, install and test. The first version cleared the app's data and restored it, and its restore check failed, so it was replaced by a test mode (`ashatest_` storage names, red टेस्ट मोड badge) that never reads or writes real records.

**Pending:** Run on a real phone (Windows did not detect it over USB). `android/gradle/wrapper/gradle-wrapper.properties` was changed outside these sessions to Gradle 9.7.1; left uncommitted.

## 2026-11-30 - Redesign step 2: guided checklists, cleaner look

**Done:** Pregnancy and newborn visits run on a checklist (`public/visits.js`): yes / no / not asked, prefilled from speech, HBNC day, optional measurements, alert on any danger answer, warning before saving with unasked danger questions. Tap a woman on the home list to start. Home shows work counts instead of money; the save message gives the next visit. TB and vaccination keep the read-back flow. Verified: `npm test` (37 parser, 19 flow); headless Chrome screenshots.

**Pending:** step 3 navigation (today / families / claims, due dates from records); step 4 claims tab. Hindi question wording and danger rules need a health worker's review. The next date for pregnancy visits defaults to 30 days when none is said.

## 2026-11-30 - Redesign step 1: safety faults

**Done:** BP optional (half a reading is asked again, "नहीं नापा" accepted); 60-260 / 30-160 accepted and alerted; danger banner shown before any question; more pregnancy and newborn danger signs; "saans" alone no longer flags; weight no longer means a newborn visit. Verified: `npm test` (33 parser, 15 flow).

**Pending (see `reports/ASHA app design and feasibility.md`):** step 2 checklist flows for pregnancy and newborn (yes / no / not asked); step 3 due list from dates and simpler navigation; step 4 claims tab instead of earnings on every save. Danger-sign phrases need review by a clinician.

## 2026-11-30 - Built the Android app

**Done:**
- Capacitor 7 project in `android/`: native Hindi speech, voice and print (`public/native.js`, `PrinterPlugin.java`), server address and code setting, CORS for the app only, HTTPS only except localhost, cloud backup off, app icon.
- Debug APK builds. On an Android 15 virtual phone: install, typed visit with consent, sync over USB forwarding, mic permission, restart in airplane mode, offline badge and message, claim print preview.
- Verified: `npm test` (29 parser, 13 flow checks). **Not verified:** real phone, recognising spoken Hindi, audible voice, auto-listen, calling the ANM.

**Pending:** Test on a real phone. Host the server on HTTPS. Offline recognition failed on the virtual phone (Hindi speech pack missing).

**Build note:** the Gradle 8.11.1 download timed out here; built with the installed Gradle 8.10.2, with `GRADLE_USER_HOME` in `../.gradle-home` because C: is nearly full.

## 2026-11-30 - Redesigned the ASHA screen

**Done:**
- Phone layout with a voice dock (reply, answer buttons and mic always visible), drawn icons, new colours, step indicator, compact record card, redesigned today list. Dashboard uses the same style.
- Repeat button; optional listen-after-question for voice turns; developer AI badge hidden when AI is off.
- Verified: `npm test`; headless Chrome screenshots at 390x780 and 360x640 with no console errors. **Not verified:** microphone, spoken replies, auto-listen, printing, a real phone.

**Pending:** Decide on an Android app (suggested: Capacitor around the same screens with native Hindi speech plugins; keep the web server and dashboard). Earnings and claim screens are restyled only.

## 2026-11-30 - Code hardening pass

**Done:**
- Parsing: two names in one note, back-to-back denied medicines, "BP 120 aur 80", "aathva", "phir kal", bare "पिछला" no longer deletes.
- App: one record per beneficiary, visit type and day; small talk starts no visit; failed or damaged storage handled; mic errors shown; deliberate mic stop is not noise; replies spoken by sentence; stale buttons cleared; sync time limit and rejected records kept.
- Server: damaged records file is never overwritten, JSON errors without details, AI request time limit, real-date check. Container runs without root and keeps records in a volume.
- Verified: `npm test` (29 parser, 12 flow checks); test container saved a record as user `node`. **Not verified:** microphone, spoken replies, real phone.

**Pending:** UI redesign; voice changes (auto-listen, keep listening through pauses, repeat button).

**Decisions:** Repeating a visit on the same day updates it. Two children of one beneficiary vaccinated the same day count as one visit.

## 2026-11-30 - Fixed edge-case bugs, added consent, access code, offline, dashboard

**Done:**
- Confirm step, negation, near-miss names, impossible dates, "saath"/"do", swapped BP, and "महीना" being heard as "मीना".
- Spoken consent step, corrected privacy footer, `docs/PRIVACY.md`.
- Optional `SYNC_KEY`, record validation, rate limit, security headers, AI output filtering.
- Service worker and manifest. Undo and claim status now sync.
- Larger touch targets, icons, ANM dashboard.
- Verified: `npm test` (23 checks); a stub-DOM script driving `app.js` against a running server; curl checks of auth, validation, headers and rate limit. Headless Chrome at 390px: no sideways overflow or console errors, offline reload works; Docker image builds. **Not verified:** a real phone, microphone, spoken Hindi, printing, running the container.

**Pending:**
1. Try it on a real phone: layout, Hindi speech, consent flow, offline reload, claim printing; run `docker compose up --build`.
2. Set `SYNC_KEY` before hosting online.
3. The same beneficiary and visit type can be saved twice in one day and claimed twice.
4. Negation and name matching are rule-based; try more dialect sentences.
5. Behind a hosting proxy, the rate limit counts all users as one address.

**Decisions:** A medicine mentioned with a denial is never recorded; a danger sign counts if any mention is positive (a missed alarm is worse). The access code is optional so the one-command demo still runs. The dashboard is off without it.

**Files:** `public/` (parser.js, app.js, index.html, styles.css, sw.js, manifest.json, icon.svg, dashboard.html, dashboard.js), `server.js`, `test/parser.test.js`, `README.md`, `docs/`, `docker-compose.yml`, `.env.example`, `.dockerignore`

## 2026-11-30 - Added project skills, first edge-case probe

**Done:** Added the `edge-case-grill` and `session-handoff` skills. `npm test` passed (12 checks). Probed `public/parser.js` with sample sentences. No app code changed.

**Pending:**
1. "haan lekin BP 130 by 85 tha" and "हाँ पर महीना सात है" are read as "yes", so the confirm step would save the old values (`detectIntent` in `public/parser.js`, `answerConfirm` in `public/app.js`). Intent probed; save path from reading code.
2. Negation is ignored: "आयरन की गोली नहीं दी" records IFA; "सूजन नहीं है" and "koi bleeding nahi" raise danger signs.
3. "Anita Devi" is matched to Sunita Devi without asking.
4. "31 february" becomes 2027-03-03.
5. "saath" is not read as 60, and Roman "do" is not read as 2.
6. From reading code, not run:
   - No service worker, so the app is unlikely to load offline.
   - Undo and claim status changes never reach the server.
   - `/api/sync` has no authentication.
   - The footer says data stays on the phone, but records sync to the server, and browser speech recognition may send audio to an outside service.
   - No beneficiary consent step.
   - LLM output is not validated.

**Decisions:** `context-mode` and RTK not set up (build output is short). Security and privacy pass to be done before the final round.

**Files:** `.claude/skills/edge-case-grill/SKILL.md`, `.claude/skills/session-handoff/SKILL.md`, `docs/HANDOFF.md`
