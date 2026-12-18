/* Runs every Age Calculator test file. Usage: node tests/run_age_tests.js */
const { spawnSync } = require('child_process'); const path = require('path');
const files = ['age_test', 'age_date_test', 'next_birthday_test', 'age_difference_test', 'age_eligibility_test', 'age_bulk_test', 'age_xlsx_test', 'age_days_test'];
let bad = 0;
files.forEach((f) => { const r = spawnSync(process.execPath, [path.join(__dirname, f + '.js')], { encoding: 'utf8' }); process.stdout.write(r.stdout); if (r.status !== 0) { bad++; process.stdout.write(r.stderr || ''); } });
console.log(bad ? bad + ' test file(s) FAILED' : 'all ' + files.length + ' Age Calculator test files passed'); process.exit(bad ? 1 : 0);
