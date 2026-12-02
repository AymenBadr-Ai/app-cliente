/* المنصوري للذهب والمجوهرات — Instagram profile PWA */

const LS_LAYOUT = 'grid-layout-v1';
const LS_FRESH = 'grid-layout-fresh-v1';
const CFG_KEY = 'app-config';

// ===== state =====
const state = {
  photos: [],
  months: new Set(),
  localLayout: {},
  repoLayout: {},
  justValidated: false, // local layout shown instantly after the phone validates a move
};
let manageMode = false;
let workingLayout = null; // staged layout while in manage mode (not saved until Validé)
let currentPhoto = null; // {month, photoId|null, slot}

// ===== elements =====
const grid = document.getElementById('grid');
grid.addEventListener('contextmenu', (e) => e.preventDefault());
const empty = document.getElementById('empty');
const lightbox = document.getElementById('lightbox');
const lightboxImg = document.getElementById('lightboxImg');
lightboxImg.addEventListener('contextmenu', (e) => e.preventDefault());
lightboxImg.setAttribute('draggable', 'false');
lightboxImg.addEventListener('dragstart', (e) => e.preventDefault());

// ===== photo zoom (pinch / drag / double-tap / wheel) =====
let photoZoom = 1;
let photoPan = { x: 0, y: 0 };
const ZMIN = 1, ZMAX = 5;

function clampPhotoPan() {
  if (photoZoom <= 1) { photoPan.x = 0; photoPan.y = 0; return; }
  const maxX = Math.max(0, (lightboxImg.clientWidth * photoZoom - lightboxImg.clientWidth) / 2);
  const maxY = Math.max(0, (lightboxImg.clientHeight * photoZoom - lightboxImg.clientHeight) / 2);
  photoPan.x = Math.min(maxX, Math.max(-maxX, photoPan.x));
  photoPan.y = Math.min(maxY, Math.max(-maxY, photoPan.y));
}

function applyPhotoZoom(animate) {
  clampPhotoPan();
  lightboxImg.style.transition = animate ? 'transform 0.25s ease-out' : 'none';
  lightboxImg.style.transform = `translate(${photoPan.x}px, ${photoPan.y}px) scale(${photoZoom})`;
  lightboxImg.style.cursor = photoZoom > 1 ? 'grab' : 'zoom-in';
}

function resetPhotoZoom(animate) {
  photoZoom = 1; photoPan = { x: 0, y: 0 };
  applyPhotoZoom(!!animate);
}

function clampZoom(z) { return Math.min(ZMAX, Math.max(ZMIN, z)); }

// --- pinch (2 fingers) ---
let pinchStart = null;
lightboxEl0 = lightbox;
lightboxEl0.addEventListener('touchstart', (e) => {
  if (e.target !== lightboxImg) return;
  if (e.touches.length === 2) {
    e.preventDefault();
    const [a, b] = e.touches;
    pinchStart = { dist: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), zoom: photoZoom };
  } else if (e.touches.length === 1 && photoZoom > 1) {
    // single-finger pan while zoomed
    e.preventDefault();
    photoPanStart = { x: e.touches[0].clientX, y: e.touches[0].clientY, px: photoPan.x, py: photoPan.y };
  }
}, { passive: false });
lightboxEl0.addEventListener('touchmove', (e) => {
  if (e.target !== lightboxImg) return;
  if (e.touches.length === 2 && pinchStart) {
    e.preventDefault();
    const [a, b] = e.touches;
    const d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    photoZoom = clampZoom(pinchStart.zoom * d / pinchStart.dist);
    applyPhotoZoom(false);
  } else if (e.touches.length === 1 && photoPanStart) {
    e.preventDefault();
    photoPan.x = photoPanStart.px + (e.touches[0].clientX - photoPanStart.x);
    photoPan.y = photoPanStart.py + (e.touches[0].clientY - photoPanStart.y);
    applyPhotoZoom(false);
  }
}, { passive: false });
lightboxEl0.addEventListener('touchend', (e) => {
  if (e.touches.length < 2) pinchStart = null;
  if (e.touches.length === 0) {
    photoPanStart = null;
    if (photoZoom <= 1.05) photoZoom = 1; // snap back to natural
    applyPhotoZoom(true);
  }
});

// --- double-tap to toggle zoom ---
let lastTap = 0;
lightboxEl0.addEventListener('touchend', (e) => {
  if (e.target !== lightboxImg) return;
  if (e.touches.length) return;
  const now = Date.now();
  if (now - lastTap < 350) {
    e.preventDefault();
    if (photoZoom > 1.2) {
      resetPhotoZoom(true);
    } else {
      photoZoom = 2.5;
      applyPhotoZoom(true);
    }
    lastTap = 0; // consume double-tap so a triple-tap doesn't re-trigger
    return;
  }
  lastTap = now;
}, { passive: false });

// --- mouse: drag to pan + wheel zoom (desktop) ---
let mousePan = null;
lightboxEl0.addEventListener('pointerdown', (e) => {
  if (e.target !== lightboxImg) return;
  if (e.pointerType === 'mouse') {
    mousePan = { x: e.clientX, y: e.clientY, px: photoPan.x, py: photoPan.y };
    lightboxImg.style.transition = 'none';
  }
});
lightboxEl0.addEventListener('pointermove', (e) => {
  if (e.target !== lightboxImg || !mousePan) return;
  photoPan.x = mousePan.px + (e.clientX - mousePan.x);
  photoPan.y = mousePan.py + (e.clientY - mousePan.y);
  applyPhotoZoom(false);
});
lightboxEl0.addEventListener('pointerup', () => {
  if (mousePan) {
    mousePan = null;
    applyPhotoZoom(true);
  }
});
lightboxEl0.addEventListener('wheel', (e) => {
  if (e.target !== lightboxImg) return;
  e.preventDefault();
  photoZoom = clampZoom(photoZoom * (e.deltaY > 0 ? 0.9 : 1.1));
  applyPhotoZoom(false);
}, { passive: false });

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
const syncRing = document.getElementById('syncRing');


