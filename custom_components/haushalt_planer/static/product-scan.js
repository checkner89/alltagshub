// Scan one product after the other, for the pantry or the shopping list. The own products are asked first.
// Only when somebody agreed is the number, and nothing else, looked up in the free product databases.
import {el,button} from './wall-widgets.js?v=0.93.0-beta.2';
import {hint} from './page-kit.js?v=0.93.0-beta.2';
import {label,own} from './flat-cards.js?v=0.93.0-beta.2';
import {askWindow} from './trip-window.js?v=0.93.0-beta.2';
import {appScanner,inApp} from './qr-scan.js?v=0.93.0-beta.2';
import {readEanLine} from './household-tools.js?v=0.93.0-beta.2';
import {grocerySearch} from './experience-ui.js?v=0.93.0-beta.2';
import {serverMessage} from './server-messages.js?v=0.93.0-beta.2';

const plain=s=>String(s||'').trim().toLowerCase().replace(/\s+/g,' '),FORMATS=['ean_13','ean_8','upc_a'];
/** Eight, twelve, thirteen or fourteen digits with the right last one. */
export function productCode(value){
 const s=String(value||'').replace(/\s/g,'');if(!/^(\d{8}|\d{12,14})$/.test(s))return '';
 return [...s].reverse().reduce((sum,x,n)=>sum+Number(x)*(n%2?3:1),0)%10===0?s:'';
}
/** "500 g", "6 x 1,5 l" or "10 Stück" as an amount and a unit. Null when it is not clear. */
export function packSize(text){
 const m=/^\s*(?:(\d{1,3})\s*[x×*]\s*)?(\d{1,6}(?:[.,]\d{1,3})?)\s*(kg|g|gr|ml|cl|dl|l|ltr|liter|litre|stück|stk|st|pcs|pieces|pack|packung)?\.?(?:\s*(?:e|℮))?\s*$/i.exec(String(text||''));if(!m)return null;
 const unit=(m[3]||'').toLowerCase(),[to,by]={kg:['kg',1],g:['g',1],gr:['g',1],ml:['ml',1],cl:['ml',10],dl:['ml',100],l:['l',1],ltr:['l',1],liter:['l',1],litre:['l',1],pack:['pack',1],packung:['pack',1]}[unit]||['piece',1],amount=Number(m[2].replace(',','.'))*by*Number(m[1]||1);
 return amount>0&&amount<=1e6?{amount:Math.round(amount*1000)/1000,unit:to}:null;
}
// ---- reading bars without a reader of the browser, for example in Safari ----
/** Print in shadow or behind glass: each spot is compared with the light and dark around it. */
export function evenLine(line,reach=Math.max(8,Math.round(line.length/14))){
 const out=new Uint8Array(line.length);
 for(let i=0;i<line.length;i++){let low=255,high=0;for(let k=Math.max(0,i-reach);k<Math.min(line.length,i+reach);k++){if(line[k]<low)low=line[k];if(line[k]>high)high=line[k]}out[i]=high-low<38?255:Math.round((line[i]-low)/(high-low)*255)}
 return out;
}
function readBars(image,canvas,upright){
 const w=image.videoWidth||image.width,h=image.videoHeight||image.height;if(!w||!h)return '';
 const long=upright?h:w,scale=Math.min(1,1600/long);canvas.width=Math.round((upright?h:w)*scale);canvas.height=Math.round((upright?w:h)*scale);
 const pen=canvas.getContext('2d',{willReadFrequently:true});pen.setTransform(1,0,0,1,0,0);if(upright){pen.translate(canvas.width,0);pen.rotate(Math.PI/2);pen.drawImage(image,0,0,canvas.height,canvas.width)}else pen.drawImage(image,0,0,canvas.width,canvas.height);
 for(const at of [.5,.44,.56,.38,.62,.32,.68,.26,.74,.2,.8]){
  // Three rows of pixels together are steadier than one.
  const top=Math.max(0,Math.min(canvas.height-3,Math.floor(canvas.height*at))),data=pen.getImageData(0,top,canvas.width,3).data,line=new Uint8Array(canvas.width);
  for(let x=0;x<canvas.width;x++){let sum=0;for(let y=0;y<3;y++){const i=(y*canvas.width+x)*4;sum+=data[i]+data[i+1]*2+data[i+2]}line[x]=sum/12}
  const code=productCode(readEanLine(line)||readEanLine(evenLine(line)));if(code)return code;
 }
 return '';
}
async function readImage(w,image,detector,canvas,turns=[false]){
 if(detector){const hit=(await detector.detect(image).catch(()=>[])).map(x=>productCode(x.rawValue)).find(Boolean);if(hit)return hit}
 for(const upright of turns){const code=readBars(image,canvas,upright);if(code)return code}return '';
}
async function detectorOf(w){
 if(!w.BarcodeDetector)return null;
 try{const known=await w.BarcodeDetector.getSupportedFormats?.()||FORMATS,use=FORMATS.filter(x=>known.includes(x));return use.length?new w.BarcodeDetector({formats:use}):null}catch{return null}
}

