// The board of the household: house rules, Wi-Fi, contacts and whatever everybody has to look up now and then,
// and the meters with their readings. The Wi-Fi password only comes from the server when somebody asks for it.
import {el,button} from './wall-widgets.js?v=0.92.0-beta.10';
import {displayDate} from './design-system.js?v=0.92.0-beta.10';
import {foot,hint,more,row,section} from './page-kit.js?v=0.92.0-beta.10';
import {label,own} from './flat-cards.js?v=0.92.0-beta.10';
import {ask,copyButton,emptyBox,flatPage,link,menu,removeButton} from './flat-parts.js?v=0.92.0-beta.10';
import {uiLanguage} from './i18n.js?v=0.92.0-beta.10';

const KINDS=[['rules','Hausregel','House rule','Zum Beispiel: Ruhe ab 22 Uhr','For example: quiet after 10 pm'],['wifi','WLAN','Wi-Fi','Zum Beispiel: Gäste-WLAN','For example: guest Wi-Fi'],['contact','Kontakt','Contact','Zum Beispiel: Hausverwaltung','For example: property management'],['info','Gut zu wissen','Good to Know','Zum Beispiel: So geht der Müllraum auf','For example: how to open the bin room']];
const METERS=[['power','Strom','Power','kWh'],['gas','Gas','Gas','m³'],['water','Kaltwasser','Cold water','m³'],['hot_water','Warmwasser','Hot water','m³'],['heat','Heizung','Heating','kWh'],['other','Anderer Zähler','Another Meter','']];
const kind=(list,id)=>list.find(x=>x[0]===id)||list.at(-1);
const number=(p,v,d=3)=>new Intl.NumberFormat(uiLanguage(p.hass),{maximumFractionDigits:d}).format(v);
const blank=(x=null)=>({id:x?.id||'',kind:x?.kind||'rules',title:x?.title||'',text:x?.text||'',phone:x?.phone||'',mail:x?.mail||'',link:x?.link||'',pinned:x?.pinned||false,everyone:x?.everyone||false,ssid:x?.ssid||'',password:'',secret:x?.secret||false});
function noteForm(c){
 const {p,t,r}=c,d=r.form,k=c.kit(),x=kind(KINDS,d.kind),wifi=d.kind==='wifi';
 return c.editor(d.id?t('Zettel bearbeiten','Edit Note'):t('Zettel anlegen','Add a Note'),[k.part('',k.chips(t('Art','Kind'),KINDS.map(y=>[y[0],t(y[1],y[2])]),v=>v===d.kind,v=>{d.kind=v}),k.field(t('Überschrift','Title'),k.input('title','text',{maxLength:80,placeholder:t(x[3],x[4])})),wifi?k.grid(k.field(t('Name des WLANs','Name of the network'),k.input('ssid','text',{maxLength:64,autocomplete:'off',autocapitalize:'none'})),k.field(t('Passwort','Password'),k.input('password','text',{maxLength:128,autocomplete:'off',autocapitalize:'none',placeholder:d.secret?t('Bleibt, wie es ist','Stays as it is'):''}))):null,wifi?hint(p,t('Das Passwort sehen nur Erwachsene des Haushalts, und erst, wenn sie darauf tippen.','Only adults of the household see the password, and only after a tap.')):null,k.field(t('Text','Text'),k.area('text',{maxLength:4000,rows:wifi?2:5}))),
  wifi?null:k.part(d.kind==='contact'?'':t('Wen anrufen, wo nachlesen? (freiwillig)','Who to call, where to read more? (optional)'),k.grid(k.field(t('Telefon','Phone'),k.input('phone','tel',{maxLength:40})),k.field(t('E-Mail','Email'),k.input('mail','email',{maxLength:120})),k.field(t('Link','Link'),k.input('link','url',{maxLength:400,placeholder:'https://'})))),
  k.part('',...k.toggle('pinned',t('Oben anheften und am Wanddisplay zeigen','Pin to the top and show on the wall display')),...k.toggle('everyone',t('Auch für Kinder, Gäste und Anzeigen','For children, guests and displays too')))],
  ()=>{if(!d.title.trim())return c.fail(t('Bitte eine Überschrift eintragen.','Please enter a title.'));c.send({action:'board_save',kind:d.kind,title:d.title,text:d.text,phone:d.phone,mail:d.mail,link:d.link,pinned:d.pinned,everyone:d.everyone,ssid:d.ssid,...(d.password||!d.secret?{password:d.password}:{}),...(d.id?{id:d.id}:{})},t('Gespeichert.','Saved.'))});
}
function wifi(c,x){
 const {p,t,r}=c,box=el(p,'div',null,'reward-wifi flat-wifi');if(r.secret?.id!==x.id){if(x.secret||x.ssid){const b=button(p,t('Zugang zeigen','Show Access'),async()=>{const s=await ask(p,t,{action:'board_secret',id:x.id});if(!s)return;r.secret={id:x.id,...s};p.render()});b.dataset.boardSecret='';box.append(foot(p,b))}return box}
 const s=r.secret,facts=el(p,'dl');for(const [a,b] of [[t('WLAN','Wi-Fi'),s.ssid],[t('Passwort','Password'),s.password]])if(b){const line=el(p,'div');line.append(el(p,'dt',a),own(el(p,'dd',b)));facts.append(line)}
 if(/^[A-Za-z0-9+/]+={0,2}$/.test(s.qr||'')){const img=el(p,'img',null,'reward-wifi-code');img.alt=t('QR-Code für das WLAN','QR Code for the Wi-Fi');img.src='data:image/png;base64,'+s.qr;box.append(img,hint(p,t('Mit der Kamera eines anderen Geräts scannen.','Scan it with the camera of another device.')))}
 box.append(facts,foot(p,s.password?copyButton(p,t,s.password,t('Passwort kopieren','Copy Password')):null,button(p,t('Ausblenden','Hide'),()=>{r.secret=null;p.render()})));return box;
}
function note(c,x){
 const {p,t}=c,box=el(p,'section',null,'care-section flat-note'),head=el(p,'div',null,'poll-head'),copy=el(p,'div',null,'care-copy');box.dataset.note=x.id;copy.append(own(el(p,'h2',x.title)));copy.append(el(p,'small',[t(...kind(KINDS,x.kind).slice(1,3)),x.pinned?t('Angeheftet','Pinned'):'',x.everyone?t('Für alle sichtbar','Visible to everyone'):''].filter(Boolean).join(' · ')));
 head.append(copy,more(p,t,x.title,[menu(p,t('Bearbeiten','Edit'),'edit',()=>c.show('note',blank(x))),menu(p,x.pinned?t('Nicht mehr anheften','Unpin'):t('Oben anheften','Pin to the Top'),'list',()=>c.send({action:'board_pin',id:x.id,pinned:!x.pinned})),removeButton(p,t('Löschen','Delete'),async()=>{if(await p.confirmDialog(t('Diesen Zettel löschen?','Delete this note?')+'\n'+x.title))c.send({action:'board_delete',id:x.id},t('Gelöscht.','Deleted.'))})]));box.append(head);
 if(x.text)box.append(own(el(p,'p',x.text,'flat-text')));if(x.kind==='wifi')box.append(wifi(c,x));const ways=el(p,'div',null,'flat-links');if(x.phone)ways.append(link(p,x.phone,'tel:'+x.phone.replace(/[^\d+]/g,'')));if(x.mail)ways.append(link(p,x.mail,'mailto:'+encodeURIComponent(x.mail).replace(/%40/g,'@')));if(/^https?:\/\//.test(x.link))ways.append(link(p,new URL(x.link).hostname.replace(/^www\./,''),x.link));if(ways.childElementCount)box.append(ways);
 return box;
}
function notes(c,view){
 const {p,t}=c,all=p.data.board.notes;if(!all.length){view.append(emptyBox(p,t('Was müssen alle wissen?','What does everybody need to know?'),t('Hausregeln, WLAN, die Nummer der Hausverwaltung: Einmal aufschreiben, danach fragt niemand mehr.','House rules, Wi-Fi, the number of the property management: write it down once and nobody has to ask again.'),button(p,t('Zettel anlegen','Add a Note'),()=>c.show('note',blank()),'active')));return}
 // Pinned ones first, then by kind, so that house rules and contacts stay together.
 const place=x=>(x.pinned?0:10)+KINDS.findIndex(y=>y[0]===x.kind),grid=el(p,'div',null,'flat-grid');for(const x of [...all].sort((a,b)=>place(a)-place(b)))grid.append(note(c,x));view.append(grid);
}

// ---- meters --------------------------------------------------------------------------------------------------------------
const freshMeter=(x=null)=>({id:x?.id||'',name:x?.name||'',kind:x?.kind||'power',unit:x?.unit??'kWh',number:x?.number||'',place:x?.place||'',every:x?.every??1});
function meterForm(c){
 const {p,t,r}=c,d=r.form,k=c.kit();
 return c.editor(d.id?t('Zähler bearbeiten','Edit Meter'):t('Zähler anlegen','Add a Meter'),[k.part('',k.chips(t('Art','Kind'),METERS.map(x=>[x[0],t(x[1],x[2])]),v=>v===d.kind,v=>{const old=kind(METERS,d.kind),next=kind(METERS,v);if(!d.name||d.name===t(old[1],old[2]))d.name=v==='other'?'':t(next[1],next[2]);if(d.unit===old[3])d.unit=next[3];d.kind=v}),k.grid(k.field(t('Name','Name'),k.input('name','text',{maxLength:60,placeholder:t(kind(METERS,d.kind)[1],kind(METERS,d.kind)[2])})),k.field(t('Einheit','Unit'),k.input('unit','text',{maxLength:12})),k.field(t('Ablesen','Read the meter'),k.select('every',[[0,t('Ohne Erinnerung','No reminder')],[1,t('Jeden Monat','Every month')],[3,t('Alle drei Monate','Every three months')],[6,t('Alle sechs Monate','Every six months')],[12,t('Jedes Jahr','Every year')]])),k.field(t('Zählernummer (freiwillig)','Meter number (optional)'),k.input('number','text',{maxLength:60})),k.field(t('Wo hängt er? (freiwillig)','Where is it? (optional)'),k.input('place','text',{maxLength:80,placeholder:t('Zum Beispiel: Keller links','For example: basement, on the left')}))))],
  ()=>c.send({action:'meter_save',name:d.name.trim()||t(kind(METERS,d.kind)[1],kind(METERS,d.kind)[2]),kind:d.kind,unit:d.unit,number:d.number,place:d.place,every:Number(d.every),...(d.id?{id:d.id}:{})},t('Gespeichert.','Saved.')));
}
function readForm(c){
 const {p,t,r}=c,d=r.form,k=c.kit(),m=p.data.board.meters.find(x=>x.id===d.id),last=m?.readings[0];if(!m)return section(p,'');
 return c.editor(m.name+': '+t('Zählerstand eintragen','Enter a Reading'),[last?hint(p,t('Zuletzt ','Last ')+number(p,last.value)+' '+m.unit+' · '+displayDate(last.date)):null,k.part('',k.grid(k.field(t('Zählerstand','Reading')+(m.unit?' ('+m.unit+')':''),k.input('value','text',{inputMode:'decimal',autocomplete:'off'})),k.field(t('Abgelesen am','Read on'),k.input('date','date',{max:p.data.today}))),last?k.toggle('replaced',t('Neuer Zähler: beginnt wieder von vorn','New meter: starts again')):[])],
  ()=>{if(!/^\d+([.,]\d{1,3})?$/.test(d.value.trim()))return c.fail(t('Bitte die Zahl vom Zähler eintragen, zum Beispiel 1234,5.','Please enter the number on the meter, for example 1234.5.'));c.send({action:'meter_read',id:m.id,value:d.value.trim(),date:d.date,replaced:d.replaced},t('Eingetragen.','Recorded.'))},{saveName:t('Eintragen','Record')});
}
function meters(c,view){
 const {p,t,r}=c,all=p.data.board.meters;if(!all.length){view.append(emptyBox(p,t('Zählerstände im Blick','Keep an Eye on the Meters'),t('Strom, Gas oder Wasser: Trage den Stand ein, dann siehst du, wie viel ihr am Tag verbraucht, und hast ihn beim Umzug zur Hand.','Power, gas or water: enter the reading and you see how much you use per day, and you have it at hand when you move.'),button(p,t('Zähler anlegen','Add a Meter'),()=>c.show('meter',{...freshMeter(),name:t('Strom','Power')}),'active')));return}
 const grid=el(p,'div',null,'flat-grid');for(const m of all){
  const box=el(p,'section',null,'care-section flat-meter'),head=el(p,'div',null,'poll-head'),copy=el(p,'div',null,'care-copy'),last=m.readings[0];box.dataset.meter=m.id;copy.append(own(el(p,'h2',m.name)));if(m.number||m.place)copy.append(own(el(p,'small',[m.number,m.place].filter(Boolean).join(' · '))));if(m.due)copy.append(el(p,'small',t('Bitte ablesen','Time for a reading'),'care-late'));
  head.append(copy,more(p,t,m.name,[menu(p,t('Bearbeiten','Edit'),'edit',()=>c.show('meter',freshMeter(m))),removeButton(p,t('Löschen','Delete'),async()=>{if(await p.confirmDialog(t('Diesen Zähler mit allen Ständen löschen?','Delete this meter with all readings?')+'\n'+m.name))c.send({action:'meter_delete',id:m.id},t('Gelöscht.','Deleted.'))})]));box.append(head);
  const shown=m.readings.slice(0,r.open.has(m.id)?60:3);for(const x of shown)box.append(row(p,[own(el(p,'strong',number(p,x.value)+' '+m.unit)),el(p,'small',displayDate(x.date)+(x.actor?' · '+x.actor:'')),x.per_day!==null?(el(p,'small',t('Verbraucht ','Used ')+number(p,x.used,1)+' '+m.unit+', '+t('am Tag ','per day ')+number(p,x.per_day,2)+' '+m.unit)):x.replaced?el(p,'small',t('Neuer Zähler','New meter')):null],[more(p,t,displayDate(x.date),[removeButton(p,t('Löschen','Delete'),async()=>{if(await p.confirmDialog(t('Diesen Zählerstand löschen?','Delete this reading?')+'\n'+number(p,x.value)+' '+m.unit))c.send({action:'meter_read_delete',id:m.id,reading:x.id},t('Gelöscht.','Deleted.'))})])]));
  if(!last)box.append(el(p,'p',t('Noch kein Stand eingetragen.','No reading yet.'),'caption'));const add=button(p,t('Stand eintragen','Enter Reading'),()=>c.show('read',{id:m.id,value:'',date:p.data.today,replaced:false}),m.due||!last?'active':'');label(add,t('Stand eintragen','Enter Reading')+': '+m.name);
  box.append(foot(p,add,m.readings.length>3?button(p,r.open.has(m.id)?t('Weniger zeigen','Show Less'):t('Alle Stände','All Readings'),()=>{if(!r.open.delete(m.id))r.open.add(m.id);p.render()}):null));grid.append(box);
 }view.append(grid);
}
export const page=flatPage({id:'board',title:['Pinnwand','Board'],parts:[['notes',['Zettel','Notes']],['meters',['Zählerstände','Meters']]],fresh:()=>({secret:null}),
 head:c=>{const {p,t,r}=c,m=r.part==='meters',none=m?!p.data.board.meters.length:!p.data.board.notes.length;return none?{}:{add:m?[t('+ Zähler','+ Meter'),()=>c.show('meter',freshMeter())]:[t('+ Zettel','+ Note'),()=>c.show('note',blank())]}},
 views:{notes,meters},forms:{note:noteForm,meter:meterForm,read:readForm,start_add:()=>['note',blank()]}});
