// Optional, client-side encryption of private JSON backup documents. Never stores passwords or plaintext outside the existing private export flow.
export const BACKUP_FORMAT='alltagshub-private-encrypted-v1';
const ITERATIONS=600000,MAX_BYTES=8*1024*1024,MAX_FILE=12*1024*1024;
const encoder=new TextEncoder(),decoder=new TextDecoder('utf-8',{fatal:true});
const aad=encoder.encode(BACKUP_FORMAT);
function passwordValid(password){return typeof password==='string'&&password.length>=12&&password.length<=128}
function base64(bytes){let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s)}
function unbase64(value,max){if(typeof value!=='string'||value.length>Math.ceil(max/3)*4||!/^[A-Za-z0-9+/]*={0,2}$/.test(value)||value.length%4)throw Error('Invalid encrypted backup');const raw=atob(value),bytes=Uint8Array.from(raw,c=>c.charCodeAt(0));if(bytes.length>max)throw Error('Invalid encrypted backup');return bytes}
async function keyFor(crypto,password,salt){if(!crypto?.subtle||!passwordValid(password))throw Error('Unsupported or invalid password');const material=await crypto.subtle.importKey('raw',encoder.encode(password),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:ITERATIONS},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
export async function encryptPrivateBackup(document,password,crypto=globalThis.crypto){
 const plaintext=encoder.encode(JSON.stringify(document));if(plaintext.length>MAX_BYTES)throw Error('Backup too large');
 if(!crypto?.subtle)throw Error('Secure context required');const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));const key=await keyFor(crypto,password,salt);
 const data=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad,tagLength:128},key,plaintext));return {format:BACKUP_FORMAT,kdf:'PBKDF2-SHA256',iterations:ITERATIONS,cipher:'AES-256-GCM',salt:base64(salt),iv:base64(iv),data:base64(data)}
}
export async function decryptPrivateBackup(document,password,crypto=globalThis.crypto){
 if(!document||document.format!==BACKUP_FORMAT||document.kdf!=='PBKDF2-SHA256'||document.iterations!==ITERATIONS||document.cipher!=='AES-256-GCM')throw Error('Invalid encrypted backup');
 const salt=unbase64(document.salt,16),iv=unbase64(document.iv,12),ciphertext=unbase64(document.data,MAX_BYTES+16);if(salt.length!==16||iv.length!==12||ciphertext.length<16)throw Error('Invalid encrypted backup');
 const key=await keyFor(crypto,password,salt);const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:aad,tagLength:128},key,ciphertext);
 return JSON.parse(decoder.decode(bytes));
}
const working=new WeakSet();
function scope(p){return JSON.stringify([p.hass?.user?.id,p.accessEpoch,p.tab,p.privateId])}
function allowed(p){return p.isConnected&&p.hass?.user?.id&&['family','finance'].includes(p.tab)&&p.privateEnabled?.()&&p.data?.access&&!p.data.access.restricted&&!p.demoActive&&!p.accessGate&&!p.accessAdmin&&!p.accessPersonal&&!p.platformPanel&&!p.wizard}
function current(p,key){return allowed(p)&&scope(p)===key}
function cryptoFor(p){return p.ownerDocument.defaultView?.isSecureContext?p.ownerDocument.defaultView.crypto:null}
function el(p,tag,txt){const n=p.ownerDocument.createElement(tag);if(txt!==undefined)n.textContent=txt;return n}
function askPassword(p,t,confirm){
 if(p.activeDialog||!allowed(p))return Promise.resolve(null);
 return new Promise(resolve=>{
  const key=scope(p),previous=p.shadowRoot.activeElement,dialog=el(p,'dialog'),form=el(p,'form');dialog.className='app-dialog';dialog.setAttribute('aria-labelledby','private-backup-password-title');form.noValidate=true;
  const title=el(p,'h2',confirm?t('Sicherung verschlüsseln','Encrypt backup'):t('Sicherung entschlüsseln','Decrypt backup'));title.id='private-backup-password-title';
  form.append(title,el(p,'p',confirm?t('Wähle ein separates Passwort mit mindestens 12 Zeichen. Es wird nicht gespeichert und kann nicht wiederhergestellt werden.','Choose a separate password of at least 12 characters. It is not stored and cannot be recovered.'):t('Gib das Passwort der verschlüsselten Sicherung ein.','Enter the password of the encrypted backup.')));
  const field=(label)=>{const l=el(p,'label',label),i=el(p,'input');i.type='password';i.autocomplete=confirm?'new-password':'off';i.minLength=12;i.maxLength=128;i.required=true;l.append(i);form.append(l);return i};
  const first=field(t('Sicherungspasswort','Backup password')),second=confirm?field(t('Passwort wiederholen','Repeat password')):null,error=el(p,'p');error.setAttribute('role','alert');form.append(error);
  const actions=el(p,'div');actions.className='dialog-actions';const cancel=el(p,'button',t('Abbrechen','Cancel'));cancel.type='button';const ok=el(p,'button',confirm?t('Verschlüsseln','Encrypt'):t('Entschlüsseln','Decrypt'));ok.type='submit';ok.className='active';actions.append(cancel,ok);form.append(actions);dialog.append(form);
  let settled=false;const finish=value=>{if(settled)return;settled=true;first.value='';if(second)second.value='';p.activeDialog=null;try{dialog.close()}catch{}dialog.remove();if(p.dialogRenderPending){p.dialogRenderPending=false;if(p.isConnected)p.render()}if(previous?.isConnected)previous.focus({preventScroll:true});resolve(current(p,key)?value:null)};
  p.activeDialog={element:dialog,finish};for(const event of ['click','input','change','keydown'])dialog.addEventListener(event,e=>e.stopPropagation());
  cancel.addEventListener('click',()=>finish(null));dialog.addEventListener('cancel',e=>{e.preventDefault();finish(null)});dialog.addEventListener('close',()=>finish(null));
  form.addEventListener('submit',e=>{e.preventDefault();if(!passwordValid(first.value)||second&&first.value!==second.value){error.textContent=t('Mindestens 12 Zeichen und bei Wiederholung dieselbe Eingabe verwenden.','Use at least 12 characters and matching entries when confirming.');return}finish(first.value)});
  p.shadowRoot.append(dialog);try{dialog.showModal();first.focus()}catch{finish(null)}
 });
}
async function exportEncrypted(p,t){
 if(!allowed(p)||p.busy||working.has(p)||!p.privateRecord?.can_manage||!cryptoFor(p)?.subtle)return;
 const key=scope(p),id=p.privateRecord.id,module=p.tab;working.add(p);
 try{const password=await askPassword(p,t,true);if(!password||!current(p,key)||p.busy||!p.privateRecord?.can_manage||p.privateRecord.id!==id)return;
  const doc=await p.request('private',{module,action:'export',id});if(!current(p,key)||!p.privateRecord?.can_manage||p.privateRecord?.id!==id)return;
  const encrypted=await encryptPrivateBackup(doc,password,cryptoFor(p));if(!current(p,key)||!p.privateRecord?.can_manage||p.privateRecord?.id!==id)return;
  p.privateDownload(JSON.stringify(encrypted),'application/json','Alltagshub-'+module+'-encrypted.json');p.notice=t('Verschlüsselte Sicherung erstellt.','Encrypted backup created.');p.render()
 }catch{if(current(p,key)){p.privateError=t('Verschlüsselte Sicherung konnte nicht erstellt werden.','Could not create encrypted backup.');p.render()}}finally{working.delete(p)}
}
export function installPrivateBackupUI(Panel,locale){
 const t=(de,en)=>locale==='de'?de:en,original=Panel.prototype.render,importPlain=Panel.prototype.privateImport;
 Panel.prototype.privateImport=async function(file){
  if(!file||!allowed(this)||this.busy||working.has(this))return;
  const key=scope(this);if(file.size>MAX_FILE){this.privateError=t('Sicherung ist zu groß.','Backup is too large.');this.render();return}
  working.add(this);
  try{
   let doc;try{doc=JSON.parse(await file.text())}catch{if(current(this,key))return await importPlain.call(this,file);return}
   if(!current(this,key)||this.busy)return;
   if(doc?.format!==BACKUP_FORMAT)return await importPlain.call(this,file);
   if(!cryptoFor(this)?.subtle){this.privateError=t('Entschlüsselung benötigt einen sicheren Browserkontext (HTTPS).','Decryption requires a secure browser context (HTTPS).');this.render();return}
   const password=await askPassword(this,t,false);if(!password||!current(this,key))return;const plain=await decryptPrivateBackup(doc,password,cryptoFor(this));if(!current(this,key)||this.busy)return;const decoded=new File([JSON.stringify(plain)],'alltagshub-restored.json',{type:'application/json'});await importPlain.call(this,decoded)}
  catch{if(current(this,key)){this.privateError=t('Sicherung konnte nicht entschlüsselt werden. Passwort oder Datei prüfen.','Could not decrypt backup. Check password or file.');this.render()}}finally{working.delete(this)}
 };
 Panel.prototype.render=function(){original.call(this);if(this.activeDialog||!allowed(this)||!this.privateRecord?.can_manage)return;
  const actions=[...this.shadowRoot.querySelectorAll('.private-actions')].find(x=>!x.closest('.private-form'));if(!actions||this.privateDraft)return;const b=el(this,'button',t('Verschlüsselte Sicherung','Encrypted backup'));b.type='button';b.dataset.privateEncryptedExport='true';b.disabled=!cryptoFor(this)?.subtle||this.busy;if(b.disabled)b.title=t('Sicherer Browserkontext (HTTPS) erforderlich.','Secure browser context (HTTPS) required.');b.addEventListener('click',e=>{e.stopPropagation();exportEncrypted(this,t)});actions.prepend(b)
 };
}
