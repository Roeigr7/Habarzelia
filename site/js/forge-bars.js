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


// helpers for the larger finials: parametric centrelines and closed shapes
const P = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
const ring = (cx, cy, r, w = 6, a0 = 0) => P(96, (t) => [cx + r * Math.cos(a0 + t * 2 * Math.PI), cy + r * Math.sin(a0 + t * 2 * Math.PI), w]);
const ray = (cx, cy, ang, r0, len, wf) => P(30, (s) => [cx + Math.cos(ang) * (r0 + len * s), cy + Math.sin(ang) * (r0 + len * s), wf(s)]);
const lens = (mx) => (s) => 1.2 + mx * Math.pow(Math.sin(Math.PI * s), 0.8);
const blade = (len, wmax, wav = 0, amp = 0) => (x0) => P(90, (s) => [x0 - len * s, Y + (wav ? amp * Math.sin(s * Math.PI * wav) * (1 - s) : 0), s < 0.06 ? lerp(5, wmax, s / 0.06) : s < 0.78 ? lerp(wmax, wmax * 0.8, (s - 0.06) / 0.72) : lerp(wmax * 0.8, 0.6, Math.pow((s - 0.78) / 0.22, 0.9))]);
const guard = (x, h, w = 7) => [P(10, (t) => [x, Y - h * t, w]), P(10, (t) => [x, Y + h * t, w])];
// small C-curls sprouting off the bar before the end, alternating above and below
const curlet = (x, side, len = 100, k = 0.075) => walk(x, Y, LEFT + side * 0.3, Math.round(len / 1.4), 1.4, (s) => side * (0.008 + k * Math.pow(s, 1.6)), (s) => lerp(6, 2, s));
const curls = (xs, sides, len, k) => xs.map((x, i) => curlet(x, sides[i % sides.length], len, k));
// the bar itself running on into a flower: a rose curve traced in one line from its centre,
// rotated so a gap between petals faces the incoming stem
const rose = (cx, cy, R, k, w = 4.6, n = 420) => { const phi = Math.PI / k, span = k % 2 ? Math.PI : 2 * Math.PI, t0 = phi + Math.PI / (2 * k); return P(n, (t) => { const th = t0 + t * span; const r = R * Math.cos(k * (th - phi)); return [cx + r * Math.cos(th), cy + r * Math.sin(th), w]; }); };
// loops turning round a centre, like a spun rosette
const loops = (cx, cy, A, B, m, w = 4.4, turns = 1) => P(Math.round(300 * turns), (t) => { const a = Math.PI + t * 2 * Math.PI * turns; return [cx + A * Math.cos(a) + B * Math.cos(-m * a + Math.PI), cy + A * Math.sin(a) + B * Math.sin(-m * a + Math.PI), w]; });
const stem = (x0, x1) => P(10, (t) => [lerp(x0, x1, t), Y, lerp(BAR_W, 5, t)]);
const balls = (pts) => pts.map(([x, y, r]) => ell(x, y, r));

