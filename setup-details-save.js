/* Morris Racing — Complete Setup Details persistence v1.4.0
 * Saves every editable field on the Setup Details page.
 * Keeps a local fallback and adds the data to the existing setup JSON sent to Supabase.
 */
(function () {
  'use strict';

  if (window.MorrisSetupDetailsSave && window.MorrisSetupDetailsSave.version) return;

  var VERSION = '1.4.0';
  var STORE_KEY = 'morris_racing_complete_setup_v1';
  var DETAILS_PAYLOAD_KEY = '_morris_details_v1';
  var QUICK_PAYLOAD_KEY = '_morris_quick_sections_v1';
  var lastCloudDetails = null;
  var saveTimer = null;
  var applying = false;

  function text(value) {
    return String(value == null ? '' : value).replace(/\s+/g, ' ').trim();
  }

  function slug(value) {
    return text(value).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80);
  }

  function visible(element) {
    if (!element || !element.isConnected) return false;
    var style = window.getComputedStyle ? window.getComputedStyle(element) : null;
    return !style || (style.display !== 'none' && style.visibility !== 'hidden');
  }

  function headingText(element) {
    if (!element) return '';
    var heading = element.closest && element.closest('section,article,fieldset,.card,.panel,.form-section');
    if (heading) {
      var title = heading.querySelector('h1,h2,h3,h4,legend,.section-title,.card-title');
      if (title) return text(title.textContent);
    }
    return '';
  }

  function labelFor(control) {
    if (!control) return '';
    if (control.id) {
      try {
        var explicit = document.querySelector('label[for="' + CSS.escape(control.id) + '"]');
        if (explicit) return text(explicit.textContent);
      } catch (_) {}
    }
    var wrapping = control.closest && control.closest('label');
    if (wrapping) return text(wrapping.textContent);
    var group = control.closest && control.closest('.field,.form-group,.input-group,.setting-row,.form-row,td,th');
    if (group) {
      var candidate = group.querySelector('label,.label,.field-label,th');
      if (candidate) return text(candidate.textContent);
    }
    return text(control.getAttribute('aria-label') || control.placeholder || '');
  }

  function isSafePageRoot(node) {
    if (!node || !node.isConnected) return false;
    if (/^(BUTTON|A|INPUT|SELECT|TEXTAREA|LABEL|NAV)$/i.test(node.tagName || '')) return false;
    if (node.closest && node.closest('nav,.navigation,.bottom-nav,[role="navigation"]')) return false;
    return true;
  }

  function findPageRoot(kind) {
    // Prefer actual page containers. The old order checked [data-page="details"]
    // first, which can match the Details navigation button and put this toolbar
    // inside the bottom navigation.
    var selectors = kind === 'details'
      ? ['#detailsPage','#details-page','#setup-details','.setup-details','.details-page',
         'main section[data-page="details"]','main [data-view="details"]','section[data-page="details"]','[data-view="details"]']
      : ['#quickPage','#quick-page','#quickSetup','#quick-setup','.quick-setup','.quick-page',
         'main section[data-page="quick"]','main [data-view="quick"]','section[data-page="quick"]','[data-view="quick"]'];
    for (var i = 0; i < selectors.length; i += 1) {
      var candidates = document.querySelectorAll(selectors[i]);
      for (var c = 0; c < candidates.length; c += 1) {
        if (isSafePageRoot(candidates[c])) return candidates[c];
      }
    }

    var wanted = kind === 'details' ? /^(setup\s+details|details)$/i : /^(quick\s+setup|quick)$/i;
    var headings = document.querySelectorAll('main h1,main h2,main h3,main [role="heading"],main .page-title,main .view-title');
    for (var h = 0; h < headings.length; h += 1) {
      if (wanted.test(text(headings[h].textContent))) {
        var root = headings[h].closest('section,article,.page,.view,.screen,.panel,main,[role="main"]');
        if (isSafePageRoot(root)) return root;
        if (isSafePageRoot(headings[h].parentElement)) return headings[h].parentElement;
      }
    }
    return null;
  }

  function isExcluded(control, root) {
    if (!control || !root || !root.contains(control)) return true;
    if (/^(button|submit|reset|file|image)$/i.test(control.type || '')) return true;
    if (control.closest('[data-morris-generated="true"],nav,.navigation,.bottom-nav,.chat,.auth,.login,.register')) return true;
    var clue = [control.id, control.name, control.className, labelFor(control)].join(' ').toLowerCase();
    return /(password|email|login|sign.?in|register|search|filter|delete|remove)/.test(clue);
  }

  function stableKey(control, root, index) {
    var direct = control.getAttribute('data-field') || control.getAttribute('data-key') || control.name || control.id;
    if (direct) return 'field:' + slug(direct);
    var label = labelFor(control);
    var section = headingText(control);
    var type = control.tagName.toLowerCase() + ':' + (control.type || 'value');
    var base = [section, label, type].filter(Boolean).join('|');
    return 'derived:' + slug(base || type) + ':' + index;
  }

  function readControl(control) {
    if (control.type === 'checkbox' || control.type === 'radio') return !!control.checked;
    if (control.tagName === 'SELECT' && control.multiple) {
      return Array.prototype.map.call(control.selectedOptions, function (option) { return option.value; });
    }
    if (control.isContentEditable) return control.innerHTML;
    return control.value;
  }

  function writeControl(control, value) {
    if (value == null) return;
    if (control.type === 'checkbox' || control.type === 'radio') control.checked = !!value;
    else if (control.tagName === 'SELECT' && control.multiple && Array.isArray(value)) {
      Array.prototype.forEach.call(control.options, function (option) { option.selected = value.indexOf(option.value) !== -1; });
    } else if (control.isContentEditable) control.innerHTML = String(value);
    else control.value = String(value);
    try {
      control.dispatchEvent(new Event('input', { bubbles: true }));
      control.dispatchEvent(new Event('change', { bubbles: true }));
    } catch (_) {}
  }

  function contextKey() {
    var tokens = [];
    var selectors = [
      '[data-current-driver]','[data-current-car]','[data-current-track]',
      '#driver-select','#driverSelect','#car-select','#carSelect','#track','#trackName',
      'select[name*="driver" i]','select[name*="car" i]','input[name*="track" i]'
    ];
    selectors.forEach(function (selector) {
      var node = document.querySelector(selector);
      if (!node) return;
      var value = node.value || node.getAttribute('data-current-driver') || node.getAttribute('data-current-car') || node.getAttribute('data-current-track') || node.textContent;
      if (text(value)) tokens.push(text(value));
    });
    return slug(tokens.join('|')) || 'current-setup';
  }

  function captureDetails() {
    var root = findPageRoot('details');
    if (!root) return null;
    var controls = root.querySelectorAll('input,select,textarea,[contenteditable="true"]');
    var values = {};
    var labels = {};
    var count = 0;
    Array.prototype.forEach.call(controls, function (control, index) {
      if (isExcluded(control, root)) return;
      var key = stableKey(control, root, index);
      values[key] = readControl(control);
      labels[key] = labelFor(control) || key;
      count += 1;
    });
    return {
      version: VERSION,
      savedAt: new Date().toISOString(),
      context: contextKey(),
      fieldCount: count,
      values: values,
      labels: labels
    };
  }

  function loadStore() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY) || '{}') || {}; }
    catch (_) { return {}; }
  }

  function saveStore(store) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); return true; }
    catch (_) { return false; }
  }

  function saveLocal(showMessage) {
    var details = captureDetails();
    if (!details) return null;
    var store = loadStore();
    store[details.context] = store[details.context] || {};
    store[details.context].details = details;
    if (window.MorrisQuickSections && typeof window.MorrisQuickSections.capture === 'function') {
      store[details.context].quick = window.MorrisQuickSections.capture();
    }
    saveStore(store);
    if (showMessage) status('Saved all ' + details.fieldCount + ' Setup Details fields.', false);
    return details;
  }

  function localDetails() {
    var store = loadStore();
    var entry = store[contextKey()] || store['current-setup'];
    return entry && entry.details ? entry.details : null;
  }

  function applyDetails(details, announce) {
    var root = findPageRoot('details');
    if (!root || !details || !details.values) return false;
    applying = true;
    var controls = root.querySelectorAll('input,select,textarea,[contenteditable="true"]');
    var applied = 0;
    Array.prototype.forEach.call(controls, function (control, index) {
      if (isExcluded(control, root)) return;
      var key = stableKey(control, root, index);
      if (Object.prototype.hasOwnProperty.call(details.values, key)) {
        writeControl(control, details.values[key]);
        applied += 1;
      }
    });
    applying = false;
    if (announce) status('Restored ' + applied + ' Setup Details fields.', false);
    return applied > 0;
  }

  function status(message, isError) {
    var root = findPageRoot('details');
    var box = root && root.querySelector('[data-morris-details-status]');
    if (!box) return;
    box.textContent = message;
    box.style.color = isError ? '#ff6b6b' : '#ffd43b';
  }

  function installToolbar() {
    // Clean up any toolbar an older version accidentally inserted in navigation.
    var misplaced = document.querySelectorAll('nav [data-morris-details-tools],.navigation [data-morris-details-tools],.bottom-nav [data-morris-details-tools],[role="navigation"] [data-morris-details-tools]');
    Array.prototype.forEach.call(misplaced, function (toolbar) { toolbar.remove(); });

    var root = findPageRoot('details');
    if (!isSafePageRoot(root) || root.querySelector('[data-morris-details-tools]')) return;

    var bar = document.createElement('div');
    bar.className = 'morris-details-toolbar';
    bar.setAttribute('data-morris-details-tools', 'true');
    bar.setAttribute('data-morris-generated', 'true');
    bar.style.cssText = 'position:static;width:auto;margin:12px 0;padding:12px;border:2px solid #ffd43b;border-radius:12px;background:#1b1026;color:#fff;display:flex;flex-wrap:wrap;gap:8px;align-items:center;';
    bar.innerHTML = '<strong style="width:100%;color:#ffd43b">Complete Setup Details Saving</strong>' +
      '<button type="button" data-save-details style="padding:9px 14px;border:0;border-radius:8px;background:#ff8c1a;color:#111;font-weight:800;cursor:pointer">Save Setup Details</button>' +
      '<button type="button" data-restore-details style="padding:9px 14px;border:0;border-radius:8px;background:#7d3cff;color:#fff;font-weight:800;cursor:pointer">Restore Saved Details</button>' +
      '<span data-morris-details-status style="font-size:.9rem">Every field on this page is included when you save a setup.</span>';

    // Keep the save controls in the Details page, immediately below its heading.
    var pageHeading = root.querySelector('.page-heading');
    if (pageHeading && pageHeading.parentNode === root) {
      root.insertBefore(bar, pageHeading.nextSibling);
    } else {
      var firstHeading = root.querySelector('h1,h2,h3,.page-title,.view-title');
      var headingBlock = firstHeading && firstHeading.closest('.page-heading,header');
      var anchor = headingBlock && root.contains(headingBlock) ? headingBlock : firstHeading;
      if (anchor && anchor.parentNode && root.contains(anchor)) anchor.parentNode.insertBefore(bar, anchor.nextSibling);
      else root.insertBefore(bar, root.firstChild);
    }

    bar.querySelector('[data-save-details]').addEventListener('click', function () { saveLocal(true); });
    bar.querySelector('[data-restore-details]').addEventListener('click', function () {
      var details = lastCloudDetails || localDetails();
      if (!details) status('No saved Setup Details were found for this setup yet.', true);
      else applyDetails(details, true);
    });
  }

  function scheduleLocalSave() {
    if (applying) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () { saveLocal(false); }, 450);
  }

  function attachListeners() {
    document.addEventListener('input', function (event) {
      var root = findPageRoot('details');
      if (root && root.contains(event.target) && !isExcluded(event.target, root)) scheduleLocalSave();
    }, true);
    document.addEventListener('change', function (event) {
      var root = findPageRoot('details');
      if (root && root.contains(event.target) && !isExcluded(event.target, root)) scheduleLocalSave();
    }, true);
    document.addEventListener('click', function (event) {
      var button = event.target.closest && event.target.closest('button,input[type="button"],input[type="submit"],[role="button"]');
      if (!button) return;
      var clue = text(button.textContent || button.value || button.getAttribute('aria-label')).toLowerCase();
      if (/save.*setup|update.*setup|save changes/.test(clue)) saveLocal(false);
    }, true);
  }

  function findJsonContainer(row) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) return null;
    var preferred = ['setup_data','data','setup','details','settings','configuration','setup_json'];
    for (var i = 0; i < preferred.length; i += 1) {
      var key = preferred[i];
      if (row[key] && typeof row[key] === 'object' && !Array.isArray(row[key])) return row[key];
      if (typeof row[key] === 'string') {
        try {
          var parsed = JSON.parse(row[key]);
          if (parsed && typeof parsed === 'object') {
            row[key] = parsed;
            return row[key];
          }
        } catch (_) {}
      }
    }
    var keys = Object.keys(row);
    for (var k = 0; k < keys.length; k += 1) {
      var value = row[keys[k]];
      if (value && typeof value === 'object' && !Array.isArray(value)) return value;
    }
    return null;
  }

  function injectPayload(payload) {
    var details = saveLocal(false) || localDetails();
    var quick = window.MorrisQuickSections && typeof window.MorrisQuickSections.capture === 'function'
      ? window.MorrisQuickSections.capture() : null;
    var rows = Array.isArray(payload) ? payload : [payload];
    rows.forEach(function (row) {
      var container = findJsonContainer(row);
      if (!container) return;
      if (details) container[DETAILS_PAYLOAD_KEY] = details;
      if (quick) container[QUICK_PAYLOAD_KEY] = quick;
    });
    return payload;
  }

  function inspectCloudPayload(payload) {
    var rows = Array.isArray(payload) ? payload : (payload && typeof payload === 'object' ? [payload] : []);
    rows.forEach(function (row) {
      if (!row || typeof row !== 'object') return;
      var candidates = [row, findJsonContainer(row)].filter(Boolean);
      candidates.forEach(function (container) {
        if (container[DETAILS_PAYLOAD_KEY]) {
          lastCloudDetails = container[DETAILS_PAYLOAD_KEY];
          setTimeout(function () { applyDetails(lastCloudDetails, false); }, 80);
        }
        if (container[QUICK_PAYLOAD_KEY] && window.MorrisQuickSections && typeof window.MorrisQuickSections.apply === 'function') {
          setTimeout(function () { window.MorrisQuickSections.apply(container[QUICK_PAYLOAD_KEY]); }, 80);
        }
      });
    });
  }

  function installFetchBridge() {
    if (!window.fetch || window.fetch.__morrisSetupWrapped) return;
    var originalFetch = window.fetch.bind(window);
    var wrapped = function (input, init) {
      var url = typeof input === 'string' ? input : (input && input.url) || '';
      var options = init ? Object.assign({}, init) : {};
      var method = String(options.method || (input && input.method) || 'GET').toUpperCase();
      if (/\/rest\/v1\/setups(?:\?|$)/i.test(url) && /^(POST|PUT|PATCH)$/.test(method) && options.body && typeof options.body === 'string') {
        try { options.body = JSON.stringify(injectPayload(JSON.parse(options.body))); } catch (_) {}
      }
      return originalFetch(input, options).then(function (response) {
        if (/\/rest\/v1\/setups(?:\?|$)/i.test(url)) {
          try { response.clone().json().then(inspectCloudPayload).catch(function () {}); } catch (_) {}
        }
        return response;
      });
    };
    wrapped.__morrisSetupWrapped = true;
    wrapped.__morrisOriginal = originalFetch;
    window.fetch = wrapped;
  }

  function refresh() {
    installToolbar();
    if (lastCloudDetails) applyDetails(lastCloudDetails, false);
  }

  window.MorrisSetupDetailsSave = {
    version: VERSION,
    capture: captureDetails,
    save: saveLocal,
    restore: function () { return applyDetails(lastCloudDetails || localDetails(), true); },
    getContextKey: contextKey,
    injectPayload: injectPayload,
    inspectCloudPayload: inspectCloudPayload
  };

  installFetchBridge();
  attachListeners();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', refresh);
  else refresh();

  var observer = new MutationObserver(function () {
    clearTimeout(observer._timer);
    observer._timer = setTimeout(refresh, 120);
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });
})();
