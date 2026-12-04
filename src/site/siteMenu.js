// The phone header's Menu button (WAI-ARIA disclosure): opens and closes the menu panel under the
// header (sections/siteHeader.js). Without this script the panel shows open, see landing.css.

const SCROLL_LOCK = 'overflow-hidden';

/**
 * Opening moves focus to the menu's first link and locks the page's scroll; Esc, the button again,
 * a tap outside the header or on a link close it, and focus returns to the button (except after a
 * tap elsewhere). Widening past the phone layout, where the button is hidden, closes it too.
 */
export function initSiteMenu(root = document, view = root.defaultView ?? globalThis.window) {
  const toggle = root.querySelector('[data-menu-toggle]');
  const panel = toggle && root.getElementById(toggle.getAttribute('aria-controls'));
  if (!panel) return;
  const header = toggle.closest('[data-site-header]') ?? panel.parentElement;

  const isOpen = () => toggle.getAttribute('aria-expanded') === 'true';

  const setOpen = (open, { returnFocus = true } = {}) => {
    toggle.setAttribute('aria-expanded', String(open));
    panel.hidden = !open;
    root.body.classList.toggle(SCROLL_LOCK, open);
    if (open) panel.querySelector('a, button')?.focus();
    else if (returnFocus) toggle.focus();
  };

  toggle.addEventListener('click', () => setOpen(!isOpen()));
  panel.addEventListener('click', (event) => {
    if (event.target.closest?.('a')) setOpen(false, { returnFocus: false });
  });
  root.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && isOpen()) setOpen(false);
  });
  root.addEventListener('click', (event) => {
    if (isOpen() && !header.contains(event.target)) setOpen(false, { returnFocus: false });
  });
  view?.addEventListener('resize', () => {
    if (isOpen() && view.getComputedStyle(toggle).display === 'none') setOpen(false, { returnFocus: false });
  });
}
