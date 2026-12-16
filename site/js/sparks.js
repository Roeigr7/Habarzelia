// Lightweight spark particle system on a 2D canvas.
// burst(x, y, opts) spawns forge sparks that fly, fall with gravity and cool from white-hot to red.
export function createSparks(canvas) {
  const ctx = canvas.getContext('2d');
  let w = 0, h = 0, dpr = 1, raf = 0;
  const parts = [];

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const r = canvas.getBoundingClientRect();
    w = r.width; h = r.height;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);

  function color(t) {
    // t: 0 (fresh, white-hot) -> 1 (cooled, dark red)
    if (t < 0.15) return [255, 244, 210];
    if (t < 0.45) return [255, 190, 60];
    if (t < 0.75) return [255, 110, 30];
    return [190, 50, 15];
  }

  function tick() {
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life += 1;
      const t = p.life / p.max;
      if (t >= 1) { parts.splice(i, 1); continue; }
      p.vy += p.g;
      p.vx *= 0.985; p.vy *= 0.985;
      const px = p.x, py = p.y;
      p.x += p.vx; p.y += p.vy;
      if (p.y > h - 2 && p.vy > 0) { p.vy *= -0.35; p.vx *= 0.6; }
      const [r, g, b] = color(t);
      ctx.strokeStyle = `rgba(${r},${g},${b},${1 - t * t})`;
      ctx.lineWidth = p.size * (1 - t * 0.6);
      ctx.beginPath();
      ctx.moveTo(px - p.vx * 1.6, py - p.vy * 1.6);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
    raf = parts.length ? requestAnimationFrame(tick) : 0;
  }

  function burst(x, y, { count = 60, power = 9, spread = Math.PI * 0.9, angle = -Math.PI / 2, gravity = 0.32, life = 60, size = 2.2 } = {}) {
    for (let i = 0; i < count; i++) {
      const a = angle + (Math.random() - 0.5) * spread;
      const v = power * (0.35 + Math.random() * 0.9);
      parts.push({
        x, y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        g: gravity * (0.7 + Math.random() * 0.6),
        life: 0,
        max: life * (0.5 + Math.random() * 0.8),
        size: size * (0.6 + Math.random() * 0.8),
      });
    }
    if (!raf) raf = requestAnimationFrame(tick);
  }

  function destroy() { cancelAnimationFrame(raf); ro.disconnect(); parts.length = 0; }
  return { burst, destroy, resize };
}
