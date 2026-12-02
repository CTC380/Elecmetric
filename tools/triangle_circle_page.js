/* Builds calculators/inradius-circumradius-calculator/index.html (Triangle Calculator, Mode 05: Inradius & Circumradius Calculator).
   Shell from calculators/bcd-converter/index.html; engine tools/triangle_engine.js inlined unchanged.  Run from the repository root:  node tools/triangle_circle_page.js */
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const T = require('./triangle_engine.js');
const shell = fs.readFileSync(path.join(root, 'calculators', 'bcd-converter', 'index.html'), 'utf8');
const engine = fs.readFileSync(path.join(__dirname, 'triangle_engine.js'), 'utf8');
const TITLE = 'Inradius & Circumradius Calculator | Elecmetric';
const DESC = 'Find a triangle\u2019s inradius, circumradius, incenter and circumcenter with exact forms and both circles drawn. Also exradii and the nine-point circle.';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const f4 = (v) => T.fmt(v, 4);
const ex = T.solveCircles({ kind: 'any', a: 5, b: 6, c: 7 }).triangles[0], e345 = T.solveCircles({ kind: 'any', a: 3, b: 4, c: 5 }).triangles[0];
let NV = 95, NW = 245; try { NV = require('../tests/circle_vectors.json').rows.length; NW = require('../tests/triangle_vectors.json').solve.length; } catch (e) {}
const CSS = `#tr .ns-card{padding:16px 16px 18px}#tr .ns-l,#tr label.ns-l{display:block;font-weight:600;font-size:13px;margin:0 0 4px}#tr .ns-in,#tr .ns-sel{display:block;width:100%;box-sizing:border-box;font:500 18px/1.3 var(--mono);padding:10px 12px;min-height:48px;border-radius:8px;border:1px solid var(--line);background:var(--field);color:var(--ink)}#tr .ns-sel{font:500 15px var(--body)}#tr .ns-in:focus,#tr .ns-sel:focus{outline:2px solid var(--gold);outline-offset:1px}#tr .ns-in.bad{border-color:var(--err)}#tr .ns-msg{min-height:1.4em;margin:8px 0 4px;color:var(--err)}#tr .ns-act{display:flex;flex-wrap:wrap;gap:8px;margin:4px 0 10px;align-items:center}#tr .btn2,#tr .chipb{font:600 13px var(--body);color:var(--ink);background:var(--surface);border:1px solid var(--line);border-radius:6px;padding:8px 12px;min-height:38px;cursor:pointer}#tr .btn2:hover,#tr .chipb:hover{background:var(--field)}#tr .chipb{border-radius:999px;padding:5px 12px;min-height:32px;font-weight:500;margin:3px 4px 3px 0}#tr .btn2:focus-visible,#tr .chipb:focus-visible{outline:2px solid var(--gold);outline-offset:2px}#tr .ns-try{margin:12px 0 0;padding-top:10px;border-top:1px solid var(--line)}#tr .tr-grid{display:grid;gap:12px;grid-template-columns:repeat(4,1fr);margin:14px 0 4px}#tr .tr-f[hidden]{display:none}#tr .tr-role{display:block;font-size:12px;color:var(--muted);min-height:1.2em;margin-top:3px}#tr .tr-f.used .tr-role{color:var(--navy);font-weight:600}#tr .tr-f.used .ns-in{border-color:var(--navy)}#tr .tr-opts{display:grid;gap:12px;grid-template-columns:1.4fr 1fr 1fr;margin:14px 0 0;align-items:end}#tr .tr-opts .mseg button{flex:1 1 90px}#tr .tr-status{margin:10px 0 0;font-size:14px}#tr .tr-status b{font-family:var(--mono);color:var(--num)}#tr .tr-note{border-left:4px solid var(--gold);background:var(--gold-fill);padding:8px 12px;margin:10px 0;border-radius:0 6px 6px 0;font-size:14px}#tr .tr-sol{margin:14px 0}#tr .tr-sol h2{margin:0 0 4px}#tr .tr-cols{display:grid;gap:18px;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);align-items:start}#tr .tr-fig{background:var(--field);border:1px solid var(--line);border-radius:8px;padding:6px}#tr .tr-fig svg{display:block;width:100%;height:auto}#tr .tr-sum{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}#tr .tr-pill{border:1px solid var(--line);background:var(--field);border-radius:999px;padding:3px 12px;font-size:13px}#tr .tr-pill b{font-family:var(--mono);color:var(--num)}#tr .tr-pill.hi{border-color:var(--gold);background:var(--gold-fill)}#tr table.ns-t{margin:6px 0 10px}#tr table.ns-t th,#tr table.ns-t td{padding:6px 10px;text-align:left;font-size:14px}#tr table.ns-t td.v{font:600 15px var(--mono);color:var(--num);white-space:nowrap}#tr table.ns-t td.v small{display:block;font:500 11px var(--mono);color:var(--muted)}#tr table.ns-t td.g{font-size:12px;color:var(--muted)}#tr table.ns-t tr.giv td.v{background:var(--gold-fill)}#tr details.tr-more{border:1px solid var(--line);border-radius:8px;padding:0 12px;margin:8px 0;background:var(--surface)}#tr details.tr-more summary{cursor:pointer;padding:8px 0;font-weight:600;font-size:14px}#tr ol.steps{font:14px/1.55 var(--mono);padding-left:26px}#tr ol.steps li{overflow-wrap:anywhere;margin:0 0 4px}#tr h3{margin:14px 0 4px}#tr .nu-hist{list-style:none;margin:0 0 8px;padding:0}#tr .tr-err{color:var(--err);font-weight:600}.sr-only{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}code{font-family:var(--mono)}[hidden]{display:none!important}@media(max-width:820px){#tr .tr-cols{grid-template-columns:1fr}#tr .tr-opts{grid-template-columns:1fr 1fr}#tr .tr-opts>:first-child{grid-column:1/-1}}@media(max-width:820px){#tr .tr-grid{grid-template-columns:repeat(3,1fr)}}@media(max-width:560px){#tr .tr-grid{grid-template-columns:1fr 1fr}}#tr table.rt td.v{white-space:normal}#tr .tr-two{display:grid;gap:14px;grid-template-columns:1fr 1fr}@media(max-width:700px){#tr .tr-two{grid-template-columns:1fr}}@media print{header,.fb,#related,#faq,#formulas,#validation,#advanced,#example,#verification,#limits,.ns-try,.ns-act,.ns-card,.jump,footer,.totop,.crumbs{display:none!important}#tr #tr-in{display:none}}#tr .tr-grp[hidden]{display:none}#tr .tr-grp .tr-grid{grid-template-columns:repeat(3,1fr)}@media(max-width:560px){#tr .tr-grp .tr-grid{grid-template-columns:1fr 1fr}}#tr fieldset.tr-tog{display:flex;flex-wrap:wrap;gap:4px 18px;margin:14px 0 0;padding:8px 0 0;border:0;border-top:1px solid var(--line)}#tr fieldset.tr-tog legend{font-weight:600;font-size:13px;padding:0 6px 0 0}#tr .tr-tog label{display:flex;align-items:center;gap:6px;font-size:14px;min-height:34px;cursor:pointer}#tr .tr-tog input{width:18px;height:18px}#tr .tr-leg{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:12px;color:var(--muted);margin:6px 2px 0}#tr .tr-leg i{display:inline-block;width:14px;height:0;border-top:3px solid;vertical-align:middle;margin-right:5px}#tr table.ns-t.w4 td,#tr table.ns-t.w4 th{font-size:13px}#tr table.ns-t.w4 td.v{font-size:14px}#tr table.ns-t td.t{font-size:13px;white-space:normal;min-width:11em}`;
const G = (id, label, kind) => `<div class="tr-f" data-k="${id}"><label for="tr-${id}" class="ns-l" id="tr-${id}-l">${label}</label><input id="tr-${id}" class="ns-in" type="text" inputmode="decimal" autocomplete="off" autocorrect="off" spellcheck="false" aria-describedby="tr-msg" placeholder="${kind || 'length'}"><span class="tr-role" id="tr-${id}-r"></span></div>`;
const GROUPS = {
  any: G('a', 'Side a (opposite A)') + G('b', 'Side b (opposite B)') + G('c', 'Side c (opposite C)') + G('A', 'Angle A', 'angle') + G('B', 'Angle B', 'angle') + G('C', 'Angle C', 'angle'),
  coords: G('x1', 'Vertex A: x', 'x') + G('y1', 'Vertex A: y', 'y') + '<div></div>' + G('x2', 'Vertex B: x', 'x') + G('y2', 'Vertex B: y', 'y') + '<div></div>' + G('x3', 'Vertex C: x', 'x') + G('y3', 'Vertex C: y', 'y')
};
const chip = (m, o, label) => `<button type="button" class="chipb" data-ex='${JSON.stringify(Object.assign({ m: m, unit: 'deg' }, o))}'>${label}</button>`;
const TOG = [['inc', 'Incircle', 1], ['cir', 'Circumcircle', 1], ['rad', 'Radii and touch points', 1], ['cen', 'Centres', 1], ['nin', 'Nine-point circle', 0], ['exc', 'Excircles', 0], ['crd', 'Coordinates', 0]];
const WIDGET = `<div id="tr"><section class="card ns-card" id="tr-in" aria-label="Triangle inputs">
<span class="ns-l" id="tr-cfg-l">What do you know?</span><div class="mseg" role="radiogroup" aria-labelledby="tr-cfg-l" id="tr-cfg"></div>
<p class="note" id="tr-cfg-hint"></p>
${Object.keys(GROUPS).map((m) => `<div class="tr-grp" data-m="${m}" hidden><div class="tr-grid">${GROUPS[m]}</div></div>`).join('')}
<div class="tr-opts"><div><span class="ns-l" id="tr-unit-l">Angle unit</span><div class="mseg" role="radiogroup" aria-labelledby="tr-unit-l" id="tr-unit"></div></div>
<div><label class="ns-l" for="tr-len">Length unit</label><select id="tr-len" class="ns-sel"><option value="">Unitless</option><option value="mm">mm</option><option value="cm">cm</option><option value="m">m</option><option value="in">inches</option><option value="ft">feet</option></select></div>
<div><label class="ns-l" for="tr-dp">Decimal places</label><select id="tr-dp" class="ns-sel"><option value="2">2</option><option value="3">3</option><option value="4" selected>4</option><option value="6">6</option><option value="8">8</option><option value="10">10</option><option value="12">12</option></select></div></div>
<fieldset class="tr-tog"><legend>Show on the diagram</legend>${TOG.map((t) => `<label><input type="checkbox" data-tog="${t[0]}"${t[2] ? ' checked' : ''}> ${t[1]}</label>`).join('')}</fieldset>
<p class="note ns-msg" id="tr-msg" role="status"></p>
<div class="ns-act"><button type="button" class="btn2" data-act="reset">Reset</button><button type="button" class="btn2" data-act="clear">Clear values</button></div>
<div class="ns-try" id="tr-try"><span class="ns-l">Try</span>
${chip('any', { a: '3', b: '4', c: '5' }, '3, 4, 5 (right)')}${chip('any', { a: '5', b: '6', c: '7' }, '5, 6, 7')}${chip('any', { a: '13', b: '14', c: '15' }, '13, 14, 15')}${chip('any', { a: '5', b: '5', c: '5' }, 'equilateral 5')}${chip('any', { a: '2', b: '3', c: '4' }, '2, 3, 4 (obtuse)')}${chip('any', { a: '7', b: '9', C: '60' }, '7, 9, 60° (SAS)')}${chip('any', { a: '10', b: '12', A: '30' }, 'a 10, b 12, A 30° (two triangles)')}${chip('coords', { x1: '1', y1: '2', x2: '5', y2: '3', x3: '3', y3: '7' }, '(1,2) (5,3) (3,7)')}${chip('any', { a: '1', b: '2', c: '3' }, '1, 2, 3 (invalid)')}${chip('coords', { x1: '0', y1: '0', x2: '1', y2: '1', x3: '2', y3: '2' }, 'collinear points (invalid)')}</div>
<noscript><p class="note">This tool needs JavaScript. Nothing is sent anywhere.</p></noscript></section>
<div id="tr-out" aria-live="polite"></div>
<section class="card" id="tr-dl-card" hidden><div class="ns-act"><span class="ns-l">Export</span><button type="button" class="btn2" data-dl="txt">TXT</button><button type="button" class="btn2" data-dl="csv">CSV</button><button type="button" class="btn2" data-dl="json">JSON</button><button type="button" class="btn2" data-act="copy">Copy results</button><button type="button" class="btn2" data-act="print">Print report</button><button type="button" class="btn2" data-act="save">Save to history</button></div><p class="sr-only" id="tr-note" role="status" aria-live="polite"></p></section>
<section class="card" id="tr-work-card" hidden><h2>Working</h2><div id="tr-steps"></div></section>
<section class="card"><h2>History</h2><ul class="nu-hist" id="tr-hist"></ul><button type="button" class="btn2" id="tr-hclear" data-act="hclear" hidden>Clear history</button><p class="note">Kept only in this browser. Up to 10 calculations.</p></section></div>`;

