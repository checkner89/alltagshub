import {openSetting} from './settings-guide.js?v=0.93.0-beta.7';
import {spritmonitorStatus} from './vehicles-ui.js?v=0.93.0-beta.7';
import {serverStatus} from './home-server-ui.js?v=0.93.0-beta.7';
import {aiReady} from './ai-ui.js?v=0.93.0-beta.7';
import {chosenCalendars} from './calendar-ui.js?v=0.93.0-beta.7';
// The page Integrations: one row for every service, with its state at the edge. The groups themselves come from the
// panels and keep their fields and permissions. Rows of services that are set up elsewhere lead there.
const ICONS={
 'calendar-link':'M5 5h14v15H5zM5 10h14M9 3v4M15 3v4',integration:'M4 11l8-7 8 7v9H4zM9 14l2 2 4-4',automations:'M13 3 5 14h6l-1 7 8-11h-6z',
 spritmonitor:'M5 21V5a2 2 0 0 1 2-2h5a2 2 0 0 1 2 2v16M3 21h13M8 8h3M14 11h2a2 2 0 0 1 2 2v3a1.5 1.5 0 0 0 3 0V9l-3-3',
 'vet-search':'M12 20c-3 0-5-1.6-5-3.6C7 14 10 12 12 12s5 2 5 4.4c0 2-2 3.6-5 3.6zM5 9v2M9.5 5v2.5M14.5 5v2.5M19 9v2',
 ai:'M12 4l1.8 4.7L18.5 10.5l-4.7 1.8L12 17l-1.8-4.7L5.5 10.5l4.7-1.8zM18.5 16v4M16.5 18h4',
 tandoor:'M5 11h14v4a5 5 0 0 1-5 5h-4a5 5 0 0 1-5-5zM3 11h18M9 4v3M15 4v3',grocy:'M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8',
 sources:'M7 18a4 4 0 0 1-.5-8A6 6 0 0 1 18 9.5a4.2 4.2 0 0 1-.5 8.5zM12 12v3M12 17.5v.1',home:'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3Z',
 import:'M12 4v10M8 10l4 4 4-4M5 16v4h14v-4',finance:'M4 9l8-5 8 5zM6 10v7M10 10v7M14 10v7M18 10v7M4 20h16',connected:'M3 12l4-4 4 4v6H3zM13 12l4-4 4 4v6h-8z',diagnosis:'M4 13h4l2-6 4 11 2-5h4'
};
const GROUPS=[
 ['Home Assistant','Home Assistant',['calendar-link','integration','automations']],
 ['Künstliche Intelligenz','Artificial Intelligence',['ai']],
 ['Fahrzeuge','Vehicles',['spritmonitor']],
 ['Haustiere','Pets',['vet-search']],
 ['Rezepte & Vorräte','Recipes & Pantry',['tandoor','grocy']]
];
const svg=name=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+ICONS[name]+'"/></svg>';
// The search for a vet: which service, asked for once. The form itself is only fetched when somebody opens it.
const vets=new WeakMap();
function vetSearch(p,done){
 const scope=JSON.stringify([p.hass?.user?.id,p.accessEpoch]);let r=vets.get(p);if(r?.scope!==scope){r={scope,provider:''};vets.set(p,r)}
 if(done&&!r.asked&&p.data?.preferences?.pets_enabled===true){r.asked=true;p.request('vet',{action:'status'}).then(x=>{r.provider=x.provider;done()}).catch(()=>{})}
 return r.provider;
}
function vetForm(p,t,group){
 const host=group?.querySelector('[data-vet-search]:empty');if(!host)return;
 const open=()=>{if(host.dataset.loading||!group.open)return;host.dataset.loading='1';import('./vet-settings.js?v=0.93.0-beta.7').then(m=>m.vetSettings(p,t,host,x=>{vetSearch(p);vets.get(p).provider=x.provider;p.shadowRoot?.querySelector('[data-integration-state="vet-search"]')?.replaceWith(pill(p,t,'vet-search'))})).catch(()=>{delete host.dataset.loading;host.textContent=t('Das konnte nicht geladen werden. Bitte noch einmal öffnen.','This could not be loaded. Please open it again.')})};
 group.addEventListener('toggle',open);open();
}
/** The state of one service: [on, German, English]. Nothing for services without a state of their own. */
function stateOf(p,key){
 const prefs=p.draft?.preferences||p.data?.preferences||{};
 if(key==='integration')return prefs.ha_lists!==false?[true,'An','On']:[false,'Aus','Off'];
 if(key==='calendar-link'){const n=chosenCalendars(p);return n?[true,n===1?'1 Kalender':n+' Kalender',n===1?'1 calendar':n+' calendars',n]:[false,'Keiner gewählt','None chosen']}
 if(key==='ai')return prefs.ai_enabled!==true?[false,'Aus','Off']:aiReady(p)?[true,'An','On']:[false,'Anbieter fehlt','No service chosen'];
 if(key==='spritmonitor')return spritmonitorStatus(p)?[true,'Verbunden','Connected']:[false,'Nicht verbunden','Not connected'];
 if(key==='vet-search'){const x=vetSearch(p);return x?{google:[true,'Google Places','Google Places'],osm:[true,'OpenStreetMap','OpenStreetMap']}[x]||[false,'Aus','Off']:null}
 if(key==='tandoor'||key==='grocy'){const s=serverStatus(p,key);return !s?.enabled?[false,'Nicht verbunden','Not connected']:s.error?[false,'Bitte prüfen','Please check']:[true,'Verbunden','Connected']}
 return null;
}
function pill(p,t,key){
 const state=stateOf(p,key);if(!state)return null;const doc=p.ownerDocument,box=doc.createElement('span');box.className='integration-state'+(state[0]?' is-on':'');box.dataset.integrationState=key;
 // The number stands apart, so the word is found in every language.
 if(state[3]){const n=doc.createElement('span'),word=doc.createElement('span');n.textContent=state[3];n.dataset.noI18n='';word.textContent=t(state[1],state[2]).replace(/^\d+ /,'');box.append(n,' ',word)}else box.textContent=t(state[1],state[2]);
 return box;
}
export function refreshIntegrations(p,t){
 for(const old of p.shadowRoot?.querySelectorAll('[data-integration-state]')||[]){const next=pill(p,t,old.dataset.integrationState);if(next&&next.textContent!==old.textContent)old.replaceWith(next)}
}
export function arrangeIntegrations(p,t,parent,groups){
 const doc=p.ownerDocument,el=(tag,cls,text)=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n};
 const icon=key=>{const n=el('i','integration-icon');n.innerHTML=svg(key);n.setAttribute('aria-hidden','true');return n};
 parent.classList.add('integrations');
 const block=(title,nodes)=>{const box=el('div','integration-group');box.append(el('h3','settings-category',title),...nodes.map(n=>{if(n.localName!=='button')return n;const row=el('div','integration-row');row.append(n);return row}));parent.append(box)};
 for(const [de,en,keys] of GROUPS){
  const nodes=keys.map(k=>groups.get(k)).filter(Boolean);if(!nodes.length)continue;
  for(const node of nodes){const key=node.dataset.settingsGroup,summary=node.querySelector(':scope>summary');if(!summary||summary.querySelector('.integration-icon'))continue;
   // The state belongs to the text: beside it on a wide screen, below it on a phone.
   const text=summary.querySelector(':scope>span'),title=el('span','integration-title'),state=pill(p,t,key);title.append(...[...text.childNodes].filter(n=>n.nodeName!=='SMALL'));text.prepend(title);if(state)text.append(state);summary.prepend(icon(key));
  }
  block(t(de,en),nodes);
 }
 const prefs=p.data?.preferences||{},link=(key,name,hint,go)=>{
  const b=el('button','integration-link'),text=el('span');b.type='button';b.dataset.integrationLink=key;text.append(el('strong','',t(...name)),el('small','',t(...hint)));b.append(icon(key),text);
  b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();if(!p.busy)go()});return b;
 };
 block(t('An anderer Stelle eingerichtet','Set Up Elsewhere'),[
  link('sources',['Wetter, Warnungen & Produktdaten','Weather, Warnings & Product Data'],['Allgemein → Haushalt','General → Household'],()=>openSetting(p,'general','sources')),
  link('home',['Geräte, Licht & Ansagen','Devices, Lights & Voice'],['Allgemein → Haushalt','General → Household'],()=>openSetting(p,'general','home')),
  link('import',['Umzug aus anderen Apps','Moving from Other Apps'],['Allgemein → Daten & Sicherheit','General → Data & Security'],()=>openSetting(p,'general','import')),
  ...(prefs.connected_enabled===true?[link('connected',['Verbundene Haushalte','Connected Households'],['Eigene Seite','Its Own Page'],()=>openSetting(p,'connected',''))]:[])
 ]);
 // Looking for a mistake is not a connection. It stands at the end, below everything else.
 const check=groups.get('integration')?.querySelector('[data-action="platform-refresh"]');
 if(check){const holder=check.closest('.settings-integration-actions');check.className='integration-link';const text=el('span');text.append(el('strong','',check.textContent.trim()),el('small','',t('Prüfen, ob alles läuft','Check That Everything Works')));check.replaceChildren(icon('diagnosis'),text);block(t('Hilfe','Help'),[check]);if(holder&&!holder.children.length)holder.remove()}
 parent.addEventListener('change',()=>queueMicrotask(()=>refreshIntegrations(p,t)));
 spritmonitorStatus(p,()=>refreshIntegrations(p,t));
 vetSearch(p,()=>p.render());vetForm(p,t,groups.get('vet-search'));
 const prefsNow=p.data?.preferences||{};
 if(prefsNow.recipes_enabled!==false)serverStatus(p,'tandoor',()=>p.render());if(prefsNow.pantry_enabled!==false)serverStatus(p,'grocy',()=>p.render());
}
