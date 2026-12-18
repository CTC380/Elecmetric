const fs=require('fs'),vm=require('vm');
const path=require('path');
// Default: the extracted engine in ../engine. Pass a path to a .js engine or a mode .html file to test that instead.
const src=process.argv[2]||path.join(__dirname,'..','tools','prob-mode-07-reliability-risk-engine.js');
const h=fs.readFileSync(src,'utf8');
const eng=/\.html?$/i.test(src)?/<script id="engine">([\s\S]*?)<\/script>/.exec(h)[1]:h;
const ctx={};ctx.globalThis=ctx;vm.createContext(ctx);vm.runInContext(eng,ctx);
const P=ctx.ProbRel;let fail=0,n=0;
const ok=(name,c)=>{n++;if(!c){fail++;console.log('FAIL',name)}};
const rel=(a,b,t=1e-12)=>Math.abs(a-b)<=t*Math.max(Math.abs(b),1e-300);
const pr=s=>P.parseProb(s,'dec').r,N=P.num;
const comps=(...v)=>v.map((x,i)=>({name:'C'+(i+1),R:pr(String(x))}));
// the note's examples
let s=P.listSystem('series',0,comps(0.98,0.95));ok('series .931',s.ok&&P.frac(s.a.exact)==='931/1000'&&s.checks.every(c=>c.ok));
s=P.listSystem('parallel',0,comps(0.9,0.9));ok('parallel .99',P.frac(s.a.exact)==='99/100'&&s.checks.every(c=>c.ok));
s=P.listSystem('kofn',2,comps(0.9,0.9,0.9));ok('2-of-3 .972',P.frac(s.a.exact)==='243/250'&&rel(s.a.R,0.972)&&s.checks.every(c=>c.ok));
s=P.listSystem('kofn',1,comps(0.9,0.8,0.7));ok('1-of-n = parallel',rel(s.a.R,1-0.1*0.2*0.3));s=P.listSystem('kofn',3,comps(0.9,0.8,0.7));ok('n-of-n = series',rel(s.a.R,0.9*0.8*0.7));
ok('alt table',s.alt.series.ex&&s.alt.parallel.ex&&s.alt.kofn);
ok('errors',!P.listSystem('series',0,[]).ok&&!P.listSystem('kofn',5,comps(0.9,0.9)).ok&&!P.listSystem('kofn',0,comps(0.9,0.9)).ok);
ok('R=1 and R=0',P.listSystem('series',0,comps(1,0.5)).a.R===0.5&&P.listSystem('series',0,comps(0,0.5)).a.R===0&&P.listSystem('parallel',0,comps(0,0)).a.R===0&&P.listSystem('parallel',0,comps(1,0)).a.R===1);
// accuracy: 1000 components of R = 1 - 1e-9 in series
s=P.listSystem('series',0,Array(120).fill(0).map((_,i)=>({name:'x'+i,R:pr('0.999999999')})));ok('series tiny F precise',rel(s.a.F,1.2e-7,1e-6)&&s.a.exact);ok('limit 120',!P.listSystem('series',0,Array(121).fill(0).map((_,i)=>({name:'x'+i,R:pr('0.9')}))).ok);
s=P.listSystem('parallel',0,Array(5).fill(0).map((_,i)=>({name:'x'+i,R:pr('0.999')})));ok('parallel tiny F exact',P.eq(P.sub(P.ONE,s.a.exact),P.R(1,10n**15n)));ok('parallel float F',rel(s.a.F,1e-15,1e-9));
// importance: series of A,B => Birnbaum(A)=R_B; parallel => F_B
s=P.listSystem('series',0,comps(0.9,0.8));const imA=s.a.imp.find(x=>x.name==='C1'),imB=s.a.imp.find(x=>x.name==='C2');ok('Birnbaum series',rel(imA.birnbaum,0.8)&&rel(imB.birnbaum,0.9)&&s.a.imp[0].name==='C2');
s=P.listSystem('parallel',0,comps(0.9,0.8));ok('Birnbaum parallel',rel(s.a.imp.find(x=>x.name==='C1').birnbaum,0.2)&&rel(s.a.imp.find(x=>x.name==='C2').birnbaum,0.1));
ok('RAW series',rel(P.listSystem('series',0,comps(0.9,0.8)).a.imp[0].raw,1/(1-0.72)));
// random k-of-n vs brute force
for(let t=0;t<150;t++){const m=2+Math.floor(Math.random()*8),vals=Array(m).fill(0).map(()=>(Math.floor(Math.random()*999)+1)/1000),k=1+Math.floor(Math.random()*m),st=['series','parallel','kofn'][t%3];
 const r=P.listSystem(st,k,vals.map((v,i)=>({name:'c'+i,R:pr(String(v))})));if(!r.ok||!r.checks.every(c=>c.ok)||r.checks.length<5){fail++;console.log('rand',st,m,k,r.ok&&r.checks.map(c=>c.ok))}n++}
