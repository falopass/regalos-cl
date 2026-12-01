import { raw } from 'hono/html';
const PATHS = {
  gift: '<path class="d" d="M4.5 11.5h15V19a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2z"/><rect x="3" y="7.5" width="18" height="4" rx="1.5"/><path d="M4.5 11.5V19a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-7.5"/><path d="M12 7.5V21"/><path d="M12 7.5C10.6 4.2 8.7 3 7.6 3.4c-1.4.5-1.1 2.7.6 3.5 1 .4 2.3.6 3.8.6zM12 7.5c1.4-3.3 3.3-4.5 4.4-4.1 1.4.5 1.1 2.7-.6 3.5-1 .4-2.3.6-3.8.6z"/>',
  search: '<circle class="d" cx="11" cy="11" r="6.5"/><path d="m20 20-4.3-4.3"/>',
  heart: '<path class="h" d="M12 20.5s-7.5-4.6-7.5-10.4A4.1 4.1 0 0 1 12 7.6a4.1 4.1 0 0 1 7.5 2.5c0 5.8-7.5 10.4-7.5 10.4z"/>',
  share: '<path d="M12 3v12"/><path d="m7.5 7.5 4.5-4.5 4.5 4.5"/><path d="M5 12v6.5A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V12"/>',
  bolt: '<path class="d" d="M13.5 2.5 5 13.5h6l-1 8 8.5-11h-6z"/>',
  clock: '<circle class="d" cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  flame: '<path class="d" d="M12 21.5c-3.9 0-6.5-2.7-6.5-6.2 0-3.9 3.2-5.9 3.9-9.8 2.7 1.6 4 3.8 4.1 6 1-.6 1.6-1.6 1.8-2.9 2 1.6 3.2 4 3.2 6.6 0 3.6-2.6 6.3-6.5 6.3z"/><path d="M12 21.5c-1.7 0-2.8-1.1-2.8-2.6 0-1.8 1.6-2.6 2.1-4.3 1.6 1 3.5 2.3 3.5 4.3 0 1.5-1.1 2.6-2.8 2.6z"/>',
  star: '<path class="d" d="m12 3.2 2.7 5.5 6 .9-4.4 4.2 1 6-5.3-2.8-5.3 2.8 1-6-4.4-4.2 6-.9z"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h10"/>',
  home: '<path class="d" d="M4 10.5 12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5H15v-6H9v6H5.5A1.5 1.5 0 0 1 4 19z"/>',
  tag: '<path class="d" d="M3.5 12.6V4.5a1 1 0 0 1 1-1h8.1a1 1 0 0 1 .7.3l7.4 7.4a1 1 0 0 1 0 1.4l-8.1 8.1a1 1 0 0 1-1.4 0l-7.4-7.4a1 1 0 0 1-.3-.7z"/><circle cx="8.5" cy="8.5" r="1.6"/>',
  play: '<path class="d" d="M8 5.5v13l10.5-6.5z"/>',
  arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  arrowUp: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  external: '<path d="M14 4h6v6"/><path d="M20 4 11 13"/><path d="M18 14v4.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10"/>',
  chevronDown: '<path d="m6 9 6 6 6-6"/>',
  chevronLeft: '<path d="m15 6-6 6 6 6"/>',
  chevronRight: '<path d="m9 6 6 6-6 6"/>',
  copy: '<rect class="d" x="8.5" y="8.5" width="12" height="12" rx="2.5"/><path d="M15.5 8.5V6A2.5 2.5 0 0 0 13 3.5H6A2.5 2.5 0 0 0 3.5 6v7A2.5 2.5 0 0 0 6 15.5h2.5"/>',
  sliders: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle class="d" cx="15" cy="7" r="2"/><circle class="d" cx="9" cy="17" r="2"/>',
  sparkles: '<path class="d" d="M10 3.5l1.6 4.4 4.4 1.6-4.4 1.6L10 15.5l-1.6-4.4L4 9.5l4.4-1.6z"/><path d="M18 14l.8 2.2 2.2.8-2.2.8L18 20l-.8-2.2-2.2-.8 2.2-.8z"/>',
  shield: '<path class="d" d="M12 3 5 6v5.5c0 4.4 3 8 7 9.5 4-1.5 7-5.1 7-9.5V6z"/><path d="m9 12 2.2 2.2L15.5 10"/>',
  truck: '<path class="d" d="M3 6.5h11v9H3z"/><path d="M14 9.5h4l3 3.5v2.5h-7"/><path d="M3 6.5h11v9H3z"/><circle cx="7" cy="17.5" r="2"/><circle cx="17.5" cy="17.5" r="2"/>',
  percent: '<path d="M19 5 5 19"/><circle class="d" cx="7" cy="7" r="2.5"/><circle class="d" cx="17" cy="17" r="2.5"/>',
  grid: '<rect class="d" x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect class="d" x="13" y="13" width="7" height="7" rx="3.5"/>',
  dice: '<rect class="d" x="4" y="4" width="16" height="16" rx="4"/><circle cx="8.5" cy="8.5" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1.3" fill="currentColor"/>',
  video: '<rect class="d" x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10.5 9.5v5l4-2.5z"/>',
  info: '<circle class="d" cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8h.01"/>',
  alert: '<path class="d" d="M12 4 2.8 19.5h18.4z"/><path d="M12 10v4.5M12 17.2h.01"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.5-4.5L4 8"/><path d="M4 4v4h4"/><path d="M4 13a8 8 0 0 0 14.5 4.5L20 16"/><path d="M20 20v-4h-4"/>',
  coin: '<circle class="d" cx="12" cy="12" r="8.5"/><path d="M14.5 9.2c-.5-.8-1.5-1.2-2.5-1.2-1.4 0-2.5.8-2.5 2s1.1 1.6 2.5 2 2.5.8 2.5 2-1.1 2-2.5 2c-1 0-2-.4-2.5-1.2M12 6.5V8m0 8v1.5"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  hash: '<path d="M9 4 7 20M17 4l-2 16M4.5 9h15M3.5 15h15"/>',
  tiktok: '<path fill="currentColor" stroke="none" d="M14.6 2.5c.4 2.7 2 4.4 4.6 4.6v3.1c-1.7 0-3.3-.5-4.6-1.4v6.3a5.4 5.4 0 1 1-5.4-5.4c.3 0 .6 0 .9.1v3.2a2.3 2.3 0 1 0 1.4 2.1V2.5z"/>',
  instagram: '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r="1.1" fill="currentColor" stroke="none"/>',
  whatsapp: '<path d="M4 20.5l1.3-4.2a8.3 8.3 0 1 1 3.1 3z"/><path fill="currentColor" stroke="none" d="M9.2 7.6c.3-.3.8-.3 1 .1l.9 1.9c.1.3 0 .6-.2.8l-.6.6c.6 1.3 1.6 2.3 2.9 2.9l.6-.6c.2-.2.5-.3.8-.2l1.9.9c.4.2.4.7.1 1-.7.8-1.6 1.2-2.5.9-2.6-.8-4.7-2.9-5.5-5.5-.3-.9.1-1.8.6-2.8z"/>',
  // ocasiones
  tree: '<path class="d" d="M12 3 7.2 9.2h2.6L6 14.2h3.2l-3.7 4.8h13l-3.7-4.8H18l-3.8-5h2.6z"/><path d="M12 19v2.5"/>',
  cake: '<path class="d" d="M4.5 12.5h15v7a1 1 0 0 1-1 1h-13a1 1 0 0 1-1-1z"/><path d="M4.5 16c1.5 0 1.5 1 3 1s1.5-1 3-1 1.5 1 3 1 1.5-1 3-1 1.5 1 3 1"/><path d="M8 12.5V9M12 12.5V9M16 12.5V9"/><path d="M8 6.5c.7-.6.7-1.6 0-2.8-.7 1.2-.7 2.2 0 2.8zM12 6.5c.7-.6.7-1.6 0-2.8-.7 1.2-.7 2.2 0 2.8zM16 6.5c.7-.6.7-1.6 0-2.8-.7 1.2-.7 2.2 0 2.8z"/>',
  bottle: '<path class="d" d="M10 5 8.5 7A2 2 0 0 0 8 8.4V19a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V8.4a2 2 0 0 0-.5-1.4L14 5z"/><path d="M9.5 2.5h5M10 2.5V5h4V2.5"/><path d="M10 5 8.5 7A2 2 0 0 0 8 8.4V19a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V8.4a2 2 0 0 0-.5-1.4L14 5"/><path d="M8 11h3M8 14.5h3"/>',
  mask: '<path class="d" d="M3 9.5C3 8 4.5 7 7.5 7c2 0 3.3.8 4.5.8s2.5-.8 4.5-.8c3 0 4.5 1 4.5 2.5 0 3.8-2 6.5-4.8 6.5-2 0-2.8-1.8-4.2-1.8S9.8 16 7.8 16C5 16 3 13.3 3 9.5z"/><path d="M6.8 11.3c.7-.7 1.9-.7 2.6 0M14.6 11.3c.7-.7 1.9-.7 2.6 0"/>',
  surprise: '<path class="d" d="M5 12h14v7.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19.5z"/><path d="m3.8 9.3 15.4-3.7.7 2.9-15.4 3.7z"/><path d="M12 12v9"/><path d="M7.5 2.8v2.4M4.6 3.9l1.3 1.8M10.5 3.6l-1.1 1.9"/>',
  balloon: '<path class="d" d="M12 15c-3.3 0-5.5-3-5.5-6a5.5 5.5 0 0 1 11 0c0 3-2.2 6-5.5 6z"/><path d="m10.8 15 1.2 1.6 1.2-1.6"/><path d="M12 16.6c0 2-1.6 2.6-1.6 4.4"/><path d="M9.5 7.5a2.6 2.6 0 0 1 2-2"/>',
  flower: '<path class="d" d="M12 13c-3 0-5-2.2-5-5V4.5l2.5 2L12 3.5l2.5 3 2.5-2V8c0 2.8-2 5-5 5z"/><path d="M12 13v8"/><path d="M12 18.5c-1.5-2-3.5-2.6-5.5-2.3.4 2.4 2.6 4.1 5.5 4.3M12 18.5c1.5-2 3.5-2.6 5.5-2.3-.4 2.4-2.6 4.1-5.5 4.3"/>',
  tie: '<path class="d" d="M10.5 6.5 8.7 16l3.3 4.8 3.3-4.8-1.8-9.5z"/><path d="M9.5 3h5l-1 3.5h-3z"/>',
  rings: '<circle cx="9" cy="14.5" r="5"/><circle cx="15" cy="14.5" r="5"/><path class="d" d="M7.5 7.5 9 5.3l1.5 2.2L9 9.5z"/>',
  // destinatarios
  pacifier: '<circle cx="12" cy="18" r="2.6"/><path class="d" d="M5.5 10.8c0-1.6 2.9-2.8 6.5-2.8s6.5 1.2 6.5 2.8S15.6 15.4 12 15.4s-6.5-3-6.5-4.6z"/><path d="M10 8V5.6a2 2 0 0 1 4 0V8"/>',
  cube: '<path class="d" d="M4 8.5 12 4l8 4.5v7L12 20l-8-4.5z"/><path d="M4 8.5 12 13l8-4.5M12 13v7"/>',
  rocket: '<path class="d" d="M12 2.8c3 2 4.5 5.2 4.5 8.7v4.2h-9v-4.2c0-3.5 1.5-6.7 4.5-8.7z"/><circle cx="12" cy="10" r="1.6"/><path d="M7.5 13 5 15.5v3l2.5-1.2M16.5 13l2.5 2.5v3l-2.5-1.2"/><path d="M10.5 18.5c0 1.2.5 2 1.5 2.8 1-.8 1.5-1.6 1.5-2.8"/>',
  gamepad: '<path class="d" d="M7 7.5h10a4.5 4.5 0 0 1 4.4 5.6l-.9 3.6a2.5 2.5 0 0 1-4.3 1L14.5 16h-5l-1.7 1.7a2.5 2.5 0 0 1-4.3-1l-.9-3.6A4.5 4.5 0 0 1 7 7.5z"/><path d="M8 10.5v3M6.5 12h3"/><path d="M15.5 11h.01M17.5 13h.01"/>',
  headphones: '<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect class="d" x="3.5" y="13.5" width="4.5" height="7" rx="2"/><rect class="d" x="16" y="13.5" width="4.5" height="7" rx="2"/>',
  handbag: '<path class="d" d="M5 9h14l-1.2 10.2a1.5 1.5 0 0 1-1.5 1.3H7.7a1.5 1.5 0 0 1-1.5-1.3z"/><path d="M9 11V7a3 3 0 0 1 6 0v4"/>',
  watch: '<circle class="d" cx="12" cy="12" r="5.5"/><path d="M12 9.6V12l1.5 1.2"/><path d="m9 7.2.8-4.2h4.4l.8 4.2M9 16.8l.8 4.2h4.4l.8-4.2"/>',
  mug: '<path class="d" d="M4.5 9h12v5.5a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5z"/><path d="M16.5 10.5h1.2a2.3 2.3 0 0 1 0 4.6h-1.5"/><path d="M10.5 16s-2.5-1.4-2.5-3a1.3 1.3 0 0 1 2.5-.6 1.3 1.3 0 0 1 2.5.6c0 1.6-2.5 3-2.5 3z"/><path d="M8.5 3.5c-.6 1 .6 1.5 0 2.5M12.5 3.5c-.6 1 .6 1.5 0 2.5"/>',
  glasses: '<circle class="d" cx="6.5" cy="14" r="3.5"/><circle class="d" cx="17.5" cy="14" r="3.5"/><path d="M10 14c1.2-1 2.8-1 4 0"/><path d="M3 13.2 4.5 7.5M21 13.2 19.5 7.5"/>',
  hearts: '<path class="d" d="M9 19s-5.5-3.3-5.5-7.5A3 3 0 0 1 9 9.7a3 3 0 0 1 5.5 1.8c0 4.2-5.5 7.5-5.5 7.5z"/><path d="M15.4 5.6a2.4 2.4 0 0 1 4.4 1.4c0 2.4-2.6 4.2-3.6 4.8"/>',
  briefcase: '<rect class="d" x="3.5" y="7.5" width="17" height="12" rx="2"/><path d="M9 7.5V6a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 6v1.5"/><path d="M3.5 12.5h17"/><path d="M11 12.5V14h2v-1.5"/>',
  paw: '<ellipse class="d" cx="12" cy="16.2" rx="4" ry="3.6"/><circle cx="6.4" cy="11" r="1.8"/><circle cx="9.6" cy="6.9" r="1.8"/><circle cx="14.4" cy="6.9" r="1.8"/><circle cx="17.6" cy="11" r="1.8"/>',
} as const;

export type IconName = keyof typeof PATHS;

export interface IconProps {
  name: IconName;
  class?: string;
  strokeWidth?: number;
  title?: string;
}

export function Icon({ name, class: className = 'h-5 w-5', strokeWidth = 2, title }: IconProps) {
  // Rendered as a raw string: Hono wraps <svg> children in a namespace node, which rules out dangerouslySetInnerHTML.
  const a11y = title ? ' role="img"' : ' aria-hidden="true"';
  const titleTag = title ? `<title>${escapeText(title)}</title>` : '';
  return raw(
    `<svg class="icon shrink-0 ${escapeText(className)}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${Number(strokeWidth) || 2}" stroke-linecap="round" stroke-linejoin="round"${a11y}>${titleTag}${PATHS[name]}</svg>`
  );
}

function escapeText(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
