// Scroll-driven forging. Lenis smooth scroll + GSAP ScrollTrigger.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger, SplitText);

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

/* ---- smooth scrolling ---- */
let lenis;
function smooth() {
  lenis = new Lenis({ lerp: 0.09, smoothWheel: true, anchors: { offset: -80 } });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}

/* ---- hero title: letters stamped in hot, cooling to chalk ---- */
function heroTitle() {
  const h = document.querySelector('.hero__title');
  if (!h) return;
  const split = SplitText.create(h, { type: 'words,chars', charsClass: 'ch' });
  gsap.fromTo(split.chars,
    { yPercent: 40, opacity: 0, color: '#fff1c9', textShadow: '0 0 18px rgba(255,140,40,.95), 0 0 42px rgba(255,90,31,.7)' },
    { yPercent: 0, opacity: 1, duration: 0.5, ease: 'power3.out', stagger: { each: 0.028, from: 'start' } });
  gsap.to(split.chars, { color: '#ece7db', textShadow: '0 0 0 rgba(255,90,31,0), 0 0 0 rgba(255,90,31,0)', duration: 1.6, ease: 'power2.inOut', stagger: { each: 0.028, from: 'start' }, delay: 0.35 });
  // side copy stays put: it is the LCP text, so it must not be re-hidden
}

/* ---- headings cool down as they rise through the viewport ---- */
function heatHeadings() {
  document.querySelectorAll('.heat').forEach((el) => {
    if (el.closest('.hero')) return;
    el.style.setProperty('--heat', 1);
    gsap.to(el, { '--heat': 0, ease: 'none', scrollTrigger: { trigger: el, start: 'top 95%', end: 'top 30%', scrub: 0.8 } });
  });
}

/* ---- forged scroll dividers: a continuous heat gradient rides the tip ---- */
let gid = 0;
function dividers() {
  const NS = 'http://www.w3.org/2000/svg';
  document.querySelectorAll('[data-forge]').forEach((svg) => {
    const cold = svg.querySelector('.bar-cold');
    const hot = svg.querySelector('.bar-hot');
    const L = hot.getTotalLength();
    const id = `hg${gid++}`;
    const grad = document.createElementNS(NS, 'linearGradient');
    grad.id = id;
    grad.setAttribute('gradientUnits', 'userSpaceOnUse');
    grad.setAttribute('y1', 0); grad.setAttribute('y2', 0);
    [[0, '#fff6dc', 1], [0.04, '#ffd27a', 1], [0.14, '#ff8a2a', 1], [0.32, '#e5481a', 0.95], [0.6, '#7a2a10', 0.7], [1, '#3a332d', 0]].forEach(([o, c, a]) => {
      const st = document.createElementNS(NS, 'stop');
      st.setAttribute('offset', o); st.setAttribute('stop-color', c); st.setAttribute('stop-opacity', a);
      grad.append(st);
    });
    svg.querySelector('defs').append(grad);
    hot.setAttribute('stroke', `url(#${id})`);
    hot.style.filter = 'drop-shadow(0 0 5px rgba(255,140,40,.75))';
    const tip = document.createElementNS(NS, 'circle');
    tip.setAttribute('r', 7);
    tip.setAttribute('fill', '#fff6dc');
    tip.style.filter = 'drop-shadow(0 0 6px #ffb000) drop-shadow(0 0 16px #ff5a1f)';
    svg.append(tip);
    cold.style.strokeDasharray = `${L} ${L}`;
    hot.style.strokeDasharray = `${L} ${L}`;
    let last = 0;
    const render = (pr) => {
      const head = Math.max(0.001, pr * L);
      cold.style.strokeDashoffset = L - head;
      hot.style.strokeDashoffset = L - head;
      const pt = hot.getPointAtLength(head);
      // the bar is drawn right → left, so the glow trails to the right of the tip
      grad.setAttribute('x1', pt.x); grad.setAttribute('x2', pt.x + 620);
      tip.setAttribute('cx', pt.x); tip.setAttribute('cy', pt.y);
      const cool = pr > 0.9 ? 1 - (pr - 0.9) / 0.1 : 1;
      hot.style.opacity = cool;
      tip.style.opacity = pr <= 0.001 ? 0 : cool;
      if (pr - last > 0.006 && cool > 0.2) spark(svg, pt.x, pt.y);
      last = pr;
    };
    render(0);
    ScrollTrigger.create({ trigger: svg, start: 'top 95%', end: 'top 25%', scrub: 1, onUpdate: (st) => render(st.progress) });
  });
}
function spark(svg, x, y) {
  const NS = 'http://www.w3.org/2000/svg';
  const c = document.createElementNS(NS, 'circle');
  c.setAttribute('r', 1.6 + Math.random() * 1.6);
  c.setAttribute('fill', Math.random() > 0.5 ? '#ffd27a' : '#ff8a2a');
  c.setAttribute('cx', x); c.setAttribute('cy', y);
  svg.append(c);
  gsap.to(c, {
    attr: { cx: x + (Math.random() - 0.3) * 60, cy: y + 20 + Math.random() * 40 },
    opacity: 0, duration: 0.6 + Math.random() * 0.5, ease: 'power1.in', onComplete: () => c.remove(),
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
      scrub: 0.8,
      onUpdate: (st) => render(st.progress),
    });
  });
  mm.add('(max-width: 899px)', () => {
    ScrollTrigger.create({
      trigger: sec.querySelector('.process__visual'),
      start: 'top 85%',
      end: 'bottom 5%',
      scrub: 0.8,
      onUpdate: (st) => render(st.progress),
    });
  });
}

