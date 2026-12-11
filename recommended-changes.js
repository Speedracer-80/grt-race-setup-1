/* My Race Tracker — Specific Recommended Changes v2.3.1 */
(function () {
  'use strict';

  if (window.MyRaceTrackerRecommendedChanges) return;

  var VERSION = '2.3.1';
  var STORE_KEY = 'mrt_recommended_changes_v231';

  var problems = {
    tightEntry: {
      label: 'Tight on corner entry',
      summary: 'The front tires are sliding before the car reaches the center. Start by freeing entry, then recheck center and exit.',
      changes: [
        { field: 'rearStagger', delta: 0.25, digits: 2, unit: 'in', action: 'Increase rear stagger', why: 'Helps the car rotate as you lift and turn in.' },
        { field: 'brakeBias', delta: -1, digits: 1, unit: '% front', action: 'Move brake bias rearward', why: 'Reduces front-tire braking load on entry. Make only a 1% change.' },
        { field: 'rfPsi', delta: 0.5, digits: 1, unit: 'PSI hot', action: 'Add RF tire pressure', why: 'A small RF pressure increase can help the car point on entry.' }
      ]
    },
    tightCenter: {
      label: 'Tight in the center',
      summary: 'The car will not rotate at the apex. Make one small balance change, then compare the same line and throttle point.',
      changes: [
        { field: 'rearStagger', delta: 0.25, digits: 2, unit: 'in', action: 'Increase rear stagger', why: 'Adds rotation through the middle of the corner.' },
        { field: 'crossweight', delta: -0.25, digits: 2, unit: '%', action: 'Reduce crossweight', why: 'A small crossweight reduction usually frees the middle. Reset with scales, not by guessing turns.' },
        { field: 'bite', delta: -10, digits: 0, unit: 'lb', action: 'Reduce LR bite', why: 'A 10 lb reduction can free center-to-exit without a large balance swing.' }
      ]
    },
    tightExit: {
      label: 'Tight on corner exit',
      summary: 'The car pushes when throttle is applied. Free the rear in small steps without giving away all forward drive.',
      changes: [
        { field: 'rearStagger', delta: 0.25, digits: 2, unit: 'in', action: 'Increase rear stagger', why: 'Helps the car finish rotating under power.' },
        { field: 'bite', delta: -10, digits: 0, unit: 'lb', action: 'Reduce LR bite', why: 'Reduces the amount the LR drives the car straight on exit.' },
        { field: 'crossweight', delta: -0.25, digits: 2, unit: '%', action: 'Reduce crossweight', why: 'A quarter-point change is a controlled next step if stagger and bite are not enough.' }
      ]
    },
    looseEntry: {
      label: 'Loose on corner entry',
      summary: 'The rear steps out while lifting or braking. Stabilize entry first; do not chase exit until entry is repeatable.',
      changes: [
        { field: 'rearStagger', delta: -0.25, digits: 2, unit: 'in', action: 'Decrease rear stagger', why: 'Calms rear rotation while entering the corner.' },
        { field: 'brakeBias', delta: 1, digits: 1, unit: '% front', action: 'Move brake bias forward', why: 'Adds entry stability. Change only 1% and verify the brakes do not lock.' },
        { field: 'rfPsi', delta: -0.5, digits: 1, unit: 'PSI hot', action: 'Remove RF tire pressure', why: 'Can add RF footprint and settle the car on entry; stay above the tire maker’s minimum.' }
      ]
    },
    looseCenter: {
      label: 'Loose in the center',
      summary: 'The rear will not stay underneath the car at the apex. Add middle grip with one measured change.',
      changes: [
        { field: 'rearStagger', delta: -0.25, digits: 2, unit: 'in', action: 'Decrease rear stagger', why: 'Takes rotation out of the car through the middle.' },
        { field: 'crossweight', delta: 0.25, digits: 2, unit: '%', action: 'Increase crossweight', why: 'A quarter-point increase is a small, measurable tightening adjustment.' },
        { field: 'bite', delta: 10, digits: 0, unit: 'lb', action: 'Add LR bite', why: 'Adds rear security from center toward throttle pickup.' }
      ]
    },
    looseExit: {
      label: 'Loose on corner exit',
      summary: 'The rear steps out when power is applied. Add drive in small steps and compare wheelspin at the same throttle point.',
      changes: [
        { field: 'bite', delta: 10, digits: 0, unit: 'lb', action: 'Add LR bite', why: 'Adds forward drive and exit stability.' },
        { field: 'rearStagger', delta: -0.25, digits: 2, unit: 'in', action: 'Decrease rear stagger', why: 'Reduces how quickly the rear rotates under throttle.' },
        { field: 'rrPsi', delta: -0.5, digits: 1, unit: 'PSI hot', action: 'Remove RR tire pressure', why: 'Can add RR footprint and side bite; stay above the tire maker’s minimum.' }
      ]
    },
    noForwardBite: {
      label: 'Needs more forward bite',
      summary: 'The engine pulls but the car does not drive forward. Add traction without making several changes at once.',
      changes: [
        { field: 'bite', delta: 10, digits: 0, unit: 'lb', action: 'Add LR bite', why: 'A 10 lb step is easy to measure and evaluate with scales.' },
        { field: 'rearStagger', delta: -0.25, digits: 2, unit: 'in', action: 'Decrease rear stagger', why: 'Reduces scrub and can improve straight-ahead drive.' },
        { field: 'lrPsi', delta: -0.5, digits: 1, unit: 'PSI hot', action: 'Remove LR tire pressure', why: 'Adds LR footprint when the tire and wheel manufacturer allow it.' }
      ]
    },
    wheelspin: {
      label: 'Too much wheelspin',
      summary: 'The rear tires spin before the car accelerates. Use a small traction change and recheck throttle application.',
      changes: [
        { field: 'lrPsi', delta: -0.5, digits: 1, unit: 'PSI hot', action: 'Remove LR tire pressure', why: 'Adds contact patch on the primary drive tire; stay above the safe minimum.' },
        { field: 'rrPsi', delta: -0.5, digits: 1, unit: 'PSI hot', action: 'Remove RR tire pressure', why: 'Keeps the rear pressure change balanced if both tires are spinning.' },
        { field: 'bite', delta: 10, digits: 0, unit: 'lb', action: 'Add LR bite', why: 'Adds a measured amount of drive if the pressure change is not enough.' }
      ]
    },
    roughTrack: {
      label: 'Skates or bounces on a rough track',
      summary: 'The tires are losing contact over bumps. Protect clearance first, then soften the response in one small step.',
      changes: [
        { field: 'rideHeight', delta: 0.25, digits: 2, unit: 'in', action: 'Raise minimum ride height', why: 'Adds bump and chassis clearance. Recheck suspension travel and driveshaft clearance.' },
        { field: 'lfPsi', delta: -0.5, digits: 1, unit: 'PSI hot', action: 'Remove LF tire pressure', why: 'Adds compliance at the front; stay above the tire and wheel maker’s minimum.' },
        { field: 'rfPsi', delta: -0.5, digits: 1, unit: 'PSI hot', action: 'Remove RF tire pressure', why: 'Matches the front pressure reduction so the car is not changed diagonally.' }
      ]
    }
  };

  var fields = {
    rearStagger: { id: 'mrtRearStagger', label: 'Rear stagger', unit: 'in' },
    crossweight: { id: 'mrtCrossweight', label: 'Crossweight', unit: '%' },
    bite: { id: 'mrtBite', label: 'LR bite (LR − RR)', unit: 'lb' },
    brakeBias: { id: 'mrtBrakeBias', label: 'Front brake bias', unit: '%' },
    lfPsi: { id: 'mrtLfPsi', label: 'LF hot pressure', unit: 'PSI' },
    rfPsi: { id: 'mrtRfPsi', label: 'RF hot pressure', unit: 'PSI' },
    lrPsi: { id: 'mrtLrPsi', label: 'LR hot pressure', unit: 'PSI' },
    rrPsi: { id: 'mrtRrPsi', label: 'RR hot pressure', unit: 'PSI' },
    rideHeight: { id: 'mrtRideHeight', label: 'Minimum ride height', unit: 'in' }
  };

  function optionList() {
    return Object.keys(problems).map(function (key) {
      return '<option value="' + key + '">' + problems[key].label + '</option>';
    }).join('');
  }

  function input(name, step) {
    var field = fields[name];
    return '<label>' + field.label + ' (' + field.unit + ')' +
      '<input id="' + field.id + '" data-mrt-baseline="' + name + '" type="number" inputmode="decimal" step="' + step + '" placeholder="Current value"></label>';
  }

  function panelMarkup() {
    return '<section class="mrt-recommend-panel" data-recommended-changes="true">' +
      '<div class="section-title"><h3>Recommended Changes</h3><span>Exact starting adjustments</span></div>' +
      '<p class="mrt-recommend-intro">Choose what the car is doing and enter the current measurements you know. The plan shows the exact amount and, when a current value is entered, the exact new target. Try <strong>one change at a time</strong>.</p>' +
      '<label><strong>What is the car doing?</strong>' +
        '<select id="mrtHandlingProblem" aria-label="Handling problem"><option value="">Choose a handling problem…</option>' + optionList() + '</select>' +
      '</label>' +
      '<div class="mrt-baseline-grid">' +
        input('rearStagger', '0.01') + input('crossweight', '0.01') + input('bite', '1') + input('brakeBias', '0.1') +
        input('lfPsi', '0.1') + input('rfPsi', '0.1') + input('lrPsi', '0.1') + input('rrPsi', '0.1') + input('rideHeight', '0.01') +
      '</div>' +
      '<div class="mrt-recommend-actions">' +
        '<button id="mrtBuildPlan" class="primary" type="button">Build Specific Change Plan</button>' +
        '<button id="mrtCopyPlan" class="ghost mrt-copy-button" type="button" hidden>Copy Plan</button>' +
      '</div>' +
      '<div id="mrtRecommendationPlan" class="mrt-plan" aria-live="polite"></div>' +
    '</section>';
  }

  function ensurePage() {
    var main = document.querySelector('#appView main') || document.querySelector('main');
    if (!main) return null;
    var page = document.getElementById('toolsPage');
    if (!page) {
      page = document.createElement('section');
      page.id = 'toolsPage';
      page.className = 'page';
      main.appendChild(page);
    }
    var old = page.querySelector('[data-recommended-changes]');
    if (old) old.remove();
    var heading = page.querySelector('.page-heading');
    if (!heading) {
      page.insertAdjacentHTML('afterbegin', '<div class="page-heading"><div><p class="eyebrow">TRACKSIDE HELP</p><h2>Tools</h2></div></div>');
      heading = page.querySelector('.page-heading');
    }
    heading.insertAdjacentHTML('afterend', panelMarkup());
    return page;
  }

  function openPage(pageName) {
    document.querySelectorAll('.page').forEach(function (page) {
      page.classList.toggle('active', page.id === pageName + 'Page');
    });
    document.querySelectorAll('.nav-btn').forEach(function (button) {
      button.classList.toggle('active', button.getAttribute('data-page') === pageName);
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function ensureNavigation() {
    var nav = document.querySelector('.bottom-nav');
    if (!nav) return;
    var button = nav.querySelector('[data-page="tools"]');
    if (!button) {
      button = document.createElement('button');
      button.className = 'nav-btn';
      button.type = 'button';
      button.setAttribute('data-page', 'tools');
      button.innerHTML = '<span>🧰</span>Tools';
      nav.appendChild(button);
    }
    if (!button.dataset.mrtBound) {
      button.dataset.mrtBound = 'true';
      button.addEventListener('click', function () { openPage('tools'); });
    }
  }

  function readNumber(name) {
    var node = document.getElementById(fields[name].id);
    if (!node || String(node.value).trim() === '') return null;
    var number = Number(node.value);
    return Number.isFinite(number) ? number : null;
  }

  function format(number, digits) {
    return Number(number).toFixed(digits);
  }

  function exactText(change) {
    var current = readNumber(change.field);
    var direction = change.delta > 0 ? 'increase' : 'decrease';
    var amount = format(Math.abs(change.delta), change.digits) + ' ' + change.unit;
    if (current == null) return change.action + ' by ' + amount + '.';
    var target = current + change.delta;
    return change.action + ' from ' + format(current, change.digits) + ' to ' + format(target, change.digits) + ' ' + change.unit + '.';
  }

  function saveState() {
    var values = { problem: document.getElementById('mrtHandlingProblem').value, baselines: {} };
    document.querySelectorAll('[data-mrt-baseline]').forEach(function (node) {
      values.baselines[node.getAttribute('data-mrt-baseline')] = node.value;
    });
    try { localStorage.setItem(STORE_KEY, JSON.stringify(values)); } catch (_) {}
  }

  function restoreState() {
    try {
      var values = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
      if (values.problem && problems[values.problem]) document.getElementById('mrtHandlingProblem').value = values.problem;
      Object.keys(values.baselines || {}).forEach(function (name) {
        var field = fields[name];
        var node = field && document.getElementById(field.id);
        if (node) node.value = values.baselines[name];
      });
    } catch (_) {}
  }

  function buildPlan() {
    var key = document.getElementById('mrtHandlingProblem').value;
    var output = document.getElementById('mrtRecommendationPlan');
    var copy = document.getElementById('mrtCopyPlan');
    if (!key || !problems[key]) {
      output.innerHTML = '<div class="mrt-plan-summary">Choose a handling problem first.</div>';
      copy.hidden = true;
      return;
    }
    saveState();
    var problem = problems[key];
    var cards = problem.changes.map(function (change, index) {
      return '<li class="mrt-change-card">' +
        '<span class="mrt-step">' + (index === 0 ? 'TRY FIRST' : index === 1 ? 'ONLY IF NEEDED NEXT' : 'THIRD TEST') + '</span>' +
        '<strong>' + change.action + '</strong>' +
        '<p class="mrt-exact">' + exactText(change) + '</p>' +
        '<p>' + change.why + '</p>' +
      '</li>';
    }).join('');
    output.innerHTML = '<div class="mrt-plan-summary"><strong>' + problem.label + ':</strong> ' + problem.summary + '</div>' +
      '<ol class="mrt-change-list">' + cards + '</ol>' +
      '<p class="mrt-safety-note"><strong>Before testing:</strong> Record the baseline, make only one listed change, tighten and mark every adjusted fastener, verify wheel/tire clearance, and follow the chassis, shock, spring, tire, and wheel manufacturers’ limits. Pressure targets are hot readings. If the car becomes less predictable, return to the baseline.</p>';
    copy.hidden = false;
  }

  function plainPlanText() {
    var key = document.getElementById('mrtHandlingProblem').value;
    if (!key || !problems[key]) return '';
    var problem = problems[key];
    var lines = ['My Race Tracker — ' + problem.label, problem.summary, ''];
    problem.changes.forEach(function (change, index) {
      lines.push((index + 1) + '. ' + exactText(change) + ' ' + change.why);
    });
    lines.push('', 'Change one item at a time. Record the baseline and follow all component manufacturer limits.');
    return lines.join('\n');
  }

  function copyPlan() {
    var text = plainPlanText();
    if (!text) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        document.getElementById('mrtCopyPlan').textContent = 'Copied';
        setTimeout(function () { document.getElementById('mrtCopyPlan').textContent = 'Copy Plan'; }, 1400);
      }).catch(function () {});
    }
  }

  function bind() {
    var page = ensurePage();
    ensureNavigation();
    if (!page || page.dataset.mrtRecommendationsBound) return;
    page.dataset.mrtRecommendationsBound = 'true';
    restoreState();
    document.getElementById('mrtBuildPlan').addEventListener('click', buildPlan);
    document.getElementById('mrtCopyPlan').addEventListener('click', copyPlan);
    document.getElementById('mrtHandlingProblem').addEventListener('change', function () { saveState(); buildPlan(); });
    page.addEventListener('input', function (event) {
      if (event.target.matches('[data-mrt-baseline]')) saveState();
    });
    if (document.getElementById('mrtHandlingProblem').value) buildPlan();
  }

  window.MyRaceTrackerRecommendedChanges = { version: VERSION, problems: problems, open: function () { openPage('tools'); } };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind);
  else bind();
})();
