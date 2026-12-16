import { Hono } from 'hono';
import { eq } from 'drizzle-orm';
import type { Child } from 'hono/jsx';
import { Layout } from '../components/Layout';
import { extractYouTubeId } from '../../packages/scraper/src/parser';
import { FavButton, isIllustration, parseSlugList, ProductCard, productGalleryList, productImageSrc } from '../components/ProductCard';
import { GiftFinder } from '../components/GiftFinder';
import { BudgetStrip } from '../components/BudgetStrip';
import { Mascot } from '../components/Brand';
import { Icon, type IconName } from '../components/Icon';
import {
  Breadcrumbs,
  Carousel,
  CarouselItem,
  ChipNav,
  EmptyState,
  Faq,
  LiveLists,
  PageHero,
  ProductGrid,
  ResultsBar,
  SectionHeader,
  TrustMarquee,
  VideoCard,
} from '../components/ui';
import { audienceVisual, budgetVisual, occasionVisual, TONES, type Tone } from '../components/theme';
import {
  findPublishedProductByShortCode,
  getActiveLiveLists,
  getBudgetCounts,
  getCatalogStats,
  getDb,
  getMarketTrends,
  getProductBySlug,
  getPublishedProductsBySlugs,
  getPublishedVideoCollections,
  getRandomPublishedSlug,
  getSiteConfig,
  getTaxonomyCounts,
  queryPublishedProducts,
} from '../db/queries';
import { products, videoCollections } from '../db/schema';
import {
  AUDIENCE_MAP,
  AUDIENCES,
  BUDGET_MAP,
  BUDGET_TIERS,
  formatClp,
  hasRecentPrice,
  priceLabelFor,
  OCCASION_MAP,
  OCCASIONS,
} from '../db/taxonomy';
import {
  buildBreadcrumbJsonLd,
  buildFaqJsonLd,
  buildItemListJsonLd,
  buildProductJsonLd,
  buildSitemapXml,
  buildWebsiteJsonLd,
} from '../lib/seo';
import { resolveOutboundProductUrl } from '../lib/affiliate';
import { formatRelativeTimeEs, formatRemainingDealTime } from '../lib/slug';
import { getChristmasCountdown, toIsoOrNull } from '../lib/season';
import {
  buildProductCodeUrl,
  buildWhatsAppShareUrl,
  getProductShortCode,
  normalizeShortCodeQuery,
} from '../lib/viral-kit';
import type { Env } from '../types';

export const publicRoutes = new Hono<{ Bindings: Env }>();

const HOME_FAQ = [
  {
    q: '¿Los precios son los mismos que en Mercado Libre?',
    a: 'Son precios referenciales verificados con fecha y hora en cada tarjeta. Al hacer clic llegas a la publicación oficial en Mercado Libre Chile, donde rigen el precio y el stock del momento.',
  },
  {
    q: '¿Pago algo extra por comprar desde aquí?',
    a: 'No. Algunos enlaces son de afiliado: si compras, Mercado Libre nos paga una pequeña comisión y tú pagas exactamente lo mismo.',
  },
  {
    q: '¿Cómo eligen los regalos?',
    a: 'Solo incluimos vendedores con reputación verde o amarilla, ordenamos por presupuesto en pesos chilenos y te contamos honestamente qué revisar antes de comprar (pilas, tallas, medidas o despacho).',
  },
  {
    q: 'Vi un producto en TikTok o Instagram, ¿cómo lo encuentro?',
    a: 'Cada producto tiene un código de 4 dígitos (como #9185) y cada compilado un código corto (#01, #02…). Escríbelo en el buscador o entra directo a /c/código para llegar al instante.',
  },
  {
    q: '¿Llegará antes de Navidad o del cumpleaños?',
    a: 'Prioriza productos con Envío Full y revisa siempre la fecha estimada de entrega en Mercado Libre antes de pagar, sobre todo en diciembre.',
  },
];

const ROTATING_RECIPIENTS = ['tu sobrino de 7', 'mamá', 'el amigo secreto', 'tu polola', 'el abuelo', 'la oficina', 'un recién nacido', 'tu mejor amiga'];

function splitHeroTitle(title: string): [string, string] {
  const idx = title.indexOf('. ');
  if (idx === -1) return [title, ''];
  return [title.slice(0, idx + 1), title.slice(idx + 2)];
}

function HeroStat({ value, label, tone }: { value: number; label: string; tone: Tone }) {
  return (
    <div class="rounded-2xl border-2 border-ink bg-white px-3 py-2.5 shadow-pop-xs">
      <dt class="sr-only">{label}</dt>
      <dd>
        <span class={`tnum block font-display text-2xl font-extrabold leading-none ${TONES[tone].text}`} data-countup={value}>
          {value}
        </span>
        <span class="mt-1 block text-[11px] font-bold leading-tight text-ink-500">{label}</span>
      </dd>
    </div>
  );
}

function FloatCard({ class: className, style, children }: { class: string; style?: string; children: Child }) {
  return (
    <div class={`absolute animate-float rounded-2xl border-2 border-ink bg-white shadow-pop ${className}`} style={style}>
      {children}
    </div>
  );
}

