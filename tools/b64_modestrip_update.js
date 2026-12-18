/* Refreshes the shared mode strip (all nine modes) in every built Base64 page, without needing the original shell. Run: node tools/b64_modestrip_update.js
   Landing pages (base64-encoder, base64-decoder, base64-to-image) keep their parent mode highlighted but are not marked as the current page. */
const fs = require('fs'), path = require('path'), bm = require('./b64_modes.js'), root = path.join(__dirname, '..', 'calculators');
const byDir = {}; bm.LIST.forEach((m) => { byDir[m[1]] = m[0]; });
const landing = { 'base64-encoder': 'base64-encode-decode', 'base64-decoder': 'base64-encode-decode', 'base64-to-image': 'image-to-base64' };
let n = 0;
fs.readdirSync(root).forEach((d) => {
  const f = path.join(root, d, 'index.html'), parent = landing[d] || d, cur = byDir[parent]; if (!cur || !fs.existsSync(f)) return;
  let h = fs.readFileSync(f, 'utf8'), s = bm(cur); if (landing[d]) s = s.replace(' aria-current="page"', '');
  const re = /<nav class="fmodes" aria-label="Base64 toolkit modes">[\s\S]*?<\/nav>/; if (!re.test(h)) throw new Error(d + ': no mode strip'); const o = h; h = h.replace(re, () => s);
  if (h !== o) { fs.writeFileSync(f, h); n++; } 
});
console.log('mode strip refreshed in ' + n + ' pages');
