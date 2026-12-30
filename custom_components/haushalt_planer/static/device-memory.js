// Some browsers throw away what a page remembered, Safari after about a week without a visit. The look of this
// device is therefore also kept in the account of the signed-in person in Home Assistant and comes back by itself.
// Only display choices are kept: no household data, no sign-in, no key of a paired device.
const OWN=['device','calendars','family-calendars','first-steps','insights','kids','mobile','reminder-popups','setup-later','shopping-view','sidebar','star','today-cards','tour','year-review'],SHARED=['alltagshub:look:v1','alltagshub:timetable-view'];
const EVERY=5000,LIMIT=20000,WAIT=1500;
const marker=user=>'alltagshub:saved:v1:'+user;
/** Is this one of the entries that belong to this person on this device? */
export function belongs(key,user){
 if(SHARED.includes(key))return true;const name=/^alltagshub:([a-z-]+):v1:(?:\d{4}:)?(.+)$/.exec(key);
 return !!name&&OWN.includes(name[1])&&(name[2]===user||name[2]===encodeURIComponent(user));
}
/** The same phone gives the same name after its memory was cleared. */
export function deviceName(win){
 const n=win.navigator||{},agent=n.userAgent||'',touch=n.maxTouchPoints>1,kind=/iPhone/.test(agent)?'iphone':/iPad/.test(agent)||/Macintosh/.test(agent)&&touch?'ipad':/Android/.test(agent)?'android':/Macintosh/.test(agent)?'mac':/Windows/.test(agent)?'windows':'other';
 const size=[win.screen?.width||0,win.screen?.height||0].map(Math.round).sort((a,b)=>a-b).join('x');
 return `alltagshub_${kind}${/Home ?Assistant/i.test(agent)?'_app':''}_${size}`;
}
export function snapshot(store,user){
 const found={};for(let i=0;i<store.length;i++){const key=store.key(i);if(belongs(key,user)){const value=store.getItem(key);if(typeof value==='string'&&value.length<=LIMIT)found[key]=value}}
 return Object.fromEntries(Object.entries(found).sort(([a],[b])=>a<b?-1:1));
}
// Short sign for "already saved like this".
const sign=text=>{let h=5381;for(let i=0;i<text.length;i++)h=(h*33^text.charCodeAt(i))>>>0;return text.length+'.'+h.toString(36)};
export class DeviceMemory{
 constructor(win=globalThis.window){this.win=win;this.last=0;this.busy=false;this.asked=new Map()}
 store(){try{return this.win?.localStorage||null}catch{return null}}
 /** Nothing is waited for on a device that still knows its own settings. Small entries come back by themselves and say nothing. */
 needed(hass){const user=hass?.user?.id,store=this.store();if(!user||!store||typeof hass.callWS!=='function'||this.asked.get(user)==='done')return false;try{return store.getItem(marker(user))===null&&!Object.keys(snapshot(store,user)).some(key=>key.startsWith('alltagshub:device:'))}catch{return false}}
 restore(hass){
  const user=hass.user.id,known=this.asked.get(user);if(known&&known!=='done')return known;
  const read=Promise.resolve().then(()=>hass.callWS({type:'frontend/get_user_data',key:deviceName(this.win)})).then(result=>{
   if(this.asked.get(user)==='done')return;const store=this.store(),kept=result?.value?.settings;
   if(kept&&typeof kept==='object')for(const [key,value] of Object.entries(kept))if(belongs(key,user)&&typeof value==='string'&&value.length<=LIMIT&&store.getItem(key)===null)store.setItem(key,value);
   store.setItem(marker(user),sign(JSON.stringify(snapshot(store,user))));
  }).catch(()=>{});
  // A slow connection must not hold up the start.
  const wait=Promise.race([read,new Promise(done=>this.win.setTimeout(done,WAIT))]).then(()=>{this.asked.set(user,'done')});
  this.asked.set(user,wait);return wait;
 }
 /** Called often. Looks at most every few seconds and writes only when something changed. */
 keep(hass,now=Date.now()){
  if(this.busy||now-this.last<EVERY)return null;const user=hass?.user?.id,store=this.store();if(!user||!store||typeof hass.callWS!=='function')return null;this.last=now;
  let settings,mark;try{settings=snapshot(store,user);mark=sign(JSON.stringify(settings));if(store.getItem(marker(user))===mark||!Object.keys(settings).length)return null}catch{return null}
  this.busy=true;
  return Promise.resolve().then(()=>hass.callWS({type:'frontend/set_user_data',key:deviceName(this.win),value:{version:1,settings}})).then(()=>{store.setItem(marker(user),mark)}).catch(()=>{this.last=now+60000}).finally(()=>{this.busy=false});
 }
}
