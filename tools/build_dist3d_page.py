#!/usr/bin/env python3
"""Builds calculators/3d-distance-calculator/index.html: the page shell (head, header, footer) is taken from calculators/lcm-calculator/index.html,
the engine is tools/dist3d_engine.js inlined, and the page script is below."""
import re, os
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
s = open(os.path.join(root, 'calculators/lcm-calculator/index.html'), encoding='utf-8').read()
engine = open(os.path.join(root, 'tools/dist3d_engine.js'), encoding='utf-8').read()

TITLE = '3D Distance Calculator | Distance Between Two Points in Space'
DESC = 'Distance between two points in 3D space: exact radical and decimal, horizontal and vertical separation, midpoint, unit vector, elevation angle, steps and a diagram. Accepts fractions and decimals.'
head_end = s.index('</head>')
head = s[:head_end]
head = re.sub(r'<title>.*?</title>', '<title>' + TITLE + '</title>', head)
head = re.sub(r'(<meta name="description" content=")[^"]*', r'\g<1>' + DESC, head)
head = re.sub(r'(<meta property="og:title" content=")[^"]*', r'\g<1>' + TITLE, head)
head = re.sub(r'(<meta name="twitter:title" content=")[^"]*', r'\g<1>' + TITLE, head)
head = re.sub(r'(<meta property="og:description" content=")[^"]*', r'\g<1>' + DESC, head)
head = re.sub(r'(<meta name="twitter:description" content=")[^"]*', r'\g<1>' + DESC, head)
extra_css = '''<style>#ns .pgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:8px 0}#ns .xyz{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}#ns fieldset.pt{border:1px solid var(--line);border-radius:10px;padding:8px 12px 12px;margin:0}#ns fieldset.pt legend{font:700 13px var(--body);padding:0 6px}#ns .xy{display:grid;grid-template-columns:1fr 1fr;gap:10px}#ns .ogrid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:8px 0}#ns .dg{margin:12px 0 4px}#ns .dg svg{display:block;width:100%;max-width:560px;height:auto;font:12px var(--body)}#ns .dg .gl{stroke:var(--line);stroke-width:1}#ns .dg .ax{stroke:var(--muted);stroke-width:1.5}#ns .dg .tk{fill:var(--muted);font-size:11px}#ns .dg .sg{stroke:var(--orange);stroke-width:3}#ns .dg .lg{stroke:var(--cyan);stroke-width:2;stroke-dasharray:6 4}#ns .dg .pt{fill:var(--navy);stroke:var(--surface);stroke-width:2}#ns .dg .md{fill:var(--surface);stroke:var(--orange);stroke-width:2.5}#ns .dg text.lb{fill:var(--ink);font-weight:700;font-size:13px;paint-order:stroke;stroke:var(--surface);stroke-width:4px}#ns .dg text.dl{fill:var(--cyan);font-weight:600;font-size:12px;paint-order:stroke;stroke:var(--surface);stroke-width:4px}#ns .dg text.dd{fill:var(--gold);font-weight:700;font-size:13px;paint-order:stroke;stroke:var(--surface);stroke-width:4px}@media(max-width:700px){#ns .pgrid,#ns .ogrid{grid-template-columns:1fr}}</style>'''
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
modes_html = '<a class="chip" href="../2d-distance-calculator/">' + MODES[0] + '</a><a class="chip on" href="../3d-distance-calculator/" aria-current="page">' + MODES[1] + '</a>' + ''.join('<span class="chip soon" aria-disabled="true">' + m + ' (coming)</span>' for m in MODES[2:])
UNITOPTS = '<option value="none" selected>No unit (plain numbers)</option><option value="mm">millimetres (mm)</option><option value="cm">centimetres (cm)</option><option value="m">metres (m)</option><option value="km">kilometres (km)</option><option value="in">inches (in)</option><option value="ft">feet (ft)</option><option value="yd">yards (yd)</option><option value="mi">miles (mi)</option><option value="nmi">nautical miles (nmi)</option>'
def fld(i, name, val):
    return '<div class="ns-f"><label class="ns-l" for="d-%s">%s</label><input id="d-%s" class="ns-in cin" data-f="%d" type="text" inputmode="text" autocomplete="off" autocorrect="off" spellcheck="false" value="%s"></div>' % (name, name.replace('1','\u2081').replace('2','\u2082'), name, i, val)
