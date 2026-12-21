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
  // while the steps snap (html.steps-snap) the browser scrolls natively so CSS snap can work
  lenis = new Lenis({ lerp: 0.09, smoothWheel: true, prevent: () => document.documentElement.classList.contains('steps-snap') });
  window.__hbLenis = lenis; // in-page links (main.js) glide with it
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
  const tone = (k) => gsap.utils.interpolate(['#ffe2a2', '#ffb21e', '#ff9a1f', '#f5821f'], k);
  lines.forEach((line, i) => {
    const chars = line.querySelectorAll('.ch');
    tl.fromTo(chars,
      { yPercent: 118, rotate: 6, opacity: 1, color: '#ece7db' },
      { yPercent: 0, rotate: 0, duration: 0.4, ease: 'power3.out', stagger: 0.02 }, i * 0.16);
  });
  // a wave of heat runs through the letters in reading order (right → left)
  all.forEach((c, k) => {
    const at = 0.45 + k * 0.03;
    tl.to(c, { keyframes: [{ color: '#fff4d6', duration: 0.18 }, { color: tone(k / Math.max(1, all.length - 1)), duration: 0.3 }], ease: 'power2.out' }, at);
  });
  return split;
}

/* ---- inner-page titles: the same rise and heat wave as the home title.
   The plain part cools back to chalk, the highlighted part keeps the forge gradient ---- */
function pageTitle() {
  const h = document.querySelector('.page-hero h1');
  if (!h) return;
  h.querySelectorAll('.heat').forEach((s) => { s.classList.remove('heat'); s.classList.add('hot'); });
  SplitText.create(h, { type: 'words,chars', charsClass: 'ch' });
  h.classList.add('split');
  const all = [...h.querySelectorAll('.ch')];
  const hot = all.filter((c) => c.closest('.hot'));
  const tone = (k) => gsap.utils.interpolate(['#ffe2a2', '#ffb21e', '#ff9a1f', '#f5821f'], k);
  // the title slides in with CSS; here only the heat runs through it once it has landed
  const tl = gsap.timeline({ delay: 0.2 });
  gsap.set(all, { color: '#ece7db' });
  all.forEach((c, k) => {
    const i = hot.indexOf(c);
    const end = i < 0 ? '#ece7db' : tone(i / Math.max(1, hot.length - 1));
    tl.to(c, { keyframes: [{ color: '#fff4d6', duration: 0.18 }, { color: end, duration: 0.3 }], ease: 'power2.out' }, 0.7 + k * 0.045);
  });
}

/* ---- headings fill from chalk-white to forge colour with the scroll, and empty again going up ---- */
function heatHeadings() {
  document.querySelectorAll('.heat').forEach((el) => {
    if (el.dataset.forged) return; // driven by the bar above it
    el.style.setProperty('--heat', 0);
    if (el.closest('.page-hero, .hero')) {
      el.style.setProperty('--heat', 1);
      return;
    }
    ScrollTrigger.create({ trigger: el, start: 'top 82%', end: 'top 38%', scrub: 1.2, onUpdate: (st) => el.style.setProperty('--heat', st.progress.toFixed(3)) });
  });
}

