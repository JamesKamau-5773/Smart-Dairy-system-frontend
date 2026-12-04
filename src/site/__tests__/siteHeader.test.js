import { beforeEach, describe, expect, it } from 'vitest';
import { pageContent } from '../content.js';
import { allVersions } from '../pages.js';
import { renderPage } from '../renderPage.js';
import { SITE_MENU_ID, siteHeader } from '../sections/siteHeader.js';
import { initSiteMenu } from '../siteMenu.js';

const { header: HEADER, topBar: TOP_BAR } = pageContent(allVersions()[0].page, 'en');

const $ = (selector) => document.querySelector(selector);
const toggle = () => $('[data-menu-toggle]');
const menu = () => document.getElementById(SITE_MENU_ID);
const classes = (element) => element.className.split(/\s+/);
const press = (key) => document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));

describe('site header', () => {
  beforeEach(() => {
    document.body.innerHTML = siteHeader(HEADER);
  });

  it('keeps one phone row: the logo, Log in and a Menu button, with the call to action and links from md up', () => {
    const row = $('header > div');
    const visibleOnPhones = [...row.querySelectorAll('a, button')].filter((element) => !classes(element).includes('hidden') && !element.closest('.hidden'));

    expect(visibleOnPhones.map((element) => element.getAttribute('aria-label') ?? element.textContent)).toEqual([HEADER.homeLabel, 'Log in', 'Menu']);
    expect(classes(toggle())).toContain('md:hidden');
    expect(toggle().getAttribute('aria-controls')).toBe(SITE_MENU_ID);
    expect(toggle().getAttribute('aria-expanded')).toBe('false');
  });

  it('keeps the desktop row: section links, log in and the call to action', () => {
    const nav = $('header > div > nav');
    expect(classes(nav)).toEqual(['hidden', 'md:block']);
    expect([...nav.querySelectorAll('a')].map((link) => [link.textContent, link.getAttribute('href')])).toEqual(HEADER.links.map((link) => [link.label, link.href]));
    const start = [...$('header > div').querySelectorAll('a')].find((link) => link.textContent === HEADER.start.label);
    expect(start.getAttribute('href')).toBe(HEADER.start.href);
    expect(classes(start)).toEqual(expect.arrayContaining(['hidden', 'md:inline-flex']));
  });

  it('puts the section links, the call to action, phone and WhatsApp in the menu', () => {
    const links = [...menu().querySelectorAll('a')].map((link) => [link.textContent.replace(/\s+/g, ' ').trim(), link.getAttribute('href')]);

    expect(links).toEqual([
      ...HEADER.links.map((link) => [link.label, link.href]),
      [HEADER.start.label, HEADER.start.href],
      [`${HEADER.contact.phone.label} ${HEADER.contact.phone.value}`, HEADER.contact.phone.href],
      [HEADER.contact.whatsapp.label, HEADER.contact.whatsapp.href],
    ]);
    // The same phone and WhatsApp links as the desktop top bar.
    expect(HEADER.contact).toEqual({ phone: TOP_BAR.phone, whatsapp: TOP_BAR.whatsapp });
    expect(classes(menu())).toContain('md:hidden');
    expect(menu().hidden).toBe(true);
  });
});

describe('phone menu', () => {
  beforeEach(() => {
    document.body.className = '';
    document.body.innerHTML = siteHeader(HEADER);
    initSiteMenu();
  });

  it('opens: aria-expanded, focus on its first link and the page scroll locked', () => {
    toggle().click();

    expect(toggle().getAttribute('aria-expanded')).toBe('true');
    expect(menu().hidden).toBe(false);
    expect(document.activeElement).toBe(menu().querySelector('a'));
    expect(document.body.classList.contains('overflow-hidden')).toBe(true);
  });

  it('closes on Esc and on the button again, focus back on the button', () => {
    toggle().click();
    press('Escape');

    expect(toggle().getAttribute('aria-expanded')).toBe('false');
    expect(menu().hidden).toBe(true);
    expect(document.activeElement).toBe(toggle());
    expect(document.body.classList.contains('overflow-hidden')).toBe(false);

    toggle().click();
    toggle().click();
    expect(toggle().getAttribute('aria-expanded')).toBe('false');
  });

  it('closes when a link in it is tapped', () => {
    toggle().click();
    menu().querySelector('a').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));

    expect(toggle().getAttribute('aria-expanded')).toBe('false');
    expect(menu().hidden).toBe(true);
    expect(document.body.classList.contains('overflow-hidden')).toBe(false);
  });

  it('closes on a tap outside the header', () => {
    document.body.insertAdjacentHTML('beforeend', '<main id="main"><p>Hero</p></main>');
    toggle().click();
    $('main p').click();

    expect(menu().hidden).toBe(true);
  });
});

describe('every public page', () => {
  it.each(allVersions().map(({ page, locale }) => [page.id, locale, page]))('%s (%s) renders the header with its menu, the top bar from md up only', (_id, locale, page) => {
    document.body.innerHTML = renderPage(pageContent(page, locale), { year: 2026 });

    expect(document.querySelectorAll('header [data-menu-toggle]')).toHaveLength(1);
    expect(menu().querySelectorAll('nav a').length).toBeGreaterThan(0);
    expect(classes(document.querySelector('.bg-navy'))).toEqual(expect.arrayContaining(['hidden', 'md:block']));
  });
});
