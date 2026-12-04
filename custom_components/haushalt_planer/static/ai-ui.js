// Optional, explicitly consented AI drafting. No AI input or output persisted.
const states=new WeakMap(),settingsState=new WeakMap(),entityPattern=/^ai_task\.[a-z0-9_]{1,200}$/;
const modes={recipes:'recipe',meals:'meals',shopping:'shopping'};
function scope(p){
 const user=p.hass?.user?.id,mode=modes[p.tab],profile=p.tab==='family'?p.privateRecord?.id:'';
 return user&&mode&&(p.tab!=='family'||profile&&profile===p.privateId)?JSON.stringify([user,p.accessEpoch,mode,profile]):'';
}
function permitted(p){
 return !!(scope(p)&&p.data?.access&&!p.data.access.restricted&&p.data.preferences?.ai_enabled===true&&
 !p.demoActive&&!p.accessGate&&!p.accessAdmin&&!p.accessPersonal&&!p.platformPanel&&!p.wizard&&!p.recipeCooking&&!p.ownerDocument?.hidden&&
 (p.tab!=='family'||p.data.preferences.family_enabled===true)&&
 (p.tab!=='recipes'||p.data.preferences.recipes_enabled!==false)&&
 (p.tab!=='meals'||p.data.preferences.meals_enabled!==false)&&
 (p.tab!=='shopping'||p.data.preferences.shopping_enabled!==false&&p.shoppingSource==='local'));
}
function clear(p){const s=states.get(p);if(s){s.epoch++;s.text='';s.result=null;s.busy=false;states.delete(p)}}
function record(p){
 const k=scope(p),old=states.get(p);
 if(old?.scope===k)return old;
 clear(p);
 const s={scope:k,epoch:0,text:'',entity:defaultEntity(p),open:false,busy:false,error:'',result:null};
 states.set(p,s);return s;
}
function current(p,s,epoch){return states.get(p)===s&&scope(p)===s.scope&&s.epoch===epoch&&p.isConnected&&permitted(p)}
function el(p,tag,txt){const n=p.ownerDocument.createElement(tag);if(txt!==undefined)n.textContent=txt;return n}
function button(p,txt,fn,cls=''){const b=el(p,'button',txt);b.type='button';b.className=cls;b.addEventListener('click',e=>{e.stopPropagation();fn(e)});return b}
export function aiEntityStatus(id,state){
 if(!entityPattern.test(id))return 'other';
 if(!state||state.state==='unavailable')return 'unavailable';
 const features=state.attributes?.supported_features;
 return Number.isInteger(features)&&!(features&1)?'unsupported':'available';
}
function entities(p){return Object.entries(p.platformClient.entityStates('ai_task')).filter(([id,s])=>aiEntityStatus(id,s)==='available').sort(([a],[b])=>a.localeCompare(b))}
export function aiErrorKey(error){return ['unauthorized','session_required','rate_limit','invalid_input','not_ready','unsupported','invalid_response','timeout'].includes(error?.code)?error.code:'unavailable'}
function errorText(t,key){return ({
 unauthorized:t('Zugriff verweigert. Prüfe Modulaktivierung und die HA-Entitätsberechtigung.','Access denied. Check module activation and HA entity permissions.'),
 session_required:t('Bitte erneut anmelden und die Sitzung entsperren.','Sign in again and unlock the session.'),
 rate_limit:t('Eine KI-Anfrage läuft bereits oder wurde gerade gesendet. Versuche es nach mindestens 10 Sekunden erneut.','An AI request is active or was just sent. Retry after at least 10 seconds.'),
 invalid_input:t('Anfrage ungültig. Prüfe Text und Auswahl.','Invalid request. Check text and selection.'),
 unsupported:t('Diese Entität unterstützt keine Datengenerierung. Wähle eine AI Task mit generate_data.','This entity does not support data generation. Select an AI Task supporting generate_data.'),
 invalid_response:t('Der Anbieter hat geantwortet, aber das Antwortformat war ungültig. Wähle ein anderes Textmodell oder versuche es erneut.','The provider replied with an invalid format. Select another text model or retry.'),
 timeout:t('Der Anbieter hat nicht innerhalb von 45 Sekunden geantwortet.','The provider did not respond within 45 seconds.'),
 not_ready:t('Alltagshub ist noch nicht bereit.','Alltagshub is not ready.'),
 unavailable:t('KI-Anbieter nicht erreichbar. Prüfe die AI Task unter Geräte & Dienste.','AI provider unavailable. Check the AI Task under Devices & services.')
 })[key]||t('KI-Anfrage fehlgeschlagen.','AI request failed.')}

