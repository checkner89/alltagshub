// Long shopping lists stay quick. Ticking an item moves only its own row, the page is drawn again once nobody taps any more.
// Rows far away from the screen are left out by the browser until they come close, see "Long shopping lists" in design-rules.js.
import {updateBasket} from './basket.js?v=0.93.0-beta.2';
const LONG=40,CALM=900;
const waiting=new WeakMap(),heights=new WeakMap();
const mainOf=p=>p.shadowRoot?.querySelector('main'),idOf=row=>row.querySelector('[data-shopping-toggle]')?.dataset.shoppingToggle;
/** Moves one open row into the cart. False when anything is unusual, then the whole page is drawn as always. */
export function tickRow(p,{id,done}){
 const main=mainOf(p);if(!done||p.tab!=='shopping'||p.shoppingSource!=='local'||p.activeDialog||p.wallMode||!main||main.querySelector(':scope>:is(.notice,.error)'))return false;
 const stack=main.querySelector('.shopping-completed-stack'),cart=stack?.querySelector('.shopping-category-group'),row=[...main.querySelectorAll('.shopping-group-stack:not(.shopping-completed-stack) .shopping-row')].find(x=>idOf(x)===String(id));
 const group=row?.closest('.shopping-category-group'),near=n=>n?.classList.contains('shopping-row');
 // The last one of a category takes its heading along, that is for the full page.
 if(!cart||!group||!near(row.previousElementSibling)&&!near(row.nextElementSibling))return false;
 const all=p.shoppingItems().filter(x=>(x.list_id||'')===p.kitchenListId()),place=new Map(all.map((x,i)=>[String(x.id),i])),mine=place.get(String(id)),inCart=all.filter(x=>x.done).length,open=all.length-inCart;
 const counts=main.querySelectorAll('.shopping-counts b'),title=cart.querySelector('h2'),number=group.querySelector('.count'),bar=main.querySelector('.shopping-mode-bar');
 if(mine===undefined||counts.length!==3||!title||!/\(\d+\)/.test(title.textContent))return false;
 row.querySelector('.market-grip')?.remove();row.querySelector('[data-look-market]')?.remove();row.onpointerdown=row.ondragstart=null;row.draggable=false;row.classList.add('done');row.querySelector('[data-shopping-toggle]').checked=true;
 const rows=[...cart.querySelectorAll('.shopping-row')],after=rows.find(x=>place.get(idOf(x))>mine);if(after)after.before(row);else rows.at(-1).after(row);
 counts[0].textContent=open;counts[1].textContent=inCart;title.textContent=title.textContent.replace(/\(\d+\)/,'('+inCart+')');
 if(number)number.textContent=group.querySelectorAll('.shopping-row').length;
 const text=bar?.querySelector('.shopping-mode-text span'),meter=bar?.querySelector('progress');if(text)text.textContent=text.textContent.replace(/\d+ \/ \d+/,inCart+' / '+all.length);if(meter)meter.value=inCart;const fold=stack.querySelector('.shopping-cart-fold');if(fold){fold.hidden=!main.classList.contains('experience-shopping-focus');fold.querySelector('b').textContent=inCart}
 updateBasket(p);later(p);return true;
}
function later(p){
 clearTimeout(waiting.get(p));
 const timer=setTimeout(()=>{waiting.delete(p);if(p.isConnected&&p.tab==='shopping'&&!p.activeDialog&&!p.hasActiveEditor?.())p.renderInPlace()},CALM);timer?.unref?.();waiting.set(p,timer);
}
// The pages with long lists and what one row of them is called.
const TASKS=['.task','[data-toggle]','toggle'],ROWS={shopping:['.shopping-category-group .shopping-row','[data-shopping-toggle]','shoppingToggle'],'my-tasks':TASKS,week:TASKS};
const nameOf=(row,[,sel,key])=>row.querySelector(sel)?.dataset[key];
/** Before a redraw: what every row measured, so that the page keeps its length and nothing moves. */
export function keepRows(p){
 clearTimeout(waiting.get(p));waiting.delete(p);
 const kind=ROWS[p.tab],main=kind?mainOf(p):null;if(!main?.hasAttribute('data-long-list'))return;
 const old=heights.get(p),known=old?.tab===p.tab?old.rows:new Map(),rows=main.querySelectorAll(kind[0]),style=rows.length?getComputedStyle(rows[0]):null,edge=style?parseFloat(style.paddingTop)+parseFloat(style.paddingBottom)||0:0;
 for(const row of rows){const h=row.getBoundingClientRect().height;if(h)known.set(nameOf(row,kind),h-edge-row.clientTop)}
 heights.set(p,{tab:p.tab,rows:known});
}
/** After a redraw: rows that are not on the screen take the height they had. */
export function longList(p,main,tab=p.tab){
 const kind=ROWS[tab],rows=kind?main.querySelectorAll(kind[0]):[];main.toggleAttribute('data-long-list',rows.length>LONG);if(rows.length<=LONG){if(kind)heights.delete(p);return}
 const old=heights.get(p),known=old?.tab===tab?old.rows:null;if(known)for(const row of rows){const h=known.get(nameOf(row,kind));if(h)row.style.containIntrinsicHeight='auto '+h+'px'}
}
