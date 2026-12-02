import type { Child } from 'hono/jsx';
import { raw } from 'hono/html';
import { AUDIENCES, BUDGET_TIERS, OCCASIONS } from '../db/taxonomy';
import { getChristmasCountdown } from '../lib/season';
import type { SiteConfig } from '../types';
import { Logo, Mascot, Wordmark } from './Brand';
import { Icon } from './Icon';
import { audienceVisual, budgetVisual, occasionVisual, TONES } from './theme';

export type TabId = 'home' | 'explore' | 'ofertas' | 'videos' | 'lista' | 'none';

export interface LayoutProps {
  config: SiteConfig;
  title: string;
  description: string;
  canonicalPath?: string;
  jsonLd?: string | string[];
  minimal?: boolean;
  pagePath?: string;
  videoSlug?: string;
  ogImage?: string;
  noindex?: boolean;
  activeTab?: TabId;
  stickyCta?: Child;
  children?: Child;
}

const POPULAR_SEARCHES = ['Capibara', 'Bloques Magnéticos', 'Calendario Adviento', 'Harry Potter', 'Stanley', 'Medicube', 'Mundial 2026', 'LEGO'];

const SPECULATION_RULES = JSON.stringify({
  prefetch: [
    {
      where: {
        and: [
          { href_matches: '/*' },
          { not: { href_matches: ['/admin*', '/api/*', '/ir-video*', '/sorpresa*', '/c/*'] } },
        ],
      },
      eagerness: 'moderate',
    },
  ],
});

export function Layout({
  config,
  title,
  description,
  canonicalPath = '/',
  jsonLd,
  minimal = false,
  pagePath = '/',
  videoSlug,
  ogImage,
  noindex = false,
  activeTab = 'none',
  stickyCta,
  children,
}: LayoutProps) {
  const canonicalUrl = `${config.siteUrl}${canonicalPath}`;
  const fullTitle = title.includes(config.siteName) ? title : `${title} | ${config.siteName}`;
  const jsonLdList = Array.isArray(jsonLd) ? jsonLd : jsonLd ? [jsonLd] : [];
  const image = ogImage
    ? ogImage.startsWith('http')
      ? ogImage
      : `${config.siteUrl}${ogImage}`
    : `${config.siteUrl}/og.png`;

  return (
    <>
      {raw('<!DOCTYPE html>')}
      <html lang="es-CL" class="no-js">
        <head>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
          <title>{fullTitle}</title>
          <meta name="description" content={description} />
          <link rel="canonical" href={canonicalUrl} />
          {noindex && <meta name="robots" content="noindex, follow" />}
          <meta property="og:type" content="website" />
          <meta property="og:locale" content="es_CL" />
          <meta property="og:site_name" content={config.siteName} />
          <meta property="og:title" content={fullTitle} />
          <meta property="og:description" content={description} />
          <meta property="og:url" content={canonicalUrl} />
          <meta property="og:image" content={image} />
          <meta name="twitter:card" content="summary_large_image" />
          <meta name="twitter:title" content={fullTitle} />
          <meta name="twitter:description" content={description} />
          <meta name="twitter:image" content={image} />
          <meta name="theme-color" content="#FFF7EC" />
          <meta name="color-scheme" content="light" />
          <meta name="format-detection" content="telephone=no" />
          <link rel="manifest" href="/manifest.webmanifest" />
          <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
          <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
          <link rel="preload" href="/assets/bricolage-grotesque-latin-opsz-normal.woff2" as="font" type="font/woff2" crossorigin="" />
          <link rel="preload" href="/assets/inter-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin="" />
          <link rel="stylesheet" href="/assets/styles.css" />
          <script>{raw("document.documentElement.classList.replace('no-js','js')")}</script>
          <script type="speculationrules">{raw(SPECULATION_RULES)}</script>
          {jsonLdList.map((schema, i) => (
            <script key={i} type="application/ld+json">
              {raw(schema)}
            </script>
          ))}
        </head>
        <body
          class={`min-h-screen bg-cream font-sans text-ink antialiased ${minimal ? '' : 'pb-24 lg:pb-0'}`}
          data-page-path={pagePath}
          data-video-slug={videoSlug || ''}
        >
          <a href="#contenido" class="skip-link">
            Saltar al contenido
          </a>
          {!minimal && <AnnouncementBar config={config} />}
          {!minimal && <Header config={config} />}

          <main id="contenido">{children}</main>

          <Footer config={config} minimal={minimal} />

          {!minimal && <SearchDialog />}
          {!minimal && <ExploreSheet />}
          <VideoModal />
          {stickyCta
            ? stickyCta
            : !minimal && <TabBar active={activeTab} />}

          <div id="toast" class="toast" role="status" aria-live="polite"></div>
          <button type="button" class="to-top icon-btn" data-to-top aria-label="Volver arriba">
            <Icon name="arrowUp" />
          </button>
          <script src="/assets/app.js" defer></script>
        </body>
      </html>
    </>
  );
}

