// Phones: an upright cut of the opening film (scripts/film-tall.py) fills the home banner behind the title, instead of a full-screen popup.
// It starts with sound where the browser allows it. Where it doesn't, it starts silent and the first tap turns the sound on.
// One button, an icon, mutes and unmutes. When the film is over the banner photo comes back.
const ICON = {
  muted: '<path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z" fill="currentColor"/><path d="M15.5 9.5l5 5M20.5 9.5l-5 5"/>',
  sound: '<path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z" fill="currentColor"/><path d="M15.3 9.2a4 4 0 0 1 0 5.6M17.8 6.7a7.5 7.5 0 0 1 0 10.6"/>',
};
const svg = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="square">${ICON[n]}</svg>`;

export function bannerFilm() {
  const hero = document.querySelector('.hero:not(.page-hero)');
  if (!hero || !matchMedia('(max-width:767px) and (max-aspect-ratio:4/5)').matches) return null;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || (navigator.connection && navigator.connection.saveData)) return null;

  const v = document.createElement('video');
  v.className = 'hero__film';
  v.muted = true; v.playsInline = true; v.preload = 'auto';
  v.setAttribute('aria-hidden', 'true'); v.tabIndex = -1;
  v.src = '/video/promo-tall-1.mp4';
  hero.querySelector('.hero__media').append(v);

  const bar = document.createElement('div');
  bar.className = 'hero__film-ctl';
  bar.innerHTML = '<button type="button"></button>';
  const btn = bar.firstChild;
  const label = () => {
    btn.innerHTML = svg(v.muted ? 'muted' : 'sound');
    btn.setAttribute('aria-label', v.muted ? 'הפעלת סאונד' : 'השתקת הסרטון');
  };

  let started = false, came = false, over = false, seen = true;
  const silent = () => { v.muted = true; return v.play().catch(() => {}); };
  // with sound if the browser agrees, otherwise the same film silent
  const loud = () => { v.muted = false; return v.play().catch((e) => { if (e.name === 'NotAllowedError') return silent(); }); };
  const show = () => { hero.classList.add('has-film'); hero.querySelector('.hero__inner').prepend(bar); label(); };

  // iPhones fetch nothing until play() is called: it runs silently under the loading screen and is rewound at the start
  const ready = new Promise((r) => { v.addEventListener('playing', r, { once: true }); v.addEventListener('error', r, { once: true }); });
  ready.then(() => { came = !v.error; if (!came) return; if (started) show(); else v.pause(); });
  silent();

  // Where the browser held the sound back, the first tap on the page turns it on (a scroll is not a tap for the browser).
  // Links are left out: they lead away from the film. The sound button has its own handler.
  const TAPS = ['pointerup', 'touchend', 'click', 'keydown'];
  const stopTaps = () => TAPS.forEach((t) => removeEventListener(t, tap, true));
  function tap(e) {
    if (!started || !came || !seen || (e.target.closest && e.target.closest('a[href], .hero__film-ctl'))) return;
    if (navigator.userActivation && !navigator.userActivation.isActive) return;
    stopTaps();
    if (!v.muted) return;
    // still near the beginning: start over, so the film is heard from its first word
    if (v.currentTime < 12) v.currentTime = 0;
    loud();
  }
  TAPS.forEach((t) => addEventListener(t, tap, true));

  v.addEventListener('ended', () => { over = true; stopTaps(); hero.classList.remove('has-film'); bar.remove(); });
  v.addEventListener('volumechange', label);
  btn.addEventListener('click', () => { stopTaps(); if (v.muted) loud(); else v.muted = true; });
  // rests while the banner is off the screen
  new IntersectionObserver(([en]) => {
    seen = en.isIntersecting;
    if (!started || over) return;
    if (seen) v.play().catch(silent); else v.pause();
  }, { threshold: 0.15 }).observe(hero);

  return {
    video: v,
    ready,
    start() {
      started = true;
      if (v.error) return;
      if (v.currentTime > 0) v.currentTime = 0;
      if (came) show();
      if (seen) loud();
    },
  };
}
