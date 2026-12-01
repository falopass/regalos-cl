import { BUDGET_TIERS } from '../db/taxonomy';
import { Icon } from './Icon';
import { budgetVisual, TONES } from './theme';

export function BudgetStrip({ counts }: { counts: Record<string, number> }) {
  return (
    <div class="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
      {BUDGET_TIERS.map((tier, i) => {
        const count = counts[tier.slug] || 0;
        const tone = TONES[budgetVisual(tier.slug).tone];
        return (
          <a
            key={tier.slug}
            href={`/hasta/${tier.slug}`}
            data-reveal
            style={`--d:${i * 60}ms`}
            class={`price-tag ${tone.solid} ${i === BUDGET_TIERS.length - 1 ? 'col-span-2 lg:col-span-1' : ''}`}
          >
            <div>
              <span class="text-[11px] font-extrabold uppercase tracking-[0.14em] opacity-80">
                {tier.maxClp === null ? 'Más de' : 'Hasta'}
              </span>
              <div class="tnum mt-1 font-display text-[1.9rem] font-extrabold leading-none tracking-tight sm:text-[2.25rem]">
                {tier.maxClp === null ? '$60.000' : tier.shortLabel}
              </div>
              <p class="mt-1.5 text-xs font-semibold opacity-90">{tier.subtitle}</p>
            </div>
            <div class="mt-4 flex items-center justify-between">
              <span class="tnum rounded-full border-2 border-ink bg-white px-2.5 py-0.5 text-[11px] font-extrabold text-ink">
                <span data-countup={count}>{count}</span> ideas
              </span>
              <span class="tag-arrow grid h-8 w-8 place-items-center rounded-full border-2 border-ink bg-white text-ink">
                <Icon name="arrowRight" class="h-4 w-4" strokeWidth={2.6} />
              </span>
            </div>
          </a>
        );
      })}
    </div>
  );
}
