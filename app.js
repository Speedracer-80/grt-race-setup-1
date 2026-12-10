(() => {
  'use strict';

  const DRAFT_KEY = 'grt.quick.v2.draft';
  const SAVED_KEY = 'grt.quick.v2.setups';
  const LEGACY_DRAFT_KEYS = ['grt-race-setup-draft', 'grtRaceSetupDraft', 'grtSetupDraft', 'grt_draft'];
  const LEGACY_SAVED_KEYS = ['grt-race-setup-saved', 'grtRaceSetups', 'grtSavedSetups', 'savedSetups'];
  const form = document.querySelector('#setupForm');
  const status = document.querySelector('#saveStatus');
  const toast = document.querySelector('#toast');
  const dialog = document.querySelector('#confirmDialog');
  let autosaveTimer;
  let toastTimer;
  let currentId = null;

  const $ = selector => document.querySelector(selector);
  const $$ = selector => [...document.querySelectorAll(selector)];
  const today = () => new Date().toISOString().slice(0, 10);
  const uid = () => crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const parseNumber = value => {
    const n = Number.parseFloat(value);
    return Number.isFinite(n) ? n : 0;
  };
  const percent = (part, total) => total > 0 ? `${(part / total * 100).toFixed(1)}` : '—';
  const escapeFilename = value => (value || 'setup').replace(/[^a-z0-9_-]+/gi, '-').replace(/^-|-$/g, '').toLowerCase();

  function showToast(message) {
    clearTimeout(toastTimer);
    toast.textContent = message;
    toast.classList.add('show');
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
  }

  function serializeForm() {
    const data = {};
    new FormData(form).forEach((value, key) => { data[key] = String(value); });
    return data;
  }

  function applyData(data = {}) {
    [...form.elements].forEach(control => {
      if (!control.name) return;
      control.value = data[control.name] ?? '';
    });
    $$('.segments').forEach(group => setChoice(group.dataset.choice, data[group.dataset.choice] || '', false));
    calculate();
    updateFinishSummary();
  }

  function setChoice(name, value, shouldSave = true) {
    const hidden = form.elements[name];
    if (hidden) hidden.value = value;
    const group = document.querySelector(`[data-choice="${name}"]`);
    if (group) {
      group.querySelectorAll('button').forEach(button => {
        const active = button.dataset.value === value;
        button.classList.toggle('active', active);
        button.setAttribute('aria-pressed', String(active));
      });
    }
    if (shouldSave) scheduleAutosave();
  }

  function calculate() {
    const d = serializeForm();
    const lf = parseNumber(d.lfWeight);
    const rf = parseNumber(d.rfWeight);
    const lr = parseNumber(d.lrWeight);
    const rr = parseNumber(d.rrWeight);
    const total = lf + rf + lr + rr;
    $('#totalWeight').textContent = total > 0 ? total.toFixed(1).replace('.0', '') : '—';
    $('#crossPercent').textContent = percent(rf + lr, total);
    $('#leftPercent').textContent = percent(lf + lr, total);
    $('#rearPercent').textContent = percent(lr + rr, total);

    const frontInputs = [parseNumber(d.lfCircumference), parseNumber(d.rfCircumference)];
    const rearInputs = [parseNumber(d.lrCircumference), parseNumber(d.rrCircumference)];
    const frontReady = frontInputs.every(Boolean);
    const rearReady = rearInputs.every(Boolean);
    const front = frontReady ? Math.abs(frontInputs[1] - frontInputs[0]).toFixed(2) : '—';
    const rear = rearReady ? Math.abs(rearInputs[1] - rearInputs[0]).toFixed(2) : '—';
    $('#frontStagger').textContent = front;
    $('#rearStagger').textContent = rear;
    $('#staggerSummary').textContent = frontReady || rearReady ? `Front ${front} in · Rear ${rear} in` : 'Stagger calculates live';
  }

  function updateFinishSummary() {
    const data = serializeForm();
    const title = $('#finishTitle');
    const summary = $('#finishSummary');
    if (!data.track) {
      title.textContent = 'Ready to save';
      summary.textContent = 'Add a track name so this setup is easy to find.';
      return;
    }
    title.textContent = data.track;
    summary.textContent = [data.date, data.session, data.trackCondition].filter(Boolean).join(' · ') || 'Setup in progress';
  }

  function scheduleAutosave() {
    status.classList.add('saving');
    status.lastChild.textContent = ' Saving…';
    clearTimeout(autosaveTimer);
    autosaveTimer = setTimeout(() => {
      const draft = { version: 2, currentId, updatedAt: new Date().toISOString(), data: serializeForm() };
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
      status.classList.remove('saving');
      status.lastChild.textContent = ' Auto-saved';
    }, 300);
    calculate();
    updateFinishSummary();
  }

  function getSaved() {
    try {
      const parsed = JSON.parse(localStorage.getItem(SAVED_KEY) || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch { return []; }
  }

  function setSaved(items) {
    localStorage.setItem(SAVED_KEY, JSON.stringify(items));
    renderSaved();
  }

  function saveSetup() {
    const data = serializeForm();
    if (!data.track.trim()) {
      showToast('Add the track name before saving.');
      form.elements.track.focus();
      switchPage('quick');
      return;
    }
    const items = getSaved();
    const now = new Date().toISOString();
    const index = currentId ? items.findIndex(item => item.id === currentId) : -1;
    if (index >= 0) {
      items[index] = { ...items[index], updatedAt: now, data };
    } else {
      currentId = uid();
      items.unshift({ id: currentId, createdAt: now, updatedAt: now, data });
    }
    setSaved(items);
    localStorage.setItem(DRAFT_KEY, JSON.stringify({ version: 2, currentId, updatedAt: now, data }));
    status.lastChild.textContent = ' Saved';
    showToast(index >= 0 ? 'Setup updated.' : 'Race setup saved.');
  }

  function switchPage(name, updateHash = true) {
    $$('.tab').forEach(tab => {
      const active = tab.dataset.page === name;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-current', active ? 'page' : 'false');
    });
    $$('[data-page-panel]').forEach(page => page.classList.toggle('active', page.dataset.pagePanel === name));
    if (updateHash) history.replaceState(null, '', name === 'quick' ? location.pathname : `#${name}`);
    if (name === 'saved') renderSaved();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function formatDate(value) {
    if (!value) return 'No date';
    const [year, month, day] = value.split('-').map(Number);
    return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(year, month - 1, day));
  }

  function makeButton(text, className, action, id) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = className;
    button.textContent = text;
    button.dataset.action = action;
    button.dataset.id = id;
    return button;
  }

  function renderSaved() {
    const query = $('#savedSearch').value.trim().toLowerCase();
    const sort = $('#savedSort').value;
    let items = getSaved();
    $('#savedCount').textContent = items.length;
    items = items.filter(item => {
      const d = item.data || {};
      return [d.track, d.date, d.driver, d.session, d.trackCondition].join(' ').toLowerCase().includes(query);
    });
    items.sort((a, b) => sort === 'oldest' ? a.updatedAt.localeCompare(b.updatedAt) : sort === 'track' ? (a.data.track || '').localeCompare(b.data.track || '') : b.updatedAt.localeCompare(a.updatedAt));

    const list = $('#savedList');
    list.replaceChildren();
    $('#emptySaved').classList.toggle('show', items.length === 0);
    items.forEach(item => {
      const d = item.data || {};
      const card = document.createElement('article');
      card.className = 'saved-card';
      const content = document.createElement('div');
      const title = document.createElement('h2');
      title.textContent = d.track || 'Untitled setup';
      const meta = document.createElement('div');
      meta.className = 'saved-meta';
      [formatDate(d.date), d.session, d.trackCondition, d.driver && `Driver: ${d.driver}`].filter(Boolean).forEach(text => {
        const span = document.createElement('span'); span.textContent = text; meta.append(span);
      });
      const weights = ['lfWeight','rfWeight','lrWeight','rrWeight'].map(key => parseNumber(d[key]));
      const total = weights.reduce((sum, n) => sum + n, 0);
      const stats = document.createElement('div');
      stats.className = 'saved-stats';
      if (total) {
        [`${total.toFixed(0)} lb`, `${percent(weights[1] + weights[2], total)}% cross`, `${percent(weights[2] + weights[3], total)}% rear`].forEach(text => {
          const span = document.createElement('span'); span.textContent = text; stats.append(span);
        });
      }
      content.append(title, meta, stats);
      const actions = document.createElement('div');
      actions.className = 'saved-actions';
      actions.append(
        makeButton('Open', 'btn btn-primary', 'open', item.id),
        makeButton('Copy', 'btn btn-ghost', 'copy', item.id),
        makeButton('Delete', 'btn btn-ghost', 'delete', item.id)
      );
      card.append(content, actions);
      list.append(card);
    });
  }

  async function askConfirm(title, text, confirmLabel = 'Continue') {
    if (!dialog.showModal) return window.confirm(`${title}\n\n${text}`);
    $('#dialogTitle').textContent = title;
    $('#dialogText').textContent = text;
    $('#dialogConfirm').textContent = confirmLabel;
    dialog.showModal();
    return new Promise(resolve => dialog.addEventListener('close', () => resolve(dialog.returnValue === 'confirm'), { once: true }));
  }

  async function newBlank() {
    if (hasMeaningfulData() && !await askConfirm('Start a new setup?', 'Your current draft will be cleared. Saved setups will not be changed.', 'Start new')) return;
    currentId = null;
    form.reset();
    setChoice('session', '', false);
    setChoice('trackCondition', '', false);
    form.elements.date.value = today();
    scheduleAutosave();
    switchPage('quick');
    form.elements.track.focus();
    showToast('New blank setup ready.');
  }

  function hasMeaningfulData() {
    const d = serializeForm();
    return Object.entries(d).some(([key, value]) => key !== 'date' && String(value).trim());
  }

  function loadSaved(id, copy = false) {
    const item = getSaved().find(saved => saved.id === id);
    if (!item) return;
    applyData(item.data);
    currentId = copy ? null : item.id;
    if (copy) form.elements.date.value = today();
    scheduleAutosave();
    switchPage('quick');
    showToast(copy ? 'Copied as a new setup.' : 'Saved setup opened.');
  }

  async function deleteSaved(id) {
    const item = getSaved().find(saved => saved.id === id);
    if (!item) return;
    if (!await askConfirm('Delete this setup?', `${item.data?.track || 'This setup'} will be removed from this device.`, 'Delete')) return;
    setSaved(getSaved().filter(saved => saved.id !== id));
    if (currentId === id) currentId = null;
    showToast('Setup deleted.');
  }

  function copyLast() {
    const latest = getSaved().sort((a,b) => b.updatedAt.localeCompare(a.updatedAt))[0];
    if (!latest) return showToast('Save one setup first, then you can reuse it.');
    loadSaved(latest.id, true);
  }

  function exportAll() {
    const items = getSaved();
    if (!items.length) return showToast('There are no saved setups to back up.');
    const payload = { app: 'GRT Race Setup', version: 2, exportedAt: new Date().toISOString(), setups: items };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `grt-race-setup-backup-${today()}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    showToast(`${items.length} setup${items.length === 1 ? '' : 's'} backed up.`);
  }

  function normalizeImported(payload) {
    const array = Array.isArray(payload) ? payload : payload?.setups;
    if (!Array.isArray(array)) throw new Error('No setup list found');
    return array.map(raw => {
      const data = raw.data && typeof raw.data === 'object' ? raw.data : raw;
      if (!looksLikeSetup(data)) return null;
      return {
        id: raw.id || uid(),
        createdAt: raw.createdAt || new Date().toISOString(),
        updatedAt: raw.updatedAt || raw.createdAt || new Date().toISOString(),
        data: mapLegacyData(data)
      };
    }).filter(Boolean);
  }

  function looksLikeSetup(data) {
    if (!data || typeof data !== 'object') return false;
    const keys = Object.keys(data).map(k => k.toLowerCase());
    return keys.some(k => ['track','date','lfweight','rfweight','lrweight','rrweight'].includes(k));
  }

  function mapLegacyData(data) {
    const mapped = { ...data };
    const aliases = {
      trackName: 'track', car: 'carNumber', condition: 'trackCondition',
      leftFrontWeight: 'lfWeight', rightFrontWeight: 'rfWeight', leftRearWeight: 'lrWeight', rightRearWeight: 'rrWeight',
      lf: 'lfWeight', rf: 'rfWeight', lr: 'lrWeight', rr: 'rrWeight'
    };
    Object.entries(aliases).forEach(([oldKey,newKey]) => {
      if (mapped[newKey] == null && mapped[oldKey] != null) mapped[newKey] = String(mapped[oldKey]);
    });
    return mapped;
  }

  async function importFile(file) {
    try {
      const payload = JSON.parse(await file.text());
      const incoming = normalizeImported(payload);
      if (!incoming.length) throw new Error('No recognizable setups');
      const byId = new Map(getSaved().map(item => [item.id, item]));
      incoming.forEach(item => byId.set(item.id, item));
      setSaved([...byId.values()]);
      showToast(`${incoming.length} setup${incoming.length === 1 ? '' : 's'} imported.`);
      switchPage('saved');
    } catch (error) {
      console.error(error);
      showToast('That file is not a valid GRT setup backup.');
    } finally {
      $('#importFile').value = '';
    }
  }

  function migrateLegacyData() {
    if (!localStorage.getItem(DRAFT_KEY)) {
      for (const key of LEGACY_DRAFT_KEYS) {
        try {
          const raw = JSON.parse(localStorage.getItem(key));
          const data = raw?.data || raw;
          if (looksLikeSetup(data)) {
            localStorage.setItem(DRAFT_KEY, JSON.stringify({ version: 2, currentId: null, updatedAt: new Date().toISOString(), data: mapLegacyData(data) }));
            break;
          }
        } catch { /* Ignore unrelated legacy values. */ }
      }
    }
    if (!localStorage.getItem(SAVED_KEY)) {
      for (const key of LEGACY_SAVED_KEYS) {
        try {
          const raw = JSON.parse(localStorage.getItem(key));
          const setups = normalizeImported(raw);
          if (setups.length) {
            localStorage.setItem(SAVED_KEY, JSON.stringify(setups));
            showToast(`${setups.length} older setup${setups.length === 1 ? '' : 's'} restored.`);
            break;
          }
        } catch { /* Ignore unknown legacy formats. */ }
      }
    }
  }

  function restoreDraft() {
    migrateLegacyData();
    try {
      const draft = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null');
      if (draft?.data) {
        currentId = draft.currentId || null;
        applyData(draft.data);
      } else {
        form.elements.date.value = today();
      }
    } catch {
      form.elements.date.value = today();
    }
  }

  function bindEvents() {
    form.addEventListener('input', scheduleAutosave);
    form.addEventListener('change', scheduleAutosave);
    $$('.segments').forEach(group => group.addEventListener('click', event => {
      const button = event.target.closest('button[data-value]');
      if (button) setChoice(group.dataset.choice, button.dataset.value);
    }));
    $$('.tab').forEach(tab => tab.addEventListener('click', () => switchPage(tab.dataset.page)));
    $$('[data-go]').forEach(button => button.addEventListener('click', () => switchPage(button.dataset.go)));
    ['#saveBtn','#finishSaveBtn'].forEach(selector => $(selector).addEventListener('click', saveSetup));
    $('#newBtn').addEventListener('click', newBlank);
    $('#copyLastBtn').addEventListener('click', copyLast);
    $('#printBtn').addEventListener('click', () => window.print());
    $('#exportBtn').addEventListener('click', exportAll);
    $('#importBtn').addEventListener('click', () => $('#importFile').click());
    $('#importFile').addEventListener('change', event => event.target.files[0] && importFile(event.target.files[0]));
    $('#savedSearch').addEventListener('input', renderSaved);
    $('#savedSort').addEventListener('change', renderSaved);
    $('#savedList').addEventListener('click', event => {
      const button = event.target.closest('button[data-action]');
      if (!button) return;
      if (button.dataset.action === 'open') loadSaved(button.dataset.id);
      if (button.dataset.action === 'copy') loadSaved(button.dataset.id, true);
      if (button.dataset.action === 'delete') deleteSaved(button.dataset.id);
    });
  }

  function init() {
    bindEvents();
    restoreDraft();
    calculate();
    updateFinishSummary();
    renderSaved();
    const initialPage = ['details','notes','saved'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'quick';
    switchPage(initialPage, false);
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('./service-worker.js').catch(console.warn);
  }

  init();
})();
