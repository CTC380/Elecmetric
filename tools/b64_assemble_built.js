/* Assembles a new Base64 toolkit page (Modes 08 and 09) using an ALREADY BUILT suite page as the shell (default calculators/base64-size-calculator/index.html, or set B64_SHELL=<path>).
   It replaces only: title and meta tags, pin attributes, the b64-css style block, <main>, and the engine+tool script. Header, footer, nav, share and layout scripts stay as they are. */
const fs = require('fs'), path = require('path'), C = require('./b64_page_common.js');
module.exports = function (o) {
  const shell = process.env.B64_SHELL || path.join(C.root, 'calculators/base64-size-calculator/index.html'), page = o.page, esc = C.esc;
  let out = fs.readFileSync(shell, 'utf8');
  out = out.replace(/<title>.*?<\/title>/, () => '<title>' + esc(page.title) + '</title>');
  [['name="description"', page.desc], ['property="og:title"', page.title], ['property="og:description"', page.desc], ['name="twitter:title"', page.title], ['name="twitter:description"', page.desc]].forEach(([k, v]) => { out = out.replace(new RegExp('(<meta ' + k + ' content=")[^"]*'), () => '<meta ' + k + ' content="' + esc(v)); });
  out = out.replace(/data-pin-u="[^"]*"/, 'data-pin-u="calculators/' + page.dir + '/"').replace(/data-pin-n="[^"]*"/, 'data-pin-n="' + esc(page.pin) + '"');
  if (!/<style id="b64-css">[\s\S]*?<\/style>/.test(out)) throw new Error('shell has no b64-css block');
  out = out.replace(/<style id="b64-css">[\s\S]*?<\/style>/, () => o.extraCss);
  const m0 = out.indexOf('<main'), m1 = out.indexOf('</main>'); if (m0 < 0 || m1 < 0) throw new Error('shell has no <main>');
  out = out.slice(0, m0) + '<main id="main" class="w">' + o.crumbs + '<h1>' + page.h1 + '</h1><p class="lede">' + page.lede + '</p>' + o.jump + o.body + out.slice(m1);
  const re = /<script>\s*\/\* Elecmetric Base64 engine[\s\S]*?<\/script>/; if (!re.test(out)) throw new Error('engine script of the shell not found');
  const js = ['base64_engine.js'].concat(o.libs || [], [o.client]).map((f) => fs.readFileSync(path.join(__dirname, f), 'utf8')).join('\n');
  out = out.replace(re, () => '<script>' + js.replace(/<\/script/gi, '<\\/script') + '</script>');
  const li = out.search(/Base64 Size Calculator|b64_size|B64SIZE/); if (li >= 0) throw new Error('shell text left over: ' + out.slice(Math.max(0, li - 120), li + 60));
  const dir = path.join(C.root, 'calculators', page.dir); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'index.html'), out);
  console.log('wrote calculators/' + page.dir + '/index.html (' + out.length + ' bytes); title ' + page.title.length + ', description ' + page.desc.length + ' characters');
};
