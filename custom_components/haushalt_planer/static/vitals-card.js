// Blood sugar, blood pressure and pulse: the data of the page, the hints and what the start page and children see.
// The diaries have an endpoint of their own and never enter the household snapshot. The page itself is in vitals-ui.js.
// Alltagshub is a diary. It compares a value with limits and says what is generally advised. It never works out a dose.
import {el,button} from './wall-widgets.js?v=0.92.0-beta.10';
import {displayDate,drawSoon} from './design-system.js?v=0.92.0-beta.10';
import {serverMessage} from './server-messages.js?v=0.92.0-beta.10';
import {offlineNote,readDone,readDue,readLost,scopeOf} from './own-page.js?v=0.92.0-beta.10';
import {uiLanguage} from './i18n.js?v=0.92.0-beta.10';
import {label,now,own} from './flat-cards.js?v=0.92.0-beta.10';

const stores=new WeakMap(),TTL=45000,MMOL=18.016;
const child=p=>p.data?.access?.role==='child';
export const vitalsOn=p=>p.data?.preferences?.vitals_enabled===true&&!p.demoActive&&(!p.data?.access?.restricted||child(p));
export function store(p){let s=stores.get(p);const scope=scopeOf(p);if(!s||s.scope!==scope){clearTimeout(s?.timer);clearTimeout(s?.healing);s={scope,data:null,at:0,pending:null,error:'',quick:{},last:null};stores.set(p,s)}return s}
export function dropVitals(p){const s=stores.get(p);if(s){clearTimeout(s.timer);clearTimeout(s.healing);stores.delete(p)}}
function accept(s,x){s.data=x;s.at=Date.now();s.error=''}
/** Reads quietly in the background. busy(): somebody is typing, so do not draw again. */
export function loadVitals(p,force=false,busy=()=>false){
 const s=store(p);if(!vitalsOn(p)||s.pending||!readDue(p,s,TTL,force))return s.pending;
 s.pending=p.request('vitals',{action:'list'}).then(x=>{if(stores.get(p)!==s)return;const before=JSON.stringify(s.data),back=readDone(s);accept(s,x);if((back||JSON.stringify(x)!==before)&&!busy()&&!p.activeDialog)drawSoon(p)})
  .catch(e=>{if(stores.get(p)!==s||readLost(p,s,e,()=>loadVitals(p,true,busy),()=>{if(!busy()&&!p.activeDialog)p.render()}))return;s.at=Date.now();s.error=serverMessage(p,e);if(!s.data)s.data={profiles:[],failed:true};if(!busy())p.render()}).finally(()=>{s.pending=null});
 return s.pending;
}
/** One change. The answer is the new list, or null and the reason is in s.error. */
export async function sendVitals(p,payload,notice='',fail=null){
 const s=store(p);if(p.busy)return null;p.busy=true;p.error='';p.notice='';s.error='';
 try{const x=await p.request('vitals',payload);if(stores.get(p)!==s)return null;if(x?.profiles)accept(s,x);p.notice=notice;return x}
 catch(e){const text=serverMessage(p,e);if(fail)fail(text);else p.error=text;return null}
 finally{p.busy=false;p.render()}
}
export function keepFresh(p,busy=()=>false){const s=store(p);if(!s.timer)s.timer=setTimeout(()=>{s.timer=null;if(stores.get(p)===s&&p.isConnected&&!p.ownerDocument.hidden&&p.shadowRoot?.querySelector('.vitals-view,.vital-card,.child-vitals'))loadVitals(p,true,busy)},60000)}

