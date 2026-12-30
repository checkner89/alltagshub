// Pets: one profile per animal with the duties of today, the heat of a dog, health, food, costs and a card for
// whoever looks after the animal. Everything belongs to the household and is changed through the shared endpoint.
import {el,button} from './wall-widgets.js?v=0.93.0-beta.7';
import {rowMenu} from './menu-ui.js?v=0.93.0-beta.7';
import {displayDate} from './design-system.js?v=0.93.0-beta.7';
import {scopeOf} from './own-page.js?v=0.93.0-beta.7';
import {fuelChart} from './fuel-chart.js?v=0.93.0-beta.7';
import {formatMoney,currencySign,withoutSign} from './money.js?v=0.93.0-beta.7';
import {unitSystem} from './units.js?v=0.93.0-beta.7';
import {uiLanguage,loadDictionary} from './i18n.js?v=0.93.0-beta.7';
import {CARES,DUTIES,DONE,SPECIES,careName,dayCount,dueText,dutyName,dutyRow,label,nowAt,own,petPhoto,petSend,word} from './pets-card.js?v=0.93.0-beta.7';

const records=new WeakMap();
const BLEEDING=[['none','Keine','None'],['light','Leicht','Slight'],['medium','Mittel','Medium'],['strong','Stark','Heavy'],['pale','Heller geworden','Paler now']];
const SIGNS=[['swollen','Vulva geschwollen','Swollen vulva'],['restless','Unruhig','Restless'],['clingy','Anhänglich','Clingy'],['tired','Müde','Tired'],['appetite','Frisst wenig','Eats little'],['accepts','Lässt Rüden zu','Accepts males']];
const COSTS=[['food','Futter','Pet food'],['vet','Tierarzt','Vet'],['insurance','Versicherung','Insurance'],['care','Pflege und Betreuung','Grooming and sitting'],['gear','Zubehör','Accessories'],['other','Sonstiges','Other']];
const EVERY=[['','Einmalig','Once'],['month','Jeden Monat','Every month'],['quarter','Alle drei Monate','Every three months'],['year','Jedes Jahr','Every year']];
const UNITS=[['days','Tage','Days'],['weeks','Wochen','Weeks'],['months','Monate','Months'],['years','Jahre','Years']];
const PHASES={
 pre:['Vor den Stehtagen','Before the fertile days','Oft blutet sie jetzt, und Rüden interessieren sich schon für sie. Im Schnitt dauert das 9 Tage, möglich sind 2 Tage bis 3 Wochen.','She often bleeds now and males are already interested. This takes 9 days on average, 2 days to 3 weeks are possible.'],
 stand:['Stehtage','Fertile Days','Jetzt lässt sie Rüden zu und kann trächtig werden. Die Blutung ist oft heller oder schon vorbei.','She accepts males now and can become pregnant. The bleeding is often paler or already over.'],
 late:['Klingt ab','Fading out','Sie kann noch einige Tage für Rüden interessant sein. Lass sie an der Leine, bis alles vorbei ist.','Males may still be interested for some days. Keep her on the lead until it is over.']
};
const MERCK='https://www.merckvetmanual.com/dog-owners/reproductive-disorders-of-dogs/management-of-reproduction-in-dogs',WOMB='https://vcahospitals.com/know-your-pet/pyometra-in-dogs';
const record=p=>{let r=records.get(p);if(!r)records.set(p,r={scope:scopeOf(p),pet:'',tab:'today',screen:'',form:null,dirty:false,inline:null,all:{},open:new Set()});return r};
const plus=(day,n)=>new Date(Date.parse(day+'T12:00:00Z')+n*864e5).toISOString().slice(0,10),between=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/864e5);
const places=p=>p.getAttribute('lang')==='en'?'en-GB':'de-DE',num=(p,v,d=0)=>new Intl.NumberFormat(places(p),{maximumFractionDigits:d}).format(v);
const texts=(t,list)=>list.map(x=>[x[0],t(x[1],x[2])]);
export const canSeason=x=>x.species==='dog'&&x.sex==='female'&&!x.neutered;
const small=x=>['rodent','bird','fish','reptile'].includes(x.species),us=()=>unitSystem()==='us';
// Grams are stored. Pounds and ounces are only shown and typed.
const unitOf=(tiny)=>us()?tiny?['oz',28.349523125,1]:['lb',453.59237,1]:tiny?['g',1,0]:['kg',1000,2];
const shown=(p,g,tiny)=>{const [u,f,d]=unitOf(tiny);return num(p,g/f,d)+' '+u},typed=(g,tiny)=>{const [,f,d]=unitOf(tiny);return g?String(Number((g/f).toFixed(d))):''};
export function readAmount(text,tiny,before=0){const v=Number(String(text??'').trim().replace(',','.')),[,f]=unitOf(tiny);if(!String(text??'').trim())return 0;if(!Number.isFinite(v)||v<0)return null;return before&&typed(before,tiny)===String(v)?before:Math.round(v*f)}
export function readCents(text){const s=withoutSign(text).replace(',','.');if(!s)return 0;return /^\d{1,6}(\.\d{1,2})?$/.test(s)?Math.round(Number(s)*100):null}
const money=(p,c)=>formatMoney(c/100,places(p));
export function age(t,birthday,today){
 if(!birthday||birthday>today)return '';let m=(+today.slice(0,4)-+birthday.slice(0,4))*12+ +today.slice(5,7)- +birthday.slice(5,7);if(today.slice(8)<birthday.slice(8))m--;
 const years=Math.floor(m/12);return years?t(years===1?'1 Jahr':years+' Jahre',years===1?'1 year':years+' years'):m?t(m===1?'1 Monat':m+' Monate',m===1?'1 month':m+' months'):dayCount(t,between(birthday,today));
}

// ---- small pieces -----------------------------------------------------------------------------------------------
const hint=(p,text)=>el(p,'p',text,'care-hint'),said=(p,text)=>el(p,'p',text,'care-note');
const section=(p,title,...rows)=>{const s=el(p,'section',null,'care-section');if(title)s.append(el(p,'h2',title));s.append(...rows.filter(Boolean));return s};
const foot=(p,...x)=>{const f=el(p,'div',null,'care-footer');f.append(...x.filter(Boolean));return f};
const link=(p,text,href)=>{const a=el(p,'a',text);a.href=href;a.target='_blank';a.rel='noopener noreferrer';return a};
const dial=(p,number)=>link(p,number,'tel:'+number.replace(/[^\d+]/g,''));
// The address opens in the map app of the device. Nothing is sent before someone taps it.
const mapLink=(p,address)=>{const agent=p.ownerDocument.defaultView.navigator.userAgent,q=encodeURIComponent(address.replace(/\s*\n\s*/g,', '));return link(p,address,/iPhone|iPad|Macintosh/.test(agent)?'https://maps.apple.com/?q='+q:/Android/.test(agent)?'geo:0,0?q='+q:'https://www.openstreetmap.org/search?query='+q)};
const icon=(b,name)=>{b.dataset.menuIcon=name;return b};
const row=(p,copy,actions=[])=>{const n=el(p,'div',null,'care-row'),c=el(p,'div',null,'care-copy');c.append(...copy.filter(Boolean));n.append(c);const list=actions.filter(Boolean);if(list.length){const a=el(p,'div',null,'care-actions');a.append(...list);n.append(a)}return n};
const more=(p,t,name,items)=>rowMenu(p,t('Weitere Aktionen: ','More actions: ')+name,items.filter(Boolean));
function show(p,r,screen,form=null){r.screen=screen;r.form=form;r.dirty=false;r.inline=null;r.error='';p.error='';p.render()}
const done=r=>()=>{r.screen='';r.form=null;r.dirty=false;r.inline=null;r.error=''};
/** Fields that write into one draft and never redraw while somebody types. */
function maker(p,t,r,d,{inline=false}={}){
 const touch=()=>{if(!inline)r.dirty=true;if(r.error){r.error='';p.shadowRoot.querySelector('.pets-view .error')?.remove()}};
 const redraw=sel=>{p.render();if(sel)p.shadowRoot.querySelector(sel)?.focus({preventScroll:true})};
 const hold=(n,set,again)=>{for(const type of ['input','change'])n.addEventListener(type,e=>{e.stopPropagation();set();touch();if(again&&type==='change')redraw('[data-pet-field="'+n.dataset.petField+'"]')});return n};
 const field=(text,node,help='')=>{const l=el(p,'label',text);l.append(node);if(help)l.append(el(p,'small',help));return l};
 const input=(key,type='text',attrs={},at=d)=>{const i=el(p,'input');i.type=type;i.dataset.petField=key;Object.assign(i,attrs);if(type!=='file')i.value=at[key]??'';return hold(i,()=>{at[key]=i.value})};
 const area=(key,attrs={},at=d)=>{const i=el(p,'textarea');i.dataset.petField=key;i.rows=3;Object.assign(i,attrs);i.value=at[key]??'';return hold(i,()=>{at[key]=i.value})};
 const select=(key,options,again=false,at=d)=>{const s=el(p,'select');s.dataset.petField=key;for(const [v,n] of options){const o=el(p,'option',n);o.value=v;s.append(o)}s.value=String(at[key]);return hold(s,()=>{at[key]=typeof at[key]==='number'?Number(s.value):s.value},again)};
 const toggle=(key,text,help='',again=false)=>{const l=el(p,'label',null,'checkline setting-switch'),i=el(p,'input');i.type='checkbox';i.setAttribute('role','switch');i.dataset.petField=key;i.checked=!!d[key];hold(i,()=>{d[key]=i.checked},again);l.append(i,el(p,'span',text));return help?[l,el(p,'small',help,'care-hint')]:[l]};
 const chips=(name,options,has,flip,cls='care-chips')=>{const g=el(p,'div',null,cls);g.setAttribute('role','group');g.setAttribute('aria-label',name);for(const [v,n] of options){const b=button(p,'',()=>{flip(v);touch();redraw('[data-pet-chip="'+v+'"]')});if(cls==='cyc-picks'){const mark=el(p,'i');mark.setAttribute('aria-hidden','true');b.append(mark)}b.append(el(p,'span',n));b.dataset.petChip=v;b.setAttribute('aria-pressed',String(!!has(v)));g.append(b)}return g};
 const grid=(...n)=>{const g=el(p,'div',null,'care-fields');g.append(...n.flat().filter(Boolean));return g};
 const part=(title,...n)=>{const s=el(p,'div',null,'care-part');if(title)s.append(el(p,'h3',title));s.append(...n.flat().filter(Boolean));return s};
 return {field,input,area,select,toggle,chips,grid,part,redraw,touch};
}
function wrong(p,r,text){r.error=text;p.render()}
const problem=(p,r)=>r.error?[Object.assign(el(p,'p',r.error,'error'),{role:'alert'})]:[];
function editor(p,t,r,title,save,{name=t('Speichern','Save'),remove=null}={}){
 const box=el(p,'section',null,'care-editor'),actions=foot(p,button(p,t('Abbrechen','Cancel'),()=>back(p,t,r)),button(p,name,save,'active'),remove);
 box.append(el(p,'h2',title));return {box,end:view=>{box.append(...problem(p,r),actions);view.append(box)}};
}
async function back(p,t,r){if(r.dirty&&!await p.confirmDialog(t('Ungespeicherte Änderungen verwerfen?','Discard unsaved changes?')))return;show(p,r,'')}

