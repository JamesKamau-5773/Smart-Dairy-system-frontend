import { each } from '../html.js';
import { featureCard } from '../parts/featureCard.js';

/**
 * The outcome strip under the hero (#features): six cards, each linking to its outcome page.
 * No section heading of its own: each card's title is an h2 under the page's h1.
 * @param {import('../content.js').FeatureCard[]} items
 */
export const outcomes = (items) => `
<section id="features" class="border-b border-ink-200 bg-ground">
  <ul class="mx-auto grid max-w-[1200px] gap-6 px-6 py-[72px] sm:grid-cols-2 md:py-24 lg:grid-cols-3">${each(items, (item) => featureCard(item, { level: 2 }))}
  </ul>
</section>`;
