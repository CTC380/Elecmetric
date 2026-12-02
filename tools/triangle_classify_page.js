/* Builds calculators/triangle-classification-calculator/index.html (Triangle Calculator, Mode 06: Triangle Classification & Special Triangles).
   Shell from calculators/bcd-converter/index.html; engine tools/triangle_engine.js inlined unchanged.  Run from the repository root:  node tools/triangle_classify_page.js */
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const T = require('./triangle_engine.js');
const shell = fs.readFileSync(path.join(root, 'calculators', 'bcd-converter', 'index.html'), 'utf8');
const engine = fs.readFileSync(path.join(__dirname, 'triangle_engine.js'), 'utf8');
const TITLE = 'Triangle Classification Calculator | Elecmetric';
const DESC = 'Classify a triangle by sides and by angles, check the triangle inequality, and spot special triangles such as 30-60-90 and 3-4-5, with tolerances shown.';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
let NV = 413; try { var cv = require('../tests/classify_vectors.json'); NV = cv.sides.length + cv.angles.length + cv.coords.length + cv.tol.length + cv.ineq.length; } catch (e) {}
const CSS = `#tr .ns-card{padding:16px 16px 18px}#tr .ns-l,#tr label.ns-l{display:block;font-weight:600;font-size:13px;margin:0 0 4px}#tr .ns-in,#tr .ns-sel{display:block;width:100%;box-sizing:border-box;font:500 18px/1.3 var(--mono);padding:10px 12px;min-height:48px;border-radius:8px;border:1px solid var(--line);background:var(--field);color:var(--ink)}#tr .ns-sel{font:500 15px var(--body)}#tr .ns-in:focus,#tr .ns-sel:focus{outline:2px solid var(--gold);outline-offset:1px}#tr .ns-in.bad{border-color:var(--err)}#tr .ns-msg{min-height:1.4em;margin:8px 0 4px;color:var(--err)}#tr .ns-act{display:flex;flex-wrap:wrap;gap:8px;margin:4px 0 10px;align-items:center}#tr .btn2,#tr .chipb{font:600 13px var(--body);color:var(--ink);background:var(--surface);border:1px solid var(--line);border-radius:6px;padding:8px 12px;min-height:38px;cursor:pointer}#tr .btn2:hover,#tr .chipb:hover{background:var(--field)}#tr .chipb{border-radius:999px;padding:5px 12px;min-height:32px;font-weight:500;margin:3px 4px 3px 0}#tr .btn2:focus-visible,#tr .chipb:focus-visible{outline:2px solid var(--gold);outline-offset:2px}#tr .ns-try{margin:12px 0 0;padding-top:10px;border-top:1px solid var(--line)}#tr .tr-grid{display:grid;gap:12px;grid-template-columns:repeat(4,1fr);margin:14px 0 4px}#tr .tr-f[hidden]{display:none}#tr .tr-role{display:block;font-size:12px;color:var(--muted);min-height:1.2em;margin-top:3px}#tr .tr-f.used .tr-role{color:var(--navy);font-weight:600}#tr .tr-f.used .ns-in{border-color:var(--navy)}#tr .tr-opts{display:grid;gap:12px;grid-template-columns:1.4fr 1fr 1fr;margin:14px 0 0;align-items:end}#tr .tr-opts .mseg button{flex:1 1 90px}#tr .tr-status{margin:10px 0 0;font-size:14px}#tr .tr-status b{font-family:var(--mono);color:var(--num)}#tr .tr-note{border-left:4px solid var(--gold);background:var(--gold-fill);padding:8px 12px;margin:10px 0;border-radius:0 6px 6px 0;font-size:14px}#tr .tr-sol{margin:14px 0}#tr .tr-sol h2{margin:0 0 4px}#tr .tr-cols{display:grid;gap:18px;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);align-items:start}#tr .tr-fig{background:var(--field);border:1px solid var(--line);border-radius:8px;padding:6px}#tr .tr-fig svg{display:block;width:100%;height:auto}#tr .tr-sum{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}#tr .tr-pill{border:1px solid var(--line);background:var(--field);border-radius:999px;padding:3px 12px;font-size:13px}#tr .tr-pill b{font-family:var(--mono);color:var(--num)}#tr .tr-pill.hi{border-color:var(--gold);background:var(--gold-fill)}#tr table.ns-t{margin:6px 0 10px}#tr table.ns-t th,#tr table.ns-t td{padding:6px 10px;text-align:left;font-size:14px}#tr table.ns-t td.v{font:600 15px var(--mono);color:var(--num);white-space:nowrap}#tr table.ns-t td.v small{display:block;font:500 11px var(--mono);color:var(--muted)}#tr table.ns-t td.g{font-size:12px;color:var(--muted)}#tr table.ns-t tr.giv td.v{background:var(--gold-fill)}#tr details.tr-more{border:1px solid var(--line);border-radius:8px;padding:0 12px;margin:8px 0;background:var(--surface)}#tr details.tr-more summary{cursor:pointer;padding:8px 0;font-weight:600;font-size:14px}#tr ol.steps{font:14px/1.55 var(--mono);padding-left:26px}#tr ol.steps li{overflow-wrap:anywhere;margin:0 0 4px}#tr h3{margin:14px 0 4px}#tr .nu-hist{list-style:none;margin:0 0 8px;padding:0}#tr .tr-err{color:var(--err);font-weight:600}.sr-only{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}code{font-family:var(--mono)}[hidden]{display:none!important}@media(max-width:820px){#tr .tr-cols{grid-template-columns:1fr}#tr .tr-opts{grid-template-columns:1fr 1fr}#tr .tr-opts>:first-child{grid-column:1/-1}}@media(max-width:820px){#tr .tr-grid{grid-template-columns:repeat(3,1fr)}}@media(max-width:560px){#tr .tr-grid{grid-template-columns:1fr 1fr}}#tr table.rt td.v{white-space:normal}#tr .tr-two{display:grid;gap:14px;grid-template-columns:1fr 1fr}@media(max-width:700px){#tr .tr-two{grid-template-columns:1fr}}@media print{header,.fb,#related,#faq,#system,#validation,#special,#example,#verification,#limits,.ns-try,.ns-act,.ns-card,.jump,footer,.totop,.crumbs{display:none!important}#tr #tr-in{display:none}}#tr .tr-grp[hidden]{display:none}#tr .tr-grp .tr-grid{grid-template-columns:repeat(3,1fr)}@media(max-width:560px){#tr .tr-grp .tr-grid{grid-template-columns:1fr 1fr}}#tr fieldset.tr-tog{display:flex;flex-wrap:wrap;gap:4px 18px;margin:14px 0 0;padding:8px 0 0;border:0;border-top:1px solid var(--line)}#tr fieldset.tr-tog legend{font-weight:600;font-size:13px;padding:0 6px 0 0}#tr .tr-tog label{display:flex;align-items:center;gap:6px;font-size:14px;min-height:34px;cursor:pointer}#tr .tr-tog input{width:18px;height:18px}#tr .tr-leg{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:12px;color:var(--muted);margin:6px 2px 0}#tr .tr-leg i{display:inline-block;width:14px;height:0;border-top:3px solid;vertical-align:middle;margin-right:5px}#tr table.ns-t.w4 td,#tr table.ns-t.w4 th{font-size:13px}#tr table.ns-t.w4 td.v{font-size:14px}#tr table.ns-t td.t{font-size:13px;white-space:normal;min-width:11em}#tr table.cls{width:100%;border-collapse:collapse}#tr table.cls th,#tr table.cls td{border:1px solid var(--line);padding:8px 6px;text-align:center;font-size:13px}#tr table.cls td.on{background:var(--gold-fill);border:2px solid var(--gold);font-weight:700;color:var(--ink)}#tr table.cls td.no{color:var(--muted);background:var(--field)}#tr .tr-ok{color:#1B7F4B;font-weight:700}#tr .tr-no{color:var(--err);font-weight:700}#tr ul.tr-sp{margin:6px 0 10px;padding-left:20px}#tr ul.tr-sp li{margin:4px 0}`;
const G = (id, label, kind) => `<div class="tr-f" data-k="${id}"><label for="tr-${id}" class="ns-l" id="tr-${id}-l">${label}</label><input id="tr-${id}" class="ns-in" type="text" inputmode="decimal" autocomplete="off" autocorrect="off" spellcheck="false" aria-describedby="tr-msg" placeholder="${kind || 'length'}"><span class="tr-role" id="tr-${id}-r"></span></div>`;
const GROUPS = {
  sides: G('ka', 'Side a') + G('kb', 'Side b') + G('kc', 'Side c'),
  any: G('a', 'Side a (opposite A)') + G('b', 'Side b (opposite B)') + G('c', 'Side c (opposite C)') + G('A', 'Angle A', 'angle') + G('B', 'Angle B', 'angle') + G('C', 'Angle C', 'angle'),
  angles: G('nA', 'Angle A', 'angle') + G('nB', 'Angle B', 'angle') + G('nC', 'Angle C (optional)', 'angle'),
  coords: G('x1', 'Vertex A: x', 'x') + G('y1', 'Vertex A: y', 'y') + '<div></div>' + G('x2', 'Vertex B: x', 'x') + G('y2', 'Vertex B: y', 'y') + '<div></div>' + G('x3', 'Vertex C: x', 'x') + G('y3', 'Vertex C: y', 'y')
};
const chip = (m, o, label) => `<button type="button" class="chipb" data-ex='${JSON.stringify(Object.assign({ m: m, unit: 'deg', st: '1e-9', at: '1e-9' }, o))}'>${label}</button>`;
const WIDGET = `<div id="tr"><section class="card ns-card" id="tr-in" aria-label="Triangle inputs">
<span class="ns-l" id="tr-cfg-l">What do you know?</span><div class="mseg" role="radiogroup" aria-labelledby="tr-cfg-l" id="tr-cfg"></div>
<p class="note" id="tr-cfg-hint"></p>
${Object.keys(GROUPS).map((m) => `<div class="tr-grp" data-m="${m}" hidden><div class="tr-grid">${GROUPS[m]}</div></div>`).join('')}
<div class="tr-opts"><div><label class="ns-l" for="tr-st">Treat sides as equal when within</label><select id="tr-st" class="ns-sel"><option value="1e-9" selected>Exact (1 part in 10\u2079)</option><option value="1e-4">0.01 %</option><option value="1e-3">0.1 %</option><option value="1e-2">1 %</option><option value="2e-2">2 %</option></select></div>
<div><label class="ns-l" for="tr-at">Treat an angle as 90\u00b0 when within</label><select id="tr-at" class="ns-sel"><option value="1e-9" selected>Exact (10\u207b\u2079 radian)</option><option value="0.01">0.01\u00b0</option><option value="0.1">0.1\u00b0</option><option value="0.5">0.5\u00b0</option><option value="1">1\u00b0</option></select></div>
<div><span class="ns-l" id="tr-unit-l">Angle unit</span><div class="mseg" role="radiogroup" aria-labelledby="tr-unit-l" id="tr-unit"></div></div></div>
<div class="tr-opts" style="grid-template-columns:1fr 1fr 1fr"><div><label class="ns-l" for="tr-dp">Decimal places</label><select id="tr-dp" class="ns-sel"><option value="2">2</option><option value="3">3</option><option value="4" selected>4</option><option value="6">6</option><option value="8">8</option><option value="10">10</option></select></div></div>
<p class="note ns-msg" id="tr-msg" role="status"></p>
<div class="ns-act"><button type="button" class="btn2" data-act="reset">Reset</button><button type="button" class="btn2" data-act="clear">Clear values</button></div>
<div class="ns-try" id="tr-try"><span class="ns-l">Try</span>
${chip('sides', { ka: '3', kb: '4', kc: '5' }, '3, 4, 5')}${chip('sides', { ka: '5', kb: '5', kc: '5' }, 'equilateral 5')}${chip('sides', { ka: '5', kb: '5', kc: '8' }, '5, 5, 8')}${chip('sides', { ka: '2', kb: '3', kc: '4' }, '2, 3, 4')}${chip('sides', { ka: '4', kb: '5', kc: '6' }, '4, 5, 6')}${chip('sides', { ka: '13', kb: '14', kc: '15' }, '13, 14, 15')}${chip('sides', { ka: '1', kb: '1', kc: '1.4142', at: '0.01' }, '1, 1, 1.4142 (0.01° tolerance)')}${chip('sides', { ka: '3', kb: '4', kc: '5.02', at: '1' }, 'measured 3, 4, 5.02 (1° tolerance)')}${chip('angles', { nA: '30', nB: '60' }, 'angles 30°, 60°')}${chip('angles', { nA: '36', nB: '72', nC: '72' }, 'golden 36°, 72°, 72°')}${chip('any', { a: '7', b: '9', C: '60' }, '7, 9, 60° (SAS)')}${chip('coords', { x1: '0', y1: '0', x2: '4', y2: '0', x3: '0', y3: '3' }, '(0,0) (4,0) (0,3)')}${chip('sides', { ka: '1', kb: '2', kc: '3' }, '1, 2, 3 (flat)')}${chip('sides', { ka: '1', kb: '2', kc: '4' }, '1, 2, 4 (invalid)')}</div>
<noscript><p class="note">This tool needs JavaScript. Nothing is sent anywhere.</p></noscript></section>
<div id="tr-out" aria-live="polite"></div>
<section class="card" id="tr-dl-card" hidden><div class="ns-act"><span class="ns-l">Export</span><button type="button" class="btn2" data-dl="txt">TXT</button><button type="button" class="btn2" data-dl="csv">CSV</button><button type="button" class="btn2" data-dl="json">JSON</button><button type="button" class="btn2" data-act="copy">Copy results</button><button type="button" class="btn2" data-act="print">Print report</button><button type="button" class="btn2" data-act="save">Save to history</button></div><p class="sr-only" id="tr-note" role="status" aria-live="polite"></p></section>
<section class="card" id="tr-work-card" hidden><h2>Working</h2><div id="tr-steps"></div></section>
<section class="card"><h2>History</h2><ul class="nu-hist" id="tr-hist"></ul><button type="button" class="btn2" id="tr-hclear" data-act="hclear" hidden>Clear history</button><p class="note">Kept only in this browser. Up to 10 calculations.</p></section></div>`;

