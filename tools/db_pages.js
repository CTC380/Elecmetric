/* Builds five focused entry pages for the Log Calculator, Mode 05 (Engineering Logarithmic Calculator). Run: node tools/eng_log_page.js && node tools/db_pages.js
   Each page is the Mode 05 tool opened on one tab with its own starting values (window.NU_PRESET, read by tools/eng_log_client.js), with its own
   explanation for one search need: dBm, dBW, power gain in dB, voltage gain in dB, and signal attenuation.
   Every number on the pages is calculated by tools/eng_log_engine.js at build time. */
const fs = require('fs'), path = require('path');
const M = require('./eng_log_page.js');
const { assemble, tbl, faqs, esc, mn, F, db, run, DB, DBR, DBG, LV, CH, En, lm, root } = M;
const tool = M.tool;

const exists = (s) => fs.existsSync(path.join(root, 'calculators', s, 'index.html'));
const SIB = [['dbm-calculator', 'dBm Calculator'], ['dbw-calculator', 'dBW Calculator'], ['power-gain-db', 'Power Gain in dB'], ['voltage-gain-db', 'Voltage Gain in dB'], ['signal-attenuation-calculator', 'Signal Attenuation Calculator']];
const BASE = [['engineering-logarithm', 'Engineering Logarithm Calculator (Mode 05)'], ['decibel', 'Decibel Converter'], ['logarithm', 'Log Calculator (Mode 01)'], ['antilog-calculator', 'Antilog Calculator (Mode 02)'], ['bode-plot', 'Bode Plot'], ['rc-filter-cutoff', 'RC Filter Cutoff'], ['op-amp-gain', 'Op-Amp Gain']];
const relatedOf = (self) => '<section id="related"><h2>Related</h2><p>' + BASE.concat(SIB).filter((x) => x[0] !== self && (exists(x[0]) || SIB.some((s) => s[0] === x[0]))).map((x) => '<a class="chip" href="../' + x[0] + '/">' + esc(x[1]) + '</a>').join('') + '</p></section>';
const intro = (self, what) => '<p class="note">This page opens ' + what + ' of the <a href="../engineering-logarithm/">Engineering Logarithm Calculator</a>. The other tabs are on the same page, so a gain, a level and a filter can be worked out without leaving it.</p>';
const level = (kind, unit, v) => LV(kind, unit, String(v));