const CAROUSEL_ICON = `<svg xmlns="http://www.w3.org/2000/svg" aria-label="Carrousel" fill="currentColor" height="20" role="img" viewBox="0 0 48 48" width="20"><title>Carrousel</title><path d="M34.8 29.7V11c0-2.9-2.3-5.2-5.2-5.2H11c-2.9 0-5.2 2.3-5.2 5.2v18.7c0 2.9 2.3 5.2 5.2 5.2h18.7c2.8-.1 5.1-2.4 5.1-5.2zM39.2 15v16.1c0 4.5-3.7 8.2-8.2 8.2H14.9c-.6 0-.9.7-.5 1.1 1 1.1 2.4 1.8 4.1 1.8h13.4c5.7 0 10.3-4.6 10.3-10.3V18.5c0-1.6-.7-3.1-1.8-4.1-.5-.4-1.2 0-1.2.6z"/></svg>`;
const DOWNLOAD_ICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="m6 11 6 6 6-6"/><path d="M5 21h14"/></svg>`;
// manage-mode upload button — arrow up into a tray (upload an image into this cell)
const UPLOAD_ICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="M6 7l6-6 6 6"/><path d="M5 21h14"/></svg>`;

// photos picked + staged in manage mode but not yet pushed — track for Validé
// { month: 'YYYY-MM', id: 'YYYY-MM/photo-NN.jpg', src: 'photos/YYYY-MM/photo-NN.jpg' }
let pendingPhotos = [];

let uploadTarget = null; // { month, slot } — set when the upload picker is armed

function nextPhotoNumber(month) {
  const existing = state.photos.filter(p => p.month === month);
  let max = 0;
  for (const p of existing) {
    const m = /photo-(\d+)\./.exec(p.id || '');
    if (m) max = Math.max(max, parseInt(m[1], 10));
  }
  return max + 1;
}

function base64FromBlob(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => {
      const s = String(r.result || '');
      const comma = s.indexOf(',');
      resolve(comma >= 0 ? s.slice(comma + 1) : s);
    };
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}

function resizeToJpeg(file, maxWidth, maxHeight) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const scale = Math.min(maxWidth / img.width, maxHeight / img.height, 1);
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(url);
        canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('toBlob failed')), 'image/jpeg', 0.85);
      } catch (e) { URL.revokeObjectURL(url); reject(e); }
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('image decode failed')); };
    img.src = url;
  });
}

async function pushPhotoFile(month, fileInfo, base64) {
  const cfg = getConfig();
  if (!cfg.owner || !cfg.repo || !cfg.token) return;
  const path = `photos/${month}/photo-${String(fileInfo.n).padStart(2, '0')}.jpg`;
  const base = 'https://api.github.com';
  const headers = {
    'Authorization': `Bearer ${cfg.token}`,
    'Accept': 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  const getRes = await fetch(`${base}/repos/${cfg.owner}/${cfg.repo}/contents/${path}`, { headers });
  let sha = null;
  if (getRes.ok) {
    try { const d = await getRes.json(); sha = d.sha || null; } catch (e) { sha = null; }
  }
  const putBody = {
    message: `pc upload: ${month} + photo-${String(fileInfo.n).padStart(2, '0')}.jpg`,
    content: base64,
  };
  if (sha) putBody.sha = sha;
  const res = await fetch(`${base}/repos/${cfg.owner}/${cfg.repo}/contents/${path}`, {
    method: 'PUT',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify(putBody),
  });
  if (!res.ok) throw new Error(`upload push failed: ${res.status}`);
}

async function handleUpload(month, slot, file) {
  if (!file) return;
  // 1. resize + encode
  const resized = await resizeToJpeg(file, 1080, 1350);
  const base64 = await base64FromBlob(resized);
  // 2. next photo id
  const n = nextPhotoNumber(month);
  const photoId = `${month}/photo-${String(n).padStart(2, '0')}.jpg`;
  const src = `photos/${photoId}`;
  // 3. push the file immediately (the file must exist in the repo)
  await pushPhotoFile(month, { n }, base64);
  // 4. stage in memory: photos state + workingLayout slot
  state.photos.push({ id: photoId, month, src, caption: '', carousel: false });
  const slots = workingSlots(month);
  slots[slot - 1] = photoId;
  while (slots.length < 15) slots.push(null);
  slots.length = 15;
  pendingPhotos.push({ month, id: photoId, src });
  // 5. refresh the badge — photos up
  showSync('done');
  setTimeout(hideSync, 2500);
  render();
}

function wireUploadButtons() {
  // called after every render — attach the upload picker to the manage buttons
  document.querySelectorAll('.upload-btn[data-month]').forEach(btn => {
    if (btn.dataset.wired === '1') return;
    btn.dataset.wired = '1';
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const month = btn.dataset.month;
      const slot = parseInt(btn.dataset.slot, 10);
      uploadTarget = { month, slot };
      const picker = document.getElementById('uploadPicker');
      if (!picker) return;
      picker.value = '';
      picker.click();
    });
  });
}

function armUploadPicker() {
  const picker = document.getElementById('uploadPicker');
  if (!picker) return;
  if (picker.dataset.armed === '1') return;
  picker.dataset.armed = '1';
  picker.addEventListener('change', () => {
    const file = picker.files && picker.files[0];
    const target = uploadTarget;
    picker.value = '';
    if (!file || !target) return;
    uploadTarget = null;
    showSync('progress');
    handleUpload(target.month, target.slot, file)
      .catch((err) => {
        console.error('upload failed', err);
        showSync('error');
        setTimeout(hideSync, 4000);
      });
  });
}

function monthLabel(m) { return window.I18N.monthLabel(m, true); }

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
  // right after the phone validates a drag: show the new order instantly,
  // even if the GitHub sync hasn't landed yet
  if (state.justValidated) {
    const local = state.localLayout[month];
    if (Array.isArray(local) && local.length === 15) {
      const ids = new Set(photos.map(p => p.id));
      return local.map(id => (id && ids.has(id)) ? id : null);
    }
  }
  const repo = state.repoLayout[month];
  if (Array.isArray(repo) && repo.length === 15) {
    const ids = new Set(photos.map(p => p.id));
    return repo.map(id => (id && ids.has(id)) ? id : null);
  }
  const local = state.localLayout[month];
  if (Array.isArray(local) && local.length === 15) {
    const ids = new Set(photos.map(p => p.id));
    return local.map(id => (id && ids.has(id)) ? id : null);
  }
  return defaultLayoutFor(photos);
}

