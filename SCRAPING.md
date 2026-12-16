# Guía completa de Scraping · RegaloJusto Chile

Este documento explica todas las formas de descubrir tendencias actuales en Chile, scrapear productos con **galerías de fotos reales (espejadas en Cloudflare R2)** y **videos unboxing/demo**, y conectarlos con tus **enlaces de afiliado de Mercado Libre Chile**.

---

## Revisar precios del catálogo publicado

En `brave://extensions`, recarga la extensión de `packages/extension` tras actualizar el repositorio. Con Mercado Libre Chile abierto y la sesión iniciada, pulsa **Revisar precios de todos los publicados**. El límite de captura no afecta a esta revisión. Para repetirla mientras Brave está abierto, marca **Revisar cada 6 h**.

La extensión recorre primero las fichas más antiguas. Solo actualiza precio, precio anterior, descuento, vigencia y fechas. No vuelve a generar referidos ni borra productos. Si Mercado Libre exige verificación, el lote manual se pausa y el automático se detiene. Revisa los fallos del panel antes de dar por completa la ronda. Si cambia el identificador o el título, confirma la variante manualmente.

La web oculta importes y descuentos después de 24 horas sin una lectura válida. Las tendencias sin ficha directa quedan pendientes. Los productos de consumo cotidiano y los artículos archivados se excluyen de la ingesta automática.

## Cómo funciona por dentro

```text
tendencias.mercadolibre.cl (50 tendencias en vivo)
        +
Búsqueda de producto (precios CLP, descuento, rating, 3-6 fotos)
        +
Video unboxing/demo verificado (YouTube oembed / video MP4)
        │
        ▼
POST /api/admin/ingest  ──►  Descarga y espeja fotos a Cloudflare R2 (/img/r2/products/...)
        │
        ▼
Cloudflare D1 (products + market_trends)
   ├── autoPublish = false  ──►  Bandeja (/admin/ingesta) para pegar link de afiliado
   └── autoPublish = true   ──►  Publicado directo en portada, ofertas y /producto/:slug
```

Cada producto ingestado guarda:
- **Galería real de fotos** (`gallery_json`), espejada automáticamente en tu bucket R2 (`regalos-cl-images`) para carga rápida sin enlaces rotos.
- **Video demo/unboxing** (`video_url`, `video_thumb_url`, `video_title`, `video_duration`, `video_type`) reproducible desde el modal en cada tarjeta y en la ficha `/producto/:slug`.
- **Señales de tendencia** (`trend_badge`, `trend_score`, `sold_label`) y registro diario de tendencias en la tabla `market_trends`.

---

## Credenciales y acceso al panel

Por seguridad, las claves nunca se suben al repositorio (`.dev.vars` está en `.gitignore`).

- **Panel Admin en producción:** `https://regalos-cl.ddiegosebastianbb.workers.dev/admin/login`
- **Panel de Scraping / Ingesta:** `https://regalos-cl.ddiegosebastianbb.workers.dev/admin/ingesta`

### Ver tus claves locales (`.dev.vars`)
```bash
grep -E '^(ADMIN_PASSWORD|INGEST_TOKEN)=' .dev.vars
```

### Cambiar contraseña o token en producción (Cloudflare Workers)
```bash
npx wrangler secret put ADMIN_PASSWORD
npx wrangler secret put INGEST_TOKEN
```
> Actualiza también `.dev.vars` si cambias los secretos en producción, para que los comandos CLI se autentiquen sin pedir flags extra.

---

## Método 1: Desde el panel web (1 clic, el más fácil)

1. Entra a `/admin/ingesta` e inicia sesión con tu `ADMIN_PASSWORD`.
2. En la tarjeta **"Radar de Tendencias Chile + Scraper de Fotos, Galerías y Videos"** tienes cuatro acciones directas:
   - **Actualizar Tendencias ML:** consulta `tendencias.mercadolibre.cl` en vivo y actualiza las 50 búsquedas y más vendidos del día en D1 y en la portada.
   - **Scrapear Top 4 Tendencias (Fotos + Video):** toma las principales tendencias actuales, extrae fotos + video y las sube automáticamente.
   - **Hacer clic en cualquier chip de tendencia** (ej. *Calendario De Adviento +333%*, *Harry Potter +102%*, *Snoopy +87%*): scrapea esa tendencia al instante.
   - **Buscador libre:** escribe cualquier producto o categoría (ej. `peluche capibara`, `bloques magneticos`, `lego minecraft`):
     - Con **"Publicar directo"** desmarcado → cae en la **Bandeja** como borrador para que pegues tu link de afiliado antes de publicarlo.
     - Con **"Publicar directo"** marcado → queda publicado de inmediato en el sitio.

