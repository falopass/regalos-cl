import './styles.css';
import { normalizeShortCodeQuery } from '../lib/viral-kit';

const FAV_KEY = 'rj_favs';
const MAX_FAVS = 60;
const html = document.documentElement;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const numberFmt = new Intl.NumberFormat('es-CL');

function $<T extends Element = HTMLElement>(sel: string, root: Document | Element = document): T | null {
  return root.querySelector<T>(sel);
}
function $$<T extends Element = HTMLElement>(sel: string, root: Document | Element = document): T[] {
  return Array.from(root.querySelectorAll<T>(sel));
}
const pad = (n: number) => String(n).padStart(2, '0');

/* ---------------------------------------------------------------- Tracking */

function sendEvent(endpoint: string, payload: Record<string, unknown>) {
  const url = `/api/events/${endpoint}`;
  const body = JSON.stringify(payload);
  try {
    if (navigator.sendBeacon) {
      navigator.sendBeacon(url, new Blob([body], { type: 'application/json' }));
      return;
    }
  } catch {
    // fall back to fetch
  }
  fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => {});
}

function getTrafficSourceParam(): string | undefined {
  const params = new URLSearchParams(window.location.search);
  const direct = params.get('utm_source') || params.get('src');
  if (direct) {
    try {
      sessionStorage.setItem('rj_src', direct);
    } catch {}
    return direct;
  }
  try {
    return sessionStorage.getItem('rj_src') || undefined;
  } catch {
    return undefined;
  }
}

function initTracking() {
  const pagePath = document.body.dataset.pagePath || window.location.pathname;
  const videoSlug = document.body.dataset.videoSlug || undefined;
  const source = getTrafficSourceParam();
  const referrer = document.referrer || undefined;

  sendEvent('view', { pagePath, videoSlug, source, referrer });

  // Affiliate clicks are recorded without intercepting or delaying the deep link.
  document.addEventListener(
    'click',
    (ev) => {
      const target = ev.target as Element | null;
      if (!target) return;
      const prodLink = target.closest<HTMLElement>('[data-track-click]');
      if (prodLink) {
        try {
          const meta = JSON.parse(prodLink.dataset.trackClick || '{}');
          sendEvent('click', {
            productId: meta.productId || null,
            videoSlug: meta.videoSlug || videoSlug || null,
            pagePath: meta.pagePath || pagePath,
            source,
            referrer,
          });
        } catch {}
        return;
      }
      const listLink = target.closest<HTMLElement>('[data-track-list]');
      if (listLink) {
        try {
          const meta = JSON.parse(listLink.dataset.trackList || '{}');
          sendEvent('list-click', { productId: meta.productId || null, pagePath: meta.pagePath || pagePath, source, referrer });
        } catch {}
      }
    },
    { capture: true }
  );
}

/* ---------------------------------------------------------------- Toast + confetti */

const CHECK_SVG =
  '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#FFC53D" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
let toastTimer = 0;

function toast(message: string, action?: { href: string; label: string }) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.innerHTML = CHECK_SVG;
  const span = document.createElement('span');
  span.textContent = message;
  el.appendChild(span);
  if (action) {
    const a = document.createElement('a');
    a.href = action.href;
    a.textContent = action.label;
    el.appendChild(a);
  }
  el.dataset.show = 'true';
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    el.dataset.show = 'false';
  }, 2800);
}

const BURST_COLORS = ['#FF4F3A', '#FFC53D', '#2EC492', '#7C55F7', '#0EA5E9', '#EC4899'];

function burst(el: Element, count = 14) {
  if (reduceMotion) return;
  const rect = el.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  for (let i = 0; i < count; i++) {
    const p = document.createElement('span');
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
    const dist = 34 + Math.random() * 48;
    p.className = 'burst-p';
    p.style.left = `${cx - 3}px`;
    p.style.top = `${cy - 4}px`;
    p.style.background = BURST_COLORS[i % BURST_COLORS.length];
    p.style.setProperty('--x', `${Math.cos(angle) * dist}px`);
    p.style.setProperty('--y', `${Math.sin(angle) * dist}px`);
    p.style.setProperty('--r', `${Math.random() * 540 - 270}deg`);
    document.body.appendChild(p);
    window.setTimeout(() => p.remove(), 800);
  }
}

function restartClass(el: Element, cls: string) {
  el.classList.remove(cls);
  void (el as HTMLElement).offsetWidth;
  el.classList.add(cls);
}

async function copyText(value: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = value;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {}
    ta.remove();
    return ok;
  }
}

async function shareLink(url: string, title: string) {
  if (navigator.share) {
    try {
      await navigator.share({ title, url });
      return;
    } catch (err) {
      if ((err as DOMException)?.name === 'AbortError') return;
    }
  }
  const ok = await copyText(url);
  toast(ok ? 'Enlace copiado. ¡Pégalo donde quieras!' : 'No pudimos copiar el enlace');
}

/* ---------------------------------------------------------------- Scroll reveal + count up */

let revealObserver: IntersectionObserver | null = null;
let countObserver: IntersectionObserver | null = null;

function finishReveal(el: HTMLElement) {
  el.classList.add('is-visible');
  const delay = parseFloat(el.style.getPropertyValue('--d')) || 0;
  window.setTimeout(() => el.classList.add('reveal-done'), 850 + delay);
}

