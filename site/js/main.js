import { createSparks } from './sparks.js';
import { buildBar } from './forge-bars.js';
import { initMotionSwitch, motionOff, onMotion } from './motion-switch.js';
import { EN, HOME, t } from './lang.js';
import { initHeader } from './header.js';
import { initTheme, isLight, onTheme } from './theme.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
initTheme();
initMotionSwitch();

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

/* ---------- below-the-fold photos: each one is fetched only when it is about two screens ahead (one behind) ---------- */
const introOver = new Promise((r) => { window.__introOver = r; });
// a gallery tile is covered by its photo, so ask for a file that fits the tile (a tall tile with a wide photo needs more than its own width)
const fitTile = (pic, r) => {
  const im = pic.querySelector('img'), w = Math.ceil(Math.max(r.width, r.height * im.getAttribute('width') / im.getAttribute('height')));
  if (w) pic.querySelectorAll('source').forEach((s) => { s.sizes = `${w}px`; });
};
const wake = (box) => box.querySelectorAll('source[data-srcset], img[data-src]').forEach((el) => {
  if (el.dataset.srcset) { el.srcset = el.dataset.srcset; el.removeAttribute('data-srcset'); }
  if (el.dataset.src) { if (box.matches('picture')) el.loading = 'eager'; el.src = el.dataset.src; el.removeAttribute('data-src'); }
});
{
  // a sideways strip wakes as one piece, so a swipe never meets an empty photo
  const units = new Set([...document.querySelectorAll('picture')].filter((p) => p.querySelector('[data-src]')).map((p) => p.closest('.carousel__track, .board') || p));
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); if (e.target.closest('.masonry')) fitTile(e.target, e.boundingClientRect); wake(e.target); } }), { rootMargin: '100% 0px 200% 0px' });
    // after the first screen has loaded and painted, or at once when the visitor starts scrolling
    let on = false;
    const go = () => { if (on) return; on = true; units.forEach((u) => io.observe(u)); };
    const soon = () => (window.requestIdleCallback ? requestIdleCallback(() => setTimeout(go, 300), { timeout: 1200 }) : setTimeout(go, 600));
    if (document.readyState === 'complete') soon(); else addEventListener('load', soon, { once: true });
    addEventListener('scroll', go, { once: true, passive: true });
  } else units.forEach(wake);
}

/* ---------- a photo that is on the screen and still empty after a few seconds (a request that got stuck or failed) is asked for again,
   under a fresh address so that neither the stuck request nor a bad copy in the browser's cache is used ---------- */
if ('IntersectionObserver' in window) {
  const WAIT = [5000, 9000, 15000];
  const again = (img) => {
    const n = (+img.dataset.again || 0) + 1;
    img.dataset.again = n;
    const fresh = (u) => `${u.split('?')[0]}?r=${n}`;
    img.closest('picture').querySelectorAll('source[srcset]').forEach((el) => { el.srcset = el.srcset.split(', ').map((c) => { const [u, w] = c.split(' '); return `${fresh(u)} ${w}`; }).join(', '); });
    img.src = fresh(img.getAttribute('src'));
  };
  const seen = new Map();
  const watch = (img) => {
    clearTimeout(seen.get(img));
    if (img.complete && img.naturalWidth) { io.unobserve(img); return; }
    const n = +img.dataset.again || 0;
    if (n >= WAIT.length) return;
    // a request that failed outright is repeated sooner than one that is still on its way
    seen.set(img, setTimeout(() => {
      if (!(img.complete && img.naturalWidth) && !img.dataset.src && !document.hidden) again(img);
      watch(img);
    }, img.complete && img.currentSrc ? 1200 * (n + 1) : WAIT[n]));
  };
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) watch(e.target); else clearTimeout(seen.get(e.target)); }));
  document.querySelectorAll('main picture img').forEach((img) => {
    io.observe(img);
    img.addEventListener('error', () => { if (seen.has(img)) watch(img); });
  });
}

/* ---------- endless CSS animations stand still while their section is off the screen ---------- */
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('is-off', !e.isIntersecting)));
  document.querySelectorAll('.hero, .contact').forEach((s) => io.observe(s));
}

/* ---------- header, nav ---------- */
initHeader();
const here = location.pathname.replace(/index\.html$/, '');
document.querySelectorAll('.nav-list a').forEach((a) => {
  const href = a.getAttribute('href');
  if (href !== HOME && !a.lang && !href.includes('#') && here.startsWith(href)) a.setAttribute('aria-current', 'page');
});
document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });

/* ---------- finger or mouse: with a finger, photos and sparks answer a tap only, never the start of a scroll.
   The browser sends "click" only when the finger did not scroll. .is-touch also turns off the photos' :hover/:active looks in the CSS
   (some Android phones claim to have hover, so the media query alone is not enough) ---------- */
const isTouch = (e) => !!e.pointerType && e.pointerType !== 'mouse';
document.documentElement.classList.toggle('is-touch', matchMedia('(pointer:coarse)').matches);
['pointerover', 'pointerdown'].forEach((ev) => addEventListener(ev, (e) => document.documentElement.classList.toggle('is-touch', isTouch(e)), { passive: true, capture: true }));
let byTouch = false;
addEventListener('pointerdown', (e) => { byTouch = isTouch(e); }, { passive: true, capture: true });

/* ---------- click sparks: a full burst on CTAs, a small subtle one anywhere else ---------- */
if (!reduce) {
  let layer = null;
  const spark = (e) => {
    const t = e.target.closest('[data-spark], .btn');
    if (e.button > 0) return;
    if (!layer) {
      const c = document.createElement('canvas');
      c.className = 'spark-layer';
      c.setAttribute('aria-hidden', 'true');
      document.body.append(c);
      layer = createSparks(c);
    }
    if (t) layer.burst(e.clientX, e.clientY, { count: 8, power: 2.6, life: 22, size: 0.9 });
    else layer.burst(e.clientX, e.clientY, { count: 4, power: 1.7, life: 16, size: 0.7, spread: Math.PI * 1.1 });
  };
  document.addEventListener('pointerdown', (e) => { if (!isTouch(e)) spark(e); });
  // e.detail is 0 for a click made with the keyboard
  document.addEventListener('click', (e) => { if (byTouch && e.detail) spark(e); }, true);
}

