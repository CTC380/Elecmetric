// Runs every mode's engine tests against the extracted engines: node tests/run-all.js
const { spawnSync } = require('child_process'), fs = require('fs'), path = require('path');
const files = fs.readdirSync(__dirname).filter(f => /^prob_mode_0\d_test\.js$/.test(f)).sort();
let failed = 0, total = 0;
for (const f of files) {
  const r = spawnSync(process.execPath, [path.join(__dirname, f)], { encoding: 'utf8' });
  const last = (r.stdout || '').trim().split('\n').pop();
  const m = /(\d+) checks, (\d+) failed/.exec(last);
  if (m) total += Number(m[1]);
  const ok = r.status === 0 && m && m[2] === '0';
  if (!ok) { failed++; console.log((r.stdout || '') + (r.stderr || '')); }
  console.log((ok ? 'PASS ' : 'FAIL ') + f.replace('_test.js', '').padEnd(46) + (m ? m[1] + ' checks' : 'no result'));
}
console.log('\n' + (failed ? failed + ' mode(s) failed' : 'All ' + files.length + ' modes passed (' + total + ' checks)'));
process.exit(failed ? 1 : 0);
