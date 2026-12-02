/* Elecmetric Z-Score Calculator: engine for Mode 05 (Reverse Z-Score), a four-variable standard-score solver for z = (x - mu) / sigma.
   targets (three of the four values known, the fourth solved):
     x      x = mu + z sigma
     mean   mu = x - z sigma
     sd     sigma = (x - mu) / z        z must not be 0; the result must be greater than 0
     z      z = (x - mu) / sigma        sigma must be greater than 0
     both   mu and sigma from two points (x1, z1) and (x2, z2):  sigma = (x2 - x1) / (z2 - z1),  mu = x1 - z1 sigma
   All arithmetic is exact (BigInt rationals, inputs through ZS.parseNumber), rounded once at the end, half away from zero.
   Special cases handled separately:
     z = 0 when solving sd: x must equal mu (z = 0 means the value is at the mean). If x = mu, every sigma > 0 gives z = 0, so sigma is indeterminate (reported, not guessed);
         if x differs from mu no sigma exists, which is an error.
     sd that comes out zero or negative (sign of x - mu disagrees with the sign of z, or x = mu with z different from 0) is rejected with the reason; a given sd of 0 or below is rejected too.
     two points with z1 = z2 give no unique answer (identical z-scores, or identical points) and are rejected.
   Every result is verified by putting all four values back through z = (x - mu) / sigma exactly. Works in Node (module.exports) and in the browser (global ZR, after NORM and ZS). */
