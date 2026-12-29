import {priced} from './money.js?v=0.93.0-beta.2';
import {storeBadgeHTML,chooseStore} from './store-badges.js?v=0.93.0-beta.2';
import {loadStorePictures,householdStores,picturesAllowed,storePictureDialog} from './store-pictures.js?v=0.93.0-beta.2';
import {showSettingsGroup} from './task-workspace.js?v=0.93.0-beta.2';
import {monthName} from './design-system.js?v=0.93.0-beta.2';
// Optional structured recipe editor, compatible with the legacy text representation.
const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const split=v=>String(v||'').split(',').map(x=>x.trim()).filter(Boolean);
const textField=(label,attr,value,extra='')=>'<label>'+e(label)+'<input '+attr+' value="'+e(value)+'" '+extra+'></label>';
const blank=()=>({name:'',quantity:'',unit:'',group:'',note:'',alternative:'',steps:[],optional:false,pantry_staple:false});
const units={g:['g',1],kg:['g',1000],ml:['ml',1],l:['ml',1000],piece:['piece',1],pieces:['piece',1],'stück':['piece',1],stk:['piece',1],'stk.':['piece',1]};
// Match the backend's explicit unit factors. Plain fl oz/cup remain ambiguous.
Object.assign(units,{oz:['g',28.349523125],lb:['g',453.59237],'us fl oz':['ml',29.5735295625],'uk fl oz':['ml',28.4130625],'us cup':['ml',236.5882365],'us tbsp':['ml',14.78676478125],'us tsp':['ml',4.92892159375]});
const nutrients=[['calories_kcal','Energie (kcal)','Energy (kcal)'],['protein_g','Eiweiß (g)','Protein (g)'],['carbohydrate_g','Kohlenhydrate (g)','Carbohydrates (g)'],['fat_g','Fett (g)','Fat (g)'],['fiber_g','Ballaststoffe (g)','Fibre (g)'],['sugar_g','Zucker (g)','Sugar (g)'],['salt_g','Salz (g)','Salt (g)']];
export const ALLERGEN_LABELS=[['gluten','Glutenhaltiges Getreide','Cereals containing gluten'],['crustaceans','Krebstiere','Crustaceans'],['eggs','Eier','Eggs'],['fish','Fisch','Fish'],['peanuts','Erdnüsse','Peanuts'],['soy','Soja','Soybeans'],['milk','Milch','Milk'],['nuts','Schalenfrüchte','Tree nuts'],['celery','Sellerie','Celery'],['mustard','Senf','Mustard'],['sesame','Sesam','Sesame'],['sulphites','Sulfite','Sulphites'],['lupin','Lupinen','Lupin'],['molluscs','Weichtiere','Molluscs']];
const nutritionSourceOptions=t=>[['unknown',t('Nicht angegeben','Not specified')],['estimate',t('Schätzung','Estimate')],['label',t('Produktangabe','Product Label')],['recipe_source',t('Rezeptquelle','Recipe Source')]];
function allergenEditor(d,t){
 const a=d.allergens||{};
 return '<details class="kitchen-recipe-metadata" data-allergen-editor><summary>'+e(t('Allergenangaben','Allergen Declarations'))+'</summary><p>'+e(t('Nur ausdrücklich bekannte Angaben eintragen. Leere Auswahl bedeutet nicht allergenfrei.','Enter known declarations only. An empty selection does not mean allergen-free.'))+'</p>'+['contains','may_contain'].map(key=>'<fieldset><legend>'+e(key==='contains'?t('Enthält','Contains'):t('Kann enthalten','May contain'))+'</legend><div class="fields">'+ALLERGEN_LABELS.map(([id,de,en])=>'<label class="checkline"><input type="checkbox" data-allergen-group="'+key+'" data-allergen-code="'+id+'" '+((a[key]||[]).includes(id)?'checked':'')+'> '+e(t(de,en))+'</label>').join('')+'</div></fieldset>').join('')+textField(t('Quelle / Hinweis','Source / note'),'data-allergen-source',a.source||'','maxlength="300"')+'</details>';
}
export const hasStructured=r=>Array.isArray(r?.ingredient_rows)&&r.ingredient_rows.length>0;
const lineText=(r,qty=r.quantity)=>[qty,r.unit,r.name].filter(Boolean).join(' ');
function projection(rows){return rows.map(r=>{const extras=[r.group,r.note,r.alternative?'Alternative: '+r.alternative:'',r.optional?'optional':'',r.pantry_staple?'Grundvorrat / staple':''].filter(Boolean);return lineText(r)+(extras.length?' ('+extras.join('; ')+')':'')}).join('\n')}
export function legacyIngredientRows(text){
 const lines=String(text||'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
 if(lines.length>200)throw Error('Too many ingredient lines');
 return lines.map(line=>{
  const m=line.match(/^(\d{1,7}(?:[.,]\d{1,6})?)\s+(kg|g|ml|l|Stück|Stk\.?|pieces?)\s+(.+)$/i);
  if(m&&!/^\d{1,3}[.,]\d{3}$/.test(m[1])&&Number(m[1].replace(',','.'))>0&&Number(m[1].replace(',','.'))<=1000000&&!/[();/\[\]]|\b(?:oder|or|optional)\b/i.test(m[3])&&m[3].length<=120)return {...blank(),quantity:m[1].replace(',','.'),unit:m[2],name:m[3]};
  if(line.length>120)throw Error('Ingredient line is too long to convert safely');
  return {...blank(),name:line};
 });
}
// ---- the season of a recipe: months from 1 to 12, nothing chosen means all year ----
const SEASONS=[['spring',[3,4,5],'Frühjahr','Spring'],['summer',[6,7,8],'Sommer','Summer'],['autumn',[9,10,11],'Herbst','Autumn'],['winter',[12,1,2],'Winter','Winter']];
/** "April bis Juni", short "Apr–Jun"; several ranges are separated by a comma and a winter runs over New Year. */
export function seasonText(months,t,short=false){
 const has=new Set((months||[]).filter(n=>Number.isInteger(n)&&n>=1&&n<=12));if(!has.size||has.size===12)return t('Ganzjährig','All Year');
 const before=n=>n===1?12:n-1,after=n=>n===12?1:n+1,name=n=>monthName(n,short?'short':'long'),ranges=[];
 for(let n=1;n<=12;n++)if(has.has(n)&&!has.has(before(n))){let end=n;while(has.has(after(end)))end=after(end);ranges.push(n===end?name(n):short?name(n)+'–'+name(end):name(n)+' '+t('bis','to')+' '+name(end))}
 return ranges.join(', ');
}
/** The small note next to a suggestion. Only what is in season on that day gets one. */
export const seasonHint=(r,t)=>r?.in_season===true&&r.season_months?.length?'<small class="season-now">'+e(t('Jetzt Saison','In Season Now'))+' · '+e(seasonText(r.season_months,t,true))+'</small>':'';
const seasonOpen=d=>d.season_open??!!d.season_months?.length;
export function recipeSeasonFields(d,t){
 const open=seasonOpen(d),months=d.season_months||[],pick=(value,text,on)=>'<button type="button" data-action="recipe-season" data-id="'+value+'" aria-pressed="'+on+'">'+e(text)+'</button>';
 return '<div class="repeat-choice recipe-season" role="group" aria-label="'+e(t('Saison','Season'))+'"><span class="field-label">'+e(t('Saison','Season'))+'</span><div class="segmented repeat-style">'+pick('all',t('Ganzjährig','All Year'),!open)+pick('some',t('Bestimmte Monate','Certain Months'),open)+'</div>'
  +(open?'<div class="care-chips season-quick" role="group" aria-label="'+e(t('Jahreszeit','Time of Year'))+'">'+SEASONS.map(([key,list,de,en])=>pick(key,t(de,en),list.every(n=>months.includes(n)))).join('')+'</div><div class="care-chips season-months" role="group" aria-label="'+e(t('Monate','Months'))+'">'+Array.from({length:12},(_,i)=>pick(i+1,monthName(i+1,'short'),months.includes(i+1)).replace('data-id=','title="'+e(monthName(i+1))+'" data-id=')).join('')+'</div><small role="status" data-season-text>'+e(months.length?seasonText(months,t):t('Wähle mindestens einen Monat oder „Ganzjährig“.','Choose at least one month or “All Year”.'))+'</small>':'')+'</div>';
}
function pickSeason(d,id){
 if(id==='all'){d.season_open=false;return}
 if(id==='some'){d.season_open=true;return}
 const list=SEASONS.find(x=>x[0]===id)?.[1]||(Number(id)>=1&&Number(id)<=12?[Number(id)]:[]),now=new Set(d.season_months||[]),off=list.length&&list.every(n=>now.has(n));
 for(const n of list)now[off?'delete':'add'](n);d.season_months=[...now].sort((a,b)=>a-b);d.season_open=true;
}
export function recipeMetadataFields(d,t){
 const list=(key,de,en)=>textField(t(de,en),'data-kitchen-meta="'+key+'"',(d[key]||[]).join(', '),'maxlength="3100"');
 const rating='<label>'+e(t('Bewertung (Haushalt)','Household Rating'))+'<select data-kitchen-meta="rating">'+Array.from({length:6},(_,i)=>'<option value="'+i+'" '+(Number(d.rating||0)===i?'selected':'')+'>'+(i?i+' / 5':e(t('Unbewertet','Unrated')))+'</option>').join('')+'</select></label>';
 const nutrition=nutrients.map(([k,de,en])=>textField(t(de,en),'data-kitchen-nutrient="'+k+'"',d.nutrition_values?.[k]||'','inputmode="decimal" maxlength="20"')).join('');
 return '<details class="kitchen-recipe-metadata"><summary>'+e(t('Kochbücher, Tags und Bewertung','Cookbooks, Tags and Rating'))+'</summary><div class="fields">'+list('tags','Tags (Komma)','Tags (comma)')+list('cookbooks','Kochbücher (Komma)','Cookbooks (comma)')+list('tools','Küchengeräte (Komma)','Kitchen tools (comma)')+rating+textField(t('Gemeinsamer Rezeptkommentar','Shared Recipe Comment'),'data-kitchen-comment',d.household_comment||'','maxlength="1000"')+textField(priced(t('Geschätzte Kosten Originalrezept (€)','Estimated cost of original recipe (€)')),'data-kitchen-meta="estimated_cost_cents"',(Number(d.estimated_cost_cents||0)/100).toFixed(2),'type="number" min="0" max="1000000" step="0.01"')+'<label class="checkline"><input type="checkbox" data-kitchen-meta="wantToCook" '+(d.wantToCook?'checked':'')+'> '+e(t('Möchte ich kochen','Want to Cook'))+'</label>'+textField(t('Gekocht am (JJJJ-MM-TT, Komma)','Cooked on (YYYY-MM-DD, comma)'),'data-kitchen-meta="cooked_dates"',(d.cooked_dates||[]).join(', '),'maxlength="4500"')+'</div><h3>'+e(t('Nährwerte je Originalportion (optional)','Nutrition per Original Serving (Optional)'))+'</h3><div class="fields">'+nutrition+'<label>'+e(t('Herkunft der Nährwerte','Nutrition data source'))+'<select data-nutrition-source="kind">'+opt(nutritionSourceOptions(t),d.nutrition_source?.kind||'unknown')+'</select></label>'+textField(t('Quellenangabe','Source reference'),'data-nutrition-source="reference"',d.nutrition_source?.reference||'','maxlength="300"')+'</div></details>'+allergenEditor(d,t);
}
export function recipeIngredientEditor(d,t,foods=[]){
 if(!hasStructured(d))return '<label>'+e(t('Zutaten (eine pro Zeile)','Ingredients (one per line)'))+'<textarea data-recipe-field="ingredients" rows="5">'+e(d.ingredients)+'</textarea></label><button type="button" data-action="recipe-structure-enable">'+e(t('Zutaten strukturieren','Structure Ingredients'))+'</button>';
 const rows=d.ingredient_rows.map((r,i)=>{
  const attr=k=>'data-kitchen-row="'+i+'" data-kitchen-ingredient="'+k+'"';
  const field=(k,de,en,extra='')=>textField(t(de,en),attr(k),r[k],extra);
  const flag=(k,de,en)=>'<label class="checkline"><input type="checkbox" '+attr(k)+' '+(r[k]?'checked':'')+'> '+e(t(de,en))+'</label>';
  return '<div class="kitchen-ingredient-editor"><div class="head"><strong>'+e(t('Zutat','Ingredient'))+' '+(i+1)+'</strong><button type="button" data-action="recipe-structure-remove" data-id="'+i+'" aria-label="'+e(t('Zutat entfernen','Remove Ingredient'))+' '+(i+1)+'">'+e(t('Entfernen','Remove'))+'</button></div><div class="fields">'+field('name','Lebensmittel','Food','maxlength="120"')+'<label>'+e(t('Lebensmittelkatalog','Food Catalog'))+'<select '+attr('food_id')+'>'+opt([['',t('Nicht verknüpft','Not linked')],...foods.map(x=>[x.id,x.name]),...(r.food_id&&!foods.some(x=>x.id===r.food_id)?[[r.food_id,t('Verknüpfung nicht verfügbar','Link unavailable')]]:[])],r.food_id)+'</select></label>'+field('quantity','Menge','Quantity','inputmode="decimal" maxlength="20"')+field('unit','Einheit','Unit','maxlength="30" list="kitchen-ingredient-units"')+'</div><details><summary>'+e(t('Gruppe, Kochschritte und Optionen','Group, Steps and Options'))+'</summary><div class="fields">'+field('group','Gruppe (z. B. Teig)','Group (e.g. dough)','maxlength="100"')+field('note','Hinweis','Note','maxlength="300"')+field('alternative','Alternative','Alternative','maxlength="120"')+textField(t('Kochschritte (Nummern, Komma)','Cooking steps (numbers, comma)'),attr('_steps'),r._steps??(r.steps||[]).join(', '),'maxlength="150"')+flag('optional','Optional','Optional')+flag('pantry_staple','Grundvorrat (nicht automatisch einkaufen)','Staple (skip automatic shopping)')+'</div></details></div>';
 }).join('');
 return '<div class="kitchen-structured-editor"><div class="head"><h3>'+e(t('Strukturierte Zutaten','Structured Ingredients'))+'</h3><button type="button" data-action="recipe-structure-disable">'+e(t('Textmodus','Text Mode'))+'</button></div><small>'+e(t('Mengen ohne Tausendertrennzeichen. Nur eindeutige Einheiten werden mit Vorräten verrechnet.','Enter amounts without grouping separators. Only unambiguous units are matched to stock.'))+'</small><datalist id="kitchen-ingredient-units">'+['g','kg','ml','l','piece','Stück','EL','TL','pack','oz','lb','US fl oz','UK fl oz','US cup','US tbsp','US tsp'].map(x=>'<option value="'+e(x)+'"></option>').join('')+'</datalist>'+rows+'<button type="button" data-action="recipe-structure-add">'+e(t('+ Zutat','+ Ingredient'))+'</button></div>';
}
export function kitchenDraftInput(panel,el){
 if(!panel.recipeEditing||panel.busy)return false;
 const d=panel.recipeDraft,k=el.dataset?.kitchenMeta,n=el.dataset?.kitchenNutrient,rowKey=el.dataset?.kitchenIngredient;
 if(['tags','cookbooks','tools','cooked_dates','rating','wantToCook','estimated_cost_cents'].includes(k)){d[k]=k==='estimated_cost_cents'?Math.round(Number(el.value)*100):k==='rating'?Number(el.value):k==='wantToCook'?el.checked:split(el.value);return true}
 if(el.dataset?.kitchenComment!==undefined){d.household_comment=el.value;return true}
 if(el.dataset?.allergenGroup&&ALLERGEN_LABELS.some(x=>x[0]===el.dataset.allergenCode)){const group=el.dataset.allergenGroup;if(!['contains','may_contain'].includes(group))return true;const a=d.allergens||{contains:[],may_contain:[],source:''},code=el.dataset.allergenCode;const other=group==='contains'?'may_contain':'contains';a[group]=el.checked?[...new Set([...(a[group]||[]),code])]:(a[group]||[]).filter(x=>x!==code);if(el.checked){a[other]=(a[other]||[]).filter(x=>x!==code);const peer=panel.shadowRoot?.querySelector('[data-allergen-group="'+other+'"][data-allergen-code="'+code+'"]');if(peer)peer.checked=false}d.allergens=a;return true}
 if(el.dataset?.allergenSource!==undefined){d.allergens={contains:[],may_contain:[],...(d.allergens||{}),source:el.value};return true}
 if(['kind','reference'].includes(el.dataset?.nutritionSource)){d.nutrition_source={kind:'unknown',reference:'',...(d.nutrition_source||{}),[el.dataset.nutritionSource]:el.value};return true}
 if(nutrients.some(x=>x[0]===n)){d.nutrition_values={...(d.nutrition_values||{}),[n]:el.value};return true}
 if(['name','quantity','unit','group','note','alternative','food_id','_steps','optional','pantry_staple'].includes(rowKey)){const r=d.ingredient_rows?.[Number(el.dataset.kitchenRow)];if(r){r[rowKey]=el.type==='checkbox'?el.checked:el.value;if(rowKey==='food_id'&&el.value&&!r.name.trim()){r.name=(panel.data.kitchen_foods||[]).find(x=>x.id===el.value)?.name||'';panel.render()}}return true}
 return false;
}
export async function kitchenDraftAction(panel,action,id,t){
 if(!['recipe-season','recipe-structure-enable','recipe-structure-disable','recipe-structure-add','recipe-structure-remove'].includes(action))return false;
 if(!panel.recipeEditing||panel.busy)return true;
 const d=panel.recipeDraft;
 try{
  if(action==='recipe-season')pickSeason(d,id);
  else if(action==='recipe-structure-enable'){const rows=legacyIngredientRows(d.ingredients);d.ingredient_rows=rows.length?rows:[blank()]}
  else if(action==='recipe-structure-disable'){if(!await panel.confirmDialog(t('Textmodus verwenden? Zuordnungen und strukturierte Felder werden als Text übernommen.','Use text mode? Structured fields will be flattened to text.')))return true;d.ingredients=projection(d.ingredient_rows||[]);d.ingredient_rows=[]}
  else if(action==='recipe-structure-add'){if(d.ingredient_rows.length>=200)throw Error(t('Maximal 200 Zutaten.','Maximum 200 ingredients.'));d.ingredient_rows.push(blank())}
  else {const i=Number(id);if(Number.isInteger(i)&&i>=0&&i<d.ingredient_rows.length){d.ingredient_rows.splice(i,1);if(!d.ingredient_rows.length)d.ingredient_rows.push(blank())}}
  panel.error='';
 }catch(err){panel.error=err.message||String(err)}
 panel.render();return true;
}
export function prepareKitchenDraft(d,t=(de,en)=>en){
 const result={...d},open=seasonOpen(d);delete result.season_open;
 if(open&&!d.season_months?.length)throw Error(t('Saison: Wähle mindestens einen Monat oder „Ganzjährig“.','Season: Choose at least one month or “All Year”.'));
 if(d.season_open!==undefined||d.season_months)result.season_months=open&&d.season_months.length<12?d.season_months:[];
 if(Array.isArray(d.ingredient_rows)){
  result.ingredient_rows=d.ingredient_rows.map(row=>{
   const {_steps,...r}=row;
   if(_steps!==undefined){const parts=split(_steps);if(parts.some(x=>!/^[1-9]\d*$/.test(x)))throw Error('Invalid cooking step number');r.steps=parts.map(Number)}
   if(!r.name?.trim())throw Error('Ingredient name required');
   return r;
  });
 }
 return result;
}
const scaled=(row,base,target)=>row.quantity&&base>0&&target>0?Number(row.quantity)*target/base:null;
const display=(row,base,target,locale)=>{const amount=scaled(row,base,target),format=(n,max=6)=>n.toLocaleString(locale==='de'?'de-DE':'en-GB',{maximumFractionDigits:max,useGrouping:false});const original=lineText(row,amount===null?'':format(amount));const key=String(row.unit||'').toLowerCase(),u=units[key];if(amount===null||!u||u[0]==='piece')return original;const canonical=amount*u[1],metric=['g','kg','ml','l'].includes(key);const [alternate,label]=metric?(u[0]==='g'?(canonical>=453.59237?[canonical/453.59237,'lb']:[canonical/28.349523125,'oz']):[canonical/29.5735295625,'US fl oz']):(canonical>=1000?[canonical/1000,u[0]==='g'?'kg':'l']:[canonical,u[0]]);return original+' (≈ '+format(alternate,4)+' '+label+')'};
export function structuredIngredientMarkup(panel,r,t,locale){
 const base=panel.recipePortionBase(r),target=panel.recipeServings||base;
 let group='';return r.ingredient_rows.map((row,i)=>{
  const heading=row.group&&row.group!==group?'<h4 class="kitchen-ingredient-group">'+e(row.group)+'</h4>':'';
  group=row.group||'';
  const notes=[row.note,row.alternative?t('Alternative: ','Alternative: ')+row.alternative:'',row.optional?t('Optional','Optional'):'',row.pantry_staple?t('Grundvorrat','Staple'):''].filter(Boolean).join(' · ');
  return heading+'<label class="ingredient-checkline"><input type="checkbox" data-recipe-check="'+i+'" '+(panel.recipeChecked.includes(i)?'checked':'')+'><span>'+e(display(row,base,target,locale))+(notes?'<small>'+e(notes)+'</small>':'')+'</span></label>';
 }).join('');
}
export function stepIngredientMarkup(panel,r,index,t,locale){
 if(!hasStructured(r))return '';
 const rows=r.ingredient_rows.filter(x=>(x.steps||[]).includes(index+1));
 if(!rows.length)return '';
 const base=panel.recipePortionBase(r),target=panel.recipeServings||base;
 return '<div class="info-panel kitchen-step-ingredients"><strong>'+e(t('Zutaten für diesen Schritt','Ingredients for This Step'))+'</strong><ul>'+rows.map(x=>'<li>'+e(display(x,base,target,locale))+(x.note?' · '+e(x.note):'')+'</li>').join('')+'</ul></div>';
}
export function structuredShopping(panel,r){
 const base=panel.recipePortionBase(r),target=panel.recipeServings||base,norm=s=>String(s||'').toLocaleLowerCase('de').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9ß]+/g,' ').trim(),stock=new Map(),foods=panel.data.kitchen_foods||[],aliases=new Map(foods.flatMap(f=>[f.name,...(f.aliases||[])].map(label=>[norm(label),f.name]))),resolve=(name,id)=>foods.find(x=>x.id===id)?.name||aliases.get(norm(name))||name;
 for(const p of panel.data.pantry||[]){const unit=units[String(p.unit||'').toLowerCase()];if(unit&&Number(p.quantity)>0){const k=norm(resolve(p.name))+'|'+unit[0];stock.set(k,(stock.get(k)||0)+Number(p.quantity)*unit[1])}}
 let skipped=0;const rows=[];
 for(const [i,row] of r.ingredient_rows.entries()){
  if(panel.recipeChecked.includes(i)||row.optional||row.pantry_staple)continue;
  const amount=scaled(row,base,target),u=units[String(row.unit||'').toLowerCase()];
  let required=amount;
  if(u&&amount!==null){const key=norm(resolve(row.name,row.food_id))+'|'+u[0],available=stock.get(key)||0,used=Math.min(available,amount*u[1]);stock.set(key,available-used);required=(amount*u[1]-used)/u[1];if(required<1e-10){skipped++;continue}}
  const qty=required===null?'':String(Math.ceil(required*1000000)/1000000)+(row.unit?' '+row.unit:'');
  rows.push({name:resolve(row.name,row.food_id),quantity:qty,category:'other',note:r.title+(row.note?' · '+row.note:'')});
 }
 panel.recipeStockSkipped=skipped;return rows;
}
export function recipeDetailMetadata(r,t,base=0,target=base){
 const parts=[['tags','Tags','Tags'],['cookbooks','Kochbücher','Cookbooks'],['tools','Küchengeräte','Kitchen tools']].filter(([k])=>r[k]?.length).map(([k,de,en])=>'<p><strong>'+e(t(de,en))+':</strong> '+e(r[k].join(' · '))+'</p>');
 const declaration=r.allergens||{},label=id=>{const row=ALLERGEN_LABELS.find(x=>x[0]===id);return row?t(row[1],row[2]):id};
 if(r.allergens){for(const [key,de,en] of [['contains','Enthält','Contains'],['may_contain','Kann enthalten','May contain']])if(declaration[key]?.length)parts.push('<p><strong>'+e(t(de,en))+':</strong> '+e(declaration[key].map(label).join(' · '))+'</p>');if(declaration.source)parts.push('<small>'+e(declaration.source)+'</small>')}
 parts.push('<small>'+e(t('Allergenangaben können unvollständig sein. Zutaten und Produktetiketten selbst prüfen.','Allergen declarations may be incomplete. Check ingredients and product labels yourself.'))+'</small>');
 if(r.season_months?.length)parts.push('<p><strong>'+e(t('Saison','Season'))+':</strong> '+e(seasonText(r.season_months,t))+'</p>');
 if(r.household_comment)parts.push('<p><strong>'+e(t('Gemeinsamer Rezeptkommentar','Shared Recipe Comment'))+':</strong> '+e(r.household_comment)+'</p>');
 if(r.rating&&!Object.keys(r.ratings||{}).length)parts.push('<p><strong>'+e(t('Haushaltsbewertung','Household Rating'))+':</strong> '+r.rating+' / 5 ★</p>');
 if(r.wantToCook)parts.push('<p>'+e(t('Möchte ich kochen','Want to Cook'))+'</p>');
 if(r.cooked_dates?.length)parts.push('<p><strong>'+e(t('Zuletzt gekocht','Last cooked'))+':</strong> '+e(r.cooked_dates[0].split('-').reverse().join('.'))+' · '+r.cooked_dates.length+' '+e(t('Kochtage','cooking days'))+'</p>');
 const vals=nutrients.filter(([k])=>r.nutrition_values?.[k]!==undefined);
 if(vals.length)parts.push('<div data-kitchen-nutrition>'+nutritionMarkup(r,t,base,target)+'</div>');
 return parts.length?'<section class="kitchen-recipe-metadata-view">'+parts.join('')+'</section>':'';
}
const opt=(values,selected)=>values.map(([k,n])=>'<option value="'+e(k)+'" '+(String(selected??'')===String(k)?'selected':'')+'>'+e(n)+'</option>').join('');
const select=(key,label,values,selected)=>'<label>'+e(label)+'<select data-kitchen-filter="'+key+'">'+opt(values,selected)+'</select></label>';
export function recipeFilterMarkup(panel,t){
 const f=panel.kitchenRecipeFilters||{},facets=panel.kitchenRecipeFacets||{};
 const labels=(key,label)=>select(key,label,[['',t('Alle','All')],...(facets[key+'s']||[]).map(x=>[x,x])],f[key]);
 return '<details class="kitchen-recipe-filters" '+(Object.keys(f).length?'open':'')+'><summary>'+e(t('Weitere Filter & Kochbücher','More Filters & Cookbooks'))+'</summary><div class="fields">'+labels('tag',t('Tag','Tag'))+labels('cookbook',t('Kochbuch','Cookbook'))+select('min_rating',t('Bewertung ab','Minimum rating'),[['',t('Alle','All')],...Array.from({length:5},(_,i)=>[String(i+1),(i+1)+' ★'])],f.min_rating)+select('max_minutes',t('Maximale Gesamtzeit','Maximum total time'),[['',t('Alle','All')],...['15','30','45','60','90'].map(x=>[x,x+' min'])],f.max_minutes)+select('sort',t('Sortierung','Sort'),[['',t('Name','Name')],['rating',t('Bewertung','Rating')],['time',t('Kochzeit','Cooking Time')],['recent',t('Zuletzt gekocht','Recently Cooked')]],f.sort)+select('want_to_cook',t('Merkliste','Want to Cook'),[['',t('Alle','All')],['true',t('Möchte ich kochen','Want to Cook')]],f.want_to_cook)+select('duplicates',t('Dubletten','Duplicates'),[['',t('Alle','All')],['true',t('Mögliche Dubletten','Possible Duplicates')]],f.duplicates)+'</div><button type="button" data-action="recipe-reset">'+e(t('Filter zurücksetzen','Reset Filters'))+'</button></details>';
}
export function setKitchenFilter(panel,el){
 const k=el.dataset?.kitchenFilter;
 if(!['tag','cookbook','min_rating','max_minutes','sort','want_to_cook','duplicates'].includes(k))return false;
 const f={...(panel.kitchenRecipeFilters||{})};
 if(!el.value)delete f[k];else f[k]=['min_rating','max_minutes'].includes(k)?Number(el.value):['want_to_cook','duplicates'].includes(k)?el.value==='true':el.value;
 panel.kitchenRecipeFilters=f;return true;
}
export function refreshKitchenFacets(panel,result,t){
 const state=collectionState(panel);state.statistics=result.statistics||null;
 const stats=panel.shadowRoot.querySelector('[data-kitchen-cooking-stats]');if(stats)stats.innerHTML=cookingStatisticsContent(state.statistics,t);
 panel.kitchenRecipeFacets={tags:Array.isArray(result.tags)?result.tags:[],cookbooks:Array.isArray(result.cookbooks)?result.cookbooks:[]};
 for(const k of ['tag','cookbook']){
  const el=panel.shadowRoot.querySelector('[data-kitchen-filter="'+k+'"]');if(!el)continue;
  const value=panel.kitchenRecipeFilters?.[k]||'';
  const labels=[...new Set([...(panel.kitchenRecipeFacets[k+'s']||[]),...(value?[value]:[])])];
  el.innerHTML=opt([['',t('Alle','All')],...labels.map(x=>[x,x])],value);
 }
}

