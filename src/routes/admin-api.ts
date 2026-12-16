import { Hono } from 'hono';
import { z } from 'zod';
import { and, desc, eq } from 'drizzle-orm';
import {
  getAnalyticsSummary,
  getDb,
  getMarketTrends,
  listingTitleFor,
  getSiteConfig,
  syncProductTaxonomy,
  updateSiteSettings,
  upsertMarketTrends,
} from '../db/queries';
import { mlLiveLists, products, siteSettings, videoCollectionItems, videoCollections, type ProductRow } from '../db/schema';
import { isAdminAuthenticated, isIngestAuthorized } from '../lib/auth';
import {
  classifyAffiliateUrl,
  inspectMlAffiliateRedirect,
  isEligibleProductUrlForLinkbuilder,
  isValidMlHost,
  isVerifiedAffiliateUrl,
} from '../lib/affiliate';
import { IngestPayloadSchema, processScrapedIngest } from '../lib/ingest';
import { runScheduledMaintenance } from '../lib/scraper-cron';
import { randomId, slugify } from '../lib/slug';
import {
  buildProductCodeUrl,
  buildWhatsAppShareUrl,
  extractProductGallery,
  generateViralKit,
  getProductShortCode,
  inferBestViralMode,
  isValidViralMode,
  type ViralMode,
} from '../lib/viral-kit';
import { estimateCommissionTier, extractMlItemId, extractYouTubeId, isHouseholdStaple, sameProductTitle } from '../../packages/scraper/src/parser';
import { fetchLiveMlTrends, mergeLiveTrendsWithSeeds, scrapeKeywordToProducts } from '../../packages/scraper/src/trends';
import type { Env } from '../types';

export const adminApiRoutes = new Hono<{ Bindings: Env }>();

// CORS para permitir envío directo desde Bookmarklet en mercadolibre.cl (ingesta y links referidos)
const bookmarkletCors = async (c: any, next: () => Promise<void>) => {
  const origin = c.req.header('Origin') || '';
  if (
    origin.includes('mercadolibre.cl') ||
    origin.includes('mercadolibre.com') ||
    origin.startsWith('http://localhost') ||
    origin.startsWith('http://127.0.0.1')
  ) {
    c.header('Access-Control-Allow-Origin', origin);
    c.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    c.header('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-ingest-secret');
  }
  if (c.req.method === 'OPTIONS') {
    return c.body(null, 204);
  }
  await next();
};
adminApiRoutes.use('/ingest', bookmarkletCors);
adminApiRoutes.use('/affiliates/missing', bookmarkletCors);
adminApiRoutes.use('/affiliates/bulk-update', bookmarkletCors);

// Endpoint de ingesta de scraping (CLI Playwright, Bookmarklet, Cron o pegado JSON en Admin)
adminApiRoutes.post('/ingest', async (c) => {
  if (!(await isIngestAuthorized(c))) {
    return c.json({ ok: false, error: 'No autorizado' }, 401);
  }
  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ ok: false, error: 'JSON inválido' }, 400);
  }

  const parsed = IngestPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ ok: false, error: 'Payload inválido', details: parsed.error.flatten() }, 400);
  }

  const summary = await processScrapedIngest(c.env, parsed.data);
  return c.json({ ok: true, ...summary });
});

// Lista de URLs objetivo para refresco de precios con pnpm scrape:ml --mode=refresh
adminApiRoutes.get('/scrape-targets', async (c) => {
  if (!(await isIngestAuthorized(c))) {
    return c.json({ ok: false, error: 'No autorizado' }, 401);
  }
  const [config, activeRows] = await Promise.all([
    getSiteConfig(c.env),
    getDb(c.env)
      .select({ publicMlUrl: products.publicMlUrl })
      .from(products)
      .where(eq(products.status, 'published'))
      .orderBy(products.lastCheckedAt),
  ]);

  const targets = [
    ...config.scraperTargets,
    ...activeRows.map((r) => r.publicMlUrl).filter((u) => u.includes('mercadolibre.cl')),
  ];
  return c.json({ ok: true, targets: [...new Set(targets)] });
});

// Sincronización de tendencias reales de Mercado Libre Chile (tendencias.mercadolibre.cl)
adminApiRoutes.post('/trends/refresh', async (c) => {
  if (!(await isIngestAuthorized(c))) {
    return c.json({ ok: false, error: 'No autorizado' }, 401);
  }
  const body = (await c.req.json().catch(() => ({}))) as { trends?: unknown };
  let trends = Array.isArray(body?.trends) ? body.trends : [];
  if (trends.length === 0) {
    trends = await fetchLiveMlTrends();
  }
  const saved = await upsertMarketTrends(c.env, trends as any[]);
  await c.env.CACHE.delete('home:snapshot').catch(() => {});
  return c.json({ ok: true, count: saved, trends: trends.slice(0, 20) });
});

