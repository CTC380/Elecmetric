#!/usr/bin/env node
/* Heading structure (H1/H2/H3 SEO audit, v1.99.152): no blank headings, no H3 straight after the H1, no duplicated "Related Calculators and Tools" H2
   in any indexable page. Retired pages (noindex stubs with a refresh) have no headings by design and are skipped.
   Run: node tests/heading_hygiene_test.js */
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const H = require('../tools/heading_hygiene.js');
let total = 0, fails = 0;
const ok = (c, m) => { total++; if (!c) { fails++; console.log('  FAIL', m); } };
/* Unit cases */
const page = (body) => '<html><head></head><body><h1>Tool</h1>' + body + '</body></html>';
let o = H.fix('x', page('<h3 class="rh">Income</h3><div></div><h2>Working</h2>'));
ok(/<p class="rh hx">Income<\/p>/.test(o) && !/<h3/.test(o) && /id="hx-css"/.test(o), 'form-group H3 before the first H2 becomes a paragraph with the same class');
o = H.fix('x', page('<h3>Limits of this calculator</h3><h2>Working</h2>'));
ok(/<h2 class="hx2">Limits of this calculator<\/h2>/.test(o), 'a real section is promoted to H2');
o = H.fix('x', page('<h2>Working</h2><h3>Why</h3>'));
ok(/<h3>Why<\/h3>/.test(o) && o.indexOf('hx-css') < 0, 'an H3 under an H2 is left alone');
o = H.fix('x', page('<h2 id="ttitle"></h2><h2>Other</h2>'));
ok(/<h2 id="ttitle">Mean-to-z/.test(o), 'a blank heading that script fills gets its default text');
o = H.fix('x', page('<h2>Related Calculators and Tools</h2> <p>A</p> <section id="related"><h2>Related Calculators and Tools</h2><p>B</p></section>'));
ok((o.match(/Related Calculators and Tools/g) || []).length === 1 && /<h2>Quick Links to Related Calculators<\/h2> <p>A<\/p> <section id="related"><h2>Related Calculators and Tools<\/h2><p>B<\/p>/.test(o), 'the loose duplicate Related H2 is renamed; the related section keeps the standard one');
ok(H.fix('x', o) === o, 'idempotent');
/* Site scan */
const walk = (d, out) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) { if (!/^(node_modules|tools|tests|docs|\.git)$/.test(f.name)) walk(p, out); } else if (f.name.endsWith('.html')) out.push(p); } return out; };
let scanned = 0;
walk(root, []).forEach((p) => {
  const s = fs.readFileSync(p, 'utf8').replace(/<script[\s\S]*?<\/script>/g, '');
  if (/http-equiv="refresh"/i.test(s) || !/<h1[\s>]/.test(s)) return;
  scanned++;
  const rel = path.relative(root, p);
  const hs = [...s.matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/g)].map((m) => [+m[1], m[2].replace(/<[^>]*>/g, '').trim()]);
  ok(hs.every((h) => h[1]), rel + ': blank heading');
  const i1 = hs.findIndex((h) => h[0] === 1);
  ok(!(hs[i1 + 1] && hs[i1 + 1][0] === 3), rel + ': H3 directly after the H1');
  ok(hs.filter((h) => h[1] === 'Related Calculators and Tools').length < 2, rel + ': two Related Calculators and Tools headings');
});
ok(scanned > 900, 'scanned ' + scanned + ' pages');
console.log('heading hygiene: ' + (total - fails) + ' of ' + total + ' checks passed');
process.exit(fails ? 1 : 0);
