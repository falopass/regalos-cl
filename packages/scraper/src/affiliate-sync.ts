import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';

interface MissingAffiliateProduct {
  id: string;
  mlItemId: string | null;
  slug: string;
  title: string;
  priceClp: number;
  status: string;
  publicMlUrl: string;
  affiliateUrl: string | null;
  affiliateKind: string;
  linkbuilderEligible: boolean;
  isListado: boolean;
}

const AFFILIATE_LINK_RE = /https?:\/\/(?:(?:www\.)?mercadolibre\.cl\/sec\/[A-Za-z0-9_-]{4,}|meli\.la\/[A-Za-z0-9_-]{4,})/gi;

function getArg(flag: string): string | undefined {
  const prefix = `--${flag}=`;
  const hit = process.argv.find((a) => a.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : undefined;
}

function hasFlag(flag: string): boolean {
  return process.argv.includes(`--${flag}`);
}

async function resolveAuthHeaders(target: string, token: string): Promise<Record<string, string>> {
  const baseUrl = target.replace(/\/+$/, '');
  if (token) {
    const check = await fetch(`${baseUrl}/api/admin/affiliates/missing?filter=ready`, {
      headers: { Authorization: `Bearer ${token}` },
    }).catch(() => null);
    if (check?.ok) {
      return { Authorization: `Bearer ${token}` };
    }
  }
  const adminPassword = getArg('admin-password') || process.env.ADMIN_PASSWORD || '';
  if (adminPassword) {
    const loginRes = await fetch(`${baseUrl}/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `password=${encodeURIComponent(adminPassword)}`,
      redirect: 'manual',
    });
    const setCookie = loginRes.headers.get('set-cookie') || '';
    const cookie = setCookie.split(';')[0];
    if (cookie && cookie.includes('rj_admin_session=')) {
      return { Cookie: cookie };
    }
  }
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function fetchMissingProducts(
  target: string,
  authHeaders: Record<string, string>,
  includeListados: boolean
): Promise<{
  stats: Record<string, number>;
  items: MissingAffiliateProduct[];
}> {
  const filter = includeListados ? 'missing' : 'ready';
  const res = await fetch(`${target.replace(/\/+$/, '')}/api/admin/affiliates/missing?filter=${filter}`, {
    headers: authHeaders,
  });
  if (!res.ok) {
    throw new Error(`Error consultando /api/admin/affiliates/missing (${res.status}). Verifica INGEST_TOKEN o ADMIN_PASSWORD.`);
  }
  const body = (await res.json()) as {
    ok: boolean;
    stats: Record<string, number>;
    items: MissingAffiliateProduct[];
  };
  return { stats: body.stats || {}, items: body.items || [] };
}

async function pushAffiliateBatch(
  target: string,
  authHeaders: Record<string, string>,
  items: Array<{ id: string; affiliateUrl: string }>,
  publishIfPending: boolean
): Promise<{ updated: number; published: number; errors: string[] }> {
  const res = await fetch(`${target.replace(/\/+$/, '')}/api/admin/affiliates/bulk-update`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders,
    },
    body: JSON.stringify({ publishIfPending, items }),
  });
  const body = (await res.json()) as {
    ok?: boolean;
    error?: string;
    updated?: number;
    published?: number;
    errors?: string[];
  };
  if (!res.ok || !body.ok) {
    throw new Error(`Error guardando links (${res.status}): ${body.error || JSON.stringify(body)}`);
  }
  return {
    updated: body.updated ?? 0,
    published: body.published ?? 0,
    errors: body.errors ?? [],
  };
}

function extractAffiliateLinksFromText(text: string): string[] {
  const found: string[] = [];
  const matches = text.match(AFFILIATE_LINK_RE) || [];
  for (const m of matches) {
    if (!found.includes(m)) found.push(m);
  }
  return found;
}

async function runExportMode(
  target: string,
  authHeaders: Record<string, string>,
  includeListados: boolean
): Promise<void> {
  const { stats, items } = await fetchMissingProducts(target, authHeaders, includeListados);
  const limit = Number(getArg('limit') || '100');
  const selected = items.slice(0, limit);

  const outTxt = resolve(process.cwd(), getArg('out') || 'urls-pendientes.txt');
  const outMap = resolve(process.cwd(), getArg('map') || 'urls-pendientes.map.json');

  writeFileSync(outTxt, selected.map((p) => p.publicMlUrl).join('\n') + '\n', 'utf-8');
  writeFileSync(
    outMap,
    JSON.stringify(
      selected.map((p) => ({ id: p.id, title: p.title, publicMlUrl: p.publicMlUrl })),
      null,
      2
    ),
    'utf-8'
  );

  console.log(`\n[Affiliate Export] Estado actual en ${target}:`);
  console.log(
    `  Total: ${stats.total} | Oficiales (/sec/ o meli.la): ${stats.verifiedOfficial} | Sin referido: ${stats.missingAffiliate} | URLs listado.: ${stats.listadoUrls}`
  );
  console.log(`\n[Affiliate Export] Exportadas ${selected.length} URLs en:`);
  console.log(`  1) ${outTxt}`);
  console.log(`  2) ${outMap}`);
  if (stats.listadoUrls > 0 && !includeListados) {
    console.log(
      `\nNota: Hay ${stats.listadoUrls} productos con URL listado.mercadolibre.cl que NO generan comisión en Linkbuilder.`
    );
    console.log(`Corre primero: pnpm scrape:resolve --site=${target} --headful`);
  }
  console.log('\nSiguiente paso:');
  console.log('  1. Abre https://www.mercadolibre.cl/afiliados/linkbuilder en tu Chrome con sesión iniciada.');
  console.log(`  2. Copia las líneas de ${outTxt} (de a 20-25 líneas) y genera tus links.`);
  console.log('  3. Guarda los links generados en links-afiliado.txt (1 por línea en el mismo orden).');
  console.log(`  4. Importa con: pnpm affiliate:sync --mode=import --site=${target} --in=links-afiliado.txt`);
}

async function runImportMode(target: string, authHeaders: Record<string, string>): Promise<void> {
  const inFile = resolve(process.cwd(), getArg('in') || 'links-afiliado.txt');
  const mapFile = resolve(process.cwd(), getArg('map') || 'urls-pendientes.map.json');
  const publishIfPending = !hasFlag('keep-pending');

  const rawLinks = readFileSync(inFile, 'utf-8')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const mapRows = JSON.parse(readFileSync(mapFile, 'utf-8')) as Array<{
    id: string;
    title: string;
    publicMlUrl: string;
  }>;

  const count = Math.min(rawLinks.length, mapRows.length);
  if (count === 0) {
    throw new Error('No hay pares válidos entre el archivo de links y el archivo .map.json.');
  }

  console.log(`[Affiliate Import] Emparejando ${count} links referidos desde ${inFile}...`);
  const payload = Array.from({ length: count }, (_, idx) => ({
    id: mapRows[idx].id,
    affiliateUrl: rawLinks[idx],
  }));

  let totalUpdated = 0;
  let totalPublished = 0;
  const allErrors: string[] = [];

  for (let i = 0; i < payload.length; i += 25) {
    const batch = payload.slice(i, i + 25);
    const res = await pushAffiliateBatch(target, authHeaders, batch, publishIfPending);
    totalUpdated += res.updated;
    totalPublished += res.published;
    allErrors.push(...res.errors);
  }

  console.log(
    `\n[Affiliate Import] ¡Listo! Actualizados: ${totalUpdated} · Publicados desde bandeja: ${totalPublished} · Errores: ${allErrors.length}`
  );
  for (const err of allErrors.slice(0, 10)) {
    console.warn(`  - ${err}`);
  }
}

async function runLinkbuilderMode(
  target: string,
  authHeaders: Record<string, string>,
  includeListados: boolean
): Promise<void> {
  const { stats, items } = await fetchMissingProducts(target, authHeaders, includeListados);
  console.log(`\n[Affiliate Sync] Estado actual en ${target}:`);
  console.log(
    `  Total: ${stats.total} | Oficiales (/sec/ o meli.la): ${stats.verifiedOfficial} | Sin referido: ${stats.missingAffiliate} | Listos Linkbuilder (/p/MLC): ${stats.readyForLinkbuilder} | URLs listado.: ${stats.listadoUrls}`
  );

  if (items.length === 0) {
    if (stats.listadoUrls > 0) {
      console.log(
        `\n[Affiliate Sync] No hay fichas individuales (/p/MLC...) pendientes, pero tienes ${stats.listadoUrls} productos con URL listado.mercadolibre.cl.`
      );
      console.log(`Corre primero: pnpm scrape:resolve --site=${target} --headful`);
    } else {
      console.log('\n[Affiliate Sync] ¡Todos tus productos ya tienen link oficial de referido!');
    }
    return;
  }

  let playwright: typeof import('playwright-core');
  try {
    playwright = await import('playwright-core');
  } catch {
    throw new Error('playwright-core no está disponible. Usa --mode=export y --mode=import.');
  }

  const profileDir = resolve(process.cwd(), getArg('profile') || 'ml-profile');
  const batchSize = Math.min(30, Math.max(1, Number(getArg('batch') || '20')));
  const publishIfPending = !hasFlag('keep-pending');
  const rl = readline.createInterface({ input, output });

  const context = await playwright.chromium.launchPersistentContext(profileDir, {
    headless: false,
    channel: process.env.PW_CHANNEL || undefined,
    locale: 'es-CL',
    timezoneId: 'America/Santiago',
    viewport: { width: 1366, height: 900 },
    args: ['--disable-blink-features=AutomationControlled'],
  });

  const page = context.pages()[0] || (await context.newPage());

  try {
    console.log('\n[Affiliate Sync] Abriendo Central de Afiliados ML Chile (Generador de Links)...');
    await page.goto('https://www.mercadolibre.cl/afiliados/linkbuilder', {
      waitUntil: 'domcontentloaded',
      timeout: 45000,
    });

    await rl.question(
      '\n1. Inicia sesión en tu cuenta de Mercado Libre Chile en la ventana abierta (si aún no está logueada).\n2. Verifica que estés viendo el Generador de Links y elige tu etiqueta si deseas.\n3. Presiona ENTER aquí para comenzar a procesar lotes > '
    );

    let totalUpdated = 0;
    let totalPublished = 0;

    for (let start = 0; start < items.length; start += batchSize) {
      const batch = items.slice(start, start + batchSize);
      const batchNum = Math.floor(start / batchSize) + 1;
      const totalBatches = Math.ceil(items.length / batchSize);
      const urlsText = batch.map((p) => p.publicMlUrl).join('\n');

      console.log(`\n--- Lote ${batchNum}/${totalBatches} (${batch.length} productos) ---`);

      // Snapshot already-visible links before this batch
      const beforeLinks = new Set(
        extractAffiliateLinksFromText(
          await page.evaluate(() => {
            const vals = Array.from(document.querySelectorAll('textarea, input'))
              .map((el) => (el as HTMLInputElement).value || '')
              .join('\n');
            return vals + '\n' + (document.body.innerText || '');
          })
        )
      );

      // Try filling the primary Linkbuilder textarea automatically
      const filled = await page
        .evaluate((text) => {
          const textareas = Array.from(document.querySelectorAll('textarea')).filter((el) => {
            const rect = el.getBoundingClientRect();
            return rect.width > 120 && rect.height > 40 && !el.readOnly && !el.disabled;
          });
          const targetArea = textareas[0];
          if (!targetArea) return false;
          targetArea.focus();
          const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')?.set;
          if (setter) setter.call(targetArea, text);
          else targetArea.value = text;
          targetArea.dispatchEvent(new Event('input', { bubbles: true }));
          targetArea.dispatchEvent(new Event('change', { bubbles: true }));
          return true;
        }, urlsText)
        .catch(() => false);

      if (filled) {
        console.log(`Se rellenaron ${batch.length} URLs en el Generador de Links.`);
        console.log('Haz clic en "Generar" en Mercado Libre y espera a que aparezcan tus links cortos (/sec/ o meli.la).');
      } else {
        console.log('No detectamos el cuadro de texto automáticamente. Copia y pega estas URLs en el Generador de ML:\n');
        console.log(urlsText);
      }

      const answer = (
        await rl.question('\nCuando aparezcan los links generados en pantalla, presiona ENTER (o escribe "skip" / "salir"): ')
      )
        .trim()
        .toLowerCase();

      if (answer === 'salir' || answer === 'exit' || answer === 'q') break;
      if (answer === 'skip') continue;

      const afterText = await page.evaluate(() => {
        const vals = Array.from(document.querySelectorAll('textarea, input'))
          .map((el) => (el as HTMLInputElement).value || '')
          .join('\n');
        const hrefs = Array.from(document.querySelectorAll('a[href]'))
          .map((el) => (el as HTMLAnchorElement).href || '')
          .join('\n');
        return vals + '\n' + hrefs + '\n' + (document.body.innerText || '');
      });

      const allAfter = extractAffiliateLinksFromText(afterText);
      const freshLinks = allAfter.filter((u) => !beforeLinks.has(u));
      const candidateLinks = freshLinks.length >= batch.length ? freshLinks : allAfter;

      if (candidateLinks.length === 0) {
        console.warn('No se detectaron links (/sec/ o meli.la) en la página. Lote omitido.');
        continue;
      }

      if (candidateLinks.length !== batch.length) {
        console.warn(
          `Aviso: se detectaron ${candidateLinks.length} links para un lote de ${batch.length} productos. Se mapearán en orden los primeros ${Math.min(candidateLinks.length, batch.length)}.`
        );
      }

      const pairCount = Math.min(candidateLinks.length, batch.length);
      const pairs = Array.from({ length: pairCount }, (_, idx) => ({
        id: batch[idx].id,
        affiliateUrl: candidateLinks[idx],
      }));

      const res = await pushAffiliateBatch(target, authHeaders, pairs, publishIfPending);
      totalUpdated += res.updated;
      totalPublished += res.published;
      console.log(
        `[OK] Lote ${batchNum} guardado en D1 -> ${res.updated} links referidos guardados (${res.published} publicados).`
      );
      if (res.errors.length > 0) {
        for (const err of res.errors) console.warn(`  Aviso: ${err}`);
      }
    }

    console.log(`\n[Affiliate Sync] ¡Finalizado! Total actualizados: ${totalUpdated}, publicados: ${totalPublished}.`);
  } finally {
    rl.close();
    await context.close();
  }
}

async function main() {
  const mode = getArg('mode') || 'linkbuilder';
  const target =
    getArg('site') ||
    getArg('target') ||
    process.env.SCRAPER_TARGET_URL ||
    'https://regalos-cl.ddiegosebastianbb.workers.dev';
  const token = getArg('token') || getArg('secret') || process.env.INGEST_TOKEN || process.env.SCRAPER_INGEST_SECRET || '';
  const includeListados = hasFlag('include-listados');

  const authHeaders = await resolveAuthHeaders(target, token);
  if (Object.keys(authHeaders).length === 0) {
    throw new Error('Falta autenticación: exporta INGEST_TOKEN o ADMIN_PASSWORD (o pasa --token=...).');
  }

  if (mode === 'export') {
    await runExportMode(target, authHeaders, includeListados);
    return;
  }
  if (mode === 'import') {
    await runImportMode(target, authHeaders);
    return;
  }
  await runLinkbuilderMode(target, authHeaders, includeListados);
}

main().catch((err) => {
  console.error('[Affiliate Sync] Error:', err instanceof Error ? err.message : err);
  process.exit(1);
});
