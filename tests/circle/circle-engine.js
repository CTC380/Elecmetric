/* Elecmetric Circle Calculator engine, Modes 02-08.
 * Pure functions: no DOM, no globals. Each function is the exact code embedded in its mode page.
 * Browser: <script src="circle-engine.js"></script>  ->  window.ElecmetricCircle
 * Node:    const C = require('./circle-engine.js');
 * API:
 *   arcSector(known, x, y, unit)                  known: r_t r_l r_a l_t a_t l_a ; unit: deg|rad
 *   segment(known, x, y, unit, size, chord2)      known: r_t r_c r_h c_h c_t h_t ; size: minor|major (r_c only)
 *   annulus(known, x, y, basis, length)           known: R_r R_w r_w R_A r_A w_A ; basis: r|d
 *   tangentSecant(cx, cy, r, px, py, phiDeg)
 *   coordinateGeometry.{fromCR, fromGeneral, through3, intersect, tanAt, tanFrom, tanSlope}
 *   boltCircle({known, size, n, a0, cx, cy, dir, hd, od})   known: pcd|s ; dir: ccw|cw
 *   engineering(app, values)   app: plate gasket pipe cable mount cyl encl curved
 * Every function returns { error: "message" } for invalid input, otherwise a result object.
 */
(function(root,factory){if(typeof module==="object"&&module.exports)module.exports=factory();else root.ElecmetricCircle=factory()})(typeof self!=="undefined"?self:this,function(){
var arcSector=(function(){
function solveSector(known,x,y,unit){
  var PI=Math.PI,TAU=2*PI,r,th,L,A;
  function bad(v){return !(isFinite(v)&&v>0)}
  if(bad(x)||bad(y))return{error:"Enter two values above zero."};
  if(known==="r_t"){r=x;th=unit==="deg"?y*PI/180:y}
  else if(known==="r_l"){r=x;th=y/x}
  else if(known==="r_a"){r=x;th=2*y/(x*x)}
  else if(known==="l_t"){th=unit==="deg"?y*PI/180:y;if(known==="l_t"){L=x;r=L/th}}
  else if(known==="a_t"){th=unit==="deg"?y*PI/180:y;A=x;r=Math.sqrt(2*A/th)}
  else if(known==="l_a"){r=2*y/x;th=x*x/(2*y)}
  if(known==="l_t"||known==="a_t"){/* angle given second */}
  if(th>TAU*(1+1e-12))return{error:"The central angle comes out above 360° (2π rad). Check the values."};
  if(th>TAU)th=TAU;
  L=r*th;A=0.5*r*r*th;
  var full=TAU*r,fullA=PI*r*r;
  return{r:r,th:th,deg:th*180/PI,L:L,A:A,P:2*r+L,chord:2*r*Math.sin(th/2),
    cL:Math.max(0,full-L),cA:Math.max(0,fullA-A),cDeg:360-th*180/PI,cP:2*r+Math.max(0,full-L),
    frac:th/TAU,fullC:full,fullA:fullA,semi:Math.abs(th-PI)<1e-12}
}
return solveSector;
})();
var segment=(function(){
function solveSegment(known,x,y,unit,size,c2){
function tms(t){/* theta - sin(theta); a series below 0.5 rad so thin segments keep their digits */if(t<0.5){var t2=t*t,s=0,term=t*t2/6;for(var i=1;i<14;i++){s+=term;term*=-t2/((2*i+2)*(2*i+3))}return s}return t-Math.sin(t)}
function sag(t){var s=Math.sin(t/4);return 2*s*s}/* r(1-cos(t/2)) = 2r sin^2(t/4) */
function angH(h,r){return 4*Math.asin(Math.min(1,Math.sqrt(h/(2*r))))}/* inverse of sag over 0..2pi */
  var PI=Math.PI,TAU=2*PI,r,th,c,h,eps=1e-12;
  function bad(v){return !(isFinite(v)&&v>0)}
  if(bad(x)||bad(y))return{error:"Enter two values above zero."};
  var rad=function(v){return unit==="deg"?v*PI/180:v};
  if(known==="r_t"){r=x;th=rad(y)}
  else if(known==="r_c"){
    r=x;c=y;if(c>2*r*(1+eps))return{error:"The chord cannot be longer than the diameter (2r)."};
    th=2*Math.asin(Math.min(1,c/(2*r)));if(size==="major")th=TAU-th;
  }
  else if(known==="r_h"){
    r=x;h=y;if(h>2*r*(1+eps))return{error:"The sagitta cannot be more than the diameter (2r)."};
    th=angH(h,r);
  }
  else if(known==="c_h"){
    c=x;h=y;r=(c*c+4*h*h)/(8*h);th=angH(h,r);
  }
  else if(known==="c_t"){
    c=x;th=rad(y);if(th>=TAU)return{error:"Angle must be below 360° for a chord to exist."};
    r=c/(2*Math.sin(th/2));
  }
  else if(known==="h_t"){
    h=x;th=rad(y);if(th>=TAU)return{error:"Angle must be below 360°."};
    r=h/sag(th);
  }
  if(th>TAU*(1+eps))return{error:"The central angle comes out above 360° (2π rad). Check the values."};
  if(th>TAU)th=TAU;
  c=2*r*Math.sin(th/2);if(c<0)c=0;
  h=r*sag(th);
  var d=r*Math.cos(th/2),L=r*th,A=0.5*r*r*tms(th),full=PI*r*r;
  var o={r:r,th:th,deg:th*180/PI,c:c,h:h,d:d,L:L,A:A,P:L+c,
    tri:0.5*r*r*Math.sin(th),sec:0.5*r*r*th,
    oA:Math.max(0,full-A),oL:Math.max(0,TAU*r-L),oh:2*r-h,oDeg:360-th*180/PI,
    major:th>PI+eps,semi:Math.abs(th-PI)<1e-9};
  if(c2!==undefined&&c2!==null&&!isNaN(c2)){
    if(!(c2>0)||c2>2*r*(1+eps))o.cmpErr="Comparison chord must be above zero and no longer than 2r.";
    else{var t2=2*Math.asin(Math.min(1,c2/(2*r)));
      o.cmp={c:c2,deg:t2*180/PI,h:r*sag(t2),A:0.5*r*r*tms(t2),L:r*t2,ratio:c2/c}}
  }
  return o;
}
return solveSegment;
})();
var annulus=(function(){
function solveAnnulus(known,x,y,basis,len){
  var PI=Math.PI,R,r,w,A;
  function bad(v){return !(isFinite(v)&&v>0)}
  if(bad(x)||bad(y))return{error:"Enter two values above zero."};
  var s=function(v){return basis==="d"?v/2:v};
  if(known==="R_r"){R=s(x);r=s(y);if(r>=R)return{error:"The inner size must be smaller than the outer size."}}
  else if(known==="R_w"){R=s(x);w=y;if(w>=R)return{error:"The ring width must be smaller than the outer radius (otherwise there is no hole)."};r=R-w}
  else if(known==="r_w"){r=s(x);w=y;R=r+w}
  else if(known==="R_A"){R=s(x);A=y;if(A>=PI*R*R)return{error:"The ring area must be less than the full outer circle, π R²."};r=Math.sqrt(R*R-A/PI)}
  else if(known==="r_A"){r=s(x);A=y;R=Math.sqrt(r*r+A/PI)}
  else if(known==="w_A"){w=x;A=y;R=(A/(PI*w)+w)/2;r=R-w;if(!(r>0))return{error:"These values leave no hole: the area is too small for that ring width."}}
  w=R-r;A=PI*(R*R-r*r);
  var o={R:R,r:r,Do:2*R,Di:2*r,w:w,A:A,Ao:PI*R*R,Ai:PI*r*r,Co:2*PI*R,Ci:2*PI*r,mean:(R+r)/2,
    ratio:r/R,k:R*R-r*r};
  o.Cmean=2*PI*o.mean;
  if(len!==undefined&&!isNaN(len)){
    if(!(len>0))o.lenErr="Length must be above zero.";
    else{o.L=len;o.V=A*len;o.Sout=o.Co*len;o.Sin=o.Ci*len;o.St=o.Sout+o.Sin+2*A}
  }
  return o;
}
return solveAnnulus;
})();
var tangentSecant=(function(){
function solveTangentSecant(cx,cy,r,px,py,phiDeg){
  var PI=Math.PI,eps=1e-9;
  var ok=function(v){return isFinite(v)};
  if(!(ok(r)&&r>0))return{error:"Radius must be above zero."};
  if(!(ok(cx)&&ok(cy)&&ok(px)&&ok(py)))return{error:"Enter numbers for the centre and the point."};
  var vx=px-cx,vy=py-cy,d=Math.hypot(vx,vy),o={r:r,cx:cx,cy:cy,px:px,py:py,d:d,power:d*d-r*r};
  o.pos=Math.abs(d-r)<=eps*Math.max(1,r)?"on":d>r?"outside":"inside";
  if(o.pos==="outside"){
    var t=Math.sqrt(Math.max(0,d*d-r*r)),a0=Math.atan2(vy,vx),b=Math.acos(r/d);
    o.t=t;o.near=d-r;o.far=d+r;o.betweenTangents=2*Math.asin(r/d)*180/PI;o.centreAngle=2*b*180/PI;
    o.contactChord=2*r*t/d;
    o.T=[[cx+r*Math.cos(a0+b),cy+r*Math.sin(a0+b)],[cx+r*Math.cos(a0-b),cy+r*Math.sin(a0-b)]];
  }else if(o.pos==="on"){o.t=0;o.T=[[px,py]];o.near=0;o.far=2*r}
  else{o.near=r-d;o.far=r+d}
  if(o.T)o.lines=o.T.map(function(T){var a=T[0]-cx,b2=T[1]-cy;return{a:a,b:b2,c:a*cx+b2*cy+r*r}});
  if(phiDeg!==undefined&&phiDeg!==null&&!isNaN(phiDeg)){
    var ph=phiDeg*PI/180,ux=Math.cos(ph),uy=Math.sin(ph),bb=ux*vx+uy*vy,disc=bb*bb-(d*d-r*r);
    if(disc<-eps*Math.max(1,r*r))o.sec={miss:true,dist:Math.sqrt(vx*vx+vy*vy-bb*bb)};
    else{
      if(disc<0)disc=0;var q=Math.sqrt(disc),s1=-bb-q,s2=-bb+q;
      o.sec={s1:s1,s2:s2,A:[px+s1*ux,py+s1*uy],B:[px+s2*ux,py+s2*uy],PA:Math.abs(s1),PB:Math.abs(s2),
        chord:2*q,prod:Math.abs(s1*s2),tangentLine:q<1e-7*Math.max(1,r),u:[ux,uy],
        offset:Math.sqrt(Math.max(0,vx*vx+vy*vy-bb*bb))}
    }
  }
  return o;
}
return solveTangentSecant;
})();
var coordinateGeometry=(function(){
var CG=(function(){
  var PI=Math.PI;
  function fin(){for(var i=0;i<arguments.length;i++)if(!isFinite(arguments[i]))return false;return true}
  function std(h,k,r){return{h:h,k:k,r:r,D:-2*h,E:-2*k,F:h*h+k*k-r*r}}
  function fromCR(h,k,r){if(!fin(h,k,r)||!(r>0))return{error:"Enter the centre and a radius above zero."};return std(h,k,r)}
  function fromGeneral(A,D,E,F){
    if(!fin(A,D,E,F))return{error:"Enter numbers for A, D, E and F."};
    if(Math.abs(A)<1e-12)return{error:"A (the x² and y² coefficient) cannot be zero: that is a straight line."};
    var d=D/A,e=E/A,f=F/A,q=d*d/4+e*e/4-f,tol=1e-12*Math.max(1,d*d,e*e,Math.abs(f));
    if(q<-tol)return{error:"No real circle: D²/4 + E²/4 − F is negative ("+q+")."};
    var o=std(-d/2,-e/2,q<=tol?0:Math.sqrt(q));o.q=q;o.point=q<=tol;return o}
  function through3(p1,p2,p3){
    var a=p1[0],b=p1[1],c=p2[0],d=p2[1],e=p3[0],f=p3[1];
    if(!fin(a,b,c,d,e,f))return{error:"Enter all six coordinates."};
    var det=2*(a*(d-f)+c*(f-b)+e*(b-d)),sc=Math.max(1,Math.abs(a),Math.abs(b),Math.abs(c),Math.abs(d),Math.abs(e),Math.abs(f));
    if(Math.abs(det)<1e-12*sc*sc)return{error:"The three points are collinear or repeated: no circle passes through them."};
    var s1=a*a+b*b,s2=c*c+d*d,s3=e*e+f*f;
    var h=(s1*(d-f)+s2*(f-b)+s3*(b-d))/det,k=(s1*(e-c)+s2*(a-e)+s3*(c-a))/det;
    var o=std(h,k,Math.hypot(a-h,b-k));o.det=det;return o}
  function intersect(c1,c2){
    var h1=c1[0],k1=c1[1],r1=c1[2],h2=c2[0],k2=c2[1],r2=c2[2];
    if(!fin(h1,k1,r1,h2,k2,r2)||!(r1>0)||!(r2>0))return{error:"Enter both centres and two radii above zero."};
    var dx=h2-h1,dy=k2-k1,d=Math.hypot(dx,dy),tol=1e-9*Math.max(1,r1+r2),o={d:d,r1:r1,r2:r2,pts:[]};
    o.radical=null;
    if(d<tol&&Math.abs(r1-r2)<tol){o.kind="coincident";return o}
    if(d<tol){o.kind="concentric";o.area=PI*Math.min(r1,r2)*Math.min(r1,r2);return o}
    var F1=h1*h1+k1*k1-r1*r1,F2=h2*h2+k2*k2-r2*r2;
    o.radical={a:2*dx,b:2*dy,c:F2-F1};
    var a=(r1*r1-r2*r2+d*d)/(2*d),hh2=r1*r1-a*a,bx=h1+a*dx/d,by=k1+a*dy/d;
    if(d>r1+r2+tol){o.kind="separate";o.gap=d-r1-r2;o.area=0}
    else if(d<Math.abs(r1-r2)-tol){o.kind="inside";o.area=PI*Math.pow(Math.min(r1,r2),2);o.inner=r1<r2?1:2;o.gap=Math.abs(r1-r2)-d}
    else if(Math.abs(d-(r1+r2))<=tol||Math.abs(d-Math.abs(r1-r2))<=tol){
      o.kind=Math.abs(d-(r1+r2))<=tol?"tangent-external":"tangent-internal";o.pts=[[bx,by]];o.area=o.kind==="tangent-external"?0:PI*Math.pow(Math.min(r1,r2),2)}
    else{o.kind="two";var hh=Math.sqrt(Math.max(0,hh2));o.pts=[[bx-hh*dy/d,by+hh*dx/d],[bx+hh*dy/d,by-hh*dx/d]];
      o.commonChord=2*hh;
      var al=Math.acos(Math.max(-1,Math.min(1,(d*d+r1*r1-r2*r2)/(2*d*r1)))),be=Math.acos(Math.max(-1,Math.min(1,(d*d+r2*r2-r1*r1)/(2*d*r2))));
      o.area=r1*r1*al+r2*r2*be-0.5*Math.sqrt(Math.max(0,(-d+r1+r2)*(d+r1-r2)*(d-r1+r2)*(d+r1+r2)))}
    return o}
  function tanAt(h,k,r,px,py){
    var c=fromCR(h,k,r);if(c.error)return c;if(!fin(px,py))return{error:"Enter the point coordinates."};
    var dd=Math.hypot(px-h,py-k);if(Math.abs(dd-r)>1e-9*Math.max(1,r))return{error:"The point is not on the circle (it is "+dd+" from the centre, radius "+r+")."};
    var a=px-h,b=py-k;return{lines:[{a:a,b:b,c:a*h+b*k+r*r}],pts:[[px,py]]}}
  function tanFrom(h,k,r,px,py){
    var c=fromCR(h,k,r);if(c.error)return c;if(!fin(px,py))return{error:"Enter the point coordinates."};
    var vx=px-h,vy=py-k,d=Math.hypot(vx,vy),tol=1e-9*Math.max(1,r);
    if(Math.abs(d-r)<=tol)return tanAt(h,k,r,px,py);
    if(d<r)return{error:"The point is inside the circle: there is no real tangent."};
    var a0=Math.atan2(vy,vx),b=Math.acos(r/d),T=[[h+r*Math.cos(a0+b),k+r*Math.sin(a0+b)],[h+r*Math.cos(a0-b),k+r*Math.sin(a0-b)]];
    return{pts:T,t:Math.sqrt(d*d-r*r),lines:T.map(function(t){var a=t[0]-h,b2=t[1]-k;return{a:a,b:b2,c:a*h+b2*k+r*r}})}}
  function tanSlope(h,k,r,m){
    var c=fromCR(h,k,r);if(c.error)return c;
    if(m===Infinity)return{lines:[{a:1,b:0,c:h+r},{a:1,b:0,c:h-r}],pts:[[h+r,k],[h-r,k]]};
    if(!fin(m))return{error:"Enter a slope, or the word vertical."};
    var s=r*Math.sqrt(1+m*m),n=k-m*h;
    return{lines:[{a:-m,b:1,c:n+s},{a:-m,b:1,c:n-s}],pts:[]}}
  return{fromCR:fromCR,fromGeneral:fromGeneral,through3:through3,intersect:intersect,tanAt:tanAt,tanFrom:tanFrom,tanSlope:tanSlope}
})();
return CG;
})();
var boltCircle=(function(){
function boltCircle(o){
  var PI=Math.PI,n=o.n,fin=isFinite;
  if(!(fin(n)&&Number.isInteger(n)&&n>=2&&n<=1000))return{error:"Number of holes must be a whole number from 2 to 1000."};
  if(!(fin(o.size)&&o.size>0))return{error:"Enter a "+(o.known==="s"?"hole spacing":"PCD")+" above zero."};
  if(!(fin(o.a0)&&fin(o.cx)&&fin(o.cy)))return{error:"Enter numbers for the starting angle and the centre."};
  var hd=o.hd,od=o.od;
  if(hd!==undefined&&!(fin(hd)&&hd>0))return{error:"Hole diameter must be above zero, or left blank."};
  if(od!==undefined&&!(fin(od)&&od>0))return{error:"Plate outer diameter must be above zero, or left blank."};
  var pcd=o.known==="s"?o.size/Math.sin(PI/n):o.size,R=pcd/2,sgn=o.dir==="cw"?-1:1;
  var cl=function(v){return Math.abs(v)<1e-12*Math.max(1,Math.abs(pcd))?0:v};
  var holes=[];
  for(var i=0;i<n;i++){
    var a=o.a0+sgn*360*i/n,r=a*PI/180,an=((a%360)+360)%360;if(an>359.9999999999)an=0;
    holes.push({i:i+1,angle:an,x:cl(o.cx+R*Math.cos(r)),y:cl(o.cy+R*Math.sin(r))});
  }
  var chords=[];for(var k=1;k<=Math.floor(n/2);k++)chords.push({k:k,d:pcd*Math.sin(k*PI/n)});
  var res={n:n,pcd:pcd,R:R,pitch:360/n,s:pcd*Math.sin(PI/n),holes:holes,chords:chords,warnings:[],a0:o.a0,dir:o.dir,hd:hd,od:od};
  if(hd!==undefined){
    res.ligament=res.s-hd;
    if(res.ligament<=0)res.warnings.push("Adjacent holes overlap: the hole diameter is not smaller than the spacing.");
    if(n%2===0)res.across=pcd+hd;
  }
  if(od!==undefined){
    if(od<=pcd)res.warnings.push("The plate outer diameter is not larger than the PCD: the hole centres lie outside the plate.");
    if(hd!==undefined){res.edge=(od-pcd)/2-hd/2;if(res.edge<0&&od>pcd)res.warnings.push("The holes break through the plate edge.")}
    else res.edge=(od-pcd)/2;
  }
  return res;
}
return boltCircle;
})();
var engineering=(function(){
function circEng(app,v){
function tms(t){/* theta - sin(theta); a series below 0.5 rad so thin segments keep their digits */if(t<0.5){var t2=t*t,s=0,term=t*t2/6;for(var i=1;i<14;i++){s+=term;term*=-t2/((2*i+2)*(2*i+3))}return s}return t-Math.sin(t)}
function sag(t){var s=Math.sin(t/4);return 2*s*s}/* r(1-cos(t/2)) = 2r sin^2(t/4) */
function angH(h,r){return 4*Math.asin(Math.min(1,Math.sqrt(h/(2*r))))}/* inverse of sag over 0..2pi */
  var PI=Math.PI,fin=isFinite,f=v.f||1,rho=v.rho,rows=[],warn=[];
  function pos(x){return fin(x)&&x>0}
  function opt(x,n){return x===undefined?true:(pos(x)||n)}
  function R(l,val,u){rows.push({l:l,v:val,u:u||"none"})}
  function mass(V){return rho>0?V*f*f*f*rho:undefined}
  function addMass(V){var m=mass(V);if(m!==undefined)R("Mass",m,"mass")}
  function err(m){return{error:m}}
  var e1="Enter dimensions above zero.";
  if(app==="plate"){
    if(!pos(v.d))return err(e1);if(v.t!==undefined&&!pos(v.t))return err("Thickness must be above zero, or left blank.");
    var A=PI*v.d*v.d/4;R("Area",A,"area");R("Circumference",PI*v.d,"len");R("Radius",v.d/2,"len");R("Surface area, both faces",2*A,"area");
    if(v.t!==undefined){var V=A*v.t;R("Volume",V,"vol");addMass(V)}
  }else if(app==="gasket"){
    if(!pos(v.Do)||!pos(v.Di))return err(e1);if(v.Di>=v.Do)return err("The inner diameter must be smaller than the outer diameter.");
    if(v.t!==undefined&&!pos(v.t))return err("Thickness must be above zero, or left blank.");
    var A2=PI/4*(v.Do*v.Do-v.Di*v.Di);R("Annulus area",A2,"area");R("Radial width",(v.Do-v.Di)/2,"len");R("Outer circumference",PI*v.Do,"len");R("Inner circumference",PI*v.Di,"len");R("Mean diameter",(v.Do+v.Di)/2,"len");
    if(v.t!==undefined){var V2=A2*v.t;R("Volume",V2,"vol");addMass(V2)}
  }else if(app==="pipe"){
    if(!pos(v.Do)||!pos(v.Di))return err(e1);if(v.Di>=v.Do)return err("The inner diameter must be smaller than the outer diameter.");
    if(v.L!==undefined&&!pos(v.L))return err("Length must be above zero, or left blank.");
    var L=v.L!==undefined?v.L:1/f,Am=PI/4*(v.Do*v.Do-v.Di*v.Di),Ai=PI/4*v.Di*v.Di;
    R("Wall thickness",(v.Do-v.Di)/2,"len");R("Metal (wall) area",Am,"area");R("Bore (flow) area",Ai,"area");R("Outside circumference",PI*v.Do,"len");R("Inside circumference",PI*v.Di,"len");
    R("Length used",L,"len");R("Outside surface",PI*v.Do*L,"area");R("Inside surface",PI*v.Di*L,"area");
    R("Internal capacity",Ai*L*f*f*f*1000,"L");R("Wall material volume",Am*L,"vol");addMass(Am*L);
    if(v.L===undefined)warn.push("No length entered, so a length of 1 m was used.");
  }else if(app==="cable"){
    var A3,d3,mm2;
    var k=f*1000;
    if(v.sub==="solid"){if(!pos(v.d))return err(e1);d3=v.d;A3=PI*d3*d3/4}
    else if(v.sub==="strand"){if(!pos(v.ds)||!(fin(v.n)&&Number.isInteger(v.n)&&v.n>=1))return err("Enter a whole number of strands and a strand diameter above zero.");
      A3=v.n*PI*v.ds*v.ds/4;d3=Math.sqrt(4*A3/PI);R("Strands",v.n);R("Strand diameter",v.ds,"len")}
    else{if(!pos(v.A))return err("Enter an area above zero.");mm2=v.A;A3=mm2/(k*k);d3=Math.sqrt(4*A3/PI)}
    mm2=A3*k*k;R("Conductor cross-sectional area",mm2,"mm2");R("Area in your length unit",A3,"area");
    R(v.sub==="strand"?"Equivalent solid diameter":"Circular diameter",d3,"len");R("Diameter in mm",d3*k,"mm");
    if(rho>0)R("Mass per km",mm2*1e-3*rho,"kgkm");
    warn.push(v.sub==="strand"?"The area is the metal in the strands only. Use the manufacturer's nominal area for the rated size.":"Real conductors may be stranded or compacted: use the manufacturer's nominal cross-section, not an outer-diameter value.");
  }else if(app==="cyl"||app==="encl"){
    if(!pos(v.d)||!pos(v.L))return err(e1);var A4=PI*v.d*v.d/4;
    if(app==="cyl"){R("Cross-sectional area",A4,"area");R("Circumference",PI*v.d,"len");var V4=A4*v.L;R("Volume",V4,"vol");R("Side (lateral) surface",PI*v.d*v.L,"area");R("Total surface, both ends",PI*v.d*v.L+2*A4,"area");addMass(V4)}
    else{var V5=A4*v.L;R("Internal volume",V5*f*f*f*1000,"L");R("Volume in your unit",V5,"vol");R("Footprint (base) area",A4,"area");R("Wall area",PI*v.d*v.L,"area");
      R(v.top==="open"?"Total surface (open top)":"Total surface (closed top)",PI*v.d*v.L+A4*(v.top==="open"?1:2),"area");R("Circumference",PI*v.d,"len")}
  }else if(app==="curved"){
    var r,th,c,h;
    if(v.sub==="ch"){if(!pos(v.c)||!pos(v.h))return err(e1);c=v.c;h=v.h;r=(c*c+4*h*h)/(8*h);th=angH(h,r)}
    else{if(!pos(v.r)||!pos(v.a))return err(e1);if(v.a>360)return err("The angle cannot exceed 360°.");r=v.r;th=v.a*PI/180;c=2*r*Math.sin(th/2);h=r*sag(th)}
    R("Radius",r,"len");R("Central angle",th*180/PI,"deg");R("Arc length",r*th,"len");R("Chord",Math.max(c,0),"len");R("Rise (sagitta)",h,"len");R("Segment area",0.5*r*r*tms(th),"area");R("Sector area",0.5*r*r*th,"area");
    if(th>PI+1e-12)warn.push("The angle is above 180°: the rise is more than the radius.");
  }else if(app==="mount"){
    var n=v.n;if(!pos(v.OD)||!pos(v.PCD)||!pos(v.hd))return err(e1);if(!(fin(n)&&Number.isInteger(n)&&n>=2&&n<=1000))return err("Number of holes must be a whole number from 2 to 1000.");
    if(v.bore!==undefined&&!pos(v.bore))return err("Centre bore must be above zero, or left blank.");if(v.t!==undefined&&!pos(v.t))return err("Thickness must be above zero, or left blank.");
    var bore=v.bore||0,s=v.PCD*Math.sin(PI/n),edge=(v.OD-v.PCD)/2-v.hd/2,An=PI/4*(v.OD*v.OD-bore*bore)-n*PI/4*v.hd*v.hd;
    if(bore>=v.OD)return err("The centre bore must be smaller than the outer diameter.");
    R("Gross face area",PI/4*v.OD*v.OD,"area");R("Net area (bore and holes removed)",An,"area");R("Pitch radius",v.PCD/2,"len");R("Adjacent hole spacing",s,"len");R("Ligament between holes",s-v.hd,"len");R("Edge margin",edge,"len");
    if(bore)R("Margin to the bore",(v.PCD-bore)/2-v.hd/2,"len");
    if(v.t!==undefined){var V6=An*v.t;R("Volume",V6,"vol");addMass(V6)}
    if(v.PCD>=v.OD)warn.push("The PCD is not smaller than the outer diameter: the holes are off the plate.");else if(edge<0)warn.push("The holes break through the plate edge.");
    if(s-v.hd<=0)warn.push("Adjacent holes overlap.");if(bore&&(v.PCD-bore)/2-v.hd/2<0)warn.push("The holes break into the centre bore.");
  }
  return{rows:rows,warn:warn};
}
return circEng;
})();
return {arcSector,segment,annulus,tangentSecant,coordinateGeometry,boltCircle,engineering};
});