// Scraping en vivo de tendencias / palabras clave (fotos reales + galería + video + R2)
adminApiRoutes.post('/trends/scrape', async (c) => {
  if (!(await isIngestAuthorized(c))) {
    return c.json({ ok: false, error: 'No autorizado' }, 401);
  }
  const body = (await c.req.json().catch(() => ({}))) as {
    keywords?: string[];
    count?: number;
    perQuery?: number;
    skipExisting?: boolean;
    includeDynamicTrends?: boolean;
    autoPublish?: boolean;
  };
  const autoPublish = Boolean(body?.autoPublish);
  const perQuery = Math.min(3, Math.max(1, Number(body?.perQuery || 1)));
  const requestedKeywords = Array.isArray(body?.keywords)
    ? body.keywords.map((k) => String(k).trim()).filter(Boolean).slice(0, 8)
    : [];

  let targets;
  if (requestedKeywords.length > 0) {
    targets = requestedKeywords.map((keyword) => ({
      keyword,
      trendBadge: 'Tendencia Chile',
      trendScore: 92,
    }));
  } else {
    let live = await getMarketTrends(c.env, 60);
    if (live.length === 0) {
      const fresh = await fetchLiveMlTrends().catch(() => []);
      if (fresh.length > 0) {
        await upsertMarketTrends(c.env, fresh);
        live = await getMarketTrends(c.env, 60);
      }
    }
    const mapped = live.map((t) => ({
      keyword: t.keyword,
      slug: t.slug,
      bucket: (t.bucket === 'revenue' || t.bucket === 'popular' ? t.bucket : 'growth') as 'growth' | 'revenue' | 'popular',
      rank: t.rankPos,
      score: t.score,
      categoryId: t.categoryId || undefined,
      mlSearchUrl: t.mlSearchUrl,
      images: JSON.parse(t.sampleImagesJson || '[]'),
    }));

    let existingMlItemIds: Set<string> | undefined;
    if (body?.skipExisting !== false) {
      const existingRows = await c.env.DB.prepare(`SELECT ml_item_id FROM products WHERE ml_item_id IS NOT NULL
        UNION ALL SELECT substr(s.key, 7) FROM site_settings s JOIN products p ON p.id = s.value
        WHERE s.key LIKE 'trend:%'`).all<{
        ml_item_id: string;
      }>();
      existingMlItemIds = new Set((existingRows.results || []).map((r) => String(r.ml_item_id).toUpperCase()));
    }

    const count = Math.min(10, Math.max(1, Number(body?.count || 4)));
    targets = mergeLiveTrendsWithSeeds(mapped, count, {
      existingMlItemIds,
      includeDynamicTrends: body?.includeDynamicTrends !== false,
    });
  }

  if (targets.length === 0) {
    return c.json({ ok: false, error: 'Ya scrapeaste todas las semillas/tendencias actuales. Prueba con búsqueda libre o con Playwright en ML.' }, 422);
  }

  const scraped = [];
  for (const target of targets) {
    const items = await scrapeKeywordToProducts(target, perQuery).catch(() => []);
    for (const item of items) scraped.push(item);
  }

  if (scraped.length === 0) {
    return c.json({ ok: false, error: 'No se pudieron extraer productos en este intento.' }, 422);
  }

  const summary = await processScrapedIngest(c.env, {
    source: 'trends_scraper',
    autoPublish,
    mirrorMedia: true,
    items: scraped,
    notes: `Tendencias en vivo (${targets.map((t) => t.keyword).join(', ').slice(0, 180)})`,
  });

  return c.json({
    ok: true,
    ...summary,
    scrapedTitles: scraped.map((s) => ({
      title: s.title,
      priceClp: s.priceClp,
      photos: s.galleryImages?.length || 0,
      hasVideo: Boolean(s.videoUrl),
    })),
  });
});

// Auditoría y lista de productos pendientes de link referido (accesible desde Admin UI y CLI affiliate:sync)
adminApiRoutes.get('/affiliates/missing', async (c) => {
  if (!(await isIngestAuthorized(c))) {
    return c.json({ ok: false, error: 'No autorizado' }, 401);
  }
  const filter = c.req.query('filter') || 'missing'; // missing | listado | ready | all
  const db = getDb(c.env);
  const allRows = await db.select().from(products).orderBy(desc(products.trendScore), desc(products.updatedAt)).limit(500);

  let verifiedOfficial = 0;
  let verifiedTagged = 0;
  let missingAffiliate = 0;
  let listadoUrls = 0;
  let readyForLinkbuilder = 0;

  const enriched = allRows.map((p) => {
    const affiliateKind = classifyAffiliateUrl(p.affiliateUrl);
    const hasOfficial = affiliateKind === 'short_official' || affiliateKind === 'social_list';
    const hasTagged = affiliateKind === 'tagged_params';
    const linkbuilderEligible = isEligibleProductUrlForLinkbuilder(p.publicMlUrl);
    const isListado = !linkbuilderEligible && p.publicMlUrl.includes('listado.mercadolibre');

    if (hasOfficial) verifiedOfficial++;
    else if (hasTagged) verifiedTagged++;
    else missingAffiliate++;

    if (isListado) listadoUrls++;
    if (!hasOfficial && linkbuilderEligible) readyForLinkbuilder++;

    return {
      id: p.id,
      mlItemId: p.mlItemId,
      slug: p.slug,
      title: p.title,
      priceClp: p.priceClp,
      discountPct: p.discountPct,
      status: p.status,
      imageUrl: p.imageUrl,
      trendBadge: p.trendBadge,
      publicMlUrl: p.publicMlUrl,
      affiliateUrl: p.affiliateUrl,
      affiliateKind,
      hasVerifiedAffiliate: hasOfficial || hasTagged,
      linkbuilderEligible,
      isListado,
    };
  });

  const items = enriched.filter((item) => {
    if (filter === 'all') return true;
    if (filter === 'listado') return item.isListado;
    if (filter === 'ready') return !item.hasVerifiedAffiliate && item.linkbuilderEligible;
    return item.affiliateKind !== 'short_official' && item.affiliateKind !== 'social_list';
  });

  return c.json({
    ok: true,
    stats: {
      total: allRows.length,
      verifiedOfficial,
      verifiedTagged,
      missingAffiliate,
      listadoUrls,
      readyForLinkbuilder,
    },
    items,
  });
});

// Only the public listing is needed. Never follow or replace the affiliate link here.
adminApiRoutes.get('/prices', async (c) => {
  if (!(await isIngestAuthorized(c))) return c.json({ ok: false, error: 'No autorizado' }, 401);
  const { results } = await c.env.DB.prepare(
    `SELECT id, ml_item_id AS mlItemId, title, public_ml_url AS publicMlUrl,
            price_clp AS priceClp, last_checked_at AS lastCheckedAt
     FROM products WHERE status = 'published' ORDER BY last_checked_at, id`
  ).all();
  return c.json({ ok: true, items: results }, 200, { 'Cache-Control': 'no-store' });
});

