/* Morris Racing — Practice / Heat / Feature Quick Setup v1.3.0 */
(function () {
  'use strict';

  if (window.MorrisQuickSections && window.MorrisQuickSections.version) return;

  var VERSION = '1.3.0';
  var STORE_KEY = 'morris_racing_quick_sections_v1';
  var PAYLOAD_KEY = '_morris_quick_sections_v1';
  var sessions = [
    { key: 'practice', title: 'PRACTICE', color: '#8b5cf6' },
    { key: 'heat', title: 'HEAT', color: '#ff8c1a' },
    { key: 'feature', title: 'FEATURE', color: '#ffd43b' }
  ];
  var applying = false;
  var saveTimer = null;

  function clean(value) {
    return String(value == null ? '' : value).replace(/\s+/g, ' ').trim();
  }

  function slug(value) {
    return clean(value).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80);
  }

  function findRoot() {
    /* Navigation buttons also use data-page="quick". Prefer page containers
       so the generated form can never land in the header or bottom nav. */
    var selectors = ['#quickPage','#quick-setup','#quickSetup','.quick-page','.quick-setup','section[data-page="quick"]','main[data-page="quick"]','[data-view="quick"]'];
    for (var i = 0; i < selectors.length; i += 1) {
      var found = document.querySelector(selectors[i]);
      if (found) return found;
    }
    var headings = document.querySelectorAll('h1,h2,h3,[role="heading"],.page-title,.view-title');
    for (var h = 0; h < headings.length; h += 1) {
      if (/^(quick\s+setup|quick)$/i.test(clean(headings[h].textContent))) {
        return headings[h].closest('main,section,article,[role="main"],.page,.view,.screen,.panel') || headings[h].parentElement;
      }
    }
    return null;
  }

  function contextKey() {
    if (window.MorrisSetupDetailsSave && typeof window.MorrisSetupDetailsSave.getContextKey === 'function') {
      return window.MorrisSetupDetailsSave.getContextKey();
    }
    return 'current-setup';
  }

  function emptyState() {
    var state = { version: VERSION, savedAt: null, context: contextKey(), sessions: {} };
    sessions.forEach(function (session) {
      state.sessions[session.key] = {
        lfPressure: '', rfPressure: '', lrPressure: '', rrPressure: '',
        frontStagger: '', rearStagger: '', adjustments: '', notes: ''
      };
    });
    return state;
  }

  function cardHtml(session) {
    var key = session.key;
    return '<section class="morris-quick-card" data-session="' + key + '" style="--session-color:' + session.color + '">' +
      '<div class="morris-session-heading"><h3>' + session.title + '</h3><span>Session setup &amp; notes</span></div>' +
      '<h4 class="morris-field-heading">Tire pressures <span>PSI</span></h4>' +
      '<div class="morris-pressure-grid">' +
        field(key, 'lfPressure', 'Left Front', 'number', '0.1') +
        field(key, 'rfPressure', 'Right Front', 'number', '0.1') +
        field(key, 'lrPressure', 'Left Rear', 'number', '0.1') +
        field(key, 'rrPressure', 'Right Rear', 'number', '0.1') +
      '</div>' +
      '<h4 class="morris-field-heading">Stagger <span>inches</span></h4>' +
      '<div class="morris-stagger-grid">' +
        field(key, 'frontStagger', 'Front stagger', 'number', '0.01') +
        field(key, 'rearStagger', 'Rear stagger', 'number', '0.01') +
      '</div>' +
      area(key, 'adjustments', 'Adjustments Made') +
      area(key, 'notes', 'Race Notes') +
    '</section>';
  }

  function field(session, name, label, type, step) {
    var id = 'morris-' + session + '-' + name;
    return '<label for="' + id + '" class="morris-field">' + label +
      '<input id="' + id + '" name="quick_' + session + '_' + name + '" data-quick-field="' + name + '" type="' + type + '" inputmode="decimal" step="' + step + '">' +
    '</label>';
  }

  function area(session, name, label) {
    var id = 'morris-' + session + '-' + name;
    return '<label for="' + id + '" class="morris-field morris-notes-field">' + label +
      '<textarea id="' + id + '" name="quick_' + session + '_' + name + '" data-quick-field="' + name + '" rows="3"></textarea>' +
    '</label>';
  }

  function installStyles() {
    if (document.getElementById('morris-quick-sections-style')) return;
    var style = document.createElement('style');
    style.id = 'morris-quick-sections-style';
    style.textContent =
      '.morris-quick-sections{margin:16px 0 20px;min-width:0}' +
      '.morris-quick-intro{padding:14px 16px;margin-bottom:16px;border-radius:14px;background:linear-gradient(120deg,#321447,#120d18);border:1px solid #ff8c1a;color:#fff}' +
      '.morris-quick-intro strong{display:block;color:#ffd43b;font-size:1.05rem}.morris-quick-intro p{margin:5px 0 0;color:#e8dded;font-size:.9rem}' +
      '.morris-quick-grid{display:grid;grid-template-columns:minmax(0,1fr);gap:20px}' +
      '.morris-quick-card{box-sizing:border-box;min-width:0;border:2px solid var(--session-color);border-radius:16px;padding:18px;background:#17111f;color:#fff;box-shadow:0 10px 26px rgba(0,0,0,.18)}' +
      '.morris-session-heading{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:6px 14px;padding-bottom:12px;border-bottom:1px solid #493a52}.morris-session-heading h3{margin:0;color:var(--session-color);letter-spacing:.08em}.morris-session-heading span{color:#bfb2c8;font-size:.82rem}' +
      '.morris-field-heading{display:flex;justify-content:space-between;gap:10px;margin:16px 0 9px;color:#fff;font-size:.93rem}.morris-field-heading span{color:#a99bb2;font-size:.75rem;font-weight:600;text-transform:uppercase;letter-spacing:.06em}' +
      '.morris-pressure-grid,.morris-stagger-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}' +
      '.morris-field{display:block;min-width:0;font-weight:700;color:#f7f2ff}.morris-field input,.morris-field textarea{box-sizing:border-box;width:100%;margin-top:6px;padding:11px 12px;border:1px solid #6d547d;border-radius:9px;background:#0e0a13;color:#fff;font:inherit;font-size:16px}.morris-field input:focus,.morris-field textarea:focus{outline:2px solid var(--session-color);outline-offset:1px;border-color:transparent}.morris-field textarea{min-height:86px;resize:vertical}.morris-notes-field{margin-top:16px}' +
      '@media(max-width:640px){.morris-quick-card{padding:14px}.morris-pressure-grid,.morris-stagger-grid{grid-template-columns:1fr}.morris-session-heading{display:block}.morris-session-heading span{display:block;margin-top:4px}}' +
      '.morris-legacy-quick-field{display:none!important}';
    document.head.appendChild(style);
  }

  function legacyLabel(control) {
    var label = '';
    if (control.id) {
      try {
        var explicit = document.querySelector('label[for="' + CSS.escape(control.id) + '"]');
        if (explicit) label = explicit.textContent;
      } catch (_) {}
    }
    if (!label && control.closest('label')) label = control.closest('label').textContent;
    return clean([label, control.name, control.id, control.placeholder].join(' ')).toLowerCase();
  }

  function importLegacyPractice(root) {
    var current = capture();
    var practice = current.sessions.practice;
    if (Object.keys(practice).some(function (key) { return clean(practice[key]); })) return;
    var candidates = root.querySelectorAll('input,textarea,select');
    Array.prototype.forEach.call(candidates, function (control) {
      if (control.closest('[data-morris-quick-sections]')) return;
      var clue = legacyLabel(control);
      var value = control.value;
      if (!clean(value)) return;
      if (/left.*front|\blf\b/.test(clue) && /tire|pressure|psi/.test(clue)) practice.lfPressure = value;
      else if (/right.*front|\brf\b/.test(clue) && /tire|pressure|psi/.test(clue)) practice.rfPressure = value;
      else if (/left.*rear|\blr\b/.test(clue) && /tire|pressure|psi/.test(clue)) practice.lrPressure = value;
      else if (/right.*rear|\brr\b/.test(clue) && /tire|pressure|psi/.test(clue)) practice.rrPressure = value;
      else if (/front.*stagger|stagger.*front/.test(clue)) practice.frontStagger = value;
      else if (/rear.*stagger|stagger.*rear/.test(clue)) practice.rearStagger = value;
      else if (/stagger/.test(clue)) practice.rearStagger = value;
      else if (/adjust/.test(clue)) practice.adjustments = value;
      else if (/race.*note|notes?/.test(clue)) practice.notes = value;
    });
    apply(current);
    saveLocal();
  }

  function hideLegacyFields(root) {
    var controls = root.querySelectorAll('input,textarea,select');
    Array.prototype.forEach.call(controls, function (control) {
      if (control.closest('[data-morris-quick-sections]')) return;
      var clue = legacyLabel(control);
      if (/(tire|pressure|psi|compound|stagger|adjust|race.*note)/.test(clue)) {
        var wrapper = control.closest('.field,.form-group,.input-group,.form-row,label,fieldset') || control;
        wrapper.classList.add('morris-legacy-quick-field');
      }
    });
  }

  function install() {
    var root = findRoot();
    if (!root) return;
    /* app.js can render its original fields after this enhancement loads.
       Keep hiding those late-rendered legacy fields without adding a second
       Practice/Heat/Feature sheet. */
    if (root.querySelector('[data-morris-quick-sections]')) {
      hideLegacyFields(root);
      return;
    }
    installStyles();
    var wrapper = document.createElement('div');
    wrapper.className = 'morris-quick-sections';
    wrapper.setAttribute('data-morris-quick-sections', 'true');
    wrapper.setAttribute('data-morris-generated', 'true');
    wrapper.innerHTML = '<div class="morris-quick-intro">' +
      '<strong>Practice, Heat & Feature — One Quick Setup Sheet</strong>' +
      '<p>Each session saves separately with tire pressures, front and rear stagger, adjustments, and notes.</p>' +
      '<div data-quick-status style="margin-top:5px;color:#ffd43b;font-size:.85rem"></div></div>' +
      '<div class="morris-quick-grid">' + sessions.map(cardHtml).join('') + '</div>';
    var form = root.querySelector('#setupForm,form');
    var headerPanel = form && form.querySelector('.setup-header-grid');
    if (headerPanel && headerPanel.parentNode) headerPanel.parentNode.insertBefore(wrapper, headerPanel.nextSibling);
    else if (form) form.insertBefore(wrapper, form.firstChild);
    else {
      var pageHeading = root.querySelector('.page-heading');
      if (pageHeading && pageHeading.parentNode) pageHeading.parentNode.insertBefore(wrapper, pageHeading.nextSibling);
      else root.insertBefore(wrapper, root.firstChild);
    }
    importLegacyPractice(root);
    hideLegacyFields(root);
    var stored = loadLocal();
    if (stored) apply(stored);
    wrapper.addEventListener('input', scheduleSave, true);
    wrapper.addEventListener('change', scheduleSave, true);
  }

  function capture() {
    var root = findRoot();
    var state = emptyState();
    if (!root) return state;
    sessions.forEach(function (session) {
      var card = root.querySelector('[data-session="' + session.key + '"]');
      if (!card) return;
      card.querySelectorAll('[data-quick-field]').forEach(function (control) {
        state.sessions[session.key][control.getAttribute('data-quick-field')] = control.value;
      });
    });
    state.savedAt = new Date().toISOString();
    return state;
  }

  function apply(state) {
    var root = findRoot();
    if (!root || !state || !state.sessions) return false;
    applying = true;
    sessions.forEach(function (session) {
      var values = state.sessions[session.key] || {};
      /* v1.2 stored one generic stagger value. Preserve it as rear stagger
         when an existing saved setup is opened after this upgrade. */
      if (values.stagger != null && values.rearStagger == null) values.rearStagger = values.stagger;
      var card = root.querySelector('[data-session="' + session.key + '"]');
      if (!card) return;
      card.querySelectorAll('[data-quick-field]').forEach(function (control) {
        var name = control.getAttribute('data-quick-field');
        if (Object.prototype.hasOwnProperty.call(values, name)) control.value = values[name] == null ? '' : String(values[name]);
      });
    });
    applying = false;
    return true;
  }

  function loadMap() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY) || '{}') || {}; }
    catch (_) { return {}; }
  }

  function loadLocal() {
    var map = loadMap();
    return map[contextKey()] || map['current-setup'] || null;
  }

  function saveLocal() {
    if (applying) return;
    var state = capture();
    var map = loadMap();
    map[state.context] = state;
    try { localStorage.setItem(STORE_KEY, JSON.stringify(map)); } catch (_) {}
    var root = findRoot();
    var status = root && root.querySelector('[data-quick-status]');
    if (status) status.textContent = 'Saved ' + new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    return state;
  }

  function scheduleSave() {
    if (applying) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveLocal, 350);
  }

  window.MorrisQuickSections = {
    version: VERSION,
    payloadKey: PAYLOAD_KEY,
    capture: capture,
    apply: apply,
    save: saveLocal,
    restore: function () { return apply(loadLocal()); }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install);
  else install();

  var observer = new MutationObserver(function () {
    clearTimeout(observer._timer);
    observer._timer = setTimeout(install, 120);
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });
})();
