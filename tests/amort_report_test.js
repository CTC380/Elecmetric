/* Tests for tools/amort_report.js (Loan Amortization Calculator, Mode 06: reports and export): the report model against LoanAmort.solve, the PDF and Excel structure, and the built page.
   The written PDF and .xlsx files are re-read and compared by tests/verify_amort_report.py, which recomputes the schedules itself (Python Decimal, openpyxl, pdftotext). Run: node tests/amort_report_test.js */
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process'), A = require('../tools/amort_engine.js'), R = require('../tools/amort_report.js');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + a + ', expected ' + b); };
const CASES = [
  { amount: '5000000', rate: '8.5', years: '20', months: '0', start: '2027-01-01', mx: '5000', yx: '', ym: '1', lumps: [], cur: 'INR', cmp: { rate: '8', years: '15', months: '' } },
  { amount: '5000000', rate: '8.5', years: '20', months: '0', start: '2027-01-15', mx: '', yx: '100000', ym: '6', lumps: [{ n: '25', amount: '200000' }], cur: 'INR' },
  { amount: '300000', rate: '6.5', years: '30', months: '0', start: '2028-02-29', mx: '', yx: '', ym: '1', lumps: [], cur: 'USD' },
  { amount: '12345.67', rate: '0', years: '1', months: '5', start: '2027-03-31', mx: '', yx: '', ym: '1', lumps: [], cur: 'EUR' },
  { amount: '99999999.99', rate: '17.25', years: '3', months: '7', start: '2030-12-31', mx: '1000.5', yx: '', ym: '1', lumps: [{ n: '1', amount: '50000' }], cur: 'GBP', cmp: { rate: '', years: '', months: '' } },
  { amount: '750000', rate: '9.9', years: '0', months: '18', start: '2027-07-01', mx: '', yx: '', ym: '1', lumps: [], cur: 'AED' }
];
const mk = (c, extra) => Object.assign({ amount: c.amount, rate: c.rate, years: c.years, months: c.months, start: c.start, monthlyExtra: c.mx, yearlyExtra: c.yx, yearlyMonth: c.ym, lumps: c.lumps, cur: c.cur, cmp: c.cmp, date: '28 Nov 2026' }, extra || {});
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'amrep-'));
CASES.forEach((c, i) => {
  const t = '[case ' + i + ']', m = R.build(mk(c)), s = A.solve({ amount: c.amount, rate: c.rate, years: c.years, months: c.months, start: c.start, monthlyExtra: c.mx, yearlyExtra: c.yx, yearlyMonth: c.ym, lumps: c.lumps, balanceAt: '1' });
  if (!m.ok) { bad(t + ' build failed ' + m.error); return; }
  eq(m.verifyOk, true, 'checks agree ' + t); const sec = (id) => m.sections.find((x) => x.id === id), kv = (k) => sec('summary').kv.find((x) => x[0] === k);
  eq(kv('Total interest')[1].m, s.totalInterest, 'summary interest ' + t); eq(kv('Payments made')[1].i, s.actual, 'summary payments ' + t); eq(kv('Final outstanding balance')[1].m, 0, 'final balance zero ' + t);
  eq(sec('monthly').rows.length, s.actual, 'monthly rows ' + t); eq(sec('annual').rows.length, Math.ceil(s.actual / 12), 'annual rows ' + t); eq(sec('annual').rows.reduce((a, r) => a + r[5].m, 0), s.totalInterest, 'annual interest adds up ' + t);
  eq(sec('monthly').total[5].m, s.totalInterest, 'monthly total interest ' + t); eq(sec('annual').rows.reduce((a, r) => a + r[4].m, 0), s.extraTotal, 'annual extra adds up ' + t);
  eq(!!sec('extra'), s.hasExtras, 'extra report only with extras ' + t); eq(!!sec('cmp'), !!(c.cmp && (c.cmp.rate || c.cmp.years || c.cmp.months)), 'comparison only when asked ' + t);
  if (s.hasExtras) { const b = A.solve({ amount: c.amount, rate: c.rate, years: c.years, months: c.months, start: c.start, balanceAt: '1' }); eq(kv('Interest savings')[1].m, b.totalInterest - s.totalInterest, 'interest savings ' + t); eq(sec('extra').rows[3][1].m, b.totalInterest, 'original interest in extra report ' + t); }
  const m2 = R.build(mk(c, { include: { monthly: false, annual: false, chart: false, extra: false, cmp: false } })); eq(m2.sections.map((x) => x.id).join(), 'info,summary,notes', 'unchecked sections are left out ' + t);
  eq(m.sections[m.sections.length - 1].text.some((x) => /actual lender schedules can differ/i.test(x)), true, 'disclaimer ' + t); eq(m.date, '28 Nov 2026', 'calculation date ' + t);
  const pdf = R.pdf(R.build(mk(c, { ascii: true }))), txt = Buffer.from(pdf).toString('latin1'); eq(txt.slice(0, 8), '%PDF-1.4', 'pdf header ' + t); eq(txt.trimEnd().endsWith('%%EOF'), true, 'pdf trailer ' + t);
  const xr = +/startxref\n(\d+)/.exec(txt)[1]; eq(txt.slice(xr, xr + 4), 'xref', 'startxref points at xref ' + t); const cnt = +/\/Size (\d+)/.exec(txt)[1], offs = [...txt.slice(xr).matchAll(/(\d{10}) 00000 n/g)].map((x) => +x[1]); eq(offs.length, cnt - 1, 'xref entries ' + t);
  offs.forEach((o, k) => eq(txt.slice(o, o + String(k + 1).length + 6), (k + 1) + ' 0 obj\n'.slice(0, String(k + 1).length + 6 - (String(k + 1).length)) .length ? (k + 1) + ' 0 obj' : '', 'xref offset ' + (k + 1) + ' ' + t));
  eq((txt.match(/\/Type \/Page /g) || []).length, +/\/Count (\d+)/.exec(txt)[1], 'page count ' + t);
  const xl = R.xlsx(R.build(mk(c))); eq(xl[0] + ',' + xl[1], '80,75', 'xlsx is a zip ' + t);
  fs.writeFileSync(path.join(dir, 'case' + i + '.pdf'), pdf); fs.writeFileSync(path.join(dir, 'case' + i + '.xlsx'), xl); fs.writeFileSync(path.join(dir, 'case' + i + '.json'), JSON.stringify(c));
  eq(R.csv(m).split('\n').length > s.actual, true, 'csv rows ' + t); eq(R.csvAnnual(m).split('\n').length > Math.ceil(s.actual / 12), true, 'annual csv rows ' + t);
});
// the same CRC as zlib
eq(R.crc32(Uint8Array.from(Buffer.from('123456789'))).toString(16), 'cbf43926', 'crc32 check value');
// validation
{ const g = (x) => R.build(Object.assign(mk(CASES[0]), x));
  eq(g({ amount: '' }).ok, false, 'empty amount'); eq(g({ amount: '' }).empty, true, 'empty amount is a hint, not an error'); eq(g({ rate: 'x' }).ok, false, 'bad rate'); eq(/^Comparison loan:/.test(g({ cmp: { rate: 'abc', years: '', months: '' } }).error), true, 'comparison loan error is labelled');
  eq(g({ cmp: { rate: '', years: '', months: '' } }).ok, true, 'blank comparison is skipped'); eq(g({ reference: 'x'.repeat(200) }).sections[0].kv.find((k) => k[0] === 'Reference')[1].length, 80, 'reference is trimmed'); eq(g({ cur: 'USD' }).fmt(12345), '$123.45', 'currency formatting'); eq(g({ cur: 'INR' }).fmt(-500000000), '-₹50,00,000.00', 'rupee grouping'); eq(g({ cur: 'INR', ascii: true }).fmt(123456789), 'Rs. 12,34,567.89', 'ascii rupees'); }
