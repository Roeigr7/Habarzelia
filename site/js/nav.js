// MYNAVBAR: decides when the bars move. How they move is in the last block of main.css.
// The bar, every screen: stays for the first 100px, leaves on the way down, is back after 12px on the way up. Its plate comes down after 40px.
// The panel (phones): there from the start, except on a page whose first screen has buttons of its own: there it rises after 220px.
// Once it is there it stays, in both directions; it only makes way for the open menu and the keyboard.
// This site's bar has the same letters over the photo and on the plate, so one row is enough: the sheet is the plate alone, behind the row.
export function startNav({ pinned = 100, down = 6, up = 12, plate = 40, reveal = 220 } = {}) {
  const root = document.documentElement, cls = root.classList;
  const on = (t, e, f) => t.addEventListener(e, f, { passive: true });
  const find = (n) => document.querySelector(`[data-nv=${n}]`);
  const header = find('header'), panel = find('panel');
  const ownButtons = !!document.querySelector('.hero .btn,.page-hero .btn'); // the same test is in main.css, for the moment before this code is here
  const burger = document.querySelector('[data-nv-menu]');
  let hidden = false, top = true, solid = false, waits = ownButtons, edge = 0, max = 0, raf = 0, later = 0, jump = 0, goal = 0, shift = -1e3, menu = false, typing = false;
  const y = () => Math.min(Math.max(scrollY, 0), max); // the iPhone's bounce at both ends doesn't count

  const paint = () => {
    const lock = menu || typing, out = hidden && !menu;
    cls.toggle('nv-out', out);
    cls.toggle('nv-down', waits || lock);
    cls.toggle('nv-lock', lock);
    clearTimeout(later);
    const fill = (v) => cls.toggle('nv-solid', v);
    // on the way out the bar keeps its colour, and changes only once it is out of sight
    if (out && !cls.contains('nv-solid')) {
      const t = getComputedStyle(root).getPropertyValue('--nv-time').trim(); // the build turns 250ms into .25s
      later = setTimeout(fill, (parseFloat(t) || 0) * (t.endsWith('ms') ? 1 : 1000), true);
    } else fill(solid || menu);
  };
  const read = () => {
    raf = 0;
    const now = y(), focus = document.activeElement;
    top = now < pinned;
    // two limits for each, so a finger resting on the line doesn't switch it back and forth
    solid = now > (solid ? plate - 16 : plate);
    waits = ownButtons && now <= (waits ? reveal : reveal - 40);
    const held = focus?.matches(':focus-visible') && (header?.contains(focus) || panel?.contains(focus));
    // the page changed its own height (an answer closed, a photo arrived) and the browser moved it: nobody scrolled
    const shifted = performance.now() - shift < 120;
    if (jump && Math.abs(now - goal) < 2) land(); // arrived
    if (top) { hidden = false; edge = now; }
    else if (jump || shifted || menu || typing || held || (window.visualViewport?.scale ?? 1) > 1.01) edge = now;
    else if (!hidden) { edge = Math.min(edge, now); if (now - edge > down) { hidden = true; edge = now; } }
    else { edge = Math.max(edge, now); if (edge - now >= up) { hidden = false; edge = now; } }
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
