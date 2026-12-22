// Opening: the promo film plays as the site loads, with sound where the browser allows it
// (muted otherwise, with sound one tap away) and a clear way out. Shown once per session; skipped for reduced motion.
const KEY = 'hb-intro-seen';

export function introFile() {
  const big = innerWidth >= 900 && !(navigator.connection && navigator.connection.saveData);
  // upright screens get a portrait cut of the film (full frame, captions kept, blurred fill)
  const tall = matchMedia('(max-aspect-ratio: 4/5)').matches;
  return tall ? '/video/promo-portrait-2.mp4' : big ? '/video/promo-1080-2.mp4' : '/video/promo-720-2.mp4';
}

export function runIntro() {
  const intro = document.querySelector('[data-intro]');
  if (!intro) return Promise.resolve();
  const html = document.documentElement;
  if (!html.classList.contains('intro-play')) { intro.remove(); return Promise.resolve(); }
  clearTimeout(window.__introFailsafe);

  const video = intro.querySelector('.intro__video');
  const bar = intro.querySelector('.intro__bar span');
  const skip = intro.querySelector('.intro__skip');
  const sound = intro.querySelector('.intro__sound');

  // mark it seen the moment it starts, so leaving mid-film (menu, back, reload) never replays it
  try { sessionStorage.setItem(KEY, '1'); } catch (e) { /* ignore */ }

  return new Promise((resolve) => {
    let done = false;
    let raf = 0;
    const finish = () => {
      if (done) return;
      done = true;
      // silence at once, before the fade
      video.muted = true;
      video.volume = 0;
      try { sessionStorage.setItem(KEY, '1'); } catch (e) { /* ignore */ }
      cancelAnimationFrame(raf);
      intro.style.transition = 'opacity .7s ease';
      intro.style.opacity = '0';
      html.classList.remove('intro-play');
      // the page is usable at once; the film fades out over it
      resolve();
      setTimeout(() => { video.pause(); video.removeAttribute('src'); video.load(); intro.remove(); }, 750);
    };

    const tick = () => {
      if (video.duration) bar.style.transform = `scaleX(${video.currentTime / video.duration})`;
      raf = requestAnimationFrame(tick);
    };

    // if the film can't start soon (slow network, blocked autoplay), go straight to the site
    const giveUp = setTimeout(finish, 3500);
    video.addEventListener('playing', () => {
      clearTimeout(giveUp);
      intro.classList.add('is-playing');
      raf = requestAnimationFrame(tick);
    }, { once: true });
    video.addEventListener('ended', finish);
    video.addEventListener('error', finish);

    // the loading screen may already have started fetching it
    if (!video.getAttribute('src')) video.src = introFile();
    video.preload = 'auto';
    const label = () => {
      sound.setAttribute('aria-pressed', String(!video.muted));
      sound.textContent = video.muted ? 'הפעלת סאונד' : 'השתקה';
      sound.classList.toggle('is-muted', video.muted);
    };
    // try with sound first; browsers that block sound before a tap get the film muted,
    // with the sound button standing out so one tap turns it on
    video.muted = false;
    const p = video.play();
    if (p && p.catch) {
      p.then(label).catch(() => {
        video.muted = true;
        label();
        const q = video.play();
        if (q && q.catch) q.catch(finish);
      });
    } else label();

    let soundTouched = false;
    sound.addEventListener('click', () => {
      soundTouched = true;
      video.muted = !video.muted;
      label();
    });
    skip.addEventListener('click', finish);
    intro.querySelector('.intro__close')?.addEventListener('click', finish);
    // a real swipe (not a short brush) up or sideways leaves the film for the site
    let sx = 0, sy = 0;
    intro.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    intro.addEventListener('touchmove', (e) => {
      e.preventDefault();
      const t = e.touches[0];
      if (Math.abs(t.clientY - sy) > 60 || Math.abs(t.clientX - sx) > 80) finish();
    }, { passive: false });
    // on a computer, a firm scroll does the same
    let wheel = 0;
    intro.addEventListener('wheel', (e) => { e.preventDefault(); wheel += Math.abs(e.deltaY); if (wheel > 120) finish(); }, { passive: false });
    // sound is the default: if the browser started the film muted, the first touch or click on
    // it turns the sound on (that touch is what browsers wait for); the button then mutes it
    const wake = (e) => {
      if (done || (e.target.closest && e.target.closest('button')) || !video.muted || soundTouched) return;
      soundTouched = true; video.muted = false; video.volume = 1; label();
      if (video.paused) video.play().catch(() => {});
    };
    ['pointerup', 'touchend', 'keydown'].forEach((t) => addEventListener(t, wake, { capture: true }));
    addEventListener('keydown', function onKey(e) {
      if (e.key === 'Escape') { removeEventListener('keydown', onKey); finish(); }
    });
    skip.focus({ preventScroll: true });
  });
}
