#!/usr/bin/env python3
"""Builds calculators/midpoint-and-direction-calculator/index.html: the page shell (head, header, footer) is taken from calculators/lcm-calculator/index.html,
the engine is tools/dircoord_engine.js inlined, and the page script is below."""
import re, os
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
s = open(os.path.join(root, 'calculators/lcm-calculator/index.html'), encoding='utf-8').read()
engine = open(os.path.join(root, 'tools/dircoord_engine.js'), encoding='utf-8').read()

TITLE = 'Midpoint, Direction and Missing Endpoint Calculator | 2D and 3D'
DESC = 'Midpoint of a segment in 2D or 3D, direction angle, unit vector, slope, line-segment equation and the missing endpoint from the midpoint (Q = 2M - P), with exact steps.'
head_end = s.index('</head>')
head = s[:head_end]
head = re.sub(r'<title>.*?</title>', '<title>' + TITLE + '</title>', head)
head = re.sub(r'(<meta name="description" content=")[^"]*', r'\g<1>' + DESC, head)
head = re.sub(r'(<meta property="og:title" content=")[^"]*', r'\g<1>' + TITLE, head)
head = re.sub(r'(<meta name="twitter:title" content=")[^"]*', r'\g<1>' + TITLE, head)
head = re.sub(r'(<meta property="og:description" content=")[^"]*', r'\g<1>' + DESC, head)
head = re.sub(r'(<meta name="twitter:description" content=")[^"]*', r'\g<1>' + DESC, head)
extra_css = '''<style>#ns .pgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:8px 0}#ns fieldset.pt{border:1px solid var(--line);border-radius:10px;padding:8px 12px 12px;margin:0}#ns fieldset.pt legend{font:700 13px var(--body);padding:0 6px}#ns .xy{display:grid;grid-template-columns:1fr 1fr;gap:10px}#ns .ogrid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:8px 0}#ns .dg{margin:12px 0 4px}#ns .dg svg{display:block;width:100%;max-width:560px;height:auto;font:12px var(--body)}#ns .dg .gl{stroke:var(--line);stroke-width:1}#ns .dg .ax{stroke:var(--muted);stroke-width:1.5}#ns .dg .tk{fill:var(--muted);font-size:11px}#ns .dg .sg{stroke:var(--orange);stroke-width:3}#ns .dg .lg{stroke:var(--cyan);stroke-width:2;stroke-dasharray:6 4}#ns .dg .pt{fill:var(--navy);stroke:var(--surface);stroke-width:2}#ns .dg .md{fill:var(--surface);stroke:var(--orange);stroke-width:2.5}#ns .dg text.lb{fill:var(--ink);font-weight:700;font-size:13px;paint-order:stroke;stroke:var(--surface);stroke-width:4px}#ns .dg text.dl{fill:var(--cyan);font-weight:600;font-size:12px;paint-order:stroke;stroke:var(--surface);stroke-width:4px}#ns .dg text.dd{fill:var(--gold);font-weight:700;font-size:13px;paint-order:stroke;stroke:var(--surface);stroke-width:4px}@media(max-width:700px){#ns .pgrid,#ns .ogrid{grid-template-columns:1fr}}</style>'''
head = head + extra_css + '\n'
hdr_start = head_end
main_start = s.index('<main class="w">')
shell_header = s[head_end:main_start]
tail_start = s.index('</main>')
script1 = s.index('<script>/* Elecmetric LCM Calculator: exact engine')
tail = s[tail_start:script1]
end_script = s.rindex('<script>try{if("serviceWorker"')
sw = s[end_script:]


dc_css = """<style>#ns .tgl{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}#ns .tgl .chipb[aria-pressed=true]{background:var(--navy);color:#fff;border-color:var(--navy)}#ns .pgrid{grid-template-columns:repeat(2,minmax(0,1fr))}#ns .xyz{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}#ns .xyz.two{grid-template-columns:repeat(2,minmax(0,1fr))}#ns .dg svg{margin-bottom:6px}#ns .dg .mdp{fill:var(--surface);stroke:var(--orange);stroke-width:2.5}#ns .dg .qp{fill:var(--orange);stroke:var(--surface);stroke-width:2}#ns .eqs{margin:8px 0;padding-left:0;list-style:none}#ns .eqs li{margin:4px 0;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:13.5px}#ns .eqs b{font-family:var(--body);font-weight:600}@media(max-width:700px){#ns .pgrid{grid-template-columns:1fr}}</style>
"""
head = head + dc_css
MODES = ['Mode 01 \u00b7 2D Distance', 'Mode 02 \u00b7 3D Distance', 'Mode 03 \u00b7 GPS &amp; Geographical Distance', 'Mode 04 \u00b7 Interactive Map Distance', 'Mode 05 \u00b7 Midpoint, Direction &amp; Coordinate Analysis', 'Mode 06 \u00b7 Advanced Distance Metrics', 'Mode 07 \u00b7 Polyline &amp; Route Distance', 'Mode 08 \u00b7 Engineering &amp; Surveying Distance']
links = ['../2d-distance-calculator/', '../3d-distance-calculator/', '../latitude-longitude-distance-calculator/', '../map-distance-calculator/', '../midpoint-and-direction-calculator/']
modes_html = ''.join(('<a class="chip on" href="%s" aria-current="page">%s</a>' if i == 4 else '<a class="chip" href="%s">%s</a>') % (links[i], MODES[i]) for i in range(5)) + ''.join('<span class="chip soon" aria-disabled="true">' + m + ' (coming)</span>' for m in MODES[5:])
def fld(idn, label, val):
    return '<div class="ns-f" data-ax="%s"><label class="ns-l" for="%s">%s</label><input id="%s" class="ns-in cin" type="text" inputmode="text" autocomplete="off" autocorrect="off" spellcheck="false" value="%s"></div>' % (idn[-1], idn, label, idn, val)
