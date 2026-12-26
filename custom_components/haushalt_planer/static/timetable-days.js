// Works out what happens on one school day, the same way as timetable.py does on the server.
// tests/fixtures/timetable-days.json holds the cases both sides have to agree on. Nothing here touches the page.
const DAY=864e5,noon=day=>Date.parse(day+'T12:00:00Z');
export const plus=(day,n)=>new Date(noon(day)+n*DAY).toISOString().slice(0,10);
export const weekday=day=>(new Date(noon(day)).getUTCDay()+6)%7;
export const monday=day=>plus(day,-weekday(day));
export const weekOf=(plan,day)=>{const n=Math.round((noon(monday(day))-noon(plan.anchor))/DAY/7);return (n%plan.rotation+plan.rotation)%plan.rotation};
export const isoWeek=day=>{const d=new Date(noon(plus(monday(day),3)));return 1+Math.round((d-Date.parse(d.getUTCFullYear()+'-01-04T12:00:00Z')-((3-(new Date(d.getUTCFullYear()+'-01-04T12:00:00Z').getUTCDay()+6)%7))*DAY)/DAY/7)};
const WHOLE=['free','event'],freeOn=(day,rows)=>(rows||[]).find(x=>x.start<=day&&day<x.end);

export function dayView(plan,day,free=null){
 const out={date:day,week:weekOf(plan,day),state:'none',title:'',note:'',items:[],bring:[],start:'',end:'',changed:false};
 if(day<plan.start||plan.end&&day>plan.end)return {...out,state:'outside'};
 const whole=plan.changes.find(x=>WHOLE.includes(x.kind)&&x.date<=day&&day<=(x.until||x.date));
 if(whole?.kind==='event')return {...out,state:'event',title:whole.title,note:whole.note,bring:whole.bring?[whole.bring]:[],start:whole.start,end:whole.end,changed:true};
 if(whole)return {...out,state:'free',title:whole.title,note:whole.note,changed:true};
 for(const [key,rule] of [['school','pause_school'],['public','pause_public']]){const found=plan[rule]?freeOn(day,free?.[key]):null;if(found)return {...out,state:'holiday',title:found.summary||''}}
 const wd=weekday(day),subjects=new Map(plan.subjects.map(x=>[x.id,x])),changes=new Map(plan.changes.filter(x=>!WHOLE.includes(x.kind)&&x.date===day).map(x=>[x.slot,x])),cells=new Map(plan.days.includes(wd)?plan.cells.filter(x=>x.day===wd&&(x.week===-1||x.week===out.week)).map(x=>[x.slot,x]):[]);
 for(const slot of plan.grid){
  const cell=cells.get(slot.id),change=changes.get(slot.id);if(slot.kind!=='lesson'||!cell&&(!change||change.kind==='cancelled'))continue;
  const swap=change?.kind==='changed'?change:null,regular=cell?cell.teacher||subjects.get(cell.subject)?.teacher||'':'',cover=swap?.teacher&&swap.teacher!==regular?swap.teacher:'',subject=subjects.get(swap?.subject||cell?.subject||'')||{},usual=cell&&!(swap?.subject&&swap.subject!==cell.subject)?cell:null;
  out.items.push({slot:slot.id,start:cell?.start||slot.start,end:cell?.end||slot.end,subject:subject.id||'',name:swap?.title||subject.name||'',short:swap?.title?'':subject.short||'',color:subject.color||'slate',
   room:swap?.room||usual?.room||subject.room||'',teacher:swap?.teacher||usual?.teacher||subject.teacher||'',cover,instead:cover?regular:'',note:change?.note||usual?.note||'',bring:swap?.bring||subject.bring||'',type:usual?.type||'',link:swap?.title?'':subject.link||'',state:change?.kind==='cancelled'?'cancelled':swap?'changed':''});
  if(change)out.changed=true;
 }
 const active=out.items.filter(x=>x.state!=='cancelled');
 if(active.length)Object.assign(out,{state:'school',start:active.map(x=>x.start).sort()[0],end:active.map(x=>x.end).sort().at(-1),bring:[...new Set(active.map(x=>x.bring).filter(Boolean))]});
 else if(out.items.length)out.state='free';
 return out;
}

