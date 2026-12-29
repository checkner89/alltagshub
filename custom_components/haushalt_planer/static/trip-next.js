// What comes next on a trip: the payment that is due, what still has to be packed, the next stop, the deposit that has to come back.
// Only what this person gets anyway. It never switches the page by itself.
import {el,button} from './wall-widgets.js?v=0.93.0-beta.1';
import {displayDate} from './design-system.js?v=0.93.0-beta.1';
import {row,section} from './page-kit.js?v=0.93.0-beta.1';
import {label,money,own,personName} from './flat-cards.js?v=0.93.0-beta.1';
import {me} from './flat-parts.js?v=0.93.0-beta.1';
import {askWindow} from './trip-window.js?v=0.93.0-beta.1';
import {backWindow,dueText,held,kindName,nextDue} from './trip-pay.js?v=0.93.0-beta.1';
import {entryOf,entryRow} from './trip-access.js?v=0.93.0-beta.1';
import {nextLeg,routeBox,stationsOf} from './trip-map.js?v=0.93.0-beta.1';
import {daysTo,tripDates,tripWhen,under} from './trips-card.js?v=0.93.0-beta.1';

const open=(x,phase)=>x.items.filter(i=>i.phase===phase&&!i.done);
const DAY=864e5,apart=(a,b)=>Math.round((Date.parse(b+'T12:00:00Z')-Date.parse(a+'T12:00:00Z'))/DAY);
export function nextBox(c,x,{over,go}){
 const {p,t}=c,today=p.data.today,n=daysTo(p,x),rows=[],mine=me(p);
 const add=(key,title,copy,name,run,more=[])=>rows.push({key,title,copy,name,run,more});
 const due=nextDue(p,x);
 if(due){const late=due.due<today;add('pay',late&&due.method!=='debit'?t('Zahlung überfällig','Payment Overdue'):t('Zahlung steht an','Payment Coming Up'),[own(el(p,'span',money(p,due.cents))),due.name?own(el(p,'span',due.name)):el(p,'span',kindName(t,due)),el(p,'span',dueText(p,t,due),late?'trip-due':'')],t('Zahlung prüfen','Check Payment'),()=>go({part:'money'},'[data-trip-pay="'+due.id+'"]'))}
 if(!over){
  // On the way: where they go next, or where they are, how to get in and until when they can stay.
  const places=stationsOf(x),leg=nextLeg(p,t,x),to=leg&&apart(today,leg.leg.day)<=(under(p,x)?0:1)&&places.find(y=>y.id===leg.leg.to),here=under(p,x)?places.find(y=>y.start<=today&&y.end>today):null,y=to||here;
  if(y&&(y.start!==today||to||y.end>=today)){
   const name=y.stay||y.place||y.address||x.title,copy=[own(el(p,'span',name))];if(y.stay&&y.place)copy.push(own(el(p,'span',y.place)));if(to&&y.checkin)copy.push(el(p,'span',t('Check-in ab','Check-In From')+' '+y.checkin));
   const more=[];if(to){const ways=routeBox(p,t,leg.ways);if(ways)more.push(ways)}if(entryOf(x,y)){const e=entryRow(c,x,y,{edit:false});if(e)more.push(e)}
   if(y.end>y.start||y.checkout)more.push(el(p,'small',t('Abreise am ','Leaving on ')+displayDate(y.end)+(y.checkout?', '+t('bis','until')+' '+y.checkout:'')));
   add('stop',to?t('Euer nächster Halt','Your Next Stop'):t('Hier seid ihr gerade','Where You Are Now'),copy,'',null,more);
  }
  const left=open(x,'before').length;if(left&&n>=0)add('before',left+' '+(left===1?t('Vorbereitung offen','Preparation Open'):t('Vorbereitungen offen','Preparations Open')),[el(p,'span',t('Zu Hause erledigen, bevor ihr fahrt','To do at home before you leave'))],t('Ansehen','Open'),()=>go({part:'list',phase:'before'}));
  const last=open(x,'leave').length;if(last&&(n===0||n===1))add('leave',t('Kurz vor der Abfahrt','Just Before Leaving')+': '+last,[el(p,'span',t('Fenster, Herd und alles, was erst zuletzt geht','Windows, cooker and everything that has to wait until the end'))],t('Ansehen','Open'),()=>go({part:'list',phase:'leave'}));
  const pack=open(x,'pack').filter(i=>!i.private),all=pack.filter(i=>!i.person),free=all.filter(i=>!i.taker).length,own_=pack.filter(i=>mine&&(i.person===mine||i.taker===mine)).length;
  if(n>=0&&n<=7){
   if(all.length&&x.people.length>1)add('shared',t('Gemeinsames noch offen','Shared Things Still Open')+': '+all.length,free?[el(p,'span',free+' '+t('ohne jemanden, der sich kümmert','without anybody taking care'))]:[el(p,'span',t('Für alles ist jemand da','Somebody takes care of everything'))],t('Ansehen','Open'),()=>go({part:'list',phase:'pack',who:'shared'}));
   else if(own_||pack.length)add('pack',t('Noch einzupacken','Still to Pack')+': '+(own_||pack.length),[el(p,'span',t('Alles, was mit muss','Everything that has to come along'))],t('Ansehen','Open'),()=>go({part:'list',phase:'pack'}));
  }
 }else{
  for(const y of x.pays||[])if(held(y)>0)add('back',t('Kaution noch nicht zurück','Deposit Not Back Yet'),[own(el(p,'span',money(p,held(y)))),el(p,'span',t('Rückzahlung noch offen','The refund is still open'))],t('Rückzahlung bestätigen','Confirm Refund'),()=>backWindow(p,t,x,y));
  if(x.purse?.on&&x.purse.transfers?.length)add('kitty',t('Reisekasse abrechnen','Settle the Trip Kitty'),[el(p,'span',t('Es ist noch nicht alles ausgeglichen','Not everything is settled yet'))],t('Ansehen','Open'),()=>go({part:'money'},'[data-trip-purse]'));
  const home=open(x,'back').length;if(home&&apart(x.end,today)<=14)add('after',t('Nach der Rückkehr','After Coming Home')+': '+home,[el(p,'span',t('Auspacken, Wäsche und was sonst noch ansteht','Unpacking, laundry and whatever else is left'))],t('Ansehen','Open'),()=>go({part:'list',phase:'back'}));
  if(x.items.length&&apart(x.end,today)<=30)add('list',t('Packliste für das nächste Mal','Packing List for Next Time'),[el(p,'span',t('Streicht, was ihr nicht gebraucht habt, und speichert den Rest als Vorlage','Remove what you did not need and save the rest as a template'))],t('Als Vorlage speichern','Save as a Template'),()=>c.show('template',{id:x.id,name:x.title}));
 }
 if(!rows.length)return null;
 // While they are away the place counts most, also when a payment is late.
 if(under(p,x))rows.sort((a,b)=>(b.key==='stop')-(a.key==='stop'));
 const s=section(p,t('Als Nächstes','Next Up'));s.classList.add('trip-next');s.dataset.tripSteps='';
 // The first one counts most. More than three would be a list of its own.
 for(const [i,y] of rows.slice(0,3).entries()){
  const small=el(p,'small',null,'trip-next-copy');y.copy.forEach((z,at)=>small.append(at?' · ':'',z));const b=y.run?button(p,y.name,y.run,rows.findIndex(z=>z.run)===i&&!rows.slice(0,i).some(z=>z.more.length)?'active':'trip-outline'):null;if(b){b.dataset.tripGo=y.key;b.dataset.tripOpen='next-'+y.key;label(b,y.name+': '+y.title)}
  const line=row(p,[el(p,'strong',y.title),small,...y.more],[b]);line.dataset.tripStep=y.key;s.append(line);
 }
 return s;
}
/** The name of the trip opens all of them: what is planned, and time away that has no list yet. */
export function tripsWindow(c,x,{pick,offer,skip}){
 const {p,t}=c,today=p.data.today,all=p.data.trips.rows,next=all.filter(y=>y.end>=today),past=all.filter(y=>y.end<today).reverse(),offers=p.data.trips.offers||[];
 return askWindow(p,t,{title:t('Eure Reisen','Your Trips'),draft:{},saveName:'',save:()=>{},more:w=>button(p,t('Schließen','Close'),w.finish),build:(k,d,w)=>{
  const line=y=>{const b=button(p,'',()=>{w.finish();pick(y.id)},'trip-pick'),copy=el(p,'span',null,'trip-pick-copy');copy.append(own(el(p,'strong',y.title)),el(p,'small',tripDates(t,y)));b.append(copy,el(p,'span',tripWhen(p,t,y),'trip-pick-when'));b.dataset.tripPick=y.id;b.setAttribute('aria-pressed',String(y.id===x.id));return b},
   part=(name,rows)=>rows.length?(()=>{const n=el(p,'div',null,'trip-picks');n.setAttribute('role','group');label(n,name);n.append(el(p,'h3',name),...rows);return n})():null;
  return [part(t('Geplant','Planned'),next.map(line)),
   part(t('Urlaub ohne Packliste','Time Away Without a Packing List'),offers.map(y=>{const go=button(p,t('Reise planen','Plan a Trip'),()=>{w.finish();offer(y)},'active'),no=button(p,t('Nicht nötig','No Need'),()=>{w.finish();skip(y)});go.dataset.tripOffer='';const n=row(p,[el(p,'strong',displayDate(y.start)+' '+t('bis','to')+' '+displayDate(y.end)),own(el(p,'small',y.people.map(id=>personName(p,id)).join(', ')))],[no,go]);return n})),
   part(t('Vorbei','Over'),past.slice(0,5).map(line))]}});
}
