// Builds /en/ out of the finished Hebrew pages in dist/: words from src/en/*.json, the same design turned left to right.
// A text without English stays Hebrew on the English page and is listed at the end of the build, so a Hebrew change never breaks a deploy.
const fs = require('fs'), path = require('path');
const { walkPage, HEB, ATTRS, norm } = require('./en-lib.cjs');
const ltr = require('./ltr.cjs');
const root = path.join(__dirname, '..'), dist = path.join(root, 'dist'), SITE = 'https://habarzelia.com';

const words = {};
for (const f of fs.readdirSync(path.join(root, 'src/en')).filter((f) => f.endsWith('.json'))) Object.assign(words, JSON.parse(fs.readFileSync(path.join(root, 'src/en', f), 'utf8')));

const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const pages = walk(dist).filter((f) => f.endsWith('.html')).map((f) => path.relative(dist, f).split(path.sep).join('/')).filter((f) => !/^(dashboard|en)\//.test(f));
const urls = new Set(pages.map((p) => '/' + p.replace(/index\.html$/, '')));
const toEn = (href) => {
  const m = href.match(/^(https:\/\/habarzelia\.com)?(\/[^#?]*)([#?].*)?$/);
  return m && urls.has(m[2]) ? `${m[1] || ''}/en${m[2]}${m[3] || ''}` : href;
};
const MENU = { 'Blacksmithing workshop': 'Workshop', 'Blacksmithing course': 'Course', 'Group talk and demonstration': 'Group talk' };
const FLAG = fs.readFileSync(path.join(root, 'src/partials/flag-he.html'), 'utf8').trim();
const missing = new Map();
const css = {};

for (const p of pages) {
  const file = path.join(dist, p), url = '/' + p.replace(/index\.html$/, '');
  let he = fs.readFileSync(file, 'utf8');
  const say = (key) => {
    if (!HEB.test(key)) return key;
    if (words[key] == null) { missing.set(key, p); return null; }
    return words[key];
  };
  const wa = (href) => href.replace(/([?&]text=)([^&]*)/, (all, a, b) => { const w = say(norm(decodeURIComponent(b))); return w ? a + encodeURIComponent(w) : all; });

  let en = walkPage(he,
    (key) => say(key),
    (el, name, value) => {
      if (name === 'href') return /^https:\/\/wa\.me\//.test(value) ? wa(value) : toEn(value);
      if (el.nodeName === 'html') return name === 'lang' ? 'en' : name === 'dir' ? 'ltr' : null;
      if (name === 'dir' && value === 'rtl') return 'ltr';
      if (el.nodeName === 'meta' && name === 'content') {
        const prop = el.attrs.find((a) => a.name === 'property')?.value;
        if (prop === 'og:url') return toEn(value);
        if (prop === 'og:locale') return 'en_US';
      }
      return ATTRS.has(name) && HEB.test(value) ? say(norm(value)) : null;
    },
    (json) => {
      const go = (v, key, type) => {
        if (typeof v === 'string') {
          if (key === 'inLanguage') return 'en';
          if (/^(url|item|mainEntityOfPage)$/.test(key) && !/^(Person|LocalBusiness|Organization|WebSite)$/.test(type)) return toEn(v);
          return say(norm(v)) ?? v;
        }
        if (Array.isArray(v)) return v.map((x) => go(x, key, type));
        if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, go(x, k, v['@type'])]));
        return v;
      };
      return go(json);
    });

  // the topics keep their Hebrew names for the leads sheet and the dashboard; the visitor reads the English
  const topics = [...he.matchAll(/<option( selected)?>([^<]+)<\/option>/g)];
  let k = 0;
  en = en.replace(/<option( selected)?>/g, (_, sel) => `<option value="${topics[k++][2].trim()}"${sel || ''}>`);
  // the bar has room for short names only
  en = en.replace(/<ul class="nav-list"[^]*?<\/ul>/, (m) => Object.entries(MENU).reduce((x, [a, b]) => x.replace(`>${a}</a>`, `>${b}</a>`), m));
  // the switch leads back
  en = en.replace(/<a class="lang"[^]*?<\/a>/, `<a class="lang" href="${url === '/404.html' ? '/' : url}" lang="he" hreflang="he" dir="rtl" aria-label="לגרסה העברית" title="עברית">${FLAG}</a>`);
  // Latin letters only
  en = en.replace(/<link rel="preload" href="\/fonts\/[a-z]+-hebrew-[^>]*>\s*/g, '').replace("'אב12·-'", "'Ab12·-'");
  // prices are written ₪500 in English
  en = en.replace(/>\s*([\d,]+) ₪\s*</g, '>₪$1<');
  en = en.replace(/<link rel="stylesheet"[^>]*href="(\/assets\/[^"]+\.css)"[^>]*>/g, (_, href) => `<style>${css[href] ??= ltr(fs.readFileSync(path.join(dist, href), 'utf8'))}</style>`);

  // each page tells the search engines about its twin
  if (/<link rel="canonical"/.test(he)) {
    const alt = `<link rel="alternate" hreflang="he" href="${SITE}${url}">\n<link rel="alternate" hreflang="en" href="${SITE}/en${url}">\n<link rel="alternate" hreflang="x-default" href="${SITE}${url}">\n`;
    he = he.replace('<link rel="canonical"', alt + '<link rel="canonical"');
    en = en.replace('<link rel="canonical"', alt + '<link rel="canonical"');
    fs.writeFileSync(file, he);
  }
  const out = path.join(dist, 'en', p);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, en);
}

// the sitemap lists both languages
const map = path.join(dist, 'sitemap.xml');
const xml = fs.readFileSync(map, 'utf8');
if (!xml.includes('/en/')) fs.writeFileSync(map, xml.replace(/( *<url><loc>https:\/\/habarzelia\.com)(\/[^<]*<\/loc>.*<\/url>)/g, '$1$2\n$1/en$2'));

// every old address has an English twin too (the old site had /en/ in front of the same Hebrew names)
const red = path.join(dist, '_redirects');
const lines = fs.readFileSync(red, 'utf8').trim().split('\n');
fs.writeFileSync(red, [...lines, ...lines.filter((l) => /^\/(?!en\/)\S+\s+\/\S*\s+30\d/.test(l)).map((l) => l.replace(/^(\S+\s+)\//, '$1/en/').replace(/^/, '/en'))].join('\n') + '\n');

console.log(`english: ${pages.length} pages`);
if (missing.size) {
  console.warn(`\n!!! ${missing.size} Hebrew texts have no English yet (shown in Hebrew under /en/). Add them to src/en/:`);
  for (const [t, p] of missing) console.warn(`  ${p}: ${JSON.stringify(t)}`);
}
