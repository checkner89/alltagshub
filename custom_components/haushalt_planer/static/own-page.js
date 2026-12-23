// A page of its own with data of its own, for example the cycle diary or personal to-do lists.
// Registers the page in the navigation, guards unsaved input and draws it after the panel.
export const scopeOf=p=>JSON.stringify([p.hass?.user?.id||'',p.accessEpoch||0,p.accessSession||'']);

export function clearPage(main){for(const node of [...main.children])if(!node.matches('nav,aside,.workspace-sidebar,.device-tools,.device-settings,.notice,.error,style'))node.remove()}

/** id: route. pref: preference that switches the area on. group/before: place in the navigation.
 *  render(panel,main): draws the page. editing(panel): unsaved input. leave(panel): page or access is gone. */
export function installOwnPage(Panel,lang,{id,pref,label,setting,group,render,editing,leave,watch}){
 const t=(de,en)=>lang==='de'?de:en,on=p=>p.data?.preferences?.[pref]===true&&!p.demoActive&&!p.data?.access?.restricted;
 const groups=Panel.prototype.navigationGroups,click=Panel.prototype.click,original=Panel.prototype.render,active=Panel.prototype.hasActiveEditor,target=Panel.prototype.editorNavigationTarget;
 Panel.prototype[id+'Settings']=function(){return `<label class="checkline"><input type="checkbox" data-pref="${pref}" ${this.draft?.preferences?.[pref]===true?'checked':''}> ${t(...setting)}</label>`};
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
  if(!on(this)||this.tab!==id)leave(this,on(this));
  const out=original.apply(this,args);
  if(this.tab===id&&!on(this)){this.tab='dashboard';return original.apply(this,args)}
  if(this.activeDialog)return out;
  if(this.tab===id){const main=this.shadowRoot?.querySelector('main');if(main)try{clearPage(main);render(this,t,main)}catch(err){console.warn('Alltagshub '+id,err)}}
  watch?.(this);return out;
 };
 return on;
}
