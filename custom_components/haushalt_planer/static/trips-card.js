// Trips and packing lists on the start page, the wall display and the child view. The page itself is in trips-ui.js.
import {el,button,sideCard} from './wall-widgets.js?v=0.93.0-beta.7';
import {displayDate,navIconSvg} from './design-system.js?v=0.93.0-beta.7';
import {flatOn,flatSend,label,money,own,personName} from './flat-cards.js?v=0.93.0-beta.7';
import {nextLeg,routeBox} from './trip-map.js?v=0.93.0-beta.7';
import {itemName} from './trips-words.js?v=0.93.0-beta.7';

const DAY=864e5,day=x=>Date.parse(x+'T12:00:00Z');
export const tripsOn=p=>flatOn(p,'trips');
export const daysTo=(p,x)=>Math.round((day(x.start)-day(p.data.today))/DAY);
export const under=(p,x)=>x.start<=p.data.today&&x.end>=p.data.today;
export const coming=p=>(p.data?.trips?.rows||[]).filter(x=>x.end>=p.data.today);
/** "In 6 Tagen", "Morgen geht es los", "Tag 2 von 10" or that it is over. */
export function tripWhen(p,t,x){
 const n=daysTo(p,x),all=(x.nights||0)+1;if(n>1)return t('In ','In ')+n+' '+t('Tagen','days');if(n===1)return t('Morgen geht es los','You leave tomorrow');if(n===0)return t('Heute geht es los','You leave today');
 return x.end>=p.data.today?t('Tag ','Day ')+(1-n)+' '+t('von','of')+' '+all:t('Vorbei','Over');
}
export const tripDates=(t,x)=>x.end===x.start?displayDate(x.start):displayDate(x.start)+' '+t('bis','to')+' '+displayDate(x.end);
export const beforeLeaving=x=>x.items.filter(i=>i.phase!=='back');
export const tick=(p,t,trip,ids,done,extra={},r=null)=>flatSend(p,t,{action:'trip_item_toggle',id:trip.id,items:ids,done},{extra,r});
export function bar(p,t,done,all){
 const n=el(p,'div',null,'trip-bar'),i=el(p,'i');i.style.width=(all?Math.round(done/all*100):0)+'%';n.append(i);n.setAttribute('role','img');label(n,done+' '+t('von','of')+' '+all+' '+t('erledigt','done'));return n;
}
/** Our own words are translated, what somebody typed in stays as it is. */
export function nameLine(p,t,item,qty=item.qty){const n=el(p,'span');if(qty>1)n.append(qty+' × ');n.append(itemName(t,item));return item.text?own(n):n}
export function checkRow(p,t,trip,item,{extra=()=>({}),who=true,off=false}={}){
 const l=el(p,'label',null,'trip-check'),box=el(p,'input'),copy=el(p,'span',null,'trip-name');box.type='checkbox';box.checked=!!item.done;box.disabled=off;box.dataset.tripItem=item.id;box.dataset.wallFocus='trip-'+item.id;
 box.addEventListener('change',e=>{e.stopPropagation();tick(p,t,trip,[item.id],box.checked,extra())});copy.append(nameLine(p,t,item));if(who&&(item.person||item.taker))copy.append(own(el(p,'small',personName(p,item.person||item.taker))));l.classList.toggle('is-done',!!item.done);l.append(box,copy);return l;
}
const mine=(p,x)=>{const me=p.data.self_person;return beforeLeaving(x).filter(i=>!me||!x.people.includes(me)||i.person===me||!i.person&&(!i.taker||i.taker===me))};
/** Packing, preparations and leaving are counted apart. */
export const counted=x=>[['pack','Packen','Packing'],['before','Vorbereitung','Preparation'],['leave','Abfahrt','Leaving']].map(([id,de,en])=>{const all=x.items.filter(i=>i.phase===id);return {id,de,en,done:all.filter(i=>i.done).length,all:all.length}}).filter(y=>y.all);
export function countLine(p,t,parts){const n=el(p,'small',null,'trip-counts');for(const y of parts)n.append(el(p,'span',t(y.de,y.en)+' '+y.done+' / '+y.all));return n}
// A departure is visible even on a dashboard without a packing widget.
export function tripToday(p,t){
 const main=p.shadowRoot?.querySelector('main'),hero=main?.querySelector('.dashboard-hero');
 if(!hero||main.classList.contains('child-dashboard')||main.querySelector('[data-studio-editing="true"]'))return;
 main.querySelector('.departures')?.remove();
 const trips=(p.data.trips?.rows||[]).filter(x=>x.start===p.data.today&&x.end>=x.start);
 const person=p.data.self_person;
 if(person)trips.sort((a,b)=>Number(b.people.includes(person))-Number(a.people.includes(person)));
 if(!trips.length)return;
 const list=el(p,'section',null,'departures');label(list,t('Reisebeginn heute','Departures today'));
 for(const x of trips){
  const b=button(p,'',()=>{if(p.busy||p.activeDialog)return;p.tripOpen=x.id;p.tab='trips';p.render()},'departure');
  const copy=el(p,'span',null,'departure-copy'),items=mine(p,x),left=items.filter(i=>!i.done).length;
  copy.append(el(p,'small',t('Heute geht es los','You leave today')),own(el(p,'strong',x.title)));
  const details=[x.place&&x.place!==x.title?x.place:'',x.start===x.end?t('Tagesausflug','Day trip'):t('bis ','until ')+displayDate(x.end)];
  if(items.length)details.push(left===1?t('1 Punkt offen','1 item left'):left?left+' '+t('Punkte offen','items left'):t('Alles erledigt','All done'));
  copy.append(own(el(p,'span',details.filter(Boolean).join(' · '))));
  b.append(copy,navIconSvg(p.ownerDocument,'trips'));list.append(b);
 }
 hero.after(list);
}
export function tripWidget(p,t,size,s,{metric,empty,button:btn}){
 const all=coming(p),x=all[0],go=start=>()=>{if(p.busy||p.activeDialog)return;if(start)p.flatStart=start;p.tab='trips';p.render()};
 if(!x)return [empty(t('Keine Reise geplant','No trip planned')),btn(t('Reise planen','Plan a Trip'),go('add'))];
 if(size==='s')return [under(p,x)?metric(1-daysTo(p,x),t('Tag unterwegs','day on the way')):metric(daysTo(p,x),t('Tage bis zur Reise','days until the trip'))];
 const list=mine(p,x),done=list.filter(i=>i.done).length,open=list.filter(i=>!i.done),box=el(p,'div',null,'care-card flat-card trip-card'),limit=size==='m'?3:s.limit||8;
 box.append(own(el(p,'p',x.title,'flat-sum')),el(p,'small',tripWhen(p,t,x)),bar(p,t,done,list.length),countLine(p,t,counted({items:list})));
 for(const i of open.slice(0,limit))box.append(checkRow(p,t,x,i,{who:!p.data.self_person}));if(open.length>limit)box.append(el(p,'small','+ '+(open.length-limit)+' '+t('weitere','more')));
 // What has to be paid within a week, and on the days they travel the way there.
 const due=(x.pays||[]).find(y=>!y.paid&&y.due&&day(y.due)-day(p.data.today)<=7*DAY);if(due)box.append(el(p,'small',(due.due<p.data.today?t('Zahlung überfällig seit ','Payment overdue since '):t('Zahlung fällig am ','Payment due on '))+displayDate(due.due)+': '+money(p,due.cents),'trip-due'));
 const go_=nextLeg(p,t,x);if(go_?.leg.day===p.data.today){const n=routeBox(p,t,go_.ways);if(n)box.append(n)}
 if(!open.length&&list.length)box.append(el(p,'p',t('Alles gepackt. Gute Reise!','All packed. Have a good trip!'),'caption'));return [box];
}
export function tripWall(p,t,{allowed=()=>false,extra=()=>({})}={}){
 const x=coming(p)[0],card=sideCard(p,t('Nächste Reise','Next Trip'),[],t('Keine Reise geplant','No trip planned'));if(!x)return card;
 const list=beforeLeaving(x),done=list.filter(i=>i.done).length;card.lastElementChild.remove();
 const head=el(p,'div',null,'wall-trip');head.append(own(el(p,'strong',x.title)),el(p,'small',tripWhen(p,t,x)+' · '+tripDates(t,x)),bar(p,t,done,list.length),el(p,'small',done+' '+t('von','of')+' '+list.length+' '+t('erledigt','done')));card.append(head);
 // What still has to be done at home comes first, then the cases.
 const order=['before','leave','pack'],open=list.filter(i=>!i.done).sort((a,b)=>order.indexOf(a.phase)-order.indexOf(b.phase));for(const i of open.slice(0,6))card.append(checkRow(p,t,x,i,{extra,off:!allowed()}));
 if(open.length>6)card.append(el(p,'small','+ '+(open.length-6)+' '+t('weitere','more'),'trip-more'));return card;
}
/** Children get their own case with a countdown, and may add what must not be forgotten. */
const kidOpen=new Set();
export function tripChild(p,t){
 const main=p.shadowRoot?.querySelector('main.child-dashboard');if(!main||p.data?.access?.role!=='child'||main.querySelector('.child-trip'))return;const x=coming(p)[0];if(!x)return;
 const box=el(p,'section',null,'child-week-card child-trip'),n=daysTo(p,x),done=x.items.filter(i=>i.done).length;
 box.append(el(p,'h2',t('Dein Koffer','Your Suitcase')),own(el(p,'strong',x.title,'trip-title')),el(p,'p',n>1?t('Noch ','')+n+' '+t('Mal schlafen','more sleeps'):n===1?t('Noch einmal schlafen, dann geht es los!','One more sleep, then off you go!'):tripWhen(p,t,x),'trip-count'),bar(p,t,done,x.items.length));
 // The own things first. What is for everybody is the business of the grown-ups, so it stays folded.
  const sorted=list=>[...list].sort((a,b)=>!!a.done-!!b.done),part=(key,name,list)=>{if(!list.length)return;const f=el(p,'details',null,'trip-fold');f.open=kidOpen.has(key);f.append(el(p,'summary',name+' ('+list.filter(i=>!i.done).length+')'),...list.map(i=>checkRow(p,t,x,i,{who:false})));f.addEventListener('toggle',()=>{f.open?kidOpen.add(key):kidOpen.delete(key)});box.append(f)},own_=sorted(x.items.filter(i=>i.person)),all=sorted(x.items.filter(i=>!i.person)),first=own_.slice(0,8);
  for(const i of first)box.append(checkRow(p,t,x,i,{who:false}));part('own',t('Mehr aus deinem Koffer','More from Your Suitcase'),own_.slice(8));part('all',t('Für alle zusammen','For everybody together'),all);
 if(done===x.items.length&&done)box.append(el(p,'p',t('Alles drin. Super gemacht!','Everything is in. Well done!'),'caption'));
 const add=el(p,'form',null,'trip-add'),i=el(p,'input'),b=button(p,t('Dazu','Add'),()=>add.requestSubmit(),'active');i.type='text';i.maxLength=120;i.placeholder=t('Was muss noch mit?','What else has to come along?');label(i,i.placeholder);i.dataset.tripChildAdd='';
 for(const type of ['input','change'])i.addEventListener(type,e=>e.stopPropagation());add.addEventListener('submit',e=>{e.preventDefault();e.stopPropagation();const word=i.value.trim();if(word)flatSend(p,t,{action:'trip_item_add',id:x.id,words:[word]})});add.append(i,b);box.append(add);
 (main.querySelector('.child-pets')||main.querySelector('.child-medicine')||main.querySelector('.child-hero')||main.firstElementChild)?.after(box);
}
