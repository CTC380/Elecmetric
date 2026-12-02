#!/usr/bin/env node
/* Unit factor register: one row per converter unit (every unit in Engine.CONV_UNITS), with its factor to the quantity's base unit, its status
   (exact, defined, computed, rounded), the kind of basis it rests on and the reference that defines it.
   Writes docs/UNIT_FACTOR_REGISTER.csv and docs/UNIT_FACTOR_REGISTER.md.   Usage: node tools/build_factor_register.js
   The factors and statuses come from engine.js. The basis and reference columns are written here, by hand, from the definition of each unit.
   The reviewer columns come from tools/factor_review.json. This file never fills in a qualification, date or outcome by itself: those are entered by the reviewer once the review has been done. */
const fs = require('fs'), path = require('path');
const E = require('../engine.js');
const REV = JSON.parse(fs.readFileSync(path.join(__dirname, 'factor_review.json'), 'utf8'));

const SI = 'BIPM SI Brochure, 9th edition (2019)';
const IEC13 = 'IEC 80000-13 (information science and technology)';
const NIST811 = 'NIST SP 811 (2008), Guide for the Use of the SI, Appendix B';
const HB44 = 'NIST Handbook 44, Appendix C (general tables of units)';
const IYP = 'International Yard and Pound Agreement (1959)';