def pt(n, vals):
    return '<fieldset class="pt" id="c-fs%d"><legend id="c-lg%d">Point %d</legend><div class="xyz" id="c-g%d">' % (n, n, n, n) + ''.join(fld('c-%s%d' % ('xyz'[i], n), '%s%d' % ('xyz'[i], n), vals[i]) for i in range(3)) + '</div></fieldset>'
main = """<main class="w"><nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="../../">Home</a></li><li><a href="../../categories/mathematics/">Mathematics</a></li><li><a href="../../categories/mathematics/#geometry">Geometry</a></li><li><span aria-current="page">Midpoint and Direction Calculator</span></li></ol></nav><h1>Midpoint, Direction and Missing Endpoint Calculator</h1><p class="lede">One workflow for a line segment in 2D or 3D. Enter two endpoints to get the midpoint, the distance from each endpoint to the midpoint, the coordinate differences, the direction angle (2D) or unit direction vector (3D), the slope (2D), and the equation of the segment. Or enter the midpoint and one endpoint to find the missing endpoint with Q = 2M &minus; P, then see the full analysis of the resulting segment. Everything is exact: fractions, decimals and negative numbers are supported, and nothing is rounded until the answer is shown. Measure. Calculate. Verify.</p><nav class="jump" aria-label="On this page"><a class="chip" href="#formulas">Formulas</a><a class="chip" href="#missing">Missing endpoint</a><a class="chip" href="#examples">Worked examples</a><a class="chip" href="#conventions">Conventions</a><a class="chip" href="#faq">FAQ</a></nav>
<div id="ns"><nav class="fmodes" aria-label="Distance Calculator modes"><span class="ns-l">Distance &amp; Coordinate Measurement</span>""" + modes_html + """</nav>
<section class="card ns-card"><p class="pq" id="ns-q" aria-live="polite">Midpoint and direction</p>
<div class="tgl" role="group" aria-label="What to calculate"><button type="button" class="chipb" data-task="analyze" aria-pressed="true">Two endpoints &rarr; midpoint and direction</button><button type="button" class="chipb" data-task="missing" aria-pressed="false">Midpoint + one endpoint &rarr; missing endpoint</button></div>
<div class="tgl" role="group" aria-label="Dimension"><button type="button" class="chipb" data-dim="2" aria-pressed="true">2D (x, y)</button><button type="button" class="chipb" data-dim="3" aria-pressed="false">3D (x, y, z)</button></div>
<div class="pgrid">""" + pt(1, ['1', '5', '0']) + pt(2, ['3', '2', '0']) + """</div>
<div class="ns-f" style="max-width:220px"><label class="ns-l" for="c-prec">Decimal places</label><select id="c-prec" class="ns-sel"><option>0</option><option>1</option><option>2</option><option>3</option><option selected>4</option><option>5</option><option>6</option><option>8</option><option>10</option><option>12</option></select></div>
<p class="note">Whole numbers, decimals (&minus;2.5), fractions (3/4) and scientific notation (1.5e3) are accepted. Use a decimal point, not a comma. Use the same unit on every axis.</p>
<p class="note ns-msg" id="ns-err" role="status"></p>
<div class="ns-act"><button type="button" class="btn2" data-act="swap">Swap the two points</button><button type="button" class="btn2" data-act="reset">Reset</button><button type="button" class="btn2" data-act="clearall">Clear all</button></div>
<div class="ns-try" id="c-try"></div><p class="note" id="ns-note" role="status"></p></section>
<section class="card" aria-live="polite"><h2>Result</h2><div id="ns-out"></div><div class="dg" id="d-dg"></div></section>
<section class="card"><h2>Working</h2><div id="ns-steps"></div></section>
<section class="card"><h2>Independent checks</h2><div id="ns-verify"></div></section></div>
<section id="formulas"><h2>The formulas</h2><div class="tw" tabindex="0" role="region" aria-label="Scrollable table: formulas"><table><thead><tr><th>Quantity</th><th>Formula</th></tr></thead><tbody><tr><td>Midpoint (2D)</td><td class="n">M = ((x&#8321; + x&#8322;)/2, (y&#8321; + y&#8322;)/2)</td></tr><tr><td>Midpoint (3D)</td><td class="n">M = ((x&#8321; + x&#8322;)/2, (y&#8321; + y&#8322;)/2, (z&#8321; + z&#8322;)/2)</td></tr><tr><td>Distance from each endpoint to the midpoint</td><td class="n">d / 2, where d = &radic;(&Delta;x&sup2; + &Delta;y&sup2; [+ &Delta;z&sup2;])</td></tr><tr><td>Direction angle (2D)</td><td class="n">&theta; = atan2(&Delta;y, &Delta;x)</td></tr><tr><td>Unit direction vector (3D)</td><td class="n">&ucirc; = (&Delta;x, &Delta;y, &Delta;z) / d</td></tr><tr><td>Slope (2D only)</td><td class="n">m = &Delta;y / &Delta;x</td></tr><tr><td>Missing endpoint</td><td class="n">Q = 2M &minus; P</td></tr></tbody></table></div><p class="note">The midpoint formula is an average, so it works on every axis independently and for any number of dimensions. Because the midpoint is exactly halfway, its distance from each endpoint is exactly half the length of the segment.</p></section>
<section id="missing"><h2>Finding a missing endpoint</h2><p>If M is the midpoint of PQ, then M = (P + Q)/2, so Q = 2M &minus; P. Each coordinate of Q is twice the midpoint&rsquo;s coordinate minus the known endpoint&rsquo;s coordinate. For M = (4, 6) and P = (2, 3), Q = (2&times;4 &minus; 2, 2&times;6 &minus; 3) = (6, 9). The calculator then analyses the segment from P to Q, and checks that the midpoint of P and Q is the midpoint you entered.</p></section>
<section id="examples"><h2>Worked examples</h2><div class="tw" tabindex="0" role="region" aria-label="Scrollable table: worked examples"><table><thead><tr><th>Input</th><th>Midpoint</th><th>Distance d</th><th>Each endpoint to midpoint</th><th>Slope / unit vector</th><th>Direction</th></tr></thead><tbody><tr><td>(1, 5), (3, 2)</td><td class="n">(2, 3.5)</td><td class="n">&radic;13 &asymp; 3.6056</td><td class="n">(&radic;13)/2 &asymp; 1.8028</td><td class="n">m = &minus;1.5</td><td class="n">303.6901&deg;</td></tr><tr><td>(0, 0), (6, 8)</td><td class="n">(3, 4)</td><td class="n">10</td><td class="n">5</td><td class="n">m = 4/3</td><td class="n">53.1301&deg;</td></tr><tr><td>(1, 3, 7), (2, 4, 8)</td><td class="n">(1.5, 3.5, 7.5)</td><td class="n">&radic;3 &asymp; 1.7321</td><td class="n">(&radic;3)/2 &asymp; 0.8660</td><td class="n">(0.5774, 0.5774, 0.5774)</td><td class="n">elevation 35.2644&deg;</td></tr><tr><td>M (4, 6), P (2, 3)</td><td class="n">(4, 6)</td><td class="n">&radic;13 &asymp; 3.6056</td><td class="n">(&radic;13)/2</td><td class="n">Q = (6, 9)</td><td class="n">56.3099&deg;</td></tr></tbody></table></div></section>
<section id="conventions"><h2>Conventions used</h2><ul><li><strong>Direction angle:</strong> counter-clockwise from the +X axis, 0&deg; up to but not including 360&deg;, using atan2(&Delta;y, &Delta;x). The reverse direction (from point 2 back to point 1) differs by 180&deg;.</li><li><strong>Bearing:</strong> clockwise from the +Y axis (north on a map), 0&deg; up to but not including 360&deg;.</li><li><strong>3D direction:</strong> the unit vector is shown in exact radical form and as decimals, with the angles to the three axes, the plan bearing and the elevation angle (positive when point 2 is higher).</li><li><strong>Line equations:</strong> the slope-intercept form is for a line that is not vertical. The general form uses whole-number coefficients with no common factor. Parametric forms run from t = 0 (point 1) to t = 1 (point 2), and t = &frac12; is the midpoint. In 3D, a zero direction component means that coordinate stays constant.</li><li><strong>Slope:</strong> 2D only; undefined for a vertical line or two identical points.</li><li><strong>Not for latitude and longitude:</strong> the midpoint of two GPS positions is not the average of their latitudes and longitudes over long distances. Use the geographic modes for that.</li></ul></section>
<section id="faq"><h2>Questions</h2><h3>How do I find the midpoint of two points?</h3><p>Add the two x-coordinates and divide by 2, then do the same for y (and z in 3D). For (1, 5) and (3, 2) the midpoint is (2, 3.5).</p><h3>How do I find the other endpoint when I know the midpoint?</h3><p>Use Q = 2M &minus; P on each coordinate. Choose &ldquo;Midpoint + one endpoint&rdquo; above, enter M and P, and the calculator returns Q.</p><h3>What is the distance from an endpoint to the midpoint?</h3><p>Exactly half of the total distance between the endpoints. The calculator computes it separately from each endpoint and checks that both equal d/2.</p><h3>What is the perpendicular bisector?</h3><p>The line (in 2D) or plane (in 3D) through the midpoint at right angles to the segment. Every point on it is the same distance from both endpoints.</p><h3>Is anything sent to a server?</h3><p>The calculation runs in your browser. This page also loads Google Tag Manager; data collected by tags depends on its configuration.</p></section>
<section id="related"><h2>Related Calculators and Tools</h2><p><a class="chip" href="../2d-distance-calculator/">2D Distance Calculator</a><a class="chip" href="../3d-distance-calculator/">3D Distance Calculator</a><a class="chip" href="../slope-calculator/">Slope Calculator</a><a class="chip" href="../vector-calculator/">Vector Calculator</a><a class="chip" href="../distance-calculator/">Distance Calculator (basic)</a></p></section>"""

