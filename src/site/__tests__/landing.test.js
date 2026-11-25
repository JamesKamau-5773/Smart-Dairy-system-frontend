import { beforeEach, describe, expect, it, vi } from 'vitest';
import { pageContent } from '../content.js';
import { ACTIONS, DEMO_PATH, initActions, initLocaleMemory, initShowcaseTabs, rememberLocale, resetBusyActions, startDemo } from '../landing.js';
import { PAGES } from '../pages.js';
import { LOCALE_STORAGE_KEY } from '../../i18n/localeStorageKey.js';
import { demoButton } from '../parts/demoButton.js';
import { showcaseTabs } from '../sections/showcase.js';

const { demo: DEMO_BUTTON, showcase: SHOWCASE } = pageContent(PAGES[0], 'en');

const tabs = () => [...document.querySelectorAll('[role="tab"]')];
const activePanels = () => [...document.querySelectorAll('[data-showcase-panel][data-active]')].map((panel) => panel.id);
const press = (tab, key) => tab.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
const panelId = (index) => `showcase-panel-${SHOWCASE.tabs[index].id}`;

describe('showcase tabs', () => {
  beforeEach(() => {
    document.body.innerHTML = showcaseTabs(SHOWCASE);
    initShowcaseTabs();
  });

  it('shows the panel of the clicked tab only', () => {
    tabs()[2].click();

    expect(activePanels()).toEqual([panelId(2)]);
    expect(tabs().map((tab) => tab.getAttribute('aria-selected'))).toEqual(['false', 'false', 'true', 'false']);
    expect(tabs().map((tab) => tab.tabIndex)).toEqual([-1, -1, 0, -1]);
  });

  it('moves selection and focus with arrow keys, wrapping at the ends', () => {
    press(tabs()[0], 'ArrowLeft');
    expect(document.activeElement).toBe(tabs()[3]);
    expect(activePanels()).toEqual([panelId(3)]);

    press(tabs()[3], 'ArrowRight');
    expect(document.activeElement).toBe(tabs()[0]);
  });

  it('jumps to the first and last tab with Home and End', () => {
    press(tabs()[1], 'End');
    expect(document.activeElement).toBe(tabs()[3]);

    press(tabs()[3], 'Home');
    expect(document.activeElement).toBe(tabs()[0]);
    expect(activePanels()).toEqual([panelId(0)]);
  });
});

describe('action buttons', () => {
  it('calls the handler named by the button, including clicks on its icon', () => {
    const container = document.createElement('div');
    container.innerHTML = demoButton(DEMO_BUTTON, { className: 'btn', withIcon: true });
    const demo = vi.fn();
    initActions(container, { [DEMO_BUTTON.action]: demo });

    container.querySelector('svg').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(demo).toHaveBeenCalledTimes(1);
  });

  it('ignores clicks elsewhere and actions with no handler', () => {
    const container = document.createElement('div');
    container.innerHTML = '<p>text</p><button type="button" data-action="unknown">x</button>';
    const demo = vi.fn();
    initActions(container, { demo });

    container.querySelector('p').click();
    container.querySelector('button').click();
    expect(demo).not.toHaveBeenCalled();
  });
});

describe('Try the live demo', () => {
  const render = () => {
    const container = document.createElement('div');
    container.innerHTML = demoButton(DEMO_BUTTON, { className: 'btn', withIcon: true });
    return container.querySelector('button');
  };

  it('is wired to the demo action', () => {
    expect(ACTIONS[DEMO_BUTTON.action]).toBeTypeOf('function');
  });

  it('marks the button busy and opens the app’s demo route', () => {
    const button = render();
    const go = vi.fn();
    startDemo({ target: button.querySelector('svg') }, go);

    expect(go).toHaveBeenCalledWith(DEMO_PATH);
    expect(DEMO_PATH).toBe('/demo');
    expect(button.disabled).toBe(true);
    expect(button.getAttribute('aria-busy')).toBe('true');
  });

  it('makes the button usable again when the page is restored with Back', () => {
    const button = render();
    startDemo({ target: button }, vi.fn());
    resetBusyActions(button.parentElement);

    expect(button.disabled).toBe(false);
    expect(button.hasAttribute('aria-busy')).toBe(false);
  });
});

describe('remembered language', () => {
  const storage = () => {
    const values = new Map();
    return { values, setItem: (key, value) => values.set(key, value) };
  };
  const page = (lang, body = '') => {
    const doc = document.implementation.createHTMLDocument('');
    doc.documentElement.lang = lang;
    doc.body.innerHTML = body;
    return doc;
  };

  it('remembers Kiswahili for the app when a Kiswahili page is read', () => {
    const store = storage();
    initLocaleMemory(page('sw-KE'), store);
    expect(store.values.get(LOCALE_STORAGE_KEY)).toBe('sw');
  });

  it('leaves an app user\'s choice alone on an English page', () => {
    const store = storage();
    initLocaleMemory(page('en-KE'), store);
    expect(store.values.has(LOCALE_STORAGE_KEY)).toBe(false);
  });

  it('remembers the language chosen in the header', () => {
    const store = storage();
    const doc = page('sw-KE', '<a href="/" data-locale-switch="en">English</a>');
    initLocaleMemory(doc, store);
    doc.querySelector('a').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    expect(store.values.get(LOCALE_STORAGE_KEY)).toBe('en');
  });

  it('carries on when storage is blocked', () => {
    expect(() => rememberLocale('sw', { setItem: () => { throw new Error('blocked'); } })).not.toThrow();
  });
});
