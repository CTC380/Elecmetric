/* Elecmetric ISO Week Core (Day of the Week Calculator, Mode 04). ISO 8601 week dates on the Gregorian calendar. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./date_engine.js'));
  else root.ElecIso = factory(root.ElecDate);
})(typeof self !== 'undefined' ? self : this, function (D) {
  'use strict';
  function isoWd(days) { var w = D.weekday(days); return w === 0 ? 7 : w; }           /* Monday = 1 ... Sunday = 7 */
  function week1Monday(y) { var j4 = D.toDays(y, 1, 4); return j4 - (isoWd(j4) - 1); } /* week 1 contains 4 January */
  function totalWeeks(y) { return (week1Monday(y + 1) - week1Monday(y)) / 7; }
  /* independent rule: 53 weeks when 1 January is a Thursday, or a leap year whose 1 January is a Wednesday */
  function p(y) { return (y + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400)) % 7; }
  function totalWeeksRule(y) { return (p(y) === 4 || p(y - 1) === 3) ? 53 : 52; }
  /* ISO week date from a day number, computed from week-1 Mondays (independent of ElecDate.isoWeek) */
  function fromDays(days) {
    var mon = days - (isoWd(days) - 1), y = D.fromDays(days + (4 - isoWd(days))).y; /* the Thursday decides the ISO year */
    var w = (mon - week1Monday(y)) / 7 + 1;
    return { year: y, week: w, weekday: isoWd(days), monday: mon, sunday: mon + 6 };
  }
  function weekDates(y, w) { var mon = week1Monday(y) + (w - 1) * 7; return { monday: mon, sunday: mon + 6 }; }
  function label(y, w, d) { return ('000' + y).slice(-4) + '-W' + ('0' + w).slice(-2) + (d ? '-' + d : ''); }
  return { isoWd: isoWd, week1Monday: week1Monday, totalWeeks: totalWeeks, totalWeeksRule: totalWeeksRule, fromDays: fromDays, weekDates: weekDates, label: label };
});