/* ---------- video dialog (promo with sound) ---------- */
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-video]');
  if (!b) return;
  const dlg = document.createElement('dialog');
  dlg.className = 'vdialog';
  dlg.setAttribute('aria-label', b.dataset.videoTitle || t('סרטון', 'Film'));
  dlg.innerHTML = `<button class="vdialog__close" type="button" aria-label="${t('סגירה', 'Close')}"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="square"><path d="M5 5l14 14M19 5 5 19"/><rect x="10.4" y="10.4" width="3.2" height="3.2" fill="currentColor" stroke="none"/></svg></button><img class="vdialog__fill" alt="" aria-hidden="true" src="${b.dataset.videoPoster}"><video class="vdialog__main" src="${innerWidth >= 900 && !(navigator.connection && navigator.connection.saveData) ? b.dataset.video.replace("-720", "-1080") : b.dataset.video}" controls autoplay playsinline poster="${b.dataset.videoPoster || '/img/promo-poster-1600.webp'}">${EN && b.dataset.video.includes('story-848') ? '<track kind="captions" srclang="en" label="English" src="/video/story-en-1.vtt" default>' : b.dataset.video.includes('promo-wide') ? `<track kind="captions" srclang="${EN ? 'en' : 'he'}" label="${EN ? 'English' : 'עברית'}" src="/video/promo-${EN ? 'en' : 'he'}-1.vtt"${EN ? ' default' : ''}>` : ''}</video>`;
  document.body.append(dlg);
  dlg.addEventListener('close', () => dlg.remove());
  dlg.addEventListener('click', (ev) => { if (ev.target === dlg || ev.target.closest('.vdialog__close')) dlg.close(); });
  dlg.showModal();
  // start right away, with sound: play() inside the tap counts as the user's permission for audio
  const v = dlg.querySelector('.vdialog__main');
  v.muted = false; v.volume = 1;
  v.play().catch(() => { v.muted = true; v.play().catch(() => {}); });
});
// the film is fetched when a finger or pointer heads for its button, never before
['pointerenter', 'pointerdown', 'focusin'].forEach((ev) => document.addEventListener(ev, (e) => {
  const b = e.target.closest?.('[data-video]');
  if (!b || b.__warm) return;
  if (e.pointerType === 'touch' && b.closest('.reviews__list, .gallery-row')) return; // a finger there is usually swiping the row or scrolling, not opening the film
  b.__warm = document.createElement('video');
  b.__warm.preload = 'auto'; b.__warm.muted = true; b.__warm.src = b.dataset.video;
  new Image().src = b.dataset.videoPoster;
}, { passive: true, capture: true }));

/* ---------- hero background video: loads after the page is idle ---------- */
// computers get the opening film's working shots, wide, behind the quote; phones and tablets the upright workshop film
const wide = matchMedia('(min-width:1000px)');
function startClipVideo() {
  const v = document.querySelector('.clip__video');
  if (!v) return;
  // the button opens the film of this screen, with sound
  const b = v.parentElement.querySelector('[data-video]');
  const own = { video: b.dataset.video, videoPoster: b.dataset.videoPoster };
  const fitButton = () => {
    Object.assign(b.dataset, wide.matches ? { video: `/video/promo-wide-${innerWidth >= 1100 && !navigator.connection?.saveData ? 1920 : 1280}-1.mp4`, videoPoster: '/img/promo-band-first-1600.webp' } : own);
    b.__warm = null;
  };
  fitButton();
  wide.addEventListener('change', fitButton);
  if (reduce) return;
  if (navigator.connection && navigator.connection.saveData) return;
  // silent background loop: loaded as soon as the page is up, playing before the section scrolls in
  v.muted = true; v.defaultMuted = true; v.preload = 'auto';
  v.addEventListener('playing', () => v.classList.add('is-playing'), { once: true });
  let shown = false;
  const go = () => { if (shown && !motionOff()) v.play().catch(() => {}); else v.pause(); };
  // the file is fetched only once the opening film is over and the band is about to come in; its first frame stands there until then
  const near = new IntersectionObserver(([en]) => {
    if (!en.isIntersecting) return;
    near.disconnect();
    const load = () => { v.src = wide.matches ? v.dataset.srcWide : v.dataset.src; go(); }; // setting the source cancels a play() asked for earlier
    load();
    wide.addEventListener('change', load);
  }, { rootMargin: '60% 0px' });
  introOver.then(() => near.observe(v));
  new IntersectionObserver(([en]) => { shown = en.isIntersecting; go(); }, { rootMargin: '80px 0px' }).observe(v);
  onMotion(go);
}

/* ---------- short silent clips inside a photo grid: fetched when about to come in, start from the first frame each time the visitor
   reaches them and rest while they are off the screen. .is-running drives the sign on the button (play or pause) ---------- */
const CLIP_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="miter" stroke-linecap="square"><path class="ico-pause" d="M7 5h2.6v14H7zM14.4 5H17v14h-2.6z"/><g class="ico-go"><path d="M7 4.5 19 12 7 19.5Z"/><circle cx="10.4" cy="12" r="1.5" fill="currentColor" stroke="none"/></g></svg>';
document.querySelectorAll('.gclip__video').forEach((v) => {
  if (reduce || navigator.connection?.saveData) return;
  const box = v.closest('.gclip');
  // our play/pause button (12-30 Roei), in the look of the visitors' films: it moves this clip only
  const ctl = document.createElement('div');
  ctl.className = 'gclip__ctl';
  ctl.innerHTML = `<button type="button">${CLIP_ICON}</button>`;
  box.prepend(ctl);
  const btn = ctl.firstChild;
  const sign = (on) => { box.classList.toggle('is-running', on); btn.setAttribute('aria-label', on ? t('השהיית הסרטון', 'Pause the film') : t('הפעלת הסרטון', 'Play the film')); };
  sign(false);
  v.muted = true; v.defaultMuted = true; v.loop = true;
  v.addEventListener('playing', () => { v.classList.add('is-playing'); sign(true); });
  v.addEventListener('pause', () => sign(false));
  let shown = false, asked = null; // asked: what the visitor pressed here (true = play), stronger than the switch in the accessibility menu
  const wanted = () => asked ?? !motionOff();
  const load = () => { if (!v.src) { v.preload = 'auto'; v.src = v.dataset.src; } };
  const go = () => {
    if (!shown || !wanted()) { v.pause(); return; }
    load();
    v.play().catch(() => {});
  };
  new IntersectionObserver(([en], io) => { if (en.isIntersecting && wanted()) { load(); io.disconnect(); } }, { rootMargin: '60% 0px' }).observe(v);
  // it runs from the moment its edge comes in, so nobody sees it standing still
  new IntersectionObserver(([en]) => {
    shown = en.isIntersecting;
    if (!shown && v.currentTime) v.currentTime = 0; // gone from the screen: the next visit starts from the beginning
    go();
  }).observe(box);
  btn.addEventListener('click', () => { asked = v.paused; go(); });
  onMotion(() => { asked = null; go(); });
});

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
    const dur = reduce ? 0 : 300;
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

