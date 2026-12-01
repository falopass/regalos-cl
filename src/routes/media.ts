import { Hono } from 'hono';
import { appIconSvg, FAVICON_SVG, mascotSvg } from '../components/brand-svg';
import type { Env } from '../types';

export const mediaRoutes = new Hono<{ Bindings: Env }>();

const SVG_HEADERS = {
  'Content-Type': 'image/svg+xml; charset=utf-8',
  'Cache-Control': 'public, max-age=604800',
};

mediaRoutes.get('/favicon.svg', (c) => c.body(FAVICON_SVG, 200, SVG_HEADERS));
mediaRoutes.get('/favicon.ico', (c) => c.body(FAVICON_SVG, 200, SVG_HEADERS));

mediaRoutes.get('/img/mascot.svg', (c) => {
  const mood = c.req.query('mood');
  const safeMood = mood === 'wink' || mood === 'confused' ? mood : 'happy';
  return c.body(mascotSvg(safeMood, 'mascot'), 200, SVG_HEADERS);
});

mediaRoutes.get('/img/app-icon.svg', (c) => {
  const bg = (c.req.query('bg') || 'FFC53D').replace(/[^0-9a-fA-F]/g, '');
  const pad = Math.min(0.3, Math.max(0, Number(c.req.query('pad') || '0.16')));
  return c.body(appIconSvg(bg.length === 6 ? `#${bg}` : '#FFC53D', pad), 200, SVG_HEADERS);
});

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const KIND_LABELS: Record<string, string> = {
  juguetes: 'JUGUETES',
  juegos: 'JUEGOS DE MESA',
  bebes: 'BEBÉS Y BAUTIZO',
  hogar: 'HOGAR Y COCINA',
  belleza: 'BELLEZA',
  deportes: 'DEPORTE',
  tech: 'TECNOLOGÍA',
  moda: 'MODA',
  video: 'COLECCIÓN VIDEO',
  oferta: 'OFERTA',
  regalo: 'REGALO',
};

const INK = '#1A1325';
const SUN = '#FFC53D';
const MINT = '#2EC492';
const CORAL = '#FF4F3A';
const S = `stroke="${INK}" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"`;
const FONT = `font-family="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"`;

