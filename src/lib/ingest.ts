import { z } from 'zod';
import { and, eq } from 'drizzle-orm';
import {
  isHouseholdStaple,
  sameProductTitle,
  classifyGiftSuggestions,
  estimateCommissionTier,
  extractMlItemId,
  extractYouTubeId,
  isEligibleAffiliateReputation,
} from '../../packages/scraper/src/parser';
import { getDb, listingTitleFor, syncProductTaxonomy } from '../db/queries';
import { recoverTrendId } from '../../packages/scraper/src/trends';
import { products, scrapeRuns } from '../db/schema';
import { isValidMlHost, isVerifiedAffiliateUrl } from './affiliate';
import { mirrorProductMediaToR2 } from './media-mirror';
import { randomId, slugify } from './slug';
import type { Env } from '../types';

export const ScrapedItemSchema = z.object({
  mlItemId: z.string().min(5).max(40).optional(),
  title: z.string().min(3).max(220),
  publicMlUrl: z.string().url(),
  affiliateUrl: z.string().url().optional().or(z.literal('')),
  imageUrl: z.string().optional().or(z.literal('')),
  galleryImages: z.array(z.string().min(1)).max(10).optional(),
  videoUrl: z.string().url().optional().or(z.literal('')),
  videoThumbUrl: z.string().optional().or(z.literal('')),
  videoTitle: z.string().max(180).optional(),
  videoDuration: z.string().max(24).optional(),
  videoType: z.enum(['youtube', 'mp4', 'tiktok']).optional(),
  trendBadge: z.string().max(60).optional(),
  trendScore: z.number().min(0).max(500).optional(),
  soldLabel: z.string().max(80).optional(),
  shortPitch: z.string().max(450).optional(),
  watchOut: z.string().max(320).optional(),
  priceClp: z.number().int().positive(),
  originalPriceClp: z.number().int().positive().optional(),
  discountPct: z.number().int().min(0).max(98).optional(),
  isFull: z.boolean().optional().default(false),
  sellerReputation: z.enum(['green', 'yellow', 'orange', 'red', 'unknown']).optional().default('unknown'),
  rating: z.number().min(0).max(5).optional(),
  reviewsCount: z.number().int().min(0).optional(),
  mlCategory: z.string().max(120).optional(),
  commissionTier: z.number().int().min(0).max(24).optional(),
  isDeal: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  suggestedOccasions: z.array(z.string()).optional(),
  suggestedAudiences: z.array(z.string()).optional(),
});

export const IngestPayloadSchema = z.object({
  source: z.enum(['scraper_cli', 'bookmarklet', 'brave_extension', 'cron_proxy', 'trends_scraper', 'manual']).default('scraper_cli'),
  notes: z.string().max(400).optional(),
  autoPublish: z.boolean().optional().default(false),
  mirrorMedia: z.boolean().optional().default(true),
  items: z.array(ScrapedItemSchema).min(1).max(100),
});

export type IngestPayload = z.infer<typeof IngestPayloadSchema>;

export interface IngestSummary {
  runId: string;
  received: number;
  updated: number;
  queued: number;
  rejected: number;
  mirroredImages: number;
  rejectedReasons: string[];
}

function normalizeVideoFields(raw: z.infer<typeof ScrapedItemSchema>) {
  const videoUrl = raw.videoUrl?.trim() || null;
  if (!videoUrl) {
    return {
      videoUrl: null,
      videoThumbUrl: null,
      videoTitle: null,
      videoDuration: null,
      videoType: null,
    };
  }
  const ytId = extractYouTubeId(videoUrl);
  const videoType = raw.videoType || (ytId ? 'youtube' : videoUrl.includes('.mp4') ? 'mp4' : 'youtube');
  const videoThumbUrl =
    raw.videoThumbUrl?.trim() || (ytId ? `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg` : null);
  return {
    videoUrl,
    videoThumbUrl,
    videoTitle: raw.videoTitle?.trim() || null,
    videoDuration: raw.videoDuration?.trim() || null,
    videoType,
  };
}