function displayedLayout(month, photos) {
  if (manageMode && workingLayout && Array.isArray(workingLayout[month])) {
    return workingLayout[month];
  }
  return effectiveLayout(month, photos);
}

function gridPosition(n) {
  const row = 5 - Math.floor((n - 1) / 3);
  const col = 3 - ((n - 1) % 3);   // slot 1 = bottom-right, numbering right-to-left
  return { row, col };
}

function fileNameFromId(id) {
  return String(id).split('/').pop() || 'photo.jpg';
}

function getMonthOptions() {
  const set = new Set([
    ...state.photos.map(p => p.month),
    ...Object.keys(state.repoLayout || {}),
    ...Object.keys(state.localLayout || {}),
  ]);
  return [...set].sort().reverse();
}

function labelForMonths() {
  const all = [...document.querySelectorAll('.month-checkbox')].map(c => c.value);
  const sel = all.filter(m => state.months.has(m));
  if (sel.length === 0) return window.I18N.t('noMonths');
  if (sel.length === all.length) return window.I18N.t('allMonths');
  return sel.map(m => monthLabel(m)).join(' + ');
}

function visiblePhotos() {
  return state.photos.filter(p => state.months.has(p.month));
}


// ===== compact grid plan (client app) =====
// Slots fill bottom-up: slot 1 = bottom-right, slot 15 = top-left.
// Render only rows that contain photos (full rows) + the LAST partial row
// (photos + black "processing" placeholders to complete the row).
// If the layout is NOT contiguous (empty rows between filled rows), show all 15 slots.
function monthGridPlan(slots) {
  const filledIdx = [];
  slots.forEach((id, i) => { if (id) filledIdx.push(i); });
  if (filledIdx.length === 0) return { empty: true };
  const maxFilled = Math.floor(Math.max(...filledIdx) / 3);
  const rowCount = maxFilled + 1;
  for (let r = 0; r <= maxFilled; r++) {
    const hasPhoto = slots.slice(r * 3, r * 3 + 3).some(id => id);
    if (!hasPhoto) return { mode: 'full', rowCount: 5 };
  }
  return { mode: 'rows', rowCount };
}

function render() {
  const counts = {};
  state.photos.forEach(p => { counts[p.month] = (counts[p.month] || 0) + 1; });
  document.querySelectorAll('.month-checkbox').forEach(c => {
    const span = c.parentElement.querySelector('span');
    const small = c.parentElement.querySelector('small');
    if (span) span.textContent = monthLabel(c.value);
    const n = counts[c.value] || 0;
    if (small) small.textContent = window.I18N.t('monthCount', n);
    c.parentElement.classList.toggle('empty-month', n === 0);
    c.parentElement.style.display = 'flex';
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
    if (photos.length === 0 && !manageMode) return;
    const slots = displayedLayout(month, photos);
    // manage mode: show all 15 slots so empty cells can be filled
    const plan = manageMode ? { mode: 'full', rowCount: 5 } : monthGridPlan(slots);
    if (plan.empty && !manageMode) return;

    const rowCount = plan.rowCount;
    const fullMode = plan.mode === 'full';
    const maxFilledRowIdx = rowCount - 1;

    for (let n = 1; n <= 15; n++) {
      const rowIndex = Math.floor((n - 1) / 3);
      const pos = gridPosition(n);
      const blockRow = blockOffset + rowCount - rowIndex;
      const blockCol = pos.col;

      if (!fullMode && rowIndex > maxFilledRowIdx) continue;

      const id = slots[n - 1];
      const photo = id ? photos.find(p => p.id === id) : null;

      if (photo) {
        const item = document.createElement('div');
        item.className = 'grid-item' + (manageMode ? ' manage' : '');
        item.style.gridRow = blockRow;
        item.style.gridColumn = blockCol;
        item.dataset.slot = n;
        item.dataset.photoId = photo.id;
        item.dataset.month = month;
        item.innerHTML = `<img src="${photo.src}" alt="${fileNameFromId(photo.id)}" loading="lazy" draggable="false">${photo.carousel ? `<span class="grid-badge badge-carousel">${CAROUSEL_ICON}</span>` : ''}${manageMode ? `<span class="slot-badge">${n}</span><span class="drag-handle" title="${window.I18N.t('dragHandle')}">⠿</span><button class="upload-btn" data-month="${month}" data-slot="${n}" title="${window.I18N.t('upload') || 'Upload'}" aria-label="${window.I18N.t('upload') || 'Upload'}">${UPLOAD_ICON}</button>` : ''}`;

        if (manageMode) {
          attachDrag(item, month, photo.id, n);
        } else {
          item.addEventListener('click', () => openLightbox(photo));
        }
        const gImg = item.querySelector('img');
        if (gImg) {
          const mark = () => gImg.classList.add('loaded');
          if (gImg.complete && gImg.naturalWidth > 0) mark();
          else { gImg.addEventListener('load', mark); gImg.addEventListener('error', mark); }
        }
        grid.appendChild(item);
      } else {
        const slot = document.createElement('div');
        slot.className = 'slot-empty' + (manageMode ? ' manage' : '');
        slot.style.gridRow = blockRow;
        slot.style.gridColumn = blockCol;
        slot.dataset.slot = n;
        slot.dataset.month = month;
        slot.innerHTML = `<div class="slot-empty-ring"></div><span>${manageMode ? `${window.I18N.t('slot')} ${n}` : window.I18N.t('progress')}</span>${manageMode ? `<button class="upload-btn" data-month="${month}" data-slot="${n}" title="${window.I18N.t('upload') || 'Upload'}" aria-label="${window.I18N.t('upload') || 'Upload'}">${UPLOAD_ICON}</button>` : ''}`;
        grid.appendChild(slot);
      }
    }
    blockOffset += rowCount;
  });
  if (manageMode) wireUploadButtons();
}