(function (root) {
  'use strict';
  var isNode = (typeof require === 'function' && typeof module !== 'undefined' && module.exports);
  var N = isNode ? require('./normal_engine.js') : root.NORM, Z = isNode ? require('./zscore_engine.js') : root.ZS;
  function babs(a) { return a < 0n ? -a : a; }
  function gcd(a, b) { a = babs(a); b = babs(b); while (b !== 0n) { var t = a % b; a = b; b = t; } return a; }
  function rat(n, d) { if (d < 0n) { n = -n; d = -d; } var g = gcd(n, d); if (g > 1n) { n /= g; d /= g; } return { n: n, d: d }; }
  function add(a, b) { return rat(a.n * b.d + b.n * a.d, a.d * b.d); }
  function sub(a, b) { return rat(a.n * b.d - b.n * a.d, a.d * b.d); }
  function mul(a, b) { return rat(a.n * b.n, a.d * b.d); }
  function div(a, b) { return rat(a.n * b.d, a.d * b.n); }
  function sign(a) { return a.n > 0n ? 1 : a.n < 0n ? -1 : 0; }
  var TARGETS = { x: 'raw score', mean: 'mean', sd: 'standard deviation', z: 'z-score', both: 'mean and standard deviation' };

  function ex(r) { return r.d === 1n ? r.n.toString() : r.n + '/' + r.d; }
  function terminating(r) { var d = r.d; while (d % 2n === 0n) d /= 2n; while (d % 5n === 0n) d /= 5n; return d === 1n; }
  function num(r, dec) { var s = Z.ratToFixed(r, dec, false); return { fixed: s.replace(/^-/, '\u2212'), plain: Z.plain(r), exact: terminating(r) ? null : ex(r), value: Z.ratToDouble(r), rational: ex(r) }; }

  function fail(msg, field) { return { ok: false, error: msg, field: field || null }; }
  function read(opts, key, label, field) { var p = Z.parseNumber(opts[key], field); if (p.empty) return { empty: label }; if (!p.ok) return { err: p }; return { r: rat(p.n, p.d) }; }

  /* opts: { target, x, mean, sd, z, x2, z2, kind: 'population'|'sample', decimals } */
  function solve(opts) {
    opts = opts || {};
    var target = TARGETS[opts.target] ? opts.target : 'x', kind = opts.kind === 'sample' ? 'sample' : 'population';
    var dec = (opts.decimals === undefined || opts.decimals === null || opts.decimals === '') ? 4 : Math.floor(Number(opts.decimals));
    if (!isFinite(dec) || dec < 0 || dec > 12) return fail('Decimal places must be a whole number from 0 to 12.', 'decimals');
    var sym = kind === 'sample' ? { m: 'x\u0304', s: 's', mn: 'sample mean', sn: 'sample standard deviation' } : { m: '\u03bc', s: '\u03c3', mn: 'population mean', sn: 'population standard deviation' };
    var need = { x: ['mean', 'sd', 'z'], mean: ['x', 'sd', 'z'], sd: ['x', 'mean', 'z'], z: ['x', 'mean', 'sd'], both: ['x', 'z', 'x2', 'z2'] }[target];
    var names = { x: 'the raw score (x)', mean: 'the mean (' + sym.m + ')', sd: 'the standard deviation (' + sym.s + ')', z: 'the z-score (z)', x2: 'the second raw score (x\u2082)', z2: 'the second z-score (z\u2082)' };
    if (target === 'both') names.x = 'the first raw score (x\u2081)', names.z = 'the first z-score (z\u2081)';
    var V = {}, miss = [];
    for (var i = 0; i < need.length; i++) { var k = need[i], g = read(opts, k, names[k], k); if (g.err) return g.err; if (g.empty) miss.push(g.empty); else V[k] = g.r; }
    if (miss.length) return { ok: false, empty: true, error: 'Enter ' + miss.join(', ') + '.', hint: 'Enter ' + miss.join(', ') + '.' };
    if (V.sd !== undefined) { if (V.sd.n === 0n) return fail('The standard deviation cannot be zero: a zero spread leaves z undefined. Enter a value greater than zero.', 'sd'); if (V.sd.n < 0n) return fail('The standard deviation must be greater than zero. A spread cannot be negative.', 'sd'); }
    var steps = [], notes = [], res = {}, indeterminate = false, out = {}, p = function (r) { return Z.plain(r); }, par = function (r) { return r.n < 0n ? '(' + p(r) + ')' : p(r); };
    var x, mu, sd, z, title;
    if (target === 'x') {
      mu = V.mean; sd = V.sd; z = V.z; x = add(mu, mul(z, sd)); title = 'Raw score, x';
      steps.push('Rearrange z = (x \u2212 ' + sym.m + ') / ' + sym.s + ' for x: x = ' + sym.m + ' + z\u00b7' + sym.s + '.');
      steps.push('Substitute: x = ' + p(mu) + ' + ' + par(z) + ' \u00d7 ' + p(sd) + ' = ' + p(mu) + ' + ' + p(mul(z, sd)) + ' = ' + p(x) + '.');
    } else if (target === 'mean') {
      x = V.x; sd = V.sd; z = V.z; mu = sub(x, mul(z, sd)); title = 'Mean, ' + sym.m;
      steps.push('Rearrange z = (x \u2212 ' + sym.m + ') / ' + sym.s + ' for the mean: ' + sym.m + ' = x \u2212 z\u00b7' + sym.s + '.');
      steps.push('Substitute: ' + sym.m + ' = ' + p(x) + ' \u2212 ' + par(z) + ' \u00d7 ' + p(sd) + ' = ' + p(x) + ' \u2212 ' + par(mul(z, sd)) + ' = ' + p(mu) + '.');
    } else if (target === 'z') {
      x = V.x; mu = V.mean; sd = V.sd; z = div(sub(x, mu), sd); title = 'z-score, z';
      steps.push('Use z = (x \u2212 ' + sym.m + ') / ' + sym.s + '.');
      steps.push('Substitute: z = (' + p(x) + ' \u2212 ' + par(mu) + ') / ' + p(sd) + ' = ' + p(sub(x, mu)) + ' / ' + p(sd) + ' = ' + p(z) + '.');
    } else if (target === 'sd') {
      x = V.x; mu = V.mean; z = V.z; var diff = sub(x, mu); title = 'Standard deviation, ' + sym.s;
      if (sign(z) === 0) {
        if (sign(diff) !== 0) return fail('A z-score of 0 means the value equals the mean, but x \u2212 ' + sym.m + ' = ' + p(diff) + ' is not 0. No standard deviation can produce this combination; check x, the mean and z.', 'z');
        indeterminate = true; sd = null;
        steps.push('z = 0 and x = ' + sym.m + ' (' + p(x) + '): the value sits exactly at the mean.');
        steps.push('Since z = (x \u2212 ' + sym.m + ') / ' + sym.s + ' = 0 / ' + sym.s + ' = 0 for every ' + sym.s + ' > 0, the standard deviation cannot be determined from these values. Any ' + sym.s + ' > 0 is consistent.');
      } else {
        sd = div(diff, z);
        steps.push('Rearrange z = (x \u2212 ' + sym.m + ') / ' + sym.s + ' for the standard deviation: ' + sym.s + ' = (x \u2212 ' + sym.m + ') / z, valid because z \u2260 0.');
        if (sign(sd) <= 0) {
          var why = sign(diff) === 0 ? 'x equals the mean (x \u2212 ' + sym.m + ' = 0), which requires z = 0, but z = ' + p(z) + '.' : 'x \u2212 ' + sym.m + ' = ' + p(diff) + ' is ' + (sign(diff) > 0 ? 'positive' : 'negative') + ' (x is ' + (sign(diff) > 0 ? 'above' : 'below') + ' the mean), so z must be ' + (sign(diff) > 0 ? 'positive' : 'negative') + ', but z = ' + p(z) + '.';
          return fail('These values would need a standard deviation of ' + p(sd) + ', which is not physically valid (it must be greater than 0). ' + why, 'z');
        }
        steps.push('Substitute: ' + sym.s + ' = (' + p(x) + ' \u2212 ' + par(mu) + ') / ' + par(z) + ' = ' + p(diff) + ' / ' + par(z) + ' = ' + p(sd) + '.');
      }
    } else { /* both: two points */
      var x1 = V.x, z1 = V.z, x2 = V.x2, z2 = V.z2; title = 'Mean and standard deviation';
      if (sign(sub(z2, z1)) === 0) return fail(sign(sub(x2, x1)) === 0 ? 'The two points are identical, so they carry only one equation and the mean and standard deviation cannot both be found. Enter two different points.' : 'The two z-scores are equal but the raw scores differ, which no normal distribution allows (equal z means equal x). Check the values.', 'z2');
      sd = div(sub(x2, x1), sub(z2, z1));
      if (sign(sd) <= 0) return fail('These two points would need a standard deviation of ' + p(sd) + ', which is not physically valid (it must be greater than 0). The larger raw score must have the larger z-score.', 'z2');
      mu = sub(x1, mul(z1, sd)); x = x1; z = z1; var x2v = x2, z2v = z2;
      steps.push('Each point satisfies x = ' + sym.m + ' + z\u00b7' + sym.s + '. Subtracting the two equations eliminates ' + sym.m + ': ' + sym.s + ' = (x\u2082 \u2212 x\u2081) / (z\u2082 \u2212 z\u2081).');
      steps.push(sym.s + ' = (' + p(x2) + ' \u2212 ' + par(x1) + ') / (' + p(z2) + ' \u2212 ' + par(z1) + ') = ' + p(sub(x2, x1)) + ' / ' + p(sub(z2, z1)) + ' = ' + p(sd) + '.');
      steps.push('Then ' + sym.m + ' = x\u2081 \u2212 z\u2081\u00b7' + sym.s + ' = ' + p(x1) + ' \u2212 ' + par(z1) + ' \u00d7 ' + p(sd) + ' = ' + p(mu) + '.');
      out.second = { x2: num(x2, dec), z2: num(z2, dec) };
    }
    /* verification: all four values back through z = (x - mu) / sigma, exactly */
    var verify = null;
    if (!indeterminate) {
      var zc = div(sub(x, mu), sd); verify = { z: num(zc, dec), matches: zc.n === z.n && zc.d === z.d };
      if (target === 'both') { var zc2 = div(sub(V.x2, mu), sd); verify.z2 = num(zc2, dec); verify.matches = verify.matches && zc2.n === V.z2.n && zc2.d === V.z2.d; }
      steps.push('Check: (' + p(x) + ' \u2212 ' + par(mu) + ') / ' + p(sd) + ' = ' + p(zc) + (verify.matches ? ', which matches the given z-score.' : ' (does not match).') + (target === 'both' ? ' And (' + p(V.x2) + ' \u2212 ' + par(mu) + ') / ' + p(sd) + ' = ' + p(div(sub(V.x2, mu), sd)) + ' matches z\u2082.' : ''));
    }
    steps.push('Result rounded to ' + dec + ' decimal place' + (dec === 1 ? '' : 's') + (indeterminate ? ': not determined.' : ': ' + (target === 'both' ? sym.m + ' = ' + num(mu, dec).fixed + ' and ' + sym.s + ' = ' + num(sd, dec).fixed : num(target === 'x' ? x : target === 'mean' ? mu : target === 'sd' ? sd : z, dec).fixed) + '.'));
    notes.push('A z-score is a standardised distance and the relationship z = (x \u2212 ' + sym.m + ') / ' + sym.s + ' holds for any data. Turning z into a percentile needs an approximately normal distribution.');
    if (kind === 'sample') notes.push('With a sample mean and standard deviation this is a descriptive standardisation, not a z-test.');
    var zv = z && N ? Z.ratToDouble(z) : null, pct = (zv !== null && isFinite(zv) && Math.abs(zv) < 1e6) ? N.cdf(zv) : null;
    out.zCheck = pct === null ? null : { left: pct, text: (pct * 100).toFixed(Math.min(dec, 8)) + '%' };
    var main = target === 'x' ? x : target === 'mean' ? mu : target === 'sd' ? sd : target === 'z' ? z : null;
    return {
      ok: true, target: target, targetName: TARGETS[target], title: title, kind: kind, symbols: sym, decimals: dec, indeterminate: indeterminate,
      values: { x: num(x, dec), mean: num(mu, dec), sd: sd ? num(sd, dec) : null, z: num(z, dec) },
      result: indeterminate ? null : (target === 'both' ? { mean: num(mu, dec), sd: num(sd, dec) } : num(main, dec)),
      verify: verify, second: out.second || null, percentile: out.zCheck, steps: steps, notes: notes,
      axis: indeterminate ? null : { mean: Z.ratToDouble(mu), sd: Z.ratToDouble(sd), x: Z.ratToDouble(x), z: zv },
      relation: sign(z) > 0 ? 'above' : sign(z) < 0 ? 'below' : 'at'
    };
  }
  root.ZR = { solve: solve, TARGETS: TARGETS };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.ZR;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
