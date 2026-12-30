// Trips and packing lists: where to, who comes along, what to take, what to do before leaving and after coming home.
// Weather, calendars, to-do lists and open windows are read from Home Assistant by this device. Only looking up an address asks somebody else.
import {pick} from './look-calm.js?v=0.93.0-beta.7';
import {el,button} from './wall-widgets.js?v=0.93.0-beta.7';
import {displayDate} from './design-system.js?v=0.93.0-beta.7';
import {fold,foot,hint,more,row,section} from './page-kit.js?v=0.93.0-beta.7';
import {dayName,flatSend,label,own,ownChoices,personName,plus} from './flat-cards.js?v=0.93.0-beta.7';
import {admin,emptyBox,face,flatPage,link,me,menu,removeButton,speech} from './flat-parts.js?v=0.93.0-beta.7';
import {petPhoto} from './pets-card.js?v=0.93.0-beta.7';
import {serverMessage} from './server-messages.js?v=0.93.0-beta.7';
import {forecastDays,forecastKind,weatherCondition} from './wall-ui.js?v=0.93.0-beta.7';
import {GROUPS,KINDS,PHASES,TRANSPORT,WEATHER,itemName,itemText,word} from './trips-words.js?v=0.93.0-beta.7';
import {bar,beforeLeaving,counted,daysTo,nameLine,tick,tripDates,tripWhen,under} from './trips-card.js?v=0.93.0-beta.7';
import {RENT,itemWindow,kindFields,kindWindow} from './trip-window.js?v=0.93.0-beta.7';
import {stayFields} from './trip-stay.js?v=0.93.0-beta.7';
import {purseBox} from './trip-purse.js?v=0.93.0-beta.7';
import {payBox} from './trip-pay.js?v=0.93.0-beta.7';
import {nextBox,tripsWindow} from './trip-next.js?v=0.93.0-beta.7';
import {courseBox} from './trip-course.js?v=0.93.0-beta.7';
import {usesHome} from './homeoffice-days.js?v=0.93.0-beta.7';
import {stationsOf} from './trip-map.js?v=0.93.0-beta.7';

export {pay} from './trip-pay.js?v=0.93.0-beta.7';
import {vetWindow} from './vet-search.js?v=0.93.0-beta.7';
// The pets page fetches it here too, so the first page does not have to be cut into more files.
export {vetWindow};
const names=(t,list)=>list.map(x=>[x[0],t(x[1],x[2])]);
const entity=(p,id)=>p.hass?.states?.[id],entityName=(p,id)=>String(entity(p,id)?.attributes?.friendly_name||id);
const ids=(p,domain)=>Object.keys(p.hass?.states||{}).filter(x=>x.startsWith(domain+'.')).sort((a,b)=>entityName(p,a).localeCompare(entityName(p,b)));
const flip=(list,v)=>list.includes(v)?list.filter(x=>x!==v):[...list,v];
const allPeople=p=>p.data.people||[],pets=p=>(p.data.pets||[]).filter(x=>!x.archived);
const shopping=p=>p.data.preferences?.shopping_enabled!==false&&(typeof p.accessAllowed!=='function'||p.accessAllowed('shopping_add')!==false);
const service=(p,domain,name,entity_id,data={},answer=false)=>p.hass.callWS({type:'call_service',domain,service:name,target:{entity_id},service_data:data,...(answer?{return_response:true}:{})});

