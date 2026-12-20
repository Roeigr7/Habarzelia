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
const guard = (x, h, w = 7) => [P(20, (t) => [x, Y - h + 2 * h * t, w])];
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
  // ---- round 2 (Roei 12-20): swords, rings, flowers and more ----
  // 21 straight sword: cross-guard with ball ends, long blade to a point
  sword: [270, 0, (x0) => ({ main: blade(240, 15)(x0 - 6), branches: guard(x0, 24), blobs: balls([[x0, Y - 26, 5], [x0, Y + 26, 5]]) })],
  // 22 sabre: the blade sweeps upward
  sabre: [270, 0, (x0) => ({ main: walk(x0 - 6, Y, LEFT, 110, 2.2, () => 0.0028, (s) => (s < 0.06 ? lerp(5, 14, s / 0.06) : s < 0.8 ? 14 : lerp(14, 0.6, (s - 0.8) / 0.2))), branches: guard(x0, 20) })],
  // 23 dagger with S-curled quillons
  dagger: [190, 0, (x0) => ({ main: blade(150, 13)(x0 - 6), branches: [walk(x0, Y, -Math.PI / 2, 46, 1.5, sc(0.004, 0.09, 1.4), taper(3, 1)), walk(x0, Y, Math.PI / 2, 46, 1.5, neg(sc(0.004, 0.09, 1.4)), taper(3, 1))] })],
  // 24 flamberge: a wavy blade
  flamberge: [280, 0, (x0) => ({ main: blade(250, 13, 7, 6)(x0 - 6), branches: guard(x0, 22), blobs: balls([[x0, Y - 24, 4.5], [x0, Y + 24, 4.5]]) })],
  // 25 single large ring
  ring: [110, 0, (x0) => ({ main: walk(x0, Y, LEFT, 10, 2, () => 0, () => BAR_W), branches: [ring(x0 - 20 - 30, Y, 30, 6.5)] })],
  // 26 three rings shrinking along the bar
  rings3: [170, 0, (x0) => ({ main: walk(x0, Y, LEFT, 4, 2, () => 0, () => BAR_W), branches: [ring(x0 - 8 - 22, Y, 22, 6), ring(x0 - 8 - 44 - 16, Y, 16, 5.5), ring(x0 - 8 - 44 - 32 - 11, Y, 11, 5)] })],
  // 27 two rings stacked over and under the end
  ringstack: [90, 0, (x0) => ({ main: walk(x0, Y, LEFT, 8, 2, () => 0, () => BAR_W), branches: [ring(x0 - 36, Y - 20, 20, 5.5), ring(x0 - 36, Y + 20, 20, 5.5)] })],
  // 28 ring holding a ball
  ringball: [110, 0, (x0) => ({ main: walk(x0, Y, LEFT, 6, 2, () => 0, () => BAR_W), branches: [ring(x0 - 12 - 30, Y, 30, 6)], blobs: balls([[x0 - 42, Y, 11]]) })],
  // 29 five-petal flower on a ball
  flower5: [120, 0, (x0) => { const cx = x0 - 46; return { main: walk(x0, Y, LEFT, 16, 2, () => 0, taper(5, 1)), branches: [0, 1, 2, 3, 4].map((i) => ray(cx, Y, i * 2 * Math.PI / 5, 6, 30, lens(10))), blobs: balls([[cx, Y, 8]]) }; }],
  // 30 twisted flower: curved petals turning like a pinwheel
  pinwheel: [120, 0, (x0) => { const cx = x0 - 46; return { main: walk(x0, Y, LEFT, 16, 2, () => 0, taper(5, 1)), branches: [0, 1, 2, 3, 4, 5].map((i) => walk(cx + 6 * Math.cos(i * Math.PI / 3), Y + 6 * Math.sin(i * Math.PI / 3), i * Math.PI / 3, 34, 1, () => 0.045, lens(8))), blobs: balls([[cx, Y, 7]]) }; }],
  // 31 rosette: eight small scrolls around a boss
  rosette: [120, 0, (x0) => { const cx = x0 - 46; return { main: walk(x0, Y, LEFT, 16, 2, () => 0, taper(5, 1)), branches: [...Array(8)].map((_, i) => walk(cx + 8 * Math.cos(i * Math.PI / 4), Y + 8 * Math.sin(i * Math.PI / 4), i * Math.PI / 4, 50, 0.8, sc(0.01, 0.25, 1.5), taper(1.6, 1).bind ? (s) => lerp(4.5, 1.6, s) : 0)), blobs: balls([[cx, Y, 8]]) }; }],
  // 32 tulip: two broad petals cupping a bud
  tulip: [150, 0, (x0) => { const m = walk(x0, Y, LEFT, 30, 2, () => 0, taper(5, 1)); const e = last(m); const pet = (d) => walk(e[0], Y, LEFT + d * 0.35, 60, 1.3, (s) => d * (0.004 + 0.05 * s * s), (s) => lerp(5, 1.8, s)); return { main: m, branches: [pet(1), pet(-1), ray(e[0], Y, LEFT, 0, 46, lens(11))] }; }],
  // 33 fleur: a lance between two scrolls rolled back
  fleur: [150, 0, (x0) => { const m = walk(x0, Y, LEFT, 30, 2, () => 0, taper(5, 1)); const e = last(m); return { main: ray(e[0], Y, LEFT, 0, 62, lens(11)), branches: [m, walk(e[0], Y, LEFT + 0.9, 70, 1.3, neg(sc(0.006, 0.08, 1.3)), (s) => lerp(5, 2, s)), walk(e[0], Y, LEFT - 0.9, 70, 1.3, sc(0.006, 0.08, 1.3), (s) => lerp(5, 2, s))], blobs: balls([[e[0] + 2, Y, 6]]) }; }],
  // 34 trident
  trident: [170, 0, (x0) => { const m = walk(x0, Y, LEFT, 20, 2, () => 0, () => BAR_W); const e = last(m); const prong = (dy) => P(60, (s) => [e[0] - 120 * s, Y + dy * Math.min(1, s * 3.2), s < 0.7 ? 5 : s < 0.8 ? lerp(5, 11, (s - 0.7) / 0.1) : lerp(11, 0.6, (s - 0.8) / 0.2)]); return { main: prong(0), branches: [m, prong(-22), prong(22), P(20, (t) => [e[0], Y - 22 + 44 * t, 6])] }; }],
  // 35 arrowhead
  arrow: [110, 0, (x0) => ({ main: walk(x0, Y, LEFT, 30, 2, () => 0, () => BAR_W - 1), blobs: [{ d: `M${x0 - 52} ${Y}L${x0 - 14} ${Y - 18}L${x0 - 24} ${Y}L${x0 - 14} ${Y + 18}Z`, cx: x0 - 30, cy: Y, r: 20 }] })],
  // 36 coiled: the bar wound into loops, then a ball
  coil: [200, 0, (x0) => { const m = P(160, (t) => { const th = t * 2 * Math.PI * 4; return [x0 - 5.2 * th - 13 * Math.sin(th), Y - 13 + 13 * Math.cos(th), 5.5]; }); const e = last(m); return { main: m, blobs: balls([[e[0] - 6, Y, 7]]) }; }],
  // 37 basket twist: four wires swell into a cage, then a ball
  basket: [150, 0, (x0) => { const L = 84; const wire = (a) => P(50, (s) => [x0 - L * s, Y + a * Math.sin(Math.PI * s), 4]); return { main: walk(x0 - L, Y, LEFT, 12, 2, () => 0, taper(5, 1)), branches: [wire(-20), wire(-7), wire(7), wire(20)], blobs: balls([[x0 - L - 30, Y, 9]]) }; }],
  // 38 clock spring: a flat spiral of three turns
  spiral: [110, 0, (x0) => { const R = 30, cx = x0, cy = Y - R; return { main: P(220, (t) => { const th = Math.PI / 2 + t * 5 * Math.PI; const r = R * (1 - 0.88 * t); return [cx + r * Math.cos(th), cy + r * Math.sin(th), lerp(7, 2.4, t)]; }) }; }],
  // 39 vine: a scroll with two leaves
  vine: [170, 0, (x0) => { const m = walk(x0, Y, LEFT, 110, 2.1, sc(0.005, 0.06, 1.5), taper(2.6, 1.3)); const a = m[30], b = m[70]; return { main: m, branches: [ray(a[0], a[1], LEFT + 1.9, 2, 30, lens(8)), ray(b[0], b[1], -0.7, 2, 26, lens(7))] }; }],
  // 40 oak leaf with lobed edge
  oakleaf: [170, 0, (x0) => ({ main: walk(x0, Y, LEFT, 80, 1.9, (s) => (s > 0.25 ? 0.005 : 0), (s) => (s < 0.2 ? lerp(BAR_W, 3.5, s / 0.2) : 3.5 + 22 * Math.sin(Math.PI * Math.pow((s - 0.2) / 0.8, 0.8)) * (0.78 + 0.22 * Math.cos(((s - 0.2) / 0.8) * Math.PI * 9)))) })],
  // 41 grapes: a cluster of balls under a curl
  grapes: [150, 0, (x0) => { const m = walk(x0, Y, LEFT, 70, 2, sc(0.005, 0.07, 1.5), taper(3, 1.2)); const g = x0 - 40; return { main: m, blobs: balls([[g, Y + 12, 7], [g - 14, Y + 12, 7], [g - 28, Y + 12, 7], [g - 7, Y + 24, 7], [g - 21, Y + 24, 7], [g - 14, Y + 36, 7]]), branches: [P(10, (t) => [g - 14, Y + 4 * t, 3])] }; }],
  // 42 loop: the bar thrown into one open loop, then a drawn point
  loop: [190, 0, (x0) => ({ main: walk(x0, Y, LEFT, 150, 1.4, (s) => (s > 0.15 && s < 0.65 ? 2 * Math.PI / (0.5 * 150 * 1.4) : 0), (s) => (s < 0.75 ? BAR_W - 1 : lerp(BAR_W - 1, 0.6, (s - 0.75) / 0.25))) })],
  // 43 anchor: barbed arms swept back
  anchor: [130, 0, (x0) => { const m = walk(x0, Y, LEFT, 40, 2, () => 0, () => BAR_W); const e = last(m); const arm = (d) => walk(e[0], Y, d > 0 ? Math.PI / 2 : -Math.PI / 2, 50, 1.3, () => -d * 0.032, (s) => (s < 0.75 ? 5.5 : lerp(12, 0.6, (s - 0.75) / 0.25))); return { main: m, branches: [arm(1), arm(-1), P(20, (t) => [x0 - 12, Y - 16 + 32 * t, 6])], blobs: balls([[x0 - 12, Y - 18, 4], [x0 - 12, Y + 18, 4]]) }; }],
  // 44 sun: a ring with rays
  sun: [110, 0, (x0) => { const cx = x0 - 44, r = 16; return { main: walk(x0, Y, LEFT, 12, 2, () => 0, () => BAR_W), branches: [ring(cx, Y, r, 5), ...[...Array(12)].map((_, i) => ray(cx, Y, i * Math.PI / 6, r + 5, i % 2 ? 9 : 16, (s) => lerp(4, 0.8, s)))], blobs: balls([[cx, Y, 6]]) }; }],
  // 45 shepherd's crook with a small turned tip
  crook: [130, 0, (x0) => ({ main: walk(x0, Y, LEFT, 120, 1.9, (s) => (s < 0.15 ? 0 : s < 0.85 ? 0.026 : -0.05), (s) => (s < 0.85 ? BAR_W - 1 : lerp(BAR_W - 1, 3, (s - 0.85) / 0.15))) })],
  // 46 axe: a half-moon blade on a spear point
  axe: [150, 0, (x0) => { const bx = x0 - 34; return { main: blade(110, 8)(x0), blobs: [{ d: `M${bx} ${Y - 6}L${bx} ${Y - 10}C${bx - 4} ${Y - 26} ${bx - 14} ${Y - 38} ${bx - 34} ${Y - 42}C${bx - 26} ${Y - 22} ${bx - 26} ${Y + 22} ${bx - 34} ${Y + 42}C${bx - 14} ${Y + 38} ${bx - 4} ${Y + 26} ${bx} ${Y + 10}L${bx} ${Y + 6}Z`, cx: bx - 18, cy: Y, r: 40 }] }; }],
  // ---- round 3 (Roei 12-20 17:08): continuous twists, curls before the end, more flowers ----
  // 47 continuous twist into a diamond spear
  helixspear: [70, 170, (x0) => TERMINALS.spear[2](x0), { helix: 30 }],
  // 48 continuous twist to a ball
  helixball: [85, 170, (x0) => TERMINALS.ball[2](x0), { helix: 26 }],
  // 49 continuous twist rolled into a scroll
  helixcurl: [150, 170, (x0) => ({ main: scrollUp(x0) }), { helix: 30 }],
  // 50 long continuous twist drawn to a needle
  helixneedle: [120, 220, (x0) => ({ main: walk(x0, Y, LEFT, 46, 2.4, () => 0, taper(0.6, 0.9)) }), { helix: 24 }],
  // 51 three curls above the bar, then a lance
  curlslance: [130, 0, (x0) => { const t = TERMINALS.lance[2](x0); return { ...t, branches: curls([x0 + 190, x0 + 125, x0 + 60], [1]) }; }],
  // 52 curls above and below in turn, then a scroll
  curlsalt: [150, 0, (x0) => ({ main: scrollUp(x0), branches: curls([x0 + 230, x0 + 175, x0 + 120, x0 + 65], [1, -1]) })],
  // 53 a pair of opposed curls as a collar, then a leaf
  collarleaf: [150, 0, (x0) => { const t = TERMINALS.leaf[2](x0); return { ...t, branches: [curlet(x0 + 50, 1, 60, 0.13), curlet(x0 + 50, -1, 60, 0.13)] }; }],
  // 54 curls, then a continuous twist, then a ball
  curlshelix: [85, 150, (x0) => { const t = TERMINALS.ball[2](x0); return { ...t, branches: curls([x0 + 290, x0 + 235], [1, -1]) }; }, { helix: 26 }],
  // 55 tendrils curling off a scroll
  tendrils: [170, 0, (x0) => { const m = walk(x0, Y, LEFT, 110, 2.1, sc(0.005, 0.06, 1.5), taper(2.6, 1.3)); return { main: m, branches: [curlet(x0 + 110, 1, 60, 0.13), curlet(x0 + 50, -1, 60, 0.13), walk(m[40][0], m[40][1], LEFT - 1.2, 30, 1.1, neg(sc(0.01, 0.16, 1.4)), (s) => lerp(3.5, 1.4, s))] }; }],
  // 56 lily: three long petals curling outward
  lily: [130, 0, (x0) => { const m = walk(x0, Y, LEFT, 26, 2, () => 0, taper(5, 1)); const e = last(m); const pet = (a, k) => walk(e[0], Y, LEFT + a, 46, 1.2, (s) => k * (0.004 + 0.06 * s * s), lens(8)); return { main: pet(0, 0), branches: [m, pet(0.8, 1), pet(-0.8, -1)] }; }],
  // 57 daisy: ten slim petals
  daisy: [110, 0, (x0) => { const cx = x0 - 44; return { main: walk(x0, Y, LEFT, 16, 2, () => 0, taper(5, 1)), branches: [...Array(10)].map((_, i) => ray(cx, Y, i * Math.PI / 5, 6, 26, lens(5))), blobs: balls([[cx, Y, 7]]) }; }],
  // 58 rose: a tight spiral inside a ring of petals
  rose: [120, 0, (x0) => { const cx = x0 - 46; return { main: walk(x0, Y, LEFT, 16, 2, () => 0, taper(5, 1)), branches: [P(120, (t) => { const th = t * 4.2 * Math.PI; const r = 3 + 14 * t; return [cx + r * Math.cos(th), Y + r * Math.sin(th), lerp(2, 4, t)]; }), ...[...Array(6)].map((_, i) => walk(cx + 20 * Math.cos(i * Math.PI / 3), Y + 20 * Math.sin(i * Math.PI / 3), i * Math.PI / 3 + Math.PI / 2, 26, 1.2, () => 0.07, lens(5)))] }; }],
  // 59 bud held by two sepals
  budleaf: [140, 0, (x0) => { const t = TERMINALS.bud[2](x0 - 20); const st = walk(x0, Y, LEFT, 12, 2, () => 0, () => 5); return { main: t.main, branches: [st, ray(x0 - 20, Y, LEFT + 2.4, 2, 32, lens(8)), ray(x0 - 20, Y, LEFT - 2.4, 2, 32, lens(8))] }; }],
  // 60 sunflower: twelve petals round a boss
  sunflower: [120, 0, (x0) => { const cx = x0 - 46; return { main: walk(x0, Y, LEFT, 14, 2, () => 0, taper(5, 1)), branches: [...Array(12)].map((_, i) => ray(cx, Y, i * Math.PI / 6, 11, 20, lens(6))), blobs: balls([[cx, Y, 11]]) }; }],
  // 61 forged pinwheel flower with four broad swirling petals
  swirl4: [120, 0, (x0) => { const cx = x0 - 46; return { main: walk(x0, Y, LEFT, 14, 2, () => 0, taper(5, 1)), branches: [0, 1, 2, 3].map((i) => walk(cx, Y, i * Math.PI / 2, 46, 1, (s) => 0.02 + 0.09 * s, (s) => 1.5 + 11 * Math.pow(Math.sin(Math.PI * s), 0.7) * (1 - 0.4 * s))), blobs: balls([[cx, Y, 6]]) }; }],
  // 62 continuous twist ending in a flower
  helixflower: [90, 160, (x0) => TERMINALS.flower5[2](x0), { helix: 28 }],
  // 63 two leaves set opposite, then a scroll
  leafpair: [150, 0, (x0) => ({ main: scrollUp(x0), branches: [ray(x0 + 70, Y, LEFT + 1.2, 3, 40, lens(10)), ray(x0 + 70, Y, LEFT - 1.2, 3, 40, lens(10))] })],
  // 64 fern frond: a spiral fringed with small leaflets
  fern: [150, 0, (x0) => { const m = walk(x0, Y, LEFT, 120, 1.8, sc(0.004, 0.09, 1.5), taper(2.4, 1.2)); return { main: m, branches: [10, 25, 40, 55, 70].flatMap((i) => { const a = m[i], b = m[i + 1]; const h = Math.atan2(b[1] - a[1], b[0] - a[0]); const L = 22 - i * 0.2; return [ray(a[0], a[1], h - 1.1, 2, L, lens(4)), ray(a[0], a[1], h + 1.1, 2, L * 0.7, lens(3.5))]; }) }; }],
  // 65 continuous twist, then three rings
  helixrings: [150, 140, (x0) => TERMINALS.rings3[2](x0), { helix: 28 }],
  // 66 curls, then a forged rose
  curlsrose: [120, 0, (x0) => { const t = TERMINALS.rose[2](x0); return { ...t, branches: [...t.branches, ...curls([x0 + 150, x0 + 90, x0 + 30], [1, -1])] }; }],
  // ---- round 4 (Roei 12-20 17:11): the bar turning into a flower, more turns, more swords ----
  // 67 the bar runs on into a five-petal rose, one line
  rose5: [130, 0, (x0) => { const cx = x0 - 64; return { main: rose(cx, Y, 50, 5, 5), branches: [stem(x0, cx)] }; }],
  // 68 three broad petals
  rose3: [130, 0, (x0) => { const cx = x0 - 64; return { main: rose(cx, Y, 52, 3, 5.5), branches: [stem(x0, cx)], blobs: balls([[cx, Y, 5]]) }; }],
  // 69 eight petals (four-fold rose traced twice round)
  rose8: [130, 0, (x0) => { const cx = x0 - 64; return { main: rose(cx, Y, 50, 4, 4.4), branches: [stem(x0, cx)], blobs: balls([[cx, Y, 5]]) }; }],
  // 70 seven slim petals
  rose7: [130, 0, (x0) => { const cx = x0 - 64; return { main: rose(cx, Y, 52, 7, 4, 600), branches: [stem(x0, cx)] }; }],
  // 71 spun rosette: the bar loops round and round a centre
  spun6: [130, 0, (x0) => { const cx = x0 - 62; return { main: loops(cx, Y, 32, 20, 5, 5), branches: [stem(x0, cx + 52)] }; }],
  // 72 spun rosette with tighter loops
  spun8: [130, 0, (x0) => { const cx = x0 - 62; return { main: loops(cx, Y, 34, 17, 7, 4.2), branches: [stem(x0, cx + 52)], blobs: balls([[cx, Y, 6]]) }; }],
  // 73 the bar coils in a spiral, then opens into petals
  spiralrose: [120, 0, (x0) => { const cx = x0 - 52; const sp = P(140, (t) => { const th = t * 3 * Math.PI; const r = 32 * (1 - t) + 2; return [cx + r * Math.cos(th), Y - r * Math.sin(th), lerp(5.5, 3.5, t)]; }); return { main: sp, branches: [stem(x0, cx + 34), rose(cx, Y, 22, 5, 3)] }; }],
  // 74 quatrefoil: four big scrolls back to back round a collar
  quatre: [120, 0, (x0) => { const cx = x0 - 54; const sc4 = (a, side) => walk(cx, Y, a, 70, 1.2, (s) => side * (0.01 + 0.09 * Math.pow(s, 1.4)), (s) => lerp(5.5, 2, s)); return { main: stem(x0, cx), branches: [sc4(LEFT + 0.8, 1), sc4(LEFT - 0.8, -1), sc4(0.8 + Math.PI / 2, 1), sc4(-0.8 - Math.PI / 2, -1)], blobs: [{ d: `M${cx - 5} ${Y - 8}h10v16h-10z`, cx, cy: Y, r: 9 }] }; }],
  // 75 big tulip of two scrolls round a bud
  scrolltulip: [130, 0, (x0) => { const e = x0 - 20; const big = (side) => walk(e, Y, LEFT + side * 0.6, 80, 1.3, (s) => -side * (0.004 + 0.07 * Math.pow(s, 1.6)), (s) => lerp(6, 2, s)); return { main: stem(x0, e), branches: [big(1), big(-1), ray(e, Y, LEFT, 0, 50, lens(10))] }; }],
  // 76 double spiral: the bar splits into two opposed spirals with many turns
  dspiral: [130, 0, (x0) => { const sp = (side) => walk(x0, Y, LEFT, 170, 1.2, (s) => side * (0.012 + 0.16 * Math.pow(s, 1.8)), (s) => lerp(6, 2, s)); return { main: sp(1), branches: [sp(-1)] }; }],
  // 77 a tight spiral of five turns behind a collar
  spiral5: [100, 0, (x0) => { const R = 30, cx = x0 - 10, cy = Y - R; return { main: P(320, (t) => { const th = Math.PI / 2 + t * 9 * Math.PI; const r = R * (1 - 0.92 * t); return [cx + r * Math.cos(th), cy + r * Math.sin(th), lerp(6.5, 2.2, t)]; }), blobs: [{ d: `M${x0 + 18} ${Y - 7}h8v14h-8z`, cx: x0 + 22, cy: Y, r: 8 }] }; }],
  // 78 two loops in a row, then a scroll
  loop2: [260, 0, (x0) => ({ main: walk(x0, Y, LEFT, 260, 1.4, (s) => (s > 0.08 && s < 0.33 ? 0.072 : s > 0.42 && s < 0.67 ? 0.072 : s > 0.75 ? 0.012 + 0.12 * Math.pow((s - 0.75) / 0.25, 1.5) : 0), (s) => (s < 0.75 ? BAR_W - 1 : lerp(BAR_W - 1, 2.4, (s - 0.75) / 0.25))) })],
  // 79 corkscrew: big open loops winding along, then a point
  corkscrew: [240, 0, (x0) => { const m = P(200, (t) => { const th = t * 2 * Math.PI * 3; return [x0 - 6.5 * th - 20 * Math.sin(th), Y - 20 + 20 * Math.cos(th), 5.5]; }); const e = last(m); return { main: m, branches: [walk(e[0], e[1], LEFT, 24, 1.6, () => 0, taper(0.6, 1))] }; }],
  // 80 figure of eight, then a ball
  eight: [140, 0, (x0) => { const cx = x0 - 46; const m = P(220, (t) => { const a = t * 2 * Math.PI; return [cx + 38 * Math.cos(a), Y + 20 * Math.sin(2 * a), 5.5]; }); return { main: m, branches: [stem(x0, cx + 38)], blobs: balls([[cx - 46, Y, 7]]) }; }],
  // 81 big S: spirals down then up
  bigS: [200, 0, (x0) => ({ main: walk(x0, Y, LEFT, 260, 1.3, (s) => (s < 0.3 ? -0.05 * Math.sin((s / 0.3) * Math.PI) : 0.01 + 0.12 * Math.pow((s - 0.3) / 0.7, 1.8)), (s) => lerp(BAR_W - 1, 2.2, Math.pow(s, 1.2))) })],
  // 82 continuous twist, then a double spiral
  helixdspiral: [130, 160, (x0) => TERMINALS.dspiral[2](x0), { helix: 28 }],
  // 83 broadsword with scrolled quillons
  broadsword: [300, 0, (x0) => ({ main: blade(270, 19)(x0 - 8), branches: [P(20, (t) => [x0, Y - 22 + 44 * t, 7]), walk(x0, Y - 22, -Math.PI / 2, 40, 1.2, sc(0.01, 0.16, 1.4), (s) => lerp(6, 2, s)), walk(x0, Y + 22, Math.PI / 2, 40, 1.2, neg(sc(0.01, 0.16, 1.4)), (s) => lerp(6, 2, s))] })],
  // 84 rapier: slim blade, ring guard and a knuckle bow
  rapier: [320, 0, (x0) => ({ main: blade(300, 7)(x0 - 6), branches: [ring(x0 - 2, Y, 11, 4), P(60, (t) => [x0 + 40 - 40 * Math.cos(Math.PI * t), Y - 30 * Math.sin(Math.PI * t), 4]), P(14, (t) => [x0, Y - 18 + 36 * t, 6])] })],
  // 85 curved single-edged blade with a round guard
  katana: [300, 0, (x0) => ({ main: walk(x0 - 8, Y, LEFT, 130, 2.1, () => 0.0012, (s) => (s < 0.88 ? 11 : lerp(11, 0.6, (s - 0.88) / 0.12))), blobs: [ell(x0, Y, 15)] })],
  // 86 short leaf-bladed sword
  gladius: [230, 0, (x0) => ({ main: P(90, (s) => [x0 - 8 - 190 * s, Y, s < 0.05 ? lerp(5, 15, s / 0.05) : s < 0.55 ? lerp(15, 13, (s - 0.05) / 0.5) : s < 0.8 ? lerp(13, 18, (s - 0.55) / 0.25) : lerp(18, 0.6, Math.pow((s - 0.8) / 0.2, 0.8))]), branches: guard(x0, 16, 8), blobs: balls([[x0, Y - 17, 5], [x0, Y + 17, 5]]) })],
  // 87 scimitar: a deep curve, broadening toward the point
  scimitar: [280, 0, (x0) => ({ main: walk(x0 - 6, Y, LEFT, 120, 2.1, (s) => 0.001 + 0.005 * s, (s) => (s < 0.06 ? lerp(5, 11, s / 0.06) : s < 0.82 ? lerp(11, 20, (s - 0.06) / 0.76) : lerp(20, 0.6, (s - 0.82) / 0.18))), branches: guard(x0, 18), blobs: balls([[x0, Y - 20, 5], [x0, Y + 20, 5]]) })],
  // 88 sword with a continuously twisted ricasso
  helixsword: [270, 140, (x0) => TERMINALS.sword[2](x0), { helix: 26 }],
  // 89 cutlass with a D-guard
  cutlass: [280, 0, (x0) => ({ main: walk(x0 - 6, Y, LEFT, 115, 2.1, () => 0.0018, (s) => (s < 0.06 ? lerp(5, 15, s / 0.06) : s < 0.85 ? 15 : lerp(15, 0.6, (s - 0.85) / 0.15))), branches: [P(16, (t) => [x0, Y - 16 + 40 * t, 7]), P(60, (t) => [x0 + 45 - 45 * Math.cos(Math.PI * t), Y + 24 + 10 * Math.sin(Math.PI * t), 4.5])] })],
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
  for (let x = seam ? W + 300 : W - 6; x > x0 + tw; x -= 12) run.push([x, Y, BAR_W]);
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