def pt(n, vals):
    ax = ['x', 'y', 'z']
    return '<fieldset class="pt"><legend>Point %d</legend><div class="xyz">' % n + ''.join(fld((n-1)*3+i, ax[i]+str(n), vals[i]) for i in range(3)) + '</div></fieldset>'
main = """<main class="w"><nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="../../">Home</a></li><li><a href="../../categories/mathematics/">Mathematics</a></li><li><a href="../../categories/mathematics/#geometry">Geometry</a></li><li><span aria-current="page">3D Distance Calculator</span></li></ol></nav><h1>3D Distance Calculator</h1><p class="lede">Enter the x, y and z coordinates of two points and get the straight-line distance in space as an exact radical and a decimal, together with the horizontal plan distance and the vertical difference, shown separately because they answer different engineering questions. You also get the spatial midpoint, the unit direction vector, the elevation angle and grade, the plan bearing, the working and a diagram. Coordinates can be negative, decimal, fractions or scientific notation. Measure. Calculate. Verify.</p><nav class="jump" aria-label="On this page"><a class="chip" href="#formula">Formula</a><a class="chip" href="#three">Horizontal, vertical and 3D</a><a class="chip" href="#examples">Worked examples</a><a class="chip" href="#uses">Engineering uses</a><a class="chip" href="#conventions">Conventions</a><a class="chip" href="#faq">FAQ</a></nav>
<div id="ns"><nav class="fmodes" aria-label="Distance Calculator modes"><span class="ns-l">Distance &amp; Coordinate Measurement</span>""" + modes_html + """</nav>
<section class="card ns-card"><p class="pq" id="ns-q" aria-live="polite">Distance between (1, 3, 7) and (2, 4, 8)</p>
<div class="pgrid">""" + pt(1, ['1','3','7']) + pt(2, ['2','4','8']) + """</div>
<div class="ogrid"><div class="ns-f"><label class="ns-l" for="d-prec">Decimal places</label><select id="d-prec" class="ns-sel"><option>0</option><option>1</option><option>2</option><option>3</option><option>4</option><option selected>5</option><option>6</option><option>8</option><option>10</option><option>12</option></select></div><div class="ns-f"><label class="ns-l" for="d-uin">Coordinate unit (all three axes)</label><select id="d-uin" class="ns-sel">""" + UNITOPTS + """</select></div><div class="ns-f"><label class="ns-l" for="d-uout">Also show the lengths in</label><select id="d-uout" class="ns-sel" disabled>""" + UNITOPTS.replace(' selected', '') + """</select></div></div>
<p class="note"><strong>All three axes must use the same unit.</strong> If x and y are in metres and z in millimetres, convert z first. Whole numbers, decimals (&minus;2.5), fractions (3/4) and scientific notation (1.5e3) are accepted. Use a decimal point, not a comma. z is the height or elevation axis.</p>
<p class="note ns-msg" id="ns-err" role="status"></p>
<div class="ns-act"><button type="button" class="btn2" data-act="swap">Swap points</button><button type="button" class="btn2" data-act="reset">Reset</button><button type="button" class="btn2" data-act="clearall">Clear all</button></div>
<div class="ns-try"><span class="ns-l">Try</span> <button type="button" class="chipb" data-ex="1,3,7,2,4,8">(1,3,7) &rarr; (2,4,8)</button><button type="button" class="chipb" data-ex="0,0,0,30,0,40">30 m across, 40 m up</button><button type="button" class="chipb" data-ex="0,0,0,2,3,6">(2, 3, 6)</button><button type="button" class="chipb" data-ex="-1,-2,-3,4,6,9">negatives</button><button type="button" class="chipb" data-ex="1/2,1/3,1/4,5/2,4/3,9/4">fractions</button><button type="button" class="chipb" data-ex="0,0,0,0,0,-5">vertical</button><button type="button" class="chipb" data-ex="0,0,4,3,4,4">level</button><button type="button" class="chipb" data-ex="2,2,2,2,2,2">same point</button></div>
<p class="note" id="ns-note" role="status"></p></section>
<section class="card" aria-live="polite"><h2>Result</h2><div id="ns-out"></div><div class="dg" id="d-dg"></div></section>
<section class="card"><h2>Working</h2><div id="ns-steps"></div></section>
<section class="card"><h2>Independent checks</h2><div id="ns-verify"></div></section></div>
<section id="formula"><h2>The 3D distance formula</h2><p>The 3D distance extends the Pythagorean theorem by one more axis:</p><div class="f">d = &radic;((x&#8322; &minus; x&#8321;)&sup2; + (y&#8322; &minus; y&#8321;)&sup2; + (z&#8322; &minus; z&#8321;)&sup2;)</div><p>It is applied in two right triangles. The first is in the horizontal plane: H = &radic;(&Delta;x&sup2; + &Delta;y&sup2;). The second stands on H with the vertical difference &Delta;z as its other leg: d = &radic;(H&sup2; + &Delta;z&sup2;). This calculator keeps d&sup2; as an exact fraction, writes d as a simplified radical and only then rounds the decimal.</p></section>
<section id="three"><h2>Horizontal, vertical and 3D distance</h2><p>Three different lengths describe the same pair of points, and each answers a different question. The <strong>horizontal distance</strong> is the plan distance on a drawing or site grid. The <strong>vertical difference</strong> is the change in elevation. The <strong>spatial distance</strong> is the straight line through space, for example a taut diagonal. With a horizontal separation of 30 m and an elevation difference of 40 m, the spatial distance is &radic;(30&sup2; + 40&sup2;) = 50 m. All three are reported separately so none is mistaken for another.</p><div class="tw" tabindex="0" role="region" aria-label="Scrollable table: horizontal, vertical and spatial distance"><table><thead><tr><th>Measurement</th><th>Formula</th><th>Example (30 m, 40 m)</th></tr></thead><tbody><tr><td>Horizontal</td><td class="n">&radic;(&Delta;x&sup2; + &Delta;y&sup2;)</td><td class="n">30 m</td></tr><tr><td>Vertical</td><td class="n">|&Delta;z|</td><td class="n">40 m</td></tr><tr><td>Spatial (3D)</td><td class="n">&radic;(H&sup2; + &Delta;z&sup2;)</td><td class="n">50 m</td></tr></tbody></table></div></section>
<section id="examples"><h2>Worked examples</h2><div class="tw" tabindex="0" role="region" aria-label="Scrollable table: worked examples"><table><thead><tr><th>Points</th><th>d&sup2;</th><th>Spatial</th><th>Horizontal</th><th>Vertical</th><th>Elevation</th></tr></thead><tbody><tr><td>(1,3,7), (2,4,8)</td><td class="n">3</td><td class="n">&radic;3 &asymp; 1.73205</td><td class="n">&radic;2</td><td class="n">1</td><td class="n">35.2644&deg;</td></tr><tr><td>(0,0,0), (30,0,40)</td><td class="n">2500</td><td class="n">50</td><td class="n">30</td><td class="n">40</td><td class="n">53.1301&deg;</td></tr><tr><td>(0,0,0), (2,3,6)</td><td class="n">49</td><td class="n">7</td><td class="n">&radic;13</td><td class="n">6</td><td class="n">59.0&deg;</td></tr><tr><td>(2,2,2), (2,2,2)</td><td class="n">0</td><td class="n">0</td><td class="n">0</td><td class="n">0</td><td class="n">undefined</td></tr></tbody></table></div><p class="note">The first row is the example in the product note: &Delta; = (1, 1, 1), d = &radic;3 = 1.73205&hellip;</p></section>
<section id="uses"><h2>Engineering uses</h2><ul><li>Equipment positioning and spacing in three dimensions, such as a light fitting on a mast or a transformer on a raised plinth.</li><li>Elevation changes along a run: the true diagonal length of a cable, duct or conduit between two levels.</li><li>Underground infrastructure: depth and offset between a pit and a manhole.</li><li>3D surveying and mechanical layout checks.</li></ul><p class="note">A straight-line spatial distance is not a cable length. A routed cable follows trays, trenches and turns and is longer than the straight line. For multi-segment routes use the polyline mode when it is available.</p></section>
<section id="conventions"><h2>Conventions used</h2><ul><li><strong>Elevation angle:</strong> atan2(&Delta;z, H), positive when point 2 is higher than point 1, from &minus;90&deg; to 90&deg;. A level line is 0&deg;.</li><li><strong>Grade:</strong> &Delta;z / H in percent. It is undefined for a vertical line.</li><li><strong>Plan direction and bearing:</strong> the plan direction is counter-clockwise from +X; the bearing is clockwise from +Y (north on a map). Both are undefined for a vertical line.</li><li><strong>Direction angles:</strong> the angles between the line and the +X, +Y and +Z axes, from 0&deg; to 180&deg;.</li><li><strong>Unit vector:</strong> (&Delta;x, &Delta;y, &Delta;z) / d, with length 1.</li><li><strong>Not for latitude and longitude:</strong> degrees of longitude and latitude are not equal lengths. Use the geographical distance mode for GPS coordinates.</li><li><strong>Precision and size limits:</strong> up to 60 significant digits per coordinate, exponents up to &plusmn;300, angles shown to at most 10 places.</li></ul></section>
<section id="faq"><h2>Questions</h2><h3>How do I find the distance between two points in 3D?</h3><p>Subtract each pair of coordinates, square the three differences, add them and take the square root. For (1, 3, 7) and (2, 4, 8) each difference is 1, so d = &radic;3 &asymp; 1.73205.</p><h3>What is the difference between horizontal distance and 3D distance?</h3><p>Horizontal distance ignores height. 3D distance includes it, so it is always at least as large. They are equal only when both points are at the same height.</p><h3>Can the z value be an elevation above sea level?</h3><p>Yes, as long as x and y use the same unit and are local site coordinates. Do not mix GPS degrees with metres of elevation.</p><h3>Is anything sent to a server?</h3><p>The calculation runs in your browser. This page also loads Google Tag Manager; data collected by tags depends on its configuration.</p></section>
<section id="related"><h2>Related Calculators and Tools</h2><p><a class="chip" href="../2d-distance-calculator/">2D Distance Calculator</a><a class="chip" href="../distance-calculator/">Distance Calculator (basic)</a><a class="chip" href="../slope-calculator/">Slope Calculator</a><a class="chip" href="../vector-calculator/">Vector Calculator</a><a class="chip" href="../pythagorean-theorem-calculator/">Pythagorean Theorem Calculator</a><a class="chip" href="../triangle-calculator/">Triangle Calculator</a></p></section>"""