// ===== manage mode (drag-by-finger / pointer) =====
function workingSlots(month) {
  if (!Array.isArray(workingLayout[month])) {
    workingLayout[month] = displayedLayout(month, monthPhotos(month)).slice();
  }
  return workingLayout[month];
}

function swapInWorking(month, fromId, toId) {
  const slots = workingSlots(month);
  const i = slots.indexOf(fromId);
  const j = slots.indexOf(toId);
  if (i < 0 || j < 0) return;
  [slots[i], slots[j]] = [slots[j], slots[i]];
  render();
}

function moveInWorking(month, photoId, targetSlot) {
  const slots = workingSlots(month);
  const i = slots.indexOf(photoId);
  if (i < 0) return;
  const [moved] = slots.splice(i, 1);
  const target = Math.min(15, Math.max(1, targetSlot)) - 1;
  slots.splice(target, 0, moved);
  while (slots.length < 15) slots.push(null);
  slots.length = 15;
  render();
}

function attachDrag(item, month, photoId, slot) {
  const handle = item.querySelector('.drag-handle');
  if (!handle) return;

  let ghost = null;
  let moved = false;
  let targetEl = null;
  let startX = 0;
  let startY = 0;
  let startPointerId = null;

  const clearTargets = () => grid.querySelectorAll('.drop-target').forEach(el => el.classList.remove('drop-target'));

  const onDown = (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    // the handle is small and dedicated — nothing else scrolls through it.
    e.preventDefault();
    startX = e.clientX; startY = e.clientY;
    startPointerId = e.pointerId;
    moved = false; targetEl = null; ghost = null;
    try { handle.setPointerCapture(e.pointerId); } catch (_) {}
  };

  const onMove = (e) => {
    const dx = e.clientX - startX, dy = e.clientY - startY;
    if (!moved && Math.abs(dx) < 3 && Math.abs(dy) < 3) return;
    moved = true;
    if (!ghost) {
      const rect = item.getBoundingClientRect();
      ghost = item.cloneNode(true);
      const ghostHandle = ghost.querySelector('.drag-handle');
      if (ghostHandle) ghostHandle.remove();
      ghost.className = 'drag-ghost';
      ghost.style.width = rect.width + 'px';
      ghost.style.height = rect.height + 'px';
      ghost.style.left = rect.left + 'px';
      ghost.style.top = rect.top + 'px';
      ghost.style.position = 'fixed';
      ghost.style.zIndex = '1000';
      ghost.style.pointerEvents = 'none';
      document.body.appendChild(ghost);
      item.classList.add('dragging');
    }
    ghost.style.transform = `translate(${dx}px, ${dy}px) scale(1.05)`;
    clearTargets();
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const t = el ? el.closest('.grid-item, .slot-empty') : null;
    if (t && t !== item && t.dataset.month === month) {
      t.classList.add('drop-target');
      targetEl = t;
    } else {
      targetEl = null;
    }
  };

  const finish = () => {
    const g = ghost;
    ghost = null;
    if (g) g.remove();
    item.classList.remove('dragging');
    clearTargets();
    try { handle.releasePointerCapture(startPointerId); } catch (_) {}
  };

  const onUp = () => {
    const g = ghost;
    const target = targetEl;
    finish();
    if (g && target) {
      const targetSlot = Number(target.dataset.slot);
      const targetPhotoId = target.dataset.photoId || null;
      if (targetSlot !== slot) {
        if (targetPhotoId && targetPhotoId !== photoId) swapInWorking(month, photoId, targetPhotoId);
        else if (!targetPhotoId) moveInWorking(month, photoId, targetSlot);
      } else {
        render();
      }
    }
  };

  const onCancel = () => { finish(); };

  handle.addEventListener('contextmenu', (e) => e.preventDefault());
  handle.addEventListener('pointerdown', onDown);
  handle.addEventListener('pointermove', onMove);
  handle.addEventListener('pointerup', onUp);
  handle.addEventListener('pointercancel', onCancel);
}

function enterManageMode() {
  manageMode = true;
  workingLayout = {};
  try {
    getMonthOptions().forEach(m => { workingLayout[m] = effectiveLayout(m, monthPhotos(m)).slice(); });
  } catch (_) { workingLayout = {}; }
  // show every month in manage mode — empty cells must be visible to upload into them
  state.months = new Set(getMonthOptions());
  document.body.classList.add('manage-mode');
  manageBtn.textContent = window.I18N.t('validate');
  manageBar.hidden = false;
  render();
}

function exitManageMode() {
  manageMode = false;
  workingLayout = null;
  document.body.classList.remove('manage-mode');
  manageBtn.textContent = window.I18N.t('manageGrid');
  manageBar.hidden = true;
}

function cancelManageMode() {
  exitManageMode();
  render();
}

