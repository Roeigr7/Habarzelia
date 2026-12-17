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
  // The four steps sit in one screen that holds still while the page scrolls past it:
  // scrolling down slides the plates sideways one after another, and only after the last
  // plate does the page move on. It rides the page's own scroll (sticky + scroll position),
  // nothing intercepts the finger or the wheel. When the scroll comes to rest between two
  // plates it eases onto the nearer one. A vertical bar on the side shows how far along.
  const list = document.querySelector('.stages');
  if (!list) return;
  const slides = [...list.querySelectorAll('.stage')];
  const n = slides.length;
  if (n < 2) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const track = document.createElement('div');
  track.className = 'stages-track';
  track.style.setProperty('--n', n);
  const pin = document.createElement('div');
  pin.className = 'stages-pin';
  list.before(track);
  track.append(pin);
  pin.append(list);
  list.classList.add('is-pinned');
  const rail = document.createElement('div');
  rail.className = 'stages__rail';
  rail.setAttribute('aria-hidden', 'true');
  rail.innerHTML = '<span class="stages__fill"></span>' + slides.map((_, i) => `<i style="--k:${i / (n - 1)}"></i>`).join('');
  pin.append(rail);
  const fill = rail.querySelector('.stages__fill');
  const ticks = [...rail.querySelectorAll('i')];
  const range = () => track.offsetHeight - pin.offsetHeight;
  const startY = () => track.getBoundingClientRect().top + scrollY;
  let last = -1;
  const render = () => {
    const r = range();
    const t = r > 0 ? Math.max(0, Math.min(1, (scrollY - startY()) / r)) : 0;
    const p = t * (n - 1);
    if (Math.abs(p - last) < 0.0005) return;
    last = p;
    list.style.transform = `translate3d(${p * 100}%,0,0)`;
    fill.style.transform = `scaleY(${t})`;
    ticks.forEach((tk, i) => tk.classList.toggle('is-on', p >= i - 0.5));
    slides.forEach((s, i) => {
      const d = Math.max(-1, Math.min(1, i - p));
      s.classList.toggle('is-current', Math.abs(d) < 0.5);
      if (reduce) return;
      const img = s.querySelector('.stage__media img');
      if (img) { img.style.transform = `translate3d(${d * 22}%,0,0) scale(1.12)`; img.style.filter = `brightness(${1 - Math.abs(d) * 0.55})`; }
      const tx = s.querySelector('.stage__text');
      if (tx) { tx.style.opacity = String(Math.max(0, 1 - Math.abs(d) * 1.6)); tx.style.transform = `translate3d(${d * 8}%,0,0)`; }
    });
  };
  gsap.ticker.add(render);
  addEventListener('resize', () => { last = -1; }, { passive: true });
  // when the scroll comes to rest between two plates, finish the move: a nudge of more than a
  // sliver past the current plate carries on to the next one in that direction, anything
  // less falls back. So each small swipe or wheel flick turns exactly one plate.
  let cur = 0, timer = 0, gliding = false;
  const coarse = matchMedia('(pointer:coarse)');
  const settle = () => {
    const r = range(), y0 = startY(), y = scrollY;
    if (r <= 0) return;
    const step = r / (n - 1), pos = (y - y0) / step;
    if (pos <= 0.002) { cur = 0; return; }
    if (pos >= n - 1.002) { cur = n - 1; return; }
    const dlt = pos - cur;
    let to = cur;
    if (dlt > 0.08) to = Math.min(n - 1, Math.max(cur + 1, Math.floor(pos + 0.92)));
    else if (dlt < -0.08) to = Math.max(0, Math.min(cur - 1, Math.ceil(pos - 0.92)));
    cur = to;
    const ty = y0 + to * step;
    if (Math.abs(ty - y) < 2) return;
    gliding = true;
    const done = () => { gliding = false; };
    if (lenis && !coarse.matches) lenis.scrollTo(ty, { duration: 0.6, easing: (k) => 1 - Math.pow(1 - k, 3), lock: true });
    else window.scrollTo({ top: ty, behavior: reduce ? 'auto' : 'smooth' });
    setTimeout(done, 720);
  };
  addEventListener('scroll', () => {
    if (gliding) return;
    clearTimeout(timer);
    // wheel (Lenis): turn the plate as soon as the flick shows its direction, no waiting for
    // the smoothing to run out. Touch keeps its own momentum and is finished once at rest.
    if (lenis && !coarse.matches) {
      const r = range(), pos = (scrollY - startY()) / (r / (n - 1));
      if (pos > 0.002 && pos < n - 1.002 && Math.abs(pos - cur) > 0.08) { settle(); return; }
    }
    timer = setTimeout(settle, 140);
  }, { passive: true });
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