---

## Método 2: Bookmarklet 1-clic directo en `mercadolibre.cl` (tu Chrome en Chile)

Ideal cuando navegas `mercadolibre.cl` o `mercadolibre.cl/ofertas` y quieres capturar una publicación exacta usando tu propia IP residencial chilena (sin bloqueos de datacenter).

1. Abre `/admin/ingesta` en tu navegador.
2. En la caja **"MODO 1 · BOOKMARKLET 1-CLIC ($0)"**, arrastra el botón **"Enviar a RegaloJusto"** a tu barra de marcadores (o usa **"Copiar código"** para crear el marcador manualmente).
3. Entra a cualquier ficha de producto o listado en `mercadolibre.cl`.
4. Haz clic en el marcador **"Enviar a RegaloJusto"**.
   - Extrae título, precio CLP, precio anterior, descuento, envío Full, galería completa (hasta 8 fotos en alta resolución) y video MP4/YouTube si existe.
   - Envía el lote directo a `/api/admin/ingest`.
5. **Fallback si el navegador bloquea el envío (CSP):** el bookmarklet copia el JSON al portapapeles. Pégalo en **"MODO 3 · PEGAR JSON MANUAL"** dentro de `/admin/ingesta` y pulsa **"Procesar JSON en Bandeja"**.

---

## Método 3: Desde la terminal (CLI en lote)

Todos los comandos se corren desde la raíz del repo (`regalos-cl`).

### A. Cargar tus variables de `.dev.vars` (opcional pero recomendado)
```bash
set -a && source .dev.vars && set +a
```

### B. Modo tendencias + virales Chile (`pnpm scrape:trends`)
Captura tendencias reales de `tendencias.mercadolibre.cl`, las combina con productos de alta demanda en Chile (niños, bebés, regalos y virales), extrae galerías + videos verificados y sube todo en lotes de 4 con espejado automático en R2.

```bash
# Publicar 20 productos en tendencia directamente en producción:
pnpm scrape:trends --site=https://regalos-cl.ddiegosebastianbb.workers.dev --limit=20 --publish

# Enviar 20 productos a la Bandeja (sin publicar todavía, para pegar links de afiliado):
pnpm scrape:trends --site=https://regalos-cl.ddiegosebastianbb.workers.dev --limit=20

# Scrapear búsquedas específicas separadas por coma:
pnpm scrape:trends \
  --site=https://regalos-cl.ddiegosebastianbb.workers.dev \
  --query="peluche capibara,bloques magneticos 100 pcs,proyector astronauta,lego minecraft" \
  --publish

# Probar localmente sin subir nada (imprime JSON de muestra):
pnpm scrape:trends --limit=5 --dry-run
```

### C. Modo Playwright directo sobre Mercado Libre (`pnpm scrape:ml`)
Abre Chromium desde tu PC en Chile para leer listados o refrescar fichas de `mercadolibre.cl`.

```bash
# Primera vez con ventana visible (útil si Mercado Libre pide verificación):
pnpm scrape:ml --mode=ofertas --headful --site=https://regalos-cl.ddiegosebastianbb.workers.dev

# Refrescar URLs específicas de productos:
pnpm scrape:ml \
  --mode=refresh \
  --urls="https://www.mercadolibre.cl/p/MLC12345678,https://www.mercadolibre.cl/p/MLC87654321" \
  --site=https://regalos-cl.ddiegosebastianbb.workers.dev
```

### Referencia de flags del CLI

