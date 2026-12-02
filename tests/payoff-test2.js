const fs=require('fs'),vm=require('vm');const c={};vm.createContext(c);c.window=c;
vm.runInContext(fs.readFileSync('loan-engine.js','utf8'),c);
const P=c.ElecPayoff,L=c.ElecLoan;let pass=0,fail=0;const ok=(n,x,i)=>{if(x)pass++;else{fail++;console.log('FAIL',n,i===undefined?'':i)}};
const S=new Date(2026,11,1);const K={method:'known',original:5000000,origYears:20,origMonths:0,remYears:15,remMonths:0,rate:8.5,start:S};
const plan={monthly:5000,monthlyFrom:S,annual:100000,annualFrom:new Date(2027,3,1),lumps:[{date:new Date(2029,11,1),amount:200000},{date:new Date(2031,11,1),amount:300000}]};
let r=P.optimize({...K,plan,strategy:'tenure'});
ok('no errors',r.errors.length===0,r.errors);
ok('base 180',r.nRem===180);
// lumps applied at right instalments: Dec 2029 is k=37, Dec 2031 k=61
const lg=r.tenure.sim.log.filter(x=>x.type==='One-time').map(x=>[x.k,x.amount]);ok('lump k',JSON.stringify(lg)===JSON.stringify([[37,200000],[61,300000]]),lg);
const an=r.tenure.sim.log.filter(x=>x.type==='Yearly extra').map(x=>x.date.getMonth()+'/'+x.date.getFullYear());ok('every April',an.every(s=>s.startsWith('3/'))&&an[0]==='3/2027'&&an.length>=5,an);
// B keeps end date and has lower EMI; A saves more interest
ok('B not later than original',r.reduceEmi.months<=180&&r.reduceEmi.months>r.tenure.months,r.reduceEmi.months);
ok('A saves more',r.tenure.saved>r.reduceEmi.saved,[r.tenure.saved,r.reduceEmi.saved]);
ok('A shorter',r.tenure.monthsSaved>r.reduceEmi.monthsSaved);
ok('B emi lower',r.reduceEmi.emiEnd<r.base.emi,r.reduceEmi.emiEnd);
// single lump, B: EMI after = emi(bal, r, n-k)
let one=P.optimize({...K,plan:{lumps:[{date:new Date(2029,11,1),amount:500000}]},strategy:'emi'});
const row=one.reduceEmi.sim.rows[36];const exp=Math.round(L.emi(row.close,0.085/12,180-37)*100)/100;
ok('B emi recalculated',Math.abs(one.reduceEmi.sim.rows[37].pay-exp)<0.011,[one.reduceEmi.sim.rows[37].pay,exp]);
ok('B ends k=180',one.reduceEmi.months===180,one.reduceEmi.months);
ok('B closes 0',one.reduceEmi.sim.rows[179].close===0);
// zero rate
let z=P.optimize({method:'known',original:1200000,origYears:10,origMonths:0,remYears:5,remMonths:0,rate:0,start:S,plan:{monthly:10000,monthlyFrom:S},strategy:'tenure'});ok('zero',z.tenure.months===30&&z.tenure.interest===0,z.tenure.months);
// extra>balance
let big=P.optimize({...K,plan:{lumps:[{date:new Date(2027,5,1),amount:1e9}]},strategy:'tenure'});ok('capped',big.tenure.sim.rows.every(x=>x.close>=0)&&big.tenure.months===7,big.tenure.months);
// errors
ok('date before start',P.optimize({...K,plan:{lumps:[{date:new Date(2020,0,1),amount:1000}]}}).errors.length===1);
ok('after end',P.optimize({...K,plan:{lumps:[{date:new Date(2060,0,1),amount:1000}]}}).errors.length===1);
ok('none',P.optimize({...K,plan:{}}).errors.length===1);
ok('neg rate',P.optimize({...K,rate:-1,plan}).errors.length>0);
// unknown mode
let u=P.optimize({method:'unknown',balance:4000000,emi:43391,rate:8.5,start:S,plan:{monthly:5000,monthlyFrom:S},strategy:'emi'});ok('unknown emi strat',u.errors.length===0&&u.reduceEmi.months===u.nRem||u.reduceEmi.months===u.nRem-0,[u.reduceEmi.months,u.nRem]);
let ins=P.optimize({method:'unknown',balance:5000000,emi:30000,rate:8.5,start:S,plan});ok('negam',ins.errors.length===1);
// items alone <= combined
ok('items',r.items.length===4&&r.items.every(x=>x.saved<=r.chosen.saved+1),r.items.map(x=>x.saved));
// charges
let ch=P.optimize({...K,plan,chargePct:2});ok('charges',ch.tenure.charges===Math.round(ch.tenure.prepaid*2)/100&&ch.tenure.net===Math.round((ch.tenure.saved-ch.tenure.charges)*100)/100);
// no-plan-equivalent: tiny extra reproduces about base
console.log('pass',pass,'fail',fail,JSON.stringify({A:[r.tenure.saved,r.tenure.monthsSaved],B:[r.reduceEmi.saved,r.reduceEmi.emiEnd]}));