export async function knownTrendIds(env: Env, includeCurrent = true, productId?: string): Promise<Set<string>> {
  const { results } = await env.DB.prepare(
    `WITH origins AS (
       SELECT id, ml_item_id AS origin FROM products
         WHERE ml_item_id LIKE 'TREND%' AND (?1 = 1 OR ml_item_id NOT LIKE 'TREND2-%')
           AND (?2 IS NULL OR id = ?2)
       UNION ALL
       SELECT value, substr(key, 7) FROM site_settings WHERE ?2 IS NULL AND key LIKE 'trend:%'
     )
     SELECT o.origin, p.public_ml_url, p.trend_badge AS trendBadge, p.trend_score AS trendScore,
       CASE WHEN COUNT(r.id) FILTER (WHERE r.created_at = p.updated_at) = 1
              THEN MAX(r.notes) FILTER (WHERE r.created_at = p.updated_at) END AS notes,
       CASE WHEN COUNT(r.id) FILTER (WHERE r.created_at = p.created_at) = 1
              THEN MAX(r.notes) FILTER (WHERE r.created_at = p.created_at) END AS creation_notes
     FROM origins o JOIN products p ON p.id = o.id
     LEFT JOIN scrape_runs r ON o.origin NOT LIKE 'TREND2-%' AND r.created_at IN (p.created_at, p.updated_at)
       AND r.source = p.source AND p.source = 'trends_scraper'
     GROUP BY o.id, o.origin`
  ).bind(includeCurrent ? 1 : 0, productId ?? null).all<{
    origin: string; public_ml_url: string; notes: string | null; creation_notes: string | null;
    trendBadge: string | null; trendScore: number;
  }>();
  const ids = new Set<string>();
  for (const row of results) {
    const id = recoverTrendId(row.origin.toUpperCase(), row.public_ml_url, row.notes, row.creation_notes, row);
    if (id) ids.add(id);
  }
  return ids;
}

