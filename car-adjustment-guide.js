/* My Race Tracker — Car-Specific Adjustment Guide v3.2.0
 * Action-only charts for four chassis types.
 * All dampers are treated as non-adjustable. Factory-stock cars use rear
 * spring adjusters only. Scale changes are written as actual rounds/turns.
 */
(function () {
  'use strict';

  var VERSION = '3.2.0';
  var STORE_KEY = 'morris_racing_adjustment_guide_chassis_v2';

  function row(condition, changes) {
    return { condition: condition, changes: changes };
  }

  var GUIDES = {
    grt: {
      label: 'GRT Three-Link Late Model',
      subtitle: 'Three-link with lift-bar spring and fixed, non-adjustable dampers',
      constraint: 'Use the LR/RR spring adjusters for scale changes. The lift-bar damper and all corner dampers are non-adjustable: inspect for leaks, binding, topping, or bottoming only.',
      scale: [
        ['Add bite / add cross', 'Add 1/2 round to the LR spring adjuster OR remove 1/2 round from the RR. Roll the car, settle it, and re-scale.'],
        ['Remove bite / remove cross', 'Remove 1/2 round from the LR spring adjuster OR add 1/2 round to the RR. Roll the car, settle it, and re-scale.'],
        ['Raise rear without changing cross much', 'Add the same 1/2 round to both LR and RR, then reset rear ride height and re-scale.'],
        ['Lower rear without changing cross much', 'Remove the same 1/2 round from both LR and RR, then verify travel and re-scale.']
      ],
      rows: [
        row('Tight entering', [
          'Remove 1/2 round from the LR spring adjuster; re-scale before changing anything else.',
          'If cross is already on target, add 1/4 in. rear stagger instead.',
          'Add 1/2 psi to the RR tire and leave the other three pressures unchanged.',
          'If still tight, raise the J-bar frame-side mount 1 hole; verify driveshaft and suspension clearance.'
        ]),
        row('Loose entering', [
          'Add 1/2 round to the LR spring adjuster; re-scale before changing anything else.',
          'If cross is already on target, remove 1/4 in. rear stagger instead.',
          'Remove 1/2 psi from the RR tire and leave the other three pressures unchanged.',
          'If still loose, lower the J-bar frame-side mount 1 hole and verify lateral clearance.'
        ]),
        row('Tight in the middle', [
          'Remove 1/2 round from the LR spring adjuster OR add 1/2 round to the RR; re-scale.',
          'Add 1/4 in. rear stagger.',
          'Add 1/4 in. front stagger.',
          'Raise the J-bar frame-side mount 1 hole only after the scale and stagger tests.'
        ]),
        row('Loose in the middle', [
          'Add 1/2 round to the LR spring adjuster OR remove 1/2 round from the RR; re-scale.',
          'Remove 1/4 in. rear stagger.',
          'Remove 1/4 in. front stagger.',
          'Lower the J-bar frame-side mount 1 hole only after the scale and stagger tests.'
        ]),
        row('Tight exiting', [
          'Remove 1/2 round from the LR spring adjuster and re-scale.',
          'Add 1/4 in. rear stagger.',
          'Add 1/2 psi to the RR tire.',
          'If the car is hiking excessively, remove 1/2 round of lift-bar spring preload and mark the original setting.'
        ]),
        row('Loose exiting', [
          'Add 1/2 round to the LR spring adjuster and re-scale.',
          'Remove 1/4 in. rear stagger.',
          'Remove 1/2 psi from the RR tire.',
          'If lift-bar travel is abrupt, add 1/2 round of lift-bar spring preload; do not alter the fixed damper.'
        ]),
        row('No forward bite', [
          'Add 1/2 round to the LR spring adjuster OR remove 1/2 round from the RR; re-scale and record bite.',
          'Remove 1/4 in. rear stagger.',
          'Remove 1/2 psi from both rear tires, staying within the tire maker’s minimum.',
          'Check lift-bar spring preload and travel marks; change preload only 1/2 round at a time.'
        ]),
        row('No side bite', [
          'Lower the J-bar frame-side mount 1 hole.',
          'Remove 1/4 in. rear stagger.',
          'Remove 1/2 psi from both rear tires, staying within the tire maker’s minimum.',
          'If scale readings show excessive cross, remove 1/2 round from LR and re-scale.'
        ]),
        row('Wheelspin', [
          'Add 1/2 round to the LR spring adjuster and re-scale.',
          'Remove 1/4 in. rear stagger.',
          'Remove 1/2 psi from both rear tires, staying within the tire maker’s minimum.',
          'Inspect the fixed lift-bar and rear dampers for leaks, binding, or travel-limit contact; replace or revalve off the car if needed.'
        ]),
        row('Rough track / bouncing', [
          'Add 1/2 round to both rear adjusters if more rear ride height and travel clearance are needed; re-scale.',
          'Remove 1/2 psi from all four tires, staying above the tire maker’s minimum.',
          'Reduce rear spring rate one available step only if travel remains adequate.',
          'Inspect every fixed damper and suspension travel mark; replace a damaged or incorrectly valved unit instead of trying to tune it at the track.'
        ])
      ]
    },

    metric: {
      label: 'Metric Factory Stock',
      subtitle: 'Rear spring adjusters only; fixed, non-adjustable dampers',
      constraint: 'Only the rear springs have adjusters. Never call for rounds at LF or RF. Front spring changes require replacing the spring, if class rules allow. All dampers are non-adjustable.',
      scale: [
        ['Add bite / add cross', 'Add 1/2 round to the LR rear-spring adjuster OR remove 1/2 round from the RR. Settle and re-scale.'],
        ['Remove bite / remove cross', 'Remove 1/2 round from the LR rear-spring adjuster OR add 1/2 round to the RR. Settle and re-scale.'],
        ['Raise rear evenly', 'Add the same 1/2 round to both rear spring adjusters, then re-scale.'],
        ['Lower rear evenly', 'Remove the same 1/2 round from both rear spring adjusters, then check axle and tire clearance.']
      ],
      rows: [
        row('Tight entering', [
          'Remove 1/2 round from the LR rear-spring adjuster; re-scale.',
          'Add 1/4 in. rear stagger.',
          'Add 1/4 in. front stagger.',
          'Add 1/2 psi to the RR tire.'
        ]),
        row('Loose entering', [
          'Add 1/2 round to the LR rear-spring adjuster; re-scale.',
          'Remove 1/4 in. rear stagger.',
          'Remove 1/4 in. front stagger.',
          'Remove 1/2 psi from the RR tire.'
        ]),
        row('Tight in the middle', [
          'Remove 1/2 round from LR OR add 1/2 round to RR; use rear adjusters only, then re-scale.',
          'Add 1/4 in. rear stagger.',
          'Add 1/2 psi to the RR tire.',
          'If rules allow, replace the RF spring with the next softer available rate; there is no RF adjuster.'
        ]),
        row('Loose in the middle', [
          'Add 1/2 round to LR OR remove 1/2 round from RR; use rear adjusters only, then re-scale.',
          'Remove 1/4 in. rear stagger.',
          'Remove 1/2 psi from the RR tire.',
          'If rules allow, replace the RF spring with the next stiffer available rate; there is no RF adjuster.'
        ]),
        row('Tight exiting', [
          'Remove 1/2 round from the LR rear-spring adjuster and re-scale.',
          'Add 1/4 in. rear stagger.',
          'Add 1/2 psi to the RR tire.',
          'If rules allow, replace the LR spring with the next softer available rear spring.'
        ]),
        row('Loose exiting', [
          'Add 1/2 round to the LR rear-spring adjuster and re-scale.',
          'Remove 1/4 in. rear stagger.',
          'Remove 1/2 psi from the RR tire.',
          'If rules allow, replace the LR spring with the next stiffer available rear spring.'
        ]),
        row('No forward bite', [
          'Add 1/2 round to LR OR remove 1/2 round from RR; use rear adjusters only, then re-scale and record bite.',
          'Remove 1/4 in. rear stagger.',
          'Remove 1/2 psi from both rear tires, staying within the tire maker’s minimum.',
          'If rules allow, replace the LR rear spring with the next softer available rate; do not turn a front spring.'
        ]),
        row('No side bite', [
          'Remove 1/4 in. rear stagger.',
          'Remove 1/2 psi from both rear tires, staying within the tire maker’s minimum.',
          'If cross is high, remove 1/2 round from the LR rear adjuster and re-scale.',
          'If rules allow, replace both rear springs with the next softer matched pair; keep the same rear ride heights.'
        ]),
        row('Wheelspin', [
          'Add 1/2 round to the LR rear-spring adjuster and re-scale.',
          'Remove 1/4 in. rear stagger.',
          'Remove 1/2 psi from both rear tires, staying within the tire maker’s minimum.',
          'Inspect the fixed rear dampers for leaks, binding, topping, or bottoming; replace or revalve off the car if needed.'
        ]),
        row('Rough track / bouncing', [
          'Add 1/2 round to both rear spring adjusters for additional rear clearance; re-scale.',
          'Remove 1/2 psi from all four tires, staying above the tire maker’s minimum.',
          'If rules allow, replace both rear springs with the next softer matched pair.',
          'Inspect all fixed dampers and travel marks; replace a damaged or incorrectly valved unit rather than trying to adjust it.'
        ])
      ]
    },

    fourlink: {
      label: 'Four-Link Dirt Late Model',
      subtitle: 'Four-link rear suspension with fixed, non-adjustable dampers',
      constraint: 'Use spring adjusters, stagger, tire pressure, J-bar, and four-link mounting holes. All dampers are non-adjustable: inspect travel and condition only.',
      scale: [
        ['Add bite / add cross', 'Add 1/2 round to the LR spring adjuster OR remove 1/2 round from the RR. Settle and re-scale.'],
        ['Remove bite / remove cross', 'Remove 1/2 round from the LR spring adjuster OR add 1/2 round to the RR. Settle and re-scale.'],
        ['Raise rear evenly', 'Add the same 1/2 round to LR and RR; reset rear ride heights and re-scale.'],
        ['Lower rear evenly', 'Remove the same 1/2 round from LR and RR; verify droop and under-car clearance.']
      ],
      rows: [
        row('Tight entering', [
          'Remove 1/2 round from the LR spring adjuster; re-scale.',
          'Add 1/4 in. rear stagger.',
          'Add 1/4 in. front stagger.',
          'Raise the J-bar frame-side mount 1 hole after the scale and stagger tests.'
        ]),
        row('Loose entering', [
          'Add 1/2 round to the LR spring adjuster; re-scale.',
          'Remove 1/4 in. rear stagger.',
          'Remove 1/4 in. front stagger.',
          'Lower the J-bar frame-side mount 1 hole after the scale and stagger tests.'
        ]),
        row('Tight in the middle', [
          'Remove 1/2 round from LR OR add 1/2 round to RR; re-scale.',
          'Add 1/4 in. rear stagger.',
          'Add 1/2 psi to the RR tire.',
          'Move the LR upper bar down 1 chassis hole, then check indexing and clearance through full travel.'
        ]),
        row('Loose in the middle', [
          'Add 1/2 round to LR OR remove 1/2 round from RR; re-scale.',
          'Remove 1/4 in. rear stagger.',
          'Remove 1/2 psi from the RR tire.',
          'Move the LR upper bar up 1 chassis hole, then check indexing and clearance through full travel.'
        ]),
        row('Tight exiting', [
          'Remove 1/2 round from the LR spring adjuster and re-scale.',
          'Add 1/4 in. rear stagger.',
          'Add 1/2 psi to the RR tire.',
          'Move the LR upper bar down 1 chassis hole; verify the birdcage does not bind.'
        ]),
        row('Loose exiting', [
          'Add 1/2 round to the LR spring adjuster and re-scale.',
          'Remove 1/4 in. rear stagger.',
          'Remove 1/2 psi from the RR tire.',
          'Move the LR upper bar up 1 chassis hole; verify the birdcage does not bind.'
        ]),
        row('No forward bite', [
          'Add 1/2 round to LR OR remove 1/2 round from RR; re-scale and record bite.',
          'Remove 1/4 in. rear stagger.',
          'Remove 1/2 psi from both rear tires, staying within the tire maker’s minimum.',
          'Move the LR upper bar up 1 chassis hole and verify indexing, driveshaft, and birdcage clearance.'
        ]),
        row('No side bite', [
          'Lower the J-bar frame-side mount 1 hole.',
          'Remove 1/4 in. rear stagger.',
          'Remove 1/2 psi from both rear tires, staying within the tire maker’s minimum.',
          'If scale readings show excessive cross, remove 1/2 round from LR and re-scale.'
        ]),
        row('Wheelspin', [
          'Add 1/2 round to the LR spring adjuster and re-scale.',
          'Remove 1/4 in. rear stagger.',
          'Remove 1/2 psi from both rear tires, staying within the tire maker’s minimum.',
          'Inspect fixed rear dampers, birdcages, and travel limits; replace or revalve a unit off the car if needed.'
        ]),
        row('Rough track / bouncing', [
          'Add 1/2 round to both rear adjusters if additional rear clearance is required; re-scale.',
          'Remove 1/2 psi from all four tires, staying above the tire maker’s minimum.',
          'Move the LR upper bar down 1 chassis hole to calm rear-steer response; verify clearance.',
          'Inspect every fixed damper and travel mark; replace a damaged or incorrectly valved unit instead of trying to tune it at the track.'
        ])
      ]
    },

    crownvic: {
      label: 'Crown Vic Factory Stock',
      subtitle: 'Rear spring adjusters only; stock-style geometry; fixed, non-adjustable dampers',
      constraint: 'Use rear spring adjusters only. Do not call for front spring rounds. Front rate changes require spring replacement, if rules allow. Keep stock-style rear geometry unless the class rulebook specifically permits a change.',
      scale: [
        ['Add bite / add cross', 'Add 1/2 round to the LR rear-spring adjuster OR remove 1/2 round from the RR. Settle and re-scale.'],
        ['Remove bite / remove cross', 'Remove 1/2 round from the LR rear-spring adjuster OR add 1/2 round to the RR. Settle and re-scale.'],
        ['Raise rear evenly', 'Add the same 1/2 round to both rear spring adjusters, then re-scale.'],
        ['Lower rear evenly', 'Remove the same 1/2 round from both rear spring adjusters, then verify axle, exhaust, and tire clearance.']
      ],
      rows: [
        row('Tight entering', [
          'Remove 1/2 round from the LR rear-spring adjuster; re-scale.',
          'Add 1/4 in. rear stagger.',
          'Add 1/4 in. front stagger.',
          'Add 1/2 psi to the RR tire.'
        ]),
        row('Loose entering', [
          'Add 1/2 round to the LR rear-spring adjuster; re-scale.',
          'Remove 1/4 in. rear stagger.',
          'Remove 1/4 in. front stagger.',
          'Remove 1/2 psi from the RR tire.'
        ]),
        row('Tight in the middle', [
          'Remove 1/2 round from LR OR add 1/2 round to RR; use rear adjusters only, then re-scale.',
          'Add 1/4 in. rear stagger.',
          'Add 1/2 psi to the RR tire.',
          'If rules allow, replace the RF spring with the next softer available rate; there is no front adjuster.'
        ]),
        row('Loose in the middle', [
          'Add 1/2 round to LR OR remove 1/2 round from RR; use rear adjusters only, then re-scale.',
          'Remove 1/4 in. rear stagger.',
          'Remove 1/2 psi from the RR tire.',
          'If rules allow, replace the RF spring with the next stiffer available rate; there is no front adjuster.'
        ]),
        row('Tight exiting', [
          'Remove 1/2 round from the LR rear-spring adjuster and re-scale.',
          'Add 1/4 in. rear stagger.',
          'Add 1/2 psi to the RR tire.',
          'If rules allow, replace the LR rear spring with the next softer available rate.'
        ]),
        row('Loose exiting', [
          'Add 1/2 round to the LR rear-spring adjuster and re-scale.',
          'Remove 1/4 in. rear stagger.',
          'Remove 1/2 psi from the RR tire.',
          'If rules allow, replace the LR rear spring with the next stiffer available rate.'
        ]),
        row('No forward bite', [
          'Add 1/2 round to LR OR remove 1/2 round from RR; use rear adjusters only, then re-scale and record bite.',
          'Remove 1/4 in. rear stagger.',
          'Remove 1/2 psi from both rear tires, staying within the tire maker’s minimum.',
          'If rules allow, replace the LR rear spring with the next softer available rate; do not turn a front spring.'
        ]),
        row('No side bite', [
          'Remove 1/4 in. rear stagger.',
          'Remove 1/2 psi from both rear tires, staying within the tire maker’s minimum.',
          'If cross is high, remove 1/2 round from the LR rear adjuster and re-scale.',
          'If rules allow, replace both rear springs with the next softer matched pair and reset rear ride height.'
        ]),
        row('Wheelspin', [
          'Add 1/2 round to the LR rear-spring adjuster and re-scale.',
          'Remove 1/4 in. rear stagger.',
          'Remove 1/2 psi from both rear tires, staying within the tire maker’s minimum.',
          'Inspect the fixed rear dampers and rear control-arm bushings for leaks, binding, or travel-limit contact.'
        ]),
        row('Rough track / bouncing', [
          'Add 1/2 round to both rear spring adjusters for additional rear clearance; re-scale.',
          'Remove 1/2 psi from all four tires, staying above the tire maker’s minimum.',
          'If rules allow, replace both rear springs with the next softer matched pair.',
          'Inspect all fixed dampers and suspension travel marks; replace a damaged or incorrectly valved unit rather than trying to adjust it.'
        ])
      ]
    }
  };

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function chassisFromText(text) {
    var value = String(text || '').toLowerCase();
    if (/crown\s*vic|victoria/.test(value)) return 'crownvic';
    if (/four[ -]?link|4[ -]?link/.test(value)) return 'fourlink';
    if (/metric|factory\s*stock|street\s*stock/.test(value)) return 'metric';
    if (/grt|three[ -]?link|3[ -]?link/.test(value)) return 'grt';
    return '';
  }

  function savedChassis() {
    try {
      var stored = localStorage.getItem(STORE_KEY);
      if (GUIDES[stored]) return stored;
    } catch (error) {}
    return '';
  }

  function selectedCarChassis() {
    var car = document.getElementById('carSelect');
    if (!car) return '';
    var option = car.options && car.selectedIndex >= 0 ? car.options[car.selectedIndex] : null;
    return chassisFromText((option ? option.textContent : '') + ' ' + (car.value || ''));
  }

  function optionsHtml(selected) {
    return Object.keys(GUIDES).map(function (key) {
      return '<option value="' + key + '"' + (key === selected ? ' selected' : '') + '>' + esc(GUIDES[key].label) + '</option>';
    }).join('');
  }

  function scaleHtml(guide) {
    return guide.scale.map(function (item) {
      return '<div class="car-guide-scale-card"><strong>' + esc(item[0]) + '</strong><span>' + esc(item[1]) + '</span></div>';
    }).join('');
  }

  function tableHtml(guide) {
    return '<div class="car-guide-table-wrap" tabindex="0" aria-label="Scrollable adjustment chart">' +
      '<table class="car-guide-table"><thead><tr><th scope="col">Handling condition</th><th scope="col">Specific changes — test one at a time, then record the result</th></tr></thead><tbody>' +
      guide.rows.map(function (item) {
        return '<tr><th scope="row">' + esc(item.condition) + '</th><td><ol>' + item.changes.map(function (change) {
          return '<li>' + esc(change) + '</li>';
        }).join('') + '</ol></td></tr>';
      }).join('') + '</tbody></table></div>';
  }

  function render(chassis) {
    if (!GUIDES[chassis]) chassis = 'grt';
    var guide = GUIDES[chassis];
    var root = document.getElementById('carAdjustmentGuide');
    if (!root) return;

    var select = document.getElementById('carGuideChassis');
    if (select && select.value !== chassis) select.value = chassis;

    var body = root.querySelector('[data-car-guide-body]');
    if (!body) return;
    body.innerHTML =
      '<section class="car-guide-summary" aria-labelledby="carGuideTitle">' +
        '<p class="car-guide-kicker">CAR-SPECIFIC CHART</p>' +
        '<h3 id="carGuideTitle">' + esc(guide.label) + '</h3>' +
        '<p class="car-guide-subtitle">' + esc(guide.subtitle) + '</p>' +
        '<div class="car-guide-rule"><strong>Hardware rule:</strong> ' + esc(guide.constraint) + '</div>' +
        '<div class="car-guide-method"><strong>Scale method:</strong> Bite = LR − RR. Cross = (RF + LR) ÷ total. Make one 1/2-round change, roll and settle the car, then re-scale; the pounds moved per round depend on spring and wheel rate.</div>' +
      '</section>' +
      '<section class="car-guide-scale" aria-label="Bite and cross adjustment directions">' + scaleHtml(guide) + '</section>' +
      tableHtml(guide) +
      '<p class="car-guide-footnote">Use these as test steps, not as changes to stack together. Confirm class rules, tire limits, ride heights, clearances, and fastener torque before driving.</p>';

    try { localStorage.setItem(STORE_KEY, chassis); } catch (error) {}
  }

  function showToolsPage() {
    document.querySelectorAll('.page').forEach(function (page) {
      page.classList.toggle('active', page.id === 'toolsPage');
    });
    document.querySelectorAll('.nav-btn').forEach(function (button) {
      button.classList.toggle('active', button.getAttribute('data-page') === 'tools');
    });
  }

  function ensureNavButton() {
    var nav = document.querySelector('.bottom-nav');
    if (!nav) return;
    var button = nav.querySelector('[data-page="tools"]');
    if (!button) {
      button = document.createElement('button');
      button.className = 'nav-btn';
      button.type = 'button';
      button.setAttribute('data-page', 'tools');
      button.innerHTML = '<span aria-hidden="true">📊</span>Tools';
      nav.insertBefore(button, nav.lastElementChild || null);
    }
    if (!button.getAttribute('data-car-guide-bound')) {
      button.setAttribute('data-car-guide-bound', 'true');
      button.addEventListener('click', showToolsPage);
    }
  }

  function ensureToolsPage() {
    var main = document.querySelector('#appView main, main');
    if (!main) return null;
    var page = document.getElementById('toolsPage');
    if (!page) {
      page = document.createElement('section');
      page.id = 'toolsPage';
      page.className = 'page';
      page.innerHTML = '<div class="page-heading"><div><p class="eyebrow">TRACKSIDE HELP</p><h2>Tools</h2></div></div>';
      main.appendChild(page);
    }
    return page;
  }

  function install() {
    ensureNavButton();
    var page = ensureToolsPage();
    if (!page) return;

    var root = document.getElementById('carAdjustmentGuide');
    if (!root) {
      root = document.createElement('section');
      root.id = 'carAdjustmentGuide';
      root.className = 'panel car-adjustment-guide';
      root.setAttribute('data-car-adjustment-guide', VERSION);
      page.appendChild(root);
    }

    var initial = selectedCarChassis() || savedChassis() || 'grt';
    root.setAttribute('data-car-adjustment-guide', VERSION);
    root.innerHTML =
      '<div class="car-guide-toolbar">' +
        '<label for="carGuideChassis"><span>Choose chassis</span><select id="carGuideChassis">' + optionsHtml(initial) + '</select></label>' +
        '<p>Every row gives actual direction and amount. Try one item at a time.</p>' +
      '</div>' +
      '<div data-car-guide-body></div>';

    var selector = document.getElementById('carGuideChassis');
    selector.addEventListener('change', function () { render(selector.value); });

    var carSelect = document.getElementById('carSelect');
    if (carSelect && !carSelect.getAttribute('data-car-guide-bound')) {
      carSelect.setAttribute('data-car-guide-bound', 'true');
      carSelect.addEventListener('change', function () {
        var matched = selectedCarChassis();
        if (matched) render(matched);
      });
    }

    render(initial);
  }

  window.MorrisCarAdjustmentGuide = {
    version: VERSION,
    guides: GUIDES,
    install: install,
    render: render
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', install, { once: true });
  } else {
    install();
  }
})();
