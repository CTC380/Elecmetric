#!/usr/bin/env node
/* Applies the Elecmetric calculator layout standard to every calculators/<slug>/index.html.
   Run it LAST, after every page generator and after heading_standard.js: node tools/layout_standard.js
   Many calculator pages are written by their own scripts from older shells, so they drifted: a big hero header with
   three links, a 36px title, 40px inputs that are tiny on phones, and pages that scroll sideways on a phone.
   This pass gives all of them the header and sizing of the standard calculator template:
     1. one sticky compact header with the same six links (the old three-link header is replaced);
     2. one title size (28px, 24px on phones), no gold underline, one content width (1120px);
     3. touch-friendly controls (44px inputs, 16px text so iOS does not zoom) on phones and touch screens;
     4. guards against sideways scrolling (long words wrap, wide tables, pre blocks and keypads scroll inside themselves).
   Idempotent: the style block carries an id and is replaced, not duplicated. Redirect stubs are skipped. */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const DIR = path.join(ROOT, 'calculators');

const HEADER = '<header><div class="w"><a class="brand" href="../../"><img src="../../logo.png" alt="Elecmetric" width="160" height="40"></a><button type="button" class="mnav" aria-expanded="false" aria-controls="gnav">Menu</button><nav id="gnav" aria-label="Site"><a href="../">Calculators</a><a href="../all-tools/">All Tools</a><a href="../../converters/index.html">Conversion Centre</a><a href="../../pages/index.html">Conversions</a><a href="../../technical-library/">Technical Library</a><a href="../../index.html#verification">How it is verified</a></nav></div></header>';