/* ---------- dBm ---------- */
const dbmRows = [-60, -30, -10, 0, 3, 10, 20, 30, 40, 43, 50].map((d) => { const x = level('power', 'dBm', d); return [(d > 0 ? '+' : '') + d + ' dBm', x.rows[0][1], db(x.dBW) + ' dBW', F(x.volts, 4) + ' V']; });
const dbm = {
  dir: 'dbm-calculator', name: 'dBm Calculator',
  title: 'dBm Calculator | dBm to Watts, mW, dBW and Volts',
  desc: 'Convert dBm to watts and milliwatts, watts to dBm, and dBm to dBW and dB\u00b5V. Shows the working, the voltage across 50 \u03a9 or any impedance, and a second check.',
  h1: 'dBm Calculator', lede: 'dBm is power measured against one milliwatt, on a logarithmic scale. Enter a level in dBm to get watts, milliwatts, dBW and the voltage across your impedance, or enter a power to get dBm. Each result shows its working and is checked a second way.',
  preset: { m: 'level', f: { kind: 'power', unit: 'dBm', value: '30', z: '50' } },
  body: () => lm('engineering') + intro('dbm-calculator', 'the dBm and dBW tab') + tool +
    '<section id="formula"><h2>The dBm formulas</h2><p><b>dBm = 10 \u00d7 log\u2081\u2080(P / 1 mW)</b>, and the other way round <b>P (mW) = 10<sup>(dBm / 10)</sup></b>. A level of 0 dBm is exactly 1 mW. Every 10 dB is a factor of 10 in power, and every 3 dB is close to a factor of 2.</p><p>Watts to dBm: dBm = 10 \u00d7 log\u2081\u2080(P in watts \u00d7 1000). For example, 1 W is ' + db(level('power', 'W', 1).dBm) + ' dBm and 100 mW is ' + db(level('power', 'mW', 100).dBm) + ' dBm.</p></section>' +
    '<section id="table"><h2>dBm to power, dBW and volts</h2>' + tbl(['Level', 'Power', 'In dBW', 'Voltage across 50 \u03a9'], dbmRows) + '<p>The voltage column assumes a 50 \u03a9 system and uses V = \u221a(P \u00d7 R). Change the impedance in the calculator for 75 \u03a9, 600 \u03a9 or any other value. The impedance changes the voltage but never the dBm.</p></section>' +
    '<section id="voltage"><h2>dBm and voltage</h2><p>dBm is a power level, so it needs an impedance before it can be turned into a voltage. In 50 \u03a9, 0 dBm is ' + db(level('power', 'dBm', 0).dBuV) + ' dB\u00b5V, which is usually rounded to 107. A level of 0 dBm across 600 \u03a9 is ' + F(run({ mode: 'level', kind: 'power', unit: 'dBm', value: '0', z: '600' }).volts, 5) + ' V, which is why 0 dBm and 0.775 V are linked in audio work.</p></section>' +
    '<section id="mistakes"><h2>Common mistakes</h2>' + tbl(['Mistake', 'Why it is wrong', 'Check'], [
      ['Adding two dBm values', 'dBm is a level. Convert to milliwatts, add the powers, then convert back.', '0 dBm + 0 dBm is 2 mW = ' + db(10 * Math.log10(2)) + ' dBm'],
      ['Mixing up dBm and dBW', 'dBW is relative to 1 W, so dBm = dBW + 30.', '0 dBW = ' + db(level('power', 'dBW', 0).dBm) + ' dBm'],
      ['Reading dBm as a gain', 'A gain in dB is a ratio. A level in dBm is a power. Add a gain to a level to get a new level.', '+10 dBm plus a 6 dB gain is +16 dBm']]) + '</section>' +
    faqs([['What is 0 dBm in watts?', '0 dBm is 1 milliwatt, or 0.001 W.'], ['How do I convert dBm to watts?', 'Divide the dBm value by 10, raise 10 to that power to get milliwatts, then divide by 1000 for watts. 30 dBm is 1000 mW, which is 1 W.'], ['How do I convert watts to dBm?', 'Multiply the power in watts by 1000 to get milliwatts, then take 10 \u00d7 log\u2081\u2080. 1 W is 30 dBm.'], ['What is the difference between dBm and dBW?', 'dBm is relative to 1 mW and dBW to 1 W, so dBm = dBW + 30.'], ['Can I add dBm values?', 'No. Add the powers in milliwatts and convert back. You can add a gain in dB to a level in dBm.'], ['Why does the calculator ask for an impedance?', 'Power does not depend on impedance, but the voltage that carries it does. The impedance is used only to give the voltage and dB\u00b5V.']]) + relatedOf('dbm-calculator')
};