function preferenceKey(p){return 'alltagshub:ai-default:v1:'+p.hass?.user?.id}
function defaultEntity(p){if(!p.hass?.user?.id)return '';try{const id=localStorage.getItem(preferenceKey(p))||'';return entities(p).some(([e])=>e===id)?id:''}catch{return ''}}
function storeDefault(p,value){if(!p.hass?.user?.id)return;try{if(value)localStorage.setItem(preferenceKey(p),value);else localStorage.removeItem(preferenceKey(p))}catch{}}
function settingsAllowed(p){return p.isConnected&&p.hass?.user?.id&&p.hass.user.is_admin&&p.tab==='settings'&&!p.accessGate&&!p.accessAdmin&&!p.accessPersonal&&!p.platformPanel&&!p.data?.access?.restricted&&!p.ownerDocument.hidden&&(!p.data.protected||p.data.settings_unlocked)}
function renderSettings(p,t,locale){
 const area=p.shadowRoot.querySelector('[data-ai-settings]');if(!area||!settingsAllowed(p))return;
 const scope=JSON.stringify([p.hass.user.id,p.accessEpoch]);let st=settingsState.get(p);if(!st||st.scope!==scope){st={scope,status:'',busy:false};settingsState.set(p,st)}
 const saved=p.data.preferences?.ai_enabled===true,draft=p.draft?.preferences?.ai_enabled===true,list=entities(p);
 const steps=el(p,'ol');steps.className='ai-setup-steps';for(const label of [t('Textfähige AI Task in Home Assistant bereitstellen.','Set up a text-capable AI Task in Home Assistant.'),t('KI aktivieren und allgemeine Einstellungen speichern.','Enable AI and save general settings.'),t('Standardentität wählen und Verbindung mit Zustimmung testen.','Choose a default entity and test with consent.')])steps.append(el(p,'li',label));area.append(steps);
 const info=el(p,'p',saved?t('KI-Assistent ist aktiviert.','AI assistant is enabled.'):t('KI-Assistent ist deaktiviert.','AI assistant is disabled.'));area.append(info);
 area.append(el(p,'small',t('Modelle, API-Schlüssel und Anbieter verwaltest du in Home Assistant unter Geräte & Dienste. Hier wählst du nur die Standardentität für dieses HA-Konto auf diesem Browser.','Manage models, API keys and providers in Home Assistant under Devices & services. Choose only the default entity for this HA account on this browser here.')));
 const label=el(p,'label',t('Standard-KI-Entität','Default AI entity')),select=el(p,'select');select.dataset.aiDefault='true';
 const empty=el(p,'option',t('Keine Standardauswahl','No default'));empty.value='';select.append(empty);
 for(const [id,state] of list){const opt=el(p,'option',String(state.attributes?.friendly_name||id));opt.value=id;select.append(opt)}
 select.value=defaultEntity(p);select.disabled=st.busy;label.append(select);area.append(label);
 select.addEventListener('change',()=>{storeDefault(p,select.value);st.status='';p.render()});
 if(!list.length)area.append(el(p,'p',t('Keine verfügbare textfähige AI-Task-Entität gefunden.','No available text-capable AI Task entity found.')));
 const unavailable=Object.entries(p.hass?.states||{}).filter(([id,state])=>['unavailable','unsupported'].includes(aiEntityStatus(id,state)));
 if(unavailable.length){const detail=el(p,'details');detail.append(el(p,'summary',t('Nicht geeignete / verfügbare Entitäten','Unsupported / unavailable entities')+' ('+unavailable.length+')'));for(const [id,state] of unavailable)detail.append(el(p,'p',String(state.attributes?.friendly_name||id)+' · '+(aiEntityStatus(id,state)==='unsupported'?t('Keine Datengenerierung','No data generation'):t('Nicht verfügbar','Unavailable'))));area.append(detail)}
 const link=el(p,'a',t('KI-Integrationen in Home Assistant öffnen','Open AI integrations in Home Assistant'));link.href='/config/integrations';link.target='_blank';link.rel='noopener noreferrer';area.append(link);
 const check=button(p,st.busy?t('Verbindung wird geprüft …','Testing connection …'):t('Verbindung testen','Test connection'),async()=>{
  if(!settingsAllowed(p)||st.busy||p.busy||p.activeDialog||!saved||!draft||!defaultEntity(p))return;
  const entity=defaultEntity(p);
  if(!await p.confirmDialog(t('Eine feste Testnachricht ohne Haushaltsdaten an die KI senden? Der Anbieter kann Kosten berechnen.','Send a fixed test message without household data to the AI? The provider may charge fees.')))return;
  if(!settingsAllowed(p)||settingsState.get(p)!==st||defaultEntity(p)!==entity||p.data.preferences.ai_enabled!==true||p.draft?.preferences?.ai_enabled!==true)return;
  st.busy=true;st.status='';p.render();
  try{const response=await p.request('ai_draft',{mode:'test',entity,text:'Alltagshub connectivity check',language:locale,consent:true});if(settingsAllowed(p)&&settingsState.get(p)===st&&defaultEntity(p)===entity)st.status=response?.mode==='test'&&response.draft?.status==='ok'?'ok':'invalid_response'}
  catch(e){if(settingsState.get(p)===st)st.status=aiErrorKey(e)}finally{st.busy=false;if(settingsAllowed(p)&&settingsState.get(p)===st)p.render()}
 },'active');check.dataset.aiTest='true';check.disabled=st.busy||!saved||!draft||!defaultEntity(p)||p.busy;area.append(check);
 if(!saved){
 const checkbox=p.shadowRoot.querySelector('[data-pref="ai_enabled"]');
 const save=button(p,t('Aktivierung speichern & hier bleiben','Save activation & stay here'),async()=>{
  if(!settingsAllowed(p)||p.busy||p.activeDialog||p.wizard||p.conflict||p.draft?.preferences?.ai_enabled!==true||!p.settingsDirty()||!p.validateSettings())return;
  const user=p.hass.user.id,epoch=p.accessEpoch;
  if(!await p.confirmDialog(t('Alle offenen allgemeinen Einstellungen jetzt speichern? Danach kehrst du zur KI-Einrichtung zurück.','Save all pending general settings now? You will then return to AI setup.')))return;
  if(!settingsAllowed(p)||p.hass.user.id!==user||p.accessEpoch!==epoch||p.busy||p.conflict||p.draft?.preferences?.ai_enabled!==true||!p.validateSettings())return;
  if(await p.mutate({action:'configure',...p.draft})&&p.hass?.user?.id===user&&p.accessEpoch===epoch&&p.data?.preferences?.ai_enabled===true)p.openSettings('edit-ai');
 },'active');save.dataset.aiSaveActivation='true';const sync=()=>{save.disabled=!checkbox?.checked||p.busy||p.conflict||p.wizard};sync();checkbox?.addEventListener('change',sync);area.append(save,el(p,'small',t('Aktiviere zuerst die KI, speichere und teste anschließend die Verbindung.','Enable AI, save, then test the connection.')));
 }
 if(st.status){const msg=el(p,'p',st.status==='ok'?t('Verbindung erfolgreich: gültige KI-Testantwort erhalten.','Connection successful: valid AI test response received.'):errorText(t,st.status));msg.setAttribute('role','status');msg.dataset.aiTestStatus=st.status;area.append(msg)}
 area.append(el(p,'small',t('Die Standardauswahl ist keine Berechtigungsfreigabe. Jede Anfrage benötigt weiterhin eine Bestätigung und HA-Entitätsberechtigungen.','The default selection does not grant permissions. Each request still requires confirmation and HA entity permissions.')));
}
export function recipeInput(d){return [d?.title,d?.yield?'Servings: '+d.yield:'',d?.ingredients,d?.instructions,d?.notes].filter(Boolean).join('\n\n')}
async function generate(p,s,t,locale){
 if(!permitted(p)||p.busy||s.busy||p.activeDialog||!s.text.trim()||s.text.length>12000||!entities(p).some(([id])=>id===s.entity))return;
 const epoch=++s.epoch,mode=modes[p.tab],source=s.text,entity=s.entity;
 if(!await p.confirmDialog(t('Nur den oben eingegebenen Text an die ausgewählte KI senden? Der Anbieter kann Daten extern verarbeiten und Kosten verursachen. Keine Namen oder Diagnosen eingeben. Auch Zutaten-Ausschlüsse können Rückschlüsse auf Gesundheit erlauben.','Send only the entered text to the selected AI? The provider may process data externally and charge fees. Do not enter names or diagnoses. Ingredient exclusions may also reveal health information.'))||!current(p,s,epoch)||s.text!==source||s.entity!==entity)return;
 s.busy=true;s.error='';s.result=null;p.render();
 try{
  const wireMode=mode==='meals'&&p.data.preferences?.recipes_enabled!==false?'meal_recipes':mode;
  const result=await p.request('ai_draft',{mode:wireMode,entity,text:source,language:locale,consent:true});
  if(!current(p,s,epoch)||result?.mode!==wireMode||!result.draft)return;
  s.result=result.draft;
 }catch(e){if(current(p,s,epoch))s.error=errorText(t,aiErrorKey(e))}
 finally{if(current(p,s,epoch)){s.busy=false;p.render()}}
}
async function adopt(p,s,row,t){
 if(!permitted(p)||p.busy||s.busy||p.activeDialog||!s.result)return;
 const epoch=s.epoch,mode=modes[p.tab];
 if(mode==='recipe'){
  if(p.recipeEditing&&p.recipeDraft?.id)return;
  if(p.recipeEditing&&!await p.confirmDialog(t('Felder des offenen neuen Rezeptentwurfs durch den KI-Vorschlag ersetzen?','Replace fields of the open new recipe draft with the AI suggestion?')))return;
  if(!current(p,s,epoch)||p.busy||p.recipeEditing&&p.recipeDraft?.id)return;
  const old=p.recipeEditing?p.recipeDraft:p.recipeBlank();
  p.recipeSelected='';p.recipeDetail=null;p.recipePictures={};
  p.recipeDraft={...old,id:'',title:row.title,yield:row.servings,ingredients:row.ingredients,instructions:row.instructions,notes:row.notes};
  p.recipeEditing=true;
 }else{
  if(p.hasActiveEditor?.())return;
  if(mode==='meals'){
   const week=p.mealWeek||p.data.week,day=p.data.today>=week&&p.data.today<=addDays(week,6)?p.data.today:week;
   p.mealDraft={...p.mealBlank(day),title:row.title,note:row.note,...(row.ingredients&&row.instructions?{servings:Number(row.servings),generated_recipe:structuredClone(row),revision:p.data.revision}: {})};p.mealPickerOpen=false;p.mealQuery=row.title.slice(0,200);p.mealRecipes=[];void p.mealRecipeSearch?.();
  }else if(mode==='shopping'){
   p.shoppingDraft={...p.blankShopping(),name:row.name,quantity:row.quantity};
  }else if(mode==='todos'){
   p.notice=t('KI-Vorschlag als Entwurf übernommen. Bitte prüfen und selbst speichern.','AI suggestion copied as a draft. Review and save it yourself.');p.privateOpenDraft('event',{kind:'todo',title:row.title,note:row.note,start:'',heading:t('KI-Aufgabenentwurf','AI task draft')});return;
  }
 }
 if(mode==='recipe')clear(p);p.notice=t('KI-Vorschlag als Entwurf übernommen. Bitte prüfen und selbst speichern.','AI suggestion copied as a draft. Review and save it yourself.');p.render();
}
function addDays(date,n){const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)}

