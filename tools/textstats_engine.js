/* Elecmetric Text Analysis Engine: the shared counting engine for the Text Tools section. Mode 01 is the Universal Word Counter.
   One engine, no DOM, so every text tool counts the same way and the rules are written down once.
   Counting rules (also shown on the page):
     Line endings   CRLF and CR are read as one line break, the same as LF, before anything is counted. A pasted Windows file and a Unix file give the same result.
     Whitespace     Any character with the Unicode White_Space property: space, tab, line breaks, no-break space and the other Unicode spaces.
     Word           A group of characters between whitespace that holds at least one letter or digit (Unicode L or N). don't, e-mail, 3.14 and 2026 are one word each; a lone - or & is none.
                    method "spaces":  that rule only. Chinese, Japanese and Thai text written without spaces counts as one word per space-separated block.
                    method "auto":    the same rule, but a block containing Han, Hiragana, Katakana or Thai is split with Intl.Segmenter (Unicode UAX #29 word boundaries, locale-aware).
                    method "unicode": every block is split with Intl.Segmenter, so "e-mail" becomes two words. Counts follow the browser's ICU data and can differ between versions.
     Characters     User-perceived characters (extended grapheme clusters, Intl.Segmenter). A letter with a combining accent, or a family emoji, is one character.
                    Also reported: Unicode code points and UTF-8 bytes, which are different measurements.
     Lines          Line segments. One final line break ends the last line and does not start another, so "a\nb\n" and "a\nb" are both 2 lines; a blank line in the middle counts. Empty text is 0.
     Non-empty      Lines that hold at least one non-whitespace character.
     Paragraphs     Blocks of non-empty lines separated by one or more blank (empty or whitespace-only) lines.
     Sentences      Intl.Segmenter sentence boundaries, then a segment ending in a common abbreviation (Dr., Mr., Prof., Fig., e.g., i.e. ...) or a single capital initial is joined to the next one.
                    A line break also ends a sentence (UAX #29), so a heading on its own line counts as one. A segment counts only if it holds a letter or digit. Without Intl.Segmenter a simple ". ! ? \u2026 \u3002 \u0964" splitter is used and the result says so.
     Reading/speaking time   words / rate, rounded to the nearest second. Defaults 238 and 150 words per minute. They are estimates, not universal speeds.
   Works in Node (module.exports) and in the browser (global TXTS). */
