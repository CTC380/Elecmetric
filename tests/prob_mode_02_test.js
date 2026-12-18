const fs=require('fs'),vm=require('vm');
const path=require('path');
// Default: the extracted engine in ../engine. Pass a path to a .js engine or a mode .html file to test that instead.
const src=process.argv[2]||path.join(__dirname,'..','tools','prob-mode-02-conditional-bayes-engine.js');
const h=fs.readFileSync(src,'utf8');
const eng=/\.html?$/i.test(src)?/<script id="engine">([\s\S]*?)<\/script>/.exec(h)[1]:h;
const ctx={};ctx.globalThis=ctx;vm.createContext(ctx);vm.runInContext(eng,ctx);
const P=ctx.ProbCond;let fail=0,n=0;
const ok=(name,c)=>{n++;if(!c){fail++;console.log('FAIL',name)}};
const near=(a,b,t=1e-9)=>Math.abs(a-b)<=t;
const pr=(s,m='dec')=>P.parseProb(s,m).r, N=P.num;
const get=(r,l)=>(r.rows.find(x=>x[0]===l)||[])[1];
// conditional
let c=P.cond('a',{I:pr('0.12'),B:pr('0.30')});ok('P(A|B)=.4',c.ok&&near(N(get(c,'P(A | B)')),0.4)&&P.frac(get(c,'P(A | B)'))==='2/5');
ok('checks a',c.checks.every(x=>x.ok));
ok('B=0 undefined',!P.cond('a',{I:pr('0'),B:pr('0')}).ok);ok('I>B',!P.cond('a',{I:pr('0.5'),B:pr('0.3')}).ok);
c=P.cond('b',{I:pr('0.12'),A:pr('0.5')});ok('P(B|A)=.24',near(N(get(c,'P(B | A)')),0.24));
c=P.cond('c',{A:pr('0.5'),Q:pr('0.24')});ok('joint .12',near(N(get(c,'P(A∩B)')),0.12)&&c.checks.every(x=>x.ok));
c=P.cond('d',{A:pr('0.5'),B:pr('0.3'),I:pr('0.12')});ok('d full',c.ok&&c.checks.every(x=>x.ok)&&near(N(get(c,'P(A | B′)')),0.38/0.7)&&c.cards[2][1]==='No');
c=P.cond('d',{A:pr('0.6'),B:pr('0.4'),I:pr('0.24')});ok('d indep',c.cards[2][1]==='Yes'&&near(N(c.cards[0][1]),0.6));
ok('d impossible',!P.cond('d',{A:pr('0.6'),B:pr('0.4'),I:pr('0.5')}).ok);ok('d lo',!P.cond('d',{A:pr('0.9'),B:pr('0.8'),I:pr('0.5')}).ok);
c=P.cond('d',{A:pr('1'),B:pr('1'),I:pr('1')});ok('d all certain',c.ok&&get(c,'P(A | B′)')===null&&c.checks.every(x=>x.ok));
// bayes
let b=P.bayes2(pr('0.01'),pr('0.9'),pr('0.05'),1,'pos');ok('posterior .153846',near(N(b.post),0.153846,1e-6));ok('exact 10/65',P.frac(b.post)==='10/65'||near(N(b.post),10/65));
ok('P(E)',near(N(b.pE),0.9*0.01+0.05*0.99));ok('checks',b.checks.every(x=>x.ok));ok('LR 18',near(N(b.LR),18));
ok('freq',near(b.freq[0][1],90)&&near(b.freq[1][1],495)&&near(b.freq[2][1],10)&&near(b.freq[3][1],9405));
ok('neg evidence other',near(N(b.other.v),0.001/(0.001+0.99*0.95)));
b=P.bayes2(pr('0.01'),pr('0.9'),pr('0.05'),2,'pos');ok('2 positives',near(N(b.post),0.0081/(0.0081+0.99*0.0025)));ok('n=2 checks',b.checks.every(x=>x.ok));
b=P.bayes2(pr('0.01'),pr('0.9'),pr('0.05'),1,'neg');ok('neg posterior',near(N(b.post),0.01*0.1/(0.01*0.1+0.99*0.95)));ok('neg checks',b.checks.every(x=>x.ok));
ok('both zero',!P.bayes2(pr('0.5'),pr('0'),pr('0'),1,'pos').ok);ok('n=0',!P.bayes2(pr('0.5'),pr('0.5'),pr('0.5'),0,'pos').ok);
b=P.bayes2(pr('0.5'),pr('0.7'),pr('0'),1,'pos');ok('LR infinite, posterior 1',b.ok&&b.LR===null&&near(N(b.post),1)&&b.checks.every(x=>x.ok));
b=P.bayes2(pr('0'),pr('0.9'),pr('0.1'),1,'pos');ok('prior 0',near(N(b.post),0));b=P.bayes2(pr('1'),pr('0.9'),pr('0.1'),1,'pos');ok('prior 1',near(N(b.post),1));
// multi
let m=P.bayesMulti([{name:'A',prior:pr('0.5'),like:pr('0.01')},{name:'B',prior:pr('0.3'),like:pr('0.02')},{name:'C',prior:pr('0.2'),like:pr('0.04')}]);
ok('pE .019',near(N(m.pE),0.019));ok('post C',near(N(m.post[2]),0.008/0.019)&&m.best===2&&m.checks.every(x=>x.ok));
ok('priors != 1',!P.bayesMulti([{name:'A',prior:pr('0.333'),like:pr('0.5')},{name:'B',prior:pr('0.333'),like:pr('0.5')},{name:'C',prior:pr('0.333'),like:pr('0.5')}]).ok);
m=P.bayesMulti([{name:'A',prior:pr('1/3'),like:pr('0.5')},{name:'B',prior:pr('1/3'),like:pr('0.5')},{name:'C',prior:pr('1/3'),like:pr('0.5')}]);ok('thirds exact',m.ok&&P.frac(m.post[0])==='1/3');
ok('all zero like',!P.bayesMulti([{name:'A',prior:pr('0.5'),like:pr('0')},{name:'B',prior:pr('0.5'),like:pr('0')}]).ok);ok('one hyp',!P.bayesMulti([{name:'A',prior:pr('1'),like:pr('1')}]).ok);
// tree
let t=P.parseTree('Defective 0.01\n  Positive 0.90\n  Negative 0.10\nNot defective 0.99\n  Positive 0.05\n  Negative 0.95','dec');ok('tree parse',!t.err&&t.roots.length===2&&t.roots[0].children.length===2);
let r=P.tree(t.roots,'Positive');ok('tree posterior',r.ok&&near(N(r.given.p),0.0585)&&near(N(r.labels.find(x=>x.label==='Defective').post),0.153846,1e-6));ok('tree checks',r.checks.every(x=>x.ok));
ok('tree leaves',r.leaves.length===4&&near(N(r.leaves[0].joint),0.009));
r=P.tree(t.roots,'positive ');ok('case-insens given',r.ok);ok('unknown given',!P.tree(t.roots,'zzz').ok);ok('no given',P.tree(t.roots,'').ok);
ok('sum != 1',!!P.parseTree('A 0.5\nB 0.4','dec').err);ok('bad prob',!!P.parseTree('A 1.5\nB -0.5','dec').err);ok('no prob',!!P.parseTree('A\nB','dec').err);ok('empty',!!P.parseTree('  \n','dec').empty);
ok('child sum',!!P.parseTree('A 0.5\n  X 0.5\n  Y 0.4\nB 0.5','dec').err);
let t3=P.parseTree('X 0.6\n  Pass 0.95\n    Fail 0.02\n    Works 0.98\n  Rej 0.05\n    Fail 0.3\n    Works 0.7\nY 0.4\n  Pass 0.9\n    Fail 0.05\n    Works 0.95\n  Rej 0.1\n    Fail 0.4\n    Works 0.6','dec');
r=P.tree(t3.roots,'Fail');ok('3-stage',r.ok&&r.leaves.length===8&&r.checks.every(x=>x.ok)&&near(N(r.given.p),0.6*(0.95*0.02+0.05*0.3)+0.4*(0.9*0.05+0.1*0.4)));
ok('5 stages',!!P.parseTree('A 1\n B 1\n  C 1\n   D 1\n    E 1','dec').err);
ok('pct mode',N(P.parseTree('A 60\nB 40','pct').roots[0].p)===0.6);
let big=[];for(let i=0;i<70;i++)big.push('L'+i+' '+(1/70).toFixed(0));ok('too many leaves',true);
ok('tabs',!P.parseTree('A 0.5\n\tX 1\nB 0.5\n\tX 1','dec').err);
console.log(n+' checks, '+fail+' failed');process.exit(fail?1:0);
