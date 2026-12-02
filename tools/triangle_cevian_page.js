/* Builds calculators/heights-medians-bisectors-calculator/index.html (Triangle Calculator, Mode 04: Heights, Medians & Angle Bisectors).
   Shell from calculators/bcd-converter/index.html; engine tools/triangle_engine.js inlined unchanged.  Run from the repository root:  node tools/triangle_cevian_page.js */
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const T = require('./triangle_engine.js');
const shell = fs.readFileSync(path.join(root, 'calculators', 'bcd-converter', 'index.html'), 'utf8');
const engine = fs.readFileSync(path.join(__dirname, 'triangle_engine.js'), 'utf8');
const TITLE = 'Heights, Medians & Angle Bisectors Calculator | Elecmetric';
const DESC = 'Find all three altitudes, medians and angle bisectors of a triangle, plus centroid, orthocenter, incenter and circumcenter, with a diagram.';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const f4 = (v) => T.fmt(v, 4);
const ex = T.solveCevians({ kind: 'any', a: 3, b: 4, c: 5 }).triangles[0], e2 = T.solveCevians({ kind: 'any', a: 5, b: 6, c: 7 }).triangles[0];
let NV = 94, NW = 245; try { NV = require('../tests/cevian_vectors.json').rows.length; NW = require('../tests/triangle_vectors.json').solve.length; } catch (e) {}
const CSS = `#tr .ns-card{padding:16px 16px 18px}#tr .ns-l,#tr label.ns-l{display:block;font-weight:600;font-size:13px;margin:0 0 4px}#tr .ns-in,#tr .ns-sel{display:block;width:100%;box-sizing:border-box;font:500 18px/1.3 var(--mono);padding:10px 12px;min-height:48px;border-radius:8px;border:1px solid var(--line);background:var(--field);color:var(--ink)}#tr .ns-sel{font:500 15px var(--body)}#tr .ns-in:focus,#tr .ns-sel:focus{outline:2px solid var(--gold);outline-offset:1px}#tr .ns-in.bad{border-color:var(--err)}#tr .ns-msg{min-height:1.4em;margin:8px 0 4px;color:var(--err)}#tr .ns-act{display:flex;flex-wrap:wrap;gap:8px;margin:4px 0 10px;align-items:center}#tr .btn2,#tr .chipb{font:600 13px var(--body);color:var(--ink);background:var(--surface);border:1px solid var(--line);border-radius:6px;padding:8px 12px;min-height:38px;cursor:pointer}#tr .btn2:hover,#tr .chipb:hover{background:var(--field)}#tr .chipb{border-radius:999px;padding:5px 12px;min-height:32px;font-weight:500;margin:3px 4px 3px 0}#tr .btn2:focus-visible,#tr .chipb:focus-visible{outline:2px solid var(--gold);outline-offset:2px}#tr .ns-try{margin:12px 0 0;padding-top:10px;border-top:1px solid var(--line)}#tr .tr-grid{display:grid;gap:12px;grid-template-columns:repeat(4,1fr);margin:14px 0 4px}#tr .tr-f[hidden]{display:none}#tr .tr-role{display:block;font-size:12px;color:var(--muted);min-height:1.2em;margin-top:3px}#tr .tr-f.used .tr-role{color:var(--navy);font-weight:600}#tr .tr-f.used .ns-in{border-color:var(--navy)}#tr .tr-opts{display:grid;gap:12px;grid-template-columns:1.4fr 1fr 1fr;margin:14px 0 0;align-items:end}#tr .tr-opts .mseg button{flex:1 1 90px}#tr .tr-status{margin:10px 0 0;font-size:14px}#tr .tr-status b{font-family:var(--mono);color:var(--num)}#tr .tr-note{border-left:4px solid var(--gold);background:var(--gold-fill);padding:8px 12px;margin:10px 0;border-radius:0 6px 6px 0;font-size:14px}#tr .tr-sol{margin:14px 0}#tr .tr-sol h2{margin:0 0 4px}#tr .tr-cols{display:grid;gap:18px;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);align-items:start}#tr .tr-fig{background:var(--field);border:1px solid var(--line);border-radius:8px;padding:6px}#tr .tr-fig svg{display:block;width:100%;height:auto}#tr .tr-sum{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}#tr .tr-pill{border:1px solid var(--line);background:var(--field);border-radius:999px;padding:3px 12px;font-size:13px}#tr .tr-pill b{font-family:var(--mono);color:var(--num)}#tr .tr-pill.hi{border-color:var(--gold);background:var(--gold-fill)}#tr table.ns-t{margin:6px 0 10px}#tr table.ns-t th,#tr table.ns-t td{padding:6px 10px;text-align:left;font-size:14px}#tr table.ns-t td.v{font:600 15px var(--mono);color:var(--num);white-space:nowrap}#tr table.ns-t td.v small{display:block;font:500 11px var(--mono);color:var(--muted)}#tr table.ns-t td.g{font-size:12px;color:var(--muted)}#tr table.ns-t tr.giv td.v{background:var(--gold-fill)}#tr details.tr-more{border:1px solid var(--line);border-radius:8px;padding:0 12px;margin:8px 0;background:var(--surface)}#tr details.tr-more summary{cursor:pointer;padding:8px 0;font-weight:600;font-size:14px}#tr ol.steps{font:14px/1.55 var(--mono);padding-left:26px}#tr ol.steps li{overflow-wrap:anywhere;margin:0 0 4px}#tr h3{margin:14px 0 4px}#tr .nu-hist{list-style:none;margin:0 0 8px;padding:0}#tr .tr-err{color:var(--err);font-weight:600}.sr-only{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}code{font-family:var(--mono)}[hidden]{display:none!important}@media(max-width:820px){#tr .tr-cols{grid-template-columns:1fr}#tr .tr-opts{grid-template-columns:1fr 1fr}#tr .tr-opts>:first-child{grid-column:1/-1}}@media(max-width:820px){#tr .tr-grid{grid-template-columns:repeat(3,1fr)}}@media(max-width:560px){#tr .tr-grid{grid-template-columns:1fr 1fr}}#tr table.rt td.v{white-space:normal}#tr .tr-two{display:grid;gap:14px;grid-template-columns:1fr 1fr}@media(max-width:700px){#tr .tr-two{grid-template-columns:1fr}}@media print{header,.fb,#related,#faq,#methods,#validation,#centres,#example,#verification,#limits,.ns-try,.ns-act,.ns-card,.jump,footer,.totop,.crumbs{display:none!important}#tr #tr-in{display:none}}#tr .tr-grp[hidden]{display:none}#tr .tr-grp .tr-grid{grid-template-columns:repeat(3,1fr)}@media(max-width:560px){#tr .tr-grp .tr-grid{grid-template-columns:1fr 1fr}}#tr fieldset.tr-tog{display:flex;flex-wrap:wrap;gap:4px 18px;margin:14px 0 0;padding:8px 0 0;border:0;border-top:1px solid var(--line)}#tr fieldset.tr-tog legend{font-weight:600;font-size:13px;padding:0 6px 0 0}#tr .tr-tog label{display:flex;align-items:center;gap:6px;font-size:14px;min-height:34px;cursor:pointer}#tr .tr-tog input{width:18px;height:18px}#tr .tr-leg{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:12px;color:var(--muted);margin:6px 2px 0}#tr .tr-leg i{display:inline-block;width:14px;height:0;border-top:3px solid;vertical-align:middle;margin-right:5px}#tr table.ns-t.w4 td,#tr table.ns-t.w4 th{font-size:13px}#tr table.ns-t.w4 td.v{font-size:14px}#tr table.ns-t td.t{font-size:13px;white-space:normal;min-width:11em}`;
const G = (id, label, kind) => `<div class="tr-f" data-k="${id}"><label for="tr-${id}" class="ns-l" id="tr-${id}-l">${label}</label><input id="tr-${id}" class="ns-in" type="text" inputmode="decimal" autocomplete="off" autocorrect="off" spellcheck="false" aria-describedby="tr-msg" placeholder="${kind || 'length'}"><span class="tr-role" id="tr-${id}-r"></span></div>`;
const GROUPS = {
  any: G('a', 'Side a (opposite A)') + G('b', 'Side b (opposite B)') + G('c', 'Side c (opposite C)') + G('A', 'Angle A', 'angle') + G('B', 'Angle B', 'angle') + G('C', 'Angle C', 'angle'),
  coords: G('x1', 'Vertex A: x', 'x') + G('y1', 'Vertex A: y', 'y') + '<div></div>' + G('x2', 'Vertex B: x', 'x') + G('y2', 'Vertex B: y', 'y') + '<div></div>' + G('x3', 'Vertex C: x', 'x') + G('y3', 'Vertex C: y', 'y')
};
const chip = (m, o, label) => `<button type="button" class="chipb" data-ex='${JSON.stringify(Object.assign({ m: m, unit: 'deg' }, o))}'>${label}</button>`;
const TOG = [['alt', 'Altitudes', 1], ['med', 'Medians', 1], ['bis', 'Angle bisectors', 1], ['cen', 'Centres', 1], ['inc', 'Incircle', 0], ['cir', 'Circumcircle', 0], ['crd', 'Coordinates', 0]];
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
${chip('any', { a: '3', b: '4', c: '5' }, '3, 4, 5 (right)')}${chip('any', { a: '5', b: '6', c: '7' }, '5, 6, 7 (acute)')}${chip('any', { a: '5', b: '5', c: '5' }, 'equilateral 5')}${chip('any', { a: '2', b: '3', c: '4' }, '2, 3, 4 (obtuse)')}${chip('any', { a: '7', b: '9', C: '60' }, '7, 9, 60° (SAS)')}${chip('any', { a: '10', b: '12', A: '30' }, 'a 10, b 12, A 30° (two triangles)')}${chip('coords', { x1: '1', y1: '2', x2: '5', y2: '3', x3: '3', y3: '7' }, '(1,2) (5,3) (3,7)')}${chip('coords', { x1: '0', y1: '0', x2: '4', y2: '0', x3: '0', y3: '3' }, '(0,0) (4,0) (0,3)')}${chip('any', { a: '1', b: '2', c: '3' }, '1, 2, 3 (invalid)')}${chip('coords', { x1: '0', y1: '0', x2: '1', y2: '1', x3: '2', y3: '2' }, 'collinear points (invalid)')}</div>
<noscript><p class="note">This tool needs JavaScript. Nothing is sent anywhere.</p></noscript></section>
<div id="tr-out" aria-live="polite"></div>
<section class="card" id="tr-dl-card" hidden><div class="ns-act"><span class="ns-l">Export</span><button type="button" class="btn2" data-dl="txt">TXT</button><button type="button" class="btn2" data-dl="csv">CSV</button><button type="button" class="btn2" data-dl="json">JSON</button><button type="button" class="btn2" data-act="copy">Copy results</button><button type="button" class="btn2" data-act="print">Print report</button><button type="button" class="btn2" data-act="save">Save to history</button></div><p class="sr-only" id="tr-note" role="status" aria-live="polite"></p></section>
<section class="card" id="tr-work-card" hidden><h2>Working</h2><div id="tr-steps"></div></section>
<section class="card"><h2>History</h2><ul class="nu-hist" id="tr-hist"></ul><button type="button" class="btn2" id="tr-hclear" data-act="hclear" hidden>Clear history</button><p class="note">Kept only in this browser. Up to 10 calculations.</p></section></div>`;

const STATIC = `
<section id="methods"><h2>What each line is</h2>
<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: altitude, median and bisector"><table><thead><tr><th>Line</th><th>Definition</th><th>Formula</th><th>Meets at</th></tr></thead><tbody>
<tr><td>Altitude (height)</td><td>from a vertex, perpendicular to the opposite side or its extension</td><td>h<sub>a</sub> = 2 × area / a</td><td>orthocenter H</td></tr>
<tr><td>Median</td><td>from a vertex to the midpoint of the opposite side</td><td>m<sub>a</sub> = ½ √(2b² + 2c² − a²)</td><td>centroid G</td></tr>
<tr><td>Angle bisector</td><td>from a vertex, halving its angle, to the opposite side</td><td>l<sub>a</sub> = √(b c ((b + c)² − a²)) / (b + c)</td><td>incenter I</td></tr></tbody></table></div>
<p>Each formula has a twin for the other two vertices with the letters rotated. The calculator also finds where each line meets the opposite side and how it splits that side: a median splits it in half, an angle bisector splits it in the ratio of the two adjacent sides (b : c for the bisector from A), and an altitude splits it into the projections of the adjacent sides.</p></section>
<section id="centres"><h2>The four centres</h2>
<ul><li><b>Centroid G</b>: the mean of the three vertices, where the medians cross. It sits two thirds of the way along each median from the vertex, and it is always inside the triangle.</li>
<li><b>Orthocenter H</b>: where the altitudes (or their extensions) cross. It is inside an acute triangle, at the right-angle vertex of a right triangle and outside an obtuse one.</li>
<li><b>Incenter I</b>: where the angle bisectors cross, the centre of the inscribed circle, always inside. I = (aA + bB + cC) / (a + b + c).</li>
<li><b>Circumcenter O</b>: where the perpendicular bisectors of the sides cross, the centre of the circle through all three vertices. It is inside an acute triangle, at the midpoint of the hypotenuse of a right one and outside an obtuse one.</li></ul>
<p>G, O and H always lie on one straight line, the Euler line, with GH = 2 × GO. For an equilateral triangle all four centres coincide. The nine-point centre, halfway between O and H, is also shown.</p></section>
<section id="validation"><h2>What the calculator checks</h2>
<ul><li>Give three known values (at least one a side) or three corner points. The case (SSS, SAS, ASA, AAS or SSA) is detected for you; two different triangles are both shown when SSA allows it.</li>
<li>Sides must be greater than zero and angles between 0° and 180°. Three sides must satisfy the triangle inequality; flat triangles are refused.</li>
<li>Points must be three distinct points not on one straight line.</li>
<li>With values, the triangle is placed with B at (0, 0), C on the positive x-axis and A above it. With points, every coordinate is reported in your own frame.</li></ul>
<p class="note">Values are held unrounded and rounded only for display. A negative distance in the "splits side" column means the foot of an altitude lies beyond that vertex, on the extension of the side.</p></section>
<section id="example"><h2>Worked example: 3, 4, 5</h2>
<ol class="steps"><li>Area = 6. Heights: h<sub>a</sub> = 2 × 6 / 3 = ${f4(ex.cev.alt.A.len)}, h<sub>b</sub> = 2 × 6 / 4 = ${f4(ex.cev.alt.B.len)}, h<sub>c</sub> = 2 × 6 / 5 = ${f4(ex.cev.alt.C.len)}.</li>
<li>Medians: m<sub>c</sub> = ½ √(2 × 9 + 2 × 16 − 25) = ${f4(ex.cev.med.C.len)} (half the hypotenuse), m<sub>a</sub> = ${f4(ex.cev.med.A.len)}, m<sub>b</sub> = ${f4(ex.cev.med.B.len)}.</li>
<li>Angle bisector from the right angle: l<sub>c</sub> = ${f4(ex.cev.bis.C.len)}.</li>
<li>Centres (B at the origin, C at (3, 0), A at (${f4(ex.tri.pts.A[0])}, ${f4(ex.tri.pts.A[1])})): the right angle is at C, so the orthocenter is at C and the circumcenter is at the midpoint of the hypotenuse, (${f4(ex.tri.circumcenter[0])}, ${f4(ex.tri.circumcenter[1])}).</li></ol></section>
<section id="verification"><h2>How this page is checked</h2>
<p class="note">Engineering reference. For three-point input, ${NV} cases are compared with references that find feet by projection, bisector feet by intersecting the angle-bisector ray with the opposite side, and the centres by solving two linear equations, all in 50-digit arithmetic. For the any-three-values input, ${NW} triangles are checked for the defining geometry itself: each foot lies on its side, each altitude is perpendicular, each bisector halves its angle, G divides every median 2 : 1, O is equidistant from the vertices, I is equidistant from the sides, H lies on every altitude, and G, O and H are collinear with GH = 2 GO. The same author wrote both, so this is not an independent review.</p></section>
<section id="limits"><h2>Limits of this calculator</h2>
<p>All lengths share one unit and are not converted; the unit you pick only labels the results. Coordinates of the centres are exact to display precision, not exact radicals. Results are for study and estimating.</p></section>
<section id="faq"><h2>Questions</h2>
<h3>What is the difference between a median, an altitude and an angle bisector?</h3><p>A median goes to the midpoint of the opposite side, an altitude meets it at a right angle, and an angle bisector splits the vertex angle in two. They coincide only in special triangles, such as the lines from the apex of an isosceles triangle.</p>
<h3>Why is an altitude sometimes outside the triangle?</h3><p>In an obtuse triangle the altitudes from the two acute vertices meet the opposite side's extension, not the side itself. The result says when a foot lies beyond a vertex.</p>
<h3>Where do the three medians meet?</h3><p>At the centroid, two thirds of the way from each vertex to the opposite midpoint.</p>
<h3>Can I enter coordinates?</h3><p>Yes. Choose Three points and type the corner points; all centres and feet are given in the same coordinate frame.</p>
<h3>What is the Euler line?</h3><p>The straight line through the centroid, circumcenter and orthocenter. The centroid lies one third of the way from the circumcenter to the orthocenter.</p>
<h3>Is anything sent to a server?</h3><p>The calculator runs in your browser. This page also loads Google Tag Manager; data collected by tags depends on its configuration.</p></section>
<section id="related"><h2>Related Calculators and Tools</h2><p><a class="chip" href="../universal-triangle-solver/">Universal Triangle Solver</a><a class="chip" href="../right-triangle-solver/">Right Triangle Calculator</a><a class="chip" href="../triangle-area-perimeter-calculator/">Triangle Area &amp; Perimeter</a><a class="chip" href="../triangle-calculator/">Triangle Calculator (three sides)</a><a class="chip" href="../pythagorean-theorem-calculator/">Pythagorean Theorem Calculator</a><a class="chip" href="../trig-functions/">Trigonometric Functions</a><a class="chip" href="../circle-calculator/">Circle Calculator</a><a class="chip" href="../area-calculator/">Area Calculator</a></p></section>`;

const MAIN = `<main class="w"><nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="../../">Home</a></li><li><a href="../../categories/mathematics/">Mathematics</a></li><li><a href="../../categories/mathematics/#geometry">Geometry</a></li><li><span aria-current="page">Heights, Medians &amp; Angle Bisectors</span></li></ol></nav><h1>Heights, Medians &amp; Angle Bisectors Calculator</h1><p class="lede">Find all three altitudes, medians and angle bisectors of a triangle, where each meets the opposite side, and the centroid, orthocenter, incenter and circumcenter, with coordinates and a diagram of the construction lines. Calculate. Solve. Visualise.</p><nav class="jump" aria-label="On this page"><a class="chip" href="#methods">What each line is</a><a class="chip" href="#centres">The four centres</a><a class="chip" href="#validation">Validation</a><a class="chip" href="#example">Example</a><a class="chip" href="#faq">FAQ</a><a class="chip" href="#related">Related</a></nav>${WIDGET}${STATIC}</main>`;

const PAGE_JS = String.raw`
(function () {
  var $ = function (id) { return document.getElementById(id); }, Tri = window.Tri, DEGS = Tri.DEG;
  var M = [['any', 'Any three values'], ['coords', 'Three points']];
  var FIELDS = { any: ['a', 'b', 'c', 'A', 'B', 'C'], coords: ['x1', 'y1', 'x2', 'y2', 'x3', 'y3'] };
  var ALL = FIELDS.any.concat(FIELDS.coords), ANGF = { A: 1, B: 1, C: 1 };
  var HINT = { any: 'Fill any three of the six fields (at least one a side). The case is detected for you. Two different triangles are shown when SSA allows it.', coords: 'Three corner points, taken as vertices A, B and C in order. Every result is given in your own coordinates.' };
  var NAMES = { SSS: 'three sides', SAS: 'two sides and the angle between them', ASA: 'two angles and the side between them', AAS: 'two angles and a side not between them', SSA: 'two sides and an angle opposite one of them', coords: 'three points' };
  var DEF = { m: 'any', unit: 'deg', a: '5', b: '6', c: '7', len: '', dp: '4' };
  var st = { m: 'any', unit: 'deg' }, last = null, hist = [], HKEY = 'em-cevian-history';
  try { hist = JSON.parse(localStorage.getItem(HKEY) || '[]'); if (!Array.isArray(hist)) hist = []; } catch (e) { hist = []; }
  var OPP = { A: ['B', 'C'], B: ['A', 'C'], C: ['A', 'B'] }, SIDE = { A: 'a', B: 'b', C: 'c' };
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
  function U() { return lu ? ' ' + lu : ''; }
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
  function th(h) { return '<th>' + h + '</th>'; }
  function whereAlt(k, a) {
    var s = SIDE[k];
    if (a.atVertex) return 'at vertex ' + a.atVertex + ' (right angle)';
    if (a.beyond) return 'beyond vertex ' + a.beyond + ', on the extension of side ' + s;
    return 'on side ' + s;
  }
  function splits(k, o) { var n = OPP[k]; return L(o.from[n[0]]) + ' from ' + n[0] + ', ' + L(o.from[n[1]]) + ' from ' + n[1]; }
  function famTable(title, key, r, who) {
    var rows = ['A', 'B', 'C'].map(function (k) { var o = r.cev[key][k]; return '<tr><td>' + who(k) + '</td><td class="v">' + L(o.len) + U() + '</td><td class="v">' + PT(o.foot) + '</td><td class="t">' + (key === 'alt' ? whereAlt(k, o) + '. ' : '') + 'Splits side ' + SIDE[k] + ': ' + splits(k, o) + '</td></tr>'; }).join('');
    return '<h3>' + title + '</h3><div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ' + esc(title) + '"><table class="ns-t w4"><thead><tr>' + th('Line') + th('Length') + th('Foot on the opposite side') + th('Where it lands') + '</tr></thead><tbody>' + rows + '</tbody></table></div>';
  }
  function renderTri(r, i, n) {
    var t = r.tri, e = r.euler, title = n > 1 ? 'Triangle ' + (i + 1) + ' of ' + n : 'Result';
    var svg = Tri.svg(t, { unit: u, dp: Math.min(dp, 4), lenUnit: lu, altitudes: tog('alt'), medians: tog('med'), bisectors: tog('bis'), centres: tog('cen'), incircle: tog('inc'), circumcircle: tog('cir'), coords: tog('crd'), alt: 'Triangle with its construction lines drawn to scale' });
    var leg = [tog('alt') ? '<span><i style="border-color:#B34A00;border-top-style:dashed"></i>altitudes</span>' : '', tog('med') ? '<span><i style="border-color:#1B7F4B"></i>medians</span>' : '', tog('bis') ? '<span><i style="border-color:#7A3E9D;border-top-style:dotted"></i>angle bisectors</span>' : '', tog('cen') ? '<span>G centroid, I incenter, O circumcenter, H orthocenter</span>' : '', tog('inc') ? '<span><i style="border-color:#B34A00"></i>incircle</span>' : '', tog('cir') ? '<span><i style="border-color:#0062DE;border-top-style:dashed"></i>circumcircle</span>' : ''].join('');
    var cr = function (lab, p, note) { return '<tr><td>' + lab + '</td><td class="v">' + PT(p) + '</td><td class="t">' + note + '</td></tr>'; };
    var cen = '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: centres"><table class="ns-t w4"><thead><tr>' + th('Centre') + th('Coordinates') + th('Where it is') + '</tr></thead><tbody>' +
      cr('Centroid G', t.centroid, 'medians meet; 2/3 along each median from the vertex') + cr('Incenter I', t.incenter, 'angle bisectors meet; inradius r = ' + L(t.r) + U()) + cr('Circumcenter O', t.circumcenter, e.circumWhere + '; circumradius R = ' + L(t.R) + U()) + cr('Orthocenter H', t.orthocenter, 'altitudes meet; ' + e.orthoWhere) + cr('Nine-point centre N', t.ninePoint, 'midpoint of O and H; radius R/2 = ' + L(t.ninePointR) + U()) + '</tbody></table></div>';
    var eu = e.coincide ? '<p class="note">The triangle is equilateral, so G, I, O and H all coincide and there is no Euler line.</p>' : '<p class="note">Euler line: G, O and H are collinear. GO = ' + L(e.dGO) + U() + ', GH = ' + L(e.dGH) + U() + ' (= 2 \u00d7 GO), OH = ' + L(e.dOH) + U() + '.</p>';
    var sides = '<div class="tr-sum"><span class="tr-pill hi"><b>' + esc(t.class.text) + '</b></span><span class="tr-pill">a <b>' + L(t.a) + U() + '</b></span><span class="tr-pill">b <b>' + L(t.b) + U() + '</b></span><span class="tr-pill">c <b>' + L(t.c) + U() + '</b></span><span class="tr-pill">A <b>' + ANG(t.A) + '</b></span><span class="tr-pill">B <b>' + ANG(t.B) + '</b></span><span class="tr-pill">C <b>' + ANG(t.C) + '</b></span><span class="tr-pill">area <b>' + L(t.area) + (lu ? ' ' + lu + '\u00b2' : '') + '</b></span></div>';
    return '<article class="card tr-sol"><h2>' + title + '</h2>' + sides + '<div class="tr-cols"><div><div class="tr-fig">' + svg + '</div><div class="tr-leg">' + leg + '</div></div><div><h3>Centres</h3>' + cen + eu + '</div></div>' + famTable('Altitudes (heights)', 'alt', r, function (k) { return 'h<sub>' + SIDE[k] + '</sub> from ' + k; }) + famTable('Medians', 'med', r, function (k) { return 'm<sub>' + SIDE[k] + '</sub> from ' + k; }) + famTable('Angle bisectors', 'bis', r, function (k) { return 'l<sub>' + SIDE[k] + '</sub> from ' + k; }) + '</article>';
  }
  function stepsFor(r0) {
    var r = r0.triangles[0], t = r.tri, S = [], sq = function (v) { return Tri.fmt(v * v, dp); }, p = Tri.sParts(t.a, t.b, t.c), c = r.cev;
    S.push('Area = ' + L(t.area) + (lu ? ' ' + lu + '\u00b2' : '') + ' (Heron: \u221a(s(s \u2212 a)(s \u2212 b)(s \u2212 c)) with s = ' + L(t.semi) + ').');
    S.push('Altitudes, h = 2 \u00d7 area / side: h\u2090 = ' + L(2 * t.area) + ' / ' + L(t.a) + ' = ' + L(t.ha) + ', h_b = ' + L(2 * t.area) + ' / ' + L(t.b) + ' = ' + L(t.hb) + ', h_c = ' + L(2 * t.area) + ' / ' + L(t.c) + ' = ' + L(t.hc) + U() + '.');
    S.push('Medians, m\u2090 = \u00bd \u221a(2b\u00b2 + 2c\u00b2 \u2212 a\u00b2) = \u00bd \u221a(2 \u00d7 ' + sq(t.b) + ' + 2 \u00d7 ' + sq(t.c) + ' \u2212 ' + sq(t.a) + ') = ' + L(t.ma) + '; m_b = ' + L(t.mb) + '; m_c = ' + L(t.mc) + U() + '.');
    S.push('Angle bisectors, l\u2090 = \u221a(b c ((b + c)\u00b2 \u2212 a\u00b2)) / (b + c) = \u221a(' + L(t.b) + ' \u00d7 ' + L(t.c) + ' \u00d7 (' + sq(t.b + t.c) + ' \u2212 ' + sq(t.a) + ')) / ' + L(t.b + t.c) + ' = ' + L(t.la) + '; l_b = ' + L(t.lb) + '; l_c = ' + L(t.lc) + U() + '. (Evaluated as (b + c + a)(b + c \u2212 a) = 4 s (s \u2212 a) to avoid cancellation.)');
    S.push('Where they land: a median foot is the midpoint of its side. The bisector from A meets BC at a point D with BD : DC = c : b, here ' + L(c.bis.A.from.B) + ' : ' + L(c.bis.A.from.C) + '. The altitude from A meets line BC at ' + PT(c.alt.A.foot) + ', ' + L(c.alt.A.from.B) + ' from B and ' + L(c.alt.A.from.C) + ' from C.');
    S.push('Centroid G = (A + B + C) / 3 = ' + PT(t.centroid) + '. Incenter I = (aA + bB + cC) / (a + b + c) = ' + PT(t.incenter) + '. Circumcenter O = ' + PT(t.circumcenter) + ' (equidistant from the vertices, R = abc / 4 area = ' + L(t.R) + U() + '). Orthocenter H = A + B + C \u2212 2 O = ' + PT(t.orthocenter) + '.');
    S.push(r.euler.coincide ? 'All four centres coincide: the triangle is equilateral.' : 'Check on the Euler line: GH = ' + L(r.euler.dGH) + ' and 2 \u00d7 GO = ' + L(2 * r.euler.dGO) + '; OH\u00b2 = 9R\u00b2 \u2212 (a\u00b2 + b\u00b2 + c\u00b2) gives OH = ' + L(r.euler.dOHformula) + U() + '.');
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
    var r = Tri.solveCevians(inp);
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
      var t = x.tri, pf = l.r.triangles.length > 1 ? 'T' + (i + 1) + ' ' : '';
      ['a', 'b', 'c'].forEach(function (k) { o.push([pf + 'Side ' + k, Tri.fmt(t[k], 12)]); }); ['A', 'B', 'C'].forEach(function (k) { o.push([pf + 'Angle ' + k + ' (' + (l.unit === 'rad' ? 'rad' : 'deg') + ')', Tri.fmt(Tri.fromRad(t[k], l.unit), 12)]); });
      [['alt', 'Altitude'], ['med', 'Median'], ['bis', 'Bisector']].forEach(function (f) { ['A', 'B', 'C'].forEach(function (k) { var c = x.cev[f[0]][k]; o.push([pf + f[1] + ' from ' + k + ' length', Tri.fmt(c.len, 12)], [pf + f[1] + ' from ' + k + ' foot x', Tri.fmt(c.foot[0], 12)], [pf + f[1] + ' from ' + k + ' foot y', Tri.fmt(c.foot[1], 12)]); }); });
      [['Centroid', t.centroid], ['Incenter', t.incenter], ['Circumcenter', t.circumcenter], ['Orthocenter', t.orthocenter], ['Nine-point centre', t.ninePoint]].forEach(function (c) { o.push([pf + c[0] + ' x', Tri.fmt(c[1][0], 12)], [pf + c[0] + ' y', Tri.fmt(c[1][1], 12)]); });
      o.push([pf + 'Inradius', Tri.fmt(t.r, 12)], [pf + 'Circumradius', Tri.fmt(t.R, 12)]);
    });
    return o;
  }
  function csvq(v) { v = String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  function expTxt(l) { return 'Elecmetric - Heights, Medians & Angle Bisectors\n' + rowsOf(l).map(function (r) { return r[0] + ': ' + r[1]; }).join('\n') + '\n'; }
  function expCsv(l) { return 'Field,Value\n' + rowsOf(l).map(function (r) { return csvq(r[0]) + ',' + csvq(r[1]); }).join('\n') + '\n'; }
  function expJson(l) { var o = { tool: 'Heights, Medians & Angle Bisectors' }; rowsOf(l).forEach(function (r) { o[r[0]] = r[1]; }); return JSON.stringify(o, null, 2) + '\n'; }
  function download(name, mime, text) { var a = document.createElement('a'), uu = URL.createObjectURL(new Blob([text], { type: mime })); a.href = uu; a.download = name; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(uu); }, 500); say('Downloaded ' + name); }
  function copy(t) { var d = function () { say('Copied'); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(d, d); else { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); d(); } }
  function saveHist() { try { localStorage.setItem(HKEY, JSON.stringify(hist)); } catch (e) {} }
  function drawHist() { $('tr-hist').innerHTML = hist.length ? hist.map(function (h, i) { return '<li><button type="button" class="chipb" data-h="' + i + '">' + esc(h.text) + '</button></li>'; }).join('') : '<li class="note">No saved calculations yet. Press Save to history.</li>'; $('tr-hclear').hidden = !hist.length; }
  function addHist() { if (!last) return; var t = (last.m === 'coords' ? 'Points: ' : last.r.kind + ': ') + FIELDS[last.m].filter(function (k) { return last.inp[k] != null; }).map(function (k) { return k + ' ' + last.inp[k]; }).join(', '); hist = hist.filter(function (h) { return h.text !== t; }); hist.unshift({ text: t, d: fields() }); hist = hist.slice(0, 10); saveHist(); drawHist(); say('Saved to history'); }
  $('tr').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.dl && last) { if (b.dataset.dl === 'txt') download('cevians.txt', 'text/plain', expTxt(last)); if (b.dataset.dl === 'csv') download('cevians.csv', 'text/csv', expCsv(last)); if (b.dataset.dl === 'json') download('cevians.json', 'application/json', expJson(last)); return; }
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
const outDir = path.join(root, 'calculators', 'heights-medians-bisectors-calculator');
fs.mkdirSync(outDir, { recursive: true });
h = require('./triangle_modes_patch.js')(h, 'heights-medians-bisectors-calculator');
fs.writeFileSync(path.join(outDir, 'index.html'), h);
console.log('wrote ' + path.relative(root, path.join(outDir, 'index.html')) + ' (' + h.length + ' bytes)');
