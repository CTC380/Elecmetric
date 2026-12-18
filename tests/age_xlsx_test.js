/* Checks the Excel export of the Bulk Age Calculator (Mode 06): zip structure, CRC-32 of every part, cell values, text safety.
   Usage: node tests/age_xlsx_test.js */
const A = require('../tools/age_engine.js');
let pass = 0, fail = 0;
function ok(c, m) { if (c) pass++; else { fail++; console.log('FAIL: ' + m); } }
/* a small reader for the stored zip written by toXlsx */
function readZip(u8) {
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength); const files = {};
  let eocd = u8.length - 22; ok(dv.getUint32(eocd, true) === 0x06054b50, 'end of central directory');
  const n = dv.getUint16(eocd + 10, true); let p = dv.getUint32(eocd + 16, true);
  for (let i = 0; i < n; i++) {
    ok(dv.getUint32(p, true) === 0x02014b50, 'central header ' + i);
    const crc = dv.getUint32(p + 16, true), size = dv.getUint32(p + 24, true), nl = dv.getUint16(p + 28, true), off = dv.getUint32(p + 42, true);
    const name = Buffer.from(u8.slice(p + 46, p + 46 + nl)).toString('utf8');
    ok(dv.getUint32(off, true) === 0x04034b50, 'local header ' + name);
    const ln = dv.getUint16(off + 26, true), le = dv.getUint16(off + 28, true), start = off + 30 + ln + le, data = u8.slice(start, start + size);
    ok(A.crc32(data) === crc, 'CRC-32 of ' + name); files[name] = Buffer.from(data).toString('utf8'); p += 46 + nl;
  }
  return files;
}
ok(A.crc32(Buffer.from('123456789')) === 0xCBF43926, 'CRC-32 check value');
const txt = 'Name,Date of birth,Age as on\nAnil Kumar,15/06/2000,01/01/2026\n"Rao, Chitra",29/02/2000,01/01/2026\n=SUM(1+1),31/12/1850,01/01/2026\nÉsha <Nair> & "co",10/10/2008,01/01/2026\nFarid Khan,31/02/1995,01/01/2026\nGita Das,01/01/2030,01/01/2026';
const parsed = A.parseBulk(txt, 'dmy');
[[true, { min: 18, max: 25, rule: 'upto', relax: 0 }], [false, null]].forEach(([withElig, elig]) => {
  const res = A.bulkAge(parsed.rows, { fmt: 'dmy', asOf: null, feb29: 'feb28', elig });
  const f = readZip(A.toXlsx(res, withElig, { policy: 'feb28' }));
  ['[Content_Types].xml', '_rels/.rels', 'xl/workbook.xml', 'xl/_rels/workbook.xml.rels', 'xl/styles.xml', 'xl/worksheets/sheet1.xml', 'xl/worksheets/sheet2.xml'].forEach(n => ok(n in f, 'part ' + n));
  const s = f['xl/worksheets/sheet1.xml'];
  ok((s.match(/<row /g) || []).length === res.rows.length + 1, 'one row per input row plus the header');
  ok(s.includes('<v>' + (A.toDays(2000, 6, 15) + 25569) + '</v>'), 'real Excel date for 15 Jun 2000');
  ok(s.includes('<v>9331</v>'), 'total days 9331 for 15 Jun 2000 to 1 Jan 2026');
  ok(s.includes('=SUM(1+1)') && !s.includes('<f>'), 'a name starting with = is stored as text, never a formula');
  ok(s.includes('1850-12-31') , 'a date before 1900 is written as ISO text');
  ok(s.includes('&lt;Nair&gt; &amp; &quot;co&quot;'), 'XML special characters escaped');
  ok(s.includes('autoFilter ref="A1:' + (withElig ? 'O' : 'M') + (res.rows.length + 1) + '"'), 'auto filter covers the table');
  ok(f['xl/worksheets/sheet2.xml'].includes('browser'), 'notes sheet written');
});
console.log('age_xlsx_test: ' + (pass + fail) + ' checks, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
