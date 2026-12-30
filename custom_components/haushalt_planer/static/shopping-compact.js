// The compact shopping page (0.93): the same list, the same buttons and the same rules, only closer together.
// What is on the page already is moved, not built again. Ticking, dragging, suggestions and shopping mode stay as they are.
import {el,button} from './wall-widgets.js?v=0.93.0-beta.7';
import {own} from './flat-cards.js?v=0.93.0-beta.7';
import {label} from './page-kit.js?v=0.93.0-beta.7';
import {rowMenu} from './menu-ui.js?v=0.93.0-beta.7';
import {displayDate} from './design-system.js?v=0.93.0-beta.7';
import {serverMessage} from './server-messages.js?v=0.93.0-beta.7';
import {grocerySearch,parseShoppingAmount} from './experience-ui.js?v=0.93.0-beta.7';
import {cardWindow,numbersWindow,productsWindow} from './shopping-windows.js?v=0.93.0-beta.7';
import {hasPicture,itemKey,loadItemPictures,pictureOf,showPicture} from './item-pictures.js?v=0.93.0-beta.7';

const states=new WeakMap(),bound=new WeakSet();
function stateOf(p){
 const scope=JSON.stringify([p.hass?.user?.id,p.accessEpoch,p.shoppingSource,p.kitchenListId()]);let r=states.get(p);
 if(r?.scope!==scope){r={scope,many:false,text:'',error:'',q:'',cats:new Set(),stores:new Set()};states.set(p,r)}
 return r;
}
const svg=d=>'<svg class="cs-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+d+'"/></svg>';
const ICON={staple:'M9 4h6l-1 6 3 3v2H7v-2l3-3-1-6ZM12 15v5',recurring:'M4 11a7 7 0 0 1 12-4l3 3M19 5v5h-5M20 13a7 7 0 0 1-12 4l-3-3M5 19v-5h5',search:'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM15.5 15.5 20 20',tag:'M4 4h7l9 9-7 7-9-9V4ZM8 8h.1',store:'M4 9l1.5-5h13L20 9M4 9v1a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0A2.7 2.7 0 0 0 20 10V9H4ZM5.5 13v7h13v-7',star:'M12 4l2.4 5 5.6.7-4.1 3.8 1.1 5.5-5-2.8-5 2.8 1.1-5.5L4 9.7l5.6-.7L12 4Z',swap:'M4 9h15M15 5l4 4-4 4M20 15H5M9 11l-4 4 4 4'};

/** One line of what somebody typed: "Milk 2 l", "3x Crisps" or "Milk | 2 l". A name that is known as it is stays whole. */
export function itemLine(raw,known=()=>false){
 const line=String(raw??'').replace(/^\s*(?:[•*–-]\s+|\[[ xX]?\]\s*|\d+[.)]\s+)/,'').replace(/\s+/g,' ').trim();if(!line)return null;
 const bar=/^(.*?)\s*\|\s*(.*)$/.exec(line);if(bar)return bar[1]?{name:bar[1],quantity:bar[2]}:null;
 if(known(line))return {name:line,quantity:''};
 let m=/^(\d+)\s*[x×]\s*(\S.*)$/iu.exec(line);if(m)return {name:m[2],quantity:m[1]};
 m=/^(\d+(?:[.,]\d+)?\s?[\p{L}]+\.?)\s+(\S.*)$/u.exec(line);if(m&&parseShoppingAmount(m[1].replace(/\.$/,'')))return {name:m[2],quantity:m[1]};
 m=/^(\d+(?:[.,]\d+)?)\s+(\p{L}.*)$/u.exec(line);if(m&&parseShoppingAmount(m[1]))return {name:m[2],quantity:m[1]};
 m=/^(\S.*?)[\s,:]+(\d+(?:[.,]\d+)?(?:\s?\p{L}+\.?)?)$/u.exec(line);if(m&&parseShoppingAmount(m[2].replace(/\.$/,'')))return {name:m[1].replace(/[,:]$/,''),quantity:m[2]};
 return {name:line,quantity:''};
}
const best=(p,t,name)=>{const hit=grocerySearch(name,t('de','en'),p.data.shopping_products||[],1,p.data.shopping||[])[0];return hit&&itemKey(hit.name)===itemKey(name)?hit:null};
/** All lines as items. What was chosen below the field counts for all, else the household and the catalogue know the place. */
export function itemLines(p,t,text,{category='other',custom_category='',supermarket='',for_person=''}={}){
 const seen=new Set(),out=[];
 for(const raw of text.split(/\r?\n/)){
  const x=itemLine(raw,name=>!!best(p,t,name));if(!x)continue;const key=JSON.stringify([itemKey(x.name),x.quantity.toLowerCase()]);if(seen.has(key))continue;seen.add(key);
  if(x.name.length>120||x.quantity.length>60)throw Error('long');
  const product=(p.data.shopping_products||[]).find(y=>itemKey(y.name)===itemKey(x.name)),free=category==='other'&&!custom_category;
  out.push({...x,category:free?product?.category||best(p,t,x.name)?.category||'other':category,custom_category:free?product?.custom_category||'':custom_category,supermarket:supermarket||product?.supermarket||'',for_person,note:'',list_id:p.kitchenListId()});
 }
 if(!out.length||out.length>100)throw Error('count');return out;
}

