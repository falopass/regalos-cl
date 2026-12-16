import { parseListingPageHtml, parseProductPageHtml, type ScrapedDealItem } from '../../packages/scraper/src/parser';
import { fetchLiveMlTrends } from '../../packages/scraper/src/trends';
import { getDb, getSiteConfig, upsertMarketTrends } from '../db/queries';
import { scrapeRuns } from '../db/schema';
import { processScrapedIngest } from './ingest';
import { randomId } from './slug';
import type { Env } from '../types';

export interface CronMaintenanceResult {
  dealsExpired: number;
  trendsUpdated: number;
  proxyConfigured: boolean;
  scrapedCount: number;
  blockedTargets: number;
  notes: string;
}

export async function expireStaleDeals(env: Env): Promise<number> {
  const nowIso = new Date().toISOString();
  const res = await env.DB.prepare(
    `UPDATE products
     SET is_deal = 0, deal_expires_at = NULL, updated_at = ?
     WHERE is_deal = 1 AND (COALESCE(datetime(deal_expires_at), '') <= datetime(?)
       OR COALESCE(datetime(last_checked_at), '') <= datetime('now', '-1 day'))`
  )
    .bind(nowIso, nowIso)
    .run();

  return Number(res.meta?.changes || 0);
}

export async function refreshLiveMarketTrends(env: Env): Promise<number> {
  try {
    const live = await fetchLiveMlTrends();
    if (live.length > 0) {
      await upsertMarketTrends(env, live);
      return live.length;
    }
  } catch {
    // Non-fatal in offline/unit-test environments
  }
  return 0;
}

export async function runScheduledMaintenance(env: Env, triggerLabel = 'cron'): Promise<CronMaintenanceResult> {
  const dealsExpired = await expireStaleDeals(env);
  const trendsUpdated = triggerLabel === 'test_offline' ? 0 : await refreshLiveMarketTrends(env);
  const proxyTemplate = (env.SCRAPER_PROXY_URL || '').trim();

  if (!proxyTemplate || !proxyTemplate.includes('{URL}')) {
    const db = getDb(env);
    await db.insert(scrapeRuns).values({
      id: randomId('run'),
      source: 'cron_maintenance',
      status: 'ok',
      itemsReceived: trendsUpdated,
      itemsUpdated: 0,
      itemsQueued: 0,
      itemsRejected: 0,
      dealsExpired,
      notes: `Mantenimiento (${triggerLabel}): ${dealsExpired} ofertas expiradas, ${trendsUpdated} tendencias ML Chile sincronizadas.`,
      createdAt: new Date().toISOString(),
    });
    await env.CACHE.delete('home:snapshot').catch(() => {});
    return {
      dealsExpired,
      trendsUpdated,
      proxyConfigured: false,
      scrapedCount: 0,
      blockedTargets: 0,
      notes: `Mantenimiento OK: ${dealsExpired} ofertas expiradas, ${trendsUpdated} tendencias ML Chile actualizadas.`,
    };
  }

  const config = await getSiteConfig(env);
  const targets = config.scraperTargets.slice(0, 6);
  const collected = new Map<string, ScrapedDealItem>();
  let blockedTargets = 0;

  for (const targetUrl of targets) {
    try {
      const proxiedUrl = proxyTemplate.replace('{URL}', encodeURIComponent(targetUrl));
      const response = await fetch(proxiedUrl, {
        headers: {
          'Accept-Language': 'es-CL,es;q=0.9',
        },
      });
      if (!response.ok) {
        blockedTargets++;
        continue;
      }
      const html = await response.text();
      const isProduct = /\/p\/MLC|articulo\.mercadolibre\.cl/i.test(targetUrl);
      const parsed = isProduct ? parseProductPageHtml(html, targetUrl) : parseListingPageHtml(html, targetUrl);
      if (parsed.blocked) {
        blockedTargets++;
        continue;
      }
      for (const item of parsed.items) {
        if (!collected.has(item.mlItemId)) {
          collected.set(item.mlItemId, item);
        }
      }
    } catch {
      blockedTargets++;
    }
  }

  const items = Array.from(collected.values()).slice(0, 40);
  if (items.length > 0) {
    const ingest = await processScrapedIngest(env, {
      source: 'cron_proxy',
      autoPublish: false,
      mirrorMedia: true,
      items,
      notes: `Cron proxy (${triggerLabel}): ${targets.length} URLs, ${blockedTargets} bloqueadas, ${dealsExpired} expiradas, ${trendsUpdated} tendencias`,
    });
    await env.DB.prepare('UPDATE scrape_runs SET deals_expired = ? WHERE id = ?')
      .bind(dealsExpired, ingest.runId)
      .run();
  } else {
    const db = getDb(env);
    await db.insert(scrapeRuns).values({
      id: randomId('run'),
      source: 'cron_proxy',
      status: blockedTargets > 0 ? 'blocked' : 'partial',
      itemsReceived: trendsUpdated,
      itemsUpdated: 0,
      itemsQueued: 0,
      itemsRejected: 0,
      dealsExpired,
      notes: `Cron proxy (${triggerLabel}): sin ítems extraídos (${blockedTargets}/${targets.length} bloqueadas), ${trendsUpdated} tendencias.`,
      createdAt: new Date().toISOString(),
    });
  }

  await env.CACHE.delete('home:snapshot').catch(() => {});

  return {
    dealsExpired,
    trendsUpdated,
    proxyConfigured: true,
    scrapedCount: items.length,
    blockedTargets,
    notes: `Cron proxy completado: ${items.length} ítems extraídos, ${dealsExpired} expiradas, ${trendsUpdated} tendencias.`,
  };
}