const STATIC = `
<section id="formulas"><h2>Inradius and circumradius</h2>
<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: the two circles"><table><thead><tr><th>Circle</th><th>Radius</th><th>Centre</th><th>Special cases</th></tr></thead><tbody>
<tr><td>Inscribed circle (touches all three sides)</td><td>r = area / s, where s = (a + b + c) / 2</td><td>incenter I = (aA + bB + cC) / (a + b + c), where the angle bisectors meet</td><td>right triangle: r = (a + b − c) / 2</td></tr>
<tr><td>Circumscribed circle (through all three vertices)</td><td>R = abc / (4 × area) = a / (2 sin A)</td><td>circumcenter O, where the perpendicular bisectors of the sides meet</td><td>right triangle: R = c / 2, O at the midpoint of the hypotenuse</td></tr></tbody></table></div>
<p>The incircle touches each side at a point whose distance from a vertex is the tangent length: s − a from A, s − b from B and s − c from C. The calculator gives those touch points and lengths. Two checks are shown with every result: Euler's theorem says the distance between the incenter and circumcenter satisfies OI² = R (R − 2r), so R is never less than 2r, with equality only for an equilateral triangle; and the law of sines gives a = 2 R sin A.</p></section>
<section id="advanced"><h2>Advanced constructions</h2>
<p>Open the Advanced section of a result to see the three exradii and excenters, the nine-point circle, the Euler line and the identity checks.</p>
<ul><li><b>Exradii</b> r<sub>a</sub> = area / (s − a), and likewise r<sub>b</sub> and r<sub>c</sub>: the radius of the circle that touches side a from outside and the extensions of the other two sides. The excenter is the centre of that circle.</li>
<li><b>Nine-point circle</b>: passes through the midpoints of the three sides, the feet of the three altitudes and the midpoints between the orthocenter and each vertex. Its centre lies halfway between O and H, and its radius is R / 2.</li>
<li><b>Identities</b>: r = 4R sin(A/2) sin(B/2) sin(C/2), r<sub>a</sub> + r<sub>b</sub> + r<sub>c</sub> = 4R + r, and 1/r = 1/r<sub>a</sub> + 1/r<sub>b</sub> + 1/r<sub>c</sub>.</li></ul></section>
<section id="validation"><h2>What the calculator checks</h2>
<ul><li>Give three known values (at least one a side) or three corner points. The case (SSS, SAS, ASA, AAS or SSA) is detected for you; two different triangles are both shown when SSA allows it, each with its own circles.</li>
<li>Sides must be greater than zero and angles between 0° and 180°. Three sides must satisfy the triangle inequality; flat triangles are refused. Three points must be distinct and not on one line.</li>
<li>Exact forms (for example r = (2√6)/3) appear for integer or two-decimal sides. Other inputs show decimals only.</li>
<li>With values, the triangle is placed with B at (0, 0), C on the positive x-axis and A above it. With points, every coordinate is in your own frame.</li></ul>
<p class="note">Values are held unrounded and rounded only for display. The circumradius is evaluated as (a × b / (4 × area)) × c so very large or very small triangles do not overflow.</p></section>
<section id="example"><h2>Worked examples</h2>
<p><b>Sides 3, 4, 5.</b> Area = 6 and s = 6, so r = 6 / 6 = ${f4(e345.circ.r)}. R = (3 × 4 × 5) / (4 × 6) = ${f4(e345.circ.R)}, which is half the hypotenuse. The circumcenter is the midpoint of the hypotenuse, and OI = √(R (R − 2r)) = √(2.5 × 0.5) = ${f4(e345.circ.dOI)}.</p>
<p><b>Sides 5, 6, 7.</b> Area = 6√6 and s = 9, so r = 6√6 / 9 = (2√6)/3 = ${f4(ex.circ.r)}. R = 210 / (4 × 6√6) = (35√6)/24 = ${f4(ex.circ.R)}. The exradii are ${f4(ex.circ.ra)}, ${f4(ex.circ.rb)} and ${f4(ex.circ.rc)}.</p></section>
<section id="verification"><h2>How this page is checked</h2>
<p class="note">Engineering reference. For three-point input, ${NV} cases are compared with references that find the incenter and excenters by intersecting angle-bisector lines, the circumcenter by intersecting perpendicular bisectors, and take every radius as a distance, all in 50-digit arithmetic, without using A/s, abc/4A or s − a. For the any-three-values input, ${NW} triangles are checked for the defining geometry and the identities above (r from each side, R from each vertex, Euler's theorem, the exradius sums, tangent lengths adding to the sides). The exact radical forms are fuzzed against the decimals on 3,000 random integer triangles. The same author wrote both, so this is not an independent review.</p></section>
<section id="limits"><h2>Limits of this calculator</h2>
<p>All lengths share one unit and are not converted; the unit you pick only labels the results. Excircles can be very large for thin triangles, which shrinks the drawing when they are switched on. Results are for study and estimating.</p></section>
<section id="faq"><h2>Questions</h2>
<h3>What is the inradius?</h3><p>The radius of the largest circle that fits inside the triangle, touching all three sides. It equals the area divided by the semiperimeter.</p>
<h3>What is the circumradius?</h3><p>The radius of the circle through all three vertices: R = abc / (4 × area). For a right triangle it is half the hypotenuse.</p>
<h3>Can the circumcenter be outside the triangle?</h3><p>Yes, for an obtuse triangle. The incenter is always inside.</p>
<h3>Why is R always at least 2r?</h3><p>Euler's theorem gives OI² = R (R − 2r), and a square distance cannot be negative. Equality happens only when the triangle is equilateral and the two centres coincide.</p>
<h3>What are exradii?</h3><p>The radii of the three circles that touch one side and the extensions of the other two. They are shown in the Advanced section.</p>
<h3>Is anything sent to a server?</h3><p>The calculator runs in your browser. This page also loads Google Tag Manager; data collected by tags depends on its configuration.</p></section>
<section id="related"><h2>Related Calculators and Tools</h2><p><a class="chip" href="../universal-triangle-solver/">Universal Triangle Solver</a><a class="chip" href="../right-triangle-solver/">Right Triangle Calculator</a><a class="chip" href="../triangle-area-perimeter-calculator/">Triangle Area &amp; Perimeter</a><a class="chip" href="../heights-medians-bisectors-calculator/">Heights, Medians &amp; Bisectors</a><a class="chip" href="../circle-calculator/">Circle Calculator</a><a class="chip" href="../triangle-calculator/">Triangle Calculator (three sides)</a><a class="chip" href="../pythagorean-theorem-calculator/">Pythagorean Theorem Calculator</a><a class="chip" href="../trig-functions/">Trigonometric Functions</a></p></section>`;

