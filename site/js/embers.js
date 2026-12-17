// A few faint embers drifting up from the forge side of the hero. Deliberately sparse:
// they should read as heat in the air, not as a particle effect. Pauses off-screen.
export function startEmbers(canvas) {
  const ctx = canvas.getContext('2d');
  let w, h, dpr, raf = 0, running = false;
  const N = innerWidth < 700 ? 16 : 30;
  const pts = [];

  function resize() {
    dpr = Math.min(devicePixelRatio || 1, 1.5);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  const spawn = (p, initial) => {
    // biased to the smith's side of the photo (left), rising slowly and dimming fast
    p.x = innerWidth < 1000 ? w * (0.15 + Math.random() * 0.7) : w * (0.95 - Math.pow(Math.random(), 1.4) * 0.5);
    p.y = initial ? h * (0.45 + Math.random() * 0.55) : h + 6;
    p.r = 0.5 + Math.random() * 0.9;
    p.vy = 0.18 + Math.random() * 0.4;
    p.sway = Math.random() * Math.PI * 2;
    p.life = 0.3 + Math.random() * 0.45;
    p.fl = Math.random() * 6;
    return p;
  };
  resize();
  for (let i = 0; i < N; i++) pts.push(spawn({}, true));
  new ResizeObserver(resize).observe(canvas);

  function frame() {
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';
    for (const p of pts) {
      p.y -= p.vy;
      p.sway += 0.012;
      p.fl += 0.15;
      p.x += Math.sin(p.sway) * 0.25;
      const rise = Math.max(0, Math.min(1, (p.y / h - 0.3) / 0.7));
      const fade = rise * p.life * (0.75 + 0.25 * Math.sin(p.fl));
      if (p.y < h * 0.3) spawn(p, false);
      ctx.fillStyle = `rgba(255,${150 + Math.round(70 * rise)},90,${fade})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    raf = requestAnimationFrame(frame);
  }
  const start = () => { if (!running) { running = true; raf = requestAnimationFrame(frame); } };
  const stop = () => { running = false; cancelAnimationFrame(raf); };
  new IntersectionObserver(([e]) => (e.isIntersecting && !document.hidden ? start() : stop())).observe(canvas);
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
}
