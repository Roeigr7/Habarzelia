import { createSparks } from './sparks.js';
import { buildBar } from './forge-bars.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- forged bars above the headings (static geometry; scroll.js heats them) ---------- */
const pause = () => new Promise((r) => (window.scheduler?.yield ? scheduler.yield().then(r) : setTimeout(r, 0)));
// after load and an idle moment: measure every bar in one layout pass, then build them in small chunks
window.__barsReady = (async () => {
  if (document.readyState !== 'complete') await new Promise((r) => addEventListener('load', r, { once: true }));
  await new Promise((r) => (window.requestIdleCallback ? requestIdleCallback(r, { timeout: 1500 }) : setTimeout(r, 300)));
  const svgs = [...document.querySelectorAll('[data-forge]')];
  const rects = svgs.map((s) => s.getBoundingClientRect());
  for (let i = 0; i < svgs.length; i++) { await pause(); buildBar(svgs[i], rects[i]); }
})();

/* ---------- header, nav ---------- */
const header = document.querySelector('.site-header');
const onScroll = () => header && header.classList.toggle('is-solid', scrollY > 40);
addEventListener('scroll', onScroll, { passive: true });
onScroll();

const menuBtn = document.querySelector('.menu-btn');
const navList = document.getElementById('nav-list');
if (menuBtn && navList) {
  const close = () => { menuBtn.setAttribute('aria-expanded', 'false'); navList.classList.remove('is-open'); };
  menuBtn.addEventListener('click', () => {
    const open = menuBtn.getAttribute('aria-expanded') !== 'true';
    menuBtn.setAttribute('aria-expanded', String(open));
    navList.classList.toggle('is-open', open);
  });
  navList.addEventListener('click', (e) => { if (e.target.closest('a')) close(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
}
const here = location.pathname.replace(/index\.html$/, '');
document.querySelectorAll('.nav-list a').forEach((a) => {
  const href = a.getAttribute('href');
  if (href !== '/' && !href.includes('#') && here.startsWith(href)) a.setAttribute('aria-current', 'page');
});
document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });

/* ---------- click sparks: a full burst on CTAs, a small subtle one anywhere else ---------- */
if (!reduce) {
  let layer = null;
  document.addEventListener('pointerdown', (e) => {
    const t = e.target.closest('[data-spark], .btn');
    if (e.button > 0 || document.documentElement.classList.contains('intro-play')) return;
    if (!layer) {
      const c = document.createElement('canvas');
      c.className = 'spark-layer';
      c.setAttribute('aria-hidden', 'true');
      document.body.append(c);
      layer = createSparks(c);
    }
    if (t) layer.burst(e.clientX, e.clientY, { count: 14, power: 4.2, life: 30, size: 1.3 });
    else layer.burst(e.clientX, e.clientY, { count: 6, power: 2.6, life: 22, size: 0.9, spread: Math.PI * 1.2 });
  });
}

/* ---------- video dialog (promo with sound) ---------- */
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-video]');
  if (!b) return;
  const dlg = document.createElement('dialog');
  dlg.className = 'vdialog';
  dlg.setAttribute('aria-label', b.dataset.videoTitle || 'סרטון');
  dlg.innerHTML = `<button class="vdialog__close" type="button" aria-label="סגירה"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="square"><path d="M5 5l14 14M19 5 5 19"/><rect x="10.4" y="10.4" width="3.2" height="3.2" fill="currentColor" stroke="none"/></svg></button><video class="vdialog__fill" aria-hidden="true" tabindex="-1" muted playsinline preload="auto" src="${b.dataset.video}"></video><video class="vdialog__main" src="${innerWidth >= 900 && !(navigator.connection && navigator.connection.saveData) ? b.dataset.video.replace("-720", "-1080") : b.dataset.video}" controls autoplay playsinline poster="/img/promo-poster-1600.webp"></video>`;
  document.body.append(dlg);
  dlg.addEventListener('close', () => dlg.remove());
  dlg.addEventListener('click', (ev) => { if (ev.target === dlg || ev.target.closest('.vdialog__close')) dlg.close(); });
  dlg.showModal();
  // start right away, with sound: play() inside the tap counts as the user's permission for audio
  const v = dlg.querySelector('.vdialog__main');
  v.muted = false; v.volume = 1;
  v.play().catch(() => { v.muted = true; v.play().catch(() => {}); });
  // the same film, blurred, fills whatever the picture leaves empty, and follows it frame for frame
  const fill = dlg.querySelector('.vdialog__fill');
  fill.muted = true;
  const sync = () => { if (Math.abs(fill.currentTime - v.currentTime) > 0.3) fill.currentTime = v.currentTime; };
  v.addEventListener('play', () => { sync(); fill.play().catch(() => {}); });
  v.addEventListener('pause', () => fill.pause());
  v.addEventListener('seeked', sync);
  v.addEventListener('timeupdate', sync);
});
// warm the film up before the tap: fetch its opening as soon as a play button is near the screen
if ('IntersectionObserver' in window) {
  const vio = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    vio.unobserve(e.target);
    const src = innerWidth >= 900 && !(navigator.connection && navigator.connection.saveData) ? e.target.dataset.video.replace('-720', '-1080') : e.target.dataset.video;
    const pv = document.createElement('video'); pv.preload = 'auto'; pv.muted = true; pv.src = src; pv.load();
  }), { rootMargin: '300px 0px' });
  addEventListener('load', () => document.querySelectorAll('[data-video]').forEach((b) => vio.observe(b)), { once: true });
}