const MAIN = `<main class="w"><nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="../../">Home</a></li><li><a href="../../categories/mathematics/">Mathematics</a></li><li><a href="../../categories/mathematics/#geometry">Geometry</a></li><li><span aria-current="page">Inradius &amp; Circumradius</span></li></ol></nav><h1>Inradius &amp; Circumradius Calculator</h1><p class="lede">Find the inradius and circumradius of a triangle, the incenter and circumcenter with coordinates, and exact and decimal results, with the inscribed and circumscribed circles drawn. Advanced constructions (exradii, excenters, the nine-point circle and the Euler line) are one click away. Calculate. Solve. Visualise.</p><nav class="jump" aria-label="On this page"><a class="chip" href="#formulas">Formulas</a><a class="chip" href="#advanced">Advanced</a><a class="chip" href="#validation">Validation</a><a class="chip" href="#example">Examples</a><a class="chip" href="#faq">FAQ</a><a class="chip" href="#related">Related</a></nav>${WIDGET}${STATIC}</main>`;

const PAGE_JS = String.raw`
(function () {
  var $ = function (id) { return document.getElementById(id); }, Tri = window.Tri, DEGS = Tri.DEG;
  var M = [['any', 'Any three values'], ['coords', 'Three points']];
  var FIELDS = { any: ['a', 'b', 'c', 'A', 'B', 'C'], coords: ['x1', 'y1', 'x2', 'y2', 'x3', 'y3'] };
  var ALL = FIELDS.any.concat(FIELDS.coords), ANGF = { A: 1, B: 1, C: 1 };
  var HINT = { any: 'Fill any three of the six fields (at least one a side). The case is detected for you. Two different triangles are shown when SSA allows it.', coords: 'Three corner points, taken as vertices A, B and C in order. Every result is given in your own coordinates.' };
  var NAMES = { SSS: 'three sides', SAS: 'two sides and the angle between them', ASA: 'two angles and the side between them', AAS: 'two angles and a side not between them', SSA: 'two sides and an angle opposite one of them' };
  var DEF = { m: 'any', unit: 'deg', a: '5', b: '6', c: '7', len: '', dp: '4' };
  var st = { m: 'any', unit: 'deg' }, last = null, hist = [], HKEY = 'em-circles-history';
  try { hist = JSON.parse(localStorage.getItem(HKEY) || '[]'); if (!Array.isArray(hist)) hist = []; } catch (e) { hist = []; }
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
    ['A', 'B', 'C'].forEach(function (k) { var el = $('tr-' + k), p = Tri.parseNum(el.value, st.unit === 'rad'); if (p.v !== undefined && !p.error) el.value = Tri.fmt(v === 'rad' ? p.v * DEGS : (st.unit === 'rad' ? p.v / DEGS : p.v), 10); });
    st.unit = v; markUnit(); run();
  }
  function layout() { [].forEach.call(document.querySelectorAll('.tr-grp'), function (g) { g.hidden = g.dataset.m !== st.m; }); $('tr-cfg-hint').textContent = HINT[st.m]; markM(); }
  function fields() { var d = { m: st.m, unit: st.unit, len: $('tr-len').value, dp: $('tr-dp').value }; ALL.forEach(function (k) { d[k] = $('tr-' + k).value; }); return d; }
  function load(d) {
    d = Object.assign({ len: $('tr-len').value, dp: $('tr-dp').value }, d);
    st.m = d.m || 'any'; st.unit = d.unit || 'deg'; ALL.forEach(function (k) { $('tr-' + k).value = d[k] == null ? '' : d[k]; });
    $('tr-len').value = d.len; $('tr-dp').value = d.dp; markUnit(); layout(); run();
  }
  var dp = 4, u = 'deg', lu = '';
  function L(v) { return Tri.fmt(v, dp); }
  function ANG(v) { return Tri.fmt(Tri.fromRad(v, u), dp) + (u === 'deg' ? '\u00b0' : ' rad'); }
  function PT(p) { return '(' + L(p[0]) + ', ' + L(p[1]) + ')'; }
  function U() { return lu ? ' ' + lu : ''; } function U2() { return lu ? ' ' + lu + '\u00b2' : ''; }
  var out = $('tr-out');
  function clearOut() { out.innerHTML = ''; $('tr-dl-card').hidden = true; $('tr-work-card').hidden = true; last = null; }
  function fail(msg, bad) { $('tr-msg').textContent = msg || ''; ALL.forEach(function (k) { var el = $('tr-' + k), b = !!(bad && bad.indexOf(k) >= 0); el.classList.toggle('bad', b); el.setAttribute('aria-invalid', String(b)); }); $('tr-work-card').hidden = true; $('tr-dl-card').hidden = true; last = null; }
  function read() {
    var vals = {}, bad = [], err = '';
    FIELDS[st.m].forEach(function (k) {
      var p = Tri.parseNum($('tr-' + k).value, !!ANGF[k] && u === 'rad');
      if (p.empty) return;
      if (p.error) { if (!err) err = (/[abc]/.test(k) ? 'Side ' : /[ABC]/.test(k) ? 'Angle ' : 'Coordinate ') + k + ': ' + p.error; bad.push(k); return; }
      vals[k] = p.v;
    });
    return { vals: vals, bad: bad, err: err };
  }
  function tog(k) { var el = document.querySelector('[data-tog="' + k + '"]'); return !!(el && el.checked); }
  function row(l, v, note) { return '<tr><td>' + l + '</td><td class="v">' + v + '</td><td class="t">' + (note || '') + '</td></tr>'; }
  function tab(head, rows, aria) { return '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ' + esc(aria || head) + '"><table class="ns-t w4"><thead><tr><th>' + head + '</th><th>Value</th><th>Note</th></tr></thead><tbody>' + rows.join('') + '</tbody></table></div>'; }
  function ex(c, k) { return c.exact && c.exact[k] ? 'exact ' + esc(c.exact[k]) + U() : ''; }
  function renderTri(r, i, n) {
    var t = r.tri, c = r.circ, e = r.euler, title = n > 1 ? 'Triangle ' + (i + 1) + ' of ' + n : 'Result';
    var svg = Tri.svg(t, { unit: u, dp: Math.min(dp, 4), lenUnit: lu, incircle: tog('inc'), circumcircle: tog('cir'), radii: tog('rad'), centres: tog('cen'), ninepoint: tog('nin'), excircles: tog('exc'), coords: tog('crd'), alt: 'Triangle with its inscribed and circumscribed circles drawn to scale' });
    var leg = [tog('inc') ? '<span><i style="border-color:#B34A00"></i>incircle (r)</span>' : '', tog('cir') ? '<span><i style="border-color:#0062DE;border-top-style:dashed"></i>circumcircle (R)</span>' : '', tog('rad') ? '<span>radii to the touch points and vertices</span>' : '', tog('nin') ? '<span><i style="border-color:#7A3E9D;border-top-style:dashed"></i>nine-point circle</span>' : '', tog('exc') ? '<span><i style="border-color:#1B7F4B;border-top-style:dotted"></i>excircles</span>' : '', tog('cen') ? '<span>G centroid, I incenter, O circumcenter, H orthocenter</span>' : ''].join('');
    var pills = '<div class="tr-sum"><span class="tr-pill hi"><b>' + esc(t.class.text) + '</b></span><span class="tr-pill">inradius r <b>' + L(c.r) + U() + '</b></span><span class="tr-pill">circumradius R <b>' + L(c.R) + U() + '</b></span><span class="tr-pill">R / 2r <b>' + L(c.ratio) + '</b></span></div>';
    var tp = c.touch, tl = function (k, a, b) { return tp[k].from[a] !== undefined ? '' : ''; };
    var inc = tab('Inscribed circle', [row('Inradius r', L(c.r) + U(), ex(c, 'r') || 'area / s'), row('Incenter I', PT(t.incenter), 'where the angle bisectors meet'), row('Incircle area', L(c.incircleArea) + U2(), L(c.incircleShare * 100) + ' % of the triangle'), row('Incircle circumference', L(c.incircleCirc) + U(), '2 \u03c0 r'),
      row('Touches side a at', PT(tp.a.pt), L(tp.a.from.B) + ' from B, ' + L(tp.a.from.C) + ' from C'), row('Touches side b at', PT(tp.b.pt), L(tp.b.from.A) + ' from A, ' + L(tp.b.from.C) + ' from C'), row('Touches side c at', PT(tp.c.pt), L(tp.c.from.A) + ' from A, ' + L(tp.c.from.B) + ' from B')], 'inscribed circle');
    var cir = tab('Circumscribed circle', [row('Circumradius R', L(c.R) + U(), ex(c, 'R') || 'abc / (4 \u00d7 area)'), row('Circumcenter O', PT(t.circumcenter), e.circumWhere), row('Circumcircle area', L(c.circumArea) + U2(), '\u03c0 R\u00b2'), row('Circumcircle circumference', L(c.circumCirc) + U(), '2 \u03c0 R'), row('Law of sines', L(2 * c.R) + U(), 'a / sin A = b / sin B = c / sin C = 2R')], 'circumscribed circle');
    var btw = tab('Between the circles', [row('Distance OI', L(c.dOI) + U(), 'between circumcenter and incenter'), row('Euler\u2019s theorem', L(c.dOIformula) + U(), '\u221a(R (R \u2212 2r)), equal to OI'), row('R / 2r', L(c.ratio), c.eulerEq ? 'equal to 1: the triangle is equilateral' : 'never below 1')], 'between the circles');
    var adv = '<details class="tr-more"><summary>Advanced: exradii, excenters, nine-point circle, Euler line</summary>' + tab('Excircles', [row('Exradius r<sub>a</sub>', L(c.ra) + U(), (ex(c, 'ra') ? ex(c, 'ra') + '; ' : '') + 'excenter ' + PT(c.excenters.A)), row('Exradius r<sub>b</sub>', L(c.rb) + U(), (ex(c, 'rb') ? ex(c, 'rb') + '; ' : '') + 'excenter ' + PT(c.excenters.B)), row('Exradius r<sub>c</sub>', L(c.rc) + U(), (ex(c, 'rc') ? ex(c, 'rc') + '; ' : '') + 'excenter ' + PT(c.excenters.C))], 'excircles') +
      tab('Nine-point circle', [row('Centre N', PT(c.nineC), 'midpoint of O and H'), row('Radius R / 2', L(c.nineR) + U(), ex(c, 'nine') || '')], 'nine-point circle') +
      tab('Euler line', e.coincide ? [row('Euler line', 'none', 'G, I, O and H coincide: the triangle is equilateral')] : [row('Centroid G', PT(t.centroid), ''), row('Orthocenter H', PT(t.orthocenter), e.orthoWhere), row('GO, GH, OH', L(e.dGO) + ', ' + L(e.dGH) + ', ' + L(e.dOH) + U(), 'GH = 2 \u00d7 GO')], 'Euler line') +
      tab('Identities', [row('4R sin(A/2) sin(B/2) sin(C/2)', L(c.id.rByAngles) + U(), 'equals r'), row('r<sub>a</sub> + r<sub>b</sub> + r<sub>c</sub>', L(c.id.exSum) + U(), 'equals 4R + r = ' + L(c.id.exSumFormula)), row('1/r<sub>a</sub> + 1/r<sub>b</sub> + 1/r<sub>c</sub>', L(c.id.recip), 'equals 1/r = ' + L(c.id.recipFormula))], 'identities') + '</details>';
    var sides = '<p class="note">a = ' + L(t.a) + U() + ', b = ' + L(t.b) + U() + ', c = ' + L(t.c) + U() + '; A = ' + ANG(t.A) + ', B = ' + ANG(t.B) + ', C = ' + ANG(t.C) + '; area = ' + L(t.area) + U2() + '.</p>';
    return '<article class="card tr-sol"><h2>' + title + '</h2>' + pills + sides + '<div class="tr-cols"><div><div class="tr-fig">' + svg + '</div><div class="tr-leg">' + leg + '</div></div><div>' + inc + cir + btw + '</div></div>' + adv + '</article>';
  }
  function stepsFor(r0) {
    var r = r0.triangles[0], t = r.tri, c = r.circ, S = [], sq = function (v) { return Tri.fmt(v * v, dp); };
    S.push('Area = ' + L(t.area) + U2() + ' (Heron: \u221a(s(s \u2212 a)(s \u2212 b)(s \u2212 c))). Semiperimeter s = (a + b + c) / 2 = ' + L(t.semi) + U() + '.');
    S.push('Inradius r = area / s = ' + L(t.area) + ' / ' + L(t.semi) + ' = ' + L(c.r) + U() + (c.exact ? ' (exact ' + c.exact.r + ')' : '') + '.');
    S.push('Circumradius R = abc / (4 \u00d7 area) = (' + L(t.a) + ' \u00d7 ' + L(t.b) + ' \u00d7 ' + L(t.c) + ') / (4 \u00d7 ' + L(t.area) + ') = ' + L(c.R) + U() + (c.exact ? ' (exact ' + c.exact.R + ')' : '') + '. Check by the law of sines: a / (2 sin A) = ' + L(t.a) + ' / (2 \u00d7 ' + Tri.fmt(Math.sin(t.A), 6) + ') = ' + L(t.a / (2 * Math.sin(t.A))) + U() + '.');
    S.push('Incenter I = (aA + bB + cC) / (a + b + c) = ' + PT(t.incenter) + '. Tangent lengths: s \u2212 a = ' + L(c.touch.tangent.A) + ' from A, s \u2212 b = ' + L(c.touch.tangent.B) + ' from B, s \u2212 c = ' + L(c.touch.tangent.C) + ' from C' + U() + '.');
    S.push('Circumcenter O = ' + PT(t.circumcenter) + ' (equidistant from the vertices; ' + r.euler.circumWhere + ').');
    S.push('Euler\u2019s theorem: OI\u00b2 = R (R \u2212 2r) = ' + L(c.R) + ' \u00d7 ' + L(c.R - 2 * c.r) + ' = ' + sq(c.dOI) + ', so OI = ' + L(c.dOIformula) + U() + ', which matches the distance ' + L(c.dOI) + ' between the two centres.');
    S.push('Exradii r\u2090 = area / (s \u2212 a) = ' + L(c.ra) + ', r_b = ' + L(c.rb) + ', r_c = ' + L(c.rc) + U() + '. Check: r\u2090 + r_b + r_c = ' + L(c.id.exSum) + ' = 4R + r = ' + L(c.id.exSumFormula) + '.');
    return S;
  }
  function run() {
    dp = +$('tr-dp').value; u = st.unit; lu = $('tr-len').value;
    var rd = read();
    ALL.forEach(function (k) { var f = document.querySelector('.tr-f[data-k="' + k + '"]'); if (f) { f.classList.remove('used'); $('tr-' + k + '-r').textContent = ''; } });
    if (rd.err) { clearOut(); fail(rd.err, rd.bad); return; }
    var n = Object.keys(rd.vals).length;
    if (n === 0) { clearOut(); fail('', []); return; }
    var inp = st.m === 'coords' ? Object.assign({ kind: 'coords' }, rd.vals) : Object.assign({ kind: 'any', angleUnit: u }, rd.vals);
    var r = Tri.solveCircles(inp);
    if (!r.ok) {
      clearOut(); var bad = [], mm = /^(Side|Angle) ([abcABC])/.exec(r.error); if (mm) bad.push(mm[2]);
      var soft = (st.m === 'any' && n < 3 && !/greater|less than/.test(r.error)) || (st.m === 'coords' && /all six/.test(r.error));
      fail(soft ? '' : r.error, soft ? [] : bad); out.innerHTML = soft ? '<p class="note tr-status">' + esc(r.error) + '</p>' : ''; return;
    }
    fail('', []);
    var used = st.m === 'any' ? Object.keys(rd.vals) : FIELDS.coords; used.forEach(function (k) { var f = document.querySelector('.tr-f[data-k="' + k + '"]'); if (f) { f.classList.add('used'); $('tr-' + k + '-r').textContent = 'given'; } });
    var head = '<p class="tr-status">' + (st.m === 'coords' ? 'Triangle from <b>three points</b>' + (r.ccw ? ' (counter-clockwise)' : ' (clockwise)') + '.' : 'Case detected: <b>' + r.kind + '</b>, ' + NAMES[r.kind] + '.' + (r.triangles.length > 1 ? ' <b>' + r.triangles.length + ' triangles fit.</b>' : '')) + '</p>';
    out.innerHTML = head + r.notes.map(function (t) { return '<div class="tr-note">' + esc(t) + '</div>'; }).join('') + r.triangles.map(function (t, i) { return renderTri(t, i, r.triangles.length); }).join('');
    $('tr-steps').innerHTML = '<ol class="steps">' + stepsFor(r).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ol>' + (r.triangles.length > 1 ? '<p class="note">Working shown for triangle 1; triangle 2 follows the same formulas.</p>' : ''); $('tr-work-card').hidden = false;
    $('tr-dl-card').hidden = false; last = { r: r, inp: rd.vals, unit: u, lu: lu, dp: dp, m: st.m };
  }
  function rowsOf(l) {
    var o = [['Input', l.m === 'coords' ? 'three points' : l.r.kind], ['Angle unit', l.unit === 'rad' ? 'radians' : 'degrees'], ['Length unit', l.lu || 'unitless']];
    l.r.triangles.forEach(function (x, i) {
      var t = x.tri, c = x.circ, pf = l.r.triangles.length > 1 ? 'T' + (i + 1) + ' ' : '', f = function (v) { return Tri.fmt(v, 12); };
      ['a', 'b', 'c'].forEach(function (k) { o.push([pf + 'Side ' + k, f(t[k])]); }); ['A', 'B', 'C'].forEach(function (k) { o.push([pf + 'Angle ' + k + ' (' + (l.unit === 'rad' ? 'rad' : 'deg') + ')', f(Tri.fromRad(t[k], l.unit))]); });
      o.push([pf + 'Area', f(t.area)], [pf + 'Inradius', f(c.r)], [pf + 'Circumradius', f(c.R)], [pf + 'R / 2r', f(c.ratio)], [pf + 'Incenter x', f(t.incenter[0])], [pf + 'Incenter y', f(t.incenter[1])], [pf + 'Circumcenter x', f(t.circumcenter[0])], [pf + 'Circumcenter y', f(t.circumcenter[1])], [pf + 'OI distance', f(c.dOI)]);
      if (c.exact) o.push([pf + 'Exact inradius', c.exact.r], [pf + 'Exact circumradius', c.exact.R]);
      ['a', 'b', 'c'].forEach(function (k) { o.push([pf + 'Touch point on ' + k + ' x', f(c.touch[k].pt[0])], [pf + 'Touch point on ' + k + ' y', f(c.touch[k].pt[1])]); });
      o.push([pf + 'Exradius a', f(c.ra)], [pf + 'Exradius b', f(c.rb)], [pf + 'Exradius c', f(c.rc)]); ['A', 'B', 'C'].forEach(function (k) { o.push([pf + 'Excenter ' + k + ' x', f(c.excenters[k][0])], [pf + 'Excenter ' + k + ' y', f(c.excenters[k][1])]); });
      o.push([pf + 'Nine-point centre x', f(c.nineC[0])], [pf + 'Nine-point centre y', f(c.nineC[1])], [pf + 'Nine-point radius', f(c.nineR)]);
    });
    return o;
  }
  function csvq(v) { v = String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  function expTxt(l) { return 'Elecmetric - Inradius & Circumradius Calculator\n' + rowsOf(l).map(function (r) { return r[0] + ': ' + r[1]; }).join('\n') + '\n'; }
  function expCsv(l) { return 'Field,Value\n' + rowsOf(l).map(function (r) { return csvq(r[0]) + ',' + csvq(r[1]); }).join('\n') + '\n'; }
  function expJson(l) { var o = { tool: 'Inradius & Circumradius Calculator' }; rowsOf(l).forEach(function (r) { o[r[0]] = r[1]; }); return JSON.stringify(o, null, 2) + '\n'; }
  function download(name, mime, text) { var a = document.createElement('a'), uu = URL.createObjectURL(new Blob([text], { type: mime })); a.href = uu; a.download = name; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(uu); }, 500); say('Downloaded ' + name); }
  function copy(t) { var d = function () { say('Copied'); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(d, d); else { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); d(); } }
  function saveHist() { try { localStorage.setItem(HKEY, JSON.stringify(hist)); } catch (e) {} }
  function drawHist() { $('tr-hist').innerHTML = hist.length ? hist.map(function (h, i) { return '<li><button type="button" class="chipb" data-h="' + i + '">' + esc(h.text) + '</button></li>'; }).join('') : '<li class="note">No saved calculations yet. Press Save to history.</li>'; $('tr-hclear').hidden = !hist.length; }
  function addHist() { if (!last) return; var t = (last.m === 'coords' ? 'Points: ' : last.r.kind + ': ') + FIELDS[last.m].filter(function (k) { return last.inp[k] != null; }).map(function (k) { return k + ' ' + last.inp[k]; }).join(', ') + ' \u2192 r ' + Tri.fmt(last.r.triangles[0].circ.r, 4) + ', R ' + Tri.fmt(last.r.triangles[0].circ.R, 4); hist = hist.filter(function (h) { return h.text !== t; }); hist.unshift({ text: t, d: fields() }); hist = hist.slice(0, 10); saveHist(); drawHist(); say('Saved to history'); }
  $('tr').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.dl && last) { if (b.dataset.dl === 'txt') download('inradius-circumradius.txt', 'text/plain', expTxt(last)); if (b.dataset.dl === 'csv') download('inradius-circumradius.csv', 'text/csv', expCsv(last)); if (b.dataset.dl === 'json') download('inradius-circumradius.json', 'application/json', expJson(last)); return; }
    if (b.dataset.act === 'save') { addHist(); return; } if (b.dataset.act === 'copy' && last) { copy(expTxt(last)); return; } if (b.dataset.act === 'print') { window.print(); return; }
    if (b.dataset.act === 'hclear') { hist = []; saveHist(); drawHist(); return; }
    if (b.dataset.h !== undefined) { var h = hist[+b.dataset.h]; if (h) load(h.d); return; }
    if (b.dataset.ex) { load(JSON.parse(b.dataset.ex)); return; }
    if (b.dataset.act === 'reset') { load(DEF); return; }
    if (b.dataset.act === 'clear') { ALL.forEach(function (k) { $('tr-' + k).value = ''; }); run(); $('tr-' + FIELDS[st.m][0]).focus(); }
  });
  ALL.forEach(function (k) { $('tr-' + k).addEventListener('input', run); });
  [].forEach.call(document.querySelectorAll('[data-tog]'), function (c) { c.addEventListener('change', run); });
  $('tr-len').addEventListener('change', run); $('tr-dp').addEventListener('change', run);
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
const outDir = path.join(root, 'calculators', 'inradius-circumradius-calculator');
fs.mkdirSync(outDir, { recursive: true });
h = require('./triangle_modes_patch.js')(h, 'inradius-circumradius-calculator');
fs.writeFileSync(path.join(outDir, 'index.html'), h);
console.log('wrote ' + path.relative(root, path.join(outDir, 'index.html')) + ' (' + h.length + ' bytes)');