(function (root) {
  'use strict';
  var DEFAULT_READ = 238, DEFAULT_SPEAK = 150, MAX_CHARS = 5000000;
  var METHODS = { auto: 'Auto: spaces, with language-aware splitting for Chinese, Japanese and Thai', spaces: 'Spaces only (a word is a block of characters between spaces)', unicode: 'Language-aware everywhere (Unicode UAX #29 word boundaries)' };
  var RE_WORDCH = /[\p{L}\p{N}]/u, RE_WS = /^\p{White_Space}+$/u, RE_ANYWS = /\p{White_Space}+/u, RE_NOSPACE_SCRIPT = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/u, RE_LETTERS = /[\p{L}\p{N}\p{M}]/gu;
  var ABBR = /(?:^|[\s("'\u201c\u2018\[])(?:Dr|Mr|Mrs|Ms|Mx|Prof|Sr|Jr|St|Mt|vs|Fig|Figs|Eq|Eqs|Inc|Ltd|Co|approx|cf|e\.g|i\.e|Vol|Rev|Gen|Col|Sgt|Capt|Lt)\.$/i;
  var INITIAL = /(?:^|[\s("'\u201c\u2018\[])\p{Lu}\.$/u;

  function hasSeg() { return typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function'; }
  function seg(locale, g) { try { return new Intl.Segmenter(locale || undefined, { granularity: g }); } catch (e) { return new Intl.Segmenter(undefined, { granularity: g }); } }
  function normalise(text) { return String(text == null ? '' : text).replace(/\r\n?/g, '\n'); }
  function isWordish(s) { return RE_WORDCH.test(s); }

  /* The words of a text, as an array of strings, by the chosen method. */
  function wordList(text, method, locale) {
    var out = [], blocks = text.split(RE_ANYWS), i, b, it, sg;
    if (method === 'unicode' && hasSeg()) {
      sg = seg(locale, 'word'); it = sg.segment(text);
      for (b of it) if (b.isWordLike && isWordish(b.segment)) out.push(b.segment);
      return out;
    }
    for (i = 0; i < blocks.length; i++) {
      b = blocks[i]; if (!b || !isWordish(b)) continue;
      if (method !== 'spaces' && hasSeg() && RE_NOSPACE_SCRIPT.test(b)) {
        sg = sg || seg(locale, 'word'); var n = 0;
        for (var s of sg.segment(b)) if (s.isWordLike && isWordish(s.segment)) { out.push(s.segment); n++; }
        if (!n) out.push(b);
      } else out.push(b);
    }
    return out;
  }

  /* Sentences: array of trimmed sentence strings that hold a letter or digit. */
  function sentenceList(text, locale) {
    var parts = [], i, cur;
    if (hasSeg()) {
      var raw = []; for (var s of seg(locale, 'sentence').segment(text)) raw.push(s.segment);
      for (i = 0; i < raw.length; i++) {
        cur = raw[i];
        while (i + 1 < raw.length && (ABBR.test(cur.replace(/\s+$/, '')) || INITIAL.test(cur.replace(/\s+$/, '')))) { cur += raw[i + 1]; i++; }
        parts.push(cur);
      }
    } else parts = text.split(/(?<=[.!?\u2026\u3002\u0964\uff01\uff1f])\s+/u);
    return parts.map(function (p) { return p.trim(); }).filter(isWordish);
  }

  function graphemes(text) {
    if (hasSeg()) { var a = []; for (var s of seg(undefined, 'grapheme').segment(text)) a.push(s.segment); return a; }
    return Array.from(text);
  }
  function utf8Bytes(text) { if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(text).length; var n = 0; for (var ch of text) { var c = ch.codePointAt(0); n += c < 0x80 ? 1 : c < 0x800 ? 2 : c < 0x10000 ? 3 : 4; } return n; }

  function paragraphCount(lines) {
    var n = 0, inP = false;
    for (var i = 0; i < lines.length; i++) { var blank = !/[^\p{White_Space}]/u.test(lines[i]); if (blank) inP = false; else if (!inP) { inP = true; n++; } }
    return n;
  }

  function fmtTime(sec) {
    if (!isFinite(sec) || sec < 0) return '';
    sec = Math.round(sec); if (sec < 60) return sec + ' sec';
    var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    if (h) return h + ' hr ' + m + ' min'; return m + ' min' + (s ? ' ' + s + ' sec' : '');
  }
  function posRate(v, d) { var n = Number(v); return isFinite(n) && n >= 1 && n <= 5000 ? n : d; }
  function round1(x) { return Math.round(x * 10) / 10; }

  /* analyse(text, opts) -> { ok, counts..., notes[] }. opts: method (auto|spaces|unicode), locale, readWpm, speakWpm. */
  function analyse(input, opts) {
    opts = opts || {};
    var text = normalise(input), method = METHODS[opts.method] ? opts.method : 'auto', locale = opts.locale || undefined;
    var readWpm = posRate(opts.readWpm, DEFAULT_READ), speakWpm = posRate(opts.speakWpm, DEFAULT_SPEAK), notes = [];
    if (text.length > MAX_CHARS) return { ok: false, error: 'This text is longer than ' + MAX_CHARS.toLocaleString('en-US') + ' characters. Split it into parts.' };
    if (!hasSeg()) notes.push('This browser has no Intl.Segmenter, so characters are counted as code points, sentences with a simple punctuation rule, and Chinese, Japanese and Thai are counted per space-separated block.');
    var g = graphemes(text), cps = Array.from(text).length, ws = 0, i;
    for (i = 0; i < g.length; i++) if (RE_WS.test(g[i])) ws++;
    var words = wordList(text, method, locale), sentences = text ? sentenceList(text, locale) : [];
    var lines = text === '' ? [] : text.replace(/\n$/, '').split('\n');
    var nonEmpty = 0; for (i = 0; i < lines.length; i++) if (/[^\p{White_Space}]/u.test(lines[i])) nonEmpty++;
    var wc = words.length, letters = 0; for (i = 0; i < words.length; i++) { var m = words[i].match(RE_LETTERS); letters += m ? m.length : 0; }
    var rs = wc ? wc / readWpm * 60 : 0, ss = wc ? wc / speakWpm * 60 : 0;
    if (RE_NOSPACE_SCRIPT.test(text)) notes.push('Chinese, Japanese or Thai text found. Reading and speaking times use words per minute, which suit space-separated languages; treat them as rough for this text.');
    return {
      ok: true, method: method, methodLabel: METHODS[method], locale: locale || 'browser default', segmenter: hasSeg(),
      words: wc, characters: g.length, charactersNoSpace: g.length - ws, codePoints: cps, utf8Bytes: utf8Bytes(text),
      lines: lines.length, nonEmptyLines: nonEmpty, paragraphs: paragraphCount(lines), sentences: sentences.length,
      avgWordLength: wc ? round1(letters / wc) : 0, avgSentenceLength: sentences.length ? round1(wc / sentences.length) : 0,
      readSeconds: rs, speakSeconds: ss, readTime: fmtTime(rs), speakTime: fmtTime(ss), readWpm: readWpm, speakWpm: speakWpm,
      wordList: words, notes: notes
    };
  }

  /* Character Counter (Text Tools 02). charStats(text, opts) -> counts by kind, UTF-8/UTF-16 sizes, a character-frequency table and an optional limit check.
     Kinds are by Unicode general category of each code point: letters (L), digits (Nd), other numbers (N), punctuation (P), symbols (S), whitespace (White_Space); the rest is "other" (marks, controls, format characters).
     Spaces, tabs and line breaks are reported separately. Frequency is by user-perceived character (grapheme), whitespace shown by name.
     opts: top (rows of the frequency table, default 10, max 50), ignoreCase (frequency), limit (number) and unit ('chars' | 'bytes' | 'utf16'). */
  var WSNAME = { ' ': 'space', '\t': 'tab', '\n': 'line break', '\u00a0': 'no-break space', '\u3000': 'ideographic space' };
  function charStats(input, opts) {
    opts = opts || {};
    var text = normalise(input), base = analyse(text, { method: 'spaces' });
    if (!base.ok) return base;
    var k = { letters: 0, upper: 0, lower: 0, digits: 0, otherNumbers: 0, punctuation: 0, symbols: 0, spaces: 0, tabs: 0, lineBreaks: 0, otherWhitespace: 0, other: 0, ascii: 0, nonAscii: 0 }, cp, c, ch;
    for (ch of text) {
      cp = ch.codePointAt(0);
      if (cp < 128) k.ascii++; else k.nonAscii++;
      if (ch === ' ') k.spaces++; else if (ch === '\t') k.tabs++; else if (ch === '\n') k.lineBreaks++; else if (/^\p{White_Space}$/u.test(ch)) k.otherWhitespace++;
      else if (/^\p{L}$/u.test(ch)) { k.letters++; if (/^\p{Lu}$/u.test(ch)) k.upper++; else if (/^\p{Ll}$/u.test(ch)) k.lower++; }
      else if (/^\p{Nd}$/u.test(ch)) k.digits++; else if (/^\p{N}$/u.test(ch)) k.otherNumbers++;
      else if (/^\p{P}$/u.test(ch)) k.punctuation++; else if (/^\p{S}$/u.test(ch)) k.symbols++; else k.other++;
    }
    var g = graphemes(text), freq = {}, i, key;
    for (i = 0; i < g.length; i++) { key = g[i]; if (opts.ignoreCase) key = key.toLowerCase(); freq[key] = (freq[key] || 0) + 1; }
    var top = Math.max(1, Math.min(50, Math.floor(Number(opts.top)) || 10));
    var rows = Object.keys(freq).map(function (x) { return { ch: x, name: WSNAME[x] || (/^\p{White_Space}$/u.test(x) ? 'whitespace' : ''), n: freq[x], pct: g.length ? Math.round(freq[x] / g.length * 10000) / 100 : 0 }; })
      .sort(function (a, b) { return b.n - a.n || (a.ch < b.ch ? -1 : a.ch > b.ch ? 1 : 0); });
    var utf16 = text.length, res = {
      ok: true, characters: base.characters, charactersNoSpace: base.charactersNoSpace, charactersNoLineBreaks: base.characters - k.lineBreaks, codePoints: base.codePoints, utf16Units: utf16, utf8Bytes: base.utf8Bytes, utf16Bytes: utf16 * 2,
      kinds: k, unique: rows.length, frequency: rows.slice(0, top), notes: base.notes
    };
    var lim = Number(opts.limit);
    if (opts.limit !== undefined && opts.limit !== '' && isFinite(lim) && lim >= 0) {
      var unit = opts.unit === 'bytes' ? 'bytes' : opts.unit === 'utf16' ? 'utf16' : 'chars', used = unit === 'bytes' ? res.utf8Bytes : unit === 'utf16' ? utf16 : res.characters;
      res.limit = { value: lim, unit: unit, used: used, remaining: lim - used, over: used > lim };
    }
    return res;
  }

  var api = { charStats: charStats, analyse: analyse, wordList: wordList, sentenceList: sentenceList, graphemes: graphemes, normalise: normalise, fmtTime: fmtTime, hasSegmenter: hasSeg, METHODS: METHODS, DEFAULT_READ: DEFAULT_READ, DEFAULT_SPEAK: DEFAULT_SPEAK, MAX_CHARS: MAX_CHARS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.TXTS = api;
})(typeof window !== 'undefined' ? window : this);
