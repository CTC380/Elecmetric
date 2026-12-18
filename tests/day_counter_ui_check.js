/* Browser check for the Include end date defaults on the Day Counter pages (run: node tests/day_counter_ui_check.js). Needs Playwright. */
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();let bad=0;
const ok=(c,m)=>{if(!c){bad++;console.log('FAIL',m)}else console.log('ok  ',m)};
async function open(slug){const p=await b.newPage({viewport:{width:1100,height:900}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));await p.goto('file://'+require('path').resolve(__dirname,'..','calculators',slug,'index.html'));await p.waitForTimeout(300);p._errs=errs;return p}
const txt=async(p,sel)=>(await p.textContent(sel)||'').replace(/\s+/g,' ').trim();
// Business days: default both counted
let p=await open('business-days-calculator');
ok(await p.isChecked('#d-incl'),'business: Include end date checked by default');
ok(/both counted/.test(await txt(p,'#d-rule')),'business: rule note says both counted -> '+await txt(p,'#d-rule'));
// Mon 1 Jun 2026 to Fri 5 Jun 2026
await p.fill('#d-start','01/06/2026');await p.fill('#d-end','05/06/2026');await p.waitForTimeout(200);
let big=await txt(p,'.card.res .big');ok(/^5 business day/.test(big),'business: Mon-Fri = '+big);
await p.uncheck('#d-incl');await p.waitForTimeout(200);
big=await txt(p,'.card.res .big');ok(/^4 business day/.test(big),'business: unticked Mon-Fri = '+big);
ok(/not counted/.test(await txt(p,'#d-rule')),'business: note updates -> '+await txt(p,'#d-rule'));
await p.click('[data-act="reset"]');await p.waitForTimeout(200);
ok(await p.isChecked('#d-incl'),'business: Reset restores checked');
ok(p._errs.length==0,'business: no script errors '+p._errs.join(';'));
// Weekday/weekend
p=await open('weekday-weekend-calculator');
ok(await p.isChecked('#d-incl'),'weekday: checked by default');
await p.fill('#d-start','01/06/2026');await p.fill('#d-end','05/06/2026');await p.waitForTimeout(200);
big=await txt(p,'.card.res .big');ok(/^5 days/.test(big),'weekday: Mon-Fri headline '+big);
await p.uncheck('#d-incl');await p.waitForTimeout(200);big=await txt(p,'.card.res .big');ok(/^4 days/.test(big),'weekday: unticked '+big);
await p.click('[data-act="reset"]');await p.waitForTimeout(200);ok(await p.isChecked('#d-incl'),'weekday: Reset restores checked');
ok(p._errs.length==0,'weekday: no script errors');
// Calendar duration & day counter default unchecked
p=await open('calendar-duration-calculator');ok(!(await p.isChecked('#d-incl')),'duration: unchecked by default');ok(/not counted/.test(await txt(p,'#d-rule')),'duration note: '+await txt(p,'#d-rule'));
await p.check('#d-incl');await p.waitForTimeout(150);ok(/both counted/.test(await txt(p,'#d-rule')),'duration: note after tick');ok(p._errs.length==0,'duration: no errors');
p=await open('day-counter');ok(!(await p.isChecked('#d-incl')),'day counter: unchecked by default');
await p.fill('#d-start','01/06/2026');await p.fill('#d-end','05/06/2026');await p.waitForTimeout(200);
big=await txt(p,'.card.res .big');ok(/^4 days/.test(big),'day counter: Mon..Fri calendar days exclusive '+big);
await p.selectOption('#d-type','work');await p.waitForTimeout(250);
ok(await p.isChecked('#d-incl'),'day counter: switching to business days ticks Include end date');
big=await txt(p,'.card.res .big');ok(/^5 business day/.test(big),'day counter: business headline '+big);
await p.uncheck('#d-incl');await p.selectOption('#d-type','cal');await p.selectOption('#d-type','work');await p.waitForTimeout(200);
ok(!(await p.isChecked('#d-incl')),'day counter: manual choice is respected after switching type');
ok(p._errs.length==0,'daycounter: no script errors '+p._errs.join(';'));
console.log(bad?('FAILED '+bad):'ALL OK');await b.close();process.exit(bad?1:0)})();
