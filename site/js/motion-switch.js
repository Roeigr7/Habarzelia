// One switch for everything that moves by itself (WCAG 2.2.2): the opening film, the embers, the film band, the grid clip, the contact fire
// and the endless CSS animations. It puts .motion-off on <html>, tells the scripts with a 'hb:motion' event.
// 12-31 Roei: visitors see no pause buttons over the films or the fire. Only in accessibility mode, when at least one option in the
// accessibility menu is on (MODE below, the same list in main.css at "accessibility mode"), do the buttons appear.
// The switch in the menu is remembered between visits (.motion-stop). A button on a film holds for this visit and goes when the mode ends.
// Every endless animation added to the site must join it: CSS ones in the .motion-off rule of main.css, scripts by listening to the event.
import { t } from './lang.js';
const KEY = 'hb-motion-stop', VISIT = 'hb-motion-visit';
const MODE = '.txt-1, .txt-2, .caps-on, .links-on, .motion-stop';
const html = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
let visit = null; // 'off' or 'on': the last press on a film button, stronger than the menu's switch
const set = () => html.classList.toggle('motion-off', visit ? visit === 'off' : html.classList.contains('motion-stop'));
const keepVisit = (v) => { visit = v; try { if (v) sessionStorage.setItem(VISIT, v); else sessionStorage.removeItem(VISIT); } catch (e) { /* ignore */ } };
try {
  localStorage.removeItem('hb-motion-off'); // the old memory, where one press on a film stopped every film for good
  html.classList.toggle('motion-stop', localStorage.getItem(KEY) === '1');
  if (html.matches(MODE)) visit = sessionStorage.getItem(VISIT);
} catch (e) { /* private mode: not remembered */ }
set();

export const motionOff = () => html.classList.contains('motion-off');
export const onMotion = (fn) => document.addEventListener('hb:motion', () => fn(motionOff()));

const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path class="ico-pause" d="M6 4.5h4v15H6zM14 4.5h4v15h-4z"/><path class="ico-go" d="M7 4l13 8-13 8z"/></svg>';

export function initMotionSwitch() {
  const sw = document.querySelector('#a11y-pop [data-motion]');
  // with reduced motion nothing moves by itself, so there is nothing to stop
  if (reduced) { if (sw) sw.hidden = true; document.querySelector('#a11y-pop [data-motion-note]')?.remove(); return; }
  const icons = [];
  const paint = () => {
    sw?.setAttribute('aria-checked', String(html.classList.contains('motion-stop')));
    icons.forEach((b) => b.setAttribute('aria-label', motionOff() ? t('הפעלת הסרטונים והאנימציות', 'Play videos and animations') : t('השהיית הסרטונים והאנימציות', 'Pause videos and animations')));
  };
  const apply = () => {
    const was = motionOff();
    set(); paint();
    if (was !== motionOff()) document.dispatchEvent(new CustomEvent('hb:motion'));
  };
  const add = (parent, cls) => {
    const bar = document.createElement('div');
    bar.className = cls;
    bar.innerHTML = `<button type="button" data-motion="icon">${ICON}</button>`;
    parent.prepend(bar); // first in its section, so the keyboard meets it before the moving part
    icons.push(bar.firstChild);
    bar.firstChild.addEventListener('click', () => { keepVisit(motionOff() ? 'on' : 'off'); apply(); });
  };
  // the bar in the banner also holds the sound button and the captions (banner-film.js); it is there from the start so the title doesn't move when they come
  const hero = document.querySelector('.hero:not(.page-hero) .hero__inner, .page-hero[data-film] .wrap');
  if (hero) add(hero, 'hero__film-ctl');
  document.querySelectorAll('.clip__frame, .contact').forEach((s) => { if (s.querySelector('.clip__video, .contact-fire')) add(s, 'motion-ctl'); });
  paint();
  // the last option was turned off: the buttons go, and so does what was pressed on them
  document.addEventListener('hb:a11y', () => { if (visit && !html.matches(MODE)) { keepVisit(null); apply(); } });
  sw?.addEventListener('click', () => {
    const stop = html.classList.toggle('motion-stop');
    try { if (stop) localStorage.setItem(KEY, '1'); else localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
    keepVisit(null);
    apply();
  });
}
