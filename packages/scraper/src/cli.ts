import { resolve } from 'node:path';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import {
  isEligibleAffiliateReputation,
  sameProductTitle,
  parseListingPageHtml,
  parseProductPageHtml,
  type ScrapedDealItem,
} from './parser.js';
import {
  fetchLiveMlTrends,
  mergeLiveTrendsWithSeeds,
  scrapeKeywordToProducts,
  searchYouTubeProductVideo,
  type TrendScrapeTarget,
} from './trends.js';

const DEFAULT_URLS = [
  'https://www.mercadolibre.cl/ofertas',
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
];

function sleep(ms: number): Promise<void> {
  return new Promise((resolveFn) => setTimeout(resolveFn, ms));
}

function getArg(flag: string): string | undefined {
  const prefix = `--${flag}=`;
  const hit = process.argv.find((a) => a.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : undefined;
}

function hasFlag(flag: string): boolean {
  return process.argv.includes(`--${flag}`);
}

export async function resolveAuthHeaders(target: string, token: string): Promise<Record<string, string>> {
  const baseUrl = target.replace(/\/+$/, '');
  if (token) {
    const check = await fetch(`${baseUrl}/api/admin/scrape-targets`, {
      headers: { Authorization: `Bearer ${token}` },
    }).catch(() => null);
    if (check?.ok) {
      return { Authorization: `Bearer ${token}` };
    }
  }
  const adminPassword = getArg('admin-password') || process.env.ADMIN_PASSWORD || '';
  if (adminPassword) {
    const loginRes = await fetch(`${baseUrl}/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `password=${encodeURIComponent(adminPassword)}`,
      redirect: 'manual',
    });
    const setCookie = loginRes.headers.get('set-cookie') || '';
    const cookie = setCookie.split(';')[0];
    if (cookie && cookie.includes('rj_admin_session=')) {
      return { Cookie: cookie };
    }
  }
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function ingestBatch(
  target: string,
  authHeaders: Record<string, string>,
  source: string,
  items: ScrapedDealItem[],
  autoPublish = false
): Promise<{ queued: number; updated: number; rejected: number; mirroredImages?: number; runId?: string }> {
  const res = await fetch(`${target.replace(/\/+$/, '')}/api/admin/ingest`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders,
    },
    body: JSON.stringify({
      source,
      autoPublish,
      items,
    }),
  });
  const body = (await res.json()) as {
    ok?: boolean;
    error?: string;
    queued?: number;
    updated?: number;
    rejected?: number;
    mirroredImages?: number;
    runId?: string;
  };
  if (!res.ok || !body.ok) {
    throw new Error(`Ingesta falló (${res.status}): ${body.error || JSON.stringify(body)}`);
  }
  return {
    queued: body.queued ?? 0,
    updated: body.updated ?? 0,
    rejected: body.rejected ?? 0,
    mirroredImages: body.mirroredImages ?? 0,
    runId: body.runId,
  };
}

async function runTrendsMode(target: string, token: string, dryRun: boolean): Promise<void> {
  const customQuery = getArg('query');
  const limit = Number(getArg('limit') || '60');
  const perQuery = Math.min(3, Math.max(1, Number(getArg('per-query') || '1')));
  const autoPublish = hasFlag('publish');
  const includeDynamic = !hasFlag('seeds-only');

  console.log('\n[Trends Scraper] Conectando con tendencias.mercadolibre.cl en vivo...');
  let liveTrends: Awaited<ReturnType<typeof fetchLiveMlTrends>> = [];
  try {
    liveTrends = await fetchLiveMlTrends();
    console.log(`[Trends Scraper] ${liveTrends.length} tendencias reales capturadas desde Mercado Libre Chile.`);
    const topPreview = liveTrends
      .slice(0, 8)
      .map((t) => `${t.keyword}${t.bucket === 'growth' && t.score > 0 ? ` (+${Math.round(t.score)}%)` : ''}`)
      .join(' · ');
    console.log(`[Trends Scraper] Top hoy: ${topPreview}`);
  } catch (err) {
    console.warn(`[Trends Scraper] Aviso tendencias.mercadolibre.cl: ${err instanceof Error ? err.message : String(err)}`);
  }

  let targets: TrendScrapeTarget[];
  if (customQuery) {
    targets = customQuery
      .split(',')
      .map((q) => q.trim())
      .filter(Boolean)
      .map((keyword) => ({ keyword, trendBadge: 'Tendencia Chile', trendScore: 90 }));
  } else {
    targets = mergeLiveTrendsWithSeeds(liveTrends, limit, { includeDynamicTrends: includeDynamic });
  }

  console.log(
    `[Trends Scraper] Scrapeando ${targets.length} búsquedas (hasta ${perQuery} variante(s) c/u) con galería y videos demo...\n`
  );

  const scraped: ScrapedDealItem[] = [];
  for (let i = 0; i < targets.length; i++) {
    const t = targets[i];
    try {
      const items = await scrapeKeywordToProducts(t, perQuery);
      if (items.length > 0) {
        for (const item of items) {
          scraped.push(item);
          console.log(
            `  [${i + 1}/${targets.length}] OK ${item.title.slice(0, 56)} | $${item.priceClp.toLocaleString('es-CL')} (${item.discountPct}% OFF) | ${item.galleryImages?.length || 0} fotos | ${item.videoUrl ? `Video ${item.videoDuration || ''}` : 'sin video'}`
          );
        }
      } else {
        console.warn(`  [${i + 1}/${targets.length}] SKIP sin match para "${t.keyword}"`);
      }
    } catch (err) {
      console.warn(`  [${i + 1}/${targets.length}] ERROR "${t.keyword}": ${err instanceof Error ? err.message : String(err)}`);
    }
    await sleep(900);
  }

  console.log(
    `\n[Trends Scraper] Total listos: ${scraped.length} productos (${scraped.filter((i) => i.videoUrl).length} con video real).`
  );

  if (dryRun || !target || (!token && !process.env.ADMIN_PASSWORD)) {
    console.log(JSON.stringify(scraped.slice(0, 3), null, 2));
    if (!dryRun) {
      console.log('Pasa --site=https://tu-sitio --token=TU_INGEST_TOKEN para subir automáticamente a D1 + R2.');
    }
    return;
  }

  const authHeaders = await resolveAuthHeaders(target, token);

  if (liveTrends.length > 0) {
    try {
      const trRes = await fetch(`${target.replace(/\/+$/, '')}/api/admin/trends/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify({ trends: liveTrends }),
      });
      if (trRes.ok) {
        console.log(`[Trends Scraper] Radar de ${liveTrends.length} tendencias ML guardado en D1.`);
      }
    } catch {
      // non-fatal
    }
  }

  let totalQueued = 0;
  let totalUpdated = 0;
  let totalRejected = 0;
  let totalMirrored = 0;
  for (let i = 0; i < scraped.length; i += 4) {
    const batch = scraped.slice(i, i + 4);
    console.log(
      `[Trends Scraper] Subiendo lote ${Math.floor(i / 4) + 1}/${Math.ceil(scraped.length / 4)} (${batch.length} productos + espejado R2)...`
    );
    const res = await ingestBatch(target, authHeaders, 'trends_scraper', batch, autoPublish);
    totalQueued += res.queued;
    totalUpdated += res.updated;
    totalRejected += res.rejected;
    totalMirrored += res.mirroredImages ?? 0;
  }

  console.log(
    `\n[Trends Scraper] ¡Listo! Nuevos: ${totalQueued} · Actualizados: ${totalUpdated} · Fotos espejadas en R2: ${totalMirrored} · Rechazados: ${totalRejected}`
  );
  console.log(
    `[Siguiente paso] Corre "pnpm scrape:resolve --site=${target} --headful" para reemplazar URLs de búsqueda (listado.) por fichas reales /p/MLC..., y luego "pnpm affiliate:sync --site=${target}" para generar tus links referidos oficiales.`
  );
}

