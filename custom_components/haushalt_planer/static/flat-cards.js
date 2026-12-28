// Living together: what the start page, the wall display and the child view need of the shared kitty, bookings,
// polls and the board. The pages themselves are in kitty-ui.js, booking-ui.js, polls-ui.js and board-ui.js.
import {el,button,sideCard} from './wall-widgets.js?v=0.92.0-beta.11';
import {serverMessage} from './server-messages.js?v=0.92.0-beta.11';
import {displayDate} from './design-system.js?v=0.92.0-beta.11';
import {formatMoney} from './money.js?v=0.92.0-beta.11';
import {uiLanguage} from './i18n.js?v=0.92.0-beta.11';

export const flatOn=(p,id)=>p.data?.preferences?.[id+'_enabled']===true&&!p.demoActive;
export const own=n=>{n.dataset.noI18n='';return n};
/** Names and entities to choose from stay as they are, our own words around them are translated. */
export const ownChoices=n=>{for(const x of n.querySelectorAll('option,button'))if(x.localName==='button'||x.value)own(x);return n};
export const label=(node,text)=>{node.setAttribute('aria-label',text);return node};
export const money=(p,cents)=>formatMoney(cents/100,uiLanguage(p.hass));
/** Children and displays get the names as {id:name} and no list of people. */
export const people=p=>p.data?.people?.length?p.data.people:Object.entries(p.data?.people_names||{}).map(([id,name])=>({id,name}));
export const personName=(p,id)=>people(p).find(x=>x.id===id)?.name||p.data?.kitty?.former?.[id]||'';
/** Now in the time zone of the household, the way bookings are stored: 2026-03-10T18:00. */
export function now(p){
 try{const x=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone:p.hass?.config?.time_zone||undefined}).formatToParts(new Date()).map(y=>[y.type,y.value]));return x.year+'-'+x.month+'-'+x.day+'T'+x.hour+':'+x.minute}
 catch{const d=new Date();return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,16)}
}
export const plus=(day,n)=>new Date(Date.parse(day+'T12:00:00Z')+n*864e5).toISOString().slice(0,10);
export const dayName=(p,day,weekday='short')=>new Intl.DateTimeFormat(uiLanguage(p.hass),{weekday,timeZone:'UTC'}).format(new Date(day+'T12:00:00Z'));
/** "18:00" today, "Fr. 18:00" within a week, otherwise with the date. */
export function when(p,t,stamp){
 const today=now(p).slice(0,10),day=stamp.slice(0,10),time=stamp.slice(11);if(day===today)return time;
 if(day===plus(today,1))return t('morgen ','tomorrow ')+time;return (day>today&&day<plus(today,7)?dayName(p,day):displayDate(day))+' '+time;
}
export const span=(p,t,x)=>when(p,t,x.start)+' '+t('bis','to')+' '+(x.end.slice(0,10)===x.start.slice(0,10)?x.end.slice(11):when(p,t,x.end));
/** What is taken this minute. The page stays open for hours, so the clock of the device decides, not the last answer. */
export function placeNow(p,place){const clock=now(p),rows=(p.data?.bookings?.rows||[]).filter(x=>x.place===place.id&&x.end>clock);return {busy:rows.find(x=>x.start<=clock)||null,next:rows.find(x=>x.start>clock)||null}}
export function placeText(p,t,place,{busy,next}=placeNow(p,place)){
 if(busy)return t('Belegt bis ','Taken until ')+when(p,t,busy.end)+(busy.name?' · '+busy.name:'');
 return next?t('Frei bis ','Free until ')+when(p,t,next.start):t('Frei','Free');
}
export const pollOver=(p,x)=>x.done||!!x.until&&x.until<=now(p);
export const openPolls=p=>(p.data?.polls||[]).filter(x=>!pollOver(p,x));

