'use strict';

const APP_VERSION = 1;
const DRAFT_KEY = 'grtRaceSetupDraftV1';
const LIBRARY_KEY = 'grtRaceSetupLibraryV1';
const cornerCodes = ['lf', 'rf', 'lr', 'rr'];
const cornerLabels = { lf: 'LF', rf: 'RF', lr: 'LR', rr: 'RR' };
const sessions = [
  { key: 'practice', label: 'Practice', color: '#31a7ff' },
  { key: 'heat', label: 'Heat', color: '#ffb020' },
  { key: 'feature', label: 'Feature', color: '#ff416c' }
];
let activeSetupId = null;
let dirty = false;
let autosaveTimer;
let toastTimer;

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

function esc(value = '') {
  return String(value).replace(/[&<>'"]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[char]));
}

function rowInput(field, type = 'text', placeholder = '') {
  const extras = type === 'number' ? ' inputmode="decimal" step="0.01"' : '';
  return `<input type="${type}"${extras} data-field="${field}" placeholder="${placeholder}" aria-label="${field}">`;
}

function buildTables() {
  $('#baselineRows').innerHTML = cornerCodes.map(code => `<tr>
    <td>${cornerLabels[code]}</td>
    <td>${rowInput(`${code}Weight`, 'number', '0')}</td>
    <td>${rowInput(`${code}BaseSpring`, 'number', '0')}</td>
    <td>${rowInput(`${code}BaseShock`, 'text', 'Setting')}</td>
    <td>${rowInput(`${code}BasePsi`, 'number', '0.0')}</td>
    <td>${rowInput(`${code}BaseTireSize`, 'text', 'Size')}</td>
    <td>${rowInput(`${code}RideHeight`, 'number', '0.00')}</td>
    <td>${rowInput(`${code}BaseNotes`, 'text', 'Notes')}</td>
  </tr>`).join('');

  $('#suspensionRows').innerHTML = cornerCodes.map(code => `<tr>
    <td>${cornerLabels[code]}</td>
    <td>${rowInput(`${code}CoilSpring`, 'text', 'Spring')}</td>
    <td>${rowInput(`${code}Compression`, 'text', 'Clicks / setting')}</td>
    <td>${rowInput(`${code}Rebound`, 'text', 'Clicks / setting')}</td>
    <td>${rowInput(`${code}Preload`, 'text', 'Turns / value')}</td>
    <td>${rowInput(`${code}BarHole`, 'text', 'Bar / hole')}</td>
    <td>${rowInput(`${code}BarAngle`, 'text', 'Angle')}</td>
    <td>${rowInput(`${code}TravelNotes`, 'text', 'Travel / notes')}</td>
  </tr>`).join('');

  $('#tireRows').innerHTML = cornerCodes.map(code => `<tr>
    <td>${cornerLabels[code]}</td>
    <td>${rowInput(`${code}ColdPsi`, 'number', '0.0')}</td>
    <td>${rowInput(`${code}HotPsi`, 'number', '0.0')}</td>
    <td>${rowInput(`${code}TireSize`, 'text', 'Size')}</td>
    <td>${rowInput(`${code}Circumference`, 'number', '0.00')}</td>
    <td>${rowInput(`${code}Camber`, 'text', 'Degrees')}</td>
    <td>${rowInput(`${code}Compound`, 'text', 'Compound')}</td>
    <td>${rowInput(`${code}TireNotes`, 'text', 'Notes')}</td>
  </tr>`).join('');

  $('#sessionCards').innerHTML = sessions.map(({ key, label, color }) => `<section class="panel session-card" style="--session-color:${color}">
    <div class="panel-heading"><div><span class="eyebrow">Session notes</span><h2 class="session-label">${label}</h2></div></div>
    <div class="session-form">
      <label>Track condition<input type="text" data-field="${key}Condition" placeholder="Track state"></label>
      <label>Handling in<input type="text" data-field="${key}In" placeholder="Entry"></label>
      <label>Handling center<input type="text" data-field="${key}Center" placeholder="Center"></label>
      <label>Handling off<input type="text" data-field="${key}Off" placeholder="Exit"></label>
      <label class="wide">Changes made<textarea rows="3" data-field="${key}Changes" placeholder="What changed and why?"></textarea></label>
      <label>Result<input type="text" data-field="${key}Result" placeholder="Finish / lap time"></label>
      <label class="wide">Driver comments<textarea rows="3" data-field="${key}Comments" placeholder="Driver feedback"></textarea></label>
    </div>
  </section>`).join('');
}

function allFieldElements() { return $$('[data-field]'); }

function getFieldValue(key) {
  const field = $(`[data-field="${CSS.escape(key)}"]`);
  return field ? field.value : '';
}

function serializeForm() {
  const data = {};
  allFieldElements().forEach(field => { data[field.dataset.field] = field.value; });
  return data;
}

function applyData(data = {}) {
  allFieldElements().forEach(field => {
    field.value = Object.prototype.hasOwnProperty.call(data, field.dataset.field) ? data[field.dataset.field] ?? '' : '';
  });
  syncDuplicateFields();
  updateCalculations();
  updateTitle();
}

function syncDuplicateFields(changedField) {
  const values = {};
  allFieldElements().forEach(field => {
    if (changedField && field.dataset.field === changedField.dataset.field) values[field.dataset.field] = changedField.value;
    else if (!(field.dataset.field in values)) values[field.dataset.field] = field.value;
  });
  allFieldElements().forEach(field => {
    if (field !== changedField && field.dataset.field in values) field.value = values[field.dataset.field];
  });
}

function numberValue(key) {
  const raw = getFieldValue(key).trim();
  if (raw === '') return null;
  const value = Number(raw);
  return Number.isFinite(value) ? value : null;
}

function writeMetric(name, value, decimals = 1) {
  $$(`[data-metric="${name}"]`).forEach(el => { el.textContent = value === null ? '—' : Number(value).toFixed(decimals); });
}

function updateCalculations() {
  const weights = cornerCodes.map(code => numberValue(`${code}Weight`));
  const complete = weights.every(value => value !== null);
  const total = complete ? weights.reduce((sum, value) => sum + value, 0) : null;
  const validTotal = total !== null && total > 0;
  writeMetric('total', validTotal ? total : null, 0);
  writeMetric('cross', validTotal ? ((weights[1] + weights[2]) / total) * 100 : null, 1);
  writeMetric('left', validTotal ? ((weights[0] + weights[2]) / total) * 100 : null, 1);
  writeMetric('rear', validTotal ? ((weights[2] + weights[3]) / total) * 100 : null, 1);
  cornerCodes.forEach((code, index) => {
    $$(`[data-corner-display="${code}"]`).forEach(el => { el.textContent = weights[index] === null ? '—' : weights[index].toFixed(0); });
  });
  const lf = numberValue('lfCircumference');
  const rf = numberValue('rfCircumference');
  const lr = numberValue('lrCircumference');
  const rr = numberValue('rrCircumference');
  writeMetric('frontStagger', lf !== null && rf !== null ? Math.abs(lf - rf) : null, 2);
  writeMetric('rearStagger', lr !== null && rr !== null ? Math.abs(lr - rr) : null, 2);
}

function setupDisplayName(data = serializeForm()) {
  const bits = [data.track, data.session].filter(Boolean);
  return bits.length ? bits.join(' · ') : 'Untitled setup';
}

function updateTitle() {
  $('#currentSetupTitle').textContent = setupDisplayName();
}

function markDirty() {
  dirty = true;
  $('#saveState').innerHTML = '<span class="status-dot" style="background:#ffb020"></span>Saving…';
  clearTimeout(autosaveTimer);
  autosaveTimer = setTimeout(saveDraft, 350);
}

function saveDraft() {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify({ version: APP_VERSION, activeSetupId, data: serializeForm(), updatedAt: new Date().toISOString() }));
    dirty = false;
    $('#saveState').innerHTML = '<span class="status-dot"></span>Draft saved';
    $('#storageStatus').textContent = 'Draft saved on this device';
  } catch (error) {
    $('#saveState').textContent = 'Could not save';
    $('#storageStatus').textContent = 'Storage unavailable';
    showToast('This browser could not save the draft.');
  }
}

