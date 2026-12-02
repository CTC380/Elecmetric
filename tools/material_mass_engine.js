/* Elecmetric - Material Volume, Mass & Density Engine (Volume & Capacity Calculator, Mode 06). UMD: window.MaterialMass or require().
   Core relation  m = rho * V.  Everything is converted to SI (kg, m³, kg/m³), solved, then converted back.
   Material densities are TYPICAL / ILLUSTRATIVE reference values: real grades, alloys, moisture, porosity and temperature change them. */
(function (r, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else r.MaterialMass = f(); })(this, function () {
  'use strict';
  var VOL = { 'm³': 1, 'L': 0.001, 'mL': 1e-6, 'cm³': 1e-6, 'mm³': 1e-9, 'ft³': 0.028316846592, 'in³': 1.6387064e-5, 'yd³': 0.764554857984, 'US gal': 0.003785411784, 'Imp gal': 0.00454609 };
  var MASS = { 'kg': 1, 'g': 0.001, 'mg': 1e-6, 'tonne (t)': 1000, 'lb': 0.45359237, 'oz': 0.028349523125, 'short ton (US)': 907.18474, 'long ton (UK)': 1016.0469088 };
  var DEN = { 'kg/m³': 1, 'g/cm³': 1000, 'g/mL': 1000, 'kg/L': 1000, 't/m³': 1000, 'lb/ft³': MASS.lb / VOL['ft³'], 'lb/in³': MASS.lb / VOL['in³'], 'lb/US gal': MASS.lb / VOL['US gal'], 'lb/Imp gal': MASS.lb / VOL['Imp gal'] };
  var M = [
    ['water', 'Water (fresh, about 4–20 °C)', 'Liquids', 1000, 'Slightly lower when hot'], ['seawater', 'Seawater', 'Liquids', 1025, 'Varies with salinity and temperature'],
    ['diesel', 'Diesel fuel', 'Liquids', 832, 'Typical; grade dependent'], ['petrol', 'Petrol / gasoline', 'Liquids', 740, 'Typical; grade dependent'], ['oil', 'Engine / lubricating oil', 'Liquids', 880, 'Typical'], ['tfoil', 'Transformer oil (mineral)', 'Liquids', 870, 'Typical at 20 °C'],
    ['aluminium', 'Aluminium', 'Metals', 2700, 'Pure; alloys about 2640–2810'], ['copper', 'Copper', 'Metals', 8960, 'Approximately'], ['steel', 'Steel (carbon / mild)', 'Metals', 7850, 'Approximately'], ['stainless', 'Stainless steel (304)', 'Metals', 8000, 'Grade dependent, about 7700–8000'],
    ['sisteel', 'Silicon steel (transformer lamination)', 'Metals', 7650, 'Typical; stacking factor not included'], ['brass', 'Brass', 'Metals', 8500, 'Alloy dependent, about 8400–8700'], ['bronze', 'Bronze', 'Metals', 8800, 'Alloy dependent'], ['castiron', 'Cast iron (grey)', 'Metals', 7200, 'About 6800–7400'],
    ['lead', 'Lead', 'Metals', 11340, ''], ['zinc', 'Zinc', 'Metals', 7140, ''], ['nickel', 'Nickel', 'Metals', 8908, ''], ['titanium', 'Titanium', 'Metals', 4506, 'Pure; alloys slightly higher'], ['tin', 'Tin', 'Metals', 7310, ''],
    ['concrete', 'Concrete (plain)', 'Construction', 2400, 'Approximately'], ['rcc', 'Reinforced concrete', 'Construction', 2500, 'Depends on reinforcement'], ['brick', 'Brick (common)', 'Construction', 1900, 'About 1600–2000'], ['glass', 'Glass (soda-lime)', 'Construction', 2500, ''],
    ['sand', 'Sand (dry, loose, bulk)', 'Bulk', 1600, 'BULK density, not solid grain density'], ['gravel', 'Gravel (bulk)', 'Bulk', 1700, 'BULK density; varies with size and moisture'], ['soil', 'Soil (dry, bulk)', 'Bulk', 1500, 'BULK density; varies widely'],
    ['pvc', 'PVC (rigid)', 'Plastics', 1400, 'About 1300–1450'], ['hdpe', 'HDPE', 'Plastics', 950, ''], ['pp', 'Polypropylene', 'Plastics', 905, ''], ['acrylic', 'Acrylic (PMMA)', 'Plastics', 1180, ''], ['xlpe', 'XLPE insulation', 'Plastics', 930, 'Typical'], ['rubber', 'Rubber (natural)', 'Plastics', 1100, 'Compound dependent'],
    ['pine', 'Softwood (pine, air dry)', 'Wood', 500, 'Moisture and species dependent'], ['oak', 'Hardwood (oak, air dry)', 'Wood', 750, 'Moisture and species dependent'],
    ['ice', 'Ice', 'Other', 917, 'At 0 °C'], ['air', 'Air (20 °C, sea level)', 'Other', 1.204, 'Depends on temperature and pressure']
  ].map(function (x) { return { id: x[0], name: x[1], cat: x[2], rho: x[3], note: x[4] }; });
  function conv(table, si) { var o = {}; Object.keys(table).forEach(function (k) { o[k] = si / table[k]; }); return o; }
  function pos(x, label) { return (typeof x === 'number' && isFinite(x) && x > 0) ? '' : label + ' must be a number greater than zero.'; }
  function n(x) { return String(+x.toPrecision(10)); }
  function material(id) { for (var i = 0; i < M.length; i++) if (M[i].id === id) return M[i]; return null; }
  /* solve(mode, a): mode 'mass' {volume,volUnit,density,denUnit}; 'density' {mass,massUnit,volume,volUnit}; 'volume' {mass,massUnit,density,denUnit} */
  function solve(mode, a) {
    var e = '', m, v, d, steps, formula;
    function U(t, u) { return t[u] ? '' : 'Unknown unit ' + u + '.'; }
    if (mode === 'mass') { e = U(VOL, a.volUnit) || U(DEN, a.denUnit) || pos(a.volume, 'Volume') || pos(a.density, 'Density'); if (e) return { ok: false, error: e }; v = a.volume * VOL[a.volUnit]; d = a.density * DEN[a.denUnit]; m = d * v; formula = 'm = ρ × V'; steps = ['V = ' + n(a.volume) + ' ' + a.volUnit + ' = ' + n(v) + ' m³', 'ρ = ' + n(a.density) + ' ' + a.denUnit + ' = ' + n(d) + ' kg/m³', 'm = ρ V = ' + n(d) + ' × ' + n(v) + ' = ' + n(m) + ' kg']; }
    else if (mode === 'density') { e = U(MASS, a.massUnit) || U(VOL, a.volUnit) || pos(a.mass, 'Mass') || pos(a.volume, 'Volume'); if (e) return { ok: false, error: e }; m = a.mass * MASS[a.massUnit]; v = a.volume * VOL[a.volUnit]; d = m / v; formula = 'ρ = m / V'; steps = ['m = ' + n(a.mass) + ' ' + a.massUnit + ' = ' + n(m) + ' kg', 'V = ' + n(a.volume) + ' ' + a.volUnit + ' = ' + n(v) + ' m³', 'ρ = m / V = ' + n(m) + ' / ' + n(v) + ' = ' + n(d) + ' kg/m³']; }
    else if (mode === 'volume') { e = U(MASS, a.massUnit) || U(DEN, a.denUnit) || pos(a.mass, 'Mass') || pos(a.density, 'Density'); if (e) return { ok: false, error: e }; m = a.mass * MASS[a.massUnit]; d = a.density * DEN[a.denUnit]; v = m / d; formula = 'V = m / ρ'; steps = ['m = ' + n(a.mass) + ' ' + a.massUnit + ' = ' + n(m) + ' kg', 'ρ = ' + n(a.density) + ' ' + a.denUnit + ' = ' + n(d) + ' kg/m³', 'V = m / ρ = ' + n(m) + ' / ' + n(d) + ' = ' + n(v) + ' m³']; }
    else return { ok: false, error: 'Unknown mode.' };
    var rel = d >= 1000 ? 'denser than water (sinks in water)' : 'less dense than water (floats on water)';
    return { ok: true, mode: mode, mass: m, volume: v, density: d, massConv: conv(MASS, m), volConv: conv(VOL, v), denConv: conv(DEN, d), specificGravity: d / 1000, waterNote: rel, formula: formula, steps: steps };
  }
  /* report(lines, allowancePct): lines [{name, density(kg/m³), volume, volUnit, qty}] */
  function report(lines, allowance) {
    allowance = allowance == null ? 0 : allowance; if (typeof allowance !== 'number' || !isFinite(allowance) || allowance < 0 || allowance > 100) return { ok: false, error: 'Allowance must be between 0 and 100 %.' };
    if (!lines || !lines.length) return { ok: false, error: 'Add at least one line.' }; if (lines.length > 50) return { ok: false, error: 'At most 50 lines.' };
    var rows = [], tv = 0, tm = 0;
    for (var i = 0; i < lines.length; i++) { var l = lines[i], q = l.qty == null ? 1 : l.qty, nm = 'Line ' + (i + 1) + ': '; if (!VOL[l.volUnit]) return { ok: false, error: nm + 'unknown volume unit.' };
      var e = pos(l.volume, nm + 'volume') || pos(l.density, nm + 'density'); if (e) return { ok: false, error: e }; if (typeof q !== 'number' || !isFinite(q) || q <= 0 || Math.floor(q) !== q) return { ok: false, error: nm + 'quantity must be a whole number of at least 1.' };
      var v = l.volume * VOL[l.volUnit] * q, m = v * l.density; rows.push({ name: l.name || ('Line ' + (i + 1)), qty: q, unitVolume: l.volume * VOL[l.volUnit], volume: v, density: l.density, mass: m }); tv += v; tm += m; }
    var k = 1 + allowance / 100; return { ok: true, rows: rows, totalVolume: tv, totalMass: tm, allowance: allowance, orderVolume: tv * k, orderMass: tm * k, volConv: conv(VOL, tv * k), massConv: conv(MASS, tm * k), netMassConv: conv(MASS, tm) };
  }
  return { VOL: VOL, MASS: MASS, DEN: DEN, MATERIALS: M, material: material, solve: solve, report: report };
});