export function weeklyRuleMarkup(options,t,people=[]){
 const r=options?.rules||{},days=r.weekdays||{};
 const labels=[['Montag','Monday'],['Dienstag','Tuesday'],['Mittwoch','Wednesday'],['Donnerstag','Thursday'],['Freitag','Friday'],['Samstag','Saturday'],['Sonntag','Sunday']];
 const number=(label,k,value,min,max)=>textField(label,'type="number" min="'+min+'" max="'+max+'" step="1" data-weekly-rule="'+k+'"',value);
 return '<details class="kitchen-week-rules"><summary>'+e(t('Planungsregeln','Planning Rules'))+'</summary><div class="fields">'+number(t('Max. Kochzeit (Min., 0 = egal)','Max cooking time (min, 0 = any)'),'max_minutes',r.max_minutes||0,0,1440)+number(t('Max. Wiederholungen pro Woche','Max repeats per week'),'max_repeats',r.max_repeats||1,1,7)+number(t('Kürzlich gekocht vermeiden (Tage)','Avoid recently cooked (days)'),'avoid_recent_days',r.avoid_recent_days||0,0,30)+textField(priced(t('Geschätztes Wochenbudget (€; 0 = egal)','Estimated weekly budget (€; 0 = any)')),'type="number" min="0" max="1000000" step="0.01" data-weekly-budget',(Number(r.budget_cents||0)/100).toFixed(2))+'</div><small>'+e(t('Budget nutzt nur selbst erfasste Rezeptkosten. Bei unbekannten Kosten bestehender Mahlzeiten werden keine budgetgebundenen Vorschläge erzeugt.','Budget uses your own recipe cost estimates. Existing meals with unknown costs block budget-constrained suggestions.'))+'</small><fieldset><legend>'+e(t('Tage bei Abwesenheit ausgewählter Personen freihalten','Skip Days When Selected People Are Absent'))+'</legend>'+people.map(p=>'<label class="checkline"><input type="checkbox" data-weekly-diner value="'+e(p.id)+'" '+((r.diner_ids||[]).includes(p.id)?'checked':'')+'> '+e(p.name)+'</label>').join('')+'</fieldset><small>'+e(t('Urlaubstage bleiben frei. Tagesregeln überschreiben die allgemeine Zeitgrenze.','Vacation days stay free. Weekday rules override the general time limit.'))+'</small>'+labels.map(([de,en],i)=>'<details><summary>'+e(t(de,en))+'</summary><div class="fields">'+textField(t('Max. Minuten (0 = Standard)','Max minutes (0 = default)'),'type="number" min="0" max="1440" step="1" data-weekly-day-rule="max_minutes" data-weekly-rule-day="'+i+'"',days[i]?.max_minutes||0)+textField(t('Erforderlicher Tag (optional)','Required tag (optional)'),'data-weekly-day-rule="tag" data-weekly-rule-day="'+i+'" maxlength="100"',days[i]?.tag||'')+'</div></details>').join('')+'</details>';
}
export function readWeeklyRules(root){
 const r={weekdays:{}};
 const budget=root.querySelector('[data-weekly-budget]');if(budget)r.budget_cents=Math.round(Number(budget.value)*100);
 r.diner_ids=[...root.querySelectorAll('[data-weekly-diner]:checked')].map(x=>x.value);
 for(const x of root.querySelectorAll('[data-weekly-rule]'))r[x.dataset.weeklyRule]=Number(x.value);
 for(const x of root.querySelectorAll('[data-weekly-day-rule]')){
  const day=x.dataset.weeklyRuleDay,key=x.dataset.weeklyDayRule;
  (r.weekdays[day]??={})[key]=key==='max_minutes'?Number(x.value):x.value.trim();
 }
 return r;
}
export function bindKitchenMealDrag(panel,t){
 const root=panel.shadowRoot;if(!root||root.__kitchenDragBound)return;
 root.__kitchenDragBound=true;
 let source='';
 const find=(event,selector)=>event.composedPath().find(x=>x?.matches?.(selector));
 root.addEventListener('dragstart',event=>{
  const item=find(event,'[data-meal-drag]');
  if(!item)return;
  if(panel.tab!=='meals'||panel.busy||panel.activeDialog||panel.demoActive||panel.mealDraft||panel.data?.access?.restricted){event.preventDefault();return}
  source=item.dataset.mealDrag;
  event.dataTransfer?.setData('text/plain',source);if(event.dataTransfer)event.dataTransfer.effectAllowed='move';
 });
 root.addEventListener('dragend',()=>{source=''});
 root.addEventListener('dragover',event=>{if(source&&panel.tab==='meals'&&!panel.mealDraft&&find(event,'[data-meal-drop-day]')){event.preventDefault();if(event.dataTransfer)event.dataTransfer.dropEffect='move'}});
 root.addEventListener('drop',event=>{
  const target=find(event,'[data-meal-drop-day]'),row=panel.mealRows?.find(x=>x.id===source);
  if(!source||!target||!row||panel.tab!=='meals'||panel.busy||panel.activeDialog||panel.demoActive||panel.mealDraft||panel.data?.access?.restricted)return;
  event.preventDefault();source='';
  const slotTarget=find(event,'[data-meal-drop-slot]'),day=target.dataset.mealDropDay,slot=slotTarget?.dataset.mealDropSlot||row.slot;
  if(day===row.date&&slot===row.slot)return;
  panel.mealDraft={...row,date:day,slot};panel.mealPickerOpen=false;panel.mealQuery='';panel.mealRecipes=[];
  panel.notice=t('Mahlzeit verschoben. Bitte speichern.','Meal moved. Save to confirm.');panel.render();
 });
}

