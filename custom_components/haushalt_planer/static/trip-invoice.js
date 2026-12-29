// Invoices of a trip: photo or PDF, read on this device or by Home Assistant, opened again later,
// and what somebody needs for the transfer. The files have no address of their own.
import {el,button} from './wall-widgets.js?v=0.92.1-beta.5';
import {hint} from './page-kit.js?v=0.92.1-beta.5';
import {label,money,own} from './flat-cards.js?v=0.92.1-beta.5';
import {copyButton} from './flat-parts.js?v=0.92.1-beta.5';
import {serverMessage} from './server-messages.js?v=0.92.1-beta.5';
import {photoText} from './photo-text.js?v=0.92.1-beta.5';
import {shrinkPhoto} from './photo-proof.js?v=0.92.1-beta.5';
import {menuIcon} from './menu-ui.js?v=0.92.1-beta.5';
import {fileViewer,toUrl} from './message-media.js?v=0.92.1-beta.5';

export const METHODS=[['transfer','Auf Rechnung','By Invoice'],['debit','Automatische Abbuchung','Automatic Debit'],['card','Karte','Card'],['paypal','PayPal','PayPal'],['cash','Bar','Cash']];
export const methodName=(t,id)=>{const x=METHODS.find(y=>y[0]===id);return x?t(x[1],x[2]):''};
export const plainIban=s=>String(s||'').replace(/\s/g,'').toUpperCase();
export const wellFormedIban=s=>plainIban(s).replace(/(.{4})(?=.)/g,'$1 ');
const MAX_PDF=2.5*1024*1024;

