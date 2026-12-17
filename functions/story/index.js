
const privateHeaders = {
  'Cache-Control': 'private, no-store',
  'X-Robots-Tag': 'noindex, nofollow',
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'Content-Security-Policy': "default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' https://lh3.googleusercontent.com; connect-src https://lh3.googleusercontent.com; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
};

function unavailable(status) {
  return new Response(status === 503 ? 'Story admin belum tersedia.' : 'Akses Story admin diperlukan.', {
    status,
    headers: { ...privateHeaders, 'Content-Type': 'text/plain; charset=utf-8' },
  });
}

function decode(value) {
  return Uint8Array.from(atob(value.replace(/-/g, '+').replace(/_/g, '/')), character => character.charCodeAt(0));
}

async function verifiedOwner(token, issuer, audience, owner) {
  if (!token || token.length > 16384) return false;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return false;
    const [header, payload, signature] = parts;
    const decoder = new TextDecoder();
    const algorithm = JSON.parse(decoder.decode(decode(header)));
    const claims = JSON.parse(decoder.decode(decode(payload)));
    const now = Date.now() / 1000;
    if (algorithm.alg !== 'RS256' || typeof algorithm.kid !== 'string' ||
        claims.iss !== issuer || !Array.isArray(claims.aud) || !claims.aud.includes(audience) ||
        !Number.isFinite(claims.exp) || claims.exp <= now ||
        (claims.nbf !== undefined && (!Number.isFinite(claims.nbf) || claims.nbf > now)) ||
        typeof claims.email !== 'string' || claims.email.toLowerCase() !== owner) return false;

    const response = await fetch(issuer + '/cdn-cgi/access/certs');
    if (!response.ok) return false;
    const { keys } = await response.json();
    const key = keys.find(item => item.kid === algorithm.kid && item.kty === 'RSA');
    if (!key) return false;
    const publicKey = await crypto.subtle.importKey(
      'jwk', key, {name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'}, false, ['verify']
    );
    return await crypto.subtle.verify(
      'RSASSA-PKCS1-v1_5', publicKey, decode(signature), new TextEncoder().encode(header + '.' + payload)
    );
  } catch {
    return false;
  }
}

export async function onRequestGet({request, env}) {
  const issuer = env.STORY_ACCESS_ISSUER?.trim().replace(/\/$/, '');
  const owner = env.STORY_ADMIN_EMAIL?.trim().toLowerCase();
  const audience = env.STORY_ACCESS_AUDIENCE?.trim();
  if (!issuer || !/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(issuer) || !owner || !audience) return unavailable(503);
  const allowed = await verifiedOwner(request.headers.get('Cf-Access-Jwt-Assertion'), issuer, audience, owner);
  if (!allowed) return unavailable(403);

  try {
    const [stocks, covers] = await Promise.all(['/stock.json', '/covers.json'].map(async path => {
      const result = await env.ASSETS.fetch(new URL(path, request.url));
      if (!result.ok) throw new Error('Catalogue unavailable');
      return result.json();
    }));
    const units = stocks.map(unit => {
      const {s, m, y, km, g, p, st, f, c, cc, roadClass} = unit;
      const cover = covers[s]?.cover;
      return {s, m, y, km, g, p, st, f, c, cc, roadClass, cover: /^[\w-]+$/.test(cover ?? '') ? cover : ''};
    });
    const safeStock = JSON.stringify(units).replace(/</g, '\\u003c');
    return new Response(render(safeStock), {
      headers: { ...privateHeaders, 'Content-Type': 'text/html; charset=utf-8' },
    });
  } catch {
    return unavailable(503);
  }
}

