// Background of the wall display: the theme, a calm surface, a drawn scene or an own picture.
// Pictures are stored in Home Assistant and read through the same signed-in connection as
// everything else. The settings only name the picture, so they stay small.
import {el,button} from './wall-widgets.js?v=0.92.1-beta.2';
import {WALL_SCENES,sceneName,sceneUrl} from './wall-scenes.js?v=0.92.1-beta.2';

const REF=/^[0-9a-f]{64}$/,MAX_SIDE=2560,MAX_BASE64=3_300_000,RETRY=5*60*1000;
const caches=new WeakMap();

// A profile can have its own background. Without one it follows the default for all devices.
export function effectiveBackground(prefs,profile){
 const older=profile?.accessibility?.background;
 if(profile?.background?.mode)return profile.background;
 if(older&&older!=='theme')return {mode:older};
 if(prefs.wall_background?.mode)return prefs.wall_background;
 return {mode:prefs.wall_accessibility?.background||'theme'};
}

const toUrl=raw=>URL.createObjectURL(new Blob([Uint8Array.from(atob(raw),c=>c.charCodeAt(0))],{type:'image/jpeg'}));
// The picture stays in memory between redraws, so the display never flickers.
function picture(p,id,ready){
 if(!REF.test(id||''))return null;
 const user=p.hass?.user?.id||'';let cache=caches.get(p);
 if(!cache||cache.user!==user){if(cache)for(const x of cache.items.values())if(x.url)URL.revokeObjectURL(x.url);caches.set(p,cache={user,items:new Map()})}
 let item=cache.items.get(id);
 if(!item||item.failed&&Date.now()-item.failed>RETRY){
  if(!item&&cache.items.size>=4){const [old,value]=cache.items.entries().next().value;if(value.url)URL.revokeObjectURL(value.url);cache.items.delete(old)}
  item={};cache.items.set(id,item);
  Promise.resolve().then(()=>p.request('wall',{action:'background_read',id})).then(async r=>{
   const url=toUrl(r.image),image=el(p,'img');image.src=url;await image.decode?.();item.image=image;item.url=url;
  }).catch(()=>{item.failed=Date.now()}).finally(()=>{if(p.isConnected!==false&&caches.get(p)===cache)ready?.()});
 }
 return item;
}
export const isDark=p=>{const theme=p.getAttribute?.('data-theme');return theme?theme==='dark':!!p.ownerDocument?.defaultView?.matchMedia?.('(prefers-color-scheme: dark)')?.matches};
// Returns true while a picture is visible behind the cards.
export function decorateBackground(p,root,{background,plain,hidden,refresh}){
 const own=background.mode==='image',drawn=background.mode==='scene';root.dataset.wallBackground=own||drawn?'theme':background.mode;
 // A drawn scene shows nothing private, so it may stay on the lock screen.
 const item=plain?null:drawn?{url:sceneUrl(background.scene,isDark(p))}:own&&!hidden?picture(p,background.image,refresh):null;
 if(!item?.url)return false;
 root.dataset.wallPicture='true';root.style.setProperty('--wall-picture','url("'+item.url+'")');root.style.setProperty('--wall-picture-dim',Math.min(80,Math.max(0,Number(background.dim??(drawn?0:30))))+'%');
 return true;
}

// Any picture the browser can open becomes a JPEG that fits a large screen.
async function prepare(p,file){
 const url=URL.createObjectURL(file);
 try{
  const image=el(p,'img');await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=()=>reject({code:'image_invalid'});image.src=url});
  const w=image.naturalWidth,h=image.naturalHeight;if(!w||!h)throw {code:'image_invalid'};
  for(const [side,quality] of [[MAX_SIDE,.86],[MAX_SIDE,.72],[1920,.7]]){
   const scale=Math.min(1,side/Math.max(w,h)),canvas=el(p,'canvas');canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(h*scale));
   const ctx=canvas.getContext('2d',{alpha:false});if(!ctx)throw {code:'image_invalid'};
   ctx.fillStyle='#ffffff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);
   const data=canvas.toDataURL('image/jpeg',quality).split(',')[1];if(data&&data.length<=MAX_BASE64)return data;
  }
  throw {code:'image_too_large'};
 }finally{URL.revokeObjectURL(url)}
}

