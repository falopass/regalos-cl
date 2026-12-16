import './styles.css';

const clpFmt = new Intl.NumberFormat('es-CL');

function formatClpClient(clp: number): string {
  return `$${clpFmt.format(Math.round(clp))}`;
}

async function copyClipboard(value: string): Promise<boolean> {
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

  // Scrapear +6 nuevos (fotos + galería + video + R2, saltando ya existentes)
  const btnScrapeTop = document.getElementById('btn-scrape-top-trends') as HTMLButtonElement | null;
  btnScrapeTop?.addEventListener('click', async () => {
    btnScrapeTop.disabled = true;
    btnScrapeTop.textContent = 'Scrapeando 6 nuevos...';
    try {
      const res = await apiJson('/api/admin/trends/scrape', {
        method: 'POST',
        body: JSON.stringify({ count: 6, perQuery: 1, skipExisting: true, autoPublish: false }),
      });
      showToast(`Listo: ${res.queued} nuevos en bandeja, ${res.updated} actualizados, ${res.mirroredImages || 0} fotos en R2.`);
      setTimeout(() => window.location.reload(), 900);
    } catch (e) {
      showToast((e as Error).message, true);
      btnScrapeTop.disabled = false;
      btnScrapeTop.textContent = 'Scrapear +6 nuevos (Fotos + Video)';
    }
  });

  // Scrapear +12 nuevos (6 búsquedas x 2 variantes distintas)
  const btnScrapeMore = document.getElementById('btn-scrape-more-variants') as HTMLButtonElement | null;
  btnScrapeMore?.addEventListener('click', async () => {
    btnScrapeMore.disabled = true;
    btnScrapeMore.textContent = 'Scrapeando hasta 12 nuevos...';
    try {
      const res = await apiJson('/api/admin/trends/scrape', {
        method: 'POST',
        body: JSON.stringify({ count: 6, perQuery: 2, skipExisting: true, autoPublish: false }),
      });
      showToast(`Listo: ${res.queued} nuevos en bandeja, ${res.updated} actualizados, ${res.mirroredImages || 0} fotos en R2.`);
      setTimeout(() => window.location.reload(), 900);
    } catch (e) {
      showToast((e as Error).message, true);
      btnScrapeMore.disabled = false;
      btnScrapeMore.textContent = 'Scrapear +12 nuevos (2 variantes)';
    }
  });

  // === CENTRO DE LINKS REFERIDOS ML (/admin/afiliados) ===
  const btnInspectAff = document.getElementById('btn-inspect-affiliate-link') as HTMLButtonElement | null;
  btnInspectAff?.addEventListener('click', async () => {
    const input = document.getElementById('inspect-sample-link') as HTMLInputElement | null;
    const url = input?.value.trim() || '';
    if (!url) {
      showToast('Pega primero 1 enlace generado en tu Central de Afiliados.', true);
      return;
    }
    btnInspectAff.disabled = true;
    btnInspectAff.textContent = 'Detectando...';
    try {
      const res = await apiJson('/api/admin/affiliates/inspect-link', {
        method: 'POST',
        body: JSON.stringify({ url }),
      });
      const wordInput = document.getElementById('input-matt-word') as HTMLInputElement | null;
      const toolInput = document.getElementById('input-matt-tool') as HTMLInputElement | null;
      if (res.mattWord && wordInput) wordInput.value = String(res.mattWord);
      if (res.mattTool && toolInput) toolInput.value = String(res.mattTool);
      if (res.mattWord && res.mattTool) {
        showToast(`¡Detectados! matt_word=${res.mattWord} · matt_tool=${res.mattTool}. Pulsa Guardar.`);
      } else {
        showToast(String(res.error || 'Link válido, pero no expuso matt_word/matt_tool en redirect.'), true);
      }
    } catch (e) {
      showToast((e as Error).message, true);
    } finally {
      btnInspectAff.disabled = false;
      btnInspectAff.textContent = 'Detectar';
    }
  });

  const formAffSettings = document.getElementById('form-affiliate-settings') as HTMLFormElement | null;
  formAffSettings?.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const fd = new FormData(formAffSettings);
    const payload = {
      ml_affiliate_matt_word: String(fd.get('ml_affiliate_matt_word') || '').trim(),
      ml_affiliate_matt_tool: String(fd.get('ml_affiliate_matt_tool') || '').trim(),
      ml_affiliate_tag: String(fd.get('ml_affiliate_tag') || '').trim(),
      ml_affiliate_profile_url: String(fd.get('ml_affiliate_profile_url') || '').trim(),
      ml_affiliate_auto_fallback: fd.get('ml_affiliate_auto_fallback') === 'on' ? '1' : '0',
    };
    try {
      await apiJson('/api/admin/settings', { method: 'POST', body: JSON.stringify(payload) });
      showToast('Configuración de afiliado ML guardada.');
    } catch (e) {
      showToast((e as Error).message, true);
    }
  });

  const btnPurgeUnmonetized = document.getElementById('btn-purge-unmonetized') as HTMLButtonElement | null;
  btnPurgeUnmonetized?.addEventListener('click', async () => {
    if (!confirm('¿Eliminar todos los productos que no tienen link oficial de afiliado (meli.la / /sec/ / /social/)?')) return;
    btnPurgeUnmonetized.disabled = true;
    try {
      const res = await apiJson('/api/admin/affiliates/purge-unmonetized', { method: 'POST', body: JSON.stringify({}) });
      showToast(`Eliminados ${res.deleted || 0} productos sin link referido.`);
      setTimeout(() => window.location.reload(), 800);
    } catch (e) {
      showToast((e as Error).message, true);
      btnPurgeUnmonetized.disabled = false;
    }
  });

  const btnCopyAffBatch = document.getElementById('btn-copy-aff-batch');
  btnCopyAffBatch?.addEventListener('click', async () => {
    const rows = Array.from(document.querySelectorAll<HTMLElement>('[data-aff-row]')).slice(0, 25);
    const urls = rows
      .map((r) => r.querySelector<HTMLInputElement>('[data-aff-public]')?.value.trim() || r.dataset.publicUrl || '')
      .filter(Boolean)
      .join('\n');
    if (!urls) {
      showToast('No hay URLs visibles en esta lista.', true);
      return;
    }
    await navigator.clipboard.writeText(urls);
    showToast(`Copiadas ${rows.length} URLs. Pégalas en el Generador de Links ML.`);
  });

  const btnAffFillRows = document.getElementById('btn-aff-fill-rows');
  btnAffFillRows?.addEventListener('click', () => {
    const area = document.getElementById('aff-bulk-paste') as HTMLTextAreaElement | null;
    if (!area) return;
    const lines = area.value
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const rows = Array.from(document.querySelectorAll<HTMLElement>('[data-aff-row]'));
    let filled = 0;
    rows.forEach((row, i) => {
      const inp = row.querySelector<HTMLInputElement>('[data-aff-url]');
      if (inp && lines[i]) {
        inp.value = lines[i];
        filled++;
      }
    });
    showToast(`Se rellenaron ${filled} filas con tus links referidos.`);
  });

  const btnAffSaveBulk = document.getElementById('btn-aff-save-bulk') as HTMLButtonElement | null;
  btnAffSaveBulk?.addEventListener('click', async () => {
    const rows = Array.from(document.querySelectorAll<HTMLElement>('[data-aff-row]'));
    const publishIfPending = Boolean((document.getElementById('aff-publish-pending') as HTMLInputElement | null)?.checked);
    const items = rows
      .map((row) => {
        const id = row.dataset.affRow || '';
        const affiliateUrl = row.querySelector<HTMLInputElement>('[data-aff-url]')?.value.trim() || '';
        const publicMlUrl = row.querySelector<HTMLInputElement>('[data-aff-public]')?.value.trim() || '';
        const originalPub = row.dataset.publicUrl || '';
        const confirmedTitle = row.querySelector<HTMLInputElement>('[data-aff-title]')?.value.trim() || undefined;
        return {
          id,
          confirmedTitle,
          affiliateUrl: affiliateUrl || undefined,
          publicMlUrl: publicMlUrl && (confirmedTitle || publicMlUrl !== originalPub) ? publicMlUrl : undefined,
        };
      })
      .filter((x) => x.id && (x.affiliateUrl || x.publicMlUrl));

    if (items.length === 0) {
      showToast('Rellena al menos un link referido o actualiza una URL pública antes de guardar.', true);
      return;
    }

    btnAffSaveBulk.disabled = true;
    try {
      const res = await apiJson('/api/admin/affiliates/bulk-update', {
        method: 'POST',
        body: JSON.stringify({ publishIfPending, items }),
      });
      if (res.errors && res.errors.length > 0) {
        showToast(`Guardados: ${res.updated}. Aviso: ${res.errors[0]}`, true);
      } else {
        showToast(`¡${res.updated} productos actualizados con tus links referidos! (${res.published} publicados)`);
      }
      setTimeout(() => window.location.reload(), 900);
    } catch (e) {
      showToast((e as Error).message, true);
      btnAffSaveBulk.disabled = false;
    }
  });

  // Guardar 1 fila en /admin/afiliados y botón rápido en /admin/productos
  document.addEventListener('click', async (ev) => {
    const target = ev.target as HTMLElement | null;
    if (!target) return;

    const saveRowBtn = target.closest<HTMLButtonElement>('[data-save-aff-row]');
    if (saveRowBtn) {
      const id = saveRowBtn.dataset.saveAffRow || '';
      const row = saveRowBtn.closest<HTMLElement>('[data-aff-row]');
      if (!id || !row) return;
      const affiliateUrl = row.querySelector<HTMLInputElement>('[data-aff-url]')?.value.trim() || '';
      const publicMlUrl = row.querySelector<HTMLInputElement>('[data-aff-public]')?.value.trim() || '';
      try {
        await apiJson(`/api/admin/products/${id}/links`, {
          method: 'PATCH',
          body: JSON.stringify({ affiliateUrl, publicMlUrl,
            confirmedTitle: row.querySelector<HTMLInputElement>('[data-aff-title]')?.value.trim() || undefined }),
        });
        showToast('Link referido guardado.');
        setTimeout(() => window.location.reload(), 700);
      } catch (e) {
        showToast((e as Error).message, true);
      }
      return;
    }

    const quickAffBtn = target.closest<HTMLButtonElement>('[data-quick-aff-id]');
    if (quickAffBtn) {
      const id = quickAffBtn.dataset.quickAffId || '';
      const current = quickAffBtn.dataset.quickAffCurrent || '';
      const nextUrl = prompt('Pega tu link oficial de referido de Mercado Libre (/sec/... o meli.la/...):', current);
      if (!nextUrl || !nextUrl.trim()) return;
      try {
        await apiJson(`/api/admin/products/${id}/links`, {
          method: 'PATCH',
          body: JSON.stringify({ affiliateUrl: nextUrl.trim() }),
        });
        showToast('Link referido actualizado.');
        setTimeout(() => window.location.reload(), 700);
      } catch (e) {
        showToast((e as Error).message, true);
      }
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

  // Reparar fotos borrosas / logos de tienda en el catálogo ya existente
  const btnFixThumbs = document.getElementById('btn-fix-thumbnails') as HTMLButtonElement | null;
  btnFixThumbs?.addEventListener('click', async () => {
    btnFixThumbs.disabled = true;
    btnFixThumbs.textContent = 'Reparando fotos HD...';
    try {
      const res = await apiJson('/api/admin/media/fix-thumbnails', { method: 'POST', body: JSON.stringify({}) });
      showToast(`¡Listo! ${res.repaired} productos reparados (${res.removedThumbs} miniaturas borrosas eliminadas).`);
      setTimeout(() => window.location.reload(), 900);
    } catch (e) {
      showToast((e as Error).message, true);
      btnFixThumbs.disabled = false;
      btnFixThumbs.textContent = 'Reparar fotos borrosas / logos (HD)';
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

  initViralKitModal();
}

interface ViralBeatDto {
  time: string;
  visual: string;
  voice: string;
  sfx: string;
}

interface ViralKitResponseDto {
  ok: boolean;
  shortCode: string;
  shareUrl: string;
  whatsappUrl?: string;
  recommendedMode: string;
  kit: {
    mode: string;
    modeLabel: string;
    shortCode: string;
    shareUrl: string;
    whatsappUrl: string;
    hook: string;
    scriptSegments: ViralBeatDto[];
    script: string;
    aiVideoPrompts: string[];
    aiVideoPromptTitles: string[];
    caption: string;
    pinnedComment: string;
  };
  product: {
    id: string;
    slug?: string;
    title: string;
    priceClp: number;
    originalPriceClp?: number | null;
    discountPct?: number;
    imageUrl: string | null;
    galleryImages: string[];
  };
}

function formatScriptForCopy(kit: ViralKitResponseDto['kit'], title: string): string {
  const lines = [
    `KIT VIRAL @loquieroyacl · #${kit.shortCode} · ${kit.modeLabel}`,
    `PRODUCTO: ${title}`,
    `LINK DIRECTO: ${kit.shareUrl}`,
    '',
    `HOOK (0-1.5s): ${kit.hook}`,
    '',
    'GUION 15 SEGUNDOS:',
  ];
  for (const beat of kit.scriptSegments || []) {
    lines.push(`[${beat.time}]`);
    lines.push(`[VISUAL] ${beat.visual}`);
    lines.push(`[VOZ] ${beat.voice}`);
    lines.push(`[SFX] ${beat.sfx}`);
    lines.push('');
  }
  return lines.join('\n').trim();
}

function formatPromptsForCopy(prompts: string[], titles?: string[]): string {
  return prompts
    .map((p, idx) => {
      const heading = titles?.[idx] || `SCENE ${idx + 1}`;
      return `${heading}:\n${p}`;
    })
    .join('\n\n');
}

function initViralKitModal() {
  const modal = document.getElementById('viral-kit-modal') as HTMLDialogElement | null;
  if (!modal) return;

  const thumbEl = modal.querySelector<HTMLImageElement>('[data-vk-thumb]');
  const codeEl = modal.querySelector<HTMLElement>('[data-vk-code]');
  const priceEl = modal.querySelector<HTMLElement>('[data-vk-price]');
  const titleEl = modal.querySelector<HTMLElement>('[data-vk-title]');
  const statusEl = modal.querySelector<HTMLElement>('[data-vk-status]');
  const contentEl = modal.querySelector<HTMLElement>('[data-vk-content]');
  const modeLabelEl = modal.querySelector<HTMLElement>('[data-vk-mode-label]');
  const hookEl = modal.querySelector<HTMLElement>('[data-vk-hook]');
  const scriptEl = modal.querySelector<HTMLElement>('[data-vk-script]');
  const photosEl = modal.querySelector<HTMLElement>('[data-vk-photos]');
  const photoCountEl = modal.querySelector<HTMLElement>('[data-vk-photo-count]');
  const promptsEl = modal.querySelector<HTMLElement>('[data-vk-prompts]');
  const captionEl = modal.querySelector<HTMLElement>('[data-vk-caption]');
  const pinnedEl = modal.querySelector<HTMLElement>('[data-vk-pinned]');
  const linkBtn = modal.querySelector<HTMLButtonElement>('[data-vk-copy-link-btn]');
  const waLink = modal.querySelector<HTMLAnchorElement>('[data-vk-wa]');
  const modeBtns = Array.from(modal.querySelectorAll<HTMLButtonElement>('[data-vk-mode]'));

  const cache = new Map<string, ViralKitResponseDto>();
  let currentProductId = '';
  let currentData: ViralKitResponseDto | null = null;
  let requestSeq = 0;

  const setActiveModeButtons = (activeMode: string, recommendedMode: string) => {
    modeBtns.forEach((btn) => {
      const m = btn.dataset.vkMode || '';
      const active = m === activeMode;
      btn.classList.toggle('bg-zinc-950', active);
      btn.classList.toggle('text-white', active);
      btn.classList.toggle('border-zinc-950', active);
      btn.classList.toggle('bg-white', !active);
      btn.classList.toggle('text-zinc-800', !active);
      btn.classList.toggle('border-zinc-300', !active);
      const badge = btn.querySelector<HTMLElement>(`[data-vk-rec-badge="${m}"]`);
      if (badge) badge.classList.toggle('hidden', m !== recommendedMode);
    });
  };

  const renderKit = (data: ViralKitResponseDto) => {
    currentData = data;
    const { kit, product, shortCode, shareUrl, whatsappUrl, recommendedMode } = data;

    if (codeEl) codeEl.textContent = `#${shortCode}`;
    if (titleEl) titleEl.textContent = product.title;
    if (priceEl) {
      priceEl.textContent =
        product.discountPct && product.discountPct > 0
          ? `${formatClpClient(product.priceClp)} (-${product.discountPct}%)`
          : formatClpClient(product.priceClp);
    }
    if (thumbEl) {
      const src = product.imageUrl || product.galleryImages[0] || '';
      if (src) {
        thumbEl.src = src;
        thumbEl.classList.remove('hidden');
      } else {
        thumbEl.classList.add('hidden');
      }
    }
    if (linkBtn) linkBtn.textContent = `Copiar link /c/${shortCode}`;
    if (waLink) {
      waLink.href = whatsappUrl || `https://wa.me/?text=${encodeURIComponent(`Mira este producto: ${shareUrl}`)}`;
    }

    setActiveModeButtons(kit.mode, recommendedMode);

    if (modeLabelEl) modeLabelEl.textContent = kit.modeLabel;
    if (hookEl) hookEl.textContent = kit.hook;

    if (scriptEl) {
      scriptEl.innerHTML = '';
      for (const beat of kit.scriptSegments || []) {
        const card = document.createElement('div');
        card.className = 'rounded-2xl border border-zinc-200 bg-white p-3.5 text-xs';

        const header = document.createElement('div');
        header.className = 'mb-2 inline-flex items-center rounded-md bg-zinc-900 px-2 py-0.5 font-mono text-[11px] font-extrabold text-amber-300';
        header.textContent = beat.time;
        card.appendChild(header);

        const rows: [string, string, string][] = [
          ['VISUAL', beat.visual, 'text-sky-700'],
          ['VOZ', beat.voice, 'text-zinc-950 font-semibold'],
          ['SFX', beat.sfx, 'text-violet-700'],
        ];
        for (const [label, text, cls] of rows) {
          const p = document.createElement('p');
          p.className = 'mt-1.5 leading-relaxed text-zinc-700';
          const tag = document.createElement('span');
          tag.className = `mr-1.5 inline-block font-mono text-[10px] font-extrabold ${cls}`;
          tag.textContent = `[${label}]`;
          p.appendChild(tag);
          p.appendChild(document.createTextNode(text));
          card.appendChild(p);
        }
        scriptEl.appendChild(card);
      }
    }

    if (photosEl) {
      photosEl.innerHTML = '';
      const imgs = product.galleryImages || [];
      if (photoCountEl) photoCountEl.textContent = `${imgs.length} ${imgs.length === 1 ? 'foto' : 'fotos'}`;
      if (imgs.length === 0) {
        const empty = document.createElement('p');
        empty.className = 'text-xs text-zinc-500';
        empty.textContent = 'Este producto aún no tiene fotos guardadas en R2.';
        photosEl.appendChild(empty);
      } else {
        imgs.forEach((rawUrl, idx) => {
          const absUrl = rawUrl.startsWith('http') ? rawUrl : `${window.location.origin}${rawUrl}`;
          const wrap = document.createElement('div');
          wrap.className = 'flex w-28 flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white';

          const a = document.createElement('a');
          a.href = absUrl;
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
          a.title = `Abrir foto ${idx + 1} en tamaño completo`;
          a.className = 'block aspect-square bg-white p-1.5 hover:bg-zinc-50';

          const img = document.createElement('img');
          img.src = rawUrl;
          img.alt = `Foto ${idx + 1}`;
          img.loading = 'lazy';
          img.className = 'h-full w-full object-contain';
          a.appendChild(img);

          const foot = document.createElement('div');
          foot.className = 'flex items-center justify-between gap-1 border-t border-zinc-100 bg-zinc-50 px-2 py-1 text-[10px] font-bold';

          const openLbl = document.createElement('a');
          openLbl.href = absUrl;
          openLbl.target = '_blank';
          openLbl.rel = 'noopener noreferrer';
          openLbl.className = 'text-sky-700 hover:underline';
          openLbl.textContent = `Foto ${idx + 1} ↗`;

          const copyBtn = document.createElement('button');
          copyBtn.type = 'button';
          copyBtn.className = 'text-zinc-600 hover:text-zinc-950';
          copyBtn.textContent = 'URL';
          copyBtn.addEventListener('click', async () => {
            const ok = await copyClipboard(absUrl);
            showToast(ok ? `URL de foto ${idx + 1} copiada` : 'No se pudo copiar', !ok);
          });

          foot.appendChild(openLbl);
          foot.appendChild(copyBtn);
          wrap.appendChild(a);
          wrap.appendChild(foot);
          photosEl.appendChild(wrap);
        });
      }
    }

    if (promptsEl) {
      promptsEl.innerHTML = '';
      (kit.aiVideoPrompts || []).forEach((promptText, idx) => {
        const card = document.createElement('div');
        card.className = 'rounded-2xl border border-violet-200 bg-violet-50/50 p-3.5 text-xs';

        const top = document.createElement('div');
        top.className = 'flex items-center justify-between gap-2';

        const lbl = document.createElement('span');
        lbl.className = 'font-mono text-[11px] font-extrabold uppercase text-violet-800';
        lbl.textContent = kit.aiVideoPromptTitles?.[idx] || `Prompt ${idx + 1} · Image-to-Video (EN)`;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'rounded-lg border border-violet-300 bg-white px-2.5 py-1 text-[11px] font-bold text-violet-900 hover:bg-violet-100';
        btn.textContent = 'Copiar';
        btn.addEventListener('click', async () => {
          const ok = await copyClipboard(promptText);
          showToast(ok ? `Prompt ${idx + 1} copiado` : 'No se pudo copiar', !ok);
        });

        top.appendChild(lbl);
        top.appendChild(btn);

        const body = document.createElement('p');
        body.className = 'mt-1.5 font-mono text-[11.5px] leading-relaxed text-zinc-800';
        body.textContent = promptText;

        card.appendChild(top);
        card.appendChild(body);
        promptsEl.appendChild(card);
      });
    }

    if (captionEl) captionEl.textContent = kit.caption;
    if (pinnedEl) pinnedEl.textContent = kit.pinnedComment;

    statusEl?.classList.add('hidden');
    contentEl?.classList.remove('hidden');
  };

  const loadKit = async (productId: string, mode: string) => {
    currentProductId = productId;
    const key = `${productId}:${mode}`;
    const cached = cache.get(key);
    if (cached) {
      renderKit(cached);
      return;
    }

    const seq = ++requestSeq;
    if (statusEl) {
      statusEl.textContent = 'Generando Kit Viral @loquieroyacl...';
      statusEl.classList.remove('hidden', 'border-red-200', 'bg-red-50', 'text-red-700');
      statusEl.classList.add('border-zinc-200', 'bg-zinc-50', 'text-zinc-500');
    }
    contentEl?.classList.add('hidden');

    try {
      const data = (await apiJson(
        `/api/admin/products/${encodeURIComponent(productId)}/viral-kit?mode=${encodeURIComponent(mode)}`
      )) as ViralKitResponseDto;
      if (seq !== requestSeq) return;
      cache.set(key, data);
      cache.set(`${productId}:${data.kit.mode}`, data);
      renderKit(data);
    } catch (e) {
      if (seq !== requestSeq) return;
      if (statusEl) {
        statusEl.textContent = `Error: ${(e as Error).message}`;
        statusEl.classList.remove('border-zinc-200', 'bg-zinc-50', 'text-zinc-500');
        statusEl.classList.add('border-red-200', 'bg-red-50', 'text-red-700');
      }
    }
  };

  // Delegated click on any "Kit Viral" button across /admin pages
  document.addEventListener('click', (ev) => {
    const btn = (ev.target as HTMLElement | null)?.closest<HTMLElement>('[data-open-viral-kit]');
    if (!btn) return;
    const productId = btn.dataset.openViralKit || '';
    if (!productId) return;
    if (!modal.open) modal.showModal();
    void loadKit(productId, 'auto');
  });

  // Switch viral mode inside modal
  modeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.vkMode || 'auto';
      if (!currentProductId) return;
      void loadKit(currentProductId, mode);
    });
  });

  // 1-click copy buttons inside modal
  modal.addEventListener('click', async (ev) => {
    const target = ev.target as HTMLElement | null;
    if (!target) return;

    if (target === modal || target.closest('[data-vk-close]')) {
      modal.close();
      return;
    }

    const copyAction = target.closest<HTMLElement>('[data-vk-copy]')?.dataset.vkCopy;
    if (!copyAction || !currentData) return;

    let value = '';
    let msg = 'Copiado al portapapeles';
    if (copyAction === 'hook') {
      value = currentData.kit.hook;
      msg = 'Hook copiado';
    } else if (copyAction === 'script') {
      value = formatScriptForCopy(currentData.kit, currentData.product.title);
      msg = 'Guion de 15s copiado';
    } else if (copyAction === 'prompts') {
      value = formatPromptsForCopy(currentData.kit.aiVideoPrompts || [], currentData.kit.aiVideoPromptTitles);
      msg = '3 prompts IA copiados';
    } else if (copyAction === 'caption') {
      value = currentData.kit.caption;
      msg = 'Caption copiado';
    } else if (copyAction === 'pinned') {
      value = currentData.kit.pinnedComment;
      msg = 'Comentario fijado copiado';
    } else if (copyAction === 'link') {
      value = currentData.shareUrl;
      msg = `Link ${currentData.shareUrl} copiado`;
    }

    if (!value) return;
    const ok = await copyClipboard(value);
    showToast(ok ? msg : 'No se pudo copiar al portapapeles', !ok);
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initAdmin);
} else {
  initAdmin();
}