/* ---------- dBW ---------- */
const dbwRows = [-30, -20, -10, 0, 3, 10, 20, 30, 40, 50].map((d) => { const x = level('power', 'dBW', d); return [(d > 0 ? '+' : '') + d + ' dBW', x.rows[0][1], db(x.dBm) + ' dBm']; });
const dbw = {
  dir: 'dbw-calculator', name: 'dBW Calculator',
  title: 'dBW Calculator | dBW to Watts, kW and dBm Converter',
  desc: 'Convert dBW to watts and kilowatts, watts to dBW, and dBW to dBm. Shows the working and a second check. Useful for transmitter power and link budgets.',
  h1: 'dBW Calculator', lede: 'dBW is power measured against one watt, on a logarithmic scale. Enter a level in dBW to get watts and dBm, or enter a power in watts to get dBW. Each result shows its working and is checked a second way.',
  preset: { m: 'level', f: { kind: 'power', unit: 'dBW', value: '20', z: '50' } },
  body: () => lm('engineering') + intro('dbw-calculator', 'the dBm and dBW tab') + tool +
    '<section id="formula"><h2>The dBW formulas</h2><p><b>dBW = 10 \u00d7 log\u2081\u2080(P / 1 W)</b>, and the other way round <b>P (W) = 10<sup>(dBW / 10)</sup></b>. A level of 0 dBW is exactly 1 W. Every 10 dB is a factor of 10 in power.</p><p>For example, 100 W is ' + db(level('power', 'W', 100).dBW) + ' dBW, 1 kW is ' + db(level('power', 'kW', 1).dBW) + ' dBW and 1 mW is ' + db(level('power', 'mW', 1).dBW) + ' dBW.</p></section>' +
    '<section id="table"><h2>dBW to power and dBm</h2>' + tbl(['Level', 'Power', 'In dBm'], dbwRows) + '<p>dBW and dBm differ by a fixed 30 dB, because 1 W is 1000 mW and 10 \u00d7 log\u2081\u2080(1000) = 30.</p></section>' +
    '<section id="use"><h2>Where dBW is used</h2><p>dBW suits high-power systems, where a level in dBm would run to large numbers. A 100 W transmitter is ' + db(level('power', 'W', 100).dBW) + ' dBW but ' + db(level('power', 'W', 100).dBm) + ' dBm. Link budgets add gains and losses in dB to a transmit level, so keeping the whole budget in one unit avoids a 30 dB slip.</p></section>' +
    '<section id="mistakes"><h2>Common mistakes</h2>' + tbl(['Mistake', 'Why it is wrong', 'Check'], [
      ['Using dBW and dBm in the same sum', 'They have different references. Convert first: dBm = dBW + 30.', '0 dBW = ' + db(level('power', 'dBW', 0).dBm) + ' dBm'],
      ['Adding two dBW values', 'dBW is a level. Add the powers in watts and convert back.', '10 W + 10 W = 20 W = ' + db(level('power', 'W', 20).dBW) + ' dBW, not 20 dBW'],
      ['Taking the log of a power in milliwatts', 'The reference for dBW is 1 W. Divide by 1 W, not 1 mW.', '500 mW = ' + db(level('power', 'mW', 500).dBW) + ' dBW']]) + '</section>' +
    faqs([['What is 0 dBW in watts?', '0 dBW is 1 watt.'], ['How do I convert dBW to watts?', 'Divide the dBW value by 10 and raise 10 to that power. 20 dBW is 10<sup>2</sup> = 100 W.'.replace('<sup>2</sup>', '\u00b2')], ['How do I convert watts to dBW?', 'Take 10 \u00d7 log\u2081\u2080 of the power in watts. 100 W is 20 dBW.'], ['How do I convert dBW to dBm?', 'Add 30. 0 dBW is 30 dBm and 10 dBW is 40 dBm.'], ['Can I add dBW values?', 'No. Add the powers in watts and convert back. You can add a gain in dB to a level in dBW.']]) + relatedOf('dbw-calculator')
};

