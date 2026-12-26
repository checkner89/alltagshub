// The first picture while Alltagshub comes: the mark on the paper this device last had, without waiting for anything.
const KEY='alltagshub-paper',SLOW=6000,COLOUR=/^(#[0-9a-f]{3,8}|rgba?\([\d.,\s/%]+\))$/i;
const MARK='<svg viewBox="0 0 64 64" fill="none" aria-hidden="true"><rect width="64" height="64" rx="17" fill="#115e55"/><path d="M12 30 32 13l20 17v18a4 4 0 0 1-4 4H16a4 4 0 0 1-4-4Z" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><rect x="22" y="29" width="9" height="9" rx="2.5" fill="#d9f3e7"/><rect x="34" y="29" width="9" height="9" rx="2.5" fill="#94d5b9"/><rect x="22" y="41" width="9" height="9" rx="2.5" fill="#94d5b9"/><rect x="34" y="41" width="9" height="9" rx="2.5" fill="#eacb86"/></svg>';
const CSS=`:host{position:absolute;inset:0;z-index:1;display:grid;place-items:center;min-height:100vh;min-height:100dvh;background:var(--start-bg);color:var(--start-ink);font:500 16px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif}
div{display:grid;justify-items:center;gap:16px;padding:24px;text-align:center;transform:translateY(-6vh)}svg{width:72px;height:72px;animation:wait 1.8s ease-in-out infinite}
strong{font-size:20px;font-weight:650;letter-spacing:-.01em}p{margin:0;min-height:1.4em;max-width:30ch}button{min-height:44px;padding:0 20px;border:0;border-radius:12px;background:#115e55;color:#fff;font:600 16px/1 inherit;font-family:inherit;cursor:pointer}button:focus-visible{outline:3px solid currentColor;outline-offset:2px}
@keyframes wait{50%{opacity:.55}}@media(prefers-reduced-motion:reduce){svg{animation:none}}`;
function paper(host){
 const win=host.ownerDocument.defaultView;let saved=null;try{saved=JSON.parse(win.localStorage.getItem(KEY))}catch{}
 const dark=host._hass?.themes?.darkMode??win.matchMedia?.('(prefers-color-scheme:dark)').matches??false,known=saved?.[dark?'dark':'light'];
 return known&&COLOUR.test(known[0])&&COLOUR.test(known[1])?known:dark?['#222421','#f1ede2']:['#f2efe8','#2b2620'];
}
function remember(host,panel){
 try{
  const win=host.ownerDocument.defaultView,style=win.getComputedStyle(panel),dark=host._hass?.themes?.darkMode??win.matchMedia('(prefers-color-scheme:dark)').matches,now=[style.getPropertyValue('--bg').trim(),style.getPropertyValue('--ink').trim()];
  if(!now.every(x=>COLOUR.test(x)))return;const saved=JSON.parse(win.localStorage.getItem(KEY)||'{}'),next=JSON.stringify({...saved,[dark?'dark':'light']:now});if(next!==win.localStorage.getItem(KEY))win.localStorage.setItem(KEY,next);
 }catch{}
}
export function startFrame(host,locale){
 const doc=host.ownerDocument,win=doc.defaultView,box=doc.createElement('div'),root=box.attachShadow({mode:'open'}),tr=(de,en)=>locale==='de'?de:en,[bg,ink]=paper(host);
 root.innerHTML='<style>'+CSS+'</style><div>'+MARK+'<strong>Alltagshub</strong><p role="status"></p></div>';box.dataset.startFrame='';box.style.setProperty('--start-bg',bg);box.style.setProperty('--start-ink',ink);
 if(win.getComputedStyle(host).position==='static')host.style.position='relative';host.style.minBlockSize='100%';host.append(box);
 const text=root.querySelector('p'),slow=win.setTimeout(()=>{text.textContent=tr('Lädt noch einen Moment …','Still loading …')},SLOW);
 const remove=()=>{win.clearTimeout(slow);box.remove();host.style.minBlockSize='';host.style.position=''};
 return {
  /** The picture stays until the page has something to show. */
  leave(panel){
   const done=()=>{remove();remember(host,panel)},root=panel.shadowRoot,drawn=()=>!root||[...root.children].some(x=>x.localName!=='style');if(drawn())return done();
   host.append(box);const watch=new win.MutationObserver(()=>{if(!drawn())return;watch.disconnect();win.clearTimeout(end);done()}),end=win.setTimeout(()=>{watch.disconnect();done()},8000);watch.observe(root,{childList:true});
  },
  failed(){
   if(root.querySelector('button'))return;win.clearTimeout(slow);text.textContent=tr('Alltagshub konnte nicht geladen werden. Prüfe die Verbindung zu Home Assistant.','Alltagshub could not be loaded. Check the connection to Home Assistant.');
   // Browsers remember a failed file for as long as the page is open, so only a fresh page helps.
   const button=doc.createElement('button');button.type='button';button.textContent=tr('Erneut versuchen','Try again');button.addEventListener('click',()=>win.location.reload());text.after(button);
  }
 };
}