// ---- today ----------------------------------------------------------------------------------------------------------
const LOGS=[...DUTIES,['note','Notiz','Note']];
function logForm(p,t,r,pet){
 const d=r.inline,m=maker(p,t,r,d,{inline:true}),box=el(p,'form',null,'care-given pet-form'),people=(p.data.people||[]).map(x=>[x.id,x.name]);
 box.append(m.chips(t('Was?','What?'),texts(t,LOGS.filter(x=>x[0]!=='walk'||pet.species==='dog'||pet.species==='horse')),v=>d.what===v,v=>{d.what=v}),
  m.grid(m.field(t('Datum','Date'),m.input('date','date',{max:p.data.today,min:plus(p.data.today,-31),required:true})),m.field(t('Uhrzeit','Time'),m.input('time','time',{required:true})),m.field(t('Wer?','Who?'),m.select('person',[['me',t('Ich','Me')],...people,['',t('Offen lassen','Leave open')]]))),
  m.grid(m.field(d.what==='note'?t('Notiz','Note'):t('Notiz (optional)','Note (optional)'),m.input('note','text',{maxLength:500}))),...problem(p,r));
 const ok=el(p,'button',t('Eintragen','Record'),'active');ok.type='submit';box.append(foot(p,ok,button(p,t('Abbrechen','Cancel'),()=>{r.inline=null;r.error='';p.render()})));
 box.addEventListener('submit',e=>{e.preventDefault();e.stopPropagation();if(d.what==='note'&&!d.note.trim()){wrong(p,r,t('Bitte eine Notiz eintragen.','Please enter a note.'));return}
  petSend(p,t,{action:'pet_log',id:pet.id,kind:d.what,date:d.date,time:d.time,note:d.note.trim(),...(d.person==='me'?{}:{person:d.person})},{notice:t('Eingetragen.','Recorded.'),after:()=>{r.inline=null}})});
 return box;
}
function foodBox(p,t,r,pet){
 const box=section(p,t('Futtervorrat','Food Stock')),shop=p.data.preferences?.shopping_enabled!==false;
 for(const x of pet.foods){
  const line=row(p,[own(el(p,'strong',x.name)),x.left===null?el(p,'small',t('Trage Vorrat und Menge am Tag ein, dann zählt Alltagshub mit.','Enter the stock and the daily amount, then Alltagshub keeps count.')):el(p,'small',t('Reicht noch: ','Lasts for: ')+dayCount(t,x.left)+' · '+t('bis ','until ')+displayDate(x.ends),x.low?'care-late':''),x.per_day?el(p,'small',t('Am Tag: ','Per day: ')+shown(p,x.per_day,true)):null,x.listed?el(p,'small',t('Steht auf der Einkaufsliste.','It is on the shopping list.')):null],
   [button(p,t('Neue Packung','New Pack'),()=>{r.inline={kind:'refill',food:x.id,grams:typed(x.pack,false),cents:''};r.error='';p.render();p.shadowRoot.querySelector('[data-pet-field=grams]')?.focus({preventScroll:true})}),
    more(p,t,x.name,[shop&&!x.listed&&icon(button(p,t('Auf die Einkaufsliste','Add to Shopping List'),()=>petSend(p,t,{action:'pet_food_shop',id:pet.id,food_id:x.id},{notice:t('Steht auf der Einkaufsliste.','It is on the shopping list.')})),'add'),icon(button(p,t('Bearbeiten','Edit'),()=>foodEdit(p,r,x)),'edit'),
     icon(button(p,t('Löschen','Delete'),async()=>{if(await p.confirmDialog(t('Dieses Futter löschen?','Delete this food?')+'\n'+x.name))petSend(p,t,{action:'pet_food_delete',id:pet.id,food_id:x.id},{notice:t('Gelöscht.','Deleted.')})},'danger'),'delete')])]);
  if(r.inline?.kind==='refill'&&r.inline.food===x.id){
   const d=r.inline,m=maker(p,t,r,d,{inline:true}),form=el(p,'form',null,'care-given pet-form'),ok=el(p,'button',t('Auffüllen','Add'),'active');ok.type='submit';
   form.append(m.grid(m.field(t('Menge','Amount')+' ('+unitOf(false)[0]+')',m.input('grams','text',{inputMode:'decimal',required:true})),m.field(t('Preis (optional)','Price (optional)'),m.input('cents','text',{inputMode:'decimal'}),t('Zählt bei den Kosten mit.','Counts towards the costs.'))),...problem(p,r),foot(p,ok,button(p,t('Abbrechen','Cancel'),()=>{r.inline=null;r.error='';p.render()})));
   form.addEventListener('submit',e=>{e.preventDefault();e.stopPropagation();const grams=readAmount(d.grams,false,x.pack),cents=readCents(d.cents);if(!grams||cents===null){wrong(p,r,t('Bitte prüfe Menge und Preis.','Please check amount and price.'));return}petSend(p,t,{action:'pet_food_refill',id:pet.id,food_id:x.id,grams,...(cents?{cents}:{})},{notice:t('Vorrat aufgefüllt.','Stock updated.'),after:()=>{r.inline=null}})});line.append(form);
  }
  box.append(line);
 }
 if(!pet.foods.length)box.append(el(p,'p',t('Sag Alltagshub, wie viel da ist und was am Tag gefressen wird. Dann seht ihr, wie lange es reicht.','Tell Alltagshub how much there is and what is eaten per day. Then you see how long it lasts.'),'caption'));
 box.append(foot(p,Object.assign(button(p,t('+ Futter','+ Pet Food'),()=>foodEdit(p,r)),{disabled:pet.foods.length>=6})));return box;
}
const foodEdit=(p,r,x=null)=>show(p,r,'food',{id:x?.id||'',name:x?.name||'',per_day:typed(x?.per_day,true),pack:typed(x?.pack,false),stock:'',warn:x?.warn||7,auto:x?.auto||false,old:x});
function foodForm(p,t,r,pet,view){
 const d=r.form,m=maker(p,t,r,d),big=unitOf(false)[0],tiny=unitOf(true)[0];
 const e=editor(p,t,r,d.id?t('Futter bearbeiten','Edit Food'):t('Futter anlegen','Add Food'),()=>{
  const per_day=readAmount(d.per_day,true,d.old?.per_day),pack=readAmount(d.pack,false,d.old?.pack),stock=d.stock.trim()?readAmount(d.stock,false):undefined;
  if(!d.name.trim()){wrong(p,r,t('Bitte einen Namen eintragen.','Please enter a name.'));return}if(per_day===null||pack===null||stock===null){wrong(p,r,t('Bitte prüfe die Mengen.','Please check the amounts.'));return}
  petSend(p,t,{action:'pet_food_save',id:pet.id,...(d.id?{food_id:d.id}:{}),food:{name:d.name.trim(),per_day,pack,warn:d.warn,auto:d.auto},...(stock===undefined?{}:{stock})},{notice:t('Gespeichert.','Saved.'),after:done(r)});
 });
 e.box.append(m.part('',m.grid(m.field(t('Name','Name'),m.input('name','text',{maxLength:80,placeholder:t('z. B. Trockenfutter','e.g. dry food')})),m.field(t('Verbrauch am Tag','Eaten per day')+' ('+tiny+')',m.input('per_day','text',{inputMode:'decimal'})),m.field(t('Packung','Pack')+' ('+big+')',m.input('pack','text',{inputMode:'decimal'})),m.field(t('Jetzt da','There now')+' ('+big+')',m.input('stock','text',{inputMode:'decimal'}),d.id?t('Leer lassen, wenn sich nichts geändert hat.','Leave empty if nothing changed.'):''))),
  m.part(t('Wenn es knapp wird','When It Runs Low'),m.grid(m.field(t('Bescheid geben, wenn es noch reicht für','Tell us when it lasts for'),m.select('warn',[3,5,7,10,14,21].concat([3,5,7,10,14,21].includes(d.warn)?[]:[d.warn]).sort((a,b)=>a-b).map(n=>[n,dayCount(t,n)])))),p.data.preferences?.shopping_enabled!==false?m.toggle('auto',t('Dann auf die Einkaufsliste setzen','Then put it on the shopping list')):[]));
 e.end(view);
}
function todayView(p,t,r,pet,view){
 const open=pet.today.filter(x=>!x.at),box=section(p,'');box.setAttribute('aria-label',t('Heute','Today'));
 if(pet.heat?.now)view.append(heatLine(p,t,r,pet));
 if(!pet.today.length)box.append(el(p,'p',t('Lege feste Zeiten für Futter und Gassi an. Wer es erledigt, hakt es ab, und alle sehen es.','Set fixed times for food and walks. Whoever does it ticks it off and everybody sees it.'),'caption'));
 else if(!open.length)box.append(el(p,'p',t('Heute ist alles erledigt.','Everything is done for today.'),'caption'));
 for(const x of [...open,...pet.today.filter(x=>x.at)])box.append(dutyRow(p,t,pet,x));
 const start=what=>{r.inline={kind:'log',what,date:p.data.today,time:nowAt(p),person:'me',note:''};r.error='';p.render();p.shadowRoot.querySelector('[data-pet-field=time]')?.focus({preventScroll:true})};
 if(r.inline?.kind==='log')box.append(logForm(p,t,r,pet));
 else box.append(foot(p,Object.assign(button(p,t('+ Eintrag','+ Entry'),()=>start('food')),{title:t('Außer der Reihe oder nachträglich','In between or afterwards')}),button(p,pet.today.length?t('Feste Zeiten ändern','Change Fixed Times'):t('Feste Zeiten anlegen','Set Fixed Times'),()=>planEdit(p,r,pet),pet.today.length?'':'active')));
 const side=el(p,'div',null,'cyc-column'),main=el(p,'div',null,'cyc-column'),cols=el(p,'div',null,'cyc-columns');main.append(box);
 const log=section(p,t('Verlauf','History')),rows=pet.log.slice(0,r.all.log?80:8);
 for(const x of rows){const title=x.kind==='note'?t('Notiz','Note'):x.slot&&pet.plan.find(y=>y.id===x.slot)?.title||word(t,DUTIES,x.kind),strong=el(p,'strong',title);if(x.slot&&pet.plan.find(y=>y.id===x.slot)?.title)own(strong);
  log.append(row(p,[strong,el(p,'small',(x.at.slice(0,10)===p.data.today?t('Heute','Today'):displayDate(x.at.slice(0,10)))+' · '+x.at.slice(11,16)+(x.by?' · '+x.by:'')),x.note?own(el(p,'small',x.note)):null],[more(p,t,title+' '+x.at.slice(11,16),[icon(button(p,t('Eintrag löschen','Delete Entry'),()=>petSend(p,t,{action:'pet_log_delete',id:pet.id,entry:x.id},{notice:t('Gelöscht.','Deleted.')}),'danger'),'delete')])]))}
 if(!rows.length)log.append(el(p,'p',t('Noch keine Einträge.','No entries yet.'),'caption'));if(pet.log.length>8)log.append(foot(p,toggleAll(p,t,r,'log')));
 side.append(foodBox(p,t,r,pet));main.append(log);cols.append(main,side);view.append(cols);
}
const toggleAll=(p,t,r,key)=>button(p,r.all[key]?t('Weniger anzeigen','Show Less'):t('Alle anzeigen','Show All'),()=>{r.all[key]=!r.all[key];p.render()});