/* ---- horizontal works strip (desktop): pinned, slides sideways ---- */
function hscroll() {
  const sec = document.querySelector('[data-hscroll]');
  if (!sec) return;
  const track = sec.querySelector('[data-track]');
  const mm = gsap.matchMedia();
  mm.add('(min-width: 900px)', () => {
    const dist = () => Math.max(0, track.scrollWidth - innerWidth);
    gsap.to(track, {
      x: () => dist(),
      ease: 'none',
      scrollTrigger: { trigger: sec, start: 'top top', end: () => `+=${dist()}`, pin: true, scrub: 0.8, invalidateOnRefresh: true },
    });
    track.querySelectorAll('img').forEach((img) => {
      gsap.fromTo(img, { scale: 1.12 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: sec, start: 'top top', end: () => `+=${dist()}`, scrub: true } });
    });
  });
}

/* ---- price board: a photo follows the cursor over each row ---- */
function boardFollow() {
  const board = document.querySelector('[data-board]');
  const box = document.querySelector('.board__follow');
  if (!board || !box || !matchMedia('(hover: hover) and (min-width: 900px)').matches) return;
  const img = box.querySelector('img');
  const xTo = gsap.quickTo(box, 'x', { duration: 0.6, ease: 'power3' });
  const yTo = gsap.quickTo(box, 'y', { duration: 0.6, ease: 'power3' });
  const rTo = gsap.quickTo(box, 'rotate', { duration: 0.8, ease: 'power3' });
  let lastX = 0;
  board.addEventListener('pointermove', (e) => {
    xTo(e.clientX + 30); yTo(e.clientY - box.offsetHeight / 2);
    rTo(Math.max(-8, Math.min(8, (e.clientX - lastX) * 0.4)));
    lastX = e.clientX;
  });
  board.querySelectorAll('a[data-img]').forEach((a) => {
    a.addEventListener('pointerenter', () => {
      if (img.getAttribute('src') !== a.dataset.img) img.src = a.dataset.img;
      gsap.to(box, { opacity: 1, scale: 1, duration: 0.35, ease: 'power3.out' });
    });
  });
  board.addEventListener('pointerleave', () => gsap.to(box, { opacity: 0, scale: 0.9, duration: 0.3 }));
  gsap.set(box, { scale: 0.9 });
}

/* ---- parallax on hero media ---- */
function reel() {
  const sec = document.querySelector('.reel');
  if (!sec) return;
  gsap.fromTo(sec.querySelector('.reel__media'), { yPercent: -6 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: sec, start: 'top bottom', end: 'bottom top', scrub: true } });
  const q = sec.querySelector('blockquote');
  const cite = q.querySelector('cite');
  const split = new SplitText(q.childNodes[0].nodeType === 3 ? wrapText(q) : q, { type: 'words', wordsClass: 'w' });
  gsap.fromTo(split.words, { color: '#5b5852', textShadow: '0 0 0 rgba(255,120,40,0)' }, {
    color: '#ece7db', textShadow: '0 0 22px rgba(255,120,40,.55)', ease: 'none', stagger: 0.12,
    scrollTrigger: { trigger: q, start: 'top 80%', end: 'bottom 45%', scrub: 0.6 },
  });
  gsap.from(cite, { opacity: 0, y: 12, scrollTrigger: { trigger: q, start: 'bottom 55%', end: 'bottom 40%', scrub: 0.6 } });
}
function wrapText(q) {
  const span = document.createElement('span');
  span.textContent = q.childNodes[0].textContent;
  q.replaceChild(span, q.childNodes[0]);
  return span;
}

function parallax() {
  document.querySelectorAll('.hero__media').forEach((m) => {
    gsap.to(m, { yPercent: 14, ease: 'none', scrollTrigger: { trigger: m.closest('section'), start: 'top top', end: 'bottom top', scrub: true } });
  });
  document.querySelectorAll('.photo img, .video-thumb img').forEach((img) => {
    gsap.fromTo(img, { yPercent: -4, scale: 1.08 }, { yPercent: 4, scale: 1.08, ease: 'none', scrollTrigger: { trigger: img, start: 'top bottom', end: 'bottom top', scrub: true } });
  });
}

const yieldTask = () => new Promise((r) => (window.scheduler?.yield ? scheduler.yield().then(r) : setTimeout(r, 0)));
export async function initScroll() {
  heroTitle();
  for (const step of [smooth, heatHeadings, dividers, processStory, hscroll, boardFollow, reel, parallax]) {
    await yieldTask();
    step();
  }
  await yieldTask();
  ScrollTrigger.refresh();
}