PAGE_JS = r"""
(function () {
  var $ = function (id) { return document.getElementById(id); }, E = window.Dist3D, out = $('ns-out'), stp = $('ns-steps'), ver = $('ns-verify'), err = $('ns-err'), dg = $('d-dg');
  var ins = [].slice.call(document.querySelectorAll('.cin')), PREC = $('d-prec'), UI = $('d-uin'), UO = $('d-uout'), last = null, DEF = ['1', '3', '7', '2', '4', '8'];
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
  function fit(pts, W, H, pad) { var xs = pts.map(function (p) { return p[0]; }), ys = pts.map(function (p) { return p[1]; }), mnx = Math.min.apply(0, xs), mxx = Math.max.apply(0, xs), mny = Math.min.apply(0, ys), mxy = Math.max.apply(0, ys), rx = (mxx - mnx) || 1, ry = (mxy - mny) || 1, sc = Math.min((W - 2 * pad) / rx, (H - 2 * pad) / ry), ox = pad + ((W - 2 * pad) - rx * sc) / 2, oy = pad + ((H - 2 * pad) - ry * sc) / 2; return function (p) { return [ox + (p[0] - mnx) * sc, H - (oy + (p[1] - mny) * sc)]; }; }
  function diagram(r) {
    var p = r.plot; if (![p.x1, p.y1, p.z1, p.x2, p.y2, p.z2, p.h, p.d].every(isFinite)) return '<p class="note">The diagram is not drawn for coordinates this large.</p>';
    /* schematic oblique view of the box spanned by the two points: x to the right, z up, y receding up and to the right */
    var pr = function (x, y, z) { return [x + 0.45 * y, z + 0.3 * y]; }, dx = p.x2 - p.x1, dy = p.y2 - p.y1, dz = p.z2 - p.z1, o = [0, 0, 0], c = [];
    var P = [[0, 0, 0], [dx, 0, 0], [dx, dy, 0], [0, dy, 0], [0, 0, dz], [dx, 0, dz], [dx, dy, dz], [0, dy, dz]].map(function (q) { return pr(q[0], q[1], q[2]); });
    var W = 560, H = 300, f = fit(P, W, H, 34), Q = P.map(f), line = function (a, b, cl) { return '<line class="' + cl + '" x1="' + Q[a][0] + '" y1="' + Q[a][1] + '" x2="' + Q[b][0] + '" y2="' + Q[b][1] + '"/>'; }, s = '';
    [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]].forEach(function (e) { s += line(e[0], e[1], 'gl'); });
    var hl = '<line class="lg" x1="' + Q[0][0] + '" y1="' + Q[0][1] + '" x2="' + Q[2][0] + '" y2="' + Q[2][1] + '"/>', vl = '<line class="lg" x1="' + Q[2][0] + '" y1="' + Q[2][1] + '" x2="' + Q[6][0] + '" y2="' + Q[6][1] + '"/>';
    s += hl + vl + line(0, 6, 'sg') + '<circle class="pt" cx="' + Q[0][0] + '" cy="' + Q[0][1] + '" r="6"/><circle class="pt" cx="' + Q[6][0] + '" cy="' + Q[6][1] + '" r="6"/><text class="lb" x="' + (Q[0][0] - 24) + '" y="' + (Q[0][1] + 18) + '">P\u2081</text><text class="lb" x="' + (Q[6][0] + 10) + '" y="' + (Q[6][1] - 8) + '">P\u2082</text>';
    var box = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Schematic oblique view of the box spanned by the two points, with the horizontal projection and the space diagonal">' + s + '</svg><p class="note">Schematic oblique view (not to scale along y). Thin lines: the box spanned by the two points. Dashed: horizontal projection and vertical rise. Orange: the straight line in space.</p>';
    /* the right triangle H, dz, d drawn to scale */
    var h = Math.max(p.h, 0), v = Math.abs(p.v), W2 = 560, H2 = 230, sc = Math.min((W2 - 120) / (h || 1), (H2 - 70) / (v || 1)); if (!h) sc = (H2 - 70) / (v || 1); if (!v) sc = (W2 - 120) / (h || 1);
    var ax = 60, ay = H2 - 36, bx = ax + h * sc, by = ay, cx = bx, cy = ay - v * sc, t = '';
    t += '<polygon points="' + ax + ',' + ay + ' ' + bx + ',' + by + ' ' + cx + ',' + cy + '" fill="none" stroke="var(--line)" stroke-width="1.5"/><line class="lg" x1="' + ax + '" y1="' + ay + '" x2="' + bx + '" y2="' + by + '"/><line class="lg" x1="' + bx + '" y1="' + by + '" x2="' + cx + '" y2="' + cy + '"/><line class="sg" x1="' + ax + '" y1="' + ay + '" x2="' + cx + '" y2="' + cy + '"/>';
    t += '<text class="dl" x="' + ((ax + bx) / 2) + '" y="' + (ay + 20) + '" text-anchor="middle">horizontal H = ' + esc(mn(r.horiz.rational ? r.horiz.dec : '\u2248 ' + r.horiz.dec)) + '</text><text class="dl" x="' + (bx + 10) + '" y="' + ((by + cy) / 2) + '">vertical |\u0394z| = ' + esc(mn(r.vert.dec)) + '</text><text class="dd" x="' + ((ax + cx) / 2 - 8) + '" y="' + ((ay + cy) / 2 - 10) + '" text-anchor="end">spatial d = ' + esc(mn(r.dist.rational ? r.dist.dec : '\u2248 ' + r.dist.dec)) + '</text>';
    var tri = '<svg viewBox="0 0 ' + W2 + ' ' + H2 + '" role="img" aria-label="Right triangle of horizontal distance, vertical difference and spatial distance, drawn to scale">' + t + '</svg><p class="note">Right triangle drawn to scale: the horizontal distance and the vertical difference are the legs; the spatial distance is the hypotenuse.</p>';
    return box + tri;
  }
  function fail(r) {
    mark(r.empty ? -1 : r.field); err.textContent = r.empty ? r.hint : mn(r.error); err.classList.toggle('ns-hint', !!r.empty);
    out.innerHTML = ''; dg.innerHTML = ''; ver.innerHTML = ''; last = null; stp.innerHTML = '<p class="note">Enter the coordinates of two points to see the working.</p>'; $('ns-q').textContent = 'Distance between two points in 3D';
  }
  function render() {
    units();
    var v = vals(), r = E.calc({ x1: v[0], y1: v[1], z1: v[2], x2: v[3], y2: v[4], z2: v[5], precision: PREC.value, unitIn: UI.value, unitOut: UO.value });
    if (!r.ok) return fail(r);
    mark(-1); err.textContent = ''; err.classList.remove('ns-hint');
    $('ns-q').textContent = mn('Distance between (' + r.p1.x + ', ' + r.p1.y + ', ' + r.p1.z + ') and (' + r.p2.x + ', ' + r.p2.y + ', ' + r.p2.z + ')');
    var u = r.unitLabel ? ' ' + r.unitLabel : '', D = r.dist, Hh = r.horiz, ex = function (o) { return o.exact + (o.rational ? '' : ' \u2248 ' + o.dec); };
    var big = '<div class="res"><div class="big"><span>d = ' + esc(ex(D)) + esc(u) + '</span>' + flag(r.verifyOk ? 'verified' : 'check failed', !r.verifyOk) + cp(D.rational ? D.exact : D.dec, 'Copy the distance') + '</div><div class="sub">' + esc(mn(r.sentence)) + '</div></div>';
    var rows = [['Spatial (3D) distance d', ex(D) + u, D.rational ? 'exact' : 'exact radical and decimal'], ['Horizontal distance H', ex(Hh) + u, '\u221a(\u0394x\u00b2 + \u0394y\u00b2)'], ['Vertical difference |\u0394z|', r.vert.dec + u, 'signed \u0394z = ' + r.vert.signed], ['Squared distance d\u00b2', r.q, 'exact'], ['\u0394x, \u0394y, \u0394z', r.dx + ', ' + r.dy + ', ' + r.dz + u, 'point 2 \u2212 point 1'], ['Midpoint', '(' + r.mid.x + ', ' + r.mid.y + ', ' + r.mid.z + ')', 'exact']];
    if (r.conv) rows.splice(3, 0, ['In ' + r.conv.unit, 'd ' + r.conv.d + ', H ' + r.conv.h + ', |\u0394z| ' + r.conv.v + ' ' + r.conv.unit, 'exact unit factor ' + r.conv.factor]);
    var uv = r.unit; if (uv) rows.push(['Unit direction vector', '(' + uv.join(', ') + ')', r.unitExact ? 'exact' : 'rounded']);
    if (r.elev) { rows.push(['Elevation angle', r.elev.text + '\u00b0', 'above the horizontal (negative = downward)']); rows.push(['Grade \u0394z / H', r.grade ? r.grade.text + ' %' : 'undefined', r.grade ? 'rise over plan run' : 'vertical line']); }
    if (r.plan) rows.push(['Plan bearing / direction', r.plan.bearingText + '\u00b0 / ' + r.plan.degText + '\u00b0', 'clockwise from +Y / counter-clockwise from +X']);
    if (r.axes) rows.push(['Angles to the x, y, z axes', r.axes.map(function (a) { return a.text + '\u00b0'; }).join(', '), 'direction angles \u03b1, \u03b2, \u03b3']);
    out.innerHTML = big + (r.warnings.length ? '<p class="note ns-warn">' + r.warnings.map(esc).join(' ') + '</p>' : '') + table(['Quantity', 'Result', 'Note'], rows.map(function (x) { return '<tr>' + td(x[0]) + td(x[1], 'r') + td(x[2]) + '</tr>'; })) + r.notes.map(function (n) { return '<p class="note">' + esc(mn(n)) + '</p>'; }).join('') + '<div class="ns-act">' + cp(r.summary, 'Copy the whole result', 'Copy result') + '<button type="button" class="btn2" data-act="save">Save as .txt</button><button type="button" class="btn2" data-act="print">Print</button></div>';
    dg.innerHTML = diagram(r);
    stp.innerHTML = '<ol class="steps">' + r.steps.map(function (s) { return '<li>' + esc(mn(s)) + '</li>'; }).join('') + '</ol>';
    ver.innerHTML = '<p>' + (r.verifyOk ? flag('Verified', false) + ' Every check below agrees with the result.' : flag('Check failed', true) + ' A check did not agree. Please report these coordinates.') + '</p><ul class="vl">' + r.verify.map(function (c) { return '<li>' + (c[1] ? '\u2713 ' : '\u2717 ') + esc(c[0]) + '</li>'; }).join('') + '</ul>';
    last = { text: r.summary };
  }
  function saveTxt() { if (!last) return; var b = new Blob([last.text + '\n\nCalculated exactly in the browser by Elecmetric 3D Distance Calculator (' + location.href.split('#')[0] + ').\n'], { type: 'text/plain;charset=utf-8' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = '3d-distance-result.txt'; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000); }
  $('ns').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.copy) { copy(b.dataset.copy); return; }
    if (b.dataset.ex) { setVals(b.dataset.ex.split(',')); render(); return; }
    if (b.dataset.act === 'print') { window.print(); return; }
    if (b.dataset.act === 'save') { saveTxt(); return; }
    if (b.dataset.act === 'swap') { var v = vals(); setVals([v[3], v[4], v[5], v[0], v[1], v[2]]); render(); return; }
    if (b.dataset.act === 'clearall') { setVals(['', '', '', '', '', '']); render(); ins[0].focus(); return; }
    if (b.dataset.act === 'reset') { setVals(DEF); PREC.value = '5'; UI.value = 'none'; render(); ins[0].focus(); }
  });
  ins.forEach(function (i) { i.addEventListener('input', render); });
  [PREC, UO].forEach(function (x) { x.addEventListener('change', render); });
  UI.addEventListener('change', function () { UO.value = UI.value; render(); });
  render();
})();
"""
html = head + shell_header + main + tail + '<script>' + engine + '</script>\n<script>' + PAGE_JS + '</script>' + sw
os.makedirs(os.path.join(root, 'calculators/3d-distance-calculator'), exist_ok=True)
import sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import distance_modes_patch; html = distance_modes_patch.apply(html, '3d-distance-calculator')
open(os.path.join(root, 'calculators/3d-distance-calculator/index.html'), 'w', encoding='utf-8').write(html)
print(len(html), 'bytes written')
