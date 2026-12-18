/* Elecmetric Standard Deviation platform engine v1.0.0 (Modes 04-06).
   Canonical copy of the code inlined in the three Mode pages. Plain JS, no DOM, no dependencies.
   Browser: window.ElecmetricSD   Node: require('./elecmetric-sd-engine.js') */
(function(root){
var M4=(function(){
var NUM=/^[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?$/,FR=/^([-+]?\d+\.?\d*)\/(\d+\.?\d*)$/;
function parseVals0(t){var v=[],bad=[];t.split(/[\s,;]+/).filter(Boolean).forEach(function(s){var m,x;if(NUM.test(s))x=Number(s);else if((m=FR.exec(s))&&Number(m[2])!==0)x=Number(m[1])/Number(m[2]);else{bad.push(s);return}if(!isFinite(x)){bad.push(s);return}v.push(x)});return{v:v,bad:bad}}
function med(a){var n=a.length,h=n>>1;return n%2?a[h]:(a[h-1]+a[h])/2}
function qt(a,p,m){var n=a.length;if(n==1)return a[0];var h=m=='exc'?(n+1)*p-1:(n-1)*p;h=Math.min(Math.max(h,0),n-1);var f=Math.floor(h);return a[f]+(h-f)*(a[Math.min(f+1,n-1)]-a[f])}
function quart(a,m){var n=a.length;if(m=='half'){var h=n>>1,lo=a.slice(0,h),up=a.slice(n%2?h+1:h);return lo.length?[med(lo),med(up)]:[a[0],a[0]]}return[qt(a,.25,m),qt(a,.75,m)]}
function analyse(xs,pop,zt,k,qm){var n=xs.length,s=0,c=0,i;for(i=0;i<n;i++)s+=xs[i];var mean=s/n;for(i=0;i<n;i++)c+=xs[i]-mean;mean+=c/n;
var ss=0;for(i=0;i<n;i++)ss+=(xs[i]-mean)*(xs[i]-mean);var d=pop?n:n-1,sd=d>0?Math.sqrt(ss/d):NaN;
var so=xs.slice().sort(function(a,b){return a-b}),q=quart(so,qm),iqr=q[1]-q[0],lo=q[0]-k*iqr,hi=q[1]+k*iqr;
var rows=xs.map(function(x,i){var dev=x-mean,z=sd>0?dev/sd:NaN;return{i:i+1,x:x,dev:dev,pct:mean!==0?dev/Math.abs(mean)*100:NaN,z:z,fz:isFinite(z)&&Math.abs(z)>zt,fi:x<lo||x>hi}});
return{n:n,mean:mean,sd:sd,ss:ss,so:so,med:med(so),q1:q[0],q3:q[1],iqr:iqr,lo:lo,hi:hi,wl:so.filter(function(x){return x>=lo})[0],wh:so.filter(function(x){return x<=hi}).pop(),rows:rows,zmax:pop?Math.sqrt(n-1):(n-1)/Math.sqrt(n)}}
return{parse:parseVals0,analyse:analyse,quart:quart,med:med};
})();
var M5=(function(){
var NUM=/^[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?$/,FR=/^([-+]?\d+\.?\d*)\/(\d+\.?\d*)$/;
function parseVals(t,bad){var v=[];t.split(/[\s,;]+/).filter(Boolean).forEach(function(s){var m,x;if(NUM.test(s))x=Number(s);else if((m=FR.exec(s))&&Number(m[2])!==0)x=Number(m[1])/Number(m[2]);else{bad.push(s);return}if(!isFinite(x)){bad.push(s);return}v.push(x)});return v}
function parseBatches(t){var B=[],bad=[];t.split(/\n/).forEach(function(l){if(!l.trim())return;var i=l.indexOf(':'),lab='Batch '+(B.length+1),body=l;if(i>0&&!/^\s*[-+\d.]+\s*:\s*[-+\d.]/.test(l)&&!/^\s*[-+\d.\/eE]+\s*:\s*$/.test(l)){lab=l.slice(0,i).trim()||lab;body=l.slice(i+1)}B.push({name:lab,v:parseVals(body,bad)})});return{B:B,bad:bad}}
function stat(v,nom,k){var n=v.length,s=0,c=0,i;for(i=0;i<n;i++)s+=v[i];var m=s/n;for(i=0;i<n;i++)c+=v[i]-m;m+=c/n;var ss=0,ad=0;for(i=0;i<n;i++){ss+=(v[i]-m)*(v[i]-m);ad+=Math.abs(v[i]-m)}
var sd=n>1?Math.sqrt(ss/(n-1)):NaN,pd=Math.sqrt(ss/n),mn=Math.min.apply(null,v),mx=Math.max.apply(null,v);
return{n:n,mean:m,sd:sd,pd:pd,rsd:m!==0&&n>1?sd/Math.abs(m)*100:NaN,mad:ad/n,range:mx-mn,min:mn,max:mx,ua:sd/Math.sqrt(n),bias:isFinite(nom)?m-nom:NaN,biasp:isFinite(nom)&&nom!==0?(m-nom)/Math.abs(nom)*100:NaN,lo:m-k*sd,hi:m+k*sd,weak:m!==0&&Math.abs(m)<sd}}
return{parseVals:parseVals,parseBatches:parseBatches,stat:stat};
})();
var M6=(function(){
var NUM=/^[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?$/,FR=/^([-+]?\d+\.?\d*)\/(\d+\.?\d*)$/;
function parseVals(t,bad){var v=[];t.split(/[\s,;]+/).filter(Boolean).forEach(function(s){var m,x;if(NUM.test(s))x=Number(s);else if((m=FR.exec(s))&&Number(m[2])!==0)x=Number(m[1])/Number(m[2]);else{bad.push(s);return}if(!isFinite(x)){bad.push(s);return}v.push(x)});return v}
function lg(x){var c=[76.18009172947146,-86.50532032941677,24.01409824083091,-1.231739572450155,.1208650973866179e-2,-.5395239384953e-5],y=x,t=x+5.5,s=1.000000000190015,j;t-=(x+.5)*Math.log(t);for(j=0;j<6;j++)s+=c[j]/++y;return-t+Math.log(2.5066282746310005*s/x)}
function bcf(a,b,x){var q=a+b,r=a+1,s=a-1,c=1,d=1-q*x/r,m,e,h;if(Math.abs(d)<1e-30)d=1e-30;d=1/d;h=d;for(m=1;m<=300;m++){e=m*(b-m)*x/((s+2*m)*(a+2*m));d=1+e*d;if(Math.abs(d)<1e-30)d=1e-30;c=1+e/c;if(Math.abs(c)<1e-30)c=1e-30;d=1/d;h*=d*c;e=-(a+m)*(q+m)*x/((a+2*m)*(r+2*m));d=1+e*d;if(Math.abs(d)<1e-30)d=1e-30;c=1+e/c;if(Math.abs(c)<1e-30)c=1e-30;d=1/d;var l=d*c;h*=l;if(Math.abs(l-1)<3e-16)break}return h}
function bi(a,b,x){if(x<=0)return 0;if(x>=1)return 1;var bt=Math.exp(lg(a+b)-lg(a)-lg(b)+a*Math.log(x)+b*Math.log(1-x));return x<(a+1)/(a+b+2)?bt*bcf(a,b,x)/a:1-bt*bcf(b,a,1-x)/b}
function tail(t,df){return .5*bi(df/2,.5,df/(df+t*t))}
function tcrit(conf,df){var a=(1-conf)/2,lo=0,hi=1e7,i,mid;for(i=0;i<300;i++){mid=(lo+hi)/2;if(tail(mid,df)>a)lo=mid;else hi=mid}return(lo+hi)/2}
function zcrit(conf){var p=(1-conf)/2,A=[-39.69683028665376,220.9460984245205,-275.9285104469687,138.357751867269,-30.66479806614716,2.506628277459239],B=[-54.47609879822406,161.5858368580409,-155.6989798598866,66.80131188771972,-13.28068155288572],C=[-.007784894002430293,-.3223964580411365,-2.400758277161838,-2.549732539343734,4.374664141464968,2.938163982698783],D=[.007784695709041462,.3224671290700398,2.445134137142996,3.754408661907416],x,q,r;
if(p<.02425){q=Math.sqrt(-2*Math.log(p));x=(((((C[0]*q+C[1])*q+C[2])*q+C[3])*q+C[4])*q+C[5])/((((D[0]*q+D[1])*q+D[2])*q+D[3])*q+1)}else{q=p-.5;r=q*q;x=(((((A[0]*r+A[1])*r+A[2])*r+A[3])*r+A[4])*r+A[5])*q/(((((B[0]*r+B[1])*r+B[2])*r+B[3])*r+B[4])*r+1)}return-x}
function mom(v){var n=v.length,s=0,c=0,ss=0,i;for(i=0;i<n;i++)s+=v[i];var m=s/n;for(i=0;i<n;i++)c+=v[i]-m;m+=c/n;for(i=0;i<n;i++)ss+=(v[i]-m)*(v[i]-m);return{n:n,mean:m,sd:n>1?Math.sqrt(ss/(n-1)):NaN}}
function ci(mean,sd,n,conf,known){var se=(known?sd:sd)/Math.sqrt(n),k=known?zcrit(conf):tcrit(conf,n-1),me=k*se;return{se:se,k:k,me:me,lo:mean-me,hi:mean+me,df:n-1}}
return{parseVals:parseVals,mom:mom,ci:ci,tcrit:tcrit,zcrit:zcrit,tail:tail};
})();
var api={outliers:M4,measurement:M5,interval:M6,version:'1.0.0'};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ElecmetricSD=api;
})(typeof window!=='undefined'?window:this);