export async function processScrapedIngest(env: Env, payload: IngestPayload): Promise<IngestSummary> {
  const db = getDb(env);
  const now = new Date();
  const nowIso = now.toISOString();
  const dealExpiresIso = new Date(now.getTime() + 24 * 3600 * 1000).toISOString();

  let updated = 0;
  let queued = 0;
  let rejected = 0;
  let mirroredImages = 0;
  const rejectedReasons: string[] = [];
  let linkedOrLegacy: Set<string> | undefined;

  for (const raw of payload.items) {
    const inputId = (raw.mlItemId || extractMlItemId(raw.publicMlUrl) || '').toUpperCase();
    if (isHouseholdStaple(raw.title)) {
      rejected++;
      rejectedReasons.push(`Consumo cotidiano: ${raw.title.slice(0, 60)}`);
      continue;
    }
    const candidate = inputId.startsWith('TREND');
    const mlItemId = candidate ? recoverTrendId(inputId, raw.publicMlUrl, payload.notes, undefined, raw) : inputId;
    if (candidate && !mlItemId) {
      rejected++;
      rejectedReasons.push(`Identificador antiguo ambiguo. Repite la búsqueda con el scraper actualizado: ${inputId}`);
      continue;
    }
    if (candidate) linkedOrLegacy ??= await knownTrendIds(env, false);
    if (mlItemId && linkedOrLegacy?.has(mlItemId)) {
      rejected++;
      rejectedReasons.push(`Tendencia anterior o vinculada: ${mlItemId}`);
      continue;
    }
    if (!mlItemId || !isValidMlHost(raw.publicMlUrl) || (!candidate && extractMlItemId(new URL(raw.publicMlUrl).pathname) !== mlItemId)) {
      rejected++;
      rejectedReasons.push(`Sin ID válido: ${raw.title.slice(0, 40)}`);
      continue;
    }

    if (!isEligibleAffiliateReputation(raw.sellerReputation)) {
      rejected++;
      rejectedReasons.push(`Reputación no elegible (${raw.sellerReputation}): ${mlItemId}`);
      continue;
    }

    const originalPrice =
      raw.originalPriceClp && raw.originalPriceClp > raw.priceClp ? raw.originalPriceClp : null;
    const discountPct = originalPrice ? Math.round(((originalPrice - raw.priceClp) / originalPrice) * 100) : 0;
    const isDeal = !candidate && discountPct > 0 && (raw.isDeal ?? discountPct >= 15);
    const checkedAt = candidate ? '' : nowIso;
    const commissionTier = raw.commissionTier ?? estimateCommissionTier(`${raw.mlCategory || ''} ${raw.title}`);
    const video = normalizeVideoFields(raw);

    const [existing] = await db.select().from(products).where(eq(products.mlItemId, mlItemId)).limit(1);
    if (candidate && existing?.status === 'published') {
      rejected++;
      rejectedReasons.push(`Tendencia ya publicada manualmente: ${mlItemId}`);
      continue;
    }
    if (existing && (existing.status === 'archived' || (!candidate && !sameProductTitle(await listingTitleFor(env, existing), raw.title)))) {
      rejected++;
      rejectedReasons.push(`Archivado o variante distinta: ${mlItemId}`);
      continue;
    }
    const rawGallery = [
      ...(raw.imageUrl ? [raw.imageUrl] : []),
      ...(raw.galleryImages || []),
    ].filter((u, idx, arr) => Boolean(u) && arr.indexOf(u) === idx);

    let resolvedImageUrl = rawGallery[0] || undefined;
    let resolvedR2Key: string | null = null;
    let resolvedGallery = rawGallery.slice(0, 6);
    let resolvedVideoThumb = video.videoThumbUrl || undefined;

    if (payload.mirrorMedia && (resolvedGallery.length > 0 || resolvedVideoThumb)) {
      const mirrored = await mirrorProductMediaToR2(env, mlItemId, {
        imageUrl: resolvedImageUrl,
        galleryImages: resolvedGallery,
        videoThumbUrl: resolvedVideoThumb,
      });
      resolvedImageUrl = mirrored.imageUrl;
      resolvedR2Key = mirrored.r2ImageKey;
      resolvedGallery = mirrored.galleryImages;
      resolvedVideoThumb = mirrored.videoThumbUrl;
      mirroredImages += mirrored.galleryImages.filter((u) => u.startsWith('/img/r2/')).length;
    }

    const incomingAffiliateUrl =
      raw.affiliateUrl && isVerifiedAffiliateUrl(raw.affiliateUrl) ? raw.affiliateUrl.trim() : null;

    if (existing) {
      let existingGallery: string[] = [];
      try {
        const parsed = JSON.parse(existing.galleryJson || '[]');
        if (Array.isArray(parsed)) existingGallery = parsed;
      } catch {}

      const finalGallery = resolvedGallery.length > 0 ? resolvedGallery : existingGallery;
      const nextAffiliateUrl = incomingAffiliateUrl || existing.affiliateUrl;
      const nextStatus =
        candidate ? 'pending_link' : payload.autoPublish || incomingAffiliateUrl
          ? 'published'
          : existing.affiliateUrl && existing.status === 'expired'
            ? 'published'
            : existing.status;

      const result = await db
        .update(products)
        .set({
          title: !candidate || existing.source === 'manual' ? existing.title : raw.title,
          shortPitch: raw.shortPitch?.trim() || existing.shortPitch,
          watchOut: raw.watchOut?.trim() || existing.watchOut,
          publicMlUrl: raw.publicMlUrl || existing.publicMlUrl,
          affiliateUrl: nextAffiliateUrl,
          priceClp: raw.priceClp,
          originalPriceClp: originalPrice,
          discountPct,
          isFull: raw.isFull ? 1 : existing.isFull,
          sellerReputation: raw.sellerReputation !== 'unknown' ? raw.sellerReputation : existing.sellerReputation,
          rating: raw.rating ?? existing.rating,
          reviewsCount: raw.reviewsCount ?? existing.reviewsCount,
          imageUrl: resolvedImageUrl || existing.imageUrl,
          r2ImageKey: resolvedR2Key || existing.r2ImageKey,
          galleryJson: JSON.stringify(finalGallery),
          videoUrl: video.videoUrl || existing.videoUrl,
          videoThumbUrl: resolvedVideoThumb || existing.videoThumbUrl,
          videoTitle: video.videoTitle || existing.videoTitle,
          videoDuration: video.videoDuration || existing.videoDuration,
          videoType: video.videoType || existing.videoType,
          trendBadge: raw.trendBadge || existing.trendBadge,
          trendScore: raw.trendScore !== undefined ? raw.trendScore : existing.trendScore,
          soldLabel: raw.soldLabel || existing.soldLabel,
          isDeal: isDeal ? 1 : 0,
          isFeatured: raw.isFeatured !== undefined ? (raw.isFeatured ? 1 : 0) : existing.isFeatured,
          dealExpiresAt: isDeal ? dealExpiresIso : null,
          status: nextStatus,
          lastCheckedAt: checkedAt,
          updatedAt: nowIso,
        })
        .where(and(eq(products.id, existing.id), eq(products.updatedAt, existing.updatedAt)))
        .returning({ id: products.id });
      if (!result.length) {
        rejected++;
        rejectedReasons.push(`Ficha modificada durante la ingesta: ${mlItemId}`);
        continue;
      }
      updated++;
      continue;
    }

    const suggested = classifyGiftSuggestions(raw.title, raw.mlCategory || '');
    const occasions = raw.suggestedOccasions && raw.suggestedOccasions.length > 0 ? raw.suggestedOccasions : suggested.occasions;
    const audiences = raw.suggestedAudiences && raw.suggestedAudiences.length > 0 ? raw.suggestedAudiences : suggested.audiences;

    const id = randomId('prod');
    const baseSlug = slugify(raw.title);
    const slug = `${baseSlug}-${mlItemId.slice(-5).toLowerCase()}`;
    const shortPitch =
      raw.shortPitch?.trim() ||
      'Consulta los detalles de esta publicación en Mercado Libre Chile.';

    const inserted = await db.insert(products).values({
      id,
      mlItemId,
      slug,
      title: raw.title,
      shortPitch,
      watchOut: raw.watchOut?.trim() || null,
      publicMlUrl: raw.publicMlUrl,
      affiliateUrl: incomingAffiliateUrl,
      imageUrl: resolvedImageUrl || `/img/card/oferta?label=${encodeURIComponent(raw.title.slice(0, 24))}&accent=e11d48`,
      r2ImageKey: resolvedR2Key,
      galleryJson: JSON.stringify(resolvedGallery),
      videoUrl: video.videoUrl,
      videoThumbUrl: resolvedVideoThumb || null,
      videoTitle: video.videoTitle,
      videoDuration: video.videoDuration,
      videoType: video.videoType,
      trendBadge: raw.trendBadge || null,
      trendScore: raw.trendScore ?? 0,
      soldLabel: raw.soldLabel || null,
      priceClp: raw.priceClp,
      originalPriceClp: originalPrice,
      discountPct,
      isFull: raw.isFull ? 1 : 0,
      sellerReputation: raw.sellerReputation === 'unknown' ? 'green' : raw.sellerReputation,
      rating: raw.rating ?? null,
      reviewsCount: raw.reviewsCount ?? 0,
      mlCategory: raw.mlCategory ?? null,
      commissionTier,
      occasionsJson: JSON.stringify(occasions),
      audiencesJson: JSON.stringify(audiences),
      isDeal: isDeal ? 1 : 0,
      isFeatured: raw.isFeatured || (raw.trendScore ?? 0) >= 92 ? 1 : 0,
      dealExpiresAt: isDeal ? dealExpiresIso : null,
      status: !candidate && (payload.autoPublish || incomingAffiliateUrl) ? 'published' : 'pending_link',
      source: payload.source,
      lastCheckedAt: checkedAt,
      createdAt: nowIso,
      updatedAt: nowIso,
    }).onConflictDoNothing().returning({ id: products.id });
    if (!inserted.length) {
      rejected++;
      rejectedReasons.push(`Ficha o slug duplicado: ${mlItemId}`);
      continue;
    }

    await syncProductTaxonomy(env, id, occasions, audiences);
    queued++;
  }

  const runId = randomId('run');
  await db.insert(scrapeRuns).values({
    id: runId,
    source: payload.source,
    status: rejected > 0 && updated === 0 && queued === 0 ? 'partial' : 'ok',
    itemsReceived: payload.items.length,
    itemsUpdated: updated,
    itemsQueued: queued,
    itemsRejected: rejected,
    dealsExpired: 0,
    notes: payload.notes || (mirroredImages > 0 ? `${mirroredImages} imágenes espejadas en R2` : null),
    createdAt: nowIso,
  });

  await env.CACHE.delete('home:snapshot').catch(() => {});

  return {
    runId,
    received: payload.items.length,
    updated,
    queued,
    rejected,
    mirroredImages,
    rejectedReasons,
  };
}
