#!/usr/bin/env python3
"""Builds calculators/map-distance-calculator/index.html: the page shell (head, header, footer) is taken from calculators/lcm-calculator/index.html,
the engine is tools/geodist_engine.js inlined, and the page script is below."""
import re, os
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
s = open(os.path.join(root, 'calculators/lcm-calculator/index.html'), encoding='utf-8').read()
engine = open(os.path.join(root, 'tools/geodist_engine.js'), encoding='utf-8').read()

TITLE = 'Map Distance Calculator | Measure Distance Between Points on a Map'
DESC = 'Click or drag markers on a map to measure the geodesic distance between places, with bearings, multi-point route length, km, miles, nautical miles, and exports. Search a place or enter coordinates.'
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


import json, re
from urllib.parse import urlparse
TILE_URL = os.environ.get('TILE_URL', '').strip()
TILE_ATTR = os.environ.get('TILE_ATTR', '').strip()
GEOCODER_URL = os.environ.get('GEOCODER_URL', '').strip()
def origin(u):
    p = urlparse(u.replace('{s}', 'x').replace('{z}', '0').replace('{x}', '0').replace('{y}', '0').replace('{q}', 'x'))
    host = p.netloc
    if '{s}.' in u: host = '*.' + host.split('.', 1)[1] if host.startswith('x.') else host
    return p.scheme + '://' + host
if TILE_URL:
    head = head.replace("img-src 'self' data:", "img-src 'self' data: " + origin(TILE_URL), 1)
if GEOCODER_URL:
    head = head.replace("connect-src 'self'", "connect-src 'self' " + origin(GEOCODER_URL), 1)
CFG = json.dumps({'tileUrl': TILE_URL, 'attribution': TILE_ATTR, 'geocoderUrl': GEOCODER_URL, 'maxZoom': 18})
mapdist = open(os.path.join(root, 'tools/mapdist_engine.js'), encoding='utf-8').read()

map_css = """<style>#ns .mtool{display:grid;grid-template-columns:minmax(0,2fr) auto;gap:12px;align-items:end;margin:8px 0}#ns .msrow{display:flex;gap:8px}#ns .msrow .ns-in{flex:1;min-width:0}#ns .mres{list-style:none;margin:6px 0 0;padding:0;border:1px solid var(--line);border-radius:10px;overflow:hidden}#ns .mres li{margin:0}#ns .mres button{display:flex;justify-content:space-between;gap:10px;width:100%;text-align:left;padding:8px 12px;background:var(--surface);border:0;border-bottom:1px solid var(--line);font:inherit;color:var(--ink);cursor:pointer}#ns .mres li:last-child button{border-bottom:0}#ns .mres button:hover,#ns .mres button:focus-visible{background:var(--navy);color:#fff}#ns .mres small{opacity:.75;white-space:nowrap}#ns .mmodes{display:flex;gap:6px;flex-wrap:wrap}#ns .mmodes .chipb[aria-pressed=true]{background:var(--navy);color:#fff;border-color:var(--navy)}
#ns .mmap{position:relative;height:min(62vh,480px);min-height:320px;border:1px solid var(--line);border-radius:12px;overflow:hidden;background:var(--surface);touch-action:none;cursor:grab;user-select:none;-webkit-user-select:none;outline-offset:2px}#ns .mmap.drag{cursor:grabbing}#ns .mt{position:absolute;inset:0;overflow:hidden}#ns .mt img{position:absolute;width:256px;height:256px;max-width:none;pointer-events:none;-webkit-user-drag:none}#ns .mo{position:absolute;inset:0;width:100%;height:100%}#ns .mo .gl{stroke:var(--line);stroke-width:1}#ns .mo .tk{fill:var(--muted);font-size:10.5px}#ns .mo .cd{fill:var(--muted);opacity:.7}#ns .mo .cn{fill:var(--muted);font-size:10.5px;paint-order:stroke;stroke:var(--surface);stroke-width:3px}#ns .mo .pa{fill:none;stroke:var(--orange);stroke-width:3.5;stroke-linejoin:round;stroke-linecap:round}#ns .mo .ll{fill:var(--ink);font-weight:700;font-size:12px;paint-order:stroke;stroke:var(--surface);stroke-width:4px;text-anchor:middle}#ns .mo .mk{cursor:grab}#ns .mo .mk circle{fill:var(--navy);stroke:#fff;stroke-width:2.5}#ns .mo .mk text{fill:#fff;font-weight:700;font-size:12px;text-anchor:middle;pointer-events:none}#ns .mo .mk:focus-visible circle{stroke:var(--orange);stroke-width:4}#ns .mz{position:absolute;right:10px;top:10px;display:flex;flex-direction:column;gap:6px}#ns .mz button{width:36px;height:36px;border-radius:8px;border:1px solid var(--line);background:var(--surface);color:var(--ink);font:700 18px/1 var(--body);cursor:pointer}#ns .mattr{position:absolute;left:0;bottom:0;max-width:100%;padding:2px 8px;font-size:11px;background:color-mix(in srgb,var(--surface) 85%,transparent);color:var(--muted);pointer-events:none}
#ns .mrow{display:grid;grid-template-columns:28px minmax(0,1fr) minmax(0,1fr) auto;gap:8px;align-items:center;margin:6px 0}#ns .mrow .mn{display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:50%;background:var(--navy);color:#fff;font:700 12px var(--body)}#ns .mrow .mdms{grid-column:2/4;font-size:12px;color:var(--muted);margin-top:-4px}#ns .mrow input.bad{border-color:var(--red,#b42318)}#ns pre.mrep{white-space:pre-wrap;word-break:break-word;background:var(--surface);border:1px solid var(--line);border-radius:10px;padding:12px;font:12.5px/1.5 ui-monospace,Menlo,Consolas,monospace;margin:8px 0}@media(max-width:700px){#ns .mtool{grid-template-columns:1fr}#ns .mrow{grid-template-columns:28px 1fr 1fr}#ns .mrow .mdel{grid-column:1/4}#ns .mrow .mdms{grid-column:1/4}}</style>
"""
head = head + map_css

