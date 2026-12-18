const W=require('../tools/weekday_core.js'),D=require('../tools/date_engine.js');let bad=0;
function eq(a,b,m){if(a!==b){bad++;console.log('FAIL',m,a,b)}}
const WN=D.WN;
// doc test register (Gregorian)
[[2000,1,1,'Saturday',1],[2000,2,29,'Tuesday',60],[2000,3,1,'Wednesday',61],[2024,1,1,'Monday',1],[2024,2,29,'Thursday',60],[1947,8,15,'Friday',227],[1950,1,26,'Thursday',26],[2026,11,11,'Wednesday',315],[2026,12,31,'Thursday',365]].forEach(r=>{const x=W.calc('g',r[0],r[1],r[2]);eq(WN[x.weekday],r[3],'wd '+r);eq(x.doy,r[4],'doy '+r);eq(WN[x.zeller],r[3],'zeller '+r)});
// leap
[[1900,0],[2000,1],[2024,1],[2026,0],[2100,0],[2400,1]].forEach(r=>eq(W.calc('g',r[0],2,1).leap?1:0,r[1],'leap '+r[0]));
// exhaustive vs Date UTC, gregorian, years 1..9999 sampled + all days 1900-2100
function utc(y,m,d){const t=new Date(0);t.setUTCFullYear(y,m-1,d);t.setUTCHours(0,0,0,0);return t.getUTCDay()}
let n=0;for(let y=1;y<=9999;y+=1){for(let m=1;m<=12;m++){const dm=D.dim(y,m);for(const d of [1,15,dm]){const x=W.calc('g',y,m,d);n++;if(x.weekday!==utc(y,m,d)||x.zeller!==x.weekday){bad++;console.log('G mismatch',y,m,d);break}}}}
console.log('gregorian samples',n);
// full daily run 1582-2400
let cnt=0;for(let z=D.toDays(1582,1,1);z<=D.toDays(2400,12,31);z++){const c=D.fromDays(z),x=W.calc('g',c.y,c.m,c.d);cnt++;if(x.weekday!==utc(c.y,c.m,c.d)||x.zeller!==x.weekday||x.doy+x.remaining!==x.total){bad++;console.log('daily',c);break}}console.log('daily',cnt);
// Julian: roundtrip + zeller + equivalence with Gregorian shift
let jc=0;for(let y=1;y<=9999;y+=1){for(let m=1;m<=12;m++){const dm=W.jDim(y,m);for(const d of [1,dm]){const x=W.calc('j',y,m,d);jc++;const b=W.jFromDays(x.days);if(b.y!==y||b.m!==m||b.d!==d||x.zeller!==x.weekday){bad++;console.log('J',y,m,d);break}}}}console.log('julian',jc);
// known: Julian 4 Oct 1582 Thursday, Gregorian 15 Oct 1582 Friday, consecutive days
const a=W.calc('j',1582,10,4),b=W.calc('g',1582,10,15);eq(WN[a.weekday],'Thursday','j1582');eq(WN[b.weekday],'Friday','g1582');eq(b.days-a.days,1,'consecutive');
eq(JSON.stringify(W.calc('j',1970,1,1).greg),JSON.stringify({y:1970,m:1,d:14}),'j1970');
eq(W.calc('j',1900,2,29).ok,true,'j1900 leap');eq(W.calc('g',1900,2,29).ok,false,'g1900');
eq(W.calc('g',1947,8,15).iso.week,33,'iso1947');
console.log(bad?'FAILURES '+bad:'ALL PASS');
