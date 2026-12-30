// The frame every page of living together uses: head with one plus button, chips for its parts, forms with one draft,
// and the pieces several of them need (faces, amounts, copy buttons, who is it for).
import {el,button} from './wall-widgets.js?v=0.93.0-beta.7';
import {serverMessage} from './server-messages.js?v=0.93.0-beta.7';
import {paintAvatar,TONES} from './person-photo.js?v=0.93.0-beta.7';
import {currencySign,withoutSign} from './money.js?v=0.93.0-beta.7';
import {loadDictionary,uiLanguage} from './i18n.js?v=0.93.0-beta.7';
import {scopeOf} from './own-page.js?v=0.93.0-beta.7';
import {fields,foot,icon,problem,section} from './page-kit.js?v=0.93.0-beta.7';
import {flatSend,label,own,people} from './flat-cards.js?v=0.93.0-beta.7';

export const admin=p=>!!p.hass?.user?.is_admin||p.data?.access?.role==='admin';
export const me=p=>p.data?.self_person||'';
/** "24", "24,5" or "1.234,50 €" as cents. Null when it is not an amount. */
export function readMoney(text){
 let s=withoutSign(text).replace(/\s/g,'');if(!s)return 0;const last=Math.max(s.lastIndexOf(','),s.lastIndexOf('.')),tail=last<0?'':s.slice(last+1);
 s=last>=0&&tail.length<=2?s.slice(0,last).replace(/[.,]/g,'')+'.'+tail:s.replace(/[.,]/g,'');return /^\d{1,7}(\.\d{0,2})?$/.test(s)?Math.round(Number(s)*100):null;
}
export const typedMoney=(p,cents)=>cents?new Intl.NumberFormat(uiLanguage(p.hass),{minimumFractionDigits:cents%100?2:0,maximumFractionDigits:2,useGrouping:false}).format(cents/100):'';
export const moneyLabel=(t,text)=>text+' ('+currencySign()+')';
export function face(p,id){
 const all=p.data?.people||[],x=all.find(y=>y.id===id),name=x?.name||p.data?.kitty?.former?.[id]||'?',tone=TONES[Math.max(0,all.indexOf(x))%TONES.length],n=own(el(p,'span',name.trim().charAt(0).toUpperCase(),'person-face'));
 n.setAttribute('aria-hidden','true');n.style.setProperty('--wall-soft',tone[0]);n.style.setProperty('--wall-tone',tone[1]);if(x)paintAvatar(p,n,x);return n;
}
export const personOptions=p=>people(p).map(x=>[x.id,x.name]);
export function copyButton(p,t,text,name=t('Kopieren','Copy Text')){
 const b=button(p,name,async()=>{try{await p.ownerDocument.defaultView.navigator.clipboard.writeText(text);b.textContent=t('Kopiert','Copied')}catch{b.textContent=t('Bitte von Hand kopieren','Please copy by hand')}});return b;
}
export const link=(p,text,href)=>{const a=own(el(p,'a',text));a.href=href;if(!/^(tel|mailto):/.test(href)){a.target='_blank';a.rel='noopener noreferrer'}return a};
export const menu=(p,name,ic,run)=>icon(button(p,name,run),ic);
export const removeButton=(p,name,run)=>{const b=icon(button(p,name,run,'danger'),'delete');b.dataset.flatDelete='';return b};

