// The opening film fills the home banner behind the title: an upright cut on upright screens (scripts/film-tall.py), a wide one elsewhere (scripts/film-wide.py).
// The course page has a film of its own in the same way: <section class="page-hero" data-film="course"> (scripts/film-course.py).
// It starts with sound where the browser allows it. Where it doesn't, it starts silent and the first tap or swipe turns the sound on.
// Until it runs, the banner shows the film's own first frame (.hero__first; 12-31 Roei), never another picture.
// One button, an icon, mutes and unmutes. When the film is over, or can never play here, the banner photo stands there.
import { motionOff, onMotion } from './motion-switch.js';
import { t } from './lang.js';

// the words spoken in the film, from the captions of the original (media/promo-1080.mp4), less the 1.44 s cut off its start: [from this second, text]
const SAID = [
  [0, t('בא לכם לשבור קצת את השגרה', 'Feel like breaking the routine a little?')],
  [2.56, t('ללכלך קצת את הידיים', 'Getting your hands a little dirty')],
  [3.51, t('ולעשות משהו שהוא ייחודי והוא רק שלכם?', 'and making something unique that is yours alone?')],
  [6.51, t('אם כן, סדנאות הנפחות והקורסים שלנו הם בדיוק בשבילכם', 'If so, our blacksmithing workshops and courses are made for you')],
  [10.51, ''],
  [11.96, t('בנפחיית הברזליה אנחנו לומדים איך לחשל בברזל בעודו חם', 'At the HaBarzelia smithy we learn to strike the iron while it is hot')],
  [15.51, t('ולהפוך את הברזל לחפץ אומנותי או חפץ שימושי', 'and turn it into a work of art or something useful')],
  [18.96, t('שתוכלו לקחת אותו לביתכם כמזכרת מעצימה', 'that you can take home as an empowering keepsake')],
  [22.51, t('למרות שאני חי את עולם הנפחות יותר מ-25 שנה', 'Although I have lived in the world of blacksmithing for over 25 years')],
  [25.96, t('אני מתרגש כל פעם מחדש', 'I am moved every time anew')],
  [28.01, t('לחשוף אנשים', 'to introduce people')],
  [28.96, t('למלאכה עתיקה ומרתקת זו', 'to this ancient and fascinating craft')],
  [31.51, ''],
  [37.51, t('אז למה אתם מחכים?', 'So what are you waiting for?')],
  [38.96, t('היכנסו לאתר', 'Visit the site')],
  [40.01, t('הירשמו', 'Sign up')],
  [41.51, t('ובואו לחוויה בלתי נשכחת', 'and come for an unforgettable experience')],
];

// the student's words in the course film, from the captions burned into the original
const SAID_COURSE = [
  [0, t('הרבה זמן רציתי לנסות את זה', 'I had wanted to try this for a long time')],
  [2.4, t('זה היה בראש שלי', 'It was on my mind')],
  [3.4, t('והחלטתי שאני אתן לעצמי מתנה ליום הולדת', 'and I decided to give myself a birthday present')],
  [6.4, t('ובאתי להתנסות', 'and came to try it')],
  [8.5, t('יש בזה קטע אומנותי וזה נחמד', 'There is something artistic about it, and that is nice')],
  [10.9, t('וכל אחד יכול לבוא לעשות', 'and anyone can come and do it')],
  [13.4, t('לא צריך לדעת מראש שום דבר', 'You do not need to know anything beforehand')],
  [15.9, t('אמנון מלמד אותנו את כל הטכניקות', 'Amnon teaches us all the techniques')],
  [18.9, t('והוא סבלני', 'and he is patient')],
  [20.4, t('והוא מראה לנו', 'and he shows us')],
  [21.9, t('הוא אחלה מורה', 'He is a great teacher')],
  [22.9, ''],
  [23.9, t('הייתי ממליץ לכל אחד לבוא', 'I would recommend it to anyone')],
  [25.9, t('מנוער עד לאנשים מבוגרים', 'from teens to older people')],
  [29.4, t('זה פשוט כיף', 'It is simply fun')],
  [30.9, ''],
];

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

