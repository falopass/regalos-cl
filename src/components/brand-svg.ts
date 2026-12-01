const INK = '#1A1325';
const CORAL = '#FF4F3A';
const CORAL_LIGHT = '#FF7158';
const SUN = '#FFC53D';
const SUN_DEEP = '#F5AC0A';

export type MascotMood = 'happy' | 'wink' | 'confused';

function mascotFace(mood: MascotMood): string {
  const cheeks = `<ellipse cx="62" cy="157" rx="9" ry="5.5" fill="#FFB3A3"/><ellipse cx="138" cy="157" rx="9" ry="5.5" fill="#FFB3A3"/>`;
  if (mood === 'confused') {
    return `<g class="m-eyes"><circle cx="78" cy="136" r="11" fill="#fff" stroke="${INK}" stroke-width="5"/><circle cx="122" cy="136" r="11" fill="#fff" stroke="${INK}" stroke-width="5"/><circle cx="74" cy="132" r="5" fill="${INK}"/><circle cx="118" cy="132" r="5" fill="${INK}"/></g>${cheeks}<path d="M86 164c4.5-5 9.5 5 14 0s9.5 5 14 0" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`;
  }
  const leftEye =
    mood === 'wink'
      ? `<path d="M69 138c4.5-6 13.5-6 18 0" fill="none" stroke="${INK}" stroke-width="5.5" stroke-linecap="round"/>`
      : `<ellipse cx="78" cy="136" rx="8" ry="10.5" fill="${INK}"/><circle cx="81" cy="131.5" r="3" fill="#fff"/>`;
  return `<g class="m-eyes">${leftEye}<ellipse cx="122" cy="136" rx="8" ry="10.5" fill="${INK}"/><circle cx="125" cy="131.5" r="3" fill="#fff"/></g>${cheeks}<path d="M86 152h28c0 11-6.5 17-14 17s-14-6-14-17z" fill="${INK}"/><path d="M92.5 163.5c4.5-3.5 10.5-3.5 15 0-2 2.8-4.6 4.5-7.5 4.5s-5.5-1.7-7.5-4.5z" fill="#FF9A85"/>`;
}

export function mascotSvg(mood: MascotMood = 'happy', className = 'mascot'): string {
  const extra =
    mood === 'confused'
      ? `<text class="m-question" x="160" y="58" font-family="system-ui, sans-serif" font-size="46" font-weight="900" fill="#7C55F7" stroke="${INK}" stroke-width="3" paint-order="stroke">?</text>`
      : `<g class="m-spark" fill="${SUN}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"><path d="M170 30l4 10 10 4-10 4-4 10-4-10-10-4 10-4z"/><path d="M28 52l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/></g>`;
  return `<svg class="${className}" viewBox="0 0 200 210" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Regalín, la mascota">
  <ellipse class="m-shadow" cx="100" cy="199" rx="56" ry="8" fill="${INK}" opacity=".14"/>
  ${extra}
  <g class="m-bob">
    <g class="m-arm-r"><path d="M160 150c10 2 17 9 19 19" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><circle cx="180" cy="173" r="8.5" fill="${SUN}" stroke="${INK}" stroke-width="5"/></g>
    <g class="m-arm-l"><path d="M40 150c-14-3-21-13-21-27" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><circle cx="19" cy="118" r="8.5" fill="${SUN}" stroke="${INK}" stroke-width="5"/></g>
    <rect x="36" y="94" width="128" height="97" rx="20" fill="${CORAL}" stroke="${INK}" stroke-width="6"/>
    <path d="M52 110v26" stroke="#fff" stroke-opacity=".5" stroke-width="8" stroke-linecap="round"/>
    <g class="m-face">${mascotFace(mood)}</g>
    <g class="m-lid">
      <rect x="26" y="72" width="148" height="30" rx="12" fill="${CORAL_LIGHT}" stroke="${INK}" stroke-width="6"/>
      <rect x="88" y="72" width="24" height="30" fill="${SUN}" stroke="${INK}" stroke-width="6"/>
      <path d="M100 72c-8-22-36-32-44-18-6 12 16 20 44 18z" fill="${SUN}" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>
      <path d="M100 72c8-22 36-32 44-18 6 12-16 20-44 18z" fill="${SUN}" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>
      <ellipse cx="100" cy="70" rx="11" ry="9" fill="${SUN_DEEP}" stroke="${INK}" stroke-width="6"/>
    </g>
  </g>
</svg>`;
}

const MARK_INNER = `<rect x="7" y="20" width="34" height="23" rx="6" fill="${CORAL}" stroke="${INK}" stroke-width="3"/>
  <rect x="4.5" y="14.5" width="39" height="8" rx="3.5" fill="${CORAL_LIGHT}" stroke="${INK}" stroke-width="3"/>
  <rect x="20.5" y="14.5" width="7" height="8" fill="${SUN}" stroke="${INK}" stroke-width="3"/>
  <path d="M24 14.5c-2-6-9.5-8.5-11.5-4.8-1.5 3 4.2 5 11.5 4.8zM24 14.5c2-6 9.5-8.5 11.5-4.8 1.5 3-4.2 5-11.5 4.8z" fill="${SUN}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
  <circle cx="18" cy="30.5" r="2.5" fill="${INK}"/><circle cx="30" cy="30.5" r="2.5" fill="${INK}"/>
  <path d="M20.5 35.6c2 2.1 5 2.1 7 0" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>`;

export function logoMarkSvg(className = 'h-10 w-10'): string {
  return `<svg class="${className}" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><g class="mark-bob">${MARK_INNER}</g></svg>`;
}

export function appIconSvg(background = SUN, padding = 0.16): string {
  const size = 48 / (1 - padding * 2);
  const offset = (size - 48) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-offset} ${-offset} ${size} ${size}"><rect x="${-offset}" y="${-offset}" width="${size}" height="${size}" rx="${size * 0.22}" fill="${background}"/>${MARK_INNER}</svg>`;
}

export const FAVICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" rx="12" fill="#FFF7EC"/><g transform="translate(2.4 1.2) scale(.9)">${MARK_INNER}</g></svg>`;
