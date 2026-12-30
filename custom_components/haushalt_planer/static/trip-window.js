// The small windows of the trips page: one more thing for the list, the hours of the stay, whom to call.
// They ask what is needed and stay out of the way otherwise. The page below is drawn again when they close.
import {el,button} from './wall-widgets.js?v=0.93.0-beta.7';
import {displayDate} from './design-system.js?v=0.93.0-beta.7';
import {fields,fold,hint} from './page-kit.js?v=0.93.0-beta.7';
import {label,own,ownChoices,personName,plus} from './flat-cards.js?v=0.93.0-beta.7';
import {face,speech} from './flat-parts.js?v=0.93.0-beta.7';
import {serverMessage} from './server-messages.js?v=0.93.0-beta.7';
import {contactFields,stayFields} from './trip-stay.js?v=0.93.0-beta.7';
import {micInField} from './dictation.js?v=0.93.0-beta.7';
import {GROUPS,HOME,ITEMS,KINDS,PHASES,TRANSPORT,WEATHER,itemName} from './trips-words.js?v=0.93.0-beta.7';

/** build(k,d,w) returns the rows. w.draw() draws them again, w.save(payload,then) sends and closes, unless then says what to do. */
export function askWindow(p,t,{title,draft,build,save,saveName=t('Speichern','Save'),more=null,cls='',closed=null}){
 if(p.activeDialog||p.busy||!p.isConnected)return;
 const dialog=el(p,'dialog',null,'app-dialog trip-window'+(cls?' '+cls:'')),form=el(p,'form'),before=p.shadowRoot.activeElement,mark=before?.dataset?.tripOpen,r={dirty:false,error:'',note:'',open:new Set(),map:{}};form.noValidate=true;
 let done=false,busy=false;
 const finish=()=>{if(done)return;done=true;p.activeDialog=null;try{dialog.close()}catch{}dialog.remove();if(p.dialogRenderPending){p.dialogRenderPending=false;if(p.isConnected)p.render()}
  (before?.isConnected?before:mark?p.shadowRoot.querySelector('[data-trip-open="'+mark+'"]'):null)?.focus({preventScroll:true});closed?.()};
 // The fields write into the draft of this window, and only this window is drawn again.
 const inside={ownerDocument:p.ownerDocument,shadowRoot:dialog,render:()=>draw(),get hass(){return p.hass},get data(){return p.data},request:(...x)=>p.request(...x),isConnected:true},k=fields(inside,r,draft,'trip-window');
 const w={r,draft,c:{p:inside,t,r:Object.assign(r,{form:draft})},draw:()=>draw(),finish,fail:text=>{r.error=text;r.note='';draw();dialog.querySelector('.error')?.scrollIntoView?.({block:'nearest'})},
  async send(payload,{stay=null}={}){
   if(busy||p.busy)return;busy=true;p.busy=true;r.error='';r.note='';draw();
   try{p.data=await p.request('change',payload);p.error='';p.notice='';p.dialogRenderPending=true;busy=p.busy=false;if(stay){r.dirty=false;stay();draw()}else finish()}
   catch(e){busy=p.busy=false;w.fail(serverMessage(p,e))}
  }};
 function draw(){
  if(done)return;const say=typeof saveName==='function'?saveName(w):saveName,top=dialog.scrollTop,head=el(p,'h2',title);head.id='trip-window-title';head.tabIndex=-1;const row=el(p,'div',null,'dialog-actions'),ok=say?el(p,'button',say,'active'):null;if(ok){ok.type='submit';ok.disabled=busy}
  const extra=more?.(w);if(extra)extra.disabled=busy;row.append(...[extra||button(p,t('Abbrechen','Cancel'),finish),ok].filter(Boolean));
  const note=el(p,'p',null,'trip-window-note');if(r.note)note.append(el(p,'span',r.note),' ',own(el(p,'span',r.said||'')));note.setAttribute('role','status');const error=r.error?[Object.assign(el(p,'p',r.error,'error'),{role:'alert'})]:[];
  const top_=el(p,'div',null,'trip-window-head');top_.append(head);if(extra){const x=button(p,'×',finish);label(x,t('Schließen','Close'));top_.append(x)}
  form.replaceChildren(top_,...build(k,draft,w).flat().filter(Boolean),note,...error,row);dialog.scrollTop=top;
 }
 dialog.setAttribute('aria-labelledby','trip-window-title');for(const type of ['click','input','change','keydown'])dialog.addEventListener(type,e=>e.stopPropagation());
 dialog.addEventListener('cancel',e=>{e.preventDefault();finish()});dialog.addEventListener('close',finish);form.addEventListener('submit',e=>{e.preventDefault();if(!busy)save(w)});
 p.activeDialog={element:dialog,finish};dialog.append(form);p.shadowRoot.append(dialog);draw();try{dialog.showModal()}catch{finish();return}
 // On a phone the keyboard would hide half of the questions, so it opens only when somebody taps the field.
 const wide=p.ownerDocument.defaultView.matchMedia?.('(pointer:fine)')?.matches;(wide?form.querySelector('input,select'):form.querySelector('#trip-window-title'))?.focus?.({preventScroll:true});return w;
}

