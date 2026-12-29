// Vehicles page: fuel log, consumption, car maintenance by date or odometer and
// the optional Spritmonitor link. Uses the shared change endpoint for local data.
import {formatMoney,priced,withoutSign,MONEY_MARK} from './money.js?v=0.93.0-beta.1';
import {distance,distanceUnit,economy,economyUnit,interval,monthFirst,perVolume,quantity,readQuantity,sensorKm,storedDistance,storedQuantity,volumeUnit} from './units.js?v=0.93.0-beta.1';
import {mendAmounts,readPhoto} from './photo-text.js?v=0.93.0-beta.1';
import {FUEL_METRICS,FUEL_CHART_CSS,fuelChart,fuelFormat,fuelLabels,fuelSeries,fuelSummary,fuelTable} from './fuel-chart.js?v=0.93.0-beta.1';
import {CONTRACT_CSS,contractEditor,contractRow,contractSection,readingEditor} from './vehicle-contract-ui.js?v=0.93.0-beta.1';
import {openSetting} from './settings-guide.js?v=0.93.0-beta.1';
import {displayDate,formatVisibleDates} from './design-system.js?v=0.93.0-beta.1';
const TOTAL_PAID=new RegExp('(?:summe|gesamt(?:betrag)?|total|zu zahlen|endbetrag|betrag)\\s*[:=]?\\s*'+MONEY_MARK+'?\\s*(\\d{1,5}[.,]\\d{2})\\b','i');
const MARKED_AMOUNT=new RegExp('\\b(\\d{1,5}[.,]\\d{2})\\s*'+MONEY_MARK+'(?!\\s*\\/)','i');
const installed=new WeakSet();
const records=new WeakMap();
const accounts=new WeakMap();
const TEMPLATES=[['oil','Ölwechsel','Oil change',12,15000],['inspection','Inspektion','Service inspection',24,30000],['mot','Hauptuntersuchung (TÜV)','Roadworthiness test',24,0],['tyres','Reifenwechsel','Tyre change',6,0],['brake_fluid','Bremsflüssigkeit','Brake fluid',24,0]];
const FUELS=[['petrol','Benzin','Petrol'],['diesel','Diesel','Diesel'],['electric','Strom','Electric'],['lpg','Autogas (LPG)','LPG'],['cng','Erdgas (CNG)','CNG'],['hydrogen','Wasserstoff','Hydrogen'],['other','Sonstiges','Other']];

function record(p){let r=records.get(p);if(!r){r={vehicle:'',draft:null,error:'',books:null,report:null};records.set(p,r)}return r}
function el(p,tag,text,cls){const n=p.ownerDocument.createElement(tag);if(text!=null)n.textContent=String(text);if(cls)n.className=cls;return n}
function button(p,text,handler,cls=''){const b=el(p,'button',text,cls);b.type='button';b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();handler(e)});return b}
function bindDraft(draft,fields){
 for(const [key,control] of Object.entries(fields)){
  const update=()=>{draft[key]=control.type==='checkbox'?control.checked:control.value};
  control.addEventListener('input',update);control.addEventListener('change',update);
 }
}
function field(p,label,input){const l=el(p,'label',label);l.append(input);return l}
function input(p,type,value,attrs={}){const i=el(p,'input');i.type=type;i.value=value??'';for(const [k,v] of Object.entries(attrs))i.setAttribute(k,v);i.addEventListener('input',e=>e.stopPropagation());i.addEventListener('change',e=>e.stopPropagation());return i}
function select(p,options,value){const s=el(p,'select');for(const [v,n] of options){const o=el(p,'option',n);o.value=v;s.append(o)}s.value=value??'';s.addEventListener('change',e=>e.stopPropagation());s.addEventListener('input',e=>e.stopPropagation());return s}
function enabled(p){return p.data?.preferences?.vehicles_enabled===true&&!p.data?.access?.restricted}
function admin(p){return !!p.hass?.user?.is_admin}
function money(p,cents){return formatMoney((cents||0)/100,p.getAttribute('lang')==='en'?'en-GB':'de-DE')}
function num(p,v,digits=0){return v==null?'–':new Intl.NumberFormat(p.getAttribute('lang')==='en'?'en-GB':'de-DE',{maximumFractionDigits:digits,minimumFractionDigits:digits}).format(v)}
function liveOdometer(p,v){const s=p.hass?.states?.[v.odometer_entity],value=Number(s?.state);return s&&Number.isFinite(value)&&value>=0?sensorKm(value,s.attributes?.unit_of_measurement):v.odometer}
/** Only what the car says right now, without falling back to an older entry. */
function odometerNow(p,v){const s=p.hass?.states?.[v.odometer_entity],value=Number(s?.state);return s&&s.state!==''&&Number.isFinite(value)&&value>0?sensorKm(value,s.attributes?.unit_of_measurement):null}
function euroToCents(text){const s=withoutSign(text).replace(',','.');if(!/^\d{1,7}(\.\d{1,2})?$/.test(s))return null;return Math.round(Number(s)*100)}
function decimal(text){const s=String(text??'').trim().replace(',','.');const n=Number(s);return s&&Number.isFinite(n)?n:null}
function odometerSensors(p){return Object.entries(p.hass?.states||{}).filter(([id,s])=>id.startsWith('sensor.')&&['km','mi'].includes(s?.attributes?.unit_of_measurement)).map(([id,s])=>[id,(s.attributes.friendly_name||id)]).sort((a,b)=>a[1].localeCompare(b[1])).slice(0,200)}

async function send(p,t,payload,notice){
 const r=record(p);if(p.busy)return false;p.busy=true;r.error='';
 try{p.data=await p.request('change',payload);r.draft=null;p.notice=notice||'';return true}
 catch(e){r.error=e.message||String(e);return false}
 finally{p.busy=false;p.render()}
}
// Address confirmed by the public documentation of other Spritmonitor connections.
const TOKEN_PAGE='https://www.spritmonitor.de/en/my_account/change_password.html';
async function sm(p,payload){return p.request('spritmonitor',payload)}

