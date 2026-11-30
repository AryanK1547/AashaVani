# AshaVaani (आशा वाणी)

**Speak the visit once, get paid for every task.**
A voice-first visit register and earnings tracker for India's 10 lakh+ ASHA health workers.
Built for the Scaler x Wispr Flow "Build for Bharat" hackathon (theme: Healthcare access).

## The problem
ASHAs are paid per task, but only for tasks they can prove on paper. They keep 10-16 registers, then copy
the same visit into government apps and a monthly claim form. Missing or mismatched records get claims
rejected, and pay arrives months late. Most ASHAs type slowly, work in Hindi/Bhojpuri/Maithili, and use cheap phones.

## What the prototype does (one core flow, end to end)
1. **Morning briefing** - "आज का काम सुनें" speaks today's due visits.
2. **Record a visit by voice** - tap the mic and say e.g.
   *"रेखा देवी, आठ महीना, बीपी 120 बाय 80, आयरन की गोली दी, अगली विज़िट 15 दिसंबर"*.
   The app extracts: beneficiary, visit type, pregnancy month, BP, medicines, danger signs, next visit date.
   Before a beneficiary's first record, the app asks the ASHA to get their spoken permission.
3. **Read-back and confirm** - the app speaks the entry back. Say "हाँ" to save, or "नहीं, बीपी 130 बाय 85 था"
   to fix only that field.
4. **Earnings update** - "विज़िट जुड़ गई। रेखा देवी की अगली विज़िट 15 दिसंबर।"; earnings are on their own tab.
5. **Voice questions** - "मेरा पैसा कितना बना?", "कल किसके घर जाना है?"
6. **Monthly claim form** - "क्लेम फॉर्म बनाओ" builds a printable claim sheet for the ANM to sign.

### When things go wrong
| Situation | What the app does |
|---|---|
| Noise / silence / low confidence (< 0.6) | "आवाज़ साफ़ नहीं आई..." - after 2 failures shows tap buttons / number pad |
| Missing field (e.g. BP for a pregnancy visit) | Asks only for that field: "बीपी कितना था?" |
| Only a first name shared by two people | "रेखा देवी या रेखा कुमारी?" with buttons |
| Misheard name ("Sunitha") | Fuzzy matching (edit distance) to the beneficiary list |
| Unlikely value (BP 1200, month 12, past date) | "मैंने बीपी 1200 सुना। क्या 120 है?" |
| Mixed Hindi / English / Roman / Devanagari, number words | Normalised by the parser ("ek sau bees", "one twenty", "120/80" all = 120) |
| Danger signs (bleeding, high fever, swelling, BP >= 140/90) | Red alert, spoken warning, one-tap call to ANM |
| "Not given" / "no swelling" | Denied medicines and danger signs are not recorded |
| "Yes, but the month is seven" | Applies the correction and reads it back again before saving |
| Unlisted name close to a listed one ("Anita") | Asks; never saves under another name by itself |
| Date that does not exist ("31 February") | Asks for the date again |
| Same visit said twice in a day | Updates the record; it is never paid twice |
| Wrong entry | "पिछला हटाओ" deletes the last visit after confirmation |
| Offline | App reopens from cache after the first visit, saves on the phone, shows "सिंक बाकी", syncs when back online. Browser speech recognition needs a network, so type instead |
| Browser without speech support | Text box + demo sentences still run the same flow |

Privacy: the app stores no audio and collects no location. The browser's speech service may receive audio.
Records sync to the server. See [docs/PRIVACY.md](docs/PRIVACY.md).

## Roles: from a spoken visit to payment
| Role | What they do |
|---|---|
| **ASHA** | Signs up, adds her families, records visits by voice (works offline), sends the monthly report by button or by saying "रिपोर्ट भेजो" / "अहवाल पाठवा", downloads or shares the CSV |
| **ANM** | Sees the ASHAs of her area, danger signs as soon as they sync, and submitted reports; approves, or returns with a reason |
| **Block officer** | Sees all reports, records payment on approved ones, downloads the CSV |

The status (with ANM, returned, approved, paid) comes back to the ASHA's phone at the next sync. A submitted visit
can no longer be changed from the phone, amounts are set by the server, and only the officer can mark money as paid.

## Run it (one command)
```bash
docker compose up --build
```
Open **http://localhost:3000** in **Google Chrome** (Chrome's speech recognition supports Hindi `hi-IN` and Marathi
`mr-IN`) and allow the microphone. No API keys and no `.env` file are needed.

### Demo logins
Buttons on the first screen sign you in. Password for all: `demo1234`.

| Role | Mobile number |
|---|---|
| ASHA | 9000000001 |
| ANM | 9000000002 |
| Block officer | 9000000003 |

