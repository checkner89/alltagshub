// Cycle diaries from other apps. The file is read on this device; only the days found are sent to Home Assistant.
// Exports differ between apps and versions, so nothing here relies on one exact layout: the reader looks for days
// and for words about bleeding, feelings and symptoms, and the page shows what it found before anything is stored.
const LIMIT=80*1024*1024,YEARS=15*366;
const fail=code=>Object.assign(new Error(code),{code});

// ---- days ------------------------------------------------------------------------------------------
const pad=n=>String(n).padStart(2,'0');
function real(y,m,d){const x=new Date(Date.UTC(y,m-1,d));return x.getUTCFullYear()===y&&x.getUTCMonth()===m-1&&x.getUTCDate()===d?y+'-'+pad(m)+'-'+pad(d):''}
const DAYS=/(?<!\d)(\d{4})-(\d{1,2})-(\d{1,2})(?!\d)|(?<!\d)(\d{1,2})([./])\s?(\d{1,2})[./]\s?(\d{4}|\d{2})(?!\d)/g;
/** Every day written in a text, in order. dayFirst decides 03/04/2026 when the numbers alone do not. */
export function daysIn(text,dayFirst=true){
 const out=[];for(const m of String(text).matchAll(DAYS)){
  if(m[1]){out.push(real(+m[1],+m[2],+m[3]));continue}
  const a=+m[4],b=+m[6],y=m[7].length===2?2000+ +m[7]:+m[7],first=m[5]==='.'||a>12||b<=12&&dayFirst;out.push(first?real(y,b,a):real(y,a,b))}
 return out.filter(Boolean);
}
const plus=(day,n)=>{const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
const span=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/864e5);

// ---- words -----------------------------------------------------------------------------------------
const plain=v=>String(v).toLowerCase().replace(/[_-]+/g,' ').trim();
const FLOW=[[0,/^(none|no|keine|not present|unspecified none|0)$/],[1,/spotting|schmier|^(red|brown)$/],[4,/heavy|stark|strong|flooding/],[2,/light|leicht|low|little/],[3,/medium|mittel|moderate|normal|unspecified|period|yes|^true$/]];
export function flowOf(v){const text=plain(v);return FLOW.find(x=>x[1].test(text))?.[0]}
const BODY=[['migraine',/migr/],['spotty',/ovulation pain|mittelschm|mid cycle/],['cramps',/cramp|krampf|krämpf/],['headache',/headache|kopfschm/],['back',/back ?(pain|ache)|lower back|rückensch/],['breasts',/breast|brüst/],['bloating',/bloat|blähb/],['nausea',/nause|übelk/],['digestion',/diarrh|constipat|verdau|digestion/],['tired',/tired|fatigue|exhaust|müdig/],['cravings',/craving|heißh/],['skin',/acne|pimple|blemish|unreine/],['dizzy',/dizz|schwind/],['hot',/hot ?(flash|flush)|hitzew/],['joints',/joint|gelenk/]];
const MOODS=[['calm',/\bcalm\b|content|balanced|ausgegl/],['energetic',/energetic|energi[sz]ed|full of drive|tatendr/],['happy',/happy|fröhl|joyful/],['sensitive',/^sensitive|mood ?swing|^empfindlich$|mood changes/],['sad',/\bsad|depress|traurig/],['irritable',/irritab|angry|annoy|gereizt/],['anxious',/anxi|ängst/],['stressed',/stress/],['unfocused',/unfocus|distract|unkonz/],['lonely',/lonely|einsam/]];
const LEVEL=[[1,/mild|leicht|light/],[3,/severe|strong|stark|heavy/],[2,/moderate|mittel|medium/]];
// Something noted without a strength counts as moderate, the middle of three.
const levelOf=v=>LEVEL.find(x=>x[1].test(plain(v)))?.[0]||2;

