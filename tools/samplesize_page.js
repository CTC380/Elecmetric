/* Sample Size Calculator page generator (Mode 01: Sample Size for Proportions).
   Writes calculators/sample-size-calculator/index.html (and tools/standalone/sample-size-calculator.html).
   Reuses the site shell (styles, header, feedback box, footer) from calculators/date-calculator/index.html, like the other standalone tools.
   The worked-example table is produced by the same engine as the calculator (tools/samplesize_engine.js); engine and client are inlined.
   Run: node tools/samplesize_page.js */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), E = require('./samplesize_engine.js');
const shell = fs.readFileSync(path.join(ROOT, 'calculators', 'date-calculator', 'index.html'), 'utf8').split('\n');
const mainAt = shell.findIndex((l) => l.indexOf('<main id="main" class="w">') >= 0), tailAt = shell.findIndex((l) => l.indexOf('</main><section class="w fb"') === 0);
if (mainAt < 0 || tailAt < 0) throw new Error('site shell not found in the date calculator page');
let head = shell.slice(0, mainAt).join('\n'); const mainTag = shell[mainAt].slice(0, shell[mainAt].indexOf('<main id="main" class="w">') + '<main id="main" class="w">'.length);
const tail = shell[tailAt], swLine = shell.find((l) => l.indexOf('serviceWorker') >= 0 && l.indexOf('<script>try') === 0);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const TITLE = 'Sample Size Calculator | Statistical Power, Confidence & Margin of Error';
const DESC = 'Free sample size calculator for proportions: confidence level, margin of error, expected proportion and finite population correction, with step-by-step working.';
head = head.replace(/<title>[\s\S]*?<\/title>/, '<title>' + esc(TITLE) + '</title>')
  .replace(/<meta name="description" content="[^"]*">/, '<meta name="description" content="' + esc(DESC) + '">')
  .replace(/<meta property="og:title" content="[^"]*">/, '<meta property="og:title" content="' + esc(TITLE) + '">')
  .replace(/<meta property="og:description" content="[^"]*">/, '<meta property="og:description" content="' + esc(DESC) + '">')
  .replace(/<meta name="twitter:title" content="[^"]*">/, '<meta name="twitter:title" content="' + esc(TITLE) + '">');
const EXTRA_CSS = '<style>.ssl{fill:none;stroke:var(--navy-2);stroke-width:2.4;stroke-linejoin:round}.ssd{stroke:var(--gold);stroke-width:1.4;stroke-dasharray:5 4}.ssp{fill:var(--gold);stroke:var(--surface);stroke-width:2}.ssg{stroke:var(--line);stroke-width:1}.sst{font:11px var(--mono);fill:var(--muted)}.sst2{font:600 12px var(--mono);fill:var(--ink);paint-order:stroke;stroke:var(--surface);stroke-width:4px;stroke-linejoin:round}#ss-svg{display:block;width:100%;height:auto;max-width:640px;margin:0 auto}.chipb{display:inline-block;margin:3px 6px 3px 0;padding:5px 12px;border:1px solid var(--line);border-radius:999px;background:var(--surface);color:var(--ink);font:inherit;font-size:13px;cursor:pointer}.chipb:hover{border-color:var(--gold)}.fgrid{display:grid;gap:14px;grid-template-columns:1fr 1fr;align-items:start}@media(max-width:760px){.fgrid{grid-template-columns:1fr}}#ss-hist{list-style:none;margin:0;padding:0}#ss-hist li{margin:2px 0}.pair{display:grid;gap:10px;grid-template-columns:repeat(4,1fr);margin:12px 0}@media(max-width:760px){.pair{grid-template-columns:1fr 1fr}}.pair .box{border:1px solid var(--line);border-radius:8px;background:var(--field);padding:8px 10px}.msg{min-height:1.4em;color:var(--err);margin:10px 0 0}.msg.hint{color:var(--muted)}.act{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:10px}.btn2{font:600 14px var(--body);padding:8px 14px;border-radius:8px;border:1px solid var(--line);background:var(--surface);color:var(--ink);cursor:pointer}.btn2:hover:not(:disabled){border-color:var(--gold)}.btn2:disabled{opacity:.5;cursor:not-allowed}td.r{text-align:right;font-family:var(--mono)}th.r{text-align:right}tr.hi td{background:var(--gold-fill);font-weight:600}.sub{color:var(--muted);font-size:14px}.zc{font:600 13px var(--mono);color:var(--num)}@media print{.act,.jump,.fmodes,#ss-hist-card,.fb{display:none}}</style>';
head = head.replace('</head>', EXTRA_CSS + '</head>');

