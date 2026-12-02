/* Builds calculators/geometry-visualizer/index.html (Triangle Calculator, Mode 07: Interactive Triangle Geometry Visualizer).
   Shell from calculators/bcd-converter/index.html; engine tools/triangle_engine.js inlined unchanged.  Run from the repository root:  node tools/triangle_view_page.js */
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const T = require('./triangle_engine.js');
const shell = fs.readFileSync(path.join(root, 'calculators', 'bcd-converter', 'index.html'), 'utf8');
const engine = fs.readFileSync(path.join(__dirname, 'triangle_engine.js'), 'utf8');
const TITLE = 'Interactive Triangle Geometry Visualizer | Elecmetric';
const DESC = 'Draw any triangle to scale. Drag its corners, zoom, pan, and switch on altitudes, medians, bisectors, centres and circles. Download or print the diagram.';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
let NV = 245 + 94; try { NV = require('../tests/triangle_vectors.json').solve.length + require('../tests/cevian_vectors.json').rows.length; } catch (e) {}
const CSS = `#tr .ns-card{padding:16px 16px 18px}#tr .ns-l,#tr label.ns-l{display:block;font-weight:600;font-size:13px;margin:0 0 4px}#tr .ns-in,#tr .ns-sel{display:block;width:100%;box-sizing:border-box;font:500 18px/1.3 var(--mono);padding:10px 12px;min-height:48px;border-radius:8px;border:1px solid var(--line);background:var(--field);color:var(--ink)}#tr .ns-sel{font:500 15px var(--body)}#tr .ns-in:focus,#tr .ns-sel:focus{outline:2px solid var(--gold);outline-offset:1px}#tr .ns-in.bad{border-color:var(--err)}#tr .ns-msg{min-height:1.4em;margin:8px 0 4px;color:var(--err)}#tr .ns-act{display:flex;flex-wrap:wrap;gap:8px;margin:4px 0 10px;align-items:center}#tr .btn2,#tr .chipb{font:600 13px var(--body);color:var(--ink);background:var(--surface);border:1px solid var(--line);border-radius:6px;padding:8px 12px;min-height:38px;cursor:pointer}#tr .btn2:hover,#tr .chipb:hover{background:var(--field)}#tr .chipb{border-radius:999px;padding:5px 12px;min-height:32px;font-weight:500;margin:3px 4px 3px 0}#tr .btn2:focus-visible,#tr .chipb:focus-visible{outline:2px solid var(--gold);outline-offset:2px}#tr .ns-try{margin:12px 0 0;padding-top:10px;border-top:1px solid var(--line)}#tr .tr-grid{display:grid;gap:12px;grid-template-columns:repeat(4,1fr);margin:14px 0 4px}#tr .tr-f[hidden]{display:none}#tr .tr-role{display:block;font-size:12px;color:var(--muted);min-height:1.2em;margin-top:3px}#tr .tr-f.used .tr-role{color:var(--navy);font-weight:600}#tr .tr-f.used .ns-in{border-color:var(--navy)}#tr .tr-opts{display:grid;gap:12px;grid-template-columns:1.4fr 1fr 1fr;margin:14px 0 0;align-items:end}#tr .tr-opts .mseg button{flex:1 1 90px}#tr .tr-status{margin:10px 0 0;font-size:14px}#tr .tr-status b{font-family:var(--mono);color:var(--num)}#tr .tr-note{border-left:4px solid var(--gold);background:var(--gold-fill);padding:8px 12px;margin:10px 0;border-radius:0 6px 6px 0;font-size:14px}#tr .tr-sol{margin:14px 0}#tr .tr-sol h2{margin:0 0 4px}#tr .tr-cols{display:grid;gap:18px;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);align-items:start}#tr .tr-fig{background:var(--field);border:1px solid var(--line);border-radius:8px;padding:6px}#tr .tr-fig svg{display:block;width:100%;height:auto}#tr .tr-sum{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}#tr .tr-pill{border:1px solid var(--line);background:var(--field);border-radius:999px;padding:3px 12px;font-size:13px}#tr .tr-pill b{font-family:var(--mono);color:var(--num)}#tr .tr-pill.hi{border-color:var(--gold);background:var(--gold-fill)}#tr table.ns-t{margin:6px 0 10px}#tr table.ns-t th,#tr table.ns-t td{padding:6px 10px;text-align:left;font-size:14px}#tr table.ns-t td.v{font:600 15px var(--mono);color:var(--num);white-space:nowrap}#tr table.ns-t td.v small{display:block;font:500 11px var(--mono);color:var(--muted)}#tr table.ns-t td.g{font-size:12px;color:var(--muted)}#tr table.ns-t tr.giv td.v{background:var(--gold-fill)}#tr details.tr-more{border:1px solid var(--line);border-radius:8px;padding:0 12px;margin:8px 0;background:var(--surface)}#tr details.tr-more summary{cursor:pointer;padding:8px 0;font-weight:600;font-size:14px}#tr ol.steps{font:14px/1.55 var(--mono);padding-left:26px}#tr ol.steps li{overflow-wrap:anywhere;margin:0 0 4px}#tr h3{margin:14px 0 4px}#tr .nu-hist{list-style:none;margin:0 0 8px;padding:0}#tr .tr-err{color:var(--err);font-weight:600}.sr-only{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}code{font-family:var(--mono)}[hidden]{display:none!important}@media(max-width:820px){#tr .tr-cols{grid-template-columns:1fr}#tr .tr-opts{grid-template-columns:1fr 1fr}#tr .tr-opts>:first-child{grid-column:1/-1}}@media(max-width:820px){#tr .tr-grid{grid-template-columns:repeat(3,1fr)}}@media(max-width:560px){#tr .tr-grid{grid-template-columns:1fr 1fr}}#tr table.rt td.v{white-space:normal}#tr .tr-two{display:grid;gap:14px;grid-template-columns:1fr 1fr}@media(max-width:700px){#tr .tr-two{grid-template-columns:1fr}}@media print{header,.fb,#related,#faq,#features,#controls,#accuracy,#example,#verification,#limits,.ns-try,.ns-act,.ns-card,.jump,footer,.totop,.crumbs{display:none!important}#tr #tr-in{display:none}}#tr .tr-grp[hidden]{display:none}#tr .tr-grp .tr-grid{grid-template-columns:repeat(3,1fr)}@media(max-width:560px){#tr .tr-grp .tr-grid{grid-template-columns:1fr 1fr}}#tr fieldset.tr-tog{display:flex;flex-wrap:wrap;gap:4px 18px;margin:14px 0 0;padding:8px 0 0;border:0;border-top:1px solid var(--line)}#tr fieldset.tr-tog legend{font-weight:600;font-size:13px;padding:0 6px 0 0}#tr .tr-tog label{display:flex;align-items:center;gap:6px;font-size:14px;min-height:34px;cursor:pointer}#tr .tr-tog input{width:18px;height:18px}#tr .tr-leg{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:12px;color:var(--muted);margin:6px 2px 0}#tr .tr-leg i{display:inline-block;width:14px;height:0;border-top:3px solid;vertical-align:middle;margin-right:5px}#tr table.ns-t.w4 td,#tr table.ns-t.w4 th{font-size:13px}#tr table.ns-t.w4 td.v{font-size:14px}#tr table.ns-t td.t{font-size:13px;white-space:normal;min-width:11em}#tr table.cls{width:100%;border-collapse:collapse}#tr table.cls th,#tr table.cls td{border:1px solid var(--line);padding:8px 6px;text-align:center;font-size:13px}#tr table.cls td.on{background:var(--gold-fill);border:2px solid var(--gold);font-weight:700;color:var(--ink)}#tr table.cls td.no{color:var(--muted);background:var(--field)}#tr .tr-ok{color:#1B7F4B;font-weight:700}#tr .tr-no{color:var(--err);font-weight:700}#tr ul.tr-sp{margin:6px 0 10px;padding-left:20px}#tr ul.tr-sp li{margin:4px 0}#tr .tr-ctl{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:6px 0 10px}#tr .tr-ctl .sep{width:1px;align-self:stretch;background:var(--line);margin:0 4px}#tr .tr-fig{background:#fff;padding:0;position:relative;touch-action:none;user-select:none;-webkit-user-select:none}#tr .tr-fig:focus{outline:2px solid var(--gold);outline-offset:2px}#tr .tr-fig svg{touch-action:none;cursor:grab}#tr .tr-fig svg.pan{cursor:grabbing}#tr .tr-fig .tri-h:focus{stroke:#B34A00;stroke-width:3;fill:rgba(179,74,0,.18);outline:none}#tr .tr-fig .tri-h:hover{fill:rgba(179,74,0,.18)}#tr .tr-readout{font:13px/1.5 var(--mono);color:var(--muted);margin:6px 2px;min-height:1.5em}#tr fieldset.tr-tog{margin:8px 0 0;padding:6px 0 0}#tr .tr-printhead{display:none}#tr .tr-big2{min-height:340px}@media print{#tr .tr-printhead{display:block;font:600 14px var(--body);margin:0 0 8px}#tr .tr-ctl,#tr fieldset.tr-tog,#tr #tr-viewcard h2+.tr-ctl{display:none!important}#tr #tr-work-card,#tr #tr-dl-card,#tr #tr-hist-card{display:none!important}#tr .tr-fig{border:1px solid #999}#tr .tr-fig .tri-handles{display:none}#tr-viewcard,#tr-repcard{break-inside:avoid}}`;
const G = (id, label, kind) => `<div class="tr-f" data-k="${id}"><label for="tr-${id}" class="ns-l" id="tr-${id}-l">${label}</label><input id="tr-${id}" class="ns-in" type="text" inputmode="decimal" autocomplete="off" autocorrect="off" spellcheck="false" aria-describedby="tr-msg" placeholder="${kind || 'length'}"><span class="tr-role" id="tr-${id}-r"></span></div>`;
const GROUPS = {
  coords: G('x1', 'Vertex A: x', 'x') + G('y1', 'Vertex A: y', 'y') + '<div></div>' + G('x2', 'Vertex B: x', 'x') + G('y2', 'Vertex B: y', 'y') + '<div></div>' + G('x3', 'Vertex C: x', 'x') + G('y3', 'Vertex C: y', 'y'),
  any: G('a', 'Side a (opposite A)') + G('b', 'Side b (opposite B)') + G('c', 'Side c (opposite C)') + G('A', 'Angle A', 'angle') + G('B', 'Angle B', 'angle') + G('C', 'Angle C', 'angle')
};
const chip = (m, o, label) => `<button type="button" class="chipb" data-ex='${JSON.stringify(Object.assign({ m: m, unit: 'deg' }, o))}'>${label}</button>`;
const TOG = [['Labels', [['v', 'Vertex letters', 1], ['s', 'Side lengths', 1], ['g', 'Angles', 1]]], ['Construction lines', [['alt', 'Altitudes', 0], ['med', 'Medians', 0], ['bis', 'Angle bisectors', 0]]],
  ['Centres', [['cen', 'G, I, O, H', 1], ['eul', 'Euler line', 0]]], ['Circles', [['inc', 'Incircle', 0], ['cir', 'Circumcircle', 0], ['nin', 'Nine-point circle', 0], ['exc', 'Excircles', 0]]], ['Marks and scale', [['tk', 'Equal-side marks', 1], ['crd', 'Coordinates', 0], ['grd', 'Grid and scale', 0], ['drg', 'Drag vertices', 1]]]];