/* ---------- hero background video: loads after the page is idle ---------- */
function startReelVideo() {
  const v = document.querySelector('.reel__video');
  if (!v || reduce) return;
  if (navigator.connection && navigator.connection.saveData) return;
  // silent background loop: loaded as soon as the page is up, playing before the section scrolls in
  v.muted = true; v.defaultMuted = true; v.preload = 'auto';
  v.addEventListener('playing', () => v.classList.add('is-playing'), { once: true });
  if (!v.src) v.src = innerWidth < 760 ? v.dataset.srcSm : v.dataset.srcLg;
  new IntersectionObserver(([en]) => {
    if (!en.isIntersecting) return v.pause();
    v.play().catch(() => {});
  }, { rootMargin: '900px 0px' }).observe(v);
}

/* ---------- FAQ: answer opens downward in step with the icon turn ---------- */
document.querySelectorAll('.faq details').forEach((d) => {
  const sum = d.querySelector('summary');
  const body = d.querySelector('.faq__a');
  if (d.open) d.classList.add('is-open');
  let anim;
  sum.addEventListener('click', (e) => {
    e.preventDefault();
    if (anim) anim.cancel();
    const opening = !d.classList.contains('is-open');
    const dur = reduce ? 0 : 450;
    if (opening) {
      d.open = true;
      d.classList.add('is-open');
      const h = body.scrollHeight;
      anim = body.animate([{ height: '0px', opacity: 0 }, { height: `${h}px`, opacity: 1 }], { duration: dur, easing: 'cubic-bezier(.22,1,.36,1)' });
    } else {
      d.classList.remove('is-open');
      const h = body.offsetHeight;
      anim = body.animate([{ height: `${h}px`, opacity: 1 }, { height: '0px', opacity: 0 }], { duration: dur, easing: 'cubic-bezier(.22,1,.36,1)' });
      anim.onfinish = () => { d.open = false; };
    }
  });
});