const revealGroups = new WeakSet<Element>();

function observeReveal(root: Document | Element = document) {
  const els = $$('[data-reveal]:not(.is-visible)', root);
  if (!revealObserver) {
    els.forEach((el) => el.classList.add('is-visible', 'reveal-done'));
    return;
  }
  for (const el of els) {
    // Cards inside horizontal scrollers never intersect the viewport while off to the side, so the scroller reveals them together.
    const group = el.parentElement?.closest('.scroll-x');
    if (group) {
      if (!revealGroups.has(group)) {
        revealGroups.add(group);
        revealObserver.observe(group);
      }
    } else {
      revealObserver.observe(el);
    }
  }
}

function initReveal() {
  if (!reduceMotion && 'IntersectionObserver' in window) {
    revealObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          revealObserver!.unobserve(entry.target);
          if (revealGroups.has(entry.target)) {
            $$('[data-reveal]:not(.is-visible)', entry.target).forEach(finishReveal);
          } else {
            finishReveal(entry.target as HTMLElement);
          }
        }
      },
      { rootMargin: '0px 0px -6% 0px', threshold: 0.06 }
    );
  }
  html.classList.add('reveal-armed');
  observeReveal();
}

function animateCount(el: HTMLElement) {
  const target = Number(el.dataset.countup);
  if (!Number.isFinite(target)) return;
  if (reduceMotion || target < 3) {
    el.textContent = numberFmt.format(target);
    return;
  }
  const duration = 1100;
  const start = performance.now();
  const step = (now: number) => {
    const t = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - t, 3);
    el.textContent = numberFmt.format(Math.round(target * eased));
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function initCountUp() {
  const els = $$('[data-countup]');
  if (!('IntersectionObserver' in window)) return;
  countObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        countObserver!.unobserve(entry.target);
        animateCount(entry.target as HTMLElement);
      }
    },
    { threshold: 0.4 }
  );
  els.forEach((el) => countObserver!.observe(el));
}

/* ---------------------------------------------------------------- Header, progress, tab bar, to-top */

function initScrollUi() {
  const header = $('[data-header]');
  const progress = $('[data-scroll-progress]');
  const tabbar = $('[data-tabbar]');
  const toTop = $('[data-to-top]');
  let lastY = window.scrollY;
  let ticking = false;

  const frame = () => {
    ticking = false;
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (header) header.dataset.scrolled = y > 8 ? 'true' : 'false';
    if (progress) progress.style.setProperty('--progress', String(max > 0 ? Math.min(1, Math.max(0, y / max)) : 0));
    if (tabbar && !html.classList.contains('dlg-open')) {
      const nearBottom = y > max - 120;
      if (y < 200 || nearBottom || y < lastY - 10) tabbar.dataset.hidden = 'false';
      else if (y > lastY + 10) tabbar.dataset.hidden = 'true';
    }
    if (toTop) toTop.dataset.show = y > 1400 ? 'true' : 'false';
    if (Math.abs(y - lastY) > 10) lastY = y;
  };

  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(frame);
      }
    },
    { passive: true }
  );
  window.addEventListener('resize', frame, { passive: true });
  frame();

  toTop?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }));
}

function initStickyCta() {
  const sticky = $('[data-sticky-cta]');
  const main = $('[data-main-cta]');
  if (!sticky) return;
  if (!main || !('IntersectionObserver' in window)) {
    sticky.dataset.visible = 'true';
    return;
  }
  new IntersectionObserver(([entry]) => {
    sticky.dataset.visible = entry.isIntersecting ? 'false' : 'true';
  }).observe(main);
}

/* ---------------------------------------------------------------- Dialogs + mega menus */

const megas = () => $$<HTMLDetailsElement>('details[data-mega]');
function closeMegas(except?: HTMLDetailsElement) {
  megas().forEach((d) => {
    if (d !== except) d.open = false;
  });
}

function openDialog(dialog: HTMLDialogElement) {
  if (dialog.open) return;
  closeMegas();
  dialog.showModal();
  html.classList.add('dlg-open');
  const input = $<HTMLInputElement>('[data-search-input]', dialog);
  if (input) window.setTimeout(() => input.focus(), 40);
}

function initSheetDrag(dialog: HTMLDialogElement) {
  const panel = $('.dlg-panel', dialog);
  if (!panel) return;
  let startY = 0;
  let dy = 0;
  let dragging = false;
  panel.addEventListener(
    'touchstart',
    (ev) => {
      if (panel.scrollTop > 0) return;
      dragging = true;
      startY = ev.touches[0].clientY;
      dy = 0;
    },
    { passive: true }
  );
  panel.addEventListener(
    'touchmove',
    (ev) => {
      if (!dragging) return;
      dy = Math.max(0, ev.touches[0].clientY - startY);
      panel.style.transform = dy ? `translateY(${dy}px)` : '';
      panel.style.transition = 'none';
    },
    { passive: true }
  );
  panel.addEventListener('touchend', () => {
    if (!dragging) return;
    dragging = false;
    panel.style.transition = 'transform 0.3s cubic-bezier(0.16, 1, 0.3, 1)';
    if (dy > 110) {
      panel.style.transform = 'translateY(100%)';
      window.setTimeout(() => {
        dialog.close();
        panel.style.transform = '';
      }, 220);
    } else {
      panel.style.transform = '';
    }
  });
}