/* ---------- power gain ---------- */
const pgTbl = tbl(['Power ratio P\u2082/P\u2081', 'Gain'], [0.001, 0.01, 0.1, 0.5, 1, 2, 4, 10, 100, 1000, 1e6].map((r) => [F(r, 6), db(DBR(r).gainDb) + ' dB']));
const pgRev = tbl(['Gain', 'Power ratio'], [-30, -20, -10, -6, -3, 0, 3, 6, 10, 20, 30, 40, 60].map((g) => [(g > 0 ? '+' : '') + g + ' dB', F(DBG(g).powerRatio, 6)]));
const stage = CH({ unit: 'dBm', value: '0', stages: '+20, -3, -1.5, +12' });
const pg = {
  dir: 'power-gain-db', name: 'Power Gain in dB Calculator',
  title: 'Power Gain in dB Calculator | dB from Input and Output Power',
  desc: 'Find power gain in decibels from input and output power, from a power ratio, or turn a gain in dB back into a ratio. Shows the working and a second check.',
  h1: 'Power Gain in dB Calculator', lede: 'Enter the input power and the output power to get the power gain in decibels, or enter a ratio, or a gain in dB to get the ratio. A positive result is gain and a negative result is loss. Each result shows its working and is checked a second way.',
  preset: { m: 'db', f: { kind: 'power', known: 'values', v1: '1', v2: '100', z1: '', z2: '', ratio: '100', db: '20' } },
  body: () => lm('engineering') + intro('power-gain-db', 'the decibels tab') + tool +
    '<section id="formula"><h2>The power gain formula</h2><p><b>Gain (dB) = 10 \u00d7 log\u2081\u2080(P\u2082 / P\u2081)</b>, where P\u2081 is the input power and P\u2082 the output power. The other way round, the power ratio is <b>10<sup>(gain / 10)</sup></b>. The factor is 10, not 20, because power is already a squared quantity. No impedance is needed, because both values are powers.</p><p>An amplifier that turns 1 W into 100 W has a gain of ' + db(DB('power', '1', '100').gainDb) + ' dB. An attenuator that turns 100 W into 25 W has a gain of ' + db(DB('power', '100', '25').gainDb) + ' dB, which is a loss of ' + db(-DB('power', '100', '25').gainDb) + ' dB.</p></section>' +
    '<section id="ratio"><h2>Power ratio to dB</h2>' + pgTbl + '<h3>dB to power ratio</h3>' + pgRev + '<p>Two numbers to remember: 3 dB is a power ratio of about 2, and 10 dB is exactly 10.</p></section>' +
    '<section id="cascade"><h2>Gains in series</h2><p>The power ratios of stages multiply, so their decibels add. Starting at 0 dBm and passing through +20 dB, \u22123 dB, \u22121.5 dB and +12 dB:</p>' + tbl(stage.tables[0].head, stage.tables[0].rows) + '<p>The total gain is ' + db(20 - 3 - 1.5 + 12) + ' dB. Each stage is assumed to be matched to the next.</p></section>' +
    faqs([['How do I calculate power gain in dB?', 'Divide the output power by the input power, take the base-10 logarithm and multiply by 10. A ratio of 100 gives 20 dB.'], ['What does a negative gain mean?', 'The output power is lower than the input power. A gain of \u22123 dB halves the power.'], ['Why is the factor 10 for power?', 'The decibel is defined as ten times the logarithm of a power ratio. The factor 20 appears for voltage and current, because they are squared to give power.'], ['Is 3 dB double the power?', 'Very nearly. +3 dB is a power ratio of ' + F(DBG(3).powerRatio, 5) + ', and \u22123 dB is ' + F(DBG(-3).powerRatio, 5) + '.'], ['Can I use this for voltage?', 'Use the Voltage Gain page, which asks for the impedance condition. Power gain needs no impedance.']]) + relatedOf('power-gain-db')
};