/** A small window right below its button. Only one is open at a time. */
function pop(p,name,cls,...body){
 const box=el(p,'details',null,'cs-pop '+cls),head=el(p,'summary',null,'cs-chip'),text=el(p,'span',name),inner=el(p,'div',null,'cs-pop-body');
 box.name='cs-pop';head.append(text);inner.append(...body);box.append(head,inner);return {box,head,text,inner};
}
function bind(p){
 const root=p.shadowRoot;if(bound.has(root))return;bound.add(root);const open=()=>[...root.querySelectorAll('.cs-pop[open]')];
 root.addEventListener('pointerdown',e=>{const path=e.composedPath();for(const x of open())if(!path.includes(x))x.open=false},true);
 root.addEventListener('keydown',e=>{if(e.key!=='Escape')return;for(const x of open()){e.stopPropagation();x.open=false;x.querySelector('summary').focus({preventScroll:true})}});
}
/** The page is drawn again now and then. Whoever types into one of our fields goes on typing. */
export function holdFocus(p){
 const at=p.shadowRoot?.activeElement,id=at?.dataset?.cs;if(!id)return null;const from=at.selectionStart,to=at.selectionEnd;
 return ()=>{const n=p.shadowRoot.querySelector('[data-cs="'+CSS.escape(id)+'"]');if(!n)return;const closed=n.closest('details:not([open])');if(closed)closed.open=true;n.focus({preventScroll:true});if(typeof from==='number')try{n.setSelectionRange(from,to)}catch{}};
}
const can=(p,action)=>p.accessAllowed?.(action)!==false;
const allItems=p=>(p.data.shopping||[]).filter(x=>(x.list_id||'')===p.kitchenListId());
const find=(p,id)=>[...(p.data.shopping||[]),...(p.data.shopping_waiting||[])].find(x=>x.id===id);

export function clicked(p,t,hit,compact){
 if(!hit||p.shoppingSource!=='local')return false;const {action,id}=hit.dataset;
 if(action==='shopping-edit'&&can(p,'shopping_card')){const item=find(p,id);if(!item||!compact&&!(p.data.shopping_waiting||[]).includes(item))return false;if(!p.busy)cardWindow(p,t,{kind:'item',row:item});return true}
 return false;
}

