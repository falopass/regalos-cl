import type { Child } from 'hono/jsx';
import type { MlLiveListRow, ProductRow } from '../db/schema';
import type { SiteConfig } from '../types';
import { Mascot } from './Brand';
import { Icon, type IconName } from './Icon';
import { ProductCard } from './ProductCard';
import { TONES, type Tone } from './theme';

export function SectionHeader({
  eyebrow,
  title,
  desc,
  href,
  hrefLabel = 'Ver todo',
  tone = 'coral',
  icon,
  live = false,
  light = false,
}: {
  eyebrow?: Child;
  title: Child;
  desc?: Child;
  href?: string;
  hrefLabel?: string;
  tone?: Tone;
  icon?: IconName;
  live?: boolean;
  light?: boolean;
}) {
  return (
    <div class="flex flex-wrap items-end justify-between gap-x-6 gap-y-4" data-reveal>
      <div class="max-w-2xl">
        {eyebrow && (
          <p class={`eyebrow ${TONES[tone].text}`}>
            {live ? <span class="live-dot"></span> : icon ? <Icon name={icon} class="h-4 w-4" strokeWidth={2.4} /> : null}
            {eyebrow}
          </p>
        )}
        <h2 class={`mt-2 font-display text-[1.85rem] font-extrabold leading-[1.04] tracking-tight sm:text-[2.5rem] ${light ? 'text-white' : 'text-ink'}`}>
          {title}
        </h2>
        {desc && <p class={`mt-2 text-[0.95rem] leading-relaxed sm:text-base ${light ? 'text-ink-200' : 'text-ink-500'}`}>{desc}</p>}
      </div>
      {href && (
        <a href={href} class={`pill-link group ${light ? '!border-white/80 !bg-white/10 !text-white' : ''}`}>
          {hrefLabel}
          <Icon name="arrowRight" class="h-4 w-4 transition-transform group-hover:translate-x-0.5" strokeWidth={2.4} />
        </a>
      )}
    </div>
  );
}

export function Carousel({ label, children }: { label: string; children: Child }) {
  return (
    <div class="relative" data-carousel>
      <div class="scroll-x fade-x bleed-x gap-3.5 pb-3 pt-1 sm:gap-4" data-carousel-track role="region" aria-label={label} tabindex={0}>
        {children}
      </div>
      <div class="mt-2 flex items-center gap-3">
        <div class="h-1.5 flex-1 overflow-hidden rounded-full bg-ink/10" aria-hidden="true">
          <span class="block h-full w-1/4 rounded-full bg-ink transition-transform duration-200" data-carousel-bar></span>
        </div>
        <div class="hidden gap-2 sm:flex">
          <button type="button" class="icon-btn disabled:opacity-35" data-carousel-prev aria-label="Anterior">
            <Icon name="chevronLeft" strokeWidth={2.6} />
          </button>
          <button type="button" class="icon-btn disabled:opacity-35" data-carousel-next aria-label="Siguiente">
            <Icon name="chevronRight" strokeWidth={2.6} />
          </button>
        </div>
      </div>
    </div>
  );
}

export function CarouselItem({ children, wide = false }: { children: Child; wide?: boolean }) {
  return (
    <div class={`shrink-0 ${wide ? 'w-[86%] sm:w-[60%] lg:w-[40%]' : 'w-[74%] sm:w-[44%] md:w-[33%] lg:w-[23.8%]'}`}>{children}</div>
  );
}

export function ProductGrid({ items, pagePath, config, videoSlug, eagerCount = 2 }: { items: ProductRow[]; pagePath: string; config?: SiteConfig; videoSlug?: string; eagerCount?: number }) {
  return (
    <div data-product-grid class="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
      {items.map((item, i) => (
        <ProductCard key={item.id} product={item} pagePath={pagePath} config={config} videoSlug={videoSlug} index={i} eager={i < eagerCount} />
      ))}
    </div>
  );
}

