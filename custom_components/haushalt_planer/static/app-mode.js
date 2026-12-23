// Inside the Alltagshub app the panel is the whole app: no way out to Home Assistant's interface,
// but a way to the few settings that belong to the app itself. In the browser nothing changes.
import {navIconSvg} from './design-system.js?v=0.90.0';
export function installAppMode(Panel,locale){
 const text=locale==='de'?'App-Einstellungen':'App settings',render=Panel.prototype.render;
 Panel.prototype.render=function(...args){
  const result=render.apply(this,args),app=this.hass?.alltagshubApp,root=this.shadowRoot;
  this.toggleAttribute?.('data-app',!!app);
  if(!app||!root)return result;
  const entry=()=>{
   const b=this.ownerDocument.createElement('button');b.type='button';b.dataset.appSettings='true';b.dataset.menuIcon='settings';b.append(this.ownerDocument.createTextNode(text));
   b.addEventListener('click',e=>{e.stopPropagation();app.settings()});return b;
  };
  const add=(place,button)=>{if(place&&!place.querySelector('[data-app-settings]'))place.append(button)};
  const menu=root.querySelector('.header-more-menu'),device=menu?.querySelector('[data-device-settings]');
  if(device&&!menu.querySelector('[data-app-settings]'))device.after(entry());else add(menu,entry());
  const sheet=root.querySelector('.mobile-more-scroll');
  if(sheet){
   const group=this.ownerDocument.createElement('div'),title=this.ownerDocument.createElement('h3'),list=this.ownerDocument.createElement('div'),b=entry();
   group.className='mobile-more-group';title.textContent='App';list.className='mobile-more-list';b.prepend(navIconSvg(this.ownerDocument,'edit-general'));list.append(b);group.append(title,list);add(sheet,group);
  }
  // Locked screens and child dashboards have no menu. Without this nobody could sign out there.
  if(!root.querySelector('.header-more-menu')&&this.getAttribute('data-device-mode')!=='kiosk'&&!root.querySelector('dialog[open]')){
   const foot=this.ownerDocument.createElement('div'),b=entry();foot.className='app-settings-foot';b.className='secondary';foot.append(b);
   add(root.querySelector('main')||root,foot);
  }
  return result;
 };
}
