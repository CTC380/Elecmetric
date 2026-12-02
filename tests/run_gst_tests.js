/* Runs every GST Calculator test in order and prints one summary line each. Exit code 1 if any fail.
   The page and report behaviour checks need jsdom (npm install jsdom); without it they report "skipped" and the engine checks still run.
   Run from the project root: node tests/run_gst_tests.js */
const { spawnSync } = require('child_process'), path = require('path');
const T = [['Mode 01 engine', 'gst_test.js'], ['Mode 02 engine', 'gst_incl_test.js'], ['Mode 03 engine', 'gst_split_test.js'], ['Mode 04 engine', 'gst_reverse_test.js'], ['Mode 05 engine', 'gst_invoice_test.js'], ['Mode 06 engine', 'gst_charges_test.js'], ['Mode 07 finder', 'gst_hsn_test.js'], ['Mode 08 report', 'gst_report_test.js'], ['Pages (Modes 01 to 07)', 'gst_pages_test.js']];
let bad = 0;
for (const [name, f] of T) { const r = spawnSync(process.execPath, [path.join(__dirname, f)], { encoding: 'utf8' }), out = (r.stdout + r.stderr).split('\n').filter((l) => l && !/^report installed/.test(l)).slice(-1)[0] || '(no output)'; if (r.status !== 0) bad++; console.log((r.status === 0 ? 'PASS ' : 'FAIL ') + name.padEnd(24) + out); if (r.status !== 0) console.log((r.stdout + r.stderr).split('\n').slice(0, 20).join('\n')); }
console.log(bad ? bad + ' of ' + T.length + ' test files failed' : 'All ' + T.length + ' GST test files passed'); process.exit(bad ? 1 : 0);
