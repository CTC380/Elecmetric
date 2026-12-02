/* Elecmetric Loan Amortization Calculator, Mode 06: report builder and file writers (PDF, Excel .xlsx, CSV). UMD, window.LoanReport.
   build(o) turns a loan (the same inputs as LoanAmort.solve, plus currency, optional comparison loan and section choices) into one neutral model of sections;
   the on-screen preview, the PDF writer and the Excel writer all read that one model, so the three can never disagree. Every number comes from tools/amort_engine.js.
   No libraries: the PDF is written directly (Helvetica, A4), the .xlsx is a stored (uncompressed) zip of OOXML parts. Nothing is sent anywhere. */
(function (root) {
  'use strict';
  var LA = (typeof require === 'function' && typeof module !== 'undefined') ? require('./amort_engine.js') : root.LoanAmort;
  var CUR = { INR: ['₹', 'Rs. ', 'en-IN'], USD: ['$', '$', 'en-US'], EUR: ['€', 'EUR ', 'en-IE'], GBP: ['£', 'GBP ', 'en-GB'], AED: ['AED ', 'AED ', 'en-US'], AUD: ['A$', 'A$', 'en-AU'], CAD: ['C$', 'C$', 'en-CA'] };
  var DISCLAIMER = 'This report is an estimate from the figures you entered. Actual lender schedules can differ because of day-count conventions, rounding, fees, insurance, prepayment charges, rate changes and the lender’s own rules for extra payments. Check your loan agreement and the lender’s statement for the exact schedule.';

  function money(cur, ascii) {
    var c = CUR[cur] || CUR.INR, sym = ascii ? c[1] : c[0], nf; try { nf = new Intl.NumberFormat(c[2]); } catch (e) { nf = null; }
    return function (v) { var b = typeof v === 'bigint' ? v : BigInt(Math.round(v)), neg = b < 0n, a = neg ? -b : b, w = a / 100n, f = (a % 100n).toString().padStart(2, '0'), ws = nf ? nf.format(w) : w.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ','); return (neg ? '-' : '') + sym + ws + '.' + f; };
  }
  function today() { var d = new Date(), M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']; return d.getDate() + ' ' + M[d.getMonth()] + ' ' + d.getFullYear(); }
  var M = function (c) { return { m: c }; }, I = function (n) { return { i: n }; }, D = function (iso, s) { return { d: iso, s: s }; };

  /* ---------- the model ---------- */
  function build(o) {
    var fmt = money(o.cur, !!o.ascii), cur = o.cur || 'INR', inc = o.include || {}, on = function (k) { return inc[k] !== false; };
    var sin = { amount: o.amount, rate: o.rate, years: o.years, months: o.months, start: o.start, monthlyExtra: o.monthlyExtra, yearlyExtra: o.yearlyExtra, yearlyMonth: o.yearlyMonth, lumps: o.lumps || [], balanceAt: '1', fmt: fmt };
    var r = LA.solve(sin); if (!r.ok) return { ok: false, error: r.error, empty: r.empty, hint: r.hint };
    var hasCmp = !!(o.cmp && ((o.cmp.rate || '').trim() || (o.cmp.years || '').trim() || (o.cmp.months || '').trim())), r2 = null;
    if (hasCmp) {
      var c = o.cmp; r2 = LA.solve(Object.assign({}, sin, { rate: (c.rate || '').trim() || o.rate, years: (c.years || '').trim() || o.years, months: (c.years || '').trim() || (c.months || '').trim() ? (c.months || '0') : o.months }));
      if (!r2.ok) return { ok: false, error: 'Comparison loan: ' + r2.error, cmp: true };
    }
    var base = r.hasExtras ? LA.solve(Object.assign({}, sin, { monthlyExtra: '', yearlyExtra: '', lumps: [] })) : r, S = [], ann = LA.annualBy(r.rows, 'loan');
    var extraTxt = []; if (r.hasExtras) { var pm = LA.parseMoney(o.monthlyExtra || '', '', true), py = LA.parseMoney(o.yearlyExtra || '', '', true); if (pm.ok && pm.c > 0n) extraTxt.push(fmt(pm.c) + ' every month'); if (py.ok && py.c > 0n) extraTxt.push(fmt(py.c) + ' every year'); r.lumps && r.lumps.forEach(function (l) { extraTxt.push(fmt(l.amount) + ' once, payment ' + l.payment); }); }
    var ref = (o.reference || '').trim().slice(0, 80);
    var info = [['Report', 'Loan amortization report'], ['Calculation date', o.date || today()]]; if (ref) info.push(['Reference', ref]);
    info = info.concat([['Initial principal', M(r.principal)], ['Annual interest rate', r.rate + ' %'], ['Loan duration', r.termText + ' (' + r.n + ' monthly payments)'], ['Loan start date', r.startDate], ['First payment date', r.firstDate], ['Regular monthly instalment', M(r.emi)], ['Extra payments', extraTxt.length ? extraTxt.join('; ') : 'None'], ['Currency', cur]]);
    S.push({ id: 'info', title: 'Loan information', kv: info });
    var sm = [['Total principal repaid', M(r.totalPrincipal)], ['Total interest', M(r.totalInterest)], ['Total repaid (principal + interest)', M(r.totalPaid)], ['Payments made', I(r.actual)], ['Loan payoff date', r.payoffDate], ['Final instalment', M(r.finalInstalment)]];
    if (r.hasExtras) sm.push(['Extra principal paid', M(r.extraTotal)], ['Interest without extra payments', M(base.totalInterest)], ['Interest savings', M(r.interestSaved)], ['Time saved', r.timeSaved || 'None']);
    sm.push(['Final outstanding balance', M(r.remaining)]); S.push({ id: 'summary', title: 'Repayment summary', kv: sm });
    if (on('chart')) { var ys = [0], ba = [r.principal], bo = [r.principal]; ann.forEach(function (a, k) { ys.push(k + 1); ba.push(a.close); }); var oa = LA.annualBy(base.rows, 'loan'); for (var k = 1; k < ys.length; k++) bo.push(oa[k - 1] ? oa[k - 1].close : 0); S.push({ id: 'chart', title: 'Outstanding balance by loan year', chart: { years: ys, series: r.hasExtras ? [{ name: 'With extra payments', values: ba }, { name: 'Original schedule', values: bo }] : [{ name: 'Outstanding balance', values: ba }] } }); }
    if (on('annual')) S.push({ id: 'annual', title: 'Annual amortization summary', head: ['Loan year', 'Payments', 'Opening balance', 'Instalments', 'Extra payments', 'Interest', 'Principal (instalments)', 'Closing balance'], rows: ann.map(function (a) { return [a.label, I(a.months), M(a.open), M(a.regular), M(a.extra), M(a.interest), M(a.principal), M(a.close)]; }), total: ['Total', I(r.actual), '', M(r.rows.reduce(function (s, x) { return s + x.regular; }, 0)), M(r.extraTotal), M(r.totalInterest), M(r.rows.reduce(function (s, x) { return s + x.principal; }, 0)), M(r.remaining)] });
    if (on('extra') && r.hasExtras) {
      S.push({ id: 'extra', title: 'Extra payment report', head: ['Measure', 'Original (no extra)', 'With extra payments', 'Difference'], rows: [
        ['Monthly instalment', M(base.emi), M(r.emi), ''], ['Number of payments', I(base.actual), I(r.actual), I(base.actual - r.actual)], ['Loan duration', base.actualText, r.actualText, r.timeSaved || 'None'], ['Total interest', M(base.totalInterest), M(r.totalInterest), M(r.interestSaved)], ['Total repaid', M(base.totalPaid), M(r.totalPaid), M(base.totalPaid - r.totalPaid)], ['Payoff date', base.payoffDate, r.payoffDate, '']],
        notes: ['Extra payments are credited to principal on the due date, right after the instalment, and the instalment stays the same, so the loan ends sooner.', 'Extra principal paid: ' + fmt(r.extraTotal) + '. Interest savings: ' + fmt(r.interestSaved) + '.'].concat(r.warnings || []) });
    }
    if (on('cmp') && r2) {
      S.push({ id: 'cmp', title: 'Loan comparison', head: ['Measure', 'This loan', 'Comparison loan', 'Difference (this − comparison)'], rows: [
        ['Interest rate', r.rate + ' %', r2.rate + ' %', ''], ['Loan duration', r.termText, r2.termText, ''], ['Monthly instalment', M(r.emi), M(r2.emi), M(r.emi - r2.emi)], ['Total interest', M(r.totalInterest), M(r2.totalInterest), M(r.totalInterest - r2.totalInterest)], ['Total repaid', M(r.totalPaid), M(r2.totalPaid), M(r.totalPaid - r2.totalPaid)], ['Payments made', I(r.actual), I(r2.actual), I(r.actual - r2.actual)], ['Payoff date', r.payoffDate, r2.payoffDate, '']],
        notes: ['The comparison loan has the same amount, start date and extra payments as this loan.'] });
    }
    if (on('monthly')) S.push({ id: 'monthly', title: 'Monthly amortization schedule', head: ['Payment', 'Date', 'Opening balance', 'Instalment', 'Extra payment', 'Interest', 'Principal (instalment)', 'Closing balance'], rows: r.rows.map(function (x) { return [I(x.n), D(x.iso, x.date), M(x.open), M(x.regular), M(x.extra), M(x.interest), M(x.principal), M(x.close)]; }), total: ['Total', '', '', M(r.rows.reduce(function (s, x) { return s + x.regular; }, 0)), M(r.extraTotal), M(r.totalInterest), M(r.rows.reduce(function (s, x) { return s + x.principal; }, 0)), ''] });
    S.push({ id: 'notes', title: 'Assumptions and notes', text: ['Fixed interest rate; equal monthly instalments, the first one month after the start date.', 'Interest each month is the opening balance × annual rate ÷ 12, rounded half up to the cent. The last payment clears the balance.', 'All amounts are calculated in whole cents and checked: principal repaid equals the loan amount, the final balance is zero, and total paid equals principal plus interest.', 'Not included: processing fees, prepayment charges, insurance, taxes, rate changes.', DISCLAIMER] });
    return { ok: true, title: 'ELECMETRIC — Loan Amortization Report', date: o.date || today(), cur: cur, fmt: fmt, sections: S, solved: r, base: base, other: r2, verifyOk: r.verifyOk && (!r2 || r2.verifyOk) && (!r.hasExtras || base.verifyOk) };
  }
  function cellText(c, fmt) { return c === undefined || c === null ? '' : typeof c === 'string' ? c : c.m !== undefined ? fmt(c.m) : c.i !== undefined ? String(c.i) : c.s !== undefined ? c.s : ''; }

  /* ---------- CSV ---------- */
  function csv(model) { return '﻿' + LA.toCsv(model.solved.rows, true); }
  function csvAnnual(model) { return '﻿' + LA.toAnnualCsv(LA.annualBy(model.solved.rows, 'loan'), true); }

  /* ---------- PDF ---------- */
  var W = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584];
  function ascii(s) { return String(s).replace(/[−–‒]/g, '-').replace(/[—]/g, '-').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/×/g, 'x').replace(/÷/g, '/').replace(/₹/g, 'Rs.').replace(/€/g, 'EUR ').replace(/…/g, '...').replace(/·/g, '-').replace(/[^\x20-\x7e]/g, '?'); }
  function tw(s, size, bold) { var w = 0; for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i) - 32; w += (W[c] || 556) * (bold && !(s[i] >= '0' && s[i] <= '9') ? 1.06 : 1); } return w * size / 1000; }
  function esc(s) { return ascii(s).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)'); }
  function wrap(s, width, size) { var out = [], cur = '', words = ascii(s).split(' '); words.forEach(function (w) { var t = cur ? cur + ' ' + w : w; if (tw(t, size) > width && cur) { out.push(cur); cur = w; } else cur = t; }); if (cur) out.push(cur); return out; }
  function pdf(model) {
    var PW = 595.28, PH = 841.89, MX = 36, MT = 44, MB = 46, CW = PW - 2 * MX, pages = [], st = null, y = 0, f = model.fmt, title = ascii(model.title);
    var num = function (v) { return (Math.round(v * 100) / 100).toString(); };
    function newPage() { st = []; pages.push(st); y = PH - MT; st.push('0.016 0.231 0.475 rg ' + num(MX) + ' ' + num(PH - 30) + ' ' + num(CW) + ' 3 re f 0 g'); txt(MX, PH - 24, 'ELECMETRIC', 9, true); txt(PW - MX, PH - 24, 'Loan Amortization Report', 9, false, 'r'); y = PH - MT - 8; }
    function txt(x, yy, s, size, bold, al, col) { var w = tw(ascii(s), size, bold), xx = al === 'r' ? x - w : al === 'c' ? x - w / 2 : x; st.push((col || '0 g') + ' BT /F' + (bold ? 2 : 1) + ' ' + num(size) + ' Tf ' + num(xx) + ' ' + num(yy) + ' Td (' + esc(s) + ') Tj ET'); }
    function need(h) { if (!st || y - h < MB) newPage(); }
    function heading(s) { need(40); y -= 14; txt(MX, y, s, 13, true, 'l', '0.016 0.231 0.475 rg'); y -= 6; st.push('0.85 g ' + num(MX) + ' ' + num(y) + ' ' + num(CW) + ' 0.8 re f 0 g'); y -= 12; }
    function para(s, size, col) { wrap(s, CW, size).forEach(function (l) { need(size + 4); txt(MX, y, l, size, false, 'l', col); y -= size + 3.5; }); y -= 2; }
    function kv(rows) { rows.forEach(function (rw) { var v = cellText(rw[1], f), lines = wrap(v, CW * 0.55, 9.5); need(14 * lines.length); txt(MX, y, rw[0], 9.5, false, 'l', '0.35 g'); lines.forEach(function (l, i) { txt(MX + CW * 0.42, y - i * 12.5, l, 9.5, true); }); y -= 12.5 * Math.max(1, lines.length) + 2.5; }); }
    function table(sec) {
      var n = sec.head.length, wide = n >= 8, size = wide ? 7.3 : 8.6, first = wide ? 0.09 : 0.26, ws = [], rest = (1 - first) / (n - 1), i; for (i = 0; i < n; i++) ws.push(CW * (i === 0 ? first : rest));
      if (sec.id === 'monthly') { ws[1] = CW * 0.11; var rs = (CW - CW * 0.09 - CW * 0.11) / (n - 2); for (i = 2; i < n; i++) ws[i] = rs; }
      var hdr = function () { need(36); var h = sec.head.map(function (t) { return wrap(t, ws[sec.head.indexOf(t)] - 6, size); }), lines = Math.max.apply(null, h.map(function (a) { return a.length; })), hh = lines * (size + 2) + 6; st.push('0.92 0.94 0.97 rg ' + num(MX) + ' ' + num(y - hh + 8) + ' ' + num(CW) + ' ' + num(hh) + ' re f 0 g'); var x = MX; for (var c = 0; c < n; c++) { var al = c === 0 || (sec.id === 'monthly' && c === 1) || typeof (sec.rows[0] || [])[c] === 'string' && c < 1 ? 'l' : 'r'; h[c].forEach(function (l, li) { txt(al === 'l' ? x + 3 : x + ws[c] - 3, y - li * (size + 2), l, size, true, al); }); x += ws[c]; } y -= hh + 2; };
      var row = function (cells, bold) { need(size + 6); var x = MX; for (var c = 0; c < n; c++) { var v = cellText(cells[c], f), al = c === 0 || (sec.id === 'monthly' && c === 1) ? 'l' : 'r'; if (typeof cells[c] === 'string' && c > 0 && sec.id !== 'monthly') al = 'r'; if (v) txt(al === 'l' ? x + 3 : x + ws[c] - 3, y, v, size, bold, al); x += ws[c]; } y -= size + 3.6; };
      hdr(); sec.rows.forEach(function (rw, k) { if (y - size - 6 < MB) { newPage(); hdr(); } if (k % 2) st.push('0.975 g ' + num(MX) + ' ' + num(y - 2.6) + ' ' + num(CW) + ' ' + num(size + 3.6) + ' re f 0 g'); row(rw, false); });
      if (sec.total) { need(size + 10); st.push('0.4 g ' + num(MX) + ' ' + num(y + size - 1) + ' ' + num(CW) + ' 0.6 re f 0 g'); row(sec.total, true); } y -= 4;
      (sec.notes || []).forEach(function (t) { para(t, 8.5, '0.35 g'); });
    }
    function chart(sec) {
      var h = 170, ch = sec.chart, L = 58, T = 8, w = CW - L - 8, hh = h - T - 26, mx = 0, x0 = MX + L, y0; need(h + 40); y -= h; y0 = y + 20;
      ch.series.forEach(function (s) { s.values.forEach(function (v) { if (v > mx) mx = v; }); }); var p = Math.pow(10, Math.floor(Math.log10(mx / 100 || 1))), top = Math.ceil(mx / 100 / p) * p * 100 || 100, Y = ch.years.length - 1;
      for (var g = 0; g <= 4; g++) { var gy = y0 + hh * g / 4; st.push('0.85 G 0.5 w ' + num(x0) + ' ' + num(gy) + ' m ' + num(x0 + w) + ' ' + num(gy) + ' l S'); txt(x0 - 4, gy - 3, f(top * g / 4).replace(/\.00$/, ''), 7, false, 'r', '0.35 g'); }
      for (var k = 0; k <= Y; k += Math.max(1, Math.ceil(Y / 10))) txt(x0 + w * k / (Y || 1), y0 - 11, String(ch.years[k]), 7, false, 'c', '0.35 g'); txt(x0 + w / 2, y0 - 22, 'Loan year', 7.5, false, 'c', '0.35 g');
      var cols = ['0.016 0.231 0.475', '0.70 0.29 0'];
      ch.series.forEach(function (s, si) { var d = ''; s.values.forEach(function (v, k) { d += num(x0 + w * k / (Y || 1)) + ' ' + num(y0 + hh * v / top) + (k ? ' l ' : ' m '); }); st.push(cols[si % 2] + ' RG ' + (si ? '1.6' : '2.2') + ' w ' + (si ? '[4 3] 0 d ' : '[] 0 d ') + d + 'S [] 0 d 0 G 1 w'); });
      var lx = MX + L; ch.series.forEach(function (s, si) { st.push(cols[si % 2] + ' RG 2 w ' + (si ? '[4 3] 0 d ' : '') + num(lx) + ' ' + num(y + h - 4) + ' m ' + num(lx + 22) + ' ' + num(y + h - 4) + ' l S [] 0 d 0 G 1 w'); txt(lx + 26, y + h - 7, s.name, 8); lx += 40 + tw(ascii(s.name), 8); }); y -= 10;
    }
    newPage(); txt(MX, y - 6, title, 18, true, 'l', '0.016 0.231 0.475 rg'); y -= 26; txt(MX, y, 'Calculation date: ' + model.date, 9.5, false, 'l', '0.35 g'); y -= 10;
    model.sections.forEach(function (sec) {
      heading(sec.title); if (sec.kv) kv(sec.kv); else if (sec.chart) chart(sec); else if (sec.head) table(sec); else if (sec.text) sec.text.forEach(function (t) { para('- ' + t, 9, '0.2 g'); });
    });
    var n = pages.length; pages.forEach(function (p, i) { st = p; txt(PW / 2, 24, 'Page ' + (i + 1) + ' of ' + n + '  |  Estimate only; actual lender schedules can differ.', 7.5, false, 'c', '0.4 g'); });
    var objs = [], off = [], out = '%PDF-1.4\n'; var add = function (s) { objs.push(s); return objs.length; };
    add('<< /Type /Catalog /Pages 2 0 R >>'); add('PAGES'); add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'); add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
    var kids = []; pages.forEach(function (p) { var c = p.join('\n'), ci = add('<< /Length ' + c.length + ' >>\nstream\n' + c + '\nendstream'), pi = add('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + PW + ' ' + PH + '] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ' + ci + ' 0 R >>'); kids.push(pi + ' 0 R'); });
    objs[1] = '<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + pages.length + ' >>'; var info = add('<< /Title (' + esc(title) + ') /Producer (Elecmetric Loan Amortization Calculator) >>');
    objs.forEach(function (s, i) { off.push(out.length); out += (i + 1) + ' 0 obj\n' + s + '\nendobj\n'; });
    var xr = out.length; out += 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n'; off.forEach(function (o2) { out += String(o2).padStart(10, '0') + ' 00000 n \n'; });
    out += 'trailer\n<< /Size ' + (objs.length + 1) + ' /Root 1 0 R /Info ' + info + ' 0 R >>\nstartxref\n' + xr + '\n%%EOF\n';
    var b = new Uint8Array(out.length); for (var q = 0; q < out.length; q++) b[q] = out.charCodeAt(q) & 255; return b;
  }

  /* ---------- Excel (.xlsx): a stored zip of OOXML parts ---------- */
  var CRC = (function () { var t = [], c, n, k; for (n = 0; n < 256; n++) { c = n; for (k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(b) { var c = 0xFFFFFFFF; for (var i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function utf8(s) { if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(s); return Uint8Array.from(Buffer.from(s, 'utf8')); }
  function zip(files) {
    var parts = [], cen = [], off = 0, u16 = function (v) { return [v & 255, (v >>> 8) & 255]; }, u32 = function (v) { return [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255]; };
    files.forEach(function (fl) { var nm = utf8(fl[0]), d = utf8(fl[1]), c = crc32(d), h = [0x50, 0x4b, 3, 4].concat(u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(c), u32(d.length), u32(d.length), u16(nm.length), u16(0)); parts.push(Uint8Array.from(h), nm, d); cen.push(Uint8Array.from([0x50, 0x4b, 1, 2].concat(u16(20), u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(c), u32(d.length), u32(d.length), u16(nm.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(off))), nm); off += h.length + nm.length + d.length; });
    var cs = 0; cen.forEach(function (p) { cs += p.length; }); var end = Uint8Array.from([0x50, 0x4b, 5, 6, 0, 0, 0, 0].concat(u16(files.length), u16(files.length), u32(cs), u32(off), u16(0))), all = parts.concat(cen, [end]), n = 0; all.forEach(function (p) { n += p.length; });
    var o = new Uint8Array(n), q = 0; all.forEach(function (p) { o.set(p, q); q += p.length; }); return o;
  }
  function xe(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, ''); }
  function col(i) { return String.fromCharCode(65 + i); }
  function serial(iso) { var p = iso.split('-'); return Math.round((Date.UTC(+p[0], +p[1] - 1, +p[2]) - Date.UTC(1899, 11, 30)) / 86400000); }
  function sheetXml(rows, widths, freeze) {
    var x = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0">' + (freeze ? '<pane ySplit="' + freeze + '" topLeftCell="A' + (freeze + 1) + '" activePane="bottomLeft" state="frozen"/>' : '') + '</sheetView></sheetViews><cols>' + widths.map(function (w, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>'; }).join('') + '</cols><sheetData>';
    rows.forEach(function (rw, ri) { x += '<row r="' + (ri + 1) + '">'; rw.forEach(function (c, ci) { if (c === null || c === undefined || c === '') return; var ref = col(ci) + (ri + 1), v = c.v !== undefined ? c.v : c, s = c.s || 0;
      if (typeof v === 'number') x += '<c r="' + ref + '" s="' + s + '"><v>' + v + '</v></c>'; else x += '<c r="' + ref + '" s="' + s + '" t="inlineStr"><is><t xml:space="preserve">' + xe(v) + '</t></is></c>'; }); x += '</row>'; });
    return x + '</sheetData></worksheet>';
  }
  /* style ids: 0 plain, 1 header (bold, fill, wrap), 2 money #,##0.00, 3 integer, 4 date, 5 bold, 6 title, 7 bold money (totals) */
  function xlsx(model) {
    var sheets = [], cm = function (c) { return { v: c / 100, s: 2 }; };
    var conv = function (c, bold) { if (c === undefined || c === null || c === '') return ''; if (typeof c === 'string') return bold ? { v: c, s: 5 } : c; if (c.m !== undefined) return { v: c.m / 100, s: bold ? 7 : 2 }; if (c.i !== undefined) return { v: c.i, s: 3 }; if (c.d) return { v: serial(c.d), s: 4 }; return ''; };
    var info = [[{ v: model.title, s: 6 }], [{ v: 'Calculation date', s: 5 }, model.date], []];
    model.sections.forEach(function (sec) { if (sec.kv) { info.push([{ v: sec.title, s: 5 }]); sec.kv.forEach(function (kvr) { info.push([kvr[0], conv(kvr[1])]); }); info.push([]); } else if (sec.id === 'notes') { info.push([{ v: sec.title, s: 5 }]); sec.text.forEach(function (t) { info.push([t]); }); } });
    sheets.push(['Summary', sheetXml(info, [38, 46], 0)]);
    var names = { annual: 'Annual', monthly: 'Monthly', extra: 'Extra payments', cmp: 'Comparison' };
    model.sections.forEach(function (sec) { if (!sec.head) return; var rows = [sec.head.map(function (h) { return { v: h, s: 1 }; })]; sec.rows.forEach(function (rw) { rows.push(rw.map(function (c) { return conv(c); })); }); if (sec.total) rows.push(sec.total.map(function (c) { return conv(c, true); })); (sec.notes || []).forEach(function (t, k) { if (!k) rows.push([]); rows.push([t]); });
      sheets.push([names[sec.id] || sec.title, sheetXml(rows, sec.head.map(function (h, i) { return i === 0 ? (sec.id === 'monthly' ? 10 : 24) : sec.id === 'monthly' && i === 1 ? 13 : 20; }), 1)]); });
    var f = [['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' + sheets.map(function (s, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'; }).join('') + '</Types>'],
      ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
      ['xl/workbook.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' + sheets.map(function (s, i) { return '<sheet name="' + xe(s[0]) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join('') + '</sheets></workbook>'],
      ['xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + sheets.map(function (s, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join('') + '<Relationship Id="rId' + (sheets.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'],
      ['xl/styles.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="14"/><color rgb="FF043B79"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE8EEF7"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="8"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment wrapText="1" vertical="center"/></xf><xf numFmtId="4" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="1" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="15" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="4" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>']];
    sheets.forEach(function (s, i) { f.push(['xl/worksheets/sheet' + (i + 1) + '.xml', s[1]]); }); return zip(f);
  }
  var api = { build: build, pdf: pdf, xlsx: xlsx, csv: csv, csvAnnual: csvAnnual, money: money, cellText: cellText, zip: zip, crc32: crc32, DISCLAIMER: DISCLAIMER };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.LoanReport = api;
})(typeof self !== 'undefined' ? self : this);
