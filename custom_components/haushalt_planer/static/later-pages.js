// Pages that the first screen does not need. Name, menu entry and switch are there from the start; the page itself
// is fetched in a quiet moment after the start, or at once when somebody opens it. Areas nobody uses are never fetched.
import {installOwnPage} from './own-page.js?v=0.92.0-beta.10';
import {timetableChild,timetableOn} from './timetable-card.js?v=0.92.0-beta.10';
import {swapChild} from './task-swap.js?v=0.92.0-beta.10';
import {flatChild} from './flat-cards.js?v=0.92.0-beta.10';
import {tripChild,tripsOn} from './trips-card.js?v=0.92.0-beta.10';
import {vitalsChild,vitalsOn} from './vitals-card.js?v=0.92.0-beta.10';
import {leashNote,petChild,petsOn} from './pets-card.js?v=0.92.0-beta.10';
import {loadGroceries} from './experience-ui.js?v=0.92.0-beta.10';
// Many browsers remember that an address failed and never ask for it again, so every new try has an address of its own.
const LOAD={
 timetable:again=>import('./timetable-ui.js?v=0.92.0-beta.10'+again),
 pets:again=>import('./pets-ui.js?v=0.92.0-beta.10'+again),
 homeoffice:again=>import('./homeoffice-ui.js?v=0.92.0-beta.10'+again),
 kitty:again=>import('./kitty-ui.js?v=0.92.0-beta.10'+again),
 booking:again=>import('./booking-ui.js?v=0.92.0-beta.10'+again),
 polls:again=>import('./polls-ui.js?v=0.92.0-beta.10'+again),
 board:again=>import('./board-ui.js?v=0.92.0-beta.10'+again),
 trips:again=>import('./trips-ui.js?v=0.92.0-beta.10'+again),
 vitals:again=>import('./vitals-ui.js?v=0.92.0-beta.10'+again),
 moves:again=>import('./moves-ui.js?v=0.92.0-beta.10'+again)
};
const QUIET=1800,installed=new WeakSet(),quiet=new WeakSet(),ready={},coming={},failed={};
export function loadPage(id){return coming[id]??=LOAD[id](failed[id]?'&again='+failed[id]:'').then(m=>ready[id]=m.page).catch(e=>{delete coming[id];failed[id]=(failed[id]||0)+1;throw e})}
function waiting(p,t,id,name,main){
 const doc=p.ownerDocument,box=doc.createElement('section'),head=doc.createElement('h2'),text=doc.createElement('p');box.className='later-page';head.textContent=name;text.setAttribute('role','status');text.textContent=t('Lädt …','Loading …');box.append(head,text);main.append(box);
 const show=()=>{if(p.tab===id&&p.isConnected!==false)p.render()};
 loadPage(id).then(show,()=>{if(!box.isConnected)return;text.textContent=t('Die Seite konnte nicht geladen werden. Prüfe die Verbindung zu Home Assistant.','The page could not be loaded. Check the connection to Home Assistant.');const again=doc.createElement('button');again.type='button';again.textContent=t('Erneut versuchen','Try Again');again.addEventListener('click',show);box.append(again)});
}
function later(id,name,t){
 const page=()=>ready[id];
 return {render:(p,t,main)=>page()?page().render(p,t,main):waiting(p,t,id,name,main),place:p=>page()?.place(p)||'',editing:p=>page()?.editing(p)||false,leave:(p,allowed)=>page()?.leave(p,allowed,t)};
}
/** Once per open panel, after the first real page: fetch what this household has switched on. */
function fetchQuietly(p){
 if(quiet.has(p)||!p.data||p.demoActive)return;quiet.add(p);const win=p.ownerDocument.defaultView||globalThis;
 win.setTimeout(()=>{if(p.isConnected===false)return;const wanted=Object.keys(LOAD).filter(id=>p.data?.preferences?.[id+'_enabled']===true&&!p.data.access?.restricted).map(id=>()=>loadPage(id));
  if(!p.data?.access?.restricted||p.accessAllowed?.('shopping_add'))wanted.push(loadGroceries);
  // One after the other, so that a tap in between never has to wait for all of them.
  const next=()=>{const run=wanted.shift();if(run)(win.requestIdleCallback||(f=>win.setTimeout(f,50)))(()=>run().catch(()=>{}).then(next),{timeout:2000})};next()},QUIET);
}
export function installLaterPages(Panel,lang){
 if(installed.has(Panel))return;installed.add(Panel);const t=(de,en)=>lang==='de'?de:en;
 const add=(id,name,group,watch)=>installOwnPage(Panel,lang,{id,pref:id+'_enabled',label:name,setting:name,group,...later(id,t(...name),t),watch});
 add('timetable',['Schule & Uni','School & Uni'],['family','household','home'],p=>{if(timetableOn(p))timetableChild(p,t);swapChild(p,t)});
 // Days at home and time off have one place. The person cards in the settings only lead there.
 Panel.prototype.homeofficeLink=function(){return this.data?.preferences?.homeoffice_enabled===true?`<div class="ho-link"><h3>${t('Homeoffice & Urlaub','Home Office & Time Off').replace('&','&amp;')}</h3><small>${t('Homeoffice-Tage und Urlaub trägst du auf einer eigenen Seite ein.','Days at home and time off are entered on a page of their own.')}</small><button type="button" data-action="homeoffice">${t('Homeoffice und Urlaub öffnen','Open Home Office and Time Off')}</button></div>`:`<small>${t('Homeoffice-Tage und freie Tage zu Hause trägst du ein, sobald du unter „Module“ das Homeoffice einschaltest.','To enter days at home and days off, switch on Home office under "Modules".')}</small>`};
 add('homeoffice',['Homeoffice & Urlaub','Home Office & Time Off'],['home','household']);
 add('pets',['Haustiere','Pets'],['family','household','home'],p=>{fetchQuietly(p);if(!petsOn(p))return;petChild(p,t);leashNote(p,t)});
 add('kitty',['Kasse','Kitty'],['family','household','home']);
 add('booking',['Reservieren','Booking'],['family','household','home'],p=>flatChild(p,t));
 add('polls',['Abstimmen','Polls'],['family','household','home']);
 add('board',['Pinnwand','Board'],['family','household','home']);
 add('trips',['Reisen & Packlisten','Trips & Packing Lists'],['family','household','home'],p=>{if(tripsOn(p))tripChild(p,t)});
 add('vitals',['Gesundheitswerte','Health Readings'],['family','household','home'],p=>{if(vitalsOn(p))vitalsChild(p,t)});
 add('moves',['Einzug & Auszug','Moving In & Out'],['household','home']);
}
