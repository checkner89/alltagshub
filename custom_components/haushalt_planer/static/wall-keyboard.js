// A keyboard on the screen for wall displays whose system has none. Loaded only when a display uses it.
// It belongs to one window and only serves plain text fields there. What is typed stays in the field, nowhere else.
import {uiLanguage} from './i18n.js?v=0.93.0-beta.1';

const QWERTY=['qwertyuiop','asdfghjkl','zxcvbnm'];
/** Letters in the order people know from their own keyboard. A fourth line at the top holds what has no key of its own. */
export const LETTERS={de:['qwertzuiopü','asdfghjklöä','yxcvbnmß'],en:QWERTY,nl:QWERTY,fr:['azertyuiop','qsdfghjklm','wxcvbn','éèêàçùôî'],es:['qwertyuiop','asdfghjklñ','zxcvbnm','áéíóúü¿¡'],it:[...QWERTY,'àèéìòù'],pl:[...QWERTY,'ąćęłńóśźż'],sv:['qwertyuiopå','asdfghjklöä','zxcvbnm'],da:['qwertyuiopå','asdfghjklæø','zxcvbnm']};
const SIGNS=['1234567890','-/:;()€&@"','?!\'+*#%='];
const svg=d=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+d+'"/></svg>';
const SHIFT=svg('M12 4 4.500 12H9v7h6v-7h4.500Z'),BACK=svg('M9 5h11v14H9l-6-7ZM12.500 9.500l5 5M17.500 9.500l-5 5'),HIDE=svg('M5 9l7 7 7-7');

/** Plain text only. Codes, passwords and everything a browser fills in by itself stay with the system. */
export const takesKeys=n=>!!n&&(n.tagName==='TEXTAREA'||n.tagName==='INPUT'&&['text','search'].includes(n.type))&&!n.disabled&&!n.readOnly&&!n.hasAttribute('data-no-keys')&&!/password|one-time-code|username|cc-/.test(n.getAttribute('autocomplete')||'')&&!n.closest('.wall-pin,.wall-identity-lock');
/** Where the last whole character before the cursor begins. A family emoji or an accent goes in one step. */
export function lastSign(text,at){
 const before=text.slice(0,at);if(!before)return 0;
 if(typeof Intl!=='undefined'&&Intl.Segmenter){let from=0;for(const x of new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(before))from=x.index;return from}
 return at-[...before].at(-1).length;
}

