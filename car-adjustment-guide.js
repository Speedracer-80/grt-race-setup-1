/* My Race Tracker — Car-Specific Adjustment Guide v3.3.0
 * Four chassis guides, ten handling conditions per chassis, four concrete
 * starting-point changes per condition. No brake-bias or adjustable-shock advice.
 */
(function () {
  'use strict';

  var VERSION = '3.3.0';
  var MAP_KEY = 'morris-racing-guide-car-map-v1';

  var chassis = {
    grt3: {
      name: 'GRT Three-Link Late Model',
      short: 'GRT Three-Link',
      note: 'Three-link starting points. Spring-adjuster, stagger, tire-pressure, J-bar and rear-steer changes are separated so you can test one change at a time.',
      specialLooseEntry: 'Lower the J-bar 1 hole on the frame side to add rear side bite.',
      specialTightEntry: 'Raise the J-bar 1 hole on the frame side to free the car through entry and center.',
      specialLooseCenter: 'Shorten the right trailing arm adjustment by one small indexed step to reduce rear steer; re-square the rear end.',
      specialTightCenter: 'Add one small indexed step of right-side rear steer; re-square and check pinion angle.',
      specialDrive: 'Lower the J-bar 1 hole on the frame side if the car still skates across the slick surface.',
      specialPush: 'Raise the J-bar 1 hole on the frame side if the car stays planted but will not rotate.',
      rough: 'Return any aggressive rear-steer setting one indexed step toward baseline and verify all rod ends move freely.',
      slick: 'Lower the J-bar 1 hole on the frame side, then retest before making another change.'
    },
    metric: {
      name: 'Metric Factory Stock',
      short: 'Metric Factory Stock',
      note: 'Factory-stock guide. Spring changes use only the left-rear and right-rear spring adjusters. Front springs and shocks are treated as non-adjustable.',
      specialLooseEntry: 'Add 1/2 round to the LR rear spring adjuster; do not adjust a front spring.',
      specialTightEntry: 'Remove 1/2 round from the LR rear spring adjuster; do not adjust a front spring.',
      specialLooseCenter: 'Add 1/2 round to the LR rear spring adjuster and re-scale the car.',
      specialTightCenter: 'Remove 1/2 round from the LR rear spring adjuster and re-scale the car.',
      specialDrive: 'Add 1/2 round to the LR rear spring adjuster to increase bite; re-scale after settling the car.',
      specialPush: 'Remove 1/2 round from the LR rear spring adjuster to reduce excess bite/cross.',
      rough: 'Back each rear spring adjuster off 1/4 round only if ride height and class rules permit; settle and re-scale.',
      slick: 'Add 1/2 round to the LR rear spring adjuster; use only rear spring adjusters on this car.'
    },
    four4: {
      name: 'Four-Link Dirt Late Model',
      short: 'Four-Link Late Model',
      note: 'Four-link starting points. Make bar-angle or indexing changes in one small step, then recheck rear-end square, birdcage travel and driveline clearance.',
      specialLooseEntry: 'Lower the right-rear upper bar 1 hole at the chassis to calm entry rear steer.',
      specialTightEntry: 'Raise the right-rear upper bar 1 hole at the chassis to add entry rotation.',
      specialLooseCenter: 'Lower the right-rear upper bar 1 hole at the chassis, then verify rear-end square.',
      specialTightCenter: 'Raise the right-rear upper bar 1 hole at the chassis, then verify rear-end square.',
      specialDrive: 'Raise the left-rear upper bar 1 hole at the chassis for more indexed drive; verify chain and limiter travel.',
      specialPush: 'Lower the left-rear upper bar 1 hole at the chassis to reduce excessive hike-up/drive.',
      rough: 'Lower both upper bars 1 hole at the chassis to soften indexing response; verify travel before running.',
      slick: 'Raise the left-rear upper bar 1 hole at the chassis only after the tire and bite changes are tested.'
    },
    crown: {
      name: 'Crown Vic Factory Stock',
      short: 'Crown Vic Factory Stock',
      note: 'Factory-stock guide. Use only the rear spring adjusters for spring-load changes. Shocks are non-adjustable—inspect or replace a damaged unit.',
      specialLooseEntry: 'Add 1/2 round to the LR rear spring adjuster; leave both front springs alone.',
      specialTightEntry: 'Remove 1/2 round from the LR rear spring adjuster; leave both front springs alone.',
      specialLooseCenter: 'Add 1/2 round to the LR rear spring adjuster and re-scale.',
      specialTightCenter: 'Remove 1/2 round from the LR rear spring adjuster and re-scale.',
      specialDrive: 'Add 1/2 round to the LR rear spring adjuster for more bite; re-scale.',
      specialPush: 'Remove 1/2 round from the LR rear spring adjuster to reduce bite/cross; re-scale.',
      rough: 'Remove 1/4 round from both rear spring adjusters only if minimum ride height remains legal; re-scale.',
      slick: 'Add 1/2 round to the LR rear spring adjuster; make no front spring-adjuster change.'
    }
  };

  function chartFor(c) {
    return [
      {
        condition: 'Loose on entry', goal: 'Add entry stability',
        actions: [
          'Reduce rear stagger by 1/4 in. (example: 3.50 to 3.25 in.).',
          'Add 1/2 round to the LR spring adjuster to add cross/bite; settle and re-scale.',
          'Lower RR cold pressure by 0.5 psi, staying within the tire maker’s range.',
          c.specialLooseEntry
        ]
      },
      {
        condition: 'Tight on entry', goal: 'Help the car rotate into the corner',
        actions: [
          'Increase rear stagger by 1/4 in. (example: 3.00 to 3.25 in.).',
          'Remove 1/2 round from the LR spring adjuster to reduce cross/bite; settle and re-scale.',
          'Add 0.5 psi to RR cold pressure, staying within the tire maker’s range.',
          c.specialTightEntry
        ]
      },
      {
        condition: 'Loose in the center', goal: 'Add middle grip and side bite',
        actions: [
          'Reduce rear stagger by 1/4 in.; confirm tire growth before changing again.',
          'Add 1/2 round to the LR spring adjuster, then settle and re-scale.',
          'Lower both rear cold pressures by 0.5 psi if temperatures and tire limits allow.',
          c.specialLooseCenter
        ]
      },
      {
        condition: 'Tight in the center', goal: 'Free the car through the middle',
        actions: [
          'Increase rear stagger by 1/4 in.',
          'Remove 1/2 round from the LR spring adjuster, then settle and re-scale.',
          'Add 0.5 psi to RR cold pressure within the tire maker’s range.',
          c.specialTightCenter
        ]
      },
      {
        condition: 'Loose coming off', goal: 'Add forward bite without binding the car',
        actions: [
          'Add 1/2 round to the LR spring adjuster to increase bite/cross; re-scale.',
          'Reduce rear stagger by 1/4 in.',
          'Lower LR and RR cold pressures by 0.5 psi if tire temperatures support it.',
          c.specialDrive
        ]
      },
      {
        condition: 'Tight coming off', goal: 'Reduce throttle push',
        actions: [
          'Remove 1/2 round from the LR spring adjuster to reduce bite/cross; re-scale.',
          'Increase rear stagger by 1/4 in.',
          'Add 0.5 psi to RR cold pressure within the approved range.',
          c.specialPush
        ]
      },
      {
        condition: 'Not enough forward bite', goal: 'Make the rear tires drive forward',
        actions: [
          'Add 1/2 round to the LR spring adjuster; settle the suspension and verify bite/cross on the scales.',
          'As an alternative, remove 1/2 round from the RR spring adjuster; do not do both changes at once.',
          'Reduce rear stagger by 1/4 in.',
          c.specialDrive
        ]
      },
      {
        condition: 'Too much bite / pushes on throttle', goal: 'Let the car rotate under power',
        actions: [
          'Remove 1/2 round from the LR spring adjuster; settle and re-scale.',
          'As an alternative, add 1/2 round to the RR spring adjuster; do not do both changes at once.',
          'Increase rear stagger by 1/4 in.',
          c.specialPush
        ]
      },
      {
        condition: 'Rough track / car skips', goal: 'Keep all four tires in contact',
        actions: [
          'Lower each tire’s cold pressure by 0.5 psi only if load, temperature and tire limits permit.',
          'Reduce rear stagger by 1/4 in. if the car snaps loose over bumps.',
          'Inspect every non-adjustable shock for leaks, bent shafts or binding; replace a damaged unit.',
          c.rough
        ]
      },
      {
        condition: 'Dry slick / needs side bite', goal: 'Add controllable lateral grip',
        actions: [
          'Reduce rear stagger by 1/4 in.',
          'Add 1/2 round to the LR spring adjuster; settle and re-scale to confirm bite/cross.',
          'Lower both rear cold pressures by 0.5 psi when tire temperatures and limits allow.',
          c.slick
        ]
      }
    ];
  }

  Object.keys(chassis).forEach(function (key) { chassis[key].conditions = chartFor(chassis[key]); });

  function el(id) { return document.getElementById(id); }
  function clean(value) { return String(value == null ? '' : value).replace(/\s+/g, ' ').trim(); }
  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (char) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char];
    });
  }

  function readMap() {
    try { return JSON.parse(localStorage.getItem(MAP_KEY) || '{}') || {}; }
    catch (_) { return {}; }
  }
  function saveMap(map) {
    try { localStorage.setItem(MAP_KEY, JSON.stringify(map)); } catch (_) {}
  }

  function inferChassis(label) {
    var text = clean(label).toLowerCase();
    if (/crown|vic/.test(text)) return 'crown';
    if (/metric|factory stock|street stock/.test(text)) return 'metric';
    if (/four[- ]?link|4[- ]?link/.test(text)) return 'four4';
    if (/grt|three[- ]?link|3[- ]?link/.test(text)) return 'grt3';
    return '';
  }

  function syncCars() {
    var appCar = el('carSelect');
    var guideCar = el('guideCarSelect');
    if (!appCar || !guideCar) return;
    var selected = guideCar.value || appCar.value;
    var options = Array.prototype.map.call(appCar.options, function (option) {
      return '<option value="' + escapeHtml(option.value) + '">' + escapeHtml(option.textContent) + '</option>';
    }).join('');
    if (guideCar.innerHTML !== options) guideCar.innerHTML = options;
    if (Array.prototype.some.call(guideCar.options, function (option) { return option.value === selected; })) guideCar.value = selected;
    else guideCar.value = appCar.value || '';
    syncMappedGuide();
  }

  function syncMappedGuide() {
    var guideCar = el('guideCarSelect');
    var guideType = el('guideChassisSelect');
    if (!guideCar || !guideType) return;
    var map = readMap();
    var selectedLabel = guideCar.options[guideCar.selectedIndex] ? guideCar.options[guideCar.selectedIndex].textContent : '';
    var mapped = guideCar.value && map[guideCar.value];
    var inferred = inferChassis(selectedLabel);
    if (mapped && chassis[mapped]) guideType.value = mapped;
    else if (inferred) guideType.value = inferred;
    render();
  }

  function scaleRows(key) {
    var stock = key === 'metric' || key === 'crown';
    return [
      ['Increase bite / cross', 'Add 1/2 round to LR', 'Alternative: remove 1/2 round from RR. Settle and re-scale.'],
      ['Decrease bite / cross', 'Remove 1/2 round from LR', 'Alternative: add 1/2 round to RR. Settle and re-scale.'],
      ['More forward bite', 'Increase bite/cross in 1/2-round steps', 'Then reduce rear stagger 1/4 in. if needed.'],
      ['More rotation', 'Decrease bite/cross in 1/2-round steps', 'Then increase rear stagger 1/4 in. if needed.']
    ].map(function (row) {
      var action = row[1] + (stock ? ' rear spring adjuster only' : ' spring adjuster');
      return '<tr><th scope="row">' + row[0] + '</th><td>' + action + '</td><td>' + row[2] + '</td></tr>';
    }).join('');
  }

  function render() {
    var guideType = el('guideChassisSelect');
    var output = el('adjustmentGuideOutput');
    var filter = el('guideConditionFilter');
    if (!guideType || !output) return;
    var key = chassis[guideType.value] ? guideType.value : 'grt3';
    var data = chassis[key];
    var query = clean(filter && filter.value).toLowerCase();
    var carSelect = el('guideCarSelect');
    var carLabel = carSelect && carSelect.value && carSelect.options[carSelect.selectedIndex] ? clean(carSelect.options[carSelect.selectedIndex].textContent) : 'No car profile selected';
    var conditions = data.conditions.filter(function (item) {
      return !query || (item.condition + ' ' + item.goal + ' ' + item.actions.join(' ')).toLowerCase().indexOf(query) >= 0;
    });

    output.innerHTML =
      '<section class="guide-summary" aria-labelledby="guideSelectionHeading">' +
        '<p class="eyebrow">SELECTED CAR</p>' +
        '<h3 id="guideSelectionHeading">' + escapeHtml(carLabel) + '</h3>' +
        '<p><strong>Guide:</strong> ' + escapeHtml(data.name) + '</p>' +
        '<p>' + escapeHtml(data.note) + '</p>' +
      '</section>' +
      '<section class="guide-scale-card" aria-labelledby="scaleQuickHeading">' +
        '<div class="section-title"><h3 id="scaleQuickHeading">Bite &amp; crossweight quick reference</h3><span>Start with 1/2-round changes</span></div>' +
        '<div class="guide-table-wrap"><table class="guide-table"><thead><tr><th>Goal</th><th>Specific change</th><th>Verify</th></tr></thead><tbody>' + scaleRows(key) + '</tbody></table></div>' +
      '</section>' +
      '<div class="guide-result-bar"><strong>' + conditions.length + ' handling condition' + (conditions.length === 1 ? '' : 's') + '</strong><span>Test one change at a time.</span></div>' +
      '<div class="guide-condition-grid">' + conditions.map(function (item, index) {
        return '<article class="guide-condition-card">' +
          '<div class="guide-condition-head"><span>' + (index + 1) + '</span><div><h3>' + escapeHtml(item.condition) + '</h3><p>' + escapeHtml(item.goal) + '</p></div></div>' +
          '<ol>' + item.actions.map(function (action) { return '<li>' + escapeHtml(action) + '</li>'; }).join('') + '</ol>' +
        '</article>';
      }).join('') + '</div>' +
      (conditions.length ? '' : '<p class="guide-empty">No condition matched that search. Clear the search to show all ten.</p>') +
      '<aside class="guide-caution"><strong>Race-night check:</strong> Make one change at a time, record the before/after setup, settle the suspension, recheck tire pressures and re-scale after any spring-adjuster change. Confirm chassis-builder, tire-manufacturer, track and class rules before use. All shocks in these guides are non-adjustable.</aside>';
  }

  function saveSelection() {
    var guideCar = el('guideCarSelect');
    var guideType = el('guideChassisSelect');
    if (guideCar && guideCar.value && guideType && chassis[guideType.value]) {
      var map = readMap();
      map[guideCar.value] = guideType.value;
      saveMap(map);
    }
    render();
  }

  function install() {
    if (!el('toolsPage') || !el('guideChassisSelect')) return;
    var appCar = el('carSelect');
    var guideCar = el('guideCarSelect');
    var guideType = el('guideChassisSelect');
    var filter = el('guideConditionFilter');
    var clear = el('clearGuideFilter');

    guideType.innerHTML = Object.keys(chassis).map(function (key) {
      return '<option value="' + key + '">' + escapeHtml(chassis[key].name) + '</option>';
    }).join('');

    if (guideCar) guideCar.addEventListener('change', syncMappedGuide);
    guideType.addEventListener('change', saveSelection);
    if (filter) filter.addEventListener('input', render);
    if (clear) clear.addEventListener('click', function () { if (filter) filter.value = ''; render(); if (filter) filter.focus(); });
    if (appCar) appCar.addEventListener('change', function () {
      if (guideCar) guideCar.value = appCar.value;
      syncMappedGuide();
    });
    document.querySelectorAll('[data-page="tools"]').forEach(function (button) { button.addEventListener('click', syncCars); });

    syncCars();
    var observer = new MutationObserver(function () { syncCars(); });
    if (appCar) observer.observe(appCar, { childList: true });
  }

  window.MorrisAdjustmentGuide = {
    version: VERSION,
    refresh: syncCars,
    render: render,
    chassis: Object.keys(chassis).map(function (key) { return { key: key, name: chassis[key].name }; })
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install);
  else install();
})();
