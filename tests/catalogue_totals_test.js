#!/usr/bin/env node
/* One catalogue total everywhere. The All Tools page is generated from the register, so its total is the reference; every other public page
   that states "N calculators" as a catalogue total must agree with it, and totals that were once published and later replaced must not return.
   Run: node tests/catalogue_totals_test.js */
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const text = (f) => fs.readFileSync(f, 'utf8').replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
let total = 0, fails = 0;
const ok = (c, m) => { total++; if (!c) { fails++; console.log('  FAIL', m); } };
const allTools = text(path.join(root, 'calculators', 'all-tools', 'index.html'));
const m = allTools.match(/\b(\d{3,4}) calculators and (\d{3,4}) converter, formula and reference pages/);
ok(!!m, 'All Tools states the catalogue total and the converter/reference page count');
const T = m ? m[1] : null;
const parts = allTools.match(/The (\d{3,4}) calculators are the (\d{3,4}) engine calculators \((\d{3,4}) with their own[^,)]*, (\d{1,4}) reached through conversion pages\) plus (\d{3,4}) standalone tools/);
ok(!!parts, 'All Tools breaks the total into engine calculators and standalone tools');
if (parts) ok(+parts[2] + +parts[5] === +parts[1], 'engine calculators + standalone tools equal the catalogue total (' + parts[2] + ' + ' + parts[5] + ' vs ' + parts[1] + ')');
/* totals that were published earlier and replaced */
const STALE = ['331 calculators', '246 calculators', '238 calculators', '248 calculators', '85 standalone tools', '219 calculator pages'];
const skip = new Set(['docs', 'tests', 'tools', 'node_modules', '_site', '.git', '.github', 'data', 'data-templates']);
const files = [];
(function walk(d) { fs.readdirSync(d, { withFileTypes: true }).forEach((e) => { if (skip.has(e.name)) return; const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (e.name.endsWith('.html')) files.push(p); }); })(root);
let scanned = 0;
files.forEach((f) => {
  const t = text(f), rel = path.relative(root, f);
  scanned++;
  STALE.forEach((s) => ok(!t.includes(s), rel + ' still states a replaced total: "' + s + '"'));
  if (T) for (const x of t.matchAll(/\b(\d{3,4}) calculators (?:and \d{3,4} converter|in All Tools)/g)) ok(x[1] === T, rel + ' states ' + x[1] + ' calculators but All Tools says ' + T);
});
console.log('catalogue totals: ' + (total - fails) + '/' + total + ' checked across ' + scanned + ' pages' + (T ? ' (total ' + T + ')' : ''));
process.exit(fails ? 1 : 0);