// ---- fixed times ------------------------------------------------------------------------------------------------------
const planEdit=(p,r,pet)=>show(p,r,'plan',{plan:pet.plan.length?structuredClone(pet.plan):[{kind:'food',time:'07:30',title:'',amount:'',until:''},{kind:'food',time:'18:00',title:'',amount:'',until:''}]});
function planForm(p,t,r,pet,view){
 const d=r.form,m=maker(p,t,r,d),e=editor(p,t,r,t('Feste Zeiten','Fixed Times'),()=>{if(d.plan.some(x=>!x.time)){wrong(p,r,t('Bitte überall eine Uhrzeit eintragen.','Please enter a time everywhere.'));return}petSend(p,t,{action:'pet_plan',id:pet.id,plan:d.plan},{notice:t('Gespeichert.','Saved.'),after:done(r)})});
 e.box.append(hint(p,t('Jeden Tag gleich. Tabletten, die nur ein paar Tage dauern, bekommen einen letzten Tag.','The same every day. Pills that are only for some days get a last day.')));
 d.plan.forEach((x,i)=>{
  const line=el(p,'div',null,'pet-plan'),del=label(button(p,'×',()=>{d.plan.splice(i,1);r.dirty=true;p.render()},'care-remove'),t('Zeit entfernen: ','Remove time: ')+x.time),kinds=texts(t,DUTIES.filter(y=>y[0]!=='walk'||['dog','horse'].includes(pet.species)||x.kind==='walk'));
  const tag=n=>{n.dataset.petField+=i;return n};
  line.append(m.grid(m.field(t('Was?','What?'),tag(m.select('kind',kinds,true,x))),m.field(t('Uhrzeit','Time'),tag(m.input('time','time',{required:true},x))),x.kind==='food'||x.kind==='medicine'?m.field(t('Menge (optional)','Amount (optional)'),tag(m.input('amount','text',{maxLength:60,placeholder:x.kind==='food'?'120 g':t('z. B. 1 Tablette','e.g. 1 pill')},x))):null,m.field(t('Bezeichnung (optional)','Name (optional)'),tag(m.input('title','text',{maxLength:60},x))),x.kind==='medicine'||x.until?m.field(t('Letzter Tag (optional)','Last day (optional)'),tag(m.input('until','date',{},x))):null),del);e.box.append(line);
 });
 if(d.plan.length<16)e.box.append(foot(p,button(p,t('+ Uhrzeit','+ Time'),()=>{d.plan.push({kind:d.plan.at(-1)?.kind||'food',time:'12:00',title:'',amount:'',until:''});r.dirty=true;p.render()})));e.end(view);
}

