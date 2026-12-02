#!/usr/bin/env python3
"""Builds calculators/latitude-longitude-distance-calculator/index.html: the page shell (head, header, footer) is taken from calculators/lcm-calculator/index.html,
the engine is tools/geodist_engine.js inlined, and the page script is below."""
import re, os
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
s = open(os.path.join(root, 'calculators/lcm-calculator/index.html'), encoding='utf-8').read()
engine = open(os.path.join(root, 'tools/geodist_engine.js'), encoding='utf-8').read()

TITLE = 'Latitude Longitude Distance Calculator | GPS Distance, Haversine and WGS84'
DESC = 'Distance between two GPS coordinates: great-circle (haversine) and WGS84 ellipsoidal geodesic, initial and final bearing, km, miles and nautical miles. Decimal degrees or DMS.'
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


import subprocess, json
ex = json.loads(subprocess.check_output(['node', '-e', """
const G=require('./tools/geodist_engine.js'), out=[];
const rows=[['Delhi to Mumbai','28.6139','77.2090','19.0760','72.8777'],['New York (JFK) to London (LHR)','40.6413','-73.7781','51.4700','-0.4543'],['Suva to Apia (crosses 180\u00b0)','-18.1416','178.4419','-13.8333','-171.7500'],['Flinders Peak to Buninyong','-37.951033','144.424867','-37.652821','143.926496']];
for(const r of rows){const c=G.calc({lat1:r[1],lon1:r[2],lat2:r[3],lon2:r[4],places:3});out.push([r[0],c.ellipsoid.d.km.toFixed(3),c.sphere.d.km.toFixed(3),c.ellipsoid.azi1.toFixed(2),c.ellipsoid.azi2.toFixed(2),c.diffM.toFixed(1)]);}
console.log(JSON.stringify(out));"""], cwd=root).decode())
ex_rows = ''.join('<tr><td>%s</td><td class="n">%s km</td><td class="n">%s km</td><td class="n">%s&deg;</td><td class="n">%s&deg;</td><td class="n">%s m</td></tr>' % tuple(r) for r in ex)

geo_css = """<style>#ns .pgrid{grid-template-columns:repeat(2,minmax(0,1fr))}#ns .pn{margin:6px 2px 0;min-height:1.3em;font-size:12px;color:var(--muted)}#ns .pn.bad{color:var(--red,#b42318)}#ns .ogrid{grid-template-columns:repeat(4,minmax(0,1fr))}#ns .map{margin:12px 0 4px}#ns .map svg{display:block;width:100%;max-width:640px;height:auto;font:12px var(--body)}#ns .map .gl{stroke:var(--line);stroke-width:1}#ns .map .tk{fill:var(--muted);font-size:10.5px}#ns .map .pa{fill:none;stroke:var(--orange);stroke-width:3}#ns .map .pt{fill:var(--navy);stroke:var(--surface);stroke-width:2}#ns .map text.lb{fill:var(--ink);font-weight:700;font-size:13px;paint-order:stroke;stroke:var(--surface);stroke-width:4px}#ns .map .fr{fill:none;stroke:var(--line);stroke-width:1.5}@media(max-width:700px){#ns .ogrid{grid-template-columns:1fr 1fr}#ns .pgrid{grid-template-columns:1fr}}</style>
"""
head = head + geo_css

MODES = ['Mode 01 \u00b7 2D Distance', 'Mode 02 \u00b7 3D Distance', 'Mode 03 \u00b7 GPS &amp; Geographical Distance', 'Mode 04 \u00b7 Interactive Map Distance', 'Mode 05 \u00b7 Midpoint, Direction &amp; Coordinate Analysis', 'Mode 06 \u00b7 Advanced Distance Metrics', 'Mode 07 \u00b7 Polyline &amp; Route Distance', 'Mode 08 \u00b7 Engineering &amp; Surveying Distance']
modes_html = '<a class="chip" href="../2d-distance-calculator/">' + MODES[0] + '</a><a class="chip" href="../3d-distance-calculator/">' + MODES[1] + '</a><a class="chip on" href="../latitude-longitude-distance-calculator/" aria-current="page">' + MODES[2] + '</a>' + ''.join('<span class="chip soon" aria-disabled="true">' + m + ' (coming)</span>' for m in MODES[3:])
def fld(i, idn, label, val, ph):
    return '<div class="ns-f"><label class="ns-l" for="%s">%s</label><input id="%s" class="ns-in cin" data-f="%d" type="text" inputmode="text" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="%s" value="%s"><p class="pn" id="%s-pn" aria-live="polite"></p></div>' % (idn, label, idn, i, ph, val, idn)
