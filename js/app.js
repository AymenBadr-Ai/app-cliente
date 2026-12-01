/* المنصوري للذهب والمجوهرات — Instagram profile PWA */

const LS_LAYOUT = 'grid-layout-v1';
const CFG_KEY = 'app-config';

// ===== state =====
const state = {
  photos: [],
  months: new Set(),
  localLayout: {},
  repoLayout: {},
};
let manageMode = false;
let selectedCell = null; // {month, photoId|null, slot}

// ===== elements =====
const grid = document.getElementById('grid');
const empty = document.getElementById('empty');
const lightbox = document.getElementById('lightbox');
const lightboxImg = document.getElementById('lightboxImg');
const lightboxCaption = document.getElementById('lightboxCaption');
const monthFilterBtn = document.getElementById('monthFilterBtn');
const monthFilterMenu = document.getElementById('monthFilterMenu');
const monthFilterLabel = document.getElementById('monthFilterLabel');
const monthAll = document.getElementById('monthAll');
const manageBtn = document.getElementById('manageBtn');
const manageBar = document.getElementById('manageBar');
const downloadBtn = document.getElementById('downloadBtn');
const downloadMenu = document.getElementById('downloadMenu');
const syncBadge = document.getElementById('syncBadge');
const syncText = document.getElementById('syncText');

const MONTH_LABELS = {
  '2026-09': 'Sept 2026',
  '2026-10': 'Oct 2026',
  '2026-11': 'Nov 2026',
  '2026-12': 'Déc 2026',
};

const FrenchMonthNames = {
  '2026-09': 'septembre-2026',
  '2026-10': 'octobre-2026',
  '2026-11': 'novembre-2026',
  '2026-12': 'decembre-2026',
};

