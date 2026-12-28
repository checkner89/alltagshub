// The course of a trip, like a timetable: leaving home, every place with its address and hours, the way in between, coming home.
import {el,button} from './wall-widgets.js?v=0.92.1-beta.4';
import {displayDate,formatDuration} from './design-system.js?v=0.92.1-beta.4';
import {foot,hint,more,section} from './page-kit.js?v=0.92.1-beta.4';
import {dayName,flatSend,label,own} from './flat-cards.js?v=0.92.1-beta.4';
import {admin,link,menu,removeButton} from './flat-parts.js?v=0.92.1-beta.4';
import {addIntegration} from './calendar-connect.js?v=0.92.1-beta.4';
import {uiLanguage} from './i18n.js?v=0.92.1-beta.4';
import {distance,distanceUnit} from './units.js?v=0.92.1-beta.4';
import {WHY,canDrive,load} from './trip-drive.js?v=0.92.1-beta.4';
import {RENT,contactWindow,driveWindow,hoursWindow,placeCall,rentalWindow,stayWindow,stopWindow} from './trip-window.js?v=0.92.1-beta.4';
import {hitList,lookUp,placeMap} from './trip-stay.js?v=0.92.1-beta.4';
import {awayText,byChoice,legsOf,openLink,routeBox,routes,stationsOf,wholeRoute} from './trip-map.js?v=0.92.1-beta.4';
import {entryRow} from './trip-access.js?v=0.92.1-beta.4';

const nameOf=(x,y)=>y.stay||y.place||y.address||x.title;
const km=n=>distance(n)?Math.round(distance(n))+' '+distanceUnit():'';

const nightsText=(t,n)=>n?n+' '+(n===1?t('Nacht','night'):t('Nächte','nights')):t('Ohne Übernachtung','Without a night');