// Direct product short-code redirect (/c/9185 -> /producto/:slug)
publicRoutes.get('/c/:code', async (c) => {
  const rawCode = c.req.param('code') || '';
  const cleanCode = rawCode.replace(/^#/, '').trim().slice(0, 24);
  c.header('Cache-Control', 'no-store');
  if (!cleanCode) {
    return c.redirect('/', 302);
  }
  const product = await findPublishedProductByShortCode(c.env, cleanCode);
  if (product) {
    const utmSource = c.req.query('utm_source') || c.req.query('src');
    const qs = utmSource ? `?src=${encodeURIComponent(utmSource)}` : '';
    return c.redirect(`/producto/${product.slug}${qs}`, 302);
  }
  return c.redirect(`/?code=${encodeURIComponent(cleanCode)}`, 302);
});

publicRoutes.get('/', async (c) => {
  const incomingQ = (c.req.query('q') || '').trim().slice(0, 80);
  if (incomingQ) {
    return c.redirect(`/buscar?q=${encodeURIComponent(incomingQ)}`, 302);
  }
  const requestedCode = (c.req.query('code') || '').replace(/^#/, '').trim().slice(0, 20);

  const [config, deals, featured, budgetCounts, taxCounts, collections, liveLists, stats, trends, codeNoticeProduct] = await Promise.all([
    getSiteConfig(c.env),
    queryPublishedProducts(c.env, { onlyDeals: true, sort: 'discount', limit: 12 }),
    queryPublishedProducts(c.env, { sort: 'trending', limit: 12 }),
    getBudgetCounts(c.env),
    getTaxonomyCounts(c.env),
    getPublishedVideoCollections(c.env),
    getActiveLiveLists(c.env),
    getCatalogStats(c.env),
    getMarketTrends(c.env, 16),
    requestedCode ? findPublishedProductByShortCode(c.env, requestedCode) : Promise.resolve(null),
  ]);

  const [titleLead, titleAccent] = splitHeroTitle(config.heroTitle);
  const xmas = getChristmasCountdown();
  const featuredOcc = OCCASION_MAP.get(config.seasonMode) || OCCASIONS[0];
  const isXmas = featuredOcc.slug === 'navidad';
  const restOccasions = OCCASIONS.filter((o) => o.slug !== featuredOcc.slug);
  const kids = AUDIENCES.filter((a) => a.group === 'ninos');
  const grownups = AUDIENCES.filter((a) => a.group !== 'ninos');
  const heroDeal = deals[0];
  const featuredVisual = occasionVisual(featuredOcc.slug);

  return c.html(
    <Layout
      config={config}
      title={`${config.siteName} · Ideas de regalos y ofertas en Mercado Libre Chile`}
      description={config.siteTagline}
      canonicalPath="/"
      pagePath="/"
      activeTab="home"
      jsonLd={[
        buildWebsiteJsonLd(config),
        buildItemListJsonLd(config, 'Ofertas verificadas hoy en Mercado Libre Chile', deals),
        buildFaqJsonLd(HOME_FAQ),
      ]}
    >
      {requestedCode && (
        <section class="mx-auto max-w-7xl px-4 pt-4">
          {codeNoticeProduct ? (
            <div class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-ink bg-mint-50 px-4 py-3 text-sm text-ink shadow-pop-xs">
              <div class="flex items-center gap-2.5">
                <span class="tnum rounded-full border-2 border-ink bg-sun-400 px-2.5 py-0.5 font-mono text-xs font-extrabold">
                  #{getProductShortCode(codeNoticeProduct)}
                </span>
                <span class="font-semibold">
                  Encontramos <strong class="font-extrabold">{codeNoticeProduct.title}</strong> ({priceLabelFor(codeNoticeProduct)}).
                </span>
              </div>
              <div class="flex items-center gap-2">
                <a href={`/producto/${codeNoticeProduct.slug}`} class="btn btn-coral btn-sm">
                  Ver producto <Icon name="arrowRight" class="h-3.5 w-3.5" strokeWidth={2.6} />
                </a>
                <a href="/" class="icon-btn !h-8 !w-8" aria-label="Cerrar aviso">
                  <Icon name="x" class="h-3.5 w-3.5" strokeWidth={2.6} />
                </a>
              </div>
            </div>
          ) : (
            <div class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-ink bg-sun-50 px-4 py-3 text-sm text-ink shadow-pop-xs" role="status">
              <div class="flex items-start gap-2.5">
                <Icon name="alert" class="mt-0.5 h-5 w-5 shrink-0 text-coral-600" />
                <p class="font-medium leading-snug">
                  No encontramos un producto activo con el código{' '}
                  <strong class="tnum rounded bg-white px-1.5 py-0.5 font-mono font-extrabold text-ink">#{requestedCode}</strong>.
                  Puede que ya se haya agotado o cambiado de stock; prueba buscarlo abajo o mira las ofertas de hoy.
                </p>
              </div>
              <div class="flex items-center gap-2">
                <a href="#buscador" class="btn btn-ink btn-sm">
                  Buscar
                </a>
                <a href="/ofertas" class="btn btn-coral btn-sm">
                  Ver ofertas
                </a>
                <a href="/" class="icon-btn !h-8 !w-8" aria-label="Cerrar aviso">
                  <Icon name="x" class="h-3.5 w-3.5" strokeWidth={2.6} />
                </a>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Hero */}
      <section class="relative overflow-hidden">
        <div class="dots-bg pointer-events-none absolute inset-0 opacity-70"></div>
        <div class="pointer-events-none absolute -left-24 top-6 h-72 w-72 rounded-full bg-coral-300/40 blur-3xl"></div>
        <div class="pointer-events-none absolute -right-24 top-40 h-80 w-80 rounded-full bg-sun-300/50 blur-3xl"></div>
        <div class="pointer-events-none absolute bottom-0 left-1/3 h-64 w-64 rounded-full bg-grape-300/30 blur-3xl"></div>

        <div class="relative mx-auto grid max-w-7xl items-center gap-10 px-4 pb-10 pt-7 sm:pt-12 lg:grid-cols-[1.12fr_0.88fr] lg:pb-16 lg:pt-14">
          <div>
            <div class="flex items-center justify-between gap-3">
              <span class="inline-flex items-center gap-2 rounded-full border-2 border-ink bg-white px-3 py-1.5 text-xs font-extrabold text-ink shadow-pop-xs" data-reveal>
                <span class="live-dot text-coral-500"></span>
                {config.heroBadge}
              </span>
              <Mascot mood="happy" class="-my-4 h-20 w-20 shrink-0 lg:hidden" />
            </div>
            <h1 class="mt-5 font-display text-[2.65rem] font-extrabold leading-[0.97] tracking-[-0.04em] text-ink sm:text-6xl lg:text-[4.5rem]" data-reveal style="--d:60ms">
              {titleLead} {titleAccent && <span class="marker">{titleAccent}</span>}
            </h1>
            <p class="mt-5 text-lg font-semibold text-ink-600 sm:text-xl" data-reveal style="--d:120ms">
              Ideas para{' '}
              <span class="rotator font-extrabold text-coral-600" data-rotate={JSON.stringify(ROTATING_RECIPIENTS)}>
                {ROTATING_RECIPIENTS[0]}
              </span>
            </p>
            <p class="mt-2 max-w-xl text-[0.95rem] leading-relaxed text-ink-500" data-reveal style="--d:160ms">
              {config.heroSubtitle}
            </p>
            <div class="mt-6 flex flex-wrap gap-2.5" data-reveal style="--d:200ms">
              <a href="#buscador" class="btn btn-ink btn-lg">
                <Icon name="sliders" class="h-5 w-5" /> Buscar en 3 toques
              </a>
              <a href="/ofertas" class="btn btn-coral btn-lg">
                <Icon name="flame" class="h-5 w-5" /> Ofertas hoy
                <span class="tnum rounded-lg bg-white/20 px-1.5 py-0.5 text-xs">{stats.deals}</span>
              </a>
            </div>
            <form action="/ir-video" method="get" class="mt-4 flex max-w-md items-center gap-2 rounded-2xl border-2 border-ink bg-white p-1.5 pl-3 shadow-pop-sm" data-reveal style="--d:240ms">
              <Icon name="tiktok" class="h-5 w-5 text-ink" />
              <label class="min-w-0 flex-1">
                <span class="sr-only">Código del video de TikTok o Reels</span>
                <input
                  type="text"
                  name="code"
                  inputmode="numeric"
                  placeholder="¿Vienes de un video? Código, ej: #9185 o 01"
                  class="w-full bg-transparent text-sm font-semibold text-ink placeholder:text-ink-400 focus:outline-none"
                />
              </label>
              <button type="submit" class="btn btn-sun btn-sm">
                Ver productos
              </button>
            </form>
            <dl class="mt-7 grid max-w-md grid-cols-3 gap-2.5" data-reveal style="--d:280ms">
              <HeroStat value={stats.total} label="regalos curados" tone="coral" />
              <HeroStat value={stats.deals} label="ofertas activas" tone="mint" />
              <HeroStat value={OCCASIONS.length} label="ocasiones" tone="grape" />
            </dl>
          </div>

          <div class="relative mx-auto hidden aspect-square w-full max-w-[31rem] lg:block" aria-hidden="true">
            <div class="absolute inset-[7%] rounded-full border-2 border-ink bg-sun-400 shadow-pop-lg"></div>
            <div class="absolute inset-[7%] animate-spin-slow rounded-full border-2 border-dashed border-ink/25" style="inset:2%"></div>
            <div class="absolute inset-0 grid place-items-center">
              <Mascot mood="happy" class="h-[62%] w-[62%]" />
            </div>
            {heroDeal && (
              <FloatCard class="left-[-4%] top-[10%] w-44 overflow-hidden" style="--r:-6deg">
                <img
                  src={productImageSrc(heroDeal)}
                  alt=""
                  class={`aspect-[4/3] w-full border-b-2 border-ink bg-white ${isIllustration(productImageSrc(heroDeal)) ? 'object-cover' : 'object-contain p-2'}`}
                />
                <div class="p-2.5">
                  <p class="line-clamp-1 text-[11px] font-bold text-ink-500">{heroDeal.title}</p>
                  <p class="tnum font-display text-lg font-extrabold">{priceLabelFor(heroDeal)}</p>
                </div>
              </FloatCard>
            )}
            {stats.maxDiscount > 0 && <FloatCard class="right-[2%] top-[6%] px-3 py-2" style="--r:8deg;animation-delay:-2s">
              <span class="flex items-center gap-1.5 font-display text-2xl font-extrabold text-coral-500">
                <Icon name="percent" class="h-5 w-5" strokeWidth={2.6} /> -{stats.maxDiscount}%
              </span>
              <span class="block text-[10px] font-bold uppercase tracking-wider text-ink-500">mayor descuento hoy</span>
            </FloatCard>}
            <FloatCard class="bottom-[16%] right-[-3%] flex items-center gap-2 px-3 py-2" style="--r:-4deg;animation-delay:-4s">
              <span class="grid h-8 w-8 place-items-center rounded-lg border-2 border-ink bg-mint-400">
                <Icon name="bolt" class="icon-solid h-4 w-4" />
              </span>
              <span class="text-xs font-extrabold leading-tight">
                Envío Full
                <span class="block font-semibold text-ink-500">llega rápido</span>
              </span>
            </FloatCard>
            {isXmas && (
              <FloatCard class="bottom-[4%] left-[8%] flex items-center gap-2 bg-pine-600 px-3 py-2 text-white" style="--r:5deg;animation-delay:-1s">
                <Icon name="tree" class="h-6 w-6 text-pine-100" />
                <span class="text-xs font-extrabold leading-tight">
                  <span class="tnum text-sun-300" data-xmas={xmas.targetIso}>
                    {xmas.days} días
                  </span>
                  <span class="block font-semibold text-pine-100">para Navidad</span>
                </span>
              </FloatCard>
            )}
            <div class="absolute left-[44%] top-[1%] grid h-11 w-11 animate-float place-items-center rounded-full border-2 border-ink bg-coral-500 text-white shadow-pop-sm" style="--r:-10deg;animation-delay:-3s">
              <Icon name="heart" class="h-5 w-5 [&_.h]:fill-white" />
            </div>
          </div>
        </div>
      </section>

      {/* Buscador 3 toques */}
      <section id="buscador" class="relative mx-auto max-w-7xl scroll-mt-24 px-4" data-reveal>
        <GiftFinder />
      </section>

      <div class="mt-14 sm:mt-16">
        <TrustMarquee />
      </div>

      {/* Presupuestos */}
      <section class="mx-auto max-w-7xl px-4 pt-16 sm:pt-20">
        <SectionHeader
          eyebrow="Presupuesto en CLP"
          icon="coin"
          tone="sun"
          title={
            <>
              ¿Cuánto quieres <span class="marker">gastar</span>?
            </>
          }
          desc="Un toque y ves solo regalos bien evaluados dentro de lo que quieres gastar."
          href="/buscar"
          hrefLabel="Ver todos"
        />
        <div class="mt-6">
          <BudgetStrip counts={budgetCounts} />
        </div>
      </section>

      {/* Radar de Tendencias en vivo en Chile */}
      {trends.length > 0 && (
        <section class="mx-auto max-w-7xl px-4 pt-16 sm:pt-20">
          <SectionHeader
            live
            eyebrow="En vivo desde Mercado Libre Chile"
            icon="flame"
            tone="coral"
            title={
              <>
                Lo que más se <span class="marker">busca hoy</span> en Chile
              </>
            }
            desc="Tendencias reales con mayor explosión de búsquedas y ventas en Chile ahora mismo. Toca cualquiera para ver regalos disponibles."
            href="/buscar"
            hrefLabel="Explorar catálogo"
          />
          <div class="scroll-x fade-x bleed-x mt-6 gap-3 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-3 sm:overflow-visible sm:px-0 sm:[mask-image:none] md:grid-cols-4">
            {trends.slice(0, 8).map((tr, i) => {
              let thumb = '';
              try {
                const imgs = JSON.parse(tr.sampleImagesJson || '[]');
                if (Array.isArray(imgs) && typeof imgs[0] === 'string') thumb = imgs[0];
              } catch {}
              const badgeLabel =
                tr.bucket === 'growth' && tr.score >= 25
                  ? `+${Math.round(tr.score)}%`
                  : tr.bucket === 'revenue'
                    ? `Top #${tr.rankPos}`
                    : 'Tendencia';
              return (
                <a
                  key={tr.id}
                  href={`/buscar?q=${encodeURIComponent(tr.keyword)}`}
                  class="trend-pill group flex w-[15.5rem] shrink-0 items-center gap-3 rounded-2xl border-2 border-ink bg-white p-2.5 shadow-pop-sm transition hover:-translate-y-0.5 sm:w-auto"
                  data-reveal
                  style={`--d:${(i % 4) * 50}ms`}
                >
                  {thumb ? (
                    <img
                      src={thumb}
                      alt={tr.keyword}
                      width={56}
                      height={56}
                      loading="lazy"
                      class="h-14 w-14 shrink-0 rounded-xl border border-ink/15 bg-white object-contain p-1"
                    />
                  ) : (
                    <span class="grid h-14 w-14 shrink-0 place-items-center rounded-xl border border-ink/15 bg-sun-100 text-coral-600">
                      <Icon name="flame" class="h-6 w-6" />
                    </span>
                  )}
                  <div class="min-w-0 flex-1">
                    <span class="inline-flex items-center gap-1 rounded-full bg-coral-50 px-2 py-0.5 text-[10px] font-extrabold text-coral-600">
                      <Icon name="flame" class="h-3 w-3" /> {badgeLabel}
                    </span>
                    <p class="mt-1 truncate font-display text-sm font-extrabold capitalize text-ink group-hover:text-coral-600">
                      {tr.keyword}
                    </p>
                  </div>
                </a>
              );
            })}
          </div>
        </section>
      )}

      {/* Ofertas verificadas hoy */}
      <section class="mx-auto max-w-7xl px-4 pt-16 sm:pt-20">
        <SectionHeader
          live
          eyebrow={`Última revisión ${formatRelativeTimeEs(stats.lastChecked)}`}
          title="Ofertas verificadas hoy"
          desc="Descuentos reales con hora de verificación. Si no se vuelven a verificar en 24 horas, desaparecen solas."
          href="/ofertas"
          hrefLabel={`Ver las ${stats.deals} ofertas`}
        />
        <div class="mt-6">
          {deals.length > 0 ? (
            <Carousel label="Ofertas verificadas hoy">
              {deals.map((item, i) => (
                <CarouselItem key={item.id}>
                  <ProductCard product={item} pagePath="/" config={config} index={i} />
                </CarouselItem>
              ))}
            </Carousel>
          ) : (
            <EmptyState title="Estamos verificando nuevas ofertas" desc="Mostramos descuentos revisados durante las últimas 24 horas." />
          )}
        </div>
      </section>

      {/* TikTok / Reels */}
      {collections.length > 0 && (
        <section class="relative mt-20 overflow-hidden bg-ink py-16 text-white sm:py-20">
          <div class="pointer-events-none absolute -right-20 -top-20 h-80 w-80 rounded-full bg-grape-500/30 blur-3xl"></div>
          <div class="pointer-events-none absolute -bottom-24 left-10 h-72 w-72 rounded-full bg-coral-500/25 blur-3xl"></div>
          <div class="relative mx-auto max-w-7xl px-4">
            <SectionHeader
              light
              eyebrow="TikTok & Instagram Reels"
              icon="video"
              tone="sun"
              title="Lo viste en nuestros videos"
              desc="Cada video tiene un código. Tócalo y ve exactamente los productos que mostramos, con su link directo."
              href="/links"
              hrefLabel="Todos los videos"
            />
            <div class="mt-7">
              <Carousel label="Colecciones de videos">
                {collections.slice(0, 8).map((col, i) => (
                  <div key={col.id} class="w-[62%] shrink-0 sm:w-[36%] md:w-[28%] lg:w-[21%]">
                    <VideoCard col={col} index={i} />
                  </div>
                ))}              </Carousel>
            </div>
          </div>
        </section>
      )}

      {/* Ocasiones */}
      <section class="mx-auto max-w-7xl px-4 pt-20">
        <SectionHeader
          eyebrow="Calendario chileno"
          icon="cake"
          tone="sky"
          title="Ideas según la ocasión"
          desc="Navidad, cumpleaños, bautizos, amigo secreto y todas las fechas que importan."
        />
        <div class="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <a
            href={`/regalos/${featuredOcc.slug}`}
            class={`group relative col-span-2 flex min-h-[17rem] flex-col justify-between overflow-hidden rounded-[1.75rem] border-2 border-ink p-6 shadow-pop tilt-hover lg:row-span-2 ${TONES[featuredVisual.tone].solid} ${isXmas ? 'snow' : ''}`}
            data-reveal
          >
            <Icon name={featuredVisual.icon} class="pointer-events-none absolute -bottom-8 -right-6 h-56 w-56 rotate-12 opacity-20" strokeWidth={1.3} />
            <div class="relative">
              <span class="eyebrow opacity-90">
                <Icon name="star" class="icon-solid h-4 w-4 text-sun-300" /> Destacado · {taxCounts.occasions[featuredOcc.slug] || 0} ideas
              </span>
              <h3 class="mt-3 font-display text-4xl font-extrabold leading-[0.95] sm:text-5xl">Regalos de {featuredOcc.name}</h3>
              <p class="mt-3 max-w-sm text-sm font-medium opacity-90">{featuredOcc.description}</p>
            </div>
            <div class="relative mt-6 flex items-end justify-between gap-3">
              {isXmas ? (
                <div class="flex gap-1.5 sm:gap-2" data-xmas-blocks={xmas.targetIso}>
                  {[
                    ['d', 'días', String(xmas.days)],
                    ['h', 'horas', '--'],
                    ['m', 'min', '--'],
                    ['s', 'seg', '--'],
                  ].map(([unit, label, val]) => (
                    <span key={unit} class="grid min-w-[3.4rem] place-items-center rounded-xl border-2 border-ink bg-white px-1.5 py-1.5 text-ink shadow-pop-xs">
                      <span class="tnum font-display text-2xl font-extrabold leading-none" data-unit={unit}>
                        {val}
                      </span>
                      <span class="mt-0.5 text-[9.5px] font-extrabold uppercase tracking-wide text-ink-500">{label}</span>
                    </span>
                  ))}
                </div>
              ) : (
                <span class="btn btn-paper btn-sm">Ver guía</span>
              )}
              <span class="grid h-12 w-12 shrink-0 place-items-center rounded-full border-2 border-ink bg-sun-400 text-ink transition-transform group-hover:rotate-[-12deg] group-hover:scale-110">
                <Icon name="arrowRight" strokeWidth={2.6} />
              </span>
            </div>
          </a>
          {restOccasions.map((occ, i) => {
            const v = occasionVisual(occ.slug);
            return (
              <a
                key={occ.slug}
                href={`/regalos/${occ.slug}`}
                class="group relative flex min-h-[9.5rem] flex-col justify-between overflow-hidden rounded-[1.5rem] border-2 border-ink bg-white p-4 shadow-pop-sm tilt-hover"
                data-reveal
                style={`--d:${(i % 4) * 60}ms`}
              >
                <div class="flex items-start justify-between gap-2">
                  <span class={`icon-tile transition-transform duration-300 group-hover:rotate-[-8deg] group-hover:scale-110 ${TONES[v.tone].soft}`}>
                    <Icon name={v.icon} class="h-5 w-5" />
                  </span>
                  <span class="tnum text-[11px] font-bold text-ink-400">{taxCounts.occasions[occ.slug] || 0} ideas</span>
                </div>
                <div class="mt-3">
                  <h3 class="font-display text-[1.08rem] font-extrabold leading-tight text-ink">{occ.name}</h3>
                  <p class="mt-1 line-clamp-2 hidden text-xs leading-snug text-ink-500 sm:block">{occ.description}</p>
                </div>
              </a>
            );
          })}
        </div>
      </section>

      {/* Destinatarios */}
      <section class="mx-auto max-w-7xl px-4 pt-20">
        <SectionHeader
          eyebrow="Por edad y persona"
          icon="hearts"
          tone="pink"
          title="¿A quién le vas a regalar?"
          desc="Ordenado por edad real para no equivocarte con el regalo."
        />
        <div class="mt-6 grid gap-6 lg:grid-cols-2">
          {[
            { title: 'Bebés, niños y adolescentes', items: kids },
            { title: 'Adultos, familia, oficina y hogar', items: grownups },
          ].map((group) => (
            <div key={group.title} class="card min-w-0 p-5" data-reveal>
              <p class="eyebrow text-ink-400">{group.title}</p>
              <div class="scroll-x fade-x mt-4 gap-1 pb-1 sm:flex-wrap sm:gap-y-4 sm:[mask-image:none]">
                {group.items.map((aud) => {
                  const v = audienceVisual(aud.slug);
                  return (
                    <a key={aud.slug} href={`/para/${aud.slug}`} class="story">
                      <span class="story-ring">
                        <span class={TONES[v.tone].soft}>
                          <Icon name={v.icon} class="h-7 w-7" strokeWidth={1.9} />
                        </span>
                      </span>
                      <span class="text-[12px] font-bold leading-tight text-ink">{aud.shortName}</span>
                      <span class="tnum -mt-1 text-[10.5px] font-semibold text-ink-400">{taxCounts.audiences[aud.slug] || 0} ideas</span>
                    </a>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Listas en vivo */}
      {liveLists.length > 0 && (
        <section class="mx-auto max-w-7xl px-4 pt-20">
          <div class="relative overflow-hidden rounded-[2rem] border-2 border-ink bg-gradient-to-br from-sun-100 via-paper to-coral-50 p-6 shadow-pop sm:p-10">
            <div class="dots-bg pointer-events-none absolute inset-0 opacity-50"></div>
            <div class="relative">
              <SectionHeader
                eyebrow="Precios 100% en tiempo real"
                icon="refresh"
                tone="coral"
                title="Listas en vivo en Mercado Libre"
                desc="¿Quieres ver stock al segundo y cientos de opciones más? Entra directo a nuestras listas en Mercado Libre Chile."
              />
              <div class="mt-6">
                <LiveLists lists={liveLists} pagePath="/" />
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Favoritos */}
      <section class="mx-auto max-w-7xl px-4 pt-20">
        <SectionHeader
          eyebrow="Selección del equipo"
          icon="star"
          tone="grape"
          title="Favoritos del catálogo"
          desc="Ideas probadas, con vendedores de reputación verde en Chile."
          href="/buscar"
          hrefLabel="Explorar todo"
        />
        <div class="mt-6">
          <ProductGrid items={featured} pagePath="/" config={config} eagerCount={0} />
        </div>
      </section>

      {/* Cómo funciona + FAQ */}
      <section class="mx-auto max-w-7xl px-4 pt-20">
        <div class="grid gap-12 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <SectionHeader eyebrow="Así funciona" icon="sparkles" tone="coral" title="Regalar bien, sin perder la tarde" />
            <ol class="mt-6 space-y-3">
              {(
                [
                  { tone: 'sun', icon: 'sliders', title: 'Elige en 3 toques', desc: 'Para quién, la ocasión y cuánto quieres gastar. Nada de mil pestañas abiertas.' },
                  { tone: 'grape', icon: 'shield', title: 'Compara con calma', desc: 'Cada idea explica por qué la elegimos y qué revisar antes de pagar.' },
                  { tone: 'coral', icon: 'external', title: 'Compra en Mercado Libre', desc: 'Pagas y recibes en Mercado Libre como siempre, sin costo extra.' },
                ] as { tone: Tone; icon: IconName; title: string; desc: string }[]
              ).map((step, i) => (
                <li key={step.title} class="flex gap-4 rounded-[1.4rem] border-2 border-ink bg-white p-4 shadow-pop-sm" data-reveal style={`--d:${i * 80}ms`}>
                  <span class={`relative grid h-12 w-12 shrink-0 place-items-center rounded-2xl border-2 border-ink ${TONES[step.tone].solid}`}>
                    <Icon name={step.icon} class="h-5 w-5" />
                    <span class="absolute -right-2 -top-2 grid h-5 w-5 place-items-center rounded-full border-2 border-ink bg-white text-[10px] font-black text-ink">{i + 1}</span>
                  </span>
                  <div>
                    <p class="font-display text-lg font-extrabold leading-tight text-ink">{step.title}</p>
                    <p class="mt-1 text-sm leading-relaxed text-ink-500">{step.desc}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <div>
            <SectionHeader eyebrow="Preguntas frecuentes" icon="info" tone="grape" title="Lo que todos preguntan" />
            <div class="mt-6">
              <Faq items={HOME_FAQ} />
            </div>
          </div>
        </div>
      </section>
    </Layout>
  );
});

publicRoutes.get('/ofertas', async (c) => {
  const sort = (c.req.query('sort') as 'discount' | 'price_asc' | 'newest') || 'discount';
  const onlyFull = c.req.query('full') === '1';
  const [config, deals, liveLists, stats] = await Promise.all([
    getSiteConfig(c.env),
    queryPublishedProducts(c.env, { onlyDeals: true, onlyFull, sort, limit: 120 }),
    getActiveLiveLists(c.env),
    getCatalogStats(c.env),
  ]);

  const qs = (s: string, full: boolean) => `/ofertas?sort=${s}${full ? '&full=1' : ''}`;

  return c.html(
    <Layout
      config={config}
      title="Ofertas verificadas hoy en Mercado Libre Chile"
      description="Descuentos reales verificados en las últimas 24 horas para regalos de niños y adultos en Mercado Libre Chile."
      canonicalPath="/ofertas"
      pagePath="/ofertas"
      activeTab="ofertas"
      jsonLd={buildItemListJsonLd(config, 'Ofertas verificadas hoy', deals)}
    >
      <PageHero
        tone="coral"
        icon="flame"
        eyebrow="Ventana de 24 horas · sin ofertas vencidas"
        title="Ofertas verificadas hoy"
        desc={`Última actualización ${formatRelativeTimeEs(stats.lastChecked)}. Cada oferta caduca sola si no se vuelve a verificar en 24 horas.`}
        crumbs={[{ href: '/', label: 'Inicio' }, { label: 'Ofertas' }]}
        stats={[
          { value: <span data-countup={stats.deals}>{stats.deals}</span>, label: 'ofertas activas' },
          { value: stats.maxDiscount ? `-${stats.maxDiscount}%` : '—', label: 'mayor descuento' },
          { value: <span data-countup={stats.fullCount}>{stats.fullCount}</span>, label: 'con Envío Full' },
        ]}
      />

      <section class="mx-auto max-w-7xl px-4 pt-7">
        <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p class="font-display text-lg font-extrabold text-ink">
            <span class="tnum">{deals.length}</span> {deals.length === 1 ? 'oferta activa' : 'ofertas activas'}
          </p>
          <div class="scroll-x fade-x bleed-x items-center gap-2 sm:mx-0 sm:px-0 sm:[mask-image:none]">
            {[
              ['discount', 'Mayor % OFF', 'percent'],
              ['price_asc', 'Más baratos', 'coin'],
              ['newest', 'Recién verificadas', 'refresh'],
            ].map(([val, label, icon]) => (
              <a key={val} href={qs(val, onlyFull)} class={`pill-link shrink-0 !py-1.5 !text-xs ${sort === val ? 'is-active' : ''}`} aria-current={sort === val ? 'page' : undefined}>
                <Icon name={icon as IconName} class="h-3.5 w-3.5" /> {label}
              </a>
            ))}
            <a href={qs(sort, !onlyFull)} class={`pill-link shrink-0 !py-1.5 !text-xs ${onlyFull ? '!border-ink !bg-mint-400' : ''}`} aria-pressed={onlyFull ? 'true' : 'false'}>
              <Icon name="bolt" class="h-3.5 w-3.5" /> Solo Envío Full {onlyFull && <Icon name="x" class="h-3 w-3" strokeWidth={3} />}
            </a>
          </div>
        </div>

        <div class="mt-5">
          {deals.length === 0 ? (
            <EmptyState
              title="No hay ofertas activas con ese filtro"
              desc="Prueba quitando el filtro de Envío Full o revisa nuestras listas en vivo en Mercado Libre."
            >
              <a href="/ofertas" class="btn btn-coral">
                Ver todas las ofertas
              </a>
              <a href="/buscar" class="btn btn-paper">
                Explorar catálogo
              </a>
            </EmptyState>
          ) : (
            <ProductGrid items={deals} pagePath="/ofertas" config={config} eagerCount={4} />
          )}
        </div>

        {liveLists.length > 0 && (
          <div class="mt-16">
            <SectionHeader eyebrow="En tiempo real" icon="refresh" title="¿Buscas más descuentos?" desc="Listas que se actualizan al segundo directamente en Mercado Libre." />
            <div class="mt-5">
              <LiveLists lists={liveLists} pagePath="/ofertas" />
            </div>
          </div>
        )}
      </section>
    </Layout>
  );
});

publicRoutes.get('/buscar', async (c) => {
  const audience = c.req.query('audience') || '';
  const occasion = c.req.query('occasion') || '';
  const budgetSlug = c.req.query('budget') || '';
  const rawCodeParam = (c.req.query('code') || '').replace(/^#/, '').trim().slice(0, 20);
  const q = (c.req.query('q') || (rawCodeParam ? `#${rawCodeParam}` : '')).slice(0, 80);
  const onlyFull = c.req.query('full') === '1';
  const onlyDeals = c.req.query('deals') === '1';
  const sort = (c.req.query('sort') as 'featured' | 'price_asc' | 'price_desc' | 'discount' | 'newest') || 'featured';

  const tier = budgetSlug ? BUDGET_MAP.get(budgetSlug) : undefined;
  const [config, items] = await Promise.all([
    getSiteConfig(c.env),
    queryPublishedProducts(c.env, {
      audience: audience || undefined,
      occasion: occasion || undefined,
      minClp: tier?.minClp,
      maxClp: tier?.maxClp ?? undefined,
      onlyFull,
      onlyDeals,
      q: q || undefined,
      sort,
      limit: 120,
    }),
  ]);

  const current = new URLSearchParams();
  for (const [k, v] of Object.entries({ audience, occasion, budget: budgetSlug, q, full: onlyFull ? '1' : '', deals: onlyDeals ? '1' : '', sort: sort === 'featured' ? '' : sort })) {
    if (v) current.set(k, v);
  }
  const without = (key: string) => {
    const p = new URLSearchParams(current);
    p.delete(key);
    const s = p.toString();
    return s ? `/buscar?${s}` : '/buscar';
  };
  const withSort = (val: string) => {
    const p = new URLSearchParams(current);
    if (val === 'featured') p.delete('sort');
    else p.set('sort', val);
    const s = p.toString();
    return s ? `/buscar?${s}` : '/buscar';
  };

  const activeFilters: { key: string; label: string; icon: IconName }[] = [];
  const aud = AUDIENCE_MAP.get(audience);
  const occ = OCCASION_MAP.get(occasion);
  if (aud) activeFilters.push({ key: 'audience', label: aud.name, icon: audienceVisual(aud.slug).icon });
  if (occ) activeFilters.push({ key: 'occasion', label: occ.name, icon: occasionVisual(occ.slug).icon });
  if (tier) activeFilters.push({ key: 'budget', label: tier.label, icon: 'coin' });
  if (q) activeFilters.push({ key: 'q', label: `“${q}”`, icon: 'search' });
  if (onlyFull) activeFilters.push({ key: 'full', label: 'Envío Full', icon: 'bolt' });
  if (onlyDeals) activeFilters.push({ key: 'deals', label: 'Solo ofertas', icon: 'flame' });

  return c.html(
    <Layout
      config={config}
      title="Buscador de Regalos Chile por edad, ocasión y presupuesto"
      description="Filtra regalos de Mercado Libre Chile según destinatario, ocasión y presupuesto en CLP."
      canonicalPath="/buscar"
      pagePath="/buscar"
      activeTab="explore"
      noindex={activeFilters.length > 0}
    >
      <section class="mx-auto max-w-7xl px-4 pt-5 sm:pt-8">
        <Breadcrumbs items={[{ href: '/', label: 'Inicio' }, { label: 'Buscador' }]} />
        <div class="mt-3 flex items-end justify-between gap-4">
          <div>
            <h1 class="font-display text-[2.3rem] font-extrabold leading-none tracking-tight text-ink sm:text-5xl">
              Buscador de <span class="marker">regalos</span>
            </h1>
            <p class="mt-3 text-[0.95rem] text-ink-500">Combina persona, ocasión, presupuesto en CLP o escribe un #código de video.</p>
          </div>
          <a href="/sorpresa" class="btn btn-paper hidden sm:inline-flex">
            <Icon name="dice" class="h-4 w-4 text-grape-500" /> Sorpréndeme
          </a>
        </div>

        <div class="mt-6">
          <GiftFinder
            selectedAudience={audience}
            selectedOccasion={occasion}
            selectedBudget={budgetSlug}
            onlyFull={onlyFull}
            onlyDeals={onlyDeals}
            q={q}
            compact
          />
        </div>

        {activeFilters.length > 0 && (
          <div class="mt-5 flex flex-wrap items-center gap-2">
            <span class="text-xs font-bold text-ink-400">Filtros:</span>
            {activeFilters.map((f) => (
              <a key={f.key} href={without(f.key)} class="pill-link !py-1.5 !text-xs" aria-label={`Quitar filtro ${f.label}`}>
                <Icon name={f.icon} class="h-3.5 w-3.5" /> {f.label} <Icon name="x" class="h-3 w-3 text-coral-500" strokeWidth={3} />
              </a>
            ))}
            <a href="/buscar" class="text-xs font-bold text-coral-600 underline underline-offset-2">
              Limpiar todo
            </a>
          </div>
        )}

        <div class="mt-8">
          <ResultsBar
            count={items.length}
            sortItems={[
              ['featured', 'Destacados'],
              ['discount', 'Mayor descuento'],
              ['price_asc', 'Menor precio'],
              ['price_desc', 'Mayor precio'],
            ].map(([val, label]) => ({ href: withSort(val), label, active: sort === val }))}
          />
        </div>

        <div class="mt-5">
          {items.length === 0 ? (
            <EmptyState title="No encontramos coincidencias exactas" desc="Prueba ampliando el presupuesto o quitando alguno de los filtros. También puedes dejar que el azar elija.">
              <a href="/buscar" class="btn btn-coral">
                Limpiar filtros
              </a>
              <a href="/sorpresa" class="btn btn-paper">
                <Icon name="dice" class="h-4 w-4" /> Sorpréndeme
              </a>
            </EmptyState>
          ) : (
            <ProductGrid items={items} pagePath="/buscar" config={config} />
          )}
        </div>
      </section>
    </Layout>
  );
});

publicRoutes.get('/hasta/:budget', async (c) => {
  const budgetSlug = c.req.param('budget');
  const tier = BUDGET_MAP.get(budgetSlug);
  if (!tier) return c.notFound();

  const [config, items] = await Promise.all([
    getSiteConfig(c.env),
    queryPublishedProducts(c.env, {
      minClp: tier.minClp,
      maxClp: tier.maxClp ?? undefined,
      sort: 'featured',
      limit: 120,
    }),
  ]);

  const path = `/hasta/${tier.slug}`;
  const tone = budgetVisual(tier.slug).tone;
  return c.html(
    <Layout
      config={config}
      title={`Regalos ${tier.label} CLP en Mercado Libre Chile`}
      description={`Ideas de regalos ${tier.label} (${tier.subtitle}) para niños y adultos en Mercado Libre Chile.`}
      canonicalPath={path}
      pagePath={path}
      jsonLd={[
        buildItemListJsonLd(config, `Regalos ${tier.label}`, items),
        buildBreadcrumbJsonLd(config, [{ href: '/', label: 'Inicio' }, { href: path, label: `Regalos ${tier.label}` }]),
      ]}
    >
      <PageHero
        tone={tone}
        icon="coin"
        eyebrow="Presupuesto CLP"
        title={`Regalos ${tier.label}`}
        desc={`${tier.subtitle}. ${items.length} opciones seleccionadas con buena reputación en Mercado Libre Chile.`}
        crumbs={[{ href: '/', label: 'Inicio' }, { label: `Regalos ${tier.label}` }]}
      >
        <ChipNav
          label="Otros presupuestos"
          items={BUDGET_TIERS.map((b) => ({ href: `/hasta/${b.slug}`, label: b.label, active: b.slug === tier.slug }))}
        />
      </PageHero>

      <section class="mx-auto max-w-7xl px-4 pt-7">
        <p class="eyebrow text-ink-400">Combínalo con una ocasión</p>
        <div class="mt-2.5">
          <ChipNav
            label="Ocasiones dentro de este presupuesto"
            items={OCCASIONS.map((o) => {
              const v = occasionVisual(o.slug);
              return { href: `/buscar?occasion=${o.slug}&budget=${tier.slug}`, label: o.shortName, icon: v.icon, iconClass: TONES[v.tone].text };
            })}
          />
        </div>
        <div class="mt-6">
          {items.length === 0 ? (
            <EmptyState title="Aún no hay ideas en este tramo" desc="Estamos sumando productos. Mientras, revisa otros presupuestos.">
              <a href="/buscar" class="btn btn-coral">
                Ver todo el catálogo
              </a>
            </EmptyState>
          ) : (
            <ProductGrid items={items} pagePath={path} config={config} />
          )}
        </div>
      </section>
    </Layout>
  );
});

publicRoutes.get('/regalos/:occasion', async (c) => {
  const occSlug = c.req.param('occasion');
  const occ = OCCASION_MAP.get(occSlug);
  if (!occ) return c.notFound();

  const [config, items] = await Promise.all([
    getSiteConfig(c.env),
    queryPublishedProducts(c.env, { occasion: occ.slug, sort: 'featured', limit: 120 }),
  ]);

  const path = `/regalos/${occ.slug}`;
  const v = occasionVisual(occ.slug);
  return c.html(
    <Layout
      config={config}
      title={occ.seoTitle}
      description={occ.seoDescription}
      canonicalPath={path}
      pagePath={path}
      jsonLd={[
        buildItemListJsonLd(config, `Regalos de ${occ.name}`, items),
        buildBreadcrumbJsonLd(config, [{ href: '/', label: 'Inicio' }, { href: path, label: occ.name }]),
      ]}
    >
      <PageHero
        tone={v.tone}
        icon={v.icon}
        eyebrow={`Ocasión · ${occ.name}`}
        title={`Qué regalar para ${occ.name} en Chile`}
        desc={occ.description}
        crumbs={[{ href: '/', label: 'Inicio' }, { label: occ.name }]}
        stats={[{ value: <span data-countup={items.length}>{items.length}</span>, label: 'ideas seleccionadas' }]}
      >
        <ChipNav
          label={`${occ.name} por destinatario`}
          items={AUDIENCES.map((a) => ({ href: `/regalos/${occ.slug}/${a.slug}`, label: `Para ${a.shortName}`, icon: audienceVisual(a.slug).icon }))}
        />
      </PageHero>

      <section class="mx-auto max-w-7xl px-4 pt-7">
        {items.length === 0 ? (
          <EmptyState title="Estamos armando esta guía" desc="Pronto sumaremos ideas para esta ocasión.">
            <a href="/buscar" class="btn btn-coral">
              Usar el buscador
            </a>
          </EmptyState>
        ) : (
          <ProductGrid items={items} pagePath={path} config={config} />
        )}

        <div class="mt-14">
          <p class="eyebrow text-ink-400">Otras ocasiones</p>
          <div class="mt-2.5">
            <ChipNav
              label="Otras ocasiones"
              items={OCCASIONS.filter((o) => o.slug !== occ.slug).map((o) => {
                const ov = occasionVisual(o.slug);
                return { href: `/regalos/${o.slug}`, label: o.name, icon: ov.icon, iconClass: TONES[ov.tone].text };
              })}
            />
          </div>
        </div>
      </section>
    </Layout>
  );
});

publicRoutes.get('/regalos/:occasion/:audience', async (c) => {
  const occ = OCCASION_MAP.get(c.req.param('occasion'));
  const aud = AUDIENCE_MAP.get(c.req.param('audience'));
  if (!occ || !aud) return c.notFound();

  const [config, items] = await Promise.all([
    getSiteConfig(c.env),
    queryPublishedProducts(c.env, { occasion: occ.slug, audience: aud.slug, sort: 'featured', limit: 120 }),
  ]);

  const path = `/regalos/${occ.slug}/${aud.slug}`;
  const v = occasionVisual(occ.slug);
  const crumbs = [
    { href: '/', label: 'Inicio' },
    { href: `/regalos/${occ.slug}`, label: occ.name },
    { label: aud.name },
  ];
  return c.html(
    <Layout
      config={config}
      title={`Regalos de ${occ.name} para ${aud.name} en Chile`}
      description={`Ideas filtradas de regalos para ${occ.name} pensados para ${aud.name} en Mercado Libre Chile.`}
      canonicalPath={path}
      pagePath={path}
      jsonLd={[buildItemListJsonLd(config, `${occ.name} para ${aud.name}`, items), buildBreadcrumbJsonLd(config, crumbs)]}
    >
      <PageHero
        tone={v.tone}
        icon={audienceVisual(aud.slug).icon}
        eyebrow={`${occ.name} · ${aud.shortName}`}
        title={`Regalos de ${occ.name} para ${aud.name}`}
        desc={`${items.length} ideas seleccionadas según edad, utilidad y reputación del vendedor en Chile.`}
        crumbs={crumbs}
      >
        <ChipNav
          label="Cambiar destinatario"
          items={AUDIENCES.map((a) => ({ href: `/regalos/${occ.slug}/${a.slug}`, label: a.shortName, active: a.slug === aud.slug }))}
        />
      </PageHero>

      <section class="mx-auto max-w-7xl px-4 pt-7">
        {items.length === 0 ? (
          <EmptyState title="Aún estamos sumando regalos para esta combinación" desc="Mientras tanto, mira la guía completa de la ocasión o todo lo que tenemos para esta persona.">
            <a href={`/regalos/${occ.slug}`} class="btn btn-coral">
              Ver todo {occ.name}
            </a>
            <a href={`/para/${aud.slug}`} class="btn btn-paper">
              Ver todo para {aud.shortName}
            </a>
          </EmptyState>
        ) : (
          <ProductGrid items={items} pagePath={path} config={config} />
        )}
      </section>
    </Layout>
  );
});

publicRoutes.get('/para/:audience', async (c) => {
  const aud = AUDIENCE_MAP.get(c.req.param('audience'));
  if (!aud) return c.notFound();

  const [config, items] = await Promise.all([
    getSiteConfig(c.env),
    queryPublishedProducts(c.env, { audience: aud.slug, sort: 'featured', limit: 120 }),
  ]);

  const path = `/para/${aud.slug}`;
  const v = audienceVisual(aud.slug);
  return c.html(
    <Layout
      config={config}
      title={aud.seoTitle}
      description={aud.seoDescription}
      canonicalPath={path}
      pagePath={path}
      jsonLd={[
        buildItemListJsonLd(config, `Regalos para ${aud.name}`, items),
        buildBreadcrumbJsonLd(config, [{ href: '/', label: 'Inicio' }, { href: path, label: aud.name }]),
      ]}
    >
      <PageHero
        tone={v.tone}
        icon={v.icon}
        eyebrow="Destinatario"
        title={`Regalos para ${aud.name}`}
        desc={aud.description}
        crumbs={[{ href: '/', label: 'Inicio' }, { label: aud.name }]}
        stats={[{ value: <span data-countup={items.length}>{items.length}</span>, label: 'ideas seleccionadas' }]}
      >
        <ChipNav
          label={`Ocasiones para ${aud.name}`}
          items={OCCASIONS.map((o) => ({ href: `/regalos/${o.slug}/${aud.slug}`, label: `Para ${o.shortName}`, icon: occasionVisual(o.slug).icon }))}
        />
      </PageHero>

      <section class="mx-auto max-w-7xl px-4 pt-7">
        <p class="eyebrow text-ink-400">Filtra por presupuesto</p>
        <div class="mt-2.5">
          <ChipNav
            label="Presupuestos"
            items={BUDGET_TIERS.map((b) => ({ href: `/buscar?audience=${aud.slug}&budget=${b.slug}`, label: b.label, icon: 'coin', iconClass: TONES[budgetVisual(b.slug).tone].text }))}
          />
        </div>
        <div class="mt-6">
          {items.length === 0 ? (
            <EmptyState title="Estamos armando esta guía" desc="Pronto sumaremos ideas para esta persona.">
              <a href="/buscar" class="btn btn-coral">
                Usar el buscador
              </a>
            </EmptyState>
          ) : (
            <ProductGrid items={items} pagePath={path} config={config} />
          )}
        </div>
      </section>
    </Layout>
  );
});

function TrustTiles({ reputationLabel, isFull, class: className }: { reputationLabel: string; isFull: boolean; class: string }) {
  return (
    <div class={`grid-cols-3 gap-2.5 ${className}`}>
      {(
        [
          { icon: 'shield', title: `Reputación ${reputationLabel}`, tone: 'mint' },
          { icon: isFull ? 'bolt' : 'truck', title: isFull ? 'Envío Full' : 'Despacho ML', tone: 'sky' },
          { icon: 'sparkles', title: 'Sin costo extra', tone: 'grape' },
        ] as { icon: IconName; title: string; tone: Tone }[]
      ).map((b) => (
        <div key={b.title} class="flex flex-col items-center gap-1.5 rounded-2xl border-2 border-ink/10 bg-white p-3 text-center">
          <span class={`grid h-9 w-9 place-items-center rounded-xl ${TONES[b.tone].soft}`}>
            <Icon name={b.icon} class="h-[1.1rem] w-[1.1rem]" />
          </span>
          <span class="text-[11px] font-bold leading-tight text-ink-700">{b.title}</span>
        </div>
      ))}
    </div>
  );
}

publicRoutes.get('/producto/:slug', async (c) => {
  const slug = c.req.param('slug');
  const [config, product] = await Promise.all([getSiteConfig(c.env), getProductBySlug(c.env, slug)]);
  if (!product || product.status !== 'published') return c.notFound();

  const occasions = parseSlugList(product.occasionsJson);
  const audiences = parseSlugList(product.audiencesJson);

  const related = await queryPublishedProducts(c.env, {
    audience: audiences[0],
    limit: 9,
  });
  const relatedFiltered = related.filter((r) => r.id !== product.id).slice(0, 8);

  const path = `/producto/${product.slug}`;
  const shortCode = getProductShortCode(product);
  const codeUrl = buildProductCodeUrl(product, config.siteUrl);
  const whatsappUrl = buildWhatsAppShareUrl(product, config.siteUrl);
  const targetUrl = resolveOutboundProductUrl(product, config);
  const recent = hasRecentPrice(product);
  const remaining = recent && product.isDeal ? formatRemainingDealTime(product.dealExpiresAt) : null;
  const expiresIso = remaining ? toIsoOrNull(product.dealExpiresAt) : null;
  const gallery = productGalleryList(product);
  const imgSrc = gallery[0];
  const illustrated = isIllustration(imgSrc);
  const ytId = extractYouTubeId(product.videoUrl);
  const hasVideo = Boolean(product.videoUrl && (ytId || product.videoType === 'mp4'));
  const videoThumb = product.videoThumbUrl || (ytId ? `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg` : imgSrc);
  const savings =
    recent && product.originalPriceClp && product.originalPriceClp > product.priceClp ? product.originalPriceClp - product.priceClp : 0;
  const firstAud = AUDIENCE_MAP.get(audiences[0] || '');
  const crumbs = [
    { href: '/', label: 'Inicio' },
    firstAud ? { href: `/para/${firstAud.slug}`, label: firstAud.shortName } : { href: '/buscar', label: 'Catálogo' },
    { label: product.title },
  ];
  const trackPayload = JSON.stringify({ productId: product.id, videoSlug: null, pagePath: path });
  const reputationLabel = product.sellerReputation === 'green' ? 'verde' : product.sellerReputation === 'yellow' ? 'amarilla' : 'verificada';

  const stickyCta = (
    <div class="sticky-cta lg:hidden" data-sticky-cta>
      <div class="flex items-center gap-3 p-2 pl-4">
        <div class="min-w-0 flex-1">
          <p class="truncate text-[11px] font-bold text-ink-500">{product.title}</p>
          <p class="tnum font-display text-xl font-extrabold leading-tight text-ink">
            {priceLabelFor(product)}
            {recent && product.discountPct > 0 && <span class="ml-1.5 align-middle text-xs font-extrabold text-coral-600">-{product.discountPct}%</span>}
          </p>
        </div>
        <a href={targetUrl} target="_blank" rel="sponsored noopener noreferrer" data-track-click={trackPayload} class="cta-ml btn btn-coral">
          Ver en Mercado Libre <Icon name="external" class="h-4 w-4" strokeWidth={2.4} />
        </a>
      </div>
    </div>
  );

  return c.html(
    <Layout
      config={config}
      title={recent ? `${product.title} · Precio ref. ${priceLabelFor(product)}` : product.title}
      description={product.shortPitch}
      canonicalPath={path}
      pagePath={path}
      ogImage={product.imageUrl?.startsWith('http') ? product.imageUrl : undefined}
      jsonLd={[buildProductJsonLd(config, product), buildBreadcrumbJsonLd(config, crumbs)]}
      stickyCta={stickyCta}
    >
      <section class="mx-auto max-w-7xl px-4 pt-5 sm:pt-8">
        <Breadcrumbs items={crumbs} />

        <div class="mt-4 grid grid-cols-[minmax(0,1fr)] gap-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-12">
          <div class="lg:sticky lg:top-28 lg:self-start" data-product-gallery>
            <div class="relative overflow-hidden rounded-[2rem] border-2 border-ink bg-white shadow-pop">
              <div data-gallery-photo-wrap class="relative">
                <img
                  src={imgSrc}
                  alt={product.title}
                  width={640}
                  height={640}
                  data-gallery-main
                  class={`vt-product-hero aspect-square w-full ${illustrated ? 'object-cover' : 'object-contain p-5 sm:p-7'}`}
                />
                {gallery.length > 1 && (
                  <>
                    <button
                      type="button"
                      data-gallery-prev
                      class="absolute left-3 top-1/2 z-10 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full border-2 border-ink bg-white/95 text-ink shadow-pop-xs transition hover:bg-sun-300"
                      aria-label="Foto anterior"
                    >
                      <Icon name="chevronLeft" class="h-5 w-5" strokeWidth={2.6} />
                    </button>
                    <button
                      type="button"
                      data-gallery-next
                      class="absolute right-3 top-1/2 z-10 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full border-2 border-ink bg-white/95 text-ink shadow-pop-xs transition hover:bg-sun-300"
                      aria-label="Foto siguiente"
                    >
                      <Icon name="chevronRight" class="h-5 w-5" strokeWidth={2.6} />
                    </button>
                    <span
                      data-gallery-counter
                      class="tnum pointer-events-none absolute bottom-4 left-4 rounded-full border-2 border-ink bg-white/95 px-2.5 py-1 text-xs font-extrabold text-ink shadow-pop-xs"
                    >
                      1 / {gallery.length}
                    </span>
                  </>
                )}
              </div>

              {hasVideo && (
                <div
                  data-gallery-video-wrap
                  data-video-type={product.videoType || (ytId ? 'youtube' : 'mp4')}
                  data-video-url={product.videoUrl || ''}
                  data-youtube-id={ytId || ''}
                  hidden
                  class="relative flex aspect-square w-full flex-col justify-center bg-ink"
                >
                  <div data-gallery-video-stage class="aspect-video w-full bg-black"></div>
                  {product.videoTitle && (
                    <p class="truncate px-4 pt-3 text-center text-xs font-bold text-ink-200">{product.videoTitle}</p>
                  )}
                </div>
              )}

              <div class="pointer-events-none absolute left-3 top-3 flex max-w-[70%] flex-col items-start gap-2" data-gallery-badges>
                {product.trendBadge && (
                  <span class="inline-flex items-center gap-1 rounded-full border-2 border-ink bg-sun-400 px-2.5 py-1 text-xs font-extrabold text-ink shadow-pop-xs">
                    <Icon name="flame" class="h-3.5 w-3.5 text-coral-600" /> {product.trendBadge}
                  </span>
                )}
                {product.isFull === 1 && (
                  <span class="inline-flex items-center gap-1 rounded-full border-2 border-ink bg-mint-400 px-2.5 py-1 text-xs font-extrabold text-ink shadow-pop-xs">
                    <Icon name="bolt" class="icon-solid h-4 w-4" /> Envío Full
                  </span>
                )}
                {expiresIso && (
                  <span class="inline-flex items-center gap-1 rounded-full border-2 border-ink bg-ink px-2.5 py-1 text-xs font-bold text-sun-300">
                    <Icon name="clock" class="h-4 w-4" /> Vence en{' '}
                    <span class="tnum" data-countdown={expiresIso}>
                      {remaining}
                    </span>
                  </span>
                )}
              </div>
              <div class="absolute right-3 top-3 z-10 flex flex-col gap-2">
                <FavButton slug={product.slug} title={product.title} class="!h-11 !w-11" />
                <button
                  type="button"
                  class="fav-btn !h-11 !w-11"
                  data-share
                  data-share-url={codeUrl}
                  data-share-title={`${product.title} (#${shortCode})`}
                  aria-label="Compartir este regalo"
                >
                  <Icon name="share" strokeWidth={2.2} />
                </button>
              </div>
              {recent && product.discountPct > 0 && (
                <span class="sticker pointer-events-none absolute bottom-4 right-4 !h-20 !w-20" data-gallery-discount>
                  <span>
                    <span class="block text-2xl font-extrabold tracking-tight">-{product.discountPct}%</span>
                    <span class="block text-[0.65rem] font-black tracking-[0.14em]">OFF</span>
                  </span>
                </span>
              )}
            </div>

            {(gallery.length > 1 || hasVideo) && (
              <div class="mt-3 flex items-center gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Fotos y video del producto">
                {gallery.map((url, idx) => (
                  <button
                    key={url}
                    type="button"
                    data-gallery-thumb={idx}
                    data-gallery-src={url}
                    aria-selected={idx === 0 ? 'true' : 'false'}
                    class={`gallery-thumb relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border-2 bg-white p-1 transition sm:h-[4.5rem] sm:w-[4.5rem] ${idx === 0 ? 'is-active' : ''}`}
                  >
                    <img src={url} alt={`${product.title} vista ${idx + 1}`} class="h-full w-full object-contain" loading="lazy" />
                  </button>
                ))}
                {hasVideo && (
                  <button
                    type="button"
                    data-gallery-video-tab
                    aria-selected="false"
                    class="gallery-thumb relative h-16 w-24 shrink-0 overflow-hidden rounded-2xl border-2 bg-ink transition sm:h-[4.5rem] sm:w-28"
                  >
                    <img src={videoThumb} alt={`Video demo de ${product.title}`} class="h-full w-full object-cover opacity-70" loading="lazy" />
                    <span class="absolute inset-0 flex flex-col items-center justify-center gap-0.5 bg-ink/40 text-white">
                      <span class="grid h-7 w-7 place-items-center rounded-full border-2 border-white bg-coral-500 shadow">
                        <Icon name="play" class="icon-solid h-3.5 w-3.5" />
                      </span>
                      <span class="tnum text-[10px] font-extrabold">{product.videoDuration || 'Video'}</span>
                    </span>
                  </button>
                )}
              </div>
            )}

            <TrustTiles reputationLabel={reputationLabel} isFull={product.isFull === 1} class="mt-4 hidden lg:grid" />
          </div>

          <div class="flex flex-col">
            <div class="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                data-copy-url={codeUrl}
                title={`Copiar link directo /c/${shortCode}`}
                aria-label={`Código #${shortCode}, tocar para copiar enlace corto`}
                class="tnum inline-flex items-center gap-1 rounded-full border border-ink/20 bg-ink-50 px-2.5 py-0.5 font-mono text-xs font-extrabold text-ink-700 transition hover:border-ink hover:bg-sun-100 hover:text-ink"
              >
                <Icon name="hash" class="h-3 w-3 text-coral-600" strokeWidth={2.8} />
                <span data-copy-label>{shortCode}</span>
              </button>
              {audiences.map((a) => {
                const item = AUDIENCE_MAP.get(a);
                if (!item) return null;
                const v = audienceVisual(a);
                return (
                  <a key={a} href={`/para/${a}`} class={`chip chip-soft ${TONES[v.tone].soft}`}>
                    <Icon name={v.icon} class="h-3.5 w-3.5" /> {item.shortName}
                  </a>
                );
              })}
              {occasions.slice(0, 3).map((o) => {
                const item = OCCASION_MAP.get(o);
                if (!item) return null;
                return (
                  <a key={o} href={`/regalos/${o}`} class="chip !border-ink/15 bg-white text-ink-700">
                    <Icon name={occasionVisual(o).icon} class="h-3.5 w-3.5" /> {item.shortName}
                  </a>
                );
              })}
            </div>

            <h1 class="mt-4 font-display text-[2rem] font-extrabold leading-[1.02] tracking-tight text-ink sm:text-[2.7rem]">{product.title}</h1>

            <div class="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-ink-500">
              {product.rating && (
                <span class="inline-flex items-center gap-1 font-bold text-ink">
                  <span class="flex text-sun-500">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Icon key={n} name="star" class={`h-4 w-4 ${n <= Math.round(product.rating || 0) ? 'icon-solid' : 'opacity-40'}`} />
                    ))}
                  </span>
                  {product.rating.toFixed(1)}
                  <span class="font-medium text-ink-400">({product.reviewsCount} reseñas)</span>
                </span>
              )}
              {product.mlCategory && <span>· {product.mlCategory}</span>}
            </div>

            <div class="mt-5 rounded-[1.6rem] border-2 border-ink bg-white p-5 shadow-pop-sm">
              <div class="flex flex-wrap items-end gap-x-3 gap-y-1">
                <span class="tnum font-display text-[2.6rem] font-extrabold leading-none tracking-tight text-ink">{priceLabelFor(product)}</span>
                {savings > 0 && <span class="tnum pb-1 text-lg font-semibold text-ink-400 line-through">{formatClp(product.originalPriceClp!)}</span>}
                {savings > 0 && (
                  <span class="tnum mb-1 rounded-lg border-2 border-ink bg-mint-400 px-2 py-0.5 text-xs font-extrabold text-ink">Ahorras {formatClp(savings)}</span>
                )}
              </div>
              <p class="mt-3 flex items-start gap-1.5 text-xs leading-relaxed text-ink-500">
                <Icon name="refresh" class="mt-px h-3.5 w-3.5" />
                <span>
                  Última lectura {formatRelativeTimeEs(product.lastCheckedAt)}.
                  {remaining ? ` Oferta activa por ${remaining}.` : ''} El precio final y stock vigente siempre aparecen en Mercado Libre.
                </span>
              </p>
              <a
                href={targetUrl}
                target="_blank"
                rel="sponsored noopener noreferrer"
                data-track-click={trackPayload}
                data-main-cta
                class="cta-ml btn btn-coral btn-lg btn-block mt-5 !whitespace-normal !py-4 text-center !text-base"
              >
                Ver precio y comprar en Mercado Libre
                <Icon name="external" class="h-5 w-5" strokeWidth={2.4} />
              </a>
              <div class="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  class="inline-flex items-center justify-center gap-2 rounded-xl border border-mint-600/30 bg-mint-50/80 px-4 py-2.5 text-sm font-bold text-mint-800 transition hover:border-mint-600 hover:bg-mint-100"
                >
                  <Icon name="whatsapp" class="h-4 w-4 text-mint-600" strokeWidth={2.2} />
                  Enviar por WhatsApp
                </a>
                <button
                  type="button"
                  data-copy-url={codeUrl}
                  class="inline-flex items-center justify-center gap-2 rounded-xl border border-ink/15 bg-ink-50/70 px-4 py-2.5 text-sm font-bold text-ink-700 transition hover:border-ink hover:bg-sun-50 hover:text-ink"
                >
                  <Icon name="copy" class="h-4 w-4 text-ink-500" strokeWidth={2.2} />
                  <span data-copy-label>Copiar link /c/{shortCode}</span>
                </button>
              </div>
              {hasVideo && (
                <button
                  type="button"
                  data-gallery-open-video
                  class="btn btn-paper btn-block mt-2.5 !py-2.5 !text-sm"
                >
                  <Icon name="play" class="icon-solid h-4 w-4 text-coral-500" />
                  Ver video unboxing / demo{product.videoDuration ? ` (${product.videoDuration})` : ''}
                </button>
              )}
              <p class="mt-2.5 text-center text-[11px] font-medium text-ink-400">
                Enlace directo a Mercado Libre Chile (afiliado · sin costo extra para ti).
              </p>
            </div>
            <TrustTiles reputationLabel={reputationLabel} isFull={product.isFull === 1} class="mt-4 grid lg:hidden" />

            <div class="mt-6 space-y-4">
              <div class="rounded-[1.4rem] bg-grape-50 p-5">
                <h2 class="flex items-center gap-2 font-display text-lg font-extrabold text-grape-900">
                  <Icon name="sparkles" class="h-5 w-5 text-grape-500" /> Por qué lo recomendamos
                </h2>
                <p class="mt-2 text-[0.95rem] leading-relaxed text-ink-700">{product.shortPitch}</p>
              </div>
              {product.watchOut && (
                <div class="rounded-[1.4rem] border-2 border-sun-300 bg-sun-50 p-5">
                  <h2 class="flex items-center gap-2 font-display text-lg font-extrabold text-sun-900">
                    <Icon name="alert" class="h-5 w-5 text-sun-600" /> Qué revisar antes de comprar
                  </h2>
                  <p class="mt-2 text-sm leading-relaxed text-sun-900">{product.watchOut}</p>
                </div>
              )}
              {audiences.length > 0 && (
                <div>
                  <h2 class="eyebrow text-ink-400">Ideal para</h2>
                  <div class="mt-2.5 flex flex-wrap gap-2">
                    {audiences.map((a) => {
                      const item = AUDIENCE_MAP.get(a);
                      if (!item) return null;
                      const v = audienceVisual(a);
                      return (
                        <a key={a} href={`/para/${a}`} class="pill-link !border-ink/15">
                          <Icon name={v.icon} class={`h-4 w-4 ${TONES[v.tone].text}`} /> {item.name}
                        </a>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {relatedFiltered.length > 0 && (
          <div class="mt-16">
            <SectionHeader eyebrow="Te puede servir" icon="gift" title="Otras ideas similares" />
            <div class="mt-5">
              <Carousel label="Ideas similares">
                {relatedFiltered.map((item, i) => (
                  <CarouselItem key={item.id}>
                    <ProductCard product={item} pagePath={path} config={config} index={i} />
                  </CarouselItem>
                ))}
              </Carousel>
            </div>
          </div>
        )}
      </section>
    </Layout>
  );
});

publicRoutes.get('/mi-lista', async (c) => {
  const sharedParam = (c.req.query('s') || '').slice(0, 2000);
  const sharedSlugs = sharedParam ? sharedParam.split(',') : [];
  const [config, sharedItems] = await Promise.all([
    getSiteConfig(c.env),
    sharedSlugs.length ? getPublishedProductsBySlugs(c.env, sharedSlugs) : Promise.resolve([]),
  ]);
  const isShared = sharedSlugs.length > 0;

  return c.html(
    <Layout
      config={config}
      title={isShared ? 'Una lista de regalos para ti' : 'Mi lista de regalos'}
      description="Guarda ideas de regalos con un toque y comparte tu lista por WhatsApp."
      canonicalPath="/mi-lista"
      pagePath="/mi-lista"
      activeTab="lista"
      noindex
    >
      <PageHero
        tone="pink"
        icon="heart"
        eyebrow={isShared ? 'Lista compartida' : 'Tus favoritos'}
        title={isShared ? 'Una lista de regalos para ti' : 'Mi lista de regalos'}
        desc={
          isShared
            ? 'Alguien armó esta lista con ideas que le encantan. Guárdala o úsala para no fallar con el regalo.'
            : 'Toca el corazón en cualquier regalo para guardarlo aquí. Después compártelo por WhatsApp o úsalo de lista de deseos.'
        }
        crumbs={[{ href: '/', label: 'Inicio' }, { label: 'Mi lista' }]}
      />
      <section class="mx-auto max-w-7xl px-4 pt-7" data-fav-root data-shared={isShared ? '1' : '0'}>
        <div class="flex flex-wrap items-center justify-between gap-3" data-fav-toolbar hidden={!isShared || sharedItems.length === 0}>
          <p class="font-display text-lg font-extrabold text-ink">
            <span class="tnum" data-fav-total>
              {sharedItems.length}
            </span>{' '}
            regalos en la lista
          </p>
          <div class="flex flex-wrap gap-2">
            {isShared ? (
              <button type="button" class="btn btn-coral btn-sm" data-fav-import={sharedItems.map((p) => p.slug).join(',')}>
                <Icon name="heart" class="h-4 w-4" /> Guardar en mi lista
              </button>
            ) : (
              <>
                <a href="#" class="btn btn-mint btn-sm" data-fav-whatsapp target="_blank" rel="noopener noreferrer">
                  <Icon name="whatsapp" class="h-4 w-4" /> Enviar por WhatsApp
                </a>
                <button type="button" class="btn btn-paper btn-sm" data-fav-share>
                  <Icon name="share" class="h-4 w-4" /> Compartir enlace
                </button>
                <button type="button" class="btn btn-paper btn-sm" data-fav-clear>
                  <Icon name="x" class="h-4 w-4" /> Vaciar
                </button>
              </>
            )}
          </div>
        </div>

        <div class="mt-5" data-fav-grid>
          {isShared ? (
            <ProductGrid items={sharedItems} pagePath="/mi-lista" config={config} />
          ) : (
            <div class="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4" data-fav-skeleton aria-hidden="true">
              {[0, 1, 2, 3].map((n) => (
                <div key={n} class="aspect-[3/4] animate-pulse rounded-[1.6rem] bg-ink/5"></div>
              ))}
            </div>
          )}
        </div>

        <div data-fav-empty hidden={isShared && sharedItems.length > 0}>
          <EmptyState
            title={isShared ? 'Esta lista ya no tiene productos disponibles' : 'Aún no guardas regalos'}
            desc="Toca el corazón en cualquier tarjeta para armar tu lista. Se guarda en este dispositivo, sin registrarte."
          >
            <a href="/ofertas" class="btn btn-coral">
              <Icon name="flame" class="h-4 w-4" /> Ver ofertas
            </a>
            <a href="/buscar" class="btn btn-paper">
              Buscar regalos
            </a>
          </EmptyState>
        </div>
      </section>
    </Layout>
  );
});

publicRoutes.get('/mi-lista/fragment', async (c) => {
  const slugs = (c.req.query('s') || '').slice(0, 2000).split(',');
  const [config, items] = await Promise.all([
    getSiteConfig(c.env),
    getPublishedProductsBySlugs(c.env, slugs),
  ]);
  if (items.length === 0) {
    return c.body(null, 204);
  }
  return c.html(<ProductGrid items={items} pagePath="/mi-lista" config={config} />, 200, { 'Cache-Control': 'no-store' });
});

publicRoutes.get('/sorpresa', async (c) => {
  const tier = BUDGET_MAP.get(c.req.query('budget') || '');
  const slug = await getRandomPublishedSlug(c.env, tier?.maxClp ?? undefined);
  c.header('Cache-Control', 'no-store');
  return c.redirect(slug ? `/producto/${slug}` : '/buscar');
});

publicRoutes.get('/api/count', async (c) => {
  const tier = BUDGET_MAP.get(c.req.query('budget') || '');
  const q = (c.req.query('q') || '').slice(0, 80);
  const normalizedCode = q ? normalizeShortCodeQuery(q) : null;

  const [items, exactProduct] = await Promise.all([
    queryPublishedProducts(c.env, {
      audience: c.req.query('audience') || undefined,
      occasion: c.req.query('occasion') || undefined,
      minClp: tier?.minClp,
      maxClp: tier?.maxClp ?? undefined,
      onlyFull: c.req.query('full') === '1',
      onlyDeals: c.req.query('deals') === '1',
      q: q || undefined,
      limit: 500,
    }),
    normalizedCode ? findPublishedProductByShortCode(c.env, normalizedCode) : Promise.resolve(null),
  ]);

  const codeMatch = exactProduct
    ? {
        shortCode: getProductShortCode(exactProduct),
        slug: exactProduct.slug,
        title: exactProduct.title,
        priceClp: hasRecentPrice(exactProduct) ? exactProduct.priceClp : null,
        priceLabel: priceLabelFor(exactProduct),
        imageUrl: productImageSrc(exactProduct),
        url: `/producto/${exactProduct.slug}`,
      }
    : null;

  return c.json({ count: items.length, codeMatch }, 200, { 'Cache-Control': 'public, max-age=60' });
});

publicRoutes.get('/sobre', async (c) => {
  const config = await getSiteConfig(c.env);
  const pillars: { icon: IconName; tone: Tone; title: string; desc: string }[] = [
    { icon: 'shield', tone: 'mint', title: 'Vendedores confiables', desc: 'Solo incluimos productos nuevos o reacondicionados de vendedores con reputación verde o amarilla.' },
    { icon: 'coin', tone: 'sun', title: 'Presupuesto claro en CLP', desc: 'Ordenamos cada guía por tramos reales, desde menos de $10.000 hasta regalos estrella sobre $60.000.' },
    { icon: 'alert', tone: 'coral', title: 'Sin reseñas inventadas', desc: 'Explicamos para quién sirve el regalo y qué revisar antes de pagar: pilas, tallas, medidas o tiempos de despacho.' },
    { icon: 'clock', tone: 'grape', title: 'Ofertas con caducidad de 24 horas', desc: 'Las ofertas se verifican con fecha y hora, y caducan solas a las 24 horas para evitar precios antiguos.' },
  ];
  return c.html(
    <Layout
      config={config}
      title={`Cómo funciona ${config.siteName}`}
      description="Conoce nuestro criterio para seleccionar ideas de regalos y ofertas en Mercado Libre Chile."
      canonicalPath="/sobre"
      pagePath="/sobre"
    >
      <PageHero
        tone="grape"
        icon="shield"
        eyebrow="Nuestro criterio"
        title={`Cómo elegimos los regalos en ${config.siteName}`}
        desc="Cuando llega un cumpleaños, un bautizo, un amigo secreto o Navidad, pasar una hora entre miles de publicaciones parecidas agota. Hicimos el filtro por ti."
        crumbs={[{ href: '/', label: 'Inicio' }, { label: 'Cómo elegimos' }]}
      />
      <section class="mx-auto max-w-7xl px-4 pt-10">
        <SectionHeader eyebrow="Nuestros 4 filtros básicos" icon="check" tone="mint" title="Lo que tiene que cumplir cada idea" />
        <div class="mt-6 grid gap-4 sm:grid-cols-2">
          {pillars.map((p, i) => (
            <div key={p.title} class="flex gap-4 rounded-[1.6rem] border-2 border-ink bg-white p-5 shadow-pop-sm" data-reveal style={`--d:${i * 70}ms`}>
              <span class={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl border-2 border-ink ${TONES[p.tone].solid}`}>
                <Icon name={p.icon} class="h-5 w-5" />
              </span>
              <div>
                <h3 class="font-display text-lg font-extrabold text-ink">{p.title}</h3>
                <p class="mt-1 text-sm leading-relaxed text-ink-500">{p.desc}</p>
              </div>
            </div>
          ))}
        </div>
        <div class="mt-10 flex flex-col items-center gap-5 rounded-[2rem] border-2 border-ink bg-paper p-6 text-center shadow-pop sm:flex-row sm:text-left">
          <Mascot mood="happy" class="h-28 w-28 shrink-0" />
          <div class="flex-1">
            <p class="font-display text-2xl font-extrabold text-ink">Hola, soy Regalín.</p>
            <p class="mt-1 text-sm leading-relaxed text-ink-500">
              Muestro la fecha de revisión, retiro las ofertas vencidas y te aviso qué revisar antes de comprar. Tú solo eliges.
            </p>
          </div>
          <a href="/buscar" class="btn btn-coral btn-lg">
            Probar el buscador
          </a>
        </div>
      </section>
    </Layout>
  );
});

publicRoutes.get('/divulgacion-afiliados', async (c) => {
  const config = await getSiteConfig(c.env);
  const blocks: { icon: IconName; title: string; text: string }[] = [
    { icon: 'link', title: 'Enlaces de afiliado', text: config.affiliateDisclosure },
    {
      icon: 'info',
      title: 'Independencia',
      text: `${config.siteName} es un proyecto editorial independiente y no representa ni es administrado por Mercado Libre Chile Ltda. Cualquier consulta sobre pedidos, envíos, cambios o garantías debe realizarse directamente en tu cuenta de Mercado Libre.`,
    },
    {
      icon: 'coin',
      title: 'Precios y disponibilidad',
      text: 'Todos los montos en pesos chilenos (CLP) son referenciales a la fecha y hora indicadas en cada tarjeta. Al hacer clic irás directo a la publicación oficial en Mercado Libre, donde rigen el precio y stock actuales.',
    },
  ];
  return c.html(
    <Layout
      config={config}
      title="Divulgación de enlaces de afiliado"
      description="Transparencia sobre enlaces de afiliado de Mercado Libre Chile y precios referenciales."
      canonicalPath="/divulgacion-afiliados"
      pagePath="/divulgacion-afiliados"
    >
      <PageHero
        tone="ink"
        icon="info"
        eyebrow="Transparencia"
        title="Divulgación de Afiliados y Transparencia"
        desc="Cómo nos financiamos y qué significan los precios que ves."
        crumbs={[{ href: '/', label: 'Inicio' }, { label: 'Divulgación de afiliados' }]}
      />
      <section class="mx-auto max-w-4xl px-4 pt-10">
        <div class="space-y-4">
          {blocks.map((b, i) => (
            <div key={b.title} class="flex gap-4 rounded-[1.6rem] border-2 border-ink bg-white p-5 shadow-pop-sm sm:p-6" data-reveal style={`--d:${i * 70}ms`}>
              <span class="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-ink text-sun-300">
                <Icon name={b.icon} class="h-5 w-5" />
              </span>
              <div>
                <h2 class="font-display text-lg font-extrabold text-ink">{b.title}</h2>
                <p class="mt-1.5 text-sm leading-relaxed text-ink-600">{b.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </Layout>
  );
});

publicRoutes.get('/robots.txt', async (c) => {
  const config = await getSiteConfig(c.env);
  const body = `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nDisallow: /mi-lista\nDisallow: /sorpresa\n\nSitemap: ${config.siteUrl}/sitemap.xml\n`;
  return c.text(body, 200, { 'Cache-Control': 'public, max-age=3600' });
});

publicRoutes.get('/sitemap.xml', async (c) => {
  const db = getDb(c.env);
  const [config, prodRows, colRows] = await Promise.all([
    getSiteConfig(c.env),
    db
      .select({ slug: products.slug, updatedAt: products.updatedAt })
      .from(products)
      .where(eq(products.status, 'published')),
    db.select().from(videoCollections).where(eq(videoCollections.isPublished, 1)),
  ]);
  const xml = buildSitemapXml(config, prodRows, colRows);
  return c.body(xml, 200, {
    'Content-Type': 'application/xml; charset=utf-8',
    'Cache-Control': 'public, max-age=1800',
  });
});