// ---- numbers and words -----------------------------------------------------------------------------------------------------
export const sugarNumber=(p,mg,unit)=>new Intl.NumberFormat(uiLanguage(p.hass),unit==='mmol'?{minimumFractionDigits:1,maximumFractionDigits:1}:{maximumFractionDigits:0}).format(unit==='mmol'?mg/MMOL:mg);
export const sugarUnit=unit=>unit==='mmol'?'mmol/l':'mg/dl';
export const valueText=(p,kind,x,unit)=>kind==='g'?sugarNumber(p,x.g,unit)+' '+sugarUnit(unit):kind==='bp'?x.s+'/'+x.d+' mmHg':x.p+' '+'/min';
export const kindName=(t,kind)=>kind==='g'?t('Blutzucker','Blood sugar'):kind==='bp'?t('Blutdruck','Blood pressure'):t('Puls','Pulse');
export const LEVEL={very_low:['Sehr niedrig','Very low','bad'],low:['Niedrig','Low','warn'],ok:['Im Zielbereich','In range','ok'],raised:['Unter der Grenze','Below the limit','near'],high:['Erhöht','High','warn'],very_high:['Sehr hoch','Very high','bad'],severe:['Sehr hoch','Very high','bad']};
const SIGN={ok:'✓',near:'•',warn:'!',bad:'!!'};
export function levelMark(p,t,level){const [de,en,tone]=LEVEL[level]||LEVEL.ok,n=el(p,'span',null,'vital-level is-'+tone),i=el(p,'i',SIGN[tone]);i.setAttribute('aria-hidden','true');n.append(i,el(p,'span',t(de,en)));return n}
export const TAGS=[['fasting','Nüchtern','Before breakfast'],['before','Vor dem Essen','Before a meal'],['after','Nach dem Essen','After a meal'],['bed','Vor dem Schlafen','Before bed'],['sport','Nach dem Sport','After sport'],['ill','Krank','Ill'],['rest','In Ruhe','At rest']];
export const tagName=(t,id)=>{const x=TAGS.find(y=>y[0]===id);return x?t(x[1],x[2]):''};
/** The number to call depends on where the home is. 112 works across Europe and on mobile phones in many other countries. */
export const emergency=p=>({US:'911',CA:'911',MX:'911',AU:'000',NZ:'111',JP:'119',BR:'192'})[p.hass?.config?.country]||'112';
export function whenRead(p,t,at){const day=at.slice(0,10),today=now(p).slice(0,10);return (day===today?t('Heute','Today'):displayDate(day))+' '+at.slice(11)}
export const STEP=[['glucose','Blutzucker messen','Measure Blood Sugar'],['bp','Blutdruck messen','Measure Blood Pressure'],['insulin','Insulin','Insulin'],['meal','Essen oder Trinken','Food or drink'],['other','Etwas anderes','Something else']];
export const stepName=(t,x)=>{const s=STEP.find(y=>y[0]===x.kind);return ['glucose','bp'].includes(x.kind)||!x.text?t(s[1],s[2]):x.text};