const plain=s=>String(s||'').trim().toLowerCase();
/** What of the catalogue fits to what was typed, without what is on the list already. */
export function ideas(say,trip,phase,typed){
 const have=new Set(trip.items.map(i=>i.key||plain(i.text))),wish=plain(typed.split(/[,;\n]/).pop());
 return Object.keys(ITEMS).filter(key=>!have.has(key)&&(wish.length>1||HOME[key].phase===phase)).map(key=>({key,name:say(...ITEMS[key])})).filter(x=>!have.has(plain(x.name))&&(!wish||plain(x.name).includes(wish)&&plain(x.name)!==wish));
}
/** The kind of a thing, if the catalogue knows a word like it. */
export function kindOf(say,typed){const wish=plain(typed);if(wish.length<3)return '';const all=Object.keys(ITEMS).map(key=>[plain(say(...ITEMS[key])),HOME[key].group]),hit=all.find(x=>x[0]===wish)||all.find(x=>x[0].split(/[\s,]+/).includes(wish))||(wish.length>4?all.find(x=>x[0].includes(wish)):null);return hit?.[1]||''}

/** One more thing for the list, or another look at one that is there. */
export async function itemWindow(p,t,trip,{item=null,phase='pack',person='',group='other'}={}){
 const say=await speech(p,t),text=item?itemName(say,item):'',names=list=>list.map(x=>[x[0],t(x[1],x[2])]);
 const draft={text,key:'',group:item?.group||group,phase:item?.phase||phase,people:item?[item.person].filter(Boolean):[person].filter(Boolean),qty:item?.qty||0,private:!!item?.private,taker:item?.taker||''},r={chosen:!!item||group!=='other',kept:!item&&group!=='other'};
 const read=()=>draft.key?[]:item?[draft.text.trim()].filter(Boolean):draft.text.split(/[,;\n]/).map(x=>x.trim()).filter(Boolean);
 const send=(w,stay)=>{
  const words=read();if(!words.length&&!draft.key)return w.fail(t('Bitte einen Namen eintragen.','Please enter a name.'));const rest={group:draft.group,phase:draft.phase,qty:draft.qty,private:draft.private};
  if(item)return w.send({action:'trip_item_edit',id:trip.id,item:item.id,...rest,person:draft.people[0]||'',...(draft.people.length||draft.private?{}:{taker:draft.taker}),...(draft.text.trim()===text?{}:{text:draft.text.trim()})});
  const said=draft.key?draft.text:words.join(', ');
  return w.send({action:'trip_item_add',id:trip.id,...rest,people:draft.people,...(draft.people.length||draft.private||!draft.taker?{}:{taker:draft.taker}),...(draft.key?{key:draft.key}:{words})},stay?{stay:()=>{w.r.note=t('Steht auf der Liste:','On the list:');w.r.said=said;Object.assign(draft,{text:'',key:'',qty:0,private:false});if(!r.kept)draft.group=group;draft.taker='';r.chosen=!!r.kept}}:{});
 };
 return askWindow(p,t,{title:item?t('Eintrag bearbeiten','Edit Entry'):phase==='pack'?t('Was muss noch mit?','What else has to come along?'):t('Woran musst du denken?','What do you have to think of?'),draft,saveName:item?t('Speichern','Save'):t('Hinzufügen','Add'),save:w=>send(w,false),
  more:item?null:w=>{const b=button(p,t('Hinzufügen und weiter','Add and Continue'),()=>send(w,true));b.dataset.tripNext='';return b},
  build:(k,d,w)=>{
   const fresh=(p.data.trips.rows||[]).find(x=>x.id===trip.id)||trip,input=k.input('text','text',{maxLength:300,autocomplete:'off',enterKeyHint:'done',placeholder:d.phase==='pack'?t('Zum Beispiel: Kopfhörer','For example: headphones'):t('Zum Beispiel: Schlüssel abgeben','For example: hand over the keys')}),tips=el(p,'div',null,'care-chips trip-ideas'),group=k.select('group',names(GROUPS));
   const tip=()=>{tips.replaceChildren(...(item||d.key?[]:ideas(say,fresh,d.phase,d.text).slice(0,7)).map(x=>{const b=button(p,x.name,()=>{const at=HOME[x.key];Object.assign(d,{key:x.key,text:x.name,group:at.group,phase:at.phase});if(at.each&&!d.people.length&&fresh.people.length)d.people=[...fresh.people];r.chosen=true;w.r.dirty=true;w.r.error='';w.draw()});b.dataset.tripIdea=x.key;return b}));tips.hidden=!tips.childElementCount};
   input.addEventListener('input',()=>{d.key='';if(!r.chosen){d.group=kindOf(say,d.text)||'other';group.value=d.group}tip()});group.addEventListener('change',()=>{r.chosen=r.kept=true});label(tips,t('Vorschläge','Suggestions'));tips.setAttribute('role','group');tip();
   const amount=el(p,'div',null,'trip-amount'),out=el(p,'output',d.qty||'–'),step=n=>{d.qty=Math.min(999,Math.max(0,d.qty+n));out.textContent=d.qty||'–';less.disabled=!d.qty},less=button(p,'−',()=>step(-1)),plus=button(p,'+',()=>step(d.qty?1:2));less.disabled=!d.qty;label(less,t('Weniger','Less'));label(plus,t('Mehr','More'));out.setAttribute('aria-live','polite');amount.append(less,out,plus);amount.setAttribute('role','group');label(amount,t('Anzahl','Amount'));
   const flip=id=>{d.people=!id?[]:item?[id]:d.people.includes(id)?d.people.filter(x=>x!==id):[...d.people,id]},line=(name,node,help='')=>{const n=el(p,'div',null,'trip-ask');n.append(el(p,'span',name,'trip-ask-name'),node);if(help)n.append(el(p,'small',help));return n};
   const short=(...x)=>{const g=k.grid(...x);g.classList.add('trip-short');return g},what=k.field(t('Was?','What?'),input,item?'':t('Mehrere Dinge kannst du mit Komma trennen.','Separate several things with a comma.'));micInField(p,t,input,{over:true});
   return [what,tips,
    fresh.people.length?line(t('Für wen?','For whom?'),k.chips(t('Für wen?','For whom?'),[['',t('Für alle zusammen','For everybody together')],...fresh.people.map(id=>[id,personName(p,id)])],id=>id?d.people.includes(id):!d.people.length,flip,id=>id?face(p,id):null),d.people.length>1?t('Jede Person bekommt ihren eigenen Haken.','Everybody gets a tick of their own.'):''):null,
    fresh.people.length>1&&!d.people.length&&!d.private?k.field(t('Wer kümmert sich darum?','Who takes care of it?'),ownChoices(k.select('taker',[['',t('Noch offen','Still open')],...fresh.people.map(id=>[id,personName(p,id)])]))):null,
    short(line(t('Wie viele?','How many?'),amount),k.field(t('Wohin damit?','Where does it belong?'),group),k.field(t('Wann?','When?'),k.select('phase',names(PHASES),true))),
    ...k.toggle('private',t('Nur für mich sichtbar','Only visible to me'),t('Zum Beispiel ein Geschenk. Auch Admins sehen es hier nicht.','For example a present. Administrators do not see it here either.'))];
  }});
}

