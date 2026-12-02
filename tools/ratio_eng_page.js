/* Builds the Ratio Calculator, Mode 05 (Engineering Ratio Analysis), at calculators/engineering-ratio-analysis/. Run: node tools/ratio_eng_page.js
   Page shell from tools/ratio_shell.js. Every example value on the page is calculated by tools/ratio_eng_engine.js and tools/ratio_engine.js at build time. */
const fs = require('fs'), path = require('path');
const En = require('./ratio_eng_engine.js'), Rt = require('./ratio_engine.js'), rm = require('./ratio_modes.js'), sh = require('./ratio_shell.js'), esc = sh.esc;
const tbl = (head, rows) => '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ' + head.join(', ') + '"><table><thead><tr>' + head.map((h) => '<th>' + esc(h) + '</th>').join('') + '</tr></thead><tbody>' + rows.map((r) => '<tr>' + r.map((c) => '<td>' + esc(c) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';
const faqs = (a) => '<section id="faq"><h2>Questions</h2>' + a.map((q) => '<h3>' + esc(q[0]) + '</h3><p>' + esc(q[1]) + '</p>').join('') + '</section>';
const A = (o) => { const r = En.analyse(o); if (!r.ok) throw new Error('example ' + JSON.stringify(o) + ': ' + r.error); if (!r.verifyOk) throw new Error('example fails its own check: ' + JSON.stringify(o)); return r; };
const row = (r, label) => { const x = r.rows.find((y) => y[0].indexOf(label) === 0); if (!x) throw new Error('row not found: ' + label); return x[1]; };

const opt = (list, sel) => list.map((o) => '<option value="' + o[0] + '"' + (o[0] === sel ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('');
const tool = '<div id="ns">' + rm('engineering') + '<section class="card ns-card"><p class="pq" id="ns-q" aria-live="polite">CT ratio</p>' +
  '<div class="rgrid"><div class="ns-f"><label for="ns-tool" class="ns-l">Calculation</label><select id="ns-tool" class="ns-sel">' + opt(En.ORDER.map((k) => [k, En.TOOLS[k].name]), 'ct') + '</select></div></div>' +
  '<div class="rgrid" id="ns-fields"></div><p class="note ns-msg" id="ns-err" role="status"></p><div class="ns-act"><button type="button" class="btn2" data-act="reset">Reset</button></div>' +
  '<div class="ns-try"><span class="ns-l">Try</span> <span id="ns-ex"></span></div><div id="ns-out" aria-live="polite"></div><p class="sr-only" id="ns-note" role="status" aria-live="polite"></p><noscript><p class="note">This tool needs JavaScript. This tool does not submit calculator inputs to Elecmetric.</p></noscript></section>' +
  '<section class="card"><h2>Working</h2><div id="ns-steps"></div></section><section class="card"><h2>Checks</h2><div id="ns-verify"></div></section><section class="card"><h2>History</h2><div id="ns-hist"></div></section></div>';

/* page content: every number comes from the engines */
const ct = A({ tool: 'ct', ip: '400', is: '5', side: 'primary', meas: '240' });
const ctTbl = tbl(['Parameter', 'Result'], [['Primary current', row(ct, 'Rated primary')], ['Secondary current', row(ct, 'Rated secondary')], ['CT ratio', row(ct, 'CT ratio')], ['Ratio factor', row(ct, 'Ratio factor')], ['Secondary current at 240 A primary', row(ct, 'Expected secondary')]]);
const ctSteps = '<ol class="steps">' + ct.steps.map((s) => '<li>' + esc(s) + '</li>').join('') + '</ol>';
const two = Rt.simplify({ ratio: '2:3' });
const reprTbl = tbl(['Representation of 2 : 3', 'Result'], [['Ratio', two.ratioText], ['Fraction A/B', two.rows.find((x) => x[0] === 'Fraction A/B')[1]], ['Decimal A/B', two.rows.find((x) => x[0] === 'Decimal A/B')[1]], ['A as a percentage of B', two.rows.find((x) => x[0] === 'A as a percentage of B')[1]], ['A as a share of the total', two.shareRows[0].percent.replace('≈ ', '')], ['B as a share of the total', two.shareRows[1].percent.replace('≈ ', '')]]);
const pt = A({ tool: 'pt', vp: '11000', vs: '110', side: 'primary', meas: '10500' }), tr = A({ tool: 'turns', basis: 'turns', p: '2000', s: '100', vin: '11000', iin: '5' });
const vd = A({ tool: 'vdiv', vin: '12', r1: '10000', r2: '5000', rl: '' }), vdl = A({ tool: 'vdiv', vin: '12', r1: '10000', r2: '5000', rl: '10000' }), id = A({ tool: 'idiv', it: '10', r: '10, 20, 40' });
const pw = A({ tool: 'power', pin: '1000', pout: '930' }), im = A({ tool: 'impedance', z1: '50', z2: '75', a: '' }), gr = A({ tool: 'gear', t1: '20', t2: '60', t3: '', t4: '', rpm: '1500', tq: '10', eff: '98' }), sc = A({ tool: 'scale', scale: '1:50', dir: 'real', len: '25' });
const workflows = tbl(['Calculation', 'Enter', 'You get', 'Example'], [
  ['CT ratio', 'Rated primary and secondary current', 'Ratio, ratio factor, expected secondary or primary current', '400/5 A → ' + row(ct, 'CT ratio') + ', 240 A → ' + row(ct, 'Expected secondary')],
  ['PT / VT ratio', 'Rated primary and secondary voltage', 'Ratio, ratio factor, expected secondary or primary voltage', '11000/110 V → ' + row(pt, 'PT/VT ratio') + ', 10500 V → ' + row(pt, 'Expected secondary')],
  ['Transformer ratio', 'Turns or rated voltages, optional voltage and current', 'Turns ratio, step-up or step-down, secondary voltage and current', '2000 : 100 turns → ' + row(tr, 'Turns ratio') + ', 11 kV → ' + row(tr, 'Secondary voltage')],
  ['Voltage divider', 'Vin, R1, R2, optional load', 'Vout, division ratio, divider current, loading error', '12 V, 10 kΩ and 5 kΩ → ' + row(vd, 'Output voltage')],
  ['Current division', 'Total current and two to eight resistances', 'Each branch current and their ratio', '10 A into 10, 20, 40 Ω → ratio ' + row(id, 'Branch current ratio')],
  ['Power ratio', 'Input and output power', 'Ratio, efficiency or gain, losses, decibels', '1000 W → 930 W: ' + row(pw, 'Power ratio') + ' (' + row(pw, 'Efficiency') + ')'],
  ['Impedance ratio', 'Two impedances, optional turns ratio', 'Ratio, matching turns ratio, reflection coefficient, VSWR', '50 Ω and 75 Ω → ' + row(im, 'Z1 : Z2') + ', VSWR ' + row(im, 'VSWR')],
  ['Gear ratio', 'Tooth counts, optional second stage, speed, torque', 'Gear ratio, output speed and torque', '20 and 60 teeth → ' + row(gr, 'Gear ratio') + ', ' + row(gr, 'Output speed')],
  ['Drawing scale', 'Scale such as 1:50 and a length', 'Real or drawing length, area and volume scale', '1:50, 25 mm → ' + row(sc, 'Real length')]]);
const formulas = tbl(['Quantity', 'Formula', 'Notes'], [
  ['CT or PT ratio', 'ratio = primary ÷ secondary', 'Written primary : secondary and simplified, for example 400 : 5 = 80 : 1'],
  ['Secondary from primary', 'Is = Ip ÷ ratio factor', 'Ideal value. Burden and accuracy class are separate checks'],
  ['Transformer', 'Vp ÷ Vs = Np ÷ Ns = Is ÷ Ip', 'Ideal transformer, no losses'],
  ['Reflected impedance', 'Z′ = a² × Z', 'a = primary ÷ secondary turns'],
  ['Voltage divider', 'Vout = Vin × R2 ÷ (R1 + R2)', 'Unloaded. A load puts RL in parallel with R2'],
  ['Current divider', 'Ik = It × (1/Rk) ÷ Σ(1/R)', 'Branch currents are in the ratio of the conductances'],
  ['Efficiency', 'η = Pout ÷ Pin × 100', 'Above 100 % means gain, not efficiency'],
  ['Gear ratio', 'driven teeth ÷ driver teeth', 'Output speed = input speed ÷ ratio; torque × ratio × efficiency'],
  ['Scale', 'real = drawing × (real side ÷ drawing side)', 'Area scales with the square, volume with the cube']]);
const rel = [['ratio-calculator', 'Ratio Calculator, Mode 01 (Ratio Simplifier)'], ['proportion-calculator', 'Proportion Calculator, Mode 02'], ['equivalent-ratio-calculator', 'Equivalent Ratio Generator, Mode 03'], ['ratio-distribution-calculator', 'Ratio Distribution Calculator, Mode 04'], ['transformer-turns-ratio', 'Transformer Turns Ratio Calculator'], ['pt-ratio', 'PT Ratio Calculator'], ['ct-burden', 'CT Burden Calculator'], ['transformer-efficiency', 'Transformer Efficiency Calculator'], ['ohms-law', 'Ohm’s Law Calculator']];
const page = {
  dir: 'engineering-ratio-analysis', name: 'Engineering Ratio Analysis Calculator',
  title: 'Engineering Ratio Calculator | CT, PT, Turns, Divider, Gear', desc: 'Engineering ratio calculator: CT and PT ratio, turns ratio, voltage and current divider, power ratio, impedance ratio, gear ratio and drawing scale, with working.',
  h1: 'Engineering Ratio Analysis Calculator', lede: 'Nine ratio workflows for electrical and mechanical work on one exact ratio engine: CT and PT ratio, transformer turns and voltage ratio, voltage and current dividers, power ratio and efficiency, impedance ratio, gear ratio and drawing scale. Each gives the simplest-form ratio, the working and a set of checks.',
  body: tool +
    '<section id="ct"><h2>Worked example: a current transformer</h2><p>A CT is rated 400 A primary and 5 A secondary. Its ratio is written 400 : 5 and simplified.</p>' + ctTbl + '<p>The working for the same example:</p>' + ctSteps + '<p class="note">The ratio gives the ideal secondary current only. Polarity, burden, accuracy class and saturation are separate checks, and the secondary of an energised CT must never be left open.</p></section>' +
    '<section id="workflows"><h2>The nine calculations</h2>' + workflows + '</section>' +
    '<section id="formulas"><h2>Formulas used</h2>' + formulas + '</section>' +
    '<section id="loading"><h2>Loading a divider</h2><p>A voltage divider of 12 V across 10 kΩ and 5 kΩ gives ' + row(vd, 'Output voltage') + '. Connect a 10 kΩ load across the lower resistor and the output falls to ' + row(vdl, 'Output voltage with the load') + ', a change of ' + row(vdl, 'Loading error') + ', because the lower leg is now ' + row(vdl, 'R2 in parallel with the load') + '.</p></section>' +
    '<section id="ratio-fraction-percent"><h2>Ratio, fraction and percentage</h2><p>These are often confused. A ratio of 2 : 3 compares two parts with three parts. It does not mean the first part is 66.67 % of the combined total.</p>' + reprTbl + '<p>Every result on this page shows the same comparison for its ratio, so the part-to-part ratio and the part-to-whole share are never mixed up.</p></section>' +
    faqs([
      ['How is a CT ratio written?', 'As primary : secondary, for example 400 : 5, and usually simplified to 80 : 1. The ratio factor is the primary divided by the secondary, here 80.'],
      ['Does this calculator check CT accuracy or burden?', 'No. It works out the ideal ratio. Burden, accuracy class, accuracy limit factor, polarity and saturation depend on the actual instrument and need separate checks.'],
      ['Why does a load change the output of a voltage divider?', 'A load in parallel with the lower resistor lowers the lower leg, which lowers the output. The loading error is shown when you enter a load resistance.'],
      ['Which way round is a gear ratio?', 'Driven teeth divided by driver teeth. A ratio above 1 reduces speed and raises torque; below 1 it raises speed.'],
      ['Is anything sent to a server?', 'No. The calculation runs in your browser. The history list is stored only in this browser and you can clear it.']]) +
    '<section id="related"><h2>Related</h2><p>' + rel.map((x) => '<a class="chip" href="../' + x[0] + '/">' + esc(x[1]) + '</a>').join('') + '</p></section>'
};
const scripts = ['quad_engine.js', 'ratio_engine.js', 'ratio_eng_engine.js', 'ratio_eng_client.js'].map((f) => fs.readFileSync(path.join(__dirname, f), 'utf8')).join('\n');
sh.build(Object.assign(page, { scripts }));
