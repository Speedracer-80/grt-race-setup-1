/* My Race Tracker v2.1.1 — reliable Quick Setup save button and local draft safety */
(function () {
  'use strict';

  if (window.MyRaceTrackerQuickSave && window.MyRaceTrackerQuickSave.version) return;

  var VERSION = '2.1.1';
  var DRAFT_PREFIX = 'my-race-tracker-quick-draft:';
  var installed = false;

  function byId(id) { return document.getElementById(id); }
  function clean(value) { return String(value == null ? '' : value).trim(); }

  function quickRoot() {
    return byId('quickPage') || byId('quick-page') || document.querySelector('[data-page="quick"],.quick-page,.quick-setup');
  }

  function setupForm() {
    var root = quickRoot();
    return byId('setupForm') || (root && root.querySelector('form')) || null;
  }

  function contextKey() {
    var parts = ['driverSelect', 'carSelect', 'setupDate', 'track'].map(function (id) {
      return clean(byId(id) && byId(id).value);
    }).filter(Boolean);
    return parts.join('|').toLowerCase().replace(/[^a-z0-9|_-]+/g, '-').slice(0, 180) || 'current';
  }

  function captureDraft() {
    var form = setupForm();
    if (!form) return null;
    var fields = {};
    Array.prototype.forEach.call(form.querySelectorAll('input,select,textarea'), function (control, index) {
      if (/^(password|file|submit|button|reset)$/i.test(control.type || '')) return;
      var key = control.id || control.name || ('field-' + index);
      if (control.type === 'checkbox' || control.type === 'radio') fields[key] = !!control.checked;
      else fields[key] = control.value;
    });
    var quick = null;
    if (window.MorrisQuickSections && typeof window.MorrisQuickSections.save === 'function') {
      quick = window.MorrisQuickSections.save();
    } else if (window.MorrisQuickSections && typeof window.MorrisQuickSections.capture === 'function') {
      quick = window.MorrisQuickSections.capture();
    }
    return { version: VERSION, savedAt: new Date().toISOString(), context: contextKey(), fields: fields, quick: quick };
  }

  function saveDraft() {
    var draft = captureDraft();
    if (!draft) return null;
    try { localStorage.setItem(DRAFT_PREFIX + draft.context, JSON.stringify(draft)); } catch (_) {}
    try { localStorage.setItem(DRAFT_PREFIX + 'latest', JSON.stringify(draft)); } catch (_) {}
    return draft;
  }

  function ensureStatus(button) {
    var status = document.querySelector('[data-mrt-quick-save-status]');
    if (status) return status;
    status = document.createElement('div');
    status.setAttribute('data-mrt-quick-save-status', 'true');
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    status.style.cssText = 'width:100%;margin-top:6px;text-align:center;color:#ffd43b;font-size:.85rem;';
    var host = button.closest('.sticky-save') || button.parentElement;
    if (host) host.appendChild(status);
    return status;
  }

  function setStatus(message, isError) {
    var status = document.querySelector('[data-mrt-quick-save-status]');
    if (!status) return;
    status.textContent = message;
    status.style.color = isError ? '#ff8b8b' : '#ffd43b';
  }

  function missingRequired() {
    var checks = [
      ['setupName', 'setup name'],
      ['driverSelect', 'driver'],
      ['carSelect', 'car']
    ];
    return checks.filter(function (item) {
      var control = byId(item[0]);
      return control && !clean(control.value);
    });
  }

  function ensureButton() {
    var form = setupForm();
    if (!form) return null;
    var button = byId('saveSetupBtn');
    if (!button) {
      button = Array.prototype.find.call(form.querySelectorAll('button[type="submit"],input[type="submit"]'), function (item) {
        return /save/i.test(item.textContent || item.value || '');
      });
    }
    if (!button) {
      var host = form.querySelector('.sticky-save') || form;
      button = document.createElement('button');
      button.id = 'saveSetupBtn';
      button.type = 'submit';
      button.className = 'primary big';
      host.appendChild(button);
    }
    if (button.tagName === 'INPUT') button.value = 'Save Quick Setup to My Account';
    else button.textContent = 'Save Quick Setup to My Account';
    button.setAttribute('data-mrt-quick-save', VERSION);
    button.style.maxWidth = '560px';
    button.style.width = '100%';
    ensureStatus(button);
    return button;
  }

  function onSaveAttempt(event) {
    saveDraft();
    var missing = missingRequired();
    if (missing.length) {
      setStatus('Draft saved on this device. Add ' + missing.map(function (item) { return item[1]; }).join(', ') + ' to save it to your account.', true);
    } else {
      setStatus('Saving Quick Setup to your account…', false);
    }
  }

  function observeResult() {
    var toast = byId('toast');
    if (!toast || toast.__mrtQuickSaveObserved) return;
    toast.__mrtQuickSaveObserved = true;
    new MutationObserver(function () {
      var message = clean(toast.textContent);
      if (!message) return;
      if (/setup saved|saved to your account|copy saved/i.test(message)) setStatus('Quick Setup saved to your account.', false);
      else if (/fail|error|log in|choose|give this setup/i.test(message)) setStatus(message, true);
    }).observe(toast, { childList: true, characterData: true, subtree: true, attributes: true });
  }

  function install() {
    var form = setupForm();
    var button = ensureButton();
    if (!form || !button) return;
    if (!button.__mrtQuickSaveBound) {
      button.__mrtQuickSaveBound = true;
      button.addEventListener('click', onSaveAttempt, true);
    }
    if (!form.__mrtQuickSaveBound) {
      form.__mrtQuickSaveBound = true;
      form.addEventListener('submit', function () { saveDraft(); }, true);
    }
    observeResult();
    installed = true;
  }

  window.MyRaceTrackerQuickSave = {
    version: VERSION,
    saveDraft: saveDraft,
    captureDraft: captureDraft,
    install: install,
    get installed() { return installed; }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install);
  else install();

  var observer = new MutationObserver(function () {
    clearTimeout(observer._timer);
    observer._timer = setTimeout(install, 100);
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });
})();
