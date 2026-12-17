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
  const hdr = () => (document.querySelector('.site-header')?.offsetHeight || 0);
  const setHdr = () => list.style.setProperty('--hdr', `${hdr()}px`);
  setHdr();
  ScrollTrigger.addEventListener('refreshInit', setHdr);
  list.classList.add('is-stack');
  // phones: native CSS scroll snap (one plate per swipe, the browser's own momentum, no JS fighting the finger)
  const touch = matchMedia('(pointer: coarse) and (max-width: 899px)').matches;
  if (touch) document.documentElement.classList.add('snap-steps');
  list.querySelectorAll('img[loading="lazy"]').forEach((im) => { im.loading = 'eager'; });
  stages.forEach((st, i) => {
    const media = st.querySelector('.stage__media');
    const heat = document.createElement('span'); heat.className = 'stage__heat'; heat.setAttribute('aria-hidden', 'true'); media.append(heat);
    const dim = document.createElement('span'); dim.className = 'stage__dim'; dim.setAttribute('aria-hidden', 'true'); st.append(dim);
    const img = st.querySelector('.stage__media img');
    const next = stages[i + 1];
    if (i > 0) {
      // arriving: the plate comes up out of the fire, glowing, and cools as it settles
      gsap.fromTo(img, { yPercent: -12, scale: 1.12 }, { yPercent: 0, scale: 1, ease: 'none', scrollTrigger: { trigger: st, start: 'top bottom', end: () => `top ${hdr()}`, scrub: true } });
      gsap.fromTo(heat, { opacity: 0.75 }, { opacity: 0, ease: 'power1.in', scrollTrigger: { trigger: st, start: 'top 85%', end: () => `top ${hdr()}`, scrub: true } });
      gsap.fromTo(st.querySelectorAll('.stage__text > *'), { y: 24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: 0.08, ease: 'power2.out', scrollTrigger: { trigger: st, start: 'top 45%', end: 'top 15%', scrub: true } });
    }
    if (next && !touch) {
      // covered: pressed back into the dark as the next plate lands on it
      gsap.to(st, { scale: 0.92, ease: 'none', scrollTrigger: { trigger: next, start: 'top bottom', end: () => `top ${hdr()}`, scrub: true } });
      gsap.to(dim, { opacity: 0.7, ease: 'none', scrollTrigger: { trigger: next, start: 'top bottom', end: () => `top ${hdr()}`, scrub: true } });
    }
  });
  // one plate per gesture. Inside the block the page never drifts on its own momentum: each
  // swipe, wheel flick or key press glides to the next plate with one constant ease, so there
  // is no catch and no change of speed half way. Past the first or last plate the page is free.
  const H = () => stages[0].offsetHeight;
  const P0 = () => list.getBoundingClientRect().top + scrollY - hdr();
  const pos = () => (scrollY - P0()) / H();
  const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
  let busy = false, quietT = 0;
  const go = (t) => {
    t = Math.max(0, Math.min(n - 1, t));
    const to = P0() + t * H();
    busy = true;
    const done = () => { busy = false; };
    if (Math.abs(to - scrollY) < 2) { done(); return; }
    if (lenis) { lenis.scrollTo(to, { duration: 0.8, easing: ease, lock: true, force: true, onComplete: done }); return; }
    const y0 = scrollY, d = to - y0, t0 = performance.now();
    const tick = (now) => {
      const k = Math.min(1, (now - t0) / 800);
      window.scrollTo(0, y0 + d * ease(k));
      if (k < 1) requestAnimationFrame(tick); else done();
    };
    requestAnimationFrame(tick);
  };
  // does a gesture in this direction belong to the block? (dir 1 = down the page)
  const claims = (dir) => {
    const f = pos();
    if (f < -0.6 || f > n - 1 + 0.6) return false;
    if (dir > 0 && f >= n - 1 - 0.02) return false; // last plate, going on down
    if (dir < 0 && f <= 0.02) return false;          // first plate, going back up
    return true;
  };
  const step = (dir) => {
    const f = pos();
    const t = dir > 0 ? Math.floor(f + 0.02) + 1 : Math.ceil(f - 0.02) - 1;
    go(t);
  };
  // wheel and trackpad: one step per gesture; a trackpad fling's tail is swallowed until it goes quiet
  addEventListener('wheel', (e) => {
    const dir = e.deltaY > 0 ? 1 : -1;
    const fresh = !busy && !quietT;
    if (fresh && !claims(dir)) return;
    e.preventDefault(); e.stopPropagation();
    clearTimeout(quietT); quietT = setTimeout(() => { quietT = 0; }, 180);
    if (fresh) step(dir);
  }, { capture: true, passive: false });
  // touch: the finger never drags the page inside the block; on release it glides one plate
  let ty = 0, tdir = 0, own = false;
  addEventListener('touchstart', (e) => { ty = e.touches[0].clientY; tdir = 0; own = false; }, { passive: true });
  addEventListener('touchmove', (e) => {
    const dy = ty - e.touches[0].clientY;
    if (!tdir && Math.abs(dy) > 6) { tdir = dy > 0 ? 1 : -1; own = busy || claims(tdir); }
    if (own && e.cancelable) e.preventDefault();
  }, { passive: false });
  addEventListener('touchend', () => { if (own && !busy && tdir) step(tdir); own = false; }, { passive: true });
  // keyboard: arrows and page keys move one plate too
  addEventListener('keydown', (e) => {
    const k = e.key, dir = ['ArrowDown', 'PageDown', ' '].includes(k) ? 1 : ['ArrowUp', 'PageUp'].includes(k) ? -1 : 0;
    if (!dir || e.target.closest?.('input,textarea,select,button,a,summary')) return;
    if (busy) { e.preventDefault(); return; }
    if (claims(dir)) { e.preventDefault(); step(dir); }
  });
  // anything that comes to rest half inside (a scrollbar drag, a fling from outside) lands on the nearest plate
  let idle = 0;
  addEventListener('scroll', () => {
    clearTimeout(idle);
    idle = setTimeout(() => {
      if (busy) return;
      const f = pos();
      if (f > -0.15 && f < n - 1 + 0.15 && Math.abs(f - Math.round(f)) > 0.01) go(Math.round(f));
    }, 180);
  }, { passive: true });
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
  for (const step of [smooth, processStory, contactLanding, worldDrift, dividers, heatHeadings, reel, parallax]) {
    await yieldTask();
    step();
  }
  await yieldTask();
  ScrollTrigger.sort();
  ScrollTrigger.refresh();
}

