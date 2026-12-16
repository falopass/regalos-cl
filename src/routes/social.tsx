import { Hono } from 'hono';
import type { Child } from 'hono/jsx';
import { Layout } from '../components/Layout';
import { isIllustration, ProductCard, productImageSrc } from '../components/ProductCard';
import { Mascot, Wordmark } from '../components/Brand';
import { Icon, type IconName } from '../components/Icon';
import { Breadcrumbs, Carousel, platformLabel, SectionHeader, VideoCard, videoGradient } from '../components/ui';
import { budgetVisual, TONES, type Tone } from '../components/theme';
import {
  findPublishedProductByShortCode,
  getCatalogStats,
  getPublishedVideoCollections,
  getSiteConfig,
  getVideoCollectionBySlugOrCode,
  queryPublishedProducts,
} from '../db/queries';
import { BUDGET_TIERS, priceLabelFor } from '../db/taxonomy';
import { buildBreadcrumbJsonLd, buildItemListJsonLd } from '../lib/seo';
import { getChristmasCountdown } from '../lib/season';
import type { Env } from '../types';

export const socialRoutes = new Hono<{ Bindings: Env }>();

// Quick redirect from the video code search (#01, #9185, 9185 or slug)
socialRoutes.get('/ir-video', async (c) => {
  const raw = (c.req.query('code') || '').replace(/^#/, '').trim();
  if (!raw) return c.redirect('/links');
  const found = await getVideoCollectionBySlugOrCode(c.env, raw);
  if (found) {
    return c.redirect(`/v/${found.collection.slug}`);
  }
  const product = await findPublishedProductByShortCode(c.env, raw);
  if (product) {
    return c.redirect(`/producto/${product.slug}`);
  }
  return c.redirect(`/buscar?q=${encodeURIComponent(`#${raw}`)}`);
});

function BioLink({
  href,
  tone,
  icon,
  title,
  sub,
  live = false,
  delay = 0,
}: {
  href: string;
  tone: Tone;
  icon: IconName;
  title: Child;
  sub: Child;
  live?: boolean;
  delay?: number;
}) {
  const t = TONES[tone];
  return (
    <a
      href={href}
      data-reveal
      style={`--d:${delay}ms`}
      class={`group relative flex items-center gap-3.5 overflow-hidden rounded-[1.4rem] border-2 border-ink p-3 pr-4 shadow-pop transition duration-200 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-pop-lg active:translate-x-0.5 active:translate-y-0.5 active:shadow-none ${t.solid}`}
    >
      <span class="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border-2 border-ink bg-white text-ink shadow-pop-xs transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-105">
        <Icon name={icon} class="h-6 w-6" />
      </span>
      <span class="min-w-0 flex-1">
        <span class="flex items-center gap-2 font-display text-[1.08rem] font-extrabold leading-tight">
          {title}
          {live && <span class="live-dot text-sun-300"></span>}
        </span>
        <span class="mt-0.5 block truncate text-xs font-semibold opacity-85">{sub}</span>
      </span>
      <Icon name="arrowRight" class="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-1" strokeWidth={2.6} />
    </a>
  );
}

// Native link-in-bio page for TikTok and Instagram Reels
socialRoutes.get('/links', async (c) => {
  const [config, collections, topDeals, stats] = await Promise.all([
    getSiteConfig(c.env),
    getPublishedVideoCollections(c.env),
    queryPublishedProducts(c.env, { onlyDeals: true, sort: 'discount', limit: 6 }),
    getCatalogStats(c.env),
  ]);
  const xmas = getChristmasCountdown();
  const showXmas = config.seasonMode === 'navidad' && !xmas.isToday && xmas.days <= 60;

  return c.html(
    <Layout
      config={config}
      title={`Links de videos y ofertas | ${config.siteName}`}
      description="Encuentra los productos exactos de nuestros videos de TikTok e Instagram Reels en Mercado Libre Chile."
      canonicalPath="/links"
      pagePath="/links"
      activeTab="videos"
      minimal
    >
      <div class="relative overflow-hidden">
        <div class="dots-bg pointer-events-none absolute inset-x-0 top-0 h-[30rem] opacity-70 [mask-image:linear-gradient(#000,transparent)]"></div>
        <div class="pointer-events-none absolute -left-28 -top-28 h-80 w-80 rounded-full bg-sun-300/50 blur-3xl"></div>
        <div class="pointer-events-none absolute -right-28 top-48 h-80 w-80 rounded-full bg-coral-300/35 blur-3xl"></div>

        <div class="relative mx-auto max-w-md px-4 pb-4 pt-7">
          <header class="flex flex-col items-center text-center" data-reveal>
            <a href="/" aria-label={`Ir a ${config.siteName}`} class="block">
              <Mascot mood="happy" class="h-28 w-28" />
            </a>
            <Wordmark name={config.siteName} class="mt-1 text-[2.1rem]" />
            <p class="mt-4 max-w-xs text-sm font-semibold leading-relaxed text-ink-600">
              Los regalos de nuestros videos, con link directo a Mercado Libre Chile. Precios en CLP.
            </p>
            <div class="mt-4 flex items-center gap-2">
              <a href={config.tiktokUrl} target="_blank" rel="noopener noreferrer" class="icon-btn" aria-label="TikTok">
                <Icon name="tiktok" />
              </a>
              <a href={config.instagramUrl} target="_blank" rel="noopener noreferrer" class="icon-btn" aria-label="Instagram">
                <Icon name="instagram" />
              </a>
              <span class="ml-1 inline-flex h-[2.65rem] items-center gap-1.5 rounded-[0.95rem] border-2 border-ink bg-mint-50 px-3 text-xs font-extrabold text-mint-700">
                <Icon name="refresh" class="h-4 w-4" strokeWidth={2.4} /> Precios referenciales
              </span>
            </div>
          </header>

          <form
            action="/ir-video"
            method="get"
            class="mt-7 flex items-center gap-3 rounded-[1.4rem] border-2 border-ink bg-ink p-2.5 pl-3 text-white shadow-[4px_4px_0_0_#FFC53D]"
            data-reveal
            style="--d:80ms"
          >
            <span class="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-coral-500">
              <Icon name="hash" class="h-5 w-5" strokeWidth={2.6} />
            </span>
            <label class="min-w-0 flex-1">
              <span class="block text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-ink-300">¿Vienes de un video?</span>
              <input
                type="text"
                name="code"
                inputmode="numeric"
                autocomplete="off"
                enterkeyhint="go"
                placeholder="Escribe el código, ej: #9185 o 01"
                aria-label="Código del video"
                class="w-full bg-transparent text-base font-bold text-white placeholder:font-semibold placeholder:text-ink-400 focus:outline-none"
              />
            </label>
            <button type="submit" class="btn btn-sun">
              Ir <Icon name="arrowRight" class="h-4 w-4" strokeWidth={2.6} />
            </button>
          </form>

          <nav class="mt-5 grid gap-3" aria-label="Accesos rápidos">
            <BioLink
              href="/ofertas"
              tone="coral"
              icon="flame"
              live
              title="Ofertas de hoy"
              sub={stats.deals ? `${stats.deals} descuentos verificados · hasta -${stats.maxDiscount}%` : 'Sin descuentos verificados por ahora'}
            />
            <BioLink href="/#buscador" tone="sun" icon="sliders" title="Buscador de 3 toques" sub="Para quién + ocasión + presupuesto" delay={60} />
            {showXmas && (
              <BioLink
                href="/regalos/navidad"
                tone="pine"
                icon="tree"
                title="Regalos de Navidad"
                sub={
                  <>
                    Faltan{' '}
                    <span class="tnum" data-xmas={xmas.targetIso}>
                      {xmas.days} días
                    </span>
                  </>
                }
                delay={120}
              />
            )}
            <div class="grid grid-cols-2 gap-3" data-reveal style="--d:160ms">
              <a href="/mi-lista" class="relative flex flex-col items-start gap-2 rounded-[1.4rem] border-2 border-ink bg-white p-3.5 shadow-pop-sm transition hover:-translate-y-0.5 hover:shadow-pop active:translate-y-0.5 active:shadow-none">
                <span class="grid h-10 w-10 place-items-center rounded-xl bg-pink-50 text-pink-600">
                  <Icon name="heart" class="h-5 w-5" />
                </span>
                <span class="font-display text-[0.98rem] font-extrabold leading-tight text-ink">Mi lista</span>
                <span class="count-badge tnum !right-3 !top-3" data-fav-count data-empty="true">
                  0
                </span>
              </a>
              <a href="/sorpresa" class="flex flex-col items-start gap-2 rounded-[1.4rem] border-2 border-ink bg-white p-3.5 shadow-pop-sm transition hover:-translate-y-0.5 hover:shadow-pop active:translate-y-0.5 active:shadow-none">
                <span class="grid h-10 w-10 place-items-center rounded-xl bg-grape-50 text-grape-600">
                  <Icon name="dice" class="h-5 w-5" />
                </span>
                <span class="font-display text-[0.98rem] font-extrabold leading-tight text-ink">Sorpréndeme</span>
              </a>
            </div>
          </nav>

          {collections.length > 0 && (
            <section class="mt-9" aria-labelledby="videos-title">
              <div class="flex items-end justify-between gap-3">
                <h2 id="videos-title" class="eyebrow text-coral-600">
                  <Icon name="video" class="h-4 w-4" strokeWidth={2.4} /> Videos recientes
                </h2>
                <span class="tnum text-xs font-bold text-ink-400">{collections.length} videos</span>
              </div>
              <div class="mt-3 space-y-2.5">
                {collections.map((col, i) => (
                  <a
                    key={col.id}
                    href={`/v/${col.slug}`}
                    data-reveal
                    style={`--d:${(i % 5) * 50}ms`}
                    class="group flex items-center gap-3 rounded-[1.4rem] border-2 border-ink bg-white p-2 pr-3.5 shadow-pop-sm transition hover:-translate-y-0.5 hover:shadow-pop active:translate-y-0.5 active:shadow-none"
                  >
                    <span class={`relative grid h-[4.4rem] w-[3.4rem] shrink-0 place-items-center overflow-hidden rounded-xl border-2 border-ink bg-gradient-to-br text-white ${videoGradient(i)}`}>
                      <span class="phone-code text-[1.35rem]">#{col.code}</span>
                      <Icon name="play" class="icon-solid absolute bottom-1 right-1 h-3.5 w-3.5 opacity-90" />
                    </span>
                    <span class="min-w-0 flex-1">
                      <span class="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.12em] text-ink-400">
                        <Icon name={col.platform === 'instagram' ? 'instagram' : 'tiktok'} class="h-3.5 w-3.5" />
                        {platformLabel(col.platform)}
                        {i === 0 && <span class="rounded-full bg-coral-500 px-1.5 py-px text-[9.5px] tracking-wider text-white">Nuevo</span>}
                      </span>
                      <span class="mt-0.5 line-clamp-2 font-display text-[0.98rem] font-extrabold leading-tight text-ink">{col.title}</span>
                      <span class="mt-0.5 block text-xs font-semibold text-ink-500">{col.itemCount} productos con link</span>
                    </span>
                    <span class="grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 border-ink bg-sun-400 transition-transform group-hover:-rotate-12 group-hover:scale-110">
                      <Icon name="arrowRight" class="h-4 w-4" strokeWidth={2.6} />
                    </span>
                  </a>
                ))}
              </div>
            </section>
          )}

          <section class="mt-9" aria-labelledby="budget-title">
            <h2 id="budget-title" class="eyebrow text-grape-600">
              <Icon name="coin" class="h-4 w-4" strokeWidth={2.4} /> Por presupuesto
            </h2>
            <div class="mt-3 grid grid-cols-3 gap-2.5">
              {BUDGET_TIERS.map((tier, i) => {
                const b = budgetVisual(tier.slug);
                return (
                  <a
                    key={tier.slug}
                    href={`/hasta/${tier.slug}`}
                    data-reveal
                    style={`--d:${i * 40}ms`}
                    class={`rounded-2xl border-2 border-ink px-2 py-3 text-center shadow-pop-sm transition hover:-translate-y-0.5 hover:shadow-pop active:translate-y-0.5 active:shadow-none ${TONES[b.tone].solid}`}
                  >
                    <span class="block text-[10px] font-extrabold uppercase tracking-wider opacity-80">{tier.maxClp === null ? 'Más de' : 'Hasta'}</span>
                    <span class="tnum font-display text-xl font-extrabold">{b.short.replace('+', '')}</span>
                  </a>
                );
              })}
              <a
                href="/ofertas"
                data-reveal
                style="--d:200ms"
                class="grid place-items-center rounded-2xl border-2 border-dashed border-ink/40 px-2 py-3 text-center text-xs font-extrabold text-ink-600 transition hover:border-ink hover:text-ink"
              >
                <span>
                  <Icon name="percent" class="mx-auto h-5 w-5 text-coral-500" />
                  Solo ofertas
                </span>
              </a>
            </div>
          </section>

          {topDeals.length > 0 && (
            <section class="mt-9" aria-labelledby="deals-title">
              <div class="flex items-end justify-between gap-3">
                <h2 id="deals-title" class="eyebrow text-coral-600">
                  <span class="live-dot"></span> Top ofertas flash
                </h2>
                <a href="/ofertas" class="text-xs font-extrabold text-ink underline decoration-sun-400 decoration-2 underline-offset-4">
                  Ver todas
                </a>
              </div>
              <div class="mt-3">
                <Carousel label="Top ofertas flash">
                  {topDeals.map((item, i) => (
                    <div key={item.id} class="w-[80%] shrink-0">
                      <ProductCard product={item} pagePath="/links" config={config} index={i} />
                    </div>
                  ))}
                </Carousel>
              </div>
            </section>
          )}

          <a href="/" class="mt-9 flex items-center justify-center gap-2 text-sm font-extrabold text-ink" data-reveal>
            Ir al sitio completo <Icon name="arrowRight" class="h-4 w-4" strokeWidth={2.6} />
          </a>
        </div>
      </div>
    </Layout>
  );
});

// Landing page per video (/v/navidad-ninos-15k or /v/01)
socialRoutes.get('/v/:slugOrCode', async (c) => {
  const slugOrCode = c.req.param('slugOrCode');
  const [config, data, collections] = await Promise.all([
    getSiteConfig(c.env),
    getVideoCollectionBySlugOrCode(c.env, slugOrCode),
    getPublishedVideoCollections(c.env),
  ]);
  if (!data || data.collection.isPublished !== 1) return c.notFound();

  const { collection, items } = data;
  const path = `/v/${collection.slug}`;
  const index = Math.max(0, collections.findIndex((col) => col.slug === collection.slug));
  const others = collections.filter((col) => col.slug !== collection.slug).slice(0, 8);
  const crumbs = [
    { href: '/', label: 'Inicio' },
    { href: '/links', label: 'Videos' },
    { label: `Video #${collection.code}` },
  ];
  const preview = items.slice(0, 3);

  return c.html(
    <Layout
      config={config}
      title={`Video #${collection.code}: ${collection.title}`}
      description={collection.description}
      canonicalPath={path}
      pagePath={path}
      videoSlug={collection.slug}
      activeTab="videos"
      jsonLd={[buildItemListJsonLd(config, collection.title, items), buildBreadcrumbJsonLd(config, crumbs)]}
    >
      <section class="mx-auto max-w-7xl px-4 pt-5 sm:pt-8">
        <Breadcrumbs items={crumbs} />
        <div class="relative mt-3 overflow-hidden rounded-[2rem] border-2 border-ink bg-ink p-6 text-white shadow-pop sm:p-10">
          <div class="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-grape-500/35 blur-3xl"></div>
          <div class="pointer-events-none absolute -bottom-28 left-1/4 h-72 w-72 rounded-full bg-coral-500/30 blur-3xl"></div>
          <span class="phone-code pointer-events-none absolute -bottom-6 -right-3 select-none text-[11rem] text-white/[0.07] lg:hidden" aria-hidden="true">
            #{collection.code}
          </span>

          <div class="relative grid items-center gap-10 lg:grid-cols-[1fr_auto]">
            <div class="max-w-3xl">
              <div class="flex flex-wrap items-center gap-2" data-reveal>
                <span class="inline-flex items-center gap-1.5 rounded-full border-2 border-ink bg-coral-500 px-3 py-1 text-xs font-extrabold text-white shadow-[2px_2px_0_0_#FFC53D]">
                  <Icon name="video" class="h-4 w-4" strokeWidth={2.4} />
                  Video #{collection.code}
                </span>
                <span class="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-ink-100">
                  <Icon name={collection.platform === 'instagram' ? 'instagram' : 'tiktok'} class="h-3.5 w-3.5" />
                  {platformLabel(collection.platform, true)}
                </span>
              </div>
              <h1 class="mt-4 font-display text-[2.2rem] font-extrabold leading-[1] tracking-tight sm:text-5xl lg:text-[3.6rem]" data-reveal style="--d:60ms">
                {collection.title}
              </h1>
              <p class="mt-4 max-w-2xl text-[0.95rem] font-medium leading-relaxed text-ink-200 sm:text-lg" data-reveal style="--d:120ms">
                {collection.description}
              </p>
              <div class="mt-6 flex flex-wrap gap-2.5" data-reveal style="--d:180ms">
                <a href="#productos" class="btn btn-coral btn-lg">
                  Ver los {items.length} productos <Icon name="chevronDown" class="h-5 w-5" strokeWidth={2.6} />
                </a>
                <button
                  type="button"
                  class="btn btn-sun btn-lg"
                  data-share
                  data-share-url={`${config.siteUrl}${path}`}
                  data-share-title={`Video #${collection.code}: ${collection.title}`}
                >
                  <Icon name="share" class="h-5 w-5" /> Compartir
                </button>
                <button
                  type="button"
                  data-copy-url={`${config.siteUrl}${path}`}
                  class="btn btn-lg !border-white/25 !bg-white/10 !text-white !shadow-none hover:!bg-white/20"
                >
                  <Icon name="copy" class="h-5 w-5" /> <span data-copy-label>Copiar enlace</span>
                </button>
              </div>
            </div>

            <div class="relative hidden lg:block" aria-hidden="true">
              <div class="animate-float-slow" style="--r:4deg">
                <div class={`relative flex aspect-[9/16] w-[16.5rem] flex-col justify-between overflow-hidden rounded-[2.4rem] border-[3px] border-ink bg-gradient-to-br p-4 shadow-[8px_8px_0_0_#FFC53D] ${videoGradient(index)}`}>
                  <div class="mx-auto h-1.5 w-16 rounded-full bg-black/30"></div>
                  <div class="flex flex-col items-center">
                    <span class="phone-code text-[5.6rem]">#{collection.code}</span>
                    <span class="mt-3 grid h-14 w-14 place-items-center rounded-full border-2 border-ink bg-white text-ink shadow-pop-sm">
                      <Icon name="play" class="icon-solid ml-1 h-6 w-6" />
                    </span>
                  </div>
                  <div class="space-y-1.5">
                    {preview.map((item) => {
                      const src = productImageSrc(item);
                      return (
                        <div key={item.id} class="flex items-center gap-2 rounded-xl bg-white/95 p-1.5 text-ink">
                          <img src={src} alt="" width={36} height={36} class={`h-9 w-9 shrink-0 rounded-lg bg-cream ${isIllustration(src) ? 'object-cover' : 'object-contain'}`} />
                          <span class="min-w-0 flex-1 truncate text-[11px] font-bold">{item.title}</span>
                          <span class="tnum shrink-0 text-[11px] font-extrabold">{priceLabelFor(item)}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
              <span class="absolute -left-8 top-20 grid h-14 w-14 animate-float place-items-center rounded-2xl border-2 border-ink bg-coral-500 text-white shadow-pop" style="--r:-10deg">
                <Icon name="heart" class="icon-solid h-7 w-7" />
              </span>
              <span class="absolute -right-6 bottom-28 grid h-12 w-12 animate-float place-items-center rounded-full border-2 border-ink bg-mint-400 text-ink shadow-pop" style="--r:8deg; animation-delay:-2s">
                <Icon name="bolt" class="icon-solid h-6 w-6" />
              </span>
            </div>
          </div>
        </div>

        <p class="mt-4 flex items-start gap-2.5 rounded-2xl border-2 border-ink/10 bg-paper px-4 py-3 text-[0.82rem] font-medium leading-relaxed text-ink-600" data-reveal>
          <Icon name="info" class="mt-0.5 h-4 w-4 shrink-0 text-grape-500" />
          <span>
            Toca <strong class="font-extrabold text-ink">Ver en Mercado Libre</strong> y llegas directo a la publicación oficial. Pagas lo mismo; podemos recibir una pequeña comisión.
          </span>
        </p>
      </section>

      <section id="productos" class="mx-auto max-w-7xl px-4 pt-12">
        <SectionHeader eyebrow="Los productos del video" icon="gift" tone="coral" title="En el mismo orden del video" desc="Cada número coincide con el que aparece en pantalla." />
        <div class="mt-6 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
          {items.map((item, idx) => (
            <ProductCard
              key={item.id}
              product={item}
              pagePath={path}
              config={config}
              videoSlug={collection.slug}
              note={item.note}
              rank={idx + 1}
              index={idx}
              eager={idx < 2}
            />
          ))}
        </div>
      </section>

      {others.length > 0 && (
        <section class="mx-auto max-w-7xl px-4 pt-20">
          <SectionHeader eyebrow="Sigue mirando" icon="video" tone="grape" title="Más videos con sus links" href="/links" hrefLabel="Todos los videos" />
          <div class="mt-6">
            <Carousel label="Más videos">
              {others.map((col, i) => (
                <div key={col.id} class="w-[62%] shrink-0 sm:w-[36%] md:w-[28%] lg:w-[21%]">
                  <VideoCard col={col} index={i + 1} />
                </div>
              ))}
            </Carousel>
          </div>
        </section>
      )}
    </Layout>
  );
});