/* ---------- press pulse on every button ---------- */
document.addEventListener('pointerdown', (e) => {
  const el = e.target.closest('.btn, .link, .float, .menu-btn, .carousel__btn, .tabs button, .lightbox__close, .vdialog__close, .contact__ways a');
  if (!el) return;
  el.classList.remove('is-pulse'); void el.offsetWidth; el.classList.add('is-pulse');
  el.addEventListener('animationend', () => el.classList.remove('is-pulse'), { once: true });
}, { passive: true });

/* ---------- lightbox ---------- */
// the works carousel on the home page opens the same lightbox: the biggest WebP in each slide
document.querySelectorAll('.slide__img').forEach((el) => {
  const cap = el.closest('figure')?.querySelector('figcaption')?.textContent.trim() || '';
  el.setAttribute('role', 'button'); el.tabIndex = 0;
  el.setAttribute('aria-label', `${t('הגדלה', 'Enlarge')}: ${cap}`);
  el.dataset.caption = cap;
  el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); el.click(); } });
});
// every other content photo opens large as well, except inside [data-still] (12-31 Roei: the home about photo)
document.querySelectorAll('main picture img').forEach((img) => {
  if (img.closest('.hero__media, .clip, .gclip, [data-full], .slide__img, .video-thumb, [data-still], a, button')) return;
  const pic = img.closest('picture');
  // 12-31 Roei: short general titles (cap="" on <pic>), never the descriptive alt text
  const cap = pic.dataset.caption || img.closest('figure')?.querySelector('figcaption')?.textContent.trim() || '';
  pic.classList.add('zoomable');
  // the button role sits on the img: <picture> may not carry a role
  img.setAttribute('role', 'button'); img.tabIndex = 0;
  img.setAttribute('aria-label', `${t('הגדלה', 'Enlarge')}: ${img.alt || cap}`);
  pic.dataset.caption = cap;
  img.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pic.click(); } });
});
// AVIF where the browser already shows it on the page
const AVIF = () => [...document.images].some((i) => /\.avif$/.test(i.currentSrc));
// the right size for this screen: the smallest file at least as wide as the screen in device pixels
const fullOf = (el) => {
  const s = el.querySelector(`source[type="image/${AVIF() ? 'avif' : 'webp'}"]`);
  const set = s?.getAttribute('srcset') || s?.dataset.srcset || '';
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
// 12-31 Roei: only the photos of the same section (or gallery grid, or works carousel) that are on show, in order
const groupOf = (btn) => {
  const box = btn.closest('.masonry, .carousel__track') || btn.closest('section, article, main');
  return [...box.querySelectorAll(ZOOM)].filter((el) => el.offsetParent !== null && !el.closest('[hidden], [aria-hidden]')); // the endless carousel holds each photo three times: its copies are hidden from assistive tech;
};
const metaOf = (el) => {
  const ti = el.querySelector('img');
  return { src: fullOf(el), thumb: ti?.currentSrc || '', ratio: ti && ti.naturalWidth ? ti.naturalWidth / ti.naturalHeight : 0.8, cap: el.getAttribute('data-caption') || '', alt: ti?.alt || el.getAttribute('data-caption') || '' };
};
document.addEventListener('click', async (e) => {
  const btn = e.target.closest(ZOOM);
  if (!btn || btn.closest('dialog')) return;
  const list = groupOf(btn);
  let at = list.indexOf(btn);
  if (at < 0) at = Math.max(0, list.findIndex((el) => fullOf(el) === fullOf(btn))); // a copy in the carousel
  // never open on an empty frame: wait briefly for the big file, else show the sharp thumbnail already on screen
  await Promise.race([warm(btn), new Promise((r) => setTimeout(r, 350))]);
  const dlg = document.createElement('dialog');
  dlg.className = 'lightbox';
  dlg.setAttribute('aria-label', t('תמונה מוגדלת', 'Enlarged photo'));
  const many = list.length > 1;
  dlg.innerHTML = `<button class="lightbox__close" type="button" aria-label="${t('סגירה', 'Close')}"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="square"><path d="M5 5l14 14M19 5 5 19"/><rect x="10.4" y="10.4" width="3.2" height="3.2" fill="currentColor" stroke="none"/></svg></button>${many ? `<button class="lightbox__nav lightbox__nav--prev" type="button" aria-label="${t('התמונה הקודמת', 'Previous photo')}"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="square"><path d="M9 5l7 7-7 7"/></svg></button><button class="lightbox__nav lightbox__nav--next" type="button" aria-label="${t('התמונה הבאה', 'Next photo')}"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="square"><path d="M9 5l7 7-7 7"/></svg></button>` : ''}<img alt=""><p aria-live="polite"></p>${many ? '<span class="lightbox__count" aria-live="polite"></span>' : ''}`;
  const img = dlg.querySelector('img');
  const cap = dlg.querySelector('p');
  const count = dlg.querySelector('.lightbox__count');
  const show = (k) => {
    at = (k + list.length) % list.length;
    const el = list[at];
    const m = metaOf(el);
    const big = new Image(); big.src = m.src;
    const ready = big.complete && big.naturalWidth;
    img.style.setProperty('--r', m.ratio.toFixed(4));
    img.src = ready ? m.src : (m.thumb || m.src);
    img.alt = m.alt; cap.textContent = m.cap;
    if (count) count.textContent = `${at + 1} ${t('מתוך', 'of')} ${list.length}`;
    if (!ready) warm(el).then(() => { if (list[at] === el) img.src = m.src; });
    // have the neighbours ready before they are asked for
    if (many) { warm(list[(at + 1) % list.length]); warm(list[(at - 1 + list.length) % list.length]); }
  };
  document.body.append(dlg);
  show(at);
  dlg.addEventListener('close', () => dlg.remove());
  dlg.addEventListener('click', (ev) => {
    if (ev.target.closest('.lightbox__nav--next')) return show(at + 1);
    if (ev.target.closest('.lightbox__nav--prev')) return show(at - 1);
    if (ev.target === dlg || ev.target.closest('.lightbox__close')) dlg.close();
  });
  // forward is left in Hebrew and right in English
  dlg.addEventListener('keydown', (ev) => {
    if (!many) return;
    if (ev.key === (EN ? 'ArrowRight' : 'ArrowLeft')) { ev.preventDefault(); show(at + 1); }
    if (ev.key === (EN ? 'ArrowLeft' : 'ArrowRight')) { ev.preventDefault(); show(at - 1); }
  });
  let x0 = null, y0 = 0;
  dlg.addEventListener('touchstart', (ev) => { x0 = ev.touches[0].clientX; y0 = ev.touches[0].clientY; }, { passive: true });
  dlg.addEventListener('touchend', (ev) => {
    if (x0 === null || !many) return;
    const dx = ev.changedTouches[0].clientX - x0, dy = ev.changedTouches[0].clientY - y0;
    x0 = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) show(dx > 0 !== EN ? at + 1 : at - 1);
  }, { passive: true });
  dlg.showModal();
});