const CSS = [
  /* header: same as the standard calculator template */
  'header{position:sticky;top:0;z-index:30;background:var(--navy);background-image:none}',
  'header .w{max-width:1120px;flex-wrap:nowrap;gap:16px;padding-block:8px}',
  'header .brand{flex:0 0 auto}',
  'header .w>a.brand img{height:30px;width:auto}',
  'header nav{display:flex;gap:2px;overflow-x:auto;white-space:nowrap;scrollbar-width:none;min-width:0}',
  'header nav::-webkit-scrollbar{display:none}',
  'header nav a{margin-left:0;padding:8px 11px;border-radius:8px;opacity:.92;font:500 13px var(--body);text-transform:none;letter-spacing:0;color:#DCE5F5}',
  'header nav a:hover,header nav a:focus-visible{background:rgba(255,255,255,.14);opacity:1;outline:none}',
  /* page body */
  'main.w{max-width:1120px;padding-top:18px;padding-bottom:56px;overflow-wrap:anywhere}',
  'main.w>h1,main.w h1:first-of-type{font-size:28px;line-height:1.15;margin:0 0 6px}',
  'main.w h1::after{display:none}',
  'main.w .lede{max-width:70ch;margin:0 0 12px}',
  'main.w pre,main.w .tw,main.w .tbl{max-width:100%;overflow-x:auto}',
  'main.w table{max-width:100%}',
  'main.w img,main.w svg,main.w canvas{max-width:100%;height:auto}',
  'main.w input,main.w select,main.w textarea{max-width:100%;box-sizing:border-box}',
  /* phones and touch screens: 44px targets everywhere (inputs, buttons, chips, header links) */
  '@media (max-width:640px),(pointer:coarse){main.w input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]),main.w select{min-height:44px;font-size:16px}main.w table input,main.w table select{min-height:36px}body :is(button,.btn,.btn2,.chipb):not(table *){min-height:44px!important}body .btn2{padding:8px 14px!important}body .chipb{padding-block:8px!important}header nav a{min-height:44px;display:inline-flex;align-items:center}}',
  /* header menu button: only on phones */
  '.mnav{display:none}',
  '@media (max-width:640px){main.w{padding-top:12px;padding-bottom:40px}main.w>h1,main.w h1:first-of-type{font-size:24px}header{position:relative}.crumbs ol{flex-wrap:nowrap;overflow-x:auto;white-space:nowrap;scrollbar-width:none}.crumbs ol::-webkit-scrollbar{display:none}header .w{flex-wrap:wrap;justify-content:space-between;align-items:center;gap:0 8px;padding-block:6px}.mnav{display:inline-flex;align-items:center;min-height:44px;padding:0 16px;border:1px solid rgba(255,255,255,.4);border-radius:8px;background:transparent;color:#fff;font:600 14px var(--body);cursor:pointer}header nav{display:none;flex:1 1 100%;flex-direction:column;overflow:visible;white-space:normal;padding:6px 0 10px}header nav.open{display:flex}header nav a{padding:0 12px;font-size:15px}main.w .lede.clamp{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}main.w .lm{display:inline-flex;align-items:center;min-height:44px;margin:0 0 8px;padding:0 4px;border:0;background:none;color:var(--link,#0B5FD0);font:600 14px var(--body);text-decoration:underline;cursor:pointer}}',
  '@media (min-width:641px){.lm{display:none}}',
  /* standard action row (Reset, Copy result, Print) added to calculators that lack them */
  '.eact{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}.eact button{min-height:40px;padding:8px 16px;border:1px solid var(--line,#C9D6E8);border-radius:8px;background:var(--surface,#fff);color:var(--ink,#0F2A4A);font:600 14px var(--body);cursor:pointer}.eact button:hover,.eact button:focus-visible{border-color:var(--navy,#0B3A75);outline:none}@media print{.eact,.lm,.mnav{display:none}}'
].join('');
const BLOCK = '<style id="layout-standard">' + CSS + '</style>';
const JS = '<script id="layout-standard-js">' + '(function(){try{var $=function(q,r){return(r||document).querySelector(q)},$$=function(q,r){return[].slice.call((r||document).querySelectorAll(q))};var b=$(\'header .mnav\'),n=document.getElementById(\'gnav\');if(b&&n)b.addEventListener(\'click\',function(){var o=n.classList.toggle(\'open\');b.setAttribute(\'aria-expanded\',o?\'true\':\'false\');b.textContent=o?\'Close\':\'Menu\'});var l=$(\'main .lede\');if(l&&l.textContent.length>220){l.classList.add(\'clamp\');var t=document.createElement(\'button\');t.type=\'button\';t.className=\'lm\';t.textContent=\'Read more\';t.setAttribute(\'aria-expanded\',\'false\');t.addEventListener(\'click\',function(){var c=l.classList.toggle(\'clamp\');t.textContent=c?\'Read more\':\'Show less\';t.setAttribute(\'aria-expanded\',c?\'false\':\'true\')});l.parentNode.insertBefore(t,l.nextSibling)}function lab(){$$(\'main input:not([type=hidden]),main select,main textarea\').forEach(function(e){if(e.getAttribute(\'aria-label\')||e.getAttribute(\'aria-labelledby\')||e.title||e.closest(\'label\')||(e.id&&$(\'label[for="\'+e.id.replace(/"/g,\'\')+\'"]\')))return;var t=\'\',td=e.closest(\'td,th\');if(td){var tr=td.parentElement,i=[].indexOf.call(tr.children,td),tb=td.closest(\'table\'),th=tb&&tb.querySelectorAll(\'thead th\')[i],f=tr.children[0];t=((f&&f!==td?f.textContent.trim():\'\')+\' \'+(th?th.textContent.trim():\'\')).trim()}if(!t){var p=e.previousElementSibling;if(p&&p.textContent.trim()&&p.textContent.trim().length<60&&!p.querySelector(\'input,select\'))t=p.textContent.trim()}if(!t)t=e.placeholder||\'\';if(!t&&e.parentElement){var c=e.parentElement.cloneNode(true);$$(\'input,select,textarea,button,svg,script\',c).forEach(function(x){x.remove()});t=c.textContent.trim().slice(0,60)}e.setAttribute(\'aria-label\',(t||\'Input value\').replace(/\\s+/g,\' \'))})}function svgfloor(){if(window.innerWidth>640)return;$$(\'main svg[viewBox]\').forEach(function(s){var vb=s.viewBox&&s.viewBox.baseVal;if(!vb||!vb.width)return;var k=s.getBoundingClientRect().width/vb.width;if(!k)return;$$(\'text\',s).forEach(function(x){var f=parseFloat(getComputedStyle(x).fontSize)*(x.__k?1:1);if(!x.__base)x.__base=f;var r=x.__base*k;x.style.fontSize=(r<12?12/k:x.__base)+\'px\'})})}function acts(){if($(\'.eact\'))return;var m=$(\'main\');if(!m)return;var all=$$(\'input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=range]),select,textarea\',m).filter(function(e){return e.offsetParent!==null&&e.type!==\'search\'&&!/search/i.test(e.placeholder||\'\')});if(all.length<2)return;var box=all[0].closest(\'form\')||all[0].closest(\'section.card,.card,section\')||all[0].parentElement;var txt=$$(\'button,a.btn\',m).map(function(x){return x.textContent.trim().toLowerCase()}).join(\'|\');var need={reset:!/(^|\\|)(reset|clear)/.test(txt),copy:!/copy/.test(txt),print:!/print|report|download/.test(txt)};if(!need.reset&&!need.copy&&!need.print)return;var bar=document.createElement(\'div\');bar.className=\'eact\';bar.setAttribute(\'role\',\'group\');bar.setAttribute(\'aria-label\',\'Calculator actions\');function add(label,fn){var x=document.createElement(\'button\');x.type=\'button\';x.textContent=label;x.addEventListener(\'click\',function(){fn(x)});bar.appendChild(x)}var inner=$$(\'input,select,textarea\',box).filter(function(e){return e.type!==\'hidden\'}),snap=inner.map(function(e){return[e,e.value,e.checked]});if(need.reset)add(\'Reset values\',function(){snap.forEach(function(a){var e=a[0];if(e.type===\'checkbox\'||e.type===\'radio\')e.checked=a[2];else e.value=a[1];[\'input\',\'change\'].forEach(function(v){e.dispatchEvent(new Event(v,{bubbles:true}))})})});if(need.copy)add(\'Copy result\',function(x){var r=$$(\'[aria-live]:not(.sr-only),output\',m).filter(function(e){return e.innerText&&e.innerText.trim().length>0}).sort(function(a,b){return b.innerText.length-a.innerText.length})[0];if(!r)return;var s=r.innerText.trim(),done=function(){var o=x.textContent;x.textContent=\'Copied\';setTimeout(function(){x.textContent=o},1500)};if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(s).then(done,function(){});else{var ta=document.createElement(\'textarea\');ta.value=s;document.body.appendChild(ta);ta.select();try{document.execCommand(\'copy\');done()}catch(e){}ta.remove()}});if(need.print)add(\'Print\',function(){window.print()});box.parentNode.insertBefore(bar,box.nextSibling)}function go(){lab();svgfloor();acts()}if(document.readyState===\'complete\')setTimeout(go,300);else window.addEventListener(\'load\',function(){setTimeout(go,300)});var mo=window.MutationObserver&&new MutationObserver(function(){clearTimeout(go.t);go.t=setTimeout(function(){lab();svgfloor()},200)});if(mo)mo.observe($(\'main\')||document.body,{childList:true,subtree:true});window.addEventListener(\'resize\',function(){clearTimeout(go.r);go.r=setTimeout(svgfloor,150)});}catch(e){}})();' + '</script>';

