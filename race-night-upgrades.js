/* My Race Tracker — Race Night Upgrades v2.0.0
 * Dashboard, one-tap car switching, session copy, track history,
 * setup comparison, handling troubleshooter, favorites, and offline protection.
 */
(() => {
  "use strict";

  const VERSION = "2.0.0";
  const DRAFT_PREFIX = "morris-race-night-drafts-v2:";
  const FAVORITES_PREFIX = "morris-race-night-favorites-v2:";
  const QUEUE_PREFIX = "morris-race-night-offline-queue-v2:";
  let draftTimer = null;
  let syncing = false;
  let installed = false;

  const $ = id => document.getElementById(id);
  const app = () => window.MorrisApp;
  const state = () => app()?.getState?.() || { setups: [], cars: [], drivers: [], session: null };
  const esc = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
  const clone = value => JSON.parse(JSON.stringify(value));
  const clean = value => String(value ?? "").trim();

  function userKey(prefix) {
    const id = state().session?.user?.id || "signed-out";
    return `${prefix}${id}`;
  }

  function readJson(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key) || "null") ?? fallback; }
    catch { return fallback; }
  }

  function writeJson(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch { return false; }
  }

  function setupTime(setup) {
    return new Date(setup?.setup_date ? `${setup.setup_date}T12:00:00` : setup?.updated_at || 0).getTime() || 0;
  }

  function setupsForCar(carId) {
    return state().setups.filter(item => item.car_id === carId).sort((a, b) => setupTime(b) - setupTime(a));
  }

  function currentCarId() {
    return clean($("carSelect")?.value) || state().activeCarId || "";
  }

  function formatDate(value) {
    if (!value) return "No date";
    const date = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T12:00:00`) : new Date(value);
    return Number.isNaN(date.getTime()) ? "No date" : date.toLocaleDateString();
  }

  function applyEmbeddedPayload(record) {
    const data = record?.data || {};
    const quick = data._morris_quick_sections_v1;
    if (quick && window.MorrisQuickSections?.apply) {
      window.MorrisQuickSections.apply(quick);
    }
    if (window.MorrisSetupDetailsSave?.inspectCloudPayload) {
      window.MorrisSetupDetailsSave.inspectCloudPayload([record]);
    }
  }

  function captureDraft() {
    const carId = currentCarId();
    if (!carId) return null;
    const s = state();
    const data = app()?.collectData?.() || {};
    const record = {
      id: s.currentId || null,
      driver_id: clean($("driverSelect")?.value),
      car_id: carId,
      name: clean($("setupName")?.value) || "Race Night Draft",
      track: clean($("track")?.value),
      setup_date: clean($("setupDate")?.value) || null,
      session: clean($("session")?.value) || "Practice",
      track_condition: clean($("trackCondition")?.value),
      updated_at: new Date().toISOString(),
      data
    };
    if (window.MorrisQuickSections?.capture) {
      record.data._morris_quick_sections_v1 = window.MorrisQuickSections.capture();
    }
    if (window.MorrisSetupDetailsSave?.capture) {
      record.data._morris_details_v1 = window.MorrisSetupDetailsSave.capture();
    }
    return record;
  }

  function saveDraft() {
    const draft = captureDraft();
    if (!draft) return;
    const drafts = readJson(userKey(DRAFT_PREFIX), {});
    drafts[draft.car_id] = draft;
    writeJson(userKey(DRAFT_PREFIX), drafts);
    updateOfflineBadge();
  }

  function scheduleDraft() {
    clearTimeout(draftTimer);
    draftTimer = setTimeout(saveDraft, 250);
  }

  function restoreDraft(carId) {
    const draft = readJson(userKey(DRAFT_PREFIX), {})[carId];
    if (!draft) return false;
    app().loadRecord(draft);
    applyEmbeddedPayload(draft);
    app().setSync("Race-night draft restored", true);
    return true;
  }

  function switchCar(carId) {
    if (!carId || carId === currentCarId()) return;
    saveDraft();
    const car = state().cars.find(item => item.id === carId);
    if (!car) return;
    if (!restoreDraft(carId)) {
      const latest = setupsForCar(carId)[0];
      if (latest) {
        app().loadRecord(latest);
        applyEmbeddedPayload(latest);
      } else {
        app().clearForm();
        app().setValue("carSelect", carId);
        $("carSelect")?.dispatchEvent(new Event("change", { bubbles: true }));
      }
    }
    app().setValue("carSelect", carId);
    $("carSelect")?.dispatchEvent(new Event("change", { bubbles: true }));
    app().switchPage("quick");
    app().toast(`Switched to ${app().carLabel(car)}.`, "success");
    renderAll();
  }

  function copyLatest(carId) {
    const latest = setupsForCar(carId)[0];
    if (!latest) return app().toast("No previous setup was found for this car.", "error");
    saveDraft();
    app().loadRecordAsCopy(latest, { nameSuffix: " — Tonight" });
    applyEmbeddedPayload(latest);
    app().setValue("setupDate", new Date().toISOString().slice(0, 10));
    app().switchPage("quick");
    scheduleDraft();
    app().toast("Previous setup copied. Change only what you need, then save.", "success");
  }

  function copySession(from, to) {
    if (!window.MorrisQuickSections?.capture || !window.MorrisQuickSections?.apply) return;
    const snapshot = window.MorrisQuickSections.capture();
    snapshot.sessions[to] = clone(snapshot.sessions[from] || {});
    window.MorrisQuickSections.apply(snapshot);
    window.MorrisQuickSections.save?.();
    scheduleDraft();
    const names = { practice: "Practice", heat: "Heat", feature: "Feature" };
    app().toast(`${names[from]} copied to ${names[to]}.`, "success");
  }

  function favorites() {
    return new Set(readJson(userKey(FAVORITES_PREFIX), []));
  }

  function toggleFavorite(id) {
    const list = favorites();
    if (list.has(id)) list.delete(id); else list.add(id);
    writeJson(userKey(FAVORITES_PREFIX), [...list]);
    renderAll();
  }

  function isOfflineLike(error) {
    if (!navigator.onLine) return true;
    if (!error) return false;
    if (error.name === "TypeError") return true;
    if (!error.status) return true;
    return Number(error.status) >= 500;
  }

  function queueOfflineRecord(record, options = {}, error) {
    if (!record || !isOfflineLike(error)) return false;
    const queuedRecord = clone(record);
    if (window.MorrisSetupDetailsSave?.injectPayload) {
      window.MorrisSetupDetailsSave.injectPayload(queuedRecord);
    }
    queuedRecord.data = queuedRecord.data || {};
    if (window.MorrisQuickSections?.capture) {
      queuedRecord.data._morris_quick_sections_v1 = window.MorrisQuickSections.capture();
    }
    queuedRecord.data._morris_offline_snapshot_v1 = true;
    const queue = readJson(userKey(QUEUE_PREFIX), []);
    queue.push({
      queueId: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      queuedAt: new Date().toISOString(),
      record: queuedRecord,
      currentId: options.currentId || null,
      copy: !!options.copy
    });
    writeJson(userKey(QUEUE_PREFIX), queue);
    saveDraft();
    updateOfflineBadge();
    return true;
  }

  async function syncQueue() {
    if (syncing || !navigator.onLine || !state().session || !app()?.persistExternalRecord) return;
    let queue = readJson(userKey(QUEUE_PREFIX), []);
    if (!queue.length) return updateOfflineBadge();
    syncing = true;
    updateOfflineBadge("Syncing…");
    let synced = 0;
    while (queue.length && navigator.onLine) {
      const item = queue[0];
      try {
        await app().persistExternalRecord(item.record, { id: item.currentId, copy: item.copy });
        queue.shift();
        synced += 1;
        writeJson(userKey(QUEUE_PREFIX), queue);
      } catch {
        break;
      }
    }
    syncing = false;
    updateOfflineBadge();
    renderAll();
    if (synced) app().toast(`${synced} offline setup${synced === 1 ? "" : "s"} synced to your account.`, "success");
  }

  function updateOfflineBadge(text) {
    const badge = $("raceNightConnection");
    if (!badge) return;
    const count = readJson(userKey(QUEUE_PREFIX), []).length;
    if (text) badge.textContent = text;
    else if (!navigator.onLine) badge.textContent = `Offline · ${count} pending`;
    else if (count) badge.textContent = `Online · ${count} waiting to sync`;
    else badge.textContent = "Online · protected";
    badge.classList.toggle("is-offline", !navigator.onLine || count > 0);
  }

  function installDashboard() {
    const quickPage = $("quickPage");
    const form = $("setupForm");
    if (!quickPage || !form || $("raceNightDashboard")) return;
    const section = document.createElement("section");
    section.id = "raceNightDashboard";
    section.className = "panel race-night-dashboard";
    section.innerHTML = `
      <div class="rn-dashboard-head">
        <div><p class="eyebrow">TONIGHT AT A GLANCE</p><h3>Race Night Dashboard</h3></div>
        <span id="raceNightConnection" class="rn-connection">Checking connection…</span>
      </div>
      <div id="raceNightSummary" class="rn-summary"></div>
      <div id="raceNightCars" class="rn-car-switcher" aria-label="One-tap car switching"></div>
      <div class="rn-dashboard-actions">
        <button type="button" class="primary" data-rn-open-current>Open Active Car</button>
        <button type="button" class="ghost" data-page="raceTools">History, Compare & Tools</button>
      </div>`;
    quickPage.insertBefore(section, form);
  }

  function installSessionCopyButtons() {
    const intro = document.querySelector("[data-morris-quick-sections] .morris-quick-intro");
    if (!intro || intro.querySelector(".rn-session-copy")) return;
    const bar = document.createElement("div");
    bar.className = "rn-session-copy";
    bar.innerHTML = `
      <button type="button" data-copy-session="practice:heat">Copy Practice → Heat</button>
      <button type="button" data-copy-session="heat:feature">Copy Heat → Feature</button>`;
    intro.appendChild(bar);
  }

  function installToolsPage() {
    if ($("raceToolsPage")) return;
    const main = document.querySelector("#appView main");
    const nav = document.querySelector("#appView .bottom-nav");
    if (!main || !nav) return;
    const page = document.createElement("section");
    page.id = "raceToolsPage";
    page.className = "page rn-tools-page";
    page.innerHTML = `
      <div class="page-heading"><div><p class="eyebrow">RACE-NIGHT INTELLIGENCE</p><h2>History, Compare & Tools</h2></div></div>
      <section class="panel rn-tool-panel">
        <div class="section-title"><h3>Track History</h3><span>Previous visits and setups</span></div>
        <div class="rn-filter-row"><label>Track<select id="rnTrackFilter"></select></label><label>Search<input id="rnHistorySearch" type="search" placeholder="Setup, car, condition…"></label></div>
        <div id="rnTrackHistory" class="rn-card-list"></div>
      </section>
      <section class="panel rn-tool-panel">
        <div class="section-title"><h3>Setup Comparison</h3><span>Differences side by side</span></div>
        <div class="rn-filter-row"><label>Setup A<select id="rnCompareA"></select></label><label>Setup B<select id="rnCompareB"></select></label></div>
        <div id="rnComparison" class="rn-comparison-wrap"></div>
      </section>
      <section class="panel rn-tool-panel">
        <div class="section-title"><h3>Handling Troubleshooter</h3><span>Change one item at a time</span></div>
        <div class="rn-filter-row"><label>Where?<select id="rnHandlingPhase"><option value="entry">Corner entry</option><option value="center">Center</option><option value="exit">Corner exit</option><option value="straight">Straightaway / rough track</option></select></label><label>What is the car doing?<select id="rnHandlingSymptom"><option value="tight">Tight / pushes</option><option value="loose">Loose / rear steps out</option><option value="no-bite">Lacks forward bite</option><option value="wheelspin">Excessive wheelspin</option><option value="bouncing">Bounces / loses contact</option></select></label></div>
        <button id="rnDiagnoseBtn" class="primary" type="button">Show adjustments to consider</button>
        <div id="rnTroubleshooterResult" class="rn-troubleshooter-result"><p>Select the symptom that best matches what the driver feels.</p></div>
      </section>
      <section class="panel rn-tool-panel">
        <div class="section-title"><h3>Setup Favorites</h3><span>Your best baselines</span></div>
        <div id="rnFavorites" class="rn-card-list"></div>
      </section>`;
    main.appendChild(page);
    const button = document.createElement("button");
    button.className = "nav-btn";
    button.type = "button";
    button.dataset.page = "raceTools";
    button.innerHTML = "<span>🏁</span>Tools";
    nav.appendChild(button);
  }

  function renderDashboard() {
    const carsBox = $("raceNightCars");
    const summary = $("raceNightSummary");
    if (!carsBox || !summary) return;
    const s = state();
    const active = currentCarId();
    summary.innerHTML = `<div><span>Track</span><strong>${esc(clean($("track")?.value) || "Not set")}</strong></div><div><span>Date</span><strong>${esc(formatDate(clean($("setupDate")?.value)))}</strong></div><div><span>Session</span><strong>${esc(clean($("session")?.value) || "Practice")}</strong></div>`;
    const activeCars = s.cars.filter(car => car.active || car.id === active);
    carsBox.innerHTML = activeCars.length ? activeCars.map(car => {
      const latest = setupsForCar(car.id)[0];
      return `<article class="rn-car-card ${car.id === active ? "active" : ""}">
        <button type="button" class="rn-car-main" data-rn-car="${esc(car.id)}">
          <span>${esc(car.car_number ? `#${car.car_number}` : "CAR")}</span>
          <strong>${esc(car.name)}</strong>
          <small>${latest ? `${esc(latest.track || "No track")} · ${esc(formatDate(latest.setup_date))}` : "No saved setup yet"}</small>
        </button>
        <button type="button" class="rn-copy-last" data-rn-copy-last="${esc(car.id)}" ${latest ? "" : "disabled"}>Copy last setup</button>
      </article>`;
    }).join("") : '<p class="muted">Add a car profile to use one-tap switching.</p>';
    updateOfflineBadge();
  }

  function setupOption(setup) {
    const car = state().cars.find(item => item.id === setup.car_id);
    return `${setup.setup_date || "No date"} — ${setup.track || "No track"} — ${car ? app().carLabel(car) : "Car"} — ${setup.name}`;
  }

  function renderHistoryControls() {
    const trackFilter = $("rnTrackFilter");
    const compareA = $("rnCompareA");
    const compareB = $("rnCompareB");
    if (!trackFilter || !compareA || !compareB) return;
    const setups = state().setups.slice().sort((a, b) => setupTime(b) - setupTime(a));
    const currentTrack = trackFilter.value;
    const tracks = [...new Set(setups.map(item => clean(item.track)).filter(Boolean))].sort((a, b) => a.localeCompare(b));
    trackFilter.innerHTML = '<option value="">All tracks</option>' + tracks.map(track => `<option value="${esc(track)}">${esc(track)}</option>`).join("");
    if (tracks.includes(currentTrack)) trackFilter.value = currentTrack;
    const oldA = compareA.value;
    const oldB = compareB.value;
    const options = setups.map(item => `<option value="${esc(item.id)}">${esc(setupOption(item))}</option>`).join("");
    compareA.innerHTML = '<option value="">Choose setup…</option>' + options;
    compareB.innerHTML = '<option value="">Choose setup…</option>' + options;
    compareA.value = setups.some(item => item.id === oldA) ? oldA : (setups[1]?.id || setups[0]?.id || "");
    compareB.value = setups.some(item => item.id === oldB) ? oldB : (setups[0]?.id || "");
  }

  function historyCard(setup) {
    const car = state().cars.find(item => item.id === setup.car_id);
    const fav = favorites().has(setup.id);
    return `<article class="rn-history-card">
      <div><p class="eyebrow">${esc(setup.track || "NO TRACK")}</p><h4>${esc(setup.name)}</h4><p>${esc(formatDate(setup.setup_date))} · ${esc(setup.session || "Setup")} · ${esc(car ? app().carLabel(car) : "Unassigned car")}</p><div class="setup-card-tags">${setup.track_condition ? `<span class="tag">${esc(setup.track_condition)}</span>` : ""}${setup.data?.gear ? `<span class="tag">Gear ${esc(setup.data.gear)}</span>` : ""}</div></div>
      <div class="rn-card-actions"><button type="button" data-rn-favorite="${esc(setup.id)}" aria-label="Favorite">${fav ? "★" : "☆"}</button><button type="button" data-rn-open="${esc(setup.id)}">Open</button><button type="button" data-rn-copy="${esc(setup.id)}">Copy</button></div>
    </article>`;
  }

  function renderHistory() {
    const box = $("rnTrackHistory");
    if (!box) return;
    const track = clean($("rnTrackFilter")?.value).toLowerCase();
    const query = clean($("rnHistorySearch")?.value).toLowerCase();
    const matches = state().setups.filter(item => {
      const car = state().cars.find(c => c.id === item.car_id);
      const haystack = [item.name, item.track, item.session, item.track_condition, car?.name, car?.car_number].join(" ").toLowerCase();
      return (!track || clean(item.track).toLowerCase() === track) && haystack.includes(query);
    }).sort((a, b) => setupTime(b) - setupTime(a));
    box.innerHTML = matches.length ? matches.map(historyCard).join("") : '<p class="muted">No setup history matches this filter.</p>';
  }

  function flattenSetup(setup) {
    if (!setup) return {};
    const data = setup.data || {};
    const result = {
      "Setup": setup.name,
      "Track": setup.track,
      "Date": setup.setup_date,
      "Session": setup.session,
      "Track condition": setup.track_condition,
      "Gear": data.gear
    };
    const labels = { lf: "LF", rf: "RF", lr: "LR", rr: "RR" };
    Object.entries(labels).forEach(([key, label]) => {
      result[`${label} compound`] = data.tires?.[key]?.compound;
      result[`${label} pressure`] = data.tires?.[key]?.pressure;
      result[`${label} weight`] = data.weights?.[key];
      result[`${label} rollout`] = data.rollout?.[key];
      result[`${label} ride height`] = data.rideHeights?.[key];
    });
    Object.entries(data.alignment || {}).forEach(([key, value]) => { result[`Alignment · ${key}`] = value; });
    Object.entries(data.geometry || {}).forEach(([key, value]) => { result[`Geometry · ${key}`] = value; });
    const quick = data._morris_quick_sections_v1?.sessions || {};
    Object.entries(quick).forEach(([session, values]) => Object.entries(values || {}).forEach(([key, value]) => {
      result[`${session[0].toUpperCase() + session.slice(1)} · ${key}`] = value;
    }));
    return result;
  }

  function renderComparison() {
    const box = $("rnComparison");
    if (!box) return;
    const first = state().setups.find(item => item.id === $("rnCompareA")?.value);
    const second = state().setups.find(item => item.id === $("rnCompareB")?.value);
    if (!first || !second) {
      box.innerHTML = '<p class="muted">Choose two saved setups to compare.</p>';
      return;
    }
    const a = flattenSetup(first);
    const b = flattenSetup(second);
    const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(key => clean(a[key]) || clean(b[key]));
    box.innerHTML = `<table class="rn-compare-table"><thead><tr><th>Setting</th><th>${esc(first.name)}</th><th>${esc(second.name)}</th></tr></thead><tbody>${keys.map(key => {
      const different = clean(a[key]) !== clean(b[key]);
      return `<tr class="${different ? "different" : "same"}"><th>${esc(key)}</th><td>${esc(a[key] || "—")}</td><td>${esc(b[key] || "—")}</td></tr>`;
    }).join("")}</tbody></table>`;
  }

  function renderFavorites() {
    const box = $("rnFavorites");
    if (!box) return;
    const favs = favorites();
    const items = state().setups.filter(item => favs.has(item.id)).sort((a, b) => setupTime(b) - setupTime(a));
    box.innerHTML = items.length ? items.map(historyCard).join("") : '<p class="muted">Tap ☆ beside a setup in Track History to keep it here as a favorite baseline.</p>';
  }

  const advice = {
    entry: {
      tight: ["Verify front tire pressures and stagger against your baseline.", "Consider a small change that helps the front take a set sooner.", "Check brake bias and entry speed before changing suspension hardware."],
      loose: ["Check rear tire pressures, rear stagger, and brake bias.", "Consider calming rear weight transfer on entry.", "Inspect the track for a changing entry line before making a large adjustment."],
      "no-bite": ["Confirm rear tires are reaching the intended pressure and temperature.", "Review rear stagger and traction-device settings against your known baseline.", "Look for wheelspin beginning before the center."],
      wheelspin: ["Use smoother throttle pickup and verify rear tire pressures.", "Consider a small traction-enhancing rear adjustment.", "Check that the gear is not making throttle application too abrupt."],
      bouncing: ["Inspect shocks, springs, travel, and tire pressures for a mechanical cause.", "Check for bottoming or topping out.", "Repair any bind or damaged component before tuning around it."]
    },
    center: {
      tight: ["Compare front stagger, front pressures, and alignment with your best baseline.", "Consider a small adjustment that adds front grip or frees the center.", "Make one change and record whether rotation improves."],
      loose: ["Compare rear stagger and rear tire pressures with your best baseline.", "Consider a small change that adds side bite through the center.", "Check whether the car is entering too aggressively and carrying the problem forward."],
      "no-bite": ["Check rear contact and tire condition through the center.", "Review J-bar and rear geometry against a proven setup.", "Confirm the car is not too tight before adding rear grip."],
      wheelspin: ["Confirm the chassis is settled before throttle application.", "Review rear tire pressures and rear suspension travel.", "Try a smaller change before altering several traction settings."],
      bouncing: ["Check shock control and available suspension travel.", "Inspect the racing surface and verify the symptom repeats in the same location.", "Check for tire shake, bottoming, or a loose component."]
    },
    exit: {
      tight: ["Determine whether the car is still tight from the center or tightens only under power.", "Review rear stagger and drive-off balance.", "Consider a small change that lets the car finish rotation without sacrificing forward bite."],
      loose: ["Verify throttle application, rear tire pressures, and rear stagger.", "Consider a small adjustment that increases drive off the corner.", "Check tire wear and temperature before changing geometry."],
      "no-bite": ["Compare rear pressures, stagger, J-bar, and traction-device settings with your favorite baseline.", "Check for excessive rear suspension travel or a binding component.", "Use one small traction change and document the result."],
      wheelspin: ["Reduce abrupt throttle input and verify gear choice.", "Check rear tire condition and pressure growth.", "Consider a small drive-enhancing adjustment while keeping the car free enough to rotate."],
      bouncing: ["Inspect rear shocks, springs, travel indicators, and driveline components.", "Check whether the car is bottoming under power.", "Resolve mechanical issues before continuing setup changes."]
    },
    straight: {
      tight: ["Confirm alignment, toe, tire pressures, and that no brake is dragging.", "Inspect for bent or binding steering components.", "Use the handling notes to confirm the issue is not limited to corner exit."],
      loose: ["Inspect rear alignment, rear steer, tire condition, and chassis damage.", "Check that wheel fasteners and suspension links are secure.", "Do not continue at speed if the car feels unstable in a straight line."],
      "no-bite": ["Verify rear tire condition, pressure, and gear selection.", "Check for driveline slip or mechanical damage.", "Compare against a proven baseline before making multiple changes."],
      wheelspin: ["Review gear choice and throttle control.", "Check rear tire pressure growth and surface condition.", "Confirm both rear tires maintain contact over bumps."],
      bouncing: ["Inspect shocks, springs, bump stops, wheel/tire condition, and suspension travel.", "Check for bottoming and loose or damaged components.", "Stop and repair a mechanical problem before returning to speed."]
    }
  };

  function diagnose() {
    const phase = $("rnHandlingPhase")?.value || "entry";
    const symptom = $("rnHandlingSymptom")?.value || "tight";
    const suggestions = advice[phase]?.[symptom] || [];
    $("rnTroubleshooterResult").innerHTML = `<h4>Adjustments to consider</h4><ol>${suggestions.map(item => `<li>${esc(item)}</li>`).join("")}</ol><p class="rn-caution"><strong>Use as a starting checklist:</strong> follow your chassis builder's limits, inspect for mechanical problems first, and change only one item at a time.</p>`;
  }

  function renderAll() {
    if (!installed) return;
    renderDashboard();
    renderHistoryControls();
    renderHistory();
    renderComparison();
    renderFavorites();
  }

  function handleClick(event) {
    const toolsPageButton = event.target.closest('[data-page="raceTools"]');
    if (toolsPageButton) return app().switchPage("raceTools");
    const carButton = event.target.closest("[data-rn-car]");
    if (carButton) return switchCar(carButton.dataset.rnCar);
    const copyLast = event.target.closest("[data-rn-copy-last]");
    if (copyLast) return copyLatest(copyLast.dataset.rnCopyLast);
    const openCurrent = event.target.closest("[data-rn-open-current]");
    if (openCurrent) return app().switchPage("quick");
    const copySessionButton = event.target.closest("[data-copy-session]");
    if (copySessionButton) {
      const [from, to] = copySessionButton.dataset.copySession.split(":");
      return copySession(from, to);
    }
    const favorite = event.target.closest("[data-rn-favorite]");
    if (favorite) return toggleFavorite(favorite.dataset.rnFavorite);
    const open = event.target.closest("[data-rn-open]");
    if (open) {
      const record = state().setups.find(item => item.id === open.dataset.rnOpen);
      if (record) { app().loadRecord(record); applyEmbeddedPayload(record); app().switchPage("quick"); }
      return;
    }
    const copy = event.target.closest("[data-rn-copy]");
    if (copy) {
      const record = state().setups.find(item => item.id === copy.dataset.rnCopy);
      if (record) { app().loadRecordAsCopy(record); applyEmbeddedPayload(record); app().switchPage("quick"); }
    }
  }

  function bindEvents() {
    document.addEventListener("click", handleClick);
    $("rnTrackFilter")?.addEventListener("change", renderHistory);
    $("rnHistorySearch")?.addEventListener("input", renderHistory);
    $("rnCompareA")?.addEventListener("change", renderComparison);
    $("rnCompareB")?.addEventListener("change", renderComparison);
    $("rnDiagnoseBtn")?.addEventListener("click", diagnose);
    $("setupForm")?.addEventListener("input", event => {
      if (["track", "setupDate", "session", "carSelect"].includes(event.target.id)) renderDashboard();
      scheduleDraft();
    }, true);
    $("detailsPage")?.addEventListener("input", scheduleDraft, true);
    window.addEventListener("online", () => { updateOfflineBadge(); syncQueue(); });
    window.addEventListener("offline", updateOfflineBadge);
    window.addEventListener("beforeunload", saveDraft);
    document.addEventListener("morris:data-loaded", () => { renderAll(); syncQueue(); });
    document.addEventListener("morris:setups-loaded", renderAll);
    document.addEventListener("morris:setup-loaded", () => { scheduleDraft(); renderAll(); });
    document.addEventListener("morris:setup-saved", () => { saveDraft(); renderAll(); });
    document.addEventListener("morris:form-cleared", renderAll);
    document.addEventListener("morris:signed-out", renderAll);
  }

  function install() {
    if (installed || !app()) return;
    installDashboard();
    installToolsPage();
    installSessionCopyButtons();
    installed = true;
    bindEvents();
    renderAll();
    setTimeout(installSessionCopyButtons, 250);
  }

  window.MorrisRaceNight = {
    version: VERSION,
    queueOfflineRecord,
    syncQueue,
    saveDraft,
    switchCar,
    render: renderAll
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", install, { once: true });
  else install();
})();