// ---- a place of the trip: the main stay or a stopover -----------------------------------------------------------------------------
/** Where a change of this place goes to. */
export const placeCall=(x,y)=>y.stop?{action:'trip_stop_save',id:x.id,stop:y.id}:{action:'trip_save',id:x.id};
/** From when, until when. */
export const hoursWindow=(p,t,x,y)=>askWindow(p,t,{title:t('Check-in und Check-out','Check-In and Check-Out'),draft:{checkin:y.checkin||'',checkout:y.checkout||''},save:w=>w.send({...placeCall(x,y),checkin:w.draft.checkin,checkout:w.draft.checkout}),
 build:k=>[k.grid(k.field(t('Check-in ab','Check-In From'),k.input('checkin','time')),k.field(t('Check-out bis','Check-Out Until'),k.input('checkout','time')))]});

const CONTACT=['host','phone','email','host_address','booking','link'],PLACE=['stay','place','address','geo','checkin','checkout',...CONTACT];
const pick=(d,keys)=>Object.fromEntries(keys.map(key=>[key,d[key]??(key==='geo'?null:'')]));
/** What the suggestions for the list depend on. It can wait until the trip exists. */
export const kindWindow=(p,t,x)=>askWindow(p,t,{title:t('Was habt ihr vor?','What Are You Up To?'),draft:{kinds:[...x.kinds],transport:x.transport,weather:[...x.weather],abroad:x.abroad,laundry:x.laundry},save:w=>{const d=w.draft;return w.send({action:'trip_save',id:x.id,kinds:d.kinds,transport:d.transport,weather:d.weather,abroad:d.abroad,laundry:d.laundry})},
 build:(k,d)=>[hint(p,t('Danach richtet sich, was Alltagshub für die Packliste vorschlägt.','This decides what Alltagshub suggests for the packing list.')),...kindFields(p,t,k,d)]});
