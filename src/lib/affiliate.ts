import type { ProductRow } from '../db/schema';
import type { SiteConfig } from '../types';

export type AffiliateUrlKind =
  | 'short_official' // mercadolibre.cl/sec/... or meli.la/...
  | 'social_list' // mercadolibre.cl/social/...
  | 'tagged_params' // official ML URL with matt_tool + matt_word
  | 'normal' // plain ML URL without affiliate attribution
  | 'invalid'; // non-ML host or malformed URL

export interface AffiliateTrackingParams {
  mattWord?: string;
  mattTool?: string;
  mattSource?: string;
}

export interface AffiliateInspectResult {
  ok: boolean;
  inputUrl: string;
  finalUrl: string;
  classification: AffiliateUrlKind;
  mattWord?: string;
  mattTool?: string;
  mattSource?: string;
  hops: number;
  error?: string;
}

const ALLOWED_ML_HOST_SUFFIXES = [
  'mercadolibre.cl',
  'meli.la',
  'mercadolibre.com',
  'mercadolivre.com',
  'mercadolivre.com.br',
];

export function isValidMlHost(rawUrl: string | null | undefined): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    const host = parsed.hostname.toLowerCase();
    return ALLOWED_ML_HOST_SUFFIXES.some((suffix) => host === suffix || host.endsWith(`.${suffix}`));
  } catch {
    return false;
  }
}

export function extractAffiliateTrackingParams(rawUrl: string | null | undefined): AffiliateTrackingParams {
  if (!rawUrl) return {};
  try {
    const parsed = new URL(rawUrl.trim());
    const mattWord = parsed.searchParams.get('matt_word')?.trim() || undefined;
    const mattTool = parsed.searchParams.get('matt_tool')?.trim() || undefined;
    const mattSource = parsed.searchParams.get('matt_source')?.trim() || undefined;
    return { mattWord, mattTool, mattSource };
  } catch {
    return {};
  }
}

export function classifyAffiliateUrl(rawUrl: string | null | undefined): AffiliateUrlKind {
  if (!rawUrl || typeof rawUrl !== 'string') return 'invalid';
  const trimmed = rawUrl.trim();
  if (!isValidMlHost(trimmed)) return 'invalid';

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    const path = parsed.pathname.toLowerCase();

    if (host === 'meli.la' || host.endsWith('.meli.la')) {
      return path.length > 1 ? 'short_official' : 'normal';
    }

    if (/^\/sec\/[a-z0-9_-]{4,}/i.test(parsed.pathname)) {
      return 'short_official';
    }

    if (/^\/social\/[^/]+/i.test(parsed.pathname)) {
      return 'social_list';
    }

    const { mattWord, mattTool } = extractAffiliateTrackingParams(trimmed);
    if (mattWord && mattTool) {
      return 'tagged_params';
    }

    return 'normal';
  } catch {
    return 'invalid';
  }
}

export function isVerifiedAffiliateUrl(rawUrl: string | null | undefined): boolean {
  const kind = classifyAffiliateUrl(rawUrl);
  return kind === 'short_official' || kind === 'social_list' || kind === 'tagged_params';
}

export function isOfficialShortAffiliateUrl(rawUrl: string | null | undefined): boolean {
  const kind = classifyAffiliateUrl(rawUrl);
  return kind === 'short_official' || kind === 'social_list';
}

/**
 * Mercado Libre Chile Linkbuilder requires individual product pages (/p/MLC... or articulo.mercadolibre.cl/MLC-...)
 * or official Affiliate Lists (/social/...) to pay commissions. Generic search pages (listado.mercadolibre.cl) do not.
 */
export function isEligibleProductUrlForLinkbuilder(rawUrl: string | null | undefined): boolean {
  if (!rawUrl || !isValidMlHost(rawUrl)) return false;
  try {
    const parsed = new URL(rawUrl.trim());
    const host = parsed.hostname.toLowerCase();
    const path = parsed.pathname;

    if (host.startsWith('listado.')) return false;
    if (/\/p\/MLC\d{6,}/i.test(path)) return true;
    if (host.startsWith('articulo.') && /\/MLC-?\d{6,}/i.test(path)) return true;
    if (/\/MLC-?\d{6,}/i.test(path)) return true;
    return false;
  } catch {
    return false;
  }
}