// ---- heat ----------------------------------------------------------------------------------------------------------------
function heatLine(p,t,r,pet){const n=el(p,'section',null,'pet-leash');n.append(petPhoto(p,pet),el(p,'span',null,'pet-leash-text'),button(p,t('Ansehen','Have a Look'),()=>{r.tab='heat';p.render()}));n.children[1].append(el(p,'strong',t('Läufig, Tag ','In heat, day ')+pet.heat.now.day),el(p,'span',t('Bitte an der Leine lassen.','Please keep on the lead.')));return n}
function heatRing(p,t,h,start,today){
 const n=h.now,total=Math.max(between(start,n.end)+1,n.day),R=52,all=2*Math.PI*R,f=x=>x.toFixed(2),box=el(p,'div',null,'cyc-ring');
 const arc=(from,to,cls,r=R)=>{const c=2*Math.PI*r,gap=2.5*r/R,a=(from-1)/total*c+gap/2,b=Math.max(1,(to-from+1)/total*c-gap);return '<circle class="'+cls+'" cx="64" cy="64" r="'+r+'" stroke-dasharray="'+f(b)+' '+f(c-b)+'" stroke-dashoffset="'+f(-a)+'"/>'};
 let inner='<circle class="cyc-ring-track" cx="64" cy="64" r="'+R+'"/>'+arc(1,n.day,'cyc-ring-period');const a=between(start,n.stand_from)+1,b=Math.min(total,between(start,n.stand_until)+1);if(b>=a)inner+=arc(a,b,'cyc-ring-fertile',42);
 const turn=(n.day-.5)/total*2*Math.PI;inner+='<circle class="cyc-ring-today" cx="'+f(64+R*Math.cos(turn))+'" cy="'+f(64+R*Math.sin(turn))+'" r="8"/>';
 box.setAttribute('role','img');box.setAttribute('aria-label',t('Tag '+n.day+' von ungefähr '+total,'Day '+n.day+' of about '+total));const pic=el(p,'div',null,'cyc-ring-pic');pic.innerHTML='<svg viewBox="0 0 128 128" aria-hidden="true"><g transform="rotate(-90 64 64)" fill="none">'+inner+'</g></svg>';
 const mid=el(p,'div',null,'cyc-ring-text');mid.append(el(p,'strong',t('Tag ','Day ')+n.day,'cyc-big'),el(p,'small',t('von etwa ','of about ')+total));box.append(pic,mid);return box;
}
/** "Today", "Yesterday" or another day, without a calendar in the way. */
function askDay(p,t,r,key,title,min,run){
 const box=el(p,'div',null,'cyc-ask'),line=el(p,'div',null,'cyc-answers'),d=r.inline;box.append(el(p,'h3',title));
 const other=button(p,t('Anderer Tag','Another Day'),()=>{d.day=d.day?'':plus(p.data.today,-2);p.render()});other.setAttribute('aria-expanded',String(!!d.day));
 line.append(button(p,t('Heute','Today'),()=>run(p.data.today),'active'),...(!min||plus(p.data.today,-1)>=min?[button(p,t('Gestern','Yesterday'),()=>run(plus(p.data.today,-1)))]:[]),other);box.append(line);
 if(d.day){const m=maker(p,t,r,d,{inline:true}),form=el(p,'form',null,'care-given pet-form'),ok=el(p,'button',t('Eintragen','Record'),'active');ok.type='submit';form.append(m.grid(m.field(t('Datum','Date'),m.input('day','date',{max:p.data.today,min:min||'1980-01-01',required:true}))),foot(p,ok));form.addEventListener('submit',e=>{e.preventDefault();e.stopPropagation();if(d.day)run(d.day)});box.append(form)}
 box.append(button(p,t('Abbrechen','Cancel'),()=>{r.inline=null;p.render()},'cyc-quiet'));return box;
}
function heatNow(p,t,r,pet){
 const h=pet.heat,n=h.now,heat=pet.heats.find(x=>x.id===n.id),[de,en,dt,et]=PHASES[n.phase],box=section(p,t('Läufigkeit','Heat Cycle')),status=el(p,'div',null,'cyc-status'),text=el(p,'div',null,'cyc-status-text');box.classList.add('pet-heat');
 text.append(el(p,'p',t(de,en),'cyc-phase'),el(p,'p',t(dt,et)));status.append(heatRing(p,t,h,heat.start,p.data.today),text);box.append(status);
 const facts=el(p,'dl',null,'cyc-facts'),fact=(a,b)=>{const d=el(p,'div');d.append(el(p,'dt',a),el(p,'dd',b));facts.append(d)};fact(t('Begonnen','Started'),displayDate(heat.start));fact(n.seen?t('Stehtage nach eurem Eintrag','Fertile days by your entry'):t('Stehtage ungefähr','Fertile days, roughly'),displayDate(n.stand_from)+t(' bis ',' to ')+displayDate(n.stand_until));fact(t('Vorbei ungefähr','Over, roughly'),displayDate(n.end));box.append(facts);
 if(r.inline?.kind==='heat_end')box.append(askDay(p,t,r,'end',t('Welcher Tag war der letzte?','Which day was the last one?'),heat.start,end=>petSend(p,t,{action:'pet_heat_end',id:pet.id,heat_id:n.id,end},{notice:t('Eingetragen. Der Hinweis zur Leine ist weg.','Recorded. The note about the lead is gone.'),after:()=>{r.inline=null}})));
 else{const ask=el(p,'div',null,'cyc-ask');if(n.ask)ask.append(el(p,'h3',t('Ist die Läufigkeit vorbei?','Is the heat over?')));ask.append(button(p,t('Läufigkeit ist vorbei','The heat is over'),()=>{r.inline={kind:'heat_end',day:''};p.render()},n.ask?'active':''));box.append(ask)}
 return box;
}
function heatDay(p,t,r,pet){
 const heat=pet.heats.find(x=>x.id===pet.heat.now.id),today=p.data.today;let d=r.note;if(!d||d.heat!==heat.id||d.pet!==pet.id){const date=d?.heat===heat.id?d.date:today,old=heat.notes.find(x=>x.date===date);d=r.note={pet:pet.id,heat:heat.id,date,bleeding:old?.bleeding||'',signs:[...(old?.signs||[])],note:old?.note||'',dirty:false}}
 const m=maker(p,t,r,d,{inline:true}),box=section(p,''),head=el(p,'div',null,'cyc-day-head'),mid=el(p,'div'),name=d.date===today?t('Heute','Today'):d.date===plus(today,-1)?t('Gestern','Yesterday'):'';box.classList.add('cyc-entry');
 const move=async n=>{if(d.dirty&&!await saveNote(p,t,r,pet,true))return;r.note={heat:heat.id,date:plus(d.date,n)};p.render()},prev=label(button(p,'‹',()=>move(-1),'cyc-step'),t('Einen Tag zurück','One Day Back')),next=label(button(p,'›',()=>move(1),'cyc-step'),t('Einen Tag weiter','One Day Forward'));prev.disabled=d.date<=heat.start;next.disabled=d.date>=today;
 mid.append(el(p,'h2',name||displayDate(d.date)),name?el(p,'small',displayDate(d.date)):'');head.append(prev,mid,next);box.append(head,hint(p,t('Trag ein, was dir auffällt. Nichts davon ist Pflicht.','Note what you see. Nothing here is required.')));
 const write=n=>{for(const type of ['input','change'])n.addEventListener(type,()=>{d.dirty=true;save.disabled=false});return n},save=button(p,t('Speichern','Save'),()=>saveNote(p,t,r,pet),'active');save.disabled=!d.dirty;
 box.append(m.part(t('Blutung','Bleeding'),m.chips(t('Blutung','Bleeding'),texts(t,BLEEDING),v=>d.bleeding===v,v=>{d.bleeding=d.bleeding===v?'':v;d.dirty=true},'care-chips pet-level')),m.part(t('Anzeichen','Signs'),m.chips(t('Anzeichen','Signs'),texts(t,SIGNS),v=>d.signs.includes(v),v=>{d.signs=d.signs.includes(v)?d.signs.filter(x=>x!==v):[...d.signs,v];d.dirty=true},'cyc-picks'),d.signs.includes('accepts')?hint(p,t('Damit rechnet Alltagshub die Stehtage ab dem ersten Tag, an dem das eingetragen ist.','Alltagshub now counts the fertile days from the first day this is noted.')):null),m.part('',m.grid(m.field(t('Notiz (optional)','Note (optional)'),write(m.input('note','text',{maxLength:500}))))),...problem(p,r),foot(p,save));return box;
}
const saveNote=(p,t,r,pet,quiet=false)=>{const d=r.note;return petSend(p,t,{action:'pet_heat_note',id:pet.id,heat_id:d.heat,date:d.date,bleeding:d.bleeding,signs:d.signs,note:d.note.trim()},{notice:quiet?'':t('Gespeichert.','Saved.'),after:()=>{d.dirty=false}})};
function noteLines(p,t,heat){const box=el(p,'div',null,'care-log pet-notes');for(const x of [...heat.notes].reverse()){const line=el(p,'small',displayDate(x.date));for(const s of [x.bleeding&&t('Blutung: ','Bleeding: ')+word(t,BLEEDING,x.bleeding),...x.signs.map(s=>word(t,SIGNS,s))].filter(Boolean))line.append(' · ',el(p,'span',s));if(x.note)line.append(' · ',own(el(p,'span',x.note)));box.append(line)}return box}
function heatView(p,t,r,pet,view){
 const h=pet.heat,cols=el(p,'div',null,'cyc-columns'),main=el(p,'div',null,'cyc-column'),side=el(p,'div',null,'cyc-column');cols.append(main,side);view.append(cols);
 if(h.now)main.append(heatNow(p,t,r,pet),heatDay(p,t,r,pet));
 else{
  const box=section(p,t('Läufigkeit','Heat Cycle')),next=h.next;box.classList.add('pet-heat');
  if(next){const n=el(p,'div',null,'cyc-next');n.append(el(p,'p',next.days<0?t('Sie kann jederzeit beginnen.','It may start any day.'):t('Nächste Läufigkeit ungefähr ','Next heat around ')+displayDate(next.date)),el(p,'small',t('Möglich: ','Possible: ')+displayDate(next.from)+t(' bis ',' to ')+displayDate(next.until)));
   n.append(el(p,'small',next.own?t('Geschätzt aus euren letzten Einträgen. Abstand: ','Estimated from your last entries. Gap: ')+dayCount(t,h.gap):t('Noch grob, nach dem Abstand im Profil. Mit der zweiten Läufigkeit rechnet Alltagshub mit euren eigenen Tagen.','Still rough, from the gap in the profile. From the second heat on Alltagshub uses your own days.')));box.append(n)}
  else box.append(el(p,'p',t('Trage den ersten Tag ein. Dann zählt Alltagshub mit und erinnert alle daran, sie an der Leine zu lassen.','Enter the first day. Then Alltagshub keeps count and reminds everybody to keep her on the lead.'),'caption'));
  if(r.inline?.kind==='heat_start')box.append(askDay(p,t,r,'start',t('Seit wann ist sie läufig?','When did the heat start?'),'',start=>petSend(p,t,{action:'pet_heat_start',id:pet.id,start},{notice:t('Eingetragen. Alle sehen jetzt den Hinweis zur Leine.','Recorded. Everybody now sees the note about the lead.'),after:()=>{r.inline=null}})));
  else{const a=el(p,'div',null,'cyc-ask');a.append(button(p,t('Läufigkeit hat begonnen','The heat has started'),()=>{r.inline={kind:'heat_start',day:''};p.render()},'active'));box.append(a)}
  main.append(box);
 }
 if(h.after){const box=section(p,t('Nach der Läufigkeit','After the Heat'));box.append(el(p,'p',h.after.active?t('Jetzt gut beobachten: In diesen Wochen kann sich die Gebärmutter entzünden. Das ist ein Notfall.','Keep a close eye on her now: the womb can become infected in these weeks. That is an emergency.'):t('Einige Wochen danach kann sich die Gebärmutter entzünden. Alltagshub erinnert dich rechtzeitig daran.','Some weeks later the womb can become infected. Alltagshub reminds you in time.')),el(p,'p',t('Trinkt sie viel, frisst schlecht, ist schlapp, erbricht oder hat Ausfluss, dann ruf gleich in der Tierarztpraxis an.','If she drinks a lot, eats badly, is weak, vomits or has discharge, call the vet right away.')),el(p,'p',t('Besonders aufmerksam sein: ','Pay special attention: ')+displayDate(h.after.from)+t(' bis ',' to ')+displayDate(h.after.until),'care-hint'));
  const call=pet.card.vet_phone?own(dial(p,pet.card.vet_phone)):null;if(call)box.append(row(p,[el(p,'strong',t('Tierarztpraxis','Vet')),call]));box.append(foot(p,button(p,t('Alles gut','All is well'),()=>petSend(p,t,{action:'pet_heat_ok',id:pet.id,heat_id:h.after.id},{notice:t('Gut. Der Hinweis ist weg.','Good. The note is gone.')})),link(p,t('Mehr dazu (englisch)','Read More'),WOMB)));(h.now?side:main).append(box)}
 const past=section(p,t('Bisherige Läufigkeiten','Earlier Heats')),heats=[...pet.heats].reverse();
 for(const x of heats){const name=displayDate(x.start)+(x.end?t(' bis ',' to ')+displayDate(x.end):''),line=row(p,[el(p,'strong',name),el(p,'small',x.end?t('Dauer: ','Length: ')+dayCount(t,between(x.start,x.end)+1):t('Läuft gerade','Going on now'))],[more(p,t,name,[icon(button(p,t('Tage ändern','Change the Days'),()=>{r.inline={kind:'heat_edit',id:x.id,start:x.start,end:x.end};p.render()}),'edit'),icon(button(p,t('Löschen','Delete'),async()=>{if(await p.confirmDialog(t('Diese Läufigkeit mit allen Notizen löschen?','Delete this heat with all its notes?')+'\n'+name))petSend(p,t,{action:'pet_heat_delete',id:pet.id,heat_id:x.id},{notice:t('Gelöscht.','Deleted.')})},'danger'),'delete')])]);
  if(r.inline?.kind==='heat_edit'&&r.inline.id===x.id)line.append(heatDates(p,t,r,pet,x));if(x.notes.length){const fold=el(p,'details',null,'care-more pet-fold');fold.open=r.open.has(x.id);fold.addEventListener('toggle',()=>{if(fold.isConnected)fold.open?r.open.add(x.id):r.open.delete(x.id)});fold.append(el(p,'summary',t('Notizen: ','Notes: ')+x.notes.length),noteLines(p,t,x));line.append(fold)}past.append(line)}
 if(!heats.length)past.append(el(p,'p',t('Noch keine eingetragen. Mit früheren Daten wird die Schätzung schneller genau.','None yet. Earlier dates make the estimate better sooner.'),'caption'));
 past.append(r.inline?.kind==='heat_past'?heatDates(p,t,r,pet):foot(p,button(p,t('+ Frühere eintragen','+ Add an Earlier One'),()=>{r.inline={kind:'heat_past',start:'',end:''};p.render()})));side.append(past);
 const how=section(p,''),why=el(p,'details',null,'care-more');how.classList.add('pet-how');why.append(el(p,'summary',t('Wie rechnet Alltagshub?','How does Alltagshub calculate?')),hint(p,t('Bis zu euren eigenen Daten gelten Durchschnittswerte aus dem Merck-Handbuch für Tierhalter: etwa 9 Tage bis zu den Stehtagen, etwa 9 Stehtage, alle 7 Monate, möglich sind 4 bis 13. Große Hündinnen sind oft seltener läufig.','Until there is data of your own, averages from the Merck manual for pet owners apply: about 9 days before the fertile days, about 9 fertile days, every 7 months, 4 to 13 are possible. Large dogs are often in heat less often.')),link(p,t('Zum Merck-Handbuch (englisch)','To the Merck Manual'),MERCK));how.append(why);side.append(how);
 view.append(said(p,t('Alles hier ist eine Schätzung und ersetzt keinen tierärztlichen Rat. Sie taugt nicht dazu, eine Trächtigkeit zu verhindern.','Everything here is an estimate and does not replace veterinary advice. It is not suitable for preventing a pregnancy.')));
}
function heatDates(p,t,r,pet,x=null){
 const d=r.inline,m=maker(p,t,r,d,{inline:true}),form=el(p,'form',null,'care-given pet-form'),ok=el(p,'button',t('Speichern','Save'),'active');ok.type='submit';
 form.append(m.grid(m.field(t('Erster Tag','First day'),m.input('start','date',{max:p.data.today,required:true})),m.field(t('Letzter Tag','Last day'),m.input('end','date',{max:p.data.today,required:!x||!!x.end}))),...problem(p,r),foot(p,ok,button(p,t('Abbrechen','Cancel'),()=>{r.inline=null;r.error='';p.render()})));
 form.addEventListener('submit',e=>{e.preventDefault();e.stopPropagation();if(d.end&&d.end<d.start){wrong(p,r,t('Der letzte Tag liegt vor dem ersten.','The last day is before the first one.'));return}petSend(p,t,x?{action:'pet_heat_edit',id:pet.id,heat_id:x.id,start:d.start,end:d.end}:{action:'pet_heat_start',id:pet.id,start:d.start,end:d.end},{notice:t('Gespeichert.','Saved.'),after:()=>{r.inline=null}})});return form;
}