// ---- what to do now --------------------------------------------------------------------------------------------------------
// General advice in the words of the usual guidelines. The own plan from the practice always stands above it.
export function advice(t,kind,level){
 if(kind==='g'&&['very_low','low'].includes(level))return {title:level==='very_low'?t('Blutzucker sehr niedrig: jetzt sofort handeln','Blood sugar very low: act right now'):t('Blutzucker zu niedrig','Blood sugar too low'),
  steps:[t('Sofort 15 g schnellen Zucker: ein kleines Glas Saft oder Cola (keine light), oder drei bis vier Plättchen Traubenzucker.','15 g of fast sugar at once: a small glass of juice or regular cola (not diet), or three to four glucose tablets.'),t('Nach 15 Minuten neu messen. Ist der Wert noch zu niedrig, noch einmal dasselbe.','Measure again after 15 minutes. If it is still too low, do the same again.'),t('Danach etwas Brot oder Obst essen. Nicht Auto fahren und nicht allein bleiben, bis es wieder gut ist.','Then eat some bread or fruit. Do not drive and do not stay alone until it is fine again.')],
  urgent:t('Bewusstlos, Krampfanfall oder kann nicht mehr schlucken: nichts zu essen oder zu trinken geben und sofort den Notruf wählen.','Unconscious, having a seizure or unable to swallow: give nothing to eat or drink and call emergency services at once.')};
 if(kind==='g'&&level==='very_high')return {title:t('Blutzucker sehr hoch','Blood sugar very high'),
  steps:[t('Wasser oder ungesüßten Tee trinken, keinen Sport machen.','Drink water or unsweetened tea, do no sport.'),t('Wer Insulin spritzt: Ketone messen und nach dem Plan der Praxis handeln. Alltagshub berechnet keine Dosis.','If you use insulin: check ketones and follow the plan of your practice. Alltagshub does not work out a dose.'),t('Bleibt der Wert über mehrere Stunden so hoch oder sind Ketone da: noch heute ärztlichen Rat holen.','If it stays this high for several hours or there are ketones: get medical advice today.')],
  urgent:t('Erbrechen, Bauchschmerzen, tiefe schnelle Atmung, Atem riecht nach Obst oder starke Müdigkeit: sofort den Notruf wählen.','Vomiting, stomach pain, deep fast breathing, breath that smells of fruit or great drowsiness: call emergency services at once.')};
 if(kind==='g')return {title:t('Blutzucker erhöht','Blood sugar high'),steps:[t('Etwas trinken, sich bewegen, wenn es dir gut geht, und in ein bis zwei Stunden noch einmal messen.','Drink something, move a little if you feel well, and measure again in one or two hours.'),t('Kommt das öfter vor, sprich in der Praxis darüber.','If this happens often, talk to your practice about it.')]};
 if(kind==='bp'&&level==='severe')return {title:t('Blutdruck sehr hoch','Blood pressure very high'),
  steps:[t('Ruhig hinsetzen und nicht reden. Nach 30 Minuten noch einmal messen.','Sit down calmly and do not talk. Measure again after 30 minutes.'),t('Bleibt er so hoch, noch heute in der Arztpraxis anrufen oder beim ärztlichen Bereitschaftsdienst (in Deutschland 116117).','If it stays this high, call your doctor today or the out-of-hours service (116117 in Germany).'),t('Keine zusätzlichen Tabletten ohne ärztlichen Rat nehmen.','Do not take extra tablets without medical advice.')],
  urgent:t('Schmerzen in der Brust, Atemnot, Lähmung oder Taubheit, Probleme beim Sprechen oder Sehen, starke Kopfschmerzen, Verwirrtheit oder Krampfanfall: sofort den Notruf wählen. In der Schwangerschaft immer sofort ärztliche Hilfe holen.','Chest pain, breathlessness, paralysis or numbness, trouble speaking or seeing, severe headache, confusion or a seizure: call emergency services at once. In pregnancy always get medical help immediately.')};
 if(kind==='bp'&&level==='high')return {title:t('Blutdruck erhöht','Blood pressure high'),steps:[t('Ein einzelner Wert sagt wenig. Miss eine Woche lang morgens und abends, immer in Ruhe und im Sitzen.','One value says little. Measure in the morning and evening for a week, always at rest and sitting.'),t('Liegt der Schnitt bei 135/85 oder darüber, vereinbare einen Termin in der Arztpraxis.','If the average is 135/85 or above, make an appointment with your doctor.')]};
 if(kind==='bp')return {title:t('Blutdruck niedrig','Blood pressure low'),steps:[t('Hinsetzen oder hinlegen, Beine hoch, etwas trinken und langsam aufstehen.','Sit or lie down, put your legs up, drink something and get up slowly.'),t('Ist dir öfter schwindelig, sprich in der Arztpraxis darüber.','If you often feel dizzy, talk to your doctor.')],urgent:t('Ohnmacht, Schmerzen in der Brust, Atemnot, starke Blutung oder Verwirrtheit: sofort den Notruf wählen.','Fainting, chest pain, breathlessness, heavy bleeding or confusion: call emergency services at once.')};
 const slow=['very_low','low'].includes(level);return {title:slow?t('Puls niedrig','Pulse low'):t('Puls hoch','Pulse high'),
  steps:[slow?t('Im Schlaf und bei gut trainierten Menschen ist ein langsamer Puls oft normal.','During sleep and in well trained people a slow pulse is often normal.'):t('Nach Bewegung, Kaffee, Aufregung oder bei Fieber ist das normal. Fünf Minuten ruhig sitzen und noch einmal messen.','After exercise, coffee or excitement, or with a fever, that is normal. Sit quietly for five minutes and measure again.'),level==='very_low'?t('Bleibt er in Ruhe unter 40, lass es zeitnah ärztlich prüfen.','If it stays below 40 at rest, have it checked by a doctor soon.'):t('Bleibt er in Ruhe so oder schlägt er unregelmäßig, lass es ärztlich prüfen.','If it stays like this at rest or is irregular, have it checked by a doctor.')],
  urgent:t('Ohnmacht, Schmerzen in der Brust oder Atemnot: sofort den Notruf wählen.','Fainting, chest pain or breathlessness: call emergency services at once.')};
}
/** Which readings need a hint right now. An old one is history, not a warning. */
export function hints(p,d){
 const clock=Date.parse(now(p)+'Z'),out=[];for(const kind of ['g','bp','p']){const x=d.now[kind];if(x&&!['ok','raised'].includes(x.level)&&clock-Date.parse(x.at+'Z')<(kind==='g'?2:12)*36e5)out.push({kind,x,level:x.level})}
 const rank={bad:0,warn:1};return out.sort((a,b)=>rank[LEVEL[a.level][2]]-rank[LEVEL[b.level][2]]);
}
export function hintBox(p,t,d,{kind,x,level},measure=null){
 const a=advice(t,kind,level),tone=LEVEL[level][2],box=el(p,'section',null,'care-section vital-hint is-'+tone),list=el(p,'ol'),own_=kind==='g'?(['very_low','low'].includes(level)?d.help_low:d.help_high):kind==='bp'&&['severe','high'].includes(level)?d.help_bp:'';box.dataset.vitalHint=kind;if(tone==='bad')box.setAttribute('role','alert');
 box.append(el(p,'h2',a.title),el(p,'p',valueText(p,kind,x,d.unit)+' · '+whenRead(p,t,x.at),'vital-was'));if(own_){const mine=el(p,'div',null,'vital-own');mine.append(el(p,'strong',t('Euer eigener Plan','Your Own Plan')),own(el(p,'p',own_)));box.append(mine)}
 for(const s of a.steps)list.append(el(p,'li',s));
 const again=d.again?.[kind],actions=el(p,'div',null,'vital-actions');if(d.phone){const call=el(p,'a',t('Anrufen: ','Call: ')+d.phone,'vital-call');call.href='tel:'+d.phone.replace(/[^\d+]/g,'');actions.append(call)}if(a.urgent&&tone==='bad'){const sos=emergency(p),call=el(p,'a',t('Notruf ','Emergency ')+sos,'vital-call is-sos');call.href='tel:'+sos;actions.append(call)}
 if(measure)actions.append(button(p,t('Noch einmal messen','Measure Again'),measure,'active'));// When it is dangerous the buttons come before the reading.
 if(tone==='bad'&&actions.childElementCount)box.append(actions);if(a.urgent&&tone==='bad')box.append(el(p,'p',a.urgent,'vital-urgent'));box.append(list);if(a.urgent&&tone!=='bad')box.append(el(p,'p',a.urgent,'vital-urgent'));
 if(again)box.append(el(p,'p',t('Erinnerung an die nächste Messung: ','Reminder for the next measurement: ')+again.slice(11),'caption'));if(tone!=='bad'&&actions.childElementCount)box.append(actions);return box;
}

