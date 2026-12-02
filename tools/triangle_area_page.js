/* Builds calculators/triangle-area-perimeter-calculator/index.html (Triangle Calculator, Mode 03: Triangle Area & Perimeter Calculator).
   Shell from calculators/bcd-converter/index.html; engine tools/triangle_engine.js inlined unchanged.  Run from the repository root:  node tools/triangle_area_page.js */
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const T = require('./triangle_engine.js');
const shell = fs.readFileSync(path.join(root, 'calculators', 'bcd-converter', 'index.html'), 'utf8');
const engine = fs.readFileSync(path.join(__dirname, 'triangle_engine.js'), 'utf8');
const TITLE = 'Triangle Area & Perimeter Calculator | Elecmetric';
const DESC = 'Find triangle area and perimeter from base and height, three sides (Heron), two sides and an angle, or coordinates. Exact results, units, steps.';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const f4 = (v) => T.fmt(v, 4);
const hs = T.solveArea({ method: 'sss', a: 5, b: 6, c: 7 }), sa = T.solveArea({ method: 'sas', a: 7, b: 9, C: 60, angleUnit: 'deg' });
let NV = 185; try { NV = require('../tests/area_vectors.json').rows.length; } catch (e) {}
const CSS = `#tr .ns-card{padding:16px 16px 18px}#tr .ns-l,#tr label.ns-l{display:block;font-weight:600;font-size:13px;margin:0 0 4px}#tr .ns-in,#tr .ns-sel{display:block;width:100%;box-sizing:border-box;font:500 18px/1.3 var(--mono);padding:10px 12px;min-height:48px;border-radius:8px;border:1px solid var(--line);background:var(--field);color:var(--ink)}#tr .ns-sel{font:500 15px var(--body)}#tr .ns-in:focus,#tr .ns-sel:focus{outline:2px solid var(--gold);outline-offset:1px}#tr .ns-in.bad{border-color:var(--err)}#tr .ns-msg{min-height:1.4em;margin:8px 0 4px;color:var(--err)}#tr .ns-act{display:flex;flex-wrap:wrap;gap:8px;margin:4px 0 10px;align-items:center}#tr .btn2,#tr .chipb{font:600 13px var(--body);color:var(--ink);background:var(--surface);border:1px solid var(--line);border-radius:6px;padding:8px 12px;min-height:38px;cursor:pointer}#tr .btn2:hover,#tr .chipb:hover{background:var(--field)}#tr .chipb{border-radius:999px;padding:5px 12px;min-height:32px;font-weight:500;margin:3px 4px 3px 0}#tr .btn2:focus-visible,#tr .chipb:focus-visible{outline:2px solid var(--gold);outline-offset:2px}#tr .ns-try{margin:12px 0 0;padding-top:10px;border-top:1px solid var(--line)}#tr .tr-grid{display:grid;gap:12px;grid-template-columns:repeat(4,1fr);margin:14px 0 4px}#tr .tr-f[hidden]{display:none}#tr .tr-role{display:block;font-size:12px;color:var(--muted);min-height:1.2em;margin-top:3px}#tr .tr-f.used .tr-role{color:var(--navy);font-weight:600}#tr .tr-f.used .ns-in{border-color:var(--navy)}#tr .tr-opts{display:grid;gap:12px;grid-template-columns:1.4fr 1fr 1fr;margin:14px 0 0;align-items:end}#tr .tr-opts .mseg button{flex:1 1 90px}#tr .tr-status{margin:10px 0 0;font-size:14px}#tr .tr-status b{font-family:var(--mono);color:var(--num)}#tr .tr-note{border-left:4px solid var(--gold);background:var(--gold-fill);padding:8px 12px;margin:10px 0;border-radius:0 6px 6px 0;font-size:14px}#tr .tr-sol{margin:14px 0}#tr .tr-sol h2{margin:0 0 4px}#tr .tr-cols{display:grid;gap:18px;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);align-items:start}#tr .tr-fig{background:var(--field);border:1px solid var(--line);border-radius:8px;padding:6px}#tr .tr-fig svg{display:block;width:100%;height:auto}#tr .tr-sum{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}#tr .tr-pill{border:1px solid var(--line);background:var(--field);border-radius:999px;padding:3px 12px;font-size:13px}#tr .tr-pill b{font-family:var(--mono);color:var(--num)}#tr .tr-pill.hi{border-color:var(--gold);background:var(--gold-fill)}#tr table.ns-t{margin:6px 0 10px}#tr table.ns-t th,#tr table.ns-t td{padding:6px 10px;text-align:left;font-size:14px}#tr table.ns-t td.v{font:600 15px var(--mono);color:var(--num);white-space:nowrap}#tr table.ns-t td.v small{display:block;font:500 11px var(--mono);color:var(--muted)}#tr table.ns-t td.g{font-size:12px;color:var(--muted)}#tr table.ns-t tr.giv td.v{background:var(--gold-fill)}#tr details.tr-more{border:1px solid var(--line);border-radius:8px;padding:0 12px;margin:8px 0;background:var(--surface)}#tr details.tr-more summary{cursor:pointer;padding:8px 0;font-weight:600;font-size:14px}#tr ol.steps{font:14px/1.55 var(--mono);padding-left:26px}#tr ol.steps li{overflow-wrap:anywhere;margin:0 0 4px}#tr h3{margin:14px 0 4px}#tr .nu-hist{list-style:none;margin:0 0 8px;padding:0}#tr .tr-err{color:var(--err);font-weight:600}.sr-only{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}code{font-family:var(--mono)}[hidden]{display:none!important}@media(max-width:820px){#tr .tr-cols{grid-template-columns:1fr}#tr .tr-opts{grid-template-columns:1fr 1fr}#tr .tr-opts>:first-child{grid-column:1/-1}}@media(max-width:820px){#tr .tr-grid{grid-template-columns:repeat(3,1fr)}}@media(max-width:560px){#tr .tr-grid{grid-template-columns:1fr 1fr}}#tr table.rt td.v{white-space:normal}#tr .tr-two{display:grid;gap:14px;grid-template-columns:1fr 1fr}@media(max-width:700px){#tr .tr-two{grid-template-columns:1fr}}@media print{header,.fb,#related,#faq,#methods,#units,#validation,#example,#verification,#limits,.ns-try,.ns-act,.ns-card,.jump,footer,.totop,.crumbs{display:none!important}#tr #tr-in{display:none}}#tr .tr-grp[hidden]{display:none}#tr .tr-grp .tr-grid{grid-template-columns:repeat(3,1fr)}#tr .tr-grp.six .tr-grid{grid-template-columns:repeat(2,1fr)}#tr .tr-big{font:700 28px/1.2 var(--mono);color:var(--num)}#tr .tr-formula{font:15px/1.5 var(--mono);background:var(--field);border:1px solid var(--line);border-radius:8px;padding:8px 12px;margin:8px 0;overflow-wrap:anywhere}@media(max-width:560px){#tr .tr-grp .tr-grid{grid-template-columns:1fr 1fr}}`;
const G = (id, label, kind) => `<div class="tr-f" data-k="${id}"><label for="tr-${id}" class="ns-l" id="tr-${id}-l">${label}</label><input id="tr-${id}" class="ns-in" type="text" inputmode="decimal" autocomplete="off" autocorrect="off" spellcheck="false" aria-describedby="tr-msg" placeholder="${kind || 'length'}"><span class="tr-role" id="tr-${id}-r"></span></div>`;
const GROUPS = {
  bh: G('bb', 'Base b') + G('hh', 'Height h (perpendicular to the base)'),
  sss: G('a', 'Side a') + G('b', 'Side b') + G('c', 'Side c'),
  sas: G('sa', 'Side a') + G('sb', 'Side b') + G('sC', 'Angle C (between a and b)', 'angle'),
  angles: G('gA', 'Angle A', 'angle') + G('gB', 'Angle B', 'angle') + G('gv', 'Known side') + `<div class="tr-f" data-k="gw"><label for="tr-gw" class="ns-l">The known side is</label><select id="tr-gw" class="ns-sel"><option value="c">c, between A and B</option><option value="a">a, opposite A</option><option value="b">b, opposite B</option></select></div>`,
  coords: G('x1', 'Vertex A: x', 'x') + G('y1', 'Vertex A: y', 'y') + '<div></div>' + G('x2', 'Vertex B: x', 'x') + G('y2', 'Vertex B: y', 'y') + '<div></div>' + G('x3', 'Vertex C: x', 'x') + G('y3', 'Vertex C: y', 'y'),
  eq: G('es', 'Side length (all three sides equal)')
};
const chip = (m, o, label) => `<button type="button" class="chipb" data-ex='${JSON.stringify(Object.assign({ m: m, unit: 'deg' }, o))}'>${label}</button>`;
const WIDGET = `<div id="tr"><section class="card ns-card" id="tr-in" aria-label="Triangle area and perimeter inputs">
<span class="ns-l" id="tr-cfg-l">What do you know?</span><div class="mseg" role="radiogroup" aria-labelledby="tr-cfg-l" id="tr-cfg"></div>
<p class="note" id="tr-cfg-hint"></p>
${Object.keys(GROUPS).map((m) => `<div class="tr-grp" data-m="${m}" hidden><div class="tr-grid">${GROUPS[m]}</div></div>`).join('')}
<div class="tr-opts"><div><span class="ns-l" id="tr-unit-l">Angle unit</span><div class="mseg" role="radiogroup" aria-labelledby="tr-unit-l" id="tr-unit"></div></div>
<div><label class="ns-l" for="tr-len">Length unit</label><select id="tr-len" class="ns-sel"><option value="">Unitless</option><option value="mm">mm</option><option value="cm">cm</option><option value="m" selected>m</option><option value="km">km</option><option value="in">inches</option><option value="ft">feet</option><option value="yd">yards</option></select></div>
<div><label class="ns-l" for="tr-dp">Decimal places</label><select id="tr-dp" class="ns-sel"><option value="2">2</option><option value="3">3</option><option value="4" selected>4</option><option value="6">6</option><option value="8">8</option><option value="10">10</option><option value="12">12</option></select></div></div>
<p class="note ns-msg" id="tr-msg" role="status"></p>
<div class="ns-act"><button type="button" class="btn2" data-act="reset">Reset</button><button type="button" class="btn2" data-act="clear">Clear values</button></div>
<div class="ns-try" id="tr-try"><span class="ns-l">Try</span>
${chip('bh', { bb: '6', hh: '4' }, 'base 6, height 4')}${chip('sss', { a: '3', b: '4', c: '5' }, '3, 4, 5')}${chip('sss', { a: '5', b: '6', c: '7' }, '5, 6, 7 (Heron)')}${chip('sss', { a: '7', b: '8', c: '9' }, '7, 8, 9')}${chip('sas', { sa: '7', sb: '9', sC: '60' }, '7, 9, 60° (SAS)')}${chip('angles', { gA: '50', gB: '60', gv: '10', gw: 'c' }, 'A 50°, B 60°, c 10')}${chip('coords', { x1: '0', y1: '0', x2: '4', y2: '0', x3: '0', y3: '3' }, '(0,0) (4,0) (0,3)')}${chip('coords', { x1: '1', y1: '2', x2: '5', y2: '3', x3: '3', y3: '7' }, '(1,2) (5,3) (3,7)')}${chip('eq', { es: '10' }, 'equilateral 10')}${chip('sss', { a: '1', b: '2', c: '3' }, '1, 2, 3 (invalid)')}${chip('coords', { x1: '0', y1: '0', x2: '1', y2: '1', x3: '2', y3: '2' }, 'collinear points (invalid)')}</div>
<noscript><p class="note">This tool needs JavaScript. Nothing is sent anywhere.</p></noscript></section>
<div id="tr-out" aria-live="polite"></div>
<section class="card" id="tr-dl-card" hidden><div class="ns-act"><span class="ns-l">Export</span><button type="button" class="btn2" data-dl="txt">TXT</button><button type="button" class="btn2" data-dl="csv">CSV</button><button type="button" class="btn2" data-dl="json">JSON</button><button type="button" class="btn2" data-act="copy">Copy results</button><button type="button" class="btn2" data-act="print">Print report</button><button type="button" class="btn2" data-act="save">Save to history</button></div><p class="sr-only" id="tr-note" role="status" aria-live="polite"></p></section>
<section class="card" id="tr-work-card" hidden><h2>Working</h2><div id="tr-steps"></div></section>
<section class="card"><h2>History</h2><ul class="nu-hist" id="tr-hist"></ul><button type="button" class="btn2" id="tr-hclear" data-act="hclear" hidden>Clear history</button><p class="note">Kept only in this browser. Up to 10 calculations.</p></section></div>`;

