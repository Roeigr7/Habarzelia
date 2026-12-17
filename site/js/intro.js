// Opening sequence: on a real anvil, a real hammer strikes the glowing AG mark three times
// (flash, sparks, shake), the mark cools to gold and flies into the header while the anvil
// splits open onto the hero. Images are drawn to canvas: decorative, kept out of LCP.
import { gsap } from 'gsap';
import { createSparks } from './sparks.js';

const KEY = 'hb-intro-seen';

export function runIntro() {
  const intro = document.querySelector('[data-intro]');
  if (!intro) return Promise.resolve();
  const html = document.documentElement;
  if (!html.classList.contains('intro-play')) { intro.remove(); return Promise.resolve(); }
  clearTimeout(window.__introFailsafe);

  const stage = intro.querySelector('.intro__stage');
  const hot = intro.querySelector('.intro__hot');
  const cold = intro.querySelector('.intro__cold');
  const logoSvg = intro.querySelector('.intro__logo');
  const glow = intro.querySelector('.intro__glow');
  const flash = intro.querySelector('.intro__flash');
  const seam = intro.querySelector('.intro__seam');
  const halves = intro.querySelectorAll('.intro__half');
  const skip = intro.querySelector('.intro__skip');
  const canvas = intro.querySelector('.intro__sparks');
  const sparks = createSparks(canvas);
  const brandLogo = document.querySelector('.site-header .brand svg');
  const anvils = intro.querySelectorAll('.intro__anvil');
  const hammer = intro.querySelector('.intro__hammer');

  const load = (src) => new Promise((res) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => (img.decode ? img.decode().catch(() => {}) : Promise.resolve()).then(() => res(img));
    img.onerror = () => res(null);
    img.src = src;
  });
  const dpr = Math.min(devicePixelRatio || 1, 2);
  // the anvil is a dark, soft backdrop: 1x is enough, and the second half copies the first
  const drawAnvil = (img) => {
    const [a, b] = anvils;
    const w = innerWidth, h = Math.round(a.getBoundingClientRect().height) || innerHeight;
    a.width = b.width = w; a.height = b.height = h;
    const s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    const dw = img.naturalWidth * s, dh = img.naturalHeight * s;
    a.getContext('2d', { alpha: false }).drawImage(img, (w - dw) / 2, (h - dh) * 0.45, dw, dh);
    b.getContext('2d', { alpha: false }).drawImage(a, 0, 0);
  };
  const drawHammer = (img) => {
    const r = hammer.getBoundingClientRect();
    hammer.width = Math.round(r.width * dpr); hammer.height = Math.round(r.height * dpr);
    hammer.getContext('2d').drawImage(img, 0, 0, hammer.width, hammer.height);
  };
  const timeout = (ms) => new Promise((res) => setTimeout(() => res(null), ms));
  const assets = Promise.race([
    Promise.all([load(window.__anvil || '/img/intro-anvil-960.webp'), load('/img/intro-hammer.webp')]),
    timeout(1600).then(() => [null, null]),
  ]);

  // strike point: the anvil face of the AG mark
  const strikePoint = () => {
    const r = stage.getBoundingClientRect();
    const c = canvas.getBoundingClientRect();
    return { x: r.left - c.left + r.width * 0.55, y: r.top - c.top + r.height * 0.25 };
  };
  const strike = (n) => {
    const p = strikePoint();
    sparks.burst(p.x, p.y, { count: 60 + n * 30, power: 9 + n * 2.5, spread: Math.PI * 1.25, life: 60 + n * 12 });
    sparks.burst(p.x, p.y, { count: 22, power: 4, spread: Math.PI * 0.6, angle: Math.PI, gravity: 0.25, life: 40 });
  };

  if (brandLogo) gsap.set(brandLogo, { opacity: 0 });

  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      try { sessionStorage.setItem(KEY, '1'); } catch (e) { /* ignore */ }
      sparks.destroy();
      intro.remove();
      html.classList.remove('intro-play');
      if (brandLogo) gsap.set(brandLogo, { opacity: 1 });
      resolve();
    };

    let tl = null;
    const skipNow = () => { if (tl) tl.kill(); finish(); };
    skip.addEventListener('click', skipNow);
    addEventListener('keydown', function onKey(e) {
      if (e.key === 'Escape') { removeEventListener('keydown', onKey); skipNow(); }
    });

    assets.then(([anvilImg, hammerImg]) => {
    if (done) return;
    if (anvilImg) drawAnvil(anvilImg);
    const hasHammer = !!hammerImg;
    if (hasHammer) drawHammer(hammerImg);
    tl = gsap.timeline({ defaults: { ease: 'power2.out' }, onComplete: finish });

    // a raw, glowing blank in the dark
    gsap.set(logoSvg, { scaleX: 1.35, scaleY: 0.5, opacity: 0, filter: 'blur(8px)', transformOrigin: '50% 62%' });
    gsap.set(hot, { opacity: 1, fill: '#fff3cf' });
    gsap.set(cold, { opacity: 0 });
    gsap.set(flash, { opacity: 0 });

    if (anvilImg) tl.to(anvils, { opacity: 1, duration: 0.7, ease: 'power1.out' }, 0);
    tl.to(glow, { opacity: 1, scale: 1, duration: 0.6 }, 0)
      .to(logoSvg, { opacity: 1, duration: 0.4 }, 0.05);

    // the hammer comes in raised, pivoting on the (unseen) smith's grip
    const UP = 34;
    if (hasHammer) {
      gsap.set(hammer, { rotation: UP + 14, opacity: 0, x: 40 });
      tl.to(hammer, { opacity: 1, x: 0, rotation: UP, duration: 0.5, ease: 'power2.out' }, 0.1);
    }

    // three blows: each one flattens the blank a little more and cools its colour
    const shapes = [
      { sx: 1.16, sy: 0.74, blur: 4, fill: '#ffe3a1' },
      { sx: 1.05, sy: 0.92, blur: 1.5, fill: '#ffae4a' },
      { sx: 1, sy: 1, blur: 0, fill: '#ff6a24' },
    ];
    let t = 0.72;
    shapes.forEach((s, i) => {
      if (hasHammer) {
        if (i > 0) tl.to(hammer, { rotation: UP - i * 2, duration: 0.24, ease: 'power2.out' }, t - 0.36);
        tl.to(hammer, { rotation: 0, duration: 0.12, ease: 'power3.in' }, t - 0.12);
        tl.to(hammer, { rotation: 7, duration: 0.12, ease: 'power2.out' }, t);
      }
      tl.call(() => strike(i), null, t);
      tl.fromTo(flash, { opacity: 0.85 - i * 0.15 }, { opacity: 0, duration: 0.35, ease: 'power2.out' }, t);
      tl.to(logoSvg, { scaleX: s.sx, scaleY: s.sy, filter: `blur(${s.blur}px)`, duration: 0.14, ease: 'power4.out' }, t);
      tl.to(hot, { fill: s.fill, duration: 0.3 }, t);
      tl.fromTo(glow, { scale: 1.3 }, { scale: 1, duration: 0.5 }, t);
      tl.fromTo([stage, ...anvils], { y: 0 }, { keyframes: [{ y: 6 - i }, { y: -3 }, { y: 1 }, { y: 0 }], duration: 0.24, ease: 'none' }, t);
      t += 0.5 - i * 0.04;
    });
    t -= 0.2;

    // the smith lifts the hammer away
    if (hasHammer) tl.to(hammer, { rotation: UP + 20, x: 60, opacity: 0, duration: 0.5, ease: 'power2.in' }, t - 0.1);

    // cool to the brand gold
    tl.to(cold, { opacity: 1, duration: 0.55 }, t);
    tl.to(hot, { opacity: 0, duration: 0.7 }, t + 0.1);
    tl.to(glow, { opacity: 0.25, duration: 0.7 }, t);

    // a white-hot seam opens across the screen; the mark flies home
    const out = t + 0.55;
    tl.fromTo(seam, { scaleX: 0, opacity: 1 }, { scaleX: 1, duration: 0.35, ease: 'power3.in' }, out - 0.2);
    tl.add(() => {
      if (!brandLogo) return;
      const a = stage.getBoundingClientRect();
      const b = brandLogo.getBoundingClientRect();
      gsap.to(stage, {
        x: b.left + b.width / 2 - (a.left + a.width / 2),
        y: b.top + b.height / 2 - (a.top + a.height / 2),
        scale: b.width / a.width,
        duration: 0.75,
        ease: 'power3.inOut',
      });
    }, out);
    tl.to(halves[0], { yPercent: -100, duration: 0.85, ease: 'power4.inOut' }, out + 0.1);
    tl.to(halves[1], { yPercent: 100, duration: 0.85, ease: 'power4.inOut' }, out + 0.1);
    tl.to(seam, { opacity: 0, scaleY: 6, duration: 0.5 }, out + 0.15);
    tl.to([glow, skip], { opacity: 0, duration: 0.3 }, out);
    tl.to({}, { duration: 0.05 }, out + 0.95);
    });
  });
}
