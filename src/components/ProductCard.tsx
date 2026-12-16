import { extractYouTubeId } from '../../packages/scraper/src/parser';
import { AUDIENCE_MAP, formatClp, hasRecentPrice, priceLabelFor } from '../db/taxonomy';
import { resolveOutboundProductUrl } from '../lib/affiliate';
import { formatRelativeTimeEs, formatRemainingDealTime } from '../lib/slug';
import { toIsoOrNull } from '../lib/season';
import { buildProductCodeUrl, buildWhatsAppShareUrl, getProductShortCode } from '../lib/viral-kit';
import type { ProductRow } from '../db/schema';
import type { SiteConfig } from '../types';
import { Icon } from './Icon';
import { audienceVisual, TONES } from './theme';

export interface ProductCardProps {
  product: ProductRow;
  pagePath: string;
  config?: SiteConfig;
  videoSlug?: string;
  note?: string | null;
  rank?: number;
  index?: number;
  eager?: boolean;
}

export function productImageSrc(product: ProductRow): string {
  return product.imageUrl || `/img/card/regalo?label=${encodeURIComponent(product.title.slice(0, 24))}`;
}

export function productGalleryList(product: ProductRow): string[] {
  const out: string[] = [];
  if (product.imageUrl) out.push(product.imageUrl);
  try {
    const parsed = JSON.parse(product.galleryJson || '[]');
    if (Array.isArray(parsed)) {
      for (const item of parsed) {
        if (typeof item === 'string' && item && !out.includes(item)) {
          out.push(item);
        }
      }
    }
  } catch {
    // ignore malformed json
  }
  if (out.length === 0) out.push(productImageSrc(product));
  return out.slice(0, 8);
}

export function isIllustration(src: string): boolean {
  return src.startsWith('/img/card/');
}

export function parseSlugList(json: string | null | undefined): string[] {
  try {
    const parsed = JSON.parse(json || '[]');
    return Array.isArray(parsed) ? parsed.filter((s): s is string => typeof s === 'string') : [];
  } catch {
    return [];
  }
}

export function FavButton({ slug, title, class: className = '' }: { slug: string; title: string; class?: string }) {
  return (
    <button
      type="button"
      class={`fav-btn ${className}`}
      data-fav={slug}
      aria-pressed="false"
      aria-label={`Guardar «${title}» en Mi lista`}
    >
      <Icon name="heart" strokeWidth={2.2} />
    </button>
  );
}