const CAROUSEL_ICON = `<svg xmlns="http://www.w3.org/2000/svg" aria-label="Carrousel" fill="currentColor" height="20" role="img" viewBox="0 0 48 48" width="20"><title>Carrousel</title><path d="M34.8 29.7V11c0-2.9-2.3-5.2-5.2-5.2H11c-2.9 0-5.2 2.3-5.2 5.2v18.7c0 2.9 2.3 5.2 5.2 5.2h18.7c2.8-.1 5.1-2.4 5.1-5.2zM39.2 15v16.1c0 4.5-3.7 8.2-8.2 8.2H14.9c-.6 0-.9.7-.5 1.1 1 1.1 2.4 1.8 4.1 1.8h13.4c5.7 0 10.3-4.6 10.3-10.3V18.5c0-1.6-.7-3.1-1.8-4.1-.5-.4-1.2 0-1.2.6z"/></svg>`;
const DOWNLOAD_ICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="m6 11 6 6 6-6"/><path d="M5 21h14"/></svg>`;

function monthLabel(m) { return MONTH_LABELS[m] || m; }

function getConfig() {
  try {
    const raw = localStorage.getItem(CFG_KEY);
    if (raw) {
      const c = JSON.parse(raw);
      const parts = (c.full || '').split('/').map(x => x.trim());
      return { owner: parts[0] || '', repo: parts[1] || '', full: c.full || '', token: c.token || '' };
    }
  } catch (e) { /* ignore */ }
  return { owner: '', repo: '', full: '', token: '' };
}

function loadLayout() {
  try {
    const raw = localStorage.getItem(LS_LAYOUT);
    if (raw) return JSON.parse(raw);
  } catch (e) { /* ignore */ }
  return {};
}
function saveLayoutLocal(layout) {
  try { localStorage.setItem(LS_LAYOUT, JSON.stringify(layout)); } catch (e) { /* ignore */ }
}

function monthPhotos(month) {
  return state.photos.filter(p => p.month === month).sort((a, b) => a.id.localeCompare(b.id));
}

function defaultLayoutFor(photos) {
  const arr = new Array(15).fill(null);
  photos.forEach((p, i) => { if (i < 15) arr[i] = p.id; });
  return arr;
}

function effectiveLayout(month, photos) {
  const local = state.localLayout[month];
  if (Array.isArray(local) && local.length === 15) {
    const ids = new Set(photos.map(p => p.id));
    return local.map(id => (id && ids.has(id)) ? id : null);
  }
  const repo = state.repoLayout[month];
  if (Array.isArray(repo) && repo.length === 15) {
    const ids = new Set(photos.map(p => p.id));
    return repo.map(id => (id && ids.has(id)) ? id : null);
  }
  return defaultLayoutFor(photos);
}

function gridPosition(n) {
  const row = 5 - Math.floor((n - 1) / 3);
  const col = ((n - 1) % 3) + 1;
  return { row, col };
}

function fileNameFromId(id) {
  return String(id).split('/').pop() || 'photo.jpg';
}

function getMonthOptions() {
  return [...new Set(state.photos.map(p => p.month))].sort().reverse();
}

function labelForMonths() {
  const all = [...document.querySelectorAll('.month-checkbox')].map(c => c.value);
  const sel = all.filter(m => state.months.has(m));
  if (sel.length === 0) return 'Aucun mois';
  if (sel.length === all.length) return 'Tous les mois';
  return sel.map(m => monthLabel(m)).join(' + ');
}

function visiblePhotos() {
  return state.photos.filter(p => state.months.has(p.month));
}

function applyManageUI() {
  grid.querySelectorAll('.grid-item.manage, .slot-empty.manage').forEach(el => {
    if (selectedCell && el.dataset.month === selectedCell.month && Number(el.dataset.slot) === selectedCell.slot) {
      el.classList.add('selected');
    }
  });
}

function render() {
  const counts = {};
  state.photos.forEach(p => { counts[p.month] = (counts[p.month] || 0) + 1; });
  document.querySelectorAll('.month-checkbox').forEach(c => {
    const span = c.parentElement.querySelector('span');
    const small = c.parentElement.querySelector('small');
    if (span) span.textContent = monthLabel(c.value);
    if (small) small.textContent = `${counts[c.value] || 0} photo${counts[c.value] === 1 ? '' : 's'}`;
    c.parentElement.style.display = counts[c.value] ? 'flex' : 'none';
  });

  monthFilterLabel.textContent = labelForMonths();
  monthAll.checked = [...document.querySelectorAll('.month-checkbox')].every(c => c.checked);
  document.querySelectorAll('.month-checkbox').forEach(c => c.checked = state.months.has(c.value));

  const months = getMonthOptions().filter(m => state.months.has(m));
  grid.innerHTML = '';
  empty.style.display = visiblePhotos().length ? 'none' : 'block';

  let blockOffset = 0;
  months.forEach((month) => {
    const photos = monthPhotos(month);
    if (photos.length === 0) return;
    const slots = effectiveLayout(month, photos);

    for (let n = 1; n <= 15; n++) {
      const pos = gridPosition(n);
      const blockRow = blockOffset + pos.row;
      const id = slots[n - 1];
      const photo = id ? photos.find(p => p.id === id) : null;

      if (photo) {
        const item = document.createElement('div');
        item.className = 'grid-item' + (manageMode ? ' manage' : '');
        item.style.gridRow = blockRow;
        item.style.gridColumn = pos.col;
        item.dataset.slot = n;
        item.dataset.photoId = photo.id;
        item.dataset.month = month;
        item.innerHTML = `<img src="${photo.src}" alt="${fileNameFromId(photo.id)}" loading="lazy" draggable="false">${photo.carousel ? `<span class="grid-badge badge-carousel">${CAROUSEL_ICON}</span>` : ''}${manageMode ? `<span class="slot-badge">${n}</span>` : `<button class="grid-dl" title="Télécharger" aria-label="Télécharger ${fileNameFromId(photo.id)}">${DOWNLOAD_ICON}</button>`}`;

        if (manageMode) {
          item.draggable = true;
          item.addEventListener('dragstart', e => {
            e.dataTransfer.setData('text/plain', photo.id);
            e.dataTransfer.effectAllowed = 'move';
            item.classList.add('dragging');
          });
          item.addEventListener('dragend', () => item.classList.remove('dragging'));
          item.addEventListener('dragover', e => { e.preventDefault(); item.classList.add('drop-target'); });
          item.addEventListener('dragleave', () => item.classList.remove('drop-target'));
          item.addEventListener('drop', e => {
            e.preventDefault();
            item.classList.remove('drop-target');
            const fromId = e.dataTransfer.getData('text/plain');
            if (fromId && fromId !== photo.id) swapPhotos(month, fromId, photo.id);
          });
          item.addEventListener('click', () => manageTap(month, photo.id, n));
        } else {
          item.addEventListener('click', (e) => {
            if (e.target.closest('.grid-dl')) return;
            openLightbox(photo);
          });
          const dl = item.querySelector('.grid-dl');
          if (dl) dl.addEventListener('click', (e) => { e.stopPropagation(); downloadPhoto(photo); });
        }
        grid.appendChild(item);
      } else {
        const slot = document.createElement('div');
        slot.className = 'slot-empty' + (manageMode ? ' manage' : '');
        slot.style.gridRow = blockRow;
        slot.style.gridColumn = pos.col;
        slot.dataset.slot = n;
        slot.dataset.month = month;
        slot.innerHTML = `<div class="slot-empty-ring"></div><span>${manageMode ? `Slot ${n}` : 'Progress…'}</span>`;
        if (manageMode) {
          slot.addEventListener('dragover', e => { e.preventDefault(); slot.classList.add('drop-target'); });
          slot.addEventListener('dragleave', () => slot.classList.remove('drop-target'));
          slot.addEventListener('drop', e => {
            e.preventDefault();
            slot.classList.remove('drop-target');
            const fromId = e.dataTransfer.getData('text/plain');
            if (fromId) movePhotoToSlot(month, fromId, n);
          });
          slot.addEventListener('click', () => manageTap(month, null, n));
        }
        grid.appendChild(slot);
      }
    }
    blockOffset += 5;
  });

  applyManageUI();
}

// ===== manage mode (tap-to-swap) =====
function manageTap(month, photoId, slot) {
  if (!manageMode) return;

  if (selectedCell && selectedCell.month === month && selectedCell.slot === slot) {
    selectedCell = null;
    render();
    return;
  }

  if (!selectedCell) {
    if (photoId === null && slot == null) { selectedCell = null; render(); return; }
    selectedCell = { month, photoId, slot };
    render();
    return;
  }

  if (selectedCell.month !== month) {
    selectedCell = null;
    render();
    return;
  }

  if (photoId) {
    swapPhotos(month, selectedCell.photoId, photoId);
  } else {
    movePhotoToSlot(month, selectedCell.photoId, slot);
  }
  selectedCell = null;
  render();
}

function swapPhotos(month, fromId, toId) {
  const photos = monthPhotos(month);
  const slots = effectiveLayout(month, photos).slice();
  const i = slots.indexOf(fromId);
  const j = slots.indexOf(toId);
  if (i < 0 || j < 0) return;
  [slots[i], slots[j]] = [slots[j], slots[i]];
  commitLayout(month, slots);
}

function movePhotoToSlot(month, photoId, targetSlot) {
  const photos = monthPhotos(month);
  const slots = effectiveLayout(month, photos).slice();
  const i = slots.indexOf(photoId);
  if (i < 0) return;
  const [moved] = slots.splice(i, 1);
  const target = Math.min(15, Math.max(1, targetSlot)) - 1;
  slots.splice(target, 0, moved);
  while (slots.length < 15) slots.push(null);
  slots.length = 15;
  commitLayout(month, slots);
}

function commitLayout(month, slots) {
  const known = new Set(monthPhotos(month).map(p => p.id));
  const clean = slots.map(id => (id && known.has(id)) ? id : null);
  while (clean.length < 15) clean.push(null);
  clean.length = 15;
  const next = { ...state.localLayout, [month]: clean };
  state.localLayout = next;
  saveLayoutLocal(next);
  render();
}

function enterManageMode() {
  manageMode = true;
  selectedCell = null;
  document.body.classList.add('manage-mode');
  manageBtn.textContent = 'Validé';
  manageBar.hidden = false;
  render();
}

function exitManageMode() {
  manageMode = false;
  selectedCell = null;
  document.body.classList.remove('manage-mode');
  manageBtn.textContent = 'Gérer la grille';
  manageBar.hidden = true;
  render();
}

async function validateAndSync() {
  saveLayoutLocal(state.localLayout);
  showSync('Synchro GitHub…');
  try {
    await pushLayout();
    showSync('Synchro ✓');
    setTimeout(hideSync, 2500);
  } catch (e) {
    hideSync();
  }
}

// ===== GitHub sync (client-side, hidden) =====
async function pushLayout() {
  const cfg = getConfig();
  if (!cfg.owner || !cfg.repo || !cfg.token) return;

  const path = 'layout/layout.json';
  const payload = { ...state.localLayout };
  const base = 'https://api.github.com';
  const headers = {
    'Authorization': `Bearer ${cfg.token}`,
    'Accept': 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };

  const getRes = await fetch(`${base}/repos/${cfg.owner}/${cfg.repo}/contents/${path}`, { headers });
  let sha = null;
  if (getRes.ok) {
    const data = await getRes.json();
    sha = data.sha || null;
  }

  const content = btoa(unescape(encodeURIComponent(JSON.stringify(payload, null, 2))));
  const putBody = {
    message: `layout: grille mise à jour (${new Date().toISOString().slice(0, 10)})`,
    content,
  };
  if (sha) putBody.sha = sha;

  const res = await fetch(`${base}/repos/${cfg.owner}/${cfg.repo}/contents/${path}`, {
    method: 'PUT',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify(putBody),
  });
  if (!res.ok) throw new Error(`push failed: ${res.status}`);
}

function showSync(text) {
  syncText.textContent = text;
  syncBadge.hidden = false;
  document.body.classList.add('syncing');
}
function hideSync() {
  syncBadge.hidden = true;
  document.body.classList.remove('syncing');
}

// ===== downloads =====
function downloadPhoto(photo) {
  const a = document.createElement('a');
  a.href = photo.src;
  a.download = fileNameFromId(photo.id);
  document.body.appendChild(a); a.click(); a.remove();
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

async function downloadMonth(month) {
  const photos = monthPhotos(month);
  const slots = effectiveLayout(month, photos);
  const CELL_W = 540, CELL_H = 675;
  const GAP = 6;
  const cols = 3, rows = 5;
  const canvas = document.createElement('canvas');
  canvas.width = cols * CELL_W + (cols + 1) * GAP;
  canvas.height = rows * CELL_H + (rows + 1) * GAP;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (let n = 1; n <= 15; n++) {
    const pos = gridPosition(n);
    const x = GAP + (pos.col - 1) * (CELL_W + GAP);
    const y = GAP + (pos.row - 1) * (CELL_H + GAP);
    const id = slots[n - 1];
    const p = id ? photos.find(pp => pp.id === id) : null;
    if (p) {
      try {
        const img = await loadImage(p.src);
        const scale = Math.max(CELL_W / img.width, CELL_H / img.height);
        const dw = img.width * scale, dh = img.height * scale;
        ctx.drawImage(img, x + (CELL_W - dw) / 2, y + (CELL_H - dh) / 2, dw, dh);
      } catch (e) {
        ctx.fillStyle = '#0A0C0E';
        ctx.fillRect(x, y, CELL_W, CELL_H);
      }
    } else {
      ctx.fillStyle = '#0A0C0E';
      ctx.fillRect(x, y, CELL_W, CELL_H);
      ctx.strokeStyle = '#23282F';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 1, y + 1, CELL_W - 2, CELL_H - 2);
      ctx.fillStyle = '#5B6470';
      ctx.font = '600 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${n}`, x + CELL_W / 2, y + CELL_H / 2 + 7);
    }
  }

  const blob = await new Promise(res => canvas.toBlob(res, 'image/jpeg', 0.9));
  if (!blob) return;
  const name = FrenchMonthNames[month] || month;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `grid-${name}.jpg`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}

