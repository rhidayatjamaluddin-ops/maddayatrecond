const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const records = require('../stock.json');
const isBooked = unit => /\b(?:BOOKING|BOOKED|LOU)\b/i.test(unit.st || '');
const stocks = records.filter(unit => !isBooked(unit));
const covers = require('../covers.json');
const origin = 'https://maddayatrecond.com';
const destination = path.join(root, 'unit');

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
}

function fileName(stock) {
  return stock.toLowerCase().replace(/\s+/g, '-') + '.html';
}

function renderUnit(unit, stock) {
  const title = escapeHtml(unit.m + ' · Stok ' + unit.s);
  const description = escapeHtml([
    'Maddayat Recond', unit.y && 'Tahun ' + unit.y, unit.c,
    /INCOMING/i.test(unit.st) && 'Incoming', 'Lihat butiran unit',
  ].filter(Boolean).join(' · '));
  const page = origin + '/unit/' + fileName(stock);
  const unitLink = escapeHtml('/?' + new URLSearchParams({unit: unit.s}) + '#katalog');
  const cover = covers[unit.s]?.cover;
  const image = cover ? (cover.startsWith('/assets/unit-photos/') ? origin + cover : 'https://lh3.googleusercontent.com/d/' + encodeURIComponent(cover) + '=w640-rj') : '';
  const imageTags = image ? `
  <meta property="og:image" content="${escapeHtml(image)}">
  <meta property="og:image:alt" content="${title}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:image" content="${escapeHtml(image)}">` : '';
  return `<!doctype html>
<html lang="ms">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex">
  <title>${title} | Maddayat Recond</title>
  <meta name="description" content="${description}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Maddayat Recond">
  <meta property="og:locale" content="ms_MY">
  <meta property="og:url" content="${page}">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">${imageTags}
  <script src="/assets/open-shared-unit.js" defer></script>
</head>
<body>
  <main><h1>${title}</h1>
    <p>${description}</p>
    <a id="open-unit" href="${unitLink}">Buka butiran unit</a>
  </main>
</body>
</html>
`;
}

const pages = new Map();
for (const unit of stocks) pages.set(unit.s, unit);
for (const unit of stocks) {
  if (unit.previousStock && !pages.has(unit.previousStock)) pages.set(unit.previousStock, unit);
}

fs.mkdirSync(destination, { recursive: true });
for (const [stock, unit] of pages) {
  if (!/^[A-Z]+ \d+$/.test(stock)) throw new Error('Unexpected stock number ' + stock);
  fs.writeFileSync(path.join(destination, fileName(stock)), renderUnit(unit, stock));
}
// Explicit bookings must not keep a public share page or stale car metadata.
for (const unit of records.filter(isBooked)) {
  for (const stock of [unit.s, unit.previousStock]) {
    if (stock && !pages.has(stock) && /^[A-Z]+ \d+$/.test(stock)) {
      fs.rmSync(path.join(destination, fileName(stock)), { force: true });
    }
  }
}
// Keep other old pages working; the catalogue handles ordinary unavailable stock.
console.log('Updated ' + pages.size + ' share pages.');