const PriceReading = z.object({
  id: z.string().min(1).max(100),
  lastCheckedAt: z.string().max(50),
  publicMlUrl: z.string().url(),
  title: z.string().trim().min(3).max(250),
  priceClp: z.number().int().positive().max(999999999),
  originalPriceClp: z.number().int().positive().max(999999999).optional(),
});

adminApiRoutes.post('/prices', async (c) => {
  if (!(await isIngestAuthorized(c))) return c.json({ ok: false, error: 'No autorizado' }, 401);
  const parsed = PriceReading.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ ok: false, error: 'Lectura de precio inválida' }, 400);
  const item = parsed.data;
  const url = new URL(item.publicMlUrl);
  const mlId = extractMlItemId(url.pathname);
  if (!mlId || !isEligibleProductUrlForLinkbuilder(item.publicMlUrl) || isHouseholdStaple(item.title)) {
    return c.json({ ok: false, error: 'Ficha no apta para el catálogo' }, 400);
  }
  const [product] = await getDb(c.env).select().from(products).where(eq(products.id, item.id)).limit(1);
  const checkedTitle = product && await listingTitleFor(c.env, product);
  if (!product || !checkedTitle || mlId !== product.mlItemId || !sameProductTitle(item.title, checkedTitle)) {
    return c.json({ ok: false, error: 'Cambió la publicación o variante. Revisión manual.' }, 409);
  }
  const original = item.originalPriceClp && item.originalPriceClp > item.priceClp ? item.originalPriceClp : null;
  const discount = original ? Math.round(100 * (original - item.priceClp) / original) : 0;
  const now = new Date();
  const expires = discount >= 15 ? new Date(now.getTime() + 86400000).toISOString() : null;
  const result = await c.env.DB.prepare(
    `UPDATE products SET price_clp = ?, original_price_clp = ?, discount_pct = ?, is_deal = ?,
      deal_expires_at = ?, last_checked_at = ?, updated_at = ?
     WHERE id = ? AND status = 'published' AND ml_item_id = ? AND last_checked_at = ?
       AND COALESCE(NULLIF((SELECT value FROM site_settings WHERE key = 'ml-title:' || products.id), ''), products.title) = ?`
  ).bind(item.priceClp, original, discount, expires ? 1 : 0, expires, now.toISOString(), now.toISOString(),
    item.id, mlId, item.lastCheckedAt, checkedTitle).run();
  if (!result.meta.changes) return c.json({ ok: false, error: 'Ficha actualizada durante la revisión' }, 409);
  return c.json({ ok: true });
});

const BulkAffiliateUpdateSchema = z.object({
  publishIfPending: z.boolean().optional().default(true),
  items: z
    .array(
      z.object({
        id: z.string().min(1),
        affiliateUrl: z.string().url().optional().or(z.literal('')),
        publicMlUrl: z.string().url().optional().or(z.literal('')),
        mlItemId: z.string().min(5).max(40).optional(),
        listingTitle: z.string().trim().min(3).max(220).optional(),
        confirmedTitle: z.string().trim().min(3).max(220).optional(),
        shortPitch: z.string().max(450).optional(),
        priceClp: z.number().int().positive().optional(),
        originalPriceClp: z.number().int().positive().optional(),
        discountPct: z.number().int().min(0).max(98).optional(),
        commissionTier: z.number().int().min(0).max(24).optional(),
      })
    )
    .min(1)
    .max(100),
});

async function saveListingChange(db: ReturnType<typeof getDb>, existing: ProductRow, patch: Partial<ProductRow>, confirmedTitle?: string) {
  const url = patch.publicMlUrl;
  const nextId = url && isEligibleProductUrlForLinkbuilder(url) ? extractMlItemId(new URL(url).pathname) : null;
  if (url && url !== existing.publicMlUrl && !nextId) return 'Se necesita una ficha individual de Mercado Libre';
  if (confirmedTitle && (!nextId || confirmedTitle.length < 3 || confirmedTitle.length > 220 || isHouseholdStaple(confirmedTitle))) {
    return 'Confirma el título exacto y la ficha individual de Mercado Libre';
  }
  let invalidatePrice = false;
  if (confirmedTitle) {
    const [saved] = await db.select({ value: siteSettings.value }).from(siteSettings)
      .where(eq(siteSettings.key, 'ml-title:' + existing.id)).limit(1);
    invalidatePrice = !sameProductTitle(confirmedTitle, saved?.value || existing.title);
  }
  if (nextId && (nextId !== existing.mlItemId || !isEligibleProductUrlForLinkbuilder(existing.publicMlUrl))) {
    const [owner] = await db.select({ id: products.id }).from(products).where(eq(products.mlItemId, nextId)).limit(1);
    if (owner && owner.id !== existing.id) return 'La ficha ya pertenece a otro producto';
    const affiliate = patch.affiliateUrl || existing.affiliateUrl;
    const directId = affiliate && isEligibleProductUrlForLinkbuilder(affiliate)
      ? extractMlItemId(new URL(affiliate).pathname) : null;
    if (isVerifiedAffiliateUrl(affiliate)) {
      if (directId ? directId !== nextId : affiliate === existing.affiliateUrl) {
        return 'Indica el referido de la nueva ficha';
      }
    } else {
      if (isVerifiedAffiliateUrl(existing.affiliateUrl)) return 'Indica el referido de la nueva ficha';
      patch.affiliateUrl = null;
    }
    if (nextId !== existing.mlItemId) patch.mlItemId = nextId;
    invalidatePrice ||= !patch.lastCheckedAt || patch.lastCheckedAt === existing.lastCheckedAt;
  }
  if (invalidatePrice) {
    patch.lastCheckedAt = '';
    patch.isDeal = 0;
    patch.dealExpiresAt = null;
    patch.originalPriceClp = null;
    patch.discountPct = 0;
  }
  const updatedAt = new Date().toISOString();
  const aliases = [];
  if (patch.mlItemId && getProductShortCode(existing) !== getProductShortCode({ ...existing, ...patch })) {
    aliases.push(db.insert(siteSettings).values({
      key: 'code:' + getProductShortCode(existing), value: existing.id, updatedAt,
    }).onConflictDoNothing());
  }
  if (patch.mlItemId && existing.mlItemId?.startsWith('TREND')) {
    aliases.push(db.insert(siteSettings).values({
      key: 'trend:' + existing.mlItemId, value: existing.id, updatedAt,
    }).onConflictDoUpdate({ target: siteSettings.key, set: { value: existing.id, updatedAt } }));
  }
  if (confirmedTitle || patch.mlItemId) {
    const value = confirmedTitle || '';
    aliases.push(db.insert(siteSettings).values({ key: 'ml-title:' + existing.id, value, updatedAt })
      .onConflictDoUpdate({ target: siteSettings.key, set: { value, updatedAt } }));
  }
  const update = db.update(products).set(patch);
  if (aliases.length) {
    await db.batch([update.where(eq(products.id, existing.id)), ...aliases]);
  } else {
    const rows = await update.where(and(eq(products.id, existing.id), eq(products.updatedAt, existing.updatedAt)))
      .returning({ id: products.id });
    if (!rows.length) return 'La ficha cambió durante el guardado. Vuelve a cargarla';
  }
  return null;
}

