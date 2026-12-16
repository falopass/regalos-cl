import { drizzle } from 'drizzle-orm/d1';
import { and, desc, eq, gte, inArray, lte, or, sql } from 'drizzle-orm';
import {
  clickEvents,
  marketTrends,
  mlLiveLists,
  products,
  productTaxonomy,
  scrapeRuns,
  siteSettings,
  videoCollectionItems,
  videoCollections,
  type MarketTrendRow,
  type ProductRow,
  type VideoCollectionRow,
} from './schema';
import type { MlTrendEntry } from '../../packages/scraper/src/parser';
import { BUDGET_TIERS } from './taxonomy';
import { getProductShortCode, matchesProductShortCode, normalizeShortCodeQuery } from '../lib/viral-kit';
import type { Env, SiteConfig } from '../types';

export function getDb(env: Env) {
  return drizzle(env.DB);
}

const DEFAULT_SCRAPER_TARGETS = [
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

export async function getSiteConfig(env: Env): Promise<SiteConfig> {
  const db = getDb(env);
  const rows = await db.select().from(siteSettings).where(sql`instr(${siteSettings.key}, ':') = 0`);
  const map = new Map(rows.map((r) => [r.key, r.value]));

  let scraperTargets = DEFAULT_SCRAPER_TARGETS;
  const rawTargets = map.get('scraper_targets_json');
  if (rawTargets) {
    try {
      const parsed = JSON.parse(rawTargets);
      if (Array.isArray(parsed) && parsed.length > 0) {
        scraperTargets = parsed.filter((u): u is string => typeof u === 'string' && u.startsWith('http'));
      }
    } catch {
      // keep defaults
    }
  }

  return {
    siteName: map.get('site_name') || env.SITE_NAME || 'RegaloJusto',
    siteTagline:
      map.get('site_tagline') ||
      env.SITE_TAGLINE ||
      'Regalos reales en Mercado Libre Chile según edad, ocasión y presupuesto',
    siteUrl: (map.get('site_url') || env.SITE_URL || 'http://localhost:8787').replace(/\/$/, ''),
    seasonMode: map.get('season_mode') || env.SEASON_MODE || 'navidad',
    heroBadge: map.get('hero_badge') || 'Especial Navidad 2026 · Chile',
    heroTitle: map.get('hero_title') || 'Regalos que sí gustan. Al presupuesto que elijas.',
    heroSubtitle:
      map.get('hero_subtitle') ||
      'Encuentra ideas filtradas por edad, ocasión y precio en pesos chilenos con vendedores confiables en Mercado Libre.',
    tiktokUrl: map.get('tiktok_url') || 'https://www.tiktok.com',
    instagramUrl: map.get('instagram_url') || 'https://www.instagram.com',
    affiliateDisclosure:
      map.get('affiliate_disclosure') ||
      'Algunos enlaces son de afiliado de Mercado Libre Chile: si compras a través de ellos, recibimos una comisión sin costo adicional para ti. Los precios y stock pueden cambiar en Mercado Libre.',
    affiliateMattWord: map.get('ml_affiliate_matt_word') || '',
    affiliateMattTool: map.get('ml_affiliate_matt_tool') || '',
    affiliateTag: map.get('ml_affiliate_tag') || 'regalojusto',
    affiliateAutoFallback: map.get('ml_affiliate_auto_fallback') === '1',
    affiliateProfileUrl: map.get('ml_affiliate_profile_url') || '',
    scraperTargets,
  };
}

export async function updateSiteSettings(env: Env, updates: Record<string, string>) {
  const now = new Date().toISOString();
  const stmts = Object.entries(updates).map(([key, value]) =>
    env.DB.prepare(
      'INSERT INTO site_settings (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at'
    ).bind(key, value, now)
  );
  if (stmts.length > 0) {
    await env.DB.batch(stmts);
  }
}

export interface ProductFilter {
  occasion?: string;
  audience?: string;
  minClp?: number;
  maxClp?: number;
  onlyDeals?: boolean;
  onlyFull?: boolean;
  q?: string;
  sort?: 'featured' | 'trending' | 'price_asc' | 'price_desc' | 'discount' | 'newest';
  limit?: number;
  offset?: number;
}

export async function queryPublishedProducts(env: Env, filter: ProductFilter = {}): Promise<ProductRow[]> {
  const db = getDb(env);
  const nowIso = new Date().toISOString();
  const conditions = [eq(products.status, 'published')];

  if (typeof filter.minClp === 'number' && filter.minClp > 0) {
    conditions.push(gte(products.priceClp, filter.minClp));
  }
  if (typeof filter.maxClp === 'number' && filter.maxClp > 0) {
    conditions.push(lte(products.priceClp, filter.maxClp));
  }
  if (filter.onlyFull) {
    conditions.push(eq(products.isFull, 1));
  }
  if (filter.onlyDeals) {
    conditions.push(eq(products.isDeal, 1));
    conditions.push(sql`datetime(${products.dealExpiresAt}) > datetime(${nowIso})`,
      sql`datetime(${products.lastCheckedAt}) > datetime('now', '-1 day')`);
  }
  let codeMatchIds: string[] = [];
  if (filter.q && filter.q.trim()) {
    const trimmedQ = filter.q.trim();
    const normalizedCode = normalizeShortCodeQuery(trimmedQ);
    if (normalizedCode) {
      codeMatchIds = await findPublishedProductIdsByShortCode(env, normalizedCode);
    }
    const pattern = `%${trimmedQ.toLowerCase()}%`;
    const textMatch = or(
      sql`lower(${products.title}) LIKE ${pattern}`,
      sql`lower(${products.shortPitch}) LIKE ${pattern}`,
      sql`lower(coalesce(${products.mlCategory}, '')) LIKE ${pattern}`,
      sql`lower(coalesce(${products.mlItemId}, '')) LIKE ${pattern}`
    )!;
    conditions.push(
      codeMatchIds.length > 0 ? or(inArray(products.id, codeMatchIds), textMatch)! : textMatch
    );
  }

  let taxonomyProductIds: string[] | null = null;
  if (filter.occasion) {
    const rows = await db
      .select({ productId: productTaxonomy.productId })
      .from(productTaxonomy)
      .where(and(eq(productTaxonomy.kind, 'occasion'), eq(productTaxonomy.slug, filter.occasion)));
    taxonomyProductIds = rows.map((r) => r.productId);
    if (taxonomyProductIds.length === 0) return [];
  }
  if (filter.audience) {
    const rows = await db
      .select({ productId: productTaxonomy.productId })
      .from(productTaxonomy)
      .where(and(eq(productTaxonomy.kind, 'audience'), eq(productTaxonomy.slug, filter.audience)));
    const audienceIds = new Set(rows.map((r) => r.productId));
    taxonomyProductIds = taxonomyProductIds
      ? taxonomyProductIds.filter((id) => audienceIds.has(id))
      : Array.from(audienceIds);
    if (taxonomyProductIds.length === 0) return [];
  }

  if (taxonomyProductIds) {
    conditions.push(inArray(products.id, taxonomyProductIds));
  }

  let orderClause;
  switch (filter.sort) {
    case 'price_asc':
      orderClause = [products.priceClp, desc(products.discountPct)];
      break;
    case 'price_desc':
      orderClause = [desc(products.priceClp)];
      break;
    case 'discount':
      orderClause = [desc(products.discountPct), desc(products.isFull), products.priceClp];
      break;
    case 'newest':
      orderClause = [desc(products.lastCheckedAt), desc(products.createdAt)];
      break;
    case 'trending':
      orderClause = [desc(products.trendScore), desc(products.isFeatured), desc(products.discountPct), products.priceClp];
      break;
    default:
      orderClause = [desc(products.isFeatured), desc(products.trendScore), desc(products.isDeal), desc(products.discountPct), products.priceClp];
      break;
  }

  const rows = await db
    .select()
    .from(products)
    .where(and(...conditions))
    .orderBy(...orderClause)
    .limit(filter.limit ?? 60)
    .offset(filter.offset ?? 0);

  if (codeMatchIds.length > 0 && rows.length > 1) {
    const matchedSet = new Set(codeMatchIds);
    rows.sort((a, b) => Number(matchedSet.has(b.id)) - Number(matchedSet.has(a.id)));
  }

  return rows;
}

export async function listingTitleFor(env: Env, product: ProductRow): Promise<string> {
  const title = await env.DB.prepare('SELECT value FROM site_settings WHERE key = ?')
    .bind('ml-title:' + product.id).first<string>('value');
  return title || product.title;
}

export async function findPublishedProductIdsByShortCode(env: Env, rawCode: string): Promise<string[]> {
  const clean = (normalizeShortCodeQuery(rawCode) || rawCode.replace(/^#/, '').trim()).trim();
  if (!clean || !/^\d{1,6}$/.test(clean)) return [];

  const res = await env.DB.prepare(
    `SELECT p.id, p.ml_item_id, p.slug, s.value AS legacy_id FROM products p
     LEFT JOIN site_settings s ON s.key = ? AND s.value = p.id
     WHERE p.status = 'published'`
  ).bind('code:' + clean).all<{ id: string; ml_item_id: string | null; slug: string; legacy_id: string | null }>();

  const exact: string[] = [];
  const fuzzy: string[] = [];
  for (const row of res.results || []) {
    const candidate = { id: row.id, mlItemId: row.ml_item_id, slug: row.slug };
    const code = getProductShortCode(candidate);
    if (row.legacy_id) {
      exact.unshift(row.id);
    } else if (code === clean) {
      exact.push(row.id);
    } else if (matchesProductShortCode(candidate, clean)) {
      fuzzy.push(row.id);
    }
  }
  return exact.length > 0 ? [...exact, ...fuzzy] : fuzzy;
}

export async function findPublishedProductByShortCode(env: Env, rawCode: string): Promise<ProductRow | null> {
  const ids = await findPublishedProductIdsByShortCode(env, rawCode);
  if (ids.length === 0) return null;
  const db = getDb(env);
  const rows = await db
    .select()
    .from(products)
    .where(and(eq(products.status, 'published'), eq(products.id, ids[0])))
    .limit(1);
  return rows[0] ?? null;
}

export async function getBudgetCounts(env: Env): Promise<Record<string, number>> {
  const res = await env.DB.prepare(
    `SELECT price_clp FROM products WHERE status = 'published'`
  ).all<{ price_clp: number }>();

  const counts: Record<string, number> = {};
  for (const tier of BUDGET_TIERS) {
    counts[tier.slug] = (res.results || []).filter((r) => {
      if (tier.maxClp === null) return r.price_clp >= tier.minClp;
      return r.price_clp >= tier.minClp && r.price_clp <= tier.maxClp;
    }).length;
  }
  return counts;
}

export async function getTaxonomyCounts(env: Env): Promise<{ occasions: Record<string, number>; audiences: Record<string, number> }> {
  const res = await env.DB.prepare(
    `SELECT pt.kind, pt.slug, COUNT(DISTINCT pt.product_id) AS cnt
     FROM product_taxonomy pt
     INNER JOIN products p ON p.id = pt.product_id
     WHERE p.status = 'published'
     GROUP BY pt.kind, pt.slug`
  ).all<{ kind: string; slug: string; cnt: number }>();

  const occasions: Record<string, number> = {};
  const audiences: Record<string, number> = {};
  for (const row of res.results || []) {
    if (row.kind === 'occasion') occasions[row.slug] = Number(row.cnt);
    if (row.kind === 'audience') audiences[row.slug] = Number(row.cnt);
  }
  return { occasions, audiences };
}

export async function getProductBySlug(env: Env, slug: string): Promise<ProductRow | null> {
  const db = getDb(env);
  const rows = await db.select().from(products).where(eq(products.slug, slug)).limit(1);
  return rows[0] ?? null;
}

export async function getProductById(env: Env, id: string): Promise<ProductRow | null> {
  const db = getDb(env);
  const rows = await db.select().from(products).where(eq(products.id, id)).limit(1);
  return rows[0] ?? null;
}

export async function syncProductTaxonomy(env: Env, productId: string, occasions: string[], audiences: string[]) {
  const stmts = [env.DB.prepare('DELETE FROM product_taxonomy WHERE product_id = ?').bind(productId)];
  const uniqOcc = [...new Set(occasions.filter(Boolean))];
  const uniqAud = [...new Set(audiences.filter(Boolean))];
  for (const slug of uniqOcc) {
    stmts.push(
      env.DB.prepare('INSERT OR IGNORE INTO product_taxonomy (product_id, kind, slug) VALUES (?, ?, ?)').bind(
        productId,
        'occasion',
        slug
      )
    );
  }
  for (const slug of uniqAud) {
    stmts.push(
      env.DB.prepare('INSERT OR IGNORE INTO product_taxonomy (product_id, kind, slug) VALUES (?, ?, ?)').bind(
        productId,
        'audience',
        slug
      )
    );
  }
  await env.DB.batch(stmts);
}

export async function getPublishedVideoCollections(env: Env): Promise<(VideoCollectionRow & { itemCount: number })[]> {
  const res = await env.DB.prepare(
    `SELECT vc.*, COUNT(p.id) AS item_count
     FROM video_collections vc
     LEFT JOIN video_collection_items vci ON vci.collection_id = vc.id
     LEFT JOIN products p ON p.id = vci.product_id AND p.status = 'published'
     WHERE vc.is_published = 1
     GROUP BY vc.id
     ORDER BY vc.is_featured DESC, vc.created_at DESC`
  ).all<Record<string, unknown>>();

  return (res.results || []).map((row) => ({
    id: String(row.id),
    code: String(row.code),
    slug: String(row.slug),
    title: String(row.title),
    description: String(row.description),
    platform: String(row.platform),
    videoUrl: row.video_url ? String(row.video_url) : null,
    coverImageUrl: row.cover_image_url ? String(row.cover_image_url) : null,
    isFeatured: Number(row.is_featured),
    isPublished: Number(row.is_published),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    itemCount: Number(row.item_count || 0),
  }));
}

export async function getVideoCollectionBySlugOrCode(
  env: Env,
  slugOrCode: string
): Promise<{ collection: VideoCollectionRow; items: (ProductRow & { note: string | null })[] } | null> {
  const db = getDb(env);
  const cleaned = slugOrCode.replace(/^#/, '').trim();
  const rows = await db
    .select()
    .from(videoCollections)
    .where(or(eq(videoCollections.slug, cleaned), eq(videoCollections.code, cleaned)))
    .limit(1);
  const collection = rows[0];
  if (!collection) return null;

  const itemRows = await env.DB.prepare(
    `SELECT p.*, vci.note AS collection_note
     FROM video_collection_items vci
     INNER JOIN products p ON p.id = vci.product_id
     WHERE vci.collection_id = ? AND p.status = 'published'
     ORDER BY vci.sort_order ASC`
  )
    .bind(collection.id)
    .all<Record<string, unknown>>();

  const items = (itemRows.results || []).map((r) => ({
    id: String(r.id),
    mlItemId: r.ml_item_id ? String(r.ml_item_id) : null,
    slug: String(r.slug),
    title: String(r.title),
    shortPitch: String(r.short_pitch),
    watchOut: r.watch_out ? String(r.watch_out) : null,
    publicMlUrl: String(r.public_ml_url),
    affiliateUrl: r.affiliate_url ? String(r.affiliate_url) : null,
    imageUrl: r.image_url ? String(r.image_url) : null,
    r2ImageKey: r.r2_image_key ? String(r.r2_image_key) : null,
    galleryJson: String(r.gallery_json || '[]'),
    videoUrl: r.video_url ? String(r.video_url) : null,
    videoThumbUrl: r.video_thumb_url ? String(r.video_thumb_url) : null,
    videoTitle: r.video_title ? String(r.video_title) : null,
    videoDuration: r.video_duration ? String(r.video_duration) : null,
    videoType: r.video_type ? String(r.video_type) : null,
    trendBadge: r.trend_badge ? String(r.trend_badge) : null,
    trendScore: Number(r.trend_score || 0),
    soldLabel: r.sold_label ? String(r.sold_label) : null,
    priceClp: Number(r.price_clp),
    originalPriceClp: r.original_price_clp != null ? Number(r.original_price_clp) : null,
    discountPct: Number(r.discount_pct || 0),
    isFull: Number(r.is_full || 0),
    sellerReputation: String(r.seller_reputation || 'green'),
    rating: r.rating != null ? Number(r.rating) : null,
    reviewsCount: Number(r.reviews_count || 0),
    mlCategory: r.ml_category ? String(r.ml_category) : null,
    commissionTier: Number(r.commission_tier ?? 8),
    occasionsJson: String(r.occasions_json || '[]'),
    audiencesJson: String(r.audiences_json || '[]'),
    isDeal: Number(r.is_deal || 0),
    isFeatured: Number(r.is_featured || 0),
    dealExpiresAt: r.deal_expires_at ? String(r.deal_expires_at) : null,
    status: String(r.status),
    source: String(r.source),
    lastCheckedAt: String(r.last_checked_at),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
    note: r.collection_note ? String(r.collection_note) : null,
  }));

  return { collection, items };
}

export async function getActiveLiveLists(env: Env) {
  const db = getDb(env);
  return db
    .select()
    .from(mlLiveLists)
    .where(eq(mlLiveLists.isActive, 1))
    .orderBy(mlLiveLists.sortOrder);
}

export async function getAnalyticsSummary(env: Env, days = 7) {
  const sinceIso = new Date(Date.now() - days * 86400 * 1000).toISOString();

  const [totalsRes, bySourceRes, byProductRes, byVideoRes, byDayRes, countsRes] = await Promise.all([
    env.DB.prepare(
      `SELECT event_type, COUNT(*) AS cnt FROM click_events WHERE datetime(created_at) >= datetime(?) GROUP BY event_type`
    )
      .bind(sinceIso)
      .all<{ event_type: string; cnt: number }>(),
    env.DB.prepare(
      `SELECT source,
         SUM(CASE WHEN event_type = 'view' THEN 1 ELSE 0 END) AS views,
         SUM(CASE WHEN event_type IN ('click','list_click') THEN 1 ELSE 0 END) AS clicks
       FROM click_events
       WHERE datetime(created_at) >= datetime(?)
       GROUP BY source
       ORDER BY clicks DESC, views DESC`
    )
      .bind(sinceIso)
      .all<{ source: string; views: number; clicks: number }>(),
    env.DB.prepare(
      `SELECT p.id, p.ml_item_id, p.title, p.slug, p.price_clp, p.commission_tier, COUNT(e.id) AS clicks
       FROM click_events e
       INNER JOIN products p ON p.id = e.product_id
       WHERE e.event_type = 'click' AND datetime(e.created_at) >= datetime(?)
       GROUP BY p.id
       ORDER BY clicks DESC
       LIMIT 10`
    )
      .bind(sinceIso)
      .all<{ id: string; ml_item_id: string | null; title: string; slug: string; price_clp: number; commission_tier: number; clicks: number }>(),
    env.DB.prepare(
      `SELECT video_slug,
         SUM(CASE WHEN event_type = 'view' THEN 1 ELSE 0 END) AS views,
         SUM(CASE WHEN event_type = 'click' THEN 1 ELSE 0 END) AS clicks
       FROM click_events
       WHERE video_slug IS NOT NULL AND datetime(created_at) >= datetime(?)
       GROUP BY video_slug
       ORDER BY clicks DESC, views DESC
       LIMIT 10`
    )
      .bind(sinceIso)
      .all<{ video_slug: string; views: number; clicks: number }>(),
    env.DB.prepare(
      `SELECT substr(created_at, 1, 10) AS day,
         SUM(CASE WHEN event_type = 'view' THEN 1 ELSE 0 END) AS views,
         SUM(CASE WHEN event_type IN ('click','list_click') THEN 1 ELSE 0 END) AS clicks
       FROM click_events
       WHERE datetime(created_at) >= datetime(?)
       GROUP BY day
       ORDER BY day ASC`
    )
      .bind(sinceIso)
      .all<{ day: string; views: number; clicks: number }>(),
    env.DB.prepare(
      `SELECT
         SUM(CASE WHEN status = 'published' THEN 1 ELSE 0 END) AS published,
         SUM(CASE WHEN status = 'pending_link' THEN 1 ELSE 0 END) AS pending_link,
         SUM(CASE WHEN status = 'published' AND is_deal = 1 AND datetime(deal_expires_at) > datetime('now') AND datetime(last_checked_at) > datetime('now', '-1 day') THEN 1 ELSE 0 END) AS active_deals
       FROM products`
    ).first<{ published: number; pending_link: number; active_deals: number }>(),
  ]);

  let views = 0;
  let clicks = 0;
  for (const row of totalsRes.results || []) {
    if (row.event_type === 'view') views += Number(row.cnt);
    if (row.event_type === 'click' || row.event_type === 'list_click') clicks += Number(row.cnt);
  }
  const ctr = views > 0 ? Number(((clicks / views) * 100).toFixed(1)) : 0;

  return {
    days,
    views,
    clicks,
    ctr,
    catalog: {
      published: Number(countsRes?.published || 0),
      pendingLink: Number(countsRes?.pending_link || 0),
      activeDeals: Number(countsRes?.active_deals || 0),
    },
    bySource: bySourceRes.results || [],
    topProducts: byProductRes.results || [],
    topVideos: byVideoRes.results || [],
    byDay: byDayRes.results || [],
  };
}

export async function getRecentScrapeRuns(env: Env, limit = 10) {
  const db = getDb(env);
  return db.select().from(scrapeRuns).orderBy(desc(scrapeRuns.createdAt)).limit(limit);
}

export async function getMarketTrends(env: Env, limit = 18): Promise<MarketTrendRow[]> {
  try {
    const res = await env.DB.prepare(
      `SELECT * FROM market_trends
       ORDER BY CASE bucket WHEN 'growth' THEN 1 WHEN 'revenue' THEN 2 ELSE 3 END, rank_pos ASC
       LIMIT ?`
    )
      .bind(limit)
      .all<Record<string, unknown>>();
    return (res.results || []).map((r) => ({
      id: String(r.id),
      keyword: String(r.keyword),
      slug: String(r.slug),
      bucket: String(r.bucket || 'growth'),
      rankPos: Number(r.rank_pos || 1),
      score: Number(r.score || 0),
      categoryId: r.category_id ? String(r.category_id) : null,
      mlSearchUrl: String(r.ml_search_url),
      sampleImagesJson: String(r.sample_images_json || '[]'),
      matchedProductId: r.matched_product_id ? String(r.matched_product_id) : null,
      updatedAt: String(r.updated_at),
    }));
  } catch {
    return [];
  }
}

export async function upsertMarketTrends(env: Env, entries: MlTrendEntry[]): Promise<number> {
  if (entries.length === 0) return 0;
  const nowIso = new Date().toISOString();
  const stmts = [env.DB.prepare('DELETE FROM market_trends')];
  for (const t of entries.slice(0, 60)) {
    const id = `tr_${t.slug.slice(0, 40)}`;
    stmts.push(
      env.DB.prepare(
        `INSERT OR REPLACE INTO market_trends
          (id, keyword, slug, bucket, rank_pos, score, category_id, ml_search_url, sample_images_json, matched_product_id, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?)`
      ).bind(
        id,
        t.keyword,
        t.slug,
        t.bucket,
        t.rank,
        t.score,
        t.categoryId || null,
        t.mlSearchUrl,
        JSON.stringify(t.images || []),
        nowIso
      )
    );
  }
  await env.DB.batch(stmts);
  return Math.min(entries.length, 60);
}

export interface CatalogStats {
  total: number;
  deals: number;
  fullCount: number;
  maxDiscount: number;
  lastChecked: string | null;
}

export async function getCatalogStats(env: Env): Promise<CatalogStats> {
  const nowIso = new Date().toISOString();
  const activeDeal = `is_deal = 1 AND datetime(deal_expires_at) > datetime(?1) AND datetime(last_checked_at) > datetime(?1, '-1 day')`;
  const row = await env.DB.prepare(
    `SELECT COUNT(*) AS total,
            COALESCE(SUM(CASE WHEN ${activeDeal} THEN 1 ELSE 0 END), 0) AS deals,
            COALESCE(SUM(CASE WHEN ${activeDeal} AND is_full = 1 THEN 1 ELSE 0 END), 0) AS full_count,
            COALESCE(MAX(CASE WHEN ${activeDeal} THEN discount_pct ELSE 0 END), 0) AS max_discount,
            MAX(last_checked_at) AS last_checked
     FROM products WHERE status = 'published'`
  )
    .bind(nowIso)
    .first<{ total: number; deals: number; full_count: number; max_discount: number; last_checked: string | null }>();
  return {
    total: Number(row?.total || 0),
    deals: Number(row?.deals || 0),
    fullCount: Number(row?.full_count || 0),
    maxDiscount: Number(row?.max_discount || 0),
    lastChecked: row?.last_checked ?? null,
  };
}

export async function getPublishedProductsBySlugs(env: Env, slugs: string[]): Promise<ProductRow[]> {
  const unique = [...new Set(slugs.map((s) => s.trim()).filter((s) => /^[a-z0-9-]{1,80}$/.test(s)))].slice(0, 60);
  if (unique.length === 0) return [];
  const db = getDb(env);
  const rows = await db
    .select()
    .from(products)
    .where(and(eq(products.status, 'published'), inArray(products.slug, unique)));
  const bySlug = new Map(rows.map((r) => [r.slug, r]));
  return unique.map((s) => bySlug.get(s)).filter((r): r is ProductRow => Boolean(r));
}

export async function getRandomPublishedSlug(env: Env, maxClp?: number): Promise<string | null> {
  const row = maxClp
    ? await env.DB.prepare(`SELECT slug FROM products WHERE status = 'published' AND price_clp <= ? ORDER BY RANDOM() LIMIT 1`)
        .bind(maxClp)
        .first<{ slug: string }>()
    : await env.DB.prepare(`SELECT slug FROM products WHERE status = 'published' ORDER BY RANDOM() LIMIT 1`).first<{ slug: string }>();
  return row?.slug ?? null;
}