export function arrange(p,t,main,{compact,classic}){
 bind(p);loadItemPictures(p);const local=p.shoppingSource==='local';
 const back=local?waitingCard(p,t):null;
 if(back){const after=main.querySelector('.shopping-list-content');after?.append(back)}
 if(!compact)return;
 const r=stateOf(p);main.classList.add('cs');
 const bar=head(p,t,main,local);if(local)editor(p,t,main,r,bar);
 rows(p,t,main,local);filterCard(p,t,main,r,local);foot(p,t,main,classic);
}

function head(p,t,main,local){
 const intro=main.querySelector('.pageintro'),toolbar=main.querySelector('.shopping-workflow-toolbar'),more=intro?.querySelector('.page-more'),bar=el(p,'div',null,'cs-bar'),tools=el(p,'div',null,'cs-tools'),where=el(p,'div',null,'cs-where');
 // The title line keeps the page menu. Favourites and the start of a trip stand next to it.
 if(local&&toolbar&&intro){
  const fav=button(p,t('Favoriten','Favourites'),()=>productsWindow(p,t,{favourites:true}));fav.className='cs-favs';fav.insertAdjacentHTML('afterbegin',svg(ICON.star));
  toolbar.prepend(fav);if(more)more.before(toolbar);else intro.append(toolbar);
 }
 const counts=main.querySelector('.shopping-counts');if(counts&&intro)intro.querySelector(':scope>div')?.append(counts);
 // The three ways to bring more in: receipt, barcode, prices.
 const ways=[...main.querySelectorAll('[data-scan-section]'),...main.querySelectorAll('.pageintro [data-household-tools=shopping],.shopping-tools [data-household-tools=shopping]')];
 for(const b of ways){b.classList.remove('hp-primary');tools.append(b)}
 main.querySelector('.shopping-editor .look-pick')?.remove();main.querySelector(':scope>.shopping-tools')?.remove();main.querySelector('[data-look-batch]')?.remove();main.querySelector('.experience-shopping-batch')?.remove();
 const pick=(select,name)=>{const old=select.closest('label'),box=el(p,'label',name,'cs-field');box.append(select);old?.remove();return box};
 const source=main.querySelector('[data-shopping-source]'),list=main.querySelector('[data-kitchen-list]'),fresh=main.querySelector('[data-action=shopping-refresh]'),add=main.querySelector('[data-action=kitchen-list-new]');
 if(source&&source.options.length>1)where.append(pick(source,t('Quelle','Source')));
 if(list)where.append(pick(list,t('Liste','List')));
 if(add&&can(p,'list_add')){add.className='cs-quiet';add.textContent=t('+ Liste','+ List');where.append(add)}
 if(fresh){fresh.className='cs-quiet';where.append(fresh)}
 if(tools.children.length)bar.append(tools);bar.append(where);
 const hint=main.querySelector('.shopping-workflow-hint'),top=hint||main.querySelector('.studio-toolbar')||intro;top.after(bar);return bar;
}