function standardise(s) {
  if (/data-redirect=/.test(s)) return s;
  if (s.indexOf('<a class="brand" href="../../">') < 0) return s; /* only pages two levels deep (calculators/<slug>/); the hub calculators/index.html has its own header */
  s = s.replace(/<style id="layout-standard">[\s\S]*?<\/style>/, '');
  s = s.replace(/<script id="layout-standard-js">[\s\S]*?<\/script>/, '');
  /* an older hand-written breadcrumb line beside the standard one shows the trail twice */
  if (/<nav class="crumbs"/.test(s)) s = s.replace(/<div class="crumb">[\s\S]*?<\/div>/, '');
  s = s.replace(/<header[\s>][\s\S]*?<\/header>/, HEADER);
  s = require('./build_nav.js').inject(s); /* the shared header and footer (tools/build_nav.js) replace the old ones */
  s = s.replace('</head>', BLOCK + '</head>');
  const i = s.lastIndexOf('</body>');
  return i < 0 ? s : s.slice(0, i) + JS + s.slice(i);
}
function run() {
  let files = 0, changed = 0;
  for (const d of fs.readdirSync(DIR)) {
    const p = path.join(DIR, d, 'index.html');
    if (!fs.existsSync(p)) continue;
    const s = fs.readFileSync(p, 'utf8'); files++;
    const out = standardise(s);
    if (out !== s) { fs.writeFileSync(p, out); changed++; }
  }
  console.log('layout standard: ' + changed + ' of ' + files + ' pages changed');
}
if (require.main === module) run();
module.exports = { run, standardise, HEADER, CSS };
