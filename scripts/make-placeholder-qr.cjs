// One-off generator for public/images/payment-qr.png (clearly marked placeholder, not a scannable QR).
const zlib = require('zlib');
const fs = require('fs');
const path = require('path');

const W = 400;
const H = 400;
const px = Buffer.alloc(W * H * 3);
for (let i = 0; i < W * H; i++) {
  px[i * 3] = 0xf2;
  px[i * 3 + 1] = 0xf0;
  px[i * 3 + 2] = 0xec;
}

const F = {
  A: [0x0e, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  B: [0x1e, 0x11, 0x11, 0x1e, 0x11, 0x11, 0x1e],
  C: [0x0e, 0x11, 0x10, 0x10, 0x10, 0x11, 0x0e],
  D: [0x1e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x1e],
  E: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x1f],
  F: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x10],
  H: [0x11, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  I: [0x1f, 0x04, 0x04, 0x04, 0x04, 0x04, 0x1f],
  L: [0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x1f],
  M: [0x11, 0x1b, 0x15, 0x15, 0x11, 0x11, 0x11],
  N: [0x11, 0x19, 0x15, 0x13, 0x11, 0x11, 0x11],
  O: [0x0e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  P: [0x1e, 0x11, 0x11, 0x1e, 0x10, 0x10, 0x10],
  Q: [0x0e, 0x11, 0x11, 0x11, 0x15, 0x12, 0x0d],
  R: [0x1e, 0x11, 0x11, 0x1e, 0x14, 0x12, 0x11],
  T: [0x1f, 0x04, 0x04, 0x04, 0x04, 0x04, 0x04],
  U: [0x11, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  V: [0x11, 0x11, 0x11, 0x11, 0x11, 0x0a, 0x04],
  W: [0x11, 0x11, 0x11, 0x15, 0x15, 0x15, 0x0a],
  Y: [0x11, 0x11, 0x11, 0x0a, 0x04, 0x04, 0x04],
  '.': [0, 0, 0, 0, 0, 0x0c, 0x0c],
  ' ': [0, 0, 0, 0, 0, 0, 0]
};

function drawText(str, ox, oy, scale, set) {
  let cx = ox;
  for (const ch of str) {
    const g = F[ch];
    if (g) {
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 5; c++) {
          if (g[r] & (1 << (4 - c))) {
            for (let dy = 0; dy < scale; dy++) {
              for (let dx = 0; dx < scale; dx++) {
                const x = cx + c * scale + dx;
                const y = oy + r * scale + dy;
                if (x >= 0 && x < W && y >= 0 && y < H) {
                  set((y * W + x) * 3);
                }
              }
            }
          }
        }
      }
    }
    cx += 6 * scale;
  }
}

const ink = (i) => {
  px[i] = 0x1c; px[i + 1] = 0x1a; px[i + 2] = 0x17;
};
const accent = (i) => {
  px[i] = 0xb4; px[i + 1] = 0x5b; px[i + 2] = 0x3e;
};

drawText('PAYMENT QR', 70, 130, 6, ink);
drawText('PLACEHOLDER', 55, 210, 4, accent);
drawText('NOT FOR PAYMENT', 90, 260, 3, ink);
drawText('AWARIF', 130, 70, 4, accent);

for (let x = 0; x < W; x++) {
  for (const y of [10, H - 11]) ink((y * W + x) * 3);
}
for (let y = 0; y < H; y++) {
  for (const x of [10, W - 11]) ink((y * W + x) * 3);
}

function crc32(buf) {
  let c;
  const t = [];
  for (let n = 0; n < 256; n++) {
    c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  let cr = 0xffffffff;
  for (const b of buf) cr = t[(cr ^ b) & 0xff] ^ (cr >>> 8);
  return (cr ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}

const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0);
ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8;
ihdr[9] = 2;

const raw = Buffer.alloc(H * (W * 3 + 1));
for (let y = 0; y < H; y++) {
  raw[y * (W * 3 + 1)] = 0;
  px.copy(raw, y * (W * 3 + 1) + 1, y * W * 3, (y + 1) * W * 3);
}

const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk('IHDR', ihdr),
  chunk('IDAT', zlib.deflateSync(raw)),
  chunk('IEND', Buffer.alloc(0))
]);

const out = path.join(process.cwd(), 'public', 'images', 'payment-qr.png');
fs.writeFileSync(out, png);
console.log('written', out, png.length, 'bytes');
