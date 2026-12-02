// node tests/test-rent-export.js  - tests for rent-export.js (PDF and Excel export)
var fs = require('fs'), path = require('path'), X = require('../rent-export.js'), n = 0, bad = 0;
function ok(c, m) { n++; if (!c) { bad++; console.log('FAIL ' + m); } else console.log('ok ' + n + ' ' + m); }
var SAMPLE = 'ELECMETRIC - RENT INCREASE & ESCALATION\nGenerated: 30 Nov 2026\nCurrency: INR. Lease: 60 months from 2026-11-30.\n\nStarting monthly rent: \u20B920,000\nTotal escalation: \u20B94,310.13 (21.55%) over 4 increases\nRent ratio: 27.5% (of take-home)\nShortfall: -\u20B92,000\nLoan EMI: \u20B934,713. Cash needed upfront: \u20B913,50,000\n\nYEAR-WISE (start rent / end rent / paid in year)\nYear 1: \u20B920,000 / \u20B920,000 / \u20B92,40,000\nYear 2: \u20B921,000 / \u20B921,000 / \u20B92,52,000 (note)\n\nINCOME NEEDED (share / income for rent)\n20% / \u20B91,10,000\n25% / \u20B988,000\n\nASSUMPTIONS\n- First line.\n- Second line.\n\nPlanning estimate only. elecmetric.com';
function u8s(b, a, z) { return Buffer.from(b.slice(a, z)).toString('latin1'); }

ok(X.crc32(Buffer.from('123456789')) === 0xCBF43926, 'CRC-32 check value');
var c = X.cell('\u20B91,05,500'); ok(c.n === 105500, 'rupee value parsed with Indian grouping');
ok(X.cell('27.5%').n === 0.275 && X.cell('27.5%').f === 'pct', 'percent parsed as fraction');
ok(X.cell('-\u20B92,000').n === -2000, 'negative money parsed');
ok(X.cell('$1,234.50').n === 1234.5, 'dollar value parsed');
ok(X.cell('Year 1').n === undefined, 'label with a number stays text');
ok(X.cell('2026-11-30').n === undefined, 'date stays text');
ok(X.cell('5.0 months of rent').n === undefined, 'number with words stays text');

var d = X.parseReport(SAMPLE);
ok(d.title.indexOf('RENT INCREASE') > 0, 'title parsed');
ok(d.meta.length >= 3 && d.meta[2].label === 'Lease', 'meta lines split on sentences');
var tables = d.sections.filter(function (s) { return s.table; });
ok(tables.length === 2, 'two tables found');
ok(tables[0].table.cols.join('|') === 'Item|Start Rent|End Rent|Paid In Year' || tables[0].table.cols.length === 4, 'table with row labels has 4 columns');
ok(tables[0].table.rows.length === 2 && tables[0].table.hasNote && tables[0].table.rows[1].note === 'note', 'row note split out');
ok(tables[1].table.cols.length === 2 && tables[1].table.rows.length === 2 && tables[1].table.rows[0].cells[0] === '20%', 'table without row labels keeps header columns');
var allkv = d.sections.reduce(function (a, s) { return a.concat(s.kv); }, []);
ok(allkv.some(function (r) { return r.label === 'Cash needed upfront'; }), 'two facts on one line are split');
ok(allkv.some(function (r) { return r.label === 'Rent ratio' && r.value === '27.5%' && r.note === 'of take-home'; }), 'trailing bracket becomes a note');
ok(d.sections.some(function (s) { return s.list.length === 2; }), 'assumption bullets parsed');
ok(d.footer.indexOf('Planning estimate') === 0, 'footer parsed');
ok(X.parseCsv('a,b\n"x, y",2\n').length === 2 && X.parseCsv('a,b\n"x, y",2\n')[1][0] === 'x, y', 'CSV quoted comma');

