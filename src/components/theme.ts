import type { IconName } from './Icon';

export type Tone = 'coral' | 'sun' | 'mint' | 'grape' | 'sky' | 'pink' | 'teal' | 'orange' | 'pine' | 'ink';

export interface ToneClasses {
  solid: string;
  soft: string;
  border: string;
  text: string;
  grad: string;
  dot: string;
  hex: string;
}

// Full class strings must stay literal so Tailwind can detect them.
export const TONES: Record<Tone, ToneClasses> = {
  coral: { solid: 'bg-coral-500 text-white', soft: 'bg-coral-50 text-coral-700', border: 'border-coral-200', text: 'text-coral-600', grad: 'from-coral-400 via-coral-500 to-coral-600', dot: 'bg-coral-500', hex: '#FF4F3A' },
  sun: { solid: 'bg-sun-400 text-ink', soft: 'bg-sun-50 text-sun-800', border: 'border-sun-200', text: 'text-sun-700', grad: 'from-sun-300 via-sun-400 to-sun-500', dot: 'bg-sun-400', hex: '#FFC53D' },
  mint: { solid: 'bg-mint-500 text-white', soft: 'bg-mint-50 text-mint-700', border: 'border-mint-200', text: 'text-mint-600', grad: 'from-mint-400 via-mint-500 to-mint-600', dot: 'bg-mint-500', hex: '#12A97B' },
  grape: { solid: 'bg-grape-500 text-white', soft: 'bg-grape-50 text-grape-700', border: 'border-grape-200', text: 'text-grape-600', grad: 'from-grape-400 via-grape-500 to-grape-600', dot: 'bg-grape-500', hex: '#7C55F7' },
  sky: { solid: 'bg-sky-500 text-white', soft: 'bg-sky-50 text-sky-700', border: 'border-sky-200', text: 'text-sky-600', grad: 'from-sky-400 via-sky-500 to-sky-600', dot: 'bg-sky-500', hex: '#0EA5E9' },
  pink: { solid: 'bg-pink-500 text-white', soft: 'bg-pink-50 text-pink-700', border: 'border-pink-200', text: 'text-pink-600', grad: 'from-pink-400 via-pink-500 to-pink-600', dot: 'bg-pink-500', hex: '#EC4899' },
  teal: { solid: 'bg-teal-500 text-white', soft: 'bg-teal-50 text-teal-700', border: 'border-teal-200', text: 'text-teal-600', grad: 'from-teal-400 via-teal-500 to-teal-600', dot: 'bg-teal-500', hex: '#14B8A6' },
  orange: { solid: 'bg-orange-500 text-white', soft: 'bg-orange-50 text-orange-700', border: 'border-orange-200', text: 'text-orange-600', grad: 'from-orange-400 via-orange-500 to-orange-600', dot: 'bg-orange-500', hex: '#F97316' },
  pine: { solid: 'bg-pine-600 text-white', soft: 'bg-pine-50 text-pine-700', border: 'border-pine-200', text: 'text-pine-600', grad: 'from-pine-500 via-pine-600 to-pine-800', dot: 'bg-pine-600', hex: '#176F49' },
  ink: { solid: 'bg-ink-900 text-white', soft: 'bg-ink-100 text-ink-800', border: 'border-ink-200', text: 'text-ink-800', grad: 'from-ink-700 via-ink-800 to-ink-950', dot: 'bg-ink-800', hex: '#2A2235' },
};

export interface Visual {
  icon: IconName;
  tone: Tone;
}

const OCCASION_VISUAL: Record<string, Visual> = {
  navidad: { icon: 'tree', tone: 'pine' },
  cumpleanos: { icon: 'cake', tone: 'sky' },
  'bautizo-baby-shower': { icon: 'bottle', tone: 'teal' },
  'amigo-secreto': { icon: 'mask', tone: 'sun' },
  'regalo-sorpresa': { icon: 'surprise', tone: 'grape' },
  'dia-del-nino': { icon: 'balloon', tone: 'orange' },
  'dia-de-la-madre': { icon: 'flower', tone: 'pink' },
  'dia-del-padre': { icon: 'tie', tone: 'ink' },
  'aniversario-pareja': { icon: 'rings', tone: 'coral' },
};

const AUDIENCE_VISUAL: Record<string, Visual> = {
  'bebes-0-2': { icon: 'pacifier', tone: 'teal' },
  'ninos-3-5': { icon: 'cube', tone: 'mint' },
  'ninos-6-8': { icon: 'rocket', tone: 'sun' },
  'ninos-9-12': { icon: 'gamepad', tone: 'grape' },
  adolescentes: { icon: 'headphones', tone: 'sky' },
  mujeres: { icon: 'handbag', tone: 'pink' },
  hombres: { icon: 'watch', tone: 'ink' },
  mama: { icon: 'flower', tone: 'coral' },
  papa: { icon: 'tie', tone: 'sky' },
  abuelos: { icon: 'glasses', tone: 'orange' },
  pareja: { icon: 'hearts', tone: 'pink' },
  'oficina-amigo-secreto': { icon: 'briefcase', tone: 'sun' },
  'hogar-mascotas': { icon: 'paw', tone: 'mint' },
};

const BUDGET_VISUAL: Record<string, { tone: Tone; short: string }> = {
  'hasta-10000': { tone: 'coral', short: '$10k' },
  'hasta-20000': { tone: 'sky', short: '$20k' },
  'hasta-35000': { tone: 'grape', short: '$35k' },
  'hasta-60000': { tone: 'sun', short: '$60k' },
  'mas-de-60000': { tone: 'mint', short: '+$60k' },
};

export function occasionVisual(slug: string): Visual {
  return OCCASION_VISUAL[slug] || { icon: 'gift', tone: 'coral' };
}

export function audienceVisual(slug: string): Visual {
  return AUDIENCE_VISUAL[slug] || { icon: 'gift', tone: 'grape' };
}

export function budgetVisual(slug: string): { tone: Tone; short: string } {
  return BUDGET_VISUAL[slug] || { tone: 'coral', short: '$' };
}
