// When to leave. The server asks the Waze integration of Home Assistant and counts back from the arrival (drive.py).
import {el,button} from './wall-widgets.js?v=0.92.0-beta.7';
import {displayDate,formatDuration} from './design-system.js?v=0.92.0-beta.7';
import {foot,hint,more,section} from './page-kit.js?v=0.92.0-beta.7';
import {flatSend,label} from './flat-cards.js?v=0.92.0-beta.7';
import {admin,menu} from './flat-parts.js?v=0.92.0-beta.7';
import {serverMessage} from './server-messages.js?v=0.92.0-beta.7';
import {addIntegration} from './calendar-connect.js?v=0.92.0-beta.7';
import {distance,distanceUnit} from './units.js?v=0.92.0-beta.7';
import {driveWindow} from './trip-window.js?v=0.92.0-beta.7';

export const canDrive=p=>!!p.hass?.services?.waze_travel_time?.get_travel_times;
const WHY={edge:['Ferien beginnen oder enden','holidays begin or end'],school:['Ferien und Wochenende','holidays and weekend'],public:['Feiertag','public holiday']};
function load(c,x,way,again=false){
 const {p,r}=c,id=x.id+way,key=JSON.stringify([p.data.today,x.start,x.end,x.address,x.geo,x.place,x.checkin,x.checkout,x.arrive_at,x.pause]),old=r.drive[id];
 if(old&&old.key===key&&!again&&(old.busy||Date.now()-old.at<6e5))return old;
 const now=r.drive[id]={key,at:Date.now(),busy:true,found:old?.key===key?old.found:null,trouble:''};
 p.request('home',{action:'trip_drive',id:x.id,way,...(again?{again:true}:{})}).then(y=>{now.found=y?.drive||{}},e=>{now.trouble=serverMessage(p,e)}).finally(()=>{now.busy=false;if(r.drive[id]===now&&p.tab==='trips'&&!r.screen)p.render()});
 return now;
}
const facts=(p,rows)=>{const n=el(p,'dl',null,'trip-facts');for(const [name,value] of rows.filter(Boolean))n.append(el(p,'dt',name),el(p,'dd',value));return n};
function ride(c,x,way,{found,busy,trouble}){
 const {p,t}=c,there=way==='there',box=el(p,'div',null,'trip-ride');box.dataset.tripRide=way;if(!found)return trouble?Object.assign(el(p,'p',trouble,'error'),{role:'alert'}):Object.assign(el(p,'p',t('Die Fahrzeit wird abgefragt …','Asking for the driving time …'),'caption'),{role:'status'});
 const f=found,big=el(p,'div',null,'trip-ride-time'),live=f.live,km=n=>distance(n)?' · '+Math.round(distance(n))+' '+distanceUnit():'';
 if(f.leave){
  big.append(el(p,'span',there?t('Losfahren um','Leave at'):t('Zu Hause gegen','Home at about')),el(p,'strong',there?f.leave:f.arrive));if(f.leave_day!==(there?x.start:x.end))big.append(el(p,'small',displayDate(f.leave_day)));box.append(big,
   facts(p,[there?[t('Ankommen','Arrive'),f.arrive]:[t('Abfahrt','Departure'),f.leave],[t('Fahrzeit','Driving time'),formatDuration(f.minutes)],distance(f.km)?[t('Strecke','Driving distance'),Math.round(distance(f.km))+' '+distanceUnit()]:null,f.pause?[t('Pausen','Rest stops'),formatDuration(f.pause)]:null,[t('Puffer','Extra time'),formatDuration(f.margin)]]));if(WHY[f.why])box.append(el(p,'small',t('Mehr Puffer als sonst: ','More extra time than usual: ')+t(...WHY[f.why])));
 }
 if(live){const n=el(p,'div',null,'trip-live');const now=el(p,'strong');now.append(el(p,'span',t('Wenn ihr jetzt losfahrt, seid ihr da um','If you leave now, you arrive at')),' '+live.arrive);n.append(now,el(p,'small',formatDuration(live.minutes)+km(live.km)+' · '+(live.more>=5?t('länger als sonst: ','longer than usual: ')+formatDuration(live.more):t('freie Fahrt','the roads are clear'))));box.append(n)}
 if(there&&f.leave&&f.leave_day===x.start&&x.leave_at!==f.leave){const b=button(p,t('Als Abfahrt übernehmen','Use as Departure Time'),()=>flatSend(p,t,{action:'trip_save',id:x.id,leave_at:f.leave},{r:c.r}),'active');b.dataset.tripLeave='';box.append(b)}
 if(there&&f.late)box.append(el(p,'p',t('Für diese Ankunft ist es schon knapp. Am besten fahrt ihr gleich los.','It is getting tight for this arrival. It is best to leave right away.'),'caption'));
 if(trouble)box.append(Object.assign(el(p,'p',trouble,'error'),{role:'alert'}));box.classList.toggle('is-busy',!!busy);return box.childElementCount?box:null;
}
export function driveBox(c,x,over){
 const {p,t}=c;if(over||!['','car'].includes(x.transport)||!(x.geo||x.address||x.place))return null;const title=t('Wann losfahren?','When to leave?');
 if(!canDrive(p)){
  if(!admin(p)||p.demoActive)return null;const s=section(p,title);s.classList.add('trip-drive');s.append(el(p,'p',t('Mit der kostenlosen Integration „Waze Travel Time“ in Home Assistant rechnet Alltagshub eure Abfahrt nach Verkehr aus. Ein Konto brauchst du dafür nicht.','With the free integration “Waze Travel Time” in Home Assistant, Alltagshub works out when to leave from the traffic. You need no account for it.'),'caption'),foot(p,button(p,t('Waze einrichten','Set Up Waze'),()=>addIntegration(p,'waze_travel_time'))));return s;
 }
 const s=section(p,'');s.classList.add('trip-drive');s.dataset.tripDrive='';const head=el(p,'div',null,'trip-drive-head');head.append(el(p,'h2',title));s.append(head);
 if(!x.drive){const b=button(p,t('Abfahrt berechnen','Work Out When to Leave'),()=>driveWindow(p,t,x),'active');b.dataset.tripOpen='drive';s.append(el(p,'p',t('Alltagshub rechnet von eurer Ankunft zurück: mit dem Verkehr an diesem Tag, Pausen und mehr Luft in den Ferien.','Alltagshub counts back from your arrival: with the traffic on that day, breaks and extra time during holidays.'),'caption'),foot(p,b));return s}
 const ways=[...(x.start>=p.data.today&&(x.arrive_at||x.checkin||x.start===p.data.today)?['there']:[]),...(x.checkout&&x.end>=p.data.today||x.end===p.data.today&&x.start<x.end?['back']:[])],all=ways.map(way=>[way,load(c,x,way)]);
 head.append(more(p,t,title,[menu(p,t('Neu berechnen','Work It Out Again'),'refresh',()=>{for(const way of ways)load(c,x,way,true);p.render()}),menu(p,t('Ankunft und Pausen ändern','Change Arrival and Breaks'),'edit',()=>driveWindow(p,t,x)),menu(p,t('Nicht mehr berechnen','Stop Working It Out'),'delete',()=>c.send({action:'trip_save',id:x.id,drive:false}))]));
 const rides=el(p,'div',null,'trip-rides');for(const [way,y] of all){const n=ride(c,x,way,y);if(n)rides.append(n)}if(rides.childElementCount)s.append(rides);
 if(!x.arrive_at&&!x.checkin&&x.start>=p.data.today){const b=button(p,t('Ankunft eintragen','Enter the Arrival'),()=>driveWindow(p,t,x));b.dataset.tripOpen='drive';s.append(foot(p,b))}
 const any=all.map(y=>y[1].found).find(y=>y?.leave||y?.live);if(any)s.append(hint(p,(any.basis==='weekday'?t('Geschätzt nach dem üblichen Verkehr an diesem Wochentag. In der Woche davor wird es genauer.','Estimated from the usual traffic on this day of the week. In the week before it becomes more precise.'):any.basis==='day'?t('Geschätzt für diesen Tag. Am Reisetag zählt der aktuelle Verkehr.','Estimated for this day. On the day you leave, the current traffic counts.'):t('Mit dem aktuellen Verkehr.','With the current traffic.'))+' '),el(p,'p',t('Quelle: ','Source: ')+'Waze · '+any.at,'trip-source'));
 return s;
}
