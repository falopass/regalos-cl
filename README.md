# RegaloJusto · Plataforma de Regalos y Ofertas Chile (100% Cloudflare)

Guía curada de ideas de regalos, tendencias reales y ofertas de **Mercado Libre Chile** construida sobre **Cloudflare Workers + D1 + KV + R2 + Cron Triggers + Hono + Tailwind CSS v4**, optimizada para tráfico móvil desde **TikTok e Instagram Reels** y preparada para SEO.

> **¿Buscas el paso a paso completo para scrapear tendencias, galerías de fotos y videos?** Revisa **[SCRAPING.md](./SCRAPING.md)**.

## Arquitectura
- **Frontend SSR y API:** Cloudflare Workers + Hono JSX (`src/index.ts`).
- **Base de datos:** Cloudflare D1 (SQLite serverless) + Drizzle ORM (`migrations/0001_initial.sql`, `migrations/0002_media_and_trends.sql`).
- **Caché y sesiones:** Cloudflare KV (`CACHE`).
- **Imágenes y videos:** Espejado automático de galerías reales a Cloudflare R2 (`IMAGES`, servidas en `/img/r2/...`) + videos unboxing/demo embebidos.
- **Mantenimiento y Tendencias programadas:** Cloudflare Cron Triggers (`scheduled()`) que caducan ofertas vencidas y sincronizan `tendencias.mercadolibre.cl`.
- **Motor de Scraping (`packages/scraper`):**
  1. **Panel web 1-clic** en `/admin/ingesta` (Radar de Tendencias Chile + scraping de fotos y video).
  2. **Bookmarklet 1-clic** desde tu Chrome en Chile directo sobre `mercadolibre.cl`.
  3. **CLI en lote** (`pnpm scrape:trends` y `pnpm scrape:ml`).
  4. **Cron Proxy opcional** vía variable secreta `SCRAPER_PROXY_URL` (`...&url={URL}`).

## Desarrollo local
```bash
pnpm install
pnpm db:migrate:local
pnpm db:seed:local
pnpm dev
```

Abre:
- Sitio público: `http://localhost:8787`
- Link-in-Bio TikTok/IG: `http://localhost:8787/links`
- Panel Admin: `http://localhost:8787/admin` (clave definida en `ADMIN_PASSWORD` dentro de `.dev.vars`)

## Scraping y Links Referidos ML rápido
Consulta **[SCRAPING.md](./SCRAPING.md)** para la guía completa (panel `/admin/afiliados`, `/admin/ingesta`, bookmarklet, CLI y flujo de afiliados).

```bash
# 1. Scrapear fichas reales directo desde Mercado Libre Chile (guarda sesión en ./ml-profile):
pnpm scrape:ml --mode=ofertas --headful --limit=120 --site=https://regalos-cl.ddiegosebastianbb.workers.dev

# 2. O escalar vía 74 semillas + tendencias ML en vivo (2 variantes por búsqueda):
pnpm scrape:trends --site=https://regalos-cl.ddiegosebastianbb.workers.dev --limit=60 --per-query=2

# 3. Resolver URLs listado.mercadolibre.cl a fichas individuales /p/MLC...:
pnpm scrape:resolve --site=https://regalos-cl.ddiegosebastianbb.workers.dev --headful

# 4. Generar tus links referidos oficiales (/sec/ o meli.la) en bloques de 20 y guardarlos en D1:
pnpm affiliate:sync --site=https://regalos-cl.ddiegosebastianbb.workers.dev --batch=20
```

## Despliegue en tu cuenta de Cloudflare
```bash
# 1. Crear recursos Cloudflare (una sola vez)
npx wrangler d1 create regalos-cl-db
npx wrangler kv namespace create CACHE
npx wrangler r2 bucket create regalos-cl-images

# 2. Pegar los IDs generados en wrangler.jsonc y aplicar migraciones remotas
pnpm db:migrate:remote

# 3. Configurar secretos en Cloudflare
npx wrangler secret put ADMIN_PASSWORD
npx wrangler secret put SESSION_SECRET
npx wrangler secret put INGEST_TOKEN
# (Opcional) para scraping cloud 100% automático vía proxy residencial Chile:
npx wrangler secret put SCRAPER_PROXY_URL

# 4. Publicar
pnpm deploy
```

## Tests y validación
```bash
pnpm typecheck
pnpm test
pnpm build
```
