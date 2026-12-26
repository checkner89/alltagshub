// Profile pictures of household members, shared by the wall display and the pages.
// A member without a picture gets the first letter in a colour of their own.
import {el} from './wall-widgets.js?v=0.91.0-beta.14';

export const TONES=[['#e8efff','#3563d8'],['#fdebd8','#c2611a'],['#e3f4e8','#1f8a4c'],['#f6e3f1','#a63d8c'],['#e2f3f5','#13808c'],['#f4eedb','#8a6a12']];

export function uploadedAvatar(value){return typeof value==='string'&&value.length<=90000&&/^[A-Za-z0-9+/]+={0,2}$/.test(value)?'data:image/png;base64,'+value:''}
export function safeAvatar(p,entity){
 const raw=p.hass?.states?.[entity]?.attributes?.entity_picture;
 if(typeof raw!=='string'||!/^\/(?:api\/image\/serve\/|api\/image_proxy\/|local\/)[^\s\\]+$/.test(raw)||raw.startsWith('//'))return '';
 try{const base=p.ownerDocument.defaultView.location.origin,u=new URL(raw,base);return u.origin===base?u.href:''}catch{return ''}
}
export function paintAvatar(p,node,person){
 if(!node||!person)return;
 node.querySelector('.wall-avatar-photo')?.remove();
 const photo=uploadedAvatar(person.avatar)||safeAvatar(p,person.entity);if(!photo)return;
 const img=el(p,'img',null,'wall-avatar-photo');img.alt='';img.referrerPolicy='no-referrer';img.addEventListener('error',()=>img.remove(),{once:true});node.classList.add('member-avatar-photo');node.append(img);img.src=photo;
}
// A row of small pictures in place of names. Screen readers and the tooltip still get the names.
export function personStack(p,ids,label='',max=5){
 const all=p.data?.people||[],people=all.filter(x=>ids?.includes(x.id));if(!people.length)return null;
 const names=people.map(x=>x.name).join(', '),text=(label?label+': ':'')+names,stack=el(p,'span',null,'person-stack');
 stack.setAttribute('role','img');stack.setAttribute('aria-label',text);stack.title=text;
 const shown=people.length>max?people.slice(0,max-1):people;
 for(const person of shown){
  const tone=TONES[all.indexOf(person)%TONES.length],face=el(p,'span',String(person.name||'?').trim().charAt(0).toUpperCase(),'person-face');
  face.style.setProperty('--wall-soft',tone[0]);face.style.setProperty('--wall-tone',tone[1]);paintAvatar(p,face,person);stack.append(face);
 }
 if(shown.length<people.length)stack.append(el(p,'span','+'+(people.length-shown.length),'person-face person-face-more'));
 return stack;
}
