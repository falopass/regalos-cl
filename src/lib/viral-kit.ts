export type ViralMode = 'brainrot' | 'gadget' | 'regalo' | 'oferta';

export interface ShortCodeInput {
  id: string;
  mlItemId?: string | null;
  slug?: string;
}

export interface ViralProductInput extends ShortCodeInput {
  title: string;
  shortPitch?: string | null;
  watchOut?: string | null;
  priceClp: number;
  originalPriceClp?: number | null;
  discountPct?: number | null;
  isFull?: number | boolean | null;
  trendBadge?: string | null;
  mlCategory?: string | null;
  audiences?: string[];
  audiencesJson?: string | null;
  occasions?: string[];
  occasionsJson?: string | null;
  imageUrl?: string | null;
  galleryImages?: string[];
  galleryJson?: string | null;
}

export interface ViralScriptBeat {
  time: string;
  visual: string;
  voice: string;
  sfx: string;
}

export interface ViralKitResult {
  mode: ViralMode;
  modeLabel: string;
  shortCode: string;
  shareUrl: string;
  whatsappUrl: string;
  hook: string;
  scriptSegments: ViralScriptBeat[];
  script: string;
  aiVideoPrompts: [string, string, string];
  aiVideoPromptTitles: [string, string, string];
  caption: string;
  pinnedComment: string;
}

export const VIRAL_MODES: ReadonlyArray<{
  id: ViralMode;
  label: string;
  shortLabel: string;
  tagline: string;
}> = [
  {
    id: 'brainrot',
    label: 'Brainrot Niños',
    shortLabel: 'Brainrot',
    tagline: 'Ritmo caótico, colores explosivos y gancho viral infantil',
  },
  {
    id: 'gadget',
    label: 'Gadget Wow',
    shortLabel: 'Gadget',
    tagline: 'Efecto "no sabía que necesitaba esto" tech y hogar',
  },
  {
    id: 'regalo',
    label: 'Regalo Top',
    shortLabel: 'Regalo',
    tagline: 'Regalo seguro, emoción instantánea y cero enredos',
  },
  {
    id: 'oferta',
    label: 'Alerta Oferta',
    shortLabel: 'Oferta',
    tagline: 'Urgencia real por bajón de precio en Mercado Libre Chile',
  },
];

const MODE_LABELS: Record<ViralMode, string> = {
  brainrot: 'Brainrot Niños',
  gadget: 'Gadget Wow',
  regalo: 'Regalo Top',
  oferta: 'Alerta Oferta',
};

const KID_AUDIENCE_SLUGS = new Set(['bebes-0-2', 'ninos-3-5', 'ninos-6-8', 'ninos-9-12']);

const KIDS_TOY_RE =
  /juguete|lego|peluche|capibara|labubu|squishy|slime|muñec|munec|bloques|magn[eé]tic|dinosaur|pok[eé]mon|minecraft|roblox|barbie|hot wheels|nerf|scooter|pat[ií]n|did[aá]ctic|infantil|niñ[oa]|nin[oa]|juego de mesa|funko|brainrot|tralalero|tung|pizarra|plasti|rompecabezas|puzzle|control remoto|pistola de agua|burbuja/i;

const GADGET_TECH_HOME_RE =
  /aud[ií]fon|auricular|parlante|bluetooth|smart|led|proyector|port[aá]til|cargador|power\s?bank|usb|gamer|teclado|mouse|webcam|micr[oó]fono|c[aá]mara|cafetera|freidora|air\s?fryer|aspiradora|licuadora|termo|stanley|hervidor|humidificador|l[aá]mpara|herramienta|taladro|organizador|cocina|masajeador|dron|reloj|watch|tablet|consola|electro|gadget|tech|hogar|mini\s|inal[aá]mbric|limpiador/i;

const BEAUTY_GIFT_RE =
  /skincare|serum|s[eé]rum|crema|perfume|maquillaje|medicube|col[aá]geno|joya|collar|pulsera|cartera|bolso|vela|spa|belleza|estuche|set de regalo|pareja/i;

function formatClpAmount(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return '$' + safe.toLocaleString('es-CL');
}