function loadDraft() {
  try {
    const parsed = JSON.parse(localStorage.getItem(DRAFT_KEY));
    if (parsed && parsed.data) {
      activeSetupId = parsed.activeSetupId || null;
      applyData(parsed.data);
      return;
    }
  } catch (_) {}
  setDefaultDate();
}

function setDefaultDate() {
  const today = new Date();
  const local = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  $$('[data-field="date"]').forEach(field => { if (!field.value) field.value = local; });
  updateTitle();
}

function getLibrary() {
  try {
    const parsed = JSON.parse(localStorage.getItem(LIBRARY_KEY));
    return Array.isArray(parsed) ? parsed : [];
  } catch (_) { return []; }
}

function setLibrary(items) {
  localStorage.setItem(LIBRARY_KEY, JSON.stringify(items));
}

function openSaveDialog() {
  const dialog = $('#saveDialog');
  const current = getLibrary().find(item => item.id === activeSetupId);
  $('#setupNameInput').value = current?.name || [getFieldValue('track'), getFieldValue('trackCondition'), getFieldValue('session')].filter(Boolean).join(' · ');
  dialog.showModal();
  setTimeout(() => $('#setupNameInput').focus(), 0);
}

function saveToLibrary(name) {
  const items = getLibrary();
  const now = new Date().toISOString();
  const id = activeSetupId || (crypto.randomUUID ? crypto.randomUUID() : `setup-${Date.now()}`);
  const item = { id, name: name.trim(), updatedAt: now, data: serializeForm() };
  const index = items.findIndex(entry => entry.id === id);
  if (index >= 0) items[index] = item; else items.unshift(item);
  setLibrary(items);
  activeSetupId = id;
  saveDraft();
  renderLibraries();
  showToast('Setup saved to your library.');
}

