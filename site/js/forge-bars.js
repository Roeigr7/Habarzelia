// Forged bars: a square bar run across the column that ends in a real smithing terminal
// (tapered scroll, leaf, fishtail, penny end, twist). Geometry is built here as a filled
// outline with true taper, so it reads as forged iron rather than a uniform SVG stroke.
const NS = 'http://www.w3.org/2000/svg';
export const BAR_H = 120;
const Y = 60;
const BAR_W = 11;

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

// each terminal starts at (x0, Y) heading left and returns centreline points [x, y, width]
const TERMINALS = {
  // the classic C-scroll: the bar lifts and rolls over itself, thinning to a point
  scroll: (x0) => walk(x0, Y, LEFT, 150, 2.7, (s) => 0.004 + 0.085 * Math.pow(s, 1.7), (s) => lerp(BAR_W, 2.6, Math.pow(s, 1.2))),
  // snail scroll rolling downward
  snail: (x0) => walk(x0, Y, LEFT, 160, 2.6, (s) => -(0.006 + 0.095 * Math.pow(s, 1.6)), (s) => lerp(BAR_W, 2.4, Math.pow(s, 1.1))),
  // S-scroll: dips, then rolls up
  sscroll: (x0) => walk(x0, Y, LEFT, 170, 2.5, (s) => (s < 0.28 ? -0.018 * Math.sin((s / 0.28) * Math.PI) : 0.002 + 0.09 * Math.pow((s - 0.28) / 0.72, 1.6)), (s) => lerp(BAR_W, 2.6, Math.pow(s, 1.3))),
  // necked down, then drawn out into a leaf with a slight upward lift
  leaf: (x0) => walk(x0, Y, LEFT, 120, 2.2, (s) => (s < 0.3 ? 0.0035 : -0.0005), (s) => {
    if (s < 0.22) return lerp(BAR_W, 4, s / 0.22);
    const t = (s - 0.22) / 0.78;
    return 4 + 24 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.75)), 1.2) * (1 - t * 0.15);
  }),
  // fishtail: tapered, then flared and turned up at the very end
  fishtail: (x0) => walk(x0, Y, LEFT, 130, 2.3, (s) => (s > 0.5 ? 0.05 * Math.pow((s - 0.5) / 0.5, 1.3) : 0), (s) => (s < 0.55 ? lerp(BAR_W, 4.5, s / 0.55) : lerp(4.5, 22, Math.pow((s - 0.55) / 0.45, 1.8)))),
  // penny end: drawn down, then flattened into a disc
  penny: (x0) => walk(x0, Y, LEFT, 70, 2, () => 0, (s) => lerp(BAR_W, 5, s)),
  // a section twisted on the square, finished with a small scroll
  twist: (x0) => walk(x0, Y, LEFT, 140, 2.6, (s) => (s < 0.45 ? 0 : 0.004 + 0.1 * Math.pow((s - 0.45) / 0.55, 1.6)), (s) => (s < 0.45 ? BAR_W : lerp(BAR_W, 2.6, (s - 0.45) / 0.55))),
};
const START = { scroll: 250, snail: 250, sscroll: 330, leaf: 290, fishtail: 280, penny: 200, twist: 400 };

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
  const kind = svg.dataset.forge in TERMINALS ? svg.dataset.forge : 'scroll';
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
  if (kind === 'penny') shape += `M${end[0] + 2} ${Y}a17 15 0 1 0 -34 0a17 15 0 1 0 34 0Z`;

  const defs = el('defs', {}, svg);
  const steel = el('linearGradient', { id: `${id}s`, x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
  [[0, '#8a837a'], [0.4, '#5d5852'], [1, '#36322f']].forEach(([o, c]) => el('stop', { offset: o, 'stop-color': c }, steel));
  const heat = el('linearGradient', { id: `${id}h`, gradientUnits: 'userSpaceOnUse', x1: 0, y1: 0, x2: W, y2: 0 }, defs);
  [[0, '#fff4d6'], [0.025, '#ffd27a'], [0.09, '#ff9d2e'], [0.28, '#ff5a1f'], [0.7, '#c2401a'], [1, '#8a2c12']].forEach(([o, c]) => el('stop', { offset: o, 'stop-color': c }, heat));
  const hotGlow = el('radialGradient', { id: `${id}g` }, defs);
  [[0, '#fffbe8', 1], [0.35, '#ffd27a', 0.85], [1, '#ff7a1f', 0]].forEach(([o, c, a]) => el('stop', { offset: o, 'stop-color': c, 'stop-opacity': a }, hotGlow));
  const mask = el('mask', { id: `${id}m`, maskUnits: 'userSpaceOnUse', x: 0, y: -100, width: W, height: BAR_H + 200 }, defs);
  const centre = line(pts) + (kind === 'penny' ? `L${end[0] - 34} ${Y}` : '');
  const reveal = el('path', { d: centre, fill: 'none', stroke: '#fff', 'stroke-width': kind === 'leaf' ? 30 : 24, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, mask);
  const clip = el('clipPath', { id: `${id}c` }, defs);
  el('path', { d: shape }, clip);

  // cold iron: dark steel with a faint lit top edge
  el('path', { class: 'bar-cold', d: shape, fill: `url(#${id}s)` }, svg);
  el('path', { d: line(pts.map(([x, y, w]) => [x, y - w * 0.28, w])), fill: 'none', stroke: 'rgba(255,255,255,.16)', 'stroke-width': 1.2 }, svg);
  if (kind === 'twist') {
    let d = '';
    for (let x = x0 + 10; x < x0 + 190; x += 11) d += `M${x + 4} ${Y - 5.5}L${x - 4} ${Y + 5.5}`;
    el('path', { d, stroke: 'rgba(0,0,0,.55)', 'stroke-width': 2.2, fill: 'none' }, svg);
    el('path', { d: d.replace(/(\d+(?:\.\d+)?) (\d+(?:\.\d+)?)/g, (m, a, b) => `${+a + 2} ${b}`), stroke: 'rgba(255,255,255,.12)', 'stroke-width': 1, fill: 'none' }, svg);
  }
  if (kind === 'leaf') {
    const v = term.slice(Math.round(term.length * 0.3), term.length - 4);
    el('path', { d: line(v), fill: 'none', stroke: 'rgba(0,0,0,.4)', 'stroke-width': 1.4 }, svg);
  }
  // hot iron, revealed along the bar by the mask
  const hot = el('g', { mask: `url(#${id}m)` }, svg);
  el('path', { class: 'bar-hot', d: shape, fill: `url(#${id}h)` }, hot);
  // white heat right at the tip, kept inside the metal
  const core = el('circle', { r: 26, fill: `url(#${id}g)`, 'clip-path': `url(#${id}c)`, opacity: 0 }, svg);
  // the glow it throws onto the wall
  const halo = el('circle', { r: 34, fill: `url(#${id}g)`, opacity: 0, class: 'bar-halo' }, svg);
  const L = reveal.getTotalLength();
  reveal.style.strokeDasharray = `${L} ${L}`;
  reveal.style.strokeDashoffset = L;
  svg.__bar = { svg, W, L, reveal, heat, core, halo };
  return svg.__bar;
}

export function buildBars() {
  return [...document.querySelectorAll('[data-forge]')].map(buildBar);
}