function fnv1a32(seed: string): number {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function cleanSiteBase(siteUrl: string): string {
  const trimmed = (siteUrl || '').trim().replace(/\/+$/, '');
  return trimmed || 'https://loquieroya.cl';
}

function parseList(arr?: string[], json?: string | null): string[] {
  if (Array.isArray(arr) && arr.length > 0) {
    return arr.filter((v): v is string => typeof v === 'string' && v.trim().length > 0);
  }
  if (!json) return [];
  try {
    const parsed = JSON.parse(json);
    return Array.isArray(parsed)
      ? parsed.filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
      : [];
  } catch {
    return [];
  }
}

function shortenTitle(title: string, maxLen = 58): string {
  const cleaned = title.replace(/\s+/g, ' ').trim();
  if (cleaned.length <= maxLen) return cleaned;
  const cut = cleaned.slice(0, maxLen - 1);
  const lastSpace = cut.lastIndexOf(' ');
  return (lastSpace > 24 ? cut.slice(0, lastSpace) : cut).trim() + '…';
}

function effectiveDiscountPct(product: ViralProductInput): number {
  if (typeof product.discountPct === 'number' && product.discountPct > 0) {
    return Math.round(product.discountPct);
  }
  if (
    typeof product.originalPriceClp === 'number' &&
    product.originalPriceClp > product.priceClp &&
    product.priceClp > 0
  ) {
    return Math.round(((product.originalPriceClp - product.priceClp) / product.originalPriceClp) * 100);
  }
  return 0;
}

function effectiveSavingsClp(product: ViralProductInput): number {
  if (typeof product.originalPriceClp === 'number' && product.originalPriceClp > product.priceClp) {
    return Math.round(product.originalPriceClp - product.priceClp);
  }
  return 0;
}

function isFullShipping(product: ViralProductInput): boolean {
  return product.isFull === 1 || product.isFull === true;
}

function describeAudienceForCopy(audiences: string[]): string {
  if (audiences.includes('bebes-0-2')) return 'guaguas y papás';
  if (audiences.includes('ninos-3-5')) return 'niños de 3 a 5 años';
  if (audiences.includes('ninos-6-8')) return 'niños de 6 a 8 años';
  if (audiences.includes('ninos-9-12')) return 'niños de 9 a 12 años';
  if (audiences.includes('adolescentes')) return 'adolescentes';
  if (audiences.includes('mama')) return 'mamá';
  if (audiences.includes('papa')) return 'papá';
  if (audiences.includes('pareja')) return 'tu pareja';
  if (audiences.includes('abuelos')) return 'los abuelos';
  if (audiences.includes('oficina-amigo-secreto')) return 'el amigo secreto o la pega';
  if (audiences.includes('hogar-mascotas')) return 'la casa o tu mascota';
  if (audiences.includes('mujeres')) return 'regalarle a ella';
  if (audiences.includes('hombres')) return 'regalarle a él';
  return 'regalar sin fallar';
}

export function isValidViralMode(value: string | null | undefined): value is ViralMode {
  return value === 'brainrot' || value === 'gadget' || value === 'regalo' || value === 'oferta';
}

export function getProductShortCode(input: ShortCodeInput): string {
  const mlId = (input.mlItemId || '').trim();
  if (mlId && !/^TREND/i.test(mlId)) {
    const trailingDigits = mlId.match(/(\d{4,})$/);
    if (trailingDigits) {
      return trailingDigits[1].slice(-4);
    }
  }
  const seed = (input.id || input.slug || mlId || 'product').trim();
  const num = 1000 + (fnv1a32(seed) % 9000);
  return String(num);
}

export function normalizeShortCodeQuery(raw: string): string | null {
  const trimmed = (raw || '').trim();
  if (!trimmed) return null;

  const explicit = trimmed.match(/^(?:\/c\/|(?:c[oó]digo|code|cod)\.?\s*#?\s*|#\s*)(\d{1,6})$/i);
  if (explicit) {
    return explicit[1];
  }

  const digitsOnly = trimmed.match(/^(\d{3,6})$/);
  if (digitsOnly) {
    return digitsOnly[1];
  }

  return null;
}

export function matchesProductShortCode(product: ShortCodeInput, normalizedCode: string): boolean {
  const clean = (normalizedCode || '').replace(/^#/, '').trim();
  if (!clean || !/^\d{1,6}$/.test(clean)) return false;

  const productCode = getProductShortCode(product);
  if (productCode === clean) return true;
  if (clean.length < 4 && productCode === clean.padStart(4, '0')) return true;
  if (clean.length > 4 && productCode === clean.slice(-4)) return true;
  return false;
}

export function buildProductCodeUrl(product: ShortCodeInput, siteUrl: string): string {
  const code = getProductShortCode(product);
  return `${cleanSiteBase(siteUrl)}/c/${code}`;
}

export function buildWhatsAppShareUrl(
  product: Pick<ViralProductInput, 'id' | 'mlItemId' | 'slug' | 'title' | 'priceClp'>,
  siteUrl: string
): string {
  const code = getProductShortCode(product);
  const shareUrl = buildProductCodeUrl(product, siteUrl);
  const msg = `Mira esto en LoQuieroYA CL (#${code}): ${product.title} a ${formatClpAmount(product.priceClp)} (envío rápido en Mercado Libre) 👉 ${shareUrl}`;
  return `https://wa.me/?text=${encodeURIComponent(msg)}`;
}

export function extractProductGallery(
  product: Pick<ViralProductInput, 'imageUrl' | 'galleryImages' | 'galleryJson'>,
  siteUrl?: string
): string[] {
  const rawList: string[] = [];
  if (product.imageUrl && typeof product.imageUrl === 'string') {
    rawList.push(product.imageUrl.trim());
  }
  const fromGallery = parseList(product.galleryImages, product.galleryJson);
  for (const url of fromGallery) {
    const trimmed = url.trim();
    if (trimmed && !rawList.includes(trimmed)) {
      rawList.push(trimmed);
    }
  }

  const realPhotos = rawList.filter((u) => !u.startsWith('/img/card/'));
  const selected = (realPhotos.length > 0 ? realPhotos : rawList).slice(0, 8);
  if (!siteUrl) return selected;

  const base = cleanSiteBase(siteUrl);
  return selected.map((u) => (u.startsWith('http://') || u.startsWith('https://') ? u : `${base}${u.startsWith('/') ? '' : '/'}${u}`));
}

export function inferBestViralMode(product: ViralProductInput): ViralMode {
  const audiences = parseList(product.audiences, product.audiencesJson);
  const combined = `${product.title} ${product.mlCategory || ''} ${product.trendBadge || ''}`;
  const discountPct = effectiveDiscountPct(product);

  const isKidsByAudience = audiences.some((slug) => KID_AUDIENCE_SLUGS.has(slug));
  const isKidsByText = KIDS_TOY_RE.test(combined);
  if (isKidsByAudience || isKidsByText) {
    return 'brainrot';
  }

  if (discountPct >= 30) {
    return 'oferta';
  }

  if (BEAUTY_GIFT_RE.test(combined)) {
    return 'regalo';
  }

  const isGadgetByText = GADGET_TECH_HOME_RE.test(combined);
  const isGadgetAudience =
    audiences.includes('hogar-mascotas') ||
    (audiences.includes('hombres') && !audiences.includes('pareja')) ||
    audiences.includes('papa');
  if (isGadgetByText || isGadgetAudience) {
    return 'gadget';
  }

  return 'regalo';
}

function buildScriptText(modeLabel: string, shortCode: string, hook: string, beats: ViralScriptBeat[]): string {
  const lines = [
    `MODO: ${modeLabel} · CÓDIGO #${shortCode}`,
    `HOOK (0-1.5s): "${hook}"`,
    '',
  ];
  for (const beat of beats) {
    lines.push(`[${beat.time}]`);
    lines.push(`[VISUAL] ${beat.visual}`);
    lines.push(`[VOZ] ${beat.voice}`);
    lines.push(`[SFX] ${beat.sfx}`);
    lines.push('');
  }
  return lines.join('\n').trim();
}

export function generateViralKit(
  product: ViralProductInput,
  mode: ViralMode,
  siteUrl: string
): ViralKitResult {
  const shortCode = getProductShortCode(product);
  const shareUrl = buildProductCodeUrl(product, siteUrl);
  const whatsappUrl = buildWhatsAppShareUrl(product, siteUrl);
  const modeLabel = MODE_LABELS[mode];
  const shortName = shortenTitle(product.title, 54);
  const fullPrice = formatClpAmount(product.priceClp);
  const discountPct = effectiveDiscountPct(product);
  const savings = effectiveSavingsClp(product);
  const originalPrice =
    typeof product.originalPriceClp === 'number' && product.originalPriceClp > product.priceClp
      ? formatClpAmount(product.originalPriceClp)
      : null;
  const full = isFullShipping(product);
  const audiences = parseList(product.audiences, product.audiencesJson);
  const audiencePhrase = describeAudienceForCopy(audiences);
  const gallery = extractProductGallery(product, siteUrl);
  const photoHint =
    gallery.length >= 3
      ? `usando las ${gallery.length} fotos HD reales del producto`
      : 'usando la foto HD principal del producto';
  const trendNote = product.trendBadge ? ` (${product.trendBadge})` : '';
  const deliveryLine = full
    ? 'con Envío Full que llega rapidísimo en todo Chile'
    : 'con despacho directo desde Mercado Libre Chile';
  const pitchSnippet = product.shortPitch?.trim()
    ? shortenTitle(product.shortPitch.trim(), 120)
    : `Ideal para ${audiencePhrase} y con vendedor verificado en Chile.`;
  const cleanTitleForPrompt = product.title.replace(/["\r\n]+/g, ' ').replace(/\s+/g, ' ').trim();
  const siteHost = cleanSiteBase(siteUrl).replace(/^https?:\/\//i, '');

  let hook = '';
  let beats: ViralScriptBeat[] = [];
  let aiVideoPrompts: [string, string, string];
  let aiVideoPromptTitles: [string, string, string];
  let caption = '';
  let pinnedComment = '';

  if (mode === 'brainrot') {
    hook = `¡PARA TODO! Si un niño en Chile ve esto, no te suelta en toda la semana 😱🔥`;
    beats = [
      {
        time: '0-1.5s',
        visual: `Zoom explosivo 0.5x -> 1.4x sobre "${shortName}" saliendo de una caja neón con sticker gigante "#${shortCode}" rebotando en pantalla (${photoHint}).`,
        voice: hook,
        sfx: 'Record scratch + vine boom + pop caricaturesco agudo.',
      },
      {
        time: '1.5-6s',
        visual: `Cortes hiper-rápidos cada 0.8s animando las fotos HD del producto con chispas, colores saturados y texto flotante grande: "${product.trendBadge || 'VIRAL EN CHILE'}" + "${full ? 'ENVÍO FULL ⚡' : 'MERCADO LIBRE CL'}".`,
        voice: `Mira esta locura: ${shortName}. Está volviendo locos a todos los cabros chicos${trendNote} y cuesta solo ${fullPrice}.`,
        sfx: 'Whoosh veloz en cada corte + música phonk/hyperpop alegre a 135 BPM.',
      },
      {
        time: '6-12s',
        visual: `Animación IA con movimiento exagerado mostrando detalles, texturas y escala real. Burbuja de precio animada: ${originalPrice ? `${originalPrice} tachado -> ${fullPrice} (-${discountPct}% OFF)` : `${fullPrice} CLP`}.`,
        voice: `${pitchSnippet} ${discountPct >= 15 ? `Más encima bajó un ${discountPct}% hoy` : 'Y se está agotando súper rápido'}, ${deliveryLine}.`,
        sfx: 'Cha-ching + sparkles + subida de tensión tipo arcade.',
      },
      {
        time: '12-16s',
        visual: `Pantalla partida: producto girando 360° arriba y barra buscadora escribiendo "#${shortCode}" en ${siteHost} abajo. Flecha roja apuntando al link de la bio.`,
        voice: `¿Lo quieres ya? Entra al link de @loquieroyacl y escribe el código #${shortCode} para ir directo a Mercado Libre. ¡Guárdalo antes que vuele!`,
        sfx: 'Ding de notificación + beat drop limpio para loop perfecto.',
      },
    ];
    aiVideoPromptTitles = [
      'Escena 1 · Hook Explosivo (0-3s)',
      'Escena 2 · Caos Viral / Acción (3-10s)',
      'Escena 3 · Giro 360° & Remate (10-15s)',
    ];
    aiVideoPrompts = [
      `Vertical 9:16 ultra-energetic viral TikTok commercial based strictly on the exact real product "${cleanTitleForPrompt}" from the reference image, preserving its exact shape, colors, textures, and packaging. Sudden crash zoom-in as the product bursts out of colorful confetti and glowing comic lightning streaks onto a vibrant pastel tabletop, playful bouncy squash-and-stretch entrance, hyper-saturated studio lighting, crisp 4K 60fps, zero text or watermarks.`,
      `Vertical 9:16 surreal high-retention toy showcase animating the exact real product "${cleanTitleForPrompt}" from the reference photo without altering its design. The product floats playfully in mid-air with exaggerated cartoon-like energetic wobble while glowing stars, colorful sparkles, and soft candy-colored volumetric light orbit around it, rapid dynamic whip-pan macro close-up of tactile details, Pixar-meets-TikTok viral commercial aesthetic, smooth 60fps, no text.`,
      `Vertical 9:16 celebratory hero payoff shot of the exact real product "${cleanTitleForPrompt}" from the reference image spinning cleanly 360 degrees on a glossy neon-rimmed pedestal, colorful confetti rain falling in slow motion behind it, dramatic rim lights flashing warm gold and magenta, joyful kid-magnet viral ending, tack-sharp focus, no text or logos added.`,
    ];
    caption = [
      `🤯 ¡Nadie aguanta ver esto sin pedirlo! ${shortName} a ${fullPrice}${discountPct >= 10 ? ` (-${discountPct}% OFF)` : ''} en Mercado Libre Chile ⚡`,
      '',
      `🔎 Busca el código #${shortCode} en el link de nuestra bio o entra directo aquí:`,
      `👉 ${shareUrl}`,
      '',
      `${full ? '⚡ Con Envío Full a todo Chile.' : '📦 Envío rápido en Mercado Libre Chile.'} Síguenos en @loquieroyacl para más joyitas virales.`,
      '#loquieroyacl #mercadolibrechile #jugueteschile #regaloschile #datoschile #tiktokchile #viralchile #ofertaschile',
    ].join('\n');
    pinnedComment = `👇 Link directo sin buscar nada: entra al link de la bio y escribe #${shortCode} (o anda a ${shareUrl}) 🚀 ¿A quién se lo regalarías? 👀`;
  } else if (mode === 'gadget') {
    hook = `No sabía que necesitaba esto hasta que vi el precio en Chile 🤯⚡`;
    beats = [
      {
        time: '0-1.5s',
        visual: `Plano macro cinematográfico del producto "${shortName}" emergiendo de sombras con luz de contorno cálida y badge "#${shortCode}" en esquina superior (${photoHint}).`,
        voice: hook,
        sfx: 'Bass drop seco + click mecánico satisfactorio.',
      },
      {
        time: '1.5-6s',
        visual: `Transición whip-pan mostrando los ángulos clave de las fotos HD del producto con callouts limpios: "${fullPrice} CLP" y "${full ? 'Envío Full ⚡' : 'Vendedor verificado ✓'}".`,
        voice: `Se llama ${shortName}${trendNote} y te resuelve la vida al tiro. ${pitchSnippet}`,
        sfx: 'Swoosh tecnológico sutil + beat lo-fi/trap limpio y moderno.',
      },
      {
        time: '6-12s',
        visual: `Tomas speed-ramp destacando calidad de materiales y tamaño real. Comparativa visual de valor: ${originalPrice ? `antes ${originalPrice} -> hoy ${fullPrice} (ahorras ${formatClpAmount(savings)})` : `solo ${fullPrice} CLP`}.`,
        voice: `Lo mejor es que está a ${fullPrice}${discountPct >= 10 ? ` con ${discountPct}% de descuento` : ''} en Mercado Libre Chile, ${deliveryLine}.`,
        sfx: 'Sonido de escaneo futurista suave + pop limpio al mostrar el precio.',
      },
      {
        time: '12-16s',
        visual: `Plano cenital limpio del producto girando lento + recuadro con código "#${shortCode}" y URL "${siteHost}/c/${shortCode}".`,
        voice: `Guarda este video para que no se te pierda. El link directo está en @loquieroyacl con el código #${shortCode}.`,
        sfx: 'Out-click minimalista + fade rítmico.',
      },
    ];
    aiVideoPromptTitles = [
      'Escena 1 · Reveal Tech Macro (0-3s)',
      'Escena 2 · Demostración Speed-Ramp (3-10s)',
      'Escena 3 · Hero Orbit 360° (10-15s)',
    ];
    aiVideoPrompts = [
      `Vertical 9:16 sleek Apple-style tech commercial animating the exact real product "${cleanTitleForPrompt}" from the reference image, strictly preserving its exact geometry, buttons, materials, and branding. Dramatic slow-to-fast speed-ramp macro push-in on a clean dark matte desk setup, crisp cyan and warm amber rim lighting sweeping across the surface, subtle glowing reflections, hyper-real 4K 60fps, no text or watermarks.`,
      `Vertical 9:16 high-retention gadget showcase featuring the exact real product "${cleanTitleForPrompt}" from the reference photo. Smooth cinematic camera whip-pan and macro orbit revealing build quality, textures, and functional details, subtle floating micro dust particles catching soft studio key light, modern minimalist lifestyle desk background with shallow depth of field, crisp 60fps commercial motion, zero overlaid text.`,
      `Vertical 9:16 heroic levitating product shot of the exact real product "${cleanTitleForPrompt}" from the reference image slowly rotating in zero gravity above a brushed slate surface, soft architectural spotlight beam descending from above, ultra-satisfying crisp studio lighting, luxury gadget reveal vibe, 4K 60fps, no text.`,
    ];
    caption = [
      `⚡ El dato que no sabías que necesitabas: ${shortName} a ${fullPrice}${discountPct >= 10 ? ` (-${discountPct}% OFF)` : ''} 🤯`,
      '',
      `🔎 Código en la web: #${shortCode}`,
      `👉 Link directo a Mercado Libre Chile: ${shareUrl}`,
      '',
      `${full ? '🚀 Envío Full disponible.' : '📦 Despacho directo en Mercado Libre Chile.'} Guarda este video y sigue a @loquieroyacl para más gadgets útiles en Chile.`,
      '#loquieroyacl #gadgetschile #mercadolibrechile #datoschile #compraschile #hogarchile #techchile #recomendadoschile',
    ].join('\n');
    pinnedComment = `⚡ Link directo en la bio buscando #${shortCode} (o directo en ${shareUrl}) 👇 ¿Del 1 al 10 cuánto lo necesitas? 🔥`;
  } else if (mode === 'oferta') {
    const dealText =
      discountPct > 0 && originalPrice
        ? `bajó de ${originalPrice} a ${fullPrice} (-${discountPct}% OFF)`
        : `está a solo ${fullPrice} CLP`;
    hook = `¡ALERTA EN CHILE! ${discountPct >= 20 ? `Bajó un ${discountPct}% hoy` : 'Precio regalado hoy'} y dudo que dure hasta la noche 🚨🔥`;
    beats = [
      {
        time: '0-1.5s',
        visual: `Flash de alerta rojo/amarillo + zoom agresivo a "${shortName}" con etiqueta gigante "${discountPct > 0 ? `-${discountPct}% OFF` : fullPrice}" y código "#${shortCode}" (${photoHint}).`,
        voice: hook,
        sfx: 'Sirena corta tipo alerta de oferta + impacto grave.',
      },
      {
        time: '1.5-6s',
        visual: `Cortes dinámicos de las fotos HD con el precio tachado rompiéndose: ${originalPrice ? `${originalPrice} ❌ -> ${fullPrice} ✅` : `${fullPrice} CLP ✅`}.`,
        voice: `Mira este ofertón en Mercado Libre Chile: ${shortName} ${dealText}. ${savings > 0 ? `Te ahorras ${formatClpAmount(savings)} al tiro.` : ''}`,
        sfx: 'Sonido de vidrio/sello golpeando el precio + beat enérgico rápido.',
      },
      {
        time: '6-12s',
        visual: `Zoom a detalles clave de las fotos reales + check verde "Vendedor confiable" y ${full ? 'badge "Envío Full ⚡"' : 'despacho rápido'}.`,
        voice: `${pitchSnippet} Y llega ${deliveryLine}, ideal para aprovechar antes que suba de nuevo.`,
        sfx: 'Tick-tock acelerado de cuenta regresiva + whoosh limpio.',
      },
      {
        time: '12-16s',
        visual: `Tarjeta final con "#${shortCode}" enorme pulsando + flecha a @loquieroyacl y "${siteHost}/c/${shortCode}".`,
        voice: `Corre al link de @loquieroyacl y pon #${shortCode} en el buscador para pillarlo en Mercado Libre antes que se acabe el stock.`,
        sfx: 'Campana de caja registradora + golpe final contundente.',
      },
    ];
    aiVideoPromptTitles = [
      'Escena 1 · Flash Alerta Oferta (0-3s)',
      'Escena 2 · Zoom Impacto & Calidad (3-10s)',
      'Escena 3 · Giro Urgencia Final (10-15s)',
    ];
    aiVideoPrompts = [
      `Vertical 9:16 high-impact deal-alert commercial animating the exact real product "${cleanTitleForPrompt}" from the reference image without changing any detail of the product. Punchy crash zoom-in as the product drops onto a glossy dark studio surface with an energetic shockwave of golden sparks, bold red and warm amber rim lighting pulsing dynamically behind it, dramatic commercial contrast, crisp 4K 60fps, zero text.`,
      `Vertical 9:16 fast-paced luxury e-commerce showcase of the exact real product "${cleanTitleForPrompt}" from the reference photo. Rapid speed-ramp macro camera sweep gliding across its finest details and premium finish, crisp white studio key light mixed with vibrant coral-red accent reflections, high-energy viral shopping reel aesthetic, smooth 60fps, no text or prices rendered.`,
      `Vertical 9:16 urgent grand-finale hero shot of the exact real product "${cleanTitleForPrompt}" from the reference image rising slightly off a pedestal with a sharp 360-degree spin, dramatic spotlight flare and energetic golden bokeh particles rushing forward, unmistakable must-buy deal energy, tack-sharp 4K, no text.`,
    ];
    caption = [
      `🚨 ALERTA OFERTA CHILE: ${shortName} ${dealText}!${savings > 0 ? ` (Ahorras ${formatClpAmount(savings)})` : ''} 🔥`,
      '',
      `⏱️ Stock y precio sujetos a Mercado Libre Chile.`,
      `🔎 Código rápido: #${shortCode} 👉 ${shareUrl}`,
      '',
      `${full ? '⚡ Envío Full rapidísimo.' : '📦 Compra protegida en Mercado Libre Chile.'} Síguenos en @loquieroyacl para pillar ofertas reales todos los días.`,
      '#loquieroyacl #ofertaschile #descuentoschile #mercadolibrechile #datoschile #liquidacionchile #compraschile #ahorrochile',
    ].join('\n');
    pinnedComment = `🚨 Píllalo antes que suba: entra al link de la bio y busca #${shortCode} (o directo en ${shareUrl}) ⚡ Comenta "LO QUIERO" si alcanzaste el descuento 👇`;
  } else {
    // 'regalo'
    hook = `Si no sabes qué regalar y quieres quedar como rey, mira esto 🎁✨`;
    beats = [
      {
        time: '0-1.5s',
        visual: `Toma cálida y estética de "${shortName}" saliendo de un envoltorio bonito con luz dorada y pill "#${shortCode}" elegante (${photoHint}).`,
        voice: hook,
        sfx: 'Chime mágico suave + apertura de caja crujiente.',
      },
      {
        time: '1.5-6s',
        visual: `Panorámica lenta y luminosa recorriendo las fotos HD del producto con texto limpio: "Regalo top para ${audiencePhrase}" y precio "${fullPrice} CLP".`,
        voice: `Te salvo el regalo con ${shortName}. Es perfecto para ${audiencePhrase} y se ve increíble apenas lo abren.`,
        sfx: 'Música pop-acústica cálida y pegajosa + transición swoop suave.',
      },
      {
        time: '6-12s',
        visual: `Detalle de presentación y beneficios principales en pantalla: "${full ? 'Envío Full ⚡ llega rápido' : 'Vendedor verificado ✓'}" + ${originalPrice ? `antes ${originalPrice} -> hoy ${fullPrice}` : `${fullPrice} CLP`}.`,
        voice: `${pitchSnippet} Cuesta ${fullPrice}${discountPct >= 10 ? ` (hoy con ${discountPct}% OFF)` : ''} y llega ${deliveryLine}.`,
        sfx: 'Sparkles suaves + pop sutil en cada beneficio.',
      },
      {
        time: '12-16s',
        visual: `Cierre estético con el producto en primer plano, badge "#${shortCode}" y llamada a acción hacia @loquieroyacl / "${siteHost}/c/${shortCode}".`,
        voice: `Mándale este video a quien necesita la indirecta o búscalo con el código #${shortCode} en el link de @loquieroyacl.`,
        sfx: 'Acorde cálido final + sonido sutil de corazón/like.',
      },
    ];
    aiVideoPromptTitles = [
      'Escena 1 · Unboxing Dorado (0-3s)',
      'Escena 2 · Detalle Estético Lifestyle (3-10s)',
      'Escena 3 · Cierre Regalo Perfecto (10-15s)',
    ];
    aiVideoPrompts = [
      `Vertical 9:16 warm aesthetic gift-unboxing commercial featuring the exact real product "${cleanTitleForPrompt}" from the reference image, preserving every real detail, color, and label. Gentle cinematic push-in as soft cream tissue paper and a satin coral ribbon part smoothly to reveal the product bathed in golden-hour sunlight, delicate floating sparkles, cozy editorial luxury mood, crisp 4K 60fps, no text.`,
      `Vertical 9:16 lifestyle gift reel animating the exact real product "${cleanTitleForPrompt}" from the reference photo on a sunlit warm oak table surrounded by soft out-of-focus bokeh lights. Slow gliding macro orbit highlighting craftsmanship, smooth textures, and gift-ready elegance, uplifting cozy atmosphere, natural shallow depth of field, 60fps, zero overlaid text.`,
      `Vertical 9:16 dreamy hero reveal of the exact real product "${cleanTitleForPrompt}" from the reference image gently rotating in soft warm spotlight with subtle golden shimmer particles drifting upward, inviting premium gift-shop feel, crisp focus and clean pastel background, 4K 60fps, no text or watermarks.`,
    ];
    caption = [
      `🎁 Idea de regalo que sí sorprende (y sin gastar de más): ${shortName} a ${fullPrice}${discountPct >= 10 ? ` (-${discountPct}% OFF)` : ''} ✨`,
      '',
      `💡 Ideal para ${audiencePhrase}.`,
      `🔎 Búscalo con el código #${shortCode} en nuestra bio o entra directo aquí:`,
      `👉 ${shareUrl}`,
      '',
      `${full ? '⚡ Con Envío Full para llegar a tiempo.' : '📦 Envío directo desde Mercado Libre Chile.'} Guárdalo o mándalo por WhatsApp como indirecta 👀 @loquieroyacl`,
      '#loquieroyacl #regaloschile #ideasderegalo #mercadolibrechile #datoschile #cumpleanoschile #regalosoriginales #chile',
    ].join('\n');
    pinnedComment = `🎁 Link directo en la bio con el código #${shortCode} (o en ${shareUrl}) ✨ Etiqueta o mándale este video a quien te debe un regalo 👀👇`;
  }

  const script = buildScriptText(modeLabel, shortCode, hook, beats);

  return {
    mode,
    modeLabel,
    shortCode,
    shareUrl,
    whatsappUrl,
    hook,
    scriptSegments: beats,
    script,
    aiVideoPrompts,
    aiVideoPromptTitles,
    caption,
    pinnedComment,
  };
}
