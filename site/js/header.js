// The top bar and the menu. Three states, two classes on .site-header (all the looks are in the last block of main.css):
//   clear     at the top of the page, over the picture
//   is-away   the page moves down: the bar slides out
//   is-black  the page moves up: the bar slides back down on a black plate; at the very top the plate slides off again
// The floating phone moves opposite to the bar (.floats.is-out): it rises out of the WhatsApp button when the bar leaves and slips back into it when the bar returns.
const TOP = 6;    // this close to the top the bar is clear
const NUDGE = 10; // px of steady movement in one direction before the bar answers, so a trembling finger never makes it flicker

export function initHeader() {
  const bar = document.querySelector('.site-header');
  if (!bar) return;
  const btn = bar.querySelector('.menu-btn');
  const list = bar.querySelector('.nav-list');
  const floats = document.querySelector('.floats');
  const isOpen = () => btn.getAttribute('aria-expanded') === 'true';
  // elastic overscroll on phones reports places outside the page: they are not movement
  // (the page height arrives from an observer, so a scroll event never makes the browser measure the page)
  let tall = Infinity;
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(([e]) => { tall = e.contentRect.height; }).observe(document.body);
  const pos = () => Math.max(0, Math.min(scrollY, tall - innerHeight));

  const BAR = 76;
  let last = 0, run = 0, away = false, gone = 0, held = 0;
  const show = () => {
    clearTimeout(gone);
    if (away) { away = false; bar.classList.remove('is-away'); floats?.classList.remove('is-out'); }
    bar.classList.toggle('is-black', pos() > TOP);
  };
  const hide = () => {
    if (away) return;
    away = true;
    bar.classList.add('is-away');
    floats?.classList.add('is-out');
    // the plate goes on only when the bar is out of sight, ready for the way back
    gone = setTimeout(() => bar.classList.add('is-black'), 420);
  };
  const release = () => { held = 0; last = pos(); run = 0; };

  addEventListener('scroll', () => {
    const y = pos(), d = y - last;
    last = y;
    if (held) { clearTimeout(held); held = setTimeout(release, 180); show(); return; }
    if (y <= TOP) { run = 0; show(); return; }
    if (!d) return;
    run = Math.sign(d) === Math.sign(run) ? run + d : d;
    if (run > NUDGE && y > BAR && !isOpen()) hide();
    else if (run < -NUDGE && away) show();
  }, { passive: true });
  // a link that glides to a section of this page lands under the bar, so the bar waits there
  document.addEventListener('hb:jump', () => { clearTimeout(held); held = setTimeout(release, 400); show(); });
  bar.addEventListener('focusin', show);
  // first look only once the first frame is laid out
  requestAnimationFrame(() => { last = pos(); show(); });

  const close = () => { btn.setAttribute('aria-expanded', 'false'); list.classList.remove('is-open'); };
  btn.addEventListener('click', () => {
    if (isOpen()) { close(); return; }
    btn.setAttribute('aria-expanded', 'true');
    list.classList.add('is-open');
  });
  list.addEventListener('click', (e) => { if (e.target.closest('a')) close(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && isOpen()) { close(); btn.focus(); } });
  // tabbing past the last link closes the menu, so the focus never moves on behind it
  btn.closest('nav').addEventListener('focusout', (e) => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) close(); });
  // the menu covers the screen: the page behind it stays where it was (unless very large text made the menu itself taller than the screen)
  const still = (e) => { if (isOpen() && list.scrollHeight <= list.clientHeight + 1) e.preventDefault(); };
  bar.addEventListener('touchmove', still, { passive: false });
  bar.addEventListener('wheel', still, { passive: false });
}
