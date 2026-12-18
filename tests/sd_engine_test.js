const E=require('../tools/elecmetric-sd-engine.js');let f=0;
function ok(n,a,b,t){t=t||1e-6;const p=Math.abs(a-b)<=t;if(!p)f++;console.log((p?'PASS ':'FAIL ')+n,a,b)}
const o=E.outliers,m=E.measurement,i=E.interval;
let a=o.analyse(o.parse('2, 4, 4, 4, 5, 5, 7, 9').v,0,2,1.5,'inc');ok('sample SD',a.sd,2.138089935,1e-9);ok('z of 9',a.rows[7].z,1.8708,1e-4);
ok('population SD',o.analyse([2,4,4,4,5,5,7,9],1,2,1.5,'inc').sd,2,1e-12);ok('pop SD -4..4',o.analyse([-4,-2,0,2,4],1,2,1.5,'inc').sd,2.828427,1e-6);
ok('identical SD',o.analyse([5,5,5,5],1,2,1.5,'inc').sd,0);ok('single pop SD',o.analyse([7],1,2,1.5,'inc').sd,0);ok('single sample SD NaN',isNaN(o.analyse([7],0,2,1.5,'inc').sd)?1:0,1);
ok('invalid token',o.parse('1 x 3').bad.length,1);
let s=m.stat([6.58,6.60,6.61,6.59,6.62],6.6,3);ok('mean',s.mean,6.6,1e-12);ok('s',s.sd,.01581139,1e-8);ok('sigma',s.pd,.01414214,1e-8);ok('%RSD',s.rsd,.2395668,1e-6);ok('uA',s.ua,.00707107,1e-8);
ok('t .975 df4',i.tcrit(.95,4),2.776445,1e-6);ok('t .975 df9',i.tcrit(.95,9),2.262157,1e-6);ok('t .995 df4',i.tcrit(.99,4),4.604095,1e-6);ok('t .975 df1',i.tcrit(.95,1),12.7062,1e-4);
ok('z .95',i.zcrit(.95),1.959964,1e-6);ok('z .99',i.zcrit(.99),2.575829,1e-6);
let r=i.ci(6.6,.01581139,5,.95,false);ok('CI low',r.lo,6.58037,1e-5);ok('CI high',r.hi,6.61963,1e-5);
console.log(f?f+' FAILED':'ALL PASSED');process.exit(f?1:0);
