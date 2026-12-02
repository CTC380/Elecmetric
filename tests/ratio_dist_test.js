/* Tests for tools/ratio_dist_engine.js (Ratio Calculator, Mode 04, Ratio Distribution). Independent route: whole-number arithmetic with BigInt (shares in hundredths or whole units)
   checked against the engine for 3,000 seeded random cases, plus the fixed cases of the Ratio Calculator CEO decision note, the reverse mode, bad input and the built page. */
const D = require('../tools/ratio_dist_engine.js'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + a + ', expected ' + b); };
const plain = (t) => String(t).replace(/[^0-9.]/g, '');
const fin = (o) => D.distribute(o).shares.map((s) => s.final);
// the CEO note: 90,000 in 3:2:1
const w = D.distribute({ ratio: '3:2:1', total: '90000', unit: '₹' });
eq(w.shares.map((s) => plain(s.final)).join(' '), '45000.00 30000.00 15000.00', '90,000 in 3:2:1'); eq(w.partsTotal, '6', 'parts'); eq(w.sumsToTotal, true, 'adds to the total'); eq(w.verifyOk, true, 'checks');
eq(fin({ ratio: '3:2', total: '100', places: '0' }).join(' '), '60 40', '100 in 3:2'); eq(fin({ ratio: '1:1:1', total: '100' }).join(' '), '33.34 33.33 33.33', '100 in 1:1:1, largest remainder');
eq(fin({ ratio: '1:1:1', total: '10', places: '0' }).join(' '), '4 3 3', '10 people in 1:1:1'); eq(fin({ ratio: '5:3:2', total: '48', places: '0' }).join(' '), '24 14 10', '48 people in 5:3:2');
eq(fin({ ratio: '0:5', total: '20', places: '0' }).join(' '), '0 20', 'a zero term gets zero');
const k = D.distribute({ mode: 'known', ratio: '3:2:1', known: '45000', which: '1' }); eq(k.shares.map((s) => plain(s.final)).join(' '), '45000.00 30000.00 15000.00', 'working back from one share'); eq(plain(k.totalText), '90000', 'reverse total');
eq(D.distribute({ mode: 'known', ratio: '3:2:1', known: '30000', which: '2' }).shares.map((s) => plain(s.final)).join(' '), '45000.00 30000.00 15000.00', 'known share is term 2');
eq(fin({ ratio: '1/2:1/3:1/6', total: '1000', places: '0' }).join(' '), '500 333 167', 'fractions 1/2:1/3:1/6');
// random cases against BigInt arithmetic: largest remainder, ties to the earlier term
let seed = 20261128; const rnd = (m) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed % m; };
for (let c = 0; c < 3000; c++) {
  const nt = 2 + rnd(6), terms = Array.from({ length: nt }, () => rnd(40)); if (terms.every((x) => x === 0)) terms[0] = 1;
  const places = rnd(4), S = 10n ** BigInt(places), totalUnits = BigInt(1 + rnd(2000000)); /* total in units of 10^-places */
  const total = (Number(totalUnits) / Number(S)).toFixed(places), sum = BigInt(terms.reduce((a, b) => a + b, 0));
  const floor = terms.map((t) => (totalUnits * BigInt(t)) / sum), rem = terms.map((t, i) => (totalUnits * BigInt(t)) % sum);
  let left = totalUnits - floor.reduce((a, b) => a + b, 0n); const order = terms.map((_, i) => i).sort((a, b) => (rem[a] === rem[b] ? a - b : rem[a] > rem[b] ? -1 : 1));
  const units = floor.slice(); for (let j = 0; left > 0n; j++, left--) units[order[j]] += 1n;
  const txt = (u) => { const s = String(u).padStart(places + 1, '0'); return places ? s.slice(0, -places) + '.' + s.slice(-places) : s; };
  const r = D.distribute({ ratio: terms.join(':'), total, places: String(places), policy: 'largest' }); const tag = '[' + terms.join(':') + ' of ' + total + ' at ' + places + ']';
  if (!r.ok) { bad(tag + ' rejected: ' + r.error); continue; }
  eq(r.shares.map((s) => plain(s.final)).join(' '), units.map(txt).join(' '), 'shares ' + tag); eq(r.sumsToTotal, true, 'adds back ' + tag); eq(r.verifyOk, true, 'checks ' + tag);
}
// bad input
for (const o of [{ ratio: '0:0', total: '5' }, { ratio: '3:2', total: '-5' }, { ratio: '3:2', total: 'abc' }, { ratio: '3', total: '5' }, { ratio: '3:-2', total: '5' }, { ratio: '3:2', total: '5', places: '9' }, { mode: 'known', ratio: '3:2', known: '5', which: '3' }, { mode: 'known', ratio: '0:2', known: '5', which: '1' }, { ratio: '1:2:3:4:5:6:7:8:9:10:11:12:13', total: '5' }]) { const r = D.distribute(o); eq(r.ok, false, 'must refuse ' + JSON.stringify(o)); eq(typeof r.error === 'string' && r.error.length > 5, true, 'message ' + JSON.stringify(o)); }
for (const o of [{ ratio: '', total: '5' }, { ratio: '3:2', total: '' }]) { const r = D.distribute(o); eq(r.ok === false && r.empty === true, true, 'empty input flagged ' + JSON.stringify(o)); }
// the built page
const html = fs.readFileSync(path.join(__dirname, '..', 'calculators', 'ratio-distribution-calculator', 'index.html'), 'utf8');
['<h1>Ratio Distribution Calculator</h1>', 'id="ns-r"', 'id="ns-total"', 'Mode 04', 'href="../engineering-ratio-analysis/"', 'href="../ratio-calculator/"', 'id="rounding"', 'id="related"'].forEach((s) => eq(html.indexOf(s) >= 0, true, 'page has ' + s));
eq(html.indexOf('(coming)'), -1, 'no coming-soon chips on Mode 04');
console.log('ratio_dist_test: ' + n + ' checks, ' + fail + ' failures'); process.exit(fail ? 1 : 0);