function newSetup() {
  const hasData = Object.values(serializeForm()).some(value => String(value).trim());
  if (hasData && !confirm('Start a new setup? Your current draft will be cleared. Saved setups will stay in the library.')) return;
  activeSetupId = null;
  applyData({});
  setDefaultDate();
  saveDraft();
  navigate('dashboard');
  showToast('New setup ready.');
}

function loadSetup(id) {
  const item = getLibrary().find(entry => entry.id === id);
  if (!item) return;
  activeSetupId = id;
  applyData(item.data);
  saveDraft();
  navigate('dashboard');
  showToast(`Loaded “${item.name}”.`);
}

function duplicateSetup(id) {
  const item = getLibrary().find(entry => entry.id === id);
  if (!item) return;
  activeSetupId = null;
  applyData(item.data);
  saveDraft();
  navigate('dashboard');
  showToast('Copy loaded. Save it with a new name.');
}

function deleteSetup(id) {
  const items = getLibrary();
  const item = items.find(entry => entry.id === id);
  if (!item || !confirm(`Delete “${item.name}”? This cannot be undone.`)) return;
  setLibrary(items.filter(entry => entry.id !== id));
  if (activeSetupId === id) activeSetupId = null;
  saveDraft();
  renderLibraries();
  showToast('Setup deleted.');
}