/* ---------- gallery on phones: a varied two-column mosaic. Short and square tiles stagger left and right,
   every fifth tile runs across both columns; wide slots take landscape photos and tall slots portrait ones,
   so little is cropped. Each photo's crop point (--fp) keeps heads and the hot iron in frame ---------- */
const shape = (f) => { const i = f.querySelector('img'); const w = +i.getAttribute('width'), h = +i.getAttribute('height'); return w > h * 1.08 ? 'land' : h > w * 1.08 ? 'port' : 'sq'; };
function galleryLayout() {
  const box = document.querySelector('.masonry');
  if (!box) return;
  const figs = [...box.querySelectorAll('figure')];
  const SIZES = ['g-l', 'g-sq', 'g-t', 'g-w', 'g-b'];
  figs.forEach((f) => { f.classList.remove(...SIZES); f.style.order = ''; f.style.gridColumn = ''; f.style.gridRow = ''; });
  if (!matchMedia('(max-width: 759px)').matches) { galleryWide(figs.filter((f) => !f.hidden)); return; }
  const queue = figs.filter((f) => !f.hidden);
  // phones: two columns placed by hand, right column short / left tall, alternating, now and then one photo across both
  const SPAN = { 'g-l': 3, 'g-sq': 4, 'g-t': 5, 'g-w': 4, 'g-b': 6 };
  const PATTERN = ['g-t', 'g-sq', 'g-sq', 'g-l', 'g-w', 'g-t', 'g-sq', 'g-t', 'g-l', 'g-b'];
  const fits = { 'g-l': ['land'], 'g-w': ['land'], 'g-b': ['land'], 'g-t': ['port', 'sq'] };
  const h = [1, 1]; // next free row in column 1 (right) and 2 (left)
  const last = [null, null];
  const put = (f, cls, col, row, span) => { f.classList.add(cls); f.dataset.span = span; f.style.gridColumn = col; f.style.gridRow = row + ' / span ' + span; };
  const even = () => { // stretch the last photo of the shorter column so a wide photo never leaves a hole
    const lo = h[0] < h[1] ? 0 : 1, d = Math.abs(h[0] - h[1]);
    if (!d) return;
    if (!last[lo]) { // nothing to stretch on that side: the lone photo on the other side goes across both columns
      const f = last[1 - lo]; if (!f) return;
      f.style.gridColumn = '1 / span 2'; h[1 - lo] = h[lo] = Math.max(h[0], h[1]); return;
    }
    const f = last[lo], span = +f.dataset.span + d;
    f.style.gridRow = (h[lo] - +f.dataset.span) + ' / span ' + span; f.dataset.span = span; h[lo] += d;
  };
  let k = 0, n = 0;
  let wideBefore = false;
  while (queue.length) {
    // the page runs newest first, so a photo only moves a few places to find a tile of its shape
    const slot = queue[0].dataset.tile === 'wide' && !wideBefore ? 'g-w' : PATTERN[k % PATTERN.length];
    const want = fits[slot];
    // the pieces that are whole only in a wide tile (data-tile) get it first
    const whole = { 'g-w': 'wide', 'g-t': 'tall' }[slot];
    let at = whole ? queue.slice(0, 6).findIndex((f) => f.dataset.tile === whole) : -1;
    if (at < 0) at = want ? queue.slice(0, 6).findIndex((f) => want.includes(shape(f)) && f.dataset.tile !== 'wide') : Math.max(0, queue.slice(0, 6).findIndex((f) => !f.dataset.tile));
    if (at < 0) at = queue.slice(0, 6).findIndex((f) => want.includes(shape(f)));
    let cls = slot;
    if (at < 0) { at = 0; cls = slot === 'g-t' ? 'g-sq' : null; }
    k++;
    if (!cls) continue;
    const [f] = queue.splice(at, 1);
    f.style.order = String(n++);
    wideBefore = cls === 'g-w';
    if (cls === 'g-w' || cls === 'g-b') {
      even();
      put(f, cls, '1 / span 2', h[0], SPAN[cls]); h[0] = h[1] = h[0] + SPAN[cls]; last[0] = last[1] = null;
    } else {
      const c = h[0] <= h[1] ? 0 : 1;
      put(f, cls, String(c + 1), h[c], SPAN[cls]); h[c] += SPAN[cls]; last[c] = f;
    }
  }
  even();
}
/* wider screens (4 or 6 columns): big, tall and wide tiles break the rhythm; the last tiles are all single so they fill
   every gap, and just enough singles are widened for the last row to end full, whatever the filter shows */
function galleryWide(figs) {
  const cols = matchMedia('(min-width: 1100px)').matches ? 6 : 4;
  const PATTERN = cols === 6
    ? { 0: [2, 2], 3: [1, 2], 5: [2, 1], 7: [2, 2], 9: [1, 2], 10: [2, 1] }
    : { 0: [2, 2], 3: [1, 2], 6: [2, 2], 8: [2, 1] };
  const every = cols === 6 ? 12 : 10;
  // the page runs newest first: each tile takes the next photo that suits its shape from the coming few,
  // and becomes a single tile when none does, so no piece loses its head or legs
  const NEAR = 5, free = figs.length - cols * 2;
  const queue = [...figs], tiles = [];
  while (queue.length) {
    const i = tiles.length;
    let [w, h] = (i < free && PATTERN[i % every]) || [1, 1];
    // a photo that is whole only in a wide or tall tile gets one when its turn comes, never two in a row
    const own = queue[0].dataset.tile;
    if (own && i < free && w === h && !tiles[i - 1]?.own) [w, h] = own === 'wide' ? [2, 1] : [1, 2];
    const near = queue.slice(0, NEAR);
    const pick = (tile, side) => { const own = near.findIndex((f) => f.dataset.tile === tile); return own >= 0 ? own : near.findIndex((f) => shape(f) === side && !f.dataset.tile); };
    let at = w > h ? pick('wide', 'land') : h > w ? pick('tall', 'port') : near.findIndex((f) => !f.dataset.tile);
    if (at < 0) { at = 0; if (w !== h) w = h = 1; }
    const [f] = queue.splice(at, 1);
    if (f.dataset.tile && w === h && i < free) [w, h] = f.dataset.tile === 'wide' ? [2, 1] : [1, 2];
    tiles.push({ f, w, h, own: f.dataset.tile });
  }
  // a few singles before the last rows grow along their own shape so the last row ends full
  let short = (cols - (tiles.reduce((sum, t) => sum + t.w * t.h, 0) % cols)) % cols;
  for (let i = 1; short && i < free; i++) {
    const t = tiles[i], side = shape(t.f);
    if (t.w * t.h === 1 && side !== 'sq') { if (side === 'land') t.w = 2; else t.h = 2; short--; i += 2; }
  }
  tiles.forEach(({ f, w, h }, i) => { f.style.order = String(i); f.style.gridColumn = `span ${w}`; f.style.gridRow = `span ${h}`; });
}
galleryLayout();
['(max-width: 759px)', '(min-width: 1100px)'].forEach((q) => matchMedia(q).addEventListener?.('change', galleryLayout));