const base64=(w,file)=>new Promise((yes,no)=>{const r=new w.FileReader();r.onload=()=>yes(String(r.result).split(',')[1]||'');r.onerror=()=>no(Error('file'));r.readAsDataURL(file)});
const isPdf=file=>file.type==='application/pdf'||/\.pdf$/i.test(file.name||'');
/** What the invoice says. A photo is read on this device, a PDF by Home Assistant. */
export async function readInvoice(p,file,progress){
 const nothing={rows:[],due:'',iban:'',ref:'',currency:''};
 try{
  if(file.mime==='application/pdf')return await p.request('home',{action:'trip_invoice',file:file.data});
  const text=await photoText(p.ownerDocument,file.source,progress,x=>/\d[.,]\d{2}/.test(x)&&/IBAN|\d{1,2}\.\s?\d{1,2}\.\s?\d{4}/i.test(x)?1:.5);
  return text?await p.request('home',{action:'trip_invoice',text:text.slice(0,48000)}):nothing;
 }catch{return nothing}
}
async function prepared(p,t,file){
 const w=p.ownerDocument.defaultView,name=String(file.name||'').slice(0,80);
 if(isPdf(file)){if(file.size>MAX_PDF)throw Error(t('Diese PDF ist zu groß. Möglich sind 2,5 MB.','This PDF is too large. 2.5 MB are possible.'));return {mime:'application/pdf',name,data:await base64(w,file)}}
 try{return {mime:'image/jpeg',name,data:await shrinkPhoto(file,w,2000),source:file}}catch{throw Error(t('Diese Datei konnte nicht gelesen werden. Möglich sind Fotos und PDF.','This file could not be read. Photos and PDF are possible.'))}
}
/** The first row of the payment window. The file waits in the draft until somebody saves. */
export function invoiceField(p,t,w,{full,read}){
 const d=w.draft;if(d.saved&&!d.file)d.saved=false;if(full&&!d.file)return [];
 const box=el(p,'div',null,'trip-invoice'),input=el(p,'input');input.type='file';input.accept='application/pdf,image/*';input.hidden=true;input.dataset.tripFile='';
 if(d.file){
  const row=el(p,'div',null,'trip-invoice-file'),mark=el(p,'span',null,'trip-invoice-mark'),copy=el(p,'div'),off=button(p,t('Entfernen','Remove'),()=>{d.file=null;d.also=[];d.told='';w.draw()},'trip-quiet');
  copy.append(own(el(p,'strong',d.file.name||t('Rechnung','Invoice'))),Object.assign(el(p,'small',d.told||''),{role:'status'}));mark.innerHTML=menuIcon('receipt');row.append(mark,copy,off);box.append(row);return [box];
 }
 const pick=button(p,'',()=>input.click()),state=el(p,'small',d.fileError||t('Foto oder PDF. Alltagshub liest Betrag und Datum aus, und du prüfst sie. Nur die Erwachsenen im Haushalt können die Datei öffnen.','Photo or PDF. Alltagshub reads the amount and the date, and you check them. Only the adults of the household can open the file.'));
 pick.innerHTML=menuIcon('receipt');pick.append(el(p,'span',t('Rechnung hochladen','Upload Invoice')));state.setAttribute('role','status');pick.dataset.tripUpload='';if(d.fileError)state.classList.add('care-late');
 input.addEventListener('change',async e=>{
  e.stopPropagation();const file=input.files?.[0];if(!file)return;pick.disabled=true;d.fileError='';state.classList.remove('care-late');state.textContent=t('Wird gelesen …','Reading …');
  let ready;try{ready=await prepared(p,t,file)}catch(error){d.fileError=error.message;w.draw();return}
  const {source,...upload}=ready,found=await read(ready,x=>{state.textContent=t('Wird gelesen …','Reading …')+' '+Math.round(x*100)+' %'});
  d.file=upload;w.r.dirty=true;
  d.told=found.rows.length?t('Ausgelesen. Bitte prüfe Betrag und Datum.','Read. Please check the amount and the date.'):found.currency?t('Der Betrag steht in einer anderen Währung darauf: ','The amount is in another currency: ')+found.currency+'. '+t('Bitte trag ihn umgerechnet ein.','Please enter it converted.'):t('Angehängt. Den Betrag konnte Alltagshub nicht sicher lesen, bitte trag ihn ein.','Attached. Alltagshub could not read the amount for sure, please enter it.');
  if(box.isConnected)w.draw();
 });
 box.append(pick,state,input);return [box];
}
/** One file of a payment: always the same sign and the word next to it. */
export function openFile(c,x,y,f,name,cls=''){
 const {p,t}=c,b=button(p,'',async()=>{
  if(b.disabled)return;b.disabled=true;
  try{const got=await p.request('home',{action:'trip_file',id:x.id,pay:y.id,file:f.id});
   fileViewer(p,t,toUrl(p.ownerDocument.defaultView,got),f,b,async()=>{if(await p.confirmDialog(t('Diese Datei löschen?','Delete this file?')+'\n'+f.name))c.send({action:'trip_file_delete',id:x.id,pay:y.id,file:f.id},t('Gelöscht.','Deleted.'))})}
  catch(error){p.error=serverMessage(p,error);p.render()}finally{b.disabled=false}
 },cls);const word=el(p,'span',name);b.innerHTML=menuIcon('receipt');b.append(name===f.name?own(word):word);label(b,t('Rechnung ansehen','View Invoice')+': '+f.name);b.dataset.tripFileOpen=f.id;return b;
}
/** Everything for the banking app: to copy, and as a code for the phone next to the computer. */
export function transferWindow(p,t,x,y){
 if(p.activeDialog||p.busy)return;
 const dialog=el(p,'dialog',null,'app-dialog trip-window trip-transfer'),head=el(p,'h2',t('Überweisen','Bank Transfer')),list=el(p,'dl'),before=p.shadowRoot.activeElement,mark=before?.dataset?.tripOpen;let done=false;
 head.id='trip-transfer-title';head.tabIndex=-1;dialog.setAttribute('aria-labelledby',head.id);
 const finish=()=>{if(done)return;done=true;p.activeDialog=null;try{dialog.close()}catch{}dialog.remove();if(p.dialogRenderPending){p.dialogRenderPending=false;if(p.isConnected)p.render()}(before?.isConnected?before:mark?p.shadowRoot.querySelector('[data-trip-open="'+mark+'"]'):null)?.focus({preventScroll:true})};
 for(const [name,shown,copied] of [[t('An','To'),y.to,y.to],['IBAN',wellFormedIban(y.iban),y.iban],[t('Betrag','Amount'),money(p,y.cents),(y.cents/100).toFixed(2).replace('.',(1.5).toLocaleString(p.hass?.language||'de').charAt(1))],[t('Verwendungszweck','Payment Reference'),y.ref,y.ref]]){
  if(!shown)continue;const copy=copyButton(p,t,copied);label(copy,t('Kopieren','Copy Text')+': '+name);list.append(el(p,'dt',name),own(el(p,'dd',shown)),copy);
 }
 const code=el(p,'div',null,'trip-code'),foot=el(p,'div',null,'dialog-actions');code.hidden=true;foot.append(button(p,t('Schließen','Close'),finish,'active'));
 for(const type of ['click','input','change','keydown'])dialog.addEventListener(type,e=>e.stopPropagation());dialog.addEventListener('cancel',e=>{e.preventDefault();finish()});dialog.addEventListener('close',finish);
 const form=el(p,'form');form.addEventListener('submit',e=>e.preventDefault());form.append(head,list,code,hint(p,t('Alltagshub überweist nichts. Prüfe alles in deiner Banking-App, bevor du es freigibst. Der Betrag bleibt offen, bis du die Zahlung hier bestätigst.','Alltagshub does not transfer anything. Check everything in your banking app before you confirm. The amount stays open until you confirm the payment here.')),foot);dialog.append(form);p.activeDialog={element:dialog,finish};p.shadowRoot.append(dialog);dialog.showModal();head.focus({preventScroll:true});
 if(y.iban&&y.to)p.request('home',{action:'trip_transfer',id:x.id,pay:y.id}).then(r=>{if(done||!/^[A-Za-z0-9+/]+={0,2}$/.test(r?.qr||''))return;const img=el(p,'img');img.alt=t('QR-Code für die Überweisung','QR code for the transfer');img.src='data:image/png;base64,'+r.qr;code.append(img,el(p,'small',t('Mit der Banking-App auf dem Handy scannen, dann ist alles ausgefüllt.','Scan it with the banking app on your phone and everything is filled in.')));code.hidden=false},()=>{});
}
