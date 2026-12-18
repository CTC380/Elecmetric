const fs=require('fs'),vm=require('vm');
const path=require('path');
// Default: the extracted engine in ../engine. Pass a path to a .js engine or a mode .html file to test that instead.
const src=process.argv[2]||path.join(__dirname,'..','tools','prob-mode-06-combinations-permutations-engine.js');
const h=fs.readFileSync(src,'utf8');
const eng=/\.html?$/i.test(src)?/<script id="engine">([\s\S]*?)<\/script>/.exec(h)[1]:h;
const ctx={};ctx.globalThis=ctx;vm.createContext(ctx);vm.runInContext(eng,ctx);
const P=ctx.ProbCount;let fail=0,n=0;
const ok=(name,c)=>{n++;if(!c){fail++;console.log('FAIL',name)}};
const E=(k,a,b)=>P.count(k,a,b).exact;
// the note's examples
ok('10C3=120',E('comb',10,3)===120n);ok('10P3=720',E('perm',10,3)===720n);
ok('52C5',E('comb',52,5)===2598960n);ok('49C6',E('comb',49,6)===13983816n);ok('0!',E('fact',0)===1n);ok('20!',E('fact',20)===2432902008176640000n);
ok('C(100,50)',E('comb',100,50)===100891344545564193334812497256n);ok('100! digits',E('fact',100).toString().length===158);ok('1000! digits',E('fact',1000).toString().length===2568);
ok('multichoose 5,3',E('combRep',5,3)===35n);ok('n^r',E('permRep',10,3)===1000n);ok('r>n',E('comb',3,5)===0n&&E('perm',3,5)===0n);ok('n^0',E('permRep',0,0)===1n&&E('permRep',0,3)===0n&&E('combRep',4,0)===1n&&E('combRep',0,0)===1n);
ok('nC0',E('comb',7,0)===1n&&E('comb',7,7)===1n&&E('perm',7,0)===1n);
// vs simple loops
const fact=(k)=>{let x=1n;for(let i=2n;i<=BigInt(k);i++)x*=i;return x};
for(let t=0;t<200;t++){const a=Math.floor(Math.random()*250),r=Math.floor(Math.random()*(a+1));
 if(E('comb',a,r)!==fact(a)/(fact(r)*fact(a-r))){fail++;console.log('comb mismatch',a,r)}
 if(E('perm',a,r)!==fact(a)/fact(a-r)){fail++;console.log('perm mismatch',a,r)}
 const rr=Math.floor(Math.random()*40);if(E('combRep',a+1,rr)!==fact(a+rr)/(fact(rr)*fact(a))){fail++;console.log('multi mismatch',a,rr)}n+=3}
// approx path
{const c=P.count('fact',100000,0);ok('100000! approx (456574 digits is above the cap)',c.exact===null&&Math.abs(c.l10-456573.4509)<1e-3);
 const c2=P.count('comb',10000000,5000000);ok('huge comb approx',c2.exact===null&&c2.l10>3e6&&c2.l10<3.1e6);
 const e2=P.count('fact',2000,0);ok('Stirling log10 vs exact 2000!',e2.exact.toString().length===5736&&Math.abs(P.lnFact(2000)/Math.LN10-e2.l10)<1e-9);
 const c3=P.count('comb',1000000,3);ok('1e6 choose 3',c3.exact===166666166667000000n);
 const c4=P.count('permRep',2,100000);ok('2^100000 exact',c4.exact!==null&&c4.exact===2n**100000n);const c6=P.count('permRep',2,400000);ok('2^400000 approx',c6.exact===null&&Math.abs(c6.l10-400000*Math.log10(2))<1e-6);const c5=P.count('permRep',2,99000);ok('2^99000 exact',c5.exact===2n**99000n);const c7=P.count('fact',25000,0);ok('25000! exact digits',c7.exact!==null&&c7.exact.toString().length===99094);}