const collectionStates=new WeakMap();
function collectionState(p){
 const scope=String(p.hass?.user?.id||'')+'|'+String(p.accessEpoch||0);
 let s=collectionStates.get(p);
 if(!s||s.scope!==scope){s={scope,selected:new Set(),name:'',label:'',field:'tags',open:false};collectionStates.set(p,s)}
 return s;
}
function cookingStatisticsContent(s,t){
 if(!s)return '<p>'+e(t('Noch keine Statistik geladen.','Statistics not loaded yet.'))+'</p>';
 const metrics=[[s.recipes,t('Rezepte insgesamt','Total Recipes')],[s.cooked_recipes,t('Schon gekocht','Recipes Cooked')],[s.recipe_days,t('Erfasste Rezept-Kochtage','Recorded Recipe Cooking Days')]];
 return '<dl class="kitchen-stats-metrics">'+metrics.map(([n,label])=>'<div><dt>'+e(label)+'</dt><dd>'+e(n)+'</dd></div>').join('')+'</dl><p>'+e(t('Nur tatsächlich markierte Kochtage vorhandener Rezepte. Mehrere verschiedene Rezepte am selben Tag zählen einzeln.','Only recorded cooking dates for existing recipes. Different recipes on the same day count separately.'))+'</p>'+((s.top||[]).length?'<h3>'+e(t('Am häufigsten gekocht','Most cooked'))+'</h3><ol>'+s.top.map(x=>'<li>'+e(x.title)+' · '+e(x.days)+' '+e(t('Kochtage','cooking days'))+'</li>').join('')+'</ol>':'');
}
export function shoppingStatisticsMarkup(rows,categories,t){
 const groups=new Map(),labels=new Map(categories);for(const row of rows){const key=row.custom_category||labels.get(row.category)||t('Sonstiges','Other');const n=groups.get(key)||[0,0];n[row.done?1:0]++;groups.set(key,n)}
 const linked=rows.filter(x=>x.recipe_sources?.length).length;
 return '<section class="kitchen-statistics"><details><summary>'+e(t('Zahlen zu dieser Liste','Numbers for This List'))+'</summary><p>'+e(t('Nur Positionen der aktuell ausgewählten Liste. Entfernte Artikel und tatsächliche Ausgaben werden nicht erfasst.','Only items retained in the selected list. Removed items and actual spending are not tracked.'))+'</p><p><strong>'+linked+'</strong> '+e(t('Positionen mit Rezeptbezug','items linked to recipes'))+'</p>'+[...groups].sort((a,b)=>a[0].localeCompare(b[0])).map(([name,[open,done]])=>'<div class="kitchen-stats-row"><span>'+e(name)+'</span><span>'+open+' '+e(t('offen','open'))+' · '+done+' '+e(t('im Wagen','in cart'))+'</span></div>').join('')+'</details></section>';
}
// The first look at an empty collection: two ways to begin and the templates. Searching and sorting come with the first recipe.
export function recipesStart(samples,t){
 return '<div class="recipe-start" data-recipes-none><h3>'+e(t('Noch keine Rezepte','No Recipes Yet'))+'</h3><p>'+e(t('Schreib dein erstes Rezept auf oder hol deine Sammlung herein.','Write down your first recipe or bring in your collection.'))+'</p><div class="recipe-start-ways"><button type="button" class="active" data-action="recipe-new">'+e(t('Rezept anlegen','Create Recipe'))+'</button></div>'+(samples?'<h4>'+e(t('Oder mit einer Vorlage anfangen','Or Start with a Template'))+'</h4><div class="recipe-start-samples">'+samples+'</div>':'')+'</div>';
}
export function cookbookToolbar(p,t){
 const s=collectionState(p),books=p.data.recipe_cookbooks||[];
 return '<details class="kitchen-statistics"><summary>'+e(t('Kochstatistik','Cooking Statistics'))+'</summary><div data-kitchen-cooking-stats>'+cookingStatisticsContent(s.statistics,t)+'</div></details><details class="kitchen-recipe-collections" '+(s.open&&!s.selectMode?'open':'')+'><summary>'+e(t('Kochbücher verwalten','Manage Cookbooks'))+'</summary><div class="fields">'+textField(t('Neues dynamisches Kochbuch','New smart cookbook'),'data-kitchen-collection="name"',s.name,'maxlength="80"')+'<button type="button" data-action="recipe-book-save">'+e(t('Aktuelle Filter speichern','Save Current Filters'))+'</button></div><div class="experience-quick">'+books.map(b=>'<button type="button" data-action="recipe-book-open" data-id="'+e(b.id)+'">'+e(b.name)+'</button><button type="button" data-action="recipe-book-delete" data-id="'+e(b.id)+'" aria-label="'+e(t('Kochbuch löschen: ','Delete cookbook: ')+b.name)+'">×</button>').join('')+'</div></details><details class="kitchen-recipe-collections kitchen-recipe-bulk" '+(s.selectMode?'open':'')+'><summary>'+e(t('Mehrere Rezepte bearbeiten','Edit Several Recipes'))+'</summary><button type="button" data-action="recipe-bulk-toggle">'+e(s.selectMode?t('Auswahl beenden','End Selection'):t('Rezepte auswählen','Select Recipes'))+'</button>'+(s.selectMode?'<div class="fields"><label>'+e(t('Feld','Field'))+'<select data-kitchen-collection="field">'+opt([['tags',t('Tags','Tags')],['categories',t('Kategorien','Categories')],['cookbooks',t('Kochbücher','Cookbooks')]],s.field)+'</select></label>'+textField(t('Hinzufügen (Komma)','Add (comma)'),'data-kitchen-collection="label"',s.label,'maxlength="3100"')+'</div><p>'+s.selected.size+' '+e(t('ausgewählt','selected'))+'</p><div class="experience-quick"><button type="button" data-action="recipe-bulk-page">'+e(t('Diese Seite auswählen','Select This Page'))+'</button><button type="button" data-action="recipe-bulk-save" '+(!s.selected.size?'disabled':'')+'>'+e(t('Auswahl bearbeiten','Edit Selected'))+'</button><button type="button" data-action="recipe-bulk-print" '+(!s.selected.size?'disabled':'')+'>'+e(t('Kochbuch drucken / PDF','Print Cookbook / PDF'))+'</button></div>':'')+'</details>';
}
export function collectionCheckbox(p,r,t){
 const s=collectionState(p);
 return s.selectMode?'<label class="checkline"><input type="checkbox" data-kitchen-select="'+e(r.id)+'" '+(s.selected.has(r.id)?'checked':'')+' aria-label="'+e(t('Auswählen: ','Select: ')+r.title)+'"></label>':'';
}
export function collectionInput(p,el){
 const k=el.dataset?.kitchenCollection,id=el.dataset?.kitchenSelect;
 if(k===undefined&&id===undefined)return false;
 const s=collectionState(p);s.open=true;
 if(id!==undefined){
  if(el.checked&&s.selected.size<100)s.selected.add(id);else s.selected.delete(id);
  p.render();return true
 }
 if(['name','field','label'].includes(k))s[k]=el.value;
 return true
}
function printableHtml(recipes,t){
 const block=(name,body)=>body?'<h2>'+e(name)+'</h2><p>'+e(body).replace(/\n/g,'<br>')+'</p>':'';
 return '<!doctype html><html><head><meta charset="utf-8"><title>'+e(t('Alltagshub Kochbuch','Alltagshub Cookbook'))+'</title><style>body{font:12pt system-ui;max-width:48rem;margin:2rem auto;padding:1rem}article{break-after:page}article:last-child{break-after:auto}h1{font-size:22pt}h2{font-size:14pt}p{overflow-wrap:anywhere;line-height:1.55}</style></head><body>'+recipes.map(r=>'<article><h1>'+e(r.title)+'</h1><p>'+e(r.yield||'')+' '+e(r.totalTime||'')+'</p>'+block(t('Beschreibung','Description'),r.text)+block(t('Zutaten','Ingredients'),r.ingredients)+block(t('Zubereitung','Instructions'),r.instructions)+block(t('Notizen','Notes'),r.notes)+block(t('Nährwerte','Nutrition'),r.nutrition)+'</article>').join('')+'</body></html>';
}
function printWindow(w,recipes,t){
 // User-initiated same-origin blank document; every recipe string is escaped.
 w.document.open();w.document.write(printableHtml(recipes,t));w.document.close();w.focus();w.print();
}
export async function collectionAction(p,a,id,t){
 if(!['recipe-book-save','recipe-book-open','recipe-book-delete','recipe-bulk-toggle','recipe-bulk-page','recipe-bulk-save','recipe-bulk-print','recipe-print'].includes(a))return false;
 if(p.busy||p.demoActive||p.data?.access?.restricted||p.recipeEditing)return true;
 const s=collectionState(p);s.open=true;
 try{
  if(a==='recipe-book-open'){
   const book=(p.data.recipe_cookbooks||[]).find(x=>x.id===id);if(!book)return true;
   p.kitchenRecipeFilters={...book.filters};p.recipeQuery=book.query;p.recipeCategory=book.category;p.recipeFavorites=book.favorites;
   await p.recipeSearch(0);p.render();
  }else if(a==='recipe-book-save'){
   if(!s.name.trim())throw Error(t('Kochbuchname fehlt.','Cookbook name required.'));
   if(await p.recipeWrite('recipe_cookbook_add',{name:s.name,filters:p.kitchenRecipeFilters||{},query:p.recipeQuery,category:p.recipeCategory||'',favorites:p.recipeFavorites,revision:p.data.revision})){s.name='';p.render()}
  }else if(a==='recipe-book-delete'){
   const revision=p.data.revision,scope=s.scope;
   if(await p.confirmDialog(t('Dynamisches Kochbuch löschen? Rezepte bleiben erhalten.','Delete smart cookbook? Recipes remain.'))&&collectionState(p).scope===scope&&p.data.revision===revision)await p.recipeWrite('recipe_cookbook_delete',{id,revision});
  }else if(a==='recipe-bulk-toggle'){s.selectMode=!s.selectMode;s.selected.clear();p.render()}
  else if(a==='recipe-bulk-page'){for(const r of p.recipeItems)if(s.selected.size<100)s.selected.add(r.id);p.render()}
  else if(a==='recipe-bulk-save'){
   const labels=split(s.label),ids=[...s.selected],revision=p.data.revision,scope=s.scope;
   if(!labels.length||!ids.length)throw Error(t('Rezepte und Werte auswählen.','Select recipes and values.'));
   if(await p.confirmDialog(ids.length+' '+t('Rezepte bearbeiten? Vorhandene Zuordnungen bleiben erhalten.','recipes? Existing assignments are preserved.'))&&collectionState(p).scope===scope&&p.data.revision===revision){
    if(await p.recipeWrite('recipe_bulk_edit',{ids,patch:{[s.field]:labels},revision})){s.selected.clear();s.label='';p.render()}
   }
  }else{
   const ids=a==='recipe-print'?[p.recipeCurrent()?.id]:[...s.selected];
   if(!ids.length||ids.some(x=>!x))return true;
   const w=p.ownerDocument.defaultView.open('','_blank');if(!w)throw Error(t('Druckfenster konnte nicht geöffnet werden.','Print window blocked.'));
   try{const scope=s.scope,revision=p.data.revision,recipes=[];for(const rid of ids)recipes.push(await p.request('recipe_read',{action:'detail',id:rid}));if(collectionState(p).scope!==scope||p.data.revision!==revision)throw Error(t('Rezeptbibliothek geändert.','Recipe library changed.'));printWindow(w,recipes,t)}catch(err){w.close();throw err}
  }
 }catch(err){p.error=err.message||String(err);p.render()}
 return true
}