const STATIC = `
<section id="system"><h2>Two classification systems</h2>
<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: the two systems"><table><thead><tr><th>By sides</th><th>Meaning</th><th>By angles</th><th>Meaning</th></tr></thead><tbody>
<tr><td>Equilateral</td><td>three equal sides</td><td>Acute</td><td>all angles below 90°</td></tr>
<tr><td>Isosceles</td><td>two equal sides (at least two, if equilateral counts)</td><td>Right</td><td>one angle exactly 90°</td></tr>
<tr><td>Scalene</td><td>three different sides</td><td>Obtuse</td><td>one angle above 90°</td></tr></tbody></table></div>
<p>The two systems are independent, so a triangle is named by both: scalene acute, isosceles right, scalene obtuse and so on. They are not alternatives. An equilateral triangle is also equiangular (all angles 60°), so it is acute, and no equilateral triangle can be right or obtuse. A right or obtuse triangle can be isosceles or scalene. The result shows a grid of all nine combinations with yours highlighted.</p>
<p>Definitions of "isosceles" differ: some texts say exactly two equal sides, others at least two. The calculator names an equilateral triangle Equilateral and also reports that it has at least two equal sides, so both readings are visible.</p></section>
<section id="special"><h2>Special triangles it recognises</h2>
<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: special triangles"><table><thead><tr><th>Shape</th><th>How it is recognised</th></tr></thead><tbody>
<tr><td>Equilateral</td><td>three equal sides, or three equal angles</td></tr>
<tr><td>Isosceles right (45°-45°-90°)</td><td>a right angle with the other two angles equal; sides 1 : 1 : √2</td></tr>
<tr><td>30°-60°-90°</td><td>angles 30°, 60°, 90°; sides 1 : √3 : 2</td></tr>
<tr><td>Pythagorean family (3-4-5, 5-12-13, 8-15-17, 7-24-25 and more)</td><td>a right triangle whose sides are in the ratio of a primitive Pythagorean triple with hypotenuse up to 500, so 6-8-10 and 0.3-0.4-0.5 count as 3-4-5</td></tr>
<tr><td>Kepler triangle</td><td>a right triangle with sides 1 : √φ : φ</td></tr>
<tr><td>Golden triangle (36°-72°-72°) and golden gnomon (36°-36°-108°)</td><td>the two isosceles shapes built from the golden ratio φ ≈ 1.618</td></tr>
<tr><td>Heronian triangle</td><td>integer sides and an integer area, such as 13-14-15</td></tr></tbody></table></div></section>
<section id="validation"><h2>Checks and tolerances</h2>
<ul><li><b>Triangle inequality.</b> Each side must be shorter than the other two added together. The result shows all three sums and margins. If one fails, no classification is given and the failing line is shown: a margin of zero (within 10<sup>-12</sup> of the longest side) means a flat triangle, a negative margin means the sides cannot meet.</li>
<li><b>Right-angle detection.</b> The largest angle is compared with 90°. By default it counts as right when it is within 10<sup>-9</sup> radian (about 6 × 10<sup>-8</sup> degrees), which absorbs floating-point rounding and nothing more. The result also shows the Pythagorean residual (a² + b² − c²) / c². For measured data you can widen this to 0.01°, 0.1°, 0.5° or 1°.</li>
<li><b>Equal sides.</b> Two sides are equal when they differ by no more than the chosen share of the longer one: 1 part in 10<sup>9</sup> by default, or 0.01 %, 0.1 %, 1 % or 2 %. With equal angles given, the opposite sides are equal.</li>
<li><b>Angles only.</b> Two angles fix the third. Three angles must total 180° within the tolerance. Side lengths are unknown, but equal angles mean equal opposite sides, so the side class is exact.</li>
<li>When a wider tolerance changes the answer, the result shows both: the class at your tolerance and the class at exact tolerance.</li></ul>
<p class="note">Acute and obtuse use the same angle tolerance: an angle counts as obtuse only if it exceeds 90° by more than the tolerance.</p></section>
<section id="example"><h2>Worked examples</h2>
<p><b>3, 4, 5.</b> Inequality: 3 + 4 = 7 > 5, 3 + 5 > 4, 4 + 5 > 3. All sides differ, so it is scalene. The longest side is 5 and 3² + 4² = 25 = 5², so the angle opposite it is exactly 90°: scalene right, in the 3-4-5 family, and Heronian (area 6).</p>
<p><b>5, 5, 8.</b> Two equal sides: isosceles. 5² + 5² = 50 < 64 = 8², so the largest angle is above 90°: isosceles obtuse.</p>
<p><b>1, 1, 1.4142.</b> At exact tolerance the angle opposite 1.4142 is 90.00 followed by a tiny excess, so it is obtuse. With a 0.01° tolerance it counts as right: isosceles right, the 45°-45°-90° shape.</p></section>
<section id="verification"><h2>How this page is checked</h2>
<p class="note">Engineering reference. The classifier is run against ${NV} reference cases. The side, angle and point cases are decided from exact integer arithmetic (right means a² + b² = c² exactly; obtuse and acute from the sign of a² + b² − c²) or from exact fractions for typed angles. The tolerance cases use 50-digit arithmetic and skip cases within half a percent of a tolerance boundary. That is a different route from the floating-point half-angle formulas used here. The same author wrote both, so this is not an independent review.</p></section>
<section id="limits"><h2>Limits of this calculator</h2>
<p>Special shapes are recognised only within the stated tolerances. Pythagorean families are checked up to a primitive hypotenuse of 500. With angles only the sides are unknown, so the Pythagorean, Kepler and Heronian tests (which need sides) are skipped. Results are for study and checking, not for certified measurement.</p></section>
<section id="faq"><h2>Questions</h2>
<h3>Can a triangle be both isosceles and right?</h3><p>Yes: the 45°-45°-90° triangle. The two classification systems are independent, so combinations such as isosceles right and scalene obtuse are normal.</p>
<h3>Is an equilateral triangle isosceles?</h3><p>Under the "at least two equal sides" definition yes. The calculator calls it Equilateral and also reports that it has at least two equal sides.</p>
<h3>Why does 1, 2, 3 give "degenerate"?</h3><p>The two shorter sides add up to exactly the longest, so the three points lie on one line and enclose no area.</p>
<h3>How do I classify a measured triangle?</h3><p>Measured lengths are never exact, so widen the tolerances: for example 1 % for equal sides and 1° for a right angle. The result tells you when the answer changes from the exact one.</p>
<h3>Can I classify with only angles?</h3><p>Yes. Two angles are enough; the third is 180° minus their sum.</p>
<h3>Is anything sent to a server?</h3><p>The calculator runs in your browser. This page also loads Google Tag Manager; data collected by tags depends on its configuration.</p></section>
<section id="related"><h2>Related Calculators and Tools</h2><p><a class="chip" href="../universal-triangle-solver/">Universal Triangle Solver</a><a class="chip" href="../right-triangle-solver/">Right Triangle Calculator</a><a class="chip" href="../triangle-area-perimeter-calculator/">Triangle Area &amp; Perimeter</a><a class="chip" href="../heights-medians-bisectors-calculator/">Heights, Medians &amp; Bisectors</a><a class="chip" href="../inradius-circumradius-calculator/">Inradius &amp; Circumradius</a><a class="chip" href="../triangle-calculator/">Triangle Calculator (three sides)</a><a class="chip" href="../pythagorean-theorem-calculator/">Pythagorean Theorem Calculator</a><a class="chip" href="../trig-functions/">Trigonometric Functions</a></p></section>`;

