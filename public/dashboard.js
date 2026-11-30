// ANM view of synced visits. Read only. The access code is kept for this browser tab only.
(function () {
  const { RATES, BENEFICIARIES } = window.ASHA_DATA;
  const $ = (id) => document.getElementById(id);
  const DANGER_HI = { bleeding: "खून आना", "high fever": "तेज़ बुखार", swelling: "सूजन", "baby not feeding": "बच्चा दूध नहीं पी रहा", "breathing difficulty": "साँस की तकलीफ़", "fits / unconscious": "दौरा / बेहोशी", "high BP": "बीपी बहुत ज़्यादा" };
  const name = (id) => (BENEFICIARIES.find((b) => b.id === id) || { name: id }).name;
  const rupee = (n) => "₹" + n.toLocaleString("en-IN");
  const shortDate = (d) => d.split("-").reverse().join("/");

  function rows(id, data, columns, empty) {
    const body = $(id);
    body.textContent = "";
    for (const cells of data.length ? data : [[empty]]) {
      const tr = body.insertRow();
      for (const value of cells) tr.insertCell().textContent = value;
      if (!data.length) tr.cells[0].colSpan = columns;
    }
  }

  function render(records) {
    const now = new Date();
    const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const list = records.filter((r) => r.date.startsWith(month)).sort((a, b) => b.date.localeCompare(a.date));
    const danger = list.filter((r) => r.fields?.danger?.length);
    const claimed = list.filter((r) => r.status === "claimed");
    const total = (arr) => rupee(arr.reduce((a, r) => a + r.amount, 0));
    $("tVisits").textContent = list.length;
    $("tDanger").textContent = danger.length;
    $("tClaimed").textContent = total(claimed);
    $("tPaid").textContent = total(list.filter((r) => r.status === "paid"));
    rows("dangerRows", danger.map((r) => [shortDate(r.date), name(r.beneficiaryId), r.fields.danger.map((d) => DANGER_HI[d] || d).join(", "),
      r.fields.bp_systolic ? `${r.fields.bp_systolic}/${r.fields.bp_diastolic ?? "?"}` : "-"]), 4, "कोई खतरे का संकेत नहीं");
    rows("claimRows", claimed.map((r) => [shortDate(r.date), name(r.beneficiaryId), RATES[r.visit_type].label, r.amount,
      r.consentDate ? "✔ " + shortDate(r.consentDate) : "दर्ज नहीं"]), 5, "कोई क्लेम बाकी नहीं");
  }

  async function load(key) {
    $("msg").textContent = "लोड हो रहा है...";
    try {
      const r = await fetch("/api/records", { headers: { "X-Sync-Key": encodeURIComponent(key) } });
      if (!r.ok) {
        $("board").classList.add("hidden");
        $("msg").textContent = r.status === 401 ? "कोड गलत है।" : r.status === 501 ? "डैशबोर्ड बंद है: सर्वर पर SYNC_KEY सेट करें।" : "डेटा नहीं मिला।";
        return;
      }
      sessionStorage.setItem("asha_key", key);
      render((await r.json()).records);
      $("board").classList.remove("hidden");
      $("msg").textContent = "";
    } catch {
      $("msg").textContent = "सर्वर से संपर्क नहीं हुआ।";
    }
  }

  $("keyForm").onsubmit = (e) => { e.preventDefault(); load($("keyInput").value); };
  const saved = sessionStorage.getItem("asha_key");
  if (saved) load(saved);
})();