// ---- the plan of today -------------------------------------------------------------------------------------------------------
export function planRow(p,t,d,x,{who=false}={}){
 const n=el(p,'div',null,'care-row vital-step'+(x.done?' is-done':'')),time=el(p,'time',x.time,'care-time'),copy=el(p,'div',null,'care-copy'),name=stepName(t,x),late=!x.done&&x.slot.slice(0,16)<=now(p),measured=['glucose','bp'].includes(x.kind);time.dateTime=x.slot.slice(0,16);
 const title=el(p,'strong',name);if(!measured&&x.text)own(title);copy.append(title);if(measured&&x.text)copy.append(own(el(p,'small',x.text)));if(who)copy.append(own(el(p,'small',d.person_name)));if(x.done)copy.append(el(p,'small',t('Erledigt ','Done ')+x.done.slice(11)+(x.by?' · '+x.by:'')));else if(late)copy.append(el(p,'small',t('Noch offen','Still open'),'care-late'));if(x.untold&&!x.done&&!child(p))copy.append(el(p,'small',t('Erinnerung nicht gesendet · Kein Handy verbunden','Reminder not sent · no phone connected'),'care-late'));n.append(time,copy);
 const b=x.done?measured?null:button(p,t('Rückgängig','Undo'),()=>sendVitals(p,{action:'step_undo',id:d.id,slot:x.slot})):button(p,t('Erledigt','Done'),()=>sendVitals(p,{action:'step_done',id:d.id,slot:x.slot},t('Eingetragen.','Recorded.')));if(b&&!(child(p)&&x.done)){label(b,(x.done?t('Rückgängig','Undo'):t('Erledigt','Done'))+': '+name+', '+x.time);b.dataset.vitalStep=x.slot;n.append(b)}return n;
}

