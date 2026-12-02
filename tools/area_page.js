/* Area Calculator page generator (Mode 01: Universal Shape Area Calculator).
   Writes calculators/area-calculator/index.html (and tools/standalone/area-calculator.html, the override source used for pages that replace a registry page).
   Reuses the site shell (styles, header, feedback box, footer) from calculators/date-calculator/index.html, so the page matches the other standalone tools.
   The worked-example table is produced by the same engine as the calculator (tools/area_engine.js), and the engine and client are inlined.
   Run: node tools/area_page.js */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), E = require('./area_engine.js');
const shell = fs.readFileSync(path.join(ROOT, 'calculators', 'date-calculator', 'index.html'), 'utf8').split('\n');
const mainAt = shell.findIndex((l) => l.indexOf('<main class="w">') >= 0), tailAt = shell.findIndex((l) => l.indexOf('</main><section class="w fb"') === 0);
if (mainAt < 0 || tailAt < 0) throw new Error('site shell not found in the date calculator page');
let head = shell.slice(0, mainAt).join('\n'); const mainTag = shell[mainAt].slice(0, shell[mainAt].indexOf('<main class="w">') + '<main class="w">'.length);
const tail = shell[tailAt], swLine = shell.find((l) => l.indexOf('serviceWorker') >= 0 && l.indexOf('<script>try') === 0);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const TITLE = 'Area Calculator | Rectangle, Triangle, Circle & Polygon Area';
const DESC = 'Free area calculator for 19 shapes: rectangle, triangle, circle, sector, ellipse, trapezoid, polygon. Area and perimeter with exact forms, m², ft², acres and steps.';
head = head.replace(/<title>[\s\S]*?<\/title>/, '<title>' + esc(TITLE) + '</title>')
  .replace(/<meta name="description" content="[^"]*">/, '<meta name="description" content="' + esc(DESC) + '">')
  .replace(/<meta property="og:title" content="[^"]*">/, '<meta property="og:title" content="' + esc(TITLE) + '">')
  .replace(/<meta property="og:description" content="[^"]*">/, '<meta property="og:description" content="' + esc(DESC) + '">')
  .replace(/<meta name="twitter:title" content="[^"]*">/, '<meta name="twitter:title" content="' + esc(TITLE) + '">');
const EXTRA_CSS = '<style>.sf{fill:color-mix(in srgb,var(--cyan) 16%,var(--surface));stroke:var(--navy-2);stroke-width:2;stroke-linejoin:round}.sd{stroke:var(--gold);stroke-width:1.4;stroke-dasharray:5 4;fill:none}.sm{stroke:var(--gold);stroke-width:1.4;fill:none}.st{font:600 12px var(--mono);fill:var(--ink);paint-order:stroke;stroke:var(--surface);stroke-width:4px;stroke-linejoin:round}#a-svg{display:block;width:100%;height:auto;max-width:460px;margin:0 auto}.chipb.on,.chipb[aria-pressed=true]{border-color:var(--gold);background:var(--gold-fill);font-weight:700}.lib-g{margin:8px 0}.lib-g[hidden],.chipb[hidden]{display:none!important}.dgm{border:1px solid var(--line);border-radius:8px;background:var(--field);padding:8px}.fgrid{display:grid;gap:14px;grid-template-columns:1fr 1fr;align-items:start}@media(max-width:760px){.fgrid{grid-template-columns:1fr}}#a-hist{list-style:none;margin:0;padding:0}#a-hist li{margin:2px 0}.opts{display:grid;gap:14px;grid-template-columns:repeat(3,1fr);margin-top:12px}@media(max-width:700px){.opts{grid-template-columns:1fr}}</style>';
head = head.replace('</head>', EXTRA_CSS + '</head>');