const WIDGET = `<div id="tr"><section class="card ns-card" id="tr-in" aria-label="Triangle inputs">
<span class="ns-l" id="tr-cfg-l">Define the triangle by</span><div class="mseg" role="radiogroup" aria-labelledby="tr-cfg-l" id="tr-cfg"></div>
<p class="note" id="tr-cfg-hint"></p>
${Object.keys(GROUPS).map((m) => `<div class="tr-grp" data-m="${m}" hidden><div class="tr-grid">${GROUPS[m]}</div></div>`).join('')}
<div class="tr-opts"><div><span class="ns-l" id="tr-unit-l">Angle unit</span><div class="mseg" role="radiogroup" aria-labelledby="tr-unit-l" id="tr-unit"></div></div>
<div><label class="ns-l" for="tr-len">Length unit</label><select id="tr-len" class="ns-sel"><option value="">Unitless</option><option value="mm">mm</option><option value="cm">cm</option><option value="m">m</option><option value="in">inches</option><option value="ft">feet</option></select></div>
<div><label class="ns-l" for="tr-dp">Decimal places</label><select id="tr-dp" class="ns-sel"><option value="2">2</option><option value="3">3</option><option value="4" selected>4</option><option value="6">6</option><option value="8">8</option></select></div></div>
<p class="note ns-msg" id="tr-msg" role="status"></p>
<div class="ns-act"><button type="button" class="btn2" data-act="reset">Reset</button><button type="button" class="btn2" data-act="clear">Clear values</button></div>
<div class="ns-try" id="tr-try"><span class="ns-l">Try</span>
${chip('coords', { x1: '1', y1: '1', x2: '8', y2: '2', x3: '3', y3: '6' }, 'scalene acute')}${chip('coords', { x1: '0', y1: '0', x2: '4', y2: '0', x3: '0', y3: '3' }, 'right 3-4-5')}${chip('coords', { x1: '0', y1: '0', x2: '6', y2: '0', x3: '-1', y3: '2.5' }, 'obtuse')}${chip('coords', { x1: '0', y1: '0', x2: '6', y2: '0', x3: '3', y3: '5.196152' }, 'almost equilateral')}${chip('coords', { x1: '0', y1: '0', x2: '10', y2: '0', x3: '9', y3: '0.8' }, 'thin')}${chip('any', { a: '7', b: '9', C: '60' }, '7, 9, 60° (SAS)')}${chip('any', { a: '10', b: '12', A: '30' }, 'a 10, b 12, A 30° (two triangles)')}${chip('any', { a: '5', b: '6', c: '7' }, '5, 6, 7')}${chip('coords', { x1: '0', y1: '0', x2: '1', y2: '1', x3: '2', y3: '2' }, 'collinear (invalid)')}</div>
<noscript><p class="note">This tool needs JavaScript. Nothing is sent anywhere.</p></noscript></section>
<div id="tr-out" aria-live="polite"></div>
<section class="card" id="tr-viewcard" hidden><h2>Diagram</h2>
<p class="tr-printhead" id="tr-printhead"></p>
<div class="tr-ctl" role="toolbar" aria-label="Diagram controls"><button type="button" class="btn2" data-v="in" aria-label="Zoom in">Zoom in +</button><button type="button" class="btn2" data-v="out" aria-label="Zoom out">Zoom out −</button><button type="button" class="btn2" data-v="fit">Fit</button><span class="sep"></span><span class="ns-l" style="margin:0">Presets</span><button type="button" class="chipb" data-preset="basic">Basic</button><button type="button" class="chipb" data-preset="lines">Construction lines</button><button type="button" class="chipb" data-preset="centres">Centres and circles</button><button type="button" class="chipb" data-preset="all">Everything</button><span class="sep"></span><label class="ns-l" for="tr-snap" style="margin:0">Snap to</label><select id="tr-snap" class="ns-sel" style="width:auto;min-height:38px;padding:4px 8px"><option value="0">no grid</option><option value="0.1">0.1</option><option value="0.5">0.5</option><option value="1">1</option><option value="5">5</option></select></div>
<div id="tr-tri" class="tr-ctl" hidden><span class="ns-l" id="tr-tri-l" style="margin:0">Triangle</span><div class="mseg" role="radiogroup" aria-labelledby="tr-tri-l" id="tr-tris"></div></div>
<div class="tr-fig tr-big2" id="tr-fig" tabindex="0" role="group" aria-label="Triangle diagram. Drag a corner to reshape it. Plus and minus zoom, arrow keys pan, 0 fits the view."></div>
<p class="tr-readout" id="tr-readout" aria-live="off"></p>
<p class="sr-only" id="tr-live" role="status" aria-live="polite"></p>
<fieldset class="tr-tog" style="display:block;border:0"><legend class="sr-only">Show on the diagram</legend>${TOG.map((g) => `<fieldset class="tr-tog"><legend>${g[0]}</legend>${g[1].map((t) => `<label><input type="checkbox" data-tog="${t[0]}"${t[2] ? ' checked' : ''}> ${t[1]}</label>`).join('')}</fieldset>`).join('')}</fieldset>
<div class="tr-leg" id="tr-leg"></div>
<div class="ns-act" style="margin-top:12px"><span class="ns-l">Export</span><button type="button" class="btn2" data-dl="svg">Download diagram (SVG)</button><button type="button" class="btn2" data-dl="png">Download diagram (PNG)</button><button type="button" class="btn2" data-act="print">Print geometry report</button></div></section>
<section class="card" id="tr-repcard" hidden><h2>Geometry report</h2><div id="tr-report"></div></section>
<section class="card" id="tr-dl-card" hidden><div class="ns-act"><span class="ns-l">Export numbers</span><button type="button" class="btn2" data-dl="txt">TXT</button><button type="button" class="btn2" data-dl="csv">CSV</button><button type="button" class="btn2" data-dl="json">JSON</button><button type="button" class="btn2" data-act="copy">Copy results</button><button type="button" class="btn2" data-act="save">Save to history</button></div><p class="sr-only" id="tr-note" role="status" aria-live="polite"></p></section>
<section class="card" id="tr-work-card" hidden><h2>How the diagram is built</h2><div id="tr-steps"></div></section>
<section class="card" id="tr-hist-card"><h2>History</h2><ul class="nu-hist" id="tr-hist"></ul><button type="button" class="btn2" id="tr-hclear" data-act="hclear" hidden>Clear history</button><p class="note">Kept only in this browser. Up to 10 calculations.</p></section></div>`;

