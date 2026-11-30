// Sign in, sign up and sign out on the ASHA screen. ANM and officer accounts continue to the dashboard.
(function () {
  const App = window.AshaApp;
  const $ = (id) => document.getElementById(id);
  let mode = "login";

  function show(next) {
    mode = next;
    for (const id of ["signupFields", "haveAccount"]) $(id).classList.toggle("hidden", mode !== "signup");
    for (const id of ["newAccount", "demoBox"]) $(id).classList.toggle("hidden", mode !== "login");
    $("loginSubmit").classList.toggle("hidden", mode !== "login");
    $("signupSubmit").classList.toggle("hidden", mode !== "signup");
    showRole();
    $("authMsg").textContent = "";
  }
  function showRole() {
    const role = $("authRole").value || "asha";
    $("areaField").classList.toggle("hidden", role === "officer");
    $("staffField").classList.toggle("hidden", role === "asha");
  }

  // Server errors become sentences in the chosen language
  const reason = (error) => {
    const ui = App.T().ui;
    return { bad_login: ui.badLogin, phone_taken: ui.phoneTaken, bad_input: ui.badInput, bad_staff_code: ui.badStaffCode, too_many_requests: ui.tryLater }[error] || ui.noServer;
  };

  async function enter(path, body) {
    if (!App.setServer($("authServer").value)) return ($("authMsg").textContent = App.T().needHttps);
    $("authMsg").textContent = App.T().ui.loading;
    const r = await App.api(path, body);
    if (!r.ok) return ($("authMsg").textContent = reason(r.data.error));
    $("authMsg").textContent = "";
    App.signIn(r.data);
  }

  const login = () => enter("/api/login", { phone: $("authPhone").value, password: $("authPassword").value });
  const signup = () => enter("/api/signup", {
    phone: $("authPhone").value, password: $("authPassword").value, name: $("authName").value,
    role: $("authRole").value || "asha", area: $("authArea").value, staffCode: $("authStaff").value,
  });

  $("authForm").onsubmit = (e) => { e.preventDefault(); return mode === "login" ? login() : signup(); };
  $("newAccount").onclick = () => show("signup");
  $("haveAccount").onclick = () => show("login");
  $("authRole").onchange = showRole;
  $("guestBtn").onclick = () => App.guest();
  $("signOut").onclick = $("topSignOut").onclick = () => App.signOut();
  for (const [id, phone] of [["demoAsha", "9000000001"], ["demoAnm", "9000000002"], ["demoOfficer", "9000000003"]]) {
    $(id).onclick = () => enter("/api/login", { phone, password: "demo1234" });
  }
  show("login");
})();
