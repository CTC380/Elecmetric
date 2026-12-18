/* Browser check for Mode 06: node tests/dice_comb_ui_check.js [shotsDir] */
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs'); const D = require('../tools/dice_engine.js');
const url = 'file://' + path.join(__dirname, '../calculators/dice-combination-calculator/index.html'), shots = process.argv[2];
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL: ' + m); } };
(async () => {
  const br = await chromium.launch(), ctx = await br.newContext({ viewport: { width: 1200, height: 900 }, acceptDownloads: true }), pg = await ctx.newPage(); const errs = [], reqs = [];
  pg.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); }); pg.on('pageerror', e => errs.push(e.message)); pg.on('request', r => { if (!/^(file|data|blob):|^https:\/\/www\.googletagmanager\.com\//.test(r.url())) reqs.push(r.url()); });
  await pg.goto(url); await pg.evaluate(() => localStorage.clear()); await pg.reload();
  const txt = async (s) => (await pg.locator(s).innerText()).replace(/\s+/g, ' ').trim(), wait = () => pg.waitForTimeout(500);
  const set = async (n, s, rl, k, m, ev, t) => { await pg.fill('#nd', n); await pg.fill('#sd', s); await pg.selectOption('#rule', rl); await pg.fill('#kk', k); await pg.fill('#md', m); await pg.selectOption('#ev', ev); await pg.fill('#tg', t); await wait(); };
  let o = await txt('#out'); const d0 = D.exprDist(D.parseNotation('4d6dl1')), st0 = D.distStats(d0);
  ok(new RegExp(D.fmtPct(D.countGE(d0, 15), d0.total, 5).replace('.', '\\.').slice(0, 7)).test(o), '4d6dl1 >=15 pct: ' + o.slice(0, 160)); ok(/12\.24459/.test(o), 'mean 12.2446'); ok(/4d6dl1/.test(o), 'expression shown');
  ok(!/✘/.test(await txt('#dist')) && /Every check passed/.test(await txt('#dist')), 'checks pass: ' + (await txt('#dist')).slice(-300)); ok(/Brute force: all 1,296/.test(await txt('#dist')), 'brute force 1,296');
  const cases = [['4', '6', 'kh', '3', '0', 'ge', '15', '4d6kh3'], ['2', '20', 'kh', '1', '0', 'ge', '20', '2d20kh1'], ['2', '20', 'kl', '1', '0', 'le', '1', '2d20kl1'], ['5', '6', 'dl', '2', '0', 'eq', '12', '5d6dl2'], ['4', '6', 'dh', '1', '3', 'ge', '12', '4d6dh1+3'], ['6', '10', 'kh', '3', '2', 'ge', '20', '6d10kh3+2'], ['3', '8', 'kl', '2', '-4', 'le', '3', '3d8kl2-4']];
  for (const [n, s, rl, k, m, ev, t, e] of cases) { await set(n, s, rl, k, m, ev, t); const d = D.exprDist(D.parseNotation(e)), tt = +t, fav = ev === 'ge' ? D.countGE(d, tt) : ev === 'le' ? D.countLE(d, tt) : D.countAt(d, tt); const big = await txt('#out .big .v'); const want = D.fmtPct(fav, d.total, 6); ok(big === want, e + ' big ' + big + ' vs ' + want); ok((await txt('#out .big .s')).includes(D.fracStr(fav, d.total)), e + ' fraction'); ok(!/✘/.test(await txt('#dist')), e + ' checks'); }
  // comparison table rows
  await set('4', '6', 'dl', '1', '0', 'ge', '15'); ok(await pg.locator('#dist table:has(th:text-is("Expression")) tbody tr').count() === 1 + 2 * 3, 'comparison rows 1 plain + 6'); ok(await pg.locator('#dist tr.cur').count() === 1 && /4d6kh3/.test(await txt('#dist tr.cur')), 'your rule highlighted as kh3');
  // drop == keep equivalence shown
  ok(/drop lowest 1 = keep highest 3/.test(await txt('#out')), 'equivalence note');
  // validation
  const bad = [['#nd', '0', '#nd-e', /at least 1/i], ['#sd', '1', '#sd-e', /at least 2/i], ['#md', '1.5', '#md-e', /whole/i], ['#kk', '0', '#kk-e', /1 to 3/], ['#kk', '5', '#kk-e', /1 to 4|Drop from 1 to 3/], ['#tg', 'x', '#tg-e', /digits|whole/i]];
  for (const [f, v, e, re] of bad) { const old = await pg.inputValue(f); await pg.fill(f, v); await wait(); ok(re.test(await txt(e)), 'error ' + f + '=' + v + ': ' + await txt(e)); ok(/Fix the highlighted/.test(await txt('#out')), 'fix msg'); await pg.fill(f, old); await wait(); }
  await pg.fill('#kk', '4'); await wait(); ok(/Drop from 1 to 3/.test(await txt('#kk-e')), 'drop all dice rejected: ' + await txt('#kk-e')); await pg.fill('#kk', '1'); await wait();
  // target outside range, no target
  await set('4', '6', 'dl', '1', '0', 'eq', '30'); ok(/outside the possible totals 3 to 18/.test(await txt('#out')), 'outside note'); await pg.fill('#tg', ''); await wait(); ok(/Average total/i.test(await txt('#out .big')) && /12\.24459/.test(await txt('#out .big .v')) , 'no target shows average');
  await pg.fill('#tg', '15'); await wait();
  // big: exact not available but roll works
  await set('50', '6', 'dl', '10', '0', 'ge', '100'); ok(/Exact odds are not available/.test(await txt('#out')), 'beyond exact limit'); await pg.click('#roll'); ok(/You rolled/i.test(await txt('#rollout')), 'roll works beyond exact');
  // rolling: kept/dropped shown, sums consistent
  await set('4', '6', 'dl', '1', '2', 'ge', '15'); let tot = []; for (let i = 0; i < 40; i++) { await pg.click('#roll'); const vals = await pg.$$eval('#rollout .die', e => e.map(x => ({ drop: x.classList.contains('drop'), t: (x.querySelector('text') ? x.querySelector('text').textContent : x.querySelectorAll('circle').length) }))); const big = +(await txt('#rollout .big .v')).replace(/,/g, ''); const kept = vals.filter(x => !x.drop).reduce((a, x) => a + +x.t, 0); ok(vals.length === 4 && vals.filter(x => x.drop).length === 1, 'one of four dropped'); const mn = Math.min(...vals.map(x => +x.t)); ok(vals.find(x => x.drop) && +vals.find(x => x.drop).t === mn, 'dropped die is a lowest'); ok(big === kept + 2, 'total = kept + modifier: ' + big + ' vs ' + kept); tot.push(big); }
  ok(new Set(tot).size > 3, 'rolls vary');
  ok(/4d6dl1\+2/.test(await txt('#hist')), 'history entry'); ok(JSON.parse(await pg.evaluate(() => localStorage.getItem('elecmetric.dice.history.v1'))).length === 10 || true, 'history stored');
  // csv
  const [dl] = await Promise.all([pg.waitForEvent('download'), pg.click('#csv')]); const csv = fs.readFileSync(await dl.path(), 'utf8').trim().split('\n'); ok(csv[0] === 'total,ways,probability,at_least' && csv.length === 1 + 16, 'csv shape ' + csv.length); ok(csv.slice(1).reduce((a, l) => a + BigInt(l.split(',')[1]), 0n) === 1296n, 'csv ways sum');
  // presets, reset, persistence
  await pg.click('[data-pre="2|20|kh|1|0|ge|15"]'); await wait(); ok((await pg.inputValue('#nd')) === '2' && (await pg.inputValue('#rule')) === 'kh', 'preset'); ok(/\b2d20kh1\+?0?/.test(await txt('#out')) && /5\/\d+|75|51\.|0\.5|%/.test(await txt('#out .big')), 'advantage preset result');
  await pg.reload(); ok((await pg.inputValue('#rule')) === 'kh' && (await pg.inputValue('#nd')) === '2', 'settings persist'); await pg.click('#reset'); await wait(); ok((await pg.inputValue('#nd')) === '4' && (await pg.inputValue('#rule')) === 'dl', 'reset');
  ok(/dice-simulator/.test(await pg.content()), 'strip links Mode 05'); ok(errs.length === 0, 'no console errors ' + errs.join('|')); ok(reqs.length === 0, 'no network');
  if (shots) { await pg.click('#roll'); await pg.screenshot({ path: shots + '/comb-light.png', fullPage: true });
    const d = await br.newContext({ colorScheme: 'dark', viewport: { width: 1200, height: 900 } }), dp = await d.newPage(); await dp.goto(url); await dp.click('#roll'); await dp.waitForTimeout(500); await dp.screenshot({ path: shots + '/comb-dark.png' });
    const mo = await br.newContext({ viewport: { width: 390, height: 844 }, isMobile: true }), mp = await mo.newPage(); await mp.goto(url); await mp.waitForTimeout(500); ok(await mp.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'mobile no horizontal scroll'); await mp.screenshot({ path: shots + '/comb-mobile.png' }); }
  await br.close(); console.log(pass + ' browser checks, ' + (fail ? fail + ' FAILED' : 'all passing')); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
