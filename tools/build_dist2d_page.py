#!/usr/bin/env python3
"""Builds calculators/2d-distance-calculator/index.html: the page shell (head, header, footer) is taken from calculators/lcm-calculator/index.html,
the engine is tools/dist2d_engine.js inlined, and the page script is below."""
import re, os
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
s = open(os.path.join(root, 'calculators/lcm-calculator/index.html'), encoding='utf-8').read()
engine = open(os.path.join(root, 'tools/dist2d_engine.js'), encoding='utf-8').read()

TITLE = '2D Distance Calculator | Distance Between Two Points with Steps'
DESC = 'Distance between two points on a plane: exact radical and decimal, midpoint, slope, direction angle, step-by-step working and a coordinate diagram. Accepts fractions and decimals.'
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

MODES = ['Mode 01 \u00b7 2D Distance', 'Mode 02 \u00b7 3D Distance', 'Mode 03 \u00b7 GPS &amp; Geographical Distance', 'Mode 04 \u00b7 Interactive Map Distance', 'Mode 05 \u00b7 Midpoint, Direction &amp; Coordinate Analysis', 'Mode 06 \u00b7 Advanced Distance Metrics', 'Mode 07 \u00b7 Polyline &amp; Route Distance', 'Mode 08 \u00b7 Engineering &amp; Surveying Distance']
modes_html = '<a class="chip on" href="../2d-distance-calculator/" aria-current="page">' + MODES[0] + '</a>' + ''.join('<span class="chip soon" aria-disabled="true">' + m + ' (coming)</span>' for m in MODES[1:])

UNITOPTS = '<option value="none" selected>No unit (plain numbers)</option><option value="mm">millimetres (mm)</option><option value="cm">centimetres (cm)</option><option value="m">metres (m)</option><option value="km">kilometres (km)</option><option value="in">inches (in)</option><option value="ft">feet (ft)</option><option value="yd">yards (yd)</option><option value="mi">miles (mi)</option><option value="nmi">nautical miles (nmi)</option>'
def pt(n, x, y):
    return ('<fieldset class="pt"><legend>Point %d</legend><div class="xy"><div class="ns-f"><label class="ns-l" for="d-x%d">x\u2081</label><input id="d-x%d" class="ns-in cin" data-f="%d" type="text" inputmode="text" autocomplete="off" autocorrect="off" spellcheck="false" value="%s"></div>'
            '<div class="ns-f"><label class="ns-l" for="d-y%d">y\u2081</label><input id="d-y%d" class="ns-in cin" data-f="%d" type="text" inputmode="text" autocomplete="off" autocorrect="off" spellcheck="false" value="%s"></div></div></fieldset>') % (n, n, n, (n-1)*2, x, n, n, (n-1)*2+1, y)
p1 = pt(1, '1', '5'); p2 = pt(2, '3', '2').replace('x\u2081', 'x\u2082').replace('y\u2081', 'y\u2082')
p1 = p1  # labels for point 1 stay x1 y1

