import { AUDIENCES, BUDGET_TIERS, OCCASIONS, hasRecentPrice } from '../db/taxonomy';
import type { ProductRow, VideoCollectionRow } from '../db/schema';
import type { SiteConfig } from '../types';

export function buildWebsiteJsonLd(config: SiteConfig): string {
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: config.siteName,
    url: config.siteUrl,
    description: config.siteTagline,
    inLanguage: 'es-CL',
    potentialAction: {
      '@type': 'SearchAction',
      target: `${config.siteUrl}/buscar?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  });
}

export function buildItemListJsonLd(config: SiteConfig, listName: string, items: ProductRow[]): string {
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: listName,
    numberOfItems: items.length,
    itemListElement: items.slice(0, 20).map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      url: `${config.siteUrl}/producto/${item.slug}`,
      name: item.title,
    })),
  });
}

function absolutizeUrl(siteUrl: string, u: string): string {
  return u.startsWith('http') ? u : `${siteUrl}${u.startsWith('/') ? '' : '/'}${u}`;
}

export function buildProductJsonLd(config: SiteConfig, product: ProductRow): string {
  let gallery: string[] = [];
  try {
    const parsed = JSON.parse(product.galleryJson || '[]');
    if (Array.isArray(parsed)) gallery = parsed.filter((u): u is string => typeof u === 'string' && u.length > 0);
  } catch {}

  const primary = product.imageUrl ? [product.imageUrl] : [];
  const allImages = [...new Set([...primary, ...gallery])].map((u) => absolutizeUrl(config.siteUrl, u));

  const payload: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.title,
    description: product.shortPitch,
    image: allImages.length > 1 ? allImages : allImages[0] || `${config.siteUrl}/og.png`,
    sku: product.mlItemId || product.id,
    offers: hasRecentPrice(product) ? {
      '@type': 'Offer',
      priceCurrency: 'CLP',
      price: product.priceClp,
      url: `${config.siteUrl}/producto/${product.slug}`,
    } : undefined,
  };

  if (product.rating) {
    payload.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: product.rating,
      reviewCount: Math.max(1, product.reviewsCount || 1),
    };
  }

  if (product.videoUrl) {
    payload.subjectOf = {
      '@type': 'VideoObject',
      name: product.videoTitle || `Video de ${product.title}`,
      description: product.shortPitch,
      thumbnailUrl: product.videoThumbUrl ? absolutizeUrl(config.siteUrl, product.videoThumbUrl) : allImages[0],
      contentUrl: product.videoUrl,
      uploadDate: product.updatedAt.slice(0, 10),
    };
  }

  return JSON.stringify(payload);
}

export function buildSitemapXml(
  config: SiteConfig,
  productSlugs: { slug: string; updatedAt: string }[],
  collections: VideoCollectionRow[]
): string {
  const base = config.siteUrl.replace(/\/$/, '');
  const urls: { loc: string; priority: string; changefreq: string; lastmod?: string }[] = [
    { loc: `${base}/`, priority: '1.0', changefreq: 'daily' },
    { loc: `${base}/ofertas`, priority: '0.9', changefreq: 'hourly' },
    { loc: `${base}/links`, priority: '0.8', changefreq: 'daily' },
    { loc: `${base}/buscar`, priority: '0.7', changefreq: 'weekly' },
    { loc: `${base}/sobre`, priority: '0.4', changefreq: 'monthly' },
    { loc: `${base}/divulgacion-afiliados`, priority: '0.3', changefreq: 'monthly' },
  ];

  for (const tier of BUDGET_TIERS) {
    urls.push({ loc: `${base}/hasta/${tier.slug}`, priority: '0.85', changefreq: 'daily' });
  }
  for (const occ of OCCASIONS) {
    urls.push({ loc: `${base}/regalos/${occ.slug}`, priority: '0.85', changefreq: 'daily' });
  }
  for (const aud of AUDIENCES) {
    urls.push({ loc: `${base}/para/${aud.slug}`, priority: '0.85', changefreq: 'daily' });
  }
  for (const col of collections) {
    urls.push({
      loc: `${base}/v/${col.slug}`,
      priority: '0.8',
      changefreq: 'weekly',
      lastmod: col.updatedAt.slice(0, 10),
    });
  }
  for (const p of productSlugs) {
    urls.push({
      loc: `${base}/producto/${p.slug}`,
      priority: '0.7',
      changefreq: 'daily',
      lastmod: p.updatedAt.slice(0, 10),
    });
  }

  const body = urls
    .map(
      (u) =>
        `  <url><loc>${u.loc}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}<changefreq>${u.changefreq}</changefreq><priority>${u.priority}</priority></url>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>`;
}

export function buildFaqJsonLd(items: { q: string; a: string }[]): string {
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    })),
  });
}

export function buildBreadcrumbJsonLd(config: SiteConfig, crumbs: { href?: string; label: string }[]): string {
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((crumb, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: crumb.label,
      ...(crumb.href ? { item: `${config.siteUrl}${crumb.href}` } : {}),
    })),
  });
}
