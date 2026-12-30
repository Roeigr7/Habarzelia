// Builds the favicons and the per-page share images: node scripts/icons.cjs
// The circle keeps a small margin so browsers never clip its edge, and the logo is centred on its own bounding box.
// After changing the design, bump ?v= in src/partials/head.html and public/dashboard so browsers drop the old icon.
const sharp = require('sharp'), fs = require('fs'), path = require('path');
const pub = path.join(__dirname, '..', 'public');
const d = fs.readFileSync(path.join(__dirname, '..', 'src', 'logo-path.txt'), 'utf8').trim();

// viewBox is centred on the logo's bounding box (1392.5, 1325.5); 45 units of stroke keep thin parts readable at 16px
const SIZE = 2600, R = SIZE * 0.46875, CX = 1392.5, CY = 1325.5;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${CX - SIZE / 2} ${CY - SIZE / 2} ${SIZE} ${SIZE}"><circle cx="${CX}" cy="${CY}" r="${R}" fill="#0b0b0c"/><path fill="#ffb000" stroke="#ffb000" stroke-width="45" stroke-linejoin="round" fill-rule="evenodd" d="${d}"/></svg>`;
const png = (s) => sharp(Buffer.from(svg), { density: 72 }).resize(s, s).png().toBuffer();

const share = {
  workshops: 'ws-couple-4-1600', course: 'course-vise-1600', lectures: 'demo-flame-hd-1600',
  about: 'about-smithy-1600', gallery: 'gallery-birds-1600', articles: 'step-2-1600',
};

(async () => {
  fs.writeFileSync(path.join(pub, 'favicon.svg'), svg);
  for (const s of [48, 96, 192]) fs.writeFileSync(path.join(pub, `favicon-${s}.png`), await png(s));

  const sizes = [16, 32, 48], imgs = await Promise.all(sizes.map(png));
  const head = Buffer.alloc(6 + 16 * sizes.length);
  head.writeUInt16LE(1, 2); head.writeUInt16LE(sizes.length, 4);
  let off = head.length;
  sizes.forEach((s, i) => {
    const p = 6 + 16 * i;
    head[p] = s; head[p + 1] = s;
    head.writeUInt16LE(1, p + 4); head.writeUInt16LE(32, p + 6);
    head.writeUInt32LE(imgs[i].length, p + 8); head.writeUInt32LE(off, p + 12);
    off += imgs[i].length;
  });
  fs.writeFileSync(path.join(pub, 'favicon.ico'), Buffer.concat([head, ...imgs]));

  // JPEG at 1200x630: WhatsApp and Facebook show it large and without cropping
  for (const [page, src] of Object.entries(share)) {
    await sharp(path.join(pub, 'img', `${src}.webp`)).resize(1200, 630, { fit: 'cover', position: 'attention' })
      .jpeg({ quality: 82, mozjpeg: true }).toFile(path.join(pub, 'img', `og-${page}.jpg`));
  }
})();
