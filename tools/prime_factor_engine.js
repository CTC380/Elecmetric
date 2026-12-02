/* Elecmetric Factor Calculator: exact engine for Mode 02 (Prime Factorisation), tools/prime_factor_engine.js.
   One nonzero integer up to 10^18 in size (BigInt, no rounding). Method: trial division by small primes, Miller-Rabin (deterministic for n < 3.3e24)
   and Pollard-Brent rho. The primes are verified by product, by Miller-Rabin and, up to 10^12, by an independent trial division.
   Conventions (CEO note): 0 has no prime factorisation; 1 is the empty product; a negative number has the same primes as its absolute value.
   API: PF.solve(text) -> {ok, n, a, neg, list (primes with repeats, ascending), g ([[p,e],...]), prime, one, count, checks, allOk} | {ok:false, error} | {ok:true, zero:true}
        PF.pe (list -> [[p,e],...]), PF.parse, PF.primeList, PF.isPrime, PF.plain, PF.nice, PF.written, PF.group (digit grouping), PF.brute.
   Works in Node (module.exports) and in the browser (global PF). Shared by Mode 03 (factor_pairs_engine.js). */

var PF=(function(){
'use strict';
var LIMIT=1000000000000000000n,BRUTE=1000000000000n,MIN=['\u2212','\u2013','\u2014','\u2012'];
function abs(x){return x<0n?-x:x}
function gcd(a,b){a=abs(a);b=abs(b);while(b){var t=a%b;a=b;b=t}return a}
function pw(b,e,m){var r=1n;b%=m;while(e>0n){if(e&1n)r=r*b%m;b=b*b%m;e>>=1n}return r}
function isPrime(n){if(n<2n)return false;var sm=[2n,3n,5n,7n,11n,13n,17n,19n,23n,29n,31n,37n],i;
 for(i=0;i<sm.length;i++){if(n===sm[i])return true;if(n%sm[i]===0n)return false}
 var d=n-1n,s=0;while(!(d&1n)){d>>=1n;s++}
 for(i=0;i<sm.length;i++){var x=pw(sm[i],d,n);if(x===1n||x===n-1n)continue;var c=false;
  for(var r=1;r<s;r++){x=x*x%n;if(x===n-1n){c=true;break}}if(!c)return false}return true}
function rho(n){if(!(n&1n))return 2n;
 for(var c=1n;;c++){var y=2n,x=2n,q=1n,g=1n,r=1,m=128,ys=2n,i;
  do{x=y;for(i=0;i<r;i++)y=(y*y+c)%n;var k=0;
   do{ys=y;var lim=Math.min(m,r-k);for(i=0;i<lim;i++){y=(y*y+c)%n;q=q*abs(x-y)%n}g=gcd(q,n);k+=m}while(k<r&&g===1n);r*=2}while(g===1n);
  if(g===n){do{ys=(ys*ys+c)%n;g=gcd(abs(x-ys),n)}while(g===1n)}
  if(g!==n)return g}}
function split(n,out){if(n===1n)return;if(isPrime(n)){out.push(n);return}var d=rho(n);split(d,out);split(n/d,out)}
/* Ascending list of primes with repeats, e.g. 360 -> [2,2,2,3,3,5] */
function primeList(n){var out=[],p=2n;n=abs(n);
 while(p<1000n&&p*p<=n){while(n%p===0n){out.push(p);n/=p}p+=(p===2n?1n:2n)}
 if(n>1n)split(n,out);out.sort(function(a,b){return a<b?-1:a>b?1:0});return out}
function group(l){var g=[];l.forEach(function(p){var t=g[g.length-1];if(t&&t[0]===p)t[1]++;else g.push([p,1])});return g}
function brute(a){var g=[],p=2n;while(p*p<=a){var e=0;while(a%p===0n){a/=p;e++}if(e)g.push([p,e]);p+=(p===2n?1n:2n)}if(a>1n)g.push([a,1]);return g}
var SUP={'0':'\u2070','1':'\u00b9','2':'\u00b2','3':'\u00b3','4':'\u2074','5':'\u2075','6':'\u2076','7':'\u2077','8':'\u2078','9':'\u2079'};
function sup(e){return String(e).split('').map(function(c){return SUP[c]}).join('')}
function plain(g){return g.length?g.map(function(x){return x[0]+(x[1]>1?'^'+x[1]:'')}).join(' \u00d7 '):'1'}
function nice(g){return g.length?g.map(function(x){return x[0]+(x[1]>1?sup(x[1]):'')}).join(' \u00d7 '):'1'}
function written(l){return l.length?l.join(' \u00d7 '):'1'}
function groupDigits(s){s=String(s);var n=s[0]==='-';if(n)s=s.slice(1);return(n?'-':'')+s.replace(/\B(?=(\d{3})+(?!\d))/g,',')}
function parse(text){var s=String(text==null?'':text);MIN.forEach(function(c){s=s.split(c).join('-')});s=s.replace(/\u00a0/g,' ').trim();
 if(s==='')return{ok:false,empty:true,error:'Type a whole number, for example 360.'};
 var t=s;if(/^[+-]?\d{1,3}(,\d{3})+$/.test(t))t=t.replace(/,/g,'');else if(/^[+-]?\d{1,3}( \d{3})+$/.test(t))t=t.replace(/ /g,'');else if(/^[+-]?\d+(_\d+)+$/.test(t))t=t.replace(/_/g,'');
 if(/[,;\s]/.test(t)&&/\d/.test(t))return{ok:false,error:'Enter one whole number. To compare several numbers, use the GCF Calculator.'};
 if(/^[+-]?\d+\.0*$/.test(t))t=t.replace(/\.0*$/,'');
 if(!/^[+-]?\d+$/.test(t)){
  if(/^[+-]?(\d+\.\d*|\.\d+)$/.test(t))return{ok:false,error:'\u201c'+s.slice(0,30)+'\u201d is not a whole number. Factors are defined for whole numbers only.'};
  if(/^[+-]?\d+\/\d+$/.test(t))return{ok:false,error:'That is a fraction. Enter one whole number, or use the Fraction Simplifier.'};
  if(/^[+-]?\d+(\.\d+)?e[+-]?\d+$/i.test(t))return{ok:false,error:'Scientific notation is not read here. Type all the digits.'};
  return{ok:false,error:'\u201c'+s.slice(0,30)+'\u201d is not a whole number. Use digits only, with an optional + or \u2212 sign.'}}
 var dg=t.replace(/^[+-]/,'').replace(/^0+(?=\d)/,'');
 if(dg.length>19)return{ok:false,error:'This calculator handles numbers up to 10^18 (19 digits). Your number has '+dg.length+' digits.'};
 var v=BigInt(t);if(abs(v)>LIMIT)return{ok:false,error:'This calculator handles numbers up to 10^18 in size. '+groupDigits(String(abs(v)))+' is larger.'};
 return{ok:true,n:v}}
function solve(text){var p=parse(text);if(!p.ok)return p;var n=p.n,a=abs(n);
 if(n===0n)return{ok:true,n:n,zero:true};
 var list=primeList(a),g=group(list),prod=1n;list.forEach(function(x){prod*=x});
 var checks=[];
 checks.push({t:'Product of the prime factors = '+groupDigits(String(a)),ok:prod===a});
 checks.push({t:'Every factor is prime (Miller\u2013Rabin, exact below 3.3 \u00d7 10^24)',ok:list.every(isPrime)});
 checks.push({t:'Factors are in ascending order and each prime is listed once in the table',ok:g.every(function(x,i){return i===0||g[i-1][0]<x[0]})});
 if(a<=BRUTE)checks.push({t:'Independent trial division up to \u221an finds the same factorisation',ok:plain(brute(a))===plain(g)});
 else checks.push({t:'Independent trial division skipped above 10^12 (Miller\u2013Rabin and the product check still run)',ok:true,skip:true});
 var e=0;g.forEach(function(x){e+=x[1]});
 return{ok:true,n:n,a:a,list:list,g:g,prime:g.length===1&&g[0][1]===1,one:a===1n,neg:n<0n,checks:checks,allOk:checks.every(function(c){return c.ok}),count:e}}
return{solve:solve,pe:group,parse:parse,isPrime:isPrime,primeList:primeList,plain:plain,nice:nice,written:written,group:groupDigits,brute:brute}
})();
if(typeof module!=='undefined'&&module.exports)module.exports=PF;
