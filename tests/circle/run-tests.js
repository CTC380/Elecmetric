// Run: node tests/run-tests.js
const C=require('./circle-engine.js');
let fails=0,n=0;const near=(a,b,t=1e-6)=>Math.abs(a-b)<=t*Math.max(1,Math.abs(b));
const chk=(name,c)=>{n++;if(!c){fails++;console.log('FAIL',name)}};
const PI=Math.PI;
// Mode 02 arc and sector
let a=C.arcSector('r_t',5,60,'deg');chk('02 L',near(a.L,5.235988))&&0;chk('02 A',near(a.A,13.089969));chk('02 P',near(a.P,15.235988));chk('02 chord',near(a.chord,5));
chk('02 r_l',near(C.arcSector('r_l',5,a.L).deg,60));chk('02 l_a',near(C.arcSector('l_a',a.L,a.A).r,5));chk('02 >360',!!C.arcSector('r_t',5,361,'deg').error);
// Mode 03 chord and segment
let s=C.segment('r_t',5,60,'deg');chk('03 c',near(s.c,5));chk('03 h',near(s.h,0.669873));chk('03 area',near(s.A,2.264652,1e-6));chk('03 L',near(s.L,5.235988));
chk('03 c_h',near(C.segment('c_h',5,s.h).r,5));chk('03 major',near(C.segment('r_c',5,5,'deg','major').deg,300));chk('03 c>2r',!!C.segment('r_c',5,11,'deg','minor').error);
// Mode 04 annulus
let an=C.annulus('R_r',5,3,'r');chk('04 A',near(an.A,16*PI));chk('04 w_A',near(C.annulus('w_A',2,an.A,'r').R,5));chk('04 vol',near(C.annulus('R_r',5,3,'r',10).V,160*PI));chk('04 inner>outer',!!C.annulus('R_r',3,5,'r').error);
// Mode 05 tangent and secant
let t=C.tangentSecant(0,0,5,13,0,180);chk('05 t',near(t.t,12));chk('05 PA',near(t.sec.PA,8)&&near(t.sec.PB,18));chk('05 theorem',near(t.sec.prod,t.t*t.t));chk('05 inside',!C.tangentSecant(0,0,5,3,0).T);
// Mode 06 coordinate geometry
const G=C.coordinateGeometry;let g=G.fromCR(2,-3,5);chk('06 DEF',g.D===-4&&g.E===6&&g.F===-12);chk('06 general',near(G.fromGeneral(1,-4,6,-12).r,5));
let t3=G.through3([0,0],[4,0],[0,3]);chk('06 3pt',near(t3.h,2)&&near(t3.k,1.5)&&near(t3.r,2.5));chk('06 collinear',!!G.through3([0,0],[1,1],[2,2]).error);
let i=G.intersect([0,0,5],[6,0,4]);chk('06 two pts',i.kind==='two'&&near(i.pts[0][0],3.75));
chk('06 cases',G.intersect([0,0,3],[7,0,4]).kind==='tangent-external'&&G.intersect([0,0,2],[9,0,3]).kind==='separate'&&G.intersect([0,0,5],[1,0,2]).kind==='inside');
chk('06 tangent at',near(G.tanAt(0,0,5,3,4).lines[0].c,25));chk('06 tangent from',near(G.tanFrom(0,0,5,13,0).t,12));
// Mode 07 bolt circle
let b=C.boltCircle({known:'pcd',size:100,n:4,a0:0,cx:0,cy:0,dir:'ccw'});
chk('07 coords',near(b.holes[0].x,50)&&near(b.holes[1].y,50)&&near(b.holes[2].x,-50)&&near(b.holes[3].y,-50));chk('07 spacing',near(b.s,70.7107,1e-4));
chk('07 cw',near(C.boltCircle({known:'pcd',size:100,n:4,a0:0,cx:0,cy:0,dir:'cw'}).holes[1].y,-50));chk('07 reverse',near(C.boltCircle({known:'s',size:b.s,n:4,a0:0,cx:0,cy:0,dir:'ccw'}).pcd,100));
chk('07 n=1',!!C.boltCircle({known:'pcd',size:100,n:1,a0:0,cx:0,cy:0,dir:'ccw'}).error);
// Mode 08 engineering
const row=(r,l)=>(r.rows.find(x=>x.l===l)||{}).v;
let pl=C.engineering('plate',{f:0.001,d:200,t:10,rho:7850});chk('08 plate mass',near(row(pl,'Mass'),2.4661,1e-4));
let pp=C.engineering('pipe',{f:0.001,Do:60,Di:52,L:1000,rho:7850});chk('08 pipe capacity',near(row(pp,'Internal capacity'),2.123717,1e-5));
chk('08 cable',near(row(C.engineering('cable',{f:0.001,sub:'solid',d:2,rho:8960}),'Mass per km'),PI*8.96,1e-6));
chk('08 curved',near(row(C.engineering('curved',{f:0.001,sub:'ch',c:400,h:50}),'Radius'),425));chk('08 error',!!C.engineering('plate',{f:0.001,d:0}).error);
console.log(fails?fails+' of '+n+' FAILED':'ALL '+n+' PASSED');process.exit(fails?1:0);
