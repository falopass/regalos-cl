export type ScrapedReputation = 'green' | 'yellow' | 'orange' | 'red' | 'unknown';
export type ProductVideoType = 'youtube' | 'mp4' | 'tiktok';

export interface ScrapedDealItem {
  mlItemId: string;
  title: string;
  publicMlUrl: string;
  affiliateUrl?: string;
  imageUrl?: string;
  galleryImages?: string[];
  videoUrl?: string;
  videoThumbUrl?: string;
  videoTitle?: string;
  videoDuration?: string;
  videoType?: ProductVideoType;
  trendBadge?: string;
  trendScore?: number;
  soldLabel?: string;
  shortPitch?: string;
  watchOut?: string;
  priceClp: number;
  originalPriceClp?: number;
  discountPct: number;
  isFull: boolean;
  sellerReputation: ScrapedReputation;
  rating?: number;
  reviewsCount?: number;
  mlCategory?: string;
  commissionTier: number;
  isDeal: boolean;
  suggestedOccasions: string[];
  suggestedAudiences: string[];
}

export interface ParseResult {
  items: ScrapedDealItem[];
  blocked: boolean;
  blockReason?: string;
}

export interface MlTrendEntry {
  keyword: string;
  slug: string;
  bucket: 'growth' | 'revenue' | 'popular';
  rank: number;
  score: number;
  categoryId?: string;
  mlSearchUrl: string;
  images: string[];
}

export interface FalabellaProduct {
  id: string;
  title: string;
  brand?: string;
  priceClp: number;
  originalPriceClp?: number;
  discountPct: number;
  rating?: number;
  reviewsCount: number;
  images: string[];
  url: string;
}

export interface YouTubeVideoCandidate {
  videoId: string;
  url: string;
  thumbUrl: string;
  title: string;
  duration: string;
  durationSeconds: number;
  isShort: boolean;
}

const BLOCK_WALL_PATTERNS = [
  /suspicious-traffic-frontend/i,
  /gz-account-verification/i,
  /captcha\/wall\/web-risk-verification/i,
  /registrationType=negative_traffic/i,
  /Para continuar,\s*ingresa a\s*tu cuenta/i,
  /Estamos haciendo una revisi[oó]n de seguridad/i,
];

export function detectBlockWall(html: string): { blocked: boolean; reason?: string } {
  for (const re of BLOCK_WALL_PATTERNS) {
    if (re.test(html)) {
      return {
        blocked: true,
        reason: `Mercado Libre devolvió muro anti-bot (${re.source})`,
      };
    }
  }
  return { blocked: false };
}

export function extractMlItemId(input: string): string | null {
  const catalogMatch = input.match(/\/p\/(MLC\d{6,})/i);
  if (catalogMatch) return catalogMatch[1].toUpperCase();

  const itemMatch = input.match(/\b(MLC)-?(\d{6,})\b/i);
  if (itemMatch) return `MLC${itemMatch[2]}`;

  return null;
}

