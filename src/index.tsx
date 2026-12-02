import { Hono } from 'hono';
import { publicRoutes } from './routes/public';
import { socialRoutes } from './routes/social';
import { mediaRoutes } from './routes/media';
import { eventRoutes } from './routes/events';
import { adminApiRoutes } from './routes/admin-api';
import { adminUiRoutes } from './routes/admin-ui';
import { runScheduledMaintenance } from './lib/scraper-cron';
import { getSiteConfig } from './db/queries';
import { Layout } from './components/Layout';
import { Mascot } from './components/Brand';
import { Icon } from './components/Icon';
import { occasionVisual, TONES } from './components/theme';
import { OCCASIONS } from './db/taxonomy';
import type { Env } from './types';

export const app = new Hono<{ Bindings: Env }>();

app.get('/api/health', async (c) => {
  const row = await c.env.DB.prepare('SELECT 1 AS ok').first<{ ok: number }>();
  return c.json({ ok: row?.ok === 1, timestamp: new Date().toISOString() });
});

app.route('/', mediaRoutes);
app.route('/', socialRoutes);
app.route('/', publicRoutes);
app.route('/api/events', eventRoutes);
app.route('/api/admin', adminApiRoutes);
app.route('/admin', adminUiRoutes);

app.notFound(async (c) => {
  const config = await getSiteConfig(c.env).catch(() => ({
    siteName: 'RegaloJusto',
    siteTagline: 'Regalos en Mercado Libre Chile',
    siteUrl: 'http://localhost:8787',
    seasonMode: 'navidad',
    heroBadge: '',
    heroTitle: '',
    heroSubtitle: '',
    tiktokUrl: 'https://www.tiktok.com',
    instagramUrl: 'https://www.instagram.com',
    affiliateDisclosure: 'Algunos enlaces son de afiliado de Mercado Libre Chile.',
    affiliateMattWord: '',
    affiliateMattTool: '',
    affiliateTag: 'regalojusto',
    affiliateAutoFallback: false,
    affiliateProfileUrl: '',
    scraperTargets: [],
  }));

  return c.html(
    <Layout
      config={config}
      title="Página no encontrada"
      description="No encontramos esa guía de regalos."
      pagePath="/404"
      noindex
    >
      <section class="relative mx-auto max-w-3xl px-4 pb-6 pt-10 text-center sm:pt-16">
        <div class="dots-bg pointer-events-none absolute inset-x-0 top-0 h-80 opacity-60 [mask-image:radial-gradient(closest-side,#000,transparent)]"></div>
        <p class="relative flex items-center justify-center font-display text-[7.5rem] font-extrabold leading-none tracking-[-0.06em] text-ink sm:text-[10.5rem]" aria-label="Error 404">
          <span aria-hidden="true">4</span>
          <Mascot mood="confused" class="-mx-1 h-[0.95em] w-[0.95em]" />
          <span aria-hidden="true">4</span>
        </p>
        <h1 class="relative mt-3 font-display text-[2rem] font-extrabold leading-tight text-ink sm:text-[2.6rem]">Este regalo se nos perdió</h1>
        <p class="relative mx-auto mt-2 max-w-md text-[0.95rem] leading-relaxed text-ink-500">
          Puede que la oferta haya caducado o que el enlace cambiara. Busca otro regalo o mira lo que está en oferta hoy.
        </p>
        <form action="/buscar" method="get" class="relative mx-auto mt-6 flex max-w-md items-center gap-2 rounded-2xl border-2 border-ink bg-white p-1.5 pl-3.5 shadow-pop">
          <Icon name="search" class="h-5 w-5 shrink-0 text-coral-500" strokeWidth={2.4} />
          <input
            type="search"
            name="q"
            enterkeyhint="search"
            placeholder="Busca por regalo, marca o #código de video..."
            aria-label="Busca por regalo, marca o código de video"
            class="h-11 w-full bg-transparent text-base font-semibold text-ink placeholder:font-medium placeholder:text-ink-300 focus:outline-none"
          />
          <button type="submit" class="btn btn-ink">
            Buscar
          </button>
        </form>
        <div class="relative mt-5 flex flex-wrap justify-center gap-2.5">
          <a href="/ofertas" class="btn btn-coral">
            <Icon name="flame" class="h-4 w-4" /> Ofertas de hoy
          </a>
          <a href="/sorpresa" class="btn btn-paper">
            <Icon name="dice" class="h-4 w-4" /> Sorpréndeme
          </a>
          <a href="/" class="btn btn-paper">
            <Icon name="home" class="h-4 w-4" /> Inicio
          </a>
        </div>
        <div class="relative mt-10">
          <p class="eyebrow text-ink-400">O explora por ocasión</p>
          <div class="mt-3 flex flex-wrap justify-center gap-2">
            {OCCASIONS.map((occ) => {
              const v = occasionVisual(occ.slug);
              return (
                <a key={occ.slug} href={`/regalos/${occ.slug}`} class="pill-link !border-ink/15 !py-1.5">
                  <Icon name={v.icon} class={`h-4 w-4 ${TONES[v.tone].text}`} />
                  {occ.shortName}
                </a>
              );
            })}
          </div>
        </div>
      </section>
    </Layout>,
    404
  );
});
export default {
  fetch: app.fetch,
  async scheduled(controller: ScheduledController, env: Env, ctx: ExecutionContext) {
    ctx.waitUntil(runScheduledMaintenance(env, controller.cron || 'scheduled'));
  },
};