const STATIC = `
<section id="methods"><h2>Which method to use</h2>
<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: area methods"><table><thead><tr><th>You know</th><th>Formula</th><th>Perimeter</th></tr></thead><tbody>
<tr><td>Base and height</td><td>area = ½ b h</td><td>Not available: the other two sides are unknown</td></tr>
<tr><td>Three sides</td><td>Heron: area = √(s(s − a)(s − b)(s − c)), s = (a + b + c) / 2</td><td>a + b + c</td></tr>
<tr><td>Two sides and the angle between them</td><td>area = ½ a b sin C</td><td>third side by the law of cosines</td></tr>
<tr><td>Two angles and a side</td><td>third angle from 180°, sides by the law of sines, then ½ a b sin C</td><td>sum of the three sides</td></tr>
<tr><td>Three corner points</td><td>shoelace: area = ½ |x₁(y₂ − y₃) + x₂(y₃ − y₁) + x₃(y₁ − y₂)|</td><td>sum of the three point distances</td></tr>
<tr><td>One side (equilateral)</td><td>area = (√3 / 4) s²</td><td>3 s</td></tr></tbody></table></div>
<p>The three-sides method is the one to use when no height is given: Heron's formula needs only the lengths, and the result also lists all three heights, since each is 2 × area divided by its base.</p></section>
<section id="units"><h2>Area units</h2>
<p>Pick the length unit you measured in. The area is then in that unit squared, and the result converts it to square millimetres, centimetres, metres and kilometres, square inches, feet and yards, acres and hectares. The perimeter is converted to millimetres, centimetres, metres, kilometres, inches, feet and yards. The conversions use exact definitions: 1 in = 0.0254 m, 1 ft = 0.3048 m, 1 yd = 0.9144 m, 1 acre = 4046.8564224 m² and 1 hectare = 10,000 m². Leave the unit as Unitless to skip the tables.</p></section>
<section id="validation"><h2>What the calculator checks</h2>
<ul><li>Base, height and sides must be greater than zero. Angles must be greater than 0° and less than 180° (π radians).</li>
<li>For three sides, the two shorter ones must add up to more than the longest. A flat triangle is named as degenerate, not given an area.</li>
<li>For two angles and a side, the angles must total less than 180°.</li>
<li>For three points, identical points and points on one straight line are refused, because the area would be zero.</li>
<li>Each area is cross-checked by up to four routes (Heron, and ½ × two sides × the sine of the angle between them for each pair; plus the shoelace for points). The routes agree to rounding unless the triangle is nearly flat, where the sine routes lose digits first.</li></ul>
<p class="note">Values are held unrounded and rounded only for display. Heron's formula is evaluated in a form that stays accurate for needle-thin triangles.</p></section>
<section id="example"><h2>Worked examples</h2>
<p><b>Heron, sides 5, 6 and 7.</b> s = (5 + 6 + 7) / 2 = 9. Area = √(9 × 4 × 3 × 2) = √216 = 6√6 = ${f4(hs.area)}. Perimeter = 18.</p>
<p><b>Two sides and an angle, a = 7, b = 9, C = 60°.</b> Area = ½ × 7 × 9 × sin 60° = (63√3) / 4 = ${f4(sa.area)}. The third side is √67, so the perimeter is 16 + √67 = ${f4(sa.perimeter)}.</p>
<p><b>Base and height, 6 and 4.</b> Area = ½ × 6 × 4 = 12. The perimeter would need the other two sides.</p></section>
<section id="verification"><h2>How this page is checked</h2>
<p class="note">Engineering reference. The area engine is run against ${NV} reference cases across all six methods and all unit tables. The references use 50-digit arithmetic, a plain unsorted Heron formula, cross products and the exact unit definitions, which is a different route from the stable forms used here. The same author wrote both, so this is not an independent review.</p></section>
<section id="limits"><h2>Limits of this calculator</h2>
<p>Exact forms (such as 6√6 or 63√3/4) are shown for integer or short-decimal inputs and, for two sides and an angle, angles of 30°, 45°, 60°, 90°, 120°, 135° or 150°. All lengths share one unit. Results are for study and estimating, not for land surveys or legal areas.</p></section>
<section id="faq"><h2>Questions</h2>
<h3>How do I find the area of a triangle without the height?</h3><p>Use the three sides with Heron's formula, or two sides and the angle between them with ½ a b sin C. The calculator also finds all three heights.</p>
<h3>Why is the perimeter missing for base and height?</h3><p>A base and a height fix the area but not the other two sides, so the perimeter cannot be known. Enter the three sides or another set of values.</p>
<h3>What is the semiperimeter?</h3><p>Half the perimeter, s = (a + b + c) / 2. It is used in Heron's formula.</p>
<h3>Can I get the area from coordinates?</h3><p>Yes. Enter the three corner points and the calculator uses the shoelace formula. The order does not change the area.</p>
<h3>Which area units are shown?</h3><p>Square millimetres, centimetres, metres, kilometres, inches, feet and yards, plus acres and hectares, all from the length unit you choose.</p>
<h3>Is anything sent to a server?</h3><p>The calculator runs in your browser. This page also loads Google Tag Manager; data collected by tags depends on its configuration.</p></section>
<section id="related"><h2>Related Calculators and Tools</h2><p><a class="chip" href="../universal-triangle-solver/">Universal Triangle Solver</a><a class="chip" href="../right-triangle-solver/">Right Triangle Calculator</a><a class="chip" href="../triangle-calculator/">Triangle Calculator (three sides)</a><a class="chip" href="../area-calculator/">Area Calculator</a><a class="chip" href="../pythagorean-theorem-calculator/">Pythagorean Theorem Calculator</a><a class="chip" href="../trig-functions/">Trigonometric Functions</a><a class="chip" href="../circle-calculator/">Circle Calculator</a><a class="chip" href="../square-root-calculator/">Square Root Calculator</a></p></section>`;

