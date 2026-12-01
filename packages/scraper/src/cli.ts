import {
  isEligibleAffiliateReputation,
  parseListingPageHtml,
  parseProductPageHtml,
  type ScrapedDealItem,
} from './parser.js';
import {
  fetchLiveMlTrends,
  mergeLiveTrendsWithSeeds,
  scrapeKeywordToProduct,
  type TrendScrapeTarget,
} from './trends.js';

const DEFAULT_URLS = [
  'https://www.mercadolibre.cl/ofertas',
  'https://www.mercadolibre.cl/mas-vendidos/MLC1132',
  'https://www.mercadolibre.cl/mas-vendidos/MLC1574',
  'https://www.mercadolibre.cl/mas-vendidos/MLC1000',
  'https://www.mercadolibre.cl/mas-vendidos/MLC1246',
];

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getArg(flag: string): string | undefined {
  const prefix = `--${flag}=`;
  const hit = process.argv.find((a) => a.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : undefined;
}

function hasFlag(flag: string): boolean {
  return process.argv.includes(`--${flag}`);
}

async function resolveAuthHeaders(target: string, token: string): Promise<Record<string, string>> {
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
    runId?: string;
  };
  if (!res.ok || !body.ok) {
    throw new Error(`Ingesta falló (${res.status}): ${body.error || JSON.stringify(body)}`);
  }
  return {
    queued: body.queued ?? 0,
    updated: body.updated ?? 0,
    rejected: body.rejected ?? 0,
    mirroredImages: (body as any).mirroredImages ?? 0,
    runId: body.runId,
  };
}

async function runTrendsMode(target: string, token: string, dryRun: boolean): Promise<void> {
  const customQuery = getArg('query');
  const limit = Number(getArg('limit') || '28');
  const autoPublish = hasFlag('publish');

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
    targets = mergeLiveTrendsWithSeeds(liveTrends, limit);
  }

  console.log(`[Trends Scraper] Scrapeando ${targets.length} productos con galería de fotos y videos demo...\n`);

  const scraped: ScrapedDealItem[] = [];
  for (let i = 0; i < targets.length; i++) {
    const t = targets[i];
    try {
      const item = await scrapeKeywordToProduct(t);
      if (item) {
        scraped.push(item);
        console.log(
          `  [${i + 1}/${targets.length}] OK ${item.title.slice(0, 56)} | $${item.priceClp.toLocaleString('es-CL')} (${item.discountPct}% OFF) | ${item.galleryImages?.length || 0} fotos | ${item.videoUrl ? `Video ${item.videoDuration || ''}` : 'sin video'}`
        );
      } else {
        console.warn(`  [${i + 1}/${targets.length}] SKIP sin match para "${t.keyword}"`);
      }
    } catch (err) {
      console.warn(`  [${i + 1}/${targets.length}] ERROR "${t.keyword}": ${err instanceof Error ? err.message : String(err)}`);
    }
    await sleep(1100);
  }

  console.log(`\n[Trends Scraper] Total listos: ${scraped.length} productos (${scraped.filter((i) => i.videoUrl).length} con video real).`);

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
    console.log(`[Trends Scraper] Subiendo lote ${Math.floor(i / 4) + 1}/${Math.ceil(scraped.length / 4)} (${batch.length} productos + espejado R2)...`);
    const res = await ingestBatch(target, authHeaders, 'trends_scraper', batch, autoPublish);
    totalQueued += res.queued;
    totalUpdated += res.updated;
    totalRejected += res.rejected;
    totalMirrored += res.mirroredImages ?? 0;
  }

  console.log(
    `\n[Trends Scraper] ¡Listo! Nuevos: ${totalQueued} · Actualizados: ${totalUpdated} · Fotos espejadas en R2: ${totalMirrored} · Rechazados: ${totalRejected}`
  );
}

async function fetchHtmlWithPlaywright(urls: string[]): Promise<{ url: string; html: string }[]> {
  let playwright: typeof import('playwright-core');
  try {
    playwright = await import('playwright-core');
  } catch {
    throw new Error('playwright-core no está disponible.');
  }

  const browser = await playwright.chromium.launch({
    headless: !hasFlag('headful') && process.env.HEADLESS !== 'false',
    args: ['--disable-blink-features=AutomationControlled'],
  });

  const context = await browser.newContext({
    locale: 'es-CL',
    timezoneId: 'America/Santiago',
    viewport: { width: 1366, height: 900 },
    userAgent:
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  });

  const results: { url: string; html: string }[] = [];
  const page = await context.newPage();

  try {
    for (const url of urls) {
      console.log(`[Scraper] Visitando ${url}`);
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 35000 });
      await sleep(2500 + Math.floor(Math.random() * 2500));
      await page.evaluate(() => window.scrollBy(0, 900));
      await sleep(1200);
      const html = await page.content();
      results.push({ url, html });
      await sleep(3000 + Math.floor(Math.random() * 4000));
    }
  } finally {
    await browser.close();
  }

  return results;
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

  const explicitUrls = getArg('urls')
    ?.split(',')
    .map((u) => u.trim())
    .filter(Boolean);

  const urls = explicitUrls && explicitUrls.length > 0 ? explicitUrls : DEFAULT_URLS;

  console.log(`[Scraper] Modo: ${mode} | URLs: ${urls.length} | Destino: ${dryRun ? 'dry-run' : target || '(sin destino)'}`);

  const pages = await fetchHtmlWithPlaywright(urls);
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
      if (!isEligibleAffiliateReputation(item.sellerReputation)) continue;
      if (item.commissionTier === 0) continue;
      collected.push(item);
    }
  }

  console.log(`[Scraper] Detectados ${collected.length} candidatos elegibles (bloqueos: ${blockedCount}).`);

  if (dryRun || !target || !token) {
    console.log(JSON.stringify(collected.slice(0, 5), null, 2));
    return;
  }

  const authHeaders = await resolveAuthHeaders(target, token);
  const res = await ingestBatch(target, authHeaders, 'scraper_cli', collected, hasFlag('publish'));
  console.log(
    `[Scraper] Ingesta completada -> nuevos en bandeja: ${res.queued}, actualizados: ${res.updated}, rechazados: ${res.rejected}, runId: ${res.runId}`
  );
}

main().catch((err) => {
  console.error('[Scraper] Error fatal:', err);
  process.exit(1);
});
