/* Builds calculators/universal-triangle-solver/index.html (Triangle Calculator, Mode 01: Universal Triangle Solver).
   Shell (head styles, header, footer, feedback box) is taken from calculators/bcd-converter/index.html so the page matches the site layout;
   the engine tools/triangle_engine.js is inlined unchanged, followed by the page script.
   Run from the repository root:  node tools/triangle_solver_page.js                                                                       */
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const T = require('./triangle_engine.js');
const shell = fs.readFileSync(path.join(root, 'calculators', 'bcd-converter', 'index.html'), 'utf8');
const engine = fs.readFileSync(path.join(__dirname, 'triangle_engine.js'), 'utf8');

const TITLE = 'Universal Triangle Solver: SSS SAS ASA AAS SSA | Elecmetric';
const DESC = 'Solve any triangle from three known values: SSS, SAS, ASA, AAS or SSA, with both SSA triangles shown. Sides, angles, area, perimeter and steps.';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/* ---------- numbers quoted in the static text come from the engine, so the text cannot drift from the calculator ---------- */
const ex = T.solve({ a: 7, b: 9, C: 60 }).solutions[0], f4 = (v) => T.fmt(v, 4), f5 = (v) => T.fmt(v, 5);
const deg = (v) => T.fromRad(v, 'deg');
const ssa2 = T.solve({ a: 10, b: 12, A: 30 }).solutions;

const CSS = `
#tr .ns-card{padding:16px 16px 18px}
#tr .ns-l,#tr label.ns-l{display:block;font-weight:600;font-size:13px;margin:0 0 4px}
#tr .ns-in,#tr .ns-sel{display:block;width:100%;box-sizing:border-box;font:500 18px/1.3 var(--mono);padding:10px 12px;min-height:48px;border-radius:8px;border:1px solid var(--line);background:var(--field);color:var(--ink)}
#tr .ns-sel{font:500 15px var(--body)}
#tr .ns-in:focus,#tr .ns-sel:focus{outline:2px solid var(--gold);outline-offset:1px}
#tr .ns-in.bad{border-color:var(--err)}
#tr .ns-msg{min-height:1.4em;margin:8px 0 4px;color:var(--err)}
#tr .ns-act{display:flex;flex-wrap:wrap;gap:8px;margin:4px 0 10px;align-items:center}
#tr .btn2,#tr .chipb{font:600 13px var(--body);color:var(--ink);background:var(--surface);border:1px solid var(--line);border-radius:6px;padding:8px 12px;min-height:38px;cursor:pointer}
#tr .btn2:hover,#tr .chipb:hover{background:var(--field)}
#tr .chipb{border-radius:999px;padding:5px 12px;min-height:32px;font-weight:500;margin:3px 4px 3px 0}
#tr .btn2:focus-visible,#tr .chipb:focus-visible{outline:2px solid var(--gold);outline-offset:2px}
#tr .ns-try{margin:12px 0 0;padding-top:10px;border-top:1px solid var(--line)}
#tr .tr-grid{display:grid;gap:12px;grid-template-columns:repeat(3,1fr);margin:14px 0 4px}
#tr .tr-f[hidden]{display:none}
#tr .tr-role{display:block;font-size:12px;color:var(--muted);min-height:1.2em;margin-top:3px}
#tr .tr-f.used .tr-role{color:var(--navy);font-weight:600}
#tr .tr-f.used .ns-in{border-color:var(--navy)}
#tr .tr-opts{display:grid;gap:12px;grid-template-columns:1.4fr 1fr 1fr;margin:14px 0 0;align-items:end}
#tr .tr-opts .mseg button{flex:1 1 90px}
#tr .tr-status{margin:10px 0 0;font-size:14px}
#tr .tr-status b{font-family:var(--mono);color:var(--num)}
#tr .tr-note{border-left:4px solid var(--gold);background:var(--gold-fill);padding:8px 12px;margin:10px 0;border-radius:0 6px 6px 0;font-size:14px}
#tr .tr-sol{margin:14px 0}
#tr .tr-sol h2{margin:0 0 4px}
#tr .tr-cols{display:grid;gap:18px;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);align-items:start}
#tr .tr-fig{background:var(--field);border:1px solid var(--line);border-radius:8px;padding:6px}
#tr .tr-fig svg{display:block;width:100%;height:auto}
#tr .tr-sum{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}
#tr .tr-pill{border:1px solid var(--line);background:var(--field);border-radius:999px;padding:3px 12px;font-size:13px}
#tr .tr-pill b{font-family:var(--mono);color:var(--num)}
#tr .tr-pill.hi{border-color:var(--gold);background:var(--gold-fill)}
#tr table.ns-t{margin:6px 0 10px}
#tr table.ns-t th,#tr table.ns-t td{padding:6px 10px;text-align:left;font-size:14px}
#tr table.ns-t td.v{font:600 15px var(--mono);color:var(--num);white-space:nowrap}
#tr table.ns-t td.v small{display:block;font:500 11px var(--mono);color:var(--muted)}
#tr table.ns-t td.g{font-size:12px;color:var(--muted)}
#tr table.ns-t tr.giv td.v{background:var(--gold-fill)}
#tr details.tr-more{border:1px solid var(--line);border-radius:8px;padding:0 12px;margin:8px 0;background:var(--surface)}
#tr details.tr-more summary{cursor:pointer;padding:8px 0;font-weight:600;font-size:14px}
#tr ol.steps{font:14px/1.55 var(--mono);padding-left:26px}
#tr ol.steps li{overflow-wrap:anywhere;margin:0 0 4px}
#tr h3{margin:14px 0 4px}
#tr .nu-hist{list-style:none;margin:0 0 8px;padding:0}
#tr .tr-err{color:var(--err);font-weight:600}
.sr-only{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
code{font-family:var(--mono)}
[hidden]{display:none!important}
@media(max-width:820px){#tr .tr-cols{grid-template-columns:1fr}#tr .tr-opts{grid-template-columns:1fr 1fr}#tr .tr-opts>:first-child{grid-column:1/-1}}
@media(max-width:560px){#tr .tr-grid{grid-template-columns:1fr 1fr}}
@media print{header,.fb,#related,#faq,#cases,#ssa,#validation,#example,#verification,#limits,.ns-try,.ns-act,.ns-card,.jump,footer,.totop,.crumbs{display:none!important}#tr #tr-in{display:none}}
`;

