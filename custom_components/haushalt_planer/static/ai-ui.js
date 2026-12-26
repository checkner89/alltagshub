import {priced} from './money.js?v=0.91.0-beta.14';
import {suggestModeSwitch} from './design-rules.js?v=0.91.0-beta.14';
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
 if(old?.scope===k&&old.entity===defaultEntity(p))return old;
 clear(p);
 const s={scope:k,epoch:0,text:'',plan:{},foodIds:new Set(),entity:defaultEntity(p),open:false,busy:false,error:'',result:null};
 states.set(p,s);return s;
}
function current(p,s,epoch){return states.get(p)===s&&scope(p)===s.scope&&s.epoch===epoch&&p.isConnected&&permitted(p)&&s.entity===defaultEntity(p)}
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
 invalid_response:t('Die KI-Antwort konnte nicht als vollständiger Entwurf geprüft werden. Deine Eingaben bleiben erhalten. Versuche es erneut, gegebenenfalls mit weniger Vorschlägen.','The AI response could not be validated as a complete draft. Your input is retained. Retry, if necessary with fewer suggestions.'),
 timeout:t('Der Anbieter hat nicht innerhalb von 45 Sekunden geantwortet.','The provider did not respond within 45 seconds.'),
 not_ready:t('Alltagshub ist noch nicht bereit.','Alltagshub is not ready.'),
 unavailable:t('KI-Anbieter nicht erreichbar. Prüfe die AI Task unter Geräte & Dienste.','AI provider unavailable. Check the AI Task under Devices & services.')
 })[key]||t('KI-Anfrage fehlgeschlagen.','AI request failed.')}

