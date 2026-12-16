// Rising forge embers behind the hero. Pauses off-screen and when the tab is hidden.
export function startEmbers(canvas) {
  const ctx = canvas.getContext('2d');
  let w, h, dpr, raf = 0, running = false;
  const N = innerWidth < 700 ? 34 : 70;
  const pts = [];

  function resize() {
    dpr = Math.min(devicePixelRatio || 1, 1.5);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  const spawn = (p, initial) => {
    p.x = Math.random() * w;
    p.y = initial ? Math.random() * h : h + 10;
    p.r = 0.6 + Math.random() * 1.9;
    p.vy = 0.35 + Math.random() * 1.1;
    p.sway = Math.random() * Math.PI * 2;
    p.life = 0.4 + Math.random() * 0.6;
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
      p.sway += 0.02;
      p.x += Math.sin(p.sway) * 0.4;
      const fade = Math.max(0, Math.min(1, p.y / h)) * p.life;
      if (p.y < -10) spawn(p, false);
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4);
      g.addColorStop(0, `rgba(255,220,150,${fade})`);
      g.addColorStop(0.35, `rgba(255,120,30,${fade * 0.6})`);
      g.addColorStop(1, 'rgba(255,80,20,0)');
      ctx.fillStyle = g;
      ctx.fillRect(p.x - p.r * 4, p.y - p.r * 4, p.r * 8, p.r * 8);
    }
    raf = requestAnimationFrame(frame);
  }
  const start = () => { if (!running) { running = true; raf = requestAnimationFrame(frame); } };
  const stop = () => { running = false; cancelAnimationFrame(raf); };
  new IntersectionObserver(([e]) => (e.isIntersecting && !document.hidden ? start() : stop())).observe(canvas);
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
}