/* ---------- voltage gain ---------- */
const vgTbl = tbl(['Voltage ratio V\u2082/V\u2081', 'Gain (equal impedances)'], [0.001, 0.01, 0.1, 0.5, 0.7071, 1, 2, 10, 100, 1000].map((r) => [F(r, 6), db(run({ mode: 'db', kind: 'voltage', known: 'ratio', ratio: String(r) }).gainDb) + ' dB']));
const vEq = DB('voltage', '1', '10'), vUn = DB('voltage', '1', '10', ['50', '75']);
const opAmp = (g) => run({ mode: 'db', kind: 'voltage', known: 'ratio', ratio: String(g) }).gainDb;
const vg = {
  dir: 'voltage-gain-db', name: 'Voltage Gain in dB Calculator',
  title: 'Voltage Gain in dB Calculator | 20 log Rule and Impedance',
  desc: 'Find voltage gain in decibels from input and output voltage or from a ratio, and turn dB back into a voltage ratio. States when the 20 log rule holds.',
  h1: 'Voltage Gain in dB Calculator', lede: 'Enter the input and output voltage to get the voltage gain in decibels, or enter a ratio, or a gain in dB. The calculator uses 20 \u00d7 log\u2081\u2080 when the impedances are equal and works from power when you enter two different impedances. Each result shows its working and is checked a second way.',
  preset: { m: 'db', f: { kind: 'voltage', known: 'values', v1: '1', v2: '10', z1: '', z2: '', ratio: '10', db: '20' } },
  body: () => lm('engineering') + intro('voltage-gain-db', 'the decibels tab') + tool +
    '<section id="formula"><h2>The voltage gain formula</h2><p><b>Gain (dB) = 20 \u00d7 log\u2081\u2080(V\u2082 / V\u2081)</b>, and the other way round the voltage ratio is <b>10<sup>(gain / 20)</sup></b>. The factor is 20 because power is proportional to V\u00b2 at a fixed impedance, and log(x\u00b2) = 2 log(x).</p><p>A voltage that rises from 1 V to 10 V is ' + db(vEq.gainDb) + ' dB. A voltage that halves is ' + db(DB('voltage', '2', '1').gainDb) + ' dB.</p></section>' +
    '<section id="table"><h2>Voltage ratio to dB</h2>' + vgTbl + '<p>A voltage ratio of 0.7071 (1/\u221a2) is \u22123 dB, the half-power point of a filter.</p></section>' +
    '<section id="impedance"><h2>When the impedances differ</h2><p>The 20 \u00d7 log\u2081\u2080 rule is a statement about power, and it holds only when the input and load impedances are equal. With a 50 \u03a9 source and a 75 \u03a9 load, the same 1 V to 10 V step is ' + db(vUn.gainDb) + ' dB in power terms, against ' + db(vEq.gainDb) + ' dB at equal impedances. Many data sheets quote voltage gain as 20 \u00d7 log\u2081\u2080(V\u2082/V\u2081) regardless of the impedance; that is a voltage ratio in dB, not a power gain. Enter both impedances in the calculator to see the power-based figure.</p></section>' +
    '<section id="opamp"><h2>Op-amp and amplifier gain</h2><p>A non-inverting op-amp stage has a gain of 1 + R<sub>f</sub>/R<sub>in</sub>. A gain of 11 is ' + db(opAmp(11)) + ' dB, a gain of 101 is ' + db(opAmp(101)) + ' dB, and a unity-gain buffer is ' + db(opAmp(1)) + ' dB. For an inverting stage, use the size of the gain and note the sign separately, as a decibel needs a positive ratio.</p></section>' +
    faqs([['How do I calculate voltage gain in dB?', 'Divide the output voltage by the input voltage, take the base-10 logarithm and multiply by 20. A ratio of 10 gives 20 dB.'], ['Why is the factor 20 for voltage?', 'Power varies as the square of voltage at a fixed impedance, so 10 \u00d7 log\u2081\u2080 of the power ratio becomes 20 \u00d7 log\u2081\u2080 of the voltage ratio.'], ['Is 6 dB double the voltage?', 'Very nearly. +6 dB is a voltage ratio of ' + F(run({ mode: 'db', kind: 'voltage', known: 'db', db: '6' }).voltageRatio, 5) + '.'], ['Can I take the dB of a negative voltage?', 'No. A real logarithm needs a positive number. Use the size of the voltage and treat the sign (phase inversion) separately.'], ['What if the impedances differ?', 'Enter both impedances and the calculator works from power, which is the physically meaningful gain.']]) + relatedOf('voltage-gain-db')
};

