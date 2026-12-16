// Scroll-driven forging: hot bars curling into scrolls, a pinned heat→hammer→shape→quench story,
// stamped cards and counters.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const STOPS = [
  [0, [59, 54, 50]],
  [0.35, [122, 42, 16]],
  [0.6, [255, 90, 31]],
  [0.85, [255, 176, 0]],
  [1, [255, 240, 192]],
];
function heatColor(h) {
  for (let i = 1; i < STOPS.length; i++) {
    const [p1, c1] = STOPS[i];
    const [p0, c0] = STOPS[i - 1];
    if (h <= p1) {
      const t = (h - p0) / (p1 - p0);
      return `rgb(${c0.map((c, k) => Math.round(lerp(c, c1[k], t))).join(',')})`;
    }
  }
  return 'rgb(255,240,192)';
}

/* ---- forged scroll dividers ---- */
function dividers() {
  document.querySelectorAll('[data-forge]').forEach((svg) => {
    const cold = svg.querySelector('.bar-cold');
    const base = svg.querySelector('.bar-hot');
    const L = base.getTotalLength();
    const layers = [
      { seg: 300, color: '#7a2a10', w: 10, op: 0.9 },
      { seg: 110, color: '#ff5a1f', w: 10, op: 1 },
      { seg: 28, color: '#fff3cf', w: 11, op: 1 },
    ].map((cfg) => {
      const p = base.cloneNode();
      p.removeAttribute('class');
      p.setAttribute('stroke', cfg.color);
      p.setAttribute('stroke-width', cfg.w);
      p.style.opacity = cfg.op;
      p.style.strokeDasharray = `${cfg.seg} ${L + cfg.seg}`;
      if (cfg.seg < 50) p.style.filter = 'drop-shadow(0 0 6px #ffb000) drop-shadow(0 0 14px #ff5a1f)';
      svg.append(p);
      return { p, seg: cfg.seg };
    });
    base.remove();
    cold.style.strokeDasharray = `${L} ${L}`;
    const render = (pr) => {
      const head = pr * L;
      cold.style.strokeDashoffset = L - head;
      const fade = pr > 0.92 ? 1 - (pr - 0.92) / 0.08 : 1;
      layers.forEach(({ p, seg }) => {
        const start = Math.max(0, head - seg);
        p.style.strokeDasharray = `${head - start} ${L * 2}`;
        p.style.strokeDashoffset = -start;
        p.style.opacity = fade;
      });
    };
    render(0);
    ScrollTrigger.create({
      trigger: svg,
      start: 'top 92%',
      end: 'top 30%',
      scrub: 0.6,
      onUpdate: (st) => render(st.progress),
    });
  });
}

