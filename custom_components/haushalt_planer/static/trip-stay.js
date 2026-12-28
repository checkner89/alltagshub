// Where they stay: the fields for the form and the small windows, and looking up the address.
import {el,button} from './wall-widgets.js?v=0.92.0-beta.11';
import {fold,hint} from './page-kit.js?v=0.92.0-beta.11';
import {label,own} from './flat-cards.js?v=0.92.0-beta.11';
import {serverMessage} from './server-messages.js?v=0.92.0-beta.11';
import {coordinates,findPlace,mapView} from './trip-map.js?v=0.92.0-beta.11';

/** Whom to call when the key box does not open. */
export const contactFields=(t,k)=>k.grid(k.field(t('Name','Name'),k.input('host','text',{maxLength:80,autocomplete:'off',placeholder:t('Zum Beispiel: Familie Muster','For example: the Miller family')})),k.field(t('Telefon','Phone'),k.input('phone','tel',{maxLength:40})),k.field(t('E-Mail','Email'),k.input('email','email',{maxLength:120,autocomplete:'off'})),k.field(t('Adresse des Anbieters','Address of the host'),k.input('host_address','text',{maxLength:200,autocomplete:'off',placeholder:t('Falls ihr den Schlüssel woanders abholt','If you collect the key somewhere else')})),k.field(t('Buchungsnummer','Booking number'),k.input('booking','text',{maxLength:60,autocomplete:'off'})),k.field(t('Link zur Unterkunft oder Buchung','Link to the place or the booking'),k.input('link','url',{maxLength:500,placeholder:'https://'})));
// Where they stay. The address is looked up only when somebody taps the button, and the pin is kept with the trip.
export async function lookUp(c,at,words,found){
 const {p,r,t}=c;if(!words.trim()||at.finding)return;at.finding=true;at.trouble='';r.error='';at.hits=null;p.render();const asked=at.address;
 // Somebody who typed on meanwhile gets no pin for the address from before.
 try{const list=await findPlace(p,words);if(at.address!==asked);else if(list.length===1)found(list[0]);else at.hits=list}catch(e){at.trouble=serverMessage(p,e)||t('Die Adresssuche ist gerade nicht erreichbar.','The address search cannot be reached right now.')}
 at.finding=false;p.render();
}
export function hitList(c,at,found){
 const {p,t}=c,box=el(p,'div',null,'trip-hits');box.setAttribute('role','group');label(box,t('Gefundene Orte','Places Found'));
 for(const x of at.hits){const b=button(p,'',()=>{at.hits=null;found(x);p.render()});b.append(own(el(p,'span',x.name||x.address)));if(x.name)b.append(own(el(p,'small',x.address)));b.dataset.placeHit='';box.append(b)}
 return at.hits.length?box:Object.assign(el(p,'p',t('Dazu wurde nichts gefunden. Oft hilft es, nur Straße und Ort einzutragen.','Nothing found for this. It often helps to enter only the street and the town.'),'care-hint'),{role:'status'});
}
// The own words stay when they say more, for example when the map does not know the house number or names another part of the town.
const parts=s=>s.toLowerCase().match(/[\p{L}\p{N}]+/gu)||[];
export function stayFields(c,k,{town=false}={}){
 const {p,t,r}=c,d=r.form,use=x=>{d.geo=x.geo;d.trouble='';if(!coordinates(d.address)&&!parts(d.address).some(w=>!parts(x.name+' '+x.address).includes(w)))d.address=x.address;if(x.name&&!d.stay)d.stay=x.name;r.dirty=true};
 const address=k.input('address','text',{maxLength:200,autocomplete:'off',placeholder:t('Straße und Hausnummer, Ort','Street and number, town')}),look=el(p,'div',null,'trip-lookup'),draw=()=>{
  const b=button(p,d.finding?t('Wird gesucht …','Looking …'):t('Auf der Karte finden','Find on the Map'),()=>lookUp(c,d,d.address||[d.stay,d.place].filter(Boolean).join(', '),use));b.dataset.placeFind='';b.disabled=!!d.finding;
  look.replaceChildren(...(d.geo?[Object.assign(el(p,'p',t('Auf der Karte gefunden. Passt die Stelle?','Found on the map. Is it the right spot?'),'trip-found'),{role:'status'}),placeMap(c,d)]:[b,hint(p,t('Dafür geht nur diese Adresse an OpenStreetMap. Ohne Karte kannst du sie einfach so speichern.','Only this address is sent to OpenStreetMap for that. You can also simply save it without a map.'))]),...(d.trouble?[Object.assign(el(p,'p',d.trouble,'error'),{role:'alert'})]:[]),...(d.hits&&!d.geo?[hitList(c,d,use)]:[]));
 };
 // Another address is another place, so the old pin goes at once.
 address.addEventListener('input',()=>{if(d.geo||d.hits||d.trouble){d.geo=null;d.hits=null;d.trouble='';draw()}});draw();
 const extra=fold(p,t('Kontakt und Buchung','Contact and Booking'),r.open.has('stay')||!!(d.phone||d.link||d.booking||d.host||d.email||d.host_address),contactFields(t,k));
 extra.addEventListener('toggle',()=>{extra.open?r.open.add('stay'):r.open.delete('stay')});
 return [k.field(t('Unterkunft (freiwillig)','Accommodation (optional)'),k.input('stay','text',{maxLength:80,placeholder:t('Zum Beispiel: Ferienhaus Seeblick','For example: Lakeview cottage')})),town?k.field(t('Ort (freiwillig)','Place (optional)'),k.input('place','text',{maxLength:80})):null,k.field(t('Genaue Adresse (freiwillig)','Exact address (optional)'),address),look,k.grid(k.field(t('Check-in ab (freiwillig)','Check-in from (optional)'),k.input('checkin','time')),k.field(t('Check-out bis (freiwillig)','Check-out until (optional)'),k.input('checkout','time'))),extra].filter(Boolean);
}
export const placeMap=(c,x,view=c.r.map)=>mapView(c.p,c.t,x.geo,x.stay||x.address||x.place||x.title||'',view);