// Actualización masiva de links referidos (funciona para productos YA publicados y pendientes, desde UI o CLI)
adminApiRoutes.post('/affiliates/bulk-update', async (c) => {
  if (!(await isIngestAuthorized(c))) {
    return c.json({ ok: false, error: 'No autorizado' }, 401);
  }
  const body = await c.req.json().catch(() => null);
  const parsed = BulkAffiliateUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ ok: false, error: 'Payload inválido', details: parsed.error.flatten() }, 400);
  }

  const db = getDb(c.env);
  const nowIso = new Date().toISOString();
  let updated = 0;
  let published = 0;
  const errors: string[] = [];

  const admin = await isAdminAuthenticated(c);
  for (const entry of parsed.data.items) {
    const cleanAff = entry.affiliateUrl?.trim() || '';
    const cleanPub = entry.publicMlUrl?.trim() || '';

    if (!cleanAff && !cleanPub) continue;

    if (cleanAff && !isVerifiedAffiliateUrl(cleanAff)) {
      errors.push(
        `Link rechazado para ${entry.id}: "${cleanAff.slice(0, 60)}" no parece un link referido de ML (debe ser mercadolibre.cl/sec/..., meli.la/..., /social/... o incluir matt_word y matt_tool).`
      );
      continue;
    }

    if (cleanPub && !isValidMlHost(cleanPub)) {
      errors.push(`URL pública inválida para ${entry.id}: debe pertenecer a Mercado Libre Chile.`);
      continue;
    }

    const existingRows = await db.select().from(products).where(eq(products.id, entry.id)).limit(1);
    const existing = existingRows[0];
    if (!existing) {
      errors.push(`Producto no encontrado: ${entry.id}`);
      continue;
    }

    const patch: Partial<ProductRow> = { updatedAt: nowIso };
    const matchingTitle = !!entry.listingTitle && sameProductTitle(await listingTitleFor(c.env, existing), entry.listingTitle);
    if (cleanPub) {
      patch.publicMlUrl = cleanPub;
      const extractedId = extractMlItemId(new URL(cleanPub).pathname);
      const resolving = existing.mlItemId?.startsWith('TREND') || !isEligibleProductUrlForLinkbuilder(existing.publicMlUrl);
      const manual = admin && !entry.mlItemId && !entry.listingTitle && !entry.priceClp;
      if (!extractedId || (entry.mlItemId && extractedId !== entry.mlItemId.toUpperCase()) ||
          (!manual && (resolving ? !matchingTitle : extractedId !== existing.mlItemId)) ||
          (entry.listingTitle && isHouseholdStaple(entry.listingTitle))) {
        errors.push(`Ficha o variante incompatible para ${entry.id}`);
        continue;
      }
    }
    if (cleanAff) {
      patch.affiliateUrl = cleanAff;
      if (parsed.data.publishIfPending && existing.status === 'pending_link') {
        patch.status = 'published';
      }
    }
    if (entry.shortPitch?.trim()) {
      patch.shortPitch = entry.shortPitch.trim();
    }
    if (entry.priceClp && cleanPub && matchingTitle) {
      const original = entry.originalPriceClp && entry.originalPriceClp > entry.priceClp ? entry.originalPriceClp : null;
      const discount = original ? Math.round(100 * (original - entry.priceClp) / original) : 0;
      patch.priceClp = entry.priceClp;
      patch.originalPriceClp = original;
      patch.discountPct = discount;
      patch.isDeal = discount >= 15 ? 1 : 0;
      patch.dealExpiresAt = discount >= 15 ? new Date(Date.now() + 86400000).toISOString() : null;
      patch.lastCheckedAt = nowIso;
    }
    if (typeof entry.commissionTier === 'number') {
      patch.commissionTier = entry.commissionTier;
    }

    const error = await saveListingChange(db, existing, patch, admin && !entry.mlItemId && !entry.priceClp ? entry.confirmedTitle : undefined);
    if (error) {
      errors.push(`${entry.id}: ${error}`);
      continue;
    }
    if (patch.status === 'published') published++;
    updated++;
  }

  await c.env.CACHE.delete('home:snapshot').catch(() => {});
  return c.json({ ok: true, updated, published, errors });
});

// Middleware de sesión Admin para el resto de rutas API
adminApiRoutes.use('*', async (c, next) => {
  if (
    c.req.path.endsWith('/ingest') ||
    c.req.path.endsWith('/scrape-targets') ||
    c.req.path.endsWith('/trends/refresh') ||
    c.req.path.endsWith('/trends/scrape') ||
    c.req.path.endsWith('/affiliates/missing') ||
    c.req.path.endsWith('/affiliates/bulk-update') ||
    c.req.path.endsWith('/affiliates/purge-unmonetized') ||
    c.req.path.endsWith('/media/fix-thumbnails') ||
    (c.req.method === 'GET' && /\/products\/[^/]+\/viral-kit$/.test(c.req.path)) ||
    (c.req.method === 'DELETE' && /\/products\/[^/]+$/.test(c.req.path))
  ) {
    await next();
    return;
  }
  if (!(await isAdminAuthenticated(c))) {
    return c.json({ ok: false, error: 'Sesión de administrador requerida' }, 401);
  }
  await next();
});