function AnnouncementBar({ config }: { config: SiteConfig }) {
  const xmas = getChristmasCountdown();
  const showXmas = config.seasonMode === 'navidad' && (xmas.isToday || xmas.days <= 45);
  return (
    <div class="announce relative z-50 bg-ink text-cream">
      <div class="mx-auto flex h-9 max-w-7xl items-center justify-center gap-2 px-4 text-[12px] font-semibold sm:text-[13px]">
        {showXmas ? (
          <>
            <Icon name="tree" class="h-4 w-4 text-mint-300" />
            {xmas.isToday ? (
              <span>¡Feliz Navidad! Revisa las ofertas que siguen activas hoy.</span>
            ) : (
              <span>
                Faltan{' '}
                <strong class="tnum font-extrabold text-sun-300" data-xmas={xmas.targetIso} data-xmas-format="long">
                  {xmas.days} {xmas.days === 1 ? 'día' : 'días'}
                </strong>{' '}
                para Navidad<span class="hidden sm:inline"> · Ofertas verificadas cada 2 horas</span>
              </span>
            )}
            <a href="/regalos/navidad" class="ml-1 hidden font-bold text-white sm:inline">
              Ver regalos
            </a>
          </>
        ) : (
          <>
            <Icon name="refresh" class="h-4 w-4 text-sun-300" />
            <span>Ofertas de Mercado Libre Chile verificadas cada 2 horas</span>
            <a href="/ofertas" class="ml-1 font-bold text-white">
              Ver ofertas
            </a>
          </>
        )}
      </div>
    </div>
  );
}

