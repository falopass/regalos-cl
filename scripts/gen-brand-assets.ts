// Renders the brand PNGs (OG image, PWA and Apple touch icons) from the SVG sources with headless Chrome.
// Usage: pnpm assets:brand  (requires Google Chrome; set CHROME_PATH to override the default location)
import { mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { appIconSvg, mascotSvg } from '../src/components/brand-svg';

const root = resolve(import.meta.dirname, '..');
const publicDir = join(root, 'public');
const fontsDir = join(root, 'node_modules/@fontsource-variable');
const chromePath = process.env.CHROME_PATH || '/usr/bin/google-chrome';

const SUN = '#FFC53D';
const CREAM = '#FFF7EC';

function page(body: string, width: number, height: number, bg: string): string {
  const bricolage = pathToFileURL(join(fontsDir, 'bricolage-grotesque/files/bricolage-grotesque-latin-opsz-normal.woff2')).href;
  const inter = pathToFileURL(join(fontsDir, 'inter/files/inter-latin-wght-normal.woff2')).href;
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    @font-face { font-family: Bricolage; src: url(${bricolage}) format("woff2"); font-weight: 200 800; }
    @font-face { font-family: Inter; src: url(${inter}) format("woff2"); font-weight: 100 900; }
    html, body { margin: 0; width: ${width}px; height: ${height}px; background: ${bg}; overflow: hidden; }
    svg { display: block; }
  </style></head><body>${body}</body></html>`;
}

const OG = `
<div style="position:relative;width:1200px;height:630px;background:${CREAM};font-family:Inter;color:#1A1325;overflow:hidden">
  <div style="position:absolute;inset:0;background-image:radial-gradient(circle at 2px 2px, rgba(26,19,37,.09) 2px, transparent 0);background-size:30px 30px"></div>
  <div style="position:absolute;left:-120px;top:-120px;width:420px;height:420px;border-radius:50%;background:rgba(255,154,133,.35);filter:blur(60px)"></div>
  <div style="position:absolute;left:70px;top:70px;right:460px">
    <div style="display:inline-flex;align-items:center;gap:10px;border:3px solid #1A1325;border-radius:999px;background:#fff;padding:8px 18px;font-weight:800;font-size:22px;box-shadow:3px 3px 0 #1A1325">
      <span style="width:12px;height:12px;border-radius:50%;background:#FF4F3A"></span> Mercado Libre Chile · Precios en CLP
    </div>
    <div style="margin-top:34px;font-family:Bricolage;font-weight:800;font-size:92px;line-height:.95;letter-spacing:-.045em">
      Regalo<span style="position:relative;color:#FF4F3A">Justo<svg style="position:absolute;left:0;bottom:-22px;width:100%;height:26px" viewBox="0 0 100 12" preserveAspectRatio="none"><path d="M2 8c18-6 34-6 50-2s32 3 46-3" fill="none" stroke="${SUN}" stroke-width="5" stroke-linecap="round"/></svg></span>
    </div>
    <div style="margin-top:44px;font-family:Bricolage;font-weight:800;font-size:46px;line-height:1.08;letter-spacing:-.03em">
      Regalos que sí aciertan,<br><span style="background:linear-gradient(transparent 58%, #FFD15A 58%, #FFD15A 92%, transparent 92%)">en 3 toques.</span>
    </div>
    <div style="margin-top:30px;display:flex;flex-wrap:nowrap;gap:12px;font-weight:800;font-size:19px">
      <span style="border:3px solid #1A1325;border-radius:16px;background:#FF4F3A;color:#fff;padding:8px 14px;white-space:nowrap;box-shadow:3px 3px 0 #1A1325">Ofertas verificadas</span>
      <span style="border:3px solid #1A1325;border-radius:16px;background:#12A97B;color:#fff;padding:8px 14px;white-space:nowrap;box-shadow:3px 3px 0 #1A1325">Por edad y ocasión</span>
      <span style="border:3px solid #1A1325;border-radius:16px;background:#fff;padding:8px 14px;white-space:nowrap;box-shadow:3px 3px 0 #1A1325">Desde $10.000</span>
    </div>
  </div>
  <div style="position:absolute;right:-60px;top:55px;width:560px;height:560px;border-radius:50%;background:${SUN};border:4px solid #1A1325;box-shadow:8px 8px 0 #1A1325"></div>
  <div style="position:absolute;right:60px;top:110px;width:400px;height:420px">${mascotSvg('wink', 'm').replace('<svg ', '<svg width="400" height="420" ')}</div>
</div>`;

function icon(size: number, padding: number, bg = SUN): string {
  return appIconSvg(bg, padding).replace('<svg ', `<svg width="${size}" height="${size}" `);
}

const targets: { file: string; width: number; height: number; html: string; bg: string }[] = [
  { file: 'og.png', width: 1200, height: 630, html: OG, bg: CREAM },
  { file: 'icons/apple-touch-icon.png', width: 180, height: 180, html: icon(180, 0.14), bg: SUN },
  { file: 'icons/icon-192.png', width: 192, height: 192, html: icon(192, 0.12), bg: 'transparent' },
  { file: 'icons/icon-512.png', width: 512, height: 512, html: icon(512, 0.12), bg: 'transparent' },
  { file: 'icons/icon-maskable-512.png', width: 512, height: 512, html: icon(512, 0.24), bg: SUN },
];

mkdirSync(join(publicDir, 'icons'), { recursive: true });
const browser = await chromium.launch({ executablePath: chromePath });
try {
  for (const t of targets) {
    const tmp = join(tmpdir(), `rj-brand-${t.file.replace(/\W+/g, '-')}.html`);
    writeFileSync(tmp, page(t.html, t.width, t.height, t.bg));
    const p = await browser.newPage({ viewport: { width: t.width, height: t.height }, deviceScaleFactor: 1 });
    await p.goto(pathToFileURL(tmp).href);
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: join(publicDir, t.file), omitBackground: t.bg === 'transparent' });
    await p.close();
    console.log(`wrote public/${t.file}`);
  }
} finally {
  await browser.close();
}