var x = X.buildXlsx(SAMPLE, 'Year,Rent\n1,20000\n2,21000.5');
ok(u8s(x, 0, 2) === 'PK', 'xlsx starts with PK');
var dv = new DataView(x.buffer, x.byteOffset, x.byteLength), eo = x.length - 22;
ok(dv.getUint32(eo, true) === 0x06054b50, 'zip end record present');
var entries = dv.getUint16(eo + 10, true), cdOff = dv.getUint32(eo + 16, true), p = cdOff, names = [], crcOk = true;
for (var i = 0; i < entries; i++) {
  var nl = dv.getUint16(p + 28, true), nm = u8s(x, p + 46, p + 46 + nl), off = dv.getUint32(p + 42, true), sz = dv.getUint32(p + 24, true), crc = dv.getUint32(p + 16, true);
  var ds = off + 30 + dv.getUint16(off + 26, true) + dv.getUint16(off + 28, true);
  if (X.crc32(x.subarray(ds, ds + sz)) !== crc) crcOk = false;
  names.push(nm); p += 46 + nl;
}
ok(names.indexOf('[Content_Types].xml') >= 0 && names.indexOf('xl/workbook.xml') >= 0 && names.indexOf('xl/worksheets/sheet2.xml') >= 0, 'xlsx has the expected parts and extra sheets');
ok(crcOk, 'every zip entry CRC matches');
var sheet2 = Buffer.from(x.subarray(0)).toString('utf8');
ok(sheet2.indexOf('21000.5') > 0, 'CSV values used for the table sheet');

var pdf = X.buildPdf(SAMPLE), s = Buffer.from(pdf).toString('latin1');
ok(s.indexOf('%PDF-1.4') === 0 && /%%EOF$/.test(s), 'pdf header and trailer');
var sx = parseInt(/startxref\n(\d+)/.exec(s)[1], 10);
ok(s.slice(sx, sx + 4) === 'xref', 'startxref points at the xref table');
var offs = s.slice(sx).split('\n').slice(3).filter(function (l) { return / n $/.test(l); }).map(function (l) { return parseInt(l, 10); });
ok(offs.every(function (o, i) { return s.slice(o, o + String(i + 1).length + 7) === (i + 1) + ' 0 obj\n'; }), 'every xref offset lands on its object');
ok(/\/Count 1 /.test(s), 'short report fits one page');
var long = SAMPLE.replace('ASSUMPTIONS\n', 'ASSUMPTIONS\n' + Array(120).join('- A fairly long assumption line that wraps across the page width when it is printed in the report.\n'));
ok(/\/Count ([2-9]|\d\d)/.test(Buffer.from(X.buildPdf(long)).toString('latin1')), 'long report paginates');
ok(Buffer.from(X.buildPdf('T\nCurrency: INR\n\nA: \u20B95')).toString('latin1').indexOf(Buffer.from('Rs 5').toString('hex')) > 0, 'rupee sign printed as Rs');

// every calculator page carries an identical inline copy of the module
var mod = fs.readFileSync(path.join(__dirname, '..', 'rent-export.js'), 'utf8'), dir = path.join(__dirname, '..', 'calculators'), pages = 0;
var RENT = ['rent-affordability-calculator','actual-rent-affordability-checker','rental-budget-calculator','move-in-cost-calculator','rent-increase-calculator','roommate-rent-split-calculator','rent-to-income-calculator','rent-vs-buy-calculator'];
RENT.forEach(function (d) {
  var f = path.join(dir, d, 'index.html'); if (!fs.existsSync(f)) return;
  var h = fs.readFileSync(f, 'utf8'), a = h.indexOf('/*RENT-EXPORT-START*/'), b = h.indexOf('/*RENT-EXPORT-END*/');
  ok(a > 0 && h.slice(a + 21, b) === mod, d + ': inline export module matches rent-export.js'); pages++;
});
ok(pages === 8, 'eight calculator pages checked');
console.log('\n' + (bad ? bad + ' FAILED' : 'All ' + n + ' export tests passed')); process.exit(bad ? 1 : 0);