/* ---------- bottom sign-up panel: shows once the first screen is passed, hides by the contact form and footer ---------- */
const ctaBar = document.querySelector('.hero__title') ? null : document.querySelector('[data-cta-bar]');
if (ctaBar) {
  const ends = [...document.querySelectorAll('#contact, .site-footer')];
  const seen = new Set();
  const update = () => {
    const on = scrollY > innerHeight * 0.6 && seen.size === 0;
    ctaBar.classList.toggle('is-on', on);
    document.body.classList.toggle('cta-on', on);
    document.body.style.setProperty('--cta-h', ctaBar.offsetHeight + 'px');
  };
  const io = new IntersectionObserver((es) => { es.forEach((e) => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target))); update(); });
  ends.forEach((el) => io.observe(el));
  addEventListener('scroll', update, { passive: true });
  update();
}

/* ---------- press pulse on every button ---------- */
document.addEventListener('pointerdown', (e) => {
  const el = e.target.closest('.btn, .wa-float, .menu-btn, .carousel__btn, .tabs button, .intro__sound, .intro__skip, .lightbox__close, .vdialog__close, .contact__ways a');
  if (!el) return;
  el.classList.remove('is-pulse'); void el.offsetWidth; el.classList.add('is-pulse');
  el.addEventListener('animationend', () => el.classList.remove('is-pulse'), { once: true });
}, { passive: true });

/* ---------- lightbox ---------- */
// the works carousel on the home page opens the same lightbox: the biggest WebP in each slide
document.querySelectorAll('.slide__img').forEach((el) => {
  const cap = el.closest('figure')?.querySelector('figcaption')?.textContent.trim() || '';
  el.setAttribute('role', 'button'); el.tabIndex = 0;
  el.setAttribute('aria-label', `הגדלה: ${cap}`);
  el.dataset.caption = cap;
  el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); el.click(); } });
});
// every other content photo opens large as well
document.querySelectorAll('main picture img').forEach((img) => {
  if (img.closest('.hero__media, [data-full], .slide__img, .video-thumb, a, button')) return;
  const pic = img.closest('picture');
  const cap = img.closest('figure')?.querySelector('figcaption')?.textContent.trim() || img.alt || '';
  pic.classList.add('zoomable');
  pic.setAttribute('role', 'button'); pic.tabIndex = 0;
  pic.setAttribute('aria-label', `הגדלה: ${cap}`);
  pic.dataset.caption = cap;
  pic.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pic.click(); } });
});
// the right size for this screen: the smallest WebP at least as wide as the screen in device pixels
const fullOf = (el) => {
  const set = el.querySelector('source[type="image/webp"]')?.getAttribute('srcset') || '';
  const opts = set.split(',').map((x) => x.trim().split(' ')).filter((x) => x[0]).map(([u, w]) => [u, parseInt(w, 10) || 0]).sort((a, b) => a[1] - b[1]);
  const need = Math.min(innerWidth, 1400) * Math.min(devicePixelRatio || 1, 2);
  const pick = opts.find((o) => o[1] >= need) || opts[opts.length - 1];
  return pick?.[0] || el.dataset.full || el.querySelector('img')?.currentSrc || '';
};
const ZOOM = '[data-full], .slide__img, .zoomable';
const warmed = new Map();
const warm = (el) => {
  const src = fullOf(el);
  if (!src || warmed.has(src)) return warmed.get(src);
  const im = new Image(); im.decoding = 'async'; im.src = src;
  const ready = im.decode().catch(() => {});
  warmed.set(src, ready);
  return ready;
};
// fetch the large file as soon as a finger or pointer heads for a photo
['pointerenter', 'pointerdown', 'focusin', 'touchstart'].forEach((ev) => document.addEventListener(ev, (e) => {
  const el = e.target.closest?.(ZOOM); if (el) warm(el);
}, { passive: true, capture: true }));
// and quietly for the photos already on screen, once the page is idle
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    io.unobserve(e.target);
    (window.requestIdleCallback || setTimeout)(() => warm(e.target));
  }), { rootMargin: '200px 0px' });
  addEventListener('load', () => document.querySelectorAll(ZOOM).forEach((el) => io.observe(el)), { once: true });
}
document.addEventListener('click', async (e) => {
  const btn = e.target.closest(ZOOM);
  if (!btn) return;
  const src = fullOf(btn);
  // never open on an empty frame: wait for the big file, or show the sharp thumbnail already on screen
  const ti = btn.querySelector('img');
  const thumb = ti?.currentSrc || '';
  const ratio = ti && ti.naturalWidth ? ti.naturalWidth / ti.naturalHeight : 0.8;
  await Promise.race([warm(btn), new Promise((r) => setTimeout(r, 350))]);
  const big = new Image(); big.src = src;
  const first = big.complete && big.naturalWidth ? src : (thumb || src);
  const dlg = document.createElement('dialog');
  dlg.className = 'lightbox';
  const cap = btn.getAttribute('data-caption') || '';
  dlg.innerHTML = `<button class="lightbox__close" type="button" aria-label="סגירה"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="square"><path d="M5 5l14 14M19 5 5 19"/><rect x="10.4" y="10.4" width="3.2" height="3.2" fill="currentColor" stroke="none"/></svg></button><img src="${first}" alt="${cap}" style="--r:${ratio.toFixed(4)}"><p>${cap}</p>`;
  document.body.append(dlg);
  if (first !== src) warm(btn).then(() => { const im = dlg.querySelector('img'); if (im) im.src = src; });
  dlg.addEventListener('close', () => dlg.remove());
  dlg.addEventListener('click', (ev) => { if (ev.target === dlg || ev.target.closest('.lightbox__close')) dlg.close(); });
  dlg.showModal();
});