function illustration(kind: string, accent: string): string {
  switch (kind) {
    case 'juguetes':
      return `<g ${S}>
        <g><rect x="-150" y="10" width="140" height="140" rx="24" fill="${accent}"/><text x="-80" y="112" text-anchor="middle" ${FONT} font-size="86" font-weight="900" fill="#fff" stroke="none">A</text></g>
        <g><rect x="10" y="10" width="140" height="140" rx="24" fill="${SUN}"/><text x="80" y="112" text-anchor="middle" ${FONT} font-size="86" font-weight="900" fill="${INK}" stroke="none">B</text></g>
        <g transform="rotate(-9 0 -70)"><rect x="-70" y="-140" width="140" height="140" rx="24" fill="${MINT}"/><text x="0" y="-38" text-anchor="middle" ${FONT} font-size="86" font-weight="900" fill="#fff" stroke="none">C</text></g>
      </g>`;
    case 'juegos':
      return `<g ${S}>
        <g transform="rotate(-12 -75 30)"><rect x="-160" y="-55" width="170" height="170" rx="36" fill="#fff"/>
          <g fill="${INK}" stroke="none"><circle cx="-120" cy="-15" r="13"/><circle cx="-30" cy="-15" r="13"/><circle cx="-75" cy="30" r="13"/><circle cx="-120" cy="75" r="13"/><circle cx="-30" cy="75" r="13"/></g></g>
        <g transform="rotate(11 80 -40)"><rect x="-5" y="-125" width="170" height="170" rx="36" fill="${accent}"/>
          <g fill="#fff" stroke="none"><circle cx="35" cy="-85" r="13"/><circle cx="80" cy="-40" r="13"/><circle cx="125" cy="5" r="13"/></g></g>
      </g>`;
    case 'bebes':
      return `<g ${S}>
        <path d="M40 50 L135 150" stroke-width="34"/><path d="M40 50 L135 150" stroke="${SUN}" stroke-width="18"/>
        <circle cx="150" cy="166" r="36" fill="${SUN}"/><circle cx="150" cy="166" r="12" fill="#FFF7EC"/>
        <circle cx="-25" cy="-25" r="115" fill="${accent}"/>
        <circle cx="-70" cy="-70" r="20" fill="#fff" stroke="none" opacity=".55"/>
        <g fill="#fff" stroke="none"><circle cx="-10" cy="-50" r="10"/><circle cx="35" cy="-5" r="10"/><circle cx="-55" cy="10" r="10"/><circle cx="-5" cy="45" r="10"/></g>
      </g>`;
    case 'hogar':
      return `<g ${S}>
        <path d="M-70 -110c-16-22 16-34 0-62M-20 -110c-16-22 16-34 0-62M30 -110c-16-22 16-34 0-62" fill="none"/>
        <path d="M95 -40h22a48 48 0 0 1 0 96H95" fill="none" stroke-width="22"/><path d="M95 -40h22a48 48 0 0 1 0 96H95" fill="none" stroke="${SUN}" stroke-width="8"/>
        <path d="M-135 -75h230v140a70 70 0 0 1-70 70h-90a70 70 0 0 1-70-70z" fill="${accent}"/>
        <path d="M-20 85c-32-20-52-42-52-64a26 26 0 0 1 52-9 26 26 0 0 1 52 9c0 22-20 44-52 64z" fill="#fff"/>
        <path d="M-175 160h300" fill="none"/>
      </g>`;
    case 'belleza':
      return `<g ${S}>
        <rect x="-160" y="-50" width="180" height="210" rx="44" fill="${accent}"/>
        <rect x="-102" y="-100" width="64" height="52" rx="12" fill="${SUN}"/>
        <rect x="-118" y="-158" width="96" height="60" rx="18" fill="${INK}"/>
        <rect x="-128" y="25" width="116" height="62" rx="16" fill="#fff"/>
        <rect x="55" y="25" width="95" height="135" rx="16" fill="${INK}"/>
        <rect x="65" y="-30" width="75" height="58" rx="10" fill="${SUN}"/>
        <path d="M72 -30v-62l60-42v104z" fill="${CORAL}"/>
      </g>`;
    case 'deportes':
      return `<g ${S}>
        <path d="M-175 -50h-45M-165 15h-65M-175 80h-40" fill="none"/>
        <circle cx="25" cy="15" r="145" fill="#fff"/>
        <path d="M25 -38l50 36-19 59h-62l-19-59z" fill="${accent}"/>
        <path d="M25 -38v-62M75 -2l62-20M56 57l38 52M-6 57l-38 52M-25 -2l-62-20" fill="none"/>
      </g>`;
    case 'tech':
      return `<g ${S}>
        <path d="M-130 50v-50a130 130 0 0 1 260 0v50" fill="none" stroke-width="30"/>
        <path d="M-130 50v-50a130 130 0 0 1 260 0v50" fill="none" stroke="${accent}" stroke-width="14"/>
        <rect x="-175" y="15" width="85" height="150" rx="38" fill="${accent}"/><rect x="-122" y="38" width="42" height="104" rx="20" fill="${INK}"/>
        <rect x="90" y="15" width="85" height="150" rx="38" fill="${accent}"/><rect x="80" y="38" width="42" height="104" rx="20" fill="${INK}"/>
        <path d="M-35 60c10 15 10 35 0 50M0 45c18 25 18 55 0 80M35 60c10 15 10 35 0 50" fill="none" stroke="${SUN}" stroke-width="9"/>
      </g>`;
    case 'moda':
      return `<g ${S}>
        <path d="M-55 -105a55 55 0 0 1 110 0" fill="none"/>
        <rect x="-135" y="-110" width="270" height="275" rx="64" fill="${accent}"/>
        <rect x="-92" y="38" width="184" height="104" rx="30" fill="${SUN}"/>
        <path d="M-92 -30h184" fill="none"/><circle cx="60" cy="-30" r="11" fill="#fff"/>
        <path d="M-60 90h120" fill="none"/>
      </g>`;
    case 'video':
      return `<g ${S}>
        <rect x="-115" y="-185" width="230" height="370" rx="38" fill="${INK}"/>
        <rect x="-93" y="-155" width="186" height="305" rx="22" fill="${accent}" stroke="none"/>
        <path d="M-32 -55v105l88-52z" fill="#fff"/>
        <path d="M150 -110c-14-9-24-19-24-31a12 12 0 0 1 24-4 12 12 0 0 1 24 4c0 12-10 22-24 31z" fill="${CORAL}" stroke-width="6"/>
        <path d="M-150 60c-11-7-19-15-19-24a9.5 9.5 0 0 1 19-3 9.5 9.5 0 0 1 19 3c0 9-8 17-19 24z" fill="${SUN}" stroke-width="6"/>
      </g>`;
    case 'oferta':
      return `<g ${S} transform="rotate(-12)">
        <path d="M-165 -95h205l125 95-125 95h-205a22 22 0 0 1-22-22v-146a22 22 0 0 1 22-22z" fill="${accent}"/>
        <circle cx="95" cy="0" r="20" fill="#FFF7EC"/>
        <text x="-55" y="40" text-anchor="middle" ${FONT} font-size="120" font-weight="900" fill="#fff" stroke="none">%</text>
      </g>`;
    default:
      return `<g ${S}>
        <rect x="-130" y="-20" width="260" height="180" rx="24" fill="${accent}"/>
        <rect x="-24" y="-20" width="48" height="180" fill="${SUN}"/>
        <rect x="-150" y="-82" width="300" height="66" rx="20" fill="${accent}"/>
        <rect x="-24" y="-82" width="48" height="66" fill="${SUN}"/>
        <path d="M0 -82c-20-70-110-90-120-40-8 40 60 45 120 40z" fill="${SUN}"/>
        <path d="M0 -82c20-70 110-90 120-40 8 40-60 45-120 40z" fill="${SUN}"/>
        <circle cx="0" cy="-84" r="22" fill="#F5AC0A"/>
      </g>`;
  }
}