const MAIN = `<main class="w"><nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="../../">Home</a></li><li><a href="../../categories/mathematics/">Mathematics</a></li><li><a href="../../categories/mathematics/#geometry">Geometry</a></li><li><span aria-current="page">Triangle Classification</span></li></ol></nav><h1>Triangle Classification Calculator</h1><p class="lede">Classify a triangle by its sides and by its angles, check the triangle inequality, detect right angles with a stated tolerance, and spot special shapes such as 30-60-90, 45-45-90 and 3-4-5. The two systems are reported separately and combined, for example scalene right or isosceles obtuse. Calculate. Solve. Visualise.</p><nav class="jump" aria-label="On this page"><a class="chip" href="#system">Two systems</a><a class="chip" href="#special">Special triangles</a><a class="chip" href="#validation">Tolerances</a><a class="chip" href="#example">Examples</a><a class="chip" href="#faq">FAQ</a><a class="chip" href="#related">Related</a></nav>${WIDGET}${STATIC}</main>`;

const PAGE_JS = String.raw`
(function () {
  var $ = function (id) { return document.getElementById(id); }, Tri = window.Tri, DEGS = Tri.DEG;
  var M = [['sides', 'Three sides'], ['any', 'Any three values'], ['angles', 'Angles only'], ['coords', 'Three points']];
  var FIELDS = { sides: ['ka', 'kb', 'kc'], any: ['a', 'b', 'c', 'A', 'B', 'C'], angles: ['nA', 'nB', 'nC'], coords: ['x1', 'y1', 'x2', 'y2', 'x3', 'y3'] };
  var ALL = [].concat.apply([], Object.keys(FIELDS).map(function (m) { return FIELDS[m]; })), ANGF = { A: 1, B: 1, C: 1, nA: 1, nB: 1, nC: 1 };
  var HINT = { sides: 'Three sides. The triangle inequality is checked and shown even when it fails.', any: 'Fill any three of the six fields (at least one a side). Two different triangles are classified when SSA allows it.', angles: 'Two angles (the third follows) or three angles that total 180\u00b0. Side lengths stay unknown.', coords: 'Three corner points, taken as vertices A, B and C in order.' };
  var DEF = { m: 'sides', unit: 'deg', ka: '3', kb: '4', kc: '5', st: '1e-9', at: '1e-9', dp: '4' };
  var st = { m: 'sides', unit: 'deg' }, last = null, hist = [], HKEY = 'em-classify-history';
  try { hist = JSON.parse(localStorage.getItem(HKEY) || '[]'); if (!Array.isArray(hist)) hist = []; } catch (e) { hist = []; }
  var SIDES = ['Equilateral', 'Isosceles', 'Scalene'], ANGS = ['Acute', 'Right', 'Obtuse'];
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function say(t) { $('tr-note').textContent = t; }
  function seg(host, items, get, set) {
    host.innerHTML = '';
    items.forEach(function (it) { var b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'radio'); b.dataset.v = it[0]; b.textContent = it[1]; b.onclick = function () { set(it[0]); }; host.appendChild(b); });
    host.addEventListener('keydown', function (e) { var k = e.key, i = items.map(function (x) { return x[0]; }).indexOf(get()), n = k === 'ArrowRight' || k === 'ArrowDown' ? i + 1 : k === 'ArrowLeft' || k === 'ArrowUp' ? i - 1 : -1; if (n < 0) return; e.preventDefault(); n = (n + items.length) % items.length; set(items[n][0]); host.children[n].focus(); });
    return function mark() { [].forEach.call(host.children, function (b) { var on = b.dataset.v === get(); b.setAttribute('aria-checked', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1; }); };
  }
  var markM = seg($('tr-cfg'), M, function () { return st.m; }, function (v) { st.m = v; layout(); run(); });
  var markUnit = seg($('tr-unit'), [['deg', 'Degrees'], ['rad', 'Radians']], function () { return st.unit; }, function (v) { setUnit(v); });
  function setUnit(v) {
    if (v === st.unit) return;
    Object.keys(ANGF).forEach(function (k) { var el = $('tr-' + k), p = Tri.parseNum(el.value, st.unit === 'rad'); if (p.v !== undefined && !p.error) el.value = Tri.fmt(v === 'rad' ? p.v * DEGS : (st.unit === 'rad' ? p.v / DEGS : p.v), 10); });
    st.unit = v; markUnit(); run();
  }
  function layout() { [].forEach.call(document.querySelectorAll('.tr-grp'), function (g) { g.hidden = g.dataset.m !== st.m; }); $('tr-cfg-hint').textContent = HINT[st.m]; markM(); }
  function fields() { var d = { m: st.m, unit: st.unit, st: $('tr-st').value, at: $('tr-at').value, dp: $('tr-dp').value }; ALL.forEach(function (k) { d[k] = $('tr-' + k).value; }); return d; }
  function load(d) {
    d = Object.assign({ st: $('tr-st').value, at: $('tr-at').value, dp: $('tr-dp').value }, d);
    st.m = d.m || 'sides'; st.unit = d.unit || 'deg'; ALL.forEach(function (k) { $('tr-' + k).value = d[k] == null ? '' : d[k]; });
    $('tr-st').value = d.st; $('tr-at').value = d.at; $('tr-dp').value = d.dp; markUnit(); layout(); run();
  }
  var dp = 4, u = 'deg';
  function L(v) { return Tri.fmt(v, dp); }
  function ANG(v) { return Tri.fmt(Tri.fromRad(v, u), dp) + (u === 'deg' ? '\u00b0' : ' rad'); }
  var out = $('tr-out');
  function clearOut() { out.innerHTML = ''; $('tr-dl-card').hidden = true; $('tr-work-card').hidden = true; last = null; }
  function fail(msg, bad) { $('tr-msg').textContent = msg || ''; ALL.forEach(function (k) { var el = $('tr-' + k), b = !!(bad && bad.indexOf(k) >= 0); el.classList.toggle('bad', b); el.setAttribute('aria-invalid', String(b)); }); $('tr-work-card').hidden = true; $('tr-dl-card').hidden = true; last = null; }
  function read() {
    var vals = {}, bad = [], err = '';
    FIELDS[st.m].forEach(function (k) {
      var p = Tri.parseNum($('tr-' + k).value, !!ANGF[k] && u === 'rad');
      if (p.empty) return;
      if (p.error) { if (!err) err = k.replace(/^[nk]/, '') + ': ' + p.error; bad.push(k); return; }
      vals[k] = p.v;
    });
    return { vals: vals, bad: bad, err: err };
  }
  function toInput(v) {
    var tol = { sideTol: +$('tr-st').value, angTol: +$('tr-at').value * (+$('tr-at').value === 1e-9 ? 1 : DEGS) };
    if (st.m === 'sides') return Object.assign({ method: 'sides', a: v.ka, b: v.kb, c: v.kc }, tol);
    if (st.m === 'angles') return Object.assign({ method: 'angles', A: v.nA, B: v.nB, C: v.nC, angleUnit: u }, tol);
    if (st.m === 'coords') return Object.assign({ method: 'coords' }, v, tol);
    return Object.assign({ method: 'any', angleUnit: u }, v, tol);
  }
  function ineqTable(tb) {
    return '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: triangle inequality"><table class="ns-t w4"><thead><tr><th>Inequality</th><th>Sum</th><th>Longer side</th><th>Margin</th><th>Result</th></tr></thead><tbody>' + tb.rows.map(function (r) { return '<tr><td>' + esc(r.text) + '</td><td class="v">' + L(r.sum) + '</td><td class="v">' + L(r.other) + '</td><td class="v">' + L(r.margin) + '</td><td>' + (r.pass ? '<span class="tr-ok">holds</span>' : r.flat ? '<span class="tr-no">equal: flat</span>' : '<span class="tr-no">fails</span>') + '</td></tr>'; }).join('') + '</tbody></table></div>';
  }
  function gridTable(c) {
    var rows = SIDES.map(function (s) { return '<tr><th scope="row">' + s + '</th>' + ANGS.map(function (a) {
      var impossible = s === 'Equilateral' && a !== 'Acute', on = c.side === s && c.angle === a;
      return '<td class="' + (on ? 'on' : impossible ? 'no' : '') + '">' + (on ? 'this triangle' : impossible ? 'cannot exist' : s.toLowerCase() + ' ' + a.toLowerCase()) + '</td>'; }).join('') + '</tr>'; }).join('');
    return '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: the nine combinations"><table class="cls"><thead><tr><th></th>' + ANGS.map(function (a) { return '<th scope="col">' + a + '</th>'; }).join('') + '</tr></thead><tbody>' + rows + '</tbody></table></div>';
  }
  function tolText(c) { return (c.sideTol === 1e-9 ? 'exact (1 part in 10\u2079)' : Tri.fmt(c.sideTol * 100, 4) + ' %') + ' for sides, ' + (c.angTol === 1e-9 ? 'exact (10\u207b\u2079 radian)' : Tri.fmt(c.angTol / DEGS, 6) + '\u00b0') + ' for angles'; }
  function renderItem(it, i, n, r) {
    var t = it.tri, c = it.cls, title = n > 1 ? 'Triangle ' + (i + 1) + ' of ' + n : 'Classification', hasS = c.hasSides;
    var drawT = hasS ? t : Tri.analyse(Tri.fromAngles([t.A, t.B, t.C], 2, 1));
    var svg = Tri.svg(drawT, { unit: u, dp: Math.min(dp, 4), sideLabels: hasS, tickEqual: true, alt: 'Triangle drawn to scale: ' + c.text });
    var pills = '<div class="tr-sum"><span class="tr-pill">by sides <b>' + c.side + '</b></span><span class="tr-pill">by angles <b>' + c.angle + '</b></span><span class="tr-pill hi">combined <b>' + esc(c.text) + '</b></span>' + (c.equiangular ? '<span class="tr-pill">also <b>equiangular</b></span>' : '') + '<span class="tr-pill">at least two equal sides <b>' + (c.atLeastTwoEqual ? 'yes' : 'no') + '</b></span></div>';
    var diff = it.differs ? '<div class="tr-note">At your tolerance this triangle is <b>' + esc(c.text) + '</b>. At exact tolerance it is <b>' + esc(it.exact.text) + '</b>' + (it.exact.special.length !== c.special.length || it.exact.special.map(function (s) { return s.id; }).join() !== c.special.map(function (s) { return s.id; }).join() ? ' (the list of special shapes differs too)' : '') + '.</div>' : '';
    var rows = [];
    rows.push('<tr><td>Largest angle</td><td class="v">' + c.largest.label + ' = ' + ANG(c.largest.angle) + '</td><td class="t">deviation from 90\u00b0: ' + Tri.fmt(c.largest.dev / DEGS, 8) + '\u00b0 (' + Tri.fmt(c.largest.dev, 6) + ' rad); tolerance \u00b1' + (c.angTol === 1e-9 ? '10\u207b\u2079 rad' : Tri.fmt(c.angTol / DEGS, 6) + '\u00b0') + '</td></tr>');
    if (hasS) rows.push('<tr><td>Pythagorean residual</td><td class="v">' + Tri.fmt(c.pyth.residual, 6) + '</td><td class="t">(a\u00b2 + b\u00b2 \u2212 c\u00b2) / c\u00b2 using the two shorter sides and the longest; zero for a right triangle, positive for acute, negative for obtuse</td></tr>');
    rows.push('<tr><td>Equal sides</td><td class="v">' + (c.equalSidePairs.length ? c.equalSidePairs.join(', ') : 'none') + '</td><td class="t">' + (hasS ? 'sides a, b, c = ' + L(t.a) + ', ' + L(t.b) + ', ' + L(t.c) : 'from equal angles: ' + (c.equalAnglePairs.length ? c.equalAnglePairs.join(', ') : 'none')) + '; tolerance ' + (c.sideTol === 1e-9 ? '1 part in 10\u2079' : Tri.fmt(c.sideTol * 100, 4) + ' %') + '</td></tr>');
    rows.push('<tr><td>Angles</td><td class="v">' + ANG(t.A) + ', ' + ANG(t.B) + ', ' + ANG(t.C) + '</td><td class="t">A, B, C' + (c.equalAnglePairs.length ? '; equal: ' + c.equalAnglePairs.join(', ') : '') + '</td></tr>');
    var test = '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: the tests"><table class="ns-t w4"><thead><tr><th>Test</th><th>Value</th><th>Detail</th></tr></thead><tbody>' + rows.join('') + '</tbody></table></div>';
    var sp = c.special.length ? '<ul class="tr-sp">' + c.special.map(function (s) { return '<li><b>' + esc(s.name) + '</b>: ' + esc(s.why) + '</li>'; }).join('') + (c.triple ? '<li><b>Pythagorean triple ' + c.triple.text + '</b>' + (c.triple.primitive ? ', primitive' : ', a multiple of a smaller triple (\u00d7' + c.triple.factor + ')') + '</li>' : '') + '</ul>' : '<p class="note">No special shape recognised at this tolerance.</p>';
    return '<article class="card tr-sol"><h2>' + title + '</h2>' + pills + diff + '<div class="tr-cols"><div><div class="tr-fig">' + svg + '</div></div><div><h3>The nine combinations</h3>' + gridTable(c) + '<h3>Special triangles</h3>' + sp + '</div></div><h3>How it was decided</h3>' + test + (it.ineqShown || '') + '</article>';
  }
  function stepsFor(r) {
    var it = r.items[0], c = it.cls, t = it.tri, S = [], hasS = c.hasSides;
    if (hasS) {
      var tb = Tri.sidesTable(t.a, t.b, t.c); S.push('Triangle inequality: a + b = ' + L(t.a + t.b) + ' vs c = ' + L(t.c) + ', a + c = ' + L(t.a + t.c) + ' vs b = ' + L(t.b) + ', b + c = ' + L(t.b + t.c) + ' vs a = ' + L(t.a) + '. All three hold, so a triangle exists.');
      S.push('By sides: compare the sides within ' + (c.sideTol === 1e-9 ? '1 part in 10\u2079' : Tri.fmt(c.sideTol * 100, 4) + ' %') + '. Equal pairs: ' + (c.equalSidePairs.length ? c.equalSidePairs.join(', ') : 'none') + ', so the triangle is ' + c.side.toLowerCase() + '.');
      var s2 = [t.a, t.b, t.c].slice().sort(function (x, y) { return x - y; });
      S.push('By angles: the largest angle is opposite the longest side, ' + L(s2[2]) + '. cos = (' + L(s2[0]) + '\u00b2 + ' + L(s2[1]) + '\u00b2 \u2212 ' + L(s2[2]) + '\u00b2) / (2 \u00d7 ' + L(s2[0]) + ' \u00d7 ' + L(s2[1]) + ') = ' + Tri.fmt((s2[0] * s2[0] + s2[1] * s2[1] - s2[2] * s2[2]) / (2 * s2[0] * s2[1]), 8) + ', so the angle is ' + ANG(c.largest.angle) + ', which is ' + (c.angle === 'Right' ? 'within the tolerance of 90\u00b0' : c.angle === 'Acute' ? 'below 90\u00b0' : 'above 90\u00b0') + ': ' + c.angle.toLowerCase() + '.');
    } else {
      S.push('Angles: A = ' + ANG(t.A) + ', B = ' + ANG(t.B) + ', C = ' + ANG(t.C) + ' (total 180\u00b0). The largest is ' + ANG(c.largest.angle) + ': ' + c.angle.toLowerCase() + '.');
      S.push('Equal angles mean equal opposite sides: ' + (c.equalAnglePairs.length ? c.equalAnglePairs.join(', ') + ' equal' : 'no two angles equal') + ', so the triangle is ' + c.side.toLowerCase() + '.');
    }
    S.push('Combined: ' + c.text + (c.equiangular ? ' (equilateral, hence equiangular)' : '') + '.');
    S.push(c.special.length ? 'Special shapes: ' + c.special.map(function (s) { return s.name; }).join('; ') + '.' : 'No special shape recognised.');
    return S;
  }
  function run() {
    dp = +$('tr-dp').value; u = st.unit;
    var rd = read();
    ALL.forEach(function (k) { var f = document.querySelector('.tr-f[data-k="' + k + '"]'); if (f) { f.classList.remove('used'); $('tr-' + k + '-r').textContent = ''; } });
    if (rd.err) { clearOut(); fail(rd.err, rd.bad); return; }
    var n = Object.keys(rd.vals).length;
    if (n === 0) { clearOut(); fail('', []); return; }
    var r = Tri.solveClassify(toInput(rd.vals));
    if (!r.ok) {
      clearOut(); var soft = (st.m === 'sides' && /all three sides/.test(r.error)) || (st.m === 'any' && n < 3 && !/greater|less than/.test(r.error)) || (st.m === 'angles' && /at least two/.test(r.error)) || (st.m === 'coords' && /all six/.test(r.error));
      var bad = [], mm = /^(Side|Angle) ([abcABC])/.exec(r.error); if (mm && !soft) bad.push(st.m === 'sides' ? 'k' + mm[2] : st.m === 'angles' ? 'n' + mm[2] : mm[2]);
      fail(soft ? '' : (r.ineq ? '' : r.error), soft ? [] : bad);
      out.innerHTML = soft ? '<p class="note tr-status">' + esc(r.error) + '</p>' : r.ineq ? '<article class="card tr-sol"><h2>Not a triangle</h2><p class="tr-err">' + esc(r.error) + '</p>' + ineqTable(r.ineq) + '<p class="note">A triangle needs every line to hold. A margin of zero is a flat triangle; a negative margin means the sides cannot meet. No classification is given.</p></article>' : (r.error && !soft ? '' : '');
      if (r.ineq) { $('tr-steps').innerHTML = '<ol class="steps"><li>' + esc(r.error) + '</li></ol>'; $('tr-work-card').hidden = false; }
      return;
    }
    fail('', []);
    var used = FIELDS[st.m].filter(function (k) { return rd.vals[k] != null; }); if (st.m === 'coords') used = FIELDS.coords; used.forEach(function (k) { var f = document.querySelector('.tr-f[data-k="' + k + '"]'); if (f) { f.classList.add('used'); $('tr-' + k + '-r').textContent = 'given'; } });
    var head = '<p class="tr-status">' + (st.m === 'any' ? 'Case detected: <b>' + r.kind + '</b>. ' : '') + 'Tolerances: ' + tolText(r.items[0].cls) + '.' + (r.items.length > 1 ? ' <b>' + r.items.length + ' triangles fit.</b>' : '') + '</p>';
    r.items.forEach(function (it) { if (it.tri.a != null) { var tb = Tri.sidesTable(it.tri.a, it.tri.b, it.tri.c); it.ineqShown = '<h3>Triangle inequality</h3>' + ineqTable(tb); } });
    out.innerHTML = head + r.notes.map(function (t) { return '<div class="tr-note">' + esc(t) + '</div>'; }).join('') + r.items.map(function (it, i) { return renderItem(it, i, r.items.length, r); }).join('');
    $('tr-steps').innerHTML = '<ol class="steps">' + stepsFor(r).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ol>' + (r.items.length > 1 ? '<p class="note">Working shown for triangle 1; triangle 2 follows the same tests.</p>' : ''); $('tr-work-card').hidden = false;
    $('tr-dl-card').hidden = false; last = { r: r, inp: rd.vals, unit: u, dp: dp, m: st.m };
  }
  function rowsOf(l) {
    var o = [['Input', l.m], ['Angle unit', l.unit === 'rad' ? 'radians' : 'degrees'], ['Side tolerance', l.r.sideTol], ['Angle tolerance (rad)', l.r.angTol]];
    l.r.items.forEach(function (it, i) {
      var c = it.cls, t = it.tri, pf = l.r.items.length > 1 ? 'T' + (i + 1) + ' ' : '', f = function (v) { return Tri.fmt(v, 12); };
      o.push([pf + 'By sides', c.side], [pf + 'By angles', c.angle], [pf + 'Combined', c.text], [pf + 'Equiangular', c.equiangular ? 'yes' : 'no'], [pf + 'At least two equal sides', c.atLeastTwoEqual ? 'yes' : 'no']);
      if (c.hasSides) { o.push([pf + 'Side a', f(t.a)], [pf + 'Side b', f(t.b)], [pf + 'Side c', f(t.c)], [pf + 'Pythagorean residual', f(c.pyth.residual)]); }
      ['A', 'B', 'C'].forEach(function (k) { o.push([pf + 'Angle ' + k + ' (' + (l.unit === 'rad' ? 'rad' : 'deg') + ')', f(Tri.fromRad(t[k], l.unit))]); });
      o.push([pf + 'Special shapes', c.special.map(function (s) { return s.name; }).join('; ') || 'none'], [pf + 'Exact-tolerance class', it.exact.text]);
    });
    return o;
  }
  function csvq(v) { v = String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  function expTxt(l) { return 'Elecmetric - Triangle Classification\n' + rowsOf(l).map(function (r) { return r[0] + ': ' + r[1]; }).join('\n') + '\n'; }
  function expCsv(l) { return 'Field,Value\n' + rowsOf(l).map(function (r) { return csvq(r[0]) + ',' + csvq(r[1]); }).join('\n') + '\n'; }
  function expJson(l) { var o = { tool: 'Triangle Classification' }; rowsOf(l).forEach(function (r) { o[r[0]] = r[1]; }); return JSON.stringify(o, null, 2) + '\n'; }
  function download(name, mime, text) { var a = document.createElement('a'), uu = URL.createObjectURL(new Blob([text], { type: mime })); a.href = uu; a.download = name; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(uu); }, 500); say('Downloaded ' + name); }
  function copy(t) { var d = function () { say('Copied'); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(d, d); else { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); d(); } }
  function saveHist() { try { localStorage.setItem(HKEY, JSON.stringify(hist)); } catch (e) {} }
  function drawHist() { $('tr-hist').innerHTML = hist.length ? hist.map(function (h, i) { return '<li><button type="button" class="chipb" data-h="' + i + '">' + esc(h.text) + '</button></li>'; }).join('') : '<li class="note">No saved calculations yet. Press Save to history.</li>'; $('tr-hclear').hidden = !hist.length; }
  function addHist() { if (!last) return; var t = FIELDS[last.m].filter(function (k) { return last.inp[k] != null; }).map(function (k) { return k.replace(/^[nk]/, '') + ' ' + last.inp[k]; }).join(', ') + ' \u2192 ' + last.r.items[0].cls.text; hist = hist.filter(function (h) { return h.text !== t; }); hist.unshift({ text: t, d: fields() }); hist = hist.slice(0, 10); saveHist(); drawHist(); say('Saved to history'); }
  $('tr').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.dl && last) { if (b.dataset.dl === 'txt') download('triangle-classification.txt', 'text/plain', expTxt(last)); if (b.dataset.dl === 'csv') download('triangle-classification.csv', 'text/csv', expCsv(last)); if (b.dataset.dl === 'json') download('triangle-classification.json', 'application/json', expJson(last)); return; }
    if (b.dataset.act === 'save') { addHist(); return; } if (b.dataset.act === 'copy' && last) { copy(expTxt(last)); return; } if (b.dataset.act === 'print') { window.print(); return; }
    if (b.dataset.act === 'hclear') { hist = []; saveHist(); drawHist(); return; }
    if (b.dataset.h !== undefined) { var h = hist[+b.dataset.h]; if (h) load(h.d); return; }
    if (b.dataset.ex) { load(JSON.parse(b.dataset.ex)); return; }
    if (b.dataset.act === 'reset') { load(DEF); return; }
    if (b.dataset.act === 'clear') { ALL.forEach(function (k) { $('tr-' + k).value = ''; }); run(); $('tr-' + FIELDS[st.m][0]).focus(); }
  });
  ALL.forEach(function (k) { $('tr-' + k).addEventListener('input', run); });
  $('tr-st').addEventListener('change', run); $('tr-at').addEventListener('change', run); $('tr-dp').addEventListener('change', run);
  load(DEF); drawHist();
})();
`;