function imageEntities(p){return Object.entries(p.platformClient.entityStates('ai_task')).filter(([id,state])=>imageEntityStatus(id,state))}
/** Open the settings with the row of the assistant unfolded. */
function openAISettings(p){p.settingOpen=[...new Set([...(p.settingOpen||[]),'ai'])];p.openSettings('edit-ai')}
/** Is a text service chosen that Home Assistant knows? */
export function aiReady(p){const id=p.draft?.preferences?.ai_text_entity||p.data?.preferences?.ai_text_entity||'';return entities(p).some(([e])=>e===id)}
function defaultEntity(p){const id=p.data?.preferences?.ai_text_entity||'';return entities(p).some(([e])=>e===id)?id:''}
function defaultImageEntity(p){const id=p.data?.preferences?.ai_image_entity||'';return imageEntities(p).some(([e])=>e===id)?id:''}
function settingsAllowed(p){return p.isConnected&&p.hass?.user?.id&&p.hass.user.is_admin&&p.tab==='settings'&&!p.accessGate&&!p.accessAdmin&&!p.accessPersonal&&!p.platformPanel&&!p.data?.access?.restricted&&!p.ownerDocument.hidden&&(!p.data.protected||p.data.settings_unlocked)}
function renderSettings(p,t,locale){
 const area=p.shadowRoot.querySelector('[data-ai-settings]');if(!area||!settingsAllowed(p))return;
 const scope=JSON.stringify([p.hass.user.id,p.accessEpoch]);let st=settingsState.get(p);if(!st||st.scope!==scope){st={scope,status:'',busy:false};settingsState.set(p,st)}
 const saved=p.data.preferences?.ai_enabled===true,draft=p.draft?.preferences?.ai_enabled===true,list=entities(p);
 const steps=el(p,'details');steps.append(el(p,'summary',t('Einrichtungshilfe','Setup help')),el(p,'p',''));area.append(steps);
 const info=el(p,'p',saved?t('KI-Assistent ist aktiviert.','AI assistant is enabled.'):t('KI-Assistent ist deaktiviert.','AI assistant is disabled.'));area.append(info);
 area.append(el(p,'small',''));
 const label=el(p,'label',t('Standard-KI-Entität','Default AI entity')),select=el(p,'select');select.dataset.aiDefault='true';
 const empty=el(p,'option',t('Keine Standardauswahl','No default'));empty.value='';select.append(empty);
 for(const [id,state] of list){const opt=el(p,'option',String(state.attributes?.friendly_name||id));opt.value=id;select.append(opt)}
 const selected=p.draft?.preferences?.ai_text_entity||'';
 if(selected&&!list.some(([id])=>id===selected)){const opt=el(p,'option',selected+' · '+t('Nicht verfügbar','Unavailable'));opt.value=selected;select.append(opt)}
 select.value=selected;select.disabled=st.busy;label.append(select);area.append(label);
 select.addEventListener('change',()=>{if(!settingsAllowed(p)||!p.draft||st.busy)return;p.draft.preferences.ai_text_entity=select.value;st.status='';p.render()});
 const imageLabel=el(p,'label',t('Bildanbieter (optional)','Image provider (optional)')),imageSelect=el(p,'select');imageSelect.dataset.aiImageDefault='true';
 const noImage=el(p,'option',t('Keine KI-Bilder','No AI images'));noImage.value='';imageSelect.append(noImage);
 const imageOptions=imageEntities(p),imageValue=p.draft?.preferences?.ai_image_entity||'';
 for(const [id,state] of imageOptions){const opt=el(p,'option',String(state.attributes?.friendly_name||id));opt.value=id;imageSelect.append(opt)}
 if(imageValue&&!imageOptions.some(([id])=>id===imageValue)){const opt=el(p,'option',imageValue+' · '+t('Nicht verfügbar','Unavailable'));opt.value=imageValue;imageSelect.append(opt)}
 imageSelect.value=imageValue;imageSelect.disabled=st.busy;imageLabel.append(imageSelect);area.append(imageLabel);
 imageSelect.addEventListener('change',()=>{if(!settingsAllowed(p)||!p.draft||st.busy)return;p.draft.preferences.ai_image_entity=imageSelect.value;st.status='';p.render()});
 if(!list.length)area.append(el(p,'p',t('Keine verfügbare textfähige AI-Task-Entität gefunden.','No available text-capable AI Task entity found.')));
 const unavailable=Object.entries(p.hass?.states||{}).filter(([id,state])=>['unavailable','unsupported'].includes(aiEntityStatus(id,state)));
 if(unavailable.length){const detail=el(p,'details');detail.append(el(p,'summary',t('Nicht geeignete / verfügbare Entitäten','Unsupported / unavailable entities')+' ('+unavailable.length+')'));for(const [id,state] of unavailable)detail.append(el(p,'p',String(state.attributes?.friendly_name||id)+' · '+(aiEntityStatus(id,state)==='unsupported'?t('Keine Datengenerierung','No data generation'):t('Nicht verfügbar','Unavailable'))));area.append(detail)}
 const link=el(p,'a',t('KI-Integrationen in Home Assistant öffnen','Open AI integrations in Home Assistant'));link.href='/config/integrations';link.target='_blank';link.rel='noopener noreferrer';area.append(link);
 const check=button(p,st.busy?t('Verbindung wird geprüft …','Testing connection …'):t('Verbindung testen','Test connection'),async()=>{
  if(!settingsAllowed(p)||st.busy||p.busy||p.activeDialog||!saved||!draft||!defaultEntity(p)||p.draft?.preferences?.ai_text_entity!==defaultEntity(p))return;
  const entity=defaultEntity(p);
  if(!await p.confirmDialog(t('Eine feste Testnachricht ohne Haushaltsdaten an die KI senden? Der Anbieter kann Kosten berechnen.','Send a fixed test message without household data to the AI? The provider may charge fees.')))return;
  if(!settingsAllowed(p)||settingsState.get(p)!==st||defaultEntity(p)!==entity||p.data.preferences.ai_enabled!==true||p.draft?.preferences?.ai_enabled!==true)return;
  st.busy=true;st.status='';p.render();
  try{const response=await p.request('ai_draft',{mode:'test',entity,text:'Alltagshub connectivity check',language:locale,consent:true});if(settingsAllowed(p)&&settingsState.get(p)===st&&defaultEntity(p)===entity)st.status=response?.mode==='test'&&response.draft?.status==='ok'?'ok':'invalid_response'}
  catch(e){if(settingsState.get(p)===st)st.status=aiErrorKey(e)}finally{st.busy=false;if(settingsAllowed(p)&&settingsState.get(p)===st)p.render()}
 },'active');check.dataset.aiTest='true';check.disabled=st.busy||!saved||!draft||!defaultEntity(p)||p.draft?.preferences?.ai_text_entity!==defaultEntity(p)||p.busy;area.append(check);
 if(!saved||p.settingsDirty()){
 const checkbox=p.shadowRoot.querySelector('[data-pref="ai_enabled"]');
 const save=button(p,t('KI-Einstellungen speichern','Save AI settings'),async()=>{
  if(!settingsAllowed(p)||p.busy||p.activeDialog||p.wizard||p.conflict||p.draft?.preferences?.ai_enabled!==true||!p.settingsDirty()||!p.validateSettings())return;
  const user=p.hass.user.id,epoch=p.accessEpoch;
  if(!await p.confirmDialog(t('Alle offenen allgemeinen Einstellungen jetzt speichern? Danach kehrst du zur KI-Einrichtung zurück.','Save all pending general settings now? You will then return to AI setup.')))return;
  if(!settingsAllowed(p)||p.hass.user.id!==user||p.accessEpoch!==epoch||p.busy||p.conflict||p.draft?.preferences?.ai_enabled!==true||!p.validateSettings())return;
  if(await p.mutate({action:'configure',...p.draft})&&p.hass?.user?.id===user&&p.accessEpoch===epoch&&p.data?.preferences?.ai_enabled===true)openAISettings(p);
 },'active');save.dataset.aiSaveActivation='true';const sync=()=>{save.disabled=!checkbox?.checked||p.busy||p.conflict||p.wizard};sync();checkbox?.addEventListener('change',sync);area.append(save,el(p,'small',t('Speichere zuerst die Einstellungen und teste anschließend die Verbindung.','Save settings first, then test the connection.')));
 }
 if(st.status){const msg=el(p,'p',st.status==='ok'?t('Verbindung erfolgreich: gültige KI-Testantwort erhalten.','Connection successful: valid AI test response received.'):errorText(t,st.status));msg.setAttribute('role','status');msg.dataset.aiTestStatus=st.status;area.append(msg)}
 area.append(el(p,'small',''));
}
export function recipeInput(d){return [d?.title,d?.yield?'Servings: '+d.yield:'',d?.ingredients,d?.instructions,d?.notes].filter(Boolean).join('\n\n')}
export function mealSeason(date,latitude,locale){
 const t=(de,en)=>locale==='de'?de:en,month=Number(String(date||'').slice(5,7))||1,south=Number(latitude)<0,index=Math.floor(((south?month+6:month)%12)/3);
 return [t('Winter','winter'),t('Frühling','spring'),t('Sommer','summer'),t('Herbst','autumn')][index];
}
export function composeMealRequest(text,plan,foodRules,locale,extra={}){
 const t=(de,en)=>locale==='de'?de:en,rows=[];
 for(const [key,label] of [['count',t('Mahlzeiten','Meals')],['minutes',t('Maximale Kochzeit (Min.)','Maximum cooking time (min)')],['budget',t('Budget','Budget')],['stock',t('Vorhandene Zutaten','Available ingredients')]]){
  const value=String(plan?.[key]??'').trim();if(value)rows.push(label+': '+value);
 }
 if(foodRules)rows.push(foodRules);
 if(extra.season)rows.push(t('Jahreszeit','Season')+': '+extra.season+' – '+t('bevorzugt saisonale Zutaten','prefer seasonal ingredients'));
 if(extra.library?.length)rows.push(t('Eigene Rezepte des Haushalts (passende bevorzugen, Titel exakt übernehmen)','The household\'s own recipes (prefer fitting ones, copy the title exactly)')+': '+extra.library.join('; '));
 return [String(text||'').trim()||(rows.length?t('Schlage passende Mahlzeiten oder Rezepte vor.','Suggest suitable meals or recipes.'):''),rows.join('\n')].filter(Boolean).join('\n\n');
}
function selectedFoodRules(p,s,t){
 if(!p.hass?.user?.is_admin||!p.data.settings_unlocked)return '';
 const people=(p.data.people||[]).filter(x=>s.foodIds.has(x.id)&&x.food);
 return [['avoid',t('Zwingend ausschließen','Strictly exclude')],['dislike',t('Nicht bevorzugt','Disliked')],['prefer',t('Bevorzugt','Preferred')],['style',t('Ernährungsweise','Dietary style')]].map(([key,title])=>{const values=[...new Set(people.map(x=>String(x.food[key]||'').trim()).filter(Boolean))];return values.length?title+': '+values.join('; '):''}).filter(Boolean).join('\n');
}
function effectiveRequest(p,s,t,locale){if(modes[p.tab]!=='meals')return composeMealRequest(s.text,s.plan,selectedFoodRules(p,s,t),locale);return composeMealRequest(s.text,s.plan,selectedFoodRules(p,s,t),locale,{season:mealSeason(p.data?.today,p.hass?.config?.latitude,locale),library:s.useLibrary===true?(s.library||[]).map(r=>r.title):[]})}
function aiLanguage(p,locale){const code=String(p.hass?.locale?.language||p.hass?.language||'').toLowerCase().slice(0,2);return ['de','en','fr','nl','pl','da','es','it','sv'].includes(code)?code:locale}
const titleKey=x=>String(x||'').toLocaleLowerCase().replace(/\s+/g,' ').trim();
async function loadLibrary(p,s){
 if(s.library||p.data.preferences?.recipes_enabled===false)return;
 const seen=new Map();
 for(const [favorites,page] of [[true,0],[false,0],[false,1],[false,2],[false,3]]){
  const result=await p.request('recipe_read',{action:'list',query:'',favorites,page,thumbnails:false});
  for(const row of result?.items||[]){const title=String(row.title||'').replace(/[;\n]+/g,' ').trim().slice(0,80);if(title&&!seen.has(titleKey(title)))seen.set(titleKey(title),{id:row.id,title,servings:p.recipeBase?.(row)||2})}
  if(seen.size>=80||!favorites&&(page+1)*(result?.page_size||24)>=(result?.total||0))break;
 }
 s.library=[...seen.values()].slice(0,80);
}
async function generate(p,s,t,locale){
 if(modes[p.tab]==='meals'&&s.useLibrary===true&&!s.library){try{await loadLibrary(p,s)}catch{s.library=[]}if(!permitted(p)||states.get(p)!==s)return}
 const source=effectiveRequest(p,s,t,locale);
 if(!permitted(p)||p.busy||s.busy||p.activeDialog||!source.trim()||source.length>12000||!s.entity||s.entity!==defaultEntity(p))return;
 const epoch=++s.epoch,mode=modes[p.tab],entity=s.entity;
 if(await p.askDialog(t('Dieser Text wird an den konfigurierten Anbieter gesendet. Externe Verarbeitung und Kosten sind möglich. Keine Namen oder Diagnosen eingeben. KI ersetzt keine Allergensicherheitsprüfung.','This text will be sent to the configured provider. External processing and charges may apply. Do not enter names or diagnoses. AI cannot verify allergen safety.')+'\n\n'+source,{title:t('Anfrage prüfen','Review request'),label:t('Senden','Send')})!==true||!current(p,s,epoch)||effectiveRequest(p,s,t,locale)!==source||s.entity!==entity)return;
 s.busy=true;s.error='';s.result=null;p.render();
 try{
  const wireMode=mode==='meals'&&p.data.preferences?.recipes_enabled!==false?'meal_recipes':mode;
  const result=await p.request('ai_draft',{mode:wireMode,entity,text:source,language:aiLanguage(p,locale),consent:true});
  if(!current(p,s,epoch)||result?.mode!==wireMode||!result.draft)return;
  s.result=result.draft;s.resultWeek=p.mealWeek||(p.mealDefaultWeek?.()||p.data.week);s.resultRevision=p.data.revision;
 }catch(e){if(current(p,s,epoch))s.error=errorText(t,aiErrorKey(e))}
 finally{if(current(p,s,epoch)){s.busy=false;p.render()}}
}
export function availableMealDates(week,today,rows,events,slot='dinner'){
 return Array.from({length:7},(_,i)=>addDays(week,i)).filter(day=>day>=today&&!rows.some(r=>r.date===day&&r.slot===slot)&&!events.some(r=>r.date===day));
}
function renderSuggestionImage(p,s,row,result,t,locale){
 const entity=defaultImageEntity(p);if(!entity||p.hass?.user?.is_admin!==true||p.data.preferences?.recipes_enabled===false)return;
 if(row.image){const img=el(p,'img');img.className='ai-suggestion-image';img.src='data:image/jpeg;base64,'+row.image;img.alt=t('KI-Illustration des Gerichts','AI illustration of the dish');result.append(img);return}
 const make=button(p,row.imageBusy?t('Bild wird erstellt …','Generating image …'):t('Bild erzeugen','Generate image'),async()=>{
  const title=String(row.title||'').trim().slice(0,160),epoch=s.epoch;if(!title||row.imageBusy||s.busy||p.busy||p.activeDialog||defaultImageEntity(p)!==entity)return;
  if(!await p.confirmDialog(t('Nur diesen Gerichtstitel an den gewählten Bildanbieter senden? Es können Kosten entstehen: ','Send only this dish title to the selected image provider? Charges may apply: ')+title)||!current(p,s,epoch))return;
  row.imageBusy=true;row.imageError='';p.render();
  try{const response=await p.request('ai_draft',{mode:'recipe_image',entity,text:title,language:aiLanguage(p,locale),consent:true});if(!current(p,s,epoch)||response?.mode!=='recipe_image')return;const data=await downloadGeneratedImage(p,response.draft?.url);if(current(p,s,epoch))row.image=data}
  catch{if(current(p,s,epoch))row.imageError=t('Bild konnte nicht erstellt werden. Prüfe in den KI-Einstellungen den Bildanbieter und in Home Assistant dessen Modell.','Unable to generate image. Check the image provider in AI settings and its model in Home Assistant.')}
  finally{row.imageBusy=false;if(current(p,s,epoch))p.render()}
 });make.dataset.aiSuggestionImage='true';make.disabled=!!row.imageBusy||s.busy||p.busy;result.append(make);
 if(row.imageError){const note=el(p,'p',row.imageError);note.setAttribute('role','alert');result.append(note)}
}
// Meals page without AI: show the feature greyed out with a pointer to the AI settings.
function renderLocked(p,t){
 if(p.tab!=='meals'||!p.data?.access||p.data.access.restricted||p.data.preferences?.meals_enabled===false||p.data.preferences?.ai_enabled===true||p.demoActive||p.accessGate||p.accessAdmin||p.accessPersonal||p.platformPanel||p.wizard||p.hasActiveEditor?.())return;
 const main=p.shadowRoot.querySelector('main');if(!main||main.querySelector('.ai-locked'))return;
 const weekly=main.querySelector('section.weekly-suggestions');
 if(weekly){
  // The local week suggestion stays usable; AI is shown as the greyed second source with a short setup hint.
  const hint=el(p,'div');hint.className='ai-locked';hint.append(el(p,'p',t('Für Vorschläge mit KI muss zuerst KI eingerichtet werden.','AI needs to be set up first for AI suggestions.')));
  if(p.hass?.user?.is_admin){const setup=button(p,t('KI einrichten','Set up AI'),()=>openAISettings(p));setup.dataset.aiLockedSetup='true';hint.append(setup)}
  weekly.append(hint);return
 }
 const section=el(p,'section');section.className='alltagshub-ai ai-locked';
 section.append(el(p,'style','.ai-locked>h3,.ai-locked textarea,.ai-locked button[disabled]{opacity:.55}.ai-locked h3{margin:0 0 8px;font-size:var(--font-heading)}.ai-locked p{margin:0 0 12px;color:var(--muted)}.ai-locked textarea{width:100%;min-height:72px;box-sizing:border-box}.ai-locked .ai-controls{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}'));
 section.append(el(p,'h3',t('Mahlzeiten vorschlagen (KI)','Suggest meals (AI)')),el(p,'p',t('Dafür muss zuerst KI eingerichtet werden: einen KI-Anbieter in Home Assistant hinzufügen und unter Einstellungen → Integrationen auswählen.','AI needs to be set up first: add an AI provider in Home Assistant and choose it under Settings → Integrations.')));
 const area=el(p,'textarea');area.disabled=true;area.placeholder=t('z. B. Drei schnelle Abendessen …','e.g. Three quick dinners …');section.append(area);
 const controls=el(p,'div');controls.className='ai-controls';const run=button(p,t('Vorschläge prüfen','Review suggestions'),()=>{});run.disabled=true;controls.append(run);
 if(p.hass?.user?.is_admin){const setup=button(p,t('KI einrichten','Set up AI'),()=>openAISettings(p));setup.dataset.aiLockedSetup='true';controls.append(setup)}
 section.append(controls);main.append(section);
}
function libraryMatch(s,row){return s.useLibrary!==true?null:(s.library||[]).find(r=>titleKey(r.title)===titleKey(row.title))||null}
async function adopt(p,s,row,t,target){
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
   const week=p.mealWeek||(p.mealDefaultWeek?.()||p.data.week),slot=target?.slot||'dinner',days=availableMealDates(week,p.data.today,p.mealRows||[],p.mealEvents||[],slot),day=target?.day||days[0];
   if(p.mealError||p.mealExternalError||!days.includes(day)||s.resultWeek!==week||s.resultRevision!==p.data.revision){p.notice=t('Bitte freie Mahlzeiten und aktuellen Plan erneut prüfen.','Review free meal slots and refresh the plan.');p.render();return}
   const own=libraryMatch(s,row);
   if(own)p.mealDraft={...p.mealBlank(day),slot,title:own.title,recipe_id:own.id,servings:own.servings||2,base_servings:0,weekly_revision:p.data.revision};
   else{const {image,...recipe}=row;p.mealDraft={...p.mealBlank(day),slot,title:row.title,note:row.note,weekly_revision:p.data.revision,...(row.ingredients&&row.instructions?{servings:Number(row.servings),generated_recipe:structuredClone(recipe),revision:p.data.revision,...(image?{generated_image:image}:{})}: {})}}p.mealPickerOpen=false;p.mealQuery=row.title.slice(0,200);p.mealRecipes=[];void p.mealRecipeSearch?.();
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
 const configured=defaultEntity(p);
 const section=el(p,'section');section.className='alltagshub-ai';
 section.append(el(p,'style','.alltagshub-ai{min-width:0;overflow-wrap:anywhere;scroll-margin-top:80px}.ai-context-trigger{min-height:44px;white-space:normal;flex-shrink:0;color:var(--accent);border-color:var(--line)}@media(max-width:600px){.pageintro:has(.ai-context-trigger){flex-wrap:wrap}.ai-context-trigger{max-width:100%}}.alltagshub-ai summary{cursor:pointer;min-height:44px;display:flex;align-items:center;font-weight:650}.alltagshub-ai .ai-controls{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}.alltagshub-ai textarea{width:100%;min-height:120px;resize:vertical;box-sizing:border-box}.alltagshub-ai .ai-result{border:1px solid var(--line);border-radius:var(--radius-card-mobile);padding:var(--space-3);margin:var(--space-2) 0;white-space:pre-wrap;overflow-wrap:anywhere}.ai-result h4{margin:0 0 var(--space-3);font-size:var(--font-heading)}.ai-result-field h5{font-size:var(--font-label);margin:0 0 var(--space-1);color:var(--muted)}.ai-result-field p{margin:0 0 var(--space-3)}.ai-collapse{margin-top:var(--space-2);min-height:44px}.ai-setup-steps{padding-inline-start:24px;line-height:1.55}.ai-setup-steps li+li{margin-top:var(--space-2)}[data-ai-settings] a{display:block;color:var(--accent);padding-block:var(--space-2);overflow-wrap:anywhere} .alltagshub-ai .ai-main>summary{font-size:var(--font-heading);gap:10px;color:var(--accent);list-style:none}.alltagshub-ai .ai-main>summary::-webkit-details-marker{display:none}.alltagshub-ai .ai-main>summary::before{content:"›";font-size:24px}.alltagshub-ai .ai-main[open]>summary::before{transform:rotate(90deg)}.alltagshub-ai .ai-main>p{margin:8px 0 16px}.alltagshub-ai .ai-main>label{display:grid;gap:6px;margin:12px 0}.alltagshub-ai .ai-main>details{border:1px solid var(--line);border-radius:var(--radius-control);padding:4px 12px;margin:12px 0;min-width:0}.alltagshub-ai .ai-main>details>summary{color:var(--ink);font-weight:600;white-space:normal}.alltagshub-ai .ai-main>details input:not([type=checkbox]){width:100%;min-width:0;box-sizing:border-box}.alltagshub-ai .ai-main>details>button{margin:8px 0 12px;max-width:100%;white-space:normal}.alltagshub-ai .ai-controls>button{flex:1 1 130px;min-height:44px;min-width:0;white-space:normal}.alltagshub-ai .ai-result button{white-space:normal}.alltagshub-ai .ai-reset{border-color:transparent;color:var(--muted);background:transparent}.alltagshub-ai label{margin-block-start:var(--space-3)}.alltagshub-ai .ai-result{box-shadow:none}.alltagshub-ai .ai-result [data-ai-adopt]{background:var(--accent-soft);border-color:transparent;color:var(--ink)}.alltagshub-ai small{display:block;line-height:1.5}.alltagshub-ai fieldset{min-width:0;min-inline-size:0;box-sizing:border-box}.alltagshub-ai .ai-local-recipes,.alltagshub-ai .ai-food-profiles{min-width:0;overflow-wrap:anywhere;border:1px solid var(--line);border-radius:var(--radius-control);padding:12px;margin:12px 0}.alltagshub-ai .ai-local-recipes input{width:100%;min-width:0}.alltagshub-ai .ai-food-profiles button,.alltagshub-ai .ai-local-recipes button{max-width:100%;white-space:normal;min-height:44px}'));
 const weekly=mode==='meals'?main.querySelector('section.weekly-suggestions'):null;
 if(weekly){section.append(suggestModeSwitch(p,t,'ai',true));if(p.mealSuggestOpenAI){p.mealSuggestOpenAI=false;s.open=true}}
 const details=el(p,'details'),summary=el(p,'summary',({recipe:p.recipeCurrent?.()?t('Rezeptvarianten erstellen','Create recipe variations'):t('Rezept erstellen mit KI','Create recipe with AI'),meals:t('Mahlzeiten vorschlagen','Suggest meals'),shopping:t('Einkaufsartikel aus Text','Shopping items from text')})[mode]);details.className='ai-main';details.open=s.open||!!weekly;details.addEventListener('toggle',()=>{if(details.isConnected)s.open=details.open});details.append(summary);
 details.append(el(p,'p',({recipe:'',meals:'',shopping:'',todos:t('Aus einer Beschreibung konkrete Aufgaben ableiten.','Turn a description into concrete tasks.')})[mode]));
 
 if(mode==='meals'&&p.data.preferences?.recipes_enabled!==false){
  const local=el(p,'details');local.className='ai-local-recipes';local.append(el(p,'summary',t('Vorhandene Rezepte suchen','Find existing recipes')),el(p,'small',''));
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
     const week=p.mealWeek||(p.mealDefaultWeek?.()||p.data.week),day=p.data.today>=week&&p.data.today<=addDays(week,6)?p.data.today:week;
     p.mealDraft={...p.mealBlank(day),title:row.title,recipe_id:row.id,servings:p.recipeBase(row)||2};p.mealPickerOpen=false;p.mealQuery='';p.mealRecipes=[];p.render();
    });list.append(use)}
    if(result.total>rows.length)list.append(el(p,'small',t('Weitere Treffer: Suche verfeinern.','More matches: refine your search.')));
   }catch(e){if(current(p,s,epoch)&&list.isConnected)list.textContent=errorText(t,aiErrorKey(e))}
   finally{if(list.isConnected)search.disabled=false}
  });local.append(label,search,list);details.append(local);
 }
 if(!configured){details.append(el(p,'p',t('Der KI-Anbieter ist noch nicht eingerichtet oder aktuell nicht verfügbar.','The AI provider is not configured or is currently unavailable.')));if(p.hass?.user?.is_admin)details.append(button(p,t('KI-Einstellungen öffnen','Open AI settings'),()=>openAISettings(p)))}
 else{
  const inputLabel=el(p,'label',t('Was wünschst du dir?','What would you like?')),input=el(p,'textarea');input.dataset.aiText='true';input.maxLength=12000;input.value=s.text;input.disabled=s.busy;input.placeholder=({recipe:t('z. B. Pasta für zwei Personen …','e.g. Pasta for two people …'),meals:t('z. B. Drei schnelle Abendessen …','e.g. Three quick dinners …'),shopping:t('z. B. Milch, Äpfel und Brot …','e.g. Milk, apples and bread …'),todos:t('z. B. Eine Geburtstagsfeier vorbereiten …','e.g. Prepare a birthday party …')})[mode];inputLabel.append(input);details.append(inputLabel);
  if(mode==='meals'||recipe){
   const profiles=(p.hass?.user?.is_admin&&p.data.settings_unlocked?(p.data.people||[]):[]).filter(person=>person.food&&Object.values(person.food).some(Boolean));
   if(profiles.length){
    const group=el(p,'details');group.className='ai-food-profiles';group.append(el(p,'summary',t('Ernährung & Vorlieben','Food preferences')));
    group.append(el(p,'small',''));
    for(const person of profiles){const label=el(p,'label');label.className='checkline';const check=el(p,'input');check.type='checkbox';check.checked=s.foodIds.has(person.id);check.disabled=s.busy;check.addEventListener('change',()=>{if(check.checked)s.foodIds.add(person.id);else s.foodIds.delete(person.id);s.result=null;sync()});label.append(check,el(p,'span',person.name));group.append(label)}
    details.append(group);
   }
  }
  if(mode==='meals'){
   const fields=el(p,'details');fields.className='ai-plan-constraints';fields.append(el(p,'summary',t('Anzahl, Kochzeit & Budget','Number, cooking time & budget')));
   for(const [key,title,placeholder] of [['count',t('Anzahl Mahlzeiten','Number of meals'),'3'],['minutes',t('Max. Kochzeit (Min.)','Max. cooking time (min)'),'30'],['budget',t('Budget (optional)','Budget (optional)'),priced('30 EUR')],['stock',t('Vorhandene Zutaten','Available ingredients'),'Reis / rice']]){
    const label=el(p,'label',title),field=el(p,'input');field.type=key==='count'||key==='minutes'?'number':'text';if(field.type==='number'){field.min='1';field.max=key==='count'?'7':'1440';field.step='1'}field.maxLength=key==='stock'?500:100;field.placeholder=placeholder;field.value=s.plan[key]||'';field.disabled=s.busy;field.addEventListener('input',()=>{s.plan[key]=field.value;s.result=null;sync()});label.append(field);fields.append(label);
   }
   details.append(fields);
   if(p.data.preferences?.recipes_enabled!==false){const own=el(p,'label');own.className='checkline ai-own-recipes';const check=el(p,'input');check.type='checkbox';check.dataset.aiOwnRecipes='true';check.checked=s.useLibrary===true;check.disabled=s.busy;check.addEventListener('change',()=>{s.useLibrary=check.checked;s.result=null;sync()});own.append(check,el(p,'span',t('Eigene Rezepte einbeziehen (Titel werden mitgesendet)','Include my recipes (titles are sent)')));details.append(own)}
  }
  const presets=el(p,'div');presets.className='ai-controls ai-prompt-presets';presets.setAttribute('role','group');presets.setAttribute('aria-label',t('Optionale Textvorlagen','Optional prompt templates'));const templates=aiPromptTemplates(mode,locale);if(recipe&&p.recipeCurrent?.()&&!p.recipeEditing)templates.push(['alternative',t('Vegetarische Alternative','Vegetarian alternative'),t('Schlage eine vegetarische Alternative zu folgendem Gericht vor: ','Suggest a vegetarian alternative to this dish: ')+String(p.recipeCurrent()?.title||'').slice(0,200)+t('. Gib Zutatenmengen und Zubereitungsschritte an.','. Include ingredient quantities and cooking steps.')]);for(const [id,title,prompt] of templates){const preset=button(p,title,()=>{if(!permitted(p)||states.get(p)!==s||s.busy||p.busy||p.activeDialog||s.text.trim())return;s.text=prompt;s.result=null;s.error='';input.value=prompt;sync();input.focus()});preset.dataset.aiPreset=id;preset.disabled=s.busy||p.busy||!!s.text.trim();presets.append(preset)}inputLabel.after(presets);
  const controls=el(p,'div');controls.className='ai-controls';const run=button(p,s.busy?t('KI arbeitet …','Generating …'):t('Vorschläge prüfen','Review suggestions'),()=>generate(p,s,t,locale),'active');run.dataset.aiGenerate='true';
  const sync=()=>{const source=effectiveRequest(p,s,t,locale);run.disabled=s.busy||!s.entity||!source.trim()||source.length>12000||p.busy||[...details.querySelectorAll('.ai-plan-constraints input')].some(x=>!x.checkValidity());for(const preset of presets.querySelectorAll('button'))preset.disabled=s.busy||p.busy||!!s.text.trim()};sync();
 
  input.addEventListener('input',()=>{s.text=input.value;s.result=null;sync()});
  if(recipe&&p.recipeEditing){const copy=button(p,t('Text aus Entwurf übernehmen','Copy text from draft'),()=>{if(s.busy)return;const source=recipeInput(p.recipeDraft);if(source.length>12000){s.error=t('Rezepttext überschreitet 12.000 Zeichen. Bitte einen kürzeren Ausschnitt manuell eingeben.','Recipe text exceeds 12,000 characters. Enter a shorter excerpt manually.');s.open=true;p.render();return}s.text=source;s.error='';s.open=true;s.result=null;p.render()});copy.dataset.aiCopyRecipe='true';copy.disabled=s.busy;controls.append(copy)}
  const reset=button(p,t('Zurücksetzen','Reset'),()=>{clear(p);record(p).open=true;p.render()});reset.className='ai-reset';reset.disabled=s.busy;controls.append(run,reset);details.append(controls);
 }
 if(s.error){const err=el(p,'p',s.error);err.setAttribute('role','alert');details.append(err)}
 if(s.result){
  details.append(el(p,'h3',t('KI-Vorschläge · bitte prüfen','AI suggestions · review required')),el(p,'small',t('KI kann Fehler machen. Prüfe Mengen, Inhalte, Termine und Eignung. Es wird nichts automatisch gespeichert.','AI may make mistakes. Check amounts, content, dates and suitability. Nothing is saved automatically.')));
  const rows=recipe?[s.result]:mode==='meals'?s.result.suggestions:s.result.items;
  for(const row of rows||[]){const result=el(p,'article');result.className='ai-result';result.append(el(p,'h4',row.title||row.name||''));const own=mode==='meals'?libraryMatch(s,row):null;if(own){const badge=el(p,'p',t('Aus deinen Rezepten','From your recipes'));badge.className='ai-own-recipe';result.append(badge)}else if(mode==='meals'&&row.ingredients)renderSuggestionImage(p,s,row,result,t,locale);if(!own&&(recipe||mode==='meals'&&row.ingredients)){for(const [key,name] of [['servings',t('Originalportionen','Original servings')],['ingredients',t('Zutaten','Ingredients')],['instructions',t('Zubereitung','Instructions')],['notes',t('Notizen','Notes')],['description',t('Beschreibung','Description')],['prep_time',t('Vorbereitung (geschätzt)','Prep (estimated)')],['cook_time',t('Kochzeit (geschätzt)','Cook time (estimated)')]])if(row[key]){const field=el(p,'div');field.className='ai-result-field';field.append(el(p,'h5',name),el(p,'p',row[key]));result.append(field)}}else if(row.note||row.quantity)result.append(el(p,'p',row.note||row.quantity));let target;let dateSelect,slotSelect;
  if(mode==='meals'){
   const slotLabel=el(p,'label',t('Mahlzeit','Meal')),dayLabel=el(p,'label',t('Freier Tag','Free day'));slotSelect=el(p,'select');dateSelect=el(p,'select');slotSelect.dataset.aiMealSlot='true';dateSelect.dataset.aiMealDate='true';
   for(const [value,name] of [['dinner',t('Abendessen','Dinner')],['lunch',t('Mittagessen','Lunch')],...(p.data.preferences?.meal_breakfast===true?[['breakfast',t('Frühstück','Breakfast')]]:[])]){const opt=el(p,'option',name);opt.value=value;slotSelect.append(opt)}
   const sync=()=>{dateSelect.replaceChildren();for(const day of availableMealDates(p.mealWeek||(p.mealDefaultWeek?.()||p.data.week),p.data.today,p.mealRows||[],p.mealEvents||[],slotSelect.value)){const opt=el(p,'option',day);opt.value=day;dateSelect.append(opt)}if(!dateSelect.options.length){const opt=el(p,'option',t('Kein freier Tag','No free day'));opt.value='';dateSelect.append(opt)}};
   sync();slotSelect.addEventListener('change',()=>{sync();use.disabled=!dateSelect.value||s.busy||p.busy});slotLabel.append(slotSelect);dayLabel.append(dateSelect);result.append(slotLabel,dayLabel);
  }
  const use=button(p,t('Als Entwurf übernehmen','Copy as draft'),()=>adopt(p,s,row,t,slotSelect?{slot:slotSelect.value,day:dateSelect.value}:undefined));use.dataset.aiAdopt='true';use.disabled=s.busy||p.busy||!!dateSelect&&!dateSelect.value;result.append(use);details.append(result)}
 }
 section.append(details);
 if(weekly)weekly.after(section);else main.append(section);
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
 const imageEntity=defaultImageEntity(p);
 let state=imageDrafts.get(p);const scope=JSON.stringify([p.hass.user.id,p.accessEpoch]);if(state?.draft!==draft||state.scope!==scope||state.entity!==imageEntity){state={draft,scope,entity:imageEntity,busy:false,error:'',preview:''};imageDrafts.set(p,state)}
 const valid=()=>imageDraftAllowed(p)&&p.isConnected&&p.recipeDraft===draft&&imageDrafts.get(p)===state&&defaultImageEntity(p)===state.entity&&JSON.stringify([p.hass.user.id,p.accessEpoch])===scope;
 const section=el(p,'section');section.className='ai-image-draft';const hint=el(p,'small','');section.append(el(p,'h3',t('Optionales KI-Rezeptbild','Optional AI recipe image')),hint);
 if(!imageEntity)return;
 
 const generate=button(p,state.busy?t('Bild wird erstellt …','Generating image …'):t('Bild generieren','Generate image'),async()=>{
  const title=String(draft.title||'').trim(),entity=state.entity;if(!valid()||p.busy||state.busy||p.activeDialog||!title||title.length>160||defaultImageEntity(p)!==entity)return;
  if(!await p.confirmDialog(t('Nur diesen Gerichtstitel an den gewählten Bildanbieter senden? Es können Kosten entstehen: ','Send only this dish title to the selected image provider? Charges may apply: ')+title)||!valid()||draft.title.trim()!==title)return;
  state.busy=true;state.preview='';state.error='';p.render();
  try{const response=await p.request('ai_draft',{mode:'recipe_image',entity,text:title,language:locale,consent:true});if(!valid()||response?.mode!=='recipe_image')return;const data=await downloadGeneratedImage(p,response.draft?.url);if(valid()&&draft.title.trim()===title)state.preview=data}
  catch{if(valid())state.error=t('Bild konnte nicht erstellt oder geladen werden. Prüfe den Anbieter in Home Assistant.','Unable to generate or load image. Check the provider in Home Assistant.')}
  finally{state.busy=false;if(valid())p.render()}
 },'active');generate.dataset.aiImageGenerate='true';
 const sync=()=>{const named=!!String(draft.title||'').trim();generate.disabled=state.busy||p.busy||!state.entity||!named;hint.textContent=named?'':t('Gib zuerst einen Rezeptnamen ein.','Enter a recipe name first.')};main.querySelector('[data-recipe-field="title"]')?.addEventListener('input',()=>{queueMicrotask(sync);state.preview='';section.querySelector('.ai-image-preview')?.remove()});sync();section.append(generate);
 if(state.error){const note=el(p,'p',state.error);note.setAttribute('role','alert');section.append(note)}
 if(state.preview){const preview=el(p,'div');preview.className='ai-image-preview';const img=el(p,'img');img.src='data:image/jpeg;base64,'+state.preview;img.alt=t('KI-Illustration des Gerichts','AI illustration of the dish');preview.append(img,button(p,t('Bild zum Entwurf hinzufügen','Add image to draft'),()=>{if(!valid()||state.busy||!state.preview||draft.images.length>=10)return;draft.images.push(state.preview);state.preview='';p.notice=t('KI-Bild zum Entwurf hinzugefügt. Erst Speichern übernimmt das Rezeptbild.','AI image added to draft. Save the recipe to keep the image.');p.render()}),button(p,t('Verwerfen','Discard'),()=>{state.preview='';p.render()}));section.append(preview)}
 main.append(section)
}

