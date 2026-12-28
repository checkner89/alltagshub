// A household's own pictures for its supermarkets. Alltagshub brings none along and loads none from the internet.
// The household data only says which stores have one. The pictures are read once, on their own.
import {storeBadgeHTML,storeKey,pictureShelf} from './store-badges.js?v=0.92.1-beta.1';

const PLAIN=/^[A-Za-z0-9+/=]+$/;
export const picturesAllowed=p=>!!p.hass?.user?.is_admin&&!p.demoActive&&!p.wizard&&!p.data?.access?.restricted&&p.data?.preferences?.shopping_enabled!==false;

function redraw(p,names){
 const doc=p.ownerDocument;
 for(const old of p.shadowRoot?.querySelectorAll('.store-badge[data-store]')||[]){
  if(!names.has(storeKey(old.dataset.store)))continue;
  const box=doc.createElement('div');box.innerHTML=storeBadgeHTML(old.dataset.store,p);old.replaceWith(box.firstElementChild);
 }
}
/** Read the pictures that are new or have changed. Until they are here the name badge stays, so nothing jumps. */
export function loadStorePictures(p){
 const shelf=pictureShelf(p),tags=p.data?.store_pictures||{};
 for(const id of [...shelf.items.keys()])if(!tags[id])shelf.items.delete(id);
 const missing=Object.keys(tags).filter(id=>shelf.items.get(id)?.tag!==tags[id]),want=missing.map(id=>id+tags[id]).join();
 if(!missing.length||p.demoActive||shelf.waiting===want&&Date.now()<shelf.retry)return;
 shelf.waiting=want;shelf.retry=Date.now()+30000;
 p.request('home',{action:'store_pictures',names:missing}).then(answer=>{
  if(pictureShelf(p)!==shelf)return;
  const fresh=new Set();
  for(const [id,item] of Object.entries(answer?.items||{}))if(typeof item?.image==='string'&&PLAIN.test(item.image)){shelf.items.set(id,{tag:item.tag,image:item.image});fresh.add(id)}
  if(fresh.size)redraw(p,fresh);
 }).catch(()=>{});
}
/** The stores this household really uses: on the list, with their own order, or already with a picture. */
export function householdStores(p,known){
 const names=new Map();
 for(const name of [...(p.data?.shopping||[]).map(x=>x.supermarket),...(p.data?.shopping_stores||[]).map(x=>x.name)])if(name&&!names.has(storeKey(name)))names.set(storeKey(name),name);
 for(const id of Object.keys(p.data?.store_pictures||{}))if(!names.has(id))names.set(id,known.find(n=>storeKey(n)===id)||id);
 return [...names.values()].sort((a,b)=>a.localeCompare(b));
}
/** Any picture the browser can show becomes a small JPEG on white. The upload itself never leaves the device. */
async function small(p,file){
 if(!file||!/^image\//.test(file.type)||file.size>15*1024*1024)throw Error('image');
 const doc=p.ownerDocument,url=URL.createObjectURL(file);
 try{
  const image=doc.createElement('img');await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=reject;image.src=url});
  const vector=file.type==='image/svg+xml',w=image.naturalWidth||(vector?600:0),h=image.naturalHeight||(vector?360:0);
  if(!w||!h||!vector&&w*h>50_000_000)throw Error('image');
  const scale=vector?560/Math.max(w,h):Math.min(1,560/Math.max(w,h)),canvas=doc.createElement('canvas');
  canvas.width=Math.max(8,Math.round(w*scale));canvas.height=Math.max(8,Math.round(h*scale));
  const ctx=canvas.getContext('2d',{alpha:false});ctx.fillStyle='#ffffff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);
  return canvas.toDataURL('image/jpeg',.92).split(',')[1];
 }finally{URL.revokeObjectURL(url)}
}
export function storePictureDialog(p,name,t){
 if(p.busy||p.activeDialog||!picturesAllowed(p)||!name)return Promise.resolve();
 if(p.settingsDirty?.()){p.error=t('Speichere oder verwirf zuerst deine Einstellungen.','Save or discard your settings first.');p.render();return Promise.resolve()}
 const doc=p.ownerDocument,make=(tag,text,cls)=>{const x=doc.createElement(tag);if(text)x.textContent=text;if(cls)x.className=cls;return x};
 const dialog=make('dialog','','store-sheet store-picture-sheet');if(typeof dialog.showModal!=='function')return Promise.resolve();
 return new Promise(resolve=>{
  const id=storeKey(name),scope=p.platformClient?.requestScope?.(),previous=p.shadowRoot.activeElement,same=()=>scope===p.platformClient?.requestScope?.();
  const head=make('div','','store-sheet-head'),title=make('h2',name),close=make('button','','store-sheet-close'),body=make('div','','store-picture-body');
  const stage=make('div','','store-picture-stage'),note=make('p',t('Das Bild bleibt in eurem Home Assistant. Leere Ränder schneidet Alltagshub weg.','The picture stays in your Home Assistant. Alltagshub trims empty edges.')),status=make('p','','store-picture-status');
  const file=make('input'),pick=make('button','','active'),remove=make('button',t('Bild entfernen','Remove Picture')),row=make('div','','store-picture-actions');
  title.id='store-picture-title';title.dataset.noI18n='';title.tabIndex=-1;title.autofocus=true;dialog.setAttribute('aria-labelledby',title.id);
  close.type=pick.type=remove.type='button';close.setAttribute('aria-label',t('Schließen','Close'));close.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m6 6 12 12M18 6 6 18"/></svg>';
  status.setAttribute('role','status');file.type='file';file.accept='image/*';file.hidden=true;
  const draw=()=>{const has=!!p.data.store_pictures?.[id];stage.innerHTML=storeBadgeHTML(name,p);pick.textContent=has?t('Anderes Bild wählen','Choose Another Picture'):t('Bild wählen','Choose Picture');remove.hidden=!has};
  const save=async image=>{
   pick.disabled=remove.disabled=true;p.busy=true;status.className='store-picture-status';status.textContent=t('Wird gespeichert …','Saving …');
   try{
    const data=await p.request('change',{action:'store_picture',name,image:await image});if(!same())return finish();
    p.data=data;changed=true;if(p.tab==='settings'&&p.draft)p.draft=p.beginDraft(data);
    if(image===''){pictureShelf(p).items.delete(id);status.textContent=t('Entfernt.','Removed.')}
    else{
     const answer=await p.request('home',{action:'store_pictures',names:[id]}),item=answer?.items?.[id];
     if(item&&same()&&PLAIN.test(item.image))pictureShelf(p).items.set(id,{tag:item.tag,image:item.image});
     status.textContent=t('Gespeichert.','Saved.');
    }
   }catch(error){status.className='store-picture-status error';status.textContent=error?.message==='image'||error?.type==='error'?t('Dieses Bild lässt sich nicht lesen. Nimm am besten ein PNG oder JPEG.','This picture cannot be read. A PNG or JPEG works best.'):error?.message||String(error)}
   finally{p.busy=false;pick.disabled=remove.disabled=false;draw()}
  };
  let done=false,changed=false;
  const finish=()=>{if(done)return;done=true;if(p.activeDialog?.element===dialog)p.activeDialog=null;try{dialog.close()}catch{}dialog.remove();if(p.isConnected&&(changed||p.dialogRenderPending)){p.dialogRenderPending=false;p.renderInPlace()}const back=previous?.isConnected?previous:p.shadowRoot.querySelector(`[data-action="shopping-store-picture"][data-id="${CSS.escape(name)}"]`);back?.focus({preventScroll:true});resolve()};
  p.activeDialog={element:dialog,finish};
  for(const event of ['click','input','change','keydown'])dialog.addEventListener(event,e=>e.stopPropagation());
  dialog.addEventListener('click',e=>{if(e.target===dialog&&!p.busy)finish()});
  dialog.addEventListener('cancel',e=>{e.preventDefault();if(!p.busy)finish()});dialog.addEventListener('close',finish);
  close.onclick=()=>{if(!p.busy)finish()};pick.onclick=()=>file.click();remove.onclick=()=>void save('');
  file.onchange=()=>{const chosen=file.files?.[0];file.value='';if(chosen)void save(small(p,chosen))};
  draw();row.append(pick,remove,file);body.append(stage,note,status,row);head.append(title,close);dialog.append(head,body);
  p.shadowRoot.append(dialog);try{dialog.showModal()}catch{finish()}
 });
}
