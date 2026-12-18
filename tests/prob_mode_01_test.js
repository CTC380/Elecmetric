const fs=require('fs'),vm=require('vm');
const path=require('path');
// Default: the extracted engine in ../engine. Pass a path to a .js engine or a mode .html file to test that instead.
const src=process.argv[2]||path.join(__dirname,'..','tools','prob-mode-01-event-probability-engine.js');
const h=fs.readFileSync(src,'utf8');
const eng=/\.html?$/i.test(src)?/<script id="engine">([\s\S]*?)<\/script>/.exec(h)[1]:h;
const ctx={};ctx.globalThis=ctx;vm.createContext(ctx);vm.runInContext(eng,ctx);
const P=ctx.ProbEvents;let fail=0,n=0;
const ok=(name,c)=>{n++;if(!c){fail++;console.log('FAIL',name)}};
const near=(a,b,t=1e-9)=>Math.abs(a-b)<=t;
const pr=(s,m='dec')=>P.parseProb(s,m).r;
let t=P.two('ind',pr('0.6'),pr('0.4'));
ok('ind inter',near(P.num(t.inter),0.24));ok('union',near(P.num(t.uni),0.76));ok('xor',near(P.num(t.xor),0.52));ok('neither',near(P.num(t.nei),0.24));
ok('exact inter 6/25',P.frac(t.inter)==='6/25');ok('Aonly',near(P.num(t.aOnly),0.36));ok('Bonly',near(P.num(t.bOnly),0.16));
ok('complement',near(P.num(P.sub(P.ONE,pr('0.6'))),0.4));
t=P.two('joint',pr('0.5'),pr('0.30'),pr('0.12'));ok('P(A|B)=.4',near(P.num(t.pAgB),0.4));
// the note's example: P(A∩B)=0.12, P(B)=0.30 -> P(A|B)=0.40 needs P(A)>=0.12
t=P.two('cond-ba',pr('0.5'),pr('0.4'),pr('0.6'));ok('cond-ba inter .3',near(P.num(t.inter),0.3));
ok('cond impossible',!P.two('cond-ba',pr('0.5'),pr('0.2'),pr('0.8')).ok);
ok('mut sum>1 err',!P.two('mut',pr('0.7'),pr('0.5')).ok);
t=P.two('mut',pr('0.3'),pr('0.5'));ok('mut union .8',near(P.num(t.uni),0.8)&&t.excl&&!t.indep);
ok('A=0 cond undefined',!P.two('cond-ba',pr('0'),pr('0.5'),pr('0.5')).ok);
t=P.two('ind',pr('1'),pr('0.5'));ok('A=1',near(P.num(t.nei),0));
t=P.two('ind',pr('0'),pr('0'));ok('pAgB null',t.pAgB===null);
ok('checks pass',P.two('ind',pr('0.37'),pr('0.81')).checks.every(c=>c.ok));
// parsing
ok('>1 err',!!P.parseProb('1.2','dec').err);ok('neg err',!!P.parseProb('-0.1','dec').err);ok('pct 60',P.num(pr('60','pct'))===0.6);
ok('frac',near(P.num(pr('1/6')),1/6));ok('sign %',P.num(pr('25%'))===0.25);ok('abc',!!P.parseProb('abc','dec').err);ok('1/0',!!P.parseProb('1/0','dec').err);ok('sci',near(P.num(pr('1e-3')),0.001));
ok('pct>100',!!P.parseProb('101','pct').err);ok('.5',P.num(pr('.5'))===0.5);
// basic
let b=P.basic(1n,6n);ok('1/6',P.frac(b.p)==='1/6'&&near(P.num(b.p),1/6));ok('basic f>n',!P.basic(7n,6n).ok);ok('n=0',!P.basic(0n,0n).ok);
ok('odds',b.oddsFor==='1 : 5'&&b.oddsAg==='5 : 1');
// multi
let m=P.multi([pr('0.2'),pr('0.2'),pr('0.2'),pr('0.2'),pr('0.2')],'ind',1);
ok('at least once .67232',near(P.num(m.atLeastOne),0.67232));ok('none',near(P.num(m.none),0.32768));
m=P.multi([pr('0.98'),pr('0.95')],'ind',null);ok('all .931',near(P.num(m.all),0.931));
m=P.multi([pr('0.5'),pr('0.5'),pr('0.5')],'ind',3);ok('hat 3: .125',near(P.num(m.exact),0.125));ok('exactly1 .375',near(P.num(m.one),0.375));ok('mean 1.5',near(P.num(m.mean),1.5));ok('var .75',near(P.num(m.variance),0.75));
ok('multi checks',m.checks.every(c=>c.ok));
m=P.multi([pr('0.1'),pr('0.2'),pr('0.3')],'mut',null);ok('mut atleast .6',near(P.num(m.atLeastOne),0.6)&&P.num(m.all)===0&&m.checks.every(c=>c.ok));
ok('mut >1',!P.multi([pr('0.6'),pr('0.6')],'mut',null).ok);ok('k>n',!P.multi([pr('0.5')],'ind',2).ok);ok('empty',!P.multi([],'ind',null).ok);
// 40 events exact
m=P.multi(Array(40).fill(pr('0.0125')),'ind',null);ok('40 events total',m.checks.every(c=>c.ok));
// binomial cross-check: 10 events p=.5, k=3 -> 0.1171875, <=3 -> .171875
m=P.multi(Array(10).fill(pr('0.5')),'ind',3);ok('binom .1171875',near(P.num(m.exact),0.1171875));ok('<=3 .171875',near(P.num(m.atMost),0.171875));
// tiny probability precision
m=P.multi(Array(3).fill(pr('1e-20')),'ind',null);ok('tiny atleast',Math.abs(P.num(m.atLeastOne)-3e-20)/3e-20<1e-6);
// solver
let s=P.solve({A:0.6,B:0.4});ok('s direct',s.ok&&near(s.vals.AB,0.24)&&near(s.vals.N,0.24));
s=P.solve({A:0.6,AB:0.24});ok('s A,AB b=.4',s.ok&&near(s.vals.B,0.4));
s=P.solve({Ac:0.4,AuB:0.76});ok('s Ac,AuB',s.ok&&near(s.vals.B,0.4)&&near(s.vals.A,0.6));
s=P.solve({B:0.4,AxB:0.52});ok('s B,xor',s.ok&&near(s.vals.A,0.6));
s=P.solve({A:0.6,N:0.24});ok('s A,N',s.ok&&near(s.vals.B,0.4));
s=P.solve({AB:0.24,AuB:0.76});ok('s AB,AuB sym',s.ok&&s.sym&&near(s.vals.A,0.6)&&near(s.vals.B,0.4));
s=P.solve({AB:0.24,AxB:0.52});ok('s AB,xor',s.ok&&near(s.vals.A+s.vals.B,1.0));
s=P.solve({AB:0.24,N:0.24});ok('s AB,N',s.ok&&near(s.vals.AB,0.24));
s=P.solve({AxB:0.52,N:0.24});ok('s xor,N',s.ok&&near(s.vals.AuB,0.76));
ok('s u,N degenerate',!P.solve({AuB:0.76,N:0.24}).ok);ok('s A,Ac',!P.solve({A:0.6,Ac:0.4}).ok);ok('s B,Bc',!P.solve({B:0.6,Bc:0.4}).ok);
ok('s infeasible',!P.solve({AB:0.5,AuB:0.5}).ok&&true);ok('s no real',!P.solve({AB:0.3,AuB:0.35}).ok);
ok('s A=0,AB',!P.solve({A:0,AB:0}).ok);ok('s >1',!P.solve({A:1.2,B:0.1}).ok);ok('s one',!P.solve({A:0.5}).ok);
for(let i=0;i<500;i++){const a=Math.random(),b=Math.random(),al=P.SKEYS;const v={A:a,B:b,Ac:1-a,Bc:1-b,AB:a*b,AuB:a+b-a*b,AxB:a+b-2*a*b,N:(1-a)*(1-b)};
 const k1=al[Math.floor(Math.random()*8)],k2=al[Math.floor(Math.random()*8)];if(k1===k2)continue;const r=P.solve({[k1]:v[k1],[k2]:v[k2]});
 if(r.ok){const ok2=al.every(k=>near(r.vals[k],v[k],1e-6)); if(!ok2){ // allowed if symmetric swap or non-unique
   const sw=near(r.vals.AB,v.AB,1e-6)&&near(r.vals.AuB,v.AuB,1e-6); if(!sw){fail++;console.log('RANDOM mismatch',k1,k2,a,b,r.vals)}}}
 n++;}
console.log(n+' checks, '+fail+' failed');process.exit(fail?1:0);
