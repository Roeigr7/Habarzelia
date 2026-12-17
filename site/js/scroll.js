// Scroll-driven forging. Lenis smooth scroll + GSAP ScrollTrigger.
import { buildBar } from './forge-bars.js';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger, SplitText);
ScrollTrigger.config({ ignoreMobileResize: true });

const lerp = (a, b, t) => a + (b - a) * t;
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
  const all = [...h.querySelectorAll('.ch')];
  // the finished title holds a gradient across the letters, white-gold to ember
  const tone = (k) => gsap.utils.interpolate(['#ffd8a0', '#ffb04a', '#ff8a2a', '#ff5a1f'], k);
  lines.forEach((line, i) => {
    const chars = line.querySelectorAll('.ch');
    tl.fromTo(chars,
      { yPercent: 118, rotate: 6, opacity: 1, color: '#ece7db' },
      { yPercent: 0, rotate: 0, duration: 1.1, ease: 'expo.out', stagger: 0.035 }, i * 0.16);
  });
  // a wave of heat runs through the letters in reading order (right → left)
  all.forEach((c, k) => {
    const at = 0.75 + k * 0.06;
    tl.to(c, { keyframes: [{ color: '#fff4d6', duration: 0.18 }, { color: tone(k / Math.max(1, all.length - 1)), duration: 0.7 }], ease: 'power2.out' }, at);
  });
  return split;
}

/* ---- headings fill from chalk-white to forge colour with the scroll, and empty again going up ---- */
function heatHeadings() {
  document.querySelectorAll('.heat').forEach((el) => {
    if (el.dataset.forged) return; // driven by the bar above it
    el.style.setProperty('--heat', 0);
    if (el.closest('.page-hero, .hero')) {
      gsap.to(el, { '--heat': 1, duration: 1.6, ease: 'power2.inOut', delay: 0.5 });
      return;
    }
    ScrollTrigger.create({ trigger: el, start: 'top 68%', end: 'top 22%', scrub: 0.5, onUpdate: (st) => el.style.setProperty('--heat', st.progress.toFixed(3)) });
  });
}

/* ---- forged bars: heated along the scroll, the heading below takes the heat with it ---- */
function dividers() {
  document.querySelectorAll('[data-forge]').forEach((svg) => {
    let bar = svg.__bar || buildBar(svg);
    const next = svg.nextElementSibling;
    const h2 = next && next.matches('h2.heat') ? next : null;
    if (h2) { h2.dataset.forged = '1'; h2.style.setProperty('--heat', 0); }
    let cur = 0, last = 0, w = svg.clientWidth;
    const render = (pr) => {
      cur = pr;
      const { L, reveal, heat, core, halo, W } = bar;
      const at = Math.max(0.001, pr * L);
      reveal.style.strokeDashoffset = L - at;
      const pt = reveal.getPointAtLength(at);
      // white heat at the tip, cooling to forge orange behind it (the bar runs right → left)
      heat.setAttribute('x1', pt.x); heat.setAttribute('x2', pt.x + W * 0.9);
      const live = pr > 0.004 && pr < 0.996 ? 1 : 0;
      if (bar.blobs) for (const b of bar.blobs) b.setAttribute('opacity', pr > 0.97 ? 1 : 0);
      core.setAttribute('cx', pt.x); core.setAttribute('cy', pt.y); core.setAttribute('opacity', live);
      halo.setAttribute('cx', pt.x); halo.setAttribute('cy', pt.y); halo.setAttribute('opacity', live * 0.85);
      if (live && pr - last > 0.006) {
        spark(svg, pt.x, pt.y);
        if (Math.random() > 0.5) spark(svg, pt.x, pt.y, true);
      }
      last = pr;
      if (h2) h2.style.setProperty('--heat', Math.min(1, pr).toFixed(3));
    };
    render(0);
    ScrollTrigger.addEventListener('refreshInit', () => {
      if (svg.clientWidth === w) return;
      w = svg.clientWidth;
      bar = buildBar(svg);
      render(cur);
    });
    ScrollTrigger.create({ trigger: svg, start: 'top 68%', end: 'top 18%', scrub: 0.6, onUpdate: (st) => render(st.progress) });
  });
}
function spark(svg, x, y, ember) {
  const NS = 'http://www.w3.org/2000/svg';
  const c = document.createElementNS(NS, 'circle');
  c.setAttribute('r', ember ? 1.2 + Math.random() : 1.6 + Math.random() * 1.8);
  c.setAttribute('fill', Math.random() > 0.5 ? '#ffd27a' : '#ff8a2a');
  c.setAttribute('cx', x); c.setAttribute('cy', y);
  svg.append(c);
  const to = ember
    ? { cx: x + (Math.random() - 0.5) * 30, cy: y - 30 - Math.random() * 50 }
    : { cx: x + (Math.random() - 0.25) * 80, cy: y + 18 + Math.random() * 46 };
  gsap.to(c, {
    attr: to, opacity: 0, duration: ember ? 1 + Math.random() * 0.6 : 0.5 + Math.random() * 0.5,
    ease: ember ? 'power1.out' : 'power1.in', onComplete: () => c.remove(),
  });
}