// ---- one trip: where, when, who ----------------------------------------------------------------------------------------------
const STAY={stay:'',address:'',geo:null,phone:'',link:'',booking:'',leave_at:'',checkin:'',checkout:'',host:'',email:'',host_address:'',arrive_at:'',pause:-1,drive:false};
/** What "away" does in this household, in plain words and only for what is switched on. */
export function effects(p,t,d){
 const prefs=p.data.preferences||{},all=allPeople(p),own_=!admin(p)&&all.length>1,who=d.people.filter(id=>!own_||id===me(p)),said=(text,cls='')=>el(p,'p',text,cls),list=el(p,'ul');
 if(!d.away)return [said(t('Ihr bleibt eingeplant: Aufgaben, Essen und Homeoffice laufen weiter wie sonst.','You stay in the plan: tasks, meals and work from home go on as usual.'))];
 if(!d.start)return [said(t('Sobald ihr Tage eintragt, steht hier, was sich zu Hause ändert.','As soon as you enter days, this shows what changes at home.'))];
 if((d.end||d.start)<=d.start)return [said(t('Bei einem Tagesausflug bleibt zu Hause alles, wie es ist.','On a day trip everything at home stays as it is.'))];
 if(!who.length)return [said(t('Von euch fährt niemand mit. Zu Hause bleibt alles, wie es ist.','None of you comes along. Everything at home stays as it is.'))];
 const head=el(p,'p');head.append(own(el(p,'strong',who.map(id=>personName(p,id)).join(', '))),' ',el(p,'span',t('verreist vom','away from')),' '+displayDate(d.start)+' '+t('bis','to')+' '+displayDate(d.end));
 for(const [on,text] of [[true,t('Aufgaben gehen an andere oder fallen aus','Tasks go to others or are left out')],[prefs.meals_enabled!==false,t('Beim Essen werdet ihr nicht mitgezählt','You are not counted for meals')],[all.some(x=>who.includes(x.id)&&usesHome(x)),t('Homeoffice-Tage entfallen','Days working from home are left out')]])if(on)list.append(el(p,'li',text));
 return [head,list,el(p,'small',t('Ändert ihr die Reise, ändert sich das mit.','When you change the trip, this changes with it.')+(own_?' '+t('Das gilt zuerst nur für dich. Die anderen tippen dafür auf der Reise auf „Eintragen“.','At first this is only for you. The others tap “Enter” on the trip.'):''))];
}
const blank=(p,x={})=>({id:'',title:'',place:'',start:'',end:'',kinds:[],transport:'',weather:[],people:allPeople(p).map(y=>y.id),pets:[],laundry:false,abroad:false,note:'',remind:2,forecast:'',away:true,from:'',words:[],suggest:true,copy_stops:true,...STAY,...x});
function tripForm(c){
 const {p,t,r}=c,d=r.form,k=c.kit(),v=p.data.trips,start=k.input('start','date',{required:true}),end=k.input('end','date',{min:d.start});
 start.addEventListener('change',()=>{end.min=d.start;if(!d.end||d.end<d.start){d.end=d.start;end.value=d.start}});
 const sources=[['',t('Vorschläge von Alltagshub','Suggestions from Alltagshub')],...v.templates.map(x=>['template:'+x.id,x.name]),...v.rows.map(x=>['copy:'+x.id,x.title+' · '+displayDate(x.start)])],weather=ids(p,'weather');
 const from=d.id||sources.length<2?null:k.field(t('Womit fängt die Liste an?','What does the list start with?'),k.select('from',sources,true));
 const like=!d.id&&d.from.startsWith('copy:')?v.rows.find(y=>'copy:'+y.id===d.from):null,extra=!!like&&((like.stations||[]).length>1||(like.rentals||[]).length>0||(like.purse?.guests||[]).length>0),known=d.id?v.rows.find(y=>y.id===d.id):null;
 // What it means at home stands there before anybody saves. The rest can wait, so it is folded with a word about what is in it.
 const effect=el(p,'div',null,'trip-effect'),tell=()=>effect.replaceChildren(...effects(p,t,d));effect.dataset.tripEffect='';effect.setAttribute('role','status');tell();for(const i of [start,end])i.addEventListener('change',tell);
 const later=(key,title,said,typed,...rows)=>{const f=fold(p,title,r.open.has('form-'+key),k.part('',...rows)),name=f.querySelector('summary');name.replaceChildren(el(p,'span',title),said?typed?own(el(p,'small',said)):el(p,'small',said):el(p,'small',t('Später möglich','Can wait')));f.classList.add('trip-later');f.dataset.tripLater=key;f.addEventListener('toggle',()=>{f.open?r.open.add('form-'+key):r.open.delete('form-'+key)});return f};
 return c.editor(d.id?t('Reise bearbeiten','Edit Trip'):t('Reise planen','Plan a Trip'),[
  d.id?null:foot(p,button(p,t('Aus einem Kalender','From a Calendar'),()=>calendar(c)),button(p,t('Aus einer To-do-Liste','From a To-Do List'),()=>{c.show('todo',{to:'',keep:d,list:null,entity:''});r.dirty=true})),
  d.words.length?hint(p,d.words.length+' '+t('Einträge aus deiner To-do-Liste kommen mit auf die Packliste.','entries of your to-do list go on the packing list, too.')):null,
  k.part('',k.grid(k.field(t('Name oder Ort','Name or Place'),k.input('title','text',{maxLength:80,placeholder:t('Zum Beispiel: Ostsee','For example: Seaside')})),d.place||d.id?k.field(t('Ort (freiwillig)','Place (optional)'),k.input('place','text',{maxLength:80})):null),k.grid(k.field(t('Hinfahrt','Leaving'),start),k.field(t('Rückfahrt','Coming home'),end)),(known?.stations||[]).length>1?hint(p,t('Eure Zwischenstopps wandern mit, wenn ihr die Tage ändert.','Your stopovers move along when you change the days.')):null),
  allPeople(p).length?k.part(t('Wer fährt mit?','Who comes along?'),ownChoices(k.chips(t('Wer fährt mit?','Who comes along?'),allPeople(p).map(x=>[x.id,x.name]),x=>d.people.includes(x),x=>{d.people=flip(d.people,x)},x=>face(p,x))),pets(p).length?ownChoices(k.chips(t('Haustiere','Pets'),pets(p).map(x=>[x.id,x.name]),x=>d.pets.includes(x),x=>{d.pets=flip(d.pets,x)},x=>petPhoto(p,pets(p).find(y=>y.id===x)||{},{cls:'trip-pet'}))):null):null,
  allPeople(p).length?k.part(t('Was zu Hause passiert','What Happens at Home'),...k.toggle('away',t('Für diese Zeit als verreist eintragen','Enter as away for this time'),'',true),effect):null,
  later('stay',t('Unterkunft','Accommodation'),d.stay||d.address,true,...stayFields(c,k)),
  later('kinds',t('Reiseart und Wetter','Kind of Trip and Weather'),[...d.kinds.map(x=>word(t,KINDS,x)),d.transport?word(t,TRANSPORT,d.transport):'',...d.weather.map(x=>word(t,WEATHER,x))].filter(Boolean).join(', '),false,...kindFields(p,t,k,d),k.field(t('Abfahrt um (freiwillig)','Leaving at (optional)'),k.input('leave_at','time')),weather.length?k.field(t('Wetter am Reiseziel aus Home Assistant','Weather at the destination from Home Assistant'),ownChoices(k.select('forecast',[['',t('Keins','None')],...weather.map(x=>[x,entityName(p,x)])])),t('Die meisten Wetterquellen zeigen das Wetter zu Hause. Für das Reiseziel legst du in Home Assistant eine eigene mit dem Ort an.','Most weather sources show the weather at home. For the destination, add one of its own with that place in Home Assistant.')):null),
  later('list',t('Packliste, Erinnerung und Notiz','Packing List, Reminder and Note'),from?.querySelector('select').value?from.querySelector('select').selectedOptions[0].textContent:d.note.trim(),true,...(from?[from]:[]),...(extra?k.toggle('copy_stops',t('Zwischenstopps, Verleih und Mitreisende übernehmen','Take over stopovers, rentals and fellow travellers')):[]),...k.toggle('suggest',t('Passende Dinge vorschlagen','Suggest things that fit')),k.field(t('An offene Dinge erinnern','Remind about open things'),k.select('remind',[[0,t('Nicht erinnern','Do not remind')],[1,t('Am Abend davor','The evening before')],[2,t('2 Tage vorher','2 days before')],[3,t('3 Tage vorher','3 days before')],[5,t('5 Tage vorher','5 days before')],[7,t('1 Woche vorher','1 week before')]])),k.field(t('Notiz (freiwillig)','Note (optional)'),k.area('note',{maxLength:1000,rows:2}))),
  d.id?null:hint(p,t('Das alles kann warten. Zwischenstopps, Mietwagen und Zahlungen tragt ihr danach auf der Reise ein.','All of this can wait. You add stopovers, rental cars and payments on the trip afterwards.'))],
  ()=>{
   if(!d.title.trim()&&!d.place.trim())return c.fail(t('Bitte einen Namen eintragen.','Please enter a name.'));if(!d.start)return c.fail(t('Bitte das Datum der Hinfahrt eintragen.','Please enter the date you leave.'));if(d.end&&d.end<d.start)return c.fail(t('Die Rückfahrt liegt vor der Hinfahrt.','You come home before you leave.'));
   const [way,id]=d.from.split(':'),known=new Set(v.rows.map(x=>x.id)),pick=['place','start','kinds','transport','weather','people','pets','laundry','abroad','note','forecast','away',...Object.keys(STAY)];
   c.send({action:'trip_save',...Object.fromEntries(pick.map(x=>[x,d[x]])),title:d.title.trim()||d.place.trim(),end:d.end||d.start,remind:Number(d.remind),suggest:d.suggest,...(d.away&&!v.rows.find(x=>x.id===d.id)?.away?{mark:true}:{}),...(d.id?{id:d.id}:{words:d.words,...(way?{[way]:id}:{}),...(extra&&d.copy_stops?{copy_stops:true}:{})})},t('Gespeichert.','Saved.'),()=>{const made=p.data.trips.rows.find(x=>!known.has(x.id));r.trip=d.id||made?.id||'';r.phase=r.part=''});
  });
}

