// Optional structured recipe editor, compatible with the legacy text representation.
const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const split=v=>String(v||'').split(',').map(x=>x.trim()).filter(Boolean);
const textField=(label,attr,value,extra='')=>'<label>'+e(label)+'<input '+attr+' value="'+e(value)+'" '+extra+'></label>';
const blank=()=>({name:'',quantity:'',unit:'',group:'',note:'',alternative:'',steps:[],optional:false,pantry_staple:false});
const units={g:['g',1],kg:['g',1000],ml:['ml',1],l:['ml',1000],piece:['piece',1],pieces:['piece',1],'stück':['piece',1],stk:['piece',1],'stk.':['piece',1]};
const nutrients=[['calories_kcal','Energie (kcal)','Energy (kcal)'],['protein_g','Eiweiß (g)','Protein (g)'],['carbohydrate_g','Kohlenhydrate (g)','Carbohydrates (g)'],['fat_g','Fett (g)','Fat (g)'],['fiber_g','Ballaststoffe (g)','Fibre (g)'],['sugar_g','Zucker (g)','Sugar (g)'],['salt_g','Salz (g)','Salt (g)']];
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
export function recipeMetadataFields(d,t){
 const list=(key,de,en)=>textField(t(de,en),'data-kitchen-meta="'+key+'"',(d[key]||[]).join(', '),'maxlength="3100"');
 const rating='<label>'+e(t('Bewertung (Haushalt)','Household rating'))+'<select data-kitchen-meta="rating">'+Array.from({length:6},(_,i)=>'<option value="'+i+'" '+(Number(d.rating||0)===i?'selected':'')+'>'+(i?i+' / 5':e(t('Unbewertet','Unrated')))+'</option>').join('')+'</select></label>';
 const nutrition=nutrients.map(([k,de,en])=>textField(t(de,en),'data-kitchen-nutrient="'+k+'"',d.nutrition_values?.[k]||'','inputmode="decimal" maxlength="20"')).join('');
 return '<details class="kitchen-recipe-metadata"><summary>'+e(t('Kochbücher, Tags und Bewertung','Cookbooks, tags and rating'))+'</summary><div class="fields">'+list('tags','Tags (Komma)','Tags (comma)')+list('cookbooks','Kochbücher (Komma)','Cookbooks (comma)')+list('tools','Küchengeräte (Komma)','Kitchen tools (comma)')+rating+'<label class="checkline"><input type="checkbox" data-kitchen-meta="wantToCook" '+(d.wantToCook?'checked':'')+'> '+e(t('Möchte ich kochen','Want to cook'))+'</label>'+textField(t('Gekocht am (JJJJ-MM-TT, Komma)','Cooked on (YYYY-MM-DD, comma)'),'data-kitchen-meta="cooked_dates"',(d.cooked_dates||[]).join(', '),'maxlength="4500"')+'</div><h3>'+e(t('Nährwerte je Originalportion (optional)','Nutrition per original serving (optional)'))+'</h3><div class="fields">'+nutrition+'</div></details>';
}
export function recipeIngredientEditor(d,t){
 if(!hasStructured(d))return '<label>'+e(t('Zutaten (eine pro Zeile)','Ingredients (one per line)'))+'<textarea data-recipe-field="ingredients" rows="5">'+e(d.ingredients)+'</textarea></label><button type="button" data-action="recipe-structure-enable">'+e(t('Zutaten strukturieren','Structure ingredients'))+'</button>';
 const rows=d.ingredient_rows.map((r,i)=>{
  const attr=k=>'data-kitchen-row="'+i+'" data-kitchen-ingredient="'+k+'"';
  const field=(k,de,en,extra='')=>textField(t(de,en),attr(k),r[k],extra);
  const flag=(k,de,en)=>'<label class="checkline"><input type="checkbox" '+attr(k)+' '+(r[k]?'checked':'')+'> '+e(t(de,en))+'</label>';
  return '<div class="kitchen-ingredient-editor"><div class="head"><strong>'+e(t('Zutat','Ingredient'))+' '+(i+1)+'</strong><button type="button" data-action="recipe-structure-remove" data-id="'+i+'" aria-label="'+e(t('Zutat entfernen','Remove ingredient'))+' '+(i+1)+'">'+e(t('Entfernen','Remove'))+'</button></div><div class="fields">'+field('name','Lebensmittel','Food','maxlength="120"')+field('quantity','Menge','Quantity','inputmode="decimal" maxlength="20"')+field('unit','Einheit','Unit','maxlength="30" list="kitchen-ingredient-units"')+'</div><details><summary>'+e(t('Gruppe, Kochschritte und Optionen','Group, steps and options'))+'</summary><div class="fields">'+field('group','Gruppe (z. B. Teig)','Group (e.g. dough)','maxlength="100"')+field('note','Hinweis','Note','maxlength="300"')+field('alternative','Alternative','Alternative','maxlength="120"')+textField(t('Kochschritte (Nummern, Komma)','Cooking steps (numbers, comma)'),attr('_steps'),r._steps??(r.steps||[]).join(', '),'maxlength="150"')+flag('optional','Optional','Optional')+flag('pantry_staple','Grundvorrat (nicht automatisch einkaufen)','Staple (skip automatic shopping)')+'</div></details></div>';
 }).join('');
 return '<div class="kitchen-structured-editor"><div class="head"><h3>'+e(t('Strukturierte Zutaten','Structured ingredients'))+'</h3><button type="button" data-action="recipe-structure-disable">'+e(t('Textmodus','Text mode'))+'</button></div><small>'+e(t('Mengen ohne Tausendertrennzeichen. Nur eindeutige Einheiten werden mit Vorräten verrechnet.','Enter amounts without grouping separators. Only unambiguous units are matched to stock.'))+'</small><datalist id="kitchen-ingredient-units">'+['g','kg','ml','l','piece','Stück','EL','TL','pack'].map(x=>'<option value="'+e(x)+'"></option>').join('')+'</datalist>'+rows+'<button type="button" data-action="recipe-structure-add">'+e(t('+ Zutat','+ Ingredient'))+'</button></div>';
}
export function kitchenDraftInput(panel,el){
 if(!panel.recipeEditing||panel.busy)return false;
 const d=panel.recipeDraft,k=el.dataset?.kitchenMeta,n=el.dataset?.kitchenNutrient,rowKey=el.dataset?.kitchenIngredient;
 if(['tags','cookbooks','tools','cooked_dates','rating','wantToCook'].includes(k)){d[k]=k==='rating'?Number(el.value):k==='wantToCook'?el.checked:split(el.value);return true}
 if(nutrients.some(x=>x[0]===n)){d.nutrition_values={...(d.nutrition_values||{}),[n]:el.value};return true}
 if(['name','quantity','unit','group','note','alternative','_steps','optional','pantry_staple'].includes(rowKey)){const r=d.ingredient_rows?.[Number(el.dataset.kitchenRow)];if(r)r[rowKey]=el.type==='checkbox'?el.checked:el.value;return true}
 return false;
}
export async function kitchenDraftAction(panel,action,id,t){
 if(!['recipe-structure-enable','recipe-structure-disable','recipe-structure-add','recipe-structure-remove'].includes(action))return false;
 if(!panel.recipeEditing||panel.busy)return true;
 const d=panel.recipeDraft;
 try{
  if(action==='recipe-structure-enable'){const rows=legacyIngredientRows(d.ingredients);d.ingredient_rows=rows.length?rows:[blank()]}
  else if(action==='recipe-structure-disable'){if(!await panel.confirmDialog(t('Textmodus verwenden? Zuordnungen und strukturierte Felder werden als Text übernommen.','Use text mode? Structured fields will be flattened to text.')))return true;d.ingredients=projection(d.ingredient_rows||[]);d.ingredient_rows=[]}
  else if(action==='recipe-structure-add'){if(d.ingredient_rows.length>=200)throw Error(t('Maximal 200 Zutaten.','Maximum 200 ingredients.'));d.ingredient_rows.push(blank())}
  else {const i=Number(id);if(Number.isInteger(i)&&i>=0&&i<d.ingredient_rows.length){d.ingredient_rows.splice(i,1);if(!d.ingredient_rows.length)d.ingredient_rows.push(blank())}}
  panel.error='';
 }catch(err){panel.error=err.message||String(err)}
 panel.render();return true;
}
export function prepareKitchenDraft(d){
 const result={...d};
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
const display=(row,base,target,locale)=>{const amount=scaled(row,base,target);return lineText(row,amount===null?'':amount.toLocaleString(locale==='de'?'de-DE':'en-GB',{maximumFractionDigits:6,useGrouping:false}))};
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
 return '<div class="info-panel kitchen-step-ingredients"><strong>'+e(t('Zutaten für diesen Schritt','Ingredients for this step'))+'</strong><ul>'+rows.map(x=>'<li>'+e(display(x,base,target,locale))+(x.note?' · '+e(x.note):'')+'</li>').join('')+'</ul></div>';
}
export function structuredShopping(panel,r){
 const base=panel.recipePortionBase(r),target=panel.recipeServings||base,norm=s=>String(s||'').toLocaleLowerCase('de').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9ß]+/g,' ').trim(),stock=new Map();
 for(const p of panel.data.pantry||[]){const unit=units[String(p.unit||'').toLowerCase()];if(unit&&Number(p.quantity)>0){const k=norm(p.name)+'|'+unit[0];stock.set(k,(stock.get(k)||0)+Number(p.quantity)*unit[1])}}
 let skipped=0;const rows=[];
 for(const [i,row] of r.ingredient_rows.entries()){
  if(panel.recipeChecked.includes(i)||row.optional||row.pantry_staple)continue;
  const amount=scaled(row,base,target),u=units[String(row.unit||'').toLowerCase()];
  let required=amount;
  if(u&&amount!==null){const key=norm(row.name)+'|'+u[0],available=stock.get(key)||0,used=Math.min(available,amount*u[1]);stock.set(key,available-used);required=(amount*u[1]-used)/u[1];if(required<1e-10){skipped++;continue}}
  const qty=required===null?'':String(Math.ceil(required*1000000)/1000000)+(row.unit?' '+row.unit:'');
  rows.push({name:row.name,quantity:qty,category:'other',note:r.title+(row.note?' · '+row.note:'')});
 }
 panel.recipeStockSkipped=skipped;return rows;
}
export function recipeDetailMetadata(r,t){
 const parts=[['tags','Tags','Tags'],['cookbooks','Kochbücher','Cookbooks'],['tools','Küchengeräte','Kitchen tools']].filter(([k])=>r[k]?.length).map(([k,de,en])=>'<p><strong>'+e(t(de,en))+':</strong> '+e(r[k].join(' · '))+'</p>');
 if(r.rating)parts.push('<p><strong>'+e(t('Haushaltsbewertung','Household rating'))+':</strong> '+r.rating+' / 5 ★</p>');
 if(r.wantToCook)parts.push('<p>'+e(t('Möchte ich kochen','Want to cook'))+'</p>');
 if(r.cooked_dates?.length)parts.push('<p><strong>'+e(t('Zuletzt gekocht','Last cooked'))+':</strong> '+e(r.cooked_dates[0].split('-').reverse().join('.'))+' · '+r.cooked_dates.length+' '+e(t('Kochtage','cooking days'))+'</p>');
 const vals=nutrients.filter(([k])=>r.nutrition_values?.[k]!==undefined);
 if(vals.length)parts.push('<h3>'+e(t('Nährwerte je Originalportion','Nutrition per original serving'))+'</h3><dl>'+vals.map(([k,de,en])=>'<dt>'+e(t(de,en))+'</dt><dd>'+e(r.nutrition_values[k])+'</dd>').join('')+'</dl>');
 return parts.length?'<section class="kitchen-recipe-metadata-view">'+parts.join('')+'</section>':'';
}
const opt=(values,selected)=>values.map(([k,n])=>'<option value="'+e(k)+'" '+(String(selected??'')===String(k)?'selected':'')+'>'+e(n)+'</option>').join('');
const select=(key,label,values,selected)=>'<label>'+e(label)+'<select data-kitchen-filter="'+key+'">'+opt(values,selected)+'</select></label>';
export function recipeFilterMarkup(panel,t){
 const f=panel.kitchenRecipeFilters||{},facets=panel.kitchenRecipeFacets||{};
 const labels=(key,label)=>select(key,label,[['',t('Alle','All')],...(facets[key+'s']||[]).map(x=>[x,x])],f[key]);
 return '<details class="kitchen-recipe-filters" '+(Object.keys(f).length?'open':'')+'><summary>'+e(t('Weitere Filter & Kochbücher','More filters & cookbooks'))+'</summary><div class="fields">'+labels('tag',t('Tag','Tag'))+labels('cookbook',t('Kochbuch','Cookbook'))+select('min_rating',t('Bewertung ab','Minimum rating'),[['',t('Alle','All')],...Array.from({length:5},(_,i)=>[String(i+1),(i+1)+' ★'])],f.min_rating)+select('max_minutes',t('Maximale Gesamtzeit','Maximum total time'),[['',t('Alle','All')],...['15','30','45','60','90'].map(x=>[x,x+' min'])],f.max_minutes)+select('sort',t('Sortierung','Sort'),[['',t('Name','Name')],['rating',t('Bewertung','Rating')],['time',t('Kochzeit','Cooking time')],['recent',t('Zuletzt gekocht','Recently cooked')]],f.sort)+select('want_to_cook',t('Merkliste','Want to cook'),[['',t('Alle','All')],['true',t('Möchte ich kochen','Want to cook')]],f.want_to_cook)+'</div><button type="button" data-action="recipe-reset">'+e(t('Filter zurücksetzen','Reset filters'))+'</button></details>';
}
export function setKitchenFilter(panel,el){
 const k=el.dataset?.kitchenFilter;
 if(!['tag','cookbook','min_rating','max_minutes','sort','want_to_cook'].includes(k))return false;
 const f={...(panel.kitchenRecipeFilters||{})};
 if(!el.value)delete f[k];else f[k]=['min_rating','max_minutes'].includes(k)?Number(el.value):k==='want_to_cook'?el.value==='true':el.value;
 panel.kitchenRecipeFilters=f;return true;
}
export function refreshKitchenFacets(panel,result,t){
 panel.kitchenRecipeFacets={tags:Array.isArray(result.tags)?result.tags:[],cookbooks:Array.isArray(result.cookbooks)?result.cookbooks:[]};
 for(const k of ['tag','cookbook']){
  const el=panel.shadowRoot.querySelector('[data-kitchen-filter="'+k+'"]');if(!el)continue;
  const value=panel.kitchenRecipeFilters?.[k]||'';
  const labels=[...new Set([...(panel.kitchenRecipeFacets[k+'s']||[]),...(value?[value]:[])])];
  el.innerHTML=opt([['',t('Alle','All')],...labels.map(x=>[x,x])],value);
 }
}

