/* Elecmetric Scientific Notation Calculator, Mode 05: Engineering Numerical Analysis. Engine: one file, no DOM.
   Uses the Mode 01 engine (SciNotation), the Mode 02 engine (SciArith) for exact arithmetic and the Mode 03 engine (SciEng) for reading a quantity and its SI prefix. No unit
   converter is duplicated: the prefix table is the one validated in Mode 01 and 03.

   Part A, quantity analysis (CEO brief, section 4 and the specialist applications table)
     A quantity such as 4.7 uF, 2.2 kohm, 25 mA, 5 MHz, 3.6 MJ, 1.6e-19 C, 5 kV/m is read with its unit and prefix and returned as the representation table of the brief (scientific, E,
     engineering, SI prefix, decimal, each with the unit), its quantity (resistance, capacitance, inductance, frequency, power, energy, current, charge, voltage, time, electric field),
     and a unit ladder showing the value in every common unit of that quantity (ohm to gigaohm; farad to picofarad; joule, kilojoule, megajoule, watt-hour, kilowatt-hour; volt per metre,
     kilovolt per metre; ...). 1 Wh = 3600 J and 1 Ah = 3600 C are exact; a value that does not terminate in the target unit is shown to 15 significant figures and flagged rounded.
   Part B, engineering calculations: Ohm's law (V, I, R), power (V x I, I^2 x R, V^2 / R), energy (P x t, in J and Wh), RC time constant, capacitive and inductive reactance,
     resonant frequency, charge (I x t, C x V), electric field (V / d), parallel resistance (and series capacitance), voltage divider. Inputs carry their own units and prefixes
     (4.7 kohm, 2.2 uF, 10 mA); a unit of the wrong quantity is refused with a message. Arithmetic is exact (Mode 02): sums, products, quotients that terminate and integer powers are
     exact; reactance and resonance involve pi (60 digits) and a square root and are computed with 40 internal digits, then rounded half-up once to your significant figures (15 on
     automatic) and flagged rounded. Division by zero and similar are refused with the field named. Each result is checked: its forms read back, an inverse calculation recovers an
     input, and a double-precision recomputation agrees to 12 digits where the numbers allow.
   Limits as Modes 01 and 02: 1000 digits, exponent within +-100000. Errors are returned, never thrown. */
