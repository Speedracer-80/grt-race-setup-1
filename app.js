const $ = (id) => document.getElementById(id);
const corners = ["LF", "RF", "LR", "RR"];
const rawConfig = window.MORRIS_CONFIG || {};
const config = {
  SUPABASE_URL: String(rawConfig.SUPABASE_URL || "").trim().replace(/\/+$/, ""),
  // Accept either name so a current Supabase publishable key can be used without
  // forcing older Morris Racing installations to rename their existing setting.
  SUPABASE_ANON_KEY: String(rawConfig.SUPABASE_ANON_KEY || rawConfig.SUPABASE_PUBLISHABLE_KEY || "").trim()
};

function getConfigIssue() {
  if (!window.MORRIS_CONFIG) return "config.js did not load.";
  if (!config.SUPABASE_URL || /PASTE_|YOUR[-_ ]?PROJECT|YOUR[-_ ]?SUPABASE/i.test(config.SUPABASE_URL)) {
    return "The Supabase Project URL is still missing.";
  }
  try {
    const url = new URL(config.SUPABASE_URL);
    if (url.protocol !== "https:" || !url.hostname) return "The Supabase Project URL must be a complete https:// address.";
  } catch {
    return "The Supabase Project URL is not a valid URL.";
  }
  if (!config.SUPABASE_ANON_KEY || /PASTE_|YOUR[-_ ]?(ANON|SUPABASE|PUBLISHABLE)/i.test(config.SUPABASE_ANON_KEY)) {
    return "The Supabase publishable key is still missing.";
  }
  if (config.SUPABASE_ANON_KEY.length <= 20) return "The Supabase publishable key is incomplete.";
  return "";
}

const configIssue = getConfigIssue();
const configured = !configIssue;
const SESSION_KEY = "morris-racing-auth-session";