function editor(p,t,main,r,bar){
 const card=main.querySelector('.shopping-quick'),extras=card?.querySelector('.shopping-extra'),line=card?.querySelector('.shopping-add-line');if(!card||!extras||!line)return;
 const f=key=>card.querySelector('[data-shopping-field="'+key+'"]'),top=el(p,'div',null,'cs-top'),side=el(p,'section',null,'cs-side'),chips=el(p,'div',null,'cs-chips');
 const mode=main.classList.contains('experience-shopping-focus'),mark=[...main.querySelectorAll('.shopping-workspace-main')].flatMap(x=>[...x.childNodes]).find(n=>n.nodeType===8&&n.data==='shopping editor position');
 bar.after(top);if(mark)top.append(mark);if(!mode)top.append(card);top.append(side);
 // Each choice shows what was chosen on its own button.
 const quantity=f('quantity'),amount=card.querySelector('.grocery-amount-control'),label_=n=>n?.closest('label');
 if(quantity){
  const q=pop(p,t('Menge','Quantity'),'cs-amount',...[amount,label_(quantity)].filter(Boolean)),sync=()=>{q.text.textContent=quantity.value||t('Menge','Quantity');q.text.toggleAttribute('data-no-i18n',!!quantity.value);q.head.toggleAttribute('data-chosen',!!quantity.value)};
  quantity.addEventListener('input',sync);sync();chips.append(q.box);
 }
 const choice=(key,name,none)=>{
  const select=f(key);if(!select)return;const box=el(p,'label',null,'cs-pick cs-chip'),text=el(p,'span'),sync=()=>{const o=select.selectedOptions[0],set=select.value!==none;text.textContent=set?o?.textContent:name;text.toggleAttribute('data-no-i18n',set&&key==='supermarket');box.toggleAttribute('data-chosen',set)};
  label(select,name);select.closest('label').remove();box.append(text,select);for(const type of ['input','change'])select.addEventListener(type,sync);sync();chips.append(box);
 };
 choice('category',t('Kategorie','Category'),'other');choice('supermarket',t('Supermarkt','Supermarket'),'');
 const rest=['note','custom_category','list_id','for_person'].map(f).filter(Boolean),more=pop(p,t('Mehr','More'),'cs-rest',...rest.map(label_));
 const mark_=()=>more.head.toggleAttribute('data-chosen',rest.some(n=>n.dataset.shoppingField==='list_id'?n.value!==p.kitchenListId():!!n.value));for(const n of rest)for(const type of ['input','change'])n.addEventListener(type,mark_);mark_();chips.append(more.box);
 const clear=card.querySelector('.shopping-cancel');if(clear)chips.append(clear);
 extras.remove();card.querySelector('.experience-shopping-tools')?.remove();card.append(chips);
 if(can(p,'shopping_add_many'))several(p,t,r,card,line,f);
 const open=(name,run)=>{const b=button(p,name,run);b.className='look-link';return b};
 // The numbers were counted for the page already.
 const numbers=[...main.querySelectorAll('.shopping-workspace-side details')].find(x=>x.querySelector(':scope>.kitchen-stats-row')||!x.dataset.shoppingManagement);
 side.append(open(t('Produkte & Favoriten','Products & Favourites'),()=>productsWindow(p,t)));if(numbers)side.append(open(t('Zahlen zu dieser Liste','Numbers for This List'),()=>numbersWindow(p,t,numbers)));
 main.querySelector('.shopping-workspace-side')?.remove();
}

