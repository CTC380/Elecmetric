/* Builds the Log Calculator, Mode 05 (Engineering Logarithmic Calculator), at calculators/engineering-logarithm/. Run: node tools/eng_log_page.js
   A new address (the CEO note's /engineering/ paths are not used, as for Modes 01 to 04), so it is not a STANDALONE_OVERRIDES page.
   Shell and style block come from the built page calculators/bcd-converter/index.html. Every example value on the page is calculated by tools/eng_log_engine.js at build time. */
const fs = require('fs'), path = require('path');
const En = require('./eng_log_engine.js'), lm = require('./log_modes.js'), root = path.join(__dirname, '..');
const shell = fs.readFileSync(path.join(root, 'calculators/bcd-converter/index.html'), 'utf8');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const mn = En.mn;
const tbl = (head, rows) => '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ' + head.join(', ') + '"><table><thead><tr>' + head.map((h) => '<th>' + esc(h) + '</th>').join('') + '</tr></thead><tbody>' + rows.map((r) => '<tr>' + r.map((c) => '<td>' + esc(mn(c)) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';
const faqs = (a) => '<section id="faq"><h2>Questions</h2>' + a.map((q) => '<h3>' + esc(q[0]) + '</h3><p>' + esc(q[1]) + '</p>').join('') + '</section>';
const run = (i) => { const r = En.run(i); if (!r.ok) throw new Error('example ' + JSON.stringify(i) + ': ' + r.error); return r; };
const F = En.fmt, db = (x) => mn(F(x, 6));

/* examples, all from the engine */
const DB = (kind, v1, v2, z) => run(Object.assign({ mode: 'db', kind, known: 'values', v1, v2 }, z ? { z1: z[0], z2: z[1] } : {}));
const DBR = (r) => run({ mode: 'db', kind: 'power', known: 'ratio', ratio: String(r) });
const DBG = (g) => run({ mode: 'db', kind: 'power', known: 'db', db: String(g) });
const LV = (kind, unit, value, z) => run({ mode: 'level', kind, unit, value, z: z || '50' });
const FL = (o) => run(Object.assign({ mode: 'filter', ftype: 'rc', resp: 'lp' }, o));
const CH = (o) => run(Object.assign({ mode: 'chain' }, o));

const EXAMPLES = [
  ['db', { kind: 'power', known: 'values', v1: '1', v2: '100', z1: '', z2: '', ratio: '', db: '' }, 'Power 1 W to 100 W'],
  ['db', { kind: 'voltage', known: 'values', v1: '1', v2: '10', z1: '', z2: '', ratio: '', db: '' }, 'Voltage 1 V to 10 V'],
  ['db', { kind: 'voltage', known: 'values', v1: '1', v2: '10', z1: '50', z2: '75', ratio: '', db: '' }, 'Voltage into a different impedance'],
  ['db', { kind: 'power', known: 'db', v1: '', v2: '', z1: '', z2: '', ratio: '', db: '-3' }, '\u22123 dB to ratios'],
  ['db', { kind: 'power', known: 'ratio', v1: '', v2: '', z1: '', z2: '', ratio: '2', db: '' }, 'Power ratio 2'],
  ['level', { kind: 'power', unit: 'dBm', value: '30', z: '50' }, '30 dBm'],
  ['level', { kind: 'power', unit: 'W', value: '20', z: '50' }, '20 W'],
  ['level', { kind: 'voltage', unit: 'dBuV', value: '107', z: '50' }, '107 dB\u00b5V at 50 \u03a9'],
  ['level', { kind: 'voltage', unit: 'V', value: '1', z: '50' }, '1 V'],
  ['filter', { ftype: 'rc', resp: 'lp', r: '1', ru: 'kohm', c: '0.1', cu: 'uF', l: '10', lu: 'mH', fc: '1', fcu: 'kHz', f: '1.59155', fu: 'kHz' }, 'RC low-pass at fc'],
  ['filter', { ftype: 'rc', resp: 'lp', r: '1', ru: 'kohm', c: '0.1', cu: 'uF', l: '10', lu: 'mH', fc: '1', fcu: 'kHz', f: '15.9155', fu: 'kHz' }, 'RC low-pass, one decade above fc'],
  ['filter', { ftype: 'rl', resp: 'hp', r: '100', ru: 'ohm', c: '0.1', cu: 'uF', l: '10', lu: 'mH', fc: '1', fcu: 'kHz', f: '1', fu: 'kHz' }, 'RL high-pass'],
  ['chain', { unit: 'dBm', value: '0', stages: '+20, -3, -1.5, +12' }, 'Amplifier chain from 0 dBm'],
  ['chain', { unit: 'dBm', value: '-10', stages: '-3, -1.2, +18, -0.5, +25' }, 'Receiver line-up from \u221210 dBm']
];
const chips = EXAMPLES.map((e) => '<button type="button" class="chipb" data-ex="' + esc(JSON.stringify({ m: e[0], f: e[1] })) + '">' + esc(mn(e[2])) + '</button>').join('');

const opts = (T, sel) => Object.keys(T).map((k) => '<option value="' + k + '"' + (k === sel ? ' selected' : '') + '>' + esc(T[k][0]) + '</option>').join('');
const selOf = (id, label, list, sel, extra) => '<div class="ns-f"' + (extra || '') + '><label for="' + id + '" class="ns-l">' + label + '</label><select id="' + id + '" class="ns-sel">' + list.map((o) => '<option value="' + o[0] + '"' + (o[0] === sel ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select></div>';
const inp = (id, label, v, ph, wrap, lid) => '<div class="ns-f" id="' + wrap + '"><label for="' + id + '" class="ns-l"' + (lid ? ' id="' + lid + '"' : '') + '>' + label + '</label><input id="' + id + '" class="ns-in" type="text" inputmode="decimal" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" aria-describedby="nu-err" value="' + v + '" placeholder="' + ph + '"></div>';
const withUnit = (id, label, v, ph, wrap, uid, T, sel) => '<div class="ns-f" id="' + wrap + '"><label for="' + id + '" class="ns-l">' + label + '</label><div style="display:flex;gap:6px"><input id="' + id + '" class="ns-in" type="text" inputmode="decimal" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" aria-describedby="nu-err" value="' + v + '" placeholder="' + ph + '" style="min-width:0;flex:1 1 auto"><select id="' + uid + '" class="ns-sel" aria-label="' + label + ' unit" style="flex:0 0 auto;width:auto">' + opts(T, sel) + '</select></div></div>';
const U = En.UNITS;

const tool = '<div id="nu"><section class="card ns-card"><div class="ns-try" id="nu-tabs" role="tablist" aria-label="Choose a calculation">' +
  [['db', 'Decibels'], ['level', 'dBm, dBW and voltage levels'], ['filter', 'RC and RL filter gain'], ['chain', 'Gain and loss chain']].map((t, k) => '<button type="button" role="tab" class="chipb" id="nu-tab-' + t[0] + '" data-tab="' + t[0] + '" aria-selected="' + (k === 0) + '"' + (k ? ' tabindex="-1"' : '') + ' aria-controls="nu-p-' + t[0] + '">' + t[1] + '</button>').join('') + '</div>' +
  /* decibels */
  '<div id="nu-p-db" role="tabpanel" aria-labelledby="nu-tab-db"><p class="note">Turn a power, voltage or current ratio into decibels, or decibels back into ratios. Enter the input and output values, a ratio, or a gain in dB.</p><div class="qgrid q3">' +
  selOf('nu-dk', 'Quantity', [['power', 'Power'], ['voltage', 'Voltage'], ['current', 'Current']], 'power') + selOf('nu-dn', 'You know', [['values', 'Input and output values'], ['ratio', 'The ratio'], ['db', 'The gain in dB']], 'values') +
  inp('nu-v1', 'Input P\u2081', '1', 'e.g. 1', 'nu-f-v1', 'nu-l-v1') + inp('nu-v2', 'Output P\u2082', '100', 'e.g. 100', 'nu-f-v2', 'nu-l-v2') + inp('nu-ratio', 'Ratio', '100', 'e.g. 100 or 0.5', 'nu-f-ratio', 'nu-l-ratio') + inp('nu-db', 'Gain (dB)', '20', 'e.g. 20 or -3', 'nu-f-db') +
  inp('nu-z1', 'Input impedance (\u03a9), optional', '', 'empty = equal', 'nu-f-z1') + inp('nu-z2', 'Load impedance (\u03a9), optional', '', 'empty = equal', 'nu-f-z2') + '</div>' +
  '<p class="note" id="nu-z-note">For voltage and current, the 20 \u00d7 log\u2081\u2080 rule holds only when the input and load impedances are equal. Enter both impedances if they differ and the calculator works from power instead.</p></div>' +
  /* levels */
  '<div id="nu-p-level" role="tabpanel" aria-labelledby="nu-tab-level" hidden><p class="note">Convert between watts, milliwatts, dBW and dBm, or between volts, millivolts, microvolts, dBV, dBmV and dB\u00b5V. Every answer is shown in all of them.</p><div class="qgrid q3">' +
  selOf('nu-lk', 'Quantity', [['power', 'Power level'], ['voltage', 'Voltage level']], 'power') + '<div class="ns-f"><label for="nu-lu" class="ns-l">Unit</label><select id="nu-lu" class="ns-sel"><option value="dBm" selected>dBm</option></select></div>' +
  inp('nu-lv', 'Value', '30', 'e.g. 30 or 0.5', 'nu-f-lv') + inp('nu-lz', 'Impedance (\u03a9)', '50', 'e.g. 50, 75, 600', 'nu-f-lz') + '</div><p class="note" id="nu-lz-note"></p></div>' +
  /* filters */
  '<div id="nu-p-filter" role="tabpanel" aria-labelledby="nu-tab-filter" hidden><p class="note">First-order RC and RL filters. Enter the components or the cutoff frequency, then the frequency you want the gain at. The page gives the gain in dB, the voltage ratio, the phase, a frequency sweep and a Bode plot.</p><div class="qgrid q3">' +
  selOf('nu-fty', 'Defined by', [['rc', 'Resistor and capacitor (RC)'], ['rl', 'Resistor and inductor (RL)'], ['fc', 'Cutoff frequency']], 'rc') + selOf('nu-fre', 'Response', [['lp', 'Low-pass'], ['hp', 'High-pass']], 'lp') +
  withUnit('nu-fR', 'Resistance R', '1', 'e.g. 1', 'nu-f-R', 'nu-fRu', U.RU, 'kohm') + withUnit('nu-fC', 'Capacitance C', '0.1', 'e.g. 0.1', 'nu-f-C', 'nu-fCu', U.CU, 'uF') + withUnit('nu-fL', 'Inductance L', '10', 'e.g. 10', 'nu-f-L', 'nu-fLu', U.LU, 'mH') + withUnit('nu-fF', 'Cutoff frequency fc', '1', 'e.g. 1', 'nu-f-F', 'nu-fFu', U.FU, 'kHz') +
  withUnit('nu-ff', 'Operating frequency f', '1.59155', 'e.g. 1.59155', 'nu-f-f', 'nu-ffu', U.FU, 'kHz') + '</div></div>' +
  /* chain */
  '<div id="nu-p-chain" role="tabpanel" aria-labelledby="nu-tab-chain" hidden><p class="note">Follow a signal level through amplifiers, attenuators, cables and filters. Write the gain of each stage in dB, with a minus sign for a loss. Decibels add along the chain.</p><div class="qgrid q2">' +
  inp('nu-cv', 'Input level', '0', 'e.g. 0', 'nu-f-cv') + selOf('nu-cu', 'Unit', [['dBm', 'dBm'], ['dBW', 'dBW'], ['mW', 'mW'], ['W', 'W']], 'dBm') + '</div><div class="qgrid q1"><div class="ns-f"><label for="nu-cs" class="ns-l">Stage gains in dB (separate with commas, spaces or new lines)</label><textarea id="nu-cs" class="ns-in" rows="3" autocomplete="off" spellcheck="false" aria-describedby="nu-err" placeholder="e.g. +20, -3, -1.5, +12">+20, -3, -1.5, +12</textarea></div></div></div>' +
  '<div class="qgrid q1"><div class="ns-f"><label for="nu-sig" class="ns-l">Significant figures</label><select id="nu-sig" class="ns-sel"><option value="4">4</option><option value="6" selected>6</option><option value="8">8</option><option value="10">10</option><option value="12">12</option></select></div></div>' +
  '<p class="qeq" id="nu-eq" aria-live="polite"></p><p class="note ns-msg" id="nu-err" role="status"></p><div class="ns-act"><button type="button" class="btn2" data-act="reset">Reset</button></div>' +
  '<div class="ns-try"><span class="ns-l">Try</span> ' + chips + '</div><div id="nu-out" aria-live="polite"></div><div id="nu-plot"></div><p class="sr-only" id="nu-note" role="status" aria-live="polite"></p><noscript><p class="note">This tool needs JavaScript. This tool does not submit calculator inputs to Elecmetric.</p></noscript></section>' +
  '<section class="card"><h2>Working</h2><div id="nu-steps"></div></section><section class="card"><h2>Checks</h2><div id="nu-verify"></div></section><section class="card"><h2>History</h2><div id="nu-hist"></div></section></div>';

/* page content, every number from the engine */
const dbTable = tbl(['Ratio (power)', 'Gain', 'Voltage or current ratio (equal impedances)'], [0.001, 0.01, 0.1, 0.5, 1, 2, 4, 10, 100, 1000, 1e6].map((r) => { const x = DBR(r); return [F(r, 6), db(x.gainDb) + ' dB', F(x.voltageRatio, 6)]; }));
const dbRev = tbl(['Gain', 'Power ratio', 'Voltage ratio (equal impedances)'], [-40, -20, -10, -6, -3, 0, 3, 6, 10, 20, 40, 60].map((g) => { const x = DBG(g); return [(g > 0 ? '+' : '') + g + ' dB', F(x.powerRatio, 6), F(x.voltageRatio, 6)]; }));
const refs = tbl(['Unit', 'Reference', 'Formula', 'Example'], [
  ['dBW', '1 W', 'dBW = 10 \u00d7 log\u2081\u2080(P / 1 W)', '100 W = ' + db(LV('power', 'W', '100').dBW) + ' dBW'],
  ['dBm', '1 mW', 'dBm = 10 \u00d7 log\u2081\u2080(P / 1 mW)', '1 W = ' + db(LV('power', 'W', '1').dBm) + ' dBm'],
  ['dBV', '1 V', 'dBV = 20 \u00d7 log\u2081\u2080(V / 1 V)', '2 V = ' + db(LV('voltage', 'V', '2').dBV) + ' dBV'],
  ['dBmV', '1 mV', 'dBmV = 20 \u00d7 log\u2081\u2080(V / 1 mV)', '1 V = ' + db(LV('voltage', 'V', '1').dBmV) + ' dBmV'],
  ['dB\u00b5V', '1 \u00b5V', 'dB\u00b5V = 20 \u00d7 log\u2081\u2080(V / 1 \u00b5V)', '1 mV = ' + db(LV('voltage', 'mV', '1').dBuV) + ' dB\u00b5V']]);
const dbmRows = [-30, -10, 0, 10, 20, 30, 40, 43, 50].map((d) => { const x = LV('power', 'dBm', String(d)); return [d + ' dBm', db(x.dBW) + ' dBW', En.run({ mode: 'level', kind: 'power', unit: 'dBm', value: String(d), z: '50' }).rows[0][1]]; });
const dbmTbl = tbl(['Level', 'In dBW', 'Power'], dbmRows);
const rcEx = FL({ r: '1', ru: 'kohm', c: '0.1', cu: 'uF', f: '1', fu: 'kHz' });
const swTbl = tbl(rcEx.tables[0].head, FL({ r: '1', ru: 'kohm', c: '0.1', cu: 'uF', f: '1', fu: 'kHz' }).tables[0].rows);
const hpTbl = tbl(rcEx.tables[0].head, FL({ resp: 'hp', r: '1', ru: 'kohm', c: '0.1', cu: 'uF', f: '1', fu: 'kHz' }).tables[0].rows);
const chEx = CH({ unit: 'dBm', value: '-10', stages: '-3, -1.2, +18, -0.5, +25' });
const chTbl = tbl(chEx.tables[0].head, chEx.tables[0].rows);
const uneq = DB('voltage', '1', '10', ['50', '75']), eqv = DB('voltage', '1', '10');
const mistakes = tbl(['Common mistake', 'Why it is wrong', 'Check'], [
  ['Using 20 log for any voltage ratio', 'The 20-log rule comes from P = V\u00b2/R and needs the same impedance at both ends. With different impedances the power ratio also depends on Z\u2081/Z\u2082.', 'A 1 V to 10 V step is ' + db(eqv.gainDb) + ' dB at equal impedances but ' + db(uneq.gainDb) + ' dB from 50 \u03a9 into 75 \u03a9'],
  ['Adding two dBm values', 'dBm is a level, so two levels do not add in dB. Convert to milliwatts, add the powers, then convert back. A gain in dB can be added to a level in dBm.', '0 dBm + 0 dBm = 1 mW + 1 mW = 2 mW = ' + db(10 * Math.log10(2)) + ' dBm, not 0 dBm'],
  ['Taking 3 dB as a factor of 2 for voltage', '3 dB doubles the power but multiplies voltage and current by \u221a2.', '+3 dB gives a power ratio of ' + F(DBG(3).powerRatio, 5) + ' and a voltage ratio of ' + F(DBG(3).voltageRatio, 5)],
  ['Mixing up dBW and dBm', 'dBm is relative to 1 mW and dBW to 1 W, so dBm = dBW + 30.', '0 dBW = ' + db(LV('power', 'dBW', '0').dBm) + ' dBm'],
  ['Taking the logarithm of zero or a negative number', 'A real logarithm needs a positive argument. Zero gain is a ratio of 1, not 0, and no signal at all has no dB value.', 'Zero ratio: undefined. Negative ratio: no real result. Use the size (magnitude) of a voltage or current.']
]);
const related = [['logarithm', 'Log Calculator (Mode 01)'], ['antilog-calculator', 'Antilog Calculator (Mode 02)'], ['log-solver', 'Log Solver (Mode 03)'], ['log-rules', 'Logarithm Rules (Mode 04)'], ['decibel', 'Decibel Converter'], ['bode-plot', 'Bode Plot'], ['rc-filter-cutoff', 'RC Filter Cutoff'], ['op-amp-gain', 'Op-Amp Gain'], ['scientific-calculator', 'Scientific Calculator']].filter((x) => fs.existsSync(path.join(root, 'calculators', x[0], 'index.html'))).map((x) => ['../' + x[0] + '/', x[1]]);
[['dbm-calculator', 'dBm Calculator'], ['dbw-calculator', 'dBW Calculator'], ['power-gain-db', 'Power Gain in dB'], ['voltage-gain-db', 'Voltage Gain in dB'], ['signal-attenuation-calculator', 'Signal Attenuation Calculator']].forEach((x) => { if (fs.existsSync(path.join(root, 'calculators', x[0], 'index.html'))) related.push(['../' + x[0] + '/', x[1]]); });
if (fs.existsSync(path.join(root, 'converters/dbm-converter.html'))) related.push(['../../converters/dbm-converter.html', 'dBm to Watts Converter']);
const page = {
  dir: 'engineering-logarithm', name: 'Engineering Logarithm Calculator',
  title: 'Decibel, dBm and Filter Gain Calculator | Engineering Logarithms', desc: 'Calculate decibels, dBm, dBW, dBV and dB\u00b5V, RC and RL filter gain with a Bode plot, and gain and loss chains. Power, voltage and current ratios, with the impedance condition made explicit.',
  h1: 'Engineering Logarithm Calculator', lede: 'Use the logarithm on real electrical quantities. Convert power, voltage and current ratios to decibels and back, convert between watts, dBW, dBm, dBV and dB\u00b5V, find the gain and phase of an RC or RL filter with a Bode plot, and follow a signal through a chain of gains and losses. Each result shows its working and is checked a second way. Calculate. Check. Understand.',
  body: lm('engineering') + tool +
    '<section id="decibels"><h2>Decibels: power, voltage and current</h2><p>A decibel is ten times the base-10 logarithm of a power ratio. Because power is proportional to the square of voltage or current when the impedance stays the same, the voltage or current ratio gets a factor of 20 instead of 10.</p><p><b>G = 10 \u00d7 log\u2081\u2080(P\u2082 / P\u2081) = 20 \u00d7 log\u2081\u2080(V\u2082 / V\u2081) = 20 \u00d7 log\u2081\u2080(I\u2082 / I\u2081)</b>, the last two only when the input and load impedances are equal.</p><p>A positive result is gain and a negative one is attenuation (loss). A gain of 0 dB means the output equals the input.</p>' + dbTable + '<h3>The other way round</h3>' + dbRev + '</section>' +
    '<section id="impedance"><h2>When the impedances differ</h2><p>Power is V\u00b2/Z, so the power ratio is (V\u2082/V\u2081)\u00b2 \u00d7 Z\u2081/Z\u2082 for voltage, and (I\u2082/I\u2081)\u00b2 \u00d7 Z\u2082/Z\u2081 for current. Enter both impedances and the calculator works from power. In the example, a voltage that rises from 1 V to 10 V gives ' + db(eqv.gainDb) + ' dB at equal impedances, but ' + db(uneq.gainDb) + ' dB when the source is 50 \u03a9 and the load is 75 \u03a9, because the load takes less current for the same power.</p><p>Many instruments still quote voltage gain as 20 \u00d7 log\u2081\u2080(V\u2082/V\u2081) regardless of the impedance. That is a statement about voltage, not power. This page labels which one it means.</p></section>' +
    '<section id="levels"><h2>dBm, dBW, dBV and dB\u00b5V</h2><p>A level in dB needs a reference. The reference is part of the unit.</p>' + refs + '<p>The power units differ only by a fixed 30 dB: dBm = dBW + 30. The voltage units differ by 60 or 120 dB: dBmV = dBV + 60 and dB\u00b5V = dBV + 120. Power and voltage are linked only through an impedance. In 50 \u03a9, dBm = dB\u00b5V \u2212 90 \u2212 10 \u00d7 log\u2081\u2080(50) = dB\u00b5V \u2212 106.99, which is often rounded to \u2212107.</p>' + dbmTbl + '</section>' +
    '<section id="filters"><h2>RC and RL filter gain</h2><p>A first-order filter has a cutoff frequency fc = 1/(2\u03c0RC) for an RC filter and fc = R/(2\u03c0L) for an RL filter. With x = f/fc, a low-pass filter has a gain of \u221210 \u00d7 log\u2081\u2080(1 + x\u00b2) dB and a phase of \u2212arctan(x). A high-pass filter has a gain of \u221210 \u00d7 log\u2081\u2080(1 + 1/x\u00b2) dB and a phase of +arctan(1/x). At f = fc the gain is \u22123.0103 dB, the half-power point, and the phase is \u221245\u00b0 or +45\u00b0. Far from fc the gain changes by 20 dB for each factor of 10 in frequency.</p><h3>Low-pass, R = 1 k\u03a9, C = 0.1 \u00b5F, fc = ' + mn(F(rcEx.fc, 6)) + ' Hz</h3>' + swTbl + '<h3>High-pass, the same components</h3>' + hpTbl + '<p>The Bode plot below the result draws the gain and the phase from fc/100 to 100\u00d7fc, with the cutoff frequency marked by a dashed line and your operating frequency by a dot.</p></section>' +
    '<section id="chain"><h2>Gain and loss chains</h2><p>The power ratios of the stages multiply, so their decibels add. A receiver line-up that starts at \u221210 dBm and passes through a cable loss, a connector, a low-noise amplifier, a filter and a second amplifier:</p>' + chTbl + '<p>Each stage is assumed to be matched to the next one, so the gain of each does not depend on what follows it.</p></section>' +
    '<section id="mistakes"><h2>Common mistakes</h2>' + mistakes + '</section>' +
    '<section id="limits"><h2>What this mode covers</h2><p>It covers real decibel arithmetic, signal levels, first-order filters and level chains. Second-order filters, resonant circuits and noise figure are not part of it, and it does not read an operating frequency from a measured curve. The Bode Plot calculator handles other response shapes. Results are double precision and are rounded to the significant figures you choose.</p></section>' +
    faqs([['How do I convert a ratio to decibels?', 'For a power ratio, G = 10 \u00d7 log\u2081\u2080(P\u2082/P\u2081). For voltage or current, G = 20 \u00d7 log\u2081\u2080 of the ratio when the impedances are equal. A ratio of 100 in power is 20 dB, and a ratio of 10 in voltage is also 20 dB.'],
      ['Why is the factor 10 for power and 20 for voltage?', 'Power varies as the square of voltage at a fixed impedance. Because log(x\u00b2) = 2 log(x), the same decibel value needs 20 \u00d7 log\u2081\u2080 of the voltage ratio.'],
      ['What is the difference between dBm and dBW?', 'dBm is relative to 1 milliwatt and dBW to 1 watt. dBm = dBW + 30, so 0 dBW is 30 dBm and 0 dBm is 1 mW.'],
      ['Can I add dBm values?', 'No. Two levels do not add in dB. You can add a gain in dB to a level in dBm, and you can subtract two levels to get a ratio in dB.'],
      ['Why does the calculator ask for an impedance?', 'Voltage levels such as dB\u00b5V and power levels such as dBm describe the same signal only when the impedance is known. A 50 \u03a9 system is common in radio frequency work and 600 \u03a9 in audio, but the default is only a starting value; change it to match your circuit.'],
      ['Why is the gain at the cutoff frequency \u22123 dB?', 'At fc the output power is half the input power, and 10 \u00d7 log\u2081\u2080(1/2) = \u22123.0103 dB. The voltage ratio is 1/\u221a2 = 0.7071.'],
      ['Why can I not take the dB of zero or a negative number?', 'A real logarithm exists only for a positive argument. Zero gives no finite decibel value, and a negative voltage or current should be entered as its size.'],
      ['How are the results checked?', 'Each result is calculated again from a different form of the formula, for example the voltage ratio back to the power ratio, and the checks are listed under the working. The engine is tested against independent reference values calculated in 60-digit arithmetic.'],
      ['Is anything sent to a server?', 'No. The calculation runs in your browser. The history list is stored only in this browser and you can clear it.']]) +
    '<section id="related"><h2>Related</h2><p>' + related.map((x) => '<a class="chip" href="' + x[0] + '">' + esc(x[1]) + '</a>').join('') + '</p></section>'
};
const css0 = fs.readFileSync(path.join(__dirname, 'antilog_page.js'), 'utf8').match(/const extraCss = '([\s\S]*?)' \+ lm\.css;/)[1].replace(/\\'/g, "'");
const tabCss = '#nu .qgrid.q1{grid-template-columns:minmax(0,1fr)}#nu .qgrid.q2{grid-template-columns:repeat(2,minmax(0,1fr))}#nu .qgrid.q3{grid-template-columns:repeat(3,minmax(0,1fr))}#nu [role=tablist]{margin:0 0 10px}#nu .chipb[aria-selected=true]{background:var(--gold-fill);border-color:var(--gold);font-weight:700}#nu [hidden]{display:none!important}#nu h3{margin:14px 0 6px}#nu textarea.ns-in{width:100%;resize:vertical;font:inherit}#nu #nu-plot svg{margin:6px 0 12px}@media(max-width:700px){#nu .qgrid.q3{grid-template-columns:repeat(2,minmax(0,1fr))}}';
const extraCss = css0.replace(/grid-template-columns:repeat\(2,minmax\(0,1fr\)\) 130px/, 'grid-template-columns:repeat(2,minmax(0,1fr))') + tabCss + lm.css;
const client = fs.readFileSync(path.join(__dirname, 'eng_log_client.js'), 'utf8');
const src = fs.readFileSync(path.join(__dirname, 'eng_log_engine.js'), 'utf8');
let style = shell.match(/<style>#ns[\s\S]*?<\/style>/)[0]; style = style.replace('</style>', extraCss + '</style>');
function assemble(p, preset) {
  let out = shell; const h0 = out.indexOf('<style>'); out = out.slice(0, h0) + style + out.slice(out.indexOf('</style>', h0) + 8);
out = out.replace(/<title>.*?<\/title>/, '<title>' + esc(p.title) + '</title>');
['name="description"', 'property="og:title"', 'property="og:description"', 'name="twitter:title"', 'name="twitter:description"'].forEach((k) => { const v = /title/.test(k) ? p.title : p.desc; out = out.replace(new RegExp('(<meta ' + k + ' content=")[^"]*'), '$1' + esc(v)); });
out = out.replace(/<main class="w">[\s\S]*?<\/main>/, () => '<main class="w"><h1>' + p.h1 + '</h1><p class="lede">' + p.lede + '</p>' + p.body + '</main>');
out = out.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, () => '<script type="application/ld+json">' + JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebApplication', name: p.name, applicationCategory: 'UtilitiesApplication', operatingSystem: 'Any (web browser)', description: p.desc, offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' } }) + '</script>');
const s0 = out.indexOf('<script>/* Elecmetric Universal Number System Converter: engine for Mode 06'); if (s0 < 0) throw new Error('Mode 06 script not found');
out = out.slice(0, s0) + '<script>' + (preset ? 'window.NU_PRESET=' + JSON.stringify(preset).replace(/</g, '\\u003c') + ';' : '') + src + '\n' + client + '</script>' + out.slice(out.indexOf('</script>', s0) + 9);
out = out.split('bcd-converter/index.html').join(p.dir + '/index.html').split('bcd-converter/').join(p.dir + '/');
  return out;
}
module.exports = { assemble, page, tool, tbl, faqs, esc, mn, F, db, run, DB, DBR, DBG, LV, CH, FL, En, lm, root, related, EXAMPLES };
if (require.main === module) {
  const out = assemble(page);
  const p = page;
  const dir = path.join(root, 'calculators', p.dir); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'index.html'), out);
  console.log('wrote calculators/' + p.dir + '/index.html (' + out.length + ' bytes); title ' + p.title.length + ', description ' + p.desc.length + ' characters');
  
}
