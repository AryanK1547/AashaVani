// Supervisor screen. The ANM approves or returns monthly reports for her area; the block officer records payment.
// Both can download the register as a CSV file.
(function () {
  const $ = (id) => document.getElementById(id);
  const native = window.AshaNative || null;
  const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
  const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private window */ } };
  const server = () => (native ? read("asha_server", "") : "");
  // same language choice as the ASHA screen on this browser
  let lang = window.AshaLang[read("asha_lang", "hi")] ? read("asha_lang", "hi") : "hi";
  let session = read("asha_staff", null), board = null, open = null, message = "";
  const T = () => window.AshaLang[lang];
  const rupee = (n) => "₹" + n.toLocaleString("en-IN");
  const shortDate = (d) => (d ? d.slice(0, 10).split("-").reverse().join("/") : "");
  // messages are kept as names so they can be shown again in the other language
  const tell = (name) => { message = name; $("msg").textContent = name ? T().ui[name] : ""; };

  async function api(path, body) {
    try {
      const r = await fetch(server() + path, {
        method: body ? "POST" : "GET", body: body && JSON.stringify(body),
        headers: { "Content-Type": "application/json", ...(session ? { Authorization: "Bearer " + session.token } : {}) },
      });
      const isCsv = (r.headers.get("content-type") || "").startsWith("text/csv");
      // reading the bytes ourselves keeps the mark that tells Excel the file is UTF-8
      const data = isCsv ? new TextDecoder("utf-8", { ignoreBOM: true }).decode(await r.arrayBuffer()) : await r.json().catch(() => ({}));
      if (r.status === 401 && session) { signOut(); return { ok: false, status: 401, data: {} }; }
      return { ok: r.ok, status: r.status, data };
    } catch {
      return { ok: false, status: 0, data: {} };
    }
  }

  // Text is only ever set as text, never as markup
  function el(tag, text, className) {
    const node = document.createElement(tag);
    if (text != null) node.textContent = text;
    if (className) node.className = className;
    return node;
  }
  function button(label, className, onClick) { const b = el("button", label, className); b.type = "button"; b.onclick = onClick; return b; }
  function rows(id, data, columns, empty) {
    const body = $(id);
    body.textContent = "";
    for (const cells of data.length ? data : [[empty]]) {
      const tr = body.insertRow();
      for (const value of cells) tr.insertCell().textContent = value;
      if (!data.length) tr.cells[0].colSpan = columns;
    }
  }

  const dangerText = (visit) => (visit.fields?.danger || []).map((d) => T().danger[d] || d).join(", ");

  function render() {
    const { user, ashas, reports, danger } = board;
    const inMonth = reports.filter((r) => r.month === board.month);
    const sum = (list) => rupee(list.reduce((a, r) => a + r.total, 0));
    $("who").textContent = `${user.name}, ${user.role === "anm" ? `${T().ui.roleAnm}, ${user.area}` : T().ui.roleOfficer}`;
    $("tAshas").textContent = ashas.length;
    $("tDanger").textContent = danger.length;
    // each role is shown what is waiting for it
    $("tWaiting").textContent = sum(reports.filter((r) => r.status === (user.role === "anm" ? "submitted" : "approved")));
    $("tPaid").textContent = sum(inMonth.filter((r) => r.status === "paid"));
    rows("dangerRows", danger.map(({ visit, person, asha }) => [shortDate(visit.date), person.name || visit.beneficiaryId, `${asha.name} ${asha.phone}`, dangerText(visit),
      visit.fields.bp_systolic ? `${visit.fields.bp_systolic}/${visit.fields.bp_diastolic ?? "?"}` : "-"]), 5, T().ui.noDanger);

    const list = $("reportList");
    list.textContent = "";
    const shown = reports.filter((r) => r.month === board.month || r.status === "submitted" || r.status === "approved");
    $("waitLabel").textContent = T().ui[user.role === "anm" ? "toApprove" : "toPay"];
    $("roleHint").textContent = user.role === "officer" && !reports.some((r) => r.status === "approved") ? T().ui.officerHint : "";
    for (const r of shown) {
      const item = el("li", null, "report"), info = el("div"), actions = el("div", null, "actions-row");
      info.appendChild(el("b", `${T().ui.reportNo} ${r.id}: ${r.asha.name} (${r.asha.area})`));
      info.appendChild(el("small", `${r.month}, ${r.visits} ${T().ui.visitsWord}, ${rupee(r.total)}, ${shortDate(r.submittedAt)}${r.remark ? ". " + r.remark : ""}`));
      info.appendChild(el("span", T().reportStatus[r.status], "st " + r.status));
      // a returned report holds no visits: they went back to the ASHA
      if (r.status !== "returned") actions.appendChild(button(T().ui.details, "ghost", () => showDetail(r.id)));
      if (r.status !== "returned") actions.appendChild(button(T().ui.reportCsv, "ghost", () => download(`report=${r.id}`, `ashavaani-report-${r.id}.csv`)));
      if (user.role === "anm" && r.status === "submitted") {
        actions.appendChild(button(T().ui.approve, "primary", () => act(r.id, "approve")));
        actions.appendChild(button(T().ui.sendBack, "ghost", () => { const why = prompt(T().ui.remarkAsk); if (why) act(r.id, "return", why); }));
      }
      if (user.role === "officer" && r.status === "approved") actions.appendChild(button(T().ui.markReportPaid, "primary", () => act(r.id, "pay")));
      item.appendChild(info); item.appendChild(actions); list.appendChild(item);
    }
    if (!shown.length) list.appendChild(el("li", T().ui.noReportsYet));
    renderDetail();
  }

  function renderDetail() {
    $("detail").classList.toggle("hidden", !open);
    if (!open) return;
    $("detailTitle").textContent = `${T().ui.reportNo} ${open.report.id}: ${open.report.asha.name}`;
    rows("detailRows", open.rows.map(({ visit, person }) => [shortDate(visit.date), person.name || visit.beneficiaryId, T().types[visit.visit_type], dangerText(visit) || "-",
      visit.amount, visit.consentDate ? "✔ " + shortDate(visit.consentDate) : T().ui.notRecorded]), 6, T().ui.noPending);
  }

  async function showDetail(id) {
    const r = await api(`/api/reports/${id}`);
    if (!r.ok) return tell("actionFailed");
    open = r.data; renderDetail(); $("detail").scrollIntoView({ behavior: "smooth" });
  }
  async function act(id, action, remark) {
    const r = await api(`/api/reports/${id}/action`, { action, remark });
    await load();
    if (!r.ok) tell("actionFailed");
  }
  async function download(query, name) {
    const r = await api(`/api/export.csv?${query}`);
    if (!r.ok) return tell("actionFailed");
    if (native) return native.share(name, r.data).catch(() => tell("actionFailed"));
    const link = el("a");
    link.href = URL.createObjectURL(new Blob([r.data], { type: "text/csv" }));
    link.download = name; document.body.appendChild(link); link.click(); link.remove();
  }

  async function load() {
    if (!session) return showLogin();
    tell("loading");
    const r = await api(`/api/overview?month=${$("month").value}`);
    if (r.status === 403 || r.status === 401) return signOut();
    // the buttons stay on screen, so she can try again or sign out
    if (!r.ok) { $("board").classList.remove("hidden"); return tell("noServer"); }
    board = r.data; $("month").value = board.month; open = null;
    $("loginForm").classList.add("hidden"); $("board").classList.remove("hidden");
    tell(""); render();
  }
  function showLogin() { $("board").classList.add("hidden"); $("loginForm").classList.remove("hidden"); $("who").textContent = ""; }
  // the first screen has the sign-in form, the demo buttons and the app's server address
  function signOut() { session = null; board = null; write("asha_staff", null); location.replace("index.html"); }

  function showLang(code) {
    lang = code; write("asha_lang", code);
    for (const c of Object.keys(window.AshaLang)) $("lang-" + c).setAttribute("aria-pressed", String(c === code));
    document.querySelectorAll("[data-t]").forEach((node) => (node.textContent = T().ui[node.getAttribute("data-t")]));
    document.documentElement.lang = code;
    tell(message);
    if (board) render();
  }

  $("loginForm").onsubmit = async (e) => {
    e.preventDefault(); tell("loading");
    const r = await api("/api/login", { phone: $("phone").value, password: $("password").value });
    if (!r.ok) return tell(r.status === 401 ? "badLogin" : "noServer");
    if (r.data.user.role === "asha") return tell("ashaUseApp");
    session = r.data; write("asha_staff", session); $("password").value = ""; load();
  };
  $("logout").onclick = async () => { await api("/api/logout", {}); signOut(); };
  $("refresh").onclick = load;
  $("month").onchange = load;
  $("exportAll").onclick = () => download(`month=${$("month").value}`, `ashavaani-${$("month").value}.csv`);
  for (const c of Object.keys(window.AshaLang)) $("lang-" + c).onclick = () => showLang(c);
  $("month").value = new Date().toISOString().slice(0, 7);
  showLang(lang);
  load();
})();
