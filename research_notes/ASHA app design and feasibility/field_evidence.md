# Field evidence: digital and voice tools for India's ASHA workers

Compiled 30 November 2026. Source-strength tags: **[Full text]** = the researcher read the page or paper (some via an automated page summariser); **[Search summary]** = taken from a search-engine summary of the linked page and not opened, so verify before quoting. Very little of the evidence is specific to Bihar or Uttar Pradesh.

## Q1. Which voice-first, AI and digital tools for frontline health workers exist, what do they do, and what results or problems were reported?

### Takeaway
App-based job aids have credible but mixed impact evidence (ImTeCHO is the strongest), and the best 2023-2026 AI deployment evidence is ASHABot, a small Rajasthan study of a question-answering bot, not data entry. I found no evaluated or official voice-to-form data-entry deployment for ASHAs; what exists there is hackathon and solo-developer prototypes.

### Cited Findings

**ASHABot / "ASHA Saheli" (Khushi Baby with Microsoft Research India; CHI 2025)** [Full text]
- WhatsApp chatbot (GPT-4, doctor-curated knowledge base) taking text, Hindi voice notes or tap-able "Related Questions"; unanswered questions go to ANMs, whose replies are synthesised when at least three agree. Deployed 107 days in Salumbar district, Rajasthan, with 20 ASHAs and 15 ANMs. — [Ramjee et al.](https://arxiv.org/pdf/2409.10913)
- ASHAs sent 1,761 messages: 1,040 (59.1%) were Related Question taps, 470 audio (26.7%), 251 typed. Per-ASHA average 88 messages (SD 123); two sent none, one sent 555. — [Ramjee et al.](https://arxiv.org/pdf/2409.10913)
- 91.5% of ASHA messages were classed as clinical queries. 37.0% of messages were sent between 5 and 9 AM; users also used it in free time such as bus travel and "at night also". — [Ramjee et al.](https://arxiv.org/pdf/2409.10913)
- 95.7% of ASHA responses to a "was this helpful?" poll (shown on 20% of answers) were yes. The bot answered 83.6% of clinical questions automatically and said "I don't know" to 16.4%; 92.8% of those never received an ANM consensus answer. — [Ramjee et al.](https://arxiv.org/pdf/2409.10913)
- The human-in-the-loop path largely failed: consensus was reached for only 19 questions, mean delay about 58.6 hours (SD 99), ANMs ignored most prompts, saw no incentive, and feared being judged for not knowing. — [Ramjee et al.](https://arxiv.org/pdf/2409.10913)
- Speech problems: transcription errors such as *saans* (breath) heard as *saas* (mother-in-law), *vajan* (weight) as *bhajan*, BCG as BCC; regional dialects and background noise hurt answers; some ASHAs stopped asking critical questions by voice for fear of being misheard. — [Ramjee et al.](https://arxiv.org/pdf/2409.10913)
- Both ASHAs and ANMs often used Google Keyboard speech-to-text rather than WhatsApp's press-and-hold voice note, which was less familiar. ANMs answered 96.8% in text because they could revise it before sending. — [Ramjee et al.](https://arxiv.org/pdf/2409.10913)
- Initial Hindi output was judged "too pure"; the team switched translation approach. — [Ramjee et al.](https://arxiv.org/pdf/2409.10913)
- Limits: only active users were interviewed (18 ASHAs, 10 ANMs); sample education was relatively high (ASHAs: 3 below 10th grade, 9 at 12th, 4 bachelor's, 2 master's); average smartphone use 5.75 years. — [Ramjee et al.](https://arxiv.org/pdf/2409.10913)
- Later scale figures from press/secondary pages conflict: "869 ASHAs onboarded, 24,000+ messages" [Borgen Project](https://borgenproject.org/ai-health-chatbots/) vs "over 3,000 ASHAs, 30,000+ times" [NewsBytes](https://www.newsbytesapp.com/news/science/ai-chatbot-on-whatsapp-is-helping-rural-healthcare-workers/tldr). [Search summary]
- A September 2026 preprint with 20 ASHAs in southern Rajasthan found 19 had heard of ASHA Saheli but **none had used it in the past month**, and several confused it with other tools. Authors: "introduced successfully but has not been integrated into regular practice." Small, partner-recruited sample. — [Sehgal et al. 2026](https://arxiv.org/pdf/2609.17710) [Full text]

**ImTeCHO (SEWA Rural and Argusoft, tribal Gujarat; government ASHAs)**
- Features: auto-generated visit schedule and reminders, checklist forms, decision support with risk stratification, short counselling videos, incentive calculation and monthly reports, PHC web dashboard, offline entry with sync. — [Modi et al., PLOS Medicine 2019](https://journals.plos.org/plosmedicine/article?id=10.1371/journal.pmed.1002939) [Full text]
- Cluster RCT (22 PHCs, Feb 2016-Jan 2017): at least 2 home visits in first week 32.4% vs 22.9% (effect 10.2, 95% CI 6.4-14.0); composite coverage index 43.0% vs 38.5% (4.9, CI 0.2-9.5); exclusive breastfeeding +13.4 points; antenatal home visits +15.7. — [PLOS Medicine](https://journals.plos.org/plosmedicine/article?id=10.1371/journal.pmed.1002939)
- No significant difference in facility delivery, full ANC by ANM or DPT-3; infant deaths 233 vs 236 and neonatal 104 vs 102. — [PLOS Medicine](https://journals.plos.org/plosmedicine/article?id=10.1371/journal.pmed.1002939). A separate cost-effectiveness analysis reports a per-protocol estimate of 11 infant deaths saved, which should be read against the null mortality counts above. — [Costing paper](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC7593859/) [Search summary]
- Adoption: logins on 85% of days; 79% of scheduled visits marked complete. Problems: 96 software issues escalated in 12 months, 17 phones lost or damaged, patchy internet, weaker than expected PHC use of the dashboard, perceived extra workload, and only 3 of 11 intervention PHCs paid incentives through the system. — [PLOS Medicine](https://journals.plos.org/plosmedicine/article?id=10.1371/journal.pmed.1002939)
- Earlier non-randomised pilot (45 ASHAs, 2013-14): login rate 88%, 71% of 10,774 tasks completed, no ASHA stopped using it; home-based newborn care coverage 56% vs 10% in comparison area. Support was intensive: a facilitator phoned ASHAs who had not logged in for 3 days, about 1.43 support calls per ASHA per month, plus monthly review calls and field visits. — [Shah et al., Natl Med J India 2019](https://sewarural.org/sewa/wp-content/uploads/2020/11/NatlMedJIndia.pdf) [Full text]

**Other Indian programmes**
- ReMiND (CommCare job aid with multimedia, Kaushambi district, UP): gains across most endline indicators, but analysis indicated supervisor support ("ASHA Sangini" intervention) rather than the app drove most of the improvement. — [CRS documentation](https://www.crs.org/sites/default/files/2025-05/strengthening-community-health-systems.pdf) [Search summary]. Estimated cost for two blocks INR 12.1 million a year. — [Cost analysis](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC6171293/) [Search summary]
- mSakhi (IntraHealth; Bahraich and Jhansi, UP, from 2012): implementer reports monthly use per ASHA rose from 52 to 121 minutes, 57,222 counselling/self-learning plays, and better identification of sick newborns. Implementer-reported, not independently verified. — [IntraHealth brief](https://www.intrahealth.org/sites/default/files/attachment-files/msakhibrieffinal.pdf) [Search summary]
- M-SAKHI (a different app, rural Maharashtra): mixed-methods evaluation reports ASHAs valued reminders and especially video/audio content. — [Evaluation PDF](https://chwcentral.org/wp-content/uploads/Evaluation-of-Impact-of-the-M-SAKHI-mHealth-App-on-Knowledge-Skills-and-Acceptance-of-use-of-App-by-Maternal-and-Child-Health-Community-Health-Workers-in-Rural-Maharashtra.pdf) [Search summary]
- Mobile Kunji (BBC Media Action, Bihar; audio job aid for FLW counselling): reach was low (8% of population, 39% of beneficiaries reached by a frontline worker); exposure associated with better trust/credibility, knowledge and behaviours. Not adopted nationally. — [JoGH 2020](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC7758913/), [review](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10241028/) [Search summary]
- Kilkari (voice messages to families, not an ASHA tool): RCT in 4 MP districts (n=5,095) found no effect on the primary outcome, exclusive breastfeeding (RR 1.04, 0.88-1.23), a borderline 10-week immunisation gain (RR 1.03), and about 65% of assigned women heard at least half the content of answered calls. — [BMJ Global Health RCT](https://pmc.ncbi.nlm.nih.gov/articles/PMC9288869/) [Search summary]
- Mobile Academy (IVR refresher course for ASHAs, 13 states, 2015-2019 call data): of those who started, 81% completed and over 99% of completers passed; uptake varied by state. — [Reach study](https://europepmc.org/article/pmc/pmc8386225) [Search summary]
- Khushi Baby's data platform in Rajasthan claims 75,000 health workers and 45 million people's records. Organisation-reported. — [Devex story](https://devex.shorthandstories.com/how-digital-record-keeping-is-strengthening-community-health-care-in-india/index.html) [Search summary]

**Government apps relevant to UP and Bihar**
- UP: e-Kavach (NHM mobile/web longitudinal tracking, 2023 rollout in 65 districts; ASHAs refresh household surveys about 6-monthly). — [IHAT roll-out document](https://www.ihat.in/wp-content/uploads/2023/04/Roll-out-of-the-Comprehensive-Primary-Healthcare-Application-in-Uttar-Pr.-1.pdf). ASHA training on it was still being reported in August 2026. — [Amar Ujala](https://www.amarujala.com/uttar-pradesh/basti/training-given-to-ashas-through-e-kavach-app-basti-news-c-207-1-bst1006-163623-2026-08-04). Jan-May 2026 app-store reviews report entry bugs and disappearing records (anecdotal). — [AppBrain listing](https://www.appbrain.com/app/ekavach/com.argusoft.medplat.uphealth.android.app) [all Search summary]
- Bihar: Ashwin Bihar (NIC) records ASHA and ASHA Facilitator daily activity; app-store reviews mention crashes and no way to handle multiple tasks. — [Google Play](https://play.google.com/store/apps/details?id=bih.nic.in.ashwin&hl=en_US) [Search summary]

**Voice and AI landscape 2025-2026**
- Sarvam, EkStep and AI4Bharat's "Listen at Scale" (March 2026) reports 5 million citizens and 7.4 million minutes of voice-agent conversation in 31 days; it targets citizens, not ASHAs. — [Storyboard18](https://www.storyboard18.com/digital/sarvam-ai-launches-listen-at-scale-with-ekstep-ai4bharat-to-expand-multilingual-voice-ai-across-india-91931.htm) [Search summary]
- November 2026: BHASHINI voice prescription/documentation tools are moving into wider hospital use (AIIMS Delhi, JIPMER); these are for hospital clinicians. — [ANI](https://aninews.in/news/business/bhashini8217s-voice-prescription-tool-moves-from-pilot-to-wider-rollout-in-public-healthcare20261121184803/) [Search summary]
- Prototypes found (self-reported, no field evaluation seen): [ASHA Saathi](https://github.com/lokeshm2845/asha-saathi) (offline, Marathi/Hindi/English); [AshaAI](https://github.com/Rohan45create/asha-ai) (offline-first, 12 registers); [Sakhi Hindi voice-to-form](https://dev.to/tushar9802/building-sakhi-hindi-voice-to-form-for-indias-asha-workers-solo-in-six-weeks-2685) (10-20 ASHA pilot only planned); [ASHA Sahayak](https://devpost.com/software/asha-sahayak-voice-first-incentive-transparency) (voice incentive queries, pilot planned). [Search summary]
- **Competitive note:** at least two public repos were built for the same "Scaler x Wispr Flow" hackathon theme: [ASHA-Voice](https://github.com/1919-14/ASHA-Voice) (speak a visit, read back only uncertain fields, correct by voice; author labels it demo only) and [Scaler-hackthon-asha-vaani](https://github.com/SaurabhTiwari0108/Scaler-hackthon-asha-vaani). [Search summary]
- ASR benchmark relevant to field audio (DISPLACE-M, 2026: real frontline-worker conversations in homes, PHCs, Anganwadis; Hindi with Bhojpuri, Magahi, Haryanvi and English mixing): word error rate 25.6% for zero-shot IndicConformer, 19.0% fine-tuned, 23.6% fine-tuned Whisper-large-v3, 18.15% best challenge entry. This is far-field multi-speaker conversation, not single-speaker dictation. — [DISPLACE-M](https://arxiv.org/html/2603.02813) [Full text]
- Older baseline often miscited: in a 13-user Gujarat study, error rates were 4.2% (phone e-forms), 4.5% (SMS) and 0.45% (voice), but **"voice" meant calling a live human operator** who asked questions and read answers back, during a simulated patient interaction; calls took 140 s vs 99 s for forms. It says nothing about ASR accuracy. — [Patnaik et al., ICTD 2009](https://www.cs.cmu.edu/~ebrun/patnaik-ictd09.pdf) [Full text]

### Inferences
- Recurring success factors: a job aid that removes memory load and schedules work, linkage to incentives, short videos, human follow-up and supervision. Recurring failures: dependence on a slow second human loop, bugs and weak phones, double entry, tools nobody is required or paid to use.
- Trial effects came with heavy NGO support; a small team should not assume the same results from software alone.
- Voice-to-form for ASHAs is not novel as a hackathon idea; differentiation would need to be demonstrated accuracy, correction UX and workflow fit.

### Gaps
- No published evaluation of any ASR/LLM voice-note-to-form tool with ASHAs or comparable frontline workers (India or elsewhere) surfaced. This is absence in a limited search, not proof none exists.
- No official Sarvam or AI4Bharat pilot with ASHAs or Anganwadi workers found.
- TeCHO+ (ImTeCHO scale-up) outcomes and post-scale adoption were not researched.
- No independent evaluation of e-Kavach or Ashwin Bihar found.

## Q2. What do ASHAs say they want from a phone app, what do they use phones for beyond data entry, and what user constraints apply?

### Takeaway
ASHAs value tools that tell them what is due, answer questions privately, give them credible counselling material and help them get paid; they use WhatsApp heavily. The binding constraints are unpaid double entry, weak or shared devices, data cost, uneven literacy especially among older workers, English interfaces, and surveillance fears.

### Cited Findings

**Wants and valued uses**
- Most appreciated ImTeCHO aspect: no longer having to remember medical information; prompts told them what to ask and do. Overdue tasks turning red structured visits (and created pressure; some felt workload rose). — [Shah et al.](https://sewarural.org/sewa/wp-content/uploads/2020/11/NatlMedJIndia.pdf)
- 2-3 minute counselling videos were liked as easy and credible ("doctor's voice"), especially for illiterate families, who watched attentively; some found repetition monotonous. ASHAs also valued an on-call team for difficult counselling and referrals; some disliked frequent supervisory calls. — [Shah et al.](https://sewarural.org/sewa/wp-content/uploads/2020/11/NatlMedJIndia.pdf)
- ASHABot uses: private "simple" or sensitive questions (some had been scolded for asking), confirming dosages and numbers, preparing for training sessions, government schemes and financial questions, social issues such as domestic violence and child marriage, answering a family's question during a home visit, and showing an answer to hesitant women who then came for the Antara injection. — [Ramjee et al.](https://arxiv.org/pdf/2409.10913)
- ASHAs trusted the bot highly, partly because of government/partner branding, and some over-relied despite training. — [Ramjee et al.](https://arxiv.org/pdf/2409.10913)
- **Rajasthan PCTS app (strong positive example):** gives ASHAs access to their own records, monthly action plans, task due lists, missing deliveries, incentive status (paid and pending) and short counselling videos. Many (not all) ASHAs used it and valued it. Rural focus group: "this PCTS app which includes our work also and has our data also so now it is easy for us. We can see what work we need to do." Remaining problem: ANMs can modify and must approve data, and late approval delays or forfeits payment. — [ISST, Dec 2024](https://isstdigitallibrary.jivesna.com/jspui/bitstream/123456789/1849/1/Digitalisation%20at%20the%20Frontlines) (study of Haryana, Rajasthan, Kerala, Meghalaya; fieldwork Jan-Mar 2024) [Full text]
- An ASHA on app due dates for vaccination: "we call them to get their vaccination done. This has made our work so easy." — [ISST](https://isstdigitallibrary.jivesna.com/jspui/bitstream/123456789/1849/1/Digitalisation%20at%20the%20Frontlines)
- ISST recommendations drawn from ASHAs: better phones and apps, a technical helpline, better network, payment for digital tasks, no paper/digital duplication, less reporting, and work schedules/task lists. — [ISST](https://isstdigitallibrary.jivesna.com/jspui/bitstream/123456789/1849/1/Digitalisation%20at%20the%20Frontlines)
- WhatsApp is widely used to report activities with photos, share information and contact families; some run ward-level WhatsApp groups. Some rural ASHAs need family members, including children, to help. — [ISST](https://isstdigitallibrary.jivesna.com/jspui/bitstream/123456789/1849/1/Digitalisation%20at%20the%20Frontlines)
- Meghalaya's ASHA payment app sped up claims, though many still used paper because of connectivity, phones, literacy and training. — [ISST](https://isstdigitallibrary.jivesna.com/jspui/bitstream/123456789/1849/1/Digitalisation%20at%20the%20Frontlines)

**Devices, ownership and sharing**
- Most states do not provide ASHAs with phones; most pay for their own phone and data. A low-end smartphone costs about $135-170; a data allowance of about $1.15/month can be a third or a quarter of actual use; one worker used her daughter's old phone. — [New Lines, 31 Mar 2026](https://newlinesmag.com/reportage/indias-digital-health-push-is-overworking-its-front-line-women/) [Full text]
- New Lines also reports 56% of rural women own a smartphone with many sharing (general population, underlying source not checked). — [New Lines](https://newlinesmag.com/reportage/indias-digital-health-push-is-overworking-its-front-line-women/)
- Before government phones (about 2020-21), many Haryana ASHAs shared or borrowed phones; for some the government device was their first smartphone. In Meghalaya, supplied phones froze or crashed with two apps, and rural ASHAs said they could not afford their own. — [ISST](https://isstdigitallibrary.jivesna.com/jspui/bitstream/123456789/1849/1/Digitalisation%20at%20the%20Frontlines)
- In ASHABot's site, phones issued 2+ years earlier ran out of storage and slowed, forcing users to clear WhatsApp chats. — [Ramjee et al.](https://arxiv.org/pdf/2409.10913)
- A local UP (Chandauli) report says old distributed phones overheat and shut down (publication date not confirmed). — [Newstrack](https://newstrack.com/uttar-pradesh/chandauli/asha-workers-smartphone-not-working-work-affected-637364) [Search summary]
- General women's personal **mobile** ownership (not smartphone, not ASHA-specific), 2025 telecom survey as compiled by a secondary site: Bihar 54%, UP 47.1% (age 15+; state estimates carry sampling caveats). — [Population Foundation compilation](https://www.populationindia.com/india-in-numbers/smartphones-and-personal-mobile-ownership-in-india/) [Search summary]
- Rural Madhya Pradesh, 2015: only 19.1% of women had a phone they themselves could use (beneficiaries, not ASHAs). — [Kilkari RCT](https://pmc.ncbi.nlm.nih.gov/articles/PMC9288869/); young married women's phone use there was constrained by gender norms more than overt gatekeeping. — [BMJ GH 2021](https://gh.bmj.com/content/6/suppl_5/e005596) [Search summary]

**Literacy, age, language, training**
- In the Haryana component, most ASHAs had at most 10th-grade education; low digital literacy and English-only workflows were major barriers; older ASHAs relied on peers or younger relatives. One 58-year-old: can listen to WhatsApp voice messages and read Hindi, cannot send messages or read English. — [ISST](https://isstdigitallibrary.jivesna.com/jspui/bitstream/123456789/1849/1/Digitalisation%20at%20the%20Frontlines)
- Typing Hindi half-letters is hard, which pushed some ASHAs to voice. — [Ramjee et al.](https://arxiv.org/pdf/2409.10913)
- Training was often judged inadequate and in the wrong language. — [ISST](https://isstdigitallibrary.jivesna.com/jspui/bitstream/123456789/1849/1/Digitalisation%20at%20the%20Frontlines)
- Bihar: New Lines reports that in December 2024 officials found health data for nearly 20 million people not uploaded, with ASHAs citing inadequate training and technical support; a Bihar trainer calls digital literacy the biggest issue. — [New Lines](https://newlinesmag.com/reportage/indias-digital-health-push-is-overworking-its-front-line-women/)

**Time pressure, duplication, connectivity, pay**
- "Now we do everything twice - once online, and again on paper." Examples: seven apps for one Maharashtra ASHA; about two days to enter 200 patients in Ni-Kshay; an app that logs out every 15 minutes with no save; uploads of 20-30 minutes per person; going out at 11 p.m. for better signal. — [New Lines](https://newlinesmag.com/reportage/indias-digital-health-push-is-overworking-its-front-line-women/)
- "The tasks we were able to do in 4 hours, now take 8 hours... We have to do online work at night also." Digital work is often unpaid; Kerala's Rs 5 per entry in one app is cited as a positive exception. — [ISST](https://isstdigitallibrary.jivesna.com/jspui/bitstream/123456789/1849/1/Digitalisation%20at%20the%20Frontlines)
- Rajasthan/MP study: the same beneficiary data was copied across multiple forms and registers, paper and digital ran in parallel, many ANMs took paper forms for monthly entry, and ASHAs/ANMs could not verify what had been entered digitally. — [Scott et al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC8830249/) [Search summary; page blocked automated fetch]
- In the 2026 Rajasthan preprint, 4 of 20 sessions were disrupted by connectivity; ASHAs raised workload, irregular incentives, reporting burden and data costs. — [Sehgal et al.](https://arxiv.org/pdf/2609.17710)
- Karnataka's platform reportedly cut ASHA diary fields from 485 to 134 key elements (news report, unverified). — [Digital Health News](https://www.digitalhealthnews.com/karnataka-approves-samasta-rollout-to-digitise-health-records) [Search summary]

**Surveillance, trust and gender**
- Haryana ASHAs collectively refused the MDM360 Shield app (live location tracking) in 2021; New Lines reports 20,000+ protested and the app was removed. It also reports a location-verified attendance app still in use in a Maharashtra city despite protests, and 2025 Telangana protests over GPS requirements. — [New Lines](https://newlinesmag.com/reportage/indias-digital-health-push-is-overworking-its-front-line-women/), [ISST](https://isstdigitallibrary.jivesna.com/jspui/bitstream/123456789/1849/1/Digitalisation%20at%20the%20Frontlines)
- Some ASHABot users withheld sensitive questions because they feared Khushi Baby or supervisors could see them; one typed and deleted a menstruation question thinking a man was replying; one feared a domestic-violence question could be traced to her and harm the family. This happened although logs were in fact not shared with supervisors. — [Ramjee et al.](https://arxiv.org/pdf/2409.10913)
- Women's visible phone use is stigmatised in some villages and households; ASHAs described taunts, in-law and husband complaints, and abusive calls from beneficiaries' husbands. — [ISST](https://isstdigitallibrary.jivesna.com/jspui/bitstream/123456789/1849/1/Digitalisation%20at%20the%20Frontlines)

### Inferences
- Design target: older Hindi/dialect-speaking worker on a low-end, storage-constrained phone with paid, intermittent data. Small install or no install (WhatsApp/phone call), offline capture, and autosave follow directly.
- An ASHA-owned benefit (due list, incentive claim draft, replacing the paper copy) is more likely to drive use than supervisor-facing data capture.
- No GPS, no attendance function, and a plain statement of who can see recordings are likely preconditions for trust.

### Gaps
- No ASHA-specific smartphone ownership, sharing, literacy or connectivity statistics for Bihar or UP found.
- No systematic 2024-2026 needs survey ranking ASHA feature preferences.
- Whether ASHAs' own phones are shared with family today, and how that affects patient confidentiality, was not quantified.

## Q3. Is speaking data aloud in a household acceptable, and when do ASHAs record (during or after the visit)?

### Takeaway
The only direct evidence found (ASHABot, Rajasthan) shows hesitancy to speak or play audio aloud for fear of being overheard, especially on sensitive topics; no study tested dictating patient data during a home visit. Recording timing varies: app-enforced programmes entered forms at the visit, while mainstream practice often involves paper diaries first and digital entry later, sometimes late at night.

### Cited Findings
- "ASHAs and ANMs hesitated to speak (or play audio responses) out loud and had concerns about being overheard"; in interviews they avoided sensitive topics or spoke in hushed tones. — [Ramjee et al.](https://arxiv.org/pdf/2409.10913) [Full text]
- ANMs were reluctant to listen to audio in public spaces, calling it "awkward". — [Ramjee et al.](https://arxiv.org/pdf/2409.10913)
- Counter-example: one ASHA asked the bot about heatwave protection for newborns in a group and played the answer aloud to 16-17 ASHAs; another asked it during an anaemic pregnant woman's home visit and relayed the diet advice. Both concern non-sensitive information. — [Ramjee et al.](https://arxiv.org/pdf/2409.10913)
- In the ImTeCHO pilot, all interviewed ASHAs said beneficiaries accepted the app, and observed visits showed no beneficiary discomfort with the phone; this concerns touch entry and videos, not spoken dictation. — [Shah et al.](https://sewarural.org/sewa/wp-content/uploads/2020/11/NatlMedJIndia.pdf) [Full text]
- ImTeCHO design had ASHAs complete and submit a digital form at each home visit to close the task. — [PLOS Medicine](https://journals.plos.org/plosmedicine/article?id=10.1371/journal.pmed.1002939). The mandatory form structured the visit itself. — [Shah et al.](https://sewarural.org/sewa/wp-content/uploads/2020/11/NatlMedJIndia.pdf); a formative study similarly notes added formality. — [Glob Health Action](https://www.tandfonline.com/doi/full/10.3402/gha.v8.26769) [Search summary]
- Current practice elsewhere: record in paper ASHA diaries, then re-enter digitally; updates often late at night, sometimes until midnight. — [New Lines](https://newlinesmag.com/reportage/indias-digital-health-push-is-overworking-its-front-line-women/)
- "They always complete their written work and then we help them in their online work" (peers helping older ASHAs). — [ISST](https://isstdigitallibrary.jivesna.com/jspui/bitstream/123456789/1849/1/Digitalisation%20at%20the%20Frontlines)
- In the 2009 operator-dictation study, workers asked the patient and repeated answers aloud to the operator; authors list an "awkward 3-way social interaction" as a weakness. Simulated setting. — [Patnaik et al.](https://www.cs.cmu.edu/~ebrun/patnaik-ictd09.pdf)
- A 2026 preprint says generated audio should not be framed as approved home-visit material (participants had proposed playing it to family members) and that any client-facing use "would need separate provisions for consent, disclosure, clinical validation, privacy, responsibility, and the woman's ability to refuse AI involvement." — [Sehgal et al.](https://arxiv.org/pdf/2609.17710) [Full text]

### Inferences
- Safer default: dictate **after** leaving the household (walking, at the Anganwadi, at home), with tap or silent entry as a fallback, and earpiece/text read-back in place of loudspeaker playback. This is a hypothesis to test, not an established finding.
- After-visit dictation raises recall-error risk and may still be overheard by the ASHA's own family; a short on-screen checklist at the visit followed by later narration could balance this.
- Sensitive fields (pregnancy outcomes, abortion, family planning, HIV, TB, violence) should probably never require speaking aloud.

### Gaps
- No study of beneficiaries' or family members' views on an ASHA speaking their health details into a phone.
- No time-and-motion data on the share of records made during vs after visits, particularly in Bihar/UP.
- No evidence on consent practice for audio capture by ASHAs; India's data protection rules were reported to have key safeguards deferred to 2027 ([New Lines](https://newlinesmag.com/reportage/indias-digital-health-push-is-overworking-its-front-line-women/)), and legal requirements were not researched here.

## Q4. What unaddressed gaps could a small team realistically target?

### Takeaway
The clearest openings are narrow and ASHA-serving: turn one spoken or messy note into a reviewable draft (to cut double entry), surface due lists and incentive claims, and handle dialect speech with visible correction, all without surveillance features. Government system integration and proof of health impact are not realistic for a small team in the short term.

### Cited Findings
- Duplication across paper, registers and apps remains a core complaint. — [New Lines](https://newlinesmag.com/reportage/indias-digital-health-push-is-overworking-its-front-line-women/), [ISST](https://isstdigitallibrary.jivesna.com/jspui/bitstream/123456789/1849/1/Digitalisation%20at%20the%20Frontlines)
- Platforms built mainly for data entry, without local viewing of past entries, sustain parallel paper records. — [Rajasthan study](https://pmc.ncbi.nlm.nih.gov/articles/PMC13678742/) [Search summary]
- Users want to review and edit before sending; inability to do so deterred audio use, and visible transcripts exposed errors that lowered confidence. — [Ramjee et al.](https://arxiv.org/pdf/2409.10913)
- The ASHABot authors suggest image input and work-calendar personalisation, with user awareness and control over what data is shared with the system and other stakeholders. — [Ramjee et al.](https://arxiv.org/pdf/2409.10913)
- Field ASR in Hindi plus Bhojpuri/Magahi mixing still has roughly 18-26% word error on conversational audio. — [DISPLACE-M](https://arxiv.org/html/2603.02813)
- The 2026 preprint proposes a no-install, standard voice-call format with 5-minute daily sessions and nominal payment for training use (untested). — [Sehgal et al.](https://arxiv.org/pdf/2609.17710)
- Prompt-based job aids reduced memory load and increased visits when paired with supervision. — [Shah et al.](https://sewarural.org/sewa/wp-content/uploads/2020/11/NatlMedJIndia.pdf), [PLOS Medicine](https://journals.plos.org/plosmedicine/article?id=10.1371/journal.pmed.1002939)

### Inferences
Candidate targets, roughly in order of feasibility for a small team:
1. **Post-visit voice note to structured draft** with field-by-field confirmation (names, numbers, dates read back), never auto-submitted; exports a register-ready or portal-ready summary the ASHA copies or shares. Measure time per record and field-level error against typed/paper baseline.
2. **Numeric and clinical-term robustness** for Hindi with Bhojpuri/Magahi mixing: constrained vocabularies, range checks (weight, BP, Hb, dates), confidence flags, tap correction.
3. **ASHA-owned outputs:** today's due list, missed follow-ups, referral note, monthly incentive claim checklist built from the same entries.
4. **Privacy by design:** after-visit capture, silent mode, delete audio after transcription, no location, supervisor access disclosed.
5. **Weak-device delivery:** PWA or WhatsApp, offline queue, autosave, small storage footprint. Offline ASR on low-end phones would need its own feasibility check.
- Do not claim: that voice is proven more accurate for ASHAs, that it works during visits, or that it improves health outcomes.
- Main adoption risk: without write-back to official systems (e-Kavach, Ashwin, RCH), a new tool can become a third entry step. The pitch should show which existing step it removes.
- Minimum validation before building further: shadow a few ASHAs and ANMs in the target block; ask where and when they would speak; test recognition on their own speech, phones and noise; include older, lower-literacy users and not only enthusiasts.

### Gaps
- Availability of official APIs or permitted integration paths for e-Kavach, Ashwin Bihar, RCH or ABDM-linked systems was not researched.
- No cost-per-ASHA figures for LLM/ASR voice pipelines at scale.
- No data on whether ANMs or supervisors would accept voice-derived drafts as records.
- Unexplored sources worth a follow-up: Hindi-language Bihar/UP union and news reporting on app burden in 2025-26; full text of Scott et al. (PMC8830249); Ismail and Kumar's work on frontline data collection; the [Antara Foundation 2025 CHW digital tools report](https://antarafoundation.org/wp-content/uploads/2025/12/Digital-Tools-and-Human-Touch-Ecosystem-Insights-on-Community-Health-Worker-Enablement-in-India-3.pdf) (too large to fetch).