// ---- typing in a value -------------------------------------------------------------------------------------------------------
const readNumber=text=>{const s=String(text||'').trim().replace(',','.');return /^\d{1,3}(\.\d{1,2})?$/.test(s)?Number(s):null};
/** The values of the form as the server wants them, or what is missing. */
export function readValues(t,d,q){
 const g=readNumber(q.g),s=readNumber(q.s),low=readNumber(q.d),pulse=readNumber(q.p),out={};
 if(q.g){const range=d.unit==='mmol'?[1.1,44.4]:[20,800];if(g===null||g<range[0]||g>range[1])return {error:d.unit==='mmol'?t('Bitte einen Blutzucker zwischen 1,1 und 44,4 mmol/l eintragen.','Please enter a blood sugar between 1.1 and 44.4 mmol/l.'):t('Bitte einen Blutzucker zwischen 20 und 800 mg/dl eintragen.','Please enter a blood sugar between 20 and 800 mg/dl.')};out.g=g}
 if(q.s||q.d){if(s===null||low===null||s<50||s>300||low<30||low>200)return {error:t('Bitte beide Werte vom Blutdruck eintragen, zum Beispiel 128 und 82.','Please enter both blood pressure values, for example 128 and 82.')};if(s<=low)return {error:t('Der obere Wert muss höher sein als der untere.','The upper value has to be higher than the lower one.')};out.s=s;out.d=low}
 if(q.p){if(pulse===null||pulse<20||pulse>250)return {error:t('Bitte einen Puls zwischen 20 und 250 eintragen.','Please enter a pulse between 20 and 250.')};out.p=pulse}
 return Object.keys(out).length?{values:out}:{error:t('Bitte einen Wert eintragen.','Please enter a value.')};
}
export function valueFields(p,t,d,q,{kinds=['glucose','bp'],touch=()=>{}}={}){
 const grid=el(p,'div',null,'vital-fields'),input=(key,text,unit,mode,sample)=>{const l=el(p,'label',text),w=el(p,'span',null,'vital-input'),i=el(p,'input');i.type='text';i.inputMode=mode;i.autocomplete='off';i.maxLength=5;i.placeholder=sample;i.value=q[key]||'';i.dataset.vital=key;for(const type of ['input','change'])i.addEventListener(type,e=>{e.stopPropagation();q[key]=i.value;touch()});w.append(i,el(p,'small',unit));l.append(w);grid.append(l)};
 if(d.glucose&&kinds.includes('glucose'))input('g',t('Blutzucker','Blood sugar'),sugarUnit(d.unit),d.unit==='mmol'?'decimal':'numeric',d.unit==='mmol'?t('5,8','5.8'):'104');
 if(d.bp&&kinds.includes('bp')){input('s',t('Oben (systolisch)','Upper (systolic)'),'mmHg','numeric','122');input('d',t('Unten (diastolisch)','Lower (diastolic)'),'mmHg','numeric','78');input('p',t('Puls','Pulse'),'/min','numeric','68')}
 return grid;
}
async function quickSave(p,t,d,q){
 const s=store(p),r=readValues(t,d,q);if(r.error){s.problem={id:d.id,text:r.error};p.render();return false}
 s.problem=null;const x=await sendVitals(p,{action:'add',id:d.id,...r.values,...(q.tag?{tag:q.tag}:{})},t('Eingetragen.','Recorded.'),text=>{s.problem={id:d.id,text}});if(!x)return false;s.quick[d.id]={};p.render();return true;
}
/** One line to enter a value now. Used on the page, on the start page and by children. */
export function quickForm(p,t,d,{more=null}={}){
 const s=store(p),q=s.quick[d.id]??={},form=el(p,'form',null,'vital-quick'),save=el(p,'button',t('Eintragen','Record'),'active');save.type='submit';form.noValidate=true;form.dataset.vitalQuick=d.id;
 form.append(valueFields(p,t,d,q,{touch:()=>{if(s.problem){s.problem=null;form.querySelector('.error')?.remove()}}}));if(s.problem?.id===d.id)form.append(Object.assign(el(p,'p',s.problem.text,'error'),{role:'alert'}));
 const foot=el(p,'div',null,'care-footer');if(more)foot.append(more);foot.append(save);form.append(foot);form.addEventListener('submit',e=>{e.preventDefault();e.stopPropagation();quickSave(p,t,d,q)});return form;
}
export const typing=p=>{const s=stores.get(p);return !!s&&Object.values(s.quick).some(q=>Object.values(q).some(Boolean))};

