/* Works carousel: native scroll-snap track that loops endlessly (the set is repeated
   three times and the scroll position is folded back into the middle copy), progress bar,
   arrows, mouse drag, and a depth effect (slides away from centre shrink and dim). RTL aware. */
export function initCarousel(root, reduce) {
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
    c.querySelectorAll('a,button').forEach((a) => { a.tabIndex = -1; });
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
    if (dragging) return;
    const set = N * step(), p = pos();
    if (p < set * 0.5) jump(p + set);
    else if (p >= set * 1.5) jump(p - set);
  }

  function render() {
    raf = 0;
    const st = step(), set = N * st;
    const p = (((pos() % set) + set) % set) / Math.max(1, set - st);
    bar.style.transform = `scaleX(${Math.max(0.04, Math.min(1, p))})`;
    if (reduce) return;
    const r = track.getBoundingClientRect();
    const mid = r.left + r.width / 2;
    const small = r.width < 900;
    for (const s of slides) {
      const b = s.getBoundingClientRect();
      if (b.right < r.left - b.width || b.left > r.right + b.width) continue;
      const d = Math.max(-1, Math.min(1, (b.left + b.width / 2 - mid) / (r.width / 2 + b.width / 2)));
      // one step away (the next slide) already counts as fully "off": every non-focused photo gets the same smaller size
      const step = (b.width * 0.95) / (r.width / 2 + b.width / 2);
      const a = Math.min(1, Math.abs(d) / step);
      const fig = s.firstElementChild; // figure: photo and caption shrink together, so the caption stays on the photo's edge
      if (small) {
        // phones: shrink toward the focused slide and around the photo's bottom edge,
        // so neighbours stay close and every photo sits on the same baseline
        fig.style.transformOrigin = `${d > 0 ? '0%' : '100%'} ${b.width * 1.25}px`;
      } else {
        fig.style.transformOrigin = d > 0 ? '100% 100%' : '0% 100%';
      }
      fig.style.transform = `scale(${1 - a * 0.14})`;
      s.classList.toggle('is-focus', a < 0.22);
      const img = fig.querySelector('img');
      if (img) {
        img.style.transform = '';
        img.style.filter = ''; img.style.setProperty('--dim', (1 - a * 0.3).toFixed(3));
      }
    }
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

  jump(N * step());
  render();
}