main = '''<main class="w"><nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="../../">Home</a></li><li><a href="../../categories/mathematics/">Mathematics</a></li><li><a href="../../categories/mathematics/#geometry">Geometry</a></li><li><span aria-current="page">2D Distance Calculator</span></li></ol></nav><h1>2D Distance Calculator</h1><p class="lede">Enter the coordinates of two points on a plane and get the straight-line distance as an exact radical and as a decimal, with the midpoint, the horizontal and vertical changes, the slope, the direction angle, the working and a coordinate diagram. Coordinates can be negative, decimal, fractions or scientific notation, and nothing is rounded until the answer is shown. Measure. Calculate. Verify.</p><nav class="jump" aria-label="On this page"><a class="chip" href="#formula">Formula</a><a class="chip" href="#special">Special cases</a><a class="chip" href="#examples">Worked examples</a><a class="chip" href="#conventions">Conventions</a><a class="chip" href="#gps">Not for latitude and longitude</a><a class="chip" href="#faq">FAQ</a></nav>
<div id="ns"><nav class="fmodes" aria-label="Distance Calculator modes"><span class="ns-l">Distance &amp; Coordinate Measurement</span>''' + modes_html + '''</nav>
<section class="card ns-card"><p class="pq" id="ns-q" aria-live="polite">Distance between (1, 5) and (3, 2)</p>
<div class="pgrid">''' + p1 + p2 + '''</div>
<div class="ogrid"><div class="ns-f"><label class="ns-l" for="d-prec">Decimal places</label><select id="d-prec" class="ns-sel"><option>0</option><option>1</option><option>2</option><option>3</option><option selected>4</option><option>5</option><option>6</option><option>8</option><option>10</option><option>12</option></select></div><div class="ns-f"><label class="ns-l" for="d-uin">Coordinate unit</label><select id="d-uin" class="ns-sel">''' + UNITOPTS + '''</select></div><div class="ns-f"><label class="ns-l" for="d-uout">Also show the distance in</label><select id="d-uout" class="ns-sel" disabled>''' + UNITOPTS.replace(' selected', '') + '''</select></div></div>
<p class="note">Use the same unit for x and y. Whole numbers, decimals (&minus;2.5), fractions (3/4) and scientific notation (1.5e3) are accepted. Use a decimal point, not a comma.</p>
<p class="note ns-msg" id="ns-err" role="status"></p>
<div class="ns-act"><button type="button" class="btn2" data-act="swap">Swap points</button><button type="button" class="btn2" data-act="reset">Reset</button><button type="button" class="btn2" data-act="clearall">Clear all</button></div>
<div class="ns-try"><span class="ns-l">Try</span> <button type="button" class="chipb" data-ex="1,5,3,2">(1, 5) &rarr; (3, 2)</button><button type="button" class="chipb" data-ex="0,0,3,4">(0, 0) &rarr; (3, 4)</button><button type="button" class="chipb" data-ex="-2,-1,4,7">(&minus;2, &minus;1) &rarr; (4, 7)</button><button type="button" class="chipb" data-ex="0,0,6,6">(0, 0) &rarr; (6, 6)</button><button type="button" class="chipb" data-ex="1/2,1/3,5/2,4/3">fractions</button><button type="button" class="chipb" data-ex="1.5,2.5,4.5,6.5">decimals</button><button type="button" class="chipb" data-ex="2,2,2,2">same point</button><button type="button" class="chipb" data-ex="1,1,9,1">horizontal</button><button type="button" class="chipb" data-ex="3,-4,3,8">vertical</button></div>
<p class="note" id="ns-note" role="status"></p></section>
<section class="card" aria-live="polite"><h2>Result</h2><div id="ns-out"></div><div class="dg" id="d-dg"></div></section>
<section class="card"><h2>Working</h2><div id="ns-steps"></div></section>
<section class="card"><h2>Independent checks</h2><div id="ns-verify"></div></section></div>
<section id="formula"><h2>The distance formula</h2><p>The distance between P<sub>1</sub>(x<sub>1</sub>, y<sub>1</sub>) and P<sub>2</sub>(x<sub>2</sub>, y<sub>2</sub>) comes from the Pythagorean theorem. The horizontal change &Delta;x and the vertical change &Delta;y are the two legs of a right triangle and the segment between the points is its hypotenuse:</p><div class="f">d = &radic;((x&#8322; &minus; x&#8321;)&sup2; + (y&#8322; &minus; y&#8321;)&sup2;)     d&sup2; = &Delta;x&sup2; + &Delta;y&sup2;</div><p>Because the differences are squared, the order of the points does not matter and negative coordinates need no special treatment. This calculator keeps d&sup2; as an exact fraction, writes d as a simplified radical (for example 72 gives 6&radic;2) and only then rounds the decimal, so the digits shown are correct.</p></section>
<section id="special"><h2>Special cases</h2><ul><li><strong>Identical points:</strong> d = 0. The slope and the direction are undefined.</li><li><strong>Same y-coordinate:</strong> a horizontal line, d = |&Delta;x|, slope 0.</li><li><strong>Same x-coordinate:</strong> a vertical line, d = |&Delta;y|, the slope is undefined.</li><li><strong>Points in different quadrants:</strong> fully supported, with no change to the method.</li></ul></section>
<section id="examples"><h2>Worked examples</h2><div class="tw" tabindex="0" role="region" aria-label="Scrollable table: worked examples"><table><thead><tr><th>Points</th><th>d&sup2;</th><th>Distance</th><th>Midpoint</th><th>Slope</th><th>Direction</th></tr></thead><tbody><tr><td>(1, 5), (3, 2)</td><td class="n">13</td><td class="n">&radic;13 &asymp; 3.6056</td><td class="n">(2, 3.5)</td><td class="n">&minus;1.5</td><td class="n">303.6901&deg;</td></tr><tr><td>(0, 0), (3, 4)</td><td class="n">25</td><td class="n">5</td><td class="n">(1.5, 2)</td><td class="n">4/3</td><td class="n">53.1301&deg;</td></tr><tr><td>(0, 0), (6, 6)</td><td class="n">72</td><td class="n">6&radic;2 &asymp; 8.4853</td><td class="n">(3, 3)</td><td class="n">1</td><td class="n">45&deg;</td></tr><tr><td>(2, 2), (2, 2)</td><td class="n">0</td><td class="n">0</td><td class="n">(2, 2)</td><td class="n">undefined</td><td class="n">undefined</td></tr></tbody></table></div><p class="note">The first row is the example in the product note: &Delta;x = 2, &Delta;y = &minus;3, d = &radic;13 = 3.60555&hellip;, direction 303.6901&deg; from the +X axis.</p></section>
<section id="conventions"><h2>Conventions used</h2><ul><li><strong>Direction angle:</strong> measured counter-clockwise from the +X axis, from 0&deg; up to but not including 360&deg;, using atan2(&Delta;y, &Delta;x).</li><li><strong>Bearing:</strong> measured clockwise from the +Y axis (north on a map), from 0&deg; up to but not including 360&deg;. A bearing is 90&deg; minus the direction angle, wrapped into that range.</li><li><strong>Units:</strong> every coordinate must be in the same unit. The unit selector labels the result and converts the distance using exact definitions (1 in = 0.0254 m, 1 ft = 0.3048 m, 1 mi = 1,609.344 m, 1 nmi = 1,852 m). The differences, midpoint and slope stay in the coordinate unit.</li><li><strong>Precision:</strong> exact values such as 3.5 are shown without padding; values that do not end within the chosen places keep all of them. The angle is shown to at most 10 places.</li><li><strong>Size limits:</strong> up to 60 significant digits per coordinate and exponents up to &plusmn;300.</li></ul></section>
<section id="gps"><h2>Do not use this for latitude and longitude</h2><p>A degree of longitude is shorter than a degree of latitude away from the equator, so treating latitude and longitude as ordinary x and y gives the wrong distance. For GPS coordinates use the geographical distance mode. For short site measurements use projected local coordinates in metres. A straight-line distance is also not a cable or road length: a real route that turns or goes around obstacles is longer.</p></section>
<section id="faq"><h2>Questions</h2><h3>How do I find the distance between two points?</h3><p>Subtract the x-coordinates and the y-coordinates, square both differences, add them and take the square root. For (1, 5) and (3, 2): &Delta;x = 2, &Delta;y = &minus;3, d&sup2; = 4 + 9 = 13, so d = &radic;13 &asymp; 3.6056.</p><h3>What is the exact radical form?</h3><p>It is the distance written without rounding. A value such as &radic;72 is simplified to 6&radic;2 by taking out the square factors. When d&sup2; is a perfect square the distance is a whole number or fraction and is shown exactly.</p><h3>Can I enter fractions?</h3><p>Yes. Type 1/2 or 7/3. They are calculated exactly, so 1/3 is never turned into 0.333.</p><h3>Does the order of the points matter?</h3><p>Not for the distance, the midpoint or the squared differences. The slope is also unchanged. The direction angle changes by 180&deg; when the points are swapped.</p><h3>Is anything sent to a server?</h3><p>The calculation runs in your browser. This page also loads Google Tag Manager; data collected by tags depends on its configuration.</p></section>
<section id="related"><h2>Related Calculators and Tools</h2><p><a class="chip" href="../distance-calculator/">Distance Calculator (2D or 3D)</a><a class="chip" href="../slope-calculator/">Slope Calculator</a><a class="chip" href="../pythagorean-theorem-calculator/">Pythagorean Theorem Calculator</a><a class="chip" href="../vector-calculator/">Vector Calculator</a><a class="chip" href="../triangle-calculator/">Triangle Calculator</a><a class="chip" href="../area-calculator/">Area Calculator</a></p></section>'''