async function downloadSelectedMonths() {
  const boxes = [...document.querySelectorAll('.dl-month:checked')];
  const months = boxes.map(b => b.value);
  if (!months.length) return;
  const btn = downloadMenu.querySelector('.dl-go');
  if (btn) { btn.disabled = true; btn.textContent = 'Export…'; }
  for (const m of months) {
    await downloadMonth(m);
    await new Promise(r => setTimeout(r, 500));
  }
  if (btn) { btn.disabled = false; btn.textContent = 'Exporter (JPEG)'; }
  downloadMenu.hidden = true;
}

// ===== lightbox =====
function openLightbox(p) {
  lightboxImg.src = p.src;
  lightboxImg.alt = p.id;
  lightboxCaption.textContent = p.caption || `${monthLabel(p.month)} · ${fileNameFromId(p.id)}`;
  lightbox.style.display = 'flex';
  document.body.style.overflow = 'hidden';
}
function closeLightbox() {
  lightbox.style.display = 'none';
  document.body.style.overflow = '';
}

// ===== filters =====
function updateStateFromCheckboxes() {
  state.months = new Set([...document.querySelectorAll('.month-checkbox')].filter(c => c.checked).map(c => c.value));
  monthAll.checked = [...document.querySelectorAll('.month-checkbox')].every(c => c.checked);
  render();
}

