(function(){
var A=window.ElecAge,$=function(i){return document.getElementById(i)};
var FMT=$('k-fmt'),AS=$('k-asof'),R=$('k-p29'),TX=$('k-text'),FL=$('k-file'),EC=$('k-elig'),EB=$('k-eligbox'),MN=$('k-min'),MX=$('k-max'),RU=$('k-rule'),RL=$('k-rel'),MSG=$('k-msg'),OUT=$('k-out');
var prev=FMT.value,last=null,lastElig=false,timer=null,SHOW=300;
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function nf(n){return String(n).replace(/\B(?=(\d{3})+(?!\d))/g,',')}
function todayC(){var t=new Date();return{y:t.getFullYear(),m:t.getMonth()+1,d:t.getDate()}}
function setDate(el,t){var p=A.parseDate(t,'ymd');el.value=p.ok?A.format(p,FMT.value):''}
function show(iso){var p=A.parseDate(iso,'ymd');return p.ok?A.format(p,FMT.value):''}
function intField(el,name){var t=el.value.trim();if(t==='')return{v:null};if(!/^\d{1,3}$/.test(t))return{err:name+': enter a whole number of years.'};return{v:parseInt(t,10)}}
var SAMPLE='Name,Date of birth,Age as on\nAnil Kumar,15/06/2000,01/01/2026\nBeena Rao,01/02/1999,01/01/2026\n"Rao, Chitra",29/02/2000,01/01/2026\nDev Singh,31/12/1990,\nEsha Nair,10/10/2008,01/01/2026\nFarid Khan,31/02/1995,01/01/2026\nGita Das,01/01/2030,01/01/2026';
function calc(){
  var asText=AS.value.trim(),as=null;
  AS.classList.remove('bad');
  if(asText!==''){var p=A.parseDate(asText,FMT.value);if(!p.ok||String(p.rest||'').trim()){AS.classList.add('bad');return fail('Age as on: '+(p.ok?'remove the extra text after the date.':p.error))}as=p}
  var elig=null;
  if(EC.checked){var mn=intField(MN,'Minimum age'),mx=intField(MX,'Maximum age'),rl=intField(RL,'Relaxation');
    if(mn.err)return fail(mn.err);if(mx.err)return fail(mx.err);if(rl.err)return fail(rl.err);
    if(mn.v===null&&mx.v===null)return fail('Enter a minimum age, a maximum age, or both for the eligibility check, or untick it.');
    elig={min:mn.v,max:mx.v,rule:RU.value,relax:rl.v||0}}
  if(TX.value.trim()==='')return fail('Paste one person per line, choose a CSV file, or load the sample.',true);
  var parsed=A.parseBulk(TX.value,FMT.value);
  if(!parsed.rows.length)return fail(parsed.errors.join(' ')||'No rows found.');
  var res=A.bulkAge(parsed.rows,{fmt:FMT.value,asOf:as,feb29:R.value,elig:elig});
  last={res:res,parsed:parsed};lastElig=!!elig;MSG.className='msg';MSG.textContent=parsed.errors.join(' ');
  render();
}
function fail(m,hint){MSG.textContent=m;MSG.className='msg'+(hint?' hint':'');OUT.innerHTML='';last=null;return false}
var QS='',FILT='all',SK='row',SD=1;
function dispAge(r){return r.years+' y, '+r.months+' m, '+r.days+' d'}
var ELR={eligible:'',tooYoung:'too young',overAge:'over the limit',notBorn:'not born'};
function eligText(r){return lastElig&&r.ok&&r.eligible!==null?(r.eligible?'yes eligible':'no not eligible')+' '+(ELR[r.reason]||r.reason||''):''}
function hay(r){var k=FMT.value+'|'+(lastElig?1:0);if(r._k!==k){r._k=k;r._s=(r.row+' '+r.name+' '+(r.ok?show(r.dob)+' '+show(r.asOf)+' '+dispAge(r)+' '+show(r.nextBirthday)+' '+eligText(r):r.error)).toLowerCase()}return r._s}
function visible(){var q=QS.trim().toLowerCase();return last.res.rows.filter(function(r){
  if(FILT==='problems'&&r.ok)return false;if(FILT==='eligible'&&!(r.ok&&r.eligible===true))return false;if(FILT==='not'&&!(r.ok&&r.eligible===false))return false;
  return q===''||hay(r).indexOf(q)>=0})}
function sorted(rows){var k=SK,d=SD,a=rows.map(function(r,i){return{r:r,i:i}});
  a.sort(function(x,y){var p=x.r,q=y.r,c=0;
    if(k==='row')c=p.row-q.row;
    else if(k==='name')c=String(p.name).localeCompare(String(q.name),undefined,{numeric:true,sensitivity:'base'});
    else{if(p.ok!==q.ok)return p.ok?-1:1;if(!p.ok)return x.i-y.i;c=k==='age'?p.totalDays-q.totalDays:p.daysToNext-q.daysToNext}
    return c===0?x.i-y.i:c*d});
  return a.map(function(o){return o.r})}
function th(label,key){var on=SK===key;return'<th scope="col" aria-sort="'+(on?(SD===1?'ascending':'descending'):'none')+'"><button type="button" data-sort="'+key+'" title="Sort by '+label+'" style="font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer;text-align:left">'+label+(on?(SD===1?' \u25B2':' \u25BC'):'')+'</button></th>'}
function renderTable(){
  var box=$('k-tbl'),cnt=$('k-cnt');if(!box||!last)return;
  var rows=sorted(visible()),shown=rows.slice(0,SHOW),total=last.res.rows.length;
  cnt.textContent=rows.length===total?nf(total)+' row'+(total===1?'':'s')+'.':nf(rows.length)+' of '+nf(total)+' rows match.';
  var h='<div class="tw" tabindex="0" role="region" aria-label="Scrollable table of results"><table><thead><tr>'+th('#','row')+th('Name','name')+'<th>Date of birth</th><th>Age as on</th>'+th('Age (y, m, d)','age')+th('Total days','age')+th('Next birthday','next')+(lastElig?'<th>Eligible</th>':'')+'<th>Note</th></tr></thead><tbody>'
   +shown.map(function(r){return r.ok?'<tr><td>'+r.row+'</td><td>'+esc(r.name)+'</td><td>'+esc(show(r.dob))+'</td><td>'+esc(show(r.asOf))+'</td><td class="r">'+dispAge(r)+'</td><td class="r">'+nf(r.totalDays)+'</td><td>'+esc(show(r.nextBirthday))+'<small>'+(r.daysToNext===0?'today':nf(r.daysToNext)+' days')+'</small></td>'+(lastElig?'<td>'+(r.eligible===null?'':(r.eligible?'Yes':'No'))+'<small>'+esc(ELR[r.reason]||r.reason||'')+'</small></td>':'')+'<td></td></tr>'
     :'<tr><td>'+r.row+'</td><td>'+esc(r.name)+'</td><td colspan="'+(lastElig?6:5)+'" class="note">\u2014</td><td class="note">'+esc(r.error)+'</td></tr>'}).join('')
   +(shown.length?'':'<tr><td colspan="'+(lastElig?9:8)+'" class="note">No rows match the search and filter.</td></tr>')
   +'</tbody></table></div>'+(rows.length>SHOW?'<p class="note">Showing the first '+SHOW+' of '+nf(rows.length)+' rows. The downloaded CSV and Excel files have all '+nf(total)+' rows.</p>':'');
  box.innerHTML=h}
function render(){
  if(!last)return;var res=last.res,parsed=last.parsed,s=res.summary;
  if(!lastElig&&(FILT==='eligible'||FILT==='not'))FILT='all';
  var okChecks=res.rows.filter(function(r){return r.ok&&r.checksOk}).length;
  var det=(parsed.header?'a header row':'no header row')+', columns: name '+(parsed.cols.name>=0?parsed.cols.name+1:'none')+', date of birth '+(parsed.cols.dob+1)+', age as on '+(parsed.cols.asof>=0?parsed.cols.asof+1:'none (the date above is used)');
  var opt=function(v,t){return'<option value="'+v+'"'+(FILT===v?' selected':'')+'>'+t+'</option>'};
  var h='<section class="card res"><div class="big">'+nf(s.ok)+' of '+nf(s.total)+' row'+(s.total===1?'':'s')+' calculated</div>'
   +'<div class="sub">'+(s.errors?nf(s.errors)+' row'+(s.errors===1?'':'s')+' need attention':'No problems found')+(lastElig?' \u00B7 '+nf(s.eligible)+' eligible, '+nf(s.ineligible)+' not eligible':'')+'</div>'
   +'<p class="note" style="margin:8px 0 0">Detected: '+esc(det)+'. Built-in checks passed for '+nf(okChecks)+' of '+nf(s.ok)+' calculated rows.</p>'
   +'<div class="act"><button type="button" class="btn2" data-act="csv">Download CSV</button><button type="button" class="btn2" data-act="xlsx">Download Excel (.xlsx)</button><button type="button" class="btn2" data-act="copytable">Copy table</button><button type="button" class="btn2" data-act="print">Print</button></div><p class="note" id="k-cp" role="status"></p></section>';
  h+='<section class="card"><div class="grid"><div><label for="k-q" class="ns-l">Search the results</label><input id="k-q" class="in" type="search" autocomplete="off" spellcheck="false" placeholder="Name, date, row or note" value="'+esc(QS)+'"></div>'
   +'<div><label for="k-show" class="ns-l">Show</label><select id="k-show" class="sel">'+opt('all','All rows')+opt('problems','Rows with a problem')+(lastElig?opt('eligible','Eligible only')+opt('not','Not eligible only'):'')+'</select></div></div>'
   +'<p class="note" id="k-cnt" role="status" style="margin:8px 0"></p><div id="k-tbl"></div>'
   +'<p class="note">Click a column heading to sort by it; click again to reverse. Search, filter and sort change only what is shown here: the downloaded CSV and Excel files contain every row in the original order.</p></section>';
  OUT.innerHTML=h;renderTable();
}
function tsv(){var res=last.res,out=['Row\tName\tDate of birth\tAge as on\tYears\tMonths\tDays\tTotal days\tNext birthday'+(lastElig?'\tEligible':'')+'\tNote'];
  res.rows.forEach(function(r){var c=r.ok?[r.row,r.name,show(r.dob),show(r.asOf),r.years,r.months,r.days,r.totalDays,show(r.nextBirthday)]:[r.row,r.name,'','','','','','',''];
    if(lastElig)c.push(r.ok&&r.eligible!==null?(r.eligible?'Yes':'No'):'');c.push(r.ok?'':r.error);out.push(c.map(function(x){return String(x).replace(/[\t\r\n]+/g,' ')}).join('\t'))});return out.join('\n')}
function save(blob,name){var u=URL.createObjectURL(blob),l=document.createElement('a');l.href=u;l.download=name;document.body.appendChild(l);l.click();document.body.removeChild(l);setTimeout(function(){URL.revokeObjectURL(u)},1000)}
function schedule(){clearTimeout(timer);timer=setTimeout(calc,350)}
function convert(old,nw){var p=A.parseDate(AS.value,old);if(p.ok&&!String(p.rest||'').trim())AS.value=A.format(p,nw)}
FMT.addEventListener('change',function(){convert(prev,FMT.value);prev=FMT.value;calc()});
[AS,TX,MN,MX,RL].forEach(function(el){el.addEventListener('input',schedule)});[R,RU,EC].forEach(function(el){el.addEventListener('change',function(){if(el===EC)EB.hidden=!EC.checked;calc()})});
FL.addEventListener('change',function(){var f=FL.files&&FL.files[0];if(!f)return;if(f.size>5*1024*1024){fail('That file is larger than 5 MB. Split it, or paste fewer rows.');return}
  var rd=new FileReader();rd.onload=function(){TX.value=String(rd.result||'');calc();MSG.textContent=(MSG.textContent?MSG.textContent+' ':'')+'Loaded '+f.name+' in your browser; it was not uploaded.'};rd.onerror=function(){fail('That file could not be read.')};rd.readAsText(f)});
document.addEventListener('input',function(ev){if(ev.target&&ev.target.id==='k-q'){QS=ev.target.value;renderTable()}});
document.addEventListener('change',function(ev){if(ev.target&&ev.target.id==='k-show'){FILT=ev.target.value;renderTable()}});
document.addEventListener('click',function(ev){
  var b=ev.target.closest('button');if(!b)return;
  if(b.dataset.today){var t=todayC();setDate(AS,t.y+'-'+t.m+'-'+t.d);calc();return}
  if(b.dataset.sort){var k=b.dataset.sort;if(SK===k)SD=-SD;else{SK=k;SD=k==='age'?-1:1}renderTable();return}
  var a=b.dataset.act;if(!a)return;
  if(a==='sample'){FMT.value='dmy';prev='dmy';TX.value=SAMPLE;AS.value='';calc()}
  else if(a==='clear'){TX.value='';AS.value='';FL.value='';calc()}
  else if(a==='run')calc();
  else if(a==='print')window.print();
  else if(a==='csv'&&last)save(new Blob(['\uFEFF'+A.toCsv(last.res,lastElig)],{type:'text/csv;charset=utf-8'}),'age-results.csv');
  else if(a==='xlsx'&&last)save(new Blob([A.toXlsx(last.res,lastElig,{policy:R.value})],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),'age-results.xlsx');
  else if(a==='copytable'&&last){var cp=$('k-cp');function done(m){if(cp)cp.textContent=m}
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(tsv()).then(function(){done('Copied. Paste it into a spreadsheet.')},function(){done('Copy was blocked. Use Download CSV or Download Excel instead.')});else done('Copy is not available in this browser. Use Download CSV or Download Excel instead.')}
});
(function(){var t=todayC();setDate(AS,t.y+'-'+t.m+'-'+t.d)})();EB.hidden=true;TX.value=SAMPLE;AS.value='01/01/2026';calc();
})();
