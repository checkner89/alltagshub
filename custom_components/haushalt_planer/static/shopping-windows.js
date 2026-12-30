// The windows of the compact shopping page (0.93): everything about one item, the products a household knows, the numbers.
import {el,button} from './wall-widgets.js?v=0.93.0-beta.7';
import {own} from './flat-cards.js?v=0.93.0-beta.7';
import {label} from './page-kit.js?v=0.93.0-beta.7';
import {askWindow} from './trip-window.js?v=0.93.0-beta.7';
import {ownerOn} from './household-words.js?v=0.93.0-beta.7';
import {storeBadgeHTML,storeKey} from './store-badges.js?v=0.93.0-beta.7';
import {householdStores} from './store-pictures.js?v=0.93.0-beta.7';
import {marketChoices} from './kitchen-studio.js?v=0.93.0-beta.7';
import {GROCERY_UNITS,parseShoppingAmount,shoppingAmountText} from './experience-ui.js?v=0.93.0-beta.7';
import {productCode} from './product-scan.js?v=0.93.0-beta.7';
import {currencySign} from './money.js?v=0.93.0-beta.7';
import {serverMessage} from './server-messages.js?v=0.93.0-beta.7';
import {hasPicture,itemKey,loadItemPictures,pictureOf,smallPhoto} from './item-pictures.js?v=0.93.0-beta.7';

const can=(p,action)=>p.accessAllowed?.(action)!==false;
const free=p=>!p.busy&&!p.activeDialog&&p.isConnected&&!p.demoActive;
const listName=(p,t,id)=>(p.data.shopping_lists||[]).find(x=>x.id===id)?.name||t('Standardliste','Default List');
const fold=s=>String(s||'').toLocaleLowerCase();

/** The numbers were counted for the page already, the window only shows them. */
export function numbersWindow(p,t,from){
 if(!free(p))return;const list=(p.data.shopping||[]).filter(x=>(x.list_id||'')===p.kitchenListId()),done=list.filter(x=>x.done).length;
 askWindow(p,t,{title:t('Zahlen zu dieser Liste','Numbers for This List'),draft:{},cls:'cs-numbers',saveName:'',save:()=>{},more:w=>button(p,t('Schließen','Close'),w.finish),build:()=>{
  const sum=el(p,'p',null,'cs-sum');sum.append(own(el(p,'strong',listName(p,t,p.kitchenListId()))),' ',el(p,'span',list.length-done+' '+t('offen','open')+' · '+done+' '+t('im Einkaufswagen','in cart')));
  const parts=[...from.children].filter(x=>x.localName!=='summary').map(x=>x.cloneNode(true)),table=el(p,'div');table.append(...parts.filter(x=>x.matches('.kitchen-stats-row')));
  return [sum,...parts.filter(x=>!x.matches('.kitchen-stats-row')),table];
 }});
}