function worldDrift() {
  const m = document.querySelector('.world__media');
  if (m) gsap.fromTo(m, { yPercent: -6 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: '.world', start: 'top bottom', end: 'bottom top', scrub: true } });
}

/* ---- forging process: each stage's photo drifts against the scroll; its words rise in with it ---- */
function processStory() {
  const list = document.querySelector('.stages');
  if (!list) return;
  const stages = [...list.querySelectorAll('.stage')];
  if (stages.length < 2) return;
  // one stage fills the screen; a short swipe draws a white-hot seam across it and the
  // next stage is forged in behind the seam while the previous one cools to black
  list.classList.add('is-stack');
  // stages sit behind each other now, so fetch their photos ahead of the first swipe
  list.querySelectorAll('img[loading="lazy"]').forEach((im) => { im.loading = 'eager'; });
  const seam = document.createElement('span');
  seam.className = 'stages__seam';
  seam.setAttribute('aria-hidden', 'true');
  list.append(seam);
  const parts = stages.map((st) => ({ st, media: st.querySelector('.stage__media'), text: st.querySelectorAll('.stage__text > *') }));
  parts.forEach((p, i) => {
    gsap.set(p.st, { zIndex: i + 1, clipPath: i ? 'inset(0% 0% 0% 100%)' : 'inset(0% 0% 0% 0%)' });
    if (i) gsap.set(p.text, { y: 34, autoAlpha: 0 });
  });
  gsap.set(seam, { autoAlpha: 0 });
  const span = () => list.clientWidth;
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: list, start: 'top top', end: () => `+=${(stages.length - 1) * innerHeight * 0.6}`,
      pin: true, scrub: 0.35, anticipatePin: 1, invalidateOnRefresh: true,
    },
  });
  tl.addLabel('s0');
  for (let i = 1; i < parts.length; i++) {
    const a = parts[i - 1], b = parts[i];
    const at = tl.duration() + 0.08;
    tl.to(a.text, { y: -24, autoAlpha: 0, duration: 0.25 }, at)
      .to(a.media, { xPercent: -10, filter: 'brightness(.5) saturate(.7)', duration: 1, ease: 'power2.inOut' }, at)
      .fromTo(b.st, { clipPath: 'inset(0% 0% 0% 100%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1, ease: 'power2.inOut' }, at)
      .fromTo(b.media, { xPercent: 12, scale: 1.06, filter: 'brightness(1.6) saturate(1.3)' }, { xPercent: 0, scale: 1, filter: 'brightness(1) saturate(1)', duration: 1, ease: 'power2.out' }, at)
      .fromTo(seam, { x: () => span(), autoAlpha: 1 }, { x: 0, duration: 1, ease: 'power2.inOut', immediateRender: false }, at)
      .to(seam, { autoAlpha: 0, duration: 0.12 }, at + 0.88)
      .to(b.text, { y: 0, autoAlpha: 1, stagger: 0.05, duration: 0.35 }, at + 0.55)
      .addLabel(`s${i}`, at + 1);
  }
  tl.to({}, { duration: 0.08 });

  // swipe behaviour: any small scroll inside the pinned stretch carries on to the next
  // (or previous) stage, so one flick of the wheel or finger changes exactly one stage
  const st = tl.scrollTrigger;
  const stops = () => Object.keys(tl.labels).sort().map((k) => tl.labels[k] / tl.duration());
  let moving = false;
  const go = (y) => {
    moving = true;
    const done = () => { moving = false; };
    if (lenis) lenis.scrollTo(y, { duration: 0.6, easing: (t) => 1 - Math.pow(1 - t, 3), onComplete: done, force: true });
    else { scrollTo({ top: y, behavior: 'smooth' }); setTimeout(done, 650); }
  };
  ScrollTrigger.addEventListener('scrollEnd', () => {
    if (moving || !st.isActive) return;
    const ps = stops(), p = st.progress;
    if (ps.some((x) => Math.abs(x - p) < 0.003)) return;
    const t = st.direction > 0 ? ps.find((x) => x > p) : [...ps].reverse().find((x) => x < p);
    if (t !== undefined) go(st.start + t * (st.end - st.start));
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
  await window.__barsReady;
  heroTitle();
  for (const step of [smooth, processStory, worldDrift, dividers, heatHeadings, boardFollow, reel, parallax]) {
    await yieldTask();
    step();
  }
  await yieldTask();
  ScrollTrigger.sort();
  ScrollTrigger.refresh();
}