async function imageData(p,file,size,square=false){
 if(!file||file.size>18*1024*1024)throw Error('JPEG / PNG');
 const bitmap=await createImageBitmap(file);
 try{
  const c=p.ownerDocument.createElement('canvas'),side=Math.min(bitmap.width,bitmap.height);
  const w=square?side:bitmap.width,h=square?side:bitmap.height,scale=Math.min(1,size/Math.max(w,h));
  c.width=Math.max(1,Math.round(w*scale));c.height=Math.max(1,Math.round(h*scale));
  c.getContext('2d').drawImage(bitmap,(bitmap.width-w)/2,(bitmap.height-h)/2,w,h,0,0,c.width,c.height);
  return c.toDataURL('image/jpeg',.82).split(',')[1]
 }finally{bitmap.close()}
}
function profileFields(p,t,d,box,name,odometer){
 const states=p.hass.states||{},registry=p.hass.entities||{};
 const options=Object.keys(states).filter(id=>/^(sensor|binary_sensor|device_tracker|image|lock|switch|number|button|climate)\./.test(id));
 const controls={};
 for(const [key,label] of [['profile_entity',t('Auto aus Home Assistant','Car from Home Assistant')],['range_entity',t('Reichweite','Driving range')],['level_entity',t('Tank oder Akku','Fuel or battery')],['status_entity',t('Status','Status')]]){
  const ids=options.filter(id=>key==='profile_entity'||key==='status_entity'||id.startsWith('sensor.'));
  if(d[key]&&!ids.includes(d[key]))ids.push(d[key]);
  const control=select(p,[['','–'],...ids.map(id=>[id,(states[id]?.attributes?.friendly_name||id)+' · '+id])],d[key]||'');
  control.dataset.vehicleEntity=key;controls[key]=control;box.append(field(p,label,control));
 }
 bindDraft(d,controls);
 controls.profile_entity.addEventListener('change',()=>{
  const id=controls.profile_entity.value,device=registry[id]?.device_id;
  if(!id)return;
  if(!name.value)name.value=d.name=p.hass.devices?.[device]?.name_by_user||p.hass.devices?.[device]?.name||states[id]?.attributes?.friendly_name||id;
  const related=options.filter(x=>x===id||(device&&registry[x]?.device_id===device));
  for(const [key,re,control] of [['odometer_entity',/odometer|kilometerstand|mileage/i,odometer],['range_entity',/range|reichweite/i,controls.range_entity],['level_entity',/fuel_level|battery_level|tankstand|ladezustand|state_of_charge/i,controls.level_entity]]){
   const match=related.find(x=>re.test(x+' '+states[x]?.attributes?.friendly_name)&&Array.from(control.options).some(o=>o.value===x));
   if(!control.value&&match)control.value=d[key]=match;
  }
 });
 const photo=input(p,'file','',{accept:'image/jpeg,image/png,image/webp'}),status=el(p,'small','');
 photo.addEventListener('change',async()=>{
  if(!photo.files.length)return;
  d.uploading=true;
  try{d.newPhoto=await imageData(p,photo.files[0],192,true);status.textContent=t('Foto ausgewählt','Photo selected')}
  catch{status.textContent=t('Foto nicht lesbar','Cannot read photo')}
  finally{d.uploading=false}
 });
 box.append(field(p,t('Profilbild','Profile photo'),photo),status);
 if(d.photo||d.newPhoto)box.append(button(p,t('Foto entfernen','Remove Photo'),()=>{d.newPhoto='';photo.value='';status.textContent=t('Foto wird entfernt','Photo will be removed')}));
}
function showProfile(p,t,v,name,card){
 const states=p.hass.states||{},source=states[v.profile_entity],picture=source?.attributes?.entity_picture;
 const avatar=v.photo?'data:image/png;base64,'+v.photo:typeof picture==='string'&&/^\/(?:api\/|local\/|media\/)/.test(picture)?picture:'';
 if(avatar){
  const img=el(p,'img',null,'vehicle-avatar');img.src=avatar;img.alt=v.name;img.onerror=()=>img.remove();
  name.classList.add('vehicle-profile');name.prepend(img);
 }
 const info=el(p,'div',null,'vehicle-profile');
 for(const [key,label] of [['range_entity',t('Reichweite','Driving range')],['level_entity',t('Füllstand','Level')],['status_entity','Status']]){
  const state=states[v[key]];if(!state)continue;
  info.append(el(p,'small',label+' · '+state.state+' '+(state.attributes?.unit_of_measurement||'')));
 }
 if(info.childElementCount)card.append(info)
}

