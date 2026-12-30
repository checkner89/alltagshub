// Which shopping page this device shows: the usual one, or the compact view with everything in small windows (0.93).
// The compact view is a page of its own to load, so whoever stays with the usual page never waits for it.
const PAGE=again=>import('./shopping-compact.js?v=0.93.0-beta.7'+again);
let ready=null,coming=null,failed=0;
const load=()=>coming??=PAGE(failed?'&again='+failed:'').then(m=>ready=m).catch(e=>{coming=null;failed++;throw e});
const nameOf=p=>'alltagshub:shopping-view:v1:'+(p.hass?.user?.id||'');
export function compactOn(p){try{return p.ownerDocument.defaultView.localStorage.getItem(nameOf(p))==='compact'}catch{return false}}
/** A list in a hurry needs no grouping by store. The compact view always shows one card per store. */
export const byStore=(p,open)=>open.some(x=>x.supermarket)||compactOn(p)&&open.length>0;
export function setCompact(p,on){
 const store=p.ownerDocument.defaultView.localStorage;try{if(on)store.setItem(nameOf(p),'compact');else store.removeItem(nameOf(p))}catch{}
}
const plain=p=>!!p.data&&!p.wallMode&&!p.demoActive&&!p.accessGate&&!p.wizard&&!p.data.access?.restricted&&p.data.preferences?.shopping_enabled!==false;
const waiting=p=>(p.data?.shopping_waiting||[]).length>0;
const compactHere=p=>compactOn(p)&&!p.shoppingDraft?.id&&!p.kitchenProductDraft;
export function installShoppingView(Panel,lang){
 const t=(de,en)=>lang==='de'?de:en,render=Panel.prototype.render,click=Panel.prototype.click;
 const swap=(p,on)=>{
  if(p.busy||p.activeDialog)return;
  if(p.shoppingDraft?.id||p.kitchenProductDraft){p.error=t('Speichere oder verwirf zuerst deine Eingabe.','Save or discard your entry first.');p.render();return}
  setCompact(p,on);p.render();p.shadowRoot.querySelector('main .page-more>summary')?.focus({preventScroll:true});
 };
 Panel.prototype.click=async function(e){
  const hit=e.composedPath?.().find(x=>x?.matches?.('[data-action]'));
  if(this.tab==='shopping'&&ready&&plain(this)&&ready.clicked(this,t,hit,compactHere(this)))return;
  return click.call(this,e);
 };
 Panel.prototype.render=function(...args){
  const keep=this.tab==='shopping'&&ready?ready.holdFocus(this):null,out=render.apply(this,args);
  if(this.activeDialog||!plain(this))return out;
  const main=this.shadowRoot?.querySelector('main');if(!main)return out;
  if(this.tab==='settings'){choice(this,t,main);return out}
  if(this.tab!=='shopping'){if(compactOn(this)&&!ready)load().catch(()=>{});return out}
  if(main.querySelector('.studio-toolbar[data-studio-editing="true"]'))return out;
  const compact=compactHere(this),menu=main.querySelector('.page-more .row-more-list');
  if(menu){const b=this.ownerDocument.createElement('button');b.type='button';b.dataset.menuIcon='list';b.dataset.shoppingView=compact?'classic':'compact';b.textContent=compact?t('Klassische Ansicht','Classic View'):t('Kompakte Ansicht','Compact View');b.onclick=()=>swap(this,!compact);menu.append(b)}
  if(!compact&&!waiting(this))return out;
  if(ready){try{ready.arrange(this,t,main,{compact,classic:()=>swap(this,false)});keep?.()}catch(err){console.warn('Alltagshub compact shopping',err)}return out}
  // Nothing jumps: the page waits a moment for its layout and shows itself in any case.
  if(compact)main.classList.add('cs-wait');
  load().then(()=>{if(this.tab==='shopping'&&this.isConnected!==false&&!this.activeDialog)this.renderInPlace()},()=>main.classList.remove('cs-wait'));
  return out;
 };
}
/** The same choice in the settings, next to everything else about shopping. */
function choice(p,t,main){
 const box=main.querySelector('.store-management');if(!box||main.querySelector('.shopping-view-choice'))return;
 const doc=p.ownerDocument,line=doc.createElement('div'),label=doc.createElement('label'),input=doc.createElement('input'),name=doc.createElement('span'),note=doc.createElement('small');
 line.className='shopping-view-choice';label.className='checkline setting-switch';input.type='checkbox';input.setAttribute('role','switch');input.dataset.shoppingViewSwitch='';input.checked=compactOn(p);
 name.textContent=t('Kompakte Einkaufsliste','Compact Shopping List');note.textContent=t('Kleine Zeilen, Filter und Fenster statt langer Abschnitte. Gilt nur für dieses Gerät und sofort.','Small rows, filters and windows instead of long sections. Applies to this device only, right away.');
 for(const type of ['input','change'])input.addEventListener(type,e=>e.stopPropagation());
 input.addEventListener('change',()=>{setCompact(p,input.checked);if(input.checked&&!ready)load().catch(()=>{})});
 label.append(input,name);line.append(label,note);box.prepend(line);
}
