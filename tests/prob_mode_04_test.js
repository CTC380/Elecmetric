const fs=require('fs'),vm=require('vm');
const path=require('path');
// Default: the extracted engine in ../engine. Pass a path to a .js engine or a mode .html file to test that instead.
const src=process.argv[2]||path.join(__dirname,'..','tools','prob-mode-04-discrete-distributions-engine.js');
const h=fs.readFileSync(src,'utf8');
const eng=/\.html?$/i.test(src)?/<script id="engine">([\s\S]*?)<\/script>/.exec(h)[1]:h;
const ctx={};ctx.globalThis=ctx;vm.createContext(ctx);vm.runInContext(eng,ctx);
const P=ctx.ProbDiscrete;let fail=0,n=0;
const ok=(name,c)=>{n++;if(!c){fail++;console.log('FAIL',name)}};
const rel=(a,b,t=1e-12)=>Math.abs(a-b)<=t*Math.max(Math.abs(b),1e-300);
const pr=s=>P.parseProb(s,'dec').r,nn_=s=>P.parseNonNeg(s).r,N=P.num,A=(D,t,k,k2)=>P.analyze(D,t,k,k2);
// Bernoulli
let a=A(P.mkBernoulli(pr('0.3')),'eq',0);ok('bern',a.ok&&P.frac(a.sel.r)==='7/10'&&rel(N(P.mkBernoulli(pr('0.3')).variance.r),0.21)&&a.checks.every(c=>c.ok));
a=A(P.mkBernoulli(pr('0.5')),'eq',1);ok('bern modes',a.D.modes.length===2);ok('bern k=2 err',!A(P.mkBernoulli(pr('0.3')),'eq',2).ok);
a=A(P.mkBernoulli(pr('1')),'ge',1);ok('bern p=1',a.ok&&a.sel.v===1&&a.checks.every(c=>c.ok));
// Binomial
a=A(P.mkBinomial(10,pr('0.5')),'eq',3);ok('binom',rel(a.sel.v,0.1171875)&&P.frac(a.sel.r)==='15/128'&&a.checks.every(c=>c.ok));
// Poisson
let L=P.mkPoisson(nn_('3'));a=A(L,'eq',2);ok('pois pmf',rel(a.sel.v,0.22404180765538775));ok('pois le',rel(a.res.le.v,0.42319008112684353));ok('pois ge3',rel(A(L,'eq',3).res.ge.v,0.5768099188731565,1e-11));ok('pois checks',a.checks.every(c=>c.ok));ok('pois mean',a.D.mean.v===3&&rel(a.D.sd,Math.sqrt(3)));ok('pois modes',a.D.modes.join()==='2,3');
a=A(P.mkPoisson(nn_('100')),'eq',100);ok('pois100',rel(a.sel.v,0.03986099680914713,1e-11));
a=A(P.mkPoisson(nn_('0.5')),'eq',0);ok('pois .5',rel(a.sel.v,Math.exp(-0.5)));
// naive cross-check
for(let t=0;t<200;t++){const lam=0.1+Math.random()*190,k=Math.floor(Math.random()*(lam*2+5)),k2=k+Math.floor(Math.random()*50);let s=0;for(let i=k;i<=k2;i++)s+=Math.exp(-lam+i*Math.log(lam)-P.lgamma(i+1));
 const v=P.poisSum(lam,k,k2);if(!rel(v,s,1e-10)&&Math.abs(v-s)>1e-300){fail++;console.log('pois mismatch',lam,k,k2,v,s)}n++}
