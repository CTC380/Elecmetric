/* Elecmetric Log Calculator: engine for Mode 05 (Engineering Logarithmic Calculator).
   Four tools that use the base-10 logarithm on real electrical quantities:
     db      decibels: power, voltage and current ratios, gain and attenuation, with or without equal impedances
     level   power and voltage levels: W, mW, dBW, dBm and V, mV, uV, dBV, dBmV, dBuV, linked through an impedance
     filter  first-order RC and RL low-pass and high-pass gain, phase, cutoff, frequency sweep and Bode data
     chain   a signal level taken through a list of gains and losses in dB
   Everything is double precision. Every result is checked a second way; the checks are returned with the result.
   dB are never called exact: a decimal is rounded to the number of significant figures the caller asks for.
   Works in Node (module.exports) and in the browser (global EngLog). */
(function (root) {
  'use strict';
  var LN10 = Math.LN10;
  function mn(s) { return String(s).replace(/(^|[\s(=:^\/\u00d7])-(?=[\d.])/g, '$1\u2212'); }

  /* ---------- unit tables (label, factor to the base unit) ---------- */
  var RU = { ohm: ['\u03a9', 1], kohm: ['k\u03a9', 1e3], Mohm: ['M\u03a9', 1e6] };
  var CU = { pF: ['pF', 1e-12], nF: ['nF', 1e-9], uF: ['\u00b5F', 1e-6], mF: ['mF', 1e-3] };
  var LU = { uH: ['\u00b5H', 1e-6], mH: ['mH', 1e-3], H: ['H', 1] };
  var FU = { Hz: ['Hz', 1], kHz: ['kHz', 1e3], MHz: ['MHz', 1e6], GHz: ['GHz', 1e9] };
  var PU = { kW: ['kW', 1e3], W: ['W', 1], mW: ['mW', 1e-3], uW: ['\u00b5W', 1e-6], dBW: ['dBW', null], dBm: ['dBm', null] };
  var VU = { kV: ['kV', 1e3], V: ['V', 1], mV: ['mV', 1e-3], uV: ['\u00b5V', 1e-6], dBV: ['dBV', null], dBmV: ['dBmV', null], dBuV: ['dB\u00b5V', null] };
  var KINDS = { power: 'Power ratio (P\u2082 / P\u2081)', voltage: 'Voltage ratio (V\u2082 / V\u2081)', current: 'Current ratio (I\u2082 / I\u2081)' };

  /* ---------- number reading and writing ---------- */
  function parseNum(t) {
    var s = String(t === undefined || t === null ? '' : t).trim().replace(/\u2212/g, '-').replace(/,/g, '').replace(/\s+/g, '');
    if (s === '') return { empty: true };
    if (!/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(s)) return { error: 'Enter a number, such as 12, 0.05 or 1.5e3.' };
    var v = Number(s);
    if (!isFinite(v)) return { error: 'That number is too large to use.' };
    return { v: v };
  }
  function fmt(x, sig) {
    sig = sig || 6;
    if (x === 0 || Math.abs(x) < 1e-300) return '0';
    var a = Math.abs(x), s;
    if (a >= 1e-4 && a < 1e9) {
      s = x.toPrecision(sig);
      if (/e/i.test(s)) s = String(Number(s));
      if (s.indexOf('.') >= 0) s = s.replace(/0+$/, '').replace(/\.$/, '');
      return s;
    }
    var m = /^(-?[\d.]+)e([+-]\d+)$/.exec(x.toExponential(sig - 1));
    var mant = m[1]; if (mant.indexOf('.') >= 0) mant = mant.replace(/0+$/, '').replace(/\.$/, '');
    return mant + ' \u00d7 10^' + (+m[2]);
  }
  function fdb(x, sig) { return Math.abs(x) < 1e-12 ? '0' : fmt(x, sig); }
  /* a power with an engineering prefix, for display */
  function fpow(w, sig) {
    var a = Math.abs(w), p = [[1e3, 'kW'], [1, 'W'], [1e-3, 'mW'], [1e-6, '\u00b5W'], [1e-9, 'nW'], [1e-12, 'pW'], [1e-15, 'fW']];
    if (a === 0) return '0 W';
    for (var i = 0; i < p.length; i++) if (a >= p[i][0] * 0.99999999) return fmt(w / p[i][0], sig) + ' ' + p[i][1];
    return fmt(w, sig) + ' W';
  }
  function fvolt(v, sig) {
    var a = Math.abs(v), p = [[1e3, 'kV'], [1, 'V'], [1e-3, 'mV'], [1e-6, '\u00b5V'], [1e-9, 'nV']];
    if (a === 0) return '0 V';
    for (var i = 0; i < p.length; i++) if (a >= p[i][0] * 0.99999999) return fmt(v / p[i][0], sig) + ' ' + p[i][1];
    return fmt(v, sig) + ' V';
  }
  function ffreq(f, sig) {
    var a = Math.abs(f), p = [[1e9, 'GHz'], [1e6, 'MHz'], [1e3, 'kHz'], [1, 'Hz'], [1e-3, 'mHz']];
    for (var i = 0; i < p.length; i++) if (a >= p[i][0] * 0.99999999) return fmt(f / p[i][0], sig) + ' ' + p[i][1];
    return fmt(f, sig) + ' Hz';
  }
  function sigOf(i) { var s = Math.round(Number(i && i.sig)); return s >= 3 && s <= 15 ? s : 6; }
  function near(a, b, tol) { return Math.abs(a - b) <= (tol || 1e-9) * Math.max(1, Math.abs(a), Math.abs(b)); }
  function checks(list) { var ok = true; list.forEach(function (c) { if (!c.ok) ok = false; }); return ok; }
  function fail(errors, anyEmpty) {
    var keys = Object.keys(errors), first = keys.length ? errors[keys[0]] : '';
    return { ok: false, empty: !!anyEmpty && !keys.length, errors: errors, error: first };
  }
  /* read a field into errs; positive: strictly greater than 0 */
  function need(i, key, errs, label, opts) {
    opts = opts || {};
    var p = parseNum(i[key]);
    if (p.empty) { if (opts.optional) return null; errs._empty = true; return null; }
    if (p.error) { errs[key] = label + ': ' + p.error; return null; }
    if (opts.positive && !(p.v > 0)) {
      errs[key] = label + (p.v === 0 ? ' must be greater than zero. A logarithm of zero is undefined.' : ' must be greater than zero. There is no real logarithm of a negative number; use the size (magnitude) of the quantity.');
      return null;
    }
    return p.v;
  }
  function done(errs) { var e = {}, any = !!errs._empty; Object.keys(errs).forEach(function (k) { if (k !== '_empty') e[k] = errs[k]; }); return Object.keys(e).length || any ? fail(e, any) : null; }

  /* ---------- 1. decibels ---------- */
  /* power ratio P2/P1 from a measured ratio r of the given kind; z1 is the input impedance, z2 the load impedance */
  function powFromMeasure(kind, r, z1, z2) { return kind === 'power' ? r : kind === 'voltage' ? r * r * z1 / z2 : r * r * z2 / z1; }
  function measureFromPow(kind, pr, z1, z2) { return kind === 'power' ? pr : kind === 'voltage' ? Math.sqrt(pr * z2 / z1) : Math.sqrt(pr * z1 / z2); }
  function decibel(i) {
    var errs = {}, kind = KINDS[i.kind] ? i.kind : 'power', known = i.known === 'ratio' || i.known === 'db' ? i.known : 'values', sg = sigOf(i);
    var qn = kind === 'power' ? 'P' : kind === 'voltage' ? 'V' : 'I', qu = kind === 'power' ? 'W' : kind === 'voltage' ? 'V' : 'A';
    var v1, v2, rr, g, z1 = 1, z2 = 1, unequal = false;
    if (kind !== 'power') {
      var a = need(i, 'z1', errs, 'Input impedance', { positive: true, optional: true }), b = need(i, 'z2', errs, 'Load impedance', { positive: true, optional: true });
      if (a !== null || b !== null) {
        if (a === null || b === null) { if (!errs.z1 && !errs.z2) errs[a === null ? 'z1' : 'z2'] = 'Enter both impedances, or leave both empty for equal impedances.'; }
        else { z1 = a; z2 = b; unequal = Math.abs(a - b) > 1e-12 * Math.max(a, b); }
      }
    }
    if (known === 'values') { v1 = need(i, 'v1', errs, 'Input ' + qn + '\u2081', { positive: true }); v2 = need(i, 'v2', errs, 'Output ' + qn + '\u2082', { positive: true }); }
    else if (known === 'ratio') rr = need(i, 'ratio', errs, 'Ratio', { positive: true });
    else g = need(i, 'db', errs, 'Gain in dB', {});
    var bad = done(errs); if (bad) return bad;
    var measured = known === 'values' ? v2 / v1 : known === 'ratio' ? rr : null, pr, dB;
    if (known === 'db') {
      if (Math.abs(g) > 3000) return fail({ db: 'Gain in dB: the size is outside the range this calculator can show (about \u00b13000 dB).' });
      pr = Math.pow(10, g / 10); dB = g;
    } else {
      pr = powFromMeasure(kind, measured, z1, z2);
      if (!isFinite(pr) || pr === 0) return fail({ [known === 'values' ? 'v2' : 'ratio']: 'The ratio is too large or too small for this calculator.' });
      dB = 10 * Math.log10(pr);
    }
    var vr = measureFromPow('voltage', pr, z1, z2), ir = measureFromPow('current', pr, z1, z2);
    if (kind === 'voltage' && known !== 'db') vr = measured; if (kind === 'current' && known !== 'db') ir = measured;
    if (!isFinite(vr) || !isFinite(ir)) return fail({ db: 'The ratio is too large for this calculator.' });
    var gain = Math.abs(dB) < 1e-12 ? 0 : dB, word = gain > 0 ? 'gain' : gain < 0 ? 'attenuation' : 'unity (no change)';
    var np = 0.5 * Math.log(pr);
    var steps = [];
    if (known === 'values') steps.push(qn + '\u2082 \u00f7 ' + qn + '\u2081 = ' + fmt(v2, sg) + ' \u00f7 ' + fmt(v1, sg) + ' = ' + fmt(measured, sg) + '.');
    if (known === 'db') steps.push('Power ratio P\u2082/P\u2081 = 10^(G/10) = 10^(' + fmt(g, sg) + '/10) = ' + fmt(pr, sg) + '.');
    else if (kind === 'power') steps.push('Power ratio P\u2082/P\u2081 = ' + fmt(pr, sg) + '.');
    else if (!unequal) steps.push(kind === 'voltage' ? 'With equal impedances, P\u2082/P\u2081 = (V\u2082/V\u2081)\u00b2 = ' + fmt(pr, sg) + '.' : 'With equal impedances, P\u2082/P\u2081 = (I\u2082/I\u2081)\u00b2 = ' + fmt(pr, sg) + '.');
    else steps.push(kind === 'voltage' ? 'P = V\u00b2/Z, so P\u2082/P\u2081 = (V\u2082/V\u2081)\u00b2 \u00d7 Z\u2081/Z\u2082 = ' + fmt(pr, sg) + '.' : 'P = I\u00b2Z, so P\u2082/P\u2081 = (I\u2082/I\u2081)\u00b2 \u00d7 Z\u2082/Z\u2081 = ' + fmt(pr, sg) + '.');
    if (known !== 'db') steps.push('G = 10 \u00d7 log\u2081\u2080(P\u2082/P\u2081) = 10 \u00d7 log\u2081\u2080(' + fmt(pr, sg) + ') = ' + fdb(dB, sg) + ' dB.');
    if (kind !== 'power' && !unequal) steps.push(kind === 'voltage' ? 'The same result from the voltage ratio: 20 \u00d7 log\u2081\u2080(' + fmt(vr, sg) + ') = ' + fdb(20 * Math.log10(vr), sg) + ' dB. The 20-log form is valid only when the input and load impedances are equal.' : 'The same result from the current ratio: 20 \u00d7 log\u2081\u2080(' + fmt(ir, sg) + ') = ' + fdb(20 * Math.log10(ir), sg) + ' dB. The 20-log form is valid only when the input and load impedances are equal.');
    if (kind !== 'power' && unequal) steps.push('Impedances differ (' + fmt(z1, sg) + ' \u03a9 in, ' + fmt(z2, sg) + ' \u03a9 load), so 20 \u00d7 log\u2081\u2080 of the ' + (kind === 'voltage' ? 'voltage' : 'current') + ' ratio alone would give ' + fdb(20 * Math.log10(measured === null ? (kind === 'voltage' ? vr : ir) : measured), sg) + ' dB, which is not the power gain. The calculation above works from power.');
    if (known === 'db') steps.push(unequal ? 'With impedances ' + fmt(z1, sg) + ' \u03a9 in and ' + fmt(z2, sg) + ' \u03a9 load: V\u2082/V\u2081 = \u221a(P\u2082/P\u2081 \u00d7 Z\u2082/Z\u2081) = ' + fmt(vr, sg) + ' and I\u2082/I\u2081 = \u221a(P\u2082/P\u2081 \u00d7 Z\u2081/Z\u2082) = ' + fmt(ir, sg) + '.' : 'With equal impedances, V\u2082/V\u2081 = I\u2082/I\u2081 = 10^(G/20) = ' + fmt(vr, sg) + '.');
    steps.push('Gain is ' + fdb(gain, sg) + ' dB, which is ' + word + '. Attenuation is ' + fdb(-gain, sg) + ' dB.');
    var ver = [], vOk;
    ver.push({ text: '10^(G/10) = ' + fmt(Math.pow(10, dB / 10), sg) + ' equals the power ratio ' + fmt(pr, sg), ok: near(Math.pow(10, dB / 10), pr, 1e-9) });
    var back = powFromMeasure('voltage', vr, z1, z2); ver.push({ text: 'Voltage ratio ' + fmt(vr, sg) + ' gives back the power ratio ' + fmt(back, sg), ok: near(back, pr, 1e-9) });
    back = powFromMeasure('current', ir, z1, z2); ver.push({ text: 'Current ratio ' + fmt(ir, sg) + ' gives back the power ratio ' + fmt(back, sg), ok: near(back, pr, 1e-9) });
    ver.push({ text: 'Voltage ratio \u00d7 current ratio = ' + fmt(vr * ir, sg) + ' equals the power ratio', ok: near(vr * ir, pr, 1e-9) });
    ver.push({ text: 'Nepers and decibels agree: ' + fmt(np, sg) + ' Np \u00d7 8.685890 = ' + fdb(np * 20 / LN10, sg) + ' dB', ok: near(np * 20 / LN10, dB, 1e-9) });
    vOk = checks(ver);
    var rows = [
      ['Gain', fdb(gain, sg) + ' dB', gain > 0 ? 'gain' : gain < 0 ? 'attenuation' : 'unity'],
      ['Attenuation (loss)', fdb(-gain, sg) + ' dB', ''],
      ['Power ratio P\u2082/P\u2081', fmt(pr, sg), ''],
      ['Voltage ratio V\u2082/V\u2081', fmt(vr, sg), unequal ? 'for the impedances given' : 'equal impedances'],
      ['Current ratio I\u2082/I\u2081', fmt(ir, sg), unequal ? 'for the impedances given' : 'equal impedances'],
      ['Nepers', fdb(np, sg) + ' Np', '']
    ];
    if (known === 'values') rows.unshift([qn + '\u2082 \u00f7 ' + qn + '\u2081', fmt(measured, sg), qu + ' / ' + qu]);
    var label = known === 'values' ? 'Decibels: ' + qn + '\u2081 = ' + fmt(v1, sg) + ' ' + qu + ', ' + qn + '\u2082 = ' + fmt(v2, sg) + ' ' + qu : known === 'ratio' ? 'Decibels: ' + KINDS[kind].toLowerCase().split(' (')[0] + ' ' + fmt(rr, sg) : 'Decibels: ' + fdb(g, sg) + ' dB to ratios';
    var res = { ok: true, mode: 'db', kind: kind, known: known, label: label, eq: 'G = 10 \u00d7 log\u2081\u2080(P\u2082/P\u2081)' + (kind !== 'power' && !unequal ? ' = 20 \u00d7 log\u2081\u2080(' + qn + '\u2082/' + qn + '\u2081)' : ''),
      headline: [fdb(gain, sg) + ' dB', word], gainDb: gain, powerRatio: pr, voltageRatio: vr, currentRatio: ir, nepers: np, unequal: unequal, rows: rows, tables: [], steps: steps, verify: ver, verifyOk: vOk };
    res.summary = [label, 'Gain: ' + fdb(gain, sg) + ' dB (' + word + ')', 'Attenuation: ' + fdb(-gain, sg) + ' dB', 'Power ratio: ' + fmt(pr, sg), 'Voltage ratio: ' + fmt(vr, sg), 'Current ratio: ' + fmt(ir, sg), kind !== 'power' ? (unequal ? 'Impedances: ' + fmt(z1, sg) + ' ohm in, ' + fmt(z2, sg) + ' ohm load' : 'Equal impedances assumed') : ''].filter(Boolean).map(mn).join('\n');
    return res;
  }

  /* ---------- 2. power and voltage levels ---------- */
  function level(i) {
    var errs = {}, kind = i.kind === 'voltage' ? 'voltage' : 'power', tbl = kind === 'power' ? PU : VU, unit = tbl[i.unit] ? i.unit : (kind === 'power' ? 'dBm' : 'dBuV'), sg = sigOf(i);
    var zt = String(i.z === undefined ? '' : i.z).trim() === '' ? '50' : i.z, zp = parseNum(zt), Z;
    if (zp.error) errs.z = 'Impedance: ' + zp.error; else if (!(zp.v > 0)) errs.z = 'Impedance must be greater than zero.'; else Z = zp.v;
    var isDb = tbl[unit][1] === null, x = need(i, 'value', errs, 'Value', { positive: !isDb });
    var bad = done(errs); if (bad) return bad;
    var P, V;
    if (kind === 'power') {
      if (!isDb) P = x * tbl[unit][1]; else P = unit === 'dBW' ? Math.pow(10, x / 10) : Math.pow(10, (x - 30) / 10);
      if (!(P > 0) || !isFinite(P)) return fail({ value: 'The value is outside the range this calculator can show.' });
      V = Math.sqrt(P * Z);
    } else {
      if (!isDb) V = x * tbl[unit][1]; else V = unit === 'dBV' ? Math.pow(10, x / 20) : unit === 'dBmV' ? Math.pow(10, (x - 60) / 20) : Math.pow(10, (x - 120) / 20);
      if (!(V > 0) || !isFinite(V)) return fail({ value: 'The value is outside the range this calculator can show.' });
      P = V * V / Z;
    }
    if (!(P > 0) || !isFinite(P) || !isFinite(V) || !(V > 0)) return fail({ value: 'The value is outside the range this calculator can show.' });
    var dBW = 10 * Math.log10(P), dBm = 10 * Math.log10(P * 1e3), dBV = 20 * Math.log10(V), dBmV = 20 * Math.log10(V * 1e3), dBuV = 20 * Math.log10(V * 1e6);
    var steps = [];
    if (kind === 'power') {
      steps.push(isDb ? 'P = 10^(' + (unit === 'dBW' ? 'dBW' : '(dBm \u2212 30)') + '/10) = ' + fpow(P, sg) + '.' : 'P = ' + fmt(x, sg) + ' ' + tbl[unit][0] + ' = ' + fmt(P, sg) + ' W.');
      steps.push('dBW = 10 \u00d7 log\u2081\u2080(P / 1 W) = ' + fdb(dBW, sg) + ' dBW.');
      steps.push('dBm = 10 \u00d7 log\u2081\u2080(P / 1 mW) = ' + fdb(dBm, sg) + ' dBm, which is dBW + 30.');
      steps.push('Across ' + fmt(Z, sg) + ' \u03a9, V = \u221a(P \u00d7 Z) = ' + fvolt(V, sg) + ', so ' + fdb(dBuV, sg) + ' dB\u00b5V.');
    } else {
      steps.push(isDb ? 'V = 10^(' + (unit === 'dBV' ? 'dBV/20' : unit === 'dBmV' ? '(dBmV \u2212 60)/20' : '(dB\u00b5V \u2212 120)/20') + ') = ' + fvolt(V, sg) + '.' : 'V = ' + fmt(x, sg) + ' ' + tbl[unit][0] + ' = ' + fmt(V, sg) + ' V.');
      steps.push('dBV = 20 \u00d7 log\u2081\u2080(V / 1 V) = ' + fdb(dBV, sg) + ' dBV; dBmV = dBV + 60 = ' + fdb(dBmV, sg) + '; dB\u00b5V = dBV + 120 = ' + fdb(dBuV, sg) + '.');
      steps.push('Across ' + fmt(Z, sg) + ' \u03a9, P = V\u00b2 / Z = ' + fpow(P, sg) + ', so ' + fdb(dBm, sg) + ' dBm.');
    }
    steps.push('Power and voltage levels are linked only through the impedance. At ' + fmt(Z, sg) + ' \u03a9, dBm = dB\u00b5V \u2212 90 \u2212 10 \u00d7 log\u2081\u2080(Z) = ' + fdb(dBuV - 90 - 10 * Math.log10(Z), sg) + '.');
    var ver = [
      { text: 'dBm \u2212 dBW = ' + fdb(dBm - dBW, sg) + ', which must be 30', ok: near(dBm - dBW, 30, 1e-9) },
      { text: 'dB\u00b5V \u2212 dBV = ' + fdb(dBuV - dBV, sg) + ', which must be 120', ok: near(dBuV - dBV, 120, 1e-9) },
      { text: 'dBm = dB\u00b5V \u2212 90 \u2212 10 log\u2081\u2080(Z) = ' + fdb(dBuV - 90 - 10 * Math.log10(Z), sg) + ' equals ' + fdb(dBm, sg), ok: near(dBuV - 90 - 10 * Math.log10(Z), dBm, 1e-9) },
      { text: 'V\u00b2 / Z = ' + fpow(V * V / Z, sg) + ' equals P', ok: near(V * V / Z, P, 1e-9) },
      { text: '10^(dBm/10) mW = ' + fpow(Math.pow(10, dBm / 10) * 1e-3, sg) + ' equals P', ok: near(Math.pow(10, dBm / 10) * 1e-3, P, 1e-9) }
    ];
    var rows = [
      ['Power', fpow(P, sg), fmt(P, sg) + ' W'], ['Power in mW', fmt(P * 1e3, sg) + ' mW', ''], ['dBW', fdb(dBW, sg) + ' dBW', 'reference 1 W'], ['dBm', fdb(dBm, sg) + ' dBm', 'reference 1 mW'],
      ['Voltage across ' + fmt(Z, sg) + ' \u03a9', fvolt(V, sg), fmt(V, sg) + ' V'], ['dBV', fdb(dBV, sg) + ' dBV', 'reference 1 V'], ['dBmV', fdb(dBmV, sg) + ' dBmV', 'reference 1 mV'], ['dB\u00b5V', fdb(dBuV, sg) + ' dB\u00b5V', 'reference 1 \u00b5V']
    ];
    var inTxt = fmt(x, sg) + ' ' + tbl[unit][0], label = 'Level: ' + inTxt + ' across ' + fmt(Z, sg) + ' \u03a9';
    var res = { ok: true, mode: 'level', kind: kind, label: label, eq: kind === 'power' ? 'dBm = 10 \u00d7 log\u2081\u2080(P / 1 mW)' : 'dB\u00b5V = 20 \u00d7 log\u2081\u2080(V / 1 \u00b5V)', headline: kind === 'power' ? [fdb(dBm, sg) + ' dBm', fdb(dBW, sg) + ' dBW \u00b7 ' + fpow(P, sg)] : [fdb(dBuV, sg) + ' dB\u00b5V', fdb(dBV, sg) + ' dBV \u00b7 ' + fvolt(V, sg)],
      powerW: P, volts: V, dBW: dBW, dBm: dBm, dBV: dBV, dBmV: dBmV, dBuV: dBuV, z: Z, rows: rows, tables: [], steps: steps, verify: ver, verifyOk: checks(ver) };
    res.summary = [label].concat(rows.map(function (r) { return r[0] + ': ' + r[1]; })).map(mn).join('\n');
    return res;
  }

  /* ---------- 3. first-order RC and RL filters ---------- */
  function lpGain(x) { return x > 1e100 ? -20 * Math.log10(x) : -(10 / LN10) * Math.log1p(x * x); }
  function hpGain(x) { return x < 1e-100 ? 20 * Math.log10(x) : -(10 / LN10) * Math.log1p(1 / (x * x)); }
  function point(hp, x) { /* x = f / fc */
    var ratio = hp ? x / Math.hypot(1, x) : 1 / Math.hypot(1, x);
    return { x: x, db: hp ? hpGain(x) : lpGain(x), ratio: ratio, phase: hp ? Math.atan(1 / x) * 180 / Math.PI : -Math.atan(x) * 180 / Math.PI };
  }
  function filter(i) {
    var errs = {}, ft = i.ftype === 'rl' || i.ftype === 'fc' ? i.ftype : 'rc', hp = i.resp === 'hp', sg = sigOf(i);
    var ru = RU[i.ru] ? i.ru : 'ohm', cu = CU[i.cu] ? i.cu : 'uF', lu = LU[i.lu] ? i.lu : 'mH', fu = FU[i.fu] ? i.fu : 'Hz', cu2 = FU[i.fcu] ? i.fcu : 'Hz';
    var R, C, L, fc, f;
    if (ft === 'rc') { R = need(i, 'r', errs, 'Resistance', { positive: true }); C = need(i, 'c', errs, 'Capacitance', { positive: true }); }
    else if (ft === 'rl') { R = need(i, 'r', errs, 'Resistance', { positive: true }); L = need(i, 'l', errs, 'Inductance', { positive: true }); }
    else fc = need(i, 'fc', errs, 'Cutoff frequency', { positive: true });
    f = need(i, 'f', errs, 'Operating frequency', { positive: true });
    var bad = done(errs); if (bad) return bad;
    if (R !== undefined && R !== null) R *= RU[ru][1]; if (C) C *= CU[cu][1]; if (L) L *= LU[lu][1]; if (fc) fc *= FU[cu2][1]; f *= FU[fu][1];
    var steps = [], tau;
    if (ft === 'rc') { fc = 1 / (2 * Math.PI * R * C); tau = R * C; steps.push('Cutoff fc = 1 / (2\u03c0RC) = 1 / (2\u03c0 \u00d7 ' + fmt(R, sg) + ' \u03a9 \u00d7 ' + fmt(C, sg) + ' F) = ' + ffreq(fc, sg) + '.'); }
    else if (ft === 'rl') { fc = R / (2 * Math.PI * L); tau = L / R; steps.push('Cutoff fc = R / (2\u03c0L) = ' + fmt(R, sg) + ' \u03a9 / (2\u03c0 \u00d7 ' + fmt(L, sg) + ' H) = ' + ffreq(fc, sg) + '.'); }
    else { tau = 1 / (2 * Math.PI * fc); steps.push('Cutoff fc = ' + ffreq(fc, sg) + ' as entered.'); }
    if (!isFinite(fc) || fc <= 0 || !isFinite(f / fc) || f / fc === 0) return fail({ f: 'The frequency ratio is outside the range this calculator can show.' });
    var x = f / fc, p = point(hp, x);
    steps.push('Frequency ratio f / fc = ' + fmt(f, sg) + ' / ' + fmt(fc, sg) + ' = ' + fmt(x, sg) + '.');
    steps.push(hp ? 'High-pass gain G = \u221210 \u00d7 log\u2081\u2080(1 + (fc/f)\u00b2) = ' + fdb(p.db, sg) + ' dB.' : 'Low-pass gain G = \u221210 \u00d7 log\u2081\u2080(1 + (f/fc)\u00b2) = ' + fdb(p.db, sg) + ' dB.');
    steps.push('Voltage ratio |Vout/Vin| = ' + fmt(p.ratio, sg) + (hp ? ' = (f/fc) / \u221a(1 + (f/fc)\u00b2).' : ' = 1 / \u221a(1 + (f/fc)\u00b2).'));
    steps.push('Phase of Vout relative to Vin = ' + fdb(p.phase, sg) + '\u00b0' + (hp ? ' (leading: + arctan(fc/f)).' : ' (lagging: \u2212 arctan(f/fc)).'));
    steps.push('At f = fc the gain is \u221210 \u00d7 log\u2081\u2080(2) = \u22123.0103 dB (the half-power point) and the phase is ' + (hp ? '+45' : '\u221245') + '\u00b0. Far from fc the slope is ' + (hp ? '+20' : '\u221220') + ' dB per decade.');
    var ver = [], pc = point(hp, 1);
    ver.push({ text: '20 \u00d7 log\u2081\u2080(voltage ratio) = ' + fdb(20 * Math.log10(p.ratio), sg) + ' dB equals the gain ' + fdb(p.db, sg) + ' dB', ok: near(20 * Math.log10(p.ratio), p.db, 1e-9) });
    ver.push({ text: 'At fc the gain is ' + fdb(pc.db, sg) + ' dB, which must be \u22123.0103 dB', ok: near(pc.db, -10 * Math.log10(2), 1e-12) });
    ver.push({ text: hp ? 'tan(phase) \u00d7 (f/fc) = ' + fmt(Math.tan(p.phase * Math.PI / 180) * x, sg) + ' must be 1' : 'tan(\u2212phase) = ' + fmt(-Math.tan(p.phase * Math.PI / 180), sg) + ' equals f/fc = ' + fmt(x, sg), ok: hp ? near(Math.tan(p.phase * Math.PI / 180) * x, 1, 1e-9) : near(-Math.tan(p.phase * Math.PI / 180), x, 1e-9) });
    var tenX = point(hp, hp ? x / 10 : x * 10), slope = tenX.db - p.db;
    if ((hp ? x <= 0.1 : x >= 10)) ver.push({ text: 'One decade further into the stop band changes the gain by ' + fdb(slope, sg) + ' dB, close to ' + (hp ? '\u2212' : '\u2212') + '20 dB', ok: Math.abs(Math.abs(slope) - 20) < 0.5 });
    if (ft !== 'fc') ver.push({ text: 'Time constant \u03c4 = ' + fmt(tau, sg) + ' s gives fc = 1/(2\u03c0\u03c4) = ' + ffreq(1 / (2 * Math.PI * tau), sg), ok: near(1 / (2 * Math.PI * tau), fc, 1e-9) });
    var mult = [0.01, 0.1, 0.5, 1, 2, 5, 10, 100], sweep = mult.map(function (m) { var q = point(hp, m); return ['fc \u00d7 ' + fmt(m, 4), ffreq(fc * m, sg), fdb(q.db, sg) + ' dB', fmt(q.ratio, sg), fdb(q.phase, sg) + '\u00b0']; });
    var plot = []; for (var k = 0; k <= 80; k++) { var xx = Math.pow(10, -2 + 4 * k / 80), q = point(hp, xx); plot.push({ f: fc * xx, x: xx, db: q.db, phase: q.phase }); }
    var kindName = (ft === 'rl' ? 'RL' : ft === 'rc' ? 'RC' : 'First-order') + ' ' + (hp ? 'high-pass' : 'low-pass');
    var rows = [['Cutoff frequency fc', ffreq(fc, sg), '\u22123 dB point'], ['Operating frequency f', ffreq(f, sg), 'f / fc = ' + fmt(x, sg)], ['Gain', fdb(p.db, sg) + ' dB', p.db < 0 ? 'attenuation ' + fdb(-p.db, sg) + ' dB' : ''], ['Voltage ratio', fmt(p.ratio, sg), ''], ['Power ratio', fmt(p.ratio * p.ratio, sg), ''], ['Phase', fdb(p.phase, sg) + '\u00b0', hp ? 'leading' : 'lagging'], ['Time constant \u03c4', fmt(tau, sg) + ' s', ft === 'rc' ? 'RC' : ft === 'rl' ? 'L / R' : '1 / (2\u03c0fc)']];
    var label = kindName + ' filter, f = ' + ffreq(f, sg) + ', fc = ' + ffreq(fc, sg);
    var res = { ok: true, mode: 'filter', label: label, eq: hp ? 'G = \u221210 \u00d7 log\u2081\u2080(1 + (fc/f)\u00b2)' : 'G = \u221210 \u00d7 log\u2081\u2080(1 + (f/fc)\u00b2)', headline: [fdb(p.db, sg) + ' dB', kindName + ' \u00b7 fc = ' + ffreq(fc, sg)], fc: fc, gainDb: p.db, ratio: p.ratio, phase: p.phase, tau: tau, hp: hp, x: x, rows: rows,
      tables: [{ title: 'Frequency sweep', head: ['Frequency', 'Hz', 'Gain', 'Voltage ratio', 'Phase'], rows: sweep }], plot: plot, steps: steps, verify: ver, verifyOk: checks(ver) };
    res.summary = [label].concat(rows.map(function (r) { return r[0] + ': ' + r[1]; })).map(mn).join('\n');
    return res;
  }

  /* ---------- 4. gain and loss chain ---------- */
  var LVU = { dBm: ['dBm', null], dBW: ['dBW', null], mW: ['mW', 1e-3], W: ['W', 1] };
  function chain(i) {
    var errs = {}, unit = LVU[i.unit] ? i.unit : 'dBm', sg = sigOf(i), isDb = LVU[unit][1] === null;
    var x = need(i, 'value', errs, 'Input level', { positive: !isDb });
    var txt = String(i.stages === undefined ? '' : i.stages).trim(), toks = txt === '' ? [] : txt.split(/[\s,;]+/).map(function (t) { return t.replace(/db$/i, ''); }).filter(function (t) { return t !== ''; }), gains = [];
    if (!toks.length) errs._empty = true;
    else if (toks.length > 50) errs.stages = 'Use at most 50 stages.';
    else toks.forEach(function (t, k) { if (errs.stages) return; var p = parseNum(t); if (p.error || p.empty) errs.stages = 'Stage ' + (k + 1) + ' (' + t + '): ' + (p.error || 'enter a number.') + ' Write gains as +20 and losses as \u22123, in dB.'; else if (Math.abs(p.v) > 1000) errs.stages = 'Stage ' + (k + 1) + ': a gain or loss of more than 1000 dB is not used here.'; else gains.push(p.v); });
    var bad = done(errs); if (bad) return bad;
    var inDbm = isDb ? (unit === 'dBm' ? x : x + 30) : 10 * Math.log10(x * LVU[unit][1] * 1e3);
    var lvl = inDbm, tot = 0, rows = [['\u2014 input', '', '0', fdb(lvl, sg) + ' dBm', fpow(Math.pow(10, lvl / 10) * 1e-3, sg)]], pmin = lvl, pmax = lvl;
    gains.forEach(function (g, k) { lvl += g; tot += g; if (lvl < pmin) pmin = lvl; if (lvl > pmax) pmax = lvl; rows.push([String(k + 1), fdb(g, sg) + ' dB', fdb(tot, sg) + ' dB', fdb(lvl, sg) + ' dBm', Math.abs(lvl) > 3000 ? 'out of range' : fpow(Math.pow(10, lvl / 10) * 1e-3, sg)]); });
    if (Math.abs(lvl) > 3000 || Math.abs(inDbm) > 3000) return fail({ stages: 'The level goes outside the range this calculator can show.' });
    var pout = Math.pow(10, lvl / 10) * 1e-3, pin = Math.pow(10, inDbm / 10) * 1e-3, pr = Math.pow(10, tot / 10);
    var steps = ['Input level = ' + fdb(inDbm, sg) + ' dBm (' + fpow(pin, sg) + ').', 'Decibels add along a chain, because the power ratios multiply and log(ab) = log(a) + log(b). Total gain = ' + gains.map(function (g) { return fdb(g, sg); }).join(' + ').replace(/\+ -/g, '\u2212 ') + ' = ' + fdb(tot, sg) + ' dB.', 'Output level = ' + fdb(inDbm, sg) + ' + ' + fdb(tot, sg) + ' = ' + fdb(lvl, sg) + ' dBm = ' + fpow(pout, sg) + '.', 'Total power ratio = 10^(' + fdb(tot, sg) + '/10) = ' + fmt(pr, sg) + '. The levels apply to power; each stage must be matched to the next for the dB to add.'];
    var prod = gains.reduce(function (a, g) { return a * Math.pow(10, g / 10); }, 1);
    var ver = [{ text: 'The product of the stage power ratios = ' + fmt(prod, sg) + ' equals 10^(total/10) = ' + fmt(pr, sg), ok: near(prod, pr, 1e-9) }, { text: 'Output power ' + fpow(pout, sg) + ' = input power \u00d7 total ratio = ' + fpow(pin * pr, sg), ok: near(pout, pin * pr, 1e-9) }, { text: '10 \u00d7 log\u2081\u2080(output / input) = ' + fdb(10 * Math.log10(pout / pin), sg) + ' dB equals the total ' + fdb(tot, sg) + ' dB', ok: near(10 * Math.log10(pout / pin), tot, 1e-9) }];
    var rowsMain = [['Total gain', fdb(tot, sg) + ' dB', tot > 0 ? 'gain' : tot < 0 ? 'net loss' : 'unity'], ['Total power ratio', fmt(pr, sg), ''], ['Input level', fdb(inDbm, sg) + ' dBm', fpow(pin, sg)], ['Output level', fdb(lvl, sg) + ' dBm', fpow(pout, sg)], ['Output level', fdb(lvl - 30, sg) + ' dBW', ''], ['Highest level in the chain', fdb(pmax, sg) + ' dBm', ''], ['Lowest level in the chain', fdb(pmin, sg) + ' dBm', '']];
    var label = 'Chain: ' + fmt(x, sg) + ' ' + LVU[unit][0] + ' through ' + gains.length + ' stage' + (gains.length === 1 ? '' : 's');
    var res = { ok: true, mode: 'chain', label: label, eq: 'Output (dBm) = input (dBm) + G\u2081 + G\u2082 + \u2026', headline: [fdb(lvl, sg) + ' dBm', 'total gain ' + fdb(tot, sg) + ' dB \u00b7 ' + fpow(pout, sg)], totalDb: tot, outDbm: lvl, inDbm: inDbm, outW: pout, rows: rowsMain,
      tables: [{ title: 'Level after each stage', head: ['Stage', 'Gain', 'Cumulative', 'Level', 'Power'], rows: rows }], steps: steps, verify: ver, verifyOk: checks(ver) };
    res.summary = [label].concat(rowsMain.map(function (r) { return r[0] + ': ' + r[1]; })).map(mn).join('\n');
    return res;
  }

  function run(i) {
    i = i || {};
    var m = i.mode;
    if (m === 'level') return level(i);
    if (m === 'filter') return filter(i);
    if (m === 'chain') return chain(i);
    return decibel(i);
  }
  var api = { run: run, parseNum: parseNum, fmt: fmt, mn: mn, point: point, UNITS: { RU: RU, CU: CU, LU: LU, FU: FU, PU: PU, VU: VU, LVU: LVU }, KINDS: KINDS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EngLog = api;
})(typeof window !== 'undefined' ? window : this);