/** id: route. parts: [[key,[de,en]]…]. head(p,t,r): {add:[name,run],more:[buttons]}. forms: {screen:(ctx,view)=>…}. */
export function flatPage({id,title,parts=[],head,views,forms,fresh=()=>({})}){
 const records=new WeakMap(),view=id+'-view';
 const record=p=>{let r=records.get(p);if(!r||r.scope!==scopeOf(p))records.set(p,r={scope:scopeOf(p),part:parts[0]?.[0]||'',screen:'',form:null,dirty:false,error:'',open:new Set(),...fresh(p)});return r};
 const close=r=>()=>{r.screen='';r.form=null;r.dirty=false;r.error=''};
 const context=(p,t)=>{
  const r=record(p);return {p,t,r,view,
   show:(screen,form={})=>{Object.assign(r,{screen,form,dirty:false,error:''});p.error='';p.notice='';p.render();p.shadowRoot.querySelector('.'+view+' .care-editor h2')?.scrollIntoView?.({block:'nearest'})},
   fail:text=>{r.error=text;p.render()},done:close(r),
   send:(payload,notice='',after=null)=>flatSend(p,t,payload,{notice,r,after:()=>{if(r.form)close(r)();after?.()}}),
   kit:()=>fields(p,r,r.form,view),
   /** Title, content, then the buttons. The problem of the last try stands right above them. */
   editor(name,rows,save,{saveName=t('Speichern','Save'),remove=null}={}){
    const box=el(p,'section',null,'care-editor'),back=async()=>{if(r.dirty&&!await p.confirmDialog(t('Ungespeicherte Änderungen verwerfen?','Discard unsaved changes?')))return;close(r)();p.render()};
    box.append(el(p,'h2',name),...rows.flat().filter(Boolean),...problem(p,r.error),foot(p,button(p,t('Abbrechen','Cancel'),back),button(p,saveName,save,'active'),remove));return box;
   }};
 };
 function render(p,t,main){
  const c=context(p,t),{r}=c,box=el(p,'div',null,'care-view flat-view '+view),intro=el(p,'div',null,'pageintro'),actions=el(p,'div',null,'head'),copy=el(p,'div');copy.append(el(p,'h2',t(...title)),el(p,'p',''));intro.append(copy,actions);box.append(intro);main.append(box);
  if(p.flatStart!==undefined){const start=p.flatStart;delete p.flatStart;if(!r.dirty){const f=forms['start_'+start];if(f){const x=f(c);if(x)Object.assign(r,{screen:x[0],form:x[1],dirty:false,error:''})}}}
  if(r.screen&&forms[r.screen]){box.append(...[forms[r.screen](c)].flat().filter(Boolean));return}
  r.screen='';const h=head(c);
  if(h.add){const b=button(p,h.add[0],h.add[1],'active');b.dataset.flatAdd=id;actions.append(b)}
  for(const b of (h.more||[]).filter(Boolean)){b.dataset.pageMore='';actions.append(b)}
  if(!h.empty&&parts.length>1){
   const seg=el(p,'div',null,'segmented flat-parts');seg.setAttribute('role','group');label(seg,t('Ansicht','View'));
   for(const [key,name] of parts){const b=button(p,t(...name),()=>{r.part=key;p.render()});b.dataset.flatPart=key;b.setAttribute('aria-pressed',String(r.part===key));b.classList.toggle('active',r.part===key);seg.append(b)}box.append(seg);
  }
  if(h.empty){box.append(h.empty);return}
  (views[r.part]||Object.values(views)[0])(c,box);
 }
 return {render,record,place:p=>{const r=records.get(p);return r?r.part+r.screen:''},editing:p=>!!records.get(p)?.dirty,
  leave:(p,allowed)=>{const r=records.get(p);if(!r)return;if(!allowed||r.scope!==scopeOf(p)){records.delete(p);return}close(r)();if('secret' in r)r.secret=null}};
}
export function emptyBox(p,title,text,...buttons){const n=el(p,'section',null,'care-empty');n.append(el(p,'h2',title),el(p,'p',text),foot(p,...buttons));return n}
/** Reads something that is not part of the household snapshot, for example an older month. */
export async function ask(p,t,payload){try{return await p.request('home',payload)}catch(e){p.error=serverMessage(p,e);p.render();return null}}
/** The words in the language of the page, for a window of its own that the translator does not reach. */
export async function speech(p,t){const words=await loadDictionary(uiLanguage(p.hass)).catch(()=>null);return (de,en)=>{const v=t(de,en);return words?.translate(v)??v}}
export {section};
