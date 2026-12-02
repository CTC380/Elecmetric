/* Shared mode strip for the GST Calculator pages. modes('add') returns the HTML with that mode marked current.
   Only built modes are listed: a link to a page that does not exist would fail the deploy guard. Add a row here as each mode is built. */
const LIST = [['add', 'gst-calculator-india', '01', 'Universal GST Calculator'], ['inc', 'gst-inclusive-exclusive-calculator', '02', 'Inclusive & Exclusive GST'], ['split', 'cgst-sgst-calculator', '03', 'CGST, SGST & IGST'], ['rev', 'reverse-gst-calculator', '04', 'Reverse GST'], ['inv', 'gst-invoice-calculator', '05', 'Multi-item Invoice'], ['disc', 'gst-discount-calculator', '06', 'Discount & Charges'], ['hsn', 'hsn-sac-code-finder', '07', 'HSN/SAC Rate Reference']];
module.exports = function (cur) {
  return '<nav class="fmodes" aria-label="GST Calculator modes"><span class="ns-l">GST Calculator</span>' + LIST.map((m) => '<a class="chip' + (m[0] === cur ? ' on' : '') + '" href="../' + m[1] + '/"' + (m[0] === cur ? ' aria-current="page"' : '') + '>Mode ' + m[2] + ' \u00b7 ' + m[3].replace('&', '&amp;') + '</a>').join('') + '</nav>';
};
module.exports.css = '.fmodes{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;margin:0 0 12px}.fmodes .ns-l{margin:0 4px 0 0}.fmodes .chip.on{background:var(--gold-fill);border-color:var(--gold);font-weight:700}';
