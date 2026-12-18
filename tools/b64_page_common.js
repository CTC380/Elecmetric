/* Shared page assembly for the Base64 toolkit pages (every mode). assemble() takes a finished suite page as the shell (default calculators/rounding-calculator/index.html, or B64_SHELL)
   and replaces only: title and meta tags, pin attributes, an extra style block, <main>, and the tool script. Header, footer, nav, share and layout scripts are kept. */
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const tbl = (head, rows, cls) => '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ' + esc(head.join(', ')) + '"><table' + (cls ? ' class="' + cls + '"' : '') + '><thead><tr>' + head.map((h) => '<th>' + esc(h) + '</th>').join('') + '</tr></thead><tbody>' + rows.map((r) => '<tr>' + r.map((c) => '<td>' + esc(c) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';
const faqHtml = (a) => '<section id="faq"><h2>Questions</h2>' + a.map((q) => '<h3>' + esc(q[0]) + '</h3><p>' + esc(q[1]) + '</p>').join('') + '</section>';
const fmt = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
function assemble(o) {
  const shellPath = process.env.B64_SHELL || path.join(root, 'calculators/rounding-calculator/index.html'), page = o.page;
  let out = fs.readFileSync(shellPath, 'utf8');
  out = out.replace(/<title>.*?<\/title>/, () => '<title>' + esc(page.title) + '</title>');
  [['name="description"', page.desc], ['property="og:title"', page.title], ['property="og:description"', page.desc], ['name="twitter:title"', page.title], ['name="twitter:description"', page.desc]].forEach(([k, v]) => { out = out.replace(new RegExp('(<meta ' + k + ' content=")[^"]*'), () => '<meta ' + k + ' content="' + esc(v)); });
  out = out.replace(/data-pin-u="[^"]*"/, 'data-pin-u="calculators/' + page.dir + '/"').replace(/data-pin-n="[^"]*"/, 'data-pin-n="' + esc(page.pin) + '"');
  if (out.indexOf('<style id="em-ux1">') < 0) throw new Error('shell has no em-ux1 style block');
  out = out.replace('<style id="em-ux1">', () => o.extraCss + '<style id="em-ux1">');
  out = out.replace('})(["nu-dir"]);', '})(["ns-dir"]);');
  const m0 = out.indexOf('<main'), m1 = out.indexOf('</main>'); if (m0 < 0 || m1 < 0) throw new Error('shell has no <main>');
  out = out.slice(0, m0) + '<main id="main" class="w">' + o.crumbs + '<h1>' + page.h1 + '</h1><p class="lede">' + page.lede + '</p>' + o.jump + o.body + out.slice(m1);
  const s0 = out.indexOf('<script>/* Elecmetric Rounding Calculator: exact engine for Mode 01'); if (s0 < 0) throw new Error('tool script of the shell not found');
  out = out.slice(0, s0) + '<script>' + fs.readFileSync(path.join(__dirname, 'base64_engine.js'), 'utf8') + '\n' + (o.libs || []).map((l) => fs.readFileSync(path.join(__dirname, l), 'utf8') + '\n').join('') + fs.readFileSync(path.join(__dirname, o.client), 'utf8') + out.slice(out.indexOf('</script>', s0));
  const left = out.match(/rounding-calculator|Rounding Calculator|Decimal Place Rounding|round_(?:engine|modes)|\bRND\./g); if (left) throw new Error('shell text left over: ' + left.slice(0, 3).join(' | '));
  const dir = path.join(root, 'calculators', page.dir); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'index.html'), out);
  console.log('wrote calculators/' + page.dir + '/index.html (' + out.length + ' bytes); title ' + page.title.length + ', description ' + page.desc.length + ' characters');
}
module.exports = { esc, tbl, faqHtml, fmt, assemble, root };
