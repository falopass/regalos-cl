import { raw } from 'hono/html';
import { logoMarkSvg, mascotSvg, type MascotMood } from './brand-svg';

export function splitBrandName(name: string): [string, string] {
  const match = name.match(/^(.+?)([A-ZÁÉÍÓÚÑ][a-záéíóúñ]+)$/);
  if (match && match[1].length > 1) return [match[1], match[2]];
  return [name, ''];
}

export function LogoMark({ class: className = 'h-10 w-10' }: { class?: string }) {
  return raw(logoMarkSvg(className));
}

export function Wordmark({ name, class: className = 'text-[1.4rem]', light = false }: { name: string; class?: string; light?: boolean }) {
  const [first, second] = splitBrandName(name);
  return (
    <span class={`wordmark font-display font-extrabold leading-none tracking-[-0.04em] ${light ? 'text-cream' : 'text-ink'} ${className}`}>
      {first}
      {second && (
        <span class="wordmark-accent relative text-coral-500">
          {second}
          <svg class="absolute -bottom-[0.32em] left-0 h-[0.38em] w-full" viewBox="0 0 100 12" preserveAspectRatio="none" aria-hidden="true">
            <path d="M2 8c18-6 34-6 50-2s32 3 46-3" fill="none" stroke="#FFC53D" stroke-width="5" stroke-linecap="round" />
          </svg>
        </span>
      )}
    </span>
  );
}

export function Logo({ name, light = false, compact = false }: { name: string; light?: boolean; compact?: boolean }) {
  return (
    <a href="/" class="logo group inline-flex items-center gap-2.5" aria-label={`${name}, ir al inicio`}>
      <LogoMark class={compact ? 'h-9 w-9' : 'h-10 w-10 sm:h-11 sm:w-11'} />
      <span class="flex flex-col">
        <Wordmark name={name} light={light} class={compact ? 'text-[1.2rem]' : 'text-[1.3rem] sm:text-[1.45rem]'} />
        {!compact && (
          <span class={`mt-1.5 whitespace-nowrap text-[10px] font-bold uppercase tracking-[0.18em] ${light ? 'text-ink-300' : 'text-ink-400'}`}>
            Regalos en Chile · CLP
          </span>
        )}
      </span>
    </a>
  );
}

export function Mascot({ mood = 'happy', class: className = 'h-40 w-40' }: { mood?: MascotMood; class?: string }) {
  return raw(mascotSvg(mood, `mascot ${className}`));
}