async function openPersistentMlBrowser(headful: boolean) {
  let playwright: typeof import('playwright-core');
  try {
    playwright = await import('playwright-core');
  } catch {
    throw new Error('playwright-core no está disponible.');
  }

  const profileDir = resolve(process.cwd(), getArg('profile') || 'ml-profile');
  const context = await playwright.chromium.launchPersistentContext(profileDir, {
    headless: !headful,
    channel: process.env.PW_CHANNEL || undefined,
    locale: 'es-CL',
    timezoneId: 'America/Santiago',
    viewport: { width: 1366, height: 900 },
    args: ['--disable-blink-features=AutomationControlled'],
    userAgent:
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  });

  return { context, profileDir };
}

async function fetchHtmlWithPlaywright(urls: string[]): Promise<{ url: string; html: string }[]> {
  const headful = hasFlag('headful') || process.env.HEADLESS === 'false';
  const { context, profileDir } = await openPersistentMlBrowser(headful);
  console.log(`[Scraper] Perfil persistente Chromium: ${profileDir} (headful: ${headful})`);

  const results: { url: string; html: string }[] = [];
  const page = context.pages()[0] || (await context.newPage());

  try {
    for (const url of urls) {
      console.log(`[Scraper] Visitando ${url}`);
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 35000 });
      await sleep(2200 + Math.floor(Math.random() * 1800));
      for (let s = 0; s < 3; s++) {
        await page.evaluate(() => window.scrollBy(0, 1100));
        await sleep(700);
      }
      const html = await page.content();
      results.push({ url, html });
      await sleep(2200 + Math.floor(Math.random() * 2500));
    }
  } finally {
    await context.close();
  }

  return results;
}