const SIDES = [['a', 'Side a', 'opposite A'], ['b', 'Side b', 'opposite B'], ['c', 'Side c', 'opposite C']];
const ANGLES = [['A', 'Angle A', 'at the vertex opposite a'], ['B', 'Angle B', 'at the vertex opposite b'], ['C', 'Angle C', 'at the vertex opposite c']];
const field = (k, lab) => `<div class="tr-f" data-k="${k}"><label for="tr-${k}" class="ns-l" id="tr-${k}-l">${lab}</label><input id="tr-${k}" class="ns-in" type="text" inputmode="decimal" autocomplete="off" autocorrect="off" spellcheck="false" aria-describedby="tr-msg" placeholder="${/[abc]/.test(k) ? 'length' : 'angle'}"><span class="tr-role" id="tr-${k}-r"></span></div>`;

const INTRO = `<p class="lede">Solve any triangle from three known values. Choose the case you know (SSS, SAS, ASA, AAS or SSA) or let the page detect it. When two different triangles fit the same values, both are shown. Calculate. Solve. Visualise.</p>`;

const WIDGET = `<div id="tr"><section class="card ns-card" id="tr-in" aria-label="Triangle solver inputs">
<span class="ns-l" id="tr-cfg-l">What do you know?</span><div class="mseg" role="radiogroup" aria-labelledby="tr-cfg-l" id="tr-cfg"></div>
<p class="note" id="tr-cfg-hint"></p>
<div class="tr-grid">${SIDES.map((s) => field(s[0], s[1])).join('')}${ANGLES.map((s) => field(s[0], s[1])).join('')}</div>
<div class="tr-opts"><div><span class="ns-l" id="tr-unit-l">Angle unit</span><div class="mseg" role="radiogroup" aria-labelledby="tr-unit-l" id="tr-unit"></div></div>
<div><label class="ns-l" for="tr-len">Length unit</label><select id="tr-len" class="ns-sel"><option value="">Unitless</option><option value="mm">mm</option><option value="cm">cm</option><option value="m">m</option><option value="in">inches</option><option value="ft">feet</option></select></div>
<div><label class="ns-l" for="tr-dp">Decimal places</label><select id="tr-dp" class="ns-sel"><option value="2">2</option><option value="3">3</option><option value="4" selected>4</option><option value="6">6</option><option value="8">8</option><option value="10">10</option><option value="12">12</option></select></div></div>
<p class="note ns-msg" id="tr-msg" role="status"></p>
<div class="ns-act"><button type="button" class="btn2" data-act="reset">Reset</button><button type="button" class="btn2" data-act="clear">Clear values</button></div>
<div class="ns-try" id="tr-try"><span class="ns-l">Try</span>
<button type="button" class="chipb" data-ex='{"cfg":"sss","unit":"deg","a":"3","b":"4","c":"5"}'>3, 4, 5 (SSS)</button>
<button type="button" class="chipb" data-ex='{"cfg":"sss","unit":"deg","a":"5","b":"6","c":"7"}'>5, 6, 7 (SSS)</button>
<button type="button" class="chipb" data-ex='{"cfg":"sas","unit":"deg","a":"7","b":"9","C":"60"}'>7, 9, 60° (SAS)</button>
<button type="button" class="chipb" data-ex='{"cfg":"asa","unit":"deg","c":"10","A":"50","B":"60"}'>c 10, A 50°, B 60° (ASA)</button>
<button type="button" class="chipb" data-ex='{"cfg":"aas","unit":"deg","a":"10","A":"50","B":"60"}'>a 10, A 50°, B 60° (AAS)</button>
<button type="button" class="chipb" data-ex='{"cfg":"ssa","unit":"deg","a":"10","b":"12","A":"30"}'>a 10, b 12, A 30° (two triangles)</button>
<button type="button" class="chipb" data-ex='{"cfg":"ssa","unit":"deg","a":"12","b":"10","A":"30"}'>a 12, b 10, A 30° (one triangle)</button>
<button type="button" class="chipb" data-ex='{"cfg":"ssa","unit":"deg","a":"4","b":"10","A":"30"}'>a 4, b 10, A 30° (none)</button>
<button type="button" class="chipb" data-ex='{"cfg":"aas","unit":"deg","a":"1","A":"30","B":"60"}'>30-60-90</button>
<button type="button" class="chipb" data-ex='{"cfg":"sas","unit":"rad","a":"3","b":"4","C":"pi/2"}'>3, 4, π/2 rad</button>
<button type="button" class="chipb" data-ex='{"cfg":"sss","unit":"deg","a":"1","b":"2","c":"3"}'>1, 2, 3 (invalid)</button></div>
<noscript><p class="note">This tool needs JavaScript. Nothing is sent anywhere.</p></noscript></section>
<div id="tr-out" aria-live="polite"></div>
<section class="card" id="tr-dl-card" hidden><div class="ns-act"><span class="ns-l">Export</span><button type="button" class="btn2" data-dl="txt">TXT</button><button type="button" class="btn2" data-dl="csv">CSV</button><button type="button" class="btn2" data-dl="json">JSON</button><button type="button" class="btn2" data-act="copy">Copy results</button><button type="button" class="btn2" data-act="print">Print report</button><button type="button" class="btn2" data-act="save">Save to history</button></div><p class="sr-only" id="tr-note" role="status" aria-live="polite"></p></section>
<section class="card" id="tr-work-card" hidden><h2>Working</h2><div id="tr-steps"></div></section>
<section class="card"><h2>History</h2><ul class="nu-hist" id="tr-hist"></ul><button type="button" class="btn2" id="tr-hclear" data-act="hclear" hidden>Clear history</button><p class="note">Kept only in this browser. Up to 10 calculations.</p></section></div>`;

