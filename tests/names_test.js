/* Weekday names: every language has 7 full + 7 short names, all distinct and non-empty; compared with the runtime's own locale data where available. */
const N = require('../tools/names_core.js');
let n = 0, bad = 0, skipped = [];
function chk(c, msg) { n++; if (!c) { bad++; console.log('FAIL', msg); } }
chk(N.codes.length === 11, '11 languages');
N.codes.forEach(function (c) {
  const l = N.lang(c);
  chk(l.full.length === 7 && l.short.length === 7, c + ' lengths');
  chk(new Set(l.full).size === 7 && l.full.every(Boolean), c + ' full distinct');
  chk(new Set(l.short).size === 7 && l.short.every(Boolean), c + ' short distinct');
  for (let i = 0; i < 7; i++) chk(N.get(c, i) === l.full[i] && N.get(c, i + 7) === l.full[i] && N.get(c, i - 7) === l.full[i], c + ' get ' + i);
  try {
    const f = new Intl.DateTimeFormat(c, { weekday: 'long', timeZone: 'UTC' });
    if (f.resolvedOptions().locale.slice(0, 2) !== c) { skipped.push(c); return; }
    for (let i = 0; i < 7; i++) {            /* 4 Jan 1970 was a Sunday */
      const got = f.format(new Date(Date.UTC(1970, 0, 4 + i))), want = l.full[i];
      chk(got.toLowerCase() === want.toLowerCase(), c + ' weekday ' + i + ' runtime "' + got + '" vs "' + want + '"');
    }
  } catch (e) { skipped.push(c); }
});
chk(N.get('xx', 1) === 'Monday', 'unknown language falls back to English');
console.log(n + ' checks' + (skipped.length ? '; runtime locale data unavailable for: ' + skipped.join(',') : '') + '; ' + (bad ? bad + ' FAILED' : 'ALL PASS'));
process.exit(bad ? 1 : 0);
