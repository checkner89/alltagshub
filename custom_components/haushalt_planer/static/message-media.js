// Photos and voice messages: made small before they leave the phone, loaded only when somebody
// looks at the conversation, and never given an address of their own.
import {shrinkPhoto} from './photo-proof.js?v=0.93.0-beta.2';
import {el,button} from './wall-widgets.js?v=0.93.0-beta.2';

const caches=new WeakMap(),MAX=60;
export const MAX_SECONDS=180;
export const mediaWord=(t,kind)=>kind==='photo'?t('Foto','Photo'):t('Sprachnachricht','Voice Message');
export const clock=n=>Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0');
const TYPES=['audio/mp4','audio/webm;codecs=opus','audio/webm','audio/ogg;codecs=opus'];
export const canRecord=p=>{const w=p.ownerDocument.defaultView;return w.isSecureContext===true&&!!w.navigator.mediaDevices?.getUserMedia&&!!w.MediaRecorder&&TYPES.some(x=>w.MediaRecorder.isTypeSupported?.(x))};
export async function photoOf(p,file){return {kind:'photo',data:await shrinkPhoto(file,p.ownerDocument.defaultView,1600)}}

export const toUrl=(w,{mime,data})=>w.URL.createObjectURL(new w.Blob([Uint8Array.from(w.atob(data),c=>c.charCodeAt(0))],{type:mime}));
/** Loads a file once and keeps it while the page is open. */
function fileOf(p,id,load){
 let all=caches.get(p);if(!all)caches.set(p,all=new Map());
 if(!all.has(id)){all.set(id,load().then(x=>toUrl(p.ownerDocument.defaultView,x)).catch(e=>{all.delete(id);throw e}));if(all.size>MAX){const old=all.keys().next().value;all.get(old).then(url=>p.ownerDocument.defaultView.URL.revokeObjectURL(url),()=>{});all.delete(old)}}
 return all.get(id);
}
export function forgetMedia(p){const all=caches.get(p);if(!all)return;caches.delete(p);for(const x of all.values())x.then(url=>p.ownerDocument.defaultView.URL.revokeObjectURL(url),()=>{});stopVoice(p)}

