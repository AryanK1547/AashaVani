// The register export handed to supervisors. Used by the app (offline) and by the server.
(function (root) {
  const HEAD = ["Report no", "ASHA name", "ASHA phone", "Area code", "Visit date", "Beneficiary", "Village", "Visit type", "Pregnancy month",
    "BP", "Medicines", "Danger signs", "Checklist yes", "Checklist no", "Next visit", "Amount INR (sample rate)", "Status", "Consent date"];

  // A cell that starts like a formula is kept as text, so opening the file never runs anything
  const cell = (value) => {
    let s = value == null ? "" : String(value);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };

  function row(visit, person = {}, asha = {}) {
    const f = visit.fields || {};
    const answered = (a) => Object.entries(f.answers || {}).filter(([, v]) => v === a).map(([k]) => k).join("; ");
    return [visit.reportId || "", asha.name, asha.phone, asha.area, visit.date, person.name || visit.beneficiaryId, person.village, visit.visit_type,
      f.pregnancy_month, f.bp_systolic ? `${f.bp_systolic}/${f.bp_diastolic ?? "?"}` : "", (f.medicines || []).join("; "), (f.danger || []).join("; "),
      answered("yes"), answered("no"), f.next_visit_date, visit.amount, visit.status, visit.consentDate];
  }

  // The leading mark lets Excel read Hindi and Marathi correctly
  const build = (rows) => "﻿" + [HEAD, ...rows].map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";

  const api = { HEAD, row, build };
  root.AshaCsv = api;
  if (typeof module !== "undefined") module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
