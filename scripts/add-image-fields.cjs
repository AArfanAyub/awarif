// One-off: add image fields to each catalogue entry in src/lib/config.ts.
const fs = require('fs');
const path = 'src/lib/config.ts';
let s = fs.readFileSync(path, 'utf8');
const slugs = [
  'aura-kasturi-raudah',
  'aura-kasturi-gaharu',
  'aura-kasturi-putih',
  'aura-kasturi-hitam',
  'aura-kasturi-kijang-asli',
  'aromaterapi-bidara-fresh',
  'aromastick-bidara-fresh'
];
for (const slug of slugs) {
  if (s.includes("image: 'images/products/" + slug)) continue;
  const anchor = "slug: '" + slug + "',";
  if (!s.includes(anchor)) throw new Error('anchor not found: ' + slug);
  const alt = slug === 'aromastick-bidara-fresh'
    ? 'Photograph of three Aromastick Bidara Fresh inhaler sticks with keychains'
    : 'Photograph of three ' + slug.replace(/-/g, ' ') + ' bottles';
  s = s.replace(
    anchor,
    anchor + "\n    image: 'images/products/" + slug + ".webp',\n    imageAlt: '" + alt + "',"
  );
}
fs.writeFileSync(path, s);
console.log('image fields now:', (s.match(/image: '/g) || []).length);
