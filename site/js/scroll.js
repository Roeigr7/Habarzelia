// Scroll-driven forging. Lenis smooth scroll + GSAP ScrollTrigger.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger, SplitText);
ScrollTrigger.config({ ignoreMobileResize: true });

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

/* ---- hero title: each line is drawn up out of the dark, letters glowing then cooling ---- */
function heroTitle() {
  const h = document.querySelector('.hero__title');
  if (!h) return;
  const lines = [...h.querySelectorAll('.line')];
  const split = SplitText.create(lines, { type: 'chars', charsClass: 'ch' });
  gsap.set(lines, { clipPath: 'inset(-40% -8% -6% -8%)' });
  const tl = gsap.timeline({ onComplete: () => gsap.set(lines, { clearProps: 'clipPath' }) });
  tl.call(() => document.documentElement.classList.remove('hero-wait'), null, 0);
  lines.forEach((line, i) => {
    const chars = line.querySelectorAll('.ch');
    tl.fromTo(chars,
      { yPercent: 118, rotate: 6, opacity: 1, color: '#fff1c9', textShadow: '0 0 22px rgba(255,150,50,.95), 0 0 60px rgba(255,90,31,.6)' },
      { yPercent: 0, rotate: 0, duration: 1.1, ease: 'expo.out', stagger: 0.035 }, i * 0.16)
      .to(chars, { color: '#ece7db', textShadow: '0 0 0 rgba(255,150,50,0), 0 0 0 rgba(255,90,31,0)', duration: 1.8, ease: 'power2.inOut', stagger: 0.035 }, i * 0.16 + 0.55);
  });
  return split;
}

/* ---- headings start chalk-white and take on forge colour once, as they scroll in ---- */
function heatHeadings() {
  document.querySelectorAll('.heat').forEach((el) => {
    el.style.setProperty('--heat', 0);
    const ignite = () => gsap.to(el, { '--heat': 1, duration: 1.6, ease: 'power2.inOut' });
    if (el.closest('.page-hero, .hero')) { gsap.delayedCall(0.5, ignite); return; }
    ScrollTrigger.create({ trigger: el, start: 'top 82%', once: true, onEnter: ignite });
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
  const frames = [...sec.querySelectorAll('.process__frame')];
  const imgs = frames.map((f) => f.querySelector('img'));
  const seam = sec.querySelector('.process__seam');
  const steps = [...sec.querySelectorAll('.process__steps li')];

  let lastStep = -1;
  function render(p) {

    // each next photo wipes up from the bottom like rising heat, with a glowing seam on the edge
    let seamY = null;
    for (let k = 1; k < frames.length; k++) {
      const r = clamp01((p - (k * 0.25 - 0.07)) / 0.14);
      const e = r * r * (3 - 2 * r);
      frames[k].style.clipPath = `inset(${((1 - e) * 100).toFixed(2)}% 0 0 0)`;
      imgs[k].style.transform = `scale(${(1.12 - 0.12 * e).toFixed(4)})`;
      if (r > 0 && r < 1) seamY = (1 - e) * 100;
    }
    imgs[0].style.transform = `scale(${(1 + 0.06 * clamp01(p / 0.25)).toFixed(4)})`;
    seam.style.top = seamY === null ? '100%' : `${seamY.toFixed(2)}%`;
    seam.style.opacity = seamY === null ? 0 : 1;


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
      trigger: sec,
      start: 'top top',
      end: '+=260%',
      pin: true,
      pinSpacing: true,
      scrub: 0.6,
      onUpdate: (st) => render(st.progress),
    });
  });
}

/* ---- works wall: columns drift at different speeds, each piece is uncovered like cooling metal ---- */
function worksWall() {
  const wall = document.querySelector('[data-wall]');
  if (!wall) return;
  wall.querySelectorAll('.shot').forEach((shot) => {
    const img = shot.querySelector('img');
    gsap.fromTo(shot, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none', scrollTrigger: { trigger: shot, start: 'top 98%', end: 'top 55%', scrub: 0.6 } });
    gsap.fromTo(img, { scale: 1.25, filter: 'brightness(1.8) sepia(.6) saturate(2.2)' }, { scale: 1, filter: 'brightness(1) sepia(0) saturate(1)', ease: 'none', scrollTrigger: { trigger: shot, start: 'top 98%', end: 'top 40%', scrub: 0.6 } });
  });
  const mm = gsap.matchMedia();
  mm.add('(min-width: 900px)', () => {
    const cols = wall.querySelectorAll('.works-wall__col');
    [-40, 50, -10].forEach((y, i) => {
      if (cols[i]) gsap.fromTo(cols[i], { y: -y }, { y, ease: 'none', scrollTrigger: { trigger: wall, start: 'top bottom', end: 'bottom top', scrub: true } });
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
  for (const step of [smooth, heatHeadings, dividers, processStory, worksWall, boardFollow, reel, parallax]) {
    await yieldTask();
    step();
  }
  await yieldTask();
  ScrollTrigger.refresh();
}
