// The opening film fills the home banner behind the title: an upright cut on upright screens (scripts/film-tall.py), a wide one elsewhere (scripts/film-wide.py).
// It starts with sound where the browser allows it. Where it doesn't, it starts silent and the first tap or swipe turns the sound on.
// One button, an icon, mutes and unmutes. When the film is over the banner photo comes back.
// a visitor who muted the film keeps it muted for the rest of the visit
const MUTED = 'hb-film-muted';
const keepMuted = (on) => { try { if (on) sessionStorage.setItem(MUTED, '1'); else sessionStorage.removeItem(MUTED); } catch (e) { /* ignore */ } };
const isKeptMuted = () => { try { return sessionStorage.getItem(MUTED) === '1'; } catch (e) { return false; } };

// the speaker, orange waves leaving it (CSS moves them: a clear call while silent, calm once the sound is on) and a slash while silent
const ICON = '<svg viewBox="0 0 34 24" aria-hidden="true" fill="none" stroke-width="2.2" stroke-linecap="round"><path class="spk" d="M3 9.2h4L12.2 5v14L7 14.8H3z" fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/><g class="waves"><path d="M16.2 9a4.4 4.4 0 0 1 0 6"/><path d="M20 6.2a8.6 8.6 0 0 1 0 11.6"/><path d="M23.8 3.4a13 13 0 0 1 0 17.2"/></g><path class="slash" d="M3.5 3.5l17 17"/></svg>';

// With sound if the browser agrees; silent only when it is the browser that refused, not when play() was merely interrupted.
// Resolves to whether the film is heard.
const playLoud = (v) => {
  v.muted = false;
  return v.play().catch((e) => {
    if (e.name !== 'NotAllowedError') return null;
    v.muted = true;
    return v.play().catch(() => {});
  }).then(() => !v.muted && !v.paused);
};

export function bannerFilm() {
  const hero = document.querySelector('.hero:not(.page-hero)');
  if (!hero) return null;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || (navigator.connection && navigator.connection.saveData)) return null;

  const v = document.createElement('video');
  v.className = 'hero__film';
  v.muted = true; v.playsInline = true; v.preload = 'auto';
  v.setAttribute('aria-hidden', 'true'); v.tabIndex = -1;
  v.src = matchMedia('(max-aspect-ratio:4/5)').matches ? '/video/promo-tall-1.mp4' : innerWidth >= 1100 ? '/video/promo-wide-1920-1.mp4' : '/video/promo-wide-1280-1.mp4';
  hero.querySelector('.hero__media').append(v);

  const bar = document.createElement('div');
  bar.className = 'hero__film-ctl';
  bar.innerHTML = `<button type="button">${ICON}</button>`;
  const btn = bar.firstChild;
  const label = () => {
    bar.classList.toggle('is-silent', v.muted);
    btn.setAttribute('aria-label', v.muted ? 'הפעלת סאונד' : 'השתקת הסרטון');
  };

  let started = false, came = false, over = false, seen = true;
  const silent = () => { v.muted = true; return v.play().catch(() => {}); };
  const loud = () => playLoud(v);
  const show = () => { hero.classList.add('has-film'); hero.querySelector('.hero__inner').prepend(bar); label(); };

  // iPhones fetch nothing until play() is called: it runs silently under the loading screen and is rewound at the start
  const ready = new Promise((r) => { v.addEventListener('playing', r, { once: true }); v.addEventListener('error', r, { once: true }); });
  ready.then(() => { came = !v.error; if (!came) return; if (started) show(); else v.pause(); });
  silent();

  // Where the browser held the sound back, the first tap or swipe on the page turns it on.
  // Links are left out for taps: they lead away from the film. The sound button has its own handler.
  const TAPS = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'];
  let busy = false;
  const stopTaps = () => { TAPS.forEach((t) => removeEventListener(t, tap, true)); swipe.off(); };
  function tap(e) {
    if (busy || !started || !seen || v.error) return;
    if (!swipe.moved() && e.target.closest && e.target.closest('a[href], .hero__film-ctl')) return;
    if (navigator.userActivation && !navigator.userActivation.isActive) return;
    if (!v.muted) { stopTaps(); return; }
    busy = true;
    loud().then((ok) => {
      busy = false;
      if (!ok) return; // refused after all: keep listening
      stopTaps();
      // still near the beginning: start over, so the film is heard from its first word
      if (v.currentTime < 12) v.currentTime = 0;
    });
  }
  const swipe = firstSwipe(() => started && came && seen && v.muted);
  TAPS.forEach((t) => addEventListener(t, tap, true));

  v.addEventListener('ended', () => { over = true; stopTaps(); hero.classList.remove('has-film'); bar.remove(); });
  v.addEventListener('volumechange', label);
  btn.addEventListener('click', () => { stopTaps(); if (v.muted) loud(); else v.muted = true; keepMuted(v.muted); });
  // rests while the banner is off the screen
  new IntersectionObserver(([en]) => {
    seen = en.isIntersecting;
    if (!started || over) return;
    if (seen) v.play().catch((e) => { if (e.name === 'NotAllowedError') silent(); }); else v.pause();
  }, { threshold: 0.15 }).observe(hero);

  return {
    video: v,
    ready,
    start() {
      started = true;
      if (v.error) return;
      if (v.currentTime > 0) v.currentTime = 0;
      if (came) show();
      if (isKeptMuted()) { stopTaps(); if (seen) silent(); } else if (seen) loud().then((ok) => { if (ok) stopTaps(); });
    },
  };
}