const modes = [['Universal Shape Area', null], ['Perimeter & Boundary'], ['Polygon & Irregular Area'], ['Composite Area'], ['Land Area & Plot'], ['Area Unit Converter'], ['Surface Coverage & Material'], ['Engineering Area']];
const strip = '<nav class="fmodes" aria-label="Area Calculator modes"><span class="ns-l">Area &amp; Geometry Analysis Calculator</span>' + modes.map((m, i) => i === 0
  ? '<a class="chip on" href="../area-calculator/" aria-current="page">Mode 01 · ' + m[0].replace('&', '&amp;') + '</a>'
  : i === 1 ? '<a class="chip" href="../perimeter-calculator/">Mode 02 · ' + m[0].replace('&', '&amp;') + '</a>'
  : i === 2 ? '<a class="chip" href="../polygon-area-calculator/">Mode 03 · ' + m[0].replace('&', '&amp;') + '</a>'
  : i === 3 ? '<a class="chip" href="../composite-area-calculator/">Mode 04 · ' + m[0].replace('&', '&amp;') + '</a>'
  : i === 4 ? '<a class="chip" href="../land-area-calculator/">Mode 05 · ' + m[0].replace('&', '&amp;') + '</a>'
  : i === 5 ? '<a class="chip" href="../area-unit-converter/">Mode 06 · ' + m[0].replace('&', '&amp;') + '</a>'
  : i === 6 ? '<a class="chip" href="../surface-coverage-calculator/">Mode 07 · ' + m[0].replace('&', '&amp;') + '</a>'
  : i === 7 ? '<a class="chip" href="../engineering-area-calculator/">Mode 08 · ' + m[0].replace('&', '&amp;') + '</a>'
  : '<span class="chip soon" aria-disabled="true">Mode 0' + (i + 1) + ' · ' + m[0].replace('&', '&amp;') + ' (coming)</span>').join('') + '</nav>';

/* worked examples, from the engine */
const EX = [
  ['square', { a: 5 }, 'Square, side 5 m'], ['rectangle', { l: 8, w: 5 }, 'Rectangle, 8 m × 5 m'], ['triangle', { b: 10, h: 6 }, 'Triangle, base 10 m, height 6 m'],
  ['heron', { a: 13, b: 14, c: 15 }, 'Triangle, sides 13, 14, 15 m'], ['equilateral', { a: 4 }, 'Equilateral triangle, side 4 m'], ['circle', { r: 7 }, 'Circle, radius 7 m'],
  ['semicircle', { r: 4 }, 'Semicircle, radius 4 m'], ['sector', { r: 6, t: 60 }, 'Sector, r = 6 m, 60°'], ['ellipse', { a: 5, b: 3 }, 'Ellipse, a = 5 m, b = 3 m'],
  ['annulus', { R: 5, r: 3 }, 'Annulus, R = 5 m, r = 3 m'], ['parallelogram', { b: 10, h: 6 }, 'Parallelogram, b = 10 m, h = 6 m'], ['trapezoid', { a: 8, b: 12, h: 5 }, 'Trapezoid, bases 8 and 12 m, h = 5 m'],
  ['rhombus', { d1: 10, d2: 8 }, 'Rhombus, diagonals 10 and 8 m'], ['polygon', { n: 6, s: 2 }, 'Regular hexagon, side 2 m']
];
const f4 = (x) => E.fmt(x, 4);
let exRows = '';
EX.forEach(([id, v, label]) => {
  const r = E.solve(id, v, { unit: 'm' }); if (!r.ok) throw new Error(label + ': ' + r.error);
  exRows += '<tr><td>' + esc(label) + '</td><td class="r">' + f4(r.areaM2) + ' m²</td><td class="r">' + (r.exact ? esc(r.exact) : '–') + '</td><td class="r">' + (r.perimM === null ? 'needs more inputs' : f4(r.perimM) + ' m' + (r.approx ? ' (approx.)' : '')) + '</td></tr>';
});
const r11 = E.solve('rectangle', { l: 1, w: 1 }, { unit: 'm' });
exRows += '<tr><td>Rectangle, 1 m × 1 m, shown in square feet</td><td class="r">' + E.fmt(E.convertArea(r11.areaM2, 'ft2'), 4) + ' ft²</td><td class="r">1 m²</td><td class="r">4.0000 m</td></tr>';

