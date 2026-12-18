const W=require('../tools/weekday_core.js'),D=require('../tools/date_engine.js'),R=require('./leap_ref.json');let bad=0;
const gl=y=>D.isLeap(y), jl=y=>y%4===0;
const set=new Set(R.leap);for(let y=1;y<=9999;y++)if(gl(y)!==set.has(y)){bad++;console.log('leap',y)}
const cg=n=>n<=0?0:Math.floor(n/4)-Math.floor(n/100)+Math.floor(n/400);
const rng=(a,b)=>cg(b)-cg(a-1);
[[1,9999],[1900,2100],[2000,2024],[1,100],[1582,1600],[2001,2100],[1897,1903]].forEach(([a,b])=>{let loop=0;for(let y=a;y<=b;y++)if(gl(y))loop++;const py=require('./leap_ref.json').cnt[String(a)];if(loop!==rng(a,b)){bad++;console.log('range',a,b,loop,rng(a,b))}});
// engine day count 1 Jan -> 1 Jan equals 365/366 for every year both calendars
for(let y=1;y<=9998;y++){if(D.toDays(y+1,1,1)-D.toDays(y,1,1)!==(gl(y)?366:365)){bad++;console.log('g days',y)}if(W.jToDays(y+1,1,1)-W.jToDays(y,1,1)!==(jl(y)?366:365)){bad++;console.log('j days',y)}}
// doy two ways
for(let y=1;y<=9999;y+=3)for(let m=1;m<=12;m++)for(const d of [1,28]){const q=W.calc('g',y,m,d);let s=d;for(let k=1;k<m;k++)s+=D.dim(y,k);if(q.doy!==s){bad++;console.log('doy',y,m,d)}}
console.log(bad?'FAIL '+bad:'ALL PASS');
