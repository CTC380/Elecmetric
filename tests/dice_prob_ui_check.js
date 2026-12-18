/* Browser check for Mode 04: node tests/dice_prob_ui_check.js [shotsDir] */
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs'); const D = require('../tools/dice_engine.js');
const url = 'file://' + path.join(__dirname, '../calculators/dice-probability-calculator/index.html'), shots = process.argv[2];
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL: ' + m); } };
(async () => {
  const br = await chromium.launch(), ctx = await br.newContext({ viewport: { width: 1200, height: 900 }, acceptDownloads: true }), pg = await ctx.newPage(); const errs = [], reqs = [];
  pg.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); }); pg.on('pageerror', e => errs.push(e.message)); pg.on('request', r => { if (!/^(file|data):|^https:\/\/www\.googletagmanager\.com\//.test(r.url())) reqs.push(r.url()); });
  await pg.goto(url); await pg.evaluate(() => localStorage.clear()); await pg.reload();
  const txt = async (s) => (await pg.locator(s).innerText()).replace(/\s+/g, ' ').trim(), wait = () => pg.waitForTimeout(500);
  const set = async (n, s, m, ev, a, b) => { await pg.fill('#nd', n); await pg.fill('#sd', s); await pg.fill('#md', m); await pg.selectOption('#ev', ev); await pg.fill('#ta', a); if (b) await pg.fill('#tb', b); await wait(); };
  let o = await txt('#out'); ok(/16\.666667\d*%/.test(o) && /1\/6/.test(o), 'default 2d6=7: ' + o.slice(0, 150)); ok(/1 in 6/.test(o), 'odds 1 in 6'); ok(/Expected total, N\(S\+1\)\/2 \+ M 7/.test(o), 'mean 7');
  ok(/6 ordered ways|The 6 ordered ways to make 7/.test(await txt('#dist')), 'six ordered ways listed'); ok((await pg.locator('#dist .combos span').count()) === 6, 'six combo chips'); ok(/1 \+ 6/.test(await txt('#dist .combos')), 'contains 1 + 6');
  ok(await pg.locator('#out svg.dchart rect.bh').count() === 1, 'one highlighted bar'); const checks = await txt('#verify'); ok(!/✘/.test(checks) && /✔/.test(checks) && /Every check passed/.test(checks), 'checks pass: ' + checks.slice(0, 200)); ok(/Listing all 36 ordered outcomes/.test(checks), 'brute-force check present');
  // compare many configs with the engine
  const cases = [['3', '6', '0', 'ge', '15', ''], ['1', '20', '0', 'ge', '15', ''], ['4', '6', '0', 'bt', '12', '16'], ['2', '6', '0', 'le', '4', ''], ['2', '6', '3', 'ge', '10', ''], ['10', '6', '0', 'ge', '40', ''], ['5', '8', '-2', 'eq', '14', ''], ['6', '6', '0', 'bt', '20', '25']];
  for (const [n, s, m, ev, a, b] of cases) { await set(n, s, m, ev, a, b); const d = D.sumDist(+n, +s), mn = d.min + +m; const lo = ev === 'ge' || ev === 'eq' || ev === 'bt' ? +a : -1e9, hi = ev === 'le' ? +a : ev === 'bt' ? +b : ev === 'eq' ? +a : 1e9; let fav = 0n; d.counts.forEach((c, i) => { const t = mn + i; if (t >= lo && t <= hi) fav += c; }); const want = D.fmtPct(fav, d.total, 8); const got = (await txt('#out .big .v')); ok(got === want, n + 'd' + s + (m !== '0' ? '+' + m : '') + ' ' + ev + ' ' + a + ' ' + b + ': ' + got + ' vs ' + want); ok(!/✘/.test(await txt('#verify')), 'checks pass for ' + n + 'd' + s); }
  await set('3', '6', '0', 'ge', '15', ''); ok(/9\.259259\d*%/.test(await txt('#out .big .v')) && /5\/54/.test(await txt('#out')), '3d6>=15 = 5/54'); 
  // out-of-range and edge targets
  await set('2', '6', '0', 'eq', '13', ''); ok(/^0%?/.test(await txt('#out .big .v')) && /outside the possible totals 2 to 12/.test(await txt('#out')), 'impossible total'); await set('2', '6', '0', 'ge', '2', ''); ok(/^100%/.test(await txt('#out .big .v')) && /certain/.test(await txt('#out')), 'certain event'); await set('2', '6', '0', 'le', '99', ''); ok(/^100%/.test(await txt('#out .big .v')), 'at most above max = 100%');
  // face tracker
  await set('3', '6', '0', 'eq', '10', ''); await pg.fill('#face', '6'); await wait(); ok(/at least one of the 3 dice shows a 6: 42\.1296\d*%/.test(await txt('#dist')), 'at least one six in 3 dice 91/216: ' + (await txt('#dist')).slice(0, 400));
  // validation
  const bad = [['#nd', '0', '#nd-e', /at least 1/i], ['#sd', '1', '#sd-e', /at least 2 sides/i], ['#md', '1.5', '#md-e', /whole/i], ['#ta', 'x', '#ta-e', /digits/i], ['#face', '9', '#face-e', /1 to 6/]];
  for (const [f, v, e, re] of bad) { const old = await pg.inputValue(f); await pg.fill(f, v); await wait(); ok(re.test(await txt(e)), 'error ' + f + '=' + v + ': ' + await txt(e)); ok(/Fix the highlighted/.test(await txt('#out')), 'results replaced by prompt'); await pg.fill(f, old); await wait(); }
  await pg.selectOption('#ev', 'bt'); await pg.fill('#ta', '10'); await pg.fill('#tb', '5'); await wait(); ok(/must not be below/.test(await txt('#tb-e')), 'range order error'); await pg.fill('#tb', '12'); await wait();
  // big cases: paging, csv, limits
  await set('100', '20', '0', 'ge', '1100', ''); ok(/Page \d+ of 20/.test(await txt('#dist')), 'paged table for 1,901 rows: ' + (await txt('#dist')).slice(0, 100)); const p0 = await txt('#dist h3:last-of-type'); await pg.click('[data-page="1"]'); ok((await txt('#dist h3:last-of-type')) !== p0, 'next page changes rows');
  const [dl] = await Promise.all([pg.waitForEvent('download'), pg.click('#csv')]); const f = await dl.path(); const csv = fs.readFileSync(f, 'utf8').trim().split('\n'); ok(csv[0] === 'total,ways,probability,at_least,at_most' && csv.length === 1902, 'csv rows ' + csv.length); ok(csv[1].startsWith('100,1,'), 'csv first row ' + csv[1].slice(0, 30));
  await set('1000', '1000', '0', 'ge', '500000', ''); ok(/exact distributions up to 100 dice/i.test(await txt('#out')) && /Variance/.test(await txt('#out')), 'beyond exact limit shows closed forms'); ok(await pg.locator('#detail').isHidden(), 'detail hidden');
  await set('2', '6', '0', 'eq', '7', ''); await pg.click('[data-ex="4|6|0|bt|12|16|6"]'); await wait(); ok((await pg.inputValue('#nd')) === '4' && (await pg.inputValue('#tb')) === '16', 'example chip fills fields'); ok(!(await pg.locator('#fb').isHidden()), 'between shows second target');
  await pg.reload(); ok((await pg.inputValue('#nd')) === '4', 'settings persist'); ok(errs.length === 0, 'no console errors ' + errs.join('|')); ok(reqs.length === 0, 'no network');
  if (shots) { await pg.click('#reset'); await wait(); await pg.screenshot({ path: shots + '/prob-light.png', fullPage: true });
    const d = await br.newContext({ colorScheme: 'dark', viewport: { width: 1200, height: 900 } }), dp = await d.newPage(); await dp.goto(url); await dp.waitForTimeout(500); await dp.screenshot({ path: shots + '/prob-dark.png' }); await d.close();
    const mo = await br.newContext({ viewport: { width: 390, height: 844 }, isMobile: true }), mp = await mo.newPage(); await mp.goto(url); await mp.waitForTimeout(500); ok(await mp.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'no horizontal scroll at 390px: ' + await mp.evaluate(() => document.documentElement.scrollWidth)); await mo.close(); }
  await br.close(); console.log(pass + ' browser checks, ' + (fail ? fail + ' FAILED' : 'all passing')); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