def pt(n, la, lo):
    return '<fieldset class="pt"><legend>Place %d</legend>%s%s</fieldset>' % (n, fld((n-1)*2, 'g-lat%d' % n, 'Latitude %d' % n, la, '40.7128 or 40\u00b042\u203246\u2033N'), fld((n-1)*2+1, 'g-lon%d' % n, 'Longitude %d' % n, lo, '-74.0060 or 74\u00b00\u203222\u2033W'))
main = """<main class="w"><nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="../../">Home</a></li><li><a href="../../categories/mathematics/">Mathematics</a></li><li><a href="../../categories/mathematics/#geometry">Geometry</a></li><li><span aria-current="page">Latitude Longitude Distance Calculator</span></li></ol></nav><h1>Latitude Longitude Distance Calculator</h1><p class="lede">Find the shortest distance over the Earth&rsquo;s surface between two GPS coordinates. Enter latitude and longitude in decimal degrees or in degrees, minutes and seconds. You get the great-circle distance on a sphere (haversine) and the more accurate WGS84 ellipsoidal geodesic side by side, with initial and final bearings, the latitude and longitude differences, and the distance in kilometres, metres, miles and nautical miles. The measurement type is always stated: this is the straight-line surface distance, not a driving or cable-route distance. Measure. Calculate. Verify.</p><nav class="jump" aria-label="On this page"><a class="chip" href="#methods">Methods</a><a class="chip" href="#models">Sphere or ellipsoid</a><a class="chip" href="#formats">Coordinate formats</a><a class="chip" href="#bearings">Bearings</a><a class="chip" href="#examples">Worked examples</a><a class="chip" href="#accuracy">Accuracy</a><a class="chip" href="#faq">FAQ</a></nav>
<div id="ns"><nav class="fmodes" aria-label="Distance Calculator modes"><span class="ns-l">Distance &amp; Coordinate Measurement</span>""" + modes_html + """</nav>
<section class="card ns-card"><p class="pq" id="ns-q" aria-live="polite">Geographic distance between two places</p>
<div class="pgrid">""" + pt(1, '28.6139', '77.2090') + pt(2, '19.0760', '72.8777') + """</div>
<p class="note">Decimal degrees (40.7128, &minus;74.0060), or degrees, minutes and seconds (40&deg; 42&prime; 46&Prime; N, 40 42 46 N). Use N or S for latitude and E or W for longitude, or a minus sign for south and west, not both. Latitude is &minus;90 to 90 and longitude &minus;180 to 180. Use a decimal point, not a comma.</p>
<div class="ogrid"><div class="ns-f"><label class="ns-l" for="g-model">Earth model for the main result</label><select id="g-model" class="ns-sel"><option value="ellipsoid" selected>WGS84 ellipsoid (geodesic)</option><option value="sphere">Sphere (great circle)</option></select></div><div class="ns-f"><label class="ns-l" for="g-radius">Sphere radius</label><select id="g-radius" class="ns-sel"><option value="mean" selected>Mean 6371.0088 km</option><option value="equatorial">Equatorial 6378.137 km</option><option value="authalic">Authalic 6371.0072 km</option><option value="polar">Polar 6356.7523 km</option><option value="custom">Custom (km)</option></select></div><div class="ns-f"><label class="ns-l" for="g-unit">Distance unit</label><select id="g-unit" class="ns-sel"><option value="km" selected>kilometres (km)</option><option value="m">metres (m)</option><option value="mi">miles (mi)</option><option value="nmi">nautical miles (nmi)</option></select></div><div class="ns-f"><label class="ns-l" for="g-places">Decimal places</label><select id="g-places" class="ns-sel"><option>0</option><option>1</option><option>2</option><option selected>3</option><option>4</option><option>5</option><option>6</option><option>8</option></select></div></div>
<div class="ns-f" id="g-custom-wrap" hidden><label class="ns-l" for="g-custom">Custom radius (km)</label><input id="g-custom" class="ns-in" type="text" inputmode="decimal" autocomplete="off" value="6371"></div>
<p class="note ns-msg" id="ns-err" role="status"></p>
<div class="ns-act"><button type="button" class="btn2" data-act="swap">Swap places</button><button type="button" class="btn2" data-act="reset">Reset</button><button type="button" class="btn2" data-act="clearall">Clear all</button></div>
<div class="ns-try"><span class="ns-l">Try</span> <button type="button" class="chipb" data-ex="28.6139,77.2090,19.0760,72.8777">Delhi &rarr; Mumbai</button><button type="button" class="chipb" data-ex="40.6413,-73.7781,51.4700,-0.4543">New York &rarr; London</button><button type="button" class="chipb" data-ex="-18.1416,178.4419,-13.8333,-171.7500">Suva &rarr; Apia (180&deg;)</button><button type="button" class="chipb" data-ex="40°42′46″N,74°00′22″W,51°30′26″N,0°7′39″W">DMS input</button><button type="button" class="chipb" data-ex="0,0,0,179.5">near antipodal</button><button type="button" class="chipb" data-ex="90,0,-90,0">pole to pole</button><button type="button" class="chipb" data-ex="48.8584,2.2945,48.8584,2.2945">same place</button></div>
<p class="note" id="ns-note" role="status"></p></section>
<section class="card" aria-live="polite"><h2>Result</h2><div id="ns-out"></div><div class="map" id="g-map"></div></section>
<section class="card"><h2>Working</h2><div id="ns-steps"></div></section>
<section class="card"><h2>Independent checks</h2><div id="ns-verify"></div></section></div>
<section id="methods"><h2>How the distance is calculated</h2><h3>Great-circle distance (haversine)</h3><p>On a sphere the shortest path between two points is an arc of a great circle. With latitudes &phi;, longitudes &lambda; and sphere radius R:</p><div class="f">a = sin&sup2;(&Delta;&phi;/2) + cos &phi;&#8321; cos &phi;&#8322; sin&sup2;(&Delta;&lambda;/2)     c = 2 atan2(&radic;a, &radic;(1 &minus; a))     d = R &times; c</div><p>The haversine form stays accurate for short distances, where the plain law of cosines loses precision. This page also computes the central angle c with a vector (cross and dot product) formula and checks that the two agree.</p><h3>Ellipsoidal geodesic (WGS84)</h3><p>The Earth is flattened at the poles, so a sphere is only an approximation. The WGS84 ellipsoid (equatorial radius 6,378,137 m, flattening 1/298.257223563) is the reference used by GPS. The shortest path on it is a geodesic, found by solving the inverse geodesic problem: given two points, find the distance and the azimuths at both ends. The solution uses the exact auxiliary-sphere integrals for the distance and the longitude, so there is no series truncation.</p></section>
<section id="models"><h2>Sphere or ellipsoid: which should you use?</h2><div class="tw" tabindex="0" role="region" aria-label="Scrollable table: sphere compared with ellipsoid"><table><thead><tr><th>Model</th><th>Use when</th><th>Typical difference</th></tr></thead><tbody><tr><td>Sphere (haversine)</td><td>Quick estimates, teaching, and comparison with other tools that use a sphere</td><td class="n">up to about 0.3 % from the ellipsoid, depending on direction and radius</td></tr><tr><td>WGS84 ellipsoid</td><td>Survey, engineering, aviation, shipping and any work where metres matter</td><td class="n">reference result</td></tr></tbody></table></div><p class="note">Different websites report slightly different distances for the same pair of places mainly because they use different Earth radii or models. This calculator shows both so the difference is visible.</p></section>
<section id="formats"><h2>Coordinate formats accepted</h2><div class="tw" tabindex="0" role="region" aria-label="Scrollable table: accepted coordinate formats"><table><thead><tr><th>Format</th><th>Examples</th></tr></thead><tbody><tr><td>Decimal degrees</td><td class="n">40.7128 &nbsp; &minus;74.0060 &nbsp; 40.7128 N &nbsp; 74.0060 W</td></tr><tr><td>Degrees, minutes, seconds</td><td class="n">40&deg;42&prime;46&Prime;N &nbsp; 40 42 46 N &nbsp; 40d42m46s &nbsp; 40:42:46</td></tr><tr><td>Degrees and decimal minutes</td><td class="n">40&deg; 42.767&prime; N &nbsp; 40 42.767</td></tr></tbody></table></div><p class="note">With minutes or seconds, the degrees must be a whole number and minutes and seconds must be below 60. A minus sign and a hemisphere letter together are refused because they can contradict each other.</p></section>
<section id="bearings"><h2>Initial and final bearing</h2><p>The initial bearing is the compass direction (clockwise from true north, 0&deg; to 360&deg;) you would set off in from place 1. The final bearing is the direction of travel when you arrive at place 2. Along a long path they differ, because meridians converge towards the poles: flying from New York to London starts at about 51&deg; and arrives heading about 108&deg;. The reverse bearing back to place 1 is the final bearing plus 180&deg;. Bearings from this page are true bearings (relative to the geographic pole), not magnetic.</p></section>
<section id="examples"><h2>Worked examples</h2><div class="tw" tabindex="0" role="region" aria-label="Scrollable table: worked examples"><table><thead><tr><th>Route</th><th>WGS84 geodesic</th><th>Sphere (6371.0088 km)</th><th>Initial bearing</th><th>Final bearing</th><th>Sphere minus ellipsoid</th></tr></thead><tbody>""" + ex_rows + """</tbody></table></div><p class="note">Flinders Peak to Buninyong is a published geodesy test line (54,972.271 m); the page reproduces it to the millimetre. City coordinates are approximate airport or city-centre positions.</p></section>
<section id="accuracy"><h2>Accuracy and limits</h2><ul><li><strong>Calculation accuracy:</strong> the ellipsoidal solver was checked against independent numerical integration of the geodesic equations, an independent implementation of Vincenty&rsquo;s method, published values, and the exact meridian and equator lengths. In those tests the end point is reproduced to well under a micrometre.</li><li><strong>Input accuracy:</strong> a typical phone GPS fix is good to a few metres, so the distance can only be as accurate as the coordinates. A millionth of a degree of latitude is about 0.11 m.</li><li><strong>Near-antipodal points:</strong> when the places are almost on opposite sides of the Earth, several paths are almost equally short and the bearings change quickly with tiny coordinate changes. The page warns you when this applies.</li><li><strong>Height:</strong> the distance is on the ellipsoid surface at sea level. Elevation above the surface adds a very small amount; use the 3D mode for local site coordinates.</li><li><strong>Not a route distance:</strong> roads, flight paths, cable routes and walking paths are longer than the straight surface distance.</li></ul></section>
<section id="faq"><h2>Questions</h2><h3>How do I find the distance between two latitude and longitude points?</h3><p>Enter both coordinates above. The page converts them to decimal degrees and calculates both the haversine great-circle distance and the WGS84 geodesic.</p><h3>Why is the ellipsoid distance different from the haversine distance?</h3><p>The haversine formula treats the Earth as a perfect sphere of one radius. The real Earth is flattened, so distances differ slightly, by up to roughly a third of a percent, depending on the direction of travel.</p><h3>Which algorithm does the ellipsoid result use?</h3><p>It solves the inverse geodesic problem on the WGS84 ellipsoid with the exact auxiliary-sphere integrals, using Karney&rsquo;s reduction of the problem. It is an independent implementation, not a copy of a library, and it is validated as described under Accuracy.</p><h3>What does a bearing of 0&deg; or 360&deg; mean?</h3><p>Due north. East is 90&deg;, south 180&deg; and west 270&deg;. The page always shows 0&deg; up to but not including 360&deg;.</p><h3>Can I use this for the longitude 180 line?</h3><p>Yes. The longitude difference is taken the short way round, so a path from 179&deg; E to 179&deg; W is 2&deg; wide, not 358&deg;.</p><h3>Is anything sent to a server?</h3><p>The calculation runs in your browser. This page also loads Google Tag Manager; data collected by tags depends on its configuration.</p></section>
<section id="related"><h2>Related Calculators and Tools</h2><p><a class="chip" href="../2d-distance-calculator/">2D Distance Calculator</a><a class="chip" href="../3d-distance-calculator/">3D Distance Calculator</a><a class="chip" href="../distance-calculator/">Distance Calculator (basic)</a><a class="chip" href="../vector-calculator/">Vector Calculator</a><a class="chip" href="../pythagorean-theorem-calculator/">Pythagorean Theorem Calculator</a></p></section>"""