const memory=p=>'alltagshub:product-lookup:v1:'+(p.hass?.user?.id||'');
const agreed=p=>{try{return p.ownerDocument.defaultView.localStorage.getItem(memory(p))==='yes'}catch{return false}};
const remember=p=>{try{p.ownerDocument.defaultView.localStorage.setItem(memory(p),'yes')}catch{}};
const wait=ms=>new Promise(r=>setTimeout(r,ms));

/** goal: 'pantry' or 'shopping'. */
export function scanWindow(p,t,goal){
 const w=p.ownerDocument.defaultView,prefs=p.data.preferences||{},pantry=goal==='pantry',bus=appScanner(p),canFilm=!!(w.isSecureContext&&w.navigator.mediaDevices?.getUserMedia),language=String(p.hass?.locale?.language||p.hass?.language||'en').slice(0,2).toLowerCase();
 const units=()=>p.pantryUnits(),cats=()=>p.shoppingCategories(),can=a=>p.accessAllowed(a),lists=p.data.shopping_lists||[];
 let stream=null,timer=0,epoch=0,film=null,canvas=null,inside=null,win=null,ended=false;
 const stop=()=>{epoch++;w.clearTimeout(timer);stream?.getTracks().forEach(x=>x.stop());stream=null;film=null;const x=inside;inside=null;x?.stop()};
 const draft={step:'scan',code:'',number:'',name:'',packs:1,size:'1',unit:'piece',category:'other',expiry:'',location:'',storage:'',list:p.kitchenListId?.()||'',remember:true,known:null,source:'',told:'',lost:''};
 const redraw=()=>{if(!ended)win?.draw()};

 async function start(){
  stop();const id=epoch;draft.lost='';
  if(bus){
   inside=inApp(p,t,bus,{title:t('Barcode scannen','Scan Barcode'),text:t('Halte den Strichcode vor die Kamera.','Hold the barcode in front of the camera.'),wrong:t('Das ist kein Strichcode von einem Produkt.','This is not the barcode of a product.'),fits:x=>!!productCode(x),other:t('Nummer eintippen','Type the Number')});
   const value=await inside.result;inside=null;if(id!==epoch||ended)return;if(value)return void found(productCode(value));redraw();return;
  }
  if(!canFilm)return;
  try{
   const got=await w.navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}}});if(id!==epoch||ended){got.getTracks().forEach(x=>x.stop());return}
   stream=got;film=el(p,'video');film.muted=true;film.setAttribute('playsinline','');film.setAttribute('aria-label',t('Bild der Kamera','Camera picture'));film.srcObject=got;redraw();await film.play();
   // Small print needs a close look, and most phones only focus again when asked.
   const track=got.getVideoTracks?.()[0];if(track?.getCapabilities?.().focusMode?.includes('continuous'))track.applyConstraints({advanced:[{focusMode:'continuous'}]}).catch(()=>{});
   const detector=await detectorOf(w);canvas||=el(p,'canvas');let last='',turn=0;
   const look=async()=>{
    if(id!==epoch||ended)return;if(!film?.isConnected&&!win?.r)return stop();
    const code=film.readyState>1?await readImage(w,film,detector,canvas,[turn++%3===2]):'';if(id!==epoch||ended)return;
    // Bars can be misread at an angle, so the same number has to be seen twice.
    if(code&&code===last)return void found(code);if(code)last=code;timer=w.setTimeout(look,code?60:180);
   };await look();
  }catch{if(id!==epoch||ended)return;stop();draft.lost=t('Die Kamera lässt sich nicht öffnen. Erlaube den Zugriff, nimm ein Foto auf oder tippe die Nummer ein.','The camera cannot be opened. Allow access, take a photo or type the number.');redraw()}
 }
 async function photo(file){
  if(!file||file.size>25e6)return;draft.lost='';
  try{const image=await w.createImageBitmap(file);let code='';try{canvas||=el(p,'canvas');code=await readImage(w,image,await detectorOf(w),canvas,[false,true])}finally{image.close()}
   if(ended)return;if(code){stop();return found(code)}
  }catch{}
  draft.lost=t('Auf dem Foto war kein Strichcode zu lesen. Halte ihn gerade, scharf und möglichst groß ins Bild.','No barcode could be read on the photo. Keep it straight, in focus and as large as possible.');redraw();
 }
 /** What the household knows already: the catalogue, and how it is kept in the pantry. */
 function fill(x){
  const size=packSize(x.quantity),row=(p.data.pantry||[]).filter(y=>plain(y.name)===plain(x.name)&&!y.owner).at(-1);
  Object.assign(draft,{step:'item',name:x.name||'',packs:1,size:String(size?.amount??1),unit:size?.unit||'piece',category:x.category&&x.category!=='other'?x.category:row?.category||guess(x.name)||'other',expiry:'',location:row?.location||'',storage:row?.storage||'',source:x.source||'',remember:true});
 }
 const guess=name=>grocerySearch(name,language==='de'?'de':'en',p.data.shopping_products||[],1)[0]?.category||'';
 async function found(code){
  stop();if(ended)return;w.navigator.vibrate?.(60);draft.code=code;draft.told='';win.r.note='';win.r.error='';draft.known=(p.data.shopping_products||[]).find(x=>x.barcode&&x.barcode.padStart(14,'0')===code.padStart(14,'0'))||null;
  if(draft.known){fill(draft.known);return redraw()}
  if(prefs.facts_enabled===false){fill({});draft.told=t('Neu für euch. Trag den Namen ein, beim nächsten Mal kennt Alltagshub das Produkt.','New to you. Enter the name, next time Alltagshub knows the product.');return redraw()}
  if(!agreed(p)){draft.step='ask';return redraw()}
  return search();
 }
 async function search(){
  draft.step='search';redraw();const code=draft.code;let got=null,failed=false;
  for(let i=0;i<3&&!got;i++)try{got=await p.request('product_lookup',{barcode:code,language,consent:true})}catch(e){if(e?.code!=='rate_limit'){failed=true;break}await wait(2100)}
  if(ended||draft.code!==code||draft.step!=='search')return;
  fill(got?.found?got:{});if(!got?.found)draft.told=failed||got?.failed||!got?t('Gerade nicht erreichbar. Trag den Namen selbst ein.','Not reachable right now. Enter the name yourself.'):t('Dieses Produkt kennt die Datenbank nicht. Trag den Namen selbst ein.','The database does not know this product. Enter the name yourself.');redraw();
 }
 const next=()=>{Object.assign(draft,{step:'scan',code:'',number:'',known:null,told:''})};

 function save(k){
  const d=draft;
  if(d.step==='scan'){const code=productCode(d.number);return code?void found(code):k.fail(t('Diese Nummer stimmt nicht. Unter dem Strichcode stehen 8 bis 14 Ziffern.','This number is not right. There are 8 to 14 digits below the barcode.'))}
  if(d.step==='ask'){remember(p);return void search()}if(d.step!=='item')return;
  const name=d.name.trim(),size=Number(String(d.size).replace(',','.')),amount=Math.round(size*d.packs*1000)/1000;
  if(!name)return k.fail(t('Bitte einen Namen eintragen.','Please enter a name.'));if(!(size>0&&amount<=1e6))return k.fail(t('Bitte eine Menge eintragen, zum Beispiel 500.','Please enter an amount, for example 500.'));
  const said=()=>{k.r.note=pantry?t('Eingeräumt:','Put away:'):t('Steht auf der Liste:','On the list:');k.r.said=name;
   // The product is kept for next time. If that fails the entry itself is still there.
   if(!d.known&&d.remember&&prefs.shopping_enabled!==false&&can('product_add'))p.request('change',{action:'product_add',name,quantity:d.unit==='piece'&&size===1?'':size+' '+d.unit,category:d.category,barcode:d.code,favorite:false,price_cents:0,list_id:'',source:d.source}).then(x=>{p.data=x;p.dialogRenderPending=true},()=>{});
   next();void start()};
  if(!pantry){
   const words=d.unit==='piece'?(amount===1?'':String(amount)):amount+' '+d.unit;
   if(p.shoppingSource&&p.shoppingSource!=='local')return void p.nativeShoppingCall('add_item',{item:words?name+' ('+words+')':name}).then(()=>{said();redraw()},e=>k.fail(serverMessage(p,e)));
   return k.send({action:'shopping_add',name,quantity:words,category:d.category,list_id:d.list},{stay:said});
  }
  // The same thing with the same date goes on top of what is there, another date is a lot of its own.
  const same=(p.data.pantry||[]).find(x=>plain(x.name)===plain(name)&&x.unit===d.unit&&(x.expiry||'')===d.expiry&&(x.storage||'')===d.storage&&!x.owner);
  if(same&&can('pantry_edit'))return k.send({action:'pantry_edit',id:same.id,quantity:Math.round((same.quantity+amount)*1000)/1000},{stay:said});
  return k.send({action:'pantry_add',name,quantity:amount,unit:d.unit,category:d.category,expiry:d.expiry,location:d.location.trim(),storage:d.storage},{stay:said});
 }
 const sourceLine=(text,name)=>{const n=el(p,'small',null,'scan-source');n.append(el(p,'span',text),' ',own(el(p,'span',name)));return n};
 const unitName=id=>units().find(x=>x[0]===id)?.[1]||id;
 const build={
  scan(k,d){
   const rows=[],box=el(p,'div',null,'scan-box');
   if(film){box.append(film,el(p,'i',null,'scan-line'));film.play?.().catch(()=>{})}
   if(film)rows.push(box,hint(p,t('Halte den Strichcode vor die Kamera, er wird von selbst erkannt.','Hold the barcode in front of the camera, it is recognised by itself.')));
   else if(bus){const b=button(p,t('Scanner öffnen','Open Scanner'),()=>void start());b.dataset.scanOpen='';rows.push(b)}
   else if(!canFilm)rows.push(hint(p,t('Für die Kamera braucht der Browser eine sichere Adresse mit https. Ein Foto oder die Nummer geht immer.','For the camera the browser needs a secure address with https. A photo or the number always works.')));
   if(d.lost)rows.push(Object.assign(hint(p,d.lost),{role:'status'}));
   const line=el(p,'div',null,'scan-number'),input=k.input('number','text',{inputMode:'numeric',autocomplete:'off',maxLength:20,placeholder:t('Nummer unter dem Code','Number below the code')});label(input,t('Nummer unter dem Code','Number below the code'));const go=el(p,'button',t('Suchen','Search'));go.type='submit';line.append(input,go);rows.push(line);
   if(!bus){const file=el(p,'input'),b=button(p,t('Stattdessen ein Foto aufnehmen','Take a Photo Instead'),()=>file.click(),'scan-photo');file.type='file';file.accept='image/*';file.setAttribute('capture','environment');file.hidden=true;file.dataset.scanPhoto='';file.addEventListener('change',e=>{e.stopPropagation();void photo(file.files?.[0])});rows.push(b,file)}
   return rows;
  },
  ask:(k,d)=>[own(el(p,'p',d.code,'scan-code')),el(p,'p',t('Dieses Produkt kennt ihr noch nicht. Soll Alltagshub es online nachschlagen?','You do not know this product yet. Should Alltagshub look it up online?'),'scan-ask'),hint(p,t('An Open Food Facts und die Schwesterseiten für Drogerie, Tierfutter und Haushalt geht nur die Nummer. Dein Home Assistant fragt an, dabei ist seine Internetadresse zu sehen. Auf diesem Gerät fragt Alltagshub danach nicht noch einmal.','Only the number goes to Open Food Facts and its sister sites for toiletries, pet food and household goods. Your Home Assistant asks, and its internet address is visible in the process. Alltagshub does not ask again on this device.'))],
  search:(k,d)=>[own(el(p,'p',d.code,'scan-code')),Object.assign(el(p,'p',t('Wird nachgeschlagen …','Looking it up …'),'scan-ask'),{role:'status'})],
  item(k,d,x){
   const amount=el(p,'div',null,'trip-amount'),out=el(p,'output',d.packs),sum=el(p,'small'),say=()=>{const n=Number(String(d.size).replace(',','.')),all=Math.round(n*d.packs*1000)/1000;out.textContent=d.packs;less.disabled=d.packs<2;sum.textContent=d.packs>1&&n>0&&n!==1?t('Insgesamt ','In total ')+all.toLocaleString(p.hass?.locale?.language||p.hass?.language||undefined)+' '+unitName(d.unit):''},step=n=>{d.packs=Math.min(99,Math.max(1,d.packs+n));say()},less=button(p,'−',()=>step(-1)),plus=button(p,'+',()=>step(1));
   label(less,t('Weniger','Less'));label(plus,t('Mehr','More'));out.setAttribute('aria-live','polite');amount.setAttribute('role','group');label(amount,t('Wie viele Packungen?','How many packs?'));amount.append(less,out,plus);
   const many=el(p,'div',null,'trip-ask'),size=k.input('size','text',{inputMode:'decimal',autocomplete:'off',maxLength:9}),unit=k.select('unit',units());size.addEventListener('input',say);unit.addEventListener('change',say);many.append(el(p,'span',t('Wie viele Packungen?','How many packs?'),'trip-ask-name'),amount,sum);say();
   const pack=el(p,'div',null,'trip-ask'),two=el(p,'div',null,'scan-size');label(size,t('Inhalt je Packung','Contents per pack'));label(unit,t('Einheit','Unit'));two.append(size,unit);pack.append(el(p,'span',t('Inhalt je Packung','Contents per pack'),'trip-ask-name'),two);
   const rows=(p.data.pantry||[]).filter(y=>plain(y.name)===plain(d.name)&&!y.owner&&y.quantity>0),open=(p.data.shopping||[]).find(y=>!y.done&&plain(y.name)===plain(d.name)&&(y.list_id||'')===d.list),facts=[];
   if(d.name&&rows.length){const by={};for(const y of rows)by[y.unit]=(by[y.unit]||0)+y.quantity;facts.push(t('Habt ihr schon: ','You already have: ')+Object.entries(by).map(([u,n])=>Math.round(n*1000)/1000+' '+unitName(u)).join(', '))}
   if(!pantry&&d.name&&open)facts.push(t('Steht schon auf der Liste.','It is on the list already.'));
   return [d.told?Object.assign(hint(p,d.told),{role:'status'}):null,k.field(t('Was ist es?','What is it?'),k.input('name','text',{maxLength:120,autocomplete:'off'}),''),
    facts.length?el(p,'p',facts.join(' · '),'scan-have'):null,k.grid(many,pack),
    pantry?k.grid(k.field(t('Haltbar bis (freiwillig)','Best before (optional)'),k.input('expiry','date')),k.field(t('Wo steht es?','Where is it kept?'),k.select('storage',[['',t('Nicht angegeben','Not specified')],['ambient',t('Ungekühlt','Ambient')],['fridge',t('Kühlschrank','Fridge')],['freezer',t('Gefrierschrank','Freezer')]]))):null,
    k.grid(k.field(t('Kategorie','Category'),k.select('category',cats().map(c=>[c[0],c[1]]))),!pantry&&lists.length?k.field(t('Liste','List'),k.select('list',[['',t('Standardliste','Default list')],...lists.map(y=>[y.id,y.name])])):null),
    d.source?sourceLine(t('Angaben von','Details from'),d.source):null];
  }
 };
 win=askWindow(p,t,{title:t('Barcode scannen','Scan Barcode'),draft,save,
  saveName:()=>({scan:'',ask:t('Nachschlagen','Look It Up'),search:'',item:pantry?t('Einräumen','Put Away'):t('Auf die Liste','Add to List')})[draft.step],
  more:k=>{
   if(draft.step==='ask')return button(p,t('Selbst eintragen','Enter It Myself'),()=>{fill({});redraw()});
   if(draft.step==='scan')return button(p,t('Fertig','Done'),k.finish);
   return button(p,t('Anderes Produkt','Another Product'),()=>{next();k.r.error='';redraw();void start()});
  },
  build:(k,d,x)=>build[d.step](k,d,x)});
 if(!win)return;
 const dialog=p.activeDialog.element;dialog.classList.add('product-scan');new w.MutationObserver((_,watch)=>{if(!dialog.isConnected){ended=true;stop();watch.disconnect()}}).observe(p.shadowRoot,{childList:true});
 void start();return win;
}