function validateManageMode() {
  const layout = workingLayout;
  exitManageMode();
  if (layout) {
    state.localLayout = layout;
    saveLayoutLocal(layout);
    state.justValidated = true;   // instant: show the new order now, before the sync lands
    saveFresh(true);
  }
  render();   // instant grid update — no waiting for the sync
  // honest state: without a token the client can never push — say so instead
  // of showing a fake green ✓ (push happens via the desktop PC app, not the phone)
  const cfg = getConfig();
  if (!cfg.token) {
    showSync('done');
    setTimeout(hideSync, 3500);
    return;
  }
  showSync('progress');
  pushSyncStatus('syncing')
    .then(() => pushPhotosJson())
    .then(() => pushLayout())
    .then(() => pushSyncStatus('done'))
    .then((donePayload) => {
      // pending photo files were pushed at upload time — photos.json/layout.json confirmed
      pendingPhotos = [];
      // keep justValidated=true (and LS_FRESH=1) through the reload —
      // the repo layout lags ~1-2 min behind the push, so the staged
      // layout must stay visible until the remote catches up
      showSync('done');
      setTimeout(() => {
        hideSync();
        // remember the done-time so the post-reload poll doesn't pop the badge again
        try { localStorage.setItem('sync-own-done-at', String(donePayload && donePayload.at || '')); } catch (e) {}
        // full refresh — the repo layout (≡ what the phone just staged) becomes truth once it catches up
        window.location.reload();
      }, 1500);
    })
    .catch(() => {
      pushSyncStatus('error').catch(() => {});
      // push failed — the staged layout never made it to the repo — drop the fresh flag
      // (and the local override) so the grid reflects the real repo layout
      state.justValidated = false;
      saveFresh(false);
      state.localLayout = JSON.parse(JSON.stringify(state.repoLayout));
      saveLayoutLocal(state.localLayout);
      showSync('error');
      setTimeout(hideSync, 4000);
    });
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

// push shared GitHub sync-status file (inside layout/, PAT-scoped)
async function pushSyncStatus(status) {
  const cfg = getConfig();
  if (!cfg.owner || !cfg.repo || !cfg.token) return;
  const path = 'layout/sync-status.json';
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
  const payload = { status, at: new Date().toISOString(), by: 'client' };
  const content = btoa(unescape(encodeURIComponent(JSON.stringify(payload, null, 2))));
  const putBody = {
    message: `sync: ${status} (${new Date().toISOString().slice(0, 10)})`,
    content,
  };
  if (sha) putBody.sha = sha;
  const res = await fetch(`${base}/repos/${cfg.owner}/${cfg.repo}/contents/${path}`, {
    method: 'PUT',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify(putBody),
  });
  if (!res.ok) throw new Error(`sync-status push failed: ${res.status}`);
  return payload;
}

// push the whole photos.json (only needed when manage-mode upload staged new photos)
async function pushPhotosJson() {
  const cfg = getConfig();
  if (!cfg.owner || !cfg.repo || !cfg.token) return;
  if (!pendingPhotos.length) return;
  const path = 'photos.json';
  const base = 'https://api.github.com';
  const headers = {
    'Authorization': `Bearer ${cfg.token}`,
    'Accept': 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  const getRes = await fetch(`${base}/repos/${cfg.owner}/${cfg.repo}/contents/${path}`, { headers });
  let sha = null;
  if (getRes.ok) {
    try { const d = await getRes.json(); sha = d.sha || null; } catch (e) { sha = null; }
  }
  // serialize photos — keep repo format {id, month, src, caption, carousel}
  const payload = state.photos.map(p => ({
    id: p.id,
    month: p.month,
    src: p.src,
    caption: p.caption || '',
    carousel: !!p.carousel,
  }));
  const content = btoa(unescape(encodeURIComponent(JSON.stringify(payload, null, 2))));
  const putBody = {
    message: `photos: +${pendingPhotos.length} nouvelle(s) photo(s)`,
    content,
  };
  if (sha) putBody.sha = sha;
  const res = await fetch(`${base}/repos/${cfg.owner}/${cfg.repo}/contents/${path}`, {
    method: 'PUT',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify(putBody),
  });
  if (!res.ok) throw new Error(`photos.json push failed: ${res.status}`);
}

function showSync(kind) {
  syncBadge.hidden = false;
  syncBadge.className = 'sync-badge sync-' + kind;
  syncRing.src = `icons/sync-${kind}.png`;
  document.body.classList.add('syncing');
}
function hideSync() {
  syncBadge.hidden = true;
  syncBadge.className = 'sync-badge';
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
  const name = window.I18N.monthFileSlug(month);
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
  if (btn) { btn.disabled = true; btn.textContent = window.I18N.t('exporting'); }
  for (const m of months) {
    await downloadMonth(m);
    await new Promise(r => setTimeout(r, 500));
  }
  if (btn) { btn.disabled = false; btn.textContent = window.I18N.t('exportJpeg'); }
  downloadMenu.hidden = true;
}

// ===== lightbox =====
function openLightbox(p) {
  currentPhoto = p;
  resetPhotoZoom(false); // instant reset — no animation on open
  const img = lightboxImg;
  // reset the fade state — image hidden until it loads
  img.classList.remove('loaded');
  img.onload = () => img.classList.add('loaded');
  img.onerror = () => img.classList.add('loaded'); // show even on error so the UI never freezes
  img.src = p.src;
  if (img.complete && img.naturalWidth > 0) img.classList.add('loaded');
  img.alt = p.id;
  lightboxCaption.textContent = p.caption || `${monthLabel(p.month)} · ${fileNameFromId(p.id)}`;
  lightbox.style.display = 'flex';
  document.body.style.overflow = 'hidden';
  // double-rAF so the browser paints the hidden initial state first,
  // then the open class triggers the fade+scale transition
  requestAnimationFrame(() => {
    requestAnimationFrame(() => lightbox.classList.add('open'));
  });
}
function closeLightbox() {
  lightbox.classList.remove('open');
  document.body.style.overflow = '';
  currentPhoto = null;
  // keep the overlay mounted for the fade-out, then hide
  setTimeout(() => {
    if (!lightbox.classList.contains('open')) lightbox.style.display = 'none';
  }, 300);
}

// ===== filters =====
function updateStateFromCheckboxes() {
  state.months = new Set([...document.querySelectorAll('.month-checkbox')].filter(c => c.checked).map(c => c.value));
  monthAll.checked = [...document.querySelectorAll('.month-checkbox')].every(c => c.checked);
  render();
}

// ===== sync-status polling (shared GitHub file — the honest GitHub state) =====
let lastSyncDoneAt = null;
let lastLayoutSha = null;
let lastSyncStatusSha = null;
let lastSyncStatusAt = null;

// instant GitHub detection — poll the API every 4s (not Pages, which lags ~1min)
async function pollGitHubInstant() {
  const cfg = getConfig();
  if (!cfg.owner || !cfg.repo || !cfg.token) return;
  const headers = {
    'Authorization': `Bearer ${cfg.token}`,
    'Accept': 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  try {
    // ---- sync-status.json — any push, from anywhere (PC or phone) ----
    const sRes = await fetch(`https://api.github.com/repos/${cfg.owner}/${cfg.repo}/contents/layout/sync-status.json`, { headers, cache: 'no-store' });
    if (sRes.ok) {
      const sData = await sRes.json();
      if (sData && sData.sha) {
        if (!lastSyncStatusSha) {
          // baseline on first poll — silent, no badge
          lastSyncStatusSha = sData.sha;
          try {
            const content = sData.content ? decodeURIComponent(escape(atob(sData.content.replace(/\s+/g, '')))) : null;
            if (content) {
              const s = JSON.parse(content);
              if (s && s.at) lastSyncStatusAt = s.at;
            }
          } catch (e) { /* parse */ }
        } else if (lastSyncStatusSha !== sData.sha) {
          lastSyncStatusSha = sData.sha;
          try {
            const content = sData.content ? decodeURIComponent(escape(atob(sData.content.replace(/\s+/g, '')))) : null;
            if (content) {
              const s = JSON.parse(content);
              const ageMs = s && s.at ? Date.now() - new Date(s.at).getTime() : NaN;
              if (s && s.status && s.at && !isNaN(ageMs) && ageMs < 120000) {
                // own-push done right before the reload — stay hidden
                let ownDoneAt = null;
                try { ownDoneAt = localStorage.getItem('sync-own-done-at'); } catch (e) {}
                if (ownDoneAt && s.at === ownDoneAt) {
                  try { localStorage.removeItem('sync-own-done-at'); } catch (e) {}
                  refreshFromRemote();
                  return;
                }
                if (s.status === 'syncing') {
                  showSync('progress');
                } else if (s.status === 'done') {
                  if (lastSyncDoneAt !== s.at) {
                    lastSyncDoneAt = s.at;
                    showSync('done');
                    setTimeout(hideSync, 4000);
                  } else {
                    hideSync();
                  }
                  refreshFromRemote();
                } else if (s.status === 'error') {
                  showSync('error');
                  setTimeout(hideSync, 4000);
                }
              }
            }
          } catch (e) { /* parse */ }
        }
      }
    }
    // ---- layout.json — the repo layout is the source of truth for the grid ----
    const r = await fetch(`https://api.github.com/repos/${cfg.owner}/${cfg.repo}/contents/layout/layout.json`, { headers, cache: 'no-store' });
    if (!r.ok) return;
    const data = await r.json();
    if (!data || !data.sha) return;
    if (!lastLayoutSha) {
      // baseline on first poll — silent, no badge, no refresh
      lastLayoutSha = data.sha;
      try {
        const content = data.content ? decodeURIComponent(escape(atob(data.content.replace(/\s+/g, '')))) : null;
        if (content) state.repoLayout = JSON.parse(content);
      } catch (e) { /* parse */ }
      return;
    }
    if (lastLayoutSha === data.sha) return;
    lastLayoutSha = data.sha;
    if (manageMode) return;
    showSync('progress');
    try {
      const content = data.content ? decodeURIComponent(escape(atob(data.content.replace(/\s+/g, '')))) : null;
      if (content) {
        const remoteLayout = JSON.parse(content);
        state.repoLayout = remoteLayout || {};
        render();
      }
    } catch (e) { /* parse */ }
    setTimeout(() => { showSync('done'); setTimeout(hideSync, 3000); }, 1800);
  } catch (e) { /* offline */ }
}

// independent grid refresh — the remote layout is the source of truth
async function pollLayout() {
  if (manageMode) return;
  try {
    const r = await fetch(`layout/layout.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!r.ok) return;
    const remoteLayout = await r.json();
    const changed = JSON.stringify(state.repoLayout) !== JSON.stringify(remoteLayout);
    state.repoLayout = remoteLayout || {};
    if (changed) render();
  } catch (e) { /* offline */ }
}

async function refreshFromRemote() {
  if (manageMode) return;   // don't stomp staged manage-mode changes
  try {
    const r = await fetch(`layout/layout.json?t=${Date.now()}`, { cache: 'no-store' });
    if (r.ok) {
      const remoteLayout = await r.json();
      state.repoLayout = remoteLayout || {};
      // if local matches remote → drop the local override (remote is truth)
      if (JSON.stringify(state.localLayout) === JSON.stringify(remoteLayout)) {
        state.localLayout = {};
        saveLayoutLocal({});
        state.justValidated = false;
        saveFresh(false);
      }
    }
    const r2 = await fetch('photos.json?t=' + Date.now(), { cache: 'no-store' });
    if (r2.ok) {
      const remotePhotos = await r2.json();
      if (Array.isArray(remotePhotos) && remotePhotos.length) state.photos = remotePhotos;
    }
    render();
  } catch (e) { /* offline */ }
}

async function pollSyncStatus() {
  try {
    const r = await fetch(`layout/sync-status.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!r.ok) return;
    const s = await r.json();
    if (!s || !s.status) return;
    const ageMs = Date.now() - new Date(s.at).getTime();
    if (isNaN(ageMs) || ageMs > 120000) {
      // stale/absent — hide unless we're mid own-push
      const ownPush = document.body.classList.contains('syncing');
      if (!ownPush) hideSync();
      return;
    }
    if (s.status === 'syncing') {
      showSync('progress');
  } else if (s.status === 'done') {
    // own-push done right before the reload — stay hidden, don't re-show
    let ownDoneAt = null;
    try { ownDoneAt = localStorage.getItem('sync-own-done-at'); } catch (e) {}
    if (ownDoneAt && s.at === ownDoneAt) {
      try { localStorage.removeItem('sync-own-done-at'); } catch (e) {}
      const ownPush = document.body.classList.contains('syncing');
      if (!ownPush) hideSync();
      refreshFromRemote();
      return;
    }
    if (lastSyncDoneAt !== s.at) {
      lastSyncDoneAt = s.at;
      showSync('done');
      setTimeout(hideSync, 4000);
      refreshFromRemote();
    } else {
      // already shown — badge hides
      const ownPush2 = document.body.classList.contains('syncing');
      if (!ownPush2) hideSync();
    }
    } else if (s.status === 'error') {
      showSync('error');
      setTimeout(hideSync, 6000);
    }
  } catch (e) { /* offline */ }
}

// ===== init =====
function loadFresh() {
  try { return localStorage.getItem(LS_FRESH) === '1'; } catch (e) { return false; }
}
function saveFresh(v) {
  try { v ? localStorage.setItem(LS_FRESH, '1') : localStorage.removeItem(LS_FRESH); } catch (e) { /* ignore */ }
}

function init() {
  state.localLayout = loadLayout();
  state.justValidated = loadFresh();
  armUploadPicker();

  const months = getMonthOptions();
  const counts = {};
  state.photos.forEach(p => { counts[p.month] = (counts[p.month] || 0) + 1; });
  state.months = new Set(months.filter(m => (counts[m] || 0) > 0));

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
    if (manageMode) validateManageMode();
    else enterManageMode();
  });

  document.querySelectorAll('[data-manage-action]').forEach(b => {
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      const action = b.dataset.manageAction;
      if (action === 'cancel') cancelManageMode();
      else if (action === 'validate') validateManageMode();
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
  document.getElementById('lightboxDownload')?.addEventListener('click', () => { if (currentPhoto) downloadPhoto(currentPhoto); });

  const moreBtn = document.getElementById('moreBtn');
  if (moreBtn) {
    moreBtn.addEventListener('click', () => {
      const bio = document.querySelector('.bio-block');
      if (bio) bio.classList.toggle('expanded');
      // bio stays Arabic regardless of UI language
      moreBtn.textContent = bio && bio.classList.contains('expanded') ? 'أقل' : 'المزيد';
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
    // reload the page once a new SW takes control — no manual load needed.
    // controllerchange is the reliable signal (updatefound may fire before we attach).
    let __swReloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (__swReloading) return;
      __swReloading = true;
      window.location.reload();
    });
    navigator.serviceWorker.register('service-worker.js').then((reg) => {
      // check for a new SW right away on load, not only on foreground
      reg.update().catch(() => {});
      // background timers are frozen by the browser — check for a new SW
      // the moment the user brings the app back to the foreground
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          reg.update().catch(() => {});
          refreshFromRemote();
        }
      });
    }).catch(() => {});
  }

  // force-install popup — launch the browser's own install prompt on every launch
  maybeShowInstallPrompt();
  // install banner (iOS / no-API fallback) — button re-tries the browser popup
  const installBtn = document.getElementById('installBtn');
  if (installBtn) {
    installBtn.addEventListener('click', () => {
      if (deferredInstall) {
        deferredInstall.prompt().catch(() => {});
        deferredInstall = null;
      }
      const banner = document.getElementById('installBanner');
      if (banner) banner.hidden = true;
    });
  }
  const installClose = document.getElementById('installClose');
  if (installClose) {
    installClose.addEventListener('click', () => {
      const banner = document.getElementById('installBanner');
      if (banner) banner.hidden = true;
    });
  }
  // quit — confirm popup → re-initialize completely for the next launch
  const quitBtn = document.getElementById('quitBtn');
  if (quitBtn) quitBtn.addEventListener('click', openQuitPopup);
  // back button — same flow (kill the app, re-download new version next launch)
  const backBtn = document.querySelector('.back-btn');
  if (backBtn) backBtn.addEventListener('click', openQuitPopup);
  const quitCancel = document.getElementById('quitCancel');
  if (quitCancel) quitCancel.addEventListener('click', closeQuitPopup);
  const quitConfirm = document.getElementById('quitConfirm');
  if (quitConfirm) quitConfirm.addEventListener('click', () => {
    // iOS: just close the popup — the app cannot quit itself from iPhone
    const overlay = document.getElementById('quitOverlay');
    if (overlay && overlay.dataset.ios) { closeQuitPopup(); return; }
    quitAndReload();
  });

  pollGitHubInstant();
  setInterval(pollGitHubInstant, 4000);
  pollSyncStatus();
  setInterval(pollSyncStatus, 6000);
  pollLayout();
  setInterval(pollLayout, 15000);

  monthFilterMenu.hidden = true;
  downloadMenu.hidden = true;
  applyStaticI18n();

  // test/demo hook: open directly in manage mode via #manage
  if (location.hash === '#manage') enterManageMode();
}