function initDialogs() {
  const dialogs = $$<HTMLDialogElement>('dialog.dlg');
  dialogs.forEach((dialog) => {
    dialog.addEventListener('close', () => {
      if (dialog.id === 'video-dialog') {
        const stage = $('[data-video-modal-stage]', dialog);
        if (stage) stage.innerHTML = '';
      }
      if (!dialogs.some((d) => d.open)) html.classList.remove('dlg-open');
    });
    dialog.addEventListener('click', (ev) => {
      if (ev.target === dialog) dialog.close();
    });
    if (dialog.classList.contains('dlg-sheet')) initSheetDrag(dialog);
  });

  megas().forEach((d) => {
    d.addEventListener('toggle', () => {
      if (d.open) closeMegas(d);
    });
  });

  document.addEventListener('keydown', (ev) => {
    const t = ev.target as HTMLElement | null;
    const typing = !!t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
    const search = document.getElementById('search-dialog') as HTMLDialogElement | null;
    if (search && ((ev.key === '/' && !typing) || ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === 'k'))) {
      ev.preventDefault();
      openDialog(search);
    }
    if (ev.key === 'Escape') closeMegas();
  });

  window.addEventListener('pageshow', (ev) => {
    if (!ev.persisted) return;
    dialogs.forEach((d) => d.open && d.close());
    closeMegas();
  });
}

/* ---------------------------------------------------------------- Carousels */

function initCarousels() {
  $$('[data-carousel]').forEach((root) => {
    const track = $('[data-carousel-track]', root);
    if (!track) return;
    const bar = $('[data-carousel-bar]', root);
    const prev = $<HTMLButtonElement>('[data-carousel-prev]', root);
    const next = $<HTMLButtonElement>('[data-carousel-next]', root);

    const update = () => {
      const max = track.scrollWidth - track.clientWidth;
      const ratio = track.scrollWidth > 0 ? Math.min(1, track.clientWidth / track.scrollWidth) : 1;
      const w = Math.max(ratio, 0.12);
      const pct = max > 0 ? Math.min(1, Math.max(0, track.scrollLeft / max)) : 0;
      if (bar) {
        bar.style.width = `${w * 100}%`;
        bar.style.transform = `translateX(${pct * (1 / w - 1) * 100}%)`;
      }
      if (prev) prev.disabled = track.scrollLeft < 4;
      if (next) next.disabled = track.scrollLeft > max - 4;
      root.dataset.overflow = max > 4 ? 'true' : 'false';
    };
    let raf = 0;
    track.addEventListener(
      'scroll',
      () => {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(update);
      },
      { passive: true }
    );
    window.addEventListener('resize', update, { passive: true });
    const page = (dir: number) => track.scrollBy({ left: dir * track.clientWidth * 0.85, behavior: reduceMotion ? 'auto' : 'smooth' });
    prev?.addEventListener('click', () => page(-1));
    next?.addEventListener('click', () => page(1));
    track.addEventListener('keydown', (ev) => {
      if (ev.key === 'ArrowRight') page(1);
      if (ev.key === 'ArrowLeft') page(-1);
    });

    // Mouse drag-to-scroll on desktop; touch devices keep native momentum scrolling.
    let downX = 0;
    let startLeft = 0;
    let moved = false;
    let pointerId = -1;
    track.addEventListener('pointerdown', (ev) => {
      if (ev.pointerType !== 'mouse' || ev.button !== 0) return;
      pointerId = ev.pointerId;
      downX = ev.clientX;
      startLeft = track.scrollLeft;
      moved = false;
    });
    track.addEventListener('pointermove', (ev) => {
      if (ev.pointerId !== pointerId) return;
      const dx = ev.clientX - downX;
      if (!moved && Math.abs(dx) > 6) {
        moved = true;
        track.classList.add('is-dragging');
        track.setPointerCapture(pointerId);
      }
      if (moved) track.scrollLeft = startLeft - dx;
    });
    const end = () => {
      if (pointerId === -1) return;
      pointerId = -1;
      if (moved) {
        const items = Array.from(track.children) as HTMLElement[];
        const left = track.scrollLeft;
        const nearest = items.reduce(
          (best, item) => {
            const d = Math.abs(item.offsetLeft - track.offsetLeft - left - parseFloat(getComputedStyle(track).paddingLeft || '0'));
            return d < best.d ? { d, item } : best;
          },
          { d: Infinity, item: items[0] }
        );
        track.classList.remove('is-dragging');
        if (nearest.item) {
          const padLeft = parseFloat(getComputedStyle(track).paddingLeft || '0');
          track.scrollTo({ left: nearest.item.offsetLeft - track.offsetLeft - padLeft, behavior: 'smooth' });
        }
      }
    };
    track.addEventListener('pointerup', end);
    track.addEventListener('pointercancel', end);
    track.addEventListener(
      'click',
      (ev) => {
        if (moved) {
          ev.preventDefault();
          ev.stopPropagation();
          moved = false;
        }
      },
      true
    );

    update();
  });
}

/* ---------------------------------------------------------------- Countdowns + rotator */

