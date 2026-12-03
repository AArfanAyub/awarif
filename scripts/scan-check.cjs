const fs = require('fs');
const path = require('path');
const bad = ['1rCtfZ1mn_', 'v8qAblcQol4EQiCdnYiKpoyxDEytAnfN30'].join('');
let hits = [];
function walk(d) {
  for (const f of fs.readdirSync(d, { withFileTypes: true })) {
    if (['node_modules', 'dist', '.git'].includes(f.name)) continue;
    const p = path.join(d, f.name);
    if (f.isDirectory()) walk(p);
    else {
      const t = fs.readFileSync(p, 'utf8');
      if (t.includes(bad)) hits.push(p);
      if (/docs\.google\.com\/spreadsheets|sheets\.google\./.test(t)) hits.push(p + ' (sheets url)');
    }
  }
}
walk('.');
console.log('forbidden hits:', hits.length ? JSON.stringify(hits) : 'none');