const STATIC = `
<section id="cases"><h2>The five cases</h2>
<p>Three known values fix a triangle. The letters say which values you know: S is a side, A is an angle, and the order is the order around the triangle.</p>
<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: the five triangle cases"><table><thead><tr><th>Case</th><th>You know</th><th>Method used</th><th>Triangles that fit</th></tr></thead><tbody>
<tr><td>SSS</td><td>Three sides</td><td>Law of cosines, in its half-angle form</td><td>One, if the triangle inequality holds</td></tr>
<tr><td>SAS</td><td>Two sides and the angle between them</td><td>Law of cosines for the third side, then the other two angles</td><td>Always one</td></tr>
<tr><td>ASA</td><td>Two angles and the side between them</td><td>Third angle from the 180° sum, then the law of sines</td><td>One, if the angles total less than 180°</td></tr>
<tr><td>AAS</td><td>Two angles and a side not between them</td><td>Third angle from the 180° sum, then the law of sines</td><td>One, if the angles total less than 180°</td></tr>
<tr><td>SSA</td><td>Two sides and an angle opposite one of them</td><td>Law of sines, both possible angles tested</td><td>None, one or two</td></tr></tbody></table></div>
<p class="note">Three angles with no side are refused: they fix the shape of a triangle, not its size.</p></section>
<section id="ssa"><h2>The ambiguous SSA case</h2>
<p>With two sides and an angle opposite one of them, the second side can swing to meet the base in two places. Call the known angle A (opposite side a), the other known side b, and h = b sin A the height from the far vertex.</p>
<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: SSA outcomes"><table><thead><tr><th>Angle A</th><th>Side a compared with b and h</th><th>Triangles</th></tr></thead><tbody>
<tr><td>Acute</td><td>a &lt; h</td><td>None: side a cannot reach the base</td></tr>
<tr><td>Acute</td><td>a = h</td><td>One, a right triangle</td></tr>
<tr><td>Acute</td><td>h &lt; a &lt; b</td><td><b>Two</b>: the second angle can be acute or obtuse</td></tr>
<tr><td>Acute</td><td>a ≥ b</td><td>One</td></tr>
<tr><td>Right or obtuse</td><td>a &gt; b</td><td>One</td></tr>
<tr><td>Right or obtuse</td><td>a ≤ b</td><td>None</td></tr></tbody></table></div>
<p>Example: a = 10, b = 12 and A = 30° gives h = 6. Since 6 &lt; 10 &lt; 12, two triangles fit. In one, B = ${f4(deg(ssa2[0].B))}° and c = ${f4(ssa2[0].c)}. In the other, B = ${f4(deg(ssa2[1].B))}° and c = ${f4(ssa2[1].c)}. The solver shows both, each with its own sides, angles, area and drawing.</p></section>
<section id="validation"><h2>What the solver checks</h2>
<ul><li>Every side is greater than zero. Every angle is greater than 0° and less than 180° (π radians).</li>
<li>For three sides, the two shorter ones must add up to more than the longest. A flat triangle (the sum equals the longest side to within 1 part in 10<sup>12</sup>) is named as degenerate, not solved.</li>
<li>For two angles, the total must be less than 180° so a third angle remains.</li>
<li>For SSA, the sine of the unknown angle is computed first. If it is above 1 by more than 10<sup>-12</sup> there is no triangle. If it is within 10<sup>-12</sup> of 1 it is treated as exactly 1 and the right-angle triangle is returned. Anything else is never rounded into a triangle.</li>
<li>Exactly three values are required. Four or more are refused, because extra values would not be cross-checked.</li>
<li>Sides must lie between 10<sup>-60</sup> and 10<sup>60</sup>, so no intermediate square can overflow.</li></ul>
<p class="note">Angles are held unrounded in radians inside the calculator; rounding happens only when a result is shown. Two sides count as equal when they differ by less than 1 part in 10<sup>9</sup>, and an angle counts as 90° when it is within 10<sup>-9</sup> radian of it.</p></section>
<section id="example"><h2>Worked example: SAS</h2>
<p>Two sides a = 7 and b = 9 with the angle C = 60° between them.</p>
<ol class="steps"><li>Third side by the law of cosines: c² = a² + b² − 2ab cos C = 49 + 81 − 2 × 7 × 9 × cos 60° = 67, so c = √67 = ${f5(ex.c)}.</li>
<li>Angle A from tan A = a sin C / (b − a cos C) = 7 sin 60° / (9 − 7 cos 60°), so A = ${f4(deg(ex.A))}°.</li>
<li>Angle B = 180° − A − C = ${f4(deg(ex.B))}°.</li>
<li>Area = ½ ab sin C = ${f4(ex.area)}. Perimeter = ${f4(ex.perimeter)}.</li></ol></section>
<section id="verification"><h2>How this page is checked</h2>
<p class="note">Engineering reference. The engine is run against 258 reference cases that were rebuilt as vertex coordinates in 50-digit arithmetic from the typed values alone (circle intersection, vector layout, ray intersection, a quadratic for SSA), with every property read from the coordinates. That is a different route from the law of cosines and the law of sines used here. The same author wrote both, so this is not an independent review.</p></section>
<section id="limits"><h2>Limits of this calculator</h2>
<p>Lengths share one unit and are not converted; the unit you pick only labels the results. The exact forms (a radical such as √67) are given only for integer or two-decimal sides and, for SAS, an included angle of 60°, 90° or 120°. Results are for study and estimating, not a substitute for a survey or a design check.</p></section>
<section id="faq"><h2>Questions</h2>
<h3>Which three values do I need?</h3><p>Any three that include at least one side: three sides (SSS), two sides and the angle between them (SAS), two angles and the side between them (ASA), two angles and another side (AAS), or two sides and an angle opposite one of them (SSA).</p>
<h3>Why are three angles not enough?</h3><p>Triangles of every size share the same angles. 60°, 60°, 60° describes an equilateral triangle of any side length, so one side is needed to fix the size.</p>
<h3>What is the ambiguous case?</h3><p>With SSA, two different triangles can satisfy the same values. This page shows both when they exist, and says so when none or only one fits.</p>
<h3>Can I enter angles in radians?</h3><p>Yes. Switch the angle unit to Radians and type a number such as 1.0472 or an expression such as pi/3 or π/4.</p>
<h3>Why does it say "not a triangle"?</h3><p>The two shorter sides must add up to more than the longest. For 1, 2 and 3 they add up to exactly 3, which gives a flat line, not a triangle.</p>
<h3>Why does it refuse four values?</h3><p>A triangle is fixed by three values. A fourth value would either repeat what the others already say or contradict them, so the solver asks you to clear it rather than guess.</p>
<h3>Is anything sent to a server?</h3><p>The calculator runs in your browser. This page also loads Google Tag Manager; data collected by tags depends on its configuration.</p></section>
<section id="related"><h2>Related Calculators and Tools</h2><p><a class="chip" href="../triangle-calculator/">Triangle Calculator (three sides)</a><a class="chip" href="../pythagorean-theorem-calculator/">Pythagorean Theorem Calculator</a><a class="chip" href="../trig-functions/">Trigonometric Functions</a><a class="chip" href="../area-calculator/">Area Calculator</a><a class="chip" href="../circle-calculator/">Circle Calculator</a><a class="chip" href="../volume-surface-area/">Volume and Surface Area</a><a class="chip" href="../square-root-calculator/">Square Root Calculator</a><a class="chip" href="../scientific-calculator/">Scientific Calculator</a><a class="chip" href="../../converters/degrees-to-radians.html">Degrees to Radians</a><a class="chip" href="../../converters/radians-to-degrees.html">Radians to Degrees</a><a class="chip" href="../../converters/angle-converter.html">Angle Converter</a></p></section>`;