a=A(P.mkPoisson(nn_('1000000')),'eq',1000000);ok('pois 1e6 mode',rel(a.sel.v,1/Math.sqrt(2*Math.PI*1e6)*(1-1/(12e6)),1e-8));ok('pois 1e6 total',rel(P.poisSum(1e6,0,Infinity),1,1e-10));
a=A(P.mkPoisson(nn_('2')),'ge',30);ok('pois far tail',a.sel.v>0&&a.sel.v<1e-20&&a.checks.every(c=>c.ok));
a=A(P.mkPoisson(nn_('1000')),'gt',1200);ok('pois 1000 tail',a.sel.v>0&&a.sel.v<1e-6&&a.checks.every(c=>c.ok));
ok('pois infinite loop guard',P.poisSum(0.001,0,Infinity)>0.99999);
// Geometric
let G=P.mkGeometric(pr('1/6'),'trial');a=A(G,'eq',3);ok('geo 25/216',P.frac(a.sel.r)==='25/216');ok('geo le3 91/216',P.frac(a.res.le.r)==='91/216');ok('geo mean',N(G.mean.r)===6&&rel(N(G.variance.r),30));ok('geo checks',a.checks.every(c=>c.ok));ok('geo gt3',P.frac(a.res.gt.r)==='125/216');
let G2=P.mkGeometric(pr('1/6'),'fail');a=A(G2,'eq',2);ok('geo fail same',P.frac(a.sel.r)==='25/216'&&N(G2.mean.r)===5&&G2.supLo===0&&a.checks.every(c=>c.ok));
a=A(P.mkGeometric(pr('1'),'trial'),'eq',1);ok('geo p=1',a.sel.v===1&&a.checks.every(c=>c.ok));ok('geo k=0 err',!A(P.mkGeometric(pr('0.5'),'trial'),'eq',0).ok);
a=A(P.mkGeometric(pr('0.000000001'),'trial'),'gt',1000000000);ok('geo 1e9',rel(a.sel.v,Math.exp(-1),1e-8)&&a.checks.slice(0,5).every(c=>c.ok));
a=A(P.mkGeometric(pr('0.5'),'trial'),'bw',2,4);ok('geo between',rel(a.sel.v,0.25+0.125+0.0625));
a=A(P.mkGeometric(pr('0.5'),'trial'),'ge',100000000);ok('geo ge huge',a.sel.v===0||a.sel.v<1e-300);
ok('geo median',P.mkGeometric(pr('0.5'),'trial').median===1&&P.mkGeometric(pr('1/6'),'trial').median===4);
// Hypergeometric
const C=(n,k)=>P.bigC(n,k);const ref=(Nn,K,nn,k)=>Number(C(K,k)*C(Nn-K,nn-k)*10n**30n/C(Nn,nn))/1e30;
let H=P.mkHyper(50,5,10);a=A(H,'eq',1);ok('hyper ref',rel(a.sel.v,ref(50,5,10,1),1e-12)&&a.exact&&a.checks.every(c=>c.ok));ok('hyper mean',rel(N(H.mean.r),1)&&rel(N(H.variance.r),10*0.1*0.9*40/49));
ok('hyper modes',H.modes.length>=1);
ok('hyper support err',!A(H,'eq',6).ok&&!A(P.mkHyper(10,8,5),'eq',2).ok);
for(let t=0;t<300;t++){const Nn=2+Math.floor(Math.random()*500),K=Math.floor(Math.random()*(Nn+1)),nn=Math.floor(Math.random()*(Nn+1));const lo=Math.max(0,nn-(Nn-K)),hi=Math.min(K,nn);const k=lo+Math.floor(Math.random()*(hi-lo+1)),k2=k+Math.floor(Math.random()*(hi-k+1));
 const ex=P.exactRangeH(Nn,K,nn,k,k2),fl=P.hyperSum(Nn,K,nn,k,k2);if(!rel(fl,N(ex),1e-10)){fail++;console.log('HYP mismatch',Nn,K,nn,k,k2,fl,N(ex))}n++}
{const Hb=P.mkHyper(100000000,30000000,50);const a2=A(Hb,'ge',20);ok('hyper huge N',a2.ok&&!a2.exact&&a2.checks.every(c=>c.ok));const bb=a2.extra[0].x.v;ok('close to binomial',Math.abs(a2.sel.v-bb)<1e-6);}
{const a2=A(P.mkHyper(1000,300,100),'ge',40);ok('hyper 1000',a2.ok&&a2.checks.every(c=>c.ok)&&a2.extra.length===1);}
a=A(P.mkHyper(10,10,5),'eq',5);ok('all successes',a.sel.v===1&&P.mkHyper(10,10,5).supLo===5);a=A(P.mkHyper(1,1,1),'eq',1);ok('N=1',a.sel.v===1);a=A(P.mkHyper(10,3,0),'eq',0);ok('n=0',a.sel.v===1);
// parseNonNeg
ok('pnn',N(P.parseNonNeg('2.5').r)===2.5&&!!P.parseNonNeg('-1').err&&!!P.parseNonNeg('x').err&&P.parseNonNeg('').empty&&N(P.parseNonNeg('3/4').r)===0.75&&!!P.parseNonNeg('1/0').err);
// series
{const D=P.mkPoisson(nn_('3')),s=P.seriesOf(D,0,40);ok('series cdf',rel(s.cdf[40],1,1e-12));const s2=P.seriesOf(D,5,12);ok('series offset',rel(s2.cdf[0],D.range(0,5).v,1e-12));}
console.log(n+' checks, '+fail+' failed');process.exit(fail?1:0);
