(() => {
  const SHORT_AFF_RE = /https?:\/\/(?:meli\.la\/[A-Za-z0-9_-]{4,}|(?:www\.)?mercadolibre\.cl\/sec\/[A-Za-z0-9_-]{4,})/i;
  let lastSniffedEndpoint = null;

  // Receive passive endpoint captures from sniffer.js (MAIN world)
  window.addEventListener('message', (ev) => {
    if (ev.source !== window || !ev.data || !ev.data.__rj_sniffer) return;
    lastSniffedEndpoint = ev.data;
    chrome.runtime.sendMessage({ type: 'SNIFFED_ENDPOINT', payload: ev.data }).catch(() => {});
  });

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const q = (s, root = document) => root.querySelector(s);
  const txt = (s, root = document) => (q(s, root)?.textContent || '').replace(/\s+/g, ' ').trim();
  const num = (s) => parseInt(String(s || '').replace(/[^\d]/g, ''), 10) || 0;

  function queryAllDeep(selector, root = document) {
    const found = [];
    const walk = (node) => {
      if (!node || typeof node.querySelectorAll !== 'function') return;
      node.querySelectorAll(selector).forEach((el) => found.push(el));
      node.querySelectorAll('*').forEach((el) => {
        if (el.shadowRoot) walk(el.shadowRoot);
      });
    };
    walk(root);
    return found;
  }

  function upgradeImg(u) {
    if (!u || typeof u !== 'string' || !u.startsWith('http') || /sprite|logo|placeholder|avatar|icon|badge/i.test(u)) {
      return '';
    }
    return u.replace(/^http:\/\//i, 'https://').replace(/-(I|V|S|E|N)\.(jpg|jpeg|webp)$/i, '-O.$2');
  }

  function extractMlItemId(input) {
    const s = String(input || '');
    const pMatch = s.match(/\/p\/(MLC\d{6,})/i);
    if (pMatch) return pMatch[1].toUpperCase();
    const itemMatch = s.match(/\b(MLC)-?(\d{6,})\b/i);
    if (itemMatch) return `MLC${itemMatch[2]}`.toUpperCase();
    return '';
  }

  function isBlockedPage() {
    const html = document.documentElement?.innerHTML || '';
    const body = document.body?.innerText || '';
    if (
      /suspicious-traffic-frontend|gz-account-verification|captcha\/wall\/web-risk-verification/i.test(html) ||
      /Para continuar,\s*ingresa a tu cuenta|Estamos haciendo una revisi[oó]n de seguridad/i.test(body)
    ) {
      return true;
    }
    return false;
  }

  function normalizeProductUrl(rawUrl) {
    try {
      const u = new URL(rawUrl, location.origin);
      u.hash = '';
      // Strip noisy tracking params while keeping canonical product URL
      if (/\/p\/MLC\d{6,}/i.test(u.pathname) || /\/MLC-?\d{6,}/i.test(u.pathname)) {
        u.search = '';
      }
      return u.toString();
    } catch {
      return String(rawUrl || '').split('#')[0];
    }
  }

  async function collectListingUrls(maxUrls = 60) {
    if (isBlockedPage()) {
      return { ok: false, blocked: true, error: 'Mercado Libre mostró pantalla de verificación/login.' };
    }

    // Smooth scroll a few times so lazy-loaded cards hydrate
    for (let step = 0; step < 4; step++) {
      window.scrollBy(0, 950);
      await sleep(350);
    }
    window.scrollTo(0, 0);

    const seen = new Set();
    const results = [];

    const cards = Array.from(
      document.querySelectorAll(
        '.poly-card, .promotion-item, .ui-search-layout__item, [class*="poly-card"], [class*="social-card"]'
      )
    );

    const pushCandidate = (url, meta = {}) => {
      const clean = normalizeProductUrl(url);
      if (!clean.includes('mercadolibre.cl')) return;
      if (clean.includes('listado.mercadolibre.cl')) return;
      const mlItemId = extractMlItemId(clean);
      if (!mlItemId || seen.has(mlItemId)) return;
      seen.add(mlItemId);
      results.push({
        mlItemId,
        url: clean,
        title: meta.title || '',
        priceClp: meta.priceClp || 0,
        isFull: Boolean(meta.isFull),
        rating: meta.rating || 0,
        discountPct: meta.discountPct || 0,
      });
    };

    for (const card of cards) {
      const link =
        card.querySelector('a[href*="/p/MLC"]') ||
        card.querySelector('a[href*="articulo.mercadolibre.cl/MLC"]') ||
        card.querySelector('a[href*="mercadolibre.cl"]');
      if (!link?.href) continue;

      const title =
        txt('.poly-component__title, .promotion-item__title, .ui-search-item__title, h2, h3', card) ||
        link.title ||
        link.textContent.trim();
      const allFracs = Array.from(card.querySelectorAll('.andes-money-amount__fraction')).filter((el) => !el.closest('s'));
      const priceClp = allFracs[0] ? num(allFracs[0].textContent) : 0;
      const discountPct = num(txt('.andes-money-amount__discount', card));
      const rating = parseFloat(txt('.poly-reviews__rating', card)) || 0;
      const isFull = /full/i.test(card.innerText || '') || Boolean(card.querySelector('[class*="full"]'));

      pushCandidate(link.href, { title, priceClp, discountPct, rating, isFull });
      if (results.length >= maxUrls) break;
    }

    // Fallback: scan direct product anchors if card structure changed
    if (results.length < maxUrls) {
      document.querySelectorAll('a[href*="/p/MLC"], a[href*="articulo.mercadolibre.cl/MLC"]').forEach((a) => {
        if (results.length >= maxUrls) return;
        pushCandidate(a.href, { title: a.textContent.trim() });
      });
    }

    return { ok: true, blocked: false, items: results };
  }

  function findAffiliateBarInfo() {
    // Locate the top black Affiliate Bar ("Afiliados | Métricas | ... COMISIÓN 7% [Compartir]")
    const buttons = queryAllDeep('button, [role="button"]').filter((el) => {
      const text = (el.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
      if (text !== 'compartir' && text !== 'generar link') return false;
      const rect = el.getBoundingClientRect();
      return rect.width > 20 && rect.height > 15;
    });

    let bestBtn = null;
    let barContainer = null;
    let bestScore = -1;

    for (const btn of buttons) {
      // Never pick the normal PDP "Vender uno igual | Compartir" link
      const nearText = (btn.parentElement?.innerText || '').toLowerCase();
      if (nearText.includes('vender uno igual')) continue;

      let score = 0;
      const rect = btn.getBoundingClientRect();
      if (rect.top >= 0 && rect.top <= 115) score += 50;
      if (rect.right > window.innerWidth * 0.5) score += 15;
      if (btn.tagName === 'BUTTON') score += 20;

      let ancestor = btn.parentElement;
      let matchedBar = null;
      for (let depth = 0; depth < 7 && ancestor; depth++) {
        const aText = (ancestor.innerText || '').trim();
        if (/afiliados/i.test(aText) && /comisi[oó]n|m[eé]tricas|descubrir ofertas/i.test(aText)) {
          score += 100;
          matchedBar = ancestor;
          break;
        }
        if (/comisi[oó]n\s*\d+\s*%/i.test(aText) && aText.length < 400) {
          score += 60;
          matchedBar = ancestor;
          break;
        }
        ancestor = ancestor.parentElement;
      }

      if (score > bestScore) {
        bestScore = score;
        bestBtn = btn;
        barContainer = matchedBar || btn.parentElement;
      }
    }

    const barText = (barContainer?.innerText || document.body.innerText.slice(0, 600) || '').replace(/\s+/g, ' ');
    const commMatch = barText.match(/COMISI[ÓO]N\s*(\d{1,2})\s*%/i);
    const commissionPct = commMatch ? parseInt(commMatch[1], 10) : null;
    const noCommission = /sin\s+comisi[oó]n|no\s+aplica\s+comisi[oó]n|no\s+elegible/i.test(barText);

    return {
      shareButton: bestScore >= 40 ? bestBtn : null,
      commissionPct,
      noCommission,
      barDetected: Boolean(bestBtn || commMatch),
    };
  }

  function extractShortUrlFromModal() {
    // 1. Prefer inputs/textareas inside visible modal ("Link del producto")
    const inputs = queryAllDeep('input, textarea');
    for (const el of inputs) {
      const val = String(el.value || '').trim();
      const m = val.match(SHORT_AFF_RE);
      if (m) return m[0];
    }

    // 2. Check modal/dialog text
    const dialogs = queryAllDeep('[role="dialog"], .andes-modal, [class*="modal"]');
    for (const dlg of dialogs) {
      const m = (dlg.innerText || '').match(SHORT_AFF_RE);
      if (m) return m[0];
    }

    return '';
  }

  function closeShareModal() {
    const dialogs = queryAllDeep('[role="dialog"], .andes-modal, [class*="modal"]');
    for (const dlg of dialogs) {
      const closeBtn =
        dlg.querySelector('button[aria-label*="Cerrar" i], button[aria-label*="Close" i], .andes-modal__close-button') ||
        Array.from(dlg.querySelectorAll('button')).find((b) => (b.textContent || '').trim() === '×');
      if (closeBtn) {
        closeBtn.click();
        return;
      }
    }
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  }

  function scrapeProductMetadata(commissionPct) {
    const title = txt('h1.ui-pdp-title') || q('meta[property="og:title"]')?.content || document.title;
    const prevEl = q('s.andes-money-amount--previous .andes-money-amount__fraction');
    const originalPriceClp = prevEl ? num(prevEl.textContent) : undefined;
    const currEl =
      q('.ui-pdp-price__second-line .andes-money-amount__fraction') ||
      Array.from(document.querySelectorAll('.andes-money-amount__fraction')).find((el) => !el.closest('s'));
    const priceClp = currEl ? num(currEl.textContent) : 0;
    const explicitDisc = num(txt('.andes-money-amount__discount'));
    const discountPct =
      explicitDisc ||
      (originalPriceClp && originalPriceClp > priceClp ? Math.round(((originalPriceClp - priceClp) / originalPriceClp) * 100) : 0);

    const seenImgs = new Set();
    const galleryImages = [];
    const pushImg = (u) => {
      const up = upgradeImg(u);
      if (!up) return;
      const key = (up.match(/(D_(?:NQ_NP_(?:2X_)?)?\d+-[A-Z]{3}\d+_\d+)/i) || [])[1] || up;
      if (!seenImgs.has(key) && galleryImages.length < 8) {
        seenImgs.add(key);
        galleryImages.push(up);
      }
    };

    document
      .querySelectorAll('.ui-pdp-gallery__figure img, .ui-pdp-thumbnail img, img[data-zoom], .ui-pdp-image')
      .forEach((el) => {
        pushImg(el.getAttribute('data-zoom') || el.getAttribute('data-src') || el.getAttribute('src'));
      });
    pushImg(q('meta[property="og:image"]')?.content || '');

    let videoUrl = '';
    let videoThumbUrl = '';
    let videoType = '';
    const vidEl = q('video source[src*=".mp4"], video[src*=".mp4"]');
    if (vidEl) {
      videoUrl = vidEl.getAttribute('src') || '';
      videoType = 'mp4';
    } else {
      const ytIframe = q('iframe[src*="youtube.com/embed"], iframe[src*="youtu.be"]');
      if (ytIframe) {
        const m = (ytIframe.getAttribute('src') || '').match(/([A-Za-z0-9_-]{11})/);
        if (m) {
          videoUrl = 'https://www.youtube.com/watch?v=' + m[1];
          videoThumbUrl = 'https://i.ytimg.com/vi/' + m[1] + '/hqdefault.jpg';
          videoType = 'youtube';
        }
      }
    }

    const bodyTxt = document.body.innerText || '';
    const soldM = bodyTxt.match(/(\+\d[\d.,]*(?:\s*mil)?\s+vendidos?)/i);
    const mlItemId = extractMlItemId(location.href) || extractMlItemId(document.documentElement.innerHTML);
    const repGreen = Boolean(q('.ui-thermometer__level--5, .ui-thermometer__level--4'));
    const repYellow = Boolean(q('.ui-thermometer__level--3'));
    const repBad = Boolean(q('.ui-thermometer__level--2, .ui-thermometer__level--1'));
    const sellerReputation = repBad ? 'red' : repGreen ? 'green' : repYellow ? 'yellow' : 'green';
    const breadcrumbs = Array.from(document.querySelectorAll('.andes-breadcrumb__item a'))
      .map((a) => a.textContent.trim())
      .filter(Boolean);
    const mlCategory = breadcrumbs[0] || undefined;

    return {
      mlItemId,
      title: String(title || '').replace(/\s*\|\s*MercadoLibre.*$/i, '').trim().slice(0, 180),
      publicMlUrl: normalizeProductUrl(location.href),
      imageUrl: galleryImages[0] || undefined,
      galleryImages: galleryImages.length > 0 ? galleryImages : undefined,
      videoUrl: videoUrl || undefined,
      videoThumbUrl: videoThumbUrl || undefined,
      videoType: videoType || undefined,
      soldLabel: soldM ? soldM[1] : undefined,
      priceClp,
      originalPriceClp: originalPriceClp && originalPriceClp > priceClp ? originalPriceClp : undefined,
      discountPct,
      isFull: /env[ií]o\s*full|enviado por full/i.test(bodyTxt) || Boolean(q('[class*="full"]')),
      sellerReputation,
      rating: parseFloat(txt('.ui-pdp-review__rating')) || undefined,
      reviewsCount: num(txt('.ui-pdp-review__amount')) || undefined,
      mlCategory,
      commissionTier: typeof commissionPct === 'number' ? commissionPct : undefined,
      isDeal: discountPct >= 15,
    };
  }

  async function scrapeProductAndClickShare() {
    if (isBlockedPage()) {
      return { ok: false, blocked: true, error: 'Mercado Libre mostró pantalla de verificación/login.' };
    }

    // Wait up to 5s for the black Affiliate Bar ("Compartir") to finish rendering
    let barInfo = findAffiliateBarInfo();
    for (let attempt = 0; attempt < 20 && !barInfo.shareButton; attempt++) {
      await sleep(250);
      barInfo = findAffiliateBarInfo();
    }

    if (barInfo.noCommission || barInfo.commissionPct === 0) {
      return { ok: false, skipped: true, reason: 'Producto sin comisión (0%) en la Barra de Afiliados.' };
    }

    const item = scrapeProductMetadata(barInfo.commissionPct);
    if (!item.mlItemId || !item.title || item.priceClp <= 0) {
      return { ok: false, skipped: true, reason: 'No se pudo leer ficha/precio CLP en esta página.' };
    }

    // Check if an affiliate link is already visible in modal
    let affiliateUrl = extractShortUrlFromModal();

    if (!affiliateUrl) {
      if (!barInfo.shareButton) {
        return {
          ok: false,
          skipped: true,
          reason: 'No apareció el botón Compartir en la Barra de Afiliados (revisa sesión o elegibilidad del vendedor).',
        };
      }

      barInfo.shareButton.click();

      // Wait up to 7s for modal "Generar link / ID de producto" to populate https://meli.la/...
      for (let w = 0; w < 38; w++) {
        await sleep(180);
        affiliateUrl = extractShortUrlFromModal();
        if (affiliateUrl) break;
      }

      closeShareModal();
    }

    if (!affiliateUrl) {
      return { ok: false, error: 'Se pulsó Compartir pero no apareció el link meli.la / /sec/ en el modal.' };
    }

    item.affiliateUrl = affiliateUrl;
    return {
      ok: true,
      item,
      commissionPct: barInfo.commissionPct,
      sniffedEndpoint: lastSniffedEndpoint,
    };
  }

  async function pickBestListadoProduct() {
    const res = await collectListingUrls(25);
    if (!res.ok) return res;
    if (!res.items || res.items.length === 0) {
      return { ok: false, error: 'No se encontraron fichas individuales /p/MLC en este listado.' };
    }
    const ranked = [...res.items].sort((a, b) => {
      const scoreA = (a.isFull ? 35 : 0) + (a.rating || 4) * 5 + (a.discountPct > 0 ? 10 : 0);
      const scoreB = (b.isFull ? 35 : 0) + (b.rating || 4) * 5 + (b.discountPct > 0 ? 10 : 0);
      return scoreB - scoreA;
    });
    return { ok: true, best: ranked[0] };
  }

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (!msg || !msg.type) return;

    if (msg.type === 'PING') {
      sendResponse({ ok: true, url: location.href, isProductPage: Boolean(q('h1.ui-pdp-title')) });
      return;
    }

    if (msg.type === 'COLLECT_LISTING_URLS') {
      collectListingUrls(msg.maxUrls || 60).then(sendResponse);
      return true;
    }

    if (msg.type === 'SCRAPE_PRODUCT_AND_SHARE') {
      scrapeProductAndClickShare().then(sendResponse);
      return true;
    }

    if (msg.type === 'PICK_BEST_LISTADO_PRODUCT') {
      pickBestListadoProduct().then(sendResponse);
      return true;
    }
  });
})();