// Litres times the price per litre say what the total must be, almost to the cent.
const PER_UNIT=/(?:^|[^\d.,])(\d{1,2}[.,]\d{3})(?!\d)(?!\s*(?:l|liter|litres?|liters?|gal|gallons?|kwh|kg)\b)/gi;
const plain=text=>Number(String(text).replace(',','.'));
/** The total from the receipt, checked against quantity and unit price. A lost first digit is put back. */
export function checkedTotal(raw,quantity,price){
 const odd=/^0\d/.test(price||'');
 if(!(quantity>0))return {price,unsure:odd};
 const units=[...raw.matchAll(PER_UNIT)].map(m=>plain(m[1])).filter(x=>x>.1&&x<20),near=(a,b)=>Math.abs(a-b)<=Math.max(.06,b*.01);
 if(!units.length)return {price,unsure:odd};
 const expected=units.map(u=>u*quantity);
 if(price&&expected.some(x=>near(plain(price),x)))return {price,unsure:false};
 const seen=[...raw.matchAll(/(?<![\d.,])(\d{1,5}[.,]\d{2})(?!\d)/g)].map(m=>m[1]),fits=seen.find(a=>expected.some(x=>near(plain(a),x)));
 if(fits)return {price:fits,unsure:false};
 if(price){
  const tail=price.replace(',','.');
  for(const x of expected)for(let front=1;front<=99;front++)for(const joined of [front+tail,front+tail.replace(/^0+(?=\d{2}\.)/,'')])if(near(Number(joined),x))return {price:price.includes(',')?joined.replace('.',','):joined,unsure:false};
 }
 return {price,unsure:!!price};
}
export function parseFuelReceipt(text){
 const raw=mendAmounts(String(text||'').slice(0,24000)),result={};
 const date=raw.match(/\b(\d{1,2})[./-](\d{1,2})[./-](\d{4}|\d{2})\b/);
 if(date){
  const [d,m]=monthFirst()&&date[0].includes('/')?[date[2],date[1]]:[date[1],date[2]];
  const iso=(date[3].length===2?'20':'')+date[3]+'-'+m.padStart(2,'0')+'-'+d.padStart(2,'0');
  if(Number.isFinite(Date.parse(iso))&&new Date(iso).toISOString().startsWith(iso))result.date=iso;
 }
 const amount=raw.match(/\b(\d{1,4}[.,]\d{1,3}|\d{1,3})\s*(l(?:iter|itres?|iters?)?|gal(?:lons?)?|kwh|kg)\b/i);
 if(amount){const typed=Number(amount[1].replace(',','.')),own=/^[lg]/i.test(amount[2])?readQuantity(typed,/^g/i.test(amount[2])):typed;result.quantity=own===typed?amount[1]:String(own)}
 const total=raw.match(TOTAL_PAID);
 const fallback=raw.match(MARKED_AMOUNT);
 const checked=checkedTotal(raw,amount?plain(amount[1]):0,(total||fallback)?.[1]);
 if(checked.price)result.price=checked.price;if(checked.unsure)result.unsure=true;
 const brand=raw.match(/\b(?:Aral|Shell|JET|Esso|TotalEnergies|Total Tankstelle|AVIA|HEM|OMV|BP|Westfalen|Q1|Star Tankstelle|Agip|Eni|Orlen|Raiffeisen)\b/i);
 if(brand)result.station=brand[0];
 const km=raw.match(/(?:kilometerstand|km-?stand|odometer)\s*:?\s*(\d{1,7})\b/i);
 if(km)result.odometer=km[1];
 return result
}
function fuelReceipt(p,t,r,box,fields){
 const details=el(p,'details'),photo=input(p,'file','',{accept:'image/jpeg,image/png',capture:'environment'}),raw=el(p,'textarea'),status=el(p,'p');
 details.append(el(p,'summary',t('Tankbeleg scannen','Scan Fuel Receipt')),el(p,'small',t('Der Beleg wird auf deinem Gerät gelesen. Das Foto wird nicht gespeichert.','The receipt is read on your device. The photo is not stored.')),field(p,t('Foto aufnehmen','Take Photo'),photo));
 const draft=r.draft;
 function apply(){
  const {unsure,...values}=parseFuelReceipt(raw.value),before=draft.scanned||{};
  // What an earlier photo has filled in may be replaced, what somebody typed stays.
  for(const [key,value] of Object.entries(values)){
   if(!fields[key].value||fields[key].value===before[key]||key==='date'&&!draft.receiptDateEdited)fields[key].value=draft[key]=value;
  }
  draft.scanned={...before,...values};
  status.textContent=unsure?t('Der Betrag passt nicht zu Menge und Literpreis. Bitte mit dem Beleg vergleichen.','The amount does not match quantity and unit price. Please compare it with the receipt.'):Object.keys(values).length?t('Bitte alle Angaben vor dem Speichern prüfen.','Review all fields before saving.'):t('Keine Werte erkannt. Bitte ergänzen.','No values detected. Enter them manually.')
 }
 fields.date.addEventListener('input',()=>{draft.receiptDateEdited=true});
 const scan=button(p,t('Foto lesen','Read Photo'),async()=>{
  if(!photo.files.length||scan.disabled)return;
  scan.disabled=true;status.textContent=t('Lese Beleg …','Reading receipt…');
  const current=()=>records.get(p)===r&&r.draft===draft&&p.tab==='vehicles'&&enabled(p);
  try{
   const text=await readPhoto(p.ownerDocument,photo.files[0],{receipt:true,rate:text=>{const x=parseFuelReceipt(text);return (x.quantity?.5:0)+(x.price?.5:0)},server:file=>p.request('recipe_document',{kind:'image',file,fuel_receipt:true,consent:true,language:t('de','en')})});
   if(!current())return;
   raw.value=text;apply()
  }catch{status.textContent=t('Das Foto lässt sich nicht lesen. Füge den Bontext ein.','The photo cannot be read. Paste the receipt text.')}
  finally{scan.disabled=false}
 });
 photo.addEventListener('change',()=>{if(photo.files.length)scan.click()});
 details.append(scan,field(p,t('Bontext','Receipt text'),raw),button(p,t('Werte übernehmen','Apply Values'),apply),status);box.append(details)
}
function fuelOptions(p,t,d,box,v,fill){
 const group=el(p,'details'),grid=el(p,'div',null,'vehicle-fields'),values=d.details={...(d.details||{})};
 group.append(el(p,'summary',t('Reifen, Fahrstil und Tankdetails','Tyres, Driving Style and Fuel Details')),grid);box.append(group);
 const choice=(key,label,options)=>{
  const control=select(p,[['','–'],...options],values[key]||'');control.dataset.fuelField=key;
  bindDraft(values,{[key]:control});grid.append(field(p,label,control))
 };
 const numeric=(key,label,max)=>{
  const control=input(p,'number',values[key]??'',{min:0,max,step:['trip','charging_power'].includes(key)?'0.001':1});
  control.dataset.fuelField=key;
  control.addEventListener('input',()=>{if(control.value==='')delete values[key];else values[key]=Number(control.value)});
  grid.append(field(p,label,control));return control
 };
 const flags=(key,choices)=>{
  const list=new Set(values[key]||[]);
  for(const [value,label] of choices){
   const control=input(p,'checkbox','');control.checked=list.has(value);control.dataset.fuelFlag=value;
   control.addEventListener('change',()=>{if(control.checked)list.add(value);else list.delete(value);values[key]=[...list]});
   const line=el(p,'label',null,'checkline');line.append(control,el(p,'span',label));grid.append(line)
  }
 };
 choice('tires',t('Reifen','Tyres'),[['summertires',t('Sommerreifen','Summer tyres')],['wintertires',t('Winterreifen','Winter tyres')],['allyeartires',t('Ganzjahresreifen','All-season tyres')]]);
 choice('style',t('Fahrstil','Driving style'),[['slow',t('Sparsam','Economical')],['normal','Normal'],['fast',t('Sportlich','Sporty')]]);
 flags('streets',[['city',t('Stadt','City')],['land',t('Landstraße','Country road')],['autobahn',t('Autobahn','Motorway')]]);
 flags('extras',[['ac',t('Klimaanlage','Air conditioning')],['heating',t('Heizung','Heating')],['trailer',t('Anhänger','Trailer')]]);
 numeric('trip',distanceUnit()==='km'?t('Tageskilometer','Trip distance (km)'):t('Gefahrene Meilen','Trip distance (miles)'),5000000);
 const location=input(p,'text',values.location||'',{maxlength:120});bindDraft(values,{location});grid.append(field(p,t('Ort','Location'),location));
 numeric('country',t('Land (1 DE, 2 AT, 3 CH)','Country (1 DE, 2 AT, 3 CH)'),1000);
 numeric('fuelsortid',t('Spritmonitor-Kraftstoff-ID (optional)','Spritmonitor fuel ID (optional)'),1000);
 if(v.fuel==='electric'||v.unit==='kWh'){
  const percent=numeric('percent',t('Ladestand nach Teilladung (%)','Level after partial charge (%)'),100);
  const sync=()=>{percent.disabled=fill.value!=='partial';if(percent.disabled){percent.value='';delete values.percent}};
  fill.addEventListener('change',sync);sync();
  numeric('charging_power',t('Ladeleistung (kW)','Charging power (kW)'),10000);
  numeric('charging_duration',t('Ladedauer (Min.)','Charging duration (min)'),100000);
  choice('current',t('Stromart','Current type'),[['ac','AC'],['dc','DC']]);
  choice('source',t('Messung','Measurement'),[['source_wallbox','Wallbox'],['source_vehicle',t('Fahrzeug','Vehicle')]])
 }
}

function vehicleEditor(p,t,r,view){
 const d=r.draft,box=el(p,'section',null,'vehicle-editor');box.append(el(p,'h2',d.id?t('Fahrzeug bearbeiten','Edit Vehicle'):t('Fahrzeug anlegen','Add Vehicle')));
 const name=input(p,'text',d.name,{maxlength:'60',required:''}),plate=input(p,'text',d.plate,{maxlength:'20'}),fuel=select(p,FUELS.map(([v,de,en])=>[v,t(de,en)]),d.fuel||'petrol');
 const sensors=odometerSensors(p),entity=select(p,[['',t('Kein Sensor','No sensor')],...sensors],d.odometer_entity||'');
 const start=input(p,'number',d.start_odometer??'',{min:'0',max:'5000000',inputmode:'numeric'});
 const finance=input(p,'checkbox','');finance.checked=!!d.finance;finance.setAttribute('role','switch');
 bindDraft(d,{name,plate,fuel,odometer_entity:entity,start_odometer:start,finance});
 const financeLabel=el(p,'label',null,'checkline setting-switch');financeLabel.append(finance,el(p,'span',t('Tankungen auch im Finanzbuch buchen','Also book fuel ups in a finance book')));
 const grid=el(p,'div',null,'vehicle-fields');grid.append(field(p,t('Name','Name'),name),field(p,t('Kennzeichen (optional)','Number plate (optional)'),plate),field(p,t('Antrieb','Fuel'),fuel),field(p,t('Kilometerstand aus Home Assistant (optional)','Odometer from Home Assistant (optional)'),entity),field(p,t('Kilometerstand bei Start (optional)','Odometer at start (optional)'),start));
 profileFields(p,t,d,grid,name,entity);
 box.append(grid);if(p.data.preferences?.finance_enabled)box.append(financeLabel);
 const actions=el(p,'div',null,'vehicle-actions');
 actions.append(button(p,t('Abbrechen','Cancel'),()=>{r.draft=null;p.render()}),button(p,t('Speichern','Save'),()=>{
  if(d.uploading)return;
  const payload={profile_entity:d.profile_entity||'',range_entity:d.range_entity||'',level_entity:d.level_entity||'',status_entity:d.status_entity||'',...(d.newPhoto!==undefined?{photo:d.newPhoto}:{}),action:d.id?'vehicle_edit':'vehicle_add',name:name.value,plate:plate.value,fuel:fuel.value,odometer_entity:entity.value,finance:finance.checked,...(start.value!==''?{start_odometer:storedDistance(start.value,d.stored?.start_odometer)}:{}),...(d.id?{id:d.id,version:d.version}:{})};
  send(p,t,payload,t('Fahrzeug gespeichert.','Vehicle saved.'))},'active'));
 if(d.id)actions.append(button(p,t('Fahrzeug löschen','Delete Vehicle'),async()=>{if(await p.confirmDialog(t('Fahrzeug mit Tankbuch und Wartung löschen?','Delete vehicle with its fuel log and maintenance?')+'\n'+d.name))send(p,t,{action:'vehicle_delete',id:d.id,confirmation:'DELETE'},t('Fahrzeug gelöscht.','Vehicle deleted.'))},'danger'));
 box.append(actions);view.append(box);name.focus({preventScroll:true});
}