const browserCode = "\nconst unitSelect = document.getElementById('unit');\nconst download = document.getElementById('download');\nconst status = document.getElementById('status');\nconst stock = JSON.parse(document.getElementById('stock').textContent);\nconst format = new Intl.NumberFormat('ms-MY', { maximumFractionDigits: 0 });\nfor (const unit of stock) unitSelect.add(new Option(unit.s + ' · ' + unit.m, unit.s));\nconst requested = new URLSearchParams(location.search).get('unit');\nif (requested && stock.some(unit => unit.s === requested)) unitSelect.value = requested;\n\nfunction loadImage(source) {\n  return new Promise((resolve, reject) => {\n    const image = new Image();\n    image.crossOrigin = 'anonymous';\n    image.onload = () => resolve(image);\n    image.onerror = reject;\n    image.src = source;\n  });\n}\n\nfunction makeStory(unit, logo, photo) {\n  const canvas = document.createElement('canvas');\n  canvas.width = 1080;\n  canvas.height = 1920;\n  const pen = canvas.getContext('2d');\n  const navy = '#0b2852', yellow = '#ffda24', blue = '#174986';\n  function box(x, y, width, height, color, radius = 0, outline) {\n    pen.beginPath();\n    pen.roundRect(x, y, width, height, radius);\n    pen.fillStyle = color;\n    pen.fill();\n    if (outline) {\n      pen.lineWidth = 4;\n      pen.strokeStyle = outline;\n      pen.stroke();\n    }\n  }\n  function label(value, x, y, size, color = navy, weight = 650, maxWidth = 900, align = 'left') {\n    pen.font = weight + ' ' + size + 'px system-ui, sans-serif';\n    pen.fillStyle = color;\n    pen.textAlign = align;\n    pen.fillText(String(value), x, y, maxWidth);\n  }\n  box(0, 0, 1080, 1920, navy);\n  box(34, 92, 1012, 1736, '#f7faff', 28, '#bcd1ef');\n  box(46, 104, 988, 128, navy, 20);\n  pen.drawImage(logo, 76, 140, 252, 53);\n  box(660, 132, 238, 70, yellow, 15);\n  label('Stok ' + unit.s, 779, 178, 33, navy, 800, 210, 'center');\n  box(920, 132, 72, 72, navy, 36, '#7fa6de');\n  label('×', 956, 182, 47, '#fff', 650, 56, 'center');\n  box(48, 230, 984, 6, yellow);\n  let modelY = 365;\n  if (/INCOMING/i.test(unit.st)) {\n    box(78, 267, 195, 51, yellow, 12);\n    label('INCOMING', 175, 302, 27, navy, 800, 176, 'center');\n    modelY = 382;\n  }\n  label(unit.m, 78, modelY, 52, navy, 850, 914);\n  box(78, 423, 924, 720, '#e8effa', 22, blue);\n  const scale = Math.min(912 / photo.width, 708 / photo.height);\n  const width = photo.width * scale;\n  const height = photo.height * scale;\n  pen.drawImage(photo, (1080 - width) / 2, 429 + (708 - height) / 2, width, height);\n  box(566, 1058, 420, 101, yellow, 19, blue);\n  label('Harga jualan', 590, 1095, 27, navy);\n  label(unit.p == null ? 'Atas pertanyaan' : 'RM ' + format.format(unit.p), 590, 1140, 42, navy, 850, 370);\n  const monthly = unit.p == null ? NaN : window.QuotationFinance?.estimate(unit);\n  label('ANGGARAN BULANAN · ' + (Number.isFinite(monthly) ? 'RM ' + format.format(monthly / 100) + ' / bulan' : 'Semak dengan SA'), 78, 1230, 31, blue, 800);\n  const specs = [\n    ['Tahun', unit.y || '—'],\n    ['Perbatuan', unit.km == null ? '—' : format.format(unit.km) + ' km'],\n    ['Gred', unit.g || '—'],\n  ];\n  for (const [index, [name, value]] of specs.entries()) {\n    const x = 78 + index * 313;\n    box(x, 1273, 298, 113, '#e8f0fe', 17, '#c7d9f4');\n    label(value, x + 19, 1323, 36, navy, 800, 260);\n    label(name, x + 19, 1363, 25, blue);\n  }\n  const description = [unit.c, unit.f].filter(Boolean).join(' · ');\n  const words = description.split(/\\s+/);\n  let line = '', y = 1451;\n  for (const word of words) {\n    pen.font = '550 29px system-ui, sans-serif';\n    const next = line ? line + ' ' + word : word;\n    if (pen.measureText(next).width > 900 && line) {\n      label(line, 78, y, 29, navy, 550);\n      y += 38;\n      if (y > 1603) { label('…', 78, y, 29, navy); line = ''; break; }\n      line = word;\n    } else line = next;\n  }\n  if (line) label(line, 78, y, 29, navy, 550);\n  label('Harga dan status stok tertakluk kepada pengesahan.', 78, 1688, 23, '#476184', 500);\n  box(46, 1734, 988, 80, navy, 19);\n  label('WhatsApp 018-349 6909', 78, 1784, 29, yellow, 760);\n  label('maddayatrecond.com', 1002, 1784, 28, '#fff', 700, 360, 'right');\n  return new Promise(resolve => canvas.toBlob(resolve, 'image/png'));\n}\n\ndownload.addEventListener('click', async () => {\n  const unit = stock.find(item => item.s === unitSelect.value);\n  if (!unit?.cover) {\n    status.textContent = 'Gambar depan belum tersedia untuk unit ini.';\n    return;\n  }\n  download.disabled = true;\n  status.textContent = 'Menjana gambar…';\n  try {\n    const [logo, photo] = await Promise.all([\n      loadImage('/assets/quotation-logo.webp'),\n      loadImage('https://lh3.googleusercontent.com/d/' + encodeURIComponent(unit.cover) + '=w1080-rj'),\n    ]);\n    const blob = await makeStory(unit, logo, photo);\n    if (!blob) throw new Error('PNG unavailable');\n    const url = URL.createObjectURL(blob);\n    const link = document.createElement('a');\n    link.href = url;\n    link.download = 'Maddayat-Story-' + unit.s.replaceAll(' ', '-') + '.png';\n    document.body.append(link);\n    link.click();\n    link.remove();\n    setTimeout(() => URL.revokeObjectURL(url), 60000);\n    status.textContent = 'Gambar Story dah dijana.';\n  } catch {\n    status.textContent = 'Gambar belum dapat dijana. Cuba lagi.';\n  } finally {\n    download.disabled = false;\n  }\n});\n";

function render(stock) {
  return `<!doctype html><html lang="ms"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>Story admin | Maddayat Recond</title>
<style>body{margin:0;background:#edf4fd;color:#102958;font:16px system-ui,sans-serif}main{max-width:560px;margin:40px auto;padding:24px}label{display:grid;gap:8px}select,button{width:100%;padding:14px;font:inherit;border:1px solid #a5bad8;border-radius:10px}button{margin-top:16px;background:#ffda24;color:#102958;font-weight:800;cursor:pointer}</style></head>
<body><main><h1>Muat Turun Story</h1><label>Unit katalog<select id="unit"></select></label><button type="button" id="download">Muat Turun Story</button><p role="status" id="status"></p></main>
<script type="application/json" id="stock">${stock}</script><script src="/assets/quotation-finance.js"></script><script>${browserCode}</script></body></html>`;
}