PAGE_JS = r"""
(function () {
  var $ = function (id) { return document.getElementById(id); }, E = window.GeoDist, out = $('ns-out'), stp = $('ns-steps'), ver = $('ns-verify'), err = $('ns-err'), mp = $('g-map');
  var ids = ['g-lat1', 'g-lon1', 'g-lat2', 'g-lon2'], kinds = ['lat', 'lon', 'lat', 'lon'], names = ['Latitude 1', 'Longitude 1', 'Latitude 2', 'Longitude 2'], ins = ids.map($), MODEL = $('g-model'), RAD = $('g-radius'), UNIT = $('g-unit'), PL = $('g-places'), CUS = $('g-custom'), last = null;
  var DEF = ['28.6139', '77.2090', '19.0760', '72.8777'];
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
  function mark(f) { ins.forEach(function (i, k) { var b = k === f; i.classList.toggle('bad', b); i.setAttribute('aria-invalid', String(b)); }); CUS.classList.toggle('bad', f === 4); }
  function readouts() {
    ins.forEach(function (inp, k) {
      var p = $(ids[k] + '-pn'), r = E.parseAngle(inp.value, kinds[k], names[k]);
      if (r.empty) { p.textContent = ''; p.className = 'pn'; }
      else if (r.err) { p.textContent = mn(r.err); p.className = 'pn bad'; }
      else { p.className = 'pn'; p.textContent = mn('= ' + r.deg.toFixed(6).replace(/0+$/, '').replace(/\.$/, '') + '\u00b0  (' + E.fmtDMS(r.deg, kinds[k], 2) + ')'); }
    });
  }
  function nice(range) { var raw = range / 5, p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p; }
  function lbl(v, st) { var d = st >= 1 ? 0 : Math.min(4, Math.ceil(-Math.log10(st))), x = v; while (x > 180) x -= 360; while (x < -180) x += 360; return mn(x.toFixed(d)); }
  function map(r) {
    var p = r.plot, path = E.greatCircle(p.lat1, p.lon1, p.lat2, p.lon2, 96), lon0 = p.lon1, pts = path.map(function (q) { return [lon0 + E.wrap180(q[1] - lon0), q[0]]; });
    var xs = pts.map(function (q) { return q[0]; }), ys = pts.map(function (q) { return q[1]; }), mnx = Math.min.apply(0, xs), mxx = Math.max.apply(0, xs), mny = Math.min.apply(0, ys), mxy = Math.max.apply(0, ys);
    var sx = Math.max(mxx - mnx, 1), sy = Math.max(mxy - mny, 1), padx = sx * 0.18, pady = sy * 0.18; mnx -= padx; mxx += padx; mny -= pady; mxy += pady;
    var W = 640, H = 340, L = 48, R = 14, T = 12, B = 26, rx = mxx - mnx, ry = mxy - mny, sc = Math.min((W - L - R) / rx, (H - T - B) / ry), ox = L + ((W - L - R) - rx * sc) / 2, oy = T + ((H - T - B) - ry * sc) / 2;
    var X = function (x) { return ox + (x - mnx) * sc; }, Y = function (y) { return oy + (mxy - y) * sc; }, st = nice(Math.max(rx, ry)), g = '', v, k;
    for (v = Math.ceil(mnx / st) * st, k = 0; v <= mxx && k < 40; v += st, k++) g += '<line class="gl" x1="' + X(v) + '" y1="' + Y(mny) + '" x2="' + X(v) + '" y2="' + Y(mxy) + '"/><text class="tk" x="' + X(v) + '" y="' + (H - 8) + '" text-anchor="middle">' + lbl(v, st) + '\u00b0</text>';
    for (v = Math.ceil(mny / st) * st, k = 0; v <= mxy && k < 40; v += st, k++) g += '<line class="gl" x1="' + X(mnx) + '" y1="' + Y(v) + '" x2="' + X(mxx) + '" y2="' + Y(v) + '"/><text class="tk" x="' + (L - 6) + '" y="' + (Y(v) + 4) + '" text-anchor="end">' + mn(v.toFixed(st >= 1 ? 0 : Math.min(4, Math.ceil(-Math.log10(st))))) + '\u00b0</text>';
    var d = pts.map(function (q, i) { return (i ? 'L' : 'M') + X(q[0]).toFixed(2) + ' ' + Y(q[1]).toFixed(2); }).join(' '), a = pts[0], b = pts[pts.length - 1];
    var s = '<rect class="fr" x="' + L + '" y="' + T + '" width="' + (W - L - R) + '" height="' + (H - T - B) + '"/>' + g + '<path class="pa" d="' + d + '"/><circle class="pt" cx="' + X(a[0]) + '" cy="' + Y(a[1]) + '" r="6"/><circle class="pt" cx="' + X(b[0]) + '" cy="' + Y(b[1]) + '" r="6"/>';
    var lab = function (q, t, right) { return '<text class="lb" x="' + (X(q[0]) + (right ? 10 : -10)) + '" y="' + (Y(q[1]) - 10) + '" text-anchor="' + (right ? 'start' : 'end') + '">' + t + '</text>'; };
    s += r.same ? lab(a, 'Place 1 = Place 2', true) : lab(a, 'Place 1', b[0] >= a[0]) + lab(b, 'Place 2', a[0] > b[0]);
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Map of the great-circle path between the two places on a latitude and longitude grid">' + s + '</svg><p class="note">Schematic latitude and longitude grid (equal degrees on both axes), zoomed to the two places. The orange curve is the great-circle path. Longitudes are drawn continuously across the 180\u00b0 meridian. For a real map use the interactive map mode when it is available.</p>';
  }
  function fail(r) {
    mark(r.empty ? -1 : r.field); err.textContent = r.empty ? r.hint : mn(r.error); err.classList.toggle('ns-hint', !!r.empty);
    out.innerHTML = ''; mp.innerHTML = ''; ver.innerHTML = ''; last = null; stp.innerHTML = '<p class="note">Enter two coordinates to see the working.</p>'; $('ns-q').textContent = 'Geographic distance between two places';
  }
  function fx(x, k) { var s = x.toFixed(k); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
  function render() {
    CUS.parentNode.hidden = RAD.value !== 'custom'; readouts();
    var v = vals(), r = E.calc({ lat1: v[0], lon1: v[1], lat2: v[2], lon2: v[3], model: MODEL.value, radius: RAD.value, customRadiusKm: CUS.value, unit: UNIT.value, places: PL.value });
    if (!r.ok) return fail(r);
    mark(-1); err.textContent = ''; err.classList.remove('ns-hint');
    var k = r.places, un = { km: 'km', m: 'm', mi: 'mi', nmi: 'nmi' }[r.unit], el = r.ellipsoid, sp = r.sphere, modelName = r.model === 'ellipsoid' ? 'WGS84 ellipsoidal geodesic' : 'Great-circle distance, sphere R = ' + (r.radiusM / 1000).toFixed(4) + ' km';
    $('ns-q').textContent = mn('Distance from (' + r.p1.lat.toFixed(5) + ', ' + r.p1.lon.toFixed(5) + ') to (' + r.p2.lat.toFixed(5) + ', ' + r.p2.lon.toFixed(5) + ')');
    var big = '<div class="res"><div class="big"><span>' + esc(fx(r.primary.value, k)) + ' ' + esc(un) + '</span>' + flag(r.verifyOk ? 'verified' : 'check failed', !r.verifyOk) + cp(fx(r.primary.value, k), 'Copy the distance') + '</div><div class="sub">' + esc(modelName) + '. Shortest path over the Earth\u2019s surface, not a driving or cable-route distance.</div></div>';
    var d = function (o) { return fx(o.km, k) + ' km; ' + fx(o.m, k) + ' m; ' + fx(o.mi, k) + ' mi; ' + fx(o.nmi, k) + ' nmi'; };
    var brg = function (x, c) { return x === null ? 'undefined' : fx(x, k) + '\u00b0 (' + c + ')'; };
    var dt = table(['Unit', 'WGS84 ellipsoid (geodesic)', 'Sphere (great circle)'], [['kilometres (km)', 'km'], ['metres (m)', 'm'], ['miles (mi)', 'mi'], ['nautical miles (nmi)', 'nmi']].map(function (x) { return '<tr>' + td(x[0]) + td(fx(el.d[x[1]], k), 'r') + td(fx(sp.d[x[1]], k), 'r') + '</tr>'; }));
    var rows = [['Sphere minus ellipsoid', fx(r.diffM, 3) + ' m (' + fx(r.diffPct, 4) + ' %)', 'size of the model difference'],
      ['Initial bearing (ellipsoid)', brg(el.azi1, el.compass1), 'direction to set off, clockwise from true north'], ['Final bearing (ellipsoid)', brg(el.azi2, el.compass2), 'direction of travel on arrival'], ['Initial / final bearing (sphere)', sp.init === null ? 'undefined' : fx(sp.init, k) + '\u00b0 / ' + fx(sp.fin, k) + '\u00b0', 'great-circle bearings'],
      ['Latitude difference \u0394\u03c6', fx(r.dLat, k) + '\u00b0', 'latitude 2 \u2212 latitude 1'], ['Longitude difference \u0394\u03bb', fx(r.dLon, k) + '\u00b0' + (r.crossesAM ? ' (across 180\u00b0)' : ''), 'taken the short way round'], ['Central angle', fx(sp.cDeg, Math.max(k, 4)) + '\u00b0', 'angle at the Earth\u2019s centre (sphere)'],
      ['Place 1', r.p1.latDMS + ', ' + r.p1.lonDMS, 'as degrees, minutes, seconds'], ['Place 2', r.p2.latDMS + ', ' + r.p2.lonDMS, 'as degrees, minutes, seconds']];
    out.innerHTML = big + r.warnings.map(function (w) { return '<p class="note ns-warn">' + esc(w) + '</p>'; }).join('') + dt + table(['Quantity', 'Result', 'Note'], rows.map(function (x) { return '<tr>' + td(x[0]) + td(x[1], 'r') + td(x[2]) + '</tr>'; })) + r.notes.map(function (n) { return '<p class="note">' + esc(mn(n)) + '</p>'; }).join('') + '<div class="ns-act">' + cp(r.summary, 'Copy the whole result', 'Copy result') + '<button type="button" class="btn2" data-act="save">Save as .txt</button><button type="button" class="btn2" data-act="print">Print</button></div>';
    mp.innerHTML = map(r);
    stp.innerHTML = '<ol class="steps">' + r.steps.map(function (s) { return '<li>' + esc(mn(s)) + '</li>'; }).join('') + '</ol>';
    ver.innerHTML = '<p>' + (r.verifyOk ? flag('Verified', false) + ' Every check below agrees with the result.' : flag('Check failed', true) + ' A check did not agree. Please report these coordinates.') + '</p><ul class="vl">' + r.verify.map(function (c) { return '<li>' + (c[1] ? '\u2713 ' : '\u2717 ') + esc(c[0]) + '</li>'; }).join('') + '</ul>';
    last = { text: r.summary };
  }
  function saveTxt() { if (!last) return; var b = new Blob([last.text + '\n\nCalculated in the browser by Elecmetric Latitude Longitude Distance Calculator (' + location.href.split('#')[0] + ').\n'], { type: 'text/plain;charset=utf-8' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'geographic-distance-result.txt'; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000); }
  $('ns').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.copy) { copy(b.dataset.copy); return; }
    if (b.dataset.ex) { setVals(b.dataset.ex.split(',')); render(); return; }
    if (b.dataset.act === 'print') { window.print(); return; }
    if (b.dataset.act === 'save') { saveTxt(); return; }
    if (b.dataset.act === 'swap') { var v = vals(); setVals([v[2], v[3], v[0], v[1]]); render(); return; }
    if (b.dataset.act === 'clearall') { setVals(['', '', '', '']); render(); ins[0].focus(); return; }
    if (b.dataset.act === 'reset') { setVals(DEF); MODEL.value = 'ellipsoid'; RAD.value = 'mean'; UNIT.value = 'km'; PL.value = '3'; render(); ins[0].focus(); }
  });
  ins.concat([CUS]).forEach(function (i) { i.addEventListener('input', render); });
  [MODEL, RAD, UNIT, PL].forEach(function (x) { x.addEventListener('change', render); });
  render();
})();
"""
html = head + shell_header + main + tail + '<script>' + engine + '</script>\n<script>' + PAGE_JS + '</script>' + sw
os.makedirs(os.path.join(root, 'calculators/latitude-longitude-distance-calculator'), exist_ok=True)
import sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import distance_modes_patch; html = distance_modes_patch.apply(html, 'latitude-longitude-distance-calculator')
open(os.path.join(root, 'calculators/latitude-longitude-distance-calculator/index.html'), 'w', encoding='utf-8').write(html)
print(len(html), 'bytes written')
