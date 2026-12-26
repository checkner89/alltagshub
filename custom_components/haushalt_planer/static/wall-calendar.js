// The wall display as a pure calendar: a day, a week or a month, together or one column per person.
// This file only draws. Loading, privacy and locks stay in wall-ui.js.
import {el,button} from './wall-widgets.js?v=0.91.0-beta.14';
import {calendarLocalDate,eventAgendaDays,eventBars,barRows} from './calendar-ui.js?v=0.91.0-beta.14';

export const CALENDAR_RANGES=['day','week','month'];
const VIEW={mode:'cards',range:'week',group:'person',tasks:true};
const NEUTRAL='var(--muted)';
const DAY=86400000,shift=(day,n)=>new Date(Date.parse(day+'T00:00:00Z')+n*DAY).toISOString().slice(0,10);
const monday=day=>shift(day,-((new Date(day+'T00:00:00Z').getUTCDay()+6)%7));

export function calendarView(prefs,profile){return {...VIEW,...(prefs?.wall_calendar_view||{}),...(profile?.calendar_view||{})}}
export const calendarOnly=view=>view.mode==='calendar';
// Which calendars are shown and whose they are. A choice made for the wall wins over the account.
export function calendarOwners(p,view,ids){
 if(view.calendars)return {...view.calendars};
 const out=Object.fromEntries(ids.map(id=>[id,''])),saved=p.dashboardLayout?.calendars?.people||{};
 for(const person of p.data?.people||[])for(const id of saved[person.id]||(person.calendar?.entity?[person.calendar.entity]:[]))if(out[id]==='')out[id]=person.id;
 return out;
}
// The days on screen, and the whole weeks that have to be loaded for them.
export function calendarWindow(view,now,today){
 const range=now?.range||view.range,anchor=now?.day||today;
 if(range==='month'){
  const first=anchor.slice(0,8)+'01',start=monday(first),next=new Date(Date.UTC(Number(first.slice(0,4)),Number(first.slice(5,7)),1)).toISOString().slice(0,10);
  const count=Math.ceil((Date.parse(next)-Date.parse(start))/DAY/7)*7;
  return {range,anchor,start,count,days:Array.from({length:count},(_,i)=>shift(start,i))};
 }
 const start=monday(anchor);
 return {range,anchor,start,count:7,days:range==='day'?[anchor]:Array.from({length:7},(_,i)=>shift(start,i))};
}
export function moveCalendar(win,step){
 if(win.range!=='month')return shift(win.anchor,step*(win.range==='day'?1:7));
 return new Date(Date.UTC(Number(win.anchor.slice(0,4)),Number(win.anchor.slice(5,7))-1+step,1)).toISOString().slice(0,10);
}

const clocks=new Map();
function minutes(value,zone){
 if(!clocks.has(zone)){try{clocks.set(zone,new Intl.DateTimeFormat('en-GB',{timeZone:zone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}))}catch{clocks.set(zone,new Intl.DateTimeFormat('en-GB',{timeZone:'UTC',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}))}}
 const [h,m]=clocks.get(zone).format(new Date(value)).split(':').map(Number);return h*60+m;
}
const clock=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
// Clock time of an event in the time zone of Home Assistant, the same in every wall view.
export const eventClock=(value,zone)=>clock(minutes(value,zone));
// Events that overlap share the width. Short ones count as 45 minutes so their name stays readable.
export function calendarLanes(rows){
 const sorted=[...rows].sort((a,b)=>a.from-b.from||b.to-a.to),out=[];let group=[],end=-1;
 const close=()=>{const lanes=[];for(const x of group){let i=lanes.findIndex(v=>v<=x.from);if(i<0)i=lanes.length;lanes[i]=Math.max(x.to,x.from+45);x.lane=i}for(const x of group){x.lanes=lanes.length;out.push(x)}group=[]};
 for(const row of sorted){const x={...row};if(group.length&&x.from>=end){close();end=-1}group.push(x);end=Math.max(end,x.to,x.from+45)}
 close();return out;
}

