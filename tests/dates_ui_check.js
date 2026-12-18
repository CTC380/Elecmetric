/* UI check for Mode 02 (calculators/hours-between-dates-calculator/). Run: node tests/dates_ui_check.js */
const { ok, eq, open, done } = require('./ui_common.js');
(async () => {
  const h = await open('hours-between-dates-calculator'), p = h.p, txt = async (s) => (await p.locator(s).innerText()).replace(/\s+/g, ' ').trim();
  eq(await txt('#ns .big'), '32 hours', 'default result'); const st = await txt('#ns .stats'); ok(st.includes('Decimal days 1.33') && st.includes('1 day 8 hours') && st.includes('Total minutes 1,920') && st.includes('Total seconds 115,200'), 'stats');
  ok(await p.locator('#ns-tz2').isHidden(), 'end timezone hidden without timezone');
  await p.fill('#ns-edate', '2026-11-16'); ok((await txt('#ns-err')).includes('earlier than the start'), 'end before start refused'); await p.click('[data-act="swap"]'); ok((await txt('#ns .big')).length > 0 && (await txt('#ns-err')) === '', 'swap fixes it'); await p.click('[data-act="reset"]');
  await p.click('[data-ex*="America/New_York"][data-ex*="2026-03-07"]'); eq(await txt('#ns .big'), '47 hours', 'spring forward chip'); ok((await txt('.hnotes')).includes('clocks changed'), 'DST note'); ok(await p.locator('#ns-tz2').isVisible(), 'end timezone shown');
  await p.click('[data-ex*="2026-10-31"]'); eq(await txt('#ns .big'), '49 hours', 'fall back chip');
  await p.click('[data-ex*="Kolkata"]'); eq(await txt('#ns .big'), '10 hours 15 minutes', 'flight chip'); eq(await p.inputValue('#ns-tz2'), 'Europe/London', 'end zone set');
  await p.fill('#ns-sdate', '2026-03-08'); await p.selectOption('#ns-tz', 'America/New_York'); await p.selectOption('#ns-tz2', 'same'); await p.fill('#ns-start', '02:30'); await p.selectOption('#ns-fmt', '24'); await p.fill('#ns-start', '02:30'); await p.fill('#ns-edate', '2026-03-09'); ok((await txt('#ns-err')).includes('does not exist'), 'DST gap rejected');
  await p.click('[data-act="reset"]'); await p.fill('#ns-sdate', ''); ok((await txt('#ns-err')) === '', 'empty date is not an error message'); eq(await p.locator('#ns .res').count(), 0, 'no result when empty');
  await p.click('[data-act="reset"]'); await p.selectOption('#ns-places', '4'); ok((await txt('#ns .res .sub')).includes('1.3333 decimal days'), 'places');
  const dl = p.waitForEvent('download'); await p.click('[data-act="dl"]'); eq((await dl).suggestedFilename(), 'hours-between-dates.txt', 'download');
  await p.setViewportSize({ width: 375, height: 800 }); ok((await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) <= 1, 'no horizontal overflow at 375px');
  ok(!/undefined|NaN|\[object Object\]/.test(await p.locator('main').innerText()), 'no undefined/NaN'); await done(h);
})();