export class Found{
 constructor(today){this.today=today;this.days={};this.ranges=[]}
 fits(day){return !!day&&day<=this.today&&span(day,this.today)<YEARS}
 at(day){return this.days[day]||(this.days[day]={})}
 flow(day,v){if(this.fits(day)&&v!==undefined){const e=this.at(day);if(e.flow===undefined||v>e.flow)e.flow=v}}
 range(a,b){if(this.fits(a))this.ranges.push([a,b&&b>=a?b:''])}
 word(day,text,level){
  if(!this.fits(day))return;const v=plain(text),body=BODY.find(x=>x[1].test(v)),mood=!body&&MOODS.find(x=>x[1].test(v));
  if(body){const e=this.at(day);e.body={...e.body,[body[0]]:Math.max(e.body?.[body[0]]||0,level??levelOf(v))}}
  else if(mood){const e=this.at(day);e.moods=[...new Set([...(e.moods||[]),mood[0]])]}
 }
 set(day,key,value){if(this.fits(day)&&value)this.at(day)[key]=value}
 /** Days to store. usual: how long a period lasts when only its first day is known. */
 result(usual=5){
  for(const [a,b] of this.ranges){let end=b&&span(a,b)<=20?b:plus(a,usual-1);if(end>this.today)end=this.today;for(let d=a;d<=end;d=plus(d,1))if(!(this.days[d]?.flow>=2))this.at(d).flow=3}
  const days=Object.fromEntries(Object.entries(this.days).filter(([,e])=>Object.keys(e).length).sort());let periods=0,last='';
  for(const [d,e] of Object.entries(days))if(e.flow>=2){if(!last||span(last,d)>5)periods++;last=d}
  const all=Object.keys(days);return {days,periods,entries:all.filter(d=>Object.keys(days[d]).some(k=>k!=='flow')).length,from:all[0]||'',to:all.at(-1)||''};
 }
}

// ---- JSON: any layout with a day beside words ------------------------------------------------------------
const PRIVATE=/note|comment|text$|^id$|_id$|uuid|name|email|created|updated|modified/i;
function leaves(v,out=[],key=''){
 if(PRIVATE.test(key))return out;
 if(typeof v==='string')out.push(v);else if(v===true)out.push(key);else if(Array.isArray(v))for(const x of v)leaves(x,out,key);else if(v&&typeof v==='object')for(const [k,x] of Object.entries(v))leaves(x,out,k);
 return out;
}
export function readJson(data,found,dayFirst=true){
 const day=v=>typeof v==='string'&&v.length<40?daysIn(v,dayFirst)[0]||'':'';
 const walk=(v,path,depth)=>{
  if(depth>12||!v||typeof v!=='object')return;
  if(Array.isArray(v)){for(const x of v)walk(x,path,depth+1);return}
  const keys=Object.keys(v),pick=re=>keys.find(k=>re.test(k)&&day(v[k])),about=/period|menstr|bleed/i;
  const first=pick(/period.*start|start.*period|menstr.*start/i)||about.test(path)&&pick(/start|begin|from/i),last=pick(/period.*end|end.*period|menstr.*end/i)||about.test(path)&&pick(/end|until|to$/i);
  if(first){const a=day(v[first]),b=last?day(v[last]):'';if(!b||span(a,b)<=20)found.range(a,b)}
  const when=keys.find(k=>/^(date|day|datum|tag|local_?date|day_?date)$/i.test(k)&&day(v[k]));
  if(when&&!first){
   const at=day(v[when]),kind=plain(v.type||v.category||v.kind||''),rest=Object.fromEntries(Object.entries(v).filter(([k])=>k!==when&&!/^(type|category|kind)$/i.test(k)));
   if(/spotting/.test(kind))found.flow(at,1);
   else if(/^(period|menstruation|bleeding|flow|menstrual flow)$/.test(kind)){const words=leaves(rest);found.flow(at,words.map(flowOf).find(x=>x!==undefined)??3)}
   else if(/^(tests?|sex|birth control|collection method|medication|excluded?|tags?)/.test(kind)||kind==='bbt'){/* not taken over */}
   else{
    for(const [k,x] of Object.entries(rest)){
     if(/^(period|flow|bleeding|menstruation|menstrual_?flow|period_?intensity)$/i.test(k)){const words=leaves(x,[],'value');if(words.length)found.flow(at,flowOf(words[0]))}
     else if(/^notes?$/i.test(k)&&typeof x==='string')found.set(at,'note',x.trim().slice(0,500));
     else for(const w of leaves(x,[],k))found.word(at,w);
    }
   }
   return;
  }
  for(const [k,x] of Object.entries(v))walk(x,path+'/'+k,depth+1);
 };
 walk(data,'',0);
}

