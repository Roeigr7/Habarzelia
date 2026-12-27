/* Works carousel: native scroll-snap track that loops endlessly (the set is repeated
   three times and the scroll position is folded back into the middle copy), progress bar,
   arrows and mouse drag. Photos wholly on screen are bright, the rest dark (lightRow). RTL aware. */
export function initCarousel(root, reduce, lightRow) {
  const track = root.querySelector('.carousel__track');
  const bar = root.querySelector('.carousel__progress span');
  const prev = root.querySelector('[data-dir="prev"]');
  const next = root.querySelector('[data-dir="next"]');
  const real = [...track.children];
  const N = real.length;
  const rtl = getComputedStyle(track).direction === 'rtl';
  const sign = rtl ? -1 : 1;
  let raf = 0;

  // copies before and after the real set; hidden from assistive tech and from tabbing
  const copy = () => real.map((s) => {
    const c = s.cloneNode(true);
    c.setAttribute('aria-hidden', 'true');
    c.querySelectorAll('img').forEach((i) => { i.alt = ''; });
    c.querySelectorAll('a,button,[tabindex]').forEach((a) => { a.tabIndex = -1; });
    return c;
  });
  track.prepend(...copy());
  track.append(...copy());
  const slides = [...track.children];

  const step = () => {
    const s = slides[0].getBoundingClientRect().width;
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    return s + gap;
  };
  const pos = () => Math.abs(track.scrollLeft);
  const jump = (p) => track.scrollTo({ left: sign * p, behavior: 'instant' });

  // keep the view inside the middle copy; the copies are identical, so the jump is invisible
  let dragging = false;
  function fold() {
    // with the keyboard on a photo the row stays put: a jump would leave the focused photo off the screen
    if (dragging || (document.activeElement !== track && track.contains(document.activeElement) && document.activeElement.matches(':focus-visible'))) return;
    const set = N * step(), p = pos();
    if (p < set * 0.5) jump(p + set);
    else if (p >= set * 1.5) jump(p - set);
  }

  function render() {
    raf = 0;
    const st = step(), set = N * st;
    let at = pos() % set;
    if (set - at < 2) at = 0; // sub-pixel scroll positions: the first photo must not read as the end of the row
    const p = at / Math.max(1, set - st);
    bar.style.transform = `scaleX(${Math.max(0.04, Math.min(1, p))})`;
  }
  const queue = () => { if (!raf) raf = requestAnimationFrame(render); };
  let endT = 0;
  track.addEventListener('scroll', () => { queue(); clearTimeout(endT); endT = setTimeout(fold, 140); }, { passive: true });
  track.addEventListener('scrollend', fold);
  addEventListener('resize', () => { fold(); queue(); }, { passive: true });

  const go = (dir) => {
    // "next" moves further along the reading direction
    const k = (dir === 'next' ? 1 : -1) * sign;
    track.scrollBy({ left: k * step(), behavior: reduce ? 'auto' : 'smooth' });
  };
  prev?.addEventListener('click', () => go('prev'));
  next?.addEventListener('click', () => go('next'));

  // mouse drag (touch already scrolls natively)
  let down = false, sx = 0, sl = 0, moved = false;
  track.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    down = true; moved = false; sx = e.clientX; sl = track.scrollLeft;
  });
  addEventListener('pointermove', (e) => {
    if (!down) return;
    const dx = e.clientX - sx;
    if (!moved && Math.abs(dx) > 5) { moved = true; dragging = true; track.classList.add('is-drag'); }
    if (moved) track.scrollLeft = sl - dx;
  });
  addEventListener('pointerup', () => {
    if (!down) return;
    down = false;
    if (moved) {
      track.classList.remove('is-drag');
      dragging = false;
      // let snap settle on the nearest slide
      const n = Math.round(pos() / step());
      track.scrollTo({ left: sign * n * step(), behavior: 'smooth' });
    }
  });
  track.addEventListener('click', (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);
  track.addEventListener('dragstart', (e) => e.preventDefault());

  // the photo in focus is brought wholly onto the screen
  track.addEventListener('focusin', (e) => {
    const s = e.target.closest('.slide');
    if (!s || !e.target.matches(':focus-visible')) return;
    jump(slides.indexOf(s) * step());
  });
  track.addEventListener('focusout', () => { clearTimeout(endT); endT = setTimeout(fold, 140); });

  jump(N * step());
  render();
  // the three copies of a photo share one state, so folding back to the middle copy never flickers
  lightRow(track, slides, (i) => i % N);
}
