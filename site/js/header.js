// The menu: opening, closing and the keyboard. When the bar, the bottom panel and the WhatsApp button move is decided in nav.js alone.
import { startNav } from './nav.js';

export function initHeader() {
  const bar = document.querySelector('.site-header');
  if (!bar) return;
  const btn = bar.querySelector('.menu-btn');
  const list = bar.querySelector('.nav-list');
  const isOpen = () => btn.getAttribute('aria-expanded') === 'true';
  startNav();

  const close = () => { btn.setAttribute('aria-expanded', 'false'); list.classList.remove('is-open'); document.documentElement.classList.remove('nv-menu'); };
  btn.addEventListener('click', () => {
    if (isOpen()) { close(); return; }
    btn.setAttribute('aria-expanded', 'true');
    list.classList.add('is-open');
    document.documentElement.classList.add('nv-menu'); // the page behind doesn't scroll (main.css)
  });
  // the window grew into the wide layout, where there is no menu to close: do not stay "open"
  matchMedia('(min-width:1061px)').addEventListener('change', (e) => { if (e.matches && isOpen()) close(); });
  list.addEventListener('click', (e) => { if (e.target.closest('a')) close(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && isOpen()) { close(); btn.focus(); } });
  // tabbing past the last link closes the menu, so the focus never moves on behind it
  btn.closest('nav').addEventListener('focusout', (e) => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) close(); });
  // older iPhones scroll the page behind in spite of overflow:hidden, so the finger is stopped too (unless very large text made the menu itself taller than the screen)
  const still = (e) => { if (isOpen() && list.scrollHeight <= list.clientHeight + 1) e.preventDefault(); };
  bar.addEventListener('touchmove', still, { passive: false });
  bar.addEventListener('wheel', still, { passive: false });
}