if (document.readyState === 'complete') startClipVideo();
else addEventListener('load', startClipVideo, { once: true });

/* ---------- motion: intro, embers, scroll-driven forging ---------- */
async function motion() {
  // if any part of the opening fails to arrive, the site opens at once instead of waiting behind the loading screen
  try {
    if (document.querySelector('[data-loader]')) {
      const [{ runLoader }, { bannerFilm }] = await Promise.all([import('./loader.js'), import('./banner-film.js')]);
      const film = bannerFilm();
      await runLoader({ video: film && film.video, film: film && film.ready });
      if (film) film.start();
    } else if (document.querySelector('.page-hero[data-film]')) {
      // an inner page with a film: the photo is up at once, the film is fetched after the page has loaded
      const go = () => import('./banner-film.js').then(({ bannerFilm }) => bannerFilm()?.start()).catch(() => {});
      if (document.readyState === 'complete') go(); else addEventListener('load', go, { once: true });
    }
  } catch (e) {
    document.documentElement.classList.remove('is-loading', 'hero-wait');
  }
  window.__introOver();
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
/* ---------- photo rows: a card that is wholly on screen is bright, the others are dark; CSS fades between the two.
   While no card is whole (mid-swipe) the one showing most is the bright one ---------- */
function lightRow(track, cards, keyOf = (i) => i) {
  const seen = new Map(cards.map((c) => [c, 0]));
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => seen.set(e.target, e.intersectionRatio));
    const best = [];
    cards.forEach((c, i) => { const k = keyOf(i); best[k] = Math.max(best[k] || 0, seen.get(c)); });
    const max = Math.max(...best);
    if (!max) return;
    const min = Math.min(max, 0.97);
    cards.forEach((c, i) => c.classList.toggle('is-lit', best[keyOf(i)] >= min));
    track.classList.add('has-lit');
  }, { root: track, threshold: Array.from({ length: 21 }, (_, i) => i / 20).concat(0.97) });
  cards.forEach((c) => io.observe(c));
}
const carousel = document.querySelector('[data-carousel]');
if (carousel) import('./carousel.js').then((m) => m.initCarousel(carousel, reduce, lightRow));
motion();

/* ---------- in-page links (#contact etc.): glide straight to the section, never caught by the snapping steps ---------- */
// the contact section lands in the middle of the screen (under the header) when it fits; other targets sit under the header
function jumpTop(el) {
  const r = el.getBoundingClientRect();
  const y = r.top + scrollY;
  const room = innerHeight - 76;
  if (el.id === 'contact' && r.height < room) return Math.max(0, Math.min(y - 76 - (room - r.height) / 2, document.documentElement.scrollHeight - innerHeight));
  // taller than the screen (phones): its seam bar stays whole just under the header
  // phones: the sword tip of the seam bar sits 1px under the header
  if (el.id === 'contact') {
    const seam = el.querySelector('.is-seam');
    const hb = document.querySelector('.site-header')?.offsetHeight ?? 76; // the bar is always shown on arrival
    if (seam) return Math.max(0, seam.getBoundingClientRect().top + scrollY + seam.getBoundingClientRect().height * 0.275 - hb - 1);
  }
  return Math.max(0, y - 76);
}
// the keyboard and the screen reader go where the page went
function focusOn(el) {
  const h = el.querySelector('h2') || el;
  if (!h.hasAttribute('tabindex')) h.tabIndex = -1;
  h.focus({ preventScroll: true });
}
if (location.hash === '#contact') addEventListener('load', () => setTimeout(() => {
  const el = document.getElementById('contact');
  if (el) { document.documentElement.classList.remove('steps-snap'); document.dispatchEvent(new CustomEvent('hb:jump')); window.scrollTo({ top: jumpTop(el), behavior: 'auto' }); focusOn(el); }
}, 350));
document.addEventListener('click', (e) => {
  const a = e.target.closest(`a[href^="#"], a[href^="${HOME}#"]`);
  if (!a) return;
  const href = a.getAttribute('href');
  const id = href.split('#')[1];
  if (!id || id === 'main') return; // the skip link keeps its native jump and focus
  if (href.startsWith('/') && location.pathname !== HOME) return;
  const el = document.getElementById(id);
  if (!el) return;
  e.preventDefault();
  const html = document.documentElement;
  window.__hbJumping = true;
  html.classList.remove('steps-snap');
  const top = jumpTop(el);
  let t = 0;
  const done = () => { clearTimeout(t); window.__hbJumping = false; };
  document.dispatchEvent(new CustomEvent('hb:jump')); // the bar stays in place for the whole glide (header.js)
  window.scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' });
  focusOn(el);
  t = setTimeout(done, 2000);
  history.replaceState(null, '', '#' + id);
}, true);