/** The checkbox next to the field turns it into a list: one item per line. */
function several(p,t,r,card,line,f){
 const field=line.querySelector('label'),save=line.querySelector('[data-action=shopping-save]'),box=el(p,'label',null,'cs-many'),check=el(p,'input'),area=el(p,'textarea'),wrap=el(p,'label',null,'cs-lines'),add=button(p,t('Hinzufügen','Add'),()=>void send(),'active');
 check.type='checkbox';check.checked=r.many;check.dataset.cs='many';box.append(check,el(p,'span',t('Mehrere','Multiple')));area.rows=5;area.maxLength=8000;area.value=r.text;area.dataset.cs='lines';area.placeholder=t('Milch 2 l\nEier 10\nBrot','Milk 2 l\nEggs 10\nBread');
 wrap.append(el(p,'span',t('Artikel hinzufügen, einer pro Zeile','Add Items, One per Line')),area);add.dataset.csMany='';const told=el(p,'p',null,'cs-told');told.setAttribute('role','status');
 const sync=()=>{field.hidden=save.hidden=r.many;wrap.hidden=add.hidden=!r.many;card.toggleAttribute('data-many',r.many);add.disabled=p.busy||!r.text.trim();told.textContent=r.many?r.error:'';told.hidden=!told.textContent};
 for(const type of ['input','change','keydown'])area.addEventListener(type,e=>e.stopPropagation());
 area.addEventListener('input',()=>{r.text=area.value;r.error='';sync()});area.addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();void send()}});
 check.addEventListener('change',e=>{
  e.stopPropagation();r.many=check.checked;const name=f('name');
  // What stands in one field goes along to the other.
  if(r.many&&!r.text&&name.value.trim()){r.text=area.value=name.value;name.value='';p.shoppingDraft.name='';name.dispatchEvent(new Event('input',{bubbles:true,composed:true}))}
  sync();(r.many?area:name).focus({preventScroll:true});
 });
 async function send(){
  if(p.busy||p.activeDialog||!r.text.trim())return;let items;const d=p.shoppingDraft||{};
  try{items=itemLines(p,t,r.text,d)}catch(e){r.error=e.message==='long'?t('Ein Name ist zu lang. Höchstens 120 Zeichen.','One name is too long. 120 characters at most.'):t('Bitte 1 bis 100 Artikel eintragen.','Please enter 1 to 100 items.');return sync()}
  if(d.list_id!==undefined)for(const x of items)x.list_id=d.list_id;if(d.note)for(const x of items)x.note=d.note;
  const had=new Set((p.data.shopping||[]).map(x=>x.id));p.busy=true;sync();
  try{
   p.data=await p.request('change',{action:'shopping_add_many',items});const n=p.data.shopping.filter(x=>!had.has(x.id)).length;r.text='';r.error='';p.shoppingDraft=p.blankShopping();p.error='';
   p.notice=!n?t('Steht alles schon auf der Liste.','Everything is on the list already.'):n===1?t('1 Artikel hinzugefügt.','1 item added.'):n+' '+t('Artikel hinzugefügt.','items added.');
  }catch(e){r.error=serverMessage(p,e)}
  p.busy=false;p.renderInPlace();p.shadowRoot.querySelector('[data-cs=lines]')?.focus({preventScroll:true});
 }
 field.after(wrap,box);save.after(add);line.after(told);sync();
}

const everyText=(t,n)=>n===1?t('Kommt jeden Tag wieder','Comes back every day'):n===7?t('Kommt jede Woche wieder','Comes back every week'):t('Kommt alle','Comes back every')+' '+n+' '+t('Tage wieder','days');
function rows(p,t,main,local){
 const items=new Map((p.shoppingItems()||[]).map(x=>[String(x.id),x]));
 for(const row of main.querySelectorAll('.shopping-row')){
  const box=row.querySelector('[data-shopping-toggle]'),item=items.get(box?.dataset.shoppingToggle),text=row.querySelector('.shopping-item-text')||row.querySelector('.taskcheck>span'),name=text?.querySelector('strong');if(!item||!name)continue;
  row.dataset.csName=item.name;
  if(!local)continue;
  if(item.repeat){const mark=el(p,'span',null,'cs-repeat');mark.innerHTML=svg(ICON[item.repeat]||'');const say=item.repeat==='staple'?t('Immer im Haus','Always in the house'):everyText(t,item.repeat_days);mark.title=say;mark.setAttribute('role','img');label(mark,say);name.append(mark)}
  if(row.classList.contains('done')&&item.supermarket&&!text.querySelector('.cs-store'))name.after(own(el(p,'small',item.supermarket,'cs-store')));
  if(!hasPicture(p,item.name))continue;
  // A tap on the picture shows it large. The keyboard finds the same in the menu of the row.
  const pic=el(p,'span',null,'cs-pic');pic.dataset.itemPicture=itemKey(item.name);pic.append(pictureOf(p,item.name));pic.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();showPicture(p,t,item.name)});box.after(pic);
  const menu=row.querySelector('.focused-row-menu');if(menu){const b=button(p,t('Bild ansehen','View Picture'),()=>showPicture(p,t,item.name));b.dataset.menuIcon='image';menu.prepend(b)}
 }
}