| Flag | Descripción |
| --- | --- |
| `--mode=trends \| ofertas \| refresh` | Selecciona el motor (`pnpm scrape:trends` ya fija `--mode=trends`). |
| `--site=URL` (o `--target=URL`) | URL base del Worker (ej. `https://regalos-cl.ddiegosebastianbb.workers.dev` o `http://localhost:8787`). |
| `--limit=N` | Cantidad de productos a scrapear en modo `trends` (por defecto `28`). |
| `--query="a,b,c"` | Lista de búsquedas puntuales separadas por coma (solo modo `trends`). |
| `--publish` | Publica directo (`autoPublish: true`). Sin este flag, llegan a la Bandeja como borrador. |
| `--dry-run` | Ejecuta el scraping e imprime una muestra JSON sin enviar nada al servidor. |
| `--token=TOKEN` | Token de ingesta (`INGEST_TOKEN`). Si no coincide o se omite, el CLI hace fallback automático con `ADMIN_PASSWORD`. |
| `--admin-password=CLAVE` | Contraseña del panel admin para iniciar sesión por cookie (también lee `ADMIN_PASSWORD` del entorno). |
| `--urls="u1,u2"` | URLs explícitas de `mercadolibre.cl` (modos `ofertas` y `refresh`). |
| `--headful` | Abre Chromium visible en lugar de headless (modos Playwright). |

---

## Método 4: Automático (Cron Triggers en Cloudflare)

El Worker tiene un Cron configurado en `wrangler.jsonc` que ejecuta `runScheduledMaintenance()` periódicamente (y también se puede lanzar a mano desde el botón **"Ejecutar Cron / Mantenimiento ahora"** en `/admin/ingesta`):

1. **Caduca ofertas vencidas:** quita la marca de oferta (`is_deal = 0`) a productos cuya ventana de verificación ya expiró.
2. **Refresca tendencias en vivo:** descarga `tendencias.mercadolibre.cl` y actualiza la tabla `market_trends` + invalida el caché de portada.
3. **Scraping remoto opcional con proxy residencial Chile:** si configuras el secreto `SCRAPER_PROXY_URL` con el placeholder `{URL}` (por ejemplo `https://tu-proxy.example/fetch?key=XXX&url={URL}`), el cron también raspa automáticamente los objetivos configurados en `/admin` y los deja en la bandeja con fotos espejadas en R2.

```bash
npx wrangler secret put SCRAPER_PROXY_URL
```

---

## Flujo de enlaces de afiliado (referidos) de Mercado Libre Chile

Para cumplir con las reglas del programa de afiliados de Mercado Libre Chile y asegurar comisiones reales:
- Usa siempre **enlaces oficiales generados en tu Central de Afiliados** (`mercadolibre.cl/sec/...`, `meli.la/...`, `/social/...`, sin acortadores externos como `bit.ly`).
- **Importante:** el Generador de Links de Mercado Libre paga comisiones por **fichas individuales de producto** (`/p/MLC...` o `articulo.mercadolibre.cl/MLC-...`) o tus **Listas de Afiliado** (`/social/...`). Las URLs de búsqueda genérica (`listado.mercadolibre.cl/...`) NO comisionan en Linkbuilder.
- Mantén visible el aviso de afiliado y el clic voluntario del usuario.

### Paso 1: Escalar la cantidad de productos (74+ semillas + tendencias en vivo + 12 categorías ML)

```bash
# A) Desde tu PC en Chile (RECOMENDADO: trae fichas individuales /p/MLC... directo de Mercado Libre):
# Primera vez con --headful para iniciar sesión en ML (queda guardada en ./ml-profile):
pnpm scrape:ml --mode=ofertas --headful --limit=120 --site=https://regalos-cl.ddiegosebastianbb.workers.dev

# B) Vía motor de tendencias + 74 semillas curadas (con 2 variantes distintas por búsqueda = 120+ productos):
pnpm scrape:trends --site=https://regalos-cl.ddiegosebastianbb.workers.dev --limit=60 --per-query=2

# C) Convertir cualquier producto con URL listado.mercadolibre.cl a su ficha individual /p/MLC...:
pnpm scrape:resolve --site=https://regalos-cl.ddiegosebastianbb.workers.dev --headful
```

También desde `/admin/ingesta` puedes pulsar **"Scrapear +6 nuevos"** o **"Scrapear +12 nuevos (2 variantes)"** — ahora salta automáticamente los productos ya existentes en D1 para seguir creciendo el catálogo en cada clic.

### Paso 2: Convertir todos tus productos a tus links referidos de Mercado Libre

Tienes **4 formas integradas** (la **Extensión Brave** es la más rápida porque usa tu sesión ya abierta):

