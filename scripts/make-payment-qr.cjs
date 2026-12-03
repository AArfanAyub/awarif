// One-off: convert the owner-supplied DuitNow QR photo into public/images/payment-qr.png.
const sharp = require('sharp');
const src = 'C:/Users/user/.ilmucode/cli/image-cache/sess_3491f8ce-2158-4b7a-b019-443ecf727d42/image-095fa187f7e049f98900b2163bb7947d.jpg';
(async () => {
  await sharp(src)
    .resize({ width: 600, withoutEnlargement: true })
    .png({ compressionLevel: 9 })
    .toFile('public/images/payment-qr.png');
  const fs = require('fs');
  console.log('payment-qr.png', Math.round(fs.statSync('public/images/payment-qr.png').size / 1024) + ' KB');
})().catch((e) => { console.error(e); process.exit(1); });
