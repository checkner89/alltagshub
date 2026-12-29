// The look back on the year, told in front of your own home: a few chapters, a guess here and there,
// and with every chapter one more window lights up. The start page offers it from New Year's Eve to
// 6 January, the statistics page for as long as something is known about a year. The server counts and
// decides what this person may see. Guesses are only for fun, nothing is scored or stored.
import {el,button} from './wall-widgets.js?v=0.93.0-beta.1';
import {rowMenu} from './menu-ui.js?v=0.93.0-beta.1';
import {formatMoney} from './money.js?v=0.93.0-beta.1';
import {distance,distanceUnit} from './units.js?v=0.93.0-beta.1';
import {speech} from './flat-parts.js?v=0.93.0-beta.1';
import {homeType} from './household-words.js?v=0.93.0-beta.1';
import {at,building,dot,fir,line,oval,rect,shape,star} from './house-scene.js?v=0.93.0-beta.1';

const states=new WeakMap(),installed=new WeakSet();
/** Which year is on, and where: `home` for the start page, `stats` for the statistics page. */
export function reviewSeason(today){
 const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(today||''));if(!m)return null;
 const year=+m[1],month=+m[2],day=+m[3];
 if(month===12)return {year,home:day>=30,stats:true};
 if(month===1)return {year:year-1,home:day<=6,stats:true};
 return null;
}
const language=p=>{const v=p.hass?.locale?.language||p.hass?.language||p.getAttribute?.('lang')||'en';try{return Intl.getCanonicalLocales(v)[0]}catch{return 'en'}};
const number=(p,n)=>new Intl.NumberFormat(language(p),{maximumFractionDigits:0}).format(n);
const dateText=(p,iso,options)=>new Intl.DateTimeFormat(language(p),{timeZone:'UTC',...options}).format(new Date(iso+'T12:00:00Z'));
const dayText=(p,iso)=>dateText(p,iso,{day:'numeric',month:'long'});
const monthText=(p,year,i,month)=>dateText(p,year+'-'+String(i+1).padStart(2,'0')+'-15',{month});

// ---- the pictures --------------------------------------------------------------------------------------------
const GOLD='#ffdc7d',CREAM='#fff1cd',DEEP='#143341',RED='#bc5338',PINE='#286156',rep=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join(''),mv=(kind,x,d='')=>'<g class="hs-m hs-'+kind+'"'+(d?' style="--d:'+d+'s"':'')+'>'+x+'</g>';
const KITCHEN=()=>rect(-800,371,2000,200,'#a85b3f')+rect(-800,365,2000,12,'#f0aa68')+rep(3,i=>mv('glow',shape('M'+(198+i*53)+' 223q-27 -24 0 -54t0 -58q40 30 12 60t-12 52',CREAM),-i))+shape('M177 261L94 111Q91 92 110 107L214 260Z','#c78e52')+rect(85,263,330,32,DEEP,12)+shape('M122 243H378V325Q378 368 326 368H174Q122 368 122 325Z',RED)+oval(250,243,128,30,'#ffebbc')+oval(250,247,120,21,'#fcb446')+rep(8,i=>dot(166+i*24,244+Math.sin(i*28)*8,4,PINE))+rect(132,279,236,10,CREAM)+dot(390,370,40,'#ffac49')+dot(354,371,33,'#f59631')+dot(420,372,31,'#e98726')+shape('M384 342q-8 -22 11 -35l9 5q-14 14 -11 31Z',PINE);
const ROAD=()=>shape('M-800 438L1200 318V600H-800Z',DEEP)+'<path d="M-800 490L1200 370" stroke="'+CREAM+'" stroke-width="4" stroke-dasharray="23 17"/>'+fir(40,372,2)+fir(440,350,2.1)+at(52,147,1,mv('bob',rect(124,29,127,34,'#cb7343',8)+rect(145,23,84,8,DEEP)+shape('M34 137L80 71Q85 61 98 61H245L305 126L350 136Q365 138 365 156V203H20V163Q20 145 34 137Z','#ffbc4c')+shape('M68 127L101 77H170V127ZM187 77H237L280 127H187Z',DEEP)+rect(24,163,339,9,CREAM)+dot(350,150,10,CREAM)+rect(188,135,25,5,DEEP))+[87,292].map(x=>dot(x,199,39,DEEP)+dot(x,199,21,CREAM)+dot(x,199,12,'#819c9b')).join(''));
const MARKET=()=>shape('M-800 383H0L500 342H1200V600H-800Z','#ebead7')+rect(89,196,322,202,'#c27b49',8)+rect(115,214,270,120,DEEP)+rep(8,i=>dot(137+i*32,310+Math.sin(i*31)*9,20,[RED,GOLD,'#a8c460'][i%3]))+rect(100,317,300,18,'#965033',4)+rep(7,i=>rect(75+50*i,132,50,106,i%2?CREAM:RED,22))+rect(75,140,350,48,CREAM)+rep(4,i=>rect(75+i*100,140,50,48,RED))+rect(78,128,344,16,DEEP,8)+rect(116,347,268,36,CREAM,6)+rep(5,i=>dot(160+i*45,365,8,[RED,'#a8c460',GOLD][i%3]));
const WASHING=()=>fir(27,415,1.9)+fir(488,417,2)+line('M-500 21L0 148Q250 259 500 148L1000 21','#142f3a',5)+rep(3,i=>at(46+145*i,i===1?202:184,1,mv('flag',shape('M3 16L38 0Q61 37 84 0L119 16L140 63L108 77L101 61V157H21V61L14 76L-17 63Z',[GOLD,'#f08962',CREAM][i])+rect(26,-13,9,38,'#80543e',2)+rect(87,-13,9,38,'#80543e',2)+star(60,79,2.1))));
const HOME=(home,lit)=>shape('M-800 412Q100 380 250 402T700 398L1200 412V600H-800Z','#e7eee0')+shape('M236 402Q300 428 196 600H330Q372 416 264 402Z','#94bcb6')+fir(66,404,1.75)+fir(434,400,1.5)+at(250,400,home==='apartment'?1.5:1.62,building(home,lit,true,false))+fir(20,440,1.2)+fir(476,440,1.1);
const SKY=party=>dot(102,95,52,'#ffdea327')+dot(102,95,35,CREAM)+rep(64,i=>dot((i*97)%1100-300,20+i*117%270,1+i%2,CREAM))+mv('glow',star(-60,112,1)+star(560,72,1.1)+star(190,72,.8)+star(420,109,1.3)+star(64,195,1)+star(292,42,.8))+shape('M-800 310H0L100 192L196 301L293 235L352 290L454 202L500 249L600 286H1200V600H-800Z','#507f83')+shape('M-800 333H0Q72 277 199 341T500 294L599 338H1200V600H-800Z','#a3c6ba')+(party?rep(3,i=>mv('burst',rep(12,j=>dot([214,318,420][i]+44*Math.sin(j*.524),[92,56,128][i]+44*Math.cos(j*.524),3,j%2?GOLD:'#ff9070')),i*.3)):'');
const SCENES={kitchen:KITCHEN,shopping:MARKET,car:ROAD,habits:WASHING};
export function yearScene(id,home,lit){return '<svg viewBox="0 0 500 480" preserveAspectRatio="xMidYMax slice" focusable="false"><defs><radialGradient id="hs-shine"><stop stop-color="#ffe595"/><stop offset="1" stop-color="#ffbb39" stop-opacity="0"/></radialGradient></defs>'+SKY(id==='end')+(SCENES[id]?.()||HOME(home,lit))+rep(44,i=>'<g transform="translate('+(i*157%1000-250)+' '+((i*139)%360)+')">'+mv('fall',dot(0,0,1+i%3,'#ffffffb0'),-(i*2.7%9))+'</g>')+'</svg>'}

