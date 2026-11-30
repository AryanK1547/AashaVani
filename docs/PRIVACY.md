# AshaVaani: privacy and consent

This describes the hackathon prototype, which uses sample beneficiaries. It is a design note, not legal advice, and the app is **not yet compliant** with India's Digital Personal Data Protection (DPDP) Act, 2023.

## What is handled

| Data | Where it goes |
|---|---|
| Voice | Not stored by the app. The browser's speech recognition may send audio to its maker's service (in Chrome, Google). |
| Transcript text | Not stored. Sent to the server and on to an AI provider only if an AI key is configured, together with the list of beneficiary names. |
| Visit record: beneficiary ID, visit type, date, pregnancy month, blood pressure, medicines, danger signs, next visit, incentive amount and claim status, consent date, confirmation time | Saved in the phone browser, then synced to the app server. |
| Location | Not collected. |

## Consent and control

- Before a beneficiary's first visit is saved, the ASHA asks them aloud whether their health details may be recorded and shared with the ANM. "No" saves nothing. "Yes" is stored with its date.
- Every record is read back, and saved only after the ASHA confirms it. A correction always overrides "yes" when the app understands it.
- A danger sign is announced even when consent is refused, so that care is not delayed.
- Deleting a visit removes its health details on the phone and the server at the next sync. A bare entry (IDs, date, type, amount) remains to mark the deletion.

## Protection in the prototype

- With `SYNC_KEY` set, syncing, AI extraction and the ANM dashboard require that code. **Without it, anyone who can reach the server can send records and use AI extraction.** The dashboard stays off.
- The server keeps only expected fields, limits request size and rate, and sends basic security headers.

## Gaps to close before real use

1. A full notice in the beneficiary's language: purpose, who sees the data, how to withdraw consent and complain. Today it is a single question, there is no way to withdraw, and consent rests on the ASHA's report.
2. Children's data (newborn and vaccination visits) and beneficiaries under 18 need a parent or guardian consent flow, subject to any health-service exemption that applies.
3. Individual logins for ASHAs and ANMs in place of one shared code, with access limited to their own area and an access log.
4. HTTPS, and encryption of stored data. Records are currently plain text in the browser and in a server file.
5. Retention periods, access, correction and erasure requests, and a breach response process.
6. Speech recognition that runs on the device or under a data processing agreement.
7. Legal review against the DPDP Act and Rules, and approval from the state health department.
