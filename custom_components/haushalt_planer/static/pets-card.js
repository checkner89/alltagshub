// What every view of the pets shares: names, pictures, the duties of today and the note to keep a dog on the lead.
// The page itself is in pets-ui.js. The start page, the wall display and the child view only need this file.
import {el,button} from './wall-widgets.js?v=0.93.0-beta.2';
import {uploadedAvatar} from './person-photo.js?v=0.93.0-beta.2';
import {serverMessage} from './server-messages.js?v=0.93.0-beta.2';
import {displayDate} from './design-system.js?v=0.93.0-beta.2';

export const SPECIES=[['dog','Hund','Dog','🐶'],['cat','Katze','Cat','🐱'],['rabbit','Kaninchen','Rabbit','🐰'],['rodent','Nager','Rodent','🐹'],['bird','Vogel','Bird','🐦'],['fish','Fisch','Fish','🐟'],['reptile','Reptil','Reptile','🦎'],['horse','Pferd','Horse','🐴'],['other','Anderes Tier','Other animal','🐾']];
export const DUTIES=[['food','Futter','Feeding'],['walk','Gassi','Walk'],['medicine','Tablette','Pill'],['other','Sonstiges','Other']];
export const CARES=[['vaccination','Impfung','Vaccination'],['worming','Wurmkur','Worming'],['ticks','Zeckenschutz','Tick protection'],['medicine','Medikament','Medicine'],['vet','Tierarzt','Vet'],['grooming','Fellpflege','Grooming'],['other','Sonstiges','Other']];
export const word=(t,list,id)=>{const x=list.find(x=>x[0]===id);return x?t(x[1],x[2]):''};
export const petsOn=p=>p.data?.preferences?.pets_enabled===true&&!p.demoActive;
export const petList=p=>petsOn(p)?(p.data.pets||[]).filter(x=>!x.archived):[];
export const own=n=>{n.dataset.noI18n='';return n};
export const label=(node,text)=>{node.setAttribute('aria-label',text);return node};
export const dutyName=(t,x)=>x.title||word(t,DUTIES,x.kind);
export const careName=(t,x)=>x.title||word(t,CARES,x.kind);
const PAW='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 12.500c-2.600 0-5 2.500-5 4.900 0 1.700 1.300 2.600 2.700 2.400.9-.1 1.500-.4 2.300-.4s1.400.3 2.300.4c1.400.2 2.700-.7 2.700-2.400 0-2.400-2.400-4.900-5-4.900ZM4.7 9a1.500 2 0 1 0 0 4 1.500 2 0 1 0 0-4ZM9.2 4.2a1.500 2 0 1 0 0 4 1.500 2 0 1 0 0-4ZM14.8 4.2a1.500 2 0 1 0 0 4 1.500 2 0 1 0 0-4ZM19.3 9a1.500 2 0 1 0 0 4 1.500 2 0 1 0 0-4Z"/></svg>';

export function petPhoto(p,pet,{cls='',emoji=false}={}){
 const box=el(p,'span',null,'pet-photo '+cls),src=uploadedAvatar(pet.photo);box.setAttribute('aria-hidden','true');
 if(src){const img=el(p,'img');img.src=src;img.alt='';box.append(img)}else if(emoji)box.append(el(p,'span',SPECIES.find(x=>x[0]===pet.species)?.[3]||'🐾'));else box.innerHTML=PAW;
 return box;
}

/** One change. The server says "fed_recently" when the animal had food in the last three hours: ask, then send again. */
export async function petSend(p,t,payload,{notice='',after=null,extra={}}={}){
 if(p.busy)return false;let ask=false,done=false;p.busy=true;p.error='';p.notice='';
 try{p.data=await p.request('change',{...payload,...extra});p.notice=notice;done=true;after?.()}
 catch(e){if((e?.message||String(e)).includes('fed_recently'))ask=true;else p.error=serverMessage(p,e)}
 finally{p.busy=false;p.render()}
 if(!ask)return done;
 const pet=(p.data.pets||[]).find(x=>x.id===payload.id),last=(pet?.log||[]).find(x=>x.kind==='food')||(pet?.today||[]).filter(x=>x.kind==='food'&&x.at).at(-1);
 const text=t('In den letzten drei Stunden gab es schon Futter. Trotzdem eintragen?','There was food in the last three hours already. Record it anyway?')+(last?'\n'+last.at.slice(11,16)+(last.by?' · '+last.by:''):'');
 return await p.confirmDialog(text)?petSend(p,t,{...payload,confirm:true},{notice,after,extra}):false;
}
/** The button says what it will do. The row names the duty already, so the full sentence is for those who listen. */
export const CONFIRM={food:['Fütterung bestätigen','Confirm Feeding'],walk:['Gassi bestätigen','Confirm Walk'],medicine:['Gabe bestätigen','Confirm Dose'],other:['Erledigung bestätigen','Confirm It Is Done']};
export const DONE={food:['Gefüttert','Fed'],walk:['Erledigt','Done'],medicine:['Gegeben','Given'],other:['Erledigt','Done']};
const tick=(p,t,pet,x,extra)=>petSend(p,t,{action:'pet_log',id:pet.id,kind:x.kind,slot:x.id,date:p.data.today},{notice:t('Eingetragen.','Recorded.'),extra});
export const nowAt=p=>{try{return new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone:p.hass?.config?.time_zone||undefined}).format(new Date())}catch{return new Date().toTimeString().slice(0,5)}};

