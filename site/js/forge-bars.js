// Forged bars: a clean steel line across the column ending in a small finial
// (curl, under-curl, eye, leaf, spear, ball). Built as a filled outline so the finial can
// taper; the bar itself stays one even thickness.
const NS = 'http://www.w3.org/2000/svg';
export const BAR_H = 120;
const Y = 60;
const BAR_W = 7;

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

// small, clean finials: each starts at (x0, Y) heading left and stays close to the line
const TERMINALS = {
  // a tight scroll rolled up over the bar
  curl: (x0) => walk(x0, Y, LEFT, 90, 1.25, (s) => 0.03 + 0.17 * Math.pow(s, 1.5), (s) => lerp(BAR_W, 3, Math.pow(s, 1.4))),
  // the same scroll rolled under
  under: (x0) => walk(x0, Y, LEFT, 90, 1.25, (s) => -(0.03 + 0.17 * Math.pow(s, 1.5)), (s) => lerp(BAR_W, 3, Math.pow(s, 1.4))),
  // a small closed eye
  eye: (x0) => walk(x0, Y, LEFT, 72, (2 * Math.PI * 11) / 72, () => 1 / 11, () => BAR_W - 1),
  // a short forged leaf
  leaf: (x0) => walk(x0, Y, LEFT, 40, 1.3, () => 0, (s) => (s < 0.2 ? lerp(BAR_W, 3.5, s / 0.2) : 3.5 + 11 * Math.sin(Math.PI * (s - 0.2) / 0.8) * (1 - (s - 0.2) * 0.4))),
  // a spear point
  spear: (x0) => walk(x0, Y, LEFT, 40, 1.2, () => 0, (s) => (s < 0.3 ? lerp(BAR_W, 4, s / 0.3) : s < 0.55 ? lerp(4, 17, (s - 0.3) / 0.25) : lerp(17, 0.8, (s - 0.55) / 0.45))),
  // a ball end
  ball: (x0) => walk(x0, Y, LEFT, 16, 1.4, () => 0, (s) => lerp(BAR_W, 5, s)),
};
const START = { curl: 70, under: 70, eye: 60, leaf: 80, spear: 70, ball: 50 };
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
export function buildBar(svg) {
  const raw = ALIAS[svg.dataset.forge] || svg.dataset.forge;
  const kind = raw in TERMINALS ? raw : 'curl';
  const r = svg.getBoundingClientRect();
  const W = r.height ? Math.max(460, Math.round((r.width / r.height) * BAR_H)) : 1200;
  svg.setAttribute('viewBox', `0 0 ${W} ${BAR_H}`);
  svg.textContent = '';
  const id = `fb${uid++}`;
  const x0 = START[kind];
  const run = [];
  for (let x = W - 6; x > x0; x -= 12) run.push([x, Y, BAR_W]);
  const term = TERMINALS[kind](x0);
  const pts = run.concat(term);
  let shape = outline(pts);
  const end = term[term.length - 1];
  if (kind === 'ball') shape += `M${end[0] + 3} ${Y}a7.5 7.5 0 1 0 -15 0a7.5 7.5 0 1 0 15 0Z`;

  const defs = el('defs', {}, svg);
  const heat = el('linearGradient', { id: `${id}h`, gradientUnits: 'userSpaceOnUse', x1: 0, y1: 0, x2: W, y2: 0 }, defs);
  [[0, '#fff4d6'], [0.025, '#ffd27a'], [0.09, '#ff9d2e'], [0.28, '#ff5a1f'], [0.7, '#c2401a'], [1, '#8a2c12']].forEach(([o, c]) => el('stop', { offset: o, 'stop-color': c }, heat));
  const hotGlow = el('radialGradient', { id: `${id}g` }, defs);
  [[0, '#fffbe8', 1], [0.35, '#ffd27a', 0.85], [1, '#ff7a1f', 0]].forEach(([o, c, a]) => el('stop', { offset: o, 'stop-color': c, 'stop-opacity': a }, hotGlow));
  const mask = el('mask', { id: `${id}m`, maskUnits: 'userSpaceOnUse', x: 0, y: -100, width: W, height: BAR_H + 200 }, defs);
  const centre = line(pts) + (kind === 'ball' ? `L${end[0] - 13} ${Y}` : '');
  const reveal = el('path', { d: centre, fill: 'none', stroke: '#fff', 'stroke-width': 22, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, mask);
  const clip = el('clipPath', { id: `${id}c` }, defs);
  el('path', { d: shape }, clip);

  // cold iron: one flat steel tone
  el('path', { class: 'bar-cold', d: shape, fill: '#4a4642' }, svg);
  // hot iron, revealed along the bar by the mask
  const hot = el('g', { mask: `url(#${id}m)` }, svg);
  el('path', { class: 'bar-hot', d: shape, fill: `url(#${id}h)` }, hot);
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