// ---- tables ------------------------------------------------------------------------------------------------
export function rowsOf(text){
 const head=text.slice(0,text.search(/\r?\n/)<0?text.length:text.search(/\r?\n/)),mark=[';','\t',','].map(c=>[c,head.split(c).length]).sort((a,b)=>b[1]-a[1])[0][0],rows=[];let row=[],cell='',quoted=false;
 for(let i=0;i<text.length;i++){const c=text[i];
  if(quoted){if(c==='"'&&text[i+1]==='"'){cell+='"';i++}else if(c==='"')quoted=false;else cell+=c}
  else if(c==='"'&&!cell)quoted=true;else if(c===mark){row.push(cell);cell=''}else if(c==='\n'){row.push(cell.replace(/\r$/,''));rows.push(row);row=[];cell=''}else cell+=c}
 if(cell||row.length){row.push(cell);rows.push(row)}return rows.filter(r=>r.some(x=>x.trim()));
}
/** own: the words of our own table, {flow,feel,energy} as Map(lower case word → value). True when the table made sense. */
export function readTable(text,found,dayFirst=true,own=null){
 const [head,...rows]=rowsOf(text.replace(/^\ufeff/,''));if(!head||head.length<2)return false;
 const names=head.map(x=>x.trim().toLowerCase()),col=re=>names.findIndex(n=>re.test(n)),mine=key=>own?.head?.[key]?names.findIndex(n=>own.head[key].includes(n)):-1,or=(a,b)=>a>=0?a:b;
 const first=col(/start|begin|erster|first/),last=col(/end|ende|letzter|last/),date=or(mine('date'),col(/^(date|datum|day|tag|fecha|data)\b/));
 if(date<0&&first>=0){for(const r of rows){const a=daysIn(r[first],dayFirst)[0];if(a)found.range(a,last>=0?daysIn(r[last]||'',dayFirst)[0]||'':'')}return true}
 if(date<0)return false;
 const flow=or(mine('flow'),or(col(/^bleeding\.value$/),col(/^(bleeding|blutung|flow|menstru|period|periode)/))),out=col(/^bleeding\.exclude$/),scale=names[flow]==='bleeding.value',temp=or(mine('temp'),col(/^temperature\.value$/)),note=or(mine('note'),col(/^(note\.value|notes?|notiz)$/)),feel=mine('feel'),energy=mine('energy'),sleep=mine('sleep'),used=new Set([date,flow,out,temp,note,feel,energy,sleep]);
 for(const r of rows){
  const day=daysIn(r[date]||'',dayFirst)[0];if(!day)continue;const v=(r[flow]||'').trim();
  // drip. writes 0 to 3, and marks bleeding that belongs to no period.
  if(v)found.flow(day,r[out]?.trim()==='true'?1:scale&&/^[0-3]$/.test(v)?+v+1:own?.flow?.get(v.toLowerCase())??flowOf(v));
  if(temp>=0){const n=Number((r[temp]||'').replace(',','.'));if(n>=34&&n<=42)found.set(day,'temp',n)}
  if(note>=0)found.set(day,'note',(r[note]||'').trim().slice(0,500));
  for(const [i,key] of [[feel,'feel'],[energy,'energy'],[sleep,'sleep']])if(i>=0)found.set(day,key,own?.[key]?.get((r[i]||'').trim().toLowerCase()));
  for(const [i,x] of r.entries()){if(used.has(i)||!x.trim()||/exclude|time|sex|mucus|cervix|intim/.test(names[i]||''))continue;
   if(x.trim()==='true')found.word(day,names[i].replace('.',' '),2);
   else for(const w of x.split(/,\s*/)){const m=w.match(/^(.*?)\s*\((.*)\)$/),level=m&&own?.level?.get(m[2].toLowerCase()),key=own?.words?.get((m?m[1]:w).trim().toLowerCase());
    if(key&&found.fits(day)){const e=found.at(day);if(key[0]==='body')e.body={...e.body,[key[1]]:level||2};else e.moods=[...new Set([...(e.moods||[]),key[1]])]}else if(!own?.feel||feel<0)found.word(day,w)}}
 }
 return true;
}

// ---- text: one period per line ------------------------------------------------------------------------------
export function readText(text,found,dayFirst=true){
 let n=0;for(const line of text.split(/\r?\n/)){const days=daysIn(line,dayFirst);if(!days.length)continue;
  // In a longer report only lines about a period count. A line with nothing but days always does.
  const rest=line.replace(DAYS,'').replace(/[\s,;.:–—\-]|\b(bis|to|until|von|from|vom)\b/gi,'');if(rest&&(!/period|menstr|blutung|bleeding/i.test(line)||/predict|ovulat|forecast|vorhers/i.test(line)))continue;
  found.range(days[0],days[1]||'');n++}
 return n;
}

