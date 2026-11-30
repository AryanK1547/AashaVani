# AshaVaani (आशा वाणी)

**Speak the visit once, get paid for every task.**
A voice-first visit register and earnings tracker for India's 10 lakh+ ASHA health workers.
Built for the Scaler x Wispr Flow "Build for Bharat" hackathon (theme: Healthcare access).

## The problem
ASHAs are paid per task, but only for tasks they can prove on paper. They keep 10-16 registers, then copy
the same visit into government apps and a monthly claim form. Missing or mismatched records get claims
rejected, and pay arrives months late. Most ASHAs type slowly, work in Hindi/Bhojpuri/Maithili, and use cheap phones.

## What the prototype does (one core flow, end to end)
1. **Morning briefing** - "शुरू करें" speaks today's due visits.
2. **Record a visit by voice** - tap the mic and say e.g.
   *"रेखा देवी, आठ महीना, बीपी 120 बाय 80, आयरन की गोली दी, अगली विज़िट 15 दिसंबर"*.
   The app extracts: beneficiary, visit type, pregnancy month, BP, medicines, danger signs, next visit date.
   Before a beneficiary's first record, the app asks the ASHA to get their spoken permission.
3. **Read-back and confirm** - the app speaks the entry back. Say "हाँ" to save, or "नहीं, बीपी 130 बाय 85 था"
   to fix only that field.
4. **Earnings update** - "विज़िट जुड़ गई। इस महीने ₹945 कमाए, ₹630 का क्लेम बाकी है।"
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

**ANM dashboard** (`/dashboard.html`): danger signs and claims awaiting signature, from synced visits.
It needs `SYNC_KEY`.

## Run it (one command)
```bash
docker compose up --build
```
Open **http://localhost:3000** in **Google Chrome** (Chrome's speech recognition supports Hindi, `hi-IN`).
Allow microphone access. No API keys and no `.env` file are needed.

**Access code (set it before putting the app online):** start with `SYNC_KEY=your-long-code`, then open
the app once as `/#key=your-long-code` on the ASHA's phone. Enter the same code on the dashboard.
Without it, anyone who can reach the server can sync records and use AI extraction.
Offline use and the microphone need `localhost` or HTTPS.

Without Docker:
```bash
npm install
npm start      # http://localhost:3000
npm test       # parser checks on Hindi/Hinglish sentences, plus conversation and server checks
```

### Optional AI extraction
The built-in parser handles the full flow with no key. If you set `LLM_API_KEY` (see `.env.example`;
any OpenAI-compatible API), the server also asks an LLM to fill fields the parser missed.
Without a key, `/api/extract` returns `"key not set"` and the badge shows *AI key not set*.

## Install and test on a phone (USB)
Switch on **USB debugging** (and on Xiaomi/Redmi also **Install via USB**), plug the phone in, then:

```bash
npm run phone          # build, install, test
npm run phone:watch    # repeat every time the phone is plugged in
```
The test runs on sample data, saves the app's own data first and puts it back. It does not test speaking.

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

To sync with a server, open **सर्वर सेटिंग** at the bottom of the home screen and enter its `https://` address
and access code. For a computer on the USB cable: run `adb reverse tcp:3000 tcp:3000` and enter
`http://localhost:3000`. Offline Hindi speech depends on the phone having the Hindi speech pack.

This is a debug build for demos, not a Play Store release.

## How it works
| Part | Tool | Why |
|---|---|---|
| Speech to text | Browser **Web Speech API** (`SpeechRecognition`, `lang = "hi-IN"`) | Free, no key, works on Android Chrome |
| Understanding | `public/parser.js` - rule-based Hindi/Hinglish parser | Works offline, no key, predictable for numbers and dates |
| Talking back | Browser **SpeechSynthesis** (`hi-IN` voice) | Free, no key; every reply is also shown as text |
| Storage | `localStorage` on the phone + `/api/sync` to the server | Offline-first: the visit is never lost |
| Server | Node.js + **Express** | Serves the app, sync endpoint, optional AI endpoint |
| Packaging | **Docker** + `docker-compose.yml` | Judges start it with one command on port 3000 |

```
public/
  index.html   screens: Today, My earnings, Claim form
  app.js       voice loop + conversation state machine + ledger + claim
  parser.js    Hindi/Hinglish -> structured fields, checks, intents
  data.js      seed beneficiaries and SAMPLE incentive rates
  dashboard.*  ANM view of synced visits
  sw.js        offline cache (with manifest.json, icon.svg)
server.js      Express server: static app, /api/config, /api/extract, /api/sync
test/          parser.test.js, flow.test.js
docs/          privacy note, session log
```

Incentive rates in `data.js` are sample values for the demo; real rates vary by state.
For production, speech recognition would move to an Indic model (AI4Bharat IndicConformer / Bhashini / Sarvam)
for better dialect accuracy and on-device/offline use.
