/* Native .xlsx export (Mode 04): structure, escaping, number/text cells, CSV parsing. Round-trip through Python openpyxl is done in the release check. */
'use strict';
const X = require('../tools/xlsx_min.js'), E = require('../tools/time_engine.js'), fs = require('fs'), path = require('path');
let fail = 0, n = 0;
function eq(name, got, want) { n++; if (JSON.stringify(got) !== JSON.stringify(want)) { fail++; console.log('FAIL', name, JSON.stringify(got), '!=', JSON.stringify(want)); } }
eq('crc32 "123456789"', X.crc32(new TextEncoder().encode('123456789')), 0xCBF43926);
eq('csv rows', X.rowsFromCsv('a,b\r\n1,"x,y"\r\n\r\n'), [['a', 'b'], ['1', 'x,y'], ['']]);
eq('number', X.isNumber('8.00'), true); eq('time is text', X.isNumber('9:00:00'), false); eq('date is text', X.isNumber('2026-11-02'), false);
eq('leading zero is text', X.isNumber('09'), false); eq('negative', X.isNumber('-2.5'), true); eq('long is text', X.isNumber('1234567890123456'), false);
const xml = X.sheetXml([['=1+1', '<b>&"'], ['4000.00', '']]);
eq('formula-like stays text', /t="inlineStr"><is><t xml:space="preserve">=1\+1</.test(xml), true);
eq('escaped', xml.indexOf('&lt;b&gt;&amp;&quot;') > 0, true); eq('number cell', xml.indexOf('<c r="A2"><v>4000.00</v></c>') > 0, true);
const z = X.build([['a']], 'Time/sheet: x'), s = Buffer.from(z).toString('latin1');
eq('zip signature', s.slice(0, 4), 'PK\x03\x04'); eq('eocd present', s.indexOf('PK\x05\x06') > 0, true);
eq('has parts', ['[Content_Types].xml', '_rels/.rels', 'xl/workbook.xml', 'xl/_rels/workbook.xml.rels', 'xl/worksheets/sheet1.xml'].every(p => s.indexOf(p) > 0), true);
eq('sheet name cleaned', s.indexOf('name="Time sheet  x"') > 0, true);
// the work page carries the same builder as tools/xlsx_min.js
const lib = fs.readFileSync(path.join(__dirname, '..', 'tools', 'xlsx_min.js'), 'utf8').trim();
const page = fs.readFileSync(path.join(__dirname, '..', 'calculators', 'work-hours-calculator', 'index.html'), 'utf8');
const m = /\/\*XLSX-START\*\/([\s\S]*?)\/\*XLSX-END\*\//.exec(page);
n++; if (!m || m[1].trim() !== lib) { fail++; console.log('FAIL inline xlsx builder differs'); }
console.log(n + ' checks, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