// ---- Apple Health: a very long XML file, read piece by piece ---------------------------------------------------
const HEALTH={AbdominalCramps:'cramps',Headache:'headache',LowerBackPain:'back',BreastPain:'breasts',Bloating:'bloating',Nausea:'nausea',Diarrhea:'digestion',Constipation:'digestion',Fatigue:'tired',Acne:'skin',Dizziness:'dizzy',HotFlashes:'hot'};
export function readHealthRecord(tag,found){
 const get=k=>tag.match(new RegExp('\\b'+k+'="([^"]*)"'))?.[1]||'',type=get('type').replace('HKCategoryTypeIdentifier',''),day=get('startDate').slice(0,10),value=get('value');
 if(type==='MenstrualFlow')found.flow(day,/None$/.test(value)?0:/Light$/.test(value)?2:/Heavy$/.test(value)?4:3);
 else if(type==='IntermenstrualBleeding')found.flow(day,1);
 else if(HEALTH[type]&&!/NotPresent$/.test(value)&&found.fits(day)){const e=found.at(day),level=/Mild$/.test(value)?1:/Severe$/.test(value)?3:2;e.body={...e.body,[HEALTH[type]]:Math.max(e.body?.[HEALTH[type]]||0,level)}}
}
async function readHealth(stream,found){
 const reader=stream.pipeThrough(new TextDecoderStream()).getReader(),tag=/<Record\b[^>]*\btype="HKCategoryTypeIdentifier[^>]*>/g;let rest='',any=false;
 for(;;){const {done,value}=await reader.read();if(done)break;const text=rest+value;if(!any&&text.length>2000){any=text.includes('HealthData');if(!any){reader.cancel();throw fail('format')}}
  for(const m of text.matchAll(tag))readHealthRecord(m[0],found);const open=text.lastIndexOf('<');rest=open>=0&&text.indexOf('>',open)<0?text.slice(open).slice(0,20000):''}
}

// ---- ZIP ------------------------------------------------------------------------------------------------------------
async function zipEntries(file){
 const size=file.size,tail=new DataView(await file.slice(Math.max(0,size-66000)).arrayBuffer());let end=tail.byteLength-22;while(end>=0&&tail.getUint32(end,true)!==0x06054b50)end--;
 if(end<0)throw fail('format');const count=tail.getUint16(end+10,true),length=tail.getUint32(end+12,true),start=tail.getUint32(end+16,true);if(start===0xffffffff||count>20000)throw fail('unzip');
 const dir=new DataView(await file.slice(start,start+length).arrayBuffer()),out=[];let at=0;
 for(let i=0;i<count&&at+46<=dir.byteLength;i++){const n=dir.getUint16(at+28,true),name=new TextDecoder().decode(new Uint8Array(dir.buffer,at+46,n));out.push({name,locked:!!(dir.getUint16(at+8,true)&1),method:dir.getUint16(at+10,true),packed:dir.getUint32(at+20,true),size:dir.getUint32(at+24,true),offset:dir.getUint32(at+42,true)});at+=46+n+dir.getUint16(at+30,true)+dir.getUint16(at+32,true)}
 return out;
}
async function unpack(file,entry){
 if(entry.locked)throw fail('locked');if(entry.method!==0&&entry.method!==8||entry.packed===0xffffffff)throw fail('unzip');
 const head=new DataView(await file.slice(entry.offset,entry.offset+30).arrayBuffer()),from=entry.offset+30+head.getUint16(26,true)+head.getUint16(28,true),part=file.slice(from,from+entry.packed);
 if(!entry.method)return part.stream();let open;try{open=new DecompressionStream('deflate-raw')}catch{throw fail('unzip')}return part.stream().pipeThrough(open);
}

// ---- one chosen file ---------------------------------------------------------------------------------------------------
const kindOf=name=>/export_cda|\/\.|__MACOSX/i.test(name)?'':name.toLowerCase().match(/\.(xml|json|cluedata|csv|tsv|txt)$/)?.[1]||'';
async function readPart(kind,stream,size,found,options){
 if(kind==='xml')return readHealth(stream,found);if(size>LIMIT)throw fail('large');
 const text=await new Response(stream).text();
 if(kind==='json'||kind==='cluedata'||/^\s*[[{]/.test(text)){let data;try{data=JSON.parse(text)}catch{throw fail('format')}readJson(data,found,options.dayFirst);return}
 if(kind==='txt'){readText(text,found,options.dayFirst);return}
 if(!readTable(text,found,options.dayFirst,options.own))readText(text,found,options.dayFirst);
}
export async function readFile(file,found,options={}){
 const magic=new Uint8Array(await file.slice(0,4).arrayBuffer());
 if(magic[0]===0x50&&magic[1]===0x4b){const parts=(await zipEntries(file)).map(x=>({...x,kind:kindOf(x.name)})).filter(x=>x.kind&&x.size);if(!parts.length)throw fail('format');for(const x of parts)await readPart(x.kind,await unpack(file,x),x.size,found,options);return}
 await readPart(kindOf(file.name)||'csv',file.stream(),file.size,found,options);
}