/* ---------- gallery filter ---------- */
const tabs = document.querySelector('[data-tabs]');
if (tabs) {
  tabs.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    tabs.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    const f = b.dataset.filter;
    document.querySelectorAll('[data-cat]').forEach((fig) => { fig.hidden = f !== 'all' && fig.dataset.cat !== f; });
  });
}

if (document.readyState === 'complete') startReelVideo();
else addEventListener('load', startReelVideo, { once: true });

/* ---------- motion: intro, embers, scroll-driven forging ---------- */
async function motion() {
  if (document.querySelector('[data-intro]')) {
    const { runIntro } = await import('./intro.js');
    await runIntro();
  }
  if (reduce) return;
  // Inner pages have nothing animated above the fold: load the scroll engine on first interaction.
  if (!document.querySelector('.hero__title, .page-hero h1')) {
    await new Promise((r) => {
      const ev = ['scroll', 'wheel', 'touchstart', 'pointerdown', 'keydown'];
      const go = () => { ev.forEach((e) => removeEventListener(e, go)); r(); };
      ev.forEach((e) => addEventListener(e, go, { passive: true, once: true }));
    });
  }
  const hero = document.querySelector('.hero:not(.page-hero)');
  if (hero) {
    const go = () => import('./hero-embers.js').then((x) => x.startHeroEmbers(hero));
    if (window.requestIdleCallback) requestIdleCallback(go, { timeout: 1200 }); else setTimeout(go, 300);
  }
  const m = await import('./scroll.js');
  await new Promise((r) => (window.requestIdleCallback ? requestIdleCallback(r, { timeout: 600 }) : setTimeout(r, 200)));
  m.initScroll();
}
/* ---------- price board: the photo beside the list follows the row in focus ---------- */
const board = document.querySelector('[data-board]');
const panel = document.querySelector('.board__panel');
if (board && panel) {
  const rows = [...board.querySelectorAll('.board__row')];
  const imgs = [...panel.querySelectorAll('img')];
  const pick = (i) => {
    rows.forEach((r, k) => r.classList.toggle('is-on', k === i));
    imgs.forEach((im, k) => im.classList.toggle('is-on', k === i));
  };
  rows.forEach((r, i) => {
    r.addEventListener('pointerenter', () => pick(i));
    r.addEventListener('focusin', () => pick(i));
  });
  pick(0);
}
const carousel = document.querySelector('[data-carousel]');
if (carousel) import('./carousel.js').then((m) => m.initCarousel(carousel, reduce));
motion();
