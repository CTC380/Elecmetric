/* Elecmetric Ratio Calculator: page script for Mode 05 (Engineering Ratio Analysis). Inlined by tools/ratio_eng_page.js after tools/quad_engine.js, tools/ratio_engine.js and tools/ratio_eng_engine.js. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, E = window.RatioEng, out = $('ns-out'), stp = $('ns-steps'), ver = $('ns-verify'), err = $('ns-err'), KEY = 'elecmetric.ratio.engineering.history';
  var tool = 'ct', last = null, H = [], timer = 0;
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function note(t) { $('ns-note').textContent = t; }
  function copy(t) { var d = function () { note('Copied'); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(d, d); else { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); d(); } }
  function loadH() { try { var s = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(s)) H = s.filter(function (x) { return x && x.f && typeof x.f === 'object' && typeof x.t === 'string'; }).slice(0, 10); } catch (e) { H = []; } }
  function saveH() { try { localStorage.setItem(KEY, JSON.stringify(H)); } catch (e) {} }
  function drawH() {
    var h = $('ns-hist');
    if (!H.length) { h.innerHTML = '<p class="note">Your last ten calculations appear here. They are kept only in this browser.</p>'; return; }
    h.innerHTML = '<ul class="fh">' + H.map(function (x, i) { return '<li><button type="button" class="chipb" data-h="' + i + '" aria-label="Use again: ' + esc(x.t) + '">' + esc(x.t) + '</button></li>'; }).join('') + '</ul><button type="button" class="btn2" data-act="clearh">Clear history</button>';
  }
  function push(x) { if (H.length && JSON.stringify(H[0].f) === JSON.stringify(x.f)) return; H.unshift(x); H = H.slice(0, 10); saveH(); drawH(); }
  function drawFields(vals) {
    var d = E.TOOLS[tool], html = '';
    d.fields.forEach(function (f) {
      var v = vals && vals[f[0]] !== undefined ? vals[f[0]] : f[2];
      if (f[3]) html += '<div class="ns-f"><label for="f-' + f[0] + '" class="ns-l">' + esc(f[1]) + '</label><select id="f-' + f[0] + '" class="ns-sel" data-k="' + f[0] + '">' + f[3].map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === v ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select></div>';
      else html += '<div class="ns-f"><label for="f-' + f[0] + '" class="ns-l">' + esc(f[1]) + '</label><input id="f-' + f[0] + '" class="ns-in" data-k="' + f[0] + '" type="text" inputmode="' + (f[0] === 'r' || f[0] === 'scale' ? 'text' : 'decimal') + '" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" aria-describedby="ns-err" value="' + esc(v) + '"></div>';
    });
    $('ns-fields').innerHTML = html;
    $('ns-ex').innerHTML = d.examples.map(function (e, i) { return '<button type="button" class="chipb" data-ex="' + i + '">' + esc(e[0]) + '</button>'; }).join('');
    Array.prototype.forEach.call(document.querySelectorAll('#ns-fields [data-k]'), function (el) { el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', render); });
  }
  function vals() { var o = { tool: tool }; Array.prototype.forEach.call(document.querySelectorAll('#ns-fields [data-k]'), function (el) { o[el.dataset.k] = el.value; }); return o; }
  function table(head, rows) { return '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ' + esc(head.join(', ')) + '"><table class="ns-t"><thead><tr>' + head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.map(function (r) { return '<tr><td>' + esc(r[0]) + '</td><td class="r">' + esc(r[1]) + '</td></tr>'; }).join('') + '</tbody></table></div>'; }
  function flag(t, hot) { return '<span class="ns-flag' + (hot ? ' r' : '') + '">' + esc(t) + '</span>'; }
  function mark(field) { Array.prototype.forEach.call(document.querySelectorAll('#ns-fields [data-k]'), function (el) { var bad = field && el.dataset.k === field; el.classList.toggle('bad', !!bad); el.setAttribute('aria-invalid', bad ? 'true' : 'false'); }); }
  function render() {
    var v = vals(), r = E.analyse(v);
    $('ns-q').textContent = E.TOOLS[tool].name;
    if (!r.ok) { mark(r.field); err.textContent = r.error; err.classList.toggle('ns-hint', !!r.empty); out.innerHTML = ''; stp.innerHTML = ''; ver.innerHTML = ''; last = null; return; }
    mark(''); err.textContent = ''; err.classList.remove('ns-hint');
    out.innerHTML = '<div class="res"><div class="big"><span class="rbig">' + esc(r.headline) + '</span>' + (r.verifyOk ? flag('Verified', false) : flag('Check failed', true)) + '<button type="button" class="btn2" data-copy="' + esc(r.summary) + '" aria-label="Copy the whole result">Copy result</button></div></div>' +
      (r.warnings.length ? '<p class="note ns-warn">' + r.warnings.map(esc).join(' ') + '</p>' : '') + table(['Quantity', 'Value'], r.rows) +
      (r.repr.length ? '<h3>Ratio, fraction and percentage are different things</h3>' + table(['Representation', 'Value'], r.repr) + '<p class="note">A ratio of A : B compares part with part. “A as a percentage of B” is not “A as a share of the total”.</p>' : '') +
      '<p class="note">' + r.notes.map(esc).join(' ') + '</p><div class="ns-act"><button type="button" class="btn2" data-act="save">Save as .txt</button><button type="button" class="btn2" data-act="print">Print</button></div>';
    stp.innerHTML = '<ol class="steps">' + r.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>';
    ver.innerHTML = '<p>' + (r.verifyOk ? flag('Verified', false) + ' Every check below agrees with the result.' : flag('Check failed', true) + ' A check did not agree. Please report these inputs.') + '</p><ul class="vl">' + r.verify.map(function (x) { return '<li>' + (x[1] ? '✓ ' : '✗ ') + esc(x[0]) + '</li>'; }).join('') + '</ul>';
    last = { f: v, t: E.TOOLS[tool].name + ': ' + r.headline, text: r.summary };
    clearTimeout(timer); timer = setTimeout(function () { if (last) push(last); }, 1500);
  }
  function setTool(t, vals2) { tool = t; $('ns-tool').value = t; drawFields(vals2); render(); }
  function saveTxt() { if (!last) return; var b = new Blob([last.text + '\n\nCalculated in the browser by Elecmetric Ratio Calculator (' + location.href.split('#')[0] + ').\n'], { type: 'text/plain;charset=utf-8' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'engineering-ratio.txt'; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(a.href); }, 500); }
  $('ns-tool').addEventListener('change', function () { setTool($('ns-tool').value); });
  $('ns').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.copy) { copy(b.dataset.copy); return; }
    if (b.dataset.h) { var x = H[+b.dataset.h]; if (x) setTool(x.f.tool, x.f); return; }
    if (b.dataset.ex) { var ex = E.TOOLS[tool].examples[+b.dataset.ex]; if (ex) setTool(tool, ex[1]); return; }
    if (b.dataset.act === 'print') { window.print(); return; }
    if (b.dataset.act === 'save') { saveTxt(); return; }
    if (b.dataset.act === 'clearh') { H = []; saveH(); drawH(); return; }
    if (b.dataset.act === 'reset') { setTool(tool); }
  });
  var qs = (location.hash || '').replace('#', ''); if (E.TOOLS[qs]) tool = qs;
  loadH(); drawH(); setTool(tool);
})();
