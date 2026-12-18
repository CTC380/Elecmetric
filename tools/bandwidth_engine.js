/* Elecmetric Bandwidth, Data Transfer & Network Performance: shared exact engine.
   Mode 01 (Data Unit Converter) uses convert()/table(); later modes extend this file.
   Every unit is stored as an exact whole number of bits (data quantity) or bit/s (data rate), and every value is an exact
   rational number (BigInt numerator / denominator). Nothing is rounded until display (formatQ), and nothing is a float.
   SI prefixes (k, M, G, T, P, E = powers of 1000) and IEC binary prefixes (Ki, Mi, Gi, Ti, Pi, Ei = powers of 1024) are separate
   units and are never treated as equal. Symbols are case-sensitive: b = bit, B = byte.
   References: NIST binary prefixes, IEC 80000-13, RFC 6349 (for later modes). UMD: works in the browser and in Node. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.BandwidthEngine = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var SI = ['', 'k', 'M', 'G', 'T', 'P', 'E'], IEC = ['', 'Ki', 'Mi', 'Gi', 'Ti', 'Pi', 'Ei'];
  var P10 = function (n) { return 10n ** BigInt(n); }, P2 = function (n) { return 1n << BigInt(n); };
  var UNITS = [], BY = {};

  function add(u) { UNITS.push(u); BY[u.id] = u; }
  function build() {
    // data quantities: bit and byte, SI and IEC. Bit counts: bit = 1, byte = 8.
    SI.forEach(function (p, i) {
      if (i <= 4) add({ id: p + 'bit', sym: p + 'bit', name: SIname(p) + 'bit', cat: 'qty', fam: p ? 'si' : 'base', unit: 'bit', factor: P10(3 * i), alias: [] });
    });
    SI.forEach(function (p, i) {
      if (i <= 6) add({ id: p + 'B', sym: p + 'B', name: SIname(p) + 'byte', cat: 'qty', fam: p ? 'si' : 'base', unit: 'byte', factor: 8n * P10(3 * i), alias: [] });
    });
    IEC.forEach(function (p, i) {
      if (i >= 1 && i <= 4) add({ id: p + 'bit', sym: p + 'bit', name: IECname(p) + 'bit', cat: 'qty', fam: 'iec', unit: 'bit', factor: P2(10 * i), alias: [] });
    });
    IEC.forEach(function (p, i) {
      if (i >= 1 && i <= 6) add({ id: p + 'B', sym: p + 'B', name: IECname(p) + 'byte', cat: 'qty', fam: 'iec', unit: 'byte', factor: 8n * P2(10 * i), alias: [] });
    });
    // data rates: bit/s and byte/s, SI and IEC
    SI.forEach(function (p, i) {
      if (i <= 5) add({ id: p + 'bit/s', sym: p + 'bit/s', name: SIname(p) + 'bit per second', cat: 'rate', fam: p ? 'si' : 'base', unit: 'bit', factor: P10(3 * i), alias: [] });
    });
    SI.forEach(function (p, i) {
      if (i <= 5) add({ id: p + 'B/s', sym: p + 'B/s', name: SIname(p) + 'byte per second', cat: 'rate', fam: p ? 'si' : 'base', unit: 'byte', factor: 8n * P10(3 * i), alias: [] });
    });
    IEC.forEach(function (p, i) {
      if (i >= 1 && i <= 4) add({ id: p + 'bit/s', sym: p + 'bit/s', name: IECname(p) + 'bit per second', cat: 'rate', fam: 'iec', unit: 'bit', factor: P2(10 * i), alias: [] });
    });
    IEC.forEach(function (p, i) {
      if (i >= 1 && i <= 4) add({ id: p + 'B/s', sym: p + 'B/s', name: IECname(p) + 'byte per second', cat: 'rate', fam: 'iec', unit: 'byte', factor: 8n * P2(10 * i), alias: [] });
    });
    // common network shorthand for the label only (bps = bit/s, Bps = byte/s). 'kbps' is the usual lower-case k.
    UNITS.forEach(function (u) {
      if (u.cat === 'rate' && u.unit === 'bit') u.short = u.sym.replace('bit/s', 'bps');
      if (u.cat === 'rate' && u.unit === 'byte') u.short = u.sym.replace('B/s', 'Bps');
    });
  }
  function SIname(p) { return { '': '', k: 'kilo', M: 'mega', G: 'giga', T: 'tera', P: 'peta', E: 'exa' }[p]; }
  function IECname(p) { return { Ki: 'kibi', Mi: 'mebi', Gi: 'gibi', Ti: 'tebi', Pi: 'pebi', Ei: 'exbi' }[p]; }
  build();

  /* ---------- exact decimal parsing ---------- */
  function gcd(a, b) { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) { var t = a % b; a = b; b = t; } return a; }
  function norm(n, d) { if (d < 0n) { n = -n; d = -d; } var g = gcd(n, d) || 1n; return { n: n / g, d: d / g }; }
  function mul(a, b) { return norm(a.n * b.n, a.d * b.d); }
  function div(a, b) { return norm(a.n * b.d, a.d * b.n); }
  function sub(a, b) { return norm(a.n * b.d - b.n * a.d, a.d * b.d); }
  function addQ(a, b) { return norm(a.n * b.d + b.n * a.d, a.d * b.d); }
  function cmp(a, b) { var l = a.n * b.d, r = b.n * a.d; return l < r ? -1 : l > r ? 1 : 0; }
  function isZero(a) { return a.n === 0n; }
  function eq(a, b) { return a.n === b.n && a.d === b.d; }
  function fromInt(i) { return { n: BigInt(i), d: 1n }; }

  var MAXLEN = 400;
  function parseDecimal(raw) {
    var s = String(raw == null ? '' : raw).replace(/[\s_\u2009\u00a0]/g, '');
    if (s === '') return { ok: false, error: 'Enter a value.' };
    if (s.length > MAXLEN) return { ok: false, error: 'That number is too long (limit ' + MAXLEN + ' characters).' };
    if (/,/.test(s)) {
      if (/^[+-]?\d{1,3}(,\d{3})+(\.\d+)?([eE][+-]?\d+)?$/.test(s)) s = s.replace(/,/g, '');
      else return { ok: false, error: 'Use a full stop for the decimal point. Commas are accepted only as thousands separators, as in 1,000,000.' };
    }
    var m = /^([+-]?)(\d*)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/.exec(s);
    if (!m || (m[2] === '' && (m[3] === undefined || m[3] === ''))) return { ok: false, error: 'That is not a number. Use digits, one decimal point and an optional exponent such as 1.5e3.' };
    if (m[1] === '-') return { ok: false, error: 'A data quantity or data rate cannot be negative.' };
    var ip = m[2] || '', fp = m[3] || '', ex = m[4] ? parseInt(m[4], 10) : 0;
    if (Math.abs(ex) > 300) return { ok: false, error: 'The exponent is out of range (limit \u00b1300).' };
    var digits = BigInt((ip + fp) || '0'), scale = ex - fp.length;
    return { ok: true, q: scale >= 0 ? norm(digits * P10(scale), 1n) : norm(digits, P10(-scale)) };
  }

  /* ---------- exact rational to text ---------- */
  function cmpPow(q, e) { // sign of q - 10^e
    var l = q.n * (e < 0 ? P10(-e) : 1n), r = q.d * (e > 0 ? P10(e) : 1n);
    return l < r ? -1 : l > r ? 1 : 0;
  }
  // sig significant digits, round half up on the exact value. Returns {digits, exp10, exact}: value = digits * 10^exp10 (digits has exactly sig digits)
  function sigRound(q, sig) {
    if (q.n === 0n) return { zero: true, exact: true };
    var e = q.n.toString().length - q.d.toString().length;
    while (cmpPow(q, e) < 0) e--;
    while (cmpPow(q, e + 1) >= 0) e++;
    var sh = sig - 1 - e, num = q.n * (sh > 0 ? P10(sh) : 1n), den = q.d * (sh < 0 ? P10(-sh) : 1n);
    var N = num / den, rem = num % den, exact = rem === 0n;
    if (rem * 2n >= den) N += 1n;
    if (N.toString().length > sig) { N = N / 10n; e++; sh--; }
    return { digits: N.toString(), exp10: -sh, exact: exact, e: e };
  }
  function group(ip) { return ip.length > 4 ? ip.replace(/\B(?=(\d{3})+(?!\d))/g, ',') : ip; }
  // formatQ(q, sig, opts) -> {plain, shown, exact, sci}. plain has no grouping and is safe to copy.
  function formatQ(q, sig, opts) {
    opts = opts || {}; sig = sig || 10;
    var r = sigRound(q, sig);
    if (r.zero) return { plain: '0', shown: '0', exact: true, sci: false };
    var d = r.digits, x = r.exp10, plain, sci = false;
    if (r.e >= 21 || r.e < -9) {
      sci = true; var mant = d.replace(/0+$/, '') || '0';
      plain = mant[0] + (mant.length > 1 ? '.' + mant.slice(1) : '') + 'e' + (r.e >= 0 ? '+' : '') + r.e;
      return { plain: plain, shown: plain.replace(/e\+?(-?\d+)/, ' \u00d7 10^$1'), exact: r.exact, sci: true };
    }
    if (x >= 0) plain = d + '0'.repeat(x);
    else {
      var k = -x; if (d.length <= k) d = '0'.repeat(k - d.length + 1) + d;
      plain = d.slice(0, d.length - k) + '.' + d.slice(d.length - k);
      plain = plain.replace(/0+$/, '').replace(/\.$/, '');
    }
    var parts = plain.split('.');
    return { plain: plain, shown: group(parts[0]) + (parts[1] ? '.' + parts[1] : ''), exact: r.exact, sci: false };
  }

  /* ---------- conversion ---------- */
  function unit(id) { return BY[id] || null; }
  function convertQ(q, from, to) { return mul(q, div(fromInt(from.factor), fromInt(to.factor))); }
  function convert(valueStr, fromId, toId) {
    var f = unit(fromId), t = unit(toId);
    if (!f || !t) return { ok: false, error: 'Choose a unit.' };
    var p = parseDecimal(valueStr);
    if (!p.ok) return p;
    if (f.cat !== t.cat) {
      return { ok: false, error: f.cat === 'qty'
        ? 'A data quantity (' + f.sym + ') cannot be converted to a data rate (' + t.sym + ') without a time. Use the Download & Upload Time calculator (Mode 02), or Monthly Hosting Bandwidth (Mode 04) to relate a quantity, a time and a rate.'
        : 'A data rate (' + f.sym + ') cannot be converted to a data quantity (' + t.sym + ') without a time. Use the Download & Upload Time calculator (Mode 02).' };
    }
    var out = convertQ(p.q, f, t), back = convertQ(out, t, f);
    var viaBase = f.cat === 'qty' ? 'byte' : 'B/s';
    // independent second route: go through the byte (or byte/s) instead of straight to the target
    var baseF = f.cat === 'qty' ? BY['B'] : BY['B/s'];
    var route2 = convertQ(convertQ(p.q, f, baseF), baseF, t);
    return { ok: true, input: p.q, from: f, to: t, out: out, back: back, roundTrip: eq(back, p.q), route2: eq(route2, out), viaBase: viaBase,
      familyMix: f.fam !== t.fam && f.fam !== 'base' && t.fam !== 'base',
      ratio: div(fromInt(f.factor), fromInt(t.factor)) };
  }
  // all units of the same category, for the table
  function table(q, fromId) {
    var f = unit(fromId); if (!f) return [];
    return UNITS.filter(function (u) { return u.cat === f.cat; }).map(function (u) { return { unit: u, q: convertQ(q, f, u) }; });
  }
  // percentage by which the binary unit exceeds the SI unit of the same prefix, e.g. GiB vs GB = 7.3741824
  function binaryExcessPercent(siId, iecId) {
    var a = unit(siId), b = unit(iecId); if (!a || !b) return null;
    return mul(sub(div(fromInt(b.factor), fromInt(a.factor)), fromInt(1)), fromInt(100));
  }
  // the SI unit with the same prefix letter and base, e.g. GiB -> GB, Kibit/s -> kbit/s (null for non-IEC units)
  function siTwin(iecId) {
    var m = /^([KMGTPE])i(.+)$/.exec(iecId); if (!m) return null;
    return BY[(m[1] === 'K' ? 'k' : m[1]) + m[2]] || null;
  }
  function unitsOf(cat) { return UNITS.filter(function (u) { return u.cat === cat; }); }


  /* ---------- transfer time (Mode 02) ---------- */
  // Rate or percentage that must be greater than zero (a zero rate means the transfer never finishes).
  function parsePositive(raw, what) {
    var p = parseDecimal(raw); if (!p.ok) return p;
    if (isZero(p.q)) return { ok: false, error: what + ' must be greater than zero.' };
    return p;
  }
  function parseEfficiency(raw) {
    var p = parsePositive(raw, 'Efficiency'); if (!p.ok) return p;
    if (p.q.n > 100n * p.q.d) return { ok: false, error: 'Efficiency cannot be more than 100%. A link cannot carry more useful data than its full rate.' };
    return { ok: true, q: p.q, frac: div(p.q, fromInt(100)) };
  }
  // T = S x 8 / R, with S already in bits (so no x 8 here), R in bit/s, eff as a fraction of 1. Returns exact seconds.
  function transferSeconds(bitsQ, rateBps, effFrac) { return div(bitsQ, mul(rateBps, effFrac || fromInt(1))); }
  function toBits(q, unitObj) { return mul(q, fromInt(unitObj.factor)); }
  // Duration text from exact seconds: days, hours, minutes and seconds, rounded to the millisecond (half up).
  function formatDuration(sec) {
    if (isZero(sec)) return { text: '0 s', ms: 0n };
    var ms = (sec.n * 2000n + sec.d) / (sec.d * 2n); // round half up of sec*1000
    if (ms === 0n) return { text: 'less than 1 ms', ms: 0n };
    var d = ms / 86400000n, r = ms % 86400000n, h = r / 3600000n; r %= 3600000n; var m = r / 60000n; r %= 60000n;
    var whole = r / 1000n, frac = r % 1000n, sx = whole.toString() + (frac ? '.' + ('00' + frac).slice(-3).replace(/0+$/, '') : '');
    var parts = [];
    if (d) parts.push(d + ' d'); if (d || h) parts.push(h + ' h'); if (d || h || m) parts.push(m + ' min');
    if (sx !== '0' || !parts.length) parts.push(sx + ' s');
    return { text: parts.join(' '), ms: ms };
  }


  /* ---------- website traffic (Mode 03) ---------- */
  // o: {min, max, minExcl}; values are plain numbers (e.g. percent 0..100). Returns {ok, q} or {ok:false, error}.
  function parseBounded(raw, name, o) {
    var p = parseDecimal(raw); if (!p.ok) return p;
    var lo = fromInt(o.min), hi = fromInt(o.max);
    if (cmp(p.q, lo) < 0 || (o.minExcl && cmp(p.q, lo) === 0)) return { ok: false, error: name + ' must be ' + (o.minExcl ? 'greater than ' : 'at least ') + o.min + '.' };
    if (cmp(p.q, hi) > 0) return { ok: false, error: name + ' cannot be more than ' + o.max + '.' };
    return p;
  }
  // All inputs exact rationals. pv page views per period, sizeBits transferred bits per page view (cached resources already excluded by the user),
  // cache = fraction of that size saved by browser caching, mediaBits extra per view, bots/growth as fractions added, factor F, hit = CDN hit fraction, days = billing period.
  function websiteTraffic(i) {
    var one = fromInt(1), perView = add_(mul(i.sizeBits, sub(one, i.cache)), i.mediaBits);
    var human = mul(i.pv, perView), withBots = mul(human, add_(one, i.bots)), withGrowth = mul(withBots, add_(one, i.growth)), total = mul(withGrowth, i.factor);
    var origin = mul(total, sub(one, i.hit)), cdn = sub(total, origin), secs = mul(i.days, fromInt(86400));
    return { perView: perView, human: human, withBots: withBots, withGrowth: withGrowth, total: total, origin: origin, cdn: cdn, secs: secs, avg: div(total, secs), avgOrigin: div(origin, secs),
      daily: div(total, i.days) };
  }
  function add_(a, b) { return norm(a.n * b.d + b.n * a.d, a.d * b.d); }
  // largest SI byte unit (B..EB) in which the value is at least 1 (falls back to B)
  function bestByteUnit(bits) {
    var best = BY['B'], ids = ['B', 'kB', 'MB', 'GB', 'TB', 'PB', 'EB'];
    ids.forEach(function (id) { if (cmp(bits, fromInt(BY[id].factor)) >= 0) best = BY[id]; });
    return best;
  }


  /* ---------- monthly hosting bandwidth (Mode 04): R = S x 8 / T ---------- */
  function periodSeconds(days) { return mul(days, fromInt(86400)); }
  function averageRate(bits, days) { return div(bits, periodSeconds(days)); }       // bit/s, S already in bits
  function dataForRate(rateBps, days) { return mul(rateBps, periodSeconds(days)); } // bits


  /* ---------- throughput, goodput, bottleneck (Mode 05) ---------- */
  var TIMEUNITS = [{ id: 'ms', name: 'milliseconds', sec: { n: 1n, d: 1000n } }, { id: 's', name: 'seconds', sec: { n: 1n, d: 1n } }, { id: 'min', name: 'minutes', sec: { n: 60n, d: 1n } },
    { id: 'h', name: 'hours', sec: { n: 3600n, d: 1n } }, { id: 'd', name: 'days', sec: { n: 86400n, d: 1n } }];
  function toSeconds(q, id) { var u = TIMEUNITS.filter(function (x) { return x.id === id; })[0]; return u ? mul(q, u.sec) : null; }
  function throughput(bits, secs) { return div(bits, secs); }                         // bit/s = bits / seconds
  function minQ(list) { return list.reduce(function (a, b) { return cmp(b, a) < 0 ? b : a; }); }  // bottleneck = smallest capacity on the path


  /* ---------- utilization (Mode 06): used / capacity ---------- */
  function utilization(used, cap) { return div(used, cap); }              // fraction of the link in use (1 = 100%)
  function growthFactor(cap, used) { return isZero(used) ? null : div(cap, used); } // traffic can grow by this factor before reaching 100%; null when nothing is used


  /* ---------- video streaming and stream groups (Mode 07) ---------- */
  function parseCount(raw, name, max) {
    var p = parseDecimal(raw); if (!p.ok) return p;
    if (p.q.d !== 1n) return { ok: false, error: name + ' must be a whole number.' };
    if (p.q.n > BigInt(max)) return { ok: false, error: name + ' cannot be more than ' + max + '.' };
    return p;
  }
  // groups: [{n, videoBps, audioBps}] (rationals). overhead and margin are fractions (0.1 = 10%).
  function streamBudget(groups, overhead, margin) {
    var one = fromInt(1), streams = fromInt(0), payload = fromInt(0), per = [];
    groups.forEach(function (g) {
      var each = addQ(g.videoBps, g.audioBps), tot = mul(fromInt(g.n), each);
      streams = addQ(streams, fromInt(g.n)); payload = addQ(payload, tot); per.push({ each: each, total: tot });
    });
    var withOverhead = mul(payload, addQ(one, overhead)), required = mul(withOverhead, addQ(one, margin));
    return { streams: streams, payload: payload, withOverhead: withOverhead, required: required, per: per };
  }
  // smallest value in list (ascending bit/s) that is at least need, or null
  function smallestAtLeast(need, list) { for (var i = 0; i < list.length; i++) if (cmp(list[i], need) >= 0) return list[i]; return null; }


  /* ---------- network capacity planner (Mode 08) ---------- */
  // Average rate (bit/s) of one traffic source. All values exact rationals.
  //  user: n devices/users, act = fraction active at once, rate = bit/s per active one
  //  poll: n devices, msgs per cycle, sizeBytes per message, cycleSec; optional events per hour and eventBytes
  //  flow: n constant flows, rate = bit/s each (a multicast flow counts once per link that carries it)
  function sourceAverage(k, o) {
    if (k === 'user') return mul(mul(fromInt(o.n), o.act), o.rate);
    if (k === 'flow') return mul(fromInt(o.n), o.rate);
    var pollBits = div(mul(mul(fromInt(o.n), o.msgs), mul(o.sizeBytes, fromInt(8))), o.cycleSec);
    var evBits = o.eventsPerHour ? div(mul(mul(fromInt(o.n), o.eventsPerHour), mul(o.eventBytes, fromInt(8))), fromInt(3600)) : fromInt(0);
    return addQ(pollBits, evBits);
  }
  // sources: [{avg, peakMult}] ; overhead, spare as fractions. peak = sum(avg x peakMult): every source is assumed to peak together (conservative).
  function planTotals(sources, overhead, spare) {
    var one = fromInt(1), avg = fromInt(0), peak = fromInt(0), per = [];
    sources.forEach(function (x) { var pk = mul(x.avg, x.peakMult); avg = addQ(avg, x.avg); peak = addQ(peak, pk); per.push({ avg: x.avg, peak: pk }); });
    var f = addQ(one, overhead), avgOver = mul(avg, f), peakOver = mul(peak, f);
    return { avg: avg, peak: peak, avgOver: avgOver, peakOver: peakOver, required: mul(peakOver, addQ(one, spare)), per: per };
  }


  /* ---------- bandwidth-delay product (Mode 09): BDP = bandwidth x RTT ---------- */
  function bdp(rateBps, rttSec) { return mul(rateBps, rttSec); }                 // bits in flight
  function windowRate(windowBits, rttSec) { return div(windowBits, rttSec); }     // bit/s a window can sustain: W / RTT
  function ceilQ(q) { return (q.n + q.d - 1n) / q.d; }                            // smallest whole number >= q (q >= 0)
  function floorQ(q) { return q.n / q.d; }
  var TCP_WINDOW_NO_SCALING = 65535n;       // bytes: 16-bit receive window field without window scaling
  var TCP_WINDOW_MAX_SCALED = 1073725440n;  // bytes: 65535 x 2^14, the largest scaled window (RFC 7323)


  /* ---------- protocol overhead (Mode 10): fixed, standard header sizes in bytes ---------- */
  var PROTO = { ETH_HEADER: 14n, ETH_FCS: 4n, ETH_PREAMBLE_SFD: 8n, ETH_IFG: 12n, ETH_MIN_FRAME: 64n, VLAN_TAG: 4n, IPV4: 20n, IPV6: 40n, TCP: 20n, UDP: 8n, TCP_OPTIONS_MAX: 40n };
  // o: {payload (BigInt bytes), eth (bool), vlan (bool), preamble (bool, counts preamble+SFD+IFG as link time), l3: 'none'|'v4'|'v6', l4: 'none'|'tcp'|'udp', tcpOpt (BigInt), xh (extra header BigInt), xt (extra trailer BigInt)}
  // Ethernet frames shorter than the 64-byte minimum (header + data + FCS) are padded. IPv4 header options, tunnelling, encryption and Wi-Fi framing are not included unless entered as extra bytes.
  function frameBreakdown(o) {
    var eth = !!o.eth, l3 = o.l3 === 'v4' ? PROTO.IPV4 : o.l3 === 'v6' ? PROTO.IPV6 : 0n, l4 = o.l4 === 'tcp' ? PROTO.TCP + (o.tcpOpt || 0n) : o.l4 === 'udp' ? PROTO.UDP : 0n;
    var hdr = eth ? PROTO.ETH_HEADER : 0n, vlan = eth && o.vlan ? PROTO.VLAN_TAG : 0n, fcs = eth ? PROTO.ETH_FCS : 0n, xh = o.xh || 0n, xt = o.xt || 0n;
    var noPad = hdr + vlan + l3 + l4 + xh + o.payload + xt + fcs, pad = eth && noPad < PROTO.ETH_MIN_FRAME ? PROTO.ETH_MIN_FRAME - noPad : 0n, frame = noPad + pad;
    var pre = eth && o.preamble ? PROTO.ETH_PREAMBLE_SFD : 0n, ifg = eth && o.preamble ? PROTO.ETH_IFG : 0n, wire = frame + pre + ifg;
    return { pre: pre, hdr: hdr, vlan: vlan, l3: l3, l4: l4, xh: xh, payload: o.payload, xt: xt, pad: pad, fcs: fcs, ifg: ifg, frame: frame, wire: wire, overhead: wire - o.payload,
      efficiency: norm(o.payload, wire), frameEfficiency: norm(o.payload, frame) };
  }
  // largest payload that fits one packet at the given MTU (Ethernet payload limit): MTU - L3 - L4 - extras
  function maxPayload(o, mtu) {
    var l3 = o.l3 === 'v4' ? PROTO.IPV4 : o.l3 === 'v6' ? PROTO.IPV6 : 0n, l4 = o.l4 === 'tcp' ? PROTO.TCP + (o.tcpOpt || 0n) : o.l4 === 'udp' ? PROTO.UDP : 0n;
    return mtu - l3 - l4 - (o.xh || 0n) - (o.xt || 0n);
  }
  // bulk transfer of dataBytes in full packets of maxPay bytes plus one smaller last packet
  function bulkTransfer(o, dataBytes, maxPay) {
    var full = dataBytes / maxPay, rem = dataBytes % maxPay, base = {}; for (var k in o) base[k] = o[k];
    base.payload = maxPay; var f = frameBreakdown(base), last = null, wire = full * f.wire;
    if (rem > 0n) { base.payload = rem; last = frameBreakdown(base); wire += last.wire; }
    return { full: full, rem: rem, packets: full + (rem > 0n ? 1n : 0n), fullFrame: f, last: last, wire: wire, overhead: wire - dataBytes, efficiency: dataBytes === 0n ? null : norm(dataBytes, wire) };
  }

  return { PROTO: PROTO, frameBreakdown: frameBreakdown, maxPayload: maxPayload, bulkTransfer: bulkTransfer, bdp: bdp, windowRate: windowRate, ceilQ: ceilQ, floorQ: floorQ, TCP_WINDOW_NO_SCALING: TCP_WINDOW_NO_SCALING, TCP_WINDOW_MAX_SCALED: TCP_WINDOW_MAX_SCALED, sourceAverage: sourceAverage, planTotals: planTotals, parseCount: parseCount, streamBudget: streamBudget, smallestAtLeast: smallestAtLeast, utilization: utilization, growthFactor: growthFactor, TIMEUNITS: TIMEUNITS, toSeconds: toSeconds, throughput: throughput, minQ: minQ, periodSeconds: periodSeconds, averageRate: averageRate, dataForRate: dataForRate, parseBounded: parseBounded, websiteTraffic: websiteTraffic, bestByteUnit: bestByteUnit, addQ: addQ, cmp: cmp, parsePositive: parsePositive, parseEfficiency: parseEfficiency, transferSeconds: transferSeconds, toBits: toBits, formatDuration: formatDuration, UNITS: UNITS, unit: unit, unitsOf: unitsOf, parseDecimal: parseDecimal, convert: convert, convertQ: convertQ, table: table,
    formatQ: formatQ, norm: norm, mul: mul, div: div, sub: sub, eq: eq, isZero: isZero, fromInt: fromInt, binaryExcessPercent: binaryExcessPercent, siTwin: siTwin };
});
