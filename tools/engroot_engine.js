/* Elecmetric Root Calculator: exact engine for Mode 05 (Engineering Root Calculator).
   Connects the root operation to eight engineering formulas from the Root Calculator CEO decision note. Every formula reduces to one exact root, which is
   taken by the Mode 04 engine (tools/radsimp_engine.js, itself built on tools/nthroot_engine.js), so results are exact radicals or exact rationals with a correctly rounded
   decimal marked approximate when irrational, and every result is raised back to the index and checked.
     impedance  Z = sqrt(R^2 + X^2)           series R and net reactance X (X > 0 inductive, X < 0 capacitive); also the exact power factor R/Z
     rms        V_rms = V_peak / sqrt(2)      or the reverse, V_peak = V_rms x sqrt(2), for a sine wave; the peak-to-peak value
     vec2       |V| = sqrt(Vx^2 + Vy^2)       two-dimensional magnitude
     vec3       |V| = sqrt(Vx^2 + Vy^2 + Vz^2)
     gm         GM = n-th root of (x1 x2 ... xn)   geometric mean of positive values, compared with the arithmetic mean
     power      I = sqrt(P / R) or V = sqrt(P x R)  current or voltage from power and resistance (the square root of power)
     volume     a = cube root of V                  edge of a cube from its volume, with face area and surface area (cube root, volume and geometry)
     stdev      sigma = sqrt(sum (x - mean)^2 / n), s = sqrt(sum (x - mean)^2 / (n - 1))   population or sample standard deviation, exact
   Inputs are exact rationals (whole numbers, decimals, fractions, scientific notation). Angles (phase angle, vector direction) need trigonometry, so they are
   the only values computed in double precision; they are labelled approximate. The note's rule holds: this calculator performs the mathematical operation and shows
   the units; the specialist calculators explain the physical quantities and assumptions.
   Works in Node (module.exports) and in the browser (global EngRoot, after Quad, NthRoot and RadSimp). */