// ---- from Home Assistant: calendars and to-do lists --------------------------------------------------------------------------------
async function calendar(c){
 const {p,r}=c,keep=r.form;c.show('calendar',{keep,events:null});r.dirty=true;const form=r.form,chosen=p.calendarSelection?.()||[],use=(chosen.length?chosen:ids(p,'calendar')).filter(x=>!x.startsWith('calendar.alltagshub_')).slice(0,20);
 try{
  const found=new Map();
  if(use.length)for(let n=0;n<5&&r.form===form;n++){const x=await p.request('calendar_read',{calendars:use,...(n?{week:plus(p.data.today,n*42)}:{rolling:true}),days:42});for(const e of x?.events||[]){const last=e.end.length===10?plus(e.end,-1):e.end.slice(0,10),first=e.start.slice(0,10);if(last>first&&last>=p.data.today)found.set(first+last+e.summary,{title:e.summary.slice(0,80),start:first<p.data.today?p.data.today:first,end:last})}}
  form.events=[...found.values()].sort((a,b)=>a.start.localeCompare(b.start));
 }catch(e){form.events=[];if(r.form===form)r.error=serverMessage(p,e)}
 if(r.form===form)p.render();
}
function calendarForm(c){
 const {p,t,r}=c,d=r.form,box=el(p,'section',null,'care-editor'),back=x=>()=>{r.screen='trip';r.form={...d.keep,...x};r.error='';r.dirty=true;p.render()};box.append(el(p,'h2',t('Aus einem Kalender','From a Calendar')),hint(p,t('Hier stehen Termine der nächsten sieben Monate, die länger als einen Tag dauern.','These are events of the next seven months that last longer than a day.')));
 if(!d.events)box.append(Object.assign(el(p,'p',t('Kalender werden gelesen …','Reading the calendars …'),'caption'),{role:'status'}));
 else if(!d.events.length)box.append(el(p,'p',r.error||t('Kein mehrtägiger Termin gefunden.','No event of several days found.'),r.error?'error':'caption'));
 else for(const x of d.events.slice(0,60)){const b=button(p,t('Übernehmen','Use'),back(x));label(b,t('Übernehmen','Use')+': '+x.title);box.append(row(p,[own(el(p,'strong',x.title)),el(p,'small',displayDate(x.start)+' '+t('bis','to')+' '+displayDate(x.end))],[b]))}
 box.append(foot(p,button(p,t('Zurück','Back'),back({}))));return box;
}
async function readTodo(c,id){const {p,r}=c,form=r.form;form.entity=id;form.list=null;r.error='';p.render();if(!id)return;try{const x=await service(p,'todo','get_items',id,{status:['needs_action']},true);form.list=(x?.response?.[id]?.items||[]).map(y=>String(y.summary||'').trim().slice(0,120)).filter(Boolean).slice(0,200);form.pick=[...form.list]}catch{form.list=[];r.error=c.t('Die Liste ließ sich nicht lesen.','The list could not be read.')}if(r.form===form)p.render()}
function todoForm(c){
 const {p,t,r}=c,d=r.form,k=c.kit(),box=el(p,'section',null,'care-editor'),lists=ids(p,'todo').filter(x=>x!=='todo.alltagshub_packliste'),s=el(p,'select');box.append(el(p,'h2',t('Aus einer To-do-Liste','From a To-Do List')));
 s.append(...[['',lists.length?t('Bitte wählen','Please choose'):t('In Home Assistant gibt es keine To-do-Liste','There is no to-do list in Home Assistant')],...lists.map(x=>[x,entityName(p,x)])].map(([v,n])=>Object.assign(own(el(p,'option',n)),{value:v})));s.value=d.entity;for(const type of ['input','change'])s.addEventListener(type,e=>{e.stopPropagation();if(type==='change')readTodo(c,s.value)});box.append(k.field(t('Liste in Home Assistant','List in Home Assistant'),s));
 if(d.entity&&!d.list)box.append(Object.assign(el(p,'p',t('Lädt …','Loading …'),'caption'),{role:'status'}));if(r.error)box.append(el(p,'p',r.error,'error'));
 if(d.list){if(!d.list.length&&!r.error)box.append(el(p,'p',t('Auf dieser Liste ist nichts offen.','Nothing is open on this list.'),'caption'));for(const [n,x] of d.list.entries()){const l=el(p,'label',null,'trip-check'),i=el(p,'input');i.type='checkbox';i.checked=d.pick.includes(x);i.dataset.kit='pick'+n;i.addEventListener('change',e=>{e.stopPropagation();d.pick=flip(d.pick,x)});l.append(i,own(el(p,'span',x,'trip-name')));box.append(l)}}
 const back=words=>()=>{r.error='';if(d.to){if(words?.length)c.send({action:'trip_item_add',id:d.to,words},t('Hinzugefügt.','Added.'));else{c.done();p.render()}return}r.screen='trip';r.form={...d.keep,...(words?{words}:{})};r.dirty=true;p.render()};
 box.append(foot(p,button(p,t('Zurück','Back'),back(null)),d.list?.length?button(p,t('Übernehmen','Use'),()=>back(d.pick)(),'active'):null));return box;
}

