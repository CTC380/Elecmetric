(function(){
var A=window.ElecAge,$=function(i){return document.getElementById(i)};
var FMT=$('a-fmt'),B=$('a-dob'),O=$('a-asof'),R=$('a-p29'),MSG=$('a-msg'),OUT=$('a-out'),WORK=$('a-work'),CHK=$('a-check');
var prev=FMT.value,lastText='',DEF_B='2000-06-15';
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function pl(n,w){return n+' '+w+(n===1?'':'s')}
function nf(n){return String(n).replace(/\B(?=(\d{3})+(?!\d))/g,',')}
function fmtC(c){return A.format(c,FMT.value)}
function setDate(el,isoText){var p=A.parseDate(isoText,'ymd');el.value=p.ok?fmtC(p):''}
function todayC(){var t=new Date();return{y:t.getFullYear(),m:t.getMonth()+1,d:t.getDate()}}
function parseField(el){var r=A.parseDate(el.value,FMT.value);if(r.ok&&String(r.rest||'').trim()!=='')return{ok:false,error:'Remove the extra text after the date.'};return r}
function row(label,val,note,cls){return'<tr'+(cls?' class="'+cls+'"':'')+'><td>'+label+'</td><td class="r">'+val+(note?'<small>'+note+'</small>':'')+'</td></tr>'}
function ruleName(p){return p==='mar1'?'1 March':'28 February'}
function render(){
  var a=parseField(B),blank=O.value.trim()==='',o=blank?null:parseField(O),usedToday=false;
  B.classList.toggle('bad',!a.ok&&B.value.trim()!=='');O.classList.toggle('bad',!blank&&!o.ok);
  function none(m,hint){MSG.textContent=m;MSG.className='msg'+(hint?' hint':'');OUT.innerHTML='';$('a-work-card').hidden=true;$('a-check-card').hidden=true;lastText=''}
  if(B.value.trim()==='')return none('Enter the date of birth, for example '+A.example(FMT.value)+'.',true);
  if(!a.ok)return none('Date of birth: '+a.error);
  if(blank){o=todayC();usedToday=true}else if(!o.ok)return none('Age as of: '+o.error);
  var pol=R.value,r=A.age({dob:a,asOf:o,feb29:pol});
  if(!r.ok)return none(r.error);
  MSG.className='msg'+(usedToday?' hint':'');MSG.textContent=usedToday?'The “age as of” date is blank, so today’s date ('+A.longDate(o)+') is used.':'';
  var dobL=A.longDate(r.dobDate),asL=A.longDate(r.asOfDate),ageText=pl(r.years,'year')+', '+pl(r.months,'month')+' and '+pl(r.days,'day');
  var h='<section class="card res"><div class="big">'+pl(r.years,'Year')+', '+pl(r.months,'Month')+', '+pl(r.days,'Day')+'</div>'
   +'<div class="sub">Completed years, then whole calendar months and days since the last birthday</div>'
   +'<div class="trio"><div class="box on"><b>'+r.years+'</b><span class="ns-l">'+(r.years===1?'Year':'Years')+'</span></div><div class="box"><b>'+r.months+'</b><span class="ns-l">'+(r.months===1?'Month':'Months')+'</span></div><div class="box"><b>'+r.days+'</b><span class="ns-l">'+(r.days===1?'Day':'Days')+'</span></div></div>'
   +'<p style="margin:10px 0 6px">Born <b>'+esc(dobL)+'</b>. On <b>'+esc(asL)+'</b> the age is <b>'+esc(ageText)+'</b>.</p>'
   +(r.birthdayToday?'<p class="flagok" style="margin:0 0 6px"><b>It is a birthday.</b> The reference date is the '+r.years+(r.years===1?'st':r.years===2?'nd':r.years===3?'rd':'th')+' birthday, so the age has just become '+pl(r.years,'year')+'.</p>':'')
   +(r.years===0&&r.totalDays===0?'<p class="note" style="margin:0 0 6px">The reference date is the day of birth, so the age is zero.</p>':'');
  if(r.leapDob){
    var alt=A.age({dob:a,asOf:o,feb29:pol==='mar1'?'feb28':'mar1'}),same=alt.years===r.years&&alt.months===r.months&&alt.days===r.days;
    h+='<p class="note" style="margin:0 0 6px"><b>29 February birth.</b> In a common year the birthday is counted on '+ruleName(pol)+' (your choice above), and on 29 February in a leap year. '
     +(same?'On this reference date the other rule gives the same age.':'With the other rule ('+ruleName(pol==='mar1'?'feb28':'mar1')+') the age on this date would be '+esc(pl(alt.years,'year')+', '+pl(alt.months,'month')+' and '+pl(alt.days,'day'))+'.')+'</p>';
  }
  h+='</section>';
  h+='<div class="grid2"><section class="card" style="margin:0"><h2 style="margin-top:0">Age in other units</h2><div class="tw"><table><tbody>'
   +row('Years',r.years,'completed birthdays','hi')
   +row('Total completed months',nf(r.totalMonths),r.years+' × 12 + '+r.months)
   +row('Total weeks',nf(r.weeks),'plus '+pl(r.weekRest,'day'))
   +row('Total days',nf(r.totalDays),'calendar days from the date of birth to the reference date','hi')
   +row('Hours (nominal)',nf(r.nominalHours),'days × 24: date-only, see the rules below')
   +row('Minutes (nominal)',nf(r.nominalMinutes))
   +row('Seconds (nominal)',nf(r.nominalSeconds))
   +'</tbody></table></div></section>'
   +'<section class="card" style="margin:0"><h2 style="margin-top:0">Birthdays</h2><div class="tw"><table><tbody>'
   +row('Born on',esc(A.WN[r.birthWeekday]),esc(fmtC(r.dobDate)))
   +row('Last birthday',r.years===0?'none yet':esc(A.longDate(r.lastBirthdayDate)),r.years===0?'the first birthday is still to come':'the '+r.years+(r.years===1?'st':r.years===2?'nd':r.years===3?'rd':'th')+' birthday')
   +row('Next birthday',esc(A.longDate(r.nextBirthdayDate)),r.daysToNext===0?'today':'turning '+r.turning,'hi')
   +row('Days until the next birthday',r.daysToNext===0?'0 (today)':nf(r.daysToNext),r.daysToNext===0?'':(r.daysToNext>=7?Math.floor(r.daysToNext/7)+' weeks and '+(r.daysToNext%7)+' days':''))
   +row('Age at the next birthday',r.turning,'completed years')
   +'</tbody></table></div></section></div>';
  h+='<section class="card"><div class="act" style="margin-top:0"><button type="button" class="btn2" data-act="copy">Copy result</button><button type="button" class="btn2" data-act="print">Print</button></div><p class="note" id="a-cp" role="status"></p></section>';
  OUT.innerHTML=h;
  var ord=function(n){return n+(n===1?'st':n===2?'nd':n===3?'rd':'th')};
  WORK.innerHTML='<ol class="steps"><li>Day numbers (days since 1 Jan 1970): '+esc(fmtC(r.dobDate))+' = '+r.dob+'; '+esc(fmtC(r.asOfDate))+' = '+r.asOf+'. Total days = '+r.asOf+' − '+r.dob+' = '+nf(r.totalDays)+'.</li>'
   +'<li>Years: the last birthday on or before the reference date is '+(r.years===0?'the date of birth itself (the first birthday has not come yet)':esc(fmtC(r.lastBirthdayDate))+', the '+ord(r.years)+' birthday')+'. Completed years = '+r.years+'.'+(r.leapDob?' For a 29 February birth the rule “'+ruleName(r.policy)+' in a common year” is applied.':'')+'</li>'
   +'<li>Months: the last birthday plus '+r.months+' whole calendar month(s) is '+esc(fmtC(r.anchorDate))+', which is on or before the reference date; one more month would pass it'+(r.months===11?' (the next birthday comes first)':'')+'.</li>'
   +'<li>Days: '+r.asOf+' − '+A.toDays(r.anchorDate.y,r.anchorDate.m,r.anchorDate.d)+' = '+r.days+'. The age is '+esc(ageText)+'.</li>'
   +'<li>Total months = '+r.years+' × 12 + '+r.months+' = '+nf(r.totalMonths)+'. Weeks: '+nf(r.totalDays)+' ÷ 7 = '+nf(r.weeks)+' week(s) and '+r.weekRest+' day(s).</li>'
   +'<li>Next birthday: '+esc(A.longDate(r.nextBirthdayDate))+', '+(r.daysToNext===0?'today':nf(r.daysToNext)+' day(s) away')+', when the age becomes '+r.turning+'.</li>'
   +'<li>Nominal time units: '+nf(r.totalDays)+' × 24 = '+nf(r.nominalHours)+' hours; × 1,440 = '+nf(r.nominalMinutes)+' minutes; × 86,400 = '+nf(r.nominalSeconds)+' seconds. These count whole 24-hour days because no time of birth is entered.</li></ol>';
  CHK.innerHTML='<ul class="ck">'+r.checks.map(function(c){return'<li class="'+(c[1]?'':'no')+'">'+esc(c[0])+'</li>'}).join('')+'</ul>';
  $('a-work-card').hidden=false;$('a-check-card').hidden=false;
  lastText='Age Calculator (Elecmetric)\nBorn: '+dobL+'\nAge as of: '+asL+'\nAge: '+ageText+'\nTotal completed months: '+r.totalMonths+'\nTotal weeks: '+r.weeks+' and '+pl(r.weekRest,'day')+'\nTotal days: '+r.totalDays+'\nNext birthday: '+A.longDate(r.nextBirthdayDate)+(r.daysToNext===0?' (today)':' ('+r.daysToNext+' days away)')+', turning '+r.turning+(r.leapDob?'\n29 February rule: '+ruleName(r.policy)+' in a common year':'');
}
function convert(old,nw){[B,O].forEach(function(el){var p=A.parseDate(el.value,old);if(p.ok&&!String(p.rest||'').trim())el.value=A.format(p,nw)})}
FMT.addEventListener('change',function(){convert(prev,FMT.value);prev=FMT.value;render()});
[B,O].forEach(function(el){el.addEventListener('input',render)});R.addEventListener('change',render);
document.addEventListener('click',function(ev){
  var b=ev.target.closest('button');if(!b)return;
  if(b.dataset.b){setDate(B,b.dataset.b);setDate(O,b.dataset.a);R.value=b.dataset.p||'feb28';render();return}
  if(b.dataset.today){var t=todayC();setDate($(b.dataset.today),t.y+'-'+t.m+'-'+t.d);render();return}
  if(b.dataset.pick){var inp=document.querySelector('input[type=date][data-for="'+b.dataset.pick+'"]');if(inp){var cur=A.parseDate($(b.dataset.pick).value,FMT.value);if(cur.ok)inp.value=A.format(cur,'ymd');if(inp.showPicker){try{inp.showPicker()}catch(e){inp.focus()}}else inp.focus()}return}
  var a=b.dataset.act;if(!a)return;
  if(a==='reset'){setDate(B,DEF_B);var t3=todayC();setDate(O,t3.y+'-'+t3.m+'-'+t3.d);R.value='feb28';render()}
  else if(a==='clear'){B.value='';O.value='';R.value='feb28';render();B.focus()}
  else if(a==='print'){window.print()}
  else if(a==='copy'){var cp=$('a-cp');function done(m){if(cp)cp.textContent=m}
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(lastText).then(function(){done('Copied.')},function(){done('Copy was blocked. Select the result and copy it manually.')});else done('Copy is not available in this browser.')}
});
document.addEventListener('change',function(ev){var t=ev.target;if(t.type==='date'&&t.dataset.for){var el=$(t.dataset.for);setDate(el,t.value);render()}});
setDate(B,DEF_B);(function(){var t=todayC();setDate(O,t.y+'-'+t.m+'-'+t.d)})();render();
})();