const foodStates=new WeakMap();
function foodState(p){
 const scope=String(p.hass?.user?.id||'')+'|'+String(p.accessEpoch||0);let s=foodStates.get(p);
 if(!s||s.scope!==scope){s={scope,id:'',name:'',aliases:'',target:'',open:false};foodStates.set(p,s)}
 return s;
}
export function foodCatalogMarkup(p,t){
 const s=foodState(p),foods=p.data.kitchen_foods||[];
 return '<details class="kitchen-food-catalog" '+(s.open?'open':'')+'><summary>'+e(t('Lebensmittel & Synonyme','Foods & Aliases'))+'</summary><small>'+e(t('Nur tatsächlich gleichartige Lebensmittel verknüpfen. Vorratschargen und Ablaufdaten bleiben erhalten.','Only link genuinely equivalent foods. Stock lots and expiry dates are preserved.'))+'</small><div class="fields"><label>'+e(t('Lebensmittel wählen','Select food'))+'<select data-kitchen-food="id">'+opt([['',t('Neu','New')],...foods.map(x=>[x.id,x.name])],s.id)+'</select></label>'+textField(t('Name','Name'),'data-kitchen-food="name"',s.name,'maxlength="120"')+textField(t('Synonyme (Komma)','Aliases (comma)'),'data-kitchen-food="aliases"',s.aliases,'maxlength="3100"')+'</div><button type="button" data-action="recipe-food-save">'+e(t('Lebensmittel speichern','Save Food'))+'</button>'+(s.id?'<div class="fields"><label>'+e(t('Zusammenführen mit','Merge into'))+'<select data-kitchen-food="target">'+opt([['',t('Ziel wählen','Choose Target')],...foods.filter(x=>x.id!==s.id).map(x=>[x.id,x.name])],s.target)+'</select></label><button type="button" data-action="recipe-food-merge">'+e(t('Zusammenführen','Merge'))+'</button></div>':'')+'</details>';
}
export function foodInput(p,el){
 const k=el.dataset?.kitchenFood;if(k===undefined)return false;
 const s=foodState(p);s.open=true;
 if(k==='id'){const f=(p.data.kitchen_foods||[]).find(x=>x.id===el.value);s.id=f?.id||'';s.name=f?.name||'';s.aliases=(f?.aliases||[]).join(', ');s.target='';p.render()}
 else if(['name','aliases','target'].includes(k))s[k]=el.value;
 return true
}
export async function foodAction(p,a,t){
 if(!['recipe-food-save','recipe-food-merge'].includes(a))return false;
 if(p.busy||p.demoActive||p.data?.access?.restricted||p.recipeEditing)return true;
 const s=foodState(p),revision=p.data.revision;
 try{
  if(a==='recipe-food-save'){
   if(!s.name.trim())throw Error(t('Name fehlt.','Name required.'));
   if(await p.recipeWrite(s.id?'recipe_food_edit':'recipe_food_add',{id:s.id,name:s.name,aliases:split(s.aliases),revision})){Object.assign(s,{id:'',name:'',aliases:'',target:''});p.render()}
  }else if(s.id&&s.target&&await p.confirmDialog(t('Lebensmittel als gleichwertig zusammenführen? Die Zuordnungen werden übernommen, Vorratschargen bleiben erhalten.','Merge equivalent foods? References are remapped; stock lots remain.'))&&foodState(p)===s&&p.data.revision===revision){
   if(await p.recipeWrite('recipe_food_merge',{id:s.id,target_id:s.target,revision})){Object.assign(s,{id:'',name:'',aliases:'',target:''});p.render()}
  }
 }catch(err){p.error=err.message||String(err);p.render()}
 return true
}