// Choice of background with the own pictures. `change` receives the new value,
// or null when a profile should follow the default again.
export function backgroundPicker(p,t,{value,fallback=null,change}){
 const box=el(p,'div',null,'wall-background-picker'),status=el(p,'p','','wall-background-status');status.setAttribute('role','status');
 let now=value?.mode?{...value}:null,items=null,busy=false;
 const messages=()=>({
  image_too_large:t('Das Bild ist zu groß. Bitte ein kleineres wählen.','The picture is too large. Please choose a smaller one.'),
  image_invalid:t('Das Bild kann nicht gelesen werden. Bitte JPEG, PNG oder WebP wählen.','The picture cannot be read. Please choose JPEG, PNG or WebP.'),
  images_full:t('Es sind höchstens 12 Bilder möglich. Bitte zuerst eines löschen.','You can keep up to 12 pictures. Please delete one first.'),
  image_in_use:t('Dieses Bild wird noch angezeigt. Wähle erst einen anderen Hintergrund und speichere.','This picture is still shown. Choose another background and save first.'),
  image_missing:t('Dieses Bild ist nicht mehr vorhanden.','This picture is no longer available.'),
  storage_full:t('Das Bild konnte nicht gespeichert werden. Prüfe den freien Speicherplatz.','The picture could not be saved. Check the free storage space.')
 });
 const say=text=>{status.textContent=text};
 const pick=next=>{now=next;change(next&&{...next});draw()};
 const run=async (payload,done)=>{
  if(busy)return;busy=true;draw();
  try{const r=await p.request('wall',{...payload,token:p.token||''});if(!box.isConnected)return;items=r.items||[];say('');done?.(r)}
  catch(e){if(box.isConnected)say(messages()[e?.code]||t('Das hat nicht geklappt. Bitte noch einmal versuchen.','That did not work. Please try again.'))}
  finally{busy=false;if(box.isConnected)draw()}
 };
 const modes=()=>[...(fallback?[['default',t('Wie Standard','Same as Default')]]:[]),['scene',t('Motiv von Alltagshub','Alltagshub scene')],['image',t('Eigenes Bild','Own Picture')],['theme',t('Aktuelles Theme','Current theme')],['calm',t('Dezente Fläche','Calm')],['gradient',t('Farbverlauf','Gradient')],['plain',t('Einfarbig','Plain')]];
 // How strongly the page colour covers a picture. Shared by scenes and own pictures.
 const soften=()=>{
  const start=now.dim??(now.mode==='scene'?0:30),label=el(p,'label',t('Bild abschwächen','Soften picture'),'settings-field'),range=el(p,'input'),amount=el(p,'small',start+' %');range.type='range';range.min='0';range.max='80';range.step='5';range.value=String(start);range.dataset.wallBackgroundDim='';
  range.addEventListener('input',e=>{e.stopPropagation();amount.textContent=range.value+' %'});range.addEventListener('change',e=>{e.stopPropagation();now={...now,dim:Number(range.value)};change({...now})});label.append(range,amount);return label;
 };
 const scenes=()=>{
  const wrap=el(p,'div',null,'wall-background-own'),grid=el(p,'div',null,'wall-background-grid');grid.setAttribute('role','group');grid.setAttribute('aria-label',t('Motive','Scenes'));
  for(const id of WALL_SCENES){
   const cell=el(p,'div',null,'wall-background-item'),choose=button(p,'',()=>pick({mode:'scene',scene:id,dim:now?.dim??0}),'wall-background-thumb'),image=el(p,'img'),name=sceneName(t,id);
   choose.setAttribute('aria-label',name);choose.setAttribute('aria-pressed',String(now?.scene===id));choose.dataset.wallBackgroundScene=id;image.alt='';image.src=sceneUrl(id,isDark(p));choose.append(image);
   const caption=el(p,'span',name,'wall-background-name');caption.setAttribute('aria-hidden','true');cell.append(choose,caption);grid.append(cell);
  }
  wrap.append(grid,soften(),el(p,'small',t('Im dunklen Design erscheint das Motiv als Nachtbild.','With the dark theme the scene turns into a night picture.')));return wrap;
 };
 const gallery=()=>{
  const wrap=el(p,'div',null,'wall-background-own'),grid=el(p,'div',null,'wall-background-grid');grid.setAttribute('role','group');grid.setAttribute('aria-label',t('Eigene Bilder','Own Pictures'));
  (items||[]).forEach((item,index)=>{
   const name=t('Bild','Picture')+' '+(index+1),cell=el(p,'div',null,'wall-background-item'),choose=button(p,'',()=>pick({mode:'image',image:item.id,dim:now?.dim??30}),'wall-background-thumb');
   choose.setAttribute('aria-label',name);choose.setAttribute('aria-pressed',String(now?.image===item.id));choose.dataset.wallBackgroundImage=item.id;choose.disabled=busy;
   if(item.thumb){const image=el(p,'img');image.alt='';image.src='data:image/jpeg;base64,'+item.thumb;choose.append(image)}
   const remove=button(p,t('Löschen','Delete'),async()=>{if(p.confirmDialog&&!p.activeDialog&&!await p.confirmDialog(t('Dieses Bild löschen?','Delete this picture?')))return;const chosen=now?.image===item.id;run({action:'background_delete',id:item.id},()=>{if(chosen)pick({...now,image:''})})},'secondary');
   remove.setAttribute('aria-label',name+' '+t('löschen','delete'));remove.disabled=busy;cell.append(choose,remove);grid.append(cell);
  });
  const input=el(p,'input');input.type='file';input.accept='image/*';input.hidden=true;input.dataset.wallBackgroundUpload='';
  const upload=button(p,busy?t('Bitte warten …','Please wait …'):t('Bild hochladen','Upload Picture'),()=>input.click(),'secondary');upload.disabled=busy;upload.dataset.wallBackgroundAdd='';
  for(const name of ['input','click'])input.addEventListener(name,e=>e.stopPropagation());
  input.addEventListener('change',async e=>{
   e.stopPropagation();const file=input.files?.[0];if(!file||busy)return;let image;
   try{image=await prepare(p,file)}catch(err){say(messages()[err?.code]||messages().image_invalid);return}
   run({action:'background_add',image},r=>{pick({mode:'image',image:r.id,dim:now?.dim??30});say(t('Bild hinzugefügt. Speichere noch die Einstellungen.','Picture added. Now save the settings.'))});
  });
  if(items?.length)wrap.append(grid);else if(items)wrap.append(el(p,'small',t('Noch kein Bild vorhanden.','No picture yet.')));
  wrap.append(upload,input);
  if(now?.image)wrap.append(soften());
  wrap.append(el(p,'small',t('Bilder bleiben in deinem Home Assistant. Ortsangaben und andere Zusatzdaten werden entfernt.','Pictures stay in your Home Assistant. Location and other extra data are removed.')));
  return wrap;
 };
 const draw=()=>{
  const active=p.shadowRoot?.activeElement,key=active&&box.contains(active)?(active.dataset.wallBackgroundScene?'[data-wall-background-scene="'+active.dataset.wallBackgroundScene+'"]':active.dataset.wallBackgroundImage?'[data-wall-background-image="'+active.dataset.wallBackgroundImage+'"]':active.dataset.wallBackgroundAdd!==undefined?'[data-wall-background-add]':active.tagName==='SELECT'?'select':''):'';
  const label=el(p,'label',t('Hinter den Karten','Behind the cards'),'settings-field'),select=el(p,'select');select.dataset.wallBackgroundMode='';
  for(const [id,name] of modes()){const o=el(p,'option',name);o.value=id;select.append(o)}
  select.value=now?.mode||(fallback?'default':'theme');
  select.addEventListener('input',e=>e.stopPropagation());
  select.addEventListener('change',e=>{e.stopPropagation();say('');if(select.value==='default')pick(null);else pick(select.value==='image'?{mode:'image',image:'',dim:30}:select.value==='scene'?{mode:'scene',scene:WALL_SCENES[0],dim:0}:{mode:select.value})});label.append(select);
  const own=now?.mode==='image';box.replaceChildren(label,...(own?[gallery()]:now?.mode==='scene'?[scenes()]:[]),status);
  if(key)box.querySelector(key)?.focus({preventScroll:true});
  if(own&&items===null&&!busy)queueMicrotask(()=>{if(items===null)run({action:'background_list'})});
 };
 draw();return box;
}
