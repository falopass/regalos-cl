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

export interface MirroredImageResult {
  publicUrl: string;
  r2Key: string | null;
}

/**
 * Mirrors an external product image into Cloudflare R2 (`IMAGES` bucket) and returns `/img/r2/...`.
 * Falls back gracefully to the original external URL on timeout, blocked host, or error.
 */
export async function mirrorImageToR2(
  env: Env,
  externalUrl: string | null | undefined,
  keyPrefix: string
): Promise<MirroredImageResult> {
  if (!externalUrl) return { publicUrl: '', r2Key: null };
  const trimmed = externalUrl.trim();
  if (!trimmed) return { publicUrl: '', r2Key: null };

  // Already local (/img/r2/... or /img/card/...)
  if (trimmed.startsWith('/')) {
    return {
      publicUrl: trimmed,
      r2Key: trimmed.startsWith('/img/r2/') ? trimmed.slice('/img/r2/'.length) : null,
    };
  }

  if (!isMirrorableHost(trimmed) || !env.IMAGES) {
    return { publicUrl: trimmed, r2Key: null };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(trimmed, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        Accept: 'image/webp,image/avif,image/jpeg,image/png,*/*;q=0.8',
      },
      redirect: 'follow',
      signal: controller.signal,
    });
    if (!res.ok) return { publicUrl: trimmed, r2Key: null };

    const contentType = res.headers.get('content-type') || 'image/jpeg';
    if (!contentType.toLowerCase().startsWith('image/')) {
      return { publicUrl: trimmed, r2Key: null };
    }

    const bytes = await res.arrayBuffer();
    if (bytes.byteLength < 800 || bytes.byteLength > 4 * 1024 * 1024) {
      return { publicUrl: trimmed, r2Key: null };
    }

    const safePrefix = keyPrefix.replace(/[^a-zA-Z0-9/_-]/g, '').replace(/\/+/g, '/');
    const ext = extFromContentType(contentType);
    const r2Key = `${safePrefix}.${ext}`;

    await env.IMAGES.put(r2Key, bytes, {
      httpMetadata: {
        contentType: contentType.split(';')[0].trim(),
        cacheControl: 'public, max-age=2592000, immutable',
      },
    });

    return {
      publicUrl: `/img/r2/${r2Key}`,
      r2Key,
    };
  } catch {
    return { publicUrl: trimmed, r2Key: null };
  } finally {
    clearTimeout(timer);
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

  let videoThumbUrl = input.videoThumbUrl || undefined;
  if (videoThumbUrl) {
    const thumbRes = await mirrorImageToR2(env, videoThumbUrl, `products/${safeId}/video-thumb`);
    if (thumbRes.publicUrl) videoThumbUrl = thumbRes.publicUrl;
  }

  const galleryUrls = mirroredGallery.map((m) => m.publicUrl).filter(Boolean);
  const primary = mirroredGallery[0];

  return {
    imageUrl: primary?.publicUrl || input.imageUrl || undefined,
    r2ImageKey: primary?.r2Key ?? null,
    galleryImages: galleryUrls,
    videoThumbUrl,
  };
}