PAGE_JS = r"""
(function () {
  var $ = function (id) { return document.getElementById(id); }, E = window.DirCoord, out = $('ns-out'), stp = $('ns-steps'), ver = $('ns-verify'), err = $('ns-err'), dg = $('d-dg'), PREC = $('c-prec');
  var st = { task: 'analyze', dim: 2 }, last = null, ins = {};
  ['1', '2'].forEach(function (n) { ['x', 'y', 'z'].forEach(function (a) { ins[a + n] = $('c-' + a + n); }); });
  var EX = { analyze2: [['1', '5', '3', '2', '(1, 5) \u2192 (3, 2)'], ['0', '0', '6', '8', '(0, 0) \u2192 (6, 8)'], ['-4', '3', '2', '-5', 'negatives'], ['1/2', '1/3', '5/2', '4/3', 'fractions'], ['3', '1', '3', '9', 'vertical'], ['1', '4', '7', '4', 'horizontal'], ['2', '2', '2', '2', 'same point']],
    analyze3: [['1', '3', '7', '2', '4', '8', '(1,3,7) \u2192 (2,4,8)'], ['0', '0', '0', '2', '3', '6', '(0,0,0) \u2192 (2,3,6)'], ['1', '1', '1', '1', '1', '5', 'vertical'], ['1', '2', '3', '4', '6', '3', 'level'], ['1/2', '0', '1/4', '5/2', '1', '9/4', 'fractions']],
    missing2: [['4', '6', '2', '3', 'M (4, 6), P (2, 3)'], ['0', '0', '5', '-7', 'M at the origin'], ['1/2', '1/3', '0', '0', 'fractions'], ['2.5', '-1.5', '4', '1', 'decimals']],
    missing3: [['2', '3', '4', '1', '1', '1', 'M (2,3,4), P (1,1,1)'], ['0', '0', '0', '1', '2', '3', 'M at the origin'], ['1/2', '1', '3/2', '0', '0', '0', 'fractions']] };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function mn(s) { return String(s).replace(/(^|[^A-Za-z0-9])-(?=[\d.])/g, '$1\u2212'); }
  function note(t) { $('ns-note').textContent = t; }
  function copy(t) { var d = function () { note('Copied'); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(d, d); else { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); d(); } }
  function cp(t, l, txt) { return '<button type="button" class="btn2" data-copy="' + esc(t) + '" aria-label="' + esc(l) + '">' + (txt || 'Copy') + '</button>'; }
  function td(s, c) { return '<td' + (c ? ' class="' + c + '"' : '') + '>' + esc(mn(s)) + '</td>'; }
  function flag(t, hot) { return '<span class="ns-flag' + (hot ? ' r' : '') + '">' + esc(t) + '</span>'; }
  function table(head, rows) { return '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ' + esc(head.join(', ')) + '"><table class="ns-t"><thead><tr>' + head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>'; }
  var AX = ['x', 'y', 'z'];
  function names() { return st.task === 'analyze' ? ['Point 1', 'Point 2'] : ['Midpoint M', 'Known endpoint P']; }
  function layout() {
    var nm = names(); $('c-lg1').textContent = nm[0]; $('c-lg2').textContent = nm[1];
    ['1', '2'].forEach(function (n) {
      $('c-g' + n).className = 'xyz' + (st.dim === 2 ? ' two' : ''); ins['z' + n].parentNode.hidden = st.dim === 2;
      ['x', 'y', 'z'].forEach(function (a, i) { var lab = ins[a + n].parentNode.querySelector('label'), pre = st.task === 'analyze' ? a : a + (n === '1' ? 'M' : 'P'); lab.textContent = st.task === 'analyze' ? a + (n === '1' ? '\u2081' : '\u2082') : a + (n === '1' ? ' of M' : ' of P'); });
    });
    [].forEach.call(document.querySelectorAll('[data-task]'), function (b) { b.setAttribute('aria-pressed', String(b.dataset.task === st.task)); });
    [].forEach.call(document.querySelectorAll('[data-dim]'), function (b) { b.setAttribute('aria-pressed', String(Number(b.dataset.dim) === st.dim)); });
    var ex = EX[st.task + st.dim]; $('c-try').innerHTML = '<span class="ns-l">Try</span> ' + ex.map(function (e) { return '<button type="button" class="chipb" data-ex="' + e.slice(0, -1).join(',') + '">' + esc(e[e.length - 1]) + '</button>'; }).join('');
  }
  function arr(n) { return AX.slice(0, st.dim).map(function (a) { return ins[a + n].value; }); }
  function setFrom(list) { var d = st.dim; ['1', '2'].forEach(function (n, k) { AX.forEach(function (a, i) { ins[a + n].value = i < d ? list[k * d + i] : '0'; }); }); }
  function mark(f) { var order = []; ['1', '2'].forEach(function (n) { for (var i = 0; i < st.dim; i++) order.push(ins[AX[i] + n]); }); Object.keys(ins).forEach(function (k) { ins[k].classList.remove('bad'); ins[k].setAttribute('aria-invalid', 'false'); }); if (f >= 0 && order[f]) { order[f].classList.add('bad'); order[f].setAttribute('aria-invalid', 'true'); } }
  function nice(range) { var raw = range / 5, p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p; }
  function tickText(v, st2) { var d = Math.max(0, -Math.floor(Math.log10(st2))); var s = Math.abs(v) < st2 / 1e6 ? '0' : (Math.abs(v) >= 1e6 || (Math.abs(v) < 1e-3 && v !== 0)) ? v.toExponential(2) : v.toFixed(Math.min(d, 8)); return mn(s); }
  function diagram2(r) {
    var p = r.plot, a = p.p1.concat(p.p2, p.mid); if (!a.every(isFinite)) return '<p class="note">The diagram is not drawn for coordinates this large.</p>';
    var W = 560, H = 380, L = 46, R = 18, T = 16, B = 30, minx = Math.min(p.p1[0], p.p2[0]), maxx = Math.max(p.p1[0], p.p2[0]), miny = Math.min(p.p1[1], p.p2[1]), maxy = Math.max(p.p1[1], p.p2[1]), span = Math.max(maxx - minx, maxy - miny) || Math.max(2, Math.abs(p.p1[0]), Math.abs(p.p1[1]));
    var inc = function (lo, hi) { return 0 >= lo - 2 * span && 0 <= hi + 2 * span; };
    if (inc(minx, maxx)) { minx = Math.min(minx, 0); maxx = Math.max(maxx, 0); } if (inc(miny, maxy)) { miny = Math.min(miny, 0); maxy = Math.max(maxy, 0); }
    var padx = (maxx - minx) * .12 || span * .5, pady = (maxy - miny) * .12 || span * .5; minx -= padx; maxx += padx; miny -= pady; maxy += pady;
    var rx = maxx - minx, ry = maxy - miny, sc = Math.min((W - L - R) / rx, (H - T - B) / ry), ox = L + ((W - L - R) - rx * sc) / 2, oy = T + ((H - T - B) - ry * sc) / 2, X = function (x) { return ox + (x - minx) * sc; }, Y = function (y) { return oy + (maxy - y) * sc; };
    var stp2 = nice(Math.max(rx, ry)), g = '', v, k;
    for (v = Math.ceil(minx / stp2) * stp2, k = 0; v <= maxx && k < 40; v += stp2, k++) g += '<line class="gl" x1="' + X(v) + '" y1="' + Y(miny) + '" x2="' + X(v) + '" y2="' + Y(maxy) + '"/><text class="tk" x="' + X(v) + '" y="' + (H - 10) + '" text-anchor="middle">' + tickText(v, stp2) + '</text>';
    for (v = Math.ceil(miny / stp2) * stp2, k = 0; v <= maxy && k < 40; v += stp2, k++) g += '<line class="gl" x1="' + X(minx) + '" y1="' + Y(v) + '" x2="' + X(maxx) + '" y2="' + Y(v) + '"/><text class="tk" x="' + (L - 6) + '" y="' + (Y(v) + 4) + '" text-anchor="end">' + tickText(v, stp2) + '</text>';
    if (minx <= 0 && maxx >= 0) g += '<line class="ax" x1="' + X(0) + '" y1="' + Y(miny) + '" x2="' + X(0) + '" y2="' + Y(maxy) + '"/>'; if (miny <= 0 && maxy >= 0) g += '<line class="ax" x1="' + X(minx) + '" y1="' + Y(0) + '" x2="' + X(maxx) + '" y2="' + Y(0) + '"/>';
    var x1 = X(p.p1[0]), y1 = Y(p.p1[1]), x2 = X(p.p2[0]), y2 = Y(p.p2[1]), xm = X(p.mid[0]), ym = Y(p.mid[1]), s = '', miss = st.task === 'missing';
    if (!r.same && r.dir && p.p1[0] !== p.p2[0] && p.p1[1] !== p.p2[1]) s += '<polyline class="lg" fill="none" points="' + x1 + ',' + y1 + ' ' + x2 + ',' + y1 + ' ' + x2 + ',' + y2 + '"/>';
    s += '<line class="sg" x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '"/>';
    s += '<circle class="pt" cx="' + x1 + '" cy="' + y1 + '" r="6"/><circle class="' + (miss ? 'qp' : 'pt') + '" cx="' + x2 + '" cy="' + y2 + '" r="6"/>' + (r.same ? '' : '<circle class="mdp" cx="' + xm + '" cy="' + ym + '" r="6"/>');
    var lab = function (x, y, t) { return '<text class="lb" x="' + (x + 10) + '" y="' + (y - 10) + '">' + t + '</text>'; };
    s += r.same ? lab(x1, y1, 'P\u2081 = P\u2082') : lab(x1, y1, miss ? 'P' : 'P\u2081') + lab(x2, y2, miss ? 'Q (missing)' : 'P\u2082') + '<text class="lb" x="' + (xm + 10) + '" y="' + (ym + 20) + '">M</text>';
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Diagram of the segment, its midpoint and the right triangle of the coordinate differences">' + g + s + '</svg><p class="note">Equal scale on both axes. Orange line: the segment. Hollow dot: the midpoint. Dashed: &Delta;x and &Delta;y.' + (miss ? ' Filled orange dot: the missing endpoint.' : '') + '</p>';
  }
  function diagram3(r) {
    var p = r.plot; if (!p.p1.concat(p.p2, p.mid).every(isFinite)) return '<p class="note">The diagram is not drawn for coordinates this large.</p>';
    var dx = p.p2[0] - p.p1[0], dy = p.p2[1] - p.p1[1], dz = p.p2[2] - p.p1[2], pr = function (x, y, z) { return [x + 0.45 * y, z + 0.3 * y]; };
    var C = [[0, 0, 0], [dx, 0, 0], [dx, dy, 0], [0, dy, 0], [0, 0, dz], [dx, 0, dz], [dx, dy, dz], [0, dy, dz]].map(function (q) { return pr(q[0], q[1], q[2]); }), W = 560, H = 320, pad = 40;
    var xs = C.map(function (q) { return q[0]; }), ys = C.map(function (q) { return q[1]; }), mnx = Math.min.apply(0, xs), mxx = Math.max.apply(0, xs), mny = Math.min.apply(0, ys), mxy = Math.max.apply(0, ys), rx = (mxx - mnx) || 1, ry = (mxy - mny) || 1, sc = Math.min((W - 2 * pad) / rx, (H - 2 * pad) / ry), ox = pad + ((W - 2 * pad) - rx * sc) / 2, oy = pad + ((H - 2 * pad) - ry * sc) / 2;
    var f = function (q) { return [ox + (q[0] - mnx) * sc, H - (oy + (q[1] - mny) * sc)]; }, Q = C.map(f), M = f(pr(dx / 2, dy / 2, dz / 2)), s = '', ln = function (a, b, c) { return '<line class="' + c + '" x1="' + Q[a][0] + '" y1="' + Q[a][1] + '" x2="' + Q[b][0] + '" y2="' + Q[b][1] + '"/>'; }, miss = st.task === 'missing';
    [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]].forEach(function (e) { s += ln(e[0], e[1], 'gl'); });
    s += '<line class="lg" x1="' + Q[0][0] + '" y1="' + Q[0][1] + '" x2="' + Q[2][0] + '" y2="' + Q[2][1] + '"/><line class="lg" x1="' + Q[2][0] + '" y1="' + Q[2][1] + '" x2="' + Q[6][0] + '" y2="' + Q[6][1] + '"/>' + ln(0, 6, 'sg');
    s += '<circle class="pt" cx="' + Q[0][0] + '" cy="' + Q[0][1] + '" r="6"/><circle class="' + (miss ? 'qp' : 'pt') + '" cx="' + Q[6][0] + '" cy="' + Q[6][1] + '" r="6"/>' + (r.same ? '' : '<circle class="mdp" cx="' + M[0] + '" cy="' + M[1] + '" r="6"/><text class="lb" x="' + (M[0] + 10) + '" y="' + (M[1] + 20) + '">M</text>') + '<text class="lb" x="' + (Q[0][0] - 24) + '" y="' + (Q[0][1] + 18) + '">' + (miss ? 'P' : 'P\u2081') + '</text><text class="lb" x="' + (Q[6][0] + 10) + '" y="' + (Q[6][1] - 8) + '">' + (miss ? 'Q (missing)' : 'P\u2082') + '</text>';
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Schematic oblique view of the box spanned by the two points with the segment and its midpoint">' + s + '</svg><p class="note">Schematic oblique view (not to scale along y). Orange line: the segment. Hollow dot: the midpoint.' + (miss ? ' Filled orange dot: the missing endpoint.' : '') + '</p>';
  }
  function fail(r) { mark(r.empty ? -1 : r.field); err.textContent = r.empty ? r.hint : mn(r.error); err.classList.toggle('ns-hint', !!r.empty); out.innerHTML = ''; dg.innerHTML = ''; ver.innerHTML = ''; last = null; stp.innerHTML = '<p class="note">Enter the coordinates to see the working.</p>'; $('ns-q').textContent = 'Midpoint and direction'; }
  var cs = function (a) { return '(' + a.join(', ') + ')'; };
  function render() {
    var r = E.calc({ task: st.task, dim: st.dim, a: arr('1'), b: arr('2'), precision: PREC.value });
    if (!r.ok) return fail(r);
    mark(-1); err.textContent = ''; err.classList.remove('ns-hint');
    var miss = st.task === 'missing', D = r.dist, H = r.half, d = st.dim, k = r.places;
    $('ns-q').textContent = mn(miss ? 'Missing endpoint Q for M = ' + cs(r.mid) + ' and P = ' + cs(r.p1) : 'Segment from ' + cs(r.p1) + ' to ' + cs(r.p2));
    var headline = miss ? 'Q = ' + cs(r.p2) : 'M = ' + cs(r.mid), sub = miss ? 'Missing endpoint Q = 2M \u2212 P, with M = ' + cs(r.mid) + ' and P = ' + cs(r.p1) + '.' : 'Midpoint of ' + cs(r.p1) + ' and ' + cs(r.p2) + '.';
    var ex = function (o) { return o.exact + (o.rational ? '' : ' \u2248 ' + o.dec); };
    var big = '<div class="res"><div class="big"><span>' + esc(mn(headline)) + '</span>' + flag(r.verifyOk ? 'verified' : 'check failed', !r.verifyOk) + cp(mn(miss ? cs(r.p2) : cs(r.mid)), miss ? 'Copy the missing endpoint' : 'Copy the midpoint') + '</div><div class="sub">' + esc(mn(sub)) + '</div></div>';
    var rows = [];
    if (miss) rows.push(['Missing endpoint Q', cs(r.p2), 'Q = 2M \u2212 P']);
    rows.push(['Midpoint M', cs(r.mid), 'exact']); rows.push([miss ? 'Distance d (P to Q)' : 'Distance d (P\u2081 to P\u2082)', ex(D), D.rational ? 'exact' : 'exact radical and decimal']);
    rows.push([miss ? 'P to midpoint' : 'Endpoint 1 to midpoint', ex(r.toMid[0]), 'equals d / 2']); rows.push([miss ? 'Q to midpoint' : 'Endpoint 2 to midpoint', ex(r.toMid[1]), 'equals d / 2']);
    rows.push(['Coordinate differences', AX.slice(0, d).map(function (a, i) { return '\u0394' + a + ' = ' + r.diff[i]; }).join(', '), 'point 2 \u2212 point 1']); rows.push(['Squared distance d\u00b2', r.q, 'exact']);
    if (d === 2) {
      rows.push(['Slope m = \u0394y / \u0394x', r.slope ? r.slope.text + (r.slope.dec ? ' \u2248 ' + r.slope.dec : '') : 'undefined', r.slope ? 'rise over run' : r.same ? 'identical points' : 'vertical line']);
      if (r.dir) { rows.push(['Direction angle \u03b8', r.dir.degText + '\u00b0', 'atan2(\u0394y, \u0394x), counter-clockwise from +X, ' + r.dir.radText + ' rad']); rows.push(['Bearing', r.dir.bearingText + '\u00b0', 'clockwise from +Y (north)']); rows.push(['Reverse direction', r.dir.reverseText + '\u00b0', 'from point 2 back to point 1']); } else rows.push(['Direction angle \u03b8', 'undefined', 'identical points']);
    }
    if (r.unit) rows.push(['Unit direction vector \u00fb', '(' + r.unit.map(function (u) { return u.exact; }).join(', ') + ')', 'exact radical form']), rows.push(['\u00fb as decimals', '(' + r.unit.map(function (u) { return u.dec; }).join(', ') + ')', 'length 1']);
    if (d === 3 && r.ang3) { rows.push(['Elevation angle', r.ang3.elevText + '\u00b0', 'above the horizontal (negative = downward)']); if (r.ang3.plan) rows.push(['Plan bearing / direction', r.ang3.plan.bearingText + '\u00b0 / ' + r.ang3.plan.degText + '\u00b0', 'clockwise from +Y / counter-clockwise from +X']); rows.push(['Angles to the x, y, z axes', r.ang3.axes.map(function (a) { return a.text + '\u00b0'; }).join(', '), 'direction angles \u03b1, \u03b2, \u03b3']); }
    var eqs = '';
    if (!r.same) {
      var L = [], e = r.eq;
      if (d === 2) { L.push(['Line (slope-intercept)', e.slopeIntercept]); if (e.kind === 'oblique') L.push(['Point-slope form', e.pointSlope]); L.push(['General form', e.general]); L.push(['Segment (where it exists)', e.domain]); L.push(['Parametric', e.parametric.join(',   ')]); L.push(['Vector form', e.vector]); L.push([e.bisectorKind.split(' (')[0], e.bisector]); }
      else { L.push(['Vector form', e.vector]); L.push(['Parametric', e.parametric.join(',   ')]); L.push(['Symmetric form', e.symmetric.join('  =  ')]); L.push([e.bisectorKind.split(' (')[0], e.bisector]); }
      eqs = '<h3>Line segment equation</h3><ul class="eqs">' + L.map(function (x) { return '<li><b>' + esc(x[0]) + ':</b> ' + esc(mn(x[1])) + '</li>'; }).join('') + '</ul><p class="note">' + esc(e.parametricRange || '') + (e.symmetricNote ? ' ' + esc(e.symmetricNote) : '') + '</p>';
    }
    out.innerHTML = big + (r.warnings.length ? '<p class="note ns-warn">' + r.warnings.map(esc).join(' ') + '</p>' : '') + table(['Quantity', 'Result', 'Note'], rows.map(function (x) { return '<tr>' + td(x[0]) + td(x[1], 'r') + td(x[2]) + '</tr>'; })) + eqs + r.notes.map(function (n) { return '<p class="note">' + esc(mn(n)) + '</p>'; }).join('') + '<div class="ns-act">' + cp(r.summary, 'Copy the whole result', 'Copy result') + '<button type="button" class="btn2" data-act="save">Save as .txt</button><button type="button" class="btn2" data-act="print">Print</button></div>';
    dg.innerHTML = d === 2 ? diagram2(r) : diagram3(r);
    stp.innerHTML = '<ol class="steps">' + r.steps.map(function (s) { return '<li>' + esc(mn(s)) + '</li>'; }).join('') + '</ol>';
    ver.innerHTML = '<p>' + (r.verifyOk ? flag('Verified', false) + ' Every check below agrees with the result.' : flag('Check failed', true) + ' A check did not agree. Please report these coordinates.') + '</p><ul class="vl">' + r.verify.map(function (c) { return '<li>' + (c[1] ? '\u2713 ' : '\u2717 ') + esc(c[0]) + '</li>'; }).join('') + '</ul>';
    last = { text: r.summary };
  }
  function saveTxt() { if (!last) return; var b = new Blob([last.text + '\n\nCalculated exactly in the browser by Elecmetric Midpoint and Direction Calculator (' + location.href.split('#')[0] + ').\n'], { type: 'text/plain;charset=utf-8' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'midpoint-direction-result.txt'; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000); }
  $('ns').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.copy) { copy(b.dataset.copy); return; }
    if (b.dataset.task) { st.task = b.dataset.task; var ex = EX[st.task + st.dim][0]; layout(); setFrom(ex.slice(0, -1)); render(); return; }
    if (b.dataset.dim) { st.dim = Number(b.dataset.dim); layout(); setFrom(EX[st.task + st.dim][0].slice(0, -1)); render(); return; }
    if (b.dataset.ex) { setFrom(b.dataset.ex.split(',')); render(); return; }
    if (b.dataset.act === 'print') { window.print(); return; }
    if (b.dataset.act === 'save') { saveTxt(); return; }
    if (b.dataset.act === 'swap') { var d = st.dim, a = arr('1'), c = arr('2'); setFrom(c.concat(a)); render(); return; }
    if (b.dataset.act === 'clearall') { setFrom(Array(st.dim * 2).fill('')); render(); ins.x1.focus(); return; }
    if (b.dataset.act === 'reset') { PREC.value = '4'; setFrom(EX[st.task + st.dim][0].slice(0, -1)); render(); ins.x1.focus(); }
  });
  Object.keys(ins).forEach(function (k) { ins[k].addEventListener('input', render); }); PREC.addEventListener('change', render);
  layout(); setFrom(EX.analyze2[0].slice(0, -1)); render();
})();
"""
html = head + shell_header + main + tail + '<script>' + engine + '</script>\n<script>' + PAGE_JS + '</script>' + sw
os.makedirs(os.path.join(root, 'calculators/midpoint-and-direction-calculator'), exist_ok=True)
import sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import distance_modes_patch; html = distance_modes_patch.apply(html, 'midpoint-and-direction-calculator')
open(os.path.join(root, 'calculators/midpoint-and-direction-calculator/index.html'), 'w', encoding='utf-8').write(html)
print(len(html), 'bytes written')
