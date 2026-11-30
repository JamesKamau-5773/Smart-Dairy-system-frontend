import { each, escapeHtml } from '../html.js';
import { linkButton } from '../parts/button.js';
import { featureCard } from '../parts/featureCard.js';
import { sectionHeading } from '../parts/sectionHeading.js';

/**
 * A content page in the landing page's type scale: the heading, lead and call to action, then
 * either `points` (an outcome page's three proof points, as cards) or `sections` (a heading and
 * paragraphs each). Text comes from copy/pages.<locale>.js: an empty `lead` or `body` renders
 * nothing, so a draft shows only its outline.
 * @param {{ h1: string, lead?: string, points?: Array<{ title: string, text: string }>, sections?: Array<{ heading: string, body: string[] }> }} meta
 * @param {{ start?: import('../content.js').Link }} [options]  `start`: the primary call to action, shown under a written lead.
 */
export const contentPage = ({ h1, lead, points = [], sections = [] }, { start } = {}) => `
<section aria-labelledby="page-title" class="border-b border-ink-200 bg-white">
  <div class="mx-auto max-w-3xl px-6 py-[72px] md:py-24">
    <h1 id="page-title" class="m-0 text-[clamp(2rem,5.5vw,2.75rem)] font-extrabold leading-[1.1] tracking-[-0.03em] text-ink-900">${escapeHtml(h1)}</h1>${lead ? `
    <p class="mt-4 text-[17px] leading-relaxed text-ink-600">${escapeHtml(lead)}</p>${start ? `
    <div class="mt-8">${linkButton(start)}</div>` : ''}` : ''}
  </div>
</section>${points.length > 0 ? `
<div class="border-b border-ink-200 bg-ground">
  <ul class="mx-auto grid max-w-[1200px] gap-6 px-6 py-[56px] md:grid-cols-3 md:py-[72px]">${each(points, (point) => featureCard(point, { level: 2 }))}
  </ul>
</div>` : ''}${each(sections, ({ heading, body }, index) => `
<section aria-labelledby="section-${index + 1}" class="border-b border-ink-200 ${index % 2 === 0 ? 'bg-ground' : 'bg-white'}">
  <div class="mx-auto max-w-3xl px-6 py-[56px] md:py-[72px]">
    ${sectionHeading({ id: `section-${index + 1}`, title: heading })}${each(body, (paragraph) => `
    <p class="mt-4 text-[17px] leading-relaxed text-ink-700">${escapeHtml(paragraph)}</p>`)}
  </div>
</section>`)}`;