MODES = ['Mode 01 \u00b7 2D Distance', 'Mode 02 \u00b7 3D Distance', 'Mode 03 \u00b7 GPS &amp; Geographical Distance', 'Mode 04 \u00b7 Interactive Map Distance', 'Mode 05 \u00b7 Midpoint, Direction &amp; Coordinate Analysis', 'Mode 06 \u00b7 Advanced Distance Metrics', 'Mode 07 \u00b7 Polyline &amp; Route Distance', 'Mode 08 \u00b7 Engineering &amp; Surveying Distance']
modes_html = '<a class="chip" href="../2d-distance-calculator/">' + MODES[0] + '</a><a class="chip" href="../3d-distance-calculator/">' + MODES[1] + '</a><a class="chip" href="../latitude-longitude-distance-calculator/">' + MODES[2] + '</a><a class="chip on" href="../map-distance-calculator/" aria-current="page">' + MODES[3] + '</a>' + ''.join('<span class="chip soon" aria-disabled="true">' + m + ' (coming)</span>' for m in MODES[4:])
main = """<main class="w"><nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="../../">Home</a></li><li><a href="../../categories/mathematics/">Mathematics</a></li><li><a href="../../categories/mathematics/#geometry">Geometry</a></li><li><span aria-current="page">Map Distance Calculator</span></li></ol></nav><h1>Map Distance Calculator</h1><p class="lede">Click the map to place two points, then drag either marker to move it, and read the shortest distance over the Earth&rsquo;s surface with initial and final bearings and the great-circle line. Switch to multi-point mode to place many markers and get the cumulative length of the route. Search for a city or airport, or type coordinates in decimal degrees or degrees, minutes and seconds. Copy the report or export it as CSV or GeoJSON. This measures straight geodesic legs between your markers; it is not a road or driving distance. Measure. Calculate. Verify.</p><nav class="jump" aria-label="On this page"><a class="chip" href="#how">How to use</a><a class="chip" href="#route">Route mode</a><a class="chip" href="#export">Exports</a><a class="chip" href="#tiles">Map background</a><a class="chip" href="#faq">FAQ</a></nav>
<div id="ns"><nav class="fmodes" aria-label="Distance Calculator modes"><span class="ns-l">Distance &amp; Coordinate Measurement</span>""" + modes_html + """</nav>
<section class="card ns-card"><p class="pq" id="ns-q" aria-live="polite">Map distance</p>
<div class="mtool"><div><label class="ns-l" for="m-q">Search a place or enter coordinates</label><div class="msrow"><input id="m-q" class="ns-in" type="text" autocomplete="off" spellcheck="false" placeholder="Delhi, Kannur Airport, 28.61, 77.21 or 40&deg;42&prime;46&Prime;N 74&deg;0&prime;22&Prime;W"><button type="button" class="btn2" id="m-go">Add to map</button></div><ul class="mres" id="m-res" hidden></ul><p class="note" id="m-sn" role="status"></p></div>
<div class="mmodes" role="group" aria-label="Measurement mode"><button type="button" class="chipb" data-mode="two" aria-pressed="true">Two points</button><button type="button" class="chipb" data-mode="route" aria-pressed="false">Multi-point route</button></div></div>
<div class="mmap" id="m-map" role="application" tabindex="0" aria-label="Map. Click to place a marker. Arrow keys pan, plus and minus zoom, Enter places a marker at the centre."><div class="mt" id="m-tiles"></div><svg class="mo" id="m-svg" aria-hidden="false"></svg><div class="mz"><button type="button" data-z="1" aria-label="Zoom in">+</button><button type="button" data-z="-1" aria-label="Zoom out">&minus;</button></div><div class="mattr" id="m-attr"></div></div>
<p class="note" id="m-hint"></p>
<div class="ns-act"><button type="button" class="btn2" data-act="addc">Add marker at map centre</button><button type="button" class="btn2" data-act="undo">Remove last marker</button><button type="button" class="btn2" data-act="reverse">Reverse order</button><button type="button" class="btn2" data-act="fit">Fit markers</button><button type="button" class="btn2" data-act="clear">Clear all</button></div>
<div class="ogrid"><div class="ns-f"><label class="ns-l" for="m-unit">Distance unit</label><select id="m-unit" class="ns-sel"><option value="km" selected>kilometres (km)</option><option value="m">metres (m)</option><option value="mi">miles (mi)</option><option value="nmi">nautical miles (nmi)</option></select></div><div class="ns-f"><label class="ns-l" for="m-model">Earth model</label><select id="m-model" class="ns-sel"><option value="ellipsoid" selected>WGS84 ellipsoid (geodesic)</option><option value="sphere">Sphere (great circle)</option></select></div><div class="ns-f"><label class="ns-l" for="m-radius">Sphere radius</label><select id="m-radius" class="ns-sel"><option value="mean" selected>Mean 6371.0088 km</option><option value="equatorial">Equatorial 6378.137 km</option><option value="authalic">Authalic 6371.0072 km</option><option value="polar">Polar 6356.7523 km</option></select></div><div class="ns-f"><label class="ns-l" for="m-places">Decimal places</label><select id="m-places" class="ns-sel"><option>0</option><option>1</option><option>2</option><option selected>3</option><option>4</option><option>5</option><option>6</option></select></div></div>
<h3>Markers and coordinates</h3><div id="m-pts"></div><p class="note ns-msg" id="m-pn" role="status"></p><p class="note" id="ns-note" role="status"></p></section>
<section class="card" aria-live="polite"><h2>Result</h2><div id="ns-out"></div></section>
<section class="card"><h2>Map distance report</h2><pre class="mrep" id="m-rep" tabindex="0"></pre><div class="ns-act"><button type="button" class="btn2" data-act="copyrep">Copy report</button><button type="button" class="btn2" data-act="csv">Download CSV</button><button type="button" class="btn2" data-act="geojson">Download GeoJSON</button><button type="button" class="btn2" data-act="print">Print</button><button type="button" class="btn2" data-act="link">Copy link to this map</button></div></section>
<section class="card"><h2>Independent checks</h2><div id="ns-verify"></div></section></div>
<section id="how"><h2>How to use the map</h2><ul><li><strong>Place points:</strong> click the map. In two-point mode the first click sets point 1, the second sets point 2, and a third click starts again.</li><li><strong>Move points:</strong> drag a marker, or edit its latitude and longitude in the table below the map. With a marker selected, the arrow keys nudge it and Delete removes it.</li><li><strong>Move the map:</strong> drag it, use the arrow keys, and zoom with the mouse wheel, the + and &minus; buttons, or the + and &minus; keys.</li><li><strong>Search:</strong> type a city, an airport from the built-in list, or coordinates, then press Add to map.</li><li><strong>Units and model:</strong> choose kilometres, metres, miles or nautical miles, and the WGS84 ellipsoid or a sphere. Both are always shown for two points.</li></ul><p class="note">The orange line is the great-circle path between the markers. It is a straight line over the Earth&rsquo;s surface, so on a flat map it looks curved. It is not a road, driving, walking, flying or cable-route distance.</p></section>
<section id="route"><h2>Multi-point route measurement</h2><p>In multi-point mode every click adds a marker (up to 50). The calculator measures the geodesic distance of each leg between consecutive markers and adds them up, so you get each leg with its bearings, a running total, the total route length in all units, and how much longer the route is than the straight geodesic from the first to the last marker. It measures the legs you draw. It does not follow roads, and it never calls the result a driving distance.</p></section>
<section id="export"><h2>Copy and export</h2><p>The report lists the points, every leg with its initial and final bearing, the total in your unit and in all units, and the measurement type. Download the legs as CSV for a spreadsheet, or the markers as GeoJSON (longitude first, as the format requires) for GIS software. The link button copies an address that reopens the same markers.</p></section>
<section id="tiles"><h2>Map background and privacy</h2><p>By default this page draws its own coordinate grid with the positions of major cities as dots, and it loads no map tiles and sends no search text to any server, so your points stay in your browser. The distances do not depend on the background. A site operator can switch on a tile provider and an online place search when building the page, and the page then loads tiles from that provider, which can see the visitor&rsquo;s IP address and the area being viewed.</p></section>
<section id="faq"><h2>Questions</h2><h3>How accurate is the distance?</h3><p>Distances use the same geodesic engine as the latitude and longitude calculator, which is checked against independent numerical integration and published values. The accuracy you get is limited by where you place the markers: at world scale a pixel can be many kilometres, so zoom in or type exact coordinates.</p><h3>Is this the driving distance?</h3><p>No. It is the shortest path over the Earth&rsquo;s surface. A road, rail, flight or cable route is longer.</p><h3>Why does the line look curved?</h3><p>The map is flat but the Earth is not. A great-circle path looks curved on a Mercator map, especially over long distances and towards the poles.</p><h3>What does the search find?</h3><p>Major cities and a few airports from a built-in list (approximate city-centre positions), and any coordinates you type. For exact positions, enter coordinates.</p><h3>Is anything sent to a server?</h3><p>The calculation runs in your browser. This page also loads Google Tag Manager; data collected by tags depends on its configuration.</p></section>
<section id="related"><h2>Related Calculators and Tools</h2><p><a class="chip" href="../latitude-longitude-distance-calculator/">Latitude Longitude Distance Calculator</a><a class="chip" href="../2d-distance-calculator/">2D Distance Calculator</a><a class="chip" href="../3d-distance-calculator/">3D Distance Calculator</a><a class="chip" href="../distance-calculator/">Distance Calculator (basic)</a></p></section>"""

