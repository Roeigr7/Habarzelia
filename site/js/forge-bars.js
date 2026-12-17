// Forged bars: a clean steel line across the column ending in a scroll-family finial
// (C-scroll, under-scroll, S-scroll, hook, spear and scroll after a twisted section). Built as a
// filled outline so the finial can taper; the bar itself stays one even thickness.
const NS = 'http://www.w3.org/2000/svg';
export const BAR_H = 120;
const Y = 60;
const BAR_W = 8;

// walk a centreline by arc length: k(s) is the curvature, w(s) the width
function walk(x, y, heading, steps, ds, k, w) {
  const pts = [];
  let h = heading;
  for (let i = 0; i <= steps; i++) {
    const s = i / steps;
    pts.push([x, y, w(s)]);
    h += k(s) * ds;
    x += Math.cos(h) * ds;
    y += Math.sin(h) * ds;
  }
  return pts;
}
const lerp = (a, b, t) => a + (b - a) * t;
const LEFT = Math.PI;

// scroll-family finials with open, generous turns that still sit close to the line
const sc = (k0, k1, pw) => (s) => k0 + k1 * Math.pow(s, pw);
const taper = (to, pw) => (s) => lerp(BAR_W, to, Math.pow(s, pw));
const TERMINALS = {
  // C-scroll rolled up over the bar
  curl: (x0) => walk(x0, Y, LEFT, 120, 2.2, sc(0.006, 0.062, 1.5), taper(2.6, 1.3)),
  // the same scroll rolled under
  under: (x0) => walk(x0, Y, LEFT, 120, 2.2, (s) => -sc(0.006, 0.062, 1.5)(s), taper(2.6, 1.3)),
  // S-scroll: a soft dip, then rolls up
  eye: (x0) => walk(x0, Y, LEFT, 140, 2.1, (s) => (s < 0.3 ? -0.022 * Math.sin((s / 0.3) * Math.PI) : 0.004 + 0.07 * Math.pow((s - 0.3) / 0.7, 1.5)), taper(2.6, 1.4)),
  // an open hook turned down, thinning to a point
  leaf: (x0) => walk(x0, Y, LEFT, 80, 2, (s) => -(0.01 + 0.04 * s), taper(2.8, 1.2)),
  // diamond spear point
  spear: (x0) => walk(x0, Y, LEFT, 40, 1.2, () => 0, (s) => (s < 0.3 ? lerp(BAR_W, 4, s / 0.3) : s < 0.55 ? lerp(4, 17, (s - 0.3) / 0.25) : lerp(17, 0.8, (s - 0.55) / 0.45))),
  // twisted bar finished with a scroll
  ball: (x0) => walk(x0, Y, LEFT, 120, 2.2, sc(0.006, 0.062, 1.5), taper(2.6, 1.3)),
};
const START = { curl: 150, under: 150, eye: 190, leaf: 120, spear: 70, ball: 150 };
// a twisted section forged in just before the finial
const TWIST = { spear: 150, curl: 0, under: 0, eye: 0, leaf: 0, ball: 130 };
const ALIAS = { scroll: 'curl', snail: 'under', sscroll: 'eye', twist: 'spear', penny: 'ball' };

function outline(pts) {
  const L = [], R = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    let tx = b[0] - a[0], ty = b[1] - a[1];
    const n = Math.hypot(tx, ty) || 1; tx /= n; ty /= n;
    const [x, y, w] = pts[i];
    L.push([x - ty * w / 2, y + tx * w / 2]);
    R.push([x + ty * w / 2, y - tx * w / 2]);
  }
  const f = (p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
  const tip = pts[pts.length - 1];
  return `M${L.map(f).join('L')}A${(tip[2] / 2).toFixed(1)} ${(tip[2] / 2).toFixed(1)} 0 0 1 ${f(R[R.length - 1])}L${R.reverse().map(f).join('L')}Z`;
}
const line = (pts) => `M${pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('L')}`;

let uid = 0;
const el = (tag, attrs, parent) => {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.append(e);
  return e;
};