1. **Extensión Brave 1-Clic (`packages/extension/`) — RECOMENDADO (sesión ya abierta + botón Compartir):**
   - Abre `brave://extensions` → activa **Modo de desarrollador** → **Cargar descomprimida** → elige `packages/extension`.
   - Abre el ícono de la extensión en Brave, pega tu `INGEST_TOKEN` (cópialo desde `/admin/afiliados`) y guarda.
   - Tienes 4 botones listos:
     - **Capturar ESTE producto:** en cualquier ficha abierta en Brave, pulsa **Compartir** en la Barra de Afiliados, lee tu comisión real y `https://meli.la/...`, y lo publica al tiro en RegaloJusto.
     - **Scrapear masivo esta página:** recorre `/ofertas`, `/mas-vendidos/...` o cualquier búsqueda en una pestaña de trabajo, pulsa **Compartir** en cada ficha elegible y publica en lotes con fotos espejadas en R2.
     - **Auto-scrapear 12 categorías:** recorre automáticamente las 12 categorías de regalos de Mercado Libre Chile (saltando duplicados).
     - **Convertir productos sin referido de mi web:** toma todos los productos sin `meli.la`/`/sec/` en D1 (resuelve automáticamente las URLs `listado.` a fichas `/p/MLC...`), pulsa **Compartir** y actualiza D1.
   - Además, el sniffer pasivo (`sniffer.js`) detecta automáticamente el endpoint interno de Mercado Libre cuando se pulsa **Compartir** y lo muestra en el popup.

2. **Centro de Links Referidos en el panel (`/admin/afiliados`) — funciona para productos YA publicados y en bandeja:**
   - Muestra cuántos productos tienen link oficial (`/sec/` o `meli.la`), cuántos siguen con link normal (`$0` comisión) y cuáles son URLs `listado.` por resolver.
   - Pulsa **"1. Copiar primeras 25 URLs para Linkbuilder"** → abre **`mercadolibre.cl/afiliados/linkbuilder`** → genera el lote → pulsa tu **Bookmarklet** dentro de Linkbuilder (copia los 25 links generados en orden automáticamente) → pégalos en `/admin/afiliados` → **"Guardar todos los links rellenados"**.
2. **CLI semi-automático con tu sesión de ML (`pnpm affiliate:sync`):**
   ```bash
   # Abre Linkbuilder con tu sesión local (./ml-profile), rellena lotes de 20 y guarda los /sec/ directo en D1:
   pnpm affiliate:sync --site=https://regalos-cl.ddiegosebastianbb.workers.dev --batch=20

   # Alternativa por archivo de texto (export -> Linkbuilder manual -> import):
   pnpm affiliate:sync --mode=export --site=https://regalos-cl.ddiegosebastianbb.workers.dev
   pnpm affiliate:sync --mode=import --site=https://regalos-cl.ddiegosebastianbb.workers.dev --in=links-afiliado.txt
   ```
3. **Respaldo automático opcional (`matt_word` + `matt_tool`) en `/admin/afiliados`:**
   - Pega 1 link cualquiera generado en tu Central de Afiliados y pulsa **"Detectar"** para extraer tu `matt_word` y `matt_tool`.
   - Si activas el respaldo automático, cualquier producto que aún no tenga su link corto `/sec/` saldrá con tus parámetros `matt_word` + `matt_tool` mientras completas el lote oficial. (Los links `/sec/` y `meli.la/` oficiales siempre tienen prioridad.)
4. **Bookmarklet 1-clic con Barra de Afiliados:**
   - Al usar el Bookmarklet en una ficha individual de `mercadolibre.cl` cuando tienes la Barra de Afiliados abierta, detecta automáticamente tu link `/sec/` o `meli.la` en pantalla y publica el producto de inmediato con tu atribución.

---

## Endpoints de API (uso avanzado / automatizaciones)

Todos requieren una de estas credenciales:
- `Authorization: Bearer <INGEST_TOKEN>`
- Header `x-ingest-secret: <INGEST_TOKEN>`
- Cookie de sesión admin (`rj_admin_session`, obtenida vía `POST /admin/login`)