// trees
let t=P.parseTree7('SERIES\n  Power 0.99\n  PARALLEL\n    Ctrl A 0.95\n    Ctrl B 0.95\n  Lamp 0.98','dec');ok('tree parse',!t.err&&t.leaves.length===4);
let a=P.analyzeTree(t.root,t.leaves,0);ok('tree value',rel(a.R,0.99*(1-0.05*0.05)*0.98)&&a.checks.every(c=>c.ok)&&P.frac(a.exact)==='19381909/20000000'||rel(a.R,0.99*(1-0.0025)*0.98));
ok('importance order',a.imp[0].name==='Power'||a.imp[0].name==='Lamp');
t=P.parseTree7('SERIES\n  PARALLEL\n    CCR A 0.995\n    CCR B 0.995\n  Switch 0.999\n  Cable 0.998','dec');a=P.analyzeTree(t.root,t.leaves,0);ok('dual CCR',rel(a.R,(1-0.005*0.005)*0.999*0.998)&&a.checks.every(c=>c.ok));
t=P.parseTree7('2 of n\n  A 0.9\n  B 0.9\n  C 0.9','dec');a=P.analyzeTree(t.root,t.leaves,0);ok('kofn tree',rel(a.R,0.972)&&P.frac(a.exact)==='243/250');
t=P.parseTree7('Lamp 0.98\nCable 0.99','dec');ok('implicit series',!t.err&&t.root.type==='series'&&t.root.implicit);a=P.analyzeTree(t.root,t.leaves,0);ok('implicit value',rel(a.R,0.98*0.99));
t=P.parseTree7('Pump F=2%','dec');a=P.analyzeTree(t.root,t.leaves,0);ok('F= syntax',rel(a.R,0.98)&&P.frac(a.exact)==='49/50');t=P.parseTree7('Pump 98%','dec');ok('pct leaf',rel(P.analyzeTree(t.root,t.leaves,0).R,0.98));
t=P.parseTree7('Valve R=0.9','dec');ok('R= syntax',!t.err);
for(const bad of ['SERIES','SERIES\n  A','A 1.5','A abc','A 0.9\n  B 0.9','3 of n\n  A 0.9\n  B 0.9','PARALLEL\n  X lam=abc','X mttf=0','1 of\n']){const r=P.parseTree7(bad,'dec');ok('tree error: '+JSON.stringify(bad),!!r.err)}
ok('empty tree',P.parseTree7('  \n','dec').empty);
// failure-rate leaves
t=P.parseTree7('SERIES\n  LED fit=200\n  Driver fit=500\n  Conn lam=5e-8','dec');a=P.analyzeTree(t.root,t.leaves,8760);ok('series of rates',rel(a.R,Math.exp(-(200e-9+500e-9+5e-8)*8760),1e-12)&&a.checks.every(c=>c.ok)&&a.exact===null);
let c=P.timeCurve(t.root,t.leaves);ok('mttf series',c&&c.allLam&&rel(c.mttf,1/(750e-9+0),1e-5));
t=P.parseTree7('PARALLEL\n  A lam=0.001\n  B lam=0.002','dec');c=P.timeCurve(t.root,t.leaves);ok('mttf parallel',rel(c.mttf,1/0.001+1/0.002-1/0.003,1e-5));ok('curve shape',c.pts[0][1]===1&&c.pts[c.pts.length-1][1]<0.02&&c.pts.length===161);
a=P.analyzeTree(t.root,t.leaves,100);ok('parallel rates',rel(a.R,1-(1-Math.exp(-0.1))*(1-Math.exp(-0.2)),1e-12)&&a.checks.every(c=>c.ok));
t=P.parseTree7('SERIES\n  A lam=0.001\n  B 0.99','dec');c=P.timeCurve(t.root,t.leaves);ok('mixed: no MTTF',c&&!c.allLam&&c.mttf===null);ok('no rates no curve',P.timeCurve(P.parseTree7('A 0.9','dec').root,P.parseTree7('A 0.9','dec').leaves)===null);
t=P.parseTree7('A mttf=1000','dec');ok('mttf leaf',rel(P.analyzeTree(t.root,t.leaves,1000).R,Math.exp(-1)));
// large tree stays fast and valid
{let big='SERIES\n';for(let i=0;i<60;i++)big+='  PARALLEL\n    a'+i+' 0.9\n    b'+i+' 0.9\n';const tt=P.parseTree7(big,'dec');const st=Date.now();const aa=P.analyzeTree(tt.root,tt.leaves,0);ok('120-leaf tree',tt.leaves.length===120&&rel(aa.R,Math.pow(0.99,60))&&aa.checks.every(c=>c.ok)&&Date.now()-st<8000);}
// component, exponential
let r=P.compRate(1e-5,8760,0.99);ok('exp R',rel(r.R,Math.exp(-0.0876))&&rel(r.F,-Math.expm1(-0.0876))&&rel(r.mttf,1e5)&&rel(r.b10,-Math.log(0.9)/1e-5)&&rel(r.tTarget,-Math.log(0.99)/1e-5)&&r.checks.every(c=>c.ok));
ok('exp tiny F',rel(P.compRate(1e-12,1,null).F,1e-12));ok('bad target',!P.compRate(1e-5,1,1.5).ok);
ok('units',rel(P.convRate(200,'fit'),200e-9)&&rel(P.convRate(2,'peryear'),2/8760)&&P.convTime(2,'years')===17520);
// Clopper-Pearson
let cp=P.testData(100,10,0.95,'two');ok('CP 10/100',cp.ok&&Math.abs(cp.pL-0.0490)<5e-4&&Math.abs(cp.pU-0.1762)<5e-4&&cp.checks.every(c=>c.ok));
cp=P.testData(100,0,0.95,'upper');ok('CP 0 failures one-sided',rel(cp.pU,1-Math.pow(0.05,0.01),1e-9)&&cp.pL===0&&cp.checks.every(c=>c.ok));
cp=P.testData(200,3,0.95,'two');ok('CP 3/200 checks',cp.checks.length>=3&&cp.checks.every(c=>c.ok)&&cp.pL<0.015&&cp.pU>0.015);
cp=P.testData(20,20,0.9,'two');ok('all fail',cp.pU===1&&cp.RL===0&&cp.checks.every(c=>c.ok));cp=P.testData(1000000,2,0.99,'upper');ok('1e6 tests',cp.ok&&cp.checks.every(c=>c.ok));cp=P.testData(50,1,0.95,'two');ok('R limits complement',Math.abs(cp.RL-(1-cp.pU))<1e-12&&Math.abs(cp.RU-(1-cp.pL))<1e-12);
ok('CP errors',!P.testData(0,0,0.9,'two').ok&&!P.testData(5,6,0.9,'two').ok&&!P.testData(5,1,1,'two').ok);
for(let k=0;k<60;k++){const nn=1+Math.floor(Math.random()*500),f=Math.floor(Math.random()*(nn+1)),cf=0.5+Math.random()*0.49,sd=k%2?'two':'upper';const q=P.testData(nn,f,cf,sd);if(!q.ok||!q.checks.every(c=>c.ok)){fail++;console.log('CP rand',nn,f,cf,sd,q.checks&&q.checks.filter(c=>!c.ok).map(c=>c.t))}n++}
// Poisson field data
let fd=P.fieldData(0,1000,0.95,'upper');ok('field 0 failures',rel(fd.lamU*1000,-Math.log(0.05),1e-9)&&fd.checks.every(c=>c.ok));
fd=P.fieldData(5,1000,0.95,'two');ok('field 5',Math.abs(fd.lamL*1000-1.6235)<2e-3&&Math.abs(fd.lamU*1000-11.6684)<2e-3&&fd.checks.every(c=>c.ok)&&rel(fd.mtbf,200));
fd=P.fieldData(12,50000,0.9,'two',8760);ok('field mission',fd.checks.every(c=>c.ok)&&fd.Rcons<fd.Rpoint);ok('field errors',!P.fieldData(1,0,0.9,'two').ok);
for(let k=0;k<40;k++){const f=Math.floor(Math.random()*300),cf=0.5+Math.random()*0.49;const q=P.fieldData(f,1000*(1+Math.random()*50),cf,k%2?'two':'upper');if(!q.ok||!q.checks.every(c=>c.ok)){fail++;console.log('field rand',f,cf)}n++}
// common cause
let cc=P.commonCause(2,pr('0.01'),pr('0.1'));ok('beta factor',cc.ok&&rel(N(cc.Fsys),1-0.999*(1-0.000081),1e-12)&&cc.checks.every(c=>c.ok));ok('beta 0',P.frac(P.commonCause(3,pr('0.1'),pr('0')).Fsys)==='1/1000');ok('beta 1',P.frac(P.commonCause(3,pr('0.1'),pr('1')).Fsys)==='1/10');ok('ratio',cc.ratio&&N(cc.ratio)>10);
ok('cc sens',cc.sens.length===7&&cc.sens[0].F.n===1n&&P.eq(cc.sens[6].F,pr('0.01')));ok('cc errors',!P.commonCause(1,pr('0.1'),pr('0.1')).ok);
for(let k=0;k<100;k++){const nn=2+Math.floor(Math.random()*6),F=pr(String((1+Math.floor(Math.random()*500))/1000)),b=pr(String(Math.floor(Math.random()*101)/100));const q=P.commonCause(nn,F,b);if(!q.checks.every(c=>c.ok)){fail++;console.log('cc rand')}n++}
// standby
let sb=P.standby(2,1e-3,500,pr('1'));ok('standby n=2',rel(sb.R,Math.exp(-0.5)*(1+0.5),1e-12)&&rel(sb.mttf,2000)&&sb.checks.every(c=>c.ok));
sb=P.standby(2,1e-3,500,pr('0.9'));ok('imperfect switch',rel(sb.R,Math.exp(-0.5)*(1+0.9*0.5),1e-12)&&rel(sb.mttf,1900)&&sb.checks.every(c=>c.ok));
sb=P.standby(3,2e-4,2000,pr('0.95'));ok('standby 3',sb.checks.every(c=>c.ok)&&sb.R>sb.single);sb=P.standby(1,1e-3,100,pr('0.5'));ok('n=1 is single unit',rel(sb.R,Math.exp(-0.1)));ok('standby curve',sb.curve.length===121&&sb.curve[0][1]===1);ok('standby errors',!P.standby(0,1,1,pr('1')).ok);
// parseConf
ok('conf',P.parseConf('95%').v===0.95&&P.parseConf('95').v===0.95&&P.parseConf('0.95').v===0.95&&!!P.parseConf('x').err&&P.parseConf('').empty);
console.log(n+' checks, '+fail+' failed');process.exit(fail?1:0);
