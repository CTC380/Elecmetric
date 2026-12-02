/* Builds calculators/right-triangle-solver/index.html (Triangle Calculator, Mode 02: Right Triangle Calculator).
   Shell from calculators/bcd-converter/index.html; engine tools/triangle_engine.js inlined unchanged.  Run from the repository root:  node tools/right_triangle_page.js */
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const T = require('./triangle_engine.js');
const shell = fs.readFileSync(path.join(root, 'calculators', 'bcd-converter', 'index.html'), 'utf8');
const engine = fs.readFileSync(path.join(__dirname, 'triangle_engine.js'), 'utf8');
const TITLE = 'Right Triangle Solver: Sides, Angles, Area | Elecmetric';
const DESC = 'Solve a right triangle from any two values: legs, hypotenuse, angle, area or perimeter. Sides, angles, sin cos tan, area and steps.';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const f4 = (v) => T.fmt(v, 4), deg = (v) => T.fromRad(v, 'deg');
const ex = T.solveRight({ a: 3, b: 4 }).solution, e30 = T.solveRight({ c: 10, A: 30 }).solution;
const CSS = `#tr .ns-card{padding:16px 16px 18px}#tr .ns-l,#tr label.ns-l{display:block;font-weight:600;font-size:13px;margin:0 0 4px}#tr .ns-in,#tr .ns-sel{display:block;width:100%;box-sizing:border-box;font:500 18px/1.3 var(--mono);padding:10px 12px;min-height:48px;border-radius:8px;border:1px solid var(--line);background:var(--field);color:var(--ink)}#tr .ns-sel{font:500 15px var(--body)}#tr .ns-in:focus,#tr .ns-sel:focus{outline:2px solid var(--gold);outline-offset:1px}#tr .ns-in.bad{border-color:var(--err)}#tr .ns-msg{min-height:1.4em;margin:8px 0 4px;color:var(--err)}#tr .ns-act{display:flex;flex-wrap:wrap;gap:8px;margin:4px 0 10px;align-items:center}#tr .btn2,#tr .chipb{font:600 13px var(--body);color:var(--ink);background:var(--surface);border:1px solid var(--line);border-radius:6px;padding:8px 12px;min-height:38px;cursor:pointer}#tr .btn2:hover,#tr .chipb:hover{background:var(--field)}#tr .chipb{border-radius:999px;padding:5px 12px;min-height:32px;font-weight:500;margin:3px 4px 3px 0}#tr .btn2:focus-visible,#tr .chipb:focus-visible{outline:2px solid var(--gold);outline-offset:2px}#tr .ns-try{margin:12px 0 0;padding-top:10px;border-top:1px solid var(--line)}#tr .tr-grid{display:grid;gap:12px;grid-template-columns:repeat(4,1fr);margin:14px 0 4px}#tr .tr-f[hidden]{display:none}#tr .tr-role{display:block;font-size:12px;color:var(--muted);min-height:1.2em;margin-top:3px}#tr .tr-f.used .tr-role{color:var(--navy);font-weight:600}#tr .tr-f.used .ns-in{border-color:var(--navy)}#tr .tr-opts{display:grid;gap:12px;grid-template-columns:1.4fr 1fr 1fr;margin:14px 0 0;align-items:end}#tr .tr-opts .mseg button{flex:1 1 90px}#tr .tr-status{margin:10px 0 0;font-size:14px}#tr .tr-status b{font-family:var(--mono);color:var(--num)}#tr .tr-note{border-left:4px solid var(--gold);background:var(--gold-fill);padding:8px 12px;margin:10px 0;border-radius:0 6px 6px 0;font-size:14px}#tr .tr-sol{margin:14px 0}#tr .tr-sol h2{margin:0 0 4px}#tr .tr-cols{display:grid;gap:18px;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);align-items:start}#tr .tr-fig{background:var(--field);border:1px solid var(--line);border-radius:8px;padding:6px}#tr .tr-fig svg{display:block;width:100%;height:auto}#tr .tr-sum{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}#tr .tr-pill{border:1px solid var(--line);background:var(--field);border-radius:999px;padding:3px 12px;font-size:13px}#tr .tr-pill b{font-family:var(--mono);color:var(--num)}#tr .tr-pill.hi{border-color:var(--gold);background:var(--gold-fill)}#tr table.ns-t{margin:6px 0 10px}#tr table.ns-t th,#tr table.ns-t td{padding:6px 10px;text-align:left;font-size:14px}#tr table.ns-t td.v{font:600 15px var(--mono);color:var(--num);white-space:nowrap}#tr table.ns-t td.v small{display:block;font:500 11px var(--mono);color:var(--muted)}#tr table.ns-t td.g{font-size:12px;color:var(--muted)}#tr table.ns-t tr.giv td.v{background:var(--gold-fill)}#tr details.tr-more{border:1px solid var(--line);border-radius:8px;padding:0 12px;margin:8px 0;background:var(--surface)}#tr details.tr-more summary{cursor:pointer;padding:8px 0;font-weight:600;font-size:14px}#tr ol.steps{font:14px/1.55 var(--mono);padding-left:26px}#tr ol.steps li{overflow-wrap:anywhere;margin:0 0 4px}#tr h3{margin:14px 0 4px}#tr .nu-hist{list-style:none;margin:0 0 8px;padding:0}#tr .tr-err{color:var(--err);font-weight:600}.sr-only{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}code{font-family:var(--mono)}[hidden]{display:none!important}@media(max-width:820px){#tr .tr-cols{grid-template-columns:1fr}#tr .tr-opts{grid-template-columns:1fr 1fr}#tr .tr-opts>:first-child{grid-column:1/-1}}@media(max-width:820px){#tr .tr-grid{grid-template-columns:repeat(3,1fr)}}@media(max-width:560px){#tr .tr-grid{grid-template-columns:1fr 1fr}}#tr table.rt td.v{white-space:normal}#tr .tr-two{display:grid;gap:14px;grid-template-columns:1fr 1fr}@media(max-width:700px){#tr .tr-two{grid-template-columns:1fr}}@media print{header,.fb,#related,#faq,#cases,#special,#validation,#example,#verification,#limits,.ns-try,.ns-act,.ns-card,.jump,footer,.totop,.crumbs{display:none!important}#tr #tr-in{display:none}}`;
let NV = 290; try { NV = require('../tests/right_vectors.json').rows.length; } catch (e) {}
const FIELDS = [['a', 'Leg a (opposite A)'], ['b', 'Leg b (opposite B)'], ['c', 'Hypotenuse c'], ['A', 'Angle A'], ['B', 'Angle B'], ['K', 'Area'], ['P', 'Perimeter']];
const field = (k, lab) => `<div class="tr-f" data-k="${k}"><label for="tr-${k}" class="ns-l" id="tr-${k}-l">${lab}</label><input id="tr-${k}" class="ns-in" type="text" inputmode="decimal" autocomplete="off" autocorrect="off" spellcheck="false" aria-describedby="tr-msg" placeholder="${/[abcPK]/.test(k) ? (k === 'K' ? 'area' : 'length') : 'angle'}"><span class="tr-role" id="tr-${k}-r"></span></div>`;
const chip = (cfg, o, label) => `<button type="button" class="chipb" data-ex='${JSON.stringify(Object.assign({ cfg: cfg, unit: 'deg' }, o))}'>${label}</button>`;
const WIDGET = `<div id="tr"><section class="card ns-card" id="tr-in" aria-label="Right triangle inputs">
<span class="ns-l" id="tr-cfg-l">What do you know?</span><div class="mseg" role="radiogroup" aria-labelledby="tr-cfg-l" id="tr-cfg"></div>
<p class="note" id="tr-cfg-hint"></p>
<div class="tr-grid">${FIELDS.map((f) => field(f[0], f[1])).join('')}</div>
<div class="tr-opts"><div><span class="ns-l" id="tr-unit-l">Angle unit</span><div class="mseg" role="radiogroup" aria-labelledby="tr-unit-l" id="tr-unit"></div></div>
<div><label class="ns-l" for="tr-len">Length unit</label><select id="tr-len" class="ns-sel"><option value="">Unitless</option><option value="mm">mm</option><option value="cm">cm</option><option value="m">m</option><option value="in">inches</option><option value="ft">feet</option></select></div>
<div><label class="ns-l" for="tr-dp">Decimal places</label><select id="tr-dp" class="ns-sel"><option value="2">2</option><option value="3">3</option><option value="4" selected>4</option><option value="6">6</option><option value="8">8</option><option value="10">10</option><option value="12">12</option></select></div></div>
<p class="note ns-msg" id="tr-msg" role="status"></p>
<div class="ns-act"><button type="button" class="btn2" data-act="reset">Reset</button><button type="button" class="btn2" data-act="clear">Clear values</button></div>
<div class="ns-try" id="tr-try"><span class="ns-l">Try</span>
${chip('legs', { a: '3', b: '4' }, '3, 4 (legs)')}${chip('legs', { a: '5', b: '12' }, '5, 12 (legs)')}${chip('leghyp', { a: '8', c: '17' }, 'leg 8, hypotenuse 17')}${chip('legang', { a: '1', A: '30' }, '30-60-90 (a 1, A 30°)')}${chip('legs', { a: '1', b: '1' }, '45-45-90 (1, 1)')}${chip('hypang', { c: '10', A: '30' }, 'c 10, A 30°')}${chip('auto', { a: '4', B: '30' }, 'a 4, B 30°')}${chip('arealeg', { K: '24', a: '6' }, 'area 24, leg 6')}${chip('perimang', { P: '30', A: '36.8699' }, 'perimeter 30, A 36.87°')}${chip('auto', { c: '5', K: '6' }, 'c 5, area 6')}${chip('auto', { K: '6', P: '12' }, 'area 6, perimeter 12')}${chip('hypang', { c: '5', A: 'pi/6', unit: 'rad' }, 'c 5, A π/6 rad')}${chip('leghyp', { a: '5', c: '3' }, 'leg 5, hyp 3 (invalid)')}${chip('auto', { A: '30', B: '60' }, 'A 30°, B 60° (invalid)')}</div>
<noscript><p class="note">This tool needs JavaScript. Nothing is sent anywhere.</p></noscript></section>
<div id="tr-out" aria-live="polite"></div>
<section class="card" id="tr-dl-card" hidden><div class="ns-act"><span class="ns-l">Export</span><button type="button" class="btn2" data-dl="txt">TXT</button><button type="button" class="btn2" data-dl="csv">CSV</button><button type="button" class="btn2" data-dl="json">JSON</button><button type="button" class="btn2" data-act="copy">Copy results</button><button type="button" class="btn2" data-act="print">Print report</button><button type="button" class="btn2" data-act="save">Save to history</button></div><p class="sr-only" id="tr-note" role="status" aria-live="polite"></p></section>
<section class="card" id="tr-work-card" hidden><h2>Working</h2><div id="tr-steps"></div></section>
<section class="card"><h2>History</h2><ul class="nu-hist" id="tr-hist"></ul><button type="button" class="btn2" id="tr-hclear" data-act="hclear" hidden>Clear history</button><p class="note">Kept only in this browser. Up to 10 calculations.</p></section></div>`;

