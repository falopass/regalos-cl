import { describe, it, expect } from 'vitest';
import {
  classifyGiftSuggestions,
  detectBlockWall,
  estimateCommissionTier,
  extractMlItemId,
  isEligibleAffiliateReputation,
  parseClpNumber,
  parseFalabellaSearchHtml,
  parseListingPageHtml,
  parseMlTendenciasHtml,
  parseProductPageHtml,
  parseYouTubeSearchHtml,
} from '../src/parser';
import { buildBookmarkletCode } from '../src/bookmarklet';
import {
  CURATED_CHILE_TREND_SEEDS,
  isGiftableTrendKeyword,
  mergeLiveTrendsWithSeeds,
  stableTrendItemId,
} from '../src/trends';
import {
  applyAffiliateFallback,
  classifyAffiliateUrl,
  isEligibleProductUrlForLinkbuilder,
  isVerifiedAffiliateUrl,
  resolveOutboundProductUrl,
} from '../../../src/lib/affiliate';

describe('Mercado Libre Chile Scraper Parser', () => {
  it('detects Mercado Libre suspicious-traffic-frontend block wall', () => {
    const blockedHtml = `<!DOCTYPE html><html lang="es-CL" data-assets-prefix="https://http2.mlstatic.com/frontend-assets/suspicious-traffic-frontend/"><head><title>Mercado Libre</title></head><body>Para continuar, ingresa a tu cuenta</body></html>`;
    const wall = detectBlockWall(blockedHtml);
    expect(wall.blocked).toBe(true);
    expect(parseListingPageHtml(blockedHtml, 'https://www.mercadolibre.cl/ofertas').blocked).toBe(true);
  });

  it('extracts MLC IDs and CLP integers accurately', () => {
    expect(extractMlItemId('https://www.mercadolibre.cl/set-lego/p/MLC19738742')).toBe('MLC19738742');
    expect(extractMlItemId('https://articulo.mercadolibre.cl/MLC-2410000123-juguete-_JM')).toBe('MLC2410000123');
    expect(parseClpNumber('$ 24.990')).toBe(24990);
    expect(parseClpNumber('14.990')).toBe(14990);
  });

  it('parses Mercado Libre Chile poly-card listing HTML', () => {
    const html = `
      <html><body>
        <ol class="ui-search-layout">
          <li class="ui-search-layout__item">
            <div class="poly-card">
              <img data-src="https://http2.mlstatic.com/D_NQ_NP_12345-MLC.webp" alt="Bloques" />
              <a class="poly-component__title" href="https://www.mercadolibre.cl/bloques-magneticos/p/MLC28001122#search">
                Set 64 Bloques Magnéticos de Construcción para Niños
              </a>
              <s class="andes-money-amount andes-money-amount--previous">
                <span class="andes-money-amount__fraction">24.990</span>
              </s>
              <span class="andes-money-amount__fraction">14.990</span>
              <span class="andes-money-amount__discount">40% OFF</span>
              <span class="poly-component__shipped-from">Envío Full</span>
              <span class="poly-reviews__rating">4.8</span>
              <span class="poly-reviews__total">(312)</span>
            </div>
          </li>
          <li class="ui-search-layout__item">
            <div class="poly-card">
              <img src="https://http2.mlstatic.com/D_NQ_NP_99999-MLC.webp" alt="Parlante" />
              <a class="poly-component__title" href="https://articulo.mercadolibre.cl/MLC-28009988-parlante-bluetooth-_JM">
                Parlante Bluetooth Portátil Resistente al Agua
              </a>
              <span class="andes-money-amount__fraction">32.990</span>
              <span class="thermometer--green">MercadoLíder</span>
            </div>
          </li>
        </ol>
      </body></html>
    `;

    const res = parseListingPageHtml(html, 'https://www.mercadolibre.cl/ofertas');
    expect(res.blocked).toBe(false);
    expect(res.items).toHaveLength(2);

    const first = res.items[0];
    expect(first.mlItemId).toBe('MLC28001122');
    expect(first.priceClp).toBe(14990);
    expect(first.originalPriceClp).toBe(24990);
    expect(first.discountPct).toBe(40);
    expect(first.isFull).toBe(true);
    expect(first.rating).toBe(4.8);
    expect(first.reviewsCount).toBe(312);
    expect(first.commissionTier).toBe(8);
    expect(first.suggestedAudiences).toContain('ninos-3-5');

    const second = res.items[1];
    expect(second.mlItemId).toBe('MLC28009988');
    expect(second.priceClp).toBe(32990);
    expect(second.commissionTier).toBe(4);
    expect(second.sellerReputation).toBe('green');
  });

  it('parses individual product page JSON-LD and seller reputation', () => {
    const html = `
      <html><head>
        <script type="application/ld+json">
          {
            "@context": "https://schema.org",
            "@type": "Product",
            "name": "Gimnasio Piano Pataditas para Bebé",
            "sku": "MLC33112244",
            "image": "https://http2.mlstatic.com/D_NQ_NP_bebe.webp",
            "offers": { "@type": "Offer", "price": 21990, "priceCurrency": "CLP" },
            "aggregateRating": { "@type": "AggregateRating", "ratingValue": 4.9, "ratingCount": 145 }
          }
        </script>
      </head>
      <body>
        <s class="andes-money-amount--previous"><span class="andes-money-amount__fraction">34.990</span></s>
        <div>Envío Full · "level_id":"5_green"</div>
      </body></html>
    `;

    const res = parseProductPageHtml(html, 'https://www.mercadolibre.cl/p/MLC33112244');
    expect(res.blocked).toBe(false);
    expect(res.items).toHaveLength(1);
    expect(res.items[0].mlItemId).toBe('MLC33112244');
    expect(res.items[0].priceClp).toBe(21990);
    expect(res.items[0].originalPriceClp).toBe(34990);
    expect(res.items[0].discountPct).toBe(37);
    expect(res.items[0].sellerReputation).toBe('green');
    expect(res.items[0].isFull).toBe(true);
    expect(res.items[0].suggestedOccasions).toContain('bautizo-baby-shower');
    expect(res.items[0].suggestedAudiences).toContain('bebes-0-2');
  });

  it('evaluates commission tiers, reputation eligibility and bookmarklet output', () => {
    expect(estimateCommissionTier('Juegos y Juguetes LEGO')).toBe(8);
    expect(estimateCommissionTier('Celulares y Telefonía Smartphone')).toBe(4);
    expect(estimateCommissionTier('Alimentos y Bebidas Supermercado')).toBe(0);

    expect(isEligibleAffiliateReputation('green')).toBe(true);
    expect(isEligibleAffiliateReputation('yellow')).toBe(true);
    expect(isEligibleAffiliateReputation('orange')).toBe(false);
    expect(isEligibleAffiliateReputation('red')).toBe(false);

    const sugg = classifyGiftSuggestions('Set Parrillero Acero para Asado');
    expect(sugg.occasions).toContain('dia-del-padre');
    expect(sugg.audiences).toContain('papa');

    const bm = buildBookmarkletCode('https://regalojusto.cl', 'tok_123');
    expect(bm.startsWith('javascript:')).toBe(true);
    expect(bm).toContain('https://regalojusto.cl/api/admin/ingest');
    expect(bm).toContain('tok_123');
  });

  it('extracts full gallery images, videos and sold badges from ML product HTML', () => {
    const html = `
      <html><head>
        <script type="application/ld+json">
          {
            "@type": "Product",
            "name": "Peluche Capibara Mochila Tortuga 35cm",
            "sku": "MLC44556677",
            "image": [
              "https://http2.mlstatic.com/D_NQ_NP_111111-MLC100_01-I.webp",
              "https://http2.mlstatic.com/D_NQ_NP_222222-MLC100_02-V.webp"
            ],
            "offers": { "@type": "Offer", "price": 12990 }
          }
        </script>
      </head>
      <body>
        <img data-zoom="https://http2.mlstatic.com/D_NQ_NP_333333-MLC100_03-O.webp" />
        <iframe src="https://www.youtube.com/embed/dQw4w9WgXcQ"></iframe>
        <span>+1000 vendidos</span>
      </body></html>
    `;
    const res = parseProductPageHtml(html, 'https://www.mercadolibre.cl/p/MLC44556677');
    expect(res.items).toHaveLength(1);
    const p = res.items[0];
    expect(p.galleryImages?.length).toBe(3);
    expect(p.galleryImages?.[0]).toContain('-O.webp');
    expect(p.videoUrl).toBe('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
    expect(p.videoType).toBe('youtube');
    expect(p.soldLabel).toContain('+1000 vendidos');
  });

  it('parses tendencias.mercadolibre.cl __NORDIC_RENDERING_CTX__, Falabella __NEXT_DATA__ and YouTube ytInitialData', () => {
    const mlTrendsHtml = `
      <script id="__NORDIC_RENDERING_CTX__">window.__CTX__ = ${JSON.stringify({
        appProps: {
          pageProps: {
            increasedSearchGrowthTrends: {
              trends: [
                {
                  keyword: 'calendario de adviento',
                  url: 'https://listado.mercadolibre.cl/calendario-de-adviento',
                  filter_result: 333,
                  previous_category_id: 'MLC1246',
                  images: ['https://http2.mlstatic.com/D_111-O.webp', 'https://http2.mlstatic.com/D_222-O.webp'],
                },
              ],
            },
            higherRevenueTrends: {
              trends: [
                {
                  keyword: 'album del mundial 2026',
                  url: 'https://listado.mercadolibre.cl/album-del-mundial-2026',
                  filter_result: 99,
                  images: ['https://http2.mlstatic.com/D_333-O.webp'],
                },
              ],
            },
          },
        },
      })};</script>
    `;
    const trends = parseMlTendenciasHtml(mlTrendsHtml);
    expect(trends).toHaveLength(2);
    expect(trends[0].keyword).toBe('calendario de adviento');
    expect(trends[0].bucket).toBe('growth');
    expect(trends[0].score).toBe(333);
    expect(trends[0].images).toHaveLength(2);

    const falaHtml = `<script id="__NEXT_DATA__" type="application/json">${JSON.stringify({
      props: {
        pageProps: {
          results: [
            {
              productId: '123456',
              displayName: 'Bloques Magneticos Minecraft 100 Piezas',
              brand: 'MagBlock',
              rating: 4.8,
              totalReviews: 42,
              prices: [
                { type: 'eventPrice', price: ['19.990'] },
                { type: 'normalPrice', crossed: true, price: ['29.990'] },
              ],
              mediaUrls: [
                'https://media.falabella.com/falabellaCL/123456_1/public',
                'https://media.falabella.com/falabellaCL/123456_2/public',
              ],
            },
          ],
        },
      },
    })}</script>`;
    const fala = parseFalabellaSearchHtml(falaHtml);
    expect(fala).toHaveLength(1);
    expect(fala[0].priceClp).toBe(19990);
    expect(fala[0].originalPriceClp).toBe(29990);
    expect(fala[0].discountPct).toBe(33);
    expect(fala[0].images).toHaveLength(2);

    const ytHtml = `var ytInitialData = ${JSON.stringify({
      contents: {
        videoRenderer: {
          videoId: 'abc123XYZ99',
          title: { runs: [{ text: 'Unboxing Bloques Magnéticos Minecraft Español' }] },
          lengthText: { simpleText: '4:15' },
        },
      },
    })};`;
    const yt = parseYouTubeSearchHtml(ytHtml);
    expect(yt).toHaveLength(1);
    expect(yt[0].videoId).toBe('abc123XYZ99');
    expect(yt[0].durationSeconds).toBe(255);
  });

  it('scales catalog discovery with 70+ gift seeds, live ML trend expansion and existing-ID deduplication', () => {
    expect(CURATED_CHILE_TREND_SEEDS.length).toBeGreaterThanOrEqual(70);
    expect(isGiftableTrendKeyword('peluche labubu')).toBe(true);
    expect(isGiftableTrendKeyword('perfume arabe lataffa')).toBe(true);
    expect(isGiftableTrendKeyword('neumaticos aro 16')).toBe(false);
    expect(isGiftableTrendKeyword('cemento melon 25 kg')).toBe(false);

    expect(stableTrendItemId('peluche capibara', 0)).toBe('TRENDPELUCHECAPIBARA');
    expect(stableTrendItemId('peluche capibara', 1)).toBe('TRENDPELUCHECAPIBARAV2');

    const liveTrends = [
      {
        keyword: 'labubu original',
        slug: 'labubu-original',
        bucket: 'growth' as const,
        rank: 1,
        score: 240,
        mlSearchUrl: 'https://listado.mercadolibre.cl/labubu-original',
        images: ['https://http2.mlstatic.com/D_111-O.webp'],
      },
      {
        keyword: 'neumaticos aro 15',
        slug: 'neumaticos-aro-15',
        bucket: 'growth' as const,
        rank: 2,
        score: 180,
        mlSearchUrl: 'https://listado.mercadolibre.cl/neumaticos-aro-15',
        images: [],
      },
    ];

    const merged = mergeLiveTrendsWithSeeds(liveTrends, 100);
    expect(merged.some((t) => t.keyword === 'labubu original')).toBe(true);
    expect(merged.some((t) => t.keyword === 'neumaticos aro 15')).toBe(false);

    const existing = new Set([stableTrendItemId('labubu original', 0), stableTrendItemId('peluche capibara', 0)]);
    const freshOnly = mergeLiveTrendsWithSeeds(liveTrends, 100, { existingMlItemIds: existing });
    expect(freshOnly.some((t) => t.keyword === 'labubu original')).toBe(false);
    expect(freshOnly.some((t) => t.keyword === 'peluche capibara')).toBe(false);
  });

  it('classifies Mercado Libre affiliate URLs, checks Linkbuilder eligibility and resolves outbound fallback safely', () => {
    expect(classifyAffiliateUrl('https://mercadolibre.cl/sec/2XyZ123')).toBe('short_official');
    expect(classifyAffiliateUrl('https://meli.la/1AbCdEf')).toBe('short_official');
    expect(classifyAffiliateUrl('https://www.mercadolibre.cl/social/diego.regalos')).toBe('social_list');
    expect(
      classifyAffiliateUrl('https://www.mercadolibre.cl/p/MLC12345678?matt_word=diego&matt_tool=998877')
    ).toBe('tagged_params');
    expect(classifyAffiliateUrl('https://listado.mercadolibre.cl/peluche-capibara')).toBe('normal');
    expect(classifyAffiliateUrl('https://www.mercadolibre.cl/p/MLC12345678')).toBe('normal');
    expect(classifyAffiliateUrl('https://bit.ly/prohibido')).toBe('invalid');

    expect(isVerifiedAffiliateUrl('https://meli.la/1AbCdEf')).toBe(true);
    expect(isVerifiedAffiliateUrl('https://listado.mercadolibre.cl/peluche-capibara')).toBe(false);

    expect(isEligibleProductUrlForLinkbuilder('https://www.mercadolibre.cl/p/MLC19738742')).toBe(true);
    expect(isEligibleProductUrlForLinkbuilder('https://articulo.mercadolibre.cl/MLC-2410000123-juguete-_JM')).toBe(true);
    expect(isEligibleProductUrlForLinkbuilder('https://listado.mercadolibre.cl/peluche-capibara')).toBe(false);

    const fallback = applyAffiliateFallback('https://www.mercadolibre.cl/p/MLC19738742', {
      mattWord: 'diego_cl',
      mattTool: '887766',
    });
    expect(fallback).toContain('matt_word=diego_cl');
    expect(fallback).toContain('matt_tool=887766');
    expect(fallback).toContain('forceInApp=true');

    // Verified /sec/ affiliate link ALWAYS takes precedence over fallback
    expect(
      resolveOutboundProductUrl(
        {
          publicMlUrl: 'https://www.mercadolibre.cl/p/MLC19738742',
          affiliateUrl: 'https://mercadolibre.cl/sec/MyOfficialLink',
        },
        { affiliateAutoFallback: true, affiliateMattWord: 'diego_cl', affiliateMattTool: '887766' }
      )
    ).toBe('https://mercadolibre.cl/sec/MyOfficialLink');

    // Bookmarklet supports Linkbuilder extraction mode too
    const bm = buildBookmarkletCode('https://regalojusto.cl', 'tok_123');
    expect(bm).toContain('/afiliados');
    expect(bm).toContain('meli');
  });
});
