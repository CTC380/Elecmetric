/* Tests for tools/seqgen_engine.js (Number Sequence Calculator, Mode 06, Sequence Generator & Visualiser) against tests/seqgen_vectors.json
   (tools/gen_seqgen_vectors.py: plain Python Fractions, rounding half away from zero) plus the CEO note's example and the .xlsx writer. */
const G = require('../tools/seqgen_engine.js'), V = require('./seqgen_vectors.json'), fs = require('fs'), path = require('path'), zlib = require('zlib');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + a + ', expected ' + b); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const fr = (q) => q.n + '/' + q.d;
for (const [inp, ex] of V.gen) {
  const tag = '[' + JSON.stringify(inp).slice(0, 110) + ']', r = G.generate(inp);
  if (!r.ok) { bad(tag + ' rejected: ' + r.error); continue; }
  eq(r.terms.map(fr).join(' '), ex.terms.join(' '), 'terms ' + tag); eq(r.rows.map((x) => fr(x.sum)).join(' '), ex.cum.join(' '), 'running sums ' + tag); eq(r.rows.map((x) => x.diff ? fr(x.diff) : '-').join(' '), ex.diff.map((x) => x === null ? '-' : x).join(' '), 'first differences ' + tag);
  if (r.nth) eq(fr(r.nth), ex.nth, 'nth term ' + tag); else ok(r.nthNote && r.nthNote.length > 10, 'too-large note ' + tag);
  const prec = inp.precision === 'exact' ? 'exact' : Number(inp.precision), t = (q) => G.fmtP(q, prec).replace('−', '-');
  eq(r.rows.map((x) => t(x.term)).join(' '), ex.tt.join(' '), 'term text at precision ' + prec + ' ' + tag); eq(r.rows.map((x) => t(x.sum)).join(' '), ex.tc.join(' '), 'running-sum text ' + tag); eq(r.rows.map((x) => x.diff ? t(x.diff) : '-').join(' '), ex.td.map((x) => x === null ? '-' : x).join(' '), 'difference text ' + tag);
  const csv = G.toCSV(r).split('\r\n'); eq(csv.length, r.count + 2, 'CSV line count ' + tag); eq(csv[0].charCodeAt(0), 0xFEFF, 'CSV starts with a byte order mark (Excel reads UTF-8)'); eq(csv[1], [String(inp.n0), ex.tt[0], ex.tc[0], ''].join(','), 'CSV first row ' + tag);
  const tsv = G.toTSV(r).split('\n'); eq(tsv.length, r.count + 1, 'TSV line count ' + tag); eq(G.toList(r).split(', ').length, r.count, 'comma list ' + tag);
  ok(/^a(ₙ|[₀-₉₋]+) = /.test(r.formulaN) && r.formulaG.length > 6 && r.params.length > 5, 'formula text ' + tag); ok(!/undefined|NaN|\[object|Infinity/.test(JSON.stringify([r.formulaN, r.formulaG, r.params, G.toTSV(r), r.nthNote])), 'clean text ' + tag);
}
for (const [inp, field] of V.bad) { const r = G.generate(inp), tag = '[' + JSON.stringify(inp) + ']'; eq(r.ok, false, 'must refuse ' + tag); ok(typeof r.error === 'string' && r.error.length > 8, 'message ' + tag); if (field !== 'field') eq(r.field, field, 'names the field ' + tag); else ok(!!r.field, 'names a field ' + tag); }
{ /* the CEO note's interface example */
  const r = G.generate({ type: 'arith', a1: '2', d: '3', n0: 1, count: 20, precision: 4 });
  eq(G.toList(r).split(', ').slice(0, 4).join(', '), '2.0000, 5.0000, 8.0000, 11.0000', 'arithmetic 2 and 3, four decimals'); eq(r.formulaN, 'aₙ = 3n − 1', 'formula'); eq(fr(r.nth), '59/1', 'term 20'); eq(G.fmtP(r.total, 4), '610.0000', 'sum of 20 terms'); eq(r.rows[0].diff, null, 'no difference before the first term');
  eq(G.generate({ type: 'geo', a1: '1', r: '10', count: 60, precision: 3 }).rows[59].term.n.toString().length, 60, 'big terms stay exact'); eq(G.fmtP(G.generate({ type: 'geo', a1: '1', r: '10', count: 60, precision: 3 }).rows[59].term, 3), '1.000000000×10⁵⁹', 'very large values shown in scientific form');
  eq(G.generate({ type: 'rec', a0: '0', a1: '1', p: '1', q: '1', n0: 0, count: 10, findN: 100 }).nth.n.toString(), '354224848179261915075', 'F100'); eq(G.fmtP(G.Q(-1, 1000), 2), '0.00', 'no negative zero');
}
{ /* .xlsx: a valid stored ZIP whose CRCs match and whose sheet holds numbers as numbers */
  const r = G.generate({ type: 'poly', c2: '1', c1: '1', n0: 1, count: 12, precision: 2 }), x = Buffer.from(G.toXLSX(r));
  eq(x.readUInt32LE(0), 0x04034b50, 'zip signature'); const eocd = x.length - 22; eq(x.readUInt32LE(eocd), 0x06054b50, 'end of central directory'); const entries = x.readUInt16LE(eocd + 10), cdOff = x.readUInt32LE(eocd + 16); eq(entries, 7, 'seven parts');
  let p = cdOff; const names = {};
  for (let i = 0; i < entries; i++) { eq(x.readUInt32LE(p), 0x02014b50, 'central entry'); const crc = x.readUInt32LE(p + 16), size = x.readUInt32LE(p + 24), nl = x.readUInt16LE(p + 28), lo = x.readUInt32LE(p + 42), name = x.toString('utf8', p + 46, p + 46 + nl); const dataOff = lo + 30 + x.readUInt16LE(lo + 26) + x.readUInt16LE(lo + 28), data = x.subarray(dataOff, dataOff + size); eq(zlib.crc32(data) >>> 0, crc, 'CRC of ' + name); eq(G.crc32(data), crc, 'engine CRC of ' + name); names[name] = data.toString('utf8'); p += 46 + nl; }
  ok(Object.keys(names).indexOf('[Content_Types].xml') === 0 && names['xl/workbook.xml'].indexOf('Sequence') > 0, 'workbook parts present');
  const sheet = names['xl/worksheets/sheet1.xml']; ok(/<c r="B2"><v>2\.00<\/v><\/c>/.test(sheet) && /<c r="B3"><v>6\.00<\/v><\/c>/.test(sheet), 'numbers are numeric cells'); ok(/<c r="D3"><v>4\.00<\/v><\/c>/.test(sheet), 'difference cell');
  const big = Buffer.from(G.toXLSX(G.generate({ type: 'geo', a1: '1', r: '10', count: 30, precision: 0 }))).toString('latin1'); ok(big.indexOf('t="inlineStr"><is><t>1000000000000000000000000000</t>') > 0, 'numbers over 15 digits are kept as text so Excel does not round them');
}
const page = path.join(__dirname, '..', 'calculators', 'sequence-generator', 'index.html');
if (fs.existsSync(page)) { const html = fs.readFileSync(page, 'utf8'), eng = fs.readFileSync(path.join(__dirname, '..', 'tools', 'seqgen_engine.js'), 'utf8').trim(); ok(html.indexOf(eng) >= 0, 'page embeds tools/seqgen_engine.js unchanged (rebuild with tools/seqgen_page.py)'); ok((html.match(/<h1>/g) || []).length === 1, 'one h1'); ok(html.indexOf('../polynomial-sequence-calculator/') > 0 && html.indexOf('../number-sequence-pattern-finder/') > 0, 'links to the other modes'); }
console.log((fail ? 'FAILED ' + fail + ' of ' : 'PASSED ') + n + ' checks, sequence generator & visualiser (Mode 06)'); process.exit(fail ? 1 : 0);
