/* Elecmetric Base64 toolkit, Mode 08 (Batch Converter) engine. Global B64BATCH in the browser, module.exports in Node. Needs B64 (base64_engine.js). No network, nothing stored.
   Every item is converted on its own with the shared byte-based engine; one bad item never stops the others and failures are reported per item with their position. */
(function (root) {
  'use strict';
  var B = root.B64 || require('./base64_engine.js');
  var MAX_ITEMS = 100000, MAX_FILES = 200, MAX_TOTAL_BYTES = 100 * 1024 * 1024;
  /* sep: 'line' (one item per line), 'blank' (blocks separated by blank lines), or {custom: 'text'} */
  function split(text, sep) {
    var t = String(text === undefined || text === null ? '' : text).replace(/\r\n|\r/g, '\n'), a;
    if (t === '') return [];
    if (sep && sep.custom) { a = t.split(sep.custom); }
    else if (sep === 'blank') { a = t.replace(/^\n+|\n+$/g, '').split(/\n[ \t]*\n+/); }
    else { a = t.split('\n'); if (a.length && a[a.length - 1] === '') a.pop(); }
    return a;
  }
  /* reversible one-line form: \ \n \r \t and other control characters become escapes */
  function escLine(s) { return String(s).replace(/[\\\u0000-\u001f\u007f]/g, function (c) { return c === '\\' ? '\\\\' : c === '\n' ? '\\n' : c === '\r' ? '\\r' : c === '\t' ? '\\t' : '\\u' + ('0000' + c.charCodeAt(0).toString(16)).slice(-4); }); }
  function one(item, o) {
    var cs = o.charset || 'utf-8', v = o.variant === 'url' ? 'url' : 'std', r, d, t, notes = [];
    if (o.dir === 'dec') {
      d = B.decodeBytes(item, o.profile === 'lenient' ? { variant: v, whitespace: 'ignore', padding: 'optional', canonical: 'ignore' } : { variant: v, whitespace: 'reject', padding: o.pad === false ? 'forbidden' : 'required', canonical: 'require' });
      if (!d.ok) return { ok: false, output: '', error: d.error, pos: d.pos || 0, code: d.code };
      if (d.notes && d.notes.length) notes = d.notes.slice();
      t = B.decodeText(d.bytes, cs, { lossy: false });
      if (!t.ok) return { ok: false, output: '', error: t.error, pos: 0, code: t.code || 'text' };
      return { ok: true, output: t.text, notes: notes, bytes: d.bytes.length };
    }
    r = B.encodeText(item, cs);
    if (!r.ok) return { ok: false, output: '', error: r.error, pos: r.pos || 0, code: r.code };
    return { ok: true, output: B.encodeBytes(r.bytes, { variant: v, pad: o.pad !== false }), notes: notes, bytes: r.bytes.length };
  }
  function convert(items, o) {
    return items.map(function (it, i) { var r = one(it, o); r.n = i + 1; r.input = it; return r; });
  }
  function summary(rows) { var bad = rows.filter(function (r) { return !r.ok; }); return { total: rows.length, ok: rows.length - bad.length, failed: bad.length, firstFailed: bad.length ? bad[0].n : 0 }; }
  /* one output per line, in input order; a failed item leaves an EMPTY line so line numbers still match the input */
  function outputsText(rows, escape) { return rows.map(function (r) { return !r.ok ? '' : escape ? escLine(r.output) : r.output; }).join('\n'); }
  function csvCell(s) { s = String(s); return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
  function toCsv(rows) { return ['n,input,output,status,error'].concat(rows.map(function (r) { return [r.n, r.input, r.output, r.ok ? 'ok' : 'error', r.ok ? '' : r.error].map(csvCell).join(','); })).join('\r\n') + '\r\n'; }
  function toJson(rows) { return JSON.stringify(rows.map(function (r) { var o = { n: r.n, input: r.input, output: r.output, ok: r.ok }; if (!r.ok) { o.error = r.error; if (r.pos) o.position = r.pos; } return o; }), null, 2); }
  /* files */
  function fileRow(name, bytes, o) {
    var s = B.sanitizeFilename(name, 'file'), d = B.detect(bytes), v = o && o.variant === 'url' ? 'url' : 'std', pad = !(o && o.pad === false);
    return { name: s.name, renamed: s.changed, size: bytes.length, type: d.kind === 'empty' ? 'empty file' : d.name, mime: d.mime, base64: B.encodeBytes(bytes, { variant: v, pad: pad, wrap: (o && o.wrap) || 0 }) };
  }
  function filesManifest(rows) { return JSON.stringify(rows.map(function (r) { return { name: r.name, size: r.size, type: r.type, mime: r.mime, base64: r.base64 }; }), null, 2); }
  function filesTsv(rows) { return rows.map(function (r) { return r.name.replace(/[\t\r\n]/g, ' ') + '\t' + r.base64; }).join('\n') + (rows.length ? '\n' : ''); }
  var api = { MAX_ITEMS: MAX_ITEMS, MAX_FILES: MAX_FILES, MAX_TOTAL_BYTES: MAX_TOTAL_BYTES, split: split, escLine: escLine, one: one, convert: convert, summary: summary, outputsText: outputsText, toCsv: toCsv, toJson: toJson, fileRow: fileRow, filesManifest: filesManifest, filesTsv: filesTsv };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.B64BATCH = api;
})(typeof window !== 'undefined' ? window : globalThis);