function filterCard(p,t,main,r,local){
 const all=local?allItems(p):p.shoppingItems()||[],stack=main.querySelector('.shopping-workspace')||main.querySelector('.shopping-list-content');if(!all.length||!stack)return;
 const card=el(p,'section',null,'cs-filter'),find_=el(p,'label',null,'cs-search'),input=el(p,'input'),line=el(p,'div',null,'cs-chips'),told=el(p,'p',null,'cs-told'),none=el(p,'section',null,'cs-none'),reset=button(p,t('Filter zurücksetzen','Reset Filter'),()=>{r.q=input.value='';r.cats.clear();r.stores.clear();for(const x of card.querySelectorAll('input[type=checkbox]'))x.checked=false;apply();input.focus({preventScroll:true})});
 input.type='search';input.dataset.cs='filter';input.value=r.q;input.placeholder=t('Tippen zum Filtern …','Type to filter …');input.autocomplete='off';label(input,t('Liste filtern','Filter the list'));find_.innerHTML=svg(ICON.search);find_.append(input);told.setAttribute('role','status');reset.className='cs-quiet';
 none.append(el(p,'p',t('Kein Artikel passt zu diesem Filter.','No item matches this filter.')));none.hidden=true;
 for(const type of ['input','change','keydown'])input.addEventListener(type,e=>e.stopPropagation());
 input.addEventListener('input',()=>{r.q=input.value;apply()});input.addEventListener('keydown',e=>{if(e.key==='Escape'&&r.q){e.preventDefault();r.q=input.value='';apply()}});
 const cat=x=>x.custom_category?'own:'+x.custom_category:x.category||'other',names=new Map(p.shoppingCategories()),store=x=>x.supermarket||'',marks=[];
 const choose=(name,icon,set,options)=>{
  for(const v of [...set])if(!options.some(o=>o[0]===v))set.delete(v);if(options.length<2)return;
  const list=el(p,'div',null,'cs-options');list.setAttribute('role','group');label(list,name);const x=pop(p,name,'cs-choose',list);x.head.insertAdjacentHTML('afterbegin',svg(icon));
  for(const [value,text,mine] of options){const l=el(p,'label',null,'cs-option'),c=el(p,'input'),s=el(p,'span',text);if(mine)own(s);c.type='checkbox';c.checked=set.has(value);c.dataset.cs=name+':'+value;for(const type of ['input','change'])c.addEventListener(type,e=>e.stopPropagation());c.addEventListener('change',()=>{c.checked?set.add(value):set.delete(value);apply()});l.append(c,s,el(p,'small',options.count(value)));list.append(l)}
  marks.push(()=>{x.text.textContent=name+(set.size?' · '+set.size:'');x.head.toggleAttribute('data-chosen',set.size>0)});line.append(x.box);
 };
 const options=(key,name,mine)=>{const seen=new Map();for(const x of all)seen.set(key(x),(seen.get(key(x))||0)+1);const out=[...seen.keys()].map(v=>[v,name(v),mine(v)]).sort((a,b)=>(a[0]===''||a[0]==='other')-(b[0]===''||b[0]==='other')||String(a[1]).localeCompare(String(b[1])));out.count=v=>seen.get(v);return out};
 if(local){choose(t('Kategorien','Categories'),ICON.tag,r.cats,options(cat,v=>v.startsWith('own:')?v.slice(4):names.get(v)||v,v=>v.startsWith('own:')));choose(t('Läden','Stores'),ICON.store,r.stores,options(store,v=>v||t('Ohne Supermarkt','No supermarket'),v=>!!v))}
 const byId=new Map(all.map(x=>[String(x.id),x]));
 function apply(){
  const words=r.q.toLocaleLowerCase().split(/\s+/).filter(Boolean),on=words.length||r.cats.size||r.stores.size;let shown=0;
  const fits=x=>words.every(w=>[x.name,x.note,x.quantity].some(v=>String(v||'').toLocaleLowerCase().includes(w)))&&(!r.cats.size||r.cats.has(cat(x)))&&(!r.stores.size||r.stores.has(store(x)));
  for(const row of main.querySelectorAll('.shopping-row')){const x=byId.get(row.querySelector('[data-shopping-toggle]')?.dataset.shoppingToggle),out=on&&x&&!fits(x);row.classList.toggle('cs-out',!!out);if(x&&!out)shown++}
  for(const group of main.querySelectorAll('.shopping-category-group')){
   const live=[...group.querySelectorAll('.shopping-row')].filter(x=>!x.classList.contains('cs-out'));group.classList.toggle('cs-out',!!on&&!live.length);
   for(const h of group.querySelectorAll('.market-category')){let n=h.nextElementSibling,some=false;while(n&&!n.matches('.market-category')){if(n.matches('.shopping-row:not(.cs-out)'))some=true;n=n.nextElementSibling}h.classList.toggle('cs-out',!some)}
   const count=group.querySelector('.market-head>.count');if(count)count.textContent=live.length;
  }
  for(const f of marks)f();none.hidden=!on||shown>0;reset.hidden=!on;told.textContent=on?shown+' '+t('von','of')+' '+all.length+' '+t('Artikeln','items'):'';told.hidden=!on;
 }
 line.append(told,reset);card.append(find_,line);const above=local?null:main.querySelector('.shopping-workspace-main>.shopping-quick');if(above)above.after(card,none);else stack.before(card,none);if(!local)main.querySelector('.shopping-workspace-side')?.remove();apply();
}