// ---- the story -----------------------------------------------------------------------------------------------
const fill=(text,values)=>text.replace(/\{(\w+)\}/g,(m,k)=>values[k]??m);
// Three plausible numbers, always in the same places for the same year, so the page does not jump when it is drawn again.
export function guesses(value){
 const gap=Math.max(1,Math.round(value*.2)),wrong=value-gap*2>0&&value%3===2?[value-gap*2,value-gap]:value-gap>0&&value%3?[value-gap,value+gap]:[value+gap,value+gap*2];
 return [value,...wrong].sort((a,b)=>a-b);
}
/** The chapters. Every one stands for something that really happened, so quiet areas leave none. Texts are finished sentences in the language of the person. */
export function reviewPages(p,say,data){
 const pages=[],main=data.household||data.personal||{total:0,months:[]},alone=!data.household||(p.data?.people||[]).filter(x=>x.active!==false).length<2,year=data.year,n=v=>number(p,v),lines=(...rows)=>rows.filter(Boolean),times=v=>n(v)+'\u00a0×',we=(solo,all)=>alone?solo:all;
 const since=iso=>iso?fill(say('Gezählt seit dem {day}.','Counted since {day}.'),{day:dayText(p,iso)}):'';
 const flat=homeType(p)==='apartment';
 if(main.total>0){
  const total=main.total,parts=total>=20;
  pages.push({id:'tasks',scene:'tasks',kicker:say('Am Küchentisch','At the Kitchen Table'),title:parts?say('Wie viel war los?','How Busy Was It?'):fill(say('{n} Aufgaben erledigt.','{n} Tasks Done.'),{n:n(total)}),
   quiz:parts?{ask:we(say('Wie viele Aufgaben hast du abgehakt?','How many tasks did you tick off?'),say('Wie viele Aufgaben habt ihr abgehakt?','How many tasks did you all tick off?')),options:guesses(total).map(v=>[v===total,n(v)]),
    answer:fill(we(say('Du hast {n} Aufgaben erledigt.','You finished {n} tasks.'),say('Ihr habt {n} Aufgaben erledigt.','Together you finished {n} tasks.')),{n:n(total)})+(main.weekly>1?' '+fill(say('Das sind rund {n} pro Woche.','That is about {n} a week.'),{n:n(main.weekly)}):'')}:null,
   facts:lines([say('Monate mit Aufgaben','Months with tasks'),fill(say('{n} von 12','{n} of 12'),{n:n(main.months.filter(Boolean).length)})],main.best?.count>1&&[say('Am meisten an einem Tag','Most in one day'),dayText(p,main.best.date)+':\u00a0'+n(main.best.count)],main.week?.count>1&&[say('Stärkste Woche','Busiest week'),fill(say('ab {day}','from {day}'),{day:dayText(p,main.week.start)})+':\u00a0'+n(main.week.count)],!alone&&data.personal?.total>0&&[say('Davon von dir','Done by you'),n(data.personal.total)],main.goals>0&&[say('Gemeinsame Ziele erreicht','Shared goals reached'),n(main.goals)])});
 }
 const top=Math.max(0,...main.months),tops=main.months.flatMap((v,i)=>v===top&&v?[i]:[]);
 if(main.months.filter(Boolean).length>1){
  const names=tops.map(i=>monthText(p,year,i,'long')),lead=tops.length===1?fill(say('{month} ganz vorn.','{month} Leads the Way.'),{month:names[0]}):tops.length===2?fill(say('{one} und {two} vorn.','{one} and {two} in Front.'),{one:names[0],two:names[1]}):fill(say('{n} Monate gleichauf.','{n} Months Level.'),{n:n(tops.length)});
  pages.push({id:'months',scene:'months',kicker:say('Monat für Monat','Month by Month'),title:lead,text:say('Tippe auf einen Monat, um ihn anzusehen.','Tap a month to take a closer look.'),months:main.months,tops,first:tops[0],month:i=>{
   const v=main.months[i],d=main.detail?.[i],own=!alone&&data.personal?data.personal.months[i]:0,out=[];
   out.push(v===0?say('In diesem Monat ist nichts eingetragen.','Nothing was recorded in this month.'):own>0?fill(say('{n} Aufgaben, davon {own} von dir.','{n} tasks, {own} of them by you.'),{n:n(v),own:n(own)}):v===1?say('Eine Aufgabe.','One task.'):fill(say('{n} Aufgaben.','{n} tasks.'),{n:n(v)}));
   if(d?.days?.length===1)out.push(fill(say('Am {day} waren es {n}.','There were {n} on {day}.'),{day:dayText(p,year+'-'+String(i+1).padStart(2,'0')+'-'+String(d.days[0]).padStart(2,'0')),n:n(d.peak)}));
   else if(d?.days?.length>1)out.push(fill(say('An {days} Tagen waren es jeweils {n}.','On {days} days there were {n} each.'),{days:n(d.days.length),n:n(d.peak)}));
   if(d?.several>1&&d.several!==d.days?.length)out.push(fill(say('An {days} Tagen war mehr als eine Sache los.','On {days} days more than one thing got done.'),{days:n(d.several)}));
   return out;
  }});
 }
 const habits=main.tasks||[];
 if(habits.length){
  const pick=habits[1]||habits[0],quiz=pick.count>=5;
  pages.push({id:'habits',scene:'habits',kicker:say('Auf der Leine','On the Line'),title:quiz?say('Noch eine Runde?','Another Round?'):say('Kam oft dran.','Came Up Often.'),
   quiz:quiz?{ask:fill(say('Wie oft wurde „{name}“ erledigt?','How often was “{name}” done?'),{name:pick.name}),options:guesses(pick.count).map(v=>[v===pick.count,times(v)]),answer:fill(say('{n} Mal wurde „{name}“ erledigt.','“{name}” was done {n} times.'),{n:n(pick.count),name:pick.name})}:null,
   facts:habits.map(x=>[x.name,times(x.count)]),hideFacts:quiz,note:[main.share>0&&habits.length===3?fill(say('Zusammen sind das {n} Prozent aller Aufgaben.','Together that is {n} percent of all tasks.'),{n:n(main.share)}):'',main.since>year+'-01-01'?since(main.since):''].filter(Boolean).join(' ')});
 }
 const k=data.kitchen;
 if(k&&(k.cooked>0||k.planned_days>0)){
  const dish=k.top,others=k.others||[],quiz=dish&&others.length>0&&k.cooked>0,options=quiz?[dish.name,...others]:[];if(quiz&&dish.count%3)options.push(...options.splice(0,dish.count%3));
  pages.push({id:'kitchen',scene:'kitchen',kicker:say('Aus der Küche','From the Kitchen'),title:quiz?say('Was köchelte da?','What Was Simmering?'):dish?dish.name+'.':say('Das kam auf den Tisch.','This Was on the Table.'),
   quiz:quiz?{ask:say('Welches Rezept wurde am häufigsten gekocht?','Which recipe was cooked most often?'),options:options.map(x=>[x===dish.name,x]),answer:fill(say('{name} kam {n} Mal auf den Tisch.','{name} was on the table {n} times.'),{name:dish.name,n:n(dish.count)})}:null,
   facts:lines(!quiz&&dish&&[k.cooked?say('So oft gekocht','Times cooked'):say('So oft im Essensplan','Times on the meal plan'),times(dish.count)],k.planned_days>0&&[say('Tage mit Essensplan','Days with a meal plan'),n(k.planned_days)],k.cooked>0&&[say('Als gekocht eingetragen','Marked as cooked'),n(k.cooked)],k.recipes>1&&[say('Verschiedene Rezepte','Different recipes'),n(k.recipes)],k.season>0&&[say('Davon passend zur Saison','Of those, in season'),n(k.season)])});
 }
 const s=data.shopping;
 if(s&&(s.count>0||s.ticked>0||s.restocks>0)){
  const big=s.ticked>0?s.ticked:s.count||s.restocks;
  pages.push({id:'shopping',scene:'shopping',kicker:say('Einkauf und Vorräte','Shopping and Pantry'),big:n(big),title:s.ticked>0?say('Artikel abgehakt.','Items Ticked Off.'):s.count>0?say('Einkäufe eingetragen.','Shopping Trips Noted.'):say('Mal von allein nachbestellt.','Automatic Restocks.'),
   text:s.restock?fill(say('„{name}“ kam {n} Mal von allein auf die Liste, weil der Vorrat zur Neige ging.','“{name}” got onto the list {n} times by itself because it was running low.'),{name:s.restock.name,n:n(s.restock.count)}):s.ticked>0&&s.restocks>1?fill(say('{n} Mal kam etwas von allein auf die Liste, weil der Vorrat zur Neige ging.','{n} times something got onto the list by itself because it was running low.'),{n:n(s.restocks)}):'',
   facts:lines(s.ticked>0&&s.count>0&&[say('Einkäufe eingetragen','Shopping trips noted'),n(s.count)],s.store&&[say('Am häufigsten bei','Most often at'),s.store.name+', '+times(s.store.count)],s.item&&[say('Am häufigsten auf dem Bon','Most often on the receipt'),s.item.name]),cents:s.cents,note:since(s.since)});
 }
 const v=data.vehicles;
 if(v&&v.stops>0){
  const cars=v.cars||[],one=cars.length===1?cars[0]:null,quiet=cars.filter(c=>c.km<=0&&c.name).map(c=>c.name);
  pages.push({id:'car',scene:'car',kicker:say('Unterwegs','On the Road'),big:v.km>0?n(distance(v.km))+'\u00a0'+distanceUnit():n(v.stops),title:v.km>0?say('Mehr auf dem Tacho.','More on the Clock.'):say('Mal getankt oder geladen.','Times Refuelled or Charged.'),
   text:v.km>0&&one?fill(say('Vom Kilometerstand am {from} bis zu dem am {to}.','From the reading on {from} to the one on {to}.'),{from:dayText(p,one.from),to:dayText(p,one.to)}):v.km>0?say('Je Fahrzeug vom ersten bis zum letzten Kilometerstand des Jahres.','For each vehicle from the first to the last reading of the year.'):say('Für eine Strecke braucht es zwei Kilometerstände im selben Jahr.','A distance needs two readings in the same year.'),
   facts:lines(...(cars.length>1?cars.filter(c=>c.km>0).map(c=>[c.name||say('Fahrzeug','Vehicle'),n(distance(c.km))+'\u00a0'+distanceUnit()]):[]),v.km>0&&[say('Getankt oder geladen','Refuelled or charged'),times(v.stops)],v.services>0&&[say('Service erledigt','Services done'),n(v.services)]),cents:v.cents,note:v.km>0&&quiet.length?fill(say('Für {name} gibt es nur einen Kilometerstand, deshalb fehlt die Strecke.','There is only one reading for {name}, so the distance is missing.'),{name:quiet.join(', ')}):''});
 }
 const c=data.care;
 if(c&&(c.done>0||c.bookings>0))pages.push({id:'care',scene:'care',kicker:say('Hinter den Kulissen','Behind the Scenes'),title:c.done>0?say('Leise erledigt.','Quietly Done.'):say('Gut abgesprochen.','Well Arranged.'),text:c.done>0?say('Auch das lief nebenbei. Wartungen zählen hier getrennt von den Aufgaben.','This happened along the way. Maintenance is counted separately from tasks.'):'',
  facts:lines(...c.items.map(x=>[x.name,times(x.count)]),c.bookings>0&&[say('Reservierungen','Bookings'),n(c.bookings)])});
 const j=data.trips;
 if(j?.count>0)pages.push({id:'trips',scene:'car',kicker:say('Einmal raus','Out and About'),big:n(j.count),title:j.count===1?say('Reise zusammen geplant.','Trip Planned Together.'):say('Reisen zusammen geplant.','Trips Planned Together.'),text:'',
  facts:lines(...j.items.map(x=>[x.name,x.nights===1?say('1 Nacht','1 night'):fill(say('{n} Nächte','{n} nights'),{n:n(x.nights)})]),j.count>1&&[say('Nächte unterwegs','Nights away'),n(j.nights)])});
 // Three things for the card at the end. Names of people and amounts never get there, and every line can be left out.
 const keep=lines(j?.count>0&&[j.count===1?say('Unsere Reise','Our trip'):say('Unsere Reisen','Our trips'),n(j.count)+' · '+(j.nights===1?say('1 Nacht','1 night'):fill(say('{n} Nächte','{n} nights'),{n:n(j.nights)}))],top>0&&tops.length&&[tops.length>1?say('Stärkste Monate','Busiest months'):say('Stärkster Monat','Busiest month'),(tops.length>2?n(tops.length):tops.map(i=>monthText(p,year,i,'long')).join(', '))+' · '+n(top)],habits[0]&&[say('Häufigste Aufgabe','Most frequent task'),habits[0].name+' · '+times(habits[0].count)],k?.top&&k.cooked>0&&[say('Am häufigsten gekocht','Cooked most often'),k.top.name+' · '+times(k.top.count)],s?.ticked>0&&[say('Artikel abgehakt','Items ticked off'),n(s.ticked)],k?.planned_days>0&&[say('Tage mit Essensplan','Days with a meal plan'),n(k.planned_days)],v?.km>0&&[say('Unterwegs','On the road'),n(distance(v.km))+'\u00a0'+distanceUnit()],s?.count>0&&[say('Einkäufe','Shopping trips'),n(s.count)],c?.done>0&&[say('Wartungen','Maintenance'),n(c.done)]).slice(0,3);
 const quizzes=pages.filter(x=>x.quiz).length;
 pages.unshift({id:'start',scene:'start',kicker:say('Jahresrückblick','Year in Review')+' '+year,title:we(say('Bei dir brennt Licht.','Your Lights Are On.'),say('Bei euch brennt Licht.','Your Lights Are On.')),
  text:flat?say('Was ist von diesem Jahr geblieben? Mit jedem Kapitel wird es in der Wohnung heller.','What stayed from this year? With every chapter your flat gets a little brighter.'):say('Was ist von diesem Jahr geblieben? Mit jedem Kapitel wird es im Haus heller.','What stayed from this year? With every chapter the house gets a little brighter.'),
  more:quizzes?quizzes>1?fill(say('{n} Schätzfragen sind dabei. Du kannst jede überspringen.','There are {n} guesses along the way. You can skip each one.'),{n:n(quizzes)}):say('Eine Schätzfrage ist dabei. Du kannst sie überspringen.','There is one guess along the way. You can skip it.'):'',
  note:data.preview?say('Bis jetzt ist noch wenig eingetragen. Mit der Zeit wird mehr daraus.','Little has been recorded so far. More will come with time.'):data.final?(main.first>year+'-01-31'?fill(say('Mit dabei seit dem {day}.','With you since {day}.'),{day:dayText(p,main.first)}):''):fill(say('Stand heute, {day}. Das Jahr läuft noch.','As of today, {day}. The year is still running.'),{day:dayText(p,data.until)})});
 pages.push({id:'end',scene:'end',kicker:fill(say('Erinnerung an {year}','Memory of {year}'),{year}),title:we(say('Dein Jahr zu Hause.','Your Year at Home.'),say('Unser Jahr zu Hause.','Our Year at Home.')),text:data.final?fill(say('Alle Fenster leuchten. Auf ein gutes {year}!','Every window is lit. Here’s to a good {year}!'),{year:year+1}):say('Alle Fenster leuchten. Zum Jahreswechsel ist der Rückblick komplett.','Every window is lit. The review is complete when the year is over.'),keep,end:true});
 return pages;
}
// A page of its own for the printer: the picture, the year and the lines that were left on.
function printCard(p,say,data,page,rows,colors,love){
 const view=p.ownerDocument.defaultView,w=view.open('','_blank');if(!w)return false;w.opener=null;const d=w.document,css='@page{margin:14mm}body{margin:0;font:16px/1.5 system-ui,sans-serif;color:#1f3430}main{max-width:620px;margin:0 auto}.pic{position:relative;height:420px;overflow:hidden;border-radius:18px;background:linear-gradient(172deg,#173951,#32656e 66%,#e1b581);print-color-adjust:exact;-webkit-print-color-adjust:exact;'+colors+'}.pic svg{display:block;width:100%;height:100%}.hs-light{opacity:0}.hs-light.lit{opacity:1}.hs-burst{opacity:.9}h1{font-size:34px;line-height:1.15;margin:24px 0 4px}p{margin:0 0 16px}.love{margin:0 0 18px}.love small{display:block}.love strong{font-size:27px;line-height:1.2;overflow-wrap:anywhere}dl{margin:0}dl div{display:flex;justify-content:space-between;gap:16px;border-top:1px solid #d9cfb9;padding:10px 0}dd{margin:0;font-weight:700;text-align:end}';
 d.title=page.kicker;d.documentElement.lang=language(p);const style=d.createElement('style');style.textContent=css;d.head.append(style);const main=d.createElement('main'),pic=d.createElement('div');pic.className='pic';pic.innerHTML=yearScene('end',homeType(p),4);const list=d.createElement('dl');
 for(const [label,value] of rows){const row=d.createElement('div'),a=d.createElement('dt'),b=d.createElement('dd');a.textContent=label;b.textContent=value;row.append(a,b);list.append(row)}
 const h=d.createElement('h1'),sub=d.createElement('p');h.textContent=page.title;sub.textContent=page.kicker;main.append(pic,h,sub);
 if(love){const box=d.createElement('div'),a=d.createElement('small'),b=d.createElement('strong');box.className='love';a.textContent=say('Lieblingsmoment','Favourite Moment')+' · '+love[0];b.textContent=love[1];box.append(a,b);main.append(box)}
 main.append(list);d.body.append(main);w.focus();w.print();return true;
}

