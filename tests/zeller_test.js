const Z=require('../tools/zeller_steps.js'),W=require('../tools/weekday_core.js'),D=require('../tools/date_engine.js');let bad=0,n=0;
for(const cal of ['g','j']){for(let y=1;y<=9999;y+=1){for(let m=1;m<=12;m++){const dm=cal==='g'?D.dim(y,m):W.jDim(y,m);for(const d of [1,dm]){const s=Z.steps(cal,y,m,d),q=W.calc(cal,y,m,d);n++;if(s.sunday0!==q.weekday||s.name!==D.WN[q.weekday]){bad++;if(bad<8)console.log('FAIL',cal,y,m,d,s.name,D.WN[q.weekday])}}}}}
const a=Z.steps('g',1947,8,15),b=Z.steps('g',2000,1,1);
console.log(a.sum,a.h,a.name,'|',b.sum,b.h,b.name,b.y,b.m,b.shift,'|',n,bad?'FAIL '+bad:'ALL PASS');
