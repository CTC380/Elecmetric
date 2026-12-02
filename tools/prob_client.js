/* Elecmetric Permutation & Combination Calculator: page script for Mode 08 (Combinatorial Probability). Inlined by tools/prob_page.js after tools/combo_engine.js. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, C = window.COMBO, KIND = $('ns-kind'), EV = $('ns-ev'), err = $('ns-err'), out = $('ns-out'), stp = $('ns-steps'), ver = $('ns-verify'), hist = $('ns-hist'), KEY = 'elecmetric.combo.prob.history';
  var F = { a: $('ns-a'), b: $('ns-b'), c: $('ns-c'), d: $('ns-d') }, H = [], last = null, timer = 0;
  var SPEC = {
    hyper: { q: 'Draw without replacement', f: [['Items in all (N)', '52'], ['Wanted items among them (K)', '4'], ['Number drawn (n)', '5'], ['Wanted items drawn (k)', '1']], ev: 1, def: ['52', '4', '5', '1', 'ge'], note: 'Cards, lottery balls, a batch with faulty units: a draw where nothing is put back.' },
    binom: { q: 'Repeated independent trials', f: [['Number of trials (n)', '10'], ['Chance of success each trial (p)', '1/6, 0.25 or 25%'], ['Successes wanted (k)', '3']], ev: 1, def: ['10', '0.5', '3', '', 'eq'], note: 'Coin flips, dice rolls, repeated tests. Every trial has the same chance p.' },
    dice: { q: 'Sum of dice', f: [['Number of dice', '2'], ['Faces per die', '6'], ['Sum (S)', '7']], ev: 1, def: ['2', '6', '7', '', 'eq'], note: 'Fair dice with faces numbered 1 up to the number of faces.' },
    birthday: { q: 'Shared birthday', f: [['People in the group', '23'], ['Days in the year', '365']], ev: 0, def: ['23', '365', '', '', 'eq'], note: 'The chance that at least two people share a day, with all days equally likely.' },
    ratio: { q: 'Favourable over possible', f: [['Favourable outcomes', '4'], ['Possible outcomes (all equally likely)', '52']], ev: 0, def: ['4', '52', '', '', 'eq'], note: 'You already know both counts, for example from Modes 01 to 07. Enter them to get the probability.' }
  };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function note(t) { $('ns-note').textContent = t; }
  function copy(t) { var d = function () { note('Copied'); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(d, d); else { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); d(); } }
  function vals() { return { kind: KIND.value, a: F.a.value, b: F.b.value, c: F.c.value, d: F.d.value, ev: EV.value }; }
  var SYM = { eq: '=', ge: '≥', le: '≤' };
  function lab(x) { var v = [x.a, x.b, x.c, x.d].filter(function (t) { return t !== ''; }).join(', '); return x.kind + ' ' + v + (SPEC[x.kind].ev ? ' ' + SYM[x.ev] : ''); }
  function loadH() { try { var s = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(s)) H = s.filter(function (x) { return x && SPEC[x.kind] && typeof x.a === 'string' && typeof x.b === 'string'; }).slice(0, 10); } catch (e) { H = []; } }
  function saveH() { try { localStorage.setItem(KEY, JSON.stringify(H)); } catch (e) {} }
  function drawH() {
    if (!H.length) { hist.innerHTML = '<p class="note">Your last ten calculations appear here. They are kept only in this browser.</p>'; return; }
    hist.innerHTML = '<ul class="fh">' + H.map(function (x, i) { return '<li><button type="button" class="chipb" data-h="' + i + '" aria-label="Use again: ' + esc(lab(x)) + '">' + esc(lab(x)) + '</button></li>'; }).join('') + '</ul><button type="button" class="btn2" data-act="clearh">Clear history</button>';
  }
  function push(v) { var s = JSON.stringify(v); if (H.length && JSON.stringify(H[0]) === s) return; H.unshift(v); H = H.slice(0, 10); saveH(); drawH(); }
  function table(head, rows) { return '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ' + esc(head.join(', ')) + '"><table class="ns-t"><thead><tr>' + head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>'; }
  function layout() {
    var sp = SPEC[KIND.value], i, ks = ['a', 'b', 'c', 'd'];
    ks.forEach(function (k, ix) { var w = $('ns-f' + k); if (ix < sp.f.length) { w.hidden = false; w.querySelector('label').textContent = sp.f[ix][0]; F[k].placeholder = sp.f[ix][1]; } else { w.hidden = true; F[k].value = ''; } });
    $('ns-fev').hidden = !sp.ev; $('ns-kn').textContent = sp.note;
  }
  function preview() { $('ns-q').textContent = SPEC[KIND.value].q + (last ? '' : ''); }
  function exportText(r) {
    var t = 'Elecmetric Combinatorial Probability (Mode 08)\n' + r.name + '\n' + r.sentence + '\n\nProbability: ' + r.fraction + '\nDecimal: ' + r.decimal + '\nPercentage: ' + r.percent + '\nOdds: ' + r.oneIn + '\nChance of the opposite: ' + r.complement.decimal + ' (' + r.complement.percent + ')\nFavourable count: ' + r.eventCount + '\nTotal count: ' + r.totalCount + '\n';
    if (r.dist) t += '\nDistribution (count out of ' + r.totalCount + ')\n' + r.dist.map(function (x) { return x.x + ': ' + x.count + ' (' + x.percent + ')'; }).join('\n') + '\n';
    t += '\nWorking\n' + r.steps.map(function (s, i) { return (i + 1) + '. ' + s; }).join('\n') + '\n\nChecks\n' + r.verify.map(function (c) { return (c[1] ? 'PASS ' : 'FAIL ') + c[0]; }).join('\n') + '\n\nCalculated exactly with whole-number (BigInt) arithmetic at elecmetric.com\n';
    return t;
  }
  function show(r, v) {
    err.textContent = ''; err.classList.remove('ns-hint'); Object.keys(F).forEach(function (k) { F[k].classList.remove('bad'); });
    last = r; last.vals = v;
    var h = '<div class="res"><div class="big" aria-label="Result">' + esc(r.percent) + '</div><div class="sub">' + esc(r.sentence) + '</div>';
    h += '<div class="ns-act"><button type="button" class="btn2" data-copy="pct">Copy percentage</button><button type="button" class="btn2" data-copy="dec">Copy decimal</button><button type="button" class="btn2" data-copy="frac">Copy exact fraction</button><button type="button" class="btn2" data-act="export">Download working (.txt)</button></div>';
    h += '<ul class="ns-facts"><li>Exact fraction: <b>' + esc(r.fraction) + '</b></li><li>Decimal: <b>' + esc(r.decimal) + '</b></li><li>Odds: <b>' + esc(r.oneIn) + '</b></li><li>Opposite event: <b>' + esc(r.complement.percent) + '</b> (' + esc(r.complement.decimal) + ')</li><li>Favourable : unfavourable = <b>' + esc(r.oddsFor) + '</b></li>';
    if (r.threshold) h += '<li>Smallest group with a 50% or better chance: <b>' + r.threshold + ' people</b></li>';
    h += '</ul>';
    if (r.dist) {
      var vk = r.kind === 'dice' ? 'Sum' : 'Successes';
      h += '<h3 class="rh">Full distribution' + (r.distTotalRows > r.dist.length ? ' (rows ' + r.distFrom + ' to ' + r.distTo + ' of ' + r.distLo + ' to ' + r.distHi + ')' : '') + '</h3>' + table([vk, 'Count', 'Probability', 'Chart'], r.dist.map(function (x) { return '<tr' + (x.hit ? ' class="cu"' : '') + '><td>' + x.x + '</td><td class="r">' + esc(C.cutg(x.count, 30)) + '</td><td class="r">' + esc(x.percent) + '</td><td><span class="bar" style="width:' + Math.max(x.bar, x.bar > 0 ? 1 : 0) + '%"></span></td></tr>'; }));
      h += '<p class="note">Highlighted rows are in the event. Each count is out of ' + esc(C.cutg(r.totalCount, 40)) + ' equally likely cases, and the bars are scaled to the largest row.</p>';
    }
    out.innerHTML = h + '</div>';
    stp.innerHTML = '<ol class="steps">' + r.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>';
    ver.innerHTML = '<ul class="vl">' + r.verify.map(function (c) { return '<li>' + (c[1] ? '✔ ' : '✘ ') + esc(c[0]) + '</li>'; }).join('') + '</ul><p class="note">' + (r.verifyOk ? 'Every check passed. Each one reaches the answer by a different route from the main calculation.' : 'A check failed. Do not rely on this result.') + '</p>';
    push(v); note(r.sentence);
  }
  function fail(r) {
    Object.keys(F).forEach(function (k) { F[k].classList.toggle('bad', r.field === k); });
    err.textContent = r.error || r.hint || ''; err.classList.toggle('ns-hint', !!r.empty);
    out.innerHTML = ''; ver.innerHTML = ''; last = null; stp.innerHTML = '<p class="note">Fill in the fields to see the working.</p>';
  }
  function run() { var v = vals(), r = C.solveProb(v); preview(); if (r.ok) show(r, v); else fail(r); }
  function later() { clearTimeout(timer); timer = setTimeout(run, 220); }
  function setVals(v) { KIND.value = v.kind; layout(); F.a.value = v.a; F.b.value = v.b; F.c.value = v.c || ''; F.d.value = v.d || ''; EV.value = v.ev || 'eq'; run(); }
  function defaults() { var d = SPEC[KIND.value].def; F.a.value = d[0]; F.b.value = d[1]; F.c.value = d[2]; F.d.value = d[3]; EV.value = d[4]; }
  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('#ns button') : null; if (!b) return;
    if (b.dataset.ex !== undefined) { var p = b.dataset.ex.split('|'); setVals({ kind: p[0], a: p[1], b: p[2], c: p[3], d: p[4], ev: p[5] }); return; }
    if (b.dataset.h !== undefined) { var x = H[+b.dataset.h]; if (x) setVals(x); return; }
    if (b.dataset.copy && last) { copy(b.dataset.copy === 'pct' ? last.percent : b.dataset.copy === 'dec' ? last.decimal : last.num + '/' + last.den); return; }
    var a = b.dataset.act; if (!a) return;
    if (a === 'reset') { KIND.value = 'hyper'; layout(); defaults(); run(); }
    else if (a === 'clearall') { Object.keys(F).forEach(function (k) { F[k].value = ''; }); run(); F.a.focus(); }
    else if (a === 'clearh') { H = []; saveH(); drawH(); }
    else if (a === 'export' && last) { try { var bl = new Blob([exportText(last)], { type: 'text/plain' }), u = URL.createObjectURL(bl), l = document.createElement('a'); l.href = u; l.download = 'combinatorial-probability-' + last.kind + '.txt'; document.body.appendChild(l); l.click(); document.body.removeChild(l); setTimeout(function () { URL.revokeObjectURL(u); }, 500); } catch (e2) { copy(exportText(last)); } }
  });
  KIND.addEventListener('change', function () { layout(); defaults(); run(); }); EV.addEventListener('change', run);
  Object.keys(F).forEach(function (k) { F[k].addEventListener('input', later); F[k].addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); run(); } }); });
  loadH(); drawH(); KIND.value = 'hyper'; layout(); defaults(); run();
})();
