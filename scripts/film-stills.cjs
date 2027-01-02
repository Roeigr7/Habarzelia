// The still that stands before a film is always that film's own first frame (12-31 Roei). It is taken from Chromium, not from ffmpeg,
// so its colours are the ones the film has on the page and the change from still to film cannot be seen.
// A changed film needs a new still under a new name (files are cached for good).
// Usage: npm i --no-save playwright && node scripts/film-stills.cjs [start of a film's name, to do only that one]
const { chromium } = require('playwright'), sharp = require('sharp'), http = require('http'), fs = require('fs'), path = require('path');
const pub = path.join(__dirname, '..', 'public');
// film: [still, quality, widths (none = one file at the film's own size), also avif]
const FILMS = {
  'promo-tall-3': ['film-start-amnon-tall', 78], 'promo-wide-1920-3': ['film-start-amnon-wide', 76],
  'course-banner-tall-1': ['film-start-course-tall', 82], 'course-banner-wide-1': ['film-start-course-wide', 82],
  'clip-720-1': ['clip-start-720', 82, null, true],
  'workshop-forging-1': ['ws-forging-start', 82, [480], true], 'workshop-forging-full-1': ['ws-forging-full-start', 82],
  'workshop-grinding-1': ['ws-grinding-start', 82, [480, 720], true], 'workshop-grinding-full-1': ['ws-grinding-full-start', 82],
  'lecture-strike-1': ['lecture-strike-start', 82, [480, 960], true], 'lecture-film-1': ['lecture-film-start', 82],
  'course-say-1': ['course-say-1-start', 82, [480, 848], true], 'course-say-2': ['course-say-2-start', 82, [480, 848], true], 'course-say-3': ['course-say-3-start', 82, [480, 848], true],
};
(async () => {
  const srv = http.createServer((q, r) => {
    if (q.url === '/') { r.setHeader('content-type', 'text/html'); r.end('.'); return; }
    const b = fs.readFileSync(path.join(pub, q.url)), m = /bytes=(\d+)-(\d*)/.exec(q.headers.range || 'bytes=0-');
    const from = +m[1], to = m[2] ? +m[2] : b.length - 1;
    r.writeHead(206, { 'content-type': 'video/mp4', 'content-range': `bytes ${from}-${to}/${b.length}`, 'content-length': to - from + 1 });
    r.end(b.subarray(from, to + 1));
  }).listen(8199);
  const br = await chromium.launch(), page = await br.newPage();
  await page.goto('http://localhost:8199/');
  for (const [film, [still, quality, widths, avif]] of Object.entries(FILMS)) {
    if (process.argv[2] && !film.startsWith(process.argv[2])) continue;
    const url = await page.evaluate(async (src) => {
      const v = document.createElement('video');
      v.muted = true; v.preload = 'auto'; v.src = src;
      await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = () => no(new Error(src)); });
      const c = document.createElement('canvas');
      c.width = v.videoWidth; c.height = v.videoHeight;
      c.getContext('2d').drawImage(v, 0, 0);
      return c.toDataURL('image/png');
    }, `/video/${film}.mp4`);
    const png = Buffer.from(url.split(',')[1], 'base64');
    for (const w of widths || [0]) {
      const im = () => (w ? sharp(png).resize({ width: w, withoutEnlargement: true }) : sharp(png));
      const out = path.join(pub, 'img', w ? `${still}-${w}` : still);
      await im().webp({ quality, smartSubsample: true }).toFile(`${out}.webp`);
      if (avif) await im().avif({ quality: quality - 18 }).toFile(`${out}.avif`);
    }
    console.log(still);
  }
  await br.close(); srv.close();
})();
