import { Hono } from 'hono';
import type { Child } from 'hono/jsx';
import { desc, eq } from 'drizzle-orm';
import { buildBookmarkletCode } from '../../packages/scraper/src/bookmarklet';
import {
  getActiveLiveLists,
  getAnalyticsSummary,
  getDb,
  getMarketTrends,
  getPublishedVideoCollections,
  getRecentScrapeRuns,
  getSiteConfig,
} from '../db/queries';
import { products } from '../db/schema';
import { AUDIENCES, formatClp, OCCASIONS } from '../db/taxonomy';
import {
  clearAdminSession,
  createAdminSession,
  isAdminAuthenticated,
  verifyAdminPassword,
} from '../lib/auth';
import { formatRelativeTimeEs } from '../lib/slug';
import type { Env, SiteConfig } from '../types';

export const adminUiRoutes = new Hono<{ Bindings: Env }>();

function AdminShell({
  config,
  activeTab,
  pendingCount = 0,
  title,
  children,
}: {
  config: SiteConfig;
  activeTab: string;
  pendingCount?: number;
  title: string;
  children?: Child;
}) {
  const navItems = [
    { id: 'dashboard', href: '/admin', label: 'Analítica' },
    { id: 'ingesta', href: '/admin/ingesta', label: `Bandeja Scraping${pendingCount > 0 ? ` (${pendingCount})` : ''}` },
    { id: 'productos', href: '/admin/productos', label: 'Catálogo' },
    { id: 'videos', href: '/admin/videos', label: 'Videos TikTok/IG' },
    { id: 'ajustes', href: '/admin/ajustes', label: 'Ajustes & Listas' },
  ];

  return (
    <html lang="es-CL">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{title} | Admin {config.siteName}</title>
        <meta name="robots" content="noindex, nofollow" />
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        <link rel="stylesheet" href="/assets/styles.css" />
      </head>
      <body class="min-h-screen bg-zinc-50 text-zinc-900 antialiased">
        <header class="sticky top-0 z-30 border-b border-zinc-200 bg-zinc-950 text-white">
          <div class="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
            <div class="flex items-center gap-3">
              <a href="/admin" class="font-display text-base font-extrabold text-white">
                {config.siteName} <span class="rounded bg-rose-600 px-1.5 py-0.5 text-[10px] uppercase">Admin</span>
              </a>
              <a href="/" target="_blank" class="text-xs font-semibold text-zinc-400 hover:text-white">
                Ver sitio ↗
              </a>
            </div>
            <nav class="flex flex-wrap items-center gap-1.5">
              {navItems.map((item) => (
                <a
                  key={item.id}
                  href={item.href}
                  class={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                    activeTab === item.id
                      ? 'bg-rose-600 text-white'
                      : 'text-zinc-300 hover:bg-zinc-800 hover:text-white'
                  }`}
                >
                  {item.label}
                </a>
              ))}
              <form action="/admin/logout" method="post" class="ml-2">
                <button
                  type="submit"
                  class="rounded-lg border border-zinc-700 px-2.5 py-1.5 text-xs font-semibold text-zinc-300 hover:border-zinc-500 hover:text-white"
                >
                  Salir
                </button>
              </form>
            </nav>
          </div>
        </header>

        <main class="mx-auto max-w-7xl px-4 py-6">{children}</main>
        <div id="admin-toast" class="fixed bottom-4 right-4 z-50 hidden rounded-xl bg-zinc-950 px-4 py-3 text-sm font-bold text-white shadow-xl"></div>
        <script src="/assets/admin.js" defer></script>
      </body>
    </html>
  );
}

adminUiRoutes.get('/login', async (c) => {
  if (await isAdminAuthenticated(c)) return c.redirect('/admin');
  const config = await getSiteConfig(c.env);
  const hasError = c.req.query('error') === '1';

  return c.html(
    <html lang="es-CL">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>Acceso Admin | {config.siteName}</title>
        <meta name="robots" content="noindex, nofollow" />
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        <link rel="stylesheet" href="/assets/styles.css" />
      </head>
      <body class="flex min-h-screen items-center justify-center bg-[#FFFBF5] px-4">
        <div class="w-full max-w-sm rounded-3xl border border-amber-200 bg-white p-7 shadow-lg">
          <div class="text-center">
            <span class="inline-block rounded-xl bg-rose-600 px-3 py-1 text-xs font-extrabold text-white">
              Panel Privado
            </span>
            <h1 class="mt-3 font-display text-2xl font-extrabold text-zinc-950">{config.siteName}</h1>
            <p class="mt-1 text-xs text-zinc-500">Gestiona ofertas scrapeadas, links de afiliado y métricas.</p>
          </div>

          {hasError && (
            <div class="mt-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
              Clave incorrecta. Revisa ADMIN_PASSWORD en tus variables de Cloudflare.
            </div>
          )}

          <form action="/admin/login" method="post" class="mt-5 space-y-4">
            <div>
              <label for="password" class="block text-xs font-bold text-zinc-700">
                Clave de Administrador
              </label>
              <input
                id="password"
                name="password"
                type="password"
                required
                autofocus
                class="mt-1.5 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm focus:border-rose-500 focus:bg-white focus:outline-none"
              />
            </div>
            <button
              type="submit"
              class="w-full rounded-xl bg-zinc-950 py-2.5 text-sm font-extrabold text-white hover:bg-rose-600"
            >
              Ingresar al Panel
            </button>
          </form>

          <p class="mt-5 text-center text-xs text-zinc-400">
            <a href="/" class="hover:text-zinc-700">← Volver al sitio público</a>
          </p>
        </div>
      </body>
    </html>
  );
});

adminUiRoutes.post('/login', async (c) => {
  const body = await c.req.parseBody();
  const password = typeof body.password === 'string' ? body.password : '';
  const ok = await verifyAdminPassword(c.env, password);
  if (!ok) {
    return c.redirect('/admin/login?error=1');
  }
  await createAdminSession(c);
  return c.redirect('/admin');
});

adminUiRoutes.post('/logout', (c) => {
  clearAdminSession(c);
  return c.redirect('/admin/login');
});

// Middleware de protección para todas las vistas /admin/*
adminUiRoutes.use('*', async (c, next) => {
  if (c.req.path === '/admin/login' || c.req.path === '/admin/logout') {
    await next();
    return;
  }
  if (!(await isAdminAuthenticated(c))) {
    return c.redirect('/admin/login');
  }
  await next();
});

async function getPendingCount(env: Env): Promise<number> {
  const row = await env.DB.prepare(`SELECT COUNT(*) AS cnt FROM products WHERE status = 'pending_link'`).first<{ cnt: number }>();
  return Number(row?.cnt || 0);
}

// 1. Dashboard & Analítica
adminUiRoutes.get('/', async (c) => {
  const days = Math.min(90, Math.max(1, Number(c.req.query('days') || 7)));
  const [config, stats, pendingCount, runs] = await Promise.all([
    getSiteConfig(c.env),
    getAnalyticsSummary(c.env, days),
    getPendingCount(c.env),
    getRecentScrapeRuns(c.env, 5),
  ]);

  const maxDayVal = Math.max(1, ...stats.byDay.map((d) => Math.max(Number(d.views), Number(d.clicks))));

  return c.html(
    <AdminShell config={config} activeTab="dashboard" pendingCount={pendingCount} title="Analítica">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 class="font-display text-2xl font-extrabold text-zinc-950">Resumen y Analítica</h1>
          <p class="text-xs text-zinc-500">Métricas reales guardadas en Cloudflare D1 (últimos {days} días).</p>
        </div>
        <div class="flex gap-2 text-xs font-bold">
          {[7, 30].map((d) => (
            <a
              key={d}
              href={`/admin?days=${d}`}
              class={`rounded-lg px-3 py-1.5 ${days === d ? 'bg-zinc-950 text-white' : 'border border-zinc-200 bg-white text-zinc-700'}`}
            >
              Últimos {d} días
            </a>
          ))}
        </div>
      </div>

      {/* KPIs */}
      <div class="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <div class="rounded-2xl border border-zinc-200 bg-white p-4">
          <div class="text-[11px] font-bold uppercase text-zinc-500">Visitas</div>
          <div class="mt-1 font-display text-2xl font-extrabold text-zinc-950">{stats.views}</div>
        </div>
        <div class="rounded-2xl border border-zinc-200 bg-white p-4">
          <div class="text-[11px] font-bold uppercase text-zinc-500">Clics a ML</div>
          <div class="mt-1 font-display text-2xl font-extrabold text-rose-600">{stats.clicks}</div>
        </div>
        <div class="rounded-2xl border border-zinc-200 bg-white p-4">
          <div class="text-[11px] font-bold uppercase text-zinc-500">CTR Saliente</div>
          <div class="mt-1 font-display text-2xl font-extrabold text-emerald-600">{stats.ctr}%</div>
        </div>
        <div class="rounded-2xl border border-zinc-200 bg-white p-4">
          <div class="text-[11px] font-bold uppercase text-zinc-500">Publicados</div>
          <div class="mt-1 font-display text-2xl font-extrabold text-zinc-950">{stats.catalog.published}</div>
        </div>
        <div class="rounded-2xl border border-zinc-200 bg-white p-4">
          <div class="text-[11px] font-bold uppercase text-zinc-500">Ofertas 24h</div>
          <div class="mt-1 font-display text-2xl font-extrabold text-amber-600">{stats.catalog.activeDeals}</div>
        </div>
        <a href="/admin/ingesta" class="rounded-2xl border border-rose-200 bg-rose-50 p-4 transition hover:bg-rose-100">
          <div class="text-[11px] font-bold uppercase text-rose-700">Bandeja Scraping</div>
          <div class="mt-1 font-display text-2xl font-extrabold text-rose-700">{stats.catalog.pendingLink}</div>
          <div class="text-[10px] font-semibold text-rose-600">Esperando link ML →</div>
        </a>
      </div>

      {/* Fuentes + Videos */}
      <div class="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div class="rounded-2xl border border-zinc-200 bg-white p-5">
          <h2 class="font-display text-base font-extrabold text-zinc-950">De dónde viene el tráfico</h2>
          <div class="mt-3 overflow-x-auto">
            <table class="w-full text-left text-xs">
              <thead>
                <tr class="border-b border-zinc-100 text-zinc-500">
                  <th class="py-2">Fuente</th>
                  <th class="py-2 text-right">Visitas</th>
                  <th class="py-2 text-right">Clics ML</th>
                  <th class="py-2 text-right">CTR</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-zinc-100">
                {stats.bySource.map((row) => {
                  const v = Number(row.views);
                  const cl = Number(row.clicks);
                  const ctr = v > 0 ? ((cl / v) * 100).toFixed(1) : '—';
                  return (
                    <tr key={row.source}>
                      <td class="py-2.5 font-bold capitalize text-zinc-900">{row.source}</td>
                      <td class="py-2.5 text-right">{v}</td>
                      <td class="py-2.5 text-right font-bold text-rose-600">{cl}</td>
                      <td class="py-2.5 text-right text-zinc-600">{ctr}{ctr !== '—' ? '%' : ''}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div class="rounded-2xl border border-zinc-200 bg-white p-5">
          <h2 class="font-display text-base font-extrabold text-zinc-950">Rendimiento por Video TikTok / Reels</h2>
          <div class="mt-3 overflow-x-auto">
            <table class="w-full text-left text-xs">
              <thead>
                <tr class="border-b border-zinc-100 text-zinc-500">
                  <th class="py-2">Colección (/v/slug)</th>
                  <th class="py-2 text-right">Visitas</th>
                  <th class="py-2 text-right">Clics ML</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-zinc-100">
                {stats.topVideos.length === 0 ? (
                  <tr>
                    <td colspan={3} class="py-4 text-center text-zinc-400">Sin eventos de videos aún.</td>
                  </tr>
                ) : (
                  stats.topVideos.map((v) => (
                    <tr key={v.video_slug}>
                      <td class="py-2.5 font-bold text-zinc-900">
                        <a href={`/v/${v.video_slug}`} target="_blank" class="hover:text-rose-600">
                          /v/{v.video_slug}
                        </a>
                      </td>
                      <td class="py-2.5 text-right">{v.views}</td>
                      <td class="py-2.5 text-right font-bold text-rose-600">{v.clicks}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Top productos + Evolución diaria */}
      <div class="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div class="rounded-2xl border border-zinc-200 bg-white p-5">
          <h2 class="font-display text-base font-extrabold text-zinc-950">Productos más clickeados</h2>
          <div class="mt-3 overflow-x-auto">
            <table class="w-full text-left text-xs">
              <thead>
                <tr class="border-b border-zinc-100 text-zinc-500">
                  <th class="py-2">Producto</th>
                  <th class="py-2 text-right">Precio</th>
                  <th class="py-2 text-right">Cat. ML</th>
                  <th class="py-2 text-right">Clics</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-zinc-100">
                {stats.topProducts.map((p) => (
                  <tr key={p.id}>
                    <td class="py-2.5 font-semibold text-zinc-900">
                      <a href={`/producto/${p.slug}`} target="_blank" class="hover:text-rose-600">
                        {p.title.slice(0, 48)}
                      </a>
                    </td>
                    <td class="py-2.5 text-right">{formatClp(p.price_clp)}</td>
                    <td class="py-2.5 text-right">
                      <span class={`rounded px-1.5 py-0.5 text-[10px] font-bold ${p.commission_tier >= 8 ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                        {p.commission_tier}%
                      </span>
                    </td>
                    <td class="py-2.5 text-right font-extrabold text-rose-600">{p.clicks}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div class="rounded-2xl border border-zinc-200 bg-white p-5">
          <h2 class="font-display text-base font-extrabold text-zinc-950">Actividad diaria y últimas ingestas</h2>
          <div class="mt-3 space-y-2">
            {stats.byDay.map((d) => (
              <div key={d.day} class="flex items-center gap-3 text-xs">
                <span class="w-20 shrink-0 font-mono text-zinc-500">{d.day}</span>
                <div class="flex-1 space-y-1">
                  <div
                    class="h-2 rounded-full bg-zinc-900"
                    style={`width: ${Math.max(4, Math.round((Number(d.views) / maxDayVal) * 100))}%`}
                    title={`Visitas: ${d.views}`}
                  ></div>
                  <div
                    class="h-2 rounded-full bg-rose-500"
                    style={`width: ${Math.max(4, Math.round((Number(d.clicks) / maxDayVal) * 100))}%`}
                    title={`Clics: ${d.clicks}`}
                  ></div>
                </div>
                <span class="w-24 shrink-0 text-right font-semibold text-zinc-700">
                  {d.views}v / <span class="text-rose-600">{d.clicks}c</span>
                </span>
              </div>
            ))}
          </div>

          <div class="mt-5 border-t border-zinc-100 pt-4">
            <h3 class="text-xs font-extrabold uppercase text-zinc-500">Últimas corridas del Scraper / Cron</h3>
            <ul class="mt-2 space-y-1.5 text-xs text-zinc-600">
              {runs.map((r) => (
                <li key={r.id} class="flex items-center justify-between gap-2">
                  <span>
                    <strong class="text-zinc-900">{r.source}</strong> ({r.status}): +{r.itemsQueued} bandeja, {r.itemsUpdated} actualizados
                  </span>
                  <span class="text-zinc-400">{formatRelativeTimeEs(r.createdAt)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </AdminShell>
  );
});

// 2. Bandeja de Scraping + Pegado masivo de links de afiliado + Bookmarklet + CLI
adminUiRoutes.get('/ingesta', async (c) => {
  const db = getDb(c.env);
  const [config, pending, runs, trends] = await Promise.all([
    getSiteConfig(c.env),
    db.select().from(products).where(eq(products.status, 'pending_link')).orderBy(desc(products.trendScore), desc(products.discountPct)),
    getRecentScrapeRuns(c.env, 10),
    getMarketTrends(c.env, 24),
  ]);

  const token = c.env.INGEST_TOKEN || 'local-dev-ingest-token-regalos-cl-2026';
  const bookmarkletHref = buildBookmarkletCode(config.siteUrl, token);
  const cliCmd = `pnpm scrape:trends --site=${config.siteUrl} --token=${token}`;

  return c.html(
    <AdminShell config={config} activeTab="ingesta" pendingCount={pending.length} title="Bandeja Scraping">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 class="font-display text-2xl font-extrabold text-zinc-950">Bandeja de Ofertas Scrapeadas</h1>
          <p class="text-xs text-zinc-600">
            Flujo de 10 segundos: copia las URLs detectadas → genera tus links en bloque en tu Central de Afiliados de Mercado Libre (PC) → pégalos aquí para publicar al tiro.
          </p>
        </div>
        <button
          type="button"
          id="btn-run-cron"
          class="rounded-xl bg-zinc-950 px-4 py-2 text-xs font-extrabold text-white hover:bg-rose-600"
        >
          Ejecutar Cron / Mantenimiento ahora
        </button>
      </div>

      {/* Radar en vivo de Tendencias Mercado Libre Chile + Scraper Fotos & Videos */}
      <div class="mt-5 rounded-2xl border-2 border-rose-200 bg-gradient-to-br from-rose-50 via-white to-amber-50 p-5">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span class="inline-flex items-center gap-1 rounded-full bg-rose-600 px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-white">
              En vivo · tendencias.mercadolibre.cl
            </span>
            <h2 class="mt-1.5 font-display text-lg font-extrabold text-zinc-950">
              Radar de Tendencias Chile + Scraper de Fotos, Galerías y Videos
            </h2>
            <p class="mt-0.5 text-xs text-zinc-600">
              Extrae en 1 clic lo que más busca y compra la gente en Chile hoy, con galería de fotos reales (espejadas en R2) y video unboxing/demo.
            </p>
          </div>
          <div class="flex flex-wrap gap-2">
            <button
              type="button"
              id="btn-refresh-trends"
              class="rounded-xl border border-zinc-300 bg-white px-3.5 py-2 text-xs font-extrabold text-zinc-900 hover:bg-zinc-100"
            >
              Actualizar Tendencias ML
            </button>
            <button
              type="button"
              id="btn-scrape-top-trends"
              class="rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-rose-700"
            >
              Scrapear Top 4 Tendencias (Fotos + Video)
            </button>
          </div>
        </div>

        <form id="form-scrape-keyword" class="mt-4 flex flex-wrap items-center gap-2">
          <input
            name="keyword"
            required
            placeholder="Scrapear cualquier producto o tendencia en Chile (ej: capibara peluche, labubu, bloques magneticos, calendario adviento)..."
            class="min-w-[260px] flex-1 rounded-xl border border-zinc-300 bg-white px-3.5 py-2 text-xs font-semibold focus:border-rose-500 focus:outline-none"
          />
          <label class="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-bold text-zinc-700">
            <input type="checkbox" name="autoPublish" /> Publicar directo
          </label>
          <button
            type="submit"
            class="rounded-xl bg-zinc-950 px-4 py-2 text-xs font-extrabold text-white hover:bg-rose-600"
          >
            Scrapear ahora
          </button>
        </form>

        {trends.length > 0 && (
          <div class="mt-4">
            <p class="text-[11px] font-extrabold uppercase tracking-wider text-zinc-500">
              Tendencias reales hoy en Mercado Libre Chile ({trends.length}) — haz clic en cualquiera para scrapear sus fotos y video:
            </p>
            <div class="mt-2 flex flex-wrap gap-2">
              {trends.slice(0, 18).map((tr) => {
                let thumb = '';
                try {
                  const imgs = JSON.parse(tr.sampleImagesJson || '[]');
                  if (Array.isArray(imgs) && typeof imgs[0] === 'string') thumb = imgs[0];
                } catch {}
                return (
                  <button
                    key={tr.id}
                    type="button"
                    data-scrape-trend={tr.keyword}
                    class="inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-white py-1.5 pl-1.5 pr-3 text-xs font-bold text-zinc-800 shadow-2xs transition hover:border-rose-400 hover:bg-rose-50"
                  >
                    {thumb && <img src={thumb} alt="" class="h-7 w-7 rounded-lg object-contain bg-white" loading="lazy" />}
                    <span class="capitalize">{tr.keyword}</span>
                    {tr.bucket === 'growth' && tr.score >= 25 && (
                      <span class="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-extrabold text-rose-700">
                        +{Math.round(tr.score)}%
                      </span>
                    )}
                    {tr.bucket === 'revenue' && (
                      <span class="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-800">
                        #{tr.rankPos} ventas
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Herramientas de extracción: Bookmarklet + CLI + Pegado JSON */}
      <div class="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div class="rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
          <div class="text-xs font-extrabold uppercase text-amber-900">Modo 1 · Bookmarklet 1-Clic ($0)</div>
          <p class="mt-1 text-xs text-zinc-700">
            Arrastra este botón a tu barra de marcadores. Cuando abras <code class="font-mono">mercadolibre.cl/ofertas</code> o cualquier producto en tu Chrome en Chile, hazle clic y enviará las ofertas directo aquí (sin bloqueo de datacenter).
          </p>
          <div class="mt-3 flex flex-wrap items-center gap-2">
            <a
              href={bookmarkletHref}
              class="inline-block rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-extrabold text-white shadow-xs"
            >
              ⚡ Enviar a {config.siteName}
            </a>
            <button
              type="button"
              data-copy-text={bookmarkletHref}
              class="rounded-xl border border-amber-300 bg-white px-3 py-2 text-xs font-bold text-zinc-800 hover:bg-amber-100"
            >
              Copiar código
            </button>
          </div>
        </div>

        <div class="rounded-2xl border border-zinc-200 bg-white p-4">
          <div class="text-xs font-extrabold uppercase text-zinc-700">Modo 2 · Runner CLI Local (IP Chile)</div>
          <p class="mt-1 text-xs text-zinc-600">
            Corre Playwright desde tu PC en Chile (usa <code class="font-mono">--headful</code> la primera vez para guardar sesión en <code class="font-mono">./ml-profile</code>, o <code class="font-mono">--mode=refresh</code> para actualizar precios de todo tu catálogo).
          </p>
          <pre class="mt-2 overflow-x-auto rounded-lg bg-zinc-950 p-2.5 font-mono text-[11px] text-emerald-300">{cliCmd}</pre>
          <button
            type="button"
            data-copy-text={cliCmd}
            class="mt-2 rounded-lg border border-zinc-200 px-2.5 py-1 text-[11px] font-bold text-zinc-700 hover:bg-zinc-100"
          >
            Copiar comando
          </button>
        </div>

        <div class="rounded-2xl border border-zinc-200 bg-white p-4">
          <div class="text-xs font-extrabold uppercase text-zinc-700">Modo 3 · Pegar JSON manual / Fallback CSP</div>
          <p class="mt-1 text-xs text-zinc-600">
            Si el bookmarklet copió el JSON al portapapeles, pégalo aquí para ingestar en 1 clic:
          </p>
          <textarea
            id="raw-ingest-json"
            rows={3}
            placeholder='{"source":"bookmarklet","items":[...]}'
            class="mt-2 w-full rounded-xl border border-zinc-200 bg-zinc-50 p-2 font-mono text-[11px]"
          ></textarea>
          <button
            type="button"
            id="btn-submit-raw-ingest"
            class="mt-2 w-full rounded-xl bg-zinc-900 py-2 text-xs font-extrabold text-white hover:bg-rose-600"
          >
            Procesar JSON en Bandeja
          </button>
        </div>
      </div>

      {/* Pegado masivo de enlaces de afiliado */}
      <div class="mt-6 rounded-2xl border border-zinc-200 bg-white p-5">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <h2 class="font-display text-lg font-extrabold text-zinc-950">
            Pendientes de enlace de afiliado ({pending.length})
          </h2>
          {pending.length > 0 && (
            <button
              type="button"
              id="btn-copy-pending-urls"
              class="rounded-xl bg-sky-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-sky-700"
            >
              1. Copiar las {pending.length} URLs para el Generador ML
            </button>
          )}
        </div>

        {pending.length === 0 ? (
          <p class="mt-4 rounded-xl bg-zinc-50 p-6 text-center text-sm text-zinc-500">
            No hay ofertas pendientes. Ejecuta el Bookmarklet en Mercado Libre o corre <code class="font-mono">pnpm scrape:ml</code> para llenar la bandeja.
          </p>
        ) : (
          <>
            <div class="mt-4 rounded-xl border border-sky-200 bg-sky-50/60 p-4">
              <label for="bulk-affiliate-urls" class="block text-xs font-extrabold text-sky-950">
                2. Pega aquí los enlaces de afiliado generados por Mercado Libre (1 por línea, en el mismo orden de la tabla):
              </label>
              <textarea
                id="bulk-affiliate-urls"
                rows={4}
                placeholder={'https://mercadolibre.cl/sec/...\nhttps://mercadolibre.cl/sec/...'}
                class="mt-2 w-full rounded-xl border border-sky-200 bg-white p-2.5 font-mono text-xs"
              ></textarea>
              <div class="mt-2.5 flex flex-wrap gap-2">
                <button
                  type="button"
                  id="btn-match-bulk-urls"
                  class="rounded-xl border border-sky-400 bg-white px-3.5 py-2 text-xs font-extrabold text-sky-900 hover:bg-sky-100"
                >
                  Rellenar filas automáticamente
                </button>
                <button
                  type="button"
                  id="btn-publish-inbox"
                  class="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-emerald-700"
                >
                  3. Publicar filas con enlace de afiliado
                </button>
              </div>
            </div>

            <div class="mt-4 space-y-3" id="inbox-list">
              {pending.map((item, idx) => (
                <div
                  key={item.id}
                  data-inbox-row={item.id}
                  data-public-url={item.publicMlUrl}
                  class="rounded-2xl border border-zinc-200 p-4"
                >
                  <div class="flex flex-wrap items-start justify-between gap-3">
                    <div class="flex items-start gap-3">
                      <span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-zinc-900 text-xs font-extrabold text-white">
                        {idx + 1}
                      </span>
                      {item.imageUrl && (
                        <img
                          src={item.imageUrl}
                          alt=""
                          class="h-14 w-14 shrink-0 rounded-xl border border-zinc-200 bg-white object-contain p-1"
                          loading="lazy"
                        />
                      )}
                      <div>
                        <div class="flex flex-wrap items-center gap-1.5">
                          <span class="font-mono text-[11px] font-bold text-zinc-500">{item.mlItemId}</span>
                          {item.trendBadge && (
                            <span class="rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-extrabold text-amber-900">
                              {item.trendBadge}
                            </span>
                          )}
                          {item.discountPct > 0 && (
                            <span class="rounded bg-rose-100 px-1.5 py-0.5 text-[11px] font-extrabold text-rose-700">
                              -{item.discountPct}% OFF
                            </span>
                          )}
                          {item.videoUrl && (
                            <span class="rounded bg-zinc-900 px-1.5 py-0.5 text-[11px] font-bold text-amber-300">
                              ▶ Video {item.videoDuration || ''}
                            </span>
                          )}
                          {item.isFull === 1 && (
                            <span class="rounded bg-emerald-100 px-1.5 py-0.5 text-[11px] font-bold text-emerald-700">
                              Full
                            </span>
                          )}
                          <span class="rounded bg-zinc-100 px-1.5 py-0.5 text-[11px] font-bold text-zinc-700">
                            Comisión ~{item.commissionTier}%
                          </span>
                        </div>
                        <h3 class="mt-1 font-display text-sm font-bold text-zinc-950">{item.title}</h3>
                        <div class="mt-0.5 text-xs text-zinc-600">
                          <strong class="text-zinc-900">{formatClp(item.priceClp)}</strong>
                          {item.originalPriceClp && (
                            <span class="ml-1.5 line-through text-zinc-400">{formatClp(item.originalPriceClp)}</span>
                          )}{' '}
                          ·{' '}
                          <a href={item.publicMlUrl} target="_blank" rel="noopener noreferrer" class="text-sky-600 underline">
                            Abrir en ML ↗
                          </a>
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      data-delete-product={item.id}
                      class="rounded-lg border border-red-200 px-2.5 py-1 text-xs font-bold text-red-600 hover:bg-red-50"
                    >
                      Descartar
                    </button>
                  </div>

                  <div class="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <input
                      type="url"
                      data-field="affiliateUrl"
                      placeholder="Pega aquí el link oficial de afiliado (mercadolibre.cl/sec/... o meli.la/...)"
                      class="w-full rounded-xl border border-zinc-300 bg-zinc-50 px-3 py-2 font-mono text-xs focus:border-emerald-500 focus:bg-white focus:outline-none"
                    />
                    <input
                      type="text"
                      data-field="shortPitch"
                      value={item.shortPitch}
                      placeholder="Resumen honesto: para quién sirve y por qué vale la pena"
                      class="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs focus:border-rose-500 focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Historial de corridas */}
      <div class="mt-6 rounded-2xl border border-zinc-200 bg-white p-5">
        <h2 class="font-display text-base font-extrabold text-zinc-950">Historial de Scraping y Cron</h2>
        <div class="mt-3 overflow-x-auto">
          <table class="w-full text-left text-xs">
            <thead>
              <tr class="border-b border-zinc-100 text-zinc-500">
                <th class="py-2">Fuente</th>
                <th class="py-2">Estado</th>
                <th class="py-2 text-right">Recibidos</th>
                <th class="py-2 text-right">Actualizados</th>
                <th class="py-2 text-right">A Bandeja</th>
                <th class="py-2 text-right">Rechazados</th>
                <th class="py-2 text-right">Expirados</th>
                <th class="py-2">Notas</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-zinc-100">
              {runs.map((r) => (
                <tr key={r.id}>
                  <td class="py-2 font-bold">{r.source}</td>
                  <td class="py-2">
                    <span class={`rounded px-1.5 py-0.5 text-[10px] font-bold ${r.status === 'ok' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                      {r.status}
                    </span>
                  </td>
                  <td class="py-2 text-right">{r.itemsReceived}</td>
                  <td class="py-2 text-right">{r.itemsUpdated}</td>
                  <td class="py-2 text-right font-bold text-rose-600">{r.itemsQueued}</td>
                  <td class="py-2 text-right">{r.itemsRejected}</td>
                  <td class="py-2 text-right">{r.dealsExpired}</td>
                  <td class="py-2 text-zinc-500">{r.notes || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
});

// 3. Gestor de Catálogo
adminUiRoutes.get('/productos', async (c) => {
  const db = getDb(c.env);
  const [config, allProducts, pendingCount] = await Promise.all([
    getSiteConfig(c.env),
    db.select().from(products).orderBy(desc(products.updatedAt)).limit(150),
    getPendingCount(c.env),
  ]);

  return c.html(
    <AdminShell config={config} activeTab="productos" pendingCount={pendingCount} title="Catálogo">
      <div class="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Formulario alta rápida */}
        <div class="rounded-2xl border border-zinc-200 bg-white p-5 lg:col-span-1">
          <h1 class="font-display text-lg font-extrabold text-zinc-950">Agregar producto manual</h1>
          <p class="mt-1 text-xs text-zinc-500">Carga directa con tu link de la Central de Afiliados en 20 segundos.</p>

          <form id="form-new-product" class="mt-4 space-y-3 text-xs">
            <div>
              <label class="font-bold text-zinc-700">Título del regalo *</label>
              <input name="title" required class="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2" placeholder="Ej: Set LEGO Minecraft 250 piezas" />
            </div>
            <div>
              <label class="font-bold text-zinc-700">Link oficial de Afiliado ML *</label>
              <input name="affiliateUrl" type="url" required class="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 font-mono" placeholder="https://mercadolibre.cl/sec/..." />
            </div>
            <div>
              <label class="font-bold text-zinc-700">URL pública de Mercado Libre (para refrescar precio) *</label>
              <input name="publicMlUrl" type="url" required class="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 font-mono" placeholder="https://www.mercadolibre.cl/p/MLC..." />
            </div>
            <div class="grid grid-cols-2 gap-2">
              <div>
                <label class="font-bold text-zinc-700">Precio CLP *</label>
                <input name="priceClp" type="number" required min="500" class="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2" placeholder="19990" />
              </div>
              <div>
                <label class="font-bold text-zinc-700">Precio tachado (opc.)</label>
                <input name="originalPriceClp" type="number" min="500" class="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2" placeholder="29990" />
              </div>
            </div>
            <div>
              <label class="font-bold text-zinc-700">URL de imagen principal (opcional)</label>
              <input name="imageUrl" type="url" class="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2" placeholder="https://http2.mlstatic.com/..." />
            </div>
            <div>
              <label class="font-bold text-zinc-700">Galería extra (URLs de fotos, 1 por línea)</label>
              <textarea name="galleryLines" rows={2} class="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 font-mono" placeholder="https://...\nhttps://..." />
            </div>
            <div>
              <label class="font-bold text-zinc-700">Video unboxing / demo (URL YouTube o MP4)</label>
              <input name="videoUrl" type="url" class="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 font-mono" placeholder="https://www.youtube.com/watch?v=..." />
            </div>
            <div>
              <label class="font-bold text-zinc-700">Para quién sirve y por qué elegirlo *</label>
              <textarea name="shortPitch" required rows={2} class="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2" placeholder="Ej: Ideal para niños de 6-9 años que aman armar..." />
            </div>
            <div>
              <label class="font-bold text-zinc-700">Qué revisar antes de comprar (Ojo)</label>
              <input name="watchOut" class="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2" placeholder="Ej: Requiere 2 pilas AA no incluidas" />
            </div>
            <div>
              <label class="font-bold text-zinc-700">Ocasiones (marca al menos 1)</label>
              <div class="mt-1.5 flex flex-wrap gap-1.5">
                {OCCASIONS.map((o) => (
                  <label key={o.slug} class="inline-flex items-center gap-1 rounded-lg border border-zinc-200 px-2 py-1">
                    <input type="checkbox" name="occasions" value={o.slug} checked={o.slug === 'navidad'} />
                    {o.shortName}
                  </label>
                ))}
              </div>
            </div>
            <div>
              <label class="font-bold text-zinc-700">¿Para quién? (marca al menos 1)</label>
              <div class="mt-1.5 flex flex-wrap gap-1.5">
                {AUDIENCES.map((a) => (
                  <label key={a.slug} class="inline-flex items-center gap-1 rounded-lg border border-zinc-200 px-2 py-1">
                    <input type="checkbox" name="audiences" value={a.slug} checked={a.slug === 'ninos-6-8'} />
                    {a.shortName}
                  </label>
                ))}
              </div>
            </div>
            <div class="flex flex-wrap gap-4 pt-1">
              <label class="inline-flex items-center gap-1.5 font-bold">
                <input type="checkbox" name="isFull" checked /> Envío Full
              </label>
              <label class="inline-flex items-center gap-1.5 font-bold">
                <input type="checkbox" name="isDeal" /> Oferta 24h
              </label>
              <label class="inline-flex items-center gap-1.5 font-bold">
                <input type="checkbox" name="isFeatured" /> Destacado
              </label>
            </div>
            <button
              type="submit"
              class="w-full rounded-xl bg-rose-600 py-2.5 text-xs font-extrabold text-white hover:bg-rose-700"
            >
              Publicar regalo
            </button>
          </form>
        </div>

        {/* Tabla catálogo */}
        <div class="rounded-2xl border border-zinc-200 bg-white p-5 lg:col-span-2">
          <h2 class="font-display text-lg font-extrabold text-zinc-950">
            Productos en base de datos ({allProducts.length})
          </h2>
          <div class="mt-3 overflow-x-auto">
            <table class="w-full text-left text-xs">
              <thead>
                <tr class="border-b border-zinc-100 text-zinc-500">
                  <th class="py-2">Producto</th>
                  <th class="py-2 text-right">Precio</th>
                  <th class="py-2">Estado</th>
                  <th class="py-2 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-zinc-100">
                {allProducts.map((p) => {
                  let photoCount = p.imageUrl ? 1 : 0;
                  try {
                    const g = JSON.parse(p.galleryJson || '[]');
                    if (Array.isArray(g) && g.length > photoCount) photoCount = g.length;
                  } catch {}
                  return (
                  <tr key={p.id}>
                    <td class="py-2.5 pr-3">
                      <div class="flex items-center gap-2.5">
                        {p.imageUrl && (
                          <img src={p.imageUrl} alt="" class="h-11 w-11 shrink-0 rounded-lg border border-zinc-200 bg-white object-contain p-0.5" loading="lazy" />
                        )}
                        <div class="min-w-0">
                          <div class="font-bold text-zinc-900">{p.title}</div>
                          <div class="text-[11px] text-zinc-500">
                            {p.mlItemId || 'Manual'} · {photoCount} fotos {p.videoUrl ? '· ▶ Video' : ''} {p.trendBadge ? `· ${p.trendBadge}` : ''} · Com. {p.commissionTier}% {p.isDeal === 1 ? '· OFERTA 24H' : ''}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td class="py-2.5 text-right font-bold">{formatClp(p.priceClp)}</td>
                    <td class="py-2.5">
                      <span
                        class={`rounded px-2 py-0.5 text-[10px] font-extrabold ${
                          p.status === 'published'
                            ? 'bg-emerald-100 text-emerald-800'
                            : p.status === 'pending_link'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-zinc-100 text-zinc-700'
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td class="py-2.5 text-right whitespace-nowrap">
                      {p.status === 'published' && (
                        <a href={`/producto/${p.slug}`} target="_blank" class="mr-2 font-bold text-sky-600 hover:underline">
                          Ver
                        </a>
                      )}
                      <button
                        type="button"
                        data-delete-product={p.id}
                        class="font-bold text-red-600 hover:underline"
                      >
                        Eliminar
                      </button>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminShell>
  );
});

// 4. Colecciones de Videos TikTok / Instagram Reels
adminUiRoutes.get('/videos', async (c) => {
  const db = getDb(c.env);
  const [config, collections, publishedProducts, pendingCount] = await Promise.all([
    getSiteConfig(c.env),
    getPublishedVideoCollections(c.env),
    db.select().from(products).where(eq(products.status, 'published')).orderBy(desc(products.updatedAt)).limit(100),
    getPendingCount(c.env),
  ]);

  return c.html(
    <AdminShell config={config} activeTab="videos" pendingCount={pendingCount} title="Videos TikTok/IG">
      <div class="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div class="rounded-2xl border border-zinc-200 bg-white p-5">
          <h1 class="font-display text-lg font-extrabold text-zinc-950">Nueva colección de Video</h1>
          <p class="mt-1 text-xs text-zinc-500">
            Crea una URL <code class="font-mono">/v/slug</code> y código <code class="font-mono">#05</code> para mencionar en tu TikTok o Reel.
          </p>

          <form id="form-new-video" class="mt-4 space-y-3 text-xs">
            <div class="grid grid-cols-3 gap-2">
              <div>
                <label class="font-bold text-zinc-700">Código # *</label>
                <input name="code" required placeholder="05" class="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 font-bold" />
              </div>
              <div class="col-span-2">
                <label class="font-bold text-zinc-700">Plataforma</label>
                <select name="platform" class="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2">
                  <option value="tiktok">TikTok</option>
                  <option value="instagram">Instagram Reels</option>
                  <option value="both">TikTok + Reels</option>
                </select>
              </div>
            </div>
            <div>
              <label class="font-bold text-zinc-700">Título de la colección *</label>
              <input name="title" required placeholder="Ej: 5 regalos top para niña de 6 años" class="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2" />
            </div>
            <div>
              <label class="font-bold text-zinc-700">Descripción breve *</label>
              <textarea name="description" required rows={2} placeholder="Links directos de los productos mostrados en el video..." class="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2" />
            </div>
            <div>
              <label class="font-bold text-zinc-700">URL del video (opcional)</label>
              <input name="videoUrl" type="url" placeholder="https://www.tiktok.com/@..." class="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2" />
            </div>
            <div>
              <label class="font-bold text-zinc-700">Selecciona los productos del video *</label>
              <div class="mt-1.5 max-h-48 space-y-1.5 overflow-y-auto rounded-xl border border-zinc-200 p-2.5">
                {publishedProducts.map((p) => (
                  <label key={p.id} class="flex items-start gap-2">
                    <input type="checkbox" name="productIds" value={p.id} class="mt-0.5" />
                    <span>
                      <strong>{p.title.slice(0, 44)}</strong> ({formatClp(p.priceClp)})
                    </span>
                  </label>
                ))}
              </div>
            </div>
            <button type="submit" class="w-full rounded-xl bg-rose-600 py-2.5 text-xs font-extrabold text-white hover:bg-rose-700">
              Crear colección /v/slug
            </button>
          </form>
        </div>

        <div class="rounded-2xl border border-zinc-200 bg-white p-5 lg:col-span-2">
          <h2 class="font-display text-lg font-extrabold text-zinc-950">Colecciones activas ({collections.length})</h2>
          <div class="mt-4 space-y-3">
            {collections.map((col) => (
              <div key={col.id} class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 p-4">
                <div>
                  <div class="flex items-center gap-2">
                    <span class="rounded bg-zinc-950 px-2 py-0.5 text-xs font-extrabold text-rose-400">#{col.code}</span>
                    <span class="text-xs font-bold uppercase text-zinc-500">{col.platform}</span>
                    <span class="text-xs text-zinc-400">· {col.itemCount} productos</span>
                  </div>
                  <h3 class="mt-1 font-display text-sm font-bold text-zinc-950">{col.title}</h3>
                  <div class="mt-0.5 font-mono text-xs text-sky-600">{config.siteUrl}/v/{col.slug}</div>
                </div>
                <div class="flex items-center gap-2">
                  <button
                    type="button"
                    data-copy-text={`${config.siteUrl}/v/${col.slug}`}
                    class="rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-bold text-zinc-700 hover:bg-zinc-100"
                  >
                    Copiar link
                  </button>
                  <a href={`/v/${col.slug}`} target="_blank" class="rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-bold text-white">
                    Abrir
                  </a>
                  <button type="button" data-delete-video={col.id} class="rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-bold text-red-600">
                    Borrar
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AdminShell>
  );
});

// 5. Ajustes, Temporada, Listas ML y URLs del Scraper
adminUiRoutes.get('/ajustes', async (c) => {
  const [config, lists, pendingCount] = await Promise.all([
    getSiteConfig(c.env),
    getActiveLiveLists(c.env),
    getPendingCount(c.env),
  ]);

  return c.html(
    <AdminShell config={config} activeTab="ajustes" pendingCount={pendingCount} title="Ajustes">
      <div class="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div class="rounded-2xl border border-zinc-200 bg-white p-5">
          <h1 class="font-display text-lg font-extrabold text-zinc-950">Marca, Temporada y Scraper</h1>
          <form id="form-settings" class="mt-4 space-y-3 text-xs">
            <div class="grid grid-cols-2 gap-2">
              <div>
                <label class="font-bold text-zinc-700">Nombre de marca</label>
                <input name="site_name" value={config.siteName} class="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2" />
              </div>
              <div>
                <label class="font-bold text-zinc-700">Temporada activa</label>
                <select name="season_mode" class="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2">
                  {['navidad', 'verano', 'vuelta_clases', 'madre', 'padre', 'nino', 'evergreen'].map((m) => (
                    <option key={m} value={m} selected={config.seasonMode === m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label class="font-bold text-zinc-700">URL del sitio (tu dominio .cl)</label>
              <input name="site_url" value={config.siteUrl} class="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 font-mono" />
            </div>
            <div>
              <label class="font-bold text-zinc-700">Badge superior del Hero</label>
              <input name="hero_badge" value={config.heroBadge} class="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2" />
            </div>
            <div>
              <label class="font-bold text-zinc-700">Título principal del Hero</label>
              <input name="hero_title" value={config.heroTitle} class="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2" />
            </div>
            <div>
              <label class="font-bold text-zinc-700">Subtítulo del Hero</label>
              <textarea name="hero_subtitle" rows={2} class="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2">{config.heroSubtitle}</textarea>
            </div>
            <div class="grid grid-cols-2 gap-2">
              <div>
                <label class="font-bold text-zinc-700">URL TikTok</label>
                <input name="tiktok_url" value={config.tiktokUrl} class="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2" />
              </div>
              <div>
                <label class="font-bold text-zinc-700">URL Instagram</label>
                <input name="instagram_url" value={config.instagramUrl} class="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2" />
              </div>
            </div>
            <div>
              <label class="font-bold text-zinc-700">URLs objetivo del Scraper (1 por línea)</label>
              <textarea name="scraper_targets_lines" rows={4} class="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 font-mono">
                {config.scraperTargets.join('\n')}
              </textarea>
            </div>
            <button type="submit" class="w-full rounded-xl bg-zinc-950 py-2.5 text-xs font-extrabold text-white hover:bg-rose-600">
              Guardar ajustes
            </button>
          </form>
        </div>

        <div class="rounded-2xl border border-zinc-200 bg-white p-5">
          <h2 class="font-display text-lg font-extrabold text-zinc-950">Listas oficiales en vivo de Mercado Libre</h2>
          <p class="mt-1 text-xs text-zinc-500">
            Agrega tus links de "Listas y favoritos" o búsquedas filtradas de tu Central de Afiliados para ofrecer precios 100% en vivo.
          </p>

          <form id="form-new-list" class="mt-4 space-y-2.5 rounded-xl bg-zinc-50 p-3.5 text-xs">
            <input name="title" required placeholder="Título (ej: Ofertas Juguetes bajo $20.000)" class="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2" />
            <input name="description" required placeholder="Descripción corta" class="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2" />
            <div class="grid grid-cols-3 gap-2">
              <input name="badge" value="En vivo en ML" class="rounded-lg border border-zinc-200 bg-white px-3 py-2" />
              <input name="affiliateListUrl" type="url" required placeholder="https://mercadolibre.cl/sec/..." class="col-span-2 rounded-lg border border-zinc-200 bg-white px-3 py-2 font-mono" />
            </div>
            <button type="submit" class="w-full rounded-lg bg-rose-600 py-2 font-extrabold text-white hover:bg-rose-700">
              Agregar lista oficial
            </button>
          </form>

          <div class="mt-4 space-y-2">
            {lists.map((l) => (
              <div key={l.id} class="flex items-center justify-between gap-2 rounded-xl border border-zinc-200 p-3 text-xs">
                <div>
                  <div class="font-bold text-zinc-900">{l.title}</div>
                  <div class="text-zinc-500">{l.affiliateListUrl}</div>
                </div>
                <button type="button" data-delete-list={l.id} class="font-bold text-red-600 hover:underline">
                  Quitar
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AdminShell>
  );
});