/* ---- pinned forging process ---- */
function processStory() {
  const sec = document.querySelector('[data-process]');
  if (!sec) return;
  const bar = sec.querySelector('#p-bar');
  const hammer = sec.querySelector('#p-hammer');
  const steam = [...sec.querySelectorAll('.p-steam')];
  const flash = sec.querySelector('#p-flash');
  const steps = [...sec.querySelectorAll('.process__steps li')];
  const needle = sec.querySelector('.temp__needle');
  const out = sec.querySelector('.temp output');

  const X0 = 440, Y0 = 251, LEN = 330;
  function barPath(turn) {
    let x = X0, y = Y0, th = Math.PI;
    const s0 = LEN * 0.42, ds = 3;
    let d = `M${x.toFixed(1)} ${y.toFixed(1)}`;
    for (let s = ds; s <= LEN; s += ds) {
      const u = s > s0 ? (s - s0) / (LEN - s0) : 0;
      th = Math.PI + turn * u * u;
      x += Math.cos(th) * ds;
      y += Math.sin(th) * ds;
      d += `L${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    return d;
  }

  let lastStep = -1;
  function render(p) {
    const heatP = clamp01(p / 0.22);
    const hamP = clamp01((p - 0.25) / 0.25);
    const shapeP = clamp01((p - 0.5) / 0.25);
    const quenchP = clamp01((p - 0.77) / 0.2);
    const heat = Math.max(0, heatP * (1 - shapeP * 0.15) - quenchP * 0.85) * (quenchP >= 1 ? 0 : 1);
    const color = heatColor(heat);
    bar.setAttribute('stroke', color);
    bar.setAttribute('stroke-width', lerp(20, 14, hamP));
    bar.setAttribute('d', barPath(shapeP * Math.PI * 2.15));
    bar.style.filter = heat > 0.3 ? `drop-shadow(0 0 ${Math.round(heat * 18)}px ${heatColor(Math.min(1, heat + 0.1))})` : 'none';

    // hammer: three blows during the hammer phase
    const active = p > 0.23 && p < 0.52;
    hammer.style.opacity = active ? 1 : 0;
    const c = (hamP * 3) % 1;
    const ang = hamP >= 1 ? 25 : c < 0.72 ? lerp(-2, 26, c / 0.72) : lerp(26, -2, (c - 0.72) / 0.28);
    hammer.setAttribute('transform', `rotate(${ang.toFixed(2)} 488 190)`);
    flash.style.opacity = active && ang < 2 ? 0.9 : 0;

    steam.forEach((s, i) => {
      const t = clamp01(quenchP * 1.4 - i * 0.12);
      s.setAttribute('cy', 230 - t * 140);
      s.style.opacity = t > 0 && t < 1 ? Math.sin(t * Math.PI) * 0.55 : 0;
    });

    const temp = Math.round(20 + heat * 1180);
    if (out) out.textContent = `${temp}°C`;
    if (needle) needle.style.insetInlineStart = `${(heat * 100).toFixed(1)}%`;

    const step = Math.min(3, Math.floor(p * 4 + 0.02));
    if (step !== lastStep) {
      steps.forEach((li, i) => li.classList.toggle('is-active', i === step));
      lastStep = step;
    }
  }
  render(0);

  const mm = gsap.matchMedia();
  mm.add('(min-width: 900px)', () => {
    ScrollTrigger.create({
      trigger: sec,
      start: 'top top',
      end: '+=220%',
      pin: true,
      scrub: 0.5,
      onUpdate: (st) => render(st.progress),
    });
  });
  mm.add('(max-width: 899px)', () => {
    ScrollTrigger.create({
      trigger: sec.querySelector('.process__visual'),
      start: 'top 85%',
      end: 'bottom 5%',
      scrub: 0.5,
      onUpdate: (st) => render(st.progress),
    });
  });
}

/* ---- stamped cards ---- */
function stamps() {
  document.querySelectorAll('[data-stamp]').forEach((group) => {
    const items = group.children;
    gsap.set(items, { opacity: 0, y: -40, scale: 1.06 });
    ScrollTrigger.create({
      trigger: group,
      start: 'top 80%',
      once: true,
      onEnter: () => {
        gsap.to(items, {
          opacity: 1, y: 0, scale: 1, duration: 0.42, ease: 'power4.in', stagger: 0.16,
          onComplete: () => gsap.fromTo(group, { y: 0 }, { keyframes: [{ y: 3 }, { y: -2 }, { y: 0 }], duration: 0.2 }),
        });
      },
    });
  });
}

/* ---- counters ---- */
function counters() {
  document.querySelectorAll('[data-count]').forEach((el) => {
    const end = Number(el.dataset.count);
    const suffix = el.dataset.suffix || '';
    const o = { v: 0 };
    ScrollTrigger.create({
      trigger: el,
      start: 'top 90%',
      once: true,
      onEnter: () => gsap.to(o, { v: end, duration: 1.4, ease: 'power2.out', onUpdate: () => { el.textContent = Math.round(o.v) + suffix; } }),
    });
  });
}

/* ---- parallax on hero media ---- */
function parallax() {
  document.querySelectorAll('.hero__media img').forEach((img) => {
    gsap.to(img, { yPercent: 12, scale: 1.06, ease: 'none', scrollTrigger: { trigger: img.closest('section'), start: 'top top', end: 'bottom top', scrub: true } });
  });
}

export function initScroll() {
  dividers();
  processStory();
  stamps();
  counters();
  parallax();
  ScrollTrigger.refresh();
}
