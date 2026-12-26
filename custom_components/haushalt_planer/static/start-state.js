// What the page shows when the household could not be loaded at all: plain words, a button, and a quiet new attempt.
const RETRY=15000,esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const STARTING=/^(unknown command\.?|integration not (loaded|ready)|not loaded)$/i,DENIED=/^(not authorized|unauthorized)$/i;
/** Home Assistant answers "Unknown error" for everything unexpected. Nobody can do anything with that. */
export function plainError(text,tr){
 if(DENIED.test(text))return tr('Zugriff verweigert. Prüfe deine Berechtigungen oder melde dich erneut an.','Access denied. Check your permissions or sign in again.');
 if(/^unknown error$/i.test(text))return tr('Das hat nicht geklappt. Bitte versuch es noch einmal. Der genaue Grund steht in den Protokollen von Home Assistant.','That did not work. Please try again. The exact reason is in the Home Assistant logs.');
 return text;
}
export function startProblem(p,tr){
 const text=String(p.error||''),offline=!p.platformClient.isOnline(),starting=!offline&&STARTING.test(text),denied=DENIED.test(text);
 const [title,help]=offline?[tr('Keine Verbindung zu Home Assistant','No connection to Home Assistant'),tr('Sobald die Verbindung wieder da ist, geht es hier von allein weiter.','As soon as the connection is back, this page continues by itself.')]
  :starting?[tr('Alltagshub startet noch','Alltagshub is still starting'),tr('Home Assistant lädt gerade alles. Das dauert meist nur kurz, danach öffnet sich die Seite von allein.','Home Assistant is loading everything. This usually takes a moment, then the page opens by itself.')]
  :denied?[tr('Kein Zugriff','No access'),plainError(text,tr)]
  :[tr('Alltagshub lässt sich gerade nicht öffnen','Alltagshub cannot open right now'),tr('Eure Daten sind sicher gespeichert. Beim Laden ist etwas schiefgegangen. Versuch es noch einmal oder starte Home Assistant neu.','Your data is safe. Something went wrong while loading. Try again or restart Home Assistant.')];
 const logs=!offline&&!starting&&!denied&&p.hass?.user?.is_admin;
 return `<section class="info-panel start-problem" role="alert"><h2>${title}</h2><p>${esc(help)}</p><div class="start-problem-actions"><button type="button" class="primary" data-action="refresh">${tr('Erneut versuchen','Try again')}</button>${logs?`<a class="secondary" href="/config/logs" target="_top">${tr('Protokolle öffnen','Open logs')}</a>`:''}</div>${offline||starting||denied?'':`<details><summary>${tr('Technischer Grund','Technical reason')}</summary><p data-no-i18n>${esc(text)}</p></details>`}</section>`;
}
/** Tries again by itself while there is nothing to see, but only when somebody looks at the page. */
export function retryStart(p){
 clearTimeout(p.startTimer);p.startTimer=null;if(p.data||!p.error||p.accessGate||DENIED.test(p.error))return;
 p.startTimer=setTimeout(()=>{p.startTimer=null;if(p.data||!p.isConnected)return;if(p.ownerDocument.hidden||p.busy||p.demoActive||p.shadowRoot.querySelector('.header-more[open],.start-problem details[open]'))return retryStart(p);p.load(true)},RETRY);
}