export function ProductCard({ product, pagePath, config, videoSlug, note, rank, index = 0, eager = false }: ProductCardProps) {
  const targetUrl = resolveOutboundProductUrl(product, config);
  const recent = hasRecentPrice(product);
  const remaining = recent && product.isDeal ? formatRemainingDealTime(product.dealExpiresAt) : null;
  const expiresIso = remaining ? toIsoOrNull(product.dealExpiresAt) : null;
  const checkedAgo = formatRelativeTimeEs(product.lastCheckedAt);
  const audienceTags = parseSlugList(product.audiencesJson).slice(0, 2);
  const gallery = productGalleryList(product);
  const imgSrc = gallery[0];
  const illustrated = isIllustration(imgSrc);
  const savings =
    recent && product.originalPriceClp && product.originalPriceClp > product.priceClp ? product.originalPriceClp - product.priceClp : 0;
  const productUrl = `/producto/${product.slug}`;
  const shortCode = getProductShortCode(product);
  const siteUrl = config?.siteUrl || 'https://loquieroya.cl';
  const codeUrl = buildProductCodeUrl(product, siteUrl);
  const whatsappUrl = buildWhatsAppShareUrl(product, siteUrl);
  const priceLabel = priceLabelFor(product);
  const ytId = extractYouTubeId(product.videoUrl);
  const hasVideo = Boolean(product.videoUrl && (ytId || product.videoType === 'mp4'));

  const trackPayload = JSON.stringify({
    productId: product.id,
    videoSlug: videoSlug || null,
    pagePath,
  });

  const videoPayload = hasVideo
    ? JSON.stringify({
        title: product.title,
        videoTitle: product.videoTitle || product.title,
        videoUrl: product.videoUrl,
        videoType: product.videoType || (ytId ? 'youtube' : 'mp4'),
        youtubeId: ytId,
        priceLabel,
        productUrl,
        targetUrl,
        trackPayload,
        shortCode,
        whatsappUrl,
      })
    : '';

  return (
    <article
      class="@container h-full"
      data-reveal
      data-short-code={shortCode}
      data-product-title={product.title}
      data-product-url={productUrl}
      data-product-price={priceLabel}
      data-product-img={imgSrc}
      style={`--d:${(index % 4) * 70}ms`}
    >
      <div class="pcard @lg:flex-row">
        <div class={`pcard-media shrink-0 @lg:aspect-auto @lg:min-h-[19rem] @lg:w-[42%] ${illustrated ? '' : '!bg-white'}`}>
          <a href={productUrl} class="block h-full w-full" data-vt-link aria-label={product.title}>
            <img
              src={imgSrc}
              alt={product.title}
              width={640}
              height={640}
              loading={eager ? 'eager' : 'lazy'}
              decoding="async"
              data-vt-img
              class={illustrated ? 'h-full w-full object-cover' : 'is-photo h-full w-full object-contain p-3 sm:p-4'}
            />
          </a>
          <div class="pointer-events-none absolute left-2.5 top-2.5 flex max-w-[74%] flex-col items-start gap-1.5">
            {rank !== undefined && (
              <span class="grid h-9 min-w-9 place-items-center rounded-xl border-2 border-ink bg-ink px-2 font-display text-base font-extrabold text-white shadow-pop-xs">
                #{rank}
              </span>
            )}
            {product.trendBadge && (
              <span class="inline-flex items-center gap-1 rounded-full border-2 border-ink bg-sun-400 px-2 py-0.5 text-[10.5px] font-extrabold leading-tight text-ink shadow-pop-xs">
                <Icon name="flame" class="h-3 w-3 text-coral-600" strokeWidth={2.5} />
                <span class="truncate">{product.trendBadge}</span>
              </span>
            )}
            {product.isFull === 1 && (
              <span class="inline-flex items-center gap-1 rounded-full border-2 border-ink bg-mint-400 px-2 py-0.5 text-[10.5px] font-extrabold text-ink shadow-pop-xs">
                <Icon name="bolt" class="icon-solid h-3.5 w-3.5" strokeWidth={2.4} />
                Full
              </span>
            )}
          </div>
          <div class="absolute right-2.5 top-2.5 flex flex-col items-end gap-1.5">
            <FavButton slug={product.slug} title={product.title} />
            {gallery.length > 1 && (
              <span class="pointer-events-none hidden rounded-full border border-ink/20 bg-white/90 px-2 py-0.5 text-[10px] font-extrabold text-ink-700 backdrop-blur @3xs:inline-flex">
                {gallery.length} fotos
              </span>
            )}
          </div>
          {recent && product.discountPct > 0 && (
            <span class="sticker pointer-events-none absolute bottom-2.5 right-2.5" aria-label={`${product.discountPct}% de descuento`}>
              <span>
                <span class="block text-[1.05rem] font-extrabold tracking-tight">-{product.discountPct}%</span>
                <span class="block text-[0.55rem] font-black tracking-[0.12em]">OFF</span>
              </span>
            </span>
          )}
          <div class="absolute bottom-2.5 left-2.5 flex flex-col items-start gap-1.5">
            {hasVideo && (
              <button
                type="button"
                data-video-play={videoPayload}
                class="inline-flex items-center gap-1 rounded-full border-2 border-ink bg-ink px-2.5 py-1 text-[11px] font-extrabold text-white shadow-pop-xs transition hover:-translate-y-0.5 hover:bg-coral-500"
                aria-label={`Ver video demo de ${product.title}`}
              >
                <Icon name="play" class="icon-solid h-3 w-3 text-sun-300" />
                <span>Video</span>
                {product.videoDuration && <span class="tnum text-[10px] text-ink-200">{product.videoDuration}</span>}
              </button>
            )}
            {expiresIso && !hasVideo && (
              <span class="pointer-events-none inline-flex items-center gap-1 rounded-full border-2 border-ink bg-ink px-2 py-1 text-[11px] font-bold text-sun-300">
                <Icon name="clock" class="h-3.5 w-3.5" />
                <span class="tnum" data-countdown={expiresIso}>
                  {remaining}
                </span>
              </span>
            )}
          </div>
        </div>

        <div class="flex flex-1 flex-col p-3 @3xs:p-4 @lg:p-6">
          <div class="flex min-h-5 flex-wrap items-center gap-1.5">
            <button
              type="button"
              data-copy-url={codeUrl}
              title={`Copiar link directo /c/${shortCode}`}
              aria-label={`Código #${shortCode}, tocar para copiar enlace`}
              class="tnum inline-flex items-center rounded-full border border-ink/15 bg-ink-50 px-2 py-0.5 font-mono text-[10.5px] font-extrabold text-ink-600 transition hover:border-ink hover:bg-sun-100 hover:text-ink"
            >
              #{shortCode}
            </button>
            {audienceTags.map((slug, i) => {
              const aud = AUDIENCE_MAP.get(slug);
              if (!aud) return null;
              const v = audienceVisual(slug);
              return (
                <a
                  key={slug}
                  href={`/para/${slug}`}
                  class={`chip chip-soft !px-2 !py-0.5 !text-[10.5px] ${TONES[v.tone].soft} ${i > 0 ? 'hidden @3xs:inline-flex' : ''}`}
                >
                  <Icon name={v.icon} class="h-3 w-3" strokeWidth={2.4} />
                  {aud.shortName}
                </a>
              );
            })}
            {product.rating && (
              <span class="ml-auto inline-flex items-center gap-0.5 text-[11px] font-bold text-ink-600">
                <Icon name="star" class="icon-solid h-3.5 w-3.5 text-sun-500" />
                {product.rating.toFixed(1)}
                {product.reviewsCount > 0 && (
                  <span class="hidden font-medium text-ink-400 @3xs:inline">({product.reviewsCount})</span>
                )}
              </span>
            )}
          </div>

          <h3 class="mt-2 line-clamp-2 font-display text-[0.94rem] font-bold leading-snug text-ink @3xs:text-[1.05rem] @lg:text-2xl">
            <a href={productUrl} data-vt-link class="transition hover:text-coral-600">
              {product.title}
            </a>
          </h3>

          {note && (
            <p class="mt-2 flex items-start gap-1.5 rounded-xl bg-grape-50 px-2.5 py-1.5 text-[11.5px] font-semibold leading-snug text-grape-800">
              <Icon name="video" class="mt-px h-3.5 w-3.5" />
              <span>En el video: {note}</span>
            </p>
          )}

          <p class="mt-1.5 hidden text-[0.8rem] leading-relaxed text-ink-500 @3xs:line-clamp-2 @lg:line-clamp-3 @lg:text-[0.95rem]">
            {product.shortPitch}
          </p>

          {product.watchOut && (
            <p class="mt-2.5 hidden items-start gap-1.5 rounded-xl border border-sun-200 bg-sun-50 px-2.5 py-2 text-[11.5px] leading-snug text-sun-900 @md:flex">
              <Icon name="alert" class="mt-px h-3.5 w-3.5 text-sun-600" />
              <span>
                <strong class="font-bold">Ojo:</strong> {product.watchOut}
              </span>
            </p>
          )}

          <div class="mt-auto pt-3">
            <div class="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <span class="tnum font-display text-[1.25rem] font-extrabold tracking-tight text-ink @3xs:text-[1.45rem] @lg:text-[1.9rem]">
                {priceLabelFor(product)}
              </span>
              {savings > 0 && (
                <span class="tnum text-[11px] font-semibold text-ink-400 line-through">{formatClp(product.originalPriceClp!)}</span>
              )}
            </div>
            {savings > 0 && (
              <span class="tnum mt-0.5 inline-block rounded-md bg-mint-50 px-1.5 py-0.5 text-[10.5px] font-extrabold text-mint-700">
                Ahorras {formatClp(savings)}
              </span>
            )}
            <p class="mt-1 flex items-center gap-1 text-[10.5px] font-medium text-ink-400">
              <Icon name="refresh" class="h-3 w-3" strokeWidth={2.4} />
              {product.soldLabel ? `${product.soldLabel} · ` : ''}{recent ? 'Verificado' : 'Última lectura'} {checkedAgo}
            </p>

            <a
              href={targetUrl}
              target="_blank"
              rel="sponsored noopener noreferrer"
              data-track-click={trackPayload}
              class="cta-ml btn btn-coral btn-block mt-3 !gap-1.5 !px-2 !text-[0.78rem] @3xs:!text-sm @lg:!py-3.5 @lg:!text-base"
            >
              Ver en Mercado Libre
              <Icon name="external" class="hidden h-4 w-4 @3xs:block" strokeWidth={2.4} />
            </a>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Compartir ${product.title} (#${shortCode}) por WhatsApp`}
              class="mt-1.5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-mint-600/25 bg-mint-50/75 px-2.5 py-1.5 text-[11px] font-bold text-mint-800 transition hover:border-mint-600 hover:bg-mint-100"
            >
              <Icon name="whatsapp" class="h-3.5 w-3.5 text-mint-600" strokeWidth={2.2} />
              <span>WhatsApp</span>
            </a>
          </div>
        </div>
      </div>
    </article>
  );
}