export function dutyRow(p,t,pet,x,{named=false,undo=true}={}){
 const row=el(p,'div',null,'care-row pet-duty'),copy=el(p,'div',null,'care-copy'),time=el(p,'time',x.time,'care-time'),title=el(p,'strong',dutyName(t,x)),what=dutyName(t,x)+' · '+pet.name+' · '+x.time;
 row.dataset.petDuty=pet.id+'|'+x.id;row.classList.toggle('is-done',!!x.at);time.dateTime=x.time;if(x.title)own(title);copy.append(title);
 if(named||x.amount)copy.append(own(el(p,'small',[named?pet.name:'',x.amount].filter(Boolean).join(' · '))));
 if(x.at)copy.append(el(p,'small',t(...DONE[x.kind])+' '+x.at.slice(11,16)+(x.by?' · '+x.by:'')));
 else if(x.time<=nowAt(p))copy.append(el(p,'small',t('Noch offen','Not done yet'),'care-late'));
 row.append(time,copy);
 if(!x.at)row.append(label(button(p,t('Bestätigen','Confirm'),()=>tick(p,t,pet,x),'active'),t(...CONFIRM[x.kind])+': '+what));
 else if(undo&&x.entry)row.append(label(button(p,t('Rückgängig','Undo'),()=>petSend(p,t,{action:'pet_log_delete',id:pet.id,entry:x.entry})),t('Rückgängig: ','Undo: ')+what));
 return row;
}
export const openDuties=pets=>pets.flatMap(pet=>pet.today.filter(x=>!x.at).map(x=>({pet,x}))).sort((a,b)=>a.x.time.localeCompare(b.x.time));

// ---- start page ---------------------------------------------------------------------------------------------
export function petCard(p,t,size,s,{metric,empty,button:btn}){
 const all=petList(p),pets=all.filter(x=>!s.pet||x.id===s.pet),go=pet=>{if(p.busy||p.activeDialog)return;p.petOpen=pet||'';p.tab='pets';p.render()};
 if(!all.length)return [empty(t('Noch kein Haustier','No pet yet')),btn(t('Anlegen','Add'),()=>go())];
 const open=openDuties(pets);if(size==='s')return [metric(open.length,open.length?t('offen, als Nächstes um ','open, next at ')+open[0].x.time:t('heute offen','open today'))];
 const box=el(p,'div',null,'care-card pet-card'),limit=size==='m'?3:s.limit||8,info=(name,text,late)=>{const row=el(p,'div',null,'care-row'),copy=el(p,'div',null,'care-copy');copy.append(own(el(p,'strong',name)),el(p,'small',text,late?'care-late':''));row.append(copy);return row};
 for(const {pet,x} of open.slice(0,limit))box.append(dutyRow(p,t,pet,x,{named:pets.length>1}));
 if(open.length>limit)box.append(el(p,'small','+ '+(open.length-limit)+' '+t('weitere','more')));
 if(!open.length)box.append(el(p,'p',pets.some(x=>x.today.length)?t('Alle sind versorgt.','Everyone is looked after.'):t('Heute steht nichts an.','Nothing planned today.'),'caption'));
 for(const pet of pets){
  if(pet.heat?.now)box.append(info(pet.name,t('Läufig, Tag ','In heat, day ')+pet.heat.now.day));
  for(const x of (pet.care||[]).filter(x=>['overdue','soon'].includes(x.state)))box.append(info(pet.name,careName(t,x)+' · '+dueText(t,x),x.state==='overdue'));
  for(const x of (pet.foods||[]).filter(x=>x.low))box.append(info(pet.name,t('Futter reicht noch: ','Food lasts for: ')+dayCount(t,x.left),true));
 }
 return [box];
}
export const dayCount=(t,n)=>t(n===1?'1 Tag':n+' Tage',n===1?'1 day':n+' days');
export function dueText(t,x){
 if(x.state==='none')return t('Kein Termin','No date');const time=x.time?' · '+x.time:'';
 return x.days===0?t('Heute','Today')+time:x.days===1?t('Morgen','Tomorrow')+time:(x.days<0?t('Überfällig seit ','Overdue since '):t('Fällig am ','Due on '))+displayDate(x.next)+time;
}

