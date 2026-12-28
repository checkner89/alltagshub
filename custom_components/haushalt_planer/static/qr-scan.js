// Reads one QR code, and only after somebody tapped the button. The Home Assistant app brings its own
// scanner. Other browsers use the camera when they recognise codes themselves. No picture leaves the device.
import {el,button} from './wall-widgets.js?v=0.92.1-beta.4';

const windowOf=p=>p.ownerDocument.defaultView;
export const appScanner=p=>{const bus=p.hass?.auth?.external;return bus?.config?.hasBarCodeScanner&&typeof bus.fireMessage==='function'?bus:null};
const camera=w=>!!(w.isSecureContext&&w.navigator.mediaDevices?.getUserMedia&&w.BarcodeDetector);
export const canScan=p=>!!appScanner(p)||camera(windowOf(p));

// The app answers through window.externalBus. Only the answers about codes are taken, everything else passes.
export function inApp(p,t,bus,{title,text,wrong,fits,other=t('Text einfügen','Paste the Text')}){
 const w=windowOf(p),before=w.externalBus;let done,open=true;const result=new Promise(resolve=>{done=resolve});
 const end=value=>{if(!open)return;open=false;if(w.externalBus===listen)w.externalBus=before;bus.fireMessage({type:'bar_code/close'});done(value)};
 function listen(raw){
  let m=raw;if(typeof raw==='string')try{m=JSON.parse(raw)}catch{m=null}
  if(!open||m?.type!=='command'||!['bar_code/scan_result','bar_code/aborted'].includes(m.command))return before?.call(w,raw);
  bus.fireMessage({id:m.id,type:'result',success:true,result:null});if(m.command==='bar_code/aborted')return end('');
  const value=String(m.payload?.rawValue||'').trim();if(fits(value))end(value);else bus.fireMessage({type:'bar_code/notify',payload:{message:wrong}});
 }
 w.externalBus=listen;bus.fireMessage({type:'bar_code/scan',payload:{title,description:text,alternative_option_label:other}});
 return {result,stop:()=>end('')};
}
function inPage(p,t,host,{wrong,fits}){
 const w=windowOf(p),box=el(p,'div',null,'qr-scan'),video=el(p,'video'),state=el(p,'p',t('Halte den Code vor die Kamera.','Hold the code in front of the camera.'));let stream,timer,done,open=true;
 const result=new Promise(resolve=>{done=resolve}),end=value=>{if(!open)return;open=false;clearTimeout(timer);stream?.getTracks().forEach(x=>x.stop());box.remove();done(value)};
 video.muted=true;video.setAttribute('playsinline','');video.setAttribute('aria-label',t('Bild der Kamera','Camera picture'));state.setAttribute('role','status');box.append(video,state,button(p,t('Kamera aus','Stop Camera'),()=>end('')));host.append(box);
 (async()=>{
  try{
   const found=await w.navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}}});if(!open){found.getTracks().forEach(x=>x.stop());return}
   stream=found;video.srcObject=found;await video.play();const detector=new w.BarcodeDetector({formats:['qr_code']});
   const look=async()=>{
    if(!open)return;if(!video.isConnected){end('');return}
    const value=(await detector.detect(video).catch(()=>[]))[0]?.rawValue?.trim();if(!open)return;
    if(value&&fits(value)){end(value);return}if(value)state.textContent=wrong;timer=setTimeout(look,300);
   };await look();
  }catch{if(open){stream?.getTracks().forEach(x=>x.stop());video.remove();state.textContent=t('Die Kamera lässt sich nicht öffnen. Erlaube den Zugriff oder füge den Text ein.','The camera cannot be opened. Allow access or paste the text.')}}
 })();
 return {result,stop:()=>end('')};
}
/** host: where the camera picture goes. fits(value): is this the code we want? The result is '' when nothing was read. */
export function scanQR(p,t,host,options){const bus=appScanner(p);return bus?inApp(p,t,bus,options):inPage(p,t,host,options)}
