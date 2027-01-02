// The banners that open with a film (home, course; Hebrew and English) show up whole in one go (2027-01-02 Roei: no loading screen, nothing empty,
// nothing blurred). The page itself carries the letters of the first screen and the film's sharp first frame for upright screens.
// The wide frame is three times heavier, so phones are spared it: wide screens fetch it beside the page (preload in the page's head).
// Browsers paint a page in pieces while it arrives, so the page is held back until its first screen is all here: banner, picture and letters together.
const fs = require('fs'), path = require('path');
module.exports = function firstPaint(html, dist) {
  if (!html.includes('hero__first"')) return html;
  const must = (from, to) => { if (!html.includes(from)) throw new Error(`First paint: "${from}" not found`); html = html.replaceAll(from, to); };
  const after = (mark, from, add) => { const i = html.indexOf(mark, from); if (i < 0) throw new Error(`First paint: "${mark}" not found`); html = html.slice(0, i + mark.length) + add + html.slice(i + mark.length); };
  const data = (file, type) => `data:${type};base64,${fs.readFileSync(path.join(dist, file)).toString('base64')}`;
  const course = html.includes('data-film="course"') ? 'course-' : 'amnon-', en = /<html[^>]*lang="en"/.test(html);

  must(`/img/film-start-${course}tall.webp`, data(`img/film-start-${course}tall.webp`, 'image/webp'));
  // the hammer of the loading screen (home), so that screen too shows up whole
  if (html.includes('data-loader')) must('/img/hammer-hot-460.webp', data('img/hammer-hot-460.webp', 'image/webp'));
  const fonts = en ? ['karantina-latin-700', 'assistant-latin-400', 'assistant-latin-700'] : ['karantina-hebrew-700', 'assistant-hebrew-400', 'assistant-hebrew-700', 'assistant-latin-400'];
  for (const f of fonts) {
    html = html.replace(new RegExp(`<link rel="preload" href="/fonts/${f}-normal\\.woff2"[^>]*>\\s*`), '');
    must(`/fonts/${f}-normal.woff2`, data(`fonts/${f}-normal.woff2`, 'font/woff2'));
  }

  const text = en ? 'Ab1' : 'אב';
  // the whole first screen is in the page by now; the letters and the picture only have to be unpacked (a wide screen may still wait for its picture,
  // 4 seconds at the very most). Without this script, or if it fails, the page shows by itself (.hold in main.css)
  // behind the loading screen the film is asked for at once. Without that screen
  // the film is asked for the moment the first screen is up, before any of the site's code is here; banner-film.js takes it from there.
  // iPhones fetch nothing until play() is called, so it is called at once: muted, and banner-film.js holds the film until it is ready
  const film = `try{var f=d.querySelector('[data-film-tall]').dataset,v=d.createElement('video');if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&!(navigator.connection&&navigator.connection.saveData)){v.muted=true;v.playsInline=true;v.preload='auto';v.src=matchMedia('(max-aspect-ratio:4/5)').matches?f.filmTall:innerWidth>=1100&&f.filmLarge||f.filmWide;v.onplaying=function(){v.pause()};v.play().catch(function(){});window.__film=v}}catch(e){}`;
  const show = `(function(d){var h=d.documentElement,shown;window.__shown=new Promise(function(r){shown=r});function film(){${film}}var wait=h.classList.contains('is-loading'),done;if(wait){film();d.fonts.load('700 1em Karantina','${text}').then(function(){h.classList.add('fonts-ok')})}function go(){if(done)return;done=1;h.classList.add('fonts-ok','hold-end');h.classList.remove('hold');if(!wait)film();requestAnimationFrame(function(){requestAnimationFrame(function(){h.classList.remove('hold-end');shown()})})}try{var u=/url\\("?([^")]+)/.exec(getComputedStyle(d.querySelector('.hero__first')).backgroundImage),i=new Image();i.src=u[1];Promise.all([i.decode().catch(function(){})].concat(['700 1em Karantina','400 1em Assistant','700 1em Assistant'].map(function(f){return d.fonts.load(f,'${text}')}),${en ? '[]' : `[d.fonts.load('400 1em Assistant','25')]`})).then(go,go);setTimeout(go,4000)}catch(e){go()}})(document)`;
  after('</section>', html.indexOf('hero__first"'), `<script>${show}</script>`);
  after('<head>', 0, "<script>document.documentElement.classList.add('hold')</script>");
  return html;
};