function dealLabel(ms: number): string {
  if (ms <= 0) return 'Vencida';
  const total = Math.floor(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

function initCountdowns() {
  const deals = $$('[data-countdown]').map((el) => ({ el, at: Date.parse(el.dataset.countdown || '') })).filter((d) => Number.isFinite(d.at));
  const xmas = $$('[data-xmas]').map((el) => ({ el, at: Date.parse(el.dataset.xmas || '') })).filter((d) => Number.isFinite(d.at));
  const blocks = $$('[data-xmas-blocks]').map((el) => ({
    at: Date.parse(el.dataset.xmasBlocks || ''),
    units: {
      d: $('[data-unit="d"]', el),
      h: $('[data-unit="h"]', el),
      m: $('[data-unit="m"]', el),
      s: $('[data-unit="s"]', el),
    },
  }));
  if (!deals.length && !xmas.length && !blocks.length) return;

  const tick = () => {
    if (document.hidden) return;
    const now = Date.now();
    for (const d of deals) d.el.textContent = dealLabel(d.at - now);
    for (const x of xmas) {
      const days = Math.max(0, Math.ceil((x.at - now) / 86_400_000));
      x.el.textContent = `${days} ${days === 1 ? 'día' : 'días'}`;
    }
    for (const b of blocks) {
      if (!Number.isFinite(b.at)) continue;
      const diff = Math.max(0, b.at - now);
      const total = Math.floor(diff / 1000);
      const values = {
        d: String(Math.floor(total / 86400)),
        h: pad(Math.floor((total % 86400) / 3600)),
        m: pad(Math.floor((total % 3600) / 60)),
        s: pad(total % 60),
      };
      (Object.keys(values) as (keyof typeof values)[]).forEach((k) => {
        const el = b.units[k];
        if (el && el.textContent !== values[k]) el.textContent = values[k];
      });
    }
  };
  tick();
  window.setInterval(tick, 1000);
}

function initRotators() {
  $$('[data-rotate]').forEach((el) => {
    let words: string[] = [];
    try {
      words = JSON.parse(el.dataset.rotate || '[]');
    } catch {}
    if (words.length < 2) return;
    let i = 0;
    window.setInterval(() => {
      if (document.hidden) return;
      i = (i + 1) % words.length;
      if (reduceMotion) {
        el.textContent = words[i];
        return;
      }
      el.classList.remove('is-in');
      el.classList.add('is-out');
      window.setTimeout(() => {
        el.textContent = words[i];
        el.classList.remove('is-out');
        restartClass(el, 'is-in');
      }, 300);
    }, 2600);
  });
}

/* ---------------------------------------------------------------- Favorites (Mi lista) */

function readFavs(): string[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(FAV_KEY) || '[]');
    return Array.isArray(parsed) ? parsed.filter((s): s is string => typeof s === 'string' && s.length > 0).slice(0, MAX_FAVS) : [];
  } catch {
    return [];
  }
}

function writeFavs(list: string[]) {
  const unique = Array.from(new Set(list)).slice(0, MAX_FAVS);
  try {
    localStorage.setItem(FAV_KEY, JSON.stringify(unique));
  } catch {}
  syncFavUi();
}

function syncFavUi(root: Document | Element = document) {
  const favs = new Set(readFavs());
  $$('[data-fav]', root).forEach((btn) => btn.setAttribute('aria-pressed', favs.has(btn.dataset.fav || '') ? 'true' : 'false'));
  $$('[data-fav-count]').forEach((badge) => {
    badge.textContent = String(favs.size);
    badge.dataset.empty = favs.size ? 'false' : 'true';
  });
}

function shareListUrl(slugs: string[]): string {
  return `${window.location.origin}/mi-lista?s=${slugs.map(encodeURIComponent).join(',')}`;
}

function updateListToolbar(root: HTMLElement) {
  const grid = $('[data-fav-grid]', root);
  const toolbar = $('[data-fav-toolbar]', root);
  const empty = $('[data-fav-empty]', root);
  const total = grid ? $$('[data-fav]', grid).length : 0;
  const totalEl = $('[data-fav-total]', root);
  if (totalEl) totalEl.textContent = String(total);
  if (toolbar) toolbar.hidden = total === 0;
  if (empty) empty.hidden = total > 0;
  const wa = $<HTMLAnchorElement>('[data-fav-whatsapp]', root);
  if (wa) {
    const text = `Te comparto mi lista de regalos: ${shareListUrl(readFavs())}`;
    wa.href = `https://wa.me/?text=${encodeURIComponent(text)}`;
  }
}

async function renderMyList(root: HTMLElement) {
  const grid = $('[data-fav-grid]', root);
  if (!grid) return;
  const favs = readFavs();
  if (favs.length === 0) {
    grid.innerHTML = '';
    updateListToolbar(root);
    return;
  }
  try {
    const res = await fetch(`/mi-lista/fragment?s=${encodeURIComponent(favs.join(','))}`, { headers: { Accept: 'text/html' } });
    grid.innerHTML = res.status === 200 ? await res.text() : '';
  } catch {
    grid.innerHTML = '';
    toast('No pudimos cargar tu lista. Revisa tu conexión.');
  }
  syncFavUi(grid);
  observeReveal(grid);
  $$('[data-countup]', grid).forEach((el) => countObserver?.observe(el));
  updateListToolbar(root);
}