// ---- start page and children ------------------------------------------------------------------------------------------------
export function nowTiles(p,t,d){
 const box=el(p,'div',null,'vital-tiles');for(const kind of ['g','bp','p']){const x=d.now[kind];if(!x)continue;const n=el(p,'div',null,'vital-tile');n.dataset.vitalNow=kind;n.append(el(p,'small',kindName(t,kind)),el(p,'strong',kind==='g'?sugarNumber(p,x.g,d.unit):kind==='bp'?x.s+'/'+x.d:x.p),el(p,'small',kind==='g'?sugarUnit(d.unit):kind==='bp'?'mmHg':'/min'),levelMark(p,t,x.level),el(p,'small',whenRead(p,t,x.at),'vital-when'));box.append(n)}
 return box;
}
export function vitalsWidget(p,t,size,{metric,empty,button:btn}){
 loadVitals(p,false,()=>typing(p));keepFresh(p,()=>typing(p));const s=store(p),all=s.data?.profiles,go=()=>{if(p.busy||p.activeDialog)return;p.tab='vitals';p.render()};if(!all)return [empty(t('Lädt …','Loading …'))];
 if(!all.length)return [empty(s.data.failed?s.error:t('Noch kein Tagebuch angelegt','No diary set up yet')),btn(t('Einrichten','Set Up'),go)];
 const me=s.data.person,d=all.find(x=>x.person===me)||all[0];if(size==='s'){const kind=d.now.g?'g':d.now.bp?'bp':'',x=d.now[kind];return [x?metric(kind==='g'?sugarNumber(p,x.g,d.unit):x.s+'/'+x.d,kindName(t,kind)):metric('–',d.person_name)]}
 const box=el(p,'div',null,'care-card vital-card');for(const y of all)for(const h of hints(p,y).filter(h=>LEVEL[h.level][2]==='bad')){const b=button(p,'',go,'vital-alert');b.append(own(el(p,'strong',y.person_name)),el(p,'span',advice(t,h.kind,h.level).title));box.append(b)}
 if(all.length>1)box.append(own(el(p,'strong',d.person_name,'vital-who')));const tiles=nowTiles(p,t,d);if(tiles.childElementCount)box.append(tiles);else box.append(el(p,'p',t('Noch kein Wert eingetragen.','No value recorded yet.'),'caption'));
 for(const {y,x} of all.flatMap(y=>y.today.filter(x=>!x.done).map(x=>({y,x}))).sort((a,b)=>a.x.time.localeCompare(b.x.time)).slice(0,size==='m'?2:6))box.append(planRow(p,t,y,x,{who:all.length>1}));
 box.append(...offlineNote(p,s,t));if(size!=='m'&&d.lead!==false)box.append(quickForm(p,t,d));return size==='m'?[box,btn(t('Wert eintragen','Enter a Value'),go)]:[box];
}
/** Children enter their own values. A value far off says one thing first: tell a grown-up now. */
export function vitalsChild(p,t){
 const main=p.shadowRoot?.querySelector('main.child-dashboard');if(!main||!child(p)||!vitalsOn(p)||main.querySelector('.child-vitals'))return;loadVitals(p,false,()=>typing(p));keepFresh(p,()=>typing(p));const all=store(p).data?.profiles||[];
 for(const d of all){
  const box=el(p,'section',null,'child-week-card child-vitals'),bad=hints(p,d)[0];box.append(el(p,'h2',t('Meine Werte','My Values')));
  if(bad){const low=bad.kind==='g'&&['very_low','low'].includes(bad.level),n=el(p,'div',null,'vital-tell');n.setAttribute('role','alert');n.append(el(p,'strong',t('Sag jetzt einem Erwachsenen Bescheid!','Tell a grown-up now!')),el(p,'p',low?t('Dein Zucker ist zu niedrig. Iss sofort Traubenzucker oder trink Saft, so wie ihr es geübt habt.','Your sugar is too low. Eat glucose tablets or drink juice at once, the way you practised.'):bad.kind==='g'?t('Dein Zucker ist zu hoch. Trink Wasser und hol Hilfe.','Your sugar is too high. Drink water and get help.'):t('Setz dich ruhig hin und hol Hilfe.','Sit down quietly and get help.')));box.append(n)}
  const tiles=nowTiles(p,t,d);if(tiles.childElementCount)box.append(tiles);for(const x of d.today)box.append(planRow(p,t,d,x));box.append(quickForm(p,t,d));(main.querySelector('.child-medicine')||main.querySelector('.child-hero')||main.firstElementChild)?.after(box);
 }
}