const STATIC = `
<section id="features"><h2>What the diagram can show</h2>
<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: diagram layers"><table><thead><tr><th>Layer</th><th>What is drawn</th></tr></thead><tbody>
<tr><td>Labels</td><td>vertex letters A, B, C; side lengths a, b, c; interior angles in degrees or radians</td></tr>
<tr><td>Marks</td><td>a right-angle square, equal-side ticks (one tick on each side of an isosceles triangle's equal pair, three on an equilateral one), angle arcs</td></tr>
<tr><td>Construction lines</td><td>the three altitudes (dashed, extended beyond the triangle in an obtuse one), the three medians, the three angle bisectors</td></tr>
<tr><td>Centres</td><td>centroid G, incenter I, circumcenter O, orthocenter H, and the nine-point centre N with the nine-point circle; the Euler line through G, O and H</td></tr>
<tr><td>Circles</td><td>inscribed circle, circumscribed circle, nine-point circle and the three excircles</td></tr>
<tr><td>Coordinates and grid</td><td>the coordinates of each vertex, and a scale grid whose spacing is chosen automatically (1, 2 or 5 times a power of ten) and is labelled with the plane coordinates</td></tr></tbody></table></div></section>
<section id="controls"><h2>Controls</h2>
<ul><li><b>Define the triangle</b> from three points, or from any three values (sides and angles, with SSA giving two triangles you can switch between).</li>
<li><b>Drag a corner</b> to reshape the triangle. Every number on the page updates as you move it. If you started from side and angle values, dragging switches to three points so the corners can move freely. Use <b>Snap to</b> to land on round coordinates.</li>
<li><b>Zoom and pan.</b> The Zoom buttons, the + and − keys, or Ctrl + scroll wheel zoom. Drag the background (or use the arrow keys with the diagram focused) to pan. Fit returns to a view of the whole drawing.</li>
<li><b>Keyboard.</b> Tab to a corner and use the arrow keys to move it by a step; hold Shift for ten times the step or Alt for a tenth.</li>
<li><b>Download</b> the diagram as an SVG (sharp at any size, no corner handles) or a PNG, or <b>print</b> the geometry report: the diagram with the tables of coordinates, sides, angles, lines, centres and radii.</li></ul></section>
<section id="accuracy"><h2>Drawn to scale</h2>
<p>The diagram is the computed triangle, never a template. One scale is used for both axes, every vertex is placed from its calculated coordinates, and circles are drawn with their calculated radii, so a scalene or obtuse triangle looks scalene or obtuse and the angles you measure on the screen match the angle labels. The grid labels are plane coordinates, so you can read distances off the drawing.</p>
<ul><li>A triangle given by values is placed with B at (0, 0), C on the positive x-axis and A above it. A triangle given by points keeps your own coordinates.</li>
<li>A triangle so thin that its sides are less than about a pixel wide is still placed correctly, but you must zoom in to see it.</li>
<li>With the nine-point centre, the Euler line is drawn only when G, O and H are at least a few pixels apart; for an equilateral (or nearly equilateral) triangle they coincide.</li>
<li>If a drag makes the three points collinear, the page says so and keeps the last valid drawing.</li></ul></section>
<section id="example"><h2>Worked example</h2>
<p>Choose "right 3-4-5", then switch on <b>Altitudes</b>, <b>Centres</b> and <b>Circumcircle</b>. The corners are A (0, 0), B (4, 0), C (0, 3). The right angle at A shows its square marker. Two altitudes lie along the legs and meet at A, so the orthocenter H sits on A. The circumcenter O is the midpoint of the hypotenuse, (2, 1.5), and the circumcircle passes through all three corners with radius 2.5. Drag C upward and watch the right angle open into an acute triangle and the circle grow.</p></section>
<section id="verification"><h2>How this page is checked</h2>
<p class="note">Engineering reference. The diagram is tested on ${NV} triangles (every triangle of the any-three-values set and every three-point case), each drawn at auto-fit, zoomed and panned. Each drawn vertex, handle, circle, construction line, Euler line and grid label is converted back to plane coordinates with the drawing's own transform and compared with the computed geometry; side ratios and angles measured on the drawing are compared with the calculated ones. The same author wrote the engine and the tests, so this is not an independent review.</p></section>
<section id="limits"><h2>Limits of this calculator</h2>
<p>The diagram is a 520 × 340 picture; very large drawings with every layer switched on (the excircles of a thin triangle can be enormous) become small until you zoom. The PNG export uses the browser's canvas and may be unavailable in some privacy modes; the SVG export always works. Results are for study and illustration, not for surveying.</p></section>
<section id="faq"><h2>Questions</h2>
<h3>Can I drag the corners?</h3><p>Yes. Drag any corner, or focus it with Tab and use the arrow keys. All the numbers update as the triangle changes.</p>
<h3>Why does the triangle look different from a textbook figure?</h3><p>Because it is drawn from your numbers. A 2-3-4 triangle is obtuse and is drawn obtuse, with its sides in the ratio 2 : 3 : 4.</p>
<h3>How do I zoom?</h3><p>Use the Zoom buttons, the + and − keys, or hold Ctrl and scroll. Drag the background to pan, and press Fit to return.</p>
<h3>Can I save the picture?</h3><p>Yes: download it as SVG or PNG, or print the geometry report.</p>
<h3>What is the Euler line?</h3><p>The straight line through the centroid, circumcenter and orthocenter. It is drawn when the three centres are distinct.</p>
<h3>Is anything sent to a server?</h3><p>The calculator runs in your browser. This page also loads Google Tag Manager; data collected by tags depends on its configuration.</p></section>
<section id="related"><h2>Related Calculators and Tools</h2><p><a class="chip" href="../universal-triangle-solver/">Universal Triangle Solver</a><a class="chip" href="../right-triangle-solver/">Right Triangle Calculator</a><a class="chip" href="../triangle-area-perimeter-calculator/">Triangle Area &amp; Perimeter</a><a class="chip" href="../heights-medians-bisectors-calculator/">Heights, Medians &amp; Bisectors</a><a class="chip" href="../inradius-circumradius-calculator/">Inradius &amp; Circumradius</a><a class="chip" href="../triangle-classification-calculator/">Triangle Classification</a><a class="chip" href="../triangle-calculator/">Triangle Calculator (three sides)</a><a class="chip" href="../circle-calculator/">Circle Calculator</a></p></section>`;

