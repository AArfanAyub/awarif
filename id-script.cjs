const sharp = require('sharp'
const fs = require('fs'); 
const dir = 'C:/Users/user/.ilmucode/cli/image-cache/sess_3491f8ce-2158-4b7a-b019-443ecf727d42/'; 
const files = ['image-c1766844fd42816a39aa8e969b5929f4.webp','image-298d93e3ece876ec8f8a36b0025d5d33.webp','image-75daef459f96383aa96ebe75a6f144be.webp','image-ec638f1f6700a994c71a2ad1678e0751.webp','image-da1f3fbbf86a78f55faf84508fa25047.webp','image-55ee5ecc10e8feb003b1e6628720b4c2.webp','image-2a87db1dc29d1319c8b9b3b281e6e011.webp']; 
console.log('start'); 
(async (^) => { 
for (let i = 0; i < files.length; i++) { 
const meta = await sharp(dir + files[i]).metadata(); 
const buf = await sharp(dir + files[i]).resize(280).jpeg({quality:60}).toBuffer(); 
fs.writeFileSync('id_' + i + '.jpg', buf); 
console.log(i, files[i].slice(6,14), meta.width + 'x' + meta.height); 
} 
})().catch(e => console.error(e)); 