// ---- keep the dog on the lead ---------------------------------------------------------------------------------
const store=p=>{try{return p.ownerDocument.defaultView.localStorage}catch{return null}},seenKey=p=>'alltagshub:leash:'+(p.hass?.user?.id||'');
const leashed=p=>petList(p).filter(x=>x.leash===true||x.heat?.now?.leash);
/** A calm line on the start page and in the child view. Adults may hide it on their device for this heat. */
export function leashNote(p,t){
 const main=p.shadowRoot?.querySelector('main');main?.querySelectorAll('.pet-leash').forEach(x=>x.remove());
 if(!main||!petsOn(p)||p.wallMode||!(p.tab==='dashboard'||main.matches('.child-dashboard')))return;
 let seen=[];try{seen=JSON.parse(store(p)?.getItem(seenKey(p))||'[]')}catch{}
 for(const pet of leashed(p)){
  const heat=pet.heat?.now?.id||'',text=el(p,'span',null,'pet-leash-text');if(heat&&seen.includes?.(heat))continue;
  const line=el(p,'section',null,'pet-leash');line.setAttribute('aria-label',t('Hinweis','Note'));
  text.append(own(el(p,'strong',pet.name)),el(p,'span',t('Bitte an der Leine lassen.','Please keep on the lead.')));if(heat)text.append(el(p,'small',t('Läufig, Tag ','In heat, day ')+pet.heat.now.day));
  line.append(petPhoto(p,pet,{emoji:!heat}),text);
  if(heat)line.append(button(p,t('Ansehen','Have a Look'),()=>{if(p.busy||p.activeDialog)return;p.petOpen=pet.id;p.petTab='heat';p.tab='pets';p.render()}),label(button(p,'×',()=>{try{store(p)?.setItem(seenKey(p),JSON.stringify([...seen.slice(-9),heat]))}catch{}p.render()},'pet-leash-close'),t('Hinweis auf diesem Gerät ausblenden','Hide This Note on This Device')));
  const place=main.querySelector(':scope>.child-hero,:scope>.pageintro,:scope>.workspace-greeting,:scope>.studio-root');
  if(place?.matches('.child-hero'))place.after(line);else if(place)place.before(line);else main.prepend(line);
 }
}
export const leashLines=(p,t)=>leashed(p).map(pet=>{const line=el(p,'strong',null,'wall-leash');line.setAttribute('role','status');line.append(own(el(p,'span',pet.name)),el(p,'span',t('Bitte an der Leine lassen','Please keep on the lead')));return line});

// ---- wall display ------------------------------------------------------------------------------------------------
export function petWall(p,t,{allowed=false,extra=()=>({}),people=null}={}){
 const card=el(p,'div',null,'wall-card'),pets=petList(p),open=openDuties(pets).length;card.append(el(p,'div',t('Haustiere','Pets')+(open?' · '+open:''),'wall-card-title'));
 const list=el(p,'div',null,'wall-tasks');
 for(const pet of pets)for(const x of pet.today){
  const b=button(p,'',()=>{if(allowed()&&!p.busy&&!x.at)tick(p,t,pet,x,extra())},'wall-task pet-wall-duty'+(x.at?' is-done':'')),mark=el(p,'span',null,'wall-check'),text=el(p,'span',null,'wall-task-text'),name=el(p,'span',dutyName(t,x),'wall-task-name');
  mark.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.500 4.500 4.500L19 7.500"/></svg>';
  b.setAttribute('aria-pressed',String(!!x.at));b.dataset.wallFocus='pet-'+pet.id+x.id;b.disabled=!!x.at||!allowed();if(x.title)own(name);
  text.append(name,own(el(p,'span',[x.time,pet.name,x.amount].filter(Boolean).join(' · '),'wall-task-minutes')));if(x.at)text.append(el(p,'span',t(...DONE[x.kind])+' '+x.at.slice(11,16)+(x.by?' · '+x.by:''),'wall-task-minutes wall-task-by'));
  b.append(mark,text);list.append(b);
 }
 card.append(list.childElementCount?list:el(p,'div',t('Heute steht nichts an','Nothing planned today'),'wall-empty'));if(!list.childElementCount&&Array.isArray(p.data?.pets))card.dataset.wallQuiet='';return card;
}

// ---- child view ----------------------------------------------------------------------------------------------------
export function petChild(p,t){
 const main=p.shadowRoot?.querySelector('main.child-dashboard'),pets=petList(p).filter(x=>x.today.length);if(!main||!pets.length||p.data?.access?.role!=='child'||main.querySelector('.child-pets'))return;
 const box=el(p,'section',null,'child-week-card child-pets'),can=p.accessAllowed?p.accessAllowed('pet_log')!==false:true;box.append(el(p,'h2',t('Haustiere versorgen','Look After the Pets')));
 for(const pet of pets){
  const head=el(p,'div',null,'child-pet');head.append(petPhoto(p,pet,{emoji:true}),own(el(p,'h3',pet.name)));box.append(head);
  for(const x of pet.today){const row=dutyRow(p,t,pet,x);if(!can)row.querySelector('button')?.remove();box.append(row)}
 }
 (main.querySelector('.child-medicine')||main.querySelector('.child-hero')||main.firstElementChild)?.after(box);
}
