// How to get in: where the key is, and the code of the key box. The page only knows that there is a code.
// Home Assistant hands it out for one tap, and after 15 seconds or when somebody leaves the page it is covered again.
import {el,button} from './wall-widgets.js?v=0.93.0-beta.7';
import {hint} from './page-kit.js?v=0.93.0-beta.7';
import {label,own} from './flat-cards.js?v=0.93.0-beta.7';
import {admin,me} from './flat-parts.js?v=0.93.0-beta.7';
import {menuIcon} from './menu-ui.js?v=0.93.0-beta.7';
import {serverMessage} from './server-messages.js?v=0.93.0-beta.7';
import {askWindow} from './trip-window.js?v=0.93.0-beta.7';

export const SHOWN=15000;
/** Whoever comes along, and administrators. The server asks the same again. */
export const mayEnter=(p,x)=>admin(p)||x.people.includes(me(p));
export const entryOf=(x,y)=>x.entry?.[y.id]||null;

const shown=new WeakMap(),pending=new WeakMap();
const identity=p=>p.hass?.user?.id;
const valid=(p,s)=>identity(p)===s.user&&p.data?.self_person===s.person&&!p.accessGate&&!p.wallMode&&!p.data?.access?.restricted&&p.tab==='trips'&&p.isConnected&&!p.ownerDocument.hidden;
function cover(p){const s=shown.get(p);if(!s)return;shown.delete(p);const w=p.ownerDocument.defaultView;w.clearInterval(s.clock);for(const type of ['blur','pagehide'])w.removeEventListener(type,s.off);p.ownerDocument.removeEventListener('visibilitychange',s.off);for(const n of nodes(p,s.key))n.cover()}
const nodes=(p,key)=>[...p.shadowRoot.querySelectorAll('[data-trip-code]')].filter(n=>n.dataset.tripCode===key);
async function uncover(p,x,y,key){
 cover(p);pending.get(p)?.cancel();
 const w=p.ownerDocument.defaultView,request={user:identity(p),person:p.data?.self_person,node:nodes(p,key)[0]};
 let code;
 const cancel=()=>{if(pending.get(p)===request)pending.delete(p);for(const type of ['blur','pagehide'])w.removeEventListener(type,cancel);p.ownerDocument.removeEventListener('visibilitychange',cancel)};
 request.cancel=cancel;pending.set(p,request);
 for(const type of ['blur','pagehide'])w.addEventListener(type,cancel);
 p.ownerDocument.addEventListener('visibilitychange',cancel);
 try{code=(await p.request('home',{action:'trip_entry',id:x.id,place:y.id}))?.code}
 catch(e){if(pending.get(p)===request&&valid(p,request)){p.error=serverMessage(p,e);p.render()}return}
 finally{const live=pending.get(p)===request;cancel();if(!live)code=null}
 if(!code||!valid(p,request)||!request.node?.isConnected||!nodes(p,key).includes(request.node))return;
 const until=Date.now()+SHOWN,s={key,code,user:request.user,person:request.person,off:()=>cover(p),clock:w.setInterval(()=>{if(Date.now()>=until||!valid(p,s)||!nodes(p,key).length)cover(p)},250)};
 shown.set(p,s);w.addEventListener('blur',s.off);w.addEventListener('pagehide',s.off);p.ownerDocument.addEventListener('visibilitychange',s.off);for(const n of nodes(p,key))n.uncover(code);
}
export function entryWindow(p,t,x,y){
 const old=entryOf(x,y),draft={where:old?.where||'',code:''};
 return askWindow(p,t,{title:t('Schlüssel und Zugang','Key and Access'),draft,save:w=>{const d=w.draft;if(!d.where.trim()&&!d.code.trim()&&!old?.code)return w.fail(t('Bitte eintragen, wo der Schlüssel ist, oder den Code.','Please enter where the key is, or the code.'));return w.send({action:'trip_entry_save',id:x.id,place:y.id,where:d.where,...(d.code.trim()?{code:d.code}:{})})},
  build:(k,d,w)=>[k.field(t('Wo ist der Schlüssel?','Where is the key?'),k.input('where','text',{maxLength:80,autocomplete:'off',placeholder:t('Zum Beispiel: Schlüsselbox am Eingang','For example: key box at the entrance')})),
   k.field(t('Code (freiwillig)','Code (optional)'),k.input('code','text',{maxLength:40,autocomplete:'off',autocapitalize:'off',spellcheck:false,placeholder:old?.code?t('Bleibt wie gespeichert','Stays as saved'):''})),
   hint(p,t('Den Code sehen nur Erwachsene, die mitfahren, und Admins, erst nach einem Tipp und für 15 Sekunden. Im Kalender, in Mitteilungen, im Ausdruck, auf dem Wanddisplay und in der Sicherung von Alltagshub steht er nie. Eine Woche nach der Reise wird er gelöscht.','Only adults who come along and administrators see the code, only after a tap and for 15 seconds. It is never in the calendar, in messages, on paper, on the wall display or in the backup of Alltagshub. One week after the trip it is deleted.')),
   old?(()=>{const b=button(p,t('Zugang löschen','Delete Access'),()=>w.send({action:'trip_entry_delete',id:x.id,place:y.id}),'trip-quiet');b.dataset.tripEntryDelete='';return b})():null]});
}
/** One row: where the key is, and the code behind a button. */
export function entryRow(c,x,y,{edit=true}={}){
 const {p,t}=c,old=entryOf(x,y);if(!mayEnter(p,x))return null;
 if(!old){if(!edit)return null;const b=button(p,t('Schlüssel und Zugang eintragen','Add Key and Access'),()=>entryWindow(p,t,x,y),'trip-quiet');b.dataset.tripOpen='entry'+y.id;return b}
 const n=el(p,'div',null,'trip-entry'),copy=el(p,'div',null,'trip-entry-copy'),key=x.id+' '+y.id,mark=el(p,'span',null,'trip-entry-mark');mark.innerHTML=menuIcon('key');copy.append(old.where?own(el(p,'strong',old.where)):el(p,'strong',t('Zugangscode','Access Code')));n.append(mark,copy);
 if(old.code){
  const out=own(el(p,'output','••••','trip-entry-code')),b=button(p,'',()=>shown.get(p)?.key===key?cover(p):uncover(p,x,y,key),'trip-quiet'),name=y.stay||y.place||x.title;out.setAttribute('aria-live','polite');b.dataset.tripReveal=y.id;n.dataset.tripCode=key;
  n.cover=()=>{out.textContent='••••';label(out,t('Code verdeckt','Code covered'));b.textContent=t('Code zeigen','Show Code');label(b,t('Code zeigen','Show Code')+': '+name)};n.uncover=code=>{out.textContent=code;out.removeAttribute('aria-label');b.textContent=t('Verdecken','Cover');label(b,t('Verdecken','Cover')+': '+name)};
  copy.append(out);n.append(b);const s=shown.get(p);s?.key===key&&valid(p,s)?n.uncover(s.code):n.cover();
 }
 if(edit){const b=button(p,t('Ändern','Change'),()=>entryWindow(p,t,x,y),'trip-quiet');b.dataset.tripOpen='entry'+y.id;label(b,t('Schlüssel und Zugang ändern','Change Key and Access'));n.append(b)}
 return n;
}
