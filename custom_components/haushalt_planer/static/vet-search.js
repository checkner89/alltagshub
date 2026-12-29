// The vet nearby that is open now. Nothing is asked before somebody has picked a place and agreed to the service.
// The answer lives in this window only: closing it, another place or another account throws it away.
import {el,button} from './wall-widgets.js?v=0.93.0-beta.2';
import {hint} from './page-kit.js?v=0.93.0-beta.2';
import {label,own} from './flat-cards.js?v=0.93.0-beta.2';
import {askWindow} from './trip-window.js?v=0.93.0-beta.2';
import {routeBox,routeLink,routes,stationsOf} from './trip-map.js?v=0.93.0-beta.2';
import {serverMessage} from './server-messages.js?v=0.93.0-beta.2';
import {openSetting} from './settings-guide.js?v=0.93.0-beta.2';
import {uiLanguage} from './i18n.js?v=0.93.0-beta.2';
import {dateLocale} from './design-system.js?v=0.93.0-beta.2';
import {distance,distanceUnit} from './units.js?v=0.93.0-beta.2';

const AGREED='alltagshub:vet-consent:v1:',HELP='alltagshub:vet-emergency:v1:',RADII=[15,30,50],FRESH=10,OLD=30;
const COPYRIGHT='https://www.openstreetmap.org/copyright';
const keep={get(k){try{return globalThis.localStorage?.getItem(k)||''}catch{return ''}},set(k,v){try{globalThis.localStorage?.setItem(k,v)}catch{}}};
const user=p=>p.hass?.user?.id||'',scope=p=>JSON.stringify([user(p),p.accessEpoch]);
const outside=(p,text,href,cls='')=>{const a=el(p,'a',text,cls);a.href=href;a.target='_blank';a.rel='noopener noreferrer';return a};
const call=(p,t,number,cls='')=>{const a=el(p,'a',t('Anrufen','Call'),'vet-act '+cls);a.href='tel:'+number.replace(/[^\d+]/g,'');label(a,t('Anrufen: ','Call: ')+number);return a};
const group=(p,name,rows)=>{const g=el(p,'div',null,'trip-picks');g.append(el(p,'h3',name),...rows);return g};
/** How old a position is, in words. */
export function since(t,minutes){
 if(minutes<2)return t('gerade eben','just now');const say=(n,unit)=>new Intl.RelativeTimeFormat(dateLocale()).format(-n,unit);
 if(minutes<60)return say(minutes,'minute');const h=Math.round(minutes/60);return h<48?say(h,'hour'):say(Math.round(h/24),'day');
}
const km=(p,x)=>{const n=distance(x,1);return String(new Intl.NumberFormat(uiLanguage(p.hass)||undefined,{maximumFractionDigits:n<20?1:0}).format(n))};
/** Where they are on a trip today, or where the next one goes. Only places with a point on the map. */
function goals(p,trip){
 const today=p.data.today,all=(trip?[trip]:(p.data.trips?.rows||[]).filter(x=>x.start<=today&&x.end>=today)),out=[];
 for(const x of all)for(const s of stationsOf(x))if(s.geo&&(trip&&x.start>today||!s.end||s.end>=today)&&!out.some(y=>y.geo.join()===s.geo.join()))out.push({id:'trip-'+x.id+'-'+s.id,geo:s.geo,name:s.stay||s.place||x.place||x.title});
 return out.slice(0,4);
}