/** The same lesson twice in a row is shown as one block. Breaks and changes keep them apart. */
export function blocks(plan,view){
 const out=[],index=new Map(plan.grid.map((x,i)=>[x.id,i]));
 for(const x of view.items){const last=out.at(-1);if(last&&index.get(x.slot)===index.get(last.slots.at(-1))+1&&['subject','name','room','teacher','instead','note','type','state'].every(k=>last[k]===x[k])){last.slots.push(x.slot);last.end=x.end}else out.push({...x,slots:[x.slot]})}
 return out;
}
/** Today while school is still on, otherwise the next day something happens. */
export function nextDay(plan,today,clock,free,span=21){
 for(let n=0;n<=span;n++){const view=dayView(plan,plus(today,n),free);if(view.state!=='school'&&view.state!=='event')continue;if(n===0&&view.end&&view.end<=clock)continue;return view}
 return null;
}
export const running=(plan,today)=>plan.start<=today&&(!plan.end||today<=plan.end);
/** One plan per person: the one that counts today, otherwise the next one to begin, otherwise the last one. */
export function current(plans,today){
 const groups=new Map();for(const x of plans){const key=x.person||x.id;(groups.get(key)||groups.set(key,[]).get(key)).push(x)}
 return [...groups.values()].map(list=>list.find(x=>running(x,today))||list.filter(x=>x.start>today).sort((a,b)=>a.start.localeCompare(b.start))[0]||[...list].sort((a,b)=>(b.end||'9').localeCompare(a.end||'9'))[0]);
}

const minutes=x=>Number(x.slice(0,2))*60+Number(x.slice(3)),clockOf=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
export {minutes,clockOf};
/** Lesson times from a few numbers. Lessons that exist already keep their id, so that the plan stays filled in. */
export function makeGrid({start='08:00',length=45,count=6,gap=5,breaks=[[2,20],[4,15]]}={},old=[]){
 const lessons=old.filter(x=>x.kind==='lesson'),out=[];let at=minutes(start);
 for(let n=1;n<=count;n++){
  if(at+length>23*60+59)return null;
  out.push({...(lessons[n-1]?{id:lessons[n-1].id}:{id:'p'+n+'-'+Math.random().toString(36).slice(2,10)}),kind:'lesson',title:lessons[n-1]?.title||'',start:clockOf(at),end:clockOf(at+length)});at+=length;
  const pause=breaks.find(x=>x[0]===n)?.[1]||0;if(n===count)break;
  if(pause){out.push({id:'b'+n+'-'+Math.random().toString(36).slice(2,10),kind:'break',title:'',start:clockOf(at),end:clockOf(at+pause)});at+=pause}else at+=gap;
 }
 return out;
}

