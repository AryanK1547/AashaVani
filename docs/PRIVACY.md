# AshaVaani: privacy and consent

This describes the hackathon prototype. Use made-up people only. It is a design note, not legal advice, and the app is **not yet compliant** with India's Digital Personal Data Protection (DPDP) Act, 2023.

## What is handled

| Data | Where it goes |
|---|---|
| Voice | Not stored by the app. The browser's speech recognition may send audio to its maker's service (in Chrome, Google). |
| Transcript text | Not stored. Sent to the server and on to an AI provider only if an AI key is configured, together with the list of beneficiary names. |
| Family record: name, work type, village, pregnancy month or birth date, next visit | Saved on the phone, then in the server database under the ASHA's account. |
| Visit record: visit type, date, pregnancy month, blood pressure, medicines, danger signs, checklist answers, next visit, amount and claim status, consent date | Saved on the phone, then in the server database. Danger signs are visible to the area's ANM after sync; the rest once sent in a report. The block officer sees reports. |
| Accounts: name, mobile number, role, area, password | Server database. The password is stored only as a salted scrypt hash. |
| CSV export | Holds names and health details. It goes wherever the user sends it. |
| Location | Not collected. |

## Consent and control

- Before a beneficiary's first visit is saved, the ASHA asks them aloud whether their health details may be recorded and shared with the ANM. "No" saves nothing. "Yes" is stored with its date.
- Every record is read back, and saved only after the ASHA confirms it. A correction always overrides "yes" when the app understands it.
- A danger sign is announced even when consent is refused, so that care is not delayed.
- Deleting a visit removes its health details on the phone and the server at the next sync. A bare entry (IDs, date, type, amount) remains to mark the deletion.

## Protection in the prototype

- Every data request needs a signed-in session. An ASHA reads her own records, an ANM her area's, the block officer all submitted reports.
- ANM and officer accounts need a staff code. Sign-in attempts and requests are rate-limited.
- The server keeps only expected fields, strips markup from free text, sets amounts itself and keeps submitted visits unchanged.
- **Demo logins with a public password are on by default. Set `DEMO_ACCOUNTS=0` before real data is entered.**

## Gaps to close before real use

1. A full notice in the beneficiary's language: purpose, who sees the data, how to withdraw consent and complain. Today it is a single question, there is no way to withdraw, and consent rests on the ASHA's report.
2. Children's data (newborn and vaccination visits) and beneficiaries under 18 need a parent or guardian consent flow, subject to any health-service exemption that applies.
3. Verified staff accounts, phone number verification, password reset, an access log, and an ASHA's area assigned by an administrator (today she types it herself).
4. HTTPS, and encryption of stored data. Records are plain text on the phone and in the database file.
5. Retention periods, access, correction and erasure requests, and a breach response process.
6. Speech recognition that runs on the device or under a data processing agreement.
7. Legal review against the DPDP Act and Rules, and approval from the state health department.
