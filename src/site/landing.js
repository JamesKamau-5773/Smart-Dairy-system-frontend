// The public pages' only script: the phone menu, feature tabs, the page's action buttons, the remembered language,
// analytics and the signup source.
import { captureSignupSource } from '../lib/signupSource.js';
import { startWebAnalytics } from '../lib/webAnalytics.js';
import { LOCALE_STORAGE_KEY } from '../i18n/localeStorageKey.js';
import { APP_PATHS, DEFAULT_LOCALE, LOCALES } from './config.js';
import { initSiteMenu } from './siteMenu.js';

// App showcase tabs (WAI-ARIA tabs pattern with automatic activation).
// Without this script every panel stays visible, see landing.css.
export function initShowcaseTabs(root = document) {
  const tablist = root.querySelector('[data-showcase-tabs]');
  if (!tablist) return;

  const tabs = [...tablist.querySelectorAll('[role="tab"]')];
  const panelFor = (tab) => root.getElementById(tab.getAttribute('aria-controls'));

  const select = (selected, { focus = false } = {}) => {
    tabs.forEach((tab) => {
      const isSelected = tab === selected;
      tab.setAttribute('aria-selected', String(isSelected));
      tab.tabIndex = isSelected ? 0 : -1;
      panelFor(tab)?.toggleAttribute('data-active', isSelected);
    });
    if (focus) selected.focus();
  };

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => select(tab));
    tab.addEventListener('keydown', (event) => {
      const last = tabs.length - 1;
      const target = {
        ArrowRight: index === last ? 0 : index + 1,
        ArrowLeft: index === 0 ? last : index - 1,
        Home: 0,
        End: last,
      }[event.key];
      if (target === undefined) return;
      event.preventDefault();
      select(tabs[target], { focus: true });
    });
  });
}

// The app route that starts a demo session. This static page has no API client or session, so
// the app does the sign-in and shows its progress, failures and rate limits.
export const DEMO_PATH = APP_PATHS.demo;

/**
 * "Launch live demo": marks the clicked button busy (so a second tap doesn't queue another
 * start) and opens the app's demo route.
 * @param {Event} event
 * @param {(url: string) => void} [go] For tests; defaults to a full page navigation.
 */
export function startDemo(event, go = (url) => window.location.assign(url)) {
  const button = event?.target?.closest?.('[data-action]');
  if (button) {
    button.disabled = true;
    button.setAttribute('aria-busy', 'true');
  }
  go(DEMO_PATH);
}

/** Click handlers for <button data-action="name">, keyed by name. */
export const ACTIONS = {
  demo: (event) => startDemo(event),
};

// Coming back with the browser's Back button can restore this page as it was left, busy button
// included; make the demo buttons usable again.
export function resetBusyActions(root = document) {
  root.querySelectorAll('[data-action][aria-busy="true"]').forEach((button) => {
    button.disabled = false;
    button.removeAttribute('aria-busy');
  });
}

/** Routes clicks on [data-action] buttons to their handler. */
export function initActions(root = document, actions = ACTIONS) {
  root.addEventListener('click', (event) => {
    const button = event.target.closest?.('[data-action]');
    if (!button) return;
    actions[button.dataset.action]?.(event);
  });
}

/** The language code ("en", "sw") of a page's <html lang>, or null. */
const pageLocale = (root) => Object.keys(LOCALES).find((code) => LOCALES[code].htmlLang === root.documentElement.lang) ?? null;

/** Remembers a language for the app on this device (blocked storage: not remembered). */
export function rememberLocale(locale, storage = globalThis.localStorage) {
  try {
    storage?.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // Private mode or blocked storage.
  }
}

/**
 * Keeps the app's language in step with the public pages: reading a page in another language
 * than the default remembers it, and so does choosing a language in the header, so the header's call
 * to action opens the app in the language the visitor was reading. An English page alone changes nothing,
 * so an app user who chose Kiswahili keeps it.
 */
export function initLocaleMemory(root = document, storage = globalThis.localStorage) {
  const locale = pageLocale(root);
  if (locale && locale !== DEFAULT_LOCALE) rememberLocale(locale, storage);
  root.addEventListener('click', (event) => {
    const link = event.target.closest?.('[data-locale-switch]');
    if (link) rememberLocale(link.dataset.localeSwitch, storage);
  });
}

initSiteMenu();
initShowcaseTabs();
initActions();
initLocaleMemory();
captureSignupSource();
startWebAnalytics();
window.addEventListener('pageshow', (event) => {
  if (event.persisted) resetBusyActions();
});
