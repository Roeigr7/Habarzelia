import { createSparks } from './sparks.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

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

/* ---------- click sparks on CTAs ---------- */
if (!reduce) {
  let layer = null;
  document.addEventListener('pointerdown', (e) => {
    const t = e.target.closest('[data-spark], .btn');
    if (!t) return;
    if (!layer) {
      const c = document.createElement('canvas');
      c.className = 'spark-layer';
      c.setAttribute('aria-hidden', 'true');
      document.body.append(c);
      layer = createSparks(c);
    }
    layer.burst(e.clientX, e.clientY, { count: 26, power: 6, life: 38, size: 1.8 });
  });
}

/* ---------- video dialog (promo with sound) ---------- */
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-video]');
  if (!b) return;
  const dlg = document.createElement('dialog');
  dlg.className = 'vdialog';
  dlg.setAttribute('aria-label', b.dataset.videoTitle || 'סרטון');
  dlg.innerHTML = `<button class="vdialog__close" type="button" aria-label="סגירה">×</button><video src="${innerWidth >= 900 && !(navigator.connection && navigator.connection.saveData) ? b.dataset.video.replace("-720", "-1080") : b.dataset.video}" controls autoplay playsinline poster="/img/promo-poster-1600.webp"></video>`;
  document.body.append(dlg);
  dlg.addEventListener('close', () => dlg.remove());
  dlg.addEventListener('click', (ev) => { if (ev.target === dlg || ev.target.closest('.vdialog__close')) dlg.close(); });
  dlg.showModal();
});

/* ---------- hero background video: loads after the page is idle ---------- */
function startReelVideo() {
  const v = document.querySelector('.reel__video');
  if (!v || reduce) return;
  if (navigator.connection && navigator.connection.saveData) return;
  v.addEventListener('playing', () => v.classList.add('is-playing'), { once: true });
  new IntersectionObserver(([en]) => {
    if (!en.isIntersecting) return v.pause();
    if (!v.src) v.src = innerWidth < 760 ? v.dataset.srcSm : v.dataset.srcLg;
    v.play().catch(() => {});
  }, { rootMargin: '300px 0px' }).observe(v);
}

/* ---------- lightbox ---------- */
document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-full]');
  if (!btn) return;
  const dlg = document.createElement('dialog');
  dlg.className = 'lightbox';
  const cap = btn.getAttribute('data-caption') || '';
  dlg.innerHTML = `<button class="lightbox__close" type="button" aria-label="סגירה">×</button><img src="${btn.dataset.full}" alt="${cap}"><p>${cap}</p>`;
  document.body.append(dlg);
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

/* ---------- motion: intro, embers, scroll-driven forging ---------- */
async function motion() {
  if (document.querySelector('[data-intro]')) {
    const { runIntro } = await import('./intro.js');
    await runIntro();
  }
  if (document.readyState === 'complete') startReelVideo();
  else addEventListener('load', startReelVideo, { once: true });
  if (reduce) return;
  const hero = document.querySelector('.hero');
  if (hero) import('./embers.js').then((m) => {
    const c = document.createElement('canvas');
    c.className = 'hero__embers';
    c.setAttribute('aria-hidden', 'true');
    c.style.visibility = 'hidden';
    hero.querySelector('.hero__media').after(c);
    m.startEmbers(c);
    setTimeout(() => { c.style.visibility = ''; }, 400);
  });
  const m = await import('./scroll.js');
  await new Promise((r) => (window.requestIdleCallback ? requestIdleCallback(r, { timeout: 600 }) : setTimeout(r, 200)));
  m.initScroll();
}
motion();
