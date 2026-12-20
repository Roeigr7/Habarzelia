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
const neg = (f) => (s) => -f(s);
const taper = (to, pw) => (s) => lerp(BAR_W, to, Math.pow(s, pw));
const up = sc(0.006, 0.062, 1.5);
const scrollUp = (x0, y = Y, h = LEFT, w = taper(2.6, 1.3)) => walk(x0, y, h, 120, 2.2, up, w);
const scrollDn = (x0, y = Y, h = LEFT, w = taper(2.6, 1.3)) => walk(x0, y, h, 120, 2.2, neg(up), w);
const last = (pts) => pts[pts.length - 1];
const ell = (cx, cy, r) => ({ d: `M${cx + r} ${cy}a${r} ${r} 0 1 0 ${-2 * r} 0a${r} ${r} 0 1 0 ${2 * r} 0Z`, cx, cy, r });

// Each finial: [start offset, twisted length, builder]. A builder returns the main centreline
// and optionally side branches (centrelines) and solid blobs (path data).
const TERMINALS = {
  // 1 C-scroll rolled up over the bar
  curl: [150, 0, (x0) => ({ main: scrollUp(x0) })],
  // 2 the same scroll rolled under
  under: [150, 0, (x0) => ({ main: scrollDn(x0) })],
  // 3 S-scroll: a soft dip, then rolls up
  sscroll: [190, 0, (x0) => ({ main: walk(x0, Y, LEFT, 140, 2.1, (s) => (s < 0.3 ? -0.022 * Math.sin((s / 0.3) * Math.PI) : 0.004 + 0.07 * Math.pow((s - 0.3) / 0.7, 1.5)), taper(2.6, 1.4)) })],
  // 4 snail: a tight scroll with more turns
  snail: [120, 0, (x0) => ({ main: walk(x0, Y, LEFT, 150, 1.6, sc(0.012, 0.11, 1.3), taper(2.2, 1.1)) })],
  // 5 a wide, open scroll
  open: [200, 0, (x0) => ({ main: walk(x0, Y, LEFT, 110, 2.4, sc(0.004, 0.038, 1.6), taper(3, 1.3)) })],
  // 6 fishtail: drawn down, then flared and turned up
  fishtail: [160, 0, (x0) => ({ main: walk(x0, Y, LEFT, 70, 2, (s) => (s > 0.5 ? 0.035 * (s - 0.5) / 0.5 : 0), (s) => (s < 0.5 ? lerp(BAR_W, 4.5, s / 0.5) : lerp(4.5, 30, Math.pow((s - 0.5) / 0.5, 1.5)))) })],
  // 7 forged leaf on a necked stem
  leaf: [150, 0, (x0) => ({ main: walk(x0, Y, LEFT, 70, 1.9, (s) => (s > 0.3 ? 0.006 : 0), (s) => (s < 0.25 ? lerp(BAR_W, 3.5, s / 0.25) : 3.5 + 20 * Math.sin(Math.PI * Math.pow((s - 0.25) / 0.75, 0.8)))) })],
  // 8 diamond spear after a twist
  spear: [70, 150, (x0) => ({ main: walk(x0, Y, LEFT, 40, 1.2, () => 0, (s) => (s < 0.3 ? lerp(BAR_W, 4, s / 0.3) : s < 0.55 ? lerp(4, 17, (s - 0.3) / 0.25) : lerp(17, 0.8, (s - 0.55) / 0.45))) })],
  // 9 penny end after a twist
  penny: [75, 130, (x0) => { const m = walk(x0, Y, LEFT, 16, 1.5, () => 0, taper(5, 1)); const e = last(m); return { main: m, blobs: [ell(e[0] - 12, Y, 14)] }; }],
  // 10 ball end on a drawn taper
  ball: [85, 0, (x0) => { const m = walk(x0, Y, LEFT, 30, 1.6, () => 0, taper(4, 1)); const e = last(m); return { main: m, blobs: [ell(e[0] - 9, Y, 11)] }; }],
  // 11 ram's horn: the bar splits into an up and a down scroll
  ramshorn: [150, 0, (x0) => ({ main: scrollUp(x0, Y, LEFT, taper(2.4, 1.2)), branches: [scrollDn(x0, Y, LEFT, taper(2.4, 1.2))] })],
  // 12 hook with a ball on the tip
  hookball: [120, 0, (x0) => { const m = walk(x0, Y, LEFT, 80, 2, (s) => (0.01 + 0.04 * s), taper(4, 1)); const e = last(m); return { main: m, blobs: [ell(e[0], e[1], 7)] }; }],
  // 13 twisted bar, then a scroll
  twistcurl: [150, 130, (x0) => ({ main: scrollUp(x0) })],
  // 14 a ripple drawn into the bar, ending in a small curl
  wave: [260, 0, (x0) => ({ main: walk(x0, Y, LEFT, 150, 1.8, (s) => (s < 0.7 ? 0.03 * Math.sin((s / 0.7) * Math.PI * 4) : 0.02 + 0.12 * (s - 0.7) / 0.3), taper(2.6, 1.6)) })],
  // 15 a long drawn taper to a needle point
  taper: [170, 0, (x0) => ({ main: walk(x0, Y, LEFT, 60, 2.6, () => 0, taper(0.6, 0.9)) })],
  // 16 split end: two small scrolls turning outward
  split: [110, 0, (x0) => { const m = walk(x0, Y, LEFT, 12, 2, () => 0, taper(6, 1)); const e = last(m); const sm = (f) => walk(e[0], Y, LEFT, 80, 1.8, f, (s) => lerp(5, 2.2, s)); return { main: sm(sc(0.004, 0.09, 1.4)), branches: [m, sm(neg(sc(0.004, 0.09, 1.4)))] }; }],
  // 17 bud: necked, then swollen like an onion dome
  bud: [95, 0, (x0) => ({ main: walk(x0, Y, LEFT, 44, 1.6, () => 0, (s) => (s < 0.25 ? lerp(BAR_W, 4, s / 0.25) : 4 + 19 * Math.pow(Math.sin(Math.PI * (s - 0.25) / 0.75), 0.9) * (1 - 0.35 * (s - 0.25)))) })],
  // 18 closed eye: the bar bent back into a ring
  eye: [90, 0, (x0) => ({ main: walk(x0, Y, LEFT, 74, (2 * Math.PI * 16) / 72, () => 1 / 16, () => BAR_W - 1) })],
  // 19 long twist ending in a scroll rolled under
  twistunder: [150, 200, (x0) => ({ main: scrollDn(x0) })],
  // 20 lance: broad leaf-shaped point after a collar
  lance: [125, 0, (x0) => { const m = walk(x0, Y, LEFT, 56, 1.8, () => 0, (s) => (s < 0.12 ? BAR_W : s < 0.2 ? lerp(BAR_W, 4, (s - 0.12) / 0.08) : 4 + 22 * Math.sin(Math.PI * Math.pow((s - 0.2) / 0.8, 0.65)))); return { main: m, blobs: [{ d: `M${x0 - 4} ${Y - 9}h-7v18h7z`, cx: x0 - 7.5, cy: Y, r: 9 }] }; }],
};
const ALIAS = { scroll: 'curl', twist: 'spear' };
export const BAR_KINDS = Object.keys(TERMINALS);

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
  const [x0, tw, make] = TERMINALS[kind];
  const r = rect || svg.getBoundingClientRect();
  const W = r.height ? Math.max(460, Math.round((r.width / r.height) * BAR_H)) : 1200;
  svg.setAttribute('viewBox', `0 0 ${W} ${BAR_H}`);
  svg.textContent = '';
  const id = `fb${uid++}`;
  const run = [];
  const seam = svg.classList.contains('is-seam');
  for (let x = seam ? W + 300 : W - 6; x > x0 + tw; x -= 12) run.push([x, Y, BAR_W]);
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
  const term = make(x0);
  const pts = run.concat(term.main);
  let shape = outline(pts);
  let centre = line(pts);
  for (const br of term.branches || []) { shape += outline(br); centre += line(br); }
  for (const b of term.blobs || []) shape += b.d;

  const defs = el('defs', {}, svg);
  const heat = el('linearGradient', { id: `${id}h`, gradientUnits: 'userSpaceOnUse', x1: 0, y1: 0, x2: W, y2: 0 }, defs);
  [[0, '#ffd27a'], [0.025, '#ffc25a'], [0.09, '#ff9d2e'], [0.28, '#ff5a1f'], [0.7, '#c2401a'], [1, '#8a2c12']].forEach(([o, c]) => el('stop', { offset: o, 'stop-color': c }, heat));
  const hotGlow = el('radialGradient', { id: `${id}g` }, defs);
  [[0, '#ffd070', 1], [0.35, '#ffaa3c', 0.85], [1, '#ff7a1f', 0]].forEach(([o, c, a]) => el('stop', { offset: o, 'stop-color': c, 'stop-opacity': a }, hotGlow));
  const mask = el('mask', { id: `${id}m`, maskUnits: 'userSpaceOnUse', x: -100, y: -100, width: W + 200, height: BAR_H + 200 }, defs);
  const reveal = el('path', { d: centre, fill: 'none', stroke: '#fff', 'stroke-width': 22, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, mask);
  const blobs = (term.blobs || []).map((b) => el('circle', { cx: b.cx, cy: b.cy, r: b.r + 3, fill: '#fff', opacity: 0 }, mask));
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
  // seam bars run edge to edge: the finial's outer point sits on the left edge
  if (seam) {
    const bx = svg.querySelector('.bar-cold').getBBox().x;
    svg.setAttribute('viewBox', `${bx} 0 ${W} ${BAR_H}`);
  }
  const L = reveal.getTotalLength();
  reveal.style.strokeDasharray = `${L} ${L}`;
  reveal.style.strokeDashoffset = L;
  svg.__bar = { svg, W, L, reveal, heat, core, halo, blobs };
  return svg.__bar;
}

export function buildBars() {
  return [...document.querySelectorAll('[data-forge]')].map(buildBar);
}

// the first bar of each section sits on the seam with the section above (half over each)
(() => {
  document.querySelectorAll('[data-forge]').forEach((svg) => {
    const sec = svg.closest('section');
    if (!sec || sec.classList.contains('page-hero') || sec.querySelector('[data-forge]') !== svg) return;
    for (let el = svg.parentElement; el && el !== sec; el = el.parentElement) {
      if (getComputedStyle(el).position !== 'static') return;
    }
    svg.classList.add('is-seam');
  });
})();