mediaRoutes.get('/img/card/:kind', (c) => {
  const kind = c.req.param('kind').toLowerCase();
  const label = (c.req.query('label') || 'Regalo recomendado').slice(0, 30);
  const rawAccent = (c.req.query('accent') || 'FF4F3A').replace(/[^0-9a-fA-F]/g, '');
  const accent = rawAccent.length === 6 ? `#${rawAccent}` : CORAL;
  const subtitle = KIND_LABELS[kind] || 'REGALO';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="640" viewBox="0 0 640 640">
  <defs><pattern id="dots" width="28" height="28" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="2.2" fill="${INK}" fill-opacity=".07"/></pattern></defs>
  <rect width="640" height="640" fill="#FFF7EC"/>
  <rect width="640" height="640" fill="${accent}" fill-opacity=".13"/>
  <rect width="640" height="640" fill="url(#dots)"/>
  <circle cx="320" cy="318" r="215" fill="${accent}" fill-opacity=".18"/>
  <g stroke="${INK}" stroke-width="5" stroke-linejoin="round">
    <rect x="70" y="130" width="28" height="28" rx="7" fill="${SUN}" transform="rotate(20 84 144)"/>
    <circle cx="574" cy="168" r="15" fill="#7C55F7"/>
    <path d="M530 440l20-32 20 32z" fill="${MINT}"/>
    <path d="M70 450c15-18 30 18 45 0s30 18 45 0" fill="none" stroke="${CORAL}" stroke-width="8" stroke-linecap="round"/>
    <circle cx="560" cy="300" r="7" fill="${INK}" stroke="none"/>
  </g>
  <title>${escapeXml(label)} · ${escapeXml(subtitle)}</title>
  <g transform="translate(320 318) scale(1.08)">${illustration(kind, accent)}</g>
</svg>`;

  return c.body(svg, 200, {
    'Content-Type': 'image/svg+xml; charset=utf-8',
    'Cache-Control': 'public, max-age=86400',
  });
});

mediaRoutes.get('/img/r2/:key{.+}', async (c) => {
  const key = c.req.param('key');
  if (!key || key.includes('..') || key.startsWith('/')) return c.notFound();
  const obj = await c.env.IMAGES.get(key);
  if (!obj) return c.notFound();

  const headers = new Headers();
  obj.writeHttpMetadata(headers);
  if (!headers.has('Content-Type')) {
    headers.set('Content-Type', key.endsWith('.webp') ? 'image/webp' : key.endsWith('.png') ? 'image/png' : 'image/jpeg');
  }
  headers.set('Cache-Control', 'public, max-age=2592000, immutable');
  return new Response(obj.body, { headers });
});