/** The products a household knows, with the way to the list next to each. */
export function productsWindow(p,t,{favourites=false,query='',note='',focus=''}={}){
 if(!free(p))return;const draft={query,favourites},rows=()=>p.data.shopping_products||[];let sure='',count=30,next=null;
 const again=()=>productsWindow(p,t,{favourites:draft.favourites,query:draft.query}),leave=(w,run)=>{next=run;w.finish()};
 const w=askWindow(p,t,{title:t('Produkte & Favoriten','Products & Favourites'),draft,cls:'cs-products',saveName:'',save:()=>{},closed:()=>next?.(),more:w=>button(p,t('Schließen','Close'),w.finish),build:(k,d,w)=>{
  const search=k.input('query','search',{placeholder:t('Name oder Barcode','Name or barcode'),autocomplete:'off',maxLength:120}),table=el(p,'div',null,'cs-product-rows'),top=el(p,'div',null,'cs-product-top');label(search,t('Produkt suchen','Find Product'));
  const fill=()=>{
   const q=fold(d.query).trim(),all=rows().filter(x=>(!d.favourites||x.favorite)&&(!q||[x.name,x.barcode,x.custom_category,x.supermarket].some(v=>fold(v).includes(q)))).sort((a,b)=>Number(b.favorite)-Number(a.favorite)||a.name.localeCompare(b.name));
   table.replaceChildren(...all.slice(0,count).map(x=>line(x,w)));
   if(!all.length)table.append(el(p,'p',!rows().length?t('Noch keine Produkte. Lege oben das erste an.','No products yet. Add the first one above.'):d.favourites&&!q?t('Noch keine Favoriten. Schalte im Fenster „Bearbeiten“ Favorit ein.','No favourites yet. Switch on Favourite in the “Edit” window.'):t('Kein Produkt gefunden.','No product found.'),'care-hint'));
   if(all.length>count)table.append(button(p,t('Weitere anzeigen','Show More'),()=>{count+=30;fill()},'cs-more'));
  };
  search.addEventListener('input',fill);fill();
  const both=k.chips(t('Auswahl','Selection'),[['fav',t('★ Favoriten','★ Favourites')],['all',t('Alle','All')]],v=>(v==='fav')===d.favourites,v=>{d.favourites=v==='fav'});top.append(both);
  if(can(p,'shopping_card')&&can(p,'product_add'))top.append(button(p,t('+ Produkt','+ Product'),()=>leave(w,()=>cardWindow(p,t,{kind:'product',row:null,back:again,backName:true}))));
  return [search,top,table];
 }});
 function line(x,w){
  const row=el(p,'div',null,'cs-product'),pic=el(p,'span',null,'cs-pic'),copy=el(p,'div',null,'cs-product-copy'),name=own(el(p,'strong',x.name)),tools=el(p,'div',null,'cs-product-tools');row.dataset.product=x.id;
  pic.dataset.itemPicture=itemKey(x.name);pic.append(pictureOf(p,x.name));if(x.favorite){const star=el(p,'span','★','cs-star');star.setAttribute('role','img');label(star,t('Favorit','Favourite'));name.prepend(star)}
  const facts=[[x.quantity,1],[x.custom_category||(p.shoppingCategories().find(c=>c[0]===x.category)?.[1]??''),!!x.custom_category],[x.supermarket,1],[x.price_cents?p.privateMoney(x.price_cents):'',1]].filter(f=>f[0]),small=el(p,'small');
  facts.forEach(([text,mine],i)=>{if(i)small.append(' · ');const s=el(p,'span',text);small.append(mine?own(s):s)});copy.append(name,small);
  if(sure===x.id){
   tools.append(el(p,'span',t('Produkt löschen?','Delete Product?'),'cs-ask'),button(p,t('Behalten','Keep'),()=>{sure='';w.draw()}),button(p,t('Löschen','Delete'),()=>{sure='';void w.send({action:'product_delete',id:x.id,confirmation:'DELETE'},{stay:()=>{w.r.note=t('Gelöscht:','Deleted:');w.r.said=x.name}})},'danger-button'));
  }else{
   const edit=button(p,t('Bearbeiten','Edit'),()=>leave(w,()=>cardWindow(p,t,{kind:'product',row:x,back:again,backName:true}))),remove=button(p,'✕',()=>{sure=x.id;w.draw()},'cs-remove'),add=button(p,t('+ Auf die Liste','+ Add to List'),()=>{const had=new Set((p.data.shopping||[]).map(y=>y.id));void w.send({action:'product_shop',id:x.id},{stay:()=>{w.r.note=p.data.shopping.some(y=>!had.has(y.id))?t('Steht auf der Liste:','On the list:'):t('Steht schon auf der Liste:','Already on the list:');w.r.said=x.name}})},'active');
   label(edit,t('Bearbeiten','Edit')+' · '+x.name);label(remove,t('Löschen','Delete')+' · '+x.name);label(add,t('Auf die Liste','Add to List')+' · '+x.name);
   if(can(p,'shopping_card'))tools.append(edit);if(can(p,'product_delete'))tools.append(remove);if(can(p,'product_shop'))tools.append(add);
  }
  row.append(pic,copy,tools);return row;
 }
 return w;
}

