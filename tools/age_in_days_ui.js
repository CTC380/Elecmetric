(function(){
var A=window.ElecAge,$=function(i){return document.getElementById(i)};
var FMT=$('d-fmt'),B=$('d-dob'),O=$('d-asof'),N=$('d-n'),R=$('d-p29'),MSG=$('d-msg'),OUT=$('d-out'),WORK=$('d-work'),CHK=$('d-check');
var prev=FMT.value,lastText='',DEF_B='2000-06-15',MILES=[1000,5000,10000,15000,20000,25000,30000,36500];
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function pl(n,w){return n+' '+w+(n===1?'':'s')}
function nf(n){return String(n).replace(/\B(?=(\d{3})+(?!\d))/g,',')}
function fmtC(c){return A.format(c,FMT.value)}
function setDate(el,isoText){var p=A.parseDate(isoText,'ymd');el.value=p.ok?fmtC(p):''}
function todayC(){var t=new Date();return{y:t.getFullYear(),m:t.getMonth()+1,d:t.getDate()}}
function parseField(el){var r=A.parseDate(el.value,FMT.value);if(r.ok&&String(r.rest||'').trim()!=='')return{ok:false,error:'Remove the extra text after the date.'};return r}
function row(label,val,note,cls){return'<tr'+(cls?' class="'+cls+'"':'')+'><td>'+label+'</td><td class="r">'+val+(note?'<small>'+note+'</small>':'')+'</td></tr>'}
function parseN(){var t=N.value.replace(/[\s,]/g,'');if(t==='')return{v:null};if(!/^\d{1,6}$/.test(t))return{err:'Day count: enter a whole number of days, for example 10000.'};return{v:parseInt(t,10)}}
function ageText(r){return pl(r.years,'year')+', '+pl(r.months,'month')+' and '+pl(r.days,'day')}
function render(){
  var a=parseField(B),blank=O.value.trim()==='',o=blank?null:parseField(O),usedToday=false,n=parseN();
  B.classList.toggle('bad',!a.ok&&B.value.trim()!=='');O.classList.toggle('bad',!blank&&!o.ok);N.classList.toggle('bad',!!n.err);
  function none(m,hint){MSG.textContent=m;MSG.className='msg'+(hint?' hint':'');OUT.innerHTML='';$('d-work-card').hidden=true;$('d-check-card').hidden=true;lastText=''}
  if(B.value.trim()==='')return none('Enter the date of birth, for example '+A.example(FMT.value)+'.',true);
  if(!a.ok)return none('Date of birth: '+a.error);
  if(blank){o=todayC();usedToday=true}else if(!o.ok)return none('Counting to: '+o.error);
  if(n.err)return none(n.err);
  var pol=R.value,r=A.age({dob:a,asOf:o,feb29:pol});
  if(!r.ok)return none(r.error.replace('“age as of” date','“counting to” date'));
  MSG.className='msg'+(usedToday?' hint':'');MSG.textContent=usedToday?'The “counting to” date is blank, so today’s date ('+A.longDate(o)+') is used.':'';
  var dobL=A.longDate(r.dobDate),asL=A.longDate(r.asOfDate),at=ageText(r);
  var sinceLast=r.years===0?r.totalDays:r.asOf-r.lastBirthday,yearLen=(r.years===0?r.nextBirthday-r.dob:r.afterBirthday-r.lastBirthday);
  var h='<section class="card res"><div class="big">'+nf(r.totalDays)+' Day'+(r.totalDays===1?'':'s')+' Old</div>'
   +'<div class="sub">Calendar days from the date of birth (day 0) to the counting date</div>'
   +'<p style="margin:10px 0 6px">Born <b>'+esc(dobL)+'</b>. On <b>'+esc(asL)+'</b> that is <b>'+nf(r.totalDays)+' day'+(r.totalDays===1?'':'s')+'</b>, or '+nf(r.weeks)+' week'+(r.weeks===1?'':'s')+(r.weekRest?' and '+pl(r.weekRest,'day'):'')+'. In years, months and days the age is <b>'+esc(at)+'</b>.</p>'
   +(r.totalDays===0?'<p class="note" style="margin:0 0 6px">The counting date is the day of birth, so the number of days is zero.</p>':'')
   +'</section>';
  h+='<div class="grid2"><section class="card" style="margin:0"><h2 style="margin-top:0">The same time in other units</h2><div class="tw"><table><tbody>'
   +row('Days',nf(r.totalDays),'calendar days, leap days included','hi')
   +row('Weeks',nf(r.weeks),'plus '+pl(r.weekRest,'day'))
   +row('Completed months',nf(r.totalMonths),r.years+' × 12 + '+r.months)
   +row('Years, months, days',esc(r.years+' y, '+r.months+' m, '+r.days+' d'),'completed birthdays first')
   +row('Hours (nominal)',nf(r.nominalHours),'days × 24: date-only, see the rules below')
   +row('Minutes (nominal)',nf(r.nominalMinutes))
   +row('Seconds (nominal)',nf(r.nominalSeconds))
   +'</tbody></table></div></section>'
   +'<section class="card" style="margin:0"><h2 style="margin-top:0">Where you are in the year of age</h2><div class="tw"><table><tbody>'
   +row(r.years===0?'Days since birth':'Days since the last birthday',nf(sinceLast),r.years===0?'the first birthday is still to come':esc(A.longDate(r.lastBirthdayDate)))
   +row('Days until the next birthday',r.daysToNext===0?'0 (today)':nf(r.daysToNext),esc(A.longDate(r.nextBirthdayDate)),'hi')
   +row('Days in this year of age',nf(yearLen),yearLen===366?'it contains a leap day':'no leap day')
   +row('Born on',esc(A.WN[r.birthWeekday]),esc(fmtC(r.dobDate)))
   +row('Counting date is a',esc(A.WN[r.asOfWeekday]),esc(fmtC(r.asOfDate)))
   +'</tbody></table></div></section></div>';
  var list=(n.v!==null?[n.v]:[]).concat(MILES.filter(function(m){return m!==n.v})),first=true,lines=[];
  h+='<section class="card"><h2 style="margin-top:0">Day-count milestones</h2><div class="tw" tabindex="0" role="region" aria-label="Scrollable table of day-count milestones"><table><thead><tr><th>Day of life</th><th>Date</th><th>Age on that date</th><th>Status</th></tr></thead><tbody>'
   +list.map(function(m,i){var z=A.lifeDay(r.dob,m),c=A.fromDays(z);if(c.y>A.MAX_Y)return'<tr><td class="r">'+nf(m)+'</td><td colspan="3" class="note">after the year 9999</td></tr>';
      var ar=A.age({dob:a,asOf:c,feb29:pol}),d=z-r.asOf,st=d===0?'today':(d<0?nf(-d)+' day'+(d===-1?'':'s')+' ago':'in '+nf(d)+' day'+(d===1?'':'s'));
      lines.push(nf(m)+' days: '+A.longDate(c)+' ('+st+')');
      return'<tr'+(i===0&&n.v!==null?' class="hi"':'')+'><td class="r">'+nf(m)+(i===0&&n.v!==null?'<small>your day count</small>':'')+'</td><td>'+esc(A.longDate(c))+'</td><td>'+esc(ar.years+' y, '+ar.months+' m, '+ar.days+' d')+'</td><td>'+st+'</td></tr>'}).join('')
   +'</tbody></table></div><p class="note">Day 0 is the date of birth, so the 10,000th day of life is the date 10,000 days after it. Enter your own day count above to add a row.</p></section>';
  h+='<section class="card"><div class="act" style="margin-top:0"><button type="button" class="btn2" data-act="copy">Copy result</button><button type="button" class="btn2" data-act="print">Print</button></div><p class="note" id="d-cp" role="status"></p></section>';
  OUT.innerHTML=h;
  WORK.innerHTML='<ol class="steps"><li>Day numbers (days since 1 Jan 1970): '+esc(fmtC(r.dobDate))+' = '+r.dob+'; '+esc(fmtC(r.asOfDate))+' = '+r.asOf+'. Days old = '+r.asOf+' − '+r.dob+' = '+nf(r.totalDays)+'. The day of birth is day 0.</li>'
   +'<li>Weeks: '+nf(r.totalDays)+' ÷ 7 = '+nf(r.weeks)+' week(s) and '+r.weekRest+' day(s).</li>'
   +'<li>Years, months and days are counted from the last birthday ('+(r.years===0?'the date of birth, because the first birthday has not come yet':esc(fmtC(r.lastBirthdayDate)))+'): '+esc(at)+'. Total months = '+r.years+' × 12 + '+r.months+' = '+nf(r.totalMonths)+'.</li>'
   +'<li>Days since the last birthday: '+r.asOf+' − '+(r.years===0?r.dob:r.lastBirthday)+' = '+nf(sinceLast)+'. Days until the next birthday: '+(r.daysToNext===0?'0, it is today':nf(r.daysToNext))+'.</li>'
   +'<li>Nominal time units: '+nf(r.totalDays)+' × 24 = '+nf(r.nominalHours)+' hours; × 1,440 = '+nf(r.nominalMinutes)+' minutes; × 86,400 = '+nf(r.nominalSeconds)+' seconds. They count whole 24-hour days because no time of birth is entered.</li>'
   +'<li>Milestones: the date of day N is the date of birth plus N days.</li></ol>';
  var ck=r.checks.slice();list.forEach(function(m){var c=A.fromDays(A.lifeDay(r.dob,m));if(c.y<=A.MAX_Y)ck.push(['Day '+nf(m)+' of life ('+A.longDate(c)+') is exactly '+nf(m)+' days after the date of birth',A.toDays(c.y,c.m,c.d)-r.dob===m])});
  CHK.innerHTML='<ul class="ck">'+ck.map(function(c){return'<li class="'+(c[1]?'':'no')+'">'+esc(c[0])+'</li>'}).join('')+'</ul>';
  $('d-work-card').hidden=false;$('d-check-card').hidden=false;
  lastText='Age in Days Calculator (Elecmetric)\nBorn: '+dobL+'\nCounting to: '+asL+'\nDays old: '+r.totalDays+'\nWeeks: '+r.weeks+' and '+pl(r.weekRest,'day')+'\nAge: '+at+'\nNext birthday: '+A.longDate(r.nextBirthdayDate)+(r.daysToNext===0?' (today)':' ('+r.daysToNext+' days away)')+'\n'+lines.join('\n');
}
function convert(old,nw){[B,O].forEach(function(el){var p=A.parseDate(el.value,old);if(p.ok&&!String(p.rest||'').trim())el.value=A.format(p,nw)})}
FMT.addEventListener('change',function(){convert(prev,FMT.value);prev=FMT.value;render()});
[B,O,N].forEach(function(el){el.addEventListener('input',render)});R.addEventListener('change',render);
document.addEventListener('click',function(ev){
  var b=ev.target.closest('button');if(!b)return;
  if(b.dataset.b){setDate(B,b.dataset.b);setDate(O,b.dataset.a);R.value=b.dataset.p||'feb28';render();return}
  if(b.dataset.today){var t=todayC();setDate($(b.dataset.today),t.y+'-'+t.m+'-'+t.d);render();return}
  if(b.dataset.pick){var inp=document.querySelector('input[type=date][data-for="'+b.dataset.pick+'"]');if(inp){var cur=A.parseDate($(b.dataset.pick).value,FMT.value);if(cur.ok)inp.value=A.format(cur,'ymd');if(inp.showPicker){try{inp.showPicker()}catch(e){inp.focus()}}else inp.focus()}return}
  var a=b.dataset.act;if(!a)return;
  if(a==='reset'){setDate(B,DEF_B);var t3=todayC();setDate(O,t3.y+'-'+t3.m+'-'+t3.d);N.value='';R.value='feb28';render()}
  else if(a==='clear'){B.value='';O.value='';N.value='';R.value='feb28';render();B.focus()}
  else if(a==='print'){window.print()}
  else if(a==='copy'){var cp=$('d-cp');function done(m){if(cp)cp.textContent=m}
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(lastText).then(function(){done('Copied.')},function(){done('Copy was blocked. Select the result and copy it manually.')});else done('Copy is not available in this browser.')}
});
document.addEventListener('change',function(ev){var t=ev.target;if(t.type==='date'&&t.dataset.for){var el=$(t.dataset.for);setDate(el,t.value);render()}});
setDate(B,DEF_B);(function(){var t=todayC();setDate(O,t.y+'-'+t.m+'-'+t.d)})();render();
})();