function scope(p){return JSON.stringify([p.hass?.user?.id||'',p.accessEpoch||0,p.accessSession||''])}
function allowed(p){return !!(p.isConnected!==false&&p.hass?.user?.id&&p.data?.access&&!p.demoActive&&!p.accessGate&&!p.accessAdmin&&!p.accessPersonal&&!p.wizard&&!p.wallMode&&!p.platformPanel&&!p.hasAttribute?.('data-access-covered')&&(!p.data.access.restricted||p.data.access.role==='child'))}
const key=(p,year)=>'alltagshub:year-review:v1:'+year+':'+encodeURIComponent(p.hass?.user?.id||'');
function hidden(p,year){try{return p.ownerDocument.defaultView.localStorage.getItem(key(p,year))==='hidden'}catch{return false}}
function hide(p,year){try{p.ownerDocument.defaultView.localStorage.setItem(key(p,year),'hidden')}catch{/* a private window simply shows it again */}}

const seasonId=(p,year)=>scope(p)+(year||'')+p.data?.today;
async function load(p,t,year){
 const id=seasonId(p,year),old=states.get(p);if(old?.id===id)return;
 const s={id,data:null,year,asked:old?.asked};states.set(p,s);
 try{const data=await p.request('home',{action:'year_review',...(year?{year}:{})});if(states.get(p)!==s||seasonId(p,year)!==id)return;s.data=data?.ready===true||data?.preview===true?data:null}catch{/* the page is complete without it */}
 if(s.data&&allowed(p)){p.shadowRoot.querySelector('[data-year-card]')?.remove();place(p,t);if(s.asked){s.asked=false;p.shadowRoot.querySelector('[data-year-pick]')?.focus({preventScroll:true})}}
}