const MAIN = `<main class="w"><nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="../../">Home</a></li><li><a href="../../categories/mathematics/">Mathematics</a></li><li><a href="../../categories/mathematics/#geometry">Geometry</a></li><li><span aria-current="page">Universal Triangle Solver</span></li></ol></nav><h1>Universal Triangle Solver</h1>${INTRO}<nav class="jump" aria-label="On this page"><a class="chip" href="#cases">The five cases</a><a class="chip" href="#ssa">The SSA case</a><a class="chip" href="#validation">Validation</a><a class="chip" href="#example">Worked example</a><a class="chip" href="#faq">FAQ</a><a class="chip" href="#related">Related</a></nav>${WIDGET}${STATIC}</main>`;

/* ---------------------------------------------------------------- page script ---------------------------------------------------------------- */
const PAGE_JS = String.raw`
(function () {
  var $ = function (id) { return document.getElementById(id); }, Tri = window.Tri, DEGS = Tri.DEG;
  var K = ['a', 'b', 'c', 'A', 'B', 'C'];
  var CFG = [['auto', 'Auto-detect'], ['sss', 'SSS'], ['sas', 'SAS'], ['asa', 'ASA'], ['aas', 'AAS'], ['ssa', 'SSA']];
  var SHOW = { auto: K, sss: ['a', 'b', 'c'], sas: ['a', 'b', 'C'], asa: ['c', 'A', 'B'], aas: ['a', 'A', 'B'], ssa: ['a', 'b', 'A'] };
  var HINT = { auto: 'Fill any three of the six fields. At least one must be a side. The case is detected for you.',
    sss: 'SSS: all three sides.', sas: 'SAS: two sides and the angle between them. Use Auto-detect for other sides or angles.',
    asa: 'ASA: two angles and the side between them. Use Auto-detect for other sides or angles.', aas: 'AAS: two angles and a side that is not between them (here a, opposite A).',
    ssa: 'SSA: two sides and an angle opposite one of them (here a, b and A). Two different triangles may fit.' };
  var LAB = { sas: { C: 'Angle C (between a and b)' }, asa: { c: 'Side c (between A and B)' }, aas: { a: 'Side a (opposite A)' }, ssa: { A: 'Angle A (opposite a)' } };
  var DEF = { cfg: 'auto', unit: 'deg', a: '7', b: '9', c: '', A: '', B: '', C: '60', len: '', dp: '4' };
  var NAMES = { SSS: 'three sides', SAS: 'two sides and the angle between them', ASA: 'two angles and the side between them', AAS: 'two angles and a side not between them', SSA: 'two sides and an angle opposite one of them' };
  var st = { cfg: 'auto', unit: 'deg' }, last = null, hist = [], HKEY = 'em-triangle-history';
  try { hist = JSON.parse(localStorage.getItem(HKEY) || '[]'); if (!Array.isArray(hist)) hist = []; } catch (e) { hist = []; }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function say(t) { $('tr-note').textContent = t; }

  /* segmented controls */
  function seg(host, items, get, set) {
    host.innerHTML = '';
    items.forEach(function (it) { var b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'radio'); b.dataset.v = it[0]; b.textContent = it[1]; b.onclick = function () { set(it[0]); }; host.appendChild(b); });
    host.addEventListener('keydown', function (e) { var k = e.key, i = items.map(function (x) { return x[0]; }).indexOf(get()), n = k === 'ArrowRight' || k === 'ArrowDown' ? i + 1 : k === 'ArrowLeft' || k === 'ArrowUp' ? i - 1 : -1; if (n < 0) return; e.preventDefault(); n = (n + items.length) % items.length; set(items[n][0]); host.children[n].focus(); });
    return function mark() { [].forEach.call(host.children, function (b) { var on = b.dataset.v === get(); b.setAttribute('aria-checked', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1; }); };
  }
  var markCfg = seg($('tr-cfg'), CFG, function () { return st.cfg; }, function (v) { st.cfg = v; layout(); run(); });
  var markUnit = seg($('tr-unit'), [['deg', 'Degrees'], ['rad', 'Radians']], function () { return st.unit; }, function (v) { setUnit(v); });

  function setUnit(v) {
    if (v === st.unit) return;
    /* convert the numbers already typed so the triangle stays the same */
    ['A', 'B', 'C'].forEach(function (k) { var el = $('tr-' + k), p = Tri.parseNum(el.value, st.unit === 'rad'); if (p.v !== undefined && !p.error) el.value = Tri.fmt(v === 'rad' ? p.v * DEGS : (st.unit === 'rad' ? p.v / DEGS : p.v), 10); });
    st.unit = v; markUnit(); run();
  }
  function layout() {
    var vis = SHOW[st.cfg] || K;
    K.forEach(function (k) {
      var f = document.querySelector('.tr-f[data-k="' + k + '"]'); f.hidden = vis.indexOf(k) < 0;
      var lab = (LAB[st.cfg] && LAB[st.cfg][k]) || (/[abc]/.test(k) ? 'Side ' + k + ' (opposite ' + k.toUpperCase() + ')' : 'Angle ' + k);
      $('tr-' + k + '-l').textContent = lab;
    });
    $('tr-cfg-hint').textContent = HINT[st.cfg]; markCfg();
  }
  function fields() { var d = {}; K.forEach(function (k) { d[k] = $('tr-' + k).value; }); d.cfg = st.cfg; d.unit = st.unit; d.len = $('tr-len').value; d.dp = $('tr-dp').value; return d; }
  function load(d) {
    d = Object.assign({}, { a: '', b: '', c: '', A: '', B: '', C: '', len: $('tr-len').value, dp: $('tr-dp').value }, d);
    st.cfg = d.cfg || 'auto'; st.unit = d.unit || 'deg'; K.forEach(function (k) { $('tr-' + k).value = d[k] == null ? '' : d[k]; });
    $('tr-len').value = d.len; $('tr-dp').value = d.dp; markUnit(); layout(); run();
  }

  /* ------------ formatting ------------ */
  var dp = 4, u = 'deg', lu = '';
  function L(v) { return Tri.fmt(v, dp); }
  function ANG(v, short) { var x = Tri.fromRad(v, u); return Tri.fmt(x, dp) + (u === 'deg' ? '\u00b0' : ' rad'); }
  function ANGO(v) { var x = Tri.fromRad(v, u === 'deg' ? 'rad' : 'deg'); return Tri.fmt(x, dp) + (u === 'deg' ? ' rad' : '\u00b0'); }
  function U() { return lu ? ' ' + lu : ''; }
  function U2() { return lu ? ' ' + lu + '\u00b2' : ''; }

  /* ------------ rendering ------------ */
  var out = $('tr-out');
  function clearOut() { out.innerHTML = ''; $('tr-dl-card').hidden = true; $('tr-work-card').hidden = true; last = null; }
  function fail(msg, bad, keepWork) {
    $('tr-msg').textContent = msg || ''; K.forEach(function (k) { var el = $('tr-' + k); el.classList.toggle('bad', !!(bad && bad.indexOf(k) >= 0)); el.setAttribute('aria-invalid', String(!!(bad && bad.indexOf(k) >= 0))); });
    if (!keepWork) { $('tr-work-card').hidden = true; } $('tr-dl-card').hidden = true; last = null;
  }
  function read() {
    var vals = {}, bad = [], vis = SHOW[st.cfg] || K, err = '';
    vis.forEach(function (k) {
      var raw = $('tr-' + k).value, isAng = /[ABC]/.test(k), p = Tri.parseNum(raw, isAng && u === 'rad');
      if (p.empty) return;
      if (p.error) { if (!err) err = (isAng ? 'Angle ' : 'Side ') + k + ': ' + p.error; bad.push(k); return; }
      vals[k] = p.v;
    });
    return { vals: vals, bad: bad, err: err };
  }
  function row(label, val, sub, given) { return '<tr' + (given ? ' class="giv"' : '') + '><td>' + label + '</td><td class="v">' + val + (sub ? '<small>' + sub + '</small>' : '') + '</td><td class="g">' + (given === true ? 'given' : given === false ? 'calculated' : '') + '</td></tr>'; }
  function table(head, rows) { return '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ' + esc(head) + '"><table class="ns-t"><thead><tr><th>' + esc(head) + '</th><th>Value</th><th></th></tr></thead><tbody>' + rows.join('') + '</tbody></table></div>'; }

  function renderSolution(s, i, n, r) {
    var gv = r.given, isGiven = function (k) { return gv.sides.indexOf(k) >= 0 || gv.angles.indexOf(k) >= 0; };
    var cl = s.class, title = n > 1 ? 'Triangle ' + (i + 1) + ' of ' + n : 'Solution';
    var exA = r.kind === 'SSS' ? Tri.exactArea(s.a, s.b, s.c) : null;
    var rows1 = ['a', 'b', 'c'].map(function (k) { return row('Side ' + k, L(s[k]) + U(), '', isGiven(k)); }).concat(['A', 'B', 'C'].map(function (k) { return row('Angle ' + k, ANG(s[k]), ANGO(s[k]), isGiven(k)); }));
    var rows2 = [row('Area', L(s.area) + U2(), exA ? 'exact ' + exA.text : '', null), row('Perimeter', L(s.perimeter) + U(), '', null), row('Semiperimeter', L(s.semi) + U(), '', null),
      row('By sides', cl.side, '', null), row('By angles', cl.angle, '', null)];
    if (cl.special) rows2.push(row('Special', esc(cl.special), '', null));
    var rows3 = [row('Height onto a (h<sub>a</sub>)', L(s.ha) + U(), '', null), row('Height onto b (h<sub>b</sub>)', L(s.hb) + U(), '', null), row('Height onto c (h<sub>c</sub>)', L(s.hc) + U(), '', null),
      row('Median to a (m<sub>a</sub>)', L(s.ma) + U(), '', null), row('Median to b (m<sub>b</sub>)', L(s.mb) + U(), '', null), row('Median to c (m<sub>c</sub>)', L(s.mc) + U(), '', null),
      row('Bisector of A (l<sub>a</sub>)', L(s.la) + U(), '', null), row('Bisector of B (l<sub>b</sub>)', L(s.lb) + U(), '', null), row('Bisector of C (l<sub>c</sub>)', L(s.lc) + U(), '', null),
      row('Inradius r', L(s.r) + U(), '', null), row('Circumradius R', L(s.R) + U(), '', null)];
    var svg = Tri.svg(s, { unit: u, dp: Math.min(dp, 4), lenUnit: lu, alt: 'Triangle ' + (n > 1 ? (i + 1) + ' ' : '') + 'drawn to scale: sides ' + L(s.a) + ', ' + L(s.b) + ', ' + L(s.c) });
    return '<article class="card tr-sol"><h2>' + title + '</h2><div class="tr-sum"><span class="tr-pill hi"><b>' + esc(cl.text) + '</b></span><span class="tr-pill">area <b>' + L(s.area) + U2() + '</b></span><span class="tr-pill">perimeter <b>' + L(s.perimeter) + U() + '</b></span></div>' +
      '<div class="tr-cols"><div class="tr-fig">' + svg + '</div><div>' + table('Sides and angles', rows1) + table('Area, perimeter and type', rows2) + '<details class="tr-more"><summary>Heights, medians, bisectors and radii</summary>' + table('Property', rows3) + '</details></div></div></article>';
  }

  /* ------------ working ------------ */
  function stepsFor(r) {
    var s = r.solutions[0], S = [], g = r.given, k;
    var sq = function (v) { return Tri.fmt(v * v, dp); };
    var cs = function (v) { return Tri.fmt(Math.cos(v), Math.max(dp, 6)); };
    if (r.kind === 'SSS') {
      var a = s.a, b = s.b, c = s.c;
      S.push('Check the triangle inequality: a + b = ' + L(a + b) + ' > c = ' + L(c) + ', a + c = ' + L(a + c) + ' > b = ' + L(b) + ', b + c = ' + L(b + c) + ' > a = ' + L(a) + '. All hold.');
      S.push('Law of cosines for A: cos A = (b\u00b2 + c\u00b2 \u2212 a\u00b2) / (2bc) = (' + sq(b) + ' + ' + sq(c) + ' \u2212 ' + sq(a) + ') / (2 \u00d7 ' + L(b) + ' \u00d7 ' + L(c) + ') = ' + cs(s.A) + ', so A = ' + ANG(s.A) + '.');
      S.push('Law of cosines for B: cos B = (a\u00b2 + c\u00b2 \u2212 b\u00b2) / (2ac) = (' + sq(a) + ' + ' + sq(c) + ' \u2212 ' + sq(b) + ') / (2 \u00d7 ' + L(a) + ' \u00d7 ' + L(c) + ') = ' + cs(s.B) + ', so B = ' + ANG(s.B) + '.');
      S.push('Third angle: C = 180\u00b0 \u2212 A \u2212 B = ' + ANG(s.C) + '. Check by the law of cosines: cos C = (a\u00b2 + b\u00b2 \u2212 c\u00b2) / (2ab) = ' + cs(s.C) + '.');
      S.push('Semiperimeter s = (a + b + c) / 2 = ' + L(s.semi) + '. Heron: area = \u221a(s(s \u2212 a)(s \u2212 b)(s \u2212 c)) = ' + L(s.area) + U2() + '.');
      var ea = Tri.exactArea(a, b, c); if (ea) S.push('Exact area = ' + ea.text + U2() + ' (16 \u00d7 area\u00b2 = (a + b + c)(\u2212a + b + c)(a \u2212 b + c)(a + b \u2212 c)).');
      if (s.class.right) S.push('A right angle is present: the squares of the two shorter sides add up to the square of the longest (within 10\u207b\u2079 rad of 90\u00b0).');
    } else if (r.kind === 'SAS') {
      var p = g.sides[0], q = g.sides[1], R = g.angles[0], t = ['a', 'b', 'c'].filter(function (x) { return x !== p && x !== q; })[0];
      var cr = Math.cos(s[R]);
      S.push('Third side by the law of cosines: ' + t + '\u00b2 = ' + p + '\u00b2 + ' + q + '\u00b2 \u2212 2' + p + q + ' cos ' + R + ' = ' + sq(s[p]) + ' + ' + sq(s[q]) + ' \u2212 2 \u00d7 ' + L(s[p]) + ' \u00d7 ' + L(s[q]) + ' \u00d7 ' + Tri.fmt(cr, 6) + ' = ' + sq(s[t]) + ', so ' + t + ' = ' + L(s[t]) + U() + '.');
      var ee = Tri.exactSAS(s[p], s[q], Tri.fromRad(s[R], 'deg')); if (ee) S.push('Exact: ' + t + '\u00b2 = ' + ee.N / (ee.f * ee.f) + ', so ' + t + ' = ' + ee.text + U() + '.');
      S.push('Angle ' + p.toUpperCase() + ' from tan ' + p.toUpperCase() + ' = ' + p + ' sin ' + R + ' / (' + q + ' \u2212 ' + p + ' cos ' + R + ') = ' + L(s[p]) + ' \u00d7 ' + Tri.fmt(Math.sin(s[R]), 6) + ' / (' + L(s[q]) + ' \u2212 ' + L(s[p]) + ' \u00d7 ' + Tri.fmt(cr, 6) + '), taking the angle between 0\u00b0 and 180\u00b0: ' + p.toUpperCase() + ' = ' + ANG(s[p.toUpperCase()]) + '.');
      S.push('Last angle: ' + q.toUpperCase() + ' = 180\u00b0 \u2212 ' + p.toUpperCase() + ' \u2212 ' + R + ' = ' + ANG(s[q.toUpperCase()]) + '.');
      S.push('Area = \u00bd ' + p + q + ' sin ' + R + ' = ' + L(s.area) + U2() + '. Perimeter = ' + L(s.perimeter) + U() + '.');
    } else if (r.kind === 'ASA' || r.kind === 'AAS') {
      var gs = g.sides[0], ga = g.angles, third = ['A', 'B', 'C'].filter(function (x) { return ga.indexOf(x) < 0; })[0], opp = gs.toUpperCase();
      S.push('Third angle: ' + third + ' = 180\u00b0 \u2212 ' + ga[0] + ' \u2212 ' + ga[1] + ' = ' + ANG(s[third]) + '.');
      S.push('Law of sines ratio from the known side: ' + gs + ' / sin ' + opp + ' = ' + L(s[gs]) + ' / sin(' + ANG(s[opp]) + ') = ' + Tri.fmt(s[gs] / Math.sin(s[opp]), 6) + '.');
      ['a', 'b', 'c'].filter(function (x) { return x !== gs; }).forEach(function (x) { S.push('Side ' + x + ' = ratio \u00d7 sin ' + x.toUpperCase() + ' = ' + Tri.fmt(s[gs] / Math.sin(s[opp]), 6) + ' \u00d7 sin(' + ANG(s[x.toUpperCase()]) + ') = ' + L(s[x]) + U() + '.'); });
      S.push('Area = \u00bd ab sin C = ' + L(s.area) + U2() + '. Perimeter = ' + L(s.perimeter) + U() + '.');
    } else { /* SSA */
      var ix = r.ssa.ix, iy = r.ssa.iy, X = 'ABC'[ix], Yl = 'ABC'[iy], x = 'abc'[ix], y = 'abc'[iy];
      var sx = s[x], sy = s[y], Xv = s[X], sinY = r.ssa.sinY;
      S.push('Height of the second side above the base: h = ' + y + ' sin ' + X + ' = ' + L(sy) + ' \u00d7 sin(' + ANG(Xv) + ') = ' + L(r.ssa.height) + U() + '. Side ' + x + ' = ' + L(sx) + U() + ' is compared with it.');
      S.push('Law of sines: sin ' + Yl + ' = ' + y + ' sin ' + X + ' / ' + x + ' = ' + Tri.fmt(sinY, 8) + '.');
      var y1 = Math.asin(Math.min(1, sinY));
      S.push('Two angles have this sine: ' + Yl + '\u2081 = asin(' + Tri.fmt(sinY, 6) + ') = ' + ANG(y1) + ' and ' + Yl + '\u2082 = 180\u00b0 \u2212 ' + Yl + '\u2081 = ' + ANG(Math.PI - y1) + '. A candidate is kept only if ' + X + ' + ' + Yl + ' < 180\u00b0.');
      r.solutions.forEach(function (t, i) {
        var Z = 'ABC'[3 - ix - iy], z = 'abc'[3 - ix - iy];
        S.push((r.solutions.length > 1 ? 'Triangle ' + (i + 1) + ': ' : '') + Yl + ' = ' + ANG(t[Yl]) + ', ' + Z + ' = 180\u00b0 \u2212 ' + X + ' \u2212 ' + Yl + ' = ' + ANG(t[Z]) + ', ' + z + ' = ' + x + ' sin ' + Z + ' / sin ' + X + ' = ' + L(t[z]) + U() + ', area = ' + L(t.area) + U2() + '.');
      });
      if (r.solutions.length === 1 && Math.abs(Math.abs(sinY) - 1) < 1e-12) S.push('sin ' + Yl + ' equals 1 within 10\u207b\u00b9\u00b2, so ' + Yl + ' is exactly 90\u00b0: the two candidates coincide and one right triangle remains.');
      else if (r.solutions.length === 1) S.push('The other candidate, ' + Yl + '\u2082 = ' + ANG(Math.PI - y1) + ', fails: ' + X + ' + ' + Yl + '\u2082 is not below 180\u00b0.');
    }
    return S;
  }
  function failSteps(vals) {
    var d = Tri.detect(['a', 'b', 'c'].reduce(function (o, k, i) { o[k] = vals[k] == null ? null : vals[k]; o['ABC'[i]] = vals['ABC'[i]] == null ? null : (u === 'rad' ? vals['ABC'[i]] : vals['ABC'[i]] * DEGS); return o; }, {}));
    if (!d.ok || d.kind !== 'SSA') return '';
    var ix = d.angs[0], iy = d.sides[0] === ix ? d.sides[1] : d.sides[0], x = 'abc'[ix], y = 'abc'[iy], X = 'ABC'[ix];
    var Xr = u === 'rad' ? vals[X] : vals[X] * DEGS, h = vals[y] * Math.sin(Xr), sv = h / vals[x];
    return '<ol class="steps"><li>Law of sines: sin ' + 'ABC'[iy] + ' = ' + y + ' sin ' + X + ' / ' + x + ' = ' + L(vals[y]) + ' \u00d7 ' + Tri.fmt(Math.sin(Xr), 6) + ' / ' + L(vals[x]) + ' = ' + Tri.fmt(sv, 6) + '.</li><li>A sine cannot be above 1, so no angle ' + 'ABC'[iy] + ' exists and no triangle fits. Side ' + x + ' would need to be at least ' + L(h) + U() + '.</li></ol>';
  }

  /* ------------ the main run ------------ */
  function run() {
    dp = +$('tr-dp').value; u = st.unit; lu = $('tr-len').value;
    var rd = read();
    K.forEach(function (k) { var f = document.querySelector('.tr-f[data-k="' + k + '"]'); f.classList.remove('used'); $('tr-' + k + '-r').textContent = ''; });
    if (rd.err) { clearOut(); fail(rd.err, rd.bad); return; }
    var n = Object.keys(rd.vals).length;
    if (n === 0) { clearOut(); fail('', []); $('tr-cfg-hint').textContent = HINT[st.cfg]; return; }
    var inp = Object.assign({ angleUnit: u }, rd.vals), r = Tri.solve(inp);
    if (!r.ok) {
      clearOut(); var bad = []; var m = /^(Side|Angle) ([abcABC])/.exec(r.error); if (m) bad.push(m[2]);
      var emp = n < 3 && !/greater|less than/.test(r.error);
      fail(emp ? '' : r.error, bad); out.innerHTML = emp ? '<p class="note tr-status">' + esc(r.error) + '</p>' : '';
      if (r.none) { out.innerHTML = '<div class="card"><p class="tr-err">' + esc(r.error) + '</p></div>'; $('tr-steps').innerHTML = failSteps(rd.vals); $('tr-work-card').hidden = !$('tr-steps').innerHTML; }
      return;
    }
    fail('', []);
    r.given.sides.concat(r.given.angles).forEach(function (k) { var f = document.querySelector('.tr-f[data-k="' + k + '"]'); f.classList.add('used'); $('tr-' + k + '-r').textContent = 'given'; });
    var head = '<p class="tr-status">Case detected: <b>' + r.kind + '</b>, ' + NAMES[r.kind] + ' (' + r.given.sides.concat(r.given.angles).join(', ') + ').' + (r.solutions.length > 1 ? ' <b>' + r.solutions.length + ' triangles fit.</b>' : '') + '</p>';
    var notes = r.notes.map(function (t) { return '<div class="tr-note">' + esc(t) + '</div>'; }).join('');
    out.innerHTML = head + notes + r.solutions.map(function (s, i) { return renderSolution(s, i, r.solutions.length, r); }).join('');
    $('tr-steps').innerHTML = '<ol class="steps">' + stepsFor(r).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ol>'; $('tr-work-card').hidden = false;
    $('tr-dl-card').hidden = false; last = { r: r, inp: rd.vals, unit: u, lu: lu, dp: dp };
  }

  /* ------------ export ------------ */
  function rowsOf(l) {
    var r = l.r, o = [['Case', r.kind], ['Angle unit', l.unit === 'rad' ? 'radians' : 'degrees'], ['Length unit', l.lu || 'unitless']];
    var cols = r.solutions.length;
    var names = [['a', 'Side a'], ['b', 'Side b'], ['c', 'Side c']], ang = [['A', 'Angle A'], ['B', 'Angle B'], ['C', 'Angle C']];
    var add = function (label, f) { o.push([label].concat(r.solutions.map(f))); };
    names.forEach(function (x) { add(x[1], function (s) { return Tri.fmt(s[x[0]], 12); }); });
    ang.forEach(function (x) { add(x[1] + ' (' + (l.unit === 'rad' ? 'rad' : 'deg') + ')', function (s) { return Tri.fmt(Tri.fromRad(s[x[0]], l.unit), 12); }); });
    [['Area', 'area'], ['Perimeter', 'perimeter'], ['Semiperimeter', 'semi'], ['Height ha', 'ha'], ['Height hb', 'hb'], ['Height hc', 'hc'], ['Median ma', 'ma'], ['Median mb', 'mb'], ['Median mc', 'mc'], ['Bisector la', 'la'], ['Bisector lb', 'lb'], ['Bisector lc', 'lc'], ['Inradius', 'r'], ['Circumradius', 'R']].forEach(function (x) { add(x[0], function (s) { return Tri.fmt(s[x[1]], 12); }); });
    add('Classification', function (s) { return s.class.text; });
    return o;
  }
  function csvq(v) { v = String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  function expTxt(l) { return 'Elecmetric - Universal Triangle Solver\n' + rowsOf(l).map(function (r) { return r[0] + ': ' + r.slice(1).join(' | '); }).join('\n') + '\n'; }
  function expCsv(l) { return rowsOf(l).map(function (r) { return r.map(csvq).join(','); }).join('\n') + '\n'; }
  function expJson(l) { var o = { tool: 'Universal Triangle Solver', case: l.r.kind, angleUnit: l.unit, lengthUnit: l.lu || null, triangles: l.r.solutions.map(function (s) { var t = {}; ['a', 'b', 'c'].forEach(function (k) { t[k] = s[k]; }); ['A', 'B', 'C'].forEach(function (k) { t[k] = Tri.fromRad(s[k], l.unit); }); ['area', 'perimeter', 'semi', 'ha', 'hb', 'hc', 'ma', 'mb', 'mc', 'la', 'lb', 'lc', 'r', 'R'].forEach(function (k) { t[k] = s[k]; }); t.classification = s.class.text; return t; }) }; return JSON.stringify(o, null, 2) + '\n'; }
  function download(name, mime, text) { var a = document.createElement('a'), uu = URL.createObjectURL(new Blob([text], { type: mime })); a.href = uu; a.download = name; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(uu); }, 500); say('Downloaded ' + name); }
  function copy(t) { var d = function () { say('Copied'); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(d, d); else { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); d(); } }
  function saveHist() { try { localStorage.setItem(HKEY, JSON.stringify(hist)); } catch (e) {} }
  function drawHist() { $('tr-hist').innerHTML = hist.length ? hist.map(function (h, i) { return '<li><button type="button" class="chipb" data-h="' + i + '">' + esc(h.text) + '</button></li>'; }).join('') : '<li class="note">No saved calculations yet. Press Save to history.</li>'; $('tr-hclear').hidden = !hist.length; }
  function addHist() { if (!last) return; var s0 = last.r.solutions[0], t = last.r.kind + ': ' + ['a', 'b', 'c'].filter(function (k) { return last.inp[k] != null; }).map(function (k) { return k + ' ' + last.inp[k]; }).concat(['A', 'B', 'C'].filter(function (k) { return last.inp[k] != null; }).map(function (k) { return k + ' ' + last.inp[k] + (last.unit === 'deg' ? '\u00b0' : ' rad'); })).join(', ') + (last.r.solutions.length > 1 ? ' (2 triangles)' : ''); hist = hist.filter(function (h) { return h.text !== t; }); hist.unshift({ text: t, d: fields() }); hist = hist.slice(0, 10); saveHist(); drawHist(); say('Saved to history'); }

  $('tr').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.dl && last) { if (b.dataset.dl === 'txt') download('triangle-solution.txt', 'text/plain', expTxt(last)); if (b.dataset.dl === 'csv') download('triangle-solution.csv', 'text/csv', expCsv(last)); if (b.dataset.dl === 'json') download('triangle-solution.json', 'application/json', expJson(last)); return; }
    if (b.dataset.act === 'save') { addHist(); return; }
    if (b.dataset.act === 'copy' && last) { copy(expTxt(last)); return; }
    if (b.dataset.act === 'print') { window.print(); return; }
    if (b.dataset.act === 'hclear') { hist = []; saveHist(); drawHist(); return; }
    if (b.dataset.h !== undefined) { var h = hist[+b.dataset.h]; if (h) load(h.d); return; }
    if (b.dataset.ex) { load(JSON.parse(b.dataset.ex)); return; }
    if (b.dataset.act === 'reset') { load(DEF); $('tr-a').focus(); return; }
    if (b.dataset.act === 'clear') { K.forEach(function (k) { $('tr-' + k).value = ''; }); run(); $('tr-' + (SHOW[st.cfg] || K)[0]).focus(); }
  });
  K.forEach(function (k) { $('tr-' + k).addEventListener('input', run); });
  $('tr-len').addEventListener('change', run); $('tr-dp').addEventListener('change', run);
  load(DEF); drawHist();
})();
`;

