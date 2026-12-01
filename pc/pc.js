/* PC app — local grid manager (Mansoury Jewelry) */
(() => {
  const $ = (id) => document.getElementById(id);
  const grid = $('grid');
  const empty = $('empty'); // legacy id, not used
  const monthSelect = $('monthSelect');
  const dropZone = $('dropZone');
  const dropInput = $('dropInput');
  const dropBrowse = $('dropBrowse');
  const logBox = $('log');
  const tokenBadge = $('tokenBadge');
  const tokenBanner = $('tokenBanner');
  const tokenBannerText = $('tokenBannerText');
  const tokenRegen = $('tokenRegen');

  let state = { months: [], data: {}, token: null };
  let currentMonth = null;
  let workingLayout = null; // staged layout for currentMonth — not saved until « Sauvegarder »

  const MONTH_LABELS = {
    '2026-09': 'Sept 2026', '2026-10': 'Oct 2026', '2026-11': 'Nov 2026',
    '2026-12': 'Déc 2026', '2027-01': 'Jan 2027', '2027-02': 'Fév 2027',
  };
  const monthLabel = (m) => MONTH_LABELS[m] || m;

  function log(line) {
    const t = new Date().toLocaleTimeString('fr-FR');
    logBox.textContent = `[${t}] ${line}\n` + logBox.textContent;
    // keep it bounded
    const parts = logBox.textContent.split('\n');
    if (parts.length > 120) logBox.textContent = parts.slice(0, 120).join('\n');
  }

  function gridPosition(n) {
    // slot 1 = bottom-right, numbering right-to-left (matches client app)
    const row = 5 - Math.floor((n - 1) / 3);
    const col = 3 - ((n - 1) % 3);
    return { row, col };
  }

  async function fetchMonths() {
    try {
      const r = await fetch('/api/months');
      if (r.ok) {
        state = await r.json();
        renderMonthSelect();
        renderGrid();
        renderToken();
      }
    } catch (e) {
      log('Erreur chargement: ' + e.message);
    }
  }

  function renderMonthSelect() {
    const months = state.months || [];
    monthSelect.innerHTML = months.map(m =>
      `<option value="${m}">${monthLabel(m)}</option>`).join('');
    if (months.length) {
      if (!currentMonth || !months.includes(currentMonth)) currentMonth = months[0];
      monthSelect.value = currentMonth;
      monthSelect.onchange = () => {
        if (workingLayout) {
          const before = state.data[currentMonth]?.layout || [];
          const changed = workingLayout.join('|') !== before.join('|');
          if (changed) {
            const ok = confirm('Sauvegarder les modifications non enregistrées ?\n(Annuler = les abandonner)');
            if (ok) {
              saveLayout({ [currentMonth]: workingLayout.slice() });
              if (state.data[currentMonth]) state.data[currentMonth].layout = workingLayout.slice();
            }
          }
          workingLayout = null;
        }
        currentMonth = monthSelect.value;
        renderGrid();
      };
    } else {
      currentMonth = null;
    }
  }

  function renderToken() {
    const t = state.token;
    if (!t) { tokenBadge.textContent = 'Token —'; tokenBadge.className = 'token-badge'; return; }
    tokenBadge.textContent = `Token: ${t.message}`;
    tokenBadge.className = 'token-badge ' + (t.status === 'ok' ? 'ok' : t.status === 'warning' ? 'warning' : t.status === 'expired' ? 'expired' : '');
    if (t.status === 'warning' || t.status === 'expired') {
      tokenBanner.hidden = false;
      tokenBannerText.textContent = t.message;
    } else {
      tokenBanner.hidden = true;
    }
  }

  function stagedLayout() {
    if (workingLayout) return workingLayout;
    const d = state.data[currentMonth];
    return d ? d.layout.slice(0, 15) : [];
  }

  function renderGrid() {
    grid.innerHTML = '';
    const data = state.data[currentMonth];
    if (!data) { grid.innerHTML = '<p style="color:#98A0AC">Aucun mois — clique sur « Nouveau mois »</p>'; return; }

    // 5 rows × 3 cols — slot 1 bottom-right, numbering right-to-left, bottom-to-top
    const layout = stagedLayout();
    const cells = new Array(15).fill(null);
    layout.forEach((pid, i) => { cells[i] = pid; });

    for (let n = 1; n <= 15; n++) {
      const pos = gridPosition(n);
      const pid = cells[n - 1];
      const cell = document.createElement('div');
      cell.className = 'slot' + (pid ? '' : ' empty');
      cell.style.gridRow = pos.row;
      cell.style.gridColumn = pos.col;
      cell.dataset.slot = n;

      if (pid) {
        const photo = data.photos.find(p => p.id === pid);
        cell.innerHTML = `
          <img src="/api/photos/${currentMonth}/${photo?.name || ''}" alt="${photo?.name || ''}">
          <span class="slot-num">${n}</span>
          <button class="slot-delete" title="Supprimer" aria-label="Supprimer photo ${n}">✕</button>`;
        cell.dataset.photoId = pid;
        attachDrag(cell, pid, n);

        cell.querySelector('.slot-delete').addEventListener('click', (e) => {
          e.stopPropagation();
          if (confirm(`Supprimer ${photo?.name || pid} du mois ${monthLabel(currentMonth)} ?\nLa photo sera supprimée du disque.`)) {
            deletePhoto(pid);
          }
        });
      } else {
        cell.innerHTML = `<span class="slot-num">${n}</span>`;
      }

      grid.appendChild(cell);
    }
  }

  function attachDrag(cell, photoId, slot) {
    let ghost = null;
    let moved = false;
    let targetEl = null;
    let startX = 0, startY = 0;

    const clearTargets = () => grid.querySelectorAll('.drop-target').forEach(el => el.classList.remove('drop-target'));

    const onDown = (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      e.preventDefault();
      startX = e.clientX; startY = e.clientY;
      moved = false; targetEl = null; ghost = null;
      try { cell.setPointerCapture(e.pointerId); } catch (_) {}
    };

    const onMove = (e) => {
      const dx = e.clientX - startX, dy = e.clientY - startY;
      if (!moved && Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      moved = true;
      if (!ghost) {
        const rect = cell.getBoundingClientRect();
        ghost = cell.cloneNode(true);
        ghost.className = 'drag-ghost';
        ghost.style.width = rect.width + 'px';
        ghost.style.height = rect.height + 'px';
        ghost.style.left = rect.left + 'px';
        ghost.style.top = rect.top + 'px';
        ghost.style.position = 'fixed';
        ghost.style.zIndex = '1000';
        ghost.style.pointerEvents = 'none';
        document.body.appendChild(ghost);
        cell.classList.add('dragging');
      }
      ghost.style.transform = `translate(${dx}px, ${dy}px) scale(1.05)`;
      clearTargets();
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const t = el ? el.closest('.slot') : null;
      if (t && t !== cell) {
        t.classList.add('drop-target');
        targetEl = t;
      } else {
        targetEl = null;
      }
    };

    const onUp = () => {
      const g = ghost;
      ghost = null;
      if (g) g.remove();
      cell.classList.remove('dragging');
      clearTargets();
      const target = targetEl;
      targetEl = null;
      if (g && target) {
        const targetSlot = Number(target.dataset.slot);
        const targetPid = target.dataset.photoId || null;
        if (targetSlot !== slot) {
          swapSlotsInWorking(slot, targetSlot);
        } else {
          renderGrid();
        }
      }
    };

    cell.addEventListener('pointerdown', onDown);
    cell.addEventListener('pointermove', onMove);
    cell.addEventListener('pointerup', onUp);
    cell.addEventListener('pointercancel', onUp);
  }

  function swapSlotsInWorking(fromSlot, toSlot) {
    const layout = stagedLayout().slice();
    while (layout.length < 15) layout.push(null);
    const tmp = layout[fromSlot - 1];
    layout[fromSlot - 1] = layout[toSlot - 1];
    layout[toSlot - 1] = tmp;
    workingLayout = layout;
    renderGrid();
    log(`Slot ${fromSlot} ⇄ slot ${toSlot}`);
  }


  function saveLayout(payload) {
    fetch('/api/layout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ layout: payload }),
    }).then(r => r.json()).then(res => {
      if (res.git_ok) log('Ordre sauvegardé + poussé ✓');
      else log((res.git_log || ['Push: échec']).join(' · '));
    }).catch(() => log('Erreur sauvegarde ordre'));
  }

  async function deletePhoto(pid) {
    const photo = state.data[currentMonth]?.photos.find(p => p.id === pid);
    const r = await fetch('/api/delete-photo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ month: currentMonth, id: pid }),
    });
    const d = await r.json();
    log(`${photo?.name || pid} supprimé`);
    if (d.git_ok) log('Suppression poussée ✓');
    workingLayout = null; // server layout refreshed — drop any staged changes
    await fetchMonths();
  }

  /* ---------- upload ---------- */
  async function handleFiles(files) {
    if (!currentMonth) { alert('Aucun mois — clique « Nouveau mois »'); return; }
    const arr = Array.from(files).filter(f => /^image\//.test(f.type));
    if (!arr.length) { log('Aucune image trouvée'); return; }

    for (const file of arr) {
      log(`Traitement ${file.name}…`);
      try {
        const raw = await file.arrayBuffer();
        const b64 = await blobToBase64(raw);
        const r = await fetch('/api/upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ month: currentMonth, file: { name: file.name, mime: file.type, b64 } }),
        });
        const d = await r.json();
        if (!r.ok) { log(`Erreur ${file.name}: ${d.error || 'inconnu'}`); continue; }
        const kb = Math.round((d.photo?.bytes || 0) / 1024);
        log(`✓ ${d.photo.name} (${kb} Ko)`);
        if (d.manifest_ok) log('Manifeste reconstruit ✓');
        (d.git_log || []).forEach(l => log(l));
      } catch (e) {
        log(`Erreur ${file.name}: ${e.message}`);
      }
    }
    await fetchMonths();
  }

  function blobToBase64(buf) {
    return new Promise((resolve) => {
      const len = buf.byteLength;
      const u8 = new Uint8Array(buf);
      let binary = '';
      const chunk = 0x8000;
      for (let i = 0; i < len; i += chunk) binary += String.fromCharCode.apply(null, u8.subarray(i, i + chunk));
      resolve(btoa(binary));
    });
  }

  dropZone.addEventListener('dragover', (e) => { e.preventDefault(); dropZone.classList.add('drag-over'); });
  dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag-over'));
  dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('drag-over');
    handleFiles(e.dataTransfer.files);
  });
  dropBrowse.addEventListener('click', (e) => { e.stopPropagation(); dropInput.click(); });
  dropZone.addEventListener('click', () => dropInput.click());
  dropInput.addEventListener('change', () => { handleFiles(dropInput.files); dropInput.value = ''; });

  /* ---------- buttons ---------- */
  $('newMonthBtn').addEventListener('click', async () => {
    const val = prompt('Nouveau mois — format YYYY-MM (ex: 2026-12)');
    if (!val) return;
    const month = val.trim();
    const r = await fetch('/api/new-month', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ month }),
    });
    const d = await r.json();
    if (r.ok) {
      log(`Mois ${month} créé ✓`);
      currentMonth = month;
      await fetchMonths();
      currentMonth = month;
      monthSelect.value = month;
      renderGrid();
    } else log(`Erreur: ${d.error || 'inconnu'}`);
  });

  $('saveLayoutBtn').addEventListener('click', () => {
    if (!currentMonth) return;
    const layout = stagedLayout();
    if (!layout || !layout.length) return;
    // optimistic local state — the server merges into layout/layout.json
    if (!state.data[currentMonth]) state.data[currentMonth] = { layout: layout.slice(), photos: [] };
    state.data[currentMonth].layout = layout.slice();
    saveLayout({ [currentMonth]: layout });
    workingLayout = null;
    renderGrid();
    log('Ordre courant poussé');
  });

  $('pushBtn').addEventListener('click', async () => {
    log('Push GitHub…');
    const r = await fetch('/api/push', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    const d = await r.json();
    (d.git_log || []).forEach(l => log(l));
  });

  tokenRegen.addEventListener('click', () => {
    window.open('https://github.com/settings/personal-access-tokens/new', '_blank');
    log('Onglet GitHub ouvert — crée un nouveau token fine-grained et mets la date dans pc/config.json');
  });

  /* ---------- boot ---------- */
  fetchMonths();
})();