// Generador de Kit Viral @loquieroyacl (guion 15s, 3 prompts IA, caption, comentario fijado y link /c/XXXX)
adminApiRoutes.get('/products/:id/viral-kit', async (c) => {
  if (!(await isIngestAuthorized(c))) {
    return c.json({ ok: false, error: 'No autorizado' }, 401);
  }
  const id = c.req.param('id');
  const db = getDb(c.env);
  const [config, rows] = await Promise.all([
    getSiteConfig(c.env),
    db.select().from(products).where(eq(products.id, id)).limit(1),
  ]);
  const product = rows[0];
  if (!product) {
    return c.json({ ok: false, error: 'Producto no encontrado' }, 404);
  }

  const rawMode = (c.req.query('mode') || 'auto').trim().toLowerCase();
  const recommendedMode = inferBestViralMode(product);
  const selectedMode: ViralMode =
    rawMode === 'auto' ? recommendedMode : isValidViralMode(rawMode) ? rawMode : recommendedMode;

  const shortCode = getProductShortCode(product);
  const shareUrl = buildProductCodeUrl(product, config.siteUrl);
  const whatsappUrl = buildWhatsAppShareUrl(product, config.siteUrl);
  const galleryImages = extractProductGallery(product);
  const kit = generateViralKit(product, selectedMode, config.siteUrl);

  return c.json({
    ok: true,
    shortCode,
    shareUrl,
    whatsappUrl,
    recommendedMode,
    kit,
    product: {
      id: product.id,
      slug: product.slug,
      title: product.title,
      priceClp: product.priceClp,
      originalPriceClp: product.originalPriceClp,
      discountPct: product.discountPct,
      imageUrl: product.imageUrl,
      galleryImages,
    },
  });
});

// Elimina en 1 clic todos los productos que no tienen un link de afiliado oficial (meli.la / /sec/ / /social/)
adminApiRoutes.post('/affiliates/purge-unmonetized', async (c) => {
  if (!(await isIngestAuthorized(c))) {
    return c.json({ ok: false, error: 'No autorizado' }, 401);
  }
  const res = await c.env.DB.prepare(
    `DELETE FROM products
     WHERE affiliate_url IS NULL
        OR (affiliate_url NOT LIKE '%meli.la/%'
            AND affiliate_url NOT LIKE '%/sec/%'
            AND affiliate_url NOT LIKE '%/social/%')`
  ).run();
  await c.env.CACHE.delete('home:snapshot').catch(() => {});
  return c.json({ ok: true, deleted: Number(res.meta?.changes || 0) });
});

// Repara productos ya guardados cuya foto #0 en R2 es una miniatura borrosa (<4.5KB) o logo de tienda, promoviendo la primera foto HD real de su galería
adminApiRoutes.post('/media/fix-thumbnails', async (c) => {
  if (!(await isIngestAuthorized(c))) {
    return c.json({ ok: false, error: 'No autorizado' }, 401);
  }
  const db = getDb(c.env);
  const allRows = await db.select().from(products).limit(500);
  const MIN_HD_BYTES = 4500;
  const nowIso = new Date().toISOString();

  let scanned = 0;
  let repaired = 0;
  let removedThumbs = 0;
  const fixedTitles: string[] = [];

  for (const p of allRows) {
    let gallery: string[] = [];
    try {
      const parsed = JSON.parse(p.galleryJson || '[]');
      if (Array.isArray(parsed)) gallery = parsed.filter((u): u is string => typeof u === 'string' && Boolean(u));
    } catch {
      gallery = [];
    }
    if (p.imageUrl && !gallery.includes(p.imageUrl)) {
      gallery.unshift(p.imageUrl);
    }
    const r2Items = gallery.filter((u) => u.startsWith('/img/r2/'));
    if (r2Items.length < 2) continue;

    scanned++;
    const sized = await Promise.all(
      gallery.map(async (url) => {
        if (/\.svg(?:\?|$)|frontend-assets|picture-play|vectorial|catalog-technical-specs|D_Q_NP_.*-R[-.]/i.test(url)) {
          return { url, size: 0 };
        }
        if (!url.startsWith('/img/r2/')) return { url, size: 20000 };
        const key = url.slice('/img/r2/'.length);
        const head = await c.env.IMAGES.head(key).catch(() => null);
        return { url, size: head ? Number(head.size || 0) : 0 };
      })
    );

    const hdList = sized.filter((x) => x.size >= MIN_HD_BYTES);
    if (hdList.length === 0) continue;

    const currentCover = sized[0];
    const droppedCount = sized.length - hdList.length;
    const needsCoverSwap = currentCover && currentCover.size > 0 && currentCover.size < MIN_HD_BYTES;

    if (needsCoverSwap || droppedCount > 0) {
      const nextGallery = hdList.map((x) => x.url);
      const nextImage = nextGallery[0];
      const nextR2Key = nextImage.startsWith('/img/r2/') ? nextImage.slice('/img/r2/'.length) : p.r2ImageKey;

      await db
        .update(products)
        .set({
          imageUrl: nextImage,
          r2ImageKey: nextR2Key,
          galleryJson: JSON.stringify(nextGallery),
          updatedAt: nowIso,
        })
        .where(eq(products.id, p.id));

      repaired++;
      removedThumbs += droppedCount;
      fixedTitles.push(p.title.slice(0, 50));
    }
  }

  await c.env.CACHE.delete('home:snapshot').catch(() => {});
  return c.json({ ok: true, scanned, repaired, removedThumbs, fixedTitles: fixedTitles.slice(0, 20) });
});

