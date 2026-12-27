// A form that is drawn again after a choice stays as the person left it: opened parts stay open,
// the field they just used stays under their finger, and the focus goes back to it.
const MENUS='.task-options,.page-more,.header-more,.row-menu,.nav-group';
const text=n=>(n?.textContent||'').replace(/\s+/g,' ').trim().slice(0,80);
const fieldKey=n=>[n.localName,n.type||'',n.name||'',n.getAttribute('aria-label')||'',...Object.entries(n.dataset).filter(([k])=>k!=='lookPicker').flat()].join('|');
// The title of a part may count what is inside it, so numbers do not belong to its name.
const partKey=n=>[n.className,n.id,...Object.entries(n.dataset).flat(),text(n.querySelector(':scope>summary')?.querySelector('strong,b,span')||n.querySelector(':scope>summary')).replace(/[\d/]+/g,'#')].join('|');
function numbered(all,key){const seen=new Map(),out=new Map();for(const n of all){const k=key(n),i=seen.get(k)||0;seen.set(k,i+1);out.set(k+'#'+i,n)}return out}
const FIELDS='input,select,textarea,button,summary';
const editing=p=>p.tab==='settings'||p.tab==='locked'?'':p.taskFocusId&&p.draft?'task|'+p.taskFocusId:p.hasActiveEditor?.()?'editor|'+p.tab:'';
const scroller=n=>{for(let x=n;x;x=x.assignedSlot||x.parentElement||x.getRootNode?.()?.host||null){if(x.scrollHeight>x.clientHeight+1&&/auto|scroll/.test(x.ownerDocument.defaultView.getComputedStyle(x).overflowY))return x}return n.ownerDocument.scrollingElement};
export function holdForm(p){
 const place=editing(p),main=p.shadowRoot?.querySelector('main');if(!place||!main)return null;
 const parts=numbered(main.querySelectorAll('details:not('+MENUS+')'),partKey),open=[...parts].filter(([,n])=>n.open).map(([k])=>k);
 const used=p.shadowRoot.activeElement,anchor=used&&main.contains(used)&&used.matches(FIELDS)?used:null;
 let key='',top=0;if(anchor){top=anchor.getBoundingClientRect().top;for(const [k,n] of numbered(main.querySelectorAll(FIELDS),fieldKey))if(n===anchor){key=k;break}}
 return ()=>{
  const now=p.shadowRoot?.querySelector('main');if(!now||now===main&&anchor?.isConnected||editing(p)!==place||p.activeDialog)return;
  const next=numbered(now.querySelectorAll('details:not('+MENUS+')'),partKey);for(const k of open){const n=next.get(k);if(n&&!n.open)n.open=true}
  const field=key&&numbered(now.querySelectorAll(FIELDS),fieldKey).get(key);if(!field)return;
  const box=field.getBoundingClientRect();if(!box.height)return;
  const by=box.top-top;if(Math.abs(by)>1)scroller(field).scrollTop+=by;
  const holder=p.shadowRoot.activeElement;if(!holder&&!field.disabled)field.focus({preventScroll:true});
 };
}

/** Whoever works with the keyboard stays on the button they pressed, even when the page behind it is drawn again. */
export function holdFocus(p){
 const main=p.shadowRoot?.querySelector('main'),used=p.shadowRoot?.activeElement;if(!main||!used||!main.contains(used)||!used.matches(FIELDS))return null;
 const name=n=>fieldKey(n)+(Object.keys(n.dataset).length||n.getAttribute('aria-label')?'':'|'+text(n)),tab=p.tab;let key='';
 for(const [k,n] of numbered(main.querySelectorAll(FIELDS),name))if(n===used){key=k;break}
 return ()=>{
  const now=p.shadowRoot?.querySelector('main');if(!key||!now||p.tab!==tab||p.activeDialog||p.wallMode||p.shadowRoot.activeElement)return;
  const next=numbered(now.querySelectorAll(FIELDS),name).get(key);if(next&&!next.disabled&&next.checkVisibility?.())next.focus({preventScroll:true});
 };
}

/** After the window got lower, for example with a keyboard, the field somebody writes in stays between the header and the bar below. */
export function keepFieldSeen(p){
 let field=p.shadowRoot?.activeElement;while(field?.shadowRoot?.activeElement)field=field.shadowRoot.activeElement;
 const w=p.ownerDocument?.defaultView,main=p.shadowRoot?.querySelector('main');if(!w||!field||!main?.contains(field)||p.activeDialog||!field.matches('input:not([type=checkbox]):not([type=radio]):not([type=button]),select,textarea'))return false;
 const vv=w.visualViewport,box=field.getBoundingClientRect(),shown=n=>n?.checkVisibility?.()?n.getBoundingClientRect():null,
  bar=shown(p.shadowRoot.querySelector('.mobile-dock')),head=shown(p.shadowRoot.querySelector('header')),end=(vv?vv.offsetTop+vv.height:w.innerHeight);
 const top=Math.max(vv?.offsetTop||0,head&&head.top<=1&&head.bottom>0?head.bottom:0)+8,bottom=(bar&&bar.top<end&&bar.top>end/2?Math.min(end,bar.top):end)-8;
 if(!box.height||box.top>=top&&box.bottom<=bottom)return false;
 const by=box.height>bottom-top||box.top<top?box.top-top:box.bottom-bottom;
 scroller(field).scrollTop+=by;return true;
}
