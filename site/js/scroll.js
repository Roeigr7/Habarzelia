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
  // The four steps are a sideways slider on the browser's own scroll-snap: one swipe, one
  // plate, with the browser's own momentum, so it cannot stick or jump. The page's vertical
  // scroll is never touched. While a plate slides, its photo drifts against the motion and
  // dims at the edge, and the text eases out, so the change reads as one camera move.
  const list = document.querySelector('.stages');
  if (!list) return;
  const slides = [...list.querySelectorAll('.stage')];
  if (slides.length < 2) return;
  list.classList.add('is-slides');
  list.setAttribute('tabindex', '0');
  list.setAttribute('aria-label', 'ארבעת שלבי העבודה, החליקו הצידה');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const arrow = '<svg viewBox="0 0 64 24" aria-hidden="true" focusable="false"><path d="M4 11.2h33.5l2.2-1.4h3.3l-2.6-6.3L61 12 40.4 20.5l2.6-6.3h-3.3l-2.2-1.4H4z"/><path d="M27 8.6h2.4v6.8H27zM31.4 8.6h2.4v6.8h-2.4z"/></svg>';
  const ui = document.createElement('div');
  ui.className = 'wrap carousel__ui stages__ui';
  ui.innerHTML = `<button type="button" class="carousel__btn" data-dir="prev" aria-label="לשלב הקודם">${arrow}</button><div class="carousel__progress" aria-hidden="true"><span></span></div><button type="button" class="carousel__btn carousel__btn--next" data-dir="next" aria-label="לשלב הבא">${arrow}</button>`;
  list.after(ui);
  const bar = ui.querySelector('.carousel__progress span');
  const [prev, next] = ui.querySelectorAll('button');
  const W = () => list.clientWidth;
  const idx = () => Math.round(Math.abs(list.scrollLeft) / W());
  let raf = 0;
  const render = () => {
    raf = 0;
    const w = W(), x = Math.abs(list.scrollLeft), n = slides.length;
    bar.style.transform = `scaleX(${Math.max(0.06, (x / w + 1) / n)})`;
    prev.disabled = x < 4; next.disabled = x > w * (n - 1) - 4;
    if (reduce) return;
    slides.forEach((s, i) => {
      const d = Math.max(-1, Math.min(1, i - x / w)); // 0 = centred, ±1 = one plate away
      const img = s.querySelector('.stage__media img');
      if (img) { img.style.transform = `translateX(${d * 22}%) scale(1.12)`; img.style.filter = `brightness(${1 - Math.abs(d) * 0.55})`; }
      const t = s.querySelector('.stage__text');
      if (t) { t.style.opacity = String(Math.max(0, 1 - Math.abs(d) * 1.6)); t.style.transform = `translateX(${d * 8}%)`; }
    });
  };
  const queue = () => { if (!raf) raf = requestAnimationFrame(render); };
  list.addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue, { passive: true });
  // RTL: the next plate lies to the left, scrollLeft runs negative
  const goTo = (i) => {
    i = Math.max(0, Math.min(slides.length - 1, i));
    list.scrollTo({ left: -i * W(), behavior: reduce ? 'auto' : 'smooth' });
  };
  prev.addEventListener('click', () => goTo(idx() - 1));
  next.addEventListener('click', () => goTo(idx() + 1));
  list.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(idx() + 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); goTo(idx() - 1); }
  });
  // mouse drag on desktop (touch already swipes natively)
  let down = false, sx = 0, sl = 0, moved = false;
  list.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    down = true; moved = false; sx = e.clientX; sl = list.scrollLeft;
  });
  addEventListener('pointermove', (e) => {
    if (!down) return;
    const dx = e.clientX - sx;
    if (!moved && Math.abs(dx) > 5) { moved = true; list.classList.add('is-drag'); }
    if (moved) list.scrollLeft = sl - dx;
  });
  addEventListener('pointerup', (e) => {
    if (!down) return;
    down = false;
    if (!moved) return;
    list.classList.remove('is-drag');
    const dx = e.clientX - sx, from = Math.round(Math.abs(sl) / W());
    goTo(Math.abs(dx) > 40 ? from + (dx > 0 ? 1 : -1) : from);
  });
  list.addEventListener('dragstart', (e) => e.preventDefault());
  render();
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