const taken=/^booking_taken:([^|]*)\|([^|]*)\|(.*)$/;
export function flatMessage(p,t,error){
 const text=error?.message||String(error),x=taken.exec(text);
 if(x)return t('Da ist es schon belegt: ','It is already taken then: ')+span(p,t,{start:x[1],end:x[2]})+(x[3]?' · '+x[3]:'');
 if(text.includes('meter_order'))return t('Der Zählerstand passt nicht zu den anderen. Bitte Zahl und Datum prüfen, oder „Neuer Zähler“ einschalten.','The reading does not fit the others. Please check number and date, or switch on "New meter".');
 return serverMessage(p,error);
}
/** One change. r: record of the page; its form shows the problem instead of the top of the page. */
export async function flatSend(p,t,payload,{notice='',after=null,r=null,extra={}}={}){
 if(p.busy)return false;let done=false;p.busy=true;p.error='';p.notice='';
 try{p.data=await p.request('change',{...payload,...extra});p.notice=notice;done=true;after?.()}
 catch(e){const text=flatMessage(p,t,e);if(r?.form)r.error=text;else p.error=text}
 finally{p.busy=false;p.render()}
 return done;
}

// ---- voting, the same buttons everywhere ----------------------------------------------------------------------
export function pollChoices(p,t,x,{extra={},allowed=true,wall=false,pick=null}={}){
 const box=el(p,'div',null,'poll-options'),over=pollOver(p,x),can=(wall||x.can_vote)&&!over&&allowed,most=Math.max(1,x.voted);
 for(const o of x.options){
  const mine=x.mine.includes(o.id),vote=()=>{const list=x.multi?mine?x.mine.filter(y=>y!==o.id):[...x.mine,o.id]:mine?[]:[o.id];flatSend(p,t,{action:'poll_vote',id:x.id,options:list},{extra,notice:''})};
  const n=can?button(p,'',pick?()=>pick(o):vote,'poll-option'):el(p,'div',null,'poll-option'),bar=el(p,'i',null,'poll-bar'),mark=el(p,'span',null,'poll-mark'),copy=el(p,'span',null,'poll-copy'),names=(o.people||[]).map(id=>personName(p,id)).filter(Boolean).join(', ');
  bar.style.width=Math.round(o.votes/most*100)+'%';bar.setAttribute('aria-hidden','true');mark.setAttribute('aria-hidden','true');n.classList.toggle('is-mine',mine);n.classList.toggle('is-best',over&&o.best);n.classList.toggle('is-many',x.multi);
  copy.append(own(el(p,'strong',o.text)));if(names)copy.append(own(el(p,'small',names)));n.append(bar,mark,copy,el(p,'span',o.votes,'poll-count'));
  if(can){n.setAttribute('aria-pressed',String(mine));n.dataset.pollOption=o.id;n.dataset.wallFocus='poll-'+o.id}label(n,o.text+', '+(o.votes===1?t('1 Stimme','1 vote'):o.votes+' '+t('Stimmen','votes'))+(names?': '+names:''));box.append(n);
 }
 return box;
}
// On a tablet for everybody nobody is signed in personally: tap an answer, then say who it is from.
const asking=new WeakMap(),ASK_FOR=45000;
function wallPoll(p,t,x,{allowed,extra,redraw}){
 const can=allowed&&!x.secret,ask=asking.get(p),picked=can&&ask?.poll===x.id&&Date.now()-ask.at<ASK_FOR&&x.options.find(o=>o.id===ask.option);
 const box=pollChoices(p,t,{...x,mine:picked?[picked.id]:[]},{allowed:can,wall:true,pick:o=>{if(picked?.id===o.id)asking.delete(p);else asking.set(p,{poll:x.id,option:o.id,at:Date.now()});extra();redraw()}});
 if(x.secret)box.append(el(p,'small',t('Geheim: bitte am eigenen Gerät abstimmen.','Secret: please vote on your own device.'),'poll-secret'));
 if(!picked)return box;
 const who=el(p,'div',null,'poll-voters');who.setAttribute('role','group');label(who,t('Wer stimmt ab?','Who is voting?'));who.append(el(p,'strong',t('Wer stimmt ab?','Who is voting?')));
 for(const one of people(p)){
  const had=x.options.filter(o=>(o.people||[]).includes(one.id)).map(o=>o.id),has=had.includes(picked.id),next=has?had.filter(y=>y!==picked.id):x.multi?[...had,picked.id]:[picked.id];
  const b=own(button(p,one.name,()=>{asking.delete(p);flatSend(p,t,{action:'poll_vote',id:x.id,voter:one.id,options:next},{extra:extra()})},'poll-voter'+(has?' is-in':'')));b.dataset.pollVoter=one.id;b.dataset.wallFocus='voter-'+one.id;b.setAttribute('aria-pressed',String(has));who.append(b);
 }
 box.querySelector('[data-poll-option="'+picked.id+'"]')?.after(who);return box;
}
export const pollInfo=(p,t,x)=>[pollOver(p,x)?t('Beendet','Closed'):x.until?t('Bis ','Until ')+when(p,t,x.until):'',!x.voted?t('Noch keine Stimme','No votes yet'):x.voted===1?t('1 Person hat abgestimmt','1 person has voted'):x.voted+' '+t('Personen haben abgestimmt','people have voted'),x.secret?t('Geheim','Secret'):''].filter(Boolean).join(' · ');

