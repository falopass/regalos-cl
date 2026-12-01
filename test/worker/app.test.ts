import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { getPlatformProxy } from 'wrangler';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { app } from '../../src/index';
import { runScheduledMaintenance } from '../../src/lib/scraper-cron';
import type { Env } from '../../src/types';

function splitSqlStatements(sqlText: string): string[] {
  const withoutComments = sqlText
    .split('\n')
    .filter((line) => !line.trim().startsWith('--'))
    .join('\n');
  return withoutComments
    .split(/;\s*(?:\n|$)/)
    .map((s) => s.trim())
    .filter(Boolean);
}

describe('Cloudflare Worker + D1 + KV + R2 End-to-End Tests', () => {
  let dispose: () => Promise<void>;
  let env: Env;
  let adminCookie = '';

  beforeAll(async () => {
    const proxy = await getPlatformProxy<Env>({
      configPath: resolve(process.cwd(), 'wrangler.jsonc'),
      persist: false,
    });
    dispose = proxy.dispose;
    env = {
      ...proxy.env,
      ADMIN_PASSWORD: 'test-admin-password',
      SESSION_SECRET: 'test-session-secret-64-chars-0123456789abcdef',
      INGEST_TOKEN: 'test-ingest-token-2026',
      SITE_NAME: 'RegaloJusto',
      SITE_URL: 'https://regalojusto.cl',
    };

    const migration1Sql = readFileSync(resolve(process.cwd(), 'migrations/0001_initial.sql'), 'utf-8');
    const migration2Sql = readFileSync(resolve(process.cwd(), 'migrations/0002_media_and_trends.sql'), 'utf-8');
    const seedSql = readFileSync(resolve(process.cwd(), 'scripts/seed.sql'), 'utf-8');

    for (const stmt of [...splitSqlStatements(migration1Sql), ...splitSqlStatements(migration2Sql), ...splitSqlStatements(seedSql)]) {
      await env.DB.prepare(stmt).run();
    }
  }, 30000);

  afterAll(async () => {
    if (dispose) await dispose();
  });

  async function req(path: string, init?: RequestInit) {
    return app.fetch(new Request(`https://regalojusto.cl${path}`, init), env);
  }

  it('renders healthcheck, homepage, deals, taxonomy, search, product, SEO and TikTok/IG routes', async () => {
    const health = await req('/api/health');
    expect(health.status).toBe(200);
    expect((await health.json() as { ok: boolean }).ok).toBe(true);

    const home = await req('/');
    expect(home.status).toBe(200);
    const homeHtml = await home.text();
    expect(homeHtml).toContain('RegaloJusto');
    expect(homeHtml).toContain('Ofertas verificadas hoy');
    expect(homeHtml).toContain('Hasta');
    expect(homeHtml).toContain('Transparencia de Afiliados');
    expect(homeHtml).toContain('rel="sponsored noopener noreferrer"');

    const ofertas = await req('/ofertas?full=1');
    expect(ofertas.status).toBe(200);
    const ofertasHtml = await ofertas.text();
    expect(ofertasHtml).toContain('Ofertas verificadas hoy');
    expect(ofertasHtml).toContain('Bloques Magnéticos');
    expect(ofertasHtml).toContain('LEGO Creator');
    expect(ofertasHtml).toContain('Gimnasio Piano Pataditas');

    const buscar = await req('/buscar?audience=ninos-6-8&occasion=navidad&budget=hasta-20000');
    expect(buscar.status).toBe(200);
    expect(await buscar.text()).toContain('Bloques Magnéticos');

    const bautizo = await req('/regalos/bautizo-baby-shower');
    expect(bautizo.status).toBe(200);
    expect(await bautizo.text()).toContain('Gimnasio Piano Pataditas');

    const combo = await req('/regalos/cumpleanos/ninos-6-8');
    expect(combo.status).toBe(200);
    expect(await combo.text()).toContain('LEGO Creator');

    const budget = await req('/hasta/hasta-10000');
    expect(budget.status).toBe(200);
    expect(await budget.text()).toContain('Pizarra Mágica LCD');

    const prod = await req('/producto/bloques-magneticos-64-piezas');
    expect(prod.status).toBe(200);
    expect(await prod.text()).toContain('"@type":"Product"');

    const links = await req('/links');
    expect(links.status).toBe(200);
    expect(await links.text()).toContain('#01');

    const videoBySlug = await req('/v/navidad-ninos-15k');
    expect(videoBySlug.status).toBe(200);
    expect(await videoBySlug.text()).toContain('Video #01');

    const videoByCode = await req('/v/01');
    expect(videoByCode.status).toBe(200);
    expect(await videoByCode.text()).toContain('4 regalos bacanes');

    const irVideo = await req('/ir-video?code=%2302');
    expect(irVideo.status).toBe(302);
    expect(irVideo.headers.get('location')).toBe('/v/amigo-secreto-oficina');

    const sitemap = await req('/sitemap.xml');
    expect(sitemap.status).toBe(200);
    const xml = await sitemap.text();
    expect(xml).toContain('/regalos/bautizo-baby-shower');
    expect(xml).toContain('/v/navidad-ninos-15k');

    const svg = await req('/img/card/juguetes?label=LEGO+Test&accent=e11d48');
    expect(svg.status).toBe(200);
    expect(svg.headers.get('content-type')).toContain('image/svg+xml');
  });

  it('serves the redesigned interactive routes (mi lista, live count, sorpresa, 404, brand media)', async () => {
    const lista = await req('/mi-lista');
    expect(lista.status).toBe(200);
    const listaHtml = await lista.text();
    expect(listaHtml).toContain('data-fav-root');
    expect(listaHtml).toContain('noindex');

    const shared = await req('/mi-lista?s=bloques-magneticos-64-piezas');
    expect(await shared.text()).toContain('Bloques Magnéticos');

    const fragment = await req('/mi-lista/fragment?s=bloques-magneticos-64-piezas,no-existe');
    expect(fragment.status).toBe(200);
    const fragmentHtml = await fragment.text();
    expect(fragmentHtml).toContain('data-fav="bloques-magneticos-64-piezas"');
    expect(fragmentHtml).not.toContain('<html');

    const emptyFragment = await req('/mi-lista/fragment?s=no-existe');
    expect(emptyFragment.status).toBe(204);

    const count = await req('/api/count?audience=ninos-6-8&occasion=navidad&budget=hasta-20000');
    expect(count.status).toBe(200);
    expect(((await count.json()) as { count: number }).count).toBeGreaterThan(0);

    const surprise = await req('/sorpresa?budget=hasta-20000');
    expect(surprise.status).toBe(302);
    expect(surprise.headers.get('location')).toMatch(/^\/producto\//);

    const missing = await req('/esta-pagina-no-existe');
    expect(missing.status).toBe(404);
    expect(await missing.text()).toContain('Este regalo se nos perdió');

    const links = await req('/links');
    expect(await links.text()).toContain('Videos recientes');

    const mascot = await req('/img/mascot.svg?mood=wink');
    expect(mascot.headers.get('content-type')).toContain('image/svg+xml');

    const home = await (await req('/')).text();
    expect(home).toContain('/manifest.webmanifest');
    expect(home).toContain('/assets/bricolage-grotesque-latin-opsz-normal.woff2');
    expect(home).toContain('data-gift-finder');
  });

  it('tracks view and click events with TikTok/Instagram attribution in D1', async () => {
    const viewRes = await req('/api/events/view', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0 (iPhone; TikTok)' },
      body: JSON.stringify({
        pagePath: '/v/navidad-ninos-15k',
        videoSlug: 'navidad-ninos-15k',
        source: 'tiktok',
      }),
    });
    expect(viewRes.status).toBe(200);

    const clickRes = await req('/api/events/click', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Referer: 'https://l.instagram.com/' },
      body: JSON.stringify({
        productId: 'prod-01',
        videoSlug: 'navidad-ninos-15k',
        pagePath: '/v/navidad-ninos-15k',
      }),
    });
    expect(clickRes.status).toBe(200);

    const check = await env.DB.prepare(
      `SELECT source, event_type FROM click_events WHERE product_id = 'prod-01' ORDER BY id DESC LIMIT 1`
    ).first<{ source: string; event_type: string }>();
    expect(check?.source).toBe('instagram');
    expect(check?.event_type).toBe('click');
  });

  it('enforces admin authentication and protects admin routes & API', async () => {
    const unauthPage = await req('/admin');
    expect(unauthPage.status).toBe(302);
    expect(unauthPage.headers.get('location')).toBe('/admin/login');

    const unauthApi = await req('/api/admin/analytics');
    expect(unauthApi.status).toBe(401);

    const badLogin = await req('/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'password=wrong-password',
    });
    expect(badLogin.status).toBe(302);
    expect(badLogin.headers.get('location')).toBe('/admin/login?error=1');

    const goodLogin = await req('/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'password=test-admin-password',
    });
    expect(goodLogin.status).toBe(302);
    expect(goodLogin.headers.get('location')).toBe('/admin');
    const setCookie = goodLogin.headers.get('set-cookie') || '';
    expect(setCookie).toContain('rj_admin_session=');
    adminCookie = setCookie.split(';')[0];

    const dash = await req('/admin', { headers: { Cookie: adminCookie } });
    expect(dash.status).toBe(200);
    expect(await dash.text()).toContain('Resumen y Analítica');

    const ingestaPage = await req('/admin/ingesta', { headers: { Cookie: adminCookie } });
    expect(ingestaPage.status).toBe(200);
    expect(await ingestaPage.text()).toContain('Bandeja de Ofertas Scrapeadas');
  });

  it('runs scraping ingest (reputation filter, auto-update existing affiliate item, queue new item) and bulk affiliate publish', async () => {
    // Reject without token
    const noAuth = await req('/api/admin/ingest', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ source: 'scraper_cli', items: [] }),
    });
    expect(noAuth.status).toBe(401);

    const ingestRes = await req('/api/admin/ingest', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer test-ingest-token-2026',
      },
      body: JSON.stringify({
        source: 'scraper_cli',
        mirrorMedia: false,
        items: [
          // 1) Existing published item -> auto updates live price while keeping affiliate link!
          {
            mlItemId: 'MLC2410000001',
            title: 'Set 64 Bloques Magnéticos Translúcidos de Construcción',
            publicMlUrl: 'https://www.mercadolibre.cl/p/MLC2410000001',
            priceClp: 12990,
            originalPriceClp: 24990,
            isFull: true,
            sellerReputation: 'green',
          },
          // 2) Brand new deal -> goes to pending_link inbox
          {
            mlItemId: 'MLC2998887777',
            title: 'Audífonos Bluetooth Gamer RGB con Micrófono',
            publicMlUrl: 'https://www.mercadolibre.cl/p/MLC2998887777',
            priceClp: 15990,
            originalPriceClp: 27990,
            isFull: true,
            sellerReputation: 'green',
          },
          // 3) Bad seller reputation -> automatically rejected!
          {
            mlItemId: 'MLC2990009999',
            title: 'Producto Vendedor Malo',
            publicMlUrl: 'https://www.mercadolibre.cl/p/MLC2990009999',
            priceClp: 9990,
            sellerReputation: 'red',
          },
        ],
      }),
    });

    expect(ingestRes.status).toBe(200);
    const ingestJson = (await ingestRes.json()) as {
      ok: boolean;
      updated: number;
      queued: number;
      rejected: number;
    };
    expect(ingestJson.ok).toBe(true);
    expect(ingestJson.updated).toBe(1);
    expect(ingestJson.queued).toBe(1);
    expect(ingestJson.rejected).toBe(1);

    // Check existing item price was auto-updated in D1
    const updatedRow = await env.DB.prepare(`SELECT price_clp, discount_pct, status FROM products WHERE ml_item_id = 'MLC2410000001'`).first<{
      price_clp: number;
      discount_pct: number;
      status: string;
    }>();
    expect(updatedRow?.price_clp).toBe(12990);
    expect(updatedRow?.discount_pct).toBe(48);
    expect(updatedRow?.status).toBe('published');

    // Find newly queued item
    const queuedRow = await env.DB.prepare(`SELECT id, status FROM products WHERE ml_item_id = 'MLC2998887777'`).first<{
      id: string;
      status: string;
    }>();
    expect(queuedRow?.status).toBe('pending_link');

    // Attempt bulk-publish with external shortener (must be rejected) + valid Mercado Libre affiliate URL
    const badPublish = await req('/api/admin/inbox/bulk-publish', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({
        items: [{ id: queuedRow!.id, affiliateUrl: 'https://bit.ly/prohibido' }],
      }),
    });
    const badJson = (await badPublish.json()) as { published: number; errors: string[] };
    expect(badJson.published).toBe(0);
    expect(badJson.errors.length).toBe(1);

    const goodPublish = await req('/api/admin/inbox/bulk-publish', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({
        items: [
          {
            id: queuedRow!.id,
            affiliateUrl: 'https://mercadolibre.cl/sec/testAff123',
            shortPitch: 'Excelentes audífonos gamer para adolescentes bajo $20.000.',
          },
        ],
      }),
    });
    expect(goodPublish.status).toBe(200);
    const goodJson = (await goodPublish.json()) as { published: number };
    expect(goodJson.published).toBe(1);

    const ofertasAfter = await req('/ofertas');
    expect(await ofertasAfter.text()).toContain('Audífonos Bluetooth Gamer RGB');
  });

  it('supports nested R2 keys, live market trends radar, multi-photo gallery and embedded product videos', async () => {
    // Store an image under nested R2 key and verify /img/r2/... serves it
    const fakeWebp = new Uint8Array([82, 73, 70, 70, 0, 0, 0, 0, 87, 69, 66, 80]);
    await env.IMAGES.put('products/test123/0.webp', fakeWebp, {
      httpMetadata: { contentType: 'image/webp' },
    });
    const r2Res = await req('/img/r2/products/test123/0.webp');
    expect(r2Res.status).toBe(200);
    expect(r2Res.headers.get('content-type')).toBe('image/webp');

    // Push live market trends via API
    const trRes = await req('/api/admin/trends/refresh', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer test-ingest-token-2026',
      },
      body: JSON.stringify({
        trends: [
          {
            keyword: 'calendario de adviento',
            slug: 'calendario-de-adviento',
            bucket: 'growth',
            rank: 1,
            score: 333,
            mlSearchUrl: 'https://listado.mercadolibre.cl/calendario-de-adviento',
            images: ['/img/r2/products/test123/0.webp'],
          },
        ],
      }),
    });
    expect(trRes.status).toBe(200);

    // Ingest a product with multi-photo gallery, YouTube demo video & trend badge
    const ingRes = await req('/api/admin/ingest', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer test-ingest-token-2026',
      },
      body: JSON.stringify({
        source: 'trends_scraper',
        autoPublish: true,
        mirrorMedia: false,
        items: [
          {
            mlItemId: 'TRENDCAPIBARA',
            title: 'Peluche Capibara con Mochila Tortuga Viral 35 cm',
            publicMlUrl: 'https://listado.mercadolibre.cl/peluche-capibara',
            imageUrl: '/img/r2/products/test123/0.webp',
            galleryImages: [
              '/img/r2/products/test123/0.webp',
              '/img/card/juguetes?label=Vista2',
            ],
            videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
            videoTitle: 'Unboxing Peluche Capibara Viral',
            videoDuration: '2:10',
            videoType: 'youtube',
            trendBadge: 'Viral TikTok Chile',
            trendScore: 98,
            priceClp: 14990,
            originalPriceClp: 21990,
            isFull: true,
            sellerReputation: 'green',
          },
        ],
      }),
    });
    expect(ingRes.status).toBe(200);

    // Home should show live market trends strip + video quick-play button on cards
    const homeHtml = await (await req('/')).text();
    expect(homeHtml).toContain('Lo que más se');
    expect(homeHtml).toContain('calendario de adviento');
    expect(homeHtml).toContain('data-video-play=');
    expect(homeHtml).toContain('id="video-dialog"');

    // Product detail page should show multi-photo gallery thumbnails, video player stage & VideoObject JSON-LD
    const slugRow = await env.DB.prepare(`SELECT slug FROM products WHERE ml_item_id = 'TRENDCAPIBARA'`).first<{ slug: string }>();
    const prodHtml = await (await req(`/producto/${slugRow!.slug}`)).text();
    expect(prodHtml).toContain('data-product-gallery');
    expect(prodHtml).toContain('data-gallery-thumb="1"');
    expect(prodHtml).toContain('data-gallery-video-tab');
    expect(prodHtml).toContain('"@type":"VideoObject"');
    expect(prodHtml).toContain('Viral TikTok Chile');
  });

  it('expires stale deals (>24h) automatically via Cron maintenance handler', async () => {
    const expiredIso = new Date(Date.now() - 2 * 3600 * 1000).toISOString();
    await env.DB.prepare(`UPDATE products SET is_deal = 1, deal_expires_at = ? WHERE id = 'prod-08'`)
      .bind(expiredIso)
      .run();

    const cronRes = await runScheduledMaintenance(env, 'test_offline');
    expect(cronRes.dealsExpired).toBeGreaterThanOrEqual(1);

    const row = await env.DB.prepare(`SELECT is_deal, deal_expires_at FROM products WHERE id = 'prod-08'`).first<{
      is_deal: number;
      deal_expires_at: string | null;
    }>();
    expect(row?.is_deal).toBe(0);
    expect(row?.deal_expires_at).toBeNull();
  });

  it('audits normal links, bulk-updates official ML referral links, supports affiliate ingest and optional matt fallback', async () => {
    // 1. /admin/afiliados renders monetization center
    const affPage = await req('/admin/afiliados', { headers: { Cookie: adminCookie } });
    expect(affPage.status).toBe(200);
    const affHtml = await affPage.text();
    expect(affHtml).toContain('Centro de Links Referidos de Mercado Libre Chile');
    expect(affHtml).toContain('mercadolibre.cl/afiliados/linkbuilder');

    // 2. /api/admin/affiliates/missing reports seed products that still have plain listado. links
    const missingRes = await req('/api/admin/affiliates/missing?filter=missing', {
      headers: { Authorization: 'Bearer test-ingest-token-2026' },
    });
    expect(missingRes.status).toBe(200);
    const missingData = (await missingRes.json()) as {
      ok: boolean;
      stats: { total: number; verifiedOfficial: number; missingAffiliate: number; listadoUrls: number };
      items: Array<{ id: string }>;
    };
    expect(missingData.ok).toBe(true);
    expect(missingData.stats.missingAffiliate).toBeGreaterThan(0);

    // 3. Rejects normal non-affiliate URL in bulk-update
    const badBulk = await req('/api/admin/affiliates/bulk-update', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer test-ingest-token-2026' },
      body: JSON.stringify({
        items: [{ id: 'prod-02', affiliateUrl: 'https://listado.mercadolibre.cl/lego-creator' }],
      }),
    });
    const badBulkJson = (await badBulk.json()) as { updated: number; errors: string[] };
    expect(badBulkJson.updated).toBe(0);
    expect(badBulkJson.errors.length).toBe(1);

    // 4. Accepts official meli.la link + individual product publicMlUrl on already-published product
    const goodBulk = await req('/api/admin/affiliates/bulk-update', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer test-ingest-token-2026' },
      body: JSON.stringify({
        items: [
          {
            id: 'prod-02',
            publicMlUrl: 'https://www.mercadolibre.cl/p/MLC2410000002',
            affiliateUrl: 'https://meli.la/2TestRef99',
          },
        ],
      }),
    });
    expect(goodBulk.status).toBe(200);
    const goodBulkJson = (await goodBulk.json()) as { ok: boolean; updated: number };
    expect(goodBulkJson.ok).toBe(true);
    expect(goodBulkJson.updated).toBe(1);

    // 5. PATCH single product affiliate link works
    const patchRes = await req('/api/admin/products/prod-03/links', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ affiliateUrl: 'https://mercadolibre.cl/sec/3PatchRef' }),
    });
    expect(patchRes.status).toBe(200);
    expect(((await patchRes.json()) as { affiliateKind: string }).affiliateKind).toBe('short_official');

    // 6. Ingesting a new product that already carries a verified affiliateUrl auto-publishes it with referral intact
    const affIngest = await req('/api/admin/ingest', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer test-ingest-token-2026' },
      body: JSON.stringify({
        source: 'bookmarklet',
        mirrorMedia: false,
        items: [
          {
            mlItemId: 'MLC55667788',
            title: 'Termo Stanley Clásico 1L Original Verde',
            publicMlUrl: 'https://www.mercadolibre.cl/p/MLC55667788',
            affiliateUrl: 'https://mercadolibre.cl/sec/StanRef01',
            priceClp: 49990,
            originalPriceClp: 64990,
            isFull: true,
            sellerReputation: 'green',
          },
        ],
      }),
    });
    expect(affIngest.status).toBe(200);
    const stanRow = await env.DB.prepare(
      `SELECT status, affiliate_url, slug FROM products WHERE ml_item_id = 'MLC55667788'`
    ).first<{ status: string; affiliate_url: string; slug: string }>();
    expect(stanRow?.status).toBe('published');
    expect(stanRow?.affiliate_url).toBe('https://mercadolibre.cl/sec/StanRef01');

    // 7. Enabling matt_word + matt_tool fallback appends tracking params to products without /sec/,
    //    while keeping official /sec/ and meli.la links completely untouched
    const saveSettings = await req('/api/admin/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({
        ml_affiliate_matt_word: 'diego_test',
        ml_affiliate_matt_tool: '99112233',
        ml_affiliate_auto_fallback: '1',
      }),
    });
    expect(saveSettings.status).toBe(200);

    // Product WITH official /sec/ link keeps its exact /sec/ URL on its main CTA
    const prodWithRef = await (await req(`/producto/${stanRow!.slug}`)).text();
    const mainCtaMatch = prodWithRef.match(/<a\s+href="([^"]+)"[^>]*data-main-cta/);
    expect(mainCtaMatch?.[1]).toBe('https://mercadolibre.cl/sec/StanRef01');

    // Product WITHOUT official link gets automatic fallback params on its main CTA
    const prodWithoutRef = await (await req('/producto/pizarra-magica-lcd-10-pulgadas')).text();
    const fallbackCtaMatch = prodWithoutRef.match(/<a\s+href="([^"]+)"[^>]*data-main-cta/);
    expect(fallbackCtaMatch?.[1]).toContain('matt_word=diego_test');
    expect(fallbackCtaMatch?.[1]).toContain('matt_tool=99112233');
  });
});
