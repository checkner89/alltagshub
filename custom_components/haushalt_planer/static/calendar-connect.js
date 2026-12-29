// How a calendar gets into Home Assistant, in plain steps. Alltagshub itself never asks for the account.
const el=(p,tag,text,cls)=>{const n=p.ownerDocument.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n};
// The same address Home Assistant uses for its own "add integration" links.
export function addIntegration(p,domain){const win=p.ownerDocument.defaultView;win.history.pushState(null,'','/config/integrations/dashboard/add?domain='+domain);win.dispatchEvent(new CustomEvent('location-changed',{detail:{replace:false}}))}
const WAYS=[
 {key:'apple',de:'Apple Kalender (iCloud)',en:'Apple Calendar (iCloud)',domain:'caldav',steps:[
  ['Melde dich auf account.apple.com an und öffne „Anwendungsspezifische Passwörter“. Lege dort eins an, zum Beispiel mit dem Namen Home Assistant.','Sign in at account.apple.com and open “App-Specific Passwords”. Create one there, for example named Home Assistant.'],
  ['Füge in Home Assistant die Integration „CalDAV“ hinzu. Adresse: https://caldav.icloud.com. Benutzername: die E-Mail-Adresse deines Apple Accounts. Passwort: das eben angelegte.','Add the integration “CalDAV” in Home Assistant. Address: https://caldav.icloud.com. User name: the email address of your Apple Account. Password: the one you just created.'],
  ['Wähle die Kalender danach hier aus. Neue Termine erscheinen dann auch auf iPhone, iPad und Mac. Ändern und löschen kannst du sie in der Kalender-App, Home Assistant bietet das für CalDAV noch nicht an.','Then choose the calendars here. New events then show up on iPhone, iPad and Mac as well. You change and delete them in the calendar app, Home Assistant does not offer that for CalDAV yet.']
 ]},
 {key:'google',de:'Google Kalender',en:'Google Calendar',domain:'google',steps:[
  ['Füge in Home Assistant die Integration „Google Kalender“ hinzu. Home Assistant führt dich durch die Anmeldung.','Add the integration “Google Calendar” in Home Assistant. Home Assistant guides you through signing in.'],
  ['Zum Eintragen braucht die Integration den Zugriff „Lesen und Schreiben“. Du findest ihn in ihren Optionen.','To add events, the integration needs “Read and write” access. You find it in its options.'],
  ['Wähle die Kalender danach hier aus.','Then choose the calendars here.']
 ]},
 {key:'local',de:'Ohne Apple und Google',en:'Without Apple and Google',domain:'local_calendar',steps:[
  ['Füge in Home Assistant die Integration „Lokaler Kalender“ hinzu und gib ihm einen Namen. Er bleibt ganz bei euch zu Hause.','Add the integration “Local Calendar” in Home Assistant and give it a name. It stays entirely in your home.'],
  ['Wähle ihn danach hier aus.','Then choose it here.']
 ]}
];
export function connectHelp(p,t,headed=true){
 const box=el(p,'div',null,'connect-guide'),admin=!!p.hass?.user?.is_admin;
 if(headed)box.append(el(p,'h3',t('Zuerst einen Kalender verbinden','Connect a Calendar First')));
 box.append(el(p,'p',t('Zum Eintragen braucht Alltagshub einen Kalender in Home Assistant, in den geschrieben werden darf.','To add events, Alltagshub needs a calendar in Home Assistant that allows writing.')+(admin?'':' '+t('Das richtet jemand mit Administratorrechten ein.','Someone with administrator rights sets this up.'))));
 for(const way of WAYS){
  const d=el(p,'details',null,'connect-guide-way');d.dataset.connectWay=way.key;d.append(el(p,'summary',t(way.de,way.en)));
  const steps=el(p,'ol',null,'step-help');for(const [de,en] of way.steps)steps.append(el(p,'li',t(de,en)));d.append(steps);
  if(admin){const b=el(p,'button',t('In Home Assistant hinzufügen','Add in Home Assistant'));b.type='button';b.addEventListener('click',e=>{e.stopPropagation();if(!p.busy)addIntegration(p,way.domain)});d.append(b)}
  box.append(d);
 }
 if(headed){const own=el(p,'button',t('Kalender auswählen','Choose Calendars'));own.type='button';own.className='active';own.addEventListener('click',e=>{e.stopPropagation();p.openCalendarManager?.()});const row=el(p,'div',null,'connect-guide-choose');row.append(own);box.append(row)}
 return box;
}