/* rule: [dimension, [units], basis, reference]. Basis is one of: SI unit | SI prefix | SI-accepted non-SI | definition | convention | derived | CGS unit | pure number. */
const R = [];
const S = (d, us, basis, ref) => R.push([d, us, basis, ref]);
S('frequency', ['Hz'], 'SI unit', SI + ': hertz'); S('frequency', ['kHz', 'MHz', 'GHz', 'THz'], 'SI prefix', SI + ': prefixes'); S('frequency', ['rad/s'], 'derived', 'Angular frequency: 1 rad/s = 1/(2π) Hz');
S('voltage', ['V'], 'SI unit', SI + ': volt'); S('voltage', ['µV', 'mV', 'kV', 'MV', 'GV'], 'SI prefix', SI + ': prefixes');
S('current', ['A'], 'SI unit', SI + ': ampere'); S('current', ['nA', 'µA', 'mA', 'kA', 'MA'], 'SI prefix', SI + ': prefixes');
S('resistance', ['Ω'], 'SI unit', SI + ': ohm'); S('resistance', ['µΩ', 'mΩ', 'kΩ', 'MΩ', 'GΩ'], 'SI prefix', SI + ': prefixes');
S('capacitance', ['F'], 'SI unit', SI + ': farad'); S('capacitance', ['pF', 'nF', 'µF', 'mF'], 'SI prefix', SI + ': prefixes');
S('inductance', ['H'], 'SI unit', SI + ': henry'); S('inductance', ['nH', 'µH', 'mH'], 'SI prefix', SI + ': prefixes');
S('conductance', ['S'], 'SI unit', SI + ': siemens'); S('conductance', ['µS', 'mS', 'kS'], 'SI prefix', SI + ': prefixes');
S('apparent', ['VA'], 'definition', 'IEC 80000-6 (electromagnetism), IEEE Std 1459: apparent power, coherent unit volt-ampere'); S('apparent', ['kVA', 'MVA'], 'SI prefix', SI + ': prefixes applied to VA');
S('reactive', ['VAR'], 'definition', 'IEC 80000-6 (electromagnetism), IEEE Std 1459: reactive power, unit var'); S('reactive', ['kVAR', 'MVAR'], 'SI prefix', SI + ': prefixes applied to var');
S('power', ['W'], 'SI unit', SI + ': watt'); S('power', ['µW', 'mW', 'kW', 'MW', 'GW'], 'SI prefix', SI + ': prefixes');
S('power', ['HP', 'BHP'], 'definition', 'Mechanical horsepower: 550 ft·lbf/s (derived from ' + IYP + ' and standard gravity)'); S('power', ['PS'], 'definition', 'Metric horsepower: 75 kgf·m/s (DIN 66036)');
S('power', ['BTU/h'], 'definition', 'International Table BTU per hour; ' + NIST811); S('power', ['TR'], 'definition', 'Ton of refrigeration: 12,000 BTU(IT)/h');
S('charge', ['C'], 'SI unit', SI + ': coulomb (1 Ah = 3,600 C)'); S('charge', ['mC', 'kC'], 'SI prefix', SI + ': prefixes'); S('charge', ['Ah'], 'definition', '1 Ah = 1 A × 3,600 s'); S('charge', ['mAh', 'kAh'], 'SI prefix', SI + ': prefixes applied to Ah');
S('energy', ['J'], 'SI unit', SI + ': joule'); S('energy', ['µJ', 'mJ', 'kJ', 'MJ'], 'SI prefix', SI + ': prefixes'); S('energy', ['Wh'], 'definition', '1 Wh = 1 W × 3,600 s'); S('energy', ['kWh', 'MWh'], 'SI prefix', SI + ': prefixes applied to Wh');
S('energy', ['eV'], 'SI-accepted non-SI', SI + ': electronvolt, exact since the 2019 redefinition (e = 1.602176634e-19 C)'); S('energy', ['keV', 'MeV', 'GeV'], 'SI prefix', SI + ': prefixes applied to eV');
S('energy', ['cal', 'kcal'], 'convention', 'International Table calorie, 4.1868 J (5th International Conference on the Properties of Steam, 1956)'); S('energy', ['BTU'], 'convention', 'International Table BTU, 1,055.05585262 J; ' + NIST811);
S('length', ['m'], 'SI unit', SI + ': metre'); S('length', ['nm', 'µm', 'mm', 'cm', 'km'], 'SI prefix', SI + ': prefixes');
S('length', ['in', 'ft', 'yd', 'mi'], 'definition', IYP + ': 1 yd = 0.9144 m; 1 in = 1/36 yd; 1 ft = 1/3 yd; 1 statute mile = 5,280 ft'); S('length', ['mil'], 'definition', '1 mil = 0.001 in'); S('length', ['nmi'], 'definition', 'International nautical mile = 1,852 m exactly (1929 International Extraordinary Hydrographic Conference)');
S('area', ['m²'], 'SI unit', SI + ': square metre'); S('area', ['mm²', 'cm²', 'km²'], 'SI prefix', SI + ': prefixes squared'); S('area', ['ha'], 'SI-accepted non-SI', SI + ': hectare, 10⁴ m²');
S('area', ['in²', 'ft²', 'yd²', 'mi²'], 'derived', 'Square of the length unit; ' + IYP); S('area', ['acre'], 'definition', 'International acre: 43,560 ft² (not the US survey acre)');
S('area', ['cmil'], 'definition', 'Circular mil: area of a circle 1 mil (0.001 in) in diameter, π/4 mil²; ' + NIST811); S('area', ['kcmil'], 'definition', 'Kilocircular mil (MCM): 1,000 circular mils');
S('volume', ['m³'], 'SI unit', SI + ': cubic metre'); S('volume', ['L'], 'SI-accepted non-SI', SI + ': litre, 10⁻³ m³'); S('volume', ['mL', 'cm³'], 'SI prefix', SI + ': millilitre = 1 cm³');
S('volume', ['in³', 'ft³'], 'derived', 'Cube of the length unit; ' + IYP); S('volume', ['gal', 'qt', 'pt'], 'definition', 'US liquid gallon = 231 in³; quart = gallon/4, pint = gallon/8; ' + HB44);
S('volume', ['galUK', 'qtUK', 'ptUK'], 'definition', 'Imperial gallon = 4.54609 L exactly (UK Weights and Measures Act 1985); quart = gallon/4, pint = gallon/8');
S('mass', ['kg'], 'SI unit', SI + ': kilogram'); S('mass', ['µg', 'mg', 'g'], 'SI prefix', SI + ': prefixes (g = 10⁻³ kg)'); S('mass', ['t'], 'SI-accepted non-SI', SI + ': tonne, 1,000 kg');
S('mass', ['lb', 'oz', 'tn', 'st', 'lt'], 'definition', IYP + ': 1 lb = 0.45359237 kg; oz = lb/16; short ton = 2,000 lb; stone = 14 lb; long ton = 2,240 lb');
S('force', ['N'], 'SI unit', SI + ': newton'); S('force', ['mN', 'kN', 'MN'], 'SI prefix', SI + ': prefixes'); S('force', ['dyn'], 'CGS unit', 'CGS unit of force, 10⁻⁵ N');
S('force', ['kgf'], 'convention', 'Kilogram-force: 1 kg × standard gravity (9.80665 m/s²)'); S('force', ['lbf'], 'derived', 'Pound-force: 1 lb × standard gravity');
S('torque', ['N·m'], 'SI unit', SI + ': newton metre'); S('torque', ['mN·m', 'kN·m'], 'SI prefix', SI + ': prefixes'); S('torque', ['kgf·m'], 'convention', 'kgf × m, standard gravity'); S('torque', ['lbf·ft', 'lbf·in', 'ozf·in'], 'derived', 'Force unit × length unit; ' + IYP + ' and standard gravity');
S('pressure', ['Pa'], 'SI unit', SI + ': pascal'); S('pressure', ['hPa', 'kPa', 'MPa'], 'SI prefix', SI + ': prefixes'); S('pressure', ['bar', 'mbar'], 'definition', 'bar = 10⁵ Pa (ISO 80000-4)');
S('pressure', ['atm'], 'convention', 'Standard atmosphere, 101,325 Pa (10th CGPM, 1954)'); S('pressure', ['torr'], 'convention', 'Torr = 101,325/760 Pa'); S('pressure', ['psi'], 'derived', 'lbf/in²');
S('pressure', ['mmHg'], 'convention', 'Conventional millimetre of mercury: 13,595.1 kg/m³ × 9.80665 m/s² × 1 mm = 133.322387415 Pa; ' + NIST811); S('pressure', ['inHg'], 'derived', '25.4 mm of conventional mercury');
S('pressure', ['kgf/cm²'], 'convention', 'Technical atmosphere: 1 kgf/cm²'); S('pressure', ['mH2O'], 'convention', 'Conventional metre of water: 9,806.65 Pa');
S('flow', ['m³/s'], 'SI unit', SI + ': coherent derived unit'); S('flow', ['L/s', 'm³/h', 'L/min', 'm³/min'], 'SI-accepted non-SI', 'Litre and hour accepted with the SI; ' + SI);
S('flow', ['CFM'], 'derived', '1 ft³/min, from ' + IYP); S('flow', ['GPM'], 'derived', 'US gallon per minute (231 in³ per 60 s)'); S('flow', ['GPMUK'], 'derived', 'Imperial gallon per minute (4.54609 L per 60 s)');
S('bfield', ['T'], 'SI unit', SI + ': tesla'); S('bfield', ['nT', 'µT', 'mT'], 'SI prefix', SI + ': prefixes'); S('bfield', ['G'], 'CGS unit', 'Gauss, 10⁻⁴ T'); S('bfield', ['mG'], 'CGS unit', 'Milligauss, 10⁻⁷ T');
S('illuminance', ['lx', 'klx'], 'SI unit', SI + ': lux (klx is a prefix form)'); S('illuminance', ['fc'], 'derived', 'Foot-candle: 1 lm/ft²'); S('illuminance', ['phot'], 'CGS unit', 'Phot: 1 lm/cm² = 10⁴ lx');
S('luminance', ['cd/m²', 'kcd/m²'], 'SI unit', SI + ': coherent derived unit (kcd/m² is a prefix form)'); S('luminance', ['cd/ft²'], 'derived', 'cd per square foot'); S('luminance', ['fL'], 'derived', 'Foot-lambert: (1/π) cd/ft²'); S('luminance', ['sb'], 'CGS unit', 'Stilb: 1 cd/cm² = 10⁴ cd/m²');
S('intensity', ['cd'], 'SI unit', SI + ': candela'); S('intensity', ['mcd', 'kcd'], 'SI prefix', SI + ': prefixes');
S('luminflux', ['lm'], 'SI unit', SI + ': lumen (cd·sr)'); S('luminflux', ['mlm', 'klm'], 'SI prefix', SI + ': prefixes');
S('density', ['kg/m³'], 'SI unit', SI + ': coherent derived unit'); S('density', ['g/L', 'kg/L', 'g/cm³'], 'SI-accepted non-SI', 'Gram, litre and prefix forms; ' + SI); S('density', ['lb/ft³', 'lb/in³', 'lb/gal'], 'derived', 'Pound per cubic length or US gallon; ' + IYP);
S('specvolume', ['m³/kg'], 'SI unit', SI + ': coherent derived unit'); S('specvolume', ['L/kg', 'cm³/g'], 'SI-accepted non-SI', 'Litre, cm³ and gram forms; ' + SI); S('specvolume', ['ft³/lb'], 'derived', 'Cubic foot per pound; ' + IYP);
S('rotation', ['rpm', 'rev/s'], 'derived', 'Revolution per minute or per second; 1 revolution = 2π rad (ISO 80000-3); minute and second as in ' + SI); S('rotation', ['rad/s', '°/s'], 'derived', 'Angle unit per second; 1 rad/s = 60/(2π) rpm, 1 °/s = 1/6 rpm');
S('thermcond', ['W/(m·K)'], 'SI unit', SI + ': coherent derived unit'); S('thermcond', ['kcal/(h·m·°C)'], 'convention', 'International Table kilocalorie per hour'); S('thermcond', ['BTU/(h·ft·°F)'], 'derived', 'International Table BTU per hour; ' + NIST811);
S('specheat', ['J/(kg·K)'], 'SI unit', SI + ': coherent derived unit'); S('specheat', ['kJ/(kg·K)', 'J/(g·K)'], 'SI prefix', SI + ': prefixes'); S('specheat', ['cal/(g·°C)', 'kcal/(kg·°C)'], 'convention', 'International Table calorie, 4.1868 J'); S('specheat', ['BTU/(lb·°F)'], 'derived', 'International Table BTU per pound-degree; ' + NIST811);
S('tempdiff', ['ΔK', 'Δ°C'], 'SI unit', SI + ': kelvin; a Celsius degree equals a kelvin in a difference'); S('tempdiff', ['Δ°F', 'Δ°R'], 'definition', 'A Fahrenheit or Rankine degree is 5/9 of a kelvin; ' + NIST811);
S('temperature', ['K'], 'SI unit', SI + ': kelvin (defined by the Boltzmann constant since 2019)'); S('temperature', ['°C'], 'SI unit', SI + ': t/°C = T/K − 273.15'); S('temperature', ['°F'], 'definition', '°F = °C × 9/5 + 32; ' + NIST811); S('temperature', ['°R'], 'definition', 'Rankine: °R = K × 9/5');
S('angle', ['rad'], 'SI unit', SI + ': radian'); S('angle', ['mrad'], 'SI prefix', SI + ': prefixes'); S('angle', ['deg', 'arcmin', 'arcsec'], 'SI-accepted non-SI', SI + ': degree = π/180 rad, arcminute = 1/60°, arcsecond = 1/3600°'); S('angle', ['grad'], 'definition', 'Gradian (gon): π/200 rad (ISO 80000-3)'); S('angle', ['turn'], 'definition', 'Turn (revolution): 2π rad (ISO 80000-3)');
S('ratio', ['ratio', '%', '‰'], 'pure number', 'ISO 80000-1: dimensionless quantities; % = 10⁻², ‰ = 10⁻³'); S('ratio', ['ppm', 'ppb'], 'pure number', 'ppm = 10⁻⁶; ppb = 10⁻⁹ (short-scale billion; check the convention of a data source)');
S('time', ['s'], 'SI unit', SI + ': second'); S('time', ['µs', 'ms'], 'SI prefix', SI + ': prefixes'); S('time', ['min', 'h', 'd'], 'SI-accepted non-SI', SI + ': minute 60 s, hour 3,600 s, day 86,400 s'); S('time', ['wk'], 'definition', 'Week = 7 days (ISO 8601)');
S('velocity', ['m/s'], 'SI unit', SI + ': coherent derived unit'); S('velocity', ['km/h'], 'SI-accepted non-SI', 'Kilometre per hour; ' + SI); S('velocity', ['mph', 'ft/s'], 'derived', 'Length unit per time unit; ' + IYP); S('velocity', ['kn'], 'definition', 'Knot: 1 nmi/h = 1,852 m per 3,600 s');
S('storage', ['bit'], 'definition', IEC13 + ': bit'); S('storage', ['B'], 'definition', IEC13 + ': byte = 8 bit'); S('storage', ['kB', 'MB', 'GB', 'TB', 'PB'], 'SI prefix', IEC13 + ': decimal prefixes, powers of 1,000'); S('storage', ['KiB', 'MiB', 'GiB', 'TiB', 'PiB'], 'definition', IEC13 + ': binary prefixes, powers of 1,024');
S('acceleration', ['m/s²'], 'SI unit', SI + ': coherent derived unit'); S('acceleration', ['cm/s²'], 'CGS unit', 'Gal (cm/s²) as a prefix form of m/s²'); S('acceleration', ['ft/s²'], 'derived', 'Foot per second squared; ' + IYP); S('acceleration', ['gn'], 'convention', 'Standard gravity, 9.80665 m/s² (3rd CGPM, 1901)');
S('dynvisc', ['Pa·s', 'mPa·s'], 'SI unit', SI + ': coherent derived unit and prefix'); S('dynvisc', ['cP'], 'CGS unit', 'Centipoise = 1 mPa·s'); S('dynvisc', ['P'], 'CGS unit', 'Poise = 0.1 Pa·s'); S('dynvisc', ['lb/(ft·s)'], 'derived', 'Pound per foot-second; ' + IYP);
S('kinvisc', ['m²/s'], 'SI unit', SI + ': coherent derived unit'); S('kinvisc', ['mm²/s'], 'SI prefix', SI + ': prefixes squared'); S('kinvisc', ['cSt'], 'CGS unit', 'Centistokes = 1 mm²/s'); S('kinvisc', ['cm²/s', 'St'], 'CGS unit', 'Stokes = 1 cm²/s = 10⁻⁴ m²/s'); S('kinvisc', ['ft²/s'], 'derived', 'Square foot per second; ' + IYP);

