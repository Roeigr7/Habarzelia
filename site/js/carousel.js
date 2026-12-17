/* Works carousel: native scroll-snap track, progress bar, arrows, mouse drag,
   and a gentle depth effect (slides away from centre sink and dim). RTL aware. */
export function initCarousel(root, reduce) {
  const track = root.querySelector('.carousel__track');
  const bar = root.querySelector('.carousel__progress span');
  const prev = root.querySelector('[data-dir="prev"]');
  const next = root.querySelector('[data-dir="next"]');
  const slides = [...track.children];
  const rtl = getComputedStyle(track).direction === 'rtl';
  let raf = 0;

  const max = () => track.scrollWidth - track.clientWidth;
  const pos = () => Math.abs(track.scrollLeft);

  function render() {
    raf = 0;
    const m = max();
    const p = m > 0 ? pos() / m : 0;
    bar.style.transform = `scaleX(${Math.max(0.04, p)})`;
    if (prev) prev.disabled = pos() < 4;
    if (next) next.disabled = pos() > m - 4;
    if (reduce) return;
    const r = track.getBoundingClientRect();
    const mid = r.left + r.width / 2;
    for (const s of slides) {
      const b = s.getBoundingClientRect();
      const d = Math.max(-1, Math.min(1, (b.left + b.width / 2 - mid) / (r.width / 2 + b.width / 2)));
      const a = Math.abs(d);
      const box = s.firstElementChild.firstElementChild; // figure > .slide__img
      // shrink toward the centre line, so the edge slide keeps its outer edge on the grid
      box.style.transformOrigin = d > 0 ? '100% 100%' : '0% 100%';
      box.style.transform = `scale(${1 - a * 0.08})`;
      const img = box.querySelector('img');
      if (img) {
        img.style.transform = `translateX(${d * -4}%) scale(1.1)`;
        img.style.filter = `brightness(${1 - a * 0.35})`;
      }
    }
  }
  const queue = () => { if (!raf) raf = requestAnimationFrame(render); };
  track.addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue, { passive: true });

  const step = () => {
    const s = slides[0].getBoundingClientRect().width;
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    return s + gap;
  };
  const go = (dir) => {
    // "next" moves further along the reading direction
    const sign = (dir === 'next' ? 1 : -1) * (rtl ? -1 : 1);
    track.scrollBy({ left: sign * step(), behavior: reduce ? 'auto' : 'smooth' });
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
    if (!moved && Math.abs(dx) > 5) { moved = true; track.classList.add('is-drag'); }
    if (moved) track.scrollLeft = sl - dx;
  });
  addEventListener('pointerup', () => {
    if (!down) return;
    down = false;
    if (moved) {
      track.classList.remove('is-drag');
      // let snap settle on the nearest slide
      const n = Math.round(pos() / step());
      track.scrollTo({ left: (rtl ? -1 : 1) * n * step(), behavior: 'smooth' });
    }
  });
  track.addEventListener('click', (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);
  track.addEventListener('dragstart', (e) => e.preventDefault());

  render();
}