/**
 * Resolves generic `listado.mercadolibre.cl/...` search URLs currently in D1 into
 * real individual Mercado Libre Chile product URLs (`/p/MLC...` or `articulo.mercadolibre.cl/MLC-...`),
 * which are required by Mercado Libre's Affiliate Linkbuilder to pay commissions.
 */
async function runResolveListadosMode(target: string, token: string, dryRun: boolean): Promise<void> {
  if (!target) {
    throw new Error('Pasa --site=https://tu-sitio para leer los productos con URL listado.mercadolibre.cl');
  }
  const authHeaders = await resolveAuthHeaders(target, token);
  const baseUrl = target.replace(/\/+$/, '');
  const listRes = await fetch(`${baseUrl}/api/admin/affiliates/missing?filter=listado`, {
    headers: authHeaders,
  });
  if (!listRes.ok) {
    throw new Error(`No se pudo consultar /api/admin/affiliates/missing (${listRes.status})`);
  }
  const data = (await listRes.json()) as {
    ok: boolean;
    items: Array<{ id: string; title: string; publicMlUrl: string; priceClp: number }>;
  };

  const maxItems = Number(getArg('limit') || '50');
  const queue = (data.items || []).slice(0, maxItems);
  if (queue.length === 0) {
    console.log('[Resolve Listados] ¡No hay productos con URL listado.mercadolibre.cl pendientes!');
    return;
  }

  console.log(`[Resolve Listados] Encontrados ${queue.length} productos con URL de búsqueda (listado.).`);
  console.log('[Resolve Listados] Abriendo Chromium con tu sesión local de Mercado Libre Chile...');

  const headful = !hasFlag('headless');
  const { context } = await openPersistentMlBrowser(headful);
  const page = context.pages()[0] || (await context.newPage());
  const updates: Array<{ id: string; publicMlUrl: string; mlItemId: string; listingTitle: string }> = [];

  try {
    await page.goto('https://www.mercadolibre.cl/', { waitUntil: 'domcontentloaded', timeout: 35000 });
    if (headful && !hasFlag('no-pause')) {
      const rl = readline.createInterface({ input, output });
      await rl.question(
        '\nSi Mercado Libre te pide iniciar sesión, hazlo en la ventana abierta (quedará guardada en ./ml-profile).\nPresiona ENTER para comenzar a resolver las fichas individuales /p/MLC... > '
      );
      rl.close();
    }

    for (let i = 0; i < queue.length; i++) {
      const prod = queue[i];
      try {
        console.log(`  [${i + 1}/${queue.length}] Buscando ficha real para: ${prod.title.slice(0, 55)}`);
        await page.goto(prod.publicMlUrl, { waitUntil: 'domcontentloaded', timeout: 35000 });
        await sleep(1800 + Math.floor(Math.random() * 1400));
        const html = await page.content();
        const parsed = parseListingPageHtml(html, prod.publicMlUrl);
        if (parsed.blocked) {
          console.warn(`    BLOQUEADO: ${parsed.blockReason}. Inicia sesión en la ventana del navegador y reintenta.`);
          continue;
        }
        const eligible = parsed.items.filter(
          (item) =>
            sameProductTitle(prod.title, item.title) &&
            isEligibleAffiliateReputation(item.sellerReputation) &&
            !item.publicMlUrl.includes('listado.mercadolibre')
        );
        // Prefer Envío Full + high rating + closest price
        const ranked = eligible.sort((a, b) => {
          const scoreA = (a.isFull ? 30 : 0) + (a.rating || 4) * 5 + (a.discountPct > 0 ? 8 : 0);
          const scoreB = (b.isFull ? 30 : 0) + (b.rating || 4) * 5 + (b.discountPct > 0 ? 8 : 0);
          return scoreB - scoreA;
        });
        const best = ranked[0];
        if (!best) {
          console.warn(`    Sin ficha elegible en ${prod.publicMlUrl}`);
          continue;
        }
        console.log(`    OK -> ${best.mlItemId} | ${best.publicMlUrl.slice(0, 80)}`);
        updates.push({
          id: prod.id,
          publicMlUrl: best.publicMlUrl,
          mlItemId: best.mlItemId,
          listingTitle: best.title,
        });
      } catch (err) {
        console.warn(`    ERROR: ${err instanceof Error ? err.message : String(err)}`);
      }
      await sleep(1500 + Math.floor(Math.random() * 1500));
    }
  } finally {
    await context.close();
  }

  console.log(`\n[Resolve Listados] Resueltos ${updates.length}/${queue.length} productos a fichas individuales de ML.`);
  if (dryRun || updates.length === 0) {
    console.log(JSON.stringify(updates.slice(0, 5), null, 2));
    return;
  }

  for (let i = 0; i < updates.length; i += 25) {
    const batch = updates.slice(i, i + 25);
    const res = await fetch(`${baseUrl}/api/admin/affiliates/bulk-update`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      body: JSON.stringify({ publishIfPending: false, items: batch }),
    });
    const body = (await res.json()) as { ok?: boolean; updated?: number; errors?: string[] };
    console.log(`[Resolve Listados] Lote guardado: ${body.updated || 0} actualizados${body.errors?.length ? ` (${body.errors.length} avisos)` : ''}.`);
  }
}