function viewer(p,t,url,name,from,{file='alltagshub.jpg',mime='image/jpeg',remove=null}={}){
 const doc=p.ownerDocument,w=doc.defaultView,nav=w.navigator,touch=w.matchMedia('(pointer:coarse)').matches,pdf=mime==='application/pdf',shade=el(p,'div',null,'chat-viewer'),bar=el(p,'div',null,'chat-viewer-bar'),before=p.shadowRoot.activeElement;
 // Phones show only the first page of a PDF inside a page, so there it opens in their own viewer.
 const what=pdf?(touch?el(p,'p',file,'chat-viewer-name'):Object.assign(el(p,'iframe'),{title:name})):Object.assign(el(p,'img'),{alt:name});if(what.localName!=='p')what.src=url;else what.dataset.noI18n='';
 // Fetched ahead: sharing has to start right with the tap.
 let ready=null;w.fetch(url).then(r=>r.blob()).then(b=>{ready=new w.File([b],file,{type:mime})}).catch(()=>{});
 shade.setAttribute('role','dialog');shade.setAttribute('aria-modal','true');shade.setAttribute('aria-label',name);
 const close=()=>{shade.remove();doc.removeEventListener('keydown',key,true);(from?.isConnected?from:before)?.focus?.({preventScroll:true})};
 const save=button(p,pdf&&touch?t('Öffnen oder teilen','Open or Share'):t('Speichern','Save'),async()=>{
  if(touch&&ready&&nav.canShare?.({files:[ready]})){try{await nav.share({files:[ready]})}catch{}return}
  const a=el(p,'a');a.href=url;a.download=file;shade.append(a);a.click();a.remove();
 }),shut=button(p,t('Schließen','Close'),close,'active'),gone=remove?button(p,t('Löschen','Delete'),()=>{close();void remove()}):null,all=[gone,save,shut].filter(Boolean);
 const key=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close()}else if(e.key==='Tab'){e.preventDefault();const at=all.indexOf(p.shadowRoot.activeElement);all[(at+(e.shiftKey?-1:1)+all.length)%all.length].focus()}};
 doc.addEventListener('keydown',key,true);shade.addEventListener('click',e=>{e.stopPropagation();if(e.target===shade||what.localName==='img'&&e.target===what)close()});bar.append(...all);shade.append(what,bar);p.shadowRoot.append(shade);shut.focus();
}
/** A stored file with a name of its own. */
export const fileViewer=(p,t,url,f,from,remove)=>viewer(p,t,url,t('Rechnung','Invoice')+': '+f.name,from,{file:f.name.includes('.')?f.name:f.name+(f.mime==='application/pdf'?'.pdf':'.jpg'),mime:f.mime,remove});
const playing=new WeakMap();
export function stopVoice(p){const x=playing.get(p);if(x){x.audio.pause();x.stop();playing.delete(p)}}
const PLAY='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.500v13l10.500-6.500z"/></svg>',PAUSE='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5h3.500v14H7zM13.500 5H17v14h-3.500z"/></svg>';
/** One player for a voice message. source: () => Promise<address of the recording> */
export function voicePlayer(p,t,secs,source,name=''){
 const box=el(p,'div',null,'chat-voice'),bar=el(p,'progress'),time=el(p,'span',clock(secs),'chat-voice-time'),state=on=>{go.innerHTML=on?PAUSE:PLAY;go.setAttribute('aria-label',(on?t('Anhalten','Pause'):t('Anhören','Play'))+(name?': '+name:''))};
 bar.max=Math.max(1,secs);bar.value=0;bar.setAttribute('aria-label',t('Fortschritt','Progress'));
 const go=button(p,'',async()=>{
  const now=playing.get(p);if(now?.go===go){now.audio.pause();playing.delete(p);state(false);return}stopVoice(p);
  try{
   const audio=box.audio||=Object.assign(p.ownerDocument.createElement('audio'),{src:await source(),preload:'auto'});
   audio.ontimeupdate=()=>{bar.value=Math.min(bar.max,audio.currentTime);time.textContent=clock(audio.currentTime)};audio.onended=()=>{playing.delete(p);state(false);bar.value=0;time.textContent=clock(secs);audio.currentTime=0};
   playing.set(p,{audio,go,stop:()=>state(false)});state(true);await audio.play();
  }catch{if(playing.get(p)?.go===go)playing.delete(p);state(false);time.textContent=t('Nicht abspielbar','Cannot be played')}
 },'chat-play');state(false);box.append(go,bar,time);return box;
}
/** What a message carries. load: () => Promise<{mime,data}> */
export function mediaNode(p,t,m,name,load){
 const box=el(p,'div',null,'chat-media is-'+m.kind);
 if(!m.have){box.append(el(p,'span',mediaWord(t,m.kind)+': '+t('wird noch übertragen …','still on its way …'),'chat-media-wait'));return box}
 if(m.kind==='voice'){box.append(voicePlayer(p,t,m.secs,()=>fileOf(p,m.id,load),name));return box}
 const img=el(p,'img'),open=button(p,'',()=>{if(img.src)viewer(p,t,img.src,t('Foto von ','Photo from ')+name,open)},'chat-photo');img.alt='';img.width=m.w;img.height=m.h;open.style.aspectRatio=Math.max(.6,Math.min(2.200,m.w/m.h));open.setAttribute('aria-label',t('Foto von ','Photo from ')+name+', '+t('groß ansehen','view large'));open.append(img);box.append(open);
 fileOf(p,m.id,load).then(url=>{img.src=url},()=>{open.remove();box.append(el(p,'span',t('Foto ist gerade nicht lesbar.','The photo cannot be read right now.'),'chat-media-wait'))});return box;
}
/** Records until done() or MAX_SECONDS. tick(seconds) every half second. */
export async function record(p,tick){
 const w=p.ownerDocument.defaultView,stream=await w.navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}}),mime=TYPES.find(x=>w.MediaRecorder.isTypeSupported(x)),off=()=>stream.getTracks().forEach(x=>x.stop());
 let rec;try{rec=new w.MediaRecorder(stream,{mimeType:mime,audioBitsPerSecond:32000})}catch(e){off();throw e}
 const parts=[],start=Date.now();let drop=false,end,secs=0;
 const result=new Promise(resolve=>{end=resolve});
 const timer=w.setInterval(()=>{const n=(Date.now()-start)/1000;tick(n);if(n>=MAX_SECONDS&&rec.state!=='inactive')rec.stop()},500);
 rec.ondataavailable=e=>{if(e.data?.size)parts.push(e.data)};rec.onerror=()=>{drop=true;if(rec.state!=='inactive')rec.stop()};
 rec.onstop=()=>{w.clearInterval(timer);off();secs=Math.min(MAX_SECONDS,(Date.now()-start)/1000);if(drop||!parts.length||secs<.5){end(null);return}
  const blob=new w.Blob(parts,{type:mime}),reader=new w.FileReader();reader.onerror=()=>end(null);reader.onload=()=>end({kind:'voice',data:String(reader.result).split(',')[1]||'',mime:mime.split(';')[0],secs:Math.round(secs*10)/10,url:w.URL.createObjectURL(blob)});reader.readAsDataURL(blob)};
 rec.start();return {result,done:()=>{if(rec.state!=='inactive')rec.stop()},cancel:()=>{drop=true;if(rec.state!=='inactive')rec.stop();else end(null)}};
}
