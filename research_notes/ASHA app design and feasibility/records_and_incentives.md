# ASHA record-keeping, government digital systems and incentive payment workflow (current to 30 Nov 2026)

## 1. Which registers and diaries does an ASHA maintain?

### Takeaway
National guidance names three core tools (Village Health Register, ASHA Diary, drug kit stock card/register). Incentive rules add a set of line lists, due lists, family folders, birth/death records and NCD (CBAC) forms, many of which are paid items.

### Cited Findings
Core tools in national training material (undated edition, old):
- Village Health Register: pregnant women, children aged 0-5, eligible couples and others needing services; updated through village visits. ASHA Diary: record of her work, used to track performance payments due. Drug kit stock card/register: consumption and refill of the drug kit, filled by the refiller or the ASHA - [ASHA Induction Module](https://nhm.gov.in/images/pdf/communitisation/asha/ASHA_Induction_Module_English.pdf)
- The ASHA Facilitator Handbook says service-delivery record-keeping is the job of the ANM and Anganwadi worker (AWW) and "is not to be passed on to the ASHA"; her diary is "only for the purpose of payment and documentation", her register only helps her track who needs services, and she "does not have to submit written monthly reports and formats" (exception noted where regular monthly payment is made, e.g. Rajasthan) - [Handbook for ASHA Facilitators](https://nhm.gov.in/images/pdf/communitisation/asha/Handbook_for_ASHA_Facilitators.pdf)

Lists and records that current incentive rules pay for (July 2025 national sheet):
- Line list and monthly update of eligible couples; expectant mothers (ANC list); children due for immunization; adolescents 10-19; elderly. Family folder (made at start of year, updated monthly). Vital event register (births and deaths). NCD enumeration (CBAC form entry) and updating "in NCD portal" - [NHM ASHA Incentives, July 2025 (archived copy)](https://web.archive.org/web/2026id_/https://nhm.gov.in/New-update-2024-25/ASHA/ASHA-Incentives-July-2025.pdf)
- Other record-type paid tasks: monthly due list for adult BCG, house-to-house pre-campaign survey, line list of lymphoedema/hydrocele cases, eligible couple survey (Mission Parivar Vikas), TB patient bank details seeded in Ni-kshay - [same sheet](https://web.archive.org/web/2026id_/https://nhm.gov.in/New-update-2024-25/ASHA/ASHA-Incentives-July-2025.pdf)
- NCD workflow: "The ASHA will complete the family folder and maintain records in the CBAC register" and the ANM enters records on the tablet - [NCD portal FAQ (pre-staging site, undated)](https://ncd-prestaging.mohfw.gov.in/ncdlandingassets/faqs.html)

### Inferences
- A practical "register set" for design: village health register (with eligible couple, ANC, immunization due, birth/death lists), family folder + CBAC forms, ASHA diary / payment voucher, drug stock card, plus programme-specific lists (TB, leprosy, vector-borne, campaigns). Physical formats and names are likely to differ by state.
- The 2000s-era principle that ASHAs have no reporting formats no longer matches an incentive schedule that pays for monthly list upkeep and portal entry.

### Gaps
- No single current official document listing all ASHA registers with column-level contents was found. UP and Bihar register/voucher formats were not retrieved.
- HBNC/HBYC home-visit form contents were not retrieved (only the visit schedules, in section 3).

## 2. Government digital systems: who enters data, which can an ASHA log into, APIs and import

### Takeaway
In most national systems the ASHA is a paper source whose data someone else types (ANM, BCM/BCPM, data entry operator); she has her own login mainly in some state apps (e-Kavach in UP), reportedly U-WIN and the NCD offline app, and possibly as a Nikshay treatment supporter. No public API or third-party data-import route was found for any of these programme systems; ABDM is the documented integration path, and it covers ABHA and health-record exchange.

### Cited Findings
RCH portal / ANMOL
- ANMOL captures unit-level ANC, PNC, delivery and immunization data linked to the RCH portal, but "enables data entry only at the ANM level"; it does not enumerate all individuals - [UP e-Kavach rollout report, 2022](https://www.ihat.in/wp-content/uploads/2023/04/Roll-out-of-the-Comprehensive-Primary-Healthcare-Application-in-Uttar-Pr.-1.pdf)
- ANMOL 5.0.12 manual (May 2024) is ANM-facing (ANM mapped to village in the RCH portal profile; PIN login) [search excerpt] - [ANMOL manual](https://nhmmizoram.org/upload/Anmol%205.0.12%20User%20Manual_28May2024.pdf)
- ANMs fill the paper RCH register under a separate instruction manual - [UP NHM manual](https://upnrhm.gov.in/assets/site-files/downloads/Instruction_manual_for_ANM_to_record_information_in_RCH_register_version_1.1.pdf)

e-Kavach (Uttar Pradesh)
- Mobile + web app for ASHAs, ANMs and facility staff. ASHAs enter the household enumeration (updated six-monthly), which auto-generates eligible-couple and child lists; ASHA records last menstrual period, ANM confirms pregnancy; delivery entry triggers ASHA postnatal visits. Covers RMNCH and NCD; can generate or link ABHA - [IHAT report, 2022](https://www.ihat.in/wp-content/uploads/2023/04/Roll-out-of-the-Comprehensive-Primary-Healthcare-Application-in-Uttar-Pr.-1.pdf)
- Built on Gujarat's TeCHO platform, chosen partly for integration with GoI RCH and NCD portals; at scale-up about 80,000 smartphones had gone to ASHAs in 381 blocks of 65 districts; RCH integration was described as a future step; CHOs act as trainers - [same report](https://www.ihat.in/wp-content/uploads/2023/04/Roll-out-of-the-Comprehensive-Primary-Healthcare-Application-in-Uttar-Pr.-1.pdf) (2022 figures)
- Web portal is ekavach.upnrhm.gov.in; app package is published under Argusoft's "medplat" namespace [app listing] - [APKPure](https://apkpure.net/ekavach/com.argusoft.medplat.uphealth.android.app)

UP ASHA payment app (BCPM-MIS), separate from e-Kavach
- ASHAs submit paper vouchers; the Block Community Process Manager (BCPM) types them in; MOIC approves; Block Accounts Manager uploads to PFMS. ASHA-level digital entry was only "planned" as of 2022. Integrated with UP's FAMS accounting system (and through it PFMS) and ABDM's Health Facility Registry - [IHAT ASHA Incentive App note, 2022](https://www.ihat.in/wp-content/uploads/2022/08/ASHA-Note_FINAL.pdf)

Bihar ASHWIN (ASHA Performance and Incentive Portal)
- NIC-built, state-level centralised DBT payment since Dec 2020 - [SHS Bihar](https://shs.bihar.gov.in/nhm-programme-details?id=MQ%3D%3D&page=asha)
- Official logins are for BCM, MOIC and BHM; "Asha and Asha Facilitator Entry will be done through BCM Login"; ASHA master data (name, birth year, Aadhaar number) is verified against the Aadhaar server - [Ashwin notice](https://ashwin.bihar.gov.in/Ashwin/ImportantNotice_Ashwin.pdf) (old, undated)

ASHA Soft (Rajasthan)
- ANM verifies the paper claim form; an Information Assistant / PHC health supervisor / data entry operator types it in. Integrated with PCTS (Pregnancy, Child Tracking and Health Services Management System), whose beneficiary line lists are used to compute pay; role-based users are admin, data entry and report viewer - [NCEG case study](https://nceg.gov.in/assets/pdf/ASHASoft_CaseStudy.pdf) (circa 2015, outdated)

NCD portal / app
- Paper-to-ANM model per FAQ: "The ASHA application is being launched soon"; only ANMs then had tablets - [NCD FAQ](https://ncd-prestaging.mohfw.gov.in/ncdlandingassets/faqs.html) (undated, probably outdated)
- The ministry's manual page lists an offline NCD app manual for ASHAs [search excerpt] - [NCD user manuals](https://ncd-prestaging.mohfw.gov.in/ncdlandingassets/user-manual.html)
- ANM manual includes digitising the ASHA's paper format - [CPHC NCD ANM manual](https://www.dghs.mohfw.gov.in/uploads/assets/YuFcTGN6l34lBgcyyg1EYPfkFP8jDPcD4RsaXSXX.pdf)

U-WIN (immunization)
- The U-WIN Vaccinator app is described as having three user types: vaccinator (ANM), ASHA (view due lists, pre-register beneficiaries) and Delivery Point Manager [search excerpt of store/third-party pages; not verified on an official manual] - [Play listing](https://play.google.com/store/apps/details?id=com.uwinapp.sit&hl=en_IN), [third-party guide](https://www.egovtschemes.com/u-win-vaccinator-registration/)

Nikshay (TB)
- A treatment supporter gets a mobile-app/web login keyed to mobile number [search excerpt] - [NTEP treatment supporter scheme](https://nikshayeverwellprod.blob.core.windows.net/training-materials-nikshay/Nikshay%20Documents/DBT%20Scheme%20for%20Treatment%20Supporter.pdf)
- Ni-kshay interoperates with state dashboards and the DBT portal; notification data is public at reports.nikshay.in [search excerpt] - [Exemplars in Global Health](https://www.exemplars.health/topics/digital-health/related-research/digital-ni-kshay)

Poshan Tracker
- Data-entry users are Anganwadi Workers (beneficiaries can self-register; supervisors/officials monitor); ASHAs are not listed among primary users in the pages extracted. Stated stack: "Open API, Cloud Services..."; 3-day offline entry - [Digital India Corporation Q&A, May 2025](https://cdn.digitalindiacorporation.in/wp-content/uploads/2025/05/Ask-Our-Experts_-QA-POSHAN-TRACKER-1.pdf)
- Said to be integrated with U-WIN, RCH and ECCE [search excerpt] - [same Q&A](https://cdn.digitalindiacorporation.in/wp-content/uploads/2025/05/Ask-Our-Experts_-QA-POSHAN-TRACKER-1.pdf)

Other state app
- Karnataka ASHAs demanded an end to "forced work" through the Samasta app (Nov 2026) - [The Week](https://www.theweek.in/news/india/2026/11/25/asha-workers-protest-bengaluru-demands-dks.html)

ABHA / ABDM and third parties
- ABDM milestones: M1 ABHA creation/verification, M2 care-context linking, M3 consented record sharing; forum guidance says at least two milestones (M1 and M2 as base) are needed for production keys [search excerpt, forum, not formal policy] - [ABDM forum](https://devforum.abdm.gov.in/t/completion-of-all-the-milestones/7185), [production-approved integrators](https://sandbox.abdm.gov.in/applications/Integrators/production_approved)
- In e-Kavach, "service providers do not have direct access to the ABHA ID"; it is provided by the individual or searched using identifiers - [IHAT report](https://www.ihat.in/wp-content/uploads/2023/04/Roll-out-of-the-Comprehensive-Primary-Healthcare-Application-in-Uttar-Pr.-1.pdf)

### Inferences
Who types what (synthesis of the above; state practice varies):

| System | ASHA own login? | Main typist | Public API / third-party import found? |
|---|---|---|---|
| RCH portal / ANMOL | No evidence | ANM (DEOs in some states, weakly sourced) | None found |
| e-Kavach (UP) | Yes | ASHA, ANM, facility staff | None found |
| UP ASHA payment app | No (as of 2022) | BCPM | None found |
| ASHWIN (Bihar) | No ASHA entry per notice | BCM | None found |
| ASHA Soft (Rajasthan) | No evidence | DEO / Information Assistant / PHC supervisor | None found |
| NCD portal/app | Offline ASHA app manual exists; rollout unclear | ANM; ASHA paid to enter CBAC | None found |
| U-WIN | Reportedly yes | ANM vaccinator; ASHA pre-registration | None found |
| Nikshay | As treatment supporter, if assigned | Health facility staff | None found |
| Poshan Tracker | No evidence | AWW | "Open API" named as technology; no third-party terms found |
| ABDM / ABHA | n/a | Integrator software | Yes: ABDM sandbox |

- A third-party app should assume it cannot write into these systems. Realistic outputs are structured drafts the ASHA, ANM or block operator copies or prints (voucher, due list, visit notes), or ABDM-compliant records after certification. Automating government app logins with an ASHA's credentials would be unsanctioned.

### Gaps
- No official API documentation or data-sharing process found for RCH/ANMOL, U-WIN, Nikshay, NCD, Poshan Tracker, e-Kavach, ASHWIN or ASHA Soft (limited search; absence of evidence only).
- CHO data-entry role by system was not established beyond training/mentoring in e-Kavach.
- A Bihar ASHA-facing app (e.g. "M-ASHA") could not be confirmed. Current (2026) e-Kavach and NCD app status for ASHAs not retrieved.
- Whether the UP payment app now accepts ASHA-entered vouchers is unknown.

## 3. Incentives: current amounts, state additions, claim, approval, payment, delays and rejections

### Takeaway
The Centre raised the fixed routine-activity package from Rs 2,000 to Rs 3,500 per month (approved March 2025); the July 2025 NHM sheet's 13 routine items add to exactly Rs 3,500, with activity incentives on top. Claims still typically move from paper voucher through ANM verification, block data entry, MOIC approval and PFMS/DBT, and multi-month delays were still being reported in 2026.

### Cited Findings
Headline changes
- Fixed monthly incentive revised Rs 2,000 to Rs 3,500 (Mission Steering Group, 4 March 2025; confirmed in Rajya Sabha 22 July and Lok Sabha 25 July 2025); post-10-year-service recognition raised Rs 20,000 to Rs 50,000 [search excerpt of news reporting the replies] - [Onmanorama](https://www.onmanorama.com/news/kerala/2025/07/25/asha-worker-incentive-increase-centre-health-ministry.html), [The Week, 11 Mar 2025](https://www.theweek.in/wire-updates/national/2025/03/11/par14-rs-asha-workers.html)
- Team-based incentive of up to Rs 1,000/month under Ayushman Arogya Mandir [search excerpt] - [PIB](https://www.pib.gov.in/PressReleseDetailm.aspx?PRID=2079023&reg=48&lang=2)

Routine package, July 2025 sheet (live NHM link returned 404 on 30 Nov 2026; read from Wayback) - [archived sheet](https://web.archive.org/web/2026id_/https://nhm.gov.in/New-update-2024-25/ASHA/ASHA-Incentives-July-2025.pdf), [original URL](https://nhm.gov.in/New-update-2024-25/ASHA/ASHA-Incentives-July-2025.pdf)

| Routine item (monthly) | Rs |
|---|---|
| Line list/update: eligible couples | 400 |
| Expectant mothers (ANC list) | 400 |
| Children due list | 400 |
| Adolescents 10-19 | 100 |
| Elderly | 100 |
| Village/Urban Health and Nutrition Day | 300 |
| Family folder (start of year, updated monthly) | 400 |
| NCD enumeration (CBAC entry) and update in NCD portal | 100 |
| VHSNC/MAS monthly meeting | 250 |
| Block/PHC/UPHC monthly meeting | 250 |
| Birth and death registration register | 400 |
| Health days/campaigns/melas, Ayushman Arogya Shivir mobilisation | 200 |
| Routine immunization mobilisation | 200 |
| Sum (computed by researcher) | 3,500 |

- CONFLICT / OUTDATED: an NHM file labelled 2025-26 still shows the old routine list (VHND Rs 200/session; meetings Rs 150; five list items at Rs 300; immunization mobilisation Rs 150/session) - [NHM 2025-26 annexure](https://www.nhm.gov.in/New-Update-2025-26/ASHA-incentive/ASHA%20Incentives.pdf); same in the [June 2025 "revised" annexure](https://nhm.gov.in/New-update-2024-25/ASHA/Annexure%20I-Revised%20-%20June%202025%20(1).pdf) and an [older NHSRC sheet](https://nhsrcindia.org/sites/default/files/2024-02/ASHA%20Incentive%20for%20Routine%20and%20Recurrent%20Activities_Revised.pdf)

Activity incentives (July 2025 sheet; matching items also in the 2025-26 annexure) - [archived July 2025](https://web.archive.org/web/2026id_/https://nhm.gov.in/New-update-2024-25/ASHA/ASHA-Incentives-July-2025.pdf), [2025-26 annexure](https://www.nhm.gov.in/New-Update-2025-26/ASHA-incentive/ASHA%20Incentives.pdf)

| Area | Activity: amount (Rs) |
|---|---|
| Maternal | JSY ANC 300 rural / 200 urban; JSY institutional delivery 300 / 200; death of woman 15-49 reported by phone within 24h 200; high-risk pregnancy (HRP) follow-up under E-PMSMA 100/visit, max 300; healthy HRP outcome at 45 days 500; postnatal HRP identification with healthy outcome 250 |
| Child | Newborn home visits (6 institutional / 7 home delivery, to day 42) 250; young child visits 50 x 5 = 250; low-birth-weight/SNCU follow-up 50/quarter; under-5 death report 50; ORS distribution 100 |
| Immunization | Full (under 1 year) 100; complete (to 2 years) 75; pulse polio 100/day; DPT booster 50 |
| Family planning | Spacing 2 years after marriage 500; 3 years after first child 500; limiting after 2 children 1,000; tubectomy 150-300; vasectomy 200-400; postpartum sterilisation 300-400 (state category); PPIUCD or PAIUCD escort 300; Antara 100/dose (4th 200); eligible couple survey 150/round; Nayi Pahel kit 200; Saas Bahu Sammelan 200. (2025-26 annexure also shows a Rs 150 IUCD escort rate outside Mission Parivar Vikas) |
| Adolescent | Sanitary napkins 1/pack of 6; monthly meeting 50; peer educator selection 100; Adolescent Health Day 200 |
| Nutrition / PLA | PLA meetings 100 x 2/month (10 states incl. UP, Bihar); SAM referral 100 + follow-up 200; albendazole 100 biannual; MAA meeting 100/quarter; Anaemia Mukt Bharat 100/month (children), 50/month (women) |
| Abortion care | Transport/escort 200 (surgical), 400 (medical) |
| TB | Treatment supporter, drug-sensitive 1,000; drug-resistant 5,000 (2,000 + 3,000); informant 500; bank seeding in Ni-kshay 50; preventive therapy completion 250; adult BCG session 150 max per site (split if two mobilisers); BCG due list 300/month; BCG survey 300 |
| Leprosy | Detection 250 (early) / 200 (late); completion PB 400, MB 600; case detection campaign 75/day x 14 = 1,050 |
| Vector-borne etc. | Malaria slide/RDT 15; complete treatment 200; lymphoedema line list 200; filariasis drug administration 3,000; AES/JE referral 300; kala-azar spray rounds 100 each; kala-azar case 500; PKDL 500; dengue source reduction up to 200/month, 2,400/year; iodine salt testing 25/month |
| NCD / CPHC | CBAC form 10 per person (one-time); HTN/diabetes/cancer follow-up 50 per case (period truncated in file, appears biannual); new CPHC packages 1,000/month, activity-linked |
| Other | Toilet motivation 75; tap connection 75; certification 5,000 per certificate, two certificates |

Uttar Pradesh
- Cabinet decision 18 Nov 2026: regular-activity amount Rs 3,500 to Rs 4,500/month (reported as Rs 2,000 NHM + Rs 1,500 state, state adding Rs 1,000), plus a new MCH add-on of up to Rs 1,000 for eight activities (e.g. extra ANC check-ups 200, overnight stay with pregnant woman 200); NHM activity pay cited as up to Rs 9,650 across 66 activities; effective date not stated - [UP Tak, 19 Nov 2026](https://www.uptak.in/apna-up/story/earnings-of-asha-workers-in-up-have-increased-the-government-has-raised-the-incentive-amount-by-up-to-2000-3563334-2026-11-19)
- Same decision: maximum rises Rs 13,150 to Rs 15,150; about 1,85,418 ASHAs, urban ASHAs and Sanginis [search excerpt for headcount] - [Prabhat Khabar](https://www.prabhatkhabar.com/state/uttar-pradesh/up-cabinet-decision-2026-asha-workers-incentive-increase-2000-rupees-monthly)
- CONFLICT: UP reporting still describes the NHM share as Rs 2,000, not the revised Rs 3,500.

Bihar
- Official page: 53 NHM incentive types plus a state performance incentive of Rs 1,000/month for ASHAs and facilitators (resolution dated 9 Aug 2019) - [SHS Bihar](https://shs.bihar.gov.in/nhm-programme-details?id=MQ%3D%3D&page=asha) (stale: data to Dec 2020)
- July 2025 pre-election announcement raised it from Rs 1,000 to Rs 3,000 - [India TV, 30 Jul 2025](https://www.indiatvnews.com/bihar/news-bihar-cm-nitish-kumar-hikes-incentives-for-asha-mamta-workers-check-revised-amounts-latest-updates-2025-07-30-1001158)

Other states (recent)
- Karnataka: written order on 29 Nov 2026 adding Rs 2,000 to the state honorarium (Rs 5,000 to Rs 7,000) from 1 Jan 2027 - [The Week, 30 Nov 2026](https://www.theweek.in/news/india/2026/11/30/asha-workers-call-off-protest-after-karnataka-govt-hikes-honorarium-by-indian-rupee2000.html)

Claim and approval chain
- UP: ASHA fills monthly voucher; ANM verifies and returns it; ASHA hands it to BCPM; BCPM enters head-wise and submits; MOIC approves or rejects back with remarks; Block Accounts Manager verifies and uploads to PFMS; credit to bank, SMS. Turnaround reported cut from 1-6 months to about 15 days; share of ASHAs paid rose from 75% at 2018 launch to consistently above 90% - [IHAT note, 2022](https://www.ihat.in/wp-content/uploads/2022/08/ASHA-Note_FINAL.pdf) (programme-partner self-report, outdated)
- UP target dates: ANM approval by 20th, BCPM entry by 25th, MOIC by 28th [search excerpt; IHAT note shows a differing first deadline of the 18th] - [Vikaspedia](https://health.vikaspedia.in/viewcontent/health/health-care-innovations/good--replicable-and-innovative-practices/digital-asha-payment?lgn=en)
- Bihar: ANM verifies community-based activities; BCM (block) or DCM (district hospital/medical college) verifies institution-based ones; BHM forwards; MOIC approves/rejects; ASHA Resource Centre; state Finance Cell; digital signature; DBT. Liability for wrong entry/verification is fixed at every level, with MOIC responsible for approving wrong payments - [SHS Bihar](https://shs.bihar.gov.in/nhm-programme-details?id=MQ%3D%3D&page=asha)
- Rajasthan: ANM verification and data entry 26th-30th; MOIC sanction/fund transfer order by 4th; Chief Medical and Health Officer releases with digital signature 5th-7th; direct bank credit and SMS. Before ASHA Soft, cash/cheques with at least 1-2 months delay - [NCEG case study](https://nceg.gov.in/assets/pdf/ASHASoft_CaseStudy.pdf) (outdated)
- National facilitator guidance: monthly payment after ANM verification; facilitators to ensure ANMs sign forms, forms reach the PHC on time, and escalate delays to the Block Community Mobiliser - [Facilitator Handbook](https://nhm.gov.in/images/pdf/communitisation/asha/Handbook_for_ASHA_Facilitators.pdf)

Delay evidence
- Bihar, Dhanrua (Patna), 27 June 2026: workers report 12 months of honorarium plus state share unpaid; promised by 15 June, not received; indefinite work boycott from 22 June; article gives no cause or official response - [ETV Bharat](https://www.etvbharat.com/hi/state/dhanarua-chc-asha-workers-protest-for-pending-payment-since-one-year-in-patna-brs26062704845)
- Bihar facilitators report 12 months pending (headline/search excerpt) - [Nav Bihar Time](https://navbihartime.com/news/honorarium-pending-for-12-months/); East Champaran protesters asked that Ashwin be activated and payments routed through it [search excerpt] - [Deshvani, Jun 2026](https://deshvani.in/news-20260627-0849-18458/)
- UP: Sonbhadra protest over long-pending incentives, April 2026 - [Amar Ujala](https://www.amarujala.com/video/uttar-pradesh/sonebhadra/video-asha-workers-outraged-over-pending-incentives-stage-protest-demanding-payment-2026-04-10); Kanpur JSY payments pending 9 months and ASHA honorarium stuck [search excerpt] - [Bhaskar Digital](https://bhaskardigital.com/kanpur-payments-under-the-janani-suraks-for-asha-wated-rounds-of-the-chc/)
- Meghalaya (around Jan 2026): NHM attributed delay to moving ASHA App payments to the SNA SPARSH fund-release platform - [Meghalaya Monitor](https://meghalayamonitor.com/ashas-to-protest-from-jan-8-for-pending-incentives/)
- Kerala: March 2025 Lok Sabha reply on strike said Nov 2024-Feb 2025 incentives had been cleared (third-party reproduction) - [AIR copy](https://www.newsonair.gov.in/wp-content/uploads/2025/03/malaya-1.pdf)
- Aug 2025 union-aligned report: no ASHA had yet received the increased Rs 3,500 - [People's Democracy](https://peoplesdemocracy.in/2025/0803_pd/victory-asha-workers-incentive-hike-announced-following-nationwide-struggles) (partisan source, dated)
- Survey of 1,502 ASHAs: 55% reported delays always or most of the time [search excerpt; survey year/place not checked] - [PMC9242609](https://pmc.ncbi.nlm.nih.gov/articles/PMC9242609/)
- Separate NHM financing pools make receipts irregular; TB and vector-borne incentives delayed up to 3-4 years in Assam, Bihar, Jharkhand [search excerpt, older] - [CBGA](https://www.cbgaindia.org/blog/why-do-asha-workers-in-india-earn-so-little/)
- NHSRC reviews: 2-3 month delays common in districts reviewed, state-to-district fund release a bottleneck (2017) [search excerpt] - [ASHA Update Jan 2017](https://nhsrcindia.org/sites/default/files/2021-06/ASHA%20Update%20January-2017.pdf); minimal/no delay in several states incl. UP by 2019 - [ASHA Update Jan 2019](https://nhsrcindia.org/sites/default/files/2021-06/ASHA%20Update%20Jan%202019.pdf)

Rejection / partial payment
- Legacy UP system: partial and delayed payments, no tracking of whether vouchers were submitted or paid, repeated re-keying into Excel and PFMS formats - [IHAT note](https://www.ihat.in/wp-content/uploads/2022/08/ASHA-Note_FINAL.pdf)
- Generic (not ASHA-specific) PFMS DBT failures include Aadhaar not seeded to a bank account in NPCI mapper; remedies are at the bank - [PFMS rejection remedies](https://pfms.nic.in/sitePages/doc/PFMS_Validation_Payment_Rejection_Remedies.pdf)
- CAG (2024 report chapter, appears to concern Chhattisgarh): 2.22 lakh of 23.33 lakh women did not receive JSY cash, mainly for lack of bank accounts. These are beneficiary payments, not ASHA incentives - [CAG chapter 7](https://cag.gov.in/uploads/download_audit_report/2024/19-Chapter-7---NHM-066a38e8478e6f3.34094448.pdf)

### Inferences
- "Maximum" figures are ceilings that require every eligible event to occur and be verified; they are not typical take-home. (UP's yearly app averages of about Rs 4,000-5,000 in the 2022 note are labelled ambiguously, with mismatched charts, and should not be used as earnings figures.)
- Natural failure points: event not recorded in diary/register; missing ANM signature; mismatch with RCH/PCTS entry; block re-keying; wrong head or budget availability; MOIC rejection; fund release lag; bank/Aadhaar failure. A per-claim ledger (event, date, beneficiary, rate, evidence, status, amount received) addresses reconciliation, the part the ASHA can control.
- Long-horizon items (45-day survival, TB completion, 2-3 year spacing) need reminders because claims fall due months or years after the first work.
- Rates must be configurable by state and effective date.

### Gaps
- No official order or circular implementing Rs 3,500 and its item breakup (effective date, arrears) was retrieved; the sum match is the researcher's inference.
- No 2024-2026 parliamentary answer or CAG finding quantifying ASHA payment delays or rejections was found; no ASHA-specific rejection-reason data. PIB's 2026 standing committee release ([PRID 2296281](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2296281&reg=48&lang=2)) returned HTTP 403.
- Whether Bihar's Rs 3,000 is notified and paid through ASHWIN, and the current official UP and Bihar rate lists, were not confirmed.
- Current claim deadlines and rules for late claims were not found.

## 4. Documented pain points: duplicate entry, unpaid work, phones, app burden, strikes

### Takeaway
Evidence shows parallel paper and digital entry, language and connectivity barriers, self-borne phone/data costs in at least one state, and repeated 2025-26 agitations mainly over pay and arrears. Rigorous national measurement of ASHA data-entry time is lacking.

### Cited Findings
Duplicate entry and app usability
- NHSRC-hosted NCD app evaluation, 89 ASHAs in Mukandpur, Punjab (2021): 77% still used paper alongside the app; the app was predominantly English with English-only input; about 5% needed complete assistance; some outlying villages had poor network; ASHAs reported extra workload with little honorarium - [IRHSS evaluation](https://nhsrcindia.org/sites/default/files/IRHSS_%20A%20Training,%20Process,%20and%20Impact%20Evaluation%20of%20Utilizing%20ASHAs%20for%20NCD%20Screening.pdf)
- South India mixed-methods study: dual entry in app and paper, and lack of prompt feedback, were key barriers [search excerpt, pre-2024] - [study](https://www.researchgate.net/publication/341160817_Assessing_the_implementation_of_a_mobile_App-based_electronic_health_record_A_mixed-method_study_from_South_India)
- "Disconnected Data" paper (likely 2025): duplicated entry across paper and digital, power/internet problems, more data work [search excerpt] - [paper](https://www.researchgate.net/publication/394550465_Disconnected_Data_mHealth_data_systems_and_challenges_for_primary_health_care_workers_in_India)
- Kashmir opinion essay: work done in the field counts as incomplete if the app does not accept it; data entered by hand and again digitally [search excerpt, not peer reviewed] - [essay](https://datasyn.substack.com/p/when-care-work-becomes-data-work)

e-Kavach pilot (2021-22, implementer report) - [IHAT](https://www.ihat.in/wp-content/uploads/2023/04/Roll-out-of-the-Comprehensive-Primary-Healthcare-Application-in-Uttar-Pr.-1.pdf)
- Older or less educated workers hesitated with smartphones; some relatives were trained to help with entry; poor connectivity even on official CUG SIMs (offline entry allowed, internet needed to log in and sync); duplicate family entries; mandatory fields unavailable in the field had to be made optional.
- Positive counter-evidence: quoted ASHAs valued auto due lists and not carrying a register.

Counter-evidence on uptake
- Gujarat ImTeCHO was reported highly acceptable and useful by ASHAs (older, small qualitative sample) [search excerpt] - [NMJI](https://nmji.in/high-uptake-of-an-innovative-mobile-phone-application-among-community-health-workers-in-rural-india-an-implementation-study/)

Phones and costs
- Karnataka protest coverage: workers say neither phones nor internet money are provided and they pay themselves; union wants good phones and training [search excerpt] - [The South First](https://thesouthfirst.com/karnataka/once-bitten-twice-shy-karnataka-ashas-on-indefinite-stir-firm-on-rs-15000-honorarium-demand/)

Strikes and agitations
- Karnataka, 17-29 Nov 2026: sit-in for Rs 15,000 honorarium, pending incentives, retirement benefits and an end to Samasta app work - [The Week, 25 Nov](https://www.theweek.in/news/india/2026/11/25/asha-workers-protest-bengaluru-demands-dks.html); called off after the Rs 2,000 order, with other demands to be taken up later - [The Week, 30 Nov](https://www.theweek.in/news/india/2026/11/30/asha-workers-call-off-protest-after-karnataka-govt-hikes-honorarium-by-indian-rupee2000.html)
- Kolkata, January 2026: demonstrations for Rs 15,000 honorarium - [AIR News](https://www.newsonair.gov.in/asha-workers-stage-protest-in-kolkata-seeking-rs-15000-monthly-honorarium)
- Kerala, 2025: prolonged protest (past 40 days) - [AIR News](https://newsonair.gov.in/asha-workers-protest-in-kerala-enters-40th-day)
- Bihar, June 2026: block-level boycott affecting immunization, institutional delivery and ANC - [ETV Bharat](https://www.etvbharat.com/hi/state/dhanarua-chc-asha-workers-protest-for-pending-payment-since-one-year-in-patna-brs26062704845)

### Inferences
- Design priorities supported by this evidence: local-language voice or low-typing input, offline-first operation, one capture reused for diary, due list and voucher, tolerance of missing fields, payment status visibility, and use on low-end personal phones.
- A new app that adds one more entry step would likely worsen burden; it needs to replace or pre-fill existing work. Health data handling and official permission need to be addressed since no sanctioned write path into government systems was found.

### Gaps
- No recent peer-reviewed, UP- or Bihar-specific time-use study quantifying duplicate entry or unpaid hours was found.
- No reliable current figures on ASHA smartphone ownership or government-issued phone coverage nationally or in Bihar.
