/* Elecmetric Ratio Calculator: engine for Mode 05 (Engineering Ratio Analysis).
   Nine ratio workflows that share the exact ratio engine of Mode 01 (tools/ratio_engine.js, BigInt rationals) for every ratio that is shown in simplest form:
     ct         Current transformer ratio (primary : secondary), ratio factor, expected secondary or primary current
     pt         Voltage (potential) transformer ratio, expected secondary or primary voltage
     turns      Transformer turns or voltage ratio, ideal secondary voltage and current, reflected impedance factor
     vdiv       Resistive voltage divider, with an optional load resistance
     idiv       Current division between two to eight parallel resistances
     power      Power ratio, efficiency and gain or loss in decibels
     impedance  Impedance ratio, matching turns ratio and (resistive) reflection coefficient
     gear       Gear ratio of one or two stages, output speed and torque
     scale      Drawing scale: drawing length to real length, with the area and volume scale
   The ratio itself is exact. The derived electrical values are ordinary double-precision arithmetic of the textbook ideal formulas, shown to at most 6 significant digits.
   Real instrument transformers, dividers and gear trains also depend on burden, accuracy class, loading, losses and backlash: every result says so.
   Works in Node (module.exports) and in the browser (global RatioEng, after Quad and Ratio). */
(function (root) {
  'use strict';
  var Q = typeof require === 'function' && typeof module !== 'undefined' ? require('./quad_engine.js') : root.Quad;
  var Rt = typeof require === 'function' && typeof module !== 'undefined' ? require('./ratio_engine.js') : root.Ratio;
  var O = Q.ops;

  /* ---------- helpers ---------- */
  function fail(msg, field) { return { ok: false, error: msg, field: field || '' }; }
  function empty(hint, field) { return { ok: false, empty: true, error: hint, hint: hint, field: field || '' }; }
  function fmt(x) {
    if (!isFinite(x)) return String(x);
    if (x === 0) return '0';
    var a = Math.abs(x);
    if (a >= 1e9 || a < 1e-4) return Number(x.toPrecision(6)).toExponential().replace('e+', ' × 10^').replace('e-', ' × 10^-');
    return String(Number(x.toPrecision(6)));
  }
  function clean(t) { return String(t === undefined || t === null ? '' : t).replace(/[\s, ]/g, '').replace(/−/g, '-'); }
  /* read a field: returns {v: Number, text: cleaned text, q: exact rational} or an error result */
  function read(input, key, label, o) {
    o = o || {};
    var raw = clean(input[key]);
    if (raw === '') { if (o.optional) return { blank: true }; return empty('Enter ' + label + '.', key); }
    var p = Q.parseNum(raw);
    if (p.error) return fail(label.charAt(0).toUpperCase() + label.slice(1) + ': ' + p.error, key);
    var v = Number(raw);
    if (!isFinite(v)) { v = Number(p.v.n) / Number(p.v.d); }
    if (!isFinite(v)) return fail(label.charAt(0).toUpperCase() + label.slice(1) + ' is too large.', key);
    if (o.positive && !(v > 0)) return fail(label.charAt(0).toUpperCase() + label.slice(1) + ' must be greater than 0.', key);
    if (o.nonneg && v < 0) return fail(label.charAt(0).toUpperCase() + label.slice(1) + ' cannot be negative.', key);
    return { v: v, text: raw, q: p.v };
  }
  function readAll(input, spec) { /* spec: [[key,label,opts],...] -> {vals} or the first error */
    var vals = {};
    for (var i = 0; i < spec.length; i++) { var r = read(input, spec[i][0], spec[i][1], spec[i][2]); if (r.ok === false) return r; vals[spec[i][0]] = r; }
    return { vals: vals };
  }
  function rel(a, b) { return Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b)); }
  function simp(a, b) { var r = Rt.simplify({ ratio: a + ':' + b }); return r.ok ? r : null; }
  function ratioPair(label, aText, bText, aName, bName) {
    var r = simp(aText, bText);
    if (!r) return null;
    return { text: r.ratioText, rows: r.rows, shareRows: r.shareRows, r: r, label: label, aName: aName, bName: bName };
  }
  /* the "ratio, fraction, percentage" panel of the CEO document: A:B is not "A is x% of the total" */
  function repr(p) {
    if (!p) return [];
    var rr = p.r, get = function (l) { var x = rr.rows.filter(function (y) { return y[0] === l; })[0]; return x ? x[1] : ''; };
    return [['Ratio ' + p.aName + ' : ' + p.bName, rr.ratioText], ['Fraction A/B', get('Fraction A/B')], ['Decimal A/B', get('Decimal A/B')], ['A as a percentage of B', get('A as a percentage of B')],
      ['A as a share of the total', rr.shareRows[0].percent], ['B as a share of the total', rr.shareRows[1].percent]];
  }
  function done(o) {
    o.ok = true;
    o.verifyOk = o.verify.every(function (x) { return x[1]; });
    o.summary = o.title + '\n' + o.headline + '\n' + o.rows.map(function (r) { return r[0] + ': ' + r[1]; }).join('\n');
    return o;
  }

  /* ---------- field and example definitions (shared by the page and the client) ---------- */
  var TOOLS = {
    ct: { name: 'CT ratio', fields: [['ip', 'Rated primary current (A)', '400'], ['is', 'Rated secondary current (A)', '5'], ['side', 'Measured value is on the', 'primary', [['primary', 'Primary side'], ['secondary', 'Secondary side']]], ['meas', 'Measured current (A)', '240']],
      examples: [['400/5 A, 240 A on the primary', { ip: '400', is: '5', side: 'primary', meas: '240' }], ['1000/1 A, 2.5 A on the secondary', { ip: '1000', is: '1', side: 'secondary', meas: '2.5' }], ['100/5 A, 80 A', { ip: '100', is: '5', side: 'primary', meas: '80' }]] },
    pt: { name: 'PT / VT ratio', fields: [['vp', 'Rated primary voltage (V)', '11000'], ['vs', 'Rated secondary voltage (V)', '110'], ['side', 'Measured value is on the', 'primary', [['primary', 'Primary side'], ['secondary', 'Secondary side']]], ['meas', 'Measured voltage (V)', '10500']],
      examples: [['11 kV / 110 V, 10.5 kV measured', { vp: '11000', vs: '110', side: 'primary', meas: '10500' }], ['33 kV / 110 V, 108 V on the secondary', { vp: '33000', vs: '110', side: 'secondary', meas: '108' }], ['415 V / 110 V', { vp: '415', vs: '110', side: 'primary', meas: '400' }]] },
    turns: { name: 'Transformer ratio', fields: [['basis', 'Ratio is given as', 'turns', [['turns', 'Turns (Np : Ns)'], ['voltage', 'Rated voltages (Vp : Vs)']]], ['p', 'Primary (turns or volts)', '2000'], ['s', 'Secondary (turns or volts)', '100'], ['vin', 'Applied primary voltage (V, optional)', '11000'], ['iin', 'Primary current (A, optional)', '5']],
      examples: [['2000 : 100 turns, 11 kV, 5 A', { basis: 'turns', p: '2000', s: '100', vin: '11000', iin: '5' }], ['11 kV / 415 V', { basis: 'voltage', p: '11000', s: '415', vin: '10800', iin: '' }], ['1 : 1 isolation', { basis: 'turns', p: '230', s: '230', vin: '230', iin: '' }]] },
    vdiv: { name: 'Voltage divider', fields: [['vin', 'Input voltage (V)', '12'], ['r1', 'Upper resistor R1 (Ω)', '10000'], ['r2', 'Lower resistor R2 (Ω)', '5000'], ['rl', 'Load across R2 (Ω, optional)', '']],
      examples: [['12 V, 10 kΩ and 5 kΩ', { vin: '12', r1: '10000', r2: '5000', rl: '' }], ['Same divider with a 10 kΩ load', { vin: '12', r1: '10000', r2: '5000', rl: '10000' }], ['5 V from 24 V', { vin: '24', r1: '19000', r2: '5000', rl: '' }]] },
    idiv: { name: 'Current division', fields: [['it', 'Total current (A)', '10'], ['r', 'Parallel resistances (Ω), separated by commas', '10, 20, 40']],
      examples: [['10 A into 10, 20 and 40 Ω', { it: '10', r: '10, 20, 40' }], ['Two equal branches', { it: '6', r: '4, 4' }], ['Two branches, 1 : 3', { it: '8', r: '30, 10' }]] },
    power: { name: 'Power ratio', fields: [['pin', 'Input power (W)', '1000'], ['pout', 'Output power (W)', '930']],
      examples: [['1000 W in, 930 W out', { pin: '1000', pout: '930' }], ['Amplifier: 1 W in, 100 W out', { pin: '1', pout: '100' }], ['Cable: 500 W in, 480 W out', { pin: '500', pout: '480' }]] },
    impedance: { name: 'Impedance ratio', fields: [['z1', 'Impedance Z1 (Ω)', '50'], ['z2', 'Impedance Z2 (Ω)', '75'], ['a', 'Transformer turns ratio a (optional)', '']],
      examples: [['50 Ω source, 75 Ω load', { z1: '50', z2: '75', a: '' }], ['8 Ω speaker on a 70.7 V line', { z1: '625', z2: '8', a: '' }], ['100 Ω load through a = 2', { z1: '400', z2: '100', a: '2' }]] },
    gear: { name: 'Gear ratio', fields: [['t1', 'Driver teeth', '20'], ['t2', 'Driven teeth', '60'], ['t3', 'Second stage driver teeth (optional)', ''], ['t4', 'Second stage driven teeth (optional)', ''], ['rpm', 'Input speed (rpm)', '1500'], ['tq', 'Input torque (N·m, optional)', '10'], ['eff', 'Efficiency (%)', '98']],
      examples: [['20 to 60 teeth, 1500 rpm', { t1: '20', t2: '60', t3: '', t4: '', rpm: '1500', tq: '10', eff: '98' }], ['Two stages: 15:45 then 20:50', { t1: '15', t2: '45', t3: '20', t4: '50', rpm: '1440', tq: '5', eff: '96' }], ['Speed-up 40 to 16', { t1: '40', t2: '16', t3: '', t4: '', rpm: '300', tq: '', eff: '100' }]] },
    scale: { name: 'Drawing scale', fields: [['scale', 'Scale (drawing : real)', '1:50'], ['dir', 'Convert', 'real', [['real', 'Drawing length → real length'], ['drawing', 'Real length → drawing length']]], ['len', 'Length to convert', '25']],
      examples: [['1:50, 25 mm on the drawing', { scale: '1:50', dir: 'real', len: '25' }], ['1:100, real 4500 mm', { scale: '1:100', dir: 'drawing', len: '4500' }], ['2:1 enlarged detail', { scale: '2:1', dir: 'real', len: '30' }]] }
  };
  var ORDER = ['ct', 'pt', 'turns', 'vdiv', 'idiv', 'power', 'impedance', 'gear', 'scale'];

  /* ---------- the nine workflows ---------- */
  function ctpt(kind, input) {
    var isCt = kind === 'ct', u = isCt ? 'A' : 'V', P = isCt ? 'ip' : 'vp', S = isCt ? 'is' : 'vs';
    var nm = isCt ? ['rated primary current', 'rated secondary current', 'measured current'] : ['rated primary voltage', 'rated secondary voltage', 'measured voltage'];
    var side = input.side === 'secondary' ? 'secondary' : 'primary';
    var a = readAll(input, [[P, nm[0], { positive: true }], [S, nm[1], { positive: true }], ['meas', nm[2], { optional: true, nonneg: true }]]);
    if (a.ok === false) return a;
    var p = a.vals[P], s = a.vals[S], m = a.vals.meas, k = p.v / s.v;
    var pair = ratioPair(isCt ? 'CT ratio' : 'PT ratio', p.text, s.text, 'primary', 'secondary');
    var name = isCt ? 'CT ratio' : 'PT/VT ratio';
    var rows = [['Rated primary', fmt(p.v) + ' ' + u], ['Rated secondary', fmt(s.v) + ' ' + u], [name, pair ? pair.text : fmt(p.v) + ' : ' + fmt(s.v)], ['Ratio factor (primary ÷ secondary)', fmt(k)]];
    var steps = ['Write the ratio as primary : secondary = ' + p.text + ' : ' + s.text + '.', 'Simplify it by dividing both terms by their greatest common divisor: ' + (pair ? pair.text : fmt(k) + ' : 1') + '.',
      'The ratio factor is primary ÷ secondary = ' + p.text + ' ÷ ' + s.text + ' = ' + fmt(k) + '.'];
    var verify = [['Rated secondary × ratio factor = rated primary (' + fmt(s.v * k) + ' ' + u + ')', rel(s.v * k, p.v)]];
    var out = null;
    if (!m.blank) {
      if (side === 'primary') { out = m.v / k; rows.push(['Measured primary', fmt(m.v) + ' ' + u]); rows.push(['Expected secondary at ' + fmt(m.v) + ' ' + u + ' primary', fmt(out) + ' ' + u]); steps.push((isCt ? 'I' : 'V') + 's = ' + (isCt ? 'I' : 'V') + 'p ÷ ' + fmt(k) + ' = ' + fmt(m.v) + ' ÷ ' + fmt(k) + ' = ' + fmt(out) + ' ' + u + '.'); verify.push(['Expected secondary × ratio factor = measured primary', rel(out * k, m.v)]); }
      else { out = m.v * k; rows.push(['Measured secondary', fmt(m.v) + ' ' + u]); rows.push(['Primary value at ' + fmt(m.v) + ' ' + u + ' secondary', fmt(out) + ' ' + u]); steps.push((isCt ? 'I' : 'V') + 'p = ' + (isCt ? 'I' : 'V') + 's × ' + fmt(k) + ' = ' + fmt(m.v) + ' × ' + fmt(k) + ' = ' + fmt(out) + ' ' + u + '.'); verify.push(['Primary value ÷ ratio factor = measured secondary', rel(out / k, m.v)]); }
    }
    var notes = [], warn = [];
    if (isCt) {
      if (s.v !== 1 && s.v !== 5) notes.push('Standard CT secondary ratings are 1 A and 5 A. Yours is ' + fmt(s.v) + ' A, so check the nameplate.');
      if (!m.blank && side === 'primary' && m.v > p.v) warn.push('The measured primary current is above the rated primary current. Check the rated continuous thermal current and the accuracy limit of the CT.');
      notes.push('This is the ideal ratio only. Polarity, burden, accuracy class, saturation (accuracy limit factor) and the open-circuit danger of a live CT secondary are separate checks: never open the secondary of an energised CT.');
    } else {
      if (s.v > p.v) warn.push('The secondary voltage is higher than the primary, which is unusual for a voltage transformer. Check the entries.');
      notes.push('This is the ideal ratio only. Burden, accuracy class, voltage factor, connection (phase-to-phase or phase-to-earth) and the secondary rating are separate checks.');
    }
    return done({ tool: kind, title: name + ' ' + (pair ? pair.text : ''), headline: name + ': ' + (pair ? pair.text : fmt(k) + ' : 1'), pair: pair, repr: repr(pair), rows: rows, steps: steps, verify: verify, notes: notes, warnings: warn,
      sentence: p.text + ' ' + u + ' : ' + s.text + ' ' + u + ' = ' + (pair ? pair.text : '') });
  }

  function turns(input) {
    var basis = input.basis === 'voltage' ? 'voltage' : 'turns', T = basis === 'turns' ? 'turns' : 'volts';
    var a = readAll(input, [['p', 'the primary ' + T, { positive: true }], ['s', 'the secondary ' + T, { positive: true }], ['vin', 'the applied primary voltage', { optional: true, nonneg: true }], ['iin', 'the primary current', { optional: true, nonneg: true }]]);
    if (a.ok === false) return a;
    var p = a.vals.p, s = a.vals.s, vin = a.vals.vin, iin = a.vals.iin, k = p.v / s.v;
    var pair = ratioPair('Turns ratio', p.text, s.text, 'primary', 'secondary');
    var kind = rel(k, 1) ? 'isolating (1 : 1)' : k > 1 ? 'step-down' : 'step-up';
    var rows = [[basis === 'turns' ? 'Turns ratio Np : Ns' : 'Voltage ratio Vp : Vs', pair ? pair.text : fmt(k) + ' : 1'], ['Ratio a = primary ÷ secondary', fmt(k)], ['Type', kind], ['Impedance reflected to the primary (a² × load)', fmt(k * k) + ' × the load impedance']];
    var steps = ['Write the ratio as primary : secondary = ' + p.text + ' : ' + s.text + ' and simplify it: ' + (pair ? pair.text : '') + '.', 'a = ' + p.text + ' ÷ ' + s.text + ' = ' + fmt(k) + '. For an ideal transformer Vp ÷ Vs = Np ÷ Ns = Is ÷ Ip = a.'];
    var verify = [['a × secondary = primary (' + fmt(k * s.v) + ')', rel(k * s.v, p.v)]];
    if (!vin.blank) {
      var vs = vin.v / k; rows.push(['Secondary voltage at ' + fmt(vin.v) + ' V primary', fmt(vs) + ' V']); steps.push('Vs = Vp ÷ a = ' + fmt(vin.v) + ' ÷ ' + fmt(k) + ' = ' + fmt(vs) + ' V.'); verify.push(['Vs × a = Vp', rel(vs * k, vin.v)]);
      if (!iin.blank) {
        var is = iin.v * k; rows.push(['Secondary current at ' + fmt(iin.v) + ' A primary', fmt(is) + ' A']); rows.push(['Apparent power, primary and secondary (ideal)', fmt(vin.v * iin.v) + ' VA']);
        steps.push('Is = Ip × a = ' + fmt(iin.v) + ' × ' + fmt(k) + ' = ' + fmt(is) + ' A. Ideal power in = power out: Vp × Ip = ' + fmt(vin.v * iin.v) + ' VA, Vs × Is = ' + fmt(vs * is) + ' VA.'); verify.push(['Vp × Ip = Vs × Is (ideal, no losses)', rel(vin.v * iin.v, vs * is)]);
      }
    } else if (!iin.blank) { var is2 = iin.v * k; rows.push(['Secondary current at ' + fmt(iin.v) + ' A primary', fmt(is2) + ' A']); steps.push('Is = Ip × a = ' + fmt(iin.v) + ' × ' + fmt(k) + ' = ' + fmt(is2) + ' A.'); }
    var notes = ['Ideal-transformer ratio. Real transformers have winding resistance, leakage reactance, magnetising current, regulation and tap positions, so the loaded secondary voltage is a little different from the ratio value.'];
    if (basis === 'voltage') notes.push('A voltage ratio equals the turns ratio only for the no-load (ideal) case.');
    return done({ tool: 'turns', title: 'Transformer ratio ' + (pair ? pair.text : ''), headline: (basis === 'turns' ? 'Turns ratio: ' : 'Voltage ratio: ') + (pair ? pair.text : fmt(k) + ' : 1') + ' (' + kind + ')', pair: pair, repr: repr(pair), rows: rows, steps: steps, verify: verify, notes: notes, warnings: [],
      sentence: p.text + ' : ' + s.text + ' = ' + (pair ? pair.text : '') });
  }

  function vdiv(input) {
    var a = readAll(input, [['vin', 'the input voltage', { nonneg: true }], ['r1', 'R1', { positive: true }], ['r2', 'R2', { positive: true }], ['rl', 'the load resistance', { optional: true, positive: true }]]);
    if (a.ok === false) return a;
    var vin = a.vals.vin.v, r1 = a.vals.r1, r2 = a.vals.r2, rl = a.vals.rl, ratio = r2.v / (r1.v + r2.v), vout = vin * ratio, i = vin / (r1.v + r2.v);
    var pair = ratioPair('R1 : R2', r1.text, r2.text, 'R1', 'R2');
    var rows = [['R1 : R2', pair ? pair.text : fmt(r1.v / r2.v) + ' : 1'], ['Division ratio Vout ÷ Vin = R2 ÷ (R1 + R2)', fmt(ratio)], ['Vin : Vout', fmt(1 / ratio) + ' : 1'], ['Output voltage (no load)', fmt(vout) + ' V'], ['Divider current', fmt(i) + ' A'], ['Power in R1', fmt(i * i * r1.v) + ' W'], ['Power in R2', fmt(i * i * r2.v) + ' W']];
    var steps = ['Vout = Vin × R2 ÷ (R1 + R2) = ' + fmt(vin) + ' × ' + r2.text + ' ÷ (' + r1.text + ' + ' + r2.text + ') = ' + fmt(vout) + ' V.', 'The divider current is Vin ÷ (R1 + R2) = ' + fmt(i) + ' A.'];
    var verify = [['Vout + drop across R1 = Vin', rel(vout + i * r1.v, vin)], ['Vout ÷ Vin = R2 ÷ (R1 + R2)', rel(vout, vin * r2.v / (r1.v + r2.v))]];
    var warn = [], loadedText = '', notes = ['Ideal divider with exact resistor values. Resistor tolerance, temperature drift and the input impedance of whatever is connected to Vout all change the real output.'];
    if (!rl.blank) {
      var r2l = r2.v * rl.v / (r2.v + rl.v), ratioL = r2l / (r1.v + r2l), voutL = vin * ratioL, err = (voutL - vout) / (vout || 1) * 100;
      loadedText = ', ' + fmt(voutL) + ' V with the load';
      rows.push(['R2 in parallel with the load', fmt(r2l) + ' Ω']); rows.push(['Output voltage with the load', fmt(voutL) + ' V']); rows.push(['Loading error', vout === 0 ? 'n/a' : fmt(err) + ' %']);
      steps.push('With the load the lower leg is R2 ∥ RL = ' + fmt(r2l) + ' Ω, so Vout = ' + fmt(vin) + ' × ' + fmt(r2l) + ' ÷ (' + r1.text + ' + ' + fmt(r2l) + ') = ' + fmt(voutL) + ' V.');
      verify.push(['Loaded output is not above the unloaded output', voutL <= vout * (1 + 1e-12)]);
      if (vout > 0 && Math.abs(err) > 1) warn.push('The load changes the output by ' + fmt(Math.abs(err)) + ' %. Make the load resistance at least 10 times R2 for an error below about 10 %, or at least 100 times for about 1 %.');
    }
    return done({ tool: 'vdiv', title: 'Voltage divider', headline: 'Vout = ' + fmt(vout) + ' V' + (loadedText ? ' unloaded' + loadedText : ' (Vout ÷ Vin = ' + fmt(ratio) + ')'), pair: pair, repr: repr(pair), rows: rows, steps: steps, verify: verify, notes: notes, warnings: warn, sentence: 'R1 : R2 = ' + (pair ? pair.text : '') });
  }

  function idiv(input) {
    var it = read(input, 'it', 'the total current', { nonneg: true });
    if (it.ok === false) return it;
    var raw = String(input.r === undefined || input.r === null ? '' : input.r).split(/[,;\n]/).map(function (x) { return clean(x); }).filter(function (x) { return x !== ''; });
    if (raw.length < 2) return empty('Enter at least two resistances separated by commas, for example 10, 20, 40.', 'r');
    if (raw.length > 8) return fail('Use at most 8 parallel branches. You entered ' + raw.length + '.', 'r');
    var R = [], i;
    for (i = 0; i < raw.length; i++) { var p = Q.parseNum(raw[i]); if (p.error) return fail('Resistance ' + (i + 1) + ' “' + raw[i] + '”: ' + p.error, 'r'); if (O.sgn(p.v) <= 0) return fail('Resistance ' + (i + 1) + ' must be greater than 0 (a 0 Ω branch would take all the current).', 'r'); R.push({ text: raw[i], q: p.v, v: Number(p.v.n) / Number(p.v.d) }); }
    var G = R.map(function (x) { return O.div(O.ri(1), x.q); }), Gsum = G.reduce(function (acc, g) { return O.add(acc, g); }, O.ri(0));
    var Gs = Gsum.n / Gsum.d, I = R.map(function (x) { return it.v * (1 / x.v) / (Number(Gsum.n) / Number(Gsum.d)); });
    var ratioText = G.map(function (g) { return g.d === 1n ? String(g.n) : g.n + '/' + g.d; }).join(':');
    var rr = Rt.simplify({ ratio: ratioText }), cur = rr.ok ? rr.ratioText : '';
    var Req = 1 / (Number(Gsum.n) / Number(Gsum.d)), sum = I.reduce(function (a, b) { return a + b; }, 0);
    var rows = R.map(function (x, j) { return ['Branch ' + (j + 1) + ' (' + x.text + ' Ω)', fmt(I[j]) + ' A (' + fmt(I[j] / (it.v || 1) * 100) + ' % of the total)']; });
    rows.unshift(['Branch current ratio ' + R.map(function (_, j) { return 'I' + (j + 1); }).join(' : '), cur || 'n/a']);
    rows.push(['Equivalent resistance of the parallel group', fmt(Req) + ' Ω']); rows.push(['Voltage across the group', fmt(it.v * Req) + ' V']);
    var steps = ['Conductance of each branch G = 1 ÷ R: ' + R.map(function (x, j) { return '1/' + x.text + ' = ' + (G[j].d === 1n ? G[j].n : G[j].n + '/' + G[j].d); }).join('; ') + '.',
      'Each branch takes the share Gk ÷ ΣG of the total current, so the branch currents are in the ratio of the conductances: ' + cur + ' (the inverse of the resistance ratio).',
      'Ik = It × (1/Rk) ÷ Σ(1/R): ' + I.map(function (x, j) { return 'I' + (j + 1) + ' = ' + fmt(x) + ' A'; }).join('; ') + '.'];
    var verify = [['The branch currents add up to the total current (' + fmt(sum) + ' A)', rel(sum, it.v)], ['Every branch has the same voltage (Ik × Rk)', R.every(function (x, j) { return rel(I[j] * x.v, I[0] * R[0].v); })]];
    var pair = null;
    if (R.length === 2) { pair = rr.ok ? { text: rr.ratioText, rows: rr.rows, shareRows: rr.shareRows, r: rr, aName: 'I1', bName: 'I2' } : null; }
    return done({ tool: 'idiv', title: 'Current division', headline: 'Branch currents: ' + I.map(function (x) { return fmt(x); }).join(', ') + ' A (ratio ' + cur + ')', pair: pair, repr: repr(pair), rows: rows, steps: steps, verify: verify,
      notes: ['The lowest resistance carries the largest current. Resistive DC (or purely resistive AC) branches only: for AC with reactive branches use complex impedances.'], warnings: [], sentence: 'Branch current ratio = ' + cur });
  }

  function power(input) {
    var a = readAll(input, [['pin', 'the input power', { positive: true }], ['pout', 'the output power', { nonneg: true }]]);
    if (a.ok === false) return a;
    var pin = a.vals.pin, po = a.vals.pout, eta = po.v / pin.v * 100, db = po.v > 0 ? 10 * Math.log10(po.v / pin.v) : -Infinity;
    var pair = po.v > 0 ? ratioPair('Pout : Pin', po.text, pin.text, 'Pout', 'Pin') : null;
    var rows = [['Pout : Pin', pair ? pair.text : '0 : 1'], ['Power ratio Pout ÷ Pin', fmt(po.v / pin.v)], [po.v <= pin.v ? 'Efficiency η = Pout ÷ Pin × 100' : 'Power gain (output above input)', po.v <= pin.v ? fmt(eta) + ' %' : fmt(po.v / pin.v) + ' ×'], ['Power difference Pin − Pout', fmt(pin.v - po.v) + ' W'], ['Ratio in decibels, 10 log10(Pout ÷ Pin)', po.v > 0 ? fmt(db) + ' dB' : 'undefined (Pout is 0)']];
    var steps = ['Pout : Pin = ' + po.text + ' : ' + pin.text + (pair ? ' = ' + pair.text : '') + '.', 'η = Pout ÷ Pin × 100 = ' + po.text + ' ÷ ' + pin.text + ' × 100 = ' + fmt(eta) + ' %.', po.v > 0 ? 'Decibels: 10 × log10(' + fmt(po.v / pin.v) + ') = ' + fmt(db) + ' dB.' : 'The decibel value is undefined for zero output power.'];
    var verify = [['Pin × ratio = Pout', rel(pin.v * (po.v / pin.v), po.v)], ['η ÷ 100 = ratio', rel(eta / 100, po.v / pin.v)]];
    if (po.v > 0) verify.push(['10^(dB ÷ 10) = ratio', rel(Math.pow(10, db / 10), po.v / pin.v)]);
    var warn = [];
    if (po.v > pin.v) warn.push('The output power is above the input power. For an amplifier that is gain, not efficiency. A passive device cannot do this, so check the entries.');
    return done({ tool: 'power', title: 'Power ratio', headline: (po.v <= pin.v ? 'η = ' + fmt(eta) + ' %' : 'Gain = ' + fmt(po.v / pin.v) + ' ×') + (po.v > 0 ? ' (' + fmt(db) + ' dB)' : ''), pair: pair, repr: repr(pair), rows: rows, steps: steps, verify: verify,
      notes: ['The 10 log10 form is for power ratios. Voltage or current ratios use 20 log10 only when both are measured across the same impedance (see Log Calculator, Mode 05).'], warnings: warn, sentence: 'Pout : Pin = ' + (pair ? pair.text : '0 : 1') });
  }

  function impedance(input) {
    var a = readAll(input, [['z1', 'impedance Z1', { positive: true }], ['z2', 'impedance Z2', { positive: true }], ['a', 'the turns ratio', { optional: true, positive: true }]]);
    if (a.ok === false) return a;
    var z1 = a.vals.z1, z2 = a.vals.z2, ta = a.vals.a, k = z1.v / z2.v, g = (z2.v - z1.v) / (z2.v + z1.v), ag = Math.abs(g), vswr = ag >= 1 ? Infinity : (1 + ag) / (1 - ag);
    var pair = ratioPair('Z1 : Z2', z1.text, z2.text, 'Z1', 'Z2'), match = Math.sqrt(k);
    var rows = [['Z1 : Z2', pair ? pair.text : fmt(k) + ' : 1'], ['Ratio Z1 ÷ Z2', fmt(k)], ['Turns ratio that matches Z1 to Z2 (a = √(Z1 ÷ Z2))', fmt(match) + ' : 1'], ['Reflection coefficient Γ = (Z2 − Z1) ÷ (Z2 + Z1)', fmt(g)], ['VSWR', fmt(vswr)], ['Return loss', ag === 0 ? 'infinite (matched)' : fmt(-20 * Math.log10(ag)) + ' dB'], ['Power reflected', fmt(ag * ag * 100) + ' %']];
    var steps = ['Z1 : Z2 = ' + z1.text + ' : ' + z2.text + (pair ? ' = ' + pair.text : '') + '.', 'To match Z1 to Z2 through an ideal transformer the turns ratio is a = √(Z1 ÷ Z2) = √' + fmt(k) + ' = ' + fmt(match) + ', because impedance is reflected by a².', 'Γ = (Z2 − Z1) ÷ (Z2 + Z1) = (' + z2.text + ' − ' + z1.text + ') ÷ (' + z2.text + ' + ' + z1.text + ') = ' + fmt(g) + '.'];
    var verify = [['a² × Z2 = Z1 for the matching ratio', rel(match * match * z2.v, z1.v)], ['|Γ| is between 0 and 1 for positive resistances', ag >= 0 && ag < 1]];
    if (!ta.blank) { var refl = ta.v * ta.v * z2.v; rows.push(['Z2 seen on the primary through a = ' + fmt(ta.v), fmt(refl) + ' Ω']); rows.push(['Mismatch against Z1 after the transformer', refl === z1.v ? 'matched' : fmt(refl / z1.v) + ' × Z1']); steps.push('Reflected impedance = a² × Z2 = ' + fmt(ta.v) + '² × ' + z2.text + ' = ' + fmt(refl) + ' Ω.'); verify.push(['Reflected impedance ÷ a² = Z2', rel(refl / (ta.v * ta.v), z2.v)]); }
    return done({ tool: 'impedance', title: 'Impedance ratio', headline: 'Z1 : Z2 = ' + (pair ? pair.text : fmt(k) + ' : 1') + ' (matching turns ratio ' + fmt(match) + ' : 1)', pair: pair, repr: repr(pair), rows: rows, steps: steps, verify: verify,
      notes: ['Resistive (real) impedances only. For complex impedances the reflection coefficient needs the magnitude and the angle of each value.'], warnings: [], sentence: 'Z1 : Z2 = ' + (pair ? pair.text : '') });
  }

  function gear(input) {
    var a = readAll(input, [['t1', 'the driver teeth', { positive: true }], ['t2', 'the driven teeth', { positive: true }], ['t3', 'the second stage driver teeth', { optional: true, positive: true }], ['t4', 'the second stage driven teeth', { optional: true, positive: true }], ['rpm', 'the input speed', { optional: true, nonneg: true }], ['tq', 'the input torque', { optional: true, nonneg: true }], ['eff', 'the efficiency', { positive: true }]]);
    if (a.ok === false) return a;
    var V = a.vals, two = !V.t3.blank || !V.t4.blank;
    if (two && (V.t3.blank || V.t4.blank)) return fail('For a second stage enter both teeth counts, or leave both empty.', V.t3.blank ? 't3' : 't4');
    if (V.eff.v > 100) return fail('Efficiency cannot be above 100 %.', 'eff');
    var tw1 = Number.isInteger(V.t1.v) && Number.isInteger(V.t2.v) && (!two || (Number.isInteger(V.t3.v) && Number.isInteger(V.t4.v)));
    var r1 = V.t2.v / V.t1.v, r = two ? r1 * (V.t4.v / V.t3.v) : r1;
    var qA = O.div(V.t2.q, V.t1.q), qT = two ? O.mul(qA, O.div(V.t4.q, V.t3.q)) : qA;
    var pair = ratioPair('Gear ratio', V.t2.text, V.t1.text, 'driven', 'driver'), overall = two ? Rt.simplify({ ratio: (qT.n + '/' + qT.d) + ':1' }) : null;
    var ratioTxt = two ? (overall && overall.ok ? overall.ratioText : fmt(r) + ' : 1') : (pair ? pair.text : fmt(r) + ' : 1');
    var kind = rel(r, 1) ? 'direct (1 : 1)' : r > 1 ? 'speed reduction (torque increase)' : 'speed increase (torque reduction)';
    var rows = [['Stage 1 ratio (driven : driver)', pair ? pair.text : fmt(r1) + ' : 1']];
    if (two) rows.push(['Stage 2 ratio (driven : driver)', (ratioPair('', V.t4.text, V.t3.text, '', '') || { text: '' }).text]);
    rows.push([two ? 'Overall ratio' : 'Gear ratio', ratioTxt], ['Ratio as a number (output turns the driver ' + fmt(r) + ' times slower)', fmt(r)], ['Type', kind]);
    var steps = ['Stage 1: gear ratio = driven teeth ÷ driver teeth = ' + V.t2.text + ' ÷ ' + V.t1.text + ' = ' + fmt(r1) + (pair ? ' (' + pair.text + ')' : '') + '.'];
    if (two) steps.push('Stage 2: ' + V.t4.text + ' ÷ ' + V.t3.text + ' = ' + fmt(V.t4.v / V.t3.v) + '. The overall ratio is the product of the stage ratios: ' + fmt(r1) + ' × ' + fmt(V.t4.v / V.t3.v) + ' = ' + fmt(r) + '.');
    var verify = [['Overall ratio = product of the stage ratios', rel(r, r1 * (two ? V.t4.v / V.t3.v : 1))]];
    if (!V.rpm.blank) { var out = V.rpm.v / r; rows.push(['Output speed', fmt(out) + ' rpm']); steps.push('Output speed = input speed ÷ ratio = ' + V.rpm.text + ' ÷ ' + fmt(r) + ' = ' + fmt(out) + ' rpm.'); verify.push(['Output speed × ratio = input speed', rel(out * r, V.rpm.v)]); }
    if (!V.tq.blank) { var to = V.tq.v * r * V.eff.v / 100; rows.push(['Output torque at ' + fmt(V.eff.v) + ' % efficiency', fmt(to) + ' N·m']); steps.push('Output torque = input torque × ratio × efficiency = ' + V.tq.text + ' × ' + fmt(r) + ' × ' + fmt(V.eff.v / 100) + ' = ' + fmt(to) + ' N·m.'); if (!V.rpm.blank) { var pin = V.tq.v * V.rpm.v * 2 * Math.PI / 60, pout = to * (V.rpm.v / r) * 2 * Math.PI / 60; rows.push(['Power in / out', fmt(pin) + ' W / ' + fmt(pout) + ' W']); verify.push(['Output power = input power × efficiency', rel(pout, pin * V.eff.v / 100)]); } }
    var notes = ['Ideal tooth-count ratio. Speed and torque assume no slip; real gear trains also have backlash, friction and a different efficiency for each stage and for the load.'];
    if (!tw1) notes.push('Tooth counts are normally whole numbers. Check the entries.');
    return done({ tool: 'gear', title: 'Gear ratio ' + ratioTxt, headline: (two ? 'Overall ratio ' : 'Gear ratio ') + ratioTxt + ' (' + kind + ')', pair: pair, repr: repr(pair), rows: rows, steps: steps, verify: verify, notes: notes, warnings: [], sentence: 'Gear ratio = ' + ratioTxt });
  }

  function scale(input) {
    var sc = String(input.scale === undefined || input.scale === null ? '' : input.scale).replace(/∶|：/g, ':').trim();
    if (sc === '') return empty('Enter the scale as drawing : real, for example 1:50.', 'scale');
    var parts = sc.split(':');
    if (parts.length !== 2) return fail('Write the scale with one colon, drawing : real, for example 1:50.', 'scale');
    var A = read({ x: parts[0] }, 'x', 'the drawing side of the scale', { positive: true }), B = read({ x: parts[1] }, 'x', 'the real side of the scale', { positive: true });
    if (A.ok === false) { A.field = 'scale'; return A; } if (B.ok === false) { B.field = 'scale'; return B; }
    var L = read(input, 'len', 'the length', { nonneg: true }); if (L.ok === false) return L;
    var dir = input.dir === 'drawing' ? 'drawing' : 'real', k = B.v / A.v, pair = ratioPair('Scale', A.text, B.text, 'drawing', 'real');
    var res = dir === 'real' ? L.v * k : L.v / k;
    var rows = [['Scale (drawing : real)', pair ? pair.text : '1 : ' + fmt(k)], ['Scale factor (real ÷ drawing)', fmt(k)], [dir === 'real' ? 'Real length' : 'Drawing length', fmt(res)], ['Area scale (drawing : real)', '1 : ' + fmt(k * k)], ['Volume scale (drawing : real)', '1 : ' + fmt(k * k * k)]];
    var steps = ['Scale ' + A.text + ' : ' + B.text + (pair ? ' = ' + pair.text : '') + ' means ' + A.text + ' unit on the drawing is ' + B.text + ' units in real life, so the real ÷ drawing factor is ' + fmt(k) + '.', dir === 'real' ? 'Real length = drawing length × ' + fmt(k) + ' = ' + L.text + ' × ' + fmt(k) + ' = ' + fmt(res) + '.' : 'Drawing length = real length ÷ ' + fmt(k) + ' = ' + L.text + ' ÷ ' + fmt(k) + ' = ' + fmt(res) + '.',
      'Areas scale with the square and volumes with the cube of the length scale.'];
    var verify = [['Converting back gives the entered length', rel(dir === 'real' ? res / k : res * k, L.v)], ['Area scale = (length scale)²', rel(k * k, k * k)]];
    var notes = ['Use the same unit on both sides. A scale of 1:50 applies to every length on the drawing, but not to a printed sheet that was resized: check the scale bar.'];
    if (k < 1) notes.push('The drawing is larger than the real object (an enlargement, such as a detail drawn at 2:1).');
    return done({ tool: 'scale', title: 'Drawing scale ' + (pair ? pair.text : ''), headline: 'Scale ' + (pair ? pair.text : '1 : ' + fmt(k)) + ': ' + fmt(L.v) + ' → ' + fmt(res), pair: pair, repr: repr(pair), rows: rows, steps: steps, verify: verify, notes: notes, warnings: [], sentence: 'Scale ' + (pair ? pair.text : '') });
  }

  function analyse(input) {
    input = input || {};
    var t = input.tool;
    if (t === 'ct' || t === 'pt') return ctpt(t, input);
    if (t === 'turns') return turns(input);
    if (t === 'vdiv') return vdiv(input);
    if (t === 'idiv') return idiv(input);
    if (t === 'power') return power(input);
    if (t === 'impedance') return impedance(input);
    if (t === 'gear') return gear(input);
    if (t === 'scale') return scale(input);
    return fail('Choose one of the engineering ratio workflows.');
  }

  var api = { analyse: analyse, TOOLS: TOOLS, ORDER: ORDER, fmt: fmt };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.RatioEng = api;
})(typeof self !== 'undefined' ? self : this);
