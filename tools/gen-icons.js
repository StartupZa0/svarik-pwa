const fs = require('fs');

// ---------- SVG иконка приложения (сварочная маска + искра) ----------
function iconSvg(size, pad) {
  const s = size;
  const p = pad;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}">
  <rect x="${p}" y="${p}" width="${s - 2 * p}" height="${s - 2 * p}" rx="${(s - 2 * p) * 0.22}" fill="#FF6B00"/>
  <g transform="translate(${s / 2},${s / 2}) scale(${s / 512}) translate(-256,-256)">
    <path d="M256 70 C160 70 100 130 100 220 C100 330 170 430 256 462 C342 430 412 330 412 220 C412 130 352 70 256 70 Z" fill="#2D2A32"/>
    <rect x="140" y="180" width="232" height="70" rx="14" fill="#1976D2"/>
    <rect x="152" y="192" width="90" height="46" rx="8" fill="#4FC3F7"/>
    <rect x="278" y="192" width="90" height="46" rx="8" fill="#4FC3F7"/>
    <path d="M270 290 L246 340 H268 L250 396 L306 330 H278 L296 290 Z" fill="#FFD54F"/>
  </g>
</svg>`;
}

// Минимальный валидный PNG без внешних зависимостей
function makePng(size, rgba) {
  function crc32(buf) {
    let table = crc32.table;
    if (!table) {
      table = crc32.table = [];
      for (let n = 0; n < 256; n++) {
        let c = n;
        for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        table[n] = c >>> 0;
      }
    }
    let c = 0xffffffff;
    for (const b of buf) c = table[(c ^ b) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }
  function chunk(type, data) {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
    return Buffer.concat([len, body, crc]);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6; // RGBA, 8 бит
  const row = Buffer.alloc(1 + size * 4);
  for (let x = 0; x < size; x++) {
    row[1 + x * 4] = rgba[0]; row[2 + x * 4] = rgba[1];
    row[3 + x * 4] = rgba[2]; row[4 + x * 4] = rgba[3];
  }
  const raw = Buffer.concat(Array(size).fill(row));
  // zlib stored (без сжатия)
  const deflate = (buf) => {
    const out = [Buffer.from([0x78, 0x01])];
    const MAX = 65535;
    for (let i = 0; i < buf.length; i += MAX) {
      const part = buf.slice(i, i + MAX);
      const last = i + MAX >= buf.length;
      const head = Buffer.alloc(5);
      head[0] = last ? 1 : 0; head.writeUInt16LE(part.length, 1); head.writeUInt16LE(~part.length & 0xffff, 3);
      out.push(head, part);
    }
    const adler = (() => {
      let a = 1, b = 0;
      for (const byte of buf) { a = (a + byte) % 65521; b = (b + a) % 65521; }
      const t = Buffer.alloc(4); t.writeUInt32BE(((b << 16) | a) >>> 0); return t;
    })();
    out.push(adler);
    return Buffer.concat(out);
  };
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflate(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

fs.writeFileSync('icons/icon.svg', iconSvg(512, 0));
fs.writeFileSync('icons/favicon.svg', iconSvg(64, 4));
fs.writeFileSync('icons/icon-192.png', makePng(192, [255, 107, 0, 255]));
fs.writeFileSync('icons/icon-512.png', makePng(512, [255, 107, 0, 255]));
fs.writeFileSync('icons/icon-maskable-512.png', makePng(512, [255, 107, 0, 255]));
fs.writeFileSync('images/logo.svg', iconSvg(120, 8));
console.log('icons done');