const TRY = [['rectangle', { l: '8', w: '5' }, 'Rectangle 8 × 5 m'], ['heron', { a: '13', b: '14', c: '15' }, 'Triangle 13, 14, 15'], ['circle', { r: '7' }, 'Circle r = 7'], ['sector', { r: '6', t: '60' }, 'Sector r = 6, 60°'], ['annulus', { R: '5', r: '3' }, 'Ring R = 5, r = 3'], ['polygon', { n: '6', s: '2' }, 'Hexagon s = 2'], ['ellipse', { a: '5', b: '3' }, 'Ellipse 5 × 3']];
const tryHtml = TRY.map(([id, v, l]) => '<button type="button" class="chipb" data-try="' + id + '|' + esc(JSON.stringify(v)) + '">' + esc(l) + '</button>').join('');

const FAQ = [
  ['How do I calculate the area of a shape?', 'Choose the shape, enter its dimensions and read the area. The calculator picks the formula, shows the substitution step by step and gives the result in square metres, square feet, acres, hectares and other units. For a rectangle 8 m by 5 m the area is 8 × 5 = 40 m².'],
  ['Which shapes does it cover?', 'Nineteen: square, rectangle, parallelogram, trapezoid, rhombus, kite, triangle by base and height, right triangle, equilateral triangle, triangle by three sides (Heron), triangle by two sides and the included angle, circle, semicircle, quarter circle, sector, circular segment, ellipse, annulus and regular polygon. Irregular polygons and composite shapes are planned as Modes 03 and 04.'],
  ['What is the difference between the height and the slanted side?', 'The height is measured at a right angle to the base. The slanted side of a parallelogram or the leg of a trapezoid is longer than the height unless the figure is a rectangle. Area uses the height. Perimeter uses the sides. The calculator rejects a slanted side shorter than the height.'],
  ['How does the triangle area work with three sides?', 'It uses Heron’s formula, A = √(s(s − a)(s − b)(s − c)) with s = (a + b + c) / 2, after checking that each side is shorter than the sum of the other two. For sides 13, 14 and 15 the area is exactly 84. The calculation is arranged to stay accurate for very flat triangles.'],
  ['Can I mix units, such as feet and metres?', 'Yes. Every length has its own unit. Each length is first converted to metres, then the area is calculated and converted to the unit you choose. A 12 ft by 3 m rectangle is handled correctly without you converting anything.'],
  ['How are square units converted?', 'With the squared length factor. One foot is 0.3048 m, so one square foot is 0.3048² = 0.09290304 m², and 1 m² is about 10.7639 ft². Applying the linear factor to a square unit is a common error and gives a wrong answer. Acres (4,046.8564224 m²) and hectares (10,000 m²) are defined areas.'],
  ['What does the exact result mean?', 'Where it is practical, the area is also shown with π or a square root left in, such as 49π m² for a circle of radius 7 m or 4√3 m² for an equilateral triangle of side 4 m. The decimal value is rounded for display. The exact form is shown only when all lengths use the same unit.'],
  ['Why is the perimeter sometimes missing?', 'Some inputs do not fix the perimeter. A triangle given by base and height, a parallelogram given by base and height, and a trapezoid given by bases and height can have many different perimeters. Enter the extra sides where the form asks for them, or use the three-sides or two-sides-and-angle triangle.'],
  ['Is the ellipse perimeter exact?', 'No. An ellipse perimeter has no simple exact formula. The calculator uses Ramanujan’s second approximation and labels the result approximate. The ellipse area, π a b, is exact.'],
  ['Are my numbers stored or sent anywhere?', 'No. Everything is calculated in your browser. If you press Save to history, the entries are kept only in this browser and you can clear them at any time.']
];
const faqHtml = FAQ.map(([q, a]) => '<h3>' + esc(q) + '</h3><p>' + esc(a) + '</p>').join('');