// builds (or rebuilds for a new width) one bar; returns the parts the scroll animation drives
export function buildBar(svg, rect) {
  const raw = ALIAS[svg.dataset.forge] || svg.dataset.forge;
  const kind = raw in TERMINALS ? raw : 'curl';
  const r = rect || svg.getBoundingClientRect();
  const W = r.height ? Math.max(460, Math.round((r.width / r.height) * BAR_H)) : 1200;
  svg.setAttribute('viewBox', `0 0 ${W} ${BAR_H}`);
  svg.textContent = '';
  const id = `fb${uid++}`;
  const x0 = START[kind];
  const run = [];
  const tw = TWIST[kind] || 0;
  for (let x = W - 6; x > x0 + tw; x -= 12) run.push([x, Y, BAR_W]);
  // twisted section: the square bar pinches and swells as its corners turn
  const marks = [];
  if (tw) {
    const n = Math.round(tw / 3);
    for (let i = 0; i <= n; i++) {
      const x = x0 + tw - (i / n) * tw;
      const ph = (i / n) * tw / 16;
      run.push([x, Y, BAR_W * (1.05 + 0.4 * Math.abs(Math.cos(ph * Math.PI)))]);
    }
    for (let x = x0 + tw - 8; x > x0 + 4; x -= 16) marks.push(`M${(x + 4.5).toFixed(1)} ${Y - BAR_W}L${(x - 4.5).toFixed(1)} ${Y + BAR_W}`);
  }
  const term = TERMINALS[kind](x0);
  const pts = run.concat(term);
  let shape = outline(pts);
  const end = term[term.length - 1];

  const defs = el('defs', {}, svg);
  const heat = el('linearGradient', { id: `${id}h`, gradientUnits: 'userSpaceOnUse', x1: 0, y1: 0, x2: W, y2: 0 }, defs);
  [[0, '#fff4d6'], [0.025, '#ffd27a'], [0.09, '#ff9d2e'], [0.28, '#ff5a1f'], [0.7, '#c2401a'], [1, '#8a2c12']].forEach(([o, c]) => el('stop', { offset: o, 'stop-color': c }, heat));
  const hotGlow = el('radialGradient', { id: `${id}g` }, defs);
  [[0, '#fffbe8', 1], [0.35, '#ffd27a', 0.85], [1, '#ff7a1f', 0]].forEach(([o, c, a]) => el('stop', { offset: o, 'stop-color': c, 'stop-opacity': a }, hotGlow));
  const mask = el('mask', { id: `${id}m`, maskUnits: 'userSpaceOnUse', x: 0, y: -100, width: W, height: BAR_H + 200 }, defs);
  const centre = line(pts);
  const reveal = el('path', { d: centre, fill: 'none', stroke: '#fff', 'stroke-width': 22, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, mask);
  const clip = el('clipPath', { id: `${id}c` }, defs);
  el('path', { d: shape }, clip);

  // cold iron: one flat steel tone
  el('path', { class: 'bar-cold', d: shape, fill: '#4a4642' }, svg);
  // hot iron, revealed along the bar by the mask
  const hot = el('g', { mask: `url(#${id}m)` }, svg);
  el('path', { class: 'bar-hot', d: shape, fill: `url(#${id}h)` }, hot);
  // the turned edges of the twist, shaded on both the cold and the hot metal
  if (marks.length) el('path', { d: marks.join(''), stroke: '#000', 'stroke-opacity': 0.5, 'stroke-width': 2.2, fill: 'none', 'clip-path': `url(#${id}c)` }, svg);
  // white heat right at the tip, kept inside the metal
  const core = el('circle', { r: 20, fill: `url(#${id}g)`, 'clip-path': `url(#${id}c)`, opacity: 0 }, svg);
  // the glow it throws onto the wall
  const halo = el('circle', { r: 26, fill: `url(#${id}g)`, opacity: 0, class: 'bar-halo' }, svg);
  const L = reveal.getTotalLength();
  reveal.style.strokeDasharray = `${L} ${L}`;
  reveal.style.strokeDashoffset = L;
  svg.__bar = { svg, W, L, reveal, heat, core, halo };
  return svg.__bar;
}

export function buildBars() {
  return [...document.querySelectorAll('[data-forge]')].map(buildBar);
}
