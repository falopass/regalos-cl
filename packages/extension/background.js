const DEFAULT_SITE_URL = 'https://regalos-cl.ddiegosebastianbb.workers.dev';

const GIFT_CATEGORY_URLS = [
  // Top 16 categorías de regalos / más vendidos ML Chile
  'https://www.mercadolibre.cl/mas-vendidos/MLC1132', // Juegos y Juguetes
  'https://www.mercadolibre.cl/mas-vendidos/MLC1384', // Bebés
  'https://www.mercadolibre.cl/mas-vendidos/MLC1574', // Hogar y Muebles
  'https://www.mercadolibre.cl/mas-vendidos/MLC1246', // Belleza y Cuidado Personal
  'https://www.mercadolibre.cl/mas-vendidos/MLC1000', // Electrónica, Audio y Video
  'https://www.mercadolibre.cl/mas-vendidos/MLC1144', // Consolas y Videojuegos
  'https://www.mercadolibre.cl/mas-vendidos/MLC1276', // Deportes y Fitness
  'https://www.mercadolibre.cl/mas-vendidos/MLC1071', // Animales y Mascotas
  'https://www.mercadolibre.cl/mas-vendidos/MLC5726', // Electrodomésticos
  'https://www.mercadolibre.cl/mas-vendidos/MLC1747', // Herramientas
  'https://www.mercadolibre.cl/mas-vendidos/MLC3937', // Joyas y Relojes
  'https://www.mercadolibre.cl/mas-vendidos/MLC1648', // Computación y Gaming
  'https://www.mercadolibre.cl/mas-vendidos/MLC1368', // Arte, Librería y Mercería
  'https://www.mercadolibre.cl/mas-vendidos/MLC1182', // Instrumentos Musicales
  'https://www.mercadolibre.cl/mas-vendidos/MLC3025', // Libros
  'https://www.mercadolibre.cl/ofertas',
  // 20 búsquedas curadas de alta conversión de regalos en Chile (todos los presupuestos y edades)
  'https://listado.mercadolibre.cl/bloques-magneticos-construccion',
  'https://listado.mercadolibre.cl/lego-ninos',
  'https://listado.mercadolibre.cl/peluche-capibara',
  'https://listado.mercadolibre.cl/juego-de-mesa-familiar',
  'https://listado.mercadolibre.cl/vaso-termico-stanley',
  'https://listado.mercadolibre.cl/skincare-coreano',
  'https://listado.mercadolibre.cl/proyector-astronauta-galaxia',
  'https://listado.mercadolibre.cl/proyector-portatil-mini',
  'https://listado.mercadolibre.cl/audifonos-bluetooth-jbl-xiaomi',
  'https://listado.mercadolibre.cl/parlante-bluetooth-jbl',
  'https://listado.mercadolibre.cl/set-parrillero-asado',
  'https://listado.mercadolibre.cl/cafetera-prensa-francesa',
  'https://listado.mercadolibre.cl/maleta-arte-dibujo-ninos',
  'https://listado.mercadolibre.cl/consola-retro-portatil',
  'https://listado.mercadolibre.cl/smartwatch-xiaomi',
  'https://listado.mercadolibre.cl/pistola-masajeadora-muscular',
  'https://listado.mercadolibre.cl/set-alimentacion-silicona-bebe',
  'https://listado.mercadolibre.cl/difusor-aromaterapia-ultrasonico',
  'https://listado.mercadolibre.cl/teclado-mecanico-gamer-rgb',
  'https://listado.mercadolibre.cl/perfume-arabe',
];

const KIDS_DEFAULT_OCCASIONS = ['dia-del-nino', 'cumpleanos', 'navidad', 'regalo-sorpresa'];