const MAIN = `<main class="w"><nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="../../">Home</a></li><li><a href="../../categories/mathematics/">Mathematics</a></li><li><a href="../../categories/mathematics/#geometry">Geometry</a></li><li><span aria-current="page">Geometry Visualizer</span></li></ol></nav><h1>Interactive Triangle Geometry Visualizer</h1><p class="lede">Draw any triangle exactly to scale. Drag its corners and watch every number update, zoom and pan, and switch on altitudes, medians, angle bisectors, the four centres, the incircle, circumcircle, nine-point circle and excircles. Show coordinates and a scale grid, then download the diagram or print a geometry report. Calculate. Solve. Visualise.</p><nav class="jump" aria-label="On this page"><a class="chip" href="#features">Layers</a><a class="chip" href="#controls">Controls</a><a class="chip" href="#accuracy">Drawn to scale</a><a class="chip" href="#example">Example</a><a class="chip" href="#faq">FAQ</a><a class="chip" href="#related">Related</a></nav>${WIDGET}${STATIC}</main>`;

const PAGE_JS = String.raw`
(function () {
  var $ = function (id) { return document.getElementById(id); }, Tri = window.Tri, DEGS = Tri.DEG;
  var M = [['coords', 'Three points'], ['any', 'Any three values']];
  var FIELDS = { coords: ['x1', 'y1', 'x2', 'y2', 'x3', 'y3'], any: ['a', 'b', 'c', 'A', 'B', 'C'] };
  var ALL = FIELDS.coords.concat(FIELDS.any), ANGF = { A: 1, B: 1, C: 1 };
  var HINT = { coords: 'Three corner points, taken as vertices A, B and C in order. Drag the corners on the diagram, or type here.', any: 'Fill any three of the six fields (at least one a side). SSA can give two triangles; choose which to draw. Dragging a corner switches to three points.' };
  var NAMES = { SSS: 'three sides', SAS: 'two sides and the angle between them', ASA: 'two angles and the side between them', AAS: 'two angles and a side not between them', SSA: 'two sides and an angle opposite one of them' };
  var DEF = { m: 'coords', unit: 'deg', x1: '1', y1: '1', x2: '8', y2: '2', x3: '3', y3: '6', len: '', dp: '4' };
  var PRESETS = { basic: ['v', 's', 'g', 'tk', 'drg'], lines: ['v', 's', 'g', 'tk', 'drg', 'alt', 'med', 'bis'], centres: ['v', 's', 'g', 'tk', 'drg', 'cen', 'eul', 'inc', 'cir'], all: ['v', 's', 'g', 'tk', 'drg', 'alt', 'med', 'bis', 'cen', 'eul', 'inc', 'cir', 'nin', 'exc', 'crd', 'grd'] };
  var st = { m: 'coords', unit: 'deg' }, last = null, hist = [], HKEY = 'em-visualizer-history', tri = 0, vw = null, base = null, manual = false, drag = null, focusV = null, lastSvg = '';
  try { hist = JSON.parse(localStorage.getItem(HKEY) || '[]'); if (!Array.isArray(hist)) hist = []; } catch (e) { hist = []; }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function say(t) { $('tr-note').textContent = t; }
  function seg(host, items, get, set) {
    host.innerHTML = '';
    items.forEach(function (it) { var b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'radio'); b.dataset.v = it[0]; b.textContent = it[1]; b.onclick = function () { set(it[0]); }; host.appendChild(b); });
    host.addEventListener('keydown', function (e) { var k = e.key, i = items.map(function (x) { return x[0]; }).indexOf(get()), n = k === 'ArrowRight' || k === 'ArrowDown' ? i + 1 : k === 'ArrowLeft' || k === 'ArrowUp' ? i - 1 : -1; if (n < 0) return; e.preventDefault(); n = (n + items.length) % items.length; set(items[n][0]); host.children[n].focus(); });
    return function mark() { [].forEach.call(host.children, function (b) { var on = b.dataset.v === String(get()); b.setAttribute('aria-checked', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1; }); };
  }
  var markM = seg($('tr-cfg'), M, function () { return st.m; }, function (v) { st.m = v; layout(); fresh(); });
  var markUnit = seg($('tr-unit'), [['deg', 'Degrees'], ['rad', 'Radians']], function () { return st.unit; }, function (v) { setUnit(v); });
  var markTri = seg($('tr-tris'), [['0', 'Triangle 1'], ['1', 'Triangle 2']], function () { return tri; }, function (v) { tri = +v; markTri(); refresh(); });
  function setUnit(v) {
    if (v === st.unit) return;
    ['A', 'B', 'C'].forEach(function (k) { var el = $('tr-' + k), p = Tri.parseNum(el.value, st.unit === 'rad'); if (p.v !== undefined && !p.error) el.value = Tri.fmt(v === 'rad' ? p.v * DEGS : (st.unit === 'rad' ? p.v / DEGS : p.v), 10); });
    st.unit = v; markUnit(); run(true);
  }
  function layout() { [].forEach.call(document.querySelectorAll('.tr-grp'), function (g) { g.hidden = g.dataset.m !== st.m; }); $('tr-cfg-hint').textContent = HINT[st.m]; markM(); }
  function fields() { var d = { m: st.m, unit: st.unit, len: $('tr-len').value, dp: $('tr-dp').value }; ALL.forEach(function (k) { d[k] = $('tr-' + k).value; }); return d; }
  function load(d) {
    d = Object.assign({ len: $('tr-len').value, dp: $('tr-dp').value }, d);
    st.m = d.m || 'coords'; st.unit = d.unit || 'deg'; ALL.forEach(function (k) { $('tr-' + k).value = d[k] == null ? '' : d[k]; });
    $('tr-len').value = d.len; $('tr-dp').value = d.dp; markUnit(); layout(); fresh();
  }
  var dp = 4, u = 'deg', lu = '';
  function L(v) { return Tri.fmt(v, dp); }
  function ANG(v) { return Tri.fmt(Tri.fromRad(v, u), dp) + (u === 'deg' ? '\u00b0' : ' rad'); }
  function PT(p) { return '(' + L(p[0]) + ', ' + L(p[1]) + ')'; }
  function U() { return lu ? ' ' + lu : ''; } function U2() { return lu ? ' ' + lu + '\u00b2' : ''; }
  var out = $('tr-out');
  function hideAll() { out.innerHTML = ''; ['tr-viewcard', 'tr-repcard', 'tr-dl-card', 'tr-work-card'].forEach(function (id) { $(id).hidden = true; }); last = null; }
  function fail(msg, bad) { $('tr-msg').textContent = msg || ''; ALL.forEach(function (k) { var el = $('tr-' + k), b = !!(bad && bad.indexOf(k) >= 0); el.classList.toggle('bad', b); el.setAttribute('aria-invalid', String(b)); }); }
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
  function flags(forExport) {
    return { unit: u, dp: Math.min(dp, 4), lenUnit: lu, vertexLabels: tog('v'), sides: tog('s'), angles: tog('g'), tickEqual: tog('tk'), altitudes: tog('alt'), medians: tog('med'), bisectors: tog('bis'), centres: tog('cen'), euler: tog('eul'),
      incircle: tog('inc'), circumcircle: tog('cir'), ninepoint: tog('nin'), excircles: tog('exc'), coords: tog('crd'), grid: tog('grd'), handles: !forExport && tog('drg') };
  }
  function cur() { return last && last.r.triangles[Math.min(tri, last.r.triangles.length - 1)]; }
  /* ----- view window: fit, zoom, pan ----- */
  function fit() { var x = cur(); if (!x) return; var b = Tri.svgBounds(x.tri, flags()); vw = { cx: (b[0] + b[1]) / 2, cy: (b[2] + b[3]) / 2, hw: Math.max((b[1] - b[0]) / 2, 1e-300), hh: Math.max((b[3] - b[2]) / 2, 1e-300) }; base = { hw: vw.hw }; manual = false; }
  function viewArr() { return [vw.cx - vw.hw, vw.cx + vw.hw, vw.cy - vw.hh, vw.cy + vw.hh]; }
  function mapOf() { var s = $('tr-fig').querySelector('svg'); if (!s) return null; var m = s.dataset.map.split(',').map(Number); return { ox: m[0], oy: m[1], sc: m[2], W: m[3], H: m[4], svg: s }; }
  function toModel(clientX, clientY) { var m = mapOf(); if (!m) return null; var r = m.svg.getBoundingClientRect(), kx = r.width ? m.W / r.width : 1, ky = r.height ? m.H / r.height : 1, sx = (clientX - r.left) * kx, sy = (clientY - r.top) * ky; return [(sx - m.ox) / m.sc, (m.oy - sy) / m.sc]; }
  function zoom(f, at) { if (!vw) return; var z = base.hw / vw.hw * f; if (z < 0.05 || z > 400) return; if (at) { vw.cx = at[0] + (vw.cx - at[0]) / f; vw.cy = at[1] + (vw.cy - at[1]) / f; } vw.hw /= f; vw.hh /= f; manual = true; paint(); }
  function pan(dxModel, dyModel) { vw.cx += dxModel; vw.cy += dyModel; manual = true; paint(); }
  function paint() {
    var x = cur(); if (!x) return;
    if (!vw) fit();
    var f = flags(), svgOpts = Object.assign({}, f, { view: viewArr() }), s = Tri.svg(x.tri, svgOpts); lastSvg = s;
    var fig = $('tr-fig'); fig.innerHTML = s;
    var m = mapOf(), step = m && m.svg.dataset.step;
    var P = x.tri.pts; $('tr-readout').textContent = 'A ' + PT(P.A) + '   B ' + PT(P.B) + '   C ' + PT(P.C) + '   zoom ' + Tri.fmt(base.hw / vw.hw, 3) + '\u00d7' + (step ? '   grid step ' + Tri.fmt(+step, 8) + U() : '');
    var leg = []; if (f.altitudes) leg.push('<span><i style="border-color:#B34A00;border-top-style:dashed"></i>altitudes</span>'); if (f.medians) leg.push('<span><i style="border-color:#1B7F4B"></i>medians</span>'); if (f.bisectors) leg.push('<span><i style="border-color:#7A3E9D;border-top-style:dotted"></i>angle bisectors</span>'); if (f.centres) leg.push('<span>G centroid, I incenter, O circumcenter, H orthocenter' + (f.ninepoint ? ', N nine-point centre' : '') + '</span>'); if (f.euler) leg.push('<span><i style="border-color:#7A3E9D;border-top-style:dashed"></i>Euler line</span>'); if (f.incircle) leg.push('<span><i style="border-color:#B34A00"></i>incircle</span>'); if (f.circumcircle) leg.push('<span><i style="border-color:#0062DE;border-top-style:dashed"></i>circumcircle</span>'); if (f.ninepoint) leg.push('<span><i style="border-color:#7A3E9D;border-top-style:dashed"></i>nine-point circle</span>'); if (f.excircles) leg.push('<span><i style="border-color:#1B7F4B;border-top-style:dotted"></i>excircles</span>');
    $('tr-leg').innerHTML = leg.join('');
    if (focusV) { var h = fig.querySelector('.tri-h[data-v="' + focusV + '"]'); if (h && h.focus) h.focus(); }
  }
  /* ----- reading the inputs and solving ----- */
  function run(refit) {
    dp = +$('tr-dp').value; u = st.unit; lu = $('tr-len').value;
    var rd = read();
    ALL.forEach(function (k) { var f = document.querySelector('.tr-f[data-k="' + k + '"]'); if (f) { f.classList.remove('used'); $('tr-' + k + '-r').textContent = ''; } });
    if (rd.err) { if (!drag) hideAll(); fail(rd.err, rd.bad); return; }
    var n = Object.keys(rd.vals).length;
    if (n === 0) { hideAll(); fail('', []); return; }
    var inp = st.m === 'coords' ? Object.assign({ kind: 'coords' }, rd.vals) : Object.assign({ kind: 'any', angleUnit: u }, rd.vals);
    var r = Tri.solveCircles(inp);
    if (!r.ok) {
      var soft = (st.m === 'any' && n < 3 && !/greater|less than/.test(r.error)) || (st.m === 'coords' && /all six/.test(r.error)), bad = [], mm = /^(Side|Angle) ([abcABC])/.exec(r.error); if (mm && !soft) bad.push(mm[2]);
      if (drag && last) { fail(r.error, []); $('tr-live').textContent = r.error; return; }       /* keep the last valid drawing while a drag passes through a degenerate triangle */
      hideAll(); fail(soft ? '' : r.error, soft ? [] : bad); if (soft) out.innerHTML = '<p class="note tr-status">' + esc(r.error) + '</p>'; return;
    }
    fail('', []);
    var used = st.m === 'coords' ? FIELDS.coords : Object.keys(rd.vals); used.forEach(function (k) { var f = document.querySelector('.tr-f[data-k="' + k + '"]'); if (f) { f.classList.add('used'); $('tr-' + k + '-r').textContent = 'given'; } });
    last = { r: r, inp: rd.vals, unit: u, lu: lu, dp: dp, m: st.m };
    if (tri >= r.triangles.length) tri = 0;
    $('tr-tri').hidden = r.triangles.length < 2; markTri();
    var head = '<p class="tr-status">' + (st.m === 'coords' ? 'Triangle from <b>three points</b>' + (r.ccw ? ' (counter-clockwise)' : ' (clockwise)') + '.' : 'Case detected: <b>' + r.kind + '</b>, ' + NAMES[r.kind] + '.' + (r.triangles.length > 1 ? ' <b>' + r.triangles.length + ' triangles fit.</b> Use the Triangle buttons to switch.' : '')) + '</p>';
    out.innerHTML = head + r.notes.map(function (t) { return '<div class="tr-note">' + esc(t) + '</div>'; }).join('');
    $('tr-viewcard').hidden = false; $('tr-repcard').hidden = false; $('tr-dl-card').hidden = false; $('tr-work-card').hidden = false;
    if (refit || !vw || !manual) { if (!drag) fit(); }
    paint(); report(); $('tr-steps').innerHTML = '<ol class="steps">' + steps().map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ol>';
    $('tr-printhead').textContent = 'Elecmetric Triangle Geometry Visualizer \u2013 geometry report \u2013 ' + (st.m === 'coords' ? 'points ' + ['x1', 'y1', 'x2', 'y2', 'x3', 'y3'].map(function (k) { return rd.vals[k]; }).join(', ') : r.kind + ' ' + Object.keys(rd.vals).map(function (k) { return k + ' ' + rd.vals[k]; }).join(', '));
  }
  function fresh() { vw = null; manual = false; run(true); }
  function refresh() { if (!last) return; if (!vw || !manual) fit(); paint(); report(); $('tr-steps').innerHTML = '<ol class="steps">' + steps().map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ol>'; }
  function row(l, v, note) { return '<tr><td>' + l + '</td><td class="v">' + v + '</td><td class="t">' + (note || '') + '</td></tr>'; }
  function tab(head, rows) { return '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ' + esc(head) + '"><table class="ns-t w4"><thead><tr><th>' + head + '</th><th>Value</th><th>Note</th></tr></thead><tbody>' + rows.join('') + '</tbody></table></div>'; }
  function report() {
    var x = cur(); if (!x) return; var t = x.tri, c = x.circ, e = x.euler, P = t.pts, nTri = last.r.triangles.length;
    var html = (nTri > 1 ? '<p class="note">Showing triangle ' + (tri + 1) + ' of ' + nTri + '.</p>' : '') +
      '<div class="tr-cols"><div>' + tab('Vertices', [row('A', PT(P.A), 'angle ' + ANG(t.A)), row('B', PT(P.B), 'angle ' + ANG(t.B)), row('C', PT(P.C), 'angle ' + ANG(t.C))]) +
      tab('Sides and size', [row('a = BC', L(t.a) + U(), ''), row('b = AC', L(t.b) + U(), ''), row('c = AB', L(t.c) + U(), ''), row('Perimeter', L(t.perimeter) + U(), ''), row('Area', L(t.area) + U2(), ''), row('Type', esc(t.class.text), t.class.special ? esc(t.class.special) : '')]) + '</div><div>' +
      tab('Heights, medians, bisectors', [row('h<sub>a</sub>, h<sub>b</sub>, h<sub>c</sub>', L(t.ha) + ', ' + L(t.hb) + ', ' + L(t.hc) + U(), 'altitudes'), row('m<sub>a</sub>, m<sub>b</sub>, m<sub>c</sub>', L(t.ma) + ', ' + L(t.mb) + ', ' + L(t.mc) + U(), 'medians'), row('l<sub>a</sub>, l<sub>b</sub>, l<sub>c</sub>', L(t.la) + ', ' + L(t.lb) + ', ' + L(t.lc) + U(), 'angle bisectors')]) +
      tab('Centres and circles', [row('Centroid G', PT(t.centroid), ''), row('Incenter I', PT(t.incenter), 'inradius r = ' + L(c.r) + U()), row('Circumcenter O', PT(t.circumcenter), 'circumradius R = ' + L(c.R) + U() + '; ' + e.circumWhere), row('Orthocenter H', PT(t.orthocenter), e.orthoWhere), row('Nine-point centre N', PT(t.ninePoint), 'radius R/2 = ' + L(c.nineR) + U()), row('Exradii', L(c.ra) + ', ' + L(c.rb) + ', ' + L(c.rc) + U(), 'r<sub>a</sub>, r<sub>b</sub>, r<sub>c</sub>')]) + '</div></div>';
    $('tr-report').innerHTML = html;
  }
  function steps() {
    var x = cur(), t = x.tri, c = x.circ, S = [], P = t.pts;
    S.push((last.m === 'coords' ? 'The vertices are your points, so nothing is moved: A ' + PT(P.A) + ', B ' + PT(P.B) + ', C ' + PT(P.C) + '.' : 'The sides and angles are solved first (' + last.r.kind + '), then B is placed at (0, 0), C at (' + L(t.a) + ', 0) and A at (c cos B, c sin B) = ' + PT(P.A) + '.'));
    S.push('One scale is used for both axes, so a length measured on the screen is proportional to the real length and a screen angle equals the real angle. The window follows the layers you switch on, so circles and extended altitudes are never cut off.');
    S.push('Altitudes, medians and bisectors are drawn from each vertex to the foot on the opposite side (an altitude of an obtuse triangle is extended to the line of the side). The centres use the same formulas as the Heights and Circles calculators: centroid = mean of the vertices, incenter = (aA + bB + cC) / (a + b + c), orthocenter = A + B + C \u2212 2 \u00d7 circumcenter.');
    S.push('Circles are drawn with their computed radii: incircle r = ' + L(c.r) + ', circumcircle R = ' + L(c.R) + ', nine-point circle R / 2 = ' + L(c.nineR) + U() + '.');
    return S;
  }
  /* ----- dragging a vertex, panning, zooming ----- */
  var VIDX = { A: ['x1', 'y1'], B: ['x2', 'y2'], C: ['x3', 'y3'] };
  function toPoints() {
    if (st.m === 'coords') return; var x = cur(); if (!x) return; var P = x.tri.pts;
    ['A', 'B', 'C'].forEach(function (k) { $('tr-' + VIDX[k][0]).value = Tri.fmt(P[k][0], 6); $('tr-' + VIDX[k][1]).value = Tri.fmt(P[k][1], 6); });
    st.m = 'coords'; layout(); say('Switched to three points so the corners can move freely.');
  }
  function snapv(v, extra) { var s = +$('tr-snap').value; if (extra) s = extra; return s > 0 ? Math.round(v / s) * s : v; }
  function setVertex(k, x, y, snapExtra) {
    toPoints(); var sx = snapv(x, snapExtra), sy = snapv(y, snapExtra), pr = Math.max(0, 6 - Math.floor(Math.log10(Math.max(vw ? vw.hw : 1, 1e-9))));
    $('tr-' + VIDX[k][0]).value = Tri.fmt(sx, 6); $('tr-' + VIDX[k][1]).value = Tri.fmt(sy, 6); run(false);
    $('tr-live').textContent = 'Vertex ' + k + ' at ' + Tri.fmt(sx, 4) + ', ' + Tri.fmt(sy, 4);
  }
  var figEl = $('tr-fig');
  figEl.addEventListener('pointerdown', function (e) {
    var h = e.target.closest ? e.target.closest('.tri-h') : null, p = toModel(e.clientX, e.clientY);
    if (h) { drag = { kind: 'v', v: h.dataset.v }; focusV = h.dataset.v; e.preventDefault(); toPoints(); }
    else if (p) { drag = { kind: 'pan', x: e.clientX, y: e.clientY }; var s = figEl.querySelector('svg'); if (s) s.classList.add('pan'); }
    if (!drag) return;
    var move = function (ev) { if (!drag) return; var q = toModel(ev.clientX, ev.clientY); if (drag.kind === 'v') { if (q) setVertex(drag.v, q[0] + 0, q[1] + 0); } else { var m = mapOf(); if (m) { var r = m.svg.getBoundingClientRect(), kx = r.width ? m.W / r.width : 1, ky = r.height ? m.H / r.height : 1; pan(-(ev.clientX - drag.x) * kx / m.sc, (ev.clientY - drag.y) * ky / m.sc); drag.x = ev.clientX; drag.y = ev.clientY; } } };
    var up = function () { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); drag = null; var s = figEl.querySelector('svg'); if (s) s.classList.remove('pan'); };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  });
  figEl.addEventListener('wheel', function (e) { if (!(e.ctrlKey || e.metaKey)) return; e.preventDefault(); zoom(e.deltaY < 0 ? 1.25 : 0.8, toModel(e.clientX, e.clientY)); }, { passive: false });
  figEl.addEventListener('focusin', function (e) { var h = e.target.closest && e.target.closest('.tri-h'); focusV = h ? h.dataset.v : null; });
  figEl.addEventListener('keydown', function (e) {
    var h = e.target.closest && e.target.closest('.tri-h'), k = e.key, ar = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[k];
    if (h && ar) {
      e.preventDefault(); var x = cur(); if (!x) return; var P = x.tri.pts, size = Math.max(x.tri.a, x.tri.b, x.tri.c), step = +$('tr-snap').value || Math.pow(10, Math.floor(Math.log10(size / 25)));
      if (e.shiftKey) step *= 10; if (e.altKey) step /= 10; focusV = h.dataset.v; var p = P[h.dataset.v]; setVertex(h.dataset.v, p[0] + ar[0] * step, p[1] + ar[1] * step, e.shiftKey || e.altKey ? 0 : 0); return;
    }
    if (k === '+' || k === '=') { e.preventDefault(); zoom(1.25); } else if (k === '-' || k === '_') { e.preventDefault(); zoom(0.8); } else if (k === '0') { e.preventDefault(); fit(); paint(); }
    else if (ar && !h && vw) { e.preventDefault(); pan(ar[0] * vw.hw * 0.15, ar[1] * vw.hh * 0.15); }
  });
  /* ----- exports ----- */
  function download(name, mime, data) { var a = document.createElement('a'), uu = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type: mime })); a.href = uu; a.download = name; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(uu); }, 500); say('Downloaded ' + name); }
  function exportSvg() {
    var x = cur(); if (!x) return ''; var s = Tri.svg(x.tri, Object.assign({}, flags(true), { view: viewArr() })), title = 'Triangle diagram drawn to scale';
    return s.replace(/(<svg [^>]*>)/, '$1<title>' + esc(title) + '</title><rect width="100%" height="100%" fill="#ffffff"/>');
  }
  function exportPng() {
    var s = exportSvg(); if (!s) return; var img = new Image(), blob = new Blob([s], { type: 'image/svg+xml' }), url = URL.createObjectURL(blob);
    img.onload = function () { try { var cv = document.createElement('canvas'); cv.width = 1040; cv.height = 680; var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, 1040, 680); cx.drawImage(img, 0, 0, 1040, 680); URL.revokeObjectURL(url); cv.toBlob(function (b) { if (b) download('triangle-diagram.png', 'image/png', b); else say('The PNG could not be created in this browser; use the SVG download.'); }, 'image/png'); } catch (e) { say('The PNG could not be created in this browser; use the SVG download.'); } };
    img.onerror = function () { URL.revokeObjectURL(url); say('The PNG could not be created in this browser; use the SVG download.'); };
    img.src = url;
  }
  function rowsOf(l) {
    var x = l.r.triangles[Math.min(tri, l.r.triangles.length - 1)], t = x.tri, c = x.circ, P = t.pts, f = function (v) { return Tri.fmt(v, 12); };
    var o = [['Input', l.m === 'coords' ? 'three points' : l.r.kind], ['Angle unit', l.unit === 'rad' ? 'radians' : 'degrees'], ['Length unit', l.lu || 'unitless']];
    ['A', 'B', 'C'].forEach(function (k) { o.push(['Vertex ' + k + ' x', f(P[k][0])], ['Vertex ' + k + ' y', f(P[k][1])], ['Angle ' + k + ' (' + (l.unit === 'rad' ? 'rad' : 'deg') + ')', f(Tri.fromRad(t[k], l.unit))]); });
    o.push(['Side a', f(t.a)], ['Side b', f(t.b)], ['Side c', f(t.c)], ['Perimeter', f(t.perimeter)], ['Area', f(t.area)], ['Type', t.class.text]);
    [['Height a', t.ha], ['Height b', t.hb], ['Height c', t.hc], ['Median a', t.ma], ['Median b', t.mb], ['Median c', t.mc], ['Bisector a', t.la], ['Bisector b', t.lb], ['Bisector c', t.lc], ['Inradius', c.r], ['Circumradius', c.R], ['Nine-point radius', c.nineR]].forEach(function (z) { o.push([z[0], f(z[1])]); });
    [['Centroid', t.centroid], ['Incenter', t.incenter], ['Circumcenter', t.circumcenter], ['Orthocenter', t.orthocenter], ['Nine-point centre', t.ninePoint]].forEach(function (z) { o.push([z[0] + ' x', f(z[1][0])], [z[0] + ' y', f(z[1][1])]); });
    return o;
  }
  function csvq(v) { v = String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  function expTxt(l) { return 'Elecmetric - Interactive Triangle Geometry Visualizer\n' + rowsOf(l).map(function (r) { return r[0] + ': ' + r[1]; }).join('\n') + '\n'; }
  function expCsv(l) { return 'Field,Value\n' + rowsOf(l).map(function (r) { return csvq(r[0]) + ',' + csvq(r[1]); }).join('\n') + '\n'; }
  function expJson(l) { var o = { tool: 'Interactive Triangle Geometry Visualizer' }; rowsOf(l).forEach(function (r) { o[r[0]] = r[1]; }); return JSON.stringify(o, null, 2) + '\n'; }
  function copy(t) { var d = function () { say('Copied'); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(d, d); else { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); d(); } }
  function saveHist() { try { localStorage.setItem(HKEY, JSON.stringify(hist)); } catch (e) {} }
  function drawHist() { $('tr-hist').innerHTML = hist.length ? hist.map(function (h, i) { return '<li><button type="button" class="chipb" data-h="' + i + '">' + esc(h.text) + '</button></li>'; }).join('') : '<li class="note">No saved triangles yet. Press Save to history.</li>'; $('tr-hclear').hidden = !hist.length; }
  function addHist() { if (!last) return; var t = FIELDS[last.m].filter(function (k) { return last.inp[k] != null; }).map(function (k) { return k + ' ' + last.inp[k]; }).join(', ') + ' \u2192 ' + cur().tri.class.text; hist = hist.filter(function (h) { return h.text !== t; }); hist.unshift({ text: t, d: fields() }); hist = hist.slice(0, 10); saveHist(); drawHist(); say('Saved to history'); }
  function preset(name) { var on = PRESETS[name]; [].forEach.call(document.querySelectorAll('[data-tog]'), function (c) { c.checked = on.indexOf(c.dataset.tog) >= 0; }); if (!manual) { fit(); } paint(); }
  $('tr').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.v) { if (b.dataset.v === 'in') zoom(1.25); else if (b.dataset.v === 'out') zoom(0.8); else { fit(); paint(); } return; }
    if (b.dataset.preset) { preset(b.dataset.preset); return; }
    if (b.dataset.dl === 'svg') { var s = exportSvg(); if (s) download('triangle-diagram.svg', 'image/svg+xml', s); return; }
    if (b.dataset.dl === 'png') { exportPng(); return; }
    if (b.dataset.dl && last) { if (b.dataset.dl === 'txt') download('triangle-geometry.txt', 'text/plain', expTxt(last)); if (b.dataset.dl === 'csv') download('triangle-geometry.csv', 'text/csv', expCsv(last)); if (b.dataset.dl === 'json') download('triangle-geometry.json', 'application/json', expJson(last)); return; }
    if (b.dataset.act === 'save') { addHist(); return; } if (b.dataset.act === 'copy' && last) { copy(expTxt(last)); return; } if (b.dataset.act === 'print') { window.print(); return; }
    if (b.dataset.act === 'hclear') { hist = []; saveHist(); drawHist(); return; }
    if (b.dataset.h !== undefined) { var h = hist[+b.dataset.h]; if (h) load(h.d); return; }
    if (b.dataset.ex) { load(JSON.parse(b.dataset.ex)); return; }
    if (b.dataset.act === 'reset') { load(DEF); return; }
    if (b.dataset.act === 'clear') { ALL.forEach(function (k) { $('tr-' + k).value = ''; }); hideAll(); fail('', []); $('tr-' + FIELDS[st.m][0]).focus(); }
  });
  ALL.forEach(function (k) { $('tr-' + k).addEventListener('input', function () { run(true); }); });
  $('tr-len').addEventListener('change', function () { run(false); }); $('tr-dp').addEventListener('change', function () { run(false); });
  [].forEach.call(document.querySelectorAll('[data-tog]'), function (c) { c.addEventListener('change', function () { if (!manual) fit(); paint(); }); });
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
const outDir = path.join(root, 'calculators', 'geometry-visualizer');
fs.mkdirSync(outDir, { recursive: true });
h = require('./triangle_modes_patch.js')(h, 'geometry-visualizer');
fs.writeFileSync(path.join(outDir, 'index.html'), h);
console.log('wrote ' + path.relative(root, path.join(outDir, 'index.html')) + ' (' + h.length + ' bytes)');