// ---- weather at the destination ----------------------------------------------------------------------------------------------
async function forecast(p,r,id){
 r.weather[id]={rows:null,at:Date.now()};try{const kind=forecastKind(entity(p,id)?.attributes?.supported_features||0),x=await service(p,'weather','get_forecasts',id,{type:kind},true);r.weather[id].rows=forecastDays(x?.response?.[id]?.forecast,kind,p.hass?.config?.time_zone)}catch{r.weather[id].rows=[]}
 if(p.tab==='trips'&&!r.screen)p.render();
}
function weatherBox(c,x){
 const {p,t,r}=c,id=x.forecast;if(!id||!entity(p,id)||x.end<p.data.today)return null;const got=r.weather[id];if(!got||Date.now()-got.at>18e5){forecast(p,r,id);if(!got)return null}
 const zone=d=>{try{return new Intl.DateTimeFormat('en-CA',{timeZone:p.hass?.config?.time_zone||undefined,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(d))}catch{return d.slice(0,10)}},rows=(got.rows||[]).map(y=>({...y,day:zone(y.datetime)})).filter(y=>y.day>=x.start&&y.day<=x.end);
 const box=section(p,t('Wetter am Reiseziel','Weather at the Destination'));if(!got.rows)return null;
 if(!rows.length){box.append(el(p,'p',t('Die Vorhersage reicht noch nicht bis zu eurer Reise.','The forecast does not reach your trip yet.'),'caption'));return box}
 const line=el(p,'div',null,'trip-weather');for(const y of rows.slice(0,10)){const n=el(p,'div');n.append(el(p,'small',dayName(p,y.day)),el(p,'strong',(Number.isFinite(y.temperature)?Math.round(y.temperature):'–')+'°'));if(Number.isFinite(y.templow))n.append(el(p,'small',Math.round(y.templow)+'°'));const sky=weatherCondition(y.condition),mark=el(p,'span',sky[2]||'·');mark.setAttribute('role','img');label(mark,t(sky[0],sky[1]));n.append(mark);line.append(n)}box.append(line);
 const f=entity(p,id).attributes?.temperature_unit==='°F',warm=v=>f?(v-32)/1.8:v,high=rows.map(y=>y.temperature).filter(Number.isFinite).map(warm),low=rows.map(y=>y.templow??y.temperature).filter(Number.isFinite).map(warm),found=[high.some(v=>v>=24)?'warm':'',low.some(v=>v<=7)?'cold':'',rows.some(y=>/rain|pouring|snowy|hail|lightning/.test(y.condition||''))?'rain':''].filter(Boolean),fresh=found.filter(y=>!x.weather.includes(y));
 if(fresh.length&&x.start>=p.data.today)box.append(row(p,[el(p,'span',t('Laut Vorhersage: ','According to the forecast: ')+fresh.map(y=>word(t,WEATHER,y)).join(', '))],[button(p,t('Packliste anpassen','Adjust the List'),()=>c.send({action:'trip_save',id:x.id,weather:[...x.weather,...fresh]},t('Packliste angepasst.','Packing list adjusted.')))]));return box;
}

// ---- before leaving: is everything closed and off? --------------------------------------------------------------------------------
const OPEN=['window','door','garage_door','opening'];
export function houseState(states){
 const out={open:[],light:[],lock:[],media:[],known:false};
 for(const [id,s] of Object.entries(states||{})){
  const kind=id.split('.')[0],type=s?.attributes?.device_class,group=Array.isArray(s?.attributes?.entity_id);if(['unavailable','unknown'].includes(s?.state))continue;
  if(kind==='binary_sensor'&&OPEN.includes(type)){out.known=true;if(s.state==='on')out.open.push(id)}else if(kind==='cover'&&['garage','door','gate','window'].includes(type)){out.known=true;if(s.state!=='closed')out.open.push(id)}
  else if(kind==='lock'){out.known=true;if(s.state!=='locked')out.lock.push(id)}else if(kind==='light'&&!group){out.known=true;if(s.state==='on')out.light.push(id)}else if(kind==='media_player'&&s.state==='playing')out.media.push(id);
 }
 return out;
}
function houseBox(c){
 const {p,t}=c,h=houseState(p.hass?.states);if(!h.known)return null;const box=section(p,t('Ist zu Hause alles zu und aus?','Is everything at home closed and off?')),list=(title,all,action=null)=>{if(all.length)box.append(row(p,[el(p,'strong',title+': '+all.length),own(el(p,'small',all.slice(0,6).map(x=>entityName(p,x)).join(', ')+(all.length>6?' …':'')))],[action]))};
 list(t('Fenster, Türen oder Tore offen','Windows, doors or gates open'),h.open);list(t('Schlösser nicht verriegelt','Locks not locked'),h.lock);
 list(t('Lichter an','Lights on'),h.light,button(p,t('Alle ausschalten','Turn All Off'),async()=>{if(!await p.confirmDialog(t('Alle eingeschalteten Lichter ausschalten?','Turn off all lights that are on?')))return;try{await service(p,'light','turn_off',h.light);p.notice=t('Lichter sind aus.','Lights are off.')}catch(e){p.error=serverMessage(p,e)}p.render()}));list(t('Geräte spielen noch','Devices still playing'),h.media);
 if(!h.open.length&&!h.lock.length&&!h.light.length&&!h.media.length)box.append(el(p,'p',t('Alles zu und aus. Ihr könnt los.','Everything is closed and off. You can go.'),'trip-fine'));
 box.append(hint(p,t('Gezählt wird, was in Home Assistant bekannt ist. Herd und Wasserhahn bitte selbst prüfen.','This counts what Home Assistant knows. Please check the cooker and the taps yourself.')));return box;
}

// ---- the list --------------------------------------------------------------------------------------------------------------------
/** The same thing for several people is one line with a face for each of them. */
export function together(items){const out=new Map();for(const x of items){const key=x.person?(x.key||x.text.toLowerCase())+'|'+x.phase+'|'+x.private:x.id;if(!out.has(key))out.set(key,[]);out.get(key).push(x)}return [...out.values()]}
function line(c,x,list,who){
 const {p,t}=c,first=list[0],n=el(p,'div',null,'trip-row'),done=list.every(i=>i.done),l=el(p,'label',null,'trip-check'),i=el(p,'input'),copy=el(p,'span',null,'trip-name'),each=[...new Set(list.map(y=>y.qty))];
 i.type='checkbox';i.checked=done;i.indeterminate=!done&&list.some(y=>y.done);i.dataset.tripItem=first.id;i.addEventListener('change',e=>{e.stopPropagation();tick(p,t,x,list.map(y=>y.id),i.checked,{},c.r)});copy.append(nameLine(p,t,first,each.length===1?first.qty:0));if(first.private)copy.append(el(p,'small',t('Nur für dich sichtbar','Only visible to you')));if(list.length===1&&first.done&&first.done_by&&first.done_by!==personName(p,me(p)))copy.append(own(el(p,'small',first.done_by)));const shared=list.length===1&&!first.person&&!first.private&&x.people.length>1,take=who=>c.send({action:'trip_item_take',id:x.id,items:[first.id],taker:who}),mine=x.people.includes(me(p))?me(p):'';if(shared&&first.taker)copy.append(own(el(p,'small',personName(p,first.taker))));l.classList.toggle('is-done',done);l.append(i,copy);n.append(l);
 if(who==='all'&&first.person){const faces=el(p,'div',null,'trip-faces');for(const y of list){const b=button(p,'',()=>tick(p,t,x,[y.id],!y.done,{},c.r),'trip-face');b.append(face(p,y.person));b.setAttribute('aria-pressed',String(!!y.done));b.dataset.tripFace=y.id;label(b,itemText(t,y)+', '+personName(p,y.person)+': '+(y.done?t('eingepackt','packed'):t('fehlt noch','still missing')));faces.append(b)}n.append(faces)}
 // Taking care of something and packing it are two things.
 if(shared&&!first.done){if(first.taker){const f=el(p,'span',null,'trip-taker');f.append(face(p,first.taker));n.append(f)}if(who==='shared'&&mine&&(!first.taker||first.taker===mine)){const b=button(p,first.taker?t('Freigeben','Release'):t('Ich übernehme','I Take Care'),()=>take(first.taker?'':mine),'trip-quiet');b.dataset.tripTake=first.id;b.dataset.kit='take'+first.id;label(b,b.textContent+': '+itemName(t,first));n.append(b)}}
 const edit=y=>itemWindow(p,t,x,{item:y}),actions=list.length===1?[menu(p,t('Bearbeiten','Edit'),'edit',()=>edit(first))]:list.map(y=>menu(p,t('Bearbeiten: ','Edit: ')+personName(p,y.person),'edit',()=>edit(y)));
 if(shared){if(mine&&first.taker!==mine)actions.push(menu(p,t('Ich übernehme','I Take Care'),'check',()=>take(mine)));if(first.taker)actions.push(menu(p,t('Freigeben','Release'),'people',()=>take('')))}
 if(shopping(p))actions.push(menu(p,t('Auf die Einkaufsliste','To the Shopping List'),'list',()=>speech(p,t).then(say=>c.send({action:'trip_shop',id:x.id,words:[itemName(say,first)]},t('Steht auf der Einkaufsliste.','It is on the shopping list.')))));
 actions.push(removeButton(p,list.length===1?t('Entfernen','Remove'):t('Für alle entfernen','Remove for Everyone'),()=>c.send({action:'trip_item_delete',id:x.id,items:list.map(y=>y.id)})));n.append(more(p,t,itemName(t,first),actions));return n;
}
async function medicines(c,x){
 const {p,t}=c,who=me(p);let list;try{list=(await p.request('care',{action:'list'}))?.medicines||[]}catch(e){p.error=serverMessage(p,e);p.render();return}
 const days=(x.nights||0)+1,rows=list.filter(m=>m.person===who&&!m.paused&&(!m.end||m.end>=x.start)),have=new Set(x.items.map(i=>i.text.toLowerCase())),words=rows.map(m=>m.name).filter(n=>!have.has(n.toLowerCase()));
 if(!words.length){p.notice=t('In deinem Medikamentenplan ist nichts, was noch fehlt.','There is nothing in your medicine plan that is still missing.');p.render();return}
 if(await p.confirmDialog(t('Diese Medikamente auf deine Packliste setzen? Nur du siehst sie dort.','Put these medicines on your packing list? Only you see them there.')+'\n'+words.join(', ')+'\n'+t('Dauer der Reise in Tagen: ','Length of the trip in days: ')+days+'\n'+t('Nimm genug mit und etwas Reserve.','Take enough and a little extra.')))c.send({action:'trip_item_add',id:x.id,words,group:'health',phase:'pack',person:who,private:true},t('Hinzugefügt.','Added.'));
}
// ---- the household while they are away -------------------------------------------------------------------------------------------
const mayMark=(p,x)=>(x.missing||[]).filter(id=>admin(p)||id===me(p)),people=(p,list)=>list.map(id=>personName(p,id)).join(', ');
const span=(t,x)=>displayDate(x.start)+' '+t('bis','to')+' '+displayDate(x.end);
async function strike(c,rows){
 const {p,t}=c;if(!await p.confirmDialog(t('Diese Mahlzeiten aus dem Essensplan streichen?','Take these meals off the meal plan?')+'\n'+rows.map(y=>displayDate(y.date)+': '+y.title).join('\n')))return;
 for(const y of rows)if(!await flatSend(p,t,{action:'meal_delete',id:y.id},{r:c.r}))return;p.notice=t('Gestrichen.','Taken off the plan.');p.render();
}
/** Whoever comes along is away: tasks, meals and home office follow. What is left over at home stands here. */
function homeBox(c,x,over){
 const {p,t}=c;if(over||!x.nights||!x.people.length)return null;const s=section(p,t('Zu Hause, während ihr weg seid','At Home While You Are Away')),own_=x.missing||[],mark=mayMark(p,x),{meals=[],food=[],bins=[]}=x.meanwhile||{};s.classList.add('trip-home');s.dataset.tripHome='';
 const list=(rows)=>own(el(p,'small',rows.slice(0,4).map(y=>(y.title||y.name)+' ('+displayDate(y.date)+')').join(', ')+(rows.length>4?' …':'')));
 if(own_.length){const b=mark.length?button(p,t('Eintragen','Enter'),()=>c.send({action:'trip_save',id:x.id,away:true,mark:true,suggest:false},t('Eingetragen. Gute Reise!','Entered. Have a good trip!')),'active'):null;if(b)b.dataset.tripAway='';
  s.append(row(p,[el(p,'strong',t('Noch nicht als verreist eingetragen','Not entered as away yet')),own(el(p,'small',people(p,own_))),el(p,'small',mark.length?t('Dann gehen Aufgaben an andere, und beim Essen und im Homeoffice zählt ihr nicht mit.','Then tasks go to others, and you are left out of meals and work from home.'):t('Jede Person trägt das selbst ein, oder jemand mit Adminrechten.','Everybody enters this themselves, or an administrator does.'))],[b]));
 }else s.append(row(p,[el(p,'strong',t('Alle sind als verreist eingetragen','Everybody is entered as away')),el(p,'small',t('Aufgaben, Essen und Homeoffice richten sich danach. Ändert sich die Reise, ändert sich das mit.','Tasks, meals and work from home follow. When the trip changes, this changes with it.'))]));
 if(meals.length){const b=button(p,t('Streichen','Take Off'),()=>strike(c,meals));b.dataset.tripMeals='';s.append(row(p,[el(p,'strong',t('Essen geplant, obwohl niemand da ist','Meals are planned although nobody is there')),list(meals)],[b]))}
 if(bins.length)s.append(row(p,[el(p,'strong',t('Tonnen werden geleert, während ihr weg seid','Bins are collected while you are away')),list(bins),el(p,'small',t('Diese Aufgaben fallen für euch weg. Vielleicht stellt jemand aus der Nachbarschaft die Tonnen raus.','These tasks are left out for you. Maybe a neighbour can put the bins out.'))]));
 const noted=x.items.map(i=>i.text).join('\n'),left=food.filter(y=>!noted.includes(y.name));
 if(left.length){const b=button(p,t('Vorher aufbrauchen','Use Up Before'),()=>speech(p,t).then(say=>c.send({action:'trip_item_add',id:x.id,group:'food',phase:'before',words:left.map(y=>say('Aufbrauchen: ','Use up: ')+y.name)},t('Steht unter „Vorher“.','It is listed under “Before”.'))));b.dataset.tripFood='';s.append(row(p,[el(p,'strong',t('Läuft ab, bevor ihr zurück seid','Goes off before you are back')),list(left)],[b]))}
 return s;
}
/** Time away without a trip: the packing list is one tap away. */
function offerBox(c){
 const {p,t}=c,list=p.data.trips.offers||[];if(!list.length)return null;const s=section(p,t('Urlaub ohne Packliste','Time Away Without a Packing List'));s.dataset.tripOffers='';
 for(const y of list){const go=button(p,t('Reise planen','Plan a Trip'),()=>c.show('trip',blank(p,y)),'active'),no=button(p,t('Nicht nötig','No Need'),()=>c.send({action:'trip_skip',start:y.start,end:y.end}));go.dataset.tripOffer='';s.append(row(p,[el(p,'strong',span(t,y)),own(el(p,'small',people(p,y.people)))],[no,go]))}
 return s;
}
function printList(c,x){
 const {p,t}=c,w=p.ownerDocument.defaultView.open('','_blank');if(!w){p.error=t('Drucken geht hier nicht. Bitte erlaube Fenster für diese Seite.','Printing does not work here. Please allow windows for this page.');p.render();return}w.opener=null;
 speech(p,t).then(say=>{
  const doc=w.document,put=(tag,text)=>{const n=doc.createElement(tag);n.textContent=text;doc.body.append(n)};doc.title=x.title;doc.body.style.cssText='font:15px/1.6 system-ui,sans-serif;max-width:42rem;margin:2rem auto;padding:0 1rem';put('h1',x.title);put('p',displayDate(x.start)+(x.end===x.start?'':' '+say('bis','to')+' '+displayDate(x.end))+(x.place?' · '+x.place:''));const places=stationsOf(x);
  for(const z of places){if(places.length>1)put('h3',displayDate(z.start)+(z.end===z.start?'':' '+say('bis','to')+' '+displayDate(z.end))+': '+(z.stay||z.place||z.address||x.title));for(const y of [[z.stay,z.address].filter(Boolean).join(', '),z.checkin?say('Check-in ab','Check-In From')+': '+z.checkin:'',z.checkout?say('Check-out bis','Check-Out Until')+': '+z.checkout:'',[z.host,z.phone,z.email].filter(Boolean).join(', '),z.host_address,z.booking?say('Buchung','Booking')+': '+z.booking:''].filter(Boolean))put('p',y)}
  for(const y of x.rentals||[]){const k=RENT.find(z=>z[0]===y.kind);put('p',(y.name||say(k[1],k[2]))+': '+displayDate(y.start)+' '+y.start_at+' '+say('bis','to')+' '+displayDate(y.end)+' '+y.end_at+[y.host,y.address,y.phone,y.booking].filter(Boolean).map(v=>', '+v).join(''))}
  for(const [id,de,en] of PHASES){const all=x.items.filter(i=>i.phase===id&&!i.private);if(!all.length)continue;put('h2',say(de,en));for(const who of ['',...x.people]){const rows=all.filter(i=>i.person===who);if(!rows.length)continue;put('h3',who?personName(p,who):say('Für alle','For everyone'));for(const i of rows)put('div',(i.done?'☑ ':'☐ ')+itemText(say,i))}}w.focus();w.print();
 });
}
const known=(p,x)=>[t=>x.kinds.map(y=>word(t,KINDS,y)),t=>x.transport?[word(t,TRANSPORT,x.transport)]:[],t=>x.weather.map(y=>word(t,WEATHER,y))];
/** "in 3 Tagen" as a small calendar sheet. */
function dayTile(p,t,x){
 const n=daysTo(p,x),box=el(p,'div',null,'trip-days'),put=(a,b,d,word=false)=>{if(a)box.append(el(p,'span',a));box.append(el(p,'strong',b,word?'is-word':''));if(d)box.append(el(p,'span',d))};box.setAttribute('role','img');label(box,tripWhen(p,t,x));
 if(n>1)put(t('in','in'),n,t('Tagen','days'));else if(n===1)put('',t('Morgen','Tomorrow'),'',true);else if(n===0)put('',t('Heute','Today'),'',true);else if(under(p,x))put(t('Tag','Day'),1-n,t('von','of')+' '+((x.nights||0)+1));else put('',t('Vorbei','Over'),'',true);return box;
}
/** Goes to a part of the trip because somebody tapped for it. */
function goTo(c,{part='',phase='',who=''},spot=''){const {p,r}=c;if(part)r.part=part;if(phase)r.phase=phase;if(who)r.who=who;p.render();const n=p.shadowRoot.querySelector(spot||'.trips-view .trip-list');n?.scrollIntoView?.({block:'center'});const f=n?.matches('button')?n:[...n?.querySelectorAll('button')||[]].find(b=>b.checkVisibility?.()!==false);f?.focus({preventScroll:true})}
function chooser(c,x,h){
 const {p,t,r}=c,v=p.data.trips,next=v.rows.filter(y=>y.end>=p.data.today),offers=(v.offers||[]).length;if(v.rows.length<2&&!offers)return null;
 const b=button(p,'',()=>tripsWindow(c,x,{pick:id=>{r.trip=id;r.phase=r.part='';p.render();p.shadowRoot.querySelector('[data-trip-open=trips]')?.focus({preventScroll:true})},offer:y=>c.show('trip',blank(p,y)),skip:y=>c.send({action:'trip_skip',start:y.start,end:y.end})}),'trip-chooser');
 b.append(own(el(p,'span',x.title)));b.dataset.tripOpen='trips';b.setAttribute('aria-haspopup','dialog');label(b,x.title+'. '+t('Andere Reise wählen','Choose Another Trip'));h.replaceChildren(b);
 const n=el(p,'small',null,'trip-more');n.append(...[next.length>1?el(p,'span',next.length+' '+t('Reisen','trips')):null,offers?el(p,'span',offers+' '+(offers===1?t('Urlaub ohne Liste','time away without a list'):t('Urlaube ohne Liste','times away without a list'))):null].filter(Boolean).flatMap((y,i)=>i?[' · ',y]:[y]));return n.childElementCount?n:null;
}
function detail(c,x,view){
 const {p,t,r}=c,over=x.end<p.data.today,first=over?'back':x.start<=p.data.today&&beforeLeaving(x).every(i=>i.done||i.phase==='pack')?'back':x.start===p.data.today?'leave':'pack',phase=r.phase||=first;
 const box=el(p,'section',null,'care-section trip-hero'),about=el(p,'div',null,'trip-about'),head=el(p,'div',null,'trip-head'),copy=el(p,'div',null,'trip-title');box.dataset.trip=x.id;
 const h2=own(el(p,'h2',x.title)),others=chooser(c,x,h2);copy.append(...[others,h2,el(p,'small',tripDates(t,x))].filter(Boolean));const long=el(p,'small');if(x.place&&x.place!==x.title)long.append(own(el(p,'span',x.place)),' · ');long.append(x.nights?x.nights+' '+(x.nights===1?t('Nacht','night'):t('Nächte','nights')):t('Tagesausflug','Day trip'));copy.append(long);if(x.leave_at&&!over)copy.append(el(p,'small',t('Abfahrt um ','Leaving at ')+x.leave_at));
 const actions=[menu(p,t('Bearbeiten','Edit'),'edit',()=>c.show('trip',{...blank(p,x),from:'',words:[],suggest:true})),menu(p,t('Aus einer To-do-Liste','From a To-Do List'),'list',()=>c.show('todo',{to:x.id,list:null,entity:''}))];
 if(p.data.preferences?.medicine_enabled===true&&me(p)&&x.people.includes(me(p))&&!over)actions.push(menu(p,t('Meine Medikamente dazu','Add My Medicines'),'list',()=>medicines(c,x)));
 
 actions.push(menu(p,t('Als Vorlage speichern','Save as a Template'),'list',()=>c.show('template',{id:x.id,name:x.title})),menu(p,t('Liste drucken','Print the List'),'list',()=>printList(c,x)),removeButton(p,t('Reise löschen','Delete Trip'),async()=>{if(await p.confirmDialog(t('Diese Reise mit der Packliste löschen?','Delete this trip with its packing list?')+'\n'+x.title)){r.trip='';c.send({action:'trip_delete',id:x.id},t('Gelöscht.','Deleted.'))}}));
 head.append(dayTile(p,t,x),copy);about.append(head);const tags=known(p,x).flatMap(f=>f(t)),line_=el(p,'div',null,'trip-people');
 // Everybody who comes along: first the people, then the pets with their picture or a paw. Pets are only shown, never counted.
 const known_=x.people.filter(id=>personName(p,id)),along=pets(p).filter(y=>x.pets.includes(y.id));
 if(known_.length||along.length){const faces=el(p,'span',null,'trip-faces-row');for(const id of known_)faces.append(face(p,id));for(const y of along)faces.append(petPhoto(p,y,{cls:'trip-pet'}));own(label(faces,[...known_.map(id=>personName(p,id)),...along.map(y=>y.name)].join(', ')));faces.setAttribute('role','img');line_.append(faces)}
 if(tags.length){const facts=el(p,'span',null,'trip-tags');tags.forEach((y,i)=>facts.append(i?' ':'',el(p,'span',y+(i<tags.length-1?' ·':''))));line_.append(facts)}if(line_.childElementCount)about.append(line_);if(!over&&!x.kinds.length&&!x.transport&&!x.weather.length){const b=button(p,t('Reiseart und Wetter ergänzen','Add Kind of Trip and Weather'),()=>kindWindow(p,t,x),'trip-quiet');b.dataset.tripOpen='kinds';about.append(b)}if(!over&&along.length&&p.data.preferences?.pets_enabled===true){const b=button(p,t('Tierarzt in der Nähe','Vet Nearby'),()=>vetWindow(p,t,{trip:x}),'trip-quiet');b.dataset.tripOpen='vet';about.append(b)}
 if(x.note){const note=fold(p,t('Notiz','Note'),r.open.has('note'),[own(el(p,'p',x.note,'flat-text'))]);note.dataset.tripNote='';note.addEventListener('toggle',()=>{note.open?r.open.add('note'):r.open.delete('note')});about.append(note)}
 box.append(about);if(!over){const n=progress(c,x);if(n)box.append(n)}const acts=more(p,t,x.title,actions);acts.classList.add('trip-acts');box.append(acts);
 view.append(box);const steps=nextBox(c,x,{over,go:(at,spot)=>goTo(c,at,spot)});if(steps)view.append(steps);
 // Left the course and what belongs to it, right the list.
 const board=el(p,'div',null,'trip-board'),pack=el(p,'div',null,'trip-pack'),parts=[['list',pack],['way',courseBox(c,x,over)],['money',payBox(c,x,over)],['money',purseBox(c,x)],['way',weatherBox(c,x)],['way',homeBox(c,x,over)]].filter(y=>y[1]);
 // A phone shows one part at a time: the list until they leave, from then on the course.
 const names=[['list',t('Packliste','Packing List')],['way',t('Verlauf','Journey')],['money',t('Kosten','Costs')]].filter(([id])=>parts.some(y=>y[0]===id)),part=r.part=names.some(y=>y[0]===r.part)?r.part:!over&&x.start<=p.data.today?'way':'list',tabs=el(p,'div',null,'segmented flat-parts trip-parts');tabs.setAttribute('role','group');label(tabs,t('Ansicht','View'));
 for(const [id,name] of names){const b=button(p,name,()=>{r.part=id;p.render()});b.dataset.tripPart=id;b.setAttribute('aria-pressed',String(part===id));b.classList.toggle('active',part===id);tabs.append(b)}
 for(const [id,node] of parts){node.classList.toggle('is-other',id!==part);board.append(node)}view.append(tabs,board);
 const choices=[];const short={before:t('Vorbereitung','Preparation'),pack:t('Packen','Pack'),leave:t('Abfahrt','Leaving'),back:t('Danach','After')};for(const [id] of PHASES){const open=x.items.filter(i=>i.phase===id&&!i.done).length,b=button(p,'',()=>{r.phase=id;p.render()});b.append(el(p,'span',short[id]));if(open)b.append(el(p,'small',open));label(b,short[id]+(open?' · '+open+' '+t('offen','open'):''));b.dataset.tripPhase=id;b.setAttribute('aria-pressed',String(phase===id));choices.push(b)}const phasePick=pick(p,t('Abschnitt','Section'),short[phase],choices,'trip-phases'),tools=el(p,'div',null,'look-choices trip-tools');tools.append(phasePick);
 if(phase==='leave'){const h=houseBox(c);if(h)pack.append(h)}
 const rows=x.items.filter(i=>i.phase===phase),own_=x.people.includes(me(p))?me(p):'',persons=x.people.filter(id=>rows.some(i=>i.person===id)),split=phase==='pack'&&x.people.length>1&&rows.some(i=>i.person)&&rows.some(i=>!i.person);
 // Packing: only mine, what we share, or everything. The other parts of the list belong to everybody anyway.
 const mine=i=>i.person===own_||!i.person&&(i.private||i.taker===own_),shared=i=>!i.person&&!i.private,who=phase!=='pack'?'all':r.who==='shared'&&split?'shared':(r.who===own_||!r.who)&&own_&&split&&rows.some(mine)?own_:persons.includes(r.who)&&persons.length>1?r.who:'all';
 const shown=rows.filter(i=>who==='all'||(who==='shared'?shared(i):who===own_?mine(i):i.person===who||i.taker===who)).filter(i=>!r.only||!i.done),list=el(p,'section',null,'care-section trip-list');
 if(split){const seg=el(p,'div',null,'segmented flat-parts trip-whose');seg.setAttribute('role','group');label(seg,t('Welche Dinge?','Which things?'));for(const [id,name,some] of [[own_,t('Nur ich','Only Me'),own_?rows.filter(mine):[]],['shared',t('Gemeinsam','Shared'),rows.filter(shared)],['all',t('Alle','All'),rows]]){if(!some.length)continue;const n=some.filter(i=>!i.done).length,b=button(p,'',()=>{r.who=id;p.render()}),on=who===id||id==='all'&&persons.includes(who)&&who!==own_;b.append(el(p,'span',name));if(n)b.append(el(p,'small',n));label(b,name+(n?' · '+n+' '+t('offen','open'):''));b.dataset.tripWhose=id===own_?'me':id;b.setAttribute('aria-pressed',String(on));b.classList.toggle('active',on);seg.append(b)}list.append(seg)}
 if((!split||who==='all'||persons.includes(who)&&who!==own_)&&phase==='pack'&&persons.length>1){const chips=[['all',t('Alle','Everyone')],...persons.map(id=>[id,personName(p,id)])].map(([id,name])=>{const b=button(p,'',()=>{r.who=id;p.render()});if(id!=='all')b.append(face(p,id));b.append(id==='all'?el(p,'span',name):own(el(p,'span',name)));b.dataset.kitChip=id;b.setAttribute('aria-pressed',String(who===id));return b}),whom=pick(p,t('Für wen?','For whom?'),who==='all'?t('Alle','Everyone'):personName(p,who),chips);if(who!=='all')own(whom.querySelector('summary>span'));tools.append(whom)}
 if(rows.some(i=>i.done)){const b=button(p,t('Nur offene','Only Open'),()=>{r.only=!r.only;p.render()},'look-toggle');b.dataset.kitChip='open';b.setAttribute('aria-pressed',String(r.only));tools.append(b)}
 const person=who==='all'||who==='shared'?'':who,add=button(p,phase==='pack'?t('+ Sache hinzufügen','+ Add an Item'):t('+ Punkt hinzufügen','+ Add a Point'),()=>itemWindow(p,t,x,{phase,person}),'look-link look-plus');add.dataset.tripOpen='item';list.prepend(tools);
 const groups=el(p,'div',null,'trip-groups'+(phase==='pack'?'':' is-plain'));for(const [id,de,en] of GROUPS){const some=shown.filter(y=>y.group===id);if(!some.length)continue;const part=el(p,'div',null,'trip-group');if(phase==='pack'){const h=el(p,'div',null,'trip-group-head'),b=button(p,'+',()=>itemWindow(p,t,x,{phase,group:id,person}),'look-add');label(b,t('Sache hinzufügen','Add an Item')+' · '+t(de,en));b.dataset.tripOpen='item-'+id;h.append(el(p,'h3',t(de,en)),b);part.append(h)}for(const y of who==='all'?together(some):some.map(z=>[z]))part.append(line(c,x,y,who));phase==='pack'||!groups.lastElementChild?groups.append(part):groups.lastElementChild.append(...part.childNodes)}if(groups.childElementCount)list.append(groups);
 if(!shown.length)list.append(el(p,'p',rows.length?who==='shared'&&!rows.some(shared)?t('Noch nichts Gemeinsames auf der Liste.','Nothing shared on the list yet.'):t('Alles erledigt.','All done.'):t('Hier steht noch nichts.','Nothing here yet.'),'caption'));
 list.append(add);pack.append(list);
}
/** How far the packing is, in one sentence with one bar. What still has to be done at home comes behind it. */
function progress(c,x){
 const {p,t}=c,count=id=>{const all=x.items.filter(i=>i.phase===id);return [all.filter(i=>i.done).length,all.length]},[done,all]=count('pack'),[early,first]=count('before');if(!all&&!first)return null;
 const box=el(p,'div',null,'trip-progress'),line=el(p,'p'),strong=el(p,'strong',all?done+' '+t('von','of')+' '+all:early+' '+t('von','of')+' '+first);line.append(strong,' ',el(p,'span',all?t('eingepackt','packed'):t('vorher erledigt','done beforehand')));
 // The bar counts everybody. With one person chosen their own share stands next to it.
 const share=el(p,'p',null,'trip-share'),mine=x.items.filter(i=>i.phase==='pack'&&i.person&&i.person===(personName(p,c.r.who)?c.r.who:me(p)));if(all&&x.people.length>1){line.append(' ',el(p,'span',t('von allen zusammen','by everyone together')));if(mine.length)share.append(own(el(p,'span',personName(p,mine[0].person)+': '+mine.filter(i=>i.done).length+' / '+mine.length)))}
 if(all)for(const y of counted(x).filter(z=>z.id!=='pack'))share.append(el(p,'span',t(y.de,y.en)+': '+y.done+' / '+y.all));
 box.append(line,...(share.childElementCount?[share]:[]),bar(p,t,all?done:early,all||first));return box;
}
const templateForm=c=>{const {p,t,r}=c,k=c.kit();return c.editor(t('Als Vorlage speichern','Save as a Template'),[hint(p,t('Die Liste ohne Haken, zum Beispiel „Zeltlager“ oder „Wochenende bei Oma“. Private Einträge kommen nicht mit. Gibt es den Namen schon, wird die Vorlage ersetzt.','The list without ticks, for example "Scout camp" or "Weekend at Grandma’s". Private entries are left out. If the name exists already, the template is replaced.')),k.field(t('Name','Name'),k.input('name','text',{maxLength:60}))],()=>r.form.name.trim()?c.send({action:'trip_template_save',id:r.form.id,name:r.form.name},t('Vorlage gespeichert.','Template saved.')):c.fail(t('Bitte einen Namen eintragen.','Please enter a name.')))};

function trips(c,view){
 const {p,t,r}=c,v=p.data.trips;if(p.tripOpen!==undefined){if(v.rows.some(y=>y.id===p.tripOpen)&&r.trip!==p.tripOpen){r.trip=p.tripOpen;r.phase=r.part=''}delete p.tripOpen}
 const next=v.rows.filter(x=>x.end>=p.data.today),past=v.rows.filter(x=>x.end<p.data.today).reverse(),x=v.rows.find(y=>y.id===r.trip)||next[0]||past[0];if(r.trip!==x.id){r.trip=x.id;r.phase=r.part=''}
 detail(c,x,view);
 const again=past.filter(y=>y!==x);if(again.length||v.templates.length)view.append(fold(p,t('Frühere Reisen und Vorlagen','Earlier Trips and Templates'),r.open.has('past'),again.slice(0,20).map(y=>row(p,[own(el(p,'strong',y.title)),el(p,'small',tripDates(t,y))],[button(p,t('Ansehen','Open'),()=>{r.trip=y.id;r.phase=r.part='';p.render()}),button(p,t('Wieder verwenden','Use Again'),()=>c.show('trip',blank(p,{title:y.title,place:y.place,stay:y.stay||'',address:y.address||'',geo:y.geo||null,phone:y.phone||'',link:y.link||'',host:y.host||'',email:y.email||'',host_address:y.host_address||'',checkin:y.checkin||'',checkout:y.checkout||'',kinds:y.kinds,transport:y.transport,people:y.people.filter(id=>personName(p,id)),laundry:y.laundry,abroad:y.abroad,from:'copy:'+y.id,suggest:false})))])),
  v.templates.map(y=>row(p,[own(el(p,'strong',y.name)),el(p,'small',t('Vorlage','Template')+' · '+y.count+' '+t('Einträge','entries'))],[button(p,t('Verwenden','Use'),()=>c.show('trip',blank(p,{title:y.name,from:'template:'+y.id,suggest:false}))),more(p,t,y.name,[removeButton(p,t('Vorlage löschen','Delete Template'),async()=>{if(await p.confirmDialog(t('Diese Vorlage löschen?','Delete this template?')+'\n'+y.name))c.send({action:'trip_template_delete',id:y.id},t('Gelöscht.','Deleted.'))})])]))));
 view.querySelector('details.care-more')?.addEventListener('toggle',e=>{e.target.open?r.open.add('past'):r.open.delete('past')});
}
const withOffers=(c,box)=>{const soon=offerBox(c);if(!soon)return box;const n=el(c.p,'div',null,'care-view');n.append(soon,box);return n};
export const page=flatPage({id:'trips',title:['Reisen & Packlisten','Trips & Packing Lists'],parts:[['trips',['Reisen','Trips']]],fresh:()=>({trip:'',phase:'',who:'',only:false,weather:{},map:{},place:{},drive:{},places:{}}),
 head:c=>{const {p,t}=c;return p.data.trips.rows.length?{add:[t('+ Reise','+ Trip'),()=>c.show('trip',blank(p))]}:{empty:withOffers(c,emptyBox(p,t('Wohin geht es als Nächstes?','Where do you go next?'),t('Sag kurz, wann ihr fahrt und was ihr vorhabt. Alltagshub schlägt für jede Person vor, was mit muss, und erinnert euch an alles, was vorher zu tun ist.','Say when you leave and what you are up to. Alltagshub suggests what every person has to take and reminds you of everything to do beforehand.'),button(p,t('Reise planen','Plan a Trip'),()=>c.show('trip',blank(p)),'active')))}},
 views:{trips},forms:{trip:tripForm,calendar:calendarForm,todo:todoForm,template:templateForm,start_add:c=>['trip',blank(c.p)],start_pay:c=>{const s=c.p.tripSpot;delete c.p.tripSpot;if(s){Object.assign(c.r,{trip:s.trip,part:'money',screen:''});requestAnimationFrame(()=>{if(c.p.tab==='trips')goTo(c,{part:'money'},'[data-trip-pay="'+s.pay+'"]')})}return null},start_away:c=>{const x=c.p.tripSpan;delete c.p.tripSpan;return x?['trip',blank(c.p,x)]:null}}});