/** Serves the text fields inside `box`, a window or a part of a page. Returns a function that takes everything back. */
export function attachKeys(p,t,box){
 const doc=p.ownerDocument,w=doc.defaultView,lang=uiLanguage(p.hass),rows=LETTERS[lang]||QWERTY,kept=new Map();
 let pad=null,field=null,upper=false,locked=false,signs=false,dirty=false,hold=0,shiftAt=0,down=false;
 const make=(tag,cls)=>{const n=doc.createElement(tag);if(cls)n.className=cls;return n};
 const tell=(n,type)=>n.dispatchEvent(new w.Event(type,{bubbles:true,composed:true}));
 const settle=n=>{if(dirty&&n?.isConnected){dirty=false;tell(n,'change')}dirty=false};
 // The system keyboard stays away only while this one is there. A real keyboard always works.
 const claim=n=>{if(kept.has(n))return;kept.set(n,n.getAttribute('inputmode'));n.setAttribute('inputmode','none')};
 const auto=()=>{if(locked)return;const at=field?.selectionStart??0;upper=!!field&&!field.value.slice(0,at).trim()};
 function put(text,type){
  const n=field;if(!n?.isConnected||!takesKeys(n))return;if(n.getRootNode().activeElement!==n)n.focus({preventScroll:true});
  let from=n.selectionStart??n.value.length,to=n.selectionEnd??from;
  if(type==='deleteContentBackward'&&from===to)from=lastSign(n.value,from);
  if(from===to&&!text||n.maxLength>=0&&n.value.length-(to-from)+text.length>n.maxLength)return;
  if(!n.dispatchEvent(new w.InputEvent('beforeinput',{bubbles:true,composed:true,cancelable:true,inputType:type,data:text||null})))return;
  n.setRangeText(text,from,to,'end');dirty=true;
  n.dispatchEvent(new w.InputEvent('input',{bubbles:true,composed:true,inputType:type,data:text||null}));
  if(n.scrollHeight>n.clientHeight)n.scrollTop=n.scrollHeight;
 }
 const stop=()=>{w.clearTimeout(hold);w.clearInterval(hold);hold=0};
 function key(name,run,cls='',icon=''){
  const b=make('button','wall-key '+cls);b.type='button';b.tabIndex=-1;if(icon){b.innerHTML=icon;b.setAttribute('aria-label',name)}else b.textContent=name;
  // The finger going down types. The click only counts when a screen reader made it.
  b.addEventListener('pointerdown',e=>{e.preventDefault();if(e.button)return;run(true)});b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();if(e.detail===0)run(false)});return b;
 }
 const line=(...keys)=>{const n=make('div','wall-keys-line');n.append(...keys);return n};
 function letter(c){
  const big=c==='ß'?'ẞ':c.toLocaleUpperCase(lang),b=key(upper&&!signs?big:c,()=>{put(upper&&!signs?big:c,'insertText');if(!locked&&upper){upper=false;cases()}});b.dataset.key=c;b.dataset.noI18n='';return b;
 }
 const cases=()=>{for(const b of pad?.querySelectorAll('[data-key]')||[]){const c=b.dataset.key;b.textContent=!signs&&upper?c==='ß'?'ẞ':c.toLocaleUpperCase(lang):c}const s=pad?.querySelector('.is-shift');if(s){s.setAttribute('aria-pressed',String(upper));s.classList.toggle('is-locked',locked)}};
 function draw(){
  const set=signs?SIGNS:rows,letters=x=>[...x].map(letter);
  const back=key(t('Löschen','Delete'),held=>{put('','deleteContentBackward');auto();cases();if(!held)return;stop();hold=w.setTimeout(()=>{hold=w.setInterval(()=>put('','deleteContentBackward'),70)},450)},'is-wide',BACK);back.dataset.keyDo='back';
  for(const type of ['pointerup','pointercancel','pointerleave'])back.addEventListener(type,stop);
  const shift=key(t('Großbuchstaben','Capital letters'),()=>{const now=Date.now(),twice=now-shiftAt<350;shiftAt=now;if(locked){locked=upper=false}else if(twice)locked=upper=true;else upper=!upper;cases()},'is-wide is-shift',SHIFT);shift.dataset.keyDo='shift';
  const other=key(signs?'ABC':'123',()=>{signs=!signs;draw()},'is-wide');other.setAttribute('aria-label',signs?t('Buchstaben','Letters'):t('Ziffern und Zeichen','Numbers and signs'));other.dataset.keyDo='signs';
  const hide=key(t('Tastatur schließen','Close Keyboard'),close,'',HIDE),space=key(t('Leerzeichen','Space Bar'),()=>{put(' ','insertText')},'is-space',' '),ok=key(t('Fertig','Done'),()=>{settle(field);close()},'is-done');
  hide.dataset.keyDo='close';space.dataset.keyDo='space';ok.dataset.keyDo='done';
  pad.replaceChildren(...(!signs&&set[3]?[line(...letters(set[3]))]:[]),line(...letters(set[0])),line(...letters(set[1])),line(...(signs?[]:[shift]),...letters(set[2]),back),line(other,hide,letter(','),space,letter('.'),ok));cases();size();
 }
 const size=()=>{if(!pad)return;box.style.setProperty('--wall-keys',pad.offsetHeight+'px');
  // Only the window scrolls, and only as far as the field needs. The page below never moves.
  if(field?.isConnected&&box.scrollHeight>box.clientHeight){const a=field.getBoundingClientRect(),b=box.getBoundingClientRect();if(a.bottom>b.bottom-8)box.scrollTop+=a.bottom-b.bottom+8;else if(a.top<b.top+8)box.scrollTop-=b.top+8-a.top}};
 function open(n){
  field=n;claim(n);dirty=false;signs=false;locked=false;auto();
  if(!pad){pad=make('div','wall-keys');pad.setAttribute('role','group');pad.setAttribute('aria-label',t('Tastatur','Keyboard'));for(const type of ['mousedown','pointerdown','touchstart'])pad.addEventListener(type,e=>{if(type!=='touchstart')e.preventDefault();e.stopPropagation()},{passive:type==='touchstart'});box.append(pad);box.classList.add('has-keys')}
  draw();
 }
 function close(){stop();pad?.remove();pad=null;box.classList.remove('has-keys');box.style.removeProperty('--wall-keys')}
 const real=e=>e.composedPath?.()[0]||e.target;
 const focus=e=>{const n=real(e);if(takesKeys(n)){if(n!==field||!pad)open(n)}else if(n!==field&&!pad?.contains(n))leave(n)};
 // The window grows when the keys go. That waits until the finger is up, or the button it wants would move away from it.
 const leave=n=>{field=null;const go=()=>{if(!field)close()};if(down)w.addEventListener('pointerup',()=>w.setTimeout(go,60),{once:true});else go()};
 // The field may be drawn anew while somebody types in the window. Then the keys belong to nobody and go.
 const left=e=>{settle(real(e))},tap=e=>{const n=real(e);if(takesKeys(n)&&!pad&&n.getRootNode().activeElement===n)open(n)},up=()=>{down=false},ready=e=>{down=true;const n=real(e);if(takesKeys(n))claim(n)};
 const typed=()=>{if(!locked&&upper){upper=false;cases()}},watch=new w.MutationObserver(()=>{for(const n of kept.keys())if(!n.isConnected)kept.delete(n);if(field&&!field.isConnected){field=null;close()}else if(pad&&!pad.isConnected){box.append(pad)}});
 box.addEventListener('focusin',focus);box.addEventListener('focusout',left);box.addEventListener('click',tap);box.addEventListener('pointerdown',ready,true);box.addEventListener('keydown',typed);w.addEventListener('pointerup',up,true);w.addEventListener('pointercancel',up,true);w.addEventListener('resize',size);watch.observe(box,{childList:true,subtree:true});
 const now=box.getRootNode().activeElement;if(box.contains(now)&&takesKeys(now))open(now);
 return ()=>{close();watch.disconnect();box.removeEventListener('focusin',focus);box.removeEventListener('focusout',left);box.removeEventListener('click',tap);box.removeEventListener('pointerdown',ready,true);box.removeEventListener('keydown',typed);w.removeEventListener('pointerup',up,true);w.removeEventListener('pointercancel',up,true);w.removeEventListener('resize',size);for(const [n,mode] of kept)mode===null?n.removeAttribute('inputmode'):n.setAttribute('inputmode',mode);kept.clear();field=null};
}