const modes = ['Sample Size for Proportions', 'Sample Size for Means', 'Margin of Error & Confidence Interval', 'Statistical Power & Hypothesis Testing', 'Sample Size Adjustment', 'Comparison & Research Planner'];
const HREFS = ['../sample-size-calculator/', '../sample-size-for-means-calculator/', '../sample-margin-of-error-calculator/'];
const strip = '<nav class="fmodes" aria-label="Sample Size platform modes"><span class="ns-l">Sample Size &amp; Statistical Power Calculator</span>' + modes.map((m, i) => i === 0
  ? '<a class="chip on" href="' + HREFS[0] + '" aria-current="page">Mode 01 · ' + esc(m) + '</a>'
  : i === 1 || i === 2 ? '<a class="chip" href="' + HREFS[i] + '">Mode 0' + (i + 1) + ' · ' + esc(m) + '</a>'
  : (i === 3 ? '<a class="chip" href="../statistical-power-calculator/">Mode 04 · ' + esc(m) + '</a>' : (i === 4 ? '<a class="chip" href="../sample-size-adjustment-calculator/">Mode 05 · ' + esc(m) + '</a>' : (i === 5 ? '<a class="chip" href="../sample-size-comparison-calculator/">Mode 06 · ' + esc(m) + '</a>' : '<span class="chip soon" aria-disabled="true">Mode 0' + (i + 1) + ' · ' + esc(m) + ' (coming)</span>')))).join('') + '</nav>';

/* worked examples, from the engine */
const EX = [[95, 5, 50, '', 'Survey, 95% confidence, ±5%, p = 50%, large population'], [95, 3, 50, '', 'Tighter survey, ±3%'], [90, 5, 50, '', '90% confidence, ±5%'], [99, 5, 50, '', '99% confidence, ±5%'],
  [95, 5, 50, 10000, 'Population of 10,000'], [95, 5, 50, 1000, 'Population of 1,000'], [95, 5, 50, 200, 'Population of 200'], [95, 5, 10, '', 'Expected proportion 10% (for example a defect rate)']];
let exRows = '';
EX.forEach(([cl, moe, p, N, label]) => {
  const r = E.solveProportion({ cl, moe, p, N, moeType: 'abs', zMode: 'exact' }); if (!r.ok) throw new Error(label + ': ' + r.error);
  exRows += '<tr><td>' + esc(label) + '</td><td class="r">' + E.fmt(r.z, 4) + '</td><td class="r">' + E.fmt(r.n0, 2) + '</td><td class="r">' + (r.fpcApplied ? E.fmt(r.nAdj, 2) : '–') + '</td><td class="r"><b>' + E.fmtInt(r.n) + '</b></td></tr>';
});
let tblRows = '';
[90, 95, 99].forEach((cl) => { tblRows += '<tr><td>' + cl + '%</td>' + [3, 5, 10].map((e) => '<td class="r">' + E.fmtInt(E.solveProportion({ cl, moe: e, p: 50, N: '', moeType: 'abs', zMode: 'exact' }).n) + '</td>').join('') + '</tr>'; });

const TRY = [['survey', 'Survey 95%, ±5%'], ['tight', '95%, ±3%'], ['finite', 'Population 1,000'], ['city', 'Population 10,000'], ['rare', 'Proportion 10%'], ['high', '99%, ±3%'], ['defect', 'Relative margin, 5% defect rate']];
const tryHtml = TRY.map(([id, l]) => '<button type="button" class="chipb" data-try="' + id + '">' + esc(l) + '</button>').join('');

