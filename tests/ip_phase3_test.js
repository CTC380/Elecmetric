const N = require('../tools/netcalc_engine.js'), V = require('./ip_phase3_vectors.json');
let pass = 0, fail = 0;
function ok(c, m) { if (c) pass++; else { fail++; if (fail < 15) console.log('FAIL', m); } }
const parse = s => { const c = N.parseCidr(s); return { network: c.value, prefix: c.prefix, v: c.version }; };
const fmt = (v, b) => N.fmtIP(v, b.network) + '/' + b.prefix;
const canon = (v, s) => { const c = parse(s); return N.fmtIP(v, c.network & N.maskOf(v, c.prefix)) + '/' + c.prefix; };
V.aggregate.forEach(t => { const r = N.aggregate(t.v, t.in.map(parse)).map(b => fmt(t.v, b)); const e = t.out.map(s => canon(t.v, s)); ok(JSON.stringify(r) === JSON.stringify(e), 'aggregate ' + t.in.join(' ')); });
V.cover.forEach(t => { const r = fmt(t.v, N.coverBlock(t.v, t.in.map(parse))); ok(r === canon(t.v, t.out), 'cover ' + t.in.join(' ') + ' got ' + r + ' want ' + t.out); });
V.range.forEach(t => { const a = N.parseIP(t.a).value, b = N.parseIP(t.b).value; const r = N.rangeToCidr(t.v, a, b).map(x => fmt(t.v, x)); ok(JSON.stringify(r) === JSON.stringify(t.out.map(s => canon(t.v, s))), 'range ' + t.a + '-' + t.b); });
V.relation.forEach(t => { const a = parse(t.a), b = parse(t.b); ok(N.relation(t.v, a.network, a.prefix, b.network, b.prefix) === t.out, 'relation ' + t.a + ' ' + t.b); });
console.log('ip phase 3 engine: ' + pass + ' checks passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
