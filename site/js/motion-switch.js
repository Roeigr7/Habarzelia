// One switch for everything that moves by itself (WCAG 2.2.2): the opening film, the embers, the film band, the contact fire
// and the endless CSS animations. It puts .motion-off on <html>, tells the scripts with a 'hb:motion' event.
// 2027-01-01 Roei: the switch lives ONLY in the accessibility menu (footer.html); no pause signs over the films or the fire, in accessibility mode
// either. It is remembered between visits.
// Every endless animation added to the site must join it: CSS ones in the .motion-off rule of main.css, scripts by listening to the event.
const KEY = 'hb-motion-stop';
const html = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
try {
  localStorage.removeItem('hb-motion-off'); // the old memory, where one press on a film stopped every film for good
  if (localStorage.getItem(KEY) === '1') html.classList.add('motion-off');
} catch (e) { /* private mode: not remembered */ }

export const motionOff = () => html.classList.contains('motion-off');
export const onMotion = (fn) => document.addEventListener('hb:motion', () => fn(motionOff()));

export function initMotionSwitch() {
  const sw = document.querySelector('#a11y-pop [data-motion]');
  // with reduced motion nothing moves by itself, so there is nothing to stop
  if (reduced) { if (sw) sw.hidden = true; return; }
  // the place of the sound button and the captions (banner-film.js), there from the start so the title doesn't move when they come
  const hero = document.querySelector('.hero:not(.page-hero) .hero__inner, .page-hero[data-film] .wrap');
  if (hero) {
    const bar = document.createElement('div');
    bar.className = 'hero__film-ctl';
    hero.prepend(bar);
  }
  if (!sw) return;
  const paint = () => sw.setAttribute('aria-checked', String(motionOff()));
  paint();
  sw.addEventListener('click', () => {
    const off = html.classList.toggle('motion-off');
    try { if (off) localStorage.setItem(KEY, '1'); else localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
    paint();
    document.dispatchEvent(new CustomEvent('hb:motion'));
  });
}