/* ---------- contact form: validates in place, posts to the Vercel function, shows a clear sent / failed state ---------- */
document.querySelectorAll('form[data-contact]').forEach((form) => {
  form.noValidate = true;
  const status = form.querySelector('.form__status');
  const btn = form.querySelector('button[type="submit"]');
  const label = btn.textContent;
  const say = (kind, html) => { status.hidden = false; status.className = 'form__status is-' + kind; status.innerHTML = html; };
  const rules = {
    name: (v) => (v.trim() ? '' : t('נא לכתוב שם', 'Please enter your name')),
    phone: (v) => ((EN ? /^0\d{8,9}$|^\+?\d{9,15}$/ : /^0\d{8,9}$|^\+?972\d{8,9}$/).test(v.replace(/[\s\-()]/g, '')) ? '' : t('נא לכתוב מספר טלפון תקין, למשל 050-1234567', 'Please enter a valid phone number, with the country code if you are abroad')),
    email: (v) => (!v.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? '' : t('כתובת האימייל לא תקינה', 'This email address is not valid')),
  };
  const mark = (input, msg) => {
    const field = input.closest('.field');
    let err = field.querySelector('.field__err');
    if (!msg) { field.classList.remove('is-invalid'); input.removeAttribute('aria-invalid'); if (err) err.remove(); return; }
    if (!err) { err = document.createElement('p'); err.className = 'field__err'; err.id = input.id + '-err'; field.append(err); }
    err.textContent = msg; field.classList.add('is-invalid'); input.setAttribute('aria-invalid', 'true'); input.setAttribute('aria-describedby', err.id);
  };
  const check = (input) => { const r = rules[input.name]; const msg = r ? r(input.value) : ''; mark(input, msg); return !msg; };
  Object.keys(rules).forEach((n) => {
    const input = form.elements[n]; if (!input) return;
    input.addEventListener('input', () => { if (input.closest('.field').classList.contains('is-invalid')) check(input); });
    input.addEventListener('blur', () => { if (input.value) check(input); });
  });
  const toast = () => {
    const back = document.createElement('div');
    back.className = 'sent-pop';
    back.innerHTML = `<div class="sent-pop__box" role="alertdialog" aria-modal="true" aria-labelledby="sent-pop-t" aria-describedby="sent-pop-d" tabindex="-1"><button type="button" class="sent-pop__x" aria-label="${t('סגירה', 'Close')}">✕</button><span class="sent-pop__ok" aria-hidden="true"><img src="/img/hammer-hot.webp" width="245" height="240" alt="" decoding="async"><i class="sent-pop__sp"></i><i class="sent-pop__sp"></i><i class="sent-pop__sp"></i><i class="sent-pop__sp"></i><i class="sent-pop__sp"></i><i class="sent-pop__sp"></i><i class="sent-pop__sp"></i></span><h3 id="sent-pop-t">${t('הפנייה נשלחה בהצלחה!', 'Your message was sent!')}</h3><p id="sent-pop-d">${t('תודה, אחזור אליכם בהקדם.', 'Thank you, I will get back to you soon.')}</p><button type="button" class="btn sent-pop__done">${t('מעולה, תודה', 'Great, thanks')}</button></div>`;
    document.body.append(back);
    const box = back.firstChild;
    const close = () => { clearTimeout(timer); document.removeEventListener('keydown', onKey); back.classList.remove('is-on'); setTimeout(() => back.remove(), 250); btn.focus({ preventScroll: true }); say('ok', t('<strong>✓ הפנייה נשלחה.</strong> אחזור אליכם בהקדם.', '<strong>✓ Message sent.</strong> I will get back to you soon.')); };
    const onKey = (ev) => {
      if (ev.key === 'Escape') { close(); return; }
      clearTimeout(timer); // whoever works with the keyboard closes it in their own time
      if (ev.key !== 'Tab') return;
      const all = [...box.querySelectorAll('button')], first = all[0], end = all[all.length - 1];
      if (ev.shiftKey && document.activeElement === first) { ev.preventDefault(); end.focus(); }
      else if (!ev.shiftKey && document.activeElement === end) { ev.preventDefault(); first.focus(); }
    };
    const timer = setTimeout(close, 5000);
    back.addEventListener('click', (ev) => { if (ev.target === back) close(); });
    box.querySelector('.sent-pop__x').addEventListener('click', close); box.querySelector('.sent-pop__done').addEventListener('click', close);
    document.addEventListener('keydown', onKey);
    requestAnimationFrame(() => { back.classList.add('is-on'); box.querySelector('.sent-pop__done').focus({ preventScroll: true }); });
  };
  const waLink = (data) => 'https://wa.me/972542420588?text=' + encodeURIComponent(`${t('היי אמנון, אני', 'Hi Amnon, I am')} ${data.name || ''}. ${form.elements.topic?.selectedOptions[0]?.text || data.topic || ''}${data.message ? '\n' + data.message : ''}\n${t('טלפון', 'Phone')}: ${data.phone || ''}`);
  // the line above the send button opens the whole privacy notice
  const pop = document.getElementById('privacy-pop');
  form.querySelector('[data-privacy]')?.addEventListener('click', () => pop.showModal());
  pop?.addEventListener('click', (e) => { if (e.target === pop || e.target.closest('[data-close]')) pop.close(); });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (btn.disabled) return;
    const bad = Object.keys(rules).map((n) => form.elements[n]).filter((i) => i && !check(i));
    if (bad.length) { say('error', t('יש לתקן את השדות המסומנים באדום.', 'Please correct the fields marked in red.')); bad[0].focus(); return; }
    const data = Object.fromEntries(new FormData(form));
    btn.disabled = true; btn.classList.add('is-sending'); btn.innerHTML = t('שולח', 'Sending') + '<span class="dots" aria-hidden="true"><i></i><i></i><i></i></span>'; status.hidden = true;
    const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), 25000);
    let res = null, body = {};
    try { res = await fetch(form.action, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ ...data, stamp: await stamp(data.phone) }), signal: ctl.signal }); body = await res.json().catch(() => ({})); } catch {}
    clearTimeout(timer);
    btn.disabled = false; btn.classList.remove('is-sending'); btn.textContent = label;
    if (res && res.ok && body.ok) {
      form.reset();
      // a clean form after a successful send: no red fields, no status line, nothing re-validated on the way out
      form.querySelectorAll('.field.is-invalid').forEach((f) => f.classList.remove('is-invalid'));
      form.querySelectorAll('.field__err').forEach((el) => el.remove());
      form.querySelectorAll('[aria-invalid]').forEach((el) => { el.removeAttribute('aria-invalid'); el.removeAttribute('aria-describedby'); });
      status.hidden = true; status.className = 'form__status'; status.textContent = '';
      if (form.contains(document.activeElement)) document.activeElement.blur();
      toast();
      return;
    }
    if (res && res.status === 400) { say('error', t('נא למלא שם ומספר טלפון תקין.', 'Please enter your name and a valid phone number.')); return; }
    const link = waLink(data), tel = '<a href="tel:+972542420588" dir="ltr">054-242-0588</a>';
    say('error', t(`<strong>✕ השליחה נכשלה.</strong> אפשר <a href="${link}" target="_blank" rel="noopener">לשלוח את אותה הודעה בוואטסאפ</a> או להתקשר ל־${tel}.`,
      `<strong>✕ Sending failed.</strong> You can <a href="${link}" target="_blank" rel="noopener">send the same message on WhatsApp</a> or call ${tel}.`));
  });
});

