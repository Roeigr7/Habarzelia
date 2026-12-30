// The top bar and the menu. Three states, two classes on .site-header (all the looks are in the last block of main.css):
//   clear     at the top of the page, over the picture
//   is-away   the page moves down: the bar slides out
//   is-black  the page moves back up: the bar returns at once, on a black plate; at the very top the plate slides off again
// The bottom sign-up panel (.cta-bar.is-on) takes turns with the bar: it can only be up while the bar is away, so the two are never open together.
// It also waits until the first screen is passed, and stays down over the contact form and the footer.
// The floating phone and WhatsApp buttons are both there whenever the panel is not, and sink out of sight while it is up (.floats.is-down).
const TOP = 6;    // this close to the top the bar is clear
const NUDGE = 10; // px of steady movement in one direction before the bar answers, so a trembling finger never makes it flicker

export function initHeader() {
  const bar = document.querySelector('.site-header');
  if (!bar) return;
  const btn = bar.querySelector('.menu-btn');
  const list = bar.querySelector('.nav-list');
  const floats = document.querySelector('.floats');
  const panel = document.querySelector('.hero__title') ? null : document.querySelector('[data-cta-bar]');
  const isOpen = () => btn.getAttribute('aria-expanded') === 'true';
  // elastic overscroll on phones reports places outside the page: they are not movement
  // (the page height arrives from an observer, so a scroll event never makes the browser measure the page)
  // and when the page itself changes height (an answer closes, a photo arrives) or the window does, the browser may shift the page: nobody scrolled, so the bar stays as it is
  let tall = Infinity, shift = -1e3;
  const shifted = () => performance.now() - shift < 120;
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(([e]) => { const h = e.contentRect.height; if (tall !== Infinity && Math.abs(h - tall) > 1) shift = performance.now(); tall = h; }).observe(document.body);
  const pos = () => Math.max(0, Math.min(scrollY, tall - innerHeight));

  const BAR = 76;
  let last = 0, run = 0, away = false, left = 0, held = 0;

  // the panel: one place decides, and the page is touched only when the answer changes
  const ends = new Set(); // the contact form and the footer, while they are on the screen
  let up = false;
  const turn = () => {
    const on = !!panel && away && !ends.size && pos() > innerHeight * 0.6;
    if (on === up) return;
    up = on;
    panel.classList.toggle('is-on', on);
    floats?.classList.toggle('is-down', on);
  };
  if (panel) {
    const io = new IntersectionObserver((es) => { es.forEach((e) => (e.isIntersecting ? ends.add(e.target) : ends.delete(e.target))); turn(); });
    document.querySelectorAll('#contact, .site-footer').forEach((el) => io.observe(el));
  }

  const show = () => {
    const black = pos() > TOP;
    if (away) {
      // the plate is set while the bar is still out of sight, so the bar slides in as one piece: black mid-page, clear at the very top
      if (performance.now() - left > 500) { bar.classList.toggle('is-black', black); void bar.offsetWidth; }
      away = false;
      bar.classList.remove('is-away');
    }
    bar.classList.toggle('is-black', black);
    turn();
  };
  const hide = () => {
    if (away) return;
    if (bar.querySelector(':focus-visible')) { show(); return; } // never takes away what the keyboard is standing on
    away = true; left = performance.now();
    bar.classList.add('is-away');
    turn();
  };
  const release = () => { held = 0; last = pos(); run = 0; };

  addEventListener('scroll', () => {
    const y = pos(), d = y - last;
    last = y;
    if (held) { clearTimeout(held); held = setTimeout(release, 180); show(); return; }
    if (y <= TOP) { run = 0; show(); return; }
    if (shifted()) { run = 0; if (!away && y > BAR) show(); else turn(); return; }
    if (!d) return;
    run = Math.sign(d) === Math.sign(run) ? run + d : d;
    if (run > NUDGE && y > BAR && !isOpen()) hide();
    else if (run < -NUDGE && away) show();
    turn();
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
  // the window grew into the wide layout, where there is no menu to close: do not stay "open"
  matchMedia('(min-width:1061px)').addEventListener('change', (e) => { if (e.matches && isOpen()) close(); });
  // phones report a new height whenever the address bar folds: measure from the new place, that is not movement either
  let wide = innerWidth;
  addEventListener('resize', () => { last = pos(); run = 0; if (innerWidth !== wide) { wide = innerWidth; shift = performance.now(); } turn(); }, { passive: true });
  list.addEventListener('click', (e) => { if (e.target.closest('a')) close(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && isOpen()) { close(); btn.focus(); } });
  // tabbing past the last link closes the menu, so the focus never moves on behind it
  btn.closest('nav').addEventListener('focusout', (e) => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) close(); });
  // the menu covers the screen: the page behind it stays where it was (unless very large text made the menu itself taller than the screen)
  const still = (e) => { if (isOpen() && list.scrollHeight <= list.clientHeight + 1) e.preventDefault(); };
  bar.addEventListener('touchmove', still, { passive: false });
  bar.addEventListener('wheel', still, { passive: false });
}