// ---- health ----------------------------------------------------------------------------------------------------------------
const careEdit=(p,r,x=null,kind='vaccination')=>show(p,r,'care',{id:x?.id||'',kind:x?.kind||kind,title:x?.title||'',every:x?String(x.every||''):'',unit:x?.unit||'months',next:x?.next||'',time:x?.time||'',ahead:x?.ahead??7,note:x?.note||'',repeat:!!x?.every});
const rhythm=(t,x)=>{if(!x.every)return '';if(x.every===1)return {days:t('Jeden Tag','Every day'),weeks:t('Jede Woche','Every week'),months:t('Jeden Monat','Every month'),years:t('Jedes Jahr','Every year')}[x.unit];return t('Alle '+x.every+' '+word((a,b)=>a,UNITS,x.unit),'Every '+x.every+' '+word((a,b)=>b,UNITS,x.unit).toLowerCase())};
function careForm(p,t,r,pet,view){
 const d=r.form,m=maker(p,t,r,d),e=editor(p,t,r,d.id?t('Termin bearbeiten','Edit Appointment'):t('Termin anlegen','Add Appointment'),()=>{
  const every=d.repeat?Number(d.every):0;if(d.repeat&&(!Number.isInteger(every)||every<1||every>365)){wrong(p,r,t('Bitte trage den Abstand als ganze Zahl ein.','Please enter the interval as a whole number.'));return}
  petSend(p,t,{action:'pet_care_save',id:pet.id,...(d.id?{care_id:d.id}:{}),care:{kind:d.kind,title:d.title.trim(),every,unit:d.unit,next:d.next,time:d.time,ahead:d.ahead,note:d.note.trim()}},{notice:t('Gespeichert.','Saved.'),after:done(r)})});
 e.box.append(m.part('',m.grid(m.field(t('Was?','What?'),m.select('kind',texts(t,CARES),true)),m.field(t('Bezeichnung (optional)','Name (optional)'),m.input('title','text',{maxLength:80,placeholder:d.kind==='vaccination'?t('z. B. Tollwut','e.g. rabies'):''})),m.field(t('Nächster Termin','Next date'),m.input('next','date')),m.field(t('Uhrzeit (optional)','Time (optional)'),m.input('time','time')))),
  m.part('',m.toggle('repeat',t('Wiederholt sich','Repeats'),'',true),d.repeat?m.grid(m.field(t('Abstand','Interval'),m.input('every','number',{min:'1',max:'365',inputMode:'numeric'})),m.field(t('Einheit','Unit'),m.select('unit',texts(t,UNITS)))):[],d.repeat?hint(p,t('Welcher Abstand passt, sagt euch die Tierarztpraxis. Nach „Erledigt“ rechnet Alltagshub den nächsten Termin aus.','Your vet knows the right interval. After "Done" Alltagshub works out the next date.')):null),
  m.part('',m.grid(m.field(t('Vorher erinnern','Remind before'),m.select('ahead',[[0,t('Nur am Tag selbst','Only on the day')],[1,t('1 Tag vorher','1 day before')],[3,t('3 Tage vorher','3 days before')],[7,t('1 Woche vorher','1 week before')],[14,t('2 Wochen vorher','2 weeks before')],[30,t('30 Tage vorher','30 days before')]])),m.field(t('Notiz (optional)','Note (optional)'),m.input('note','text',{maxLength:500})))));e.end(view);
}
function careRow(p,t,r,pet,x){
 const name=careName(t,x),title=el(p,'strong',name),last=x.history.at(-1);if(x.title)own(title);
 const line=row(p,[title,x.next||!last?el(p,'small',dueText(t,x),x.state==='overdue'||x.state==='soon'?'care-late':''):null,rhythm(t,x)?el(p,'small',rhythm(t,x)):null,last?el(p,'small',t('Zuletzt ','Last ')+displayDate(last.date)+(last.by?' · '+last.by:'')):null,x.note?own(el(p,'small',x.note)):null],
  [label(button(p,t('Erledigt','Done'),()=>{r.inline={kind:'care',id:x.id,date:p.data.today,note:'',cents:''};r.error='';p.render()},x.state==='overdue'||x.state==='soon'?'active':''),t('Erledigt: ','Done: ')+name),more(p,t,name,[icon(button(p,t('Bearbeiten','Edit'),()=>careEdit(p,r,x)),'edit'),last&&icon(button(p,t('Verlauf','History'),()=>{r.inline=r.inline?.kind==='care_log'&&r.inline.id===x.id?null:{kind:'care_log',id:x.id};p.render()}),'clock'),icon(button(p,t('Löschen','Delete'),async()=>{if(await p.confirmDialog(t('Diesen Termin mit seinem Verlauf löschen?','Delete this appointment and its history?')+'\n'+name))petSend(p,t,{action:'pet_care_delete',id:pet.id,care_id:x.id},{notice:t('Gelöscht.','Deleted.')})},'danger'),'delete')])]);
 if(r.inline?.id===x.id&&r.inline.kind==='care'){
  const d=r.inline,m=maker(p,t,r,d,{inline:true}),form=el(p,'form',null,'care-given pet-form'),ok=el(p,'button',t('Eintragen','Record'),'active');ok.type='submit';
  form.append(m.grid(m.field(t('Datum','Date'),m.input('date','date',{max:p.data.today,required:true})),m.field(t('Kosten (optional)','Cost (optional)'),m.input('cents','text',{inputMode:'decimal'})),m.field(t('Notiz (optional)','Note (optional)'),m.input('note','text',{maxLength:200}))),...problem(p,r),foot(p,ok,button(p,t('Abbrechen','Cancel'),()=>{r.inline=null;r.error='';p.render()})));
  form.addEventListener('submit',e=>{e.preventDefault();e.stopPropagation();const cents=readCents(d.cents);if(cents===null){wrong(p,r,t('Bitte prüfe den Betrag.','Please check the amount.'));return}petSend(p,t,{action:'pet_care_done',id:pet.id,care_id:x.id,date:d.date,note:d.note.trim(),...(cents?{cents}:{})},{notice:t('Eingetragen.','Recorded.'),after:()=>{r.inline=null}})});line.append(form);
 }
 if(r.inline?.id===x.id&&r.inline.kind==='care_log'){const box=el(p,'div',null,'care-log');[...x.history].reverse().forEach((y,i)=>{const n=el(p,'small',displayDate(y.date)+(y.by?' · '+y.by:''));if(y.note)n.append(' · ',own(el(p,'span',y.note)));box.append(n);if(!i)box.append(button(p,t('Letzten Eintrag zurücknehmen','Take Back the Last Entry'),()=>petSend(p,t,{action:'pet_care_undo',id:pet.id,care_id:x.id,entry:y.id},{notice:t('Zurückgenommen.','Taken back.'),after:()=>{r.inline=null}})))});line.append(box)}
 return line;
}
// The practice: call, find the way and see the hours at a glance.
const vetOf=pet=>({vet:pet?.card?.vet||'',vet_phone:pet?.card?.vet_phone||'',address:pet?.practice?.address||'',emergency:pet?.practice?.emergency||'',hours:pet?.practice?.hours||''}),hasVet=pet=>Object.values(vetOf(pet)).some(Boolean);
/** The window for the search is only fetched when somebody asks for it. */
function vetNear(p,t,pet){
 const b=button(p,t('Tierarzt in der Nähe','Vet Nearby'),async()=>{if(b.disabled)return;b.disabled=true;try{(await import('./trips-ui.js?v=0.93.0-beta.7')).vetWindow(p,t,{pet})}catch{p.error=t('Das konnte nicht geladen werden. Prüfe die Verbindung zu Home Assistant.','This could not be loaded. Check the connection to Home Assistant.');p.render()}b.disabled=false});b.dataset.tripOpen='vet';return b;
}
const vetEdit=(p,r,pet)=>show(p,r,'vet',vetOf(pet));
function vetBox(p,t,r,pet){
 const v=vetOf(pet),box=section(p,t('Tierarztpraxis','Vet'));box.dataset.petVet='';
 if(!hasVet(pet)){box.append(el(p,'p',t('Trag eure Praxis mit Telefon und Adresse ein. Im Notfall ist dann alles griffbereit.','Enter your vet with phone and address. Then everything is at hand in an emergency.'),'caption'),foot(p,button(p,t('+ Praxis eintragen','+ Add Your Vet'),()=>vetEdit(p,r,pet)),vetNear(p,t,pet)));return box}
 const line=(name,node)=>{const n=el(p,'div',null,'care-row pet-vet-line'),c=el(p,'div',null,'care-copy');c.append(el(p,'small',name),own(node));n.append(c);return n};
 if(v.vet)box.append(own(el(p,'p',v.vet,'pet-vet-name')));
 if(v.vet_phone)box.append(line(t('Telefon','Phone'),dial(p,v.vet_phone)));if(v.emergency)box.append(line(t('Notdienst','Emergency number'),dial(p,v.emergency)));
 if(v.address)box.append(line(t('Adresse','Address'),mapLink(p,v.address)));if(v.hours)box.append(line(t('Sprechzeiten','Opening hours'),el(p,'p',v.hours)));
 box.append(foot(p,button(p,t('Praxis bearbeiten','Edit Vet'),()=>vetEdit(p,r,pet)),vetNear(p,t,pet)));return box;
}
function vetForm(p,t,r,pet,view){
 const d=r.form,m=maker(p,t,r,d),other=(p.data.pets||[]).find(x=>x.id!==pet.id&&hasVet(x)),e=editor(p,t,r,t('Tierarztpraxis','Vet'),()=>petSend(p,t,{action:'pet_vet',id:pet.id,...Object.fromEntries(Object.entries(d).map(([k,v])=>[k,v.trim()]))},{notice:t('Gespeichert.','Saved.'),after:done(r)}));
 if(other&&!Object.values(d).some(Boolean)){const b=button(p,'',()=>{Object.assign(d,vetOf(other));r.dirty=true;p.render()});b.append(el(p,'span',t('Übernehmen von','Copy from')),' ',own(el(p,'span',other.name)));e.box.append(foot(p,b))}
 e.box.append(m.part('',m.grid(m.field(t('Name der Praxis','Name of the practice'),m.input('vet','text',{maxLength:160,autocomplete:'off'})),m.field(t('Telefon','Phone'),m.input('vet_phone','tel',{maxLength:160,autocomplete:'off'})),m.field(t('Adresse','Address'),m.area('address',{maxLength:200,rows:2,placeholder:t('Straße und Hausnummer, Ort','Street and number, town')})),m.field(t('Sprechzeiten','Opening hours'),m.area('hours',{maxLength:300,rows:2,placeholder:t('z. B. Mo bis Fr 8 bis 18 Uhr','e.g. Mon to Fri 8 am to 6 pm')})),m.field(t('Notdienst (Telefon)','Emergency number'),m.input('emergency','tel',{maxLength:60,autocomplete:'off'}),t('Für abends und das Wochenende.','For evenings and weekends.')))),hint(p,t('Praxis, Telefon, Adresse und Notdienst stehen auch auf der Karte für die Betreuung.','Practice, phone, address and emergency number are on the card for the sitter, too.')));
 e.box.querySelector('.care-fields').classList.add('pet-vet-fields');
 e.end(view);
}
function healthView(p,t,r,pet,view){
 const cols=el(p,'div',null,'cyc-columns'),main=el(p,'div',null,'cyc-column'),side=el(p,'div',null,'cyc-column'),care=section(p,t('Vorsorge und Termine','Check-Ups and Appointments'));
 for(const x of pet.care)care.append(careRow(p,t,r,pet,x));
 if(!pet.care.length)care.append(el(p,'p',t('Womit möchtest du anfangen?','Where would you like to start?'),'caption'));
 const free=CARES.filter(x=>['vaccination','worming','ticks','vet'].includes(x[0])&&!pet.care.some(y=>y.kind===x[0])&&(x[0]!=='ticks'||['dog','cat','horse'].includes(pet.species)));
 const f=foot(p,...(pet.care.length?[]:free.map(x=>button(p,'+ '+t(x[1],x[2]),()=>careEdit(p,r,null,x[0])))),button(p,pet.care.length?t('+ Termin','+ Appointment'):t('+ Anderer Termin','+ Other Appointment'),()=>careEdit(p,r,null,pet.care.length?free[0]?.[0]||'vet':'other'),pet.care.length?'active':''));if(!pet.care.length)f.classList.add('pet-start');care.append(f);main.append(care);
 const tiny=small(pet),unit=unitOf(tiny)[0],weights=pet.weights,last=weights.at(-1),box=section(p,t('Gewicht','Weight'));
 if(last){const before=weights.at(-2),delta=before?last.grams-before.grams:0,n=el(p,'div',null,'pet-weight');n.append(el(p,'strong',shown(p,last.grams,tiny),'cyc-big'),el(p,'small',displayDate(last.date)));if(before)n.append(el(p,'small',delta?(delta>0?'+ ':'− ')+shown(p,Math.abs(delta),tiny)+' · '+t('Davor: ','Before: ')+displayDate(before.date):t('Unverändert seit ','Unchanged since ')+displayDate(before.date)));box.append(n)}
 if(weights.length>1){const f=v=>num(p,v,unitOf(tiny)[2]);box.append(fuelChart(p,t,null,'weight',{height:180,rows:weights.map(x=>({at:x.date,value:x.grams/unitOf(tiny)[1]})),label:t('Gewicht','Weight'),format:{value:v=>f(v)+' '+unit,tick:(v,ticks)=>num(p,v,ticks[1]-ticks[0]>=1?0:ticks[1]-ticks[0]>=.1?1:2),date:(x,short)=>short?new Intl.DateTimeFormat(p.hass?.locale?.language||places(p),{day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(x+'T12:00:00Z')):displayDate(x)}}))}
 if(r.inline?.kind==='weight'){
  const d=r.inline,m=maker(p,t,r,d,{inline:true}),form=el(p,'form',null,'care-given pet-form'),ok=el(p,'button',t('Speichern','Save'),'active');ok.type='submit';form.append(m.grid(m.field(t('Gewicht','Weight')+' ('+unit+')',m.input('grams','text',{inputMode:'decimal',required:true})),m.field(t('Datum','Date'),m.input('date','date',{max:p.data.today,required:true}))),...problem(p,r),foot(p,ok,button(p,t('Abbrechen','Cancel'),()=>{r.inline=null;r.error='';p.render()})));
  form.addEventListener('submit',e=>{e.preventDefault();e.stopPropagation();const grams=readAmount(d.grams,tiny);if(!grams||grams>2000000){wrong(p,r,t('Bitte prüfe das Gewicht.','Please check the weight.'));return}petSend(p,t,{action:'pet_weight_add',id:pet.id,grams,date:d.date},{notice:t('Gespeichert.','Saved.'),after:()=>{r.inline=null}})});box.append(form);
 }
 const list=[...weights].reverse().slice(0,r.all.weight?400:3);for(const x of list)box.append(row(p,[el(p,'strong',shown(p,x.grams,tiny)),el(p,'small',displayDate(x.date))],[more(p,t,displayDate(x.date),[icon(button(p,t('Löschen','Delete'),()=>petSend(p,t,{action:'pet_weight_delete',id:pet.id,date:x.date},{notice:t('Gelöscht.','Deleted.')}),'danger'),'delete')])]));const acts=[r.inline?.kind==='weight'?null:button(p,t('+ Gewicht','+ Weight'),()=>{r.inline={kind:'weight',grams:'',date:p.data.today};r.error='';p.render();p.shadowRoot.querySelector('[data-pet-field=grams]')?.focus({preventScroll:true})}),weights.length>3?toggleAll(p,t,r,'weight'):null].filter(Boolean);if(acts.length)box.append(foot(p,...acts));
 side.append(vetBox(p,t,r,pet),box);cols.append(main,side);view.append(cols,said(p,t('Alltagshub erinnert nur und ersetzt keinen tierärztlichen Rat.','Alltagshub only reminds and does not replace veterinary advice.')));
}

// ---- costs -------------------------------------------------------------------------------------------------------------------
const costEdit=(p,r,x=null)=>show(p,r,'cost',{id:x?.id||'',kind:x?.kind||'food',cents:x?String(x.cents/100):'',date:x?.date||p.data.today,every:x?.every||'',end:x?.end||'',note:x?.note||''});
function costForm(p,t,r,pet,view){
 const d=r.form,m=maker(p,t,r,d),e=editor(p,t,r,d.id?t('Ausgabe bearbeiten','Edit Expense'):t('Ausgabe eintragen','Add Expense'),()=>{const cents=readCents(d.cents);if(!cents||!d.date){wrong(p,r,t('Bitte prüfe Betrag und Datum.','Please check amount and date.'));return}petSend(p,t,{action:'pet_cost_save',id:pet.id,...(d.id?{cost_id:d.id}:{}),cost:{kind:d.kind,cents,date:d.date,every:d.every,end:d.every?d.end:'',note:d.note.trim()}},{notice:t('Gespeichert.','Saved.'),after:done(r)})});
 e.box.append(m.part('',m.grid(m.field(t('Betrag','Amount')+' ('+currencySign()+')',m.input('cents','text',{inputMode:'decimal'})),m.field(t('Wofür?','What for?'),m.select('kind',texts(t,COSTS))),m.field(t('Wie oft?','How often?'),m.select('every',texts(t,EVERY),true)),m.field(d.every?t('Erste Zahlung','First payment'):t('Datum','Date'),m.input('date','date',{required:true})),d.every?m.field(t('Endet am (optional)','Ends on (optional)'),m.input('end','date')):null,m.field(t('Notiz (optional)','Note (optional)'),m.input('note','text',{maxLength:120})))));e.end(view);
}
function costsView(p,t,r,pet,view){
 const s=pet.spent,cols=el(p,'div',null,'cyc-columns'),a=section(p,t('Kosten im Jahr ','Costs In ')+s.year),b=section(p,t('Ausgaben','Expenses')),top=Math.max(1,...s.kinds.map(x=>x.cents)),rows=[...pet.costs].sort((x,y)=>y.date.localeCompare(x.date));
 const n=el(p,'div',null,'pet-weight');n.append(el(p,'strong',money(p,s.total),'cyc-big'),el(p,'small',t('Bis heute','Up to today')));if(s.last)n.append(el(p,'small',t('Letztes Jahr: ','Last year: ')+money(p,s.last)));a.append(n);
 for(const x of s.kinds){const line=el(p,'div',null,'pet-cost'),bar=el(p,'span',null,'pet-bar');bar.style.setProperty('--share',(x.cents/top*100).toFixed(1)+'%');bar.setAttribute('aria-hidden','true');line.append(el(p,'span',word(t,COSTS,x.kind)),el(p,'strong',money(p,x.cents)),bar);a.append(line)}
 for(const x of rows.slice(0,r.all.cost?600:8)){const name=word(t,COSTS,x.kind);b.append(row(p,[el(p,'strong',name),el(p,'small',displayDate(x.date)+(x.every?' · '+word(t,EVERY,x.every):'')+(x.end?' · '+t('bis ','until ')+displayDate(x.end):'')),x.note?own(el(p,'small',x.note)):null],[el(p,'strong',money(p,x.cents),'pet-amount'),more(p,t,name,[icon(button(p,t('Bearbeiten','Edit'),()=>costEdit(p,r,x)),'edit'),icon(button(p,t('Löschen','Delete'),async()=>{if(await p.confirmDialog(t('Diese Ausgabe löschen?','Delete this expense?')+'\n'+name+' · '+money(p,x.cents)))petSend(p,t,{action:'pet_cost_delete',id:pet.id,cost_id:x.id},{notice:t('Gelöscht.','Deleted.')})},'danger'),'delete')])]))}
 if(!rows.length)b.append(el(p,'p',t('Trag ein, was Futter, Tierarzt und Versicherung kosten. Regelmäßiges trägst du nur einmal ein.','Enter what food, vet and insurance cost. Regular payments only need to be entered once.'),'caption'));
 b.append(foot(p,button(p,t('+ Ausgabe','+ Expense'),()=>costEdit(p,r),'active'),rows.length>8?toggleAll(p,t,r,'cost'):null));cols.append(a,b);view.append(cols);
}

// ---- profile -------------------------------------------------------------------------------------------------------------------
const CARD=['about','health','chip','insurance','vet','vet_phone','contact','home'];
const profile=x=>({id:x?.id||'',version:x?.version||0,name:x?.name||'',species:x?.species||'dog',breed:x?.breed||'',sex:x?.sex||'',neutered:x?.neutered||false,birthday:x?.birthday||'',photo:x?.photo||'',interval_months:x?.interval_months||7,archived:x?.archived||false,card:Object.fromEntries(CARD.map(k=>[k,x?.card?.[k]||'']))});
const petEdit=(p,r,x=null)=>show(p,r,'edit',{...profile(x),own:!!x?.heat?.gap});
// The chooser lives outside the page: the page may be drawn again while the photo library is open.
let chooser=null;
function choosePicture(p,t,use,fail){
 chooser?.remove();const file=chooser=el(p,'input');file.type='file';file.accept='image/*';file.hidden=true;file.dataset.petPicture='';for(const x of ['click','input'])file.addEventListener(x,e=>e.stopPropagation());
 file.addEventListener('cancel',()=>file.remove());
 file.addEventListener('change',async e=>{e.stopPropagation();const x=file.files?.[0];file.remove();if(!x)return;let photo;try{photo=await readPicture(p,x)}catch{fail(t('Das Foto lässt sich nicht lesen.','The photo cannot be read.'));return}use(photo)});
 p.ownerDocument.body.append(file);file.click();
}
async function readPicture(p,file){
 const url=URL.createObjectURL(file),image=el(p,'img');
 try{await new Promise((ok,bad)=>{image.onload=ok;image.onerror=bad;image.src=url});const w=image.naturalWidth,h=image.naturalHeight,side=Math.min(w,h),c=el(p,'canvas');if(!side)throw new Error('empty');c.width=c.height=256;const x=c.getContext('2d',{alpha:false});x.fillStyle='#ffffff';x.fillRect(0,0,256,256);x.drawImage(image,(w-side)/2,(h-side)/2,side,side,0,0,256,256);return c.toDataURL('image/jpeg',.85).split(',')[1]}finally{URL.revokeObjectURL(url)}
}
function petForm(p,t,r,view){
 const d=r.form,m=maker(p,t,r,d),card=d.card,female=d.species==='dog'&&d.sex==='female',sexes=d.species==='dog'?[['female',t('Hündin','Female')],['male',t('Rüde','Male')]]:[['female',t('Weiblich','Female')],['male',t('Männlich','Male')]];
 const e=editor(p,t,r,d.id?t('Profil bearbeiten','Edit Profile'):t('Haustier anlegen','Add a Pet'),()=>{
  if(!d.name.trim()){wrong(p,r,t('Bitte einen Namen eintragen.','Please enter a name.'));return}if(d.birthday&&d.birthday>p.data.today){wrong(p,r,t('Der Geburtstag liegt in der Zukunft.','The birthday is in the future.'));return}
  const {id,version,own:_,...x}=d;petSend(p,t,{action:id?'pet_edit':'pet_add',...(id?{id,version}:{}),...x,name:x.name.trim()},{notice:id?t('Gespeichert.','Saved.'):t('Angelegt. Lege jetzt feste Zeiten fest, wenn du magst.','Added. Set fixed times now if you like.'),after:()=>{done(r)();if(!id){r.pet=p.data.pets.at(-1)?.id||'';r.tab='today'}}});
 },{remove:d.id?button(p,t('Haustier löschen','Delete Pet'),async()=>{if(await p.confirmDialog(t('Dieses Tier mit allen Einträgen löschen? Das lässt sich nicht rückgängig machen.','Delete this pet with all its entries? This cannot be undone.')+'\n'+d.name))petSend(p,t,{action:'pet_delete',id:d.id,confirmation:'DELETE_PET'},{notice:t('Gelöscht.','Deleted.'),after:()=>{done(r)();r.pet=''}})},'danger'):null});
 const picture=el(p,'div',null,'pet-picture'),choose=()=>choosePicture(p,t,photo=>{if(records.get(p)!==r||r.form!==d)return;d.photo=photo;r.dirty=true;r.error='';p.render()},text=>{if(r.form===d)wrong(p,r,text)});
 let preview=petPhoto(p,{...d,photo:''},{cls:'is-large'});if(d.photo){preview=el(p,'span',null,'pet-photo is-large');const img=el(p,'img');img.alt='';img.src='data:image/'+(d.photo.startsWith('/9j')?'jpeg':'png')+';base64,'+d.photo;preview.append(img)}
 picture.append(preview,foot(p,button(p,d.photo?t('Anderes Foto','Another Photo'):t('Foto auswählen','Choose a Photo'),choose),d.photo?button(p,t('Foto entfernen','Remove Photo'),()=>{d.photo='';r.dirty=true;p.render()}):null));
 e.box.append(picture,m.part('',m.grid(m.field(t('Name','Name'),m.input('name','text',{maxLength:60,autocomplete:'off'})),m.field(t('Tierart','Species'),m.select('species',texts(t,SPECIES),true)),m.field(t('Rasse (optional)','Breed (optional)'),m.input('breed','text',{maxLength:80})),m.field(t('Geburtstag (optional)','Birthday (optional)'),m.input('birthday','date',{max:p.data.today})))),
  m.part('',el(p,'span',t('Geschlecht','Sex'),'care-label'),m.chips(t('Geschlecht','Sex'),sexes,v=>d.sex===v,v=>{d.sex=d.sex===v?'':v}),m.toggle('neutered',t('Kastriert','Neutered'),'',true),female&&!d.neutered?hint(p,t('Für eine Hündin, die nicht kastriert ist, gibt es den Bereich „Läufigkeit“.','A female dog that is not neutered gets the "Heat Cycle" area.')):null,female&&!d.neutered&&!d.own?m.grid(m.field(t('Läufig ungefähr alle','In heat about every'),m.select('interval_months',Array.from({length:10},(_,i)=>[i+4,t((i+4)+' Monate',(i+4)+' months')])),t('Ab der zweiten eingetragenen Läufigkeit zählen eure eigenen Tage.','From the second recorded heat on your own days count.'))):null));
 const text=(key,name,ph='')=>m.field(name,m.area(key,{maxLength:1000,placeholder:ph},card)),line=(key,name,attrs={})=>m.field(name,m.input(key,attrs.type||'text',{maxLength:160,...attrs},card)),fold=el(p,'details',null,'care-more');fold.open=r.open.has('card')||Object.values(card).some(Boolean);fold.addEventListener('toggle',()=>{if(fold.isConnected)fold.open?r.open.add('card'):r.open.delete('card')});
 fold.append(el(p,'summary',t('Für alle, die sich kümmern','For Everyone Who Helps')),hint(p,t('Das steht auf der Karte, die du teilen oder drucken kannst.','This is on the card you can share or print.')),m.grid(text('about',t('Eigenheiten','Habits'),t('z. B. mag keine Radfahrer','e.g. does not like cyclists')),text('health',t('Gesundheit und Unverträglichkeiten','Health and intolerances')),text('home',t('Wo ist was?','Where is what?'),t('z. B. Leine im Flur, Futter im Keller','e.g. lead in the hall, food in the cellar')),line('contact',t('So erreicht man euch','How to reach you')),line('chip',t('Chipnummer','Chip number')),line('insurance',t('Versicherung','Insurance'))));
 e.box.append(m.part('',fold));if(d.id)e.box.append(m.part('',m.toggle('archived',t('Ins Archiv','Archive'),t('Das Tier verschwindet aus Startseite, Wanddisplay und Erinnerungen. Alle Einträge bleiben.','The pet disappears from the start page, wall display and reminders. All entries stay.'))));e.end(view);
}

// ---- card for a sitter -----------------------------------------------------------------------------------------------------------
async function speech(p,t){const words=await loadDictionary(uiLanguage(p.hass)).catch(()=>null);return (de,en)=>{const v=t(de,en);return words?.translate(v)??v}}
export function sitterCard(p,say,pet){
 const c=pet.card,out=[],add=(key,title,...lines)=>{const x=lines.flat().filter(Boolean);if(x.length)out.push({key,title,lines:x})},line=x=>x.time+' '+[dutyName(say,x),x.amount].filter(Boolean).join(', ')+(x.until?' ('+say('bis ','until ')+displayDate(x.until)+')':'');
 if(pet.heat?.now)add('heat',say('Wichtig','Important'),say('Sie ist läufig. Bitte immer an der Leine lassen und von Rüden fernhalten.','She is in heat. Please always keep her on the lead and away from males.'));
 add('food',say('Futter','Feeding'),pet.plan.filter(x=>x.kind==='food').map(line),pet.foods.filter(x=>x.per_day).map(x=>x.name+': '+shown(p,x.per_day,true)+' '+say('am Tag','per day')));
 add('walk',say('Gassi','Walks'),pet.plan.filter(x=>x.kind==='walk').map(line));add('medicine',say('Tabletten','Pills'),pet.plan.filter(x=>x.kind==='medicine'&&(!x.until||x.until>=p.data.today)).map(line));add('other',say('Außerdem','Also'),pet.plan.filter(x=>x.kind==='other').map(line));
 add('about',say('Eigenheiten','Habits'),c.about);add('health',say('Gesundheit','Health'),c.health);add('home',say('Wo ist was?','Where is what?'),c.home);add('vet',say('Tierarztpraxis','Vet'),c.vet,c.vet_phone,pet.practice?.address,pet.practice?.hours);add('emergency',say('Notdienst','Emergency number'),pet.practice?.emergency);add('contact',say('So erreicht man uns','How to reach us'),c.contact);add('chip',say('Chipnummer','Chip number'),c.chip);add('insurance',say('Versicherung','Insurance'),c.insurance);return out;
}
function cardView(p,t,r,pet,view){
 const all=sitterCard(p,t,pet),off=r.form.off,box=section(p,t('Karte für die Betreuung','Card for the Sitter')),m=maker(p,t,r,r.form,{inline:true}),nav=p.ownerDocument.defaultView.navigator;
 const text=async()=>{const say=await speech(p,t);return sitterCard(p,say,pet).filter(x=>!off.includes(x.key))},plain=rows=>pet.name+'\n\n'+rows.map(x=>x.title+'\n'+x.lines.join('\n')).join('\n\n');
 if(!all.length)box.append(el(p,'p',t('Noch ist nichts da, was auf die Karte könnte. Trage im Profil ein, was andere wissen sollten.','There is nothing for the card yet. Enter in the profile what others should know.'),'caption'));
 else{
  box.append(hint(p,t('Wähle, was auf die Karte soll. Geteilt wird sie erst, wenn du es antippst.','Choose what goes on the card. It is only shared when you tap the button.')),m.chips(t('Was soll drauf?','What should be on it?'),all.map(x=>[x.key,x.title]),v=>!off.includes(v),v=>{r.form.off=off.includes(v)?off.filter(x=>x!==v):[...off,v]}));
  const sheet=el(p,'div',null,'pet-sheet'),head=el(p,'div',null,'pet-sheet-head');head.append(petPhoto(p,pet),own(el(p,'h3',pet.name)));sheet.append(head);for(const x of all.filter(x=>!off.includes(x.key))){const s=el(p,'div');s.append(el(p,'h4',x.title));for(const y of x.lines){const n=el(p,'p',y);if(x.key!=='heat')own(n);s.append(n)}sheet.append(s)}box.append(sheet);
  const share=button(p,t('Teilen','Share'),async()=>{const body=plain(await text());try{await nav.share({title:pet.name,text:body})}catch(e){if(e?.name!=='AbortError'){p.error=t('Teilen geht hier nicht. Kopiere die Karte stattdessen.','Sharing does not work here. Copy the card instead.');p.render()}}},'active');
  const copy=button(p,t('Kopieren','Copy'),async()=>{const body=plain(await text());try{await nav.clipboard.writeText(body);p.notice=t('Kopiert.','Copied.');p.error=''}catch{p.error=t('Kopieren geht hier nicht.','Copying does not work here.')}p.render()},nav.share?'':'active');
  const print=button(p,t('Drucken','Print'),()=>{const w=p.ownerDocument.defaultView.open('','_blank');if(!w){p.error=t('Drucken geht hier nicht. Teile oder kopiere die Karte.','Printing does not work here. Share or copy the card.');p.render();return}w.opener=null;text().then(rows=>{const doc=w.document,put=(tag,x)=>{const n=doc.createElement(tag);n.textContent=x;doc.body.append(n)};doc.title=pet.name;doc.body.style.cssText='font:16px/1.5 system-ui,sans-serif;max-width:40rem;margin:2rem auto;padding:0 1rem';put('h1',pet.name);for(const x of rows){put('h2',x.title);for(const y of x.lines)for(const z of y.split('\n'))put('p',z)}w.focus();w.print()})});
  box.append(foot(p,nav.share?share:null,nav.clipboard?copy:null,print));
 }
 box.append(foot(p,button(p,t('Angaben im Profil ergänzen','Add Details in the Profile'),()=>{r.open.add('card');petEdit(p,r,pet)})));view.append(box);
}

// ---- reminders, devices and earlier entries -------------------------------------------------------------------------------------------
function remindForm(p,t,r,pet,view){
 const d=r.form,m=maker(p,t,r,d),people=p.data.people||[],e=editor(p,t,r,t('Erinnerungen','Reminders'),()=>petSend(p,t,{action:'pet_remind',id:pet.id,remind:{people:d.people,late:d.late,care:d.care,heat:d.heat,food:d.food}},{notice:t('Gespeichert.','Saved.'),after:done(r)}));
 e.box.append(m.part(t('Wer bekommt sie aufs Handy?','Who gets them on the phone?'),m.chips(t('Wer bekommt sie aufs Handy?','Who gets them on the phone?'),people.map(x=>[x.id,x.name]),v=>d.people.includes(v),v=>{d.people=d.people.includes(v)?d.people.filter(x=>x!==v):[...d.people,v]}),hint(p,t('Welches Handy zu wem gehört, steht unter Einstellungen, Mitglieder, Erinnerungen.','Which phone belongs to whom is set under Settings, Members, Reminders.'))),
  m.part(t('Wann?','When?'),m.grid(m.field(t('Futter oder Gassi noch offen','Food or walk still open'),m.select('late',[[0,t('Nicht erinnern','Do not remind')],[30,t('nach 30 Minuten','after 30 minutes')],[60,t('nach 1 Stunde','after 1 hour')],[120,t('nach 2 Stunden','after 2 hours')]]))),m.toggle('care',t('Impfung, Wurmkur und andere Termine','Vaccination, worming and other appointments')),m.toggle('food',t('Futter wird knapp','Food runs low')),canSeason(pet)?m.toggle('heat',t('Läufigkeit und die Wochen danach','Heat and the weeks after it')):[]));e.end(view);
}
const TRIGGERS=/^(?:button|input_button|event|binary_sensor|input_boolean|switch)\./;
function deviceForm(p,t,r,pet,view){
 const d=r.form,m=maker(p,t,r,d),states=p.hass?.states||{},name=id=>states[id]?.attributes?.friendly_name||id,ids=Object.keys(states).filter(x=>TRIGGERS.test(x)&&!/^button\.alltagshub_/.test(x)).sort((a,b)=>name(a).localeCompare(name(b)));
 const e=editor(p,t,r,t('Knöpfe und Sensoren','Buttons and Sensors'),()=>petSend(p,t,{action:'pet_triggers',id:pet.id,triggers:d.triggers.filter(x=>x.entity)},{notice:t('Gespeichert.','Saved.'),after:done(r)}));
 e.box.append(hint(p,t('Ein Knopf an der Tür trägt „Gassi“ ein, ein Sensor am Futterschrank „Gefüttert“. Innerhalb von 20 Minuten zählt nur das erste Mal.','A button by the door records "Walk", a sensor on the food cupboard "Fed". Within 20 minutes only the first time counts.')));
 d.triggers.forEach((x,i)=>{const line=el(p,'div',null,'pet-plan'),tag=n=>{n.dataset.petField+=i;return n},list=ids.includes(x.entity)||!x.entity?ids:[x.entity,...ids];line.append(m.grid(m.field(t('Gerät','Device'),own(tag(m.select('entity',[['',t('Bitte wählen','Please choose')],...list.map(id=>[id,name(id)+' · '+id])],false,x)))),m.field(t('Trägt ein','Records'),tag(m.select('kind',texts(t,DUTIES.filter(y=>y[0]!=='medicine')),false,x)))),label(button(p,'×',()=>{d.triggers.splice(i,1);r.dirty=true;p.render()},'care-remove'),t('Gerät entfernen','Remove Device')));e.box.append(line)});
 if(d.triggers.length<10)e.box.append(foot(p,button(p,t('+ Gerät','+ Device'),()=>{d.triggers.push({entity:'',kind:'walk'});r.dirty=true;p.render()})));
 e.box.append(hint(p,t('Andersherum geht es auch: In Home Assistant hat jedes Tier eigene Knöpfe und Sensoren für Karten, Automationen und Sprache.','It works the other way round, too: in Home Assistant every pet has buttons and sensors of its own for cards, automations and voice.')));e.end(view);
}
const bringable=p=>(p.data.inventory||[]).filter(x=>x.category==='pet'&&!(p.data.pets||[]).some(y=>y.source==='inventory:'+x.id));
async function areas(p,r){r.areas=[];if(p.data.preferences?.family_enabled===false)return;try{const list=await p.request('private',{module:'family',action:'list'});r.areas=(list||[]).filter(x=>x.profile_type==='pet'&&x.can_manage&&!(p.data.pets||[]).some(y=>y.source==='family:'+x.id))}catch{}if(records.get(p)===r&&r.screen==='bring')p.render()}
function bringView(p,t,r,view){
 const box=section(p,t('Frühere Einträge übernehmen','Bring Earlier Entries Along')),all=p.data.pets||[];if(!r.areas)areas(p,r);
 const rows=[...bringable(p).map(x=>({source:'inventory',id:x.id,name:x.name,from:t('Aus dem Inventar','From the Inventory')})),...(r.areas||[]).map(x=>({source:'family',id:x.id,name:x.name,from:t('Aus deinem privaten Familienbereich','From Your Private Family Area')}))];
 box.append(hint(p,t('Die Einträge werden kopiert. Das Original bleibt, wie es ist.','The entries are copied. The original stays as it is.')));
 for(const x of rows){const pick=el(p,'select');label(pick,t('Übernehmen in: ','Bring into: ')+x.name);for(const [v,n] of [['',t('Neues Profil','New Profile')],...all.map(y=>[y.id,y.name])]){const o=el(p,'option',n);o.value=v;pick.append(o)}pick.value=all.find(y=>y.name===x.name)?.id||'';
  const line=row(p,[own(el(p,'strong',x.name)),el(p,'small',x.from),x.source==='family'?el(p,'small',t('Danach sieht der ganze Haushalt diese Einträge.','After that the whole household sees these entries.'),'care-late'):null],[...(all.length?[pick]:[]),button(p,t('Übernehmen','Bring In'),async()=>{
   if(x.source==='family'&&!await p.confirmDialog(t('Diese privaten Einträge für den ganzen Haushalt sichtbar machen?','Make these private entries visible to the whole household?')+'\n'+x.name))return;
   const target=pick.value;petSend(p,t,{action:'pet_import',source:x.source,ref:x.id,...(target?{id:target}:{}),...(x.source==='family'?{confirmation:'SHARE_WITH_HOUSEHOLD'}:{})},{notice:t('Übernommen. Bitte prüfe die Tierart im Profil.','Done. Please check the species in the profile.'),after:()=>{r.areas=null;r.pet=target||p.data.pets.at(-1)?.id||'';r.tab='today';done(r)()}})},'active')]);line.classList.add('pet-bring');box.append(line)}
 if(!rows.length)box.append(el(p,'p',t('Hier gibt es nichts zu übernehmen.','There is nothing to bring along here.'),'caption'));view.append(box);
}

// ---- page ----------------------------------------------------------------------------------------------------------------------------------
const CAMERA='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8.500h3l1.600-2.500h6.800L17 8.500h3a1 1 0 0 1 1 1V18a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9.500a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13.500" r="3.200"/></svg>';
function hero(p,t,r,pet){
 const box=el(p,'section',null,'pet-hero'),copy=el(p,'div',null,'care-copy'),kind=pet.breed||'';copy.append(own(el(p,'h2',pet.name)));
 const facts=el(p,'p',null,'pet-facts'),put=(text,mine)=>{if(!text)return;if(facts.childNodes.length)facts.append(' · ');const s=el(p,'span',text);if(mine)own(s);facts.append(s)};put(word(t,SPECIES,pet.species));put(kind,true);put(age(t,pet.birthday,p.data.today));if(pet.weights.length)put(shown(p,pet.weights.at(-1).grams,small(pet)));copy.append(facts);
 if(pet.archived)copy.append(el(p,'small',t('Im Archiv','Archived')));copy.append(button(p,t('Karte zum Teilen','Card to Share'),()=>show(p,r,'card',{off:['chip','insurance']}),'pet-card-link'));
 // The picture itself is the way to a photo. It is saved at once.
 const face=label(button(p,'',()=>choosePicture(p,t,photo=>{const now=(p.data?.pets||[]).find(x=>x.id===pet.id);if(records.get(p)===r&&now)petSend(p,t,{action:'pet_edit',...profile(now),photo},{notice:t('Foto gespeichert.','Photo saved.')})},text=>{p.error=text;p.render()}),'pet-face'),pet.photo?t('Foto ändern','Change Photo'):t('Foto hinzufügen','Add a Photo')),badge=el(p,'span',null,'pet-face-badge');
 badge.setAttribute('aria-hidden','true');badge.innerHTML=CAMERA;face.append(petPhoto(p,pet,{cls:'is-large'}),badge);box.append(face,copy);return box;
}
function render(p,t,main){
 const r=record(p),view=el(p,'div',null,'care-view pets-view'),intro=el(p,'div',null,'pageintro'),head=el(p,'div',null,'head'),copy=el(p,'div'),pets=p.data.pets||[];copy.append(el(p,'h2',t('Haustiere','Pets')),el(p,'p',''));intro.append(copy,head);view.append(intro);main.append(view);
 if(p.petOpen!==undefined){if(p.petOpen)r.pet=p.petOpen;r.tab=p.petTab||'today';if(!r.dirty)Object.assign(r,{screen:'',form:null,inline:null});delete p.petOpen;delete p.petTab}
 const live=pets.filter(x=>!x.archived),old=pets.filter(x=>x.archived);let pet=pets.find(x=>x.id===r.pet)||live[0]||old[0]||null;if(pet&&r.pet!==pet.id){r.pet=pet.id;r.inline=null;r.note=null}
 const add=cls=>{const b=button(p,t('+ Haustier','+ Pet'),()=>petEdit(p,r),cls);b.dataset.petAdd='';return b},offer=bringable(p).length>0;
 if(r.screen){
  const b=button(p,t('Zurück','Back'),()=>back(p,t,r),'cyc-back');if(!['edit','plan','food','care','cost','remind','devices','vet'].includes(r.screen))view.append(b);
  if(r.screen==='edit'){petForm(p,t,r,view);return}if(r.screen==='bring'){bringView(p,t,r,view);return}
  if(pet){const f={plan:planForm,food:foodForm,care:careForm,cost:costForm,remind:remindForm,devices:deviceForm,card:cardView,vet:vetForm}[r.screen];if(f){f(p,t,r,pet,view);return}}
  r.screen='';
 }
 if(!pet){
  const empty=el(p,'section',null,'care-empty');empty.append(el(p,'h2',t('Noch kein Haustier','No pet yet')),el(p,'p',t('Lege ein Profil an. Dann sieht jede und jeder, ob schon gefüttert wurde, wann die nächste Impfung ansteht und wie lange das Futter reicht.','Create a profile. Then everybody sees whether the pet has been fed, when the next vaccination is due and how long the food lasts.')),foot(p,add('active'),button(p,t('Frühere Einträge übernehmen','Bring Earlier Entries Along'),()=>{r.areas=null;show(p,r,'bring')},offer?'active':'')));view.append(empty);return;
 }
 head.append(add('active'));const extra=(name,ic,fn)=>{const b=icon(button(p,name,fn),ic);b.dataset.pageMore='';head.append(b);return b};
 extra(t('Profil bearbeiten','Edit Profile'),'edit',()=>petEdit(p,r,pet));extra(t('Feste Zeiten','Fixed Times'),'clock',()=>planEdit(p,r,pet));extra(t('Tierarztpraxis','Vet'),'edit',()=>vetEdit(p,r,pet));extra(t('Karte für die Betreuung','Card for the Sitter'),'share',()=>show(p,r,'card',{off:['chip','insurance']}));extra(t('Erinnerungen','Reminders'),'bell',()=>show(p,r,'remind',structuredClone(pet.remind)));
 if(p.hass?.user?.is_admin)extra(t('Knöpfe und Sensoren','Buttons and Sensors'),'device',()=>show(p,r,'devices',{triggers:structuredClone(pet.triggers||[])}));extra(t('Frühere Einträge übernehmen','Bring Earlier Entries Along'),'export',()=>{r.areas=null;show(p,r,'bring')});
 if(pets.length>1){const nav=el(p,'div',null,'care-chips pet-switch');nav.setAttribute('role','group');nav.setAttribute('aria-label',t('Tier wählen','Choose a Pet'));for(const x of [...live,...old]){const b=button(p,'',()=>{r.pet=x.id;r.inline=null;r.note=null;r.error='';r.all={};p.render()});b.append(petPhoto(p,x),own(el(p,'span',x.name)));b.dataset.petPick=x.id;b.setAttribute('aria-pressed',String(x===pet));nav.append(b)}view.append(nav)}
 view.append(hero(p,t,r,pet));
 const tabs=[['today',t('Heute','Today')],...(pet.heat?[['heat',t('Läufigkeit','Heat Cycle')]]:[]),['health',t('Gesundheit','Health')],['costs',t('Kosten','Costs')]],seg=el(p,'div',null,'segmented pet-tabs');if(!tabs.some(x=>x[0]===r.tab))r.tab='today';
 seg.setAttribute('role','group');seg.setAttribute('aria-label',t('Ansicht','View'));for(const [id,name] of tabs){const b=button(p,name,()=>{r.tab=id;r.inline=null;r.error='';p.render()});b.dataset.petTab=id;b.setAttribute('aria-pressed',String(r.tab===id));b.classList.toggle('active',r.tab===id);seg.append(b)}view.append(seg);
 ({today:todayView,heat:heatView,health:healthView,costs:costsView})[r.tab](p,t,r,pet,view);
}

/** Everything later-pages.js needs of this page. */
export const page={render,
 place:p=>{const r=records.get(p);return r?r.pet+r.tab+r.screen:''},
 editing:p=>{const r=records.get(p);return !!r&&(r.dirty||!!r.note?.dirty)},
 leave:(p,allowed)=>{const r=records.get(p);if(!r)return;if(!allowed||r.scope!==scopeOf(p)){records.delete(p);return}Object.assign(r,{screen:'',form:null,dirty:false,inline:null,note:null,areas:null,error:'',all:{}})}
};
