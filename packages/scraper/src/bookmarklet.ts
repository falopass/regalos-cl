export function buildBookmarkletCode(siteOrigin: string, ingestToken = ''): string {
  const cleanOrigin = siteOrigin.replace(/\/+$/, '');
  const safeToken = ingestToken.replace(/['"\\]/g, '');
  const fn = `(() => {
    try {
      const h = location.hostname;
      if (!h.includes('mercadolibre.cl')) {
        alert('Abre primero un producto o listado de mercadolibre.cl para capturarlo.');
        return;
      }
      const q = (s, root = document) => root.querySelector(s);
      const txt = (s, root = document) => (q(s, root)?.textContent || '').replace(/\\s+/g, ' ').trim();
      const num = (s) => parseInt(String(s || '').replace(/[^\\d]/g, ''), 10) || 0;
      const upgradeImg = (u) => {
        if (!u || !u.startsWith('http') || /sprite|logo|placeholder/i.test(u)) return '';
        return u.replace(/^http:\\/\\//i, 'https://').replace(/-(I|V|S|E|N)\\.(jpg|jpeg|webp)$/i, '-O.$2');
      };

      const items = [];
      const cards = Array.from(document.querySelectorAll('.poly-card, .promotion-item, .ui-search-layout__item'));

      if (cards.length > 0 && !q('h1.ui-pdp-title')) {
        const seenIds = new Set();
        for (const card of cards.slice(0, 40)) {
          const link = q('a[href*="mercadolibre.cl"]', card);
          if (!link) continue;
          const url = link.href.split('#')[0];
          const mlM = (url + ' ' + card.innerHTML).match(/\\b(MLC)-?(\\d{6,})\\b/i);
          if (!mlM) continue;
          const mlItemId = ('MLC' + mlM[2]).toUpperCase();
          if (seenIds.has(mlItemId)) continue;
          const title = txt('.poly-component__title, .promotion-item__title, .ui-search-item__title', card) || link.title || link.textContent.trim();
          const prev = q('s.andes-money-amount--previous .andes-money-amount__fraction', card);
          const originalPriceClp = prev ? num(prev.textContent) : undefined;
          const allFracs = Array.from(card.querySelectorAll('.andes-money-amount__fraction')).filter((el) => !el.closest('s'));
          const priceClp = allFracs[0] ? num(allFracs[0].textContent) : 0;
          if (!title || priceClp <= 0) continue;
          seenIds.add(mlItemId);
          const disc = num(txt('.andes-money-amount__discount', card));
          const discountPct = disc || (originalPriceClp && originalPriceClp > priceClp ? Math.round(((originalPriceClp - priceClp) / originalPriceClp) * 100) : 0);
          const imgEl = q('img', card);
          const imageUrl = upgradeImg(imgEl?.getAttribute('data-src') || imgEl?.getAttribute('src') || '');
          items.push({
            mlItemId,
            title: title.slice(0, 180),
            publicMlUrl: url,
            imageUrl: imageUrl || undefined,
            galleryImages: imageUrl ? [imageUrl] : undefined,
            priceClp,
            originalPriceClp,
            discountPct,
            isFull: /full/i.test(card.innerText || ''),
            sellerReputation: 'green',
            isDeal: discountPct >= 15
          });
        }
      } else {
        const title = txt('h1.ui-pdp-title') || q('meta[property="og:title"]')?.content || document.title;
        const prevEl = q('s.andes-money-amount--previous .andes-money-amount__fraction');
        const originalPriceClp = prevEl ? num(prevEl.textContent) : undefined;
        const currEl = q('.ui-pdp-price__second-line .andes-money-amount__fraction') || q('.andes-money-amount__fraction');
        const priceClp = currEl ? num(currEl.textContent) : 0;
        const explicitDisc = num(txt('.andes-money-amount__discount'));
        const discountPct = explicitDisc || (originalPriceClp && originalPriceClp > priceClp ? Math.round(((originalPriceClp - priceClp) / originalPriceClp) * 100) : 0);

        const seenImgs = new Set();
        const galleryImages = [];
        const pushImg = (u) => {
          const up = upgradeImg(u);
          if (!up) return;
          const key = (up.match(/(D_(?:NQ_NP_(?:2X_)?)?\\d+-[A-Z]{3}\\d+_\\d+)/i) || [])[1] || up;
          if (!seenImgs.has(key) && galleryImages.length < 8) {
            seenImgs.add(key);
            galleryImages.push(up);
          }
        };
        document.querySelectorAll('.ui-pdp-gallery__figure img, .ui-pdp-thumbnail img, img[data-zoom]').forEach((el) => {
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
        const soldM = bodyTxt.match(/(\\+\\d[\\d.,]*(?:\\s*mil)?\\s+vendidos?)/i);
        const mlMatch = (location.href + ' ' + document.documentElement.innerHTML).match(/\\b(MLC)-?(\\d{6,})\\b/i);
        const mlItemId = mlMatch ? ('MLC' + mlMatch[2]).toUpperCase() : '';
        const repGreen = !!q('.ui-thermometer__level--5, .ui-thermometer__level--4');
        const repYellow = !!q('.ui-thermometer__level--3');
        const repBad = !!q('.ui-thermometer__level--2, .ui-thermometer__level--1');
        const sellerReputation = repBad ? 'red' : repGreen ? 'green' : repYellow ? 'yellow' : 'unknown';

        if (mlItemId && priceClp > 0) {
          items.push({
            mlItemId,
            title: title.slice(0, 180),
            publicMlUrl: location.href.split('#')[0],
            imageUrl: galleryImages[0] || undefined,
            galleryImages,
            videoUrl: videoUrl || undefined,
            videoThumbUrl: videoThumbUrl || undefined,
            videoType: videoType || undefined,
            soldLabel: soldM ? soldM[1] : undefined,
            priceClp,
            originalPriceClp,
            discountPct,
            isFull: /env[ií]o\\s*full|enviado por full/i.test(bodyTxt),
            sellerReputation,
            rating: parseFloat(txt('.ui-pdp-review__rating')) || undefined,
            reviewsCount: num(txt('.ui-pdp-review__amount')) || undefined,
            isDeal: discountPct >= 15
          });
        }
      }

      if (items.length === 0) {
        alert('No se detectaron productos en esta página de Mercado Libre.');
        return;
      }

      const token = '${safeToken}' || localStorage.getItem('regalos_cl_ingest_secret') || prompt('Pega tu INGEST_TOKEN de RegaloJusto:');
      if (!token) return;
      const payload = { source: 'bookmarklet', items };

      fetch('${cleanOrigin}/api/admin/ingest', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + token
        },
        body: JSON.stringify(payload)
      })
        .then((r) => r.json())
        .then((res) => {
          if (res.ok) {
            alert('¡Capturados en RegaloJusto! Nuevos en bandeja: ' + res.queued + ', Actualizados: ' + res.updated);
          } else {
            alert('Error al enviar: ' + (res.error || JSON.stringify(res)));
          }
        })
        .catch(async () => {
          await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
          alert('Mercado Libre bloqueó el envío directo (CSP). ¡Copiamos el JSON al portapapeles! Pégalo en /admin/ingesta.');
        });
    } catch (e) {
      alert('Error capturando producto: ' + e.message);
    }
  })();`;

  return `javascript:${fn.replace(/\s*\n\s*/g, '')}`;
}
