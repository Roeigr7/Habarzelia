import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import fs from 'node:fs';

const root = resolve(__dirname, 'src');
const images = JSON.parse(fs.readFileSync(resolve(root, 'images.json'), 'utf8'));
const logoPath = fs.readFileSync(resolve(root, 'logo-path.txt'), 'utf8').trim();

const pages = {
  main: 'index.html',
  workshops: 'workshops/index.html',
  course: 'course/index.html',
  lectures: 'lectures/index.html',
  about: 'about/index.html',
  gallery: 'gallery/index.html',
  thanks: 'thanks/index.html',
  privacy: 'privacy/index.html',
  accessibility: 'accessibility/index.html',
  articles: 'articles/index.html',
  art_anvil: 'articles/anvil/index.html',
  art_iron_design: 'articles/iron-design/index.html',
  art_rivet: 'articles/rivet/index.html',
  art_iron: 'articles/iron/index.html',
  art_knife_metallurgy: 'articles/knife-metallurgy/index.html',
  notFound: '404.html',
};

// The bottom bar and the contact form follow the page: each service page names and preselects its own service.
// Every other page keeps the bar's general words, "צרו קשר" (footer.html).
const services = {
  '/workshops/index.html': 'סדנת נפחות',
  '/course/index.html': 'קורס נפחות',
  '/lectures/index.html': 'הרצאה והדגמה לקבוצה',
};
function forService(html, name) {
  const swap = (from, to) => {
    if (!html.includes(from)) throw new Error(`Service page: "${from}" not found`);
    html = html.replace(from, to);
  };
  swap('aria-label="צרו קשר עם אמנון גרינשפן"', `aria-label="הרשמה: ${name}"`);
  swap('<strong data-cta-name>צרו קשר</strong><span class="cta-sub">עם אמנון גרינשפן</span>', `<strong data-cta-name>${name}</strong><span class="cta-sub">בקיבוץ רוחמה, עם אמנון גרינשפן</span>`);
  swap('<a class="btn" href="/#contact" data-cta-go>השאירו פרטים</a>', '<a class="btn" href="#contact" data-cta-go>הירשמו עכשיו</a>');
  swap('<option selected>', '<option>');
  swap(`<option>${name}</option>`, `<option selected>${name}</option>`);
  return html;
}

// <pic name="x" alt="..." sizes="..." class="..." eager> -> responsive <picture>
function picture(attrs) {
  const get = (k) => (attrs.match(new RegExp(`${k}="([^"]*)"`)) || [])[1];
  const name = get('name');
  const meta = images[name];
  if (!meta) throw new Error(`Unknown image ${name}`);
  const all = meta.widths || [480, 960, 1600, 2400].filter((w) => w === 480 || w <= meta.w);
  // gallery tiles are about 520 real pixels wide on a phone: the 640 file saves the jump to 960
  const widths = /\btile\b/.test(attrs) && all.includes(960) ? [...all, 640].sort((a, b) => a - b) : all;
  const realW = (w) => Math.min(w, meta.w);
  const set = (ext) => widths.map((w) => `/img/${name}-${w}.${ext} ${realW(w)}w`).join(', ');
  const sizes = get('sizes') || '100vw';
  const eager = /\beager\b/.test(attrs);
  const cls = get('class');
  const imgCls = get('imgclass');
  const fp = get('fp'); // crop point: which part of the photo stays in view when its frame has another shape
  const cap = get('cap'); // the short title under the enlarged photo; the alt text stays descriptive
  const big = widths[widths.length - 1];
  const h = Math.round((meta.h / meta.w) * realW(big));
  // below-the-fold photos carry their sources in data-* until the page has loaded (main.js swaps them in),
  // so on a slow phone they never compete with the first screen for bandwidth
  const ss = eager ? 'srcset' : 'data-srcset', sr = eager ? 'src' : 'data-src';
  return `<picture${cls ? ` class="${cls}"` : ''}${cap ? ` data-caption="${cap}"` : ''}><source type="image/avif" ${ss}="${set('avif')}" sizes="${sizes}"><source type="image/webp" ${ss}="${set('webp')}" sizes="${sizes}"><img ${sr}="/img/${name}-${big}.webp" width="${realW(big)}" height="${h}" alt="${get('alt') || ''}"${fp ? ` style="--fp:${fp}"` : ''}${imgCls ? ` class="${imgCls}"` : ''} ${eager ? 'fetchpriority="high"' : 'loading="lazy"'}${eager ? ' decoding="async"' : ''}></picture>`;
}

function htmlPartials() {
  return {
    name: 'html-partials',
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        let out = html.replace(/<!--\s*include:([\w-]+)\s*-->/g, (_, n) =>
          fs.readFileSync(resolve(root, 'partials', `${n}.html`), 'utf8')
        );
        out = out.replace(/<!--\s*include:([\w-]+)\s*-->/g, (_, n) =>
          fs.readFileSync(resolve(root, 'partials', `${n}.html`), 'utf8')
        );
        // 12-31 Roei: no floating phone button on the home page, only WhatsApp
        if (ctx.path === '/index.html') {
          const n = out.length;
          out = out.replace(/<a class="float float--tel"[\s\S]*?<\/a>\n/, '');
          if (out.length === n) throw new Error('Home page: the floating phone button was not found');
        }
        if (services[ctx.path]) out = forService(out, services[ctx.path]);
        out = out.replace(/<pic\s([^>]*)>/g, (_, a) => picture(a));
        out = out.replaceAll('%LOGO_PATH%', logoPath);
        // the language switch leads to the same page in English (made after the build by scripts/en.cjs)
        const other = '/en' + ctx.path.replace(/index\.html$/, '');
        out = out.replaceAll('%OTHER%', ctx.path === '/404.html' ? '/en/' : other);
        return out;
      },
    },
  };
}

export default defineConfig({
  root: 'site',
  publicDir: resolve(__dirname, 'public'),
  plugins: [htmlPartials()],
  build: {
    outDir: resolve(__dirname, 'dist'),
    emptyOutDir: true,
    cssCodeSplit: false,
    modulePreload: { polyfill: false },
    rollupOptions: {
      input: Object.fromEntries(
        Object.entries(pages).map(([k, v]) => [k, resolve(__dirname, 'site', v)])
      ),
    },
  },
});
