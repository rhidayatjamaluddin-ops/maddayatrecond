window.downloadUnitStory = (() => {
  const format = new Intl.NumberFormat('ms-MY', { maximumFractionDigits: 0 });

function loadImage(source) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = source;
  });
}

function makeStory(unit, logo, photo) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1920;
  const pen = canvas.getContext('2d');
  const navy = '#0b2852', yellow = '#ffda24', blue = '#174986';
  function box(x, y, width, height, color, radius = 0, outline) {
    pen.beginPath();
    pen.roundRect(x, y, width, height, radius);
    pen.fillStyle = color;
    pen.fill();
    if (outline) {
      pen.lineWidth = 4;
      pen.strokeStyle = outline;
      pen.stroke();
    }
  }
  function label(value, x, y, size, color = navy, weight = 650, maxWidth = 900, align = 'left') {
    pen.font = weight + ' ' + size + 'px system-ui, sans-serif';
    pen.fillStyle = color;
    pen.textAlign = align;
    pen.fillText(String(value), x, y, maxWidth);
  }
  box(0, 0, 1080, 1920, navy);
  box(34, 92, 1012, 1736, '#f7faff', 28, '#bcd1ef');
  box(46, 104, 988, 128, navy, 20);
  pen.drawImage(logo, 76, 140, 252, 53);
  box(660, 132, 238, 70, yellow, 15);
  label('Stok ' + unit.s, 779, 178, 33, navy, 800, 210, 'center');
  box(920, 132, 72, 72, navy, 36, '#7fa6de');
  label('×', 956, 182, 47, '#fff', 650, 56, 'center');
  box(48, 230, 984, 6, yellow);
  let modelY = 365;
  if (/INCOMING/i.test(unit.st)) {
    box(78, 267, 195, 51, yellow, 12);
    label('INCOMING', 175, 302, 27, navy, 800, 176, 'center');
    modelY = 382;
  }
  label(unit.m, 78, modelY, 52, navy, 850, 914);
  box(78, 423, 924, 720, '#e8effa', 22, blue);
  const scale = Math.min(912 / photo.width, 708 / photo.height);
  const width = photo.width * scale;
  const height = photo.height * scale;
  pen.drawImage(photo, (1080 - width) / 2, 429 + (708 - height) / 2, width, height);
  box(566, 1058, 420, 101, yellow, 19, blue);
  label('Harga jualan', 590, 1095, 27, navy);
  label(unit.p == null ? 'Atas pertanyaan' : 'RM ' + format.format(unit.p), 590, 1140, 42, navy, 850, 370);
  const monthly = unit.p == null ? NaN : window.QuotationFinance?.estimate(unit);
  label('ANGGARAN BULANAN · ' + (Number.isFinite(monthly) ? 'RM ' + format.format(monthly / 100) + ' / bulan' : 'Semak dengan SA'), 78, 1230, 31, blue, 800);
  const specs = [
    ['Tahun', unit.y || '—'],
    ['Perbatuan', unit.km == null ? '—' : format.format(unit.km) + ' km'],
    ['Gred', unit.g || '—'],
  ];
  for (const [index, [name, value]] of specs.entries()) {
    const x = 78 + index * 313;
    box(x, 1273, 298, 113, '#e8f0fe', 17, '#c7d9f4');
    label(value, x + 19, 1323, 36, navy, 800, 260);
    label(name, x + 19, 1363, 25, blue);
  }
  const description = [unit.c, unit.f].filter(Boolean).join(' · ');
  const words = description.split(/\s+/);
  let line = '', y = 1451;
  for (const word of words) {
    pen.font = '550 29px system-ui, sans-serif';
    const next = line ? line + ' ' + word : word;
    if (pen.measureText(next).width > 900 && line) {
      label(line, 78, y, 29, navy, 550);
      y += 38;
      if (y > 1603) { label('…', 78, y, 29, navy); line = ''; break; }
      line = word;
    } else line = next;
  }
  if (line) label(line, 78, y, 29, navy, 550);
  label('Harga dan status stok tertakluk kepada pengesahan.', 78, 1688, 23, '#476184', 500);
  box(46, 1734, 988, 80, navy, 19);
  label('WhatsApp 018-349 6909', 78, 1784, 29, yellow, 760);
  label('maddayatrecond.com', 1002, 1784, 28, '#fff', 700, 360, 'right');
  return new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
}


  return async (unit, photoId) => {
    const [logo, photo] = await Promise.all([
      loadImage('/assets/quotation-logo.webp'),
      loadImage('https://lh3.googleusercontent.com/d/' + encodeURIComponent(photoId) + '=w1080-rj'),
    ]);
    const blob = await makeStory(unit, logo, photo);
    if (!blob) throw new Error('PNG unavailable');

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'Maddayat-Story-' + unit.s.replaceAll(' ', '-') + '.png';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  };
})();
