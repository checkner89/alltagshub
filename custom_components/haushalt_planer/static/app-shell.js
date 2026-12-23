// Start page of the Alltagshub app: only Alltagshub, without Home Assistant's own interface around it.
// The app supplies the session through its bridge. Without the app this page does nothing.
import {AppConnection,applyStates} from './app-connection.js?v=0.90.0';
import {allowedAndroidView} from './android-route.js?v=0.90.0';
import {askEarly,earlyAnswers,watchVersion} from './early-data.js?v=0.90.0';
// Not awaited: the connection is made while the interface is still on its way.
const panel=import('./panel.js?v=0.90.0');panel.catch(()=>{});
const win=window,doc=document,app=win.alltagshubApp;
const german=String(win.navigator.language).startsWith('de'),notice=doc.getElementById('notice');
const say=(de,en)=>{notice.textContent=german?de:en;notice.hidden=false};
const post=message=>app.postMessage(JSON.stringify(message));
const done=new URLSearchParams(win.location.search).get('done');
if(!app){
 // The bank opens its answer in the browser. Everything else belongs into the app.
 if(done==='linked')say('Bankkonto verbunden. Du kannst zurück zur Alltagshub App wechseln.','Bank account connected. You can switch back to the Alltagshub app.');
 else if(done)say('Die Verbindung zur Bank hat nicht geklappt. Bitte versuche es in der Alltagshub App noch einmal.','Connecting to the bank did not work. Please try again in the Alltagshub app.');
 else say('Diese Seite gehört zur Alltagshub App.','This page belongs to the Alltagshub app.');
}else start();

function start(){
 let waiting=null;
 // Answers and requests of the app. Only this page on the household's own server gets them.
 app.onmessage=event=>{
  let message;try{message=JSON.parse(event.data)}catch{return}
  if(message?.type==='token'){const answer=waiting;waiting=null;answer?.(typeof message.value==='string'?message.value:null)}
  else if(message?.type==='back')back();
  else if(message?.type==='view')go(message.view);
 };
 const token=force=>new Promise(resolve=>{waiting?.(null);waiting=resolve;post({type:'token',force:!!force})});
 const connection=new AppConnection({url:win.location.origin.replace(/^http/,'ws')+'/api/websocket',token});
 const dark=win.matchMedia('(prefers-color-scheme:dark)');
 const hass={states:{},services:{},devices:{},entities:{},panels:{},config:{},user:null,language:win.navigator.language,locale:{language:win.navigator.language},connection,
  callWS:message=>connection.sendMessagePromise(message),hassUrl:(path='')=>new URL(path,win.location.origin).href,
  alltagshubApp:Object.freeze({settings:()=>post({type:'settings'}),open:url=>post({type:'open',url})})};
 let timer=null,host=null,loaded=false;
 const update=()=>{
  if(!loaded)return;
  const added=!host;host??=doc.createElement('haushalt-planer-panel-v049');
  host.hass={...hass,themes:{darkMode:dark.matches}};
  if(added)doc.body.append(host);
 };
 // Sensors can change many times a second. The panel hears about it a few times at most.
 const soon=()=>{timer??=win.setTimeout(()=>{timer=null;update()},300)};
 const optional=request=>hass.callWS(request).catch(()=>null);
 const load=async()=>{
  const [user,config,language]=await Promise.all([hass.callWS({type:'auth/current_user'}),hass.callWS({type:'get_config'}),
   optional({type:'frontend/get_user_data',key:'language'})]);
  hass.user=user;hass.config=config;
  const chosen=language?.value?.language||win.navigator.language;
  hass.language=chosen;hass.locale={...language?.value,language:chosen};doc.documentElement.lang=chosen;
 };
 // Long lists that only some areas need. They must not hold up the first page.
 const rest=async()=>{
  const [services,devices,entities]=await Promise.all([optional({type:'get_services'}),optional({type:'config/device_registry/list'}),optional({type:'config/entity_registry/list_for_display'})]);
  if(services)hass.services=services;
  if(devices)hass.devices=Object.fromEntries(devices.map(x=>[x.id,x]));
  if(entities)hass.entities=Object.fromEntries((entities.entities||[]).map(x=>[x.ei,{entity_id:x.ei,device_id:x.di,area_id:x.ai,hidden:!!x.hb}]));
  update();
 };
 let fresh=true,states=null;
 // The states belong to the first page as well. The subscription outlives a break of the connection.
 const listen=()=>states??=new Promise((yes,no)=>{connection.subscribeMessage(event=>{hass.states=applyStates(fresh?{}:hass.states,event);fresh=false;yes();soon()},{type:'subscribe_entities'}).catch(error=>{states=null;no(error)})});
 connection.addEventListener('ready',()=>{
  // Everything is asked for at once instead of one after the other.
  const all=[load(),listen(),panel];
  if(!loaded)askEarly(connection);
  void rest();
  // Drawing once with the household is faster than drawing an empty page first. A slow answer does not hold up the page.
  if(!loaded)all.push(earlyAnswers(connection,1500));
  Promise.all(all).then(()=>{loaded=true;update()}).catch(()=>void connection.check());
 });
 watchVersion(connection,'0.90.0',german?'de':'en');
 // After a break the server sends every state again. What it no longer knows must not stay.
 connection.addEventListener('disconnected',()=>{fresh=true;soon()});
 dark.addEventListener('change',update);
 win.addEventListener('online',()=>void connection.check(4000));
 doc.addEventListener('visibilitychange',()=>{if(!doc.hidden)void connection.check(4000)});

 // Ready means that Alltagshub is on the screen, not only that the page has loaded.
 let told=false,colour='';
 const look=()=>{
  const panel=host?.innerPanel,root=panel?.shadowRoot;
  if(!told&&root?.querySelector('main,.access-gate,h1,h2')&&(panel.data||panel.accessGate||panel.error)){told=true;notice.hidden=true;post({type:'ready'})}
  const top=root?.querySelector('header')||panel;
  const now=top?/^rgb\((\d+), (\d+), (\d+)\)$/.exec(win.getComputedStyle(top).backgroundColor):null;
  if(now&&now[0]!==colour){colour=now[0];post({type:'colour',rgb:now.slice(1).map(Number)})}
  win.setTimeout(look,told?1500:200);
 };
 look();

 // A widget or shortcut leads to an area. Unsaved input always wins, the same way as for a tap.
 const go=view=>{const panel=host?.innerPanel;if(panel&&allowedAndroidView(panel,view))panel.shadowRoot.querySelector('nav.group-nav [data-action="'+view+'"]')?.click()};
 // The back gesture closes what is open, then leads home. The app hears about it when nothing is left.
 const back=()=>{
  const panel=host?.innerPanel,root=panel?.shadowRoot;
  if(!root)return post({type:'back'});
  if(panel.activeDialog){if(panel.activeDialog.finish)panel.activeDialog.finish(null);else root.querySelector('dialog[open] [data-dialog-cancel]')?.click();return}
  const sheet=root.querySelector('[data-mobile-close]');if(sheet)return sheet.click();
  const menu=root.querySelector('header details[open],nav details[open]');if(menu){menu.open=false;return}
  const home=root.querySelector('nav.group-nav [data-action="dashboard"]');
  if(home&&panel.tab!=='dashboard'&&!home.disabled)return home.click();
  post({type:'back'});
 };
 void connection.open();
}