function fuelEditor(p,t,r,view,v){
 const d=r.draft,box=el(p,'section',null,'vehicle-editor');box.append(el(p,'h2',d.id?t('Tankung bearbeiten','Edit Fuel Up'):t('Tankung erfassen','Add Fuel Up')));
 const sensor=p.hass?.states?.[v.odometer_entity];
 if(!d.id&&d.odometer==null&&['km','mi'].includes(sensor?.attributes?.unit_of_measurement)&&sensor.state.trim()&&Number.isFinite(Number(sensor.state))&&Number(sensor.state)>=0)d.odometer=distance(sensorKm(Number(sensor.state),sensor.attributes.unit_of_measurement));
 const unit=volumeUnit(v.unit)==='l'?t('Liter','litres'):volumeUnit(v.unit)==='gal'?t('Gallonen','gallons'):v.unit;
 const date=input(p,'date',d.date,{max:p.data.today}),odo=input(p,'number',d.odometer??'',{min:'0',max:'5000000',inputmode:'numeric'}),qty=input(p,'text',d.quantity??'',{inputmode:'decimal'}),price=input(p,'text',d.price??'',{inputmode:'decimal'});
 const fill=select(p,[['full',t('Volltank','Full tank')],['partial',t('Teilbetankung','Partial fill')],['first',t('Erste Tankung','First fill')]],d.fill||'full');
 const station=input(p,'text',d.station||'',{maxlength:'80'}),note=input(p,'text',d.note||'',{maxlength:'300'});
 const grid=el(p,'div',null,'vehicle-fields');grid.append(field(p,t('Datum','Date'),date),field(p,t('Kilometerstand','Odometer'),odo),field(p,t('Menge','Quantity')+' ('+unit+')',qty),field(p,priced(t('Betrag (€)','Amount (€)')),price),field(p,t('Art','Type'),fill),field(p,t('Tankstelle (optional)','Station (optional)'),station),field(p,t('Notiz (optional)','Note (optional)'),note));
 box.append(grid);
 bindDraft(d,{date,odometer:odo,quantity:qty,price,fill,station,note});
 if(!d.id)fuelReceipt(p,t,r,box,{date,odometer:odo,quantity:qty,price,station});
 fuelOptions(p,t,d,box,v,fill);
 let book=null;
 if(!d.id&&v.finance&&p.data.preferences?.finance_enabled){
  book=select(p,[['',t('Nicht im Finanzbuch buchen','Do not book in finance')],...(r.books||[]).map(b=>[b.id,b.name])],d.book??(r.books?.length===1?r.books[0].id:''));bindDraft(d,{book});
  box.append(field(p,t('Finanzbuch','Finance Book'),book));
  if(r.books===null){r.books=[];p.request('private',{module:'finance',action:'list'}).then(list=>{r.books=Array.isArray(list)?list:[];if(r.draft?.kind==='fuel')p.render()}).catch(()=>{r.books=[]})}
 }
 const actions=el(p,'div',null,'vehicle-actions');
 actions.append(button(p,t('Abbrechen','Cancel'),()=>{r.draft=null;p.render()}),button(p,t('Speichern','Save'),async()=>{
  const q=decimal(qty.value),cents=euroToCents(price.value);
  if(!date.value||odo.value===''||q===null||cents===null){r.error=t('Bitte Datum, Kilometerstand, Menge und Betrag eintragen.','Please enter date, odometer, quantity and amount.');p.render();return}
  // A slipped digit would spoil the statistics and go on to Spritmonitor. A price far away from the last ones is asked about.
  const usual=(v.fuelings||[]).filter(f=>f.id!==d.id&&f.price_cents>0&&f.quantity>0).slice(0,10).map(f=>f.price_cents/quantity(f.quantity,v.unit)).sort((a,b)=>a-b),middle=usual[Math.floor(usual.length/2)],now=q>0?cents/q:0;
  if(middle&&cents>0&&(now<middle/2.5||now>middle*2.5)&&!await p.confirmDialog(t('Der Preis je Einheit weicht stark von euren letzten Tankungen ab. Stimmt der Betrag?','The price per unit is far from your last fuel ups. Is the amount right?')))return;
  const payload={details:{...d.details,...(d.details?.trip!=null?{trip:storedDistance(d.details.trip,d.stored?.details?.trip,1)}:{})},action:d.id?'fuel_edit':'fuel_add',vehicle:v.id,date:date.value,odometer:storedDistance(odo.value,d.stored?.odometer),quantity:storedQuantity(q,v.unit,d.stored?.quantity),price_cents:cents,fill:fill.value,station:station.value,note:note.value,...(d.id?{id:d.id,version:d.version}:{})};
  const chosen=book?.value,target=(r.books||[]).find(b=>b.id===chosen);
  const ok=await send(p,t,payload,t('Tankung gespeichert.','Fuel up saved.'));
  if(ok&&target){try{await p.request('private',{module:'finance',area:'entry',action:'add',book_id:target.id,id:crypto.randomUUID().replace(/-/g,''),revision:target.revision,amount:cents,direction:'expense',status:'booked',date:date.value,category:t('Auto','Car'),note:t('Tanken','Fuel')+' · '+v.name+' · '+num(p,q,2)+' '+unit});r.books=null;p.notice=t('Tankung gespeichert und im Finanzbuch gebucht.','Fuel up saved and booked in finance.')}catch(e){r.books=null;r.error=t('Tankung gespeichert, aber nicht im Finanzbuch gebucht: ','Fuel up saved, but not booked in finance: ')+(e.message||e)}p.render()}
 },'active'));
 if(d.id&&admin(p))actions.append(button(p,t('Tankung löschen','Delete Fuel Up'),async()=>{if(await p.confirmDialog(t('Tankung löschen?','Delete fuel up?')))send(p,t,{action:'fuel_delete',id:d.id},t('Tankung gelöscht.','Fuel up deleted.'))},'danger'));
 box.append(actions);view.append(box);(d.id?qty:odo).focus({preventScroll:true});
}