async function openReview(p,t,data){
 if(p.activeDialog||!p.isConnected||p.yearOpening)return;
 p.yearOpening=true;const say=await speech(p,t);p.yearOpening=false;if(p.activeDialog||!p.isConnected||!allowed(p))return;
 const pages=reviewPages(p,say,data),home=homeType(p),answers=new Map(),off=new Set();let at=0,month=null,plain=false,love=null;
 const dialog=el(p,'dialog',null,'year-review'),previous=p.shadowRoot.activeElement,scene=el(p,'div',null,'hs year-scene'),bar=el(p,'div',null,'year-bar'),sheet=el(p,'div',null,'year-sheet'),stage=el(p,'div',null,'year-stage'),foot=el(p,'div',null,'year-foot');
 dialog.dataset.noI18n='';dialog.setAttribute('aria-label',say('Jahresrückblick','Year in Review')+' '+data.year);scene.setAttribute('aria-hidden','true');Object.assign(scene.dataset,{base:'winter',light:'night',mode:'garden'});bar.setAttribute('aria-hidden','true');for(const _ of pages)bar.append(el(p,'i'));
 let done=false,rest=0;const finish=()=>{if(done)return;done=true;clearTimeout(rest);p.activeDialog=null;try{dialog.close()}catch{/* already closed */}dialog.remove();if(p.dialogRenderPending){p.dialogRenderPending=false;if(p.isConnected)p.render()}
  const back=previous?.isConnected?previous:p.shadowRoot?.querySelector('[data-year-open]');back?.focus({preventScroll:true})};
 p.activeDialog={element:dialog,finish};
 const open=page=>page.quiz&&!answers.has(page.id),forward=()=>{if(plain)return finish();const page=pages[at];if(open(page)){answers.set(page.id,-1);draw();stage.querySelector('.year-answer')?.scrollIntoView?.({block:'nearest'});return}if(page.end)finish();else go(at+1)};
 const back=button(p,say('Zurück','Back'),()=>plain?flip(false):go(at-1),'year-back'),next=button(p,'',forward,'year-next'),close=button(p,'✕',finish,'year-close');close.setAttribute('aria-label',say('Schließen','Close'));
 const facts=rows=>{const list=el(p,'dl',null,'year-facts');for(const [label,value] of rows){const row=el(p,'div');row.append(el(p,'dt',label),el(p,'dd',value,String(value).length<13?'is-short':''));list.append(row)}return list};
 // Only the words are drawn again after a guess or another month, the picture stays as it is.
 /** Everything at once and in order, for reading instead of turning pages. */
 function listing(){
  const box=el(p,'div',null,'year-page year-list'),head=el(p,'h2',null,'year-head');head.tabIndex=-1;head.append(el(p,'span',say('Dein Jahr als Liste','The Year as a List'),'year-title'));box.append(el(p,'p',say('Jahresrückblick','Year in Review')+' '+data.year,'year-kicker'),head);
  for(const page of pages.slice(1,-1)){
   const part=el(p,'div',null,'year-part'),line=page.quiz?page.quiz.answer:[page.big,page.title].filter(Boolean).join(' ');part.append(el(p,'h3',page.kicker),el(p,'p',line));if(page.months)part.append(facts(page.months.flatMap((v,i)=>v?[[monthText(p,data.year,i,'long'),number(p,v)]]:[])));if(page.facts?.length)part.append(facts(page.facts));if(page.note)part.append(el(p,'p',page.note,'year-note'));box.append(part)}
  stage.replaceChildren(box);next.textContent=say('Fertig','Done');back.disabled=false;return head;
 }
 const flip=on=>{plain=on;dialog.toggleAttribute('data-plain',on);stage.scrollTop=0;(on?listing():draw()).focus({preventScroll:true})};
 function draw(){
  const page=pages[at],box=el(p,'div',null,'year-page'),head=el(p,'h2',null,'year-head');head.tabIndex=-1;
  if(page.big){const big=el(p,'span',page.big,'year-big');if(page.big.length>7)big.dataset.long='';head.append(big,' ')}head.append(el(p,'span',page.title,'year-title'));
  box.append(el(p,'p',page.kicker,'year-kicker'),head);if(page.text)box.append(el(p,'p',page.text));if(page.more)box.append(el(p,'p',page.more));if(page.id==='start'&&pages.length>2){const b=button(p,say('Lieber als Liste lesen','Read It as a List Instead'),()=>flip(true),'year-as-list');box.append(b)}
  if(page.quiz){
   const {ask,options,answer}=page.quiz,chosen=answers.get(page.id),group=el(p,'div',null,'year-choices'),told=el(p,'div');box.append(el(p,'p',ask,'year-ask'));group.setAttribute('role','group');if(options.some(([,label])=>label.length>9))group.dataset.long='';group.setAttribute('aria-label',ask);told.setAttribute('role','status');
   options.forEach(([right,label],i)=>{const b=button(p,label,()=>{if(answers.has(page.id))return;answers.set(page.id,i);draw();stage.querySelectorAll('.year-choices>button')[i]?.focus({preventScroll:true})});b.setAttribute('aria-pressed',String(chosen===i));if(chosen!==undefined){b.dataset.told=right?'right':'other';if(chosen!==i)b.setAttribute('aria-disabled','true')}group.append(b)});box.append(group,told);
   if(chosen!==undefined)told.append(el(p,'p',(options[chosen]?.[0]?say('Volltreffer!','Spot on!')+' ':'')+answer,'year-answer'));
  }
  if(page.months){
   const max=Math.max(1,...page.months),chart=el(p,'div',null,'year-months'),detail=el(p,'div',null,'year-month'),pick=month??page.first;chart.setAttribute('role','group');chart.setAttribute('aria-label',page.kicker);detail.setAttribute('role','status');
   page.months.forEach((v,k)=>{const b=button(p,'',()=>{month=k;draw();stage.querySelectorAll('.year-months>button')[k]?.focus({preventScroll:true})});b.style.setProperty('--h',String(v/max));b.setAttribute('aria-pressed',String(k===pick));b.setAttribute('aria-label',monthText(p,data.year,k,'long')+': '+number(p,v));if(page.tops.includes(k))b.dataset.top='';b.append(el(p,'b',number(p,v)),el(p,'i'),el(p,'small',monthText(p,data.year,k,'short')));chart.append(b)});
   detail.append(el(p,'strong',monthText(p,data.year,pick,'long')),el(p,'p',page.month(pick).join(' ')));box.append(chart,detail);
  }
  if(page.facts?.length&&!(open(page)&&(page.hideFacts||page.id!=='kitchen')))box.append(facts(page.facts));
  if(page.cents>0&&!open(page)){const more=el(p,'details',null,'year-money');more.append(el(p,'summary',say('Betrag anzeigen','Show Amount')),el(p,'p',say('Zusammen eingetragen','Recorded in total')+': '+formatMoney(page.cents/100,language(p))));box.append(more)}
  if(page.note&&!open(page))box.append(el(p,'p',page.note,'year-note'));
  if(page.end&&page.keep.length){
   const list=el(p,'fieldset',null,'year-keep');list.append(el(p,'legend',say('Das steht auf deiner Karte','What Is on Your Card')));
   page.keep.forEach(([label,value],k)=>{const row=el(p,'label'),tick=el(p,'input'),words=el(p,'span');tick.type='checkbox';tick.checked=!off.has(k);tick.addEventListener('change',()=>{tick.checked?off.delete(k):off.add(k);if(!tick.checked&&love===k){love=null;heart.setAttribute('aria-pressed','false')}print.disabled=off.size===page.keep.length});words.append(el(p,'small',label),el(p,'b',value));row.append(tick,words);const line=el(p,'div',null,'year-line'),heart=button(p,'',()=>{love=love===k?null:k;if(love!==null)off.delete(k);draw();stage.querySelectorAll('.year-love')[k]?.focus({preventScroll:true})},'year-love');heart.setAttribute('aria-pressed',String(love===k));heart.setAttribute('aria-label',say('Lieblingsmoment','Favourite Moment')+': '+label+', '+value);heart.innerHTML='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M12 20.300 4.700 13a4.700 4.700 0 0 1 6.600-6.700l.7.7.7-.7a4.700 4.700 0 0 1 6.600 6.700Z"/></svg>';line.append(row,heart);list.append(line)});list.append(el(p,'p',say('Tippe auf ein Herz, dann steht dieser Moment groß oben auf der Karte.','Tap a heart to put that moment in large letters at the top of the card.'),'year-note'));
   const print=button(p,say('Erinnerung drucken','Print Memory'),()=>{const style=p.ownerDocument.defaultView.getComputedStyle(scene),colors=['--hs-wall','--hs-roof','--hs-door','--hs-trim','--hs-fir'].map(k=>k+':'+style.getPropertyValue(k)).join(';')+';--accent:'+style.getPropertyValue('--accent');if(!printCard(p,say,data,page,page.keep.flatMap((x,k)=>off.has(k)||k===love?[]:[x]),colors,page.keep[love])){hint.textContent=say('Drucken geht hier nicht. Öffne Alltagshub dafür im Browser.','Printing does not work here. Open Alltagshub in a browser for that.')}},'year-print'),hint=el(p,'p',say('Namen von Personen und Beträge stehen nie darauf. Die Karte bleibt bei dir, bis du sie druckst oder als PDF sicherst.','Names of people and amounts are never on it. The card stays with you until you print it or save it as a PDF.'),'year-note');hint.setAttribute('role','status');
   box.append(list,print,hint);
  }
  stage.replaceChildren(box);next.textContent=open(page)?say('Auflösen','Show Answer'):page.id==='start'?say('Licht an','Lights On'):page.end?say('Fertig','Done'):say('Weiter','Next');back.disabled=at===0;return head;
 }
 function go(i){
  if(done||i<0||i>=pages.length)return;const step=i-at;at=i;month=null;const page=pages[i];dialog.dataset.page=page.id;dialog.dataset.step=step<0?'back':'next';
  [...bar.children].forEach((x,k)=>{x.dataset.seen=String(k<=i)});scene.innerHTML=yearScene(page.scene,home,page.end?4:Math.min(3,Math.ceil(i/Math.max(1,pages.length-1)*4)));
  scene.style.setProperty('--ran','0s');scene.classList.add('run');clearTimeout(rest);rest=setTimeout(()=>scene.classList.remove('run'),12000);
  const head=draw();stage.scrollTop=0;head.focus({preventScroll:true});
 }
 for(const event of ['click','input','change'])dialog.addEventListener(event,e=>e.stopPropagation());
 dialog.addEventListener('keydown',e=>{e.stopPropagation();if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft'||e.target.closest?.('input'))return;const group=e.target.closest?.('.year-months,.year-choices');if(group){const all=[...group.children],to=all[all.indexOf(e.target.closest('button'))+(e.key==='ArrowRight'?1:-1)];to?.focus();e.preventDefault();return}e.key==='ArrowRight'?at<pages.length-1&&forward():go(at-1)});
 dialog.addEventListener('cancel',e=>{e.preventDefault();finish()});dialog.addEventListener('close',finish);
 // A swipe turns the page. The buttons below do the same.
 let from=null;dialog.addEventListener('pointerdown',e=>{from=e.isPrimary&&!e.target.closest('button,input,summary,label')?[e.clientX,e.clientY]:null});dialog.addEventListener('pointercancel',()=>{from=null});
 dialog.addEventListener('pointerup',e=>{if(!from)return;const x=e.clientX-from[0],y=e.clientY-from[1];from=null;if(Math.abs(y)>30)return;if(x>50)go(at-1);else if(x<-50&&at<pages.length-1)forward()});
 foot.append(back,next);sheet.append(bar,stage,foot);dialog.append(scene,close,sheet);p.shadowRoot.append(dialog);try{dialog.showModal();go(0)}catch{finish()}
}

function card(p,t,data,home){
 const box=el(p,'aside',null,'year-card'),copy=el(p,'div',null,'year-card-copy'),us=!!data.household&&(p.data.people||[]).length>1,open=button(p,t('Ansehen','Take a Look'),()=>openReview(p,t,data),'year-open');box.dataset.yearCard='';open.dataset.yearOpen='';
 const title=el(p,'strong',us?t('Euer Jahr','Your Year Together'):t('Dein Jahr','Your Year')),year=el(p,'span',String(data.year));title.append(' ',year);
 copy.append(title,el(p,'small',data.preview?t('Bisherige Einträge ansehen','See What You Have So Far'):data.final?t('Der Jahresrückblick ist da.','Your year in review is here.'):t('So sieht das Jahr bis jetzt aus.','This is the year so far.')));
 // Early in the year one real number says more than a promise.
 const main=us?data.household:data.personal||data.household;
 if(data.preview&&main?.total>1&&/^\d{4}-\d{2}-\d{2}$/.test(main.first||''))speech(p,t).then(say=>{const line=copy.querySelector('small'),whole=main.first.slice(5,7)==='01';if(!line)return;line.dataset.noI18n='';line.textContent=fill(whole?us?say('Dieses Jahr habt ihr {n} Aufgaben erledigt.','You have finished {n} tasks together this year.'):say('Dieses Jahr hast du {n} Aufgaben erledigt.','You have finished {n} tasks this year.'):us?say('Seit {month} habt ihr {n} Aufgaben erledigt.','You have finished {n} tasks together since {month}.'):say('Seit {month} hast du {n} Aufgaben erledigt.','You have finished {n} tasks since {month}.'),{n:number(p,main.total),month:dateText(p,main.first,{month:'long'})})});
 box.setAttribute('aria-label',t('Jahresrückblick','Year in Review')+' '+data.year);const art=el(p,'span',null,'hs year-card-art');art.setAttribute('aria-hidden','true');Object.assign(art.dataset,{base:'winter',light:'night',mode:'garden'});art.innerHTML=yearScene('start',homeType(p),3);box.append(art,copy);
 // Later in the year the statistics page still tells about the years that are known.
 if(!home&&data.years?.length>1){const pick=el(p,'select');pick.dataset.yearPick='';pick.setAttribute('aria-label',t('Jahr wählen','Choose a Year'));for(const y of [...new Set([data.year,...data.years])].sort((a,b)=>b-a)){const o=el(p,'option',String(y));o.value=String(y);pick.append(o)}pick.value=String(data.year);pick.addEventListener('change',e=>{e.stopPropagation();const s=states.get(p);if(s)s.asked=true;load(p,t,Number(pick.value))});year.remove();box.append(pick)}
 box.append(open);
 if(home&&p.data.access.role!=='child'){const off=button(p,t('Ausblenden','Hide'),()=>{hide(p,data.year);box.remove();p.notice=t('Ausgeblendet. Unter „Statistiken“ findest du den Rückblick weiterhin.','Hidden. You can still find it under “Statistics”.');p.render()});off.dataset.yearHide='';box.append(rowMenu(p,t('Mehr zum Jahresrückblick','More About the Year in Review'),[off]))}
 return box;
}
function place(p,t){
 const root=p.shadowRoot,main=root?.querySelector('main');if(!main||root.querySelector('[data-year-card]')||!allowed(p))return;
 const season=reviewSeason(p.data?.today),child=main.matches('.child-dashboard'),home=!!season?.home&&(child||p.tab==='dashboard'&&!p.data.access.restricted)&&!p.dashboardDraft&&!hidden(p,season.year),stats=!child&&p.tab==='stats';if(!home&&!stats)return;
 const s=states.get(p),fits=s&&s.id===seasonId(p,s.year)&&(stats||s.year===undefined);if(!fits){load(p,t);return}if(!s.data||home&&(s.data.ready!==true||s.data.year!==season.year))return;
 const box=card(p,t,s.data,home),anchor=main.querySelector(child?'.child-hero':':scope > .workspace-greeting, :scope > .pageintro');
 if(anchor)anchor.after(box);else main.prepend(box);
}
export function installYearReview(Panel,lang){
 if(installed.has(Panel))return;installed.add(Panel);
 const t=(de,en)=>lang==='de'?de:en,render=Panel.prototype.render;
 Panel.prototype.render=function(...args){const out=render.apply(this,args);try{place(this,t)}catch(err){console.warn('Alltagshub year review',err)}return out};
}