| Método y ruta | Qué hace | Ejemplo de body JSON |
| --- | --- | --- |
| `POST /api/admin/trends/refresh` | Sincroniza tendencias reales desde `tendencias.mercadolibre.cl` a D1. | `{}` (o `{ "trends": [...] }`) |
| `POST /api/admin/trends/scrape` | Scrapea hasta 10 keywords (con `perQuery: 1..3` y `skipExisting: true`), espeja fotos a R2 e ingesta en D1. | `{ "count": 6, "perQuery": 2, "skipExisting": true }` |
| `POST /api/admin/ingest` | Ingesta directa de productos ya parseados (acepta `affiliateUrl` opcional verificado). | `{ "source": "trends_scraper", "autoPublish": false, "mirrorMedia": true, "items": [...] }` |
| `GET /api/admin/affiliates/missing` | Auditoría y lista de productos sin link referido oficial (`?filter=missing\|ready\|listado\|all`). | — |
| `POST /api/admin/affiliates/bulk-update` | Actualiza en bloque `affiliateUrl` y/o `publicMlUrl` (hasta 100 productos, publicados o pendientes). | `{ "publishIfPending": true, "items": [{ "id": "...", "affiliateUrl": "https://meli.la/..." }] }` |
| `POST /api/admin/affiliates/inspect-link` | Inspecciona un link de ejemplo de ML para detectar `matt_word` y `matt_tool` (requiere sesión admin). | `{ "url": "https://mercadolibre.cl/sec/..." }` |
| `PATCH /api/admin/products/:id/links` | Actualización rápida de `affiliateUrl` / `publicMlUrl` de un producto (requiere sesión admin). | `{ "affiliateUrl": "https://mercadolibre.cl/sec/..." }` |
| `GET /api/admin/scrape-targets` | Devuelve la lista de URLs objetivo y productos publicados más antiguos para refrescar precios. | — |

---

## Mapa de archivos del scraper en el repo

| Archivo | Rol |
| --- | --- |
| `packages/scraper/src/trends.ts` | Pipeline de tendencias en vivo (`tendencias.mercadolibre.cl`), búsqueda de datos/galerías en Chile y videos verificados de YouTube. |
| `packages/scraper/src/parser.ts` | Parsers HTML (`__NORDIC_RENDERING_CTX__`, `__NEXT_DATA__`, `ytInitialData`, fichas y listados ML) y utilidades de reputación/comisión. |
| `packages/scraper/src/cli.ts` | Runner CLI (`pnpm scrape:trends` y `pnpm scrape:ml`). |
| `packages/scraper/src/bookmarklet.ts` | Generador del bookmarklet 1-clic con extracción de galería y video. |
| `src/lib/media-mirror.ts` | Descarga y espejado de imágenes externas a Cloudflare R2 (`/img/r2/products/...`). |
| `src/lib/ingest.ts` | Validación Zod, deduplicación por `mlItemId`, espejado R2 e inserción/actualización en D1. |
| `src/lib/scraper-cron.ts` | Mantenimiento programado (expiración de ofertas, sync de tendencias y scraping proxy opcional). |
| `src/routes/admin-api.ts` | Endpoints `/api/admin/trends/*`, `/api/admin/ingest` y `/api/admin/scrape-targets`. |
| `src/routes/admin-ui.tsx` y `src/client/admin.ts` | Interfaz web del Radar de Tendencias, Bookmarklet y Bandeja en `/admin/ingesta`. |
| `migrations/0002_media_and_trends.sql` | Columnas de galería/video/tendencias en `products` y tabla `market_trends`. |

---

## Solución de problemas frecuentes

- **`401 No autorizado` al correr el CLI:** verifica que `INGEST_TOKEN` o `ADMIN_PASSWORD` estén exportados en la terminal (`set -a && source .dev.vars && set +a`) y coincidan con los secretos configurados en Cloudflare Workers.
- **Mercado Libre devuelve bloqueo/captcha en `pnpm scrape:ml`:** usa el **Bookmarklet** desde tu Chrome en Chile, ejecuta `pnpm scrape:ml --headful` para resolver la verificación manualmente, o usa `pnpm scrape:trends`.
- **Un producto entra sin video:** el scraper reintenta automáticamente la búsqueda en YouTube y valida con `oembed`; si no existe un video público embebible para ese término exacto, el producto igual se guarda con su galería de fotos y puedes pegar un enlace de YouTube/MP4 manualmente desde `/admin/catalogo`.
- **Las fotos no cargan en desarrollo local:** asegúrate de haber corrido las migraciones locales (`pnpm db:migrate:local`) antes de ingestar contra `http://localhost:8787`.