// ===== i18n — apply translations to static HTML =====
function applyStaticI18n() {
  const t = (k, ...args) => window.I18N.t(k, ...args);
  // stats
  const stats = document.querySelectorAll('.stats-row .stat span');
  // counters keep the original English reference form in every language (per Aymen)
  // (stats row stays static English: posts / followers / following)

  // bio stays Arabic regardless of UI language (per Aymen) — static HTML content, no translation
  // buttons row
  const followLabel = document.querySelector('.buttons-row .follow-label');
  if (followLabel) followLabel.textContent = t('followUs');
  const btns = document.querySelectorAll('.buttons-row .btn-pill');
  if (btns[1]) btns[1].textContent = t('message');
  if (btns[2]) btns[2].textContent = t('contact');
  // toolbar
  const manageBtnEl = document.getElementById('manageBtn');
  if (manageBtnEl) manageBtnEl.textContent = manageMode ? t('validate') : t('manageGrid');
  const quitBtnEl = document.getElementById('quitBtn');
  if (quitBtnEl) { quitBtnEl.setAttribute('aria-label', t('quit')); quitBtnEl.setAttribute('title', t('quit')); }
  const downloadBtnEl = document.getElementById('downloadBtn');
  if (downloadBtnEl) {
    // replace leading text (keep the chevron svg)
    const svg = downloadBtnEl.querySelector('svg');
    downloadBtnEl.innerHTML = t('downloadGrid') + ' ' + (svg ? svg.outerHTML : '');
  }
  const dlTitle = document.querySelector('.dl-title');
  if (dlTitle) dlTitle.textContent = t('exportNote');
  const dlGo = document.querySelector('.dl-go');
  if (dlGo) dlGo.textContent = t('exportJpeg');
  // empty state
  const emptyP = document.querySelector('.empty p');
  if (emptyP) emptyP.textContent = t('empty');
  // manage bar
  const hint = document.querySelector('.manage-hint');
  if (hint) hint.textContent = t('manageHint');
  const cancelBtn = document.querySelector('.manage-cancel');
  if (cancelBtn) cancelBtn.textContent = t('cancel');
  const validateBtn = document.querySelector('.manage-validate');
  if (validateBtn) validateBtn.textContent = t('validate');
  // settings panel
  const settingsTitle = document.querySelector('#settingsPanel h3');
  if (settingsTitle) settingsTitle.textContent = t('settings.title');
  const labels = document.querySelectorAll('#settingsPanel label');
  if (labels[0]) labels[0].firstChild.textContent = t('settings.ownerRepo') + ' ';
  if (labels[1]) labels[1].firstChild.textContent = t('settings.token') + ' ';
  const settingsSave = document.getElementById('settingsSave');
  if (settingsSave) settingsSave.textContent = t('settings.save');
  const settingsClose = document.getElementById('settingsClose');
  if (settingsClose) settingsClose.textContent = t('settings.close');
  const settingsNote = document.querySelector('.settings-note');
  if (settingsNote) settingsNote.textContent = t('settings.note');
  // lightbox
  const lightboxDownload = document.getElementById('lightboxDownload');
  if (lightboxDownload) { lightboxDownload.setAttribute('aria-label', t('lightbox.download')); lightboxDownload.setAttribute('title', t('lightbox.download')); }
  const lightboxClose = document.getElementById('lightboxClose');
  if (lightboxClose) lightboxClose.setAttribute('aria-label', t('settings.close'));
  const lightboxImgEl = document.getElementById('lightboxImg');
  if (lightboxImgEl) lightboxImgEl.alt = t('lightbox.photo');
  // month filter label + checkboxes re-render via render() (called from langchange)
  // langCode badge — current language short name
  const langCode = document.getElementById('langCode');
  const cur = window.I18N.getLang();
  if (langCode) langCode.textContent = cur === 'ar' ? 'ع' : cur.toUpperCase();
}

