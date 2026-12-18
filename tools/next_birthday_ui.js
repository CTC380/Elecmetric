(function(){
var A=window.ElecAge,$=function(i){return document.getElementById(i)};
var FMT=$('n-fmt'),B=$('n-dob'),O=$('n-asof'),R=$('n-p29'),CNT=$('n-count'),MSG=$('n-msg'),OUT=$('n-out'),WORK=$('n-work'),CHK=$('n-check');
var prev=FMT.value,lastText='',DEF_B='2000-06-15';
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
var MILES=[1000,5000,10000,15000,20000,25000,30000];
function render(){
  var a=parseField(B),blank=O.value.trim()==='',o=blank?null:parseField(O),usedToday=false;
  B.classList.toggle('bad',!a.ok&&B.value.trim()!=='');O.classList.toggle('bad',!blank&&!o.ok);
  function none(m,hint){MSG.textContent=m;MSG.className='msg'+(hint?' hint':'');OUT.innerHTML='';$('n-work-card').hidden=true;$('n-check-card').hidden=true;lastText=''}
  if(B.value.trim()==='')return none('Enter the date of birth, for example '+A.example(FMT.value)+'.',true);
  if(!a.ok)return none('Date of birth: '+a.error);
  if(blank){o=todayC();usedToday=true}else if(!o.ok)return none('Counting from: '+o.error);
  var pol=R.value,r=A.age({dob:a,asOf:o,feb29:pol});
  if(!r.ok)return none(r.error.replace('“age as of” date','“counting from” date'));
  MSG.className='msg'+(usedToday?' hint':'');MSG.textContent=usedToday?'The “counting from” date is blank, so today ('+A.longDate(o)+') is used.':'';
  var n=parseInt(CNT.value,10)||10,list=A.nextBirthdays(r.dob,r.asOf,n,pol),first=list[0];
  if(!first)return none('The next birthday would fall after the year 9999, so it cannot be shown.');
  var cd=A.countdown(r.asOf,first.day),today=r.daysToNext===0&&r.years>0;
  var sinceLast=r.years===0?null:r.asOf-r.lastBirthday;
  var cdText=today?'Today':pl(cd.months,'month')+' and '+pl(cd.days,'day');
  var h='<section class="card res"><div class="big">'+(today?'Today is the birthday':esc(A.longDate(first.date)))+'</div>'
   +'<div class="sub">'+(today?esc(A.longDate(first.date))+': the '+ord(first.turning)+' birthday, turning '+first.turning+' today':'The '+ord(first.turning)+' birthday: turning '+first.turning)+'</div>'
   +(today?'':'<div class="trio"><div class="box on"><b>'+nf(first.away)+'</b><span class="ns-l">'+(first.away===1?'Day to go':'Days to go')+'</span></div><div class="box"><b>'+cd.months+'</b><span class="ns-l">'+(cd.months===1?'Month':'Months')+'</span></div><div class="box"><b>'+cd.days+'</b><span class="ns-l">'+(cd.days===1?'Day':'Days')+'</span></div></div>')
   +'<p style="margin:10px 0 6px">Born <b>'+esc(A.longDate(r.dobDate))+'</b>. Counting from <b>'+esc(A.longDate(r.asOfDate))+'</b>, the person is <b>'+pl(r.years,'year')+', '+pl(r.months,'month')+' and '+pl(r.days,'day')+'</b> old'+(today?'':' and the next birthday is <b>'+esc(cdText)+'</b> away')+'.</p>';
  if(r.leapDob)h+='<p class="note" style="margin:0 0 6px"><b>29 February birth.</b> In a common year the birthday is counted on '+ruleName(pol)+'; in a leap year it is 29 February. Change the rule above to see the other date.</p>';
  h+='</section>';
  h+='<div class="grid2"><section class="card" style="margin:0"><h2 style="margin-top:0">Countdown</h2><div class="tw"><table><tbody>'
   +row('Days until the birthday',first.away===0?'0 (today)':nf(first.away),'','hi')
   +row('In weeks',nf(cd.weeks)+' w '+cd.weekRest+' d')
   +row('In months and days',first.away===0?'0':cd.months+' m '+cd.days+' d')
   +row('Weekday of the birthday',esc(A.WN[first.weekday]),esc(fmtC(first.date)))
   +row('Age at that birthday',first.turning,'completed years','hi')
   +row('Days since the last birthday',sinceLast===null?'none yet':nf(sinceLast),r.years===0?'the first birthday is still to come':esc(A.longDate(r.lastBirthdayDate)))
   +'</tbody></table></div></section>'
   +'<section class="card" style="margin:0"><h2 style="margin-top:0">Upcoming birthdays</h2><div class="tw"><table><thead><tr><th>Age</th><th>Date</th><th>In</th></tr></thead><tbody>'
   +list.map(function(b){return'<tr><td>'+b.turning+'</td><td>'+esc(A.WN[b.weekday])+'<small>'+esc(fmtC(b.date))+'</small></td><td class="r">'+(b.away===0?'today':nf(b.away)+' d')+'</td></tr>'}).join('')
   +'</tbody></table></div></section></div>';
  h+='<section class="card"><h2 style="margin-top:0">Life-day milestones</h2><div class="tw" tabindex="0" role="region" aria-label="Scrollable table of life-day milestones"><table><thead><tr><th>Day of life</th><th>Date</th><th>Status</th></tr></thead><tbody>'
   +MILES.map(function(m){var z=A.lifeDay(r.dob,m),c=A.fromDays(z);if(c.y>A.MAX_Y)return'';var d=z-r.asOf;
     return'<tr'+(d===0?' class="hi"':'')+'><td>'+nf(m)+'</td><td>'+esc(A.WN[A.weekday(z)])+'<small>'+esc(fmtC(c))+'</small></td><td class="r">'+(d===0?'on the counting date':d>0?'in '+nf(d)+' days':nf(-d)+' days ago')+'</td></tr>'}).join('')
   +'</tbody></table></div><p class="note">Day 0 is the date of birth, so the 10,000th day is the date of birth plus 10,000 days.</p></section>';
  h+='<section class="card"><div class="act" style="margin-top:0"><button type="button" class="btn2" data-act="copy">Copy result</button><button type="button" class="btn2" data-act="print">Print</button></div><p class="note" id="n-cp" role="status"></p></section>';
  OUT.innerHTML=h;
  WORK.innerHTML='<ol class="steps"><li>Born '+esc(fmtC(r.dobDate))+', counting from '+esc(fmtC(r.asOfDate))+'. Completed birthdays so far: '+r.years+'.</li>'
   +'<li>The next birthday is the first one on or after the counting date: '+esc(A.longDate(first.date))+(r.leapDob&&r.feb29Shifted?' (29 February birth, '+ruleName(pol)+' rule in a common year)':'')+'. Days = '+first.day+' − '+r.asOf+' = '+nf(first.away)+'.</li>'
   +'<li>Months and days: counting from '+esc(fmtC(r.asOfDate))+', '+cd.months+' whole calendar month(s) reach '+esc(fmtC(A.fromDays(A.addMonthsDays(r.asOf,cd.months))))+'; '+cd.days+' day(s) remain to the birthday.</li>'
   +'<li>The weekday comes from the day number, and the age at the birthday is '+first.turning+' ('+(first.date.y)+' − '+r.dobDate.y+').</li>'
   +'<li>Life-day milestones add the number of days to the date of birth.</li></ol>';
  CHK.innerHTML='<ul class="ck">'+r.checks.map(function(c){return'<li class="'+(c[1]?'':'no')+'">'+esc(c[0])+'</li>'}).join('')+'<li>'+'The next birthday agrees with the Exact Age engine ('+(r.nextBirthday===first.day&&r.daysToNext===first.away?'yes':'NO')+')</li></ul>';
  $('n-work-card').hidden=false;$('n-check-card').hidden=false;
  lastText='Next Birthday (Elecmetric)\nBorn: '+A.longDate(r.dobDate)+'\nCounting from: '+A.longDate(r.asOfDate)+'\nNext birthday: '+A.longDate(first.date)+(first.away===0?' (today)':' ('+first.away+' days away; '+cd.months+' months '+cd.days+' days)')+'\nTurning: '+first.turning+(r.leapDob?'\n29 February rule: '+ruleName(pol)+' in a common year':'');
}
function convert(old,nw){[B,O].forEach(function(el){var p=A.parseDate(el.value,old);if(p.ok&&!String(p.rest||'').trim())el.value=A.format(p,nw)})}
FMT.addEventListener('change',function(){convert(prev,FMT.value);prev=FMT.value;render()});
[B,O].forEach(function(el){el.addEventListener('input',render)});[R,CNT].forEach(function(el){el.addEventListener('change',render)});
document.addEventListener('click',function(ev){
  var b=ev.target.closest('button');if(!b)return;
  if(b.dataset.b){setDate(B,b.dataset.b);setDate(O,b.dataset.a);R.value=b.dataset.p||'feb28';render();return}
  if(b.dataset.today){var t=todayC();setDate($(b.dataset.today),t.y+'-'+t.m+'-'+t.d);render();return}
  if(b.dataset.pick){var inp=document.querySelector('input[type=date][data-for="'+b.dataset.pick+'"]');if(inp){var cur=A.parseDate($(b.dataset.pick).value,FMT.value);if(cur.ok)inp.value=A.format(cur,'ymd');if(inp.showPicker){try{inp.showPicker()}catch(e){inp.focus()}}else inp.focus()}return}
  var a=b.dataset.act;if(!a)return;
  if(a==='reset'){setDate(B,DEF_B);var t3=todayC();setDate(O,t3.y+'-'+t3.m+'-'+t3.d);R.value='feb28';CNT.value='10';render()}
  else if(a==='clear'){B.value='';O.value='';R.value='feb28';render();B.focus()}
  else if(a==='print'){window.print()}
  else if(a==='copy'){var cp=$('n-cp');function done(m){if(cp)cp.textContent=m}
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(lastText).then(function(){done('Copied.')},function(){done('Copy was blocked. Select the result and copy it manually.')});else done('Copy is not available in this browser.')}
});
document.addEventListener('change',function(ev){var t=ev.target;if(t.type==='date'&&t.dataset.for){setDate($(t.dataset.for),t.value);render()}});
setDate(B,DEF_B);(function(){var t=todayC();setDate(O,t.y+'-'+t.m+'-'+t.d)})();render();
})();