// ---- start page --------------------------------------------------------------------------------------------------
const line=(p,title,text,action=null,late=false)=>{const n=el(p,'div',null,'care-row'),c=el(p,'div',null,'care-copy');c.append(own(el(p,'strong',title)));if(text)c.append(own(el(p,'small',text,late?'care-late':'')));n.append(c);if(action)n.append(action);return n};
const openPage=(p,id,start='')=>{if(p.busy||p.activeDialog)return;if(start)p.flatStart=start;p.tab=id;p.render()};
/** "Du bekommst 12 €", "Du schuldest 12 €" or everything is even. */
export function balanceText(p,t,cents){return cents>0?t('Du bekommst ','You get ')+money(p,cents):cents<0?t('Du schuldest ','You owe ')+money(p,-cents):t('Alles ausgeglichen','All settled')}
export function flatWidget(p,t,id,size,s,{metric,empty,button:btn}){
 const d=p.data,box=el(p,'div',null,'care-card flat-card'),limit=size==='m'?3:s.limit||8,cut=rows=>{rows.slice(0,limit).forEach(x=>box.append(x));if(rows.length>limit)box.append(el(p,'small','+ '+(rows.length-limit)+' '+t('weitere','more')))};
 if(id==='kitty'){
  const k=d.kitty,me=d.self_person;if(!k)return [empty(t('Die Kasse ist noch leer','The kitty is still empty'))];
  const mine=me?k.balances[me]||0:0;if(size==='s')return [metric(money(p,Math.abs(mine)),mine>0?t('bekommst du','you get back'):mine<0?t('schuldest du','you owe'):t('Alles ausgeglichen','All settled'))];
  if(me)box.append(el(p,'p',balanceText(p,t,mine),'flat-sum'));cut(k.transfers.map(x=>line(p,personName(p,x.from)+' → '+personName(p,x.to),money(p,x.cents))));
  if(!k.transfers.length&&!me)box.append(el(p,'p',t('Alles ausgeglichen','All settled'),'caption'));return [box,btn(t('Ausgabe eintragen','Add an Expense'),()=>openPage(p,'kitty','add'))];
 }
 if(id==='booking'){
  const all=d.bookings?.places||[];if(!all.length)return [empty(t('Noch nichts zum Reservieren','Nothing to book yet')),btn(t('Einrichten','Set Up'),()=>openPage(p,'booking','place'))];
  if(size==='s'){const free=all.filter(x=>!placeNow(p,x).busy).length;return [metric(free+' / '+all.length,t('gerade frei','free right now'))]}
  cut(all.map(x=>line(p,x.name,placeText(p,t,x))));return [box,btn(t('Reservieren','Book'),()=>openPage(p,'booking','add'))];
 }
 if(id==='polls'){
  const all=openPolls(p),wait=all.filter(x=>x.can_vote&&!x.mine.length);if(size==='s')return [metric(wait.length,t('warten auf deine Stimme','waiting for your vote'))];
  if(!all.length)return [empty(t('Gerade steht nichts zur Wahl','Nothing to vote on right now')),btn(t('Abstimmung starten','Start a Poll'),()=>openPage(p,'polls','add'))];
  for(const x of [...wait,...all.filter(x=>!wait.includes(x))].slice(0,size==='m'?1:s.limit===3?3:2)){const one=el(p,'div',null,'poll-card');one.append(own(el(p,'strong',x.question)),el(p,'small',pollInfo(p,t,x)),pollChoices(p,t,x));box.append(one)}return [box];
 }
 const notes=d.board?.notes||[],due=(d.board?.meters||[]).filter(x=>x.due);if(size==='s')return [metric(notes.length,t('Zettel','notes'))];
 if(!notes.length&&!due.length)return [empty(t('Noch hängt nichts an der Pinnwand','Nothing on the board yet')),btn(t('Zettel anlegen','Add a Note'),()=>openPage(p,'board','add'))];
 cut([...due.map(x=>line(p,x.name,t('Zählerstand ablesen','Read the meter'),null,true)),...notes.map(x=>line(p,x.title,x.text.split('\n')[0].slice(0,90)||x.phone||x.ssid))]);return [box];
}

