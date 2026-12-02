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
  const syncBadge = $('syncBadge');
  const syncText = $('syncText');

  let state = { months: [], data: {}, token: null };
  let currentMonth = null;
  let selectedSlot = null; // slot number 1..15

  const MONTH_LABELS = {
    '2026-09': 'Sept 2026', '2026-10': 'Oct 2026', '2026-11': 'Nov 2026',
    '2026-12': 'Déc 2026', '2027-01': 'Jan 2027', '2027-02': 'Fév 2027',
  };
  const monthLabel = (m) => MONTH_LABELS[m] || m;

  const GITHUB_URL = 'https://aymenbadr-ai.github.io/app-cliente';
  const PAGE_URL = GITHUB_URL + '/layout/sync-status.json';
  const LIVE_LAYOUT_URL = GITHUB_URL + '/layout/layout.json';
  let lastLiveSyncAt = null;

  function showGitHubSync(status, text) {
    if (!syncBadge) return;
    if (status === 'idle') { syncBadge.hidden = true; syncBadge.className = 'sync-badge'; return; }
    syncBadge.hidden = false;
    syncBadge.className = 'sync-badge ' + status;
    syncText.textContent = text || (status === 'syncing' ? 'Synchro GitHub…'
      : status === 'done' ? 'Synchro GitHub ✓'
      : status === 'error' ? 'Erreur synchro' : 'Synchro GitHub…');
  }

  async function refreshGridFromLiveLayout() {
    try {
      const r = await fetch(LIVE_LAYOUT_URL + '?t=' + Date.now(), { cache: 'no-store' });
      if (!r.ok) return;
      const live = await r.json();
      if (live && typeof live === 'object') {
        for (const [m, layout] of Object.entries(live)) {
          if (state.data[m] && Array.isArray(layout)) {
            state.data[m].layout = layout.map(id => {
              const ids = new Set((state.data[m].photos || []).map(p => p.id));
              return (id && ids.has(id)) ? id : null;
            });
          }
        }
        renderGrid();
        log('Grille mise à jour depuis GitHub ✓');
      }
    } catch (e) { /* offline */ }
  }

  async function pollGitHubSync() {
    try {
      const r = await fetch(PAGE_URL + '?t=' + Date.now(), { cache: 'no-store' });
      if (!r.ok) return;
      const s = await r.json();
      if (!s || !s.status) return;
      const ageMs = Date.now() - new Date(s.at).getTime();
      if (isNaN(ageMs) || ageMs > 120000) { showGitHubSync('idle'); return; }
      if (s.status === 'syncing') {
        showGitHubSync('syncing');
      } else if (s.status === 'done') {
        showGitHubSync('ok');
        if (lastLiveSyncAt !== s.at) {
          lastLiveSyncAt = s.at;
          refreshGridFromLiveLayout();
        }
      } else if (s.status === 'error') {
        showGitHubSync('error');
      }
    } catch (e) { /* offline */ }
  }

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
      monthSelect.onchange = () => { currentMonth = monthSelect.value; selectedSlot = null; renderGrid(); };
    } else {
      currentMonth = null;
    }
  }

  function renderToken() {
    const t = state.token;
    if (!t) { tokenBadge.textContent = 'Token —'; tokenBadge.className = 'token-badge'; return; }
    const color = t.status === 'ok' ? 'ok' : t.status === 'expired' ? 'expired' : 'warning';
    tokenBadge.textContent = `Token: ${t.message}`;
    tokenBadge.className = `token-badge ${color}`;
    if (t.status === 'warning' || t.status === 'expired' || t.status === 'unknown') {
      tokenBanner.hidden = false;
      tokenBannerText.textContent = t.message;
    } else {
      tokenBanner.hidden = true;
    }
  }

  function renderGrid() {
    grid.innerHTML = '';
    const data = state.data[currentMonth];
    if (!data) { grid.innerHTML = '<p style="color:#98A0AC">Aucun mois — clique sur « Nouveau mois »</p>'; return; }

    // 5 rows × 3 cols, slot 1 bottom-left … slot 15 top-right
    const cells = new Array(15).fill(null);
    data.layout.forEach((pid, i) => { cells[i] = pid; });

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
          <img src="/api/photos/${currentMonth}/${photo?.name || ''}" draggable="true" alt="${photo?.name || ''}">
          <span class="slot-num">${n}</span>
          <button class="slot-delete" title="Supprimer" aria-label="Supprimer photo ${n}">✕</button>`;
        const img = cell.querySelector('img');
        img.addEventListener('dragstart', (e) => {
          e.dataTransfer.setData('text/plain', String(n));
          e.dataTransfer.effectAllowed = 'move';
          cell.classList.add('dragging');
        });
        img.addEventListener('dragend', () => cell.classList.remove('dragging'));
        cell.querySelector('.slot-delete').addEventListener('click', (e) => {
          e.stopPropagation();
          if (confirm(`Supprimer ${photo?.name || pid} du mois ${monthLabel(currentMonth)} ?\nLa photo sera supprimée du disque.`)) {
            deletePhoto(pid);
          }
        });
      } else {
        cell.innerHTML = `<span class="slot-num">${n}</span>`;
      }

      // click-to-move (tap-swap on desktop, mirrors mobile behavior)
      cell.addEventListener('click', () => {
        if (!selectedSlot) {
          if (pid) { selectedSlot = n; cell.classList.add('selected'); log(`Slot ${n} sélectionné — clique maintenant sur un emplacement`); }
          return;
        }
        if (selectedSlot === n) { selectedSlot = null; renderGrid(); return; }
        swapSlots(selectedSlot, n);
        selectedSlot = null;
        renderGrid();
      });

      // drag & drop
      cell.addEventListener('dragover', (e) => { e.preventDefault(); cell.classList.add('drop-target'); });
      cell.addEventListener('dragleave', () => cell.classList.remove('drop-target'));
      cell.addEventListener('drop', (e) => {
        e.preventDefault();
        cell.classList.remove('drop-target');
        const from = parseInt(e.dataTransfer.getData('text/plain'), 10);
        if (!isNaN(from) && from !== n) swapSlots(from, n);
        renderGrid();
      });

      grid.appendChild(cell);
    }
  }

  function swapSlots(fromSlot, toSlot) {
    const data = state.data[currentMonth];
    if (!data) return;
    const layout = data.layout.slice();
    const tmp = layout[fromSlot - 1];
    layout[fromSlot - 1] = layout[toSlot - 1];
    layout[toSlot - 1] = tmp;
    data.layout = layout;
    saveLayout({ [currentMonth]: layout });
    log(`Échange slot ${fromSlot} ⇄ slot ${toSlot}`);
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

  $('deleteMonthBtn').addEventListener('click', async () => {
    if (!currentMonth) { log('Aucun mois sélectionné'); return; }
    const n = (state.data[currentMonth]?.photos || []).length;
    const label = monthLabel(currentMonth);
    if (!confirm(`Supprimer le mois ${label} ?
${n} photo(s) + l'ordre — tout sera effacé définitivement. 

Appuyer sur OK pour supprimer.`)) return;
    log(`Suppression du mois ${label}…`);
    const r = await fetch('/api/delete-month', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ month: currentMonth }),
    });
    const d = await r.json();
    if (r.ok) {
      log(`Mois ${label} supprimé ✓ (${d.git_ok ? 'poussé ✓' : 'push — voir journal'})`);
      currentMonth = null;
      await fetchMonths();
      if (currentMonth === null && state.months.length) { currentMonth = state.months[0]; monthSelect.value = currentMonth; }
      renderGrid();
    } else {
      log(`Erreur: ${d.error || 'inconnu'}`);
    }
  });

  $('saveLayoutBtn').addEventListener('click', () => {
    if (!currentMonth) return;
    const layout = state.data[currentMonth]?.layout;
    if (!layout) return;
    saveLayout({ [currentMonth]: layout });
    log('Ordre courant poussé');
  });

  $('pushBtn').addEventListener('click', async () => {
    log('Push GitHub…');
    try {
      const r = await fetch('/api/push', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
      const d = await r.json();
      (d.git_log || []).forEach(l => log(l));
    } catch (e) {
      log('Erreur push: ' + e.message);
    }
  });

  tokenRegen.addEventListener('click', () => {
    window.open('https://github.com/settings/personal-access-tokens/new', '_blank');
    log('Onglet GitHub ouvert — crée un nouveau token fine-grained et mets la date dans pc/config.json');
  });

  /* ---------- boot ---------- */
  pollGitHubSync();
  setInterval(pollGitHubSync, 6000);
  fetchMonths();
})();