// the written files, re-read independently
const py = cp.spawnSync('python3', ['-I', path.join(__dirname, 'verify_amort_report.py'), dir], { encoding: 'utf8' }); const out = (py.stdout || '') + (py.stderr || ''); const mm = /all (\d+) checks passed/.exec(out);
if (py.status !== 0 || !mm) bad('python verification: ' + out.slice(0, 1500)); else n += +mm[1];
fs.rmSync(dir, { recursive: true, force: true });
// built page
const pf = path.join(__dirname, '../calculators/amortization-report/index.html');
if (fs.existsSync(pf)) {
  const html = fs.readFileSync(pf, 'utf8'), text = html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '');
  eq(/<title>[^<]{20,80}<\/title>/.test(html), true, 'title'); eq((html.match(/<h1[ >]/g) || []).length, 1, 'one h1'); eq(/undefined|NaN|\[object/.test(text), false, 'no undefined or NaN text on the page');
  eq(/aria-current="page"[^>]*>Mode 06/.test(html), true, 'Mode 06 marked current'); eq(/class="chip soon"/.test(html), false, 'no mode is still "coming"'); const ids = html.match(/ id="[^"]+"/g) || []; eq(ids.length, new Set(ids).size, 'ids are unique');
  const desc = /name="description" content="([^"]*)"/.exec(html); eq(desc && desc[1].length <= 160, true, 'description fits a search result'); eq(/LoanReport/.test(html) && /LoanAmort/.test(html), true, 'engine and report writer are inlined');
}
console.log(fail ? fail + ' FAILED of ' + n : 'amort_report_test: all ' + n + ' checks passed'); process.exit(fail ? 1 : 0);
