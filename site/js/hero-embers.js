// Hero fire: embers and sparks rise off the forge floor, drifting up and out to both
// sides as they cool from white-yellow to dark red. One canvas, capped DPR, paused off-screen.
const COOL = [[255, 196, 96], [255, 150, 52], [246, 104, 30], [214, 66, 20], [130, 34, 12]];
const heat = (t) => {
  const f = Math.min(0.999, Math.max(0, t)) * (COOL.length - 1);
  const i = Math.floor(f), k = f - i, a = COOL[i], b = COOL[i + 1];
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
};

export function startHeroEmbers(hero) {
  const box = document.createElement('div');
  box.className = 'hero__fire';
  box.setAttribute('aria-hidden', 'true');
  const glow = document.createElement('span');
  glow.className = 'hero__glow';
  const cv = document.createElement('canvas');
  box.append(glow, cv);
  hero.querySelector('.hero__media').after(box);
  const ctx = cv.getContext('2d');
  let W = 0, H = 0, dpr = 1;
  const fit = () => {
    dpr = Math.min(1.5, devicePixelRatio || 1);
    W = box.clientWidth; H = box.clientHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  fit();
  addEventListener('resize', fit, { passive: true });

  const small = W < 700;
  const MAX = small ? 280 : 520;
  // fire builds as the visitor scrolls into the page: gentle at rest, fuller on scroll
  let fuel = 0.18;
  // 0.45 at rest -> 3 by the time half the hero has scrolled away: more fire, faster, wilder
  // calm at rest, peaks a third of the way through the hero, calms again as it leaves
  const onScroll = () => {
    const p = scrollY / Math.max(1, hero.offsetHeight);
    // a little scroll lights it fast; it dies back once the photo is ~70-80% off screen
    const up = Math.min(1, p / 0.07);
    const down = p < 0.62 ? 1 : Math.max(0, 1 - (p - 0.62) / 0.18);
    const f = up * up * (3 - 2 * up) * down;
    fuel = 0.18 + 5.12 * f;
  };
  addEventListener('scroll', onScroll, { passive: true });
  const P = [];
  const spawn = (burst) => {
    // most rise from the floor, a few kick out fast like sparks off a struck bar
    const spark = burst || Math.random() < 0.3;
    // most stay in the lower part of the frame; about one in seven rides the heat to the top
    const tall = Math.random() < 0.3;
    // floor embers lean to the right half, away from Amnon
    const x = W * (Math.random() < 0.55 ? 0.5 + Math.random() * 0.6 : -0.1 + Math.random() * 0.6);
    const side = x < W / 2 ? -1 : 1;
    // and a rare few fly further out and clear the top of the frame
    const far = tall && Math.random() < 0.45;
    const reach = (far ? 1.1 + Math.random() * 0.3 : tall ? 0.85 + Math.random() * 0.3 : 0.4 + Math.random() * 0.35) * 1.15 * (1 + 0.12 * (fuel - 0.3)); // share of H
    const max = spark ? (tall ? 3.8 : 2.6) + Math.random() * 1.3 : (tall ? 9.5 : 5.4) + Math.random() * 3.2;
    // about one in five is a stray ember already floating higher up the frame, so the upper
    // part of the photo glows too, not only the floor
    const stray = !burst && Math.random() < 0.4;
    // most strays gather in the upper right of the frame (beside Amnon, above the title) and drift outward
    const right = stray && Math.random() < 0.8;
    P.push({
      x: stray ? W * (right ? 0.5 + Math.random() * 0.5 : 0.05 + Math.random() * 0.9) : x, y: stray ? H * (0.12 + Math.random() * 0.5) : H + 24,
      vx: right ? 14 + Math.random() * 30 : side * (spark ? 30 + Math.random() * 60 : 12 + Math.random() * 34) * (far ? 1.8 : 1) * 1.35 * (Math.random() < 0.25 ? -1 : 1),
      vy: stray ? -(0.18 + Math.random() * 0.2) * H / (max * 0.78) : -(reach * H) / (max * 0.78),
      r: spark ? 0.9 + Math.random() * 0.9 : 1.1 + Math.random() * 2.1,
      life: 0, max,
      ph: Math.random() * 6.28, wob: 10 + Math.random() * 26, spark,
    });
  };

  let last = 0, raf = 0, on = false, acc = 0;
  const frame = (t) => {
    raf = requestAnimationFrame(frame);
    const pace = 0.6 + 0.6 * (fuel - 0.3); // time runs faster as the fire builds
    const raw = Math.min(0.05, (t - (last || t)) / 1000);
    const dt = raw * pace;
    last = t;
    acc += raw;
    const step = 0.065 / fuel;
    while (acc > step && P.length < MAX * fuel / 5.3) { acc -= step; spawn(false); }
    if (acc > step) acc = step;
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    for (let i = P.length - 1; i >= 0; i--) {
      const p = P[i];
      p.life += dt;
      const u = p.life / p.max;
      if (u >= 1 || p.y < -10) { P.splice(i, 1); continue; }
      // rising air: slows a little, wanders side to side, spreads outward
      p.vy *= 1 - 0.35 * dt;
      p.vx += Math.sin(p.ph + p.life * (1.5 + fuel)) * p.wob * fuel * dt;
      // fire rises: keep every ember between 45 and 135 degrees (never flatter than diagonal)
      const up = Math.abs(p.vy);
      if (Math.abs(p.vx) > up) p.vx = Math.sign(p.vx) * up;
      p.x += p.vx * dt; p.y += p.vy * dt;
      const [r, g, b] = heat(u * 1.1);
      // born below the frame and faded in by height, so none sit glowing on the bottom edge
      const rise = Math.min(1, Math.max(0, (H - p.y) / 70));
      // keep Amnon's face clear: embers fade to almost nothing as they pass over it
      const fx = (p.x - W * 0.29) / (W * (small ? 0.24 : 0.17)), fy = (p.y - H * 0.22) / (H * 0.15);
      const face = Math.min(1, 0.12 + Math.max(0, fx * fx + fy * fy - 0.55) * 1.6);
      const a = (u < 0.1 ? u / 0.1 : 1) * (1 - u) * (p.spark ? 1 : 0.85) * rise * face;
      ctx.strokeStyle = ctx.fillStyle = `rgba(${r | 0},${g | 0},${b | 0},${a.toFixed(3)})`;
      // drawn as a small tongue of flame along its path, flickering, never a round dot
      const sp = Math.hypot(p.vx, p.vy) || 1;
      const ux = p.vx / sp, uy = p.vy / sp;
      const len = p.spark ? 5 + sp * 0.03 : p.r * (4 + 2 * Math.sin(p.life * 8 + p.ph));
      const w = p.spark ? p.r * 0.7 : p.r * (1 - u * 0.45);
      const fl = 0.75 + 0.25 * Math.sin(p.life * 10 + p.ph * 3);
      ctx.globalAlpha = fl;
      ctx.beginPath();
      ctx.moveTo(p.x + ux * w, p.y + uy * w);
      ctx.quadraticCurveTo(p.x - uy * w, p.y + ux * w, p.x - ux * len, p.y - uy * len);
      ctx.quadraticCurveTo(p.x + uy * w, p.y - ux * w, p.x + ux * w, p.y + uy * w);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.globalCompositeOperation = 'source-over';
  };
  const run = (v) => {
    if (v === on) return;
    on = v;
    if (v) { last = 0; raf = requestAnimationFrame(frame); } else cancelAnimationFrame(raf);
  };
  // every few seconds a burst, like a blow on the anvil
  setInterval(() => { if (on) for (let i = 0; i < Math.round((small ? 7 : 14) * fuel); i++) spawn(true); }, 4600);
  let seen = true;
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(seen && !document.hidden); }).observe(hero);
  document.addEventListener('visibilitychange', () => run(seen && !document.hidden));
  run(true);
}