const rules = [
  ['Lengths', 'Every length is converted to metres before any area is calculated. Each length has its own unit.'],
  ['Area units', 'Squared length factors only. Acre = 4,046.8564224 m². Hectare = 10,000 m².'],
  ['Heights and sides', 'Area formulas use the perpendicular height. Perimeters use the actual side lengths. The two are never interchanged.'],
  ['Triangle from three sides', 'Heron’s formula with a strict triangle-inequality check. A degenerate triangle is rejected.'],
  ['Angles', 'Degrees or radians for the sector, the segment and the two-sides-and-angle triangle. The valid range is checked in the unit you chose.'],
  ['Perimeter', 'Shown when the inputs fix it. The ellipse perimeter is Ramanujan’s approximation and is labelled approximate.'],
  ['Exact form', 'Shown when all lengths use one unit and the result can be written with π or a square root.'],
  ['Invalid input', 'A zero, negative, missing or non-numeric dimension gives an error message. A value is never silently replaced.']
];
const rulesHtml = '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: Topic, Rule used"><table><thead><tr><th>Topic</th><th>Rule used</th></tr></thead><tbody>' + rules.map((r) => '<tr><td>' + esc(r[0]) + '</td><td>' + esc(r[1]) + '</td></tr>').join('') + '</tbody></table></div>';

const unitOpts = Object.keys(E.LENGTH_UNITS).map((k) => '<option value="' + k + '"' + (k === 'm' ? ' selected' : '') + '>' + esc(E.LENGTH_UNITS[k].name) + '</option>').join('');
const aOpts = '<option value="same" selected>Same as the lengths</option>' + Object.keys(E.AREA_UNITS).map((k) => '<option value="' + k + '">' + esc(E.AREA_UNITS[k].name) + ' (' + esc(E.AREA_UNITS[k].sym) + ')</option>').join('');