// Browsers don't count a scroll as permission for sound, but they do count a swipe that the page handled by itself.
// So the first swipe over the banner (that one only) is moved by this code: the page follows the finger and glides on
// after it, and the touch ends as a plain one. Every later swipe is the browser's own scroll again.
function firstSwipe(wanted) {
  let on = false, moved = false, x0 = 0, y0 = 0, top0 = 0, last = [], raf = 0;
  const to = (y) => window.scrollTo({ top: y, behavior: 'instant' });
  const start = (e) => {
    cancelAnimationFrame(raf);
    moved = false;
    on = e.touches.length === 1 && wanted() && !e.target.closest('.site-header, .hero__film-ctl');
    x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; top0 = scrollY;
    last = [[e.timeStamp, y0]];
  };
  const move = (e) => {
    if (!on) return;
    const { clientX: x, clientY: y } = e.touches[0];
    // a second finger (zoom) or a pull down at the top (refresh) stays with the browser
    if (!moved && (e.touches.length > 1 || (top0 <= 0 && y - y0 > Math.abs(x - x0)))) { on = false; return; }
    if (!e.cancelable) { on = false; return; }
    e.preventDefault();
    if (!moved && Math.hypot(x - x0, y - y0) < 8) return;
    moved = true;
    last.push([e.timeStamp, y]);
    if (last.length > 6) last.shift();
    to(top0 + y0 - y);
  };
  const end = (e) => {
    if (!on || !moved) return;
    on = false;
    const [t1, y1] = last[0], [t2, y2] = last[last.length - 1];
    let v = e.timeStamp - t2 > 80 || t2 === t1 ? 0 : (y1 - y2) / (t2 - t1); // px per ms
    let pos = scrollY, was = performance.now();
    off();
    setTimeout(() => { moved = false; }, 0);
    const glide = (now) => {
      const dt = Math.min(40, now - was);
      was = now;
      pos += v * dt; v *= Math.exp(-dt / 325);
      to(pos);
      if (Math.abs(v) > 0.02) raf = requestAnimationFrame(glide);
    };
    if (v) raf = requestAnimationFrame(glide);
    // the next touch takes over from the glide at once
    addEventListener('touchstart', () => cancelAnimationFrame(raf), { once: true, passive: true });
  };
  const off = () => {
    removeEventListener('touchstart', start);
    removeEventListener('touchmove', move);
    if (!on) removeEventListener('touchend', end);
  };
  addEventListener('touchstart', start, { passive: true });
  addEventListener('touchmove', move, { passive: false });
  addEventListener('touchend', end, { passive: true });
  return { off, moved: () => moved };
}
