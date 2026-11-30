import { each, escapeHtml } from '../html.js';
import { linkButton } from '../parts/button.js';

/**
 * The pricing page: headline and lead, one card per herd size, the terms and call to action,
 * and the founding offer while it is open. Every figure arrives formatted (content.js).
 * @param {{ h1: string, lead: string }} meta
 * @param {NonNullable<ReturnType<typeof import('../content.js').pageContent>['pricing']>} pricing
 */
export const pricingPage = ({ h1, lead }, { tiers, terms, founding, start }) => `
<section aria-labelledby="page-title" class="border-b border-ink-200 bg-white">
  <div class="mx-auto max-w-3xl px-6 py-[72px] md:py-24">
    <h1 id="page-title" class="m-0 text-[clamp(2rem,5.5vw,2.75rem)] font-extrabold leading-[1.1] tracking-[-0.03em] text-ink-900">${escapeHtml(h1)}</h1>
    <p class="mt-4 text-[17px] leading-relaxed text-ink-600">${escapeHtml(lead)}</p>
  </div>
</section>
<div class="border-b border-ink-200 bg-ground">
  <div class="mx-auto max-w-[1200px] px-6 py-[56px] md:py-[72px]">
    <ul class="grid gap-6 md:grid-cols-3">${each(tiers, (tier) => `
      <li class="flex flex-col gap-2 rounded-[14px] border border-ink-200 bg-white p-7" data-tier="${escapeHtml(tier.id)}">
        <h2 class="text-[19px] font-extrabold tracking-[-0.01em] text-ink-900">${escapeHtml(tier.name)}</h2>
        <p class="text-[15px] text-ink-600">${escapeHtml(tier.animals)}</p>
        <p class="mt-3 text-[22px] font-extrabold text-ink-900">${escapeHtml(tier.monthly)}</p>
        <p class="text-[16px] leading-relaxed text-ink-700">${escapeHtml(tier.yearly)}</p>
        <p class="text-[16px] leading-relaxed text-ink-600">${escapeHtml(tier.perDay)}</p>
      </li>`)}
    </ul>
    <p class="mt-8 max-w-3xl text-[17px] leading-relaxed text-ink-700">${escapeHtml(terms)}</p>
    <div class="mt-8">${linkButton(start)}</div>${founding ? `
    <div class="mt-10 max-w-3xl rounded-[14px] border border-ink-200 bg-white p-7">
      <h2 class="text-[19px] font-extrabold tracking-[-0.01em] text-ink-900">${escapeHtml(founding.title)}</h2>
      <p class="mt-2 text-[16px] leading-relaxed text-ink-700">${escapeHtml(founding.text)}</p>
    </div>` : ''}
  </div>
</div>`;
