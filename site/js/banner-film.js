// Phones: the opening film plays inside the home banner, above the title, instead of a full-screen popup.
// It starts silent (browsers allow nothing else without a tap); sound and pause sit on the film itself.
// When it is over the banner photo comes back.
const END = 45.1; // the film's closing card (logo and address on black) is left out: the page already carries both

const ICON = {
  muted: '<path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z" fill="currentColor"/><path d="M15.5 9.5l5 5M20.5 9.5l-5 5"/>',
  sound: '<path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z" fill="currentColor"/><path d="M15.3 9.2a4 4 0 0 1 0 5.6M17.8 6.7a7.5 7.5 0 0 1 0 10.6"/>',
  pause: '<path d="M8.5 6v12M15.5 6v12"/>',
  play: '<path d="M8 5.5v13l10.5-6.5z" fill="currentColor" stroke-linejoin="miter"/>',
};
const svg = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="square">${ICON[n]}</svg>`;

export function bannerFilm() {
  const hero = document.querySelector('.hero:not(.page-hero)');
  if (!hero || !matchMedia('(max-width:767px) and (max-aspect-ratio:4/5)').matches) return null;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || (navigator.connection && navigator.connection.saveData)) return null;

  const v = document.createElement('video');
  v.className = 'hero__film';
  v.muted = true; v.defaultMuted = true; v.playsInline = true; v.preload = 'auto';
  v.setAttribute('aria-hidden', 'true'); v.tabIndex = -1;
  v.src = '/video/promo-portrait-2.mp4';
  hero.querySelector('.hero__media').append(v);

  const bar = document.createElement('div');
  bar.className = 'hero__film-ctl';
  bar.innerHTML = '<button type="button" data-a="sound"></button><button type="button" data-a="play"></button>';
  const [bSound, bPlay] = bar.children;
  const label = () => {
    bSound.innerHTML = svg(v.muted ? 'muted' : 'sound') + (v.muted ? '<span>הפעלת סאונד</span>' : '');
    bSound.setAttribute('aria-label', v.muted ? 'הפעלת סאונד' : 'השתקת הסרטון');
    // over: only one button stays, to watch it again
    bSound.hidden = over;
    bPlay.innerHTML = svg(v.paused ? 'play' : 'pause') + (over ? '<span>לצפייה חוזרת</span>' : '');
    bPlay.setAttribute('aria-label', over ? 'לצפייה חוזרת בסרטון' : v.paused ? 'הפעלת הסרטון' : 'עצירת הסרטון');
  };

  let started = false, came = false, held = false, over = false, seen = true;
  const play = () => v.play().catch(() => {});
  const show = () => { hero.classList.add('has-film'); if (!bar.isConnected) hero.querySelector('.hero__inner').prepend(bar); label(); };
  const finish = () => {
    if (over) return;
    over = true; v.pause(); v.muted = true;
    hero.classList.remove('has-film');
    label();
  };
  // iPhones fetch nothing until play() is called: it runs silently under the loading screen and is rewound at the start
  const ready = new Promise((r) => { v.addEventListener('playing', r, { once: true }); v.addEventListener('error', r, { once: true }); });
  ready.then(() => { came = !v.error; if (!came) return; if (started) show(); else v.pause(); });
  play();

  v.addEventListener('timeupdate', () => { if (v.currentTime >= END) finish(); });
  v.addEventListener('ended', finish);
  ['play', 'pause', 'volumechange'].forEach((t) => v.addEventListener(t, label));
  bSound.addEventListener('click', () => { v.muted = !v.muted; if (!v.muted && v.paused) { held = false; play(); } });
  bPlay.addEventListener('click', () => {
    if (over) { over = false; held = false; v.currentTime = 0; play(); show(); } else if (v.paused) { held = false; play(); } else { held = true; v.pause(); }
  });
  // rests while the banner is off the screen
  new IntersectionObserver(([en]) => {
    seen = en.isIntersecting;
    if (!started || over || held) return;
    if (seen) play(); else v.pause();
  }, { threshold: 0.15 }).observe(hero);

  return {
    ready,
    start() {
      started = true;
      if (v.error) return;
      if (v.currentTime > 0) v.currentTime = 0;
      if (came) show();
      if (seen) play();
    },
  };
}