function initMyList() {
  const root = $('[data-fav-root]');
  if (!root || root.dataset.shared === '1') return;
  void renderMyList(root);
}

function toggleFav(btn: HTMLElement) {
  const slug = btn.dataset.fav;
  if (!slug) return;
  const favs = readFavs();
  const idx = favs.indexOf(slug);
  if (idx >= 0) {
    favs.splice(idx, 1);
    writeFavs(favs);
    toast('Quitado de Mi lista');
    const root = btn.closest<HTMLElement>('[data-fav-root]');
    if (root && root.dataset.shared !== '1') {
      const card = btn.closest('article');
      if (card) {
        card.classList.add('is-removing');
        window.setTimeout(() => {
          card.remove();
          updateListToolbar(root);
        }, 320);
      }
    }
    return;
  }
  favs.unshift(slug);
  writeFavs(favs);
  restartClass(btn, 'is-popping');
  burst(btn);
  $$('[data-fav-count]').forEach((b) => restartClass(b, 'is-bump'));
  toast('Guardado en Mi lista', { href: '/mi-lista', label: 'Ver lista' });
}

/* ---------------------------------------------------------------- Gift finder live count + instant #code match */

interface CodeMatchInfo {
  shortCode: string;
  title: string;
  priceLabel: string;
  imageUrl: string;
  url: string;
}

function matchesCardShortCode(cardCode: string, normalizedQuery: string): boolean {
  if (!cardCode || !normalizedQuery) return false;
  if (cardCode === normalizedQuery) return true;
  if (normalizedQuery.length < 4 && cardCode === normalizedQuery.padStart(4, '0')) return true;
  if (normalizedQuery.length > 4 && cardCode === normalizedQuery.slice(-4)) return true;
  if (normalizedQuery.length >= 2 && cardCode.endsWith(normalizedQuery)) return true;
  return false;
}

function findDomCodeMatch(normalizedCode: string): CodeMatchInfo | null {
  const cards = $$<HTMLElement>('article[data-short-code]');
  let fallback: HTMLElement | null = null;
  for (const card of cards) {
    const code = (card.dataset.shortCode || '').trim();
    if (code === normalizedCode) {
      return {
        shortCode: code,
        title: card.dataset.productTitle || 'Ver producto',
        priceLabel: card.dataset.productPrice || '',
        imageUrl: card.dataset.productImg || '',
        url: card.dataset.productUrl || `/c/${code}`,
      };
    }
    if (!fallback && matchesCardShortCode(code, normalizedCode)) {
      fallback = card;
    }
  }
  if (!fallback) return null;
  const code = (fallback.dataset.shortCode || '').trim();
  return {
    shortCode: code,
    title: fallback.dataset.productTitle || 'Ver producto',
    priceLabel: fallback.dataset.productPrice || '',
    imageUrl: fallback.dataset.productImg || '',
    url: fallback.dataset.productUrl || `/c/${code}`,
  };
}

function filterGridByShortCode(rawValue: string) {
  const grids = $$<HTMLElement>('[data-product-grid]');
  if (grids.length === 0) return;
  const normalized = normalizeShortCodeQuery(rawValue);

  for (const grid of grids) {
    const cards = $$<HTMLElement>('article[data-short-code]', grid);
    if (!normalized) {
      cards.forEach((card) => {
        card.hidden = false;
        card.classList.remove('ring-2', 'ring-coral-500', 'rounded-[1.65rem]');
      });
      continue;
    }
    const matching = cards.filter((card) => matchesCardShortCode((card.dataset.shortCode || '').trim(), normalized));
    if (matching.length === 0) {
      cards.forEach((card) => {
        card.hidden = false;
        card.classList.remove('ring-2', 'ring-coral-500', 'rounded-[1.65rem]');
      });
      continue;
    }
    const matchedSet = new Set(matching);
    cards.forEach((card) => {
      const isHit = matchedSet.has(card);
      card.hidden = !isHit;
      card.classList.toggle('ring-2', isHit);
      card.classList.toggle('ring-coral-500', isHit);
      card.classList.toggle('rounded-[1.65rem]', isHit);
    });
  }
}

function renderCodeMatchBanner(container: HTMLElement | null, match: CodeMatchInfo | null) {
  if (!container) return;
  container.innerHTML = '';
  if (!match) {
    container.hidden = true;
    return;
  }

  const row = document.createElement('a');
  row.href = match.url;
  row.className = 'group flex items-center gap-3 text-ink';

  if (match.imageUrl) {
    const img = document.createElement('img');
    img.src = match.imageUrl;
    img.alt = '';
    img.width = 48;
    img.height = 48;
    img.className = 'h-12 w-12 shrink-0 rounded-xl border border-ink/15 bg-white object-contain p-1';
    row.appendChild(img);
  }

  const body = document.createElement('span');
  body.className = 'min-w-0 flex-1';

  const meta = document.createElement('span');
  meta.className = 'flex flex-wrap items-center gap-1.5 text-[11px] font-extrabold';

  const pill = document.createElement('span');
  pill.className = 'tnum rounded-full border border-ink bg-sun-400 px-2 py-0.5 font-mono text-[10.5px] text-ink';
  pill.textContent = `#${match.shortCode}`;
  meta.appendChild(pill);

  const kicker = document.createElement('span');
  kicker.className = 'text-coral-600';
  kicker.textContent = 'Código encontrado al instante';
  meta.appendChild(kicker);

  const title = document.createElement('span');
  title.className = 'mt-0.5 block truncate font-display text-sm font-extrabold text-ink group-hover:text-coral-600';
  title.textContent = match.title;

  body.appendChild(meta);
  body.appendChild(title);

  if (match.priceLabel) {
    const price = document.createElement('span');
    price.className = 'tnum block text-xs font-extrabold text-ink-600';
    price.textContent = match.priceLabel;
    body.appendChild(price);
  }

  const cta = document.createElement('span');
  cta.className = 'btn btn-coral btn-sm shrink-0';
  cta.textContent = 'Abrir';

  row.appendChild(body);
  row.appendChild(cta);
  container.appendChild(row);
  container.hidden = false;
}

