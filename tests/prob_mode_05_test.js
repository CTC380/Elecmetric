const fs=require('fs'),vm=require('vm');
const path=require('path');
// Default: the extracted engine in ../engine. Pass a path to a .js engine or a mode .html file to test that instead.
const src=process.argv[2]||path.join(__dirname,'..','tools','prob-mode-05-continuous-distributions-engine.js');
const h=fs.readFileSync(src,'utf8');
const eng=/\.html?$/i.test(src)?/<script id="engine">([\s\S]*?)<\/script>/.exec(h)[1]:h;
const ctx={};ctx.globalThis=ctx;vm.createContext(ctx);vm.runInContext(eng,ctx);
const P=ctx.ProbCont;let fail=0,n=0;
const ok=(name,c)=>{n++;if(!c){fail++;console.log('FAIL',name)}};
const rel=(a,b,t=1e-12)=>Math.abs(a-b)<=t*Math.max(Math.abs(b),1e-300);
// normal CDF
ok('Phi(1)',rel(P.normPQ(1).lo,0.8413447460685429,1e-13));ok('Phi(-2)',rel(P.normPQ(-2).lo,0.022750131948179195,1e-13));
ok('Phi(0)',P.normPQ(0).lo===0.5);ok('sf(10)',rel(P.normPQ(10).up,7.619853024160527e-24,1e-12));ok('sf(-10)',rel(P.normPQ(-10).lo,7.619853024160527e-24,1e-12));ok('Phi(-37)',rel(P.normPQ(-37).lo,5.725571e-300,1e-5));ok('Phi(1e-9)',rel(P.normPQ(1e-9).lo,0.5+1e-9*0.3989422804014327,1e-12));
// quantiles
const zq=(p)=>P.zOf(p,1-p);
ok('z .975',rel(zq(0.975),1.959963984540054,1e-13));ok('z .995',rel(zq(0.995),2.5758293035489004,1e-13));ok('z .9',rel(zq(0.9),1.2815515655446004,1e-13));ok('z 1e-10',rel(zq(1e-10),-6.361340902404056,1e-12));ok('z .5',zq(0.5)===0);
for(let t=0;t<300;t++){const x=(Math.random()-0.5)*24,p=P.normPQ(x).lo;if(p>0&&p<1&&p>1e-300){const z=P.zOf(p,P.normPQ(x).up);if(!rel(z,x,1e-9)){fail++;console.log('zround',x,z)}n++}}
// the note's example
let Dn=P.mkNormal(68,4);let r=P.evalQuery(Dn,'between',60,72);ok('note example .818595',rel(r.prob,0.8185946141203637,1e-12)&&r.checks.every(c=>c.ok));
r=P.evalQuery(Dn,'pctl',0,0,0.95);ok('95th pct',rel(r.value,68+4*1.6448536269514722,1e-12)&&r.checks.every(c=>c.ok));
r=P.evalQuery(Dn,'outside',60,72);ok('outside',rel(r.prob,1-0.8185946141203637,1e-12)&&r.checks.every(c=>c.ok));
r=P.evalQuery(Dn,'above',80);ok('above',rel(r.prob,P.normPQ(3).up));r=P.evalQuery(Dn,'between',72,60);ok('bounds err',!r.ok);r=P.evalQuery(Dn,'pctl',0,0,1);ok('p=1 err',!r.ok);
r=P.evalQuery(Dn,'crit',0,0,0.025);ok('crit .025',rel(r.value,68+4*1.959963984540054,1e-12));
// uniform / exponential
let U=P.mkUniform(2,10);r=P.evalQuery(U,'between',4,6);ok('unif',rel(r.prob,0.25)&&r.checks.every(c=>c.ok));r=P.evalQuery(U,'below',1);ok('unif below support',r.prob===0);r=P.evalQuery(U,'above',20);ok('unif above',r.prob===0);r=P.evalQuery(U,'pctl',0,0,0.3);ok('unif pctl',rel(r.value,4.4));
let E=P.mkExp(0.5);r=P.evalQuery(E,'above',3);ok('exp surv',rel(r.prob,Math.exp(-1.5))&&r.checks.every(c=>c.ok));r=P.evalQuery(E,'pctl',0,0,0.5);ok('exp median',rel(r.value,Math.LN2/0.5));r=P.evalQuery(E,'crit',0,0,0.1);ok('exp crit',rel(r.value,Math.log(10)/0.5));
r=P.evalQuery(E,'below',-5);ok('exp neg',r.prob===0);
// t
let T10=P.mkT(10);ok('t10 .975',rel(T10.quantileLower(0.975,0.025),2.2281388519649385,1e-11));ok('t10 sf',rel(T10.pq(2.2281388519649385).up,0.025,1e-10));
let T1=P.mkT(1);ok('cauchy .75',rel(T1.pq(1).lo,0.75,1e-12));ok('cauchy sf big',rel(T1.pq(1e10).up,1/(Math.PI*1e10),1e-9));
let T2=P.mkT(2);ok('t2 closed',rel(T2.pq(1.5).lo,0.5+1.5/(2*Math.sqrt(2+2.25)),1e-12));
let Tb=P.mkT(1e6);ok('t 1e6 ~ normal',rel(Tb.quantileLower(0.975,0.025),1.959963984540054,2e-6));
ok('t30 .975',rel(P.mkT(30).quantileLower(0.975,0.025),2.0422724563012373,1e-11));
ok('t neg symmetric',rel(T10.pq(-1.3).lo,T10.pq(1.3).up,1e-13));
ok('t quantile .001 df5',rel(P.mkT(5).quantileUpper(0.001,0.999),5.893429532,1e-8));
// chi-square
let C2=P.mkChi(2);ok('chi2 df2',rel(C2.pq(5).lo,1-Math.exp(-2.5),1e-13));ok('chi2 tiny sf',rel(C2.pq(200).up,Math.exp(-100),1e-12));
ok('chi10 .95',rel(P.mkChi(10).quantileUpper(0.05,0.95),18.307038053275146,1e-11));ok('chi1 .95',rel(P.mkChi(1).quantileLower(0.95,0.05),3.841458820694124,1e-11));
ok('chi9 .025',rel(P.mkChi(9).quantileLower(0.025,0.975),2.7003894999803584,1e-10));ok('chi9 .975',rel(P.mkChi(9).quantileUpper(0.025,0.975),19.02276779864163,1e-10));
ok('chi1 erf',rel(P.mkChi(1).pq(2).lo,0.8427007929497149,1e-12));
ok('chi big nu',rel(P.mkChi(100000).pq(100000).lo,0.5+0.5*0.0,1e-2)&&P.mkChi(100000).pq(100000).lo>0.49&&P.mkChi(100000).pq(100000).lo<0.51);
// F
let F=P.mkF(5,10);ok('F(5,10) .95',rel(F.quantileUpper(0.05,0.95),3.3258345304130105,1e-10));
const F22=P.mkF(2,2);ok('F22',rel(F22.pq(3).lo,0.75,1e-13));
for(let t=0;t<100;t++){const nu=1+Math.floor(Math.random()*50),x=Math.random()*10;const a=P.mkF(1,nu).pq(x).lo,b=2*P.mkT(nu).pq(Math.sqrt(x)).lo-1;if(!rel(a,b,1e-10)){fail++;console.log('F=t^2',nu,x,a,b)}n++}
ok('F quantile round',rel(P.mkF(7,12).pq(P.mkF(7,12).quantileLower(0.3,0.7)).lo,0.3,1e-10));
// generic round trips + integration
const mk=[()=>P.mkNormal(Math.random()*10-5,0.1+Math.random()*5),()=>P.mkExp(0.01+Math.random()*5),()=>P.mkT(1+Math.random()*60),()=>P.mkChi(0.5+Math.random()*80),()=>P.mkF(0.5+Math.random()*30,1+Math.random()*60),()=>P.mkUniform(-3,7)];
for(let t=0;t<300;t++){const D=mk[t%mk.length]();const p=0.001+Math.random()*0.998;const x=D.quantileLower(p,1-p);const back=D.pq(x).lo;if(!rel(back,p,1e-9)){fail++;console.log('round',D.id,p,back)}n++;
 const al=1e-6+Math.random()*0.4;const xu=D.quantileUpper(al,1-al);if(!rel(D.pq(xu).up,al,1e-9)){fail++;console.log('uround',D.id,al,D.pq(xu).up)}n++;
 if(D.id!=='uniform'&&D.light&&!D.singular){const a=D.quantileLower(0.2,0.8),b=D.quantileLower(0.7,0.3);const I=P.simpson(D.pdf,a,b,4000);if(Math.abs(I-0.5)>1e-6){fail++;console.log('simpson',D.id,I)}n++}}
