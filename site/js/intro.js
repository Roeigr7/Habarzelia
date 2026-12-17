// Opening sequence: the AG anvil-logo is hammered three times (sparks, shake, cooling),
// then flies into the header while the dark screen splits open onto the hero.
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

  // strike point: the anvil face of the AG mark
  const strikePoint = () => {
    const r = stage.getBoundingClientRect();
    const c = canvas.getBoundingClientRect();
    return { x: r.left - c.left + r.width * 0.62, y: r.top - c.top + r.height * 0.6 };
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

    const tl = gsap.timeline({ defaults: { ease: 'power2.out' }, onComplete: finish });

    // a raw, glowing blank in the dark
    gsap.set(logoSvg, { scaleX: 1.35, scaleY: 0.5, opacity: 0, filter: 'blur(8px)', transformOrigin: '50% 62%' });
    gsap.set(hot, { opacity: 1, fill: '#fff3cf' });
    gsap.set(cold, { opacity: 0 });
    gsap.set(flash, { opacity: 0 });

    tl.to(glow, { opacity: 1, scale: 1, duration: 0.6 }, 0)
      .to(logoSvg, { opacity: 1, duration: 0.4 }, 0.05);

    // three blows, unseen: only the flash, the shock and the sparks tell you
    const shapes = [
      { sx: 1.16, sy: 0.74, blur: 4, fill: '#ffe3a1' },
      { sx: 1.05, sy: 0.92, blur: 1.5, fill: '#ffae4a' },
      { sx: 1, sy: 1, blur: 0, fill: '#ff6a24' },
    ];
    let t = 0.45;
    shapes.forEach((s, i) => {
      tl.call(() => strike(i), null, t);
      tl.fromTo(flash, { opacity: 0.85 - i * 0.15 }, { opacity: 0, duration: 0.35, ease: 'power2.out' }, t);
      tl.to(logoSvg, { scaleX: s.sx, scaleY: s.sy, filter: `blur(${s.blur}px)`, duration: 0.14, ease: 'power4.out' }, t);
      tl.to(hot, { fill: s.fill, duration: 0.3 }, t);
      tl.fromTo(glow, { scale: 1.3 }, { scale: 1, duration: 0.5 }, t);
      tl.fromTo(stage, { y: 0 }, { keyframes: [{ y: 7 - i }, { y: -3 }, { y: 1 }, { y: 0 }], duration: 0.24, ease: 'none' }, t);
      t += 0.42 - i * 0.05;
    });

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

    const skipNow = () => { tl.kill(); finish(); };
    skip.addEventListener('click', skipNow);
    addEventListener('keydown', function onKey(e) {
      if (e.key === 'Escape') { removeEventListener('keydown', onKey); skipNow(); }
    });
  });
}