const body = mainTag + '<nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="../../">Home</a></li><li><a href="../../categories/mathematics/">Mathematics</a></li><li><a href="../../categories/mathematics/#geometry">Geometry</a></li><li><span aria-current="page">Area Calculator</span></li></ol></nav><h1>Area Calculator</h1>\n' +
  '<p class="lede">Choose a shape, enter its dimensions and get the area and, where the dimensions fix it, the perimeter. Nineteen shapes, a labelled diagram drawn to scale, exact forms with π and square roots, step-by-step working and the result in square metres, square feet, acres, hectares and more.</p>\n' +
  '<nav class="jump" aria-label="On this page"><a class="chip" href="#rules">Rules this calculator follows</a><a class="chip" href="#examples">Worked examples</a><a class="chip" href="#faq">FAQ</a><a class="chip" href="#related">Related</a></nav>\n' + strip + '\n' +
  '<section class="card inp" id="calc" aria-label="Area calculator">' +
  '<label for="a-find" class="ns-l">Find a shape</label><input id="a-find" class="in" type="search" autocomplete="off" spellcheck="false" placeholder="Try: circle, trapezoid, Heron, ring…" aria-controls="a-lib">' +
  '<div id="a-lib" class="lib"></div><p class="note" id="a-nomatch" hidden>No shape matches that search.</p>' +
  '<h2 style="margin:18px 0 4px"><span id="a-shape-name">Rectangle</span></h2><p class="note" style="margin:0">Area: <code id="a-formula"></code> &nbsp; Perimeter: <code id="a-pformula"></code></p>' +
  '<div class="fgrid" style="margin-top:12px"><div><div id="a-fields" class="grid" style="grid-template-columns:1fr"></div>' +
  '<div class="opts"><div><label for="a-master" class="ns-l">Unit for all lengths</label><select id="a-master" class="sel">' + unitOpts + '</select></div><div><label for="a-aunit" class="ns-l">Show area in</label><select id="a-aunit" class="sel">' + aOpts + '</select></div><div><label for="a-dec" class="ns-l">Decimals</label><select id="a-dec" class="sel"><option value="2">2</option><option value="4" selected>4</option><option value="6">6</option><option value="8">8</option><option value="auto">Automatic</option></select></div></div></div>' +
  '<div><div class="dgm"><svg id="a-svg" viewBox="0 0 360 240" role="img" aria-label="Shape diagram"></svg></div><p class="note" id="a-scale" style="margin:4px 0 0"></p></div></div>' +
  '<p class="msg hint" id="a-msg" role="status" aria-live="polite"></p>' +
  '<div class="act"><button type="button" class="btn2" id="a-sample">Use sample values</button><button type="button" class="btn2" id="a-reset">Reset</button><button type="button" class="btn2" id="a-copy" disabled>Copy result</button><button type="button" class="btn2" id="a-csv" disabled>Download CSV</button><button type="button" class="btn2" id="a-save" disabled>Save to history</button><span class="note" id="a-note" role="status" aria-live="polite"></span></div>' +
  '<div><span class="ns-l">Try</span>' + tryHtml + '</div><noscript><p class="note">This calculator needs JavaScript. Nothing is sent anywhere.</p></noscript></section>\n' +
  '<div id="a-out" aria-live="polite"></div>\n<section class="card" id="a-work-card" hidden><h2 style="margin-top:0">Working</h2><div id="a-work"></div></section>\n' +
  '<section class="card" id="a-hist-card" hidden><h2 style="margin-top:0">History</h2><p class="note">Kept in this browser only. Select an entry to load it.</p><ul id="a-hist"></ul><div class="act"><button type="button" class="btn2" id="a-hclear">Clear history</button></div></section>\n' +
  '<section id="rules"><h2>Rules this calculator follows</h2>' + rulesHtml + '</section>\n' +
  '<section id="examples"><h2>Worked examples</h2><div class="tw" tabindex="0" role="region" aria-label="Scrollable table of worked examples"><table><thead><tr><th>Shape and dimensions</th><th>Area</th><th>Exact area</th><th>Perimeter</th></tr></thead><tbody>' + exRows + '</tbody></table></div><p class="note">Every row on this page is produced by the same engine as the calculator and checked against independent values.</p></section>\n' +
  '<section id="faq"><h2>Frequently Asked Questions</h2>' + faqHtml + '</section>\n' +
  '<section id="related"><h2>Related Calculators and Tools</h2><p>This is Mode 01 of the Elecmetric Area &amp; Geometry Analysis Calculator. Perimeter and boundary length is Mode 02 (<a href="../perimeter-calculator/">Perimeter Calculator</a>). Irregular polygons, composite areas, land measurement, unit conversion and material estimation will use the same geometry engine.<a class="chip" href="../perimeter-calculator/">Perimeter Calculator (Mode 02)</a><a class="chip" href="../circle-calculator/">Circle Calculator</a><a class="chip" href="../triangle-calculator/">Triangle Calculator</a><a class="chip" href="../volume-surface-area/">Volume and Surface Area Calculator</a><a class="chip" href="../pythagorean-theorem-calculator/">Pythagorean Theorem Calculator</a><a class="chip" href="../ratio-calculator/">Ratio Calculator</a><a class="chip" href="../percentage-calculator/">Percentage Calculator</a></p></section>\n';

const engineSrc = fs.readFileSync(path.join(__dirname, 'area_engine.js'), 'utf8'), clientSrc = fs.readFileSync(path.join(__dirname, 'area_client.js'), 'utf8');
if (/<\/script/i.test(engineSrc + clientSrc)) throw new Error('script text contains a closing script tag');
const html = [head, body + tail, '<script>' + engineSrc + '</script>', '<script>' + clientSrc + '</script>', swLine, '</body></html>'].join('\n');
fs.mkdirSync(path.join(ROOT, 'calculators', 'area-calculator'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'calculators', 'area-calculator', 'index.html'), html);
fs.mkdirSync(path.join(__dirname, 'standalone'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'standalone', 'area-calculator.html'), html);
console.log('area-calculator page: ' + html.length + ' bytes; title ' + TITLE.length + ' chars; description ' + DESC.length + ' chars');