// Inspeccionar 1 enlace de afiliado de ejemplo para detectar matt_word y matt_tool del usuario
adminApiRoutes.post('/affiliates/inspect-link', async (c) => {
  const body = (await c.req.json().catch(() => null)) as { url?: string } | null;
  const rawUrl = typeof body?.url === 'string' ? body.url.trim() : '';
  if (!rawUrl) {
    return c.json({ ok: false, error: 'Pega un enlace de ejemplo generado en tu Central de Afiliados.' }, 400);
  }
  const result = await inspectMlAffiliateRedirect(rawUrl);
  return c.json(result, result.ok ? 200 : 422);
});

// Actualización rápida de links de un producto individual desde /admin/productos o /admin/afiliados
adminApiRoutes.patch('/products/:id/links', async (c) => {
  const id = c.req.param('id');
  const body = (await c.req.json().catch(() => null)) as { affiliateUrl?: string; publicMlUrl?: string; confirmedTitle?: string } | null;
  const cleanAff = typeof body?.affiliateUrl === 'string' ? body.affiliateUrl.trim() : '';
  const cleanPub = typeof body?.publicMlUrl === 'string' ? body.publicMlUrl.trim() : '';

  if (!cleanAff && !cleanPub) {
    return c.json({ ok: false, error: 'Envía al menos affiliateUrl o publicMlUrl' }, 400);
  }
  if (cleanAff && !isVerifiedAffiliateUrl(cleanAff)) {
    return c.json(
      {
        ok: false,
        error:
          'Ese enlace no parece un link de referido de Mercado Libre (debe ser mercadolibre.cl/sec/..., meli.la/..., /social/... o incluir matt_word y matt_tool).',
      },
      400
    );
  }
  if (cleanPub && !isValidMlHost(cleanPub)) {
    return c.json({ ok: false, error: 'La URL pública debe ser de Mercado Libre.' }, 400);
  }

  const db = getDb(c.env);
  const existingRows = await db.select().from(products).where(eq(products.id, id)).limit(1);
  const existing = existingRows[0];
  if (!existing) {
    return c.json({ ok: false, error: 'Producto no encontrado' }, 404);
  }

  const patch: Partial<ProductRow> = { updatedAt: new Date().toISOString() };
  if (cleanAff) {
    patch.affiliateUrl = cleanAff;
    if (existing.status === 'pending_link') patch.status = 'published';
  }
  if (cleanPub) patch.publicMlUrl = cleanPub;

  const error = await saveListingChange(db, existing, patch, typeof body?.confirmedTitle === 'string' ? body.confirmedTitle.trim() : undefined);
  if (error) return c.json({ ok: false, error }, 409);
  await c.env.CACHE.delete('home:snapshot').catch(() => {});
  return c.json({ ok: true, id, affiliateKind: classifyAffiliateUrl(
    patch.affiliateUrl === undefined ? existing.affiliateUrl : patch.affiliateUrl
  ) });
});

adminApiRoutes.get('/analytics', async (c) => {
  const days = Math.min(90, Math.max(1, Number(c.req.query('days') || 7)));
  const summary = await getAnalyticsSummary(c.env, days);
  return c.json({ ok: true, ...summary });
});

adminApiRoutes.post('/cron/run', async (c) => {
  const result = await runScheduledMaintenance(c.env, 'manual_admin');
  return c.json({ ok: true, ...result });
});

function isValidAffiliateUrl(url: string): boolean {
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    const host = parsed.hostname.toLowerCase();
    return (
      host.endsWith('mercadolibre.cl') ||
      host.endsWith('meli.la') ||
      host.endsWith('mercadolibre.com') ||
      host.endsWith('mercadolivre.com')
    );
  } catch {
    return false;
  }
}

const BulkPublishSchema = z.object({
  items: z
    .array(
      z.object({
        id: z.string().min(1),
        affiliateUrl: z.string().url(),
        shortPitch: z.string().max(400).optional(),
        watchOut: z.string().max(300).optional(),
        occasions: z.array(z.string()).optional(),
        audiences: z.array(z.string()).optional(),
        isFeatured: z.boolean().optional(),
      })
    )
    .min(1)
    .max(50),
});

adminApiRoutes.post('/inbox/bulk-publish', async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = BulkPublishSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ ok: false, error: 'Datos inválidos', details: parsed.error.flatten() }, 400);
  }

  const db = getDb(c.env);
  const nowIso = new Date().toISOString();
  let published = 0;
  const errors: string[] = [];

  for (const entry of parsed.data.items) {
    if (!isValidAffiliateUrl(entry.affiliateUrl)) {
      errors.push(`URL inválida para ${entry.id}: debe ser enlace oficial de Mercado Libre (mercadolibre.cl o meli.la)`);
      continue;
    }

    const existingRows = await db.select().from(products).where(eq(products.id, entry.id)).limit(1);
    const existing = existingRows[0];
    if (!existing) {
      errors.push(`Producto no encontrado: ${entry.id}`);
      continue;
    }

    const occasions =
      entry.occasions && entry.occasions.length > 0
        ? entry.occasions
        : JSON.parse(existing.occasionsJson || '["navidad"]');
    const audiences =
      entry.audiences && entry.audiences.length > 0
        ? entry.audiences
        : JSON.parse(existing.audiencesJson || '["mujeres","hombres"]');

    await db
      .update(products)
      .set({
        affiliateUrl: entry.affiliateUrl.trim(),
        shortPitch: entry.shortPitch?.trim() || existing.shortPitch,
        watchOut: entry.watchOut !== undefined ? entry.watchOut.trim() || null : existing.watchOut,
        occasionsJson: JSON.stringify(occasions),
        audiencesJson: JSON.stringify(audiences),
        isFeatured: entry.isFeatured ? 1 : existing.isFeatured,
        status: 'published',
        updatedAt: nowIso,
      })
      .where(eq(products.id, existing.id));

    await syncProductTaxonomy(c.env, existing.id, occasions, audiences);
    published++;
  }

  await c.env.CACHE.delete('home:snapshot').catch(() => {});
  return c.json({ ok: true, published, errors });
});

const ProductUpsertSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(3).max(200),
  shortPitch: z.string().min(5).max(450),
  watchOut: z.string().max(300).optional().nullable(),
  publicMlUrl: z.string().url(),
  affiliateUrl: z.string().url(),
  imageUrl: z.string().optional().nullable(),
  galleryImages: z.array(z.string()).max(10).optional(),
  videoUrl: z.string().url().optional().nullable().or(z.literal('')),
  videoTitle: z.string().max(180).optional().nullable(),
  trendBadge: z.string().max(60).optional().nullable(),
  priceClp: z.coerce.number().int().positive(),
  originalPriceClp: z.coerce.number().int().positive().optional().nullable(),
  isFull: z.boolean().optional().default(false),
  sellerReputation: z.enum(['green', 'yellow']).optional().default('green'),
  mlCategory: z.string().max(120).optional().nullable(),
  commissionTier: z.coerce.number().int().min(0).max(24).optional(),
  occasions: z.array(z.string()).min(1),
  audiences: z.array(z.string()).min(1),
  isDeal: z.boolean().optional().default(false),
  isFeatured: z.boolean().optional().default(false),
  status: z.enum(['published', 'draft', 'archived']).optional().default('published'),
});

adminApiRoutes.post('/products', async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = ProductUpsertSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ ok: false, error: 'Revisa los campos del producto', details: parsed.error.flatten() }, 400);
  }
  const data = parsed.data;
  if (!isValidAffiliateUrl(data.affiliateUrl)) {
    return c.json({ ok: false, error: 'El enlace de afiliado debe ser de mercadolibre.cl o meli.la (sin acortadores externos)' }, 400);
  }

  const db = getDb(c.env);
  const now = new Date();
  const nowIso = now.toISOString();
  const dealExpiresAt = data.isDeal ? new Date(now.getTime() + 24 * 3600 * 1000).toISOString() : null;
  const orig = data.originalPriceClp && data.originalPriceClp > data.priceClp ? data.originalPriceClp : null;
  const discountPct = orig ? Math.round(((orig - data.priceClp) / orig) * 100) : 0;
  const mlItemId = extractMlItemId(data.publicMlUrl) || extractMlItemId(data.affiliateUrl) || null;
  const commissionTier = data.commissionTier ?? estimateCommissionTier(`${data.mlCategory || ''} ${data.title}`);
  const cleanImageUrl = data.imageUrl?.trim() || `/img/card/regalo?label=${encodeURIComponent(data.title.slice(0, 24))}`;
  const cleanGallery = [...new Set([cleanImageUrl, ...(data.galleryImages || []).map((u) => u.trim()).filter((u) => u.startsWith('http') || u.startsWith('/'))])].slice(0, 8);
  const cleanVideoUrl = data.videoUrl?.trim() || null;
  const ytId = extractYouTubeId(cleanVideoUrl);
  const videoType = cleanVideoUrl ? (ytId ? 'youtube' : cleanVideoUrl.includes('.mp4') ? 'mp4' : 'youtube') : null;
  const videoThumbUrl = ytId ? `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg` : null;

  if (data.id) {
    const [previous] = await db.select().from(products).where(eq(products.id, data.id)).limit(1);
    if (!previous) return c.json({ ok: false, error: 'Producto no encontrado' }, 404);
    const priceChanged = previous.priceClp !== data.priceClp || previous.originalPriceClp !== orig;
    const error = await saveListingChange(db, previous, {
        title: data.title.trim(),
        shortPitch: data.shortPitch.trim(),
        watchOut: data.watchOut?.trim() || null,
        publicMlUrl: data.publicMlUrl.trim(),
        affiliateUrl: data.affiliateUrl.trim(),
        imageUrl: cleanImageUrl,
        galleryJson: JSON.stringify(cleanGallery),
        videoUrl: cleanVideoUrl,
        videoThumbUrl,
        videoTitle: data.videoTitle?.trim() || null,
        videoType,
        trendBadge: data.trendBadge?.trim() || null,
        priceClp: data.priceClp,
        originalPriceClp: orig,
        discountPct,
        isFull: data.isFull ? 1 : 0,
        sellerReputation: data.sellerReputation,
        mlCategory: data.mlCategory?.trim() || null,
        commissionTier,
        occasionsJson: JSON.stringify(data.occasions),
        audiencesJson: JSON.stringify(data.audiences),
        isDeal: data.isDeal && discountPct > 0 && (priceChanged || previous.dealExpiresAt) ? 1 : 0,
        isFeatured: data.isFeatured ? 1 : 0,
        dealExpiresAt: priceChanged || !data.isDeal ? dealExpiresAt : previous.dealExpiresAt,
        status: data.status,
        lastCheckedAt: priceChanged ? nowIso : previous.lastCheckedAt,
        updatedAt: nowIso,
      });
    if (error) return c.json({ ok: false, error }, 409);

    await syncProductTaxonomy(c.env, data.id, data.occasions, data.audiences);
    return c.json({ ok: true, id: data.id });
  }

  const id = randomId('prod');
  const slug = `${slugify(data.title)}-${id.slice(-4)}`;
  await db.insert(products).values({
    id,
    mlItemId,
    slug,
    title: data.title.trim(),
    shortPitch: data.shortPitch.trim(),
    watchOut: data.watchOut?.trim() || null,
    publicMlUrl: data.publicMlUrl.trim(),
    affiliateUrl: data.affiliateUrl.trim(),
    imageUrl: cleanImageUrl,
    galleryJson: JSON.stringify(cleanGallery),
    videoUrl: cleanVideoUrl,
    videoThumbUrl,
    videoTitle: data.videoTitle?.trim() || null,
    videoType,
    trendBadge: data.trendBadge?.trim() || null,
    priceClp: data.priceClp,
    originalPriceClp: orig,
    discountPct,
    isFull: data.isFull ? 1 : 0,
    sellerReputation: data.sellerReputation,
    rating: null,
    reviewsCount: 0,
    mlCategory: data.mlCategory?.trim() || null,
    commissionTier,
    occasionsJson: JSON.stringify(data.occasions),
    audiencesJson: JSON.stringify(data.audiences),
    isDeal: data.isDeal ? 1 : 0,
    isFeatured: data.isFeatured ? 1 : 0,
    dealExpiresAt,
    status: data.status,
    source: 'manual',
    lastCheckedAt: nowIso,
    createdAt: nowIso,
    updatedAt: nowIso,
  });

  await syncProductTaxonomy(c.env, id, data.occasions, data.audiences);
  return c.json({ ok: true, id, slug }, 201);
});