PAGE_JS = r"""
(function () {
  var CFG = window.MAP_CONFIG || {}, M = window.MapDist, G = window.GeoDist, $ = function (id) { return document.getElementById(id); };
  var box = $('m-map'), svg = $('m-svg'), tilesEl = $('m-tiles'), out = $('ns-out'), ver = $('ns-verify'), pts = $('m-pts'), UNIT = $('m-unit'), MODEL = $('m-model'), RAD = $('m-radius'), PL = $('m-places');
  var NS = 'http://www.w3.org/2000/svg', st = { markers: [{ lat: 28.61, lon: 77.21 }, { lat: 19.08, lon: 72.88 }], view: { lat: 24, lon: 75, z: 5, w: 800, h: 460 }, mode: 'two' }, tileEls = {}, last = null, raf = 0, MAXM = 50;
  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  var mn = function (s) { return String(s).replace(/(^|[^A-Za-z0-9])-(?=\d)/g, '$1\u2212'); };
  var fx = function (x, k) { var s = x.toFixed(k); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; };
  var clamp = function (x, a, b) { return Math.min(b, Math.max(a, x)); };
  function note(t) { $('ns-note').textContent = t; }
  function copy(t) { var d = function () { note('Copied'); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(d, d); else { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); d(); } }
  function download(name, text, type) { var b = new Blob([text], { type: type + ';charset=utf-8' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000); }
  function opts() { return { model: MODEL.value, radiusM: G.RADII[RAD.value][0], unit: UNIT.value, places: Number(PL.value) }; }
  function size() { var r = box.getBoundingClientRect(); st.view.w = Math.max(200, Math.round(r.width)); st.view.h = Math.max(200, Math.round(r.height)); svg.setAttribute('width', st.view.w); svg.setAttribute('height', st.view.h); svg.setAttribute('viewBox', '0 0 ' + st.view.w + ' ' + st.view.h); }
  function el(name, attrs, parent) { var e = document.createElementNS(NS, name); for (var k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
  function nice(x) { var p = Math.pow(10, Math.floor(Math.log10(x))), f = x / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p; }
  function maxZoom() { return CFG.tileUrl ? (CFG.maxZoom || 18) : 14; }
  function legPoints(a, b) {
    var sep = G.sphere(a.lat, a.lon, b.lat, b.lon, 1).cDeg || 0, n = clamp(Math.ceil(sep * 1.5), 8, 240), p = G.greatCircle(a.lat, a.lon, b.lat, b.lon, n), l = p[0][1], o = [[p[0][0], l]];
    for (var i = 1; i < p.length; i++) { l = l + G.wrap180(p[i][1] - l); o.push([p[i][0], l]); }
    return o;
  }
  function draw() {
    var v = st.view, c = M.project(v.lat, v.lon, v.z), ox = c[0] - v.w / 2, oy = c[1] - v.h / 2, S = M.worldSize(v.z), o = opts();
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    /* tiles */
    if (CFG.tileUrl) {
      var want = {}; M.tiles(v, CFG.tileUrl).forEach(function (t) { want[t.key] = t; var im = tileEls[t.key]; if (!im) { im = document.createElement('img'); im.alt = ''; im.draggable = false; im.onerror = function () { im.style.visibility = 'hidden'; }; im.src = t.url; tilesEl.appendChild(im); tileEls[t.key] = im; } im.style.left = t.left + 'px'; im.style.top = t.top + 'px'; });
      Object.keys(tileEls).forEach(function (k) { if (!want[k]) { tilesEl.removeChild(tileEls[k]); delete tileEls[k]; } });
    }
    /* graticule */
    var degPx = 360 / S, step = nice(degPx * 110), lonL = v.lon - (v.w / 2) * degPx, lonR = v.lon + (v.w / 2) * degPx, top = M.fromScreen(v.w / 2, 0, v), bot = M.fromScreen(v.w / 2, v.h, v), latT = top ? top.lat : M.MAXLAT, latB = bot ? bot.lat : -M.MAXLAT, g = el('g', {}, svg), k, x, y, n = 0;
    for (k = Math.ceil(lonL / step) * step; k <= lonR && n < 80; k += step, n++) { x = M.project(0, k, v.z)[0] - ox; el('line', { class: 'gl', x1: x, y1: 0, x2: x, y2: v.h }, g); var tx = el('text', { class: 'tk', x: x + 3, y: 12 }, g); tx.textContent = mn(String(Math.round(G.wrap180(k) * 1e6) / 1e6)) + '\u00b0'; }
    for (n = 0, k = Math.ceil(latB / step) * step; k <= latT && n < 80; k += step, n++) { y = M.project(k, 0, v.z)[1] - oy; el('line', { class: 'gl', x1: 0, y1: y, x2: v.w, y2: y }, g); var ty = el('text', { class: 'tk', x: 4, y: y - 3 }, g); ty.textContent = mn(String(Math.round(k * 1e6) / 1e6)) + '\u00b0'; }
    /* cities */
    if (v.z >= 2) M.GAZ.forEach(function (q) { var p = M.toScreen(q[2], q[3], v); if (p[0] < -20 || p[0] > v.w + 20 || p[1] < -20 || p[1] > v.h + 20) return; el('circle', { class: 'cd', cx: p[0], cy: p[1], r: 2.5 }, g); if (v.z >= 5) { var t = el('text', { class: 'cn', x: p[0] + 5, y: p[1] - 4 }, g); t.textContent = q[0].replace(/ \(.*/, ''); } });
    /* route lines */
    var m = st.markers;
    for (var i = 0; i + 1 < m.length; i++) {
      var lp = legPoints(m[i], m[i + 1]), d = '', mid;
      [-360, 0, 360].forEach(function (sh) {
        var dd = lp.map(function (q, j) { var p = M.project(q[0], q[1] + sh, v.z); return (j ? 'L' : 'M') + (p[0] - ox).toFixed(1) + ' ' + (p[1] - oy).toFixed(1); }).join(' ');
        el('path', { class: 'pa', d: dd }, svg);
        var mp = M.project(lp[lp.length >> 1][0], lp[lp.length >> 1][1] + sh, v.z), mx = mp[0] - ox, my = mp[1] - oy; var p0 = M.project(lp[0][0], lp[0][1] + sh, v.z), p1 = M.project(lp[lp.length - 1][0], lp[lp.length - 1][1] + sh, v.z); if (mx > 0 && mx < v.w && my > 0 && my < v.h && m.length <= 9 && last && Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) > 90) { var lg = last.legs[i], t = el('text', { class: 'll', x: mx, y: my - 8 }, svg); t.textContent = mn(fx(last.model === 'sphere' ? lg.sphereM / G.M_PER[o.unit] : lg.m / G.M_PER[o.unit], Math.min(o.places, 2))) + ' ' + o.unit; }
      });
    }
    /* markers */
    m.forEach(function (q, idx) {
      var p = M.toScreen(q.lat, q.lon, v), gm = el('g', { class: 'mk', transform: 'translate(' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ')', tabindex: 0, role: 'button', 'aria-label': 'Marker ' + (idx + 1) + ' at ' + fx(q.lat, 5) + ', ' + fx(q.lon, 5) + '. Drag or use the arrow keys to move, Delete to remove.' }, svg);
      el('circle', { r: 11 }, gm); var t = el('text', { y: 4 }, gm); t.textContent = String(idx + 1);
      gm.addEventListener('pointerdown', function (e) { markerDown(e, idx, gm); });
      gm.addEventListener('keydown', function (e) { markerKey(e, idx); });
    });
    $('m-attr').textContent = CFG.tileUrl ? (CFG.attribution || '') : 'Offline coordinate grid. No map tiles are loaded. Dots are major cities (approximate positions).';
  }
  function schedule() { if (!raf) raf = requestAnimationFrame(function () { raf = 0; draw(); }); }
  /* ---------- interaction ---------- */
  function setView(lat, lon, z) { var v = st.view; z = clamp(Math.round(z === undefined ? v.z : z), M.minZoom(v.h), maxZoom()); var c = M.constrain({ lat: clamp(lat, -M.MAXLAT, M.MAXLAT), lon: lon, z: z, w: v.w, h: v.h }); st.view = c; schedule(); }
  function zoomAt(dz, sx, sy) {
    var v = st.view, nz = clamp(v.z + dz, M.minZoom(v.h), maxZoom()); if (nz === v.z) return;
    sx = sx === undefined ? v.w / 2 : sx; sy = sy === undefined ? v.h / 2 : sy; var p = M.fromScreen(sx, sy, v); if (!p) { setView(v.lat, v.lon, nz); return; }
    var q = M.project(p.lat, p.lon, nz), cx = q[0] - (sx - v.w / 2), cy = q[1] - (sy - v.h / 2), u = M.unproject(cx, cy, nz); st.view = M.constrain({ lat: u.lat, lon: u.lon, z: nz, w: v.w, h: v.h }); schedule();
  }
  var pan = null, mdrag = null;
  box.addEventListener('pointerdown', function (e) {
    if (e.button !== undefined && e.button > 0) return; if (e.target.closest && e.target.closest('.mz')) return;
    pan = { x: e.clientX, y: e.clientY, c: M.project(st.view.lat, st.view.lon, st.view.z), moved: 0 }; box.setPointerCapture(e.pointerId); box.classList.add('drag');
  });
  box.addEventListener('pointermove', function (e) {
    if (mdrag) { var r = box.getBoundingClientRect(), p = M.fromScreen(e.clientX - r.left, e.clientY - r.top, st.view); if (p) { st.markers[mdrag.i] = p; update(true); } return; }
    if (!pan) return; var dx = e.clientX - pan.x, dy = e.clientY - pan.y; pan.moved = Math.max(pan.moved, Math.abs(dx) + Math.abs(dy)); if (pan.moved < 4) return;
    var u = M.unproject(pan.c[0] - dx, pan.c[1] - dy, st.view.z); st.view = M.constrain({ lat: u.lat, lon: u.lon, z: st.view.z, w: st.view.w, h: st.view.h }); schedule();
  });
  function endPointer(e) {
    if (mdrag) { mdrag = null; box.classList.remove('drag'); update(false); return; }
    if (!pan) return; var moved = pan.moved; pan = null; box.classList.remove('drag');
    if (moved < 5 && e.type === 'pointerup') { var r = box.getBoundingClientRect(), p = M.fromScreen(e.clientX - r.left, e.clientY - r.top, st.view); if (p) addMarker(p); }
  }
  box.addEventListener('pointerup', endPointer); box.addEventListener('pointercancel', function () { pan = null; mdrag = null; box.classList.remove('drag'); });
  function markerDown(e, i, g) { e.stopPropagation(); if (e.button !== undefined && e.button > 0) return; mdrag = { i: i }; box.setPointerCapture(e.pointerId); box.classList.add('drag'); }
  function markerKey(e, i) {
    var k = e.key, step = e.shiftKey ? 10 : 1, d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[k];
    if (d) { e.preventDefault(); e.stopPropagation(); var s = M.toScreen(st.markers[i].lat, st.markers[i].lon, st.view), p = M.fromScreen(s[0] + d[0], s[1] + d[1], st.view); if (p) { st.markers[i] = p; update(true); var gs = svg.querySelectorAll('.mk'); if (gs[i]) gs[i].focus(); } }
    else if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); e.stopPropagation(); st.markers.splice(i, 1); update(false); box.focus(); }
  }
  var wheelAt = 0;
  box.addEventListener('wheel', function (e) { e.preventDefault(); var now = Date.now(); if (now - wheelAt < 180) return; wheelAt = now; var r = box.getBoundingClientRect(); zoomAt(e.deltaY < 0 ? 1 : -1, e.clientX - r.left, e.clientY - r.top); }, { passive: false });
  box.addEventListener('keydown', function (e) {
    if (e.target !== box) return; var v = st.view, k = e.key, c = M.project(v.lat, v.lon, v.z), d = { ArrowLeft: [-60, 0], ArrowRight: [60, 0], ArrowUp: [0, -60], ArrowDown: [0, 60] }[k];
    if (d) { e.preventDefault(); var u = M.unproject(c[0] + d[0], c[1] + d[1], v.z); setView(u.lat, u.lon); }
    else if (k === '+' || k === '=') { e.preventDefault(); zoomAt(1); } else if (k === '-' || k === '_') { e.preventDefault(); zoomAt(-1); } else if (k === 'Enter') { e.preventDefault(); addMarker({ lat: v.lat, lon: v.lon }); }
  });
  box.querySelector('.mz').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) zoomAt(Number(b.dataset.z)); });
  function addMarker(p) {
    p = { lat: clamp(p.lat, -90, 90), lon: G.wrap180(p.lon) };
    if (st.mode === 'two') { if (st.markers.length >= 2) st.markers = [p]; else st.markers.push(p); }
    else { if (st.markers.length >= MAXM) { note('Route mode holds up to ' + MAXM + ' markers.'); return; } st.markers.push(p); }
    update(false);
  }
  function fit() {
    var m = st.markers, v = st.view; if (!m.length) return;
    if (m.length === 1) { setView(m[0].lat, m[0].lon, Math.max(v.z, 6)); return; }
    var l0 = m[0].lon, xs = m.map(function (q) { return l0 + G.wrap180(q.lon - l0); }), mnx = Math.min.apply(0, xs), mxx = Math.max.apply(0, xs), mny = Math.min.apply(0, m.map(function (q) { return q.lat; })), mxy = Math.max.apply(0, m.map(function (q) { return q.lat; }));
    for (var z = maxZoom(); z >= M.minZoom(v.h); z--) { var a = M.project(mxy, mnx, z), b = M.project(mny, mxx, z); if (b[0] - a[0] <= v.w - 140 && b[1] - a[1] <= v.h - 140) break; }
    var cp = M.project((mxy + mny) / 2, (mnx + mxx) / 2, z), u = M.unproject(cp[0], cp[1], z); st.view = M.constrain({ lat: u.lat, lon: u.lon, z: Math.max(z, M.minZoom(v.h)), w: v.w, h: v.h }); schedule();
  }
  /* ---------- table of markers ---------- */
  function buildRows() {
    pts.innerHTML = '';
    if (!st.markers.length) { pts.innerHTML = '<p class="note">No markers yet. Click the map, search above, or press &ldquo;Add marker at map centre&rdquo;.</p>'; return; }
    st.markers.forEach(function (q, i) {
      var r = document.createElement('div'); r.className = 'mrow'; r.dataset.i = i;
      r.innerHTML = '<span class="mn">' + (i + 1) + '</span><input class="ns-in mlat" type="text" autocomplete="off" spellcheck="false" aria-label="Latitude of marker ' + (i + 1) + '"><input class="ns-in mlon" type="text" autocomplete="off" spellcheck="false" aria-label="Longitude of marker ' + (i + 1) + '"><button type="button" class="btn2 mdel" aria-label="Remove marker ' + (i + 1) + '">Remove</button><span class="mdms"></span>';
      pts.appendChild(r);
    });
    syncRows(true);
  }
  function syncRows(force) {
    [].forEach.call(pts.querySelectorAll('.mrow'), function (r) {
      var i = Number(r.dataset.i), q = st.markers[i], la = r.querySelector('.mlat'), lo = r.querySelector('.mlon'); if (!q) return;
      if (force || document.activeElement !== la) la.value = fx(q.lat, 6); if (force || document.activeElement !== lo) lo.value = fx(q.lon, 6);
      la.classList.remove('bad'); lo.classList.remove('bad'); r.querySelector('.mdms').textContent = mn(G.fmtDMS(q.lat, 'lat', 2) + ', ' + G.fmtDMS(q.lon, 'lon', 2));
    });
  }
  pts.addEventListener('input', function (e) {
    var r = e.target.closest('.mrow'); if (!r) return; var i = Number(r.dataset.i), la = r.querySelector('.mlat'), lo = r.querySelector('.mlon'), a = G.parseAngle(la.value, 'lat', 'Latitude'), b = G.parseAngle(lo.value, 'lon', 'Longitude'), pn = $('m-pn');
    la.classList.toggle('bad', !!a.err); lo.classList.toggle('bad', !!b.err);
    if (a.err || b.err || a.empty || b.empty) { pn.textContent = mn(a.err || b.err || 'Enter both a latitude and a longitude.'); return; }
    pn.textContent = ''; st.markers[i] = { lat: a.deg, lon: b.deg }; update(true);
  });
  pts.addEventListener('click', function (e) { var b = e.target.closest('.mdel'); if (!b) return; st.markers.splice(Number(b.closest('.mrow').dataset.i), 1); update(false); });
  /* ---------- results ---------- */
  function table(head, rows) { return '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ' + esc(head.join(', ')) + '"><table class="ns-t"><thead><tr>' + head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>'; }
  var td = function (s, c) { return '<td' + (c ? ' class="' + c + '"' : '') + '>' + esc(mn(s)) + '</td>'; };
  function cpb(t, l, txt) { return '<button type="button" class="btn2" data-copy="' + esc(t) + '" aria-label="' + esc(l) + '">' + (txt || 'Copy') + '</button>'; }
  function results() {
    var m = st.markers, o = opts(), un = o.unit, k = o.places; last = null;
    $('ns-q').textContent = m.length >= 2 ? mn('Distance from (' + fx(m[0].lat, 4) + ', ' + fx(m[0].lon, 4) + ') to (' + fx(m[m.length - 1].lat, 4) + ', ' + fx(m[m.length - 1].lon, 4) + ')') : 'Map distance';
    $('m-hint').textContent = st.mode === 'two' ? 'Click the map to place point 1, then point 2. Drag a marker to move it. A third click starts again. Zoom in for precision, or type exact coordinates below.' : 'Click to add markers in order (up to ' + MAXM + '). Drag a marker to move it. The route joins them with geodesic legs, not roads.';
    if (m.length < 2) { out.innerHTML = '<p class="note">Place at least two markers to measure a distance. ' + (m.length === 1 ? 'One marker is placed.' : '') + '</p>'; $('m-rep').textContent = ''; ver.innerHTML = ''; return; }
    var r = M.route(m, { model: o.model, radiusM: o.radiusM }); last = r; var rep = M.report(r, m, { unit: un, places: k }), ck = M.checks(r, m, o), tot = r.total / G.M_PER[un], html = '';
    html += '<div class="res"><div class="big"><span>' + esc(fx(tot, k)) + ' ' + esc(un) + '</span><span class="ns-flag' + (ck.ok ? '' : ' r') + '">' + (ck.ok ? 'verified' : 'check failed') + '</span>' + cpb(fx(tot, k), 'Copy the distance') + '</div><div class="sub">' + esc(m.length > 2 ? 'Total route length: sum of ' + r.legs.length + ' geodesic legs (' + (r.model === 'ellipsoid' ? 'WGS84 ellipsoid' : 'sphere') + '). Not a road or driving distance.' : (r.model === 'ellipsoid' ? 'WGS84 ellipsoidal geodesic' : 'Great-circle distance on a sphere') + '. Shortest path over the Earth\u2019s surface, not a driving or cable-route distance.') + '</div></div>';
    if (m.length === 2) {
      var c = G.calc({ lat1: String(m[0].lat), lon1: String(m[0].lon), lat2: String(m[1].lat), lon2: String(m[1].lon), places: k, unit: un, model: o.model, radius: RAD.value }), el_ = c.ellipsoid, sp = c.sphere;
      html += table(['Unit', 'WGS84 ellipsoid (geodesic)', 'Sphere (great circle)'], [['kilometres (km)', 'km'], ['metres (m)', 'm'], ['miles (mi)', 'mi'], ['nautical miles (nmi)', 'nmi']].map(function (x) { return '<tr>' + td(x[0]) + td(fx(el_.d[x[1]], k), 'r') + td(fx(sp.d[x[1]], k), 'r') + '</tr>'; }));
      var brg = function (x, cc) { return x === null ? 'undefined' : fx(x, k) + '\u00b0 (' + cc + ')'; };
      html += table(['Quantity', 'Result', 'Note'], [['Initial bearing (ellipsoid)', brg(el_.azi1, el_.compass1), 'direction to set off, clockwise from true north'], ['Final bearing (ellipsoid)', brg(el_.azi2, el_.compass2), 'direction of travel on arrival'], ['Initial / final bearing (sphere)', sp.init === null ? 'undefined' : fx(sp.init, k) + '\u00b0 / ' + fx(sp.fin, k) + '\u00b0', 'great-circle bearings'], ['Latitude difference', fx(c.dLat, k) + '\u00b0', 'latitude 2 \u2212 latitude 1'], ['Longitude difference', fx(c.dLon, k) + '\u00b0' + (c.crossesAM ? ' (across 180\u00b0)' : ''), 'taken the short way round'], ['Sphere minus ellipsoid', fx(c.diffM, 3) + ' m (' + fx(c.diffPct, 4) + ' %)', 'size of the model difference']].map(function (x) { return '<tr>' + td(x[0]) + td(x[1], 'r') + td(x[2]) + '</tr>'; }));
      html += c.warnings.map(function (w) { return '<p class="note ns-warn">' + esc(w) + '</p>'; }).join('') + (c.crossesAM ? '<p class="note">' + esc(mn(c.notes.filter(function (x) { return /antimeridian/.test(x); })[0] || '')) + '</p>' : '');
    } else {
      var rows = r.legs.map(function (g) { return '<tr>' + td(String(g.i)) + td(fx(g.from.lat, 4) + ', ' + fx(g.from.lon, 4) + ' \u2192 ' + fx(g.to.lat, 4) + ', ' + fx(g.to.lon, 4)) + td(fx((r.model === 'sphere' ? g.sphereM : g.m) / G.M_PER[un], k) + ' ' + un, 'r') + td(g.same ? '\u2013' : fx(r.model === 'sphere' ? g.init : g.azi1, k) + '\u00b0', 'r') + td(g.same ? '\u2013' : fx(r.model === 'sphere' ? g.fin : g.azi2, k) + '\u00b0', 'r') + td(fx(g.cumulative / G.M_PER[un], k) + ' ' + un, 'r') + '</tr>'; });
      html += table(['Leg', 'From \u2192 to (latitude, longitude)', 'Distance', 'Initial bearing', 'Final bearing', 'Running total'], rows);
      html += table(['Quantity', 'Result'], [['Total route length', fx(r.total / 1000, k) + ' km; ' + fx(r.total, k) + ' m; ' + fx(r.total / 1609.344, k) + ' mi; ' + fx(r.total / 1852, k) + ' nmi'], ['Straight geodesic, first to last marker', fx(r.straight.m / G.M_PER[un], k) + ' ' + un + (r.ratio ? ' (route is ' + fx((r.ratio - 1) * 100, 2) + ' % longer)' : '')], ['Markers / legs', m.length + ' / ' + r.legs.length]].map(function (x) { return '<tr>' + td(x[0]) + td(x[1], 'r') + '</tr>'; }));
    }
    html += '<p class="note">' + esc(M.MEASURE) + '</p>';
    out.innerHTML = html; $('m-rep').textContent = rep;
    ver.innerHTML = '<p>' + (ck.ok ? '<span class="ns-flag">Verified</span> Every check below agrees with the result.' : '<span class="ns-flag r">Check failed</span> A check did not agree. Please report these coordinates.') + '</p><ul class="vl">' + ck.list.map(function (c2) { return '<li>' + (c2[1] ? '\u2713 ' : '\u2717 ') + esc(c2[0]) + '</li>'; }).join('') + '</ul>';
  }
  function hash() { try { history.replaceState(null, '', '#p=' + st.markers.map(function (q) { return fx(q.lat, 6) + ',' + fx(q.lon, 6); }).join('~') + '&m=' + st.mode); } catch (e) {} }
  function readHash() {
    var h = location.hash.replace(/^#/, ''), mm = /(?:^|&)p=([^&]*)/.exec(h), md = /(?:^|&)m=(two|route)/.exec(h);
    if (md) st.mode = md[1];
    if (mm) { var a = mm[1].split('~').slice(0, MAXM).map(function (s) { var t = s.split(','), la = Number(t[0]), lo = Number(t[1]); return t.length === 2 && isFinite(la) && isFinite(lo) && Math.abs(la) <= 90 && Math.abs(lo) <= 180 ? { lat: la, lon: lo } : null; }); if (a.length && a.every(Boolean)) { st.markers = a; return true; } }
    return false;
  }
  function modeUI() { [].forEach.call(document.querySelectorAll('[data-mode]'), function (b) { b.setAttribute('aria-pressed', String(b.dataset.mode === st.mode)); }); }
  /* light update while dragging, full rebuild otherwise */
  function update(light) { if (st.mode === 'two' && st.markers.length > 2) st.markers = st.markers.slice(0, 2); if (!light) buildRows(); else syncRows(false); results(); hash(); schedule(); }
  /* ---------- search ---------- */
  var resEl = $('m-res'), sn = $('m-sn');
  function chooseResult(p) { resEl.hidden = true; resEl.innerHTML = ''; sn.textContent = ''; addMarker(p); setView(p.lat, p.lon, Math.max(st.view.z, st.markers.length > 1 ? st.view.z : 6)); if (st.markers.length > 1) fit(); $('m-q').value = ''; }
  function showMatches(list) {
    resEl.innerHTML = ''; list.forEach(function (x) { var li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.innerHTML = '<span>' + esc(x.name) + (x.country ? ', ' + esc(x.country) : '') + '</span><small>' + esc(mn(fx(x.lat, 4) + ', ' + fx(x.lon, 4))) + '</small>'; b.addEventListener('click', function () { chooseResult({ lat: x.lat, lon: x.lon }); }); li.appendChild(b); resEl.appendChild(li); }); resEl.hidden = !list.length;
  }
  function doSearch() {
    var text = $('m-q').value, r = M.search(text); sn.textContent = ''; resEl.hidden = true;
    if (!text.trim()) { sn.textContent = 'Type a place name or coordinates.'; return; }
    if (r.coord) { chooseResult(r.coord); return; }
    if (r.error && !r.matches.length) { sn.textContent = mn(r.error); return; }
    var finish = function (extra) { var all = r.matches.concat(extra || []); if (all.length === 1 && !extra) { chooseResult(all[0]); return; } showMatches(all); sn.textContent = all.length ? 'Choose a result to add it to the map.' : 'No match in the built-in list of major cities and airports. Enter coordinates, or click the map.'; };
    if (CFG.geocoderUrl && r.matches.length === 0) {
      sn.textContent = 'Searching\u2026';
      fetch(CFG.geocoderUrl.replace('{q}', encodeURIComponent(text))).then(function (x) { return x.json(); }).then(function (j) { finish((j || []).slice(0, 6).map(function (x) { return { name: x.display_name || x.name, country: '', lat: Number(x.lat), lon: Number(x.lon) }; }).filter(function (x) { return isFinite(x.lat) && isFinite(x.lon); })); }, function () { finish([]); });
    } else finish();
  }
  $('m-go').addEventListener('click', doSearch); $('m-q').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); doSearch(); } });
  /* ---------- buttons ---------- */
  $('ns').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.copy) { copy(b.dataset.copy); return; }
    if (b.dataset.mode) { st.mode = b.dataset.mode; modeUI(); if (st.mode === 'two' && st.markers.length > 2) st.markers = st.markers.slice(0, 2); update(false); return; }
    var a = b.dataset.act; if (!a) return;
    if (a === 'addc') addMarker({ lat: st.view.lat, lon: st.view.lon });
    else if (a === 'undo') { st.markers.pop(); update(false); }
    else if (a === 'reverse') { st.markers.reverse(); update(false); }
    else if (a === 'fit') fit();
    else if (a === 'clear') { st.markers = []; update(false); }
    else if (a === 'copyrep') copy($('m-rep').textContent);
    else if (a === 'csv' && last) download('map-distance-legs.csv', M.csv(last, { unit: UNIT.value }), 'text/csv');
    else if (a === 'geojson' && last) download('map-distance-markers.geojson', M.geojson(last, st.markers), 'application/geo+json');
    else if (a === 'print') window.print();
    else if (a === 'link') copy(location.href);
  });
  [UNIT, MODEL, RAD, PL].forEach(function (x) { x.addEventListener('change', function () { update(true); }); });
  window.addEventListener('resize', function () { size(); setView(st.view.lat, st.view.lon); });
  if (window.ResizeObserver) new ResizeObserver(function () { var w = box.clientWidth, h = box.clientHeight; if (w !== st.view.w || h !== st.view.h) { size(); setView(st.view.lat, st.view.lon); } }).observe(box);
  readHash(); modeUI(); size(); buildRows(); results(); fit(); hash();
  window.__mapState = st;
})();
"""
html = head + shell_header + main + tail + '<script>window.MAP_CONFIG=' + CFG + ';</script>\n<script>' + engine + '</script>\n<script>' + mapdist + '</script>\n<script>' + PAGE_JS + '</script>' + sw
os.makedirs(os.path.join(root, 'calculators/map-distance-calculator'), exist_ok=True)
import sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import distance_modes_patch; html = distance_modes_patch.apply(html, 'map-distance-calculator')
open(os.path.join(root, 'calculators/map-distance-calculator/index.html'), 'w', encoding='utf-8').write(html)
print(len(html), 'bytes written', '(tiles on)' if TILE_URL else '(offline grid)')
