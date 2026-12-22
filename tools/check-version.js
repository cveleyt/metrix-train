// Release version check: VERSION in js-core.js must match every ?v= in index.html,
// and every local script must carry a ?v=. Run: node tools/check-version.js
const fs = require('fs'), path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const m = read('js-core.js').match(/VERSION = '([^']+)'/);
if (!m) { console.log('No VERSION found in js-core.js'); process.exit(1); }
const V = m[1];
let tags = 0, bad = 0;
read('index.html').split('\n').forEach((line, i) => {
  const vs = [...line.matchAll(/\?v=([^"'&\s>]*)/g)].map(x => x[1]);
  tags += vs.length;
  vs.filter(v => v !== V).forEach(v => { bad++; console.log(`index.html:${i + 1} has ?v=${v}, expected ${V}`); });
  for (const [, src] of line.matchAll(/<script[^>]*\ssrc="([^"]+)"/g)) {
    if (!/^(https?:)?\/\//.test(src) && !src.includes('?v=')) { bad++; console.log(`index.html:${i + 1} loads ${src} without ?v=`); }
  }
});
if (!tags) { bad++; console.log('No ?v= found in index.html'); }
console.log(bad ? `${bad} version problem(s)` : `OK: ${tags} ?v= tags match VERSION ${V}`);
process.exit(bad ? 1 : 0);