// tiny-parameter robustness
ok('t nu .5',P.mkT(0.5).pq(3).up>0&&P.mkT(0.5).pq(3).up<0.5);ok('chi nu .1',P.mkChi(0.1).pq(1).lo>0.9);ok('huge x',P.mkChi(5).pq(1e6).up===0&&P.mkF(3,4).pq(1e12).up<1e-6);
ok('t huge',P.mkT(5).pq(1e200).up===0||P.mkT(5).pq(1e200).up<1e-900||P.mkT(5).pq(1e200).up>=0);
// moments
ok('t moments',P.mkT(5).variance===5/3&&P.mkT(1).mean===null&&P.mkT(2).variance===null);ok('F moments',rel(P.mkF(5,10).mean,1.25)&&P.mkF(5,3).variance===null);
ok('chi moments',P.mkChi(4).mean===4&&P.mkChi(4).variance===8&&P.mkChi(4).mode===2);ok('F mode',rel(P.mkF(5,10).mode,(3/5)*(10/12)));
// CI
let c=P.ciCalc('z','two',50,10,25,0.95);ok('ci z',c.ok&&rel(c.me,3.919927969080108,1e-12)&&rel(c.lo,46.080072030919894,1e-12)&&c.checks.every(x=>x.ok));
c=P.ciCalc('t','two',50,10,25,0.95);ok('ci t',rel(c.crit,2.0638985616280205,1e-10)&&rel(c.me,2.0638985616280205*2,1e-10)&&c.checks.every(x=>x.ok));
c=P.ciCalc('var','two',0,2,10,0.95);ok('ci var',rel(c.varLo,36/19.02276779864163,1e-9)&&rel(c.varHi,36/2.7003894999803584,1e-9)&&c.checks.every(x=>x.ok));
c=P.ciCalc('z','lower',50,10,25,0.95);ok('ci one-sided',c.ok&&rel(c.crit,1.6448536269514722,1e-11)&&c.hi===Infinity&&c.checks.every(x=>x.ok));
c=P.ciCalc('z','upper',50,10,25,0.99);ok('ci upper',c.lo===-Infinity&&rel(c.hi,50+2*2.3263478740408408,1e-11));
ok('ci n=1 t',!P.ciCalc('t','two',50,10,1,0.95).ok);ok('ci conf 1',!P.ciCalc('z','two',50,10,25,1).ok);ok('ci var s0',!P.ciCalc('var','two',0,0,10,0.95).ok);
// parse
ok('parsePos',P.parsePos('2.5').v===2.5&&P.parsePos('-3').v===-3&&!!P.parsePos('abc').err&&P.parsePos('').empty&&P.parsePos('1/4').v===0.25);
// buildDist
ok('build errs',!!P.buildDist('normal',0,-1).error&&!!P.buildDist('uniform',5,5).error&&!!P.buildDist('exp',0).error&&!!P.buildDist('f',0,3).error&&P.buildDist('z').D.std);
console.log(n+' checks, '+fail+' failed');process.exit(fail?1:0);