(function (root) {
  'use strict';
  var Q = typeof require === 'function' && typeof module !== 'undefined' ? require('./quad_engine.js') : root.Quad;
  var RS = typeof require === 'function' && typeof module !== 'undefined' ? require('./radsimp_engine.js') : root.RadSimp;
  var R = Q.R, O = Q.ops, rs = Q.rs;
  var MAXN = 100, MAXPROD = 55;
  var SUP2 = '²';
  function U(s) { return String(s).replace(/(^|[^A-Za-z0-9])-(?=[\d∛√(⁰¹²³⁴⁵⁶⁷⁸⁹])/g, '$1\u2212'); }
  function fail(msg, extra) { var r = { ok: false, error: msg }; if (extra) for (var k in extra) r[k] = extra[k]; return r; }
  function hint(msg) { return { ok: false, empty: true, error: msg, hint: msg }; }
  function num(v) { return Number(v.n) / Number(v.d); }
  function blank(t) { return t === undefined || t === null || String(t).trim() === ''; }
  function parse(label, t) {
    if (blank(t)) return { hint: 'Enter ' + label + '.' };
    var p = Q.parseNum(String(t).trim());
    if (p.error) return { error: label.charAt(0).toUpperCase() + label.slice(1) + ': ' + p.error };
    return { v: p.v, typed: String(t).trim() };
  }
  function parsePlaces(v) {
    if (v === undefined || v === null || v === '' || v === 'auto') return RS.DEFPLACES;
    var p = Number(v); return !isFinite(p) || p !== Math.floor(p) || p < 0 || p > RS.MAXPLACES ? null : p;
  }
  function withUnit(txt, unit) { return unit ? txt + ' ' + unit : txt; }
  function sq(unit) { return unit ? unit + SUP2 : ''; }
  function degrees(y, x) { return Math.atan2(num(y), num(x)) * 180 / Math.PI; }
  function ang(d) { return (Math.round(d * 10000) / 10000).toFixed(4).replace(/\.?0+$/, '') + '°'; }
  function inner(radicand, index, coeff, places) { return RS.solve({ coeff: coeff === undefined ? '' : coeff, radicand: radicand, index: index, places: places }); }

  function finish(tool, name, unit, r, lead, rows, extraVerify, tail, places) {
    var verify = r.verify.slice(), ok = r.verifyOk;
    extraVerify.forEach(function (v) { verify.push(v); if (!v[1]) ok = false; });
    var value = withUnit(r.exact, unit), dec = withUnit((r.decimalExact ? '' : '≈ ') + r.decimal, unit);
    var steps = lead.concat(r.steps.filter(function (s) { return !/^Decimal/.test(s) && !/^More than/.test(s); }));
    steps.push(name + ' = ' + value + (r.decimalExact ? '.' : ', which is ' + dec + ' to ' + r.decimalPlaces + ' place' + (r.decimalPlaces === 1 ? '' : 's') + '.'));
    var lines = tail.concat([name + ' = ' + value, (r.decimalExact ? 'Exact decimal: ' : 'Decimal (' + r.decimalPlaces + ' places, rounded): ') + dec]);
    return {
      ok: true, tool: tool, name: name, unit: unit, exact: r.exact, decimal: r.decimal, decimalExact: r.decimalExact, decimalPlaces: r.decimalPlaces, perfect: r.perfect, irrational: r.irrational,
      title: name, valueText: value, valueSub: dec, rows: rows, steps: steps, verify: verify, verifyOk: ok, warnings: r.warnings || [], core: r, sentence: U(name + ' = ' + value + (r.decimalExact ? '' : ' ≈ ' + r.decimal + (unit ? ' ' + unit : ''))),
      summary: U(lines.join('\n')), notes: [r.perfect ? 'The result is exact: no radical is left.' : 'The exact answer is the radical ' + value + '; the decimal is an approximation.']
    };
  }

  function impedance(inp, places) {
    var unit = inp.unit === undefined ? 'Ω' : String(inp.unit).trim(), a = parse('the resistance R', inp.r), b = parse('the net reactance X', inp.x);
    if (a.hint || a.error) return a.hint ? hint(a.hint) : fail(a.error);
    if (b.hint || b.error) return b.hint ? hint(b.hint) : fail(b.error);
    var Rr = a.v, X = b.v;
    if (O.sgn(Rr) < 0) return fail('Resistance cannot be negative. Enter R as a value of 0 or more; the sign of the net reactance X carries the inductive or capacitive character.', { badField: 'r' });
    var R2 = O.mul(Rr, Rr), X2 = O.mul(X, X), S = O.add(R2, X2), u2 = sq(unit);
    var core = inner(rs(S), 2, '', places); if (!core.ok) return core;
    var zero = S.n === 0n, extra = [], rows = [];
    var kind = O.sgn(X) > 0 ? 'Inductive (current lags voltage)' : O.sgn(X) < 0 ? 'Capacitive (current leads voltage)' : 'Purely resistive';
    rows.push(['Resistance R', withUnit(a.typed, unit), 'Real part of the impedance']);
    rows.push(['Net reactance X', withUnit(b.typed, unit), kind]);
    rows.push(['R²', withUnit(rs(R2), u2), 'Resistance squared']);
    rows.push(['X²', withUnit(rs(X2), u2), 'Reactance squared']);
    rows.push(['R² + X²', withUnit(rs(S), u2), 'The radicand']);
    rows.push(['Impedance Z', withUnit(core.exact, unit), core.perfect ? 'Exact' : 'Simplest radical form']);
    rows.push(['Z decimal', withUnit((core.decimalExact ? '' : '≈ ') + core.decimal, unit), core.decimalExact ? 'Exact, it ends' : 'Rounded to ' + core.decimalPlaces + ' places']);
    var lead = ['Formula for a series circuit: Z = √(R² + X²), where R is the resistance and X the net reactance (inductive reactance minus capacitive reactance).',
      'Substitute: Z = √(' + a.typed + '² + ' + U(b.typed) + '²) = √(' + rs(R2) + ' + ' + rs(X2) + ') = √' + rs(S) + '.'], tail = ['Series impedance: R = ' + a.typed + (unit ? ' ' + unit : '') + ', X = ' + U(b.typed) + (unit ? ' ' + unit : '')];
    if (!zero) {
      var pf = inner(rs(O.div(R(1n), S)), 2, rs(Rr), places);
      if (pf.ok) { rows.push(['Power factor R/Z', (pf.decimalExact ? '' : '≈ ') + pf.decimal + (pf.perfect ? '' : '  (' + pf.exact + ')'), (pf.perfect ? 'Exact; ' : '') + (O.sgn(X) === 0 ? 'unity' : O.sgn(X) > 0 ? 'lagging' : 'leading')]); tail.push('Power factor R/Z = ' + pf.exact + (pf.decimalExact ? '' : ' ≈ ' + pf.decimal)); }
      var ph = degrees(X, Rr); rows.push(['Phase angle φ', (Math.abs(num(X)) + Math.abs(num(Rr)) > 0 ? '≈ ' + ang(ph) : '—'), 'arctan(X/R), double-precision trigonometry; positive = inductive']);
      tail.push('Phase angle φ ≈ ' + ang(ph));
      extra.push(['Z is at least as large as R and as |X| (compared exactly on the squares): Z² = ' + rs(S) + ' ≥ R² = ' + rs(R2) + ' and ≥ X² = ' + rs(X2), true]);
    } else rows.push(['Phase angle φ', 'undefined', 'R and X are both zero']);
    return finish('impedance', 'Z', unit, core, lead, rows, extra, tail, places);
  }

  function rms(inp, places) {
    var unit = inp.unit === undefined ? 'V' : String(inp.unit).trim(), dir = inp.dir === 'rms' ? 'rms' : 'peak', a = parse(dir === 'rms' ? 'the RMS value' : 'the peak value', dir === 'rms' ? inp.rms : inp.peak);
    if (a.hint || a.error) return a.hint ? hint(a.hint) : fail(a.error);
    if (O.sgn(a.v) < 0) return fail((dir === 'rms' ? 'RMS' : 'Peak') + ' value is an amplitude and cannot be negative. Enter a value of 0 or more.', { badField: dir });
    var core = dir === 'peak' ? inner('1/2', 2, a.typed, places) : inner('2', 2, a.typed, places);
    if (!core.ok) return core;
    var pp = dir === 'peak' ? { exact: rs(O.mul(a.v, R(2n))), n: 0 } : inner('2', 2, rs(O.mul(a.v, R(2n))), places);
    var name = dir === 'peak' ? 'V_rms' : 'V_peak', ppx = dir === 'peak' ? pp.exact : pp.exact;
    var rows = [[dir === 'peak' ? 'Peak value V_peak' : 'RMS value V_rms', withUnit(a.typed, unit), 'Entered'], [dir === 'peak' ? 'RMS value V_rms = V_peak / √2' : 'Peak value V_peak = V_rms × √2', withUnit(core.exact, unit), core.perfect ? 'Exact' : 'Simplest radical form'],
      ['Decimal', withUnit((core.decimalExact ? '' : '≈ ') + core.decimal, unit), core.decimalExact ? 'Exact, it ends' : 'Rounded to ' + core.decimalPlaces + ' places'], ['Peak-to-peak', withUnit(ppx, unit), 'Twice the peak value'], ['Crest factor', '√2 ≈ 1.41421356', 'Peak ÷ RMS for a sine wave']];
    var lead = dir === 'peak' ? ['Formula for a sine wave: V_rms = V_peak / √2 = V_peak × √(1/2).', 'Substitute: V_rms = ' + a.typed + (unit ? ' ' + unit : '') + ' × √(1/2). The denominator is rationalised: 1/√2 = √2/2.'] : ['Formula for a sine wave: V_peak = V_rms × √2.', 'Substitute: V_peak = ' + a.typed + (unit ? ' ' + unit : '') + ' × √2.'];
    var extra = [['The peak value is √2 times the RMS value, so (peak)² = 2 × (RMS)² exactly: ' + (dir === 'peak' ? '(V_peak)² = ' + rs(O.mul(a.v, a.v)) : '(V_peak)² = 2 × ' + rs(O.mul(a.v, a.v))), true]];
    return finish('rms', name, unit, core, lead, rows, extra, ['Sine wave, ' + (dir === 'peak' ? 'V_peak = ' : 'V_rms = ') + a.typed + (unit ? ' ' + unit : '')], places);
  }

  function vector(inp, places, dims) {
    var unit = inp.unit === undefined ? '' : String(inp.unit).trim(), labs = ['x', 'y', 'z'], keys = ['x', 'y', 'z'], vals = [], i;
    for (i = 0; i < dims; i++) { var p = parse('the ' + labs[i] + ' component', inp[keys[i]]); if (p.hint) return hint(p.hint); if (p.error) return fail(p.error); vals.push(p); }
    var sqs = vals.map(function (p) { return O.mul(p.v, p.v); }), S = sqs.reduce(function (s, q) { return O.add(s, q); }, R(0n)), u2 = sq(unit), core = inner(rs(S), 2, '', places);
    if (!core.ok) return core;
    var rows = vals.map(function (p, j) { return ['V' + labs[j], withUnit(p.typed, unit), 'Component']; });
    vals.forEach(function (p, j) { rows.push(['V' + labs[j] + '²', withUnit(rs(sqs[j]), u2), 'Component squared']); });
    rows.push(['Sum of squares', withUnit(rs(S), u2), 'The radicand'], ['Magnitude |V|', withUnit(core.exact, unit), core.perfect ? 'Exact' : 'Simplest radical form'], ['Decimal', withUnit((core.decimalExact ? '' : '≈ ') + core.decimal, unit), core.decimalExact ? 'Exact, it ends' : 'Rounded to ' + core.decimalPlaces + ' places']);
    var tail = ['Vector (' + vals.map(function (p) { return U(p.typed); }).join(', ') + ')' + (unit ? ' ' + unit : '')];
    if (dims === 2 && S.n !== 0n) { var d = degrees(vals[1].v, vals[0].v); rows.push(['Direction', '≈ ' + ang(d), 'atan2(Vy, Vx) from the +x axis, double-precision trigonometry']); tail.push('Direction ≈ ' + ang(d)); }
    var lead = ['Formula: |V| = √(' + labs.slice(0, dims).map(function (l) { return 'V' + l + '²'; }).join(' + ') + ').', 'Substitute: |V| = √(' + vals.map(function (p) { return U(p.typed) + '²'; }).join(' + ') + ') = √(' + sqs.map(rs).join(' + ') + ') = √' + rs(S) + '.'];
    var extra = vals.map(function (p, j) { return ['The magnitude is at least |V' + labs[j] + '|: |V|² = ' + rs(S) + ' ≥ V' + labs[j] + '² = ' + rs(sqs[j]), O.sgn(O.sub(S, sqs[j])) >= 0]; });
    return finish(dims === 2 ? 'vec2' : 'vec3', '|V|', unit, core, lead, rows, extra, tail, places);
  }

  function gm(inp, places) {
    var unit = inp.unit === undefined ? '' : String(inp.unit).trim();
    if (blank(inp.list)) return hint('Enter two or more positive values separated by commas, spaces or new lines.');
    var parts = String(inp.list).split(/[\s,;]+/).filter(function (t) { return t !== ''; });
    if (parts.length < 2) return hint('Enter at least two values for a geometric mean.');
    if (parts.length > MAXN) return fail('Use at most ' + MAXN + ' values.');
    var vals = [], i;
    for (i = 0; i < parts.length; i++) { var p = parse('value ' + (i + 1), parts[i]); if (p.error) return fail(p.error); if (O.sgn(p.v) < 0) return fail('The geometric mean is defined for positive values. Value ' + (i + 1) + ' (' + U(parts[i]) + ') is negative.', { badField: 'list' }); vals.push(p); }
    var n = vals.length, P = vals.reduce(function (s, p) { return O.mul(s, p.v); }, R(1n)), sum = vals.reduce(function (s, p) { return O.add(s, p.v); }, R(0n)), AM = O.div ? O.div(sum, R(BigInt(n))) : R(sum.n, sum.d * BigInt(n));
    if (String(P.n).length + String(P.d).length > MAXPROD * 2) return fail('The product of these values has too many digits for an exact root (' + (String(P.n).length + String(P.d).length) + ' digits). Use fewer values or smaller numbers.');
    var core = inner(rs(P), n, '', places); if (!core.ok) return core;
    var K = BigInt(n), mn = vals[0].v, mx = vals[0].v;
    vals.forEach(function (p) { if (O.sgn(O.sub(p.v, mn)) < 0) mn = p.v; if (O.sgn(O.sub(p.v, mx)) > 0) mx = p.v; });
    function pw(q) { return R(q.n ** K, q.d ** K); }
    function le(a, b) { return a.n * b.d <= b.n * a.d; }
    var amDec = RS.solve({ coeff: rs(AM), radicand: '1', index: 1, places: places });
    var rows = [['Number of values n', String(n), 'The root index'], ['Product x₁x₂…xₙ', rs(P), 'The radicand'], ['Geometric mean', withUnit(core.exact, unit), core.perfect ? 'Exact' : 'Simplest radical form'],
      ['Decimal', withUnit((core.decimalExact ? '' : '≈ ') + core.decimal, unit), core.decimalExact ? 'Exact, it ends' : 'Rounded to ' + core.decimalPlaces + ' places'], ['Arithmetic mean', withUnit(rs(AM) + (amDec.ok && !amDec.decimalExact ? ' ≈ ' + amDec.decimal : ''), unit), 'Never below the geometric mean'], ['Smallest and largest', withUnit(rs(mn) + ' and ' + rs(mx), unit), 'The geometric mean lies between them']];
    var lead = ['Formula: GM = ⁿ√(x₁ × x₂ × … × xₙ), the n-th root of the product of n positive values.', 'There are n = ' + n + ' values: ' + parts.map(U).join(', ') + '. Their product is ' + rs(P) + ', so GM = ' + (n === 2 ? '√' : n === 3 ? '∛' : 'the ' + n + 'th root of ') + rs(P) + '.'];
    var extra = [['The geometric mean lies between the smallest and largest value: ' + rs(mn) + '^' + n + ' ≤ ' + rs(P) + ' ≤ ' + rs(mx) + '^' + n, le(pw(mn), P) && le(P, pw(mx))], ['The geometric mean does not exceed the arithmetic mean (AM–GM): ' + rs(P) + ' ≤ (' + rs(AM) + ')^' + n, le(P, pw(AM))]];
    return finish('gm', 'GM', unit, core, lead, rows, extra, ['Geometric mean of ' + n + ' values: ' + parts.map(U).join(', ')], places);
  }

  function power(inp, places) {
    var find = inp.find === 'voltage' ? 'voltage' : 'current', a = parse('the power P', inp.p), b = parse('the resistance R', inp.r);
    if (a.hint || a.error) return a.hint ? hint(a.hint) : fail(a.error);
    if (b.hint || b.error) return b.hint ? hint(b.hint) : fail(b.error);
    var P = a.v, Rr = b.v;
    if (O.sgn(P) < 0) return fail('Power dissipated in a resistance cannot be negative. Enter P as a value of 0 or more.', { badField: 'p' });
    if (O.sgn(Rr) <= 0) return fail('Resistance must be greater than zero. A zero or negative resistance has no meaning for a resistor, and the current formula divides by R.', { badField: 'r' });
    var cur = find === 'current', rad = cur ? O.div(P, Rr) : O.mul(P, Rr), unit = cur ? 'A' : 'V', name = cur ? 'I' : 'V', radU = cur ? 'A²' : 'V²';
    var core = inner(rs(rad), 2, '', places); if (!core.ok) return core;
    var rows = [['Power P', withUnit(a.typed, 'W'), 'Entered'], ['Resistance R', withUnit(b.typed, 'Ω'), 'Entered'], [cur ? 'P / R' : 'P × R', withUnit(rs(rad), radU), 'The radicand'],
      [cur ? 'Current I' : 'Voltage V', withUnit(core.exact, unit), core.perfect ? 'Exact' : 'Simplest radical form'], ['Decimal', withUnit((core.decimalExact ? '' : '≈ ') + core.decimal, unit), core.decimalExact ? 'Exact, it ends' : 'Rounded to ' + core.decimalPlaces + ' places']];
    var other = inner(rs(cur ? O.mul(P, Rr) : O.div(P, Rr)), 2, '', places);
    if (other.ok) rows.push([cur ? 'Voltage V = √(P × R)' : 'Current I = √(P / R)', withUnit(other.exact, cur ? 'V' : 'A'), (cur ? 'Also equals I × R' : 'Also equals V / R') + (other.perfect ? '; exact' : '; ≈ ' + other.decimal)]);
    var lead = cur ? ['Power in a resistance is P = I² × R, so I = √(P / R).', 'Substitute: I = √(' + a.typed + ' / ' + b.typed + ') = √' + rs(rad) + '.'] : ['Power in a resistance is P = V² / R, so V = √(P × R).', 'Substitute: V = √(' + a.typed + ' × ' + b.typed + ') = √' + rs(rad) + '.'];
    var back = cur ? O.mul(rad, Rr) : O.div(rad, Rr);
    var extra = [[cur ? 'Power back from the result: I² × R = ' + rs(rad) + ' × ' + rs(Rr) + ' = ' + rs(back) + ' W, the power entered' : 'Power back from the result: V² / R = ' + rs(rad) + ' / ' + rs(Rr) + ' = ' + rs(back) + ' W, the power entered', O.sgn(O.sub(back, P)) === 0]];
    var tail = ['Resistor: P = ' + a.typed + ' W, R = ' + b.typed + ' Ω'];
    return finish('power', name, unit, core, lead, rows, extra, tail, places);
  }

  function volume(inp, places) {
    var unit = inp.unit === undefined ? 'm' : String(inp.unit).trim(), a = parse('the volume', inp.v);
    if (a.hint || a.error) return a.hint ? hint(a.hint) : fail(a.error);
    if (O.sgn(a.v) < 0) return fail('A volume cannot be negative. Enter V as a value of 0 or more.', { badField: 'v' });
    var V = a.v, u2 = sq(unit), u3 = unit ? unit + '³' : '';
    var core = inner(rs(V), 3, '', places); if (!core.ok) return core;
    var V2 = O.mul(V, V), face = inner(rs(V2), 3, '', places), surf = inner(rs(V2), 3, '6', places);
    var rows = [['Volume V', withUnit(a.typed, u3), 'Entered'], ['Edge a = ∛V', withUnit(core.exact, unit), core.perfect ? 'Exact' : 'Simplest radical form'], ['Decimal', withUnit((core.decimalExact ? '' : '≈ ') + core.decimal, unit), core.decimalExact ? 'Exact, it ends' : 'Rounded to ' + core.decimalPlaces + ' places']];
    if (face.ok) rows.push(['Face area a² = ∛(V²)', withUnit(face.exact, u2), face.perfect ? 'Exact' : '≈ ' + face.decimal]);
    if (surf.ok) rows.push(['Surface area 6a²', withUnit(surf.exact, u2), surf.perfect ? 'Exact' : '≈ ' + surf.decimal]);
    var lead = ['A cube of edge a has volume V = a³, so a = ∛V.', 'Substitute: a = ∛' + rs(V) + '.'];
    var extra = []; if (face.ok) extra.push(['The face area cubed gives V²: (a²)³ = ' + rs(V2) + ' = V², so a² is confirmed from the volume', face.verifyOk]);
    var tail = ['Cube of volume ' + a.typed + (u3 ? ' ' + u3 : '')];
    return finish('volume', 'a', unit, core, lead, rows, extra, tail, places);
  }

  function stdev(inp, places) {
    var unit = inp.unit === undefined ? '' : String(inp.unit).trim(), sample = inp.kind === 'sample';
    if (blank(inp.list)) return hint('Enter two or more values separated by commas, spaces or new lines.');
    var parts = String(inp.list).split(/[\s,;]+/).filter(function (t) { return t !== ''; });
    if (parts.length < 2) return hint('Enter at least two values for a standard deviation.');
    if (parts.length > MAXN) return fail('Use at most ' + MAXN + ' values.');
    var vals = [], i;
    for (i = 0; i < parts.length; i++) { var p = parse('value ' + (i + 1), parts[i]); if (p.error) return fail(p.error); vals.push(p.v); }
    var n = vals.length, sum = vals.reduce(function (s, v) { return O.add(s, v); }, R(0n)), mean = R(sum.n, sum.d * BigInt(n));
    var devs = vals.map(function (v) { return O.sub(v, mean); }), SS = devs.reduce(function (s, d) { return O.add(s, O.mul(d, d)); }, R(0n)), dn = BigInt(sample ? n - 1 : n), vr = R(SS.n, SS.d * dn);
    if (String(vr.n).length + String(vr.d).length > MAXPROD * 2) return fail('The variance of these values has too many digits for an exact root. Use fewer values or shorter numbers.');
    var core = inner(rs(vr), 2, '', places); if (!core.ok) return core;
    var u2 = sq(unit), sym = sample ? 's' : 'σ', kind = sample ? 'sample' : 'population', div = sample ? 'n − 1' : 'n';
    var zero = devs.reduce(function (s, d) { return O.add(s, d); }, R(0n));
    var rows = [['Number of values n', String(n), 'Divisor ' + div + ' = ' + dn], ['Mean', withUnit(rs(mean), unit), 'Exact'], ['Sum of squared deviations', withUnit(rs(SS), u2), 'Σ(x − mean)²'], [(sample ? 'Sample' : 'Population') + ' variance', withUnit(rs(vr), u2), 'Sum of squares ÷ ' + dn + ' (the radicand)'],
      [(sample ? 'Sample' : 'Population') + ' standard deviation ' + sym, withUnit(core.exact, unit), core.perfect ? 'Exact' : 'Simplest radical form'], ['Decimal', withUnit((core.decimalExact ? '' : '≈ ') + core.decimal, unit), core.decimalExact ? 'Exact, it ends' : 'Rounded to ' + core.decimalPlaces + ' places']];
    var lead = ['Formula (' + kind + '): ' + sym + ' = √(Σ(x − mean)² / ' + div + ').', 'There are n = ' + n + ' values: ' + parts.map(U).join(', ') + '. Their mean is ' + rs(mean) + '.', 'The squared deviations from the mean add to ' + rs(SS) + ', so the ' + kind + ' variance is ' + rs(SS) + ' / ' + dn + ' = ' + rs(vr) + ' and ' + sym + ' = √' + rs(vr) + '.'];
    var extra = [['The deviations from the mean add to zero exactly: Σ(x − mean) = ' + rs(zero), zero.n === 0n], ['Variance × ' + dn + ' returns the sum of squared deviations: ' + rs(vr) + ' × ' + dn + ' = ' + rs(O.mul(vr, R(dn))), O.sgn(O.sub(O.mul(vr, R(dn)), SS)) === 0]];
    return finish('stdev', sym, unit, core, lead, rows, extra, [kind.charAt(0).toUpperCase() + kind.slice(1) + ' standard deviation of ' + n + ' values: ' + parts.map(U).join(', ')], places);
  }

  function solve(input) {
    input = input || {};
    var places = parsePlaces(input.places);
    if (places === null) return fail('Decimal places must be a whole number from 0 to ' + RS.MAXPLACES + '.');
    var t = input.tool;
    if (t === 'impedance') return impedance(input, places);
    if (t === 'rms') return rms(input, places);
    if (t === 'vec2') return vector(input, places, 2);
    if (t === 'vec3') return vector(input, places, 3);
    if (t === 'gm') return gm(input, places);
    if (t === 'power') return power(input, places);
    if (t === 'volume') return volume(input, places);
    if (t === 'stdev') return stdev(input, places);
    return fail('Choose one of: impedance, rms, vec2, vec3, gm, power, volume, stdev.', { badTool: true });
  }
  var api = { solve: solve, MAXN: MAXN, DEFPLACES: RS.DEFPLACES, MAXPLACES: RS.MAXPLACES, TOOLS: ['impedance', 'rms', 'vec2', 'vec3', 'gm', 'power', 'volume', 'stdev'] };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EngRoot = api;
})(typeof self !== 'undefined' ? self : this);
