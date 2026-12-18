// node tests/ip_test.js  -- checks the JS engine against vectors made by tools/gen_ip_vectors.py (Python ipaddress)
const N = require('../tools/netcalc_engine.js'), V = require('./ip_vectors.json');
let pass = 0, fail = 0;
function eq(a, b, msg) { if (String(a) === String(b)) pass++; else { fail++; if (fail < 25) console.log('FAIL', msg, '\n  got ', a, '\n  want', b); } }
function ok(c, msg) { if (c) pass++; else { fail++; if (fail < 25) console.log('FAIL', msg); } }
for (const t of V.v4) {
  const a = N.parseV4(t.ip); ok(a.ok, 'parse ' + t.ip);
  const i = N.v4Info(a.value, t.p), id = t.ip + '/' + t.p;
  eq(N.fmtV4(i.network), t.network, 'net ' + id); eq(N.fmtV4(i.broadcast), t.broadcast, 'bc ' + id);
  eq(N.fmtV4(i.mask), t.mask, 'mask ' + id); eq(N.fmtV4(i.wildcard), t.wildcard, 'wild ' + id);
  eq(i.total, t.total, 'total ' + id); eq(i.usable, t.usable, 'usable ' + id);
  eq(N.fmtV4(i.first), t.first, 'first ' + id); eq(N.fmtV4(i.last), t.last, 'last ' + id);
  eq(N.ptr(4, a.value), t.ptr, 'ptr ' + t.ip);
  const pm = N.parseMask(t.mask); ok(pm.ok && pm.prefix === t.p, 'mask->prefix ' + t.mask);
  const cp = N.parseCidr(id); ok(cp.ok && cp.prefix === t.p && cp.value === a.value, 'parseCidr ' + id);
}
for (const t of V.mask) {
  eq(N.prefixToMask(t.p), t.mask, 'p2m ' + t.p);
  const w = N.wildcardToPrefix(t.wildcard); ok(w.ok && w.prefix === t.p, 'wildcard ' + t.wildcard);
}
for (const m of ['255.0.255.0', '255.255.255.1', '0.255.0.0', '128.0.0.1', '255.255.0.255']) ok(!N.parseMask(m).ok, 'non-contiguous rejected ' + m);
for (const w of ['0.0.255.0', '1.0.0.0', '0.0.0.2', '255.0.0.255']) ok(!N.wildcardToPrefix(w).ok, 'bad wildcard ' + w);
ok(N.parseMask('0xFFFFFF00').prefix === 24 && N.parseMask('/26').prefix === 26 && N.parseMask('26').prefix === 26, 'mask forms');
ok(!N.parseMask('33').ok && !N.parseMask('/40').ok && !N.parseMask('').ok, 'mask bad');
for (const t of V.v6) {
  const a = N.parseV6(t.ip); ok(a.ok, 'parse6 ' + t.ip); if (!a.ok) continue;
  const i = N.v6Info(a.value, t.p), id = t.ip + '/' + t.p;
  eq(N.fmtV6(i.network), t.network, 'net6 ' + id); eq(N.fmtV6(i.last), t.last, 'last6 ' + id);
  eq(N.fmtV6(a.value), t.compressed, 'compress ' + t.ip); if (!/\./.test(t.exploded)) eq(N.expandV6(a.value), t.exploded, 'expand ' + t.ip);
  eq(i.total, t.total, 'total6 ' + id); eq(N.ptr(6, a.value), t.ptr, 'ptr6 ' + t.ip);
  const re = N.parseV6(t.compressed); ok(re.ok && re.value === a.value, 'roundtrip ' + t.ip);
}
for (const t of V.split) {
  const c = N.parseCidr(t.net + '/' + t.p), r = N.splitBlocks(t.v, c.value, t.p, t.q, 64, 0);
  eq(r.count, t.count, 'split count'); eq(r.blocks.map(b => N.fmtIP(t.v, b.network) + '/' + b.prefix).join(), t.blocks.join(), 'split ' + t.net + '/' + t.p + '->' + t.q);
}
for (const t of V.range) {
  const r = N.rangeToCidr(4, N.parseV4(t.start).value, N.parseV4(t.end).value);
  eq(r.map(b => N.fmtV4(b.network) + '/' + b.prefix).join(), t.cidrs.join(), 'range ' + t.start + '-' + t.end);
}
const REGFLAG = { 1: true, 0: false };
// Python's ipaddress lags or special-cases these; the IANA registry (fetched 2025-10-09) is authoritative for them.
const IANA_WINS = { '192.88.99.2': 1, '::ffff:1.2.3.4': 1, '2001:1::3': 1, '5f00::1': 1 };
for (const t of V.class) {
  const a = N.parseIP(t.addr), c = N.classify(t.v, a.value);
  if (IANA_WINS[t.addr]) { /* skip global-flag cross-check, see note */ }
  else if (c.flags && (c.flags.global === 1 || c.flags.global === 0)) eq(REGFLAG[c.flags.global], t.is_global, 'global flag ' + t.addr);
  else if (!c.flags && c.category === 'Public (not special-purpose)' || c.category === 'Global unicast') eq(true, t.is_global, 'public global ' + t.addr);
  eq(c.category === 'Multicast', t.is_multicast, 'mcast ' + t.addr);
  eq(c.category === 'Loopback', t.is_loopback, 'loop ' + t.addr);
  eq(c.category === 'Link-local', t.is_link_local, 'linklocal ' + t.addr);
}
for (const t of V.vlsm) {
  const c = N.parseCidr(t.parent), r = N.vlsm(c.value, c.prefix, t.reqs, { reserved: t.reserved });
  const byOrder = {}; r.allocated.forEach(a => byOrder[a.order] = a); r.failed.forEach(f => byOrder[f.order] = f);
  t.reqs.forEach((q, i) => eq(byOrder[i].prefix, t.prefixes[i], 'vlsm prefix'));
  const A = r.allocated;
  for (let i = 0; i < A.length; i++) {
    ok(N.contains(c.value, c.prefix, A[i].network, A[i].prefix, 4), 'vlsm inside parent');
    ok(A[i].info.usable >= BigInt(A[i].hosts + t.reserved), 'vlsm capacity');
    ok(A[i].network % N.sizeOf(4, A[i].prefix) === 0n, 'vlsm aligned');
    for (let j = i + 1; j < A.length; j++) ok(!N.overlaps(A[i].network, A[i].prefix, A[j].network, A[j].prefix, 4), 'vlsm overlap');
  }
  const fsum = r.free.reduce((s, f) => s + N.sizeOf(4, f.prefix), 0n);
  eq(r.used + fsum + 0n, r.parent.total - (r.failed.length ? 0n : 0n), 'vlsm used+free=parent');
  r.free.forEach(f => A.forEach(a => ok(!N.overlaps(f.network, f.prefix, a.network, a.prefix, 4), 'free overlaps alloc')));
  const sizes = r.failed.length; if (sizes) ok(r.shortfall > 0n, 'shortfall');
}
for (const t of V.parse_bad) ok(!(t.v === 4 ? N.parseV4(t.s) : N.parseV6(t.s)).ok, 'must reject [' + t.s + ']');
// named spec cases (CEO doc section 15)
const sp = (s) => { const c = N.parseCidr(s); return N.v4Info(c.value, c.prefix); };
eq(N.fmtV4(sp('192.168.1.10/24').network) + ' ' + N.fmtV4(sp('192.168.1.10/24').broadcast), '192.168.1.0 192.168.1.255', 'spec /24');
eq(sp('10.0.0.0/31').usable, 2n, 'spec /31'); eq(sp('192.168.1.10/32').usable, 1n, 'spec /32'); eq(sp('10.0.0.1/30').usable, 2n, 'spec /30');
eq(N.classify(4, N.parseV4('10.1.1.1').value).rfc, 'RFC 1918', 'spec private'); eq(N.classify(4, N.parseV4('127.0.0.1').value).category, 'Loopback', 'spec loopback');
eq(N.fmtV6(N.v6Info(N.parseV6('2001:db8:1::1').value, 64).network) + '/64', '2001:db8:1::/64', 'spec v6');
eq(N.fmtV6(N.parseV6('2001:0db8:0000::1').value), '2001:db8::1', 'spec compress');
console.log('ip engine: ' + pass + ' checks passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