// 30 búsquedas virales verificadas de juguetes niños Chile/LATAM 2026 (TikTok / Shorts / Reels / Roblox / ML Chile)
const VIRAL_KIDS_TOY_SOURCES = [
  // Squishies 2.0 (comida + animales + caja sorpresa)
  { url: 'https://listado.mercadolibre.cl/squishy-mantequilla', label: 'Squishy mantequilla', trendBadge: 'Viral Squishy 2026', trendScore: 98, audiences: ['ninos-6-8', 'ninos-9-12', 'adolescentes'], minPrice: 3990, maxPrice: 24990 },
  { url: 'https://listado.mercadolibre.cl/taba-squishy', label: 'Taba squishy', trendBadge: 'Viral Squishy 2026', trendScore: 98, audiences: ['ninos-6-8', 'ninos-9-12', 'adolescentes'], minPrice: 3990, maxPrice: 22990 },
  { url: 'https://listado.mercadolibre.cl/squishy-capibara', label: 'Squishy capibara', trendBadge: 'Viral Squishy 2026', trendScore: 97, audiences: ['ninos-3-5', 'ninos-6-8', 'ninos-9-12'], minPrice: 3990, maxPrice: 22990 },
  { url: 'https://listado.mercadolibre.cl/squishy-axolote', label: 'Squishy axolote', trendBadge: 'Viral Squishy 2026', trendScore: 95, audiences: ['ninos-3-5', 'ninos-6-8', 'ninos-9-12'], minPrice: 3990, maxPrice: 22990 },
  { url: 'https://listado.mercadolibre.cl/squishy-jumbo', label: 'Squishy jumbo', trendBadge: 'Viral Squishy 2026', trendScore: 95, audiences: ['ninos-6-8', 'ninos-9-12', 'adolescentes'], minPrice: 5990, maxPrice: 29990 },
  { url: 'https://listado.mercadolibre.cl/squishy-caja-sorpresa', label: 'Squishy caja sorpresa', trendBadge: 'Sorpresa Viral 2026', trendScore: 96, audiences: ['ninos-6-8', 'ninos-9-12', 'adolescentes'], minPrice: 5990, maxPrice: 29990 },
  // Brainrot italiano + Roblox (Steal a Brainrot / personajes virales)
  { url: 'https://listado.mercadolibre.cl/peluche-brainrot', label: 'Peluche brainrot', trendBadge: 'Viral Brainrot 2026', trendScore: 99, audiences: ['ninos-6-8', 'ninos-9-12', 'adolescentes'], minPrice: 3990, maxPrice: 24990 },
  { url: 'https://listado.mercadolibre.cl/tun-tun-sahur-peluche', label: 'Tun Tun Sahur peluche', trendBadge: 'Viral Brainrot 2026', trendScore: 99, audiences: ['ninos-6-8', 'ninos-9-12', 'adolescentes'], minPrice: 3990, maxPrice: 24990 },
  { url: 'https://listado.mercadolibre.cl/tralalero-tralala-peluche', label: 'Tralalero Tralala peluche', trendBadge: 'Viral Brainrot 2026', trendScore: 98, audiences: ['ninos-6-8', 'ninos-9-12', 'adolescentes'], minPrice: 3990, maxPrice: 24990 },
  { url: 'https://listado.mercadolibre.cl/ballerina-capuchina-peluche', label: 'Ballerina Capuchina peluche', trendBadge: 'Viral Brainrot 2026', trendScore: 98, audiences: ['ninos-6-8', 'ninos-9-12', 'adolescentes'], minPrice: 3990, maxPrice: 24990 },
  { url: 'https://listado.mercadolibre.cl/brr-brr-patapim-peluche', label: 'Brr Brr Patapim peluche', trendBadge: 'Viral Brainrot 2026', trendScore: 96, audiences: ['ninos-6-8', 'ninos-9-12', 'adolescentes'], minPrice: 3990, maxPrice: 24990 },
  { url: 'https://listado.mercadolibre.cl/figuras-brainrot-set', label: 'Figuras brainrot set', trendBadge: 'Viral Brainrot 2026', trendScore: 97, audiences: ['ninos-6-8', 'ninos-9-12', 'adolescentes'], minPrice: 5990, maxPrice: 29990 },
  { url: 'https://listado.mercadolibre.cl/steal-a-brainrot-peluche', label: 'Steal a Brainrot peluche', trendBadge: 'Viral Roblox 2026', trendScore: 99, audiences: ['ninos-6-8', 'ninos-9-12', 'adolescentes'], minPrice: 4990, maxPrice: 29990 },
  // Guerreras K-Pop (KPop Demon Hunters)
  { url: 'https://listado.mercadolibre.cl/muneca-guerreras-kpop', label: 'Muñeca Guerreras K-Pop', trendBadge: 'Hit Guerreras K-Pop', trendScore: 99, audiences: ['ninos-3-5', 'ninos-6-8', 'ninos-9-12'], minPrice: 9990, maxPrice: 49990 },
  { url: 'https://listado.mercadolibre.cl/peluche-derpy-guerreras-kpop', label: 'Peluche Derpy Guerreras K-Pop', trendBadge: 'Hit Guerreras K-Pop', trendScore: 98, audiences: ['ninos-3-5', 'ninos-6-8', 'ninos-9-12'], minPrice: 6990, maxPrice: 39990 },
  { url: 'https://listado.mercadolibre.cl/guerreras-kpop-light-stick', label: 'Guerreras K-Pop light stick', trendBadge: 'Hit Guerreras K-Pop', trendScore: 97, audiences: ['ninos-6-8', 'ninos-9-12', 'adolescentes'], minPrice: 7990, maxPrice: 39990 },
  { url: 'https://listado.mercadolibre.cl/disfraz-guerreras-kpop-nina', label: 'Disfraz Guerreras K-Pop niña', trendBadge: 'Hit Guerreras K-Pop', trendScore: 96, audiences: ['ninos-3-5', 'ninos-6-8', 'ninos-9-12'], minPrice: 12990, maxPrice: 55000 },
  // Blind boxes post-Labubu + Pokémon TCG
  { url: 'https://listado.mercadolibre.cl/baby-three-caja-sorpresa', label: 'Baby Three caja sorpresa', trendBadge: 'Blind Box Viral', trendScore: 96, audiences: ['ninos-6-8', 'ninos-9-12', 'adolescentes'], minPrice: 6990, maxPrice: 34990 },
  { url: 'https://listado.mercadolibre.cl/peluche-caja-sorpresa-vinilo', label: 'Peluche caja sorpresa vinilo', trendBadge: 'Blind Box Viral', trendScore: 94, audiences: ['ninos-6-8', 'ninos-9-12', 'adolescentes'], minPrice: 5990, maxPrice: 29990 },
  { url: 'https://listado.mercadolibre.cl/sobre-cartas-pokemon', label: 'Sobre cartas Pokémon', trendBadge: 'Boom Pokémon ML', trendScore: 98, audiences: ['ninos-6-8', 'ninos-9-12', 'adolescentes'], minPrice: 4990, maxPrice: 24990 },
  { url: 'https://listado.mercadolibre.cl/pokemon-mega-evolution-blister', label: 'Pokémon Mega Evolution blister', trendBadge: 'Boom Pokémon ML', trendScore: 97, audiences: ['ninos-6-8', 'ninos-9-12', 'adolescentes'], minPrice: 11990, maxPrice: 49990 },
  // Minecraft, Roblox DLC y MrBeast Lab
  { url: 'https://listado.mercadolibre.cl/bloques-magneticos-minecraft', label: 'Bloques magnéticos Minecraft', trendBadge: '#1 ML Niños Chile', trendScore: 99, audiences: ['ninos-3-5', 'ninos-6-8', 'ninos-9-12'], minPrice: 9990, maxPrice: 55000 },
  { url: 'https://listado.mercadolibre.cl/peluche-minecraft', label: 'Peluche Minecraft', trendBadge: 'Top Gaming Niños', trendScore: 94, audiences: ['ninos-3-5', 'ninos-6-8', 'ninos-9-12'], minPrice: 6990, maxPrice: 29990 },
  { url: 'https://listado.mercadolibre.cl/roblox-figuras-codigo', label: 'Roblox figuras código', trendBadge: 'Viral Roblox 2026', trendScore: 97, audiences: ['ninos-6-8', 'ninos-9-12', 'adolescentes'], minPrice: 7990, maxPrice: 39990 },
  { url: 'https://listado.mercadolibre.cl/mr-beast-lab-figura', label: 'MrBeast Lab figura', trendBadge: 'Reveal Viral 2026', trendScore: 96, audiences: ['ninos-6-8', 'ninos-9-12', 'adolescentes'], minPrice: 7990, maxPrice: 39990 },
  // Demo visual explosiva para Reels / Shorts / TikTok
  { url: 'https://listado.mercadolibre.cl/auto-control-remoto-drift', label: 'Auto control remoto drift', trendBadge: 'Demo Wow Reels', trendScore: 96, audiences: ['ninos-6-8', 'ninos-9-12', 'adolescentes'], minPrice: 10990, maxPrice: 49990 },
  { url: 'https://listado.mercadolibre.cl/auto-transformer-robot-luces', label: 'Auto transformer robot luces', trendBadge: 'Demo Wow Reels', trendScore: 95, audiences: ['ninos-3-5', 'ninos-6-8'], minPrice: 8990, maxPrice: 39990 },
  { url: 'https://listado.mercadolibre.cl/robot-dinosaurio-control-remoto', label: 'Robot dinosaurio RC', trendBadge: 'Demo Wow Reels', trendScore: 95, audiences: ['ninos-3-5', 'ninos-6-8', 'ninos-9-12'], minPrice: 10990, maxPrice: 49990 },
  { url: 'https://listado.mercadolibre.cl/slime-kit-kawaii', label: 'Slime kit kawaii', trendBadge: 'Viral ASMR Niños', trendScore: 94, audiences: ['ninos-6-8', 'ninos-9-12'], minPrice: 5990, maxPrice: 29990 },
  { url: 'https://listado.mercadolibre.cl/mini-brands-caja-sorpresa', label: 'Mini Brands caja sorpresa', trendBadge: 'Sorpresa Viral 2026', trendScore: 95, audiences: ['ninos-6-8', 'ninos-9-12', 'adolescentes'], minPrice: 6990, maxPrice: 29990 },
];

