/* ELECMETRIC IP Addressing Engine v1.1.0
 * Shared by the IP Addressing & Network Engineering modes (IPv4, IPv6, CIDR/mask, VLSM, splitter, classification).
 * Exact BigInt arithmetic only. No floating point is used for any address or count.
 * Registry data: IANA IPv4 / IPv6 Special-Purpose Address Registries, last updated 2025-10-09. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.NETC = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var REGISTRY_DATE = '2025-10-09';
  function nbits(v) { return v === 4 ? 32 : 128; }
  function full(v) { return (1n << BigInt(nbits(v))) - 1n; }
  function maskOf(v, p) { return p === 0 ? 0n : ((1n << BigInt(p)) - 1n) << BigInt(nbits(v) - p); }
  function wildOf(v, p) { return maskOf(v, p) ^ full(v); }
  function sizeOf(v, p) { return 1n << BigInt(nbits(v) - p); }

  /* ---------- parsing ---------- */
  function parseV4(s) {
    s = String(s == null ? '' : s).trim();
    if (!s) return { ok: false, error: 'Enter an IPv4 address.' };
    var m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(s);
    if (!m) return { ok: false, error: '"' + s + '" is not a valid IPv4 address. Use four decimal numbers separated by dots, such as 192.168.1.10.' };
    var v = 0n;
    for (var i = 1; i <= 4; i++) {
      var o = m[i];
      if (o.length > 1 && o[0] === '0') return { ok: false, error: 'Octet "' + o + '" has a leading zero. Some systems read that as octal, so it is rejected. Write ' + parseInt(o, 10) + ' instead.' };
      var n = parseInt(o, 10);
      if (n > 255) return { ok: false, error: 'Octet ' + n + ' is greater than 255.' };
      v = (v << 8n) | BigInt(n);
    }
    return { ok: true, value: v, version: 4 };
  }
  function parseV6(s) {
    s = String(s == null ? '' : s).trim();
    if (!s) return { ok: false, error: 'Enter an IPv6 address.' };
    if (s[0] === '[' && s[s.length - 1] === ']') s = s.slice(1, -1);
    if (s.indexOf('%') >= 0) return { ok: false, error: 'Zone identifiers (such as %eth0) are not part of the address. Remove the % part.' };
    s = s.toLowerCase();
    if (!/^[0-9a-f:.]+$/.test(s)) return { ok: false, error: '"' + s + '" contains characters that are not allowed in an IPv6 address.' };
    if (s.indexOf('.') >= 0) {
      var i = s.lastIndexOf(':');
      if (i < 0) return { ok: false, error: 'Not a valid IPv6 address.' };
      var r = parseV4(s.slice(i + 1));
      if (!r.ok) return { ok: false, error: 'The embedded IPv4 part is not valid. ' + r.error };
      s = s.slice(0, i + 1) + (r.value >> 16n).toString(16) + ':' + (r.value & 0xffffn).toString(16);
    }
    var groups;
    var dc = s.split('::').length - 1;
    if (dc > 1) return { ok: false, error: 'An IPv6 address can contain "::" only once.' };
    if (dc === 1) {
      var ab = s.split('::');
      var left = ab[0] ? ab[0].split(':') : [], right = ab[1] ? ab[1].split(':') : [];
      if (left.length + right.length > 7) return { ok: false, error: '"::" must stand for at least one group of zeros, but this address already has 8 groups.' };
      groups = left.concat(new Array(8 - left.length - right.length).fill('0'), right);
    } else {
      groups = s.split(':');
      if (groups.length !== 8) return { ok: false, error: 'An IPv6 address without "::" needs exactly 8 groups; this one has ' + groups.length + '.' };
    }
    var v = 0n;
    for (var k = 0; k < 8; k++) {
      if (!/^[0-9a-f]{1,4}$/.test(groups[k])) return { ok: false, error: 'Group "' + groups[k] + '" is not valid. Each group is 1 to 4 hexadecimal digits.' };
      v = (v << 16n) | BigInt(parseInt(groups[k], 16));
    }
    return { ok: true, value: v, version: 6 };
  }
  function parseIP(s) {
    s = String(s == null ? '' : s).trim();
    if (!s) return { ok: false, error: 'Enter an IP address.' };
    if (s.indexOf(':') >= 0) return parseV6(s);
    return parseV4(s);
  }
  /* "addr/len" -> {ok, version, value, prefix|null} */
  function parseCidr(s) {
    s = String(s == null ? '' : s).trim();
    var i = s.indexOf('/');
    var a = i >= 0 ? s.slice(0, i) : s, ps = i >= 0 ? s.slice(i + 1).trim() : null;
    var r = parseIP(a);
    if (!r.ok) return r;
    if (ps === null) return { ok: true, version: r.version, value: r.value, prefix: null };
    if (!/^\d{1,3}$/.test(ps)) return { ok: false, error: 'The prefix length "' + ps + '" is not a whole number.' };
    var p = parseInt(ps, 10);
    if (p > nbits(r.version)) return { ok: false, error: 'The prefix length /' + p + ' is too large for IPv' + r.version + ' (maximum /' + nbits(r.version) + ').' };
    return { ok: true, version: r.version, value: r.value, prefix: p };
  }

  /* ---------- formatting ---------- */
  function fmtV4(v) { return [24n, 16n, 8n, 0n].map(function (s) { return String((v >> s) & 255n); }).join('.'); }
  function groups6(v) { var g = []; for (var i = 7; i >= 0; i--) g.push(Number((v >> BigInt(16 * i)) & 0xffffn)); return g; }
  function fmtV6(v) { /* RFC 5952 */
    var g = groups6(v), bs = -1, bl = 0, cs = -1, cl = 0, i;
    for (i = 0; i < 8; i++) {
      if (g[i] === 0) { if (cs < 0) { cs = i; cl = 0; } cl++; if (cl > bl) { bl = cl; bs = cs; } } else { cs = -1; cl = 0; }
    }
    if (v >> 32n === 0xffffn) return '::ffff:' + fmtV4(v & 0xffffffffn); /* RFC 5952 sec. 5: IPv4-mapped shown in dotted form */
    var h = g.map(function (x) { return x.toString(16); });
    if (bl < 2) return h.join(':');
    return h.slice(0, bs).join(':') + '::' + h.slice(bs + bl).join(':');
  }
  function expandV6(v) { return groups6(v).map(function (x) { return ('0000' + x.toString(16)).slice(-4); }).join(':'); }
  function fmtIP(ver, v) { return ver === 4 ? fmtV4(v) : fmtV6(v); }
  function binStr(ver, v, group) {
    var n = nbits(ver), s = v.toString(2); while (s.length < n) s = '0' + s;
    var g = group || (ver === 4 ? 8 : 16), out = [];
    for (var i = 0; i < n; i += g) out.push(s.slice(i, i + g));
    return out.join(ver === 4 ? '.' : ' ');
  }
  function commas(n) { return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function pow2(k) { return '2^' + k; }
  function sci(n) { /* short human form of a big integer */
    var s = n.toString(); if (s.length <= 15) return commas(n);
    return s[0] + '.' + s.slice(1, 4) + ' × 10^' + (s.length - 1);
  }
  function ptr(ver, v) {
    if (ver === 4) return fmtV4(v).split('.').reverse().join('.') + '.in-addr.arpa';
    return expandV6(v).replace(/:/g, '').split('').reverse().join('.') + '.ip6.arpa';
  }

  /* ---------- masks ---------- */
  function prefixToMask(p) { return fmtV4(maskOf(4, p)); }
  /* Parse a prefix or mask field for IPv4: "/26", "26", "255.255.255.192", "0xFFFFFFC0".
     Returns {ok, prefix, via} or {ok:false, error, detail} */
  function parseMask(s) {
    s = String(s == null ? '' : s).trim();
    if (!s) return { ok: false, error: 'Enter a prefix length (such as /24) or a subnet mask (such as 255.255.255.0).' };
    var m = /^\/?(\d{1,2})$/.exec(s);
    if (m) { var p = parseInt(m[1], 10); if (p > 32) return { ok: false, error: 'The prefix length /' + p + ' is too large for IPv4 (maximum /32).' }; return { ok: true, prefix: p, via: 'prefix' }; }
    var val = null, via = 'mask';
    if (/^0x[0-9a-f]{1,8}$/i.test(s)) { val = BigInt(s); via = 'hex mask'; }
    else if (s.indexOf('.') >= 0) { var r = parseV4(s); if (!r.ok) return { ok: false, error: r.error.replace('IPv4 address', 'subnet mask') }; val = r.value; }
    else return { ok: false, error: '"' + s + '" is not a prefix length or a subnet mask.' };
    return maskToPrefix(val, via);
  }
  function maskToPrefix(val, via) {
    var ones = 0, i;
    for (i = 31; i >= 0; i--) { if ((val >> BigInt(i)) & 1n) ones++; else break; }
    var p = ones;
    if (maskOf(4, p) !== val) {
      var b = binStr(4, val);
      return { ok: false, error: fmtV4(val) + ' is not a valid subnet mask. A mask must be a run of 1 bits followed only by 0 bits, and here a 1 appears after a 0.', detail: b, via: via };
    }
    return { ok: true, prefix: p, via: via || 'mask' };
  }
  function wildcardToPrefix(s) {
    var r = parseV4(s);
    if (!r.ok) return { ok: false, error: r.error.replace('IPv4 address', 'wildcard mask') };
    var inv = r.value ^ full(4);
    var res = maskToPrefix(inv, 'wildcard');
    if (!res.ok) { res.error = fmtV4(r.value) + ' is not a contiguous wildcard mask. The 0 bits must come first, then only 1 bits.'; res.detail = binStr(4, r.value); }
    return res;
  }

  /* ---------- subnet info ---------- */
  function legacyClass(v) {
    var o = Number(v >> 24n);
    if (o < 128) return { c: 'A', note: 'Class A (0–127), default /8' };
    if (o < 192) return { c: 'B', note: 'Class B (128–191), default /16' };
    if (o < 224) return { c: 'C', note: 'Class C (192–223), default /24' };
    if (o < 240) return { c: 'D', note: 'Class D (224–239), multicast' };
    return { c: 'E', note: 'Class E (240–255), reserved' };
  }
  function v4Info(ip, p) {
    var m = maskOf(4, p), w = wildOf(4, p), net = ip & m, bc = net | w, total = sizeOf(4, p), kind, first, last, usable;
    if (p === 32) { kind = 'host'; first = last = net; usable = 1n; }
    else if (p === 31) { kind = 'p2p'; first = net; last = bc; usable = 2n; }
    else { kind = 'std'; first = net + 1n; last = bc - 1n; usable = total - 2n; }
    return { version: 4, ip: ip, prefix: p, mask: m, wildcard: w, network: net, broadcast: bc, first: first, last: last,
      total: total, usable: usable, kind: kind, netBits: p, hostBits: 32 - p, ipIsNetwork: ip === net, ipIsBroadcast: ip === bc && p < 31,
      cls: legacyClass(ip) };
  }
  function v6Info(ip, p) {
    var m = maskOf(6, p), w = wildOf(6, p), net = ip & m, last = net | w;
    return { version: 6, ip: ip, prefix: p, mask: m, wildcard: w, network: net, first: net, last: last, total: sizeOf(6, p),
      netBits: p, hostBits: 128 - p, ipIsNetwork: ip === net };
  }
  function info(ver, ip, p) { return ver === 4 ? v4Info(ip, p) : v6Info(ip, p); }
  function v4Table() {
    var rows = [];
    for (var p = 0; p <= 32; p++) {
      var t = sizeOf(4, p), u = p === 32 ? 1n : (p === 31 ? 2n : t - 2n);
      rows.push({ prefix: p, mask: fmtV4(maskOf(4, p)), wildcard: fmtV4(wildOf(4, p)), total: t, usable: u,
        hex: '0x' + ('00000000' + maskOf(4, p).toString(16).toUpperCase()).slice(-8), note: p === 32 ? 'single host route' : (p === 31 ? 'point-to-point (RFC 3021)' : (p === 0 ? 'whole IPv4 space' : '')) });
    }
    return rows;
  }

  /* ---------- blocks, ranges, splitting ---------- */
  function overlaps(a, ap, b, bp, v) { /* two CIDR blocks of the same version */
    var as = a & maskOf(v, ap), ae = as | wildOf(v, ap), bs = b & maskOf(v, bp), be = bs | wildOf(v, bp);
    return as <= be && bs <= ae;
  }
  function contains(outer, op, inner, ip, v) { return ip >= op && (inner & maskOf(v, op)) === (outer & maskOf(v, op)); }
  function rangeToCidr(v, start, end) {
    var out = [], n = nbits(v);
    if (start > end) return out;
    while (start <= end) {
      var maxAlign = start === 0n ? (1n << BigInt(n)) : (start & -start);
      var remaining = end - start + 1n, sz = maxAlign;
      while (sz > remaining) sz >>= 1n;
      var k = 0; while ((1n << BigInt(k)) < sz) k++;
      out.push({ network: start, prefix: n - k });
      start += sz;
    }
    return out;
  }
  /* split parent (net,p) into children of prefix q, returning at most `limit` children starting at `offset` */
  function splitBlocks(v, net, p, q, limit, offset) {
    var count = 1n << BigInt(q - p), step = sizeOf(v, q), out = [], i = BigInt(offset || 0), end = count;
    var lim = BigInt(limit == null ? 1024 : limit);
    var stop = i + lim < end ? i + lim : end;
    for (; i < stop; i++) out.push({ index: i, network: net + i * step, prefix: q });
    return { count: count, blocks: out };
  }


  /* ---------- aggregation and relations (Phase 3) ---------- */
  /* blocks: [{network, prefix}] of ONE version. Returns the minimal exact CIDR list covering exactly the union (no gaps added). */
  function aggregate(v, blocks) {
    var iv = blocks.map(function (b) { var s = b.network & maskOf(v, b.prefix); return { s: s, e: s | wildOf(v, b.prefix) }; });
    iv.sort(function (a, b) { return a.s < b.s ? -1 : a.s > b.s ? 1 : (a.e > b.e ? -1 : a.e < b.e ? 1 : 0); });
    var merged = [];
    iv.forEach(function (x) {
      var last = merged[merged.length - 1];
      if (last && x.s <= last.e + 1n) { if (x.e > last.e) last.e = x.e; } else merged.push({ s: x.s, e: x.e });
    });
    var out = [];
    merged.forEach(function (m) { rangeToCidr(v, m.s, m.e).forEach(function (c) { out.push(c); }); });
    return out;
  }
  /* smallest single CIDR block that contains every input block (may include addresses that are in none of them) */
  function coverBlock(v, blocks) {
    var lo = null, hi = null, n = nbits(v);
    blocks.forEach(function (b) {
      var s = b.network & maskOf(v, b.prefix), e = s | wildOf(v, b.prefix);
      if (lo === null || s < lo) lo = s; if (hi === null || e > hi) hi = e;
    });
    var p = n; while (p > 0 && (lo & maskOf(v, p)) !== (hi & maskOf(v, p))) p--;
    return { network: lo & maskOf(v, p), prefix: p };
  }
  /* relation of CIDR block A to block B (same version): identical | a-contains-b | b-contains-a | disjoint */
  function relation(v, a, ap, b, bp) {
    var as = a & maskOf(v, ap), bs = b & maskOf(v, bp);
    if (as === bs && ap === bp) return 'identical';
    if (ap <= bp && (bs & maskOf(v, ap)) === as) return 'a-contains-b';
    if (bp <= ap && (as & maskOf(v, bp)) === bs) return 'b-contains-a';
    return 'disjoint';
  }

  /* ---------- VLSM ---------- */
  /* parent {version:4, network, prefix}; reqs [{name, hosts}]; opts {reserved, p2p31, host32} */
  function blockFor(hosts, reserved, opts) {
    var need = hosts + reserved, k;
    if (opts.host32 && need === 1) return 32;
    if (opts.p2p31 && need === 2) return 31;
    for (k = 2; k <= 32; k++) if (Math.pow(2, k) - 2 >= need) break;
    return 32 - k;
  }
  function vlsm(parentNet, parentP, reqs, opts) {
    opts = opts || {}; var reserved = opts.reserved || 0;
    var pStart = parentNet & maskOf(4, parentP), pEnd = pStart | wildOf(4, parentP);
    var items = reqs.map(function (r, i) {
      var q = blockFor(r.hosts, reserved, opts);
      return { order: i, name: r.name, hosts: r.hosts, prefix: q, size: sizeOf(4, q) };
    });
    var sorted = items.slice().sort(function (a, b) { return a.prefix - b.prefix || a.order - b.order; });
    var cur = pStart, allocated = [], failed = [];
    sorted.forEach(function (it) {
      var sz = it.size, a = cur % sz === 0n ? cur : cur + (sz - cur % sz);
      if (a + sz - 1n > pEnd) { failed.push(it); return; }
      var inf = v4Info(a, it.prefix);
      allocated.push({ order: it.order, name: it.name, hosts: it.hosts, prefix: it.prefix, network: a, info: inf,
        gatewayCandidate: inf.kind === 'std' ? inf.first : null, spare: inf.usable - BigInt(it.hosts) - BigInt(reserved) });
      cur = a + sz;
    });
    var free = [];
    if (cur <= pEnd) free = rangeToCidr(4, cur, pEnd);
    // gaps left by alignment (none with sorted-descending allocation, kept for safety)
    var used = allocated.reduce(function (s, a) { return s + a.info.total; }, 0n);
    var need = failed.reduce(function (s, f) { return s + f.size; }, 0n);
    return { parent: { network: pStart, prefix: parentP, total: sizeOf(4, parentP) }, allocated: allocated, failed: failed, free: free,
      used: used, freeCount: sizeOf(4, parentP) - used, shortfall: need };
  }

  /* ---------- classification ---------- */
  var T = 1, F = 0, NA = 'na', NB = null;
  /* [block, name, rfc, source, destination, forwardable, global, reserved-by-protocol, category] */
  var V4REG = [
    ['0.0.0.0/8', '"This network"', 'RFC 791, Sec. 3.2', T, F, F, F, T, 'This network'],
    ['0.0.0.0/32', '"This host on this network"', 'RFC 1122, Sec. 3.2.1.3', T, F, F, F, T, 'This network'],
    ['10.0.0.0/8', 'Private-Use', 'RFC 1918', T, T, T, F, F, 'Private'],
    ['100.64.0.0/10', 'Shared Address Space', 'RFC 6598', T, T, T, F, F, 'Shared address space'],
    ['127.0.0.0/8', 'Loopback', 'RFC 1122, Sec. 3.2.1.3', F, F, F, F, T, 'Loopback'],
    ['169.254.0.0/16', 'Link Local', 'RFC 3927', T, T, F, F, T, 'Link-local'],
    ['172.16.0.0/12', 'Private-Use', 'RFC 1918', T, T, T, F, F, 'Private'],
    ['192.0.0.0/24', 'IETF Protocol Assignments', 'RFC 6890, Sec. 2.1', F, F, F, F, F, 'Protocol assignment'],
    ['192.0.0.0/29', 'IPv4 Service Continuity Prefix', 'RFC 7335', T, T, T, F, F, 'Protocol assignment'],
    ['192.0.0.8/32', 'IPv4 dummy address', 'RFC 7600', T, F, F, F, F, 'Protocol assignment'],
    ['192.0.0.9/32', 'Port Control Protocol Anycast', 'RFC 7723', T, T, T, T, F, 'Protocol assignment'],
    ['192.0.0.10/32', 'Traversal Using Relays around NAT Anycast', 'RFC 8155', T, T, T, T, F, 'Protocol assignment'],
    ['192.0.0.170/32', 'NAT64/DNS64 Discovery', 'RFC 8880; RFC 7050, Sec. 2.2', F, F, F, F, T, 'Protocol assignment'],
    ['192.0.0.171/32', 'NAT64/DNS64 Discovery', 'RFC 8880; RFC 7050, Sec. 2.2', F, F, F, F, T, 'Protocol assignment'],
    ['192.0.2.0/24', 'Documentation (TEST-NET-1)', 'RFC 5737', F, F, F, F, F, 'Documentation'],
    ['192.31.196.0/24', 'AS112-v4', 'RFC 7535', T, T, T, T, F, 'Protocol assignment'],
    ['192.52.193.0/24', 'AMT', 'RFC 7450', T, T, T, T, F, 'Protocol assignment'],
    ['192.88.99.0/24', 'Deprecated (6to4 Relay Anycast)', 'RFC 7526', NB, NB, NB, NB, NB, 'Deprecated'],
    ['192.88.99.2/32', '6a44-relay anycast address', 'RFC 6751', T, T, T, F, F, 'Protocol assignment'],
    ['192.168.0.0/16', 'Private-Use', 'RFC 1918', T, T, T, F, F, 'Private'],
    ['192.175.48.0/24', 'Direct Delegation AS112 Service', 'RFC 7534', T, T, T, T, F, 'Protocol assignment'],
    ['198.18.0.0/15', 'Benchmarking', 'RFC 2544', T, T, T, F, F, 'Benchmarking'],
    ['198.51.100.0/24', 'Documentation (TEST-NET-2)', 'RFC 5737', F, F, F, F, F, 'Documentation'],
    ['203.0.113.0/24', 'Documentation (TEST-NET-3)', 'RFC 5737', F, F, F, F, F, 'Documentation'],
    ['240.0.0.0/4', 'Reserved', 'RFC 1112, Sec. 4', F, F, F, F, T, 'Reserved (Class E)'],
    ['255.255.255.255/32', 'Limited Broadcast', 'RFC 8190; RFC 919, Sec. 7', F, T, F, F, T, 'Limited broadcast']
  ];
  var V6REG = [
    ['::1/128', 'Loopback Address', 'RFC 4291', F, F, F, F, T, 'Loopback'],
    ['::/128', 'Unspecified Address', 'RFC 4291', T, F, F, F, T, 'Unspecified'],
    ['::ffff:0:0/96', 'IPv4-mapped Address', 'RFC 4291', F, F, F, F, T, 'IPv4-mapped'],
    ['64:ff9b::/96', 'IPv4-IPv6 Translat.', 'RFC 6052', T, T, T, T, F, 'Translation'],
    ['64:ff9b:1::/48', 'IPv4-IPv6 Translat.', 'RFC 8215', T, T, T, F, F, 'Translation'],
    ['100::/64', 'Discard-Only Address Block', 'RFC 6666', T, T, T, F, F, 'Discard-only'],
    ['100:0:0:1::/64', 'Dummy IPv6 Prefix', 'RFC 9780', T, F, F, F, F, 'Protocol assignment'],
    ['2001::/23', 'IETF Protocol Assignments', 'RFC 2928', F, F, F, F, F, 'Protocol assignment'],
    ['2001::/32', 'TEREDO', 'RFC 4380; RFC 8190', T, T, T, NA, F, 'Teredo'],
    ['2001:1::1/128', 'Port Control Protocol Anycast', 'RFC 7723', T, T, T, T, F, 'Protocol assignment'],
    ['2001:1::2/128', 'Traversal Using Relays around NAT Anycast', 'RFC 8155', T, T, T, T, F, 'Protocol assignment'],
    ['2001:1::3/128', 'DNS-SD Service Registration Protocol Anycast', 'RFC 9665', T, T, T, T, F, 'Protocol assignment'],
    ['2001:2::/48', 'Benchmarking', 'RFC 5180; RFC Errata 1752', T, T, T, F, F, 'Benchmarking'],
    ['2001:3::/32', 'AMT', 'RFC 7450', T, T, T, T, F, 'Protocol assignment'],
    ['2001:4:112::/48', 'AS112-v6', 'RFC 7535', T, T, T, T, F, 'Protocol assignment'],
    ['2001:10::/28', 'Deprecated (previously ORCHID)', 'RFC 4843', NB, NB, NB, NB, NB, 'Deprecated'],
    ['2001:20::/28', 'ORCHIDv2', 'RFC 7343', T, T, T, T, F, 'Protocol assignment'],
    ['2001:30::/28', 'Drone Remote ID Protocol Entity Tags (DETs) Prefix', 'RFC 9374', T, T, T, T, F, 'Protocol assignment'],
    ['2001:db8::/32', 'Documentation', 'RFC 3849', F, F, F, F, F, 'Documentation'],
    ['2002::/16', '6to4', 'RFC 3056', T, T, T, NA, F, '6to4'],
    ['2620:4f:8000::/48', 'Direct Delegation AS112 Service', 'RFC 7534', T, T, T, T, F, 'Protocol assignment'],
    ['3fff::/20', 'Documentation', 'RFC 9637', F, F, F, F, F, 'Documentation'],
    ['5f00::/16', 'Segment Routing (SRv6) SIDs', 'RFC 9602', T, T, T, F, F, 'Protocol assignment'],
    ['fc00::/7', 'Unique-Local', 'RFC 4193; RFC 8190', T, T, T, F, F, 'Unique local'],
    ['fe80::/10', 'Link-Local Unicast', 'RFC 4291', T, T, F, F, T, 'Link-local']
  ];
  function compile(list, v) {
    return list.map(function (r) {
      var c = parseCidr(r[0]);
      if (!c.ok) throw new Error('bad registry row ' + r[0]);
      return { block: r[0], version: v, network: c.value & maskOf(v, c.prefix), prefix: c.prefix, name: r[1], rfc: r[2], src: r[3], dst: r[4], fwd: r[5], glob: r[6], rbp: r[7], category: r[8] };
    });
  }
  var REG4 = compile(V4REG, 4), REG6 = compile(V6REG, 6);
  function regMatches(v, val) {
    var reg = v === 4 ? REG4 : REG6, hits = reg.filter(function (e) { return (val & maskOf(v, e.prefix)) === e.network; });
    hits.sort(function (a, b) { return b.prefix - a.prefix; });
    return hits;
  }
  function mcastV4(val) {
    var o1 = Number(val >> 24n), o2 = Number((val >> 16n) & 255n);
    if ((val >> 8n) === 0xE00000n) return 'Local network control block (224.0.0.0/24): not forwarded by routers';
    if ((val >> 8n) === 0xE00001n) return 'Internetwork control block (224.0.1.0/24)';
    if (o1 === 232) return 'Source-specific multicast (232.0.0.0/8)';
    if (o1 === 233) return 'GLOP addressing (233.0.0.0/8)';
    if (o1 === 239) return 'Administratively scoped (239.0.0.0/8): private multicast, RFC 2365';
    return 'Multicast (224.0.0.0/4)';
  }
  var SCOPES = { 1: 'interface-local', 2: 'link-local', 3: 'realm-local', 4: 'admin-local', 5: 'site-local', 8: 'organization-local', 14: 'global' };
  /* classify one address. Returns {version, address, category, name, block, rfc, flags{}, extra[], legacy, specific[]} */
  function classify(v, val) {
    var hits = regMatches(v, val), r = { version: v, value: val, address: fmtIP(v, val), registry: REGISTRY_DATE, extra: [] };
    if (v === 4) { r.legacy = legacyClass(val); }
    var top = hits[0] || null;
    if (top) {
      r.entry = top; r.category = top.category; r.name = top.name; r.block = top.block; r.rfc = top.rfc;
      r.flags = { source: top.src, destination: top.dst, forwardable: top.fwd, global: top.glob, reserved: top.rbp };
      r.parents = hits.slice(1);
    }
    if (v === 4 && (val >> 28n) === 14n) {
      r.category = 'Multicast'; r.name = 'Multicast'; r.block = '224.0.0.0/4'; r.rfc = 'RFC 5771'; r.flags = null; r.extra.push(mcastV4(val));
    } else if (v === 6 && (val >> 120n) === 255n) {
      var sc = Number((val >> 112n) & 15n), fl = Number((val >> 116n) & 15n);
      r.category = 'Multicast'; r.name = 'Multicast'; r.block = 'ff00::/8'; r.rfc = 'RFC 4291, Sec. 2.7'; r.flags = null;
      r.extra.push('Scope: ' + (SCOPES[sc] || ('scope value ' + sc)) + (fl & 1 ? '; transient (dynamically assigned) group' : '; permanently assigned group'));
    } else if (!top) {
      if (v === 4) { r.category = 'Public (not special-purpose)'; r.name = 'Not in any IANA special-purpose block'; r.flags = null; }
      else if ((val >> 125n) === 1n) { r.category = 'Global unicast'; r.name = 'Global Unicast (2000::/3)'; r.block = '2000::/3'; r.rfc = 'RFC 4291; IANA IPv6 address space'; r.flags = null; }
      else { r.category = 'Reserved by IETF (unassigned)'; r.name = 'Outside 2000::/3 and not a listed special-purpose block'; r.flags = null; }
    }
    if (v === 6 && top && top.category === 'IPv4-mapped') { r.extra.push('Embeds IPv4 address ' + fmtV4(val & 0xffffffffn)); }
    if (v === 6 && top && top.category === 'Translation' && top.prefix === 96) { r.extra.push('Embeds IPv4 address ' + fmtV4(val & 0xffffffffn)); }
    if (v === 6 && top && top.category === '6to4') { r.extra.push('Embeds IPv4 address ' + fmtV4((val >> 80n) & 0xffffffffn)); }
    return r;
  }
  /* classify a whole block: does it sit inside one special block, contain several, or none? */
  function classifyBlock(v, net, p) {
    var a = classify(v, net), b = classify(v, net | wildOf(v, p));
    var reg = v === 4 ? REG4 : REG6, inside = reg.filter(function (e) { return e.prefix > p && (e.network & maskOf(v, p)) === net; });
    var multi = a.block !== b.block || inside.length > 0;
    return { first: a, last: b, spans: multi, inside: inside };
  }

  return {
    REGISTRY_DATE: REGISTRY_DATE, REG4: REG4, REG6: REG6,
    nbits: nbits, maskOf: maskOf, wildOf: wildOf, sizeOf: sizeOf, full: full,
    parseV4: parseV4, parseV6: parseV6, parseIP: parseIP, parseCidr: parseCidr, parseMask: parseMask, maskToPrefix: maskToPrefix, wildcardToPrefix: wildcardToPrefix,
    fmtV4: fmtV4, fmtV6: fmtV6, expandV6: expandV6, fmtIP: fmtIP, binStr: binStr, commas: commas, pow2: pow2, sci: sci, ptr: ptr, groups6: groups6,
    prefixToMask: prefixToMask, legacyClass: legacyClass, v4Info: v4Info, v6Info: v6Info, info: info, v4Table: v4Table,
    overlaps: overlaps, contains: contains, rangeToCidr: rangeToCidr, aggregate: aggregate, coverBlock: coverBlock, relation: relation, splitBlocks: splitBlocks, blockFor: blockFor, vlsm: vlsm,
    classify: classify, classifyBlock: classifyBlock
  };
});
