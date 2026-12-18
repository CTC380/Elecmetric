/* Elecmetric US Week Core (Day of the Week Calculator, Mode 04 extra). US-style week numbering on the Gregorian calendar.
   Weeks run Sunday to Saturday; week 1 is the week that contains 1 January (Excel WEEKNUM system 1). Weeks before the first
   Sunday of the year are week 1, so a year can have weeks 1 to 53, or 54 when a leap year starts on a Saturday. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./date_engine.js'));
  else root.ElecUsWeek = factory(root.ElecDate);
})(typeof self !== 'undefined' ? self : this, function (D) {
  'use strict';
  function week1Sunday(y) { var j = D.toDays(y, 1, 1); return j - D.weekday(j); } /* Sunday on or before 1 January */
  function fromDays(days) {
    var y = D.fromDays(days).y, s = week1Sunday(y);
    if (days < s) { y -= 1; s = week1Sunday(y); }               /* only reachable for year 1 minimum, kept for safety */
    var next = week1Sunday(y + 1);
    return { week: Math.floor((days - s) / 7) + 1, start: days - D.weekday(days), end: days - D.weekday(days) + 6, year: y, partialLastWeek: days >= next };
  }
  /* The week number of a date, using the calendar year of the date (US numbering has no separate week-year). */
  function weekOf(y, m, d) {
    var z = D.toDays(y, m, d), s = week1Sunday(y);
    return { week: Math.floor((z - s) / 7) + 1, start: z - D.weekday(z), end: z - D.weekday(z) + 6, days: z };
  }
  function totalWeeks(y) { return weekOf(y, 12, 31).week; }
  return { week1Sunday: week1Sunday, weekOf: weekOf, totalWeeks: totalWeeks, fromDays: fromDays };
});
