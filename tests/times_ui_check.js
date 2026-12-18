/* UI check for Mode 01 (calculators/hours-calculator/): drives the real page in Chromium. Run: node tests/times_ui_check.js */
const { ok, eq, open, done } = require('./ui_common.js');
(async () => {
  const h = await open('hours-calculator'), p = h.p, txt = async (s) => (await p.locator(s).innerText()).replace(/\s+/g, ' ').trim();
  eq(await txt('#ns .big'), '8 hours 45 minutes', 'default result'); ok((await txt('#ns .res .sub')).includes('8.75 decimal hours') && (await txt('#ns .res .sub')).includes('525 minutes') && (await txt('#ns .res .sub')).includes('31,500 seconds'), 'default sub line');
  ok((await txt('#ns .stats')).includes('Total hours 8'), 'stat total hours'); ok((await txt('#ns .stats')).includes('Remaining minutes 45'), 'stat remaining minutes');
  ok((await txt('#ns-steps')).includes('1,095') && (await txt('#ns-verify')).includes('✓') && !(await txt('#ns-verify')).includes('✗'), 'working and checks shown');
  // overnight: same-day error then the one-click fix
  await p.selectOption('#ns-fmt', '24'); eq(await p.inputValue('#ns-start'), '09:30', 'format switch converts start'); eq(await p.inputValue('#ns-end'), '18:15', 'format switch converts end');
  ok(await p.locator('#ns-start-ap').isHidden(), 'AM/PM hidden in 24-hour');
  await p.fill('#ns-start', '22:00'); await p.fill('#ns-end', '06:00');
  ok((await txt('#ns-err')).includes('earlier than the start time'), 'same-day end before start refused'); eq(await p.locator('#ns .res').count(), 0, 'no result while invalid');
  await p.click('[data-act="usenext"]'); eq(await txt('#ns .big'), '8 hours', 'next-day fix gives 8 hours'); eq(await p.inputValue('#ns-eday'), '1', 'end day set to next day');
  // invalid clock
  await p.fill('#ns-start', '25:00'); ok((await txt('#ns-err')).includes('hours must be 0 to 23'), '25:00 rejected'); ok(await p.locator('#ns-start.bad').count() === 1, 'bad field marked');
  await p.fill('#ns-start', '12:75'); ok((await txt('#ns-err')).includes('minutes must be 0 to 59'), '12:75 rejected');
  // >24 hours, same time cases
  await p.fill('#ns-start', '08:00'); await p.fill('#ns-end', '16:00'); eq(await txt('#ns .big'), '1 day'.length ? '32 hours' : '', '08:00 next day 16:00 = 32 hours'); ok((await txt('#ns .res .sub')).startsWith('32:00'), 'shown as 32:00 not wrapped');
  await p.fill('#ns-start', '10:00'); await p.fill('#ns-end', '10:00'); eq(await txt('#ns .big'), '24 hours', 'full day'); await p.selectOption('#ns-eday', '0'); eq(await txt('#ns .big'), '0 hours', 'same time zero');
  // custom days
  await p.selectOption('#ns-eday', 'c'); await p.fill('#ns-days', '3'); eq(await txt('#ns .big'), '72 hours', 'custom 3 days'); await p.fill('#ns-days', 'x'); ok((await txt('#ns-err')).includes('whole number'), 'bad days rejected');
  // break
  await p.selectOption('#ns-eday', '0'); await p.fill('#ns-start', '08:00'); await p.fill('#ns-end', '16:30'); await p.fill('#ns-break', '30'); ok((await txt('#ns .stats')).includes('After break (30 minutes) 8:00'), 'break net 8:00'); await p.fill('#ns-break', '600'); ok((await txt('#ns-err')).includes('longer than the interval'), 'break too long');
  await p.fill('#ns-break', '');
  // 12-hour with inline suffix, AM/PM selector
  await p.selectOption('#ns-fmt', '12'); await p.fill('#ns-start', '12:00'); await p.selectOption('#ns-start-ap', 'am'); await p.fill('#ns-end', '12:00'); await p.selectOption('#ns-end-ap', 'pm'); eq(await txt('#ns .big'), '12 hours', '12:00 AM to 12:00 PM');
  await p.fill('#ns-start', '9:30 PM'); await p.fill('#ns-end', '11:00 PM'); eq(await txt('#ns .big'), '1 hour 30 minutes', 'inline PM suffix overrides selector');
  // chips + places + swap + reset
  await p.click('[data-ex*="08:00"][data-ex*="16:00"]'); eq(await txt('#ns .big'), '32 hours', 'chip 08:00 to next day 16:00');
  await p.click('[data-act="reset"]'); eq(await txt('#ns .big'), '8 hours 45 minutes', 'reset');
  await p.selectOption('#ns-places', '4'); ok((await txt('#ns .res .sub')).includes('8.7500'), 'decimal places 4');
  await p.click('[data-act="swap"]'); ok((await txt('#ns-err')).includes('earlier'), 'swap makes end earlier: refused');
  await p.click('[data-act="reset"]');
  // seconds
  await p.selectOption('#ns-fmt', '24'); await p.fill('#ns-start', '07:15:30'); await p.fill('#ns-end', '11:45:10'); eq(await txt('#ns .big'), '4 hours 29 minutes 40 seconds', 'seconds input'); ok((await txt('#ns .res .sub')).includes('16,180 seconds'), 'seconds total');
  // copy + download exist, history saves
  await p.waitForTimeout(1500); ok((await txt('#ns-hist')).includes('4 hours 29 minutes 40 seconds'), 'history saved');
  const dl = p.waitForEvent('download'); await p.click('[data-act="dl"]'); const d = await dl; eq(d.suggestedFilename(), 'hours-between-times.txt', 'download name');
  // mobile layout: no horizontal overflow
  await p.setViewportSize({ width: 375, height: 800 }); const ov = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); ok(ov <= 1, 'no horizontal overflow at 375px (' + ov + ')');
  // page content
  const html = await p.content(); ok(!/undefined|NaN|\[object Object\]/.test(await p.locator('main').innerText()), 'no undefined/NaN in page text'); eq(await p.locator('h1').count(), 1, 'one h1');
  await done(h);
})();
