const DEFAULT_SITE = 'https://regalos-cl.ddiegosebastianbb.workers.dev';

const el = (id) => document.getElementById(id);

async function loadSettings() {
  const stored = await chrome.storage.local.get(['rj_settings']);
  const s = stored.rj_settings || {};
  el('inp-site').value = s.siteUrl || DEFAULT_SITE;
  el('inp-token').value = s.ingestToken || '';
  el('inp-prices').checked = Boolean(s.autoPrices);
  el('inp-max').value = s.maxItems || 80;
  el('inp-delay').value = s.delayMs || 1800;
  el('inp-comm').value = s.minCommission || 1;
  el('inp-skip').checked = s.skipExisting !== false;
  el('inp-no-super').checked = s.filterSupermarket !== false;
  el('inp-del-unmatched').checked = s.autoDeleteUnmatched !== false;
}

async function saveSettings() {
  const settings = {
    siteUrl: el('inp-site').value.trim().replace(/\/+$/, '') || DEFAULT_SITE,
    ingestToken: el('inp-token').value.trim(),
    autoPrices: el('inp-prices').checked,
    maxItems: Number(el('inp-max').value || 80),
    delayMs: Number(el('inp-delay').value || 1800),
    minCommission: Number(el('inp-comm').value || 1),
    skipExisting: el('inp-skip').checked,
    filterSupermarket: el('inp-no-super').checked,
    autoDeleteUnmatched: el('inp-del-unmatched').checked,
  };
  await chrome.storage.local.set({ rj_settings: settings });
  return settings;
}

function renderState(state) {
  if (!state) return;
  el('st-proc').textContent = `${state.processed || 0}/${state.total || 0}`;
  el('st-saved').textContent = String(state.saved || 0);
  el('st-skip').textContent = String(state.skipped || 0);
  el('st-fail').textContent = String(state.failed || 0);

  const running = Boolean(state.running);
  const paused = Boolean(state.paused);
  el('status-line').textContent = running
    ? `${paused ? '[PAUSA] ' : ''}${state.currentLabel || state.mode || 'Ejecutando...'}`
    : state.currentLabel || 'Listo. Abre mercadolibre.cl en Brave.';

  el('btn-kids-viral').disabled = running;
  el('btn-single').disabled = running;
  el('btn-listing').disabled = running;
  el('btn-categories').disabled = running;
  el('btn-prices').disabled = running;
  el('btn-convert').disabled = running;
  el('btn-pause').disabled = !running;
  el('btn-pause').textContent = paused ? 'Reanudar' : 'Pausar';
  el('btn-stop').disabled = !running;

  const logsBox = el('logs');
  const logs = Array.isArray(state.logs) ? state.logs : [];
  logsBox.innerHTML = logs.length
    ? logs
        .map((l) => `<div class="log-${l.level || 'info'}">[${l.time}] ${escapeHtml(l.msg)}</div>`)
        .join('')
    : '<div class="log-info">Sin actividad todavía.</div>';

  const sniffBox = el('sniff-box');
  if (state.sniffedEndpoint?.url) {
    sniffBox.style.display = 'block';
    sniffBox.innerHTML = `<div><b>Endpoint ML detectado:</b> ${escapeHtml(state.sniffedEndpoint.method)} ${escapeHtml(state.sniffedEndpoint.url)} → ${escapeHtml(state.sniffedEndpoint.shortUrl || 'meli.la')}</div><button id="btn-copy-sniff" class="btn-ghost" style="margin-top:5px;padding:4px 6px;font-size:10px;">Copiar JSON del endpoint</button>`;
    const copyBtn = el('btn-copy-sniff');
    copyBtn?.addEventListener('click', async () => {
      await navigator.clipboard.writeText(JSON.stringify(state.sniffedEndpoint, null, 2));
      copyBtn.textContent = '¡Copiado!';
    });
  } else {
    sniffBox.style.display = 'none';
  }
}

function escapeHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

async function getActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

async function refreshState() {
  const res = await chrome.runtime.sendMessage({ type: 'GET_STATE' }).catch(() => null);
  if (res?.state) renderState(res.state);
}

el('btn-save-cfg').addEventListener('click', async () => {
  await saveSettings();
  el('status-line').textContent = 'Configuración guardada.';
});

el('btn-single').addEventListener('click', async () => {
  await saveSettings();
  const tab = await getActiveTab();
  if (!tab?.id || !String(tab.url || '').includes('mercadolibre.cl')) {
    el('status-line').textContent = 'Abre primero una ficha de producto en mercadolibre.cl.';
    return;
  }
  el('btn-single').disabled = true;
  el('status-line').textContent = 'Pulsando Compartir y enviando a RegaloJusto...';
  const res = await chrome.runtime.sendMessage({ type: 'CAPTURE_CURRENT_PRODUCT', tabId: tab.id });
  el('btn-single').disabled = false;
  el('status-line').textContent = res?.ok ? res.message : res?.error || 'Error capturando producto.';
  refreshState();
});

el('btn-listing').addEventListener('click', async () => {
  await saveSettings();
  const tab = await getActiveTab();
  if (!tab?.id || !String(tab.url || '').includes('mercadolibre.cl')) {
    el('status-line').textContent = 'Abre primero /ofertas, /mas-vendidos o una búsqueda en mercadolibre.cl.';
    return;
  }
  const res = await chrome.runtime.sendMessage({ type: 'START_CURRENT_LISTING_BATCH', tabId: tab.id });
  if (!res?.ok) el('status-line').textContent = res?.error || 'No se pudo iniciar.';
  refreshState();
});

el('btn-kids-viral').addEventListener('click', async () => {
  await saveSettings();
  const res = await chrome.runtime.sendMessage({ type: 'START_KIDS_VIRAL_BATCH' });
  if (!res?.ok) el('status-line').textContent = res?.error || 'No se pudo iniciar.';
  refreshState();
});

el('btn-categories').addEventListener('click', async () => {
  await saveSettings();
  const res = await chrome.runtime.sendMessage({ type: 'START_CATEGORIES_BATCH' });
  if (!res?.ok) el('status-line').textContent = res?.error || 'No se pudo iniciar.';
  refreshState();
});

el('inp-prices').addEventListener('change', saveSettings);
el('btn-prices').addEventListener('click', async () => {
  await saveSettings();
  const res = await chrome.runtime.sendMessage({ type: 'START_PRICES' });
  if (!res?.ok) el('status-line').textContent = res?.error || 'No se pudo iniciar.';
  refreshState();
});

el('btn-convert').addEventListener('click', async () => {
  await saveSettings();
  const res = await chrome.runtime.sendMessage({ type: 'START_CONVERT_EXISTING' });
  if (!res?.ok) el('status-line').textContent = res?.error || 'No se pudo iniciar.';
  refreshState();
});

el('btn-pause').addEventListener('click', async () => {
  const isResume = el('btn-pause').textContent === 'Reanudar';
  await chrome.runtime.sendMessage({ type: isResume ? 'RESUME_JOB' : 'PAUSE_JOB' });
  refreshState();
});

el('btn-stop').addEventListener('click', async () => {
  await chrome.runtime.sendMessage({ type: 'STOP_JOB' });
  refreshState();
});

loadSettings().then(refreshState);
setInterval(refreshState, 900);
