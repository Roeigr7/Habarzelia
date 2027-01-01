// The two round buttons in the footer: light/dark design, and the accessibility panel (text size, film captions, marked links, stopping motion).
// Both choices are remembered. head.html puts the classes on <html> before the first paint, so a saved choice never flashes.
import { t } from './lang.js';
const html = document.documentElement;
const save = (k, v) => { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) { /* private mode: not remembered */ } };
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

export const isLight = () => html.classList.contains('light');
// colours that scripts write themselves (the hero letters) follow the theme by listening here
export const onTheme = (fn) => document.addEventListener('hb:theme', fn);

export function initTheme() {
  const btn = document.querySelector('[data-theme]');
  if (btn) {
    const paint = () => {
      const name = isLight() ? t('מעבר לעיצוב כהה', 'Switch to the dark design') : t('מעבר לעיצוב בהיר', 'Switch to the light design');
      btn.setAttribute('aria-label', name); btn.title = name;
      document.querySelector('meta[name="theme-color"]').content = isLight() ? '#f3f4f5' : '#1c1d1f';
    };
    paint();
    btn.addEventListener('click', () => {
      const flip = () => {
        html.classList.toggle('light');
        save('hb-theme', isLight() && 'light');
        paint();
        document.dispatchEvent(new CustomEvent('hb:theme'));
      };
      if (document.startViewTransition && !still) document.startViewTransition(flip); else flip();
    });
  }

  const open = document.querySelectorAll('[data-a11y]'); // the footer button, and the one the keyboard meets at the top of the page
  const pop = document.getElementById('a11y-pop');
  if (!open.length || !pop) return;
  const sizes = [...pop.querySelectorAll('[data-size]')];
  const flags = [...pop.querySelectorAll('[data-flag]')]; // caps: words on the opening film; links: marked links
  const paint = () => {
    const cur = html.classList.contains('txt-2') ? '2' : html.classList.contains('txt-1') ? '1' : '0';
    sizes.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.size === cur)));
    flags.forEach((b) => b.setAttribute('aria-checked', String(html.classList.contains(`${b.dataset.flag}-on`))));
  };
  const changed = () => document.dispatchEvent(new CustomEvent('hb:a11y')); // the pause buttons on the films follow (motion-switch.js)
  paint();
  sizes.forEach((b) => b.addEventListener('click', () => {
    html.classList.remove('txt-1', 'txt-2');
    if (b.dataset.size !== '0') html.classList.add(`txt-${b.dataset.size}`);
    save('hb-text', b.dataset.size !== '0' && b.dataset.size);
    paint();
    changed();
    dispatchEvent(new Event('resize'));
  }));
  flags.forEach((b) => b.addEventListener('click', () => { save(`hb-${b.dataset.flag}`, html.classList.toggle(`${b.dataset.flag}-on`) && '1'); paint(); changed(); }));
  open.forEach((b) => b.addEventListener('click', () => pop.showModal()));
  pop.addEventListener('click', (e) => { if (e.target === pop || e.target.closest('[data-close]')) pop.close(); });
}
