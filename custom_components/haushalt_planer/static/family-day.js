// Household members on the family page: one circle per person, and what the day holds for the chosen one. It only shows
// what the household sees anyway. A private profile with the same name belongs to that person and follows below it.
import {paintAvatar} from './person-photo.js?v=0.93.0-beta.2';
import {petList} from './pets-card.js?v=0.93.0-beta.2';
import {homeOn,timeOff} from './homeoffice-days.js?v=0.93.0-beta.2';
import {schoolDay} from './timetable-card.js?v=0.93.0-beta.2';

const el=(p,tag,cls='',text)=>{const n=p.ownerDocument.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
const plain=x=>String(x||'').trim().toLocaleLowerCase();
const own=n=>{n.dataset.noI18n='';return n};
const letters=x=>String(x||'?').trim().split(/\s+/).slice(0,2).map(s=>Array.from(s)[0]||'').join('').toUpperCase();
/** The private profile of a member: the one with the same name. Pets and whole families never belong to one person. */
export function profileOf(items,person){return person&&(items||[]).find(x=>!['pet','family'].includes(x.profile_type)&&plain(x.name)===plain(person.name))||null}
/** Who is chosen. Until somebody taps, it is the open profile, and without one the person who is signed in. */
export function chosen(p){
 const people=p.data?.people||[],items=p.privateItems||[],pick=p.familyPick;
 if(pick&&pick.user===p.hass?.user?.id&&people.some(x=>x.id===pick.member))return people.find(x=>x.id===pick.member);
 const open=items.find(x=>x.id===p.privateId);if(open)return people.find(x=>profileOf(items,x)===open)||null;
 return people.find(x=>x.id===p.data?.self_person)||people[0]||null;
}
/** The day of one person from the plan of the household. */
export function personDay(data,id){
 const today=data.today,mine=r=>r.person===id&&!r.skipped,rows=(data.rows||[]).filter(mine),late=[...(data.overdue||[]).filter(mine),...rows.filter(r=>r.date<today)].filter((r,i,all)=>!r.done&&all.findIndex(x=>x.id===r.id)===i),now=rows.filter(r=>r.date===today);
 return {late,open:now.filter(r=>!r.done),done:now.filter(r=>r.done),week:{done:rows.filter(r=>r.done).length,all:rows.length}};
}

/** The animal behind a private profile: the one with the same name on the pets page, where its photo is kept. */
export function petOf(p,profile){return profile?.profile_type==='pet'&&petList(p).find(x=>plain(x.name)===plain(profile.name))||null}
/** Puts the photo of the animal into the circle of its profile. Without a photo the letter stays. */
export function petFace(p,node,profile){const photo=petOf(p,profile)?.photo;if(photo)paintAvatar(p,node,{avatar:photo})}

export function familyCircles(p,t,people){
 const items=p.privateItems||[],who=chosen(p),set=member=>{p.familyPick=member?{user:p.hass?.user?.id,member}:null},faces=[];
 for(const person of p.data?.people||[]){
  const profile=profileOf(items,person),on=who?.id===person.id,old=profile&&people.querySelector('[data-experience-profile="'+CSS.escape(profile.id)+'"]'),b=el(p,'button');b.type='button';b.dataset.familyMember=person.id;b.setAttribute('aria-pressed',String(on));
  const face=el(p,'span','experience-avatar',letters(person.name));face.setAttribute('aria-hidden','true');paintAvatar(p,face,person);b.append(face,own(el(p,'strong','',person.name)));
  b.addEventListener('click',()=>{if(p.busy||p.privatePending)return;set(person.id);if(old&&p.privateId!==profile.id)old.click();else p.render()});
  if(old){old.hidden=true;old.setAttribute('aria-hidden','true')}faces.push(b);
 }
 for(const b of people.querySelectorAll('[data-experience-profile]')){b.setAttribute('aria-pressed',String(!who&&b.dataset.experienceProfile===p.privateId));b.addEventListener('click',()=>{if(p.busy||p.privatePending)return;const same=b.dataset.experienceProfile===p.privateId;if(!b.hidden)set('');if(same&&!b.hidden)p.render()},true)}
 people.prepend(...faces);
 // The row keeps its place when the page is drawn again, and the chosen person is always in sight.
 people.addEventListener('scroll',()=>{if(people.isConnected)p.familyScroll=people.scrollLeft},{passive:true});
 p.ownerDocument.defaultView?.requestAnimationFrame(()=>{people.scrollLeft=p.familyScroll||0;const on=people.querySelector('[aria-pressed=true]:not([hidden])');if(!on)return;const a=on.offsetLeft-people.offsetLeft,b=a+on.offsetWidth;if(a<people.scrollLeft||b>people.scrollLeft+people.clientWidth)people.scrollLeft=a-(people.clientWidth-on.offsetWidth)/2});
 return who;
}

export function familyDay(p,t,person){
 const {late,open,done,week}=personDay(p.data,person.id),box=el(p,'section','family-day'),head=el(p,'div','head');box.dataset.familyDay=person.id;
 head.append(el(p,'h2','',t('Heute','Today')));box.append(head);
 const off=timeOff(person,p.data.today,p.data.preferences?.vacations),state=off==='away'?t('Heute nicht zu Hause.','Not at home today.'):off==='sick'?t('Heute krank.','Off sick today.'):off==='home'?t('Heute frei.','Day off today.'):homeOn(person,p.data.today)?t('Heute im Homeoffice.','Working from home today.'):'';
 if(state)box.append(el(p,'p','family-state',state));
 const list=el(p,'div','family-list'),line=(name,value,cls='')=>{const row=el(p,'div','family-line '+cls);row.append(own(el(p,'span','',name)),el(p,'small','',value));list.append(row)};
 for(const x of schoolDay(p,t,p.data.today,{people:[person.id]}))if(x.text)line(x.title,x.text);
 const all=[...late.map(r=>[r.name,t('Überfällig','Overdue'),'late']),...open.map(r=>[r.name,t('Offen','Open')]),...done.map(r=>[r.name,t('Erledigt','Done'),'done'])];
 for(const row of all.slice(0,6))line(...row);
 if(list.children.length)box.append(list);
 if(all.length>6)box.append(el(p,'p','family-more',t('Weitere Aufgaben','More tasks')+': '+(all.length-6)));
 if(!all.length)box.append(el(p,'p','family-more',t('Keine Aufgaben geplant.','No tasks planned.')));
 if(week.all)box.append(el(p,'p','family-more',t('Diese Woche erledigt','Done this week')+': '+week.done+' / '+week.all));
 const link=(text,action,act)=>{const b=el(p,'button','look-link',text);b.type='button';if(action)b.dataset.action=action;else b.addEventListener('click',act);box.append(b);return b};
 if(person.id===p.data.self_person)link(t('Meine Aufgaben','My Tasks'),'my-tasks');
 if(!profileOf(p.privateItems,person)&&!p.demoActive){const b=link('','',()=>{if(p.busy||p.privateDraft)return;p.familyPick=null;p.privateOpenDraft('record',{name:person.name,birth:'',profile_type:person.id===p.data.self_person?'personal':'adult',heading:t('Profil anlegen','Add Profile')})});b.dataset.familyProfileNew=person.id;const words=el(p,'span');words.append(el(p,'span','',t('Privates Profil erstellen für','Create a Private Profile for')),' ',own(el(p,'span','',person.name)));b.append(words)}
 if(p.hass?.user?.is_admin)link((p.data.people||[]).length>1?t('Haushaltsmitglieder verwalten','Manage Household Members'):t('Person zum Haushalt hinzufügen','Add a Person to the Household'),'edit-people');
 return box;
}