function rows() {
  const idx = {}; R.forEach(([d, us, b, ref]) => us.forEach((u) => { idx[d + '\u0000' + u] = { basis: b, ref }; }));
  const out = [];
  Object.keys(E.CONV_UNITS).forEach((d) => {
    const t = E.CONV_UNITS[d];
    Object.keys(t.affine || t.units).forEach((u) => {
      const k = idx[d + '\u0000' + u], f = t.affine ? null : t.units[u];
      const rv = (REV.units || {})[d + ':' + u] || {};
      out.push({ dim: d, unit: u, outcome: rv.outcome || REV.outcome || 'Not reviewed', rdate: rv.date || REV.date || '', rqual: rv.qualification || REV.qualification || '', rname: rv.reviewer || REV.reviewer || '', rnote: rv.note || '', base: t.base, factor: f === null ? 'affine (offset and scale)' : String(Number(f.toPrecision(15))), status: E.factorStatus(d, u), basis: k ? k.basis : '', ref: k ? k.ref : '' });
    });
  });
  return out;
}
const q = (s) => '"' + String(s).replace(/"/g, '""') + '"';
function reviewStatus(r) {
  const done = r.filter((x) => x.rdate && x.rqual && /^(reviewed|approved|accepted)/i.test(x.outcome)).length, who = REV.reviewer || '';
  if (!who) return 'No reviewer is assigned. This register documents the basis of each factor; it does not certify it.';
  if (done === 0) return 'Reviewer: **' + who + '**, assigned. No review has been recorded yet: the qualification, date and outcome columns are empty because they are filled in only after the review is done (in `tools/factor_review.json`). Until then this register documents the basis of each factor; it does not certify it.';
  return 'Reviewer: **' + who + '**. ' + done + ' of ' + r.length + ' rows have a recorded review with a qualification and date; the rest are not yet reviewed.';
}
function build() {
  const r = rows(), head = ['Quantity', 'Unit', 'Base unit', 'Factor to base (15 digits)', 'Factor status', 'Basis', 'Reference', 'Reviewer', 'Reviewer qualification', 'Review date', 'Outcome'];
  const csv = [head.join(',')].concat(r.map((x) => [x.dim, x.unit, x.base, x.factor, x.status, x.basis, x.ref, x.rname || 'Not assigned', x.rqual, x.rdate, x.outcome + (x.rnote ? ': ' + x.rnote : '')].map(q).join(','))).join('\n') + '\n';
  const cnt = {}; r.forEach((x) => { cnt[x.status] = (cnt[x.status] || 0) + 1; });
  const md = '# Unit factor register (v' + E.VERSION + ')\n\nGenerated by `node tools/build_factor_register.js` from `engine.js`; do not edit by hand. One row per converter unit, **' + r.length + ' units in ' + Object.keys(E.CONV_UNITS).length + ' quantities**. Factor status: ' + Object.keys(cnt).map((k) => cnt[k] + ' ' + k).join(', ') + '.\n\n' +
    '**What this is.** For each unit: its factor to the quantity\'s base unit as the engine holds it, its status, the kind of basis it rests on and the reference that defines it. The references are the defining documents (SI Brochure, the 1959 yard and pound agreement, NIST SP 811 and Handbook 44, IEC and ISO 80000 and so on), named by document and edition, not by clause number.\n\n' +
    '**Review status.** ' + reviewStatus(r) + ' Temperature scales are affine, so their row shows no single factor; the formulas are in the reference column.\n\n' +
    'Factor status: **exact** = an SI prefix or a legal definition; **defined** = exact by a convention or table that is not SI; **computed** = follows exactly from other exact or defined factors; **rounded** = a rounded reference value (none today).\n\n' +
    '| Quantity | Unit | Factor to base | Status | Basis | Reference |\n|---|---|---|---|---|---|\n' + r.map((x) => '| ' + [x.dim, x.unit, x.factor + ' ' + x.base, x.status, x.basis, x.ref].map((c) => String(c).replace(/\|/g, '\\|')).join(' | ') + ' |').join('\n') + '\n';
  return { csv, md, rows: r };
}
if (require.main === module) {
  const b = build(), miss = b.rows.filter((x) => !x.basis);
  if (miss.length) { console.error('no basis for: ' + miss.map((x) => x.dim + ':' + x.unit).join(', ')); process.exit(1); }
  fs.writeFileSync(path.join(__dirname, '..', 'docs', 'UNIT_FACTOR_REGISTER.csv'), b.csv); fs.writeFileSync(path.join(__dirname, '..', 'docs', 'UNIT_FACTOR_REGISTER.md'), b.md);
  console.log('wrote docs/UNIT_FACTOR_REGISTER.csv and .md for ' + b.rows.length + ' units');
}
module.exports = { build };
