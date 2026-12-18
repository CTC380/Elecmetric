/* Elecmetric Zeller Steps (Day of the Week Calculator, Mode 06). Educational view of Zeller's congruence. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ElecZeller = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var NAMES = ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']; /* h = 0..6 */
  function fl(a, b) { return Math.floor(a / b); }
  /* cal: 'g' Gregorian, 'j' Julian. Returns every intermediate value. */
  function steps(cal, y, m, d) {
    var shift = m < 3, mm = shift ? m + 12 : m, yy = shift ? y - 1 : y, K = yy % 100, J = fl(yy, 100);
    var t1 = d, t2 = fl(13 * (mm + 1), 5), t3 = K, t4 = fl(K, 4), t5, t6, l5, l6;
    if (cal === 'g') { t5 = fl(J, 4); t6 = 5 * J; l5 = '⌊J / 4⌋'; l6 = '5 × J'; }
    else { t5 = 5; t6 = 6 * J; l5 = '5 (Julian constant)'; l6 = '6 × J'; }
    var sum = t1 + t2 + t3 + t4 + t5 + t6, h = sum % 7;
    return { shift: shift, m: mm, y: yy, q: d, K: K, J: J, terms: [
      { label: 'q (day of month)', expr: 'q', v: t1 },
      { label: '⌊13 (m + 1) / 5⌋', expr: '⌊13 × (' + mm + ' + 1) / 5⌋ = ⌊' + (13 * (mm + 1)) + ' / 5⌋', v: t2 },
      { label: 'K (year of the century)', expr: 'K', v: t3 },
      { label: '⌊K / 4⌋', expr: '⌊' + K + ' / 4⌋', v: t4 },
      { label: l5, expr: cal === 'g' ? '⌊' + J + ' / 4⌋' : '5', v: t5 },
      { label: l6, expr: (cal === 'g' ? '5' : '6') + ' × ' + J, v: t6 }
    ], sum: sum, h: h, name: NAMES[h], names: NAMES, sunday0: (h + 6) % 7 };
  }
  return { steps: steps, NAMES: NAMES };
});
