// Generates numbered placeholder photos into photos/ (no dependencies).
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const dir = path.join(__dirname, '..', 'photos');
fs.mkdirSync(dir, { recursive: true });

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type), data]);
  const sum = Buffer.alloc(4);
  sum.writeUInt32BE(crc(body));
  return Buffer.concat([len, body, sum]);
}
function png(w, h, pixel) {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  let i = 0;
  for (let y = 0; y < h; y++) {
    raw[i++] = 0;
    for (let x = 0; x < w; x++) {
      const [r, g, b] = pixel(x, y);
      raw[i++] = r; raw[i++] = g; raw[i++] = b;
    }
  }
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w, 0);
  head.writeUInt32BE(h, 4);
  head[8] = 8; head[9] = 2;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', head),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function hsl(h, s, l) {
  const a = s * Math.min(l, 1 - l);
  const f = n => {
    const k = (n + h / 30) % 12;
    return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
  };
  return [f(0), f(8), f(4)];
}

// seven-segment digits for the big number
const SEG = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcdfg'];
function inDigit(d, x, y) { // x,y in 0..1 x 0..2
  const t = 0.2;
  const on = s => SEG[d].includes(s);
  const hor = yy => Math.abs(y - yy) < t / 2 && x > 0 && x < 1;
  const ver = (xx, y0, y1) => Math.abs(x - xx) < t / 2 && y > y0 && y < y1;
  return (on('a') && hor(0)) || (on('g') && hor(1)) || (on('d') && hor(2)) ||
    (on('f') && ver(0, 0, 1)) || (on('b') && ver(1, 0, 1)) ||
    (on('e') && ver(0, 1, 2)) || (on('c') && ver(1, 1, 2));
}

for (let n = 1; n <= 20; n++) {
  const portrait = n % 4 !== 0;
  const [w, h] = portrait ? [900, 1200] : [1200, 900];
  const hue = (n * 47) % 360;
  const digits = String(n).padStart(2, '0').split('').map(Number);
  const dw = Math.min(w, h) * 0.14;
  const buf = png(w, h, (x, y) => {
    const dx = (x - (w / 2 - dw * 1.35)) / dw;
    const dy = (y - (h / 2 - dw)) / dw;
    if (dy > -0.15 && dy < 2.15) {
      if (inDigit(digits[0], dx, dy) || inDigit(digits[1], dx - 1.7, dy)) return [255, 255, 255];
    }
    const t = (x / w + y / h) / 2;
    let light = 0.72 - t * 0.35;
    // rings and a checker so crops are recognisable
    const r = Math.hypot(x - w * 0.25, y - h * 0.22);
    if (r < w * 0.16) return hsl((hue + 50) % 360, 0.8, 0.75);
    if ((Math.floor(x / 90) + Math.floor(y / 90)) % 2) light -= 0.035;
    if (y > h * 0.75 + Math.sin(x / 70 + n) * 40) return hsl((hue + 180) % 360, 0.35, light * 0.8);
    return hsl(hue, 0.55, light);
  });
  fs.writeFileSync(path.join(dir, `placeholder-${String(n).padStart(2, '0')}.png`), buf);
}
console.log('Wrote 20 placeholder photos to photos/');
require('./update-photos.js');