export function extractYouTubeId(input: string | null | undefined): string | null {
  if (!input) return null;
  const s = String(input).trim();
  const patterns = [
    /(?:youtube\.com\/watch\?[^#\s]*v=|youtu\.be\/|youtube\.com\/embed\/|youtube-nocookie\.com\/embed\/|youtube\.com\/shorts\/)([A-Za-z0-9_-]{11})/i,
    /^([A-Za-z0-9_-]{11})$/,
  ];
  for (const re of patterns) {
    const m = s.match(re);
    if (m?.[1]) return m[1];
  }
  return null;
}

export function upgradeMlImageUrl(url: string): string {
  const clean = decodeHtmlEntities(url).trim().replace(/^http:\/\//i, 'https://');
  if (!clean.includes('mlstatic.com')) return clean;
  // Upgrade small thumbnails (D_Q_NP_ / -R-<slug>.webp / -I.jpg / -V.webp / etc.) to full-resolution (-F / -O)
  return clean
    .replace(/\/D_Q_NP_(?:2X_)?/i, '/D_NQ_NP_2X_')
    .replace(/-(I|V|S|E|N|R|Q|T|G|L|B|C|W)(-[^/.]+)?\.(jpg|jpeg|webp)$/i, '-F$2.$3');
}

export function sameProductTitle(a: string, b: string): boolean {
  const normalize = (s: string) => s.normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim();
  return normalize(a) === normalize(b);
}

export function isHouseholdStaple(title: string): boolean {
  const normalized = title.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return /\b(panales|panal|pampers|huggies?|toallas? (?:de )?(?:papel|nova|humedas?)|papel (?:higienico|absorbente)|servilletas?|detergentes?|lavalozas?|suavizantes?|cloro|desinfectantes?|desodorantes?|creatin[ae]|fotoprotector|protector solar|arena sanitaria|alimento para (?:perros?|gatos?))\b/i.test(normalized);
}

export function parseClpNumber(raw: string | number | null | undefined): number {
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return Math.round(raw);
  }
  if (!raw) return 0;
  const cleaned = String(raw)
    .replace(/CLP/gi, '')
    .replace(/\$/g, '')
    .replace(/\s+/g, '')
    .replace(/\./g, '')
    .replace(/,\d+$/, '');
  const digits = cleaned.replace(/[^\d]/g, '');
  const parsed = Number.parseInt(digits, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

export function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/\s+/g, ' ')
    .trim();
}

export function stripHtmlTags(input: string): string {
  return decodeHtmlEntities(input.replace(/<[^>]+>/g, ' '));
}

export function estimateCommissionTier(categoryOrTitle: string): number {
  const s = categoryOrTitle.toLowerCase();
  if (/(alimento|bebida|supermercado|despensa|snack|café en grano|vino|cerveza)/.test(s)) {
    return 0;
  }
  if (
    /(celular|smartphone|iphone|notebook|computaci[oó]n|consola|playstation|ps5|xbox|nintendo|switch|videojuego|televisor|smart tv|electrodom[eé]stico|electr[oó]nica|audio|aud[ií]fono|auricular|parlante|c[aá]mara|tablet|ipad|kindle|alexa|echo|smartwatch|freidora|cafetera)/.test(
      s
    )
  ) {
    return 4;
  }
  return 8;
}

export function isEligibleAffiliateReputation(rep: ScrapedReputation): boolean {
  return rep !== 'orange' && rep !== 'red';
}

export function classifyGiftSuggestions(
  title: string,
  category = ''
): { occasions: string[]; audiences: string[] } {
  const text = `${title} ${category}`.toLowerCase();
  const occasions = new Set<string>(['navidad', 'cumpleanos']);
  const audiences = new Set<string>();

  if (/(beb[eé]|reci[eé]n nacido|pa[ñn]al|mamadera|mordedor|sonajero|gimnasio piano|silicona bpa|coche|cuna|cactus bailar[ií]n|espanta cuco)/.test(text)) {
    occasions.add('bautizo-baby-shower');
    audiences.add('bebes-0-2');
  }
  if (/(juguete|lego|bloques|magn[eé]tico|mu[ñn]eca|hot wheels|pista|pizarra|peluche|capibara|stitch|labubu|snoopy|scooter|did[aá]ctico|arte|pintar|plastilina|arena m[aá]gica|barbie|play-doh|cocina de juguete|karaoke|c[aá]mara instant[aá]nea infantil|cactus bailar[ií]n|squishy|taba|axolot|ajolote|guerreras?\s*k-?pop|derpy|disfraz|transformer|dinosaurio|slime|mini\s*brands|miniverse|jellykins|fuggler)/.test(text)) {
    occasions.add('dia-del-nino');
    occasions.add('regalo-sorpresa');
    audiences.add('ninos-3-5');
    audiences.add('ninos-6-8');
  }
  if (/(lego|juego de mesa|dobble|uno|catan|ajedrez|rob[oó]tica|ciencia|minecraft|pok[eé]mon|roblox|brainrot|tun\s*tun|tung\s*tung|sahur|tralalero|capuchina|patapim|capuchino\s*asesino|guerreras?\s*k-?pop|light\s*stick|baby\s*three|caja\s*sorpresa|blind\s*box|mr\s*beast|mrbeast|drift|control\s*remoto|squishy|taba|slime|mini\s*brands|harry potter|varita|mundial 2026|panini|patines|bicicleta|comic|manga|consola|nintendo|switch|retro|r36s|proyector astronauta|teclado musical|piano|scooter|c[aá]mara instant[aá]nea|labubu|capibara)/.test(text)) {
    occasions.add('dia-del-nino');
    occasions.add('regalo-sorpresa');
    audiences.add('ninos-6-8');
    audiences.add('ninos-9-12');
  }
  if (/(gamer|led|proyector astronauta|aud[ií]fono|auricular|redmi buds|parlante|jbl|mochila|skincare|medicube|smartwatch|teclado|mouse|nintendo|switch|playstation|ps5|consola|kindle|alexa|echo|labubu|capibara|stanley|harry potter|mundial 2026|calendario de adviento|squishy|taba|brainrot|sahur|tralalero|capuchina|roblox|pok[eé]mon|guerreras?\s*k-?pop|light\s*stick|baby\s*three|mr\s*beast|drift|mini\s*brands)/.test(text)) {
    audiences.add('adolescentes');
  }
  if (/(skincare|medicube|col[aá]geno|s[eé]rum|calendario de adviento|spa|perfume|cartera|bolso|maquillaje|joya|collar|pulsera|secador|cepillo secador|plancha de pelo|vaso t[eé]rmico|stanley|quencher|espejo|regalos? mujer|velas|kindle)/.test(text)) {
    occasions.add('dia-de-la-madre');
    audiences.add('mujeres');
    audiences.add('mama');
  }
  if (/(parrilla|parrillero|asado|herramienta|taladro|barba|afeitadora|billetera|termo|mate|reloj|smartwatch|deporte|ciclismo|mochila|gamer|playstation|ps5|mundial 2026|localizador gps|parlante|jbl|aud[ií]fono|casino|poker)/.test(text)) {
    occasions.add('dia-del-padre');
    audiences.add('hombres');
    audiences.add('papa');
  }
  if (/(taza|vaso|stanley|l[aá]mpara|proyector|prensa francesa|agenda|libreta|juego de mesa|dobble|velas|difusor|termo|aud[ií]fono|redmi buds|parlante|jbl|calendario de adviento|spa|capibara|labubu|localizador|pizarra)/.test(text)) {
    occasions.add('amigo-secreto');
    audiences.add('oficina-amigo-secreto');
  }
  if (/(mascota|gato|perro|fuente|bebedero|cocina|manta|almohada|hogar|cafetera|prensa francesa|alexa|echo|espejo|c[aá]mara seguridad|decoraci[oó]n|freidora)/.test(text)) {
    audiences.add('hogar-mascotas');
  }
  if (/(pareja|rom[aá]ntico|aniversario|cartas para pareja|masajeador|spa|velas|calendario de adviento)/.test(text)) {
    occasions.add('aniversario-pareja');
    audiences.add('pareja');
  }
  if (/(prensa francesa|cafetera|manta|kindle|juego de mesa|alexa|termo|masajeador|l[aá]mpara)/.test(text)) {
    audiences.add('abuelos');
  }

  if (audiences.size === 0) {
    audiences.add('mujeres');
    audiences.add('hombres');
    occasions.add('regalo-sorpresa');
  }

  return {
    occasions: Array.from(occasions),
    audiences: Array.from(audiences),
  };
}

function detectReputation(fragment: string): ScrapedReputation {
  if (/level_id["']?\s*:\s*["']?5_green|4_light_green|thermometer--green|reputaci[oó]n verde|MercadoL[ií]der/i.test(fragment)) {
    return 'green';
  }
  if (/level_id["']?\s*:\s*["']?3_yellow|thermometer--yellow|reputaci[oó]n amarilla/i.test(fragment)) {
    return 'yellow';
  }
  if (/level_id["']?\s*:\s*["']?2_orange|thermometer--orange/i.test(fragment)) {
    return 'orange';
  }
  if (/level_id["']?\s*:\s*["']?1_red|thermometer--red/i.test(fragment)) {
    return 'red';
  }
  return 'unknown';
}

function computeDiscount(priceClp: number, originalPriceClp?: number, explicitPct?: number): number {
  if (explicitPct && explicitPct > 0 && explicitPct < 99) {
    return Math.round(explicitPct);
  }
  if (originalPriceClp && originalPriceClp > priceClp && priceClp > 0) {
    return Math.round(((originalPriceClp - priceClp) / originalPriceClp) * 100);
  }
  return 0;
}

function extractVideoFromHtml(html: string): {
  videoUrl?: string;
  videoThumbUrl?: string;
  videoType?: ProductVideoType;
} {
  // 1. Direct MP4 / Mercado Libre Clip URL
  const mp4Match = html.match(/https?:\/\/[^\s"'<>\\]+\.mp4(?:\?[^\s"'<>\\]*)?/i);
  if (mp4Match?.[0]) {
    const clean = mp4Match[0].replace(/\\u002F/gi, '/');
    return { videoUrl: clean, videoType: 'mp4' };
  }

  // 2. Mercado Libre Clips or YouTube ID embedded in page JSON / iframe
  const ytEmbed =
    html.match(/https?:\/\/(?:www\.)?(?:youtube\.com\/embed\/|youtube-nocookie\.com\/embed\/|youtu\.be\/|youtube\.com\/watch\?v=)([A-Za-z0-9_-]{11})/i) ||
    html.match(/"youtube_id"\s*:\s*"([A-Za-z0-9_-]{11})"/i) ||
    html.match(/"video_id"\s*:\s*"([A-Za-z0-9_-]{11})"/i);

  if (ytEmbed?.[1]) {
    const id = ytEmbed[1];
    return {
      videoUrl: `https://www.youtube.com/watch?v=${id}`,
      videoThumbUrl: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      videoType: 'youtube',
    };
  }

  return {};
}

function dedupeImages(list: string[], max = 8): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of list) {
    if (!raw || typeof raw !== 'string') continue;
    const upgraded = upgradeMlImageUrl(raw);
    if (!upgraded.startsWith('http')) continue;
    if (/logo|sprite|icon|placeholder|avatar|badge|payment/i.test(upgraded)) continue;
    // Deduplicate same ML photo ID across different sizes
    const mlIdKey = upgraded.match(/(D_(?:NQ_NP_(?:2X_)?)?\d+-[A-Z]{3}\d+_\d+)/i)?.[1] || upgraded;
    if (seen.has(mlIdKey)) continue;
    seen.add(mlIdKey);
    out.push(upgraded);
    if (out.length >= max) break;
  }
  return out;
}

export function parseProductPageHtml(html: string, sourceUrl: string): ParseResult {
  const wall = detectBlockWall(html);
  if (wall.blocked) {
    return { items: [], blocked: true, blockReason: wall.reason };
  }

  let title = '';
  let imageUrl = '';
  const rawGallery: string[] = [];
  let priceClp = 0;
  let originalPriceClp: number | undefined;
  let rating: number | undefined;
  let reviewsCount: number | undefined;
  let mlCategory = '';
  let mlItemId = extractMlItemId(sourceUrl) || extractMlItemId(html);

  // 1. Parse JSON-LD Product block if present
  const ldBlocks = html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi);
  for (const match of ldBlocks) {
    try {
      const parsed = JSON.parse(match[1].trim());
      const nodes = Array.isArray(parsed) ? parsed : parsed['@graph'] || [parsed];
      for (const node of nodes) {
        if (!node || typeof node !== 'object') continue;
        if (node['@type'] === 'Product') {
          if (!title && typeof node.name === 'string') title = decodeHtmlEntities(node.name);
          if (typeof node.image === 'string') {
            if (!imageUrl) imageUrl = node.image;
            rawGallery.push(node.image);
          } else if (Array.isArray(node.image)) {
            for (const img of node.image) {
              if (typeof img === 'string') {
                if (!imageUrl) imageUrl = img;
                rawGallery.push(img);
              }
            }
          }
          const offers = Array.isArray(node.offers) ? node.offers[0] : node.offers;
          if (offers?.availability && /OutOfStock|SoldOut|Discontinued/i.test(offers.availability)) {
            return { items: [], blocked: false };
          }
          if (offers && !priceClp) {
            const amount = Number(offers.price);
            if (offers.priceCurrency === 'CLP' && Number.isSafeInteger(amount) && amount > 0) priceClp = amount;
          }
          if (node.aggregateRating) {
            const rv = Number(node.aggregateRating.ratingValue);
            const rc = Number(node.aggregateRating.ratingCount ?? node.aggregateRating.reviewCount);
            if (Number.isFinite(rv) && rv > 0) rating = rv;
            if (Number.isFinite(rc) && rc > 0) reviewsCount = rc;
          }
          if (!mlItemId && typeof node.sku === 'string') {
            mlItemId = extractMlItemId(node.sku);
          }
        }
        if (node['@type'] === 'BreadcrumbList' && Array.isArray(node.itemListElement)) {
          const firstCat = node.itemListElement[0]?.name || node.itemListElement[0]?.item?.name;
          if (typeof firstCat === 'string') mlCategory = decodeHtmlEntities(firstCat);
        }
      }
    } catch {
      // Ignore malformed JSON-LD blocks
    }
  }

  // 2. Fallback to OpenGraph / DOM tags + full gallery images
  if (!title) {
    const h1 = html.match(/<h1[^>]*class=["'][^"']*ui-pdp-title[^"']*["'][^>]*>([\s\S]*?)<\/h1>/i);
    const ogTitle = html.match(/<meta[^>]*property=["']og:title["'][^>]*content=["']([^"']+)["']/i);
    title = stripHtmlTags(h1?.[1] || ogTitle?.[1] || '');
  }
  const ogImg = html.match(/<meta[^>]*property=["']og:image["'][^>]*content=["']([^"']+)["']/i);
  if (ogImg?.[1]) {
    if (!imageUrl) imageUrl = ogImg[1];
    rawGallery.push(ogImg[1]);
  }

  // Extract gallery photos from data-zoom / ui-pdp-gallery / mlstatic product URLs
  for (const m of html.matchAll(/(?:data-zoom|data-src|src)=["'](https?:\/\/http2\.mlstatic\.com\/D_[^"']+\.(?:webp|jpg|jpeg))["']/gi)) {
    if (m[1]) rawGallery.push(m[1]);
  }
  const galleryImages = dedupeImages(rawGallery, 8);
  if (galleryImages.length > 0) {
    imageUrl = galleryImages[0];
  }

  // Avoid prices from unrelated recommendations, installments and banners.
  const priceSection = html.match(/class=["'][^"']*\bui-pdp-price["' ][\s\S]{0,10000}?ui-pdp-price__second-line/i)?.[0];
  const prevPriceMatch = priceSection?.match(
    /<s[^>]*class=["'][^"']*andes-money-amount--previous[^"']*["'][^>]*>[\s\S]*?<span[^>]*class=["'][^"']*andes-money-amount__fraction[^"']*["'][^>]*>([\d.,]+)<\/span>/i
  );
  if (prevPriceMatch?.[1]) {
    originalPriceClp = parseClpNumber(prevPriceMatch[1]);
  }

  if (!priceClp) {
    const currPriceMatch = html.match(
      /ui-pdp-price__second-line[\s\S]{0,1500}?<span[^>]*class=["'][^"']*andes-money-amount__fraction[^"']*["'][^>]*>([\d.,]+)<\/span>/i
    );
    priceClp = parseClpNumber(currPriceMatch?.[1]);
  }

  if (!title || priceClp <= 0 || !mlItemId) {
    return { items: [], blocked: false };
  }

  const soldMatch = html.match(/(\+\d[\d.,]*(?:\s*mil)?\s+vendidos?|m[aá]s\s+vendido)/i);
  const video = extractVideoFromHtml(html);

  const discountPct = computeDiscount(priceClp, originalPriceClp);
  const isFull = /env[ií]o\s*full|poly-shipping__full|ui-pdp-media__title[^>]*>[^<]*full|fulfillment/i.test(html);
  const sellerReputation = detectReputation(html);
  const commissionTier = estimateCommissionTier(`${mlCategory} ${title}`);
  const { occasions, audiences } = classifyGiftSuggestions(title, mlCategory);

  return {
    blocked: false,
    items: [
      {
        mlItemId,
        title: title.slice(0, 180),
        publicMlUrl: sourceUrl,
        imageUrl: imageUrl || undefined,
        galleryImages: galleryImages.length > 0 ? galleryImages : undefined,
        videoUrl: video.videoUrl,
        videoThumbUrl: video.videoThumbUrl,
        videoType: video.videoType,
        soldLabel: soldMatch?.[1] ? decodeHtmlEntities(soldMatch[1]) : undefined,
        priceClp,
        originalPriceClp: originalPriceClp && originalPriceClp > priceClp ? originalPriceClp : undefined,
        discountPct,
        isFull,
        sellerReputation,
        rating,
        reviewsCount,
        mlCategory: mlCategory || undefined,
        commissionTier,
        isDeal: discountPct >= 15,
        suggestedOccasions: occasions,
        suggestedAudiences: audiences,
      },
    ],
  };
}

export function parseListingPageHtml(html: string, sourceUrl: string): ParseResult {
  const wall = detectBlockWall(html);
  if (wall.blocked) {
    return { items: [], blocked: true, blockReason: wall.reason };
  }

  const itemsById = new Map<string, ScrapedDealItem>();

  // Strategy 1: Parse poly-card / promotion-item / ui-search-layout__item blocks
  const cardStarts = [...html.matchAll(/<(?:div|li)[^>]*class=["'][^"']*(?:poly-card|promotion-item|ui-search-layout__item)[^"']*["'][^>]*>/gi)];

  for (let i = 0; i < cardStarts.length; i++) {
    const startIdx = cardStarts[i].index ?? 0;
    const endIdx = i + 1 < cardStarts.length ? (cardStarts[i + 1].index ?? html.length) : Math.min(html.length, startIdx + 8000);
    const chunk = html.slice(startIdx, Math.min(endIdx, startIdx + 8000));

    const linkMatch = chunk.match(/href=["'](https?:\/\/[^"']*mercadolibre\.cl[^"']+)["']/i);
    if (!linkMatch?.[1]) continue;

    const cleanUrl = decodeHtmlEntities(linkMatch[1]).split('#')[0];
    const mlItemId = extractMlItemId(cleanUrl) || extractMlItemId(chunk);
    if (!mlItemId || itemsById.has(mlItemId)) continue;

    const titleMatch =
      chunk.match(/class=["'][^"']*(?:poly-component__title|promotion-item__title|ui-search-item__title)[^"']*["'][^>]*>([\s\S]*?)<\/(?:a|h2|h3|p|span)>/i) ||
      chunk.match(/<a[^>]*title=["']([^"']+)["']/i);
    const title = stripHtmlTags(titleMatch?.[1] || '');
    if (!title || title.length < 4) continue;

    const prevMatch = chunk.match(
      /<s[^>]*class=["'][^"']*andes-money-amount--previous[^"']*["'][^>]*>[\s\S]*?<span[^>]*class=["'][^"']*andes-money-amount__fraction[^"']*["'][^>]*>([\d.,]+)<\/span>/i
    );
    const originalPriceClp = prevMatch?.[1] ? parseClpNumber(prevMatch[1]) : undefined;

    // Remove previous price tag so we extract current price reliably
    const chunkWithoutPrev = prevMatch ? chunk.replace(prevMatch[0], '') : chunk;
    const currMatch = chunkWithoutPrev.match(
      /<span[^>]*class=["'][^"']*andes-money-amount__fraction[^"']*["'][^>]*>([\d.,]+)<\/span>/i
    );
    const priceClp = parseClpNumber(currMatch?.[1]);
    if (priceClp <= 0) continue;

    const discMatch = chunk.match(/(\d{1,2})\s*%\s*OFF/i);
    const discountPct = computeDiscount(priceClp, originalPriceClp, discMatch ? Number(discMatch[1]) : 0);

    const imgMatches = [...chunk.matchAll(/(?:data-src|src)=["'](https?:\/\/[^"']+mlstatic\.com[^"']+)["']/gi)].map((m) => m[1]);
    const galleryImages = dedupeImages(imgMatches, 4);
    const imageUrl = galleryImages[0];

    const ratingMatch = chunk.match(/class=["'][^"']*poly-reviews__rating[^"']*["'][^>]*>([\d.]+)<\/span>/i);
    const reviewsMatch = chunk.match(/class=["'][^"']*poly-reviews__total[^"']*["'][^>]*>\(?([\d.,]+)\)?<\/span>/i);
    const rankMatch = chunk.match(/(\d{1,2}[º°]\s*M[ÁA]S\s*VENDIDO)/i);
    const soldMatch = chunk.match(/(\+\d[\d.,]*(?:\s*mil)?\s+vendidos?)/i);

    const isFull = /full|poly-component__shipped-from|icon-full/i.test(chunk);
    const sellerReputation = detectReputation(chunk);
    const commissionTier = estimateCommissionTier(title);
    const { occasions, audiences } = classifyGiftSuggestions(title);

    itemsById.set(mlItemId, {
      mlItemId,
      title: title.slice(0, 180),
      publicMlUrl: cleanUrl,
      imageUrl,
      galleryImages: galleryImages.length > 0 ? galleryImages : undefined,
      trendBadge: rankMatch?.[1] ? decodeHtmlEntities(rankMatch[1]) : undefined,
      soldLabel: soldMatch?.[1] ? decodeHtmlEntities(soldMatch[1]) : undefined,
      priceClp,
      originalPriceClp: originalPriceClp && originalPriceClp > priceClp ? originalPriceClp : undefined,
      discountPct,
      isFull,
      sellerReputation,
      rating: ratingMatch ? Number(ratingMatch[1]) : undefined,
      reviewsCount: reviewsMatch ? parseClpNumber(reviewsMatch[1]) : undefined,
      commissionTier,
      isDeal: discountPct >= 15 || /ofertas/i.test(sourceUrl),
      suggestedOccasions: occasions,
      suggestedAudiences: audiences,
    });
  }

  // Strategy 2: If no cards matched, try single product page parser
  if (itemsById.size === 0) {
    return parseProductPageHtml(html, sourceUrl);
  }

  return {
    blocked: false,
    items: Array.from(itemsById.values()),
  };
}

function extractBalancedJson(source: string, startBraceIdx: number): string | null {
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = startBraceIdx; i < source.length; i++) {
    const ch = source[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }
    if (ch === '"') {
      inString = true;
    } else if (ch === '{') {
      depth++;
    } else if (ch === '}') {
      depth--;
      if (depth === 0) {
        return source.slice(startBraceIdx, i + 1);
      }
    }
  }
  return null;
}

function trendSlug(keyword: string): string {
  return keyword
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

/**
 * Parses official live Mercado Libre Chile Trends HTML (`https://tendencias.mercadolibre.cl/`).
 * Works directly on Cloudflare Workers & Node without browser rendering or auth.
 */
export function parseMlTendenciasHtml(html: string): MlTrendEntry[] {
  const m = html.match(/id=["']__NORDIC_RENDERING_CTX__["'][^>]*>([\s\S]*?)<\/script>/i);
  if (!m?.[1]) return [];
  const startIdx = m[1].indexOf('{');
  if (startIdx < 0) return [];
  const jsonStr = extractBalancedJson(m[1], startIdx);
  if (!jsonStr) return [];

  let parsed: Record<string, any>;
  try {
    parsed = JSON.parse(jsonStr);
  } catch {
    return [];
  }

  const pageProps = parsed?.appProps?.pageProps;
  if (!pageProps || typeof pageProps !== 'object') return [];

  const buckets: { key: string; bucket: 'growth' | 'revenue' | 'popular' }[] = [
    { key: 'increasedSearchGrowthTrends', bucket: 'growth' },
    { key: 'higherRevenueTrends', bucket: 'revenue' },
    { key: 'shortTailTrends', bucket: 'popular' },
  ];

  const seen = new Set<string>();
  const out: MlTrendEntry[] = [];

  for (const { key, bucket } of buckets) {
    const list = pageProps[key]?.trends;
    if (!Array.isArray(list)) continue;
    list.forEach((entry: Record<string, any>, idx: number) => {
      const keyword = typeof entry.keyword === 'string' ? entry.keyword.trim() : '';
      if (!keyword) return;
      const slug = trendSlug(keyword);
      if (!slug || seen.has(slug)) return;
      seen.add(slug);

      const url =
        typeof entry.url === 'string' && entry.url.startsWith('http')
          ? entry.url
          : `https://listado.mercadolibre.cl/${slug}`;
      const images = Array.isArray(entry.images)
        ? entry.images
            .filter((u: unknown): u is string => typeof u === 'string' && u.startsWith('http'))
            .map((u: string) => u.replace(/^http:\/\//i, 'https://'))
            .slice(0, 4)
        : [];

      out.push({
        keyword,
        slug,
        bucket,
        rank: idx + 1,
        score: Number.isFinite(Number(entry.filter_result)) ? Number(entry.filter_result) : 0,
        categoryId: typeof entry.previous_category_id === 'string' ? entry.previous_category_id : undefined,
        mlSearchUrl: url,
        images,
      });
    });
  }

  return out;
}

/**
 * Parses live Chilean retail search HTML (`falabella.com/falabella-cl/search?Ntt=...`)
 * for verified CLP prices, discounts, ratings, reviews, and high-res multi-angle gallery photos.
 */
export function parseFalabellaSearchHtml(html: string): FalabellaProduct[] {
  const m = html.match(/<script[^>]*id=["']__NEXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/i);
  if (!m?.[1]) return [];
  let data: Record<string, any>;
  try {
    data = JSON.parse(m[1]);
  } catch {
    return [];
  }

  const results = data?.props?.pageProps?.results;
  if (!Array.isArray(results)) return [];

  const out: FalabellaProduct[] = [];
  const seen = new Set<string>();

  for (const r of results) {
    if (!r || typeof r !== 'object') continue;
    const id = String(r.productId || r.skuId || '');
    const title = typeof r.displayName === 'string' ? decodeHtmlEntities(r.displayName) : '';
    if (!id || !title || seen.has(id)) continue;
    seen.add(id);

    const prices: Array<{ type?: string; crossed?: boolean; price?: string[] }> = Array.isArray(r.prices) ? r.prices : [];
    let currentPrice = 0;
    let normalPrice = 0;
    for (const p of prices) {
      const val = parseClpNumber(p.price?.[0]);
      if (val <= 0) continue;
      if (p.crossed || p.type === 'normalPrice') {
        if (val > normalPrice) normalPrice = val;
      } else if (p.type === 'eventPrice' || p.type === 'internetPrice') {
        if (currentPrice === 0 || val < currentPrice) currentPrice = val;
      } else if (currentPrice === 0) {
        currentPrice = val;
      }
    }
    if (currentPrice === 0 && normalPrice > 0) currentPrice = normalPrice;
    if (currentPrice < 1000 || currentPrice > 3500000) continue;

    const orig = normalPrice > currentPrice ? normalPrice : undefined;
    const discountPct = computeDiscount(currentPrice, orig);

    const images = Array.isArray(r.mediaUrls)
      ? r.mediaUrls
          .filter((u: unknown): u is string => typeof u === 'string' && u.startsWith('http'))
          .slice(0, 6)
      : [];
    if (images.length === 0) continue;

    const ratingRaw = Number(r.rating);
    const rating = Number.isFinite(ratingRaw) && ratingRaw > 0 && ratingRaw <= 5 ? Math.round(ratingRaw * 10) / 10 : undefined;
    const reviewsCount = Number.isFinite(Number(r.totalReviews)) ? Math.max(0, Math.round(Number(r.totalReviews))) : 0;

    out.push({
      id,
      title: title.slice(0, 180),
      brand: typeof r.brand === 'string' ? r.brand.trim() : undefined,
      priceClp: currentPrice,
      originalPriceClp: orig,
      discountPct,
      rating,
      reviewsCount,
      images,
      url: typeof r.url === 'string' ? r.url : '',
    });
  }

  return out;
}

function parseDurationSeconds(text: string): number {
  const parts = text
    .trim()
    .split(':')
    .map((n) => Number.parseInt(n, 10));
  if (parts.some((n) => !Number.isFinite(n))) return 0;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return 0;
}

/**
 * Parses YouTube search results HTML (`ytInitialData`) to find real product unboxing / review / Shorts videos.
 */
export function parseYouTubeSearchHtml(html: string): YouTubeVideoCandidate[] {
  const marker = html.indexOf('var ytInitialData =');
  const altMarker = marker < 0 ? html.indexOf('ytInitialData =') : marker;
  if (altMarker < 0) return [];
  const braceIdx = html.indexOf('{', altMarker);
  if (braceIdx < 0) return [];
  const jsonStr = extractBalancedJson(html, braceIdx);
  if (!jsonStr) return [];

  let data: unknown;
  try {
    data = JSON.parse(jsonStr);
  } catch {
    return [];
  }

  const seen = new Set<string>();
  const out: YouTubeVideoCandidate[] = [];

  const walk = (node: unknown) => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      for (const item of node) walk(item);
      return;
    }
    const obj = node as Record<string, any>;
    if (obj.videoRenderer && typeof obj.videoRenderer === 'object') {
      const vr = obj.videoRenderer;
      const videoId = typeof vr.videoId === 'string' ? vr.videoId : '';
      if (videoId && videoId.length === 11 && !seen.has(videoId)) {
        const title = Array.isArray(vr.title?.runs)
          ? vr.title.runs.map((r: any) => String(r?.text || '')).join('').trim()
          : '';
        const duration = typeof vr.lengthText?.simpleText === 'string' ? vr.lengthText.simpleText.trim() : '';
        const durationSeconds = parseDurationSeconds(duration);
        if (title && durationSeconds > 0) {
          seen.add(videoId);
          out.push({
            videoId,
            url: `https://www.youtube.com/watch?v=${videoId}`,
            thumbUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
            title: title.slice(0, 140),
            duration,
            durationSeconds,
            isShort: durationSeconds <= 65,
          });
        }
      }
    }
    if (obj.reelItemRenderer && typeof obj.reelItemRenderer === 'object') {
      const rr = obj.reelItemRenderer;
      const videoId = typeof rr.videoId === 'string' ? rr.videoId : '';
      if (videoId && videoId.length === 11 && !seen.has(videoId)) {
        const title = typeof rr.headline?.simpleText === 'string' ? rr.headline.simpleText.trim() : '';
        if (title) {
          seen.add(videoId);
          out.push({
            videoId,
            url: `https://www.youtube.com/watch?v=${videoId}`,
            thumbUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
            title: title.slice(0, 140),
            duration: '0:45',
            durationSeconds: 45,
            isShort: true,
          });
        }
      }
    }
    for (const val of Object.values(obj)) {
      walk(val);
    }
  };

  walk(data);
  return out;
}
