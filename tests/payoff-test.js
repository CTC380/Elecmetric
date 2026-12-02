const fs=require('fs');const vm=require('vm');
const ctx={module:undefined};vm.createContext(ctx);ctx.window=ctx;
vm.runInContext(fs.readFileSync('loan-engine.js','utf8'),ctx);

const P=ctx.ElecPayoff,L=ctx.ElecLoan;
let pass=0,fail=0;const ok=(n,c,x)=>{if(c){pass++}else{fail++;console.log('FAIL',n,x===undefined?'':x)}};
const S=new Date(2026,11,1);
const known={method:'known',original:5000000,origYears:20,origMonths:0,remYears:15,remMonths:0,rate:8.5,start:S,plan:{}};
// 1 no extra reproduces original
let a=P.payoff(known);ok('no-extra interest equal',a.saved===0&&a.monthsSaved===0&&a.accel.completion.getTime()===a.base.completion.getTime(),a.saved);
ok('known remaining months',a.base.months===180,a.base.months);
// cross-check with ElecLoan schedule
let s=L.schedule(5000000,8.5,240,12,S);ok('balance matches schedule',a.loan.balance===s.rows[59].close,[a.loan.balance,s.rows[59].close]);
let remI=s.rows[239].cumInterest-s.rows[59].cumInterest;ok('remaining interest',Math.abs(a.base.interest-remI)<1,[a.base.interest,remI]);
ok('emi',a.loan.emi===s.payment);
// independent formula check, python-like
const r=0.085/12,M=a.loan.emi,B=a.loan.balance,n=-Math.log(1-r*B/M)/Math.log(1+r);ok('n formula',Math.abs(n-180)<0.05,n);
// 2 monthly extra
let b=P.payoff({...known,plan:{monthly:5000,monthlyFrom:1}});ok('monthly shorter',b.monthsSaved>0&&b.saved>0,[b.monthsSaved,b.saved]);
// manual brute force verify
function brute(B,rate,M,extra){let bal=B,i=0,k=0,cum=0;while(bal>0.005){k++;const it=Math.round(bal*rate/1200*100)/100;cum+=it;let pay=M+extra;if(pay>bal+it)pay=bal+it;bal=Math.round((bal+it-pay)*100)/100;}return{k,cum}}
let br=brute(B,8.5,M,5000);ok('brute match months',br.k===b.accel.payments,[br.k,b.accel.payments]);ok('brute match interest',Math.abs(br.cum-b.accel.interest)<2,[br.cum,b.accel.interest]);
// 3 annual
let c=P.payoff({...known,plan:{annual:100000,annualFrom:12}});let r12=c.accel.rows[11];ok('annual applied at 12',r12.extra===100000&&c.accel.rows[10].extra===0&&c.accel.rows[23].extra===100000,[r12.extra]);
// 4 multiple lump
let d=P.payoff({...known,plan:{once:[{m:6,amount:100000},{m:24,amount:200000},{m:40,amount:50000}]}});let ex=d.accel.rows.filter(x=>x.extra>0).map(x=>[x.k,x.extra]);ok('lumps',JSON.stringify(ex)===JSON.stringify([[6,100000],[24,200000],[40,50000]]),ex);
ok('prepaid total',d.accel.prepaid===350000);
// 5 biweekly
let w=P.payoff({...known,freq:26});ok('biweekly half',w.accel.emi===Math.round(M/2*100)/100);
const dd=w.accel.rows;ok('14 day gaps',(dd[1].date-dd[0].date)/864e5===14&&(dd[26].date-dd[0].date)/864e5===364);
ok('biweekly saves',w.saved>0&&w.monthsSaved>0,[w.saved,w.monthsSaved]);ok('13 EMIs',Math.abs(w.perYearCash-M*13)<0.01);
// first 52 weeks = 26 payments
let paid26=dd.slice(0,26).reduce((x,y)=>x+y.pay,0);ok('26 half payments=13 EMI',Math.abs(paid26-13*M)<0.1,paid26);
// 6 twice monthly
let tm=P.payoff({...known,freq:24});ok('24 payments in 12 months',tm.accel.rows[23].t===12&&tm.accel.rows[23].k===24);
ok('twice-monthly pay 12 EMI per yr',Math.abs(tm.accel.rows.slice(0,24).reduce((x,y)=>x+y.pay,0)-12*M)<0.1);
ok('twice differs from biweekly',tm.accel.months>w.accel.months,[tm.accel.months,w.accel.months]);
// 7 full payoff
let f0=P.payoff({...known,fullAfter:0});ok('full now',f0.full.settlement===f0.loan.balance&&f0.full.interestSaved===f0.base.interest&&f0.full.eliminated===180);
let f2=P.payoff({...known,fullAfter:60,chargePct:2});ok('full after 60',f2.full.eliminated===120&&f2.full.charge===Math.round(f2.full.balance*2)/100);
// 8 zero interest
let z=P.payoff({method:'known',original:1200000,origYears:10,origMonths:0,remYears:5,remMonths:0,rate:0,start:S,plan:{monthly:10000}});ok('zero int',z.base.interest===0&&z.accel.interest===0&&z.loan.emi===10000&&z.base.months===60&&z.accel.months===30,[z.base.months,z.accel.months,z.loan.emi]);
let zu=P.payoff({method:'unknown',balance:600000,emi:10000,rate:0,start:S,plan:{}});ok('zero unknown',zu.base.months===60);
// 9 extra > balance
let big=P.payoff({...known,plan:{once:[{m:10,amount:99999999}]}});ok('no negative',big.accel.rows.every(x=>x.close>=0)&&big.accel.rows[big.accel.rows.length-1].close===0&&big.accel.payments===10,big.accel.payments);
ok('prepaid capped at balance',big.accel.prepaid<big.loan.balance);
// 10 negative rate
ok('neg rate error',P.payoff({...known,rate:-1}).errors.length>0);
// 11 insufficient payment
let ins=P.payoff({method:'unknown',balance:5000000,emi:30000,rate:8.5,start:S,plan:{}});ok('neg amort',ins.errors.length===1&&/amortising/.test(ins.errors[0]),ins.errors);
// 12 final instalment
ok('final adjusted',a.base.final>0&&Math.abs(a.base.final-a.base.emi)<5,[a.base.final,a.base.emi]);
// unknown mode
let u=P.payoff({method:'unknown',balance:4000000,emi:43391,rate:8.5,start:S,plan:{monthly:5000}});const rr=0.085/12;const nu=-Math.log(1-rr*4000000/43391)/Math.log(1+rr);ok('unknown n',u.base.months===Math.ceil(nu-1e-9)&&Math.abs(u.loan.theoretical-nu)<1e-9,[u.base.months,nu]);
ok('unknown saves',u.saved>0);
// validation
ok('rem>orig',P.payoff({...known,remYears:25}).errors.length>0);
ok('lump month beyond',P.payoff({...known,plan:{once:[{m:400,amount:1000}]}}).errors.length>0);
ok('neg extra',P.payoff({...known,plan:{monthly:-5}}).errors.length>0);
ok('charge',P.payoff({...known,chargePct:2,plan:{monthly:5000}}).accel.charges>0);
ok('net=saved-charges',(x=>x.net===Math.round((x.saved-x.accel.charges)*100)/100)(P.payoff({...known,chargePct:2,plan:{monthly:5000}})));
// leap day / month end
let me=P.payoff({...known,start:new Date(2028,0,31),plan:{}});ok('month-end dates',me.base.rows[1].date.getDate()===29&&me.base.rows[1].date.getMonth()===1,me.base.rows[1].date);
// levers
let lv=P.payoff({...known,freq:26,plan:{monthly:5000,annual:100000,annualFrom:12,once:[{m:36,amount:200000}]}});ok('levers 4',lv.levers.length===4,lv.levers.length);
ok('combined >= each',lv.levers.every(x=>lv.saved>=x.saved-1),lv.levers.map(x=>x.saved).concat(lv.saved));
ok('no cap',!lv.accel.sim.capped);
// biweekly with extra: monthly extra spread
let wm=P.payoff({...known,freq:26,plan:{monthly:5000}});ok('bw monthly extra spread',Math.abs(wm.accel.rows[0].extra-5000*12/26)<0.01,wm.accel.rows[0].extra);
console.log('pass',pass,'fail',fail);
console.log(JSON.stringify({emi:a.loan.emi,bal:a.loan.balance,baseI:a.base.interest,extra5k:[b.saved,b.monthsSaved],bw:[w.saved,w.monthsSaved],tm:[tm.saved,tm.monthsSaved]}));
