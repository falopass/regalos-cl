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
    if (
      !u ||
      typeof u !== 'string' ||
      !u.startsWith('http') ||
      /\.svg(?:\?|$)|sprite|logo|placeholder|avatar|icon|badge|brand|official[_-]?store|store[_-]?logo|frontend-assets|picture-play|vectorial|catalog-technical-specs/i.test(
        u
      )
    ) {
      return '';
    }
    let clean = u.replace(/^http:\/\//i, 'https://');
    if (clean.includes('mlstatic.com')) {
      clean = clean
        .replace(/\/D_Q_NP_(?:2X_)?/i, '/D_NQ_NP_2X_')
        .replace(/-(I|V|S|E|N|R|Q|T|G|L|B|C|W)(-[^/.]+)?\.(jpg|jpeg|webp)$/i, '-F$2.$3');
    }
    return clean;
  }

  const NON_GIFT_SUPERMARKET_RE =
    /\b(papel\s+higi[eé]nico|toalla\s+nova|servilleta|detergente|lavaloza|suavizante|cloro|desinfectante|limpiador\s+piso|pa[ñn]al(?:es)?|pampers|huggies?|toallas? (?:de )?(?:papel|nova|h[uú]medas?)|creatin[ae]|fotoprotector|protector solar|desodorantes?|toallitas\s+h[uú]medas|bolsas?\s+basura|shampoo\s+anticaspa|desodorante\s+pack|arroz\s+\d|aceite\s+vegetal|az[uú]car\s+\d|arena\s+sanitaria\s+\d|alimento\s+(?:perro|gato)\s+\d+\s*kg)\b/i;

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
    const priceBox = q('.ui-pdp-price__second-line')?.closest('.ui-pdp-price');
    const prevEl = priceBox?.querySelector('s.andes-money-amount--previous .andes-money-amount__fraction');
    const originalPriceClp = prevEl ? num(prevEl.textContent) : undefined;
    const currEl = q('.ui-pdp-price__second-line .andes-money-amount__fraction');
    const priceClp = currEl ? num(currEl.textContent) : 0;
    const discountPct =
      (originalPriceClp && originalPriceClp > priceClp ? Math.round(((originalPriceClp - priceClp) / originalPriceClp) * 100) : 0);

    const seenImgs = new Set();
    const galleryImages = [];
    const pushImg = (u) => {
      const up = upgradeImg(u);
      if (!up) return;
      // Normalize dedupe key across D_Q_NP / D_NQ_NP_2X and size suffixes so HD always wins
      const idPart = (up.match(/D_(?:N?Q_NP_(?:2X_)?)?(\d+-[A-Z]{3}\d+_\d+)/i) || [])[1];
      const key = idPart || up;
      if (!seenImgs.has(key) && galleryImages.length < 8) {
        seenImgs.add(key);
        galleryImages.push(up);
      }
    };

    // Priority 1: JSON-LD Product.image (always crisp main product photo, never official store brand logo)
    document.querySelectorAll('script[type="application/ld+json"]').forEach((sc) => {
      try {
        const parsed = JSON.parse(sc.textContent || '');
        const nodes = Array.isArray(parsed) ? parsed : parsed?.['@graph'] || [parsed];
        for (const node of nodes) {
          if (node?.['@type'] !== 'Product') continue;
          if (typeof node.image === 'string') pushImg(node.image);
          else if (Array.isArray(node.image)) {
            node.image.forEach((img) => {
              if (typeof img === 'string') pushImg(img);
            });
          }
        }
      } catch {
        // ignore malformed json-ld
      }
    });

    // Priority 2: Full-size gallery zoom/figure images (strictly inside .ui-pdp-gallery, NEVER store logos)
    document
      .querySelectorAll('.ui-pdp-gallery__figure img[data-zoom], .ui-pdp-gallery__figure img')
      .forEach((el) => {
        if (el.closest('.ui-pdp-seller, .ui-pdp-header, [class*="official-store"]')) return;
        const src = el.getAttribute('data-zoom') || el.getAttribute('data-src') || el.getAttribute('src');
        pushImg(src);
      });

    // Priority 3: OpenGraph image
    pushImg(q('meta[property="og:image"]')?.content || '');

    // Priority 4: Gallery thumbnails (upgraded from -R/-Q/D_Q_NP to full-res D_NQ_NP_2X-...-O)
    document.querySelectorAll('.ui-pdp-thumbnail img').forEach((el) => {
      const src = el.getAttribute('data-zoom') || el.getAttribute('data-src') || el.getAttribute('src');
      pushImg(src);
    });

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

  async function scrapeProductAndClickShare(options = {}) {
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

    if (options.filterSupermarket && NON_GIFT_SUPERMARKET_RE.test(item.title)) {
      return { ok: false, skipped: true, reason: `Filtrado (supermercado/básico): ${item.title.slice(0, 40)}` };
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

  function normTokens(s) {
    return String(s || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 3 && !['para', 'con', 'los', 'las', 'del', 'una', 'color', 'nuevo', 'set', 'kit'].includes(w));
  }

  async function pickBestListadoProduct(targetTitle = '', targetPriceClp = 0) {
    const res = await collectListingUrls(30);
    if (!res.ok) return res;
    if (!res.items || res.items.length === 0) {
      return { ok: false, error: 'No se encontraron fichas individuales /p/MLC en este listado.' };
    }

    const wantedTokens = normTokens(targetTitle);
    const scored = res.items
      .filter((item) => !NON_GIFT_SUPERMARKET_RE.test(item.title || ''))
      .map((item) => {
        let score = (item.isFull ? 25 : 0) + (item.rating || 4) * 4 + (item.discountPct > 0 ? 6 : 0);

        // Require homonymous title overlap when targetTitle is provided
        if (wantedTokens.length > 0 && item.title) {
          const candNorm = item.title
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '');
          let hits = 0;
          for (const tok of wantedTokens) {
            if (candNorm.includes(tok)) hits++;
          }
          if (hits === 0) return { item, score: -999 };
          score += (hits / Math.min(wantedTokens.length, 5)) * 50;
        }

        // Require similar price (±45% sweet spot; reject wild mismatches >2.2x or <0.4x)
        if (targetPriceClp > 0 && item.priceClp > 0) {
          const ratio = item.priceClp / targetPriceClp;
          if (ratio > 2.2 || ratio < 0.4) return { item, score: -999 };
          const diffPct = Math.abs(ratio - 1);
          score += diffPct <= 0.45 ? (1 - diffPct) * 35 : -15;
        }

        return { item, score };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score);

    if (scored.length === 0) {
      return { ok: false, error: 'No se encontró producto homónimo con precio parecido en Mercado Libre.' };
    }
    return { ok: true, best: scored[0].item };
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

    if (msg.type === 'READ_PRICE') {
      if (isBlockedPage() || location.pathname.includes('account-verification')) {
        sendResponse({ blocked: true });
        return;
      }
      const { title, priceClp, originalPriceClp } = scrapeProductMetadata(0);
      const currency = q('meta[itemprop="priceCurrency"]')?.content;
      const amount = q('meta[itemprop="price"]')?.content;
      if (!q('h1.ui-pdp-title') || !priceClp || extractMlItemId(location.pathname) !== msg.mlItemId ||
          (currency && currency !== 'CLP') || (amount && Number(amount) !== priceClp) ||
          q('.ui-pdp-stock-information--out-of-stock, [itemprop="availability"][href$="OutOfStock"]')) {
        sendResponse({ ok: false, reason: 'Ficha, stock o precio no confirmados' });
        return;
      }
      sendResponse({ ok: true, item: { title, priceClp, originalPriceClp, publicMlUrl: normalizeProductUrl(location.href) } });
      return;
    }

    if (msg.type === 'SCRAPE_PRODUCT_AND_SHARE') {
      scrapeProductAndClickShare({ filterSupermarket: Boolean(msg.filterSupermarket) }).then(sendResponse);
      return true;
    }

    if (msg.type === 'PICK_BEST_LISTADO_PRODUCT') {
      pickBestListadoProduct(msg.targetTitle || '', Number(msg.targetPriceClp || 0)).then(sendResponse);
      return true;
    }
  });
})();