export function vetWindow(p,t,{pet=null,trip=null}={}){
 const pets=(p.data.pets||[]).filter(x=>!x.archived),mine=pet||pets.find(x=>trip?.pets?.includes(x.id)&&(x.card?.vet_phone||x.practice?.emergency))||null,who=scope(p),home=p.hass?.config,admin=!!p.hass?.user?.is_admin;
 const st={status:null,failed:false,spot:null,km:RADII[0],step:'where',busy:false,error:'',result:null,all:false,mine:null,hits:null,words:'',note:''};let round=0,timer=0;
 let w=null,dialog=null;const here=()=>dialog?.isConnected&&scope(p)===who,draw=()=>{if(here())w.draw()},head=()=>dialog?.querySelector('#trip-window-title')?.focus({preventScroll:true});

 async function run(){
  if(st.busy||!st.spot||!st.status)return;const turn=++round;clearTimeout(timer);Object.assign(st,{step:'result',busy:true,error:'',result:null});draw();head();
  try{const x=await p.request('vet',{action:'search',geo:st.spot.geo,km:st.km,consent:st.status.provider});if(turn!==round||!here())return;st.result=x;st.all=!x.rows.some(y=>y.state==='open');timer=setTimeout(draw,FRESH*60000+1000)}
  catch(e){if(turn!==round||!here())return;st.error=serverMessage(p,e)||' '}
  st.busy=false;draw();
 }
 function pick(spot){st.spot=spot;st.note='';st.km=RADII[0];if(keep.get(AGREED+user(p))===st.status.provider)run();else{st.step='agree';draw();head()}}
 function device(){
  if(st.busy)return;const geo=p.ownerDocument.defaultView.navigator.geolocation,turn=++round;if(!geo||globalThis.isSecureContext===false){st.note='https';draw();return}
  st.busy=true;st.note='wait';draw();
  geo.getCurrentPosition(x=>{if(turn!==round||!here())return;st.busy=false;pick({geo:[x.coords.latitude,x.coords.longitude].map(n=>Math.round(n*1e5)/1e5),kind:'device',at:Date.now(),near:x.coords.accuracy})},
   e=>{if(turn!==round||!here())return;st.busy=false;st.note=e?.code===1?'denied':'lost';draw()},{enableHighAccuracy:false,maximumAge:0,timeout:15000});
 }
 async function look(){
  if(st.busy)return;const turn=++round;st.busy=true;st.hits=null;st.note='';draw();
  try{const typed=/^\s*(-?\d{1,2}\.\d+)\s*[,;\s]\s*(-?\d{1,3}\.\d+)\s*$/.exec(st.words),rows=typed?[{name:'',address:st.words.trim(),geo:[Number(typed[1]),Number(typed[2])]}]:(await p.request('vet',{action:'place',words:st.words.trim(),lang:String(uiLanguage(p.hass)||'en').slice(0,2)})).places;if(turn!==round||!here())return;st.hits=rows}
  catch(e){if(turn!==round||!here())return;st.note='address';st.error=serverMessage(p,e)}
  st.busy=false;draw();
 }

 // ---- the steps --------------------------------------------------------------------------------------------------------------
 function build(){
  const off=st.status?.provider==='off',body=!st.status&&!st.failed?[wait(t('Wird geladen …','Loading …'))]:st.failed?[trouble('')]:off?[closed()]:st.step==='agree'?agree():st.step==='result'?result():where();
  return [...body,contacts()];
 }
 const wait=text=>{const n=el(p,'p',text,'vet-wait');n.setAttribute('role','status');return n};
 const trouble=text=>{const n=el(p,'div',null,'vet-trouble');n.setAttribute('role','alert');n.append(el(p,'strong',t('Suche gerade nicht verfügbar','Search Is Not Available Right Now')));if(text.trim())n.append(el(p,'p',text));return n};
 function closed(){
  const n=el(p,'div',null,'vet-off');n.append(el(p,'p',t('Die Suche ist ausgeschaltet. Ihr könnt sie mit Google Places oder OpenStreetMap nutzen.','The search is switched off. You can use it with Google Places or OpenStreetMap.')));
  n.append(admin?button(p,t('Suche einrichten','Set Up the Search'),()=>{w.finish();openSetting(p,'ai','vet-search')},'active'):hint(p,t('Wer euren Alltagshub verwaltet, kann sie unter Einstellungen → Integrationen einschalten.','Whoever manages your Alltagshub can switch it on in Settings → Integrations.')));return n;
 }
 function choice(id,name,about,go,{proper=false,off=false}={}){
  const b=button(p,'',go,'trip-pick'),copy=el(p,'span',null,'trip-pick-copy'),title=el(p,'strong',name);if(proper)own(title);copy.append(title);if(about)copy.append(about);const arrow=el(p,'span','›','vet-arrow');arrow.setAttribute('aria-hidden','true');b.append(copy,arrow);b.dataset.vetSpot=id;b.disabled=st.busy||off;return b;
 }
 const small=(...parts)=>{const n=el(p,'small');parts.filter(Boolean).forEach((x,i)=>{if(i)n.append(' · ');n.append(x)});return n},words=text=>el(p,'span',text);
 function where(){
  const secure=globalThis.isSecureContext!==false&&!!p.ownerDocument.defaultView.navigator.geolocation,places=goals(p,trip),rows=[];
  // On a trip its places come first. Home is only taken when somebody taps it.
  for(const x of places)rows.push(choice(x.id,x.name,small(words(t('Reiseziel','Destination'))),()=>pick({geo:x.geo,kind:'trip',name:x.name}),{proper:true}));
  rows.push(choice('device',t('Wo ich gerade bin','Where I Am Now'),small(words(secure?t('Dieses Gerät fragt nach deinem Standort.','This device asks for your location.'):t('Das geht nur, wenn ihr Home Assistant über https öffnet.','This only works when you open Home Assistant over https.'))),device,{off:!secure}));
  if(st.mine)rows.push(choice('mine',t('Mein Standort in Home Assistant','My Location in Home Assistant'),small(words(since(t,st.mine.minutes)),st.mine.minutes>=OLD?words(t('vielleicht nicht mehr aktuell','may be out of date')):null),()=>pick({geo:st.mine.geo,kind:'mine',at:Date.now()-st.mine.minutes*60000})));
  if(Number.isFinite(home?.latitude)&&(home.latitude||home.longitude))rows.push(choice('home',t('Zuhause','At Home'),small(words(t('Adresse aus Home Assistant','Address from Home Assistant'))),()=>pick({geo:[home.latitude,home.longitude],kind:'home'})));
  const input=el(p,'input'),field=el(p,'label',t('Anderer Ort','Another place')),line=el(p,'div',null,'vet-find'),go=button(p,t('Suchen','Search'),look);input.type='text';input.maxLength=200;input.autocomplete='off';input.enterKeyHint='search';input.placeholder=t('Straße und Ort oder nur der Ort','Street and town or just the town');input.value=st.words;input.dataset.vetWords='';go.disabled=st.busy||!st.words.trim();
  input.addEventListener('input',()=>{st.words=input.value;go.disabled=st.busy||!input.value.trim()});line.append(input,go);field.append(line,el(p,'small',t('Die Adresse sucht OpenStreetMap. Tippst du auf „Suchen“, geht nur dieser Text dorthin.','OpenStreetMap looks up the address. When you tap "Search", only this text goes there.')));
  const notes={denied:t('Dieses Gerät gibt den Standort nicht frei. Wähl einen anderen Ort oder ruf eure Praxis an.','This device does not share its location. Pick another place or call your own vet.'),lost:t('Der Standort ließ sich nicht bestimmen. Wähl einen anderen Ort.','The location could not be determined. Pick another place.'),https:t('Das geht nur, wenn ihr Home Assistant über https öffnet.','This only works when you open Home Assistant over https.'),address:st.error,wait:t('Standort wird bestimmt …','Finding your location …')};
  const said=st.note?[Object.assign(el(p,'p',notes[st.note],st.note==='wait'?'vet-wait':'error'),{role:st.note==='wait'?'status':'alert'})]:[];
  const found=st.hits?st.hits.length?[group(p,t('Meintest du das?','Did you mean this?'),st.hits.map((x,i)=>choice('hit-'+i,x.name||x.address,x.name?own(el(p,'small',x.address)):null,()=>pick({geo:x.geo,kind:'typed',name:x.name||x.address}),{proper:true})))]:[wait(t('Dazu steht nichts auf der Karte. Schreib den Ort noch dazu.','Nothing on the map for this. Add the town as well.'))]:[];
  return [group(p,t('Wo soll ich suchen?','Where should I search?'),rows),...said,field,...found];
 }
 function agree(){
  const google=st.status.provider==='google',go=button(p,t('Einverstanden, jetzt suchen','Agree and Search'),()=>{keep.set(AGREED+user(p),st.status.provider);run()},'active');
  const box=el(p,'div',null,'vet-agree');box.append(el(p,'p',google?t('Google Places bekommt den Suchpunkt, auf etwa 100 m gerundet, und den Umkreis.','Google Places receives the search point, rounded to about 100 m, and the radius.'):t('Der öffentliche Dienst Overpass bekommt den Suchpunkt, auf etwa 100 m gerundet, und den Umkreis. Er sucht in den Daten von OpenStreetMap.','The public service Overpass receives the search point, rounded to about 100 m, and the radius. It searches the data of OpenStreetMap.')),
   el(p,'p',t('Die Anfrage kommt von eurem Home Assistant, der Dienst sieht also auch eure Internetadresse. Namen, Tiere, Gesundheit und Reisen bleiben bei euch.','The request comes from your Home Assistant, so the service also sees your internet address. Names, pets, health and trips stay with you.')),spotLine(),go);return [box];
 }
 function spotLine(){
  const x=st.spot,name={device:t('Dieses Gerät','This device'),mine:t('Mein Standort in Home Assistant','My Location in Home Assistant'),home:t('Zuhause','At Home'),trip:t('Reiseziel','Destination'),typed:t('Anderer Ort','Another place')}[x.kind],n=el(p,'div',null,'vet-spot'),copy=el(p,'p'),age=x.at?Math.floor((Date.now()-x.at)/60000):0;
  copy.append(words(t('Suchpunkt','Search point')),' ',el(p,'strong',name));if(x.name)copy.append(' · ',own(words(x.name)));if(x.at)copy.append(' · ',words(since(t,age)));if(x.near>1000)copy.append(' · ',words(t('Standort nur grob bekannt','location only roughly known')));
  n.append(copy,button(p,t('Ort ändern','Change Place'),()=>{round++;clearTimeout(timer);Object.assign(st,{step:'where',spot:null,result:null,busy:false,error:'',note:'',hits:null});draw();head()},'vet-link'));return n;
 }
 const clock=at=>new Intl.DateTimeFormat(uiLanguage(p.hass)||undefined,{hour:'2-digit',minute:'2-digit'}).format(typeof at==='string'?new Date(2026,0,1,+at.slice(0,2),+at.slice(3)):at);
 function way(x){
  if(x.provider==='google')return routeLink(p,['google',t('Route','Route'),'https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(x.geo.join(','))+'&destination_place_id='+encodeURIComponent(x.id)],t,'vet-act');
  const box=routeBox(p,t,routes(p,t,{geo:x.geo})),first=box?.querySelector('.is-main span');if(first)first.textContent=t('Route','Route');return box;
 }
 /** Everything in this block comes from one and the same hit. */
 function practice(x,first){
  const n=el(p,'article',null,'vet-hit'+(first?' vet-first':'')),top=el(p,'div',null,'vet-hit-top'),far=el(p,'span',null,'vet-far'),facts=el(p,'p',null,'vet-facts'),at=new Date(st.result.at);n.dataset.vetHit=x.id;
  top.append(x.name?own(el(p,'h3',x.name)):el(p,'h3',t('Tierarztpraxis ohne Namen','Vet Without a Name')));far.append(own(words(km(p,x.km)+' '+distanceUnit())),' ',words(t('Luftlinie','as the crow flies')));top.append(far);
  const open=x.state==='open';facts.append(el(p,'span',open?t('Laut Öffnungszeiten geöffnet','Open According to Its Hours'):t('Öffnungszeiten unbekannt','Opening Hours Unknown'),open?'vet-open':'vet-unknown'));
  if(open&&x.closes)facts.append(' · ',words(t('bis','closes at')),' ',own(words(clock(x.closes))));if(first)facts.append(' · ',words(t('Stand','As of')),' ',own(words(clock(at))));
  if(open&&x.there&&x.there!==new Intl.DateTimeFormat('de-DE',{hour:'2-digit',minute:'2-digit'}).format(at))facts.append(' · ',words(t('Ortszeit','Local time')),' ',own(words(clock(x.there))));
  n.append(top,facts);if(x.address)n.append(own(el(p,'p',x.address,'vet-address')));if(x.rough&&first)n.append(el(p,'p',t('Der Punkt auf der Karte ist die Mitte des Gebäudes oder Grundstücks.','The point on the map is the middle of the building or plot.'),'vet-small'));
  const acts=el(p,'div',null,'vet-acts');if(x.phone)acts.append(call(p,t,x.phone,first?'is-main':''));const route=way(x);if(route)acts.append(route);n.append(acts);
  for(const y of x.notes)n.append(own(y.link?outside(p,y.name,y.link,'vet-small'):el(p,'p',y.name,'vet-small')));return n;
 }
 function result(){
  if(st.busy)return [spotLine(),wait(t('Suche läuft …','Searching …'))];
  const again=el(p,'div',null,'vet-tools'),refresh=button(p,t('Aktualisieren','Refresh'),run);again.append(refresh);
  if(st.error)return [trouble(st.error),spotLine(),again];
  const x=st.result,wider=RADII.find(n=>n>st.km);if(wider){const b=button(p,'',()=>{st.km=wider;run()});b.append(words(t('Umkreis erweitern','Search Wider')),' · ',own(words(km(p,wider)+' '+distanceUnit())));b.dataset.vetWider='';again.append(b)}
  const open=x.rows.filter(y=>y.state==='open'),first=open[0],more=open.slice(1),unknown=x.rows.filter(y=>y.state!=='open'),out=[],stale=Date.now()-Date.parse(x.at)>FRESH*60000;
  if(stale)out.push(Object.assign(el(p,'p',t('Diese Angaben sind älter als 10 Minuten. Bitte aktualisieren.','This information is older than 10 minutes. Please refresh.'),'error'),{role:'status'}));
  if(first)out.push(practice(first,true),el(p,'p',t('Bitte vor der Fahrt anrufen. Geöffnet heißt nicht, dass die Praxis Notfälle annimmt.','Please call before you drive. Open does not mean that they take emergencies.'),'vet-please'));
  else{const n=el(p,'div',null,'vet-none');n.setAttribute('role','status');n.append(el(p,'strong',x.found?t('Unter den Treffern ist keine Praxis als geöffnet bestätigt.','None of the hits is confirmed as open.'):t('In diesem Umkreis wurde keine Praxis gefunden.','No vet was found within this radius.')));if(unknown.length)n.append(el(p,'p',t('Ruf am besten an, die Öffnungszeiten sind nicht bekannt.','It is best to call, the opening hours are not known.')));out.push(n)}
  if(more.length||unknown.length){
   if(first){const b=button(p,st.all?t('Weniger anzeigen','Show Less'):t('Weitere Praxen','More Vets'),()=>{st.all=!st.all;w.draw();dialog.querySelector('[data-vet-more]')?.focus({preventScroll:true})});b.dataset.vetMore='';b.setAttribute('aria-expanded',String(st.all));again.prepend(b)}
   if(st.all){const list=(name,rows)=>{const g=el(p,'div',null,'vet-list');g.append(el(p,'h3',name),...rows.map(y=>practice(y,false)));return g};if(more.length)out.push(list(t('Auch geöffnet','Also Open'),more));if(unknown.length)out.push(list(t('Öffnungszeiten unbekannt','Opening Hours Unknown'),unknown))}
  }
  const facts=[];if(x.closed)facts.push([x.closed,x.closed===1?t('geschlossene Praxis nicht gezeigt','closed vet not shown'):t('geschlossene Praxen nicht gezeigt','closed vets not shown')]);if(x.left_out)facts.push([x.left_out,t('weiter entfernte nicht gezeigt','farther away not shown')]);
  const foot=el(p,'div',null,'vet-foot');if(facts.length){const n=el(p,'p');facts.forEach(([n_,text],i)=>{if(i)n.append(' · ');n.append(own(words(String(n_))),' ',words(text))});foot.append(n)}
  const source=el(p,'p');if(x.provider==='google'){const g=el(p,'span','Google Maps','vet-google');g.translate=false;g.setAttribute('translate','no');source.append(own(g))}else source.append(outside(p,t('© OpenStreetMap-Mitwirkende','© OpenStreetMap contributors'),COPYRIGHT));foot.append(source);
  return [spotLine(),...out,again,foot];
 }
 /** The own practice and the emergency service. Both are there without the search and without the internet. */
 function contacts(){
  let help=st.status;if(!help){try{help=JSON.parse(keep.get(HELP+user(p))||'null')}catch{}}help||={};
  const box=el(p,'div',null,'vet-contacts'),row=(name,proper,about,...acts)=>{const n=el(p,'div',null,'vet-contact'),c=el(p,'div'),strong=el(p,'strong',name);if(proper)own(strong);c.append(strong);if(about)c.append(about);n.append(c);const a=el(p,'div',null,'vet-acts');a.append(...acts.filter(Boolean));if(a.childElementCount)n.append(a);return n};
  const v=mine?.card||{},number=mine?.practice?.emergency||'';if(v.vet||v.vet_phone)box.append(row(v.vet||t('Eure Praxis','Your Vet'),!!v.vet,small(words(t('Eure Praxis','Your Vet')),v.vet_phone?own(words(v.vet_phone)):null),v.vet_phone?call(p,t,v.vet_phone):null));
  if(number)box.append(row(t('Notdienst eurer Praxis','Emergency Service of Your Vet'),false,own(el(p,'small',number)),call(p,t,number)));
  const region=help.region?small(words(t('Für eure Heimatregion','For your home region')),own(words(help.region))):null,link=help.link?outside(p,t('Seite öffnen','Open Page'),help.link,'vet-act'):null;
  box.append(help.link||help.phone?row(t('Notdienst prüfen','Check the Emergency Service'),false,region,help.phone?call(p,t,help.phone):null,link):
   row(t('Notdienst prüfen','Check the Emergency Service'),false,el(p,'small',t('Viele Praxen nennen ihn auf dem Anrufbeantworter. Link und Nummer für eure Region könnt ihr in den Einstellungen hinterlegen.','Many vets name it on their answering machine. You can store a link and number for your region in the settings.')),admin&&st.status?button(p,t('Hinterlegen','Add It'),()=>{w.finish();openSetting(p,'ai','vet-search')},'vet-act'):null));
  return box;
 }

 w=askWindow(p,t,{title:t('Tierarzt in der Nähe','Vet Nearby'),draft:{},build,save:()=>{if(st.step==='where'&&st.words.trim())look()},saveName:()=>'',more:x=>button(p,t('Schließen','Close'),x.finish)});if(!w)return null;
 dialog=p.activeDialog?.element;dialog?.classList.add('vet-window');
 dialog?.addEventListener('close',()=>{round++;clearTimeout(timer);st.result=st.spot=st.mine=null});
 // Both questions stay inside Home Assistant: the settings of the household and the own position there.
 p.request('vet',{action:'status'}).then(x=>{st.status=x;keep.set(HELP+user(p),JSON.stringify({region:x.region,phone:x.phone,link:x.link}));if(here()&&x.provider!=='off')p.request('vet',{action:'mine'}).then(y=>{st.mine=y.spot;draw()}).catch(()=>{});draw()}).catch(()=>{st.failed=true;draw()});
 return w;
}
