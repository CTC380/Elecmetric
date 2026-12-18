const I=require('../tools/iso_week_core.js'),D=require('../tools/date_engine.js'),R=require('./iso_ref.json');let bad=0,n=0;
function chk(r){const z=D.toDays(r[0],r[1],r[2]),x=I.fromDays(z),e=D.isoWeek(z);n++;
 if(x.year!==r[3]||x.week!==r[4]||x.weekday!==r[5]||e.year!==r[3]||e.week!==r[4]){bad++;if(bad<10)console.log('FAIL',r,x,e)}
 const b=I.weekDates(r[3],r[4]);if(b.monday!==x.monday||b.sunday!==x.sunday||D.weekday(b.monday)!==1||D.weekday(b.sunday)!==0){bad++;console.log('FAILwd',r)}}
R.days.forEach(chk);R.samp.forEach(chk);
for(const y in R.weeks){if(I.totalWeeks(+y)!==R.weeks[y]||I.totalWeeksRule(+y)!==R.weeks[y]){bad++;if(bad<10)console.log('FAILweeks',y,I.totalWeeks(+y),I.totalWeeksRule(+y),R.weeks[y])}}
console.log(n,'dates;',Object.keys(R.weeks).length,'years;',bad?'FAILURES '+bad:'ALL PASS');
console.log(I.label(2026,53,5),I.totalWeeks(9999));