export interface Crumb {
  href?: string;
  label: string;
}

export function Breadcrumbs({ items, light = false }: { items: Crumb[]; light?: boolean }) {
  return (
    <nav aria-label="Ruta de navegación" class={`flex flex-wrap items-center gap-1.5 text-xs font-bold ${light ? 'text-white/80' : 'text-ink-400'}`}>
      {items.map((item, i) => (
        <>
          {i > 0 && <Icon name="chevronRight" class="h-3.5 w-3.5 opacity-60" strokeWidth={2.6} />}
          {item.href ? (
            <a href={item.href} class={`transition ${light ? 'hover:text-white' : 'hover:text-ink'}`}>
              {item.label}
            </a>
          ) : (
            <span class={`line-clamp-1 ${light ? 'text-white' : 'text-ink'}`} aria-current="page">
              {item.label}
            </span>
          )}
        </>
      ))}
    </nav>
  );
}

export function PageHero({
  tone,
  icon,
  eyebrow,
  title,
  desc,
  crumbs,
  stats,
  children,
}: {
  tone: Tone;
  icon: IconName;
  eyebrow: Child;
  title: Child;
  desc?: Child;
  crumbs?: Crumb[];
  stats?: { label: string; value: Child }[];
  children?: Child;
}) {
  const t = TONES[tone];
  const light = tone !== 'sun';
  return (
    <section class="mx-auto max-w-7xl px-4 pt-5 sm:pt-8">
      {crumbs && (
        <div class="mb-3">
          <Breadcrumbs items={crumbs} />
        </div>
      )}
      <div class={`relative overflow-hidden rounded-[2rem] border-2 border-ink p-6 shadow-pop sm:p-10 ${t.solid} ${tone === 'pine' ? 'snow' : ''}`}>
        <div class="dots-bg pointer-events-none absolute inset-0 opacity-50"></div>
        <div class="pointer-events-none absolute -bottom-10 -right-8 rotate-12 opacity-[0.18] sm:-bottom-14 sm:right-6">
          <Icon name={icon} class="h-56 w-56 sm:h-80 sm:w-80" strokeWidth={1.3} />
        </div>
        <div class="relative max-w-3xl">
          <span class="inline-flex items-center gap-2 rounded-full border-2 border-ink bg-white px-3 py-1 text-xs font-extrabold text-ink shadow-pop-xs">
            <Icon name={icon} class={`h-4 w-4 ${t.text}`} strokeWidth={2.4} />
            {eyebrow}
          </span>
          <h1 class="mt-4 font-display text-[2.15rem] font-extrabold leading-[1] tracking-tight sm:text-5xl lg:text-[3.7rem]">{title}</h1>
          {desc && <p class={`mt-3 max-w-2xl text-[0.95rem] font-medium leading-relaxed sm:text-lg ${light ? 'text-white/90' : 'text-ink-700'}`}>{desc}</p>}
          {stats && stats.length > 0 && (
            <div class="mt-5 flex flex-wrap gap-2">
              {stats.map((s) => (
                <span key={s.label} class={`tnum inline-flex items-baseline gap-1.5 rounded-xl px-3 py-1.5 text-sm font-bold ${light ? 'bg-white/15' : 'bg-white/60'}`}>
                  <span class="font-display text-lg font-extrabold">{s.value}</span>
                  <span class="text-xs opacity-85">{s.label}</span>
                </span>
              ))}
            </div>
          )}
        </div>
        {children && <div class="relative mt-6">{children}</div>}
      </div>
    </section>
  );
}

export function ChipNav({ items, label }: { items: { href: string; label: string; icon?: IconName; iconClass?: string; active?: boolean; count?: number }[]; label: string }) {
  return (
    <nav aria-label={label} class="scroll-x fade-x bleed-x gap-2 py-1">
      {items.map((item) => (
        <a key={item.href} href={item.href} class={`pill-link shrink-0 ${item.active ? 'is-active' : ''}`} aria-current={item.active ? 'page' : undefined}>
          {item.icon && <Icon name={item.icon} class={`h-4 w-4 ${item.active ? '' : item.iconClass || ''}`} />}
          {item.label}
          {item.count !== undefined && <span class="tnum text-[11px] opacity-60">{item.count}</span>}
        </a>
      ))}
    </nav>
  );
}

