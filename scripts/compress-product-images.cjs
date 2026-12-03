// One-off: compress the owner-supplied product photos into web assets.
// Delete this file after running; images are committed to public/images/products.
const sharp = require('sharp');
const fs = require('fs');
const dir = 'C:/Users/user/.ilmucode/cli/image-cache/sess_3491f8ce-2158-4b7a-b019-443ecf727d42/';
const out = 'public/images/products/';
// Ordered to match products.ts order.
const map = [
  ['image-c1766844fd42816a39aa8e969b5929f4.webp', 'aura-kasturi-raudah'],
  ['image-298d93e3ece876ec8f8a36b0025d5d33.webp', 'aura-kasturi-gaharu'],
  ['image-75daef459f96383aa96ebe75a6f144be.webp', 'aura-kasturi-putih'],
  ['image-ec638f1f6700a994c71a2ad1678e0751.webp', 'aura-kasturi-kijang-asli'],
  ['image-da1f3fbbf86a78f55faf84508fa25047.webp', 'aura-kasturi-hitam'],
  ['image-55ee5ecc10e8feb003b1e6628720b4c2.webp', 'aromaterapi-bidara-fresh'],
  ['image-2a87db1dc29d1319c8b9b3b281e6e011.webp', 'aromastick-bidara-fresh']
];
(async () => {
  for (const [src, slug] of map) {
    await sharp(dir + src)
      .resize({ width: 720, withoutEnlargement: true })
      .webp({ quality: 72 })
      .toFile(out + slug + '.webp');
    const kb = Math.round(fs.statSync(out + slug + '.webp').size / 1024);
    console.log(slug + '.webp', kb + ' KB');
  }
})().catch((e) => { console.error(e); process.exit(1); });
