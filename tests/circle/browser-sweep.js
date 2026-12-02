/* Optional browser test (needs Playwright). Selects every option of every dropdown on the seven pages and fails on script errors or NaN/undefined text.
   Run from the package root: node tests/browser-sweep.js */
const {chromium}=require('playwright');
let total=0;
(async()=>{const b=await chromium.launch();
for(const m of ['arc-length-sector-calculator','chord-circular-segment-calculator','annulus-calculator','tangent-secant-calculator','circle-equation-calculator','pcd-bolt-circle-calculator','engineering-circular-geometry-calculator']){
 const p=await b.newPage();const e=new Set();p.on('pageerror',x=>e.add(x.message));
 await p.goto('file://'+process.cwd()+'/calculators/'+m+'/index.html');await p.waitForTimeout(300);
 let n=0,bad=0;
 const ids=await p.$$eval('form select',s=>[...new Set(s.map(x=>x.id).filter(Boolean))]);
 for(const id of ids){
  const vals=await p.$$eval('#'+id+' option',o=>o.map(x=>x.value));
  for(const v of vals){await p.selectOption('#'+id,v,{timeout:2000}).catch(()=>{});await p.waitForTimeout(40);n++;
   const t=(await p.innerText('body')).replace(/slope is undefined/g,'');if(/NaN|\[object|undefined/.test(t))bad++}}
 total+=e.size+bad;console.log(m.padEnd(42),'selects',ids.length,'selections',n,'bad text',bad,'errors',e.size?[...e]:'none');await p.close()}
await b.close();console.log(total?total+' PROBLEMS':'browser-sweep: no errors');process.exit(total?1:0)})();