// Excluir réplicas realistas de armas/hidrogel (riesgo legal Ley 17.798 Chile)
const REPLICA_WEAPON_RE = /\b(hidrogel|gel\s*blaster|airsoft|balines|m416|m16|ak[\s-]?47|glock|rifle\s+t[aá]ctico|pistola\s+met[aá]lica)\b/i;

let jobState = {
  running: false,
  paused: false,
  stopRequested: false,
  mode: '',
  currentLabel: '',
  total: 0,
  processed: 0,
  saved: 0,
  skipped: 0,
  failed: 0,
  logs: [],
  workerTabId: null,
  sniffedEndpoint: null,
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const jitter = (baseMs) => baseMs + Math.floor(Math.random() * 900);

async function saveState() {
  await chrome.storage.local.set({ rj_job_state: jobState }).catch(() => {});
}

function pushLog(msg, level = 'info') {
  const time = new Date().toLocaleTimeString('es-CL', { hour12: false });
  jobState.logs = [{ time, level, msg }, ...jobState.logs].slice(0, 40);
  saveState();
}

async function getSettings() {
  const stored = await chrome.storage.local.get(['rj_settings', 'rj_sniffed_endpoint']);
  const s = stored.rj_settings || {};
  if (stored.rj_sniffed_endpoint && !jobState.sniffedEndpoint) {
    jobState.sniffedEndpoint = stored.rj_sniffed_endpoint;
  }
  return {
    siteUrl: String(s.siteUrl || DEFAULT_SITE_URL).replace(/\/+$/, ''),
    ingestToken: String(s.ingestToken || '').trim(),
    maxItems: Math.min(300, Math.max(1, Number(s.maxItems || 80))),
    delayMs: Math.min(8000, Math.max(1000, Number(s.delayMs || 1800))),
    minCommission: Math.min(20, Math.max(1, Number(s.minCommission || 1))),
    skipExisting: s.skipExisting !== false,
    filterSupermarket: s.filterSupermarket !== false,
    autoDeleteUnmatched: s.autoDeleteUnmatched !== false,
  };
}

async function waitForPauseOrStop() {
  while (jobState.paused && !jobState.stopRequested) {
    await sleep(300);
  }
  return !jobState.stopRequested;
}

function waitForTabComplete(tabId, timeoutMs = 28000) {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (ok) => {
      if (settled) return;
      settled = true;
      chrome.tabs.onUpdated.removeListener(onUpdated);
      clearTimeout(timer);
      resolve(ok);
    };
    const onUpdated = (id, info) => {
      if (id === tabId && info.status === 'complete') finish(true);
    };
    const timer = setTimeout(() => finish(false), timeoutMs);
    chrome.tabs.onUpdated.addListener(onUpdated);
    chrome.tabs.get(tabId).then((tab) => {
      if (tab?.status === 'complete') finish(true);
    }).catch(() => finish(false));
  });
}

