// Brings the hero photo to life without repainting it: the grinder keeps throwing a thin spray
// of sparks along the line already in the photo, and the forge (top corner) breathes embers.
// Everything is placed in photo coordinates, so it stays on the right spot at any crop.
const GRIND = { x: 0.561, y: 0.844, angle: (208 * Math.PI) / 180, spread: 0.32 };
const FORGE = { x: 0.9, y: 0.24, w: 0.07 };

export function startHeroFx(hero) {
  const media = hero.querySelector('.hero__media');
  const img = media && media.querySelector('img');
  const fx = hero.querySelector('.hero__fx');
  if (!img || !fx) return;
  const canvas = document.createElement('canvas');
  fx.prepend(canvas);
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, dpr = 1, raf = 0, running = false;
  const sparks = [], embers = [];

  // place the effects layer exactly over the visible photo (object-fit: cover + object-position)
  function fit() {
    const cw = media.clientWidth, ch = media.clientHeight;
    const iw = img.naturalWidth || 2400, ih = img.naturalHeight || 1352;
    const s = Math.max(cw / iw, ch / ih);
    const w = iw * s, h = ih * s;
    const [px, py] = getComputedStyle(img).objectPosition.split(' ').map((v) => parseFloat(v) / 100);
    Object.assign(fx.style, { left: `${(cw - w) * px}px`, top: `${(ch - h) * py}px`, width: `${w}px`, height: `${h}px` });
    dpr = Math.min(devicePixelRatio || 1, 1.5);
    W = w; H = h;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  const rnd = (a, b) => a + Math.random() * (b - a);
  function spawnSpark() {
    const a = GRIND.angle + rnd(-GRIND.spread, GRIND.spread) * (Math.random() < 0.7 ? 0.5 : 1);
    const v = rnd(9, 20) * (W / 1400);
    sparks.push({ x: GRIND.x * W, y: GRIND.y * H, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, decay: rnd(0.025, 0.06) });
  }
  function spawnEmber(burst) {
    embers.push({
      x: (FORGE.x + rnd(-FORGE.w, FORGE.w) * 0.6) * W, y: FORGE.y * H + rnd(0, 0.05) * H,
      vx: rnd(-0.4, 0.4), vy: -rnd(burst ? 1.6 : 0.5, burst ? 3.2 : 1.3) * (W / 1400), r: rnd(0.6, 1.6),
      life: 1, decay: rnd(0.006, 0.016), fl: rnd(0, 6),
    });
  }

  let nextBurst = performance.now() + 1500;
  function frame(now) {
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    // grinder spray: a few streaks a frame, like the long exposure in the photo
    for (let i = 0; i < 3; i++) if (Math.random() < 0.8) spawnSpark();
    ctx.lineCap = 'round';
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i];
      const x0 = p.x, y0 = p.y;
      p.vy += 0.12 * (W / 1400); p.x += p.vx; p.y += p.vy; p.life -= p.decay;
      if (p.life <= 0) { sparks.splice(i, 1); continue; }
      ctx.strokeStyle = `rgba(255,${190 + Math.round(50 * p.life)},${120 + Math.round(80 * p.life)},${p.life * 0.75})`;
      ctx.lineWidth = 0.6 + p.life * 0.9;
      ctx.beginPath(); ctx.moveTo(x0 - p.vx * 1.6, y0 - p.vy * 1.6); ctx.lineTo(p.x, p.y); ctx.stroke();
    }
    // forge: slow embers, and every few seconds the coals pop
    if (Math.random() < 0.18) spawnEmber(false);
    if (now > nextBurst) { for (let i = 0; i < 7; i++) spawnEmber(true); nextBurst = now + rnd(1800, 3600); }
    for (let i = embers.length - 1; i >= 0; i--) {
      const p = embers[i];
      p.fl += 0.2; p.x += p.vx + Math.sin(p.fl) * 0.2; p.y += p.vy; p.vy *= 0.995; p.life -= p.decay;
      if (p.life <= 0) { embers.splice(i, 1); continue; }
      ctx.fillStyle = `rgba(255,${150 + Math.round(80 * p.life)},70,${p.life * (0.7 + 0.3 * Math.sin(p.fl))})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    }
    raf = requestAnimationFrame(frame);
  }
  const start = () => { if (!running) { running = true; raf = requestAnimationFrame(frame); } };
  const stop = () => { running = false; cancelAnimationFrame(raf); };
  fit();
  if (!img.complete) img.addEventListener('load', fit, { once: true });
  new ResizeObserver(fit).observe(media);
  new IntersectionObserver(([e]) => (e.isIntersecting && !document.hidden ? start() : stop())).observe(hero);
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
}
