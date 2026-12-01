import type { Env } from '../types';

const ALLOWED_IMAGE_HOSTS = [
  'http2.mlstatic.com',
  'mla-s1-p.mlstatic.com',
  'mla-s2-p.mlstatic.com',
  'mlstatic.com',
  'media.falabella.com',
  'falabella.scene7.com',
  'i.ytimg.com',
  'img.youtube.com',
  'images.unsplash.com',
];

const MIN_HD_IMAGE_BYTES = 4500;

function isMirrorableHost(urlStr: string): boolean {
  try {
    const parsed = new URL(urlStr);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    const host = parsed.hostname.toLowerCase();
    return ALLOWED_IMAGE_HOSTS.some((h) => host === h || host.endsWith(`.${h}`));
  } catch {
    return false;
  }
}

function extFromContentType(ct: string): string {
  const lower = ct.toLowerCase();
  if (lower.includes('webp')) return 'webp';
  if (lower.includes('png')) return 'png';
  if (lower.includes('avif')) return 'avif';
  return 'jpg';
}

function isJunkImageUrl(url: string): boolean {
  return /\.svg(?:\?|$)|frontend-assets|picture-play|vectorial|catalog-technical-specs|sprite|logo|placeholder|avatar|badge/i.test(
    url
  );
}

function buildMlHdCandidates(rawUrl: string): string[] {
  const clean = rawUrl.trim().replace(/^http:\/\//i, 'https://');
  if (!clean.includes('mlstatic.com')) return [clean];

  const upgradedF = clean
    .replace(/\/D_Q_NP_(?:2X_)?/i, '/D_NQ_NP_2X_')
    .replace(/-(I|V|S|E|N|R|Q|T|G|L|B|C|W|O)(-[^/.]+)?\.(jpg|jpeg|webp)$/i, '-F$2.$3');
  const upgradedO = clean
    .replace(/\/D_Q_NP_(?:2X_)?/i, '/D_NQ_NP_2X_')
    .replace(/-(I|V|S|E|N|R|Q|T|G|L|B|C|W|F)(-[^/.]+)?\.(jpg|jpeg|webp)$/i, '-O.$3');
  const no2xF = upgradedF.replace(/\/D_NQ_NP_2X_/i, '/D_NQ_NP_');

  return [...new Set([upgradedF, upgradedO, no2xF, clean])];
}

export interface MirroredImageResult {
  publicUrl: string;
  r2Key: string | null;
  byteLength: number;
}

async function fetchImageCandidate(url: string): Promise<{ bytes: ArrayBuffer; contentType: string } | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        Accept: 'image/webp,image/avif,image/jpeg,image/png,*/*;q=0.8',
      },
      redirect: 'follow',
      signal: controller.signal,
    });
    if (!res.ok) return null;

    const contentType = res.headers.get('content-type') || 'image/jpeg';
    if (!contentType.toLowerCase().startsWith('image/')) return null;

    const bytes = await res.arrayBuffer();
    if (bytes.byteLength < 800 || bytes.byteLength > 4 * 1024 * 1024) return null;
    return { bytes, contentType };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Mirrors an external product image into Cloudflare R2 (`IMAGES` bucket) and returns `/img/r2/...`.
 * Automatically upgrades Mercado Libre thumbnail URLs to full HD (-O / -F) before storing.
 */
export async function mirrorImageToR2(
  env: Env,
  externalUrl: string | null | undefined,
  keyPrefix: string
): Promise<MirroredImageResult> {
  if (!externalUrl) return { publicUrl: '', r2Key: null, byteLength: 0 };
  const trimmed = externalUrl.trim();
  if (!trimmed || isJunkImageUrl(trimmed)) return { publicUrl: '', r2Key: null, byteLength: 0 };

  // Already local (/img/r2/... or /img/card/...)
  if (trimmed.startsWith('/')) {
    return {
      publicUrl: trimmed,
      r2Key: trimmed.startsWith('/img/r2/') ? trimmed.slice('/img/r2/'.length) : null,
      byteLength: 20000,
    };
  }

  if (!isMirrorableHost(trimmed) || !env.IMAGES) {
    return { publicUrl: trimmed, r2Key: null, byteLength: 0 };
  }

  const candidates = buildMlHdCandidates(trimmed);
  let picked: { bytes: ArrayBuffer; contentType: string } | null = null;
  for (const cand of candidates) {
    const res = await fetchImageCandidate(cand);
    if (!res) continue;
    picked = res;
    if (res.bytes.byteLength >= MIN_HD_IMAGE_BYTES) break;
  }

  if (!picked) {
    return { publicUrl: candidates[0] || trimmed, r2Key: null, byteLength: 0 };
  }

  try {
    const safePrefix = keyPrefix.replace(/[^a-zA-Z0-9/_-]/g, '').replace(/\/+/g, '/');
    const ext = extFromContentType(picked.contentType);
    const r2Key = `${safePrefix}.${ext}`;

    await env.IMAGES.put(r2Key, picked.bytes, {
      httpMetadata: {
        contentType: picked.contentType.split(';')[0].trim(),
        cacheControl: 'public, max-age=2592000, immutable',
      },
    });

    return {
      publicUrl: `/img/r2/${r2Key}`,
      r2Key,
      byteLength: picked.bytes.byteLength,
    };
  } catch {
    return { publicUrl: candidates[0] || trimmed, r2Key: null, byteLength: 0 };
  }
}

export async function mirrorProductMediaToR2(
  env: Env,
  itemKey: string,
  input: {
    imageUrl?: string | null;
    galleryImages?: string[];
    videoThumbUrl?: string | null;
  }
): Promise<{
  imageUrl?: string;
  r2ImageKey: string | null;
  galleryImages: string[];
  videoThumbUrl?: string;
}> {
  const safeId = itemKey.toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 40) || 'item';
  const rawList: string[] = [];
  if (input.imageUrl) rawList.push(input.imageUrl);
  if (Array.isArray(input.galleryImages)) {
    for (const u of input.galleryImages) {
      if (u && !rawList.includes(u)) rawList.push(u);
    }
  }
  const toMirror = rawList.slice(0, 6);

  const mirroredGallery = await Promise.all(
    toMirror.map((url, idx) => mirrorImageToR2(env, url, `products/${safeId}/${idx}`))
  );

  // Drop tiny blurry thumbnails (<4.5KB) whenever at least one crisp HD image exists
  const hdOnly = mirroredGallery.filter((m) => m.publicUrl && (m.byteLength >= MIN_HD_IMAGE_BYTES || m.byteLength === 0));
  const finalList = hdOnly.length > 0 ? hdOnly : mirroredGallery.filter((m) => Boolean(m.publicUrl));

  let videoThumbUrl = input.videoThumbUrl || undefined;
  if (videoThumbUrl) {
    const thumbRes = await mirrorImageToR2(env, videoThumbUrl, `products/${safeId}/video-thumb`);
    if (thumbRes.publicUrl) videoThumbUrl = thumbRes.publicUrl;
  }

  const galleryUrls = finalList.map((m) => m.publicUrl).filter(Boolean);
  const primary = finalList[0];

  return {
    imageUrl: primary?.publicUrl || input.imageUrl || undefined,
    r2ImageKey: primary?.r2Key ?? null,
    galleryImages: galleryUrls,
    videoThumbUrl,
  };
}