const shortDay=(p,day)=>new Intl.DateTimeFormat(uiLanguage(p.hass)==='en'?'en-GB':uiLanguage(p.hass),{day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(day+'T12:00:00Z'));
/** One stop of the timetable: the hour, the dot and what happens there. */
function point(p,time,day,cls=''){
 const n=el(p,'li',null,'trip-point '+cls),at=el(p,'div',null,'trip-clock'),body=el(p,'div',null,'trip-point-body');if(time)at.append(el(p,'strong',time));at.append(el(p,'small',dayName(p,day)),el(p,'small',shortDay(p,day)));n.append(at,Object.assign(el(p,'i',null,'trip-dot'),{ariaHidden:'true'}),body);return [n,body];
}
function rentalLine(c,x,y,side){
 const {p,t}=c,k=RENT.find(z=>z[0]===y.kind),name=y.name?own(el(p,'span',y.name)):el(p,'span',t(k[1],k[2])),first=side==='start',place=first?y.address:y.back_address||y.address,n=el(p,'div',null,'trip-rental'),copy=el(p,'div',null,'care-copy'),head=el(p,'strong');n.dataset.tripRental=y.id+side;
 head.append(name);copy.append(head,el(p,'small',(first?t('Abholen','Collect'):t('Zurückgeben','Bring back'))+': '+displayDate(y[side])+(y[side+'_at']?', '+y[side+'_at']:'')));const where=[y.host,place].filter(Boolean).join(', ');if(where)copy.append(own(el(p,'small',where)));if(first&&y.phone)copy.append(link(p,y.phone,'tel:'+y.phone.replace(/[^\d+]/g,'')));
 if(first&&y.booking)copy.append((()=>{const s=el(p,'small',t('Buchung','Booking')+': ');s.append(own(el(p,'span',y.booking)));return s})());if(!first&&y.note)copy.append(own(el(p,'small',y.note)));
 const ways=place?routes(p,t,{address:place,transport:x.transport==='bike'?'bike':'car'}):[],title=y.name||t(k[1],k[2]);
 n.append(copy,more(p,t,title,[menu(p,t('Bearbeiten','Edit'),'edit',()=>rentalWindow(p,t,x,y)),...ways.slice(0,2).map(w=>menu(p,t('Route: ','Route: ')+w[1],'move',()=>openLink(p,w[2]))),y.email?menu(p,t('E-Mail schreiben','Write an Email'),'message',()=>openLink(p,'mailto:'+encodeURIComponent(y.email).replace('%40','@'))):null,/^https?:/i.test(y.link||'')?menu(p,t('Buchung öffnen','Open the Booking'),'move',()=>openLink(p,y.link)):null,
  removeButton(p,t('Entfernen','Remove'),async()=>{if(await p.confirmDialog(t('Diesen Verleih entfernen?','Remove this rental?')+'\n'+title))c.send({action:'trip_rental_delete',id:x.id,rental:y.id},t('Entfernt.','Removed.'))})]));return n;
}
/** Address, map, hours and whom to call. */
function stayBody(c,x,y,over){
 const {p,t,r}=c,box=el(p,'div',null,'trip-place'),info=el(p,'div',null,'trip-place-info'),key=x.id+y.id,at=r.place.id===key?r.place:r.place={id:key,hits:null,finding:false,trouble:''};box.append(info);
 if(y.address){const n=el(p,'div',null,'trip-address');n.append(own(el(p,'span',y.address)));const far=awayText(p,t,y.geo);if(far&&!over)n.append(el(p,'small',far));info.append(n)}
 else if(!over){const b=button(p,t('Adresse eintragen','Enter the Address'),()=>stayWindow(p,t,x,y),'trip-quiet');b.dataset.placeAdd='';info.append(b)}
 if(!over&&y.address&&!y.geo){const save=z=>c.send({...placeCall(x,y),geo:z.geo}),n=el(p,'div',null,'trip-lookup'),b=button(p,at.finding?t('Wird gesucht …','Looking …'):t('Auf der Karte zeigen','Show on the Map'),()=>lookUp(c,at,y.address,save));b.disabled=at.finding;b.dataset.placeFind='';n.append(b,hint(p,t('Dafür geht nur diese Adresse an OpenStreetMap.','Only this address is sent to OpenStreetMap for that.')));if(at.trouble)n.append(Object.assign(el(p,'p',at.trouble,'error'),{role:'alert'}));if(at.hits)n.append(hitList(c,at,save));info.append(n)}
 if(y.checkin||y.checkout||!over&&y.nights){const n=el(p,'div',null,'trip-hours');for(const [name,value,day] of [[t('Check-in ab','Check-In From'),y.checkin,y.start],[t('Check-out bis','Check-Out Until'),y.checkout,y.end]]){const b=over?el(p,'div',null,'trip-hour'):button(p,'',()=>hoursWindow(p,t,x,y),'trip-hour');b.append(el(p,'span',name),el(p,'strong',value||t('Eintragen','Enter'),value?'':'is-open'),el(p,'small',displayDate(day)));if(!over)b.dataset.tripOpen='hours'+y.id+day;n.append(b)}info.append(n)}
 if(!over){const n=entryRow(c,x,y);if(n)info.append(n)}
 const facts=[],fact=(name,value)=>{const d=own(el(p,'dd'));d.append(value);facts.push(el(p,'dt',name),d)};
 if(y.host)fact(t('Anbieter','Host'),y.host);if(y.phone)fact(t('Telefon','Phone'),link(p,y.phone,'tel:'+y.phone.replace(/[^\d+]/g,'')));if(y.email)fact(t('E-Mail','Email'),link(p,y.email,'mailto:'+encodeURIComponent(y.email).replace('%40','@')));if(y.host_address)fact(t('Adresse des Anbieters','Address of the host'),y.host_address);if(y.booking)fact(t('Buchung','Booking'),y.booking);if(/^https?:/i.test(y.link||''))fact(t('Link','Link'),link(p,y.link.replace(/^https?:\/\/(www\.)?/i,'').split(/[/?#]/)[0],y.link));
 if(facts.length||!over){const n=el(p,'div',null,'trip-contact');if(facts.length){const list=el(p,'dl',null,'trip-facts');list.append(...facts);n.append(list)}if(!over){const b=button(p,facts.length?t('Kontakt ändern','Edit Contact'):t('Kontakt und Buchung eintragen','Add Contact and Booking'),()=>contactWindow(p,t,x,y),'trip-quiet');b.dataset.tripOpen='contact'+y.id;n.append(b)}info.append(n)}
 if(y.geo)box.append(placeMap(c,y,r.map[key]||={}));return box.childElementCount>1||info.childElementCount?box:null;
}
function station(c,x,y,{over,many,open,time}){
 const {p,t,r}=c,[n,body]=point(p,time,y.start,'is-place'),title=nameOf(x,y),head=el(p,'div',null,'trip-place-head'),copy=el(p,'div',null,'trip-place-title'),strong=own(el(p,'strong',title)),sub=el(p,'small',(y.stop?t('Zwischenstopp','Stopover')+' · ':'')+nightsText(t,y.nights)+(y.nights?' · '+t('bis','to')+' '+displayDate(y.end):''));n.dataset.tripStation=y.id;
 if(y.stay&&y.place)sub.prepend(own(el(p,'span',y.place)),' · ');copy.append(strong,sub);
 if(many){const b=button(p,'',()=>{r.places[x.id+y.id]=!open;p.render()},'trip-unfold');b.append(copy);b.setAttribute('aria-expanded',String(open));b.dataset.tripUnfold=y.id;head.append(b)}else head.append(copy);
 head.append(more(p,t,title,over?[]:[...byChoice(routes(p,t,{...y,transport:x.transport})).slice(0,1).map(w=>menu(p,t('Route: ','Route: ')+w[1],'move',()=>openLink(p,w[2]))),y.stop?menu(p,t('Bearbeiten','Edit'),'edit',()=>stopWindow(p,t,x,y)):menu(p,t('Unterkunft bearbeiten','Edit Accommodation'),'edit',()=>stayWindow(p,t,x,y)),y.stop?removeButton(p,t('Zwischenstopp entfernen','Remove Stopover'),async()=>{if(await p.confirmDialog(t('Diesen Zwischenstopp entfernen?','Remove this stopover?')+'\n'+title))c.send({action:'trip_stop_delete',id:x.id,stop:y.id},t('Entfernt.','Removed.'))}):null]));
 body.append(head);if(!many||open){const b=stayBody(c,x,y,over);if(b)body.append(b)}return [n,body];
}
/** The way from one place to the next: when to leave, how long it takes, and the map app. */
function way(c,x,leg,{from,to,next,over}){
 const {p,t}=c,n=el(p,'li',null,'trip-leg'),body=el(p,'div',null,'trip-leg-body'),drives=!over&&['','car'].includes(x.transport)&&leg.day>=p.data.today&&(to?to.geo||to.address||to.place:from.geo||from.address||from.place),first=!from;n.append(el(p,'span'),Object.assign(el(p,'i',null,'trip-line'),{ariaHidden:'true'}),body);n.dataset.tripLeg=leg.id;
 const known=to?to.arrive_at||to.checkin||from?.checkout:from.checkout;let f=null;
 if(drives&&x.drive&&canDrive(p)){
  if(known||leg.day===p.data.today){
   const y=load(c,x,leg,from,to);f=y.found;const live=f?.live;n.dataset.tripRide=leg.id;n.classList.toggle('is-busy',!!y.busy);
   if(!f)body.append(y.trouble?Object.assign(el(p,'p',y.trouble,'error'),{role:'alert'}):Object.assign(el(p,'p',t('Die Fahrzeit wird abgefragt …','Asking for the driving time …'),'caption'),{role:'status'}));
   else if(f.leave){
    const big=el(p,'div',null,'trip-leg-main');if(!first)big.append(el(p,'strong',t('Losfahren um ','Leave at ')+f.leave));big.append(el(p,first?'strong':'span',[formatDuration(f.minutes),km(f.km)].filter(Boolean).join(' · ')));body.append(big);
    const extra=[f.pause?formatDuration(f.pause)+' '+t('Pausen','rest stops'):'',formatDuration(f.margin)+' '+t('Puffer','extra time')].filter(Boolean).join(' · '),s=el(p,'small',t('dazu ','plus ')+extra);if(WHY[f.why])s.append(' (',el(p,'span',t(...WHY[f.why])),')');body.append(s);
   }
   if(live){const b=el(p,'div',null,'trip-live'),now=el(p,'strong');now.append(el(p,'span',t('Wenn ihr jetzt losfahrt, seid ihr da um','If you leave now, you arrive at')),' '+live.arrive);b.append(now,el(p,'small',[formatDuration(live.minutes),km(live.km),live.more>=5?t('länger als sonst: ','longer than usual: ')+formatDuration(live.more):t('freie Fahrt','the roads are clear')].filter(Boolean).join(' · ')));body.append(b)}
   if(first&&f?.late)body.append(el(p,'p',t('Für diese Ankunft ist es schon knapp. Am besten fahrt ihr gleich los.','It is getting tight for this arrival. It is best to leave right away.'),'caption'));
   if(f&&y.trouble)body.append(Object.assign(el(p,'p',y.trouble,'error'),{role:'alert'}));
  }
  if(!known){const b=to?button(p,t('Ankunft eintragen','Enter the Arrival'),()=>driveWindow(p,t,x,to),'trip-quiet'):button(p,t('Check-out eintragen','Enter the Check-Out'),()=>hoursWindow(p,t,x,from),'trip-quiet');b.dataset.tripOpen='drive'+leg.id;body.append(b)}
 }else if(drives&&next){
  if(canDrive(p)&&to){const b=button(p,t('Abfahrt berechnen','Work Out When to Leave'),()=>driveWindow(p,t,x,to),'active');b.dataset.tripOpen='drive'+leg.id;const s=el(p,'div',null,'trip-ask-drive');s.append(el(p,'p',t('Alltagshub rechnet von eurer Ankunft zurück: mit dem Verkehr an diesem Tag, Pausen und mehr Luft in den Ferien.','Alltagshub counts back from your arrival: with the traffic on that day, breaks and extra time during holidays.'),'caption'),foot(p,b));body.append(s)}
  else if(!canDrive(p)&&admin(p)&&!p.demoActive){const s=el(p,'details',null,'look-more');s.append(el(p,'summary',t('Abfahrt mit Verkehr berechnen','Work Out the Departure from Traffic')),el(p,'p',t('Mit der kostenlosen Integration „Waze Travel Time“ in Home Assistant rechnet Alltagshub eure Abfahrt nach Verkehr aus. Ein Konto brauchst du dafür nicht.','With the free integration “Waze Travel Time” in Home Assistant, Alltagshub works out when to leave from the traffic. You need no account for it.'),'caption'),foot(p,button(p,t('Waze einrichten','Set Up Waze'),()=>addIntegration(p,'waze_travel_time'))));body.append(s)}
 }
 // One button at the next stop only. The way to every other place is in its menu.
 if(next){const g=routeBox(p,t,to?routes(p,t,{...to,transport:x.transport}):routes(p,t,x,{home:true}));if(g)body.append(g)}
 return {n,found:f,empty:!body.childElementCount};
}
export function courseBox(c,x,over){
 const {p,t,r}=c,places=stationsOf(x),legs=legsOf(x),next=over?null:legs.find(y=>y.day>=p.data.today),many=places.length>1,by=id=>places.find(y=>y.id===id)||null,s=section(p,''),head=el(p,'div',null,'trip-card-head'),list=el(p,'ol',null,'trip-way');s.classList.add('trip-course');s.dataset.tripCourse='';
 // While they are away the place of this night is open, before that the one that comes first.
 const now=places.find(y=>y.end>p.data.today)||places.at(-1),openOf=y=>r.places[x.id+y.id]??(under(p,x)?y===now:!y.stop||!places.some(z=>!z.stop)&&y===places[0]);
 const ways=legs.map(leg=>way(c,x,leg,{from:by(leg.from),to:by(leg.to),next:leg===next,over})),first=ways[0].found,last=ways.at(-1).found,driving=ways.some(w=>w.found);
 const items=[menu(p,t('Zwischenstopp','Stopover'),'add',()=>stopWindow(p,t,x)),menu(p,t('Mietwagen, Räder und mehr','Rental Car, Bikes and More'),'add',()=>rentalWindow(p,t,x))],whole=many?wholeRoute(p,places,x.transport):'';if(whole)items.push(menu(p,t('Ganze Strecke in Google Maps','Whole Route in Google Maps'),'move',()=>openLink(p,whole)));
 if(x.drive&&canDrive(p)&&['','car'].includes(x.transport)){items.push(menu(p,t('Neu berechnen','Work It Out Again'),'refresh',()=>{for(const leg of legs)if(r.drive[x.id+leg.id])load(c,x,leg,by(leg.from),by(leg.to),true);p.render()}));for(const y of places.filter(z=>z.start>=p.data.today))items.push(menu(p,t('Ankunft und Pausen ändern','Change Arrival and Breaks')+(many?': '+nameOf(x,y):''),'edit',()=>driveWindow(p,t,x,y)));items.push(menu(p,t('Nicht mehr berechnen','Stop Working It Out'),'delete',()=>c.send({action:'trip_save',id:x.id,drive:false})))}
 head.append(el(p,'h2',t('Reiseverlauf','Your Journey')));if(!over)head.append(more(p,t,t('Reiseverlauf','Your Journey'),items));s.append(head,list);
 // What is rented stands at the place where they are that day. A car for the whole trip is collected before leaving.
 const flies=['plane','train'].includes(x.transport),rentals=(x.rentals||[]).flatMap(y=>[['start',y.start],['end',y.end]].map(([side,day])=>({y,side,day,at:y[side+'_at']}))).sort((a,b)=>(a.day+a.at).localeCompare(b.day+b.at)),spot=z=>!flies&&z.side==='start'&&z.day<=x.start?'home':!flies&&z.side==='end'&&z.day>=x.end?'end':(places.find(y=>z.day>=y.start&&z.day<=y.end)||(z.day<x.start?places[0]:places.at(-1))).id,put=(id,body)=>{for(const z of rentals)if(spot(z)===id)body.append(rentalLine(c,x,z.y,z.side))};
 const [start,startBody]=point(p,x.leave_at||first?.leave||'',x.leave_at?x.start:first?.leave_day||x.start,'is-home');startBody.append(el(p,'strong',t('Zu Hause losfahren','Leave Home')));
 if(first?.leave&&first.leave!==x.leave_at&&!over){const n=el(p,'div',null,'trip-leave');n.append(el(p,'small',x.leave_at?t('Nach dem Verkehr besser um ','With the traffic better at ')+first.leave:t('Vorschlag nach Verkehr','Suggested from the traffic')));if(first.leave_day===x.start){const b=button(p,t('Als Abfahrt übernehmen','Use as Departure Time'),()=>flatSend(p,t,{action:'trip_save',id:x.id,leave_at:first.leave},{r}),'active');b.dataset.tripLeave='';n.append(b)}startBody.append(n)}
 put('home',startBody);list.append(start);
 for(const [i,leg] of legs.entries()){
  if(!ways[i].empty)list.append(ways[i].n);const y=by(leg.to);
  if(y){const [n,body]=station(c,x,y,{over,many,open:openOf(y),time:y.arrive_at||y.checkin||''});put(y.id,body);list.append(n)}
  else{const [n,body]=point(p,last?.arrive||'',x.end,'is-home is-end');const home=el(p,'strong',t('Wieder zu Hause','Back Home')),ways=over||leg===next?[]:byChoice(routes(p,t,x,{home:true})).slice(0,1);if(ways.length){const head=el(p,'div',null,'trip-place-head'),copy=el(p,'div',null,'trip-place-title');copy.append(home);if(last?.arrive)copy.append(el(p,'small',t('ungefähr','approximately')));head.append(copy,more(p,t,t('Wieder zu Hause','Back Home'),ways.map(w=>menu(p,t('Route: ','Route: ')+w[1],'move',()=>openLink(p,w[2])))));n.dataset.tripReturn='';body.append(head)}else{body.append(home);if(last?.arrive)body.append(el(p,'small',t('ungefähr','approximately')))}put('end',body);list.append(n)}
 }
 if(!over){const add=el(p,'div',null,'trip-adds'),stop=button(p,t('+ Zwischenstopp','+ Stopover'),()=>stopWindow(p,t,x),'trip-quiet'),rent=button(p,t('+ Mietwagen, Räder und mehr','+ Rental Car, Bikes and More'),()=>rentalWindow(p,t,x),'trip-quiet');stop.dataset.tripOpen='stop';rent.dataset.tripOpen='rental';add.append(stop,rent);s.append(add)}
 const any=ways.map(w=>w.found).find(f=>f?.leave||f?.live);if(any){s.append(el(p,'p',null,'trip-source'));s.lastChild.append(el(p,'span',any.basis==='weekday'?t('Geschätzt nach dem üblichen Verkehr an diesem Wochentag. In der Woche davor wird es genauer.','Estimated from the usual traffic on this day of the week. In the week before it becomes more precise.'):any.basis==='day'?t('Geschätzt für diesen Tag. Am Reisetag zählt der aktuelle Verkehr.','Estimated for this day. On the day you leave, the current traffic counts.'):t('Mit dem aktuellen Verkehr.','With the current traffic.')),' ',el(p,'span',t('Quelle: ','Source: ')+'Waze · '+any.at))}
 s.classList.toggle('has-drive',driving);return s;
}
const under=(p,x)=>x.start<=p.data.today&&x.end>=p.data.today;