// ===== sync-status polling (PC app pushes this) =====
async function pollSyncStatus() {
  try {
    const r = await fetch(`sync-status.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!r.ok) return;
    const s = await r.json();
    if (s && s.status === 'syncing') {
      showSync('Synchro GitHub…');
    } else if (s && s.status === 'done') {
      if (syncBadge.hidden) return;
      showSync('Synchro ✓');
      setTimeout(hideSync, 2500);
    } else {
      // idle — only hide if we don't know of an own-push in flight
      const ownPush = document.body.classList.contains('syncing');
      if (!ownPush) hideSync();
    }
  } catch (e) { /* offline */ }
}

// ===== init =====
function init() {
  state.localLayout = loadLayout();

  const months = getMonthOptions();
  state.months = new Set(months);

  // remove static hardcoded month checkboxes (keep monthAll + divider)
  monthFilterMenu.querySelectorAll('.month-filter-option').forEach(el => {
    if (el.querySelector('.month-checkbox')) el.remove();
  });
  months.forEach(m => {
    const label = document.createElement('label');
    label.className = 'month-option month-filter-option';
    label.innerHTML = `<input type="checkbox" class="month-checkbox" value="${m}" checked><span>${monthLabel(m)}</span><small></small>`;
    monthFilterMenu.appendChild(label);
    label.querySelector('input').addEventListener('change', updateStateFromCheckboxes);
  });

  downloadMenu.querySelectorAll('.dl-option').forEach(el => el.remove());
  months.forEach(m => {
    const label = document.createElement('label');
    label.className = 'dl-option';
    label.innerHTML = `<input type="checkbox" class="dl-month" value="${m}" checked><span>${monthLabel(m)}</span>`;
    downloadMenu.querySelector('.dl-options').appendChild(label);
  });

  monthFilterBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const open = monthFilterMenu.hidden;
    monthFilterMenu.hidden = !open;
    monthFilterBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  document.addEventListener('click', (e) => {
    if (!e.target.closest('#monthFilter')) {
      monthFilterMenu.hidden = true;
      monthFilterBtn.setAttribute('aria-expanded', 'false');
    }
    if (!e.target.closest('#downloadMenu') && !e.target.closest('#downloadBtn')) {
      downloadMenu.hidden = true;
    }
  });

  monthAll.addEventListener('change', () => {
    const checked = monthAll.checked;
    document.querySelectorAll('.month-checkbox').forEach(c => c.checked = checked);
    updateStateFromCheckboxes();
  });

  manageBtn.addEventListener('click', () => {
    if (manageMode) {
      exitManageMode();
      validateAndSync();
    } else {
      enterManageMode();
    }
  });

  document.querySelectorAll('[data-manage-action]').forEach(b => {
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      const action = b.dataset.manageAction;
      if (action === 'cancel') exitManageMode();
      else if (action === 'validate') { exitManageMode(); validateAndSync(); }
    });
  });

  downloadBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    downloadMenu.hidden = !downloadMenu.hidden;
  });
  const goBtn = downloadMenu.querySelector('.dl-go');
  if (goBtn) goBtn.addEventListener('click', downloadSelectedMonths);

  document.getElementById('lightboxClose').addEventListener('click', closeLightbox);
  lightbox.addEventListener('click', (e) => { if (e.target === lightbox) closeLightbox(); });

  const moreBtn = document.getElementById('moreBtn');
  if (moreBtn) {
    moreBtn.addEventListener('click', () => {
      const bio = document.querySelector('.bio-block');
      if (bio) bio.classList.toggle('expanded');
      moreBtn.textContent = bio && bio.classList.contains('expanded') ? 'less' : 'more';
    });
  }

  const title = document.querySelector('.topbar-title');
  if (title) {
    let taps = 0, lastTap = 0;
    title.addEventListener('click', () => {
      const now = Date.now();
      if (now - lastTap < 1500) taps++;
      else taps = 1;
      lastTap = now;
      if (taps >= 4) { taps = 0; toggleSettings(); }
    });
  }
  document.getElementById('settingsClose')?.addEventListener('click', () => {
    document.getElementById('settingsPanel').hidden = true;
  });
  document.getElementById('settingsSave')?.addEventListener('click', () => {
    const full = document.getElementById('cfgFull').value.trim();
    const token = document.getElementById('cfgToken').value.trim();
    localStorage.setItem(CFG_KEY, JSON.stringify({ full, token }));
    document.getElementById('settingsPanel').hidden = true;
  });

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('service-worker.js').catch(() => {});
  }

  pollSyncStatus();
  setInterval(pollSyncStatus, 12000);

  monthFilterMenu.hidden = true;
  downloadMenu.hidden = true;

  // test/demo hook: open directly in manage mode via #manage
  if (location.hash === '#manage') enterManageMode();
}

async function load() {
  let photos = window.PHOTOS;
  if (!photos) {
    try {
      const r = await fetch('photos.json', { cache: 'no-store' });
      photos = await r.json();
    } catch (e) { photos = []; }
  }
  state.photos = photos || [];

  try {
    const r = await fetch(`layout/layout.json?t=${Date.now()}`, { cache: 'no-store' });
    if (r.ok) state.repoLayout = await r.json();
  } catch (e) { state.repoLayout = {}; }

  init();
  render();
}

function toggleSettings() {
  const panel = document.getElementById('settingsPanel');
  if (!panel) return;
  panel.hidden = !panel.hidden;
  if (!panel.hidden) {
    const cfg = getConfig();
    document.getElementById('cfgFull').value = cfg.full || '';
    document.getElementById('cfgToken').value = cfg.token || '';
  }
}

load();