/* ---- forged bars: heated along the scroll, the heading below takes the heat with it ---- */
function dividers() {
  document.querySelectorAll('[data-forge]').forEach((svg) => {
    let bar = svg.__bar || buildBar(svg);
    const next = svg.nextElementSibling;
    const h2 = next && next.matches('h2.heat') ? next : null;
    if (h2) { h2.dataset.forged = '1'; h2.style.setProperty('--heat', 0); }
    let cur = 0, last = 0, w = svg.clientWidth, span = null;
    // where the words actually sit inside the (full-width) heading, so the heat crosses the text itself
    const measure = (el) => { const r = document.createRange(); r.selectNodeContents(el); const t = r.getBoundingClientRect(), b = el.getBoundingClientRect(); return { a: t.left - b.left, w: t.width, W: b.width }; };
    const render = (pr) => {
      cur = pr;
      const { L, reveal, heat, core, halo, W } = bar;
      const run = pr * (bar.T || L), at = Math.max(0.001, Math.min(L, run));
      reveal.style.strokeDashoffset = L - at;
      const pt = reveal.getPointAtLength(at);
      // white heat at the tip, cooling to forge orange behind it (the bar runs right → left)
      heat.setAttribute('x1', pt.x); heat.setAttribute('x2', pt.x + W * 0.9);
      const live = pr > 0.004 && pr < 0.996 ? 1 : 0;
      if (bar.heatParts) bar.heatParts(pr >= 0.999 ? (bar.T || L) + 1 : run);
      core.setAttribute('cx', pt.x); core.setAttribute('cy', pt.y); core.setAttribute('opacity', live);
      halo.setAttribute('cx', pt.x); halo.setAttribute('cy', pt.y); halo.setAttribute('opacity', live * 0.85);
      if (live && pr - last > 0.006) {
        spark(svg, pt.x, pt.y);
        if (Math.random() > 0.5) spark(svg, pt.x, pt.y, true);
      }
      last = pr;
      // the heading takes the heat in step with the bar: right to left, starting and ending with it
      if (h2) {
        if (!span) span = measure(h2);
        // the heat runs along a 220° line: from the top right corner down to the bottom left.
        // --tip is the hot edge's distance along that line (the edge passes through `mid` at half height)
        const hh = span.h || (span.h = h2.offsetHeight), sl = hh * 1.1918;
        const mid = span.a - 14 - sl / 2 + (1 - Math.min(1, pr)) * (span.w + 28 + sl);
        h2.style.setProperty('--tip', ((span.W - mid) * 0.6428 + hh * 0.383).toFixed(1) + 'px');
      }
    };
    render(0);
    ScrollTrigger.addEventListener('refreshInit', () => {
      span = null;
      if (svg.clientWidth === w) return;
      w = svg.clientWidth;
      bar = buildBar(svg);
      render(cur);
    });
    // when the heading sits far below its bar (tall padding, or photos between them) the bar would leave
    // the screen half cold: it finishes no later than the moment the bar itself nears the top
    const at = (el, f) => el.getBoundingClientRect().top + window.scrollY - window.innerHeight * f;
    ScrollTrigger.create({
      trigger: h2 || svg, start: () => (h2 ? Math.min(at(h2, 0.76), at(svg, 0.6)) : at(svg, 0.82)),
      end: (self) => Math.max(self.start + 80, h2 ? Math.min(at(h2, 0.3), at(svg, 0.2)) : at(svg, 0.36)),
      scrub: 1.2, onUpdate: (st) => render(st.progress),
    });
  });
}
function spark(svg, x, y, ember) {
  const NS = 'http://www.w3.org/2000/svg';
  const c = document.createElementNS(NS, 'circle');
  c.setAttribute('r', ember ? 1.2 + Math.random() : 1.6 + Math.random() * 1.8);
  c.setAttribute('fill', Math.random() > 0.5 ? '#ffe2a2' : '#ff9a1f');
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
/* ---- steps: turn page snapping on only while the plates hold the middle of the screen ---- */
function stepsSnap() {
  // Snap turns on only once the first (or, coming back up, the last) plate is already almost
  // in place, so switching it on never makes the page jump; it turns off again as soon as the
  // plates no longer fill the screen.
  const wrap = document.querySelector('.stages-wrap');
  if (!wrap) return;
  const html = document.documentElement;
  const HDR = 77, TOL = 90;
  let on = false, raf = 0;
  const check = () => {
    raf = 0;
    if (window.__hbJumping) return; // an in-page link is gliding past the plates: never catch it
    const r = wrap.getBoundingClientRect();
    // on: a plate is nearly in place. off: only once an exit snap has fully landed (the next
    // section under the header, or the heading above with the plates just below the screen),
    // so the snap is never switched off half way through its own move.
    let next = on;
    if (!on && r.top <= HDR + TOL && r.bottom >= innerHeight - TOL) next = true;
    else if (on && (r.bottom <= HDR + 16 || r.top >= innerHeight - 16)) next = false;
    if (next === on) return;
    on = next;
    if (lenis) lenis.scrollTo(scrollY, { immediate: true, force: true });
    html.classList.toggle('steps-snap', on);
  };
  addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(check); }, { passive: true });
  check();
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
  document.querySelectorAll('.hero:not(.page-hero) .hero__media').forEach((m) => {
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
  for (const step of [smooth, stepsSnap, contactLanding, worldDrift, dividers, heatHeadings, reel, parallax]) {
    await yieldTask();
    step();
  }
  await yieldTask();
  ScrollTrigger.sort();
  ScrollTrigger.refresh();
  // late photos, fonts or an opened answer move everything below them: measure again,
  // otherwise a bar further down heats at the wrong place or not at all
  if (typeof ResizeObserver !== 'undefined') {
    let seen = document.body.offsetHeight, t = 0;
    new ResizeObserver(() => {
      const h = document.body.offsetHeight;
      if (Math.abs(h - seen) < 2) return;
      seen = h;
      clearTimeout(t);
      t = setTimeout(() => ScrollTrigger.refresh(), 180);
    }).observe(document.body);
  }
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
    if (lenis && smooth) lenis.scrollTo(to, { duration: 0.8, force: true });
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
