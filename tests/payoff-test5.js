const fs=require('fs'),vm=require('vm');const c={};vm.createContext(c);c.window=c;vm.runInContext(fs.readFileSync('loan-engine.js','utf8'),c);
const P=c.ElecPayoff,L=c.ElecLoan;let pass=0,fail=0;const ok=(n,x,i)=>{if(x)pass++;else{fail++;console.log('FAIL',n,i===undefined?'':i)}};
const S=new Date(2026,11,1);const K={method:'known',original:5000000,origYears:20,origMonths:0,remYears:15,remMonths:0,rate:8.5,start:S};
const T={rate:7.75,same:true,procPct:0.5,gstPct:18,legal:10000,other:5000,foreclosePct:0,capitalise:false};
const PP={monthly:5000,monthlyFrom:1,annual:100000,annualFrom:12};
const r=P.refinance({...K,prepay:PP,transfer:T});ok('ok',r.errors.length===0,r.errors);
const [C,Pp,Tr]=r.options;
ok('continue = baseline',C.saved===0&&C.months===180&&Math.abs(C.cost-34.04051e5)<10,C.cost);
const m1=P.payoff({...K,plan:{monthly:5000,monthlyFrom:1,annual:100000,annualFrom:12}});ok('prepay = Mode01',Math.abs(Pp.saved-m1.saved)<0.01,[Pp.saved,m1.saved]);
// transfer independent check: new EMI and cost
const B=r.base.balance;const ne=Math.round(L.emi(B,0.0775/12,180)*100)/100;ok('new EMI',Math.abs(Tr.emiStart-ne)<0.011,[Tr.emiStart,ne]);
const costs=B*0.005*1.18+10000+5000;ok('costs',Math.abs(r.costs.total-costs)<0.02,[r.costs.total,costs]);
let sumPay=0;Tr.sim.rows.forEach(x=>sumPay+=x.pay+x.extra);ok('cost formula',Math.abs(Tr.cost-(sumPay+costs-B))<0.05,[Tr.cost,sumPay+costs-B]);
ok('transfer saves vs continue',Tr.saved>0&&Tr.emiChange<0);
// break-even: month after which transfer is ahead; verify against brute-force
const rowsC=C.sim.rows,rowsT=Tr.sim.rows;let pc=0,pt=0,first=null,gaps=[];
for(let t=1;t<=180;t++){pc+=rowsC[t-1].pay;pt+=rowsT[t-1].pay;gaps.push((pc+rowsC[t-1].close)-(pt+rowsT[t-1].close+costs))}
let bf=null;for(let t=180;t>=1;t--){if(gaps[t-1]>=-0.01)bf=t;else break}
ok('breakeven brute',r.breakeven.month===bf,[r.breakeven.month,bf]);ok('breakeven > 0',r.breakeven.month>1);
ok('gap array final = saved',Math.abs(r.breakeven.gap[r.breakeven.gap.length-1]-Tr.saved)<0.1,[r.breakeven.gap.pop(),Tr.saved]);
// threshold: cost at thr rate equals base
const thr=r.threshold;ok('threshold exists',thr.rate>0&&thr.rate<8.5&&thr.cut>0,thr);
const chk=P.refinance({...K,prepay:PP,transfer:{...T,rate:thr.rate}});ok('threshold equalises',Math.abs(chk.options[2].saved)<2,chk.options[2].saved);
// same rate -> transfer never worth it
const same=P.refinance({...K,prepay:PP,transfer:{...T,rate:8.5}});ok('same rate loses',same.options[2].saved<0&&same.breakeven.month===null,[same.options[2].saved,same.breakeven.month]);
// zero costs same rate same tenure -> equal cost
const z=P.refinance({...K,prepay:PP,transfer:{rate:8.5,same:true,procPct:0,gstPct:0,legal:0,other:0,foreclosePct:0}});ok('free same transfer = continue',Math.abs(z.options[2].saved)<1,z.options[2].saved);
// capitalise: loan bigger, no cash upfront, cost similar (> uncapitalised due to interest on fees)
const cap=P.refinance({...K,prepay:PP,transfer:{...T,capitalise:true}});ok('capitalise',cap.costs.newLoan>B&&cap.costs.cashUpfront===0&&cap.options[2].cost>=Tr.cost-1,[cap.options[2].cost,Tr.cost]);
// longer tenure lowers EMI, raises interest
const lt=P.refinance({...K,prepay:PP,transfer:{...T,same:false,years:20,months:0}});ok('longer tenure',lt.options[2].emiStart<Tr.emiStart&&lt.options[2].months===240&&lt.options[2].interest>Tr.interest);
// shorter tenure
const st=P.refinance({...K,prepay:PP,transfer:{...T,same:false,years:10,months:0}});ok('shorter tenure',st.options[2].months===120&&st.options[2].emiStart>Tr.emiStart);
// foreclosure charge
const fc=P.refinance({...K,prepay:PP,transfer:{...T,foreclosePct:2}});ok('foreclosure',Math.abs(fc.costs.foreclosure-B*0.02)<0.02&&fc.options[2].cost>Tr.cost);
// hybrid
const hy=P.refinance({...K,prepay:PP,transfer:{...T,alsoPrepay:true}});ok('hybrid option',hy.options.length===4&&hy.refKey==='both'&&hy.baseKey==='prepay'&&hy.options[3].cost<Tr.cost,hy.options.length);
ok('hybrid best',hy.best.key==='both',hy.best.key);
// best/rank
ok('best',r.best.cost===Math.min(...r.options.map(x=>x.cost)),r.best.key);ok('ranks',new Set(r.options.map(x=>x.rank)).size===r.options.length);
// charge on prepay
const ch=P.refinance({...K,prepay:{...PP,chargePct:2},transfer:T});ok('prepay charge',ch.options[1].charges>0&&ch.options[1].cost>Pp.cost);
// sensitivity
ok('sens sorted/saved rises as rate falls',r.sens.every((x,i,a)=>i===0||x.saved<a[i-1].saved)&&r.sens.some(x=>x.you));
// unknown mode
const u=P.refinance({method:'unknown',balance:4400000,emi:43391,rate:8.5,start:S,prepay:PP,transfer:T});ok('unknown',u.errors.length===0&&u.options[2].saved>0);
// zero rate existing
const zr=P.refinance({method:'known',original:1200000,origYears:10,origMonths:0,remYears:5,remMonths:0,rate:0,start:S,prepay:{monthly:10000,monthlyFrom:1},transfer:{rate:0,same:true,procPct:1,gstPct:18,legal:0,other:0}});ok('zero',zr.errors.length===0&&zr.options[0].cost===0&&zr.options[2].cost>0&&zr.best.key!=='transfer',zr.best.key);
// errors
ok('neg new rate',P.refinance({...K,prepay:PP,transfer:{...T,rate:-1}}).errors.length>0);
ok('bad tenure',P.refinance({...K,prepay:PP,transfer:{...T,same:false,years:0,months:0}}).errors.length>0);
ok('neg fee',P.refinance({...K,prepay:PP,transfer:{...T,legal:-5}}).errors.length>0);
ok('lump out of range',P.refinance({...K,prepay:{lumps:[{m:500,amount:1}]},transfer:T}).errors.length>0);
ok('negam',P.refinance({method:'unknown',balance:5000000,emi:30000,rate:8.5,start:S,prepay:PP,transfer:T}).errors.length===1);
ok('no plan ok',(x=>x.errors.length===0&&x.options[1].saved===0)(P.refinance({...K,prepay:{},transfer:T})));
console.log('pass',pass,'fail',fail,JSON.stringify({thr:r.threshold,be:r.breakeven.month,saved:[Pp.saved,Tr.saved],cost:r.costs}));
