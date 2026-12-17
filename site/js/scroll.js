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
      { yPercent: 118, rotate: 6, opacity: 1, color: '#ffc46b' },
      { yPercent: 0, rotate: 0, duration: 1.1, ease: 'expo.out', stagger: 0.035 }, i * 0.16)
      .to(chars, { color: '#ece7db', duration: 1.6, ease: 'power2.inOut', stagger: 0.035 }, i * 0.16 + 0.5);
  });
  return split;
}

/* ---- headings start chalk-white and fill with forge colour as you scroll; they never cool back ---- */
const heatTo = (el, v) => {
  const cur = +el.style.getPropertyValue('--heat') || 0;
  if (v > cur) el.style.setProperty('--heat', v.toFixed(3));
};
function heatHeadings() {
  document.querySelectorAll('.heat').forEach((el) => {
    if (el.dataset.forged) return; // driven by the bar above it
    el.style.setProperty('--heat', 0);
    if (el.closest('.page-hero, .hero')) {
      gsap.to(el, { '--heat': 1, duration: 1.6, ease: 'power2.inOut', delay: 0.5 });
      return;
    }
    ScrollTrigger.create({ trigger: el, start: 'top 92%', end: 'top 45%', onUpdate: (st) => heatTo(el, st.progress) });
  });
}

/* ---- forged bars: drawn hot along the scroll, the heading below fills with it ---- */
let gid = 0;
const BAR_H = 120;
function dividers() {
  const NS = 'http://www.w3.org/2000/svg';
  document.querySelectorAll('[data-forge]').forEach((svg) => {
    const cold = svg.querySelector('.bar-cold');
    const hot = svg.querySelector('.bar-hot');
    const d0 = hot.getAttribute('d');
    const head = svg.parentElement.querySelector(':scope > h2.heat') || svg.nextElementSibling;
    const h2 = head && head.matches('h2.heat') ? head : null;
    if (h2) { h2.dataset.forged = '1'; h2.style.setProperty('--heat', 0); }

    const id = `hg${gid++}`;
    const grad = document.createElementNS(NS, 'linearGradient');
    grad.id = id;
    grad.setAttribute('gradientUnits', 'userSpaceOnUse');
    grad.setAttribute('y1', 0); grad.setAttribute('y2', 0);
    // white-hot at the tip, settling into a forge orange that stays
    [[0, '#fff6dc'], [0.03, '#ffd27a'], [0.1, '#ff9d2e'], [0.3, '#ff5a1f'], [1, '#c2401a']].forEach(([o, c]) => {
      const st = document.createElementNS(NS, 'stop');
      st.setAttribute('offset', o); st.setAttribute('stop-color', c);
      grad.append(st);
    });
    svg.querySelector('defs').append(grad);
    hot.setAttribute('stroke', `url(#${id})`);
    hot.style.filter = 'drop-shadow(0 0 4px rgba(255,120,40,.55))';
    const tip = document.createElementNS(NS, 'circle');
    tip.setAttribute('r', 7);
    tip.setAttribute('fill', '#fff6dc');
    tip.style.filter = 'drop-shadow(0 0 6px #ffb000) drop-shadow(0 0 14px #ff5a1f)';
    svg.append(tip);

    // the straight run stretches to the column width; the forged end keeps its shape
    let L = 0, W = 1200;
    const fit = () => {
      const r = svg.getBoundingClientRect();
      W = r.height ? Math.max(420, Math.round((r.width / r.height) * BAR_H)) : 1200;
      svg.setAttribute('viewBox', `0 0 ${W} ${BAR_H}`);
      const d = d0.replace(/^M1190 60/, `M${W - 10} 60`);
      cold.setAttribute('d', d); hot.setAttribute('d', d);
      L = hot.getTotalLength();
      hot.style.strokeDasharray = `${L} ${L}`;
      render(best, true);
    };
    let best = 0, last = 0;
    function render(pr, force) {
      if (!force && pr <= best) return;
      best = pr;
      const at = Math.max(0.001, pr * L);
      hot.style.strokeDashoffset = L - at;
      const pt = hot.getPointAtLength(at);
      // the bar runs right → left, so the heat trails to the right of the tip
      grad.setAttribute('x1', pt.x); grad.setAttribute('x2', pt.x + W * 0.9);
      tip.setAttribute('cx', pt.x); tip.setAttribute('cy', pt.y);
      tip.style.opacity = pr <= 0.001 || pr >= 0.999 ? 0 : 1;
      if (!force && pr - last > 0.01 && pr < 0.999) spark(svg, pt.x, pt.y);
      last = pr;
      if (h2) h2.style.setProperty('--heat', Math.min(1, pr * 1.05).toFixed(3));
    }
    fit();
    ScrollTrigger.addEventListener('refreshInit', fit);
    ScrollTrigger.create({ trigger: svg, start: 'top 92%', end: 'top 38%', scrub: 0.6, onUpdate: (st) => render(st.progress) });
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
  for (const step of [smooth, processStory, dividers, heatHeadings, worksWall, boardFollow, reel, parallax]) {
    await yieldTask();
    step();
  }
  await yieldTask();
  ScrollTrigger.sort();
  ScrollTrigger.refresh();
}