/** Everything about one item in one window: what is on the list, and what the household remembers about the product. */
export function cardWindow(p,t,{kind,row,back=null,backName=false}){
 if(!free(p))return;loadItemPictures(p);
 const product=kind==='product'?row:(p.data.shopping_products||[]).find(x=>itemKey(x.name)===itemKey(row.name)),old=row||{},lang=t('de','en');
 const amount=parseShoppingAmount(old.quantity||''),unit=amount?.unit||(old.quantity?'custom':'piece');
 const draft={name:old.name||'',favorite:product?!!product.favorite:kind==='product',barcode:product?.barcode||'',source:product?.source||'',price:product?.price_cents?(product.price_cents/100).toFixed(2):'',note:old.note||'',quantity:old.quantity||'',
  category:old.category||'other',custom_category:old.custom_category||'',supermarket:old.supermarket||'',list_id:old.list_id??p.kitchenListId(),for_person:old.for_person||'',repeat:old.repeat||'',repeat_days:old.repeat_days||7,image:null};
 const r={unit,own:false,shop:false,newCategory:'',newStore:'',looking:false,told:'',picture:'',ask:false};
 const known=kind==='product'||can(p,'product_edit'),money=()=>{const s=String(draft.price).trim();return s?p.privateCents(s):0};
 const save=w=>{
  if(!draft.name.trim())return w.fail(t('Bitte einen Namen eintragen.','Please enter a name.'));const code=draft.barcode.trim();
  if(code&&!/^\d{8,14}$/.test(code))return w.fail(t('Der Barcode hat 8 bis 14 Ziffern.','The barcode has 8 to 14 digits.'));let price;try{price=money()}catch(e){return w.fail(e.message)}
  if(draft.repeat==='recurring'&&!(Number(draft.repeat_days)>=1&&Number(draft.repeat_days)<=365))return w.fail(t('Bitte einen Abstand von 1 bis 365 Tagen eintragen.','Please enter an interval of 1 to 365 days.'));
  const out={action:'shopping_card',kind,name:draft.name.trim(),quantity:draft.quantity.trim(),category:draft.category,custom_category:draft.custom_category.trim(),supermarket:draft.supermarket,note:draft.note.trim(),list_id:draft.list_id,repeat:draft.repeat};
  if(row)out.id=row.id;if(draft.repeat==='recurring')out.repeat_days=Math.round(Number(draft.repeat_days));if(kind==='item')out.for_person=draft.for_person;
  if(known)Object.assign(out,{favorite:draft.favorite,barcode:code,price_cents:price,source:code?draft.source:''});if(draft.image!==null)out.image=draft.image;
  return w.send(out);
 };
 const lookup=async w=>{
  const code=productCode(draft.barcode)||draft.barcode.trim();if(!/^\d{8,14}$/.test(code))return w.fail(t('Der Barcode hat 8 bis 14 Ziffern.','The barcode has 8 to 14 digits.'));
  r.ask=false;r.looking=true;r.told='';w.draw();
  try{const x=await p.request('product_lookup',{barcode:code,consent:true,language:String(p.hass?.locale?.language||p.hass?.language||lang).slice(0,2)});
   if(x?.found){if(!draft.name.trim()||kind==='product'&&!row)draft.name=x.name;if(!draft.quantity&&x.quantity){draft.quantity=x.quantity;r.unit=parseShoppingAmount(x.quantity)?.unit||'custom'}draft.source=x.source;w.r.dirty=true;r.told=t('Gefunden:','Found:');r.said=x.name}else{r.told=t('Nicht gefunden. Trage den Namen selbst ein.','Not found. Enter the name yourself.');r.said=''}
  }catch(e){r.told=serverMessage(p,e);r.said=''}
  r.looking=false;w.draw();
 };
 const local=w=>{
  const code=draft.barcode.trim(),x=code&&(p.data.shopping_products||[]).find(y=>y.barcode===code);if(!x){r.told=t('Unter euren Produkten ist diese Nummer nicht dabei.','This number is not among your products.');r.said='';return w.draw()}
  Object.assign(draft,{name:x.name,category:x.category,custom_category:x.custom_category||'',supermarket:x.supermarket||draft.supermarket,favorite:!!x.favorite,price:x.price_cents?(x.price_cents/100).toFixed(2):'',source:x.source||''});if(!draft.quantity&&x.quantity){draft.quantity=x.quantity;r.unit=parseShoppingAmount(x.quantity)?.unit||'custom'}
  w.r.dirty=true;r.told=t('Gefunden:','Found:');r.said=x.name;w.draw();
 };
 return askWindow(p,t,{title:kind==='product'?row?t('Produkt bearbeiten','Edit Product'):t('Neues Produkt','New Product'):t('Artikel bearbeiten','Edit Item'),draft,cls:'cs-card',save,closed:back,build:(k,d,w)=>{
  const tile=(cls,...x)=>{const n=el(p,'div',null,'cs-tile'+(cls?' '+cls:''));n.append(...x.flat().filter(Boolean));return n},pair=(...x)=>{const n=el(p,'div',null,'cs-pair');n.append(...x.filter(Boolean));return n},line=(name,node,...rest)=>{const n=el(p,'div',null,'trip-ask');n.append(el(p,'span',name,'trip-ask-name'),node,...rest.filter(Boolean));return n};
  const touch=()=>{w.r.dirty=true;w.r.error=''};
  // Name and picture
  const stage=el(p,'div',null,'cs-photo'),file=el(p,'input'),has=d.image===null?hasPicture(p,old.name||''):d.image!=='';file.type='file';file.accept='image/*';file.hidden=true;
  if(d.image){const img=el(p,'img');img.src='data:image/jpeg;base64,'+d.image;img.alt=t('Neues Bild','New picture');stage.append(img)}else if(has){stage.dataset.itemPicture=itemKey(old.name);stage.append(pictureOf(p,old.name,t('Bild des Artikels','Picture of the item')))}
  const pick=button(p,has?t('Bild ändern','Change Picture'):t('Bild hochladen','Upload Picture'),()=>file.click(),'cs-upload');stage.append(pick);if(has)stage.append(button(p,t('Bild entfernen','Remove Picture'),()=>{d.image='';touch();w.draw()},'cs-quiet'));stage.append(file);stage.toggleAttribute('data-empty',!has);
  file.addEventListener('change',async()=>{const f=file.files?.[0];file.value='';if(!f)return;try{d.image=await smallPhoto(p,f);touch();w.draw()}catch{w.fail(t('Dieses Bild lässt sich nicht lesen. Nimm am besten ein PNG oder JPEG.','This picture cannot be read. A PNG or JPEG works best.'))}});
  const names=tile('cs-main',k.field(t('Artikelname','Item Name'),k.input('name','text',{maxLength:120,autocomplete:'off',placeholder:t('z. B. Milch','e.g. milk')})),known?k.toggle('favorite',t('Favorit','Favourite')):null);
  const picture=tile('cs-image',el(p,'span',t('Bild','Picture'),'trip-ask-name'),stage);
  // Barcode: the household's own products first, the internet only after a yes.
  let code=null;
  if(known){
   const input=k.input('barcode','text',{inputMode:'numeric',maxLength:14,autocomplete:'off'}),acts=el(p,'div',null,'cs-acts'),mine=button(p,t('In euren Produkten suchen','Find Local Barcode'),()=>local(w)),facts=button(p,t('Bei Open Food Facts suchen','Look Up Open Food Facts'),()=>{r.ask=true;r.told='';w.draw()}),sync=()=>{mine.disabled=facts.disabled=r.looking||!/^\d{8,14}$/.test(d.barcode.trim())};
   input.addEventListener('input',()=>{d.source='';sync()});sync();acts.append(mine);const web=p.data.preferences?.facts_enabled!==false;if(web)acts.append(facts);
   const told=el(p,'p',null,'cs-told');told.setAttribute('role','status');if(r.looking)told.textContent=t('Suche läuft …','Searching …');else if(r.told){told.append(el(p,'span',r.told));if(r.said)told.append(' ',own(el(p,'span',r.said)))}
   const ask=el(p,'div',null,'cs-consent');if(r.ask)ask.append(el(p,'p',t('Barcode jetzt an Open Food Facts und ggf. Open Beauty Facts, Open Pet Food Facts oder Open Products Facts übermitteln? Nur die Nummer wird abgefragt; der Server sieht die öffentliche IP-Adresse.','Send barcode to Open Food Facts and, if needed, Open Beauty Facts, Open Pet Food Facts or Open Products Facts? Only the number is queried; the server sees the public IP address.')),button(p,t('Nicht senden','Do Not Send'),()=>{r.ask=false;w.draw()}),button(p,t('Nummer senden','Send Number'),()=>void lookup(w),'active'));
   code=tile('',k.field(t('Barcode (GTIN)','Barcode (GTIN)'),input),r.ask?ask:acts,told.textContent?told:null,web&&!r.ask?el(p,'small',t('Nach draußen geht die Nummer erst nach deinem Ja. Produktdaten von Open Food Facts (ODbL), bitte prüfen.','The number only leaves your home after you say yes. Product data from Open Food Facts (ODbL); please verify.'),'care-hint'):null);
  }
  const note=tile('',k.field(t('Beschreibung','Description'),k.area('note',{maxLength:500,rows:2,placeholder:t('z. B. die mit dem blauen Deckel','e.g. the one with the blue lid')})));
  // Quantity
  const units=Object.entries(GROCERY_UNITS).map(([key,def])=>[key,def[lang]]),number=el(p,'input'),sel=el(p,'select'),def=()=>GROCERY_UNITS[r.unit],shape=v=>new Intl.NumberFormat(lang==='en'?'en-GB':'de-DE',{useGrouping:false,maximumFractionDigits:3}).format(v);
  for(const [v,n] of [...units,['custom',t('Freitext','Free text')]]){const o=el(p,'option',n);o.value=v;sel.append(o)}sel.value=r.unit;label(sel,t('Einheit','Unit'));
  const now=()=>parseShoppingAmount(d.quantity)?.value||0,set=v=>{d.quantity=v>0?shoppingAmountText(v,r.unit,lang):'';number.value=v>0?shape(v):'';show();touch()},show=()=>{less.disabled=!now()};
  const less=button(p,'−',()=>{const v=now(),s=def().step;set(v>s?Math.round((v-s)*1000)/1000:0)}),plus=button(p,'+',()=>{const v=now(),s=def().step;set(v?Math.round((v+s)*1000)/1000:def().start)}),stepper=el(p,'div',null,'cs-stepper');
  label(less,t('Menge verringern','Decrease quantity'));label(plus,t('Menge erhöhen','Increase quantity'));number.type='text';number.inputMode='decimal';number.maxLength=12;number.autocomplete='off';number.dataset.kit='amount';label(number,t('Mengenwert','Quantity value'));
  number.addEventListener('input',e=>{e.stopPropagation();const s=number.value.trim().replace(',','.');if(!s){d.quantity='';show();touch()}else if(/^\d+(?:\.\d{1,3})?$/.test(s)&&Number(s)>0){d.quantity=shoppingAmountText(Number(s),r.unit,lang);show();touch()}});
  sel.addEventListener('change',e=>{e.stopPropagation();const was=r.unit,v=now(),size={g:1,kg:1000,ml:1,l:1000},same=[['g','kg'],['ml','l']].some(x=>x.includes(was)&&x.includes(sel.value));r.unit=sel.value;if(r.unit!=='custom'){const n=same&&v?v*size[was]/size[r.unit]:v||def().start;d.quantity=shoppingAmountText(n,r.unit,lang)}touch();w.draw()});
  let how;if(r.unit==='custom')how=k.input('quantity','text',{maxLength:60,autocomplete:'off',placeholder:t('z. B. 2 Liter','e.g. 2 litres')});else{number.value=now()?shape(now()):'';number.placeholder=t('Keine','None');stepper.append(less,number,plus);how=stepper;show()}
  const both=el(p,'div',null,'cs-count');both.append(how,sel);const count=line(t('Menge','Quantity'),both),lists=[['',t('Standardliste','Default List')],...(p.data.shopping_lists||[]).map(x=>[x.id,x.name])],goal=k.select('list_id',lists);for(const o of goal.options)if(o.value)own(o);
  // Category and price
  const cats=k.select('category',p.shoppingCategories()),pack=product?.quantity&&kind==='item'?product.quantity:'',price=known?k.field(t('Preis (optional)','Price (optional)')+' '+currencySign(),k.input('price','text',{inputMode:'decimal',maxLength:12,autocomplete:'off',placeholder:'0.00'})):null;
  if(price&&pack){const s=el(p,'small');s.append(el(p,'span',t('gilt für','for')),' ',own(el(p,'span',pack)));price.append(s)}
  const mineCats=[...new Set([...(p.data.shopping||[]),...(p.data.shopping_waiting||[]),...(p.data.shopping_products||[])].map(x=>x.custom_category).concat(d.custom_category).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
  const chip=(name,on,run,html='')=>{const b=button(p,'',()=>{run();touch();w.draw()});if(html)b.insertAdjacentHTML('beforeend',html);b.append(el(p,'span',name));b.setAttribute('aria-pressed',String(!!on));return b},group=(name,...x)=>{const g=el(p,'div',null,'care-chips');g.setAttribute('role','group');label(g,name);g.append(...x.filter(Boolean));return g};
  const fresh=(key,placeholder,done)=>{const n=el(p,'div',null,'cs-new'),i=el(p,'input');i.type='text';i.maxLength=80;i.value=r[key];i.placeholder=placeholder;i.dataset.kit=key;label(i,placeholder);i.addEventListener('input',e=>{e.stopPropagation();r[key]=i.value});i.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();done()}});n.append(i,button(p,t('Übernehmen','Apply'),done));return n};
  const ownCats=line(t('Eigene Kategorie','Custom Category'),group(t('Eigene Kategorie','Custom Category'),...mineCats.map(n=>own(chip(n,d.custom_category===n,()=>{d.custom_category=d.custom_category===n?'':n}))),chip(t('+ Kategorie anlegen …','+ Create Category …'),false,()=>{r.own=!r.own})),r.own?fresh('newCategory',t('Name der Kategorie','Category name'),()=>{const n=r.newCategory.trim();if(!n)return;d.custom_category=n;r.newCategory='';r.own=false;touch();w.draw()}):null);
  // Stores: the ones this household uses as buttons, all others in one list.
  const every=marketChoices(p),used=householdStores(p,every);if(d.supermarket&&!used.some(n=>storeKey(n)===storeKey(d.supermarket)))used.push(d.supermarket);const others=every.filter(n=>!used.some(u=>storeKey(u)===storeKey(n))),far=el(p,'select');
  for(const n of ['',...others]){const o=el(p,'option',n||t('Weitere Supermärkte','More Supermarkets'));o.value=n;if(n)own(o);far.append(o)}label(far,t('Weitere Supermärkte','More Supermarkets'));far.addEventListener('change',e=>{e.stopPropagation();if(far.value){d.supermarket=far.value;touch();w.draw()}});
  const boss=!!p.hass?.user?.is_admin&&can(p,'store_add')&&(!p.data.protected||p.data.settings_unlocked),create=()=>{const n=r.newStore.trim();if(!n)return;void w.send({action:'store_add',name:n,order:p.shoppingCategories().map(x=>x[0])},{stay:()=>{d.supermarket=n;r.newStore='';r.shop=false;w.r.dirty=true}})};
  const shops=line(t('Supermarkt','Supermarket'),group(t('Supermarkt','Supermarket'),chip(t('Ohne Supermarkt','No supermarket'),!d.supermarket,()=>{d.supermarket=''}),...used.map(n=>{const b=chip(n,storeKey(n)===storeKey(d.supermarket),()=>{d.supermarket=n},storeBadgeHTML(n,p));own(b.querySelector(':scope>span:last-child'));return b}),boss?chip(t('+ Laden anlegen …','+ Create Store …'),false,()=>{r.shop=!r.shop}):null),others.length?far:null,r.shop?fresh('newStore',t('Name des Ladens','Store name'),create):null);
  // How often it is needed
  const often=line(t('Wie oft braucht ihr das?','How Often Do You Need It?'),k.chips(t('Wie oft braucht ihr das?','How Often Do You Need It?'),[['',t('Einmalig','One-time')],['staple',t('Immer im Haus','Staple')],['recurring',t('Regelmäßig','Recurring')]],v=>d.repeat===v,v=>{d.repeat=v}),
   el(p,'small',d.repeat==='staple'?t('Sobald ihr Erledigte entfernt, steht der Artikel wieder offen auf der Liste.','As soon as you remove completed items, it is open on the list again.'):d.repeat==='recurring'?t('Kommt nach dem Kauf von selbst zurück auf die Liste.','Comes back to the list by itself after you bought it.'):t('Nach dem Kauf verschwindet der Artikel mit den Erledigten.','After you bought it, it leaves with the completed items.')));
  if(d.repeat==='recurring'){const days=k.input('repeat_days','number',{min:1,max:365,inputMode:'numeric'});often.append(pair(k.chips(t('Abstand','Interval'),[['7',t('Jede Woche','Every Week')],['14',t('Alle 2 Wochen','Every 2 Weeks')],['30',t('Jeden Monat','Every Month')]],v=>String(d.repeat_days)===v,v=>{d.repeat_days=Number(v)}),k.field(t('Abstand in Tagen','Interval in days'),days)))}
  const whose=kind==='item'&&(ownerOn(p)||d.for_person)?(()=>{const s=k.select('for_person',[['',t('Allen','Everyone')],...(p.data.people||[]).map(x=>[x.id,x.name])]);for(const o of s.options)if(o.value)own(o);return tile('',k.field(t('Für wen?','For whom?'),s))})():null;
  return [pair(names,picture),code,note,pair(tile('',count),tile('',k.field(t('Einkaufsliste','Shopping List'),goal))),pair(tile('',k.field(t('Kategorie','Category'),cats)),price?tile('',price):null),tile('',ownCats),tile('',shops),tile('',often),whose,backName?el(p,'p',t('Speichern und Abbrechen führen zurück zu „Produkte & Favoriten“.','Save and Cancel return to “Products & Favourites”.'),'cs-back-note'):null];
 }});
}
