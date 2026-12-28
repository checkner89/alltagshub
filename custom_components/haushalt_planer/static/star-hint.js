// GitHub star invitation: support block in Settings and a single, dismissible hint after some weeks of active use.
// No reward, no repeat: once dismissed or followed, the hint never returns for this Home Assistant user in this browser.
export const REPO_URL='https://github.com/checkner89/alltagshub';
export const FEEDBACK_URL='https://community.home-assistant.io/t/alltagshub-a-shared-household-planner-for-home-assistant-with-chores-meal-planning-and-shopping-lists/1038085';
export const ISSUE_URL='https://github.com/checkner89/alltagshub/issues/new/choose';
export const CONTACT='info@alltagshub.app';
export const HINT_MIN_DAYS=21,HINT_MIN_ACTIVE_DAYS=10;
const KEY='alltagshub:star:v1:';
const LANGS=['de','en','fr','nl','pl','da','es','it','sv'];
const COPY=Object.freeze({
 title:['Gefällt dir Alltagshub?','Enjoying Alltagshub?','Alltagshub vous plaît ?','Vind je Alltagshub fijn?','Podoba ci się Alltagshub?','Kan du lide Alltagshub?','¿Te gusta Alltagshub?','Ti piace Alltagshub?','Gillar du Alltagshub?'],
 text:['Alltagshub ist und bleibt kostenlos. Mit einem Stern auf GitHub hilfst du anderen Haushalten, das Projekt zu entdecken.','Alltagshub is and stays free. A star on GitHub helps other households discover the project.','Alltagshub est et restera gratuit. Une étoile sur GitHub aide d’autres foyers à découvrir le projet.','Alltagshub is en blijft gratis. Met een ster op GitHub help je andere huishoudens het project te ontdekken.','Alltagshub jest i pozostanie bezpłatny. Gwiazdka na GitHubie pomaga innym domom odkryć projekt.','Alltagshub er og forbliver gratis. En stjerne på GitHub hjælper andre husstande med at finde projektet.','Alltagshub es y seguirá siendo gratis. Una estrella en GitHub ayuda a otros hogares a descubrir el proyecto.','Alltagshub è e resterà gratuito. Una stella su GitHub aiuta altre famiglie a scoprire il progetto.','Alltagshub är och förblir gratis. En stjärna på GitHub hjälper andra hushåll att hitta projektet.'],
 star:['Stern auf GitHub geben','Star on GitHub','Mettre une étoile sur GitHub','Ster geven op GitHub','Daj gwiazdkę na GitHubie','Giv en stjerne på GitHub','Dar una estrella en GitHub','Metti una stella su GitHub','Ge en stjärna på GitHub'],
 more:['Weitere Möglichkeiten','More ways to help','Autres possibilités','Meer mogelijkheden','Inne możliwości','Flere muligheder','Más opciones','Altre possibilità','Fler möjligheter'],
 moreText:['Feedback geben, Fehler melden oder die Entwicklung unterstützen.','Give feedback, report a bug or support development.','Donner votre avis, signaler un bug ou soutenir le développement.','Feedback geven, een fout melden of de ontwikkeling steunen.','Przekaż opinię, zgłoś błąd lub wesprzyj rozwój.','Giv feedback, meld en fejl eller støt udviklingen.','Dar tu opinión, informar de un error o apoyar el desarrollo.','Lascia un feedback, segnala un errore o sostieni lo sviluppo.','Ge feedback, rapportera ett fel eller stöd utvecklingen.'],
 write:['Fragen oder ein Problem?','Questions or a Problem?','Une question ou un problème ?','Vragen of een probleem?','Pytania lub problem?','Spørgsmål eller et problem?','¿Preguntas o un problema?','Domande o un problema?','Frågor eller ett problem?'],
 writeText:['Schreib eine E-Mail an','Send an email to','Écrivez un e-mail à','Stuur een e-mail naar','Napisz e-mail na adres','Skriv en e-mail til','Escribe un correo a','Scrivi un’e-mail a','Skriv ett mejl till'],
 writeCare:['Bitte schick keine Passwörter, Tokens oder vollständigen Sicherungen mit.','Please do not send passwords, tokens or full backups.','N’envoyez pas de mots de passe, de jetons ni de sauvegardes complètes.','Stuur geen wachtwoorden, tokens of volledige back-ups mee.','Nie wysyłaj haseł, tokenów ani pełnych kopii zapasowych.','Send ikke adgangskoder, tokens eller fulde sikkerhedskopier med.','No envíes contraseñas, tokens ni copias de seguridad completas.','Non inviare password, token o backup completi.','Skicka inte med lösenord, tokens eller fullständiga säkerhetskopior.'],
 mail:['E-Mail schreiben','Write an Email','Écrire un e-mail','E-mail schrijven','Napisz e-mail','Skriv en e-mail','Escribir un correo','Scrivi un’e-mail','Skriv ett mejl'],
 feedback:['Feedback geben','Give feedback','Donner un avis','Feedback geven','Przekaż opinię','Giv feedback','Dar tu opinión','Lascia un feedback','Ge feedback'],
 bug:['Fehler melden','Report a bug','Signaler un bug','Fout melden','Zgłoś błąd','Meld en fejl','Informar de un error','Segnala un errore','Rapportera fel'],
 coffee:['Einen Kaffee spendieren','Buy Me a Coffee','Offrir un café','Trakteer op koffie','Postaw kawę','Giv en kop kaffe','Invitar a un café','Offri un caffè','Bjud på en kaffe'],
 free:['Alle Funktionen bleiben für alle frei. Unterstützung schaltet nichts frei.','All features stay free for everyone. Support does not unlock anything.','Toutes les fonctions restent gratuites pour tous. Le soutien ne débloque rien.','Alle functies blijven voor iedereen gratis. Steun ontgrendelt niets.','Wszystkie funkcje pozostają bezpłatne dla wszystkich. Wsparcie niczego nie odblokowuje.','Alle funktioner forbliver gratis for alle. Støtte låser ikke noget op.','Todas las funciones siguen siendo gratis para todos. El apoyo no desbloquea nada.','Tutte le funzioni restano gratuite per tutti. Il sostegno non sblocca nulla.','Alla funktioner förblir gratis för alla. Stöd låser inte upp något.'],
 dismiss:['Hinweis ausblenden','Hide this note','Masquer ce message','Melding verbergen','Ukryj tę wskazówkę','Skjul denne besked','Ocultar este aviso','Nascondi questo avviso','Dölj tipset'],
 later:['Nein, danke','No, Thanks','Non merci','Nee, bedankt','Nie, dziękuję','Nej tak','No, gracias','No, grazie','Nej tack'],
});
export function starText(lang,key){const found=LANGS.indexOf(String(lang||'').toLowerCase().slice(0,2)),i=found<0?1:found;const row=COPY[key];return row?(row[i]||row[1]):key}
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const link=(href,label,cls='support-action')=>`<a class="${cls}" href="${href}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`;
// Settings → Support Alltagshub. Rendered with its own copy for all nine languages.
export function supportBlockMarkup(lang){
 const t=k=>starText(lang,k);
 return `<div class="support-block" data-no-i18n data-star-support><h3>${esc(t('write'))}</h3><p>${esc(t('writeText'))} <strong>${CONTACT}</strong>. ${esc(t('writeCare'))}</p><div class="support-actions"><a class="support-action" data-contact-mail href="mailto:${CONTACT}?subject=Alltagshub">${esc(t('mail'))}</a></div><h3>${esc(t('title'))}</h3><p>${esc(t('text'))}</p><div class="support-actions">${link(REPO_URL,'★ '+t('star'),'support-action support-star')}</div><h3>${esc(t('more'))}</h3><p>${esc(t('moreText'))}</p><div class="support-actions">${link(FEEDBACK_URL,t('feedback'))}${link(ISSUE_URL,t('bug'))}${link('https://buymeacoffee.com/christophht',t('coffee'))}${link('https://github.com/sponsors/checkner89','GitHub Sponsors')}</div><small>${esc(t('free'))}</small></div>`;
}
// Pure usage bookkeeping, exported for tests. Dates are household-local ISO days.
const dayNumber=d=>{const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(d||''));return m?Date.UTC(+m[1],+m[2]-1,+m[3])/864e5:NaN};
export function trackUsage(store,today){
 const s=store&&typeof store==='object'&&!Array.isArray(store)?{...store}:{};
 if(!Number.isFinite(dayNumber(today))||s.done)return s;
 if(!Number.isFinite(dayNumber(s.first)))s.first=today;
 if(s.last!==today){s.last=today;s.active=Math.min(999,(Number(s.active)||0)+1)}
 return s;
}
export function hintDue(store,today){
 if(!store||store.done)return false;
 const span=dayNumber(today)-dayNumber(store.first);
 return Number.isFinite(span)&&span>=HINT_MIN_DAYS&&(Number(store.active)||0)>=HINT_MIN_ACTIVE_DAYS;
}
const css=`.ah-star-hint{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin:0 0 12px;padding:12px 16px;border:1px solid var(--line);border-radius:var(--radius-card,20px);background:var(--surface)}
.ah-star-hint>div:first-child{flex:1 1 260px;min-width:0}.ah-star-hint strong{display:block}.ah-star-hint small{display:block;color:var(--muted);max-width:64ch}
.ah-star-hint-actions{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.ah-star-hint-actions a,.ah-star-hint-actions button{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:0 16px;border-radius:999px;font:inherit;font-weight:600;white-space:nowrap;text-decoration:none;cursor:pointer}
.ah-star-hint-actions a{border:1px solid transparent;background:var(--accent);color:var(--onaccent,#fff)}
.ah-star-hint-actions button{border:0;background:transparent;color:var(--muted)}
.ah-star-hint a:focus-visible,.ah-star-hint button:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
@media(max-width:600px){.ah-star-hint{padding:12px}.ah-star-hint-actions{width:100%;display:grid;grid-template-columns:minmax(0,1fr);gap:4px}.ah-star-hint-actions a,.ah-star-hint-actions button{min-width:0;padding-inline:12px}}`;
const user=p=>p.hass?.user?.id||'';
const language=(p,fallback)=>p.hass?.locale?.language||p.hass?.language||fallback||'en';
function storage(p){try{return p.ownerDocument.defaultView.localStorage}catch{return null}}
function read(p){try{const x=JSON.parse(storage(p)?.getItem(KEY+encodeURIComponent(user(p)))||'{}');return x&&typeof x==='object'&&!Array.isArray(x)?x:{}}catch{return {}}}
function write(p,s){try{storage(p)?.setItem(KEY+encodeURIComponent(user(p)),JSON.stringify(s))}catch{}}
function eligible(p){
 if(!p.data||!user(p)||p.accessGate||p.accessAdmin||p.accessPersonal||p.wizard||p.platformPanel||p.demoActive||p.wallMode||p.recipeCooking||p.activeDialog)return false;
 if(p.data.access?.role==='child'||p.data.access?.restricted||p.hasAttribute?.('data-access-covered'))return false;
 return !p.shadowRoot?.querySelector('.wall-display');
}
export function installStarHint(Panel,locale){
 const original=Panel.prototype.render;
 Panel.prototype.render=function(){
  original.call(this);
  const p=this;if(!eligible(p))return;
  const today=String(p.data.today||'');let store=read(p);const next=trackUsage(store,today);
  if(next.last!==store.last||next.first!==store.first){store=next;write(p,store)}
  const root=p.shadowRoot;if(!root||p.tab!=='dashboard'||!hintDue(store,today))return;
  // Never compete with the welcome tour banner.
  if(root.querySelector('[data-ah-tour-start]')||root.querySelector('[data-ah-star-hint]'))return;
  const main=root.querySelector('main');if(!main)return;
  if(!root.querySelector('[data-ah-star-style]')){const st=p.ownerDocument.createElement('style');st.dataset.ahStarStyle='';st.textContent=css;root.append(st)}
  const lang=language(p,locale),t=k=>starText(lang,k);
  const box=p.ownerDocument.createElement('aside');box.className='ah-star-hint';box.dataset.ahStarHint='';box.dataset.noI18n='';box.setAttribute('aria-label',t('title'));
  box.innerHTML=`<div><strong>${esc(t('title'))}</strong><small>${esc(t('text'))}</small></div><div class="ah-star-hint-actions"><a href="${REPO_URL}" target="_blank" rel="noopener noreferrer" data-ah-star-go>★ ${esc(t('star'))}</a><button type="button" data-ah-star-dismiss>${esc(t('later'))}</button></div>`;
  const finish=()=>{write(p,{...read(p),done:true});box.remove()};
  box.querySelector('[data-ah-star-go]').addEventListener('click',()=>{write(p,{...read(p),done:true});setTimeout(()=>box.remove(),0)});
  box.querySelector('[data-ah-star-dismiss]').addEventListener('click',e=>{e.preventDefault();e.stopPropagation();finish()});
  const anchor=main.querySelector(':scope > .workspace-greeting, :scope > .pageintro')||main.querySelector('.workspace-greeting,.pageintro');
  const tour=main.querySelector('[data-ah-tour-entry]');
  if(tour)tour.after(box);else if(anchor&&anchor.parentElement===main)anchor.after(box);else main.prepend(box);
 };
}
