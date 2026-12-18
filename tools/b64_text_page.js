/* Builds the Base64 toolkit, Mode 01 (Universal Text Base64 Converter), at calculators/base64-encode-decode/. Run: node tools/b64_text_page.js
   Shell: a finished suite page (default calculators/rounding-calculator/index.html, which already carries the suite header, footer, nav.css/nav.js/share.js, layout standard and feedback block).
   Set B64_SHELL=<path> to use another finished page. Header, footer and layout scripts are kept as they are; only the title and meta tags, the pin attributes, the tool style, the <main> and the tool script are replaced.
   Every example value on the page is calculated by tools/base64_engine.js at build time. */
const B = require('./base64_engine.js'), bm = require('./b64_modes.js'), C = require('./b64_page_common.js');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const tbl = (head, rows, cls) => '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ' + esc(head.join(', ')) + '"><table' + (cls ? ' class="' + cls + '"' : '') + '><thead><tr>' + head.map((h) => '<th>' + esc(h) + '</th>').join('') + '</tr></thead><tbody>' + rows.map((r) => '<tr>' + r.map((c, i) => '<td' + (i && /^(mono|code)/.test(head[i] || '') ? '' : '') + '>' + esc(c) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';
const enc = (s, cs) => { const r = B.encodeText(s, cs); if (!r.ok) throw new Error('example ' + s + ': ' + r.error); return B.encodeBytes(r.bytes, { variant: 'std', pad: true }); };
const hexOf = (s) => B.hex(B.encodeText(s).bytes);
const btoaOf = (s) => { try { return btoa(s); } catch (e) { return 'throws an error'; } };
const fmt = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

/* ---- worked example: Dog ---- */
const dog = B.groups(B.encodeText('Dog').bytes, { variant: 'std' }, 1)[0];
const doG = B.groups(B.encodeText('Do').bytes, { variant: 'std' }, 1)[0], dogs = B.groups(B.encodeText('Dogs').bytes, { variant: 'std' }, 2);
if (dog.chars !== 'RG9n' || doG.chars !== 'RG8=' || dogs[1].chars !== 'cw==') throw new Error('worked example does not match the engine');
const how = '<section id="how"><h2>How Base64 turns text into characters</h2><p>Base64 is a way of writing any bytes using only 64 safe characters: A–Z, a–z, 0–9, + and /, with = used as padding. It works on bytes, not on letters, so text is first converted to bytes. Every 3 bytes (24 bits) are regrouped as 4 pieces of 6 bits, and each 6-bit number from 0 to 63 picks one character from the alphabet. Here is the word Dog:</p>' +
  '<ol><li>The text Dog is three bytes in UTF-8: ' + esc(dog.hex) + ' (D = 68, o = 111, g = 103).</li><li>As bits: ' + esc(dog.bits) + '.</li><li>The same 24 bits in groups of six: ' + esc(dog.six.join(' ')) + '.</li><li>Those are the numbers ' + dog.idx.join(', ') + '.</li><li>In the alphabet, 17 is R, 6 is G, 61 is 9 and 39 is n, so Dog becomes <code>' + dog.chars + '</code>.</li></ol>' +
  '<p>When the data does not fill a group of three bytes, zero bits are added to finish the last 6-bit piece and = characters fill the group of four. Do is two bytes (' + esc(doG.hex) + ', 16 bits, padded with ' + doG.padded + ' zero bits to 18) and becomes <code>' + doG.chars + '</code> with one =. Dogs is four bytes: the first three give <code>' + dogs[0].chars + '</code> and the last byte (' + esc(dogs[1].hex) + ') gives <code>' + dogs[1].chars + '</code>, so the whole word is <code>' + enc('Dogs') + '</code>.</p>' +
  tbl(['Values', 'Characters'], [['0 to 25', 'A to Z'], ['26 to 51', 'a to z'], ['52 to 61', '0 to 9'], ['62', '+'], ['63', '/'], ['padding', '=']]) + '</section>';

/* ---- Unicode ---- */
const U = ['Dog', 'é', '€', 'नमस्ते', '日本語', '😀', 'Hello 🌍'];
const uni = '<section id="unicode"><h2>Unicode, Indian languages and emoji</h2><p>Base64 encodes bytes, and one character can be one to four bytes long. A correct text converter must therefore turn the text into bytes first. This page uses UTF-8 by default, the encoding of the web, and builds the bytes itself, so any character in any script works. JavaScript’s older btoa() function takes a “binary string” and fails or gives a different result for characters above U+00FF, which is why a converter built only on btoa() breaks on text such as € or emoji.</p>' +
  tbl(['Text', 'UTF-8 bytes (hex)', 'Base64 of the UTF-8 bytes', 'btoa() on the text'], U.map((s) => [s, hexOf(s), enc(s), btoaOf(s)])) +
  '<p class="note">The é row shows the trap: btoa() treats é as the single byte E9 and writes <code>' + btoaOf('é') + '</code>, while the UTF-8 form (two bytes) is <code>' + enc('é') + '</code>. Two tools that disagree here cannot decode each other’s output. Use the encoding that the receiving system expects; UTF-8 is the safe default. This page can also use UTF-16LE, ISO-8859-1 or US-ASCII, and it reports characters that an encoding cannot hold instead of replacing them.</p></section>';

/* ---- RFC 4648 vectors ---- */
const RFC = ['', 'f', 'fo', 'foo', 'foob', 'fooba', 'foobar'];
const vec = '<section id="vectors"><h2>Test vectors you can check</h2><p>The first seven rows are the test vectors in RFC 4648 section 10. Type them into the converter above; every output on this page is also verified against an independent implementation.</p>' +
  tbl(['Text', 'Base64'], RFC.map((s) => [s === '' ? '(empty)' : s, s === '' ? '(empty)' : enc(s)]).concat([['Dog', enc('Dog')], ['Do', enc('Do')], ['Dogs', enc('Dogs')]])) + '</section>';

/* ---- size ---- */
const SZ = [1, 2, 3, 10, 100, 1000, 1000000];
const size = '<section id="size"><h2>How much bigger is Base64?</h2><p>Every 3 bytes become 4 characters, and the last group is padded to 4, so the encoded length is L = 4 × ⌈N ÷ 3⌉ for N input bytes. Large data grows by about one third (33.33%); very short data grows by more, because of padding.</p>' +
  tbl(['Original bytes (N)', 'Base64 characters (L)', 'Increase'], SZ.map((n) => { const L = B.encodedLength(n); return [fmt(n), fmt(L), '+' + (Math.round((L - n) / n * 10000) / 100).toFixed(2) + '%']; })) +
  '<p class="note">Wrapped output (every 76 or 64 characters, as in email and PEM files) adds one line break per line. Base64 is a way of representing data, not a way of shrinking it.</p></section>';

/* ---- not encryption ---- */
const nota = '<section id="not"><h2>Base64 is not encryption, compression or hashing</h2><ul><li><b>Not encryption.</b> Anyone with the text can decode it, with no key. Never use Base64 to protect passwords, API keys, tokens or documents. RFC 4648 itself warns about this.</li><li><b>Not compression.</b> The output is about 33% larger than the input.</li><li><b>Not hashing.</b> It is fully reversible and produces no fixed-size fingerprint.</li></ul><p>What Base64 is good for is interoperability: carrying bytes through systems that only accept text, such as JSON, XML, email, HTML and URLs.</p></section>';

/* ---- common errors, messages come from the engine ---- */
const STRICT = { whitespace: 'reject', padding: 'required', canonical: 'require' };
const BAD = ['SGVsbG8', 'SGVs bG8=', 'SGVsbG8*', 'SGVsbG8==', 'SGVsbG9=', 'SGVs-G8=', 'S'];
const errs = '<section id="errors"><h2>Common decoding errors and what they mean</h2><p>When the input is not valid Base64, the page says what is wrong and where, and it does not discard characters and show a result that only looks valid. These are the messages the strict profile gives for typical damaged inputs:</p>' +
  tbl(['Input', 'Message'], BAD.map((s) => { const r = B.decodeBytes(s, STRICT); if (r.ok) throw new Error('expected an error for ' + s); return [s, r.error]; })) +
  '<p>The Compatibility profile accepts three deviations and reports each one: spaces, tabs and line breaks (as in wrapped email data), missing padding, and non-zero unused bits in the last character. It never accepts characters outside the alphabet.</p></section>';

const faqs = [
  ['What is Base64 encoding?', 'Base64 writes arbitrary bytes using 64 printable characters (A–Z, a–z, 0–9, + and /), so binary data can travel through text-only channels. It is defined in RFC 4648.'],
  ['Is Base64 encryption?', 'No. It is a reversible encoding with no key. Anyone can decode it, so it must never be used to protect secrets.'],
  ['Why does Base64 end with = or ==?', 'The = characters pad the last group to four characters. One byte left over gives ==, two bytes left over give =, and a multiple of three bytes needs no padding.'],
  ['Why is Base64 larger than the original?', 'Three bytes become four characters, so the encoded data is about 33% larger, plus a little for padding.'],
  ['Does it work for emoji, Hindi and other languages?', 'Yes. The text is converted to UTF-8 bytes first and those bytes are encoded, so every Unicode character works. Decoding reverses the steps and rejects bytes that are not valid UTF-8.'],
  ['Why does my result differ from another tool for é or €?', 'The other tool probably uses a different character encoding, such as Latin-1, or the browser function btoa(). This page uses UTF-8 by default. Choose ISO-8859-1 in the character encoding list to match a Latin-1 tool.'],
  ['What is the difference between the strict and Compatibility profiles?', 'Strict follows RFC 4648 exactly: no whitespace, padding required and canonical unused bits. Compatibility ignores spaces and line breaks, accepts missing padding and non-canonical last characters, and lists every adjustment it made.'],
  ['Can I use this for Base64URL, files or images?', 'This mode handles standard Base64 for text. A string that uses - and _ is Base64URL, and the page tells you so instead of guessing. If decoded bytes are not text, the page shows the file type when it recognises one. Base64URL has its own mode (Mode 02); file, image and Data URL conversion are further modes of the toolkit.'],
  ['How large can the text be?', 'Up to ' + fmt(B.MAX_TEXT_CHARS) + ' characters to encode and ' + fmt(B.MAX_B64_CHARS) + ' Base64 characters to decode. Larger data belongs in a file converter.'],
  ['Is anything sent to a server or stored?', 'No. The conversion runs in your browser and nothing you type is stored, not even in this browser. This page also loads Google Tag Manager; data collected by tags depends on its configuration.']];
const faq = '<section id="faq"><h2>Questions</h2>' + faqs.map((q) => '<h3>' + esc(q[0]) + '</h3><p>' + esc(q[1]) + '</p>').join('') + '</section>';

/* ---- the tool ---- */
const opt = (v, t, sel) => '<option value="' + v + '"' + (sel ? ' selected' : '') + '>' + esc(t) + '</option>';
const chip = (label, t, d) => '<button type="button" class="chipb" data-t="' + esc(t) + '"' + (d ? ' data-d="' + d + '"' : '') + '>' + esc(label) + '</button>';
const tool = '<div id="ns">' + bm('text') + '<section class="card ns-card"><p class="pq" id="ns-q" aria-live="polite">Encode · UTF-8 · standard Base64 (RFC 4648 §4)</p>' +
  '<div class="ns-f"><label for="ns-dir" class="ns-l">Operation</label><select id="ns-dir" class="ns-sel">' + opt('enc', 'Encode text to Base64', true) + opt('dec', 'Decode Base64 to text') + '</select></div>' +
  '<div class="b64g"><div class="ns-f"><label for="ns-cs" class="ns-l">Character encoding of the text</label><select id="ns-cs" class="ns-sel">' + B.CHARSETS.map((c, i) => opt(c[0], c[1], i === 0)).join('') + '</select></div>' +
  '<div class="ct" id="ns-eopts"><div class="ns-f"><label for="ns-nl" class="ns-l">Line breaks in the text</label><select id="ns-nl" class="ns-sel">' + opt('lf', 'LF, as typed (1 byte)', true) + opt('crlf', 'CRLF, Windows style (2 bytes)') + '</select></div>' +
  '<div class="ns-f"><label for="ns-wrap" class="ns-l">Line wrapping of the output</label><select id="ns-wrap" class="ns-sel">' + opt('0', 'None (one line)', true) + opt('76', 'Every 76 characters (MIME)') + opt('64', 'Every 64 characters (PEM)') + '</select></div></div>' +
  '<div class="ct" id="ns-dopts" hidden><div class="ns-f"><label for="ns-prof" class="ns-l">Decoding profile</label><select id="ns-prof" class="ns-sel">' + opt('compat', 'Compatibility (reports every adjustment)', true) + opt('strict', 'Strict RFC 4648') + '</select></div>' +
  '<div class="ns-f"><label class="chk"><input type="checkbox" id="ns-lossy"> Show invalid bytes as � instead of stopping</label></div></div></div>' +
  '<div class="ns-f"><label for="ns-in" class="ns-l" id="ns-in-l">Text to encode</label><textarea id="ns-in" class="ns-in" rows="6" spellcheck="false" autocomplete="off" autocapitalize="off" autocorrect="off" aria-describedby="ns-err" placeholder="Type or paste text, in any language"></textarea></div>' +
  '<div class="ns-act"><button type="button" class="btn2" data-act="swap">Swap input and output</button><button type="button" class="btn2" data-act="clear">Clear</button><button type="button" class="btn2" data-act="reset">Reset</button></div>' +
  '<p class="note ns-msg" id="ns-err" role="status"></p><div class="ns-act" id="ns-erract"></div>' +
  '<div class="ns-f"><label for="ns-out" class="ns-l" id="ns-out-l">Base64 output</label><textarea id="ns-out" class="ns-in" rows="6" spellcheck="false" autocomplete="off" autocapitalize="off" autocorrect="off" placeholder="The result appears here"></textarea></div>' +
  '<div class="ns-act"><button type="button" class="btn2" data-act="copy">Copy output</button><button type="button" class="btn2" data-act="dl" id="ns-dl-b">Download Base64 (.txt)</button><span class="note" id="ns-copied"></span></div>' +
  '<p class="sr-only" id="ns-note" role="status" aria-live="polite"></p><div id="ns-stats"></div><div id="ns-notes"></div>' +
  '<div class="ns-try"><span class="ns-l">Try</span> ' + [chip('Dog', 'Dog'), chip('Hello, World!', 'Hello, World!'), chip('नमस्ते दुनिया', 'नमस्ते दुनिया'), chip('€ 100 😀', '€ 100 😀'), chip('Two lines', 'Line one\\nLine two'), chip('Decode: Hello, World!', 'SGVsbG8sIFdvcmxkIQ==', 'dec'), chip('Decode: € 100', enc('€ 100'), 'dec'), chip('Decode: missing padding', 'SGVsbG8', 'dec')].join('') + '</div>' +
  '<noscript><p class="note">This tool needs JavaScript. This tool does not submit calculator inputs to Elecmetric.</p></noscript></section>' +
  '<section class="card"><h2>Working</h2><div id="ns-steps"></div></section><section class="card"><h2>Checks</h2><div id="ns-verify"></div></section>' +
  '<section class="card"><h2>Privacy</h2><p class="note" style="font-size:14px">The text you type, the Base64 you paste and the result stay in this page. They are not uploaded, not logged and not saved in your browser. There is no history list for that reason. Base64 is not encryption: do not treat encoded passwords or keys as hidden.</p></section></div>';

const crumbs = '<nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="../../">Home</a></li><li><a href="../../categories/computer-science-it/">Computer Science &amp; IT</a></li><li><span aria-current="page">Base64 Encode / Decode</span></li></ol></nav>';
const jump = '<nav class="jump" aria-label="On this page">' + [['how', 'How Base64 works'], ['unicode', 'Unicode and emoji'], ['vectors', 'Test vectors'], ['size', 'Size increase'], ['not', 'Not encryption'], ['errors', 'Common errors'], ['faq', 'FAQ']].map((c) => '<a class="chip" href="#' + c[0] + '">' + c[1] + '</a>').join('') + '</nav>';
const page = {
  dir: 'base64-encode-decode', title: 'Base64 Encode Decode | Text, Unicode & UTF-8 Converter',
  desc: 'Encode and decode Base64 online. Free UTF-8 text converter for Unicode, emoji and line breaks, with strict RFC 4648 validation, steps and checks. Runs in your browser.',
  pin: 'Base64 Encode / Decode (Text Converter, Mode 01)',
  h1: 'Base64 Encode / Decode', lede: 'Encode text to Base64 or decode Base64 back to text, correctly for any language, emoji and line breaks. The text is converted to UTF-8 bytes first and encoded with the standard RFC 4648 alphabet, and malformed Base64 is reported with its position, never silently repaired. Everything runs in your browser.'
};
const extraCss = require('./b64_text_page_css.js');

C.assemble({ page: page, extraCss: extraCss, crumbs: crumbs, jump: jump, body: tool + how + uni + vec + size + nota + errs + faq, client: 'b64_text_client.js' });
