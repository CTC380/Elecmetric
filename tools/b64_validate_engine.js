/* Elecmetric Base64 toolkit: validator engine (Mode 07). Global B64VAL in the browser, module.exports in Node. Needs B64 (base64_engine.js).
   analyze(text, cfg)  -> a full report: every check evaluated on its own (not just the first failure), the decoded bytes when (and only when) the text is valid,
                          every normalisation that was applied, and an explicit repair suggestion. Arbitrary characters are NEVER discarded silently.
   cfg: {variant:'std'|'url'|'auto', whitespace:'reject'|'ignore', padding:'required'|'optional'|'forbidden', canonical:'require'|'ignore', unwrap:true|false, lineMax:0|n}
   PROFILES: std (RFC 4648 section 4, strict), url (RFC 4648 section 5), mime (RFC 2045 line-wrapped), lenient (compatibility)
   jwt(text)           -> the three dot-separated Base64URL parts of a JSON Web Token, each validated and decoded (the signature is NOT verified)
   No network access, nothing is stored, nothing is rendered or run here. */
(function (root) {
  'use strict';
  var B = typeof module !== 'undefined' && module.exports ? require('./base64_engine.js') : root.B64;
  var PROFILES = {
    std: { variant: 'std', whitespace: 'reject', padding: 'required', canonical: 'require', unwrap: false, lineMax: 0 },
    url: { variant: 'url', whitespace: 'reject', padding: 'optional', canonical: 'require', unwrap: false, lineMax: 0 },
    mime: { variant: 'std', whitespace: 'ignore', padding: 'required', canonical: 'require', unwrap: true, lineMax: 76 },
    lenient: { variant: 'auto', whitespace: 'ignore', padding: 'optional', canonical: 'ignore', unwrap: true, lineMax: 0 }
  };
  var STDI = B.STD, URLI = B.URLS;
  function F(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function plural(n, w) { return F(n) + ' ' + w + (n === 1 ? '' : 's'); }
  /* characters that look like whitespace or are invisible but are NOT the four whitespace characters Base64 decoders may ignore */
  function invisible(c) { return c === 0xA0 || c === 0xAD || c === 0x0B || c === 0x0C || c === 0x85 || c === 0x1680 || (c >= 0x2000 && c <= 0x200F) || c === 0x2028 || c === 0x2029 || (c >= 0x202A && c <= 0x202F) || c === 0x205F || c === 0x2060 || c === 0x3000 || c === 0xFEFF; }
  function chAt(s, i) { var c = s.charCodeAt(i); return c >= 0xD800 && c <= 0xDBFF && i + 1 < s.length && s.charCodeAt(i + 1) >= 0xDC00 && s.charCodeAt(i + 1) <= 0xDFFF ? s.slice(i, i + 2) : s.charAt(i); }
  function lineCol(s, i) { var line = 1, last = -1, k; for (k = 0; k < i; k++) { var c = s.charCodeAt(k); if (c === 10 || (c === 13 && s.charCodeAt(k + 1) !== 10)) { line++; last = k; } } return { line: line, col: i - last }; }
  function show(s, sp) { return String(s).replace(sp ? /[\u0000-\u0020\u007F-\u009F\u00A0\u00AD\u200B-\u200F\u2028\u2029\u202A-\u202F\u2060\u3000\uFEFF]/g : /[\u0000-\u001F\u007F-\u009F\u00A0\u00AD\u200B-\u200F\u2028\u2029\u202A-\u202F\u2060\u3000\uFEFF]/g, function (c) { var n = c.charCodeAt(0); return n === 10 ? '\u21B5' : n === 13 ? '\u240D' : n === 9 ? '\u21E5' : n === 32 ? '\u00B7' : '\u2039U+' + ('0000' + n.toString(16).toUpperCase()).slice(-4) + '\u203A'; }); }
  function context(s, i, len) { len = len || 1; var a = Math.max(0, i - 20), z = Math.min(s.length, i + len + 20); return { before: (a > 0 ? '…' : '') + show(s.slice(a, i), true), ch: show(s.slice(i, i + len), true), after: show(s.slice(i + len, z), true) + (z < s.length ? '…' : '') }; }

  /* take the Base64 out of a Data URL, a PEM block or a quoted JSON string, and say so */
  function unwrap(text) {
    var m, t = String(text), j;
    m = /^\s*data:([^,;]*)((?:;[^,;]*)*?)(;base64)?,/i.exec(t);
    if (m) {
      if (!m[3]) return { kind: 'dataurl', error: 'This is a Data URL without “;base64”. Its data is percent-encoded text, not Base64.', mime: m[1] };
      return { kind: 'dataurl', text: t.slice(m[0].length), mime: m[1] || 'text/plain', detail: 'Data URL (' + (m[1] || 'text/plain') + '): the “' + show(m[0].replace(/^\s+/, '')) + '” prefix was removed', offset: m[0].length };
    }
    m = /^\s*-----BEGIN ([A-Z0-9 ]{1,60})-----[ \t]*\r?\n?([\s\S]*?)\r?\n?-----END \1-----\s*$/.exec(t);
    if (m) return { kind: 'pem', text: m[2], label: m[1], detail: 'PEM block “' + m[1] + '”: the BEGIN and END lines were removed', offset: t.indexOf(m[2]) };
    m = /^\s*"((?:[^"\\]|\\[\s\S])*)"\s*$/.exec(t);
    if (m) { try { j = JSON.parse('"' + m[1] + '"'); return { kind: 'json', text: j, detail: 'JSON string: the quotes were removed and escapes (such as \\/ and \\n) were resolved', offset: 1 }; } catch (e) { return null; } }
    return null;
  }

  function jwt(text) {
    var t = String(text).replace(/^\s+|\s+$/g, ''), parts, out = [], i, names = ['Header', 'Payload', 'Signature'], r, js, o;
    if (!/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+(\.[A-Za-z0-9_-]*)?$/.test(t)) return null;
    parts = t.split('.');
    for (i = 0; i < parts.length; i++) {
      r = analyze(parts[i], { variant: 'url', whitespace: 'reject', padding: 'forbidden', canonical: 'require', unwrap: false, lineMax: 0 }, true);
      o = { name: names[i], chars: parts[i].length, ok: r.ok || r.empty, error: r.ok || r.empty ? null : (r.findings.filter(function (f) { return f.level === 'error'; })[0] || { msg: 'Not valid Base64URL.' }).msg, bytes: r.ok ? r.bytes.length : 0, json: null };
      if (r.ok && i < 2) { js = B.decodeText(r.bytes, 'utf-8'); if (js.ok) { try { o.json = JSON.parse(js.text); o.pretty = JSON.stringify(o.json, null, 2); } catch (e) { o.jsonError = 'The decoded text is not valid JSON.'; } } else o.jsonError = 'The decoded bytes are not valid UTF-8 text.'; }
      out.push(o);
    }
    var warn = [];
    if (out[0].json && typeof out[0].json === 'object' && out[0].json) { var alg = out[0].json.alg; if (typeof alg === 'string' && alg.toLowerCase() === 'none') warn.push('The header says alg “none”: the token is unsigned. A server must never accept it as proof of identity.'); }
    if (out.length === 2) warn.push('There is no third part, so this token has no signature (it may be an unsecured JWT).');
    if (out[2] && out[2].chars === 0) warn.push('The signature part is empty: the token is unsigned.');
    var times = [];
    if (out[1] && out[1].json && typeof out[1].json === 'object' && out[1].json) ['iat', 'nbf', 'exp'].forEach(function (k) { var v = out[1].json[k]; if (typeof v === 'number' && isFinite(v) && Math.abs(v) < 8.64e12) times.push([k, new Date(v * 1000).toISOString()]); });
    return { parts: out, warnings: warn, times: times, allOk: out.every(function (p) { return p.ok; }), note: 'Only the Base64URL structure and the JSON were checked. The signature was not verified: that needs the key.' };
  }

  function analyze(text, cfg, quiet) {
    cfg = Object.assign({}, PROFILES.std, cfg || {});
    var orig = String(text === undefined || text === null ? '' : text), s = orig, un = null, notes = [], findings = [], checks = [], res, i, n, c, ch, v;
    res = { ok: false, empty: false, cfg: cfg, notes: notes, findings: findings, checks: checks, bytes: null, text: orig, unwrapped: null, jwt: null, fix: null, variant: null };
    if (orig === '' || (!/\S/.test(orig) && cfg.whitespace === 'ignore')) { res.empty = true; return res; }
    if (cfg.unwrap) {
      un = unwrap(orig);
      if (un && un.error) { findings.push({ level: 'error', code: 'unwrap', msg: un.error + ' Decode it with percent-decoding first, or use Mode 05 (Data URL Generator) to see how Data URLs are built.' }); res.unwrapped = un; return finish(res, orig); }
      if (un) { s = un.text; res.unwrapped = { kind: un.kind, detail: un.detail, mime: un.mime, label: un.label }; notes.push('Extracted from a ' + un.detail + '. Positions below refer to the extracted text.'); res.text = s; }
    }
    n = s.length;
    var cnt = { alnum: 0, ws: 0, sp: 0, tab: 0, cr: 0, lf: 0 }, plus = [], slash = [], dash = [], under = [], pads = [], bad = [], inv = [], after = [], wsFirst = -1, firstPad = -1, lastBody = -1, bodyOrder = [];
    for (i = 0; i < n; i++) {
      ch = chAt(s, i); c = ch.charCodeAt(0); if (ch.length === 2) { bad.push({ pos: i + 1, ch: ch }); i++; continue; }
      if (c === 32 || c === 9 || c === 10 || c === 13) { cnt.ws++; if (c === 32) cnt.sp++; else if (c === 9) cnt.tab++; else if (c === 10) cnt.lf++; else cnt.cr++; if (wsFirst < 0) wsFirst = i; continue; }
      if (c === 61) { if (firstPad < 0) firstPad = i; pads.push(i); continue; }
      if ((c >= 65 && c <= 90) || (c >= 97 && c <= 122) || (c >= 48 && c <= 57)) { cnt.alnum++; lastBody = i; if (firstPad >= 0) after.push(i); continue; }
      if (c === 43) { plus.push(i); lastBody = i; if (firstPad >= 0) after.push(i); continue; }
      if (c === 47) { slash.push(i); lastBody = i; if (firstPad >= 0) after.push(i); continue; }
      if (c === 45) { dash.push(i); lastBody = i; if (firstPad >= 0) after.push(i); continue; }
      if (c === 95) { under.push(i); lastBody = i; if (firstPad >= 0) after.push(i); continue; }
      if (invisible(c)) inv.push({ pos: i + 1, ch: ch }); else bad.push({ pos: i + 1, ch: ch });
    }
    /* alphabet */
    var hasStd = plus.length + slash.length > 0, hasUrl = dash.length + under.length > 0, variant = cfg.variant, wrong = [], mixed = false;
    if (variant === 'auto') { if (hasStd && hasUrl) { mixed = true; variant = plus.length + slash.length >= dash.length + under.length ? 'std' : 'url'; } else variant = hasUrl ? 'url' : 'std'; }
    var other = variant === 'std' ? dash.concat(under) : plus.concat(slash); other.sort(function (a, b) { return a - b; }); other.forEach(function (p) { wrong.push({ pos: p + 1, ch: s.charAt(p) }); });
    res.variant = variant;
    var body = cnt.alnum + plus.length + slash.length + dash.length + under.length, np = pads.length, r4 = body % 4, need = r4 === 0 ? 0 : 4 - r4;
    res.counts = { total: n, body: body, pads: np, whitespace: cnt.ws, spaces: cnt.sp, tabs: cnt.tab, cr: cnt.cr, lf: cnt.lf, invalid: bad.length, invisible: inv.length, wrongAlphabet: wrong.length };
    function list(a, k) { var l = a.slice(0, k || 5).map(function (e) { return show(e.ch, true) + ' at ' + e.pos; }).join(', '); return l + (a.length > (k || 5) ? ' and ' + (a.length - (k || 5)) + ' more' : ''); }
    function chk(id, label, state, detail) { checks.push({ id: id, label: label, state: state, detail: detail }); if (state === 'fail') findings.push({ level: 'error', code: id, msg: detail }); }
    /* 1 characters */
    var charBad = bad.concat(inv).sort(function (a, b) { return a.pos - b.pos; });
    res.invalid = charBad; res.wrong = wrong;
    if (charBad.length) {
      var f0 = charBad[0], hint = inv.length ? ' Invisible characters like these are often added by copy and paste from web pages, chat apps and PDFs.' : '';
      chk('characters', 'Only Base64 characters', 'fail', plural(charBad.length, 'character') + ' outside the Base64 alphabet: ' + list(charBad) + '.' + hint); res.firstError = { pos: f0.pos, ctx: context(s, f0.pos - 1, f0.ch.length) };
    } else chk('characters', 'Only Base64 characters', 'pass', 'Every character is a letter, digit, + / - _ , = or an allowed space or line break.');
    /* 2 alphabet variant */
    if (mixed) chk('alphabet', 'One alphabet only', 'fail', 'The text mixes standard characters (+ /) and URL-safe characters (- _), which no Base64 variant allows. Standard characters: ' + (plus.length + slash.length) + ', URL-safe: ' + (dash.length + under.length) + '. First of each: position ' + (Math.min.apply(null, plus.concat(slash)) + 1) + ' and ' + (Math.min.apply(null, dash.concat(under)) + 1) + '.');
    else if (wrong.length) chk('alphabet', 'Matches the chosen alphabet', 'fail', plural(wrong.length, 'character') + ' from the ' + (variant === 'std' ? 'Base64URL (- _)' : 'standard (+ /)') + ' alphabet in ' + (variant === 'std' ? 'standard' : 'Base64URL') + ' text: ' + list(wrong) + '. Convert them (- ↔ +, _ ↔ /) or choose the other alphabet.');
    else chk('alphabet', 'Matches the chosen alphabet', 'pass', cfg.variant === 'auto' ? (hasUrl ? 'Detected Base64URL (uses - or _).' : hasStd ? 'Detected standard Base64 (uses + or /).' : 'Only letters and digits: valid in both alphabets.') : (variant === 'std' ? 'Standard alphabet (RFC 4648 section 4).' : 'Base64URL alphabet (RFC 4648 section 5).'));
    if (!res.firstError && (mixed || wrong.length)) { var w0 = mixed ? Math.min.apply(null, (variant === 'std' ? dash.concat(under) : plus.concat(slash))) : wrong[0].pos - 1; res.firstError = { pos: w0 + 1, ctx: context(s, w0, 1) }; }
    /* 3 whitespace */
    if (cnt.ws) {
      var kinds = [cnt.sp && plural(cnt.sp, 'space'), cnt.tab && plural(cnt.tab, 'tab'), cnt.lf && plural(cnt.lf, 'line feed'), cnt.cr && plural(cnt.cr, 'carriage return')].filter(Boolean).join(', ');
      if (cfg.whitespace === 'ignore') { checks.push({ id: 'whitespace', label: 'Whitespace', state: 'info', detail: kinds + ' ignored, as the profile allows. Whitespace carries no data.' }); notes.push(kinds + ' ignored (whitespace handling is set to ignore).'); }
      else { chk('whitespace', 'No whitespace', 'fail', 'The text has ' + kinds + ', first at position ' + (wsFirst + 1) + '. Strict decoding does not allow whitespace or line breaks. Set whitespace handling to “ignore” (this page will then report it) or use the repair below.'); if (!res.firstError || wsFirst + 1 < res.firstError.pos) res.firstError = { pos: wsFirst + 1, ctx: context(s, wsFirst, 1) }; }
    } else checks.push({ id: 'whitespace', label: 'No whitespace', state: 'pass', detail: 'No spaces, tabs or line breaks.' });
    /* 4 padding position */
    if (after.length) { chk('padding-position', 'Padding only at the end', 'fail', 'A Base64 character follows the “=” padding that starts at position ' + (firstPad + 1) + ' (first one at position ' + (after[0] + 1) + '). Padding may only appear at the very end. If this is several Base64 strings joined together, decode each one separately: one decode of the joined text would give wrong bytes.'); if (!res.firstError || after[0] + 1 < res.firstError.pos) res.firstError = { pos: after[0] + 1, ctx: context(s, after[0], 1) }; }
    else checks.push({ id: 'padding-position', label: 'Padding only at the end', state: np ? 'pass' : 'info', detail: np ? 'All ' + np + ' “=” are at the end.' : 'There is no padding.' });
    /* 5 length */
    if (r4 === 1) { chk('length', 'Valid length', 'fail', 'There ' + (body === 1 ? 'is 1 Base64 character' : 'are ' + F(body) + ' Base64 characters') + ', and ' + F(body) + ' modulo 4 is 1. A single leftover character carries only 6 bits, less than one byte, so the data is truncated or damaged.'); if (!res.firstError) res.firstError = { pos: lastBody + 1, ctx: context(s, lastBody, 1) }; }
    else checks.push({ id: 'length', label: 'Valid length', state: 'pass', detail: F(body) + ' characters: ' + (r4 === 0 ? 'a whole number of 4-character groups.' : 'ends with a group of ' + r4 + ' characters (' + (r4 === 2 ? '1 byte' : '2 bytes') + ').') });
    /* 6 padding count */
    if (!after.length && r4 !== 1) {
      if (cfg.padding === 'forbidden') { if (np) { chk('padding', 'Padding', 'fail', 'The text ends with ' + plural(np, '“=” padding character') + ' (first at position ' + (firstPad + 1) + '), but this setting does not allow padding (unpadded Base64URL, as in JSON Web Tokens). Remove the = signs or allow padding.'); res.firstError = res.firstError || { pos: firstPad + 1, ctx: context(s, firstPad, 1) }; } else checks.push({ id: 'padding', label: 'Padding', state: 'pass', detail: 'No padding, as required.' }); }
      else if (np && np !== need) { chk('padding', 'Padding', 'fail', (r4 === 0 ? 'The length is already a multiple of 4, so no “=” is allowed, but ' + np + ' were found' : 'This length needs ' + need + ' “=” padding character' + (need === 1 ? '' : 's') + ', but ' + np + (np === 1 ? ' was' : ' were') + ' found') + ' at position ' + (firstPad + 1) + '.'); res.firstError = res.firstError || { pos: firstPad + 1, ctx: context(s, firstPad, 1) }; }
      else if (!np && need && cfg.padding === 'required') { chk('padding', 'Padding', 'fail', 'The data has ' + F(body) + ' characters; padded Base64 needs a multiple of 4, so ' + need + ' “=” padding character' + (need === 1 ? ' is' : 's are') + ' missing at the end.'); res.firstError = res.firstError || { pos: n + 1, ctx: { before: '…' + show(s.slice(Math.max(0, n - 20))), ch: '⟨end⟩', after: '' } }; }
      else if (!np && need) { checks.push({ id: 'padding', label: 'Padding', state: 'info', detail: 'Padding is missing (' + need + ' “=” assumed). That is accepted here: it is normal for Base64URL and JWT.' }); notes.push('Padding was missing: ' + need + ' “=” assumed.'); }
      else checks.push({ id: 'padding', label: 'Padding', state: 'pass', detail: np ? np + ' “=” is correct for this length.' : 'No padding is needed: the length is a multiple of 4.' });
    } else checks.push({ id: 'padding', label: 'Padding', state: 'na', detail: 'Not checked until the problems above are fixed.' });
    /* 7 canonical bits */
    var lastVal = lastBody >= 0 ? (variant === 'std' ? STDI : URLI).indexOf(s.charAt(lastBody)) : -1, nonCanon = false;
    if (!charBad.length && !wrong.length && !mixed && r4 !== 1 && !after.length && lastVal >= 0) { if (r4 === 2 && (lastVal & 15)) nonCanon = true; if (r4 === 3 && (lastVal & 3)) nonCanon = true; }
    if (r4 === 1 || charBad.length || wrong.length || mixed || after.length) checks.push({ id: 'canonical', label: 'Unused bits are zero', state: 'na', detail: 'Not checked until the problems above are fixed.' });
    else if (r4 === 0) checks.push({ id: 'canonical', label: 'Unused bits are zero', state: 'pass', detail: 'The length is a multiple of 4: there are no unused bits.' });
    else if (nonCanon) {
      var unused = r4 === 2 ? 4 : 2, mask = r4 === 2 ? 15 : 3;
      if (cfg.canonical === 'require') { chk('canonical', 'Unused bits are zero', 'fail', 'The last character ‘' + s.charAt(lastBody) + '’ at position ' + (lastBody + 1) + ' has non-zero unused bits (' + unused + ' bits, value ' + (lastVal & mask) + '). A standard encoder always writes zeros there (RFC 4648 section 3.5), so this text was not produced by a canonical encoder, and several different strings would decode to the same bytes.'); res.firstError = res.firstError || { pos: lastBody + 1, ctx: context(s, lastBody, 1) }; }
      else { checks.push({ id: 'canonical', label: 'Unused bits are zero', state: 'info', detail: 'The last character has non-zero unused bits. Accepted here (the bits are dropped when decoding).' }); notes.push('The last character has non-zero unused bits; they were dropped when decoding.'); }
    } else checks.push({ id: 'canonical', label: 'Unused bits are zero', state: 'pass', detail: 'The ' + (r4 === 2 ? '4' : '2') + ' unused bits in the last character are zero.' });
    /* 8 line structure */
    if (cnt.ws && cfg.whitespace === 'ignore') {
      var lines = s.replace(/(\r\n|\n|\r)$/, '').split(/\r\n|\n|\r/), lens = lines.map(function (l) { return l.replace(/[ \t]/g, '').length; }), mx = Math.max.apply(null, lens), crlf = (s.match(/\r\n/g) || []).length, lf = (s.match(/(^|[^\r])\n/g) || []).length, cr = (s.match(/\r(?!\n)/g) || []).length, kindsEol = (crlf ? 1 : 0) + (lf ? 1 : 0) + (cr ? 1 : 0), uniform = lens.slice(0, -1).every(function (l) { return l === lens[0]; }) && lens[lens.length - 1] <= lens[0];
      res.lines = { count: lines.length, max: mx, first: lens[0], uniform: lens.length > 1 && uniform, crlf: crlf, lf: lf, cr: cr };
      if (lens.length > 1) {
        var warns = [];
        if (cfg.lineMax && mx > cfg.lineMax) warns.push('The longest line has ' + mx + ' characters; RFC 2045 (MIME) limits lines to ' + cfg.lineMax + '.');
        if (!uniform) warns.push('The lines are not all the same length (all but the last should match), so this looks hand-edited or damaged.');
        if (kindsEol > 1) warns.push('Line endings are mixed (' + [crlf && crlf + ' CRLF', lf && lf + ' LF', cr && cr + ' CR'].filter(Boolean).join(', ') + ').');
        checks.push({ id: 'lines', label: 'Line structure', state: warns.length ? 'warn' : 'pass', detail: lines.length + ' lines of up to ' + mx + ' characters' + (warns.length ? '. ' + warns.join(' ') : ', all equal except the last, ' + (crlf ? 'CRLF' : lf ? 'LF' : 'CR') + ' line endings.') });
        warns.forEach(function (w) { findings.push({ level: 'warn', code: 'lines', msg: w }); });
      }
    }
    /* JWT hint */
    var j = quiet ? null : jwt(orig);
    if (j) { res.jwt = j; findings.push({ level: 'info', code: 'jwt', msg: 'This looks like a JSON Web Token: three Base64URL parts separated by dots. The dots are not Base64 characters, so the text as a whole is not one Base64 string. Each part is checked separately below.' }); }
    if (!quiet && un && un.kind === 'dataurl' && un.mime) { /* mime compared after decoding */ }
    var fails = checks.filter(function (k) { return k.state === 'fail'; }).length;
    if (!fails) {
      var norm = s.replace(/[ \t\r\n]/g, ''), d = B.decodeBytes(norm, { variant: variant, whitespace: 'reject', padding: cfg.padding === 'forbidden' ? 'forbidden' : cfg.padding, canonical: cfg.canonical === 'ignore' ? 'ignore' : 'require' });
      if (!d.ok) { findings.push({ level: 'error', code: 'internal', msg: 'Internal check disagreed: ' + d.error }); res.ok = false; }
      else {
        res.ok = true; res.bytes = d.bytes;
        var canon = B.encodeBytes(d.bytes, { variant: variant, pad: cfg.padding === 'forbidden' ? false : cfg.padding === 'required' ? true : np > 0 });
        res.canonical = canon;
        if (canon !== s) res.fix = { kind: 'canonical', text: canon, steps: ['Wrote the decoded bytes in canonical form: no whitespace or line breaks, the correct padding for the setting, and zero unused bits.'] };
        if (res.unwrapped && res.unwrapped.kind === 'dataurl') { var dt = B.detect(d.bytes); res.detected = dt; if (dt.by === 'signature' && res.unwrapped.mime && res.unwrapped.mime.toLowerCase() !== dt.mime && !(dt.mime === 'text/plain')) findings.push({ level: 'warn', code: 'mime', msg: 'The Data URL says ' + res.unwrapped.mime + ' but the bytes look like ' + dt.name + ' (' + dt.mime + ').' }); }
      }
    } else res.fix = repair(s, cfg, variant, { charBad: bad, inv: inv, after: after, r4: r4, plus: plus, slash: slash, dash: dash, under: under, np: np });
    return finish(res, orig);
  }
  function finish(res, orig) { res.verdict = res.ok ? 'valid' : 'invalid'; return res; }

  /* suggest an explicit repair, only when everything that is wrong can be fixed without guessing at data */
  function repair(s, cfg, variant, f) {
    var steps = [], keep = [], i, c, target = variant, wsN = 0, invN = 0, conv = 0, str, d, pad, out;
    if (f.charBad.length) return { kind: 'none', reason: 'Characters that are not Base64 and not invisible (' + f.charBad.length + ') cannot be repaired automatically: removing them could change the data. Fix them by hand.' };
    if (f.after.length) return { kind: 'none', reason: 'Padding in the middle usually means several Base64 strings were joined. Decode each string separately; no repair is suggested.' };
    if (f.r4 === 1) return { kind: 'none', reason: 'A length of 1 more than a multiple of 4 means characters are missing. No repair can recover them.' };
    if (cfg.variant === 'auto' && (f.plus.length + f.slash.length) && (f.dash.length + f.under.length)) target = f.plus.length + f.slash.length >= f.dash.length + f.under.length ? 'std' : 'url';
    for (i = 0; i < s.length; i++) {
      c = s.charCodeAt(i);
      if (c === 32 || c === 9 || c === 10 || c === 13) { wsN++; continue; }
      if (invisible(c)) { invN++; continue; }
      if (c === 61) continue;
      if (target === 'std' && (c === 45 || c === 95)) { keep.push(c === 45 ? '+' : '/'); conv++; continue; }
      if (target === 'url' && (c === 43 || c === 47)) { keep.push(c === 43 ? '-' : '_'); conv++; continue; }
      keep.push(s.charAt(i));
    }
    str = keep.join(''); d = B.decodeBytes(str, { variant: target, whitespace: 'reject', padding: 'optional', canonical: 'ignore' });
    if (!d.ok) return { kind: 'none', reason: d.error };
    pad = cfg.padding === 'forbidden' ? false : cfg.padding === 'required' ? true : f.np > 0;
    out = B.encodeBytes(d.bytes, { variant: target, pad: pad });
    if (wsN) steps.push('Removed ' + plural(wsN, 'space, tab or line break') + '.');
    if (invN) steps.push('Removed ' + plural(invN, 'invisible character') + ' (such as no-break spaces or zero-width characters).');
    if (conv) steps.push('Converted ' + plural(conv, 'character') + ' to the ' + (target === 'std' ? 'standard' : 'Base64URL') + ' alphabet.');
    if (pad && d.need && f.np !== d.need) steps.push('Set the padding to ' + d.need + ' “=”.'); else if (!pad && f.np) steps.push('Removed the “=” padding.');
    if (d.nonCanonical) steps.push('Cleared the non-zero unused bits in the last character (the bytes are unchanged; this is the canonical spelling of the same data).');
    return { kind: 'repair', text: out, steps: steps, bytes: d.bytes.length };
  }

  var api = { PROFILES: PROFILES, analyze: analyze, jwt: jwt, unwrap: unwrap, context: context, show: show, lineCol: lineCol, invisible: invisible };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.B64VAL = api;
})(typeof window !== 'undefined' ? window : this);
