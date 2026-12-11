/*
 * Morris Racing — Scale Weights Bite add-on
 * Bite is calculated as Left Rear (LR) minus Right Rear (RR).
 * This file is intentionally self-contained so it can be added without
 * replacing app.js, config.js, or any Supabase settings.
 */
(() => {
  'use strict';

  const ADDON_ID = 'morris-racing-bite-addon';
  const VALUE_ID = 'morris-racing-bite-value';
  const STYLE_ID = 'morris-racing-bite-style';
  const SCRIPT_VERSION = '20261211-1';

  const wheelAliases = {
    lf: ['lf', 'leftfront', 'frontleft', 'lfweight', 'leftfrontweight', 'weightlf', 'scalelf'],
    rf: ['rf', 'rightfront', 'frontright', 'rfweight', 'rightfrontweight', 'weightrf', 'scalerf'],
    lr: ['lr', 'leftrear', 'rearleft', 'lrweight', 'leftrearweight', 'weightlr', 'scalelr'],
    rr: ['rr', 'rightrear', 'rearright', 'rrweight', 'rightrearweight', 'weightrr', 'scalerr']
  };

  let currentInputs = null;
  let observer = null;
  let rescanQueued = false;

  function normalize(value) {
    return String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
  }

  function textForInput(input) {
    const pieces = [
      input.id,
      input.name,
      input.getAttribute('aria-label'),
      input.getAttribute('placeholder'),
      input.getAttribute('data-wheel'),
      input.getAttribute('data-corner'),
      input.getAttribute('data-field')
    ];

    if (input.id && window.CSS && typeof window.CSS.escape === 'function') {
      const externalLabel = document.querySelector(`label[for="${CSS.escape(input.id)}"]`);
      if (externalLabel) pieces.push(externalLabel.textContent);
    } else if (input.id) {
      const labels = Array.from(document.querySelectorAll('label[for]'));
      const externalLabel = labels.find((label) => label.getAttribute('for') === input.id);
      if (externalLabel) pieces.push(externalLabel.textContent);
    }

    const wrappingLabel = input.closest('label');
    if (wrappingLabel) pieces.push(wrappingLabel.textContent);

    const fieldContainer = input.closest('.field, .form-field, .input-group, .weight-field, .corner-weight, [data-field]');
    if (fieldContainer) pieces.push(fieldContainer.textContent);

    return normalize(pieces.filter(Boolean).join(' '));
  }

  function classifyInput(input) {
    const text = textForInput(input);
    if (!text) return null;

    for (const [corner, aliases] of Object.entries(wheelAliases)) {
      if (aliases.some((alias) => text === alias || text.includes(alias))) return corner;
    }
    return null;
  }

  function inputsIn(root) {
    const found = {};
    const candidates = Array.from(root.querySelectorAll('input[type="number"], input[inputmode="decimal"], input[inputmode="numeric"], input:not([type])'));

    for (const input of candidates) {
      const corner = classifyInput(input);
      if (corner && !found[corner]) found[corner] = input;
    }
    return found;
  }

  function hasAllCorners(inputs) {
    return Boolean(inputs.lf && inputs.rf && inputs.lr && inputs.rr);
  }

  function findScaleSection() {
    const headings = Array.from(document.querySelectorAll('h1, h2, h3, h4, legend, [role="heading"], .section-title, .card-title'));
    const heading = headings.find((element) => /scale\s*weights?/i.test(element.textContent || ''));

    if (heading) {
      let candidate = heading.parentElement;
      const candidates = [];
      for (let depth = 0; candidate && candidate !== document.body && depth < 7; depth += 1) {
        candidates.push(candidate);
        candidate = candidate.parentElement;
      }

      for (const possibleRoot of candidates) {
        const found = inputsIn(possibleRoot);
        if (hasAllCorners(found)) return { section: possibleRoot, inputs: found };
      }
    }

    const found = inputsIn(document);
    if (hasAllCorners(found)) {
      const commonSection = found.lr.closest('section, fieldset, article, .card, .panel, .detail-section, [data-section]');
      return { section: commonSection || document.body, inputs: found };
    }

    return null;
  }

  function ensureStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      #${ADDON_ID} {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 1rem;
        min-width: 8.5rem;
        padding: 0.8rem 1rem;
        border: 2px solid #ffbf00;
        border-radius: 0.9rem;
        background: linear-gradient(135deg, rgba(91, 33, 182, 0.96), rgba(0, 0, 0, 0.96));
        color: #fff;
        box-shadow: 0 0.4rem 1rem rgba(0, 0, 0, 0.22);
      }
      #${ADDON_ID} .bite-label { font-weight: 800; letter-spacing: 0.02em; }
      #${ADDON_ID} .bite-formula { display: block; margin-top: 0.15rem; color: #ffd666; font-size: 0.72rem; font-weight: 650; }
      #${VALUE_ID} { color: #ff9d2e; font-size: 1.25rem; font-weight: 900; white-space: nowrap; }
      @media (max-width: 560px) {
        #${ADDON_ID} { width: 100%; box-sizing: border-box; }
      }
      @media print {
        #${ADDON_ID} { box-shadow: none; border-color: #555; background: #fff; color: #000; }
        #${ADDON_ID} .bite-formula, #${VALUE_ID} { color: #000; }
      }
    `;
    document.head.appendChild(style);
  }

  function findSummaryContainer(section) {
    const selectors = [
      '[data-weight-summary]',
      '.weight-summary',
      '.scale-summary',
      '.calculation-grid',
      '.calculations',
      '.stats-grid',
      '.summary-grid',
      '.metric-grid',
      '.results-grid',
      '.weight-results'
    ];

    for (const selector of selectors) {
      const container = section.querySelector(selector);
      if (container) return container;
    }
    return section;
  }

  function ensureBiteCard(section) {
    let card = document.getElementById(ADDON_ID);
    if (card && !section.contains(card)) card.remove();
    card = document.getElementById(ADDON_ID);

    if (!card) {
      card = document.createElement('div');
      card.id = ADDON_ID;
      card.className = 'metric-card stat-card weight-stat bite-stat';
      card.setAttribute('data-calculation', 'bite');
      card.setAttribute('aria-live', 'polite');
      card.innerHTML = `
        <div>
          <span class="bite-label">Bite</span>
          <span class="bite-formula">LR − RR</span>
        </div>
        <output id="${VALUE_ID}" for="">—</output>
      `;
      findSummaryContainer(section).appendChild(card);
    }

    return card;
  }

  function numberFrom(input) {
    const value = Number.parseFloat(input.value);
    return Number.isFinite(value) ? value : null;
  }

  function formatPounds(value) {
    const rounded = Math.round(value * 10) / 10;
    const digits = Number.isInteger(rounded) ? 0 : 1;
    const sign = rounded > 0 ? '+' : '';
    return `${sign}${rounded.toFixed(digits)} lb`;
  }

  function updateBite() {
    if (!currentInputs || !currentInputs.lr || !currentInputs.rr) return;
    const output = document.getElementById(VALUE_ID);
    if (!output) return;

    const leftRear = numberFrom(currentInputs.lr);
    const rightRear = numberFrom(currentInputs.rr);
    output.value = leftRear === null || rightRear === null ? '—' : formatPounds(leftRear - rightRear);
    output.textContent = output.value;
    output.setAttribute('for', [currentInputs.lr.id, currentInputs.rr.id].filter(Boolean).join(' '));
  }

  function bindInputs(inputs) {
    if (currentInputs) {
      Object.values(currentInputs).forEach((input) => {
        input.removeEventListener('input', updateBite);
        input.removeEventListener('change', updateBite);
      });
    }

    currentInputs = inputs;
    Object.values(currentInputs).forEach((input) => {
      input.addEventListener('input', updateBite);
      input.addEventListener('change', updateBite);
    });
  }

  function installOrRefresh() {
    rescanQueued = false;
    const match = findScaleSection();
    if (!match) return;

    ensureStyles();
    ensureBiteCard(match.section);

    const inputsChanged = !currentInputs || Object.keys(match.inputs).some((key) => currentInputs[key] !== match.inputs[key]);
    if (inputsChanged) bindInputs(match.inputs);
    updateBite();
  }

  function queueRescan() {
    if (rescanQueued) return;
    rescanQueued = true;
    window.requestAnimationFrame(installOrRefresh);
  }

  function start() {
    installOrRefresh();

    observer = new MutationObserver(queueRescan);
    observer.observe(document.body, { childList: true, subtree: true });

    // Covers app-driven form loads that set input.value without firing an event.
    window.setInterval(() => {
      const card = document.getElementById(ADDON_ID);
      if (!card || !currentInputs || !document.contains(currentInputs.lr) || !document.contains(currentInputs.rr)) {
        installOrRefresh();
      } else {
        updateBite();
      }
    }, 500);

    document.addEventListener('click', queueRescan, true);
    window.addEventListener('hashchange', queueRescan);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  } else {
    start();
  }

  window.MorrisRacingBiteAddon = {
    version: SCRIPT_VERSION,
    refresh: installOrRefresh,
    formula: 'LR - RR',
    calculate(leftRear, rightRear) {
      const lr = Number.parseFloat(leftRear);
      const rr = Number.parseFloat(rightRear);
      return Number.isFinite(lr) && Number.isFinite(rr) ? lr - rr : null;
    }
  };
})();
