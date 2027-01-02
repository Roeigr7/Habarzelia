// The menu drawer: opening, closing and the keyboard. When the bar, the bottom panel and the WhatsApp button move is decided in nav.js alone.
import { startNav } from './nav.js';

export function initHeader() {
  const bar = document.querySelector('.site-header');
  if (!bar) return;
  const btn = bar.querySelector('.menu-btn');
  const list = bar.querySelector('.nav-list');
  const isOpen = () => btn.getAttribute('aria-expanded') === 'true';
  startNav();

  const close = () => { btn.setAttribute('aria-expanded', 'false'); list.classList.remove('is-open'); };
  btn.addEventListener('click', () => {
    if (isOpen()) { close(); return; }
    btn.setAttribute('aria-expanded', 'true');
    list.classList.add('is-open');
  });
  // the window grew into the wide layout, where there is no menu to close: do not stay "open"
  matchMedia('(min-width:1061px)').addEventListener('change', (e) => { if (e.matches && isOpen()) close(); });
  list.addEventListener('click', (e) => { if (e.target.closest('a')) close(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && isOpen()) { close(); btn.focus(); } });
  // tabbing past the last link closes the menu, so the focus never moves on behind it
  btn.closest('nav').addEventListener('focusout', (e) => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) close(); });
  // a press anywhere outside the drawer closes it: on the dimmed page, or on the empty part of the bar above it
  bar.addEventListener('click', (e) => { if (isOpen() && !e.target.closest('.nav-list, a, button')) close(); });
  // the page behind the drawer stays where it was (the lock itself is in main.css; iPhones before iOS 16 need this too). A drawer taller than the screen scrolls inside
  const still = (e) => { if (isOpen() && !(list.contains(e.target) && list.scrollHeight > list.clientHeight + 1)) e.preventDefault(); };
  bar.addEventListener('touchmove', still, { passive: false });
  bar.addEventListener('wheel', still, { passive: false });
}
