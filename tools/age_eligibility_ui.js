(function(){
var A=window.ElecAge,$=function(i){return document.getElementById(i)};
var FMT=$('e-fmt'),B=$('e-dob'),O=$('e-cut'),MN=$('e-min'),MX=$('e-max'),RU=$('e-rule'),RL=$('e-rel'),R=$('e-p29'),LB=$('e-label'),MSG=$('e-msg'),OUT=$('e-out'),WORK=$('e-work'),CHK=$('e-check');
var prev=FMT.value,lastText='',DEF_B='2000-06-15',DEF_O='2026-01-01';
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function pl(n,w){return n+' '+w+(n===1?'':'s')}
function nf(n){return String(n).replace(/\B(?=(\d{3})+(?!\d))/g,',')}
function fmtC(c){return A.format(c,FMT.value)}
function setDate(el,t){var p=A.parseDate(t,'ymd');el.value=p.ok?fmtC(p):''}
function todayC(){var t=new Date();return{y:t.getFullYear(),m:t.getMonth()+1,d:t.getDate()}}
function parseField(el){var r=A.parseDate(el.value,FMT.value);if(r.ok&&String(r.rest||'').trim()!=='')return{ok:false,error:'Remove the extra text after the date.'};return r}
function row(l,v,n,c){return'<tr'+(c?' class="'+c+'"':'')+'><td>'+l+'</td><td class="r">'+v+(n?'<small>'+n+'</small>':'')+'</td></tr>'}
function ruleName(p){return p==='mar1'?'1 March':'28 February'}
function intField(el,name){var t=el.value.trim();if(t==='')return{v:null};if(!/^\d{1,3}$/.test(t))return{err:name+': enter a whole number of years.'};return{v:parseInt(t,10)}}
function dayD(z){return A.longDate(A.fromDays(z))}
function render(){
  var a=parseField(B),o=parseField(O);
  B.classList.toggle('bad',!a.ok&&B.value.trim()!=='');O.classList.toggle('bad',!o.ok&&O.value.trim()!=='');
  function none(m,hint){MSG.textContent=m;MSG.className='msg'+(hint?' hint':'');OUT.innerHTML='';$('e-work-card').hidden=true;$('e-check-card').hidden=true;lastText=''}
  if(B.value.trim()===''||O.value.trim()==='')return none('Enter the date of birth and the cut-off date (age as on), for example '+A.example(FMT.value)+'.',true);
  if(!a.ok)return none('Date of birth: '+a.error);if(!o.ok)return none('Cut-off date: '+o.error);
  var mn=intField(MN,'Minimum age'),mx=intField(MX,'Maximum age'),rl=intField(RL,'Relaxation');
  if(mn.err)return none(mn.err);if(mx.err)return none(mx.err);if(rl.err)return none(rl.err);
  if(mn.v===null&&mx.v===null)return none('Enter a minimum age, a maximum age, or both.',true);
  var rule=RU.value,pol=R.value,r=A.eligibility({dob:a,cutoff:o,min:mn.v,max:mx.v,rule:rule,relax:rl.v||0,feb29:pol});
  if(!r.ok)return none(r.error);
  MSG.className='msg';MSG.textContent='';
  var label=LB.value.trim().replace(/\s+/g,' ').slice(0,60),cutL=A.longDate(r.cutDate||o),ag=r.age;
  var reqParts=[];
  if(r.min!==null)reqParts.push('at least '+pl(r.min,'year')+' old (completed)');
  if(r.max!==null){var lim=rule==='upto'?r.max+r.relax:r.max+r.relax;reqParts.push(rule==='upto'?'up to '+pl(lim,'year')+' old, with any months and days':'not completed '+pl(lim,'year'))}
  var req=reqParts.join(' and ');
  var verdict={eligible:'Eligible',tooYoung:'Not eligible: too young',overAge:'Not eligible: over the age limit',notBorn:'Not eligible: not born on the cut-off date'}[r.reason];
  var h='<section class="card res" style="border-left-color:'+(r.eligible?'var(--ok)':'var(--err)')+'"><div class="big" style="color:'+(r.eligible?'var(--ok)':'var(--err)')+'">'+verdict+'</div>'
   +'<div class="sub">'+(label?esc(label)+' · ':'')+'age as on '+esc(cutL)+'</div>'
   +(ag?'<p style="margin:10px 0 6px">Born <b>'+esc(A.longDate(a))+'</b>. On <b>'+esc(cutL)+'</b> the age is <b>'+esc(pl(ag.years,'year')+', '+pl(ag.months,'month')+' and '+pl(ag.days,'day'))+'</b>.</p>':'<p style="margin:10px 0 6px">Born <b>'+esc(A.longDate(a))+'</b>, after the cut-off date.</p>')
   +'<p style="margin:0 0 6px">The rule entered: the person must be <b>'+esc(req)+'</b> on the cut-off date'+(r.relax>0?' (including a relaxation of '+pl(r.relax,'year')+')':'')+'.</p>'
   +(r.otherRuleEligible!==undefined&&r.otherRuleEligible!==r.eligible?'<p class="note" style="margin:0 0 6px"><b>The wording matters here.</b> With the other maximum-age wording (“'+(r.otherRule==='upto'?'may be up to '+pl(r.max+r.relax,'year')+' old':'must not have completed '+pl(r.max+r.relax,'year'))+'”) this person would be <b>'+(r.otherRuleEligible?'eligible':'not eligible')+'</b>. Check how the official notice words the limit.</p>':'')
   +'</section>';
  var rng=r.rangeEmpty?row('Eligible dates of birth','none','no date of birth satisfies these limits','hi'):row('Eligible dates of birth',(r.openFrom?'any date up to ':'born on or after '+esc(fmtC(A.fromDays(r.dobFrom)))+' and on or before ')+(r.dobTo===null?'':esc(fmtC(A.fromDays(r.dobTo)))),esc(r.openFrom?'':A.WN[A.weekday(r.dobFrom)]+' to '+A.WN[A.weekday(r.dobTo)]),'hi');
  var base=(r.relax>0&&r.baseDobFrom!==undefined&&r.baseDobFrom!==null)?row('Without the relaxation','born on or after '+esc(fmtC(A.fromDays(r.baseDobFrom))),''):'';
  var win=r.windowEmpty?row('Eligible cut-off dates for this person','none','the minimum age is reached only after the limit'):row('Eligible cut-off dates for this person',(r.firstEligibleCutoff===r.dob?'from birth':'from '+esc(fmtC(A.fromDays(r.firstEligibleCutoff))))+(r.lastEligibleCutoff===null?' with no upper limit':' to '+esc(fmtC(A.fromDays(r.lastEligibleCutoff)))),r.min!==null?'minimum age reached on '+esc(A.longDate(A.fromDays(r.firstEligibleCutoff))):'');
  var marg='';
  if(r.min!==null&&r.firstEligibleCutoff!==null&&!r.notBorn){var dm=r.cut-r.firstEligibleCutoff;marg+=row('Minimum age '+r.min+' reached',esc(fmtC(A.fromDays(r.firstEligibleCutoff))),dm>=0?nf(dm)+' day(s) before the cut-off date':nf(-dm)+' day(s) after the cut-off date')}
  if(r.overAgeFrom!==null&&!r.notBorn){var dd=r.overAgeFrom-r.cut;marg+=row('Over the limit from',esc(fmtC(A.fromDays(r.overAgeFrom))),dd>0?'in '+nf(dd)+' day(s) after the cut-off date':nf(-dd)+' day(s) before the cut-off date (on the day the person completes '+r.U+' years)')}
  h+='<div class="grid2"><section class="card" style="margin:0"><h2 style="margin-top:0">This person</h2><div class="tw"><table><tbody>'
   +row('Age on the cut-off date',ag?esc(pl(ag.years,'year')+', '+pl(ag.months,'month')+', '+pl(ag.days,'day')):'not born','')
   +row('Completed years',r.notBorn?'–':r.years,'','hi')
   +row('Minimum age'+(r.min===null?'':' ('+r.min+')'),r.min===null?'no minimum':(r.minOk?'met':'not met'))
   +row('Maximum age'+(r.max===null?'':' ('+r.max+(r.relax?' + '+r.relax:'')+')'),r.max===null?'no maximum':(r.maxOk?'within the limit':'over the limit'))
   +marg+'</tbody></table></div></section>'
   +'<section class="card" style="margin:0"><h2 style="margin-top:0">What the limits allow</h2><div class="tw"><table><tbody>'+rng+base+win+'</tbody></table></div></section></div>';
  h+='<section class="card"><p class="note" style="margin:0 0 8px"><b>Check the official notice.</b> This page applies only the limits typed above to the exact age. It does not know any notification, and the cut-off date, wording of the limits and relaxations are decided by the notice.</p><div class="act" style="margin-top:0"><button type="button" class="btn2" data-act="copy">Copy result</button><button type="button" class="btn2" data-act="print">Print</button></div><p class="note" id="e-cp" role="status"></p></section>';
  OUT.innerHTML=h;
  WORK.innerHTML='<ol class="steps"><li>Age on the cut-off date: '+(ag?esc(pl(ag.years,'year')+', '+pl(ag.months,'month')+' and '+pl(ag.days,'day')):'not yet born')+' ('+(r.notBorn?'0':r.years)+' completed year(s)).</li>'
   +'<li>Minimum: '+(r.min===null?'no minimum was entered.':'completed years '+(r.notBorn?'–':r.years)+' ≥ '+r.min+' is '+(r.minOk?'true':'false')+'.')+'</li>'
   +'<li>Maximum: '+(r.max===null?'no maximum was entered.':(rule==='upto'?'“up to '+r.max+'”'+(r.relax?' + '+r.relax+' relaxation':'')+' means the person must not have completed '+r.U+' years, so completed years '+(r.notBorn?'–':r.years)+' < '+r.U+' is '+(r.maxOk?'true':'false')+'.':'“not completed '+r.max+'”'+(r.relax?' + '+r.relax+' relaxation':'')+' means completed years '+(r.notBorn?'–':r.years)+' < '+r.U+' is '+(r.maxOk?'true':'false')+'.'))+'</li>'
   +'<li>The allowed dates of birth come from the same rule: the earliest allowed date of birth is the first day on which the person has not completed '+(r.U===null?'any limit':r.U+' years')+' on the cut-off date'+(r.min!==null&&r.min>0?', and the latest is the last day on which '+r.min+' years are completed':'')+'.</li>'
   +(r.leapDob===undefined&&((a.m===2&&a.d===29))?'<li>29 February birth: the birthday in a common year is counted on '+ruleName(pol)+'.</li>':'')+'</ol>';
  CHK.innerHTML='<ul class="ck">'+r.checks.map(function(c){return'<li class="'+(c[1]?'':'no')+'">'+esc(c[0])+'</li>'}).join('')+'</ul>';
  $('e-work-card').hidden=false;$('e-check-card').hidden=false;
  lastText='Age Eligibility (Elecmetric)\n'+(label?label+'\n':'')+'Born: '+A.longDate(a)+'\nCut-off date: '+cutL+'\nAge on the cut-off date: '+(ag?pl(ag.years,'year')+', '+pl(ag.months,'month')+', '+pl(ag.days,'day'):'not born')+'\nRule entered: '+req+(r.relax?' (+'+pl(r.relax,'year')+' relaxation)':'')+'\nResult: '+verdict+(r.rangeEmpty?'':'\nEligible dates of birth: '+(r.openFrom?'up to ':'from '+fmtC(A.fromDays(r.dobFrom))+' to ')+(r.dobTo===null?'':fmtC(A.fromDays(r.dobTo))))+'\nCheck the official notice: this applies only the limits entered.';
}
function convert(old,nw){[B,O].forEach(function(el){var p=A.parseDate(el.value,old);if(p.ok&&!String(p.rest||'').trim())el.value=A.format(p,nw)})}
FMT.addEventListener('change',function(){convert(prev,FMT.value);prev=FMT.value;render()});
[B,O,MN,MX,RL,LB].forEach(function(el){el.addEventListener('input',render)});[R,RU].forEach(function(el){el.addEventListener('change',render)});
document.addEventListener('click',function(ev){
  var b=ev.target.closest('button');if(!b)return;
  if(b.dataset.rel!==undefined){RL.value=b.dataset.rel;render();return}
  if(b.dataset.s){setDate(B,b.dataset.s);setDate(O,b.dataset.c);MN.value=b.dataset.mn;MX.value=b.dataset.mx;RU.value=b.dataset.r;RL.value=b.dataset.l||'0';R.value=b.dataset.p||'feb28';render();return}
  if(b.dataset.today){var t=todayC();setDate($(b.dataset.today),t.y+'-'+t.m+'-'+t.d);render();return}
  if(b.dataset.pick){var inp=document.querySelector('input[type=date][data-for="'+b.dataset.pick+'"]');if(inp){var cur=A.parseDate($(b.dataset.pick).value,FMT.value);if(cur.ok)inp.value=A.format(cur,'ymd');if(inp.showPicker){try{inp.showPicker()}catch(e){inp.focus()}}else inp.focus()}return}
  var a=b.dataset.act;if(!a)return;
  if(a==='reset'){setDate(B,DEF_B);setDate(O,DEF_O);MN.value='18';MX.value='27';RU.value='under';RL.value='0';R.value='feb28';LB.value='';render()}
  else if(a==='clear'){B.value='';O.value='';MN.value='';MX.value='';RL.value='0';LB.value='';R.value='feb28';render();B.focus()}
  else if(a==='print'){window.print()}
  else if(a==='copy'){var cp=$('e-cp');function done(m){if(cp)cp.textContent=m}
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(lastText).then(function(){done('Copied.')},function(){done('Copy was blocked. Select the result and copy it manually.')});else done('Copy is not available in this browser.')}
});
document.addEventListener('change',function(ev){var t=ev.target;if(t.type==='date'&&t.dataset.for){setDate($(t.dataset.for),t.value);render()}});
setDate(B,DEF_B);setDate(O,DEF_O);render();
})();
