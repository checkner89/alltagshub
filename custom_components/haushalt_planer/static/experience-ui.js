import {PREMIUM_VISUAL_CSS} from './premium-design.js?v=0.38.10';
// Shared experience helpers. No independent household writes or private-data persistence.
const states=new WeakMap(),pictureReads=new WeakMap();
export function coalescedRead(owner,key,read){
 let pending=pictureReads.get(owner);if(!pending){pending=new Map();pictureReads.set(owner,pending)}
 if(pending.has(key))return pending.get(key);
 const promise=Promise.resolve().then(read).finally(()=>{if(pending.get(key)===promise)pending.delete(key)});
 pending.set(key,promise);return promise;
}
function record(p){const scope=JSON.stringify([p.hass?.user?.id,p.accessEpoch]);let r=states.get(p);if(!r||r.scope!==scope){if(r)clearInterval(r.timer);r={scope,deadline:0,recipe:'',minutes:5,timer:null,finished:false,offline:false};states.set(p,r)}return r}
function el(p,tag,txt){const n=p.ownerDocument.createElement(tag);if(txt!==undefined)n.textContent=txt;return n}
function btn(p,txt,fn,cls=''){const b=el(p,'button',txt);b.type='button';b.className=cls;b.addEventListener('click',e=>{e.stopPropagation();fn(e)});return b}
function permitted(p){return !!(p.isConnected&&p.hass?.user?.id&&p.data?.access&&!p.data.access.restricted&&!p.demoActive&&!p.accessGate&&!p.accessAdmin&&!p.accessPersonal&&!p.platformPanel&&!p.wizard)}
function go(p,key){const target=p.shadowRoot.querySelector('nav [data-action="'+key+'"]');if(target&&!p.busy&&!p.activeDialog)target.click()}
export function todaySummary(data){const person=(data.people||[]).find(x=>x.id===data.self_person);const tasks=new Map();for(const r of [...(data.rows||[]),...(data.overdue||[])])if(r.id&&!r.skipped&&r.date<=data.today&&(!person||r.person===person.id))tasks.set(r.id,r);const all=[...tasks.values()],today=all.filter(x=>x.date===data.today),due=all.filter(x=>!x.done).sort((a,b)=>a.date.localeCompare(b.date)||String(a.name).localeCompare(String(b.name)));return {person:person?.name||'',open:today.filter(x=>!x.done).length,done:today.filter(x=>x.done).length,overdue:due.filter(x=>x.date<data.today).length,next:due.slice(0,3)}}

// Deterministic, read-only household suggestions. Never query private profiles or AI.
export function householdSuggestions(data,available){
 if(!data||data.access?.restricted)return [];
 const prefs=data.preferences||{},can=k=>available.has(k),items=[],summary=todaySummary(data);
 const add=(key,target,count)=>{if(count>0&&can(target))items.push({key,target,count})};
 add('overdue',summary.person?'my-tasks':'week',summary.overdue);
 if(prefs.maintenance_enabled!==false)add('maintenance','maintenance',(data.maintenance||[]).filter(x=>x.status==='overdue').length);
 if(prefs.pantry_enabled!==false){
  const pantry=data.pantry||[],today=String(data.today||'');
  add('low','pantry',pantry.filter(x=>typeof x.quantity==='number'&&Number.isFinite(x.quantity)&&x.quantity<(x.warning??x.minimum)).length);
  if(/^\d{4}-\d{2}-\d{2}$/.test(today)){
   const end=new Date(today+'T12:00:00Z');if(Number.isFinite(end.getTime())){end.setUTCDate(end.getUTCDate()+7);const cutoff=end.toISOString().slice(0,10);add('expiry','pantry',pantry.filter(x=>typeof x.expiry==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x.expiry)&&x.expiry<=cutoff).length)}
  }
 }
 if(prefs.meals_enabled!==false&&data.today_meals&&Array.isArray(data.today_meals.items)&&data.today_meals.items.length===0&&can('meals'))items.push({key:'meal',target:'meals',count:0});
 if(prefs.shopping_enabled!==false)add('shopping','shopping',(data.shopping||[]).filter(x=>!x.done).length);
 return items.slice(0,6);
}
export function prioritizedSuggestions(data,available){
 // The dashboard already shows the shopping list and overdue-task count.
 // The next action list should not repeat these, and never overwhelm the user.
 return householdSuggestions(data,available).filter(x=>x.key!=='shopping'&&x.key!=='overdue').slice(0,3);
}
function intelligentToday(p,t,section,available){
 const suggestions=prioritizedSuggestions(p.data,new Set(available.keys()));if(!suggestions.length)return;
 const box=el(p,'div');box.className='intelligent-today';box.append(el(p,'h3',t('Gut zu wissen','Good to know')));
 const titles={overdue:t('Überfällige Aufgaben','Overdue tasks'),maintenance:t('Überfällige Wartung','Overdue maintenance'),low:t('Niedrige Vorräte','Low stock'),expiry:t('Datumsangaben prüfen','Check date labels'),meal:t('Heute ist noch keine Mahlzeit geplant','No meal planned today'),shopping:t('Offene Einkaufsartikel','Open shopping items')};
 for(const item of suggestions){
  const row=el(p,'div');row.className='intelligent-row';row.dataset.suggestion=item.key;const title=el(p,'strong',titles[item.key]+(item.count?' · '+item.count:''));row.append(title);
  const captions={overdue:t('Aufgaben prüfen','Review tasks'),maintenance:t('Wartung prüfen','Review maintenance'),low:t('Vorräte prüfen','Check stock'),expiry:t('Daten prüfen','Check dates'),meal:t('Essen planen','Plan a meal'),shopping:t('Liste öffnen','Open list')};const action=btn(p,captions[item.key],()=>{
   if(!permitted(p)||p.tab!=='dashboard'||p.busy||p.activeDialog||p.hasActiveEditor?.()||!p.navigationGroups().flatMap(g=>g[3]).some(([key])=>key===item.target))return;
   if(item.key==='low'||item.key==='expiry'){p.pantryFilter=item.key;p.pantryQuery=''}
   if(item.key==='meal'){p.mealWeek=p.data.week;p.ingredientReport=null}
   go(p,item.target)
  });action.dataset.intelligentAction=item.key;action.setAttribute('aria-label',titles[item.key]+' – '+captions[item.key]);action.disabled=p.busy;row.append(action);box.append(row)
 }
 section.append(box);
}

export function mealPreviewIds(rows){return [...new Set((rows||[]).filter(x=>x.recipe_available&&typeof x.recipe_id==='string'&&x.recipe_id).map(x=>x.recipe_id))].slice(0,16)}
export function ingredientSummary(report){if(!report||!['missing','manual','matched'].every(k=>Number.isInteger(report[k])&&report[k]>=0))return null;return {missing:report.missing,manual:report.manual,matched:report.matched}}
function mealPicture(p){const box=el(p,'div');box.className='today-meal-picture';box.setAttribute('aria-hidden','true');box.append(el(p,'span','🍽'));return box}
function showMealPicture(p,box,image){const url=p.recipeImage(image);if(!/^data:image\/(jpeg|png);base64,/.test(url))return;const img=el(p,'img');img.alt='';img.decoding='async';img.addEventListener('load',()=>{if(box.isConnected)box.replaceChildren(img)},{once:true});img.src=url}
function previewMeals(p,rows,tab,apply){
 const ids=mealPreviewIds(rows);if(!ids.length||!permitted(p))return;
 const rec=record(p),revision=p.data.revision,epoch=p.accessEpoch,user=p.hass.user.id,key=JSON.stringify([revision,ids]);
 const valid=()=>permitted(p)&&p.tab===tab&&p.accessEpoch===epoch&&p.hass.user.id===user&&p.data.revision===revision&&p.data.preferences?.recipes_enabled!==false;
 if(rec.mealPreviews?.key===key&&Date.now()-rec.mealPreviews.at<120000){queueMicrotask(()=>{if(valid())apply(rec.mealPreviews.items)});return}
 coalescedRead(p,JSON.stringify(['meal-previews',user,epoch,key]),()=>p.request('recipe_read',{action:'meal_cards',ids})).then(result=>{
  if(!valid()||!Array.isArray(result?.items))return;
  const items=new Map(result.items.filter(x=>ids.includes(x.id)).map(x=>[x.id,x]));rec.mealPreviews={key,at:Date.now(),items};apply(items)
 }).catch(()=>{});
}
function mealDashboard(p,t,grid,data,available){
 const meals=el(p,'div');meals.className='experience-agenda experience-today-meals';
 const h=el(p,'div');h.className='head';h.append(el(p,'h3',t('Heute auf dem Speiseplan','On today’s menu')),btn(p,t('Essensplan','Meal plan'),()=>go(p,'meals')));meals.append(h);
 const items=data.today_meals.items,canRecipe=available.has('recipes'),cards=[];
 for(const item of items.slice(0,4)){
  const row=el(p,'article');row.className='today-meal-card'+(items.length===1?' today-meal-featured':'');
  const picture=mealPicture(p),copy=el(p,'div');copy.className='today-meal-copy';copy.append(el(p,'small',p.mealSlots?.().find(x=>x[0]===item.slot)?.[1]||''),el(p,'strong',String(item.title||'')));
  const portions=item.servings?(p.portionLabel?.(item.servings)||String(item.servings))+' '+t('Portionen','servings'):'',meta=el(p,'small',portions);copy.append(meta);row.append(picture,copy);meals.append(row);cards.push({item,row,picture,meta,portions});
  if(canRecipe&&item.recipe_available&&item.recipe_id){
   const actions=el(p,'div');actions.className='today-meal-actions';
   const open=async cook=>{if(!permitted(p)||p.tab!=='dashboard'||p.busy||p.activeDialog||p.hasActiveEditor?.()||!p.navigationGroups().flatMap(g=>g[3]).some(([key])=>key==='recipes'))return;
    const user=p.hass.user.id,epoch=p.accessEpoch;p.tab='recipes';await p.recipeOpen(item.recipe_id,item.servings,item.base_servings||0);
    if(cook&&permitted(p)&&p.accessEpoch===epoch&&p.hass.user.id===user&&p.tab==='recipes'&&!p.busy&&p.recipeCurrent()?.id===item.recipe_id&&p.recipeCookSteps().length)await p.recipeClick('recipe-cook-start',item.recipe_id)
   };
   actions.append(btn(p,t('Rezept ansehen','View recipe'),()=>open(false)),btn(p,t('Kochen starten','Start cooking'),()=>open(true)));copy.append(actions)
  }
 }
 if((data.today_meals.total||items.length)>4)meals.append(el(p,'small',t('Weitere Mahlzeiten im Essensplan.','More meals in the meal plan.')));
 if(canRecipe)previewMeals(p,items.slice(0,4),'dashboard',previews=>{for(const {item,row,picture,meta,portions} of cards){const v=previews.get(item.recipe_id);if(!v||!row.isConnected)continue;meta.textContent=[v.time,portions].filter(Boolean).join(' · ');if(v.image)showMealPicture(p,picture,v.image)}});
 if(canRecipe&&p.ingredientEnabled?.()){
  const info=el(p,'small');info.className='today-ingredient-summary';info.setAttribute('role','status');
  const check=btn(p,t('Zutaten der Woche prüfen','Check weekly ingredients'),()=>{if(!permitted(p)||p.tab!=='dashboard'||p.busy||p.activeDialog||p.hasActiveEditor?.())return;p.mealWeek=p.data.week;p.ingredientReport=null;go(p,'meals')});check.className='today-meal-ingredient';meals.append(info,check);
  const rec=record(p),epoch=p.accessEpoch,user=p.hass.user.id,revision=data.revision,key=JSON.stringify([data.today,revision]);
  const valid=()=>permitted(p)&&p.tab==='dashboard'&&p.accessEpoch===epoch&&p.hass.user.id===user&&p.data.revision===revision&&p.data.today===data.today&&p.ingredientEnabled?.();
  const apply=result=>{if(!valid()||!info.isConnected||!result)return;const labels=[];if(result.missing)labels.push(result.missing+' '+t('Zutaten fehlen','ingredients missing'));else if(result.matched&&!result.manual)labels.push(t('Berechenbare Zutaten vorhanden','Matched ingredients available'));if(result.manual)labels.push(t('Weitere Angaben prüfen','Check other entries'));info.textContent=labels.join(' · ')};
  if(rec.todayIngredients?.key===key)queueMicrotask(()=>apply(rec.todayIngredients.result));else coalescedRead(p,JSON.stringify(['today-ingredients',user,epoch,key]),()=>p.request('meal_read',{action:'today_ingredients',week:data.week})).then(raw=>{if(!valid())return;const result=ingredientSummary(raw);if(result){rec.todayIngredients={key,result};apply(result)}}).catch(()=>{});
 }
 grid.append(meals)
}
function visualWeekMeals(p,main){
 if(p.tab!=='meals'||p.data.preferences?.recipes_enabled===false||p.mealDraft)return;
 const cards=[];for(const entry of main.querySelectorAll('.meal-entry')){
  const id=entry.querySelector('[data-action="meal-open-recipe"]')?.dataset.id,meal=(p.mealRows||[]).find(x=>x.id===id);
  if(!meal?.recipe_id||!meal.recipe_available)continue;const picture=mealPicture(p);picture.classList.add('week-meal-picture');entry.prepend(picture);cards.push({meal,picture})
 }
 previewMeals(p,cards.map(x=>x.meal),'meals',items=>{for(const {meal,picture} of cards){const v=items.get(meal.recipe_id);if(v?.image&&picture.isConnected)showMealPicture(p,picture,v.image)}});
}