function initFinder() {
  $$<HTMLFormElement>('form[data-gift-finder]').forEach((form) => {
    const label = $('[data-finder-count]', form);
    const codeBanner = $('[data-finder-code-match]', form);
    const searchInput = $<HTMLInputElement>('input[name="q"]', form);
    let ctrl: AbortController | null = null;
    let timer = 0;

    const applyInstantCode = () => {
      const val = searchInput?.value || '';
      const normalized = normalizeShortCodeQuery(val);
      filterGridByShortCode(val);
      if (!normalized) {
        renderCodeMatchBanner(codeBanner, null);
        return;
      }
      const domHit = findDomCodeMatch(normalized);
      if (domHit) renderCodeMatchBanner(codeBanner, domHit);
    };

    const update = () => {
      if (!label) return;
      const params = new URLSearchParams();
      for (const [k, v] of new FormData(form)) {
        if (typeof v === 'string' && v.trim()) params.set(k, v.trim());
      }
      const normalized = normalizeShortCodeQuery(searchInput?.value || '');
      ctrl?.abort();
      ctrl = new AbortController();
      label.classList.add('is-loading');
      fetch(`/api/count?${params.toString()}`, { signal: ctrl.signal })
        .then((r) => r.json() as Promise<{ count: number; codeMatch?: CodeMatchInfo | null }>)
        .then(({ count, codeMatch }) => {
          label.textContent =
            count === 0
              ? 'Sin resultados, prueba otro filtro'
              : count >= 200
                ? 'Ver más de 200 regalos'
                : `Ver ${numberFmt.format(count)} ${count === 1 ? 'regalo' : 'regalos'}`;
          label.classList.remove('is-loading');
          restartClass(label, 'is-bump-text');
          if (normalized) {
            renderCodeMatchBanner(codeBanner, codeMatch || findDomCodeMatch(normalized));
          } else {
            renderCodeMatchBanner(codeBanner, null);
          }
        })
        .catch((err) => {
          if ((err as DOMException)?.name !== 'AbortError') label.classList.remove('is-loading');
        });
    };

    form.addEventListener('change', () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(update, 120);
    });
    form.addEventListener('input', (ev) => {
      if ((ev.target as HTMLInputElement).type !== 'search') return;
      applyInstantCode();
      window.clearTimeout(timer);
      timer = window.setTimeout(update, 320);
    });
    // Keep result URLs short and shareable: empty fields are not submitted.
    form.addEventListener('submit', () => {
      $$<HTMLInputElement>('input', form).forEach((input) => {
        if (input.type !== 'checkbox' && !input.value.trim()) input.disabled = true;
      });
    });
  });

  // Instant #code lookup inside the global SearchDialog as well
  const searchDialog = document.getElementById('search-dialog');
  if (searchDialog) {
    const dialogInput = $<HTMLInputElement>('[data-search-input]', searchDialog);
    const dialogBanner = $('[data-search-code-match]', searchDialog);
    let dlgCtrl: AbortController | null = null;
    let dlgTimer = 0;

    dialogInput?.addEventListener('input', () => {
      const val = dialogInput.value || '';
      const normalized = normalizeShortCodeQuery(val);
      window.clearTimeout(dlgTimer);
      dlgCtrl?.abort();
      if (!normalized) {
        renderCodeMatchBanner(dialogBanner, null);
        return;
      }
      const domHit = findDomCodeMatch(normalized);
      if (domHit) {
        renderCodeMatchBanner(dialogBanner, domHit);
        return;
      }
      dlgTimer = window.setTimeout(() => {
        dlgCtrl = new AbortController();
        fetch(`/api/count?q=${encodeURIComponent(`#${normalized}`)}`, { signal: dlgCtrl.signal })
          .then((r) => r.json() as Promise<{ codeMatch?: CodeMatchInfo | null }>)
          .then(({ codeMatch }) => {
            renderCodeMatchBanner(dialogBanner, codeMatch || null);
          })
          .catch(() => {});
      }, 220);
    });
  }

  window.addEventListener('pageshow', () => {
    $$<HTMLInputElement>('form[data-gift-finder] input:disabled').forEach((input) => (input.disabled = false));
  });
}

/* ---------------------------------------------------------------- Interactive product photo gallery + video player */

