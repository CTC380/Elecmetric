/* Interface translations: dictionaries current, rows complete, every page loads i18n.js before nav.js, runtime and picker present. */
const fs = require('fs'), path = require('path'), cp = require('child_process');
const root = path.join(__dirname, '..');
let fail = 0; const ok = (c, m) => { if (!c) { console.error('FAIL: ' + m); fail++; } };
const r = cp.spawnSync(process.execPath, [path.join(root, 'tools', 'build_i18n.js'), '--check'], { encoding: 'utf8' });
ok(r.status === 0, 'tools/build_i18n.js --check: ' + (r.stderr || '').trim());
const { LANGS, ROWS } = require('../tools/i18n_source.js');
LANGS.forEach((L) => {
  const f = path.join(root, 'i18n', L.code + '.js'); ok(fs.existsSync(f), 'missing i18n/' + L.code + '.js');
  if (fs.existsSync(f)) { const t = fs.readFileSync(f, 'utf8'); ok(t.includes('EM_I18N'), L.code + ' does not register with EM_I18N'); }
});
/* the picker list in i18n.js must match the generated languages */
const rt = fs.readFileSync(path.join(root, 'i18n.js'), 'utf8');
LANGS.forEach((L) => ok(rt.includes("['" + L.code + "', '" + L.name + "', '" + L.dir + "']"), 'i18n.js picker is missing ' + L.code));
/* placeholders and markup must survive translation */
ROWS.forEach((row) => row.forEach((x) => ok(!/[<>]/.test(x), 'markup in translation: ' + row[0])));
/* every page that has the shared header loads i18n.js, before nav.js */
let pages = 0, missing = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (e.name === 'node_modules' || e.name.startsWith('.')) continue;
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name.endsWith('.html')) {
      const h = fs.readFileSync(p, 'utf8');
      if (!/<div class="em-hd"/.test(h)) continue;
      pages++;
      const a = h.indexOf('i18n.js" data-em>'), b = h.indexOf('nav.js" data-em>');
      if (a < 0 || b < 0 || a > b) missing.push(path.relative(root, p));
    }
  }
})(root);
ok(!missing.length, 'pages without i18n.js before nav.js (run node tools/build_nav.js): ' + missing.slice(0, 5).join(', '));
ok(fs.readFileSync(path.join(root, 'sw.js'), 'utf8').includes("'./i18n.js'"), 'sw.js shell does not cache i18n.js');
if (fail) process.exit(1);
console.log('i18n tests passed: ' + LANGS.length + ' languages, ' + ROWS.length + ' strings, ' + pages + ' pages');