export function nutritionMarkup(r,t,base,target){
 const vals=nutrients.filter(([k])=>r.nutrition_values?.[k]!==undefined),fmt=n=>new Intl.NumberFormat(undefined,{maximumFractionDigits:2}).format(n);
 const kind=r.nutrition_source?.kind||'unknown',source=nutritionSourceOptions(t).find(x=>x[0]===kind)?.[1]||t('Nicht angegeben','Not specified');
 return '<h3>'+e(t('Nährwerte','Nutrition'))+'</h3><p><small>'+e(t('Quelle: ','Source: ')+source+(r.nutrition_source?.reference?' · '+r.nutrition_source.reference:'')+' · '+t('Nicht unabhängig verifiziert','Not independently verified'))+'</small></p><small>'+e(t('Je Portion · Originalrezept · Gewählte Portionen','Per serving · Original recipe · Selected servings'))+'</small><dl>'+vals.map(([k,de,en])=>'<dt>'+e(t(de,en))+'</dt><dd>'+e(r.nutrition_values[k])+(base>0?' · '+e(fmt(Number(r.nutrition_values[k])*base)):'')+(target>0?' · '+e(fmt(Number(r.nutrition_values[k])*target)):'')+'</dd>').join('')+'</dl>';
}
const cookProgress=new WeakMap();
function progressScope(p,r){return JSON.stringify([p.hass?.user?.id||'',p.accessEpoch||0,r?.id,r?.instructions,r?.ingredients])}
export function saveCookingProgress(p){
 const r=p.recipeCurrent?.();if(!p.recipeCooking||!r||p.demoActive)return;
 let state=cookProgress.get(p);if(!state){state=new Map();cookProgress.set(p,state)}
 const key=progressScope(p,r);state.set(key,{step:p.recipeCookStep,checked:[...p.recipeChecked],servings:p.recipeServings});
 while(state.size>20)state.delete(state.keys().next().value);
}
export function resumeCookingProgress(p,r){
 const row=cookProgress.get(p)?.get(progressScope(p,r));if(!row)return 0;
 p.recipeChecked=[...row.checked];p.recipeServings=row.servings;
 return Math.max(0,Math.min(row.step,p.recipeCookSteps(r).length-1));
}
export function clearCookingProgress(p,r){
 cookProgress.get(p)?.delete(progressScope(p,r));
}
export function recipeStepEditor(d,t){
 const rows=d.step_details||[];
 return '<details class="kitchen-step-editor"><summary>'+e(t('Bilder und Hinweise je Kochschritt','Step Images and Notes'))+'</summary>'+rows.map((row,i)=>'<div class="fields">'+textField(t('Schrittnummer','Step number'),'type="number" min="1" max="200" data-kitchen-step="'+i+'" data-kitchen-step-field="step"',row.step)+textField(t('Hinweis','Note'),'data-kitchen-step="'+i+'" data-kitchen-step-field="note"',row.note,'maxlength="500"')+'<label>'+e(t('Rezeptbild','Recipe image'))+'<select data-kitchen-step="'+i+'" data-kitchen-step-field="image">'+opt([['-1',t('Kein Bild','No image')],...(d.images||[]).map((_,j)=>[String(j),t('Bild ','Image ')+(j+1)])],row.image??-1)+'</select></label><button type="button" data-action="recipe-step-remove" data-id="'+i+'">'+e(t('Entfernen','Remove'))+'</button></div>').join('')+'<button type="button" data-action="recipe-step-add">'+e(t('+ Kochschritt-Hinweis','+ Step Detail'))+'</button></details>';
}
export function stepDetailsInput(p,el){
 const k=el.dataset?.kitchenStepField;if(!k||!p.recipeEditing)return false;
 const row=p.recipeDraft.step_details?.[Number(el.dataset.kitchenStep)];if(row&&['step','image','note'].includes(k))row[k]=k==='note'?el.value:Number(el.value);
 return true
}
export function stepDetailsAction(p,a,id,t){
 if(!['recipe-step-add','recipe-step-remove'].includes(a))return false;
 if(!p.recipeEditing||p.busy)return true;
 const rows=p.recipeDraft.step_details??=[];
 if(a==='recipe-step-remove'){const i=Number(id);if(Number.isInteger(i)&&i>=0&&i<rows.length)rows.splice(i,1)}
 else if(rows.length<200){
  const max=p.recipeCookSteps(p.recipeDraft).length;
  const step=Array.from({length:max},(_,i)=>i+1).find(n=>!rows.some(x=>x.step===n));
  if(!step){p.error=t('Zuerst weitere Zubereitungsschritte erfassen.','Add more cooking instructions first.');p.render();return true}
  rows.push({step,image:-1,note:''});
 }
 p.render();return true
}
export function stepDetailsMarkup(p,r,i,t){
 const row=r.step_details?.find(x=>x.step===i+1);if(!row)return '';
 const image=row.image>=0?r.images?.[row.image]:null;
 return '<div class="kitchen-step-detail">'+(image?p.recipePhoto(image):'')+(row.note?'<p><strong>'+e(t('Hinweis: ','Note: '))+'</strong>'+e(row.note)+'</p>':'')+'</div>';
}
export function recipeImageRemoved(d,n){
 if(Array.isArray(d.step_details))for(const x of d.step_details)if(x.image===n)x.image=-1;else if(x.image>n)x.image--;
}