let h = shell;
const rep = (re, to, what) => { if (!re.test(h)) throw new Error('shell changed: ' + what); h = h.replace(re, () => to); };
rep(/<title>[^<]*<\/title>/, '<title>' + esc(TITLE) + '</title>', 'title');
rep(/<meta name="description" content="[^"]*">/, '<meta name="description" content="' + esc(DESC) + '">', 'description');
rep(/<meta property="og:title" content="[^"]*">/, '<meta property="og:title" content="' + esc(TITLE) + '">', 'og:title');
rep(/<meta property="og:description" content="[^"]*">/, '<meta property="og:description" content="' + esc(DESC) + '">', 'og:description');
rep(/<meta name="twitter:title" content="[^"]*">/, '<meta name="twitter:title" content="' + esc(TITLE) + '">', 'twitter:title');
rep(/<meta name="twitter:description" content="[^"]*">/, '<meta name="twitter:description" content="' + esc(DESC) + '">', 'twitter:description');
rep(/<style>#ns \.ns-card[\s\S]*?<\/style>/, '<style>' + CSS.replace(/\n/g, '') + '</style>', 'ns style');
rep(/<main class="w">[\s\S]*?<\/main>/, MAIN, 'main');
rep(/<script>\/\* Elecmetric Universal Number System Converter[\s\S]*?<\/script>/, '<script>' + engine + '\n</script><script>' + PAGE_JS + '</script>', 'engine script');
rep(/<script id="em-ux1-js">[\s\S]*?<\/script>/, '', 'em-ux1 script');
const outDir = path.join(root, 'calculators', 'triangle-classification-calculator');
fs.mkdirSync(outDir, { recursive: true });
h = require('./triangle_modes_patch.js')(h, 'triangle-classification-calculator');
fs.writeFileSync(path.join(outDir, 'index.html'), h);
console.log('wrote ' + path.relative(root, path.join(outDir, 'index.html')) + ' (' + h.length + ' bytes)');