const FAQ = [
  ['What does the sample size calculator work out?', 'It finds how many completed observations you need so that a sample proportion falls within your chosen margin of error of the true population proportion, at your chosen confidence level. It uses the normal-approximation formula n₀ = z² p (1 − p) / E² and, if you give a population size, the finite population correction.'],
  ['What confidence level and margin of error should I use?', 'Surveys usually use 95% confidence and a margin of ±3% to ±5%. A higher confidence level or a smaller margin needs a larger sample. Halving the margin of error roughly quadruples the sample, so the table of trade-offs on this page is worth a look before you commit to a target.'],
  ['Why is 50% the default expected proportion?', 'The product p(1 − p) is largest at p = 0.5, so 50% gives the biggest sample for a given margin and confidence. It is the safe choice when you have no reliable estimate. A smaller sample is enough if you really know the proportion is far from 50%, but if your estimate is wrong the achieved margin will be wider than planned.'],
  ['What is the difference between percentage points and a relative margin?', 'A margin of ±5 percentage points on a 50% result means 45% to 55%. A relative margin of 10% on a 20% proportion means ±2 percentage points. The calculator lets you choose either and always shows the margin in percentage points so the two cannot be confused.'],
  ['When should I enter a population size?', 'Enter it when the population is finite and you sample without replacement, for example 800 employees or 1,000 installed units. The correction n = n₀ / (1 + (n₀ − 1) / N) reduces the sample. Leave the field blank when the population is very large or unknown, because the correction then changes almost nothing.'],
  ['Why does the result always round up?', 'A sample of 384.15 would give a margin slightly wider than your target, so the next whole observation is required. The calculator rounds up and then shows the margin you actually achieve with the rounded size.'],
  ['Why does my result differ by one from another calculator?', 'Some calculators use a rounded critical value such as 1.96, others use the exact 1.959964. Near a whole number this can change the result by one. Choose "Rounded to 3 decimals" under critical value to reproduce a textbook table, or keep the exact value.'],
  ['Does the sample size include people who do not respond?', 'No. It is the number of completed, usable observations. If you expect non-response or dropout you must recruit more. The sample size adjustment mode in this platform is planned for that.'],
  ['Can I use this for quality control or acceptance testing?', 'Not directly. It plans how many observations are needed to estimate a proportion to a given precision, for example a defect rate in maintenance records. Formal lot acceptance sampling follows a contractual or standards-based inspection plan, and ICAO, FAA or DGCA acceptance requirements are set by the applicable specification, not by this formula.'],
  ['Does a larger sample remove bias?', 'No. The formula covers random sampling error only. Selection bias, non-response bias and measurement error are not reduced by a bigger sample.'],
  ['Are my numbers stored or sent anywhere?', 'No. Everything is calculated in your browser. If you press Save to history, the entries are kept only in this browser and you can clear them at any time.']
];
const faqHtml = FAQ.map(([q, a]) => '<h3>' + esc(q) + '</h3><p>' + esc(a) + '</p>').join('');

const rules = [
  ['Critical value', 'Two-sided z from the inverse normal distribution, accurate to about 12 digits. An optional setting rounds z to three decimals to match textbook tables.'],
  ['Formula', 'n₀ = z² p (1 − p) / E², with p and E as decimals. Sample size is the planning value for a proportion under simple random sampling.'],
  ['Finite population', 'n = n₀ / (1 + (n₀ − 1) / N), applied to the unrounded n₀ only when a population size is entered. It assumes sampling without replacement.'],
  ['Rounding', 'The final size is always rounded up, never to the nearest integer.'],
  ['Percentage points', 'The default margin is absolute (percentage points). A relative margin is converted with E = r × p and shown in percentage points.'],
  ['Check', 'The margin actually achieved with the rounded sample size is shown, using the same finite population correction.'],
  ['Valid ranges', 'Confidence 50% to 99.999%. Proportion above 0% and below 100%. Margin above zero. Population a positive whole number or blank.'],
  ['Invalid input', 'A zero, negative, missing or non-numeric value gives an error message. A value is never silently replaced.']
];
const rulesHtml = '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: Topic, Rule used"><table><thead><tr><th>Topic</th><th>Rule used</th></tr></thead><tbody>' + rules.map((r) => '<tr><td>' + esc(r[0]) + '</td><td>' + esc(r[1]) + '</td></tr>').join('') + '</tbody></table></div>';

const clOpts = [['80', '80%'], ['90', '90%'], ['95', '95%'], ['98', '98%'], ['99', '99%'], ['99.9', '99.9%'], ['custom', 'Custom…']].map(([v, l]) => '<option value="' + v + '"' + (v === '95' ? ' selected' : '') + '>' + l + '</option>').join('');