const MAIN = `<main class="w"><nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="../../">Home</a></li><li><a href="../../categories/mathematics/">Mathematics</a></li><li><a href="../../categories/mathematics/#geometry">Geometry</a></li><li><span aria-current="page">Triangle Area &amp; Perimeter Calculator</span></li></ol></nav><h1>Triangle Area &amp; Perimeter Calculator</h1><p class="lede">Find the area and perimeter of a triangle from a base and height, three sides, two sides and an angle, two angles and a side, or three corner points. You get exact forms where practical, the semiperimeter, every height, area in many units, and the working. Calculate. Solve. Visualise.</p><nav class="jump" aria-label="On this page"><a class="chip" href="#methods">Which method</a><a class="chip" href="#units">Units</a><a class="chip" href="#validation">Validation</a><a class="chip" href="#example">Examples</a><a class="chip" href="#faq">FAQ</a><a class="chip" href="#related">Related</a></nav>${WIDGET}${STATIC}</main>`;

const PAGE_JS = String.raw`
(function () {
  var $ = function (id) { return document.getElementById(id); }, Tri = window.Tri, DEGS = Tri.DEG;
  var M = [['bh', 'Base + height'], ['sss', 'Three sides'], ['sas', 'Two sides + angle'], ['angles', 'Two angles + side'], ['coords', 'Coordinates'], ['eq', 'Equilateral']];
  var FIELDS = { bh: ['bb', 'hh'], sss: ['a', 'b', 'c'], sas: ['sa', 'sb', 'sC'], angles: ['gA', 'gB', 'gv'], coords: ['x1', 'y1', 'x2', 'y2', 'x3', 'y3'], eq: ['es'] };
  var ALL = [].concat.apply([], Object.keys(FIELDS).map(function (m) { return FIELDS[m]; }));
  var ANGF = { sC: 1, gA: 1, gB: 1 };
  var HINT = { bh: 'Base and height give the area. The perimeter needs the other two sides.', sss: 'Three sides: area by Heron\u2019s formula, with perimeter, semiperimeter and all three heights. No height needed.', sas: 'Two sides and the angle between them: area = \u00bd a b sin C.', angles: 'Two angles and one side. Say which side you know.', coords: 'Three corner points. They are taken as vertices A, B and C in order.', eq: 'One side length: all three sides are equal.' };
  var DEF = { m: 'sss', unit: 'deg', a: '5', b: '6', c: '7', len: 'm', dp: '4', gw: 'c' };
  var st = { m: 'sss', unit: 'deg' }, last = null, hist = [], HKEY = 'em-triangle-area-history';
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
    Object.keys(ANGF).forEach(function (k) { var el = $('tr-' + k), p = Tri.parseNum(el.value, st.unit === 'rad'); if (p.v !== undefined && !p.error) el.value = Tri.fmt(v === 'rad' ? p.v * DEGS : (st.unit === 'rad' ? p.v / DEGS : p.v), 10); });
    st.unit = v; markUnit(); run();
  }
  function layout() { [].forEach.call(document.querySelectorAll('.tr-grp'), function (g) { g.hidden = g.dataset.m !== st.m; }); $('tr-cfg-hint').textContent = HINT[st.m]; markM(); }
  function fields() { var d = { m: st.m, unit: st.unit, len: $('tr-len').value, dp: $('tr-dp').value, gw: $('tr-gw').value }; ALL.forEach(function (k) { d[k] = $('tr-' + k).value; }); return d; }
  function load(d) {
    d = Object.assign({ len: $('tr-len').value, dp: $('tr-dp').value, gw: 'c' }, d);
    st.m = d.m || 'sss'; st.unit = d.unit || 'deg'; ALL.forEach(function (k) { $('tr-' + k).value = d[k] == null ? '' : d[k]; });
    $('tr-len').value = d.len; $('tr-dp').value = d.dp; $('tr-gw').value = d.gw || 'c'; markUnit(); layout(); run();
  }
  var dp = 4, u = 'deg', lu = '';
  function L(v) { return Tri.fmt(v, dp); }
  function ANG(v) { return Tri.fmt(Tri.fromRad(v, u), dp) + (u === 'deg' ? '\u00b0' : ' rad'); }
  function U() { return lu ? ' ' + lu : ''; } function U2() { return lu ? ' ' + lu + '\u00b2' : ''; }
  var out = $('tr-out');
  function clearOut() { out.innerHTML = ''; $('tr-dl-card').hidden = true; $('tr-work-card').hidden = true; last = null; }
  function fail(msg, bad) { $('tr-msg').textContent = msg || ''; ALL.forEach(function (k) { var el = $('tr-' + k), b = !!(bad && bad.indexOf(k) >= 0); el.classList.toggle('bad', b); el.setAttribute('aria-invalid', String(b)); }); $('tr-work-card').hidden = true; $('tr-dl-card').hidden = true; last = null; }
  var LAB = { bb: 'Base', hh: 'Height', a: 'Side a', b: 'Side b', c: 'Side c', sa: 'Side a', sb: 'Side b', sC: 'Angle C', gA: 'Angle A', gB: 'Angle B', gv: 'Known side', x1: 'Vertex A x', y1: 'Vertex A y', x2: 'Vertex B x', y2: 'Vertex B y', x3: 'Vertex C x', y3: 'Vertex C y', es: 'Side' };
  function read() {
    var vals = {}, bad = [], err = '', empty = 0;
    FIELDS[st.m].forEach(function (k) {
      var p = Tri.parseNum($('tr-' + k).value, !!ANGF[k] && u === 'rad');
      if (p.empty) { empty++; return; }
      if (p.error) { if (!err) err = LAB[k] + ': ' + p.error; bad.push(k); return; }
      vals[k] = p.v;
    });
    return { vals: vals, bad: bad, err: err, empty: empty };
  }
  function toInput(v) {
    var m = st.m;
    if (m === 'bh') return { method: 'bh', b: v.bb, h: v.hh };
    if (m === 'sss') return { method: 'sss', a: v.a, b: v.b, c: v.c };
    if (m === 'sas') return { method: 'sas', a: v.sa, b: v.sb, C: v.sC, angleUnit: u };
    if (m === 'angles') return { method: 'angles', A: v.gA, B: v.gB, side: $('tr-gw').value, value: v.gv, angleUnit: u };
    if (m === 'coords') return { method: 'coords', x1: v.x1, y1: v.y1, x2: v.x2, y2: v.y2, x3: v.x3, y3: v.y3 };
    return { method: 'eq', s: v.es };
  }
  function row(label, val, sub) { return '<tr><td>' + label + '</td><td class="v">' + val + (sub ? '<small>' + sub + '</small>' : '') + '</td></tr>'; }
  function table(head, rows) { return '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ' + esc(head) + '"><table class="ns-t"><thead><tr><th>' + esc(head) + '</th><th>Value</th></tr></thead><tbody>' + rows.join('') + '</tbody></table></div>'; }
  function bhSvg(b, h) {
    var W = 520, H = 300, pad = 50, sc = Math.min((W - 2 * pad) / b, (H - 2 * pad) / h), bw = b * sc, hh = h * sc, x0 = (W - bw) / 2, y0 = (H + hh) / 2, ax = x0 + bw / 2, ay = y0 - hh;
    function lab(x, y, size, wt, fill, txt) { var at = ' x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" text-anchor="middle" font-size="' + size + '" font-weight="' + wt + '"'; return '<text' + at + ' fill="#fff" stroke="#fff" stroke-width="3.5" stroke-linejoin="round">' + txt + '</text><text' + at + ' fill="' + fill + '">' + txt + '</text>'; }
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" class="tri-svg" role="img" aria-label="Triangle with base ' + L(b) + ' and height ' + L(h) + ' drawn to scale" font-family="system-ui,sans-serif"><polygon points="' + x0 + ',' + y0 + ' ' + (x0 + bw) + ',' + y0 + ' ' + ax + ',' + ay + '" fill="rgba(4,59,121,.08)" stroke="#043B79" stroke-width="2.2" stroke-linejoin="round"/><line x1="' + ax + '" y1="' + ay + '" x2="' + ax + '" y2="' + y0 + '" stroke="#B34A00" stroke-width="1.6" stroke-dasharray="5 4"/><polyline points="' + (ax - 12) + ',' + y0 + ' ' + (ax - 12) + ',' + (y0 - 12) + ' ' + ax + ',' + (y0 - 12) + '" fill="none" stroke="#B34A00" stroke-width="1.4"/>' + lab(ax, y0 + 24, 13, 600, '#043B79', 'base b = ' + L(b) + U()) + lab(ax + 46, (ay + y0) / 2, 13, 600, '#B34A00', 'h = ' + L(h) + U()) + '</svg>';
  }
  function render(r, rd) {
    var t = r.tri, an = r.method === 'bh' ? null : r;
    var area = '<div class="tr-sum"><span class="tr-pill hi">area <b class="tr-big">' + L(r.area) + U2() + '</b></span>' + (r.perimeter != null ? '<span class="tr-pill">perimeter <b>' + L(r.perimeter) + U() + '</b></span><span class="tr-pill">semiperimeter <b>' + L(r.semi) + U() + '</b></span>' : '<span class="tr-pill">perimeter <b>needs the other two sides</b></span>') + (r.exact.area ? '<span class="tr-pill">exact area <b>' + esc(r.exact.area) + U2() + '</b></span>' : '') + '</div>';
    var fig = r.method === 'bh' ? bhSvg(rd.vals.bb, rd.vals.hh) : Tri.svg(r.method === 'coords' ? Object.assign({}, t, { pts: r.pts }) : t, { unit: u, dp: Math.min(dp, 4), lenUnit: lu, coords: r.method === 'coords', alt: 'Triangle drawn to scale with area ' + L(r.area) });
    var rows = [row('Area', L(r.area) + U2(), r.exact.area ? 'exact ' + esc(r.exact.area) : '')];
    if (r.perimeter != null) rows.push(row('Perimeter', L(r.perimeter) + U()), row('Semiperimeter', L(r.semi) + U()));
    if (t) rows.push(row('Side a', L(t.a) + U()), row('Side b', L(t.b) + U()), row('Side c', L(t.c) + U()), row('Angle A', ANG(t.A)), row('Angle B', ANG(t.B)), row('Angle C', ANG(t.C)), row('Height onto a', L(t.ha) + U(), '2 \u00d7 area / a'), row('Height onto b', L(t.hb) + U(), '2 \u00d7 area / b'), row('Height onto c', L(t.hc) + U(), '2 \u00d7 area / c'), row('Type', esc(t.class.text)));
    var chk = '';
    if (r.check.length) { var v = r.check.map(function (c) { return c[1]; }), mx = Math.max.apply(0, v), mn = Math.min.apply(0, v), spread = mx > 0 ? (mx - mn) / mx : 0;
      chk = '<details class="tr-more"><summary>Cross-check: ' + r.check.length + ' routes to the same area</summary>' + table('Route', r.check.map(function (c) { return row(c[0], L(c[1]) + U2()); })) + '<p class="note">Largest difference between routes: ' + (spread === 0 ? '0' : Tri.fmt(spread * 100, 3) + ' %') + (spread > 1e-9 ? ' (a nearly flat triangle loses digits in the sine routes first)' : '') + '.</p></details>'; }
    var conv = '';
    if (lu) {
      var au = Tri.areaUnits(r.area, lu), cr = au.map(function (x) { return row(x[0], Tri.fmt(x[1], Math.max(dp, 6) > 10 ? 10 : Math.max(dp, 6))); });
      conv = '<details class="tr-more"><summary>Area in other units</summary>' + table('Area', cr) + '</details>';
      if (r.perimeter != null) { var lu2 = Tri.lenUnits(r.perimeter, lu); conv += '<details class="tr-more"><summary>Perimeter in other units</summary>' + table('Perimeter', lu2.map(function (x) { return row(x[0], Tri.fmt(x[1], Math.max(dp, 6) > 10 ? 10 : Math.max(dp, 6))); })) + '</details>'; }
    } else conv = '<p class="note">Choose a length unit to see the area and perimeter in other units.</p>';
    return '<article class="card tr-sol"><h2>Result</h2>' + area + '<div class="tr-cols"><div class="tr-fig">' + fig + '</div><div>' + table('Area and perimeter', rows) + '</div></div>' + chk + conv + '</article>';
  }
  function stepsFor(r, rd) {
    var S = [], t = r.tri, f6 = function (v) { return Tri.fmt(v, 6); }, sq = function (v) { return Tri.fmt(v * v, dp); };
    var ex = r.exact.area ? ' Exact: ' + r.exact.area + U2() + '.' : '';
    if (r.method === 'bh') { S.push('Area = \u00bd \u00d7 b \u00d7 h = \u00bd \u00d7 ' + L(rd.vals.bb) + ' \u00d7 ' + L(rd.vals.hh) + ' = ' + L(r.area) + U2() + '.' + ex); S.push('The perimeter cannot be found from a base and a height alone: the other two sides are not fixed.'); return S; }
    if (r.method === 'sss' || r.method === 'eq') {
      S.push('Semiperimeter s = (a + b + c) / 2 = (' + L(t.a) + ' + ' + L(t.b) + ' + ' + L(t.c) + ') / 2 = ' + L(t.semi) + U() + '.');
      var p = Tri.sParts(t.a, t.b, t.c); S.push('s \u2212 a = ' + L(p.sa) + ', s \u2212 b = ' + L(p.sb) + ', s \u2212 c = ' + L(p.sc) + '.');
      S.push('Heron: area = \u221a(s (s \u2212 a)(s \u2212 b)(s \u2212 c)) = \u221a(' + L(t.semi) + ' \u00d7 ' + L(p.sa) + ' \u00d7 ' + L(p.sb) + ' \u00d7 ' + L(p.sc) + ') = ' + L(r.area) + U2() + '.' + ex);
      if (r.method === 'eq') S.push('For an equilateral triangle this is (\u221a3 / 4) s\u00b2 = ' + f6(Math.sqrt(3) / 4) + ' \u00d7 ' + sq(t.a) + '. Height = (\u221a3 / 2) s = ' + L(t.ha) + U() + (Tri.exactEqHeight(t.a) ? ' (exact ' + Tri.exactEqHeight(t.a) + ')' : '') + '.');
      S.push('Perimeter = a + b + c = ' + L(r.perimeter) + U() + '. Each height = 2 \u00d7 area / side: ' + L(t.ha) + ', ' + L(t.hb) + ', ' + L(t.hc) + U() + '.'); return S;
    }
    if (r.method === 'sas') {
      S.push('Area = \u00bd a b sin C = \u00bd \u00d7 ' + L(t.a) + ' \u00d7 ' + L(t.b) + ' \u00d7 sin(' + ANG(t.C) + ') = \u00bd \u00d7 ' + L(t.a) + ' \u00d7 ' + L(t.b) + ' \u00d7 ' + f6(Math.sin(t.C)) + ' = ' + L(r.area) + U2() + '.' + ex);
      S.push('Third side by the law of cosines: c\u00b2 = a\u00b2 + b\u00b2 \u2212 2 a b cos C = ' + sq(t.a) + ' + ' + sq(t.b) + ' \u2212 2 \u00d7 ' + L(t.a) + ' \u00d7 ' + L(t.b) + ' \u00d7 ' + f6(Math.cos(t.C)) + ' = ' + sq(t.c) + ', so c = ' + L(t.c) + U() + '.');
      S.push('Perimeter = a + b + c = ' + L(r.perimeter) + U() + '. Semiperimeter = ' + L(r.semi) + U() + '.'); return S;
    }
    if (r.method === 'angles') {
      S.push('Third angle: C = 180\u00b0 \u2212 A \u2212 B = ' + ANG(t.C) + '.'); var ks = rd.side, K = ks.toUpperCase();
      S.push('Law of sines ratio: ' + ks + ' / sin ' + K + ' = ' + L(t[ks]) + ' / sin(' + ANG(t[K]) + ') = ' + f6(t[ks] / Math.sin(t[K])) + '. The sides are ' + L(t.a) + ', ' + L(t.b) + ', ' + L(t.c) + U() + '.');
      S.push('Area = \u00bd a b sin C = ' + L(r.area) + U2() + '. Perimeter = ' + L(r.perimeter) + U() + '. Semiperimeter = ' + L(r.semi) + U() + '.'); return S;
    }
    var v = rd.vals;
    S.push('Shoelace: area = \u00bd |x\u2081(y\u2082 \u2212 y\u2083) + x\u2082(y\u2083 \u2212 y\u2081) + x\u2083(y\u2081 \u2212 y\u2082)| = \u00bd |' + L(v.x1) + '(' + L(v.y2 - v.y3) + ') + ' + L(v.x2) + '(' + L(v.y3 - v.y1) + ') + ' + L(v.x3) + '(' + L(v.y1 - v.y2) + ')| = ' + L(r.area) + U2() + '.' + ex);
    S.push('Side lengths by the distance formula: a = |BC| = ' + L(t.a) + ', b = |AC| = ' + L(t.b) + ', c = |AB| = ' + L(t.c) + U() + '. Perimeter = ' + L(r.perimeter) + U() + '. The vertices run ' + (r.ccw ? 'counter-clockwise' : 'clockwise') + '.');
    return S;
  }
  function run() {
    dp = +$('tr-dp').value; u = st.unit; lu = $('tr-len').value;
    var rd = read();
    ALL.forEach(function (k) { var f = document.querySelector('.tr-f[data-k="' + k + '"]'); if (f) f.classList.remove('used'); });
    if (rd.err) { clearOut(); fail(rd.err, rd.bad); return; }
    var n = Object.keys(rd.vals).length;
    if (n === 0) { clearOut(); fail('', []); return; }
    var r = Tri.solveArea(toInput(rd.vals));
    if (!r.ok) {
      clearOut(); var soft = rd.empty > 0 && /required|Enter all|Both angles/.test(r.error);
      var bad = []; var mm = /^(Base|Height|Side [abc]|Angle [ABC]|Side)\b/.exec(r.error); if (mm && !soft) { var m2 = { Base: 'bb', Height: 'hh', 'Side a': st.m === 'sas' ? 'sa' : 'a', 'Side b': st.m === 'sas' ? 'sb' : 'b', 'Side c': 'c', 'Angle C': 'sC', 'Angle A': 'gA', 'Angle B': 'gB', Side: st.m === 'angles' ? 'gv' : 'es' }[mm[1]]; if (m2) bad.push(m2); }
      fail(soft ? '' : r.error, bad); out.innerHTML = soft ? '<p class="note tr-status">' + esc(r.error) + '</p>' : ''; return;
    }
    fail('', []);
    FIELDS[st.m].forEach(function (k) { var f = document.querySelector('.tr-f[data-k="' + k + '"]'); if (f) f.classList.add('used'); });
    out.innerHTML = r.notes.map(function (t) { return '<div class="tr-note">' + esc(t) + '</div>'; }).join('') + render(r, rd);
    $('tr-steps').innerHTML = '<ol class="steps">' + stepsFor(r, Object.assign({ side: $('tr-gw').value }, rd)).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ol>'; $('tr-work-card').hidden = false;
    $('tr-dl-card').hidden = false; last = { r: r, inp: rd.vals, unit: u, lu: lu, dp: dp };
  }
  function rowsOf(l) {
    var r = l.r, t = r.tri, o = [['Method', r.method], ['Angle unit', l.unit === 'rad' ? 'radians' : 'degrees'], ['Length unit', l.lu || 'unitless'], ['Area', Tri.fmt(r.area, 12)]];
    if (r.exact.area) o.push(['Exact area', r.exact.area]);
    if (r.perimeter != null) o.push(['Perimeter', Tri.fmt(r.perimeter, 12)], ['Semiperimeter', Tri.fmt(r.semi, 12)]);
    if (t) { o.push(['Side a', Tri.fmt(t.a, 12)], ['Side b', Tri.fmt(t.b, 12)], ['Side c', Tri.fmt(t.c, 12)]); ['A', 'B', 'C'].forEach(function (k) { o.push(['Angle ' + k + ' (' + (l.unit === 'rad' ? 'rad' : 'deg') + ')', Tri.fmt(Tri.fromRad(t[k], l.unit), 12)]); }); o.push(['Height onto a', Tri.fmt(t.ha, 12)], ['Height onto b', Tri.fmt(t.hb, 12)], ['Height onto c', Tri.fmt(t.hc, 12)]); }
    if (l.lu) { Tri.areaUnits(r.area, l.lu).forEach(function (x) { o.push(['Area in ' + x[0], Tri.fmt(x[1], 12)]); }); if (r.perimeter != null) Tri.lenUnits(r.perimeter, l.lu).forEach(function (x) { o.push(['Perimeter in ' + x[0], Tri.fmt(x[1], 12)]); }); }
    return o;
  }
  function csvq(v) { v = String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  function expTxt(l) { return 'Elecmetric - Triangle Area & Perimeter Calculator\n' + rowsOf(l).map(function (r) { return r[0] + ': ' + r[1]; }).join('\n') + '\n'; }
  function expCsv(l) { return 'Field,Value\n' + rowsOf(l).map(function (r) { return csvq(r[0]) + ',' + csvq(r[1]); }).join('\n') + '\n'; }
  function expJson(l) { var o = { tool: 'Triangle Area & Perimeter Calculator' }; rowsOf(l).forEach(function (r) { o[r[0]] = r[1]; }); return JSON.stringify(o, null, 2) + '\n'; }
  function download(name, mime, text) { var a = document.createElement('a'), uu = URL.createObjectURL(new Blob([text], { type: mime })); a.href = uu; a.download = name; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(uu); }, 500); say('Downloaded ' + name); }
  function copy(t) { var d = function () { say('Copied'); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(d, d); else { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); d(); } }
  function saveHist() { try { localStorage.setItem(HKEY, JSON.stringify(hist)); } catch (e) {} }
  function drawHist() { $('tr-hist').innerHTML = hist.length ? hist.map(function (h, i) { return '<li><button type="button" class="chipb" data-h="' + i + '">' + esc(h.text) + '</button></li>'; }).join('') : '<li class="note">No saved calculations yet. Press Save to history.</li>'; $('tr-hclear').hidden = !hist.length; }
  function addHist() { if (!last) return; var nm = { bh: 'Base-height', sss: 'Sides', sas: 'SAS', angles: 'Angles', coords: 'Points', eq: 'Equilateral' }[last.r.method], t = nm + ': ' + FIELDS[st.m].map(function (k) { return k + ' ' + last.inp[k]; }).join(', ') + ' \u2192 area ' + Tri.fmt(last.r.area, 4); hist = hist.filter(function (h) { return h.text !== t; }); hist.unshift({ text: t, d: fields() }); hist = hist.slice(0, 10); saveHist(); drawHist(); say('Saved to history'); }
  $('tr').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.dl && last) { if (b.dataset.dl === 'txt') download('triangle-area-perimeter.txt', 'text/plain', expTxt(last)); if (b.dataset.dl === 'csv') download('triangle-area-perimeter.csv', 'text/csv', expCsv(last)); if (b.dataset.dl === 'json') download('triangle-area-perimeter.json', 'application/json', expJson(last)); return; }
    if (b.dataset.act === 'save') { addHist(); return; } if (b.dataset.act === 'copy' && last) { copy(expTxt(last)); return; } if (b.dataset.act === 'print') { window.print(); return; }
    if (b.dataset.act === 'hclear') { hist = []; saveHist(); drawHist(); return; }
    if (b.dataset.h !== undefined) { var h = hist[+b.dataset.h]; if (h) load(h.d); return; }
    if (b.dataset.ex) { load(JSON.parse(b.dataset.ex)); return; }
    if (b.dataset.act === 'reset') { load(DEF); return; }
    if (b.dataset.act === 'clear') { ALL.forEach(function (k) { $('tr-' + k).value = ''; }); run(); $('tr-' + FIELDS[st.m][0]).focus(); }
  });
  ALL.forEach(function (k) { $('tr-' + k).addEventListener('input', run); });
  $('tr-len').addEventListener('change', run); $('tr-dp').addEventListener('change', run); $('tr-gw').addEventListener('change', run);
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
const outDir = path.join(root, 'calculators', 'triangle-area-perimeter-calculator');
fs.mkdirSync(outDir, { recursive: true });
h = require('./triangle_modes_patch.js')(h, 'triangle-area-perimeter-calculator');
fs.writeFileSync(path.join(outDir, 'index.html'), h);
console.log('wrote ' + path.relative(root, path.join(outDir, 'index.html')) + ' (' + h.length + ' bytes)');
