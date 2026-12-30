// One switch for everything that moves by itself (WCAG 2.2.2): the opening film, the embers, the film band, the contact fire and the
// endless CSS animations. It puts .motion-off on <html>, tells the scripts with a 'hb:motion' event and is remembered between visits.
// Every endless animation added to the site must join it: CSS ones in the .motion-off rule of main.css, scripts by listening to the event.
import { t } from './lang.js';
const KEY = 'hb-motion-off';
const html = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
try { if (localStorage.getItem(KEY) === '1') html.classList.add('motion-off'); } catch (e) { /* private mode: not remembered */ }

// a banner film that will not start by itself: its photo stands there instead of the film's first frame
if (reduced || html.classList.contains('motion-off') || (navigator.connection && navigator.connection.saveData)) document.querySelector('.has-film')?.classList.remove('has-film');

export const motionOff = () => html.classList.contains('motion-off');
export const onMotion = (fn) => document.addEventListener('hb:motion', () => fn(motionOff()));

const text = () => (motionOff() ? t('הפעל אנימציה', 'Play animation') : t('השהה אנימציה', 'Pause animation'));
const buttons = new Set();
const paint = () => buttons.forEach((b) => { if (b.dataset.motion === 'icon') b.setAttribute('aria-label', text()); else b.setAttribute('aria-checked', String(motionOff())); });
const wire = (b) => {
  buttons.add(b);
  b.addEventListener('click', () => {
    const off = !motionOff();
    html.classList.toggle('motion-off', off);
    try { if (off) localStorage.setItem(KEY, '1'); else localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
    paint();
    document.dispatchEvent(new CustomEvent('hb:motion'));
  });
};

const ICON = '<button type="button" data-motion="icon"><svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path class="ico-pause" d="M6 4.5h4v15H6zM14 4.5h4v15h-4z"/><path class="ico-go" d="M7 4l13 8-13 8z"/></svg></button>';

// in a photo grid it looks like the play button of the visitors' films (12-30 Roei): the same plate and size, an orange play or pause sign
const GRID = '<button type="button" data-motion="icon"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="miter" stroke-linecap="square"><path class="ico-pause" d="M7 5h2.6v14H7zM14.4 5H17v14h-2.6z"/><g class="ico-go"><path d="M7 4.5 19 12 7 19.5Z"/><circle cx="10.4" cy="12" r="1.5" fill="currentColor" stroke="none"/></g></svg></button>';

// the pause button sits inside every place that moves: the opening banner, the film band and the contact fire.
// with reduced motion nothing moves by itself, so there is nothing to stop and no button
export function initMotionSwitch() {
  const sw = document.querySelector('#a11y-pop [data-motion]');
  if (reduced) { if (sw) sw.hidden = true; return; }
  const add = (parent, cls, icon = ICON) => {
    const bar = document.createElement('div');
    bar.className = cls;
    bar.innerHTML = icon;
    parent.prepend(bar);
    wire(bar.firstChild);
  };
  const hero = document.querySelector('.hero:not(.page-hero) .hero__inner, .page-hero[data-film] .wrap');
  if (hero) add(hero, 'hero__film-ctl');
  // first in the section, so the keyboard meets it before the moving part
  document.querySelectorAll('.clip__frame, .contact').forEach((s) => { if (s.querySelector('.clip__video, .contact-fire')) add(s, 'motion-ctl'); });
  document.querySelectorAll('.gclip').forEach((s) => add(s, 'motion-ctl', GRID));
  if (sw) wire(sw);
  paint();
}