/** What repeats and is not due yet. Nothing is forgotten, and nothing stands on the list too early. */
function waitingCard(p,t){
 const list=(p.data.shopping_waiting||[]).filter(x=>(x.list_id||'')===p.kitchenListId()).sort((a,b)=>a.due.localeCompare(b.due));if(!list.length)return null;
 const card=el(p,'section',null,'cs-later'),box=el(p,'div',null,'cs-later-rows'),act=(action,x)=>p.kitchenWrite(action,{id:x.id});card.append(el(p,'h2',t('Kommt wieder auf die Liste','Coming Back Later')),box);
 for(const x of list){
  const row=el(p,'div',null,'cs-later-row'),copy=el(p,'div'),day=el(p,'small'),tools=[];copy.append(own(el(p,'strong',x.name)),day);
  if(x.quantity)day.append(own(el(p,'span',x.quantity)),' · ');day.append(el(p,'span',t('ab','from')+' '+displayDate(x.due)));
  if(can(p,'shopping_wake')){const b=button(p,t('Jetzt auf die Liste','Put on the List Now'),()=>void act('shopping_wake',x));b.dataset.menuIcon='add';tools.push(b)}
  if(can(p,'shopping_card')){const b=button(p,t('Bearbeiten','Edit'),()=>cardWindow(p,t,{kind:'item',row:x}));b.dataset.menuIcon='edit';tools.push(b)}
  if(can(p,'shopping_delete')){const b=button(p,t('Löschen','Delete'),()=>void act('shopping_delete',x));b.dataset.menuIcon='delete';tools.push(b)}
  row.append(copy);if(tools.length)row.append(rowMenu(p,t('Weitere Aktionen: ','More actions: ')+x.name,tools));box.append(row);
 }
 return card;
}

function foot(p,t,main,classic){
 const manage=main.querySelector('[data-shopping-management=lists]'),settings=main.querySelector('[data-store-settings]'),order=main.querySelector('.shopping-store-choice'),old=main.querySelector('.experience-shopping-source');
 if(manage){
  const body=el(p,'div',null,'cs-manage-body');body.append(...[...manage.children].filter(x=>x.localName!=='summary'));if(order)body.append(order);if(settings){settings.className='cs-quiet';body.append(settings)}
  body.querySelector(':scope>.head:empty')?.remove();manage.className='shopping-budget cs-manage';manage.append(body);main.append(manage);
 }
 old?.remove();
 const back=button(p,t('Klassische Ansicht','Classic View'),classic);back.className='cs-back';back.insertAdjacentHTML('afterbegin',svg(ICON.swap));back.dataset.shoppingView='classic';main.append(back);
}
