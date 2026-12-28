(() => {
  const dialog = byId('image-dialog');
  const preview = byId('image-preview');
  const status = byId('image-status');
  const share = byId('share-image');
  const download = byId('download-image');
  const whatsapp = byId('open-whatsapp');
  const hint = byId('share-hint');
  let imageUrl;
  let imageFile;

  async function buildQuotationImage(data) {
    const logo = document.querySelector('header img');
    const vehicle = new Image();
    vehicle.crossOrigin = 'anonymous';
    const displayedPhoto = byId('unit-photo');
    if (!displayedPhoto.hidden && displayedPhoto.src) vehicle.src = displayedPhoto.src;
    await Promise.allSettled([logo.decode(), vehicle.decode()]);
    const selection = [
      ...data.removed.map(item => [item.name, '−' + format(item.cents)]),
      ...data.added.map(item => [item.name, '+' + format(item.cents)]),
    ];
    const breakdown = typeof motorQuote !== 'undefined' && motorQuote ? [
      ['Harga motosikal', format(quote.body)],
      ['Insurans', data.hasInsurance ? format(data.insurance) : 'Belum dimasukkan'],
      ['Road tax', data.hasRoadTax ? format(data.roadtax) : 'Belum dimasukkan'],
      ['Caj lain', format(data.fee)],
      ['Markup loan', format(data.markup)],
    ] : [
      ['Harga body asal', format(quote.body)],
      ['Potongan free gift', data.discount ? '−' + format(data.discount) : format(0)],
      ['Harga body selepas potongan', format(data.body)],
      ['Aksesori tambahan', format(data.addOns)],
      ['Insurans dalam quotation · NCD ' + data.ncd + '%', format(data.insurance)],
      ['Road tax tahunan · ' + data.cc + ' cc', format(data.roadtax)],
      ['Caj tetap', format(data.fee)],
      ['Markup loan', format(data.markup)],
    ];
    const width = 880;
    const termNoticeHeight = data.motorTermNotice ? 29 : 0;
    const height = 1320 + selection.length * 37 + (selection.length ? 55 : 0) + termNoticeHeight;
    const canvas = Object.assign(document.createElement('canvas'), {width, height});
    const pen = canvas.getContext('2d');
    const navy = '#102958';
    const blue = '#06399c';
    const yellow = '#ffda24';
    function box(x, y, w, h, radius, color, stroke) {
      pen.beginPath();
      pen.roundRect(x, y, w, h, radius);
      pen.fillStyle = color;
      pen.fill();
      if (stroke) {
        pen.strokeStyle = stroke;
        pen.lineWidth = 2;
        pen.stroke();
      }
    }
    function label(value, x, y, size, color = navy, weight = 500, align = 'left', maxWidth) {
      pen.font = weight + ' ' + size + 'px system-ui, sans-serif';
      pen.textAlign = align;
      pen.fillStyle = color;
      if (maxWidth) pen.fillText(value, x, y, maxWidth);
      else pen.fillText(value, x, y);
    }
    function photo(image, x, y, w, h, fit) {
      if (!image.naturalWidth) return;
      const factor = Math[fit === 'cover' ? 'max' : 'min'](w / image.naturalWidth, h / image.naturalHeight);
      const drawnWidth = image.naturalWidth * factor;
      const drawnHeight = image.naturalHeight * factor;
      pen.save();
      pen.beginPath();
      pen.roundRect(x, y, w, h, 12);
      pen.clip();
      pen.drawImage(image, x + (w - drawnWidth) / 2, y + (h - drawnHeight) / 2, drawnWidth, drawnHeight);
      pen.restore();
    }
    function drawRow(entry, y, light = false) {
      label(entry[0], 70, y, 23, light ? '#445a7c' : navy, 540, 'left', 495);
      label(entry[1], 810, y, 23, navy, 730, 'right', 220);
    }

    pen.fillStyle = navy;
    pen.fillRect(0, 0, width, height);
    box(8, 8, 864, height - 16, 27, yellow);
    box(13, 13, 854, height - 26, 23, '#f1f5ff');
    box(25, 25, 830, 132, 18, blue);
    photo(logo, 57, 45, 260, 66, 'contain');
    label(typeof motorQuote !== 'undefined' && motorQuote ? 'QUOTATION MOTOSIKAL' : 'QUOTATION KERETA', 820, 72, 25, '#fff', 800, 'right');
    label(quote.stock ? 'STOK ' + quote.stock : 'KIRAAN SENDIRI', 820, 109, 20, yellow, 700, 'right');

    box(42, 175, 796, 185, 16, '#fff', '#cbd9ed');
    photo(vehicle, 54, 186, 215, 162, 'cover');
    const nameX = vehicle.naturalWidth ? 294 : 70;
    label(quote.name, nameX, 246, 34, navy, 820, 'left', 805 - nameX);
    label(quote.stock ? 'No. stok ' + quote.stock : 'Harga dimasukkan sendiri', nameX, 288, 24, '#445a7c');

    box(42, 376, 796, 396, 16, '#fff', '#cbd9ed');
    label('Pecahan harga', 70, 422, 28, navy, 820);
    let y = 469;
    for (const [index, row] of breakdown.entries()) {
      if (index % 2 === 0) box(56, y - 27, 768, 37, 8, '#eef4ff');
      drawRow(row, y);
      y += 40;
    }
    y = 793;
    if (selection.length) {
      box(42, y, 796, 55 + selection.length * 37, 16, '#fff', '#cbd9ed');
      label('Pilihan pakej & aksesori', 70, y + 37, 25, navy, 800);
      for (const [index, row] of selection.entries()) drawRow(row, y + 74 + index * 37, true);
      y += 70 + selection.length * 37;
    }
    box(42, y, 796, 115, 16, yellow);
    label('TOTAL ON THE ROAD', 70, y + 38, 24, navy, 820);
    label(format(data.total), 70, y + 90, 47, navy, 850, 'left', 740);
    y += 132;
    box(42, y, 796, 191, 16, '#e5eeff', '#cbd9ed');
    drawRow(['Deposit', format(data.deposit)], y + 36);
    drawRow(['Jumlah loan selepas deposit', format(data.principal)], y + 72);
    label('Anggaran bulanan · ' + data.rateLabel + ' rata · ' + data.years + ' tahun', 70, y + 115, 22, navy, 720);
    label(format(data.monthly) + ' / bulan', 70, y + 165, 38, blue, 850, 'left', 740);
    label(data.omittedCosts?.length ? 'Anggaran belum termasuk ' + data.omittedCosts.join(' dan ') + '.' : 'Anggaran tertakluk kepada pengesahan SA dan tawaran bank.', 50, height - 128 - termNoticeHeight, 20, '#445a7c', 500, 'left', 780);
    if (data.motorTermNotice) label(data.motorTermNotice, 50, height - 128, 20, '#445a7c', 500, 'left', 780);
    box(42, height - 102, 796, 65, 14, blue);
    label('WhatsApp 018-349 6909', 63, height - 61, 23, yellow, 820);
    label('maddayatrecond.com', 818, height - 61, 23, '#fff', 700, 'right');

    return new Promise((resolve, reject) => {
      canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('PNG unavailable')), 'image/png');
    });
  }

  byId('open-image').addEventListener('click', async () => {
    if (!imageQuote) return;
    preview.hidden = share.hidden = download.hidden = whatsapp.hidden = hint.hidden = true;
    status.hidden = false;
    status.textContent = 'Menjana gambar…';
    dialog.showModal();
    try {
      const blob = await buildQuotationImage(imageQuote);
      if (!dialog.open) return;
      imageFile = new File([blob], 'Quotation-Maddayat-' + (quote.stock || 'Kiraan-Sendiri').replaceAll(' ', '-') + '.png', {type: 'image/png'});
      if (imageUrl) URL.revokeObjectURL(imageUrl);
      imageUrl = URL.createObjectURL(blob);
      preview.src = imageUrl;
      download.href = imageUrl;
      download.download = imageFile.name;
      status.hidden = true;
      preview.hidden = download.hidden = whatsapp.hidden = hint.hidden = false;
      share.hidden = !navigator.canShare?.({files: [imageFile]});
      hint.textContent = share.hidden
        ? 'Muat turun gambar, kemudian lampirkan di WhatsApp SA atau hantar kepada pelanggan.'
        : 'Pilih WhatsApp dan kontak SA atau pelanggan. Kau juga boleh simpan gambar dahulu.';
    } catch {
      status.textContent = 'Gambar belum dapat dijana. Tutup dan cuba lagi.';
    }
  });

  share.addEventListener('click', async () => {
    try {
      await navigator.share({files: [imageFile], title: 'Quotation Maddayat Recond'});
    } catch (error) {
      if (error.name !== 'AbortError') {
        hint.textContent = 'Muat turun PNG dan lampirkan gambar dalam WhatsApp.';
      }
    }
  });
})();