// ctx: locale, view, now, today, people, tones, events, error, tasks, discreet, avatar(person), change(next)
export function wallCalendar(p,t,ctx){
 const {view,today,people,tones}=ctx,win=calendarWindow(view,ctx.now,today),zone=p.hass?.config?.time_zone||'UTC';
 // Month and day names come from the interface language itself, also in the languages added by translation.
 const spoken=String(p.hass?.locale?.language||p.hass?.language||''),named=ctx.locale==='de'?'de-DE':/^en/.test(spoken)||!/^[a-z]{2}/.test(spoken)?'en-GB':spoken;
 const date=(day,options)=>new Intl.DateTimeFormat(named,{timeZone:'UTC',...options}).format(new Date(day+'T12:00:00Z'));
 const range=(a,b)=>new Intl.DateTimeFormat(named,{timeZone:'UTC',day:'numeric',month:'long'}).formatRange(new Date(a+'T12:00:00Z'),new Date(b+'T12:00:00Z'));
 const tone=id=>{const i=(p.data?.people||[]).findIndex(x=>x.id===id);return i<0?NEUTRAL:tones[i%tones.length][1]};
 const hidden=new Set(ctx.now?.hidden||[]),known=new Set((p.data?.people||[]).map(x=>x.id)),shownPeople=new Set(people.map(x=>x.id));
 const owner=id=>{const person=ctx.owners[id];return person&&known.has(person)?person:''};
 const owned=new Set(Object.keys(ctx.owners).map(owner).filter(Boolean)),shared=Object.keys(ctx.owners).some(id=>!owner(id));
 const visible=id=>(!id||shownPeople.has(id))&&!hidden.has(id);
 const entries=[];
 for(const row of ctx.events||[]){
  const person=owner(row.calendar);if(!visible(person))continue;
  const allDay=row.start.length===10,title=ctx.discreet?t('Belegt','Busy'):row.summary||t('Ohne Titel','Untitled'),first=calendarLocalDate(row.start,zone),last=calendarLocalDate(row.end,zone);
  for(const day of eventAgendaDays(row,win.days,zone)){
   const from=day===first?minutes(row.start,zone):0,to=day===last?minutes(row.end,zone):1440,whole=allDay||from===0&&to===1440;
   entries.push({person,title,day,whole,from:whole?0:from,to:whole?1440:Math.max(to,from+1),kind:'event',starts:day===first,row});
  }
 }
 const showTasks=view.tasks&&win.range!=='month'&&!ctx.discreet;
 if(showTasks)for(const row of ctx.tasks||[]){const person=known.has(row.person)?row.person:'';if(win.days.includes(row.date)&&visible(person))entries.push({person,title:row.name,day:row.date,whole:true,from:0,to:1440,kind:'task',done:!!row.done})}
 entries.sort((a,b)=>Number(b.whole)-Number(a.whole)||(a.kind>b.kind?1:a.kind<b.kind?-1:0)||a.from-b.from||a.title.localeCompare(b.title));

 const chip=(x,time=true)=>{
  const n=el(p,'div',null,'wall-cal-event'+(x.kind==='task'?' is-task':'')+(x.done?' is-done':''));n.style.setProperty('--wall-event',tone(x.person));n.dataset.wallPattern=String(Math.max(0,(p.data?.people||[]).findIndex(y=>y.id===x.person))%6);
  if(x.kind==='task'){const mark=el(p,'span',x.done?'✓':'','wall-cal-check');mark.setAttribute('aria-hidden','true');n.append(mark);if(x.done)n.append(el(p,'span',t('Erledigt:','Done:'),'sr-only'))}
  else if(!x.whole&&time)n.append(el(p,'span',x.starts?clock(x.from):t('bis','until')+' '+clock(x.to),'wall-cal-time'));
  n.append(el(p,'span',x.title,'wall-cal-name'));n.title=x.title;return n;
 };
 // Events over several days are one bar instead of the same name on every day.
 const barsOf=(rows,limit=3)=>win.range==='day'?[]:eventBars([...new Set(rows.filter(x=>x.row).map(x=>x.row))],win.days,zone,limit);
 const barred=(bars,x,index)=>bars.some(b=>b.row===x.row&&b.week===Math.floor(index/7)&&b.from<=index%7&&index%7<=b.to);
 const long=(b,first=0,line=0)=>{const x=entries.find(y=>y.row===b.row),n=chip(x);n.classList.add('wall-cal-bar-event');n.classList.toggle('goes-on',b.after);n.classList.toggle('came-before',b.before);n.style.setProperty('--lane',String(b.lane));n.style.gridColumn=(first+b.from+1)+' / span '+(b.to-b.from+1);if(line)n.style.gridRow=String(line);return n};
 const space=count=>{const n=el(p,'span',null,'wall-cal-space');n.setAttribute('aria-hidden','true');n.style.setProperty('--bars',String(count));return n};
 const root=el(p,'section',null,'wall-calendar');root.dataset.wallCalendar=win.range;root.lang=ctx.locale;root.setAttribute('aria-label',t('Kalender','Calendar'));

 // ---- bar: where am I, how much do I see, who is shown
 const bar=el(p,'div',null,'wall-cal-bar'),steps=el(p,'div',null,'wall-cal-steps'),ranges=el(p,'div',null,'segmented');
 const focusable=(b,id)=>{b.dataset.wallFocus='cal-'+id;return b};
 const go=(symbol,name,step)=>{const b=focusable(button(p,symbol,()=>ctx.change({...ctx.now,range:win.range,day:moveCalendar(win,step)}),'wall-cal-step'),step<0?'back':'next');b.setAttribute('aria-label',name);return b};
 const now=focusable(button(p,t('Heute','Today'),()=>ctx.change({...ctx.now,range:win.range,day:today})),'today');now.disabled=win.days.includes(today)&&win.anchor.slice(0,7)===today.slice(0,7);
 steps.append(go('‹',t('Zurück','Back'),-1),now,go('›',t('Weiter','Next'),1));
 const last=win.days.at(-1),label=win.range==='day'?date(win.anchor,{weekday:'long',day:'numeric',month:'long'}):win.range==='month'?date(win.anchor,{month:'long',year:'numeric'}):range(win.start,last);
 const heading=el(p,'h2',label);heading.setAttribute('aria-live','polite');
 ranges.setAttribute('role','group');ranges.setAttribute('aria-label',t('Zeitraum','Range'));
 for(const [id,de,en] of [['day','Tag','Day'],['week','Woche','Week'],['month','Monat','Month']]){const b=focusable(button(p,t(de,en),()=>ctx.change({...ctx.now,range:id,day:win.anchor}),id===win.range?'active':''),id);b.setAttribute('aria-pressed',String(id===win.range));ranges.append(b)}
 bar.append(steps,heading,ranges);root.append(bar);
 const members=people.filter(x=>owned.has(x.id)||showTasks&&(ctx.tasks||[]).some(r=>r.person===x.id));
 const everyone={id:'',name:t('Alle','Everyone')};
 if(members.length){
  const row=el(p,'div',null,'wall-cal-people');row.setAttribute('role','group');row.setAttribute('aria-label',t('Personen ein- und ausblenden','Show and hide people'));
  for(const person of [...members,...(shared?[everyone]:[])]){
   const on=!hidden.has(person.id),b=focusable(button(p,'',()=>{const next=new Set(hidden);if(on)next.add(person.id);else next.delete(person.id);ctx.change({...ctx.now,range:win.range,day:win.anchor,hidden:[...next]})},'wall-cal-person'),'person-'+(person.id||'all'));
   b.setAttribute('aria-pressed',String(on));b.style.setProperty('--wall-event',tone(person.id));const dot=el(p,'span',on?'✓':'','wall-cal-check');dot.setAttribute('aria-hidden','true');b.append(dot,el(p,'span',person.name));row.append(b);
  }
  root.append(row);
 }
 const note=ctx.error?t('Ein Kalender antwortet gerade nicht. Seine Termine fehlen hier.','One calendar is not answering right now. Its appointments are missing here.'):!Object.keys(ctx.owners).length?t('Noch keine Kalender gewählt. Lege sie unter Live anpassen fest.','No calendars chosen yet. Pick them under Arrange live.'):ctx.events?'':t('Lädt …','Loading …');
 if(note){const n=el(p,'p',note,'wall-cal-note');n.setAttribute('role','status');root.append(n)}

 const columns=[...members.filter(x=>!hidden.has(x.id)),...((shared||entries.some(x=>!x.person))&&!hidden.has('')?[everyone]:[])];
 const byPerson=view.group==='person'&&members.length>0&&win.range!=='month'&&columns.length>0;
 const personHead=person=>{
  const n=el(p,'div',null,'wall-cal-owner');n.style.setProperty('--wall-event',tone(person.id));const avatar=el(p,'span',person.id?(person.name||'?').trim().charAt(0).toUpperCase():'★','wall-avatar');avatar.setAttribute('aria-hidden','true');if(person.id)ctx.avatar(avatar,person);
  n.append(avatar,el(p,'strong',person.name));return n;
 };
 const dayHead=day=>{const n=el(p,'div',null,'wall-cal-day'+(day===today?' is-today':''));n.append(el(p,'span',date(day,{weekday:'short'})),el(p,'strong',date(day,{day:'numeric'})));n.setAttribute('aria-label',date(day,{weekday:'long',day:'numeric',month:'long'})+(day===today?', '+t('heute','today'):''));n.setAttribute('role','columnheader');return n};

 if(win.range==='month'){
  // As many names as fit into a day without cutting one off.
  const fits=Math.max(1,Math.min(6,Math.floor(((ctx.height-330)/(win.count/7)-40)/24))),grid=el(p,'div',null,'wall-cal-month');grid.style.setProperty('--wall-weeks',String(win.count/7));
  for(const day of win.days.slice(0,7))grid.append(el(p,'div',date(day,{weekday:'short'}),'wall-cal-weekday'));
  const bars=barsOf(entries,Math.min(3,fits));
  for(const [index,day] of win.days.entries()){
   const rows=entries.filter(x=>x.day===day),week=Math.floor(index/7),used=barRows(bars,week,index%7),single=rows.filter(x=>!barred(bars,x,index)),room=Math.max(0,fits-used),cell=focusable(button(p,'',()=>ctx.change({...ctx.now,range:'day',day}),'wall-cal-cell'+(day===today?' is-today':'')+(day.slice(0,7)!==win.anchor.slice(0,7)?' is-outside':'')),day);
   cell.setAttribute('aria-label',date(day,{weekday:'long',day:'numeric',month:'long'})+': '+(rows.length?rows.map(x=>(x.whole?'':clock(x.from)+' ')+x.title).join(', '):t('keine Termine','no appointments')));
   const top=el(p,'span',null,'wall-cal-cell-head');top.append(el(p,'strong',date(day,{day:'numeric'})));if(single.length>room)top.append(el(p,'span','+ '+(single.length-room),'wall-cal-more'));
   cell.append(top);if(used)cell.append(space(used));for(const x of single.slice(0,room))cell.append(chip(x,false));cell.style.gridArea=(week+2)+' / '+(index%7+1);grid.append(cell);
  }
  // The day below already reads the names out.
  for(const b of bars){const n=long(b,0,b.week+2);n.setAttribute('aria-hidden','true');grid.append(n)}
  root.append(grid);return root;
 }
 if(win.range==='week'&&byPerson){
  const grid=el(p,'div',null,'wall-cal-matrix');grid.setAttribute('role','table');grid.setAttribute('aria-label',t('Woche nach Personen','Week by person'));
  const head=el(p,'div',null,'wall-cal-line');head.setAttribute('role','row');const corner=el(p,'div',null,'wall-cal-corner');corner.setAttribute('role','columnheader');corner.append(el(p,'span',t('Person','Person'),'sr-only'));head.append(corner,...win.days.map(dayHead));grid.append(head);
  for(const person of columns){
   const line=el(p,'div',null,'wall-cal-line'),name=personHead(person);line.setAttribute('role','row');name.setAttribute('role','rowheader');line.append(name);
   const own=entries.filter(e=>e.person===person.id),bars=barsOf(own);
   for(const [index,day] of win.days.entries()){const cell=el(p,'div',null,'wall-cal-slot'+(day===today?' is-today':'')),used=barRows(bars,0,index);cell.setAttribute('role','cell');cell.style.gridArea='1 / '+(index+2);if(used)cell.append(space(used));for(const x of own.filter(e=>e.day===day))cell.append(barred(bars,x,index)?el(p,'span',x.title,'sr-only'):chip(x));line.append(cell)}
   for(const b of bars){const n=long(b,1,1);n.setAttribute('aria-hidden','true');line.append(n)}
   grid.append(line);
  }
  grid.tabIndex=0;root.append(grid);return root;
 }
 // Day, or a week for everyone together: a time axis with one column per person or per day.
 const lanes=byPerson?columns.map(person=>({head:personHead(person),rows:entries.filter(x=>x.person===person.id),day:win.days[0]})):win.days.map(day=>({head:dayHead(day),rows:entries.filter(x=>x.day===day),day}));
 const timed=lanes.flatMap(l=>l.rows.filter(x=>!x.whole)),from=Math.min(420,...timed.map(x=>Math.floor(x.from/60)*60)),to=Math.max(1260,...timed.map(x=>Math.min(1440,Math.ceil(Math.max(x.to,x.from+45)/60)*60))),span=to-from;
 const grid=el(p,'div',null,'wall-cal-time-grid');grid.style.setProperty('--wall-columns-count',String(lanes.length));grid.style.setProperty('--wall-hours',String(span/60));grid.tabIndex=0;grid.setAttribute('role','group');grid.setAttribute('aria-label',label);
 const heads=el(p,'div',null,'wall-cal-heads');heads.append(el(p,'span'));for(const lane of lanes){lane.head.removeAttribute('role');heads.append(lane.head)}
 const whole=el(p,'div',null,'wall-cal-whole');whole.append(el(p,'span',lanes.some(l=>l.rows.some(x=>x.whole))?t('Ganztägig','All day'):'','wall-cal-hour-name'));
 const bars=win.range==='week'?barsOf(entries):[];
 for(const [index,lane] of lanes.entries()){const box=el(p,'div'),used=barRows(bars,0,index);box.style.gridArea='1 / '+(index+2);if(used)box.append(space(used));for(const x of lane.rows.filter(r=>r.whole&&!barred(bars,r,index)))box.append(chip(x));whole.append(box)}
 for(const b of bars)whole.append(long(b,1,1));
 const body=el(p,'div',null,'wall-cal-hours'),axis=el(p,'div',null,'wall-cal-axis');
 for(let hour=from;hour<to;hour+=120){const n=el(p,'span',clock(hour));n.style.top=(hour-from)/span*100+'%';axis.append(n)}
 body.append(axis);
 const current=Number.isFinite(ctx.minute)?ctx.minute:minutes(new Date().toISOString(),zone);
 for(const [index,lane] of lanes.entries()){
  const column=el(p,'div',null,'wall-cal-column'+(lane.day===today?' is-today':''));
  for(const x of calendarLanes(lane.rows.filter(r=>!r.whole&&!barred(bars,r,index)))){const n=chip(x);n.classList.toggle('is-short',x.to-x.from<75);n.style.top=(x.from-from)/span*100+'%';n.style.height=(Math.min(to,Math.max(x.to,x.from+45))-x.from)/span*100+'%';n.style.left=x.lane/x.lanes*100+'%';n.style.width=100/x.lanes+'%';column.append(n)}
  if(lane.day===today&&current>=from&&current<=to){const line=el(p,'span',null,'wall-cal-now');line.setAttribute('aria-hidden','true');line.style.top=(current-from)/span*100+'%';column.append(line)}
  body.append(column);
 }
 grid.append(heads,whole,body);root.append(grid);
 // Open at the current time, and stay where someone scrolled to.
 const place=win.range+win.anchor,at=ctx.scroll?.place===place?ctx.scroll.top:null;
 (p.ownerDocument.defaultView?.requestAnimationFrame||(fn=>fn()))(()=>{body.scrollTop=at??(win.days.includes(today)?(current-from-60)/span*body.scrollHeight:0);body.addEventListener('scroll',()=>{if(ctx.scroll&&body.isConnected){ctx.scroll.place=place;ctx.scroll.top=body.scrollTop}},{passive:true})});
 return root;
}