/* ---------- reviews: a side-scrolling row with the same arrows and progress bar as the carousels ---------- */
const rvList = document.querySelector('.reviews__list');
const rvUi = document.querySelector('[data-reviews-ui]');
if (rvList && rvUi) {
  const bar = rvUi.querySelector('.carousel__progress span');
  const paint = () => {
    const max = rvList.scrollWidth - rvList.clientWidth;
    rvUi.hidden = max < 4;
    bar.style.transform = `scaleX(${max > 0 ? (Math.abs(rvList.scrollLeft) + rvList.clientWidth) / rvList.scrollWidth : 1})`;
  };
  rvList.addEventListener('scroll', paint, { passive: true });
  addEventListener('resize', paint);
  rvUi.querySelectorAll('.carousel__btn').forEach((b) => b.addEventListener('click', () => {
    const card = rvList.querySelector('.review');
    const step = card.getBoundingClientRect().width + parseFloat(getComputedStyle(rvList).columnGap || 0);
    rvList.scrollBy({ left: (b.dataset.dir === 'next' ? -1 : 1) * (EN ? -1 : 1) * step, behavior: reduce ? 'auto' : 'smooth' });
  }));
  paint();
}

/* ---------- home services on phones: swipe row with the same progress bar ---------- */
const svList = document.querySelector('#services .board');
const svUi = document.querySelector('#services .svc-ui');
if (svList && svUi) {
  const bar = svUi.querySelector('span');
  const paint = () => {
    const max = svList.scrollWidth - svList.clientWidth;
    svUi.hidden = max < 12 || !/auto|scroll/.test(getComputedStyle(svList).overflowX); // the corner marks overhang ~8px
    bar.style.transform = `scaleX(${max > 0 ? (Math.abs(svList.scrollLeft) + svList.clientWidth) / svList.scrollWidth : 1})`;
  };
  svList.addEventListener('scroll', paint, { passive: true });
  addEventListener('resize', paint);
  paint();
  lightRow(svList, [...svList.children]);
  // a card reached with the keyboard comes wholly onto the screen
  svList.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) e.target.closest('.board__row')?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'instant' }); });
}

// photo press: keep the pressed look on for at least 450ms so the zoom/light eases in fully instead of flashing
{
  let held = null, t0 = 0;
  const off = () => { if (!held) return; const el = held; held = null; setTimeout(() => el.classList.remove('is-press'), Math.max(0, 220 - (performance.now() - t0))); };
  const press = (e) => { const el = e.target.closest && e.target.closest('a,button,.slide__img'); if (!el || !el.querySelector('img')) return; held = el; t0 = performance.now(); el.classList.add('is-press'); };
  addEventListener('pointerdown', (e) => { if (!isTouch(e)) press(e); }, { passive: true });
  // a finger: only a real tap, so a swipe that starts on a photo just scrolls
  addEventListener('click', (e) => { if (byTouch && e.detail) { press(e); off(); } }, true);
  addEventListener('pointerup', off, { passive: true });
  addEventListener('pointercancel', off, { passive: true });
  // service cards open their page after the zoom has had a moment to show
  document.querySelectorAll('#services .board a').forEach((a) => a.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    e.preventDefault(); a.classList.add('is-press'); setTimeout(() => { location.href = a.href; }, 170);
  }));
}

// any carousel whose cards all fit on screen hides its arrows/progress line
{
  const uis = [...document.querySelectorAll('.carousel__ui')].filter((u) => !u.classList.contains('svc-ui'));
  const check = () => uis.forEach((u) => {
    const sec = u.closest('section') || u.parentElement;
    const track = [...sec.querySelectorAll('*')].find((e) => /auto|scroll/.test(getComputedStyle(e).overflowX) && e.children.length > 1);
    u.hidden = !track || track.scrollWidth - track.clientWidth < 12;
  });
  addEventListener('resize', check); addEventListener('load', check); check();
}

// copyright year follows the calendar
document.querySelectorAll('[data-year]').forEach((e) => { e.textContent = new Date().getFullYear(); });

