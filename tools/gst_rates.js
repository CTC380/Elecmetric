/* Elecmetric GST rate library. Data only: no arithmetic. Edit this file when notifications change; the engine is untouched.
   Each record carries an effective date and a source note so the page can show where a rate comes from.
   These are REFERENCE PRESETS for convenience. The correct rate for a supply depends on its classification (HSN/SAC and
   notification), which a calculator cannot establish from an amount or a product name. */
(function (root) {
  'use strict';
  var RATES = {
    asOf: '2026-11-27',
    source: 'Principal rates of 5%, 18% and 40% have applied since 22 September 2025 (Notification 09/2025-Central Tax (Rate) dated 17 September 2025 for goods, 15/2025 for services), with special rates of 0.25%, 1.5% and 3% for specified goods; amended from 1 November 2026 by Notifications 02/2026 to 10/2026-Central Tax (Rate). Checked against published notification texts on 27 November 2026; confirm on cbic-gst.gov.in before relying on a rate.',
    presets: [
      { rate: '0',    label: 'Nil',     kind: 'Nil rate',     effective: null },
      { rate: '0.25', label: '0.25%',   kind: 'Special rate', effective: null },
      { rate: '1.5',  label: '1.5%',    kind: 'Special rate', effective: null },
      { rate: '3',    label: '3%',      kind: 'Special rate', effective: null },
      { rate: '5',    label: '5%',      kind: 'Principal rate', effective: '2025-09-22' },
      { rate: '18',   label: '18%',     kind: 'Principal rate', effective: '2025-09-22' },
      { rate: '40',   label: '40%',     kind: 'Principal rate', effective: '2025-09-22' }
    ]
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = RATES; else root.GstRates = RATES;
})(typeof window !== 'undefined' ? window : this);