adminApiRoutes.delete('/products/:id', async (c) => {
  if (!(await isIngestAuthorized(c))) {
    return c.json({ ok: false, error: 'No autorizado' }, 401);
  }
  const id = c.req.param('id');
  const db = getDb(c.env);
  await db.delete(products).where(eq(products.id, id));
  await c.env.CACHE.delete('home:snapshot').catch(() => {});
  return c.json({ ok: true });
});

const VideoUpsertSchema = z.object({
  id: z.string().optional(),
  code: z.string().min(1).max(12),
  title: z.string().min(3).max(160),
  description: z.string().min(3).max(400),
  platform: z.enum(['tiktok', 'instagram', 'both']).default('tiktok'),
  videoUrl: z.string().url().optional().or(z.literal('')),
  productIds: z.array(z.string()).min(1).max(20),
});

adminApiRoutes.post('/videos', async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = VideoUpsertSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ ok: false, error: 'Datos de colección inválidos', details: parsed.error.flatten() }, 400);
  }
  const data = parsed.data;
  const db = getDb(c.env);
  const nowIso = new Date().toISOString();
  const cleanCode = data.code.replace(/^#/, '').trim();
  const id = data.id || randomId('vid');
  const slug = slugify(`${data.title}-${cleanCode}`);

  if (data.id) {
    await db
      .update(videoCollections)
      .set({
        code: cleanCode,
        title: data.title.trim(),
        description: data.description.trim(),
        platform: data.platform,
        videoUrl: data.videoUrl || null,
        updatedAt: nowIso,
      })
      .where(eq(videoCollections.id, data.id));
    await db.delete(videoCollectionItems).where(eq(videoCollectionItems.collectionId, data.id));
  } else {
    await db.insert(videoCollections).values({
      id,
      code: cleanCode,
      slug,
      title: data.title.trim(),
      description: data.description.trim(),
      platform: data.platform,
      videoUrl: data.videoUrl || null,
      coverImageUrl: `/img/card/video?label=${encodeURIComponent(`Video #${cleanCode}`)}&accent=e11d48`,
      isFeatured: 1,
      isPublished: 1,
      createdAt: nowIso,
      updatedAt: nowIso,
    });
  }

  for (let i = 0; i < data.productIds.length; i++) {
    await db.insert(videoCollectionItems).values({
      collectionId: id,
      productId: data.productIds[i],
      sortOrder: i + 1,
      note: null,
    });
  }

  return c.json({ ok: true, id, slug }, data.id ? 200 : 201);
});

adminApiRoutes.delete('/videos/:id', async (c) => {
  const id = c.req.param('id');
  await getDb(c.env).delete(videoCollections).where(eq(videoCollections.id, id));
  return c.json({ ok: true });
});

const LiveListSchema = z.object({
  title: z.string().min(3).max(140),
  description: z.string().min(3).max(260),
  affiliateListUrl: z.string().url(),
  badge: z.string().max(40).default('En vivo en ML'),
});

adminApiRoutes.post('/lists', async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = LiveListSchema.safeParse(body);
  if (!parsed.success || !isValidAffiliateUrl(parsed.data.affiliateListUrl)) {
    return c.json({ ok: false, error: 'URL o campos inválidos (debe ser enlace de Mercado Libre)' }, 400);
  }
  const id = randomId('list');
  await getDb(c.env).insert(mlLiveLists).values({
    id,
    title: parsed.data.title.trim(),
    description: parsed.data.description.trim(),
    affiliateListUrl: parsed.data.affiliateListUrl.trim(),
    badge: parsed.data.badge.trim(),
    sortOrder: 10,
    isActive: 1,
  });
  return c.json({ ok: true, id }, 201);
});

adminApiRoutes.delete('/lists/:id', async (c) => {
  await getDb(c.env).delete(mlLiveLists).where(eq(mlLiveLists.id, c.req.param('id')));
  return c.json({ ok: true });
});

adminApiRoutes.post('/settings', async (c) => {
  const body = (await c.req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body !== 'object') {
    return c.json({ ok: false, error: 'JSON inválido' }, 400);
  }

  const allowedKeys = [
    'site_name',
    'site_tagline',
    'site_url',
    'season_mode',
    'hero_badge',
    'hero_title',
    'hero_subtitle',
    'tiktok_url',
    'instagram_url',
    'affiliate_disclosure',
    'ml_affiliate_matt_word',
    'ml_affiliate_matt_tool',
    'ml_affiliate_tag',
    'ml_affiliate_auto_fallback',
    'ml_affiliate_profile_url',
    'scraper_targets_json',
  ];

  const updates: Record<string, string> = {};
  for (const key of allowedKeys) {
    if (typeof body[key] === 'string') {
      updates[key] = (body[key] as string).trim();
    }
  }
  await updateSiteSettings(c.env, updates);
  await c.env.CACHE.delete('home:snapshot').catch(() => {});
  return c.json({ ok: true });
});

adminApiRoutes.get('/products/list', async (c) => {
  const db = getDb(c.env);
  const rows = await db.select().from(products).orderBy(desc(products.updatedAt)).limit(500);
  return c.json({
    ok: true,
    products: rows.map((p) => ({
      ...p,
      affiliateKind: classifyAffiliateUrl(p.affiliateUrl),
      linkbuilderEligible: isEligibleProductUrlForLinkbuilder(p.publicMlUrl),
    })),
  });
});
