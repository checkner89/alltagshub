// Photo proof for tasks with review: asks for a photo before a completion is
// submitted. The photo is shrunk in the browser, sent once with the completion
// and kept on the server only until the review is done.
const installed=new WeakSet();
const MAX_SIDE=1280;

export function needsPhoto(panel,id){
 const d=panel.data||{};
 if(d.access?.restricted)return !!(d.tasks||[]).find(x=>x.id===id)?.photo_proof;
 const row=[...(d.rows||[]),...(d.overdue||[]),...(d.calendar_rows||[])].find(x=>x.id===id);
 if(!row||row.done||row.review_pending)return false;
 const task=(d.tasks||[]).find(x=>x.id===row.task);
 return !!(task?.reviewer&&task.photo_proof);
}

export async function shrinkPhoto(file,win,max=MAX_SIDE){
 if(!file||!/^image\//.test(file.type||'')||file.size>25_000_000)throw new Error('invalid');
 const bitmap=await win.createImageBitmap(file);
 try{
  const scale=Math.min(1,max/Math.max(bitmap.width,bitmap.height));
  const canvas=win.document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
  canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
  const url=canvas.toDataURL('image/jpeg',0.82);
  return url.slice(url.indexOf(',')+1);
 }finally{bitmap.close?.()}
}

function askPhoto(panel,t,name){
 const doc=panel.ownerDocument,win=doc.defaultView,root=panel.shadowRoot;
 return new Promise(resolve=>{
  const shade=doc.createElement('div');shade.className='photo-proof-shade';
  const box=doc.createElement('div');box.className='photo-proof-dialog';box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-labelledby','photo-proof-title');
  const title=doc.createElement('h2');title.id='photo-proof-title';title.textContent=t('Foto als Nachweis','Photo as proof');
  const text=doc.createElement('p');text.textContent=name;
  const status=doc.createElement('small');status.setAttribute('role','status');
  const input=doc.createElement('input');input.type='file';input.accept='image/*';input.setAttribute('capture','environment');input.hidden=true;
  const take=doc.createElement('button');take.type='button';take.className='active';take.textContent=t('Foto aufnehmen','Take photo');
  const cancel=doc.createElement('button');cancel.type='button';cancel.textContent=t('Abbrechen','Cancel');
  const actions=doc.createElement('div');actions.className='photo-proof-actions';actions.append(cancel,take);
  box.append(title,text,status,actions,input);shade.append(box);root.append(shade);
  const done=value=>{shade.remove();doc.removeEventListener('keydown',key,true);resolve(value)};
  const key=e=>{if(e.key==='Escape'){e.preventDefault();done(null)}};
  doc.addEventListener('keydown',key,true);
  take.addEventListener('click',e=>{e.stopPropagation();input.click()});
  cancel.addEventListener('click',e=>{e.stopPropagation();done(null)});
  shade.addEventListener('click',e=>{if(e.target===shade)done(null)});
  input.addEventListener('change',async e=>{
   e.stopPropagation();const file=input.files?.[0];if(!file)return;
   take.disabled=cancel.disabled=true;status.textContent=t('Foto wird vorbereitet …','Preparing photo …');
   try{done(await shrinkPhoto(file,win))}
   catch{take.disabled=cancel.disabled=false;status.textContent=t('Das Foto konnte nicht gelesen werden. Bitte ein anderes wählen.','Could not read the photo. Please choose another one.')}
  });
  input.addEventListener('input',e=>e.stopPropagation());
  take.focus();
 });
}

export const PHOTO_PROOF_CSS=`.photo-proof-shade{position:fixed;inset:0;z-index:1000;display:grid;place-items:center;padding:16px;background:rgba(0,0,0,.45)}
.photo-proof-dialog{display:grid;gap:12px;width:min(420px,100%);padding:24px;border-radius:20px;background:var(--surface,#fff);color:var(--ink,#2b2620);box-shadow:0 20px 48px rgba(0,0,0,.25)}
.photo-proof-dialog h2{margin:0;font-size:20px}.photo-proof-dialog p{margin:0}.photo-proof-dialog small{color:var(--muted,#6b6157)}
.photo-proof-actions{display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap}.photo-proof-actions button{min-height:44px;padding:10px 18px;border-radius:999px;border:1px solid var(--btn-line,var(--line,#ccc));background:transparent;color:inherit;font:inherit;font-weight:600}
.photo-proof-actions button.active{background:var(--accent,#115e55);border-color:transparent;color:var(--onaccent,#fff)}
.hp-proof{display:block;max-width:min(320px,100%);max-height:240px;margin:8px 0;border-radius:12px;object-fit:cover}`;

export function installPhotoProof(Panel,lang){
 if(installed.has(Panel))return;installed.add(Panel);
 const t=(de,en)=>lang==='de'?de:en;
 const request=Panel.prototype.request;
 Panel.prototype.request=async function(type,payload,...rest){
  if(type==='change'&&payload?.action==='toggle'&&payload.done===true&&!payload.proof&&needsPhoto(this,payload.id)){
   const d=this.data||{},row=[...(d.rows||[]),...(d.overdue||[]),...(d.tasks||[])].find(x=>x.id===payload.id);
   if(!this.shadowRoot.querySelector('style[data-photo-proof]')){const s=this.ownerDocument.createElement('style');s.dataset.photoProof='';s.textContent=PHOTO_PROOF_CSS;this.shadowRoot.append(s)}
   const proof=await askPhoto(this,t,row?.name||'');
   if(!proof)throw new Error(t('Ohne Foto wurde die Aufgabe nicht eingereicht.','Without a photo the task was not submitted.'));
   payload={...payload,proof};
  }
  return request.call(this,type,payload,...rest);
 };
}
