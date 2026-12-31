// MYNAVBAR: decides when the bars move. How they move is in the last block of main.css.
// Phones: reading down the bar leaves and the panel rises in its place with WhatsApp riding on it; on the way up the bar is back and the panel leaves.
// Computers: the bar stays, and the plate comes down as soon as the page moves.
// This site's bar has the same letters over the photo and on the plate, so one row is enough: the sheet is the plate alone, behind the row.
export function startNav({ step = 6 } = {}) {
  const root = document.documentElement, cls = root.classList;
  const on = (t, e, f) => t.addEventListener(e, f, { passive: true });
  const find = (n) => document.querySelector(`[data-nv=${n}]`);
  const header = find('header'), panel = find('panel');
  const phone = matchMedia('(max-width:760px)');
  const burger = document.querySelector('[data-nv-menu]');
  let hidden = false, top = true, edge = 0, max = 0, raf = 0, later = 0, jump = 0, shift = -1e3, menu = false, typing = false;
  const y = () => Math.min(Math.max(scrollY, 0), max); // the iPhone's bounce at both ends doesn't count

  const paint = () => {
    const lock = menu || typing, out = phone.matches && hidden && !top && !menu;
    cls.toggle('nv-out', out);
    cls.toggle('nv-panel', out && !lock);
    cls.toggle('nv-lock', lock);
    clearTimeout(later);
    const solid = (v) => cls.toggle('nv-solid', v);
    // on the way out the bar keeps its colour, and changes only once it is out of sight
    if (out && !cls.contains('nv-solid')) {
      const t = getComputedStyle(root).getPropertyValue('--nv-time').trim(); // the build turns 460ms into .46s
      later = setTimeout(solid, (parseFloat(t) || 0) * (t.endsWith('ms') ? 1 : 1000), true);
    } else solid(!top || menu);
  };
  const read = () => {
    raf = 0;
    const now = y(), focus = document.activeElement;
    top = now < (top ? 24 : 8); // two limits, so a finger resting at the top doesn't switch it back and forth
    const held = focus?.matches(':focus-visible') && (header?.contains(focus) || panel?.contains(focus));
    // the page changed its own height (an answer closed, a photo arrived) and the browser moved it: nobody scrolled
    const shifted = performance.now() - shift < 120;
    if (jump) { clearTimeout(jump); jump = setTimeout(land, 180); }
    if (top) { hidden = false; edge = now; }
    else if (jump || shifted || menu || typing || held || (window.visualViewport?.scale ?? 1) > 1.01) edge = now;
    else if (!hidden) { edge = Math.min(edge, now); if (now - edge > step) { hidden = true; edge = now; } }
    else { edge = Math.max(edge, now); if (edge - now > step) { hidden = false; edge = now; } }
    paint();
  };
  const kick = () => { raf ||= requestAnimationFrame(read); };
  const land = () => { jump = 0; edge = y(); };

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
  on(document, 'hb:jump', () => { clearTimeout(jump); jump = setTimeout(land, 400); hidden = false; paint(); });
  on(window, 'scroll', kick);
  on(window, 'resize', () => { measure(); kick(); });

  measure();
  edge = y(); read();
  requestAnimationFrame(() => requestAnimationFrame(() => cls.add('nv-live'))); // the first state stands, it doesn't slide in
}
