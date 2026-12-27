// Trips and packing lists: where to, who comes along, what to take, what to do before leaving and after coming home.
// Weather, calendars, to-do lists and open windows are read from Home Assistant by this device. Only looking up an address asks somebody else.
import {el,button} from './wall-widgets.js?v=0.92.0-beta.6';
import {displayDate} from './design-system.js?v=0.92.0-beta.6';
import {fold,foot,hint,more,row,section} from './page-kit.js?v=0.92.0-beta.6';
import {dayName,flatSend,label,own,ownChoices,personName,plus} from './flat-cards.js?v=0.92.0-beta.6';
import {admin,emptyBox,face,flatPage,link,me,menu,removeButton,speech} from './flat-parts.js?v=0.92.0-beta.6';
import {serverMessage} from './server-messages.js?v=0.92.0-beta.6';
import {forecastDays,forecastKind,weatherCondition} from './wall-ui.js?v=0.92.0-beta.6';
import {GROUPS,KINDS,PHASES,TRANSPORT,WEATHER,itemName,itemText,word} from './trips-words.js?v=0.92.0-beta.6';
import {bar,beforeLeaving,daysTo,nameLine,tick,tripDates,tripWhen,under} from './trips-card.js?v=0.92.0-beta.6';
import {awayText,coordinates,findPlace,mapView,openLink,routeLink,routes} from './trip-map.js?v=0.92.0-beta.6';

const names=(t,list)=>list.map(x=>[x[0],t(x[1],x[2])]);
const entity=(p,id)=>p.hass?.states?.[id],entityName=(p,id)=>String(entity(p,id)?.attributes?.friendly_name||id);
const ids=(p,domain)=>Object.keys(p.hass?.states||{}).filter(x=>x.startsWith(domain+'.')).sort((a,b)=>entityName(p,a).localeCompare(entityName(p,b)));
const flip=(list,v)=>list.includes(v)?list.filter(x=>x!==v):[...list,v];
const allPeople=p=>p.data.people||[],pets=p=>(p.data.pets||[]).filter(x=>!x.archived);
const shopping=p=>p.data.preferences?.shopping_enabled!==false&&(typeof p.accessAllowed!=='function'||p.accessAllowed('shopping_add')!==false);
const service=(p,domain,name,entity_id,data={},answer=false)=>p.hass.callWS({type:'call_service',domain,service:name,target:{entity_id},service_data:data,...(answer?{return_response:true}:{})});

