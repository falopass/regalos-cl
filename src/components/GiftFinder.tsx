import { AUDIENCES, BUDGET_TIERS, OCCASIONS } from '../db/taxonomy';
import { Icon, type IconName } from './Icon';
import { audienceVisual, budgetVisual, occasionVisual, TONES } from './theme';

export interface GiftFinderProps {
  selectedAudience?: string;
  selectedOccasion?: string;
  selectedBudget?: string;
  onlyFull?: boolean;
  onlyDeals?: boolean;
  q?: string;
  compact?: boolean;
}

interface Option {
  value: string;
  label: string;
  icon?: IconName;
  iconClass?: string;
  dot?: string;
}

function Step({ n, id, title, name, options, selected }: { n: number; id: string; title: string; name: string; options: Option[]; selected: string }) {
  return (
    <div class="finder-step min-w-0" role="radiogroup" aria-labelledby={id}>
      <p id={id} class="flex items-center gap-2 font-display text-[0.98rem] font-bold text-ink">
        <span class="step-num">
          <span class="n">{n}</span>
          <Icon name="check" strokeWidth={3.2} />
        </span>
        {title}
      </p>
      <div class="scroll-x fade-x bleed-x mt-2.5 gap-2 pb-1 pt-0.5 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:[mask-image:none]">
        {options.map((opt) => (
          <label key={opt.value || 'all'} class="opt">
            <input type="radio" name={name} value={opt.value} checked={selected === opt.value} />
            <span>
              {opt.dot && <span class={`h-2.5 w-2.5 rounded-full border border-ink/30 ${opt.dot}`}></span>}
              {opt.icon && <Icon name={opt.icon} class={`h-4 w-4 ${opt.iconClass || ''}`} />}
              {opt.label}
            </span>
          </label>
        ))}
      </div>
    </div>
  );
}

export function GiftFinder({
  selectedAudience = '',
  selectedOccasion = '',
  selectedBudget = '',
  onlyFull = false,
  onlyDeals = false,
  q = '',
  compact = false,
}: GiftFinderProps) {
  const audienceOptions: Option[] = [
    { value: '', label: 'Cualquiera', icon: 'sparkles' },
    ...AUDIENCES.map((a) => {
      const v = audienceVisual(a.slug);
      return { value: a.slug, label: a.shortName, icon: v.icon, iconClass: TONES[v.tone].text };
    }),
  ];
  const occasionOptions: Option[] = [
    { value: '', label: 'Todas', icon: 'sparkles' },
    ...OCCASIONS.map((o) => {
      const v = occasionVisual(o.slug);
      return { value: o.slug, label: o.shortName, icon: v.icon, iconClass: TONES[v.tone].text };
    }),
  ];
  const budgetOptions: Option[] = [
    { value: '', label: 'Cualquier monto', icon: 'coin' },
    ...BUDGET_TIERS.map((b) => ({ value: b.slug, label: b.label, dot: TONES[budgetVisual(b.slug).tone].dot })),
  ];

  return (
    <form action="/buscar" method="get" data-gift-finder class="card-pop relative bg-paper p-4 sm:p-6">
      {!compact && (
        <div class="mb-4 flex flex-wrap items-center justify-between gap-2">
          <p class="flex items-center gap-2 font-display text-lg font-extrabold text-ink sm:text-xl">
            <Icon name="sparkles" class="h-5 w-5 text-coral-500" />
            Buscador de 3 toques
          </p>
          <span class="chip chip-soft bg-mint-50 text-mint-700">
            <Icon name="shield" class="h-3.5 w-3.5" /> Solo vendedores bien evaluados
          </span>
        </div>
      )}
      <div class="space-y-4">
        <Step n={1} id="gf-aud" title="¿Para quién es?" name="audience" options={audienceOptions} selected={selectedAudience} />
        <Step n={2} id="gf-occ" title="¿Qué celebran?" name="occasion" options={occasionOptions} selected={selectedOccasion} />
        <Step n={3} id="gf-bud" title="¿Cuánto quieres gastar?" name="budget" options={budgetOptions} selected={selectedBudget} />
      </div>

      <div class="mt-5 flex flex-col gap-4 border-t-2 border-dashed border-ink/10 pt-4 lg:flex-row lg:items-center">
        <div class="flex flex-1 flex-wrap items-center gap-x-5 gap-y-3">
          <label class="relative block min-w-[13rem] flex-1">
            <span class="sr-only">Busca por regalo, marca o código de video</span>
            <Icon name="search" class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
            <input
              type="search"
              name="q"
              value={q}
              enterkeyhint="search"
              placeholder="Busca por regalo, marca o #código de video..."
              class="h-11 w-full rounded-xl border-2 border-ink/15 bg-white pl-9 pr-3 text-sm font-semibold text-ink placeholder:font-medium placeholder:text-ink-300 focus:border-ink focus:outline-none"
            />
          </label>
          <label class="toggle">
            <input type="checkbox" name="full" value="1" checked={onlyFull} />
            <span class="track"></span>
            <Icon name="bolt" class="h-4 w-4 text-mint-600" /> Envío Full
          </label>
          <label class="toggle">
            <input type="checkbox" name="deals" value="1" checked={onlyDeals} />
            <span class="track"></span>
            <Icon name="flame" class="h-4 w-4 text-coral-500" /> Solo ofertas
          </label>
        </div>
        <button type="submit" class="btn btn-coral btn-lg w-full lg:w-auto">
          <span data-finder-count>Ver regalos recomendados</span>
          <Icon name="arrowRight" class="h-5 w-5" strokeWidth={2.4} />
        </button>
      </div>
      <div data-finder-code-match hidden class="mt-3 rounded-2xl border-2 border-ink bg-sun-50 p-3 shadow-pop-xs"></div>
    </form>
  );
}