// ---- a table pasted from a spreadsheet or a school page ----------------------------------------------------------
const LANGS=['de','en','fr','nl','pl','da','es','it','sv'],plain=x=>x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f.:]/g,'').trim();
let names=null;
export function dayNamed(text){
 names??=LANGS.flatMap(lang=>['long','short'].flatMap(weekday=>Array.from({length:7},(_,n)=>[plain(new Intl.DateTimeFormat(lang,{weekday,timeZone:'UTC'}).format(Date.UTC(2024,0,1+n))),n])));
 const word=plain(text).split(/[\s,]/)[0];return word.length<2?-1:names.find(x=>x[0]===word)?.[1]??-1;
}
function split(text){
 const mark=text.includes('\t')?'\t':(text.match(/;/g)||[]).length>=(text.match(/,/g)||[]).length?';':',',out=[[]];let cell='',quoted=false;
 for(let i=0;i<text.length;i++){const c=text[i];
  if(quoted){if(c==='"'&&text[i+1]==='"'){cell+='"';i++}else if(c==='"')quoted=false;else cell+=c}
  else if(c==='"'&&!cell.trim())quoted=true;else if(c===mark){out.at(-1).push(cell);cell=''}else if(c==='\n'){out.at(-1).push(cell);out.push([]);cell=''}else if(c!=='\r')cell+=c}
 out.at(-1).push(cell);return out.map(row=>row.map(x=>x.replace(/\s+/g,' ').trim())).filter(row=>row.some(Boolean));
}
const TIME=/(\d{1,2})[:.](\d{2})\s*(?:-|–|—|bis|to)?\s*(?:(\d{1,2})[:.](\d{2}))?/,two=x=>x.padStart(2,'0');
/** Rows are lessons, columns are days. A first column with times and a first row with day names are optional. */
export function readTable(text){
 const rows=split(String(text||'').slice(0,20000));if(!rows.length)return null;
 const header=rows[0].map(dayNamed),named=header.some(x=>x>=0);if(named)rows.shift();
 const first=named?header.findIndex(x=>x>=0):rows.every(x=>!x[0]||TIME.test(x[0])||/^\d{1,2}\.?$/.test(x[0]))?1:0,columns=named?header.map((day,i)=>[day,i]).filter(x=>x[0]>=0):Array.from({length:Math.min(7,Math.max(0,...rows.map(x=>x.length))-first)},(_,n)=>[n,n+first]);
 const slots=[],cells=[],subjects=[];
 for(const row of rows.slice(0,20)){
  const lead=row.slice(0,first).join(' '),m=TIME.exec(lead),index=slots.length;slots.push({start:m?two(m[1])+':'+m[2]:'',end:m?.[3]?two(m[3])+':'+m[4]:''});
  for(const [day,i] of columns){const raw=row[i]||'';if(!raw||/^[-–—/]+$/.test(raw))continue;const found=/^(.*?)\s*(?:\(([^)]{1,40})\)|[/|]\s*(.{1,40}))$/.exec(raw),name=(found?.[1]||raw).slice(0,60).trim(),room=(found?.[2]||found?.[3]||'').trim();if(!name)continue;
   let known=subjects.find(x=>x.toLowerCase()===name.toLowerCase());if(!known){known=name;subjects.push(name)}cells.push({day,row:index,name:known,room})}
 }
 if(!cells.length)return null;
 const timed=slots.every((x,i)=>x.start&&x.end&&x.start<x.end&&(!i||x.start>=slots[i-1].end));
 return {slots,cells,subjects,timed,days:[...new Set(cells.map(x=>x.day))].sort()};
}

// ---- exams, homework and the study plan -----------------------------------------------------------------------------
export const daysTo=(day,today)=>Math.round((noon(day)-noon(today))/DAY);
export const EXAM_KINDS=['exam','test','oral','talk'];
/** School dates stand beside the lessons and may last several days. */
export const DATE_KINDS=['parents','trip','project','other'];
export const lastDay=x=>x.until||x.date;
export const onDay=(x,day)=>x.date<=day&&day<=lastDay(x);
/** Homework waits until somebody ticks it off, an exam or a school date is simply over. */
export const isDone=(x,today)=>x.done||lastDay(x)<today&&(EXAM_KINDS.includes(x.kind)||x.kind!=='other'&&DATE_KINDS.includes(x.kind));
/** Exams and school dates of one day. Homework is not tied to an hour, so it stays in its own list. */
export const datesOn=(plan,day)=>(plan.work||[]).filter(x=>!x.done&&x.kind!=='homework'&&onDay(x,day)).sort((a,b)=>a.start.localeCompare(b.start));
/** What is still open, what is to be studied today and what is behind. */
export function agenda(plan,today){
 const open=(plan.work||[]).filter(x=>!isDone(x,today)).sort((a,b)=>a.date.localeCompare(b.date)||a.start.localeCompare(b.start));
 return {open,late:open.filter(x=>lastDay(x)<today),next:open.filter(x=>lastDay(x)>=today),study:open.filter(x=>x.date>=today).flatMap(x=>x.steps.filter(s=>s.date<=today&&!s.done).map(s=>({work:x,step:s}))),done:(plan.work||[]).filter(x=>isDone(x,today)).sort((a,b)=>b.date.localeCompare(a.date))};
}
/** Spreads the topics evenly over the chosen days before the exam. The last one can be kept free to repeat everything. */
export function studyPlan({topics,from,exam,days=[0,1,2,3,4,5,6],minutes:each=30,repeat=''}){
 const free=[];for(let day=from;day<exam&&free.length<400;day=plus(day,1))if(days.includes(weekday(day)))free.push(day);
 const last=repeat&&free.length>1?free.pop():'',list=topics.map(x=>x.trim().slice(0,120)).filter(Boolean).slice(0,59);if(!free.length||!list.length)return [];
 const id=n=>'l'+n+'-'+Math.random().toString(36).slice(2,10),out=list.map((text,i)=>({id:id(i),date:free[Math.floor(i*free.length/list.length)],text,minutes:each,done:false}));
 if(last)out.push({id:id('r'),date:last,text:repeat,minutes:each,done:false});return out;
}
/** Weighted by what each entry counts. Nothing entered gives nothing, not a zero. */
export function average(rows){const list=rows.filter(x=>x.grade!=null&&x.weight>0),sum=list.reduce((n,x)=>n+x.weight,0);return sum?Math.round(list.reduce((n,x)=>n+x.grade*x.weight,0)/sum*100)/100:null}
export const subjectGrade=(plan,subject)=>subject.grade??average((plan.work||[]).filter(x=>x.subject===subject.id));

