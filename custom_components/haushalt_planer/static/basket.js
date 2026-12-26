// What the shopping list roughly costs. The prices come from own receipts and own products, see basket.py.
import {formatMoney} from './money.js?v=0.91.0-beta.14';
const make=(p,tag,text,name)=>{const n=p.ownerDocument.createElement(tag);if(text!==undefined)n.textContent=text;if(name)n.className=name;return n};
function sums(p){
 const known=p.data?.shopping_prices,out={open:0,cart:0,missing:0,known:0};if(!known||p.shoppingSource!=='local'||p.demoActive)return null;
 for(const x of p.shoppingItems()){if((x.list_id||'')!==p.kitchenListId())continue;const c=known[x.id];if(Number.isInteger(c)){out[x.done?'cart':'open']+=c;out.known++}else if(!x.done)out.missing++}
 return out.known?out:null;
}
function fill(p,t,box){
 const x=sums(p);box.hidden=!x;if(!x)return;const money=c=>formatMoney(c/100,t('de-DE','en-GB')),text=make(p,'div',undefined,'basket-text'),first=make(p,'p'),part=(label,c)=>{const n=make(p,'span'),b=make(p,'b',money(c));b.dataset.noI18n='';n.append(make(p,'span',label),' ',b);return n};
 first.append(part(t('Noch etwa','About'),x.open));if(x.cart)first.append(' ',part(t('Im Wagen etwa','In the cart about'),x.cart));text.append(first);
 if(x.missing){const n=make(p,'small');n.append(make(p,'span',t('Artikel ohne Preis','Items without a price')),' ',make(p,'b',String(x.missing)));text.append(n)}
 const go=make(p,'button',t('Wo ist es günstiger?','Where is it cheaper?'));go.type='button';go.dataset.basketCompare='';go.addEventListener('click',e=>{e.stopPropagation();p.shadowRoot.querySelector('[data-household-tools="shopping"]')?.click()});
 box.replaceChildren(text,go);
}
/** The total stands below the list, like on a receipt. */
export function basketLine(p,t){const box=make(p,'div',undefined,'basket-line');box.basketText=t;fill(p,t,box);return box}
/** After a single tick, without drawing the page again. */
export function updateBasket(p){for(const box of p.shadowRoot?.querySelectorAll('.basket-line')||[])if(box.basketText)fill(p,box.basketText,box)}
/** One shop or two: the answer first, the lists behind it. */
export function basketPlan(p,t,plan,parent){
 if(!plan)return;const money=c=>formatMoney(c/100,t('de-DE','en-GB')),box=make(p,'section',undefined,'basket-plan'),name=x=>{const n=make(p,'span',x);n.dataset.noI18n='';return n},line=(...x)=>{const n=make(p,'p');n.append(...x);return n};
 const amount=c=>{const b=make(p,'b',money(c));b.dataset.noI18n='';return b},list=x=>{const d=make(p,'details'),s=make(p,'summary');s.append(name(x.store),' · ',amount(x.total),' · ',name(String(x.items.length)),' ',make(p,'span',x.items.length===1?t('Artikel','item'):t('Artikel','items')));const ul=make(p,'ul');for(const y of x.items){const li=make(p,'li');li.append(name([y.name,y.quantity].filter(Boolean).join(' · ')),' ',amount(y.cents));ul.append(li)}d.append(s,ul);return d};
 const title=make(p,'h3');title.append(make(p,'span',plan.split?t('Zwei Läden sparen','Two shops save'):t('Am besten alles in einem Laden','Best to buy everything in one shop')));if(plan.split)title.append(' ',amount(plan.split.saving));box.append(title);
 if(plan.split){box.append(line(make(p,'span',t('Alles in einem Laden:','Everything in one shop:')),' ',name(plan.home.store),' ',amount(plan.home.total)),...plan.split.parts.filter(x=>x.items.length).map(list))}
 else box.append(list(plan.home));
 if(plan.home.items.length<plan.count){const n=make(p,'small');n.append(make(p,'span',t('Ohne Preis aus diesem Laden','Without a price from this shop')),' ',make(p,'b',String(plan.count-plan.home.items.length)));box.append(n)}
 parent.append(box);
}