/* ---------------------------------------------------------------- assemble from the shell ---------------------------------------------------------------- */
let h = shell;
const rep = (re, to, what) => { if (!re.test(h)) throw new Error('shell changed: ' + what); h = h.replace(re, () => to); };
rep(/<title>[^<]*<\/title>/, '<title>' + esc(TITLE) + '</title>', 'title');
rep(/<meta name="description" content="[^"]*">/, '<meta name="description" content="' + esc(DESC) + '">', 'description');
rep(/<meta property="og:title" content="[^"]*">/, '<meta property="og:title" content="' + esc(TITLE) + '">', 'og:title');
rep(/<meta property="og:description" content="[^"]*">/, '<meta property="og:description" content="' + esc(DESC) + '">', 'og:description');
rep(/<meta name="twitter:title" content="[^"]*">/, '<meta name="twitter:title" content="' + esc(TITLE) + '">', 'twitter:title');
rep(/<meta name="twitter:description" content="[^"]*">/, '<meta name="twitter:description" content="' + esc(DESC) + '">', 'twitter:description');
// replace the converter-specific style block (the one that starts with #ns .ns-card) with this page's
rep(/<style>#ns \.ns-card[\s\S]*?<\/style>/, '<style>' + CSS.replace(/\n/g, '') + '</style>', 'ns style');
// main content
rep(/<main class="w">[\s\S]*?<\/main>/, MAIN, 'main');
// scripts: drop the number-system engine and page script, and the converter-specific em-ux1 tab script; add the triangle engine and page script
rep(/<script>\/\* Elecmetric Universal Number System Converter[\s\S]*?<\/script>/, '<script>' + engine + '\n</script><script>' + PAGE_JS + '</script>', 'engine script');
rep(/<script id="em-ux1-js">[\s\S]*?<\/script>/, '', 'em-ux1 script');
const outDir = path.join(root, 'calculators', 'universal-triangle-solver');
fs.mkdirSync(outDir, { recursive: true });
h = require('./triangle_modes_patch.js')(h, 'universal-triangle-solver');
fs.writeFileSync(path.join(outDir, 'index.html'), h);
console.log('wrote ' + path.relative(root, path.join(outDir, 'index.html')) + ' (' + h.length + ' bytes)');
