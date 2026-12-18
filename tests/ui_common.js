/* Shared helpers for the Hours Calculator UI checks (Playwright, headless Chromium). Run a check: node tests/<mode>_ui_check.js */
const { chromium } = require('playwright'), path = require('path');
let fail = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { fail++; console.log('FAIL ' + m); } };
const eq = (a, b, m) => ok(String(a) === String(b), m + ': got ' + JSON.stringify(a) + ', expected ' + JSON.stringify(b));
async function open(dir, vp) {
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: vp || { width: 1100, height: 900 } }), p = await ctx.newPage(), errs = [];
  p.on('pageerror', (e) => errs.push('pageerror: ' + e)); p.on('console', (m) => { if (m.type() === 'error' && !/ERR_FILE_NOT_FOUND|ERR_TUNNEL|ERR_INTERNET|ERR_NAME|net::|Failed to load resource/.test(m.text())) errs.push('console: ' + m.text()); });
  await p.goto('file://' + path.join(__dirname, '../calculators', dir, 'index.html')); await p.waitForTimeout(300);
  return { b, p, errs };
}
const done = async (h, extra) => { ok(h.errs.length === 0, 'no page errors: ' + h.errs.join(' | ')); await h.b.close(); console.log(n + ' UI checks, ' + fail + ' failed'); process.exit(fail ? 1 : 0); };
module.exports = { ok, eq, open, done };
