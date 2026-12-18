/* Elecmetric Base64 toolkit, Mode 08 (Batch Converter): page script. Needs B64 (base64_engine.js) and B64BATCH (b64_batch_engine.js).
   Everything stays in this page: nothing is stored or sent, decoded text is shown as escaped text only, files are read with the File API in this browser. */
(function () {
  'use strict';
  var B = window.B64, X = window.B64BATCH;
  function $(id) { return document.getElementById(id); }
  var srcEl = $('ns-src'), dirEl = $('ns-dir'), varEl = $('ns-var'), padEl = $('ns-pad'), profEl = $('ns-prof'), sepEl = $('ns-sep'), custEl = $('ns-custom'), escEl = $('ns-esc'), inEl = $('ns-in'), filesEl = $('ns-files'),
    qEl = $('ns-q'), errEl = $('ns-err'), statsEl = $('ns-stats'), outEl = $('ns-out'), noteEl = $('ns-note'), notesEl = $('ns-notes');
  var S = { rows: [], files: [], tok: 0, skipped: [] }, SHOW = 300, timer;
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function F(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function cut(s, n) { s = String(s); return s.length > n ? s.slice(0, n - 1) + '…' : s; }
  function status(kind, msg) { errEl.textContent = msg || ''; errEl.className = 'note ns-msg' + (kind === 'ok' ? ' okm' : kind === 'info' ? ' infom' : ''); }
  function stat(a) { return '<div class="b64st">' + a.map(function (x) { return '<div class="st"><div class="sk">' + esc(x[0]) + '</div><div class="sv">' + esc(x[1]) + '</div></div>'; }).join('') + '</div>'; }
  function say(m) { noteEl.textContent = ''; setTimeout(function () { noteEl.textContent = m; }, 30); }
  function opts() { return { dir: dirEl.value, variant: varEl.value, pad: padEl.checked, profile: profEl.value, charset: 'utf-8' }; }
  function table(head, rows, label) { return '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ' + esc(label) + '"><table class="ns-t"><thead><tr>' + head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>'; }
  function sync() {
    var files = srcEl.value === 'files', dec = dirEl.value === 'dec';
    $('ns-textw').hidden = files; $('ns-filew').hidden = !files; $('ns-dirw').hidden = files; $('ns-profw').hidden = files || !dec; $('ns-sepw').hidden = files; $('ns-customw').hidden = files || sepEl.value !== 'custom'; $('ns-escw').hidden = files || !dec;
    $('ns-act-text').hidden = files; $('ns-act-files').hidden = !files;
    qEl.textContent = files ? 'Batch: files to Base64' : (dec ? 'Batch: decode Base64 items to text' : 'Batch: encode text items to Base64');
  }
  function clearOut() { outEl.innerHTML = ''; statsEl.innerHTML = ''; notesEl.innerHTML = ''; S.rows = []; }
  function sepVal() { return sepEl.value === 'custom' ? (custEl.value ? { custom: custEl.value } : 'line') : sepEl.value; }
  function runText() {
    var t = inEl.value, items, rows, sm, dec = dirEl.value === 'dec', html;
    clearOut();
    if (!t) { status('', 'Paste one item per line and the results appear here.'); return; }
    if (t.length > B.MAX_TEXT_CHARS) { status('err', 'That is ' + F(t.length) + ' characters; this page converts up to ' + F(B.MAX_TEXT_CHARS) + ' at a time. Split the list in two.'); return; }
    items = X.split(t, sepVal());
    if (items.length > X.MAX_ITEMS) { status('err', 'That is ' + F(items.length) + ' items; this page converts up to ' + F(X.MAX_ITEMS) + ' at a time.'); return; }
    rows = X.convert(items, opts()); S.rows = rows; sm = X.summary(rows);
    status(sm.failed ? 'err' : 'ok', sm.failed ? sm.failed + ' of ' + sm.total + ' items could not be ' + (dec ? 'decoded' : 'encoded') + '. The first is item ' + sm.firstFailed + '. In the copied text and the TXT file their lines are left empty so line numbers still match; the CSV and JSON files carry the error text.' : 'All ' + F(sm.total) + ' items were ' + (dec ? 'decoded' : 'encoded') + '.');
    statsEl.innerHTML = stat([['Items', F(sm.total)], ['Converted', F(sm.ok)], ['Failed', F(sm.failed)], ['Format', (varEl.value === 'url' ? 'Base64URL' : 'Standard Base64') + (padEl.checked ? ', padded' : ', no padding')]]);
    html = rows.slice(0, SHOW).map(function (r) {
      return '<tr' + (r.ok ? '' : ' class="cu"') + '><td>' + r.n + '</td><td class="r">' + esc(cut(X.escLine(r.input), 70)) + '</td><td class="r">' + esc(cut(X.escLine(r.output), 90)) + '</td><td>' + (r.ok ? '✓ ' + (r.notes && r.notes.length ? esc(r.notes.join(' ')) : 'ok') : '✗ ' + esc(r.error)) + '</td></tr>';
    });
    outEl.innerHTML = table(['#', 'Input', 'Output', 'Status'], html, 'batch results') + (rows.length > SHOW ? '<p class="note">The table shows the first ' + SHOW + ' of ' + F(rows.length) + ' items. Copy and the downloads include all of them.</p>' : '');
    if (dec) notesEl.innerHTML = '<p class="note">' + (profEl.value === 'lenient' ? 'Compatibility mode ignores spaces, tabs and line breaks inside an item, accepts missing padding and non-canonical last characters, and reports each adjustment in the Status column.' : 'Strict mode rejects any character outside the alphabet, wrong padding, spaces and non-canonical last characters.') + '</p>';
  }
  function readFile(f) { return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(new Uint8Array(r.result)); }; r.onerror = rej; r.readAsArrayBuffer(f); }); }
  function runFiles() {
    var list = Array.prototype.slice.call(filesEl.files || []), tok = ++S.tok, total = 0, use = [], skipped = [], p;
    clearOut(); S.files = []; S.skipped = [];
    if (!list.length) { status('', 'Choose several files and each is converted to Base64 in your browser.'); return; }
    list.forEach(function (f) {
      if (use.length >= X.MAX_FILES) skipped.push(f.name + ': more than ' + X.MAX_FILES + ' files');
      else if (f.size > B.MAX_FILE_BYTES) skipped.push(f.name + ': ' + B.humanSize(f.size) + ' is over the ' + B.humanSize(B.MAX_FILE_BYTES) + ' limit per file');
      else if (total + f.size > X.MAX_TOTAL_BYTES) skipped.push(f.name + ': the total would pass ' + B.humanSize(X.MAX_TOTAL_BYTES));
      else { use.push(f); total += f.size; }
    });
    status('info', 'Reading ' + use.length + ' file' + (use.length === 1 ? '' : 's') + '…');
    p = use.reduce(function (acc, f) { return acc.then(function (rows) { return readFile(f).then(function (b) { if (tok !== S.tok) return rows; rows.push(X.fileRow(f.name, b, { variant: varEl.value, pad: padEl.checked })); return rows; }); }); }, Promise.resolve([]));
    p.then(function (rows) {
      if (tok !== S.tok) return; S.files = rows; S.skipped = skipped;
      status(skipped.length ? 'err' : 'ok', skipped.length ? rows.length + ' converted, ' + skipped.length + ' skipped: ' + skipped.join('; ') + '.' : rows.length + ' file' + (rows.length === 1 ? '' : 's') + ' converted.');
      statsEl.innerHTML = stat([['Files', F(rows.length)], ['Original size', B.humanSize(rows.reduce(function (a, r) { return a + r.size; }, 0))], ['Base64 size', B.humanSize(rows.reduce(function (a, r) { return a + r.base64.length; }, 0))], ['Format', (varEl.value === 'url' ? 'Base64URL' : 'Standard Base64') + (padEl.checked ? ', padded' : ', no padding')]]);
      outEl.innerHTML = table(['File', 'Real type (from bytes)', 'Size', 'Base64 characters', 'Base64 (start)', ''], rows.map(function (r, i) { return '<tr><td class="r">' + esc(r.name) + (r.renamed ? ' <span class="ns-flag">name made safe</span>' : '') + '</td><td>' + esc(r.type) + '</td><td>' + esc(B.humanSize(r.size)) + '</td><td>' + F(r.base64.length) + '</td><td class="r">' + esc(cut(r.base64, 44)) + '</td><td><button type="button" class="btn2" data-act="one" data-i="' + i + '">Download .txt</button></td></tr>'; }), 'file results');
    }, function () { if (tok === S.tok) status('err', 'The browser could not read one of the files. It may have been moved or be locked by another program.'); });
  }
  function run() { sync(); if (srcEl.value === 'files') runFiles(); else runText(); }
  function save(name, content, mime) { var b = new Blob([content], { type: mime }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
  function copy(t) {
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { say('Copied.'); }, fb); else fb();
    function fb() { var ta = document.createElement('textarea'); ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); say('Copied.'); } catch (e) { say('Copy failed: select the text in the table instead.'); } ta.remove(); }
  }
  var SAMPLE = { enc: 'Dog\nDo\nDogs\nHello, World!\nनमस्ते दुनिया\n€ 100 😀', dec: 'RG9n\nRG8=\nRG9ncw==\nSGVsbG8sIFdvcmxkIQ==\nZh==\nYQ' };
  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-act]') : null, a, esc1 = escEl.checked && dirEl.value === 'dec';
    if (!b || !$('ns').contains(b)) return; a = b.getAttribute('data-act');
    if (a === 'sample') { inEl.value = SAMPLE[dirEl.value]; run(); }
    else if (a === 'clear') { inEl.value = ''; custEl.value = ''; filesEl.value = ''; clearOut(); S.files = []; status('', ''); }
    else if (a === 'copy') { if (S.rows.length) copy(X.outputsText(S.rows, esc1)); else say('Nothing to copy yet.'); }
    else if (a === 'txt') { if (S.rows.length) save('batch-output.txt', X.outputsText(S.rows, esc1) + '\n', 'text/plain;charset=utf-8'); else say('Nothing to download yet.'); }
    else if (a === 'csv') { if (S.rows.length) save('batch-results.csv', X.toCsv(S.rows), 'text/csv;charset=utf-8'); else say('Nothing to download yet.'); }
    else if (a === 'json') { if (S.rows.length) save('batch-results.json', X.toJson(S.rows), 'application/json'); else say('Nothing to download yet.'); }
    else if (a === 'fjson') { if (S.files.length) save('files-base64.json', X.filesManifest(S.files), 'application/json'); else say('Nothing to download yet.'); }
    else if (a === 'ftsv') { if (S.files.length) save('files-base64.tsv', X.filesTsv(S.files), 'text/tab-separated-values;charset=utf-8'); else say('Nothing to download yet.'); }
    else if (a === 'one') { var r = S.files[+b.getAttribute('data-i')]; if (r) save(r.name + '.base64.txt', r.base64, 'text/plain;charset=utf-8'); }
  });
  [srcEl, dirEl, varEl, padEl, profEl, sepEl, escEl].forEach(function (el) { el.addEventListener('change', function () { if (el === dirEl && inEl.value === SAMPLE.enc && dirEl.value === 'dec') inEl.value = SAMPLE.dec; run(); }); });
  custEl.addEventListener('input', run); filesEl.addEventListener('change', run);
  inEl.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(run, inEl.value.length > 200000 ? 300 : 0); });
  run();
})();