// ---- a calendar file from a university or school --------------------------------------------------------------------------
const TYPES=[['exercise',/übung|uebung|\bexercise|(?:^|[\s(])Ü(?=$|[\s):])/i],['tutorial',/tutorium|tutorial/i],['seminar',/seminar|(?:^|\()SE?(?=[\s):])/i],['lab',/praktikum|labor|\blab\b/i],['project',/projekt|project/i],['lecture',/vorlesung|lecture|(?:^|\()VL?(?=[\s):])/i]];
const EXAMS=[['oral',/mündliche|oral exam/i],['exam',/klausur|prüfung|\bexam|klassenarbeit/i],['deadline',/abgabe|deadline|submission/i],['talk',/referat|präsentation|presentation/i]];
const kindOf=(list,text)=>list.find(x=>x[1].test(text))?.[0]||'';
function stamp(value,params,zone){
 const m=/^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)(\d\d)?(Z)?)?$/.exec(value.trim());if(!m)return null;if(!m[4])return {day:m[1]+'-'+m[2]+'-'+m[3],time:''};
 if(!m[7])return {day:m[1]+'-'+m[2]+'-'+m[3],time:m[4]+':'+m[5]};
 const at=new Date(Date.UTC(+m[1],m[2]-1,+m[3],+m[4],+m[5]));let parts;try{parts=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone:zone||undefined}).formatToParts(at).map(x=>[x.type,x.value]))}catch{return null}
 return {day:parts.year+'-'+parts.month+'-'+parts.day,time:parts.hour+':'+parts.minute};
}
const WEEKDAYS=['MO','TU','WE','TH','FR','SA','SU'];
function repeats(first,rule,skip){
 if(!rule)return skip.has(first)?[]:[first];const get=k=>new RegExp('(?:^|;)'+k+'=([^;]+)','i').exec(rule)?.[1]||'',freq=get('FREQ').toUpperCase(),step=Math.max(1,Number(get('INTERVAL'))||1),count=Number(get('COUNT'))||0,stop=stamp(get('UNTIL'),'','UTC')?.day||plus(first,400),out=[];
 if(freq!=='WEEKLY'&&freq!=='DAILY')return [first];
 const days=freq==='DAILY'?null:(get('BYDAY')?get('BYDAY').split(',').map(x=>WEEKDAYS.indexOf(x.slice(-2).toUpperCase())).filter(x=>x>=0):[weekday(first)]);let seen=0;
 for(let day=first,n=0;day<=stop&&n<800&&(!count||seen<count);day=plus(day,1),n++){
  if(freq==='DAILY'?n%step:!days.includes(weekday(day))||daysTo(monday(day),monday(first))/7%step)continue;seen++;if(!skip.has(day))out.push(day);
 }
 return out;
}
/** Finds the usual week in a calendar file: what repeats becomes a lesson, a single exam or deadline an entry. Nothing is sent anywhere. */
export function readCalendar(text,{today,zone=''}={}){
 const lines=String(text||'').slice(0,5e6).replace(/\r\n?/g,'\n').replace(/\n[ \t]/g,'').split('\n'),events=[];let now=null,depth=0;
 for(const line of lines){
  const head=/^([A-Z-]+)((?:;[^:"]*(?:"[^"]*")?[^:"]*)*):(.*)$/i.exec(line);if(!head)continue;const key=head[1].toUpperCase(),value=head[3];
  if(key==='BEGIN'){if(value.toUpperCase()==='VEVENT'){now={skip:new Set()};depth=0}else if(now)depth++;continue}
  if(key==='END'){if(value.toUpperCase()==='VEVENT'&&now){events.push(now);now=null}else if(now)depth--;continue}
  if(!now||depth)continue;const plain=()=>value.replace(/\\n/gi,' ').replace(/\\([,;\\])/g,'$1').replace(/\s+/g,' ').trim();
  if(key==='SUMMARY')now.name=plain();else if(key==='LOCATION')now.room=plain();else if(key==='DTSTART')now.start=stamp(value,head[2],zone);else if(key==='DTEND')now.end=stamp(value,head[2],zone);else if(key==='DURATION'){const m=/PT(?:(\d+)H)?(?:(\d+)M)?/.exec(value);now.lasts=m?(+m[1]||0)*60+(+m[2]||0):0}
  else if(key==='RRULE')now.rule=value;else if(key==='EXDATE')for(const x of value.split(',')){const d=stamp(x,head[2],zone);if(d)now.skip.add(d.day)}else if(key==='STATUS'&&/CANCELLED/i.test(value))now.off=true;
  if(events.length>5000)break;
 }
 const groups=new Map(),work=[];let odd=0;
 for(const x of events){
  if(x.off||!x.start||!x.name)continue;const name=x.name.slice(0,60).trim(),exam=kindOf(EXAMS,x.name),from=x.start.time,to=x.end?.time||(from&&x.lasts&&minutes(from)+x.lasts<1440?clockOf(minutes(from)+x.lasts):''),days=repeats(x.start.day,x.rule,x.skip);
  if(exam&&days.length<3){for(const day of days)if(day>=today)work.push({kind:exam,subject:'',title:x.name.slice(0,120),date:day,start:from,end:to>from?to:'',room:(x.room||'').slice(0,40)});continue}
  if(!from||!(to>from)){odd++;continue}
  for(const day of days){const key=[name.toLowerCase(),weekday(day),from,to].join('|');if(!groups.has(key))groups.set(key,{name,day:weekday(day),start:from,end:to,rooms:[],days:[]});const g=groups.get(key);g.days.push(day);if(x.room)g.rooms.push(x.room)}
 }
 const lessons=[];let anchor='';
 for(const g of groups.values()){
  const days=[...new Set(g.days)].sort();if(days.length<3){odd+=days.length;continue}
  const every=days.slice(1).every((x,i)=>daysTo(x,days[i])%14===0),room=[...new Set(g.rooms)].sort((a,b)=>g.rooms.filter(x=>x===b).length-g.rooms.filter(x=>x===a).length)[0]||'';anchor||=monday(days[0]);
  lessons.push({name:g.name,day:g.day,start:g.start,end:g.end,room:room.slice(0,40),type:kindOf(TYPES,g.name),week:every?((daysTo(monday(days[0]),anchor)/7)%2+2)%2:-1,days});
 }
 if(!lessons.length&&!work.length)return null;
 const all=lessons.flatMap(x=>x.days).sort(),events2=lessons.map(({days,...x})=>x).sort((a,b)=>a.day-b.day||a.start.localeCompare(b.start)),taken=[],kept=[];
 // Two lessons that begin in the same row of the week cannot both be shown. The one that comes first stays.
 for(const x of events2){const clash=kept.some(y=>y.day===x.day&&(y.week===-1||x.week===-1||y.week===x.week)&&y.start<x.end&&x.start<y.end);if(clash)taken.push(x.name);else kept.push(x)}
 return {events:kept,work,rotation:kept.some(x=>x.week>=0)?2:1,anchor:anchor||monday(today),subjects:[...new Map(kept.map(x=>[x.name.toLowerCase(),x.name])).values()],start:all[0]||'',end:all.at(-1)||'',odd,clash:[...new Set(taken)]};
}