export function ResultsBar({ count, sortItems }: { count: number; sortItems?: { href: string; label: string; active: boolean }[] }) {
  return (
    <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <p class="font-display text-lg font-extrabold text-ink">
        <span class="tnum">{count}</span> {count === 1 ? 'regalo encontrado' : 'regalos encontrados'}
      </p>
      {sortItems && (
        <div class="scroll-x fade-x bleed-x items-center gap-2 sm:mx-0 sm:px-0 sm:[mask-image:none]">
          <span class="flex shrink-0 items-center gap-1 text-xs font-bold text-ink-400">
            <Icon name="sliders" class="h-4 w-4" /> Ordenar:
          </span>
          {sortItems.map((s) => (
            <a key={s.href} href={s.href} class={`pill-link shrink-0 !py-1.5 !text-xs ${s.active ? 'is-active' : ''}`} aria-current={s.active ? 'page' : undefined}>
              {s.label}
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

export function EmptyState({ title, desc, children }: { title: Child; desc?: Child; children?: Child }) {
  return (
    <div class="card flex flex-col items-center px-6 py-12 text-center">
      <Mascot mood="confused" class="h-32 w-32" />
      <h2 class="mt-4 font-display text-2xl font-extrabold text-ink">{title}</h2>
      {desc && <p class="mt-2 max-w-md text-sm leading-relaxed text-ink-500">{desc}</p>}
      {children && <div class="mt-6 flex flex-wrap justify-center gap-2.5">{children}</div>}
    </div>
  );
}

const TRUST_ITEMS: { icon: IconName; text: string }[] = [
  { icon: 'shield', text: 'Solo vendedores con reputación verde o amarilla' },
  { icon: 'coin', text: 'Precios en pesos chilenos' },
  { icon: 'clock', text: 'Ofertas que caducan en 24 horas' },
  { icon: 'bolt', text: 'Prioridad a Envío Full' },
  { icon: 'sparkles', text: 'Sin costo extra para ti' },
  { icon: 'refresh', text: 'Precios verificados cada 2 horas' },
];

export function TrustMarquee() {
  const row = (hidden: boolean) => (
    <div class="flex shrink-0 items-center" aria-hidden={hidden ? 'true' : undefined}>
      {TRUST_ITEMS.map((item) => (
        <span key={item.text} class="flex items-center gap-2.5 px-6 text-sm font-bold text-ink">
          <Icon name={item.icon} class="h-5 w-5 text-coral-500" />
          {item.text}
          <Icon name="star" class="icon-solid ml-6 h-3.5 w-3.5 text-sun-500" />
        </span>
      ))}
    </div>
  );
  return (
    <div class="border-y-2 border-ink bg-sun-400 py-3.5">
      <div class="marquee">
        <div class="marquee-track">
          {row(false)}
          {row(true)}
        </div>
      </div>
    </div>
  );
}

export function LiveLists({ lists, pagePath }: { lists: MlLiveListRow[]; pagePath: string }) {
  if (lists.length === 0) return null;
  return (
    <div class="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
      {lists.map((list, i) => (
        <a
          key={list.id}
          href={list.affiliateListUrl}
          target="_blank"
          rel="sponsored noopener noreferrer"
          data-track-list={JSON.stringify({ productId: list.id, pagePath })}
          data-reveal
          style={`--d:${i * 70}ms`}
          class="group flex flex-col justify-between rounded-[1.5rem] border-2 border-ink bg-white p-5 shadow-pop-sm transition hover:-translate-y-1 hover:shadow-pop"
        >
          <div>
            <span class="inline-flex items-center gap-1.5 rounded-full bg-ink px-2.5 py-1 text-[11px] font-extrabold text-sun-300">
              <span class="live-dot text-mint-400"></span>
              {list.badge}
            </span>
            <h3 class="mt-3 font-display text-lg font-extrabold leading-snug text-ink">{list.title}</h3>
            <p class="mt-1 text-sm leading-relaxed text-ink-500">{list.description}</p>
          </div>
          <span class="mt-5 inline-flex items-center gap-1.5 text-sm font-extrabold text-coral-600">
            Abrir en Mercado Libre
            <Icon name="external" class="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" strokeWidth={2.4} />
          </span>
        </a>
      ))}
    </div>
  );
}

export function Faq({ items }: { items: { q: string; a: string }[] }) {
  return (
    <div class="space-y-2.5">
      {items.map((item, i) => (
        <details key={item.q} class="faq group rounded-[1.4rem] border-2 border-ink bg-paper transition" data-reveal style={`--d:${i * 50}ms`}>
          <summary class="flex items-center justify-between gap-4 px-5 py-4 font-display text-[1.02rem] font-bold text-ink">
            {item.q}
            <span class="grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 border-ink bg-sun-400">
              <Icon name="x" class="h-3.5 w-3.5 rotate-45" strokeWidth={3} />
            </span>
          </summary>
          <p class="px-5 pb-5 text-sm leading-relaxed text-ink-600">{item.a}</p>
        </details>
      ))}
    </div>
  );
}

const VIDEO_GRADIENTS = [
  'from-coral-500 via-coral-600 to-grape-700',
  'from-grape-500 via-grape-600 to-ink-900',
  'from-sky-500 via-teal-600 to-pine-800',
  'from-pink-500 via-coral-500 to-sun-500',
];

export interface VideoCardData {
  slug: string;
  code: string;
  title: string;
  platform: string;
  itemCount: number;
}

export function platformLabel(platform: string, long = false): string {
  if (platform === 'both') return long ? 'TikTok & Instagram Reels' : 'TikTok · IG';
  if (platform === 'tiktok') return 'TikTok';
  if (platform === 'instagram') return long ? 'Instagram Reels' : 'Reels';
  return platform;
}

export function videoGradient(index: number): string {
  return VIDEO_GRADIENTS[index % VIDEO_GRADIENTS.length];
}

export function VideoCard({ col, index }: { col: VideoCardData; index: number }) {
  return (
    <a href={`/v/${col.slug}`} class={`phone-card bg-gradient-to-br ${videoGradient(index)}`} data-reveal style={`--d:${(index % 4) * 70}ms`}>
      <div class="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-2/3 bg-gradient-to-t from-black/55 to-transparent"></div>
      <div class="flex items-center justify-between gap-2">
        <span class="inline-flex items-center gap-1 rounded-full bg-black/25 px-2 py-1 text-[10px] font-extrabold uppercase tracking-wide">
          <Icon name={col.platform === 'instagram' ? 'instagram' : 'tiktok'} class="h-3.5 w-3.5" />
          {platformLabel(col.platform)}
        </span>
        <span class="text-[11px] font-bold opacity-85">{col.itemCount} productos</span>
      </div>
      <span class="play mx-auto grid h-16 w-16 place-items-center rounded-full border-2 border-ink bg-white text-ink shadow-pop-sm">
        <Icon name="play" class="icon-solid ml-1 h-7 w-7" />
      </span>
      <div>
        <p class="phone-code text-[4.2rem]">#{col.code}</p>
        <p class="mt-2 line-clamp-3 font-display text-[1.05rem] font-extrabold leading-tight">{col.title}</p>
        <p class="mt-3 inline-flex items-center gap-1 text-xs font-extrabold text-sun-300">
          Ver productos <Icon name="arrowRight" class="h-3.5 w-3.5" strokeWidth={2.6} />
        </p>
      </div>
    </a>
  );
}