function createCloudClient(baseUrl, anonKey) {
  const base = baseUrl.replace(/\/$/, "");
  let recovery = false;

  function saveSession(session) {
    if (!session) return localStorage.removeItem(SESSION_KEY);
    if (!session.expires_at && session.expires_in) session.expires_at = Math.floor(Date.now() / 1000) + Number(session.expires_in);
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  }

  function readSession() {
    try { return JSON.parse(localStorage.getItem(SESSION_KEY) || "null"); }
    catch { localStorage.removeItem(SESSION_KEY); return null; }
  }

  async function request(path, { method = "GET", body, token, headers = {} } = {}) {
    const response = await fetch(`${base}${path}`, {
      method,
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${token || anonKey}`,
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...headers
      },
      body: body !== undefined ? JSON.stringify(body) : undefined
    });
    const text = await response.text();
    let payload = null;
    if (text) { try { payload = JSON.parse(text); } catch { payload = text; } }
    if (!response.ok) {
      const error = new Error(payload?.msg || payload?.message || payload?.error_description || payload?.error || `Request failed (${response.status})`);
      error.status = response.status;
      throw error;
    }
    return payload;
  }

  function authResult(payload) {
    const session = payload?.access_token ? {
      access_token: payload.access_token,
      refresh_token: payload.refresh_token,
      expires_in: payload.expires_in,
      expires_at: payload.expires_at,
      token_type: payload.token_type,
      user: payload.user || null
    } : null;
    if (session) saveSession(session);
    return { data: { session, user: payload?.user || session?.user || null }, error: null };
  }

  async function refreshSession(session) {
    if (!session?.refresh_token) throw new Error("Your login expired. Please log in again.");
    const payload = await request("/auth/v1/token?grant_type=refresh_token", { method: "POST", body: { refresh_token: session.refresh_token } });
    return authResult(payload).data.session;
  }

  async function getValidSession() {
    let session = readSession();
    if (!session) return null;
    if (!session.expires_at || Number(session.expires_at) <= Math.floor(Date.now() / 1000) + 60) session = await refreshSession(session);
    if (!session.user) {
      session.user = await request("/auth/v1/user", { token: session.access_token });
      saveSession(session);
    }
    return session;
  }

  async function consumeRedirect() {
    const fragment = new URLSearchParams(location.hash.replace(/^#/, ""));
    if (!fragment.get("access_token")) return;
    recovery = fragment.get("type") === "recovery";
    const session = {
      access_token: fragment.get("access_token"),
      refresh_token: fragment.get("refresh_token"),
      expires_in: Number(fragment.get("expires_in") || 3600),
      token_type: fragment.get("token_type") || "bearer",
      user: null
    };
    saveSession(session);
    history.replaceState({}, document.title, `${location.pathname}${location.search}`);
  }

  async function rest(path, options = {}, retry = true) {
    const session = await getValidSession();
    if (!session) throw new Error("Please log in again.");
    try { return await request(`/rest/v1/${path}`, { ...options, token: session.access_token }); }
    catch (error) {
      if (retry && error.status === 401) {
        await refreshSession(session);
        return rest(path, options, false);
      }
      throw error;
    }
  }

  return {
    auth: {
      get recovery() { return recovery; },
      async getSession() {
        try { await consumeRedirect(); return { data: { session: await getValidSession() }, error: null }; }
        catch (error) { saveSession(null); return { data: { session: null }, error }; }
      },
      async signInWithPassword(credentials) {
        try { return authResult(await request("/auth/v1/token?grant_type=password", { method: "POST", body: credentials })); }
        catch (error) { return { data: null, error }; }
      },
      async signUp({ email, password, options = {} }) {
        try {
          const redirect = options.emailRedirectTo ? `?redirect_to=${encodeURIComponent(options.emailRedirectTo)}` : "";
          return authResult(await request(`/auth/v1/signup${redirect}`, { method: "POST", body: { email, password } }));
        } catch (error) { return { data: null, error }; }
      },
      async resetPasswordForEmail(email, options = {}) {
        try {
          const redirect = options.redirectTo ? `?redirect_to=${encodeURIComponent(options.redirectTo)}` : "";
          await request(`/auth/v1/recover${redirect}`, { method: "POST", body: { email } });
          return { data: {}, error: null };
        } catch (error) { return { data: null, error }; }
      },
      async updateUser(changes) {
        try {
          const session = await getValidSession();
          const user = await request("/auth/v1/user", { method: "PUT", token: session.access_token, body: changes });
          session.user = user; saveSession(session);
          return { data: { user }, error: null };
        } catch (error) { return { data: null, error }; }
      },
      async signOut() {
        try {
          const session = readSession();
          if (session?.access_token) await request("/auth/v1/logout", { method: "POST", token: session.access_token });
        } catch { /* The local session is cleared even if the network sign-out fails. */ }
        saveSession(null);
        return { error: null };
      }
    },
    async listSetups() { return rest("setups?select=*,driver:drivers(id,name,nickname,active),car:cars(id,name,car_number,chassis,class_name,active)&order=updated_at.desc"); },
    async insertSetups(records) { return rest("setups?select=*,driver:drivers(id,name,nickname,active),car:cars(id,name,car_number,chassis,class_name,active)", { method: "POST", body: records, headers: { Prefer: "return=representation" } }); },
    async updateSetup(id, record) { return rest(`setups?id=eq.${encodeURIComponent(id)}&select=*,driver:drivers(id,name,nickname,active),car:cars(id,name,car_number,chassis,class_name,active)`, { method: "PATCH", body: record, headers: { Prefer: "return=representation" } }); },
    async deleteSetup(id) { return rest(`setups?id=eq.${encodeURIComponent(id)}`, { method: "DELETE" }); },
    async listDrivers() { return rest("drivers?select=*&order=active.desc,name.asc"); },
    async insertDriver(record) { return rest("drivers", { method: "POST", body: record, headers: { Prefer: "return=representation" } }); },
    async updateDriver(id, record) { return rest(`drivers?id=eq.${encodeURIComponent(id)}`, { method: "PATCH", body: record, headers: { Prefer: "return=representation" } }); },
    async listCars() { return rest("cars?select=*&order=active.desc,name.asc"); },
    async insertCar(record) { return rest("cars", { method: "POST", body: record, headers: { Prefer: "return=representation" } }); },
    async updateCar(id, record) { return rest(`cars?id=eq.${encodeURIComponent(id)}`, { method: "PATCH", body: record, headers: { Prefer: "return=representation" } }); },
    async deleteAllSetups(userId) { return rest(`setups?user_id=eq.${encodeURIComponent(userId)}`, { method: "DELETE" }); },
    async deleteAllDrivers(userId) { return rest(`drivers?user_id=eq.${encodeURIComponent(userId)}`, { method: "DELETE" }); },
    async deleteAllCars(userId) { return rest(`cars?user_id=eq.${encodeURIComponent(userId)}`, { method: "DELETE" }); }
  };
}

const db = configured ? createCloudClient(config.SUPABASE_URL, config.SUPABASE_ANON_KEY) : null;

const state = {
  session: null,
  setups: [],
  drivers: [],
  cars: [],
  currentId: null,
  currentData: null,
  activeDriverId: null,
  activeCarId: null,
  quickContextKey: "",
  switchingCar: false,
  draftTimer: null,
  autosaveTimer: null,
  toastTimer: null
};

function escapeHtml(value = "") {
  return String(value).replace(/[&<>'"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[char]));
}

function toast(message, type = "") {
  const el = $("toast");
  el.textContent = message;
  el.className = `toast show ${type}`;
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => { el.className = "toast"; }, 3200);
}

function setBusy(button, busy, busyText = "Working…") {
  if (!button) return;
  if (busy) {
    button.dataset.originalText = button.textContent;
    button.textContent = busyText;
    button.disabled = true;
  } else {
    button.textContent = button.dataset.originalText || button.textContent;
    button.disabled = false;
  }
}

function setSync(text, working = false) {
  const el = $("syncStatus");
  el.textContent = text;
  el.style.color = working ? "#ffd51f" : "#f97316";
}

function buildCornerFields() {
  $("tiresQuick").innerHTML = corners.map(c => `
    <div class="corner-box"><strong>${c}</strong><div class="corner-fields">
      <label>Compound<input id="${c.toLowerCase()}Compound" placeholder="Example: LM20"></label>
      <label>Cold PSI<input id="${c.toLowerCase()}Pressure" type="number" inputmode="decimal" step="0.1"></label>
    </div></div>`).join("");

  $("weightsGrid").innerHTML = corners.map(c => `
    <div class="corner-box"><strong>${c}</strong><div class="corner-fields one">
      <label>Weight<input id="${c.toLowerCase()}Weight" type="number" inputmode="decimal" step="0.1"></label>
    </div></div>`).join("");

  $("rolloutGrid").innerHTML = corners.map(c => `
    <div class="corner-box"><strong>${c}</strong><div class="corner-fields one">
      <label>Rollout<input id="${c.toLowerCase()}Rollout" type="number" inputmode="decimal" step="0.01"></label>
    </div></div>`).join("");

  $("rideHeightGrid").innerHTML = corners.map(c => `
    <div class="corner-box"><strong>${c}</strong><div class="corner-fields one">
      <label>Height<input id="${c.toLowerCase()}RideHeight" type="number" inputmode="decimal" step="0.01"></label>
    </div></div>`).join("");
}

const value = (id) => $(id)?.value?.trim?.() ?? "";
const setValue = (id, val) => { if ($(id)) $(id).value = val ?? ""; };

function collectData() {
  const existing = state.currentData && typeof state.currentData === "object" ? JSON.parse(JSON.stringify(state.currentData)) : {};
  const data = {
    ...existing,
    gear: value("gear"),
    adjustmentsMade: value("adjustmentsMade"),
    quickNotes: value("quickNotes"),
    detailNotes: value("detailNotes"),
    alignment: {
      ...(existing.alignment || {}),
      lfCaster: value("lfCaster"), rfCaster: value("rfCaster"),
      lfCamber: value("lfCamber"), rfCamber: value("rfCamber"),
      frontToe: value("frontToe"), rearLead: value("rearLead")
    },
    geometry: { ...(existing.geometry || {}), leftBar: value("leftBar"), rightBar: value("rightBar"), jBar: value("jBar"), pullBar: value("pullBar") },
    tires: { ...(existing.tires || {}) },
    springs: { ...(existing.springs || {}) },
    shocks: { ...(existing.shocks || {}) },
    weights: { ...(existing.weights || {}) },
    rollout: { ...(existing.rollout || {}) },
    rideHeights: { ...(existing.rideHeights || {}) }
  };
  corners.forEach(c => {
    const k = c.toLowerCase();
    data.tires[k] = { compound: value(`${k}Compound`), pressure: value(`${k}Pressure`) };
    data.weights[k] = value(`${k}Weight`);
    data.rollout[k] = value(`${k}Rollout`);
    data.rideHeights[k] = value(`${k}RideHeight`);
  });
  const quick = window.MorrisQuickSections;
  if (quick && typeof quick.capture === "function") {
    data[quick.payloadKey || "_morris_quick_sections_v1"] = quick.capture(state.quickContextKey || undefined);
  }
  return data;
}

function collectRecord() {
  const name = value("setupName");
  if (!name) throw new Error("Give this setup a name first.");
  const driverId = value("driverSelect");
  const carId = value("carSelect");
  if (!driverId) throw new Error("Choose a driver profile first.");
  if (!carId) throw new Error("Choose a car profile first.");
  const driver = state.drivers.find(item => item.id === driverId);
  const car = state.cars.find(item => item.id === carId);
  const data = collectData();
  data.profile = {
    driverName: driver?.name || "",
    driverNickname: driver?.nickname || "",
    carName: car?.name || "",
    carNumber: car?.car_number || "",
    chassis: car?.chassis || "",
    className: car?.class_name || ""
  };
  state.activeDriverId = driverId;
  state.activeCarId = carId;
  saveProfilePreference();
  return {
    user_id: state.session.user.id,
    driver_id: driverId,
    car_id: carId,
    name,
    track: value("track"),
    setup_date: value("setupDate") || null,
    session: value("session"),
    track_condition: value("trackCondition"),
    data,
    updated_at: new Date().toISOString()
  };
}

function profilePreferenceKey() {
  return state.session?.user?.id ? `morris-racing-active-profiles:${state.session.user.id}` : "";
}

function saveProfilePreference() {
  const key = profilePreferenceKey();
  if (!key) return;
  localStorage.setItem(key, JSON.stringify({ driverId: state.activeDriverId, carId: state.activeCarId }));
}

function readProfilePreference() {
  const key = profilePreferenceKey();
  if (!key) return {};
  try { return JSON.parse(localStorage.getItem(key) || "{}"); }
  catch { return {}; }
}

const RACE_NIGHT_DRAFTS_KEY = "my-race-tracker-race-night-drafts-v1";

function quickContextFor({ carId = value("carSelect"), driverId = value("driverSelect"), date = value("setupDate") } = {}) {
  const userId = state.session?.user?.id || "signed-out";
  return ["race-night", userId, driverId || "no-driver", carId || "no-car", date || "no-date"].join(":");
}

function readRaceNightDrafts() {
  if (!state.session?.user?.id) return {};
  try {
    const all = JSON.parse(localStorage.getItem(RACE_NIGHT_DRAFTS_KEY) || "{}");
    return all[state.session.user.id] || {};
  } catch { return {}; }
}

function writeRaceNightDrafts(drafts) {
  if (!state.session?.user?.id) return;
  try {
    const all = JSON.parse(localStorage.getItem(RACE_NIGHT_DRAFTS_KEY) || "{}");
    all[state.session.user.id] = drafts;
    localStorage.setItem(RACE_NIGHT_DRAFTS_KEY, JSON.stringify(all));
  } catch { /* Cloud saving still works if browser storage is unavailable. */ }
}

function saveRaceNightDraft(context = state.quickContextKey || quickContextFor(), carId = value("carSelect")) {
  if (!state.session?.user?.id || !carId) return null;
  const quick = window.MorrisQuickSections;
  if (quick && typeof quick.save === "function") quick.save(context);
  const drafts = readRaceNightDrafts();
  drafts[context] = {
    currentId: state.currentId,
    currentData: state.currentData,
    setupName: value("setupName"),
    driverId: value("driverSelect") || state.activeDriverId || "",
    carId,
    track: value("track"),
    setupDate: value("setupDate"),
    session: value("session"),
    trackCondition: value("trackCondition"),
    gear: value("gear"),
    savedAt: new Date().toISOString()
  };
  writeRaceNightDrafts(drafts);
  return drafts[context];
}

function queueRaceNightDraft() {
  if (state.switchingCar || !state.session) return;
  const context = state.quickContextKey || quickContextFor();
  clearTimeout(state.draftTimer);
  state.draftTimer = setTimeout(() => saveRaceNightDraft(context), 450);
}

function syncQuickContext({ saveCurrent = true, clearIfMissing = true } = {}) {
  const next = quickContextFor();
  const quick = window.MorrisQuickSections;
  if (quick && typeof quick.setContext === "function") {
    quick.setContext(next, { saveCurrent, clearIfMissing });
  } else if (quick && typeof quick.restore === "function") {
    quick.restore(next);
  }
  state.quickContextKey = next;
  return next;
}

function renderRaceNightCarButtons() {
  const box = $("raceNightCarButtons");
  const status = $("raceNightCarStatus");
  if (!box || !status) return;
  const current = value("carSelect") || state.activeCarId || "";
  const choices = state.cars.filter(car => car.active || car.id === current);
  box.innerHTML = choices.map(car => `<button class="race-night-car-btn ${car.id === current ? "active" : ""}" type="button" data-race-night-car="${escapeHtml(car.id)}" aria-pressed="${car.id === current}">${escapeHtml(carLabel(car))}</button>`).join("") || '<span class="muted">Add car profiles to use quick switching.</span>';
  box.querySelectorAll("button").forEach(button => { button.disabled = state.switchingCar; });
  const selected = state.cars.find(car => car.id === current);
  status.textContent = selected ? `${carLabel(selected)} ready` : "Choose a car";
}

function restoreDraftFields(draft, targetCarId) {
  state.currentId = draft?.currentId || null;
  state.currentData = draft?.currentData ? JSON.parse(JSON.stringify(draft.currentData)) : null;
  setValue("setupId", state.currentId || "");
  setValue("setupName", draft?.setupName || "");
  setValue("driverSelect", draft?.driverId || state.activeDriverId || "");
  setValue("carSelect", targetCarId);
  setValue("track", draft?.track || "");
  setValue("setupDate", draft?.setupDate || new Date().toISOString().slice(0, 10));
  setValue("session", draft?.session || "Practice");
  setValue("trackCondition", draft?.trackCondition || "");
  setValue("gear", draft?.gear || "");
  $("duplicateBtn").classList.toggle("hidden", !state.currentId);
  calculateMetrics();
  setSync(state.currentId ? "Saved setup restored" : "Race-night draft restored", !state.currentId);
}

function matchingRaceNightSetup(carId) {
  const driverId = value("driverSelect") || state.activeDriverId;
  const date = value("setupDate");
  return state.setups
    .filter(setup => setup.car_id === carId && (!driverId || setup.driver_id === driverId) && (!date || setup.setup_date === date))
    .sort((a, b) => new Date(b.updated_at || 0) - new Date(a.updated_at || 0))[0] || null;
}

async function switchRaceNightCar(targetCarId) {
  const previousCarId = state.activeCarId || value("carSelect");
  if (!targetCarId || targetCarId === previousCarId || state.switchingCar) {
    setValue("carSelect", targetCarId || previousCarId || "");
    renderRaceNightCarButtons();
    return;
  }

  state.switchingCar = true;
  renderRaceNightCarButtons();
  clearTimeout(state.autosaveTimer);
  clearTimeout(state.draftTimer);
  const previousContext = state.quickContextKey || quickContextFor({ carId: previousCarId });
  setValue("carSelect", previousCarId);
  saveRaceNightDraft(previousContext, previousCarId);
  if (state.currentId) await saveSetup({ quiet: true });
  saveRaceNightDraft(previousContext, previousCarId);

  const shared = {
    driverId: value("driverSelect") || state.activeDriverId || "",
    track: value("track"),
    setupDate: value("setupDate") || new Date().toISOString().slice(0, 10),
    trackCondition: value("trackCondition"),
    session: value("session") || "Practice"
  };
  state.activeCarId = targetCarId;
  setValue("carSelect", targetCarId);
  saveProfilePreference();
  const targetContext = quickContextFor({ carId: targetCarId, driverId: shared.driverId, date: shared.setupDate });
  state.quickContextKey = targetContext;
  const drafts = readRaceNightDrafts();
  const draft = drafts[targetContext];
  const savedMatch = draft?.currentId ? state.setups.find(item => item.id === draft.currentId) : matchingRaceNightSetup(targetCarId);

  if (savedMatch) {
    loadRecord(savedMatch);
    // A device draft can be newer than the last successful cloud save (for
    // example at a track with weak service). Prefer that local Quick Setup.
    if (draft) syncQuickContext({ saveCurrent: false, clearIfMissing: true });
  } else if (draft) {
    restoreDraftFields(draft, targetCarId);
    syncQuickContext({ saveCurrent: false, clearIfMissing: true });
  } else {
    restoreDraftFields({ ...shared, carId: targetCarId }, targetCarId);
    syncQuickContext({ saveCurrent: false, clearIfMissing: true });
  }

  state.switchingCar = false;
  renderRaceNightCarButtons();
  toast(`Switched to ${carLabel(state.cars.find(car => car.id === targetCarId))}. The other car's changes are saved.`, "success");
}

function clearForm() {
  if (state.session && value("carSelect")) saveRaceNightDraft();
  state.currentId = null;
  state.currentData = null;
  $("setupForm").reset();
  setValue("setupId", "");
  setValue("setupDate", new Date().toISOString().slice(0, 10));
  renderProfileSelectors();
  setValue("driverSelect", state.activeDriverId || "");
  setValue("carSelect", state.activeCarId || "");
  syncQuickContext({ saveCurrent: false, clearIfMissing: false });
  renderRaceNightCarButtons();
  $("duplicateBtn").classList.add("hidden");
  calculateMetrics();
  setSync("New setup — not saved", true);
}

function loadRecord(record) {
  if (!record) return;
  const d = record.data || {};
  state.currentId = record.id;
  state.currentData = JSON.parse(JSON.stringify(d));
  setValue("setupId", record.id);
  setValue("setupName", record.name);
  setValue("driverSelect", record.driver_id || "");
  setValue("carSelect", record.car_id || "");
  state.activeDriverId = record.driver_id || state.activeDriverId;
  state.activeCarId = record.car_id || state.activeCarId;
  saveProfilePreference();
  setValue("track", record.track);
  setValue("setupDate", record.setup_date);
  setValue("session", record.session || "Practice");
  setValue("trackCondition", record.track_condition);
  setValue("gear", d.gear);
  setValue("adjustmentsMade", d.adjustmentsMade || d.adjustments || "");
  setValue("quickNotes", d.quickNotes);
  setValue("detailNotes", d.detailNotes);
  const alignment = d.alignment || {};
  Object.entries(alignment).forEach(([k, v]) => setValue(k, v));
  const geometry = d.geometry || {};
  Object.entries(geometry).forEach(([k, v]) => setValue(k, v));
  corners.forEach(c => {
    const k = c.toLowerCase();
    setValue(`${k}Compound`, d.tires?.[k]?.compound);
    setValue(`${k}Pressure`, d.tires?.[k]?.pressure);
    setValue(`${k}Spring`, d.springs?.[k]);
    setValue(`${k}Shock`, d.shocks?.[k]);
    setValue(`${k}Weight`, d.weights?.[k]);
    setValue(`${k}Rollout`, d.rollout?.[k]);
    setValue(`${k}RideHeight`, d.rideHeights?.[k]);
  });
  const quick = window.MorrisQuickSections;
  syncQuickContext({ saveCurrent: false, clearIfMissing: true });
  const quickPayload = d[quick?.payloadKey || "_morris_quick_sections_v1"];
  if (quickPayload && quick && typeof quick.apply === "function") quick.apply(quickPayload, { force: true });
  $("duplicateBtn").classList.remove("hidden");
  calculateMetrics();
  setSync("Saved to cloud");
  renderRaceNightCarButtons();
}

function num(id) {
  const n = Number(value(id));
  return Number.isFinite(n) ? n : 0;
}

function pct(part, total) { return total > 0 ? `${((part / total) * 100).toFixed(1)}%` : "—"; }
function fixedOrDash(n, digits = 2) { return Number.isFinite(n) ? n.toFixed(digits) : "—"; }

function calculateMetrics() {
  const lf = num("lfWeight"), rf = num("rfWeight"), lr = num("lrWeight"), rr = num("rrWeight");
  const total = lf + rf + lr + rr;
  $("totalWeight").textContent = total ? total.toFixed(1) : "—";
  $("crossPct").textContent = pct(rf + lr, total);
  $("leftPct").textContent = pct(lf + lr, total);
  $("rearPct").textContent = pct(lr + rr, total);
  const lfR = Number(value("lfRollout")), rfR = Number(value("rfRollout"));
  const lrR = Number(value("lrRollout")), rrR = Number(value("rrRollout"));
  $("frontStagger").textContent = value("lfRollout") && value("rfRollout") ? fixedOrDash(rfR - lfR) : "—";
  $("rearStagger").textContent = value("lrRollout") && value("rrRollout") ? fixedOrDash(rrR - lrR) : "—";
}

function switchPage(page) {
  document.querySelectorAll(".page").forEach(el => el.classList.toggle("active", el.id === `${page}Page`));
  document.querySelectorAll(".nav-btn").forEach(el => el.classList.toggle("active", el.dataset.page === page));
  if (page === "saved") renderSetups();
  if (page === "profiles") renderProfiles();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function driverLabel(driver) {
  if (!driver) return "Unassigned driver";
  return driver.nickname ? `${driver.name} (${driver.nickname})` : driver.name;
}

function carLabel(car) {
  if (!car) return "Unassigned car";
  return [car.car_number ? `#${car.car_number}` : "", car.name].filter(Boolean).join(" — ");
}

function setupDriver(setup) {
  return setup.driver || state.drivers.find(item => item.id === setup.driver_id) || (setup.data?.profile?.driverName ? { name: setup.data.profile.driverName, nickname: setup.data.profile.driverNickname } : null);
}

function setupCar(setup) {
  return setup.car || state.cars.find(item => item.id === setup.car_id) || (setup.data?.profile?.carName ? { name: setup.data.profile.carName, car_number: setup.data.profile.carNumber } : null);
}

function renderProfileSelectors() {
  const currentDriver = value("driverSelect") || state.activeDriverId || "";
  const currentCar = value("carSelect") || state.activeCarId || "";
  const driverOptions = state.drivers.filter(d => d.active || d.id === currentDriver).map(d => `<option value="${d.id}">${escapeHtml(driverLabel(d))}${d.active ? "" : " (archived)"}</option>`).join("");
  const carOptions = state.cars.filter(c => c.active || c.id === currentCar).map(c => `<option value="${c.id}">${escapeHtml(carLabel(c))}${c.active ? "" : " (archived)"}</option>`).join("");
  $("driverSelect").innerHTML = `<option value="">Choose driver…</option>${driverOptions}`;
  $("carSelect").innerHTML = `<option value="">Choose car…</option>${carOptions}`;
  $("driverFilter").innerHTML = `<option value="">All drivers</option>${state.drivers.map(d => `<option value="${d.id}">${escapeHtml(driverLabel(d))}</option>`).join("")}`;
  $("carFilter").innerHTML = `<option value="">All cars</option>${state.cars.map(c => `<option value="${c.id}">${escapeHtml(carLabel(c))}</option>`).join("")}`;
  setValue("driverSelect", currentDriver);
  setValue("carSelect", currentCar);
  renderRaceNightCarButtons();
}

function renderSetups() {
  const q = value("searchInput").toLowerCase();
  const driverFilter = value("driverFilter");
  const carFilter = value("carFilter");
  const matches = state.setups.filter(s => {
    const driver = setupDriver(s);
    const car = setupCar(s);
    const searchable = [s.name, s.track, s.session, s.track_condition, s.data?.gear, driverLabel(driver), carLabel(car)].join(" ").toLowerCase();
    return searchable.includes(q) && (!driverFilter || s.driver_id === driverFilter) && (!carFilter || s.car_id === carFilter);
  });
  $("emptyState").classList.toggle("hidden", matches.length !== 0);
  const groups = new Map();
  matches.forEach(setup => {
    const track = setup.track?.trim() || "No track listed";
    if (!groups.has(track)) groups.set(track, []);
    groups.get(track).push(setup);
  });
  const sortedGroups = [...groups.entries()].sort(([a], [b]) => {
    if (a === "No track listed") return 1;
    if (b === "No track listed") return -1;
    return a.localeCompare(b, undefined, { sensitivity: "base" });
  });
  const renderCard = s => {
    const date = s.setup_date ? new Date(`${s.setup_date}T12:00:00`).toLocaleDateString() : "No date";
    return `<article class="setup-card">
      <div class="setup-card-head"><h3>${escapeHtml(s.name)}</h3><p>${escapeHtml(date)}</p>
      <p class="profile-line"><strong>${escapeHtml(driverLabel(setupDriver(s)))}</strong> · ${escapeHtml(carLabel(setupCar(s)))}</p>
      <div class="setup-card-tags"><span class="tag">${escapeHtml(s.session || "Setup")}</span>${s.track_condition ? `<span class="tag">${escapeHtml(s.track_condition)}</span>` : ""}${s.data?.gear ? `<span class="tag">Gear ${escapeHtml(s.data.gear)}</span>` : ""}</div></div>
      <div class="setup-card-actions"><button type="button" data-open="${s.id}">Open</button><button type="button" data-copy="${s.id}">Copy</button><button type="button" data-delete="${s.id}" aria-label="Delete ${escapeHtml(s.name)}">×</button></div>
    </article>`;
  };
  $("setupList").innerHTML = sortedGroups.map(([track, setups]) => `<section class="track-group"><div class="track-group-heading"><div><p class="eyebrow">TRACK</p><h3>${escapeHtml(track)}</h3></div><span>${setups.length} setup${setups.length === 1 ? "" : "s"}</span></div><div class="track-group-grid">${setups.map(renderCard).join("")}</div></section>`).join("");
}

async function loadAccountData() {
  if (!state.session) return;
  setSync("Loading drivers, cars, and setups…", true);
  try {
    const [drivers, cars, setups] = await Promise.all([db.listDrivers(), db.listCars(), db.listSetups()]);
    state.drivers = drivers || [];
    state.cars = cars || [];
    state.setups = setups || [];
    const preference = readProfilePreference();
    state.activeDriverId = state.drivers.some(d => d.id === preference.driverId && d.active) ? preference.driverId : state.drivers.find(d => d.active)?.id || null;
    state.activeCarId = state.cars.some(c => c.id === preference.carId && c.active) ? preference.carId : state.cars.find(c => c.active)?.id || null;
    renderProfileSelectors();
    setValue("driverSelect", state.activeDriverId || "");
    setValue("carSelect", state.activeCarId || "");
    syncQuickContext({ saveCurrent: false, clearIfMissing: false });
    renderRaceNightCarButtons();
    renderProfiles();
    renderSetups();
    setSync("Cloud synced");
    if (!state.drivers.some(d => d.active) || !state.cars.some(c => c.active)) {
      toast("Add at least one driver and one car profile before saving a setup.", "error");
      switchPage("profiles");
    }
  } catch (error) {
    setSync("Cloud error", true);
    toast(error.message, "error");
  }
}

async function loadSetups() {
  if (!state.session) return;
  try {
    state.setups = await db.listSetups() || [];
    renderSetups();
    setSync("Cloud synced");
  } catch (error) {
    setSync("Cloud error", true);
    toast(error.message, "error");
  }
}

function renderProfiles() {
  const renderDriver = d => `<article class="profile-card ${d.active ? "" : "archived"}"><div><h4>${escapeHtml(driverLabel(d))}</h4>${d.notes ? `<p>${escapeHtml(d.notes)}</p>` : ""}<span>${d.active ? "Active" : "Archived"}</span></div><div class="profile-actions"><button type="button" data-edit-driver="${d.id}">Edit</button><button type="button" data-toggle-driver="${d.id}">${d.active ? "Archive" : "Restore"}</button></div></article>`;
  const renderCar = c => `<article class="profile-card ${c.active ? "" : "archived"}"><div><h4>${escapeHtml(carLabel(c))}</h4><p>${escapeHtml([c.chassis, c.class_name].filter(Boolean).join(" · ") || c.notes || "No details")}</p><span>${c.active ? "Active" : "Archived"}</span></div><div class="profile-actions"><button type="button" data-edit-car="${c.id}">Edit</button><button type="button" data-toggle-car="${c.id}">${c.active ? "Archive" : "Restore"}</button></div></article>`;
  $("driverList").innerHTML = state.drivers.map(renderDriver).join("") || '<p class="muted">No driver profiles yet.</p>';
  $("carList").innerHTML = state.cars.map(renderCar).join("") || '<p class="muted">No car profiles yet.</p>';
}

async function saveDriver(event) {
  event.preventDefault();
  const id = value("driverId");
  const record = { user_id: state.session.user.id, name: value("driverName"), nickname: value("driverNickname"), notes: value("driverNotes"), active: true, updated_at: new Date().toISOString() };
  if (!record.name) return toast("Enter the driver's name.", "error");
  try {
    const data = id ? await db.updateDriver(id, record) : await db.insertDriver(record);
    const saved = Array.isArray(data) ? data[0] : data;
    const index = state.drivers.findIndex(d => d.id === saved.id);
    if (index >= 0) state.drivers[index] = saved; else state.drivers.push(saved);
    state.drivers.sort((a, b) => Number(b.active) - Number(a.active) || a.name.localeCompare(b.name));
    state.activeDriverId = saved.id;
    $("driverForm").reset(); setValue("driverId", ""); $("driverSubmitBtn").textContent = "Add driver";
    renderProfileSelectors(); setValue("driverSelect", saved.id); renderProfiles(); saveProfilePreference();
    toast(id ? "Driver updated." : "Driver added to this account.", "success");
  } catch (error) { toast(error.message, "error"); }
}

async function saveCar(event) {
  event.preventDefault();
  const id = value("carId");
  const record = { user_id: state.session.user.id, name: value("carName"), car_number: value("carNumber"), chassis: value("carChassis"), class_name: value("carClass"), notes: value("carNotes"), active: true, updated_at: new Date().toISOString() };
  if (!record.name) return toast("Enter a car name.", "error");
  try {
    const data = id ? await db.updateCar(id, record) : await db.insertCar(record);
    const saved = Array.isArray(data) ? data[0] : data;
    const index = state.cars.findIndex(c => c.id === saved.id);
    if (index >= 0) state.cars[index] = saved; else state.cars.push(saved);
    state.cars.sort((a, b) => Number(b.active) - Number(a.active) || a.name.localeCompare(b.name));
    state.activeCarId = saved.id;
    $("carForm").reset(); setValue("carId", ""); $("carSubmitBtn").textContent = "Add car";
    renderProfileSelectors(); setValue("carSelect", saved.id); syncQuickContext({ saveCurrent: true, clearIfMissing: true }); renderRaceNightCarButtons(); renderProfiles(); saveProfilePreference();
    toast(id ? "Car updated." : "Car added to this account.", "success");
  } catch (error) { toast(error.message, "error"); }
}

function editDriver(id) {
  const d = state.drivers.find(item => item.id === id); if (!d) return;
  setValue("driverId", d.id); setValue("driverName", d.name); setValue("driverNickname", d.nickname); setValue("driverNotes", d.notes);
  $("driverSubmitBtn").textContent = "Save driver"; $("driverName").focus();
}

function editCar(id) {
  const c = state.cars.find(item => item.id === id); if (!c) return;
  setValue("carId", c.id); setValue("carName", c.name); setValue("carNumber", c.car_number); setValue("carChassis", c.chassis); setValue("carClass", c.class_name); setValue("carNotes", c.notes);
  $("carSubmitBtn").textContent = "Save car"; $("carName").focus();
}

async function toggleDriver(id) {
  const item = state.drivers.find(d => d.id === id); if (!item) return;
  try {
    const data = await db.updateDriver(id, { active: !item.active, updated_at: new Date().toISOString() });
    Object.assign(item, Array.isArray(data) ? data[0] : data);
    if (!item.active && state.activeDriverId === id) state.activeDriverId = state.drivers.find(d => d.active)?.id || null;
    renderProfileSelectors(); renderProfiles(); renderSetups(); saveProfilePreference();
  } catch (error) { toast(error.message, "error"); }
}

async function toggleCar(id) {
  const item = state.cars.find(c => c.id === id); if (!item) return;
  try {
    const data = await db.updateCar(id, { active: !item.active, updated_at: new Date().toISOString() });
    Object.assign(item, Array.isArray(data) ? data[0] : data);
    if (!item.active && state.activeCarId === id) state.activeCarId = state.cars.find(c => c.active)?.id || null;
    renderProfileSelectors(); renderProfiles(); renderSetups(); saveProfilePreference();
  } catch (error) { toast(error.message, "error"); }
}

async function saveSetup({ copy = false, quiet = false } = {}) {
  if (!state.session) return null;
  let record;
  try { record = collectRecord(); } catch (error) { toast(error.message, "error"); return null; }
  const button = $("saveSetupBtn");
  if (!quiet) setBusy(button, true, "Saving…");
  setSync("Saving to cloud…", true);
  let saved;
  try {
    let data;
    if (state.currentId && !copy) {
      data = await db.updateSetup(state.currentId, record);
    } else {
      if (copy) record.name = `${record.name} — Copy`;
      data = await db.insertSetups(record);
    }
    saved = Array.isArray(data) ? data[0] : data;
    if (!saved?.id) throw new Error("The cloud did not return the saved setup.");
  } catch (error) {
    if (!quiet) setBusy(button, false);
    setSync("Save failed", true);
    toast(error.message, "error");
    return null;
  }
  if (!quiet) setBusy(button, false);
  state.currentId = saved.id;
  state.currentData = JSON.parse(JSON.stringify(saved.data || record.data || {}));
  setValue("setupId", saved.id);
  if (copy) setValue("setupName", saved.name);
  $("duplicateBtn").classList.remove("hidden");
  const index = state.setups.findIndex(s => s.id === saved.id);
  if (index >= 0) state.setups[index] = saved; else state.setups.unshift(saved);
  state.setups.sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at));
  setSync("Saved to cloud");
  saveRaceNightDraft();
  if (!quiet) toast(copy ? "Copy saved to your account." : "Setup saved to your account.", "success");
  return saved;
}

function queueAutosave() {
  calculateMetrics();
  if (state.switchingCar) return;
  if (!state.currentId || !state.session) return;
  setSync("Changes waiting…", true);
  clearTimeout(state.autosaveTimer);
  state.autosaveTimer = setTimeout(() => saveSetup({ quiet: true }), 1200);
}

async function deleteSetup(id) {
  const item = state.setups.find(s => s.id === id);
  if (!item) return;
  const ok = await confirmAction("Delete setup?", `Permanently delete “${item.name}” from your account?`);
  if (!ok) return;
  try { await db.deleteSetup(id); }
  catch (error) { return toast(error.message, "error"); }
  state.setups = state.setups.filter(s => s.id !== id);
  if (state.currentId === id) clearForm();
  renderSetups();
  toast("Setup deleted.", "success");
}

function confirmAction(title, message) {
  const dialog = $("confirmDialog");
  $("confirmTitle").textContent = title;
  $("confirmMessage").textContent = message;
  dialog.showModal();
  return new Promise(resolve => {
    dialog.addEventListener("close", () => resolve(dialog.returnValue === "confirm"), { once: true });
  });
}

function showApp(session) {
  state.session = session;
  $("authView").classList.add("hidden");
  $("appView").classList.remove("hidden");
  $("userEmail").textContent = session.user.email;
  $("accountEmail").textContent = session.user.email;
  clearForm();
  loadAccountData();
}

function showAuth() {
  state.session = null;
  state.setups = [];
  state.drivers = [];
  state.cars = [];
  state.currentId = null;
  state.currentData = null;
  state.activeDriverId = null;
  state.activeCarId = null;
  state.quickContextKey = "";
  state.switchingCar = false;
  $("appView").classList.add("hidden");
  $("authView").classList.remove("hidden");
}

async function handleLogin(event) {
  event.preventDefault();
  if (!configured) return toast("Connect Supabase in config.js first.", "error");
  const button = event.submitter;
  setBusy(button, true, "Logging in…");
  const { data, error } = await db.auth.signInWithPassword({ email: value("loginEmail"), password: value("loginPassword") });
  setBusy(button, false);
  if (error) toast(error.message, "error");
  else if (data?.session) showApp(data.session);
}

async function handleSignup(event) {
  event.preventDefault();
  if (!configured) return toast("Connect Supabase in config.js first.", "error");
  if (value("signupPassword") !== value("signupConfirm")) return toast("Passwords do not match.", "error");
  const button = event.submitter;
  setBusy(button, true, "Creating…");
  const redirectTo = `${location.origin}${location.pathname}`;
  const { data, error } = await db.auth.signUp({ email: value("signupEmail"), password: value("signupPassword"), options: { emailRedirectTo: redirectTo } });
  setBusy(button, false);
  if (error) return toast(error.message, "error");
  if (!data.session) toast("Account created. Check your email to confirm it.", "success");
  else { toast("Account created.", "success"); showApp(data.session); }
}

async function sendPasswordReset(email) {
  if (!configured) return toast("Connect Supabase first.", "error");
  if (!email) return toast("Enter your email address first.", "error");
  const { error } = await db.auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}${location.pathname}` });
  if (error) toast(error.message, "error"); else toast("Password-reset email sent.", "success");
}

function normalizeImport(item, index, driverMap = new Map(), carMap = new Map()) {
  const raw = item?.data && typeof item.data === "object" ? item.data : item || {};
  const driverName = item.driver?.name || raw.profile?.driverName || raw.driver || raw.driverName || "";
  const carName = item.car?.name || raw.profile?.carName || raw.car || raw.carName || "";
  const driverId = driverMap.get(item.driver_id) || state.drivers.find(d => d.name.toLowerCase() === String(driverName).toLowerCase())?.id || state.activeDriverId || null;
  const carId = carMap.get(item.car_id) || state.cars.find(c => c.name.toLowerCase() === String(carName).toLowerCase())?.id || state.activeCarId || null;
  return {
    user_id: state.session.user.id,
    driver_id: driverId,
    car_id: carId,
    name: item.name || raw.name || raw.setupName || `Imported setup ${index + 1}`,
    track: item.track || raw.track || "",
    setup_date: item.setup_date || raw.setup_date || raw.date || null,
    session: item.session || raw.session || "Practice",
    track_condition: item.track_condition || raw.track_condition || raw.trackCondition || "",
    data: item.data || raw,
    updated_at: new Date().toISOString()
  };
}

async function importBackup(file) {
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed.setups) ? parsed.setups : [parsed];
    const driverMap = new Map();
    const carMap = new Map();
    if (Array.isArray(parsed.drivers) && parsed.drivers.length) {
      for (const old of parsed.drivers) {
        const existing = state.drivers.find(d => d.name.toLowerCase() === String(old.name || "").toLowerCase());
        if (existing) { driverMap.set(old.id, existing.id); continue; }
        const inserted = await db.insertDriver({ user_id: state.session.user.id, name: old.name || "Imported driver", nickname: old.nickname || "", notes: old.notes || "", active: old.active !== false, updated_at: new Date().toISOString() });
        const saved = Array.isArray(inserted) ? inserted[0] : inserted; state.drivers.push(saved); driverMap.set(old.id, saved.id);
      }
    }
    if (Array.isArray(parsed.cars) && parsed.cars.length) {
      for (const old of parsed.cars) {
        const existing = state.cars.find(c => c.name.toLowerCase() === String(old.name || "").toLowerCase() && String(c.car_number || "") === String(old.car_number || ""));
        if (existing) { carMap.set(old.id, existing.id); continue; }
        const inserted = await db.insertCar({ user_id: state.session.user.id, name: old.name || "Imported car", car_number: old.car_number || "", chassis: old.chassis || "", class_name: old.class_name || "", notes: old.notes || "", active: old.active !== false, updated_at: new Date().toISOString() });
        const saved = Array.isArray(inserted) ? inserted[0] : inserted; state.cars.push(saved); carMap.set(old.id, saved.id);
      }
    }
    const records = list.map((item, index) => normalizeImport(item, index, driverMap, carMap));
    const data = records.length ? await db.insertSetups(records) : [];
    state.setups.unshift(...data);
    renderProfileSelectors(); renderProfiles(); renderSetups();
    toast(`${data.length} setup${data.length === 1 ? "" : "s"} imported with account profiles.`, "success");
  } catch (error) { toast(`Import failed: ${error.message}`, "error"); }
  $("importInput").value = "";
}

function exportBackup() {
  const safe = state.setups.map(({ user_id, ...rest }) => rest);
  const drivers = state.drivers.map(({ user_id, ...rest }) => rest);
  const cars = state.cars.map(({ user_id, ...rest }) => rest);
  const blob = new Blob([JSON.stringify({ app: "Morris Racing", version: 3, exported_at: new Date().toISOString(), drivers, cars, setups: safe }, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `morris-racing-setups-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

function bindEvents() {
  document.querySelectorAll("[data-auth-tab]").forEach(btn => btn.addEventListener("click", () => {
    document.querySelectorAll("[data-auth-tab]").forEach(b => b.classList.toggle("active", b === btn));
    $("loginForm").classList.toggle("hidden", btn.dataset.authTab !== "login");
    $("signupForm").classList.toggle("hidden", btn.dataset.authTab !== "signup");
  }));
  document.querySelectorAll("[data-page]").forEach(btn => btn.addEventListener("click", () => switchPage(btn.dataset.page)));
  $("loginForm").addEventListener("submit", handleLogin);
  $("signupForm").addEventListener("submit", handleSignup);
  $("forgotPasswordBtn").addEventListener("click", () => sendPasswordReset(value("loginEmail")));
  $("sendResetBtn").addEventListener("click", () => sendPasswordReset(state.session?.user?.email));
  $("logoutBtn").addEventListener("click", async () => { await db.auth.signOut(); showAuth(); });
  $("setupForm").addEventListener("submit", event => { event.preventDefault(); saveSetup(); });
  $("setupForm").addEventListener("input", () => { queueAutosave(); queueRaceNightDraft(); });
  $("detailsPage").addEventListener("input", () => { queueAutosave(); queueRaceNightDraft(); });
  $("driverSelect").addEventListener("change", () => {
    if (state.quickContextKey) saveRaceNightDraft(state.quickContextKey, state.activeCarId || value("carSelect"));
    state.activeDriverId = value("driverSelect") || null;
    saveProfilePreference();
    syncQuickContext({ saveCurrent: false, clearIfMissing: true });
    queueAutosave();
  });
  $("carSelect").addEventListener("change", () => switchRaceNightCar(value("carSelect")));
  $("setupDate").addEventListener("change", () => {
    if (state.quickContextKey) saveRaceNightDraft(state.quickContextKey);
    syncQuickContext({ saveCurrent: false, clearIfMissing: true });
    queueRaceNightDraft();
  });
  $("raceNightCarButtons").addEventListener("click", event => {
    const button = event.target.closest("[data-race-night-car]");
    if (button) switchRaceNightCar(button.dataset.raceNightCar);
  });
  $("driverForm").addEventListener("submit", saveDriver);
  $("carForm").addEventListener("submit", saveCar);
  $("cancelDriverEdit").addEventListener("click", () => { $("driverForm").reset(); setValue("driverId", ""); $("driverSubmitBtn").textContent = "Add driver"; });
  $("cancelCarEdit").addEventListener("click", () => { $("carForm").reset(); setValue("carId", ""); $("carSubmitBtn").textContent = "Add car"; });
  $("driverList").addEventListener("click", event => { if (event.target.dataset.editDriver) editDriver(event.target.dataset.editDriver); if (event.target.dataset.toggleDriver) toggleDriver(event.target.dataset.toggleDriver); });
  $("carList").addEventListener("click", event => { if (event.target.dataset.editCar) editCar(event.target.dataset.editCar); if (event.target.dataset.toggleCar) toggleCar(event.target.dataset.toggleCar); });
  $("newSetupBtn").addEventListener("click", clearForm);
  $("duplicateBtn").addEventListener("click", () => saveSetup({ copy: true }));
  $("refreshBtn").addEventListener("click", loadAccountData);
  $("searchInput").addEventListener("input", renderSetups);
  $("driverFilter").addEventListener("change", renderSetups);
  $("carFilter").addEventListener("change", renderSetups);
  $("importInput").addEventListener("change", event => importBackup(event.target.files[0]));
  $("exportBtn").addEventListener("click", exportBackup);
  $("setupList").addEventListener("click", event => {
    const openId = event.target.dataset.open;
    const copyId = event.target.dataset.copy;
    const deleteId = event.target.dataset.delete;
    if (openId) { loadRecord(state.setups.find(s => s.id === openId)); switchPage("quick"); }
    if (copyId) { loadRecord(state.setups.find(s => s.id === copyId)); saveSetup({ copy: true }).then(() => switchPage("quick")); }
    if (deleteId) deleteSetup(deleteId);
  });
  $("deleteAllBtn").addEventListener("click", async () => {
    const ok = await confirmAction("Delete all racing data?", "This permanently deletes every setup, driver profile, and car profile in your account. This cannot be undone.");
    if (!ok) return;
    try {
      await db.deleteAllSetups(state.session.user.id);
      await db.deleteAllDrivers(state.session.user.id);
      await db.deleteAllCars(state.session.user.id);
    } catch (error) { return toast(error.message, "error"); }
    state.setups = [];
    state.drivers = [];
    state.cars = [];
    state.activeDriverId = null;
    state.activeCarId = null;
    clearForm();
    renderProfileSelectors();
    renderProfiles();
    renderSetups();
    toast("All setup, driver, and car data deleted.", "success");
  });
}

async function init() {
  buildCornerFields();
  bindEvents();
  // Force the browser to check for the current worker before reading cached app
  // assets. The worker deliberately never caches config.js.
  if ("serviceWorker" in navigator) {
    try {
      const registration = await navigator.serviceWorker.register("service-worker.js?v=20261211-3");
      await registration.update();
    } catch { /* The website still works without offline support. */ }
  }
  if (!configured) {
    const warning = $("configWarning");
    warning.textContent = `Cloud storage is not connected: ${configIssue}`;
    warning.classList.remove("hidden");
    document.querySelectorAll("#authView form button[type=submit]").forEach(b => b.disabled = true);
    showAuth();
    return;
  }
  const { data, error } = await db.auth.getSession();
  if (error) toast(error.message, "error");
  if (data.session) showApp(data.session); else showAuth();
  if (db.auth.recovery && data.session) {
    const password = window.prompt("Enter a new password (at least 6 characters):");
    if (password && password.length >= 6) {
      const result = await db.auth.updateUser({ password });
      toast(result.error ? result.error.message : "Password updated.", result.error ? "error" : "success");
    }
  }
}

init();
