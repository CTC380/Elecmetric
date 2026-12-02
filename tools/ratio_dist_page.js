/* Builds the Ratio Calculator, Mode 04 (Ratio Distribution), at calculators/ratio-distribution-calculator/. Run: node tools/ratio_dist_page.js
   Page shell from tools/ratio_shell.js (the built page calculators/bcd-converter/index.html). Every example value on the page is calculated by tools/ratio_dist_engine.js at build time. */
const fs = require('fs'), path = require('path');
const Dn = require('./ratio_dist_engine.js'), rm = require('./ratio_modes.js'), sh = require('./ratio_shell.js'), esc = sh.esc;
const tbl = (head, rows) => '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ' + head.join(', ') + '"><table><thead><tr>' + head.map((h) => '<th>' + esc(h) + '</th>').join('') + '</tr></thead><tbody>' + rows.map((r) => '<tr>' + r.map((c) => '<td>' + esc(c) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';
const faqs = (a) => '<section id="faq"><h2>Questions</h2>' + a.map((q) => '<h3>' + esc(q[0]) + '</h3><p>' + esc(q[1]) + '</p>').join('') + '</section>';
const D = (o) => { const r = Dn.distribute(o); if (!r.ok) throw new Error('example ' + JSON.stringify(o) + ': ' + r.error); return r; };

const EXAMPLES = [
  [{ ratio: '3:2:1', total: '90000', unit: '₹' }, '₹90,000 in 3:2:1'],
  [{ ratio: '3:2', total: '100', unit: '' }, '100 in 3:2'],
  [{ ratio: '2:3:4', total: '900', unit: '' }, '900 in 2:3:4'],
  [{ ratio: '1:1:1', total: '100', unit: '' }, '100 in 1:1:1 (rounding)'],
  [{ ratio: '1:2:4', total: '2.5', unit: 'm³', places: '3', labels: 'Cement, Sand, Aggregate' }, '2.5 m³ in 1:2:4'],
  [{ ratio: '5:3:2', total: '48', unit: '', places: '0', labels: 'Day, Evening, Night' }, '48 staff in 5:3:2'],
  [{ ratio: '1/2:1/3:1/6', total: '1000', unit: '₹', labels: 'Ravi, Sita, Amit' }, 'Fractions 1/2:1/3:1/6'],
  [{ mode: 'known', ratio: '3:2:1', known: '45000', which: '1', unit: '₹' }, 'Known share: A is ₹45,000']
];
const chips = EXAMPLES.map((e) => '<button type="button" class="chipb" data-ex="' + esc(JSON.stringify(Object.assign({ labels: '', unit: '', places: '2' }, e[0]))) + '">' + esc(e[1]) + '</button>').join('');
const opt = (list, sel) => list.map((o) => '<option value="' + o[0] + '"' + (o[0] === sel ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('');
const inp = (id, label, v, ph, wrap, hidden, mode) => '<div class="ns-f" id="' + wrap + '"' + (hidden ? ' hidden' : '') + '><label for="' + id + '" class="ns-l">' + label + '</label><input id="' + id + '" class="ns-in" type="text" inputmode="' + (mode || 'decimal') + '" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" aria-describedby="ns-err" value="' + esc(v) + '" placeholder="' + esc(ph) + '"></div>';

const tool = '<div id="ns">' + rm('distribution') + '<section class="card ns-card"><p class="pq" id="ns-q" aria-live="polite">Share ₹90,000 in the ratio 3 : 2 : 1</p>' +
  '<div class="rgrid">' + inp('ns-r', 'Ratio (terms separated by a colon)', '3:2:1', 'e.g. 3:2:1', 'ns-f-r', false, 'text') +
  '<div class="ns-f"><label for="ns-mode" class="ns-l">What do you know?</label><select id="ns-mode" class="ns-sel">' + opt([['total', 'The total to share out'], ['known', 'One share, find the total']], 'total') + '</select></div>' +
  inp('ns-total', 'Total amount', '90000', 'e.g. 90000', 'ns-f-total', false) + inp('ns-known', 'Known share amount', '45000', 'e.g. 45000', 'ns-f-known', true) +
  '<div class="ns-f" id="ns-f-which" hidden><label for="ns-which" class="ns-l">The known share is term</label><select id="ns-which" class="ns-sel">' + opt(Array.from({ length: 12 }, (_, i) => [String(i + 1), 'Term ' + (i + 1)]), '1') + '</select></div></div>' +
  '<div class="rgrid"><div class="ns-f"><label for="ns-pl" class="ns-l">Decimal places</label><select id="ns-pl" class="ns-sel">' + opt([0, 1, 2, 3, 4, 5, 6, 8].map((p) => [String(p), String(p)]), '2') + '</select></div>' +
  '<div class="ns-f"><label for="ns-pol" class="ns-l">Rounding</label><select id="ns-pol" class="ns-sel">' + opt([['largest', 'Shares add up to the total'], ['round', 'Round each share'], ['exact', 'Exact where possible']], 'largest') + '</select></div>' +
  inp('ns-unit', 'Unit or currency (optional)', '₹', '₹, $, kg, m³', 'ns-f-unit', false, 'text') + inp('ns-labels', 'Names (optional, separate with commas)', '', 'e.g. Ravi, Sita, Amit', 'ns-f-labels', false, 'text') + '</div>' +
  '<p class="note ns-msg" id="ns-err" role="status"></p><div class="ns-act"><button type="button" class="btn2" data-act="reset">Reset</button></div>' +
  '<div class="ns-try"><span class="ns-l">Try</span> ' + chips + '</div><div id="ns-out" aria-live="polite"></div><p class="sr-only" id="ns-note" role="status" aria-live="polite"></p><noscript><p class="note">This tool needs JavaScript. This tool does not submit calculator inputs to Elecmetric.</p></noscript></section>' +
  '<section class="card"><h2>Working</h2><div id="ns-steps"></div></section><section class="card"><h2>Checks</h2><div id="ns-verify"></div></section><section class="card"><h2>History</h2><div id="ns-hist"></div></section></div>';

/* page content: every number comes from the engine */
const w = D({ ratio: '3:2:1', total: '90000', unit: '₹' });
const worked = '<ol class="steps">' + w.steps.map((s) => '<li>' + esc(s) + '</li>').join('') + '</ol>';
const shareTbl = tbl(['Share', 'Calculation', 'Result'], w.shares.map((s, i) => [s.label, '90,000 × ' + s.part + '/' + w.partsTotal, s.final]).concat([['Total', '', w.shares.length ? D({ ratio: '3:2:1', total: '90000', unit: '₹' }).totalText : '']]));
const round = [['largest', 'Largest remainder (default)'], ['round', 'Round each share'], ['exact', 'Exact where possible']].map((p) => { const r = D({ ratio: '1:1:1', total: '100', policy: p[0] }); return [p[1], r.shares.map((s) => s.final).join(' : '), p[0] === 'exact' ? 'exactly 100 (shares not rounded)' : r.finalSumText]; });
const rounding = tbl(['Rounding choice', 'Shares of 100 in 1:1:1', 'They add up to'], round);
const exs = tbl(['Total', 'Ratio', 'Shares'], [['100', '3:2', D({ ratio: '3:2', total: '100' }).shares.map((s) => s.final).join(' and ')], ['900', '2:3:4', D({ ratio: '2:3:4', total: '900' }).shares.map((s) => s.final).join(', ')],
  ['₹1,20,000', '5:3:2', D({ ratio: '5:3:2', total: '120000', unit: '₹' }).shares.map((s) => s.final).join(', ')], ['1,000', '1/2:1/3:1/6', D({ ratio: '1/2:1/3:1/6', total: '1000' }).shares.map((s) => s.final).join(', ')],
  ['48 (whole people)', '5:3:2', D({ ratio: '5:3:2', total: '48', places: '0' }).shares.map((s) => s.final).join(', ')], ['10 (whole people)', '1:1:1', D({ ratio: '1:1:1', total: '10', places: '0' }).shares.map((s) => s.final).join(', ')]]);
const mix = D({ ratio: '1:2:4', total: '2.5', unit: 'm³', places: '3', labels: 'Cement, Sand, Aggregate' }), bk = D({ mode: 'known', ratio: '3:2:1', known: '45000', which: '1', unit: '₹' });
const uses = tbl(['Use', 'Entered', 'Result'], [['Dividing money between partners', '₹90,000 in 3:2:1', w.shares.map((s) => s.final).join(', ')], ['Mixing materials by volume', '2.5 m³ in 1:2:4 (cement : sand : aggregate)', mix.shares.map((s) => s.label + ' ' + s.final).join(', ')],
  ['Allocating staff to shifts', '48 people in 5:3:2', D({ ratio: '5:3:2', total: '48', places: '0' }).shares.map((s) => s.final).join(', ')], ['Working back from one share', 'A = ₹45,000 in 3:2:1', 'total ' + bk.totalText + '; B ' + bk.shares[1].final + ', C ' + bk.shares[2].final]]);
const rel = [['ratio-calculator', 'Ratio Calculator, Mode 01 (Ratio Simplifier)'], ['proportion-calculator', 'Proportion Calculator, Mode 02'], ['equivalent-ratio-calculator', 'Equivalent Ratio Generator, Mode 03'], ['engineering-ratio-analysis', 'Engineering Ratio Analysis, Mode 05'], ['basic-percentage-calculator', 'Basic Percentage Calculator'], ['fraction-ratio-tools', 'Advanced Fraction and Ratio Tools'], ['gcf-calculator', 'GCF Calculator']];
const page = {
  dir: 'ratio-distribution-calculator', name: 'Ratio Distribution Calculator',
  title: 'Ratio Distribution Calculator | Divide a Total in a Ratio', desc: 'Divide any amount in a ratio of two or more parts, such as ₹90,000 in 3:2:1, with exact shares, rounding that adds back to the total, and a reverse mode from one known share.',
  h1: 'Ratio Distribution Calculator', lede: 'Enter a total and a ratio such as 3:2:1 and get each share, exactly, with the fraction and percentage of the total and a check that the shares add back to the total. It also works backwards: give one known share and it finds the total and the other shares. Money, materials, staff and any other quantity.',
  body: tool +
    '<section id="how"><h2>How to divide a total in a ratio</h2><p>Add the terms of the ratio to get the total number of parts, divide the total by that number to find the value of one part, and multiply by each term. For ₹90,000 in the ratio 3:2:1 there are 3 + 2 + 1 = 6 parts, so each share is the total multiplied by its term over 6.</p>' + shareTbl + '<p>The working for the same example:</p>' + worked + '</section>' +
    '<section id="part-whole"><h2>The share of a total is not a comparison of one term with another</h2><p>In a ratio of 3:2:1 the first share is 3 of 6 parts, so it is 1/2 or 50% of the total. It is not 3/2 of anything. This page always works part to whole: each term is divided by the sum of all the terms. To compare one term with another, use the <a href="../ratio-calculator/">Ratio Simplifier</a>.</p></section>' +
    '<section id="rounding"><h2>Rounding: making the shares add back to the total</h2><p>Many totals do not divide evenly. Rounding every share on its own can leave the rounded shares a cent short or over. The default method, largest remainder, rounds every share down to the decimal places you choose and then gives each leftover unit to the share whose rounded-off part was largest, so the rounded shares add up to the total exactly.</p>' + rounding + '<p class="note">Whole people, items and similar counts are shared with 0 decimal places. The same method decides who gets the extra person.</p></section>' +
    '<section id="examples"><h2>Worked examples</h2>' + exs + '</section>' +
    '<section id="uses"><h2>Where it is used</h2>' + uses + '<p>The calculator only divides a quantity in proportion. A real mix design, partnership agreement or staffing plan has other rules, such as water content, bulking, legal minimums and shift patterns, that the ratio does not know about. Treat the result as arithmetic and check it against the actual specification.</p></section>' +
    '<section id="rules"><h2>Rules this calculator follows</h2><ul><li><b>Exact arithmetic.</b> Terms and totals are read as exact fractions, so decimals such as 1.5 and fractions such as 1/3 are not rounded before the shares are worked out.</li><li><b>Order is kept.</b> The first name gets the first term.</li><li><b>Zero terms are allowed.</b> A term of 0 gets a share of 0, as long as at least one term is above 0.</li><li><b>No negative values.</b> The total and the terms must be zero or positive.</li><li><b>Names are optional.</b> Without names the shares are called A, B, C and so on.</li><li><b>Up to twelve terms</b> and up to eight decimal places.</li></ul></section>' +
    faqs([['How do I divide a number in a ratio?', 'Add the ratio terms to get the number of parts, divide the total by that number to get the value of one part, then multiply by each term. To divide 100 in the ratio 3:2, there are 5 parts, one part is 20, and the shares are 60 and 40.'],
      ['How do I divide an amount in a ratio of three or more parts?', 'The method is the same. For 900 in the ratio 2:3:4 there are 9 parts of 100 each, so the shares are 200, 300 and 400. Type the ratio with colons between all the terms, up to twelve of them.'],
      ['How do I find the total when I know one share?', 'Choose One share, find the total, enter the known amount and say which term it belongs to. If A = ₹45,000 in the ratio 3:2:1, one part is ₹15,000, the total is ₹90,000, and B and C are ₹30,000 and ₹15,000.'],
      ['Why do my rounded shares not add up to the total?', 'Rounding each share separately can add or lose a unit. Choose Shares add up to the total, the default, and the leftover units are handed to the shares with the largest rounded-off parts so the sum is exact.'],
      ['Can I use decimals or fractions in the ratio?', 'Yes. 1.5:2.5 and 1/2:1/3:1/6 are read exactly. The shares are worked out from the exact values, so there is no rounding until the final display.'],
      ['Can a share be zero?', 'Yes. A term of 0 gets a share of 0, for example 0:5 shares everything to the second term. At least one term must be above 0.'],
      ['What is the difference between a share and a percentage?', 'A share is an amount of the total. The percentage is that amount as a part of the whole: 45,000 of 90,000 is 50%. The table shows both.'],
      ['Is anything sent to a server?', 'No. The calculation runs in your browser. The history list is stored only in this browser and you can clear it.']]) +
    '<section id="related"><h2>Related</h2><p>' + rel.map((x) => '<a class="chip" href="../' + x[0] + '/">' + esc(x[1]) + '</a>').join('') + '</p></section>'
};
const scripts = ['quad_engine.js', 'ratio_engine.js', 'ratio_dist_engine.js', 'ratio_dist_client.js'].map((f) => fs.readFileSync(path.join(__dirname, f), 'utf8')).join('\n');
sh.build(Object.assign(page, { scripts }));
