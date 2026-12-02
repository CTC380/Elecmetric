/* Tests for the Mode 02 helpers in tools/amort_engine.js (searchRows, monthDetail, toCsv) and for the built page calculators/monthly-amortization-schedule/index.html.
   Totals and balances are compared with tests/amort_vectors.json (independent: gen_amort_vectors.py, Python Decimal). Run: node tests/amort_monthly_test.js */
const fs = require('fs'), path = require('path'), A = require('../tools/amort_engine.js'), V = require('./amort_vectors.json');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + a + ', expected ' + b); };
const call = (v) => A.solve({ amount: v.amount, rate: v.rate, years: v.years, months: v.months, start: v.start, monthlyExtra: v.mx, yearlyExtra: v.yx, yearlyMonth: v.ym, lumps: v.lumps.map((l) => ({ n: l[0], amount: l[1] })), balanceAt: '1' });
const cents = (s) => BigInt(s.replace('.', ''));
for (const v of V.solve) {
  const tag = '[' + [v.amount, v.rate + '%', v.years + 'y' + v.months + 'm', v.start, v.mx, v.yx, JSON.stringify(v.lumps)].join(' ') + ']', r = call(v); if (!r.ok) { bad(tag + ' rejected'); continue; }
  const rows = r.rows, lines = A.toCsv(rows, true).split('\r\n'), body = lines.slice(1, -2).map((l) => l.split(',')), tot = lines[lines.length - 2].split(',');
  eq(lines.length, rows.length + 3, 'csv line count (header, rows, totals, final newline) ' + tag); eq(lines[lines.length - 1], '', 'csv ends with a newline ' + tag);
  eq(body.every((c) => c.length === 10), true, 'ten columns on every row ' + tag);
  let sInt = 0n, sReg = 0n, sEx = 0n, sPri = 0n; body.forEach((c) => { sReg += cents(c[3]); sEx += cents(c[4]); sInt += cents(c[5]); sPri += cents(c[6]); });
  eq(sInt, cents(v.res.interest), 'csv interest column equals the independent total interest ' + tag); eq(sEx, BigInt(Math.round(Number(v.res.extra) * 100)), 'csv extra column equals the independent extra ' + tag);
  eq(sPri + sEx, cents(v.amount.replace(/,/g, '').includes('.') ? v.amount.replace(/,/g, '') : v.amount.replace(/,/g, '') + '.00'), 'csv principal + extra equals the loan ' + tag);
  eq(cents(tot[3]) + cents(tot[4]), sReg + sEx, 'csv totals line ' + tag); eq(cents(tot[5]), sInt, 'csv totals interest ' + tag);
  for (const k of Object.keys(v.bal)) eq(body[+k - 1][7], v.bal[k], 'csv closing balance after payment ' + k + ' ' + tag);
  eq(body[body.length - 1][7], '0.00', 'csv ends at zero ' + tag); eq(body[0][1], rows[0].iso, 'csv first date ' + tag);
  // search
  const k = 1 + (rows.length >> 1), s1 = A.searchRows(rows, String(k)); eq(s1.ok && s1.rows.length === 1 && s1.rows[0].n === k, true, 'search payment number ' + tag);
  const s2 = A.searchRows(rows, '1-' + rows.length); eq(s2.rows.length, rows.length, 'search full range ' + tag); eq(A.searchRows(rows, rows.length + ' to 1').rows.length, rows.length, 'reversed range ' + tag);
  eq(A.searchRows(rows, '').rows.length, rows.length, 'blank search shows everything ' + tag);
  const yrs = {}; rows.forEach((x) => { yrs[x.y] = (yrs[x.y] || 0) + 1; }); Object.keys(yrs).forEach((y) => eq(A.searchRows(rows, y).rows.length, yrs[y], 'search calendar year ' + y + ' ' + tag));
  const mid = rows[k - 1], ym = A.searchRows(rows, mid.iso.slice(0, 7)); eq(ym.rows.length, 1, 'search yyyy-mm ' + tag); eq(A.searchRows(rows, mid.iso).rows[0].n, k, 'search full ISO date ' + tag);
  eq(A.searchRows(rows, 'extra').rows.length, rows.filter((x) => x.extra > 0).length, 'search extra ' + tag);
  const ly = A.searchRows(rows, 'year 1').rows; eq(ly.length, Math.min(12, rows.length), 'search loan year 1 ' + tag);
  eq(A.searchRows(rows, 'qqq').ok, false, 'unmatched text is refused ' + tag);
  // detail
  const d = A.monthDetail(r, k); eq(d.row.n, k, 'detail row ' + tag); eq(Math.abs(d.interestPct + d.principalPct + d.extraPct - 100) <= 0.2, true, 'shares add to 100 ' + tag); eq(d.principalAll, d.row.principal + d.row.extra, 'principal incl. extra ' + tag);
  eq(A.monthDetail(r, 0), null, 'no payment 0 ' + tag); eq(A.monthDetail(r, rows.length + 1), null, 'no payment after the last ' + tag);
}
// month names and day-of-month, on a mid-month start
{ const r = A.solve({ amount: '100000', rate: '7', years: '3', months: '0', start: '2027-01-31' }), rows = r.rows;
  eq(A.searchRows(rows, 'feb 2027').rows[0].date, '28 Feb 2027', 'month-end clipped date found by month'); eq(A.searchRows(rows, 'march').rows.length, 3, 'every March over three years'); eq(A.searchRows(rows, '28 feb').rows.length >= 1, true, 'day and month');
  eq(A.searchRows(rows, 'jan 2030').ok, true, 'a month with no payment is not an error'); eq(A.searchRows(rows, 'nov 2040').rows.length, 0, 'a date outside the loan matches nothing');
  eq(A.searchRows(rows, '2028-2029').rows.length, rows.filter((x) => x.y === 2028 || x.y === 2029).length, 'calendar-year range'); eq(A.searchRows(rows, '  MAR   2028 ').rows.length, 1, 'case and spacing ignored');
  const c = A.toCsv([], true).split('\r\n'); eq(c.length, 3, 'csv of no rows is a header and a totals line'); }
// built page
const html = fs.readFileSync(path.join(__dirname, '../calculators/monthly-amortization-schedule/index.html'), 'utf8'), text = html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '');
eq(/<title>[^<]{20,80}<\/title>/.test(html), true, 'title'); eq((html.match(/<h1[ >]/g) || []).length, 1, 'one h1'); eq(/undefined|NaN|\[object/.test(text), false, 'no undefined or NaN text on the page');
eq(/href="\.\.\/amortization-calculator\/"/.test(html), true, 'link to Mode 01'); eq(/aria-current="page"[^>]*>Mode 02/.test(html), true, 'Mode 02 marked current'); eq(/class="chip soon"/.test(html), false, 'later modes (06) are plain text, not links');
eq((html.match(/id="ns-find"/g) || []).length, 1, 'one search box'); eq(/\$1,687\.71/.test(text) && /\$1,000\.00/.test(text) && /\$199,312\.29/.test(text), true, 'benchmark first payment on the page');
const ids = html.match(/ id="[^"]+"/g) || []; eq(ids.length, new Set(ids).size, 'ids are unique');
console.log(fail ? fail + ' FAILED of ' + n : 'amort_monthly_test: all ' + n + ' checks passed'); process.exit(fail ? 1 : 0);
