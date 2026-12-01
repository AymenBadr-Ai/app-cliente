/* المنصوري للذهب والمجوهرات — Instagram profile PWA */

const state = {
  photos: [],
};

const grid = document.getElementById('grid');
const empty = document.getElementById('empty');
const lightbox = document.getElementById('lightbox');
const lightboxImg = document.getElementById('lightboxImg');
const lightboxCaption = document.getElementById('lightboxCaption');

const MONTH_LABELS = {
  '2026-09': 'Sept 2026',
  '2026-10': 'Oct 2026',
  '2026-11': 'Nov 2026',
  '2026-12': 'Déc 2026',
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
  if (MONTH_LABELS[m]) return MONTH_LABELS[m];
  const [y, mo] = m.split('-');
  const names = ['Jan','Fév','Mar','Avr','Mai','Juin','Juil','Août','Sept','Oct','Nov','Déc'];
  return `${names[parseInt(mo, 10) - 1] || mo} ${y}`;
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

function render() {
  grid.innerHTML = '';
  empty.style.display = state.photos.length ? 'none' : 'block';
  state.photos.forEach(p => {
    const item = document.createElement('div');
    item.className = 'grid-item';
    const isCarousel = CAROUSEL_SRCS.has(p.src);
    item.innerHTML = `<img src="${p.src}" alt="${p.id}" loading="lazy">${isCarousel ? CAROUSEL_ICON : ''}`;
    item.addEventListener('click', () => openLightbox(p));
    grid.appendChild(item);
  });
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
