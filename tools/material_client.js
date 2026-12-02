/* Elecmetric Surface Coverage & Material client (Mode 07). Uses AREA, CONV and MAT engines inlined before this script. Nothing is sent anywhere. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); }, A = window.AREA, C = window.CONV, M = window.MAT, LU = A.LENGTH_UNITS;
  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }, tf = function (x) { return String(parseFloat(x.toPrecision(10))); };
  var st = { tab: 'paint', last: null, openings: { pa: [], pl: [] } };
  var fmt = function (x, d) { return A.fmt(x, d === undefined ? $('m-dec').value : d); };
  function lenOpts(cur, extra) { var o = ''; Object.keys(LU).forEach(function (k) { o += '<option value="' + k + '"' + (k === cur ? ' selected' : '') + '>' + esc(LU[k].name) + '</option>'; }); return o + (extra || ''); }
  function areaOpts(cur) { var o = ''; C.GROUPS.forEach(function (g) { o += '<optgroup label="' + esc(g) + '">' + C.UNITS.filter(function (u) { return u.group === g; }).map(function (u) { return '<option value="' + u.id + '"' + (u.id === cur ? ' selected' : '') + '>' + esc(u.name) + '</option>'; }).join('') + '</optgroup>'; }); return o; }
  var F = function (id, label, ph, extra) { return '<div><label class="ns-l" for="' + id + '">' + label + '</label><input class="in" id="' + id + '" inputmode="decimal" autocomplete="off" placeholder="' + (ph || '') + '">' + (extra || '') + '</div>'; };
  var S = function (id, label, opts) { return '<div><label class="ns-l" for="' + id + '">' + label + '</label><select class="sel" id="' + id + '">' + opts + '</select></div>'; };

  /* area source blocks: kinds among 'area', 'rect', 'walls', 'plan' */
  function areaBlock(p, kinds) {
    var names = { area: 'Enter the area', rect: 'Rectangle: length × width', walls: 'Walls of a room (minus openings)', plan: 'Building length × width, with an overhang' };
    var h = '<div class="opts" style="grid-template-columns:1fr"><div><label class="ns-l" for="' + p + '-k">Where does the area come from?</label><select class="sel" id="' + p + '-k">' + kinds.map(function (k) { return '<option value="' + k + '">' + names[k] + '</option>'; }).join('') + '</select></div></div>';
    h += '<div class="opts" id="' + p + '-s-area">' + F(p + '-av', 'Area', 'e.g. 40') + S(p + '-au', 'Unit', areaOpts('m2')) + '</div>';
    h += '<div class="opts" id="' + p + '-s-rect" hidden>' + F(p + '-rl', 'Length') + F(p + '-rw', 'Width') + S(p + '-ru', 'Unit', lenOpts('m')) + '</div>';
    h += '<div id="' + p + '-s-walls" hidden><div class="opts">' + F(p + '-wl', 'Room length') + F(p + '-ww', 'Room width') + F(p + '-wh', 'Wall height') + '</div><div class="opts">' + S(p + '-wu', 'Unit', lenOpts('m')) + '<div><label class="chk"><input type="checkbox" id="' + p + '-wc"> Include the ceiling</label></div></div><span class="ns-l" style="margin-top:8px">Doors, windows and other openings to deduct</span><div id="' + p + '-ops"></div><div class="act"><button type="button" class="btn2" id="' + p + '-addop">Add an opening</button></div></div>';
    h += '<div class="opts" id="' + p + '-s-plan" hidden>' + F(p + '-bl', 'Building length') + F(p + '-bw', 'Building width') + F(p + '-bo', 'Eaves overhang on each side (optional)') + '</div><div class="opts" id="' + p + '-s-plan2" hidden>' + S(p + '-bu', 'Unit', lenOpts('m')) + '</div>';
    return h;
  }
  function wireArea(p) {
    var show = function () { var k = $(p + '-k').value; ['area', 'rect', 'walls', 'plan'].forEach(function (x) { var e = $(p + '-s-' + x); if (e) e.hidden = x !== k; }); var e2 = $(p + '-s-plan2'); if (e2) e2.hidden = k !== 'plan'; run(); };
    $(p + '-k').addEventListener('change', show);
    ['av', 'rl', 'rw', 'wl', 'ww', 'wh', 'bl', 'bw', 'bo'].forEach(function (s) { var e = $(p + '-' + s); if (e) e.addEventListener('input', run); }); ['au', 'ru', 'wu', 'bu', 'wc'].forEach(function (s) { var e = $(p + '-' + s); if (e) e.addEventListener('change', run); });
    var add = $(p + '-addop'); if (add) add.addEventListener('click', function () { st.openings[p].push({ name: '', w: '', h: '', count: '1' }); renderOps(p); run(); });
  }
  function renderOps(p) {
    var host = $(p + '-ops'); if (!host) return; host.textContent = '';
    st.openings[p].forEach(function (o, i) {
      var d = document.createElement('div'); d.className = 'opts'; d.style.cssText = 'grid-template-columns:2fr 1fr 1fr 1fr auto;align-items:end';
      d.innerHTML = '<div><label class="ns-l" for="' + p + '-on-' + i + '">Name</label><input class="in" id="' + p + '-on-' + i + '" value="' + esc(o.name) + '" placeholder="Door"></div>' + F(p + '-ow-' + i, 'Width') + F(p + '-oh-' + i, 'Height') + F(p + '-oc-' + i, 'Count') + '<button type="button" class="btn2" id="' + p + '-ox-' + i + '" aria-label="Remove opening ' + (i + 1) + '">Remove</button>';
      host.appendChild(d); $(p + '-ow-' + i).value = o.w; $(p + '-oh-' + i).value = o.h; $(p + '-oc-' + i).value = o.count;
      $(p + '-on-' + i).addEventListener('input', function () { o.name = this.value; run(); }); $(p + '-ow-' + i).addEventListener('input', function () { o.w = this.value; run(); }); $(p + '-oh-' + i).addEventListener('input', function () { o.h = this.value; run(); }); $(p + '-oc-' + i).addEventListener('input', function () { o.count = this.value; run(); });
      $(p + '-ox-' + i).addEventListener('click', function () { st.openings[p].splice(i, 1); renderOps(p); run(); });
    });
  }
  function readArea(p) {
    var k = $(p + '-k').value;
    if (k === 'area') { if ($(p + '-av').value.trim() === '') return { empty: true }; return M.areaFrom({ kind: 'area', value: $(p + '-av').value, unit: $(p + '-au').value }); }
    if (k === 'rect') { if ($(p + '-rl').value.trim() === '' && $(p + '-rw').value.trim() === '') return { empty: true }; return M.areaFrom({ kind: 'rect', l: $(p + '-rl').value, w: $(p + '-rw').value, unit: $(p + '-ru').value }); }
    if (k === 'walls') { if ($(p + '-wl').value.trim() === '' && $(p + '-ww').value.trim() === '' && $(p + '-wh').value.trim() === '') return { empty: true }; var r = M.walls({ l: $(p + '-wl').value, w: $(p + '-ww').value, h: $(p + '-wh').value, unit: $(p + '-wu').value, ceiling: $(p + '-wc').checked, openings: st.openings[p] }); if (r.ok) { r.text = 'walls ' + $(p + '-wl').value + ' × ' + $(p + '-ww').value + ' × ' + $(p + '-wh').value + ' ' + $(p + '-wu').value + (r.openingsM2 ? ', minus openings' : ''); r.walls = r; } return r; }
    if (k === 'plan') { if ($(p + '-bl').value.trim() === '' && $(p + '-bw').value.trim() === '') return { empty: true }; return M.rectPlan({ l: $(p + '-bl').value, w: $(p + '-bw').value, overhang: $(p + '-bo').value, unit: $(p + '-bu').value }); }
  }

  /* ---------- panels ---------- */
  function buildPanels() {
    $('m-p-paint').innerHTML = '<h2 style="margin:0 0 4px">Paint</h2>' + areaBlock('pa', ['walls', 'area', 'rect']) + '<div class="opts">' + F('pa-coats', 'Number of coats', '2') + F('pa-cov', 'Coverage', 'e.g. 10') + S('pa-covu', 'Coverage unit', '<option value="m2L">m² per litre</option><option value="ft2L">ft² per litre</option><option value="ft2usgal">ft² per US gallon</option><option value="ft2ukgal">ft² per imperial gallon</option>') + '</div><div class="opts">' + F('pa-w', 'Wastage %', '10') + F('pa-can', 'Can size (optional)', 'e.g. 4') + S('pa-canu', 'Can unit', '<option value="L">litres</option><option value="usgal">US gallons</option><option value="ukgal">imperial gallons</option><option value="mL">millilitres</option>') + '</div><div class="opts">' + F('pa-price', 'Price per can (optional)') + '</div><p class="note">Coverage is printed on the can and depends on the product and the surface. 10 m² per litre per coat is only a placeholder.</p>';
    $('m-p-tiles').innerHTML = '<h2 style="margin:0 0 4px">Tiles and flooring</h2>' + areaBlock('ti', ['area', 'rect']) + '<div class="opts">' + F('ti-tl', 'Tile length', 'e.g. 600') + F('ti-tw', 'Tile width', 'e.g. 600') + S('ti-tu', 'Tile unit', lenOpts('mm')) + '</div><div class="opts">' + F('ti-g', 'Grout joint (optional)', 'e.g. 3') + S('ti-gu', 'Grout unit', lenOpts('mm')) + F('ti-w', 'Wastage %', '10') + '</div><div class="opts">' + S('ti-bm', 'Box size given as', '<option value="count">Tiles per box</option><option value="area">Coverage per box</option><option value="none">Not needed</option>') + F('ti-bv', 'Tiles per box, or coverage per box') + S('ti-bu', 'Coverage unit', '<option value="m2">m²</option><option value="ft2">ft²</option>') + '</div><div class="opts">' + F('ti-price', 'Price per box (optional)') + '</div><p class="note">Wastage covers cuts and breakage. 10% is common for straight lay, 15% or more for diagonal or patterned lay.</p>';
    $('m-p-roof').innerHTML = '<h2 style="margin:0 0 4px">Roofing</h2>' + areaBlock('ro', ['plan', 'area']) + '<div class="opts">' + S('ro-sk', 'Roof slope given as', '<option value="deg">Angle in degrees</option><option value="ratio">Rise in run (such as 6 in 12)</option><option value="percent">Percent</option>') + F('ro-sv', 'Slope', 'e.g. 30') + F('ro-sr', 'Run (for rise in run)', '12') + '</div><div class="opts">' + F('ro-pc', 'Coverage of one sheet or tile (optional)', 'e.g. 1.5') + S('ro-pu', 'Coverage unit', '<option value="m2">m²</option><option value="ft2">ft²</option>') + F('ro-w', 'Wastage %', '10') + '</div><div class="opts">' + F('ro-price', 'Price per piece (optional)') + '</div><p class="note">The sloping surface is the plan area divided by cos(slope). This holds for gable and hip roofs of one pitch. Ridge, hip and valley pieces and flashing are not included.</p>';
    $('m-p-plaster').innerHTML = '<h2 style="margin:0 0 4px">Concrete, plaster and screed (volume)</h2>' + areaBlock('pl', ['area', 'rect', 'walls']) + '<div class="opts">' + F('pl-t', 'Thickness', 'e.g. 150') + S('pl-tu', 'Thickness unit', lenOpts('mm')) + F('pl-w', 'Wastage %', '5') + '</div><div class="opts">' + F('pl-price', 'Price per m³ (optional)') + '</div><p class="note">Volume = surface area × thickness. For a slab use its plan area, for plaster use the wall area. Mix proportions, cement bags and reinforcement are outside this calculator.</p>';
    ['pa', 'ti', 'ro', 'pl'].forEach(wireArea); ['pa-coats', 'pa-cov', 'pa-w', 'pa-can', 'pa-price', 'ti-tl', 'ti-tw', 'ti-g', 'ti-w', 'ti-bv', 'ti-price', 'ro-sv', 'ro-sr', 'ro-pc', 'ro-w', 'ro-price', 'pl-t', 'pl-w', 'pl-price'].forEach(function (id) { $(id).addEventListener('input', run); });
    ['pa-covu', 'pa-canu', 'ti-tu', 'ti-gu', 'ti-bm', 'ti-bu', 'ro-sk', 'ro-pu', 'pl-tu'].forEach(function (id) { $(id).addEventListener('change', run); }); $('pa-w').value = '10'; $('ti-w').value = '10'; $('ro-w').value = '10'; $('pl-w').value = '5'; $('pa-coats').value = '2';
  }

  /* ---------- run ---------- */
  function badge(t) { return '<span class="note">' + esc(t) + '</span>'; }
  function run() {
    var msg = $('m-msg'), out = $('m-out'), tab = st.tab, a, r, h = '', steps = [], rows = [], title = '';
    var clear = function (m, cls) { msg.className = 'msg' + (cls ? '' : ' hint'); msg.textContent = m; out.textContent = ''; $('m-work-card').hidden = true; st.last = null; setActions(false); };
    var P = { paint: 'pa', tiles: 'ti', roof: 'ro', plaster: 'pl' }[tab]; a = readArea(P);
    if (a.empty) return clear('Enter the area or the dimensions to begin.');
    if (!a.ok) return clear(a.error, true);
    var dec = $('m-dec').value, f = function (x) { return fmt(x, dec); };
    if (tab === 'paint') {
      if ($('pa-cov').value.trim() === '') return clear('Enter the coverage printed on the paint can.');
      r = M.paint({ areaM2: a.areaM2, coats: $('pa-coats').value, coverage: $('pa-cov').value, coverageUnit: $('pa-covu').value, wastage: $('pa-w').value, can: { size: $('pa-can').value, unit: $('pa-canu').value }, price: $('pa-price').value }); if (!r.ok) return clear(r.error, true); title = 'Paint required';
      h = '<div class="big">' + f(r.litresWithWaste) + ' litres' + (r.cans ? ' &mdash; ' + r.cans + ' can' + (r.cans === 1 ? '' : 's') : '') + '</div><div class="sub">for ' + f(a.areaM2) + ' m² × ' + r.coats + ' coat' + (r.coats === 1 ? '' : 's') + ' at ' + esc(tf(r.coverageM2perL)) + ' m² per litre' + (r.wastagePct ? ', including ' + esc(tf(r.wastagePct)) + '% wastage' : '') + '</div>';
      rows = [['Surface area', f(a.areaM2) + ' m²'], ['Area to cover (all coats)', f(r.coatedM2) + ' m²'], ['Paint without wastage', f(r.litres) + ' L (' + f(r.litres / M.USGAL) + ' US gal)'], ['Paint with wastage', f(r.litresWithWaste) + ' L (' + f(r.litresWithWaste / M.USGAL) + ' US gal)']]; if (r.cans) { rows.push(['Cans to buy', r.cans + ' × ' + f(r.canL) + ' L = ' + f(r.boughtL) + ' L'], ['Left over', f(r.spareL) + ' L']); } if (r.cost !== undefined) rows.push(['Cost', f(r.cost)]);
      if (a.walls) { rows.unshift(['Walls', f(a.walls.grossWallsM2) + ' m²']); if (a.walls.ceilingM2) rows.splice(1, 0, ['Ceiling', f(a.walls.ceilingM2) + ' m²']); if (a.walls.openingsM2) rows.splice(a.walls.ceilingM2 ? 2 : 1, 0, ['Openings deducted', '\u2212' + f(a.walls.openingsM2) + ' m²']); } steps = r.steps; (a.warnings || []).concat(r.warnings).forEach(function (w) { steps.push('Note: ' + w); }); msg.textContent = (a.warnings || []).concat(r.warnings).join(' ');
    } else if (tab === 'tiles') {
      var bm = $('ti-bm').value;
      r = M.tiles({ areaM2: a.areaM2, tl: $('ti-tl').value, tw: $('ti-tw').value, unit: $('ti-tu').value, grout: $('ti-g').value, groutUnit: $('ti-gu').value, wastage: $('ti-w').value, box: bm === 'none' ? null : { mode: bm, value: $('ti-bv').value, unit: $('ti-bu').value }, price: $('ti-price').value }); if (!r.ok) return clear(r.error, true); title = 'Tiles required';
      h = '<div class="big">' + r.tilesWithWaste.toLocaleString('en-US') + ' tiles' + (r.boxes !== undefined ? ' &mdash; ' + r.boxes + ' box' + (r.boxes === 1 ? '' : 'es') : '') + '</div><div class="sub">for ' + f(a.areaM2) + ' m² of floor with a ' + esc(tf(r.wastagePct)) + '% wastage allowance</div>';
      rows = [['Floor area', f(a.areaM2) + ' m²'], ['Area covered by one tile' + (r.groutM ? ' (with grout joint)' : ''), f(r.pitchAreaM2) + ' m²'], ['Tiles before wastage', f(r.rawTiles) + ' (' + r.rawCeil + ' whole tiles)'], ['Tiles with wastage', String(r.tilesWithWaste)], ['Extra tiles for wastage', String(r.extraTiles)]];
      if (r.tilesPerBox) rows.push(['Boxes to buy', r.boxes + ' × ' + r.tilesPerBox + ' tiles = ' + r.tilesBought + ' tiles'], ['Left over after the floor is laid', r.leftover + ' tiles'], ['Area bought', f(r.boughtAreaM2) + ' m²']); else if (r.boxAreaM2) rows.push(['Boxes to buy', r.boxes + ' × ' + f(r.boxAreaM2) + ' m² = ' + f(r.boughtAreaM2) + ' m²'], ['Tiles per box (from the tile size)', f(r.tilesPerBoxExact)]); if (r.cost !== undefined) rows.push(['Cost', f(r.cost)]);
      steps = r.steps; msg.textContent = (a.warnings || []).concat(r.warnings).join(' ');
    } else if (tab === 'roof') {
      if ($('ro-sv').value.trim() === '') return clear('Enter the roof slope.');
      r = M.roof({ planAreaM2: a.areaM2, slope: { kind: $('ro-sk').value, value: $('ro-sv').value, run: $('ro-sr').value }, piece: { coverage: $('ro-pc').value, unit: $('ro-pu').value }, wastage: $('ro-w').value, price: $('ro-price').value }); if (!r.ok) return clear(r.error, true); title = 'Roof surface';
      h = '<div class="big">' + f(r.surfaceM2) + ' m² of roof' + (r.pieces ? ' &mdash; ' + r.pieces + ' pieces' : '') + '</div><div class="sub">from ' + f(a.areaM2) + ' m² in plan at ' + esc(tf(r.angleDeg)) + '° (slope factor ' + esc(tf(r.slopeFactor)) + ')</div>';
      rows = [['Plan area' + (a.overhangM ? ' (with overhang)' : ''), f(a.areaM2) + ' m² (' + f(a.areaM2 / 0.09290304) + ' ft²)'], ['Slope', esc(r.slopeText) + ' = ' + f(r.angleDeg) + '°'], ['Slope factor 1 ÷ cos θ', f(r.slopeFactor)], ['Roof surface', f(r.surfaceM2) + ' m² (' + f(r.surfaceM2 / 0.09290304) + ' ft²)']]; if (r.pieces) rows.push(['Pieces before wastage', f(r.piecesRaw)], ['Pieces with wastage', String(r.pieces)]); if (r.cost !== undefined) rows.push(['Cost', f(r.cost)]);
      steps = r.steps; msg.textContent = (a.warnings || []).concat(r.warnings).join(' ');
    } else {
      if ($('pl-t').value.trim() === '') return clear('Enter the thickness.');
      r = M.volume({ areaM2: a.areaM2, thickness: $('pl-t').value, tUnit: $('pl-tu').value, wastage: $('pl-w').value, price: $('pl-price').value }); if (!r.ok) return clear(r.error, true); title = 'Material volume';
      h = '<div class="big">' + f(r.volumeWithWasteM3) + ' m³</div><div class="sub">for ' + f(a.areaM2) + ' m² at ' + f(r.thicknessM * 1000) + ' mm thick' + (r.wastagePct ? ', including ' + esc(tf(r.wastagePct)) + '% wastage' : '') + '</div>';
      rows = [['Surface area', f(a.areaM2) + ' m²'], ['Thickness', f(r.thicknessM * 1000) + ' mm'], ['Volume without wastage', f(r.volumeM3) + ' m³'], ['Volume with wastage', f(r.volumeWithWasteM3) + ' m³'], ['In cubic feet', f(r.volumeWithWasteM3 / M.VUN.ft3) + ' ft³'], ['In cubic yards', f(r.volumeWithWasteM3 / M.VUN.yd3) + ' yd³'], ['In litres', f(r.volumeWithWasteM3 * 1000) + ' L']]; if (r.cost !== undefined) rows.push(['Cost', f(r.cost)]);
      if (a.walls) rows.unshift(['Walls', f(a.walls.grossWallsM2) + ' m²'], ['Openings deducted', '\u2212' + f(a.walls.openingsM2) + ' m²']); steps = r.steps; msg.textContent = (a.warnings || []).join(' ');
    }
    msg.className = msg.textContent ? 'msg' : 'msg hint';
    out.innerHTML = '<section class="card res" aria-label="Result"><div class="sub">' + esc(title) + '</div>' + h + '<h3>Quantities</h3><div class="tw" tabindex="0" role="region" aria-label="Scrollable table: quantities"><table><tbody>' + rows.map(function (x) { return '<tr><td>' + esc(x[0]) + '</td><td class="r">' + (/&/.test(x[1]) ? x[1] : esc(x[1])) + '</td></tr>'; }).join('') + '</tbody></table></div><p class="note">An estimate from the figures you entered. Check coverage, sheet sizes and wastage with your supplier before you buy.</p></section>';
    $('m-work').innerHTML = '<ol class="steps">' + steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>'; $('m-work-card').hidden = false; st.last = { title: title, rows: rows, steps: steps, tab: tab, source: a.text || '' }; setActions(true);
  }
  function setActions(on) { ['m-copy', 'm-csv'].forEach(function (id) { $(id).disabled = !on; }); }
  function plain() { var s = st.last, L = ['Elecmetric Surface Coverage & Material Calculator: ' + s.title]; s.rows.forEach(function (r) { L.push('  ' + r[0] + ': ' + String(r[1]).replace(/&mdash;/g, '-')); }); L.push('Estimate only. Check coverage and wastage with your supplier.'); return L.join('\n'); }
  function csv() { var s = st.last, q = function (x) { x = String(x); return /[",\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; }, L = ['Item,Value']; s.rows.forEach(function (r) { L.push(q(r[0]) + ',' + q(r[1])); }); return L.join('\r\n') + '\r\n'; }
  function flash(t) { var n = $('m-note'); n.textContent = t; setTimeout(function () { if (n.textContent === t) n.textContent = ''; }, 2500); }
  var SAMPLES = {
    paint: function () { $('pa-k').value = 'walls'; $('pa-k').dispatchEvent(new Event('change')); $('pa-wl').value = '5'; $('pa-ww').value = '4'; $('pa-wh').value = '3'; $('pa-wc').checked = true; st.openings.pa = [{ name: 'Door', w: '1', h: '2.1', count: '1' }, { name: 'Window', w: '1.5', h: '1.2', count: '2' }]; renderOps('pa'); $('pa-coats').value = '2'; $('pa-cov').value = '10'; $('pa-can').value = '4'; },
    tiles: function () { $('ti-k').value = 'area'; $('ti-k').dispatchEvent(new Event('change')); $('ti-av').value = '40'; $('ti-au').value = 'm2'; $('ti-tl').value = '500'; $('ti-tw').value = '500'; $('ti-tu').value = 'mm'; $('ti-w').value = '10'; $('ti-bm').value = 'count'; $('ti-bv').value = '8'; },
    roof: function () { $('ro-k').value = 'plan'; $('ro-k').dispatchEvent(new Event('change')); $('ro-bl').value = '10'; $('ro-bw').value = '8'; $('ro-bo').value = '0.5'; $('ro-sk').value = 'deg'; $('ro-sv').value = '30'; $('ro-pc').value = '1.5'; $('ro-w').value = '10'; },
    plaster: function () { $('pl-k').value = 'rect'; $('pl-k').dispatchEvent(new Event('change')); $('pl-rl').value = '10'; $('pl-rw').value = '4'; $('pl-t').value = '150'; $('pl-tu').value = 'mm'; $('pl-w').value = '5'; }
  };
  function setTab(t) { st.tab = t; ['paint', 'tiles', 'roof', 'plaster'].forEach(function (k) { $('m-p-' + k).hidden = k !== t; var b = document.querySelector('[data-tab="' + k + '"]'); b.setAttribute('aria-pressed', k === t ? 'true' : 'false'); b.classList.toggle('on', k === t); }); run(); }
  function init() {
    buildPanels(); renderOps('pa'); renderOps('pl');
    Array.prototype.forEach.call(document.querySelectorAll('[data-tab]'), function (b) { b.addEventListener('click', function () { setTab(b.getAttribute('data-tab')); }); });
    $('m-dec').addEventListener('change', run);
    $('m-sample').addEventListener('click', function () { SAMPLES[st.tab](); run(); });
    $('m-reset').addEventListener('click', function () { Array.prototype.forEach.call(document.querySelectorAll('#m-panels input[type="text"], #m-panels input:not([type])'), function (i) { i.value = ''; }); ['pa-w', 'ti-w', 'ro-w'].forEach(function (id) { $(id).value = '10'; }); $('pl-w').value = '5'; $('pa-coats').value = '2'; st.openings.pa = []; st.openings.pl = []; renderOps('pa'); renderOps('pl'); run(); });
    $('m-copy').addEventListener('click', function () { var t = plain(); if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { flash('Result copied.'); }, function () { flash('Copy failed.'); }); else flash('Copy is not available in this browser.'); });
    $('m-csv').addEventListener('click', function () { try { var b = new Blob([csv()], { type: 'text/csv;charset=utf-8' }), u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = 'elecmetric-material-estimate.csv'; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(u); }, 500); flash('CSV downloaded.'); } catch (e) { flash('Download is not available in this browser.'); } });
    setTab('paint');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
