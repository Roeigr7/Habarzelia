// Loading screen of the home page: the hammer strikes (CSS) while the ring closes around it.
// The ring follows what is really arriving: fonts, the film's first frame, and above all the film. It leaves once the film can run without stopping,
// so the visitor goes straight into the moving film (2027-01-02 Roei).
const MIN = 500; // from the first paint: one strike is seen; after that it ends the moment the film can run
const MAX = 7000; // a slow network never holds the visitor longer than this: the site then opens on the film's first frame
const FILM = 60; // the film's part of the ring

export function runLoader({ film, video }) {
  const el = document.querySelector('[data-loader]');
  const html = document.documentElement;
  if (!el) return Promise.resolve();
  if (!html.classList.contains('is-loading')) { el.remove(); return Promise.resolve(); }
  // the page's own way out is for when this code never comes; from here on the time limit below decides
  clearTimeout(window.__bail);
  el.style.animation = 'none';
  const ring = el.querySelector('.loader__ring');
  const sparks = ringSparks(el.querySelector('.loader__sparks'));
  const parts = [
    [15, document.fonts.ready],
    [25, firstFrame()],
    ...(film ? [[FILM, film]] : []),
  ];
  const total = parts.reduce((n, [w]) => n + w, 0);
  let here = 0;
  parts.forEach(([w, p]) => Promise.resolve(p).catch(() => {}).then(() => { here += w / total; }));
  // the film's share grows with the seconds of it that have arrived (it is ready at about one)
  let filmIn = !film;
  if (film) film.then(() => { filmIn = true; });
  const share = () => { if (filmIn) return 0; const b = video.buffered; return (FILM / total) * Math.min(0.9, b.length ? b.end(b.length - 1) : 0); };

  return new Promise((resolve) => {
    let shown = 0, last = performance.now();
    const paint = performance.getEntriesByName && performance.getEntriesByName('first-contentful-paint')[0];
    const born = paint ? paint.startTime : last;
    const end = () => {
      html.classList.remove('is-loading');
      el.classList.add('is-done');
      setTimeout(() => el.remove(), 400);
      resolve();
    };
    const tick = (now) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const age = now - born;
      const ready = here > 0.999 || age > MAX;
      // follows the parts, creeping a little while one is still on its way; once all are here it closes in a fifth of a second
      const goal = Math.min(0.94, here + share() + 0.1 * (1 - Math.exp(-age / 1500)));
      shown = ready ? Math.min(1, shown + dt * 5) : Math.max(shown, shown + (goal - shown) * (1 - Math.exp(-dt * 9)));
      ring.style.setProperty('--p', shown.toFixed(4));
      sparks(shown, dt);
      el.setAttribute('aria-valuenow', String(Math.round(shown * 100)));
      if (shown >= 0.999 && age >= MIN) { end(); return; }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

// the banner opens on its film's first frame (.hero__first, a CSS background): wait until that file can be painted
function firstFrame() {
  const el = document.querySelector('.hero__first'), url = el && /url\("?([^")]+)/.exec(getComputedStyle(el).backgroundImage);
  const im = new Image();
  im.src = url ? url[1] : '';
  return im.decode().catch(() => {});
}

// a few sparks thrown off the hot end of the ring as it moves
function ringSparks(cv) {
  const size = cv.clientWidth, dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = cv.height = Math.round(size * dpr);
  const c = cv.getContext('2d');
  c.scale(dpr, dpr);
  c.lineCap = 'round';
  const mid = size / 2, R = size / 1.4 / 2 - 2; // the canvas is 140% of the ring
  const live = [];
  let due = 0, was = 0;
  return (p, dt) => {
    const a = p * Math.PI * 2 - Math.PI / 2;
    const x = mid + R * Math.cos(a), y = mid + R * Math.sin(a);
    // more while the ring runs, a rare one while it waits
    due += dt * (p > was + 0.0005 ? 42 : 12);
    was = p;
    for (; due >= 1; due--) {
      const out = a + (Math.random() - 0.35) * 1.5, v = 35 + Math.random() * 85;
      live.push({ x, y, vx: Math.cos(out) * v, vy: Math.sin(out) * v, t: 0, max: 0.35 + Math.random() * 0.45, w: 1.1 + Math.random() * 1.2 });
    }
    c.clearRect(0, 0, size, size);
    for (let i = live.length - 1; i >= 0; i--) {
      const s = live[i];
      s.t += dt;
      if (s.t > s.max) { live.splice(i, 1); continue; }
      s.vy += 130 * dt; s.x += s.vx * dt; s.y += s.vy * dt;
      const k = s.t / s.max;
      c.strokeStyle = `rgba(255,${Math.round(225 - 110 * k)},${Math.round(150 - 120 * k)},${(1 - k).toFixed(2)})`;
      c.lineWidth = s.w;
      c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(s.x - s.vx * 0.05, s.y - s.vy * 0.05); c.stroke();
    }
    const g = c.createRadialGradient(x, y, 0, x, y, 9);
    g.addColorStop(0, 'rgba(255,244,214,.95)'); g.addColorStop(0.3, 'rgba(255,190,70,.5)'); g.addColorStop(1, 'rgba(245,130,31,0)');
    c.fillStyle = g; c.fillRect(x - 9, y - 9, 18, 18);
  };
}
