/*!
 * Elecmetric statistics engine (confidence-interval suite)
 * Pure JavaScript, no dependencies. Works in browsers (window.ElecmetricStats) and Node (module.exports).
 *
 * Normal distribution : erfc, pnorm, dnorm, qnorm, zUpper
 * Student's t         : lgamma, betacf, ibeta, tTail, dt, tUpper   (real-valued degrees of freedom)
 * Beta                : qbeta                                      (Clopper-Pearson limits)
 * Chi-square          : gammaPQ, dchisq, qchisqTail                (variance / SD intervals)
 *
 * Tail convention: zUpper(tail), tUpper(tail, df) and qchisqTail(prob, df, upper) take the AREA in the tail,
 * so for a two-sided interval at confidence C% pass tail = (100 - C) / 200.
 * Accuracy checked against SciPy: relative error below 1e-9 over the tested range (see tests/engine.test.js).
 */
(function(root){
'use strict';
var E={};
E.erfc=function erfc(x){
  if(x<0)return 2-erfc(-x);
  var x2=x*x;
  if(x<2){
    var sum=x,term=x,n=0;
    do{n++;term*=2*x2/(2*n+1);sum+=term;}while(term>1e-17*sum&&n<1000);
    return 1-2/Math.sqrt(Math.PI)*Math.exp(-x2)*sum;
  }
  var t=x;
  for(var k=80;k>=1;k--)t=x+(k/2)/t;
  return Math.exp(-x2)/Math.sqrt(Math.PI)/t;
};
E.pnorm=function(z){return 0.5*E.erfc(-z/Math.SQRT2);};
E.dnorm=function(z){return Math.exp(-0.5*z*z)/Math.sqrt(2*Math.PI);};
E.qnorm=function(p){ /* lower-tail quantile, 0<p<1 */
  if(p<=0||p>=1)return NaN;
  if(p===0.5)return 0;
  var a=[-3.969683028665376e+01,2.209460984245205e+02,-2.759285104469687e+02,1.383577518672690e+02,-3.066479806614716e+01,2.506628277459239e+00],
      b=[-5.447609879822406e+01,1.615858368580409e+02,-1.556989798598866e+02,6.680131188771972e+01,-1.328068155288572e+01],
      c=[-7.784894002430293e-03,-3.223964580411365e-01,-2.400758277161838e+00,-2.549732539343734e+00,4.374664141464968e+00,2.938163982698783e+00],
      d=[7.784695709041462e-03,3.224671290700398e-01,2.445134137142996e+00,3.754408661907416e+00];
  var x,q,r,pl=0.02425;
  if(p<pl){q=Math.sqrt(-2*Math.log(p));x=(((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5])/((((d[0]*q+d[1])*q+d[2])*q+d[3])*q+1);}
  else if(p>1-pl){q=Math.sqrt(-2*Math.log(1-p));x=-(((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5])/((((d[0]*q+d[1])*q+d[2])*q+d[3])*q+1);}
  else{q=p-0.5;r=q*q;x=(((((a[0]*r+a[1])*r+a[2])*r+a[3])*r+a[4])*r+a[5])*q/(((((b[0]*r+b[1])*r+b[2])*r+b[3])*r+b[4])*r+1);}
  for(var i=0;i<3;i++){var u=(E.pnorm(x)-p)/E.dnorm(x);x=x-u/(1+x*u/2);}
  return x;
};
/* z such that the upper-tail area is "tail" (0<tail<=0.5) */
E.zUpper=function(tail){return tail===0.5?0:-E.qnorm(tail);};

/* Student's t: log-gamma (Lanczos), regularised incomplete beta (Lentz), upper tail and quantile */
E.lgamma=function(x){
  var g=[676.5203681218851,-1259.1392167224028,771.32342877765313,-176.61502916214059,12.507343278686905,-0.13857109526572012,9.9843695780195716e-6,1.5056327351493116e-7];
  if(x<0.5)return Math.log(Math.PI/Math.abs(Math.sin(Math.PI*x)))-E.lgamma(1-x);
  x-=1;var a=0.99999999999980993,t=x+7.5;
  for(var i=0;i<8;i++)a+=g[i]/(x+i+1);
  return 0.5*Math.log(2*Math.PI)+(x+0.5)*Math.log(t)-t+Math.log(a);
};
E.betacf=function(a,b,x){
  var tiny=1e-300,qab=a+b,qap=a+1,qam=a-1,c=1,d=1-qab*x/qap;
  if(Math.abs(d)<tiny)d=tiny;d=1/d;var h=d;
  for(var m=1;m<=1000;m++){
    var m2=2*m,aa=m*(b-m)*x/((qam+m2)*(a+m2));
    d=1+aa*d;if(Math.abs(d)<tiny)d=tiny;c=1+aa/c;if(Math.abs(c)<tiny)c=tiny;d=1/d;h*=d*c;
    aa=-(a+m)*(qab+m)*x/((a+m2)*(qap+m2));
    d=1+aa*d;if(Math.abs(d)<tiny)d=tiny;c=1+aa/c;if(Math.abs(c)<tiny)c=tiny;d=1/d;
    var del=d*c;h*=del;if(Math.abs(del-1)<1e-16)break;
  }
  return h;
};
E.ibeta=function(x,a,b){
  if(x<=0)return 0;if(x>=1)return 1;
  var bt=Math.exp(E.lgamma(a+b)-E.lgamma(a)-E.lgamma(b)+a*Math.log(x)+b*Math.log(1-x));
  if(x<(a+1)/(a+b+2))return bt*E.betacf(a,b,x)/a;
  return 1-bt*E.betacf(b,a,1-x)/b;
};
E.tTail=function(t,df){return 0.5*E.ibeta(df/(df+t*t),df/2,0.5);}; /* P(T>t), t>=0 */
E.dt=function(t,df){return Math.exp(E.lgamma((df+1)/2)-E.lgamma(df/2))/Math.sqrt(df*Math.PI)*Math.pow(1+t*t/df,-(df+1)/2);};
E.tUpper=function(tail,df){ /* t with upper-tail area "tail", 0<tail<=0.5 */
  if(tail===0.5)return 0;
  var z=E.zUpper(tail),t=z+(z*z*z+z)/(4*df);
  var lo=0,hi=Math.max(t,1);
  while(E.tTail(hi,df)>tail&&hi<1e300)hi*=2;
  if(!(t>lo&&t<hi))t=(lo+hi)/2;
  for(var i=0;i<200;i++){
    var f=E.tTail(t,df)-tail;
    if(f>0)lo=t;else hi=t;
    var nt=t+f/E.dt(t,df);
    if(!(nt>lo&&nt<hi))nt=(lo+hi)/2;
    if(Math.abs(nt-t)<=1e-15*Math.abs(nt)){t=nt;break;}
    t=nt;
  }
  return t;
};

/* Beta quantile: x such that I_x(a,b)=p, bracketed Newton */
E.qbeta=function(p,a,b){
  if(p<=0)return 0;if(p>=1)return 1;
  var lc=E.lgamma(a+b)-E.lgamma(a)-E.lgamma(b);
  var lo=0,hi=1,x=a/(a+b);
  for(var i=0;i<500;i++){
    var f=E.ibeta(x,a,b)-p;
    if(f>0)hi=x;else lo=x;
    var pdf=Math.exp(lc+(a-1)*Math.log(x)+(b-1)*Math.log(1-x));
    var nx=x-f/pdf;
    if(!isFinite(nx)||!(nx>lo&&nx<hi))nx=(lo+hi)/2;
    if(Math.abs(nx-x)<=1e-15*nx){x=nx;break;}
    x=nx;
  }
  return x;
};

/* Chi-square: regularised incomplete gamma (series / continued fraction) and quantiles */
E.gammaPQ=function(a,x){
  if(x<=0)return{p:0,q:1};
  var lg=E.lgamma(a),pre=Math.exp(-x+a*Math.log(x)-lg);
  if(x<a+1){
    var ap=a,sum=1/a,del=sum;
    for(var n=0;n<2000;n++){ap+=1;del*=x/ap;sum+=del;if(Math.abs(del)<Math.abs(sum)*1e-17)break;}
    var p=sum*pre;return{p:p,q:1-p};
  }
  var tiny=1e-300,b=x+1-a,c=1/tiny,d=1/b,h=d;
  for(var i=1;i<2000;i++){
    var an=-i*(i-a);b+=2;
    d=an*d+b;if(Math.abs(d)<tiny)d=tiny;
    c=b+an/c;if(Math.abs(c)<tiny)c=tiny;
    d=1/d;var del2=d*c;h*=del2;
    if(Math.abs(del2-1)<1e-16)break;
  }
  var q=pre*h;return{p:1-q,q:q};
};
E.dchisq=function(x,df){var a=df/2;return Math.exp((a-1)*Math.log(x)-x/2-a*Math.LN2-E.lgamma(a));};
/* x with chi-square lower tail = prob (upper=false) or upper tail = prob (upper=true) */
E.qchisqTail=function(prob,df,upper){
  var z=upper?E.zUpper(prob):-E.zUpper(prob>0.5?1-prob:prob)*(prob>0.5?-1:1);
  if(!upper)z=E.qnorm(prob);
  var w=2/(9*df),x=df*Math.pow(Math.max(1-w+z*Math.sqrt(w),1e-3),3);
  if(!(x>0))x=df;
  function g(v){var r=E.gammaPQ(df/2,v/2);return upper?r.q:r.p;}
  var lo=0,hi=Math.max(x,1);
  while(upper?g(hi)>prob:g(hi)<prob){hi*=2;if(hi>1e300)break;}
  if(!(x>lo&&x<hi))x=(lo+hi)/2;
  for(var i=0;i<300;i++){
    var f=g(x)-prob;
    if(upper){if(f>0)lo=x;else hi=x;}else{if(f>0)hi=x;else lo=x;}
    var dd=E.dchisq(x,df),nx=x-f/(upper?-dd:dd);
    if(!isFinite(nx)||!(nx>lo&&nx<hi))nx=(lo+hi)/2;
    if(Math.abs(nx-x)<=1e-15*nx){x=nx;break;}
    x=nx;
  }
  return x;
};

if(typeof module!=='undefined'&&module.exports)module.exports=E;
root.ElecmetricStats=E;
})(typeof window!=='undefined'?window:globalThis);