function serviceEditor(p,t,r,view,v){
 const d=r.draft,box=el(p,'section',null,'vehicle-editor');box.append(el(p,'h2',d.id?t('Wartungspunkt bearbeiten','Edit Maintenance Item'):t('Wartungspunkt anlegen','Add Maintenance Item')));
 if(!d.id){const chips=el(p,'div',null,'vehicle-chips');for(const [key,de,en,months,km] of TEMPLATES){const b=button(p,t(de,en),()=>{Object.assign(d,{template:key,title:t(de,en),interval_months:months,interval_km:interval(km)});p.render()});b.setAttribute('aria-pressed',String(d.template===key));chips.append(b)}box.append(chips)}
 const title=input(p,'text',d.title||'',{maxlength:'80'}),months=input(p,'number',d.interval_months??0,{min:'0',max:'120',inputmode:'numeric'}),km=input(p,'number',d.interval_km??0,{min:'0',max:'500000',inputmode:'numeric'});
 const last=input(p,'date',d.last_date||'',{max:p.data.today}),lastKm=input(p,'number',d.last_odometer??'',{min:'0',max:'5000000',inputmode:'numeric'}),next=input(p,'date',d.next_date||''),nextKm=input(p,'number',d.next_odometer??'',{min:'0',max:'5000000',inputmode:'numeric'});
 bindDraft(d,{title,interval_months:months,interval_km:km,last_date:last,last_odometer:lastKm,next_date:next,next_odometer:nextKm});
 const grid=el(p,'div',null,'vehicle-fields');grid.append(field(p,t('Bezeichnung','Title'),title),field(p,t('Alle … Monate (0 = aus)','Every … months (0 = off)'),months),field(p,distanceUnit()==='km'?t('Alle … km (0 = aus)','Every … km (0 = off)'):t('Alle … Meilen (0 = aus)','Every … miles (0 = off)'),km),field(p,t('Zuletzt erledigt','Last done'),last),field(p,t('Kilometerstand dabei','Odometer then'),lastKm),field(p,t('Nächster Termin (leer = berechnet)','Next date (empty = calculated)'),next),field(p,t('Nächster Kilometerstand (leer = berechnet)','Next odometer (empty = calculated)'),nextKm));
 box.append(grid);
 const actions=el(p,'div',null,'vehicle-actions');
 actions.append(button(p,t('Abbrechen','Cancel'),()=>{r.draft=null;p.render()}),button(p,t('Speichern','Save'),()=>{
  const back=(control,key)=>storedDistance(control.value,d.stored?.[key]);
  const payload={action:d.id?'vehicle_service_edit':'vehicle_service_add',vehicle:v.id,title:title.value,interval_months:Number(months.value||0),interval_km:back(km,'interval_km')??0,last_date:last.value,last_odometer:back(lastKm,'last_odometer'),next_date:next.value,next_odometer:back(nextKm,'next_odometer'),...(d.template?{template:d.template}:{}),...(d.id?{id:d.id,version:d.version}:{})};
  send(p,t,payload,t('Wartungspunkt gespeichert.','Maintenance item saved.'))},'active'));
 if(d.id)actions.append(button(p,t('Wartungspunkt löschen','Delete Maintenance Item'),async()=>{if(await p.confirmDialog(t('Wartungspunkt löschen?','Delete maintenance item?')))send(p,t,{action:'vehicle_service_delete',id:d.id},t('Wartungspunkt gelöscht.','Maintenance item deleted.'))},'danger'));
 box.append(actions);view.append(box);title.focus({preventScroll:true});
}

function account(p){const scope=JSON.stringify([p.hass?.user?.id,p.accessEpoch]);let r=accounts.get(p);if(r?.scope!==scope){r={scope,sm:null,remote:null};accounts.set(p,r)}return r}
/** Is an account of Spritmonitor connected? The answer is kept here; with a callback it is asked for once. */
export function spritmonitorStatus(p,done){
 const r=account(p);if(r.sm)return !!r.sm.enabled;if((p.data?.vehicles||[]).some(v=>v.spritmonitor?.vehicle!=null))return true;
 if(done&&!r.asked&&p.data?.preferences?.vehicles_enabled===true){r.asked=true;sm(p,{action:'status'}).then(x=>{r.known=!!x?.enabled;done()}).catch(()=>{})}
 return r.known===true;
}
async function fetchAccount(p,r){try{r.sm=await sm(p,{action:'status'});if(r.sm.enabled)r.remote=(await sm(p,{action:'vehicles'})).vehicles||[]}catch(e){r.sm??={failed:true};r.smError=e.message||String(e)}}

/** On the vehicle itself: sync when it is linked, otherwise the way to the settings. */
function spritmonitorRow(p,t,r,box,v){
 const row=el(p,'div',null,'vehicle-sm'),copy=el(p,'div',null,'vehicle-sm-copy'),actions=el(p,'div',null,'vehicle-actions'),linked=!!v.spritmonitor?.vehicle;
 const report=r.report&&r.reportFor===v.id?r.report:null;
 copy.append(el(p,'strong','Spritmonitor'),el(p,'small',report?t('Importiert: ','Imported: ')+report.imported+' · '+t('Gesendet: ','Sent: ')+report.sent+(report.failed?' · '+t('Fehlgeschlagen: ','Failed: ')+report.failed:''):linked?t('Tankungen werden in beide Richtungen abgeglichen.','Fuel-ups are synced in both directions.'):t('Tankungen mit deinem Konto abgleichen','Sync fuel-ups with your account')));
 const settings=button(p,linked?t('Einstellungen','Settings'):t('In den Einstellungen verbinden','Connect in the Settings'),async()=>{if(p.busy||settings.disabled)return;settings.disabled=true;const r=account(p);await fetchAccount(p,r);if(p.tab!=='vehicles')return;accounts.set(p,r);openSetting(p,'ai','spritmonitor')});settings.dataset.smSettings='';
 if(linked)actions.append(button(p,t('Jetzt abgleichen','Sync Now'),async()=>{if(p.busy)return;p.busy=true;p.render();let ok=false;try{r.report=await sm(p,{action:'sync',vehicle:v.id});r.reportFor=v.id;r.error='';ok=true}catch(e){r.error=e.message||String(e)}finally{p.busy=false}if(ok)await p.load(true);p.render()}));
 actions.append(settings);row.append(copy,actions);box.append(row);
}

