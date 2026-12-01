// Optional, explicitly consented AI drafting. No AI input or output persisted.
const states=new WeakMap(),entityPattern=/^ai_task\.[a-z0-9_]{1,200}$/;
const modes={recipes:'recipe',meals:'meals',shopping:'shopping',family:'todos'};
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
 const s={scope:k,epoch:0,text:'',entity:'',open:false,busy:false,error:'',result:null};
 states.set(p,s);return s;
}
function current(p,s,epoch){return states.get(p)===s&&scope(p)===s.scope&&s.epoch===epoch&&p.isConnected&&permitted(p)}
function el(p,tag,txt){const n=p.ownerDocument.createElement(tag);if(txt!==undefined)n.textContent=txt;return n}
function button(p,txt,fn,cls=''){const b=el(p,'button',txt);b.type='button';b.className=cls;b.addEventListener('click',e=>{e.stopPropagation();fn(e)});return b}
function entities(p){return Object.entries(p.hass?.states||{}).filter(([id,s])=>entityPattern.test(id)&&s?.state!=='unavailable').sort(([a],[b])=>a.localeCompare(b))}
export function recipeInput(d){return [d?.title,d?.yield?'Servings: '+d.yield:'',d?.ingredients,d?.instructions,d?.notes].filter(Boolean).join('\n\n')}
async function generate(p,s,t,locale){
 if(!permitted(p)||p.busy||s.busy||p.activeDialog||!s.text.trim()||s.text.length>12000||!entities(p).some(([id])=>id===s.entity))return;
 const epoch=++s.epoch,mode=modes[p.tab],source=s.text,entity=s.entity;
 if(!await p.confirmDialog(t('Nur den oben eingegebenen Text an die ausgewählte KI senden? Der Anbieter kann Daten extern verarbeiten und Kosten verursachen. Keine sensiblen Daten eingeben.','Send only the entered text to the selected AI? The provider may process data externally and charge fees. Do not enter sensitive data.'))||!current(p,s,epoch)||s.text!==source||s.entity!==entity)return;
 s.busy=true;s.error='';s.result=null;p.render();
 try{
  const result=await p.request('ai_draft',{mode,entity,text:source,language:locale,consent:true});
  if(!current(p,s,epoch)||result?.mode!==mode||!result.draft)return;
  s.result=result.draft;
 }catch{if(current(p,s,epoch))s.error=t('KI-Anfrage fehlgeschlagen. Prüfe KI-Entität, Berechtigung und Anbieter oder nutze die manuelle Eingabe.','AI request failed. Check the AI entity, permissions and provider, or enter manually.')}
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
   p.mealDraft={...p.mealBlank(day),title:row.title,note:row.note};p.mealPickerOpen=false;p.mealQuery='';p.mealRecipes=[];
  }else if(mode==='shopping'){
   p.shoppingDraft={...p.blankShopping(),name:row.name,quantity:row.quantity};
  }else if(mode==='todos'){
   p.notice=t('KI-Vorschlag als Entwurf übernommen. Bitte prüfen und selbst speichern.','AI suggestion copied as a draft. Review and save it yourself.');p.privateOpenDraft('event',{kind:'todo',title:row.title,note:row.note,start:'',heading:t('KI-Aufgabenentwurf','AI task draft')});return;
  }
 }
 if(mode==='recipe')clear(p);p.notice=t('KI-Vorschlag als Entwurf übernommen. Bitte prüfen und selbst speichern.','AI suggestion copied as a draft. Review and save it yourself.');p.render();
}
function addDays(date,n){const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)}
function render(p,s,t,locale){
 const main=p.shadowRoot.querySelector('main');if(!main)return;
 const mode=modes[p.tab],recipe=mode==='recipe',existing=recipe&&p.recipeEditing&&!!p.recipeDraft?.id;
 if(existing||!recipe&&p.hasActiveEditor?.())return;
 const options=entities(p);
 const section=el(p,'section');section.className='alltagshub-ai';
 section.append(el(p,'style','.alltagshub-ai{min-width:0;overflow-wrap:anywhere}.alltagshub-ai summary{cursor:pointer;min-height:44px;display:flex;align-items:center;font-weight:650}.alltagshub-ai .ai-controls{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}.alltagshub-ai textarea{width:100%;min-height:120px;resize:vertical;box-sizing:border-box}.alltagshub-ai .ai-result{border-top:1px solid var(--line);padding:12px 0;white-space:pre-wrap;overflow-wrap:anywhere}.alltagshub-ai .ai-result button{white-space:normal}.alltagshub-ai small{display:block;line-height:1.5}'));
 const details=el(p,'details'),summary=el(p,'summary',t('KI-Assistent (Beta)','AI assistant (beta)'));details.open=s.open;details.addEventListener('toggle',()=>{if(details.isConnected)s.open=details.open});details.append(summary);
 details.append(el(p,'p',({recipe:t('Rezepttext strukturieren oder eine Rezeptidee erstellen.','Structure recipe text or create a recipe idea.'),meals:t('Gerichte für deinen Essensplan vorschlagen.','Suggest dishes for your meal plan.'),shopping:t('Aus einem Text Einkaufsartikel ableiten.','Extract shopping items from text.'),todos:t('Aus einer Beschreibung konkrete Aufgaben ableiten.','Turn a description into concrete tasks.')})[mode]));
 details.append(el(p,'small',t('Nur der Text unten wird an deine ausgewählte KI-Entität gesendet. Keine automatische Übertragung von Vorräten, Kalendern, Kindernoten, Gesundheits- oder Finanzdaten. Anbieter können Cloud-Dienste nutzen.','Only the text below is sent to your selected AI entity. No automatic transfer of pantry data, calendars, children’s grades, health or financial data. Providers may use cloud services.')));
 if(!options.length){details.append(el(p,'p',t('Keine verfügbare AI Task-Entität. Richte in Home Assistant eine KI-Integration mit Datengenerierung ein.','No available AI Task entity. Configure a Home Assistant AI integration with data generation.')))}
 else{
  const label=el(p,'label',t('KI-Entität','AI entity')),select=el(p,'select');select.dataset.aiEntity='true';
  const empty=el(p,'option',t('Bitte auswählen','Choose an entity'));empty.value='';select.append(empty);
  for(const [id,state] of options){const o=el(p,'option',String(state.attributes?.friendly_name||id));o.value=id;select.append(o)}
  if(!options.some(([id])=>id===s.entity))s.entity='';
  select.value=s.entity;select.disabled=s.busy;label.append(select);details.append(label);
  const inputLabel=el(p,'label',t('Text / Wünsche (max. 12.000 Zeichen)','Text / requirements (max. 12,000 characters)')),input=el(p,'textarea');input.dataset.aiText='true';input.maxLength=12000;input.value=s.text;input.disabled=s.busy;inputLabel.append(input);details.append(inputLabel);
  const controls=el(p,'div');controls.className='ai-controls';const run=button(p,s.busy?t('KI arbeitet …','Generating …'):t('Vorschlag erstellen','Generate suggestion'),()=>generate(p,s,t,locale),'active');run.dataset.aiGenerate='true';
  const sync=()=>{run.disabled=s.busy||!s.entity||!s.text.trim()||p.busy};sync();
  select.addEventListener('change',()=>{s.entity=select.value;s.result=null;s.error='';s.open=true;p.render()});
  input.addEventListener('input',()=>{s.text=input.value;sync()});
  if(recipe&&p.recipeEditing){const copy=button(p,t('Text aus Entwurf übernehmen','Copy text from draft'),()=>{if(s.busy)return;const source=recipeInput(p.recipeDraft);if(source.length>12000){s.error=t('Rezepttext überschreitet 12.000 Zeichen. Bitte einen kürzeren Ausschnitt manuell eingeben.','Recipe text exceeds 12,000 characters. Enter a shorter excerpt manually.');s.open=true;p.render();return}s.text=source;s.error='';s.open=true;s.result=null;p.render()});copy.dataset.aiCopyRecipe='true';copy.disabled=s.busy;controls.append(copy)}
  controls.append(run,button(p,t('Eingaben & Ergebnis löschen','Clear input & result'),()=>{clear(p);p.render()}));details.append(controls);
 }
 if(s.error){const err=el(p,'p',s.error);err.setAttribute('role','alert');details.append(err)}
 if(s.result){
  details.append(el(p,'h3',t('KI-Vorschläge · bitte prüfen','AI suggestions · review required')),el(p,'small',t('KI kann Fehler machen. Prüfe Mengen, Inhalte, Termine und Eignung. Es wird nichts automatisch gespeichert.','AI may make mistakes. Check amounts, content, dates and suitability. Nothing is saved automatically.')));
  const rows=recipe?[s.result]:mode==='meals'?s.result.suggestions:s.result.items;
  for(const row of rows||[]){const result=el(p,'article');result.className='ai-result';result.append(el(p,'strong',row.title||row.name||''));if(recipe){for(const [key,name] of [['servings',t('Originalportionen','Original servings')],['ingredients',t('Zutaten','Ingredients')],['instructions',t('Zubereitung','Instructions')],['notes',t('Notizen','Notes')]])if(row[key])result.append(el(p,'p',name+':\n'+row[key]));}else if(row.note||row.quantity)result.append(el(p,'p',row.note||row.quantity));const use=button(p,t('Als Entwurf übernehmen','Copy as draft'),()=>adopt(p,s,row,t));use.dataset.aiAdopt='true';use.disabled=s.busy||p.busy;result.append(use);details.append(result)}
 }
 section.append(details);
 const intro=main.querySelector('.pageintro');if(intro)intro.after(section);else main.prepend(section);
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
export function installAIUI(Panel,locale){
 const t=(de,en)=>locale==='de'?de:en,original=Panel.prototype.render,connect=Panel.prototype.connectedCallback,disconnect=Panel.prototype.disconnectedCallback;
 Panel.prototype.connectedCallback=function(){this._aiVisibility=()=>{if(this.ownerDocument.hidden){clear(this);if(!this.activeDialog)this.render()}else if(permitted(this)&&!this.activeDialog)this.render()};this.ownerDocument.addEventListener('visibilitychange',this._aiVisibility);connect.call(this)};
 Panel.prototype.disconnectedCallback=function(){this.ownerDocument.removeEventListener('visibilitychange',this._aiVisibility);clear(this);disconnect.call(this)};
 Panel.prototype.render=function(){original.call(this);if(this.demoActive){clear(this);renderDemo(this,t);return}if(!permitted(this)){clear(this);return}if(this.activeDialog)return;render(this,record(this),t,locale)};
}