(function (root) {
  'use strict';
  var req = (typeof require !== 'undefined' && typeof module !== 'undefined' && module.exports);
  var N = req ? require('./sn_conv_engine.js') : root.SciNotation, AR = req ? require('./sn_arith_engine.js') : root.SciArith, EN = req ? require('./sn_eng_engine.js') : root.SciEng;
  var TIMES = '\u00d7', OHM = '\u03a9', MU = '\u00b5';
  var PI = '3.141592653589793238462643383279502884197169399375105820974944';
  var DIM = {}; [['\u03a9', 'resistance'], ['F', 'capacitance'], ['H', 'inductance'], ['Hz', 'frequency'], ['W', 'power'], ['J', 'energy'], ['Wh', 'energy'], ['A', 'current'], ['C', 'charge'], ['Ah', 'charge'], ['V', 'voltage'], ['s', 'time'], ['V/m', 'efield']].forEach(function (p) { DIM[p[0]] = p[1]; });
  var QUANT = { resistance: { name: 'Resistance', base: OHM, units: [['G', 9, 1, ''], ['M', 6, 1, ''], ['k', 3, 1, ''], ['', 0, 1, ''], ['m', -3, 1, '']] }, capacitance: { name: 'Capacitance', base: 'F', units: [['', 0, 1], ['m', -3, 1], [MU, -6, 1], ['n', -9, 1], ['p', -12, 1]] }, inductance: { name: 'Inductance', base: 'H', units: [['', 0, 1], ['m', -3, 1], [MU, -6, 1], ['n', -9, 1]] },
    frequency: { name: 'Frequency', base: 'Hz', units: [['G', 9, 1], ['M', 6, 1], ['k', 3, 1], ['', 0, 1]] }, power: { name: 'Power', base: 'W', units: [['G', 9, 1], ['M', 6, 1], ['k', 3, 1], ['', 0, 1], ['m', -3, 1]] }, current: { name: 'Current', base: 'A', units: [['k', 3, 1], ['', 0, 1], ['m', -3, 1], [MU, -6, 1], ['n', -9, 1]] },
    voltage: { name: 'Voltage', base: 'V', units: [['M', 6, 1], ['k', 3, 1], ['', 0, 1], ['m', -3, 1], [MU, -6, 1]] }, time: { name: 'Time', base: 's', units: [['', 0, 1], ['m', -3, 1], [MU, -6, 1], ['n', -9, 1], ['p', -12, 1]] }, efield: { name: 'Electric field', base: 'V/m', units: [['M', 6, 1], ['k', 3, 1], ['', 0, 1], ['m', -3, 1]] } };
  /* energy and charge ladders carry the exact non-SI units: [prefix symbol, power of ten, divisor (1 or 3600), unit text] */
  QUANT.energy = { name: 'Energy', base: 'J', units: [['M', 6, 1, 'J'], ['k', 3, 1, 'J'], ['', 0, 1, 'J'], ['m', -3, 1, 'J'], ['M', 6, 3600, 'Wh'], ['k', 3, 3600, 'Wh'], ['', 0, 3600, 'Wh'], ['m', -3, 3600, 'Wh']] };
  QUANT.charge = { name: 'Charge', base: 'C', units: [['k', 3, 1, 'C'], ['', 0, 1, 'C'], ['m', -3, 1, 'C'], [MU, -6, 1, 'C'], ['n', -9, 1, 'C'], ['', 0, 3600, 'Ah'], ['m', -3, 3600, 'Ah']] };
  var SCALE = { Wh: 3600, Ah: 3600 };

  function trimZ(x) { return x.replace(/0+$/, ''); }
  function tx(v) { return v.sign === 0 ? '0' : (v.sign < 0 ? '-' : '') + v.digits + 'e' + (v.exp10 - (v.digits.length - 1)); }
  function dtx(d) { return d.s === 0 ? '0' : (d.s < 0 ? '-' : '') + d.D + 'e' + (d.e - (d.D.length - 1)); }
  function shortSci(t) { var q = N.run({ v: t, sig: 'full' }); if (!q.ok) return t; var dg = q.value.digits.length; if (dg > 15) q = N.run({ v: t, sig: '15' }); return q.headline + (dg > 15 ? '\u2026' : ''); }
  function ladderText(t) { var q = N.run({ v: t, sig: 'full' }); if (!q.ok) return { text: t, sci: t }; var dg = q.value.digits.length, rounded = dg > 15; if (rounded) q = N.run({ v: t, sig: '15' }); var pl = q.rows.filter(function (x) { return x.key === 'decimal'; })[0].text, sc = q.rows.filter(function (x) { return x.key === 'scientific'; })[0].text; return { text: pl !== null && pl.length <= 26 ? pl : sc, sci: sc, rounded: rounded }; }

  /* the brief's table has five forms; Mode 03 gives four, so the E-notation row comes from Mode 01 */
  function withE(rows, t, unit, sig) {
    var q = N.run({ v: t, sig: sig, unit: unit }); if (!q.ok) return rows;
    var e = q.rows.filter(function (x) { return x.key === 'e'; })[0], out = [];
    rows.forEach(function (r) { out.push(r); if (r.key === 'scientific') out.push(e); });
    return out;
  }
  /* ---------- Part A ---------- */
  function analyse(o) {
    o = o || {};
    var Q = EN.readQuantity(o.v, o.unit);
    if (Q.empty) return { ok: false, empty: true, error: 'Enter a quantity such as 4.7 uF.', errors: {} };
    if (Q.error) { var er = {}; er[Q.error] = Q.msg; return { ok: false, error: Q.msg, errors: er }; }
    var sigIn = o.sig === undefined || o.sig === null || o.sig === '' ? 'full' : String(o.sig);
    var want = o.quantity && o.quantity !== 'auto' ? o.quantity : null;
    if (want && !QUANT[want]) return { ok: false, error: 'Choose a quantity from the list.', errors: { quantity: 'bad' } };
    var unit = Q.unit, dim = unit ? DIM[unit] || null : null;
    if (unit && !dim && !want) { /* free text unit: no ladder */ }
    if (dim && want && dim !== want) return { ok: false, error: unit + ' is a unit of ' + QUANT[dim].name.toLowerCase() + ', not ' + QUANT[want].name.toLowerCase() + '.', errors: { unit: 'wrong quantity' } };
    if (!dim && want) { if (unit) return { ok: false, error: '"' + unit + '" is not a unit of ' + QUANT[want].name.toLowerCase() + '. Use ' + QUANT[want].base + ' with an SI prefix.', errors: { unit: 'unknown' } }; dim = want; unit = QUANT[want].base; }
    var run = EN.run({ v: dtx(Q.d), unit: unit, sig: sigIn, target: 'auto', range: 'common' });
    if (!run.ok) return { ok: false, error: run.error, errors: run.errors || {} };
    var d0 = Q.d, ladder = [], notes = [], verify = [];
    if (dim) {
      var scale = SCALE[unit] || 1, baseTx = dtx(d0), baseExact = true;
      if (scale !== 1 && d0.s !== 0) { var m = AR.run({ op: 'mul', a: baseTx, b: String(scale) }); baseTx = tx(m.value); }
      QUANT[dim].units.forEach(function (u) {
        var pe = u[1], div = u[2], ut = u[3] === undefined || u[3] === '' ? QUANT[dim].base : u[3], t = baseTx, ex = true;
        if (d0.s !== 0) {
          var sh = N.parse(baseTx).d; sh = { s: sh.s, D: sh.D, e: sh.e - pe }; t = dtx(sh);
          if (div !== 1) { var q = AR.run({ op: 'div', a: t, b: String(div), sig: '40' }); t = tx(q.value); ex = q.exact; }
        }
        var lt = ladderText(t), cm = d0.s === 0 ? 0 : Math.abs(Number(N.parse(t).d.D.charAt(0)) * 1), mag = d0.s === 0 ? null : N.parse(t).d.e;
        ladder.push({ unit: u[0] + ut, prefix: u[0], text: lt.text, sci: lt.sci, exact: ex && !lt.rounded, readable: d0.s !== 0 && mag >= 0 && mag <= 2, full: lt.text + ' ' + u[0] + ut, tx: t });
      });
      /* checks: the ladder converts back */
      var allOk = true;
      ladder.forEach(function (r, i) {
        var u = QUANT[dim].units[i], back = N.parse(r.tx).d; if (back.s === 0) return;
        if (!r.exact) return;
        var b2 = { s: back.s, D: back.D, e: back.e + u[1] }, bt = dtx(b2), val = u[2] === 1 ? bt : tx(AR.run({ op: 'mul', a: bt, b: String(u[2]) }).value), want0 = scale === 1 ? dtx(d0) : tx(AR.run({ op: 'mul', a: dtx(d0), b: String(scale) }).value);
        var p1 = N.parse(val).d, p2 = N.parse(want0).d; if (!(p1.s === p2.s && trimZ(p1.D) === trimZ(p2.D) && p1.e === p2.e)) allOk = false;
      });
      verify.push({ text: 'Every exact row of the unit ladder converts back to the original value', ok: allOk });
    } else if (unit) notes.push('"' + unit + '" is not one of the quantities this mode knows, so only the representations are shown. Choose a quantity to see a unit ladder.');
    else notes.push('No unit was given. Type one (4.7 uF) or choose a quantity to see its unit ladder.');
    run.verify.forEach(function (v) { verify.push(v); });
    var verifyOk = verify.every(function (v) { return v.ok; });
    var reps = withE(run.rows.filter(function (r) { return r.key !== 'target'; }), dtx(d0), unit, sigIn);
    var summary = ['Engineering Numerical Analysis', 'Input: ' + String(o.v).trim() + (o.unit ? ' ' + String(o.unit).trim() : ''), dim ? 'Quantity: ' + QUANT[dim].name : ''].filter(Boolean).concat(reps.filter(function (r) { return r.copy !== null; }).map(function (r) { return r.label + ': ' + r.copy; })).concat(ladder.length ? ['Unit ladder:'].concat(ladder.map(function (r) { return '  ' + N.uniCopy(r.full) + (r.exact ? '' : ' (rounded)'); })) : []).concat(['Calculated with Elecmetric Scientific Notation Calculator, Mode 05 (Engineering Numerical Analysis)']).join('\n');
    var steps = run.steps.slice();
    if (dim && SCALE[unit]) steps.splice(1, 0, '1 ' + unit + ' = ' + SCALE[unit] + ' ' + QUANT[dim].base + ' exactly, so the ladder converts through ' + QUANT[dim].base + '.');
    return { ok: true, part: 'analysis', quantity: dim, quantityName: dim ? QUANT[dim].name : '', unit: unit, headline: run.headline, headlineCopy: run.headlineCopy, prefixText: run.prefixText, rows: reps, ladder: ladder, notes: notes.concat(run.notes), steps: steps, verify: verify, verifyOk: verifyOk, summary: summary, value: run.value, typedPrefix: run.typedPrefix };
  }

  /* ---------- Part B ---------- */
  var FN = [
    { id: 'ohm-v', name: 'Ohm\u2019s law: voltage', formula: 'V = I \u00d7 R', inputs: [['i', 'Current I', 'current'], ['r', 'Resistance R', 'resistance']], out: ['voltage', 'V'], run: function (c, x) { return c.mul(x.i, x.r, 'V = I \u00d7 R'); } },
    { id: 'ohm-i', name: 'Ohm\u2019s law: current', formula: 'I = V \u00f7 R', inputs: [['v', 'Voltage V', 'voltage'], ['r', 'Resistance R', 'resistance']], out: ['current', 'A'], run: function (c, x) { return c.div(x.v, x.r, 'I = V \u00f7 R', 'r'); } },
    { id: 'ohm-r', name: 'Ohm\u2019s law: resistance', formula: 'R = V \u00f7 I', inputs: [['v', 'Voltage V', 'voltage'], ['i', 'Current I', 'current']], out: ['resistance', OHM], run: function (c, x) { return c.div(x.v, x.i, 'R = V \u00f7 I', 'i'); } },
    { id: 'p-vi', name: 'Power from voltage and current', formula: 'P = V \u00d7 I', inputs: [['v', 'Voltage V', 'voltage'], ['i', 'Current I', 'current']], out: ['power', 'W'], run: function (c, x) { return c.mul(x.v, x.i, 'P = V \u00d7 I'); } },
    { id: 'p-i2r', name: 'Power from current and resistance', formula: 'P = I\u00b2 \u00d7 R', inputs: [['i', 'Current I', 'current'], ['r', 'Resistance R', 'resistance']], out: ['power', 'W'], run: function (c, x) { var s = c.pow(x.i, 2, 'I\u00b2'); return c.mul(s, x.r, 'P = I\u00b2 \u00d7 R'); } },
    { id: 'p-v2r', name: 'Power from voltage and resistance', formula: 'P = V\u00b2 \u00f7 R', inputs: [['v', 'Voltage V', 'voltage'], ['r', 'Resistance R', 'resistance']], out: ['power', 'W'], run: function (c, x) { var s = c.pow(x.v, 2, 'V\u00b2'); return c.div(s, x.r, 'P = V\u00b2 \u00f7 R', 'r'); } },
    { id: 'energy', name: 'Energy from power and time', formula: 'E = P \u00d7 t', inputs: [['p', 'Power P', 'power'], ['t', 'Time t', 'time']], out: ['energy', 'J'], run: function (c, x) { return c.mul(x.p, x.t, 'E = P \u00d7 t'); } },
    { id: 'rc', name: 'RC time constant', formula: '\u03c4 = R \u00d7 C', inputs: [['r', 'Resistance R', 'resistance'], ['c', 'Capacitance C', 'capacitance']], out: ['time', 's'], run: function (c, x) { return c.mul(x.r, x.c, '\u03c4 = R \u00d7 C'); } },
    { id: 'xc', name: 'Capacitive reactance', formula: 'X\u1d04 = 1 \u00f7 (2\u03c0 f C)', inputs: [['f', 'Frequency f', 'frequency'], ['c', 'Capacitance C', 'capacitance']], out: ['resistance', OHM], run: function (c, x) { var w = c.mul(c.k('2\u03c0', c.twoPi), x.f, '2\u03c0 f'); var wc = c.mul(w, x.c, '2\u03c0 f C'); return c.recip(wc, 'X\u1d04 = 1 \u00f7 (2\u03c0 f C)', x.f.isZero ? 'f' : x.c.isZero ? 'c' : 'f'); } },
    { id: 'xl', name: 'Inductive reactance', formula: 'X\u029f = 2\u03c0 f L', inputs: [['f', 'Frequency f', 'frequency'], ['l', 'Inductance L', 'inductance']], out: ['resistance', OHM], run: function (c, x) { var w = c.mul(c.k('2\u03c0', c.twoPi), x.f, '2\u03c0 f'); return c.mul(w, x.l, 'X\u029f = 2\u03c0 f L'); } },
    { id: 'f0', name: 'Resonant frequency (LC)', formula: 'f\u2080 = 1 \u00f7 (2\u03c0 \u221a(L C))', inputs: [['l', 'Inductance L', 'inductance'], ['c', 'Capacitance C', 'capacitance']], out: ['frequency', 'Hz'], run: function (c, x) { var lc = c.mul(x.l, x.c, 'L C'); var r = c.sqrt(lc, '\u221a(L C)'); var d = c.mul(c.k('2\u03c0', c.twoPi), r, '2\u03c0 \u221a(L C)'); return c.recip(d, 'f\u2080 = 1 \u00f7 (2\u03c0 \u221a(L C))', 'l'); } },
    { id: 'q-it', name: 'Charge from current and time', formula: 'Q = I \u00d7 t', inputs: [['i', 'Current I', 'current'], ['t', 'Time t', 'time']], out: ['charge', 'C'], run: function (c, x) { return c.mul(x.i, x.t, 'Q = I \u00d7 t'); } },
    { id: 'q-cv', name: 'Charge on a capacitor', formula: 'Q = C \u00d7 V', inputs: [['c', 'Capacitance C', 'capacitance'], ['v', 'Voltage V', 'voltage']], out: ['charge', 'C'], run: function (c, x) { return c.mul(x.c, x.v, 'Q = C \u00d7 V'); } },
    { id: 'efield', name: 'Electric field', formula: 'E = V \u00f7 d', inputs: [['v', 'Voltage V', 'voltage'], ['d', 'Distance d', 'distance']], out: ['efield', 'V/m'], run: function (c, x) { return c.div(x.v, x.d, 'E = V \u00f7 d', 'd'); } },
    { id: 'rpar', name: 'Resistors in parallel', formula: 'R = R\u2081 R\u2082 \u00f7 (R\u2081 + R\u2082)', inputs: [['a', 'Resistance R\u2081', 'resistance'], ['b', 'Resistance R\u2082', 'resistance']], out: ['resistance', OHM], run: function (c, x) { var p = c.mul(x.a, x.b, 'R\u2081 R\u2082'); var s = c.add(x.a, x.b, 'R\u2081 + R\u2082'); return c.div(p, s, 'R = R\u2081 R\u2082 \u00f7 (R\u2081 + R\u2082)', 'b', 'R\u2081 + R\u2082 is zero, so the result is undefined.'); } },
    { id: 'cser', name: 'Capacitors in series', formula: 'C = C\u2081 C\u2082 \u00f7 (C\u2081 + C\u2082)', inputs: [['a', 'Capacitance C\u2081', 'capacitance'], ['b', 'Capacitance C\u2082', 'capacitance']], out: ['capacitance', 'F'], run: function (c, x) { var p = c.mul(x.a, x.b, 'C\u2081 C\u2082'); var s = c.add(x.a, x.b, 'C\u2081 + C\u2082'); return c.div(p, s, 'C = C\u2081 C\u2082 \u00f7 (C\u2081 + C\u2082)', 'b', 'C\u2081 + C\u2082 is zero, so the result is undefined.'); } },
    { id: 'vdiv', name: 'Voltage divider', formula: 'V\u2092\u1d64\u209c = V\u1d62\u2099 \u00d7 R\u2082 \u00f7 (R\u2081 + R\u2082)', inputs: [['v', 'Input voltage V\u1d62\u2099', 'voltage'], ['a', 'Resistance R\u2081', 'resistance'], ['b', 'Resistance R\u2082', 'resistance']], out: ['voltage', 'V'], run: function (c, x) { var s = c.add(x.a, x.b, 'R\u2081 + R\u2082'); var r = c.div(x.b, s, 'R\u2082 \u00f7 (R\u2081 + R\u2082)', 'b', 'R\u2081 + R\u2082 is zero, so the result is undefined.'); return c.mul(x.v, r, 'V\u2092\u1d64\u209c = V\u1d62\u2099 \u00d7 R\u2082 \u00f7 (R\u2081 + R\u2082)'); } }
  ];
  var FBY = {}; FN.forEach(function (f) { FBY[f.id] = f; });
  var OUTSYM = { voltage: 'V', current: 'A', resistance: OHM, power: 'W', energy: 'J', time: 's', capacitance: 'F', inductance: 'H', frequency: 'Hz', charge: 'C', efield: 'V/m', distance: 'm' };
  var INNAME = { voltage: 'voltage (V)', current: 'current (A)', resistance: 'resistance (' + OHM + ')', power: 'power (W)', time: 'time (s)', capacitance: 'capacitance (F)', inductance: 'inductance (H)', frequency: 'frequency (Hz)', distance: 'distance (m)' };

  function fail(msg, field) { var e = new Error(msg); e.field = field; e.engineMessage = true; return e; }
  function readInput(text, dim, label) {
    var s = String(text == null ? '' : text).trim();
    if (!s) throw fail('Enter ' + label + '.', 'EMPTY');
    var Q;
    if (dim === 'distance' && /[0-9.]\s*m$/.test(s) && !/[a-zA-Z\u00b5\u03bc]m$/.test(s)) Q = EN.readQuantity(s.replace(/\s*m$/, ''), 'm'); else Q = EN.readQuantity(s, '');
    if (Q.empty) throw fail('Enter ' + label + '.', 'EMPTY');
    if (Q.error) throw fail(label + ': ' + Q.msg, 'bad');
    var u = Q.unit; if (u === 'ohm' || u === 'ohms') u = OHM;
    if (u) {
      var want = OUTSYM[dim];
      if (u !== want) { var other = DIM[u]; throw fail(label + ' needs ' + INNAME[dim] + (other ? ', but ' + u + ' is a unit of ' + QUANT[other].name.toLowerCase() : ', and "' + u + '" is not a unit this mode knows') + '. Use ' + want + ' with an SI prefix, or leave the unit out.', 'unit'); }
    }
    return { tx: dtx(Q.d), d: Q.d, isZero: Q.d.s === 0, typed: s, unit: want0(dim) };
  }
  function want0(dim) { return OUTSYM[dim]; }

  function calculate(o) {
    o = o || {};
    var F = FBY[o.fn]; if (!F) return { ok: false, error: 'Choose a calculation.', errors: { fn: 'bad' } };
    var sigIn = o.sig === undefined || o.sig === null || o.sig === '' ? 'auto' : String(o.sig), P;
    if (sigIn === 'auto') P = 15; else { P = Number(sigIn); if (!isFinite(P) || P < 1 || P > 100 || Math.floor(P) !== P) return { ok: false, error: 'Significant figures must be a whole number from 1 to 100, or automatic.', errors: { sig: 'bad' } }; }
    var vals = o.values || {}, x = {}, errs = {};
    var allEmpty = true;
    try {
      F.inputs.forEach(function (inp) { var t = vals[inp[0]]; if (t !== undefined && String(t).trim() !== '') allEmpty = false; });
      F.inputs.forEach(function (inp) { try { x[inp[0]] = readInput(vals[inp[0]], inp[2], inp[1]); } catch (e) { if (!e.engineMessage) throw e; errs[inp[0]] = e.message; } });
    } catch (e) { return { ok: false, error: String(e.message), errors: {} }; }
    var keys = Object.keys(errs);
    if (keys.length) { var first = errs[keys[0]]; return { ok: false, empty: allEmpty || keys.every(function (k) { return /^Enter /.test(errs[k]) && x[k] === undefined; }) && allEmpty, error: first, errors: errs }; }
    var steps = [], exact = true, ctxErr = null;
    var ctx = {
      twoPi: null,
      k: function (label, v) { exact = false; return { tx: v, d: N.parse(v).d, isZero: false, label: label, constant: true }; },
      step: function (label, a, b, op, res) {
        var rs = shortSci(res.tx) + (res.exact ? '' : ' (rounded)');
        steps.push(b ? label + ' = ' + shortSci(a.tx) + ' ' + { mul: TIMES, div: '\u00f7', add: '+' }[op] + ' ' + shortSci(b.tx) + ' = ' + rs : a ? label + ' [' + shortSci(a.tx) + '] = ' + rs : label + ' = ' + rs);
      },
      wrap: function (r, label, a, b, op) {
        if (!r.ok) throw fail(r.error, 'calc');
        var res = { tx: tx(r.value), exact: r.exact, isZero: r.value.sign === 0, d: N.parse(tx(r.value)).d }; if (!r.exact) exact = false; ctx.step(label, a, b, op, res); return res;
      },
      mul: function (a, b, label) { return ctx.wrap(AR.run({ op: 'mul', a: a.tx, b: b.tx, sig: '40' }), label, a, b, 'mul'); },
      add: function (a, b, label) { return ctx.wrap(AR.run({ op: 'add', a: a.tx, b: b.tx, sig: '40' }), label, a, b, 'add'); },
      div: function (a, b, label, field, msg) {
        var r = AR.run({ op: 'div', a: a.tx, b: b.tx, sig: '40' });
        if (!r.ok) { var inp = F.inputs.filter(function (i) { return i[0] === field; })[0]; throw fail(/zero/i.test(r.error) ? (msg || (inp ? inp[1] + ' must not be zero, because the result divides by it.' : 'The divisor is zero, so the result is undefined.')) : r.error, field || 'calc'); }
        return ctx.wrap(r, label, a, b, 'div');
      },
      pow: function (a, n, label) { var r = AR.run({ op: 'pow', a: a.tx, b: String(n), sig: '40' }); return ctx.wrap(r, label, a, null, null); },
      sqrt: function (a, label) { var r = AR.run({ op: 'sqrt', a: a.tx, sig: '40' }); if (!r.ok) throw fail(r.error, 'calc'); return ctx.wrap(r, label, a, null, null); },
      recip: function (a, label, field) { var r = AR.run({ op: 'recip', a: a.tx, sig: '40' }); if (!r.ok) throw fail('The divisor is zero, so the result is undefined. Check that frequency and capacitance or inductance are not zero.', field || 'calc'); return ctx.wrap(r, label, a, null, null); }
    };
    var piq = AR.run({ op: 'mul', a: '2', b: PI, sig: '60' }); ctx.twoPi = tx(piq.value);
    var res;
    try { res = F.run(ctx, x); } catch (e) { if (!e.engineMessage) throw e; var er2 = {}; er2[e.field && e.field !== 'calc' ? e.field : 'calc'] = e.message; return { ok: false, error: e.message, errors: er2 }; }
    /* forms */
    var outDim = F.out[0], sym = F.out[1];
    var piUsed = /\u03c0/.test(F.formula), inexact = !exact;
    var sigRun = sigIn === 'auto' ? (inexact ? '15' : 'full') : String(P);
    var run = EN.run({ v: res.tx, unit: sym, sig: sigRun, target: 'auto', range: 'common' });
    if (!run.ok) return { ok: false, error: run.error, errors: {} };
    var notes = [];
    if (inexact) notes.push('The result does not terminate (' + (piUsed ? '\u03c0 and the square root are irrational' : 'the quotient has infinitely many digits') + '), so it is shown to ' + (sigIn === 'auto' ? 15 : P) + ' significant figures, rounded half-up once from 40 internal digits.');
    /* ladder for the result's quantity */
    var an = QUANT[outDim] ? analyse({ v: res.tx, unit: sym, sig: sigRun }) : null;
    /* checks */
    var verify = run.verify.slice();
    var inv = inverse(F, x, res, ctx);
    if (inv) verify.push(inv);
    var dbl = doubleCheck(F, x, res); if (dbl) verify.push(dbl);
    var verifyOk = verify.every(function (v) { return v.ok; });
    steps.unshift('Formula: ' + F.formula + '. Inputs: ' + F.inputs.map(function (inp) { return inp[1].split(' ').pop() + ' = ' + shortSci(x[inp[0]].tx) + ' ' + OUTSYM[inp[2]]; }).join(', ') + '.');
    steps.push('Result: ' + run.headline + (inexact ? ' (rounded)' : ' (exact)') + ' = ' + run.prefixText + '.');
    var inputsText = F.inputs.map(function (inp) { return inp[1] + ' = ' + String(x[inp[0]].typed); }).join('; ');
    var summary = ['Engineering Calculation: ' + F.name, F.formula, inputsText].concat(run.rows.filter(function (r) { return r.copy !== null; }).map(function (r) { return r.label + ': ' + r.copy; })).concat([inexact ? 'Rounded to ' + (sigIn === 'auto' ? 15 : P) + ' significant figures' : 'Exact result', 'Calculated with Elecmetric Scientific Notation Calculator, Mode 05 (Engineering Numerical Analysis)']).join('\n');
    return { ok: true, part: 'calc', fn: F.id, name: F.name, formula: F.formula, quantity: outDim, quantityName: QUANT[outDim] ? QUANT[outDim].name : '', unit: sym, headline: run.headline, headlineCopy: run.headlineCopy, prefixText: run.prefixText, rows: withE(run.rows.filter(function (r) { return r.key !== 'target'; }), res.tx, sym, sigRun), ladder: an && an.ok ? an.ladder : [], exact: !inexact, notes: notes.concat(run.notes), steps: steps, verify: verify, verifyOk: verifyOk, summary: summary, value: run.value, valueText: res.tx, expression: F.formula };
  }

  function inverse(F, x, res, ctx) {
    /* recover an input from the result by the inverse formula, in exact arithmetic where the result is exact, else to a tolerance */
    var id = F.id, A = function (op, a, b) { return AR.run({ op: op, a: a, b: b, sig: '60' }); }, r, back, key;
    function near(a, b) { var da = N.parse(a).d, db = N.parse(b).d; if (da.s === 0 && db.s === 0) return true; if (da.s !== db.s) return false; var q = AR.run({ op: 'sub', a: a, b: b, sig: '30' }); if (!q.ok || q.value.sign === 0) return true; var rel = AR.run({ op: 'div', a: tx(q.value), b: b, sig: '10' }); return rel.ok && rel.value.sign !== 0 ? (rel.value.exp10 <= -13) : true; }
    if (res.isZero) return null;
    if (id === 'ohm-v' || id === 'p-vi' || id === 'q-it' || id === 'q-cv' || id === 'energy' || id === 'rc') { var k0 = F.inputs[0][0], k1 = F.inputs[1][0]; r = A('div', res.tx, x[k1].tx); if (!r.ok) return null; return { text: 'Result \u00f7 ' + F.inputs[1][1].split(' ').pop() + ' gives back ' + F.inputs[0][1].split(' ').pop() + (res.exact ? ' (exact)' : ' (within rounding)'), ok: near(tx(r.value), x[k0].tx) }; }
    if (id === 'ohm-i' || id === 'ohm-r' || id === 'efield') { var kv = F.inputs[0][0], kd = F.inputs[1][0]; r = A('mul', res.tx, x[kd].tx); return { text: 'Result \u00d7 ' + F.inputs[1][1].split(' ').pop() + ' gives back ' + F.inputs[0][1].split(' ').pop() + (res.exact ? ' (exact)' : ' (within rounding)'), ok: near(tx(r.value), x[kv].tx) }; }
    if (id === 'p-i2r') { r = A('div', res.tx, x.r.tx); var rt = r.ok ? AR.run({ op: 'sqrt', a: tx(r.value), sig: '60' }) : null; return rt && rt.ok ? { text: '\u221a(P \u00f7 R) gives back |I|' + (res.exact ? '' : ' (within rounding)'), ok: near(tx(rt.value), x.i.d.s < 0 ? tx(AR.run({ op: 'mul', a: x.i.tx, b: '-1' }).value) : x.i.tx) } : null; }
    if (id === 'p-v2r') { r = A('mul', res.tx, x.r.tx); var rt2 = r.ok ? AR.run({ op: 'sqrt', a: tx(r.value), sig: '60' }) : null; return rt2 && rt2.ok ? { text: '\u221a(P \u00d7 R) gives back |V|' + (res.exact ? '' : ' (within rounding)'), ok: near(tx(rt2.value), x.v.d.s < 0 ? tx(AR.run({ op: 'mul', a: x.v.tx, b: '-1' }).value) : x.v.tx) } : null; }
    if (id === 'xl') { r = A('mul', ctx.twoPi, x.f.tx); r = A('div', res.tx, tx(r.value)); return r.ok ? { text: 'X\u029f \u00f7 (2\u03c0 f) gives back L (within rounding)', ok: near(tx(r.value), x.l.tx) } : null; }
    if (id === 'xc') { r = A('mul', ctx.twoPi, x.f.tx); r = A('mul', tx(r.value), res.tx); r = A('recip', tx(r.value)); return r.ok ? { text: '1 \u00f7 (2\u03c0 f X\u1d04) gives back C (within rounding)', ok: near(tx(r.value), x.c.tx) } : null; }
    if (id === 'f0') { r = A('mul', ctx.twoPi, res.tx); r = A('square', tx(r.value)); r = A('mul', tx(r.value), x.l.tx); r = A('recip', tx(r.value)); return r.ok ? { text: '1 \u00f7 ((2\u03c0 f\u2080)\u00b2 L) gives back C (within rounding)', ok: near(tx(r.value), x.c.tx) } : null; }
    if (id === 'rpar' || id === 'cser') { r = A('recip', res.tx); var ra = A('recip', x.a.tx), rb = A('recip', x.b.tx); if (!r.ok || !ra.ok || !rb.ok) return null; var s2 = A('add', tx(ra.value), tx(rb.value)); return { text: '1 \u00f7 result equals 1 \u00f7 ' + (id === 'rpar' ? 'R\u2081' : 'C\u2081') + ' + 1 \u00f7 ' + (id === 'rpar' ? 'R\u2082' : 'C\u2082') + (res.exact ? ' (exact)' : ' (within rounding)'), ok: near(tx(r.value), tx(s2.value)) }; }
    if (id === 'vdiv') { r = A('div', res.tx, x.v.tx); var tot = A('add', x.a.tx, x.b.tx), ratio = A('div', x.b.tx, tx(tot.value)); return ratio.ok && r.ok ? { text: 'V\u2092\u1d64\u209c \u00f7 V\u1d62\u2099 equals R\u2082 \u00f7 (R\u2081 + R\u2082)' + (res.exact ? ' (exact)' : ' (within rounding)'), ok: near(tx(r.value), tx(ratio.value)) } : null; }
    return null;
  }
  function doubleCheck(F, x, res) {
    var n = function (k) { return Number(x[k].tx.replace('e', 'e')); }, g = {}, v;
    try {
      var tp = 2 * Math.PI;
      var f = { 'ohm-v': function () { return n('i') * n('r'); }, 'ohm-i': function () { return n('v') / n('r'); }, 'ohm-r': function () { return n('v') / n('i'); }, 'p-vi': function () { return n('v') * n('i'); }, 'p-i2r': function () { return n('i') * n('i') * n('r'); }, 'p-v2r': function () { return n('v') * n('v') / n('r'); }, energy: function () { return n('p') * n('t'); }, rc: function () { return n('r') * n('c'); }, xc: function () { return 1 / (tp * n('f') * n('c')); }, xl: function () { return tp * n('f') * n('l'); }, f0: function () { return 1 / (tp * Math.sqrt(n('l') * n('c'))); }, 'q-it': function () { return n('i') * n('t'); }, 'q-cv': function () { return n('c') * n('v'); }, efield: function () { return n('v') / n('d'); }, rpar: function () { return n('a') * n('b') / (n('a') + n('b')); }, cser: function () { return n('a') * n('b') / (n('a') + n('b')); }, vdiv: function () { return n('v') * n('b') / (n('a') + n('b')); } }[F.id];
      v = f();
    } catch (e) { return null; }
    var rn = Number(res.tx);
    if (!isFinite(v) || !isFinite(rn) || v === 0 || rn === 0 || Math.abs(v) < 1e-290 || Math.abs(v) > 1e290) return null;
    if ((F.id === 'rpar' || F.id === 'cser' || F.id === 'vdiv') && Math.abs(n('a') + n('b')) < 1e-3 * Math.max(Math.abs(n('a')), Math.abs(n('b')))) return null;
    return { text: 'A double-precision calculation agrees to 12 digits', ok: Math.abs(rn - v) <= 1e-12 * Math.abs(v) };
  }

  var API = { analyse: analyse, calculate: calculate, FN: FN.map(function (f) { return { id: f.id, name: f.name, formula: f.formula, inputs: f.inputs, out: f.out }; }), QUANT: QUANT, DIM: DIM, mode: 'Mode 05', version: '1.0.0' };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.SciEna = API;
})(typeof window !== 'undefined' ? window : this);