// wire the language button — done in js/i18n.js at parse time (before app.js)
// so the button responds on first tap even on a slow phone connection

// re-apply everything when the language changes
window.addEventListener('langchange', () => {
  applyStaticI18n();
  render();
});

// ===== force-install prompt — every launch, Android + iOS =====
// The browser's own "Install app" popup is forced when the app is not yet
// installed — it never appears silently by itself on slow connections.
let deferredInstall = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstall = e;
});

function isInstalledApp() {
  try {
    if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) return true;
    if (window.navigator && window.navigator.standalone === true) return true; // iOS Safari
  } catch (e) { /* ignore */ }
  return false;
}

function maybeShowInstallPrompt() {
  if (isInstalledApp()) return;
  setTimeout(() => {
    if (deferredInstall) {
      // the browser exposes the install popup — force-launch it
      deferredInstall.prompt().catch(() => {});
      // consume — a consumed event cannot be re-prompted
      deferredInstall = null;
      return;
    }
    // iOS / Firefox / Safari — no install popup API — show an honest banner
    const banner = document.getElementById('installBanner');
    const text = document.getElementById('installText');
    if (!banner) return;
    if (text) text.textContent = window.I18N.t('installBanner');
    const btn = document.getElementById('installBtn');
    if (btn) {
      btn.hidden = true; // iOS has no programmatic install — honest note instead
    }
    banner.hidden = false;
  }, 1200);
}

