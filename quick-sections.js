/* My Race Tracker — Practice / Heat / Feature Quick Setup v1.4.0
 * Keeps Practice, Heat, and Feature separate; preserves front/rear stagger;
 * removes the old duplicate panels; and keeps an independent race-night draft
 * for every driver, car, and date so changing cars never overwrites a setup.
 */
(function () {
  'use strict';

  if (window.MorrisQuickSections && window.MorrisQuickSections.version) return;

  var VERSION = '1.4.0';
  var STORE_KEY = 'morris_racing_quick_sections_v1';
  var PAYLOAD_KEY = '_morris_quick_sections_v1';
  var sessions = [
    { key: 'practice', title: 'PRACTICE', color: '#8b5cf6' },
    { key: 'heat', title: 'HEAT', color: '#ff8c1a' },
    { key: 'feature', title: 'FEATURE', color: '#ffd43b' }
  ];
  var applying = false;
  var saveTimer = null;
  var activeContext = null;
  var dirtyAtByContext = {};

  function clean(value) {
    return String(value == null ? '' : value).replace(/\s+/g, ' ').trim();
  }

  function findRoot() {
    var selectors = [
      '#quickPage', '#quick-page', '#quickSetup', '#quick-setup',
      'main section[data-page="quick"]', 'main [data-view="quick"]',
      'main .quick-page', 'main .quick-setup'
    ];
    for (var i = 0; i < selectors.length; i += 1) {
      var found = document.querySelector(selectors[i]);
      if (found && !/^(BUTTON|A)$/i.test(found.tagName)) return found;
    }

    var headings = document.querySelectorAll('main h1,main h2,main h3,main [role="heading"],main .page-title,main .view-title');
    for (var h = 0; h < headings.length; h += 1) {
      if (/^(quick\s+setup|quick)$/i.test(clean(headings[h].textContent))) {
        return headings[h].closest('section,article,[role="main"],.page,.view,.screen,.panel') || headings[h].parentElement;
      }
    }
    return null;
  }

  function detectedContextKey() {
    if (window.MorrisSetupDetailsSave && typeof window.MorrisSetupDetailsSave.getContextKey === 'function') {
      return window.MorrisSetupDetailsSave.getContextKey();
    }
    return 'current-setup';
  }

  function contextKey() {
    return activeContext || detectedContextKey();
  }

  function blankSession() {
    return {
      lfPressure: '', rfPressure: '', lrPressure: '', rrPressure: '',
      frontStagger: '', rearStagger: '', adjustments: '', notes: ''
    };
  }

  function normalizeSession(values) {
    values = values || {};
    var normalized = blankSession();
    Object.keys(normalized).forEach(function (key) {
      if (Object.prototype.hasOwnProperty.call(values, key) && values[key] != null) {
        normalized[key] = values[key];
      }
    });

    // v1.2 stored one "stagger" value. Preserve it as Rear Stagger.
    if (!clean(normalized.rearStagger) && Object.prototype.hasOwnProperty.call(values, 'stagger')) {
      normalized.rearStagger = values.stagger == null ? '' : values.stagger;
    }
    return normalized;
  }

  function emptyState() {
    var state = { version: VERSION, savedAt: null, context: contextKey(), sessions: {} };
    sessions.forEach(function (session) {
      state.sessions[session.key] = blankSession();
    });
    return state;
  }

  function field(session, name, label, type, step) {
    var id = 'morris-' + session + '-' + name;
    return '<label for="' + id + '" class="morris-quick-field">' + label +
      '<input id="' + id + '" name="quick_' + session + '_' + name + '" data-quick-field="' + name + '" type="' + type + '" inputmode="decimal" step="' + step + '">' +
    '</label>';
  }

  function area(session, name, label) {
    var id = 'morris-' + session + '-' + name;
    return '<label for="' + id + '" class="morris-quick-area">' + label +
      '<textarea id="' + id + '" name="quick_' + session + '_' + name + '" data-quick-field="' + name + '" rows="3"></textarea>' +
    '</label>';
  }

  function cardHtml(session) {
    var key = session.key;
    return '<section class="morris-quick-card" data-session="' + key + '" style="--session-color:' + session.color + '">' +
      '<h3>' + session.title + '</h3>' +
      '<div class="morris-pressure-grid">' +
        field(key, 'lfPressure', 'Left Front Pressure', 'number', '0.1') +
        field(key, 'rfPressure', 'Right Front Pressure', 'number', '0.1') +
        field(key, 'lrPressure', 'Left Rear Pressure', 'number', '0.1') +
        field(key, 'rrPressure', 'Right Rear Pressure', 'number', '0.1') +
      '</div>' +
      '<div class="morris-stagger-grid">' +
        field(key, 'frontStagger', 'Front Stagger', 'number', '0.01') +
        field(key, 'rearStagger', 'Rear Stagger', 'number', '0.01') +
      '</div>' +
      area(key, 'adjustments', 'Adjustments Made') +
      area(key, 'notes', 'Race Notes') +
    '</section>';
  }

  function installStyles() {
    if (document.getElementById('morris-quick-sections-style')) return;
    var style = document.createElement('style');
    style.id = 'morris-quick-sections-style';
    style.textContent =
      '.morris-quick-sections{margin:16px 0}' +
      '.morris-quick-intro{padding:12px;margin-bottom:14px;border-radius:12px;background:linear-gradient(120deg,#321447,#120d18);border:1px solid #ff8c1a;color:#fff}' +
      '.morris-quick-intro strong{color:#ffd43b}.morris-quick-intro p{margin:4px 0 0;font-size:.9rem}' +
      '.morris-quick-grid{display:grid;grid-template-columns:minmax(0,1fr);gap:16px}' +
      '.morris-quick-card{box-sizing:border-box;min-width:0;border:2px solid var(--session-color);border-radius:14px;padding:16px;background:#17111f;color:#fff}' +
      '.morris-quick-card h3{margin:0 0 12px;color:var(--session-color);letter-spacing:.08em}' +
      '.race-night-switcher{margin:14px 0;border:2px solid #ffd43b!important;background:linear-gradient(120deg,#24102f,#120d18)!important}' +
      '.race-night-switcher .section-title{align-items:flex-start}.race-night-switcher p{margin:8px 0 0}' +
      '.race-night-car-buttons{display:flex;flex-wrap:wrap;gap:9px;margin-top:10px}' +
      '.race-night-car-btn{min-height:44px;padding:9px 14px;border:1px solid #76568a;border-radius:999px;background:#17111f;color:#fff;font-weight:800;cursor:pointer}' +
      '.race-night-car-btn.active{border-color:#ffd43b;background:#ff8c1a;color:#111;box-shadow:0 0 0 2px rgba(255,212,59,.25)}' +
      '.race-night-car-btn:disabled{opacity:.55;cursor:wait}' +
      '.morris-pressure-grid,.morris-stagger-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}' +
      '.morris-stagger-grid{margin-top:10px}' +
      '.morris-quick-field,.morris-quick-area{display:block;font-weight:700;color:#f7f2ff;min-width:0}' +
      '.morris-quick-area{margin-top:10px}' +
      '.morris-quick-field input,.morris-quick-area textarea{box-sizing:border-box;width:100%;margin-top:5px;padding:10px;border:1px solid #6d547d;border-radius:8px;background:#0e0a13;color:#fff;font-size:16px}' +
      '.morris-quick-area textarea{resize:vertical}' +
      '.morris-legacy-quick-section{display:none!important}' +
      '@media(max-width:640px){.morris-pressure-grid,.morris-stagger-grid{grid-template-columns:1fr}.morris-quick-card{padding:12px}}';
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
      else if (/front.*stagger/.test(clue)) practice.frontStagger = value;
      else if (/rear.*stagger|stagger/.test(clue)) practice.rearStagger = value;
      else if (/adjust/.test(clue)) practice.adjustments = value;
      else if (/race.*note|notes?/.test(clue)) practice.notes = value;
    });
    apply(current);
    saveLocal();
  }

  function hideLegacyContainer(node) {
    if (!node) return;
    var container = node.closest('.quick-grid,section.panel,section,.panel,.card,.form-section') || node;
    if (container.closest('[data-morris-quick-sections]')) return;
    container.classList.add('morris-legacy-quick-section');
    container.hidden = true;
    container.setAttribute('aria-hidden', 'true');
  }

  function hideLegacySections(root) {
    if (!root) return;
    hideLegacyContainer(root.querySelector('#tiresQuick'));
    hideLegacyContainer(root.querySelector('#adjustmentsMade'));
    hideLegacyContainer(root.querySelector('#quickNotes'));

    // Also handle installations that use different IDs but the same section titles.
    var titles = root.querySelectorAll('.section-title h1,.section-title h2,.section-title h3,section > h1,section > h2,section > h3');
    Array.prototype.forEach.call(titles, function (title) {
      if (title.closest('[data-morris-quick-sections]')) return;
      if (/^(tires|adjustments? made|race notes?)$/i.test(clean(title.textContent))) hideLegacyContainer(title);
    });
  }

  function insertSections(root, wrapper) {
    var form = root.querySelector('#setupForm') || root.querySelector('form') || root;
    var header = form.querySelector('.setup-header-grid,[data-setup-header]');
    if (header && header.parentNode) {
      header.parentNode.insertBefore(wrapper, header.nextSibling);
      return;
    }
    var saveBar = form.querySelector('.sticky-save,[data-save-setup]');
    if (saveBar && saveBar.parentNode) {
      saveBar.parentNode.insertBefore(wrapper, saveBar);
      return;
    }
    form.appendChild(wrapper);
  }

  function install() {
    var root = findRoot();
    if (!root) return;
    installStyles();

    var existing = root.querySelector('[data-morris-quick-sections]');
    if (existing) {
      hideLegacySections(root);
      return;
    }

    var wrapper = document.createElement('div');
    wrapper.className = 'morris-quick-sections';
    wrapper.setAttribute('data-morris-quick-sections', 'true');
    wrapper.setAttribute('data-morris-generated', 'true');
    wrapper.innerHTML = '<div class="morris-quick-intro">' +
      '<strong>Practice, Heat &amp; Feature — One Quick Setup Sheet</strong>' +
      '<p>Each session saves separately. Front and rear stagger are included.</p>' +
      '<div data-quick-status style="margin-top:5px;color:#ffd43b;font-size:.85rem"></div></div>' +
      '<div class="morris-quick-grid">' + sessions.map(cardHtml).join('') + '</div>';

    insertSections(root, wrapper);
    importLegacyPractice(root);
    hideLegacySections(root);

    activeContext = activeContext || detectedContextKey();
    var stored = loadLocal(activeContext);
    if (stored) apply(stored);
    wrapper.addEventListener('input', scheduleSave, true);
    wrapper.addEventListener('change', scheduleSave, true);
  }

  function capture(contextOverride) {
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
    state.context = contextOverride || contextKey();
    state.savedAt = new Date().toISOString();
    return state;
  }

  function apply(state, options) {
    var root = findRoot();
    if (!root || !state || !state.sessions) return false;
    options = options || {};
    // The legacy persistence bridge inspects every row returned by a setup-list
    // request. Ignore a row that belongs to another car/date so it cannot replace
    // the race-night sheet that is currently on screen.
    if (!options.force && activeContext && state.context && state.context !== activeContext) return false;
    var stateContext = state.context || contextKey();
    var payloadTime = Date.parse(state.savedAt || '') || 0;
    if (!options.force && dirtyAtByContext[stateContext] && payloadTime < dirtyAtByContext[stateContext]) return false;
    applying = true;
    sessions.forEach(function (session) {
      var values = normalizeSession(state.sessions[session.key]);
      var card = root.querySelector('[data-session="' + session.key + '"]');
      if (!card) return;
      card.querySelectorAll('[data-quick-field]').forEach(function (control) {
        var name = control.getAttribute('data-quick-field');
        if (Object.prototype.hasOwnProperty.call(values, name)) {
          control.value = values[name] == null ? '' : String(values[name]);
        }
      });
    });
    applying = false;
    return true;
  }

  function loadMap() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY) || '{}') || {}; }
    catch (_) { return {}; }
  }

  function loadLocal(contextOverride) {
    var map = loadMap();
    var key = contextOverride || contextKey();
    return map[key] || (key === 'current-setup' ? map['current-setup'] : null) || null;
  }

  function saveLocal(contextOverride) {
    if (applying) return;
    // A manual save happens before a car switch. Cancel any older debounced
    // write so it cannot run later against a different car's visible fields.
    clearTimeout(saveTimer);
    var key = contextOverride || contextKey();
    var state = capture(key);
    var map = loadMap();
    map[key] = state;
    try { localStorage.setItem(STORE_KEY, JSON.stringify(map)); } catch (_) {}
    var root = findRoot();
    var status = root && root.querySelector('[data-quick-status]');
    if (status) status.textContent = 'Saved ' + new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    return state;
  }

  function setContext(nextContext, options) {
    options = options || {};
    var next = clean(nextContext) || 'current-setup';
    var previous = activeContext || detectedContextKey();
    clearTimeout(saveTimer);
    if (options.saveCurrent !== false && previous && previous !== next) saveLocal(previous);
    activeContext = next;
    var stored = loadLocal(next);
    if (stored) apply(stored);
    else if (options.clearIfMissing !== false) apply(emptyState());
    return { previous: previous, current: next, restored: !!stored };
  }

  function scheduleSave() {
    if (applying) return;
    var scheduledContext = contextKey();
    dirtyAtByContext[scheduledContext] = Date.now();
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () { saveLocal(scheduledContext); }, 350);
  }

  window.MorrisQuickSections = {
    version: VERSION,
    payloadKey: PAYLOAD_KEY,
    getContextKey: contextKey,
    capture: capture,
    apply: apply,
    save: saveLocal,
    restore: function (contextOverride) { return apply(loadLocal(contextOverride)); },
    setContext: setContext,
    switchContext: function (fromContext, toContext) {
      if (fromContext) saveLocal(fromContext);
      activeContext = clean(toContext) || 'current-setup';
      var stored = loadLocal(activeContext);
      apply(stored || emptyState());
      return !!stored;
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install);
  else install();

  var observer = new MutationObserver(function () {
    clearTimeout(observer._timer);
    observer._timer = setTimeout(install, 120);
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });
})();