const STATIC = `
<section id="cases"><h2>What you can solve from</h2>
<p>A right triangle has one angle fixed at 90°, so two more values are enough. Name the legs a and b, the hypotenuse c (opposite the right angle), and the acute angles A (opposite a) and B (opposite b).</p>
<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: input pairs and methods"><table><thead><tr><th>You know</th><th>How the rest follows</th></tr></thead><tbody>
<tr><td>Two legs</td><td>c = √(a² + b²), then A = atan(a / b)</td></tr>
<tr><td>A leg and the hypotenuse</td><td>other leg = √(c² − leg²), then sin A = a / c</td></tr>
<tr><td>A leg and an acute angle</td><td>tangent, sine or cosine of the angle, depending on whether the leg is opposite or next to it</td></tr>
<tr><td>The hypotenuse and an acute angle</td><td>a = c sin A, b = c cos A</td></tr>
<tr><td>The area and a leg</td><td>other leg = 2 × area / leg</td></tr>
<tr><td>The area and an angle</td><td>a² = 2 × area × tan A</td></tr>
<tr><td>The area and the hypotenuse</td><td>a + b = √(c² + 4K), a − b = √(c² − 4K)</td></tr>
<tr><td>The perimeter and an angle</td><td>c = P / (1 + sin A + cos A)</td></tr>
<tr><td>The perimeter and a leg</td><td>other leg = P (P − 2a) / (2 (P − a))</td></tr>
<tr><td>The perimeter and the hypotenuse, or the area and the perimeter</td><td>the legs are the two roots of a quadratic</td></tr></tbody></table></div>
<p class="note">Two acute angles alone fix the shape of a right triangle but not its size (they always total 90°), so they are refused.</p></section>
<section id="trig"><h2>Sine, cosine and tangent</h2>
<p>For an acute angle θ: sin θ = opposite / hypotenuse, cos θ = adjacent / hypotenuse, tan θ = opposite / adjacent. Their reciprocals are csc θ = hypotenuse / opposite, sec θ = hypotenuse / adjacent and cot θ = adjacent / opposite. The result shows all six for both acute angles, each as a fraction of the sides and as a decimal. Since A + B = 90°, sin A = cos B and tan A = cot B.</p></section>
<section id="special"><h2>Special right triangles</h2>
<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: special right triangles"><table><thead><tr><th>Triangle</th><th>Side ratio</th><th>Example</th></tr></thead><tbody>
<tr><td>30°-60°-90°</td><td>1 : √3 : 2</td><td>a = 1 gives b = ${f4(T.solveRight({ a: 1, A: 30 }).solution.b)} and c = 2</td></tr>
<tr><td>45°-45°-90°</td><td>1 : 1 : √2</td><td>legs 1 give c = ${f4(Math.SQRT2)}</td></tr>
<tr><td>3-4-5</td><td>3 : 4 : 5</td><td>legs 3 and 4 give c = 5</td></tr>
<tr><td>5-12-13</td><td>5 : 12 : 13</td><td>legs 5 and 12 give c = 13</td></tr></tbody></table></div>
<p>Whole-number sides that satisfy a² + b² = c² are Pythagorean triples. The result names a triple when your sides are whole numbers and says whether it is primitive (no common factor) or a multiple of a smaller one, such as 6-8-10.</p></section>
<section id="validation"><h2>What the calculator checks</h2>
<ul><li>Exactly two values are required. Three or more are refused, because the extras would not be cross-checked.</li>
<li>Lengths, area and perimeter must be greater than zero. Acute angles must be above 0° and below 90° (π/2 radians).</li>
<li>A leg must be shorter than the hypotenuse.</li>
<li>With the area and the hypotenuse, the area cannot exceed c²/4 (the isosceles triangle). With the perimeter and the hypotenuse, the perimeter must lie between 2c and c(1 + √2). With a leg and the perimeter, the perimeter must exceed twice the leg. With the area and the perimeter, the area is capped at the isosceles value for that perimeter. Outside these limits no right triangle exists, and the page says which limit was crossed.</li>
<li>When two mirror-image triangles fit (area with hypotenuse, perimeter with hypotenuse, area with perimeter), the longer leg is called a and the page says so.</li></ul>
<p class="note">Values are held unrounded and rounded only for display. The right angle is exact; the two acute angles come from the sides with atan2, so very thin triangles keep their digits.</p></section>
<section id="example"><h2>Worked example</h2>
<p>Legs a = 3 and b = 4.</p>
<ol class="steps"><li>c² = a² + b² = 9 + 16 = 25, so c = 5.</li>
<li>tan A = a / b = 0.75, so A = ${f4(deg(ex.A))}°, and B = 90° − A = ${f4(deg(ex.B))}°.</li>
<li>sin A = 3/5 = 0.6, cos A = 4/5 = 0.8, tan A = 3/4 = 0.75.</li>
<li>Area = ½ × 3 × 4 = 6. Perimeter = 12. Altitude to the hypotenuse = 3 × 4 / 5 = 2.4.</li></ol>
<p>A second example, from the hypotenuse and an angle: c = 10 and A = 30° give a = 10 sin 30° = ${f4(e30.a)} and b = 10 cos 30° = ${f4(e30.b)}.</p></section>
<section id="verification"><h2>How this page is checked</h2>
<p class="note">Engineering reference. The solver is run against ${NV} reference cases covering all 20 input pairs, in which the legs are found by numerical root-finding on the defining equations in 50-digit arithmetic. That is a different route from the closed forms used here. The same author wrote both, so this is not an independent review.</p></section>
<section id="limits"><h2>Limits of this calculator</h2>
<p>All lengths share one unit and are not converted; the unit you pick only labels the results. Exact forms such as √2 are given for integer or two-decimal sides. Results are for study and estimating, not a substitute for a survey or design check.</p></section>
<section id="faq"><h2>Questions</h2>
<h3>Which two values do I need?</h3><p>Any two that fix the size: two legs, a leg and the hypotenuse, a side and an acute angle, or the area or perimeter combined with one angle or side. Two angles alone are not enough.</p>
<h3>Why is the hypotenuse always the longest side?</h3><p>It sits opposite the largest angle, 90°. The other two angles are acute, so their opposite sides are shorter.</p>
<h3>What is the Pythagorean theorem?</h3><p>In a right triangle the square of the hypotenuse equals the sum of the squares of the legs: a² + b² = c².</p>
<h3>Can I enter angles in radians?</h3><p>Yes. Switch to Radians and type a number such as 0.5236 or an expression such as pi/6.</p>
<h3>Which leg is a and which is b?</h3><p>Leg a is opposite angle A and leg b is opposite angle B. The right angle is at C, opposite the hypotenuse c.</p>
<h3>Why does it say no right triangle exists?</h3><p>Some pairs have limits. For a hypotenuse of 5 the area cannot exceed 6.25, because the isosceles triangle has the largest area. The message names the limit you crossed.</p>
<h3>Is anything sent to a server?</h3><p>The calculator runs in your browser. This page also loads Google Tag Manager; data collected by tags depends on its configuration.</p></section>
<section id="related"><h2>Related Calculators and Tools</h2><p><a class="chip" href="../universal-triangle-solver/">Universal Triangle Solver</a><a class="chip" href="../pythagorean-theorem-calculator/">Pythagorean Theorem Calculator</a><a class="chip" href="../trig-functions/">Trigonometric Functions</a><a class="chip" href="../triangle-calculator/">Triangle Calculator (three sides)</a><a class="chip" href="../area-calculator/">Area Calculator</a><a class="chip" href="../circle-calculator/">Circle Calculator</a><a class="chip" href="../square-root-calculator/">Square Root Calculator</a><a class="chip" href="../scientific-calculator/">Scientific Calculator</a><a class="chip" href="../../converters/degrees-to-radians.html">Degrees to Radians</a><a class="chip" href="../../converters/radians-to-degrees.html">Radians to Degrees</a></p></section>`;

