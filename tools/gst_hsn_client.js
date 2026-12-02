/* Elecmetric GST Calculator: page script for Mode 07 (HSN/SAC Rate Reference). Inlined by tools/gst_hsn_page.js after gst_hsn_data.js and gst_hsn_engine.js. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, E = GstHsn, D = GstHsnData, Q = $('ns-q'), DT = $('ns-date'), err = $('ns-err'), out = $('ns-out'), stp = $('ns-steps'), hist = $('ns-hist'), KEY = 'elecmetric.gst.hsn.history';
  var H = [], type = 'all', timer = 0;
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function note(t) { $('ns-note').textContent = t; }
  function today() { var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
  function fmtCode(c) { return c.length === 8 ? c.slice(0, 4) + ' ' + c.slice(4, 6) + ' ' + c.slice(6) : c.length === 6 ? c.slice(0, 4) + ' ' + c.slice(4) : c; }
  function fmtDate(s) { var m = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], p = s.split('-'); return +p[2] + ' ' + m[+p[1] - 1] + ' ' + p[0]; }
  function loadH() { try { var s = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(s)) H = s.filter(function (x) { return x && typeof x.e === 'string' && x.s && typeof x.s.q === 'string'; }).slice(0, 10); } catch (e) { H = []; } }
  function saveH() { try { localStorage.setItem(KEY, JSON.stringify(H)); } catch (e) {} }
  function drawH() {
    if (!H.length) { hist.innerHTML = '<p class="note">Your last ten searches appear here. They are kept only in this browser.</p>'; return; }
    hist.innerHTML = '<ul class="fh">' + H.map(function (x, i) { return '<li><button type="button" class="chipb" data-h="' + i + '" aria-label="Search again: ' + esc(x.e) + '">' + esc(x.e) + '</button></li>'; }).join('') + '</ul><button type="button" class="btn2" data-act="clearh">Clear history</button>';
  }
  function push(e, s) { if (H.length && H[0].e === e) return; H.unshift({ e: e, s: s }); H = H.slice(0, 10); saveH(); drawH(); }
  var MATCH = { exact: 'Exact code match', covers: 'Heading-level record that covers this longer code. Check whether a more specific entry applies.', narrower: 'Record under this code prefix', text: 'Matched by description', browse: '' };
  function rateBlock(r) {
    if (r.rate === 'varies') return '<div class="big">Varies</div><p class="sub">The rate depends on the item within the entry. See the note.</p>';
    var p = E.rateParts(r.rate), nil = Number(r.rate) === 0;
    return '<div class="big">' + (nil ? 'Nil' : esc(p.total) + '%') + '</div><p class="sub">' + (nil ? 'Nil rate or exemption (0%).' : 'Within a state: CGST ' + esc(p.half) + '% + SGST (or UTGST) ' + esc(p.half) + '%. Between states: IGST ' + esc(p.igst) + '%.') + '</p>';
  }
  function card(h) {
    var r = h.r, rows = [['Entry', r.entry], ['Notification', r.notification + ', dated ' + fmtDate(r.notification_date)], ['In force', 'from ' + fmtDate(r.effective_from) + (r.effective_to ? ' to ' + fmtDate(r.effective_to) : ' until changed')], ['Checked against', r.check === 'notification text' ? 'the text of the notification' : 'a published report of the notification (confirm in the notification)'], ['Last checked', fmtDate(r.verified_on)]];
    if (r.note) rows.push(['Note', r.note]);
    var links = (r.notice_url ? '<a class="chip" href="' + esc(r.notice_url) + '" target="_blank" rel="noopener noreferrer">Notification copy</a>' : '<span class="note">No direct link to the notification in this reference set.</span>') + '<a class="chip" href="' + esc(r.source_url) + '" target="_blank" rel="noopener noreferrer">Source checked</a>';
    return '<article class="hs"><h3>' + esc(fmtCode(r.code)) + ' <span class="ns-flag">' + (r.type === 'goods' ? 'Goods (HSN)' : 'Services (SAC)') + '</span></h3><p>' + esc(r.description) + '</p>' + (MATCH[h.kind] ? '<p class="note">' + esc(MATCH[h.kind]) + '</p>' : '') + rateBlock(r) +
      '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: details of ' + esc(r.code) + '"><table class="ns-t"><tbody>' + rows.map(function (x) { return '<tr><td>' + esc(x[0]) + '</td><td>' + esc(x[1]) + '</td></tr>'; }).join('') + '</tbody></table></div><div class="hs-l">' + links + '</div></article>';
  }
  function run(save) {
    var r = E.search(D, { q: Q.value, type: type, asOf: DT.value || today() });
    if (!r.ok) { err.textContent = r.error; out.innerHTML = ''; stp.innerHTML = '<p class="note">Enter a code or a description to see how the match was made.</p>'; return; }
    err.textContent = ''; var n = r.results.length, lines = [];
    var head = r.mode === 'browse' ? 'All ' + n + ' records in force on ' + fmtDate(r.asOf) + (type === 'all' ? '' : ' (' + type + ')') : n + (n === 1 ? ' result' : ' results') + ' for \u201C' + r.query + '\u201D in force on ' + fmtDate(r.asOf);
    var html = '<h3>' + esc(head) + '</h3>' + r.results.map(card).join('');
    if (!n) html += '<p class="note ns-warn">Nothing in this reference set matches' + (r.mode === 'code' ? ' code ' + esc(r.code) : '') + ' on that date. The set holds ' + r.total + ' records and is not the full HSN/SAC list, so no result does not mean the item has no rate. Check the CBIC notifications.</p>';
    if (r.otherDates.length) html += '<h3>Matches that are not in force on ' + esc(fmtDate(r.asOf)) + '</h3>' + '<ul>' + r.otherDates.map(function (h) { return '<li>' + esc(fmtCode(h.r.code)) + ' ' + esc(h.r.rate === 'varies' ? 'varies' : h.r.rate + '%') + ', from ' + esc(fmtDate(h.r.effective_from)) + (h.r.effective_to ? ' to ' + esc(fmtDate(h.r.effective_to)) : '') + '</li>'; }).join('') + '</ul>';
    out.innerHTML = html;
    lines.push('Search: ' + (r.mode === 'browse' ? 'nothing typed, so every record is listed' : r.mode === 'code' ? 'the digits ' + r.code + ' are read as a code' : 'the words are read as a description and every word must match'));
    if (r.mode === 'code') lines.push('A record matches if its code equals ' + r.code + ', is a shorter heading code that ' + r.code + ' begins with, or begins with ' + r.code + '.');
    lines.push('Date: only records in force on ' + fmtDate(r.asOf) + ' are listed; others that match are shown separately.', 'Type: ' + (type === 'all' ? 'goods and services' : type) + '. Records searched: ' + r.total + '.', 'Result: ' + n + ' in force' + (r.otherDates.length ? ', ' + r.otherDates.length + ' matching on other dates' : '') + '.');
    stp.innerHTML = '<ol class="steps">' + lines.map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ol>';
    if (save && r.mode !== 'browse') { clearTimeout(timer); timer = setTimeout(function () { push(r.query + (type === 'all' ? '' : ' (' + type + ')'), { q: r.query, ty: type }); }, 1200); }
  }
  function setType() { Array.prototype.forEach.call(document.querySelectorAll('[data-ty]'), function (b) { b.setAttribute('aria-pressed', String(b.dataset.ty === type)); b.classList.toggle('on', b.dataset.ty === type); }); }
  $('ns').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.ty) { type = b.dataset.ty; setType(); run(true); return; }
    if (b.dataset.ex !== undefined) { Q.value = b.dataset.ex; run(true); return; }
    if (b.dataset.h) { var x = H[+b.dataset.h]; if (x) { Q.value = x.s.q; type = x.s.ty === 'goods' || x.s.ty === 'services' ? x.s.ty : 'all'; setType(); run(false); } return; }
    var a = b.dataset.act; if (!a) return;
    if (a === 'browse') { Q.value = ''; run(false); }
    if (a === 'today') { DT.value = today(); run(true); }
    if (a === 'reset') { Q.value = ''; type = 'all'; DT.value = today(); setType(); run(false); Q.focus(); }
    if (a === 'clearh') { H = []; saveH(); drawH(); }
    if (a === 'print') window.print();
  });
  Q.addEventListener('input', function () { run(true); }); DT.addEventListener('change', function () { run(true); });
  Q.addEventListener('keydown', function (e) { if (e.key === 'Enter') { clearTimeout(timer); var r = E.search(D, { q: Q.value, type: type, asOf: DT.value || today() }); if (r.ok && Q.value.trim()) push(r.query + (type === 'all' ? '' : ' (' + type + ')'), { q: r.query, ty: type }); } });
  loadH(); drawH(); DT.value = today(); Q.value = '8544'; setType(); run(false);
})();
