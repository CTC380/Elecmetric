/* Elecmetric Distance Platform: engine for Mode 04 (Interactive Map Distance Calculator).
   Pure functions behind the map page, so they can be tested without a browser:
     - Web Mercator (EPSG:3857) projection and the standard 256-pixel slippy-map tile grid (project, unproject, tiles, toScreen, fromScreen);
     - a built-in gazetteer of major cities and a few airports (approximate city-centre positions) and a search that also understands typed coordinates
       in decimal degrees or degrees-minutes-seconds;
     - route(): the distance of one leg or of a multi-marker route, summing geodesic legs, with the WGS84 ellipsoid and a sphere side by side;
     - report(), csv() and geojson() exports.
   All distances come from tools/geodist_engine.js (Mode 03): shortest paths over the Earth's surface. A multi-marker total is the sum of straight geodesic
   legs between the markers. It is NOT a road, driving, walking or cable-route distance, and the pages never label it as one.
   Works in Node (module.exports) and in the browser (global MapDist, after GeoDist). */
(function (root) {
  'use strict';
  var G = typeof module !== 'undefined' && module.exports ? require('./geodist_engine.js') : root.GeoDist;
  var PI = Math.PI, MAXLAT = 85.0511287798066, TILE = 256;
  var MEASURE = 'Shortest distance over the Earth\u2019s surface (geodesic legs between your markers). This is not a road, driving, walking or cable-route distance.';
  var clamp = function (x, a, b) { return Math.min(b, Math.max(a, x)); };
  var wrap180 = G.wrap180;

  /* ---------- Web Mercator ---------- */
  function worldSize(z) { return TILE * Math.pow(2, z); }
  function project(lat, lon, z) {
    var S = worldSize(z), s = Math.sin(clamp(lat, -MAXLAT, MAXLAT) * PI / 180);
    return [(lon + 180) / 360 * S, (0.5 - Math.log((1 + s) / (1 - s)) / (4 * PI)) * S];
  }
  function unproject(x, y, z) {
    var S = worldSize(z), n = PI * (1 - 2 * y / S);
    return { lat: Math.atan(Math.sinh(n)) * 180 / PI, lon: x / S * 360 - 180 };
  }
  /* view = {lat, lon, z, w, h}: centre of the map, integer zoom, size in pixels */
  function centerPx(v) { return project(v.lat, v.lon, v.z); }
  function toScreen(lat, lon, v) {
    var c = centerPx(v), p = project(lat, lon, v.z), S = worldSize(v.z), dx = p[0] - c[0];
    dx = dx - S * Math.round(dx / S);
    return [v.w / 2 + dx, v.h / 2 + (p[1] - c[1])];
  }
  function fromScreen(sx, sy, v) {
    var c = centerPx(v), wx = c[0] + (sx - v.w / 2), wy = c[1] + (sy - v.h / 2), S = worldSize(v.z);
    if (wy < 0 || wy > S) return null;
    var p = unproject(wx, wy, v.z); return { lat: clamp(p.lat, -MAXLAT, MAXLAT), lon: wrap180(p.lon) };
  }
  function minZoom(h) { return Math.max(1, Math.ceil(Math.log(h / TILE) / Math.LN2)); }
  /* keep the vertical extent of the view inside the world */
  function constrain(v) {
    var S = worldSize(v.z), c = centerPx(v), cy = S >= v.h ? clamp(c[1], v.h / 2, S - v.h / 2) : S / 2, p = unproject(c[0], cy, v.z);
    return { lat: clamp(p.lat, -MAXLAT, MAXLAT), lon: wrap180(p.lon), z: v.z, w: v.w, h: v.h };
  }
  function tiles(v, template) {
    var z = v.z, n = Math.pow(2, z), c = centerPx(v), tlx = c[0] - v.w / 2, tly = c[1] - v.h / 2, x0 = Math.floor(tlx / TILE), x1 = Math.ceil((tlx + v.w) / TILE) - 1, y0 = Math.max(0, Math.floor(tly / TILE)), y1 = Math.min(n - 1, Math.ceil((tly + v.h) / TILE) - 1), out = [];
    for (var x = x0; x <= x1; x++) for (var y = y0; y <= y1; y++) {
      var tx = ((x % n) + n) % n;
      out.push({ z: z, x: tx, y: y, left: x * TILE - tlx, top: y * TILE - tly, key: z + '/' + x + '/' + y, url: template.replace('{z}', z).replace('{x}', tx).replace('{y}', y).replace('{s}', 'abc'[(tx + y) % 3]) });
    }
    return out;
  }

  /* ---------- gazetteer: [name, country, lat, lon]; approximate city-centre or airport positions ---------- */
  var GAZ = [
    ['Delhi', 'India', 28.61, 77.21], ['New Delhi', 'India', 28.61, 77.21], ['Faridabad', 'India', 28.41, 77.31], ['Gurugram', 'India', 28.46, 77.03], ['Noida', 'India', 28.54, 77.39], ['Mumbai', 'India', 19.08, 72.88], ['Kolkata', 'India', 22.57, 88.36], ['Chennai', 'India', 13.08, 80.27], ['Bengaluru', 'India', 12.97, 77.59], ['Hyderabad', 'India', 17.38, 78.49],
    ['Ahmedabad', 'India', 23.02, 72.57], ['Pune', 'India', 18.52, 73.86], ['Jaipur', 'India', 26.91, 75.79], ['Lucknow', 'India', 26.85, 80.95], ['Kanpur', 'India', 26.45, 80.35], ['Chandigarh', 'India', 30.73, 76.78], ['Bhopal', 'India', 23.26, 77.41], ['Patna', 'India', 25.59, 85.14], ['Kochi', 'India', 9.93, 76.27], ['Thiruvananthapuram', 'India', 8.52, 76.94],
    ['Kannur', 'India', 11.87, 75.37], ['Tirupati', 'India', 13.63, 79.42], ['Visakhapatnam', 'India', 17.69, 83.22], ['Nagpur', 'India', 21.15, 79.09], ['Panaji', 'India', 15.50, 73.83], ['Guwahati', 'India', 26.14, 91.74], ['Srinagar', 'India', 34.08, 74.80], ['Leh', 'India', 34.15, 77.58], ['Varanasi', 'India', 25.32, 82.97], ['Amritsar', 'India', 31.63, 74.87],
    ['Surat', 'India', 21.17, 72.83], ['Indore', 'India', 22.72, 75.86], ['Coimbatore', 'India', 11.02, 76.96], ['Dehradun', 'India', 30.32, 78.03], ['Bhubaneswar', 'India', 20.30, 85.82], ['Ranchi', 'India', 23.34, 85.31], ['Raipur', 'India', 21.25, 81.63],
    ['Indira Gandhi International Airport (DEL)', 'India', 28.556, 77.100], ['Chhatrapati Shivaji Maharaj International Airport (BOM)', 'India', 19.090, 72.866], ['Kannur International Airport (CNN)', 'India', 11.918, 75.547], ['Tirupati Airport (TIR)', 'India', 13.632, 79.543],
    ['Dubai International Airport (DXB)', 'UAE', 25.253, 55.366], ['Muscat International Airport (MCT)', 'Oman', 23.593, 58.284], ['Hamad International Airport (DOH)', 'Qatar', 25.273, 51.608], ['Zayed International Airport (AUH)', 'UAE', 24.433, 54.651], ['London Heathrow Airport (LHR)', 'UK', 51.470, -0.454], ['John F. Kennedy International Airport (JFK)', 'USA', 40.641, -73.778],
    ['Dhaka', 'Bangladesh', 23.81, 90.41], ['Karachi', 'Pakistan', 24.86, 67.01], ['Lahore', 'Pakistan', 31.55, 74.34], ['Islamabad', 'Pakistan', 33.69, 73.05], ['Kathmandu', 'Nepal', 27.72, 85.32], ['Thimphu', 'Bhutan', 27.47, 89.64], ['Colombo', 'Sri Lanka', 6.93, 79.86], ['Male', 'Maldives', 4.18, 73.51], ['Kabul', 'Afghanistan', 34.53, 69.17],
    ['Tehran', 'Iran', 35.69, 51.39], ['Baghdad', 'Iraq', 33.31, 44.36], ['Riyadh', 'Saudi Arabia', 24.71, 46.68], ['Jeddah', 'Saudi Arabia', 21.54, 39.17], ['Doha', 'Qatar', 25.29, 51.53], ['Dubai', 'UAE', 25.20, 55.27], ['Abu Dhabi', 'UAE', 24.45, 54.38], ['Muscat', 'Oman', 23.59, 58.41], ['Kuwait City', 'Kuwait', 29.38, 47.99], ['Manama', 'Bahrain', 26.23, 50.59],
    ['Istanbul', 'Turkey', 41.01, 28.98], ['Ankara', 'Turkey', 39.93, 32.86], ['Tel Aviv', 'Israel', 32.09, 34.78], ['Jerusalem', 'Israel', 31.77, 35.21],
    ['Bangkok', 'Thailand', 13.76, 100.50], ['Singapore', 'Singapore', 1.35, 103.82], ['Kuala Lumpur', 'Malaysia', 3.14, 101.69], ['Jakarta', 'Indonesia', -6.21, 106.85], ['Manila', 'Philippines', 14.60, 120.98], ['Hanoi', 'Vietnam', 21.03, 105.85], ['Ho Chi Minh City', 'Vietnam', 10.82, 106.63], ['Yangon', 'Myanmar', 16.84, 96.17], ['Naypyidaw', 'Myanmar', 19.76, 96.08], ['Phnom Penh', 'Cambodia', 11.56, 104.92], ['Vientiane', 'Laos', 17.98, 102.63],
    ['Hong Kong', 'China', 22.32, 114.17], ['Shenzhen', 'China', 22.54, 114.06], ['Guangzhou', 'China', 23.13, 113.26], ['Shanghai', 'China', 31.23, 121.47], ['Beijing', 'China', 39.90, 116.41], ['Taipei', 'Taiwan', 25.03, 121.57], ['Seoul', 'South Korea', 37.57, 126.98], ['Tokyo', 'Japan', 35.68, 139.69], ['Osaka', 'Japan', 34.69, 135.50], ['Ulaanbaatar', 'Mongolia', 47.89, 106.91],
    ['Almaty', 'Kazakhstan', 43.24, 76.89], ['Tashkent', 'Uzbekistan', 41.30, 69.24], ['Moscow', 'Russia', 55.76, 37.62], ['Saint Petersburg', 'Russia', 59.93, 30.34], ['Novosibirsk', 'Russia', 55.03, 82.92], ['Vladivostok', 'Russia', 43.12, 131.89],
    ['London', 'UK', 51.51, -0.13], ['Edinburgh', 'UK', 55.95, -3.19], ['Dublin', 'Ireland', 53.35, -6.26], ['Paris', 'France', 48.86, 2.35], ['Berlin', 'Germany', 52.52, 13.40], ['Frankfurt', 'Germany', 50.11, 8.68], ['Munich', 'Germany', 48.14, 11.58], ['Madrid', 'Spain', 40.42, -3.70], ['Barcelona', 'Spain', 41.39, 2.17], ['Lisbon', 'Portugal', 38.72, -9.14],
    ['Rome', 'Italy', 41.90, 12.50], ['Milan', 'Italy', 45.46, 9.19], ['Amsterdam', 'Netherlands', 52.37, 4.90], ['Brussels', 'Belgium', 50.85, 4.35], ['Vienna', 'Austria', 48.21, 16.37], ['Zurich', 'Switzerland', 47.38, 8.54], ['Geneva', 'Switzerland', 46.20, 6.14], ['Prague', 'Czechia', 50.08, 14.44], ['Warsaw', 'Poland', 52.23, 21.01], ['Budapest', 'Hungary', 47.50, 19.04],
    ['Athens', 'Greece', 37.98, 23.73], ['Copenhagen', 'Denmark', 55.68, 12.57], ['Stockholm', 'Sweden', 59.33, 18.07], ['Oslo', 'Norway', 59.91, 10.75], ['Helsinki', 'Finland', 60.17, 24.94], ['Reykjavik', 'Iceland', 64.15, -21.94], ['Kyiv', 'Ukraine', 50.45, 30.52], ['Bucharest', 'Romania', 44.43, 26.10], ['Sofia', 'Bulgaria', 42.70, 23.32], ['Belgrade', 'Serbia', 44.79, 20.45],
    ['Cairo', 'Egypt', 30.04, 31.24], ['Lagos', 'Nigeria', 6.52, 3.38], ['Abuja', 'Nigeria', 9.08, 7.40], ['Nairobi', 'Kenya', -1.29, 36.82], ['Addis Ababa', 'Ethiopia', 9.03, 38.75], ['Johannesburg', 'South Africa', -26.20, 28.05], ['Cape Town', 'South Africa', -33.92, 18.42], ['Casablanca', 'Morocco', 33.57, -7.59], ['Algiers', 'Algeria', 36.75, 3.06], ['Tunis', 'Tunisia', 36.81, 10.18],
    ['Accra', 'Ghana', 5.60, -0.19], ['Dakar', 'Senegal', 14.72, -17.47], ['Kinshasa', 'DR Congo', -4.44, 15.27], ['Dar es Salaam', 'Tanzania', -6.79, 39.21], ['Khartoum', 'Sudan', 15.50, 32.56], ['Luanda', 'Angola', -8.84, 13.23], ['Kampala', 'Uganda', 0.35, 32.58], ['Maputo', 'Mozambique', -25.97, 32.57], ['Port Louis', 'Mauritius', -20.16, 57.50],
    ['New York', 'USA', 40.71, -74.01], ['Los Angeles', 'USA', 34.05, -118.24], ['Chicago', 'USA', 41.88, -87.63], ['Houston', 'USA', 29.76, -95.37], ['San Francisco', 'USA', 37.77, -122.42], ['Seattle', 'USA', 47.61, -122.33], ['Miami', 'USA', 25.76, -80.19], ['Washington, D.C.', 'USA', 38.91, -77.04], ['Boston', 'USA', 42.36, -71.06], ['Atlanta', 'USA', 33.75, -84.39],
    ['Dallas', 'USA', 32.78, -96.80], ['Denver', 'USA', 39.74, -104.99], ['Anchorage', 'USA', 61.22, -149.90], ['Honolulu', 'USA', 21.31, -157.86], ['Toronto', 'Canada', 43.65, -79.38], ['Vancouver', 'Canada', 49.28, -123.12], ['Montreal', 'Canada', 45.50, -73.57], ['Mexico City', 'Mexico', 19.43, -99.13], ['Havana', 'Cuba', 23.11, -82.37], ['Panama City', 'Panama', 8.98, -79.52],
    ['Bogota', 'Colombia', 4.71, -74.07], ['Lima', 'Peru', -12.05, -77.04], ['Quito', 'Ecuador', -0.18, -78.47], ['Santiago', 'Chile', -33.45, -70.67], ['Buenos Aires', 'Argentina', -34.60, -58.38], ['Sao Paulo', 'Brazil', -23.55, -46.63], ['Rio de Janeiro', 'Brazil', -22.91, -43.17], ['Brasilia', 'Brazil', -15.79, -47.88], ['Caracas', 'Venezuela', 10.48, -66.90],
    ['Sydney', 'Australia', -33.87, 151.21], ['Melbourne', 'Australia', -37.81, 144.96], ['Brisbane', 'Australia', -27.47, 153.03], ['Perth', 'Australia', -31.95, 115.86], ['Adelaide', 'Australia', -34.93, 138.60], ['Darwin', 'Australia', -12.46, 130.84], ['Auckland', 'New Zealand', -36.85, 174.76], ['Wellington', 'New Zealand', -41.29, 174.78], ['Suva', 'Fiji', -18.14, 178.44], ['Apia', 'Samoa', -13.83, -171.75], ['Port Moresby', 'Papua New Guinea', -9.44, 147.18]
  ];
  var fold = function (s) { return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); };
  /* "lat, lon" in decimal degrees or DMS (comma or semicolon between them, or hemisphere letters, or two plain numbers) */
  function parseCoordinates(text) {
    var t = String(text || '').trim(), a, b, m;
    if (t === '') return null;
    if (/[,;]/.test(t)) { var parts = t.split(/[,;]/); if (parts.length !== 2) return null; a = parts[0]; b = parts[1]; }
    else if ((m = /^(.+?[NSns])\s+(.+[EWew])$/.exec(t)) || (m = /^([NSns]\s*[^NSEWnsew]+?)\s+([EWew]\s*[^NSEWnsew]+)$/.exec(t))) { a = m[1]; b = m[2]; }
    else if ((m = /^([+-]?\d+(?:\.\d+)?)\s+([+-]?\d+(?:\.\d+)?)$/.exec(t))) { a = m[1]; b = m[2]; }
    else return null;
    if (/[EWew]\s*$|^\s*[EWew]/.test(a) && /[NSns]\s*$|^\s*[NSns]/.test(b)) { var tmp = a; a = b; b = tmp; }
    var la = G.parseAngle(a, 'lat', 'Latitude'), lo = G.parseAngle(b, 'lon', 'Longitude');
    if (la.err || lo.err || la.empty || lo.empty) return { error: (la.err || lo.err || 'Enter both a latitude and a longitude.') };
    return { lat: la.deg, lon: lo.deg };
  }
  function search(text, limit) {
    limit = limit || 8;
    var coord = parseCoordinates(text);
    if (coord && !coord.error) return { coord: coord, matches: [] };
    var q = fold(text); if (q === '') return { coord: null, matches: [], error: coord && coord.error };
    var scored = [];
    GAZ.forEach(function (g, i) {
      var n = fold(g[0]), c = fold(g[1]), sc = 0;
      if (n === q) sc = 100; else if (n.indexOf(q) === 0) sc = 80; else if ((' ' + n).indexOf(' ' + q) >= 0) sc = 60; else if (n.indexOf(q) >= 0) sc = 40; else if ((n + ' ' + c).indexOf(q) >= 0) sc = 30;
      if (sc) scored.push({ sc: sc - n.length / 100, g: g, i: i });
    });
    scored.sort(function (a, b) { return b.sc - a.sc || a.i - b.i; });
    return { coord: null, matches: scored.slice(0, limit).map(function (x) { return { name: x.g[0], country: x.g[1], lat: x.g[2], lon: x.g[3] }; }), error: coord && coord.error };
  }

  /* ---------- route ---------- */
  var R_MEAN = 6371008.8;
  function route(pts, opts) {
    opts = opts || {}; var R = opts.radiusM || R_MEAN, legs = [], te = 0, ts = 0, cum = 0;
    for (var i = 0; i + 1 < pts.length; i++) {
      var a = pts[i], b = pts[i + 1], e = G.inverse(a.lat, a.lon, b.lat, b.lon), s = G.sphere(a.lat, a.lon, b.lat, b.lon, R);
      te += e.s12; ts += s.d; cum += opts.model === 'sphere' ? s.d : e.s12;
      legs.push({ i: i + 1, from: a, to: b, m: e.s12, azi1: e.azi1, azi2: e.azi2, sphereM: s.d, init: s.init, fin: s.fin, cumulative: cum, same: !!e.same });
    }
    var model = opts.model === 'sphere' ? 'sphere' : 'ellipsoid', total = model === 'sphere' ? ts : te, straight = null;
    if (pts.length >= 3) { var f = pts[0], l = pts[pts.length - 1], se = G.inverse(f.lat, f.lon, l.lat, l.lon), ss = G.sphere(f.lat, f.lon, l.lat, l.lon, R); straight = { m: model === 'sphere' ? ss.d : se.s12, azi1: se.azi1, azi2: se.azi2 }; }
    return { n: pts.length, legs: legs, totalEllipsoid: te, totalSphere: ts, total: total, model: model, radiusM: R, straight: straight, ratio: straight && straight.m > 0 ? total / straight.m : null };
  }
  var fx = function (x, k) { var s = x.toFixed(k); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; };
  var uname = { km: 'km', m: 'm', mi: 'mi', nmi: 'nmi' };
  function conv(m, u) { return m / G.M_PER[u]; }
  function report(r, pts, o) {
    o = o || {}; var k = o.places === undefined ? 3 : o.places, u = o.unit || 'km', L = [];
    L.push('Map distance report');
    L.push('Measurement: ' + MEASURE);
    L.push('Earth model: ' + (r.model === 'ellipsoid' ? 'WGS84 ellipsoid (geodesic)' : 'sphere, R = ' + fx(r.radiusM / 1000, 4) + ' km (great circle)'));
    pts.forEach(function (p, i) { L.push('Point ' + (i + 1) + ': ' + fx(p.lat, 6) + ', ' + fx(p.lon, 6) + '  (' + G.fmtDMS(p.lat, 'lat', 2) + ', ' + G.fmtDMS(p.lon, 'lon', 2) + ')'); });
    r.legs.forEach(function (g) { L.push('Leg ' + g.i + ' (point ' + g.i + ' to ' + (g.i + 1) + '): ' + fx(conv(r.model === 'sphere' ? g.sphereM : g.m, u), k) + ' ' + uname[u] + (g.same ? '' : ', initial bearing ' + fx(r.model === 'sphere' ? g.init : g.azi1, k) + '\u00b0, final bearing ' + fx(r.model === 'sphere' ? g.fin : g.azi2, k) + '\u00b0')); });
    L.push((r.n > 2 ? 'Total route length (sum of geodesic legs): ' : 'Distance: ') + fx(conv(r.total, u), k) + ' ' + uname[u]);
    L.push('In all units: ' + fx(r.total / 1000, k) + ' km; ' + fx(r.total, k) + ' m; ' + fx(r.total / 1609.344, k) + ' mi; ' + fx(r.total / 1852, k) + ' nmi');
    if (r.straight) L.push('Straight geodesic from first to last point: ' + fx(conv(r.straight.m, u), k) + ' ' + uname[u] + (r.ratio ? ' (route is ' + fx((r.ratio - 1) * 100, 2) + ' % longer)' : ''));
    if (r.n === 2) L.push('Ellipsoid ' + fx(r.totalEllipsoid / 1000, k) + ' km; sphere ' + fx(r.totalSphere / 1000, k) + ' km');
    return L.join('\n');
  }
  var q = function (s) { return /[",\n]/.test(s) ? '"' + String(s).replace(/"/g, '""') + '"' : String(s); };
  function csv(r, o) {
    o = o || {}; var u = o.unit || 'km', k = o.places === undefined ? 6 : o.places, rows = [['leg', 'from_lat', 'from_lon', 'to_lat', 'to_lon', 'distance_' + u, 'distance_m', 'initial_bearing_deg', 'final_bearing_deg', 'cumulative_' + u, 'model'].join(',')];
    r.legs.forEach(function (g) { var m = r.model === 'sphere' ? g.sphereM : g.m; rows.push([g.i, fx(g.from.lat, 6), fx(g.from.lon, 6), fx(g.to.lat, 6), fx(g.to.lon, 6), fx(conv(m, u), k), fx(m, 3), g.same ? '' : fx(r.model === 'sphere' ? g.init : g.azi1, 4), g.same ? '' : fx(r.model === 'sphere' ? g.fin : g.azi2, 4), fx(conv(g.cumulative, u), k), r.model].map(q).join(',')); });
    return rows.join('\n') + '\n';
  }
  function geojson(r, pts) {
    var f = [{ type: 'Feature', properties: { name: 'Markers joined in order (straight vertices; the measured legs are geodesics)', total_m: Math.round(r.total * 1000) / 1000, model: r.model }, geometry: { type: 'LineString', coordinates: pts.map(function (p) { return [Number(fx(p.lon, 7)), Number(fx(p.lat, 7))]; }) } }];
    pts.forEach(function (p, i) { f.push({ type: 'Feature', properties: { index: i + 1 }, geometry: { type: 'Point', coordinates: [Number(fx(p.lon, 7)), Number(fx(p.lat, 7))] } }); });
    return JSON.stringify({ type: 'FeatureCollection', features: f }, null, 1);
  }
  /* checks for the page */
  function checks(r, pts, o) {
    var v = [], ok = true, c = function (l, t) { v.push([l, !!t]); if (!t) ok = false; };
    var legSum = r.legs.reduce(function (s, g) { return s + (r.model === 'sphere' ? g.sphereM : g.m); }, 0);
    c('The total equals the sum of the leg distances', Math.abs(legSum - r.total) < 1e-6);
    var rv = route(pts.slice().reverse(), { radiusM: r.radiusM, model: r.model });
    c('Reversing the order of the markers gives the same total (to 1 micrometre per leg)', Math.abs(rv.total - r.total) < 1e-6 * Math.max(1, r.legs.length));
    c('Every marker has a latitude from \u221290 to 90 and a longitude from \u2212180 to 180', pts.every(function (p) { return Math.abs(p.lat) <= 90 && Math.abs(p.lon) <= 180; }));
    if (r.n === 2) {
      var k = G.calc({ lat1: String(pts[0].lat), lon1: String(pts[0].lon), lat2: String(pts[1].lat), lon2: String(pts[1].lon), places: 3 });
      c('The two-point result matches the latitude and longitude calculator (Mode 03) and its own checks pass', k.ok && k.verifyOk && Math.abs(k.ellipsoid.m - r.totalEllipsoid) < 1e-6);
    }
    if (r.straight) c('The route is at least as long as the straight geodesic from the first to the last marker', r.total + 1e-6 >= r.straight.m);
    return { list: v, ok: ok };
  }
  var api = { project: project, unproject: unproject, toScreen: toScreen, fromScreen: fromScreen, tiles: tiles, minZoom: minZoom, constrain: constrain, worldSize: worldSize, GAZ: GAZ, search: search, parseCoordinates: parseCoordinates, route: route, report: report, csv: csv, geojson: geojson, checks: checks, MEASURE: MEASURE, MAXLAT: MAXLAT, TILE: TILE };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.MapDist = api;
})(typeof window !== 'undefined' ? window : this);