const swap=(list,v)=>list.includes(v)?list.filter(x=>x!==v):[...list,v],named=(t,list)=>list.map(x=>[x[0],t(x[1],x[2])]);
export const kindFields=(p,t,k,d)=>[k.chips(t('Was habt ihr vor?','What are you up to?'),named(t,KINDS),x=>d.kinds.includes(x),x=>{d.kinds=swap(d.kinds,x)}),k.field(t('Womit reist ihr?','How do you travel?'),k.select('transport',named(t,TRANSPORT))),
 (()=>{const n=el(p,'div',null,'trip-ask'),name=t('Wie wird das Wetter?','What will the weather be like?');n.append(el(p,'span',name,'trip-ask-name'),k.chips(name,named(t,WEATHER),x=>d.weather.includes(x),x=>{d.weather=swap(d.weather,x)}));return n})(),
 ...k.toggle('abroad',t('Es geht ins Ausland','We go abroad')),...k.toggle('laundry',t('Dort können wir waschen','We can do laundry there'),t('Dann reicht Kleidung für fünf Tage.','Then clothes for five days are enough.'))];
export const contactWindow=(p,t,x,y)=>askWindow(p,t,{title:t('Kontakt und Buchung','Contact and Booking'),draft:pick(y,CONTACT),save:w=>w.send({...placeCall(x,y),...pick(w.draft,CONTACT)}),build:k=>[contactFields(t,k)]});
export const stayWindow=(p,t,x,y)=>askWindow(p,t,{title:t('Wo schlaft ihr?','Where Do You Stay?'),draft:pick(y,PLACE),save:w=>w.send({...placeCall(x,y),...pick(w.draft,PLACE)}),build:(k,d,w)=>stayFields(w.c,k,{town:true})});

