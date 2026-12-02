/* Elecmetric HSN/SAC reference finder: search over a dataset built by tools/gst_hsn_import.js. Pure functions, no network.
   Matching: a code of 2 to 8 digits is matched exactly, as a longer code covered by a heading-level record, or as a prefix of narrower records;
   anything else is a description and keyword search where every word must match. Only records in force on the chosen date are returned;
   records that match but are not in force on that date are reported separately so a date mistake is visible. */
(function (root) {
  'use strict';
  var digitsOnly = function (s) { return String(s).replace(/[\s.\-]/g, ''); };
  function active(r, asOf) { return r.effective_from <= asOf && (r.effective_to === '' || asOf <= r.effective_to); }
  function rateParts(rate) { // exact halves for the CGST/SGST split; null when the rate is not a number
    if (rate === 'varies') return null;
    var p = String(rate).split('.'), ip = p[0], fp = (p[1] || '').replace(/0+$/, ''), n = BigInt(ip + fp), sc = fp.length;
    var dec = function (v, s) { var t = v.toString(); while (t.length <= s) t = '0' + t; var i = t.slice(0, t.length - s), f = t.slice(t.length - s).replace(/0+$/, ''); return i + (f ? '.' + f : ''); };
    return { total: dec(n, sc), half: dec(n * 5n, sc + 1), igst: dec(n, sc) };
  }
  function search(data, o) {
    o = o || {}; var q = String(o.q === undefined || o.q === null ? '' : o.q).trim(), type = o.type === 'goods' || o.type === 'services' ? o.type : 'all', asOf = o.asOf || data.dataAsOf;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(asOf)) return { ok: false, error: 'Enter the date as day, month and year.' };
    var recs = data.records.filter(function (r) { return type === 'all' || r.type === type; }), mode, hits = [];
    var codeQ = digitsOnly(q);
    if (q === '') { mode = 'browse'; hits = recs.map(function (r) { return { r: r, kind: 'browse', score: 0 }; }); }
    else if (/^\d+$/.test(codeQ) && /^[\d\s.\-]+$/.test(q)) {
      mode = 'code'; if (codeQ.length < 2 || codeQ.length > 8) return { ok: false, error: 'An HSN or SAC code has 2 to 8 digits. Enter between 2 and 8 digits, or search by description.' };
      recs.forEach(function (r) { var c = r.code; if (c === codeQ) hits.push({ r: r, kind: 'exact', score: 3 }); else if (codeQ.length > c.length && codeQ.indexOf(c) === 0) hits.push({ r: r, kind: 'covers', score: 2 }); else if (c.length > codeQ.length && c.indexOf(codeQ) === 0) hits.push({ r: r, kind: 'narrower', score: 1 }); });
    } else {
      mode = 'text'; var toks = q.toLowerCase().split(/[^a-z0-9&]+/).filter(Boolean); if (!toks.length) return { ok: false, error: 'Enter a code or a few words describing the goods or service.' };
      recs.forEach(function (r) { var hay = (r.description + ' ' + r.keywords.join(' ') + ' ' + r.code).toLowerCase(); if (toks.every(function (t) { return hay.indexOf(t) >= 0; })) hits.push({ r: r, kind: 'text', score: 0 }); });
    }
    var now = hits.filter(function (h) { return active(h.r, asOf); }), other = hits.filter(function (h) { return !active(h.r, asOf); });
    var cmp = function (a, b) { return b.score - a.score || (a.r.code < b.r.code ? -1 : a.r.code > b.r.code ? 1 : (a.r.id < b.r.id ? -1 : 1)); };
    now.sort(cmp); other.sort(cmp);
    return { ok: true, mode: mode, query: q, code: mode === 'code' ? codeQ : '', type: type, asOf: asOf, results: now, otherDates: other, total: recs.length };
  }
  var api = { search: search, active: active, rateParts: rateParts, digitsOnly: digitsOnly };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.GstHsn = api;
})(typeof window !== 'undefined' ? window : this);