/* ---------- attenuation ---------- */
const attTbl = tbl(['Loss', 'Power remaining', 'Voltage remaining (equal impedances)'], [0.5, 1, 3, 6, 10, 20, 30, 40, 60].map((l) => { const x = DBG(-l); return [l + ' dB', F(x.powerRatio * 100, 5) + ' %', F(x.voltageRatio * 100, 5) + ' %']; }));
const chain = CH({ unit: 'dBm', value: '10', stages: '-1.5, -0.5, -6, -0.5' });
const att = {
  dir: 'signal-attenuation-calculator', name: 'Signal Attenuation Calculator',
  title: 'Signal Attenuation Calculator | Loss in dB and Power Left',
  desc: 'Find signal attenuation in dB from input and output power, see the power and voltage left after a given loss, and follow a level through cables and attenuators.',
  h1: 'Signal Attenuation Calculator', lede: 'Attenuation is the loss of signal between two points, written in decibels. Enter the power going in and the power coming out to get the loss in dB, or enter a loss to see how much power and voltage remain. Each result shows its working and is checked a second way.',
  preset: { m: 'db', f: { kind: 'power', known: 'values', v1: '10', v2: '2.5', z1: '', z2: '', ratio: '0.25', db: '-6' } },
  body: () => lm('engineering') + intro('signal-attenuation-calculator', 'the decibels tab') + tool +
    '<section id="formula"><h2>The attenuation formula</h2><p><b>Attenuation (dB) = 10 \u00d7 log\u2081\u2080(P<sub>in</sub> / P<sub>out</sub>)</b>, which is the gain with its sign reversed. A loss of 6 dB leaves a quarter of the power. An attenuator that turns 10 W into 2.5 W has an attenuation of ' + db(-DB('power', '10', '2.5').gainDb) + ' dB. Using voltages with equal impedances, the loss is 20 \u00d7 log\u2081\u2080(V<sub>in</sub> / V<sub>out</sub>).</p></section>' +
    '<section id="table"><h2>How much signal is left</h2>' + attTbl + '<p>Losses in dB add, so a 3 dB cable followed by a 3 dB attenuator is 6 dB in total.</p></section>' +
    '<section id="chain"><h2>A level through cables and attenuators</h2><p>Starting at +10 dBm and passing through a cable, a connector, a 6 dB attenuator and a second connector:</p>' + tbl(chain.tables[0].head, chain.tables[0].rows) + '<p>The cable loss in dB is its loss per unit length multiplied by its length, taken from the cable data sheet at the frequency you use. Loss in a cable rises with frequency.</p></section>' +
    faqs([['How do I calculate attenuation in dB?', 'Divide the input power by the output power, take the base-10 logarithm and multiply by 10. A loss of 10 dB leaves one tenth of the power.'], ['What does 3 dB attenuation mean?', 'Half the power is lost. The voltage falls to 0.7071 of its value when the impedances are equal.'], ['Do attenuations add?', 'Yes. Losses in dB add along a chain, so the power ratios multiply.'], ['How much voltage is left after 6 dB?', 'About half, with equal impedances. The exact figure is ' + F(DBG(-6).voltageRatio, 5) + ' of the input.'], ['What is the difference between attenuation and insertion loss?', 'Attenuation is the loss along a path, such as a cable or an attenuator pad. Insertion loss is the loss caused by adding a part into a system. Both are given in dB.']]) + relatedOf('signal-attenuation-calculator')
};

[dbm, dbw, pg, vg, att].forEach((p) => {
  const q = Object.assign({}, p, { body: p.body() });
  const out = assemble(q, p.preset);
  const dir = path.join(root, 'calculators', p.dir); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'index.html'), out);
  console.log('wrote calculators/' + p.dir + '/index.html (' + out.length + ' bytes); title ' + p.title.length + ', description ' + p.desc.length + ' characters');
});
