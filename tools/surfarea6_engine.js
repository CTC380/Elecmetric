/* Elecmetric Surface Area Calculator, Mode 06: Surface Coating & Material Calculator. Engine on top of tools/surfarea_engine.js (SURF) for units, parsing and the shapes.
   Two steps, kept apart because they answer different questions:
     1. THE AREA TO TREAT: one or more lines (a flat panel, a cylinder or pipe, a box, a sphere, a cone, a hemisphere or a plain area), each with its own quantity and the faces that are to be treated,
        less any area not to be treated. Every line is worked out by the Mode 01 solid engine and brought to square metres.
     2. THE MATERIAL: from that area, with the manufacturer's rate, not a built-in one.
          liquid coating (paint, protective coating):   Q = A x N / C, then / efficiency, then x (1 + wastage)
          powder coating:                                same, with C in area per mass, or from film thickness and powder density
          sheet or roll material (film, wrap, insulation, sheet metal, packaging):   area = A x layers x (1 + allowance), then whole rolls or sheets
   The coverage C is always an input. Real consumption also depends on surface roughness, film thickness, application method and losses; the calculator does not guess them. */
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(require('./surfarea_engine.js')); else root.SURF6 = factory(root.SURF); })(typeof self !== 'undefined' ? self : this, function (S) {
  'use strict';
  var PI = Math.PI, f = S.fmt;
  var L_PER_GAL = 3.785411784, KG_PER_LB = 0.45359237;
  var AREA_IN = { m2: 1, cm2: 1e-4, mm2: 1e-6, ft2: 0.3048 * 0.3048, in2: 0.0254 * 0.0254, yd2: 0.9144 * 0.9144 };
  var AREA_IN_NAMES = { m2: 'Square metres (m\u00b2)', cm2: 'Square centimetres (cm\u00b2)', mm2: 'Square millimetres (mm\u00b2)', ft2: 'Square feet (ft\u00b2)', in2: 'Square inches (in\u00b2)', yd2: 'Square yards (yd\u00b2)' };
  var AREA_IN_SYM = { m2: 'm\u00b2', cm2: 'cm\u00b2', mm2: 'mm\u00b2', ft2: 'ft\u00b2', in2: 'in\u00b2', yd2: 'yd\u00b2' };
  var COV = { /* coverage units: area per quantity; base = square metres per litre or per kilogram */
    'm2/L': { name: 'm\u00b2 per litre', kind: 'liquid', area: 1, qty: 'L', per: 1 }, 'ft2/L': { name: 'ft\u00b2 per litre', kind: 'liquid', area: 0.3048 * 0.3048, qty: 'L', per: 1 },
    'm2/gal': { name: 'm\u00b2 per US gallon', kind: 'liquid', area: 1, qty: 'gal', per: L_PER_GAL }, 'ft2/gal': { name: 'ft\u00b2 per US gallon', kind: 'liquid', area: 0.3048 * 0.3048, qty: 'gal', per: L_PER_GAL },
    'm2/kg': { name: 'm\u00b2 per kilogram', kind: 'powder', area: 1, qty: 'kg', per: 1 }, 'ft2/kg': { name: 'ft\u00b2 per kilogram', kind: 'powder', area: 0.3048 * 0.3048, qty: 'kg', per: 1 },
    'm2/lb': { name: 'm\u00b2 per pound', kind: 'powder', area: 1, qty: 'lb', per: KG_PER_LB }, 'ft2/lb': { name: 'ft\u00b2 per pound', kind: 'powder', area: 0.3048 * 0.3048, qty: 'lb', per: KG_PER_LB }
  };
  var QTY_NAME = { L: 'litres', gal: 'US gallons', kg: 'kilograms', lb: 'pounds' };
  var QTY_SYM = { L: 'L', gal: 'US gal', kg: 'kg', lb: 'lb' };
  var APPS = [
    { id: 'paint', name: 'Paint', kind: 'liquid', note: 'Liquid paint: quantity in litres or gallons from the coverage rate on the data sheet.', surf: 'the area to be painted' },
    { id: 'protective', name: 'Protective coating', kind: 'liquid', note: 'Primers, epoxies, anti-corrosion and other liquid coatings.', surf: 'the area to be coated' },
    { id: 'powder', name: 'Powder coating', kind: 'powder', note: 'Powder: quantity by mass. Use the supplier\u2019s coverage, or the film thickness and powder density.', surf: 'the area to be powder coated' },
    { id: 'film', name: 'Adhesive film', kind: 'sheet', note: 'Film, vinyl and tape in rolls or sheets of a stated size.', surf: 'the area to be covered' },
    { id: 'insulation', name: 'Thermal insulation', kind: 'sheet', note: 'Insulation in rolls, boards or sheets. Layers multiply the area.', surf: 'the area needing insulation' },
    { id: 'wrap', name: 'Surface wrapping', kind: 'sheet', note: 'Wrap, tape, shrink sleeve and similar. Overlap is an allowance on the area.', surf: 'the area to be wrapped' },
    { id: 'sheet', name: 'Metal sheet covering', kind: 'sheet', note: 'Cladding and sheet metal in sheets of a stated size.', surf: 'the area to be covered' },
    { id: 'packaging', name: 'Packaging material', kind: 'sheet', note: 'Board, film and wrap to enclose an object.', surf: 'the area to be wrapped' }
  ];
  var APB = {}; APPS.forEach(function (a) { APB[a.id] = a; });
  var LINES = [
    { id: 'area', name: 'Area (known)', fields: [{ k: 'a', label: 'Area', kind: 'area' }] },
    { id: 'panel', name: 'Flat panel or plate', fields: [{ k: 'l', label: 'Length l', kind: 'len' }, { k: 'w', label: 'Width w', kind: 'len' }], opt: { k: 'sides', label: 'Sides treated', ch: [['1', 'One side'], ['2', 'Both sides']], def: '1' } },
    { id: 'cyl', name: 'Cylinder, pipe or round tank', fields: [{ k: 'r', label: 'Outside radius r', kind: 'len' }, { k: 'h', label: 'Length or height h', kind: 'len' }], opt: { k: 'faces', label: 'Surfaces treated', ch: [['curved', 'Curved surface only'], ['curved1', 'Curved surface and one end'], ['curved2', 'Curved surface and both ends'], ['ends', 'Both ends only']], def: 'curved' } },
    { id: 'box', name: 'Rectangular box or enclosure', fields: [{ k: 'l', label: 'Length l', kind: 'len' }, { k: 'w', label: 'Width w', kind: 'len' }, { k: 'h', label: 'Height h', kind: 'len' }], opt: { k: 'faces', label: 'Faces treated', ch: [['all', 'All six faces'], ['nobottom', 'Five faces (not the bottom)'], ['walls', 'Four walls only'], ['topbottom', 'Top and bottom only']], def: 'all' } },
    { id: 'sphere', name: 'Sphere', fields: [{ k: 'r', label: 'Radius r', kind: 'len' }] },
    { id: 'cone', name: 'Cone', fields: [{ k: 'r', label: 'Base radius r', kind: 'len' }, { k: 'h', label: 'Height h', kind: 'len' }], opt: { k: 'faces', label: 'Surfaces treated', ch: [['lateral', 'Sloping surface only'], ['total', 'Sloping surface and base']], def: 'lateral' } },
    { id: 'hemi', name: 'Hemisphere', fields: [{ k: 'r', label: 'Radius r', kind: 'len' }], opt: { k: 'faces', label: 'Surfaces treated', ch: [['curved', 'Curved surface only'], ['total', 'Curved surface and flat base']], def: 'curved' } }
  ];
  var LB = {}; LINES.forEach(function (l) { LB[l.id] = l; });
  var MAXLINES = 8;
  function num(x) { return S.parse(x); }
  function posNum(raw, name, errs) { if (raw === undefined || String(raw).trim() === '') { errs.push(name + ' is required.'); return NaN; } var x = num(raw); if (!isFinite(x)) { errs.push(name + ' must be a number.'); return NaN; } if (x <= 0) { errs.push(name + ' must be greater than 0.'); return NaN; } return x; }
  function optNum(raw, def) { return raw === undefined || String(raw).trim() === '' ? def : num(raw); }

  /* one line to square metres. line: { type, unit (length) or areaUnit, values, opt, qty } */
  function lineArea(line, n, errs) {
    var t = LB[line.type], tag = 'Line ' + n + ' (' + (t ? t.name.toLowerCase() : '?') + '): '; if (!t) { errs.push('Line ' + n + ': unknown type.'); return NaN; }
    var qty = optNum(line.qty, 1); if (!(isFinite(qty) && qty >= 1 && qty === Math.floor(qty) && qty <= 100000)) { errs.push(tag + 'the number of identical items must be a whole number from 1 to 100000.'); return NaN; }
    var v = {}, k, e0 = errs.length; t.fields.forEach(function (fd) { v[fd.k] = posNum((line.values || {})[fd.k], tag + fd.label, errs); }); if (errs.length > e0) return NaN;
    var opt = line.opt === undefined ? (t.opt ? t.opt.def : '') : line.opt; if (t.opt && !t.opt.ch.some(function (c) { return c[0] === opt; })) opt = t.opt.def;
    var m2 = function (id, vv) { var r = S.compute(id, vv, { unit: line.unit || 'cm', outUnit: 'm2' }); if (!r.ok) { errs.push(tag + r.error); return NaN; } return r; }, a;
    if (t.id === 'area') { var au = line.areaUnit || 'm2'; if (!AREA_IN[au]) { errs.push(tag + 'unknown area unit.'); return NaN; } a = v.a * AREA_IN[au]; }
    else if (t.id === 'panel') { var r0 = m2('rectangular-prism', { l: v.l, w: v.w, h: 1 }); if (typeof r0 === 'number') return NaN; a = r0.parts[0].each * (opt === '2' ? 2 : 1); }
    else if (t.id === 'cyl') { var rc = m2('cylinder', { r: v.r, h: v.h }); if (typeof rc === 'number') return NaN; var cu = rc.parts[0].area, bs = rc.parts[1].each; a = opt === 'curved' ? cu : opt === 'curved1' ? cu + bs : opt === 'curved2' ? cu + 2 * bs : 2 * bs; }
    else if (t.id === 'box') { var rb = m2('rectangular-prism', v); if (typeof rb === 'number') return NaN; var lw = rb.parts[0].each, walls = rb.parts[1].area + rb.parts[2].area; a = opt === 'all' ? rb.total : opt === 'nobottom' ? rb.total - lw : opt === 'walls' ? walls : 2 * lw; }
    else if (t.id === 'sphere') { var rs = m2('sphere', v); if (typeof rs === 'number') return NaN; a = rs.total; }
    else if (t.id === 'cone') { var rn = m2('cone', v); if (typeof rn === 'number') return NaN; a = opt === 'lateral' ? rn.values.lateral : rn.total; }
    else { var rh = m2('hemisphere', v); if (typeof rh === 'number') return NaN; a = opt === 'curved' ? rh.values.curved : rh.total; }
    return { each: a, qty: qty, area: a * qty, opt: opt };
  }

  /* compute(cfg): { lines:[...], deduct:{value, unit}, app, p:{...} } */
  function compute(cfg) {
    var errs = [], app = APB[cfg.app]; if (!app) return { ok: false, error: 'Unknown application.' }; var p = cfg.p || {}, lines = cfg.lines || [];
    if (!lines.length) return { ok: false, error: 'Add at least one surface.' }; if (lines.length > MAXLINES) return { ok: false, error: 'Up to ' + MAXLINES + ' lines are supported.' };
    var out = [], gross = 0, i; for (i = 0; i < lines.length; i++) { var la = lineArea(lines[i], i + 1, errs); if (errs.length) return { ok: false, error: errs[0] }; out.push(la); gross += la.area; }
    var ded = 0; if (cfg.deduct && String(cfg.deduct.value === undefined ? '' : cfg.deduct.value).trim() !== '') { var dv = num(cfg.deduct.value); if (!isFinite(dv) || dv < 0) return { ok: false, error: 'The area not to be treated must be a number, 0 or greater.' }; var du = cfg.deduct.unit || 'm2'; if (!AREA_IN[du]) return { ok: false, error: 'Unknown unit for the area not to be treated.' }; ded = dv * AREA_IN[du]; }
    var A = gross - ded; if (!(A > 0)) return { ok: false, error: 'The area not to be treated is as large as the whole surface. Nothing is left to treat.' };
    var res = { ok: true, app: app.id, kind: app.kind, lines: out, gross: gross, deduct: ded, area: A, steps: [], notes: [] }, st = res.steps;
    var a2 = function (x) { return S.fixed(x, 4) + ' m\u00b2'; };
    st.push('Area to treat: ' + out.map(function (l, q) { return 'line ' + (q + 1) + ' ' + a2(l.each) + (l.qty > 1 ? ' \u00d7 ' + l.qty + ' = ' + a2(l.area) : ''); }).join(', ') + ' \u2192 ' + a2(gross) + (ded ? '; less ' + a2(ded) + ' not treated = ' + a2(A) : '') + '.');
    var waste = optNum(p.waste, 0); if (!(isFinite(waste) && waste >= 0 && waste <= 1000)) return { ok: false, error: 'The wastage must be a number from 0 to 1000 percent.' };
    if (app.kind === 'sheet') {
      var layers = optNum(p.layers, 1); if (!(isFinite(layers) && layers >= 1 && layers === Math.floor(layers) && layers <= 100)) return { ok: false, error: 'The number of layers must be a whole number from 1 to 100.' };
      var need = A * layers * (1 + waste / 100); res.areaNeeded = need; st.push('Material area = ' + a2(A) + ' \u00d7 ' + layers + (layers > 1 ? ' layers' : ' layer') + ' \u00d7 (1 + ' + f(waste) + '% allowance for overlap, trim and waste) = ' + a2(need) + '.');
      var pu = p.pieceUnit || 'm'; if (p.pieceW !== undefined && String(p.pieceW).trim() !== '' || p.pieceL !== undefined && String(p.pieceL).trim() !== '') { if (!S.LEN[pu]) return { ok: false, error: 'Unknown unit for the roll or sheet size.' }; var pw = posNum(p.pieceW, 'Roll or sheet width', errs), pl = posNum(p.pieceL, 'Roll or sheet length', errs); if (errs.length) return { ok: false, error: errs[0] }; var pa = pw * pl * S.LEN[pu] * S.LEN[pu]; res.pieceArea = pa; res.pieces = Math.ceil(need / pa - 1e-9); res.pieceTheory = need / pa; st.push('One roll or sheet: ' + f(pw) + ' \u00d7 ' + f(pl) + ' ' + S.LEN_SYM[pu] + ' = ' + a2(pa) + '. Needed: ' + S.fixed(need / pa, 4) + ', so ' + res.pieces + ' whole ' + (res.pieces === 1 ? 'piece' : 'pieces') + '.'); res.notes.push('Whole rolls or sheets are counted from area alone. Awkward cutting layouts can need more.'); if (p.price !== undefined && String(p.price).trim() !== '') { var pr = num(p.price); if (!isFinite(pr) || pr < 0) return { ok: false, error: 'The price must be a number, 0 or greater.' }; res.cost = res.pieces * pr; st.push('Cost: ' + res.pieces + ' \u00d7 ' + f(pr) + ' = ' + f(res.cost) + '.'); } }
      res.qtyLabel = 'Material area'; return res;
    }
    /* liquid or powder */
    var eff = optNum(p.eff, 100); if (!(isFinite(eff) && eff > 0 && eff <= 100)) return { ok: false, error: 'The application efficiency must be a number above 0 and up to 100 percent.' };
    var coats = optNum(p.coats, 1); if (!(isFinite(coats) && coats >= 1 && coats === Math.floor(coats) && coats <= 50)) return { ok: false, error: 'The number of coats must be a whole number from 1 to 50.' };
    var covUnit = p.covUnit || (app.kind === 'liquid' ? 'm2/L' : 'm2/kg'), cu = COV[covUnit]; if (!cu || cu.kind !== app.kind) return { ok: false, error: 'Choose a coverage unit that suits ' + app.kind + ' material.' };
    var C, covBase, method = p.method === 'film' ? 'film' : 'rate'; /* covBase: square metres per litre or per kilogram, per coat */
    if (method === 'rate') { C = posNum(p.cov, 'Coverage', errs); if (errs.length) return { ok: false, error: errs[0] }; covBase = C * cu.area / cu.per; st.push('Coverage (from the data sheet): ' + f(C) + ' ' + cu.name + ' per coat' + (cu.per !== 1 ? ' = ' + f(covBase) + ' m\u00b2 per ' + (app.kind === 'liquid' ? 'litre' : 'kilogram') : '') + '.'); }
    else if (app.kind === 'liquid') { var vs = posNum(p.vs, 'Volume solids', errs), dft = posNum(p.dft, 'Dry film thickness', errs); if (errs.length) return { ok: false, error: errs[0] }; if (vs > 100) return { ok: false, error: 'Volume solids must be 100% or less.' }; covBase = 10 * vs / dft; res.theoCov = covBase; st.push('Theoretical coverage = 10 \u00d7 volume solids % \u00f7 dry film thickness (\u00b5m) = 10 \u00d7 ' + f(vs) + ' \u00f7 ' + f(dft) + ' = ' + f(covBase) + ' m\u00b2 per litre per coat.'); }
    else { var tt = posNum(p.dft, 'Film thickness', errs), rho = posNum(p.density, 'Powder density', errs); if (errs.length) return { ok: false, error: errs[0] }; covBase = 1000 / (tt * rho); res.theoCov = covBase; st.push('Coverage from the film: 1 m\u00b2 at ' + f(tt) + ' \u00b5m and ' + f(rho) + ' g/cm\u00b3 needs ' + f(tt * rho) + ' g, so ' + f(covBase) + ' m\u00b2 per kilogram per coat.'); }
    var base = A * coats / covBase, afterEff = base / (eff / 100), qBase = afterEff * (1 + waste / 100), unitOut = p.qtyUnit && ((app.kind === 'liquid' && (p.qtyUnit === 'L' || p.qtyUnit === 'gal')) || (app.kind === 'powder' && (p.qtyUnit === 'kg' || p.qtyUnit === 'lb'))) ? p.qtyUnit : cu.qty, per = { L: 1, gal: L_PER_GAL, kg: 1, lb: KG_PER_LB }[unitOut];
    res.covBase = covBase; res.coats = coats; res.eff = eff; res.waste = waste; res.method = method; res.baseUnit = app.kind === 'liquid' ? 'L' : 'kg'; res.qtyUnit = unitOut;
    res.theoretical = base / per; res.afterEfficiency = afterEff / per; res.quantity = qBase / per; res.quantityBase = qBase;
    st.push('Quantity for ' + coats + (coats > 1 ? ' coats' : ' coat') + ' = area \u00d7 coats \u00f7 coverage = ' + f(A) + ' \u00d7 ' + coats + ' \u00f7 ' + f(covBase) + ' = ' + S.fixed(base, 4) + ' ' + res.baseUnit + '.');
    if (eff < 100) st.push('Application efficiency ' + f(eff) + '%: ' + S.fixed(base, 4) + ' \u00f7 ' + f(eff / 100) + ' = ' + S.fixed(afterEff, 4) + ' ' + res.baseUnit + '.');
    if (waste > 0) st.push('Wastage ' + f(waste) + '%: \u00d7 ' + f(1 + waste / 100) + ' = ' + S.fixed(qBase, 4) + ' ' + res.baseUnit + '.');
    if (unitOut !== res.baseUnit) st.push('Converted to ' + QTY_NAME[unitOut] + ': ' + S.fixed(qBase / per, 4) + '.');
    if (p.pack !== undefined && String(p.pack).trim() !== '') { var pk = posNum(p.pack, 'Container size', errs); if (errs.length) return { ok: false, error: errs[0] }; res.packs = Math.ceil(res.quantity / pk - 1e-9); res.pack = pk; st.push('Containers of ' + f(pk) + ' ' + QTY_SYM[unitOut] + ': ' + S.fixed(res.quantity / pk, 4) + ' \u2192 ' + res.packs + ' whole ' + (res.packs === 1 ? 'container' : 'containers') + '.'); if (p.price !== undefined && String(p.price).trim() !== '') { var pr2 = num(p.price); if (!isFinite(pr2) || pr2 < 0) return { ok: false, error: 'The price must be a number, 0 or greater.' }; res.cost = res.packs * pr2; st.push('Cost: ' + res.packs + ' \u00d7 ' + f(pr2) + ' = ' + f(res.cost) + '.'); } }
    res.notes.push('Coverage is the manufacturer\u2019s rate and is taken as entered. Surface roughness, film thickness, application method and losses all change real consumption.'); res.qtyLabel = 'Material required'; return res;
  }
  return { APPS: APPS, APB: APB, LINES: LINES, LB: LB, COV: COV, QTY_NAME: QTY_NAME, QTY_SYM: QTY_SYM, AREA_IN: AREA_IN, AREA_IN_NAMES: AREA_IN_NAMES, AREA_IN_SYM: AREA_IN_SYM, MAXLINES: MAXLINES, L_PER_GAL: L_PER_GAL, KG_PER_LB: KG_PER_LB, lineArea: lineArea, compute: compute };
});