async function main() {
  const mode = getArg('mode') || 'ofertas';
  const target = getArg('site') || getArg('target') || process.env.SCRAPER_TARGET_URL || '';
  const token = getArg('token') || getArg('secret') || process.env.INGEST_TOKEN || process.env.SCRAPER_INGEST_SECRET || '';
  const dryRun = hasFlag('dry-run');

  if (mode === 'trends') {
    await runTrendsMode(target, token, dryRun);
    return;
  }

  if (mode === 'resolve-listados') {
    await runResolveListadosMode(target, token, dryRun);
    return;
  }

  const explicitUrls = getArg('urls')
    ?.split(',')
    .map((u) => u.trim())
    .filter(Boolean);

  if (mode === 'refresh' && !(dryRun && explicitUrls?.length)) {
    if (!target) throw new Error('Indica --site para cargar los productos publicados.');
    const endpoint = target.replace(/\/+$/, '') + '/api/admin/prices';
    const headers = await resolveAuthHeaders(target, token);
    const response = await fetch(endpoint, { headers, signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error(`No se pudo leer el catálogo (HTTP ${response.status})`);
    const { items } = await response.json() as {
      items: { id: string; publicMlUrl: string; mlItemId: string; lastCheckedAt: string }[];
    };
    const queue = items.filter(p => !explicitUrls?.length || explicitUrls.includes(p.publicMlUrl))
      .slice(0, Number(getArg('limit') || items.length));
    const { context } = await openPersistentMlBrowser(hasFlag('headful'));
    let confirmed = 0;
    try {
      const page = context.pages()[0] || await context.newPage();
      for (const product of queue) {
        try {
          const url = new URL(product.publicMlUrl);
          if (url.protocol !== 'https:' || !['www.mercadolibre.cl', 'articulo.mercadolibre.cl'].includes(url.hostname)) {
            throw new Error('URL no admitida');
          }
          const res = await page.goto(url.href, { waitUntil: 'domcontentloaded', timeout: 35000 });
          await sleep(2200);
          const finalUrl = new URL(page.url());
          const parsed = parseProductPageHtml(await page.content(), finalUrl.href);
          if (parsed.blocked || finalUrl.pathname.includes('account-verification') || res?.status() === 429) {
            console.warn('Revisión interrumpida por Mercado Libre. Las fichas pendientes conservan su fecha.');
            break;
          }
          const item = parsed.items[0];
          if (!res?.ok() || !item || product.mlItemId !== item.mlItemId) throw new Error('Ficha no confirmada');
          if (!dryRun) {
            const saved = await fetch(endpoint, {
              method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' },
              body: JSON.stringify({ id: product.id, lastCheckedAt: product.lastCheckedAt,
                publicMlUrl: finalUrl.href, title: item.title, priceClp: item.priceClp, originalPriceClp: item.originalPriceClp }),
              signal: AbortSignal.timeout(15000),
            });
            if (!saved.ok) throw new Error(`Lectura rechazada (HTTP ${saved.status})`);
          }
          confirmed++;
          console.log(product.mlItemId, item.priceClp);
        } catch (err) {
          console.warn(product.mlItemId, err instanceof Error ? err.message : 'Error de lectura');
        }
      }
    } finally {
      await context.close();
    }
    console.log(`${confirmed}/${queue.length} precios ${dryRun ? 'leídos sin guardar' : 'actualizados'}`);
    if (confirmed !== queue.length) process.exitCode = 1;
    return;
  }
  const urls = explicitUrls && explicitUrls.length > 0 ? explicitUrls : DEFAULT_URLS;
  const maxTotal = Number(getArg('limit') || '120');
  const withVideos = hasFlag('with-videos');

  console.log(`[Scraper] Modo: ${mode} | URLs: ${urls.length} | Destino: ${dryRun ? 'dry-run' : target || '(sin destino)'}`);

  const pages = await fetchHtmlWithPlaywright(urls);
  const seenIds = new Set<string>();
  const collected: ScrapedDealItem[] = [];
  let blockedCount = 0;

  for (const { url, html } of pages) {
    const parsed = mode === 'refresh' ? parseProductPageHtml(html, url) : parseListingPageHtml(html, url);
    if (parsed.blocked) {
      blockedCount++;
      console.warn(`[Scraper] BLOQUEADO en ${url}: ${parsed.blockReason}`);
      continue;
    }
    for (const item of parsed.items) {
      if (seenIds.has(item.mlItemId)) continue;
      if (!isEligibleAffiliateReputation(item.sellerReputation)) continue;
      if (item.commissionTier === 0) continue;
      seenIds.add(item.mlItemId);
      collected.push(item);
      if (collected.length >= maxTotal) break;
    }
    if (collected.length >= maxTotal) break;
  }

  if (withVideos && collected.length > 0) {
    console.log(`[Scraper] Buscando videos YouTube verificados para ${collected.length} productos...`);
    for (const item of collected) {
      if (item.videoUrl) continue;
      const vid = await searchYouTubeProductVideo(item.title, item.title).catch(() => null);
      if (vid) {
        item.videoUrl = vid.videoUrl;
        item.videoThumbUrl = vid.videoThumbUrl;
        item.videoTitle = vid.videoTitle;
        item.videoDuration = vid.videoDuration;
        item.videoType = vid.videoType;
      }
      await sleep(600);
    }
  }

  console.log(`[Scraper] Detectados ${collected.length} candidatos elegibles con ficha individual ML (bloqueos: ${blockedCount}).`);

  if (dryRun || !target || (!token && !process.env.ADMIN_PASSWORD)) {
    console.log(JSON.stringify(collected.slice(0, 5), null, 2));
    return;
  }

  const authHeaders = await resolveAuthHeaders(target, token);
  let totalQueued = 0;
  let totalUpdated = 0;
  let totalRejected = 0;
  let totalMirrored = 0;

  for (let i = 0; i < collected.length; i += 8) {
    const batch = collected.slice(i, i + 8);
    console.log(
      `[Scraper] Subiendo lote ${Math.floor(i / 8) + 1}/${Math.ceil(collected.length / 8)} (${batch.length} productos)...`
    );
    const res = await ingestBatch(target, authHeaders, 'scraper_cli', batch, hasFlag('publish'));
    totalQueued += res.queued;
    totalUpdated += res.updated;
    totalRejected += res.rejected;
    totalMirrored += res.mirroredImages ?? 0;
  }

  console.log(
    `[Scraper] Ingesta completada -> nuevos: ${totalQueued}, actualizados: ${totalUpdated}, fotos R2: ${totalMirrored}, rechazados: ${totalRejected}`
  );
}

main().catch((err) => {
  console.error('[Scraper] Error fatal:', err);
  process.exit(1);
});