function formatDate(iso) {
  if (!iso) return 'No date';
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function cardMarkup(item, compact = false) {
  const data = item.data || {};
  const meta = [data.track || 'Track not set', data.session, data.trackCondition].filter(Boolean);
  return `<article class="saved-card" data-search="${esc([item.name, ...meta, data.driver].filter(Boolean).join(' ').toLowerCase())}">
    <span class="eyebrow">${esc(formatDate(data.date || item.updatedAt))}</span>
    <h3>${esc(item.name || 'Untitled setup')}</h3>
    <p>${esc(data.driver || 'Driver not set')}${data.carNumber ? ` · Car ${esc(data.carNumber)}` : ''}</p>
    <div class="saved-meta">${meta.map(value => `<span>${esc(value)}</span>`).join('')}</div>
    <div class="saved-card-actions">
      <button class="button button-primary" type="button" data-load-id="${esc(item.id)}">Load</button>
      ${compact ? '' : `<button class="button button-ghost" type="button" data-duplicate-id="${esc(item.id)}">Copy</button><button class="button button-ghost danger-button" type="button" data-delete-id="${esc(item.id)}">Delete</button>`}
    </div>
  </article>`;
}

function renderLibraries() {
  const items = getLibrary().sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
  $('#recentSetups').innerHTML = items.length ? items.slice(0, 3).map(item => cardMarkup(item, true)).join('') : '<div class="empty-inline">No saved setups yet. Save your first race setup to see it here.</div>';
  const query = $('#setupSearch')?.value.trim().toLowerCase() || '';
  const filtered = items.filter(item => !query || [item.name, item.data?.track, item.data?.driver, item.data?.trackCondition, item.data?.session].filter(Boolean).join(' ').toLowerCase().includes(query));
  $('#savedGrid').innerHTML = filtered.length ? filtered.map(item => cardMarkup(item)).join('') : `<div class="empty-state"><strong>${items.length ? 'No matching setups' : 'Your setup library is empty'}</strong><br>${items.length ? 'Try a different search.' : 'Save the current setup to add it here.'}</div>`;
}

function exportLibrary() {
  const payload = { app: 'GRT Race Setup', version: APP_VERSION, exportedAt: new Date().toISOString(), setups: getLibrary() };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `grt-race-setups-${new Date().toISOString().slice(0, 10)}.json`;
  anchor.click();
  URL.revokeObjectURL(url);
  showToast('Backup downloaded.');
}

async function importLibrary(file) {
  try {
    const parsed = JSON.parse(await file.text());
    if (!parsed || !Array.isArray(parsed.setups)) throw new Error('Invalid format');
    const existing = getLibrary();
    const byId = new Map(existing.map(item => [item.id, item]));
    parsed.setups.forEach(item => {
      if (item && item.id && item.data && typeof item.name === 'string') byId.set(item.id, item);
    });
    setLibrary([...byId.values()]);
    renderLibraries();
    showToast(`Imported ${parsed.setups.length} setup${parsed.setups.length === 1 ? '' : 's'}.`);
  } catch (_) {
    showToast('That file is not a valid GRT setup backup.');
  }
}

function navigate(viewName) {
  $$('.view').forEach(panel => panel.classList.toggle('active', panel.dataset.viewPanel === viewName));
  $$('.nav-item').forEach(button => button.classList.toggle('active', button.dataset.view === viewName));
  $('#sidebar').classList.remove('open');
  $('#menuButton').setAttribute('aria-expanded', 'false');
  window.scrollTo({ top: 0, behavior: 'smooth' });
  history.replaceState(null, '', `#${viewName}`);
  if (viewName === 'saved') renderLibraries();
}

function showToast(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
}

function bindEvents() {
  document.addEventListener('input', event => {
    const field = event.target.closest('[data-field]');
    if (field) {
      syncDuplicateFields(field);
      updateCalculations();
      updateTitle();
      markDirty();
    }
  });
  document.addEventListener('change', event => {
    const field = event.target.closest('[data-field]');
    if (field) {
      syncDuplicateFields(field);
      updateCalculations();
      updateTitle();
      markDirty();
    }
  });
  document.addEventListener('click', event => {
    const nav = event.target.closest('[data-view]');
    const jump = event.target.closest('[data-view-jump]');
    const save = event.target.closest('[data-open-save]');
    const load = event.target.closest('[data-load-id]');
    const duplicate = event.target.closest('[data-duplicate-id]');
    const remove = event.target.closest('[data-delete-id]');
    if (nav) navigate(nav.dataset.view);
    if (jump) navigate(jump.dataset.viewJump);
    if (save) openSaveDialog();
    if (load) loadSetup(load.dataset.loadId);
    if (duplicate) duplicateSetup(duplicate.dataset.duplicateId);
    if (remove) deleteSetup(remove.dataset.deleteId);
  });
  $('#menuButton').addEventListener('click', () => {
    const open = $('#sidebar').classList.toggle('open');
    $('#menuButton').setAttribute('aria-expanded', String(open));
  });
  $('#printButton').addEventListener('click', () => window.print());
  $('#newSetupButton').addEventListener('click', newSetup);
  $('#setupSearch').addEventListener('input', renderLibraries);
  $('#exportButton').addEventListener('click', exportLibrary);
  $('#importButton').addEventListener('click', () => $('#importFile').click());
  $('#importFile').addEventListener('change', event => {
    const file = event.target.files?.[0];
    if (file) importLibrary(file);
    event.target.value = '';
  });
  $('#cancelSave').addEventListener('click', () => $('#saveDialog').close());
  $('#saveForm').addEventListener('submit', event => {
    event.preventDefault();
    const name = $('#setupNameInput').value.trim();
    if (!name) return;
    saveToLibrary(name);
    $('#saveDialog').close();
  });
  window.addEventListener('beforeunload', () => { if (dirty) saveDraft(); });
  window.addEventListener('online', () => { $('#storageStatus').textContent = 'Online · local data ready'; });
  window.addEventListener('offline', () => { $('#storageStatus').textContent = 'Offline · app still available'; });
}

function init() {
  buildTables();
  bindEvents();
  loadDraft();
  renderLibraries();
  updateCalculations();
  const requested = location.hash.slice(1);
  if ($(`[data-view-panel="${CSS.escape(requested)}"]`)) navigate(requested); else navigate('dashboard');
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('service-worker.js').catch(() => {});
}

document.addEventListener('DOMContentLoaded', init);
