// Pictures a household takes of the things it buys, so that everybody brings the right one. Alltagshub brings none along
// and loads none from the internet. The household data only says which names have one, the pictures are read on their own.
import {el,button} from './wall-widgets.js?v=0.93.0-beta.7';
import {own} from './flat-cards.js?v=0.93.0-beta.7';
import {label} from './page-kit.js?v=0.93.0-beta.7';

const PLAIN=/^[A-Za-z0-9+/=]+$/,EDGE=640,shelves=new WeakMap();
/** The same key as on the server, see item_key in shopping.py. */
export const itemKey=name=>String(name||'').split(/\s+/).filter(Boolean).join(' ').toLowerCase();
function shelf(p){const scope=p.platformClient?.requestScope?.()??'',old=shelves.get(p);if(old?.scope===scope)return old;const s={scope,items:new Map(),asked:'',again:0};shelves.set(p,s);return s}
export const hasPicture=(p,name)=>!!p.data?.item_pictures?.[itemKey(name)];
const source=(p,name)=>{const x=shelf(p).items.get(itemKey(name));return x&&x.tag===p.data?.item_pictures?.[itemKey(name)]?'data:image/jpeg;base64,'+x.image:''};
const BLANK='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16v14H4zM4 16l4.5-4.5 4 4L15 13l5 4M15.5 9h.1"/></svg>';
/** The picture, or its sign until it is here. */
export function pictureOf(p,name,alt=''){
 const src=source(p,name);if(src){const img=el(p,'img');img.src=src;img.alt=alt;img.decoding='async';img.draggable=false;return img}
 const box=el(p,'i');box.innerHTML=BLANK;if(alt){box.setAttribute('role','img');label(box,alt)}return box;
}
export function loadItemPictures(p){
 const s=shelf(p),tags=p.data?.item_pictures||{};for(const key of [...s.items.keys()])if(!tags[key])s.items.delete(key);
 const names=Object.keys(tags).filter(key=>s.items.get(key)?.tag!==tags[key]),want=names.map(key=>key+tags[key]).join();
 if(!names.length||s.asked===want&&Date.now()<s.again)return;s.asked=want;s.again=Date.now()+30000;
 p.request('home',{action:'item_pictures',names}).then(answer=>{
  if(shelf(p)!==s)return;for(const [key,x] of Object.entries(answer?.items||{}))if(typeof x?.image==='string'&&PLAIN.test(x.image))s.items.set(key,{tag:x.tag,image:x.image});
  for(const box of p.shadowRoot?.querySelectorAll('[data-item-picture]')||[])if(source(p,box.dataset.itemPicture)&&!box.querySelector('img'))box.replaceChildren(pictureOf(p,box.dataset.itemPicture,box.querySelector('[role=img]')?.getAttribute('aria-label')||''));
 }).catch(()=>{});
}
/** A photo becomes a small JPEG on this device. The large one never leaves it. */
export async function smallPhoto(p,file){
 if(!file||!/^image\//.test(file.type)||file.size>25*1024*1024)throw Error('image');const url=URL.createObjectURL(file);
 try{
  const image=el(p,'img');await new Promise((done,fail)=>{image.onload=done;image.onerror=fail;image.src=url});const w=image.naturalWidth,h=image.naturalHeight;if(!w||!h||w*h>80_000_000)throw Error('image');
  const scale=Math.min(1,EDGE/Math.max(w,h)),canvas=el(p,'canvas');canvas.width=Math.max(8,Math.round(w*scale));canvas.height=Math.max(8,Math.round(h*scale));
  const ctx=canvas.getContext('2d',{alpha:false});ctx.fillStyle='#ffffff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);return canvas.toDataURL('image/jpeg',.85).split(',')[1];
 }finally{URL.revokeObjectURL(url)}
}
export function showPicture(p,t,name){
 if(p.activeDialog||!source(p,name))return;const dialog=el(p,'dialog',null,'app-dialog cs-picture'),before=p.shadowRoot.activeElement,title=own(el(p,'h2',name));let done=false;
 const finish=()=>{if(done)return;done=true;p.activeDialog=null;try{dialog.close()}catch{}dialog.remove();if(p.dialogRenderPending){p.dialogRenderPending=false;p.renderInPlace()}if(before?.isConnected)before.focus({preventScroll:true})};
 title.id='cs-picture-title';dialog.setAttribute('aria-labelledby',title.id);dialog.append(title,pictureOf(p,name,name),button(p,t('Schließen','Close'),finish,'active'));
 for(const type of ['click','keydown'])dialog.addEventListener(type,e=>e.stopPropagation());dialog.addEventListener('click',e=>{if(e.target===dialog)finish()});dialog.addEventListener('cancel',e=>{e.preventDefault();finish()});dialog.addEventListener('close',finish);
 p.activeDialog={element:dialog,finish};p.shadowRoot.append(dialog);try{dialog.showModal()}catch{finish()}
}
