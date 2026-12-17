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
  if (m && matchMedia('(min-width: 900px)').matches) gsap.fromTo(m, { yPercent: -6 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: '.world', start: 'top bottom', end: 'bottom top', scrub: true } });
}

/* ---- forging process: each stage's photo drifts against the scroll; its words rise in with it ---- */
function processStory() {
  const list = document.querySelector('.stages');
  if (!list) return;
  const stages = [...list.querySelectorAll('.stage')];
  const n = stages.length;
  if (n < 2) return;
  // one stage fills the screen; a short scroll brings the next one in like a forge door
  // opening on hot iron: the frame opens from the middle while the photo cools from glowing
  // orange to its true colours, with a small anvil-strike jolt. Time-based, so it never stalls.
  list.classList.add('is-stack');
  list.querySelectorAll('img[loading="lazy"]').forEach((im) => { im.loading = 'eager'; });
  const parts = stages.map((st) => ({ st, img: st.querySelector('.stage__media img'), text: st.querySelectorAll('.stage__text > *') }));
  parts.forEach((p, i) => gsap.set(p.st, { autoAlpha: i ? 0 : 1, zIndex: i ? 1 : 2 }));
  // the pinned block is exactly the visible screen (svh/lvh differ on phones as the bar moves)
  // pinned just under the fixed header, so the whole photo is in view
  const hdr = () => (document.querySelector('.site-header')?.offsetHeight || 0);
  const fit = () => { list.style.height = `${innerHeight - hdr()}px`; };
  fit();
  ScrollTrigger.addEventListener('refreshInit', fit);
  // a warm glow layer per stage: the incoming photo arrives hot and cools (opacity only, no filters)
  parts.forEach((p) => { const g = document.createElement('span'); g.className = 'stage__heat'; g.setAttribute('aria-hidden', 'true'); p.st.querySelector('.stage__media').append(g); p.heat = g; });
  let cur = 0, tl = null, trig = null;
  const show = (i) => {
    if (i === cur) return;
    if (tl) tl.progress(1).kill();
    const dir = i > cur ? 1 : -1;
    const a = parts[cur], b = parts[i];
    cur = i;
    parts.forEach((p) => gsap.set(p.st, { zIndex: p === b ? 3 : p === a ? 2 : 1, autoAlpha: p === b || p === a ? 1 : 0, yPercent: 0 }));
    // forged in layers: the next photo is laid down in hot strips, like bars stacked on the anvil,
    // each one sliding in from alternating sides glowing orange and cooling as it lands
    const box = b.st.querySelector('.stage__media');
    const W = box.clientWidth, H = box.clientHeight;
    const im = b.img, nw = im.naturalWidth || 4, nh = im.naturalHeight || 5;
    const k = Math.max(W / nw, H / nh), bw = nw * k, bh = nh * k;
    const [px, py] = getComputedStyle(im).objectPosition.split(' ').map((v) => parseFloat(v) / 100);
    const ox = (W - bw) * (isNaN(px) ? 0.5 : px), oy = (H - bh) * (isNaN(py) ? 0.5 : py);
    const N = 6, sh = H / N, src = im.currentSrc || im.src;
    const layer = document.createElement('div');
    layer.className = 'stage__forge';
    for (let r = 0; r < N; r++) {
      const s = document.createElement('i');
      s.style.cssText = `top:${r * sh}px;height:${sh + 1}px;background-image:url("${src}");background-size:${bw}px ${bh}px;background-position:${ox}px ${oy - r * sh}px`;
      layer.append(s);
    }
    box.append(layer);
    const strips = [...layer.children];
    gsap.set(b.img, { autoAlpha: 0 });
    tl = gsap.timeline({ onComplete: () => { gsap.set(b.img, { autoAlpha: 1 }); layer.remove(); gsap.set(a.st, { autoAlpha: 0, scale: 1 }); } });
    const order = dir > 0 ? strips : [...strips].reverse();
    tl.set(b.st, { yPercent: 0 }, 0)
      .fromTo(b.heat, { opacity: 0.8 }, { opacity: 0, duration: 0.5, ease: 'power2.out' }, 0.25)
      .to(a.st, { scale: 0.94, duration: 0.45, ease: 'power2.out' }, 0)
      .fromTo(order, { xPercent: (j) => (j % 2 ? 104 : -104), '--hot': 1 }, { xPercent: 0, '--hot': 0, duration: 0.34, ease: 'expo.out', stagger: 0.035 }, 0)
      .fromTo(b.text, { y: 16, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.3, stagger: 0.04, ease: 'power2.out' }, 0.2);
  };
  // inside the block every wheel notch or small swipe moves exactly one stage. The scroll position
  // is kept on that stage's spot (inside the pin, so nothing on screen moves), and past the first
  // or last stage the page simply scrolls on. No anticipatePin: with smooth scroll it caused a jump.
  const posOf = (i) => Math.min(trig.end - 2, Math.max(trig.start + 2, trig.start + (trig.end - trig.start) * (i / (n - 1))));
  let lock = 0;
  const park = (i) => { if (lenis) lenis.scrollTo(posOf(i), { immediate: true, force: true }); else scrollTo(0, posOf(i)); };
  const step = (dir) => {
    const t = cur + dir;
    if (t < 0 || t > n - 1) return false; // let the page leave the block
    if (performance.now() > lock) { lock = performance.now() + 300; show(t); park(t); }
    return true;
  };
  const inside = () => trig.isActive;
  addEventListener('wheel', (e) => {
    if (!inside() || Math.abs(e.deltaY) < 2) return;
    if (step(e.deltaY > 0 ? 1 : -1) || performance.now() < lock) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, { capture: true, passive: false });
  let ty = null;
  addEventListener('touchstart', (e) => { ty = inside() ? e.touches[0].clientY : null; }, { passive: true });
  addEventListener('touchmove', (e) => {
    if (ty === null || !inside()) return;
    const dy = ty - e.touches[0].clientY;
    const dir = dy > 0 ? 1 : -1;
    const leaving = (dir > 0 && cur === n - 1) || (dir < 0 && cur === 0);
    if (leaving) return;
    e.preventDefault();
    if (Math.abs(dy) > 10) { step(dir); ty = null; }
  }, { passive: false });
  trig = ScrollTrigger.create({
    trigger: list, start: () => `top ${hdr()}`, end: () => `+=${(n - 1) * innerHeight * 0.6}`,
    pin: true, invalidateOnRefresh: true,
    // arriving with momentum: stop right on the first (or, from below, the last) stage
    onEnter: () => { show(0); park(0); },
    onEnterBack: () => { show(n - 1); park(n - 1); },
    onUpdate: (st) => {
      // dragging the scrollbar still works: follow the position
      if (performance.now() < lock) return;
      const t = Math.round(st.progress * (n - 1));
      if (t !== cur) show(t);
    },
  });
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
  for (const step of [smooth, processStory, worldDrift, dividers, heatHeadings, reel, parallax]) {
    await yieldTask();
    step();
  }
  await yieldTask();
  ScrollTrigger.sort();
  ScrollTrigger.refresh();
}
