/* Builds the three SEO landing pages from the finished mode pages (no shell needed): run AFTER the seven mode builders.  Run: node tools/b64_landing_pages.js
   base64-encoder   = Mode 01 page, direction preset to Encode      base64-decoder = Mode 01 page, preset to Decode
   base64-to-image  = Mode 04 page, preset to Base64 to image
   Each gets its own title, description, H1, lede, breadcrumb, pin path/name and a short "About this page" section that links to the full mode. The tool itself is the mode's own tool, so nothing is duplicated in logic. */
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const PAGES = [
  { dir: 'base64-encoder', from: 'base64-encode-decode', dec: false, mode: 'Mode 01 · Text Encode / Decode', modeDir: 'base64-encode-decode',
    title: 'Base64 Encoder | Encode Text to Base64 Online (UTF-8)', pin: 'Base64 Encoder (Text to Base64)', h1: 'Base64 Encoder',
    desc: 'Encode text to Base64 online. UTF-8 correct for any language, emoji and line breaks, with the standard RFC 4648 alphabet. Copy or download. Runs in your browser.',
    lede: 'Type or paste text and get its Base64 encoding at once. The text is turned into UTF-8 bytes first, so Indian languages, accents, emoji and line breaks encode correctly, and the output uses the standard RFC 4648 alphabet with = padding. Nothing leaves your browser.',
    about: ['Encodes to <b>standard Base64</b>. For the URL-safe alphabet (- and _) use <a href="../base64-url-encoder/">Base64URL</a>.', 'To encode a file such as a PDF or ZIP use <a href="../base64-file-converter/">File to Base64</a>; for an image use <a href="../image-to-base64/">Image to Base64</a>.', 'Base64 is not encryption: anyone can decode it. Do not use it to protect passwords or keys.'],
    other: ['<a href="../base64-decoder/">Base64 Decoder</a>'] },
  { dir: 'base64-decoder', from: 'base64-encode-decode', dec: true, strict: true, mode: 'Mode 01 · Text Encode / Decode', modeDir: 'base64-encode-decode',
    title: 'Base64 Decoder | Decode Base64 to Text Online (Strict)', pin: 'Base64 Decoder (Base64 to Text)', h1: 'Base64 Decoder',
    desc: 'Decode Base64 to text online. Strict RFC 4648 checking reports the exact position of any bad character or padding, and nothing is silently repaired. Runs in your browser.',
    lede: 'Paste a Base64 string and read the text it contains. Decoding is strict by default: a bad character, wrong padding or non-zero unused bits is reported with its position instead of being quietly fixed. If the bytes are not valid UTF-8 you are told, not shown replacement characters. Nothing leaves your browser.',
    about: ['If decoding fails, the <a href="../base64-validator/">Base64 Validator</a> explains every problem and offers safe repairs.', 'For a string with - and _ (as in JWT parts) use <a href="../base64-url-encoder/">Base64URL</a>. For a decoded file or image use <a href="../base64-file-converter/">Base64 to File</a> or <a href="../image-to-base64/">Base64 to Image</a>.', 'Decoded text is shown as plain text only. Nothing in it is run or opened as a page.'],
    other: ['<a href="../base64-encoder/">Base64 Encoder</a>'] },
  { dir: 'base64-to-image', from: 'image-to-base64', dec: true, mode: 'Mode 04 · Image to Base64', modeDir: 'image-to-base64',
    title: 'Base64 to Image Converter | Decode and Download Image', pin: 'Base64 to Image Converter', h1: 'Base64 to Image Converter',
    desc: 'Convert Base64 or a Data URL to an image online. The format is read from the real bytes, with safe preview, pixel size and download. Runs in your browser.',
    lede: 'Paste Base64 or a full Data URL to see the image and download it. The image type is taken from the decoded bytes, not from the text before the comma, the pixel size and file details are shown, and SVG is previewed safely as an image so its scripts never run. Nothing leaves your browser.',
    about: ['Works for PNG, JPEG, WebP, GIF, BMP and SVG. If the bytes are not an image you are told what they look like instead.', 'For other file types (PDF, ZIP, text) use <a href="../base64-file-converter/">Base64 to File</a>.', 'To go the other way, use <a href="../image-to-base64/">Image to Base64</a>.'],
    other: [] }
];
PAGES.forEach((p) => {
  let h = fs.readFileSync(path.join(root, 'calculators', p.from, 'index.html'), 'utf8'), n;
  const rep = (re, s, what) => { n = h; h = h.replace(re, () => s); if (n === h) throw new Error(p.dir + ': could not replace ' + what); };
  rep(/<title>.*?<\/title>/, '<title>' + esc(p.title) + '</title>', 'title');
  [['name="description"', p.desc], ['property="og:title"', p.title], ['property="og:description"', p.desc], ['name="twitter:title"', p.title], ['name="twitter:description"', p.desc]].forEach(([k, v]) => rep(new RegExp('(<meta ' + k + ' content=")[^"]*'), '<meta ' + k + ' content="' + esc(v), k));
  rep(/data-pin-u="[^"]*"/, 'data-pin-u="calculators/' + p.dir + '/"', 'pin path'); rep(/data-pin-n="[^"]*"/, 'data-pin-n="' + esc(p.pin) + '"', 'pin name');
  rep(/(<li><span aria-current="page">)[^<]*(<\/span><\/li><\/ol><\/nav>)<h1>[^<]*<\/h1><p class="lede">.*?<\/p>/, '$1' + esc(p.h1) + '$2<h1>' + esc(p.h1) + '</h1><p class="lede">' + p.lede + '</p>', 'crumb, h1, lede');
  h = h.replace(/(<li><span aria-current="page">[^<]*<\/span><\/li><\/ol><\/nav>)/, '$1'); /* crumb already set above */
  if (p.dec) rep(/<select id="ns-dir" class="ns-sel">(.*?)<\/select>/, '<select id="ns-dir" class="ns-sel">' + h.match(/<select id="ns-dir" class="ns-sel">(.*?)<\/select>/)[1].replace(' selected', '').replace(/<option value="dec"/, '<option value="dec" selected') + '</select>', 'direction preset');
  if (p.strict) rep(/<option value="compat" selected>/, '<option value="compat">', 'compat unselect'), rep(/<option value="strict">/, '<option value="strict" selected>', 'strict select');
  rep(/<a class="chip on" href="(\.\.\/[^"]*\/)" aria-current="page">/, '<a class="chip on" href="$1">', 'mode strip current');
  const about = '<section id="about"><h2>About this ' + esc(p.h1.toLowerCase()) + '</h2><ul>' + p.about.map((a) => '<li>' + a + '</li>').join('') + '</ul><p>This page is a shortcut into <a href="../' + p.modeDir + '/">' + esc(p.mode) + '</a>, which has the full guide, worked examples and test vectors.' + (p.other.length ? ' Also see the ' + p.other.join(', ') + '.' : '') + '</p></section>';
  rep(/<section id="how">/, about + '<section id="how">', 'insert about'); 
  rep(/(<nav class="jump" aria-label="On this page">)/, '$1<a class="chip" href="#about">About</a>', 'jump chip');
  const dir = path.join(root, 'calculators', p.dir); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'index.html'), h);
  console.log('wrote calculators/' + p.dir + '/index.html (' + h.length + ' bytes); title ' + p.title.length + ', description ' + p.desc.length + ' characters');
});