function renderVideoEmbed(stage: Element, type: string, url: string, youtubeId: string, autoplay = true) {
  stage.innerHTML = '';
  if (type === 'mp4' && url) {
    const vid = document.createElement('video');
    vid.src = url;
    vid.controls = true;
    vid.playsInline = true;
    vid.autoplay = autoplay;
    vid.className = 'h-full w-full object-contain bg-black';
    stage.appendChild(vid);
    return;
  }
  if (youtubeId) {
    const iframe = document.createElement('iframe');
    iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(youtubeId)}?autoplay=${autoplay ? '1' : '0'}&rel=0&modestbranding=1`;
    iframe.title = 'Video demo del producto';
    iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
    iframe.allowFullscreen = true;
    iframe.className = 'h-full w-full border-0';
    stage.appendChild(iframe);
  }
}

function openVideoModal(rawJson: string) {
  const dialog = document.getElementById('video-dialog') as HTMLDialogElement | null;
  if (!dialog) return;
  let data: {
    title?: string;
    videoTitle?: string;
    videoUrl?: string;
    videoType?: string;
    youtubeId?: string;
    priceLabel?: string;
    productUrl?: string;
    targetUrl?: string;
    trackPayload?: string;
    shortCode?: string;
    whatsappUrl?: string;
  };
  try {
    data = JSON.parse(rawJson);
  } catch {
    return;
  }

  const titleEl = $('[data-video-modal-title]', dialog);
  const priceEl = $('[data-video-modal-price]', dialog);
  const codeEl = $('[data-video-modal-code]', dialog);
  const waEl = $<HTMLAnchorElement>('[data-video-modal-wa]', dialog);
  const detailEl = $<HTMLAnchorElement>('[data-video-modal-detail]', dialog);
  const ctaEl = $<HTMLAnchorElement>('[data-video-modal-cta]', dialog);
  const stage = $('[data-video-modal-stage]', dialog);

  if (titleEl) titleEl.textContent = data.videoTitle || data.title || 'Video del producto';
  if (priceEl) priceEl.textContent = data.priceLabel || '';
  if (codeEl) {
    if (data.shortCode) {
      codeEl.textContent = `#${data.shortCode}`;
      codeEl.hidden = false;
    } else {
      codeEl.hidden = true;
    }
  }
  if (waEl) {
    if (data.whatsappUrl) {
      waEl.href = data.whatsappUrl;
      waEl.hidden = false;
    } else {
      waEl.hidden = true;
    }
  }
  if (detailEl && data.productUrl) detailEl.href = data.productUrl;
  if (ctaEl && data.targetUrl) {
    ctaEl.href = data.targetUrl;
    if (data.trackPayload) ctaEl.dataset.trackClick = data.trackPayload;
  }
  if (stage) {
    renderVideoEmbed(stage, data.videoType || 'youtube', data.videoUrl || '', data.youtubeId || '', true);
  }
  openDialog(dialog);
}

function initProductGallery() {
  const root = $('[data-product-gallery]');
  if (!root) return;

  const photoWrap = $('[data-gallery-photo-wrap]', root);
  const mainImg = $<HTMLImageElement>('[data-gallery-main]', root);
  const counter = $('[data-gallery-counter]', root);
  const thumbs = $$<HTMLButtonElement>('[data-gallery-thumb]', root);
  const prevBtn = $('[data-gallery-prev]', root);
  const nextBtn = $('[data-gallery-next]', root);
  const videoWrap = $('[data-gallery-video-wrap]', root);
  const videoStage = $('[data-gallery-video-stage]', root);
  const videoTab = $<HTMLButtonElement>('[data-gallery-video-tab]', root);
  const badges = $('[data-gallery-badges]', root);
  const discount = $('[data-gallery-discount]', root);

  let currentIndex = 0;

  const showPhoto = (idx: number) => {
    if (thumbs.length === 0) return;
    currentIndex = (idx + thumbs.length) % thumbs.length;
    const btn = thumbs[currentIndex];
    const src = btn.dataset.gallerySrc;
    if (mainImg && src) mainImg.src = src;
    if (counter) counter.textContent = `${currentIndex + 1} / ${thumbs.length}`;
    if (photoWrap) photoWrap.hidden = false;
    if (videoWrap) videoWrap.hidden = true;
    if (videoStage) videoStage.innerHTML = '';
    if (badges) badges.hidden = false;
    if (discount) discount.hidden = false;

    thumbs.forEach((t, i) => {
      const active = i === currentIndex;
      t.classList.toggle('is-active', active);
      t.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    if (videoTab) {
      videoTab.classList.remove('is-active');
      videoTab.setAttribute('aria-selected', 'false');
    }
  };

  const showVideo = () => {
    if (!videoWrap || !videoStage) return;
    if (photoWrap) photoWrap.hidden = true;
    videoWrap.hidden = false;
    if (badges) badges.hidden = true;
    if (discount) discount.hidden = true;
    thumbs.forEach((t) => {
      t.classList.remove('is-active');
      t.setAttribute('aria-selected', 'false');
    });
    if (videoTab) {
      videoTab.classList.add('is-active');
      videoTab.setAttribute('aria-selected', 'true');
    }
    renderVideoEmbed(
      videoStage,
      videoWrap.dataset.videoType || 'youtube',
      videoWrap.dataset.videoUrl || '',
      videoWrap.dataset.youtubeId || '',
      true
    );
    root.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'nearest' });
  };

  thumbs.forEach((btn, i) => btn.addEventListener('click', () => showPhoto(i)));
  prevBtn?.addEventListener('click', () => showPhoto(currentIndex - 1));
  nextBtn?.addEventListener('click', () => showPhoto(currentIndex + 1));
  videoTab?.addEventListener('click', showVideo);

  document.querySelectorAll('[data-gallery-open-video]').forEach((el) => {
    el.addEventListener('click', showVideo);
  });
}