PAGE_JS = r'''
(function () {
  var $ = function (id) { return document.getElementById(id); }, E = window.Dist2D, out = $('ns-out'), stp = $('ns-steps'), ver = $('ns-verify'), err = $('ns-err'), dg = $('d-dg');
  var ins = [].slice.call(document.querySelectorAll('.cin')), PREC = $('d-prec'), UI = $('d-uin'), UO = $('d-uout'), last = null;
  var DEF = ['1', '5', '3', '2'];
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function mn(s) { return String(s).replace(/(^|[^A-Za-z0-9])-(?=\d)/g, '$1\u2212'); }
  function note(t) { $('ns-note').textContent = t; }
  function copy(t) { var d = function () { note('Copied'); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(d, d); else { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); d(); } }
  function cp(t, l, txt) { return '<button type="button" class="btn2" data-copy="' + esc(t) + '" aria-label="' + esc(l) + '">' + (txt || 'Copy') + '</button>'; }
  function td(s, c) { return '<td' + (c ? ' class="' + c + '"' : '') + '>' + esc(mn(s)) + '</td>'; }
  function flag(t, hot) { return '<span class="ns-flag' + (hot ? ' r' : '') + '">' + esc(t) + '</span>'; }
  function table(head, rows) { return '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ' + esc(head.join(', ')) + '"><table class="ns-t"><thead><tr>' + head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>'; }
  function vals() { return ins.map(function (i) { return i.value; }); }
  function setVals(a) { ins.forEach(function (i, k) { i.value = a[k]; }); }
  function mark(f) { ins.forEach(function (i, k) { var b = k === f; i.classList.toggle('bad', b); i.setAttribute('aria-invalid', String(b)); }); }
  function units() { UO.disabled = UI.value === 'none'; if (UI.value === 'none') UO.value = 'none'; else if (UO.value === 'none') UO.value = UI.value; }
  function nice(range) { var raw = range / 5, p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p; }
  function tickText(v, st) { var d = Math.max(0, -Math.floor(Math.log10(st)) + (st < 1 ? 0 : 0)); var s = Math.abs(v) < st / 1e6 ? '0' : (Math.abs(v) >= 1e6 || (Math.abs(v) < 1e-3 && v !== 0)) ? v.toExponential(2) : v.toFixed(Math.min(d, 8)); return mn(s); }
  function diagram(r) {
    var p = r.plot, a = [p.x1, p.y1, p.x2, p.y2, p.mx, p.my];
    if (!a.every(isFinite)) return '<p class="note">The diagram is not drawn for coordinates this large.</p>';
    var W = 560, H = 380, L = 46, R = 18, T = 16, B = 30, minx = Math.min(p.x1, p.x2), maxx = Math.max(p.x1, p.x2), miny = Math.min(p.y1, p.y2), maxy = Math.max(p.y1, p.y2);
    var span = Math.max(maxx - minx, maxy - miny, 0);
    if (span === 0) span = Math.max(2, Math.abs(p.x1), Math.abs(p.y1)) || 2;
    var inc = function (lo, hi, z) { return (z >= lo - 2 * span && z <= hi + 2 * span); };
    if (inc(minx, maxx, 0)) { minx = Math.min(minx, 0); maxx = Math.max(maxx, 0); }
    if (inc(miny, maxy, 0)) { miny = Math.min(miny, 0); maxy = Math.max(maxy, 0); }
    var padx = (maxx - minx) * .12 || span * .5, pady = (maxy - miny) * .12 || span * .5; minx -= padx; maxx += padx; miny -= pady; maxy += pady;
    var rx = maxx - minx, ry = maxy - miny, sc = Math.min((W - L - R) / rx, (H - T - B) / ry), ox = L + ((W - L - R) - rx * sc) / 2, oy = T + ((H - T - B) - ry * sc) / 2;
    var X = function (x) { return ox + (x - minx) * sc; }, Y = function (y) { return oy + (maxy - y) * sc; };
    var st = nice(Math.max(rx, ry)), g = '', k, v;
    for (v = Math.ceil(minx / st) * st, k = 0; v <= maxx && k < 40; v += st, k++) g += '<line class="gl" x1="' + X(v) + '" y1="' + Y(miny) + '" x2="' + X(v) + '" y2="' + Y(maxy) + '"/><text class="tk" x="' + X(v) + '" y="' + (H - 10) + '" text-anchor="middle">' + tickText(v, st) + '</text>';
    for (v = Math.ceil(miny / st) * st, k = 0; v <= maxy && k < 40; v += st, k++) g += '<line class="gl" x1="' + X(minx) + '" y1="' + Y(v) + '" x2="' + X(maxx) + '" y2="' + Y(v) + '"/><text class="tk" x="' + (L - 6) + '" y="' + (Y(v) + 4) + '" text-anchor="end">' + tickText(v, st) + '</text>';
    if (minx <= 0 && maxx >= 0) g += '<line class="ax" x1="' + X(0) + '" y1="' + Y(miny) + '" x2="' + X(0) + '" y2="' + Y(maxy) + '"/>';
    if (miny <= 0 && maxy >= 0) g += '<line class="ax" x1="' + X(minx) + '" y1="' + Y(0) + '" x2="' + X(maxx) + '" y2="' + Y(0) + '"/>';
    var x1 = X(p.x1), y1 = Y(p.y1), x2 = X(p.x2), y2 = Y(p.y2), s = '';
    if (!r.same && r.type === 'oblique') s += '<polyline class="lg" fill="none" points="' + x1 + ',' + y1 + ' ' + x2 + ',' + y1 + ' ' + x2 + ',' + y2 + '"/><text class="dl" x="' + ((x1 + x2) / 2) + '" y="' + (y1 + (y2 > y1 ? -6 : 16)) + '" text-anchor="middle">\u0394x = ' + esc(mn(r.dx)) + '</text><text class="dl" x="' + (x2 + (x2 > x1 ? 8 : -8)) + '" y="' + ((y1 + y2) / 2) + '" text-anchor="' + (x2 > x1 ? 'start' : 'end') + '">\u0394y = ' + esc(mn(r.dy)) + '</text>';
    s += '<line class="sg" x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '"/>';
    if (!r.same) s += '<circle class="md" cx="' + X(p.mx) + '" cy="' + Y(p.my) + '" r="5"/>';
    s += '<circle class="pt" cx="' + x1 + '" cy="' + y1 + '" r="6"/><circle class="pt" cx="' + x2 + '" cy="' + y2 + '" r="6"/>';
    var lab = function (x, y, o, t) { return '<text class="lb" x="' + (x + (o ? 10 : 10)) + '" y="' + (y - 10) + '">' + t + '</text>'; };
    s += r.same ? lab(x1, y1, 1, 'P\u2081 = P\u2082') : lab(x1, y1, 1, 'P\u2081') + lab(x2, y2, 1, 'P\u2082');
    if (!r.same) s += '<text class="dd" x="' + ((x1 + x2) / 2 + 12) + '" y="' + ((y1 + y2) / 2 - 8) + '">d = ' + esc(mn(r.dist.rational ? r.dist.exact : '\u2248 ' + r.dist.dec)) + '</text>';
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Diagram of the two points, the segment between them and the right triangle of \u0394x and \u0394y">' + g + s + '</svg><p class="note">Equal scale on both axes. Orange: the segment. Dashed: \u0394x and \u0394y. Hollow dot: the midpoint.</p>';
  }
  function fail(r) {
    mark(r.empty ? -1 : r.field); err.textContent = r.empty ? r.hint : mn(r.error); err.classList.toggle('ns-hint', !!r.empty);
    out.innerHTML = ''; dg.innerHTML = ''; ver.innerHTML = ''; last = null; stp.innerHTML = '<p class="note">Enter the coordinates of two points to see the working.</p>'; $('ns-q').textContent = 'Distance between two points';
  }
  function render() {
    units();
    var v = vals(), r = E.calc({ x1: v[0], y1: v[1], x2: v[2], y2: v[3], precision: PREC.value, unitIn: UI.value, unitOut: UO.value });
    if (!r.ok) return fail(r);
    mark(-1); err.textContent = ''; err.classList.remove('ns-hint');
    $('ns-q').textContent = mn('Distance between (' + r.p1.x + ', ' + r.p1.y + ') and (' + r.p2.x + ', ' + r.p2.y + ')');
    var u = r.unit ? ' ' + r.unit : '';
    var big = '<div class="res"><div class="big"><span>d = ' + esc(r.dist.exact) + (r.dist.rational ? '' : ' \u2248 ' + esc(r.dist.dec)) + esc(u) + '</span>' + flag(r.verifyOk ? 'verified' : 'check failed', !r.verifyOk) + cp(r.dist.rational ? r.dist.exact : r.dist.dec, 'Copy the distance') + '</div><div class="sub">' + esc(mn(r.sentence)) + '</div></div>';
    var rows = [['Distance d', r.dist.exact + (r.dist.rational ? '' : ' \u2248 ' + r.dist.dec) + u, r.dist.rational ? 'exact' : 'exact radical and decimal'], ['Squared distance d\u00b2', r.q, 'exact'], ['Horizontal change \u0394x', r.dx + u, 'x\u2082 \u2212 x\u2081'], ['Vertical change \u0394y', r.dy + u, 'y\u2082 \u2212 y\u2081'], ['Midpoint', '(' + r.mid.x + ', ' + r.mid.y + ')', 'exact'], ['Slope', r.slope ? r.slope.text + (r.slope.dec ? ' \u2248 ' + r.slope.dec : '') : 'undefined', 'rise over run']];
    if (r.slope && r.slope.dec) rows[5][1] = r.slope.exact + ' \u2248 ' + r.slope.dec;
    if (r.angle) { rows.push(['Direction angle', r.angle.degText + '\u00b0', 'counter-clockwise from +X, ' + r.angle.radText + ' rad']); rows.push(['Bearing', r.angle.bearingText + '\u00b0', 'clockwise from +Y (north)']); } else rows.push(['Direction angle', 'undefined', 'identical points']);
    if (r.conv) rows.splice(1, 0, ['Distance in ' + r.conv.unit, r.conv.dec + ' ' + r.conv.unit, 'exact unit factor ' + r.conv.factor]);
    out.innerHTML = big + (r.warnings.length ? '<p class="note ns-warn">' + r.warnings.map(esc).join(' ') + '</p>' : '') + table(['Quantity', 'Result', 'Note'], rows.map(function (x) { return '<tr>' + td(x[0]) + td(x[1], 'r') + td(x[2]) + '</tr>'; })) + r.notes.map(function (n) { return '<p class="note">' + esc(mn(n)) + '</p>'; }).join('') + '<div class="ns-act">' + cp(r.summary, 'Copy the whole result', 'Copy result') + '<button type="button" class="btn2" data-act="save">Save as .txt</button><button type="button" class="btn2" data-act="print">Print</button></div>';
    dg.innerHTML = diagram(r);
    stp.innerHTML = '<ol class="steps">' + r.steps.map(function (s) { return '<li>' + esc(mn(s)) + '</li>'; }).join('') + '</ol>';
    ver.innerHTML = '<p>' + (r.verifyOk ? flag('Verified', false) + ' Every check below agrees with the result.' : flag('Check failed', true) + ' A check did not agree. Please report these coordinates.') + '</p><ul class="vl">' + r.verify.map(function (c) { return '<li>' + (c[1] ? '\u2713 ' : '\u2717 ') + esc(c[0]) + '</li>'; }).join('') + '</ul>';
    last = { text: r.summary };
  }
  function saveTxt() { if (!last) return; var b = new Blob([last.text + '\n\nCalculated exactly in the browser by Elecmetric 2D Distance Calculator (' + location.href.split('#')[0] + ').\n'], { type: 'text/plain;charset=utf-8' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = '2d-distance-result.txt'; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000); }
  $('ns').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.copy) { copy(b.dataset.copy); return; }
    if (b.dataset.ex) { setVals(b.dataset.ex.split(',')); render(); return; }
    if (b.dataset.act === 'print') { window.print(); return; }
    if (b.dataset.act === 'save') { saveTxt(); return; }
    if (b.dataset.act === 'swap') { var v = vals(); setVals([v[2], v[3], v[0], v[1]]); render(); return; }
    if (b.dataset.act === 'clearall') { setVals(['', '', '', '']); render(); ins[0].focus(); return; }
    if (b.dataset.act === 'reset') { setVals(DEF); PREC.value = '4'; UI.value = 'none'; render(); ins[0].focus(); }
  });
  ins.forEach(function (i) { i.addEventListener('input', render); });
  [PREC, UO].forEach(function (x) { x.addEventListener('change', render); });
  UI.addEventListener('change', function () { UO.value = UI.value; render(); });
  render();
})();
'''
html = head + shell_header + main + tail + '<script>' + engine + '</script>\n<script>' + PAGE_JS + '</script>' + sw
os.makedirs(os.path.join(root, 'calculators/2d-distance-calculator'), exist_ok=True)
import sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import distance_modes_patch; html = distance_modes_patch.apply(html, '2d-distance-calculator')
open(os.path.join(root, 'calculators/2d-distance-calculator/index.html'), 'w', encoding='utf-8').write(html)
print(len(html), 'bytes written')
