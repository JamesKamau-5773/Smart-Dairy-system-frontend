import { each, escapeHtml } from '../html.js';
import { buttonClass } from '../parts/button.js';
import { brandLogo } from '../parts/logo.js';

const TEXT_LINK = 'inline-flex min-h-11 items-center text-[15px] font-semibold text-ink-700 hover:text-brand';

// The same page in another language, named in that language (WAI: lang and hreflang on the link).
const languageLink = ({ label, href, lang, hreflang }) => `
      <a href="${escapeHtml(href)}" hreflang="${escapeHtml(hreflang)}" lang="${escapeHtml(lang)}" data-locale-switch="${escapeHtml(lang)}" class="${TEXT_LINK}">${escapeHtml(label)}</a>`;

/**
 * Logo (links home) on the left, section links in the middle, then the other language, log in
 * and the primary action on the right. On phones the links drop to a second row.
 * @param {ReturnType<typeof import('../content.js').pageContent>['header']} props
 */
export const siteHeader = ({ home, homeLabel, navLabel, links, languages = [], login, start }) => `
<header class="border-b border-ink-200 bg-white">
  <div class="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-x-4 gap-y-1 px-6 py-3.5">
    <a href="${escapeHtml(home)}" aria-label="${escapeHtml(homeLabel)}" class="flex min-h-11 items-center">
      ${brandLogo({ variant: 'horizontal', size: 40, loading: 'eager' })}
    </a>
    <nav aria-label="${escapeHtml(navLabel)}" class="order-last w-full md:order-none md:w-auto">
      <ul class="flex flex-wrap gap-x-7 text-[15px] font-semibold">${each(links, (link) => `
        <li><a href="${escapeHtml(link.href)}" class="inline-flex min-h-11 items-center text-ink-700 hover:text-brand">${escapeHtml(link.label)}</a></li>`)}
      </ul>
    </nav>
    <div class="flex items-center gap-5">${each(languages, languageLink)}
      <a href="${escapeHtml(login.href)}" class="${TEXT_LINK}">${escapeHtml(login.label)}</a>
      <a href="${escapeHtml(start.href)}" class="${buttonClass({ size: 'md' })}">${escapeHtml(start.label)}</a>
    </div>
  </div>
</header>`;
