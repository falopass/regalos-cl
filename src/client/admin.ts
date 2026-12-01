import './styles.css';

function showToast(message: string, isError = false) {
  const el = document.getElementById('admin-toast');
  if (!el) return;
  el.textContent = message;
  el.classList.remove('hidden', 'bg-zinc-950', 'bg-red-700');
  el.classList.add(isError ? 'bg-red-700' : 'bg-zinc-950');
  setTimeout(() => el.classList.add('hidden'), 3500);
}

async function apiJson(url: string, options: RequestInit = {}): Promise<Record<string, any>> {
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const data = (await res.json().catch(() => ({ ok: false, error: `HTTP ${res.status}` }))) as Record<string, any>;
  if (!res.ok || data.ok === false) {
    throw new Error(String(data.error || `Error HTTP ${res.status}`));
  }
  return data;
}

function initAdmin() {
  // Botones copiar texto genéricos
  document.addEventListener('click', async (ev) => {
    const target = ev.target as HTMLElement | null;
    if (!target) return;

    const copyBtn = target.closest<HTMLElement>('[data-copy-text]');
    if (copyBtn) {
      const txt = copyBtn.dataset.copyText || '';
      await navigator.clipboard.writeText(txt);
      showToast('Copiado al portapapeles');
      return;
    }

    const delProdBtn = target.closest<HTMLElement>('[data-delete-product]');
    if (delProdBtn) {
      const id = delProdBtn.dataset.deleteProduct;
      if (!id || !confirm('¿Eliminar este producto?')) return;
      try {
        await apiJson(`/api/admin/products/${id}`, { method: 'DELETE' });
        showToast('Producto eliminado');
        window.location.reload();
      } catch (e) {
        showToast((e as Error).message, true);
      }
      return;
    }

    const delVidBtn = target.closest<HTMLElement>('[data-delete-video]');
    if (delVidBtn) {
      const id = delVidBtn.dataset.deleteVideo;
      if (!id || !confirm('¿Eliminar esta colección de video?')) return;
      try {
        await apiJson(`/api/admin/videos/${id}`, { method: 'DELETE' });
        showToast('Colección eliminada');
        window.location.reload();
      } catch (e) {
        showToast((e as Error).message, true);
      }
      return;
    }

    const delListBtn = target.closest<HTMLElement>('[data-delete-list]');
    if (delListBtn) {
      const id = delListBtn.dataset.deleteList;
      if (!id || !confirm('¿Quitar esta lista oficial?')) return;
      try {
        await apiJson(`/api/admin/lists/${id}`, { method: 'DELETE' });
        showToast('Lista eliminada');
        window.location.reload();
      } catch (e) {
        showToast((e as Error).message, true);
      }
    }
  });

  // Actualizar Tendencias en vivo desde Mercado Libre Chile
  const btnRefreshTrends = document.getElementById('btn-refresh-trends') as HTMLButtonElement | null;
  btnRefreshTrends?.addEventListener('click', async () => {
    btnRefreshTrends.disabled = true;
    btnRefreshTrends.textContent = 'Actualizando...';
    try {
      const res = await apiJson('/api/admin/trends/refresh', { method: 'POST', body: JSON.stringify({}) });
      showToast(`¡${res.count} tendencias reales de ML Chile actualizadas!`);
      setTimeout(() => window.location.reload(), 800);
    } catch (e) {
      showToast((e as Error).message, true);
      btnRefreshTrends.disabled = false;
      btnRefreshTrends.textContent = 'Actualizar Tendencias ML';
    }
  });

  // Scrapear Top 4 Tendencias (fotos + galería + video + R2)
  const btnScrapeTop = document.getElementById('btn-scrape-top-trends') as HTMLButtonElement | null;
  btnScrapeTop?.addEventListener('click', async () => {
    btnScrapeTop.disabled = true;
    btnScrapeTop.textContent = 'Scrapeando fotos y videos...';
    try {
      const res = await apiJson('/api/admin/trends/scrape', {
        method: 'POST',
        body: JSON.stringify({ count: 4, autoPublish: false }),
      });
      showToast(`Listo: ${res.queued} nuevos en bandeja, ${res.updated} actualizados, ${res.mirroredImages || 0} fotos en R2.`);
      setTimeout(() => window.location.reload(), 900);
    } catch (e) {
      showToast((e as Error).message, true);
      btnScrapeTop.disabled = false;
      btnScrapeTop.textContent = 'Scrapear Top 4 Tendencias (Fotos + Video)';
    }
  });

  // Scrapear tendencia al hacer clic en cualquier chip del radar
  document.addEventListener('click', async (ev) => {
    const btn = (ev.target as HTMLElement | null)?.closest<HTMLButtonElement>('[data-scrape-trend]');
    if (!btn) return;
    const kw = btn.dataset.scrapeTrend || '';
    if (!kw) return;
    btn.disabled = true;
    showToast(`Scrapeando "${kw}" (fotos + galería + video)...`);
    try {
      const res = await apiJson('/api/admin/trends/scrape', {
        method: 'POST',
        body: JSON.stringify({ keywords: [kw], autoPublish: false }),
      });
      showToast(`"${kw}" listo: ${res.queued} nuevo / ${res.updated} actualizado (${res.mirroredImages || 0} fotos R2).`);
      setTimeout(() => window.location.reload(), 900);
    } catch (e) {
      showToast((e as Error).message, true);
      btn.disabled = false;
    }
  });

  // Formulario scrapear palabra clave personalizada
  const formScrapeKw = document.getElementById('form-scrape-keyword') as HTMLFormElement | null;
  formScrapeKw?.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const fd = new FormData(formScrapeKw);
    const rawKw = String(fd.get('keyword') || '').trim();
    const autoPublish = fd.get('autoPublish') === 'on';
    if (!rawKw) return;
    const keywords = rawKw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 4);
    const submitBtn = formScrapeKw.querySelector<HTMLButtonElement>('button[type="submit"]');
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Scrapeando...';
    }
    try {
      const res = await apiJson('/api/admin/trends/scrape', {
        method: 'POST',
        body: JSON.stringify({ keywords, autoPublish }),
      });
      showToast(`Listo: ${res.queued} nuevos, ${res.updated} actualizados, ${res.mirroredImages || 0} fotos en R2.`);
      setTimeout(() => window.location.reload(), 900);
    } catch (e) {
      showToast((e as Error).message, true);
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Scrapear ahora';
      }
    }
  });

  // Ejecutar Cron / Mantenimiento ahora
  const btnCron = document.getElementById('btn-run-cron');
  btnCron?.addEventListener('click', async () => {
    try {
      const res = await apiJson('/api/admin/cron/run', { method: 'POST' });
      showToast(res.notes || `Mantenimiento ok (${res.dealsExpired} expiradas)`);
      setTimeout(() => window.location.reload(), 900);
    } catch (e) {
      showToast((e as Error).message, true);
    }
  });

  // Copiar URLs pendientes para Generador de Links ML
  const btnCopyPending = document.getElementById('btn-copy-pending-urls');
  btnCopyPending?.addEventListener('click', async () => {
    const rows = Array.from(document.querySelectorAll<HTMLElement>('[data-inbox-row]'));
    const urls = rows.map((r) => r.dataset.publicUrl).filter(Boolean).join('\n');
    await navigator.clipboard.writeText(urls);
    showToast(`Copiadas ${rows.length} URLs. Pégalas en el Generador de Links de Mercado Libre.`);
  });

  // Emparejar enlaces pegados línea a línea
  const btnMatchBulk = document.getElementById('btn-match-bulk-urls');
  btnMatchBulk?.addEventListener('click', () => {
    const textarea = document.getElementById('bulk-affiliate-urls') as HTMLTextAreaElement | null;
    if (!textarea) return;
    const lines = textarea.value
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const rows = Array.from(document.querySelectorAll<HTMLElement>('[data-inbox-row]'));
    let matched = 0;
    rows.forEach((row, i) => {
      const input = row.querySelector<HTMLInputElement>('[data-field="affiliateUrl"]');
      if (input && lines[i]) {
        input.value = lines[i];
        matched++;
      }
    });
    showToast(`Se rellenaron ${matched} filas con enlaces de afiliado.`);
  });

  // Publicar filas de bandeja que ya tienen link de afiliado
  const btnPublishInbox = document.getElementById('btn-publish-inbox');
  btnPublishInbox?.addEventListener('click', async () => {
    const rows = Array.from(document.querySelectorAll<HTMLElement>('[data-inbox-row]'));
    const items = rows
      .map((row) => {
        const id = row.dataset.inboxRow || '';
        const affiliateUrl = row.querySelector<HTMLInputElement>('[data-field="affiliateUrl"]')?.value.trim() || '';
        const shortPitch = row.querySelector<HTMLInputElement>('[data-field="shortPitch"]')?.value.trim() || '';
        return { id, affiliateUrl, shortPitch };
      })
      .filter((x) => x.id && x.affiliateUrl);

    if (items.length === 0) {
      showToast('Pega al menos un enlace de afiliado antes de publicar.', true);
      return;
    }

    try {
      const res = await apiJson('/api/admin/inbox/bulk-publish', {
        method: 'POST',
        body: JSON.stringify({ items }),
      });
      if (res.errors && res.errors.length > 0) {
        showToast(`Publicados: ${res.published}. Avisos: ${res.errors[0]}`, true);
      } else {
        showToast(`¡${res.published} productos publicados en vivo!`);
      }
      setTimeout(() => window.location.reload(), 900);
    } catch (e) {
      showToast((e as Error).message, true);
    }
  });

  // Ingesta manual de JSON pegado (fallback Bookmarklet CSP)
  const btnRawIngest = document.getElementById('btn-submit-raw-ingest');
  btnRawIngest?.addEventListener('click', async () => {
    const area = document.getElementById('raw-ingest-json') as HTMLTextAreaElement | null;
    if (!area || !area.value.trim()) {
      showToast('Pega el JSON primero.', true);
      return;
    }
    try {
      const parsed = JSON.parse(area.value);
      const res = await apiJson('/api/admin/ingest', {
        method: 'POST',
        body: JSON.stringify(parsed),
      });
      showToast(`Ingesta lista: ${res.updated} actualizados, ${res.queued} nuevos en bandeja.`);
      setTimeout(() => window.location.reload(), 900);
    } catch (e) {
      showToast((e as Error).message, true);
    }
  });

  // Formulario nuevo producto manual
  const formNewProd = document.getElementById('form-new-product') as HTMLFormElement | null;
  formNewProd?.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const fd = new FormData(formNewProd);
    const payload = {
      title: String(fd.get('title') || ''),
      affiliateUrl: String(fd.get('affiliateUrl') || ''),
      publicMlUrl: String(fd.get('publicMlUrl') || ''),
      priceClp: Number(fd.get('priceClp') || 0),
      originalPriceClp: fd.get('originalPriceClp') ? Number(fd.get('originalPriceClp')) : null,
      imageUrl: String(fd.get('imageUrl') || '') || null,
      galleryImages: String(fd.get('galleryLines') || '')
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter((s) => s.startsWith('http') || s.startsWith('/')),
      videoUrl: String(fd.get('videoUrl') || '') || null,
      shortPitch: String(fd.get('shortPitch') || ''),
      watchOut: String(fd.get('watchOut') || '') || null,
      occasions: fd.getAll('occasions').map(String),
      audiences: fd.getAll('audiences').map(String),
      isFull: fd.get('isFull') === 'on',
      isDeal: fd.get('isDeal') === 'on',
      isFeatured: fd.get('isFeatured') === 'on',
    };
    try {
      await apiJson('/api/admin/products', { method: 'POST', body: JSON.stringify(payload) });
      showToast('Producto publicado correctamente');
      setTimeout(() => window.location.reload(), 700);
    } catch (e) {
      showToast((e as Error).message, true);
    }
  });

  // Formulario nueva colección de video
  const formNewVideo = document.getElementById('form-new-video') as HTMLFormElement | null;
  formNewVideo?.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const fd = new FormData(formNewVideo);
    const payload = {
      code: String(fd.get('code') || ''),
      platform: String(fd.get('platform') || 'tiktok'),
      title: String(fd.get('title') || ''),
      description: String(fd.get('description') || ''),
      videoUrl: String(fd.get('videoUrl') || ''),
      productIds: fd.getAll('productIds').map(String),
    };
    try {
      const res = await apiJson('/api/admin/videos', { method: 'POST', body: JSON.stringify(payload) });
      showToast(`Colección creada: /v/${res.slug}`);
      setTimeout(() => window.location.reload(), 700);
    } catch (e) {
      showToast((e as Error).message, true);
    }
  });

  // Formulario nueva lista oficial ML
  const formNewList = document.getElementById('form-new-list') as HTMLFormElement | null;
  formNewList?.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const fd = new FormData(formNewList);
    const payload = {
      title: String(fd.get('title') || ''),
      description: String(fd.get('description') || ''),
      badge: String(fd.get('badge') || 'En vivo en ML'),
      affiliateListUrl: String(fd.get('affiliateListUrl') || ''),
    };
    try {
      await apiJson('/api/admin/lists', { method: 'POST', body: JSON.stringify(payload) });
      showToast('Lista oficial agregada');
      setTimeout(() => window.location.reload(), 700);
    } catch (e) {
      showToast((e as Error).message, true);
    }
  });

  // Formulario ajustes generales
  const formSettings = document.getElementById('form-settings') as HTMLFormElement | null;
  formSettings?.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const fd = new FormData(formSettings);
    const targets = String(fd.get('scraper_targets_lines') || '')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.startsWith('http'));
    const payload = {
      site_name: String(fd.get('site_name') || ''),
      site_url: String(fd.get('site_url') || ''),
      season_mode: String(fd.get('season_mode') || 'navidad'),
      hero_badge: String(fd.get('hero_badge') || ''),
      hero_title: String(fd.get('hero_title') || ''),
      hero_subtitle: String(fd.get('hero_subtitle') || ''),
      tiktok_url: String(fd.get('tiktok_url') || ''),
      instagram_url: String(fd.get('instagram_url') || ''),
      scraper_targets_json: JSON.stringify(targets),
    };
    try {
      await apiJson('/api/admin/settings', { method: 'POST', body: JSON.stringify(payload) });
      showToast('Ajustes guardados correctamente');
    } catch (e) {
      showToast((e as Error).message, true);
    }
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initAdmin);
} else {
  initAdmin();
}
