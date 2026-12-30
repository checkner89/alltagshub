import {householdType} from './household-words.js?v=0.93.0-beta.7';
import {basketPlan} from './basket.js?v=0.93.0-beta.7';
import {monthFirst} from './units.js?v=0.93.0-beta.7';
import {formatMoney,priced,MONEY_MARK} from './money.js?v=0.93.0-beta.7';
import {node,field,select,section,bar,binaryFile,download} from './household-planning.js?v=0.93.0-beta.7';
import {HOUSEHOLD_PLANNING_CSS} from './design-rules.js?v=0.93.0-beta.7';
import {mendAmounts,photoUpload,readPhoto} from './photo-text.js?v=0.93.0-beta.7';

function cents(value){
 const s=String(value).trim().replace(',','.');
 if(!/^-?\d{1,8}(?:\.\d{1,2})?$/.test(s))throw Error('amount');
 return Math.round(Number(s)*100);
}
// Print loses the dots of an umlaut easily, so names are compared without them.
const normalized=s=>String(s||'').toLowerCase().replace(/ä/g,'a').replace(/ö/g,'o').replace(/ü/g,'u').replace(/ß/g,'ss').replace(/[^a-z0-9]/g,'');
export function receiptMatch(name,market,products,aliases=[]){
 const key=normalized(name);
 const id=market&&[...aliases].reverse().find(([s,n])=>normalized(s)===normalized(market)&&normalized(n)===key)?.[2];
 const known=products.find(x=>x.id===id);
 if(known)return {known};
 const suggestion=products.filter(x=>normalized(x.name).length>=3&&key.includes(normalized(x.name))).sort((a,b)=>b.name.length-a.name.length)[0];
 return {suggestion}
}
const AMOUNT='-?\\s?\\d{1,5}\\s?[.,:]\\s?\\d{2}(?!\\d)';
// "1,79 B", "0,25 A *", "-1,50 AW", "3.50 2": the price at the end of a line and its tax marks.
const PRICED=new RegExp('^(.{1,140}?)\\s+'+MONEY_MARK+'?\\s*('+AMOUNT+')(\\s?-)?\\s*'+MONEY_MARK+'?(?:\\s*[*#+])*(?:\\s+[A-Z0-9]{1,2}|[A-D])?(?:\\s*[*#+])*$','i');
// "2 Stk x 1,19", "0,898 kg x 1,99 EUR/kg", "3 x 0,95": belongs to the item above or below.
const TIMES=new RegExp('^(\\d{1,4}(?:[.,]\\d{1,3})?)\\s*(kg|g|l|ml|stk\\.?|st\\.?|stück|pcs?)?\\s*[x×*]\\s*'+MONEY_MARK+'?\\s*('+AMOUNT+')\\s*'+MONEY_MARK+'?(?:\\s*/\\s*(?:kg|g|l|ml|stk\\.?|st\\.?))?$','i');
// A weighed amount that slipped into the same line as a word next to it.
const WEIGHED=new RegExp('(?:^|\\s)(\\d{1,3}[.,]\\d{3}\\s*kg\\s*[x×*]\\s*'+MONEY_MARK+'?\\s*\\d{1,3}[.,]\\d{2}\\s*'+MONEY_MARK+'?\\s*\\/\\s*kg)$','i');
const TOTAL=/^(?:gesamt(?!rabatt)(?:betrag|summe)?|summe|total|zu zahlen|endbetrag|zahlbetrag)(?![a-zäöüß])/i;
const OTHER=/^(?:mwst|ust|netto(?!\s+\D{3})|brutto|rabatt gesamt|geg(?:eben|\.)|visa|mastercard|maestro|girocard|paypal|rückgeld|bar(?:zahlung)?(?![a-zäöüß])|karte(?:nzahlung)?(?![a-zäöüß])|ec[- ]|zahlung|zwischen|steuer|change|cash|subtotal|tax|vat|card|[a-d]\s*[=:])/i;
const CANCELLED=/storno|storniert|cancelled|voided/i;
// Two readings of the same print: the same numbers, and hardly any other letter.
function alike(a,b){
 const x=normalized(a),y=normalized(b);if(x===y)return true;if(Math.min(x.length,y.length)<5||Math.abs(x.length-y.length)>2||x.replace(/\D/g,'')!==y.replace(/\D/g,''))return false;
 let row=Array.from({length:y.length+1},(_,i)=>i);for(let i=1;i<=x.length;i++){const next=[i];for(let j=1;j<=y.length;j++)next[j]=Math.min(row[j]+1,next[j-1]+1,row[j-1]+(x[i-1]===y[j-1]?0:1));row=next}
 return row.at(-1)<=Math.max(1,Math.floor(Math.max(x.length,y.length)/6));
}
const unitOf=u=>['g','kg','l','ml'].includes(u)?u:'piece';
// Typical slips of the reader at the end of a name: l as ! or |, and the rest of an article number in front.
const tidy=(name,coded)=>(coded?name.replace(/^(?:[A-Z\d]{1,3}\s)?[^\sa-zäöüß]{0,3}\d{3,}\S{0,2}\s+(?:\|\s*)?(?=\S*\p{L}{3})/u,''):name).replace(/ı/g,'i').replace(/üu/g,'ü').replace(/öo/g,'ö').replace(/äa/g,'ä').replace(/^[^\p{L}\d]+/u,'')
 .replace(/(\d)\s?m[1!|\]I]$/,'$1ml').replace(/(\d)\s?[|!\]]$/,'$1 l').replace(/\sI[Ll]$/,' 1L').replace(/(\p{L}{4})[!|'’]$/u,'$1l').trim();
export function parseReceipt(raw){
 raw=mendAmounts(raw);
 const coded=(String(raw||'').match(/^\W*\d{5,14}\s+\p{L}/gmu)||[]).length>1;
 const lines=[],unclear=[];let total=null,adjustment=0,waiting=null,cancelled=false;
 const amount=s=>cents(s.replace(/\s/g,'').replace(':',',')),count=s=>Number(s.replace(',','.'));
 // Only when the sum is right: a misread line must never change the wrong item.
 // A cancelled item was not bought: both lines go. Only a cancellation without its item stays as a deduction.
 const cancel=(name,price)=>{
  const own=[...lines].reverse(),each=x=>x.cents/x.quantity,hit=own.find(x=>x.cents===price&&alike(x.name,name))||own.find(x=>x.unit==='piece'&&x.quantity>1&&Math.abs(each(x)-price)<=1&&alike(x.name,name))||(lines.at(-1)?.cents===price?lines.at(-1):null);
  if(!hit)return false;if(hit.cents===price)lines.splice(lines.indexOf(hit),1);else{hit.quantity--;hit.cents-=price}return true;
 };
 const fits=(line,x)=>Math.abs(line.cents-x.quantity*x.price)<=1.5;
 for(const part of String(raw||'').split(/\r?\n/)){
  const text=part.trim().replace(/\s+/g,' '),times=(text.match(WEIGHED)?.[1]||text).match(TIMES);
  if(times){
   const x={quantity:count(times[1]),unit:unitOf((times[2]||'').toLowerCase()),price:amount(times[3])},last=lines.at(-1);
   if(last&&last.quantity===1&&last.unit==='piece'&&fits(last,x)){last.quantity=x.quantity;last.unit=x.unit}else{waiting=x;const open=unclear.at(-1);if(open?.at===lines.length&&fits(open.line,x))Object.assign(open.line,{quantity:x.quantity,unit:x.unit})}
   continue;
  }
  const m=text.match(PRICED);
  if(!m){
   if(CANCELLED.test(text))cancelled=true;
   // The comma got lost: "2,85" was read as "285". Kept aside until the sum proves it.
   const bare=total==null&&text.match(/^(\D*[a-zäöüß]{3}.*?|\d{4,14}\s+\D.*?)\s+(\d{3,5})(?:\s+[a-z0-9]{1,2})?$/i);
   if(bare&&!OTHER.test(bare[1])&&!TOTAL.test(bare[1]))unclear.push({at:lines.length,line:{name:bare[1].replace(/^\d{4,14}\s+(?=\D)/,''),quantity:1,unit:'piece',cents:Number(bare[2]),...(/^\d/.test(bare[1])?{code:bare[1].match(/^\d+/)[0]}:{})}});
   continue;
  }
  const price=amount(m[2])*(m[3]?-1:1);
  let name=m[1].trim(),quantity=1,unit='piece';
  if(TOTAL.test(name)){total=price;continue}
  // Shops that print the sum only with the payment.
  if(/^\W*[bd]etrag(?![a-zäöüß])/i.test(name)){if(total==null&&price>0)total=price;continue}
  if(total!=null||OTHER.test(name))continue;
  // An article number in front, as printed by some shops, and specks before it. It is kept: with it the
  // same article is found again, even when its name is read differently next time.
  const code=name.match(/^[^\p{L}\d]*(\d{4,14})[^\p{L}\d]*\s+(?=\D)/u)?.[1];
  name=name.replace(/^[^\p{L}\d]*\d{4,14}[^\p{L}\d]*\s+(?=\D)/u,'').replace(/^[^\p{L}\d]+/u,'');name=tidy(name,coded);
  const taken=cancelled||CANCELLED.test(name);if(taken){cancelled=false;name=name.replace(/^\p{L}*storno\p{L}*[\s:]*(?:\d{4,14}\s+)?/iu,'')||name;waiting=null;if(!cancel(name,Math.abs(price)))adjustment-=Math.abs(price);continue}
  if(price<0&&cancel(name,-price))continue;
  if(price<0||/^(?:leergut|pfandrück|rabatt|nachlass|coupon|gutschein)/i.test(name)){adjustment-=Math.abs(price);continue}
  const each=name.match(new RegExp('^(.+?)\\s+('+AMOUNT+')\\s*[x×*]\\s*(\\d{1,3})$','i'));
  const q=!each&&(name.match(/^(\d+(?:[.,]\d+)?)\s*([x×]{1,2}|kg|g|l|ml|stk\.?)\s+(.+)$/i)||name.match(/^(.+?)\s+(\d+(?:[.,]\d+)?)\s*([x×]{1,2}|kg|g|l|ml|stk\.?)(?:\s+[\d,.]+)?$/i));
  // "50 L" on a roll of bin bags is their size, not an amount.
  const size=q&&/^\D/.test(name)&&/beutel|tüte|tute|sack|säcke/i.test(name);
  if(each){name=each[1];quantity=Number(each[3])||1}
  else if(q&&!size){
   const first=/^\d+(?:[.,]\d+)?$/.test(q[1]);
   quantity=count(q[first?1:2]);name=q[first?3:1];unit=unitOf(q[first?2:3].toLowerCase());
  }
  if(price>0&&/[a-zäöüß]{2}/i.test(name)&&lines.length<80){
   const line={name,quantity:quantity>0?quantity:1,unit,cents:price,...(code?{code}:{})};
   if(waiting&&quantity===1&&unit==='piece'&&fits(line,waiting)){line.quantity=waiting.quantity;line.unit=waiting.unit}
   lines.push(line);
  }
  waiting=null;
 }
 // A lost minus: the sum proves which of two equal lines was the cancellation.
 const over=total==null?0:lines.reduce((sum,x)=>sum+x.cents,adjustment)-total,twice=over>0?lines.filter((x,i)=>x.cents*2===over&&lines.slice(0,i).some(y=>y.cents===x.cents&&alike(y.name,x.name))):[];
 if(twice.length===1){const first=lines.find(x=>x.cents===twice[0].cents&&alike(x.name,twice[0].name));lines.splice(lines.indexOf(twice[0]),1);lines.splice(lines.indexOf(first),1)}
 const missing=total==null?0:total-adjustment-lines.reduce((sum,x)=>sum+x.cents,0),proven=unclear.filter(x=>x.line.cents===missing);
 if(missing>0&&proven.length===1)lines.splice(proven[0].at,0,proven[0].line);
 return {lines:together(lines),adjustment,total};
}
// Of two readings the one without stray signs, then the longer one.
const better=(a,b)=>{const odd=s=>(s.match(/[^\p{L}\d\s.,&%+\-/]/gu)||[]).length;return odd(a)<odd(b)||odd(a)===odd(b)&&normalized(a).length>normalized(b).length};
// The same item scanned several times becomes one line with its quantity.
function together(lines){
 const out=[];
 for(const x of lines){
  const same=out.find(y=>y.unit===x.unit&&Math.abs(y.cents/y.quantity-x.cents/x.quantity)<.01&&(x.unit==='piece'||y.last===x.quantity)&&alike(y.name,x.name));
  if(same){same.quantity=Math.round((same.quantity+x.quantity)*1000)/1000;same.cents+=x.cents;if(better(x.name,same.name))same.name=x.name;if(x.code&&!same.code)same.code=x.code}else out.push({...x,last:x.quantity});
 }
 return out.map(({last,...x})=>x);
}
/** 1 when the items add up to the printed total, less when something is missing. */
export function receiptQuality(text){
 const {lines,adjustment,total}=parseReceipt(text);
 if(!lines.length)return total==null?0:.1;
 return total==null?.4:lines.reduce((sum,x)=>sum+x.cents,adjustment)===total?1:.6;
}
/** Which prices were probably misread, when the items do not add up to the printed total. Each entry says the price that would fit, or 0. */
export function receiptSuspects(lines,adjustment,total){
 if(total==null||!lines.length)return [];
 const rest=total-adjustment-lines.reduce((sum,x)=>sum+x.cents,0);if(!rest)return [];
 // One digit read wrong, lost or read twice. Only a price that then makes the sum right is named.
 const slip=(a,b)=>{const x=String(a),y=String(b);if(x.length===y.length)return [...x].filter((d,i)=>d!==y[i]).length===1;const [short,long]=x.length<y.length?[x,y]:[y,x];return long.length-short.length===1&&[...long].some((_,i)=>long.slice(0,i)+long.slice(i+1)===short)};
 const exact=lines.map((x,i)=>({i,fits:x.cents+rest})).filter(x=>x.fits>0&&slip(lines[x.i].cents,x.fits));
 if(exact.length===1)return exact; // Several could be the one: then nothing is claimed.
 // Nothing on a receipt costs more than everything together, unless something was taken off.
 const most=total-Math.min(0,adjustment),over=lines.map((x,i)=>({i,fits:0})).filter(x=>lines[x.i].cents>most);
 // Two or three such prices: one digit each may explain the whole sum. Named only when there is exactly one way.
 if(over.length>1&&over.length<4){
  const others=cents=>{const s=String(cents),found=new Set();for(let i=0;i<s.length;i++){found.add(Number(s.slice(0,i)+s.slice(i+1)));for(let d=0;d<10;d++)found.add(Number(s.slice(0,i)+d+s.slice(i+1)))}return [...found].filter(x=>x>0&&x<=most&&x!==cents)};
  const wanted=over.reduce((sum,x)=>sum+lines[x.i].cents,rest),ways=[];
  const walk=(n,left,picked)=>{if(ways.length>1||left<0)return;if(n===over.length){if(!left)ways.push(picked);return}for(const x of others(lines[over[n].i].cents))walk(n+1,left-x,[...picked,x])};
  walk(0,wanted,[]);if(ways.length===1)return over.map((x,n)=>({i:x.i,fits:ways[0][n]}));
 }
 return over;
}
/** So far off that single corrections are not worth it: more than a fifth of the total, and at least two units. */
export const receiptFarOff=(rest,total)=>Math.abs(rest)>Math.max(200,total*.2);
export function schemaRecipe(r){
 const parts=s=>(s||'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
 const result={'@context':'https://schema.org','@type':'Recipe',name:r.title,description:r.text,
  recipeYield:r.yield,recipeCategory:r.categories,recipeIngredient:parts(r.ingredients),
  recipeInstructions:parts(r.instructions).map(text=>({'@type':'HowToStep',text}))};
 if(/^https?:\/\//i.test(r.link))result.url=r.link;
 for(const k of ['prepTime','cookTime','totalTime']){
  const v=(r[k]||'').trim(),m=v.match(/^(\d+)\s*(min|minutes?|minuten?)$/i);
  if(m)result[k]='PT'+m[1]+'M';else if(/^PT(?:\d+H)?(?:\d+M)?(?:\d+S)?$/i.test(v))result[k]=v.toUpperCase();
 }
 return result;
}
function printPage(title,lines){
 const w=window.open('','_blank');if(!w)throw Error('popup');
 w.opener=null;w.document.title=title;node(w.document.body,'h1',title);
 for(const line of lines.filter(Boolean))for(const text of String(line).split('\n'))node(w.document.body,'p',text);
 w.focus();w.print();
}
function jsonFile(doc,row){
 const a=doc.createElement('a');a.download='recipe.jsonld';
 a.href=URL.createObjectURL(new Blob([JSON.stringify(schemaRecipe(row),null,2)],{type:'application/ld+json'}));
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
function picker(parent,label,rows,empty){
 return select(parent,label,[...(empty?[['',empty]]:[]),...rows.map(r=>[r.id,r.name||r.title])]);
}
function number(parent,label,value,min=0,step='1'){
 const x=field(parent,label,'number',value);x.min=min;x.step=step;return x;
}
function button(parent,label,fn,primary=false){
 const el=node(parent,'button',label,primary?'hp-primary':'');el.type='button';el.onclick=fn;return el;
}
export function unitName(unit,t){
 return unit==='piece'?t('Stk.','pcs'):unit==='pack'?t('Packung','pack'):unit;
}
function localDate(s){return String(s||'').replace(/^(\d{4})-(\d\d)-(\d\d)$/,'$3.$2.$1')}
// EAN fallback for browsers without BarcodeDetector. Read horizontal scan lines
// in both directions. Require intact guards, valid parity and a matching check digit.
const eanWidths=['3211','2221','2122','1411','1132','1231','1114','1312','1213','3112'];
const eanParity=['LLLLLL','LLGLGG','LLGGLG','LLGGGL','LGLLGG','LGGLLG','LGGGLL','LGLGLG','LGLGGL','LGGLGL'];
export function readEanLine(line){
 let low=255,high=0;
 for(const v of line){low=Math.min(low,v);high=Math.max(high,v)}
 if(high-low<55)return '';
 const threshold=(high+low)/2,runs=[];
 let dark=false;
 for(const v of line){
  if((v<threshold)!==dark){runs.push(1);dark=!dark}
  else if(runs.length)runs[runs.length-1]++;
 }
 if(!dark)runs.pop();
 for(const arr of [runs,[...runs].reverse()]){
  for(let i=0;i+43<=arr.length;i+=2){
   const unit=(arr[i]+arr[i+1]+arr[i+2])/3;
   if(unit<1.3||arr.slice(i,i+3).some(x=>Math.abs(x-unit)>unit*.55))continue;
   for(const count of [12,8]){
    const center=i+3+count*2,end=center+5+count*2;
    if(end+3>arr.length||[...arr.slice(center,center+5),...arr.slice(end,end+3)].some(x=>Math.abs(x-unit)>unit*.6))continue;
    let digits='',parity='';
    for(let n=0;n<count;n++){
     const start=i+3+n*4+(n>=count/2?5:0),bars=arr.slice(start,start+4);
     const width=bars.reduce((a,b)=>a+b)/7;
     if(Math.abs(width-unit)>unit*.5)break;
     const key=bars.map(x=>Math.round(x/width)).join('');
     let digit=eanWidths.indexOf(key);
     if(n<count/2){
      if(digit<0&&count===12){digit=eanWidths.indexOf([...key].reverse().join(''));parity+='G'}
      else parity+='L';
     }
     if(digit<0)break;
     digits+=digit;
    }
    if(digits.length!==count)continue;
    if(count===12){const lead=eanParity.indexOf(parity);if(lead<0)continue;digits=lead+digits}
    if([...digits].reverse().reduce((sum,x,n)=>sum+Number(x)*(n%2?3:1),0)%10===0)return digits;
   }
  }
 }
 return '';
}
export function eanImage(image,doc){
 const w=image.videoWidth||image.width,h=image.videoHeight||image.height;
 if(!w||!h)return '';
 const c=doc.createElement('canvas'),scale=Math.min(1,1600/Math.max(w,h));
 c.width=w*scale;c.height=h*scale;
 const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0,c.width,c.height);
 for(const y of [.5,.45,.55,.4,.6,.35,.65,.3,.7,.25,.75,.2,.8]){
  const data=ctx.getImageData(0,Math.floor(c.height*y),c.width,1).data,line=new Uint8Array(c.width);
  for(let x=0;x<c.width;x++)line[x]=(data[x*4]+data[x*4+1]*2+data[x*4+2])/4;
  const code=readEanLine(line);if(code)return code
 }
 return ''
}

// The scanner is only fetched when somebody wants to scan.
const openScan=(p,t,goal)=>import('./product-scan.js?v=0.93.0-beta.7').then(m=>p.isConnected&&m.scanWindow(p,t,goal)).catch(()=>{p.error=t('Der Scanner konnte nicht geladen werden. Bitte versuche es noch einmal.','The scanner could not be loaded. Please try again.');p.render()});
const CODE_ICON='<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M8 8v8M11 8v8M14 8v8M16.500 8v8"/>';
/** Next to the search, in the form for something new, and on an empty page. */
function scanButtons(p,t,main){
 if(!p.accessAllowed('pantry_add')||p.pantryDraft?.id)return;
 const make=(cls,wide)=>{const b=main.ownerDocument.createElement('button');b.type='button';b.className=cls;b.dataset.pantryScan='';b.disabled=!!p.busy;b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+CODE_ICON+'</svg>';const say=t('Barcode scannen','Scan Barcode');if(wide)b.append(Object.assign(main.ownerDocument.createElement('span'),{textContent:say}));else{b.setAttribute('aria-label',say);b.title=say}b.addEventListener('click',e=>{e.stopPropagation();openScan(p,t,'pantry')});return b};
 const search=main.querySelector('.pantry-tools:not([hidden])>input'),form=main.querySelector('.shopping-editor .fields'),empty=main.querySelector('.pantry-inventory .module-empty,.pantry-inventory .empty');
 if(search){const line=main.ownerDocument.createElement('div');line.className='pantry-search-line';search.before(line);line.append(search,make('pantry-scan',false))}
 if(form)form.before(make('pantry-scan-wide',true));else if(empty&&!search){
  // Both ways to begin belong together: one line on a computer, equal widths on a phone.
  const pair=main.ownerDocument.createElement('div'),first=empty.querySelector('button');pair.className='pantry-begin';if(first)pair.append(first);pair.append(make('pantry-scan-wide',true));empty.append(pair)}
}

function openTools(panel,t,area,title,lang,initial=0){
 if(panel.activeDialog||panel.busy||panel.demoActive||!panel.isConnected)return;
 const root=panel.shadowRoot,dialog=node(root,'dialog',null,'hp-dialog'),head=bar(dialog);
 node(head,'h2',title);dialog.setAttribute('aria-label',title);
 const status=node(dialog,'p','','hp-status'),body=node(dialog,'div',null,'hp-body');
 status.setAttribute('role','status');
 const scope=panel.platformClient.requestScope(),prefs=panel.data.preferences||{};
 const active=()=>panel.activeDialog?.element===dialog&&panel.isConnected&&panel.platformClient.requestScope()===scope&&!panel.demoActive&&!panel.accessGate;
 let changed=false,busy=false,stopCamera=()=>{},d={},book,books=[],openSection=initial,selectedId='';
 let list=panel.kitchenListId?.()||'',week=panel.mealWeek||panel.data.week,year=Number(panel.data.today.slice(0,4));
 function close(){
  stopCamera();dialog.close();dialog.remove();
  if(panel.activeDialog?.element!==dialog)return;
  panel.activeDialog=null;
  if(!panel.isConnected||panel.platformClient.requestScope()!==scope)return;
  if(panel.dialogRenderPending){panel.dialogRenderPending=false;panel.render()}
  if(changed)void panel.load(true);
 }
 panel.activeDialog={element:dialog,finish:close};
 button(head,t('Schließen','Close'),close);
 for(const k of ['click','change','input','keydown'])dialog.addEventListener(k,e=>e.stopPropagation());
 dialog.addEventListener('cancel',e=>{e.preventDefault();close()});dialog.showModal();
 const money=v=>formatMoney(v/100,lang==='de'?'de-DE':'en-GB');
 const price=x=>(x/100).toFixed(2);
 const fail=msg=>{throw Object.assign(Error(msg),{display:true})};
 const check=()=>{if(!active())throw Error('closed')};
 async function run(fn){
  if(busy||!active())return;
  busy=true;body.inert=true;status.textContent=t('Wird geladen …','Loading …');
  try{const msg=await fn();if(active())status.replaceChildren(...(Array.isArray(msg)?msg:[typeof msg==='string'?msg:'']))}
  catch(e){
   if(e?.code==='unauthorized'||e?.code==='session_required'){close();return}
   if(active())status.textContent=e?.display?e.message:e.message==='file'?t('JPG, PNG oder PDF bis 512 KiB auswählen.','Choose JPG, PNG or PDF up to 512 KiB.'):t('Eingaben prüfen und bei Änderungen die Ansicht neu öffnen.','Check your entries and reopen to refresh.');
  }finally{busy=false;body.inert=false}
 }
 const act=(parent,label,fn,primary=false)=>button(parent,label,()=>run(fn),primary);
 const ask=(type,payload)=>{check();return panel.request(type,payload)};
 const shared=(op,x={})=>ask('dashboard',{action:'household_tools',area,week,list_id:list,revision:d.revision,op,...x});
 const ledger=(op,x={})=>ask('private',{module:'finance',action:'ledger',book_id:book,year,revision:d.revision,op,...x});
 const catalog=()=>ask('private',{action:'list',module:'finance'});
 const storages=[['ambient',t('Vorratsschrank','Cupboard')],['fridge',t('Kühlschrank','Fridge')],['freezer',t('Gefriertruhe','Freezer')]];
 function destination(parent){
  const row=bar(parent),storage=select(row,t('Lagerung','Storage'),storages),location=field(row,t('Lagerort','Location'));
  return ()=>({storage:storage.value,location:location.value});
 }
 const listChoice=(parent,rows)=>picker(parent,t('Einkaufsliste','Shopping List'),rows,t('Standardliste','Default List'));
 async function refresh(){
  stopCamera();
  if(area==='finance'){
   books=await catalog();book=book||books.find(x=>x.id===panel.privateId)?.id||books[0]?.id;
   d=book?await ledger('view'):{};
  }else d=await shared('view');
  check();body.replaceChildren();
  ({shopping,pantry,maintenance,finance,meals,recipes})[area]();
 }
 async function save(op,params={}){
  const result=await (area==='finance'?ledger:shared)(op,params);
  changed=true;await refresh();return t('Gespeichert.','Saved.');
 }
 function group(title,index){
  const el=section(body,title,index===openSection);el.ontoggle=()=>{
   if(!el.open||!el.isConnected)return;
   openSection=index;
   for(const other of body.querySelectorAll(':scope > details'))if(other!==el)other.open=false;
  };return el;
 }
 function shopping(){
  const target=listChoice(body,d.lists);target.value=list;target.onchange=()=>run(()=>{list=target.value;return refresh()});
  const first=d.prices[0];
  node(body,'h3',t('Geschätzte Summe','Estimated total')+' · '+money(first.total));
  node(body,'small',t('Offene Positionen ohne Preis','Unpriced open items')+' · '+first.unknown+' / '+first.items.length);
  basketPlan(panel,t,d.basket,body);
  const comparison=group(t('Preise vergleichen','Compare Prices'),0);
  node(comparison,'small',t('Katalog je Profilliste und zuletzt bestätigte Bonpreise. Nur gleiche Artikel und kompatible Einheiten.','Catalogue by store list and latest confirmed receipt prices. Only matching items and compatible units.'));
  for(const entry of d.prices){
   const x=section(comparison,(entry.store||t('Alle Profile','All Stores'))+' · '+money(entry.total)+' · '+(entry.items.length-entry.unknown)+'/'+entry.items.length);
   for(const item of entry.items)node(x,'p',[item.name,item.quantity,item.cents==null?'?':money(item.cents)].filter(Boolean).join(' · '));
  }
  const receipt=group(t('Kassenbon übernehmen','Import Receipt'),1);
  node(receipt,'small',t('Fotografiere den ganzen Bon von oben, am besten auf dunklem Untergrund. Er wird auf deinem Gerät gelesen, das Foto wird nicht gespeichert. Bestätigte Artikel sieht der ganze Haushalt.','Take a photo of the whole receipt from above, best on a dark surface. It is read on your device and the photo is not stored. The whole household sees confirmed items.'));
  const photo=field(receipt,t('Bon fotografieren oder auswählen','Take or choose receipt photo'),'file');photo.accept='image/jpeg,image/png';
  const raw=field(receipt,t('Bontext oder manuelle Eingabe','Receipt text or manual entry'),'textarea');
  const draft=node(receipt,'div');draft.className='hp-draft';
  const provider=prefs.ai_text_entity;
  const ai=prefs.receipt_ai&&prefs.ai_enabled&&provider&&((panel.hass.states?.[provider]?.attributes?.supported_features||0)&3)===3?field(receipt,t('Foto einmalig an KI senden','Send photo once to AI')+' · '+provider,'checkbox'):null;
  if(ai)node(receipt,'small',t('Während der Verarbeitung können Personen mit Zugriff auf lokale Medien das Bonfoto sehen. Es liegt so lange im gemeinsamen Medienordner von Home Assistant und wird danach gelöscht.','While it is being read, people with access to local media can see the receipt photo. It is in the shared media folder of Home Assistant for that time and is deleted afterwards.'));
  // Separate pieces, so that every language can translate each of them.
  const outcome=({count,gap},none)=>[...(count?[count+' '+(count===1?t('Artikel erkannt. Bitte prüfen.','item found. Please check it.'):t('Artikel erkannt. Bitte prüfen.','items found. Please check them.'))]:[none]),
    ...(count&&gap?[' ',t('Differenz zum Bonbetrag:','Difference to the receipt total:'),' '+money(Math.abs(gap))]:[])];
  const scan=async()=>{
   const f=photo.files[0];if(!f)fail(t('Wähle zuerst ein Foto.','Choose a photo first.'));
   const page=dialog.ownerDocument,consent=!!ai?.checked;if(ai)ai.checked=false;
   status.textContent=t('Der Bon wird gelesen …','Reading the receipt …');
   let found=null,text='',aiFailed=false;
   if(consent)try{
    const result=await ask('recipe_document',{kind:'image',file:await photoUpload(page,f),receipt:true,language:lang,consent:true,ai_consent:true,entity:provider});
    found=result.receipt||null;text=result.text||'';aiFailed=!found;
   }catch(e){if(['unauthorized','session_required'].includes(e?.code))throw e;aiFailed=true}
   check();
   if(!found&&!text)try{
    text=await readPhoto(page,f,{server:file=>ask('recipe_document',{kind:'image',file,receipt:true,language:lang,consent:true}),receipt:true,rate:receiptQuality,
     progress:part=>{if(active())status.textContent=t('Der Bon wird gelesen …','Reading the receipt …')+' '+Math.round(part*100)+' %'}});
   }catch(e){
    if(['unauthorized','session_required'].includes(e?.code))throw e;
    fail(e?.code==='photo_unreadable'?t('Dieses Foto lässt sich nicht öffnen. Nimm ein JPG oder PNG.','This photo cannot be opened. Use a JPG or PNG.'):t('Dieses Gerät kann das Foto nicht lesen. Füge den Bontext ein oder trage die Artikel von Hand ein.','This device cannot read the photo. Paste the receipt text or enter the items by hand.'));
   }
   check();photo.value='';raw.value=text;
   const result=review(found);if(result.count)draft.scrollIntoView?.({block:'start'});
   return [...(aiFailed?[t('Die KI konnte den Bon nicht auswerten. Er wurde auf deinem Gerät gelesen.','The AI could not read the receipt. It was read on your device.'),' ']:[]),
    ...outcome(result,t('Keine Artikel erkannt. Fotografiere den Bon noch einmal, glatt, hell und möglichst groß im Bild.','No items found. Take the photo again with the receipt flat, well lit and filling the picture.'))];
  };
  const make=bar(receipt);
  act(make,ai?t('Foto auswerten','Read Photo'):t('Foto lesen','Read Photo'),scan);
  // Without a choice to make, picking the photo is enough.
  if(!ai)photo.addEventListener('change',()=>{if(photo.files.length)void run(scan)});
  act(make,t('Entwurf aus Text erstellen','Make Draft from Text'),()=>outcome(review(),t('Keine Artikel gefunden.','No items found.')));
  receipt.append(draft);
  function review(aiDraft){
   draft.replaceChildren();
   // The shared kitty: who paid, for whom, and single items that only one person pays for.
   const people=(panel.data.people||[]).map(x=>({id:x.id,name:x.name})),kitty=prefs.kitty_enabled===true&&people.length>1,wanted=new Map((panel.data.shopping||[]).filter(x=>x.for_person).map(x=>[normalized(x.name),x.for_person]));let pool=null;
   const parsed=aiDraft||parseReceipt(raw.value),choice=bar(draft),store=picker(choice,t('Supermarkt','Store'),d.stores,t('Ohne Profil','No profile'));
   const date=field(choice,t('Kaufdatum','Purchase date'),'date',d.today);
   const stamp=raw.value.match(/\b(\d{1,2})[./ ] ?(\d{1,2})[./] ?(20\d{2}|\d{2})\b/);
   if(parsed.date)date.value=parsed.date;
   else if(stamp){const [day,month]=monthFirst()&&stamp[0].includes('/')?[stamp[2],stamp[1]]:[stamp[1],stamp[2]];date.value=stamp[3].padStart(4,'20')+'-'+month.padStart(2,'0')+'-'+day.padStart(2,'0')}
   // Without a date the purchase cannot be saved, so say it here and not only at the end.
   const undated=node(date.closest('label'),'small',null,'caption'),dated=read=>{undated.textContent=date.value?t('Auf dem Bon nicht gefunden. Bitte prüfen, ob es heute war.','Not found on the receipt. Please check whether it was today.'):t('Bitte das Kaufdatum eintragen.','Please enter the purchase date.');undated.hidden=!!date.value&&read!==false};date.addEventListener('input',dated);date.addEventListener('change',dated);dated(!!(parsed.date||stamp)||!raw.value.trim());
   const market=field(choice,t('Marktname','Store name'),'text',parsed.store||raw.value.match(/\b(?:ALDI(?:\s*(?:S[ÜU]D|NORD))?|REWE|EDEKA|LIDL|PENNY|NETTO|KAUFLAND|ROSSMANN|DM)\b/i)?.[0]||'');
   store.value=d.stores.find(s=>normalized(parsed.store||raw.value.slice(0,200)).includes(normalized(s.name)))?.id||'';
   const items=node(draft,'div'),lines=[];items.className='hp-receipt-items';
   const refresh=()=>lines.forEach(x=>x.match());store.onchange=market.onchange=refresh;
   // One short line per item, so that a long receipt stays easy to check. Tapping it opens the details.
   function add(item={},open=!item.name){
    const row=node(items,'article'),fold=node(row,'details',null,'hp-receipt-item'),head=node(fold,'summary'),label=node(head,'span',null,'hp-receipt-name'),more=node(label,'small'),
     name=field(fold,t('Artikel','Item'),'text',item.name||''),line=bar(fold),
     qty=number(line,t('Menge','Quantity'),item.quantity||1,.001,'0.001'),
     unit=select(line,t('Einheit','Unit'),[['piece',t('Stück','pieces')],['pack',t('Packung','pack')],...['kg','g','l','ml'].map(u=>[u,u])]),
     // The price stands in the row itself, so that a wrong one is corrected without opening anything.
     cost=number(row,priced(t('Preis (€)','Price (€)')),item.cents?price(item.cents):'',.01,'.01');cost.closest('label').classList.add('hp-receipt-cost');cost.inputMode='decimal';cost.placeholder=(0).toLocaleString(lang==='de'?'de-DE':'en-GB',{minimumFractionDigits:2});
    line.className='hp-receipt-numbers';unit.value=item.unit||'piece';
    const article=field(fold,t('Artikelnummer (optional)','Article number (optional)'),'text',item.code||''),code=()=>article.value.replace(/\s/g,'');article.inputMode='numeric';article.maxLength=20;article.autocomplete='off';
    const product=picker(fold,t('Produkt','Product'),d.products||[],t('Keine Zuordnung','No match'));
    const whose=kitty?picker(fold,t('Für wen?','For whom?'),people,t('Für alle','For everyone')):null;if(whose){whose.dataset.receiptOwner='';whose.closest('label').dataset.noI18n='';whose.value=item.owner||wanted.get(normalized(item.name))||''}
    const suggest=button(fold,'',()=>{chosen=true;product.value=suggest.dataset.product;suggest.hidden=true;show();product.focus()});
    // What someone chose stays, also when a field changes later.
    let chosen=false;product.addEventListener('change',()=>{chosen=true;suggest.hidden=true});
    // A number this shop printed before brings back the name and product that were confirmed then.
    let read=name.value;
    function match(){
     const shop=normalized(d.stores.find(s=>s.id===store.value)?.name||market.value),learned=code()&&shop?[...(d.codes||[])].reverse().find(x=>x[1]===code()&&normalized(x[0])===shop):null;
     if(learned&&name.value===read){name.value=read=learned[2];const linked=(d.products||[]).find(x=>x.id===learned[3]);if(linked&&!chosen){product.value=linked.id;suggest.hidden=true;show();return}}
     if(chosen){show();return}
     const {known,suggestion}=receiptMatch(name.value,store.value||market.value,d.products||[],d.aliases);
     product.value=known?.id||'';suggest.hidden=!suggestion;
     // Leaving a field runs this while the button is already pressed. Safari drops the tap when its text is replaced then.
     if(suggestion){const text=t('Zuordnen','Match')+' · '+suggestion.name;suggest.dataset.product=suggestion.id;if(suggest.textContent!==text)suggest.textContent=text}
     show();
    }
    function show(){
     const part=(text,own)=>{if(more.childNodes.length)more.append(' · ');const n=node(more,'span',text);if(own)n.dataset.noI18n=''},title=name.value.trim(),linked=product.value&&product.selectedOptions[0]?.textContent;
     label.replaceChildren(node(label,'span',title||t('Name fehlt','Name missing')),more);if(title)label.firstChild.dataset.noI18n='';more.replaceChildren();
     part((Number(qty.value)||0).toLocaleString(lang==='de'?'de-DE':'en-GB',{maximumFractionDigits:3})+' '+unitName(unit.value,t));
     if(code()){part(t('Nr.','No.'));more.append(' ');node(more,'span',code()).dataset.noI18n=''}
     if(linked&&normalized(linked)!==normalized(title))part(linked,true);
     if(whose&&pool?.on()&&whose.value){part(t('nur für','just for'));more.append(' ');node(more,'span',whose.selectedOptions[0].textContent).dataset.noI18n=''}
     row.classList.toggle('hp-incomplete',!title||!Number(cost.value));
    }
    name.onchange=article.onchange=match;row.addEventListener('input',show);row.addEventListener('change',show);match();fold.open=open;
    // Says what is wrong with this item and opens it at the right field.
    const problem=()=>{
     const [box,text]=!name.value.trim()?[name,t('Bitte den Namen des Artikels eintragen.','Please enter the name of the item.')]:!(Number(qty.value)>0)?[qty,t('Bitte die Menge prüfen.','Please check the quantity.')]:!(Number(cost.value)>0)?[cost,t('Bitte den Preis prüfen.','Please check the price.')]:code()&&!/^\d{4,14}$/.test(code())?[article,t('Eine Artikelnummer hat 4 bis 14 Ziffern.','An article number has 4 to 14 digits.')]:[];
     if(box){if(box!==cost)fold.open=true;setTimeout(()=>box.isConnected&&box.focus())}return text;
    };
    const mark=node(label,'em',null,'hp-receipt-doubt');mark.hidden=true;
    // A guess at a digit is only ever a guess: it takes a tap, each one for itself.
    const fix=button(row,'',()=>{cost.value=price(Number(fix.dataset.cents));show();calculate();cost.focus()});fix.className='hp-receipt-fix';fix.hidden=true;
    const doubt=x=>{label.append(mark);mark.hidden=!x;row.classList.toggle('hp-doubtful',!!x);fix.hidden=!x?.fits;if(x){mark.replaceChildren(node(mark,'span',x.fits?t('Bitte prüfen, vielleicht','Please check, maybe'):t('Preis bitte prüfen','Please check the price')));if(x.fits){mark.append(' '+money(x.fits));fix.dataset.cents=x.fits;fix.textContent=t('Übernehmen','Apply');fix.setAttribute('aria-label',t('Übernehmen','Apply')+' · '+money(x.fits)+' · '+name.value)}}};
    lines.push({row,match,problem,show,whose,doubt,edit:()=>{cost.focus();cost.select?.()},doubtful:()=>!mark.hidden,read:()=>({...(product.value?{product_id:product.value}:{}),...(code()?{code:code()}:{}),name:name.value,quantity:qty.value,unit:unit.value,cents:cents(cost.value)})});
    button(fold,t('Entfernen','Remove'),()=>{const next=row.nextElementSibling||row.previousElementSibling;row.remove();calculate();(next?.querySelector('summary')||extra).focus()});
    return name;
   }
   for(const x of parsed.lines.length?parsed.lines:[{}])add(x);
   let plain=false;
   const extra=button(draft,t('Artikel ergänzen','Add Item'),()=>{plain=false;const n=add();pool?.sync();n.focus()});
   const totals=bar(draft),adjust=number(totals,priced(t('Korrektur inkl. Rabatt (€)','Adjustment incl. discounts (€)')),price(parsed.adjustment||0),-100000,'.01'),
    total=number(totals,priced(t('Bonbetrag (€)','Receipt total (€)')),parsed.total?price(parsed.total):'',.01,'.01');
   // What does not add up is never balanced on its own: either a price is wrong, or somebody takes over the rest on purpose.
   const open=node(draft,'div',null,'hp-receipt-gap'),openText=node(open,'strong'),farText=node(open,'p',t('Viele Preise wurden wohl falsch gelesen. „Nur Gesamtbetrag“ stimmt auf jeden Fall.','Many prices were probably misread. "Total Only" is right in any case.')),choices=node(open,'div',null,'hp-receipt-choices');farText.hidden=true;
   // The first item with a doubtful price. Without one the most likely: the most expensive one when the items are too much, otherwise the cheapest.
   const correct=button(choices,t('Preise korrigieren','Correct the Prices'),()=>{
    const there=lines.filter(l=>l.row.isConnected),cost=l=>Number(l.read().cents)||0,too=missing()<0,row=there.find(l=>l.doubtful())||there.reduce((a,b)=>!a||(too?cost(b)>cost(a):cost(b)<cost(a))?b:a,null);
    if(row)row.edit();else extra.click();
   });
   const only=button(choices,'',()=>{
    plain=true;const amount=total.value,l=(lines.forEach(x=>x.row.remove()),lines.length=0,adjust.value=price(0),add({name:t('Einkauf','Groceries'),quantity:1,unit:'piece',cents:cents(amount)}));alone();pool?.sync();calculate();l.closest('details')?.querySelector('summary')?.focus();
   });
   button(open,t('Rest als Korrektur übernehmen','Apply the Rest as Adjustment'),()=>{adjust.value=price(cents(adjust.value)+missing());calculate();adjust.focus()});
   open.setAttribute('role','status');open.hidden=true;
   const missing=()=>{try{return total.value===''?0:cents(total.value)-read().reduce((s,x)=>s+x.cents,cents(adjust.value))}catch{return 0}};
   const summary=node(draft,'p'),read=()=>lines.filter(l=>l.row.isConnected).map(l=>l.read());
   function calculate(){
    try{summary.textContent=t('Berechnet','Calculated')+' · '+money(read().reduce((s,x)=>s+x.cents,cents(adjust.value)))+(cents(adjust.value)?' · '+t('Korrektur enthalten','Adjustment included'):'')}catch{summary.textContent=''}
    const rest=missing(),there=lines.filter(l=>l.row.isConnected),far=rest&&receiptFarOff(rest,cents(total.value));open.hidden=!rest;
    let doubts=[];try{doubts=rest?receiptSuspects(read(),cents(adjust.value),cents(total.value)):[]}catch{}there.forEach((l,i)=>l.doubt(doubts.find(x=>x.i===i)));
    // When much was misread, the total alone is the safe way and stands first.
    only.classList.toggle('active',!!far);if(far)choices.prepend(only);else choices.append(only);farText.hidden=!far;
    only.textContent=t('Nur Gesamtbetrag','Total Only')+' · '+(rest?money(cents(total.value)):'');
    if(rest){openText.replaceChildren();[[t('Bon','Receipt'),cents(total.value)],[t('Artikel','Items'),cents(total.value)-rest],[rest<0?t('zu viel','too much'):t('fehlen','missing'),Math.abs(rest)]].forEach(([name,sum],i)=>{if(i)openText.append(' · ');const part=node(openText,'span');if(i<2){node(part,'span',name);part.append(' '+money(sum))}else{part.append(money(sum)+' ');node(part,'span',name)}})}
   }
   draft.oninput=calculate;calculate();
   const stock=prefs.pantry_enabled===false?null:field(draft,t('Auch als Vorräte einbuchen','Also add to pantry'),'checkbox');
   const stockDetails=node(draft,'div');stockDetails.hidden=true;
   if(stock)stock.onchange=()=>{stockDetails.hidden=!stock.checked};
   const location=stock?destination(stockDetails):()=>({});
   // One line called groceries is no item for the pantry.
   function alone(){if(stock){stock.checked=false;stockDetails.hidden=true;stock.closest('label').hidden=true}}
   if(kitty){
    const on=field(draft,t('In die gemeinsame Kasse','Into the shared kitty'),'checkbox'),box=node(draft,'div',null,'hp-kitty'),payer=picker(box,t('Wer hat bezahlt?','Who paid?'),people),group=node(box,'fieldset'),info=node(box,'small',t('Tippe oben auf einen Artikel, wenn er nur für eine Person ist.','Tap an item above when it is only for one person.'));
    on.checked=householdType(panel)==='flat';on.dataset.receiptKitty='';info.className='caption';payer.value=people.some(x=>x.id===panel.data.self_person)?panel.data.self_person:people[0].id;node(group,'legend',t('Den Rest teilen sich','The rest is shared by'));
    const who=people.map(x=>{const c=field(group,x.name,'checkbox');c.checked=true;c.closest('label').dataset.noI18n='';return [x.id,c]});payer.closest('label').querySelectorAll('option').forEach(o=>o.dataset.noI18n='');
    const sync=()=>{box.hidden=!on.checked;for(const l of lines){if(l.whose)l.whose.closest('label').hidden=!on.checked;l.show()}};on.addEventListener('change',sync);
    pool={on:()=>on.checked,sync,read:()=>on.checked?{payer:payer.value,people:who.filter(x=>x[1].checked).map(x=>x[0]),lines:lines.filter(l=>l.row.isConnected).map(l=>l.whose?.value||''),title:t('Einkauf','Groceries')}:null};sync();
   }
   let account;const booking=node(draft,'div');
   if(prefs.finance_enabled)act(draft,t('Optional ins Haushaltsbuch übertragen','Optionally Post to Ledger'),async()=>{
    if(account){account.focus();return}
    const choices=await catalog();check();
    if(!choices.length)fail(t('Lege zuerst ein Haushaltsbuch an.','Create a finance book first.'));
    account=picker(booking,t('Haushaltsbuch','Finance Book'),choices,t('Keine Übertragung','No transfer'));
    account.focus();
   });
   act(draft,t('Einkauf bestätigen','Confirm Purchase'),async()=>{
    for(const line of lines)if(line.row.isConnected){const wrong=line.problem();if(wrong)fail(wrong)}
    const at=(box,text)=>{setTimeout(()=>box.isConnected&&box.focus());fail(text)};
    if(!date.value)at(date,t('Bitte das Kaufdatum eintragen.','Please enter the purchase date.'));
    if(!(Number(total.value)>0))at(total,t('Bitte den Bonbetrag eintragen.','Please enter the receipt total.'));
    const rows=read(),adjustment=cents(adjust.value),amount=cents(total.value);
    if(!rows.length)fail(t('Bitte mindestens einen Artikel eintragen.','Please enter at least one item.'));
    if(rows.reduce((s,x)=>s+x.cents,adjustment)!==amount)at({isConnected:true,focus:()=>correct.click()},t('Die Artikel passen noch nicht zum Bonbetrag. Korrigiere die Preise oder übernimm nur den Gesamtbetrag.','The items do not match the receipt total yet. Correct the prices or take the total only.'));
    const target=account?.value,split=pool?.read();if(split&&!split.people.length&&split.lines.some(x=>!x))fail(t('Bitte wählen, wer sich den Rest teilt.','Please choose who shares the rest.'));
    const result=await shared('checkout',{lines:rows,date:date.value,store:store.value,note:market.value,adjustment,cents:amount,stock:!!stock?.checked,...location(),...(plain&&rows.length===1?{total_only:true,stock:false}:{}),...(split?{kitty:split}:{}),confirmed:true});
    changed=true;
    let message=split?t('Einkauf gespeichert und in die Kasse eingetragen.','Purchase saved and added to the kitty.'):t('Einkauf gespeichert.','Purchase saved.');
    if(target){
     try{
      const latest=(await catalog()).find(x=>x.id===target);
      await ledger('post',{revision:latest.revision,book_id:target,spend_id:result.spend_id,category:t('Einkauf','Shopping'),confirmed:true});
      message=t('Einkauf gespeichert und gebucht.','Purchase saved and posted.');
     }catch{message=t('Einkauf gespeichert. Übertragung offen. Bitte in Finanzen die Banktreffer und Berechtigung prüfen.','Purchase saved. Transfer pending. Review matches and permissions in Finance.')}
    }
    await refresh();return message;
   },true);
   // A misread price must not disappear silently in the adjustment.
   const gap=parsed.total==null?0:parsed.total-(parsed.adjustment||0)-parsed.lines.reduce((sum,x)=>sum+x.cents,0);
   return {count:parsed.lines.length,gap};
  }
  scanner(group(t('Mehrere Produkte scannen','Scan Multiple Products'),2));
  const history=group(t('Letzte Einkäufe','Recent Purchases'),3);
  for(const x of [...d.spend].reverse()){
   const row=section(history,[localDate(x.date),x.note,money(x.cents)].filter(Boolean).join(' · '));
   for(const l of x.lines||[])node(row,'p',[l.name,l.quantity+' '+unitName(l.unit,t),money(l.cents)].join(' · '));
   if(x.adjustment)node(row,'small',money(x.adjustment));
  }
 }
 function scanner(box){
  const code=field(box,t('Barcode aus dem Produktkatalog','Barcode from product catalogue'));
  code.inputMode='numeric';const actions=bar(box),video=node(box,'video');video.muted=true;video.playsInline=true;video.hidden=true;
  const message=node(box,'p'),cart=node(box,'div'),basket=new Map();
  const create=button(box,t('Produkt mit diesem Barcode anlegen','Create Product with This Barcode'),async()=>{
   if(!active()||!/^\d{8,14}$/.test(code.value.trim()))return;
   const barcode=code.value.trim();
   if(panel.kitchenProductDraft||panel.shoppingDraft?.name||panel.shoppingDraft?.id||basket.size){
    message.textContent=t('Bitte zuerst den Entwurf oder die gescannten Artikel speichern.','Save the draft or scanned items first.');return
   }
   close();await panel.kitchenAct('kitchen-product-new','');
   if(panel.platformClient.requestScope()===scope&&panel.kitchenProductDraft&&panel.tab==='shopping'){
    panel.kitchenProductDraft.barcode=barcode;panel.render();
    const target=panel.shadowRoot.querySelector('[data-kitchen-product="barcode"]');
    for(let parent=target;parent;parent=parent.parentElement)if(parent.tagName==='DETAILS')parent.open=true;
    target?.focus();
   }
  });create.hidden=true;
  function add(raw){
   if(!raw?.trim())return;
   const product=d.products.find(x=>x.barcode&&x.barcode===raw.trim());
   create.hidden=!!product||!/^\d{8,14}$/.test(raw.trim());if(!product){code.value=raw.trim();stopCamera();message.textContent=t('Unbekannter Barcode. Bitte zuerst im Produktkatalog speichern.','Unknown barcode. Save in product catalogue first.');return}
   const item=basket.get(product.id)||{id:product.id,name:product.name,count:0};
   item.count++;basket.set(product.id,item);message.textContent=product.name;draw();
   code.value='';code.focus();
  }
  function draw(){
   cart.replaceChildren();
   for(const x of basket.values()){
    const row=bar(cart);node(row,'strong',x.name+' × '+x.count);
    button(row,'−1',()=>{if(--x.count===0)basket.delete(x.id);draw()});
   }
  }
  code.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();add(code.value)}});
  button(actions,t('Erfassen','Add Scan'),()=>add(code.value));
  const photo=field(box,t('Barcode fotografieren','Photograph barcode'),'file');
  photo.accept='image/*';photo.setAttribute('capture','environment');
  photo.addEventListener('change',()=>run(async()=>{
   const file=photo.files[0];if(!file||file.size>12*1024*1024)throw Error('file');
   const image=await createImageBitmap(file);
   try{
    const hit=globalThis.BarcodeDetector?(await new BarcodeDetector().detect(image).catch(()=>[]))[0]?.rawValue:'';
    if(!active())return;
    const value=hit||eanImage(image,dialog.ownerDocument);
    if(value)add(value);else message.textContent=t('Barcode waagerecht und scharf aufnehmen.','Keep the barcode horizontal and in focus.');
   }finally{image.close();photo.value=''}
  }));
  if(navigator.mediaDevices?.getUserMedia){
   let stream,timer,epoch=0;
   stopCamera=()=>{epoch++;clearTimeout(timer);stream?.getTracks().forEach(x=>x.stop());video.srcObject=null;video.hidden=true};
   act(actions,t('Kamera starten','Start Camera'),async()=>{
    stopCamera();const id=epoch,detector=globalThis.BarcodeDetector?new BarcodeDetector():null;
    const current=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}}});
    if(!active()||epoch!==id){current.getTracks().forEach(x=>x.stop());return}
    stream=current;video.srcObject=current;video.hidden=false;
    try{await video.play()}catch(e){stopCamera();throw e}
    let last='',seen=0;
    async function tick(){
     if(!active()||id!==epoch){current.getTracks().forEach(x=>x.stop());return}
     try{
      const hit=detector?(await detector.detect(video))[0]?.rawValue:eanImage(video,dialog.ownerDocument);
      if(id!==epoch||!active())return;
      if(hit){if(hit!==last||Date.now()-seen>1300)add(hit);last=hit;seen=Date.now()}
      timer=setTimeout(tick,400);
     }catch{stopCamera();message.textContent=t('Manuelle Eingabe verwenden.','Use manual entry.')}
    }
    void tick();
   });
   button(actions,t('Kamera aus','Stop Camera'),()=>stopCamera());
   box.addEventListener('toggle',()=>{if(!box.open)stopCamera()});
  }else node(box,'small',t('Barcode per Tastatur oder USB-Scanner eingeben.','Enter barcode by keyboard or USB scanner.'));
  const items=()=>[...basket.values()].map(({id,count})=>({id,count}));
  act(box,t('Auf die Einkaufsliste','Add to Shopping List'),()=>save('scan',{items:items()}),true);
  if(prefs.pantry_enabled!==false){
   const location=destination(box);
   act(box,t('Als Vorrat einbuchen','Add to Pantry'),()=>save('scan',{items:items(),stock:true,...location()}));
  }
 }
 function pantry(){
  const groups=new Map(),storageName=key=>storages.find(([id])=>id===key)?.[1]||t('Sonstige','Other');
  for(const x of d.rows){
   const id=JSON.stringify([x.storage||'',x.location||'']);
   if(!groups.has(id))groups.set(id,{id,name:[storageName(x.storage),x.location].filter(Boolean).join(' · '),rows:[]});
   groups.get(id).rows.push(x);
  }
  const count=group(t('Inventur pro Lagerort','Count by Location'),0);
  if(!groups.size)node(count,'p',t('Noch keine Vorräte.','No stock yet.'));
  else{
   const location=picker(count,t('Lagerort','Location'),[...groups.values()]),form=node(count,'div');
   if(groups.has(selectedId))location.value=selectedId;
   function draw(){
    selectedId=location.value;
    const entries=groups.get(selectedId).rows,fields={};form.replaceChildren();
    node(form,'small',t('Alle Chargen zählen. Fehlende Bestände mit 0 erfassen.','Count every lot. Enter 0 for missing stock.'));
    for(const x of entries){
     fields[x.id]=number(form,[x.name,x.quantity+' '+unitName(x.unit,t),localDate(x.expiry)].filter(Boolean).join(' · '),'',0,'.001');
    }
    act(form,t('Inventur abschließen','Complete Count'),()=>{
     const [storage,location]=JSON.parse(selectedId);
     return save('count',{storage,location,counts:Object.fromEntries(Object.entries(fields).map(([id,f])=>[id,f.value]))});
    },true);
   }
   location.onchange=draw;draw();
  }
  const move=group(t('Bestand umbuchen','Transfer Stock'),1),lots=d.rows.filter(x=>x.quantity>0);
  if(lots.length){
   const source=picker(move,t('Charge','Lot'),lots.map(x=>({id:x.id,name:[x.name,x.location||storageName(x.storage),x.quantity+' '+unitName(x.unit,t),localDate(x.expiry)].filter(Boolean).join(' · ')})));
   const qty=number(move,t('Menge in der Einheit der Charge','Amount in lot units'),lots[0].quantity,.001,'.001');
   source.onchange=()=>qty.value=lots.find(x=>x.id===source.value).quantity;
   const dest=destination(move);
   act(move,t('Umbuchen','Transfer'),()=>save('move',{id:source.value,quantity:qty.value,...dest()}),true);
  }else node(move,'p',t('Keine verfügbaren Chargen.','No available lots.'));
  const history=group(t('Bewegungen und Abfälle','Movements and waste'),2);
  const waste=field(history,t('Nur entsorgte Mengen','Only discarded amounts'),'checkbox');
  const log=node(history,'div'),kind={move:t('Umbuchung','Transfer'),count:t('Inventur','Count'),consume:t('Verbraucht','Consumed'),discard:t('Entsorgt','Discarded'),add:t('Zugang','Added'),delete:t('Gelöscht','Deleted')};
  function render(){
   log.replaceChildren();let n=0;
   const rows=d.history.filter(x=>!waste.checked||x.kind==='discard');
   function more(){
    for(const x of rows.slice(n,n+30)){
     const name=x.name||d.rows.find(r=>r.id===x.stock_id)?.name||'…';
     node(log,'p',[localDate(x.date),kind[x.kind]||t('Korrektur','Adjustment'),name,
      x.kind==='move'?[x.origin,'→',x.destination,x.after,unitName(x.unit,t)].join(' '):x.kind==='discard'?(+(x.before-x.after).toFixed(3))+' '+unitName(x.unit,t):x.before+' → '+x.after+' '+unitName(x.unit,t)].join(' · '));
    }
    n+=30;next.hidden=n>=rows.length;
   }
   const next=button(history,t('Mehr anzeigen','Show More'),more);next.className='hp-more';more();
  }
  waste.onchange=()=>{history.querySelector('.hp-more')?.remove();render()};render();
  for(const [month,units] of Object.entries(d.monthly||{}))for(const [unit,x] of Object.entries(units))if(x.discard)node(history,'small',month+' · '+kind.discard+' · '+x.discard+' '+unit);
  const expired=group(t('MHD prüfen','Review Best-Before Dates'),3);
  node(expired,'p',t('Das MHD ist kein Sicherheitsurteil. Prüfe den Bestand selbst. Bei aktiviertem Nachkauf wird die Fehlmenge ohne diese Chargen ermittelt.','Best-before dates do not determine safety. Check stock yourself. Automatic restocking excludes these lots.'));
  for(const x of d.rows.filter(x=>x.expiry&&x.expiry<d.today&&x.quantity))node(expired,'p',[x.name,localDate(x.expiry),x.quantity+' '+unitName(x.unit,t),x.location].filter(Boolean).join(' · '));
 }
 function maintenance(){
  if(!d.devices.length){node(body,'p',t('Lege zuerst ein Gerät im Inventar an.','Add an inventory item first.'));return}
  const choice=picker(body,t('Gerät','Appliance'),d.devices);
  if(d.devices.some(x=>x.id===selectedId))choice.value=selectedId;
  choice.onchange=()=>{selectedId=choice.value;body.replaceChildren();maintenance()};
  const x=d.devices.find(x=>x.id===choice.value),id=x.id;selectedId=id;
  node(body,'h3',t('Kauf und Wartung','Purchase and Service')+' · '+money(x.total));
  const costs=group(t('Kosten und Verlauf','Costs and History'),0);
  const purchase=number(costs,priced(t('Kaufpreis (€)','Purchase price (€)')),price(x.purchase),0,'.01');
  act(costs,t('Kaufpreis speichern','Save Purchase Price'),()=>save('purchase',{id,cents:cents(purchase.value)}));
  for(const e of [...x.events].reverse()){
   const row=node(costs,'article');
   node(row,'strong',e.task);
   node(row,'p',[localDate(e.date),e.provider,e.part,e.shopping_id?t('Auf Einkaufsliste gesetzt','Added to shopping list'):money(e.cents)].filter(Boolean).join(' · '));
  }
  const files=group(t('Garantie, Belege und Anleitungen','Warranty, Receipts and Manuals'),1);
  node(files,'small',t('Für Haushaltsmitglieder sichtbar. PDF, JPG oder PNG, bis 512 KiB.','Shared with household members. PDF, JPG or PNG up to 512 KiB.'));
  const file=field(files,t('Dokument','Document'),'file');
  act(files,t('Hochladen','Upload'),async()=>save('upload',{id,file:await binaryFile(file.files[0])}),true);
  for(const f of x.files){
   const row=bar(files);
   act(row,f.name,async()=>{const r=await shared('file',{id,file_id:f.id});check();download(dialog.ownerDocument,r.file)});
   act(row,t('Löschen','Delete'),()=>{if(confirm(t('Dokument löschen?','Delete document?')))return save('remove_file',{id,file_id:f.id})});
  }
  const service=group(t('Wartung und Ersatzteile','Service and Parts'),2);
  if(!d.tasks.length){node(service,'p',t('Lege zuerst eine offene Wartung an.','Create an open maintenance task first.'));return}
  const task=picker(service,t('Offene Wartung','Open maintenance'),d.tasks,t('Bitte auswählen','Select a task')),
   part=picker(service,t('Ersatzteil','Spare part'),x.parts.map(v=>({id:v.name,name:v.name+' · '+v.quantity})),t('Kein Ersatzteil','No part'));
  if(x.parts.length&&prefs.shopping_enabled!==false){
   const line=bar(service),qty=number(line,t('Bestellmenge','Order quantity'),1,1),dest=listChoice(line,d.lists);
   act(service,t('Ersatzteil auf Einkaufsliste','Shop for Part'),()=>save('part',{id,maintenance:task.value,part:part.value,quantity:Number(qty.value),list_id:dest.value}));
  }
  const row=bar(service),date=field(row,t('Ausgeführt am','Service date'),'date',d.today),
   cost=number(row,priced(t('Kosten inkl. Teile (€)','Cost incl. parts (€)')),0,0,'.01'),provider=field(service,t('Dienstleister','Service provider'));
  act(service,t('Wartung abschließen','Complete Service'),()=>save('service',{id,maintenance:task.value,part:part.value,date:date.value,provider:provider.value,cents:cents(cost.value)}),true);
 }
 function recipes(){
  const output=group(t('Rezept drucken oder exportieren','Print or Export Recipe'),0);
  if(d.recipes.length){
   const recipe=picker(output,t('Rezept','Recipe'),d.recipes);
   if(d.recipes.some(x=>x.id===panel.recipeSelected))recipe.value=panel.recipeSelected;
   const load=()=>shared('recipe',{id:recipe.value}).then(x=>x.recipe);
   act(output,t('Druckansicht','Print View'),async()=>{
    const r=await load();check();
    printPage(r.title,[r.text,r.yield,r.totalTime,t('Zutaten','Ingredients'),r.ingredients,t('Zubereitung','Instructions'),r.instructions,r.notes,r.link]);
   });
   act(output,t('Schema.org als JSON-LD speichern','Save Schema.org JSON-LD'),async()=>{const r=await load();check();jsonFile(dialog.ownerDocument,r)});
  }else node(output,'p',t('Noch keine Rezepte.','No recipes yet.'));
  const bulk=group(t('Mehrere Rezeptlinks einlesen','Import Multiple Recipe Links'),1);
  node(bulk,'small',t('Bis zu zehn öffentliche HTTPS-Seiten. Beim Einlesen ruft Home Assistant jede Seite einzeln auf. Zwischen den Abrufen liegen zehn Sekunden.','Up to ten public HTTPS pages. Home Assistant contacts each site separately with ten seconds between requests.'));
  const urls=field(bulk,t('Eine Adresse pro Zeile','One URL per line'),'textarea'),list=node(bulk,'div');
  act(bulk,t('Seiten abrufen und prüfen','Fetch and Review Pages'),async()=>{
   const links=[...new Set(urls.value.trim().split(/\s+/))];
   if(links.length>10||links.some(u=>!/^https:\/\//i.test(u)))throw Error('url');
   list.replaceChildren();const drafts=[];
   for(const [i,url] of links.entries()){
    if(i)await new Promise(r=>setTimeout(r,10200));check();
    status.textContent=t('Lese Rezept ','Reading recipe ')+(i+1)+' / '+links.length;
    try{
     const response=await ask('recipe_source',{url,consent:true});check();
     const r=panel.recipeSourceDraft(response.source);
     const row=node(list,'article'),keep=field(row,r.title,'checkbox',true);node(row,'small',url);
     const title=field(row,t('Titel','Title'),'text',r.title),ingredients=field(row,t('Zutaten','Ingredients'),'textarea',r.ingredients),
      steps=field(row,t('Zubereitung','Instructions'),'textarea',r.instructions);
     drafts.push(()=>keep.checked?{...r,title:title.value,link:url,ingredients:ingredients.value,instructions:steps.value,images:[]}:null);
    }catch(e){if(['unauthorized','session_required'].includes(e?.code))throw e;node(list,'p',t('Nicht lesbar · ','Could not read · ')+url)}
   }
   if(drafts.length)act(list,t('Auswahl speichern','Save Selection'),()=>save('import',{drafts:drafts.map(fn=>fn()).filter(Boolean)}),true);
  },true);
  bulk.append(list);
 }
 function meals(){
  const slots=[['breakfast',t('Frühstück','Breakfast')],['lunch',t('Mittag','Lunch')],['dinner',t('Abend','Dinner')],['snack','Snack']];
  const shift=n=>{const date=new Date(week+'T12:00Z');date.setUTCDate(date.getUTCDate()+n);return date.toISOString().slice(0,10)};
  const nav=bar(body);nav.classList.add('hp-week');
  act(nav,t('Vorwoche','Previous Week'),()=>{week=shift(-7);return refresh()});
  node(nav,'strong',localDate(week)+' – '+localDate(shift(6)));
  act(nav,t('Folgewoche','Next Week'),()=>{week=shift(7);return refresh()});
  const names=Object.fromEntries(slots),title=t('Wochenmenü','Weekly Menu');
  const printable=d.rows.map(r=>[localDate(r.date),names[r.slot],r.title,r.servings+' '+t('Portionen','servings'),r.note].filter(Boolean).join(' · '));
  button(body,t('Wochenplan drucken','Print Weekly Menu'),()=>printPage(title+' · '+localDate(week),printable));
  const plan=group(t('Wochenvorlagen','Weekly Templates'),0);
  for(const s of printable)node(plan,'p',s);
  if(d.rows.length){
   const title=field(plan,t('Vorlagenname','Template name'));
   act(plan,t('Woche speichern','Save Week'),()=>save('template_save',{name:title.value}));
  }
  if(d.templates.length){
   const choice=picker(plan,t('Vorlage','Template'),d.templates);
   act(plan,t('In diese Woche übernehmen','Apply to This Week'),()=>save('template_apply',{id:choice.value}));
  }else node(plan,'small',t('Eine geplante Woche als Vorlage speichern.','Save a planned week as a template.'));
  const vote=group(t('Familienabstimmung','Family Vote'),1);
  node(vote,'small',t('Eine Stimme pro Konto und Woche. Die Wochenplanung berücksichtigt eure Favoriten.','One vote per account per week. Suggestions consider your favourites.'));
  const ordered=[...d.recipes].sort((a,b)=>b.votes-a.votes||a.title.localeCompare(b.title));
  if(ordered.length){
   const choices=picker(vote,t('Gericht und Stimmen','Dish and votes'),ordered.map(r=>({id:r.id,name:r.title+' · '+r.votes+(r.mine?' ✓':'')})));
   act(vote,t('Stimme abgeben oder zurückziehen','Vote or Withdraw'),()=>save('vote',{id:choices.value}),true);
   schedule(vote,()=>({id:choices.value}));
  }
  function schedule(parent,args,remaining){
   const row=bar(parent),date=field(row,t('Tag','Day'),'date',week>d.today?week:d.today),slot=select(row,t('Mahlzeit','Meal'),slots);
   date.min=week;date.max=shift(6);slot.value='dinner';
   const qty=number(row,t('Portionen','Servings'),remaining||2,.5,'.5');
   act(parent,t('In freien Platz einplanen','Schedule in an Empty Slot'),()=>save(remaining?'leftover':'schedule',{...args(),date:date.value,slot:slot.value,servings:Number(qty.value)}));
  }
  if(prefs.shopping_enabled!==false&&prefs.pantry_enabled!==false&&prefs.recipes_enabled!==false){
   const suggest=group(t('Was passt heute?','What fits today?'),3);
   node(suggest,'small',t('Freien Platz wählen. Erst Reste prüfen, dann Gerichte mit bekannter Kochzeit und passenden Packungspreisen. Reste selbst auf Genießbarkeit und Aufwärmzeit prüfen.','Choose an empty slot. Review leftovers first, then recipes with known cooking times and pack prices. Check stored food and reheating time yourself.'));
   const line=bar(suggest),date=field(line,t('Tag','Day'),'date',week>d.today?week:d.today),slot=select(line,t('Mahlzeit','Meal'),slots);
   date.min=week;date.max=shift(6);slot.value='dinner';
   const limits=bar(suggest),servings=number(limits,t('Portionen','Servings'),2,.5,'.5'),minutes=number(limits,t('Minuten','Minutes'),30,1),
     budget=number(limits,priced(t('Zukauf bis (€)','Spend up to (€)')),10,0,'.01');
   const options=node(suggest,'div');
   suggest.oninput=()=>options.replaceChildren();
   act(suggest,t('Gerichte finden','Find Dishes'),async()=>{
    const args={date:date.value,slot:slot.value,servings:Number(servings.value),minutes:Number(minutes.value),budget:cents(budget.value)};
    const reply=await shared('shortlist',args);check();options.replaceChildren();
    if(reply.revision!==d.revision)throw Error('refresh');
    if(!reply.options.length)node(options,'p',t('Kein Treffer. Prüfe Zeit, Budget, Mengen und Katalogpreise.','No match. Check time, budget, quantities and catalogue prices.'));
    for(const x of reply.options){
     const card=node(options,'article');node(card,'strong',x.title);
     node(card,'p',x.source?t('Rest vom ','Left over from ')+localDate(x.date):x.minutes+' min · '+money(x.cost));
     act(card,t('Einplanen','Schedule'),()=>save(x.source?'leftover':'schedule',{...args,id:x.id,source:x.source}));
    }
   },true);
   suggest.append(options);
  }
  const reuse=group(t('Packungen und Reste','Packs and Leftovers'),2);
  node(reuse,'small',t('Aufteilung nach Portionsgrößen und aktuellem Vorrat. MHD am Kochtag selbst prüfen. Freie Restportionen vor dem Einkauf verplanen.','Split by portions and current stock. Check dates on cooking day. Schedule leftover portions before shopping.'));
  for(const r of d.leftovers){
   const box=node(reuse,'article');node(box,'strong',r.title+' · '+localDate(r.date)+' · '+r.remaining+' '+t('übrig','left'));
   schedule(box,()=>({id:r.recipe_id,source:r.id}),r.remaining);
  }
  for(const x of d.packs){
   const box=node(reuse,'article');node(box,'strong',x.name+' · '+x.packs+' × '+x.size);
   for(const y of x.uses)node(box,'p',[localDate(y.date),y.title,Number(y.quantity.toFixed(3))+' '+unitName(x.unit,t)].join(' · '));
   node(box,'small',t('Packungsrest','Unused pack amount')+' · '+Number(x.surplus.toFixed(3))+' '+unitName(x.unit,t));
  }
  if(!d.packs.length&&!d.leftovers.length)node(reuse,'p',t('Keine freien Restportionen oder passenden Packungen für mehrere Gerichte gefunden.','No unused servings or matching packs across dishes found.'));
 }
 function finance(){
  if(!books.length){node(body,'p',t('Lege zuerst ein Haushaltsbuch an.','Create a finance book first.'));return}
  const top=bar(body),account=picker(top,t('Haushaltsbuch','Finance Book'),books);
  account.value=book;account.onchange=()=>run(()=>{book=account.value;return refresh()});
  const period=number(top,t('Jahr','Year'),year,1901);
  act(top,t('Anzeigen','Show'),()=>{year=Number(period.value);return refresh()});
  const yearBox=group(t('Jahresvergleich','Year Comparison'),0),balance=x=>x.booked_income-x.booked_expense;
  for(const x of [d.annual,d.prior]){
   const row=node(yearBox,'article');
   node(row,'strong',x.year+' · '+t('Saldo','Balance')+' '+money(balance(x)));
   node(row,'p',t('Einnahmen','Income')+' '+money(x.booked_income)+' · '+t('Ausgaben','Expenses')+' '+money(x.booked_expense));
   node(row,'small',t('Geplanter Saldo zusätzlich','Additional planned balance')+' '+money(x.planned_income-x.planned_expense));
  }
  node(yearBox,'h3',t('Monatssaldo und Vorjahr','Monthly Balance and Prior Year'));
  for(const m of d.annual.months)node(yearBox,'p',[m.month.slice(-2)+'/'+year,money(balance(m)),money(m.prior_balance)].join(' · '));
  node(yearBox,'h3',t('Ausgaben nach Kategorie und Vorjahr','Expenses by Category and Prior Year'));
  for(const [key,[a,b]] of Object.entries(d.groups).sort((a,b)=>b[1][0]-a[1][0]))node(yearBox,'p',[key,money(a),money(b)].join(' · '));
  const plan=group(t('Projektbudgets','Project Budgets'),1);
  node(plan,'small',t('Für alle Mitglieder dieses Buchs, über alle Jahre. Für die Zuordnung wähle das Buchungsjahr.','Shared with book members across all years. Choose the transaction year to assign expenses.'));
  function edit(parent,x={}){
   const row=bar(parent),name=field(row,t('Projekt','Project'),'text',x.name||''),budget=number(row,priced(t('Budget (€)','Budget (€)')),x.budget?price(x.budget):'',.01,'.01');
   act(parent,t('Budget speichern','Save Budget'),()=>save('project',{id:x.id||'',name:name.value,budget:cents(budget.value)}));
  }
  for(const x of d.projects){
   const box=node(plan,'article');node(box,'strong',x.name+' · '+t('Frei','Remaining')+' '+money(x.budget-x.booked-x.planned));
   node(box,'p',t('Budget','Budget')+' '+money(x.budget)+' · '+t('Gebucht','Booked')+' '+money(x.booked)+' · '+t('Geplant','Planned')+' '+money(x.planned));
   edit(section(box,t('Bearbeiten','Edit')),x);
  }
  edit(section(plan,t('Neues Projekt','New Project'),!d.projects.length));
  if(d.expenses.length&&d.projects.length){
   const project=picker(plan,t('Zuordnung','Assignment'),d.projects,t('Kein Projekt','No project'));
   const which=picker(plan,t('Ausgabe','Expense'),d.expenses.map(x=>({id:x.id,name:[localDate(x.date),x.note||x.category,money(x.amount),d.projects.find(y=>y.id===x.project)?.name].filter(Boolean).join(' · ')})));
   which.onchange=()=>project.value=d.expenses.find(x=>x.id===which.value)?.project||'';which.onchange();
   act(plan,t('Zuordnung speichern','Save Assignment'),()=>save('assign',{entry:which.value,project:project.value}));
  }
  const receipts=group(t('Einkäufe abgleichen','Match Purchases'),2);
  node(receipts,'small',t('Gleicher Betrag und höchstens drei Tage Abstand. Prüfe den Buchungstext vor der Bestätigung.','Same amount within three days. Check the transaction description before confirming.'));
  for(const x of d.receipts){
   const row=node(receipts,'article');
   node(row,'strong',[localDate(x.date),x.note,money(x.cents),x.linked?'✓':''].filter(Boolean).join(' · '));
   if(x.matches.length){
    const target=picker(row,t('Banktreffer','Bank matches'),x.matches.map(m=>({id:m.id,name:localDate(m.date)+' · '+m.note})),x.matches.length>1?t('Treffer auswählen','Choose match'):null);
    if(x.created)node(row,'small',t('Die zusätzliche Einkaufsbuchung wird bei Bestätigung durch die Bankbuchung ersetzt.','Confirming replaces the separate shopping entry with the bank transaction.'));
    act(row,t('Zuordnung bestätigen','Confirm Match'),()=>save('match',{entry:target.value,spend_id:x.id,confirmed:true}),true);
   }else if(!x.linked)act(row,t('Als Ausgabe buchen','Post as Expense'),()=>save('post',{spend_id:x.id,confirmed:true,category:t('Einkauf','Shopping')}));
   if(x.linked)act(row,t('Verknüpfung lösen, Buchung behalten','Unlink and Keep Entry'),()=>save('unlink',{spend_id:x.id}));
  }
 }
 void run(refresh);
}
const tile=(button,label,path)=>{
 button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+path+'</svg>';
 const text=button.ownerDocument.createElement('span');text.textContent=label;button.append(text);
};
const installed=new WeakSet();
export function installHouseholdTools(Panel,lang){
 if(installed.has(Panel))return;installed.add(Panel);
 const render=Panel.prototype.render,t=(de,en)=>lang==='de'?de:en;
 const names={shopping:t('Bon, Scanner und Preise','Receipts, Scanner and Prices'),pantry:t('Inventur und Bewegungen','Counts and Movements'),
  meals:t('Wochenmenü und Abstimmung','Weekly Menu and Vote'),recipes:t('Mehrfachimport und Ausgabe','Batch Import and Export'),
  maintenance:t('Gerätekosten und Dokumente','Appliance Costs and Files'),finance:t('Jahresvergleich, Projekte und Belege','Year Comparison, Projects and Receipts')};
 Panel.prototype.render=function(...args){
  const result=render.apply(this,args),area=this.tab==='inventory'?'maintenance':this.tab;
  if(!Object.hasOwn(names,area)||this.activeDialog||!this.data?.access||this.data.access.restricted||this.accessGate||this.accessAdmin||this.accessPersonal||this.demoActive||this.accountBook||this.platformPanel||this.wizard||this.privateDraft||this.recipeEditing||this.recipeCooking||area==='recipes'&&this.recipeCurrent?.()||this.mealDraft||this.maintenanceDraft||this.inventoryDraft||this.data.preferences?.[area+'_enabled']===false||this.getAttribute('data-device-mode')==='kiosk')return result;
  const root=this.shadowRoot,main=root.querySelector('main');
  if(!main||main.querySelector('[data-household-tools]'))return result;
  node(root,'style',HOUSEHOLD_PLANNING_CSS);
  const entry=node(main,'div',null,'hp-entry'),b=button(entry,names[area],e=>{e.stopPropagation();openTools(this,t,area,names[area],lang)},true);
  b.dataset.householdTools=area;b.dataset.menuIcon=area==='meals'?'people':'list';
  if(area==='shopping'){
   // Three equal tiles: the two scanners first, everything else behind the last one.
   entry.classList.add('shopping-tools');b.textContent='';b.setAttribute('aria-label',names.shopping);
   tile(b,t('Preise & mehr','Prices & More'),'<path d="M4 12.5V5a1 1 0 0 1 1-1h7.5L20 11.500a1.500 1.500 0 0 1 0 2L13.500 20a1.500 1.500 0 0 1-2 0z"/><circle cx="8.500" cy="8.500" r="1.300"/>');
   for(const [index,label,path] of [[1,t('Bon scannen','Scan Receipt'),'<path d="M6 3.500v17l2-1.300 2 1.300 2-1.300 2 1.300 2-1.300 2 1.300v-17l-2 1.300-2-1.300-2 1.300-2-1.300-2 1.300z"/><path d="M9 9h6M9 13h6"/>'],[2,t('Barcode scannen','Scan Barcode'),CODE_ICON]]){
    const shortcut=button(entry,'',e=>{e.stopPropagation();if(index===2)return openScan(this,t,'shopping');openTools(this,t,area,names[area],lang,index)});
    tile(shortcut,label,path);shortcut.dataset.scanSection=String(index);b.before(shortcut);
   }
  }
  if(area==='pantry')scanButtons(this,t,main);
  const anchor=main.querySelector(':scope > .pageintro')||main.querySelector(':scope > .organization-view > .pageintro')||main.querySelector(':scope > .page-header,:scope > .page-title,:scope > .workspace-title,:scope > h1,:scope > header,:scope > nav');
  if(anchor)anchor.after(entry);else main.prepend(entry);
  return result;
 };
}
