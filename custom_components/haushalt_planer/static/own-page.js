// A page of its own with data of its own, for example the cycle diary or personal to-do lists.
// Registers the page in the navigation, guards unsaved input and draws it after the panel.
export const scopeOf=p=>JSON.stringify([p.hass?.user?.id||'',p.accessEpoch||0,p.accessSession||'']);

// Right after the phone wakes up, Home Assistant is often not connected yet. A read that fails for that
// reason alone is nothing a person did wrong: the page keeps what it has and asks again by itself.
const online=p=>p.platformClient?.isOnline?.()!==false,PATIENCE=8000;
export const readDue=(p,r,ttl,force)=>force||(r.offline?online(p):Date.now()-r.at>=ttl);
export function readDone(r){const back=!!(r.offline||r.error);clearTimeout(r.healing);r.offline=0;return back}
/** True when the connection is missing or broke while asking (3 in Home Assistant). again(): read once more. show(): it takes longer, say so. */
export function readLost(p,r,e,again,show){
 r.at=Date.now();if(e?.code!=='offline'&&e?.code!==3){r.offline=0;return false}
 // The time the phone slept or showed something else does not count as waiting.
 const awake=()=>{const now=Date.now();if(!r.offline||!r.told&&(p.ownerDocument.hidden||now-r.seen>5000))r.offline=now;r.seen=now};
 if(!r.offline)r.told=false;awake();clearTimeout(r.healing);
 const look=()=>{if(p.isConnected===false||!r.offline)return;awake();if(online(p)&&!p.ownerDocument.hidden){again();return}if(!r.told&&Date.now()-r.offline>=PATIENCE){r.told=true;show()}r.healing=setTimeout(look,1500)};
 r.healing=setTimeout(look,1500);return true;
}
export const offlineText=(r,t)=>r.offline&&Date.now()-r.offline>=PATIENCE?t('Keine Verbindung zu Home Assistant. Du siehst den letzten Stand.','No connection to Home Assistant. You see the last known state.'):'';
export function offlineNote(p,r,t){const text=offlineText(r,t);if(!text||p.error===text)return [];const n=p.ownerDocument.createElement('p');n.className='care-note offline-note';n.textContent=text;n.setAttribute('role','status');return [n]}

export function clearPage(main){for(const node of [...main.children])if(!node.matches('nav,aside,.workspace-sidebar,.device-tools,.device-settings,.notice,.error,.error-actionable,style'))node.remove()}

/** id: route. pref: preference that switches the area on. group/before: place in the navigation.
 *  render(panel,main): draws the page. place(panel): which part of the page is open, so that a redraw keeps the scroll position.
 *  editing(panel): unsaved input. leave(panel): page or access is gone. */
export function installOwnPage(Panel,lang,{id,pref,label,setting,group,render,place,editing,leave,watch}){
 const t=(de,en)=>lang==='de'?de:en,on=p=>p.data?.preferences?.[pref]===true&&!p.demoActive&&!p.data?.access?.restricted;
 const groups=Panel.prototype.navigationGroups,click=Panel.prototype.click,original=Panel.prototype.render,active=Panel.prototype.hasActiveEditor,target=Panel.prototype.editorNavigationTarget;
 Panel.prototype[id+'Settings']=function(){return `<label class="checkline"><input type="checkbox" data-pref="${pref}" ${this.draft?.preferences?.[pref]===true?'checked':''}> ${t(...setting)}</label>`};
 // The settings list shows every page that is installed here, so a new one cannot be forgotten.
 Panel.prototype.ownModules=[...new Set([...(Panel.prototype.ownModules||[]),id+'Settings'])];
 Panel.prototype.navigationGroups=function(){const g=groups.call(this);if(on(this)){const home=group.map(k=>g.find(x=>x[0]===k)).find(Boolean)||g[0];if(home&&!g.some(x=>x[3].some(y=>y[0]===id)))home[3].push([id,t(...label)])}return g};
 if(target)Panel.prototype.editorNavigationTarget=function(a){return a===id?a:target.call(this,a)};
 Panel.prototype.hasActiveEditor=function(...args){return this.tab===id&&editing(this)||active.apply(this,args)};
 Panel.prototype.click=async function(e){
  const a=e.composedPath?.().find(x=>x?.matches?.('[data-action]'))?.dataset.action;if(a!==id)return click.call(this,e);
  if(!on(this)||this.activeDialog||this.busy||this.tab===id)return;
  if(this.hasActiveEditor()&&!['settings','locked'].includes(this.tab)){this.editorNotice?.();return}
  if(this.settingsDirty?.()&&!await this.confirmDialog(t('Ungespeicherte Änderungen verwerfen?','Discard unsaved changes?')))return;
  if(['family','finance'].includes(this.tab))this.privateClear?.();this.draft=null;this.tab=id;this.render();
 };
 Panel.prototype.render=function(...args){
  if(!on(this)||this.tab!==id){leave(this,on(this));if(this.pagePlace?.startsWith(id+'|'))this.pagePlace=''}
  const out=original.apply(this,args);
  if(this.tab===id&&!on(this)){this.tab='dashboard';return original.apply(this,args)}
  if(this.activeDialog)return out;
  if(this.tab===id){const main=this.shadowRoot?.querySelector('main');if(main)try{clearPage(main);render(this,t,main);this.pagePlace=id+'|'+(place?.(this)||'')}catch(err){console.warn('Alltagshub '+id,err)}}
  watch?.(this);return out;
 };
 return on;
}