// Fixed, localized prompts only. No household data is copied or transmitted.
export function aiPromptTemplates(mode,locale){
 const de=locale==='de',pick=(a,b)=>de?a:b;
 return ({
 recipe:[['quick',pick('Schnelles Rezept','Quick recipe'),pick('Erstelle ein einfaches Rezept für 2 Personen mit maximal 30 Minuten Zubereitungszeit. Frage nicht nach privaten Daten.','Create a simple recipe for 2 people taking at most 30 minutes. Do not request private data.')],['vegetarian',pick('Vegetarisch','Vegetarian'),pick('Schlage ein vegetarisches Abendessen für 2 Personen vor. Gib genaue Zutatenmengen und Zubereitungsschritte an.','Suggest a vegetarian dinner for 2 people. Include exact quantities and cooking steps.')]],
 meals:[['week',pick('Wochenideen','Weekly ideas'),pick('Schlage fünf abwechslungsreiche, alltagstaugliche Abendessen vor.','Suggest five varied, practical weeknight dinners.')],['quick',pick('Schnelle Gerichte','Quick dinners'),pick('Schlage drei Gerichte mit maximal 30 Minuten Zubereitung vor.','Suggest three dinners taking at most 30 minutes.')]],
 shopping:[['basics',pick('Grundvorrat','Pantry basics'),pick('Erstelle eine allgemeine Einkaufsliste für einen kleinen Haushaltsgrundvorrat.','Create a generic shopping list for a small household pantry.')],['breakfast',pick('Frühstück','Breakfast'),pick('Schlage Einkaufsartikel für ein einfaches Frühstück für zwei Personen vor.','Suggest shopping items for a simple breakfast for two people.')]],
 todos:[['weekend',pick('Wochenende vorbereiten','Prepare the weekend'),pick('Erstelle eine kurze allgemeine Checkliste zur Vorbereitung eines Wochenendes.','Create a short generic checklist for preparing a weekend.')],['party',pick('Feier planen','Plan a party'),pick('Erstelle eine allgemeine Checkliste für eine kleine Feier zu Hause.','Create a generic checklist for a small celebration at home.')]]
 })[mode]||[];
}