// Seven-day briefing: aggregate only, with provisional future rows clearly marked.
const weeklyBriefStates=new WeakMap();
export function weeklyBriefCounts(data){
 if(!data?.access||data.access.restricted||!(data.access.role==='admin'||data.access.others===true)||!/^\d{4}-\d{2}-\d{2}$/.test(data.today||''))return null;
 const start=Date.parse(data.today+'T12:00:00Z');if(!Number.isFinite(start))return null;
 const dateAt=i=>new Date(start+i*86400000).toISOString().slice(0,10),rows=new Map();
 for(const x of [...(data.rows||[]),...(data.next_rows||[])])if(x?.id&&!x.done&&!x.skipped&&typeof x.date==='string')rows.set(x.id,x);
 const result={days:Array.from({length:7},(_,i)=>{const date=dateAt(i),open=[...rows.values()].filter(x=>x.date===date);const day={open_tasks:open.length,unassigned:open.filter(x=>!x.person).length,planned_minutes:open.reduce((n,x)=>n+(Number.isInteger(x.minutes)&&x.minutes>=0?x.minutes:0),0),preview:data.next_week&&date>=data.next_week?1:0};
 if(Array.isArray(data.people)&&data.people.every(p=>Array.isArray(p.days))){const weekday=(new Date(date+'T12:00:00Z').getUTCDay()+6)%7;day.available_members=data.people.filter(p=>p.days.includes(weekday)&&!(p.calendar_blocked||[]).includes(date)&&![...(p.absences||[]),...(p.sick||[])].some(a=>a.start<=date&&date<=a.end)).length}return day})};
 if(data.preferences?.shopping_enabled!==false&&Array.isArray(data.shopping))result.open_shopping=data.shopping.filter(x=>!x.done).length;
 if(data.preferences?.pantry_enabled!==false&&Array.isArray(data.pantry))result.expiring_lots=data.pantry.filter(x=>x.quantity>0&&x.expiry&&x.expiry<=dateAt(6)).length;
 return result
}
// Render concise actionable suggestions, not another set of dashboard metrics.
function briefResults(p,t,section,items){
 const list=el(p,'ul');list.className='ai-brief-results';
 for(const item of items){const title=String(item?.title||'').trim(),note=String(item?.note||'').trim();if(!title&&!note)continue;const row=el(p,'li');if(title)row.append(el(p,'strong',title));if(note&&note!==title)row.append(el(p,'p',note));list.append(row)}
 if(list.children.length){section.append(list,el(p,'small',t('Vorschläge prüfen. Keine automatische Änderung.','Review suggestions. No automatic changes.')))}
 else section.append(el(p,'p',t('Keine Planungsvorschläge verfügbar.','No planning suggestions available.')));
}
function renderWeeklyBrief(p,t,locale,body){
 const counts=weeklyBriefCounts(p.data);if(!counts){weeklyBriefStates.delete(p);return}
 const payload=JSON.stringify(counts),entity=defaultEntity(p),scope=JSON.stringify([p.hass.user.id,p.accessEpoch,p.platformClient.requestScope(),p.data.revision,p.data.today,entity,payload]);
 let s=weeklyBriefStates.get(p);if(s?.scope!==scope){s={scope,busy:false,error:'',result:null,open:false};weeklyBriefStates.set(p,s)}
 const valid=()=>dailyAllowed(p)&&weeklyBriefStates.get(p)===s&&JSON.stringify([p.hass.user.id,p.accessEpoch,p.platformClient.requestScope(),p.data.revision,p.data.today,defaultEntity(p),JSON.stringify(weeklyBriefCounts(p.data))])===scope;
 const section=el(p,'details');section.className='ai-weekly-brief';section.open=s.panelOpen===true||s.busy||!!s.result||!!s.error;section.append(el(p,'summary',t('Wochenplanung','Weekly planning')));section.addEventListener('toggle',()=>{if(section.isConnected)s.panelOpen=section.open});
 const details=el(p,'details');details.open=s.open;details.append(el(p,'summary',t('Datengrundlage für sieben Tage','Data for seven days')),el(p,'p',t('Nur Anzahlen. Vorschauwerte können sich ändern.','Counts only. Preview values may change.')));details.addEventListener('toggle',()=>{if(details.isConnected)s.open=details.open});
 const labels={open_tasks:t('Offene Aufgaben','Open tasks'),unassigned:t('Nicht zugewiesen','Unassigned'),planned_minutes:t('Geplante Minuten','Planned minutes'),available_members:t('Verfügbare Mitglieder','Available members'),preview:t('Vorschau (1 = ja)','Preview (1 = yes)'),open_shopping:t('Offene Einkaufsartikel','Open shopping items'),expiring_lots:t('Ablaufende Vorräte','Expiring stock')};
 const summary=counts.days.map((row,i)=>t('Tag','Day')+' '+(i+1)+': '+Object.entries(row).map(([k,v])=>labels[k]+': '+v).join(', ')).concat(Object.entries(counts).filter(([k])=>k!=='days').map(([k,v])=>labels[k]+': '+v)).join('\n');
 const lines=el(p,'div');for(const line of summary.split('\n'))lines.append(el(p,'p',line));details.append(lines);
 const run=button(p,s.busy?t('KI arbeitet …','Generating …'):t('Wochenplanung vorschlagen','Suggest a weekly plan'),async()=>{
  if(!valid()||s.busy||p.busy||p.activeDialog)return;
  if(!await p.confirmDialog(t('Diese Anzahlen an den eingestellten KI-Anbieter senden? Kosten möglich.','Send these counts to the configured AI provider? Charges may apply.')+'\n'+summary)||!valid())return;
  s.busy=true;s.error='';s.result=null;p.render();
  try{const response=await p.request('ai_draft',{mode:'weekly_brief',entity,text:payload,language:aiLanguage(p,locale),consent:true});if(valid()&&response?.mode==='weekly_brief'&&Array.isArray(response.draft?.items))s.result=response.draft.items}
  catch(e){if(valid())s.error=aiErrorKey(e)}
  finally{s.busy=false;if(valid())p.render()}
 });run.disabled=p.busy||s.busy;section.append(run,details);
 if(s.error)section.append(el(p,'p',errorText(t,s.error)));
 if(s.result)briefResults(p,t,section,s.result);
 body.append(section)
}
// Dashboard briefing sends counts only, after the exact payload is shown and confirmed.
const dailyStates=new WeakMap();
export function dailyBriefCounts(data){
 if(!data?.access||data.access.restricted)return null;
 const person=data.self_person||'',linked=!!person&&(data.people||[]).some(x=>x.id===person);
 if(person&&!linked||!linked&&data.access.role!=='admin'&&data.access.others!==true)return null;
 const rows=new Map();
 for(const x of [...(data.rows||[]),...(data.overdue||[])])if(x?.id&&!x.skipped&&typeof x.date==='string'&&x.date<=data.today&&(!linked||x.person===person))rows.set(x.id,x);
 const all=[...rows.values()],open=all.filter(x=>!x.done),today=all.filter(x=>x.date===data.today);
 const result={open_tasks:today.filter(x=>!x.done).length,overdue_tasks:open.filter(x=>x.date<data.today).length,completed_tasks:today.filter(x=>x.done).length,known_task_minutes:open.reduce((n,x)=>n+(Number.isInteger(x.minutes)&&x.minutes>=0?x.minutes:0),0)};
 if(data.preferences?.shopping_enabled!==false&&Array.isArray(data.shopping))result.open_shopping=data.shopping.filter(x=>!x.done).length;
 if(data.preferences?.meals_enabled!==false&&Array.isArray(data.today_meals?.items))result.planned_meals=data.today_meals.items.length;
 if(data.preferences?.maintenance_enabled!==false&&Array.isArray(data.maintenance))result.overdue_maintenance=data.maintenance.filter(x=>x.status==='overdue').length;
 return result;
}
function dailyAllowed(p){return !!(p.isConnected&&p.hass?.user?.id&&p.tab==='dashboard'&&p.data?.preferences?.ai_enabled===true&&!p.data?.access?.restricted&&!p.demoActive&&!p.accessGate&&!p.accessAdmin&&!p.accessPersonal&&!p.platformPanel&&!p.wizard&&!p.dashboardDraft&&!p.ownerDocument?.hidden&&defaultEntity(p)&&dailyBriefCounts(p.data))}
export function renderDailyBrief(p,t,locale,body){
 if(!dailyAllowed(p)){dailyStates.delete(p);return}
 if(!body)return;
 const counts=dailyBriefCounts(p.data),payload=JSON.stringify(counts),entity=defaultEntity(p),scope=JSON.stringify([p.hass.user.id,p.accessEpoch,p.platformClient.requestScope(),p.data.revision,p.data.today,entity,payload]);
 let s=dailyStates.get(p);if(s?.scope!==scope){s={scope,busy:false,error:'',result:null,open:false};dailyStates.set(p,s)}
 const valid=()=>dailyAllowed(p)&&!!p.shadowRoot.querySelector('[data-studio-id="ai-brief"]')&&dailyStates.get(p)===s&&JSON.stringify([p.hass.user.id,p.accessEpoch,p.platformClient.requestScope(),p.data.revision,p.data.today,defaultEntity(p),JSON.stringify(dailyBriefCounts(p.data))])===scope;
 const section=el(p,'div');section.className='ai-daily-brief';
 const details=el(p,'details');details.open=s.open;details.append(el(p,'summary',t('Datengrundlage ansehen','View data used')),el(p,'p',t('Nur Anzahlen, keine Namen oder privaten Texte.','Counts only, no names or private text.')));
 details.addEventListener('toggle',()=>{if(details.isConnected)s.open=details.open});
 const labels={open_tasks:t('Heute offene Aufgaben','Open tasks today'),overdue_tasks:t('Überfällige Aufgaben','Overdue tasks'),completed_tasks:t('Heute erledigt','Completed today'),known_task_minutes:t('Bekannte offene Minuten','Known open minutes'),open_shopping:t('Offene Einkaufsartikel','Open shopping items'),planned_meals:t('Geplante Mahlzeiten','Planned meals'),overdue_maintenance:t('Überfällige Wartung','Overdue maintenance')};
 const summary=Object.entries(counts).map(([k,v])=>labels[k]+': '+v).join(' · ');
 details.append(el(p,'small',summary));
 const run=button(p,s.busy?t('KI arbeitet …','Generating …'):s.result?t('Neue Vorschläge','New suggestions'):t('Planungsideen anzeigen','Get planning ideas'),async()=>{
  if(!valid()||s.busy||p.busy||p.activeDialog)return;
  if(!await p.confirmDialog(t('Diese Anzahlen an den eingestellten KI-Anbieter senden? Kosten möglich. ','Send these counts to the configured AI provider? Charges may apply. ')+summary)||!valid())return;
  s.busy=true;s.error='';s.result=null;p.render();
  try{const response=await p.request('ai_draft',{mode:'daily_brief',entity,text:payload,language:aiLanguage(p,locale),consent:true});if(valid()&&response?.mode==='daily_brief'&&Array.isArray(response.draft?.items))s.result=response.draft.items}
  catch(e){if(valid())s.error=aiErrorKey(e)}
  finally{s.busy=false;if(valid())p.render()}
 },'active');run.dataset.aiDailyBrief='true';run.disabled=p.busy||s.busy;section.append(run,details);
 if(s.error)section.append(el(p,'p',errorText(t,s.error)));
 if(s.result)briefResults(p,t,section,s.result);
 body.append(section);renderWeeklyBrief(p,t,locale,body);
}
export function installAIUI(Panel,locale){
 const t=(de,en)=>locale==='de'?de:en,original=Panel.prototype.render,connect=Panel.prototype.connectedCallback,disconnect=Panel.prototype.disconnectedCallback;
 Panel.prototype.connectedCallback=function(){this._aiVisibility=()=>{if(this.ownerDocument.hidden){clear(this);dailyStates.delete(this);if(!this.activeDialog&&(modes[this.tab]||this.tab==='dashboard'))this.render()}else if((permitted(this)||dailyAllowed(this))&&!this.activeDialog)this.render()};this.ownerDocument.addEventListener('visibilitychange',this._aiVisibility);connect.call(this)};
 Panel.prototype.disconnectedCallback=function(){this.ownerDocument.removeEventListener('visibilitychange',this._aiVisibility);clear(this);dailyStates.delete(this);weeklyBriefStates.delete(this);settingsState.delete(this);imageDrafts.delete(this);disconnect.call(this)};
 Panel.prototype.render=function(){original.call(this);if(!this.activeDialog){if(settingsAllowed(this))renderSettings(this,t,locale);else settingsState.delete(this)}if(!dailyAllowed(this)){dailyStates.delete(this);weeklyBriefStates.delete(this)}if(this.demoActive){clear(this);renderDemo(this,t);return}if(!permitted(this)){clear(this);imageDrafts.delete(this);if(!this.activeDialog)renderLocked(this,t);return}if(this.activeDialog)return;render(this,record(this),t,locale);renderImageDraft(this,t,locale)};
}
