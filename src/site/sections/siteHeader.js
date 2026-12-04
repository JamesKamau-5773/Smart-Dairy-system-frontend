import { cx, each, escapeHtml, externalRel } from '../html.js';
import { buttonClass } from '../parts/button.js';
import { brandLogo } from '../parts/logo.js';

const TEXT_LINK = 'inline-flex min-h-11 items-center text-[15px] font-semibold text-ink-700 hover:text-brand';

// The phone menu's panel; the Menu button controls it (landing.js, siteMenu.js).
export const SITE_MENU_ID = 'site-menu';

// The same page in another language, named in that language (WAI: lang and hreflang on the link).
const languageLink = ({ label, href, lang, hreflang }, className) => `
      <a href="${escapeHtml(href)}" hreflang="${escapeHtml(hreflang)}" lang="${escapeHtml(lang)}" data-locale-switch="${escapeHtml(lang)}" class="${cx(TEXT_LINK, className)}">${escapeHtml(label)}</a>`;

// The section links, in the desktop row and in the phone menu.
const navList = (links, { listClass, linkClass }) => `
      <ul class="${listClass}">${each(links, (link) => `
        <li><a href="${escapeHtml(link.href)}" class="${linkClass}">${escapeHtml(link.label)}</a></li>`)}
      </ul>`;

/**
 * Below md: the section links, the primary action, phone and WhatsApp (the top bar is hidden
 * there), then the other language. Opened by the header's Menu button.
 */
const phoneMenu = ({ navLabel, links, languages, start, contact }) => `
  <div id="${SITE_MENU_ID}" data-site-menu hidden class="absolute inset-x-0 top-full z-40 max-h-[calc(100dvh-4rem)] overflow-y-auto border-b border-ink-200 bg-white md:hidden">
    <div class="mx-auto max-w-[1200px] px-6 pb-6 pt-2">
      <nav aria-label="${escapeHtml(navLabel)}">${navList(links, {
        listClass: 'flex flex-col text-[17px] font-semibold',
        linkClass: 'flex min-h-12 items-center border-b border-ink-200 text-ink-700 hover:text-brand',
      })}
      </nav>
      <a href="${escapeHtml(start.href)}" class="${buttonClass({ className: 'mt-5 w-full' })}">${escapeHtml(start.label)}</a>
      <p class="mt-4 flex flex-col">
        <a href="${escapeHtml(contact.phone.href)}" class="${TEXT_LINK} gap-2">${escapeHtml(contact.phone.label)} <span class="font-mono">${escapeHtml(contact.phone.value)}</span></a>
        <a href="${escapeHtml(contact.whatsapp.href)}"${externalRel(contact.whatsapp.href)} class="${TEXT_LINK}">${escapeHtml(contact.whatsapp.label)}</a>${each(languages, (language) => languageLink(language))}
      </p>
    </div>
  </div>`;

/**
 * Logo (links home) on the left, section links in the middle, then the other language, log in
 * and the primary action on the right. Below md: one row of logo, log in and a Menu button that
 * opens the phone menu with the rest.
 * @param {ReturnType<typeof import('../content.js').pageContent>['header']} props
 */
export const siteHeader = ({ home, homeLabel, navLabel, links, languages = [], login, start, menu, contact }) => `
<header class="relative border-b border-ink-200 bg-white" data-site-header>
  <div class="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-x-4 gap-y-1 px-6 py-2.5 md:py-3.5">
    <a href="${escapeHtml(home)}" aria-label="${escapeHtml(homeLabel)}" class="flex min-h-11 items-center">
      ${brandLogo({ variant: 'horizontal', size: 40, loading: 'eager' })}
    </a>
    <nav aria-label="${escapeHtml(navLabel)}" class="hidden md:block">${navList(links, {
      listClass: 'flex flex-wrap gap-x-7 text-[15px] font-semibold',
      linkClass: 'inline-flex min-h-11 items-center text-ink-700 hover:text-brand',
    })}
    </nav>
    <div class="flex items-center gap-5">${each(languages, (language) => languageLink(language, 'hidden md:inline-flex'))}
      <a href="${escapeHtml(login.href)}" class="${TEXT_LINK}">${escapeHtml(login.label)}</a>
      <a href="${escapeHtml(start.href)}" class="${buttonClass({ size: 'md', className: 'hidden md:inline-flex' })}">${escapeHtml(start.label)}</a>
      <button type="button" data-menu-toggle aria-expanded="false" aria-controls="${SITE_MENU_ID}" class="${buttonClass({ variant: 'light', size: 'md', className: 'md:hidden' })}">${escapeHtml(menu)}</button>
    </div>
  </div>${phoneMenu({ navLabel, links, languages, start, contact })}
</header>`;