// Each finial: [start offset, twisted length, builder]. A builder returns the main centreline
// and optionally side branches (centrelines) and solid blobs (path data).
const TERMINALS = {
  // 1 C-scroll rolled up over the bar
  curl: [150, 0, (x0) => ({ main: scrollUp(x0) })],
  // 12 hook with a ball on the tip
  hookball: [120, 0, (x0) => { const m = walk(x0, Y, LEFT, 80, 2, (s) => (0.01 + 0.04 * s), taper(4, 1)); const e = last(m); return { main: m, blobs: [ell(e[0], e[1], 7)] }; }],
  // 16 split end: two small scrolls turning outward
  split: [110, 0, (x0) => { const m = walk(x0, Y, LEFT, 12, 2, () => 0, taper(6, 1)); const e = last(m); const sm = (f) => walk(e[0], Y, LEFT, 80, 1.8, f, (s) => lerp(5, 2.2, s)); return { main: sm(sc(0.004, 0.09, 1.4)), branches: [m, sm(neg(sc(0.004, 0.09, 1.4)))] }; }],
  // 19 long twist ending in a scroll rolled under
  twistunder: [150, 200, (x0) => ({ main: scrollDn(x0) })],
  // 20 lance: broad leaf-shaped point after a collar
  lance: [125, 0, (x0) => { const m = walk(x0, Y, LEFT, 56, 1.8, () => 0, (s) => (s < 0.12 ? BAR_W : s < 0.2 ? lerp(BAR_W, 4, (s - 0.12) / 0.08) : 4 + 22 * Math.sin(Math.PI * Math.pow((s - 0.2) / 0.8, 0.65)))); return { main: m, blobs: [{ d: `M${x0 - 4} ${Y - 9}h-7v18h7z`, cx: x0 - 7.5, cy: Y, r: 9 }] }; }],
  // 21 straight sword: cross-guard with ball ends, long blade to a point
  sword: [270, 0, (x0) => ({ main: blade(240, 15)(x0 - 6), branches: guard(x0, 24), blobs: balls([[x0, Y - 26, 5], [x0, Y + 26, 5]]) })],
  // 24 flamberge: a wavy blade
  flamberge: [280, 0, (x0) => ({ main: blade(250, 13, 7, 6)(x0 - 6), branches: guard(x0, 22), blobs: balls([[x0, Y - 24, 4.5], [x0, Y + 24, 4.5]]) })],
  // 32 tulip: two broad petals cupping a bud
  tulip: [150, 0, (x0) => { const m = walk(x0, Y, LEFT, 30, 2, () => 0, taper(5, 1)); const e = last(m); const pet = (d) => walk(e[0], Y, LEFT + d * 0.35, 60, 1.3, (s) => d * (0.004 + 0.05 * s * s), (s) => lerp(5, 1.8, s)); return { main: m, branches: [pet(1), pet(-1), ray(e[0], Y, LEFT, 0, 46, lens(11))] }; }],
  // 38 clock spring: a flat spiral of three turns
  spiral: [110, 0, (x0) => { const R = 30, cx = x0, cy = Y - R; return { main: P(220, (t) => { const th = Math.PI / 2 + t * 5 * Math.PI; const r = R * (1 - 0.88 * t); return [cx + r * Math.cos(th), cy + r * Math.sin(th), lerp(7, 2.4, t)]; }) }; }],
  // 56 lily: three long petals curling outward
  lily: [130, 0, (x0) => { const m = walk(x0, Y, LEFT, 26, 2, () => 0, taper(5, 1)); const e = last(m); const pet = (a, k) => walk(e[0], Y, LEFT + a, 46, 1.2, (s) => k * (0.004 + 0.06 * s * s), lens(8)); return { main: pet(0, 0), branches: [m, pet(0.8, 1), pet(-0.8, -1)] }; }],
  // 63 two leaves set opposite, then a scroll
  leafpair: [150, 0, (x0) => ({ main: scrollUp(x0), branches: [ray(x0 + 70, Y, LEFT + 1.2, 3, 40, lens(10)), ray(x0 + 70, Y, LEFT - 1.2, 3, 40, lens(10))] })],
  // 79 corkscrew: big open loops winding along, then a point
  corkscrew: [240, 0, (x0) => { const m = P(200, (t) => { const th = t * 2 * Math.PI * 3; return [x0 - 6.5 * th - 20 * Math.sin(th), Y - 20 + 20 * Math.cos(th), 5.5]; }); const e = last(m); return { main: m, branches: [walk(e[0], e[1], LEFT, 24, 1.6, () => 0, taper(0.6, 1))] }; }],
};
const ALIAS = { scroll: 'curl', twist: 'lance' };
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

// a seam finial never points into a photo: photo above -> straight or down, photo below -> straight or up
function orient(svg) {
  if (!svg.__ext) return;
  const [upExt, downExt] = svg.__ext;
  const sec = svg.closest('section');
  const top = sec.getBoundingClientRect().top;
  const near = (els, test) => [...els].some((im) => { const r = im.getBoundingClientRect(); return r.width > 120 && test(r); });
  const prev = sec.previousElementSibling;
  const lastBlock = prev && prev.lastElementChild;
  const above = prev && (near(prev.querySelectorAll('img,video'), (r) => Math.abs(r.bottom - top) < 60)
    || (lastBlock && lastBlock.querySelector('img,video') && Math.abs(lastBlock.getBoundingClientRect().bottom - top) < 60));
  const below = near(sec.querySelectorAll('img,video'), (r) => r.top - top > -10 && r.top - top < 90);
  const curlsUp = upExt > downExt + 3, curlsDown = downExt > upExt + 3;
  svg.classList.toggle('is-flipped', (above && curlsUp) || (below && curlsDown));
}

