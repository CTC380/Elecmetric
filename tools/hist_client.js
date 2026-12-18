/* Elecmetric Dice platform: page script for Mode 07 (Dice Roll History). Inlined after dice_engine.js and dice_ui_common.js.
   Reads and writes the history shared by every dice mode (localStorage key elecmetric.dice.history.v1). Nothing leaves the browser. */
(function () {
  'use strict';
  var D = window.DICE, U = window.DUI, $ = function (id) { return document.getElementById(id); }, esc = U.esc, grp = U.grp, L = D.LIMITS;
  var hist = D.makeHistory(), PAGE = 25, page = 0, src = null, confirmClear = false, msgT = 0;
  var SRC = { roller: 'Dice Roller', polyhedral: 'Polyhedral', rpg: 'RPG Dice', comb: 'Keep / Drop', hist: 'Roll History', coin: 'Decision tools' };
  try { src = D.cryptoSource(); } catch (e) { src = null; }
  function all() { return hist.load(); }
  function fmtT(t) { try { return new Date(t).toLocaleString(); } catch (e) { return ''; } }
  function say(m) { $('msg').textContent = m; clearTimeout(msgT); msgT = setTimeout(function () { $('msg').textContent = ''; }, 6000); }
  function num(x) { return typeof x.total === 'number' && isFinite(x.total); }
  function filtered(a) { var e = $('fe').value, s = $('fs').value; return a.filter(function (x) { return (e === '' || x.expr === e) && (s === '' || (x.src || 'other') === s); }); }
  function theory(expr) {
    try { var p = D.parseNotation(expr); if (!p.ok) return null; try { var d = D.exprDist(p), st = D.distStats(d); return { mean: st.mean, sd: st.sd }; } catch (e) { if (!(e && e.tooLarge)) throw e; }
      if (p.terms.every(function (x) { return x.kind === 'const' || !x.keep; })) { var m = 0, v = 0; p.terms.forEach(function (x) { if (x.kind === 'const') m += x.sign * x.value; else { m += x.sign * x.n * (x.s + 1) / 2; v += x.n * (x.s * x.s - 1) / 12; } }); return { mean: m, sd: Math.sqrt(v) }; } } catch (e) { }
    return null;
  }
  function r(x, k) { return String(Math.round(x * Math.pow(10, k)) / Math.pow(10, k)); }
  function stats(a) { var n = 0, s = 0, mn = Infinity, mx = -Infinity; a.forEach(function (x) { if (num(x)) { n++; s += x.total; if (x.total < mn) mn = x.total; if (x.total > mx) mx = x.total; } }); return { n: n, sum: s, mean: n ? s / n : 0, min: mn, max: mx }; }
  function syncFilters(a) {
    var e = $('fe'), s = $('fs'), ev = e.value, sv = s.value, exprs = [], srcs = [];
    a.forEach(function (x) { if (exprs.indexOf(x.expr) < 0) exprs.push(x.expr); var k = x.src || 'other'; if (srcs.indexOf(k) < 0) srcs.push(k); });
    e.innerHTML = '<option value="">All expressions</option>' + exprs.map(function (x) { return '<option value="' + esc(x) + '">' + esc(x) + '</option>'; }).join(''); e.value = exprs.indexOf(ev) >= 0 ? ev : '';
    s.innerHTML = '<option value="">All dice modes</option>' + srcs.map(function (x) { return '<option value="' + esc(x) + '">' + esc(SRC[x] || x) + '</option>'; }).join(''); s.value = srcs.indexOf(sv) >= 0 ? sv : '';
  }
  function render() {
    var a = all(); syncFilters(a); var f = filtered(a), st = stats(f), pages = Math.max(1, Math.ceil(f.length / PAGE)); if (page >= pages) page = pages - 1;
    $('count').textContent = a.length + ' of ' + L.MAX_HISTORY + ' stored';
    if (!a.length) { $('sum').innerHTML = '<p class="empty">No rolls stored yet. Roll some dice below or in any other dice mode and they will appear here. History stays in this browser only.</p>'; $('list').innerHTML = ''; $('per').innerHTML = ''; $('pager').innerHTML = ''; setDisabled(true); return; }
    setDisabled(false);
    $('sum').innerHTML = '<div class="big"><span class="k">Total score</span><span class="v">' + grp(st.sum) + '</span><span class="s">' + grp(st.n) + ' roll' + (st.n === 1 ? '' : 's') + ' shown' + (f.length !== st.n ? ' (' + (f.length - st.n) + ' with a total too large to add are left out)' : '') + (st.n ? '. Average ' + r(st.mean, 4) + ', lowest ' + grp(st.min) + ', highest ' + grp(st.max) + '.' : '.') + '</span></div>';
    // per-expression table
    var by = {}, order = []; f.forEach(function (x) { if (!by[x.expr]) { by[x.expr] = []; order.push(x.expr); } by[x.expr].push(x); });
    $('per').innerHTML = '<h3>By expression</h3><div class="tw"><table><thead><tr><th>Expression</th><th class="n">Rolls</th><th class="n">Total score</th><th class="n">Average</th><th class="n">Lowest</th><th class="n">Highest</th><th class="n">Exact average</th></tr></thead><tbody>' + order.map(function (e) { var s = stats(by[e]), t = theory(e); return '<tr><td><code>' + esc(e) + '</code></td><td class="n">' + by[e].length + '</td><td class="n">' + (s.n ? grp(s.sum) : '-') + '</td><td class="n">' + (s.n ? r(s.mean, 3) : '-') + '</td><td class="n">' + (s.n ? grp(s.min) : '-') + '</td><td class="n">' + (s.n ? grp(s.max) : '-') + '</td><td class="n">' + (t ? r(t.mean, 3) : '-') + '</td></tr>'; }).join('') + '</tbody></table></div><p class="note">The exact average comes from the probability engine. With only a few rolls the observed average will differ from it. That is chance, not a fault. Mode 05 shows how it settles with more rolls.</p>';
    var rows = f.slice(page * PAGE, page * PAGE + PAGE);
    $('list').innerHTML = f.length ? '<h3>Rolls, newest first</h3><div class="tw"><table><thead><tr><th class="n">#</th><th>When</th><th>Expression</th><th>Individual results</th><th class="n">Total</th><th>From</th><th><span class="sr">Delete</span></th></tr></thead><tbody>' + rows.map(function (x, i) { var idx = a.indexOf(x), vv = x.values.length > 20 ? x.values.slice(0, 20).join(', ') + ', ... (' + x.values.length + ' shown)' : x.values.join(', '); return '<tr><td class="n">' + (f.length - (page * PAGE + i)) + '</td><td>' + esc(fmtT(x.t)) + '</td><td><code>' + esc(x.expr) + '</code></td><td class="vv">' + esc(vv) + '</td><td class="n"><b>' + esc(x.totalText || x.total) + '</b></td><td>' + esc(SRC[x.src] || x.src || 'Other') + '</td><td><button type="button" class="del" data-t="' + x.t + '" data-e="' + esc(x.expr) + '" aria-label="Delete this roll of ' + esc(x.expr) + '">Delete</button></td></tr>'; }).join('') + '</tbody></table></div>' : '<p class="empty">No rolls match these filters.</p>';
    $('pager').innerHTML = pages > 1 ? '<div class="btns"><button type="button" id="pp"' + (page === 0 ? ' disabled' : '') + '>Previous</button><span class="note">Page ' + (page + 1) + ' of ' + pages + '</span><button type="button" id="pn"' + (page >= pages - 1 ? ' disabled' : '') + '>Next</button></div>' : '';
    if ($('pp')) { $('pp').onclick = function () { page--; render(); }; $('pn').onclick = function () { page++; render(); }; }
    Array.prototype.forEach.call(document.querySelectorAll('.del'), function (b) { b.onclick = function () { var t = +b.getAttribute('data-t'), e = b.getAttribute('data-e'), cur = all(), k = -1, i; for (i = 0; i < cur.length; i++) if (cur[i].t === t && cur[i].expr === e) { k = i; break; } if (k >= 0) { cur.splice(k, 1); hist.save(cur); say('Roll deleted.'); render(); } }; });
  }
  function setDisabled(on) { ['csv', 'json', 'clear'].forEach(function (k) { $(k).disabled = on; }); }
  function dl(name, text, type) { try { var u = URL.createObjectURL(new Blob([text], { type: type })), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(u); }, 500); } catch (e) { say('Download was blocked by the browser.'); } }
  function q(s) { s = String(s); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
  function csv() { var f = filtered(all()).slice().reverse(), rows = ['number,time_iso,expression,individual_results,total,source']; f.forEach(function (x, i) { rows.push([i + 1, new Date(x.t).toISOString(), q(x.expr), q(x.values.join(' ')), q(x.totalText || x.total), q(x.src || '')].join(',')); }); dl('dice-roll-history.csv', rows.join('\n') + '\n', 'text/csv'); say('Downloaded ' + f.length + ' roll' + (f.length === 1 ? '' : 's') + ' as CSV.'); }
  function okEntry(x) { return x && typeof x === 'object' && typeof x.t === 'number' && isFinite(x.t) && typeof x.expr === 'string' && x.expr.length > 0 && x.expr.length <= 200 && ((typeof x.total === 'number' && isFinite(x.total)) || (x.total === null && typeof x.totalText === 'string' && x.totalText.length <= 400)) && Array.isArray(x.values) && x.values.length <= 100 && x.values.every(function (v) { return typeof v === 'number' && isFinite(v); }); }
  function clean(x) { var o = { t: x.t, expr: x.expr, mode: 'sum', total: x.total, values: x.values.slice(0, 100) }; if (x.total === null) o.totalText = x.totalText; else o.totalText = String(x.total); if (typeof x.src === 'string') o.src = x.src.slice(0, 20).replace(/[^a-z0-9_-]/gi, ''); return o; }
  function importJson(text) {
    var data; try { data = JSON.parse(text); } catch (e) { say('That file is not valid JSON, so nothing was imported.'); return; }
    if (!Array.isArray(data)) { say('The file must contain a list of rolls, as exported by this page. Nothing was imported.'); return; }
    var good = data.filter(okEntry).map(clean), bad = data.length - good.length, cur = all(), seen = {}, added = 0;
    cur.forEach(function (x) { seen[x.t + '|' + x.expr + '|' + x.total] = 1; });
    good.forEach(function (x) { var k = x.t + '|' + x.expr + '|' + x.total; if (!seen[k]) { seen[k] = 1; cur.push(x); added++; } });
    cur.sort(function (a, b) { return b.t - a.t; }); var kept = cur.slice(0, L.MAX_HISTORY); hist.save(kept);
    say('Imported ' + added + ' new roll' + (added === 1 ? '' : 's') + (bad ? '; skipped ' + bad + ' invalid entr' + (bad === 1 ? 'y' : 'ies') : '') + (cur.length > L.MAX_HISTORY ? '; only the newest ' + L.MAX_HISTORY + ' are kept' : '') + '.'); render();
  }
  function quick() {
    if (!src) return; var p = D.parseNotation($('qx').value), qn = D.parseIntStrict($('qn').value), bad = false;
    if (!p.ok) { $('qx-e').textContent = p.error; $('qx').setAttribute('aria-invalid', 'true'); bad = true; } else { $('qx-e').textContent = ''; $('qx').removeAttribute('aria-invalid'); }
    if (!qn.ok || qn.value < 1 || qn.value > 20) { $('qn-e').textContent = qn.ok ? 'Roll between 1 and 20 times.' : qn.error; $('qn').setAttribute('aria-invalid', 'true'); bad = true; } else { $('qn-e').textContent = ''; $('qn').removeAttribute('aria-invalid'); }
    if (bad) return; var now = Date.now(), i, last = 0;
    for (i = 0; i < qn.value; i++) { var res = D.rollExpr(p, src), vals = [].concat.apply([], res.terms.filter(function (t) { return t.kind === 'dice'; }).map(function (t) { return t.values.filter(function (_, k) { return t.kept[k]; }).slice(0, 100); })).slice(0, 100); hist.push({ t: now + i, expr: p.canonical, mode: 'sum', total: res.total, totalText: String(res.total), values: vals, src: 'hist' }, L.MAX_HISTORY); last = res.total; }
    say(qn.value === 1 ? 'Rolled ' + p.canonical + ' and got ' + last + '.' : 'Rolled ' + p.canonical + ' ' + qn.value + ' times. The last total was ' + last + '.'); page = 0; render();
  }
  if (!src) { $('qx-e').textContent = 'This browser does not provide the Web Crypto API, so rolling is disabled here. Existing history can still be viewed.'; $('qroll').disabled = true; }
  $('qroll').addEventListener('click', quick); ['qx', 'qn'].forEach(function (k) { $(k).addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); quick(); } }); });
  $('fe').addEventListener('change', function () { page = 0; render(); }); $('fs').addEventListener('change', function () { page = 0; render(); });
  $('csv').addEventListener('click', csv); $('json').addEventListener('click', function () { var f = filtered(all()); dl('dice-roll-history.json', JSON.stringify(f, null, 1), 'application/json'); say('Downloaded ' + f.length + ' roll' + (f.length === 1 ? '' : 's') + ' as JSON.'); });
  $('imp').addEventListener('change', function () { var f = $('imp').files[0]; if (!f) return; if (f.size > 2000000) { say('That file is too large for a roll history.'); $('imp').value = ''; return; } var rd = new FileReader(); rd.onload = function () { importJson(String(rd.result)); }; rd.onerror = function () { say('The file could not be read.'); }; rd.readAsText(f); $('imp').value = ''; });
  $('clear').addEventListener('click', function () { var b = $('clear'); if (!confirmClear) { confirmClear = true; b.textContent = 'Really clear all? Click again'; setTimeout(function () { confirmClear = false; b.textContent = 'Clear all history'; }, 4000); return; } confirmClear = false; b.textContent = 'Clear all history'; hist.clear(); page = 0; say('History cleared.'); render(); });
  window.addEventListener('storage', function (e) { if (e.key === null || /history/.test(e.key || '')) render(); });
  render();
})();
