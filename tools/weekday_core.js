/* Elecmetric Weekday Core (Day of the Week Calculator, Mode 01: Weekday Finder).
   Builds on ElecDate. Gregorian = proleptic Gregorian (as ElecDate). Julian = proleptic Julian.
   Day numbers are days since 1970-01-01 (Gregorian), so both calendars share one timeline. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./date_engine.js'));
  else root.ElecWeekday = factory(root.ElecDate);
})(typeof self !== 'undefined' ? self : this, function (D) {
  'use strict';
  var JDN0 = 2440588, ML = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  function jLeap(y) { return y % 4 === 0; }
  function jDim(y, m) { return m === 2 ? (jLeap(y) ? 29 : 28) : ML[m - 1]; }
  function jToDays(y, m, d) {
    var a = Math.floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3;
    return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - 32083 - JDN0;
  }
  function jFromDays(z) {
    var c = z + JDN0 + 32082, dd = Math.floor((4 * c + 3) / 1461), e = c - Math.floor(1461 * dd / 4), mm = Math.floor((5 * e + 2) / 153);
    return { y: dd - 4800 + Math.floor(mm / 10), m: mm + 3 - 12 * Math.floor(mm / 10), d: e - Math.floor((153 * mm + 2) / 5) + 1 };
  }
  function isInt(n) { return typeof n === 'number' && isFinite(n) && Math.floor(n) === n; }
  function validate(cal, y, m, d) {
    if (cal === 'g') return D.validate(y, m, d);
    if (!isInt(y) || !isInt(m) || !isInt(d)) return 'Enter the year, month and day as whole numbers.';
    if (y < D.MIN_Y || y > D.MAX_Y) return 'The year must be between ' + D.MIN_Y + ' and ' + D.MAX_Y + '.';
    if (m < 1 || m > 12) return 'The month must be between 1 and 12.';
    if (d < 1) return 'The day must be 1 or more.';
    if (d > jDim(y, m)) return d + ' ' + D.MN[m - 1] + ' ' + y + ' does not exist in the Julian calendar: ' + D.MN[m - 1] + ' ' + y + ' has ' + jDim(y, m) + ' days.';
    return null;
  }
  function toDays(cal, y, m, d) { return cal === 'g' ? D.toDays(y, m, d) : jToDays(y, m, d); }
  function fromDays(cal, z) { return cal === 'g' ? D.fromDays(z) : jFromDays(z); }
  /* Zeller's congruence, independent of the day-number engine. Returns 0 = Sunday ... 6 = Saturday. */
  function zeller(cal, y, m, d) {
    var yy = m < 3 ? y - 1 : y, mm = m < 3 ? m + 12 : m, K = yy % 100, J = Math.floor(yy / 100);
    var base = d + Math.floor(13 * (mm + 1) / 5) + K + Math.floor(K / 4);
    var h = cal === 'g' ? (base + Math.floor(J / 4) + 5 * J) % 7 : (base + 5 + 6 * J) % 7;
    return (h + 6) % 7; /* Zeller: 0 = Saturday */
  }
  function calc(cal, y, m, d) {
    var err = validate(cal, y, m, d); if (err) return { ok: false, error: err };
    var g = cal === 'g', days = toDays(cal, y, m, d), wd = D.weekday(days);
    var leap = g ? D.isLeap(y) : jLeap(y), dim = g ? D.dim(y, m) : jDim(y, m);
    var jan1 = toDays(cal, y, 1, 1), doy = days - jan1 + 1, total = leap ? 366 : 365;
    var other = fromDays(g ? 'j' : 'g', days);
    var greg = g ? { y: y, m: m, d: d } : D.fromDays(days);
    return {
      ok: true, cal: cal, y: y, m: m, d: d, days: days, weekday: wd, isoWeekday: wd === 0 ? 7 : wd,
      leap: leap, dim: dim, doy: doy, total: total, remaining: total - doy, quarter: Math.ceil(m / 3),
      nth: Math.ceil(d / 7), isLast: d + 7 > dim, iso: g ? D.isoWeek(days) : null,
      other: other, greg: greg, jan1: jan1, zeller: zeller(cal, y, m, d)
    };
  }
  return { calc: calc, validate: validate, zeller: zeller, jToDays: jToDays, jFromDays: jFromDays, jLeap: jLeap, jDim: jDim };
});