// ---- one trip: where, when, who ----------------------------------------------------------------------------------------------
const STAY={stay:'',address:'',geo:null,phone:'',link:'',booking:'',leave_at:'',checkin:'',checkout:''};
const blank=(p,x={})=>({id:'',title:'',place:'',start:'',end:'',kinds:[],transport:'',weather:[],people:allPeople(p).map(y=>y.id),pets:[],laundry:false,abroad:false,note:'',remind:2,forecast:'',from:'',words:[],suggest:true,...STAY,...x});
// Where they stay. The address is looked up only when somebody taps the button, and the pin is kept with the trip.
async function lookUp(c,at,words,found){
 const {p,r,t}=c;if(!words.trim()||at.finding)return;at.finding=true;at.trouble='';r.error='';at.hits=null;p.render();const asked=at.address;
 // Somebody who typed on meanwhile gets no pin for the address from before.
 try{const list=await findPlace(p,words);if(at.address!==asked);else if(list.length===1)found(list[0]);else at.hits=list}catch(e){at.trouble=serverMessage(p,e)||t('Die Adresssuche ist gerade nicht erreichbar.','The address search cannot be reached right now.')}
 at.finding=false;p.render();
}
function hitList(c,at,found){
 const {p,t}=c,box=el(p,'div',null,'trip-hits');box.setAttribute('role','group');label(box,t('Gefundene Orte','Places found'));
 for(const x of at.hits){const b=button(p,'',()=>{at.hits=null;found(x);p.render()});b.append(own(el(p,'span',x.name||x.address)));if(x.name)b.append(own(el(p,'small',x.address)));b.dataset.placeHit='';box.append(b)}
 return at.hits.length?box:Object.assign(el(p,'p',t('Dazu wurde nichts gefunden. Oft hilft es, nur Straße und Ort einzutragen.','Nothing found for this. It often helps to enter only the street and the town.'),'care-hint'),{role:'status'});
}
// The own words stay when they say more, for example when the map does not know the house number or names another part of the town.
const parts=s=>s.toLowerCase().match(/[\p{L}\p{N}]+/gu)||[];
function stayPart(c,k){
 const {p,t,r}=c,d=r.form,use=x=>{d.geo=x.geo;d.trouble='';if(!coordinates(d.address)&&!parts(d.address).some(w=>!parts(x.name+' '+x.address).includes(w)))d.address=x.address;if(x.name&&!d.stay)d.stay=x.name;r.dirty=true};
 const address=k.input('address','text',{maxLength:200,autocomplete:'off',placeholder:t('Straße und Hausnummer, Ort','Street and number, town')}),look=el(p,'div',null,'trip-lookup'),draw=()=>{
  const b=button(p,d.finding?t('Wird gesucht …','Looking …'):t('Auf der Karte finden','Find on the map'),()=>lookUp(c,d,d.address||[d.stay,d.place].filter(Boolean).join(', '),use));b.dataset.placeFind='';b.disabled=!!d.finding;
  look.replaceChildren(...(d.geo?[Object.assign(el(p,'p',t('Auf der Karte gefunden. Passt die Stelle?','Found on the map. Is it the right spot?'),'trip-found'),{role:'status'}),placeMap(c,d)]:[b,hint(p,t('Dafür geht nur diese Adresse an OpenStreetMap. Ohne Karte kannst du sie einfach so speichern.','Only this address is sent to OpenStreetMap for that. You can also simply save it without a map.'))]),...(d.trouble?[Object.assign(el(p,'p',d.trouble,'error'),{role:'alert'})]:[]),...(d.hits&&!d.geo?[hitList(c,d,use)]:[]));
 };
 // Another address is another place, so the old pin goes at once.
 address.addEventListener('input',()=>{if(d.geo||d.hits||d.trouble){d.geo=null;d.hits=null;d.trouble='';draw()}});draw();
 const extra=fold(p,t('Telefon, Buchung und Uhrzeiten','Phone, booking and times'),r.open.has('stay')||!!(d.phone||d.link||d.booking||d.checkin||d.checkout),k.grid(k.field(t('Einzug ab','Check-in from'),k.input('checkin','time')),k.field(t('Auszug bis','Check-out until'),k.input('checkout','time')),k.field(t('Telefon','Phone'),k.input('phone','tel',{maxLength:40})),k.field(t('Buchungsnummer','Booking number'),k.input('booking','text',{maxLength:60,autocomplete:'off'})),k.field(t('Link zur Unterkunft oder Buchung','Link to the place or the booking'),k.input('link','url',{maxLength:500,placeholder:'https://'}))));
 extra.addEventListener('toggle',()=>{extra.open?r.open.add('stay'):r.open.delete('stay')});
 return k.part(t('Wo schlaft ihr?','Where do you stay?'),k.field(t('Unterkunft (freiwillig)','Accommodation (optional)'),k.input('stay','text',{maxLength:80,placeholder:t('Zum Beispiel: Ferienhaus Seeblick','For example: Lakeview cottage')})),k.field(t('Genaue Adresse (freiwillig)','Exact address (optional)'),address),look,extra);
}
/** Map, address and the way there. Without an address only the way to the town and the hint that more is possible. */
function placeBox(c,x,over){
 const {p,t,r}=c,box=el(p,'div',null,'trip-place'),ways=over?[]:routes(p,t,x),at=r.place.id===x.id?r.place:r.place={id:x.id,hits:null,finding:false,trouble:''},edit=()=>c.show('trip',{...blank(p,x),from:'',words:[],suggest:true});
 const facts=[],fact=(name,...value)=>facts.push(el(p,'dt',name),((n)=>{n.append(...value);return n})(own(el(p,'dd'))));
 if(x.checkin)fact(t('Einzug ab','Check-in from'),x.checkin);if(x.checkout)fact(t('Auszug bis','Check-out until'),x.checkout);
 if(x.phone)fact(t('Telefon','Phone'),link(p,x.phone,'tel:'+x.phone.replace(/[^\d+]/g,'')));if(x.booking)fact(t('Buchung','Booking'),x.booking);if(/^https?:/i.test(x.link||''))fact(t('Link','Link'),link(p,x.link.replace(/^https?:\/\/(www\.)?/i,'').split(/[/?#]/)[0],x.link));
 if(x.address||x.stay){const n=el(p,'div',null,'trip-address');if(x.stay)n.append(own(el(p,'strong',x.stay)));if(x.address)n.append(own(el(p,x.stay?'span':'strong',x.address)));const far=awayText(p,t,x.geo);if(far&&!over)n.append(el(p,'small',far));box.append(n)}
 if(facts.length){const n=el(p,'dl',null,'trip-facts');n.append(...facts);box.append(n)}
 if(!over&&x.address&&!x.geo){const n=el(p,'div',null,'trip-lookup'),b=button(p,at.finding?t('Wird gesucht …','Looking …'):t('Auf der Karte zeigen','Show on the map'),()=>lookUp(c,at,x.address,y=>c.send({action:'trip_save',id:x.id,geo:y.geo})));b.disabled=at.finding;b.dataset.placeFind='';n.append(b,hint(p,t('Dafür geht nur diese Adresse an OpenStreetMap.','Only this address is sent to OpenStreetMap for that.')));if(at.trouble)n.append(Object.assign(el(p,'p',at.trouble,'error'),{role:'alert'}));if(at.hits)n.append(hitList(c,at,y=>c.send({action:'trip_save',id:x.id,geo:y.geo})));box.append(n)}
 if(!over&&!x.address){const b=button(p,t('Adresse eintragen','Enter the address'),edit);b.dataset.placeAdd='';if(ways.length)b.className='trip-route';if(!x.geo&&!x.stay&&!facts.length)box.classList.add('is-short');if(!ways.length)box.append(foot(p,b));else ways.add=b}
 if(ways.length){const n=el(p,'div',null,'trip-routes');n.setAttribute('role','group');label(n,t('Route starten','Start the route'));for(const [i,w] of ways.slice(0,2).entries())n.append(routeLink(p,w,t,i?'':'is-main'));if(ways.add)n.append(ways.add);box.append(n)}
 return box.childElementCount?box:null;
}
const placeMap=(c,x)=>mapView(c.p,c.t,x.geo,x.stay||x.address||x.place||x.title,c.r.map);
function tripForm(c){
 const {p,t,r}=c,d=r.form,k=c.kit(),v=p.data.trips,start=k.input('start','date',{required:true}),end=k.input('end','date',{min:d.start});
 start.addEventListener('change',()=>{end.min=d.start;if(!d.end||d.end<d.start){d.end=d.start;end.value=d.start}});
 const sources=[['',t('Vorschläge von Alltagshub','Suggestions from Alltagshub')],...v.templates.map(x=>['template:'+x.id,x.name]),...v.rows.map(x=>['copy:'+x.id,x.title+' · '+displayDate(x.start)])],weather=ids(p,'weather');
 const from=d.id||sources.length<2?null:k.field(t('Womit fängt die Liste an?','What does the list start with?'),k.select('from',sources,true));
 return c.editor(d.id?t('Reise bearbeiten','Edit trip'):t('Reise planen','Plan a trip'),[
  d.id?null:foot(p,button(p,t('Aus einem Kalender','From a calendar'),()=>calendar(c)),button(p,t('Aus einer To-do-Liste','From a to-do list'),()=>{c.show('todo',{to:'',keep:d,list:null,entity:''});r.dirty=true})),
  d.words.length?hint(p,d.words.length+' '+t('Einträge aus deiner To-do-Liste kommen mit auf die Packliste.','entries of your to-do list go on the packing list, too.')):null,
  k.part('',k.grid(k.field(t('Wie heißt die Reise?','What is the trip called?'),k.input('title','text',{maxLength:80,placeholder:t('Zum Beispiel: Ostsee','For example: Seaside')})),k.field(t('Ort (freiwillig)','Place (optional)'),k.input('place','text',{maxLength:80}))),k.grid(k.field(t('Hinfahrt','Leaving'),start),k.field(t('Rückfahrt','Coming home'),end))),
  stayPart(c,k),
  k.part(t('Was habt ihr vor?','What are you up to?'),k.chips(t('Was habt ihr vor?','What are you up to?'),names(t,KINDS),x=>d.kinds.includes(x),x=>{d.kinds=flip(d.kinds,x)})),
  allPeople(p).length?k.part(t('Wer fährt mit?','Who comes along?'),ownChoices(k.chips(t('Wer fährt mit?','Who comes along?'),allPeople(p).map(x=>[x.id,x.name]),x=>d.people.includes(x),x=>{d.people=flip(d.people,x)},x=>face(p,x))),pets(p).length?ownChoices(k.chips(t('Haustiere','Pets'),pets(p).map(x=>[x.id,x.name]),x=>d.pets.includes(x),x=>{d.pets=flip(d.pets,x)})):null):null,
  k.part(t('Wie wird das Wetter?','What will the weather be like?'),k.chips(t('Wie wird das Wetter?','What will the weather be like?'),names(t,WEATHER),x=>d.weather.includes(x),x=>{d.weather=flip(d.weather,x)}),weather.length?k.field(t('Wetter am Reiseziel aus Home Assistant','Weather at the destination from Home Assistant'),ownChoices(k.select('forecast',[['',t('Keins','None')],...weather.map(x=>[x,entityName(p,x)])])),t('Die meisten Wetterquellen zeigen das Wetter zu Hause. Für das Reiseziel legst du in Home Assistant eine eigene mit dem Ort an.','Most weather sources show the weather at home. For the destination, add one of its own with that place in Home Assistant.')):null),
  k.part('',k.grid(k.field(t('Womit reist ihr?','How do you travel?'),k.select('transport',names(t,TRANSPORT))),k.field(t('Abfahrt um (freiwillig)','Leaving at (optional)'),k.input('leave_at','time')),k.field(t('An offene Dinge erinnern','Remind about open things'),k.select('remind',[[0,t('Nicht erinnern','Do not remind')],[1,t('Am Abend davor','The evening before')],[2,t('2 Tage vorher','2 days before')],[3,t('3 Tage vorher','3 days before')],[5,t('5 Tage vorher','5 days before')],[7,t('1 Woche vorher','1 week before')]]))),...k.toggle('abroad',t('Es geht ins Ausland','We go abroad')),...k.toggle('laundry',t('Dort können wir waschen','We can do laundry there'),t('Dann reicht Kleidung für fünf Tage.','Then clothes for five days are enough.')),...(from?[from]:[]),...k.toggle('suggest',t('Passende Dinge vorschlagen','Suggest things that fit')),k.field(t('Notiz (freiwillig)','Note (optional)'),k.area('note',{maxLength:1000,rows:2})))],
  ()=>{
   if(!d.title.trim()&&!d.place.trim())return c.fail(t('Bitte einen Namen eintragen.','Please enter a name.'));if(!d.start)return c.fail(t('Bitte das Datum der Hinfahrt eintragen.','Please enter the date you leave.'));if(d.end&&d.end<d.start)return c.fail(t('Die Rückfahrt liegt vor der Hinfahrt.','You come home before you leave.'));
   const [way,id]=d.from.split(':'),known=new Set(v.rows.map(x=>x.id)),pick=['place','start','kinds','transport','weather','people','pets','laundry','abroad','note','forecast',...Object.keys(STAY)];
   c.send({action:'trip_save',...Object.fromEntries(pick.map(x=>[x,d[x]])),title:d.title.trim()||d.place.trim(),end:d.end||d.start,remind:Number(d.remind),suggest:d.suggest,...(d.id?{id:d.id}:{words:d.words,...(way?{[way]:id}:{})})},t('Gespeichert.','Saved.'),()=>{const made=p.data.trips.rows.find(x=>!known.has(x.id));r.trip=d.id||made?.id||'';r.phase=''});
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
 const {p,t,r}=c,d=r.form,box=el(p,'section',null,'care-editor'),back=x=>()=>{r.screen='trip';r.form={...d.keep,...x};r.error='';r.dirty=true;p.render()};box.append(el(p,'h2',t('Aus einem Kalender','From a calendar')),hint(p,t('Hier stehen Termine der nächsten sieben Monate, die länger als einen Tag dauern.','These are events of the next seven months that last longer than a day.')));
 if(!d.events)box.append(Object.assign(el(p,'p',t('Kalender werden gelesen …','Reading the calendars …'),'caption'),{role:'status'}));
 else if(!d.events.length)box.append(el(p,'p',r.error||t('Kein mehrtägiger Termin gefunden.','No event of several days found.'),r.error?'error':'caption'));
 else for(const x of d.events.slice(0,60)){const b=button(p,t('Übernehmen','Use'),back(x));label(b,t('Übernehmen','Use')+': '+x.title);box.append(row(p,[own(el(p,'strong',x.title)),el(p,'small',displayDate(x.start)+' '+t('bis','to')+' '+displayDate(x.end))],[b]))}
 box.append(foot(p,button(p,t('Zurück','Back'),back({}))));return box;
}
async function readTodo(c,id){const {p,r}=c,form=r.form;form.entity=id;form.list=null;r.error='';p.render();if(!id)return;try{const x=await service(p,'todo','get_items',id,{status:['needs_action']},true);form.list=(x?.response?.[id]?.items||[]).map(y=>String(y.summary||'').trim().slice(0,120)).filter(Boolean).slice(0,200);form.pick=[...form.list]}catch{form.list=[];r.error=c.t('Die Liste ließ sich nicht lesen.','The list could not be read.')}if(r.form===form)p.render()}
function todoForm(c){
 const {p,t,r}=c,d=r.form,k=c.kit(),box=el(p,'section',null,'care-editor'),lists=ids(p,'todo').filter(x=>x!=='todo.alltagshub_packliste'),s=el(p,'select');box.append(el(p,'h2',t('Aus einer To-do-Liste','From a to-do list')));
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
 const box=section(p,t('Wetter am Reiseziel','Weather at the destination'));if(!got.rows)return null;
 if(!rows.length){box.append(el(p,'p',t('Die Vorhersage reicht noch nicht bis zu eurer Reise.','The forecast does not reach your trip yet.'),'caption'));return box}
 const line=el(p,'div',null,'trip-weather');for(const y of rows.slice(0,10)){const n=el(p,'div');n.append(el(p,'small',dayName(p,y.day)),el(p,'strong',(Number.isFinite(y.temperature)?Math.round(y.temperature):'–')+'°'));if(Number.isFinite(y.templow))n.append(el(p,'small',Math.round(y.templow)+'°'));const sky=weatherCondition(y.condition),mark=el(p,'span',sky[2]||'·');mark.setAttribute('role','img');label(mark,t(sky[0],sky[1]));n.append(mark);line.append(n)}box.append(line);
 const f=entity(p,id).attributes?.temperature_unit==='°F',warm=v=>f?(v-32)/1.8:v,high=rows.map(y=>y.temperature).filter(Number.isFinite).map(warm),low=rows.map(y=>y.templow??y.temperature).filter(Number.isFinite).map(warm),found=[high.some(v=>v>=24)?'warm':'',low.some(v=>v<=7)?'cold':'',rows.some(y=>/rain|pouring|snowy|hail|lightning/.test(y.condition||''))?'rain':''].filter(Boolean),fresh=found.filter(y=>!x.weather.includes(y));
 if(fresh.length&&x.start>=p.data.today)box.append(row(p,[el(p,'span',t('Laut Vorhersage: ','According to the forecast: ')+fresh.map(y=>word(t,WEATHER,y)).join(', '))],[button(p,t('Packliste anpassen','Adjust the list'),()=>c.send({action:'trip_save',id:x.id,weather:[...x.weather,...fresh]},t('Packliste angepasst.','Packing list adjusted.')))]));return box;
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
 list(t('Lichter an','Lights on'),h.light,button(p,t('Alle ausschalten','Turn all off'),async()=>{if(!await p.confirmDialog(t('Alle eingeschalteten Lichter ausschalten?','Turn off all lights that are on?')))return;try{await service(p,'light','turn_off',h.light);p.notice=t('Lichter sind aus.','Lights are off.')}catch(e){p.error=serverMessage(p,e)}p.render()}));list(t('Geräte spielen noch','Devices still playing'),h.media);
 if(!h.open.length&&!h.lock.length&&!h.light.length&&!h.media.length)box.append(el(p,'p',t('Alles zu und aus. Ihr könnt los.','Everything is closed and off. You can go.'),'trip-fine'));
 box.append(hint(p,t('Gezählt wird, was in Home Assistant bekannt ist. Herd und Wasserhahn bitte selbst prüfen.','This counts what Home Assistant knows. Please check the cooker and the taps yourself.')));return box;
}

// ---- the list --------------------------------------------------------------------------------------------------------------------
const itemForm=c=>{
 const {p,t,r}=c,d=r.form,k=c.kit(),x=p.data.trips.rows.find(y=>y.id===d.trip);if(!x)return section(p,'');
 return c.editor(d.item?t('Eintrag bearbeiten','Edit entry'):t('Eintrag hinzufügen','Add an entry'),[k.part('',k.field(t('Was?','What?'),d.item?k.input('text','text',{maxLength:120}):k.area('text',{rows:3,maxLength:4000}),d.item?'':t('Mehrere Dinge: eins pro Zeile.','Several things: one per line.')),k.grid(k.field(t('Wohin damit?','Where does it belong?'),k.select('group',names(t,GROUPS))),k.field(t('Wann?','When?'),k.select('phase',names(t,PHASES))),k.field(t('Für wen?','For whom?'),ownChoices(k.select('person',[['',t('Für alle','For everyone')],...x.people.map(y=>[y,personName(p,y)])]))),k.field(t('Anzahl (freiwillig)','Amount (optional)'),k.input('qty','number',{min:0,max:999,inputMode:'numeric'}))),...k.toggle('private',t('Nur für mich sichtbar','Only visible to me'),t('Zum Beispiel ein Geschenk. Auch Admins sehen es hier nicht.','For example a present. Administrators do not see it here either.')))],
  ()=>{const words=d.item?[d.text.trim()]:d.text.split('\n').map(y=>y.trim()).filter(Boolean);if(!words[0])return c.fail(t('Bitte einen Namen eintragen.','Please enter a name.'));const rest={group:d.group,phase:d.phase,person:d.person,qty:Number(d.qty)||0,private:d.private};c.send(d.item?{action:'trip_item_edit',id:x.id,item:d.item,...rest,...(d.text.trim()===d.was?{}:{text:d.text.trim()})}:{action:'trip_item_add',id:x.id,words,...rest},t('Gespeichert.','Saved.'))});
};
/** The same thing for several people is one line with a face for each of them. */
export function together(items){const out=new Map();for(const x of items){const key=x.person?(x.key||x.text.toLowerCase())+'|'+x.phase+'|'+x.private:x.id;if(!out.has(key))out.set(key,[]);out.get(key).push(x)}return [...out.values()]}
function line(c,x,list,who){
 const {p,t}=c,first=list[0],n=el(p,'div',null,'trip-row'),done=list.every(i=>i.done),l=el(p,'label',null,'trip-check'),i=el(p,'input'),copy=el(p,'span',null,'trip-name'),each=[...new Set(list.map(y=>y.qty))];
 i.type='checkbox';i.checked=done;i.indeterminate=!done&&list.some(y=>y.done);i.dataset.tripItem=first.id;i.addEventListener('change',e=>{e.stopPropagation();tick(p,t,x,list.map(y=>y.id),i.checked,{},c.r)});copy.append(nameLine(p,t,first,each.length===1?first.qty:0));if(first.private)copy.append(el(p,'small',t('Nur für dich sichtbar','Only visible to you')));if(list.length===1&&first.done&&first.done_by&&first.done_by!==personName(p,me(p)))copy.append(own(el(p,'small',first.done_by)));l.classList.toggle('is-done',done);l.append(i,copy);n.append(l);
 if(who&&first.person){const faces=el(p,'div',null,'trip-faces');for(const y of list){const b=button(p,'',()=>tick(p,t,x,[y.id],!y.done,{},c.r),'trip-face');b.append(face(p,y.person));b.setAttribute('aria-pressed',String(!!y.done));b.dataset.tripFace=y.id;label(b,itemText(t,y)+', '+personName(p,y.person)+': '+(y.done?t('eingepackt','packed'):t('fehlt noch','still missing')));faces.append(b)}n.append(faces)}
 const edit=y=>speech(p,t).then(say=>c.show('item',{trip:x.id,item:y.id,text:itemName(say,y),was:itemName(say,y),group:y.group,phase:y.phase,person:y.person,qty:y.qty||'',private:y.private})),actions=list.length===1?[menu(p,t('Bearbeiten','Edit'),'edit',()=>edit(first))]:list.map(y=>menu(p,t('Bearbeiten: ','Edit: ')+personName(p,y.person),'edit',()=>edit(y)));
 if(shopping(p))actions.push(menu(p,t('Auf die Einkaufsliste','To the shopping list'),'list',()=>speech(p,t).then(say=>c.send({action:'trip_shop',id:x.id,words:[itemName(say,first)]},t('Steht auf der Einkaufsliste.','It is on the shopping list.')))));
 actions.push(removeButton(p,list.length===1?t('Entfernen','Remove'):t('Für alle entfernen','Remove for everyone'),()=>c.send({action:'trip_item_delete',id:x.id,items:list.map(y=>y.id)})));n.append(more(p,t,itemName(t,first),actions));return n;
}
async function medicines(c,x){
 const {p,t}=c,who=me(p);let list;try{list=(await p.request('care',{action:'list'}))?.medicines||[]}catch(e){p.error=serverMessage(p,e);p.render();return}
 const days=(x.nights||0)+1,rows=list.filter(m=>m.person===who&&!m.paused&&(!m.end||m.end>=x.start)),have=new Set(x.items.map(i=>i.text.toLowerCase())),words=rows.map(m=>m.name).filter(n=>!have.has(n.toLowerCase()));
 if(!words.length){p.notice=t('In deinem Medikamentenplan ist nichts, was noch fehlt.','There is nothing in your medicine plan that is still missing.');p.render();return}
 if(await p.confirmDialog(t('Diese Medikamente auf deine Packliste setzen? Nur du siehst sie dort.','Put these medicines on your packing list? Only you see them there.')+'\n'+words.join(', ')+'\n'+t('Dauer der Reise in Tagen: ','Length of the trip in days: ')+days+'\n'+t('Nimm genug mit und etwas Reserve.','Take enough and a little extra.')))c.send({action:'trip_item_add',id:x.id,words,group:'health',phase:'pack',person:who,private:true},t('Hinzugefügt.','Added.'));
}
const offered=(p,x)=>x.people.filter(id=>{const y=allPeople(p).find(z=>z.id===id);return y&&(admin(p)||id===me(p))&&!(y.absences||[]).some(z=>z.start<=x.start&&z.end>=x.end)});
async function away(c,x){const {p,t}=c,who=offered(p,x);if(await p.confirmDialog(t('Für diese Zeit als verreist eintragen? Aufgaben werden dann anders verteilt und Mahlzeiten ohne euch geplant.','Mark as away for this time? Tasks are then shared out differently and meals are planned without you.')+'\n'+who.map(id=>personName(p,id)).join(', ')))flatSend(p,t,{action:'time_off_set',people:who,new:{kind:'away',start:x.start,end:x.end}},{notice:t('Eingetragen. Gute Reise!','Entered. Have a good trip!'),r:c.r})}
function printList(c,x){
 const {p,t}=c,w=p.ownerDocument.defaultView.open('','_blank');if(!w){p.error=t('Drucken geht hier nicht. Bitte erlaube Fenster für diese Seite.','Printing does not work here. Please allow windows for this page.');p.render();return}w.opener=null;
 speech(p,t).then(say=>{
  const doc=w.document,put=(tag,text)=>{const n=doc.createElement(tag);n.textContent=text;doc.body.append(n)};doc.title=x.title;doc.body.style.cssText='font:15px/1.6 system-ui,sans-serif;max-width:42rem;margin:2rem auto;padding:0 1rem';put('h1',x.title);put('p',displayDate(x.start)+(x.end===x.start?'':' '+say('bis','to')+' '+displayDate(x.end))+(x.place?' · '+x.place:''));for(const y of [[x.stay,x.address].filter(Boolean).join(', '),x.phone,x.booking?say('Buchung','Booking')+': '+x.booking:''].filter(Boolean))put('p',y);
  for(const [id,de,en] of PHASES){const all=x.items.filter(i=>i.phase===id&&!i.private);if(!all.length)continue;put('h2',say(de,en));for(const who of ['',...x.people]){const rows=all.filter(i=>i.person===who);if(!rows.length)continue;put('h3',who?personName(p,who):say('Für alle','For everyone'));for(const i of rows)put('div',(i.done?'☑ ':'☐ ')+itemText(say,i))}}w.focus();w.print();
 });
}
const known=(p,x)=>[t=>x.kinds.map(y=>word(t,KINDS,y)),t=>x.transport?[word(t,TRANSPORT,x.transport)]:[],t=>x.weather.map(y=>word(t,WEATHER,y))];
/** "in 3 Tagen" as a small calendar sheet. */
function dayTile(p,t,x){
 const n=daysTo(p,x),box=el(p,'div',null,'trip-days'),put=(a,b,d,word=false)=>{if(a)box.append(el(p,'span',a));box.append(el(p,'strong',b,word?'is-word':''));if(d)box.append(el(p,'span',d))};box.setAttribute('role','img');label(box,tripWhen(p,t,x));
 if(n>1)put(t('in','in'),n,t('Tagen','days'));else if(n===1)put('',t('Morgen','Tomorrow'),'',true);else if(n===0)put('',t('Heute','Today'),'',true);else if(under(p,x))put(t('Tag','Day'),1-n,t('von','of')+' '+((x.nights||0)+1));else put('',t('Vorbei','Over'),'',true);return box;
}
function detail(c,x,view){
 const {p,t,r}=c,over=x.end<p.data.today,first=over?'back':x.start<=p.data.today&&beforeLeaving(x).every(i=>i.done||i.phase==='pack')?'back':x.start===p.data.today?'leave':'pack',phase=r.phase||first,all=beforeLeaving(x),done=all.filter(i=>i.done).length;
 const box=el(p,'section',null,'care-section trip-hero'),about=el(p,'div',null,'trip-about'),head=el(p,'div',null,'trip-head'),copy=el(p,'div',null,'trip-title');box.dataset.trip=x.id;
 copy.append(own(el(p,'h2',x.title)),el(p,'small',tripDates(t,x)));const long=el(p,'small');if(x.place&&x.place!==x.title)long.append(own(el(p,'span',x.place)),' · ');long.append(x.nights?x.nights+' '+(x.nights===1?t('Nacht','night'):t('Nächte','nights')):t('Tagesausflug','Day trip'));copy.append(long);if(x.leave_at&&!over)copy.append(el(p,'small',t('Abfahrt um ','Leaving at ')+x.leave_at));
 const actions=[menu(p,t('Bearbeiten','Edit'),'edit',()=>c.show('trip',{...blank(p,x),from:'',words:[],suggest:true})),menu(p,t('Aus einer To-do-Liste','From a to-do list'),'list',()=>c.show('todo',{to:x.id,list:null,entity:''}))];
 if(p.data.preferences?.medicine_enabled===true&&me(p)&&x.people.includes(me(p))&&!over)actions.push(menu(p,t('Meine Medikamente dazu','Add my medicines'),'list',()=>medicines(c,x)));if(offered(p,x).length&&!over&&x.nights)actions.push(menu(p,t('Als verreist eintragen','Mark as away'),'list',()=>away(c,x)));
 if(!over){const [,,waze]=routes(p,t,x),home=routes(p,t,x,{home:true})[0];if(waze)actions.push(menu(p,t('Route mit Waze','Route with Waze'),'move',()=>openLink(p,waze[2])));if(home)actions.push(menu(p,t('Route nach Hause','Route home'),'move',()=>openLink(p,home[2])))}
 actions.push(menu(p,t('Als Vorlage speichern','Save as a template'),'list',()=>c.show('template',{id:x.id,name:x.title})),menu(p,t('Liste drucken','Print the list'),'list',()=>printList(c,x)),removeButton(p,t('Reise löschen','Delete trip'),async()=>{if(await p.confirmDialog(t('Diese Reise mit der Packliste löschen?','Delete this trip with its packing list?')+'\n'+x.title)){r.trip='';c.send({action:'trip_delete',id:x.id},t('Gelöscht.','Deleted.'))}}));
 head.append(dayTile(p,t,x),copy,more(p,t,x.title,actions));about.append(head);const tags=known(p,x).flatMap(f=>f(t)),line_=el(p,'div',null,'trip-people');
 if(x.people.length){const faces=el(p,'span',null,'trip-faces-row');for(const id of x.people)faces.append(face(p,id));label(faces,x.people.map(id=>personName(p,id)).join(', '));faces.setAttribute('role','img');line_.append(faces)}
 for(const y of tags)line_.append(el(p,'span',y,'trip-tag'));if(line_.childElementCount)about.append(line_);if(x.note)about.append(own(el(p,'p',x.note,'flat-text')));
 if(all.length){const n=el(p,'div',null,'trip-progress');n.append(bar(p,t,done,all.length),el(p,'small',done+' '+t('von','of')+' '+all.length+' '+t('erledigt','done')));about.append(n)}
 box.append(about);const where=placeBox(c,x,over);if(x.geo&&!over)box.append(placeMap(c,x));if(where)box.append(where);view.append(box);
 const w=weatherBox(c,x);if(w)view.append(w);
 const steps=el(p,'div',null,'segmented flat-parts trip-phases');steps.setAttribute('role','group');label(steps,t('Abschnitt','Section'));const short={before:t('Vorher','Before'),pack:t('Packen','Pack'),leave:t('Abfahrt','Leaving'),back:t('Danach','After')};for(const [id] of PHASES){const open=x.items.filter(i=>i.phase===id&&!i.done).length,b=button(p,'',()=>{r.phase=id;p.render()});b.append(el(p,'span',short[id]));if(open)b.append(el(p,'small',open));label(b,short[id]+(open?', '+open+' '+t('offen','open'):''));b.dataset.tripPhase=id;b.setAttribute('aria-pressed',String(phase===id));b.classList.toggle('active',phase===id);steps.append(b)}view.append(steps);
 if(phase==='leave'){const h=houseBox(c);if(h)view.append(h)}
 const rows=x.items.filter(i=>i.phase===phase),own_=me(p),people=x.people.filter(id=>rows.some(i=>i.person===id)),wish=people.includes(r.who)||r.who==='all'?r.who:people.includes(own_)?own_:'all',who=people.length>1?wish:'all',shown=rows.filter(i=>who==='all'||!i.person||i.person===who).filter(i=>!r.only||!i.done),list=el(p,'section',null,'care-section trip-list');
 if(people.length>1||rows.some(i=>i.done)){const chips=el(p,'div',null,'care-chips');chips.setAttribute('role','group');label(chips,t('Für wen?','For whom?'));const chip=(text,on,run,key,mark=null)=>{const b=button(p,'',run);if(mark)b.append(mark);b.append(el(p,'span',text));b.dataset.kitChip=key;b.setAttribute('aria-pressed',String(on));chips.append(b)};if(people.length>1){chip(t('Alle','Everyone'),who==='all',()=>{r.who='all';p.render()},'all');for(const id of people)chip(personName(p,id),who===id,()=>{r.who=id;p.render()},id,face(p,id))}chip(t('Nur offene','Only open'),r.only,()=>{r.only=!r.only;p.render()},'open');list.append(chips)}
 const quick=el(p,'form',null,'trip-add'),i=el(p,'input'),add=button(p,t('Dazu','Add'),()=>quick.requestSubmit(),'active');i.type='text';i.maxLength=300;i.value=r.quick;i.placeholder=phase==='pack'?t('Was muss noch mit?','What else has to come along?'):t('Woran musst du denken?','What do you have to think of?');i.dataset.tripQuick='';label(i,i.placeholder);for(const type of ['input','change'])i.addEventListener(type,e=>{e.stopPropagation();r.quick=i.value});
 quick.addEventListener('submit',e=>{e.preventDefault();e.stopPropagation();const words=i.value.split(/[,;\n]/).map(y=>y.trim()).filter(Boolean);if(!words.length)return;flatSend(p,t,{action:'trip_item_add',id:x.id,words,phase,person:who==='all'?'':who},{r,after:()=>{r.quick=''}}).then(ok=>{if(ok)p.shadowRoot.querySelector('[data-trip-quick]')?.focus({preventScroll:true})})});quick.append(i,add);list.append(quick);
 const groups=el(p,'div',null,'trip-groups'+(phase==='pack'?'':' is-plain'));for(const [id,de,en] of GROUPS){const some=shown.filter(y=>y.group===id);if(!some.length)continue;const part=el(p,'div',null,'trip-group');if(phase==='pack')part.append(el(p,'h3',t(de,en)));for(const y of who==='all'?together(some):some.map(z=>[z]))part.append(line(c,x,y,who==='all'));phase==='pack'||!groups.lastElementChild?groups.append(part):groups.lastElementChild.append(...part.childNodes)}if(groups.childElementCount)list.append(groups);
 if(!shown.length)list.append(el(p,'p',rows.length?t('Alles erledigt.','All done.'):t('Hier steht noch nichts.','Nothing here yet.'),'caption'));
 list.append(foot(p,button(p,t('Mehr eintragen','Add with details'),()=>c.show('item',{trip:x.id,item:'',text:'',group:phase==='pack'?'other':'other',phase,person:who==='all'?'':who,qty:'',private:false}))));view.append(list);
}
const templateForm=c=>{const {p,t,r}=c,k=c.kit();return c.editor(t('Als Vorlage speichern','Save as a template'),[hint(p,t('Die Liste ohne Haken, zum Beispiel „Zeltlager“ oder „Wochenende bei Oma“. Private Einträge kommen nicht mit. Gibt es den Namen schon, wird die Vorlage ersetzt.','The list without ticks, for example "Scout camp" or "Weekend at Grandma’s". Private entries are left out. If the name exists already, the template is replaced.')),k.field(t('Name','Name'),k.input('name','text',{maxLength:60}))],()=>r.form.name.trim()?c.send({action:'trip_template_save',id:r.form.id,name:r.form.name},t('Vorlage gespeichert.','Template saved.')):c.fail(t('Bitte einen Namen eintragen.','Please enter a name.')))};

function trips(c,view){
 const {p,t,r}=c,v=p.data.trips,next=v.rows.filter(x=>x.end>=p.data.today),past=v.rows.filter(x=>x.end<p.data.today).reverse(),x=v.rows.find(y=>y.id===r.trip)||next[0]||past[0],list=x&&!next.includes(x)?[x,...next]:next;
 if(list.length>1){const chips=el(p,'div',null,'care-chips trip-choice');chips.setAttribute('role','group');label(chips,t('Welche Reise?','Which trip?'));for(const y of list){const b=button(p,'',()=>{r.trip=y.id;r.phase='';r.quick='';p.render()});b.append(own(el(p,'span',y.title)),el(p,'small',displayDate(y.start)));b.dataset.tripPick=y.id;b.setAttribute('aria-pressed',String(y===x));chips.append(b)}view.append(chips)}
 detail(c,x,view);
 const again=past.filter(y=>y!==x);if(again.length||v.templates.length)view.append(fold(p,t('Frühere Reisen und Vorlagen','Earlier trips and templates'),r.open.has('past'),again.slice(0,20).map(y=>row(p,[own(el(p,'strong',y.title)),el(p,'small',tripDates(t,y))],[button(p,t('Ansehen','Open'),()=>{r.trip=y.id;r.phase='';p.render()}),button(p,t('Wieder verwenden','Use again'),()=>c.show('trip',blank(p,{title:y.title,place:y.place,stay:y.stay||'',address:y.address||'',geo:y.geo||null,phone:y.phone||'',link:y.link||'',kinds:y.kinds,transport:y.transport,people:y.people.filter(id=>personName(p,id)),laundry:y.laundry,abroad:y.abroad,from:'copy:'+y.id,suggest:false})))])),
  v.templates.map(y=>row(p,[own(el(p,'strong',y.name)),el(p,'small',t('Vorlage','Template')+' · '+y.count+' '+t('Einträge','entries'))],[button(p,t('Verwenden','Use'),()=>c.show('trip',blank(p,{title:y.name,from:'template:'+y.id,suggest:false}))),more(p,t,y.name,[removeButton(p,t('Vorlage löschen','Delete template'),async()=>{if(await p.confirmDialog(t('Diese Vorlage löschen?','Delete this template?')+'\n'+y.name))c.send({action:'trip_template_delete',id:y.id},t('Gelöscht.','Deleted.'))})])]))));
 view.querySelector('details.care-more')?.addEventListener('toggle',e=>{e.target.open?r.open.add('past'):r.open.delete('past')});
}
export const page=flatPage({id:'trips',title:['Reisen & Packlisten','Trips & packing lists'],parts:[['trips',['Reisen','Trips']]],fresh:()=>({trip:'',phase:'',who:'',only:false,quick:'',weather:{},map:{},place:{}}),
 head:c=>{const {p,t}=c;return p.data.trips.rows.length?{add:[t('+ Reise','+ Trip'),()=>c.show('trip',blank(p))]}:{empty:emptyBox(p,t('Wohin geht es als Nächstes?','Where do you go next?'),t('Sag kurz, wann ihr fahrt und was ihr vorhabt. Alltagshub schlägt für jede Person vor, was mit muss, und erinnert euch an alles, was vorher zu tun ist.','Say when you leave and what you are up to. Alltagshub suggests what every person has to take and reminds you of everything to do beforehand.'),button(p,t('Reise planen','Plan a trip'),()=>c.show('trip',blank(p)),'active'))}},
 views:{trips},forms:{trip:tripForm,calendar:calendarForm,todo:todoForm,item:itemForm,template:templateForm,start_add:c=>['trip',blank(c.p)]}});