// Read-only monthly overview. Every request is scoped to the current account and revision.
const monthStates=new WeakMap();
const isoDay=d=>d.toISOString().slice(0,10);
const utcDay=s=>new Date(s+'T12:00:00Z');
const moveDay=(s,n)=>{const d=utcDay(s);d.setUTCDate(d.getUTCDate()+n);return isoDay(d)};
const monday=s=>moveDay(s,-((utcDay(s).getUTCDay()+6)%7));
const monthOf=s=>s.slice(0,7);
export function shiftMealMonth(month,n){
 const d=utcDay(month+'-01');d.setUTCMonth(d.getUTCMonth()+n);return monthOf(isoDay(d));
}
export function mealMonthWeeks(month,today){
 if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)||!/^\d{4}-\d{2}-\d{2}$/.test(today))return [];
 const first=month+'-01',end=shiftMealMonth(month,1)+'-01',lo=moveDay(today,-365),hi=moveDay(today,365);
 const out=[];for(let w=monday(first);w<end;w=moveDay(w,7))if(w>=lo&&w<=hi)out.push(w);
 return out;
}
const monthScope=p=>JSON.stringify([p.platformClient?.requestScope?.(),p.data?.revision,p.data?.meal_calendar||'',p.mealWeek||p.mealDefaultWeek()]);
function monthState(p){const s=monthStates.get(p);return s&&s.scope===monthScope(p)&&!p.demoActive&&!p.data?.access?.restricted&&!p.mealDraft&&p.tab==='meals'?s:null}
export function mealMonthButton(p,t){return !p.mealDraft&&!p.demoActive&&!p.data?.access?.restricted?'<button type="button" data-action="meal-month-open">'+e(t('Monatsansicht','Month View'))+'</button>':''}
export function mealMonthView(p,t,locale){
 const s=monthState(p);if(!s)return '';
 const local=locale==='de'?'de-DE':'en-GB',title=utcDay(s.month+'-01').toLocaleDateString(local,{month:'long',year:'numeric',timeZone:'UTC'}),slots=new Map(p.mealSlots()),first=s.month+'-01',end=shiftMealMonth(s.month,1)+'-01';
 const prev=shiftMealMonth(s.month,-1),next=shiftMealMonth(s.month,1),today=p.data.today;
 const controls='<div class="head"><h2>'+e(title)+'</h2><button type="button" data-action="meal-month-close">'+e(t('Wochenansicht','Week View'))+'</button></div><div class="week-controls"><button type="button" data-action="meal-month-prev" aria-label="'+e(t('Vorheriger Monat','Previous Month'))+'" '+(!mealMonthWeeks(prev,today).length?'disabled':'')+'>‹</button><button type="button" data-action="meal-month-current">'+e(t('Heute','Today'))+'</button><button type="button" data-action="meal-month-next" aria-label="'+e(t('Nächster Monat','Next Month'))+'" '+(!mealMonthWeeks(next,today).length?'disabled':'')+'>›</button></div>';
 const names=Array.from({length:7},(_,i)=>utcDay(moveDay('2026-12-14',i)).toLocaleDateString(local,{weekday:'short',timeZone:'UTC'}));
 const heading='<div class="meal-month-weekdays" aria-hidden="true">'+names.map(x=>'<span>'+e(x)+'</span>').join('')+'</div>';
 const byDay=new Map();for(const row of s.rows){const group=byDay.get(row.date)||[];group.push(row);byDay.set(row.date,group)}
 const cells=[];for(let day=monday(first);day<end||((utcDay(day).getUTCDay()+6)%7)!==0;day=moveDay(day,1)){
  if(day<first||day>=end){cells.push('<div class="meal-month-blank" aria-hidden="true"></div>');continue}
  const week=monday(day),available=s.weeks.includes(week),dateText=utcDay(day).toLocaleDateString(local,{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'}),rows=byDay.get(day)||[];
  const items=rows.map(r=>'<div class="meal-month-entry"><small>'+e(r.external?t('Kalender','Calendar'):(slots.get(r.slot)||t('Mahlzeit','Meal')))+'</small><span>'+e(r.title)+'</span></div>').join('');
  cells.push('<div class="meal-month-day '+(day===today?'meal-month-today':'')+'"><button type="button" data-action="meal-month-week" data-id="'+e(week)+'" aria-label="'+e(t('Woche öffnen: ','Open week: ')+dateText)+'" '+(!available?'disabled':'')+'><span class="meal-month-date-short">'+e(Number(day.slice(8)))+'</span><span class="meal-month-date-long">'+e(dateText)+'</span></button>'+items+(!rows.length?'<small>'+e(!available?t('Außerhalb des Planungszeitraums','Outside planning range'):s.failed.has(week)?t('Nicht vollständig geladen','Not fully loaded'):t('Keine Mahlzeit','No meal'))+'</small>':'')+'</div>');
 }
 return '<div class="pageintro"><div><div class="eyebrow">ALLTAGSHUB</div><h2>'+e(t('Essensplan','Meal Plan'))+'</h2></div></div><section class="meal-month">'+controls+'<p>'+e(t('Wähle einen Tag, um die zugehörige Woche zu bearbeiten.','Choose a day to edit its week.'))+'</p>'+(s.loading?'<p role="status">'+e(t('Monat wird geladen …','Loading month …'))+'</p>':(s.failed.size?'<p role="alert">'+e(t('Einige Wochen oder externe Kalender konnten nicht vollständig geladen werden.','Some weeks or external calendars could not be fully loaded.'))+'</p><button type="button" data-action="meal-month-retry">'+e(t('Erneut laden','Retry'))+'</button>':'')+heading+'<div class="meal-month-grid">'+cells.join('')+'</div>')+'</section>';
}
export async function mealMonthAction(p,a,k,t){
 if(!['meal-month-open','meal-month-close','meal-month-prev','meal-month-next','meal-month-current','meal-month-week','meal-month-retry'].includes(a))return false;
 if(p.demoActive||p.data?.access?.restricted||p.mealDraft||p.busy||p.tab!=='meals')return true;
 const previous=monthState(p);
 if(a==='meal-month-close'){monthStates.delete(p);p.render();return true}
 if(a==='meal-month-week'){if(!previous?.weeks.includes(k))return true;monthStates.delete(p);p.mealWeek=k;p.ingredientReport=null;await p.mealReload();return true}
 const base=previous?.month||monthOf(moveDay(p.mealWeek||p.mealDefaultWeek(),3)),month=a==='meal-month-current'?monthOf(p.data.today):a==='meal-month-prev'?shiftMealMonth(base,-1):a==='meal-month-next'?shiftMealMonth(base,1):base;
 const weeks=mealMonthWeeks(month,p.data.today);if(!weeks.length)return true;
 const state={month,weeks,scope:monthScope(p),rows:[],loading:true,failed:new Set()};monthStates.set(p,state);p.render();
 const current=()=>monthState(p)===state;
 const entity=p.data.meal_calendar;
 const batches=await Promise.all(weeks.map(async week=>{
  let rows=[],failed=false;try{const result=await p.request('meal_read',{week});if(!Array.isArray(result?.items))throw Error('Invalid meals');rows=result.items.map(r=>({date:r.date,title:String(r.title||'').slice(0,160),slot:r.slot}))}catch{failed=true}
  if(entity&&current()){try{if(!p.hass?.states?.[entity])throw Error('Calendar unavailable');const response=await p.request('calendar_read',{calendars:[entity],week});if(response?.failed?.includes(entity)||!Array.isArray(response?.events))throw Error('Calendar unavailable');rows.push(...response.events.filter(r=>r.calendar===entity).slice(0,250).map(r=>({date:p.mealDate(r.start),title:String(r.summary||t('Kalendereintrag','Calendar Entry')).slice(0,160),external:true})))}catch{failed=true}}
  return {week,rows:rows.filter(r=>r.date>=week&&r.date<moveDay(week,7)),failed}
 }));
 if(!current())return true;
 state.rows=batches.flatMap(b=>b.rows);state.failed=new Set(batches.filter(b=>b.failed).map(b=>b.week));state.loading=false;p.render();return true
}


const journalStates=new WeakMap();
function journalState(p,r){
 const scope=JSON.stringify([p.platformClient?.requestScope?.(),r.id]);
 let s=journalStates.get(p);if(!s||s.scope!==scope){s={scope,items:null,busy:false};journalStates.set(p,s)}return s;
}
export function cookingJournalMarkup(p,r,t){
 if(p.demoActive||p.data?.access?.restricted||!p.hass?.user?.id||p.recipeEditing)return '';
 const s=journalState(p,r);
 return '<section class="kitchen-journal"><h3>'+e(t('Meine Kochnotizen','My Cooking Journal'))+'</h3><small>'+e(t('Nur für dein angemeldetes Benutzerkonto sichtbar. Nicht Teil geteilter Rezepte oder Haushalts-Backups.','Visible only to your signed-in account. Not part of shared recipes or household backups.'))+'</small><div class="head"><button type="button" data-action="recipe-journal-load" '+(s.busy?'disabled':'')+'>'+e(s.items===null?t('Notizen anzeigen','Show Notes'):t('Aktualisieren','Refresh'))+'</button><button type="button" data-action="recipe-journal-add" '+(s.busy?'disabled':'')+'>'+e(t('+ Erfahrungsbericht','+ Cooking Note'))+'</button></div>'+(s.items===null?'':s.items.length?s.items.map(n=>'<article class="kitchen-journal-entry"><small>'+e(n.date)+'</small><p>'+e(n.text)+'</p><div class="head"><button type="button" data-action="recipe-journal-edit" data-id="'+e(n.id)+'" '+(s.busy?'disabled':'')+'>'+e(t('Bearbeiten','Edit'))+'</button><button type="button" data-action="recipe-journal-delete" data-id="'+e(n.id)+'" '+(s.busy?'disabled':'')+'>'+e(t('Löschen','Delete'))+'</button></div></article>').join(''):'<p>'+e(t('Noch keine persönlichen Kochnotizen.','No personal cooking notes yet.'))+'</p>')+'</section>';
}
export async function cookingJournalAction(p,a,k,t){
 if(!a.startsWith('recipe-journal-'))return false;
 const r=p.recipeCurrent?.();if(!r||p.busy||p.demoActive||p.recipeEditing||p.recipeCooking||p.data?.access?.restricted)return true;
 const s=journalState(p,r),current=()=>p.tab==='recipes'&&!p.recipeEditing&&!p.recipeCooking&&!p.demoActive&&!p.data?.access?.restricted&&p.recipeCurrent?.()?.id===r.id&&journalState(p,r)===s;
 if(s.busy)return true;
 let payload={id:r.id},row=s.items?.find(n=>n.id===k);
 if(a==='recipe-journal-load')payload.action='personal_notes';
 else if(a==='recipe-journal-delete'){
  if(!row||!await p.confirmDialog(t('Persönliche Kochnotiz löschen?','Delete personal cooking note?')))return true;
  payload={...payload,action:'personal_note_delete',note_id:row.id,version:row.version};
 }else if(a==='recipe-journal-add'||a==='recipe-journal-edit'){
  if(a==='recipe-journal-edit'&&!row)return true;
  const text=await p.askDialog(t('Was hat gut funktioniert? Was würdest du nächstes Mal ändern?','What worked well? What would you change next time?'),{title:t('Persönlicher Erfahrungsbericht','Personal cooking note'),input:true,multiline:true,value:row?.text||'',label:t('Speichern','Save')});
  if(typeof text!=='string'||!text.trim())return true;
  if(text.length>4000){p.error=t('Maximal 4000 Zeichen.','Maximum 4000 characters.');p.render();return true}
  payload={...payload,action:'personal_note_save',text,...(row?{note_id:row.id,version:row.version}:{})};
 }else return true;
 if(!current())return true;
 s.busy=true;p.render();
 try{const response=await p.request('recipe_read',payload);if(current()&&Array.isArray(response.items))s.items=response.items}
 catch(err){if(current())p.error=err.message||String(err)}
 finally{s.busy=false;if(current())p.render()}
 return true;
}


const consumptionStates=new WeakMap();
function consumptionState(p,r){
 const scope=JSON.stringify([p.platformClient?.requestScope?.(),r.id,p.data?.revision,p.recipeServings,p.recipeBaseOverride]);
 let s=consumptionStates.get(p);if(!s||s.scope!==scope){s={scope,preview:null,selected:new Set(),busy:false};consumptionStates.set(p,s)}return s;
}
export function cookingConsumptionMarkup(p,r,t){
 if(p.data?.preferences?.pantry_enabled===false||p.demoActive||p.data?.access?.restricted)return '';
 const s=consumptionState(p,r),v=s.preview;
 return '<section class="kitchen-consumption"><h3>'+e(t('Vorratsverbrauch','Pantry Consumption'))+'</h3><small>'+e(t('Prüfe die tatsächlichen Vorratschargen vor dem Abbuchen. Keine automatische Abbuchung.','Review the actual stock lots before deducting. No automatic deduction.'))+'</small><button type="button" data-action="recipe-consumption-preview" '+(s.busy?'disabled':'')+'>'+e(t('Verbrauch prüfen','Review Consumption'))+'</button>'+(v?'<p>'+e(t('Zutaten für ','Ingredients For '))+e(p.portionLabel(v.servings))+' '+e(t('Portionen','servings'))+'</p>'+v.allocations.map(row=>'<label class="checkline kitchen-consumption-row"><input type="checkbox" data-consumption-stock value="'+e(row.stock_id)+'" '+(s.selected.has(row.stock_id)?'checked':'')+'><span>'+e(row.name)+' · '+e(row.amount)+' '+e(row.unit)+(row.expiry?' · '+e(t('MHD ','Best before '))+e(row.expiry):'')+'</span></label>').join('')+(!v.allocations.length?'<p>'+e(t('Keine eindeutig passenden Vorräte vorhanden.','No unambiguous matching stock.'))+'</p>':'')+v.shortfalls.map(row=>'<p>'+e(t('Nicht im Vorrat: ','Not in stock: '))+e(row.name)+' · '+e(row.amount)+' '+e(row.unit)+'</p>').join('')+v.manual.map(line=>'<p>'+e(t('Manuell prüfen: ','Review manually: '))+e(line)+'</p>').join('')+(v.allocations.length?'<button type="button" class="active" data-action="recipe-consumption-apply" '+(s.busy?'disabled':'')+'>'+e(t('Kochen speichern & Auswahl abbuchen','Record Cooking & Deduct Selection'))+'</button>':''):'')+'</section>';
}
export function cookingConsumptionInput(p,el){
 if(el.dataset?.consumptionStock===undefined)return false;
 const r=p.recipeCurrent?.();if(!r||!p.recipeCooking)return true;
 const s=consumptionState(p,r);if(s.preview?.allocations.some(x=>x.stock_id===el.value)){if(el.checked)s.selected.add(el.value);else s.selected.delete(el.value)}
 return true
}
export async function cookingConsumptionAction(p,a,t){
 if(!a.startsWith('recipe-consumption-'))return false;
 const r=p.recipeCurrent?.();if(!r||!p.recipeCooking||p.busy||p.demoActive||p.data?.access?.restricted||p.data?.preferences?.pantry_enabled===false)return true;
 const s=consumptionState(p,r),current=()=>p.tab==='recipes'&&p.recipeCooking&&!p.demoActive&&!p.data?.access?.restricted&&p.recipeCurrent?.()?.id===r.id&&consumptionState(p,r)===s;
 if(s.busy)return true;
 if(a==='recipe-consumption-preview'){
  if(!p.recipeBase(r)&&!p.recipeBaseOverride){p.error=t('Bitte zuerst die Originalportionen bestätigen.','Confirm original servings first.');p.render();return true}
  s.busy=true;p.render();
  try{const v=await p.request('recipe_read',{action:'consumption_preview',id:r.id,servings:p.recipeServings||p.recipePortionBase(r),base_servings:p.recipeBaseOverride||0});if(current()&&v.revision===p.data.revision){s.preview=v;s.selected=new Set(v.allocations.map(x=>x.stock_id))}}
  catch(err){if(current())p.error=err.message||String(err)}
  finally{s.busy=false;if(current())p.render()}
 }else if(a==='recipe-consumption-apply'&&s.preview){
  const v=s.preview,ids=[...s.selected],rows=v.allocations.filter(x=>ids.includes(x.stock_id));
  if(!rows.length){p.error=t('Wähle mindestens eine Vorratscharge aus.','Select at least one stock lot.');p.render();return true}
  if(!await p.confirmDialog(t('Diese Mengen wirklich abbuchen und Kochen erfassen?','Deduct these quantities and record cooking?')+'\n'+rows.map(x=>x.name+' · '+x.amount+' '+x.unit).join('\n')))return true;
  if(!current()||p.busy||s.preview!==v||v.revision!==p.data.revision)return true;
  if(await p.recipeWrite('recipe_cook_consume',{id:r.id,revision:v.revision,servings:v.servings,base_servings:v.base_servings,stock_ids:ids})){p.recipeStopCooking();clearCookingProgress(p,r);consumptionStates.delete(p);p.render()}
 }
 return true
}


export function mealBatchMarkup(p,d,t){
 if(p.demoActive)return '';
 const prep='<div class="meal-batch-fields"><label>'+e(t('Resteverwertung / Vorkochen','Leftovers / Batch Cooking'))+
 '<select data-meal-field="prep_kind">'+opt([['',t('Keine neue Aufgabe','No new task')],['batch','Meal Prep'],['thaw',t('Nur auftauen','Thaw only')],['side',t('Auftauen und Beilage kochen','Thaw and cook a side')]],d.prep_kind||'')+'</select></label>'+
 '<label data-prep-date '+(d.prep_kind?'':'hidden')+'>'+e(t('Vorkochen oder auftauen am','Prepare or thaw on'))+'<input type="date" data-meal-field="prep_date" min="'+e(p.data.today)+'" value="'+e(d.prep_date||'')+'"></label>'+
 '<label data-prep-side '+(d.prep_kind==='side'?'':'hidden')+'>'+e(t('Beilage am Essenstag, z. B. Nudeln kochen','Side on meal day, e.g. cook pasta'))+'<input data-meal-field="prep_side" maxlength="80" value="'+e(d.prep_side||'')+'"></label></div>';
 if(p.data?.preferences?.recipes_enabled===false)return prep;
 const sources=(p.mealBatchSources||p.mealRows||[]).filter(r=>r.id!==d.id&&r.recipe_id&&r.batch_extra&&(r.date<d.date||r.date===d.date&&p.mealSlots().findIndex(x=>x[0]===r.slot)<p.mealSlots().findIndex(x=>x[0]===d.slot))&&(r.remaining>0||r.id===d.leftover_source_id));
 const current=d.leftover_source_id||'';
 const opts=[['',t('Keine Restportion verknüpft','No leftover portion linked')],...sources.map(r=>[r.id,r.date+' · '+r.title+' · '+t('frei: ','available: ')+p.portionLabel(r.remaining+(current===r.id?d.servings:0))])];
 if(current&&!sources.some(r=>r.id===current))opts.push([current,t('Verknüpfte Restemahlzeit (Datum prüfen)','Linked leftover meal (check date)')]);
 return prep+'<div class="meal-batch-fields"><label>'+e(t('Portionen zuordnen','Assign Servings'))+'<select data-meal-batch-source>'+opt(opts,current)+'</select></label>'+(current?'<small>'+e(t('Die Zutaten wurden bereits der ursprünglichen Mahlzeit zugeordnet. Aufbewahrung und Haltbarkeit selbst prüfen.','Ingredients are accounted for in the original meal. Check storage and food safety yourself.'))+'</small>':d.recipe_id?'<label>'+e(t('Zusätzliche Portionen vorkochen','Extra servings to prepare'))+'<input type="number" min="0" max="'+Math.max(0,100-Math.ceil(d.servings))+'" step="1" data-meal-field="batch_extra" value="'+e(d.batch_extra||0)+'"></label>':'')+'</div>';
}
export function mealBatchInput(p,el,t){
 if(el.dataset?.mealField==='prep_kind'){
  const group=el.closest('.meal-batch-fields');
  group.querySelector('[data-prep-date]').hidden=!el.value;
  group.querySelector('[data-prep-side]').hidden=el.value!=='side';
 }
 if(el.dataset?.mealBatchSource===undefined)return false;
 const d=p.mealDraft;if(!d)return true;
 const previous=d.leftover_source_id||'',source=(p.mealBatchSources||[]).find(x=>x.id===el.value);
 if(el.value&&!source)return true;
 d.leftover_source_id=source?.id||'';d.batch_extra=0;
 if(source){delete d.generated_recipe;delete d.weekly_revision;d.recipe_id=source.recipe_id;d.title=source.title;d.base_servings=source.base_servings||0;d.servings=Math.min(d.servings,source.remaining+(previous===source.id?d.servings:0));p.mealPickerOpen=false}
 p.render();return true
}
export function mealBatchLabel(row,t){
 if(row.leftover_source_id)return t('Restemahlzeit','Leftover Meal');
 if(row.batch_extra)return t('Vorkochen: ','Batch extra: ')+row.batch_extra+' '+t('Portionen','servings');
 return '';
}

const haKinds={ha_device_links:/^(sensor|binary_sensor|switch|climate|number|select|fan|light|water_heater|button)\./,ha_recipe_actions:/^(script|automation)\./};
export function recipeHAEditor(p,d,t){
 if(!p.hass?.user?.is_admin||p.demoActive)return '';
 return '<details class="kitchen-ha"><summary>'+e(t('Home Assistant – Geräte und Aktionen','Home Assistant – Devices and Actions'))+'</summary><p>'+e(t('Geräte werden nur angezeigt. Aktionen müssen jedes Mal bestätigt werden.','Devices are read-only. Actions require confirmation every time.'))+'</p>'+Object.keys(haKinds).map(field=>{const action=field==='ha_recipe_actions',rows=d[field]||[],states=Object.entries(p.hass?.states||{}).filter(([id])=>haKinds[field].test(id)).sort(([a],[b])=>a.localeCompare(b));return '<h4>'+e(action?t('Skripte / Automationen','Scripts / Automations'):t('Küchengeräte','Kitchen Devices'))+'</h4>'+rows.map((r,i)=>'<div class="fields"><label>'+e(t('Bezeichnung','Label'))+'<input maxlength="120" data-recipe-ha="'+field+'" data-ha-index="'+i+'" data-ha-key="label" value="'+e(r.label)+'"></label><label>Entity<select data-recipe-ha="'+field+'" data-ha-index="'+i+'" data-ha-key="entity_id">'+opt([['',t('Bitte wählen','Select')],...states.map(([id,x])=>[id,(x.attributes?.friendly_name||id)+' ('+id+')']),...(r.entity_id&&!states.some(([id])=>id===r.entity_id)?[[r.entity_id,r.entity_id]]:[])],r.entity_id)+'</select></label><button type="button" data-action="recipe-ha-remove" data-id="'+field+':'+i+'">'+e(t('Entfernen','Remove'))+'</button></div>').join('')+(rows.length<10?'<button type="button" data-action="recipe-ha-add" data-id="'+field+'">'+e(t('Hinzufügen','Add'))+'</button>':'')}).join('')+'</details>';
}
export function recipeHAInput(p,el){const f=el.dataset?.recipeHa;if(!haKinds[f])return false;const row=p.recipeDraft?.[f]?.[Number(el.dataset.haIndex)];if(p.recipeEditing&&row&&['label','entity_id'].includes(el.dataset.haKey))row[el.dataset.haKey]=el.value;return true}
export function recipeHAView(p,r,t){if(p.demoActive||p.data?.access?.restricted||!(r.ha_device_links?.length||r.ha_recipe_actions?.length))return '';return '<section class="kitchen-ha"><h3>'+e(t('Küchengeräte & HA-Aktionen','Kitchen Devices & HA Actions'))+'</h3>'+(r.ha_device_links||[]).map(x=>{const state=p.hass?.states?.[x.entity_id];return '<p><strong>'+e(x.label)+'</strong> · '+e(state?state.state+(state.attributes?.unit_of_measurement?' '+state.attributes.unit_of_measurement:''):t('Nicht verfügbar','Unavailable'))+'</p>'}).join('')+(r.ha_recipe_actions||[]).map(x=>'<button type="button" data-action="recipe-ha-run" data-id="'+e(x.entity_id)+'" '+(!p.hass?.states?.[x.entity_id]||p.busy?'disabled':'')+'>'+e(x.label)+'</button>').join('')+'</section>'}
export async function recipeHAAction(p,a,k,t){
 if(!a.startsWith('recipe-ha-'))return false;if(p.demoActive||p.data?.access?.restricted||p.busy)return true;
 if(a==='recipe-ha-run'){const r=p.recipeCurrent?.(),x=r?.ha_recipe_actions?.find(x=>x.entity_id===k),scope=p.platformClient?.requestScope?.(),revision=p.data.revision;if(!x||!await p.confirmDialog(t('HA-Aktion wirklich ausführen? ','Execute HA action? ')+x.label))return true;if(p.recipeCurrent?.()?.id!==r.id||p.data.revision!==revision||p.platformClient?.requestScope?.()!==scope)return true;p.busy=true;p.render();try{await p.request('recipe_read',{action:'run_ha_action',id:r.id,entity_id:k,confirmed:true,revision});p.notice=t('HA-Aktion ausgeführt.','HA action executed.')}catch(err){p.error=err.message||String(err)}finally{p.busy=false;p.render()}return true}
 if(!p.recipeEditing||!p.hass?.user?.is_admin)return true;const [f,i]=k.split(':');if(!haKinds[f])return true;const rows=p.recipeDraft[f]||[];if(a==='recipe-ha-add'&&rows.length<10)p.recipeDraft[f]=[...rows,{label:'',entity_id:''}];if(a==='recipe-ha-remove')p.recipeDraft[f]=rows.filter((_,n)=>n!==Number(i));p.render();return true
}

export function videoRecipeText(source){
 if(typeof source!=='string'||source.length>2*1024*1024)return '';
 const docs=[];try{docs.push(JSON.parse(source))}catch(_){}
 for(const m of source.matchAll(/<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script\s*>/gi)){try{docs.push(JSON.parse(m[1]))}catch(_){}}
 const pending=[...docs];let n=0;
 while(pending.length&&n++<10000){const x=pending.shift();if(!x||typeof x!=='object')continue;if([x['@type']].flat().includes('VideoObject'))return [x.name,x.description,x.transcript].filter(v=>typeof v==='string').join('\n\n').slice(0,48000);pending.push(...Object.values(x).filter(v=>v&&typeof v==='object'))}
 return '';
}

const storeSelections=new WeakMap();
export const SUPERMARKETS=["Aldi Nord", "Aldi Süd", "Alnatura", "Bio Company", "Budni", "Denns BioMarkt", "dm", "EDEKA", "E center", "famila", "Globus", "Hit", "Kaufland", "Lidl", "Marktkauf", "Müller", "Netto", "Netto Marken-Discount", "Norma", "Penny", "REWE", "Rossmann", "tegut…", "Trinkgut", "V-Markt"];
const marketKey=name=>(name||'').trim().toLowerCase();
function marketNames(p){
 const names=new Map(SUPERMARKETS.map(n=>[marketKey(n),n]));
 for(const {name} of p.data.shopping_stores||[])names.set(marketKey(name),name);
 return names
}
export const marketChoices=p=>[...marketNames(p).values()].sort((a,b)=>a.localeCompare(b,'de'));
export function marketOptions(p,current,t){
 const names=marketNames(p);
 // Legacy free-text assignments belong only to the item being edited.
 if(current&&!names.has(marketKey(current)))names.set(marketKey(current),current);
 const choices=[...names.values()].sort((a,b)=>a.localeCompare(b,'de')).map(n=>[n,n]);
 return opt([['',t('Ohne Supermarkt','No supermarket')],...choices],names.get(marketKey(current))||'')
}
// What belongs to one store sits behind the dots of its heading.
function marketMenu(p,name,store,t){
 if(!name||!picturesAllowed(p))return '';
 const id=' data-id="'+e(name)+'">';
 return '<details class="row-more market-more" name="task-menu"><summary aria-label="'+e(t('Weitere Aktionen: ','More actions: ')+name)+'">⋯</summary><div class="row-more-list"><button type="button" data-action="shopping-store-picture" data-menu-icon="image"'+id+e(p.data.store_pictures?.[marketKey(name)]?t('Bild ändern','Change Picture'):t('Eigenes Bild','Add Your Own Picture'))+'</button>'+(store?'<button type="button" data-action="shopping-store-order" data-menu-icon="list"'+id+e(t('Kategorien ordnen','Arrange Categories'))+'</button>':'')+'</div></details>'
}
export function marketSections(p,items,cats,rows,t){
 const markets=new Map();
 for(const x of items){
  const key=marketKey(x.supermarket);
  if(!markets.has(key))markets.set(key,[]);
  markets.get(key).push(x)
 }
 return [...markets.keys()].sort((a,b)=>a&&b?a.localeCompare(b,'de'):a?-1:1).map(key=>{
  const group=markets.get(key),store=(p.data.shopping_stores||[]).find(x=>marketKey(x.name)===key);
  const title=store?.name||group[0].supermarket||'';
  const order=store?.order||cats.map(([id])=>id);
  const names=new Map(cats);
  const categories=order.map(id=>[names.get(id),group.filter(x=>!x.custom_category&&x.category===id)]);
  const custom=[...new Set(group.map(x=>x.custom_category).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
  for(const name of custom)categories.push([name,group.filter(x=>x.custom_category===name)]);
  const content=categories.filter(([,list])=>list.length).map(([name,list])=>'<h3 class="market-category">'+e(name)+'</h3>'+rows(list)).join('');
  return '<section data-market="'+e(title)+'"><div class="head market-head">'+storeBadgeHTML(title,p)+'<h2>'+e(title||t('Ohne Supermarkt','No supermarket'))+'</h2><span class="count">'+group.length+'</span>'+marketMenu(p,title,store,t)+'</div>'+content+'</section>'
 }).join('')
}
export function selectedStore(p){const scope=p.platformClient?.requestScope?.(),s=storeSelections.get(p);return s&&s.scope===scope?(p.data?.shopping_stores||[]).find(x=>x.id===s.ids[p.kitchenListId()]):null}
function storeManagementAllowed(p){return p.tab==='settings'&&p.editTab==='general'&&!p.wizard&&p.hass?.user?.is_admin&&!p.demoActive&&!p.data?.access?.restricted&&(!p.data.protected||p.data.settings_unlocked)&&p.data.preferences?.shopping_enabled!==false}
const managedStores=new WeakMap();
function managedStore(p){const s=managedStores.get(p),scope=p.platformClient?.requestScope?.();const rows=p.data?.shopping_stores||[];return (s&&s.scope===scope?rows.find(x=>x.id===s.id):null)||rows[0]||null}
export function shoppingStoreMarkup(p,t,manage=false){
 queueMicrotask(()=>loadStorePictures(p));
 const rows=p.data?.shopping_stores||[],active=manage?managedStore(p):selectedStore(p),admin=storeManagementAllowed(p);
 if(!manage)return rows.length?'<div class="shopping-store-choice"><label>'+e(t('Einkaufsreihenfolge','Aisle Order'))+'<select data-store-select>'+opt([['',t('Reihenfolge der Liste','List Order')],...rows.map(x=>[x.id,x.name])],active?.id||'')+'</select></label></div>':'';
 if(!admin)return '';
 return '<div class="kitchen-store store-management"><p>'+e(t('Sortiere die Einkaufskategorien je Supermarkt.','Set the shopping category order for each supermarket.'))+'</p>'+(rows.length?'<label>'+e(t('Supermarkt','Supermarket'))+'<select data-store-manage-select>'+opt(rows.map(x=>[x.id,x.name]),active?.id||'')+'</select></label>':'<p>'+e(t('Noch keine Supermarktprofile.','No supermarket profiles yet.'))+'</p>')+(admin?'<button type="button" data-action="shopping-store-add">'+e(t('+ Supermarkt','+ Supermarket'))+'</button>':'')+(active&&admin?'<div class="head"><button type="button" data-action="shopping-store-rename">'+e(t('Umbenennen','Rename'))+'</button><button type="button" data-action="shopping-store-delete">'+e(t('Löschen','Delete'))+'</button></div>'+active.order.map((id,i)=>'<div class="kitchen-order"><span>'+e(p.shoppingCategories().find(x=>x[0]===id)?.[1]||id)+'</span><div class="kitchen-actions">'+(i?'<button type="button" data-action="shopping-store-up" aria-label="'+e(t('Nach oben','Move Up'))+'" data-id="'+e(id)+'">↑</button>':'')+(i<active.order.length-1?'<button type="button" data-action="shopping-store-down" aria-label="'+e(t('Nach unten','Move Down'))+'" data-id="'+e(id)+'">↓</button>':'')+'</div></div>').join('')+'<h4>'+e(t('Erinnerung bei Ankunft','Arrival Reminder'))+'</h4><p>'+e(active.enabled?t('Aktiv','Enabled')+' · '+active.zone:t('Nicht aktiv','Not enabled'))+'</p><button type="button" data-action="shopping-store-zone">'+e(t('Zone und Empfänger einstellen','Configure Zone and Recipient'))+'</button>':'')+storePictures(p,t)+'</div>'
}
function storePictures(p,t){
 const stores=householdStores(p,marketChoices(p));
 return '<div class="store-pictures"><h4>'+e(t('Eigene Bilder','Your Own Pictures'))+'</h4><p>'+e(t('Alltagshub zeigt für jeden Laden ein Schild mit dem Namen. Lieber ein eigenes Bild? Tippe auf den Laden.','Alltagshub shows a badge with the name for every store. Prefer your own picture? Tap the store.'))+'</p><div class="store-sheet-grid">'+stores.map(name=>'<button type="button" class="store-choice" data-action="shopping-store-picture" data-id="'+e(name)+'">'+storeBadgeHTML(name,p)+'<span data-no-i18n>'+e(name)+'</span></button>').join('')+'</div><button type="button" data-action="shopping-store-picture-other">'+e(t('Anderer Laden','Another Store'))+'</button></div>'
}
export function shoppingStoreInput(p,el){if(el.dataset?.storeManageSelect!==undefined){if(storeManagementAllowed(p)){managedStores.set(p,{scope:p.platformClient?.requestScope?.(),id:el.value});p.render()}return true}if(el.dataset?.storeSelect===undefined)return false;const scope=p.platformClient?.requestScope?.(),old=storeSelections.get(p);storeSelections.set(p,{scope,ids:{...(old?.scope===scope?old.ids:{}),[p.kitchenListId()]:el.value}});p.render();return true}
export async function shoppingStoreAction(p,a,k,t){
 if(!a.startsWith('shopping-store-'))return false;
 if(a==='shopping-store-picture'){await storePictureDialog(p,k,t);return true}
 if(a==='shopping-store-order'){
  if(p.busy||p.activeDialog||!picturesAllowed(p)||p.hasActiveEditor?.()||p.shoppingDraft?.name?.trim())return true;
  const store=(p.data.shopping_stores||[]).find(x=>marketKey(x.name)===marketKey(k));if(store)managedStores.set(p,{scope:p.platformClient?.requestScope?.(),id:store.id});
  showSettingsGroup(p,'shopping');p.openSettings('edit-general');p.shadowRoot.querySelector('[data-settings-group="shopping"]')?.scrollIntoView({block:'nearest'});return true
 }
 if(p.busy||!storeManagementAllowed(p))return true;if(p.settingsDirty?.()){p.error=t('Speichere oder verwirf zuerst deine Einstellungen.','Save or discard your settings first.');p.render();return true}
 const scope=p.platformClient?.requestScope?.(),rev=p.data.revision,active=managedStore(p),valid=()=>scope===p.platformClient?.requestScope?.()&&rev===p.data.revision&&storeManagementAllowed(p)&&!p.settingsDirty?.();
 if(a==='shopping-store-add'||a==='shopping-store-rename'){const name=await p.askDialog(t('Name des Supermarkts','Supermarket name'),{title:a.endsWith('rename')?t('Supermarkt umbenennen','Rename Supermarket'):t('Supermarkt anlegen','Add Supermarket'),input:true,inputLabel:t('Name','Name'),value:active?.name&&a.endsWith('rename')?active.name:'',label:t('Speichern','Save')});if(name&&valid())await p.kitchenWrite(a.endsWith('add')?'store_add':'store_edit',{...(a.endsWith('rename')?active:{order:p.shoppingCategories().map(x=>x[0])}),name});return true}
 if(a==='shopping-store-picture-other'){const all=marketChoices(p),used=householdStores(p,all),name=await chooseStore(p,{title:t('Für welchen Laden?','For Which Store?'),current:null,used:[],all:all.filter(n=>!used.some(u=>marketKey(u)===marketKey(n))),none:'',labels:{close:t('Schließen','Close'),used:'',more:t('Weitere Supermärkte','More Supermarkets')}});if(name&&valid())await storePictureDialog(p,name,t);return true}
 if(!active)return true;
 if(a==='shopping-store-delete'){if(await p.confirmDialog(t('Supermarktprofil löschen?','Delete supermarket profile?'))&&valid())await p.kitchenWrite('store_delete',{id:active.id,confirmation:'DELETE'});return true}
 if(a==='shopping-store-up'||a==='shopping-store-down'){const order=[...active.order],i=order.indexOf(k),j=i+(a.endsWith('up')?-1:1);if(i>=0&&j>=0&&j<order.length){[order[i],order[j]]=[order[j],order[i]];await p.kitchenWrite('store_edit',{...active,order})}return true}
 if(a==='shopping-store-zone'){
 const zone=await p.askDialog(t('HA-Zonen-Entity (z. B. zone.supermarkt). Leer lassen zum Deaktivieren.','HA zone entity (e.g. zone.supermarket). Leave blank to disable.'),{title:t('Ankunftserinnerung','Arrival Reminder'),input:true,inputLabel:t('HA-Zone','HA zone'),value:active.zone||'',label:t('Weiter','Continue')});if(zone===null||zone===undefined||!valid())return true;
 if(!zone.trim()){await p.kitchenWrite('store_edit',{...active,enabled:false,zone:''});return true}
 const people=(p.data.people||[]).filter(x=>x.entity?.startsWith('person.'));const name=await p.askDialog(t('Name der Person mit aktivierten mobilen Erinnerungen: ','Name of person with mobile reminders enabled: ')+people.map(x=>x.name).join(', '),{title:t('Empfänger auswählen','Choose Recipient'),input:true,inputLabel:t('Name','Name'),value:people.find(x=>x.id===active.person)?.name||'',label:t('Weiter','Continue')});const matches=people.filter(x=>x.name===name);if(matches.length!==1||!valid()){if(name)p.error=t('Empfänger nicht eindeutig.','Recipient not unique.');p.render();return true}
 const list=await p.askDialog(t('Für welche Einkaufsliste gilt die Ankunftserinnerung?','Which shopping list should trigger the arrival reminder?'),{title:t('Einkaufsliste auswählen','Choose Shopping List'),choices:[['__default__',t('Standardliste','Default List')],...(p.data.shopping_lists||[]).map(x=>[x.id,x.name])]});if(list===null||list===undefined||!valid())return true;const list_id=list==='__default__'?'':list;if(list_id&&!(p.data.shopping_lists||[]).some(x=>x.id===list_id))return true;
 if(await p.confirmDialog(t('Bei Betreten der Zone einmal täglich an offene Artikel dieser Liste erinnern?','Remind about open items on this list once daily on entering the zone?'))&&valid())await p.kitchenWrite('store_edit',{...active,zone:zone.trim(),person:matches[0].id,list_id,enabled:true});return true
 }return true
}
