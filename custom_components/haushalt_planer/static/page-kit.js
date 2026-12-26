// Small building blocks for a page with forms of its own: rows, sections and fields that write into one draft and
// never redraw while somebody types. The look comes from the care-* rules in design-rules.js.
import {el,button} from './wall-widgets.js?v=0.91.0-beta.10';
import {rowMenu} from './menu-ui.js?v=0.91.0-beta.10';

export const label=(node,text)=>{node.setAttribute('aria-label',text);return node};
export const icon=(b,name)=>{b.dataset.menuIcon=name;return b};
export const hint=(p,text)=>el(p,'p',text,'care-hint');
export const section=(p,title,...rows)=>{const s=el(p,'section',null,'care-section');if(title)s.append(el(p,'h2',title));s.append(...rows.filter(Boolean));return s};
export const foot=(p,...x)=>{const f=el(p,'div',null,'care-footer');f.append(...x.filter(Boolean));return f};
export const row=(p,copy,actions=[])=>{const n=el(p,'div',null,'care-row'),c=el(p,'div',null,'care-copy');c.append(...copy.filter(Boolean));n.append(c);const list=actions.filter(Boolean);if(list.length){const a=el(p,'div',null,'care-actions');a.append(...list);n.append(a)}return n};
export const more=(p,t,name,items)=>rowMenu(p,t('Weitere Aktionen: ','More actions: ')+name,items.filter(Boolean));
export const problem=(p,text)=>text?[Object.assign(el(p,'p',text,'error'),{role:'alert'})]:[];
export function fold(p,title,open,...rows){const d=el(p,'details',null,'care-more');d.open=open;d.append(el(p,'summary',title),...rows.flat().filter(Boolean));return d}

/** r: {dirty,error} of the page, d: the draft. view: class of the page, so that an old problem disappears while typing. */
export function fields(p,r,d,view){
 const touch=()=>{r.dirty=true;if(r.error){r.error='';p.shadowRoot.querySelector('.'+view+' .error')?.remove()}};
 const redraw=sel=>{p.render();if(sel)p.shadowRoot.querySelector(sel)?.focus({preventScroll:true})};
 const hold=(n,set,again)=>{for(const type of ['input','change'])n.addEventListener(type,e=>{e.stopPropagation();set();touch();if(again&&type==='change')redraw('[data-kit="'+n.dataset.kit+'"]')});return n};
 const field=(text,node,help='')=>{const l=el(p,'label',text);l.append(node);if(help)l.append(el(p,'small',help));return l};
 const input=(key,type='text',attrs={},at=d,tag='',again=false)=>{const i=el(p,'input');i.type=type;i.dataset.kit=key+tag;Object.assign(i,attrs);i.value=at[key]??'';return hold(i,()=>{at[key]=type==='number'?(i.value===''?'':Number(i.value)):i.value},again)};
 const area=(key,attrs={},at=d)=>{const i=el(p,'textarea');i.dataset.kit=key;i.rows=3;Object.assign(i,attrs);i.value=at[key]??'';return hold(i,()=>{at[key]=i.value})};
 const select=(key,options,again=false,at=d,tag='')=>{const s=el(p,'select');s.dataset.kit=key+tag;for(const [v,n] of options){const o=el(p,'option',n);o.value=v;s.append(o)}s.value=String(at[key]);return hold(s,()=>{at[key]=typeof at[key]==='number'?Number(s.value):s.value},again)};
 const toggle=(key,text,help='',again=false,at=d)=>{const l=el(p,'label',null,'checkline setting-switch'),i=el(p,'input');i.type='checkbox';i.setAttribute('role','switch');i.dataset.kit=key;i.checked=!!at[key];hold(i,()=>{at[key]=i.checked},again);l.append(i,el(p,'span',text));return help?[l,el(p,'small',help,'care-hint')]:[l]};
 const chips=(name,options,has,flip,mark=null)=>{const g=el(p,'div',null,'care-chips');g.setAttribute('role','group');g.setAttribute('aria-label',name);for(const [v,n] of options){const b=button(p,'',()=>{flip(v);touch();redraw('[data-kit-chip="'+v+'"]')});if(mark){const dot=mark(v);if(dot)b.append(dot)}b.append(el(p,'span',n));b.dataset.kitChip=v;b.setAttribute('aria-pressed',String(!!has(v)));g.append(b)}return g};
 const grid=(...n)=>{const g=el(p,'div',null,'care-fields');g.append(...n.flat().filter(Boolean));return g};
 const part=(title,...n)=>{const s=el(p,'div',null,'care-part');if(title)s.append(el(p,'h3',title));s.append(...n.flat().filter(Boolean));return s};
 return {field,input,area,select,toggle,chips,grid,part,redraw,touch};
}