/* ---------------------------------------------------------------- View transitions for product images */

function clearVtNames() {
  $$('[data-vt-img]').forEach((img) => img.style.removeProperty('view-transition-name'));
}

/* ---------------------------------------------------------------- Delegated UI clicks */

function initClicks() {
  document.addEventListener('click', (ev) => {
    const target = ev.target as Element | null;
    if (!target) return;

    const videoPlayBtn = target.closest<HTMLElement>('[data-video-play]');
    if (videoPlayBtn) {
      ev.preventDefault();
      openVideoModal(videoPlayBtn.dataset.videoPlay || '{}');
      return;
    }

    const openBtn = target.closest<HTMLElement>('[data-open-dialog]');
    if (openBtn) {
      const dialog = document.getElementById(openBtn.dataset.openDialog || '') as HTMLDialogElement | null;
      if (dialog) {
        ev.preventDefault();
        openDialog(dialog);
      }
      return;
    }

    const closeBtn = target.closest<HTMLElement>('[data-close-dialog]');
    if (closeBtn) {
      closeBtn.closest('dialog')?.close();
      return;
    }

    if (!target.closest('details[data-mega]')) closeMegas();
    else if (target.closest('.mega-panel a')) closeMegas();

    const favBtn = target.closest<HTMLElement>('[data-fav]');
    if (favBtn) {
      ev.preventDefault();
      toggleFav(favBtn);
      return;
    }

    const shareBtn = target.closest<HTMLElement>('[data-share]');
    if (shareBtn) {
      void shareLink(shareBtn.dataset.shareUrl || window.location.href, shareBtn.dataset.shareTitle || document.title);
      return;
    }

    const copyBtn = target.closest<HTMLElement>('[data-copy-url]');
    if (copyBtn) {
      void copyText(copyBtn.dataset.copyUrl || window.location.href).then((ok) => {
        toast(ok ? '¡Enlace copiado!' : 'No pudimos copiar el enlace');
        const lbl = $('[data-copy-label]', copyBtn);
        if (ok && lbl) {
          const prev = lbl.textContent;
          lbl.textContent = '¡Copiado!';
          window.setTimeout(() => (lbl.textContent = prev), 1800);
        }
      });
      return;
    }

    const favShare = target.closest('[data-fav-share]');
    if (favShare) {
      void shareLink(shareListUrl(readFavs()), 'Mi lista de regalos');
      return;
    }

    const favClear = target.closest('[data-fav-clear]');
    if (favClear) {
      if (window.confirm('¿Vaciar tu lista de regalos?')) {
        writeFavs([]);
        const root = favClear.closest<HTMLElement>('[data-fav-root]');
        if (root) void renderMyList(root);
        toast('Tu lista quedó vacía');
      }
      return;
    }

    const favImport = target.closest<HTMLButtonElement>('[data-fav-import]');
    if (favImport) {
      const incoming = (favImport.dataset.favImport || '').split(',').filter(Boolean);
      writeFavs([...incoming, ...readFavs()]);
      favImport.disabled = true;
      favImport.textContent = 'Guardada en tu lista';
      burst(favImport, 18);
      toast(`Guardamos ${incoming.length} ${incoming.length === 1 ? 'regalo' : 'regalos'} en tu lista`, { href: '/mi-lista', label: 'Ver' });
      return;
    }

    const vtLink = target.closest<HTMLAnchorElement>('a[data-vt-link]');
    if (vtLink && !(ev instanceof MouseEvent && (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button !== 0))) {
      clearVtNames();
      $$('.vt-product-hero').forEach((el) => el.style.setProperty('view-transition-name', 'none'));
      const img = vtLink.closest('article')?.querySelector<HTMLElement>('[data-vt-img]');
      img?.style.setProperty('view-transition-name', 'product-hero');
      return;
    }

    const mascot = target.closest('svg.mascot');
    if (mascot && !mascot.closest('a')) {
      restartClass(mascot, 'is-jump');
      burst(mascot, 16);
    }
  });

  window.addEventListener('pageshow', () => {
    clearVtNames();
    $$('.vt-product-hero').forEach((el) => el.style.removeProperty('view-transition-name'));
  });
  window.addEventListener('storage', (ev) => {
    if (ev.key === FAV_KEY) syncFavUi();
  });
}

/* ---------------------------------------------------------------- Boot */

function boot() {
  initTracking();
  initReveal();
  initCountUp();
  initScrollUi();
  initStickyCta();
  initDialogs();
  initCarousels();
  initCountdowns();
  initRotators();
  initFinder();
  initProductGallery();
  initClicks();
  syncFavUi();
  initMyList();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