export function weeklyRuleMarkup(options,t){
 const r=options?.rules||{},days=r.weekdays||{};
 const labels=[['Montag','Monday'],['Dienstag','Tuesday'],['Mittwoch','Wednesday'],['Donnerstag','Thursday'],['Freitag','Friday'],['Samstag','Saturday'],['Sonntag','Sunday']];
 const number=(label,k,value,min,max)=>textField(label,'type="number" min="'+min+'" max="'+max+'" step="1" data-weekly-rule="'+k+'"',value);
 return '<details class="kitchen-week-rules"><summary>'+e(t('Planungsregeln','Planning rules'))+'</summary><div class="fields">'+number(t('Max. Kochzeit (Min., 0 = egal)','Max cooking time (min, 0 = any)'),'max_minutes',r.max_minutes||0,0,1440)+number(t('Max. Wiederholungen pro Woche','Max repeats per week'),'max_repeats',r.max_repeats||1,1,7)+number(t('Kürzlich gekocht vermeiden (Tage)','Avoid recently cooked (days)'),'avoid_recent_days',r.avoid_recent_days||0,0,30)+'</div><small>'+e(t('Urlaubstage bleiben frei. Tagesregeln überschreiben die allgemeine Zeitgrenze.','Vacation days stay free. Weekday rules override the general time limit.'))+'</small>'+labels.map(([de,en],i)=>'<details><summary>'+e(t(de,en))+'</summary><div class="fields">'+textField(t('Max. Minuten (0 = Standard)','Max minutes (0 = default)'),'type="number" min="0" max="1440" step="1" data-weekly-day-rule="max_minutes" data-weekly-rule-day="'+i+'"',days[i]?.max_minutes||0)+textField(t('Erforderlicher Tag (optional)','Required tag (optional)'),'data-weekly-day-rule="tag" data-weekly-rule-day="'+i+'" maxlength="100"',days[i]?.tag||'')+'</div></details>').join('')+'</details>';
}
export function readWeeklyRules(root){
 const r={weekdays:{}};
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