function Header({ config }: { config: SiteConfig }) {
  const kids = AUDIENCES.filter((a) => a.group === 'ninos');
  const adults = AUDIENCES.filter((a) => a.group === 'adultos');
  const special = AUDIENCES.filter((a) => a.group === 'especial');
  const xmas = getChristmasCountdown();

  return (
    <header class="site-header" data-header>
      <div class="mx-auto flex h-16 max-w-7xl items-center gap-2 px-4 sm:h-[4.5rem]">
        <Logo name={config.siteName} />

        <nav class="ml-4 hidden items-center gap-0.5 lg:flex xl:ml-6" aria-label="Navegación principal">
          <details class="mega" data-mega>
            <summary class="nav-link">
              Ocasiones <Icon name="chevronDown" class="h-4 w-4" />
            </summary>
            <div class="mega-panel">
              <div class="mx-auto grid max-w-7xl grid-cols-[1fr_20rem] gap-8 px-4 py-7">
                <div>
                  <p class="eyebrow text-ink-400">Para cada celebración</p>
                  <div class="mt-3 grid grid-cols-3 gap-1">
                    {OCCASIONS.map((occ) => {
                      const v = occasionVisual(occ.slug);
                      return (
                        <a key={occ.slug} href={`/regalos/${occ.slug}`} class="mega-item">
                          <span class={`icon-tile ${TONES[v.tone].soft}`}>
                            <Icon name={v.icon} class="h-5 w-5" />
                          </span>
                          <span class="min-w-0">
                            <span class="block font-display text-[0.95rem] font-bold leading-tight text-ink">{occ.name}</span>
                            <span class="mt-0.5 block truncate text-xs text-ink-500">{occ.description}</span>
                          </span>
                        </a>
                      );
                    })}
                  </div>
                </div>
                <a
                  href="/regalos/navidad"
                  class="snow group relative flex flex-col justify-between overflow-hidden rounded-[1.6rem] border-2 border-ink bg-pine-600 p-5 text-white shadow-pop"
                >
                  <div class="relative">
                    <span class="eyebrow text-pine-100">
                      <Icon name="tree" class="h-4 w-4" /> Temporada {xmas.year}
                    </span>
                    <p class="mt-2 font-display text-2xl font-extrabold leading-tight">Regalos de Navidad que sí llegan a tiempo</p>
                  </div>
                  <div class="relative mt-6 flex items-end justify-between">
                    <span class="rounded-xl bg-white/15 px-3 py-2 text-sm font-bold">
                      <span class="tnum" data-xmas={xmas.targetIso}>
                        {xmas.days} días
                      </span>
                    </span>
                    <span class="btn btn-sun btn-sm">
                      Ver guía <Icon name="arrowRight" class="h-4 w-4" />
                    </span>
                  </div>
                </a>
              </div>
            </div>
          </details>

          <details class="mega" data-mega>
            <summary class="nav-link">
              Para quién <Icon name="chevronDown" class="h-4 w-4" />
            </summary>
            <div class="mega-panel">
              <div class="mx-auto grid max-w-7xl grid-cols-3 gap-8 px-4 py-7">
                {[
                  { title: 'Bebés, niños y jóvenes', items: kids },
                  { title: 'Adultos y familia', items: adults },
                  { title: 'Oficina, hogar y mascotas', items: special },
                ].map((group) => (
                  <div key={group.title}>
                    <p class="eyebrow text-ink-400">{group.title}</p>
                    <div class="mt-3 grid gap-1">
                      {group.items.map((aud) => {
                        const v = audienceVisual(aud.slug);
                        return (
                          <a key={aud.slug} href={`/para/${aud.slug}`} class="mega-item !py-2">
                            <span class={`icon-tile !h-9 !w-9 !rounded-xl ${TONES[v.tone].soft}`}>
                              <Icon name={v.icon} class="h-[1.1rem] w-[1.1rem]" />
                            </span>
                            <span class="font-display text-[0.95rem] font-bold text-ink">{aud.name}</span>
                          </a>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </details>

          <details class="mega" data-mega>
            <summary class="nav-link">
              Presupuesto <Icon name="chevronDown" class="h-4 w-4" />
            </summary>
            <div class="mega-panel">
              <div class="mx-auto max-w-7xl px-4 py-7">
                <p class="eyebrow text-ink-400">¿Cuánto quieres gastar?</p>
                <div class="mt-4 grid grid-cols-6 gap-4">
                  {BUDGET_TIERS.map((tier) => {
                    const b = budgetVisual(tier.slug);
                    return (
                      <a key={tier.slug} href={`/hasta/${tier.slug}`} class={`price-tag !min-h-[7.5rem] ${TONES[b.tone].solid}`}>
                        <span class="text-[11px] font-extrabold uppercase tracking-wider opacity-80">
                          {tier.maxClp === null ? 'Más de' : 'Hasta'}
                        </span>
                        <span class="font-display text-2xl font-extrabold tracking-tight">{tier.maxClp === null ? '$60.000' : tier.shortLabel}</span>
                        <span class="text-xs font-semibold opacity-90">{tier.subtitle}</span>
                      </a>
                    );
                  })}
                  <a href="/sorpresa" class="price-tag !min-h-[7.5rem] bg-white text-ink">
                    <Icon name="dice" class="h-7 w-7 text-grape-500" />
                    <span class="font-display text-xl font-extrabold leading-tight">Sorpréndeme</span>
                    <span class="text-xs font-semibold text-ink-500">Un regalo al azar</span>
                  </a>
                </div>
              </div>
            </div>
          </details>

          <a href="/links" class="nav-link">
            Videos
          </a>
          <a href="/sobre" class="nav-link">
            Cómo elegimos
          </a>
        </nav>

        <div class="ml-auto flex items-center gap-2 sm:gap-2.5">
          <button type="button" class="search-trigger hidden xl:inline-flex" data-open-dialog="search-dialog">
            <Icon name="search" class="h-[1.1rem] w-[1.1rem] text-ink" />
            <span class="flex-1 text-left">Buscar regalos…</span>
            <span class="kbd">/</span>
          </button>
          <button type="button" class="icon-btn xl:hidden" data-open-dialog="search-dialog" aria-label="Buscar regalos">
            <Icon name="search" />
          </button>
          <a href="/mi-lista" class="icon-btn" aria-label="Mi lista de regalos guardados">
            <Icon name="heart" />
            <span class="count-badge tnum" data-fav-count data-empty="true">
              0
            </span>
          </a>
          <a href="/ofertas" class="btn btn-coral hidden sm:inline-flex">
            <span class="live-dot text-sun-300"></span>
            Ofertas hoy
          </a>
        </div>
      </div>
      <div class="scroll-progress" aria-hidden="true">
        <span data-scroll-progress></span>
      </div>
    </header>
  );
}

function SearchDialog() {
  return (
    <dialog id="search-dialog" class="dlg dlg-top" aria-label="Buscar regalos">
      <div class="dlg-panel overflow-hidden rounded-[1.6rem] border-2 border-ink bg-paper shadow-pop-lg">
        <form action="/buscar" method="get" class="flex items-center gap-3 border-b-2 border-ink/10 px-4 sm:px-5">
          <Icon name="search" class="h-5 w-5 text-coral-500" strokeWidth={2.4} />
          <input
            type="search"
            name="q"
            data-search-input
            enterkeyhint="search"
            autocomplete="off"
            placeholder="Busca por regalo, marca o #código de video..."
            aria-label="Busca por regalo, marca o código de video"
            class="h-16 w-full bg-transparent text-lg font-semibold text-ink placeholder:font-medium placeholder:text-ink-300 focus:outline-none"
          />
          <button type="button" class="kbd !h-7 !px-2" data-close-dialog>
            Esc
          </button>
        </form>
        <div data-search-code-match hidden class="border-b-2 border-ink/10 bg-sun-50 px-4 py-3 sm:px-5"></div>
        <div class="space-y-5 p-4 sm:p-5">
          <div>
            <p class="eyebrow text-ink-400">Búsquedas populares</p>
            <div class="mt-2.5 flex flex-wrap gap-2">
              {POPULAR_SEARCHES.map((term) => (
                <a key={term} href={`/buscar?q=${encodeURIComponent(term)}`} class="pill-link !border-ink/15 !py-1.5">
                  <Icon name="search" class="h-3.5 w-3.5 text-ink-400" /> {term}
                </a>
              ))}
            </div>
          </div>
          <div>
            <p class="eyebrow text-ink-400">Por presupuesto</p>
            <div class="mt-2.5 flex flex-wrap gap-2">
              {BUDGET_TIERS.map((tier) => {
                const b = budgetVisual(tier.slug);
                return (
                  <a key={tier.slug} href={`/hasta/${tier.slug}`} class="pill-link !py-1.5">
                    <span class={`h-2.5 w-2.5 rounded-full ${TONES[b.tone].dot}`}></span>
                    {tier.label}
                  </a>
                );
              })}
            </div>
          </div>
          <form action="/ir-video" method="get" class="flex items-center gap-3 rounded-2xl bg-ink p-3 text-white">
            <span class="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-coral-500">
              <Icon name="hash" class="h-5 w-5" strokeWidth={2.6} />
            </span>
            <label class="min-w-0 flex-1">
              <span class="block text-[11px] font-bold uppercase tracking-wider text-ink-300">¿Vienes de un video?</span>
              <input
                type="text"
                name="code"
                inputmode="numeric"
                placeholder="Código, ej: #9185 o 01"
                class="w-full bg-transparent text-base font-bold text-white placeholder:text-ink-400 focus:outline-none"
              />
            </label>
            <button type="submit" class="btn btn-sun btn-sm">
              Ir
            </button>
          </form>
        </div>
      </div>
    </dialog>
  );
}

function ExploreSheet() {
  return (
    <dialog id="explore-sheet" class="dlg dlg-sheet" aria-label="Explorar categorías">
      <div class="dlg-panel border-2 border-b-0 border-ink bg-paper">
        <div class="sticky top-0 z-10 bg-paper/95 px-5 pb-3 pt-3 backdrop-blur">
          <div class="mx-auto h-1.5 w-12 rounded-full bg-ink-200"></div>
          <div class="mt-3 flex items-center justify-between">
            <p class="font-display text-xl font-extrabold">Explorar regalos</p>
            <button type="button" class="icon-btn !h-9 !w-9" data-close-dialog aria-label="Cerrar">
              <Icon name="x" class="h-4 w-4" strokeWidth={2.6} />
            </button>
          </div>
        </div>
        <div class="space-y-6 px-5 pt-2">
          <section>
            <p class="eyebrow text-ink-400">Ocasiones</p>
            <div class="mt-3 grid grid-cols-3 gap-2.5">
              {OCCASIONS.map((occ) => {
                const v = occasionVisual(occ.slug);
                return (
                  <a key={occ.slug} href={`/regalos/${occ.slug}`} class="flex flex-col items-center gap-2 rounded-2xl border-2 border-ink/10 bg-white p-3 text-center active:scale-95">
                    <span class={`icon-tile !h-11 !w-11 ${TONES[v.tone].soft}`}>
                      <Icon name={v.icon} class="h-5 w-5" />
                    </span>
                    <span class="text-[12px] font-bold leading-tight text-ink">{occ.shortName}</span>
                  </a>
                );
              })}
            </div>
          </section>
          <section>
            <p class="eyebrow text-ink-400">¿Para quién?</p>
            <div class="mt-3 flex flex-wrap gap-2">
              {AUDIENCES.map((aud) => {
                const v = audienceVisual(aud.slug);
                return (
                  <a key={aud.slug} href={`/para/${aud.slug}`} class="pill-link !border-ink/15 !py-2">
                    <Icon name={v.icon} class={`h-4 w-4 ${TONES[v.tone].text}`} />
                    {aud.shortName}
                  </a>
                );
              })}
            </div>
          </section>
          <section>
            <p class="eyebrow text-ink-400">Presupuesto</p>
            <div class="mt-3 grid grid-cols-3 gap-2">
              {BUDGET_TIERS.map((tier) => {
                const b = budgetVisual(tier.slug);
                return (
                  <a key={tier.slug} href={`/hasta/${tier.slug}`} class={`rounded-2xl border-2 border-ink px-3 py-2.5 text-center shadow-pop-xs active:scale-95 ${TONES[b.tone].solid}`}>
                    <span class="block text-[10px] font-extrabold uppercase opacity-80">{tier.maxClp === null ? 'Más de' : 'Hasta'}</span>
                    <span class="font-display text-lg font-extrabold">{b.short.replace('+', '')}</span>
                  </a>
                );
              })}
              <a href="/sorpresa" class="rounded-2xl border-2 border-ink bg-white px-3 py-2.5 text-center shadow-pop-xs active:scale-95">
                <Icon name="dice" class="mx-auto h-5 w-5 text-grape-500" />
                <span class="mt-0.5 block text-xs font-extrabold">Sorpréndeme</span>
              </a>
            </div>
          </section>
          <section class="grid grid-cols-2 gap-2 pb-2">
            <a href="/links" class="btn btn-ink">
              <Icon name="video" class="h-4 w-4" /> Videos
            </a>
            <a href="/sobre" class="btn btn-paper">
              <Icon name="shield" class="h-4 w-4" /> Cómo elegimos
            </a>
          </section>
        </div>
      </div>
    </dialog>
  );
}

function TabBar({ active }: { active: TabId }) {
  const cur = (id: TabId) => (active === id ? 'page' : undefined);
  return (
    <nav class="tabbar lg:hidden" data-tabbar aria-label="Navegación rápida">
      <a href="/" class="tab" aria-current={cur('home')}>
        <Icon name="home" />
        <span>Inicio</span>
      </a>
      <button type="button" class="tab" data-open-dialog="explore-sheet" aria-current={cur('explore')}>
        <Icon name="grid" />
        <span>Explorar</span>
      </button>
      <a href="/ofertas" class="tab" aria-current={cur('ofertas')}>
        <span class="tab-fab">
          <Icon name="flame" />
        </span>
        <span>Ofertas</span>
      </a>
      <a href="/links" class="tab" aria-current={cur('videos')}>
        <Icon name="video" />
        <span>Videos</span>
      </a>
      <a href="/mi-lista" class="tab" aria-current={cur('lista')}>
        <Icon name="heart" />
        <span>Mi lista</span>
        <span class="count-badge tnum" data-fav-count data-empty="true">
          0
        </span>
      </a>
    </nav>
  );
}

function Footer({ config, minimal }: { config: SiteConfig; minimal: boolean }) {
  return (
    <footer class={`relative ${minimal ? 'mt-10' : 'mt-24'}`}>
      {!minimal && (
        <div class="mx-auto max-w-7xl px-4">
          <div class="relative z-10 -mb-14 flex flex-col items-center gap-5 overflow-hidden rounded-[2rem] border-2 border-ink bg-sun-400 p-6 shadow-pop sm:flex-row sm:p-8">
            <div class="dots-bg absolute inset-0 opacity-60"></div>
            <Mascot mood="wink" class="relative h-28 w-28 shrink-0 sm:h-32 sm:w-32" />
            <div class="relative flex-1 text-center sm:text-left">
              <p class="font-display text-2xl font-extrabold leading-tight sm:text-3xl">¿Aún no sabes qué regalar?</p>
              <p class="mt-1 text-sm font-semibold text-ink-700">
                Elige para quién, la ocasión y tu presupuesto. En 3 toques tienes ideas.
              </p>
            </div>
            <div class="relative flex flex-wrap justify-center gap-2.5">
              <a href="/buscar" class="btn btn-ink btn-lg">
                <Icon name="sliders" class="h-5 w-5" /> Buscador
              </a>
              <a href="/sorpresa" class="btn btn-paper btn-lg">
                <Icon name="dice" class="h-5 w-5" /> Sorpréndeme
              </a>
            </div>
          </div>
        </div>
      )}
      <div class={`rounded-t-[2.5rem] bg-ink text-cream ${minimal ? 'pt-8' : 'pt-24'}`}>
        <div class="mx-auto max-w-7xl px-4 pb-10">
          {!minimal && (
            <div class="grid gap-10 lg:grid-cols-[1.3fr_2fr]">
              <div>
                <Wordmark name={config.siteName} light class="text-4xl" />
                <p class="mt-4 max-w-sm text-sm leading-relaxed text-ink-200">{config.siteTagline}.</p>
                <div class="mt-5 flex gap-2.5">
                  <a href={config.tiktokUrl} target="_blank" rel="noopener noreferrer" class="grid h-11 w-11 place-items-center rounded-2xl border-2 border-ink-600 text-cream transition hover:-translate-y-0.5 hover:border-cream" aria-label="TikTok">
                    <Icon name="tiktok" class="h-5 w-5" />
                  </a>
                  <a href={config.instagramUrl} target="_blank" rel="noopener noreferrer" class="grid h-11 w-11 place-items-center rounded-2xl border-2 border-ink-600 text-cream transition hover:-translate-y-0.5 hover:border-cream" aria-label="Instagram">
                    <Icon name="instagram" class="h-5 w-5" />
                  </a>
                  <a href="/links" class="inline-flex h-11 items-center gap-2 rounded-2xl border-2 border-ink-600 px-4 text-sm font-bold text-cream transition hover:-translate-y-0.5 hover:border-cream">
                    <Icon name="link" class="h-4 w-4" /> Link-in-bio
                  </a>
                </div>
              </div>
              <div class="grid grid-cols-2 gap-8 text-sm sm:grid-cols-4">
                <FooterCol title="Presupuesto" links={BUDGET_TIERS.map((t) => ({ href: `/hasta/${t.slug}`, label: t.label }))} />
                <FooterCol title="Ocasiones" links={OCCASIONS.slice(0, 6).map((o) => ({ href: `/regalos/${o.slug}`, label: o.name }))} />
                <FooterCol title="Para quién" links={AUDIENCES.slice(0, 7).map((a) => ({ href: `/para/${a.slug}`, label: a.name }))} />
                <FooterCol
                  title="El sitio"
                  links={[
                    { href: '/ofertas', label: 'Ofertas verificadas hoy' },
                    { href: '/links', label: 'Videos TikTok / Reels' },
                    { href: '/mi-lista', label: 'Mi lista' },
                    { href: '/sobre', label: 'Cómo elegimos' },
                    { href: '/divulgacion-afiliados', label: 'Divulgación de afiliados' },
                    { href: '/admin', label: 'Acceso admin' },
                  ]}
                />
              </div>
            </div>
          )}

          <div class={`${minimal ? '' : 'mt-10'} rounded-2xl border border-ink-700 bg-ink-800/60 p-4 text-xs leading-relaxed text-ink-200`}>
            <strong class="font-bold text-cream">Transparencia de Afiliados: </strong>
            {config.affiliateDisclosure}{' '}
            <a href="/divulgacion-afiliados" class="font-bold text-sun-300 underline underline-offset-2">
              Leer más
            </a>
          </div>

          <div class="mt-6 flex flex-col items-center justify-between gap-3 text-center text-xs text-ink-300 sm:flex-row sm:text-left">
            <p>
              © {new Date().getFullYear()} {config.siteName} · Guía independiente de regalos en Chile. No somos un sitio oficial de Mercado Libre.
            </p>
            <a href="/sitemap.xml" class="font-semibold hover:text-cream">
              Mapa del sitio
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}

function VideoModal() {
  return (
    <dialog id="video-dialog" class="dlg dlg-video" aria-label="Video demo del producto">
      <div class="dlg-panel overflow-hidden rounded-[1.75rem] border-2 border-ink bg-ink text-white shadow-pop-lg">
        <div class="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-5">
          <div class="min-w-0">
            <p class="text-[10.5px] font-extrabold uppercase tracking-wider text-sun-300">Video unboxing / demo real</p>
            <p class="truncate font-display text-sm font-extrabold text-white sm:text-base" data-video-modal-title>
              Video del producto
            </p>
          </div>
          <button
            type="button"
            class="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-white/20 bg-white/10 text-white transition hover:bg-coral-500"
            data-close-dialog
            aria-label="Cerrar video"
          >
            <Icon name="x" class="h-4 w-4" strokeWidth={2.6} />
          </button>
        </div>
        <div class="aspect-video w-full bg-black" data-video-modal-stage></div>
        <div class="flex flex-wrap items-center justify-between gap-3 bg-paper px-4 py-3.5 text-ink sm:px-5">
          <div class="min-w-0">
            <div class="flex items-center gap-2">
              <p class="tnum font-display text-xl font-extrabold leading-none text-ink" data-video-modal-price></p>
              <span hidden data-video-modal-code class="tnum rounded-full border border-ink/20 bg-ink-50 px-2 py-0.5 font-mono text-[11px] font-extrabold text-ink-600"></span>
            </div>
            <a href="#" class="mt-1 inline-block text-xs font-bold text-ink-500 underline underline-offset-2 hover:text-coral-600" data-video-modal-detail>
              Ver fotos y detalles completos
            </a>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <a
              href="#"
              target="_blank"
              rel="noopener noreferrer"
              hidden
              data-video-modal-wa
              class="inline-flex items-center gap-1.5 rounded-xl border border-mint-600/30 bg-mint-50 px-3 py-2 text-xs font-bold text-mint-800 transition hover:border-mint-600 hover:bg-mint-100"
            >
              <Icon name="whatsapp" class="h-4 w-4 text-mint-600" strokeWidth={2.2} />
              WhatsApp
            </a>
            <a
              href="#"
              target="_blank"
              rel="sponsored noopener noreferrer"
              data-video-modal-cta
              class="cta-ml btn btn-coral btn-sm sm:btn-md"
            >
              Ver en Mercado Libre
              <Icon name="external" class="h-4 w-4" strokeWidth={2.4} />
            </a>
          </div>
        </div>
      </div>
    </dialog>
  );
}

function FooterCol({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  return (
    <div>
      <h3 class="eyebrow text-sun-300">{title}</h3>
      <ul class="mt-4 space-y-2.5">
        {links.map((l) => (
          <li key={l.href}>
            <a href={l.href} class="text-ink-200 transition hover:text-white">
              {l.label}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
