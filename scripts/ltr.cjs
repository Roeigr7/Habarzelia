// Makes the left-to-right stylesheet of the English pages out of the site's right-to-left one: sides, gradients, shifts and corners change places.
// Logical properties (inline-start and so on) turn by themselves with dir="ltr".
const postcss = require('postcss');
const vp = require('postcss-value-parser');

const swap = (s) => s.replace(/left|right/g, (w) => (w === 'left' ? 'right' : 'left'));
const PCT = /^(-?[\d.]+)%$/;
const mirror = (v) => { const m = v.match(PCT); return m ? `${+(100 - m[1]).toFixed(3)}%` : v; };
const neg = (v) => (/^-?0[a-z%]*$/.test(v) ? v : v.startsWith('-') ? v.slice(1) : /^calc\(/.test(v) ? `calc(-1*${v})` : /^[\d.]/.test(v) ? `-${v}` : `calc(-1*${v})`);
const words = (nodes) => nodes.filter((n) => n.type !== 'space' && n.type !== 'comment');
const str = (n) => vp.stringify(n);
const set = (n, s) => { n.type = 'word'; n.value = s; delete n.nodes; };
const groups = (nodes) => { const g = [[]]; for (const n of nodes) { if (n.type === 'div' && n.value === ',') g.push([]); else g[g.length - 1].push(n); } return g; };

// a position "x y": the first length or percentage is x
const position = (nodes) => {
  const w = words(nodes);
  if (!w.length || w.some((n) => /^(left|right)$/.test(n.value))) { w.forEach((n) => { if (/^(left|right)$/.test(n.value)) n.value = swap(n.value); }); return; }
  const x = w[0];
  if (/^(center|top|bottom)$/.test(x.value) && x.type === 'word') return;
  const s = str(x);
  if (PCT.test(s)) set(x, mirror(s));
  else if (/^calc\(/.test(s) || /^-?[\d.]+(px|r?em)$/.test(s)) set(x, `calc(100% - ${s})`);
};

const flipFn = (fn) => {
  const name = fn.value.toLowerCase();
  if (/linear-gradient$/.test(name)) {
    const head = words(groups(fn.nodes)[0]);
    if (head[0]?.value === 'to') head.forEach((n) => { if (/^(left|right)$/.test(n.value)) n.value = swap(n.value); });
    else if (/^-?[\d.]+deg$/.test(head[0]?.value || '')) head[0].value = `${(360 - parseFloat(head[0].value)) % 360}deg`;
  } else if (/(radial|conic)-gradient$/.test(name)) {
    const head = groups(fn.nodes)[0], at = head.findIndex((n) => n.value === 'at');
    if (at >= 0) position(head.slice(at + 1));
  }
};
// images, gradients and positions: background, mask
const layers = (value, positions) => {
  const v = vp(value);
  v.walk((n) => { if (n.type === 'function') { if (n.value === 'url') return false; flipFn(n); return false; } if (n.type === 'word' && /^(left|right)$/.test(n.value)) n.value = swap(n.value); });
  if (positions) for (const g of groups(v.nodes)) position(g);
  else for (const g of groups(v.nodes)) {
    // the position inside a shorthand: "50% 100%/cover" without side words
    const w = words(g), i = w.findIndex((n) => n.type === 'word' && /^-?[\d.]+(%|px|r?em)$/.test(n.value));
    const slash = w.findIndex((n) => n.type === 'div' && n.value === '/');
    if (i >= 0 && (slash < 0 || i < slash) && !w.some((n) => /^(left|right)$/.test(n.value))) w[i].value = PCT.test(w[i].value) ? mirror(w[i].value) : `calc(100% - ${w[i].value})`;
  }
  return v.toString();
};
const four = (value) => { const v = vp(value), w = words(v.nodes); if (w.length === 4 && !w.some((n) => n.type === 'div')) { const a = str(w[1]), b = str(w[3]); set(w[1], b); set(w[3], a); } return v.toString(); };
const radius = (value) => value.split('/').map((p) => { const w = words(vp(p).nodes).map(str); return w.length === 4 ? [w[1], w[0], w[3], w[2]].join(' ') : w.length === 3 ? [w[1], w[0], w[1], w[2]].join(' ') : w.length === 2 ? [w[1], w[0]].join(' ') : p.trim(); }).join('/');
const args = (fn) => groups(fn.nodes);
const transform = (value) => {
  const v = vp(value);
  v.nodes.forEach((n) => {
    if (n.type !== 'function') return;
    const a = args(n), f = n.value;
    const neg1 = (g) => { const w = words(g); if (w.length === 1) set(w[0], neg(str(w[0]))); };
    if (/^(translateX|translate|translate3d)$/.test(f)) neg1(a[0]);
    else if (/^(rotate|rotateZ|rotateY|skewX|skewY|skew)$/.test(f)) a.forEach(neg1);
  });
  return v.toString();
};
const clip = (value) => {
  const v = vp(value);
  v.nodes.forEach((n) => {
    if (n.type !== 'function') return;
    if (n.value === 'polygon') args(n).forEach((g) => { const w = words(g); if (w.length === 2) { const s = str(w[0]); set(w[0], s === '0' ? '100%' : PCT.test(s) ? mirror(s) : `calc(100% - ${s})`); } });
    if (n.value === 'inset') { const w = words(n.nodes); if (w.length === 4) { const a = str(w[1]), b = str(w[3]); set(w[1], b); set(w[3], a); } }
  });
  return v.toString();
};

// arrows are drawn for right to left; in English the whole drawing is mirrored (html[lang="en"] rules in main.css), so its own movements stay
const DRAWN = /ico-arrow|carousel__btn|lightbox__nav\S* svg/;

module.exports = (css) => {
  const root = postcss.parse(css);
  root.walkDecls((d) => {
    const sel = d.parent.selector || '';
    if (/lang=.?en/.test(sel)) return;
    const p = d.prop.toLowerCase();
    if (/(^|-)(left|right)($|-)/.test(p) && !p.startsWith('--')) d.prop = swap(d.prop);
    if (/^(text-align|float|clear)$/.test(p)) d.value = swap(d.value);
    else if (p === 'direction') d.value = d.value === 'rtl' ? 'ltr' : d.value;
    else if (/^(background|-webkit-mask|mask)$/.test(p) || /(background|mask)-image$/.test(p)) d.value = layers(d.value, false);
    else if (/(background|mask)-position(-x)?$/.test(p)) d.value = layers(d.value, true);
    else if (/^(margin|padding|inset|border-(width|color|style)|scroll-(margin|padding))$/.test(p)) d.value = four(d.value);
    else if (p === 'border-radius') d.value = radius(d.value);
    else if (DRAWN.test(sel)) return;
    else if (p === 'transform' && !/^none/.test(d.value)) d.value = transform(d.value);
    else if (p === 'translate' && !/^none/.test(d.value)) { const v = vp(d.value), w = words(v.nodes); if (w.length) set(w[0], neg(str(w[0]))); d.value = v.toString(); }
    else if (p === 'rotate' && /^-?[\d.]+(deg|turn)$/.test(d.value)) d.value = neg(d.value);
    else if (p === 'transform-origin') { const v = vp(d.value); position(v.nodes); d.value = v.toString(); }
    else if (/clip-path$/.test(p)) d.value = clip(d.value);
  });
  return root.toString();
};
