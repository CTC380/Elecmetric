const fs=require('fs'),vm=require('vm');
const path=require('path');
// Default: the extracted engine in ../engine. Pass a path to a .js engine or a mode .html file to test that instead.
const src=process.argv[2]||path.join(__dirname,'..','tools','prob-mode-03-binomial-repeated-engine.js');
const h=fs.readFileSync(src,'utf8');
const eng=/\.html?$/i.test(src)?/<script id="engine">([\s\S]*?)<\/script>/.exec(h)[1]:h;
const ctx={};ctx.globalThis=ctx;vm.createContext(ctx);vm.runInContext(eng,ctx);
const P=ctx.ProbBinom;let fail=0,n=0;
const ok=(name,c)=>{n++;if(!c){fail++;console.log('FAIL',name)}};
const rel=(a,b,t=1e-12)=>Math.abs(a-b)<=t*Math.max(Math.abs(b),1e-300);
const pr=s=>P.parseProb(s,'dec').r,N=P.num;
let b=P.binomial(10,pr('0.5'),'eq',3,null);
ok('.1171875',b.ok&&rel(b.res.eq.v,0.1171875)&&P.frac(b.res.eq.r)==='15/128');ok('<=3',rel(b.res.le.v,0.171875));ok('checks',b.checks.every(c=>c.ok));ok('mean 5',N(b.mo.mean)===5&&rel(b.mo.sd,Math.sqrt(2.5)));ok('mode 5',b.mo.modes[0]===5);
b=P.binomial(10,pr('0.5'),'bw',3,6);ok('between',rel(b.sel.v,(120+210+252+210)/1024));
b=P.binomial(9,pr('0.5'),'eq',3,null);ok('bimodal 4,5',b.mo.modes.join()==='4,5');
ok('k>n',!P.binomial(10,pr('0.5'),'eq',11,null).ok);ok('n=0',!P.binomial(0,pr('0.5'),'eq',0,null).ok);ok('k2<k',!P.binomial(10,pr('0.5'),'bw',5,3).ok);
// p edge
b=P.binomial(10,pr('0'),'eq',0,null);ok('p=0',b.ok&&b.res.eq.v===1&&b.checks.every(c=>c.ok));b=P.binomial(10,pr('1'),'ge',10,null);ok('p=1',b.res.ge.v===1&&b.mo.modes[0]===10);
// exact vs float agreement
for(let t=0;t<300;t++){const nn=1+Math.floor(Math.random()*400),pp=(1+Math.floor(Math.random()*998))/1000,k=Math.floor(Math.random()*(nn+1)),k2=k+Math.floor(Math.random()*(nn-k+1));
 const prr=pr(String(pp)),p=N(prr),q=N(P.sub(P.ONE,prr));const ex=P.exactRange(nn,prr,k,k2);const fl=P.sumRange(nn,p,q,k,k2);
 if(!ex){fail++;console.log('no exact',nn,pp);continue}
 if(!rel(fl,N(ex),1e-11)){fail++;console.log('MISMATCH',nn,pp,k,k2,fl,N(ex))} n++;}
