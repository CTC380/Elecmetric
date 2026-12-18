/* Elecmetric Dice platform: page script for Mode 08 (Random Decision Tools: coin flip, random numbers, list picker). Inlined after dice_engine.js and dice_ui_common.js.
   All randomness is Web Crypto with rejection sampling (DICE.randBelow); shuffles are Fisher-Yates. Nothing leaves the browser. */
(function () {
  'use strict';
  var D = window.DICE, U = window.DUI, $ = function (id) { return document.getElementById(id); }, esc = U.esc, grp = U.grp;
  var src = null, hist = D.makeHistory(), SKEY = 'elecmetric.dice.rand.settings.v1', TABS = ['coin', 'num', 'list'], tab = 'coin', tally = { n: 0, h: 0 };
  var MAXN = 999999999999999, MAXITEMS = 1000, MAXLEN = 200, DEF = { tab: 'coin', cf: '1', nlo: '1', nhi: '100', nc: '1', nu: false, ns: false, items: '', lm: 'one', ln: '2' };
  try { src = D.cryptoSource(); } catch (e) { src = null; }
  function loadS() { try { var s = JSON.parse(localStorage.getItem(SKEY) || 'null'); if (s && typeof s === 'object') return s; } catch (e) { } return null; }
  function saveS() { try { localStorage.setItem(SKEY, JSON.stringify({ tab: tab, cf: $('cf').value, nlo: $('nlo').value, nhi: $('nhi').value, nc: $('nc').value, nu: $('nu').checked, ns: $('ns').checked, items: $('items').value.slice(0, 60000), lm: $('lm').value, ln: $('ln').value })); } catch (e) { } }
  function applyS(s) { s = s || DEF; ['cf', 'nlo', 'nhi', 'nc', 'ln'].forEach(function (k) { $(k).value = String(s[k] == null ? DEF[k] : s[k]).slice(0, 18); }); $('nu').checked = !!s.nu; $('ns').checked = !!s.ns; $('items').value = String(s.items || '').slice(0, 60000); $('lm').value = /^(one|many|shuffle)$/.test(s.lm) ? s.lm : 'one'; show(TABS.indexOf(s.tab) >= 0 ? s.tab : 'coin', true); lmode(); }
  function show(t, noSave) { tab = t; TABS.forEach(function (k) { var b = $('t-' + k), on = k === t; b.setAttribute('aria-selected', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1; $('p-' + k).hidden = !on; }); if (!noSave) saveS(); }
  function setErr(id, html) { var e = $(id + '-e'); e.innerHTML = html || ''; if (html) $(id).setAttribute('aria-invalid', 'true'); else $(id).removeAttribute('aria-invalid'); return !html; }
  function say(m) { $('say').textContent = m; }
  function push(expr, total, totalText, values) { hist.push({ t: Date.now(), expr: expr, mode: 'sum', total: total, totalText: totalText, values: values.slice(0, 100), src: 'coin' }, 100); }
  function noRng(out) { out.innerHTML = '<p class="err" role="alert">This browser does not provide the Web Crypto API (crypto.getRandomValues), so Elecmetric will not generate random results here rather than use a weaker generator.</p>'; }
  function pct(h, n) { return D.fmtPct(BigInt(h), BigInt(n), 5); }

  /* ---------- coin ---------- */
  function coinSvg(h) { return '<svg class="coin" viewBox="0 0 80 80" role="img" aria-label="' + (h ? 'Heads' : 'Tails') + '"><circle cx="40" cy="40" r="36" class="cb"/><circle cx="40" cy="40" r="29" class="cr"/><text x="40" y="52" text-anchor="middle" font-size="34" font-weight="700" class="cl">' + (h ? 'H' : 'T') + '</text></svg>'; }
  function flip() {
    var out = $('cout'); if (!src) { noRng(out); return; } var r = D.parseIntStrict($('cf').value); if (!r.ok || r.value < 1 || r.value > 1000) { setErr('cf', r.ok ? 'Flip from 1 to 1,000 times.' : esc(r.error)); return; } setErr('cf', ''); saveS();
    var n = r.value, f = [], h = 0, i; for (i = 0; i < n; i++) { var x = D.randBelow(2, src); f.push(x); h += x; }       // 1 = heads
    var t = n - h, run = D.longestRun(f), ex = D.coinExact(n, h); tally.n += n; tally.h += h;
    var big = n === 1 ? (h ? 'Heads' : 'Tails') : grp(h) + ' heads', sub = n === 1 ? 'One flip of a fair coin.' : grp(n) + ' flips: ' + grp(h) + ' heads and ' + grp(t) + ' tails.';
    var html = '<div class="big"><span class="k">' + (n === 1 ? 'Result' : 'Result') + '</span><span class="v">' + esc(big) + '</span><span class="s">' + esc(sub) + '</span></div>';
    if (n === 1) html += '<div class="coinwrap">' + coinSvg(h) + '</div>';
    else {
      html += '<div class="flips" aria-label="Flip sequence">' + f.slice(0, 100).map(function (x) { return '<span class="fl ' + (x ? 'fh' : 'ft') + '">' + (x ? 'H' : 'T') + '</span>'; }).join('') + (n > 100 ? '<span class="more">+ ' + grp(n - 100) + ' more</span>' : '') + '</div>';
      html += '<div class="tw"><table><tbody>' + [['Heads', grp(h) + ' (' + pct(h, n) + ')'], ['Tails', grp(t) + ' (' + pct(t, n) + ')'], ['Expected heads for a fair coin', (n / 2).toString()], ['Longest streak', grp(run) + ' in a row'], ['Chance of exactly ' + grp(h) + ' heads in ' + grp(n) + ' flips', esc(D.fmtPct(ex.exact, ex.total, 5)) + ' (' + esc(D.fracStr(ex.exact, ex.total)) + ')'], ['Chance of a result at least this lopsided (two-sided, exact)', esc(D.fmtPct(ex.twoSided, ex.total, 5))]].map(function (x) { return '<tr><th scope="row">' + x[0] + '</th><td class="kv">' + x[1] + '</td></tr>'; }).join('') + '</tbody></table></div><p class="note">A fair coin rarely lands exactly half and half. A &ldquo;lopsided&rdquo; chance below 5% is unusual, but it still happens to fair coins about 1 time in 20.</p>';
    }
    html += '<p class="note">Since you opened this page: ' + grp(tally.n) + ' flip' + (tally.n === 1 ? '' : 's') + ', ' + grp(tally.h) + ' heads (' + pct(tally.h, tally.n) + ') and ' + grp(tally.n - tally.h) + ' tails.</p><div class="btns"><button type="button" id="ccopy">Copy result</button></div><p class="note" id="cn" role="status"></p>';
    out.innerHTML = html; $('ccopy').onclick = function () { U.copyText(n === 1 ? (h ? 'Heads' : 'Tails') : grp(n) + ' flips: ' + h + ' heads, ' + t + ' tails\n' + f.map(function (x) { return x ? 'H' : 'T'; }).join(''), $('cn')); };
    push(n + ' coin flip' + (n === 1 ? '' : 's'), h, n === 1 ? (h ? 'Heads' : 'Tails') : h + ' heads', f);
    say(n === 1 ? (h ? 'Heads.' : 'Tails.') : grp(h) + ' heads and ' + grp(t) + ' tails in ' + grp(n) + ' flips.');
  }

  /* ---------- random integers ---------- */
  function readNum() {
    var lo = D.parseIntStrict($('nlo').value), hi = D.parseIntStrict($('nhi').value), c = D.parseIntStrict($('nc').value), ok = true;
    ok = setErr('nlo', lo.ok ? (Math.abs(lo.value) > MAXN ? 'Use a number between -999,999,999,999,999 and 999,999,999,999,999.' : '') : esc(lo.error)) && ok;
    ok = setErr('nhi', hi.ok ? (Math.abs(hi.value) > MAXN ? 'Use a number between -999,999,999,999,999 and 999,999,999,999,999.' : (lo.ok && hi.value < lo.value ? 'The highest number must not be below the lowest.' : '')) : esc(hi.error)) && ok;
    ok = setErr('nc', c.ok ? (c.value < 1 || c.value > 1000 ? 'Generate from 1 to 1,000 numbers.' : (ok && $('nu').checked && c.value > hi.value - lo.value + 1 ? 'You asked for ' + grp(c.value) + ' different numbers but only ' + grp(hi.value - lo.value + 1) + ' exist from ' + grp(lo.value) + ' to ' + grp(hi.value) + '.' : '')) : esc(c.error)) && ok;
    return ok ? { lo: lo.value, hi: hi.value, c: c.value, u: $('nu').checked, s: $('ns').checked } : null;
  }
  function gen() {
    var out = $('nout'); if (!src) { noRng(out); return; } var q = readNum(); if (!q) return; saveS(); var a = [], i, n = q.hi - q.lo + 1;
    if (q.u) a = D.pickUnique(q.lo, q.hi, q.c, src); else for (i = 0; i < q.c; i++) a.push(q.lo + D.randBelow(n, src));
    var raw = a.slice(); if (q.s) a.sort(function (x, y) { return x - y; });
    var sum = a.reduce(function (s, x) { return s + BigInt(x); }, 0n), safe = sum >= -9007199254740991n && sum <= 9007199254740991n;
    var html = '<div class="big"><span class="k">' + (q.c === 1 ? 'Random number' : grp(q.c) + ' random numbers') + '</span><span class="v">' + (q.c === 1 ? grp(a[0]) : grp(Math.min.apply(null, a)) + ' &ndash; ' + grp(Math.max.apply(null, a))) + '</span><span class="s">Whole numbers from ' + grp(q.lo) + ' to ' + grp(q.hi) + ', each equally likely' + (q.u ? ', with no repeats' : ', repeats allowed') + '.</span></div>';
    if (q.c > 1) html += '<ol class="nums">' + a.slice(0, 1000).map(function (x) { return '<li>' + grp(x) + '</li>'; }).join('') + '</ol><p class="note">Sum ' + esc(sum.toLocaleString('en-US')) + '. Lowest ' + grp(Math.min.apply(null, a)) + ', highest ' + grp(Math.max.apply(null, a)) + '. ' + (q.s ? 'Sorted from lowest to highest.' : 'Shown in the order drawn.') + '</p>';
    html += '<p class="note">' + (q.c === 1 ? 'Chance of any particular number: 1 in ' + grp(n) + '.' : '') + '</p><div class="btns"><button type="button" id="ncopy">Copy numbers</button></div><p class="note" id="nn" role="status"></p>';
    out.innerHTML = html; $('ncopy').onclick = function () { U.copyText(a.join(q.c > 1 ? ', ' : ''), $('nn')); };
    push('random ' + (q.c > 1 ? q.c + ' ' + (q.u ? 'different ' : '') + 'integers' : 'integer') + ' ' + q.lo + ' to ' + q.hi, safe ? Number(sum) : null, safe ? String(sum) : sum.toString().slice(0, 30), raw);
    say(q.c === 1 ? 'Random number ' + a[0] + '.' : 'Generated ' + q.c + ' random numbers.');
  }

  /* ---------- list picker ---------- */
  function items() { return $('items').value.split(/\r?\n/).map(function (x) { return x.trim(); }).filter(function (x) { return x !== ''; }); }
  function lmode() { $('lnf').hidden = $('lm').value !== 'many'; }
  function pick() {
    var out = $('lout'); if (!src) { noRng(out); return; } var a = items(), ok = true, m = $('lm').value, k = 1;
    var over = a.filter(function (x) { return x.length > MAXLEN; }).length;
    ok = setErr('items', a.length < 2 ? 'Enter at least two choices, one per line.' : a.length > MAXITEMS ? 'Use at most ' + grp(MAXITEMS) + ' choices (you entered ' + grp(a.length) + ').' : over ? over + ' choice' + (over === 1 ? ' is' : 's are') + ' longer than ' + MAXLEN + ' characters.' : '') && ok;
    if (m === 'many') { var r = D.parseIntStrict($('ln').value); ok = setErr('ln', r.ok ? (r.value < 1 || r.value > a.length - 1 ? 'Pick from 1 to ' + Math.max(1, a.length - 1) + ' (you have ' + a.length + ' choices).' : '') : esc(r.error)) && ok; if (r.ok) k = r.value; } else setErr('ln', '');
    if (!ok) return; saveS(); var res, title, sub; var N = a.length;
    if (m === 'one') { res = [a[D.randBelow(N, src)]]; title = 'Winner'; sub = 'Chosen from ' + grp(N) + ' choices, each with a 1 in ' + grp(N) + ' chance.'; }
    else if (m === 'many') { res = D.shuffle(a, src).slice(0, k); title = k + ' chosen'; sub = k + ' different positions drawn from ' + grp(N) + ' choices, every choice equally likely.'; }
    else { res = D.shuffle(a, src); title = 'Random order'; sub = grp(N) + ' choices in a uniformly random order (every one of the ' + (N <= 20 ? grp(Number(Array.from({ length: N }, function (_, i) { return BigInt(i + 1); }).reduce(function (x, y) { return x * y; }, 1n))) : 'N!') + ' orders is equally likely).'; }
    var html = '<div class="big"><span class="k">' + esc(title) + '</span><span class="v pick">' + esc(res[0]) + '</span><span class="s">' + esc(sub) + '</span></div>';
    if (res.length > 1) html += '<ol class="picks">' + res.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>';
    if (new Set(a).size < a.length) html += '<p class="note">Some choices appear more than once, so they are counted as separate entries and are more likely to be picked in total.</p>';
    html += '<div class="btns"><button type="button" id="lcopy">Copy result</button></div><p class="note" id="ln-n" role="status"></p>';
    out.innerHTML = html; $('lcopy').onclick = function () { U.copyText(res.join('\n'), $('ln-n')); }; say(title + ': ' + (res.length > 1 ? res.slice(0, 5).join(', ') + (res.length > 5 ? ' and more' : '') : res[0]) + '.');
  }
  if (!src) { ['cflip', 'ngen', 'lpick'].forEach(function (k) { $(k).disabled = true; }); noRng($('cout')); }
  TABS.forEach(function (k, i) { var b = $('t-' + k); b.addEventListener('click', function () { show(k); }); b.addEventListener('keydown', function (e) { var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); var j = (i + d + 3) % 3; show(TABS[j]); $('t-' + TABS[j]).focus(); } }); });
  $('cflip').addEventListener('click', flip); $('ngen').addEventListener('click', gen); $('lpick').addEventListener('click', pick); $('lm').addEventListener('change', function () { lmode(); saveS(); });
  ['cf', 'nlo', 'nhi', 'nc', 'ln'].forEach(function (k) { $(k).addEventListener('input', saveS); $(k).addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); (k === 'cf' ? flip : k === 'ln' ? pick : gen)(); } }); });
  ['nu', 'ns'].forEach(function (k) { $(k).addEventListener('change', saveS); }); $('items').addEventListener('input', saveS);
  Array.prototype.forEach.call(document.querySelectorAll('[data-cf]'), function (b) { b.addEventListener('click', function () { $('cf').value = b.getAttribute('data-cf'); saveS(); }); });
  Array.prototype.forEach.call(document.querySelectorAll('[data-nr]'), function (b) { b.addEventListener('click', function () { var a = b.getAttribute('data-nr').split('|'); $('nlo').value = a[0]; $('nhi').value = a[1]; $('nc').value = a[2]; $('nu').checked = a[3] === '1'; saveS(); }); });
  $('lsample').addEventListener('click', function () { $('items').value = 'Pizza\nBurgers\nSushi\nTacos\nSalad'; saveS(); });
  applyS(loadS());
})();