const nights=(a,b)=>Math.round((Date.parse(b+'T12:00:00Z')-Date.parse(a+'T12:00:00Z'))/864e5);
/** Two small fields next to each other, also on a phone. */
const short=n=>{n.classList.add('trip-short');return n};
/** One night on the way there or back, or the next place of a round trip. */
export function stopWindow(p,t,x,y=null){
 const today=p.data.today,way=when=>when==='there'?[plus(x.start,-1),x.start]:when==='back'?[x.end,plus(x.end,1)]:[x.start,plus(x.start,1)],first=x.start>today?'there':'back';
 const draft=y?{...pick(y,PLACE),start:y.start,end:y.end}:{...pick({},PLACE),when:first,start:way(first)[0],end:way(first)[1]};
 return askWindow(p,t,{title:y?t('Zwischenstopp bearbeiten','Edit Stopover'):t('Zwischenstopp','Stopover'),draft,
  save:w=>{const d=w.draft;if(![d.stay,d.place,d.address].some(v=>v.trim()))return w.fail(t('Bitte einen Ort oder eine Unterkunft eintragen.','Please enter a place or where you stay.'));if(!d.start)return w.fail(t('Bitte den Tag der Ankunft eintragen.','Please enter the day you arrive.'));if(d.end&&d.end<d.start)return w.fail(t('Ihr fahrt weiter, bevor ihr ankommt.','You leave before you arrive.'));return w.send({action:'trip_stop_save',id:x.id,...(y?{stop:y.id}:{}),...pick(d,PLACE),start:d.start,end:d.end||d.start})},
  build:(k,d,w)=>{
   const said=el(p,'p',null,'care-hint'),tell=()=>{said.replaceChildren();if(!d.start)return;const end=d.end||d.start,n=nights(d.start,end);if(n<0)return;const a=d.start<x.start?d.start:x.start,b=end>x.end?end:x.end;said.append(el(p,'span',n?n+' '+(n===1?t('Nacht','night'):t('Nächte','nights')):t('Ohne Übernachtung','Without a night')),...(!y&&(a!==x.start||b!==x.end)?[' · ',el(p,'span',t('Eure Reise geht dann','Your trip then runs')+' '+displayDate(a)+' '+t('bis','to')+' '+displayDate(b))]:[]))};
   const start=k.input('start','date',{required:true}),end=k.input('end','date',{min:d.start});start.addEventListener('change',()=>{end.min=d.start;if(!d.end||d.end<d.start){d.end=plus(d.start,1);end.value=d.end}tell()});end.addEventListener('change',tell);said.setAttribute('role','status');tell();
   return [y?null:k.chips(t('Wann?','When?'),[['there',t('Hinweg','Outbound')],['mid',t('Unterwegs','Along the Way')],['back',t('Rückweg','Return')]],v=>d.when===v,v=>{d.when=v;[d.start,d.end]=way(v)}),short(k.grid(k.field(t('Ankunft am','Arriving on'),start),k.field(t('Weiterfahrt am','Leaving on'),end))),said,...stayFields(w.c,k,{town:true})];
  }});
}

/** When they want to be there. Turning it on is the consent to ask Waze. */
export function driveWindow(p,t,x,y){
 const long=(x.stations||[]).length>1;
 return askWindow(p,t,{title:t('Abfahrt berechnen','Work Out When to Leave'),draft:{arrive:y.arrive_at||y.checkin||'',pause:y.pause??-1},saveName:x.drive?t('Speichern','Save'):t('Berechnen','Work It Out'),
 save:w=>w.draft.arrive?w.send({...placeCall(x,y),arrive_at:w.draft.arrive===y.checkin?'':w.draft.arrive,pause:Number(w.draft.pause),drive:true}):w.fail(t('Bitte eintragen, wann ihr da sein wollt.','Please enter when you want to be there.')),
 build:k=>[y.stop||long?el(p,'p',null,'trip-ask-name').appendChild(own(el(p,'span',y.stay||y.place||y.address||x.title))).parentNode:null,k.grid(k.field(t('Wann wollt ihr da sein?','When do you want to be there?'),k.input('arrive','time'),y.checkin?t('Check-in ab: ','Check-in from: ')+y.checkin:''),k.field(t('Pausen','Rest stops'),k.select('pause',[[-1,t('15 Minuten je 2 Stunden','15 minutes every 2 hours')],[0,t('Keine','None')],...[15,30,45,60,90,120].map(n=>[n,n+' '+t('Minuten','minutes')])]))),
  x.drive?null:hint(p,t('Dafür fragt dein Home Assistant bei Waze nach der Fahrzeit. Waze bekommt nur euer Zuhause, eure Stationen und die Uhrzeit.','Your Home Assistant asks Waze for the driving time. Waze only gets your home, your stops and the hour.'))]});
}