async function sendToTab(tabId, message) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return await chrome.tabs.sendMessage(tabId, message);
    } catch {
      if (attempt === 0) {
        await chrome.scripting.executeScript({ target: { tabId }, files: ['content.js'] }).catch(() => {});
      }
      await sleep(500);
    }
  }
  return { ok: false, error: 'No se pudo comunicar con la pestaña de Mercado Libre.' };
}

async function ensureWorkerTab(initialUrl) {
  if (jobState.workerTabId) {
    try {
      const existing = await chrome.tabs.get(jobState.workerTabId);
      if (existing?.id) {
        await chrome.tabs.update(existing.id, { url: initialUrl, active: false });
        await waitForTabComplete(existing.id);
        await sleep(900);
        return existing.id;
      }
    } catch {
      jobState.workerTabId = null;
    }
  }
  const tab = await chrome.tabs.create({ url: initialUrl, active: false });
  jobState.workerTabId = tab.id;
  await waitForTabComplete(tab.id);
  await sleep(1100);
  return tab.id;
}

async function closeWorkerTab() {
  if (jobState.workerTabId) {
    await chrome.tabs.remove(jobState.workerTabId).catch(() => {});
    jobState.workerTabId = null;
  }
}

async function apiRequest(settings, path, options = {}) {
  if (!settings.ingestToken) {
    throw new Error('Pega tu INGEST_TOKEN en la configuración de la extensión antes de iniciar.');
  }
  const res = await fetch(`${settings.siteUrl}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${settings.ingestToken}`,
      ...(options.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({ ok: false, error: `HTTP ${res.status}` }));
  if (!res.ok || data.ok === false) {
    throw new Error(data.error || `Error HTTP ${res.status} en ${path}`);
  }
  return data;
}

async function fetchExistingItemIds(settings) {
  try {
    const res = await apiRequest(settings, '/api/admin/affiliates/missing?filter=all');
    const set = new Set();
    for (const item of res.items || []) {
      if (item.mlItemId) set.add(String(item.mlItemId).toUpperCase());
    }
    return set;
  } catch {
    return new Set();
  }
}

async function ingestBatchToSite(settings, items) {
  if (items.length === 0) return { queued: 0, updated: 0 };
  return apiRequest(settings, '/api/admin/ingest', {
    method: 'POST',
    body: JSON.stringify({
      source: 'brave_extension',
      autoPublish: true,
      mirrorMedia: true,
      notes: `Brave Extension (${items.length} productos con link meli.la)`,
      items,
    }),
  });
}

async function runSingleCapture(tabId) {
  const settings = await getSettings();
  if (!settings.ingestToken) {
    return { ok: false, error: 'Configura tu INGEST_TOKEN primero en el popup.' };
  }

  pushLog('Leyendo ficha actual y pulsando Compartir en la Barra de Afiliados...');
  const res = await sendToTab(tabId, { type: 'SCRAPE_PRODUCT_AND_SHARE' });
  if (!res?.ok || !res.item) {
    const msg = res?.reason || res?.error || 'No se pudo capturar este producto.';
    pushLog(msg, 'warn');
    return { ok: false, error: msg };
  }

  try {
    const ingest = await ingestBatchToSite(settings, [res.item]);
    const msg = `Publicado: ${res.item.title.slice(0, 42)} -> ${res.item.affiliateUrl} (${res.commissionPct ?? '?'}% com.)`;
    pushLog(msg, 'ok');
    return { ok: true, item: res.item, ingest, message: msg };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    pushLog(`Error subiendo a RegaloJusto: ${msg}`, 'error');
    return { ok: false, error: msg };
  }
}

async function processProductUrlQueue(settings, candidates, modeName) {
  const existingIds = settings.skipExisting ? await fetchExistingItemIds(settings) : new Set();
  const filtered = candidates.filter((c) => !existingIds.has(String(c.mlItemId || '').toUpperCase()));
  const queue = filtered.slice(0, settings.maxItems);

  jobState.mode = modeName;
  jobState.total = queue.length;
  jobState.processed = 0;
  jobState.saved = 0;
  jobState.skipped = candidates.length - filtered.length;
  jobState.failed = 0;
  await saveState();

  if (queue.length === 0) {
    pushLog(`No hay productos nuevos por capturar (${jobState.skipped} ya estaban en tu catálogo).`, 'warn');
    return;
  }

  pushLog(`Iniciando ${modeName}: ${queue.length} productos nuevos (${jobState.skipped} ya existentes omitidos).`);
  let buffer = [];

  const flushBuffer = async () => {
    if (buffer.length === 0) return;
    const batch = buffer.splice(0, buffer.length);
    try {
      const res = await ingestBatchToSite(settings, batch);
      const count = (res.queued || 0) + (res.updated || 0);
      jobState.saved += count;
      pushLog(`Lote publicado en RegaloJusto: +${res.queued || 0} nuevos, ${res.updated || 0} actualizados (${res.mirroredImages || 0} fotos R2).`, 'ok');
    } catch (err) {
      jobState.failed += batch.length;
      pushLog(`Error subiendo lote: ${err instanceof Error ? err.message : String(err)}`, 'error');
    }
    await saveState();
  };

  for (let i = 0; i < queue.length; i++) {
    if (!(await waitForPauseOrStop())) break;
    const entry = queue[i];
    jobState.currentLabel = `[${i + 1}/${queue.length}] ${entry.title || entry.mlItemId}`;
    await saveState();

    try {
      const workerTabId = await ensureWorkerTab(entry.url);
      const res = await sendToTab(workerTabId, {
        type: 'SCRAPE_PRODUCT_AND_SHARE',
        filterSupermarket: settings.filterSupermarket,
      });

      if (res?.blocked) {
        jobState.paused = true;
        pushLog('PAUSADO: Mercado Libre pidió verificación en la pestaña de trabajo. Resuélvela y pulsa Reanudar.', 'error');
        await chrome.tabs.update(workerTabId, { active: true }).catch(() => {});
        await saveState();
        if (!(await waitForPauseOrStop())) break;
        i--;
        continue;
      }

      if (!res?.ok || !res.item) {
        jobState.skipped++;
        pushLog(`Omitido ${entry.mlItemId}: ${res?.reason || res?.error || 'sin botón Compartir'}`, 'warn');
      } else if (REPLICA_WEAPON_RE.test(res.item.title || '')) {
        jobState.skipped++;
        pushLog(`Omitido ${entry.mlItemId}: réplica de arma/hidrogel filtrada`, 'warn');
      } else if (typeof res.commissionPct === 'number' && res.commissionPct < settings.minCommission) {
        jobState.skipped++;
        pushLog(`Omitido ${entry.mlItemId}: comisión ${res.commissionPct}% < mínimo ${settings.minCommission}%`, 'warn');
      } else {
        if (entry.presetBadge && !res.item.trendBadge) res.item.trendBadge = entry.presetBadge;
        if (typeof entry.presetScore === 'number' && !res.item.trendScore) res.item.trendScore = entry.presetScore;
        if (Array.isArray(entry.presetAudiences) && entry.presetAudiences.length > 0) {
          res.item.suggestedAudiences = entry.presetAudiences;
        }
        if (Array.isArray(entry.presetOccasions) && entry.presetOccasions.length > 0) {
          res.item.suggestedOccasions = entry.presetOccasions;
        }
        buffer.push(res.item);
        pushLog(`OK ${res.item.title.slice(0, 38)} | ${res.item.affiliateUrl} (${res.commissionPct ?? '?'}%)`, 'ok');
        if (buffer.length >= 3) {
          await flushBuffer();
        }
      }
    } catch (err) {
      jobState.failed++;
      pushLog(`Error en ${entry.mlItemId}: ${err instanceof Error ? err.message : String(err)}`, 'error');
    }

    jobState.processed++;
    await saveState();
    await sleep(jitter(settings.delayMs));
  }

  await flushBuffer();
  await closeWorkerTab();
}

async function runCurrentListingBatch(activeTabId) {
  const settings = await getSettings();
  if (!settings.ingestToken) {
    throw new Error('Configura tu INGEST_TOKEN primero.');
  }

  jobState.running = true;
  jobState.paused = false;
  jobState.stopRequested = false;
  jobState.currentLabel = 'Recolectando productos de la página actual...';
  await saveState();

  try {
    const collected = await sendToTab(activeTabId, { type: 'COLLECT_LISTING_URLS', maxUrls: settings.maxItems + 30 });
    if (!collected?.ok || !Array.isArray(collected.items) || collected.items.length === 0) {
      pushLog(collected?.error || 'No se encontraron productos en esta pestaña de Mercado Libre.', 'error');
      return;
    }
    pushLog(`Detectados ${collected.items.length} productos en la pestaña actual.`);
    await processProductUrlQueue(settings, collected.items, 'Scrapear página actual');
  } finally {
    jobState.running = false;
    jobState.paused = false;
    jobState.currentLabel = 'Finalizado';
    await closeWorkerTab();
    await saveState();
  }
}

async function runCategoriesBatch() {
  const settings = await getSettings();
  if (!settings.ingestToken) {
    throw new Error('Configura tu INGEST_TOKEN primero.');
  }

  jobState.running = true;
  jobState.paused = false;
  jobState.stopRequested = false;
  jobState.mode = '36 Fuentes Regalo ML';
  jobState.currentLabel = 'Recorriendo categorías de Mercado Libre Chile...';
  jobState.total = settings.maxItems;
  jobState.processed = 0;
  jobState.saved = 0;
  jobState.skipped = 0;
  jobState.failed = 0;
  await saveState();

  try {
    const seen = new Set();
    const collected = [];
    const perCatTarget = Math.max(8, Math.ceil((settings.maxItems * 1.4) / GIFT_CATEGORY_URLS.length));

    for (let idx = 0; idx < GIFT_CATEGORY_URLS.length; idx++) {
      if (!(await waitForPauseOrStop())) break;
      if (collected.length >= settings.maxItems + 25) break;

      const catUrl = GIFT_CATEGORY_URLS[idx];
      jobState.currentLabel = `Leyendo categoría ${idx + 1}/${GIFT_CATEGORY_URLS.length}...`;
      await saveState();

      const workerTabId = await ensureWorkerTab(catUrl);
      const res = await sendToTab(workerTabId, { type: 'COLLECT_LISTING_URLS', maxUrls: perCatTarget });
      if (res?.ok && Array.isArray(res.items)) {
        let added = 0;
        for (const item of res.items) {
          if (!seen.has(item.mlItemId)) {
            seen.add(item.mlItemId);
            collected.push(item);
            added++;
          }
        }
        pushLog(`Categoría ${idx + 1}/${GIFT_CATEGORY_URLS.length}: +${added} candidatos (total ${collected.length}).`);
      }
      await sleep(1200);
    }

    await processProductUrlQueue(settings, collected, '36 Fuentes Regalo ML');
  } finally {
    jobState.running = false;
    jobState.paused = false;
    jobState.currentLabel = 'Finalizado';
    await closeWorkerTab();
    await saveState();
  }
}

async function runViralKidsBatch() {
  const settings = await getSettings();
  if (!settings.ingestToken) {
    throw new Error('Configura tu INGEST_TOKEN primero.');
  }

  jobState.running = true;
  jobState.paused = false;
  jobState.stopRequested = false;
  jobState.mode = '30 Juguetes Virales Niños 2026';
  jobState.currentLabel = 'Buscando las 30 tendencias virales de juguetes en ML Chile...';
  jobState.total = settings.maxItems;
  jobState.processed = 0;
  jobState.saved = 0;
  jobState.skipped = 0;
  jobState.failed = 0;
  await saveState();

  try {
    const seen = new Set();
    const collected = [];
    const perSourceKeep = Math.max(2, Math.min(5, Math.ceil((settings.maxItems * 1.4) / VIRAL_KIDS_TOY_SOURCES.length)));

    for (let idx = 0; idx < VIRAL_KIDS_TOY_SOURCES.length; idx++) {
      if (!(await waitForPauseOrStop())) break;
      if (collected.length >= settings.maxItems + 30) break;

      const src = VIRAL_KIDS_TOY_SOURCES[idx];
      jobState.currentLabel = `Tendencia ${idx + 1}/${VIRAL_KIDS_TOY_SOURCES.length}: ${src.label}`;
      await saveState();

      const workerTabId = await ensureWorkerTab(src.url);
      const res = await sendToTab(workerTabId, { type: 'COLLECT_LISTING_URLS', maxUrls: 18 });

      if (res?.blocked) {
        jobState.paused = true;
        pushLog('PAUSADO: Mercado Libre pidió verificación en la pestaña de trabajo. Resuélvela y pulsa Reanudar.', 'error');
        await chrome.tabs.update(workerTabId, { active: true }).catch(() => {});
        await saveState();
        if (!(await waitForPauseOrStop())) break;
        idx--;
        continue;
      }

      if (res?.ok && Array.isArray(res.items)) {
        const ranked = res.items
          .filter((item) => {
            if (!item.mlItemId || seen.has(item.mlItemId)) return false;
            if (REPLICA_WEAPON_RE.test(item.title || '')) return false;
            if (item.priceClp > 0) {
              if (src.minPrice && item.priceClp < src.minPrice) return false;
              if (src.maxPrice && item.priceClp > src.maxPrice) return false;
            }
            return true;
          })
          .sort((a, b) => {
            const scoreA = (a.isFull ? 25 : 0) + (a.rating || 4) * 4 + (a.discountPct > 0 ? 6 : 0);
            const scoreB = (b.isFull ? 25 : 0) + (b.rating || 4) * 4 + (b.discountPct > 0 ? 6 : 0);
            return scoreB - scoreA;
          });

        let added = 0;
        for (const item of ranked.slice(0, perSourceKeep)) {
          seen.add(item.mlItemId);
          collected.push({
            ...item,
            presetBadge: src.trendBadge,
            presetScore: src.trendScore,
            presetAudiences: src.audiences,
            presetOccasions: KIDS_DEFAULT_OCCASIONS,
          });
          added++;
        }
        pushLog(`[${idx + 1}/${VIRAL_KIDS_TOY_SOURCES.length}] ${src.label}: +${added} candidatos (total ${collected.length}).`);
      }
      await sleep(1100);
    }

    await processProductUrlQueue(settings, collected, '30 Juguetes Virales Niños 2026');
  } finally {
    jobState.running = false;
    jobState.paused = false;
    jobState.currentLabel = 'Finalizado';
    await closeWorkerTab();
    await saveState();
  }
}

async function runConvertExistingProducts(pricesOnly = false, automatic = false) {
  const settings = await getSettings();
  if (!settings.ingestToken) {
    throw new Error('Configura tu INGEST_TOKEN primero.');
  }

  if (jobState.running) return;
  jobState.running = true;
  jobState.paused = false;
  jobState.stopRequested = false;
  jobState.mode = pricesOnly ? 'Revisión de precios' : 'Convertir productos sin referido';
  jobState.currentLabel = 'Consultando catálogo...';
  jobState.processed = 0;
  jobState.saved = 0;
  jobState.skipped = 0;
  jobState.failed = 0;
  await saveState();

  try {
    const data = await apiRequest(settings, pricesOnly ? '/api/admin/prices' : '/api/admin/affiliates/missing?filter=missing');
    const queue = pricesOnly ? data.items : (data.items || []).slice(0, settings.maxItems);
    jobState.total = queue.length;
    await saveState();

    if (queue.length === 0) {
      if (pricesOnly) return;
      pushLog('¡Todos los productos en RegaloJusto ya tienen link oficial meli.la o /sec/!', 'ok');
      return;
    }

    pushLog(`${jobState.mode}: ${queue.length} productos.`);

    for (let i = 0; i < queue.length; i++) {
      if (!(await waitForPauseOrStop())) break;
      const prod = queue[i];
      jobState.currentLabel = `[${i + 1}/${queue.length}] ${prod.title.slice(0, 44)}`;
      await saveState();

      try {
        if (pricesOnly) {
          const url = new URL(prod.publicMlUrl);
          if (url.protocol !== 'https:' || !['www.mercadolibre.cl', 'articulo.mercadolibre.cl'].includes(url.hostname) ||
              !/^MLC\d+$/.test(prod.mlItemId) || !url.pathname.replace('MLC-', 'MLC').includes(prod.mlItemId)) {
            throw new Error('Sin ficha directa de Mercado Libre Chile');
          }
          const tabId = await ensureWorkerTab(url.href);
          const res = await sendToTab(tabId, { type: 'READ_PRICE', mlItemId: prod.mlItemId });
          if (res?.blocked) {
            if (automatic) {
              pushLog('Revisión interrumpida. Inicia sesión en Mercado Libre y vuelve a revisar.', 'warn');
              jobState.failed++;
              break;
            }
            jobState.paused = true;
            pushLog('Completa la verificación de Mercado Libre y pulsa Reanudar.', 'warn');
            await chrome.tabs.update(tabId, { active: true });
            if (!(await waitForPauseOrStop())) break;
            i--;
            continue;
          }
          if (!res?.ok) throw new Error(res?.reason || res?.error || 'Sin precio');
          await apiRequest(settings, '/api/admin/prices', {
            method: 'POST',
            body: JSON.stringify({ ...res.item, id: prod.id, lastCheckedAt: prod.lastCheckedAt }),
          });
          jobState.saved++;
          if (prod.priceClp !== res.item.priceClp) {
            pushLog(prod.title.slice(0, 38) + ': $' + prod.priceClp + ' → $' + res.item.priceClp, 'ok');
          }
          jobState.processed++;
          await saveState();
          await sleep(jitter(settings.delayMs));
          continue;
        }
        let targetProductUrl = prod.publicMlUrl;

        // If current URL is a search listing (listado.mercadolibre.cl), find a homonymous product with similar price
        if (prod.isListado || !prod.linkbuilderEligible) {
          const tabId = await ensureWorkerTab(prod.publicMlUrl);
          const pick = await sendToTab(tabId, {
            type: 'PICK_BEST_LISTADO_PRODUCT',
            targetTitle: prod.title,
            targetPriceClp: prod.priceClp,
          });
          if (pick?.blocked) {
            jobState.paused = true;
            pushLog('PAUSADO: verificación de ML en la pestaña de trabajo. Resuélvela y pulsa Reanudar.', 'error');
            await chrome.tabs.update(tabId, { active: true }).catch(() => {});
            await saveState();
            if (!(await waitForPauseOrStop())) break;
            i--;
            continue;
          }
          if (!pick?.ok || !pick.best?.url) {
            if (settings.autoDeleteUnmatched) {
              await apiRequest(settings, `/api/admin/products/${prod.id}`, { method: 'DELETE' }).catch(() => {});
              pushLog(`Eliminado (sin homónimo/precio parecido en ML): "${prod.title.slice(0, 34)}"`, 'warn');
            } else {
              pushLog(`Sin ficha ML homónima para "${prod.title.slice(0, 35)}"`, 'warn');
            }
            jobState.skipped++;
            jobState.processed++;
            await saveState();
            continue;
          }
          targetProductUrl = pick.best.url;
        }

        const tabId = await ensureWorkerTab(targetProductUrl);
        const res = await sendToTab(tabId, { type: 'SCRAPE_PRODUCT_AND_SHARE' });

        if (res?.blocked) {
          jobState.paused = true;
          pushLog('PAUSADO: verificación de ML en la pestaña de trabajo. Resuélvela y pulsa Reanudar.', 'error');
          await chrome.tabs.update(tabId, { active: true }).catch(() => {});
          await saveState();
          if (!(await waitForPauseOrStop())) break;
          i--;
          continue;
        }

        if (!res?.ok || !res.item?.affiliateUrl) {
          if (settings.autoDeleteUnmatched) {
            await apiRequest(settings, `/api/admin/products/${prod.id}`, { method: 'DELETE' }).catch(() => {});
            pushLog(`Eliminado (sin link referido): "${prod.title.slice(0, 34)}"`, 'warn');
          } else {
            pushLog(`No se obtuvo meli.la para "${prod.title.slice(0, 35)}": ${res?.reason || res?.error || 'omitido'}`, 'warn');
          }
          jobState.skipped++;
        } else {
          await apiRequest(settings, '/api/admin/affiliates/bulk-update', {
            method: 'POST',
            body: JSON.stringify({
              publishIfPending: true,
              items: [
                {
                  id: prod.id,
                  publicMlUrl: res.item.publicMlUrl,
                  affiliateUrl: res.item.affiliateUrl,
                  mlItemId: res.item.mlItemId,
                  priceClp: res.item.priceClp,
                  originalPriceClp: res.item.originalPriceClp,
                  discountPct: res.item.discountPct,
                  commissionTier: res.item.commissionTier,
                },
              ],
            }),
          });
          jobState.saved++;
          pushLog(`Convertido: ${prod.title.slice(0, 36)} -> ${res.item.affiliateUrl}`, 'ok');
        }
      } catch (err) {
        jobState.failed++;
        pushLog(`Error en "${prod.title.slice(0, 30)}": ${err instanceof Error ? err.message : String(err)}`, 'error');
      }

      jobState.processed++;
      await saveState();
      await sleep(jitter(settings.delayMs));
    }
  } finally {
    jobState.running = false;
    jobState.paused = false;
    jobState.currentLabel = pricesOnly
      ? `Precios confirmados: ${jobState.saved}/${jobState.total}. Pendientes: ${jobState.total - jobState.saved}.`
      : 'Finalizado';
    await closeWorkerTab();
    await saveState();
  }
}

const priceAlarm = 'review-prices';
async function schedulePrices() {
  const { rj_settings } = await chrome.storage.local.get('rj_settings');
  if (!rj_settings?.autoPrices) return chrome.alarms.clear(priceAlarm);
  if (!(await chrome.alarms.get(priceAlarm))) {
    await chrome.alarms.create(priceAlarm, { periodInMinutes: 360 });
  }
}
chrome.runtime.onStartup.addListener(schedulePrices);
chrome.runtime.onInstalled.addListener(schedulePrices);
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.rj_settings) schedulePrices();
});
chrome.alarms.onAlarm.addListener(async ({ name }) => {
  if (name !== priceAlarm || jobState.running) return;
  const { rj_settings } = await chrome.storage.local.get('rj_settings');
  if (rj_settings?.autoPrices) runConvertExistingProducts(true, true).catch(err => pushLog(err.message, 'error'));
});

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (!msg || !msg.type) return;

  if (msg.type === 'SNIFFED_ENDPOINT' && msg.payload) {
    jobState.sniffedEndpoint = msg.payload;
    chrome.storage.local.set({ rj_sniffed_endpoint: msg.payload }).catch(() => {});
    saveState();
    sendResponse({ ok: true });
    return;
  }

  if (msg.type === 'GET_STATE') {
    chrome.storage.local.get(['rj_job_state', 'rj_sniffed_endpoint']).then((stored) => {
      if (!jobState.running && stored.rj_job_state) {
        jobState = { ...jobState, ...stored.rj_job_state, running: false };
      }
      if (stored.rj_sniffed_endpoint && !jobState.sniffedEndpoint) {
        jobState.sniffedEndpoint = stored.rj_sniffed_endpoint;
      }
      sendResponse({ ok: true, state: jobState });
    });
    return true;
  }

  if (msg.type === 'CAPTURE_CURRENT_PRODUCT') {
    runSingleCapture(msg.tabId).then(sendResponse);
    return true;
  }

  if (msg.type === 'START_CURRENT_LISTING_BATCH') {
    if (jobState.running) {
      sendResponse({ ok: false, error: 'Ya hay un lote en ejecución.' });
      return;
    }
    runCurrentListingBatch(msg.tabId).catch((err) => {
      pushLog(err instanceof Error ? err.message : String(err), 'error');
    });
    sendResponse({ ok: true });
    return;
  }

  if (msg.type === 'START_CATEGORIES_BATCH') {
    if (jobState.running) {
      sendResponse({ ok: false, error: 'Ya hay un lote en ejecución.' });
      return;
    }
    runCategoriesBatch().catch((err) => {
      pushLog(err instanceof Error ? err.message : String(err), 'error');
    });
    sendResponse({ ok: true });
    return;
  }

  if (msg.type === 'START_KIDS_VIRAL_BATCH') {
    if (jobState.running) {
      sendResponse({ ok: false, error: 'Ya hay un lote en ejecución.' });
      return;
    }
    runViralKidsBatch().catch((err) => {
      pushLog(err instanceof Error ? err.message : String(err), 'error');
    });
    sendResponse({ ok: true });
    return;
  }

  if (msg.type === 'START_CONVERT_EXISTING' || msg.type === 'START_PRICES') {
    if (jobState.running) {
      sendResponse({ ok: false, error: 'Ya hay un lote en ejecución.' });
      return;
    }
    runConvertExistingProducts(msg.type === 'START_PRICES').catch((err) => {
      pushLog(err instanceof Error ? err.message : String(err), 'error');
    });
    sendResponse({ ok: true });
    return;
  }

  if (msg.type === 'PAUSE_JOB') {
    jobState.paused = true;
    pushLog('Lote en pausa.');
    saveState();
    sendResponse({ ok: true });
    return;
  }

  if (msg.type === 'RESUME_JOB') {
    jobState.paused = false;
    pushLog('Lote reanudado.');
    saveState();
    sendResponse({ ok: true });
    return;
  }

  if (msg.type === 'STOP_JOB') {
    jobState.stopRequested = true;
    jobState.paused = false;
    pushLog('Deteniendo lote...', 'warn');
    saveState();
    sendResponse({ ok: true });
    return;
  }
});