function refineOverview(p,t,main){
 const style=el(p,'style');
 style.textContent=`
 main .dashboard-hero .eyebrow{display:none}
 main .experience-today :is(small,p,button){font-size:max(.94rem,14px);line-height:1.45}
 main details.experience-disclosure>summary{min-height:44px;overflow-wrap:anywhere}
 main :is(button,summary,a,input,select,textarea):focus-visible{outline:3px solid Highlight;outline-offset:-3px;scroll-margin-block:100px}
 @media(pointer:coarse){main :is(button,summary){min-height:44px} main :is(input,select,textarea){font-size:max(16px,1rem)}}
 @media(prefers-reduced-motion:reduce){main *,main *::before,main *::after{animation-duration:.01ms!important;transition:none!important;scroll-behavior:auto!important}}
 `;
 main.append(style);
 for(const button of main.querySelectorAll('button[data-action="meal-add"][data-id]')){
  const day=button.parentElement.querySelector('h2')?.textContent;
  if(day)button.setAttribute('aria-label',t('Mahlzeit hinzufügen','Add meal')+' · '+day);
 }
 const progress=main.querySelector('.family-progress');
 const today=main.querySelector('.experience-today');
 if(progress && (today||p.tab==='family')){
  if(today)today.after(progress);
  else main.append(progress);
  const heading=progress.querySelector('h2');
  disclosure(p,'progress-'+p.tab,heading.textContent,[progress]);
  heading.hidden=true;
 }
 const cards=main.querySelector('.dashboard-grid');
 if(!cards||cards.hidden)return;
 for(const card of cards.querySelectorAll('.dashboard-card')){
  const title=card.querySelector('h3')?.textContent;
  for(const button of card.querySelectorAll('button')){
   if(title&&button.textContent.trim().startsWith(t('Öffnen','Open')))
    button.setAttribute('aria-label',t('Öffnen','Open')+' · '+title);
  }
 }
 if(today&&!p.dashboardDraft)disclosure(p,'dashboard-overview',t('Haushalt im Überblick','Household overview'),[cards],!!cards.querySelector('.dashboard-warning'));
}
function familyProgressUI(p,t,main){
 const focus=p.data?.family_focus;if(!focus||p.dashboardDraft||!['dashboard','family'].includes(p.tab)||p.privateDraft||p.privatePending||!permitted(p))return;
 const personal=focus.personal,goals=Array.isArray(focus.goals)?focus.goals:[];if(!personal&&!goals.length)return;
 const section=el(p,'section');section.className='family-progress';section.append(el(p,'h2',t('Meine Woche & gemeinsame Ziele','My week & shared goals')));
 const grid=el(p,'div');grid.className='family-progress-grid';
 const progress=(title,done,total)=>{const card=el(p,'div');card.className='family-progress-item';card.append(el(p,'h3',title),el(p,'strong',String(done)+' / '+String(total)));if(total>0){const bar=el(p,'progress');bar.max=total;bar.value=Math.min(total,done);bar.setAttribute('aria-label',title);card.append(bar)}return card};
 if(personal){const own=progress(t('Meine Aufgaben diese Woche','My tasks this week'),personal.done,personal.total);own.append(el(p,'small',String(personal.upcoming)+' '+t('kommende Aufgaben','upcoming tasks')),btn(p,t('Meine Aufgaben öffnen','Open my tasks'),()=>go(p,'my-tasks')));grid.append(own);
 if(Number.isInteger(personal.reward_points)){const points=el(p,'div');points.className='family-progress-item';points.append(el(p,'h3',t('Meine Belohnungspunkte','My reward points')),el(p,'strong',String(personal.reward_points)),btn(p,t('Belohnungen öffnen','Open rewards'),()=>go(p,'rewards')));grid.append(points)}}
 const labels={xp:t('Gemeinsame Punkte','Shared points'),tasks:t('Gemeinsame Aufgaben','Shared tasks'),team:t('Gemeinsame Beteiligung','Shared participation')};
 for(const goal of goals){if(labels[goal.id]&&goal.target>0)grid.append(progress(labels[goal.id],goal.current,goal.target))}
 section.append(grid);const intro=main.querySelector('.pageintro');if(intro)intro.after(section);else main.prepend(section);
}
// Designstudio presentation: only use the already permission-filtered model and existing navigation/write handlers.
const WORKSPACE_ICONS={
 dashboard:'M3 11 12 3l9 8v9h-6v-6H9v6H3z', 'my-tasks':'M9 5h11M9 12h11M9 19h11M3 5l1 1 2-2M3 12l1 1 2-2M3 19l1 1 2-2',
 week:'M4 5h16v16H4zM8 3v4m8-4v4M4 10h16',shopping:'M2 3h3l3 12h11l3-9H6m3 13h.01m9 0h.01',
 meals:'M7 3v8m-3-8v5a3 3 0 0 0 6 0V3m-3 8v10m11-18c-4 3-4 9 0 9h2V3m0 9v9',
 recipes:'M12 5C9 3 5 3 3 4v15c3-1 6-1 9 1 3-2 6-2 9-1V4c-2-1-6-1-9 1v15',
 catalog:'M3 3h18v18H3zM12 3v18M3 12h9',family:'M16 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2m6.5-10a4 4 0 1 0 0-8 4 4 0 0 0 0 8m7 4a4 4 0 0 1 4 4v2m-5-17a4 4 0 0 1 0 8',
 finance:'M19 5a8 8 0 1 0 0 14M3 10h11M3 14h10',rewards:'M3 8h18v5H3zm2 5v8h14v-8M12 8v13',
 settings:'M4 6h16M4 12h16M4 18h16M8 3v6m8 0v6m-7 0v6',plus:'M12 5v14M5 12h14',arrow:'m9 6 6 6-6 6',
 search:'M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14m5 12 6 6',pantry:'M3 6l9-3 9 3v12l-9 3-9-3zM3 6l9 4 9-4m-9 4v11',maintenance:'M4 20 20 4M4 14l6 6M14 4l6 6',
 bell:'M18 8a6 6 0 0 0-12 0c0 6-3 7-3 8h18c0-1-3-2-3-8m-8 12h4',sun:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2v3m0 14v3M2 12h3m14 0h3'
};
function workspaceSvg(p,key){const ns='http://www.w3.org/2000/svg',svg=p.ownerDocument.createElementNS(ns,'svg'),path=p.ownerDocument.createElementNS(ns,'path');for(const [a,v] of Object.entries({viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':'1.65','stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true',focusable:'false'}))svg.setAttribute(a,v);path.setAttribute('d',WORKSPACE_ICONS[key]||WORKSPACE_ICONS.catalog);svg.append(path);return svg}
function workspaceIcon(p,key){const span=el(p,'span');span.className='workspace-icon';span.append(workspaceSvg(p,key));return span}
function workspaceHead(p,key,title,subtitle,action){const head=el(p,'div'),copy=el(p,'div');head.className='workspace-card-heading';copy.append(el(p,'h3',title));if(subtitle)copy.append(el(p,'small',subtitle));head.append(workspaceIcon(p,key),copy);if(action)head.append(action);return head}
function workspaceArrow(p,label,callback){const b=btn(p,'',callback);b.setAttribute('aria-label',label);b.title=label;b.append(workspaceSvg(p,'arrow'));b.style.inlineSize='44px';b.style.padding='0';return b}
function workspaceSidebar(p,t,main,demo=false){
 const nav=main.querySelector('nav.group-nav');if(!nav)return;
 main.classList.add('workspace-main');
 const groups=demo?p.demoNavigationGroups():p.navigationGroups(),items=new Map(groups.flatMap(g=>g[3])),used=new Set();
 const aliases={dashboard:t('Heute','Today'),'my-tasks':t('Aufgaben','Tasks'),week:t('Kalender','Calendar'),calendar:t('Kalender','Calendar'),shopping:t('Einkauf','Shopping'),meals:t('Speiseplan','Meal plan'),catalog:t('Haushalt','Household'),family:t('Familie','Family'),'edit-general':t('Einstellungen','Settings')};
 const current=demo?p.demoPage:p.tab==='settings'?(p.editTab==='ai'?'edit-ai':'edit-general'):p.tab;
 const aside=el(p,'aside'),inner=el(p,'div');aside.className='workspace-sidebar';inner.className='workspace-sidebar-inner';aside.setAttribute('role','navigation');aside.setAttribute('aria-label',t('Bereiche','Areas'));
 const item=(key)=>{if(!items.has(key)||used.has(key))return null;used.add(key);const b=btn(p,'',()=>{if(p.busy||p.activeDialog)return;const target=[...nav.querySelectorAll('button[data-action]')].find(x=>demo?x.dataset.id===key:x.dataset.action===key);target?.click()});b.dataset.workspaceRoute=key;b.append(workspaceSvg(p,key==='edit-general'||key==='edit-ai'?'settings':key==='calendar'?'week':key),el(p,'span',aliases[key]||items.get(key)));if(current===key)b.setAttribute('aria-current','page');b.disabled=p.busy;return b};
 const group=(title,keys)=>{const buttons=keys.map(item).filter(Boolean);if(buttons.length){const h=el(p,'div',title);h.className='workspace-sidebar-label';inner.append(h,...buttons)}};
 group(t('Alltag','Everyday'),['dashboard','my-tasks',demo?'calendar':'week','search']);
 group(t('Küche & Einkauf','Kitchen & shopping'),['shopping','meals','recipes','pantry']);
 group(t('Zuhause & Familie','Home & family'),[demo?'tasks':'catalog','family','people-view','finance','rewards','maintenance','inventory']);
 const rest=[...items.keys()].filter(k=>!used.has(k)&&!['edit-general','settings'].includes(k));
 if(rest.length){const details=el(p,'details');details.append(el(p,'summary',t('Weitere Bereiche','More areas')));for(const k of rest){const b=item(k);if(b)details.append(b)}details.open=rest.includes(current)||record(p).sidebarMore===true;details.addEventListener('toggle',()=>{if(details.isConnected)record(p).sidebarMore=details.open});inner.append(details)}
 const settings=item(demo?'settings':'edit-general');if(settings)inner.append(settings);
 if(!demo&&p.hass?.user?.name){const user=el(p,'div'),avatar=el(p,'span',String(p.hass.user.name).trim().slice(0,1).toUpperCase());user.className='workspace-sidebar-user';avatar.className='workspace-avatar';const name=el(p,'span',p.hass.user.name);name.title=p.hass.user.name;user.append(avatar,name);inner.append(user)}
 aside.append(inner);main.prepend(aside);main.dataset.workspaceComplete=String([...nav.querySelectorAll('button[data-action]')].every(b=>used.has(demo?b.dataset.id:b.dataset.action)))
}
function workspaceDashboard(p,t,main){
 const section=main.querySelector('.experience-today'),grid=section?.querySelector('.experience-today-grid');if(!grid)return;
 const primary=grid.querySelector('.today-primary'),secondary=grid.querySelector('.today-secondary'),tasks=primary?.querySelector('.experience-today-tasks');if(!primary||!secondary||!tasks)return;
 const data=p.data,summary=todaySummary(data),available=new Map(p.navigationGroups().flatMap(g=>g[3])),column=el(p,'div');column.className='today-summary-column';grid.prepend(column);grid.dataset.layout='designstudio';
 const greeting=el(p,'div');greeting.className='workspace-greeting';const heading=el(p,'div');heading.className='workspace-card-heading';const copy=el(p,'div'),name=summary.person||p.hass?.user?.name||'';
 copy.append(el(p,'h2',name?t('Hallo, ','Hello, ')+name.split(' ')[0]:t('Dein Zuhause','Your home')));
 const date=String(data.today||'');if(/^\d{4}-\d{2}-\d{2}$/.test(date)){const value=new Date(date+'T12:00:00Z');if(Number.isFinite(value.getTime())){const label=el(p,'div',new Intl.DateTimeFormat(t('de-DE','en-GB'),{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'}).format(value));label.className='workspace-greeting-date';copy.append(label)}}
 heading.append(copy,workspaceIcon(p,'sun'));greeting.append(heading);const metrics=el(p,'div');metrics.className='workspace-summary-metrics';
 const addMetric=(label,value,description)=>{const cell=el(p,'div');cell.append(el(p,'small',label),el(p,'strong',String(value)),el(p,'small',description));metrics.append(cell)};
 const preview=available.has('week')?p.calendarTodayPreview?.():null;const next=summary.next[0];if(next){const detail=el(p,'p',t('Als Nächstes: ','Up next: ')+String(next.name||''));detail.className='workspace-greeting-next';greeting.append(detail)}else{greeting.append(el(p,'small',summary.done?t('Für heute ist alles erledigt.','Everything for today is done.'):t('Dein Tag ist bereit für deine Planung.','Your day is ready to plan.')))}column.append(greeting);
 const quick=primary.querySelector('.experience-today-quick');if(quick){const actions=quick.querySelector('.experience-quick');for(const b of actions?.children||[]){const key=b.dataset.experienceQuick;const title=b.textContent.replace(/^\+\s*/,'');b.replaceChildren(workspaceIcon(p,key==='task'?'my-tasks':key),el(p,'span',title))}const old=quick.querySelector('.today-quick-title');const h=workspaceHead(p,'plus',t('Schnell erfassen','Quick add'),t('Alles an einem Ort','Everything in one place'));if(old)old.replaceWith(h);column.append(quick)}
 if(available.has('family')||available.has('people-view')){
  const family=el(p,'div');family.className='workspace-family';const target=available.has('family')?'family':'people-view';const title=t('Familie','Family');family.append(workspaceHead(p,'family',title,t('Gemeinsam organisiert','Organized together'),workspaceArrow(p,title,()=>go(p,target))));
  const people=(data.people||[]).filter(x=>!data.self_person||x.id===data.self_person||data.access?.others===true).slice(0,4);for(const person of people){const row=el(p,'div'),avatar=el(p,'span',String(person.name||'?').slice(0,1).toUpperCase()),body=el(p,'div');row.className='workspace-family-row';avatar.className='workspace-avatar';body.className='workspace-row-copy';body.append(el(p,'strong',person.name||''));const open=(data.rows||[]).filter(x=>x.person===person.id&&x.date===data.today&&!x.done&&!x.skipped).length;body.append(el(p,'small',String(open)+' '+t('offene Aufgaben heute','open tasks today')));row.append(avatar,body);family.append(row)}
  if(people.length)column.append(family)
 }
 const oldHead=section.querySelector(':scope>.experience-today-heading');const tasksTitle=tasks.querySelector('h3');if(tasksTitle)tasksTitle.replaceWith(workspaceHead(p,'my-tasks',t('Aufgaben heute','Today’s tasks'),summary.open?String(summary.open)+' '+t('noch offen','still open'):'',workspaceArrow(p,t('Aufgaben öffnen','Open tasks'),()=>go(p,summary.person?'my-tasks':'week'))));oldHead?.remove();
 const progress=tasks.querySelector('.premium-today-progress'),native=progress?.querySelector('progress');if(progress&&native){const value=Math.round(native.value/native.max*100),dial=el(p,'div'),center=el(p,'div');dial.className='workspace-dial';center.className='workspace-dial-copy';const ns='http://www.w3.org/2000/svg',svg=p.ownerDocument.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 160 160');svg.setAttribute('aria-hidden','true');for(const [color,dash] of [['var(--soft)',null],['var(--accent)',String(value)+' 100']]){const circle=p.ownerDocument.createElementNS(ns,'circle');for(const [k,v] of Object.entries({cx:'80',cy:'80',r:'69',fill:'none',stroke:color,'stroke-width':'7','stroke-linecap':'round',pathLength:'100'}))circle.setAttribute(k,v);if(dash!==null)circle.setAttribute('stroke-dasharray',dash);svg.append(circle)}center.append(el(p,'strong',String(value)+' %'),el(p,'small',String(native.value)+' '+t('von','of')+' '+String(native.max)+' '+t('erledigt','completed')));dial.append(svg,center);progress.replaceChildren(dial,native);const stats=tasks.querySelector('.experience-today-counts');if(stats)stats.after(progress)}
 const calendar=secondary.querySelector('.experience-today-calendar');if(calendar){primary.append(calendar);const head=calendar.querySelector('.head');if(head){const original=head.querySelector('h3');head.replaceWith(workspaceHead(p,'week',original?.textContent||t('Kalender','Calendar'),'',workspaceArrow(p,t('Kalender öffnen','Open calendar'),()=>go(p,'week'))))}
 if(/^\d{4}-\d{2}-\d{2}$/.test(date)){const today=new Date(date+'T12:00:00Z');if(Number.isFinite(today.getTime())){const start=new Date(today);start.setUTCDate(today.getUTCDate()-((today.getUTCDay()+6)%7));const strip=el(p,'div');strip.className='workspace-week-strip';for(let i=0;i<7;i++){const day=new Date(start);day.setUTCDate(start.getUTCDate()+i);const cell=el(p,'div');if(day.toISOString().slice(0,10)===date)cell.setAttribute('aria-current','date');cell.append(el(p,'small',new Intl.DateTimeFormat(t('de-DE','en-GB'),{weekday:'short',timeZone:'UTC'}).format(day)),el(p,'strong',String(day.getUTCDate())));strip.append(cell)}calendar.firstElementChild?.after(strip)}}}
 const addQuick=(key,caption,target)=>{if(!p.quickOptions?.().some(([k])=>k===key))return;const b=btn(p,caption,()=>{if(permitted(p)&&!p.busy&&!p.activeDialog&&!p.hasActiveEditor?.())p.quickCreate(key)});b.className='workspace-add';b.disabled=p.busy;target.append(b)};
 addQuick('task',t('+ Aufgabe hinzufügen','+ Add task'),tasks);
 const shop=secondary.querySelector('.experience-today-shopping');if(shop){const head=shop.querySelector('.head'),n=(data.shopping||[]).filter(x=>!x.done).length;if(head)head.replaceWith(workspaceHead(p,'shopping',t('Einkaufsliste','Shopping list'),String(n)+' '+t('Artikel offen','open items'),workspaceArrow(p,t('Liste öffnen','Open list'),()=>go(p,'shopping'))));addQuick('shopping',t('+ Artikel hinzufügen','+ Add item'),shop)}
 const meals=secondary.querySelector('.experience-today-meals');if(meals){const head=meals.querySelector('.head');if(head)head.replaceWith(workspaceHead(p,'meals',t('Heute auf dem Speiseplan','On today’s menu'),'',workspaceArrow(p,t('Essensplan öffnen','Open meal plan'),()=>go(p,'meals'))))}
 const hints=secondary.querySelector('.intelligent-today');if(hints){const h=hints.querySelector('h3');h?.replaceWith(workspaceHead(p,'bell',t('Gut zu wissen','Good to know'),t('Kleine Erinnerungen','A few reminders')))}
 secondary.hidden=!secondary.children.length;grid.dataset.hasSecondary=String(!secondary.hidden);
}

function dashboard(p,t,main){
 if(p.tab!=='dashboard'||p.dashboardDraft)return;
 const data=p.data,summary=todaySummary(data),section=el(p,'section');section.className='experience-today';
 const head=el(p,'div');head.className='head';const name=el(p,'div');name.append(el(p,'h2',summary.person?t('Heute für ','Today for ')+summary.person:t('Heute im Haushalt','Today at home')),el(p,'small',summary.person?t('Deine verknüpften Haushaltsaufgaben','Your linked household tasks'):t('Alle freigegebenen Haushaltsaufgaben','All accessible household tasks')));head.append(name,btn(p,t('Aufgaben öffnen','Open tasks'),()=>go(p,summary.person?'my-tasks':'week')));head.classList.add('experience-today-heading');section.append(head);
 const grid=el(p,'div');grid.className='experience-today-grid';const tasks=el(p,'div');tasks.className='experience-today-tasks';tasks.append(el(p,'h3',t('Aufgaben heute','Today’s tasks')));grid.append(tasks);section.append(grid);
 const stats=el(p,'div');stats.className='experience-today-counts';
 for(const [key,number,label,shape] of [
 ['open',summary.open,t('Heute offen','Open today'),'M8 6h12M8 12h12M8 18h12M3 6h.01M3 12h.01M3 18h.01'],
 ['done',summary.done,t('Erledigt','Completed'),'m5 12 4 4L19 6'],
 ['overdue',summary.overdue,t('Überfällig','Overdue'),'M12 8v4m0 4h.01M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20']
 ]){const cell=el(p,'div');cell.dataset.metric=key;cell.dataset.positive=String(number>0);
 const svg=p.ownerDocument.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','1.8');svg.setAttribute('stroke-linecap','round');svg.setAttribute('stroke-linejoin','round');svg.classList.add('premium-metric-icon');
 const line=p.ownerDocument.createElementNS('http://www.w3.org/2000/svg','path');line.setAttribute('d',shape);svg.append(line);
 cell.append(svg,el(p,'strong',String(number)),el(p,'small',label));stats.append(cell)}tasks.append(stats);
 const total=summary.open+summary.done;
 if(total>0){const progress=el(p,'div');progress.className='premium-today-progress';const caption=el(p,'div');caption.className='premium-progress-label';const label=t('Fortschritt heute','Today’s progress');caption.append(el(p,'small',label),el(p,'strong',Math.round(summary.done/total*100)+' %'));const bar=el(p,'progress');bar.max=total;bar.value=summary.done;bar.setAttribute('aria-label',label);progress.append(caption,bar);tasks.append(progress);}
 const rows=el(p,'div');rows.className='experience-next';for(const task of summary.next){const row=el(p,'div'),label=el(p,'label'),check=el(p,'input'),copy=el(p,'div');label.className='workspace-row-check';check.type='checkbox';check.dataset.toggle=task.id;check.setAttribute('aria-label',String(task.name||''));check.disabled=p.busy||!p.accessAllowed?.('toggle',task);label.append(check);copy.className='workspace-row-copy';copy.append(el(p,'strong',String(task.name||'')),el(p,'small',[task.date<data.today?t('Überfällig','Overdue'):t('Heute','Today'),task.room_name,task.person_name].filter(Boolean).join(' · ')));row.append(label,copy);rows.append(row)}if(summary.next.length)tasks.append(rows);else tasks.append(el(p,'p',t('Keine offenen Aufgaben für heute.','No open tasks for today.')));
 const available=new Map(p.navigationGroups().flatMap(g=>g[3]));
 if(available.has('week')){const agenda=el(p,'div');agenda.className='experience-agenda experience-today-calendar';const h=el(p,'div');h.className='head';const preview=p.calendarTodayPreview?.();h.append(el(p,'h3',t('Termine','Appointments')+(preview?' · '+preview.count:'')),btn(p,t('Kalender öffnen','Open calendar'),()=>go(p,'week')));agenda.append(h);if(preview?.ongoing){const row=el(p,'div');row.className='experience-agenda-row';row.append(el(p,'strong',preview.ongoing.title),el(p,'small',t('Läuft gerade','In progress')));agenda.append(row)}if(preview?.next){const row=el(p,'div');row.className='experience-agenda-row';let time=t('Ganztägig','All day');if(!preview.next.allDay)try{time=new Intl.DateTimeFormat(t('de-DE','en-GB'),{hour:'2-digit',minute:'2-digit',timeZone:p.platformClient.timeZone()}).format(new Date(preview.next.start))}catch{time=''}row.append(el(p,'strong',preview.next.title),el(p,'small',time));agenda.append(row)}else if(preview&&!preview.ongoing)agenda.append(el(p,'small',preview.count?t('Heutige Termine im Kalender ansehen.','View today’s appointments in the calendar.'):t('Heute keine Termine.','No appointments today.')));if(!preview){const status=p.calendarDashboardStatus?.()||'disabled';const text={disabled:t('Vorschau nicht aktiviert. Im Kalender einrichten.','Preview disabled. Set it up in the calendar.'),offline:t('Offline · Termine nicht verfügbar','Offline · events unavailable'),unavailable:t('Kalender vorübergehend nicht verfügbar','Calendars temporarily unavailable'),loading:t('Termine werden geladen …','Loading events …'),ready:t('Termine werden geladen …','Loading events …')}[status];const note=el(p,'small',text);note.className=status==='disabled'?'experience-calendar-disabled':'calendar-preview-status';note.setAttribute('role','status');agenda.append(note);if(status==='disabled'&&typeof p.openCalendarSetup==='function'){const setup=btn(p,t('Kalender einrichten','Set up calendar'),()=>p.openCalendarSetup());setup.className='workspace-add calendar-setup-action';agenda.append(setup)}}if(preview?.stale)agenda.append(el(p,'small',t('Zuletzt geladene Termine','Previously loaded appointments')));grid.append(agenda)}
 if(available.has('meals')&&(data.today_meals?.items||[]).length)mealDashboard(p,t,grid,data,available);
 if(available.has('shopping')){const shop=el(p,'div');shop.className='experience-agenda experience-today-shopping';const list=(data.shopping||[]).filter(x=>!x.done),h=el(p,'div');h.className='head';h.append(el(p,'h3',t('Einkauf','Shopping')),btn(p,t('Liste öffnen','Open list'),()=>go(p,'shopping')));shop.append(h);for(const item of list.slice(0,3)){const row=el(p,'div'),label=el(p,'label'),check=el(p,'input'),copy=el(p,'div');row.className='experience-agenda-row';label.className='workspace-row-check';check.type='checkbox';check.setAttribute('aria-label',String(item.name||''));check.disabled=p.busy||p.shoppingSource!=='local'||!p.accessAllowed?.('shopping_toggle');check.dataset.shoppingToggle=item.id;label.append(check);copy.className='workspace-row-copy';copy.append(el(p,'strong',String(item.name||'')),el(p,'small',String(item.quantity||'')));row.append(label,copy);shop.append(row)}shop.append(el(p,'small',list.length?String(list.length)+' '+t('offene Artikel','open items'):t('Keine offenen Artikel.','No open items.')));grid.append(shop)}
 grid.dataset.cardCount=String(grid.children.length);
 const primary=el(p,'div'),secondary=el(p,'div');primary.className='today-primary';secondary.className='today-secondary';for(const child of [...grid.children])if(child!==tasks)secondary.append(child);primary.append(tasks);grid.append(primary,secondary);
 const actions=el(p,'div');actions.className='experience-quick';const choices=p.quickOptions?.()||[];
 for(const [key,name] of choices){const b=btn(p,'+ '+name,()=>{if(permitted(p)&&!p.hasActiveEditor()&&!p.busy&&!p.activeDialog)p.quickCreate(key)});b.dataset.experienceQuick=key;b.disabled=p.busy;actions.append(b)}if(actions.children.length){const quick=el(p,'div');quick.className='experience-today-quick';const toggle=el(p,'details');toggle.append(el(p,'summary',t('Schnell erfassen','Quick add')));const quickTitle=el(p,'h3',t('Schnell erfassen','Quick add'));quickTitle.className='today-quick-title';quick.append(quickTitle,toggle,actions);primary.append(quick);toggle.open=record(p).quickOpen??false;toggle.addEventListener('toggle',()=>{if(toggle.isConnected)record(p).quickOpen=toggle.open});}
 intelligentToday(p,t,secondary,available);secondary.hidden=!secondary.children.length;grid.dataset.hasSecondary=String(!secondary.hidden);const dashboardGrid=main.querySelector('.dashboard-grid');if(dashboardGrid&&!dashboardGrid.querySelector('.dashboard-card'))dashboardGrid.hidden=true;const intro=main.querySelector('.dashboard-hero');if(intro)intro.after(section);else main.prepend(section)
}
export function shoppingBatch(text,listId=''){
 if(typeof text!=='string'||text.length>12000)throw Error('Invalid text');
 const lines=text.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
 if(!lines.length||lines.length>50)throw Error('Enter 1–50 items');
 const seen=new Set(),rows=[];
 for(const raw of lines){
  const line=raw.replace(/^[•*-]\s+/,'').trim(),parts=line.split(/\s+\|\s+/);
  if(parts.length>2||!parts[0]||parts[0].length>120||(parts[1]||'').length>60)throw Error('Invalid shopping item');
  const name=parts[0],quantity=parts[1]||'',k=JSON.stringify([name.toLocaleLowerCase(),quantity]);
  if(seen.has(k))continue;seen.add(k);rows.push({name,quantity,category:'other',list_id:listId})
 }
 return rows
}
const batchStates=new WeakMap();
function disclosure(p,key,title,nodes,open=false){const items=nodes.filter(Boolean);if(!items.length)return null;const state=record(p);state.disclosures??=Object.create(null);const d=el(p,'details');d.className='experience-disclosure';d.dataset.experienceDisclosure=key;d.open=state.disclosures[key]??open;d.append(el(p,'summary',title));items[0].before(d);for(const item of items)d.append(item);d.addEventListener('toggle',()=>{if(d.isConnected)state.disclosures[key]=d.open});return d}
export function nativeImportRows(items,listId=''){
 const seen=new Set(),rows=[];let skipped=0;
 for(const item of items||[]){
  if(item.done!==false)continue;
  const name=typeof item.name==='string'?item.name.trim():'',key=name.replace(/\s+/g,' ').toLowerCase();
  if(!name||name.length>120||seen.has(key)||rows.length>=200){skipped++;continue}
  seen.add(key);rows.push({name,quantity:'',note:'',category:'other',list_id:listId});
 }
 return {rows,skipped};
}
function nativeImportUI(p,t,main){
 const source=p.shoppingSource,target=main.querySelector('.shopping-source');
 if(p.tab!=='shopping'||source==='local'||!target||!p.shoppingNativeLoaded||!p.accessAllowed?.('shopping_add_many')||!p.shoppingEntities().some(x=>x.entity_id===source))return;
 const scope=p.platformClient.requestScope(),revision=p.data.revision,valid=()=>permitted(p)&&p.tab==='shopping'&&p.shoppingSource===source&&p.platformClient.requestScope()===scope&&p.data.revision===revision&&p.shoppingEntities().some(x=>x.entity_id===source)&&p.accessAllowed('shopping_add_many');
 const box=el(p,'div'),select=el(p,'select');box.className='meal-impact-preview';select.setAttribute('aria-label',t('Interne Zielliste','Local destination'));
 for(const item of [{id:'',name:t('Standardliste','Default list')},...(p.data.shopping_lists||[])]){const opt=el(p,'option',item.name);opt.value=item.id;select.append(opt)}
 const run=btn(p,t('Offene HA-Artikel übernehmen','Copy open HA items'),async()=>{
  if(p.busy||p.activeDialog||p.hasActiveEditor()||!valid())return;run.disabled=true;
  const listId=select.value,label=select.selectedOptions[0]?.textContent||'';
  try{
   const fresh=await p.nativeShoppingCall('get_items',{status:['needs_action']},true),items=fresh?.response?.[source]?.items;
   if(!valid()||!Array.isArray(items))return;
   const {rows,skipped}=nativeImportRows(items.map(x=>({name:x.summary,done:x.status!=='needs_action'})),listId);
   if(!rows.length){p.notice=t('Keine übernehmbaren Artikel.','No items to copy.');p.render();return}
   const msg=t('Diese Namen werden mit dem Haushalt geteilt. Die HA-Liste bleibt unverändert. Identische offene Artikel werden nicht dupliziert.','These names will be shared with the household. The HA list remains unchanged. Identical open items are not duplicated.')+'\n'+label+'\n'+t('Übersprungen: ','Skipped: ')+skipped+'\n\n'+rows.map(x=>x.name).join('\n');
   if(!await p.confirmDialog(msg)||!valid()||p.busy||p.hasActiveEditor())return;
   await p.kitchenWrite('shopping_add_many',{items:rows});
  }catch{if(valid()){p.error=t('HA-Liste konnte nicht übernommen werden.','Unable to copy HA list.');p.render()}}
  finally{if(run.isConnected)run.disabled=false}
 });
 box.append(el(p,'small',t('Nur Namen offener Artikel kopieren; keine Notizen, keine Synchronisierung.','Copy open item names only; no notes or synchronization.')),select,run);target.append(box)
}
function shoppingLayout(p,t,main){if(p.tab!=='shopping')return;const source=main.querySelector('.shopping-source'),editor=main.querySelector('.shopping-quick'),counts=main.querySelector('.shopping-counts');if(!source||!editor)return;const select=source.querySelector('[data-kitchen-list]')||source.querySelector('[data-shopping-source]');const name=select?.selectedOptions?.[0]?.textContent?.trim()||t('Einkaufsliste','Shopping list');const list=disclosure(p,'shopping-source',t('Liste: ','List: ')+name,[source]);if(list)list.classList.add('experience-shopping-source');if(counts){const management=main.querySelector('.shopping-management');if(management)management.before(counts);else main.append(counts);counts.classList.add('experience-shopping-counts')}editor.classList.add('experience-shopping-editor');const addLine=editor.querySelector('.shopping-add-line'),extras=editor.querySelector('.shopping-extra'),cancel=editor.querySelector('.shopping-cancel'),batch=editor.querySelector('.experience-shopping-batch');if(addLine&&extras&&cancel&&!p.shoppingDraft?.id){const tools=el(p,'div');tools.className='experience-shopping-tools';extras.before(tools);tools.append(extras,cancel);if(batch)tools.append(batch);const name=addLine.querySelector('input');const sync=()=>{cancel.hidden=!name?.value?.trim()&&!p.shoppingDraft?.quantity&&!p.shoppingDraft?.note&&!p.shoppingDraft?.custom_category&&(!p.shoppingDraft?.category||p.shoppingDraft.category==='other')&&(p.shoppingDraft?.list_id??p.kitchenListId())===p.kitchenListId()};sync();name?.addEventListener('input',sync);for(const field of extras.querySelectorAll('input,select'))field.addEventListener('input',()=>{cancel.hidden=false})}}

// Group existing controls rather than cloning inputs or changing write semantics.
function shoppingWorkspace(p,t,main){
 if(p.tab!=='shopping')return;
 const source=main.querySelector('.experience-shopping-source'),editor=main.querySelector('.shopping-quick'),counts=main.querySelector('.experience-shopping-counts');
 if(!source||!editor||!counts)return;
 main.classList.add('kitchen-shopping-page');
 const heading=main.querySelector('.pageintro h2');if(heading)heading.textContent=t('Einkaufsliste','Shopping list');
 const toolbar=el(p,'div');toolbar.className='shopping-workflow-toolbar';source.before(toolbar);toolbar.append(source);
 const hint=el(p,'small',t('Liste wählen und Artikel sammeln. Mit „Einkaufen“ startest du den kompakten Abhakmodus.','Choose a list and add items. Select “Shop” to start the compact check-off mode.'));hint.className='shopping-workflow-hint';toolbar.after(hint);
 const layout=el(p,'div'),primary=el(p,'div'),side=el(p,'aside');layout.className='shopping-workspace';primary.className='shopping-workspace-main';side.className='shopping-workspace-side';side.setAttribute('aria-label',t('Weitere Einkaufsfunktionen','Additional shopping tools'));
 editor.before(layout);layout.append(primary,side);
 const list=el(p,'div');list.className='shopping-list-content';list.append(el(p,'h2',t('Deine Liste','Your list')),counts);
 const sections=[...main.children].filter(x=>x.tagName==='SECTION'&&(x.querySelector('.shopping-row,.module-empty')||(!p.shoppingNativeLoaded&&p.shoppingSource!=='local'&&!x.classList.length)));
 for(const node of sections)list.append(node);
 primary.append(editor,list);
 const extras=editor.querySelector('.shopping-extra>summary');if(extras){extras.textContent=t('Details','Details');extras.setAttribute('aria-label',t('Details: Menge, Kategorie, Notiz','Details: quantity, category, note'))}
 const batch=editor.querySelector('.experience-shopping-batch>summary');if(batch)batch.textContent=t('Liste einfügen','Paste a list');
 const empty=list.querySelector('.module-empty');if(empty&&!list.querySelector('.shopping-row')){
  const actions=el(p,'div');actions.className='shopping-empty-actions';
  const focus=btn(p,t('Artikel erfassen','Add an item'),()=>{if(!p.busy&&!p.activeDialog)editor.querySelector('[data-shopping-field="name"]')?.focus()});
  actions.append(focus);const multiple=editor.querySelector('.experience-shopping-batch');
  if(multiple)actions.append(btn(p,t('Liste einfügen','Paste a list'),()=>{if(!p.busy&&!p.activeDialog){multiple.open=true;multiple.querySelector('textarea')?.focus()}}));
  empty.append(actions);
 }
 const ai=main.querySelector('.alltagshub-ai');if(ai)side.append(ai);
 const management=main.querySelector('.shopping-management');if(management){const h=el(p,'h2',t('Listen & Produkte','Lists & products'));management.prepend(h);side.append(management)}
 if(!side.children.length)side.hidden=true;
}
function pantryWorkspace(p,t,main){
 if(p.tab!=='pantry')return;
 const editor=main.querySelector('.shopping-editor'),fields=editor?.querySelector('.fields'),results=main.querySelector('[data-pantry-results]'),metrics=main.querySelector('.metrics');
 if(!editor||!fields||!results||!metrics)return;
 main.classList.add('kitchen-pantry-page');
 const lookup=key=>fields.querySelector('[data-pantry-field="'+key+'"]')?.closest('label');
 const core=['name','quantity','unit','category'].map(lookup).filter(Boolean);
 const stock=['minimum','warning','target','list_id'].map(lookup).filter(Boolean),extra=['location','expiry','note'].map(lookup).filter(Boolean),auto=lookup('auto_restock');
 fields.classList.add('pantry-core-fields');
 const advanced=disclosure(p,'pantry-advanced',t('Bestandsregeln & weitere Details','Stock rules & more details'),[...stock,...extra,auto],!!p.pantryDraft?.id||!!p.pantryDraft?.auto_restock);
 if(advanced){
  advanced.classList.add('pantry-advanced');
  const group=(title,nodes,help)=>{const box=el(p,'div');box.className='pantry-field-group';box.append(el(p,'h3',title));if(help)box.append(el(p,'small',help));const grid=el(p,'div');grid.className='fields pantry-advanced-fields';grid.append(...nodes.filter(Boolean));box.append(grid);return box};
  const rules=group(t('Bestandsregeln','Stock rules'),stock,t('Einkaufsgrenze: ab wann nachkaufen? Warngrenze: ab wann erinnern? Zielbestand: gewünschte Menge.','Reorder threshold: when to buy more. Warning threshold: when to warn. Target stock: desired quantity.'));
  if(auto)rules.append(auto);
  advanced.append(rules,group(t('Lagerung & Notizen','Storage & notes'),extra));
  fields.after(advanced);
  if(p.pantryDraft?.id&&record(p).disclosures['pantry-advanced']===undefined)advanced.open=true;
 }
 fields.append(...core);
 const overview=results.closest('section');overview.classList.add('pantry-inventory');
 const search=overview.querySelector('.fields');search?.classList.add('pantry-search-toolbar');
 overview.prepend(el(p,'h2',t('Bestände ansehen','Browse inventory')));
 const empty=results.querySelector('.module-empty');if(empty&&!(p.data.pantry||[]).length){const b=btn(p,t('Ersten Vorrat anlegen','Add first stock item'),()=>editor.querySelector('[data-pantry-field="name"]')?.focus());empty.append(b)}
 const history=overview.nextElementSibling;
 if(history?.matches('section')&&history.querySelector('h2')){
  const h=history.querySelector('h2'),nodes=[...history.children].filter(n=>n!==h);
  const d=disclosure(p,'pantry-history',h.textContent,nodes);if(d){h.remove();history.classList.add('pantry-history')}
 }
 const layout=el(p,'div');layout.className='pantry-workspace';editor.before(layout);layout.append(editor,overview);
}
function shopping(p,t,main){
 if(p.tab!=='shopping'||p.shoppingSource!=='local'||p.data.preferences?.shopping_enabled===false||p.hasActiveEditor()||!p.data.access.actions?.includes('shopping_add_many')&&p.data.access.role!=='admin')return;
 const scope=JSON.stringify([p.hass.user.id,p.accessEpoch,p.kitchenListId()]);let state=batchStates.get(p);if(!state||state.scope!==scope){state={scope,text:'',open:false,error:''};batchStates.set(p,state)}
 const editor=main.querySelector('.shopping-quick');if(!editor)return;
 const details=el(p,'details');details.className='experience-shopping-batch';details.open=state.open;details.append(el(p,'summary',t('Mehrere Artikel hinzufügen','Add multiple items')),el(p,'small',t('Ein Artikel pro Zeile. Optional: Milch | 2 Liter. Maximal 50 Artikel.','One item per line. Optional: Milk | 2 litres. Up to 50 items.')));
 details.addEventListener('toggle',()=>{if(details.isConnected)state.open=details.open});
 const input=el(p,'textarea');input.rows=4;input.maxLength=12000;input.value=state.text;input.dataset.shoppingBatch='true';input.setAttribute('aria-label',t('Einkaufsartikel zeilenweise','Shopping items, one per line'));input.addEventListener('input',()=>{state.text=input.value;run.disabled=!state.text.trim()||p.busy});details.append(input);
 const run=btn(p,t('Artikel prüfen und hinzufügen','Review and add items'),async()=>{
  if(p.busy||p.activeDialog||p.hasActiveEditor()||!permitted(p))return;let rows;try{rows=shoppingBatch(state.text,p.kitchenListId())}catch{state.error=t('Bitte 1–50 gültige Artikel eingeben (Name max. 120, Menge max. 60 Zeichen).','Enter 1–50 valid items (name max. 120, quantity max. 60 characters).');p.render();return}
  const text=state.text;if(!await p.confirmDialog(t('Diese Artikel zur ausgewählten internen Einkaufsliste hinzufügen?','Add these items to the selected local list?')+'\n\n'+rows.map(x=>x.name+(x.quantity?' · '+x.quantity:'')).join('\n')))return;
  if(!permitted(p)||p.busy||p.tab!=='shopping'||p.shoppingSource!=='local'||p.hasActiveEditor()||batchStates.get(p)!==state||state.text!==text||scope!==JSON.stringify([p.hass.user.id,p.accessEpoch,p.kitchenListId()]))return;
  p.busy=true;p.error='';state.error='';p.render();try{p.data=await p.request('change',{action:'shopping_add_many',items:rows});state.text='';state.open=false;p.notice=t('Einkaufsliste aktualisiert.','Shopping list updated.')}catch{state.error=t('Artikel konnten nicht gespeichert werden. Bitte erneut versuchen.','Items could not be saved. Please try again.')}finally{p.busy=false;p.render()}
 },'active');run.dataset.shoppingBatchSubmit='true';run.disabled=p.busy||!state.text.trim();details.append(run);if(state.error){const message=el(p,'p',state.error);message.setAttribute('role','alert');details.append(message)}editor.append(details)
}

// Presentation-only shopping mode; account and list changes clear it.
function shoppingFocus(p,t,main){
 const r=record(p);
 if(p.tab!=='shopping'||p.shoppingSource!=='local'){delete r.shoppingFocus;return}
 const intro=main.querySelector('.pageintro'),editor=main.querySelector('.shopping-quick');
 if(!intro||!editor)return;
 const scope=JSON.stringify([p.hass.user.id,p.accessEpoch,p.kitchenListId()]);
 if(r.shoppingFocus?.scope!==scope)r.shoppingFocus={scope,on:false};
 const state=r.shoppingFocus;
 if(p.kitchenProductDraft)state.on=false;
 const marker=p.ownerDocument.createComment('shopping editor position');editor.before(marker);const tools=new Map();const decorate=()=>{for(const row of main.querySelectorAll('.shopping-row')){const edit=row.querySelector('[data-action="shopping-edit"]'),remove=row.querySelector('[data-action="shopping-delete"]');if(!edit&&!remove)continue;const actions=el(p,'details');actions.className='focused-row-actions';const trigger=el(p,'summary','…');trigger.setAttribute('aria-label',t('Artikelaktionen','Item actions'));actions.append(trigger);const body=el(p,'div');body.className='focused-row-menu';(edit||remove).before(actions);for(const node of [edit,remove].filter(Boolean))body.append(node);actions.append(body);tools.set(row,{actions,edit,remove})}};const restore=()=>{for(const {actions,edit,remove} of tools.values()){if(!actions.isConnected)continue;for(const node of [edit,remove].filter(Boolean))actions.before(node);actions.remove()}tools.clear()};
 const toggle=btn(p,t('Einkaufsmodus','Shopping mode'),()=>{
  if(!permitted(p)||p.busy||p.activeDialog||p.kitchenProductDraft||record(p).shoppingFocus!==state||p.tab!=='shopping'||p.shoppingSource!=='local'||scope!==JSON.stringify([p.hass.user.id,p.accessEpoch,p.kitchenListId()]))return;
  state.on=!state.on;sync();
 });
 toggle.className='experience-shopping-mode';toggle.dataset.shoppingFocus='true';
 const sync=()=>{main.classList.toggle('experience-shopping-focus',state.on);const focused=p.shadowRoot.activeElement,focus=focused&&editor.contains(focused)?p.captureFocus?.():null;if(state.on){if(!tools.size)decorate();if(editor!==main.lastElementChild)main.append(editor)}else{if(tools.size)restore();if(marker.nextSibling!==editor)marker.after(editor)}if(focus)p.restoreFocus?.(focus);toggle.setAttribute('aria-pressed',String(state.on));toggle.textContent=state.on?t('Planen','Plan'):t('Einkaufen','Shop');toggle.setAttribute('aria-label',state.on?t('Einkaufsmodus beenden','Exit shopping mode'):t('Einkaufsmodus starten','Start shopping mode'))};
 toggle.disabled=p.busy||!!p.kitchenProductDraft;(main.querySelector('.shopping-workflow-toolbar')||intro).append(toggle);sync();
}

function localizedFileControls(p,t,root){
 for(const input of root.querySelectorAll('input[type=file]')){
  if(input.closest('.localized-file-control')||!input.parentElement?.matches('label.recipe-import'))continue;
  const label=input.parentElement,caption=label.querySelector('span')?.textContent||t('Datei auswählen','Choose file');
  const wrap=el(p,'span');wrap.className='localized-file-control';
  const trigger=el(p,'span',caption);trigger.className='localized-file-trigger';
  const selected=el(p,'span',input.files?.[0]?.name||t('Keine Datei ausgewählt','No file selected'));selected.className='localized-file-name';selected.setAttribute('aria-live','polite');
  const existing=label.querySelector(':scope > span');if(existing)existing.hidden=true;
  input.setAttribute('aria-label',caption);input.before(wrap);wrap.append(input,trigger,selected);
  input.addEventListener('change',()=>{selected.textContent=input.files?.[0]?.name||t('Keine Datei ausgewählt','No file selected')});
 }
}
function recipeImportDialog(p,t,main){
 if(p.tab!=='recipes'||p.recipeEditing||p.importResume||p.importProgress!==null)return;
 const card=main.querySelector('.recipe-import-card'),trigger=card?.querySelector('summary');if(!trigger)return;localizedFileControls(p,t,card);
 const dialog=el(p,'dialog');if(typeof dialog.showModal!=='function')return;
 dialog.className='experience-import-dialog';dialog.setAttribute('aria-label',t('Rezept importieren','Import recipe'));
 const close=()=>dialog.close();const head=el(p,'div');head.className='head';head.append(el(p,'h2',t('Rezept importieren','Import recipe')),btn(p,t('Schließen','Close'),close));dialog.append(head);
 const body=el(p,'div');body.className='experience-import-body';dialog.append(body);
 dialog.addEventListener('close',()=>{if(!card.isConnected)return;while(body.firstChild)card.append(body.firstChild);trigger.setAttribute('aria-expanded','false');dialog.remove();trigger.focus({preventScroll:true})});
 dialog.addEventListener('click',e=>{if(e.target===dialog){const a=dialog.getBoundingClientRect();if(e.clientX<a.left||e.clientX>a.right||e.clientY<a.top||e.clientY>a.bottom)close()}});
 trigger.setAttribute('aria-haspopup','dialog');trigger.setAttribute('aria-expanded','false');trigger.addEventListener('click',e=>{if(p.busy||p.activeDialog||dialog.open)return;e.preventDefault();const children=[...card.children].filter(x=>x!==trigger);for(const item of children)body.append(item);card.open=false;p.shadowRoot.append(dialog);try{dialog.showModal();trigger.setAttribute('aria-expanded','true')}catch{while(body.firstChild)card.append(body.firstChild);dialog.remove();card.open=true}});
}
function weekCopyUI(p,t,main){
 const target=main.querySelector('.meal-templates');if(p.tab!=='meals'||!target||p.mealDraft||!p.data.access?.actions?.includes('template_copy_previous'))return;
 const week=p.mealWeek||p.data.week,rev=p.data.revision,scope=p.platformClient.requestScope(),r=record(p),key=JSON.stringify([week,rev,scope]);
 const valid=()=>permitted(p)&&p.tab==='meals'&&(p.mealWeek||p.data.week)===week&&p.data.revision===rev&&p.platformClient.requestScope()===scope;
 const box=el(p,'div');box.className='meal-impact-preview';
 const preview=btn(p,t('Vorwoche übernehmen · Vorschau','Copy previous week · preview'),async()=>{
  if(p.busy||!valid())return;preview.disabled=true;
  try{const v=await p.request('meal_read',{action:'preview_copy_previous',week});if(valid()&&v.revision===rev){r.weekCopy={key,v};p.render()}}
  catch{if(valid()){r.weekCopy={key,error:true};p.render()}}finally{if(preview.isConnected)preview.disabled=false}
 });box.append(preview);
 if(r.weekCopy?.key===key){const {v,error}=r.weekCopy;if(error)box.append(el(p,'small',t('Vorschau nicht verfügbar.','Preview unavailable.')));
  if(v){box.append(el(p,'p',String(v.items.length)+' '+t('freie Mahlzeiten · übersprungen: ','free meals · skipped: ')+String(v.skipped)));
   for(const item of v.items)box.append(el(p,'small',item.date+' · '+item.slot+' · '+item.title));
   if(v.items.length)box.append(btn(p,t('Freie Plätze übernehmen','Copy into free slots'),async()=>{if(!valid()||p.busy||p.mealDraft)return;r.weekCopy=null;await p.kitchenWrite('template_copy_previous',{week,revision:rev,confirmation:'COPY'})}));
  }
 }
 target.append(box);
}
function mealImpactUI(p,t,main){
 const d=p.mealDraft;if(p.tab!=='meals'||!d?.id||!p.ingredientEnabled?.()||p.data.preferences?.shopping_enabled===false||p.data.access?.actions?.includes('meal_edit')!==true)return;
 const target=main.querySelector('.meal-editor-actions');if(!target)return;
 const r=record(p),initialKey=JSON.stringify([p.data.revision,d]);if(r.mealImpact?.key!==initialKey)r.mealImpact=null;
 const box=el(p,'div');box.className='meal-impact-preview';const request=btn(p,t('Auswirkungen auf Einkauf prüfen','Review shopping impact'),async()=>{
  if(p.busy||p.activeDialog||p.mealDraft!==d)return;const scope=p.platformClient.requestScope(),revision=p.data.revision,week=p.mealWeek||p.data.week,key=JSON.stringify([p.data.revision,d]);
  request.disabled=true;
  try{const changes={...d,action:'meal_edit'};const result=await p.request('meal_read',{action:'preview_edit',week,changes});
   if(!permitted(p)||p.tab!=='meals'||p.mealDraft!==d||p.platformClient.requestScope()!==scope||JSON.stringify([p.data.revision,d])!==key||result?.revision!==revision)return;
   r.mealImpact={key,result};p.render()
  }catch{if(permitted(p)&&p.mealDraft===d&&JSON.stringify([p.data.revision,d])===key){r.mealImpact={key,error:true};p.render()}}
  finally{if(request.isConnected)request.disabled=false}
 });box.append(request);
 const state=r.mealImpact;
 if(state?.error)box.append(el(p,'small',t('Vorschau nicht verfügbar. Bitte Eingaben prüfen.','Preview unavailable. Check your inputs.')));
 if(state?.result){const v=state.result;box.append(el(p,'strong',t('Vorschau · noch nichts geändert','Preview · nothing changed')));
  for(const x of v.ingredients||[]){const row=el(p,'p',String(x.name)+' · '+String(x.before)+' → '+String(x.after)+' '+String(x.unit)+(x.review?' · '+t('Manuell prüfen','Review manually'):''));box.append(row)}
  if(!v.ingredients?.length)box.append(el(p,'small',t('Keine berechenbare Mengenänderung.','No calculated quantity change.')));
  if(v.ingredient_count>v.ingredients?.length||v.manual)box.append(el(p,'small',t('Weitere oder uneindeutige Positionen bitte separat prüfen.','Review additional or ambiguous items separately.')));
  box.append(el(p,'small',t('Speichern ändert nur den Speiseplan. Den Einkauf danach bewusst abgleichen.','Saving changes the meal plan only. Reconcile shopping separately.')));
 }
 target.before(box);
 const editor=target.closest('.meal-editor');
 const invalidate=()=>{r.mealImpact=null;for(const child of [...box.children])if(child!==request)child.remove();if(!box.querySelector('small'))box.append(el(p,'small',t('Eingaben geändert. Vorschau erneut prüfen.','Inputs changed. Review preview again.')))};
 if(editor){editor.addEventListener('input',invalidate);editor.addEventListener('change',invalidate)}
}
function kitchenJourney(p,t,main){
 const available=new Map(p.navigationGroups().flatMap(g=>g[3]));if(p.busy||p.hasActiveEditor?.()||p.recipeCooking)return;
 const from=p.tab;
 const navigate=key=>{if(permitted(p)&&p.tab===from&&!p.busy&&!p.activeDialog&&!p.hasActiveEditor?.()&&!p.recipeCooking&&new Map(p.navigationGroups().flatMap(g=>g[3])).has(key))go(p,key)};
 const link=(key,label)=>{const b=btn(p,label,()=>navigate(key));b.dataset.kitchenNext=key;return b};
 if(p.tab==='meals'){
  const panel=main.querySelector('.ingredient-panel');if(!panel)return;
  const actions=el(p,'div');actions.className='experience-journey';
  if(available.has('recipes'))actions.append(link('recipes',t('Rezepte öffnen','Open recipes')));
  if(available.has('pantry'))actions.append(link('pantry',t('Vorräte prüfen','Check pantry')));
  if(available.has('shopping')&&p.ingredientReport){const open=btn(p,t('Gewählte Einkaufsliste öffnen','Open selected shopping list'),()=>{if(!permitted(p)||p.busy||p.hasActiveEditor?.()||p.tab!=='meals')return;const id=p.kitchenIngredientList??p.kitchenListId();p.kitchenList=(p.data.shopping_lists||[]).some(x=>x.id===id)?id:'';p.shoppingDraft=p.blankShopping();go(p,'shopping')});open.dataset.experienceJourney='shopping';actions.append(open)}
  if(actions.children.length)panel.append(actions);
 }else if(p.tab==='recipes'&&p.recipeCurrent?.()&&available.has('meals')){
  const actions=el(p,'div');actions.className='experience-journey';const open=btn(p,t('Zum Essensplan','Open meal plan'),()=>{if(!permitted(p)||p.busy||p.hasActiveEditor?.()||p.tab!=='recipes'||p.recipeCooking)return;go(p,'meals')});open.dataset.intelligentJourney='meals';actions.append(open);main.append(actions);
 }else if(p.tab==='pantry'||p.tab==='shopping'){
  const actions=el(p,'div');actions.className='experience-journey';actions.setAttribute('role','group');actions.setAttribute('aria-label',t('Nächste Schritte in der Küche','Next steps in the kitchen'));
  if(p.tab==='pantry'&&available.has('shopping')){const open=link('shopping',t('Zur Einkaufsliste','Open shopping list'));open.dataset.intelligentJourney='shopping';actions.append(open)}
  if(p.tab==='shopping'&&available.has('pantry'))actions.append(link('pantry',t('Vorräte nach dem Einkauf aktualisieren','Update pantry after shopping')));
  if(available.has('meals'))actions.append(link('meals',t('Essensplan öffnen','Open meal plan')));
  if(p.tab==='pantry'&&available.has('recipes'))actions.append(link('recipes',t('Rezepte öffnen','Open recipes')));
  if(actions.children.length){const follow=el(p,'section');follow.className='kitchen-followup';follow.append(el(p,'h2',p.tab==='shopping'?t('Nach dem Einkauf','After shopping'):t('Weiter in der Küche','Continue in the kitchen')),el(p,'p',p.tab==='shopping'?t('Aktualisiere deine Bestände bei Bedarf manuell. Es wird nichts automatisch übernommen.','Update your stock manually when needed. Nothing is transferred automatically.'):t('Plane Mahlzeiten oder ergänze deine Einkaufsliste.','Plan meals or add to your shopping list.')),actions);main.append(follow)}
 }
}
function kitchenWideLayout(p,t,main){
 const ai=main.querySelector('.alltagshub-ai');const prepareAI=()=>{if(ai)ai.classList.add('kitchen-ai-card')};
 if(p.tab==='recipes'&&!p.recipeCooking&&!p.recipeEditing&&p.recipeCurrent?.()){
  const article=main.querySelector('.recipe-detail:not(.cook-mode)'),toolbar=main.querySelector('.recipe-toolbar');if(!article||!toolbar)return;
  main.classList.add('kitchen-recipe-detail-page');
  const menu=toolbar.querySelector('.recipe-tools');if(menu){const actions=el(p,'div');actions.className='recipe-toolbar-actions';menu.before(actions);actions.append(menu)}
  prepareAI(t('Rezeptideen mit KI','Recipe ideas with AI'),t('Lass dir eine Alternative vorschlagen oder strukturiere einen eigenen Rezepttext. Du entscheidest, was du übernimmst.','Ask for an alternative or structure your own recipe text. You decide what to adopt.'));
  const follow=main.querySelector('.experience-journey');
  if(ai||follow){const extras=el(p,'div');extras.className='recipe-detail-extras';article.after(extras);if(ai)extras.append(ai);if(follow)extras.append(follow)}
 }
 if(p.tab==='meals'){
  const grid=main.querySelector('.meal-grid'),week=main.querySelector('.calendar'),ingredients=main.querySelector('.ingredient-panel'),templates=main.querySelector('.meal-templates');if(!grid||!week)return;
  main.classList.add('kitchen-meal-page');
  const editor=main.querySelector('.meal-editor');if(editor){week.after(editor)}
  const layout=el(p,'div'),primary=el(p,'div'),side=el(p,'aside');layout.className='meal-workspace';primary.className='meal-workspace-main';side.className='meal-workspace-side';side.setAttribute('aria-label',t('Planungshilfen','Planning tools'));
  grid.before(layout);layout.append(primary,side);
  const title=el(p,'h2',t('Deine Woche','Your week'));title.className='meal-workspace-title';primary.append(title,grid);
  if(ingredients)side.append(ingredients);if(templates)side.append(templates);
  prepareAI(t('Essensideen mit KI','Meal ideas with AI'),t('Hole dir Vorschläge für Mahlzeiten. Prüfe die Ergebnisse, bevor du sie einplanst.','Get meal suggestions. Review the results before planning them.'));
  if(ai)side.append(ai);if(!side.children.length)side.hidden=true;
 }
}
function deviceLayout(p,t,main){
 const section=main.querySelector('.device-settings');if(!section)return;
 const rows=[...section.querySelectorAll(':scope > .device-order')];const title=section.querySelector(':scope > h3');const mobile=section.querySelector(':scope > .mobile-options');
 const shortcuts=disclosure(p,'device-shortcuts',t('Schnellnavigation anpassen','Customize shortcuts'),[title,...rows]);if(shortcuts){shortcuts.dataset.experienceSettings='shortcuts';if(title)title.hidden=true}
 const phone=disclosure(p,'device-phone',t('Smartphone & Wandtablet','Phone & wall tablet'),[mobile]);if(phone)phone.dataset.experienceSettings='phone';
 const actions=section.querySelector(':scope > .device-tools');if(actions)section.append(actions);
 section.classList.add('experience-device-settings');
}
function familyLayout(p,t,main){
 if(!['family','finance'].includes(p.tab)||p.privateDraft||p.privatePending||!p.privateRecord)return;
 const selector=main.querySelector('[data-private-select]'),actions=main.querySelector('.private-actions'),profile=selector?.closest('section')||actions?.closest('section');if(!profile)return;
 const nodes=[...profile.children].filter(x=>x===actions||x.matches('details.points-help, label.checkline, small'));
 const family=p.tab==='family',admin=disclosure(p,family?'family-admin':'finance-admin',family?t('Profil & Datenschutz','Profile & privacy'):t('Finanzbuch verwalten & sichern','Manage and back up ledger'),nodes);if(admin){admin.classList.add(family?'experience-family-admin':'private-management');profile.append(admin)}
}
function switchProfile(p,id){const select=p.shadowRoot.querySelector('[data-private-select]');if(!select||p.privateDraft||p.privatePending||!p.privateItems?.some(x=>x.id===id))return;select.value=id;select.dispatchEvent(new Event('change',{bubbles:true,composed:true}))}
function family(p,t,main){
 if(p.tab!=='family'||p.privateDraft||p.privatePending||!p.privateEnabled?.()||!p.privateItems?.length||p.privateItems.length>8)return;
 const section=el(p,'section');section.className='experience-family';section.append(el(p,'h2',t('Deine Familienbereiche','Your family spaces')),el(p,'small',t('Es werden nur Profile angezeigt, für die dein Konto Zugriff hat.','Only profiles your account can access are shown.')));
 const grid=el(p,'div');grid.className='experience-profile-list';
 for(const x of p.privateItems){const b=btn(p,'',()=>switchProfile(p,x.id));b.dataset.experienceProfile=x.id;b.setAttribute('aria-pressed',String(p.privateId===x.id));const initials=el(p,'span',String(x.name||'?').trim().split(/\s+/).slice(0,2).map(s=>Array.from(s)[0]||'').join('').toUpperCase());initials.className='experience-avatar';initials.setAttribute('aria-hidden','true');const copy=el(p,'span');copy.append(el(p,'strong',x.name),el(p,'small',p.privateProfileName(x.profile_type)));b.append(initials,copy,el(p,'span',p.privateId===x.id?'✓':'›'));grid.append(b)}section.append(grid);
 const select=main.querySelector('[data-private-select]');if(select){const label=select.closest('label');if(label){const current=p.privateItems.find(x=>x.id===p.privateId);label.hidden=true;label.after(grid);const compact=disclosure(p,'family-profiles',current?t('Profil wechseln: ','Switch profile: ')+current.name:t('Profil auswählen','Select profile'),[grid],!current);if(compact){compact.classList.add('experience-family-profiles');if(current){const badge=el(p,'span',String(current.name||'?').trim().split(/\s+/).slice(0,2).map(s=>Array.from(s)[0]||'').join('').toUpperCase());badge.className='experience-avatar';badge.setAttribute('aria-hidden','true');compact.querySelector('summary')?.prepend(badge);}for(const b of grid.querySelectorAll('button'))b.addEventListener('click',()=>{compact.open=false;record(p).disclosures['family-profiles']=false},true)}return}}const intro=main.querySelector('.pageintro');if(intro)intro.after(section)
}
export function familyAgenda(record,today,timeZone){
 const days=new Map();const start=Date.parse(today+'T00:00:00Z');if(!Number.isFinite(start))return [];
 const cutoff=new Date(start+7*86400000).toISOString().slice(0,10);
 for(const e of record?.upcoming||[]){const value=String(e.occurrence||e.start||'');let day=value.slice(0,10);if(timeZone&&value.includes('T')&&Number.isFinite(Date.parse(value))){try{const parts=new Intl.DateTimeFormat('en-CA',{timeZone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(value));const get=k=>parts.find(x=>x.type===k)?.value;day=get('year')+'-'+get('month')+'-'+get('day')}catch{}}if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||day<today||day>=cutoff)continue;
  if(!days.has(day))days.set(day,[]);const rows=days.get(day);if(!rows.some(x=>x.id===e.id&&x.occurrence===e.occurrence))rows.push(e)}
 return [...days].sort(([a],[b])=>a.localeCompare(b)).map(([day,rows])=>({day,rows:rows.sort((a,b)=>String(a.occurrence||a.start).localeCompare(String(b.occurrence||b.start)))}));
}
const familyCalendarKinds=new Set(['family_event','appointment','school_event','parent_meeting','exam','caregiver','handover','care_appointment','excursion']);
export function householdAgenda(profiles,today,timeZone){
 const result=[];
 for(const profile of profiles||[]){if(!profile||profile.profile_type==='personal'||!profile.id)continue;for(const {day,rows} of familyAgenda(profile,today,timeZone))for(const e of rows)if(familyCalendarKinds.has(e.kind))result.push({day,id:e.id,profileId:profile.id,profileName:String(profile.name||''),title:String(e.title||''),kind:e.kind,occurrence:e.occurrence||e.start})}
 return result.sort((a,b)=>a.day.localeCompare(b.day)||String(a.occurrence).localeCompare(String(b.occurrence))||a.profileName.localeCompare(b.profileName)).slice(0,40);
}
function sharedFamilyScope(p){
 if(!permitted(p)||p.ownerDocument.hidden||p.tab!=='family'||p.privateDraft||p.privatePending||!p.privateEnabled?.()||['tablet','kiosk'].includes(p.getAttribute('data-device-mode')))return '';
 const ids=(p.privateItems||[]).filter(x=>x.profile_type!=='personal').map(x=>x.id).sort();
 return ids.length?JSON.stringify([p.platformClient.requestScope(),p.token||'',ids]):'';
}
async function loadFamilyOverview(p,t,state){
 const key=sharedFamilyScope(p);if(!key||p.busy||p.activeDialog||state.busy)return;
 state.busy=true;state.error='';state.rows=null;p.render();
 try{
  const valid=()=>sharedFamilyScope(p)===key&&record(p).familyOverview===state;
  const response=await p.request('private',{module:'family',action:'agenda'});if(!valid())return;
  const after=await p.request('private',{module:'family',action:'list'});if(!valid())return;
  const ids=new Set((after||[]).filter(x=>x.profile_type!=='personal').map(x=>x.id));
  if(!Array.isArray(response?.items)||response.items.some(x=>!ids.has(x.profileId)))throw Error('Access changed');
  state.rows=response.items;state.loaded=response.loaded;
 }catch{if(sharedFamilyScope(p)===key&&record(p).familyOverview===state)state.error=t('Übersicht konnte nicht sicher geladen werden. Bitte aktualisieren.','Could not safely load the overview. Refresh and retry.')}
 finally{state.busy=false;if(sharedFamilyScope(p)===key&&record(p).familyOverview===state)p.render()}
}
function familyOverviewUI(p,t,section){
 const key=sharedFamilyScope(p);if(!key)return;
 const r=record(p);let state=r.familyOverview;if(!state||state.scope!==key){state={scope:key,busy:false,error:'',rows:null,loaded:0};r.familyOverview=state}
 const box=el(p,'details');box.className='experience-family-overview';box.open=!!(state.rows||state.busy||state.error);box.append(el(p,'summary',t('Weitere freigegebene Familienprofile','Other shared family profiles')));
 const head=el(p,'div');head.className='head';head.append(el(p,'h3',t('Gemeinsame Termine','Shared appointments')));const load=btn(p,state.busy?t('Laden …','Loading …'):t('Freigegebene Profile anzeigen','Show authorized profiles'),()=>loadFamilyOverview(p,t,state));load.dataset.familyOverviewLoad='true';load.disabled=state.busy||p.busy;head.append(load);box.append(head);
 const privacy=el(p,'details');privacy.className='family-scope-info';privacy.append(el(p,'summary',t('Welche Termine werden gezeigt?','Which appointments are shown?')),el(p,'small',t('Nur auf Abruf: Termine aus bis zu acht freigegebenen Profilen. Keine persönlichen Profile, Notizen, Gesundheitsdaten oder KI-Übertragung.','On demand: appointments from up to eight authorized profiles. No personal spaces, notes, health data or AI transfer.')));box.append(privacy);
 if(state.error){const err=el(p,'p',state.error);err.setAttribute('role','alert');box.append(err)}
 if(state.rows){box.append(el(p,'small',state.loaded+' '+t('Profile geladen · Vorschau, nicht vollständig','profiles loaded · preview, not exhaustive')));const groups=new Map();for(const row of state.rows){if(!groups.has(row.profileId))groups.set(row.profileId,[]);groups.get(row.profileId).push(row)}const columns=el(p,'div');columns.className='shared-family-columns';for(const rows of groups.values()){const column=el(p,'article');column.className='shared-family-column';column.append(el(p,'h3',String(rows[0].profileName||'')));for(const row of rows){const item=el(p,'div');item.className='experience-family-event';item.append(el(p,'strong',row.title||p.privateKindName(row.kind)),el(p,'small',p.privateTime(row.occurrence)));column.append(item)}columns.append(column)}box.append(columns);if(!state.rows.length)box.append(el(p,'p',t('Keine Termine in der Vorschau.','No appointments in this preview.')));box.append(btn(p,t('Übersicht schließen','Close overview'),()=>{state.rows=null;state.error='';p.render()}))}
 section.append(box);
}
// Excursions are stored as authorized family events, not in browser-global storage.
export function directKomootRoute(value){
 try{const u=new URL(String(value||''));if(u.protocol!=='https:'||!['komoot.com','www.komoot.com','komoot.de','www.komoot.de'].includes(u.host)||u.username||u.password||!/^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?(?:tour|smarttour)\/[0-9]+\/?$/.test(u.pathname))return '';return u.origin+u.pathname.replace(/\/$/,'')}catch{return ''}
}
// GPX is parsed locally; store only a normalized sketch and derived metrics, not exact coordinates.
export function routeSketch(segments){
 const all=segments.flat();if(all.length<2||all.length>20000||!all.every(p=>Number.isFinite(p.lat)&&Number.isFinite(p.lon)&&Math.abs(p.lat)<=90&&Math.abs(p.lon)<=180))throw Error('Invalid GPX points');
 const rad=x=>x*Math.PI/180;let distance=0,ascent=0,hasElevation=false;
 for(const seg of segments)for(let i=1;i<seg.length;i++){const a=seg[i-1],b=seg[i],dlat=rad(b.lat-a.lat),dlon=rad(b.lon-a.lon);const q=Math.sin(dlat/2)**2+Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(dlon/2)**2;distance+=6371000*2*Math.asin(Math.sqrt(Math.max(0,Math.min(1,q))));if(Number.isFinite(a.ele)&&Number.isFinite(b.ele)){hasElevation=true;ascent+=Math.max(0,b.ele-a.ele)}}
 const lat0=all[0].lat,lon0=all[0].lon,coords=all.map(p=>[(((p.lon-lon0+540)%360)-180)*Math.cos(rad(lat0)),p.lat-lat0]);const xs=coords.map(p=>p[0]),ys=coords.map(p=>p[1]),minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys),scale=Math.max(maxX-minX,maxY-minY,1e-9);
 const size=Math.min(200,coords.length),sample=Array.from({length:size},(_,i)=>Math.round(i*(coords.length-1)/(size-1)));let offset=0;const boundaries=[];for(const seg of segments){if(seg.length){if(offset)boundaries.push(offset);offset+=seg.length}}
 const breaks=[];for(let i=1;i<sample.length;i++)if(boundaries.some(b=>sample[i-1]<b&&sample[i]>=b))breaks.push(i);
 return {distance_m:Math.round(distance),ascent_m:hasElevation?Math.round(ascent):null,points:sample.map(i=>{const [x,y]=coords[i];return [Math.round(40+(x-minX)/scale*920+(1-(maxX-minX)/scale)*460),Math.round(960-(y-minY)/scale*920-(1-(maxY-minY)/scale)*460)]}),breaks};
}
function routePreviewNode(p,t,route){
 const box=el(p,'div');box.className='excursion-route-preview';if(!route||!Array.isArray(route.points)||route.points.length<2)return box;
 const svg=p.ownerDocument.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 1000 1000');svg.setAttribute('role','img');svg.setAttribute('aria-label',t('Schematische GPX-Routenform ohne Karte','Schematic GPX route shape, no map'));
 const breaks=Array.isArray(route.breaks)?route.breaks.filter(n=>Number.isInteger(n)&&n>0&&n<route.points.length):[],bounds=[0,...breaks,route.points.length];
 for(let k=1;k<bounds.length;k++){const poly=p.ownerDocument.createElementNS(svg.namespaceURI,'polyline');poly.setAttribute('points',route.points.slice(bounds[k-1],bounds[k]).map(x=>x.join(',')).join(' '));poly.setAttribute('fill','none');poly.setAttribute('stroke','currentColor');poly.setAttribute('stroke-width','12');poly.setAttribute('stroke-linecap','round');poly.setAttribute('stroke-linejoin','round');svg.append(poly)}
 for(const [point,color] of [[route.points[0],'var(--accent)'],[route.points.at(-1),'var(--ink)']]){const dot=p.ownerDocument.createElementNS(svg.namespaceURI,'circle');dot.setAttribute('cx',String(point[0]));dot.setAttribute('cy',String(point[1]));dot.setAttribute('r','22');dot.setAttribute('fill',color);svg.append(dot)}
 const metrics=el(p,'div');metrics.append(el(p,'strong',new Intl.NumberFormat(t('de-DE','en-GB'),{maximumFractionDigits:1}).format(route.distance_m/1000)+' km'),el(p,'small',route.ascent_m==null?'':route.ascent_m+' m '+t('Aufstieg','ascent')),el(p,'small',t('Streckenform · ohne Karte','Route sketch · no map')));box.append(svg,metrics);return box;
}
export function outingTemplates(locale){
 const t=(de,en)=>locale==='de'?de:en;
 return [
 {id:'walk',activity:'walk',title:t('Spaziergang im Grünen','Walk in nature'),minutes:60,packing:[t('Wasser','Water'),t('Wetterfeste Kleidung','Weatherproof clothing'),t('Handy','Phone')]},
 {id:'hike',activity:'hike',title:t('Wanderung mit Picknick','Hike with picnic'),minutes:180,packing:[t('Wasser','Water'),t('Proviant','Snacks'),t('Wanderschuhe','Hiking shoes'),t('Regenjacke','Rain jacket'),t('Erste-Hilfe-Set','First aid kit')]},
 {id:'cycle',activity:'cycle',title:t('Gemeinsame Radtour','Family bike ride'),minutes:120,packing:[t('Helm','Helmet'),t('Wasser','Water'),t('Flickzeug','Repair kit'),t('Fahrradschloss','Bike lock')]},
 {id:'visit',activity:'visit',title:t('Museum oder Tierpark','Museum or wildlife park'),minutes:150,packing:[t('Eintrittskarten','Tickets'),t('Wasser','Water'),t('Proviant','Snacks')]},
 {id:'dog',activity:'walk',title:t('Ausflug mit Hund','Outing with dog'),minutes:90,packing:[t('Hundeleine','Leash'),t('Wasser und Napf','Water and bowl'),t('Kotbeutel','Waste bags'),t('Leckerli','Treats')]},
 {id:'picnic',activity:'visit',title:t('Picknick im Park','Picnic in the park'),minutes:120,packing:[t('Picknickdecke','Picnic blanket'),t('Getränke','Drinks'),t('Essen','Food'),t('Müllbeutel','Trash bags')]},
 {id:'indoor',activity:'visit',title:t('Spiele- oder Kreativnachmittag','Games or creative afternoon'),minutes:120,packing:[t('Spiele oder Bastelmaterial','Games or craft supplies'),t('Snacks','Snacks')]}
 ];
}
export function mergePackingText(existing,additions){
 const names=String(existing||'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean),seen=new Set(names.map(x=>x.toLowerCase()));
 for(const name of additions){if(names.length>=30)break;if(!seen.has(name.toLowerCase())){names.push(name);seen.add(name.toLowerCase())}}return names.join('\n');
}
function excursionGpxUI(p,t,main){
 const d=p.privateDraft;if(p.tab!=='family'||d?.area!=='event'||d.kind!=='excursion'||!p.privateRecord||p.privatePending)return;
 const form=main.querySelector('.private-form');if(!form)return;const actions=form.querySelector('.private-actions');if(!actions)return;
 const templates=el(p,'details');templates.className='excursion-templates';templates.append(el(p,'summary',t('Packlisten-Vorlagen','Packing list templates')),el(p,'small',t('Ergänzt deine Liste, ohne vorhandene Artikel zu überschreiben.','Adds to your list without replacing existing items.')));for(const tpl of outingTemplates(t('de','en')))templates.append(btn(p,tpl.title,()=>{if(!permitted(p)||p.privateDraft!==d||!templates.isConnected)return;d.packing_text=mergePackingText(d.packing_text,tpl.packing);const field=form.querySelector('[data-private-field=packing_text]');if(field)field.value=d.packing_text;}));actions.before(templates);
 const area=el(p,'div');area.className='excursion-gpx';const label=el(p,'label',t('GPX-Datei (optional)','GPX file (optional)')),input=el(p,'input');input.type='file';input.accept='.gpx,application/gpx+xml';label.append(input);const hint=el(p,'small',t('Die Datei bleibt im Browser. Gespeichert werden nur Streckenform, Länge und Höhenmeter, keine GPS-Koordinaten.','The file stays in your browser. Only route shape, distance and ascent are saved, not GPS coordinates.'));const output=el(p,'div');output.append(routePreviewNode(p,t,d.route_preview));const scope=p.platformClient.requestScope();const valid=()=>permitted(p)&&p.privateDraft===d&&p.platformClient.requestScope()===scope&&area.isConnected;
 input.addEventListener('change',async()=>{const file=input.files?.[0];if(!file)return;try{if(file.size>2*1024*1024)throw Error('size');const xml=await file.text();if(!valid())return;if(/<!DOCTYPE|<!ENTITY/i.test(xml))throw Error('doctype');const doc=new DOMParser().parseFromString(xml,'application/xml');if(doc.querySelector('parsererror')||doc.documentElement.localName!=='gpx')throw Error('invalid');const groups=[...doc.getElementsByTagNameNS('*','trkseg')];const routes=[...doc.getElementsByTagNameNS('*','rte')];const selected=groups.length?groups.map(n=>[...n.getElementsByTagNameNS('*','trkpt')]):routes.map(n=>[...n.getElementsByTagNameNS('*','rtept')]);const points=selected.map(seg=>seg.map(n=>{const lat=n.getAttribute('lat'),lon=n.getAttribute('lon'),ele=n.getElementsByTagNameNS('*','ele')[0]?.textContent;return {lat:lat==null||!lat.trim()?NaN:Number(lat),lon:lon==null||!lon.trim()?NaN:Number(lon),ele:ele==null||!ele.trim()?null:Number(ele)}}));d.route_preview=routeSketch(points);output.replaceChildren(routePreviewNode(p,t,d.route_preview))}catch{if(valid())output.replaceChildren(el(p,'small',t('GPX konnte nicht gelesen werden (max. 2 MB / 20.000 Punkte). Vorhandene Route bleibt erhalten.','Could not read GPX (max. 2 MB / 20,000 points). Existing route retained.')))}finally{input.value=''}});
 const remove=btn(p,t('GPX-Vorschau entfernen','Remove GPX preview'),()=>{if(valid()){d.route_preview=null;output.replaceChildren()}});area.append(label,hint,output,remove);actions.before(area);
}
export function komootSensorRows(states){
 return Object.entries(states||{}).filter(([id,x])=>/^sensor\.[a-z0-9_]+$/.test(id)&&x&&(/komoot/i.test(id)||/komoot/i.test(String(x.attributes?.friendly_name||'')))&&typeof x.state==='string'&&!['unknown','unavailable'].includes(x.state)).slice(0,30).map(([id,x])=>({id,name:String(x.attributes?.friendly_name||id),value:x.state,unit:String(x.attributes?.unit_of_measurement||'')}));
}
export function komootMetricGroups(rows){
 const groups={distance:[],elevation:[],speed:[],duration:[],other:[]};
 for(const row of rows){const key=(row.id+' '+row.name).toLowerCase(),unit=row.unit.toLowerCase();const kind=/distance|distanz|strecke/.test(key)||['km','mi'].includes(unit)?'distance':/elevation|ascent|altitude|höhenmeter|aufstieg/.test(key)?'elevation':/speed|geschwindigkeit/.test(key)||['km/h','mph'].includes(unit)?'speed':/duration|dauer/.test(key)?'duration':'other';groups[kind].push(row)}
 return groups;
}
function excursionWeather(p,t,r,row,valid){
 const box=el(p,'details');box.append(el(p,'summary',t('Wetter am Ausflugstag','Weather on outing day')));const sources=Object.entries(p.platformClient.entityStates('weather')).filter(([id,x])=>/^weather\.[a-z0-9_]+$/.test(id)&&x&&!['unavailable','unknown'].includes(x.state));if(!sources.length){box.append(el(p,'small',t('Keine Wetter-Entität verfügbar.','No weather entity available.')));return box}
 const label=el(p,'label',t('Wetterquelle für das Ausflugsziel','Weather source for the destination')),select=el(p,'select'),placeholder=el(p,'option',t('Bitte auswählen','Please select'));placeholder.value='';select.append(placeholder);for(const [id,x] of sources){const o=el(p,'option',String(x.attributes?.friendly_name||id));o.value=id;select.append(o)}label.append(select);const result=el(p,'div');result.setAttribute('role','status');
 const button=btn(p,t('Tagesprognose abrufen','Get daily forecast'),async()=>{if(!valid()||!select.value)return;const entity=select.value;button.disabled=true;select.disabled=true;result.textContent=t('Laden …','Loading …');try{const response=await p.request('private',{module:'family',action:'excursion_forecast',id:r.id,event_id:row.id,entity});if(!valid()||!box.isConnected)return;const f=response?.forecast;if(!f){result.textContent=t('Keine Tagesprognose für dieses Datum verfügbar.','No daily forecast available for this date.');return}const conditions={sunny:t('Sonnig','Sunny'),rainy:t('Regen','Rain'),cloudy:t('Bewölkt','Cloudy'),partlycloudy:t('Teilweise bewölkt','Partly cloudy'),snowy:t('Schnee','Snow'),pouring:t('Starkregen','Heavy rain'),fog:t('Nebel','Fog'),windy:t('Windig','Windy'),lightning:t('Gewitter','Thunderstorm'),'lightning-rainy':t('Gewitter mit Regen','Thunderstorm with rain')};result.textContent=[conditions[f.condition]||f.condition,Number.isFinite(f.high)?f.high+' '+f.unit:'',Number.isFinite(f.low)?t('Tiefstwert ','Low ')+f.low+' '+f.unit:'',Number.isFinite(f.precipitation_probability)?t('Regenwahrscheinlichkeit ','Rain probability ')+f.precipitation_probability+' %':''].filter(Boolean).join(' · ')}catch{if(valid()&&box.isConnected)result.textContent=t('Prognose konnte nicht geladen werden.','Forecast could not be loaded.')}finally{if(box.isConnected){button.disabled=!select.value;select.disabled=false}}});button.disabled=true;select.addEventListener('change',()=>{button.disabled=!select.value;result.textContent=''});box.append(label,el(p,'small',t('Die Prognose gilt für den Standort der gewählten HA-Wetterquelle, nicht automatisch für das Tourenziel.','The forecast applies to the selected HA weather source, not automatically to the route destination.')),button,result);return box
}
// Suggestions use only loaded profile appointments and current local weather; no AI or automatic booking.
export function outingSuggestions(templates,appointments,day,condition){
 const rainy=['rainy','pouring','lightning','lightning-rainy','snowy','hail'].includes(condition);
 const occupied=(appointments||[]).filter(x=>String(x.occurrence||x.start||'').slice(0,10)===day);
 const options=templates.map(t=>({...t,score:(rainy?(t.id==='indoor'?10:t.id==='visit'?4:-3):(t.id==='indoor'?0:2))-(occupied.length&&t.minutes>120?4:0)})).sort((a,b)=>b.score-a.score||a.minutes-b.minutes);
 return {items:options.slice(0,3),appointments:occupied.length,condition:condition||''};
}
function outingSuggestionUI(p,t,r,valid){
 const box=el(p,'details');box.append(el(p,'summary',t('Passende Ideen für den Tag','Ideas for the day')));const date=el(p,'input');date.type='date';date.min=p.data.today;date.value=p.data.today;const label=el(p,'label',t('Tag auswählen','Choose day'));label.append(date);
 const source=el(p,'select'),none=el(p,'option',t('Ohne Wetterbewertung','Without weather assessment'));none.value='';source.append(none);const weather=p.platformClient.entityStates('weather');for(const [id,x] of Object.entries(weather)){if(!x||['unknown','unavailable'].includes(x.state))continue;const o=el(p,'option',String(x.attributes?.friendly_name||id));o.value=id;source.append(o)}const wl=el(p,'label',t('Aktuelles Wetter (nur heute)','Current weather (today only)'));wl.append(source);const output=el(p,'div');const render=()=>{output.replaceChildren();if(!valid()||!date.value||date.value<p.data.today)return;const data=outingSuggestions(outingTemplates(t('de','en')),r.upcoming||[],date.value,date.value===p.data.today?weather[source.value]?.state:'');output.append(el(p,'small',data.appointments?t('Geladene Termine an diesem Tag: ','Loaded appointments on this day: ')+data.appointments:t('Keine geladenen Termine an diesem Tag.','No loaded appointments on this day.')));for(const tpl of data.items)output.append(btn(p,tpl.title+' · '+tpl.minutes+' min',()=>{if(!valid())return;const start=new Date(date.value+'T10:00:00'),end=new Date(start.getTime()+tpl.minutes*60000);p.privateOpenDraft('event',{kind:'excursion',activity:tpl.activity,title:tpl.title,start:p.privateLocalTime(start.toISOString()),end:p.privateLocalTime(end.toISOString()),packing_text:tpl.packing.join('\n'),heading:t('Ausflug planen','Plan an outing')})}));};date.addEventListener('change',render);source.addEventListener('change',render);box.append(label,wl,el(p,'small',t('Orientierung anhand geladener Profiltermine und optional aktuellem Wetter. Keine vollständige Verfügbarkeits- oder Zukunftswetterprüfung.','Suggestions based on loaded profile appointments and optional current weather. Not a complete availability or future weather check.')),output);render();return box
}
export function rewardTemplates(locale){
 const t=(de,en)=>locale==='de'?de:en;
 return [
 ['coffee','food',25,t('Kaffee oder Tee in Ruhe','Coffee or tea in peace')],
 ['snack','food',40,t('Lieblingssnack','Favorite snack')],
 ['bath','relax',60,t('Entspannungsbad','Relaxing bath')],
 ['read','relax',50,t('30 Minuten Lesezeit','30 minutes reading time')],
 ['sleep','relax',100,t('Ausschlafen am Wochenende','Weekend lie-in')],
 ['movie','family',100,t('Gemeinsamer Filmabend','Movie night together')],
 ['game','family',80,t('Spieleabend aussuchen','Choose a games night')],
 ['picnic','experience',120,t('Picknick im Grünen','Picnic outdoors')],
 ['trip','experience',250,t('Gemeinsamen Ausflug aussuchen','Choose a day trip')],
 ['museum','experience',200,t('Museum oder Kino besuchen','Visit museum or cinema')],
 ['hobby','hobby',80,t('Eine Stunde Hobbyzeit','An hour of hobby time')],
 ['craft','hobby',120,t('Kreativprojekt starten','Start a craft project')],
 ['meal','food',150,t('Lieblingsessen aussuchen','Choose a favorite meal')],
 ['date','family',200,t('Gemeinsamer Abend zu zweit','Evening together')],
 ['book','goal',250,t('Ein Wunschbuch','A book from the wishlist')],
 ['wish','goal',500,t('Auf einen größeren Wunsch sparen','Save for a bigger wish')],
 ['nature','experience',100,t('Wanderung oder Radtour planen','Plan a hike or bike ride')],
 ['music','hobby',50,t('Musik- oder Gamingzeit','Music or gaming time')],
 ['story','family',30,t('Vorlesegeschichte aussuchen','Choose a bedtime story')],
 ['breakfast','food',100,t('Lieblingsfrühstück','Favorite breakfast')],
 ['ice','food',60,t('Gemeinsam ein Eis essen','Get ice cream together')],
 ['park','experience',60,t('Spielplatz oder Park aussuchen','Choose a playground or park')],
 ['bake','family',90,t('Gemeinsam backen','Bake together')],
 ['playlist','hobby',25,t('Musik für die Autofahrt aussuchen','Choose music for the car ride')],
 ['creative','hobby',75,t('Bastelnachmittag','Craft afternoon')],
 ['quiet','relax',40,t('Eine ungestörte Pause','An uninterrupted break')],
 ['puzzle','family',50,t('Gemeinsam puzzeln','Do a puzzle together')],
 ['plant','goal',180,t('Eine Pflanze aussuchen','Choose a plant')],
 ['photo','experience',80,t('Foto-Spaziergang','Photography walk')],
 ['familyday','experience',300,t('Familientag mit Wunschprogramm','Family day of your choice')],
 ['story','family',40,t('Geschichte oder Vorlesezeit aussuchen','Choose a story or reading time')],
 ['play','family',60,t('Gemeinsame Spielzeit aussuchen','Choose play time together')],
 ['breakfast','food',90,t('Besonderes Frühstück aussuchen','Choose a special breakfast')],
 ['craftkit','goal',180,t('Auf Bastelmaterial sparen','Save for craft supplies')],
 ['garden','hobby',100,t('Zeit im Garten oder für Pflanzen','Time in the garden or with plants')],
 ['creative','hobby',60,t('Malen oder Musik machen','Draw or make music')]
 ].map(([id,category,cost,title])=>({id,category,cost,title}));
}
function rewardsUI(p,t,main){
 if(p.tab!=='rewards'||!p.rewardEnabled?.()||!p.rewardData||!p.data?.self_person||p.demoActive)return;
 const scope=p.platformClient.requestScope(),person=p.data.self_person,session=record(p);if(session.rewardViewScope!==JSON.stringify([scope,person])){session.rewardViewScope=JSON.stringify([scope,person]);session.rewardFilter='all';session.rewardTemplateCategory='';session.rewardTemplateOpen=!p.rewardData.rewards?.length}
 const valid=()=>permitted(p)&&p.tab==='rewards'&&p.data.self_person===person&&p.platformClient.requestScope()===scope&&!p.busy,blank=()=>!p.rewardDraft||(!p.rewardDraft.id&&!p.rewardDraft.title?.trim()&&!p.rewardDraft.description?.trim()&&p.rewardDraft.cost==='100'&&(p.rewardDraft.category||'other')==='other');
 const box=el(p,'details');box.className='reward-template-library';box.open=!!session.rewardTemplateOpen||!!p.rewardDraft&&blank();box.addEventListener('toggle',()=>{if(box.isConnected)session.rewardTemplateOpen=box.open});box.append(el(p,'summary',t('Belohnungsideen auswählen','Choose reward ideas')),el(p,'small',t('Beispiele mit frei anpassbaren Punkten. Erst nach dem Speichern wird eine Belohnung angelegt.','Examples with editable point costs. A reward is created only when saved.')));
 const label=el(p,'label',t('Kategorie','Category')),select=el(p,'select'),all=el(p,'option',t('Alle','All'));all.value='';select.append(all);for(const [id,name] of p.rewardCategories()){const option=el(p,'option',name);option.value=id;select.append(option)}select.value=session.rewardTemplateCategory||'';label.append(select);const grid=el(p,'div');grid.className='reward-template-grid';const render=()=>{grid.replaceChildren();for(const item of rewardTemplates(t('de','en')).filter(x=>!select.value||x.category===select.value)){const button=btn(p,'',()=>{if(valid()&&blank()){p.rewardDraft={id:'',title:item.title,cost:String(item.cost),category:item.category,description:''};p.render();p.shadowRoot.querySelector('[data-reward-field=title]')?.focus()}});button.append(el(p,'strong',item.title),el(p,'small',item.cost+' '+t('Punkte','points')));button.dataset.rewardTemplate=item.id;button.disabled=!blank()||p.busy;grid.append(button)}};select.addEventListener('change',()=>{session.rewardTemplateCategory=select.value;render()});box.append(label,grid);render();
 const balance=main.querySelector('.reward-balance');if(balance)balance.after(box);
 const cards=[...main.querySelectorAll('.reward-card')];if(!cards.length)return;const section=cards[0].closest('section');const filter=el(p,'div');filter.className='reward-filter';const choices=el(p,'select');choices.setAttribute('aria-label',t('Belohnungen filtern','Filter rewards'));for(const [id,name] of [['all',t('Alle Belohnungen','All rewards')],['ready',t('Einlösbar','Ready to redeem')],['favorite',t('Favoriten','Favorites')],...p.rewardCategories()]){const o=el(p,'option',name);o.value=id;choices.append(o)}const empty=el(p,'small',t('Keine passenden Belohnungen.','No matching rewards.'));empty.hidden=true;choices.value=session.rewardFilter||'all';const apply=()=>{session.rewardFilter=choices.value;let visible=0;for(const card of cards){const key=choices.value,show=key==='all'||key==='ready'&&card.dataset.rewardReady==='true'||key==='favorite'&&card.dataset.rewardFavorite==='true'||key===card.dataset.rewardCategory;card.hidden=!show;if(show)visible++}empty.hidden=visible!==0};choices.addEventListener('change',apply);filter.append(choices);section.querySelector('h2')?.after(filter);section.append(empty);apply();
}
function excursionsUI(p,t,main){
 const r=p.privateRecord;if(p.tab!=='family'||p.privateDraft||p.privatePending||!r||r.id!==p.privateId||!p.privateItems?.some(x=>x.id===r.id)||!p.privateEnabled?.()||['tablet','kiosk'].includes(p.getAttribute('data-device-mode')))return;
 const scope=p.platformClient.requestScope(),valid=()=>permitted(p)&&!p.busy&&!p.privatePending&&!p.privateDraft&&p.tab==='family'&&p.privateId===r.id&&p.privateRecord===r&&p.platformClient.requestScope()===scope;
 const section=el(p,'section');section.className='excursion-panel';const head=el(p,'div');head.className='head';head.append(el(p,'h2',t('Freizeit & Ausflüge','Leisure & outings')),btn(p,t('+ Ausflug','+ Outing'),()=>{if(valid())p.privateOpenDraft('event',{kind:'excursion',activity:'other',start:p.privateLocalTime(),heading:t('Ausflug planen','Plan an outing')})},'active'));section.append(head);
 const rows=[...new Map([...(r.rows||[]),...(r.upcoming||[])].filter(x=>x.kind==='excursion').map(x=>[x.id,x])).values()].filter(x=>String(x.occurrence||x.start||'').slice(0,10)>=p.data.today).sort((a,b)=>String(a.start).localeCompare(String(b.start))).slice(0,12);
 if(!rows.length)section.append(el(p,'small',t('Plane Spaziergänge, Wanderungen, Radtouren und Familienausflüge. Komoot ist optional.','Plan walks, hikes, bike rides and family outings. Komoot is optional.')));
 const activities={walk:t('Spaziergang','Walk'),hike:t('Wanderung','Hike'),cycle:t('Radtour','Bike ride'),visit:t('Ausflug','Day trip'),other:t('Aktivität','Activity')};
 for(const row of rows){const card=el(p,'article');card.className='excursion-card';const title=el(p,'div');title.className='head';title.append(el(p,'h3',row.title||t('Ausflug','Outing')),btn(p,t('Bearbeiten','Edit'),()=>{if(valid())p.privateAct('private-edit-event',row.id)}));card.append(title,el(p,'small',[activities[row.activity]||activities.other,p.privateTime(row.occurrence||row.start),row.place].filter(Boolean).join(' · ')));
 const url=directKomootRoute(row.route_url);if(url){const link=el(p,'a',t('Tour in Komoot öffnen','Open tour in Komoot'));link.href=url;link.target='_blank';link.rel='noopener noreferrer';card.append(link)}
 if(row.route_preview)card.append(routePreviewNode(p,t,row.route_preview));
 card.append(excursionWeather(p,t,r,row,valid));
 const packing=Array.isArray(row.packing)?row.packing:[];if(packing.length){const d=el(p,'details');d.append(el(p,'summary',t('Packliste','Packing list')+' · '+packing.filter(x=>x.done).length+'/'+packing.length));for(const [index,item] of packing.entries()){const label=el(p,'label'),check=el(p,'input');check.type='checkbox';check.checked=item.done===true;check.disabled=p.busy;check.addEventListener('change',()=>{if(valid())p.privateWrite({area:'event',action:'toggle_excursion_packing',profile_id:r.id,id:row.id,revision:r.revision,index,done:check.checked});else check.checked=item.done===true});label.append(check,el(p,'span',String(item.name||'')));d.append(label)}card.append(d)}
 section.append(card)}
 const ideas=el(p,'details');ideas.append(el(p,'summary',t('Ideen fürs Wochenende','Weekend ideas')));for(const tpl of outingTemplates(t('de','en')))ideas.append(btn(p,tpl.title,()=>{if(valid()){const start=new Date(),end=new Date(start.getTime()+tpl.minutes*60000);p.privateOpenDraft('event',{kind:'excursion',activity:tpl.activity,title:tpl.title,start:p.privateLocalTime(start.toISOString()),end:p.privateLocalTime(end.toISOString()),packing_text:tpl.packing.join('\n'),heading:t('Ausflug planen','Plan an outing')})}}));section.append(ideas,outingSuggestionUI(p,t,r,valid));
 const sensors=el(p,'details');sensors.append(el(p,'summary',t('Komoot-Sensoren (optional)','Komoot sensors (optional)')),el(p,'small',t('Bereits vorhandene HA-Sensoren, z. B. aus komoot2mqtt. Nur aktuelle Werte, keine automatische Zuordnung zur geplanten Tour.','Existing HA sensors, e.g. from komoot2mqtt. Current values only, not automatically associated with the planned route.')));const values=komootSensorRows(p.platformClient.entityStates('sensor'));if(!values.length)sensors.append(el(p,'small',t('Keine passenden Sensoren gefunden.','No matching sensors found.')));const groups=komootMetricGroups(values),labels={distance:t('Distanz','Distance'),elevation:t('Höhenmeter','Elevation'),speed:t('Geschwindigkeit','Speed'),duration:t('Dauer','Duration'),other:t('Weitere Sensoren','Other sensors')};const grid=el(p,'div');grid.className='komoot-metric-grid';for(const [kind,rows] of Object.entries(groups)){if(!rows.length)continue;const group=el(p,'article');group.append(el(p,'h3',labels[kind]));for(const x of rows){const item=el(p,'div');item.append(el(p,'small',x.name),el(p,'strong',[x.value,x.unit].filter(Boolean).join(' ')));group.append(item)}grid.append(group)}sensors.append(grid);section.append(sensors);
 const profile=main.querySelector('[data-private-select]')?.closest('section');if(profile)profile.after(section);
}
function familyAgendaUI(p,t,main){
 const r=p.privateRecord;if(p.tab!=='family'||p.privateDraft||p.privatePending||!r||r.id!==p.privateId||!p.privateItems?.some(x=>x.id===r.id)||!p.privateEnabled?.())return;
 const section=el(p,'section');section.className='experience-family-agenda';const h=el(p,'div');h.className='head';h.append(el(p,'h2',t('Familienwoche','Family week')),el(p,'small',String(r.name||'')));section.append(h);
 const days=familyAgenda(r,p.data.today,p.hass?.config?.time_zone);for(const {day,rows} of days){const group=el(p,'div');group.className='experience-family-day';group.append(el(p,'h3',new Date(day+'T12:00:00').toLocaleDateString(t('de-DE','en-GB'),{weekday:'short',day:'numeric',month:'short'})));for(const e of rows){const row=el(p,'div');row.className='experience-family-event';row.append(el(p,'strong',String(e.title||p.privateKindName(e.kind))),el(p,'small',p.privateTime(e.occurrence||e.start)));group.append(row)}section.append(group)}
 if(!days.length)section.append(el(p,'small',t('Keine gespeicherten Profiltermine für die nächsten sieben Tage.','No saved profile appointments in the next seven days.')));
 const help=el(p,'details');help.className='family-scope-info';help.append(el(p,'summary',t('Zur Vorschau','About the preview')),el(p,'small',t('Bis zu 12 geladene Termine dieses Profils. Verknüpfte HA-Kalender stehen separat darunter.','Up to 12 loaded appointments from this profile. Linked HA calendars appear separately below.')));section.append(help);
 const actions=el(p,'div');actions.className='experience-quick family-quick-actions';for(const [kind,label] of [['note',t('Notiz','Note')],['packing',t('Packliste','Packing list')],['handover',t('Übergabe','Handover')]]){const b=btn(p,label,()=>{if(!permitted(p)||p.busy||p.privateDraft||p.privateRecord?.id!==r.id||p.privateId!==r.id)return;const now=p.privateLocalTime(new Date().toISOString());p.privateOpenDraft('event',{kind,start:now,heading:label})});b.dataset.familyQuick=kind;const plus=el(p,'span','+');plus.setAttribute('aria-hidden','true');b.prepend(plus);actions.append(b)}section.append(actions);familyOverviewUI(p,t,section);
 const profile=main.querySelector('[data-private-select]')?.closest('section');if(profile)profile.after(section);section.dataset.familyAgenda='true';
}
export function timerRemaining(deadline,now=Date.now()){return Math.max(0,Math.ceil((deadline-now)/1000))}
function stopTimer(r){clearInterval(r.timer);r.timer=null;r.deadline=0;r.finished=false;r.recipe=''}
function kitchen(p,r,t,main){
 const recipe=p.recipeCurrent?.();
 if(p.tab!=='recipes'||!p.recipeCooking||!recipe){if(r.recipe)stopTimer(r);return}
 if(r.recipe&&r.recipe!==recipe.id)stopTimer(r);r.recipe=recipe.id;
 const box=el(p,'section');box.className='experience-cook-timer';box.append(el(p,'h3',t('Küchentimer','Cooking timer')));
 const note=el(p,'small',t('Läuft im geöffneten Kochmodus. Keine garantierte Hintergrundbenachrichtigung.','Runs while cooking mode is open. Background notifications are not guaranteed.'));box.append(note);
 const controls=el(p,'div');controls.className='experience-quick';
 const select=el(p,'select');select.setAttribute('aria-label',t('Minuten','Minutes'));select.dataset.cookTimerMinutes='true';for(const n of [1,2,3,5,10,15,20,30,45,60]){const opt=el(p,'option',n+' min');opt.value=String(n);select.append(opt)}select.value=String(r.minutes);select.disabled=!!r.deadline;select.addEventListener('change',()=>{r.minutes=Number(select.value);r.finished=false;update()});controls.append(select);
 const output=el(p,'strong');output.className='experience-timer-number';output.dataset.cookTimerDisplay='true';output.setAttribute('role','timer');controls.append(output);
 const start=btn(p,t('Starten','Start'),()=>{if(!permitted(p)||!p.recipeCooking||r.deadline)return;r.finished=false;r.deadline=Date.now()+r.minutes*60000;p.render()},'active');start.dataset.cookTimerStart='true';start.disabled=!!r.deadline;controls.append(start);
 const reset=btn(p,t('Zurücksetzen','Reset'),()=>{stopTimer(r);r.recipe=recipe.id;p.render()});reset.dataset.cookTimerReset='true';controls.append(reset);box.append(controls);
 const update=()=>{if(!p.isConnected||!permitted(p)||p.tab!=='recipes'||!p.recipeCooking||p.recipeCurrent()?.id!==r.recipe){stopTimer(r);return}const secs=r.deadline?timerRemaining(r.deadline):r.finished?0:r.minutes*60;output.textContent=String(Math.floor(secs/60)).padStart(2,'0')+':'+String(secs%60).padStart(2,'0');if(r.deadline&&secs===0){r.deadline=0;r.finished=true;clearInterval(r.timer);r.timer=null;p.notice=t('Küchentimer abgelaufen.','Cooking timer finished.');p.render()}};
 clearInterval(r.timer);r.timer=null;update();if(r.deadline)r.timer=setInterval(update,250);
 const target=main.querySelector('.cook-mode');if(target)target.prepend(box)
}
export function wallCounts(data){
 const rows=todaySummary(data);return {tasks:rows.open,shopping:(data.shopping||[]).filter(x=>!x.done).length,meals:data.today_meals?.total??(data.today_meals?.items||[]).length};
}
function wallClock(p,bar,t){const clock=el(p,'time');clock.className='wall-clock';clock.dataset.wallClock=t('de-DE','en-GB');bar.append(clock);updateWallClock(p)}
function updateWallClock(p){const clock=p.shadowRoot?.querySelector('[data-wall-clock]');if(!clock||!permitted(p)||p.ownerDocument.hidden)return;try{clock.textContent=new Intl.DateTimeFormat(clock.dataset.wallClock,{timeZone:p.platformClient.timeZone(),hour:'2-digit',minute:'2-digit'}).format(new Date())}catch{clock.textContent='—'}}
function discreetWall(p,t,main){
 const pref=p.wallPreferences?.();if(!pref?.discreet||p.tab!=='dashboard'||!['tablet','kiosk'].includes(p.getAttribute('data-device-mode'))||p.dashboardDraft)return false;
 // Render only an allowlisted visual summary. This is not an authentication boundary.
 const settings=main.querySelector('.device-settings');main.replaceChildren();if(settings)main.append(settings);
 p.shadowRoot.querySelector('.org-popup')?.remove();
 const section=el(p,'section');section.className='wall-discreet';section.append(el(p,'h2',t('Dein Zuhause','Your home')),el(p,'small',t('Diskrete Ansicht · keine Namen oder Termindetails','Discreet view · no names or event details')));wallClock(p,section,t);
 const counts=wallCounts(p.data),grid=el(p,'div');grid.className='experience-wall-grid';const available=new Set(p.navigationGroups().flatMap(g=>g[3].map(x=>x[0])));for(const [key,label,value] of [['week',t('Offene Aufgaben','Open tasks'),counts.tasks],['shopping',t('Offene Einkäufe','Open shopping items'),counts.shopping],['meals',t('Geplante Mahlzeiten','Planned meals'),counts.meals]])if(available.has(key)){const tile=el(p,'div');tile.className='experience-wall-tile';tile.append(el(p,'strong',String(value)),el(p,'small',label));grid.append(tile)}section.append(grid,btn(p,t('Normale Ansicht','Standard view'),()=>p.setWallDiscreet(false)));main.append(section);updateWallClock(p);return true;
}
function tablet(p,t,main){
 if(p.tab!=='dashboard'||!['tablet','kiosk'].includes(p.getAttribute('data-device-mode'))||p.dashboardDraft)return;
 const bar=el(p,'section');bar.className='experience-tablet';const date=new Date(p.data.today+'T12:00:00');bar.append(el(p,'h2',date.toLocaleDateString(t('de-DE','en-GB'),{weekday:'long',day:'numeric',month:'long'})),el(p,'small',t('Familienübersicht · Zugriff gemäß HA-Konto','Family overview · access according to HA account')));wallClock(p,bar,t);const weatherId=p.wallPreferences?.().weather,state=weatherId?p.platformClient.entityStates('weather')[weatherId]:null;if(state&&state.state!=='unknown'&&state.state!=='unavailable'&&Number.isFinite(state.attributes?.temperature)){const weather=el(p,'p',String(state.attributes.temperature)+' '+String(state.attributes.temperature_unit||'')+' · '+String(state.state));weather.className='wall-weather';bar.append(weather)}
 const actions=el(p,'div');actions.className='experience-quick';const available=new Map(p.navigationGroups().flatMap(g=>g[3]));for(const key of ['week','my-tasks','shopping','meals','family'])if(available.has(key))actions.append(btn(p,available.get(key),()=>go(p,key)));
 actions.append(btn(p,t('Diskrete Ansicht','Discreet view'),()=>p.setWallDiscreet?.(true)));bar.append(actions);const overview=el(p,'div');overview.className='experience-wall-grid';const summary=todaySummary(p.data);if(available.has('my-tasks')||available.has('week')){const tile=el(p,'div');tile.className='experience-wall-tile';tile.append(el(p,'h3',t('Aufgaben heute','Tasks today')+' · '+summary.open));for(const task of summary.next){const row=el(p,'div');row.className='experience-agenda-row';row.append(el(p,'strong',String(task.name||'')),el(p,'small',task.date<p.data.today?t('Überfällig','Overdue'):t('Heute','Today')));tile.append(row)}if(!summary.next.length)tile.append(el(p,'small',t('Keine offenen Aufgaben.','No open tasks.')));overview.append(tile)}if(available.has('meals')){const tile=el(p,'div');tile.className='experience-wall-tile';tile.append(el(p,'h3',t('Heute essen wir','Today’s meals')));for(const item of (p.data.today_meals?.items||[]).slice(0,4))tile.append(el(p,'p',String(item.title||'')));if(!p.data.today_meals?.items?.length)tile.append(el(p,'small',t('Noch nicht geplant.','Not planned yet.')));overview.append(tile)}if(available.has('shopping')){const list=(p.data.shopping||[]).filter(x=>!x.done),section=el(p,'div');section.className='experience-tablet-shopping experience-wall-tile';const h=el(p,'div');h.className='head';h.append(el(p,'h3',t('Offene Einkäufe','Open shopping items')+' · '+list.length),btn(p,t('Einkauf öffnen','Open shopping'),()=>go(p,'shopping')));section.append(h);const items=el(p,'ul');for(const item of list.slice(0,5)){const line=el(p,'li',String(item.name||'')+(item.quantity?' · '+item.quantity:''));items.append(line)}if(items.children.length)section.append(items);else section.append(el(p,'small',t('Keine offenen Artikel.','No open items.')));overview.append(section)}bar.append(overview);main.prepend(bar);updateWallClock(p)
}
const css=String.raw`
.wall-clock{display:block;font-size:clamp(36px,7vw,80px);font-weight:650;font-variant-numeric:tabular-nums;letter-spacing:-.04em}.wall-discreet{padding:clamp(16px,4vw,48px);display:grid;gap:16px;text-align:center}.wall-discreet .experience-wall-tile strong{display:block;font-size:clamp(32px,6vw,60px)}.wall-discreet .experience-wall-tile small{display:block;font-size:clamp(14px,2vw,20px)}.wall-weather{font-size:20px;margin:0}
.shared-family-columns{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:12px}.shared-family-column{min-width:0;border:1px solid var(--line);border-radius:var(--radius-control);padding:12px}.shared-family-column h3{overflow-wrap:anywhere;margin:0 0 8px}
.meal-impact-preview{display:grid;gap:8px;min-width:0;padding:12px;border:1px solid var(--line);border-radius:var(--radius-control);margin-block:12px}.meal-impact-preview p{margin:0;overflow-wrap:anywhere}.meal-impact-preview button{min-height:44px}

/* 0.14: content-first actions, compact profile switch and shopping controls */
.intelligent-row button{white-space:normal;text-align:center;max-width:48%}
.experience-today-quick details>summary,.family-scope-info>summary{cursor:pointer;min-height:44px;display:flex;align-items:center;gap:8px;color:var(--accent);font-weight:600}
.experience-family-profiles>summary{display:flex;align-items:center;gap:10px;min-height:44px}
.experience-family-profiles>summary .experience-avatar{width:32px;height:32px;flex:none;font-size:12px}
.family-scope-info>summary{font-size:var(--font-label)}
.focused-row-actions{flex:none;position:relative;min-width:44px}
.focused-row-actions>summary{display:grid;place-items:center;min-height:44px;min-width:44px;cursor:pointer;border:1px solid var(--line);border-radius:var(--radius-control);list-style:none;font-weight:700}
.focused-row-actions>summary::-webkit-details-marker{display:none}
.focused-row-menu{display:flex;gap:4px;padding-top:4px}
.experience-shopping-focus .shopping-row{flex-wrap:wrap}
.experience-shopping-focus .shopping-row .taskcheck{flex:1 1 50%;min-width:0}
@media(max-width:600px){
 .experience-shopping-focus .shopping-quick{position:sticky;bottom:calc(var(--mobile-bar-height,0px) + env(safe-area-inset-bottom,0px) + 8px);z-index:3;max-height:45dvh;overflow:auto;box-shadow:0 -4px 12px var(--shadow)}
 .experience-shopping-focus .shopping-quick .shopping-field-label{font-size:var(--font-label)}
 .experience-shopping-focus .shopping-quick .shopping-add-line{position:sticky;bottom:0;background:var(--surface);z-index:1}
}

.intelligent-today{border-top:1px solid var(--line);margin-top:var(--space-4);padding-top:var(--space-3)}.intelligent-row{display:flex;align-items:center;justify-content:space-between;gap:var(--space-3);min-height:48px;padding-block:var(--space-1);border-bottom:1px solid var(--line)}.intelligent-row:last-child{border-bottom:0}.intelligent-row strong{min-width:0;overflow-wrap:anywhere;font-weight:600}.intelligent-row button{flex:none;color:var(--accent);border-color:var(--line)}


/* 0.12: visual hierarchy, compact family agenda and focused shopping. */
.experience-today-grid>div{border:0!important;border-radius:0!important;padding:var(--space-3) 0!important}
.experience-today-grid>div+div{border-block-start:1px solid var(--line)!important}
.experience-today-quick{margin-block:var(--space-3) var(--space-4)}
.experience-today-quick .experience-quick{gap:var(--space-2)}
.experience-today-quick .experience-quick button{background:var(--accent-soft);color:var(--ink);border-color:transparent}
.experience-today-counts>div{background:transparent!important;padding:var(--space-2) var(--space-1)}
.experience-today-counts>div+div{border-inline-start:1px solid var(--line);border-radius:0;padding-inline-start:var(--space-2)}
@media(min-width:740px){.experience-today-grid>div+div{border-block-start:0!important;border-inline-start:1px solid var(--line)!important;padding-inline-start:var(--space-3)!important}}
@media(min-width:740px) and (max-width:1099px){.experience-today-grid>div:nth-child(odd){border-inline-start:0!important;padding-inline-start:0!important}}
.experience-shopping-mode{border-color:var(--line);color:var(--accent)}
.experience-shopping-mode[aria-pressed=true]{background:var(--accent);color:var(--onaccent);border-color:var(--accent)}
.experience-shopping-focus .experience-shopping-counts,.experience-shopping-focus .shopping-management,.experience-shopping-focus .experience-journey{display:none!important}
.experience-shopping-focus .shopping-row{min-height:64px}
.experience-shopping-focus .shopping-row .taskcheck{min-height:52px}
.experience-shopping-focus .shopping-row strong{font-size:clamp(16px,4vw,20px)}
.experience-family-profiles>summary{font-weight:600}
.experience-family-profiles .experience-profile-list{gap:var(--space-2)}
.experience-family-agenda .experience-family-event{min-height:44px;align-items:center;gap:var(--space-3)}
.experience-family-agenda .experience-family-day{padding-block:var(--space-1)}
.experience-family-agenda .experience-quick button{border-color:var(--line);color:var(--accent)}
.experience-family-admin{border-top:0!important;margin-top:var(--space-1)!important}
@media(max-width:600px){
 .experience-family-agenda .experience-family-event{flex-wrap:wrap}
 .experience-family-agenda .experience-family-event small{text-align:start}
 .experience-family-agenda .experience-quick button{flex:1 1 92px}
}

.experience-family-overview{border-top:1px solid var(--line);margin-top:var(--space-4);padding-top:var(--space-3)}
.experience-family-overview>.head{align-items:flex-start}
.experience-family-overview .experience-family-event{border-top:1px solid var(--line)}
.experience-family-overview>button{margin-top:var(--space-2)}

.experience-wall-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:var(--space-3);margin-top:var(--space-4)}
.experience-wall-tile{min-width:0;margin:0;padding:var(--space-4);border:1px solid var(--line);border-radius:var(--radius-card);background:var(--soft)}
.experience-wall-tile h3{margin:0 0 var(--space-2);font-size:clamp(17px,2vw,24px)}
.experience-wall-tile p{color:var(--ink);font-size:var(--font-body)}
.experience-wall-tile.experience-tablet-shopping ul{columns:1}
.experience-wall-tile .head{align-items:flex-start}

.experience-family-profiles{padding-block:var(--space-1)}
.experience-family-profiles .experience-profile-list{margin:var(--space-2) 0}
.experience-family-agenda h3{margin:var(--space-2) 0;font-size:var(--font-label);color:var(--muted)}
.experience-family-day{border-top:1px solid var(--line);padding-block:var(--space-2)}
.reward-template-library{padding:12px;border:1px solid var(--line);border-radius:var(--radius-card);background:var(--surface);margin-block:10px}.reward-template-library>summary{cursor:pointer;min-height:44px;display:flex;align-items:center;color:var(--accent);font-weight:650}.reward-template-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,150px),1fr));gap:8px}.reward-template-grid button{display:grid;gap:6px;min-height:64px;text-align:start;white-space:normal;overflow-wrap:anywhere;align-content:space-between}.reward-filter{margin-block:8px}.reward-filter select{width:100%;max-width:320px}.reward-card[hidden]{display:none!important}.reward-card .reward-progress{width:100%;height:8px;accent-color:var(--accent)}.reward-card .reward-actions{display:flex;flex-wrap:wrap;gap:var(--action-gap,8px)}.reward-card .reward-actions button{min-height:44px}.reward-card .reward-actions button[aria-pressed=true]{color:var(--accent)}.excursion-templates{margin-block:10px}.excursion-templates summary{cursor:pointer;min-height:44px;display:flex;align-items:center;color:var(--accent)}.excursion-templates button{min-height:44px;margin:4px 4px 4px 0}.excursion-gpx{display:grid;gap:8px;margin-block:12px}.excursion-route-preview{display:flex;align-items:center;gap:12px;flex-wrap:wrap}.excursion-route-preview svg{width:120px;height:120px;background:var(--soft);border-radius:var(--radius-control);color:var(--accent)}.komoot-metric-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,150px),1fr));gap:8px}.komoot-metric-grid article{padding:10px;border:1px solid var(--line);border-radius:var(--radius-control);min-width:0}.komoot-metric-grid h3{margin:0 0 6px;font-size:14px}.komoot-metric-grid strong,.komoot-metric-grid small{overflow-wrap:anywhere;display:block}.excursion-panel{display:grid;gap:10px;container:excursion / inline-size}.excursion-panel .head>button{min-height:44px}.excursion-panel input:not([type=checkbox]),.excursion-panel select{width:100%;min-width:0;font-size:16px}.excursion-panel details>label{margin-top:8px}.excursion-panel details>div[role=status]{overflow-wrap:anywhere;line-height:1.5}.excursion-panel button{white-space:normal;max-width:100%}@container excursion (max-width:350px){.excursion-card .head{align-items:flex-start}.excursion-card .head h3{flex:1;min-width:0}.excursion-route-preview svg{width:96px;height:96px}.komoot-metric-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}.excursion-panel>.head{margin:0}.excursion-card{display:grid;gap:8px;border:1px solid var(--line);border-radius:var(--radius-control);padding:12px;min-width:0;background:var(--surface)}.excursion-card h3{margin:0;font-size:16px;overflow-wrap:anywhere}.excursion-card .head{margin:0}.excursion-card a{color:var(--accent);min-height:44px;display:flex;align-items:center;font-weight:600}.excursion-card summary,.excursion-panel>details>summary{cursor:pointer;min-height:44px;display:flex;align-items:center;color:var(--accent)}.excursion-card label{display:flex;gap:8px;align-items:center;min-height:44px;margin:0;overflow-wrap:anywhere}.excursion-card input{width:21px;height:21px;flex:none}.excursion-panel>details button{min-height:44px;margin:4px 4px 4px 0}
.experience-family-event{display:flex;align-items:start;justify-content:space-between;gap:var(--space-2);padding:var(--space-1) 0}
.experience-family-event strong{min-width:0;overflow-wrap:anywhere}
.experience-family-event small{text-align:end}
.experience-family-agenda .experience-quick{margin-top:var(--space-3)}

.experience-shopping-editor{padding:var(--space-3)}
.experience-shopping-tools{display:flex;flex-wrap:wrap;gap:0 var(--space-2);align-items:start;margin-top:var(--space-1)}
.experience-shopping-tools>.shopping-extra,.experience-shopping-tools>.experience-shopping-batch{margin:0;flex:1 1 auto;min-width:0}
.experience-shopping-tools>details[open]{flex:1 1 100%}
.experience-shopping-tools>details>summary{min-height:44px;font-size:var(--font-label);font-weight:600;line-height:1.35;color:var(--muted)}
.experience-shopping-tools>.shopping-cancel[hidden]{display:none!important}
.experience-shopping-tools>.shopping-cancel{margin:0}
@media(max-width:600px){.experience-shopping-editor .shopping-add-line .shopping-field-label{font-size:var(--font-label)}.experience-shopping-tools>.shopping-extra,.experience-shopping-tools>.experience-shopping-batch{flex-basis:100%}}

.experience-today-grid{display:grid;grid-template-columns:minmax(0,1fr);gap:var(--space-3);align-items:start}
.experience-today-grid>div{min-width:0;border:1px solid var(--line);border-radius:var(--radius-card-mobile);padding:var(--space-3);margin:0}
.experience-today-grid h3{margin:0 0 var(--space-2)}
.experience-today-grid .head h3{margin:0}
.experience-today-grid .head button{font-size:var(--font-label)}
@media(min-width:740px){.experience-today-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(min-width:1100px){.experience-today-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}

.experience-import-body label.recipe-import,label.recipe-import:has(>.localized-file-control){max-width:100%;width:100%;overflow:visible}.recipe-import>span[hidden]{display:none!important}.localized-file-control{position:relative;display:flex;flex-wrap:wrap;align-items:center;gap:var(--space-2);min-width:0;width:100%;margin-block:var(--space-2)}
.localized-file-control>input[type=file]{position:absolute!important;inset:0 auto auto 0!important;opacity:0;width:1px!important;height:1px!important;min-width:0!important;min-height:0!important;padding:0!important;margin:0!important;clip-path:inset(50%);pointer-events:none;z-index:auto!important}.localized-file-control .localized-file-trigger{cursor:pointer}
.localized-file-trigger{border:1px solid var(--control);border-radius:var(--radius-control);padding:10px 12px;min-height:44px;display:flex;align-items:center;font-size:var(--font-body);color:var(--ink)}
.localized-file-name{min-width:0;flex:1 1 100px;overflow-wrap:anywhere;color:var(--muted);font-weight:400}
.localized-file-control:focus-within .localized-file-trigger{outline:3px solid var(--accent);outline-offset:2px}
.localized-file-control:has(input:disabled){opacity:.55}

.experience-tablet-shopping{margin-top:16px;border-top:1px solid var(--line);padding-top:10px}.experience-tablet-shopping ul{padding-inline-start:24px;margin:6px 0}.experience-tablet-shopping li{padding:6px 0;overflow-wrap:anywhere}.experience-tablet .experience-quick button{min-height:52px}
@media(min-width:740px){:host([data-device-mode=tablet]) .experience-tablet-shopping ul,:host([data-device-mode=kiosk]) .experience-tablet-shopping ul{columns:2;column-gap:24px}.experience-tablet-shopping li{break-inside:avoid}}

.experience-journey{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}.experience-journey button{min-height:44px;flex:1 1 180px}

.experience-device-settings{max-width:760px;margin-inline:auto}.experience-device-settings>.experience-disclosure{margin:var(--space-3) 0;padding:0 var(--space-3);border:1px solid var(--line);border-radius:12px}.experience-device-settings .device-order{min-height:var(--touch-target)}.experience-device-settings .mobile-options{padding-block:var(--space-4)}.experience-device-settings>.device-tools{margin:var(--space-4) 0 0}

.experience-family-admin{border-top:1px solid var(--line);margin-top:12px;padding-top:4px}.experience-family-admin .private-actions{margin-top:8px}.experience-family-admin label.checkline{min-height:44px}.experience-profile-list button[aria-pressed=true]{box-shadow:inset 0 0 0 1px var(--accent)}

.experience-import-dialog{color:var(--ink);background:var(--surface);border:1px solid var(--line);border-radius:20px;padding:0;width:min(560px,calc(100% - 24px));max-width:calc(100% - 24px);max-height:calc(100dvh - 40px);overflow:auto;box-shadow:0 12px 48px var(--shadow)}.experience-import-dialog::backdrop{background:rgba(12,21,30,.42)}.experience-import-dialog>.head{position:sticky;top:0;padding:16px;background:var(--surface);border-bottom:1px solid var(--line);z-index:1}.experience-import-dialog .head h2{margin:0}.experience-import-body{padding:0 16px 16px}.experience-import-body .recipe-import-option{padding:12px 0}.experience-import-body .recipe-import-option+ .recipe-import-option{border-top:1px solid var(--line)}

.experience-disclosure>summary{cursor:pointer;min-height:44px;display:flex;align-items:center;gap:8px;font-weight:650;color:var(--ink)}.experience-disclosure>summary::before{content:'›';color:var(--accent);font-size:20px}.experience-disclosure[open]>summary::before{transform:rotate(90deg)}.experience-shopping-source{padding:0 12px;border:1px solid var(--line);border-radius:12px;background:var(--surface);margin-bottom:10px}.experience-shopping-source>section{border:0;box-shadow:none;padding:0 0 8px;margin:0}.experience-shopping-editor .shopping-add-line{margin-bottom:0}.experience-shopping-counts{margin-top:12px}.experience-shopping-editor .shopping-cancel{min-height:44px}

.ai-image-draft,.ai-image-preview{display:grid;gap:10px;min-width:0}.ai-image-draft img{width:min(100%,400px);aspect-ratio:16/9;object-fit:cover;border-radius:12px}.ai-image-draft button{min-height:44px;white-space:normal}
.today-meal-card{display:grid;grid-template-columns:76px minmax(0,1fr);gap:12px;align-items:start;padding:10px 0;border-top:1px solid var(--line);min-width:0}.today-meal-picture{display:grid;place-items:center;aspect-ratio:1;background:var(--soft);border-radius:12px;overflow:hidden;font-size:30px}.today-meal-picture img{width:100%;height:100%;object-fit:cover}.today-meal-copy{display:grid;gap:5px;min-width:0}.today-meal-copy strong{overflow-wrap:anywhere}.today-meal-featured{grid-template-columns:minmax(0,1fr)}.today-meal-featured .today-meal-picture{aspect-ratio:16/9;max-height:200px}.today-meal-actions{display:flex;flex-wrap:wrap;gap:6px}.today-meal-actions button{min-height:44px;white-space:normal;flex:1 1 120px}.today-meal-copy small{overflow-wrap:anywhere}.today-meal-ingredient{min-height:44px;white-space:normal;margin:6px 0;width:100%}.today-ingredient-summary:empty{display:none}.week-meal-picture{width:48px;flex:0 0 48px;font-size:20px}.meal-entry:has(.week-meal-picture){flex-wrap:wrap;gap:8px}.meal-entry:has(.week-meal-picture)>div:not(.week-meal-picture):not(.meal-actions){flex:1 1 100px;min-width:0}
.experience-agenda{border-top:1px solid var(--line);margin-top:12px;padding-top:8px}.experience-agenda-row{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:8px 0}.experience-agenda-row strong{min-width:0;overflow-wrap:anywhere}.experience-next{margin-bottom:10px}

.experience-shopping-batch{margin-top:8px}.experience-shopping-batch summary{cursor:pointer;min-height:44px;display:flex;align-items:center;color:var(--accent);font-weight:600}.experience-shopping-batch textarea{width:100%;margin:8px 0}.experience-today h3{margin:12px 0 8px;font-size:15px}.experience-today-counts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.experience-today-counts>div{background:var(--soft);border-radius:12px;padding:10px;min-width:0}.experience-today-counts strong{font-size:clamp(20px,5vw,28px);display:block;line-height:1.2;font-variant-numeric:tabular-nums}.experience-today-counts small{overflow-wrap:break-word}.experience-next>div{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:10px 0;border-bottom:1px solid var(--line);min-width:0}.experience-next strong{min-width:0;overflow-wrap:break-word}.experience-next small{text-align:right;flex-shrink:0}.experience-quick{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.experience-quick button{flex:1 1 130px;min-height:44px}.experience-profile-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));gap:8px;margin-top:12px}.experience-profile-list button{display:grid;grid-template-columns:40px minmax(0,1fr) 16px;align-items:center;gap:10px;text-align:left;min-height:62px;padding:10px;border-color:var(--line)}.experience-profile-list button[aria-pressed=true]{background:var(--accent-soft);border-color:var(--accent)}.experience-profile-list button strong{overflow-wrap:break-word}.experience-avatar{width:40px;height:40px;background:var(--accent-soft);color:var(--accent);border-radius:50%;display:grid;place-items:center}.experience-cook-timer .experience-quick select{max-width:100px}.experience-timer-number{font-variant-numeric:tabular-nums;font-size:27px}.experience-tablet h2{font-size:clamp(22px,3vw,34px)}.experience-offline{border-left:3px solid var(--danger);padding:10px 12px;background:var(--surface);margin-bottom:12px;line-height:1.5}
@media(min-width:700px){:host([data-device-mode=tablet]) .dashboard-grid,:host([data-device-mode=kiosk]) .dashboard-grid{grid-template-columns:repeat(auto-fit,minmax(270px,1fr))}}


/* 0.19.6: two independent columns. No empty grid tracks or stretched cards. */
.experience-today{container:today-overview / inline-size;min-width:0}
.experience-calendar-disabled,.today-quick-title{display:none}
.experience-today-grid,.experience-today-grid[data-card-count]{display:grid;grid-template-columns:minmax(0,1fr);gap:12px;align-items:start}
.experience-today-grid>.today-primary,.experience-today-grid>.today-secondary{display:contents;border:0!important;padding:0!important;background:none}
.today-secondary[hidden]{display:none!important}
.today-primary>.experience-today-tasks,.today-secondary>.experience-agenda{min-width:0;margin:0;padding:12px 0;border:0}
.today-secondary>.experience-agenda{border-top:1px solid var(--line)}
.today-primary .experience-today-quick{margin:0}
.today-primary .experience-today-quick details:not([open])+.experience-quick{display:none}
.today-primary .experience-quick button{min-width:0;white-space:normal;overflow-wrap:anywhere}
.today-secondary .intelligent-today{margin:0}
.today-secondary .intelligent-row strong{min-width:0;overflow-wrap:anywhere}
@container today-overview (min-width:680px){
 .experience-today-heading{align-items:center;gap:12px;margin-block-end:16px;flex-wrap:wrap}
 .experience-today-heading>div{min-width:0;flex:1 1 260px}
 .experience-today-heading h2{margin:0 0 4px;font-size:clamp(22px,2.1vw,28px);line-height:1.2;overflow-wrap:anywhere}
 .experience-today-heading>button{flex:none;min-height:44px}
 .experience-today-grid[data-card-count]{grid-template-columns:minmax(0,1.22fr) minmax(0,1fr);gap:16px;align-items:start}
 .experience-today-grid[data-has-secondary="false"]{grid-template-columns:minmax(0,1fr)}
 .experience-today-grid>.today-primary,.experience-today-grid>.today-secondary{display:grid;gap:12px;align-content:start;min-width:0;margin:0}
 .today-primary>.experience-today-tasks,.today-primary>.experience-today-quick,.today-secondary>.experience-agenda,.today-secondary>.intelligent-today{
  display:grid;gap:10px;min-width:0;margin:0;padding:14px;border:1px solid var(--line);border-radius:var(--radius-card-mobile);background:var(--surface);
 }
 .today-primary>.experience-today-tasks{background:color-mix(in srgb,var(--accent-soft) 22%,var(--surface))}
 .experience-today-grid h3{margin:0!important;font-size:16px;line-height:1.35;overflow-wrap:anywhere}
 .experience-today-grid .head{margin:0;gap:8px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between}
 .experience-today-grid .head h3{flex:1 1 90px;min-width:0}
 .experience-today-grid .head button,.intelligent-today .intelligent-row button{flex:none;min-height:44px;max-width:100%;white-space:normal;color:var(--accent);border-color:var(--line)}
 .experience-today-counts{gap:6px;grid-template-columns:repeat(3,minmax(0,1fr))}
 .experience-today-counts>div,.experience-today-counts>div+div{background:var(--surface)!important;border:1px solid var(--line);border-radius:10px;padding:8px!important;display:grid;align-content:start;gap:3px;min-width:0}
 .experience-today-counts strong{font-size:clamp(20px,2vw,26px);line-height:1.15}
 .experience-today-counts small{overflow-wrap:anywhere;line-height:1.35}
 .experience-next{margin:0;display:grid;gap:0}
 .experience-next>div,.experience-agenda-row{padding:8px 0;gap:8px;border-bottom:1px solid var(--line);align-items:flex-start}
 .experience-next>div:last-child,.experience-agenda-row:last-child{border-bottom:0}
 .experience-next strong,.experience-agenda-row strong{min-width:0;overflow-wrap:anywhere;font-weight:600;line-height:1.4}
 .experience-next small,.experience-agenda-row small{flex:0 1 auto;max-width:42%;overflow-wrap:anywhere;text-align:end;line-height:1.4}
 .experience-today-grid p,.today-secondary>.experience-agenda>small{margin:0;line-height:1.5;color:var(--muted)}
 .experience-calendar-disabled,.today-quick-title{display:block}
 .today-primary .experience-today-quick details>summary{display:none}
 /* One action group; wide layouts expose it without opening a disclosure. */
 .today-primary .experience-today-quick details{display:none}
 .today-primary .experience-today-quick details+.experience-quick,.today-primary .experience-today-quick details:not([open])+.experience-quick{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
 .today-primary .experience-today-quick details[open]{padding:0}
 .today-primary .experience-quick button{min-height:44px;margin:0;justify-content:flex-start;text-align:start;padding:8px 10px}
 .today-secondary .intelligent-today{display:grid;grid-template-columns:minmax(0,1fr);gap:0}
 .today-secondary .intelligent-today h3{margin-bottom:6px!important}
 .today-secondary .intelligent-row{display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;align-items:center;min-height:0;padding:10px 0;border:0;border-bottom:1px solid var(--line);border-radius:0;background:none}
 .today-secondary .intelligent-row:last-child{border-bottom:0;padding-bottom:0}
 .today-secondary .intelligent-row strong{flex:1 1 130px;line-height:1.4;font-size:14px}
}
/* 0.19: kitchen workflows are grouped by intent and available content width. */
.kitchen-shopping-page,.kitchen-pantry-page{container:kitchen-page / inline-size}
.shopping-workflow-toolbar{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:start;margin-bottom:8px}
.shopping-workflow-toolbar>.experience-shopping-source{margin:0;min-width:0}
.shopping-workflow-toolbar .experience-shopping-source>summary{min-width:0;overflow-wrap:anywhere;line-height:1.35}
.shopping-workflow-toolbar>.experience-shopping-mode{min-height:44px;margin:0;white-space:nowrap;background:var(--accent);border-color:var(--accent);color:var(--onaccent)}
.shopping-workflow-hint{display:block;margin:0 0 16px;line-height:1.5}
.shopping-workspace,.pantry-workspace{display:grid;grid-template-columns:minmax(0,1fr);gap:16px;align-items:start;min-width:0}
.shopping-workspace-main,.shopping-workspace-side,.shopping-list-content{display:grid;gap:12px;min-width:0;align-content:start}
.shopping-workspace-side[hidden]{display:none}
.shopping-workspace-main>section,.shopping-workspace-side>section,.shopping-list-content>section,.pantry-workspace>section{margin:0;min-width:0}
.shopping-list-content>h2,.shopping-workspace-side h2{margin:0;font-size:var(--font-heading)}
.shopping-list-content>.experience-shopping-counts{margin:0;gap:8px}
.shopping-list-content .shopping-counts section{padding:10px;min-width:0}
.shopping-list-content .shopping-counts small{overflow-wrap:anywhere}
.shopping-empty-actions{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-top:12px}
.shopping-empty-actions button{min-height:44px;white-space:normal}
.shopping-workspace .experience-shopping-tools{display:grid;grid-template-columns:minmax(0,1fr);gap:4px}
.shopping-workspace .experience-shopping-tools>details{min-width:0}
.shopping-workspace .experience-shopping-tools>details>summary{overflow-wrap:anywhere;color:var(--accent)}
.shopping-workspace .shopping-extra>summary,.shopping-workspace .experience-shopping-batch>summary,.shopping-workspace .alltagshub-ai summary,.pantry-advanced>summary,.pantry-history summary{list-style:none;display:flex;align-items:center;gap:8px;min-height:44px;cursor:pointer}
.shopping-workspace .shopping-extra>summary::before,.shopping-workspace .experience-shopping-batch>summary::before,.shopping-workspace .alltagshub-ai summary::before{content:'›';font-size:20px;color:var(--accent)}
.shopping-workspace details[open]>summary::before{transform:rotate(90deg)}
.shopping-workspace summary::-webkit-details-marker{display:none}
.shopping-workspace .alltagshub-ai{display:grid;gap:10px;align-content:start}
.shopping-ai-description,.shopping-ai-example{margin:0;line-height:1.5}
.shopping-workspace .ai-context-trigger{justify-self:start;max-width:100%;margin:0}
.shopping-workspace .shopping-management h2{margin-bottom:8px}
.kitchen-followup{margin-top:16px;padding:16px}
.kitchen-followup h2,.kitchen-followup p{margin:0 0 8px;line-height:1.45}
.kitchen-followup .experience-journey{margin:8px 0 0}
.kitchen-followup .experience-journey button{flex:0 1 auto}
.experience-shopping-focus .shopping-workspace{grid-template-columns:minmax(0,1fr)!important}
.experience-shopping-focus .shopping-workspace-side,.experience-shopping-focus .shopping-list-content>h2,.experience-shopping-focus .shopping-workflow-hint,.experience-shopping-focus .kitchen-followup,.experience-shopping-focus .shopping-empty-actions{display:none!important}
.pantry-workspace .shopping-editor{padding:16px}
.pantry-workspace .shopping-editor>.head{margin-bottom:14px;flex-wrap:wrap;gap:10px}
.pantry-workspace .pantry-core-fields,.pantry-workspace .pantry-advanced-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;align-items:start;margin:0}
.pantry-workspace .pantry-core-fields>label:first-child{grid-column:1/-1}
.pantry-workspace label{min-width:0;overflow-wrap:anywhere;margin:0}
.pantry-workspace input:not([type=checkbox]),.pantry-workspace select{min-width:0;width:100%}
.pantry-advanced{margin:16px 0;border:1px solid var(--line);border-radius:var(--radius-control);padding:0 12px}
.pantry-advanced>summary{overflow-wrap:anywhere}
.pantry-field-group{border-top:1px solid var(--line);padding:12px 0;display:grid;gap:10px}
.pantry-field-group h3,.pantry-field-group small{margin:0;line-height:1.5}
.pantry-field-group>.checkline{min-height:44px;gap:8px}
.pantry-workspace [data-action=pantry-save]{min-height:44px}
.pantry-inventory{display:grid;gap:12px}
.pantry-inventory>h2{margin:0}
.pantry-inventory .pantry-search-toolbar{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);gap:12px;margin:0}
.pantry-inventory .catalog-row{min-width:0;flex-wrap:wrap;gap:12px}
.pantry-inventory .pantry-actions{display:flex;flex-wrap:wrap;gap:8px}
.pantry-inventory .pantry-actions button{min-height:44px;white-space:normal}
.pantry-history{margin-top:16px;padding:12px 16px}
.pantry-history .experience-disclosure{margin:0}
@container kitchen-page (min-width:800px){
 .shopping-workspace{grid-template-columns:minmax(0,1.8fr) minmax(260px,1fr)}
 .shopping-workspace:has(.shopping-workspace-side[hidden]){grid-template-columns:minmax(0,1fr)}
 .pantry-workspace{grid-template-columns:minmax(300px,1fr) minmax(0,1.35fr)}
 .shopping-workflow-toolbar{grid-template-columns:minmax(0,1fr) auto}
}
@container kitchen-page (max-width:450px){
 .pantry-inventory .pantry-search-toolbar{grid-template-columns:minmax(0,1fr)}
 .pantry-workspace .shopping-editor,.pantry-inventory{padding:12px}
 .shopping-workflow-toolbar>.experience-shopping-mode{padding-inline:10px}
 .shopping-workspace .shopping-add-line{gap:8px}
}
/* Compact shopping at phone/container widths. Retain all actions and editor state. */
@container kitchen-page (max-width:600px){
 :host main.kitchen-shopping-page .pageintro{padding:12px 14px;margin-block-end:8px;gap:0}
 :host main.kitchen-shopping-page .pageintro h2{font-size:24px;line-height:1.2;margin:0}
 :host main.kitchen-shopping-page .pageintro :is(.eyebrow,p),.kitchen-shopping-page .shopping-workflow-hint{display:none}
 .kitchen-shopping-page .shopping-workflow-toolbar{margin-block-end:8px;gap:8px;align-items:start}
 .kitchen-shopping-page .shopping-workflow-toolbar>.experience-shopping-mode,.kitchen-shopping-page .shopping-workflow-toolbar .experience-shopping-source>summary{min-height:44px;font-size:14px}
 .kitchen-shopping-page .shopping-workspace,.kitchen-shopping-page .shopping-workspace-main,.kitchen-shopping-page .shopping-list-content{gap:6px}
 :host main.kitchen-shopping-page .shopping-quick{background:var(--surface);padding:10px 12px;border-radius:var(--radius-card-mobile)}
 .kitchen-shopping-page .shopping-add-line .shopping-field-label{font-size:12px;line-height:1.3}
 .kitchen-shopping-page .shopping-add-line input{font-size:16px;min-height:44px}
 .kitchen-shopping-page .shopping-add-line button.active{min-height:44px;font-size:14px;padding-inline:10px}
 .kitchen-shopping-page .shopping-workspace .experience-shopping-tools{grid-template-columns:repeat(2,minmax(0,1fr));gap:0 8px;margin-top:0}
 .kitchen-shopping-page .experience-shopping-tools>details{margin:0;padding:0}
 .kitchen-shopping-page .experience-shopping-tools>details[open],.kitchen-shopping-page .experience-shopping-tools>.shopping-cancel:not([hidden]){grid-column:1/-1}
 .kitchen-shopping-page .experience-shopping-tools>details>summary{font-size:13px;min-height:44px;gap:5px;padding:0}
 .kitchen-shopping-page .shopping-list-content>h2{font-size:18px;line-height:1.25}
 .kitchen-shopping-page .shopping-list-content>.shopping-counts{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
 .kitchen-shopping-page .shopping-list-content .shopping-counts>section{display:flex;align-items:center;justify-content:space-between;gap:4px;padding:6px 10px;margin:0;min-height:36px;border-radius:10px}
 .kitchen-shopping-page .shopping-list-content .shopping-counts>section:last-child{display:none}
 .kitchen-shopping-page .shopping-list-content .shopping-counts small{font-size:11px;line-height:1.25}
 .kitchen-shopping-page .shopping-list-content .shopping-counts b{font-size:17px;line-height:1.2}
 .kitchen-shopping-page .shopping-list-content>section{padding:8px 12px}
 .kitchen-shopping-page .shopping-list-content>section:has(.module-empty){padding-block:4px}
 .kitchen-shopping-page .shopping-list-content .module-empty{padding:4px 0;gap:6px}
 .kitchen-shopping-page .shopping-list-content .module-empty .empty-mark{width:36px;height:36px}
 .kitchen-shopping-page .shopping-list-content .module-empty strong{font-size:15px}
 .kitchen-shopping-page .shopping-empty-actions{display:none}
}

@container kitchen-page (max-width:340px){
 .pantry-workspace .pantry-core-fields,.pantry-workspace .pantry-advanced-fields{grid-template-columns:minmax(0,1fr)}
}

/* 0.19.7: recipe and meal planning use the available workspace, not the viewport. */
.kitchen-recipe-detail-page,.kitchen-meal-page{container:kitchen-wide / inline-size}
.kitchen-recipe-detail-page .recipe-toolbar,.kitchen-recipe-detail-page .recipe-detail-extras{max-width:860px;margin-inline:auto}
.kitchen-recipe-detail-page .recipe-toolbar{display:flex;justify-content:space-between;align-items:center;gap:8px;min-width:0}
.recipe-toolbar-actions{display:flex;gap:8px;align-items:center;flex-wrap:wrap;justify-content:flex-end}
.recipe-toolbar-actions .recipe-tools summary{width:44px;height:44px;box-sizing:border-box}
.kitchen-recipe-detail-page .recipe-detail-extras{display:grid;gap:12px}
.kitchen-recipe-detail-page .recipe-detail-extras>.experience-journey{margin:0}
.kitchen-ai-card{display:grid;gap:10px;min-width:0;align-content:start;margin:0}
.kitchen-ai-card h2,.kitchen-ai-card p,.kitchen-ai-card small{margin:0;line-height:1.5;overflow-wrap:anywhere}
.kitchen-ai-card .ai-context-trigger{justify-self:start;max-width:100%;margin:0}
.kitchen-ai-card details>summary{list-style:none;display:flex;align-items:center;gap:8px;min-height:44px}
.kitchen-ai-card details>summary::before{content:'›';font-size:20px;color:var(--accent)}
.kitchen-ai-card details[open]>summary::before{transform:rotate(90deg)}
.kitchen-ai-card details>summary::-webkit-details-marker{display:none}
.meal-workspace{display:grid;grid-template-columns:minmax(0,1fr);gap:16px;align-items:start}
.meal-workspace-main,.meal-workspace-side{display:grid;gap:12px;min-width:0;align-content:start}
.meal-workspace-side[hidden]{display:none}
.meal-workspace-title{margin:0;font-size:var(--font-heading)}
.meal-workspace-side>section{margin:0;min-width:0;padding:14px}
.meal-workspace-side .head{margin:0 0 8px;gap:8px;align-items:center;flex-wrap:wrap}
.meal-workspace-side .head>div{flex:1 1 150px;min-width:0}
.meal-workspace-side .head h2{margin:0 0 5px}
.meal-workspace-side .head p{margin:0;line-height:1.5}
.meal-workspace-side .head button,.meal-workspace-side .experience-journey button{min-height:44px;max-width:100%;white-space:normal}
.meal-workspace-side .experience-journey{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0 0}
.meal-workspace-side .experience-journey button{flex:1 1 120px}
.meal-workspace-side .private-row{flex-wrap:wrap;min-width:0}
.meal-workspace-side .private-row-actions{flex-wrap:wrap;max-width:100%}
.kitchen-meal-page .meal-grid{grid-template-columns:minmax(0,1fr);gap:10px;min-width:0}
.kitchen-meal-page .meal-day{padding:14px;min-width:0}
.kitchen-meal-page .meal-day .head{gap:8px;align-items:center;margin-bottom:8px}
.kitchen-meal-page .meal-day .head h2{margin:0;min-width:0;overflow-wrap:anywhere}
.kitchen-meal-page .meal-day>p{margin:0;color:var(--muted)}
.kitchen-meal-page .meal-day [data-action=meal-add]{width:44px;height:44px;padding:0;display:grid;place-items:center;flex:none}
.kitchen-meal-page .meal-entry{flex-wrap:wrap}
.kitchen-meal-page .meal-actions{flex-wrap:wrap}
@container kitchen-wide (min-width:700px){
 .kitchen-recipe-detail-page .recipe-toolbar,.kitchen-recipe-detail-page .recipe-detail,.kitchen-recipe-detail-page .recipe-detail-extras{max-width:1160px;width:100%;box-sizing:border-box}
 .kitchen-recipe-detail-page .recipe-detail{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.25fr);gap:14px;align-items:start}
 .kitchen-recipe-detail-page .recipe-detail>section{margin:0;min-width:0;grid-column:1/-1}
 .kitchen-recipe-detail-page .recipe-detail>.recipe-ingredients{grid-column:1}
 .kitchen-recipe-detail-page .recipe-detail>.recipe-preparation{grid-column:2}
 .kitchen-recipe-detail-page .recipe-hero:has(.recipe-images){display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.25fr);align-items:stretch}
 .kitchen-recipe-detail-page .recipe-hero>.recipe-images{display:grid;gap:4px;align-content:start;min-width:0;padding:0}
 .kitchen-recipe-detail-page .recipe-hero .recipe-photo{width:100%;height:auto;max-height:300px;aspect-ratio:4/3;object-fit:cover}
 .kitchen-recipe-detail-page .recipe-hero-body{display:flex;flex-direction:column;justify-content:center;min-width:0;padding:20px;gap:12px}
 .kitchen-recipe-detail-page .recipe-hero h2{font-size:clamp(22px,2.4vw,30px);margin:0;line-height:1.25}
 .kitchen-recipe-detail-page .recipe-hero .recipe-description{margin:0}
 .kitchen-recipe-detail-page .recipe-quick-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}
 .kitchen-recipe-detail-page .recipe-quick-actions button{flex:1 1 112px;min-width:0;white-space:normal}
 .kitchen-recipe-detail-page .recipe-detail-extras{margin-top:14px;grid-template-columns:minmax(0,1fr)}
 .kitchen-meal-page .meal-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
 .kitchen-meal-page .meal-day:last-child:nth-child(odd){grid-column:1/-1}
}
@container kitchen-wide (min-width:940px){
 .meal-workspace{grid-template-columns:minmax(0,1.8fr) minmax(260px,1fr)}
 .meal-workspace:has(.meal-workspace-side[hidden]){grid-template-columns:minmax(0,1fr)}
 .kitchen-meal-page .meal-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
}
@container kitchen-wide (min-width:1400px){
 .kitchen-meal-page .meal-grid{grid-template-columns:repeat(3,minmax(0,1fr))}
 .kitchen-meal-page .meal-day:last-child:nth-child(odd){grid-column:1/-1}
}
@container kitchen-wide (max-width:699px){
 .kitchen-recipe-detail-page .recipe-toolbar,.kitchen-recipe-detail-page .recipe-detail-extras{max-width:860px}
}

/* 0.19.8: meal form with intentional field hierarchy and readable controls. */
.meal-editor{container:meal-editor / inline-size;min-width:0;padding:16px}
.meal-editor>.head{margin:0 0 16px;align-items:center;gap:12px}
.meal-editor>.head h2{margin:0}
.meal-editor .meal-editor-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;align-items:start;margin:0}
.meal-editor-fields label{min-width:0;margin:0}
.meal-editor-fields input:not([type=range]),.meal-editor-fields select,.meal-editor-fields textarea{width:100%;min-width:0;box-sizing:border-box}
.meal-editor-fields .meal-title-field,.meal-editor-fields .meal-note-field{grid-column:1/-1}
.meal-editor-fields .meal-note-field textarea{resize:vertical;min-height:64px}
.meal-portions-field{display:grid;gap:8px;align-content:center;padding:12px;border:1px solid var(--line);border-radius:var(--radius-control);background:var(--soft)}
.meal-portions-heading{display:flex;justify-content:space-between;align-items:center;gap:8px}
.meal-portions-heading strong{font-size:22px;color:var(--accent)}
.meal-portions-field input[type=range]{width:100%;min-width:0;margin:0;height:32px}
.meal-editor .meal-picker{margin:16px 0;padding:12px;border:1px solid var(--line);border-radius:var(--radius-control)}
.meal-editor .meal-picker summary{min-height:32px;cursor:pointer;font-weight:650}
.meal-editor .meal-picker input{width:100%;box-sizing:border-box;margin:8px 0}
.meal-picker-empty{margin:8px 0;line-height:1.5;color:var(--muted)}
.meal-suggestions{display:grid;gap:8px;margin-top:12px;padding-top:12px;border-top:1px solid var(--line);min-width:0}
.meal-suggestions button{white-space:normal;overflow-wrap:anywhere;min-height:44px;text-align:start}
.meal-suggestions .meal-choice{display:grid;gap:4px;justify-items:start;width:100%;min-width:0}
.meal-suggestions small{display:block;color:var(--muted);line-height:1.45;overflow-wrap:anywhere}
.weekly-suggestions{display:grid;gap:12px;min-width:0;padding:16px;border:1px solid var(--line);border-radius:var(--radius-control);margin-block:12px}
.weekly-suggestions .fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,150px),1fr));gap:12px}
.weekly-suggestions .fields>*{min-width:0}.weekly-suggestions input,.weekly-suggestions select{width:100%;min-width:0;box-sizing:border-box}
.weekly-food{min-width:0;min-inline-size:0;border:1px solid var(--line);border-radius:var(--radius-control);padding:12px;display:grid;gap:8px}.weekly-food legend{font-weight:600;max-width:100%;overflow-wrap:anywhere}.weekly-shopping{border-top:1px solid var(--line);padding-top:12px;margin-top:12px}.weekly-shopping summary{cursor:pointer;min-height:44px}.advice-row{display:grid;gap:4px;padding-block:12px;border-bottom:1px solid var(--line);overflow-wrap:anywhere}.advice-row:last-child{border-bottom:0}.advice-row button{justify-self:start;max-width:100%}.household-advice h3{margin:16px 0 4px}.household-advice{max-width:100%;box-sizing:border-box}
.family-progress-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr));gap:12px}.family-progress-item{display:grid;align-content:start;gap:8px;min-width:0;background:var(--soft);border-radius:var(--radius-control);padding:12px;overflow-wrap:anywhere}.family-progress-item h3{margin:0;font-size:var(--font-label)}.family-progress-item strong{font-size:22px}.family-progress-item button{min-height:44px;white-space:normal}.family-progress-item progress{width:100%}
.weekly-suggestions p{margin:0;line-height:1.45}.weekly-suggestions small{display:block;line-height:1.45;color:var(--muted);overflow-wrap:anywhere}
.weekly-suggestions button{white-space:normal;overflow-wrap:anywhere;min-height:44px}.weekly-suggestions .meal-choice{display:grid;gap:4px;justify-items:start;text-align:start;width:100%;margin-top:8px;min-width:0}
.meal-editor-actions{display:flex;justify-content:flex-end;margin-top:16px;padding-top:12px;border-top:1px solid var(--line)}
.meal-editor-actions button{min-height:44px;min-width:120px}
@container meal-editor (max-width:430px){.meal-editor .meal-editor-fields{grid-template-columns:minmax(0,1fr);gap:12px}.meal-editor-actions button{width:100%}}

.food-profile,.meal-generated-recipe,.ai-food-profiles,.ai-local-recipes,.meal-diners{border:1px solid var(--line);border-radius:var(--radius-control);padding:12px;margin:12px 0;min-width:0}
.food-profile h3,.meal-generated-recipe h3,.ai-local-recipes h3{margin:0 0 8px}
.food-profile small,.meal-generated-recipe small,.ai-local-recipes small{display:block;line-height:1.5;margin:0 0 8px}
.food-profile-fields{display:grid!important;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr))!important;gap:12px!important}
.food-profile textarea{width:100%;box-sizing:border-box;resize:vertical;min-height:64px}
.meal-generated-recipe details p{white-space:pre-wrap;overflow-wrap:anywhere}
.meal-generated-recipe summary{min-height:44px;cursor:pointer}
.meal-diners{grid-column:1/-1}
.meal-diners .checkline,.ai-food-profiles .checkline{min-height:44px;margin:0;gap:8px}
.meal-diner-list,.ai-local-results{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}
.ai-local-recipes input{width:100%;min-width:0}
.ai-local-results button,.ai-local-recipes button,.ai-food-profiles button{min-height:44px;white-space:normal;max-width:100%}
`;
export function installExperienceUI(Panel,locale){
 const t=(de,en)=>locale==='de'?de:en,original=Panel.prototype.render,connect=Panel.prototype.connectedCallback,disconnect=Panel.prototype.disconnectedCallback;
 const originalPictures=Panel.prototype.loadRecipePictures;if(typeof originalPictures==='function')Panel.prototype.loadRecipePictures=function(id){const key=JSON.stringify([this.hass?.user?.id,this.accessEpoch,this.pictureEpoch,id,this.recipeCurrent()?.images||[]]);return coalescedRead(this,key,()=>originalPictures.call(this,id))};
 Panel.prototype.connectedCallback=function(){this._experienceNetwork=()=>{if(this.isConnected&&!this.activeDialog)this.render()};this._experienceVisibility=()=>{if(this.ownerDocument.hidden){const r=states.get(this);if(r)delete r.familyOverview;if(this.isConnected&&!this.activeDialog)this.render()}};this.ownerDocument.addEventListener('visibilitychange',this._experienceVisibility);this.ownerDocument.defaultView?.addEventListener('online',this._experienceNetwork);this.ownerDocument.defaultView?.addEventListener('offline',this._experienceNetwork);this._wallClockTick=setInterval(()=>updateWallClock(this),15000);connect.call(this)};
 Panel.prototype.disconnectedCallback=function(){this.ownerDocument.removeEventListener('visibilitychange',this._experienceVisibility);this.ownerDocument.defaultView?.removeEventListener('online',this._experienceNetwork);this.ownerDocument.defaultView?.removeEventListener('offline',this._experienceNetwork);clearInterval(this._wallClockTick);const r=states.get(this);if(r)stopTimer(r);states.delete(this);batchStates.delete(this);pictureReads.delete(this);disconnect.call(this)};
 Panel.prototype.render=function(){const focus=this.shadowRoot?.activeElement?.dataset?.workspaceRoute,oldTab=this.tab;const r=record(this);if(this.tab!=='family'||r.familyOverview&&sharedFamilyScope(this)!==r.familyOverview.scope)delete r.familyOverview;r.disclosures??=Object.create(null);if(!this.activeDialog&&permitted(this))for(const d of this.shadowRoot.querySelectorAll('details[data-experience-disclosure]'))r.disclosures[d.dataset.experienceDisclosure]=d.open;original.call(this);if(this.activeDialog)return;if(!permitted(this)){stopTimer(r);batchStates.delete(this);delete r.shoppingFocus;if(this.demoActive){const main=this.shadowRoot.querySelector('main');if(main){workspaceSidebar(this,t,main,true);this.shadowRoot.append(el(this,'style',PREMIUM_VISUAL_CSS))}}return}if(this.tab!=='shopping'||this.shoppingSource!=='local'){batchStates.delete(this);delete r.shoppingFocus;}const main=this.shadowRoot.querySelector('main');if(!main)return;this.shadowRoot.append(el(this,'style',css));if(discreetWall(this,t,main))return;if(this.ownerDocument.defaultView?.navigator.onLine===false){const notice=el(this,'div',t('Offline – angezeigte Daten können veraltet sein. Änderungen werden nicht zur späteren Übertragung gespeichert.','Offline – displayed data may be stale. Changes are not queued for later transmission.'));notice.className='experience-offline';notice.setAttribute('role','status');main.prepend(notice)}dashboard(this,t,main);familyProgressUI(this,t,main);shopping(this,t,main);nativeImportUI(this,t,main);shoppingLayout(this,t,main);shoppingWorkspace(this,t,main);shoppingFocus(this,t,main);pantryWorkspace(this,t,main);recipeImportDialog(this,t,main);kitchenJourney(this,t,main);mealImpactUI(this,t,main);weekCopyUI(this,t,main);kitchenWideLayout(this,t,main);visualWeekMeals(this,main);deviceLayout(this,t,main);family(this,t,main);familyLayout(this,t,main);familyAgendaUI(this,t,main);excursionsUI(this,t,main);excursionGpxUI(this,t,main);rewardsUI(this,t,main);kitchen(this,r,t,main);tablet(this,t,main);refineOverview(this,t,main);workspaceSidebar(this,t,main);workspaceDashboard(this,t,main);this.shadowRoot.append(el(this,'style',PREMIUM_VISUAL_CSS));if(focus&&oldTab===this.tab){const target=[...main.querySelectorAll('[data-workspace-route]')].find(x=>x.dataset.workspaceRoute===focus);if(target?.getClientRects().length&&!target.disabled)target.focus({preventScroll:true})}};
}