**Try the whole flow:** sign in as ASHA, record a visit, open the claim tab and send the report; sign out and sign in
as ANM to approve it; then as block officer to record payment. New ANM and officer accounts need the staff code
`demo-staff`.

Before real use set `DEMO_ACCOUNTS=0` and a long `STAFF_CODE`, serve over HTTPS, and remove any demo accounts
already in the database.

Without Docker (Node 22.13 or newer):
```bash
npm install
npm start      # http://localhost:3000
npm test       # parser checks on Hindi, Hinglish and Marathi, plus conversation, role and server checks
```

### Optional AI extraction
The built-in parser handles the full flow with no key. If you set `LLM_API_KEY` (see `.env.example`; any
OpenAI-compatible API), a signed-in ASHA's first sentence of a visit is also sent to an LLM, which fills only the
fields the parser missed. Without a key, `/api/extract` returns `"key not set"`. Docker Compose reads `.env`; with
`npm`, start using `node --env-file=.env server.js`.

## Install and test on a phone (USB)
Switch on **USB debugging** (and on Xiaomi/Redmi also **Install via USB**), plug the phone in, then:

```bash
npm run phone          # build, install, test
npm run phone:watch    # repeat every time the phone is plugged in
```
The test runs in a separate test mode with sample data, so the app's real records are not read or changed.
It does not test speaking.

## Spoken language
The **हिंदी / मराठी** switch at the top changes the whole screen, what the app says and the language it listens
in (`hi-IN` or `mr-IN`), on the ASHA screen and the ANM dashboard. The phone or browser needs a Marathi
text-to-speech voice to read replies aloud. All wording is in `public/lang.js`; the Marathi wording and
Marathi danger phrases need review by a Marathi-speaking health worker.

## Guided visits
Tap a woman on the home screen, or speak a visit. Pregnancy and newborn visits open a checklist where each
question is **yes, no or not asked**. Speech fills what was said; "हाँ" or "नहीं" answers the highlighted
question; "सेव करो" saves. Blank means not asked, never "normal". The questions are in `public/visits.js` and
need clinical review before real use.

## Android app (optional)
The same screens run as an Android app (Capacitor). It uses the phone's own Hindi speech and voice services,
and opens without a network. Needs Node 20+, JDK 21 and the Android SDK (platform 35).

```bash
npm install
npm run android:sync                      # copy the web app into the Android project
cd android && ./gradlew assembleDebug     # APK: android/app/build/outputs/apk/debug/app-debug.apk
```
Install with `adb install -r <apk>`, or copy the APK to the phone and open it.

To sign in from the phone, give the server's `https://` address on the first screen. For a computer on the USB
cable: run `adb reverse tcp:3000 tcp:3000` and use `http://localhost:3000`. "खात्याशिवाय वापरून पहा" / "बिना खाते के आज़माइए" runs the app
on sample data without a server. Offline speech depends on the phone having the language's speech pack.

This is a debug build for demos, not a Play Store release.

## How it works
| Part | Tool | Why |
|---|---|---|
| Speech to text | Browser **Web Speech API** (`SpeechRecognition`, `hi-IN` or `mr-IN`) | Free, no key, works on Android Chrome |
| Understanding | `public/parser.js` - rule-based Hindi, Hinglish and Marathi parser | Works offline, no key, predictable for numbers and dates |
| Talking back | Browser **SpeechSynthesis** (`hi-IN` or `mr-IN` voice) | Free, no key; every reply is also shown as text |
| Storage | `localStorage` on the phone + **SQLite** on the server (built into Node) | Offline-first: the visit is never lost |
| Accounts | Mobile number and password (scrypt), session tokens, three roles | Each role sees only its own data |
| Server | Node.js + **Express** | Serves the app, sync, reports, CSV export, optional AI endpoint |
| Packaging | **Docker** + `docker-compose.yml` | Judges start it with one command on port 3000 |

```
public/
  index.html   sign-in, today, families, earnings, claim and report
  app.js       voice loop, conversation state machine, offline sync, reports
  account.js   sign in and sign up
  parser.js    Hindi, Hinglish and Marathi -> structured fields, checks, intents
  lang.js      all Hindi and Marathi wording
  visits.js    pregnancy and newborn checklists
  csv.js       register export, used by app and server
  data.js      sample families and SAMPLE incentive rates
  dashboard.*  ANM and block officer screen
  sw.js        offline cache (with manifest.json, icon.svg)
server.js      Express: static app, accounts, sync, reports, export
db.js          SQLite tables, validation, role limits
test/          parser.test.js, flow.test.js
docs/          privacy note, session log
```

Incentive rates in `data.js` are sample values for the demo; real rates vary by state.
For production, speech recognition would move to an Indic model (AI4Bharat IndicConformer / Bhashini / Sarvam)
for better dialect accuracy and on-device/offline use.
