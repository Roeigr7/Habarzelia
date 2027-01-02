// MYNAVBAR: decides when the bars move. How they move is in the MYNAVBAR block of main.css.
// The top bar: always there in the first 100px, leaves on the way down, back after 12px on the way up; its plate comes after 40px.
// The bottom bar (phones): there from the start, or after 220px where the first screen has buttons of its own.
// This site's bar has the same letters over the photo and on the plate, so one row is enough: the sheet is the plate alone, behind the row.
export function startNav({ pinned = 100, up = 12, down = 6, plate = 40, reveal = 220 } = {}) {
  const root = document.documentElement, cls = root.classList;
  const on = (t, e, f) => t.addEventListener(e, f, { passive: true });
  const find = (n) => document.querySelector(`[data-nv=${n}]`);
  const header = find('header'), panel = find('panel');
  const burger = document.querySelector('[data-nv-menu]');
  const wait = document.querySelector('main > section')?.querySelector('.btn') ? reveal : 0;
  let hidden = false, solid = false, ready = !wait, edge = 0, max = 0, raf = 0, jump = 0, goal = 0, shift = -1e3, menu = false, typing = false;
  const y = () => Math.min(Math.max(scrollY, 0), max); // the iPhone's bounce at both ends doesn't count

  const paint = () => {
    const lock = menu || typing;
    cls.toggle('nv-out', hidden && !menu);
    cls.toggle('nv-solid', solid || menu);
    cls.toggle('nv-panel', ready && !lock);
    cls.toggle('nv-lock', lock);
  };
  const read = () => {
    raf = 0;
    const now = y(), focus = document.activeElement;
    // two limits each, so a finger resting on the line doesn't switch it back and forth
    solid = now > (solid ? plate - 16 : plate);
    ready = !wait || now > (ready ? wait - 40 : wait);
    const held = focus?.matches(':focus-visible') && (header?.contains(focus) || panel?.contains(focus));
    // the page changed its own height (an answer closed, a photo arrived) and the browser moved it: nobody scrolled
    const shifted = performance.now() - shift < 120;
    if (jump && Math.abs(now - goal) < 2) land(); // arrived
    if (now < pinned) { hidden = false; edge = now; }
    else if (jump || shifted || menu || typing || held || (window.visualViewport?.scale ?? 1) > 1.01) edge = now;
    else if (!hidden) { edge = Math.min(edge, now); if (now - edge > down) { hidden = true; edge = now; } }
    else { edge = Math.max(edge, now); if (edge - now > up) { hidden = false; edge = now; } }
    paint();
  };
  const kick = () => { raf ||= requestAnimationFrame(read); };
  const land = () => { clearTimeout(jump); jump = 0; edge = y(); };

  let tall = 0;
  const measure = () => { max = Math.max(0, root.scrollHeight - innerHeight); };
  const size = new ResizeObserver(() => {
    measure();
    const h = root.scrollHeight;
    if (tall && Math.abs(h - tall) > 1) shift = performance.now();
    tall = h;
    if (header) root.style.setProperty('--nv-header', header.offsetHeight + 'px');
    if (panel?.offsetHeight) root.style.setProperty('--nv-panel', panel.offsetHeight + 'px');
    kick();
  });
  [document.body, header, panel].forEach((el) => el && size.observe(el));

  const field = (el) => !!el?.matches?.('textarea,select,[contenteditable=true],input:not([type=checkbox],[type=radio],[type=button],[type=submit],[type=range])');
  on(document, 'focusin', (e) => {
    typing = field(e.target);
    if (header?.contains(e.target) && e.target.matches(':focus-visible')) { hidden = false; edge = y(); }
    paint();
  });
  on(document, 'focusout', (e) => { if (typing && !field(e.relatedTarget)) { typing = false; edge = y(); paint(); } });
  if (burger) new MutationObserver(() => { menu = burger.getAttribute('aria-expanded') === 'true'; edge = y(); paint(); }).observe(burger, { attributes: true, attributeFilter: ['aria-expanded'] });
  // a link that glides to a section of this page lands it right under the bar, so the bar is there for the whole glide
  // it ends on arrival, when the visitor takes over, or after 2.5s: pauses between scroll events say nothing on a slow phone
  on(document, 'hb:jump', (e) => { clearTimeout(jump); goal = Math.min(e.detail, max); jump = setTimeout(land, 2500); hidden = false; paint(); });
  ['wheel', 'touchmove', 'keydown'].forEach((t) => on(window, t, () => { if (jump) land(); }));
  on(window, 'scroll', kick);
  on(window, 'resize', () => { measure(); kick(); });

  measure();
  edge = y(); read();
  requestAnimationFrame(() => requestAnimationFrame(() => cls.add('nv-live'))); // the first state stands, it doesn't slide in
}