// re-check once layout settles (lazy photos, video metadata, fonts) and whenever the page height changes
let orientT;
const reorient = () => { clearTimeout(orientT); orientT = setTimeout(() => document.querySelectorAll('.forge-divider.is-seam').forEach(orient), 150); };
addEventListener('load', reorient);
if (typeof ResizeObserver !== 'undefined') new ResizeObserver(reorient).observe(document.body);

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
  const [x0, tw, make, opt = {}] = TERMINALS[kind];
  const r = rect || svg.getBoundingClientRect();
  const W = r.height ? Math.max(460, Math.round((r.width / r.height) * BAR_H)) : 1200;
  svg.setAttribute('viewBox', `0 0 ${W} ${BAR_H}`);
  svg.textContent = '';
  const id = `fb${uid++}`;
  const run = [];
  const seam = svg.classList.contains('is-seam');
  const term = make(x0);
  // a seam bar starts exactly at the right edge (the view is shifted by the finial's left extent)
  let lx = Infinity;
  for (const p of [...term.main, ...(term.branches || []).flat()]) lx = Math.min(lx, p[0] - p[2] / 2);
  for (const b of term.blobs || []) lx = Math.min(lx, b.cx - b.r);
  const right = seam ? W + lx + 2 : W - 6;
  for (let x = right; x > x0 + tw; x -= 12) run.push([x, Y, BAR_W]);
  // twisted section: the square bar pinches and swells as its corners turn
  const marks = [];
  let helix = '';
  if (tw && opt.helix) {
    // one continuous twist: the bar swells softly and a helical edge winds round it
    const n = Math.round(tw / 2), P0 = opt.helix;
    for (let i = 0; i <= n; i++) {
      const x = x0 + tw - (i / n) * tw, ph = ((x0 + tw - x) / P0) * 2 * Math.PI;
      const w = BAR_W * 1.35;
      run.push([x, Y, w]);
    }
    helix = { x: x0, w: tw, p: P0 };
  } else if (tw) {
    const n = Math.round(tw / 3);
    for (let i = 0; i <= n; i++) {
      const x = x0 + tw - (i / n) * tw;
      const ph = (i / n) * tw / 16;
      run.push([x, Y, BAR_W * (1.05 + 0.4 * Math.abs(Math.cos(ph * Math.PI)))]);
    }
    for (let x = x0 + tw - 8; x > x0 + 4; x -= 16) marks.push(`M${(x + 4.5).toFixed(1)} ${Y - BAR_W}L${(x - 4.5).toFixed(1)} ${Y + BAR_W}`);
  }
  const pts = run.concat(term.main);
  let shape = outline(pts);
  const centre = line(pts);
  // length along the main line at each point, so side pieces heat when the hot tip reaches them
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const along = (x, y) => { let bi = 0, bd = Infinity; for (let i = 0; i < pts.length; i++) { const d = (pts[i][0] - x) ** 2 + (pts[i][1] - y) ** 2; if (d < bd) { bd = d; bi = i; } } return cum[bi]; };
  const brs = [];
  for (let br of term.branches || []) {
    shape += outline(br);
    const a = br[0], z = br[br.length - 1];
    const sa = along(a[0], a[1]), sz = along(z[0], z[1]);
    // grow each piece outward from the end that touches the bar
    const da = Math.min(...pts.map((p) => (p[0] - a[0]) ** 2 + (p[1] - a[1]) ** 2)), dz = Math.min(...pts.map((p) => (p[0] - z[0]) ** 2 + (p[1] - z[1]) ** 2));
    if (dz < da) br = br.slice().reverse();
    brs.push({ d: line(br), s: dz < da ? sz : sa });
  }
  for (const b of term.blobs || []) shape += b.d;

  const defs = el('defs', {}, svg);
  const heat = el('linearGradient', { id: `${id}h`, gradientUnits: 'userSpaceOnUse', x1: 0, y1: 0, x2: W, y2: 0 }, defs);
  [[0, '#ffd27a'], [0.025, '#ffc25a'], [0.09, '#ffaa2a'], [0.28, '#ff7d24'], [0.7, '#c2401a'], [1, '#8a2c12']].forEach(([o, c]) => el('stop', { offset: o, 'stop-color': c }, heat));
  const hotGlow = el('radialGradient', { id: `${id}g` }, defs);
  [[0, '#ffd070', 1], [0.35, '#ffb53c', 0.85], [1, '#ff8f26', 0]].forEach(([o, c, a]) => el('stop', { offset: o, 'stop-color': c, 'stop-opacity': a }, hotGlow));
  const mask = el('mask', { id: `${id}m`, maskUnits: 'userSpaceOnUse', x: -100, y: -100, width: W + 200, height: BAR_H + 200 }, defs);
  const reveal = el('path', { d: centre, fill: 'none', stroke: '#fff', 'stroke-width': 22, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, mask);
  const branches = brs.map((b) => { const e = el('path', { d: b.d, fill: 'none', stroke: '#fff', 'stroke-width': 22, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, mask); const l = e.getTotalLength(); e.style.strokeDasharray = `${l} ${l}`; e.style.strokeDashoffset = l; e.style.visibility = 'hidden'; return { el: e, l, s: b.s }; });
  const blobs = (term.blobs || []).map((b) => { const c = el('circle', { cx: b.cx, cy: b.cy, r: b.r + 3, fill: '#fff', opacity: 0 }, mask); c.__s = along(b.cx, b.cy) + Math.sqrt(Math.min(...pts.map((q) => (q[0] - b.cx) ** 2 + (q[1] - b.cy) ** 2))); return c; });
  const clip = el('clipPath', { id: `${id}c` }, defs);
  el('path', { d: shape }, clip);

  // cold iron: one flat steel tone
  el('path', { class: 'bar-cold', d: shape, fill: '#4a4642' }, svg);
  // hot iron, revealed along the bar by the mask
  const hot = el('g', { mask: `url(#${id}m)` }, svg);
  el('path', { class: 'bar-hot', d: shape, fill: `url(#${id}h)` }, hot);
  // the turned edges of the twist, shaded on both the cold and the hot metal
  if (helix) {
    // soft diagonal light and shade repeating along the twist: reads as one bar turning, not as pieces
    const g = el('linearGradient', { id: `${id}t`, gradientUnits: 'userSpaceOnUse', x1: 0, y1: 0, x2: helix.p, y2: 0, spreadMethod: 'repeat', gradientTransform: `rotate(-38 ${helix.x} ${Y})` }, defs);
    [[0, '#000', 0.5], [0.35, '#000', 0], [0.55, '#fff', 0.28], [0.75, '#000', 0], [1, '#000', 0.5]].forEach(([o, c, a]) => el('stop', { offset: o, 'stop-color': c, 'stop-opacity': a }, g));
    el('rect', { x: helix.x, y: Y - 12, width: helix.w, height: 24, fill: `url(#${id}t)`, 'clip-path': `url(#${id}c)` }, svg);
  }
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
  if (seam) { const bb = svg.querySelector('.bar-cold').getBBox(); svg.__ext = [Y - bb.y, bb.y + bb.height - Y]; orient(svg); }
  const L = reveal.getTotalLength();
  reveal.style.strokeDasharray = `${L} ${L}`;
  reveal.style.strokeDashoffset = L;
  // side pieces start when the tip reaches them and finish together with the bar
  const heatParts = (at) => {
    // each piece starts when the heat reaches its root and grows at the bar's own speed
    for (const b of branches) { const f = Math.max(0, Math.min(1, (at - b.s) / Math.max(1, b.l))); b.el.style.visibility = f > 0 ? 'visible' : 'hidden'; b.el.style.strokeDashoffset = b.l * (1 - f); }
    for (const c of blobs) c.setAttribute('opacity', at >= c.__s - 1 ? 1 : 0);
  };
  // T: the whole heat path, bar plus the longest piece that grows past its end
  const T = Math.max(L, ...branches.map((b) => b.s + b.l), ...blobs.map((c) => c.__s));
  svg.__bar = { svg, W, L, T, reveal, heat, core, halo, blobs, branches, heatParts };
  return svg.__bar;
}

export function buildBars() {
  return [...document.querySelectorAll('[data-forge]')].map(buildBar);
}

// Roei's final set (12-20): every bar on a page takes the next finial in this order
const ORDER = ['curl', 'sword', 'spiral', 'tulip', 'hookball', 'flamberge', 'lily', 'twistunder', 'corkscrew', 'leafpair', 'split', 'lance'];
// the home page uses the first eight; inner pages start from the rest so all twelve appear on the site
const OFFSET = document.querySelector('section.hero') ? 0 : 8;
document.querySelectorAll('[data-forge]').forEach((svg, i) => { svg.dataset.forge = ORDER[(i + OFFSET) % ORDER.length]; });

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
