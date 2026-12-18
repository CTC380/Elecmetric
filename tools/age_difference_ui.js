(function(){
var A=window.ElecAge,$=function(i){return document.getElementById(i)};
var FMT=$('d-fmt'),NA=$('d-na'),NB=$('d-nb'),BA=$('d-da'),BB=$('d-db'),O=$('d-asof'),R=$('d-p29'),MSG=$('d-msg'),OUT=$('d-out'),WORK=$('d-work'),CHK=$('d-check');
var prev=FMT.value,lastText='',DEF={a:'2000-06-15',b:'2002-11-25'};
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function pl(n,w){return n+' '+w+(n===1?'':'s')}
function nf(n){return String(n).replace(/\B(?=(\d{3})+(?!\d))/g,',')}
function fmtC(c){return A.format(c,FMT.value)}
function setDate(el,t){var p=A.parseDate(t,'ymd');el.value=p.ok?fmtC(p):''}
function todayC(){var t=new Date();return{y:t.getFullYear(),m:t.getMonth()+1,d:t.getDate()}}
function parseField(el){var r=A.parseDate(el.value,FMT.value);if(r.ok&&String(r.rest||'').trim()!=='')return{ok:false,error:'Remove the extra text after the date.'};return r}
function row(l,v,n,c){return'<tr'+(c?' class="'+c+'"':'')+'><td>'+l+'</td><td class="r">'+v+(n?'<small>'+n+'</small>':'')+'</td></tr>'}
function ruleName(p){return p==='mar1'?'1 March':'28 February'}
function nm(el,def){var v=String(el.value||'').trim().replace(/\s+/g,' ').slice(0,30);return v||def}
function ageTxt(x){return x.ok?pl(x.years,'year')+', '+pl(x.months,'month')+' and '+pl(x.days,'day'):'not born yet on that date'}
function render(){
  var a=parseField(BA),b=parseField(BB),blank=O.value.trim()==='',o=blank?null:parseField(O),usedToday=false;
  BA.classList.toggle('bad',!a.ok&&BA.value.trim()!=='');BB.classList.toggle('bad',!b.ok&&BB.value.trim()!=='');O.classList.toggle('bad',!blank&&!o.ok);
  function none(m,hint){MSG.textContent=m;MSG.className='msg'+(hint?' hint':'');OUT.innerHTML='';$('d-work-card').hidden=true;$('d-check-card').hidden=true;lastText=''}
  if(BA.value.trim()===''||BB.value.trim()==='')return none('Enter both dates of birth, for example '+A.example(FMT.value)+'.',true);
  if(!a.ok)return none('Person A date of birth: '+a.error);if(!b.ok)return none('Person B date of birth: '+b.error);
  if(blank){o=todayC();usedToday=true}else if(!o.ok)return none('Ages as of: '+o.error);
  var pol=R.value,r=A.ageDifference({a:a,b:b,asOf:o,feb29:pol});
  if(!r.ok)return none(r.error);
  MSG.className='msg'+(usedToday?' hint':'');MSG.textContent=usedToday?'The “ages as of” date is blank, so today ('+A.longDate(o)+') is used.':'';
  var na=nm(NA,'Person A'),nb=nm(NB,'Person B'),g=r.gap,olderN=r.older==='a'?na:nb,youngN=r.older==='a'?nb:na;
  var gapTxt=pl(g.years,'year')+', '+pl(g.months,'month')+' and '+pl(g.days,'day');
  var h='<section class="card res"><div class="big">'+(r.same?'No difference':pl(g.years,'Year')+', '+pl(g.months,'Month')+', '+pl(g.days,'Day'))+'</div>'
   +'<div class="sub">'+(r.same?esc(na)+' and '+esc(nb)+' were born on the same day':esc(olderN)+' is older than '+esc(youngN))+'</div>'
   +(r.same?'':'<div class="trio"><div class="box on"><b>'+g.years+'</b><span class="ns-l">'+(g.years===1?'Year':'Years')+'</span></div><div class="box"><b>'+g.months+'</b><span class="ns-l">'+(g.months===1?'Month':'Months')+'</span></div><div class="box"><b>'+g.days+'</b><span class="ns-l">'+(g.days===1?'Day':'Days')+'</span></div></div>')
   +'<p style="margin:10px 0 6px">'+(r.same?'Both were born on <b>'+esc(A.longDate(g.dobDate))+'</b>.':'<b>'+esc(olderN)+'</b> was born on <b>'+esc(A.longDate(g.dobDate))+'</b> and <b>'+esc(youngN)+'</b> on <b>'+esc(A.longDate(g.asOfDate))+'</b>, so the gap is <b>'+esc(gapTxt)+'</b> ('+nf(r.gapDays)+' days).')+'</p>';
  if(g.dobDate&&((a.m===2&&a.d===29)||(b.m===2&&b.d===29)))h+='<p class="note" style="margin:0 0 6px"><b>29 February birth.</b> In a common year a 29 February birthday is counted on '+ruleName(pol)+'. It can change the months and days of the gap and of each age by a day.</p>';
  h+='</section>';
  h+='<div class="grid2"><section class="card" style="margin:0"><h2 style="margin-top:0">The gap in other units</h2><div class="tw"><table><tbody>'
   +row('Exact gap',esc(gapTxt),'','hi')+row('Total months',nf(g.totalMonths),g.years+' × 12 + '+g.months)+row('Total weeks',nf(r.gapWeeks),'plus '+pl(r.gapWeekRest,'day'))+row('Total days',nf(r.gapDays),'between the two dates of birth','hi')
   +row('Older',r.same?'neither':esc(olderN),r.same?'':esc(A.longDate(g.dobDate)))+'</tbody></table></div></section>'
   +'<section class="card" style="margin:0"><h2 style="margin-top:0">Ages on '+esc(A.longDate(r.asOfDate))+'</h2><div class="tw"><table><tbody>'
   +row(esc(na),r.ageA.ok?esc(ageTxt(r.ageA)):'not born yet',r.ageA.ok?nf(r.ageA.totalDays)+' days':'', 'hi')+row(esc(nb),r.ageB.ok?esc(ageTxt(r.ageB)):'not born yet',r.ageB.ok?nf(r.ageB.totalDays)+' days':'')
   +(r.yearsApart!==null?row('Difference in completed years',r.yearsApart,'the ages in years differ by '+r.yearsApart+(g.years!==r.yearsApart?', the exact gap is '+gapTxt:'')):'')
   +(r.reachDay!==null&&r.reachDay!==undefined?row(esc(youngN)+' reaches '+r.reachAge+' on',esc(A.longDate(A.fromDays(r.reachDay))),'the age of '+esc(olderN)+' on the reference date'):'')
   +'</tbody></table></div></section></div>';
  h+='<section class="card"><div class="act" style="margin-top:0"><button type="button" class="btn2" data-act="copy">Copy result</button><button type="button" class="btn2" data-act="print">Print</button></div><p class="note" id="d-cp" role="status"></p></section>';
  OUT.innerHTML=h;
  WORK.innerHTML='<ol class="steps"><li>Day numbers (days since 1 Jan 1970): '+esc(na)+' '+esc(fmtC(a))+' = '+r.daysA+'; '+esc(nb)+' '+esc(fmtC(b))+' = '+r.daysB+'. Gap in days = |'+r.daysA+' − '+r.daysB+'| = '+nf(r.gapDays)+'.</li>'
   +(r.same?'<li>The two dates are the same, so the gap is zero.</li>':'<li>The exact gap is the age of the older person ('+esc(olderN)+') on the younger person’s date of birth ('+esc(fmtC(g.asOfDate))+'): completed birthdays '+g.years+', then '+g.months+' whole month(s) and '+g.days+' day(s) from the last birthday ('+esc(fmtC(g.lastBirthdayDate))+').</li>')
   +'<li>Ages on '+esc(fmtC(r.asOfDate))+' are found separately for each person from their own birthdays. The difference of the two ages in whole years can be 1 more or 1 less than the exact gap in years, depending on which birthday has passed.</li></ol>';
  CHK.innerHTML='<ul class="ck">'+r.checks.map(function(c){return'<li class="'+(c[1]?'':'no')+'">'+esc(c[0])+'</li>'}).join('')+'</ul>';
  $('d-work-card').hidden=false;$('d-check-card').hidden=false;
  lastText='Age Difference (Elecmetric)\n'+na+': born '+A.longDate(a)+'\n'+nb+': born '+A.longDate(b)+'\n'+(r.same?'Same date of birth':olderN+' is older by '+gapTxt+' ('+r.gapDays+' days)')+'\nAges on '+A.longDate(r.asOfDate)+': '+na+' '+ageTxt(r.ageA)+'; '+nb+' '+ageTxt(r.ageB)+(a.m===2&&a.d===29||b.m===2&&b.d===29?'\n29 February rule: '+ruleName(pol)+' in a common year':'');
}
function convert(old,nw){[BA,BB,O].forEach(function(el){var p=A.parseDate(el.value,old);if(p.ok&&!String(p.rest||'').trim())el.value=A.format(p,nw)})}
FMT.addEventListener('change',function(){convert(prev,FMT.value);prev=FMT.value;render()});
[NA,NB,BA,BB,O].forEach(function(el){el.addEventListener('input',render)});R.addEventListener('change',render);
document.addEventListener('click',function(ev){
  var b=ev.target.closest('button');if(!b)return;
  if(b.dataset.a){setDate(BA,b.dataset.a);setDate(BB,b.dataset.b);if(b.dataset.o)setDate(O,b.dataset.o);else{var t=todayC();setDate(O,t.y+'-'+t.m+'-'+t.d)}R.value=b.dataset.p||'feb28';render();return}
  if(b.dataset.today){var t2=todayC();setDate($(b.dataset.today),t2.y+'-'+t2.m+'-'+t2.d);render();return}
  if(b.dataset.pick){var inp=document.querySelector('input[type=date][data-for="'+b.dataset.pick+'"]');if(inp){var cur=A.parseDate($(b.dataset.pick).value,FMT.value);if(cur.ok)inp.value=A.format(cur,'ymd');if(inp.showPicker){try{inp.showPicker()}catch(e){inp.focus()}}else inp.focus()}return}
  var a=b.dataset.act;if(!a)return;
  if(a==='reset'){NA.value='';NB.value='';setDate(BA,DEF.a);setDate(BB,DEF.b);var t3=todayC();setDate(O,t3.y+'-'+t3.m+'-'+t3.d);R.value='feb28';render()}
  else if(a==='clear'){NA.value='';NB.value='';BA.value='';BB.value='';O.value='';R.value='feb28';render();BA.focus()}
  else if(a==='swap'){var x=BA.value,y=NA.value;BA.value=BB.value;BB.value=x;NA.value=NB.value;NB.value=y;render()}
  else if(a==='print'){window.print()}
  else if(a==='copy'){var cp=$('d-cp');function done(m){if(cp)cp.textContent=m}
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(lastText).then(function(){done('Copied.')},function(){done('Copy was blocked. Select the result and copy it manually.')});else done('Copy is not available in this browser.')}
});
document.addEventListener('change',function(ev){var t=ev.target;if(t.type==='date'&&t.dataset.for){setDate($(t.dataset.for),t.value);render()}});
setDate(BA,DEF.a);setDate(BB,DEF.b);(function(){var t=todayC();setDate(O,t.y+'-'+t.m+'-'+t.d)})();render();
})();