// ---- wall display and children ----------------------------------------------------------------------------------
export function flatWall(p,t,id,{allowed=()=>false,extra=()=>({}),redraw=()=>p.render()}={}){
 const d=p.data||{};
 if(id==='booking'){
  const rows=(d.bookings?.places||[]).map(x=>{const s=placeNow(p,x),mark=el(p,'span',s.busy?t('belegt','taken'):t('frei','free'),'wall-end flat-state'+(s.busy?' is-busy':''));return [x.name,null,mark,placeText(p,t,x,s)]});
  const card=sideCard(p,t('Belegt oder frei','Taken or Free'),rows,t('Noch nichts zum Reservieren','Nothing to book yet'),12);
  card.querySelectorAll('.wall-row').forEach((n,i)=>{const copy=n.firstElementChild;own(copy);copy.append(el(p,'small',rows[i][3]))});return card;
 }
 if(id==='polls'){
  const all=openPolls(p).slice(0,3),card=sideCard(p,t('Abstimmungen','Polls'),[],t('Gerade steht nichts zur Wahl','Nothing to vote on right now'));if(!all.length)return card;
  card.lastElementChild.remove();for(const x of all){const one=el(p,'div',null,'poll-card');one.append(own(el(p,'strong',x.question)),el(p,'small',pollInfo(p,t,x)),wallPoll(p,t,x,{allowed:allowed(),extra,redraw}));card.append(one)}return card;
 }
 const notes=(d.board?.notes||[]).filter(x=>x.pinned||d.access?.restricted||x.everyone).slice(0,5),card=sideCard(p,t('Pinnwand','Board'),[],t('Hefte einen Zettel an, damit er hier steht','Pin a note to show it here'));if(!notes.length)return card;
 card.lastElementChild.remove();for(const x of notes){const one=el(p,'div',null,'wall-note');one.append(own(el(p,'strong',x.title)));if(x.text)one.append(own(el(p,'p',x.text)));if(x.phone)one.append(own(el(p,'p',x.phone)));card.append(one)}return card;
}
/** Children see what is meant for them: vote, read the notes for everybody and see what is taken. */
export function flatChild(p,t){
 const main=p.shadowRoot?.querySelector('main.child-dashboard');if(!main||p.data?.access?.role!=='child'||main.querySelector('.child-flat'))return;
 const polls=openPolls(p),places=p.data.bookings?.places||[],notes=p.data.board?.notes||[];if(!polls.length&&!places.length&&!notes.length)return;
 const box=el(p,'section',null,'child-week-card child-flat');
 if(polls.length){box.append(el(p,'h2',t('Stimm mit ab','Have Your Say')));for(const x of polls){const one=el(p,'div',null,'poll-card');one.append(own(el(p,'strong',x.question)),el(p,'small',pollInfo(p,t,x)),pollChoices(p,t,x));box.append(one)}}
 if(places.length){box.append(el(p,'h2',t('Belegt oder frei','Taken or Free')));for(const x of places)box.append(line(p,x.name,placeText(p,t,x)))}
 if(notes.length){box.append(el(p,'h2',t('Gut zu wissen','Good to Know')));for(const x of notes)box.append(line(p,x.title,x.text||x.phone))}
 (main.querySelector('.child-pets')||main.querySelector('.child-medicine')||main.querySelector('.child-hero')||main.firstElementChild)?.after(box);
}