// counting() explanations and checks
let r=P.counting(false,false,10,3);ok('counting comb',r.ok&&r.sel.exact===120n&&r.checks.every(c=>c.ok)&&r.checks.length>=4);
r=P.counting(true,false,10,3);ok('counting perm',r.sel.exact===720n&&r.checks.every(c=>c.ok));
r=P.counting(true,true,10,3);ok('counting rep',r.sel.exact===1000n&&r.checks.every(c=>c.ok));r=P.counting(false,true,10,3);ok('counting multiset',r.sel.exact===220n&&r.checks.every(c=>c.ok));
ok('r>n without rep error',!P.counting(true,false,3,5).ok);ok('r>n with rep ok',P.counting(true,true,3,5).sel.exact===243n);
r=P.counting(false,false,5,0);ok('r=0',r.sel.exact===1n&&r.checks.every(c=>c.ok));
r=P.counting(true,false,10,10);ok('10P10',r.sel.exact===3628800n&&r.checks.every(c=>c.ok));
r=P.counting(false,false,100000,50000);ok('big comb exact + checks',r.ok&&r.sel.exact!==null&&r.sel.exact.toString().length===30101&&r.checks.every(c=>c.ok));r=P.counting(false,false,10000000,5000000);ok('huge comb approx',r.ok&&r.sel.exact===null&&r.checks.every(c=>c.ok));
// factorial
let f=P.factorial(25);ok('25!',f.c.exact===15511210043330985984000000n&&f.tz===6&&f.checks.every(c=>c.ok));
ok('der(10)',P.factorial(10).der===1334961n);ok('der(0),der(1)',P.factorial(0).der===1n&&P.factorial(1).der===0n);ok('der 5',P.factorial(5).der===44n);
f=P.factorial(1000);ok('1000! zeros',f.tz===249&&f.checks.every(c=>c.ok));f=P.factorial(0);ok('0! check',f.checks.every(c=>c.ok));f=P.factorial(10000000);ok('1e7! approx',f.c.exact===null&&f.tz===2499999);
// arrangements
let a=P.arrangements([1,4,4,2]);ok('MISSISSIPPI',a.ok&&a.c.exact===34650n);ok('MISSISSIPPI total',a.total===11);a=P.arrangements([3,2,1]);ok('3,2,1',a.c.exact===60n&&a.checks.every(c=>c.ok));a=P.arrangements([5]);ok('single',a.c.exact===1n&&a.checks.every(c=>c.ok));ok('empty',!P.arrangements([]).ok);
// probability: hypergeometric cross-check with Mode 04 (45695/105938)
let s=P.probSelect(50,5,10,1,'eq','without');ok('hyper 45695/105938',s.ok&&P.frac(s.rat)==='45695/105938'&&s.checks.every(c=>c.ok));
s=P.probSelect(10,5,10,3,'eq','with');ok('binomial 15/128',P.frac(s.rat)==='15/128'&&s.checks.every(c=>c.ok));
ok('without vs with differ',s.other&&P.cmp(s.other.rat,s.rat)!==0);
s=P.probSelect(50,5,10,1,'ge','without');ok('at least 1',s.ok&&Math.abs(P.num(s.rat)-0.68943)<1e-5&&s.checks.every(c=>c.ok));
s=P.probSelect(50,5,10,0,'le','without');ok('at most 0 = P(0)',P.num(s.rat)>0.3&&P.num(s.rat)<0.32);
s=P.probSelect(49,6,6,6,'eq','without');ok('lottery 1/13983816',P.frac(s.rat)==='1/13983816');
ok('K>n',!P.probSelect(5,6,2,1,'eq','without').ok);ok('r>n w/o',!P.probSelect(5,2,6,1,'eq','without').ok);ok('k>r',!P.probSelect(10,3,2,3,'eq','with').ok);ok('r>n with ok',P.probSelect(5,2,7,1,'eq','with').ok);
ok('too large',!P.probSelect(100000,50000,50000,10,'eq','without').ok);
for(let t=0;t<100;t++){const nn=2+Math.floor(Math.random()*7),K=Math.floor(Math.random()*(nn+1)),rr=1+Math.floor(Math.random()*5),rule=Math.random()<0.5?'without':'with';if(rule==='without'&&rr>nn)continue;const k=Math.floor(Math.random()*(rr+1)),ev=['eq','ge','le'][t%3];
 const q=P.probSelect(nn,K,rr,k,ev,rule);if(!q.ok||!q.checks.every(c=>c.ok)||q.checks.length<3){fail++;console.log('random sel',nn,K,rr,k,ev,rule,q.ok&&q.checks.map(c=>c.ok))}n++}
// sequences
let q=P.probSeq(10,3,'without','ordered');ok('1/720',P.frac(q.rat)==='1/720'&&q.checks.every(c=>c.ok));q=P.probSeq(10,3,'without','set');ok('6/720=1/120',P.frac(q.rat)==='1/120'&&q.checks.every(c=>c.ok));
q=P.probSeq(10,3,'with','ordered');ok('1/1000',P.frac(q.rat)==='1/1000');q=P.probSeq(10,3,'with','set');ok('6/1000=3/500',P.frac(q.rat)==='3/500');ok('seq r>n',!P.probSeq(3,5,'without','ordered').ok&&!P.probSeq(3,5,'with','set').ok);
// birthday
let bd=P.probBirthday(365,23);ok('birthday 23',Math.abs(P.num(bd.pr)-0.5072972343239857)<1e-12&&bd.firstHalf===23&&bd.checks.every(c=>c.ok));bd=P.probBirthday(6,3);ok('dice repeat',P.frac(bd.pr)==='4/9'&&bd.checks.every(c=>c.ok));bd=P.probBirthday(5,6);ok('pigeonhole',P.num(bd.pr)===1);ok('n=0',!P.probBirthday(0,2).ok);
// direct
let d=P.probDirect(5n,20n);ok('direct 1/4',P.frac(d.rat)==='1/4'&&d.checks.every(c=>c.ok));ok('F>T',!P.probDirect(5n,4n).ok);ok('T=0',!P.probDirect(0n,0n).ok);
// parse
ok('parseNat',P.parseNat('1,000',1e9,'n').v===1000&&!!P.parseNat('-1',9,'n').err&&!!P.parseNat('2.5',9,'n').err&&P.parseNat('',9,'n').empty&&!!P.parseNat('5',3,'n').err);ok('parseBig',P.parseBigNat('123456789012345678901234567890').b===123456789012345678901234567890n&&!!P.parseBigNat('x').err);
// list outcomes
let lo=P.listOutcomes('comb',5,3,100);ok('list C(5,3)',lo.list.length===10&&!lo.truncated);lo=P.listOutcomes('perm',4,2,100);ok('list P(4,2)',lo.list.length===12);lo=P.listOutcomes('combRep',3,2,100);ok('list multiset',lo.list.length===6);lo=P.listOutcomes('permRep',3,3,10);ok('truncation',lo.truncated&&lo.list.length===10);
console.log(n+' checks, '+fail+' failed');process.exit(fail?1:0);