// No film here: the banner photo takes over, but only once it has arrived; until then the first frame stays
const photoInstead = (hero) => {
  const pic = hero.querySelector('.hero__media picture'), img = pic.querySelector('img');
  // the photo is painted under the first frame, and only then is the frame taken away: no dark moment between the two
  const go = async () => {
    await img.decode().catch(() => {});
    pic.style.cssText = 'opacity:1;transition:none';
    requestAnimationFrame(() => requestAnimationFrame(() => { hero.classList.remove('has-film'); hero.querySelector('.hero__first')?.remove(); }));
  };
  if (img.complete && img.naturalWidth) go(); else img.addEventListener('load', go, { once: true });
};

export function bannerFilm() {
  const hero = document.querySelector('.hero:not(.page-hero), .page-hero[data-film]');
  if (!hero) return null;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || (navigator.connection && navigator.connection.saveData)) { photoInstead(hero); return null; }

  // the element was made, and its film asked for, as soon as the first screen was up (scripts/first-paint.cjs)
  const upright = matchMedia('(max-aspect-ratio:4/5)').matches, course = hero.dataset.film === 'course', said = course ? SAID_COURSE : SAID;
  const early = window.__film, v = early || document.createElement('video');
  v.className = 'hero__film';
  v.setAttribute('aria-hidden', 'true'); v.tabIndex = -1;
  if (!early) {
    const { filmTall, filmWide, filmLarge } = hero.dataset;
    v.muted = true; v.playsInline = true; v.preload = 'auto';
    v.src = upright ? filmTall : (innerWidth >= 1100 && filmLarge) || filmWide;
  }
  // the film lies under its first frame, which goes as soon as the running film is on the screen. Where the film got ahead by then, the still
  // melts away quickly (.is-melting in main.css); a slow melt would show the man twice, because the camera soon moves
  const still = hero.querySelector('.hero__first');
  still.before(v);
  const melt = () => { still.classList.add('is-melting'); setTimeout(() => still.remove(), 200); };
  const uncover = () => {
    if (!v.requestVideoFrameCallback) { const on = () => { if (v.paused || v.seeking || !v.currentTime) return; v.removeEventListener('timeupdate', on); melt(); }; v.addEventListener('timeupdate', on); return; }
    // within the first frames the two are one picture, so the still just goes
    const look = (now, { mediaTime }) => { if (v.paused || v.seeking) v.requestVideoFrameCallback(look); else if (mediaTime <= 0.16) still.remove(); else melt(); };
    v.requestVideoFrameCallback(look);
  };

  // the empty bar is already there (motion-switch.js); the sound button and the captions join it while the film runs
  const bar = hero.querySelector('.hero__film-ctl');
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.innerHTML = ICON;
  // the button floats near the top of the screen while the banner scrolls by, and leaves with its end: it is sticky inside a rail
  // that runs from the button's own place down to the end of the banner (CSS can't know that length)
  const spot = document.createElement('div'), rail = document.createElement('div');
  spot.className = 'hero__snd'; rail.className = 'hero__rail';
  rail.append(btn); spot.append(rail);
  const lay = new ResizeObserver(() => { if (spot.isConnected) rail.style.height = Math.max(56, Math.floor(hero.getBoundingClientRect().bottom - spot.getBoundingClientRect().top - 12)) + 'px'; });
  // once it has left its own place, a soft shade comes up behind it (phones: it passes over the lines of text)
  const away = new IntersectionObserver(([en]) => spot.classList.toggle('is-away', !en.isIntersecting && en.boundingClientRect.top < 100), { rootMargin: '-14px 0px 0px', threshold: 1 });
  const cap = document.createElement('p');
  cap.className = 'hero__cap';
  cap.setAttribute('aria-hidden', 'true'); // the same words are heard in the film
  const words = document.createElement('span');
  cap.append(words);
  v.addEventListener('timeupdate', () => {
    let now = '';
    for (const [from, s] of said) if (v.currentTime >= from) now = s;
    if (words.textContent !== now) words.textContent = now;
  });
  const label = () => {
    bar.classList.toggle('is-silent', v.muted);
    btn.setAttribute('aria-label', v.muted ? t('הפעלת סאונד', 'Turn sound on') : t('השתקת הסרטון', 'Mute the film'));
  };

  let started = false, came = false, over = false, seen = true;
  const silent = () => { v.muted = true; return v.play().catch(() => {}); };
  const loud = () => playLoud(v);
  const show = () => { uncover(); bar.prepend(spot); bar.append(cap); label(); [hero, bar.parentElement].forEach((el) => lay.observe(el)); away.observe(spot); };

  // The film starts only when the browser reckons it can run to its end without stopping (on a slow network the first frame simply stays until then).
  // If the browser stops fetching before it says so, what has come is enough.
  let settle = () => {};
  const ready = new Promise((r) => {
    let idle = 0;
    const wait = () => { clearTimeout(idle); idle = setTimeout(() => { if (v.readyState >= 3) r(); else wait(); }, 4000); };
    if (v.readyState === 4 || v.error) { r(); return; }
    ['canplaythrough', 'error'].forEach((ev) => v.addEventListener(ev, () => { clearTimeout(idle); r(); }, { once: true }));
    v.addEventListener('progress', wait); wait();
    settle = () => { clearTimeout(idle); v.removeEventListener('progress', wait); };
  });
  ready.then(() => { settle(); came = !v.error; if (!came) photoInstead(hero); });
  // iPhones fetch nothing until play() is called: it is started silently at once, and held at its first frame until it is ready
  v.onplaying = () => { if (!started) v.pause(); };
  if (!early) silent(); else if (!v.paused && v.readyState >= 3) v.pause();

  // Where the browser held the sound back, the first tap or swipe on the page turns it on.
  // Links are left out for taps: they lead away from the film. The sound button has its own handler.
  // Keys are left out: whoever moves with the keyboard or a screen reader would get the film's voice over the reading. The button is there for them.
  const TAPS = ['pointerdown', 'pointerup', 'touchend', 'click'];
  let busy = false;
  const stopTaps = () => { TAPS.forEach((ev) => removeEventListener(ev, tap, true)); swipe.off(); };
  function tap(e) {
    if (busy || !seen || v.error) return;
    if (!swipe.moved() && e.target.closest && e.target.closest('a[href], .hero__film-ctl')) return;
    if (motionOff()) return;
    if (navigator.userActivation && !navigator.userActivation.isActive) return;
    // the film is still on its way: the tap is kept as permission for its sound (iPhones grant it only to a film told to play inside the tap itself)
    if (!started) { if (isKeptMuted()) return; v.muted = false; v.play().catch(() => {}); v.pause(); v.muted = true; silent(); return; }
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
  const swipe = firstSwipe(() => started && came && seen && v.muted && !motionOff());
  TAPS.forEach((ev) => addEventListener(ev, tap, true));

  v.addEventListener('ended', () => { over = true; stopTaps(); hero.classList.remove('has-film'); lay.disconnect(); away.disconnect(); spot.remove(); cap.remove(); if (course) bar.remove(); });
  v.addEventListener('volumechange', label);
  btn.addEventListener('click', () => { stopTaps(); if (v.muted) loud(); else v.muted = true; keepMuted(v.muted); });
  // rests while the banner is off the screen
  new IntersectionObserver(([en]) => {
    seen = en.isIntersecting;
    if (!started || over || motionOff()) return;
    if (!seen) { v.pause(); return; }
    // back at the banner after a tap elsewhere on the page: the browser may allow the sound by now
    if (v.muted && !isKeptMuted() && navigator.userActivation && navigator.userActivation.hasBeenActive) loud().then((ok) => { if (ok) stopTaps(); });
    else v.play().catch((e) => { if (e.name === 'NotAllowedError') silent(); });
  }, { threshold: 0.15 }).observe(hero);

  const start = async () => {
    await ready;
    // stopped by the visitor on an earlier visit: its first frame stays, and the film starts if they switch motion back on
    if (motionOff() || started || !came) return;
    started = true;
    if (v.currentTime > 0.2) v.currentTime = 0; // a frame or two in is as good as the start, and winding back costs time
    show();
    if (isKeptMuted()) { stopTaps(); if (seen) silent(); } else if (seen) loud().then((ok) => { if (ok) stopTaps(); });
  };
  onMotion((off) => {
    if (over) return;
    if (off) v.pause();
    else if (!started) start();
    else if (seen) v.play().catch(() => silent());
  });

  return { video: v, ready, start };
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