// ===== quit — confirm → re-initialize completely for the next launch =====
// On "Oui": wipe every local layout cache + the service worker + its caches,
// then window.close() — the app tries to die so it re-downloads the latest
// version on the next launch. Honest note: a PWA cannot reliably kill the
// host browser on every platform, so we also reload as a fallback.
function isIOSDevice() {
  const ua = navigator.userAgent || '';
  return /iPad|iPhone|iPod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ||
    navigator.maxTouchPoints > 1 && !window.matchMedia('(pointer: fine)').matches;
}

function openQuitPopup() {
  const overlay = document.getElementById('quitOverlay');
  if (!overlay) return;
  const t = (k) => window.I18N.t(k);
  const isIOS = isIOSDevice();
  const titleEl = document.getElementById('quitTitle');
  const cancelBtn = document.getElementById('quitCancel');
  const confirmBtn = document.getElementById('quitConfirm');
  if (isIOS) {
    // iOS Safari/PWA cannot be closed programmatically — explain honestly
    titleEl.textContent = t('quitIOS');
    if (cancelBtn) cancelBtn.hidden = true;
    if (confirmBtn) confirmBtn.textContent = t('quitGotIt');
    overlay.dataset.ios = '1';
  } else {
    titleEl.textContent = t('quitConfirm');
    if (cancelBtn) { cancelBtn.hidden = false; cancelBtn.textContent = t('quitNo'); }
    if (confirmBtn) confirmBtn.textContent = t('quitYes');
    delete overlay.dataset.ios;
  }
  overlay.hidden = false;
}

function closeQuitPopup() {
  const overlay = document.getElementById('quitOverlay');
  if (overlay) overlay.hidden = true;
}

async function quitAndReload() {
  closeQuitPopup();
  // 1. wipe local layout caches — synchronous, never blocks the close
  ['grid-layout-v1', 'grid-layout-fresh-v1', 'sync-own-done-at'].forEach(k => {
    try { localStorage.removeItem(k); } catch (e) { /* ignore */ }
  });
  // 2. kill the app — browser may or may not close (iOS Safari can't)
  try { window.close(); } catch (e) { /* ignore */ }
  // 3. fallback — reload cache-busted so the next launch re-downloads the new version.
  //    SW unregister + cache delete fire in the background — they must never block
  //    the close/reload (an awaited SW unregister can hang on iOS Safari).
  setTimeout(() => { window.location.replace('./index.html?quit=' + Date.now()); }, 80);
  // 4. background cleanup — best effort, non-blocking
  (async () => {
    try {
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map(r => r.unregister().catch(() => false)));
      }
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map(k => caches.delete(k).catch(() => false)));
      }
    } catch (e) { /* best effort */ }
  })();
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
