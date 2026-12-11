/* My Race Tracker — Compact Car Adjustment Guide v3.1.0
 * Action-only charts for four chassis types. No database changes required.
 */
(function () {
  'use strict';

  var STORAGE_KEY = 'myRaceTracker.adjustmentGuide.chassis';
  var CHASSIS = {
    grt: {
      label: 'GRT three-link',
      match: /\bgrt\b|three[ -]?link|3[ -]?link/i,
      rows: [
        ['Tight entering', 'Brake bias 1% rearward', 'Rear stagger +0.25 in', 'Bite -10 lb', 'LF rebound -1 click'],
        ['Loose entering', 'Brake bias 1% forward', 'Rear stagger -0.25 in', 'Bite +10 lb', 'RF rebound +1 click'],
        ['Tight in center', 'Rear stagger +0.25 in', 'Crossweight -0.5%', 'RF spring -25 lb/in', 'RF pressure -1 psi'],
        ['Loose in center', 'Rear stagger -0.25 in', 'Crossweight +0.5%', 'J-bar frame side -0.50 in', 'RR pressure -1 psi'],
        ['Tight on exit', 'Rear stagger +0.25 in', 'Bite -10 lb', 'LR pressure +1 psi', 'J-bar frame side +0.50 in'],
        ['Loose on exit', 'Rear stagger -0.25 in', 'Bite +10 lb', 'LR pressure -1 psi', 'J-bar frame side -0.50 in'],
        ['No forward bite', 'Rear stagger -0.25 in', 'Bite +10 lb', 'Rear pressures -1 psi', 'Lift-bar preload +0.25 turn'],
        ['Excess wheelspin', 'Rear pressures -1 psi', 'Bite +10 lb', 'Rear stagger -0.25 in', 'Lift-bar preload -0.25 turn'],
        ['No side bite', 'J-bar frame side -0.50 in', 'Rear stagger -0.25 in', 'Crossweight +0.5%', 'RR pressure -1 psi'],
        ['Bounces on rough track', 'Rear compression -1 click', 'Rear pressures -1 psi', 'Rear springs -25 lb/in', 'Ride height +0.25 in']
      ],
      foot: 'Lift-bar shock is non-adjustable: if it leaks, binds, tops out, or bottoms out, replace/revalve it—do not add click changes.'
    },
    metric: {
      label: 'Metric factory stock',
      match: /metric|monte carlo|malibu|metric chassis/i,
      rows: [
        ['Tight entering', 'Brake bias 1% rearward', 'Rear stagger +0.25 in', 'Crossweight -0.5%', 'LF pressure -1 psi'],
        ['Loose entering', 'Brake bias 1% forward', 'Rear stagger -0.25 in', 'Crossweight +0.5%', 'Rear pressures -1 psi'],
        ['Tight in center', 'Rear stagger +0.25 in', 'Crossweight -0.5%', 'RF spring -25 lb/in', 'RF pressure -1 psi'],
        ['Loose in center', 'Rear stagger -0.25 in', 'Crossweight +0.5%', 'RR spring -25 lb/in', 'RR pressure -1 psi'],
        ['Tight on exit', 'Rear stagger +0.25 in', 'Bite -10 lb', 'LR pressure +1 psi', 'RR spring +25 lb/in'],
        ['Loose on exit', 'Rear stagger -0.25 in', 'Bite +10 lb', 'LR pressure -1 psi', 'RR spring -25 lb/in'],
        ['No forward bite', 'Rear stagger -0.25 in', 'Bite +10 lb', 'Rear pressures -1 psi', 'LR spring -25 lb/in'],
        ['Excess wheelspin', 'Rear pressures -1 psi', 'Rear stagger -0.25 in', 'Bite +10 lb', 'Rear rebound +1 click'],
        ['No side bite', 'Rear pressures -1 psi', 'Crossweight +0.5%', 'Rear stagger -0.25 in', 'RR spring -25 lb/in'],
        ['Bounces on rough track', 'Compression -1 click', 'Tire pressures -1 psi', 'Springs -25 lb/in', 'Ride height +0.25 in']
      ],
      foot: 'Use stock mounting points unless the class rules specifically allow geometry changes.'
    },
    fourlink: {
      label: 'Four-link late model',
      match: /four[ -]?link|4[ -]?link|late model/i,
      rows: [
        ['Tight entering', 'Brake bias 1% rearward', 'Rear stagger +0.25 in', 'Crossweight -0.5%', 'LF rebound -1 click'],
        ['Loose entering', 'Brake bias 1% forward', 'Rear stagger -0.25 in', 'Crossweight +0.5%', 'RF rebound +1 click'],
        ['Tight in center', 'Rear stagger +0.25 in', 'Crossweight -0.5%', 'J-bar frame side +0.50 in', 'RF pressure -1 psi'],
        ['Loose in center', 'Rear stagger -0.25 in', 'Crossweight +0.5%', 'J-bar frame side -0.50 in', 'RR pressure -1 psi'],
        ['Tight on exit', 'Rear stagger +0.25 in', 'Bite -10 lb', 'LR upper bar down 1 hole', 'LR pressure +1 psi'],
        ['Loose on exit', 'Rear stagger -0.25 in', 'Bite +10 lb', 'LR upper bar up 1 hole', 'J-bar frame side -0.50 in'],
        ['No forward bite', 'Rear stagger -0.25 in', 'Bite +10 lb', 'LR upper bar up 1 hole', 'Rear compression -1 click'],
        ['Excess wheelspin', 'Rear pressures -1 psi', 'Bite +10 lb', 'LR upper bar up 1 hole', 'Rear stagger -0.25 in'],
        ['No side bite', 'J-bar frame side -0.50 in', 'Rear stagger -0.25 in', 'Crossweight +0.5%', 'RR pressure -1 psi'],
        ['Bounces on rough track', 'Rear compression -1 click', 'Rear upper bars down 1 hole', 'Rear springs -25 lb/in', 'Ride height +0.25 in']
      ],
      foot: 'After any four-link bar move, cycle the suspension and verify indexing, driveshaft clearance, brake-line clearance, and no bind.'
    },
    crownvic: {
      label: 'Crown Vic',
      match: /crown vic|crown victoria|p71|panther/i,
      rows: [
        ['Tight entering', 'Brake bias 1% rearward', 'Rear stagger +0.25 in', 'Crossweight -0.5%', 'RF pressure -1 psi'],
        ['Loose entering', 'Brake bias 1% forward', 'Rear stagger -0.25 in', 'Crossweight +0.5%', 'Rear pressures -1 psi'],
        ['Tight in center', 'Rear stagger +0.25 in', 'Crossweight -0.5%', 'RF pressure -1 psi', 'RF camber -0.25 deg'],
        ['Loose in center', 'Rear stagger -0.25 in', 'Crossweight +0.5%', 'Rear pressures -1 psi', 'Rear spring rubber +0.25 in'],
        ['Tight on exit', 'Rear stagger +0.25 in', 'Bite -10 lb', 'LR pressure +1 psi', 'RF pressure -1 psi'],
        ['Loose on exit', 'Rear stagger -0.25 in', 'Bite +10 lb', 'Rear pressures -1 psi', 'LR spring rubber +0.25 in'],
        ['No forward bite', 'Rear stagger -0.25 in', 'Bite +10 lb', 'Rear pressures -1 psi', 'LR spring rubber -0.25 in'],
        ['Excess wheelspin', 'Rear pressures -1 psi', 'Rear stagger -0.25 in', 'Bite +10 lb', 'Rear rebound +1 step'],
        ['No side bite', 'Rear pressures -1 psi', 'Crossweight +0.5%', 'Rear stagger -0.25 in', 'Rear bar 1 step softer'],
        ['Bounces on rough track', 'Tire pressures -1 psi', 'Remove 0.25 in spring rubber', 'Ride height +0.25 in', 'Replace weak/leaking shock']
      ],
      foot: 'Crown Vic classes vary widely: use only adjustments allowed by your rules; skip brake-bias, spring-rubber, sway-bar, or alignment changes when prohibited.'
    }
  };

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#039;');
  }

  function chassisOptions(selected) {
    return Object.keys(CHASSIS).map(function (key) {
      return '<option value="' + key + '"' + (key === selected ? ' selected' : '') + '>' +
        escapeHtml(CHASSIS[key].label) + '</option>';
    }).join('');
  }

  function inferChassis(text) {
    var value = String(text || '');
    var keys = Object.keys(CHASSIS);
    for (var i = 0; i < keys.length; i += 1) {
      if (CHASSIS[keys[i]].match.test(value)) return keys[i];
    }
    return '';
  }

  function currentChassis() {
    var saved = '';
    try { saved = localStorage.getItem(STORAGE_KEY) || ''; } catch (error) { /* private mode */ }
    if (CHASSIS[saved]) return saved;
    var source = document.getElementById('carSelect');
    if (source && source.selectedIndex >= 0) {
      return inferChassis(source.options[source.selectedIndex].textContent) || 'grt';
    }
    return 'grt';
  }

  function findToolsPage() {
    var page = document.getElementById('toolsPage') ||
      document.querySelector('.page[data-page="tools"], .page[data-page-panel="tools"], [data-tools-page]');
    if (page) return page;

    var host = document.querySelector('main') || document.querySelector('.app-shell') || document.body;
    page = document.createElement('section');
    page.id = 'toolsPage';
    page.className = 'page';
    page.setAttribute('data-tools-page', 'true');
    page.innerHTML = '<div class="page-heading"><div><p class="eyebrow">RACE NIGHT</p><h2>Tools</h2></div></div>';
    host.appendChild(page);
    return page;
  }

  function ensureToolsButton() {
    var existing = document.querySelector('[data-page="tools"]');
    if (existing) return existing;
    var nav = document.querySelector('.bottom-nav');
    if (!nav) return null;
    var button = document.createElement('button');
    button.className = 'nav-btn';
    button.type = 'button';
    button.setAttribute('data-page', 'tools');
    button.innerHTML = '<span aria-hidden="true">🛠️</span>Tools';
    nav.appendChild(button);
    return button;
  }

  function findGuideRoot(page) {
    return document.getElementById('carAdjustmentGuide') ||
      page.querySelector('[data-car-adjustment-guide], .car-adjustment-guide, #adjustmentGuide');
  }

  function createGuideRoot(page) {
    var root = findGuideRoot(page);
    if (!root) {
      root = document.createElement('section');
      root.id = 'carAdjustmentGuide';
      root.className = 'panel car-adjustment-guide';
      root.setAttribute('data-car-adjustment-guide', 'true');
      page.appendChild(root);
    } else {
      root.id = 'carAdjustmentGuide';
      root.classList.add('car-adjustment-guide');
      root.setAttribute('data-car-adjustment-guide', 'true');
    }
    return root;
  }

  function sourceCarOptions() {
    var source = document.getElementById('carSelect');
    if (!source) return '';
    var options = Array.prototype.slice.call(source.options).filter(function (option) { return option.value; });
    if (!options.length) return '';
    return '<label class="cag-switch-field cag-profile-field"><span>Car</span>' +
      '<select id="carGuideProfileSelect" aria-label="Active car">' +
      options.map(function (option) {
        return '<option value="' + escapeHtml(option.value) + '"' + (option.selected ? ' selected' : '') + '>' +
          escapeHtml(option.textContent) + '</option>';
      }).join('') + '</select></label>';
  }

  function render(root, key) {
    var chassis = CHASSIS[key] || CHASSIS.grt;
    var rows = chassis.rows.map(function (row) {
      return '<tr><th scope="row">' + escapeHtml(row[0]) + '</th>' +
        row.slice(1).map(function (cell) { return '<td>' + escapeHtml(cell) + '</td>'; }).join('') + '</tr>';
    }).join('');

    root.innerHTML = '<div class="cag-head">' +
      '<div><p class="eyebrow">TOOLS</p><h3>Adjustment Guide</h3></div>' +
      '<div class="cag-switchers">' + sourceCarOptions() +
      '<label class="cag-switch-field"><span>Chassis</span><select id="carGuideChassis" aria-label="Guide chassis">' +
      chassisOptions(key) + '</select></label></div></div>' +
      '<div class="cag-table-wrap" tabindex="0" aria-label="' + escapeHtml(chassis.label) + ' adjustment chart">' +
      '<table class="cag-table"><caption>' + escapeHtml(chassis.label) + '</caption>' +
      '<thead><tr><th scope="col">Handling</th><th scope="col">Change 1</th><th scope="col">Change 2</th>' +
      '<th scope="col">Change 3</th><th scope="col">Change 4</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<p class="cag-chassis-note">' + escapeHtml(chassis.foot) + '</p>' +
      '<p class="cag-rule-note">Make one change at a time. Reset it if the car gets worse. Re-scale after spring, preload, ballast, bar, or ride-height changes. Stay within tire, chassis, and class limits.</p>';

    bindControls(root);
  }

  function syncProfileSelect(profileSelect) {
    var source = document.getElementById('carSelect');
    if (!source || !profileSelect) return;
    if (source.value && profileSelect.value !== source.value) profileSelect.value = source.value;
  }

  function bindControls(root) {
    var chassisSelect = root.querySelector('#carGuideChassis');
    var profileSelect = root.querySelector('#carGuideProfileSelect');

    if (chassisSelect) {
      chassisSelect.addEventListener('change', function () {
        var key = chassisSelect.value;
        try { localStorage.setItem(STORAGE_KEY, key); } catch (error) { /* private mode */ }
        var source = document.getElementById('carSelect');
        if (source) {
          var matching = Array.prototype.slice.call(source.options).find(function (option) {
            return option.value && inferChassis(option.textContent) === key;
          });
          if (matching) {
            source.value = matching.value;
            source.dispatchEvent(new Event('change', { bubbles: true }));
          }
        }
        render(root, key);
      });
    }

    if (profileSelect) {
      profileSelect.addEventListener('change', function () {
        var source = document.getElementById('carSelect');
        if (source) {
          source.value = profileSelect.value;
          source.dispatchEvent(new Event('change', { bubbles: true }));
          var option = source.options[source.selectedIndex];
          var inferred = inferChassis(option && option.textContent);
          if (inferred) {
            try { localStorage.setItem(STORAGE_KEY, inferred); } catch (error) { /* private mode */ }
            render(root, inferred);
          }
        }
      });
      syncProfileSelect(profileSelect);
    }
  }

  function openTools() {
    var page = findToolsPage();
    document.querySelectorAll('.page').forEach(function (item) {
      item.classList.toggle('active', item === page || item.id === 'toolsPage');
    });
    document.querySelectorAll('.nav-btn').forEach(function (item) {
      item.classList.toggle('active', item.getAttribute('data-page') === 'tools');
    });
  }

  function init() {
    var page = findToolsPage();
    ensureToolsButton();
    var root = createGuideRoot(page);
    render(root, currentChassis());

    document.addEventListener('click', function (event) {
      var button = event.target.closest && event.target.closest('[data-page="tools"]');
      if (button) window.setTimeout(openTools, 0);
    }, true);

    var source = document.getElementById('carSelect');
    if (source) {
      source.addEventListener('change', function () {
        var selected = source.options[source.selectedIndex];
        var inferred = inferChassis(selected && selected.textContent);
        var rootNow = document.getElementById('carAdjustmentGuide');
        if (rootNow && inferred) {
          try { localStorage.setItem(STORAGE_KEY, inferred); } catch (error) { /* private mode */ }
          render(rootNow, inferred);
        } else if (rootNow) {
          syncProfileSelect(rootNow.querySelector('#carGuideProfileSelect'));
        }
      });

      /* Car profiles load from the cloud after this script starts. Refresh the
         Tools switcher as soon as those options arrive. */
      new MutationObserver(function () {
        var rootNow = document.getElementById('carAdjustmentGuide');
        if (!rootNow) return;
        var hasProfileSwitch = !!rootNow.querySelector('#carGuideProfileSelect');
        var hasCars = Array.prototype.slice.call(source.options).some(function (option) { return !!option.value; });
        if (hasCars && !hasProfileSwitch) render(rootNow, currentChassis());
        else syncProfileSelect(rootNow.querySelector('#carGuideProfileSelect'));
      }).observe(source, { childList: true, subtree: true });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
}());
