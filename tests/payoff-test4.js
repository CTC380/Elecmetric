const fs=require('fs'),vm=require('vm');const c={};vm.createContext(c);c.window=c;vm.runInContext(fs.readFileSync('loan-engine.js','utf8'),c);
const P=c.ElecPayoff;let pass=0,fail=0;const ok=(n,x,i)=>{if(x)pass++;else{fail++;console.log('FAIL',n,i===undefined?'':i)}};
const S=new Date(2026,11,1);const K={method:'known',original:5000000,origYears:20,origMonths:0,remYears:15,remMonths:0,rate:8.5,start:S};
const strat=[{name:'A',mode:'tenure'},{name:'B',monthly:5000,monthlyFrom:1},{name:'C',annual:100000,annualFrom:12},{name:'D',lumps:[{m:12,amount:500000}]},{name:'E',monthly:5000,monthlyFrom:1,annual:100000,annualFrom:12}];
const r=P.compare({...K,strategies:strat});ok('no err',r.errors.length===0,r.errors);
const S0=r.strategies;
ok('A equals baseline',S0[0].none&&S0[0].saved===0&&S0[0].months===180&&S0[0].interest===r.base.interest);
// cross-check vs Mode 01 and Mode 02 engines
const m1=P.payoff({...K,plan:{monthly:5000,monthlyFrom:1}});ok('B = Mode01 monthly',Math.abs(S0[1].saved-m1.saved)<0.01&&S0[1].months===m1.accel.months,[S0[1].saved,m1.saved]);
const m1c=P.payoff({...K,plan:{annual:100000,annualFrom:12}});ok('C = Mode01 annual',Math.abs(S0[2].saved-m1c.saved)<0.01);
const m1d=P.payoff({...K,plan:{once:[{m:12,amount:500000}]}});ok('D = Mode01 lump',Math.abs(S0[3].saved-m1d.saved)<0.01&&S0[3].months===m1d.accel.months,[S0[3].saved,m1d.saved]);
const m1e=P.payoff({...K,plan:{monthly:5000,monthlyFrom:1,annual:100000,annualFrom:12}});ok('E = Mode01 combined',Math.abs(S0[4].saved-m1e.saved)<0.01);
const m2=P.optimize({...K,strategy:'tenure',plan:{monthly:5000,monthlyFrom:S,annual:100000,annualFrom:new Date(2027,10,1),lumps:[{date:new Date(2027,10,1),amount:500000}]}});
const e2=P.compare({...K,strategies:[{name:'X',monthly:5000,monthlyFrom:1,annual:100000,annualFrom:12,lumps:[{m:12,amount:500000}]}]});ok('= Mode02 tenure',Math.abs(e2.strategies[0].saved-m2.tenure.saved)<0.01,[e2.strategies[0].saved,m2.tenure.saved]);
// reduce EMI mode equals Mode 02 reduce EMI
const e3=P.compare({...K,strategies:[{name:'X',mode:'emi',lumps:[{m:12,amount:500000}]}]});const m3=P.optimize({...K,strategy:'emi',plan:{lumps:[{date:new Date(2027,10,1),amount:500000}]}});ok('= Mode02 reduce EMI',Math.abs(e3.strategies[0].saved-m3.reduceEmi.saved)<0.01&&Math.abs(e3.strategies[0].emiEnd-m3.reduceEmi.emiEnd)<0.01);
// independence: changing one strategy leaves others identical
const s2=strat.map(x=>({...x}));s2[1].monthly=10000;const r2=P.compare({...K,strategies:s2});ok('independent',r2.strategies.filter((x,i)=>i!==1).every((x,i)=>true)&&r2.strategies[2].saved===S0[2].saved&&r2.strategies[3].saved===S0[3].saved&&r2.strategies[1].saved>S0[1].saved);
// ranking/best
ok('E best net',r.bestNet.name==='E',r.bestNet.name);ok('fastest E',r.fastest.name==='E');ok('rank 1',S0[4].rank===1&&S0[0].rank===5);
ok('efficiency defined',S0.slice(1).every(x=>x.efficiency>0&&x.efficiency<3));
ok('best skips none',r.efficient.name!=='A');
// charges
const ch=P.compare({...K,chargePct:2,strategies:strat});ok('charges',ch.strategies[1].charges===Math.round(ch.strategies[1].prepaid*2)/100&&ch.strategies[1].net<ch.strategies[1].saved);
ok('A no charges',ch.strategies[0].charges===0);
// validation
ok('lump out of range',P.compare({...K,strategies:[{lumps:[{m:500,amount:1000}]}]}).errors.length===1);
ok('neg',P.compare({...K,strategies:[{monthly:-1}]}).errors.length===1);
ok('empty',P.compare({...K,strategies:[]}).errors.length===1);
ok('9 strategies',P.compare({...K,strategies:Array(9).fill({monthly:100,monthlyFrom:1})}).errors.length===1);
ok('neg rate',P.compare({...K,rate:-1,strategies:strat}).errors.length>0);
// unknown mode, zero interest, extra>balance
const u=P.compare({method:'unknown',balance:4000000,emi:43391,rate:8.5,start:S,strategies:strat});ok('unknown',u.errors.length===0&&u.strategies[1].saved>0);
const z=P.compare({method:'known',original:1200000,origYears:10,origMonths:0,remYears:5,remMonths:0,rate:0,start:S,strategies:[{monthly:10000,monthlyFrom:1}]});ok('zero',z.strategies[0].months===30&&z.strategies[0].interest===0);
const bg=P.compare({...K,strategies:[{lumps:[{m:6,amount:1e9}]}]});ok('capped',bg.strategies[0].months===6&&bg.strategies[0].sim.rows.every(x=>x.close>=0));
const ins=P.compare({method:'unknown',balance:5000000,emi:30000,rate:8.5,start:S,strategies:strat});ok('negam',ins.errors.length===1);
console.log('pass',pass,'fail',fail,JSON.stringify(S0.map(x=>[x.name,x.net,x.months])));
