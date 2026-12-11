/* My Race Tracker — Recommended Changes v1.0.0
   Additive handling guide. Does not replace or modify setup saving. */
(function () {
  'use strict';

  if (window.MRTRecommendedChanges && window.MRTRecommendedChanges.version) return;

  var VERSION = '1.0.0';
  var STORE_KEY = 'my-race-tracker-recommended-changes-v1';
  var options = {
    'tight-entry': {
      label: 'Tight entering the corner',
      changes: [
        'Confirm the front tires, brakes, and steering are free and working correctly before changing setup.',
        'Try one small entry-focused adjustment, such as a manufacturer-approved front shock or brake-bias change.',
        'Review front tire pressures and front stagger against your normal baseline; correct any unexpected difference.',
        'Record the change in Practice first and compare corner entry before changing anything else.'
      ]
    },
    'loose-entry': {
      label: 'Loose entering the corner',
      changes: [
        'Inspect rear alignment, rear steer, tire condition, and brake balance before making a tuning change.',
        'Consider a small stability-focused entry adjustment using the chassis or shock manufacturer’s recommended range.',
        'Compare rear stagger and rear tire pressures with the last setup that entered securely.',
        'Make only one change, then note whether the looseness happens under braking, on turn-in, or after releasing the brake.'
      ]
    },
    'tight-center': {
      label: 'Tight through the center',
      changes: [
        'Check that front tire pressures and front stagger match the intended baseline.',
        'Consider a small crossweight, J-bar, or front roll-resistance change within your chassis builder’s guidance.',
        'If the track has changed, compare the current surface with the condition saved in your best track-history setup.',
        'Test the smallest change in Practice and keep entry and exit behavior in your notes.'
      ]
    },
    'loose-center': {
      label: 'Loose through the center',
      changes: [
        'Inspect rear tires, wheel offsets, suspension fasteners, and rear alignment before tuning.',
        'Consider a small lateral-grip adjustment through crossweight, J-bar, or approved shock settings.',
        'Compare the current rear stagger and pressure split with a known stable setup.',
        'Change one item at a time and confirm that added center grip does not make corner exit worse.'
      ]
    },
    'tight-exit': {
      label: 'Tight coming off the corner',
      changes: [
        'Confirm the car is not binding and that rear tire pressures and stagger match the planned setup.',
        'Consider a small exit-focused rear-steer, bar, or crossweight adjustment within your chassis builder’s range.',
        'Check whether the condition begins before throttle or only after throttle is applied.',
        'Record the result before making a second change so you can identify what helped.'
      ]
    },
    'loose-exit': {
      label: 'Loose coming off the corner',
      changes: [
        'Inspect rear tires, suspension mounts, wheel hardware, and driveline condition before tuning.',
        'Compare rear stagger, pressure split, and bite/crossweight with your last setup that had good forward drive.',
        'Consider one small forward-bite adjustment within the approved chassis range.',
        'Use smooth throttle during the test and note whether the looseness starts immediately or later in the exit.'
      ]
    },
    'no-forward-bite': {
      label: 'Lacking forward bite',
      changes: [
        'Check rear tire condition, temperatures, pressures, and track moisture before changing chassis settings.',
        'Compare rear stagger and bite/crossweight with your best setup for the same track condition.',
        'Consider one small manufacturer-approved adjustment intended to load the drive tire more consistently.',
        'Recheck after a short run; avoid stacking several traction changes at once.'
      ]
    },
    'wheelspin': {
      label: 'Excessive wheelspin',
      changes: [
        'Confirm the rear tires are suitable for the track condition and are within the recommended pressure range.',
        'Compare rear stagger and gear selection with your saved baseline for a slick track.',
        'Consider a small traction-focused chassis adjustment and a smoother throttle application.',
        'Watch engine response and tire temperature; record whether wheelspin happens at initial throttle or near corner exit.'
      ]
    },
    'rough-track': {
      label: 'Unsettled on a rough track',
      changes: [
        'Inspect suspension travel, shock condition, ride height, tire clearance, and all fasteners first.',
        'Use the chassis and shock manufacturer’s rough-track recommendations rather than making large guesses.',
        'Check that the car is not bottoming and that tire pressures remain in the approved range.',
        'Prioritize control and component clearance; test one small change at a time.'
      ]
    }
  };

  function contextKey() {
    if (window.MorrisSetupDetailsSave && typeof window.MorrisSetupDetailsSave.getContextKey === 'function') {
      return window.MorrisSetupDetailsSave.getContextKey();
    }
    var car = document.getElementById('carSelect');
    var track = document.getElementById('track');
    return [car && car.value, track && track.value].filter(Boolean).join('|') || 'current-setup';
  }

  function readStore() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY) || '{}') || {}; }
    catch (_) { return {}; }
  }

  function saveChoice(value) {
    var store = readStore();
    store[contextKey()] = { issue: value, savedAt: new Date().toISOString() };
    try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch (_) {}
  }

  function savedChoice() {
    var entry = readStore()[contextKey()];
    return entry && options[entry.issue] ? entry.issue : '';
  }

  function renderResult(root, key, focusResult) {
    var result = root.querySelector('[data-mrt-recommendation-result]');
    var item = options[key];
    if (!result || !item) {
      if (result) result.hidden = true;
      return false;
    }

    result.innerHTML = '<h4>' + item.label + ' — Recommended Changes</h4>' +
      '<ul>' + item.changes.map(function (change) { return '<li>' + change + '</li>'; }).join('') + '</ul>' +
      '<p class="mrt-recommendations__note"><strong>Trackside reminder:</strong> Inspect the car first, stay within component and chassis-manufacturer limits, and make one small change at a time.</p>';
    result.hidden = false;
    saveChoice(key);
    if (focusResult) {
      result.setAttribute('tabindex', '-1');
      result.focus({ preventScroll: true });
      result.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    return true;
  }

  function panelHtml() {
    var optionHtml = Object.keys(options).map(function (key) {
      return '<option value="' + key + '">' + options[key].label + '</option>';
    }).join('');

    return '<div class="mrt-recommendations__head">' +
      '<div><p class="eyebrow">HANDLING TROUBLESHOOTER</p><h3>Recommended Changes</h3>' +
      '<p>Select what the car is doing to see practical starting points without changing your saved setup.</p></div>' +
      '<span class="mrt-recommendations__badge">RESTORED</span></div>' +
      '<div class="mrt-recommendations__controls">' +
      '<label for="mrt-handling-issue">What is the car doing?<select id="mrt-handling-issue" data-mrt-handling-issue>' +
      '<option value="">Choose a handling condition…</option>' + optionHtml + '</select></label>' +
      '<button type="button" data-mrt-show-recommendations>Show Recommended Changes</button></div>' +
      '<div class="mrt-recommendations__result" data-mrt-recommendation-result role="status" aria-live="polite" hidden></div>';
  }

  function install() {
    var quickPage = document.getElementById('quickPage');
    if (!quickPage || quickPage.querySelector('[data-mrt-recommendations]')) return;

    var panel = document.createElement('section');
    panel.className = 'mrt-recommendations';
    panel.setAttribute('data-mrt-recommendations', 'true');
    panel.setAttribute('aria-labelledby', 'mrt-recommended-changes-title');
    panel.innerHTML = panelHtml();
    var title = panel.querySelector('h3');
    if (title) title.id = 'mrt-recommended-changes-title';
    quickPage.appendChild(panel);

    var select = panel.querySelector('[data-mrt-handling-issue]');
    var button = panel.querySelector('[data-mrt-show-recommendations]');
    var stored = savedChoice();
    if (stored) {
      select.value = stored;
      renderResult(panel, stored, false);
    }

    button.addEventListener('click', function () {
      if (!select.value) {
        var result = panel.querySelector('[data-mrt-recommendation-result]');
        result.innerHTML = '<h4>Choose a handling condition first.</h4><p>Select what the car is doing, then tap <strong>Show Recommended Changes</strong>.</p>';
        result.hidden = false;
        select.focus();
        return;
      }
      renderResult(panel, select.value, true);
    });

    select.addEventListener('change', function () {
      if (select.value) renderResult(panel, select.value, false);
      else panel.querySelector('[data-mrt-recommendation-result]').hidden = true;
    });
  }

  window.MRTRecommendedChanges = {
    version: VERSION,
    options: options,
    install: install,
    show: function (key) {
      var panel = document.querySelector('[data-mrt-recommendations]');
      return panel ? renderResult(panel, key, false) : false;
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install);
  else install();

  var observer = new MutationObserver(function () {
    if (!document.querySelector('[data-mrt-recommendations]')) install();
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });
})();