const body = mainTag + '<nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="../../">Home</a></li><li><a href="../../categories/statistics-data-analysis/">Statistics &amp; Data Analysis</a></li><li><a href="../../categories/statistics-data-analysis/#data-analysis">Data Analysis</a></li><li><span aria-current="page">Sample Size Calculator</span></li></ol></nav><h1>Sample Size Calculator</h1>\n' +
  '<p class="lede">Find how many completed observations a survey or measurement study needs for a chosen confidence level and margin of error. Enter the expected proportion (or 50% if unknown) and, if the population is finite, its size. The result is rounded up, shown with full working and checked against the margin it actually delivers.</p>\n' +
  '<nav class="jump" aria-label="On this page"><a class="chip" href="#rules">Rules this calculator follows</a><a class="chip" href="#examples">Worked examples</a><a class="chip" href="#tradeoff">Precision trade-offs</a><a class="chip" href="#faq">FAQ</a><a class="chip" href="#related">Related</a></nav>\n' + strip + '\n' +
  '<section class="card inp" id="calc" aria-label="Sample size calculator for proportions"><h2 style="margin:0 0 4px">Sample size for a population proportion</h2><p class="note" style="margin:0 0 12px">n₀ = z² p (1 − p) / E² &nbsp; then, for a finite population, n = n₀ / (1 + (n₀ − 1) / N)</p>' +
  '<div class="fgrid"><div><label for="ss-cl" class="ns-l">Confidence level</label><div class="dwrap"><select id="ss-cl" class="sel">' + clOpts + '</select><span class="zc" id="ss-z" aria-live="polite" style="align-self:center;white-space:nowrap">z = –</span></div>' +
  '<div id="ss-cl-custom-wrap" hidden style="margin-top:8px"><label for="ss-cl-custom" class="ns-l">Custom confidence level (%)</label><input id="ss-cl-custom" class="in" inputmode="decimal" autocomplete="off" spellcheck="false" placeholder="for example 97.5"></div></div>' +
  '<div><label for="ss-moe" class="ns-l" id="ss-moe-label">Margin of error (percentage points)</label><div class="dwrap"><input id="ss-moe" class="in" inputmode="decimal" autocomplete="off" spellcheck="false" placeholder="5"><select id="ss-moetype" class="sel" aria-label="Margin of error type" style="max-width:11em"><option value="abs" selected>Absolute (pp)</option><option value="rel">Relative (% of p)</option></select></div><p class="note" id="ss-moe-hint" style="margin:2px 0 0"></p></div>' +
  '<div><label for="ss-p" class="ns-l">Expected population proportion (%)</label><div class="dwrap"><input id="ss-p" class="in" inputmode="decimal" autocomplete="off" spellcheck="false" value="50"><button type="button" class="btn2" id="ss-p50" title="Most conservative choice">Use 50%</button></div><p class="note" style="margin:2px 0 0">Use 50% when no reliable estimate is available. It gives the largest sample.</p></div>' +
  '<div><label for="ss-N" class="ns-l">Population size (optional)</label><input id="ss-N" class="in" inputmode="numeric" autocomplete="off" spellcheck="false" placeholder="Blank = unlimited"><p class="note" style="margin:2px 0 0">Applies the finite population correction, for sampling without replacement.</p></div>' +
  '<div><label for="ss-zmode" class="ns-l">Critical value</label><select id="ss-zmode" class="sel"><option value="exact" selected>Exact z (recommended)</option><option value="round3">Rounded to 3 decimals (textbook)</option></select></div></div>' +
  '<p class="msg hint" id="ss-msg" role="status" aria-live="polite"></p>' +
  '<div class="act"><button type="button" class="btn2" id="ss-sample">Use sample values</button><button type="button" class="btn2" id="ss-reset">Reset</button><button type="button" class="btn2" id="ss-copy" disabled>Copy result</button><button type="button" class="btn2" id="ss-csv" disabled>Download CSV</button><button type="button" class="btn2" id="ss-print" disabled>Print / save PDF</button><button type="button" class="btn2" id="ss-save" disabled>Save to history</button><span class="note" id="ss-note" role="status" aria-live="polite"></span></div>' +
  '<div style="margin-top:8px"><span class="ns-l">Try</span>' + tryHtml + '</div><noscript><p class="note">This calculator needs JavaScript. Nothing is sent anywhere.</p></noscript></section>\n' +
  '<div id="ss-out" aria-live="polite"></div>\n<section class="card" id="ss-work-card" hidden><h2 style="margin-top:0">Working</h2><div id="ss-work"></div></section>\n' +
  '<section class="card" id="ss-chart-card" hidden><h2 style="margin-top:0">Sample size against margin of error</h2><svg id="ss-svg" viewBox="0 0 560 270" role="img" aria-label="Required sample size against margin of error for the current settings"></svg><p class="note" id="ss-chart-note"></p></section>\n' +
  '<section class="card" id="ss-hist-card" hidden><h2 style="margin-top:0">History</h2><p class="note">Kept in this browser only. Select an entry to load it.</p><ul id="ss-hist"></ul><div class="act"><button type="button" class="btn2" id="ss-hclear">Clear history</button></div></section>\n' +
  '<section id="rules"><h2>Rules this calculator follows</h2>' + rulesHtml + '</section>\n' +
  '<section id="examples"><h2>Worked examples</h2><div class="tw" tabindex="0" role="region" aria-label="Scrollable table of worked examples"><table><thead><tr><th>Case</th><th class="r">z</th><th class="r">Initial n₀</th><th class="r">After correction</th><th class="r">Required n</th></tr></thead><tbody>' + exRows + '</tbody></table></div><p class="note">Every row on this page is produced by the same engine as the calculator and was checked against separately computed reference values.</p></section>\n' +
  '<section id="tradeoff"><h2>Precision trade-offs</h2><p>Required sample size for an unlimited population and an expected proportion of 50%. A tighter margin or a higher confidence level costs many more observations.</p><div class="tw" tabindex="0" role="region" aria-label="Scrollable table: sample size by confidence level and margin of error"><table><thead><tr><th>Confidence</th><th class="r">±3%</th><th class="r">±5%</th><th class="r">±10%</th></tr></thead><tbody>' + tblRows + '</tbody></table></div></section>\n' +
  '<section id="faq"><h2>Frequently Asked Questions</h2>' + faqHtml + '</section>\n' +
  '<section id="related"><h2>Related Calculators and Tools</h2><p>This is Mode 01 of the Elecmetric Sample Size &amp; Statistical Power Calculator. Sample size for means is Mode 02 (<a href="../sample-size-for-means-calculator/">Sample Size for Means</a>). Confidence intervals, statistical power, non-response adjustment and study comparison will use the same engine. To work backwards from a sample you already have, use the margin of error and confidence interval tools.<a class="chip" href="../margin-of-error-calculator/">Margin of Error Calculator</a><a class="chip" href="../proportion-confidence-interval-calculator/">Proportion Confidence Interval Calculator</a><a class="chip" href="../confidence-interval-calculator/">Confidence Interval Calculator</a><a class="chip" href="../standard-deviation-calculator/">Standard Deviation Calculator</a><a class="chip" href="../descriptive-statistics-calculator/">Descriptive Statistics Calculator</a><a class="chip" href="../z-score-calculator/">Z-Score Calculator</a><a class="chip" href="../z-table-calculator/">Z-Table and Critical Values Calculator</a><a class="chip" href="../probability-calculator/">Probability Calculator</a></p></section>\n';

const engineSrc = fs.readFileSync(path.join(__dirname, 'samplesize_engine.js'), 'utf8'), clientSrc = fs.readFileSync(path.join(__dirname, 'samplesize_client.js'), 'utf8');
if (/<\/script/i.test(engineSrc + clientSrc)) throw new Error('script text contains a closing script tag');
const html = [head, body + tail, '<script>' + engineSrc + '</script>', '<script>' + clientSrc + '</script>', swLine, '</body></html>'].join('\n');
fs.mkdirSync(path.join(ROOT, 'calculators', 'sample-size-calculator'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'calculators', 'sample-size-calculator', 'index.html'), html);
fs.mkdirSync(path.join(__dirname, 'standalone'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'standalone', 'sample-size-calculator.html'), html);
console.log('sample-size-calculator page: ' + html.length + ' bytes; title ' + TITLE.length + ' chars; description ' + DESC.length + ' chars');
