/* Log Calculator, Mode 05 entry pages (tools/db_pages.js): dBm, dBW, power gain, voltage gain and signal attenuation.
   Checks that each page exists, opens on the intended tab with a preset the engine accepts, and keeps its title and description within the site limits. */
const fs = require('fs'), path = require('path'), En = require('../tools/eng_log_engine.js');
const root = path.join(__dirname, '..');
const PAGES = { 'dbm-calculator': ['level', 'dBm'], 'dbw-calculator': ['level', 'dBW'], 'power-gain-db': ['db', 'power'], 'voltage-gain-db': ['db', 'voltage'], 'signal-attenuation-calculator': ['db', 'power'] };
let n = 0, bad = 0;
const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL ' + m); } };
Object.keys(PAGES).forEach((s) => {
  const f = path.join(root, 'calculators', s, 'index.html'); ok(fs.existsSync(f), s + ' exists'); if (!fs.existsSync(f)) return;
  const h = fs.readFileSync(f, 'utf8'), m = h.match(/window\.NU_PRESET=(\{.*?\});/); ok(!!m, s + ' has a preset'); if (!m) return;
  const P = JSON.parse(m[1]); ok(P.m === PAGES[s][0], s + ' opens on tab ' + PAGES[s][0]);
  ok(P.f.unit === PAGES[s][1] || P.f.kind === PAGES[s][1], s + ' preset is ' + PAGES[s][1]);
  const r = En.run(Object.assign({ mode: P.m }, P.f)); ok(r.ok && r.verifyOk, s + ' preset calculates and verifies');
  const t = (h.match(/<title>(.*?)<\/title>/) || [])[1] || '', d = (h.match(/name="description" content="([^"]*)/) || [])[1] || '';
  ok(t.length > 0 && t.length <= 70, s + ' title length ' + t.length); ok(d.length > 0 && d.length <= 170, s + ' description length ' + d.length);
  ok(/<h1>[^<]+<\/h1>/.test(h), s + ' has one h1'); ok((h.match(/<h1>/g) || []).length === 1, s + ' h1 count');
  ok(/href="\.\.\/engineering-logarithm\/"/.test(h), s + ' links to Mode 05');
});
console.log((bad ? 'FAIL ' : 'PASS ') + (n - bad) + '/' + n + ' checks'); process.exit(bad ? 1 : 0);
