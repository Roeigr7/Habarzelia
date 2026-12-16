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
  const hammer = intro.querySelector('.intro__hammer');
  const hot = intro.querySelector('.intro__hot');
  const cold = intro.querySelector('.intro__cold');
  const logoSvg = intro.querySelector('.intro__logo');
  const glow = intro.querySelector('.intro__glow');
  const halves = intro.querySelectorAll('.intro__half');
  const skip = intro.querySelector('.intro__skip');
  const canvas = intro.querySelector('.intro__sparks');
  const sparks = createSparks(canvas);
  const brandLogo = document.querySelector('.site-header .brand svg');

  // strike point = anvil face of the logo (≈81% x, 57% y of the mark)
  const strikePoint = () => {
    const r = stage.getBoundingClientRect();
    const c = canvas.getBoundingClientRect();
    return { x: r.left - c.left + r.width * 0.8, y: r.top - c.top + r.height * 0.575 };
  };

  const strike = (n) => {
    const p = strikePoint();
    sparks.burst(p.x, p.y, { count: 46 + n * 22, power: 8 + n * 2.2, spread: Math.PI * 1.1, life: 55 + n * 10 });
    sparks.burst(p.x, p.y, { count: 18, power: 4, spread: Math.PI * 0.5, angle: Math.PI, gravity: 0.25, life: 40 });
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

    // unformed, glowing lump
    gsap.set(logoSvg, { scaleX: 1.22, scaleY: 0.62, filter: 'blur(5px)', transformOrigin: '50% 70%' });
    gsap.set(hot, { opacity: 1, fill: '#fff3cf' });
    gsap.set(cold, { opacity: 0 });
    gsap.set(hammer, { rotate: 38, opacity: 0, transformOrigin: '96% 50%' });

    tl.to(glow, { opacity: 0.9, duration: 0.5 }, 0)
      .to(hammer, { opacity: 1, duration: 0.25 }, 0.05);

    const shapes = [
      { sx: 1.12, sy: 0.8, blur: 3, fill: '#ffd27a' },
      { sx: 1.04, sy: 0.93, blur: 1.2, fill: '#ff8a2a' },
      { sx: 1, sy: 1, blur: 0, fill: '#ff5a1f' },
    ];
    let t = 0.3;
    shapes.forEach((s, i) => {
      // raise
      tl.to(hammer, { rotate: 42, duration: 0.26, ease: 'power2.out' }, t);
      // swing down
      tl.to(hammer, { rotate: -3, duration: 0.14, ease: 'power3.in' }, t + 0.26);
      const hit = t + 0.4;
      tl.call(() => strike(i), null, hit);
      tl.to(logoSvg, { scaleX: s.sx, scaleY: s.sy, filter: `blur(${s.blur}px)`, duration: 0.12, ease: 'power4.out' }, hit);
      tl.to(hot, { fill: s.fill, duration: 0.25 }, hit);
      tl.fromTo(glow, { scale: 1.25, opacity: 1 }, { scale: 1, opacity: 0.75, duration: 0.45 }, hit);
      tl.fromTo(stage, { x: 0, y: 0 }, { keyframes: [{ x: -6, y: 4 }, { x: 5, y: -3 }, { x: -2, y: 1 }, { x: 0, y: 0 }], duration: 0.22, ease: 'none' }, hit);
      tl.to(hammer, { rotate: 6, duration: 0.12 }, hit);
      t = hit + 0.2;
    });

    // cool to the brand gold
    tl.to(hammer, { rotate: 60, x: '30%', y: '-40%', opacity: 0, duration: 0.45, ease: 'power2.in' }, t + 0.05);
    tl.to(cold, { opacity: 1, duration: 0.5 }, t);
    tl.to(hot, { opacity: 0, duration: 0.6 }, t + 0.1);
    tl.to(glow, { opacity: 0.3, duration: 0.6 }, t);

    // fly the logo to the header & split the screen open
    const out = t + 0.6;
    tl.add(() => {
      if (!brandLogo) return;
      const a = stage.getBoundingClientRect();
      const b = brandLogo.getBoundingClientRect();
      gsap.to(stage, {
        x: b.left + b.width / 2 - (a.left + a.width / 2),
        y: b.top + b.height / 2 - (a.top + a.height / 2),
        scale: b.width / a.width,
        duration: 0.7,
        ease: 'power3.inOut',
      });
    }, out);
    tl.to(halves[0], { yPercent: -100, duration: 0.8, ease: 'power3.inOut' }, out + 0.15);
    tl.to(halves[1], { yPercent: 100, duration: 0.8, ease: 'power3.inOut' }, out + 0.15);
    tl.to([glow, skip], { opacity: 0, duration: 0.3 }, out);
    tl.to({}, { duration: 0.05 }, out + 0.95);

    const skipNow = () => { tl.kill(); finish(); };
    skip.addEventListener('click', skipNow);
    addEventListener('keydown', function onKey(e) {
      if (e.key === 'Escape') { removeEventListener('keydown', onKey); skipNow(); }
    });
  });
}
