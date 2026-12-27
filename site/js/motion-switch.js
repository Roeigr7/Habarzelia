// One switch for everything that moves by itself (WCAG 2.2.2): the opening film, the embers, the film band, the contact fire and the
// endless CSS animations. It puts .motion-off on <html>, tells the scripts with a 'hb:motion' event and is remembered between visits.
// Every endless animation added to the site must join it: CSS ones in the .motion-off rule of main.css, scripts by listening to the event.
const KEY = 'hb-motion-off';
const html = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
try { if (localStorage.getItem(KEY) === '1') html.classList.add('motion-off'); } catch (e) { /* private mode: not remembered */ }

export const motionOff = () => html.classList.contains('motion-off');
export const onMotion = (fn) => document.addEventListener('hb:motion', () => fn(motionOff()));

const text = () => (motionOff() ? 'הפעל אנימציה' : 'השהה אנימציה');
const buttons = new Set();
const paint = () => buttons.forEach((b) => { if (b.dataset.motion === 'icon') b.setAttribute('aria-label', text()); else b.textContent = text(); });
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

// with reduced motion nothing moves by itself, so there is nothing to stop and no button
export function initMotionSwitch() {
  if (reduced) return;
  const hero = document.querySelector('.hero:not(.page-hero) .hero__inner');
  if (hero) {
    const bar = document.createElement('div');
    bar.className = 'hero__film-ctl';
    bar.innerHTML = '<button type="button" data-motion="icon"><svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path class="ico-pause" d="M6 4.5h4v15H6zM14 4.5h4v15h-4z"/><path class="ico-go" d="M7 4l13 8-13 8z"/></svg></button>';
    hero.prepend(bar);
    wire(bar.firstChild);
  }
  const foot = document.querySelector('.site-footer [data-motion]');
  if (foot && document.querySelector('.contact-fire, .hero:not(.page-hero)')) { foot.hidden = false; wire(foot); }
  paint();
}
