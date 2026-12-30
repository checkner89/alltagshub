// Settings, Integrations: which service looks for a vet, and the emergency service of the home region.
import {el,button} from './wall-widgets.js?v=0.93.0-beta.7';
import {serverMessage} from './server-messages.js?v=0.93.0-beta.7';
import {openSetting} from './settings-guide.js?v=0.93.0-beta.7';

const PRICES='https://developers.google.com/maps/documentation/places/web-service/usage-and-billing',NORDRHEIN='https://www.tieraerztekammer-nordrhein.de/tieraerzte/tieraerztlicher-notdienst/';
const records=new WeakMap();
function record(p){const scope=JSON.stringify([p.hass?.user?.id,p.accessEpoch]);let r=records.get(p);if(r?.scope!==scope){r={scope,status:null,draft:null,busy:false,error:'',saved:false};records.set(p,r)}return r}
const DRAFT=x=>({provider:x.provider,key:'',region:x.region,phone:x.phone,link:x.link,confirmed:false});

export function vetSettings(p,t,host,changed){
 const r=record(p),draw=()=>{if(host.isConnected)show()},link=(text,href)=>{const a=el(p,'a',text);a.href=href;a.target='_blank';a.rel='noopener noreferrer';return a};
 async function load(){try{r.status=await p.request('vet',{action:'status'});r.draft=DRAFT(r.status);r.error=''}catch(e){r.error=serverMessage(p,e)}draw()}
 async function save(){
  if(r.busy)return;r.busy=true;r.error='';r.saved=false;draw();const d=r.draft;
  try{r.status=await p.request('vet',{action:'configure',...d,key:d.key.trim(),region:d.region.trim(),phone:d.phone.trim(),link:d.link.trim(),...(p.token?{unlock:p.token}:{})});r.draft=DRAFT(r.status);r.saved=true}catch(e){r.error=serverMessage(p,e)}
  r.busy=false;draw();changed?.(r.status);
 }
 function show(){
  if(p.data?.preferences?.pets_enabled!==true){host.replaceChildren(el(p,'p',t('Schalte zuerst das Modul Haustiere ein und speichere.','First switch on the pets module and save.')),button(p,t('Zu den Modulen','Go to the Modules'),()=>{if(!p.busy)openSetting(p,'general','modules','[data-pref="pets_enabled"]')}));return}
  if(!r.draft){host.replaceChildren(r.error?Object.assign(el(p,'p',r.error,'error'),{role:'alert'}):el(p,'p',t('Wird geladen …','Loading …')),...(r.error?[button(p,t('Erneut versuchen','Try Again'),load)]:[]));return}
  const d=r.draft,field=(name,key,attrs={},help='')=>{const l=el(p,'label',null,'server-field'),i=el(p,'input');Object.assign(i,{type:'text',autocomplete:'off',value:d[key]},attrs);i.dataset.vetField=key;i.disabled=r.busy;i.addEventListener('input',e=>{e.stopPropagation();d[key]=i.value;r.saved=false;ready()});i.addEventListener('change',e=>e.stopPropagation());l.append(el(p,'span',name),i);if(help)l.append(el(p,'small',help));return l};
  const pick=el(p,'fieldset',null,'vet-service');pick.append(el(p,'legend',t('Welcher Dienst soll suchen?','Which service should search?')));
  for(const [id,name,about] of [['off',t('Aus','Off'),t('Es wird nichts abgefragt. Notdienst und eure Praxis bleiben sichtbar.','Nothing is requested. The emergency service and your own vet stay visible.')],['osm','OpenStreetMap',t('Ohne Konto und ohne Schlüssel. Bei vielen Praxen fehlen die Öffnungszeiten.','No account and no key. The opening hours of many vets are missing.')],['google','Google Places',t('Meist mit Öffnungszeiten. Ihr braucht einen eigenen Schlüssel, Google kann die Suche berechnen.','Mostly with opening hours. You need a key of your own, Google may charge for the search.')]]){
   const l=el(p,'label',null,'vet-service-row'),i=el(p,'input'),c=el(p,'span'),title=el(p,'strong',name);i.type='radio';i.name='vet-service';i.value=id;i.checked=d.provider===id;i.disabled=r.busy;if(id!=='off')title.dataset.noI18n='';c.append(title,el(p,'small',about));
   i.addEventListener('change',e=>{e.stopPropagation();d.provider=id;d.confirmed=false;r.saved=false;r.error='';show();host.querySelector('input[value="'+id+'"]')?.focus({preventScroll:true})});l.append(i,c);pick.append(l)}
  const parts=[pick],news=d.provider!=='off'&&d.provider!==r.status.provider;
  if(d.provider==='google'){
   const steps=el(p,'ol',null,'step-help');for(const text of [t('Lege in der Google Cloud ein Projekt mit Abrechnung an und schalte dort „Places API (New)“ frei.','Create a project with billing in the Google Cloud and enable "Places API (New)" there.'),t('Erstelle einen API-Schlüssel und beschränke ihn auf „Places API (New)“.','Create an API key and restrict it to "Places API (New)".'),t('Setze dort eine Obergrenze für die Anfragen pro Tag, damit keine unerwarteten Kosten entstehen.','Set a limit for the requests per day there, so that no unexpected costs arise.')])steps.append(el(p,'li',text));
   const cost=el(p,'p',null,'vet-cost');cost.append(el(p,'span',t('Google rechnet nach den abgefragten Angaben ab. Öffnungszeiten und Telefonnummer gehören zu einer teureren Stufe. Jedes Suchen, Aktualisieren und Erweitern ist eine Anfrage. Preise und Freimengen legt Google fest und kann sie ändern.','Google charges by the details requested. Opening hours and phone number belong to a more expensive tier. Every search, refresh and wider search is one request. Google sets prices and free amounts and may change them.')),' ',link(t('Preise bei Google','Prices at Google'),PRICES));
   parts.push(steps,cost,field(t('API-Schlüssel','API key'),'key',{type:'password',maxLength:200,placeholder:r.status.has_key?t('Gespeichert','Saved'):''},r.status.has_key?t('Leer lassen, wenn der gespeicherte Schlüssel bleiben soll.','Leave empty to keep the saved key.'):t('Er bleibt in Home Assistant und wird nie angezeigt.','It stays in Home Assistant and is never shown.')));
  }
  if(news){const l=el(p,'label',null,'checkline'),i=el(p,'input');i.type='checkbox';i.checked=d.confirmed;i.disabled=r.busy;i.dataset.vetConfirm='';i.addEventListener('change',e=>{e.stopPropagation();d.confirmed=i.checked;ready()});l.append(i,el(p,'span',d.provider==='google'?t('Bei jeder Suche dürfen Suchpunkt und Umkreis an Google gehen.','With every search, the search point and radius may go to Google.'):t('Bei jeder Suche dürfen Suchpunkt und Umkreis an den öffentlichen Dienst Overpass gehen.','With every search, the search point and radius may go to the public service Overpass.')));parts.push(l,el(p,'p',t('Jede Person stimmt vor ihrer ersten Suche noch einmal selbst zu.','Everyone agrees once more before their own first search.'),'vet-cost'))}
  const help=el(p,'fieldset',null,'vet-help');help.append(el(p,'legend',t('Notdienst in eurer Heimatregion','Emergency service in your home region')),field(t('Region','Region'),'region',{maxLength:60,placeholder:t('z. B. Nordrhein','e.g. North Rhine')}),field(t('Telefon (optional)','Phone number (optional)'),'phone',{type:'tel',maxLength:40}),field(t('Internetseite (optional)','Website (optional)'),'link',{type:'url',maxLength:300,placeholder:'https://'}));
  if(!d.link&&!d.region)help.append(button(p,t('Für Nordrhein ausfüllen','Fill In for North Rhine'),()=>{d.region=t('Nordrhein','North Rhine');d.link=NORDRHEIN;r.saved=false;show()}));parts.push(help);
  if(r.error)parts.push(Object.assign(el(p,'p',r.error,'error'),{role:'alert'}));if(r.saved)parts.push(Object.assign(el(p,'p',t('Gespeichert.','Saved.'),'server-good'),{role:'status'}));
  const ok=button(p,r.busy?t('Wird gespeichert …','Saving …'):t('Speichern','Save'),save,'active'),row=el(p,'div',null,'server-actions');ok.dataset.vetSave='';row.append(ok);host.replaceChildren(...parts,row);
  function ready(){ok.disabled=r.busy||news&&!d.confirmed||d.provider==='google'&&!r.status.has_key&&!d.key.trim()}ready();
 }
 show();if(!r.draft&&p.data?.preferences?.pets_enabled===true)load();
}