const MAIN = `<main class="w"><nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="../../">Home</a></li><li><a href="../../categories/mathematics/">Mathematics</a></li><li><a href="../../categories/mathematics/#geometry">Geometry</a></li><li><span aria-current="page">Right Triangle Calculator</span></li></ol></nav><h1>Right Triangle Solver</h1><p class="lede">Solve a right triangle from any two values: the legs, the hypotenuse, an acute angle, the area or the perimeter. You get every side and angle, sine, cosine and tangent, area, perimeter and the working. Calculate. Solve. Visualise.</p><nav class="jump" aria-label="On this page"><a class="chip" href="#cases">What you can solve from</a><a class="chip" href="#trig">Sin, cos, tan</a><a class="chip" href="#special">Special triangles</a><a class="chip" href="#validation">Validation</a><a class="chip" href="#example">Worked example</a><a class="chip" href="#faq">FAQ</a><a class="chip" href="#related">Related</a></nav>${WIDGET}${STATIC}</main>`;

const PAGE_JS = String.raw`
(function () {
  var $ = function (id) { return document.getElementById(id); }, Tri = window.Tri, DEGS = Tri.DEG;
  var K = ['a', 'b', 'c', 'A', 'B', 'K', 'P'];
  var CFG = [['auto', 'Auto-detect'], ['legs', 'Two legs'], ['leghyp', 'Leg + hypotenuse'], ['legang', 'Leg + angle'], ['hypang', 'Hypotenuse + angle'], ['arealeg', 'Area + leg'], ['perimang', 'Perimeter + angle']];
  var SHOW = { auto: K, legs: ['a', 'b'], leghyp: ['a', 'c'], legang: ['a', 'A'], hypang: ['c', 'A'], arealeg: ['K', 'a'], perimang: ['P', 'A'] };
  var HINT = { auto: 'Fill any two of the seven fields. The case is detected for you. Two acute angles alone are not enough.', legs: 'Both legs. The hypotenuse and angles follow.', leghyp: 'One leg and the hypotenuse. Use Auto-detect for leg b.', legang: 'One leg and an acute angle. Use Auto-detect for other combinations of leg and angle.', hypang: 'The hypotenuse and an acute angle.', arealeg: 'The area and one leg.', perimang: 'The perimeter and an acute angle.' };
  var DEF = { cfg: 'legs', unit: 'deg', a: '3', b: '4', c: '', A: '', B: '', K: '', P: '', len: '', dp: '4' };
  var PAIRNAME = { 'a,b': 'two legs', 'a,c': 'a leg and the hypotenuse', 'b,c': 'a leg and the hypotenuse', 'a,A': 'a leg and an acute angle', 'a,B': 'a leg and an acute angle', 'b,A': 'a leg and an acute angle', 'b,B': 'a leg and an acute angle', 'c,A': 'the hypotenuse and an acute angle', 'c,B': 'the hypotenuse and an acute angle', 'a,K': 'a leg and the area', 'b,K': 'a leg and the area', 'c,K': 'the hypotenuse and the area', 'A,K': 'an acute angle and the area', 'B,K': 'an acute angle and the area', 'a,P': 'a leg and the perimeter', 'b,P': 'a leg and the perimeter', 'c,P': 'the hypotenuse and the perimeter', 'A,P': 'an acute angle and the perimeter', 'B,P': 'an acute angle and the perimeter', 'K,P': 'the area and the perimeter' };
  var st = { cfg: 'legs', unit: 'deg' }, last = null, hist = [], HKEY = 'em-right-triangle-history';
  try { hist = JSON.parse(localStorage.getItem(HKEY) || '[]'); if (!Array.isArray(hist)) hist = []; } catch (e) { hist = []; }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function say(t) { $('tr-note').textContent = t; }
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
    ['A', 'B'].forEach(function (k) { var el = $('tr-' + k), p = Tri.parseNum(el.value, st.unit === 'rad'); if (p.v !== undefined && !p.error) el.value = Tri.fmt(v === 'rad' ? p.v * DEGS : (st.unit === 'rad' ? p.v / DEGS : p.v), 10); });
    st.unit = v; markUnit(); run();
  }
  function layout() {
    var vis = SHOW[st.cfg] || K;
    K.forEach(function (k) { document.querySelector('.tr-f[data-k="' + k + '"]').hidden = vis.indexOf(k) < 0; });
    $('tr-cfg-hint').textContent = HINT[st.cfg]; markCfg();
  }
  function fields() { var d = {}; K.forEach(function (k) { d[k] = $('tr-' + k).value; }); d.cfg = st.cfg; d.unit = st.unit; d.len = $('tr-len').value; d.dp = $('tr-dp').value; return d; }
  function load(d) {
    d = Object.assign({}, { a: '', b: '', c: '', A: '', B: '', K: '', P: '', len: $('tr-len').value, dp: $('tr-dp').value }, d);
    st.cfg = d.cfg || 'auto'; st.unit = d.unit || 'deg'; K.forEach(function (k) { $('tr-' + k).value = d[k] == null ? '' : d[k]; });
    $('tr-len').value = d.len; $('tr-dp').value = d.dp; markUnit(); layout(); run();
  }
  var dp = 4, u = 'deg', lu = '';
  function L(v) { return Tri.fmt(v, dp); }
  function ANG(v) { return Tri.fmt(Tri.fromRad(v, u), dp) + (u === 'deg' ? '\u00b0' : ' rad'); }
  function ANGO(v) { return Tri.fmt(Tri.fromRad(v, u === 'deg' ? 'rad' : 'deg'), dp) + (u === 'deg' ? ' rad' : '\u00b0'); }
  function U() { return lu ? ' ' + lu : ''; } function U2() { return lu ? ' ' + lu + '\u00b2' : ''; }
  var out = $('tr-out');
  function clearOut() { out.innerHTML = ''; $('tr-dl-card').hidden = true; $('tr-work-card').hidden = true; last = null; }
  function fail(msg, bad) { $('tr-msg').textContent = msg || ''; K.forEach(function (k) { var el = $('tr-' + k), b = !!(bad && bad.indexOf(k) >= 0); el.classList.toggle('bad', b); el.setAttribute('aria-invalid', String(b)); }); $('tr-work-card').hidden = true; $('tr-dl-card').hidden = true; last = null; }
  function read() {
    var vals = {}, bad = [], vis = SHOW[st.cfg] || K, err = '', NM = { a: 'Leg a', b: 'Leg b', c: 'Hypotenuse c', K: 'Area', P: 'Perimeter' };
    vis.forEach(function (k) {
      var isAng = k === 'A' || k === 'B', p = Tri.parseNum($('tr-' + k).value, isAng && u === 'rad');
      if (p.empty) return;
      if (p.error) { if (!err) err = (isAng ? 'Angle ' + k : NM[k]) + ': ' + p.error; bad.push(k); return; }
      vals[k] = p.v;
    });
    return { vals: vals, bad: bad, err: err };
  }
  function row(label, val, sub, tag) { return '<tr><td>' + label + '</td><td class="v">' + val + (sub ? '<small>' + sub + '</small>' : '') + '</td><td class="g">' + (tag || '') + '</td></tr>'; }
  function table(head, rows, cls) { return '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ' + esc(head) + '"><table class="ns-t ' + (cls || '') + '"><thead><tr><th>' + esc(head) + '</th><th>Value</th><th></th></tr></thead><tbody>' + rows.join('') + '</tbody></table></div>'; }
  function frac(n, d, v) { return '<small>' + n + ' / ' + d + '</small>'; }

  function render(r) {
    var s = r.solution, x = r.extra, g = r.given, isG = function (k) { return g.indexOf(k) >= 0; };
    var legsOk = r.pair === 'a,b', exC = null;
    if (r.pair === 'a,b') exC = Tri.exactPyth('hyp', s.a, s.b); else if (r.pair === 'a,c') exC = Tri.exactPyth('leg', s.c, s.a); else if (r.pair === 'b,c') exC = Tri.exactPyth('leg', s.c, s.b);
    var exTxt = exC && !/^\d+$/.test(exC.text) ? 'exact ' + exC.text : '';
    var unk = r.pair === 'a,b' ? 'c' : r.pair === 'a,c' ? 'b' : r.pair === 'b,c' ? 'a' : '';
    var rows1 = [row('Leg a', L(s.a) + U(), unk === 'a' ? exTxt : '', isG('a') ? 'given' : 'calculated'), row('Leg b', L(s.b) + U(), unk === 'b' ? exTxt : '', isG('b') ? 'given' : 'calculated'), row('Hypotenuse c', L(s.c) + U(), unk === 'c' ? exTxt : '', isG('c') ? 'given' : 'calculated'),
      row('Angle A', ANG(s.A), ANGO(s.A), isG('A') ? 'given' : 'calculated'), row('Angle B', ANG(s.B), ANGO(s.B), isG('B') ? 'given' : 'calculated'), row('Angle C', u === 'deg' ? '90\u00b0' : ANG(s.C), u === 'deg' ? '1.5708 rad' : '90\u00b0', 'right angle')];
    var rows2 = [row('Area', L(s.area) + U2(), '', isG('K') ? 'given' : ''), row('Perimeter', L(s.perimeter) + U(), '', isG('P') ? 'given' : ''), row('Altitude to the hypotenuse', L(x.altitude) + U(), 'a b / c'), row('Hypotenuse segment next to B', L(x.segB) + U(), 'a\u00b2 / c'), row('Hypotenuse segment next to A', L(x.segA) + U(), 'b\u00b2 / c'), row('Inradius r', L(s.r) + U(), '(a + b \u2212 c) / 2'), row('Circumradius R', L(s.R) + U(), 'c / 2 (median to the hypotenuse)'), row('Type', esc(s.class.text), '')];
    if (s.class.special) rows2.push(row('Special', esc(s.class.special), ''));
    if (r.triple) rows2.push(row('Pythagorean triple', r.triple.text, r.triple.primitive ? 'primitive' : 'multiple of a smaller triple (\u00d7' + r.triple.factor + ')'));
    var names = [['sin', 'sin', 'opposite / hypotenuse', 'a / c', 'b / c'], ['cos', 'cos', 'adjacent / hypotenuse', 'b / c', 'a / c'], ['tan', 'tan', 'opposite / adjacent', 'a / b', 'b / a'], ['csc', 'csc', 'hypotenuse / opposite', 'c / a', 'c / b'], ['sec', 'sec', 'hypotenuse / adjacent', 'c / b', 'c / a'], ['cot', 'cot', 'adjacent / opposite', 'b / a', 'a / b']];
    var trig = '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: trigonometric ratios"><table class="ns-t"><thead><tr><th>Ratio</th><th>Angle A (' + ANG(s.A) + ')</th><th>Angle B (' + ANG(s.B) + ')</th></tr></thead><tbody>' + names.map(function (n) { return '<tr><td>' + n[1] + ' <small class="g">' + n[2] + '</small></td><td class="v">' + L(r.ratios.A[n[0]]) + '<small>' + n[3] + '</small></td><td class="v">' + L(r.ratios.B[n[0]]) + '<small>' + n[4] + '</small></td></tr>'; }).join('') + '</tbody></table></div>';
    var chk = '<p class="note">Pythagoras check: a\u00b2 + b\u00b2 = ' + Tri.fmt(s.a * s.a, dp) + ' + ' + Tri.fmt(s.b * s.b, dp) + ' = ' + Tri.fmt(s.a * s.a + s.b * s.b, dp) + ' and c\u00b2 = ' + Tri.fmt(s.c * s.c, dp) + '.</p>';
    var svg = Tri.svg(s, { unit: u, dp: Math.min(dp, 4), lenUnit: lu, alt: 'Right triangle drawn to scale: legs ' + L(s.a) + ' and ' + L(s.b) + ', hypotenuse ' + L(s.c) });
    return '<article class="card tr-sol"><h2>Solution</h2><div class="tr-sum"><span class="tr-pill hi"><b>' + esc(s.class.text) + '</b></span><span class="tr-pill">hypotenuse <b>' + L(s.c) + U() + '</b></span><span class="tr-pill">area <b>' + L(s.area) + U2() + '</b></span></div>' +
      '<div class="tr-cols"><div class="tr-fig">' + svg + '</div><div>' + table('Sides and angles', rows1) + table('Area and more', rows2) + chk + '</div></div>' +
      '<details class="tr-more" open><summary>Sine, cosine and tangent</summary>' + trig + '</details></article>';
  }

  function stepsFor(r) {
    var s = r.solution, p = r.pair, S = [], sq = function (v) { return Tri.fmt(v * v, dp); }, f6 = function (v) { return Tri.fmt(v, 6); };
    var M = function (n) { return n === 'a' ? 'a' : n === 'b' ? 'b' : n; };
    var pa = function (k) { return 'ABC'['abc'.indexOf(k)]; };
    switch (p) {
      case 'a,b': S.push('Pythagoras: c\u00b2 = a\u00b2 + b\u00b2 = ' + sq(s.a) + ' + ' + sq(s.b) + ' = ' + sq(s.c) + ', so c = ' + L(s.c) + U() + '.'); var e = Tri.exactPyth('hyp', s.a, s.b); if (e) S.push('Exact: c = ' + e.text + U() + '.');
        S.push('tan A = opposite / adjacent = a / b = ' + f6(s.a / s.b) + ', so A = ' + ANG(s.A) + '. Angle B = 90\u00b0 \u2212 A = ' + ANG(s.B) + '.'); break;
      case 'a,c': case 'b,c': { var g = p[0], o = g === 'a' ? 'b' : 'a', G = pa(g);
        S.push('Other leg: ' + o + '\u00b2 = c\u00b2 \u2212 ' + g + '\u00b2 = ' + sq(s.c) + ' \u2212 ' + sq(s[g]) + ' = ' + sq(s[o]) + ', so ' + o + ' = ' + L(s[o]) + U() + '.'); var e2 = Tri.exactPyth('leg', s.c, s[g]); if (e2) S.push('Exact: ' + o + ' = ' + e2.text + U() + '.');
        S.push('sin ' + G + ' = ' + g + ' / c = ' + f6(s[g] / s.c) + ', so ' + G + ' = ' + ANG(s[G]) + '. The other acute angle = 90\u00b0 \u2212 ' + G + ' = ' + ANG(s[pa(o)]) + '.'); break; }
      case 'a,A': S.push('Angle B = 90\u00b0 \u2212 A = ' + ANG(s.B) + '.'); S.push('Leg a is opposite A: b = a / tan A = ' + L(s.a) + ' / ' + f6(Math.tan(s.A)) + ' = ' + L(s.b) + U() + '.'); S.push('c = a / sin A = ' + L(s.a) + ' / ' + f6(Math.sin(s.A)) + ' = ' + L(s.c) + U() + '.'); break;
      case 'b,B': S.push('Angle A = 90\u00b0 \u2212 B = ' + ANG(s.A) + '.'); S.push('Leg b is opposite B: a = b / tan B = ' + L(s.b) + ' / ' + f6(Math.tan(s.B)) + ' = ' + L(s.a) + U() + '.'); S.push('c = b / sin B = ' + L(s.b) + ' / ' + f6(Math.sin(s.B)) + ' = ' + L(s.c) + U() + '.'); break;
      case 'a,B': S.push('Angle A = 90\u00b0 \u2212 B = ' + ANG(s.A) + '.'); S.push('Leg a is next to B: b = a tan B = ' + L(s.a) + ' \u00d7 ' + f6(Math.tan(s.B)) + ' = ' + L(s.b) + U() + '.'); S.push('c = a / cos B = ' + L(s.a) + ' / ' + f6(Math.cos(s.B)) + ' = ' + L(s.c) + U() + '.'); break;
      case 'b,A': S.push('Angle B = 90\u00b0 \u2212 A = ' + ANG(s.B) + '.'); S.push('Leg b is next to A: a = b tan A = ' + L(s.b) + ' \u00d7 ' + f6(Math.tan(s.A)) + ' = ' + L(s.a) + U() + '.'); S.push('c = b / cos A = ' + L(s.b) + ' / ' + f6(Math.cos(s.A)) + ' = ' + L(s.c) + U() + '.'); break;
      case 'c,A': S.push('Angle B = 90\u00b0 \u2212 A = ' + ANG(s.B) + '.'); S.push('a = c sin A = ' + L(s.c) + ' \u00d7 ' + f6(Math.sin(s.A)) + ' = ' + L(s.a) + U() + '. b = c cos A = ' + L(s.c) + ' \u00d7 ' + f6(Math.cos(s.A)) + ' = ' + L(s.b) + U() + '.'); break;
      case 'c,B': S.push('Angle A = 90\u00b0 \u2212 B = ' + ANG(s.A) + '.'); S.push('b = c sin B = ' + L(s.c) + ' \u00d7 ' + f6(Math.sin(s.B)) + ' = ' + L(s.b) + U() + '. a = c cos B = ' + L(s.c) + ' \u00d7 ' + f6(Math.cos(s.B)) + ' = ' + L(s.a) + U() + '.'); break;
      case 'a,K': case 'b,K': { var g2 = p[0], o2 = g2 === 'a' ? 'b' : 'a'; S.push('Area = \u00bd a b, so ' + o2 + ' = 2 \u00d7 area / ' + g2 + ' = ' + L(2 * s.area) + ' / ' + L(s[g2]) + ' = ' + L(s[o2]) + U() + '.'); S.push('c\u00b2 = a\u00b2 + b\u00b2 = ' + sq(s.a) + ' + ' + sq(s.b) + ', so c = ' + L(s.c) + U() + '. tan A = a / b gives A = ' + ANG(s.A) + ', B = ' + ANG(s.B) + '.'); break; }
      case 'A,K': case 'B,K': { var T2 = p[0], oppK = T2 === 'A' ? 'a' : 'b', adjK = T2 === 'A' ? 'b' : 'a'; S.push('Area = \u00bd a b and ' + adjK + ' = ' + oppK + ' / tan ' + T2 + ', so ' + oppK + '\u00b2 = 2 \u00d7 area \u00d7 tan ' + T2 + ' = ' + L(2 * s.area) + ' \u00d7 ' + f6(Math.tan(s[T2])) + ', giving ' + oppK + ' = ' + L(s[oppK]) + U() + '.'); S.push(adjK + ' = ' + oppK + ' / tan ' + T2 + ' = ' + L(s[adjK]) + U() + '. c = ' + L(s.c) + U() + '. Other angle = 90\u00b0 \u2212 ' + T2 + ' = ' + ANG(s[T2 === 'A' ? 'B' : 'A']) + '.'); break; }
      case 'c,K': S.push('With a b = 2 \u00d7 area = ' + L(2 * s.area) + ' and a\u00b2 + b\u00b2 = c\u00b2: (a + b)\u00b2 = c\u00b2 + 4K = ' + L(s.c * s.c + 4 * s.area) + ' and (a \u2212 b)\u00b2 = c\u00b2 \u2212 4K = ' + L(s.c * s.c - 4 * s.area) + '.'); S.push('a = ' + L(s.a) + U() + ', b = ' + L(s.b) + U() + '. tan A = a / b gives A = ' + ANG(s.A) + ', B = ' + ANG(s.B) + '.'); break;
      case 'a,P': case 'b,P': { var g3 = p[0], o3 = g3 === 'a' ? 'b' : 'a'; S.push('With a + b + c = P and c\u00b2 = a\u00b2 + b\u00b2: ' + o3 + ' = P (P \u2212 2' + g3 + ') / (2 (P \u2212 ' + g3 + ')) = ' + L(s[o3]) + U() + '.'); S.push('c = P \u2212 a \u2212 b = ' + L(s.c) + U() + '. tan A = a / b gives A = ' + ANG(s.A) + ', B = ' + ANG(s.B) + '.'); break; }
      case 'A,P': case 'B,P': { var T3 = p[0]; S.push('P = c (1 + sin ' + T3 + ' + cos ' + T3 + '), so c = P / (1 + ' + f6(Math.sin(s[T3])) + ' + ' + f6(Math.cos(s[T3])) + ') = ' + L(s.c) + U() + '.'); S.push('a = ' + L(s.a) + U() + ', b = ' + L(s.b) + U() + '. Other angle = 90\u00b0 \u2212 ' + T3 + ' = ' + ANG(s[T3 === 'A' ? 'B' : 'A']) + '.'); break; }
      case 'c,P': S.push('a + b = P \u2212 c = ' + L(s.perimeter - s.c) + ', and a b = ((a + b)\u00b2 \u2212 c\u00b2) / 2 = ' + L(s.a * s.b) + '. The legs are the roots of t\u00b2 \u2212 (a + b) t + a b = 0.'); S.push('a = ' + L(s.a) + U() + ', b = ' + L(s.b) + U() + '. tan A = a / b gives A = ' + ANG(s.A) + ', B = ' + ANG(s.B) + '.'); break;
      case 'K,P': S.push('From a b = 2K and a\u00b2 + b\u00b2 = (P \u2212 a \u2212 b)\u00b2 it follows that a + b = (P\u00b2 + 4K) / (2P) = ' + L(s.a + s.b) + '. Then c = P \u2212 (a + b) = ' + L(s.c) + U() + '.'); S.push('The legs are the roots of t\u00b2 \u2212 (a + b) t + 2K = 0: a = ' + L(s.a) + U() + ', b = ' + L(s.b) + U() + '. A = ' + ANG(s.A) + ', B = ' + ANG(s.B) + '.'); break;
    }
    S.push('Area = \u00bd a b = ' + L(s.area) + U2() + '. Perimeter = a + b + c = ' + L(s.perimeter) + U() + '. Altitude to the hypotenuse = a b / c = ' + L(r.extra.altitude) + U() + '.');
    return S;
  }

  function run() {
    dp = +$('tr-dp').value; u = st.unit; lu = $('tr-len').value;
    var rd = read();
    K.forEach(function (k) { document.querySelector('.tr-f[data-k="' + k + '"]').classList.remove('used'); $('tr-' + k + '-r').textContent = ''; });
    if (rd.err) { clearOut(); fail(rd.err, rd.bad); return; }
    var n = Object.keys(rd.vals).length;
    if (n === 0) { clearOut(); fail('', []); return; }
    var r = Tri.solveRight(Object.assign({ angleUnit: u }, rd.vals));
    if (!r.ok) {
      clearOut(); var bad = [], m = /^(Leg|Angle|Hypotenuse|Area|Perimeter) ?([abcAB])?/.exec(r.error);
      if (m) { var mm = { Leg: m[2], Angle: m[2], Hypotenuse: 'c', Area: 'K', Perimeter: 'P' }[m[1]]; if (mm) bad.push(mm); }
      var soft = n < 2;
      fail(soft ? '' : r.error, soft ? [] : bad); out.innerHTML = soft ? '<p class="note tr-status">' + esc(r.error) + '</p>' : '';
      if (r.none || r.scale) out.innerHTML = '<div class="card"><p class="tr-err">' + esc(r.error) + '</p></div>';
      return;
    }
    fail('', []);
    r.given.forEach(function (k) { document.querySelector('.tr-f[data-k="' + k + '"]').classList.add('used'); $('tr-' + k + '-r').textContent = 'given'; });
    var head = '<p class="tr-status">Solved from <b>' + PAIRNAME[r.pair] + '</b> (' + r.given.join(', ') + '). The right angle is at C.</p>';
    out.innerHTML = head + r.notes.map(function (t) { return '<div class="tr-note">' + esc(t) + '</div>'; }).join('') + render(r);
    $('tr-steps').innerHTML = '<ol class="steps">' + stepsFor(r).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ol>'; $('tr-work-card').hidden = false;
    $('tr-dl-card').hidden = false; last = { r: r, inp: rd.vals, unit: u, lu: lu, dp: dp };
  }

  function rowsOf(l) {
    var s = l.r.solution, x = l.r.extra, a = l.unit === 'rad' ? 'rad' : 'deg', o = [['Given', l.r.given.join(', ')], ['Angle unit', l.unit === 'rad' ? 'radians' : 'degrees'], ['Length unit', l.lu || 'unitless']];
    [['Leg a', s.a], ['Leg b', s.b], ['Hypotenuse c', s.c]].forEach(function (z) { o.push([z[0], Tri.fmt(z[1], 12)]); });
    o.push(['Angle A (' + a + ')', Tri.fmt(Tri.fromRad(s.A, l.unit), 12)], ['Angle B (' + a + ')', Tri.fmt(Tri.fromRad(s.B, l.unit), 12)], ['Angle C (' + a + ')', Tri.fmt(Tri.fromRad(Math.PI / 2, l.unit), 12)]);
    [['Area', s.area], ['Perimeter', s.perimeter], ['Altitude to hypotenuse', x.altitude], ['Segment next to B', x.segB], ['Segment next to A', x.segA], ['Inradius', s.r], ['Circumradius', s.R]].forEach(function (z) { o.push([z[0], Tri.fmt(z[1], 12)]); });
    ['sin', 'cos', 'tan', 'csc', 'sec', 'cot'].forEach(function (k) { o.push([k + ' A', Tri.fmt(l.r.ratios.A[k], 12)], [k + ' B', Tri.fmt(l.r.ratios.B[k], 12)]); });
    o.push(['Type', s.class.text]); return o;
  }
  function csvq(v) { v = String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  function expTxt(l) { return 'Elecmetric - Right Triangle Calculator\n' + rowsOf(l).map(function (r) { return r[0] + ': ' + r[1]; }).join('\n') + '\n'; }
  function expCsv(l) { return 'Field,Value\n' + rowsOf(l).map(function (r) { return csvq(r[0]) + ',' + csvq(r[1]); }).join('\n') + '\n'; }
  function expJson(l) { var o = { tool: 'Right Triangle Calculator', given: l.r.given }; rowsOf(l).slice(1).forEach(function (r) { o[r[0]] = r[1]; }); return JSON.stringify(o, null, 2) + '\n'; }
  function download(name, mime, text) { var a = document.createElement('a'), uu = URL.createObjectURL(new Blob([text], { type: mime })); a.href = uu; a.download = name; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(uu); }, 500); say('Downloaded ' + name); }
  function copy(t) { var d = function () { say('Copied'); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(d, d); else { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); d(); } }
  function saveHist() { try { localStorage.setItem(HKEY, JSON.stringify(hist)); } catch (e) {} }
  function drawHist() { $('tr-hist').innerHTML = hist.length ? hist.map(function (h, i) { return '<li><button type="button" class="chipb" data-h="' + i + '">' + esc(h.text) + '</button></li>'; }).join('') : '<li class="note">No saved calculations yet. Press Save to history.</li>'; $('tr-hclear').hidden = !hist.length; }
  function addHist() { if (!last) return; var t = 'Right: ' + K.filter(function (k) { return last.inp[k] != null; }).map(function (k) { return k + ' ' + last.inp[k] + ((k === 'A' || k === 'B') ? (last.unit === 'deg' ? '\u00b0' : ' rad') : ''); }).join(', '); hist = hist.filter(function (h) { return h.text !== t; }); hist.unshift({ text: t, d: fields() }); hist = hist.slice(0, 10); saveHist(); drawHist(); say('Saved to history'); }
  $('tr').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.dl && last) { if (b.dataset.dl === 'txt') download('right-triangle-solution.txt', 'text/plain', expTxt(last)); if (b.dataset.dl === 'csv') download('right-triangle-solution.csv', 'text/csv', expCsv(last)); if (b.dataset.dl === 'json') download('right-triangle-solution.json', 'application/json', expJson(last)); return; }
    if (b.dataset.act === 'save') { addHist(); return; } if (b.dataset.act === 'copy' && last) { copy(expTxt(last)); return; } if (b.dataset.act === 'print') { window.print(); return; }
    if (b.dataset.act === 'hclear') { hist = []; saveHist(); drawHist(); return; }
    if (b.dataset.h !== undefined) { var h = hist[+b.dataset.h]; if (h) load(h.d); return; }
    if (b.dataset.ex) { load(JSON.parse(b.dataset.ex)); return; }
    if (b.dataset.act === 'reset') { load(DEF); return; }
    if (b.dataset.act === 'clear') { K.forEach(function (k) { $('tr-' + k).value = ''; }); run(); $('tr-' + (SHOW[st.cfg] || K)[0]).focus(); }
  });
  K.forEach(function (k) { $('tr-' + k).addEventListener('input', run); });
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
const outDir = path.join(root, 'calculators', 'right-triangle-solver');
fs.mkdirSync(outDir, { recursive: true });
h = require('./triangle_modes_patch.js')(h, 'right-triangle-solver');
fs.writeFileSync(path.join(outDir, 'index.html'), h);
console.log('wrote ' + path.relative(root, path.join(outDir, 'index.html')) + ' (' + h.length + ' bytes)');