/* Contact fire: the still image is redrawn on a canvas with noise that scrolls upward, so the flames lick and rise while the coals stay put. Runs only while the fire is on screen; without WebGL or with reduced motion the still image stays. */
(() => {
  const box = document.querySelector('.contact-fire');
  if (!box || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let started = false, visible = false, raf = 0, draw = null;
  const start = () => {
    started = true;
    const cv = document.createElement('canvas');
    const gl = cv.getContext('webgl', { premultipliedAlpha: false, antialias: false });
    if (!gl) return;
    const small = matchMedia('(max-width: 899px)').matches;
    // drawn at the size it is shown (never more than the screen's real pixels): every extra pixel is shader work on each frame
    const shown = box.clientWidth * (small ? 2.3 : Math.max(0.8, 1100 / Math.max(1, box.clientWidth)));
    // flames are soft: a little under the screen's pixels looks the same at half the work
    cv.width = Math.round(Math.min(small ? 840 : 1320, shown * Math.min(devicePixelRatio || 1, small ? 1 : 1.25)) / 3) * 3; cv.height = cv.width / 3;
    gl.viewport(0, 0, cv.width, cv.height);
    const vs = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
    // the noise comes from a small repeating texture, not from maths in the shader: phone GPUs (mediump floats) cannot compute a sin-hash, and the flames stood still there
    // highp where the phone has it: at mediump the slow noise offsets move in visible steps (the flames looked stuck, then jumped)
    const fs = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 v;uniform sampler2D t;uniform sampler2D N;uniform vec4 O;uniform float A;uniform float L;
void main(){vec2 u=vec2(v.x,1.-v.y);float k=smoothstep(.80,.30,u.y)*A;vec2 q=vec2(u.x*18.,u.y*6.)/64.;
float a=texture2D(N,q+vec2(0.,O.x)).r*.65+texture2D(N,q*2.+vec2(.37,O.y)).g*.35-.5;
float b=texture2D(N,q*1.5+vec2(.61,O.z)).g*.65+texture2D(N,q*3.+vec2(.13,O.y)).r*.35-.5;
vec3 c=texture2D(t,u+vec2(a*.032,b*.075)*k).rgb;
c*=1.+.12*(texture2D(N,vec2(u.x*.07,O.w)).b-.5)*k;
// light design: the black behind the flames becomes see-through, the coals stay solid, as a mound that gets lower towards both sides
float m=max(c.r,max(c.g,c.b)),d=abs(u.x-.5);
float a2=max(smoothstep(.06,.75,m),smoothstep(.70+d*.95,.82+d*1.05,u.y));
gl_FragColor=mix(vec4(c,1.),vec4(c/max(mix(m,1.,smoothstep(.66,.8,u.y)),.35),a2),L);}`;
    const sh = (type, src) => { const o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); return o; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const uO = gl.getUniformLocation(pr, 'O'), uA = gl.getUniformLocation(pr, 'A'), uL = gl.getUniformLocation(pr, 'L');
    const noise = new Uint8Array(64 * 64 * 4);
    for (let i = 0; i < noise.length; i++) noise[i] = Math.random() * 256;
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 64, 64, 0, gl.RGBA, gl.UNSIGNED_BYTE, noise);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.uniform1i(gl.getUniformLocation(pr, 'N'), 1);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(gl.getUniformLocation(pr, 't'), 0);
    const img = new Image();
    img.onload = () => {
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      // T is the fire's own clock: it only advances while frames are drawn, so the flames never leap after a pause; amp eases the movement in from the still picture
      let T = 0, amp = 0, last = 0;
      const frame = (dt) => {
        T += dt; amp = Math.min(1, amp + dt / 1.4);
        const e = amp * amp * (3 - 2 * amp);
        gl.uniform1f(uA, e); gl.uniform1f(uL, isLight() ? 1 : 0);
        gl.uniform4f(uO, (T * 0.009) % 1, (T * 0.018) % 1, (T * 0.014) % 1, (T * 0.006) % 1); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      };
      draw = (ms) => {
        raf = 0;
        if (!visible || document.hidden || motionOff()) { last = 0; return; }
        if (!last) last = ms - 33;
        if (ms - last > 24) { frame(Math.min(0.05, (ms - last) * 0.001)); last = ms; }
        raf = requestAnimationFrame(draw);
      };
      onTheme(() => frame(0)); // also when the fire is paused
      window.__fireFrame = frame;
      frame(0);
      box.appendChild(cv); box.classList.add('is-live');
      if (visible) raf = requestAnimationFrame(draw);
    };
    img.src = '/img/contact-fire-2172.webp';
  };
  // prepared well before it comes into view (so the swap from the still picture is never seen), drawn only when near the screen
  const pre = new IntersectionObserver(([e]) => { if (e.isIntersecting) box.classList.add('is-near'); if (e.isIntersecting && !started) { pre.disconnect(); start(); } }, { rootMargin: '1200px 0px' });
  pre.observe(box);
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !started) start();
    if (visible && draw && !raf) raf = requestAnimationFrame(draw);
  }, { rootMargin: '40px 0px' }).observe(box);
  const again = () => { if (!document.hidden && visible && draw && !raf) raf = requestAnimationFrame(draw); };
  document.addEventListener('visibilitychange', again);
  onMotion(again);
})();

/* ---------- footer flower: the footer text always keeps at least 8px from it (the columns make room on the left) ---------- */
{
  const ff = document.querySelector('.footer-flower');
  const foot = ff && ff.closest('.site-footer');
  const grid = foot && foot.querySelector('.footer-grid');
  if (ff && grid) {
    const r = document.createRange();
    const box = () => { const a = ff.getBoundingClientRect(), r = ff.parentElement.getBoundingClientRect(); return { left: a.left, right: a.right, width: a.width, top: r.top, bottom: r.bottom }; };
    const overlap = () => {
      const f = box();
      if (!f.width) return 0;
      let need = 0;
      const walk = document.createTreeWalker(foot, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.data.trim() && !ff.contains(n) ? 1 : 2) });
      for (let n; (n = walk.nextNode());) {
        r.selectNodeContents(n);
        for (const b of r.getClientRects()) if (b.bottom > f.top && b.top < f.bottom) need = Math.max(need, EN ? b.right + 8 - f.left : f.right + 8 - b.left);
      }
      return need;
    };
    let busy = false;
    const fit = () => {
      if (busy) return; busy = true;
      // the flower stands on the footer's bottom edge and travels down from the "באים לחשל" heading
      const h2 = grid.querySelectorAll('h2')[0];
      const rail = ff.parentElement;
      if (h2 && rail) {
        // the rail runs from the "באים לחשל" heading to the footer's end; the flower sticks to the screen bottom inside it
        const fr = foot.getBoundingClientRect(), top = Math.round(h2.getBoundingClientRect().top - fr.top);
        rail.style.top = top + 'px';
        const railH = fr.height - top;
        ff.style.height = Math.round(Math.min(railH * 0.8, innerWidth < 800 ? 340 : 375)) + 'px'; // always the same size, it just travels
      }
      grid.style.paddingInlineEnd = '';
      let pad = 0;
      for (let k = 0; k < 4; k++) { const n = overlap(); if (n <= 0.5) break; pad += Math.ceil(n); grid.style.paddingInlineEnd = pad + 'px'; }
      // the divider line above the legal links stops a little before the flower
      const fb = foot.querySelector('.footer-bottom');
      if (fb) {
        fb.style.marginInlineEnd = '';
        const f = box(), b = fb.getBoundingClientRect(), over = EN ? b.right + 14 - f.left : f.right + 14 - b.left;
        if (f.width && f.top < b.top + 2 && f.bottom > b.top && over > 0) fb.style.marginInlineEnd = Math.ceil(over) + 'px';
      }
      requestAnimationFrame(() => { busy = false; });
    };
    const img = ff.querySelector('img');
    if (img && !img.complete) img.addEventListener('load', fit, { once: true });
    // the footer is far below the first screen: measured in an idle moment after the page is up, not while it starts
    let w = 0;
    const begin = () => new ResizeObserver(() => { if (innerWidth !== w) { w = innerWidth; fit(); } }).observe(foot);
    const later = () => (window.requestIdleCallback ? requestIdleCallback(begin, { timeout: 1500 }) : setTimeout(begin, 400));
    const ready = () => (document.fonts ? document.fonts.ready.then(later) : later());
    if (document.readyState === 'complete') ready(); else addEventListener('load', ready, { once: true });
  }
}

/** A small sum for the server, so that a flood of forms costs whoever sends it. Nothing to see or press (functions/_shared/limit.js, isStamped). Without it the form is sent all the same. */
async function stamp(phone) {
  try {
    const time = Date.now(), text = new TextEncoder(), digits = phone.replace(/\D/g, '');
    for (let from = 0; from < 200000 && Date.now() - time < 4000; from += 256) {
      const tries = Array.from({ length: 256 }, (_, i) => `${time}.${from + i}`);
      const sums = await Promise.all(tries.map((t) => crypto.subtle.digest('SHA-256', text.encode(`${t}|${digits}`))));
      const found = sums.findIndex((sum) => new DataView(sum).getUint32(0) >>> 19 === 0);
      if (found >= 0) return tries[found];
    }
  } catch { /* an old browser */ }
  return '';
}
