/* Elecmetric Dice Roller & Probability Platform: shared engine (global DICE in the browser, module.exports in Node).
   Two separate engines, as the CEO note requires:
     1. RANDOM GENERATION  - Web Crypto getRandomValues + rejection sampling (no modulo bias). Math.random is never used.
     2. PROBABILITY        - exact discrete convolution with BigInt counts (no simulation, no floating-point drift).
   Also here: validated dice-notation parser (2d6+3, 4d6kh3, 4d6dl1, 2d20kh1 ...), keep/drop exact distributions,
   chi-square goodness of fit, and the shared roll-history store used by every dice mode. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else root.DICE = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* ---------- documented limits ---------- */
  var L = {
    MAX_DICE: 1000,            // dice in one group
    MAX_SIDES: 1000000,        // faces on one die
    MIN_SIDES: 2,              // chosen model: a die needs at least two faces (a 1-sided die is not random)
    MAX_MOD: 1000000000,       // |modifier| or constant
    MAX_TERMS: 20,             // terms in one expression
    MAX_EXPR_LEN: 200,
    MAX_EXACT_DICE: 100,       // exact distribution limits (sum of identical dice)
    MAX_EXACT_RANGE: 20000,    // N x S
    MAX_KEEP_DICE: 12,         // exact keep/drop distribution limits
    MAX_KEEP_SIDES: 100,
    MAX_KEEP_RANGE: 500,
    MAX_CONV_WORK: 4000000,    // len1 x len2 for one convolution
    MAX_HISTORY: 100
  };

  /* =====================================================================
     1. RANDOM NUMBER GENERATION
     ===================================================================== */
  var TWO32 = 4294967296, TWO53 = 9007199254740992;

  /* Returns function() -> uniformly distributed unsigned 32-bit integer from crypto.getRandomValues.
     A buffer is refilled 1,024 words at a time (the API allows 65,536 bytes per call). */
  function cryptoSource(cryptoObj) {
    var c = cryptoObj || (typeof globalThis !== 'undefined' && globalThis.crypto && globalThis.crypto.getRandomValues ? globalThis.crypto : null);
    if (!c && typeof require === 'function') { try { c = require('crypto').webcrypto; } catch (e) { c = null; } }
    if (!c || typeof c.getRandomValues !== 'function') throw new Error('The Web Crypto API (crypto.getRandomValues) is not available in this browser.');
    var buf = new Uint32Array(1024), i = 1024;
    return function () { if (i >= 1024) { c.getRandomValues(buf); i = 0; } return buf[i++]; };
  }

  /* Uniform integer in [0, n) for 1 <= n <= 2^53, by rejection sampling.
     Accept only values below the largest multiple of n that fits in the generator range, so every residue is equally likely.
     n <= 2^32 uses one 32-bit word per attempt; larger n uses a 53-bit value built from two words. */
  function randBelow(n, src) {
    if (!(n >= 1) || n > TWO53 || Math.floor(n) !== n) throw new RangeError('randBelow needs a whole number from 1 to 2^53.');
    if (n === 1) return 0;
    var u;
    if (n <= TWO32) {
      var lim = TWO32 - (TWO32 % n);           // multiple of n; values >= lim are rejected
      do { u = src(); } while (u >= lim);
      return u % n;
    }
    var lim53 = Number(BigInt(TWO53) - (BigInt(TWO53) % BigInt(n)));
    do { u = (src() & 0x1FFFFF) * TWO32 + src(); } while (u >= lim53);
    return u % n;
  }
  function acceptLimit(n) { return n <= TWO32 ? TWO32 - (TWO32 % n) : Number(BigInt(TWO53) - (BigInt(TWO53) % BigInt(n))); }
  function rollDie(sides, src) { return randBelow(sides, src) + 1; }

  /* ---------- strict whole-number parsing for form fields ---------- */
  function parseIntStrict(text) {
    var t = String(text == null ? '' : text).trim().replace(/[,_\s]/g, '');
    if (t === '') return { ok: false, empty: true, error: 'Enter a whole number.' };
    if (/^[+-]?\d+\.\d*$|^[+-]?\d*\.\d+$/.test(t)) return { ok: false, error: 'Use a whole number, without a decimal point.' };
    if (!/^[+-]?\d+$/.test(t)) return { ok: false, error: 'Use digits only, for example 6.' };
    if (t.replace(/^[+-]/, '').replace(/^0+/, '').length > 15) return { ok: false, error: 'That number is too large.' };
    return { ok: true, value: parseInt(t, 10) };
  }
  function checkDice(text) {
    var r = parseIntStrict(text); if (!r.ok) return r;
    if (r.value < 1) return { ok: false, error: r.value === 0 ? 'Roll at least 1 die (0 dice is not a roll).' : 'The number of dice cannot be negative.' };
    if (r.value > L.MAX_DICE) return { ok: false, error: 'At most ' + L.MAX_DICE.toLocaleString('en-US') + ' dice can be rolled at once.' };
    return r;
  }
  function checkSides(text) {
    var r = parseIntStrict(text); if (!r.ok) return r;
    if (r.value < 0) return { ok: false, error: 'The number of sides cannot be negative.' };
    if (r.value < L.MIN_SIDES) return { ok: false, error: 'A die needs at least 2 sides (a 1-sided die always shows 1, so it is not random).' };
    if (r.value > L.MAX_SIDES) return { ok: false, error: 'At most ' + L.MAX_SIDES.toLocaleString('en-US') + ' sides per die.' };
    return r;
  }
  function checkModifier(text) {
    var t = String(text == null ? '' : text).trim(); if (t === '') return { ok: true, value: 0 };
    var r = parseIntStrict(t); if (!r.ok) return r;
    if (Math.abs(r.value) > L.MAX_MOD) return { ok: false, error: 'The modifier must be between -' + L.MAX_MOD.toLocaleString('en-US') + ' and ' + L.MAX_MOD.toLocaleString('en-US') + '.' };
    return r;
  }

  /* ---------- rolling plain dice ---------- */
  function rollDice(n, sides, src) {
    var v = new Array(n), i; for (i = 0; i < n; i++) v[i] = randBelow(sides, src) + 1;
    return v;
  }
  function sumOf(v) { var s = 0, i; for (i = 0; i < v.length; i++) s += v[i]; return s; }
  function productOf(v) { var p = 1n, i; for (i = 0; i < v.length; i++) p *= BigInt(v[i]); return p; }

  /* =====================================================================
     2. DICE NOTATION PARSER
     expression = term { ("+" | "-") term }       term = [N] "d" (S | "%") [keep/drop]  |  integer
     keep/drop  = kh[k] | kl[k] | dh[k] | dl[k] | k[k] (same as kh)       d% = d100
     ===================================================================== */
  function perr(msg, pos) { return { ok: false, error: msg, pos: pos == null ? -1 : pos }; }
  function readInt(src, i) { var j = i; while (j < src.length && src.charCodeAt(j) >= 48 && src.charCodeAt(j) <= 57) j++; return { text: src.slice(i, j), end: j }; }

  function parseNotation(input) {
    var raw = String(input == null ? '' : input);
    if (/\d\s+\d/.test(raw)) return perr('A space cannot separate two numbers. Join them (for example 12) or put + or - between them.');
    var src = raw.replace(/\s+/g, '').toLowerCase();
    if (src === '') return perr('Enter a dice expression such as 2d6+3.');
    if (src.length > L.MAX_EXPR_LEN) return perr('The expression is too long (limit ' + L.MAX_EXPR_LEN + ' characters).');
    var i = 0, terms = [], sign = 1, nDice = 0, diceTerms = 0;
    for (;;) {
      var start = i;
      if (src[i] === '+' || src[i] === '-') { sign = src[i] === '-' ? -1 : 1; i++; } else if (terms.length) return perr("Expected + or - before '" + src[i] + "' at position " + (i + 1) + '.', i);
      else sign = 1;
      if (i >= src.length) return perr("The expression ends with '" + src[i - 1] + "'. Add a number or dice group after it.", i);
      var a = readInt(src, i);
      if (a.text.length > 10) return perr('A number in the expression is too large.', i);
      if (src[a.end] === 'd') {
        var n = a.text === '' ? 1 : parseInt(a.text, 10);
        if (n < 1) return perr('A dice group needs at least 1 die (found ' + n + 'd...).', i);
        if (n > L.MAX_DICE) return perr('At most ' + L.MAX_DICE.toLocaleString('en-US') + ' dice per group (found ' + n.toLocaleString('en-US') + ').', i);
        var j = a.end + 1, sides;
        if (src[j] === '%') { sides = 100; j++; } else {
          var b = readInt(src, j);
          if (b.text === '') return perr(j >= src.length ? "Missing number of sides after 'd'." : "The number of sides must be a positive whole number (found '" + src[j] + "').", j);
          if (b.text.length > 10) return perr('The number of sides is too large.', j);
          sides = parseInt(b.text, 10); j = b.end;
        }
        if (sides < L.MIN_SIDES) return perr('A die needs at least 2 sides (found d' + sides + ').', a.end);
        if (sides > L.MAX_SIDES) return perr('At most ' + L.MAX_SIDES.toLocaleString('en-US') + ' sides per die.', a.end);
        var keep = null, m = /^(kh|kl|dh|dl|k)(\d*)/.exec(src.slice(j));
        if (m) {
          var op = m[1] === 'k' ? 'kh' : m[1], cnt = m[2] === '' ? 1 : parseInt(m[2], 10);
          if (m[2].length > 6) return perr('The keep/drop count is too large.', j);
          if ((op === 'kh' || op === 'kl') && (cnt < 1 || cnt > n)) return perr('Keep between 1 and ' + n + ' dice (found ' + m[0] + ' on ' + n + ' dice).', j);
          if ((op === 'dh' || op === 'dl') && (cnt < 1 || cnt > n - 1)) return perr(n === 1 ? 'Cannot drop dice from a single die.' : 'Drop between 1 and ' + (n - 1) + ' dice so at least one remains (found ' + m[0] + ' on ' + n + ' dice).', j);
          keep = { op: op, k: cnt, dir: (op === 'kh' || op === 'dl') ? 'high' : 'low', count: (op === 'kh' || op === 'kl') ? cnt : n - cnt };
          j += m[0].length;
          if (/^(kh|kl|dh|dl|k)\d*/.test(src.slice(j))) return perr('Only one keep/drop modifier is allowed per dice group.', j);
        }
        terms.push({ kind: 'dice', sign: sign, n: n, s: sides, keep: keep, text: src.slice(a.end - a.text.length, j) });
        nDice += n; diceTerms++; i = j;
      } else {
        if (a.text === '') return perr("Unexpected '" + (src[i] || '') + "' at position " + (i + 1) + '. Expected a number or a dice group such as 2d6.', i);
        var val = parseInt(a.text, 10);
        if (val > L.MAX_MOD) return perr('A constant must not exceed ' + L.MAX_MOD.toLocaleString('en-US') + '.', i);
        terms.push({ kind: 'const', sign: sign, value: val, text: a.text }); i = a.end;
      }
      if (terms.length > L.MAX_TERMS) return perr('At most ' + L.MAX_TERMS + ' terms in one expression.', i);
      if (i >= src.length) break;
      if (src[i] !== '+' && src[i] !== '-') {
        if (src[i] === 'd' || src[i] === 'k') return perr("Unexpected '" + src.slice(i, i + 2) + "' at position " + (i + 1) + '. Use kh, kl, dh or dl (for example 4d6kh3 or 4d6dl1), once per dice group.', i);
        return perr("Unexpected '" + src[i] + "' at position " + (i + 1) + '. Use only digits, d, kh, kl, dh, dl, + and -.', i);
      }
    }
    if (nDice === 0) return perr('Add at least one dice group, for example 1d20.');
    if (nDice > L.MAX_DICE) return perr('At most ' + L.MAX_DICE.toLocaleString('en-US') + ' dice in total (found ' + nDice.toLocaleString('en-US') + ').');
    return { ok: true, terms: terms, diceCount: nDice, diceTerms: diceTerms, canonical: canonical(terms) };
  }
  function canonical(terms) {
    return terms.map(function (t, k) { return (t.sign < 0 ? '-' : (k ? '+' : '')) + t.text; }).join('');
  }


  /* Advantage / disadvantage: the first positive single-die group becomes 2 dice keeping the highest (adv) or lowest (dis). */
  function withAdvantage(p, mode) {
    for (var i = 0; i < p.terms.length; i++) {
      var t = p.terms[i];
      if (t.kind === 'dice' && t.sign > 0) {
        if (t.n !== 1 || t.keep) return perr('Advantage and disadvantage need the first dice group to be a single die, such as 1d20+5.');
        var hi = mode === 'adv', terms = p.terms.slice();
        terms[i] = { kind: 'dice', sign: 1, n: 2, s: t.s, keep: { op: hi ? 'kh' : 'kl', k: 1, dir: hi ? 'high' : 'low', count: 1 }, text: '2d' + t.s + (hi ? 'kh1' : 'kl1') };
        return { ok: true, terms: terms, diceCount: p.diceCount + 1, diceTerms: p.diceTerms, canonical: canonical(terms) };
      }
    }
    return perr('Advantage and disadvantage need a dice group to apply to.');
  }

  /* Smallest and largest possible total of a parsed expression (closed form, no distribution needed). */
  function rangeOf(p) {
    var lo = 0, hi = 0, i, t, c;
    for (i = 0; i < p.terms.length; i++) {
      t = p.terms[i];
      if (t.kind === 'const') { lo += t.sign * t.value; hi += t.sign * t.value; continue; }
      c = t.keep ? t.keep.count : t.n;
      if (t.sign > 0) { lo += c; hi += c * t.s; } else { lo -= c * t.s; hi -= c; }
    }
    return { min: lo, max: hi };
  }
  /* One total of a parsed expression with no per-die bookkeeping (fast path for simulation). Same statistics as rollExpr. */
  function sampleTotal(p, src) {
    var tot = 0, i, t, k, s, v, sub;
    for (i = 0; i < p.terms.length; i++) {
      t = p.terms[i];
      if (t.kind === 'const') { tot += t.sign * t.value; continue; }
      if (!t.keep) { s = 0; for (k = 0; k < t.n; k++) s += randBelow(t.s, src) + 1; tot += t.sign * s; continue; }
      v = new Array(t.n); for (k = 0; k < t.n; k++) v[k] = randBelow(t.s, src) + 1;
      v.sort(function (a, b) { return a - b; }); sub = 0;
      if (t.keep.dir === 'high') { for (k = t.n - t.keep.count; k < t.n; k++) sub += v[k]; } else { for (k = 0; k < t.keep.count; k++) sub += v[k]; }
      tot += t.sign * sub;
    }
    return tot;
  }

  var WORD = { 4: 'four', 6: 'six', 8: 'eight', 10: 'ten', 12: 'twelve', 20: 'twenty', 100: 'hundred' };
  /* Plain-English interpretation of each term, one sentence per term. */
  function describe(p) {
    return p.terms.map(function (t) {
      if (t.kind === 'const') return (t.sign < 0 ? 'Subtract ' : 'Add ') + t.value.toLocaleString('en-US') + '.';
      var s = (t.sign < 0 ? 'Subtract the total of ' : 'Roll ') + t.n.toLocaleString('en-US') + ' ' + t.s.toLocaleString('en-US') + '-sided ' + (t.n === 1 ? 'die' : 'dice') + ' (d' + t.s + ', faces 1 to ' + t.s.toLocaleString('en-US') + ')';
      if (t.keep) {
        var which = t.keep.dir === 'high' ? 'highest' : 'lowest', other = t.keep.dir === 'high' ? 'lowest' : 'highest';
        if (t.keep.op === 'kh' || t.keep.op === 'kl') s += ', keep the ' + which + ' ' + (t.keep.k === 1 ? 'die' : t.keep.k + ' dice') + ' and drop the other ' + (t.n - t.keep.k);
        else s += ', drop the ' + other + ' ' + (t.keep.k === 1 ? 'die' : t.keep.k + ' dice') + ' and keep the ' + t.keep.count + ' ' + which;
      }
      return s + (t.n > 1 || t.keep ? ', then add the kept dice.' : '.');
    });
  }

  /* ---------- rolling an expression ---------- */
  function rollExpr(p, src) {
    var out = [], total = 0, i, t, k;
    for (i = 0; i < p.terms.length; i++) {
      t = p.terms[i];
      if (t.kind === 'const') { out.push({ kind: 'const', sign: t.sign, value: t.value, subtotal: t.sign * t.value, text: t.text }); total += t.sign * t.value; continue; }
      var v = rollDice(t.n, t.s, src), kept = new Array(t.n);
      for (k = 0; k < t.n; k++) kept[k] = true;
      if (t.keep) {
        var idx = []; for (k = 0; k < t.n; k++) idx.push(k);
        idx.sort(function (x, y) { return (t.keep.dir === 'high' ? v[y] - v[x] : v[x] - v[y]) || (x - y); });
        for (k = 0; k < t.n; k++) kept[k] = false;
        for (k = 0; k < t.keep.count; k++) kept[idx[k]] = true;
      }
      var sub = 0; for (k = 0; k < t.n; k++) if (kept[k]) sub += v[k];
      out.push({ kind: 'dice', sign: t.sign, n: t.n, s: t.s, keep: t.keep, text: t.text, values: v, kept: kept, subtotal: t.sign * sub });
      total += t.sign * sub;
    }
    return { terms: out, total: total };
  }

  /* =====================================================================
     3. EXACT PROBABILITY (BigInt counts, discrete convolution)
        p_n(t) = (1/S) * sum_{j=1..S} p_{n-1}(t-j),  p_0(0) = 1
        Counts c_n(t) = S^n * p_n(t) are integers; a sliding window (prefix sums) makes each die O(range).
     ===================================================================== */
  function tooLarge(msg) { var e = new Error(msg); e.tooLarge = true; return e; }

  function sumDist(n, s) {                       // n identical dice, each 1..s
    if (n * s > L.MAX_EXACT_RANGE || n > L.MAX_EXACT_DICE) throw tooLarge('Exact distributions are available for up to ' + L.MAX_EXACT_DICE + ' dice with at most ' + L.MAX_EXACT_RANGE.toLocaleString('en-US') + ' possible totals (dice x sides).');
    var cur = [1n], total = 1n, bs = BigInt(s), d, len, nl, pre, t, hi, lo, nxt;
    for (d = 0; d < n; d++) {
      len = cur.length; nl = len + s - 1; pre = new Array(len + 1); pre[0] = 0n;
      for (t = 0; t < len; t++) pre[t + 1] = pre[t] + cur[t];
      nxt = new Array(nl);
      for (t = 0; t < nl; t++) { hi = t + 1 < len ? t + 1 : len; lo = t - s + 1 > 0 ? t - s + 1 : 0; nxt[t] = pre[hi] - pre[lo]; }
      cur = nxt; total *= bs;
    }
    return { min: n, counts: cur, total: total };
  }

  var BINOM = [[1n]];
  function binom(a, b) { while (BINOM.length <= a) { var r = BINOM.length, row = [1n], k; for (k = 1; k < r; k++) row.push(BINOM[r - 1][k - 1] + BINOM[r - 1][k]); row.push(1n); BINOM.push(row); } return b < 0 || b > a ? 0n : BINOM[a][b]; }

  /* Sum of the highest K of n dice (faces 1..s), exact. Faces are processed from the top; m dice are placed so far. */
  function keepHighDist(n, s, K) {
    if (n > L.MAX_KEEP_DICE || s > L.MAX_KEEP_SIDES || n * s > L.MAX_KEEP_RANGE) throw tooLarge('Exact keep/drop distributions are available for up to ' + L.MAX_KEEP_DICE + ' dice and ' + L.MAX_KEEP_SIDES + ' sides (dice x sides at most ' + L.MAX_KEEP_RANGE + '). Use the simulator for larger cases.');
    var dp = [], m, v, c, key, nd, add, ways, prev, nm, ns;
    for (m = 0; m <= n; m++) dp.push(new Map()); dp[0].set(0, 1n);
    for (v = s; v >= 1; v--) {
      nd = []; for (m = 0; m <= n; m++) nd.push(new Map(dp[m]));          // c = 0 dice show v
      for (m = 0; m < n; m++) {
        dp[m].forEach(function (cnt, sum) {
          for (var cc = 1; cc <= n - m; cc++) {
            var kept = Math.max(0, Math.min(cc, K - m)), tgt = nd[m + cc], ks = sum + kept * v, w = binom(n - m, cc) * cnt;
            tgt.set(ks, (tgt.get(ks) || 0n) + w);
          }
        });
      }
      dp = nd;
    }
    var fin = dp[n], mn = Infinity, mx = -Infinity;
    fin.forEach(function (_, sum) { if (sum < mn) mn = sum; if (sum > mx) mx = sum; });
    var counts = new Array(mx - mn + 1).fill(0n);
    fin.forEach(function (cnt, sum) { counts[sum - mn] = cnt; });
    return { min: mn, counts: counts, total: BigInt(s) ** BigInt(n) };
  }
  function reverseDist(d, shiftMin) { return { min: shiftMin, counts: d.counts.slice().reverse(), total: d.total }; }
  function keepDist(n, s, keep) {                // keep = parsed keep object, or null for the plain sum
    if (!keep) return sumDist(n, s);
    var K = keep.count;
    if (keep.dir === 'high') return keepHighDist(n, s, K);
    // keep lowest K: map face f -> s+1-f, sum_low = K*(s+1) - sum_high
    var h = keepHighDist(n, s, K);
    return { min: K * (s + 1) - (h.min + h.counts.length - 1), counts: h.counts.slice().reverse(), total: h.total };
  }

  function convolve(a, b) {
    if (a.counts.length * b.counts.length > L.MAX_CONV_WORK) throw tooLarge('This expression has too many possible totals for an exact distribution.');
    var out = new Array(a.counts.length + b.counts.length - 1).fill(0n), i, j, x;
    for (i = 0; i < a.counts.length; i++) { x = a.counts[i]; if (x === 0n) continue; for (j = 0; j < b.counts.length; j++) out[i + j] += x * b.counts[j]; }
    return { min: a.min + b.min, counts: out, total: a.total * b.total };
  }
  function negate(d) { return { min: -(d.min + d.counts.length - 1), counts: d.counts.slice().reverse(), total: d.total }; }
  function shift(d, k) { return { min: d.min + k, counts: d.counts, total: d.total }; }

  /* Exact distribution of the whole expression (independent terms are convolved). */
  function exprDist(p) {
    var acc = { min: 0, counts: [1n], total: 1n }, i, t, d, cst = 0;
    for (i = 0; i < p.terms.length; i++) {
      t = p.terms[i];
      if (t.kind === 'const') { cst += t.sign * t.value; continue; }
      d = keepDist(t.n, t.s, t.keep); if (t.sign < 0) d = negate(d);
      acc = convolve(acc, d);
    }
    return shift(acc, cst);
  }

  /* ---------- exact ratios and number formatting ---------- */
  function ratioParts(num, den, sig) {          // value = m x 10^e, m has `sig` digits (string d.ddd)
    if (num === 0n) return null;
    var ln = num.toString().length, ld = den.toString().length, k = Math.max(0, ld - ln + sig + 2);
    var q = (num * 10n ** BigInt(k)) / den, qs = q.toString(), e = qs.length - 1 - k;
    var digs = qs.slice(0, sig), rest = qs.charCodeAt(sig) - 48;
    if (qs.length > sig && rest >= 5) { var up = (BigInt(digs) + 1n).toString(); if (up.length > digs.length) { digs = up.slice(0, sig); e += 1; } else digs = up; }
    while (digs.length < sig) digs += '0';
    return { d: digs, e: e };
  }
  function fmtSci(parts) { var d = parts.d.replace(/0+$/, ''); if (d === '') d = '0'; return d[0] + (d.length > 1 ? '.' + d.slice(1) : '') + 'e' + (parts.e < 0 ? '-' : '+') + Math.abs(parts.e); }
  function fmtRatio(num, den, sig) {            // positional for 1e-5 <= value < 1e15, else scientific
    sig = sig || 6; var p = ratioParts(num, den, sig); if (!p) return '0';
    if (p.e < -5 || p.e > 14) return fmtSci(p);
    var d = p.d, s;
    if (p.e >= 0) { var ip = d.slice(0, p.e + 1); while (ip.length < p.e + 1) ip += '0'; var fp = d.slice(p.e + 1).replace(/0+$/, ''); s = ip + (fp ? '.' + fp : ''); }
    else { s = '0.' + '0'.repeat(-p.e - 1) + d.replace(/0+$/, ''); }
    return s;
  }
  function fmtPct(num, den, sig) { return fmtRatio(num * 100n, den, sig || 6) + '%'; }
  function toNumber(num, den) { var p = ratioParts(num, den, 15); return p ? parseFloat(p.d[0] + '.' + p.d.slice(1) + 'e' + p.e) : 0; }
  function fmtBig(b, maxDigits) {
    var s = b.toString(), neg = s[0] === '-'; if (neg) s = s.slice(1); maxDigits = maxDigits || 30;
    if (s.length <= maxDigits) return (neg ? '-' : '') + s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (neg ? '-' : '') + s[0] + '.' + s.slice(1, 6) + ' x 10^' + (s.length - 1) + ' (' + s.length + ' digits)';
  }
  function gcd(a, b) { while (b) { var t = a % b; a = b; b = t; } return a; }
  function fracStr(num, den) { if (num === 0n) return '0'; var g = gcd(num, den); num /= g; den /= g; return fmtBig(num, 24) + '/' + fmtBig(den, 24); }

  /* ---------- statistics of an exact distribution ---------- */
  function distStats(d) {
    var s0 = 0n, s1 = 0n, s2 = 0n, i, t, c;
    for (i = 0; i < d.counts.length; i++) { c = d.counts[i]; t = BigInt(d.min + i); s0 += c; s1 += t * c; s2 += t * t * c; }
    var T = d.total, varNum = T * s2 - s1 * s1, varDen = T * T;
    return { total: T, min: d.min, max: d.min + d.counts.length - 1, meanNum: s1, meanDen: T, varNum: varNum, varDen: varDen,
      mean: toNumber(s1 < 0n ? -s1 : s1, T) * (s1 < 0n ? -1 : 1), variance: toNumber(varNum, varDen), sd: Math.sqrt(toNumber(varNum, varDen)), sumCounts: s0 };
  }
  function countAt(d, t) { var i = t - d.min; return i < 0 || i >= d.counts.length ? 0n : d.counts[i]; }
  function countLE(d, t) { var s = 0n, i, lim = Math.min(d.counts.length - 1, t - d.min); for (i = 0; i <= lim; i++) s += d.counts[i]; return s; }
  function countGE(d, t) { var s = 0n, i, st = Math.max(0, t - d.min); for (i = st; i < d.counts.length; i++) s += d.counts[i]; return s; }
  /* Closed forms for N identical fair dice with modifier M (used as an independent cross-check). */
  function theory(n, s, m) {
    return { min: n + m, max: n * s + m, mean: n * (s + 1) / 2 + m, meanNum2: BigInt(n * (s + 1) + 2 * m), variance: n * (s * s - 1) / 12, sd: Math.sqrt(n * (s * s - 1) / 12), outcomes: BigInt(s) ** BigInt(n) };
  }
  /* Expected product of n independent dice: ((s+1)/2)^n, as an exact ratio (num/den). */
  function expectedProduct(n, s) { return { num: BigInt(s + 1) ** BigInt(n), den: 2n ** BigInt(n) }; }

  /* ---------- chi-square goodness of fit ---------- */
  var LG = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  function lnGamma(x) {
    if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - lnGamma(1 - x);
    x -= 1; var a = LG[0], t = x + 7.5, i; for (i = 1; i < 9; i++) a += LG[i] / (x + i);
    return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
  }
  function gammaQ(a, x) {                       // regularised upper incomplete gamma Q(a, x)
    if (x <= 0) return 1;
    var gl = lnGamma(a), i;
    if (x < a + 1) {                             // series for P
      var ap = a, del = 1 / a, sum = del;
      for (i = 0; i < 2000; i++) { ap += 1; del *= x / ap; sum += del; if (Math.abs(del) < Math.abs(sum) * 1e-16) break; }
      return Math.max(0, 1 - sum * Math.exp(-x + a * Math.log(x) - gl));
    }
    var b = x + 1 - a, c = 1 / 1e-300, d = 1 / b, h = d, an;     // Lentz continued fraction for Q
    for (i = 1; i < 2000; i++) {
      an = -i * (i - a); b += 2; d = an * d + b; if (Math.abs(d) < 1e-300) d = 1e-300; c = b + an / c; if (Math.abs(c) < 1e-300) c = 1e-300;
      d = 1 / d; var del2 = d * c; h *= del2; if (Math.abs(del2 - 1) < 1e-16) break;
    }
    return Math.exp(-x + a * Math.log(x) - gl) * h;
  }
  function chiSqSf(x, df) { return gammaQ(df / 2, x / 2); }
  /* observed counts vs probabilities; bins with expected < 5 are pooled into their neighbour. */
  function chiSquareGOF(observed, probs, n) {
    var bins = [], accO = 0, accE = 0, i;
    for (i = 0; i < observed.length; i++) { accO += observed[i]; accE += probs[i] * n; if (accE >= 5) { bins.push([accO, accE]); accO = 0; accE = 0; } }
    if (accE > 0) { if (bins.length) { bins[bins.length - 1][0] += accO; bins[bins.length - 1][1] += accE; } else bins.push([accO, accE]); }
    var chi = 0; bins.forEach(function (b) { chi += (b[0] - b[1]) * (b[0] - b[1]) / b[1]; });
    var df = bins.length - 1;
    return { chi: chi, df: df, p: df > 0 ? chiSqSf(chi, df) : 1, bins: bins.length };
  }

  /* =====================================================================
     4. ROLL HISTORY (shared by every dice mode; stored only in this browser)
     ===================================================================== */
  var HKEY = 'elecmetric.dice.history.v1';
  function makeHistory(storage, key) {
    key = key || HKEY;
    function store() { try { return storage || (typeof localStorage !== 'undefined' ? localStorage : null); } catch (e) { return null; } }
    function okEntry(x) { return x && typeof x === 'object' && typeof x.t === 'number' && typeof x.expr === 'string' && ((typeof x.total === 'number' && isFinite(x.total)) || (x.total === null && typeof x.totalText === 'string')) && Array.isArray(x.values); }
    return {
      load: function () { try { var s = store(); if (!s) return []; var a = JSON.parse(s.getItem(key) || '[]'); return Array.isArray(a) ? a.filter(okEntry).slice(0, L.MAX_HISTORY) : []; } catch (e) { return []; } },
      save: function (a) { try { var s = store(); if (s) s.setItem(key, JSON.stringify(a.slice(0, L.MAX_HISTORY))); return true; } catch (e) { return false; } },
      push: function (entry, retention) {
        var a = this.load(); a.unshift(entry); a = a.slice(0, Math.max(1, Math.min(L.MAX_HISTORY, retention || L.MAX_HISTORY))); this.save(a); return a;
      },
      clear: function () { this.save([]); }
    };
  }

  /* ---------- decision tools (Mode 08): unbiased shuffle, unique integers, coin statistics ---------- */
  function shuffle(arr, src) { var a = arr.slice(), i, j, t; for (i = a.length - 1; i > 0; i--) { j = randBelow(i + 1, src); t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  /* k distinct integers from lo..hi (inclusive), uniform over all k-subsets, in random order. Sparse Fisher-Yates, so a huge range costs O(k). */
  function pickUnique(lo, hi, k, src) {
    var n = hi - lo + 1, map = new Map(), out = [], i, j, vi, vj;
    if (!(k >= 0) || k > n) throw new RangeError('Cannot pick ' + k + ' different numbers from ' + n + '.');
    for (i = 0; i < k; i++) { j = i + randBelow(n - i, src); vj = map.has(j) ? map.get(j) : j; vi = map.has(i) ? map.get(i) : i; map.set(j, vi); out.push(lo + vj); }
    return out;
  }
  function longestRun(a) { var best = 0, cur = 0, i; for (i = 0; i < a.length; i++) { cur = i > 0 && a[i] === a[i - 1] ? cur + 1 : 1; if (cur > best) best = cur; } return best; }
  /* Fair coin, n flips, h heads: exact P(X = h) and the exact two-sided p-value (sum of P(X = k) over every k no more likely than h), as BigInt over 2^n. */
  function coinExact(n, h) {
    var c = [1n], k, tot = 0n, mine, atLeast = 0n; for (k = 0; k < n; k++) c.push(c[k] * BigInt(n - k) / BigInt(k + 1));
    mine = c[h]; for (k = 0; k <= n; k++) if (c[k] <= mine) atLeast += c[k]; tot = 2n ** BigInt(n);
    return { exact: mine, twoSided: atLeast, total: tot };
  }

  return {
    LIMITS: L, cryptoSource: cryptoSource, randBelow: randBelow, acceptLimit: acceptLimit, rollDie: rollDie, rollDice: rollDice, sumOf: sumOf, productOf: productOf,
    parseIntStrict: parseIntStrict, checkDice: checkDice, checkSides: checkSides, checkModifier: checkModifier,
    parseNotation: parseNotation, withAdvantage: withAdvantage, rangeOf: rangeOf, sampleTotal: sampleTotal, describe: describe, rollExpr: rollExpr, canonical: canonical,
    sumDist: sumDist, keepDist: keepDist, exprDist: exprDist, convolve: convolve, binom: binom,
    ratioParts: ratioParts, fmtRatio: fmtRatio, fmtPct: fmtPct, fmtSci: fmtSci, toNumber: toNumber, fmtBig: fmtBig, fracStr: fracStr,
    distStats: distStats, countAt: countAt, countLE: countLE, countGE: countGE, theory: theory, expectedProduct: expectedProduct,
    chiSqSf: chiSqSf, chiSquareGOF: chiSquareGOF, makeHistory: makeHistory, shuffle: shuffle, pickUnique: pickUnique, longestRun: longestRun, coinExact: coinExact, HKEY: HKEY, WORD: WORD
  };
});