// tiny tail: n=1000 p=.001 k=10
{const prr=pr('0.001'),ex=P.exactRange(1000,prr,10,1000);const fl=P.sumRange(1000,0.001,0.999,10,1000);ok('tiny tail exact',rel(fl,N(ex),1e-12));ok('tail small',N(ex)<1e-6)}
// large n
{const nn=1000000,m=500000;const v=P.pmfRaw(m,nn,0.5,0.5);const ref=1/Math.sqrt(Math.PI*m)*(1-1/(8*m)+1/(128*m*m));ok('n=1e6 central',rel(v,ref,1e-9));}
{const prr=pr('0.3'),tot=P.sumRange(100000,0.3,0.7,0,100000);ok('1e5 total',rel(tot,1,1e-11));
 const lo=P.sumRange(100000,0.3,0.7,0,29000),hi=P.sumRange(100000,0.3,0.7,29001,100000);ok('1e5 split',rel(lo+hi,1,1e-11));
 const r=P.binomial(100000,prr,'ge',30500,null);ok('large n ok',r.ok&&r.sel.v>0&&r.sel.v<1&&r.checks.every(c=>c.ok));}
{const r=P.binomial(1000000,pr('0.5'),'ge',503000,null);ok('far tail positive, not 1-x',r.sel.v>0&&r.sel.v<1e-8&&r.checks.every(c=>c.ok));
 // 6-sigma tail approx via normal: z=6 -> 9.87e-10 ; with continuity correction
 ok('6 sigma ~1e-9',r.sel.v>3e-10&&r.sel.v<3e-9);}
{const r=P.binomial(1000000,pr('0.000001'),'eq',0,null);ok('poisson-limit e^-1',rel(r.sel.v,Math.exp(-1),1e-6));}
ok('lgamma 10!',rel(Math.exp(P.lgamma(11)),3628800,1e-13));
// repeated
let r=P.repeated(pr('0.2'),5);ok('.67232',r.ok&&rel(r.atLeast.v,0.67232)&&P.frac(r.atLeast.r)==='4202/6250'||rel(r.atLeast.v,0.67232));ok('none .32768',rel(r.none.v,0.32768));ok('rep checks',r.checks.every(c=>c.ok));
ok('one',rel(r.one.v,5*0.2*0.8**4));ok('first',rel(r.first.v,0.8**4*0.2));ok('wait 5',N(r.wait)===5&&N(r.mean)===1);
r=P.repeated(pr('0.000001'),1000000000);ok('1e9 trials',r.ok&&rel(r.atLeast.v,1,1e-12)&&r.checks.every(c=>c.ok));
r=P.repeated(pr('0.0000001'),10);ok('tiny p precision',rel(r.atLeast.v,1e-6,1e-6)&&r.atLeast.v>0);
r=P.repeated(pr('0'),10);ok('p=0',r.atLeast.v===0&&r.wait===null);r=P.repeated(pr('1'),10);ok('p=1',r.atLeast.v===1&&r.none.v===0&&r.all.v===1);
ok('n bad',!P.repeated(pr('0.5'),0).ok&&!P.repeated(pr('0.5'),2e9).ok);
// needTrials
let t=P.needTrials(pr('0.2'),1,pr('0.95'));ok('n for .95',t.ok&&t.n===14&&t.checks.every(c=>c.ok));
t=P.needTrials(pr('0.5'),1,pr('0.75'));ok('equality n=2',t.n===2);
t=P.needTrials(pr('0.05'),3,pr('0.9'));ok('k=3',t.ok&&t.checks.every(c=>c.ok)&&P.rangeProb(t.n,pr('0.05'),3,t.n).v>=0.9&&P.rangeProb(t.n-1,pr('0.05'),3,t.n-1).v<0.9);
ok('T=1',!P.needTrials(pr('0.5'),1,pr('1')).ok);ok('p=0',!P.needTrials(pr('0'),1,pr('0.5')).ok);ok('p=1 T=1',P.needTrials(pr('1'),2,pr('1')).n===2);ok('T=0',!P.needTrials(pr('0.5'),1,pr('0')).ok);
t=P.needTrials(pr('0.000000001'),1,pr('0.99'));ok('huge n',t.ok&&rel(t.n,4605170186,1e-6));
t=P.needTrials(pr('1'),3,pr('0.5'));ok('p=1 k=3',t.ok&&t.n===3);
// needP
let q=P.needP(10,1,pr('0.95'));ok('p for .95 n=10',q.ok&&rel(q.p,1-Math.pow(0.05,0.1),1e-12));
q=P.needP(20,5,pr('0.9'));ok('p k=5',q.ok&&q.checks.every(c=>c.ok));ok('k>n',!P.needP(5,6,pr('0.5')).ok);
console.log(n+' checks, '+fail+' failed');process.exit(fail?1:0);