/** Settings, Integrations: account on top, below it which vehicle belongs to which. */
function spritmonitorSettings(p,t,host){
 const r=account(p),fail=e=>{r.smError=e.message||String(e)};
 if(p.data?.preferences?.vehicles_enabled!==true){
  host.append(el(p,'p',t('Schalte zuerst das Modul Fahrzeuge ein und speichere.','First switch on the vehicles module and save.')),button(p,t('Zu den Modulen','Go to the Modules'),()=>{if(!p.busy)openSetting(p,'general','modules','[data-pref="vehicles_enabled"]')}));return;
 }
 const load=async()=>{if(r.smLoading)return;r.smLoading=true;await fetchAccount(p,r);r.smLoading=false;p.render()};
 const s=r.sm,error=()=>{if(r.smError)host.append(Object.assign(el(p,'p',r.smError,'error'),{role:'alert'}))};
 if(!s||s.failed){
  error();
  if(s?.failed)host.append(button(p,t('Erneut versuchen','Try Again'),()=>{r.sm=null;r.smError='';p.render()}));
  else{host.append(el(p,'small',t('Wird geladen …','Loading …')));if(host.closest('details')?.open)load();else host.closest('details')?.addEventListener('toggle',load,{once:true})}
  return;
 }
 if(!s.enabled){
  const token=input(p,'password',r.pendingToken||'',{autocomplete:'off',maxlength:'500'}),app=input(p,'text',r.pendingApp||'',{autocomplete:'off',maxlength:'200'});
  token.addEventListener('input',()=>{r.pendingToken=token.value});app.addEventListener('input',()=>{r.pendingApp=app.value});
  const consent=input(p,'checkbox','');consent.checked=!!r.pendingConsent;consent.addEventListener('change',()=>{r.pendingConsent=consent.checked});
  const consentLabel=el(p,'label',null,'checkline');consentLabel.append(consent,p.ownerDocument.createTextNode(' '+t('Token dauerhaft in Home Assistant speichern','Store the token in Home Assistant')));
  // The vehicle ID is never typed in: with the token Alltagshub lists the vehicles itself.
  const steps=el(p,'ol',null,'step-help'),first=el(p,'li',t('Öffne bei Spritmonitor die Seite Passwort ändern und melde dich an: ','Open the change password page at Spritmonitor and sign in: ')),link=el(p,'a',t('Seite öffnen','Open Page'));
  link.href=TOKEN_PAGE;link.target='_blank';link.rel='noopener noreferrer';link.dataset.smTokenPage='';first.append(link);
  steps.append(first,el(p,'li',t('Erstelle dort einen persönlichen Token (auch Bearer Token genannt) und kopiere ihn. Dein Passwort musst du dafür nicht ändern.','Create a personal token there (also called bearer token) and copy it. You do not have to change your password.')),el(p,'li',t('Füge den Token hier ein und tippe auf Verbinden.','Paste the token here and tap Connect.')),el(p,'li',t('Wähle danach dein Auto aus der Liste. Eine Fahrzeug-ID musst du nicht suchen.','Then pick your car from the list. You do not need to look up a vehicle ID.')));
  host.append(steps,field(p,t('Persönlicher Token','Personal token'),token));
  if(!s.app_id_builtin)host.append(field(p,t('App-ID','Application ID'),app));
  host.append(consentLabel);error();
  host.append(button(p,t('Verbinden','Connect'),async()=>{if(p.busy)return;p.busy=true;r.smError='';try{r.sm=await sm(p,{action:'configure',token:token.value,app_id:app.value,confirmed:consent.checked,token_unlock:p.token});delete r.pendingToken;delete r.pendingApp;delete r.pendingConsent;r.remote=(await sm(p,{action:'vehicles'})).vehicles||[]}catch(e){fail(e)}finally{p.busy=false;p.render()}},'active'));
  return;
 }
 const dirty=!!p.settingsDirty?.();
 // Linking raises the plan revision, so the unchanged settings draft starts again from the new state.
 const change=async payload=>{if(p.busy)return;p.busy=true;r.smError='';try{await sm(p,payload);p.data=await p.request('get');if(p.tab==='settings'&&p.draft&&p.data.settings_unlocked)p.draft=p.beginDraft(p.data)}catch(e){fail(e)}finally{p.busy=false;p.render()}};
 host.append(el(p,'p',t('Verbunden. Ordne jedem Fahrzeug sein Gegenstück bei Spritmonitor zu.','Connected. Match every vehicle with its counterpart at Spritmonitor.')));
 const options=(r.remote||[]).flatMap(x=>x.tanks.map(tk=>[x.id+':'+tk.id,x.name+' · '+tk.name])),list=el(p,'div',null,'sm-vehicles');host.append(list);
 for(const v of p.data.vehicles||[]){
  const now=v.spritmonitor?.vehicle?v.spritmonitor.vehicle+':'+v.spritmonitor.tank:'';
  const pick=select(p,[['',t('Nicht verknüpft','Not linked')],...(now&&!options.some(o=>o[0]===now)?[[now,'#'+v.spritmonitor.vehicle]]:[]),...options],now);
  pick.dataset.smLink=v.id;pick.disabled=dirty||p.busy;
  pick.addEventListener('change',()=>{const [a,b]=pick.value.split(':').map(Number);change(a&&b?{action:'link',vehicle:v.id,remote_vehicle:a,tank:b}:{action:'unlink',vehicle:v.id})});
  const label=field(p,v.name,pick);label.firstChild.before(el(p,'span',v.name));label.childNodes[1].remove();label.firstChild.dataset.noI18n='';list.append(label);
 }
 if(!(p.data.vehicles||[]).length)list.append(el(p,'p',t('Noch kein Fahrzeug angelegt.','No vehicle yet.')));
 error();
 if(dirty)host.append(el(p,'small',t('Speichere oder verwirf zuerst deine geänderten Einstellungen.','Save or discard your changed settings first.')));
 const foot=el(p,'div',null,'vehicle-actions');foot.append(button(p,t('Zu den Fahrzeugen','Go to the Vehicles'),()=>{if(!p.busy)openSetting(p,'vehicles')}),button(p,t('Spritmonitor trennen','Disconnect Spritmonitor'),async()=>{if(!await p.confirmDialog(t('Spritmonitor trennen und Token löschen?','Disconnect Spritmonitor and delete the token?')))return;try{r.sm=await sm(p,{action:'disable'});r.remote=null}catch(e){fail(e)}p.render()},'danger'));host.append(foot);
}

const can=(p,action)=>admin(p)||p.data?.access?.actions?.includes(action)===true;
const openReading=(p,r)=>{r.draft={kind:'reading',date:p.data.today};p.render()};
/** The small helpers of this page for the parts that live in their own file. */
const helpers=(p,t,r)=>({admin:admin(p),can:action=>can(p,action),el:(...a)=>el(p,...a),button:(...a)=>button(p,...a),field:(...a)=>field(p,...a),input:(...a)=>input(p,...a),select:(...a)=>select(p,...a),bindDraft,num:(...a)=>num(p,...a),money:cents=>money(p,cents),euroToCents,decimal,plain:withoutSign,send:(payload,notice)=>send(p,t,payload,notice),reading:()=>openReading(p,r)});

function historySection(p,t,r,v){
 const box=el(p,'section',null,'fuel-history'),metric=FUEL_METRICS.includes(r.metric)?r.metric:'consumption',labels=fuelLabels(t);
 const head=el(p,'div',null,'head');head.append(el(p,'h2',t('Verlauf','History')));box.append(head);
 const pick=el(p,'div',null,'segmented');pick.setAttribute('role','group');pick.setAttribute('aria-label',t('Diagramm wählen','Choose Chart'));
 for(const key of FUEL_METRICS){const b=button(p,key==='cost'?t('Kosten','Cost'):labels[key],()=>{r.metric=key;p.render()});b.dataset.fuelMetricChoice=key;b.setAttribute('aria-pressed',String(key===metric));pick.append(b)}
 box.append(pick);
 const rows=fuelSeries(v,metric,p.data.today);
 if(rows.length>1){const total=el(p,'p',null,'fuel-total');total.append(el(p,'strong',fuelFormat(p,v,metric).value(fuelSummary(v,metric,rows))),el(p,'small',metric==='cost'?t('in den gezeigten Monaten','in the months shown'):t('im Schnitt der gezeigten Tankungen','average of the fuel ups shown')));box.append(total)}
 box.append(fuelChart(p,t,v,metric));if(rows.length>1)box.append(fuelTable(p,t,v,metric));
 return box;
}

