// Loading screen of the home page: the hammer strikes (CSS) while the ring closes around it.
// The ring follows what is really arriving: fonts, the banner photo, the page itself, the animation code and the film.
const MIN = 1500; // one whole strike is always seen
const MAX = 4500; // a slow network never holds the visitor longer than this

export function runLoader({ film }) {
  const el = document.querySelector('[data-loader]');
  const html = document.documentElement;
  if (!el) return Promise.resolve();
  if (!html.classList.contains('is-loading')) { el.remove(); return Promise.resolve(); }
  const arc = el.querySelector('.loader__arc');
  const photo = document.querySelector('.hero__media img');
  const parts = [
    [15, document.fonts.ready],
    [25, photo.decode().catch(() => {})],
    [25, new Promise((r) => (document.readyState === 'complete' ? r() : addEventListener('load', r, { once: true })))],
    [15, import('./scroll.js')],
    ...(film ? [[20, film]] : []),
  ];
  const total = parts.reduce((n, [w]) => n + w, 0);
  let got = 0;
  parts.forEach(([w, p]) => Promise.resolve(p).catch(() => {}).then(() => { got += w / total; }));

  return new Promise((resolve) => {
    let shown = 0, last = performance.now();
    const born = last;
    const end = () => {
      html.classList.remove('is-loading');
      el.classList.add('is-done');
      setTimeout(() => el.remove(), 600);
      resolve();
    };
    const tick = (now) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const age = now - born;
      const ready = got > 0.999 || age > MAX;
      // never ahead of the shortest showing, and it keeps creeping a little while a part is still on its way
      const goal = ready ? Math.min(1, age / (MIN - 250)) : Math.min(0.94, got + 0.1 * (1 - Math.exp(-age / 1500)), age / (MIN - 250));
      shown = Math.max(shown, Math.min(1, shown + (goal - shown) * (1 - Math.exp(-dt * 9)) + (ready ? dt * 0.4 : 0)));
      arc.style.strokeDashoffset = String(100 * (1 - shown));
      el.setAttribute('aria-valuenow', String(Math.round(shown * 100)));
      if (shown >= 0.999 && age >= MIN) { setTimeout(end, 120); return; }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}
