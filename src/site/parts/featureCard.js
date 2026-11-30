import { cx, escapeHtml } from '../html.js';
import { icon } from '../icons.js';

/**
 * A card with an optional icon, a title and a sentence. Used by the outcome strip, the outcome
 * pages' proof points and the numbered "Start in three steps".
 * @param {import('../content.js').FeatureCard} card  `href` makes the whole card a link.
 * @param {{ step?: number, level?: 2 | 3 }} [options]  `step` adds a 01/02/03 label; `level` is the title's heading level.
 */
export const featureCard = ({ icon: iconName, title, text, tone, href }, { step, level = 3 } = {}) => {
  const danger = tone === 'danger';
  const heading = href
    ? `<a href="${escapeHtml(href)}" class="text-ink-900 after:absolute after:inset-0 after:rounded-[14px] hover:text-brand">${escapeHtml(title)}</a>`
    : escapeHtml(title);
  return `
        <li class="${cx('rounded-[14px] border p-7', href && 'relative hover:border-brand', danger ? 'border-danger/25 bg-danger-surface' : 'border-ink-200 bg-white')}">
          ${step ? `<span class="font-mono text-sm font-semibold text-brand">${String(step).padStart(2, '0')}</span>` : ''}
          ${iconName ? `<span class="${cx('mb-4 flex size-10 items-center justify-center rounded-button', step && 'mt-3', danger ? 'bg-danger/10 text-danger' : 'bg-brand-tint text-brand')}">${icon(iconName)}</span>` : ''}
          <h${level} class="text-[19px] font-extrabold tracking-[-0.01em] text-ink-900">${heading}</h${level}>
          <p class="mt-2 text-[16px] leading-relaxed text-ink-600">${escapeHtml(text)}</p>
        </li>`;
};
