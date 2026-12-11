/* Morris Racing — Practice / Heat / Feature Quick Setup v1.2.0 */
(function () {
  'use strict';

  if (window.MorrisQuickSections && window.MorrisQuickSections.version) return;

  var VERSION = '1.2.1';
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
    // Target the actual Quick Setup page, never a navigation button with data-page="quick".
    var selectors = ['#quickPage','#quick-page','#quick-setup','#quickSetup','section[data-page="quick"]','main [data-view="quick"]','.quick-setup','.quick-page'];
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
        stagger: '', adjustments: '', notes: ''
      };
    });
    return state;
  }

  function cardHtml(session) {
    var key = session.key;
    return '<section class="morris-quick-card" data-session="' + key + '" style="border:2px solid ' + session.color + ';border-radius:14px;padding:14px;background:#17111f;color:#fff">' +
      '<h3 style="margin:0 0 12px;color:' + session.color + ';letter-spacing:.08em">' + session.title + '</h3>' +
      '<div class="morris-pressure-grid">' +
        field(key, 'lfPressure', 'Left Front Pressure', 'number', '0.1') +
        field(key, 'rfPressure', 'Right Front Pressure', 'number', '0.1') +
        field(key, 'lrPressure', 'Left Rear Pressure', 'number', '0.1') +
        field(key, 'rrPressure', 'Right Rear Pressure', 'number', '0.1') +
      '</div>' +
      '<div style="margin-top:10px">' + field(key, 'stagger', 'Stagger', 'number', '0.01') + '</div>' +
      area(key, 'adjustments', 'Adjustments Made') +
      area(key, 'notes', 'Race Notes') +
    '</section>';
  }

  function field(session, name, label, type, step) {
    var id = 'morris-' + session + '-' + name;
    return '<label for="' + id + '" style="display:block;font-weight:700;color:#f7f2ff">' + label +
      '<input id="' + id + '" name="quick_' + session + '_' + name + '" data-quick-field="' + name + '" type="' + type + '" inputmode="decimal" step="' + step + '" style="box-sizing:border-box;width:100%;margin-top:5px;padding:10px;border:1px solid #6d547d;border-radius:8px;background:#0e0a13;color:#fff;font-size:16px">' +
    '</label>';
  }

  function area(session, name, label) {
    var id = 'morris-' + session + '-' + name;
    return '<label for="' + id + '" style="display:block;margin-top:10px;font-weight:700;color:#f7f2ff">' + label +
      '<textarea id="' + id + '" name="quick_' + session + '_' + name + '" data-quick-field="' + name + '" rows="3" style="box-sizing:border-box;width:100%;margin-top:5px;padding:10px;border:1px solid #6d547d;border-radius:8px;background:#0e0a13;color:#fff;font-size:16px;resize:vertical"></textarea>' +
    '</label>';
  }

  function installStyles() {
    if (document.getElementById('morris-quick-sections-style')) return;
    var style = document.createElement('style');
    style.id = 'morris-quick-sections-style';
    style.textContent =
      '.morris-quick-sections{margin:14px 0}.morris-quick-grid{display:grid;grid-template-columns:1fr;gap:16px}.morris-pressure-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}' +
      '@media(max-width:640px){.morris-pressure-grid{grid-template-columns:1fr}.morris-quick-card{padding:12px!important}}' +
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
      else if (/stagger/.test(clue)) practice.stagger = value;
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
    installStyles();
    if (root.querySelector('[data-morris-quick-sections]')) {
      // app.js may create the original tire controls after DOMContentLoaded.
      // Keep hiding only those legacy Quick fields without touching Details.
      hideLegacyFields(root);
      return;
    }
    var wrapper = document.createElement('div');
    wrapper.className = 'morris-quick-sections';
    wrapper.setAttribute('data-morris-quick-sections', 'true');
    wrapper.setAttribute('data-morris-generated', 'true');
    wrapper.innerHTML = '<div style="padding:12px;margin-bottom:14px;border-radius:12px;background:linear-gradient(120deg,#321447,#120d18);border:1px solid #ff8c1a;color:#fff">' +
      '<strong style="color:#ffd43b">Practice, Heat & Feature — One Quick Setup Sheet</strong>' +
      '<div style="margin-top:4px;font-size:.9rem">Each session saves separately. Tire compound is removed; Stagger is included.</div>' +
      '<div data-quick-status style="margin-top:5px;color:#ffd43b;font-size:.85rem"></div></div>' +
      '<div class="morris-quick-grid">' + sessions.map(cardHtml).join('') + '</div>';
    var pageHeading = root.querySelector('.page-heading');
    if (pageHeading && pageHeading.parentNode === root) root.insertBefore(wrapper, pageHeading.nextSibling);
    else {
      var heading = root.querySelector('h1,h2,h3,.page-title,.view-title');
      var anchor = heading && heading.closest('header,.page-heading');
      if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(wrapper, anchor.nextSibling);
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