// ---- rentals ------------------------------------------------------------------------------------------------------------------------
export const RENT=[['car','Mietwagen','Rental Car'],['bike','Leihräder','Rental Bikes'],['boat','Boot','Boat'],['ski','Skiverleih','Ski Rental'],['other','Anderes','Something Else']];
const RENTAL=['name','address','back_address','start_at','end_at','note',...CONTACT.filter(key=>key!=='host_address')];
export function rentalWindow(p,t,x,y=null){
 const main=(x.stations||[]).find(z=>!z.stop)||{start:x.start,end:x.end},draft={...pick(y||{},RENTAL),kind:y?.kind||'car',start:y?.start||(main.start<p.data.today?p.data.today:main.start),end:y?.end||main.end};
 return askWindow(p,t,{title:y?t('Verleih bearbeiten','Edit Rental'):t('Mietwagen, Räder und mehr','Rental Car, Bikes and More'),draft,
  save:w=>{const d=w.draft;if(d.kind==='other'&&!d.name.trim())return w.fail(t('Bitte einen Namen eintragen.','Please enter a name.'));if(!d.start)return w.fail(t('Bitte den Tag der Abholung eintragen.','Please enter the day you collect it.'));if(d.end&&d.end+d.end_at<d.start+(d.end_at?d.start_at:''))return w.fail(t('Die Rückgabe liegt vor der Abholung.','You bring it back before you collect it.'));return w.send({action:'trip_rental_save',id:x.id,...(y?{rental:y.id}:{}),...pick(d,RENTAL),kind:d.kind,start:d.start,end:d.end||d.start})},
  build:(k,d,w)=>{
   const start=k.input('start','date',{required:true}),end=k.input('end','date',{min:d.start});start.addEventListener('change',()=>{end.min=d.start;if(!d.end||d.end<d.start){d.end=d.start;end.value=d.start}});
   const more=fold(p,t('Kontakt und Buchung','Contact and Booking'),w.r.open.has('more')||!!(d.phone||d.email||d.booking||d.link||d.back_address||d.note),k.grid(k.field(t('Telefon','Phone'),k.input('phone','tel',{maxLength:40})),k.field(t('E-Mail','Email'),k.input('email','email',{maxLength:120,autocomplete:'off'})),k.field(t('Buchungsnummer','Booking number'),k.input('booking','text',{maxLength:60,autocomplete:'off'})),k.field(t('Link zur Buchung','Link to the booking'),k.input('link','url',{maxLength:500,placeholder:'https://'})),k.field(t('Rückgabe an einem anderen Ort','Bring it back somewhere else'),k.input('back_address','text',{maxLength:200,autocomplete:'off'})),k.field(t('Notiz','Note'),k.input('note','text',{maxLength:300,placeholder:t('Zum Beispiel: vollgetankt zurückgeben','For example: bring it back with a full tank')}))));
   more.addEventListener('toggle',()=>{more.open?w.r.open.add('more'):w.r.open.delete('more')});
   return [k.chips(t('Was mietet ihr?','What do you rent?'),RENT.map(z=>[z[0],t(z[1],z[2])]),v=>d.kind===v,v=>{d.kind=v}),d.kind==='other'||d.name?k.field(t('Was genau?','What exactly?'),k.input('name','text',{maxLength:60})):null,
    short(k.grid(k.field(t('Abholen am','Collect on'),start),k.field(t('Uhrzeit','Time'),k.input('start_at','time')),k.field(t('Zurückgeben am','Bring back on'),end),k.field(t('Uhrzeit','Time'),k.input('end_at','time')))),
    k.field(t('Anbieter','Rental company'),k.input('host','text',{maxLength:80,autocomplete:'off'})),k.field(t('Adresse','Address'),k.input('address','text',{maxLength:200,autocomplete:'off',placeholder:t('Straße und Hausnummer, Ort','Street and number, town')})),more,y?null:hint(p,t('Am Abend davor erinnert euch Alltagshub ans Abholen und Zurückgeben. Führerschein, Kreditkarte oder Helm kommen auf die Packliste.','Alltagshub reminds you the evening before to collect it and to bring it back. Driving licence, credit card or helmet go on the packing list.'))];
  }});
}