/* ---- "book a workshop" links land with the whole contact block framed: a sliver of the
   section before above it and a sliver of the footer below ---- */
function contactLanding() {
  const sec = document.getElementById('contact');
  if (!sec) return;
  const target = () => {
    const hdr = document.querySelector('.site-header')?.offsetHeight || 0;
    const r = sec.getBoundingClientRect(), top = r.top + scrollY;
    const room = innerHeight - hdr - r.height;
    return Math.max(0, top - hdr - Math.max(0, room / 2));
  };
  const land = (smooth) => {
    const to = target();
    if (lenis && smooth) lenis.scrollTo(to, { duration: 1.1, force: true });
    else { lenis?.scrollTo(to, { immediate: true, force: true }); window.scrollTo(0, to); }
  };
  document.addEventListener('click', (e) => {
    const a = e.target.closest?.('a[href$="#contact"]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey) return;
    const u = new URL(a.href, location.href);
    if (u.pathname !== location.pathname) return;
    e.preventDefault(); e.stopPropagation();
    const mb = document.querySelector('.menu-btn[aria-expanded="true"]'); if (mb) mb.click();
    land(true);
    history.replaceState(null, '', '#contact');
  }, true);
  if (location.hash === '#contact') addEventListener('load', () => setTimeout(() => land(false), 60));
}
