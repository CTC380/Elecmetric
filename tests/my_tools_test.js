/* My Tools (pin favourites): static checks. Behaviour was exercised in a DOM run (pin, unpin, limit, cross-tab, legacy import); here we keep the build side honest:
   every catalogued tool page carries data-pin-u / data-pin-n, hubs and info pages do not, every All Tools card has a pin button, nav.js and the privacy notice mention it. */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..');
let fail = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fail++; console.log('FAIL: ' + m); } };
const w = {}; new Function('window', fs.readFileSync(path.join(ROOT, 'search-index.js'), 'utf8'))(w);
const rows = w.LL_SEARCH; ok(rows.length > 100, 'catalogue loaded (' + rows.length + ')');
const fileOf = (u) => u.replace(/^\//, '').replace(/\/$/, '/index.html');
let missing = 0, wrong = 0, checked = 0;
rows.forEach((r) => { const f = path.join(ROOT, fileOf(r[1])); if (!fs.existsSync(f)) return; checked++; const h = fs.readFileSync(f, 'utf8'); const m = /<div class="em-hd"[^>]*? data-pin-u="([^"]*)" data-pin-n="([^"]*)"/.exec(h); if (!m) missing++; else if ('/' + m[1] !== r[1]) wrong++; });
ok(checked > 100 && missing === 0 && wrong === 0, checked + ' catalogued pages checked, ' + missing + ' without a pin address, ' + wrong + ' with the wrong one');
['index.html', 'about/index.html', 'privacy.html', 'calculators/index.html', 'categories/index.html', 'calculators/all-tools/index.html'].forEach((f) => ok(!/data-pin-u=/.test(fs.readFileSync(path.join(ROOT, f), 'utf8')), f + ' is not pinnable'));
const at = fs.readFileSync(path.join(ROOT, 'calculators/all-tools/index.html'), 'utf8');
ok((at.match(/class="em-pin em-pin-sm"/g) || []).length === (at.match(/class="tcard"/g) || []).length, 'every All Tools card has a pin button');
const js = fs.readFileSync(path.join(ROOT, 'nav.js'), 'utf8');
ok(/elecmetric-mytools/.test(js) && /MAX = 12/.test(js), 'nav.js stores My Tools, limit 12');
ok(/pin to My Tools|My Tools/.test(fs.readFileSync(path.join(ROOT, 'privacy.html'), 'utf8')), 'privacy notice mentions My Tools');
console.log('my_tools: ' + (n - fail) + '/' + n + ' checks pass'); process.exit(fail ? 1 : 0);
