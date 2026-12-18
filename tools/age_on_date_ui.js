(function(){
var A=window.ElecAge,$=function(i){return document.getElementById(i)};
var FMT=$('o-fmt'),B=$('o-dob'),O=$('o-ref'),R=$('o-p29'),PUR=$('o-purpose'),QD=$('o-qd'),QY=$('o-qy'),TG=$('o-target'),LST=$('o-list'),MSG=$('o-msg'),OUT=$('o-out'),WORK=$('o-work'),CHK=$('o-check');
var prev=FMT.value,lastText='',DEF_B='2000-06-15',DEF_O='2026-01-01';
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function pl(n,w){return n+' '+w+(n===1?'':'s')}
function nf(n){return String(n).replace(/\B(?=(\d{3})+(?!\d))/g,',')}
function ord(n){return n+(n%100>=11&&n%100<=13?'th':n%10===1?'st':n%10===2?'nd':n%10===3?'rd':'th')}
function fmtC(c){return A.format(c,FMT.value)}
function setDate(el,t){var p=A.parseDate(t,'ymd');el.value=p.ok?fmtC(p):''}
function todayC(){var t=new Date();return{y:t.getFullYear(),m:t.getMonth()+1,d:t.getDate()}}
function parseField(el){var r=A.parseDate(el.value,FMT.value);if(r.ok&&String(r.rest||'').trim()!=='')return{ok:false,error:'Remove the extra text after the date.'};return r}
function row(l,v,n,c){return'<tr'+(c?' class="'+c+'"':'')+'><td>'+l+'</td><td class="r">'+v+(n?'<small>'+n+'</small>':'')+'</td></tr>'}
function ruleName(p){return p==='mar1'?'1 March':'28 February'}
function ageText(r){return pl(r.years,'year')+', '+pl(r.months,'month')+' and '+pl(r.days,'day')}
function render(){
  var a=parseField(B),o=parseField(O),T=todayC(),tz=A.toDays(T.y,T.m,T.d);
  B.classList.toggle('bad',!a.ok&&B.value.trim()!=='');O.classList.toggle('bad',!o.ok&&O.value.trim()!=='');
  function none(m,hint){MSG.textContent=m;MSG.className='msg'+(hint?' hint':'');OUT.innerHTML='';$('o-work-card').hidden=true;$('o-check-card').hidden=true;lastText=''}
  if(B.value.trim()===''||O.value.trim()==='')return none('Enter the date of birth and the date to calculate the age on, for example '+A.example(FMT.value)+'.',true);
  if(!a.ok)return none('Date of birth: '+a.error);if(!o.ok)return none('Age on: '+o.error);
  var pol=R.value,r=A.age({dob:a,asOf:o,feb29:pol});
  if(!r.ok)return none(r.error.replace('“age as of” date','reference date'));
  var tg=TG.value.trim(),tn=tg===''?null:Number(tg),tgBad=tg!==''&&!(/^\d{1,3}$/.test(tg));
  var lst=A.parseDateList(LST.value,FMT.value);
  MSG.className='msg';MSG.textContent=tgBad?'Target age: enter a whole number from 0 to 150.':(lst.errors.length?'Comparison lines not used: '+lst.errors.join(' · '):'');
  var purpose=PUR.value||'Age on the date',dL=A.longDate(r.asOfDate),diff=r.asOf-tz;
  var when=diff===0?'That date is today.':diff>0?'That date is '+nf(diff)+' day'+(diff===1?'':'s')+' in the future, so this is the age the person will be.':'That date was '+nf(-diff)+' day'+(diff===-1?'':'s')+' ago.';
  var h='<section class="card res"><div class="big">'+pl(r.years,'Year')+', '+pl(r.months,'Month')+', '+pl(r.days,'Day')+'</div>'
   +'<div class="sub">'+esc(purpose)+': '+esc(dL)+'</div>'
   +'<div class="trio"><div class="box on"><b>'+r.years+'</b><span class="ns-l">'+(r.years===1?'Year':'Years')+'</span></div><div class="box"><b>'+r.months+'</b><span class="ns-l">'+(r.months===1?'Month':'Months')+'</span></div><div class="box"><b>'+r.days+'</b><span class="ns-l">'+(r.days===1?'Day':'Days')+'</span></div></div>'
   +'<p style="margin:10px 0 6px">Born <b>'+esc(A.longDate(r.dobDate))+'</b>. On <b>'+esc(dL)+'</b> the age is <b>'+esc(ageText(r))+'</b>.</p>'
   +'<p class="note" style="margin:0 0 6px">'+when+'</p>'
   +(r.birthdayToday?'<p class="flagok" style="margin:0 0 6px"><b>That date is a birthday.</b> The age has just become '+pl(r.years,'year')+'.</p>':'');
  if(r.leapDob){var alt=A.age({dob:a,asOf:o,feb29:pol==='mar1'?'feb28':'mar1'}),same=alt.years===r.years&&alt.months===r.months&&alt.days===r.days;
    h+='<p class="note" style="margin:0 0 6px"><b>29 February birth.</b> In a common year the birthday is counted on '+ruleName(pol)+'. '+(same?'On this date the other rule gives the same age.':'With the other rule ('+ruleName(pol==='mar1'?'feb28':'mar1')+') the age on this date would be '+esc(ageText(alt))+'.')+'</p>'}
  h+='</section>';
  var ms='';
  if(tn!==null&&!tgBad&&tn<=150){var z=A.reachDate(a,tn,pol);
    if(z===null)ms=row('Reaches age '+tn,'beyond year 9999');
    else{var rel=z-r.asOf,txt=rel===0?'on the reference date itself':rel<0?'reached '+nf(-rel)+' day'+(rel===-1?'':'s')+' before the reference date':'reached '+nf(rel)+' day'+(rel===1?'':'s')+' after the reference date';
      ms=row('Completes '+tn+' years on',esc(A.longDate(A.fromDays(z))),txt,'hi')+row('Has the person reached '+tn+'?',rel<=0?'Yes':'Not yet',rel<=0?'age is '+tn+' or more on the reference date':'age is under '+tn+' on the reference date')}}
  h+='<div class="grid2"><section class="card" style="margin:0"><h2 style="margin-top:0">Age on that date</h2><div class="tw"><table><tbody>'
   +row('Years',r.years,'completed birthdays','hi')+row('Total completed months',nf(r.totalMonths),r.years+' × 12 + '+r.months)
   +row('Total weeks',nf(r.weeks),'plus '+pl(r.weekRest,'day'))+row('Total days',nf(r.totalDays),'from the date of birth to that date','hi')
   +row('Weekday of that date',esc(A.WN[r.asOfWeekday]))+'</tbody></table></div></section>'
   +'<section class="card" style="margin:0"><h2 style="margin-top:0">Birthdays around that date</h2><div class="tw"><table><tbody>'
   +row('Last birthday',r.years===0?'none yet':esc(A.longDate(r.lastBirthdayDate)),r.years===0?'the first birthday is still to come':'the '+ord(r.years)+' birthday')
   +row('Next birthday',esc(A.longDate(r.nextBirthdayDate)),r.daysToNext===0?'on that date':nf(r.daysToNext)+' day(s) after it · turning '+r.turning,'hi')
   +ms+'</tbody></table></div></section></div>';
  var tsv='';
  if(lst.dates.length){var rs=A.ageOnDates(a,lst.dates,pol);
    h+='<section class="card"><h2 style="margin-top:0">Age on several dates</h2><div class="tw" tabindex="0" role="region" aria-label="Scrollable table: age on each date"><table><thead><tr><th>Date</th><th>Label</th><th>Age</th><th>Total days</th></tr></thead><tbody>';
    tsv='Date\tLabel\tYears\tMonths\tDays\tTotal days\n';
    rs.forEach(function(x){var c=x.ref,ok=x.result.ok;
      h+='<tr><td>'+esc(fmtC(c))+'<small>'+esc(A.WN[A.weekday(c.days)])+'</small></td><td>'+esc(x.label)+'</td>'+(ok?'<td class="r">'+x.result.years+' y, '+x.result.months+' m, '+x.result.days+' d</td><td class="r">'+nf(x.result.totalDays)+'</td>':'<td colspan="2" class="note">before the date of birth</td>')+'</tr>';
      tsv+=fmtC(c)+'\t'+x.label+'\t'+(ok?x.result.years+'\t'+x.result.months+'\t'+x.result.days+'\t'+x.result.totalDays:'\t\t\t\tbefore the date of birth')+'\n'});
    h+='</tbody></table></div><div class="act"><button type="button" class="btn2" data-act="copytable">Copy table</button></div></section>'}
  h+='<section class="card"><div class="act" style="margin-top:0"><button type="button" class="btn2" data-act="copy">Copy result</button><button type="button" class="btn2" data-act="print">Print</button></div><p class="note" id="o-cp" role="status"></p></section>';
  OUT.innerHTML=h;OUT.dataset.tsv=tsv;
  WORK.innerHTML='<ol class="steps"><li>Day numbers (days since 1 Jan 1970): born '+esc(fmtC(r.dobDate))+' = '+r.dob+'; reference date '+esc(fmtC(r.asOfDate))+' = '+r.asOf+'. Total days = '+r.asOf+' − '+r.dob+' = '+nf(r.totalDays)+'.</li>'
   +'<li>Years: the last birthday on or before the reference date is '+(r.years===0?'the date of birth itself':esc(fmtC(r.lastBirthdayDate))+', the '+ord(r.years)+' birthday')+'. Completed years = '+r.years+'.'+(r.leapDob?' For a 29 February birth the rule “'+ruleName(r.policy)+' in a common year” is applied.':'')+'</li>'
   +'<li>Months and days: the last birthday plus '+r.months+' whole calendar month(s) is '+esc(fmtC(r.anchorDate))+'; '+r.asOf+' − '+A.toDays(r.anchorDate.y,r.anchorDate.m,r.anchorDate.d)+' = '+r.days+' day(s). The age is '+esc(ageText(r))+'.</li>'
   +'<li>The reference date does not change the date of birth: the same birth date can be tested against any number of dates, and the age on each date is counted from the birthdays that fall on or before it.</li></ol>';
  CHK.innerHTML='<ul class="ck">'+r.checks.map(function(c){return'<li class="'+(c[1]?'':'no')+'">'+esc(c[0])+'</li>'}).join('')+'</ul>';
  $('o-work-card').hidden=false;$('o-check-card').hidden=false;
  lastText='Age on Any Date (Elecmetric)\nBorn: '+A.longDate(r.dobDate)+'\n'+purpose+': '+dL+'\nAge: '+ageText(r)+'\nTotal completed months: '+r.totalMonths+'\nTotal days: '+r.totalDays+'\nNext birthday: '+A.longDate(r.nextBirthdayDate)+(r.leapDob?'\n29 February rule: '+ruleName(r.policy)+' in a common year':'');
}
function convert(old,nw){[B,O].forEach(function(el){var p=A.parseDate(el.value,old);if(p.ok&&!String(p.rest||'').trim())el.value=A.format(p,nw)});
  LST.value=String(LST.value).split(/\r?\n/).map(function(ln){var p=A.parseDate(ln,old);if(!p.ok)return ln;var nm=String(p.rest||'').replace(/^[\s,;:\-\t]+/,'').trim();return A.format(p,nw)+(nm?' '+nm:'')}).join('\n')}
FMT.addEventListener('change',function(){convert(prev,FMT.value);prev=FMT.value;render()});
[B,O,TG,LST,QY].forEach(function(el){el.addEventListener('input',function(){if(el===QY)return;render()})});[R,PUR].forEach(function(el){el.addEventListener('change',render)});
function quick(){var y=QY.value.trim();if(!/^\d{4}$/.test(y))return;var dm=QD.value.split('-');var p=A.validate(+y,+dm[0],+dm[1]);if(p)return;setDate(O,y+'-'+dm[0]+'-'+dm[1]);render()}
QD.addEventListener('change',quick);QY.addEventListener('change',quick);
document.addEventListener('click',function(ev){
  var b=ev.target.closest('button');if(!b)return;
  if(b.dataset.b){setDate(B,b.dataset.b);setDate(O,b.dataset.o);R.value=b.dataset.p||'feb28';render();return}
  if(b.dataset.today){var t=todayC();setDate($(b.dataset.today),t.y+'-'+t.m+'-'+t.d);render();return}
  if(b.dataset.pick){var inp=document.querySelector('input[type=date][data-for="'+b.dataset.pick+'"]');if(inp){var cur=A.parseDate($(b.dataset.pick).value,FMT.value);if(cur.ok)inp.value=A.format(cur,'ymd');if(inp.showPicker){try{inp.showPicker()}catch(e){inp.focus()}}else inp.focus()}return}
  var a=b.dataset.act;if(!a)return;
  if(a==='reset'){setDate(B,DEF_B);setDate(O,DEF_O);R.value='feb28';PUR.selectedIndex=0;TG.value='18';LST.value='';render()}
  else if(a==='clear'){B.value='';O.value='';LST.value='';R.value='feb28';render();B.focus()}
  else if(a==='print'){window.print()}
  else if(a==='copy'||a==='copytable'){var cp=$('o-cp'),txt=a==='copy'?lastText:(OUT.dataset.tsv||'');function done(m){if(cp)cp.textContent=m}
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(txt).then(function(){done('Copied.')},function(){done('Copy was blocked. Select the result and copy it manually.')});else done('Copy is not available in this browser.')}
});
document.addEventListener('change',function(ev){var t=ev.target;if(t.type==='date'&&t.dataset.for){setDate($(t.dataset.for),t.value);render()}});
setDate(B,DEF_B);setDate(O,DEF_O);QY.value='2026';render();
})();