function render(p,t,main){
 const r=record(p),list=p.data.vehicles||[];
 for(const node of [...main.children])if(!node.matches('nav,aside,.workspace-sidebar,.device-tools,.device-settings,.notice,.error,.error-actionable,style'))node.remove();
 const view=el(p,'div',null,'vehicles-view');
 const intro=el(p,'div',null,'pageintro'),copy=el(p,'div');copy.append(el(p,'h2',t('Fahrzeuge','Vehicles')),el(p,'p',''));intro.append(copy);
 const head=el(p,'div',null,'head');
 if(admin(p)&&list.length){const add=button(p,t('Fahrzeug anlegen','Add Vehicle'),()=>{r.draft={kind:'vehicle',fuel:'petrol'};p.render()});add.dataset.pageMore='';add.dataset.menuIcon='add';head.append(add)}
 if(p.vehicleOpen!==undefined){if(!r.draft)r.vehicle=p.vehicleOpen;delete p.vehicleOpen}
 if(!r.vehicle||!list.some(v=>v.id===r.vehicle))r.vehicle=list[0]?.id||'';
 const v=list.find(x=>x.id===r.vehicle);
 if(v)head.append(button(p,t('+ Tankung','+ Fuel Up'),()=>{r.draft={kind:'fuel',date:p.data.today,fill:'full'};p.render()},'active'));
 intro.append(head);view.append(intro);
 if(r.error){const err=el(p,'p',r.error,'error');err.setAttribute('role','alert');view.append(err)}
 if(r.draft?.kind==='vehicle'){vehicleEditor(p,t,r,view);main.append(view);return}
 if(!v){const empty=el(p,'section',null,'vehicles-empty');empty.append(el(p,'h2',t('Noch kein Fahrzeug','No vehicle yet')),el(p,'p',t('Lege dein Auto an, dann führst du hier Tankbuch und Wartung.','Add your car to keep its fuel log and maintenance here.')));if(admin(p))empty.append(button(p,t('Fahrzeug anlegen','Add Vehicle'),()=>{r.draft={kind:'vehicle',fuel:'petrol'};p.render()},'active'));view.append(empty);main.append(view);return}
 if(r.draft?.kind==='fuel'){fuelEditor(p,t,r,view,v);main.append(view);return}
 if(r.draft?.kind==='contract'){contractEditor(p,t,helpers(p,t,r),r,view,v);main.append(view);return}
 if(r.draft?.kind==='reading'){readingEditor(p,t,helpers(p,t,r),r,view,v);main.append(view);return}
 if(r.draft?.kind==='service'){serviceEditor(p,t,r,view,v);main.append(view);return}
 if(list.length>1){const seg=el(p,'div',null,'segmented vehicle-switch');seg.setAttribute('role','group');seg.setAttribute('aria-label',t('Fahrzeug wählen','Choose Vehicle'));for(const x of list){const b=button(p,x.name,()=>{r.vehicle=x.id;r.report=null;p.render()});b.setAttribute('aria-pressed',String(x.id===v.id));seg.append(b)}view.append(seg);requestAnimationFrame(()=>{const on=seg.querySelector('[aria-pressed=true]');if(on&&seg.scrollWidth>seg.clientWidth)seg.scrollLeft=on.offsetLeft-seg.offsetLeft-(seg.clientWidth-on.offsetWidth)/2})}
 const card=el(p,'section',null,'vehicle-card');
 const top=el(p,'div',null,'head');const name=el(p,'div');name.append(el(p,'h2',v.name),el(p,'small',[v.plate,FUELS.find(f=>f[0]===v.fuel)?.[t(1,2)]].filter(Boolean).join(' · ')));top.append(name);
 if(admin(p)){const edit=button(p,t('Bearbeiten','Edit'),()=>{r.draft={kind:'vehicle',...v,stored:v,start_odometer:distance(v.start_odometer)};p.render()});edit.setAttribute('aria-label',t('Fahrzeug bearbeiten: ','Edit vehicle: ')+v.name);top.append(edit)}
 card.append(top);showProfile(p,t,v,name,card);
 const unit=volumeUnit(v.unit),odo=liveOdometer(p,v),far=km=>num(p,distance(km))+' '+distanceUnit(),used=per100=>num(p,economy(per100,v.unit),1)+' '+economyUnit(v.unit);
 const metrics=el(p,'div',null,'vehicle-metrics');
 for(const [label,value] of [[t('Kilometerstand','Odometer'),odo==null?'–':far(odo)],[t('Ø Verbrauch','Avg. consumption'),v.average_per_100==null?'–':used(v.average_per_100)],[t('Kosten 12 Monate','Cost 12 Months'),money(p,v.year_cost_cents)],[t('Ø Preis','Avg. price'),v.average_price_cents==null?'–':money(p,perVolume(v.average_price_cents,v.unit))+'/'+unit]]){const m=el(p,'div');m.append(el(p,'small',label),el(p,'strong',value));metrics.append(m)}
 card.append(metrics);
 if(can(p,'vehicle_odometer')){const enter=button(p,t('Kilometerstand eintragen','Enter Odometer'),()=>openReading(p,r));enter.dataset.vehicleReading='';head.append(enter);enter.dataset.pageMore='';enter.dataset.menuIcon='edit'}
 const contracted=!!v.contract?.start;
 if(admin(p)&&!contracted)card.append(contractRow(p,t,helpers(p,t,r),r,v));
 if(admin(p))spritmonitorRow(p,t,r,card,v);
 view.append(card);
 if(contracted)view.append(contractSection(p,t,helpers(p,t,r),r,v,odometerNow(p,v)));
 if(v.fuelings.length)view.append(historySection(p,t,r,v));
 const services=el(p,'section',null,'vehicle-services');const sh=el(p,'div',null,'head');sh.append(el(p,'h2',t('Wartung','Maintenance')));
 if(admin(p))sh.append(button(p,t('+ Wartungspunkt','+ Maintenance Item'),()=>{r.draft={kind:'service',interval_months:12,interval_km:0};p.render()}));
 services.append(sh);
 if(!v.services.length)services.append(el(p,'p',t('Noch keine Wartungspunkte.','No maintenance items yet.'),'caption'));
 for(const raw of v.services){
  const s={...raw};if(s.next_odometer!=null&&odo!=null){s.km_left=s.next_odometer-odo;const byDate=s.days_left!=null?(s.days_left<0?'overdue':s.days_left<=30?'soon':'ok'):'ok',byKm=s.km_left<0?'overdue':s.km_left<=1000?'soon':'ok';s.state=[byDate,byKm].includes('overdue')?'overdue':[byDate,byKm].includes('soon')?'soon':'ok'}
  const row=el(p,'div',null,'vehicle-row');const info=el(p,'div');
  const parts=[];if(s.next_date)parts.push(displayDate(s.next_date));if(s.next_odometer!=null)parts.push(t('bei ','at ')+far(s.next_odometer));
  const state=s.state==='overdue'?t('Überfällig','Overdue'):s.state==='soon'?t('Bald fällig','Due soon'):'';
  info.append(el(p,'strong',s.title),el(p,'small',[state,parts.length?t('Nächstes Mal: ','Next: ')+parts.join(' · '):t('Kein Termin','No due date'),s.km_left!=null&&s.km_left>=0?t('noch ','in ')+far(s.km_left):''].filter(Boolean).join(' · ')));
  if(s.state!=='ok')info.querySelector('small').classList.add(s.state==='overdue'?'vehicle-overdue':'vehicle-soon');
  row.append(info);const acts=el(p,'div',null,'vehicle-row-actions');
  const done=button(p,t('Erledigt','Done'),async()=>{if(await p.confirmDialog(t('Heute erledigt? ','Done today? ')+s.title+(odo!=null?' · '+far(odo):'')))send(p,t,{action:'vehicle_service_done',id:s.id,date:p.data.today,...(odo!=null?{odometer:odo}:{})},t('Wartung erledigt.','Maintenance done.'))});done.setAttribute('aria-label',t('Erledigt: ','Done: ')+s.title);acts.append(done);
  if(admin(p)){const edit=button(p,t('Bearbeiten','Edit'),()=>{r.draft={kind:'service',...s,stored:s,interval_km:distance(s.interval_km),last_odometer:distance(s.last_odometer),next_odometer:distance(s.next_odometer)};p.render()});edit.setAttribute('aria-label',t('Wartungspunkt bearbeiten: ','Edit maintenance item: ')+s.title);acts.append(edit)}
  row.append(acts);services.append(row);
 }
 view.append(services);
 const log=el(p,'section',null,'vehicle-log');const lh=el(p,'div',null,'head');lh.append(el(p,'h2',t('Tankbuch','Fuel Log')));if(v.fueling_count)lh.append(el(p,'small',v.fueling_count+' '+(v.fueling_count===1?t('Tankung','fuel up'):t('Tankungen','fuel ups'))));log.append(lh);
 if(!v.fuelings.length)log.append(el(p,'p',t('Noch keine Tankungen.','No fuel ups yet.'),'caption'));
 for(const f of v.fuelings){
  const row=el(p,'div',null,'vehicle-row');const info=el(p,'div');
  info.append(el(p,'strong',displayDate(f.date)+' · '+num(p,quantity(f.quantity,v.unit),2)+' '+unit+' · '+money(p,f.price_cents)),el(p,'small',[far(f.odometer),f.per_100!=null?used(f.per_100):'',f.fill==='partial'?t('Teilbetankung','Partial'):f.fill==='first'?t('Erste Tankung','First fill'):'',f.station,f.synced?'Spritmonitor ✓':''].filter(Boolean).join(' · ')));
  row.append(info);
  if(admin(p)){const edit=button(p,t('Bearbeiten','Edit'),()=>{r.draft={kind:'fuel',...f,stored:f,odometer:distance(f.odometer),quantity:quantity(f.quantity,v.unit),details:{...(f.details||{}),...(f.details?.trip!=null?{trip:distance(f.details.trip,1)}:{})},price:(f.price_cents/100).toFixed(2).replace('.',p.getAttribute('lang')==='en'?'.':',')};p.render()});edit.setAttribute('aria-label',t('Tankung bearbeiten: ','Edit fuel up: ')+displayDate(f.date));row.append(edit)}
  log.append(row);
 }
 view.append(log);main.append(view);formatVisibleDates(view);
}

