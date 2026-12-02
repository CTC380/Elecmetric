const fs=require('fs'),vm=require('vm');const c={};vm.createContext(c);c.window=c;vm.runInContext(fs.readFileSync('loan-engine.js','utf8'),c);
const P=c.ElecPayoff;let pass=0,fail=0;const ok=(n,x,i)=>{if(x)pass++;else{fail++;console.log('FAIL',n,i===undefined?'':i)}};
const S=new Date(2026,11,1);const K={method:'known',original:5000000,origYears:20,origMonths:0,remYears:15,remMonths:0,rate:8.5,start:S};
const PL={monthly:5000,monthlyFrom:1,annual:100000,annualFrom:12,lumps:[{m:36,amount:200000}]};
const none={type:'none'};
const r0=P.netSavings({...K,plan:PL,charge:none});ok('ok',r0.errors.length===0,r0.errors);
const m2=P.optimize({...K,strategy:'tenure',plan:{monthly:5000,monthlyFrom:S,annual:100000,annualFrom:new Date(2027,10,1),lumps:[{date:new Date(2029,10,1),amount:200000}]}});
ok('gross = Mode02 saved',Math.abs(r0.main.gross-m2.tenure.saved)<0.01,[r0.main.gross,m2.tenure.saved]);
ok('none: net=gross, no costs',r0.main.net===r0.main.gross&&r0.main.costs===0);
// percentage of prepaid, each = Mode 02 charge model
const p2=P.netSavings({...K,plan:PL,charge:{type:'percentage',pct:2,basis:'prepaid',timing:'each'}});const m2c=P.optimize({...K,strategy:'tenure',chargePct:2,plan:{monthly:5000,monthlyFrom:S,annual:100000,annualFrom:new Date(2027,10,1),lumps:[{date:new Date(2029,10,1),amount:200000}]}});
ok('pct prepaid each = Mode 02',Math.abs(p2.main.costs-m2c.tenure.charges)<0.01&&Math.abs(p2.main.net-m2c.tenure.net)<0.01,[p2.main.costs,m2c.tenure.charges]);
ok('charges = 2% of prepaid',Math.abs(p2.main.charges-p2.main.prepaid*0.02)<0.1);
// fixed each: events * fixed
const fx=P.netSavings({...K,plan:PL,charge:{type:'fixed',fixed:500,timing:'each'}});ok('fixed each',fx.main.charges===500*fx.main.events&&fx.main.events>100,[fx.main.charges,fx.main.events]);
const fo=P.netSavings({...K,plan:PL,charge:{type:'fixed',fixed:500,timing:'once'}});ok('fixed once',fo.main.charges===500);
// one-time percentage of outstanding: only first event, = pct * balance before first extra
const po=P.netSavings({...K,plan:PL,charge:{type:'percentage',pct:2,basis:'outstanding',timing:'once'}});const ev0=po.main.sim.events[0];ok('pct outstanding once',po.main.charges===Math.round(ev0.before*2)/100&&po.main.sim.events.filter(e=>e.charge>0).length===1,[po.main.charges,ev0.before]);
// pct outstanding each is larger than pct prepaid each
const poe=P.netSavings({...K,plan:PL,charge:{type:'percentage',pct:1,basis:'outstanding',timing:'each'}});ok('outstanding each larger',poe.main.costs>p2.main.costs/2);
// tax
const tx=P.netSavings({...K,plan:PL,charge:{type:'percentage',pct:2,basis:'prepaid',timing:'each',tax:18}});ok('tax',Math.abs(tx.main.tax-p2.main.charges*0.18)<0.5&&Math.abs(tx.main.costs-p2.main.costs*1.18)<0.5,[tx.main.tax,tx.main.costs]);
// other costs: once, with first prepayment, even when charge is none
const ot=P.netSavings({...K,plan:PL,charge:{type:'none',other:7500}});ok('other cost once',ot.main.other===7500&&ot.main.charges===0&&ot.main.net===Math.round((ot.main.gross-7500)*100)/100&&ot.main.sim.events[0].other===7500&&ot.main.sim.events.slice(1).every(e=>e.other===0));
// break-even pct: net ~0 at that rate
const be=P.netSavings({...K,plan:PL,charge:{type:'percentage',pct:1,basis:'prepaid',timing:'each'}}).breakEven;ok('be pct',be.type==='percentage'&&be.value>1&&be.value<100,be);
const L1=P.netSavings({...K,plan:{lumps:[{m:170,amount:100000}]},charge:{type:'percentage',pct:1,basis:'prepaid',timing:'each'}});const chk=P.netSavings({...K,plan:{lumps:[{m:170,amount:100000}]},charge:{type:'percentage',pct:L1.breakEven.value,basis:'prepaid',timing:'each'}});ok('be pct net~0',L1.breakEven.value<10&&Math.abs(chk.main.net)<1,[L1.breakEven.value,chk.main.net]);
// break-even fixed
const bf=P.netSavings({...K,plan:PL,charge:{type:'fixed',fixed:100,timing:'each'}}).breakEven;const chk2=P.netSavings({...K,plan:PL,charge:{type:'fixed',fixed:bf.value,timing:'each'}});ok('be fixed',Math.abs(chk2.main.net)<5,[bf.value,chk2.main.net]);
// single lump scenario: big charge -> not worth it
const lump=P.netSavings({...K,plan:{lumps:[{m:176,amount:100000}]},charge:{type:'percentage',pct:5,basis:'prepaid',timing:'each'}});ok('late small lump with 5% not worth it',lump.main.net<0&&!lump.worth&&lump.breakEven.type==='percentage'&&lump.breakEven.value<5,[lump.main.net,lump.breakEven]);
ok('early lump with 2% still worth it',P.netSavings({...K,plan:{lumps:[{m:6,amount:500000}]},charge:{type:'percentage',pct:2,basis:'prepaid',timing:'each'}}).worth);
// levers, sens
ok('levers',r0.levers.length===3&&r0.levers.every(x=>x.net<=r0.main.net+1));
ok('sens monotone',p2.sens.every((x,i,a)=>i===0||x.net<=a[i-1].net)&&p2.sens.some(x=>x.you)&&p2.sens[0].net===p2.main.gross);
ok('sens fixed',fx.sens.length>=6&&fx.sens[0].net===fx.main.gross);
// metrics
ok('metrics',Math.abs(p2.share-p2.main.costs/p2.main.gross*100)<1e-9&&Math.abs(p2.chargeOnPrepaid-2)<0.05);
// reduce EMI strategy works
const em=P.netSavings({...K,plan:{lumps:[{m:12,amount:500000}]},strategy:'emi',charge:none});ok('emi strategy',em.errors.length===0&&em.main.months===180&&em.main.gross>0);
// validation
ok('no plan',P.netSavings({...K,plan:{},charge:none}).errors.length===1);
ok('bad type',P.netSavings({...K,plan:PL,charge:{type:'x'}}).errors.length>0);
ok('neg fixed',P.netSavings({...K,plan:PL,charge:{type:'fixed',fixed:-1}}).errors.length>0);
ok('pct>10',P.netSavings({...K,plan:PL,charge:{type:'percentage',pct:11}}).errors.length>0);
ok('neg rate',P.netSavings({...K,rate:-1,plan:PL,charge:none}).errors.length>0);
ok('lump month',P.netSavings({...K,plan:{lumps:[{m:999,amount:1}]},charge:none}).errors.length>0);
const un=P.netSavings({method:'unknown',balance:4000000,emi:43391,rate:8.5,start:S,plan:PL,charge:{type:'percentage',pct:2}});ok('unknown',un.errors.length===0&&un.main.gross>0);
const z=P.netSavings({method:'known',original:1200000,origYears:10,origMonths:0,remYears:5,remMonths:0,rate:0,start:S,plan:{monthly:10000,monthlyFrom:1},charge:{type:'percentage',pct:1}});ok('zero rate: gross 0, net negative, never worth',z.main.gross===0&&z.main.net<0&&z.breakEven.never===true,z.breakEven);
// RBI guidance
const g1=P.rbiGuidance('floating_individual','after'),g2=P.rbiGuidance('floating_individual','before'),g3=P.rbiGuidance('floating_business','after'),g4=P.rbiGuidance('fixed','after'),g5=P.rbiGuidance('other_borrower','unsure'),g6=P.rbiGuidance('x','unsure');
ok('rbi levels',g1.level==='free'&&g2.level==='check'&&g3.level==='check'&&g4.level==='may'&&g5.level==='may'&&g6.level==='check',[g1.level,g2.level,g3.level,g4.level,g5.level,g6.level]);
ok('rbi text',/non-business/.test(g1.text)&&/₹50 lakh/.test(g3.text)&&/1 January 2026/.test(g1.text+g2.text)&&/before/.test(g2.text)&&g1.effective==='1 January 2026');
console.log('pass',pass,'fail',fail,JSON.stringify({gross:r0.main.gross,p2:[p2.main.costs,p2.main.net],be:be.value,ev:fx.main.events}));