function render(p,s,t,locale){
 const main=p.shadowRoot.querySelector('main');if(!main)return;
 const mode=modes[p.tab],recipe=mode==='recipe',existing=recipe&&p.recipeEditing&&!!p.recipeDraft?.id;
 if(existing||!recipe&&p.hasActiveEditor?.())return;
 const options=entities(p);
 const section=el(p,'section');section.className='alltagshub-ai';
 section.append(el(p,'style','.alltagshub-ai{min-width:0;overflow-wrap:anywhere;scroll-margin-top:80px}.ai-context-trigger{min-height:44px;white-space:normal;flex-shrink:0;color:var(--accent);border-color:var(--line)}@media(max-width:600px){.pageintro:has(.ai-context-trigger){flex-wrap:wrap}.ai-context-trigger{max-width:100%}}.alltagshub-ai summary{cursor:pointer;min-height:44px;display:flex;align-items:center;font-weight:650}.alltagshub-ai .ai-controls{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}.alltagshub-ai textarea{width:100%;min-height:120px;resize:vertical;box-sizing:border-box}.alltagshub-ai .ai-result{border:1px solid var(--line);border-radius:var(--radius-card-mobile);padding:var(--space-3);margin:var(--space-2) 0;white-space:pre-wrap;overflow-wrap:anywhere}.ai-result h4{margin:0 0 var(--space-3);font-size:var(--font-heading)}.ai-result-field h5{font-size:var(--font-label);margin:0 0 var(--space-1);color:var(--muted)}.ai-result-field p{margin:0 0 var(--space-3)}.ai-collapse{margin-top:var(--space-2);min-height:44px}.ai-setup-steps{padding-inline-start:24px;line-height:1.55}.ai-setup-steps li+li{margin-top:var(--space-2)}[data-ai-settings] a{display:block;color:var(--accent);padding-block:var(--space-2);overflow-wrap:anywhere}.alltagshub-ai .ai-result button{white-space:normal}.alltagshub-ai .ai-reset{border-color:transparent;color:var(--muted);background:transparent}.alltagshub-ai label{margin-block-start:var(--space-3)}.alltagshub-ai .ai-result{box-shadow:none}.alltagshub-ai .ai-result [data-ai-adopt]{background:var(--accent-soft);border-color:transparent;color:var(--ink)}.alltagshub-ai small{display:block;line-height:1.5}.alltagshub-ai fieldset{min-width:0;min-inline-size:0;box-sizing:border-box}.alltagshub-ai .ai-local-recipes,.alltagshub-ai .ai-food-profiles{min-width:0;overflow-wrap:anywhere;border:1px solid var(--line);border-radius:var(--radius-control);padding:12px;margin:12px 0}.alltagshub-ai .ai-local-recipes input{width:100%;min-width:0}.alltagshub-ai .ai-food-profiles button,.alltagshub-ai .ai-local-recipes button{max-width:100%;white-space:normal;min-height:44px}'));
 const details=el(p,'details'),summary=el(p,'summary',({recipe:t('Rezept aus Text erstellen','Create recipe from text'),meals:t('Mahlzeiten vorschlagen','Suggest meals'),shopping:t('Einkaufsartikel aus Text erstellen','Create shopping items from text')})[mode]||t('KI-Assistent','AI assistant'));details.open=s.open;details.addEventListener('toggle',()=>{if(details.isConnected)s.open=details.open});details.append(summary);
 details.append(el(p,'p',({recipe:t('Rezepttext strukturieren oder eine Rezeptidee erstellen.','Structure recipe text or create a recipe idea.'),meals:t('Gerichte für deinen Essensplan vorschlagen.','Suggest dishes for your meal plan.'),shopping:t('Aus einem Text Einkaufsartikel ableiten.','Extract shopping items from text.'),todos:t('Aus einer Beschreibung konkrete Aufgaben ableiten.','Turn a description into concrete tasks.')})[mode]));
 details.append(el(p,'small',t('Nur der Text unten wird an deine ausgewählte KI-Entität gesendet. Keine automatische Übertragung von Vorräten, Kalendern, Kindernoten, Gesundheits- oder Finanzdaten. Anbieter können Cloud-Dienste nutzen.','Only the text below is sent to your selected AI entity. No automatic transfer of pantry data, calendars, children’s grades, health or financial data. Providers may use cloud services.')));
 if(mode==='meals'&&p.data.preferences?.recipes_enabled!==false){
  const local=el(p,'div');local.className='ai-local-recipes';local.append(el(p,'h3',t('Zuerst in deiner Rezeptbibliothek suchen','Search your recipe library first')),el(p,'small',t('Die Suche bleibt lokal. Wähle ein vorhandenes Rezept oder erstelle darunter neue Vorschläge. Prüfe Zutaten selbst auf Eignung.','Search stays local. Choose an existing recipe or generate new suggestions below. Review ingredients yourself.')));
  const label=el(p,'label',t('Rezept suchen','Search recipe')),query=el(p,'input');query.type='search';query.maxLength=200;query.placeholder=t('Name oder Zutat','Name or ingredient');label.append(query);
  const list=el(p,'div');list.className='ai-local-results';
  const search=button(p,t('Bibliothek durchsuchen','Search library'),async()=>{
   if(!permitted(p)||p.busy||s.busy||p.activeDialog)return;
   const epoch=s.epoch;search.disabled=true;list.textContent=t('Suche …','Searching …');
   try{
    const result=await p.request('recipe_read',{action:'list',query:query.value.trim(),favorites:false,page:0,thumbnails:false});
    if(!current(p,s,epoch)||!list.isConnected)return;list.replaceChildren();
    const rows=(result.items||[]).slice().sort((a,b)=>Number(!!b.favorite)-Number(!!a.favorite)).slice(0,12);
    if(!rows.length)list.append(el(p,'small',t('Keine passenden Rezepte. Unten kannst du ein neues Rezept vorschlagen lassen.','No matching recipes. Generate a new suggestion below.')));
    for(const row of rows){const use=button(p,row.title,()=>{
     if(!current(p,s,epoch)||p.hasActiveEditor?.()||p.busy||p.activeDialog)return;
     const week=p.mealWeek||p.data.week,day=p.data.today>=week&&p.data.today<=addDays(week,6)?p.data.today:week;
     p.mealDraft={...p.mealBlank(day),title:row.title,recipe_id:row.id,servings:p.recipeBase(row)||2};p.mealPickerOpen=false;p.mealQuery='';p.mealRecipes=[];p.render();
    });list.append(use)}
    if(result.total>rows.length)list.append(el(p,'small',t('Weitere Treffer: Suche verfeinern.','More matches: refine your search.')));
   }catch(e){if(current(p,s,epoch)&&list.isConnected)list.textContent=errorText(t,aiErrorKey(e))}
   finally{if(list.isConnected)search.disabled=false}
  });local.append(label,search,list);details.append(local);
 }
 if(!options.length){details.append(el(p,'p',t('Keine verfügbare AI Task-Entität. Richte in Home Assistant eine KI-Integration mit Datengenerierung ein.','No available AI Task entity. Configure a Home Assistant AI integration with data generation.')))}
 else{
  const label=el(p,'label',t('KI-Anbieter','AI provider')),select=el(p,'select');select.dataset.aiEntity='true';
  const empty=el(p,'option',t('Anbieter auswählen','Choose a provider'));empty.value='';select.append(empty);
  for(const [id,state] of options){const o=el(p,'option',String(state.attributes?.friendly_name||id));o.value=id;select.append(o)}
  if(!options.some(([id])=>id===s.entity))s.entity='';
  select.value=s.entity;select.disabled=s.busy;label.append(select);details.append(label);
  const inputLabel=el(p,'label',t('Text / Wünsche (max. 12.000 Zeichen)','Text / requirements (max. 12,000 characters)')),input=el(p,'textarea');input.dataset.aiText='true';input.maxLength=12000;input.value=s.text;input.disabled=s.busy;input.placeholder=({recipe:t('z. B. Pasta für zwei Personen …','e.g. Pasta for two people …'),meals:t('z. B. Drei schnelle Abendessen …','e.g. Three quick dinners …'),shopping:t('z. B. Milch, Äpfel und Brot …','e.g. Milk, apples and bread …'),todos:t('z. B. Eine Geburtstagsfeier vorbereiten …','e.g. Prepare a birthday party …')})[mode];inputLabel.append(input);details.append(inputLabel);
  if(mode==='meals'||recipe){
   const profiles=(p.hass?.user?.is_admin&&p.data.settings_unlocked?(p.data.people||[]):[]).filter(person=>person.food&&Object.values(person.food).some(Boolean));
   const group=el(p,'fieldset');group.className='ai-food-profiles';group.append(el(p,'legend',t('Ernährungsvorgaben (optional)','Food requirements (optional)')));
   group.append(el(p,'small',t('Wähle Personen aus und kopiere nur die Zutatenregeln in den editierbaren Text. Prüfe ihn vor dem Senden. KI ist keine Allergensicherheitsprüfung.','Select people and copy only food rules into editable text. Review before sending. AI cannot verify allergen safety.')));
   if(!profiles.length)group.append(el(p,'small',t('Essensprofile findest du unter Einstellungen → Personen. Für gespeicherte Vorgaben müssen die Admin-Einstellungen entsperrt sein.','Find food profiles in Settings → People. Unlock admin settings to use saved requirements.')));
   const selected=new Set();
   for(const person of profiles){const label=el(p,'label');label.className='checkline';const check=el(p,'input');check.type='checkbox';check.disabled=s.busy;check.addEventListener('change',()=>{if(check.checked)selected.add(person.id);else selected.delete(person.id);copy.disabled=s.busy||!selected.size});label.append(check,el(p,'span',person.name));group.append(label)}
   const copy=button(p,t('Ausgewählte Vorgaben in Text übernehmen','Copy selected rules into text'),()=>{
    if(!permitted(p)||s.busy||p.busy||!p.hass?.user?.is_admin||!p.data.settings_unlocked)return;
    const people=(p.data.people||[]).filter(x=>selected.has(x.id)&&x.food);
    const rules=[['avoid',t('Zwingend ausschließen','Strictly exclude')],['dislike',t('Nicht bevorzugt','Disliked')],['prefer',t('Bevorzugt','Preferred')],['style',t('Ernährungsweise','Dietary style')]].map(([key,title])=>{const values=[...new Set(people.map(x=>String(x.food[key]||'').trim()).filter(Boolean))];return values.length?title+': '+values.join('; '):''}).filter(Boolean).join('\n');
    if(!rules)return;const value=[s.text.trim(),rules].filter(Boolean).join('\n\n');if(value.length>12000){s.error=t('Text zu lang. Bitte kürzen.','Text too long. Please shorten.');p.render();return}
    s.text=value;s.result=null;input.value=value;sync();input.focus();
   });copy.disabled=true;group.append(copy);details.append(group);
  }
  if(mode==='meals'){
   const fields=el(p,'fieldset');fields.className='ai-plan-constraints';fields.append(el(p,'legend',t('Planungsrahmen (optional)','Planning constraints (optional)')));
   const values=[];
   for(const [key,title,placeholder] of [['count',t('Anzahl Mahlzeiten (1–7)','Number of meals (1–7)'),'3'],['minutes',t('Maximale Kochzeit in Minuten','Maximum cooking time in minutes'),'30'],['budget',t('Budget (Währung angeben)','Budget (include currency)'),'30 EUR'],['stock',t('Vorhandene Zutaten (manuell)','Available ingredients (manual)'),'Reis / rice']]){
    const label=el(p,'label',title),field=el(p,'input');field.type='text';field.maxLength=key==='stock'?500:100;field.placeholder=placeholder;field.disabled=s.busy;label.append(field);fields.append(label);values.push([title,field]);
   }
   const apply=button(p,t('Planungsrahmen in Text übernehmen','Copy constraints into text'),()=>{if(!permitted(p)||s.busy||p.busy)return;const extra=values.map(([title,f])=>f.value.trim()?title+': '+f.value.trim():'').filter(Boolean).join('\n');if(!extra)return;const value=[s.text.trim(),extra].filter(Boolean).join('\n\n');if(value.length>12000)return;s.text=value;s.result=null;input.value=value;sync();input.focus()});apply.disabled=s.busy;fields.append(apply);details.append(fields);
  }
  const presets=el(p,'div');presets.className='ai-controls ai-prompt-presets';presets.setAttribute('role','group');presets.setAttribute('aria-label',t('Optionale Textvorlagen','Optional prompt templates'));const templates=aiPromptTemplates(mode,locale);if(recipe&&p.recipeCurrent?.()&&!p.recipeEditing)templates.push(['alternative',t('Vegetarische Alternative','Vegetarian alternative'),t('Schlage eine vegetarische Alternative zu folgendem Gericht vor: ','Suggest a vegetarian alternative to this dish: ')+String(p.recipeCurrent()?.title||'').slice(0,200)+t('. Gib Zutatenmengen und Zubereitungsschritte an.','. Include ingredient quantities and cooking steps.')]);for(const [id,title,prompt] of templates){const preset=button(p,title,()=>{if(!permitted(p)||states.get(p)!==s||s.busy||p.busy||p.activeDialog||s.text.trim())return;s.text=prompt;s.result=null;s.error='';input.value=prompt;sync();input.focus()});preset.dataset.aiPreset=id;preset.disabled=s.busy||p.busy||!!s.text.trim();presets.append(preset)}details.append(presets,el(p,'small',t('Vorlagen füllen nur ein leeres Textfeld. Prüfe und bearbeite den Text vor dem Senden.','Templates fill only an empty text field. Review and edit the text before sending.')));
  const controls=el(p,'div');controls.className='ai-controls';const run=button(p,s.busy?t('KI arbeitet …','Generating …'):t('Vorschlag erstellen','Generate suggestion'),()=>generate(p,s,t,locale),'active');run.dataset.aiGenerate='true';
  const sync=()=>{run.disabled=s.busy||!s.entity||!s.text.trim()||p.busy;for(const preset of presets.querySelectorAll('button'))preset.disabled=s.busy||p.busy||!!s.text.trim()};sync();
  select.addEventListener('change',()=>{s.entity=select.value;s.result=null;s.error='';s.open=true;p.render()});
  input.addEventListener('input',()=>{s.text=input.value;sync()});
  if(recipe&&p.recipeEditing){const copy=button(p,t('Text aus Entwurf übernehmen','Copy text from draft'),()=>{if(s.busy)return;const source=recipeInput(p.recipeDraft);if(source.length>12000){s.error=t('Rezepttext überschreitet 12.000 Zeichen. Bitte einen kürzeren Ausschnitt manuell eingeben.','Recipe text exceeds 12,000 characters. Enter a shorter excerpt manually.');s.open=true;p.render();return}s.text=source;s.error='';s.open=true;s.result=null;p.render()});copy.dataset.aiCopyRecipe='true';copy.disabled=s.busy;controls.append(copy)}
  const reset=button(p,t('Eingaben & Ergebnis löschen','Clear input & result'),()=>{clear(p);p.render()});reset.className='ai-reset';reset.disabled=s.busy;controls.append(run,reset);details.append(controls);
 }
 if(s.error){const err=el(p,'p',s.error);err.setAttribute('role','alert');details.append(err)}
 if(s.result){
  details.append(el(p,'h3',t('KI-Vorschläge · bitte prüfen','AI suggestions · review required')),el(p,'small',t('KI kann Fehler machen. Prüfe Mengen, Inhalte, Termine und Eignung. Es wird nichts automatisch gespeichert.','AI may make mistakes. Check amounts, content, dates and suitability. Nothing is saved automatically.')));
  const rows=recipe?[s.result]:mode==='meals'?s.result.suggestions:s.result.items;
  for(const row of rows||[]){const result=el(p,'article');result.className='ai-result';result.append(el(p,'h4',row.title||row.name||''));if(recipe||mode==='meals'&&row.ingredients){for(const [key,name] of [['servings',t('Originalportionen','Original servings')],['ingredients',t('Zutaten','Ingredients')],['instructions',t('Zubereitung','Instructions')],['notes',t('Notizen','Notes')],['description',t('Beschreibung','Description')],['prep_time',t('Vorbereitung (geschätzt)','Prep (estimated)')],['cook_time',t('Kochzeit (geschätzt)','Cook time (estimated)')]])if(row[key]){const field=el(p,'div');field.className='ai-result-field';field.append(el(p,'h5',name),el(p,'p',row[key]));result.append(field)}}else if(row.note||row.quantity)result.append(el(p,'p',row.note||row.quantity));const use=button(p,t('Als Entwurf übernehmen','Copy as draft'),()=>adopt(p,s,row,t));use.dataset.aiAdopt='true';use.disabled=s.busy||p.busy;result.append(use);details.append(result)}
 }
 section.append(details);
 const contextLabel=({recipe:p.recipeCurrent?.()?t('Rezeptidee oder Alternative','Recipe idea or alternative'):t('Rezept mit KI','Recipe with AI'),meals:t('Essensideen mit KI','Meal ideas with AI'),shopping:t('Einkauf aus Text','Shopping from text'),todos:t('Aufgaben aus Text','Tasks from text')})[mode];
 const trigger=button(p,contextLabel,()=>{details.open=true;s.open=true;section.scrollIntoView({block:'start',behavior:'auto'});details.querySelector('[data-ai-text], [data-ai-entity]')?.focus({preventScroll:true})});
 const collapse=button(p,t('KI-Assistent schließen','Close AI assistant'),()=>{details.open=false;s.open=false;trigger.focus({preventScroll:true})});collapse.className='ai-collapse';details.append(collapse);
 trigger.className='ai-context-trigger';trigger.setAttribute('aria-controls','alltagshub-ai-context');trigger.setAttribute('aria-expanded',String(details.open));details.id='alltagshub-ai-context';
 details.addEventListener('toggle',()=>{if(details.isConnected)trigger.setAttribute('aria-expanded',String(details.open))});
 const intro=main.querySelector('.pageintro, .recipe-toolbar');if(intro)intro.append(trigger);else main.prepend(trigger);
 main.append(section);
}
function renderDemo(p,t){
 const mode=modes[p.demoPage];if(!mode||!p.demoState)return;
 const main=p.shadowRoot.querySelector('main');if(!main)return;
 const section=el(p,'section');section.className='alltagshub-ai-demo';
 const details=el(p,'details'),summary=el(p,'summary',t('KI-Assistent · Demo','AI assistant · demo'));details.open=p.demoState.aiDemoOpen===p.demoPage;details.addEventListener('toggle',()=>{if(details.isConnected)p.demoState.aiDemoOpen=details.open?p.demoPage:''});details.append(summary,el(p,'p',t('Fiktiver Vorschlag. Es wird keine KI-Anfrage gestellt und kein echter Datensatz verändert.','Fictional suggestion. No AI request is sent and no real data is changed.')));
 const source=({recipe:t('Pasta für zwei Personen mit Tomaten','Pasta for two with tomatoes'),meals:t('Ein schnelles vegetarisches Gericht','A quick vegetarian dish'),shopping:t('2 Tomaten und 200 g Reis','2 tomatoes and 200 g rice'),todos:t('Unterlagen für den nächsten Termin vorbereiten','Prepare documents for the next appointment')})[mode];
 details.append(el(p,'small',source));
 const results=({recipe:t('Tomatenpasta · 2 Portionen · 200 g Pasta · 2 Tomaten · Pasta kochen und mit Tomaten vermengen.','Tomato pasta · 2 servings · 200 g pasta · 2 tomatoes · Cook pasta and combine with tomatoes.'),meals:t('Gemüsereis · mit saisonalem Gemüse','Vegetable rice · with seasonal vegetables'),shopping:t('Tomaten · 2 Stück; Reis · 200 g','Tomatoes · 2; rice · 200 g'),todos:t('Unterlagen zusammenstellen · Fälligkeit selbst festlegen','Collect documents · set due date yourself')})[mode];
 if(p.demoState.aiDemoResult===p.demoPage)details.append(el(p,'h3',t('Beispielergebnis','Sample result')),el(p,'p',results));
 const run=button(p,t('Beispielvorschlag anzeigen','Show sample suggestion'),()=>{p.demoState.aiDemoOpen=p.demoPage;p.demoState.aiDemoResult=p.demoPage;p.render()},'active');run.dataset.aiDemo='true';details.append(run);section.append(details);main.append(section)
}
export function imageEntityStatus(id,state){return entityPattern.test(id)&&state?.state!=='unavailable'&&Number.isInteger(state?.attributes?.supported_features)&&!!(state.attributes.supported_features&4)}
const imageDrafts=new WeakMap();
function imageDraftAllowed(p){return permitted(p)&&p.hass?.user?.is_admin===true&&p.tab==='recipes'&&p.recipeEditing&&Array.isArray(p.recipeDraft?.images)&&p.recipeDraft.images.length<10}
async function downloadGeneratedImage(p,raw){
 const win=p.ownerDocument.defaultView,origin=win.location.origin;
 if(typeof raw!=='string'||!/^\/(api|media)\//.test(raw)||raw.includes('\\'))throw Error('Invalid image URL');
 const url=new URL(raw,origin);if(url.origin!==origin)throw Error('Invalid image origin');
 const response=await win.fetch(url.href,{redirect:'error',credentials:'same-origin',cache:'no-store',signal:win.AbortSignal.timeout(30000)});
 const mime=response.headers.get('content-type')?.split(';')[0];if(!response.ok||!['image/jpeg','image/png','image/webp'].includes(mime))throw Error('Invalid image');
 const max=20*1024*1024,reader=response.body?.getReader();if(!reader)throw Error('Image stream unavailable');
 const chunks=[];let total=0;try{for(;;){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>max){await reader.cancel();throw Error('Image too large')}chunks.push(value)}}finally{reader.releaseLock()}
 const bitmap=await win.createImageBitmap(new win.Blob(chunks,{type:mime}));try{
  if(!bitmap.width||!bitmap.height||bitmap.width*bitmap.height>40000000)throw Error('Invalid image dimensions');
  const scale=Math.min(1,1200/Math.max(bitmap.width,bitmap.height)),canvas=p.ownerDocument.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
  const data=canvas.toDataURL('image/jpeg',.78).split(',')[1];if(!data||data.length>2*1024*1024)throw Error('Image too large');return data
 }finally{bitmap.close()}
}
function renderImageDraft(p,t,locale){
 if(!imageDraftAllowed(p)){imageDrafts.delete(p);return}
 const main=p.shadowRoot.querySelector('main'),draft=p.recipeDraft;if(!main)return;
 const entities=Object.entries(p.platformClient.entityStates('ai_task')).filter(([id,state])=>imageEntityStatus(id,state));
 let state=imageDrafts.get(p);const scope=JSON.stringify([p.hass.user.id,p.accessEpoch]);if(state?.draft!==draft||state.scope!==scope){state={draft,scope,entity:'',busy:false,error:'',preview:''};imageDrafts.set(p,state)}
 const valid=()=>imageDraftAllowed(p)&&p.isConnected&&p.recipeDraft===draft&&imageDrafts.get(p)===state&&JSON.stringify([p.hass.user.id,p.accessEpoch])===scope;
 const section=el(p,'section');section.className='ai-image-draft';section.append(el(p,'h3',t('Optionales KI-Rezeptbild','Optional AI recipe image')),el(p,'small',t('Illustration, kein Foto des tatsächlich gekochten Gerichts. Nur der Gerichtstitel wird nach Bestätigung gesendet. Anbietergebühren möglich.','Illustration, not a photograph of the actual cooked meal. Only the dish title is sent after confirmation. Provider fees may apply.')));
 if(!entities.length){section.append(el(p,'p',t('Keine bildfähige AI Task verfügbar. Eigene Fotos oder importierte Bilder bleiben nutzbar.','No image-capable AI Task available. You can still use uploaded or imported photos.')));main.append(section);return}
 const select=el(p,'select'),label=el(p,'label',t('Bildanbieter','Image provider'));const empty=el(p,'option',t('Bitte wählen','Choose'));empty.value='';select.append(empty);for(const [id,s] of entities){const opt=el(p,'option',s.attributes?.friendly_name||id);opt.value=id;select.append(opt)}select.value=state.entity;select.disabled=state.busy;label.append(select);section.append(label);
 const generate=button(p,state.busy?t('Bild wird erstellt …','Generating image …'):t('Bild generieren','Generate image'),async()=>{
  const title=String(draft.title||'').trim(),entity=select.value;if(!valid()||p.busy||state.busy||p.activeDialog||!title||title.length>160||!entities.some(([id])=>id===entity))return;
  if(!await p.confirmDialog(t('Nur diesen Gerichtstitel an den gewählten Bildanbieter senden? Es können Kosten entstehen: ','Send only this dish title to the selected image provider? Charges may apply: ')+title)||!valid()||draft.title.trim()!==title)return;
  state.busy=true;state.preview='';state.error='';p.render();
  try{const response=await p.request('ai_draft',{mode:'recipe_image',entity,text:title,language:locale,consent:true});if(!valid()||response?.mode!=='recipe_image')return;const data=await downloadGeneratedImage(p,response.draft?.url);if(valid()&&draft.title.trim()===title)state.preview=data}
  catch{if(valid())state.error=t('Bild konnte nicht erstellt oder geladen werden. Prüfe den Anbieter in Home Assistant.','Unable to generate or load image. Check the provider in Home Assistant.')}
  finally{state.busy=false;if(valid())p.render()}
 },'active');generate.dataset.aiImageGenerate='true';
 const sync=()=>{generate.disabled=state.busy||p.busy||!select.value||!String(draft.title||'').trim()};select.addEventListener('change',()=>{state.entity=select.value;sync()});main.querySelector('[data-recipe-field="title"]')?.addEventListener('input',()=>{queueMicrotask(sync);state.preview='';section.querySelector('.ai-image-preview')?.remove()});sync();section.append(generate);
 if(state.error){const note=el(p,'p',state.error);note.setAttribute('role','alert');section.append(note)}
 if(state.preview){const preview=el(p,'div');preview.className='ai-image-preview';const img=el(p,'img');img.src='data:image/jpeg;base64,'+state.preview;img.alt=t('KI-Illustration des Gerichts','AI illustration of the dish');preview.append(img,button(p,t('Bild zum Entwurf hinzufügen','Add image to draft'),()=>{if(!valid()||state.busy||!state.preview||draft.images.length>=10)return;draft.images.push(state.preview);state.preview='';p.notice=t('KI-Bild zum Entwurf hinzugefügt. Erst Speichern übernimmt das Rezeptbild.','AI image added to draft. Save the recipe to keep the image.');p.render()}),button(p,t('Verwerfen','Discard'),()=>{state.preview='';p.render()}));section.append(preview)}
 main.append(section)
}

export function installAIUI(Panel,locale){
 const t=(de,en)=>locale==='de'?de:en,original=Panel.prototype.render,connect=Panel.prototype.connectedCallback,disconnect=Panel.prototype.disconnectedCallback;
 Panel.prototype.connectedCallback=function(){this._aiVisibility=()=>{if(this.ownerDocument.hidden){clear(this);if(!this.activeDialog)this.render()}else if(permitted(this)&&!this.activeDialog)this.render()};this.ownerDocument.addEventListener('visibilitychange',this._aiVisibility);connect.call(this)};
 Panel.prototype.disconnectedCallback=function(){this.ownerDocument.removeEventListener('visibilitychange',this._aiVisibility);clear(this);settingsState.delete(this);imageDrafts.delete(this);disconnect.call(this)};
 Panel.prototype.render=function(){original.call(this);if(!this.activeDialog){if(settingsAllowed(this))renderSettings(this,t,locale);else settingsState.delete(this)}if(this.demoActive){clear(this);renderDemo(this,t);return}if(!permitted(this)){clear(this);imageDrafts.delete(this);return}if(this.activeDialog)return;render(this,record(this),t,locale);renderImageDraft(this,t,locale)};
}