const SPRITMONITOR_CSS=`.sm-settings{display:grid;gap:12px;justify-items:start}.sm-settings>label,.sm-vehicles{width:100%;max-width:520px}.sm-vehicles{display:grid;gap:12px}.sm-settings p,.sm-settings ol{margin:0}.sm-settings .vehicle-actions{display:flex;flex-wrap:wrap;gap:12px;margin-top:4px}`;
export const VEHICLES_CSS=FUEL_CHART_CSS+CONTRACT_CSS+String.raw`
.vehicles-view{display:grid;gap:16px}
.vehicles-view>section{margin:0}
.vehicle-metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(150px,100%),1fr));gap:12px;margin-top:12px}
.vehicle-metrics>div{display:grid;gap:4px;padding:12px;border-radius:16px;background:var(--tonal,var(--soft))}
.vehicle-metrics small{color:var(--muted)}.vehicle-metrics strong{font-size:20px}
.vehicle-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 0;border-top:1px solid var(--line);overflow-wrap:anywhere}
.vehicle-row>div:first-child{display:grid;gap:4px;min-width:0;flex:1 1 200px}.vehicle-row small{color:var(--muted)}
.vehicle-row-actions,.vehicle-actions,.vehicle-chips{display:flex;flex-wrap:wrap;gap:8px}
.vehicle-row-actions{justify-content:flex-end}
@media(max-width:600px){.vehicle-services .vehicle-row{flex-wrap:wrap}.vehicle-services .vehicle-row>div:first-child{flex-basis:100%}.vehicle-services .vehicle-row-actions{width:100%}}
.vehicle-actions{margin-top:16px}.vehicle-chips{margin-bottom:12px}
.vehicle-overdue{color:var(--danger)!important;font-weight:650}.vehicle-soon{color:var(--warning,var(--ink))!important;font-weight:650}
.vehicle-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(220px,100%),1fr));gap:12px}
.vehicle-fields label{display:grid;gap:6px;min-width:0}
.vehicle-sm,.vehicle-line{margin-top:12px;border-top:1px solid var(--line);padding-top:12px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 16px}.vehicle-sm-copy,.vehicle-line-copy{display:grid;gap:2px;flex:1 1 220px;min-width:0}:is(.vehicle-sm,.vehicle-line) .vehicle-actions{margin:0}
.vehicle-switch{display:flex;flex-wrap:wrap;gap:4px}
.vehicles-empty{text-align:center;padding:clamp(20px,5vw,36px)}
.vehicle-card>.head,.vehicle-services>.head,.vehicle-log>.head{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
.vehicle-card>.head h2,.fuel-history>.head h2,.vehicle-services>.head h2,.vehicle-log>.head h2{margin:0}
`;

export function installVehiclesUI(Panel,lang){
 if(installed.has(Panel))return;installed.add(Panel);
 const t=(de,en)=>lang==='de'?de:en;
 const groups=Panel.prototype.navigationGroups,click=Panel.prototype.click,original=Panel.prototype.render,editor=Panel.prototype.hasActiveEditor,target=Panel.prototype.editorNavigationTarget;
 Panel.prototype.vehiclesSettings=function(){const on=this.draft?.preferences?.vehicles_enabled===true;return `<label class="checkline"><input type="checkbox" data-pref="vehicles_enabled" ${on?'checked':''}> ${t('Fahrzeuge & Tankbuch','Vehicles & Fuel Log')}</label>`};
 Panel.prototype.navigationGroups=function(){const g=groups.call(this);if(enabled(this)){const home=g.find(x=>x[0]==='household')||g.find(x=>x[0]==='home');if(home&&!home[3].some(x=>x[0]==='vehicles')){const finance=home[3].findIndex(x=>x[0]==='finance');home[3].splice(finance<0?home[3].length:finance,0,['vehicles',t('Fahrzeuge','Vehicles')])}}return g};
 if(target)Panel.prototype.editorNavigationTarget=function(a){return a==='vehicles'?a:target.call(this,a)};
 Panel.prototype.hasActiveEditor=function(...args){return !!records.get(this)?.draft||editor.apply(this,args)};
 Panel.prototype.click=async function(e){const a=e.composedPath?.().find(x=>x?.matches?.('[data-action]'))?.dataset.action;if(a!=='vehicles')return click.call(this,e);if(!enabled(this)||this.activeDialog||this.busy||this.tab==='vehicles')return;
  const r=record(this);if(this.hasActiveEditor()&&!['settings','locked'].includes(this.tab)){this.editorNotice?.();return}if(this.settingsDirty?.()&&!await this.confirmDialog(t('Ungespeicherte Änderungen verwerfen?','Discard unsaved changes?')))return;if(['family','finance'].includes(this.tab))this.privateClear?.();this.draft=null;r.error='';this.tab='vehicles';this.render()};
 Panel.prototype.render=function(...args){const scope=JSON.stringify([this.hass?.user?.id,this.accessEpoch,this.accessSession]);
  const prev=records.get(this);
  if(prev&&(prev.scope!==undefined&&prev.scope!==scope||this.tab!=='vehicles'||!enabled(this)))records.delete(this);
  if(this.tab==='vehicles')record(this).scope=scope;
  const out=original.apply(this,args);
  if(this.tab==='settings'&&this.editTab==='ai'&&admin(this)&&!this.activeDialog){const host=this.shadowRoot?.querySelector('[data-spritmonitor]:empty');if(host){spritmonitorSettings(this,t,host);const s=el(this,'style',SPRITMONITOR_CSS);host.append(s)}}
  else if(this.tab!=='settings')accounts.delete(this);
  if(this.tab!=='vehicles')return out;if(!enabled(this)){this.tab='dashboard';original.apply(this,args);return out}const main=this.shadowRoot?.querySelector('main');if(!main||this.activeDialog)return out;
  try{render(this,t,main);if(!this.shadowRoot.querySelector('style[data-vehicles]')){const s=el(this,'style',VEHICLES_CSS);s.dataset.vehicles='';this.shadowRoot.append(s)}}catch(err){console.warn('Alltagshub vehicles',err)}return out};
}