export function applyAffiliateFallback(
  publicMlUrl: string,
  params: { mattWord?: string; mattTool?: string; mattSource?: string }
): string {
  const mattWord = params.mattWord?.trim();
  const mattTool = params.mattTool?.trim();
  if (!mattWord || !mattTool || !isValidMlHost(publicMlUrl)) {
    return publicMlUrl;
  }
  const existingKind = classifyAffiliateUrl(publicMlUrl);
  if (existingKind === 'short_official' || existingKind === 'social_list') {
    return publicMlUrl;
  }
  try {
    const parsed = new URL(publicMlUrl.trim());
    parsed.searchParams.set('matt_word', mattWord);
    parsed.searchParams.set('matt_tool', mattTool);
    if (params.mattSource?.trim()) {
      parsed.searchParams.set('matt_source', params.mattSource.trim());
    }
    parsed.searchParams.set('forceInApp', 'true');
    return parsed.toString();
  } catch {
    return publicMlUrl;
  }
}

export function resolveOutboundProductUrl(
  product: Pick<ProductRow, 'affiliateUrl' | 'publicMlUrl'>,
  config?: Pick<SiteConfig, 'affiliateAutoFallback' | 'affiliateMattWord' | 'affiliateMattTool'>
): string {
  if (product.affiliateUrl && isVerifiedAffiliateUrl(product.affiliateUrl)) {
    return product.affiliateUrl;
  }

  const baseUrl = product.publicMlUrl || product.affiliateUrl || '';
  if (
    config?.affiliateAutoFallback &&
    config.affiliateMattWord &&
    config.affiliateMattTool &&
    isValidMlHost(baseUrl)
  ) {
    return applyAffiliateFallback(baseUrl, {
      mattWord: config.affiliateMattWord,
      mattTool: config.affiliateMattTool,
    });
  }

  return product.affiliateUrl || product.publicMlUrl;
}

/**
 * Safely follows a short Mercado Libre affiliate link (mercadolibre.cl/sec/... or meli.la/...)
 * strictly across official ML hosts (SSRF-safe) to detect the user's real matt_word & matt_tool params.
 */
export async function inspectMlAffiliateRedirect(sampleUrl: string): Promise<AffiliateInspectResult> {
  const trimmed = sampleUrl.trim();
  if (!isValidMlHost(trimmed)) {
    return {
      ok: false,
      inputUrl: trimmed,
      finalUrl: trimmed,
      classification: 'invalid',
      hops: 0,
      error: 'La URL debe ser de Mercado Libre (mercadolibre.cl/sec/... o meli.la/...).',
    };
  }

  const initialKind = classifyAffiliateUrl(trimmed);
  const initialParams = extractAffiliateTrackingParams(trimmed);
  if (initialParams.mattWord && initialParams.mattTool) {
    return {
      ok: true,
      inputUrl: trimmed,
      finalUrl: trimmed,
      classification: initialKind,
      ...initialParams,
      hops: 0,
    };
  }

  let currentUrl = trimmed;
  let hops = 0;
  let foundParams: AffiliateTrackingParams = { ...initialParams };

  for (let i = 0; i < 5; i++) {
    if (!isValidMlHost(currentUrl)) break;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    try {
      const res = await fetch(currentUrl, {
        method: 'GET',
        redirect: 'manual',
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
          'Accept-Language': 'es-CL,es;q=0.9',
        },
        signal: controller.signal,
      });

      const location = res.headers.get('location');
      if (location && res.status >= 300 && res.status < 400) {
        const nextUrl = new URL(location, currentUrl).toString();
        hops++;
        currentUrl = nextUrl;
        const p = extractAffiliateTrackingParams(nextUrl);
        if (p.mattWord) foundParams.mattWord = p.mattWord;
        if (p.mattTool) foundParams.mattTool = p.mattTool;
        if (p.mattSource) foundParams.mattSource = p.mattSource;
        if (foundParams.mattWord && foundParams.mattTool) {
          break;
        }
        continue;
      }

      // Some shorteners embed destination URL in meta refresh / JS / canonical
      const body = await res.text().catch(() => '');
      const mattWordM = body.match(/matt_word=([A-Za-z0-9._%-]+)/i);
      const mattToolM = body.match(/matt_tool=([A-Za-z0-9._%-]+)/i);
      if (mattWordM?.[1] && !foundParams.mattWord) foundParams.mattWord = decodeURIComponent(mattWordM[1]);
      if (mattToolM?.[1] && !foundParams.mattTool) foundParams.mattTool = decodeURIComponent(mattToolM[1]);
      break;
    } catch {
      break;
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    ok: Boolean(foundParams.mattWord && foundParams.mattTool) || isVerifiedAffiliateUrl(trimmed),
    inputUrl: trimmed,
    finalUrl: currentUrl,
    classification: initialKind,
    ...foundParams,
    hops,
    error:
      !foundParams.mattWord || !foundParams.mattTool
        ? 'No pudimos extraer matt_word y matt_tool automáticamente (Mercado Libre puede ocultar el redirect en datacenter). Abre tu link corto en Chrome, copia la URL final de la barra de direcciones y pégala aquí.'
        : undefined,
  };
}
