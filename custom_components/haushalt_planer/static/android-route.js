// Optional Android start route. This is navigation, never an authorization grant.
export const ANDROID_VIEWS=Object.freeze(['dashboard','week','my-tasks','search','family','shopping','pantry','recipes','meals','catalog','projects','maintenance','finance','challenges','rewards','stats','people-view','edit-ai','edit-general']);
const key='alltagshub_view';
export function androidView(href){
 try{
  const url=new URL(href);
  if(!['/haushalt_planer','/haushalt_planer/'].includes(url.pathname))return null;
  const values=url.searchParams.getAll(key);
  return values.length===1&&ANDROID_VIEWS.includes(values[0])?values[0]:null;
 }catch{return null}
}
export function allowedAndroidView(panel,view){
 if(!ANDROID_VIEWS.includes(view)||!panel.isConnected||!panel.hass?.user?.id||!panel.data?.access||panel.data.access.restricted||panel.accessGate||panel.accessAdmin||panel.accessPersonal||panel.platformPanel||panel.busy||panel.error||panel.wizard||panel.demoActive||panel.activeDialog||panel.hasActiveEditor()||panel.settingsDirty())return false;
 return panel.navigationGroups().some(group=>group[3].some(([action])=>action===view));
}
export function consumeAndroidRoute(panel){
 const win=panel.ownerDocument?.defaultView;
 if(!win||!panel.data?.access||panel.busy||panel.error)return false;
 try{
  const url=new URL(win.location.href);
  if(!['/haushalt_planer','/haushalt_planer/'].includes(url.pathname)||!url.searchParams.has(key))return false;
  const view=androidView(url.href);
  // Remove only our parameter, even when denied; never repeat on refresh or later unlock.
  url.searchParams.delete(key);
  win.history.replaceState(win.history.state,'',url.pathname+url.search+url.hash);
  if(!allowedAndroidView(panel,view))return false;
  const button=panel.shadowRoot?.querySelector('nav.group-nav [data-action="'+view+'"]');
  if(!button)return false;
  button.click();
  return true;
 }catch{return false}
}
