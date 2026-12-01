/* المنصوري للذهب والمجوهرات — Instagram profile PWA */

const state = {
  photos: [],
  months: new Set(['2026-11', '2026-10', '2026-09']),
};

const grid = document.getElementById('grid');
const empty = document.getElementById('empty');
const lightbox = document.getElementById('lightbox');
const lightboxImg = document.getElementById('lightboxImg');
const lightboxCaption = document.getElementById('lightboxCaption');
const monthFilterBtn = document.getElementById('monthFilterBtn');
const monthFilterMenu = document.getElementById('monthFilterMenu');
const monthFilterLabel = document.getElementById('monthFilterLabel');
const monthAll = document.getElementById('monthAll');
const monthCheckboxes = [...document.querySelectorAll('.month-checkbox')];

const MONTH_LABELS = {
  '2026-09': 'Sept 2026',
  '2026-10': 'Oct 2026',
  '2026-11': 'Nov 2026',
};

const CAROUSEL_SRCS = new Set([
  'photos/2026-11/photo-02.jpg',
  'photos/2026-11/photo-03.jpg',
  'photos/2026-10/photo-02.jpg',
  'photos/2026-09/photo-01.jpg',
  'photos/2026-09/photo-04.jpg',
  'photos/2026-09/photo-05.jpg',
]);

const CAROUSEL_ICON = `<svg xmlns="http://www.w3.org/2000/svg" aria-label="Carrousel" fill="currentColor" height="20" role="img" viewBox="0 0 48 48" width="20"><title>Carrousel</title><path d="M34.8 29.7V11c0-2.9-2.3-5.2-5.2-5.2H11c-2.9 0-5.2 2.3-5.2 5.2v18.7c0 2.9 2.3 5.2 5.2 5.2h18.7c2.8-.1 5.1-2.4 5.1-5.2zM39.2 15v16.1c0 4.5-3.7 8.2-8.2 8.2H14.9c-.6 0-.9.7-.5 1.1 1 1.1 2.4 1.8 4.1 1.8h13.4c5.7 0 10.3-4.6 10.3-10.3V18.5c0-1.6-.7-3.1-1.8-4.1-.5-.4-1.2 0-1.2.6z"/></svg>`;

function monthLabel(m) {
  return MONTH_LABELS[m] || m;
}

function labelForMonths() {
  const all = monthCheckboxes.map(c => c.value);
  const sel = all.filter(m => state.months.has(m));
  if (sel.length === 0) return 'Aucun mois';
  if (sel.length === all.length) return 'Tous les mois';
  return sel.map(m => monthLabel(m)).join(' + ');
}

function visiblePhotos() {
  return state.photos.filter(p => state.months.has(p.month));
}

function slotNumber(p) {
  const m = p.src.match(/photo-(\d+)\.jpe?g$/i);
  return m ? parseInt(m[1], 10) : null;
}

function gridPosition(n) {
  // slot 1 = bottom-left, 2 = bottom-middle, 3 = bottom-right,
  // 4 = left of the row above, ... 15 = top-right. 5 rows x 3 cols.
  const row = 5 - Math.floor((n - 1) / 3);
  const col = ((n - 1) % 3) + 1;
  return { row, col };
}

function render() {
  // fill month chip labels/counts dynamically
  const counts = {};
  state.photos.forEach(p => { counts[p.month] = (counts[p.month] || 0) + 1; });
  monthCheckboxes.forEach(c => {
    const span = c.parentElement.querySelector('span');
    const small = c.parentElement.querySelector('small');
    if (span) span.textContent = monthLabel(c.value);
    if (small) small.textContent = `${counts[c.value] || 0} photo${counts[c.value] === 1 ? '' : 's'}`;
  });
  // hide months that have no photos
  monthCheckboxes.forEach(c => {
    c.parentElement.style.display = counts[c.value] ? 'flex' : 'none';
  });

  monthFilterLabel.textContent = labelForMonths();
  monthAll.checked = monthCheckboxes.every(c => c.checked);
  monthCheckboxes.forEach(c => c.checked = state.months.has(c.value));

  const list = visiblePhotos();
  grid.innerHTML = '';
  empty.style.display = list.length ? 'none' : 'block';

  // group by month, newest first
  const byMonth = new Map();
  list.forEach(p => {
    if (!byMonth.has(p.month)) byMonth.set(p.month, []);
    byMonth.get(p.month).push(p);
  });
  const months = [...byMonth.keys()].sort().reverse();

  months.forEach(month => {
    const photos = byMonth.get(month);
    const byNum = new Map();
    photos.forEach(p => { const n = slotNumber(p); if (n) byNum.set(n, p); });

    const section = document.createElement('section');
    section.className = 'month-section';

    const header = document.createElement('div');
    header.className = 'month-section-header';
    const total = photos.length;
    header.innerHTML = `<span class="month-section-title">${monthLabel(month)}</span><span class="month-section-count">${total}/15</span>`;
    section.appendChild(header);

    const monthGrid = document.createElement('div');
    monthGrid.className = 'month-grid';

    for (let n = 1; n <= 15; n++) {
      const pos = gridPosition(n);
      const photo = byNum.get(n);
      if (photo) {
        const item = document.createElement('div');
        item.className = 'grid-item';
        item.style.gridRow = pos.row;
        item.style.gridColumn = pos.col;
        const isCarousel = CAROUSEL_SRCS.has(photo.src);
        item.innerHTML = `<img src="${photo.src}" alt="${photo.id}" loading="lazy"><span class="slot-num">${n}</span>${isCarousel ? CAROUSEL_ICON : ''}`;
        item.addEventListener('click', () => openLightbox(photo));
        monthGrid.appendChild(item);
      } else {
        const slot = document.createElement('div');
        slot.className = 'slot-empty';
        slot.style.gridRow = pos.row;
        slot.style.gridColumn = pos.col;
        slot.innerHTML = `<span class="slot-num">${n}</span><div class="slot-empty-ring"></div><span>Progress…</span>`;
        monthGrid.appendChild(slot);
      }
    }
    section.appendChild(monthGrid);
    grid.appendChild(section);
  });
}

function updateStateFromCheckboxes() {
  state.months = new Set(monthCheckboxes.filter(c => c.checked).map(c => c.value));
  monthAll.checked = state.months.size === monthCheckboxes.length;
  render();
}

function load() {
  let photos = window.PHOTOS;
  if (!photos) {
    fetch('photos.json', { cache: 'no-store' })
      .then(r => r.json())
      .then(p => { state.photos = p; render(); })
      .catch(() => { state.photos = []; render(); });
    return;
  }
  state.photos = photos;
  render();
}

function openLightbox(p) {
  lightboxImg.src = p.src;
  lightboxImg.alt = p.id;
  lightboxCaption.textContent = p.caption || `${monthLabel(p.month)} · ${p.id}`;
  lightbox.style.display = 'flex';
  document.body.style.overflow = 'hidden';
}

function closeLightbox() {
  lightbox.style.display = 'none';
  document.body.style.overflow = '';
}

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
});

monthAll.addEventListener('change', () => {
  const checked = monthAll.checked;
  monthCheckboxes.forEach(c => c.checked = checked);
  updateStateFromCheckboxes();
});

monthCheckboxes.forEach(c => c.addEventListener('change', updateStateFromCheckboxes));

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

// Service worker (offline support)
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('service-worker.js').catch(() => {});
}

load();
