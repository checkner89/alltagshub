import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import {chromium,webkit} from 'playwright';
const root=new URL('../custom_components/haushalt_planer/static/',import.meta.url);
const fixture={version:'0.9.3',today:'2026-11-29',week:'2026-11-23',calendar_week:'2026-11-23',calendar_mode:'current',calendar_rows:[],rows:[],overdue:[],people:[{id:'p',name:'Alex',days:[0,1,2,3,4,5,6],budget:120,absences:[],reminder:{enabled:false}}],tasks:[{id:'t',name:'Test task',description:'Sample',planned:false}],rooms:[{id:'r',name:'Kitchen'}],next_rows:[],revision:1,preferences:{planned_time:true,actual_time:true,guide_done:true,seasonal_greetings:false},protected:false,settings_unlocked:true,shopping:[{id:'s',name:'Milk',quantity:'1 l',category:'dairy',note:'',done:false}],pantry:[{id:'p1',name:'Rice',quantity:100,minimum:500,unit:'g',category:'pantry',location:'Kitchen',expiry:'',note:''}],maintenance:[],today_meals:{items:[],total:0}};
const server=createServer(async(req,res)=>{try{const path=req.url.split('?')[0];if(path==='/'||path==='/haushalt_planer'){res.setHeader('content-type','text/html');res.end('<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><style>body{margin:0}</style><main id="mount"></main>');return}const ocr=path.match(/^\/ocr\/[\w.-]+\.(js|wasm|gz)$/);if(ocr){res.setHeader('content-type',{js:'text/javascript',wasm:'application/wasm',gz:'application/gzip'}[ocr[1]]);res.end(await readFile(new URL(path.slice(1),root)));return}if(!/^\/(?:panel(?:_(de|en))?|holiday-regions|design-system|premium-design|platform-client|shopping-outbox|task-outbox|task-swap|wall-presence|recipe-stars|cook-plan|basket|early-data|seasonal-greetings|recipe-yield|fuel-chart|shopping-stats|money|units|start|household-tools|photo-text|household-planning|star-hint|year-review|cycle-import|photo-proof|kids-plus|menu-ui|page-head|kids-themes|first-steps|vehicles-ui|device-ui|overview-card|dashboard-cards|calendar-planner|calendar-ui|family-calendar-ui|ai-ui|experience-ui|task-workspace|dashboard-studio|grocery-catalog-off|private-backup-ui|setup-ui|wall-ui|wall-widgets|wall-editor|wall-background|wall-scenes|person-photo|wall-calendar|calendar-privacy|settings-guide|store-badges|progress-ui|design-rules|i18n|i18n-fr|i18n-nl|i18n-pl|i18n-da|i18n-es|i18n-it|i18n-sv|collection-ui|appearance|organization-ui|finance-phase5-ui|mobile-ui|android-route|page-studio|seasonal-scenes|recipe-quantity|task-feedback|guided-tour|guided-tour-copy|kitchen-studio|faq-center|tomorrow-ui|render-pass|look-new|look-pages|look-kids|home-devices|care-ui|room-ui|module-widgets|own-page|qr-scan|server-messages|cycle-ui|pets-ui|pets-card|todos-ui|messages-ui|connected-ui|message-media|moving-ui|points-reset|page-kit|timetable-days|timetable-card|timetable-ui|homeoffice-days|homeoffice-ui|wall-cards|wall-setup|device-memory|form-place|dictation|spoken-words|shopping-tick|scroll-hint|later-pages|badges|school-calendar|vehicle-contract|vehicle-contract-ui|quick-rules|start-state|task-help)\.js$/.test(path))throw Error('missing');res.setHeader('content-type','text/javascript');res.end(await readFile(new URL(path.slice(1),root)))}catch{res.statusCode=404;res.end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port;
const browser=await (process.env.ALLTAGSHUB_BROWSER==='webkit'?webkit:chromium).launch({headless:true,...(process.env.ALLTAGSHUB_CHROMIUM_PATH&&process.env.ALLTAGSHUB_BROWSER!=='webkit'?{executablePath:process.env.ALLTAGSHUB_CHROMIUM_PATH}:{})});
async function demoRoute(page,key){await settledNavigation(page);const dock=page.locator('.mobile-dock');if(await dock.isVisible()){const routeKey=key==='calendar'?'week':key,direct=dock.locator('[data-mobile-nav="'+routeKey+'"]');if(await direct.isVisible())await direct.click();else{await dock.locator('[data-mobile-more]').click();await page.locator('[data-mobile-area="'+routeKey+'"]').click()}assert.equal(await page.evaluate(()=>window.panel.demoPage),key);return}const sidebar=page.locator('.workspace-sidebar');if(await sidebar.isVisible()){const target=sidebar.locator('[data-workspace-route="'+key+'"]');if(await target.count()){if(!await target.isVisible())await target.locator('xpath=ancestor::details').locator('summary').click();await target.click();return}}const button=page.locator('.demo-nav [data-action="demo-page"][data-id="'+key+'"]');if(!await button.isVisible())await page.locator('.demo-nav details').filter({has:page.locator('[data-action="demo-page"][data-id="'+key+'"]')}).locator('summary').click();await button.click()}
async function open(page,lang,dark,withMobile=false){await page.goto(url);await page.evaluate(async({fixture,lang,dark,withMobile})=>{const {HaushaltPanel}=await import('/panel_'+lang+'.js');if(withMobile){const {installMobileUI}=await import('/mobile-ui.js');installMobileUI(HaushaltPanel,lang);fixture={...fixture,access:{role:'admin',managed:false,restricted:false,others:true,person_id:'',actions:[]}}}customElements.define('alltagshub-test',HaushaltPanel);const p=document.createElement('alltagshub-test');window.panel=p;window.calls=[];p.data=structuredClone(fixture);p.dashboardLoaded=true;p.dashboardInitialized=true;p.hass={user:withMobile?{id:'responsive-fixture',is_admin:true}:{is_admin:true},states:{},services:{notify:{}},themes:{darkMode:dark},config:{time_zone:'Europe/Berlin'},callWS:async v=>{window.calls.push(v);if(v.type.endsWith('/get'))return structuredClone(fixture);if(v.type.endsWith('/dashboard'))return p.dashboardDefault();if(v.type.endsWith('/recipe_read'))return {items:[],total:0,page:0};if(v.type.endsWith('/meal_read'))return {items:[]};if(v.type.endsWith('/change'))return structuredClone(fixture);throw Error('Unexpected mocked request '+v.type)}};document.getElementById('mount').append(p)}, {fixture,lang,dark,withMobile})}
// Browser resize delivery and ResizeObserver callbacks may arrive after setViewportSize.
// Phone pictures need the phone navigation, which the light fixtures do not load on their own.
async function phonePicture(page,lang){
 await page.evaluate(async lang=>{const p=window.panel,{installMobileUI}=await import('/mobile-ui.js');installMobileUI(p.constructor,lang);p.data.access??={role:'admin',managed:false,restricted:false,others:true,person_id:'',actions:[]};if(p._hass)p._hass={...p._hass,user:{id:'picture-fixture',...p._hass.user,is_admin:true}};p.render()},lang);
 await page.evaluate(()=>window.scrollTo(0,0));await settledNavigation(page);
}
async function settledNavigation(page){
 // A resize reaches innerWidth before the layout. Measuring in between mixes both sizes.
 const size=page.viewportSize();
 if(size)await page.waitForFunction(w=>innerWidth===w&&document.documentElement.clientWidth<=w,size.width);
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 await page.waitForFunction(async()=>{
  const p=window.panel,root=p?.shadowRoot,dock=root?.querySelector('.mobile-dock');
  if(!dock)return true;
  const {phoneViewport}=await import('/mobile-ui.js');
  const mobile=phoneViewport(p),layout=p.hasAttribute('data-mobile-layout');
  return mobile===layout&&(getComputedStyle(dock).display!=='none')===mobile;
 });
}
// From 17:00 the home page also reads tomorrow's appointments. Tests that count requests must not depend on the hour they run at.
async function noon(page){await page.clock.setFixedTime(new Date(new Date().toISOString().slice(0,10)+'T11:00:00Z'))}
// The wall settings are a list of displays with pages behind it. Every name is one tap: 'default', 'content', 'look' and so on.
async function wallPages(wall,...path){await wall.locator('.wall-setup').waitFor();for(const key of path)await wall.locator('[data-wall-open="'+key+'"]').click()}
// The general settings are grouped in areas. Tests of a single group open them first; the areas have a test of their own.
async function openAreas(page){await page.evaluate(()=>{for(const area of window.panel?.shadowRoot.querySelectorAll('[data-settings-area]')||[])area.open=true})}
async function route(page,a){if(a==='catalog'&&!await page.locator('[data-workspace-route="catalog"],[data-mobile-area="catalog"]').count()&&await page.locator('.workspace-sidebar,.mobile-dock').count()){await route(page,'my-tasks');const pages=page.locator('.task-pages [data-action="catalog"]');
 // The bare test panel has the menus but not the task pages.
 if(await pages.count())await pages.click();else await page.evaluate(()=>{const p=window.panel;p.tab='catalog';p.render()});await page.waitForFunction(()=>window.panel.tab==='catalog'&&!window.panel.busy);return}await settledNavigation(page);const dock=page.locator('.mobile-dock');if(await dock.isVisible()){const direct=dock.locator('[data-mobile-nav="'+a+'"]');if(await direct.isVisible())await direct.click();else {await dock.locator('[data-mobile-more]').click();await page.locator('[data-mobile-area="'+a+'"]').click()}}else if(await page.locator('.workspace-sidebar').isVisible()&&await page.locator('.workspace-sidebar [data-workspace-route="'+a+'"]').count()){const target=page.locator('.workspace-sidebar [data-workspace-route="'+a+'"]');if(!await target.isVisible())await target.locator('xpath=ancestor::details').locator('summary').click();await target.click()}else{const selector='nav [data-action="'+a+'"]';const target=page.locator(selector);if(!await target.isVisible()){await target.evaluate(el=>el.closest('details').querySelector('summary').click())}await target.click()}await page.waitForFunction(()=>!window.panel.busy);if(a==='edit-general')await openAreas(page)}
async function openMoreViews(page){const f=page.locator('.calendar-event-filter').first();if(await f.count()&&!(await f.evaluate(n=>n.open)))await f.locator(':scope>summary').click()}
async function openCalendarManagement(page){await page.waitForFunction(()=>!window.panel.busy&&!window.panel.activeDialog&&!window.panel.hasActiveEditor());{const m=page.locator('.calendar-more-menu>summary');if(await m.count()&&!(await page.locator('.calendar-more-menu').evaluate(n=>n.open)))await m.click()}await page.locator('[data-calendar-manage]').click();await page.waitForFunction(()=>window.panel.hass.user.is_admin?window.panel.tab==='settings'&&window.panel.editTab==='ai':!!window.panel.shadowRoot.querySelector('.device-settings'));const group=page.locator('[data-settings-group="calendar-link"]');if(await group.count()&&await group.getAttribute('open')===null)await group.locator(':scope > summary').click();const settings=page.locator('.calendar-settings');await settings.waitFor();if(await settings.evaluate(el=>el.tagName==='DETAILS'&&!el.open))await settings.locator('summary').click();await page.locator('[data-native-calendar]').first().waitFor();}
async function closeCalendarManagement(page){if(await page.locator('.settings-exit').count())await page.locator('.settings-exit').click();else await page.locator('.device-settings-heading button').click();await page.waitForFunction(()=>window.panel.tab==='week'&&!window.panel.busy);await page.locator('[data-calendar-manage]').waitFor({state:'attached'});}
async function openFamilyCalendar(page,lang){await page.goto(url);await page.evaluate(async({fixture,lang})=>{const {HaushaltPanel}=await import('/panel_'+lang+'.js');const {installFamilyCalendarUI}=await import('/family-calendar-ui.js');installFamilyCalendarUI(HaushaltPanel,lang);customElements.define('alltagshub-test',HaushaltPanel);const p=document.createElement('alltagshub-test');window.panel=p;window.calls=[];const today=new Date().toISOString().slice(0,10),future=new Date(Date.now()+86400000).toISOString(),end=new Date(Date.now()+90000000).toISOString();const data={...structuredClone(fixture),today,week:today,access:{role:'admin',managed:false,restricted:false,actions:[]},preferences:{...fixture.preferences,family_enabled:true}};p.data=data;p.dashboardLoaded=true;p.dashboardInitialized=true;p.hass={user:{id:'family-fixture',is_admin:true},locale:{language:lang},states:{'calendar.school':{state:'off',attributes:{friendly_name:lang==='de'?'Schule':'School'}}},services:{notify:{}},config:{time_zone:'Europe/Berlin'},callWS:async v=>{window.calls.push(v);if(v.type.endsWith('/get'))return structuredClone(data);if(v.type.endsWith('/calendar_read'))return {events:[{calendar:'calendar.school',start:future,end,summary:lang==='de'?'Elternabend · Beispiel':'Parent meeting · sample'}],failed:[]};if(v.type.endsWith('/private')){if(v.payload.action==='list')return [{id:'school',name:'Leo',profile_type:'child'},{id:'other',name:'Other',profile_type:'personal'}];if(v.payload.action==='detail')return {id:v.payload.id,name:v.payload.id==='school'?'Leo':'Other',profile_type:v.payload.id==='school'?'child':'personal',can_manage:true,revision:0,rows:[],upcoming:[],organization:{},page:0,page_size:40,total:0};throw Error('Unexpected private mutation')}if(v.type.endsWith('/dashboard'))return p.dashboardDefault();throw Error('Unexpected mocked request '+v.type)}};document.getElementById('mount').append(p);p.tab='family';p.privateId='school';p.privateItems=[{id:'school',name:'Leo',profile_type:'child'}];p.privateRecord={id:'school',name:'Leo',profile_type:'child',can_manage:true,revision:0,rows:[],upcoming:[],organization:{open_count:0,overdue_count:0,grade_count:0},page:0,page_size:40,total:0};p.render()},{fixture,lang})}
async function openAI(page,lang,tab='recipes'){await page.goto(url);await page.evaluate(async({fixture,lang,tab})=>{const {HaushaltPanel}=await import('/panel_'+lang+'.js');const {installAIUI}=await import('/ai-ui.js');installAIUI(HaushaltPanel,lang);customElements.define('alltagshub-test',HaushaltPanel);const p=document.createElement('alltagshub-test');window.panel=p;window.calls=[];const data={...structuredClone(fixture),access:{role:'admin',managed:false,restricted:false,actions:[]},preferences:{...fixture.preferences,ai_enabled:true,ai_text_entity:'ai_task.example',family_enabled:true}};p.data=data;p.dashboardLoaded=true;p.dashboardInitialized=true;p.hass={user:{id:'ai-fixture',is_admin:true},locale:{language:lang},states:{'ai_task.example':{entity_id:'ai_task.example',state:'unknown',attributes:{friendly_name:lang==='de'?'Beispiel-KI (Test)':'Sample AI (test)'}}},services:{notify:{}},config:{time_zone:'Europe/Berlin'},callWS:async v=>{window.calls.push(v);if(v.type.endsWith('/get'))return structuredClone(data);if(v.type.endsWith('/recipe_read'))return {items:[],total:0,page:0};if(v.type.endsWith('/meal_read'))return {items:[]};if(v.type.endsWith('/dashboard'))return p.dashboardDefault();if(v.type.endsWith('/private')){if(v.payload.action==='list')return [{id:'personal',name:'Personal',profile_type:'personal'}];if(v.payload.action==='detail')return {id:'personal',name:'Personal',profile_type:'personal',revision:0,can_manage:true,rows:[],upcoming:[],organization:{},page:0,page_size:40,total:0}}if(v.type.endsWith('/ai_draft')){const mode=v.payload.mode,tr=(a,b)=>lang==='de'?a:b;return {mode,draft:({recipe:{title:tr('Tomatenpasta','Tomato pasta'),servings:'2',ingredients:tr('200 g Pasta\n2 Tomaten','200 g pasta\n2 tomatoes'),instructions:tr('Pasta kochen.\nTomaten hinzufügen.','Cook pasta.\nAdd tomatoes.'),notes:''},meals:{suggestions:[{title:tr('Gemüsereis','Vegetable rice'),note:tr('Mit Gemüse','With vegetables')}]},meal_recipes:{suggestions:[{title:tr('Gemüsereis','Vegetable rice'),note:'',servings:'2',ingredients:'200 g Rice',instructions:'Cook rice',description:'Quick dinner',prep_time:'5 min',cook_time:'10 min',categories:['Dinner']}]},shopping:{items:[{name:tr('Tomaten','Tomatoes'),quantity:'2'}]},todos:{items:[{title:tr('Unterlagen vorbereiten','Prepare documents'),note:''}]},daily_brief:{items:[{title:'Fixture briefing',note:'Review open tasks'}]}})[mode]}}throw Error('Unexpected mocked request '+v.type)}};document.getElementById('mount').append(p);p.tab=tab;if(tab==='family'){p.privateId='personal';p.privateItems=[{id:'personal',name:'Personal',profile_type:'personal'}];p.privateRecord={id:'personal',name:'Personal',profile_type:'personal',can_manage:true,revision:0,rows:[],upcoming:[],organization:{},page:0,page_size:40,total:0}}p.render()},{fixture,lang,tab})}
async function generateAI(page,source){await page.locator('.alltagshub-ai .ai-main').evaluate(d=>{d.open=true});await page.locator('[data-ai-text]').fill(source);await page.locator('[data-ai-generate]').click();await page.locator('[data-dialog-confirm]').click();await page.locator('[data-ai-adopt]').first().waitFor()}
// The page takes over a new width with the next frame. Before that, the arrangement of the old width is still there.
const adapted=page=>page.evaluate(async()=>{for(let i=0;i<2;i++)await new Promise(r=>requestAnimationFrame(()=>r()))});
async function noOverflow(page){const result=await page.evaluate(()=>{const p=window.panel,s=p.shadowRoot,main=s.querySelector('main'),nav=s.querySelector('nav');return {page:document.documentElement.scrollWidth-window.innerWidth,main:main.scrollWidth-main.clientWidth,nav:nav?nav.scrollWidth-nav.clientWidth:0,navDetails:nav&&nav.scrollWidth>nav.clientWidth+2?{width:nav.clientWidth,display:getComputedStyle(nav).display,viewport:innerWidth,children:[...nav.children].map(e=>({label:e.querySelector('summary')?.textContent||e.textContent?.slice(0,40),width:e.clientWidth,scroll:e.scrollWidth,open:e.open,rect:e.getBoundingClientRect().toJSON()}))}:null,offenders:main.scrollWidth>main.clientWidth+2?[...main.querySelectorAll('*')].filter(e=>e.getBoundingClientRect().right>main.getBoundingClientRect().right+2&&!(e.parentElement&&e.parentElement.getBoundingClientRect().right>main.getBoundingClientRect().right+2)).slice(0,5).map(e=>e.tagName+'.'+String(e.className||'').trim().replace(/\s+/g,'.')+'['+(e.dataset?.action||'')+'] w='+Math.round(e.getBoundingClientRect().width)+' minW='+getComputedStyle(e).minWidth+' parent='+String(e.parentElement?.className||'')+' text='+(e.textContent||'').trim().slice(0,30)+' css='+(()=>{const c=getComputedStyle(e),q=getComputedStyle(e.parentElement);return JSON.stringify({d:c.display,w:c.width,ml:c.marginLeft,mr:c.marginRight,pos:c.position,gc:c.gridColumn,bs:c.boxSizing,pd:q.display,pw:q.width,ppl:q.paddingLeft,pgtc:q.gridTemplateColumns,pct:q.containerType,left:Math.round(e.getBoundingClientRect().left),pleft:Math.round(e.parentElement.getBoundingClientRect().left)})})()):[],viewport:innerWidth}});assert.ok(result.page<=2&&result.main<=2&&result.nav<=2,JSON.stringify(result));assert.equal(await page.evaluate(()=>/\[object |undefined|NaN/.test(window.panel.shadowRoot.querySelector('main')?.innerText||'')),false,'no left-over from the code in the text')}
try{
 for(const lang of ['de','en'])for(const dark of [false,true])await test(lang+' single task workspace 075 quick date and project search '+(dark?'dark':'light'),async()=>{
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,colorScheme:dark?'dark':'light'});
  try{
   await openAI(page,lang,'projects');
   await page.evaluate(async({lang,dark})=>{
    const p=window.panel,{installExperienceUI}=await import('/experience-ui.js');installExperienceUI(p.constructor,lang);
    p.hass.themes={darkMode:dark};p.data.today='2026-12-14';p.data.week='2026-12-14';p.data.calendar_week='2026-12-14';p.data.self_person='p';
    p.data.rooms=[{id:'r',name:'Kitchen'},{id:'r2',name:'Guest WC'}];p.data.tasks=Array.from({length:99},(_,i)=>({id:'task-'+i,name:'Fixture task '+i,planned:false,priority:'normal',project:'',checklist:[]}));
    p.data.projects=[{name:'Kitchen',total:12,done:1,open:2,unscheduled:9,tasks:Array.from({length:12},(_,i)=>({id:'task-'+i,name:i===0?'Clean oven':i===1?'Finished task only':'Kitchen task '+i,done:i===1,scheduled:i<3,priority:i===6?'high':'normal',due_date:i===2?'2026-12-13':i===0?'2026-12-14':''}))},{name:'Garden',total:1,done:1,open:0,unscheduled:0,tasks:[{id:'task-20',name:'Plant herbs',done:true,scheduled:true}]}];
    const request=p.request.bind(p);p.request=async(type,payload)=>{if(type==='change'&&payload.action==='configure'){window.savedQuick=structuredClone(payload);return {...structuredClone(p.data),tasks:payload.tasks,revision:p.data.revision+1}}return request(type,payload)};p.tab='projects';p.render();
   },{lang,dark});
   assert.equal(await page.locator('.project-card').count(),2);assert.equal(await page.locator('.project-card').first().locator('.project-item').count(),5);
   const sort=page.locator('[data-project-sort]');
   await sort.selectOption('priority');assert.ok(await page.locator('.project-card').first().locator('.project-item').first().getByText('Kitchen task 6',{exact:true}).isVisible());
   await sort.selectOption('due');assert.ok(await page.locator('.project-card').first().locator('.project-item').first().getByText('Kitchen task 2',{exact:true}).isVisible());
   await sort.selectOption('default');
   const kitchen=page.locator('.project-card').first();
   assert.equal(await kitchen.locator('.project-deadline-summary .overdue').count(),1);
   assert.equal(await kitchen.locator('.project-deadline-summary .today').count(),1);
   await page.locator('[data-project-status]').selectOption('overdue');
   assert.equal(await page.locator('.project-card').count(),1);assert.equal(await page.locator('.project-item').count(),1);
   assert.ok(await page.locator('.project-item').getByText('Kitchen task 2',{exact:true}).isVisible());
   await page.locator('[data-project-status]').selectOption('today');
   assert.equal(await page.locator('.project-item').count(),1);assert.ok(await page.locator('.project-item').getByText('Clean oven',{exact:true}).isVisible());
   await page.locator('[data-project-search]').fill('task 2');assert.equal(await page.locator('.project-card').count(),0);
   await page.locator('[data-action="project-reset"]').click();
   const more=page.locator('[data-action="project-preview-toggle"][data-id="Kitchen"]');
   const less=page.locator('[data-action="project-preview-collapse"][data-id="Kitchen"]');
   await more.click();assert.equal(await page.locator('.project-card').first().locator('.project-item').count(),10);
   assert.equal(await more.evaluate(el=>el.getRootNode().activeElement===el),true);
   assert.ok(await less.isVisible());await less.click();assert.equal(await page.locator('.project-card').first().locator('.project-item').count(),5);
   assert.equal(await more.evaluate(el=>el.getRootNode().activeElement===el),true);
   await more.click();await more.click();assert.equal(await page.locator('.project-card').first().locator('.project-item').count(),12);
   assert.equal(await more.count(),0);assert.equal(await less.evaluate(el=>el.getRootNode().activeElement===el),true);
   await less.click();assert.equal(await page.locator('.project-card').first().locator('.project-item').count(),5);
   for(const width of [320,390,768,1280]){await page.setViewportSize({width,height:900});await noOverflow(page)}
   await page.setViewportSize({width:390,height:844});
   await page.locator('[data-project-search]').fill('finished task only');
   const openFilter=page.locator('[data-project-status]');await openFilter.selectOption('open');assert.equal(await page.locator('.project-card').count(),0);assert.equal(await openFilter.evaluate(el=>el.getRootNode().activeElement===el),true);
   await page.locator('[data-action="project-reset"]').click();
   await page.locator('[data-project-search]').fill('OVEN');assert.equal(await page.locator('.project-card').count(),1);
   await page.locator('[data-project-search]').fill('task 6');assert.ok(await page.locator('.project-item').getByText('Kitchen task 6',{exact:true}).isVisible());
   await page.locator('[data-action="project-reset"]').click();
   await page.locator('[data-project-status]').selectOption('done');assert.equal(await page.locator('.project-card').count(),1);assert.ok(await page.locator('.project-card').getByText('Garden',{exact:true}).isVisible());
   await page.locator('[data-action="project-reset"]').click();
   const folder=new URL('../assets/screenshots/',import.meta.url);await mkdir(folder,{recursive:true});
   if(process.env.ALLTAGSHUB_CAPTURE==='1'){await phonePicture(page,lang);await page.screenshot({path:new URL(lang+'-tasks-projects-'+(dark?'dark':'light')+'.png',folder).pathname,animations:'disabled'})};
   await page.locator('[data-action="project-quick-task"][data-id="Kitchen"]').click();
   const form=page.locator('.quick-task-editor');await form.waitFor();assert.equal(await form.locator('input:not([type=checkbox])').count(),2);
   await form.locator('.task-room-picker>summary').click();await form.locator('[data-task-room="r"]').check();await form.locator('[data-task-room="r2"]').check();await form.locator('.task-room-picker>summary').click();
   await form.locator('[data-action="save"]').click();assert.equal(await page.evaluate(()=>window.savedQuick),undefined);
   const name=form.locator('[data-field="name"]');await name.fill('Clean worktop');
   const tomorrow=form.locator('[data-action="quick-task-date"][data-id="tomorrow"]'),today=form.locator('[data-action="quick-task-date"][data-id="today"]');
   await tomorrow.click();assert.equal(await tomorrow.getAttribute('aria-pressed'),'true');assert.equal(await name.inputValue(),'Clean worktop');
   await today.click();assert.equal(await today.getAttribute('aria-pressed'),'true');assert.equal(await name.inputValue(),'Clean worktop');
   if(dark)await form.locator('[data-quick-task-custom-date]').fill('2026-12-20');
   const assignee=form.locator('[data-field="fixed"]');assert.ok(await assignee.isVisible());assert.equal(await assignee.inputValue(),'p');await assignee.selectOption('');assert.equal(await page.evaluate(()=>window.panel.draft.tasks.find(x=>x.id===window.panel.taskFocusId).fixed),'');await assignee.selectOption('p');
   for(const width of [320,390,768,1280]){await page.setViewportSize({width,height:900});await noOverflow(page)}
   await page.setViewportSize({width:390,height:844});
   if(process.env.ALLTAGSHUB_CAPTURE==='1'){await phonePicture(page,lang);await page.screenshot({path:new URL(lang+'-tasks-quick-'+(dark?'dark':'light')+'.png',folder).pathname,animations:'disabled'})};
   await name.press('Enter');await page.waitForFunction(()=>!!window.savedQuick);
   const payload=await page.evaluate(()=>window.savedQuick),task=payload.tasks.at(-1);
   assert.equal(payload.tasks.length,100);assert.equal(task.name,'Clean worktop');assert.equal(task.project,'Kitchen');assert.equal(task.mode,'once');assert.equal(task.due_date,dark?'2026-12-20':'2026-12-14');assert.equal(task.fixed,'p');assert.equal(task.minutes,15);assert.deepEqual(task.room_ids,['r','r2']);
   assert.deepEqual(payload.tasks.slice(0,99).map(t=>t.id),Array.from({length:99},(_,i)=>'task-'+i));
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])for(const dark of [false,true])await test(lang+' Dashboard Studio edit, sizes, options, undo and device layouts '+(dark?'dark':'light'),async()=>{
  const page=await browser.newPage({viewport:{width:1280,height:920},screen:{width:390,height:844},hasTouch:true,colorScheme:dark?'dark':'light'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  try{
   await openAI(page,lang,'dashboard');
   await page.evaluate(async lang=>{const p=window.panel,{installMobileUI}=await import('/mobile-ui.js'),{installExperienceUI}=await import('/experience-ui.js');installMobileUI(p.constructor,lang);installExperienceUI(p.constructor,lang);
    const d=p.data,de=lang==='de';d.people=[{id:'p',name:'Alex',days:[0,1,2,3,4,5,6],budget:120,absences:[],reminder:{enabled:false}},{id:'q',name:'Mia',days:[0,1,2,3,4,5,6],budget:60,absences:[],reminder:{enabled:false}}];
    d.rows=[{id:'r1',task:'t',name:de?'Wäsche waschen':'Do the laundry',person:'p',date:d.today,done:false},{id:'r2',task:'t',name:de?'Pflanzen gießen':'Water the plants',person:'q',date:d.today,done:false},{id:'r3',task:'t',name:de?'Spülmaschine ausräumen':'Empty the dishwasher',person:'p',date:d.today,done:true},{id:'r4',task:'t',name:de?'Bad putzen':'Clean the bathroom',person:'p',date:'2026-11-30',done:false}];
    d.overdue=[{id:'r5',task:'t',name:de?'Altpapier rausbringen':'Take out the paper',person:'q',date:'2026-11-27',done:false}];
    d.shopping=[{id:'s1',name:de?'Milch':'Milk',done:false},{id:'s2',name:de?'Äpfel':'Apples',quantity:'1 kg',done:false},{id:'s3',name:'Brot',done:true}];
    d.today_meals={items:[{id:'m1',title:de?'Kürbissuppe':'Pumpkin soup',slot:'lunch',servings:2},{id:'m2',title:de?'Ofengemüse':'Roast vegetables',slot:'dinner',servings:4}],total:2};
    p.dashboardLayout=p.dashboardDefault();const request=p.request.bind(p);p.request=async (type,payload)=>{if(type==='dashboard'&&payload?.action==='save'){window.savedStudio=structuredClone(payload.layout);return window.savedStudio}return request(type,payload)};p.render()},lang);
   const folder=new URL('../assets/screenshots/',import.meta.url);await mkdir(folder,{recursive:true});
   const shot=async name=>{if(process.env.ALLTAGSHUB_CAPTURE==='1')await page.screenshot({path:new URL(lang+'-studio-'+name+'-'+(dark?'dark':'light')+'.png',folder).pathname,animations:'disabled'})};
   const ids=()=>page.locator('.studio-widget').evaluateAll(nodes=>nodes.map(x=>x.dataset.studioKey));
   // Normal mode: classic start page and a single quiet entry point.
   const customize=page.locator('[data-studio-edit]');await customize.waitFor();
   assert.equal(await page.locator('.studio-grid').count(),0);assert.equal(await page.locator('.studio-editbar').count(),0);
   await customize.click();
   await page.locator('.studio-editbar').waitFor();assert.equal(await page.locator('.studio-grid[data-studio-editing="true"]').count(),1);
   const tasks=page.locator('.studio-widget[data-studio-key="tasks"]');
   await tasks.locator('[data-studio-size-option="xl"]').click();
   assert.equal(await tasks.getAttribute('data-studio-size'),'xl');
   assert.equal(await page.evaluate(()=>window.panel.shadowRoot.activeElement?.dataset.studioFocus),'size-tasks-xl');
   await page.locator('[data-studio-undo]').click();assert.equal(await tasks.getAttribute('data-studio-size'),'l');
   await tasks.locator('[data-studio-size-option="xl"]').click();
   // Library: grouped, searchable, a second task widget with its own options.
   await page.locator('[data-studio-panel="library"]').click();
   const panel=page.locator('.studio-panel');await panel.waitFor();
   assert.ok(await panel.locator('.studio-library-group').count()>=3);
   await panel.locator('[data-studio-search]').fill(lang==='de'?'Vorräte':'Pantry');
   assert.equal(await panel.locator('.studio-library-item').count(),1);
   await panel.locator('[data-studio-search]').fill('');
   await panel.locator('[data-studio-add="tasks"]').click();
   assert.ok(!(await panel.locator('[data-studio-add="tasks"]').isDisabled()),'tasks can be added more than once');
   assert.ok(await panel.locator('[data-studio-add="calendar"]').isDisabled());
   const second=page.locator('.studio-widget[data-studio-key="tasks-2"]');await second.waitFor();
   await page.locator('.studio-panel-close').click();
   await second.locator('[data-studio-settings]').click();
   const options=second.locator('.studio-options');await options.waitFor();
   await options.locator('select').first().selectOption('all');
   await second.locator('.studio-options select').nth(2).selectOption('3');
   assert.match(await second.getAttribute('aria-label'),lang==='de'?/Aufgaben/:/Tasks/);
   // Keyboard reordering on the grip.
   const before=await ids();
   await page.locator('.studio-widget[data-studio-key="calendar"] [data-studio-grip]').focus();await page.keyboard.press('ArrowUp');
   const after=await ids();assert.equal(after.indexOf('calendar'),before.indexOf('calendar')-1);
   await page.waitForFunction(()=>/osition \d/.test(window.panel.shadowRoot.querySelector('[data-studio-live]')?.textContent||''));
   // Audit 0.70: navigation must preserve the open layout draft.
   await page.evaluate(()=>window.panel.shadowRoot.querySelector('nav [data-action="shopping"]').click());
   assert.equal(await page.evaluate(()=>window.panel.tab),'dashboard');
   assert.deepEqual(await ids(),after);
   // Presets are offered but only replace the draft.
   await page.locator('[data-studio-panel="presets"]').click();assert.ok(await page.locator('[data-studio-preset]').count()>=5);await page.locator('[data-studio-panel="presets"]').click();
   await noOverflow(page);await shot('desktop-edit');
   await page.locator('[data-studio-done]').click();
   await page.waitForFunction(()=>window.savedStudio?.studio?.desktop?.length>0);
   const desktop=await page.evaluate(()=>window.savedStudio.studio.desktop);
   assert.deepEqual(desktop.find(x=>x.key==='tasks-2').settings,{person:'all',limit:3});
   assert.equal(desktop.find(x=>x.id==='tasks'&&!x.key).size,'xl');
   assert.equal(await page.locator('.studio-controls,.studio-editbar').count(),0);
   assert.ok(await page.locator('.studio-widget[data-studio-key="tasks"] input[data-toggle="r1"]').count()===1);
   assert.equal(await page.locator('.studio-widget[data-studio-key="tasks-2"] .studio-row').count(),3);
   await noOverflow(page);await shot('desktop');
   // Phone: generated from the desktop layout until it is customized, XL becomes L.
   await page.setViewportSize({width:390,height:844});await settledNavigation(page);await page.evaluate(()=>{window.panel.notice='';window.panel.render()});
   await page.locator('.studio-grid[data-studio-device="mobile"]').waitFor();
   assert.equal(await page.locator('.studio-widget[data-studio-key="tasks"]').getAttribute('data-studio-size'),'l');
   assert.equal(await page.evaluate(()=>window.savedStudio.studio.mobile),undefined);
   await noOverflow(page);await shot('mobile');
   await page.locator('[data-studio-edit]').click();await page.locator('.studio-editbar').waitFor();
   const sel=page.locator('.studio-widget[data-studio-key="shopping"] .studio-size-select');assert.ok(await sel.isVisible());await sel.selectOption('s');
   await page.locator('.studio-widget[data-studio-key="calendar"] .studio-size-select').selectOption('s');
   const order=await ids();
   await page.evaluate(()=>{
    const root=window.panel.shadowRoot,source=root.querySelectorAll('.studio-widget')[0].querySelector('[data-studio-grip]'),target=root.querySelectorAll('.studio-widget')[1];
    let captured=false;source.setPointerCapture=()=>{captured=true};source.hasPointerCapture=()=>captured;source.releasePointerCapture=()=>{captured=false};
    const a=source.getBoundingClientRect(),b=target.getBoundingClientRect(),send=(type,x,y)=>source.dispatchEvent(new PointerEvent(type,{bubbles:true,composed:true,pointerType:'touch',pointerId:7,isPrimary:true,clientX:x,clientY:y,cancelable:true}));
    send('pointerdown',a.left+5,a.top+5);send('pointermove',b.left+b.width/2,b.top+b.height/2);send('pointercancel',b.left+b.width/2,b.top+b.height/2);
    send('pointerdown',a.left+5,a.top+5);send('pointermove',b.left+b.width/2,b.top+b.height/2);send('pointerup',b.left+b.width/2,b.top+b.height/2);
   });
   assert.deepEqual(await ids(),[order[1],order[0],...order.slice(2)]);
   await noOverflow(page);await shot('mobile-edit');
   // Transfer: copy, export, invalid and valid import, all inside the draft.
   await page.locator('[data-studio-panel="more"]').click();
   await page.locator('[data-studio-transfer-source]').selectOption('desktop');await page.locator('[data-studio-transfer-copy]').click();
   assert.equal(await page.locator('.studio-widget[data-studio-key="tasks"]').getAttribute('data-studio-size'),'l');
   const download=page.waitForEvent('download');await page.locator('[data-studio-transfer-export]').click();assert.equal((await download).suggestedFilename(),'alltagshub-dashboard-layout.json');
   const file=page.locator('[data-studio-transfer-file]');
   await file.setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{"version":99}')});
   await page.locator('[data-studio-transfer-status]').waitFor();
   await file.setInputFiles({name:'layout.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({format:'alltagshub-dashboard-layout',version:1,widgets:[{id:'tasks',size:'m'},{id:'shopping',size:'s'}]}))});
   await page.waitForFunction(()=>window.panel.shadowRoot.querySelector('[data-studio-key="tasks"]')?.dataset.studioSize==='m');
   assert.deepEqual(await ids(),['tasks','shopping']);
   await noOverflow(page);await shot('mobile-transfer');
   await page.locator('[data-studio-cancel]').click();
   assert.equal(await page.evaluate(()=>window.savedStudio.studio.mobile),undefined);
   await page.locator('[data-studio-edit]').click();await page.locator('.studio-widget[data-studio-key="calendar"] .studio-size-select').selectOption('s');await page.locator('[data-studio-done]').click();
   await page.waitForFunction(()=>Array.isArray(window.savedStudio?.studio?.mobile));
   assert.deepEqual(await page.evaluate(()=>window.savedStudio.studio.desktop),desktop);
   await noOverflow(page);
   assert.deepEqual(errors,[]);
  }finally{await page.close()}
 });
 // 0.69.0: automated WCAG 2 A/AA check (axe-core) of the main pages and the start page editor.
 for(const [width,height] of [[1280,900],[390,844]])for(const dark of [false,true])await test('accessibility: no WCAG A/AA violations '+width+(dark?' dark':' light'),async()=>{
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<600,colorScheme:dark?'dark':'light'});
  try{
   await openAI(page,'de','dashboard');
   await page.evaluate(async()=>{const p=window.panel,{installExperienceUI}=await import('/experience-ui.js'),{installMobileUI}=await import('/mobile-ui.js');installMobileUI(p.constructor,'de');installExperienceUI(p.constructor,'de');p.render()});
   await page.addScriptTag({path:new URL('../node_modules/axe-core/axe.min.js',import.meta.url).pathname});
   const found={};
   for(const view of ['dashboard','week','shopping','meals','recipes','pantry','maintenance','my-tasks','studio','studio-edit']){
    await page.evaluate(view=>{const p=window.panel;if(view.startsWith('studio')){p.tab='dashboard';p.dashboardLayout={...p.dashboardDefault(),studio:{desktop:[{id:'tasks',size:'l'},{id:'calendar',size:'m'},{id:'shopping',size:'m'},{id:'meals',size:'s'},{id:'family',size:'m'},{id:'hints',size:'m'},{id:'quick',size:'m'}],mobile:[{id:'tasks',size:'l'},{id:'shopping',size:'s'},{id:'meals',size:'s'},{id:'quick',size:'m'}]}}}else p.tab=view;p.render()},view);
    if(view==='studio-edit'){await page.locator('[data-studio-edit]').click();await page.locator('[data-studio-panel="library"]').click();await page.locator('.studio-widget [data-studio-settings]').first().evaluate(b=>b.click())}
    const violations=await page.evaluate(async()=>(await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa']}})).violations.filter(v=>!['document-title','html-has-lang'].includes(v.id)).map(v=>v.id+': '+v.nodes.slice(0,2).map(n=>JSON.stringify(n.target)).join(' ')));
    if(violations.length)found[view]=violations;
   }
   assert.deepEqual(found,{});
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])await test(lang+' Dashboard Studio weather, collection, budget and note widgets',async()=>{
  const page=await browser.newPage({viewport:{width:1280,height:920}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  try{
   await openAI(page,lang,'dashboard');
   await page.evaluate(async lang=>{const p=window.panel,{installExperienceUI}=await import('/experience-ui.js');installExperienceUI(p.constructor,lang);
    const de=lang==='de',tomorrow=new Date(p.data.today+'T12:00:00');tomorrow.setDate(tomorrow.getDate()+1);const day=tomorrow.toISOString().slice(0,10);
    p.hass.states={...(p.hass.states||{}),'weather.home':{entity_id:'weather.home',state:'partlycloudy',attributes:{friendly_name:de?'Zuhause':'Home',temperature:7.4,temperature_unit:'°C',humidity:81,wind_speed:12,wind_speed_unit:'km/h'}},'calendar.waste':{entity_id:'calendar.waste',state:'off',attributes:{friendly_name:de?'Abfall':'Waste',message:de?'Papiertonne':'Paper bin',start_time:day+' 06:00:00'}}};
    p.data.shopping_budget={month:'2026-11',spent_cents:21450,budget_cents:40000,remaining_cents:18550,entries:[],count:3};
    p.dashboardLayout={...p.dashboardDefault(),studio:{desktop:[{id:'weather',size:'s'},{id:'waste',size:'s',settings:{entity:'calendar.waste'}},{id:'budget',size:'m'},{id:'notes',size:'m',settings:{text:de?'Oma Geburtstag am Samstag':'Grandma birthday on Saturday'}}]}};
    const request=p.request.bind(p);p.request=async(type,payload)=>{if(type==='dashboard'&&payload?.action==='save'){window.saved=structuredClone(payload.layout);return window.saved}return request(type,payload)};p.render()},lang);
   const grid=page.locator('.studio-grid');await grid.waitFor();
   const weather=page.locator('[data-studio-key="weather"]');assert.match(await weather.textContent(),/7 °C/);assert.match(await weather.textContent(),lang==='de'?/Teils bewölkt/:/Partly cloudy/);
   assert.match(await page.locator('[data-studio-key="waste"]').textContent(),lang==='de'?/Morgen.*Papiertonne/:/Tomorrow.*Paper bin/);
   assert.match(await page.locator('[data-studio-key="budget"]').textContent(),/185/);
   assert.match(await page.locator('[data-studio-key="notes"]').textContent(),lang==='de'?/Oma/:/Grandma/);
   await noOverflow(page);
   if(process.env.ALLTAGSHUB_CAPTURE==='1')await page.screenshot({path:new URL('../assets/screenshots/'+lang+'-studio-widgets.png',import.meta.url).pathname,animations:'disabled'});
   // A second note with its own text, edited through the gear; exported files never contain note text.
   await page.locator('[data-studio-edit]').click();await page.locator('[data-studio-panel="library"]').click();
   await page.locator('[data-studio-add="notes"]').click();await page.locator('.studio-panel-close').click();
   const second=page.locator('[data-studio-key="notes-2"]');await second.locator('[data-studio-settings]').click();
   await second.locator('textarea').fill('Milch holen');await second.locator('textarea').blur();
   await page.waitForFunction(()=>window.panel.shadowRoot.querySelector('[data-studio-key="notes-2"] .studio-note')?.textContent==='Milch holen');
   await page.locator('[data-studio-panel="more"]').click();
   const download=page.waitForEvent('download');await page.locator('[data-studio-transfer-export]').click();
   const text=await (await download).createReadStream().then(s=>new Promise(r=>{let d='';s.on('data',c=>d+=c);s.on('end',()=>r(d))}));
   assert.doesNotMatch(text,/Milch|Oma|Grandma/);assert.match(text,/calendar\.waste/);
   await page.locator('[data-studio-done]').click();await page.waitForFunction(()=>window.saved?.studio?.desktop?.some(x=>x.key==='notes-2'&&x.settings?.text==='Milch holen'));
   assert.deepEqual(errors,[]);
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])for(const dark of [false,true])await test(lang+' Dashboard Studio wall tablet template '+(dark?'dark':'light'),async()=>{
  const page=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,colorScheme:dark?'dark':'light'});
  try{
   await openAI(page,lang,'dashboard');
   await page.evaluate(async lang=>{const p=window.panel,{installDeviceUI}=await import('/device-ui.js'),{installExperienceUI}=await import('/experience-ui.js');
    localStorage.setItem('alltagshub:device:v1:'+p.hass.user.id,JSON.stringify({mode:'kiosk',theme:'system'}));
    installDeviceUI(p.constructor,lang);installExperienceUI(p.constructor,lang);p.dashboardLayout={...p.dashboardDefault(),studio:{desktop:[{id:'tasks',size:'xl'}]}};
    const request=p.request.bind(p);p.request=async(type,payload)=>{if(type==='dashboard'&&payload?.action==='save'){window.savedWall=structuredClone(payload.layout);return window.savedWall}return request(type,payload)};p.render()},lang);
   const toolbar=page.locator('.studio-toolbar');
   assert.equal(await toolbar.getAttribute('data-studio-device'),'kiosk');
   await page.locator('[data-studio-edit]').click();await page.locator('[data-studio-panel="presets"]').click();
   await page.locator('[data-studio-preset="wall"]').click();
   await page.locator('[data-studio-done]').click();
   await page.waitForFunction(()=>window.savedWall?.studio?.kiosk?.length>0);
   assert.deepEqual(await page.evaluate(()=>window.savedWall.studio.desktop),[{id:'tasks',size:'xl'}]);
   assert.equal(await page.locator('.experience-tablet .experience-wall-grid').count(),0);
   assert.equal(await page.locator('.studio-wall-header [data-wall-clock]').count(),1);
   const clock=page.locator('.studio-wall-header [data-wall-clock]');assert.ok(await clock.isVisible());assert.match(await clock.textContent(),/\d{2}:\d{2}/);await page.waitForFunction(()=>{const root=window.panel.shadowRoot,clock=root.querySelector('.studio-wall-header [data-wall-clock]'),header=root.querySelector('header');if(!clock)return false;const b=clock.getBoundingClientRect();return b.top>=(header?.getBoundingClientRect().bottom||0)-1&&b.bottom<=innerHeight});
   const clockBox=await clock.boundingBox(),gridBox=await page.locator('.studio-grid').boundingBox();assert.ok(clockBox.y<gridBox.y&&clockBox.y+clockBox.height<=768,'Wall clock must be fully visible above the grid and below the sticky header');
   await noOverflow(page);
   if(process.env.ALLTAGSHUB_CAPTURE==='1')await page.screenshot({path:new URL('../assets/screenshots/'+lang+'-studio-kiosk-'+(dark?'dark':'light')+'.png',import.meta.url).pathname,animations:'disabled'});
   await page.locator('.studio-wall-header button').filter({hasText:lang==='de'?'Diskrete Ansicht':'Discreet view'}).click();
   await page.locator('.wall-discreet').waitFor();
   assert.equal(await page.locator('.studio-grid,.experience-today,.studio-toolbar').count(),0);
   await page.locator('.wall-discreet button').click();
   await page.locator('.studio-grid[data-studio-device="kiosk"]').waitFor();await noOverflow(page);
  }finally{await page.close()}
 });
 if(process.env.ALLTAGSHUB_CAPTURE==='1')await test('marketplace screenshots',async()=>{
   const folder=new URL('../assets/screenshots/',import.meta.url);await mkdir(folder,{recursive:true});
   for(const lang of ['de','en']){
     const page=await browser.newPage({viewport:{width:1280,height:920},deviceScaleFactor:1,colorScheme:'light'});
     try{await open(page,lang,false);await page.evaluate(()=>window.panel.startDemo());
       for(const key of ['dashboard','calendar','tasks','shopping','pantry','meals','maintenance','projects','challenges','rewards','family','finance']){await demoRoute(page,key);await page.screenshot({path:new URL(lang+'-'+key+'.png',folder).pathname,animations:'disabled'});}
       await page.setViewportSize({width:430,height:1000});await page.evaluate(async lang=>{const p=window.panel;p.endDemo();const {installExperienceUI}=await import('/experience-ui.js');const {installPrivateBackupUI}=await import('/private-backup-ui.js');installExperienceUI(p.constructor,lang);installPrivateBackupUI(p.constructor,lang);p.hass.user.id='docs-family-fixture';p.data.access={role:'admin',managed:false,restricted:false,actions:[]};p.tab='family';p.data.preferences.family_enabled=true;const local=lang==='de',tr=(a,b)=>local?a:b,when='2026-12-01T10:00:00+01:00';const event=(id,kind,fields)=>({id,kind,start:when,end:when,note:'',...fields});p.privateId='school';p.privateItems=[{id:'school',name:'Leo',profile_type:'child'},{id:'parent',name:'Erika',profile_type:'senior'},{id:'personal',name:tr('Meine Aufgaben','My tasks'),profile_type:'personal'}];const grade=event('g1','grade',{subject:tr('Mathematik','Mathematics'),title:tr('Klassenarbeit','Exam'),grade:local?'2+':'B+'}),todo=event('t1','homework',{title:tr('Lesetagebuch fertigstellen','Finish reading journal'),subject:tr('Deutsch','English'),done:false}),meeting=event('e1','parent_meeting',{title:tr('Elternabend','Parent meeting'),occurrence:'2026-12-03T19:00:00+01:00'});p.privateRecord={id:'school',name:'Leo',profile_type:'child',can_manage:true,revision:0,organization:{open_count:1,overdue_count:0,open_todos:[todo],recent_grades:[grade],grade_count:1,homework_plan:{total:1,overdue:0,planned_minutes:25,items:[{...todo,due_day:'2026-12-01',study_day:'2026-11-30',study_minutes:25}]}},rows:[grade,todo,meeting],upcoming:[meeting],page:0,page_size:40,total:3};p.render()},lang);await phonePicture(page,lang);await page.screenshot({path:new URL(lang+'-family-school-mobile.png',folder).pathname,animations:'disabled',fullPage:false});
       await page.evaluate(lang=>{const p=window.panel;p.privateClear();p.tab='recipes';p.recipeSelected='sample';p.recipeDetail={...p.recipeBlank(),id:'sample',title:lang==='de'?'Pasta mit Tomaten':'Tomato pasta',yield:'2',totalTime:'25 min',categories:['Pasta'],ingredients:lang==='de'?'600 g Pasta\n2 Tomaten\n1 EL Olivenöl':'600 g pasta\n2 tomatoes\n1 tbsp olive oil',instructions:lang==='de'?'Pasta kochen.\nMit Tomaten und Olivenöl vermengen.':'Cook the pasta.\nMix with tomatoes and olive oil.'};p.recipeServings=7/3;p.render()},lang);await page.evaluate(()=>window.scrollTo(0,0));await page.screenshot({path:new URL(lang+'-recipe-mobile.png',folder).pathname,animations:'disabled',fullPage:false});await page.locator('.recipe-step-list').scrollIntoViewIfNeeded();await page.screenshot({path:new URL(lang+'-recipe-steps-mobile.png',folder).pathname,animations:'disabled',fullPage:false});
     }finally{await page.close()}
     const live=await browser.newPage({viewport:{width:1280,height:920},deviceScaleFactor:1,colorScheme:'light'});
     try{
       await live.goto(url);
       await live.evaluate(async ({fixture,lang})=>{
         await import('/panel.js');
         const h=document.createElement('haushalt-planer-panel-v049'),de=lang==='de',tr=(a,b)=>de?a:b;
         const now=new Date(),date=n=>{const d=new Date(now);d.setDate(d.getDate()+n);return d.toISOString().slice(0,10)};
         const data={...fixture,today:date(0),calendar_meals:[{id:'sample-agenda-meal',date:'2026-11-25',title:tr('Gemüsesuppe','Vegetable soup'),slot:'dinner'}],inventory:[{id:'sample1',name:tr('Kaffeemaschine','Coffee machine'),category:'appliance',room_id:'r',room_name:tr('Küche','Kitchen'),brand:'Example',model:'A100',serial:'DEMO-001',purchase_date:'2026-01-15',warranty_until:date(20),note:tr('Regelmäßig entkalken','Descale regularly'),documents:[{name:tr('Rechnung','Invoice'),reference:tr('Ordner Haushalt','Home folder')}],version:1}],household_reminders:[{id:'rem1',title:tr('Pakete abholen','Collect parcels'),date:date(0),time:'18:00',note:'',done:false,version:1},{id:'rem2',title:tr('Filter bestellen','Order filters'),date:date(4),time:'',note:'',done:false,version:1}],access:{role:'admin',managed:false,restricted:false,others:true,person_id:'',actions:['configure','toggle','actual','move','reassign','swap','skip','inventory_add','inventory_edit','inventory_delete','inventory_maintenance','reminder_add','reminder_edit','reminder_delete','reminder_done']}};
         data.rows=[{id:'docs-task1',name:tr('Pflanzen gießen','Water plants'),date:date(0),person:'p',minutes:10,done:true},{id:'docs-task2',name:tr('Küche aufräumen','Tidy the kitchen'),date:date(0),person:'p',minutes:15,done:false},{id:'docs-task3',name:tr('Wäsche zusammenlegen','Fold laundry'),date:date(0),person:'p',minutes:10,done:false}];
         data.shopping=[{id:'docs-shop1',name:tr('Milch','Milk'),quantity:'1 l',category:'dairy',note:'',done:false},{id:'docs-shop2',name:tr('Tomaten','Tomatoes'),quantity:'500 g',category:'produce',note:'',done:false},{id:'docs-shop3',name:tr('Nudeln','Pasta'),quantity:'500 g',category:'pantry',note:'',done:false}];
         const recipes=[{id:'pasta',title:tr('Spinat-Pilz-Pasta','Spinach mushroom pasta'),yield:'2',totalTime:'15 min',categories:['Pasta'],images:[],favorite:true},{id:'soup',title:tr('Tomatensuppe mit Basilikum','Tomato and basil soup'),yield:'4',totalTime:'30 min',categories:[tr('Suppe','Soup')],images:[],favorite:false},{id:'rice',title:tr('Gemüsereis','Vegetable rice'),yield:'2',totalTime:'25 min',categories:[],images:[],favorite:false}];
         data.today_meals={items:[{id:'sample-meal',title:recipes[0].title,slot:'dinner',servings:2,base_servings:0,recipe_id:'pasta',recipe_available:true}],total:1};
         h.hass={user:{id:'docs-fixture',is_admin:true},locale:{language:lang},themes:{darkMode:false},states:{'calendar.home':{entity_id:'calendar.home',state:'off',attributes:{friendly_name:tr('Familie','Family')}},'calendar.work':{entity_id:'calendar.work',state:'off',attributes:{friendly_name:tr('Termine','Appointments')}}},services:{notify:{}},config:{time_zone:'Europe/Berlin'},callWS:async v=>{if(v.type.endsWith('/get'))return structuredClone(data);if(v.type.endsWith('/dashboard'))return {start:'dashboard',order:[],visible:[],person:''};if(v.type.endsWith('/recipe_read')){if(v.payload.action==='detail'){const recipe=recipes.find(x=>x.id===v.payload.id);if(!recipe)throw Error('Unknown fixture recipe');return structuredClone({text:'',ingredients:'200 g pasta',instructions:'Cook',notes:'',link:'',prepTime:'',cookTime:'',nutrition:'',wantToCook:false,...recipe})}if(v.payload.action==='meal_cards')return {items:recipes.filter(x=>v.payload.ids.includes(x.id)).map(x=>({id:x.id,time:x.totalTime,image:''}))};return {items:recipes,total:recipes.length,page:0}};if(v.type.endsWith('/meal_read')){if(v.payload.action==='today_ingredients')return {missing:1,manual:0,matched:2};return {items:[]}};if(v.type.endsWith('/calendar_read'))return {events:[{calendar:'calendar.home',start:'2026-11-25',end:'2026-11-26',summary:tr('Familienausflug','Family outing')},{calendar:'calendar.work',start:'2026-11-26T08:00:00+01:00',end:'2026-11-26T09:00:00+01:00',summary:tr('Termin','Appointment')}],failed:[]};throw Error('Unexpected mocked request '+v.type)}};
         document.getElementById('mount').append(h);window.host=h;
       },{fixture,lang});
       await live.waitForFunction(()=>window.host.innerPanel?.data&&!window.host.innerPanel.busy);
       await live.evaluate(()=>window.panel=window.host.innerPanel);
       const shot=async (key,anchor)=>{await settledNavigation(live);await live.evaluate(anchor=>{if(anchor)window.panel.shadowRoot.querySelector(anchor)?.scrollIntoView({block:'start',behavior:'instant'});else window.scrollTo(0,0)},anchor||null);await live.screenshot({path:new URL(lang+'-'+key+'.png',folder).pathname,animations:'disabled',fullPage:false})};
       await route(live,'inventory');await live.locator('.organization-view').waitFor();await shot('inventory');
       await route(live,'notifications');await live.locator('.organization-view').waitFor();await shot('notifications');
       await route(live,'week');await openCalendarManagement(live);await live.locator('[data-native-calendar="calendar.home"]').check();await live.locator('[data-native-calendar="calendar.work"]').check();await closeCalendarManagement(live);await live.locator('.calendar-event').first().waitFor();await shot('calendar-live');await live.setViewportSize({width:430,height:1000});await live.locator('[data-action="select-day"][data-id="2026-11-25"]').click();await shot('calendar-agenda-mobile','.week-grid');await live.locator('[data-action="all-days"]').click();await live.setViewportSize({width:1280,height:920});
       await route(live,'edit-general');await live.locator('.local-appearance>summary').click();await live.locator('[data-appearance]').waitFor();await shot('themes','[data-appearance]');
       await live.locator('.local-appearance>summary').click();
       await live.locator('[data-settings-group="vacations"]>summary').click();
       await live.locator('[data-action="vacation-add"]').click();
       await live.locator('[data-action="person-absence-add"]').click();
       await shot('settings-absence','[data-settings-group="vacations"]');
       await live.locator('[data-action="vacation-delete"]').click();
       await live.locator('[data-action="person-absence-delete"]').click();
       await live.locator('[data-settings-group="vacations"]>summary').click();
       await live.evaluate(()=>{const p=window.panel;p.draft.rooms=[{id:'r',name:'Kitchen',ha_area_id:'kitchen',ha_floor_name:'Ground floor'},{id:'r2',name:'Living room'},{id:'r3',name:'Utility room'},{id:'r4',name:'Garden'}];if(p.draft.people.length<2)p.draft.people.push({id:'sample-person',name:'Sam',days:[0,1,2,3,4,5,6],budget:120,absences:[],reminder:{enabled:false}});p.render();for(const d of p.shadowRoot.querySelectorAll('[data-settings-group]'))d.open=['modules','rooms','notifications','security','backup','integration'].includes(d.dataset.settingsGroup)});
       await shot('settings-modules','[data-settings-group="modules"]');
       await shot('settings-rooms','[data-settings-group="rooms"]');
       await shot('settings-notifications','[data-settings-group="notifications"]');
       await shot('settings-security','[data-settings-group="security"]');
       await shot('settings-backup','[data-settings-group="backup"]');
       const sources=live.locator('[data-settings-group="sources"]');await sources.locator(':scope>summary').click();await shot('data-sources','[data-settings-group="sources"]');await sources.locator(':scope>summary').click();
       const wall=live.locator('[data-settings-group="wall"]');
       await wall.locator(':scope>summary').click();
       await wall.locator('[data-wall-new]').click();await wall.locator('[data-wall-template="kitchen"]').click();
       await wall.locator('[data-wall-next]').click();await wall.locator('[data-wall-open="content"]').waitFor();
       await shot('wall-editor','[data-settings-group="wall"]');
       await wall.locator('.row-more>summary').click();await wall.locator('.row-more .danger').click();await live.locator('dialog[open]').last().locator('button').last().click();await wall.locator('[data-wall-new]').waitFor();
       await wall.locator(':scope>summary').click();
       await route(live,'edit-ai');await shot('settings-integration','[data-settings-group="integration"]');await shot('settings-ai-desktop');await shot('settings-external-imports','[data-settings-group="external-imports"]');await route(live,'edit-general');
       await live.setViewportSize({width:430,height:1000});await shot('settings-modules-mobile','[data-settings-group="modules"]');
       await live.setViewportSize({width:1280,height:920});
       await live.evaluate(()=>{window.panel.draft=null;window.panel.tab='dashboard';window.panel.render()});

       await route(live,'dashboard');await live.locator('.header-more summary').click();await live.locator('[data-device-settings]').click();await live.locator('.device-settings').waitFor();await live.locator('[data-device="mode"]').selectOption('tablet');await shot('device');
       await live.locator('.device-settings').getByRole('button',{name:lang==='de'?'Schließen':'Close',exact:true}).click();
       await shot('wall-tablet');
       // Standard documentation must not inherit the wall tablet presentation.
       await live.locator('.header-more summary').click();await live.locator('[data-device-settings]').click();
       await live.locator('[data-device="mode"]').selectOption('standard');
       await live.locator('.device-settings').getByRole('button',{name:lang==='de'?'Schließen':'Close',exact:true}).click();
       assert.equal(await live.evaluate(()=>window.panel.getAttribute('data-device-mode')),'standard');
       assert.equal(await live.locator('.experience-tablet,.device-tools').count(),0);
       await live.setViewportSize({width:430,height:1000});await route(live,'shopping');await live.locator('.shopping-row').first().waitFor();await shot('shopping-mobile');await live.setViewportSize({width:1280,height:920});await shot('shopping-desktop');await route(live,'pantry');await live.locator('.pantry-workspace').waitFor();await shot('pantry-desktop','.pantry-workspace');await live.setViewportSize({width:430,height:1000});await shot('pantry-mobile','.pantry-workspace');await route(live,'shopping');await live.locator('[data-shopping-focus]').click();await shot('shopping-focus-mobile');await live.locator('[data-shopping-focus]').click();await route(live,'dashboard');await live.locator('.intelligent-today').waitFor();await shot('intelligent-mobile','.intelligent-today');await shot('today-overview-mobile','.experience-today');await shot('designstudio-mobile');await live.locator('[data-studio-edit]').click();await live.locator('[data-studio-panel="more"]').click();await shot('today-card-settings-mobile','.studio-panel');await live.locator('[data-studio-cancel]').click();await live.setViewportSize({width:1280,height:920});await shot('today-overview-desktop','.experience-today');await shot('designstudio-desktop');await live.locator('[data-sidebar-toggle]').click();await shot('sidebar-compact-desktop');await live.locator('[data-sidebar-toggle]').click();await live.locator('.calendar-setup-action').click();await live.locator('.dashboard-calendar-setup').waitFor();await shot('calendar-setup-desktop','.dashboard-calendar-setup');await live.locator('.dashboard-calendar-setup').getByRole('button',{name:lang==='de'?'Abbrechen':'Cancel',exact:true}).click();await live.locator('.header-more summary').click();await live.locator('[data-device-settings]').click();await live.locator('[data-device="theme"]').selectOption('dark');await live.locator('.device-settings').getByRole('button',{name:lang==='de'?'Schließen':'Close',exact:true}).click();assert.equal(await live.evaluate(()=>window.panel.getAttribute('data-theme')),'dark');await shot('designstudio-dark-desktop');await live.setViewportSize({width:430,height:1000});await shot('designstudio-dark-mobile');await live.locator('.header-more summary').click();await live.locator('[data-device-settings]').click();await live.locator('[data-device="theme"]').selectOption('light');await live.locator('.device-settings').getByRole('button',{name:lang==='de'?'Schließen':'Close',exact:true}).click();await live.setViewportSize({width:900,height:1000});await shot('today-overview-tablet','.experience-today');await live.setViewportSize({width:430,height:1000});await route(live,'shopping');await live.locator('.header-more summary').click();await live.locator('[data-device-settings]').click();await live.locator('[data-experience-settings="phone"]>summary').click();await live.locator('[data-mobile-slot="0"]').waitFor();await shot('shortcuts-mobile','[data-experience-settings="phone"]');await live.locator('.device-settings').getByRole('button',{name:lang==='de'?'Schließen':'Close',exact:true}).click();await route(live,'recipes');await live.locator('.recipe-open-row').first().waitFor();await live.locator('.mobile-dock').waitFor();await shot('recipe-list-mobile');await live.locator('[data-mobile-more]').click();await shot('navigation-mobile');await live.locator('[data-mobile-close]').click();await live.locator('.recipe-import-card summary').click();await shot('recipe-import-mobile');await live.keyboard.press('Escape');await live.locator('.experience-import-dialog').waitFor({state:'detached'});await live.setViewportSize({width:1280,height:920});await live.locator('.recipe-open-row').first().click();await live.locator('.recipe-detail').waitFor();await shot('recipe-detail-desktop');await route(live,'meals');await live.locator('.meal-workspace').waitFor();await live.evaluate(names=>{const f=n=>{for(const e of n.querySelectorAll('*')){if(e.mealView)return e;if(e.shadowRoot){const x=f(e.shadowRoot);if(x)return x}}},p=f(document),week=p.mealWeek||p.mealDefaultWeek(),day=i=>{const d=new Date(week+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+i);return d.toISOString().slice(0,10)};p.mealPicture={rows:p.mealRows,today:p.data.today};p.mealRows=names.map((title,i)=>({id:'picture-meal-'+i,date:day(i),title,slot:'dinner',servings:4}));p.data.today=week;p.render()},lang==='de'?['Gemüsesuppe','Spaghetti mit Tomatensoße','Ofenkartoffeln mit Quark','Linsencurry','Selbst gemachte Pizza','Pfannkuchen','Lasagne']:['Vegetable soup','Spaghetti with tomato sauce','Baked potatoes with dip','Lentil curry','Homemade pizza','Pancakes','Lasagne']);await live.getByText('Lasagne',{exact:true}).first().waitFor();await shot('meal-plan-desktop');await live.setViewportSize({width:430,height:1000});await shot('meal-plan-mobile');await live.evaluate(()=>{const f=n=>{for(const e of n.querySelectorAll('*')){if(e.mealView)return e;if(e.shadowRoot){const x=f(e.shadowRoot);if(x)return x}}},p=f(document);p.mealRows=p.mealPicture.rows;p.data.today=p.mealPicture.today;delete p.mealPicture;p.render()});await live.evaluate(()=>{const f=n=>{for(const e of n.querySelectorAll('*')){if(e.mealView)return e;if(e.shadowRoot){const x=f(e.shadowRoot);if(x)return x}}};const p=f(document),d=new Date();d.setDate(d.getDate()-(d.getDay()+6)%7);p.mealWeek=d.toISOString().slice(0,10);p.render()});await live.locator('[data-action="meal-add-slot"]').first().click();await live.locator('.meal-editor').waitFor();await live.locator('[data-meal-field="title"]').fill(lang==='de'?'Gemüsereis':'Vegetable rice');await shot('meal-editor-mobile','.meal-editor');await live.setViewportSize({width:1280,height:920});await shot('meal-editor-desktop','.meal-editor');await live.locator('[data-action="meal-cancel"]').click();await live.locator('[data-dialog-confirm]').click();await live.locator('.meal-editor').waitFor({state:'detached'});await route(live,'edit-general');await live.locator('.settings-tabs [data-action="edit-people"]').click();await live.locator('.food-profile').first().waitFor();await shot('food-profiles','.food-profile');await live.setViewportSize({width:430,height:1000});
       await openFamilyCalendar(live,lang);await live.locator('.family-calendar-selection>summary').click();await live.locator('[data-family-calendar="calendar.school"]').check();await live.locator('.family-calendar-row').first().waitFor();await shot('family-calendar-mobile','.family-calendar-row');
       await openAI(live,lang);await generateAI(live,lang==='de'?'Pasta für 2 Personen, 200 g Pasta, 2 Tomaten. Pasta kochen und Tomaten hinzufügen.':'Pasta for 2, 200 g pasta, 2 tomatoes. Cook pasta and add tomatoes.');await shot('ai-recipe-mobile','.ai-result');
     }finally{await live.close()}
     // Separate fixtures for surfaces not represented by the adult demo.
     const extra=await browser.newPage({viewport:{width:430,height:1000},deviceScaleFactor:1,colorScheme:'light'});
     try{
       await open(extra,lang,false);
       await route(extra,'stats');await noOverflow(extra);
       await extra.evaluate(()=>{window.panel.wizard=true;window.panel.openSettings('edit-general')});await extra.locator('.setup-progress').waitFor();await noOverflow(extra);
       await openAI(extra,lang,'dashboard');
       await extra.evaluate(async lang=>{const p=window.panel,{installExperienceUI}=await import('/experience-ui.js');installExperienceUI(p.constructor,lang);const today='2026-12-06',tr=(a,b)=>lang==='de'?a:b;p._hass.user={id:'docs-child-fixture',is_admin:false};p.data={today,revision:1,access:{role:'child',restricted:true,managed:false,others:false,person_id:'p',display_name:'Mila',actions:['toggle','checklist_toggle','shopping_add','shopping_toggle'],child_dashboard:'adventure'},preferences:{shopping_enabled:true},tasks:[{id:'one',name:tr('Zähne putzen','Brush teeth'),date:today,done:false,checklist:[tr('Putzen','Brush'),tr('Spülen','Rinse')],checklist_done:[tr('Putzen','Brush')]},{id:'two',name:tr('Bett machen','Make bed'),date:today,done:true}],shopping:[{id:'milk',name:tr('Milch','Milk'),quantity:'1 l',done:false}],personal_week:{done:3,total:7}};p.render()},lang);
       for(const mode of ['adventure','explorer','teen']){await extra.evaluate(mode=>{window.panel.data.access.child_dashboard=mode;window.panel.render()},mode);assert.equal(await extra.locator('.child-dashboard').getAttribute('data-child-dashboard'),mode);await noOverflow(extra);await extra.screenshot({path:new URL(lang+'-child-'+mode+'-mobile.png',folder).pathname,animations:'disabled'})}
     }finally{await extra.close()}
   }
 });
 for(const lang of ['de','en'])for(const [width,height] of [[320,568],[375,667],[390,844],[393,852],[430,932],[768,1024],[820,1180],[834,1194],[852,393],[932,430],[1024,768],[1180,820],[1194,834],[1280,900],[1440,900],[1920,1080],[2560,1440]])for(const dark of [false,true]){
  await test(lang+' responsive layout '+width+'x'+height+' '+(dark?'dark':'light'),async()=>{const touch=width<1280;const page=await browser.newPage({viewport:{width,height},screen:{width,height},hasTouch:touch,isMobile:touch&&Math.min(width,height)<=600,colorScheme:dark?'dark':'light'});const errors=[];page.on('pageerror',e=>errors.push(e.message));try{await open(page,lang,dark,true);assert.equal(await page.locator('alltagshub-test').getAttribute('data-theme'),dark?'dark':'light');await settledNavigation(page);assert.equal(await page.locator('.mobile-dock').isVisible(),touch,'expected navigation for '+width+'x'+height);if(touch){const labels=await page.locator('.mobile-dock button span').evaluateAll(nodes=>nodes.map(el=>({text:el.textContent,width:el.clientWidth,scroll:el.scrollWidth,wrap:getComputedStyle(el).whiteSpace})));assert.ok(labels.length>0&&labels.every(x=>x.wrap==='normal'&&x.scroll<=x.width+2),JSON.stringify(labels));}await noOverflow(page);for(const action of ['week','catalog','people-view','stats','shopping','pantry','recipes','meals','maintenance','edit-general']){await route(page,action);await noOverflow(page)}for(const group of ['rooms','notifications','backup','security','help','danger']){const el=page.locator('[data-settings-group="'+group+'"]');await el.locator('summary').click();assert.ok(await el.getAttribute('open')!==null);await noOverflow(page);await el.locator('summary').click()}assert.deepEqual(errors,[])}finally{await page.close()}})
 }
 for(const lang of ['de','en'])for(const dark of [false,true])await test(lang+' settings polish: equal tiles, room and notification grids, files and security',async()=>{
  const page=await browser.newPage({viewport:{width:1440,height:950},colorScheme:dark?'dark':'light'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  try{
   await open(page,lang,dark);await route(page,'edit-general');
   await page.evaluate(()=>{const p=window.panel;p.draft.rooms=[{id:'r',name:'Kitchen',ha_area_id:'kitchen',ha_floor_name:'Ground floor'},{id:'r2',name:'Living room'},{id:'r3',name:'Utility room'}];p.draft.people.push({id:'p2',name:'Sam',days:[0,1,2,3,4,5,6],budget:120,absences:[],reminder:{enabled:false}});p.render();for(const d of p.shadowRoot.querySelectorAll('[data-settings-group]'))d.open=['modules','rooms','notifications','backup','security','integration'].includes(d.dataset.settingsGroup)});
   const tiles=page.locator('.module-settings-item');assert.equal(await tiles.count(),10);
   assert.equal(await tiles.locator('input[role=switch]').count(),10);
   assert.equal(await tiles.locator('[data-meal-calendar]').count(),0);assert.equal(await page.locator('.module-calendar-settings [data-meal-calendar]').count(),1);
   const layout=await tiles.evaluateAll(els=>els.map(e=>{const b=e.getBoundingClientRect();return {w:b.width,h:b.height}}));
   assert.ok(layout.every(x=>Math.abs(x.h-layout[0].h)<2&&Math.abs(x.w-layout[0].w)<2),JSON.stringify(layout));
   for(const selector of ['.settings-room-grid','.settings-notification-grid']){
    const geometry=await page.locator(selector).evaluate(el=>[...el.children].map(c=>{const b=c.getBoundingClientRect();return {x:b.x,y:b.y}}));
    assert.ok(geometry.length>=2&&geometry[0].x!==geometry[1].x&&Math.abs(geometry[0].y-geometry[1].y)<2,JSON.stringify(geometry));
   }
   assert.equal(await page.locator('.settings-security .settings-status.is-off').count(),1);
   await page.evaluate(()=>{window.panel.data.protected=true;window.panel.render()});
   assert.equal(await page.locator('.settings-security .settings-status.is-on').count(),1);
   const file=page.locator('[data-backup-file]');assert.ok(await file.evaluate(e=>{const b=e.getBoundingClientRect();return b.height>=44&&parseFloat(getComputedStyle(e).borderRadius)>=8}));if(process.env.ALLTAGSHUB_BROWSER!=='webkit')assert.ok(await file.evaluate(e=>{const style=getComputedStyle(e,'::file-selector-button');return parseFloat(style.borderRadius)>=7&&parseFloat(style.minHeight)>=40}));
   const push=page.locator('[data-reminder="enabled"]').first();await push.check();assert.equal(await page.locator('.notification-person .settings-status.is-on').count(),1);assert.equal(await page.locator('[data-reminder="service"]').count(),1);
   await push.uncheck();
   const room=page.locator('[data-room-name]').first();await room.fill('Kitchen updated');
   assert.equal(await page.evaluate(()=>window.panel.draft.rooms[0].name),'Kitchen updated');
   for(const width of [320,390,768,1440]){await page.setViewportSize({width,height:950});await noOverflow(page);if(width<=600){for(const selector of ['.module-settings-grid','.settings-room-grid','.settings-notification-grid'])assert.equal(await page.locator(selector).evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length),1)}}
   assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/change')).length),0);
   assert.equal(await page.locator('form').innerText().then(x=>x.includes(lang==='de'?'Aufgaben ohne aktive Planung bleiben ausschließlich':'Unscheduled tasks remain in the library. Completed and past entries')),false);
   assert.deepEqual(errors,[]);
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])await test(lang+' Chromium interaction and isolation',async()=>{const page=await browser.newPage({viewport:{width:390,height:844}});try{await open(page,lang,false);await route(page,'edit-general');const rooms=page.locator('[data-settings-group="rooms"]');await rooms.locator('summary').click();await page.locator('[data-action="room-add"]').click();assert.ok(await rooms.getAttribute('open')!==null);const name=page.locator('[data-room-name]').last();await name.fill('Office');await page.locator('[data-pref="planned_time"]').evaluate(el=>el.click());assert.equal(await page.locator('[data-room-name]').last().inputValue(),'Office');await page.locator('[data-room-name]').last().fill('');await page.locator('[data-action="save"]').click();assert.ok(await rooms.getAttribute('open')!==null);assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/change')).length),0);assert.equal(await page.evaluate(()=>window.panel.shadowRoot.activeElement?.dataset.roomName),'');await name.fill('Office');await page.evaluate(()=>window.panel.startDemo());const before=await page.evaluate(()=>JSON.stringify(window.panel.data));await demoRoute(page,'shopping');await page.locator('[data-demo-field="newItem"]').fill('Demo item');await page.locator('[data-action="demo-shop-add"]').click();assert.ok(await page.getByText('Demo item · 1',{exact:false}).isVisible());await demoRoute(page,'meals');await page.locator('[data-action="demo-ingredients"]').click();await page.locator('[data-action="demo-ingredients-shop"]').click();await page.locator('[data-action="demo-exit"]').click();assert.equal(await page.evaluate(()=>JSON.stringify(window.panel.data)),before);assert.equal(await page.locator('[data-room-name]').last().inputValue(),'Office');assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/change')).length),0)}finally{await page.close()}})
 for(const lang of ['de','en'])await test(lang+' Chromium settings tabs and actual dirty state on mobile',async()=>{const page=await browser.newPage({viewport:{width:320,height:844},isMobile:true,hasTouch:true});try{await open(page,lang,false);let prompts=0;page.on('dialog',async d=>{prompts++;await d.dismiss()});await page.evaluate(async lang=>{const p=window.panel,{installExperienceUI}=await import('/experience-ui.js');installExperienceUI(p.constructor,lang);p.hass.user.id='r5-settings-fixture';p.data.access={role:'admin',managed:false,restricted:false,others:true,person_id:'p',actions:['configure','toggle','actual','move','reassign','swap','skip','checklist_toggle']};p.render()},lang);await route(page,'edit-general');const tabs=page.locator('.r5-settings-choices');await page.locator('.r5-settings-switcher summary').click();if(process.env.ALLTAGSHUB_CAPTURE==='1'){const folder=new URL('../assets/screenshots/',import.meta.url);await mkdir(folder,{recursive:true});await page.setViewportSize({width:430,height:1000});await settledNavigation(page);await phonePicture(page,lang);if(await page.locator('.r5-settings-switcher').getAttribute('open')===null)await page.locator('.r5-settings-switcher summary').click();await noOverflow(page);await page.screenshot({path:new URL(lang+'-settings-section-mobile.png',folder).pathname,animations:'disabled'});await page.setViewportSize({width:320,height:844});await settledNavigation(page);if(await page.locator('.r5-settings-switcher').getAttribute('open')===null)await page.locator('.r5-settings-switcher summary').click()}const save=page.locator('[data-action="save"]');assert.equal(await tabs.locator('button').count(),5);assert.deepEqual(await tabs.locator('button').evaluateAll(nodes=>nodes.map(n=>n.dataset.action)),['edit-general','edit-ai','edit-tasks','edit-planning','edit-people']);assert.equal(await tabs.evaluate(el=>el.scrollWidth-el.clientWidth<=2),true);for(const b of await tabs.locator('button').all()){assert.ok(await b.isVisible());assert.ok(await b.evaluate(el=>{const b=el.getBoundingClientRect(),p=el.parentElement.getBoundingClientRect();return b.left>=p.left&&b.right<=p.right&&b.height>=44}))}assert.equal(await save.isVisible(),false);await route(page,'recipes');assert.equal(prompts,0);await route(page,'edit-general');await page.locator('[data-settings-group="rooms"] summary').click();const name=page.locator('[data-room-name]').first();await name.fill('Office');assert.equal(await save.isVisible(),true);await name.fill('Kitchen');assert.equal(await save.isVisible(),false);await page.locator('[data-action="cancel"]').click();assert.equal(prompts,0);await route(page,'edit-general');await page.locator('[data-settings-group="rooms"]').evaluate(el=>el.open=true);await name.fill('Changed');await route(page,'recipes');const modal=page.locator('dialog.app-dialog');assert.ok(await modal.isVisible());assert.equal(prompts,0);await modal.locator('[data-dialog-cancel]').click();assert.equal(await page.evaluate(()=>window.panel.tab),'settings');const discard=page.locator('[data-action="discard-settings"]');assert.equal(await discard.isVisible(),true);await discard.click();await modal.locator('[data-dialog-cancel]').click();assert.equal(await name.inputValue(),'Changed');await discard.click();await modal.locator('[data-dialog-confirm]').click();assert.equal(await page.evaluate(()=>window.panel.tab),'settings');assert.equal(await name.inputValue(),'Kitchen');assert.equal(await save.isVisible(),false);assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/change')).length),0)}finally{await page.close()}})

 for(const lang of ['de','en'])await test(lang+' Chromium themed dialog confirmation, cancellation and typed safety checks',async()=>{const page=await browser.newPage({viewport:{width:320,height:700},isMobile:true,hasTouch:true,colorScheme:'dark'});const errors=[];let native=0;page.on('pageerror',e=>errors.push(e.message));page.on('dialog',async d=>{native++;await d.dismiss()});try{await open(page,lang,true);await route(page,'edit-general');await page.locator('[data-settings-group="rooms"]').evaluate(el=>el.open=true);await page.locator('[data-room-name]').first().fill('Unsaved');await route(page,'recipes');const modal=page.locator('dialog.app-dialog');assert.ok(await modal.isVisible());assert.equal(await modal.getAttribute('aria-labelledby'),'app-dialog-title');assert.equal(await modal.evaluate(el=>el.getBoundingClientRect().width<=window.innerWidth-20),true);assert.equal(await modal.locator('[data-dialog-cancel]').evaluate(el=>el.getRootNode().activeElement===el||el.getRootNode().activeElement===el.closest('dialog')),true);await page.keyboard.press('Escape');await modal.waitFor({state:'detached'});assert.equal(await page.evaluate(()=>window.panel.tab),'settings');assert.equal(await page.locator('[data-room-name]').first().inputValue(),'Unsaved');await route(page,'recipes');await modal.locator('[data-dialog-confirm]').click();await page.waitForFunction(()=>window.panel.tab==='recipes'&&!window.panel.busy);assert.equal(await page.evaluate(()=>window.panel.draft),null);await page.evaluate(()=>{window.answer=undefined;window.panel.promptDialog('Type RESET','',{required:'RESET',danger:true}).then(v=>window.answer=v)});assert.ok(await modal.isVisible());const field=modal.locator('[data-dialog-input]'),ok=modal.locator('[data-dialog-confirm]');assert.equal(await ok.isDisabled(),true);await field.fill('reset');assert.equal(await ok.isDisabled(),true);await field.fill('RESET');assert.equal(await ok.isEnabled(),true);await ok.click();await page.waitForFunction(()=>window.answer==='RESET');await page.evaluate(()=>{window.answer=undefined;window.panel.promptDialog('Minutes','12',{number:true}).then(v=>window.answer=v)});await modal.locator('[data-dialog-input]').fill('45');await modal.locator('[data-dialog-confirm]').click();await page.waitForFunction(()=>window.answer==='45');assert.equal(native,0);assert.deepEqual(errors,[])}finally{await page.close()}});
 for(const lang of ['de','en'])await test(lang+' audit fixes: one click edits a searched task, untouched editor closes silently, new recipe title',async()=>{const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});try{await open(page,lang,false);await page.evaluate(()=>{window.panel.data.tasks=[{id:'t',name:'Vacuum',description:'Floor',planned:false},{id:'u',name:'Mirror',description:'Glass',planned:false}]});await route(page,'catalog');
  const search=page.locator('[data-catalog-query]');await search.fill('mirror');const edit=page.locator('[data-catalog-results] [data-action="task-edit-single"]');assert.equal(await edit.count(),1);await edit.click();
  assert.ok(await page.evaluate(()=>window.panel.taskFocusId==='u'||String(window.panel.pendingEdit||'').endsWith('u')));
  await page.evaluate(()=>{const p=window.panel;p.data.settings_unlocked=true;p.startTaskEditor('','catalog');p.render()});await page.locator('[data-action="task-cancel-single"]').first().click();await page.waitForTimeout(100);
  assert.equal(await page.evaluate(()=>window.panel.taskFocusId),null);assert.equal(await page.locator('dialog[open]').count(),0);
  await page.evaluate(()=>{const p=window.panel;p.tab='recipes';p.recipeDraft={...p.recipeBlank()};p.recipeEditing=true;p.render()});assert.match(await page.locator('.shopping-editor h2').first().innerText(),lang==='de'?/Neues Rezept/:/New recipe/);
 }finally{await page.close()}});
 for(const lang of ['de','en'])await test(lang+' 0.60 features: budget, automation recipes, pet care and text import',async()=>{
  const page=await browser.newPage({viewport:{width:390,height:900},isMobile:true,hasTouch:true});
  try{
   await openAI(page,lang,'shopping');
   await page.evaluate(async lang=>{const p=window.panel,{installExperienceUI}=await import('/experience-ui.js');installExperienceUI(p.constructor,lang);p.data.shopping_budget={month:'2026-12',spent_cents:8550,budget_cents:40000,remaining_cents:31450,entries:[{id:'e1',date:p.data.today,cents:8550,note:'',actor:'Alex'}],count:1};const orig=p.hass.callWS;p.hass.callWS=async v=>{if(v.type.endsWith('/change')){window.calls.push(v);return {...structuredClone(p.data),shopping_budget:{...p.data.shopping_budget,spent_cents:9550,entries:[]}}}return orig(v)};p.render()},lang);
   const budget=page.locator('.shopping-budget:not(.shopping-stats)');await budget.waitFor();await budget.locator(':scope>summary').click();
   await budget.locator('[data-budget-amount]').fill('10,00');await budget.locator('button.active').first().click();
   await page.waitForFunction(()=>window.calls.some(v=>v.type.endsWith('/change')));
   const call=await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/change')).at(-1).payload);assert.deepEqual([call.action,call.cents],['shopping_spend_add',1000]);
   await noOverflow(page);
   await page.evaluate(()=>{const p=window.panel;p._hass.states['tag.door']={entity_id:'tag.door',state:'x',attributes:{friendly_name:'Door'}};p.data.tasks=[{id:'t1',name:'Bins out',planned:false}];p.openSettings('edit-ai');p.render()});
   const box=page.locator('[data-automation-recipes]');await box.locator('[data-settings-group]').count();await page.evaluate(()=>{for(const d of window.panel.shadowRoot.querySelectorAll('[data-settings-group="automations"]'))d.open=true});
   await box.locator('select').nth(1).selectOption('tag.door');await box.locator('select').nth(2).selectOption('Bins out');
   const yaml=await box.locator('.automation-yaml').innerText();assert.match(yaml,/tag_id: "tag\.door"/);assert.match(yaml,/task: "Bins out"/);
   assert.equal(await box.locator('option[value="progress_notification"]').count(),0);
   await page.evaluate(()=>{const p=window.panel;p.data.preferences= {...p.data.preferences,challenges_enabled:true,progress_mode:'family',progress_ha:true};p._hass.services.notify.mobile_app_phone={};p._hass.states['scene.celebration']={attributes:{friendly_name:'Celebration'}};p.render();p.shadowRoot.querySelector('[data-settings-group="automations"]').open=true});
   await box.locator('select').first().selectOption('progress_notification');assert.ok(await box.locator('button.active').isDisabled());
   await box.locator('select').nth(1).selectOption('notify.mobile_app_phone');assert.ok(await box.locator('button.active').isEnabled());assert.match(await box.locator('.automation-yaml').innerText(),/action: notify\.mobile_app_phone/);
   await box.locator('select').first().selectOption('progress_scene');await box.locator('select').nth(1).selectOption('scene.celebration');assert.match(await box.locator('.automation-yaml').innerText(),/event_type: alltagshub_household_milestone[\s\S]*entity_id: scene\.celebration/);
   assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/change')).length),1);
   await noOverflow(page);
   await page.evaluate(()=>{const p=window.panel;p.settingsReturnTab='dashboard';p.draft=null;p.tab='family';p.privateId='pet';p.privateRecord={id:'pet',name:'Bello',profile_type:'pet',can_manage:true,revision:0,rows:[{id:'f1',kind:'feeding',start:p.data.today+'T08:00:00',note:''}],upcoming:[],organization:{},page:0,page_size:40,total:1};p.render()});
   await page.locator('.pet-today').waitFor();assert.match(await page.locator('.pet-today').innerText(),lang==='de'?/Gefüttert/:/Fed/);
   await page.locator('[data-action="private-text-import"]').click();
   await page.locator('dialog [data-dialog-input]').fill(lang==='de'?'Tierarzt Impfung\nam 12.06.2027 um 10:30 Uhr':'Vet vaccination\nJune 12, 2027 at 10:30');
   await page.locator('dialog [data-dialog-confirm]').click();
   const draft=await page.evaluate(()=>window.panel.privateDraft);assert.equal(draft.start,'2027-06-12T10:30');assert.match(draft.title,lang==='de'?/Tierarzt Impfung/:/Vet vaccination/);
   assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/private')&&v.payload.action!=='list'&&v.payload.action!=='detail').length),0);
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])await test(lang+' 0.61 live audit fixes: enter to add, dialog focus, maintenance wording, entity search and delete',async()=>{
  const page=await browser.newPage({viewport:{width:390,height:900},isMobile:true,hasTouch:true});
  try{
   await open(page,lang,false);await route(page,'shopping');
   const name=page.locator('[data-shopping-field="name"]');await name.fill('Audit Oat');await name.press('Enter');
   await page.waitForFunction(()=>window.calls.some(v=>v.payload?.action==='shopping_add'));
   const add=await page.evaluate(()=>window.calls.filter(v=>v.payload?.action==='shopping_add').at(-1).payload);assert.equal(add.name,'Audit Oat');assert.equal(add.quantity||'','');
   const focused=await page.evaluate(async()=>{const p=window.panel;p.askDialog('x',{input:true,value:'5'});await new Promise(r=>setTimeout(r,50));const a=p.shadowRoot.activeElement;const r=a?.matches?.('[data-dialog-input]');p.activeDialog.finish(null);return r});assert.equal(focused,true);
   await page.evaluate(()=>{const p=window.panel;p.data.preferences.maintenance_enabled=true;p._hass.states['sensor.km']={entity_id:'sensor.km',state:'10029',attributes:{friendly_name:'Car km'}};p.data.maintenance=[{id:'m1',name:'Oil',category:'other',unit:'months',interval:1,due:p.data.today,room_id:'',room_name:'',entity:'',note:'',counter_every:0,archived:false,completed:false,status:'soon',version:1,history_count:0,last_completed:''},{id:'m2',name:'Old filter',category:'other',unit:'once',interval:1,due:p.data.today,room_id:'',room_name:'',entity:'',note:'',counter_every:0,archived:true,completed:false,status:'archived',version:3,history_count:0,last_completed:''}];p.maintenanceFilter='all';p.tab='maintenance';p.render()});
   const text=(await page.locator('.maintenance-row').allInnerTexts()).join('\n');assert.match(text,lang==='de'?/Jeden Monat/:/Every month/);assert.match(text,lang==='de'?/Heute fällig/:/Due today/);assert.doesNotMatch(text,/1 Monate|1 months/);
   await page.locator('[data-action="maintenance-new"]').first().click();
   const entity=page.locator('[data-maintenance-field="entity"]');assert.equal(await entity.evaluate(el=>el.tagName+':'+el.getAttribute('list')),'INPUT:maintenance-entities');
   assert.ok(await page.locator('#maintenance-entities option[value="sensor.km"]').count()>=0);
   assert.equal(await page.locator('[data-maintenance-field="counter_every"]').count(),0);
   await entity.fill('sensor.km');await entity.dispatchEvent('change');assert.equal(await page.locator('[data-maintenance-field="counter_every"]').count(),1);
   await page.locator('[data-action="maintenance-cancel"]').first().click();
   if(await page.locator('dialog.app-dialog').count())await page.locator('dialog [data-dialog-confirm]').click();
   await page.locator('[data-action="maintenance-delete"][data-id="m2"]').click();await page.locator('dialog [data-dialog-confirm]').click();
   await page.waitForFunction(()=>window.calls.some(v=>v.payload?.action==='maintenance_delete'));
   const del=await page.evaluate(()=>window.calls.filter(v=>v.payload?.action==='maintenance_delete').at(-1).payload);assert.deepEqual([del.id,del.version,del.confirmation],['m2',3,'DELETE']);
   assert.ok(await page.evaluate(()=>window.panel.searchKinds().some(([k])=>k==='inventory')));
   await noOverflow(page);
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])await test(lang+' 0.62 meal rows, greeting, expired stock and bank statement import',async()=>{
  const page=await browser.newPage({viewport:{width:1280,height:900}});
  try{
   await open(page,lang,false);
   const greeting=await page.evaluate(()=>{const p=window.panel;p.tab='dashboard';p.render();return p.shadowRoot.querySelector('.dashboard-hero h2')?.textContent||p.shadowRoot.querySelector('main')?.innerHTML.slice(0,600)||'none'});
   assert.match(greeting,lang==='de'?/^(Guten Morgen|Hallo|Guten Abend)/:/^(Good morning|Hello|Good evening)/);
   await route(page,'meals');
   await page.evaluate(()=>{const p=window.panel,week=p.mealDefaultWeek();p.mealRows=[{id:'m1',date:week,slot:'dinner',title:'Curry',servings:2,recipe_available:true,recipe_id:'r'}];p.render()});
   assert.equal(await page.locator('.meal-list .meal-day').count(),7);
   assert.match(await page.locator('.meal-recipe-link').first().innerText(),lang==='de'?/Rezept/:/Recipe/);
   assert.ok(await page.locator('.meal-slot-add').count()>=10);
   await page.evaluate(()=>{const p=window.panel;p.mealRows[0].title='Pasta mit Tomatensauce';p.render()});
   const card=page.locator('.meal-entry').first();
   assert.ok(await card.evaluate(n=>n.querySelector('.meal-entry-main').offsetWidth>n.offsetWidth*0.75));
   await card.locator('.meal-options>summary').click();
   await card.locator('[data-action="meal-add-slot"]').click();
   assert.equal(await page.evaluate(()=>window.panel.mealDraft.slot),'dinner');
   await page.locator('[data-meal-field="prep_kind"]').selectOption('side');
   await page.locator('[data-meal-field="prep_date"]').fill('2026-11-29');
   await page.locator('[data-meal-field="prep_side"]').fill('Pasta');
   assert.equal(await page.evaluate(()=>window.panel.mealDraft.prep_side),'Pasta');

   await page.evaluate(()=>{window.panel.mealDraft=null;window.panel.render()});
   await page.locator('.meal-slot-add').first().click();
   assert.equal(await page.evaluate(()=>window.panel.mealDraft?.slot),'lunch');
   await page.evaluate(()=>{const p=window.panel;p.mealDraft=null;p.data.pantry=[{id:'x',name:'Milk',quantity:1,unit:'l',minimum:0,category:'dairy',expiry:'2026-11-20',location:'',note:''}];p.tab='pantry';p.render()});
   assert.match(await page.locator('[data-pantry-results]').innerText(),lang==='de'?/abgelaufen/:/expired/);
   await page.evaluate(async lang=>{const p=window.panel,{installFinanceUI}=await import('/finance-phase5-ui.js');installFinanceUI(p.constructor,lang);p.data.preferences.finance_enabled=true;const send=p._hass.callWS;p._hass.callWS=async v=>{window.calls.push(v);if(v.type.endsWith('/bank'))return {configured:false,admin:true,redirect_url:'https://home.example/api/haushalt_planer/bank_callback',links:[]};if(v.type.endsWith('/private')&&v.payload.action==='bank_preview')return {total:2,new:2,duplicates:0,income:321000,expense:4250,first:'2026-12-01',last:'2026-12-12',rows:[{date:'2026-12-12',amount:4250,direction:'expense',note:'Shop · Groceries'}]};if(v.type.endsWith('/private'))return {id:'book',changed:true};return send(v)};p.privateItems=[{id:'book',name:'Book'}];p.privateId='book';p.privateRecord={id:'book',name:'Book',currency:'EUR',can_manage:true,revision:3,rows:[],budgets:[],contracts:[],goals:[],templates:[],totals:{},history:[],categories:[],month:'2026-11',page:0,page_size:40,total:0};p.privateFetch=async()=>{};p.tab='finance';p.render()},lang);
   await page.locator('.bank-import').waitFor();await page.locator('.bank-setup').waitFor();
   assert.match(await page.locator('.bank-setup code').textContent(),/bank_callback/);
   await page.evaluate(()=>{const p=window.panel;p.bankUi.preview={total:2,new:2,duplicates:0,income:321000,expense:4250,first:'2026-12-01',last:'2026-12-12',rows:[{date:'2026-12-12',amount:4250,direction:'expense',note:'Shop · Groceries'}]};p.bankUi.doc='csv';p.bankUi.name='statement.csv';p.render()});
   await page.locator('[data-action="private-bank-import"]').click();
   await page.waitForFunction(()=>window.calls.some(v=>v.payload?.area==='import'));
   const commit=await page.evaluate(()=>window.calls.find(v=>v.payload?.area==='import').payload);assert.deepEqual([commit.book_id,commit.revision,commit.document,commit.confirmation],['book',3,'csv','IMPORT_BANK']);
   await noOverflow(page);
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])await test(lang+' 0.67 finance category rules and month comparison',async()=>{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  try{
   await open(page,lang,false);
   await page.evaluate(async lang=>{const p=window.panel,{installFinanceUI}=await import('/finance-phase5-ui.js');installFinanceUI(p.constructor,lang);const {installExperienceUI}=await import('/experience-ui.js');installExperienceUI(p.constructor,lang);p.data.preferences.finance_enabled=true;const send=p._hass.callWS;p._hass.callWS=async v=>{window.calls.push(v);if(v.type.endsWith('/bank'))return {configured:false,admin:false,links:[]};if(v.type.endsWith('/private'))return {id:'book',changed:true};return send(v)};p.privateItems=[{id:'book',name:'Book'}];p.privateId='book';p.privateRecord={id:'book',name:'Book',currency:'EUR',can_manage:true,revision:5,rows:[],budgets:[],contracts:[],goals:[],templates:[],totals:{booked:{income:0,expense:20000,balance:-20000},planned:{income:0,expense:0,balance:0}},history:[{month:'2026-10',income:0,expense:15000},{month:'2026-11',income:0,expense:20000}],categories:[{name:'Lebensmittel',amount:12000}],rules:[{id:'r1',match:'REWE',category:'Lebensmittel',direction:'expense'}],month:'2026-11',page:0,page_size:40,total:0};p.privateFetch=async()=>{};p.tab='finance';p.render()},lang);
   const rules=page.locator('.bank-rules');await rules.waitFor();
   assert.match(await page.locator('[data-finance-compare]').textContent(),/\+.*50/);
   await rules.locator('summary').click();
   assert.match(await rules.textContent(),/REWE.*Lebensmittel/);
   await rules.locator('[data-rule-field="match"]').fill('Stadtwerke');await rules.locator('[data-rule-field="category"]').fill(lang==='de'?'Wohnen':'Housing');await rules.locator('[data-rule-field="direction"]').selectOption('expense');
   await rules.locator('[data-action="private-rule-add"]').click();
   await page.waitForFunction(()=>window.calls.some(v=>v.payload?.area==='rule'&&v.payload.action==='add'));
   const add=await page.evaluate(()=>window.calls.find(v=>v.payload?.area==='rule'&&v.payload.action==='add').payload);
   assert.deepEqual([add.book_id,add.revision,add.match,add.direction],['book',5,'Stadtwerke','expense']);assert.match(add.id,/^[0-9a-f]{32}$/);
   await page.locator('.bank-rules [data-action="private-rule-apply"]').click();
   await page.waitForFunction(()=>window.calls.some(v=>v.payload?.area==='rule'&&v.payload.action==='apply'));
   await noOverflow(page);
   if(process.env.ALLTAGSHUB_CAPTURE==='1'){await page.locator('.bank-import').scrollIntoViewIfNeeded();await page.screenshot({path:new URL('../assets/screenshots/'+lang+'-finance-rules.png',import.meta.url).pathname,animations:'disabled'})}
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])await test(lang+' household member without HA admin can add a task through the editor',async()=>{const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});try{await open(page,lang,false);
  await page.evaluate(()=>{const p=window.panel;p._hass.user.is_admin=false;p.data.access={...(p.data.access||{}),role:'member',restricted:false,actions:['task_add','toggle']};p.render()});
  assert.ok(await page.evaluate(()=>window.panel.quickOptions().some(([k])=>k==='task')));
  await page.evaluate(()=>window.panel.quickCreate('task'));await page.locator('.single-task-editor [data-field="name"]').fill('Member task');
  await page.locator('.single-task-editor [data-action="save"]').click();await page.waitForTimeout(150);
  const call=await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/change')).at(-1));assert.equal(call.payload.action,'task_add');assert.equal(call.payload.task.name,'Member task');assert.equal(call.payload.people,undefined);
  assert.equal(await page.evaluate(()=>window.panel.taskFocusId),null);
  await page.evaluate(()=>{const p=window.panel;p.data.access={role:'member',restricted:false,actions:[]};p.render()});assert.equal(await page.evaluate(()=>window.panel.quickOptions().some(([k])=>k==='task')),false);
 }finally{await page.close()}});
 for(const lang of ['de','en'])await test(lang+' Chromium task catalog live search and independent filters',async()=>{const page=await browser.newPage({viewport:{width:320,height:844},isMobile:true,hasTouch:true});try{await open(page,lang,false);await page.evaluate(()=>{window.panel.data.tasks=[{id:'t',name:'Vacuum',description:'Floor',room_id:'r',room_name:'Kitchen',planned:true,days:[0],minutes:20},{id:'u',name:'Mirror',description:'Glass',planned:false}];window.panel.roomFilter='r'});await route(page,'catalog');const search=page.locator('[data-catalog-query]'),results=page.locator('[data-catalog-results]'),count=page.locator('[data-catalog-count]');assert.equal(await results.locator('.catalog-row').count(),2);await noOverflow(page);await search.fill('kitchen floor');assert.equal(await results.locator('.catalog-row').count(),1);assert.ok(await search.evaluate(el=>el.getRootNode().activeElement===el));await page.locator('[data-catalog-status]').selectOption('unplanned');assert.equal(await results.locator('.catalog-row').count(),0);await search.fill('');await page.locator('[data-catalog-room]').selectOption('__none');assert.equal(await results.locator('.catalog-row').count(),1);assert.ok(await results.getByText('Mirror').isVisible());await page.locator('[data-action="catalog-reset"]').click();assert.equal(await results.locator('.catalog-row').count(),2);assert.equal(await search.inputValue(),'');assert.equal(await page.evaluate(()=>window.panel.roomFilter),'r');assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/change')).length),0);assert.match(await count.innerText(),/2/);await noOverflow(page)}finally{await page.close()}});
 for(const lang of ['de','en'])await test(lang+' Chromium recipe detail portions and checklist on mobile',async()=>{const page=await browser.newPage({viewport:{width:320,height:844},isMobile:true,hasTouch:true,colorScheme:'dark'});try{await open(page,lang,true);await route(page,'recipes');await page.evaluate(()=>{const p=window.panel;p.recipeSelected='r';p.recipeDetail={...p.recipeBlank(),id:'r',title:'Spinat-Pilz-Pasta',ingredients:'etwa 250 g Penne\n1 Knoblauchzehe\n½ TL Salz',instructions:'First step\nSecond step',yield:'',link:'https://example.com/recipe'};p.render();window.original=JSON.stringify(p.recipeDetail)});const base=page.locator('[data-recipe-base]'),target=page.locator('[data-recipe-servings]'),plus=page.locator('[data-action="recipe-plus"]'),minus=page.locator('[data-action="recipe-minus"]'),list=page.locator('[data-recipe-scaled]');assert.equal(await target.isDisabled(),false);assert.equal(await page.locator('[data-recipe-import]').count(),0);await base.selectOption('2');await base.waitFor({state:'detached'});assert.equal(await target.inputValue(),'12');await plus.click();await plus.click();assert.equal(await target.inputValue(),'24');assert.ok(await list.getByText('etwa 500 g Penne').isVisible());await list.locator('input').first().check();await minus.click();assert.equal(await target.inputValue(),'18');assert.ok(await list.locator('input').first().isChecked());await target.fill('6');assert.ok(await list.getByText('etwa 125 g Penne').isVisible());await target.fill('14');assert.equal(await page.locator('[data-portion-label]').innerText(),'2 ⅓');await target.fill('1');assert.equal(await minus.isDisabled(),true);assert.equal(await page.locator('.recipe-preparation .recipe-step-list > li').count(),2);await page.locator('.recipe-tools summary').click();assert.ok(await page.locator('[data-action="recipe-export"]').isVisible());await noOverflow(page);assert.equal(await page.evaluate(()=>JSON.stringify(window.panel.recipeDetail)===JSON.stringify({...JSON.parse(window.original),yield:'2'})),true);assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/change')).length),1)}finally{await page.close()}});
 for(const lang of ['de','en'])await test(lang+' Chromium cooking mode and recipe planning preserve portions',async()=>{const page=await browser.newPage({viewport:{width:320,height:844},isMobile:true,hasTouch:true});try{await open(page,lang,false);await route(page,'recipes');await page.evaluate(()=>{const p=window.panel;p.recipeSelected='r';p.recipeDetail={...p.recipeBlank(),id:'r',title:'Pasta',yield:'2',ingredients:'250 g Nudeln\nSalz',instructions:'First step\nSecond step'};p.recipeServings=4;p.render()});assert.deepEqual(await page.locator('.recipe-step-list > li').allTextContents(),['First step','Second step']);await noOverflow(page);await page.locator('[data-action="recipe-cook-start"]').click();assert.ok(await page.locator('.cook-step').getByText('First step').isVisible());await page.locator('[data-action="recipe-cook-next"]').click();assert.ok(await page.locator('.cook-step').getByText('Second step').isVisible());assert.ok(await page.locator('[data-recipe-scaled]').getByText('500 g Nudeln').isVisible());await page.locator('[data-recipe-check="0"]').check();await noOverflow(page);await page.locator('[data-action="recipe-cook-close"]').first().click();assert.ok(await page.locator('[data-recipe-check="0"]').isChecked());await page.locator('[data-action="recipe-plan"]').click();await page.waitForFunction(()=>window.panel.tab==='meals'&&!window.panel.busy);assert.equal(await page.locator('[data-meal-servings]').inputValue(),'24');assert.equal(await page.locator('[data-meal-field="title"]').inputValue(),'Pasta');assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/change')).length),0);await noOverflow(page)}finally{await page.close()}});
 for(const lang of ['de','en'])await test(lang+' Chromium acknowledged settings save success dialog',async()=>{const page=await browser.newPage({viewport:{width:320,height:844},isMobile:true,hasTouch:true});try{await open(page,lang,false);await route(page,'edit-general');await page.locator('[data-settings-group="rooms"]').evaluate(el=>el.open=true);await page.locator('[data-room-name]').first().fill('Updated room');await page.locator('[data-action="save"]').click();const modal=page.locator('dialog.app-dialog-success');await modal.waitFor({state:'visible'});assert.equal(await modal.locator('[data-dialog-cancel]').count(),0);assert.equal(await modal.locator('[data-dialog-confirm]').innerText(),'OK');assert.equal(await page.evaluate(()=>window.panel.tab),'settings');await modal.locator('[data-dialog-confirm]').click();await modal.waitFor({state:'detached'});assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/change')).length),1)}finally{await page.close()}});
 for(const lang of ['de','en'])await test(lang+' Chromium task priority filter and checklist mobile interaction',async()=>{const page=await browser.newPage({viewport:{width:320,height:844},isMobile:true,hasTouch:true});try{await open(page,lang,false);await page.evaluate(()=>{const p=window.panel;p.data.tasks=[{id:'t',name:'Bathroom',description:'Clean',priority:'high',checklist:['Mirror','Floor'],planned:false},{id:'u',name:'Kitchen',priority:'low',planned:false}];p.render()});await route(page,'catalog');await page.locator('[data-catalog-priority]').selectOption('high');assert.equal(await page.locator('.catalog-row').count(),1);assert.ok(await page.locator('.catalog-row').getByText('Bathroom').isVisible());await noOverflow(page);await page.evaluate(async lang=>{const p=window.panel,{installExperienceUI}=await import('/experience-ui.js');installExperienceUI(p.constructor,lang);p.hass.user.id='r5-settings-fixture';p.data.access={role:'admin',managed:false,restricted:false,others:true,person_id:'p',actions:['configure','toggle','actual','move','reassign','swap','skip','checklist_toggle']};p.render()},lang);await route(page,'edit-general');await page.locator('.r5-settings-switcher summary').click();await page.locator('.r5-settings-choices [data-action="edit-tasks"]').click();const field=page.locator('[data-task-checklist]').first();await field.fill('Mirror\nFloor\nSink');assert.ok(await page.locator('[data-action="save"]').isVisible());assert.equal(await page.evaluate(()=>window.panel.draft.tasks[0].checklist.length),3);await noOverflow(page);await page.evaluate(()=>{const p=window.panel;p.draft=null;p.tab='week';p.data.rows=[{id:'occ',task:'t',name:'Bathroom',priority:'high',checklist:['Mirror','Floor'],checklist_done:[],date:p.data.today,minutes:20,done:false,person:'',person_name:''}];p.data.calendar_rows=p.data.rows;p.mutate=async v=>{window.checkPayload=v;p.data.rows[0].checklist_done=[v.item];p.render()};p.render()});const checklist=page.locator('[data-checklist-open="occ"]').first();await checklist.locator('summary').click();assert.ok(await checklist.locator('[data-check-index="0"]').isEnabled());await checklist.locator('[data-check-index="0"]').check();assert.ok(await checklist.locator('[data-check-index="0"]').isChecked());assert.equal(await page.evaluate(()=>window.checkPayload.item),'Mirror');await noOverflow(page)}finally{await page.close()}});
 for(const lang of ['de','en'])await test(lang+' Chromium one-time task date editor on mobile',async()=>{const page=await browser.newPage({viewport:{width:320,height:844},isMobile:true,hasTouch:true});try{await open(page,lang,false);await page.evaluate(async lang=>{const p=window.panel,{installExperienceUI}=await import('/experience-ui.js');installExperienceUI(p.constructor,lang);p.hass.user.id='r5-settings-fixture';p.data.access={role:'admin',managed:false,restricted:false,others:true,person_id:'p',actions:['configure','toggle','actual','move','reassign','swap','skip','checklist_toggle']};p.render()},lang);await route(page,'edit-general');await page.locator('.r5-settings-switcher summary').click();await page.locator('.r5-settings-choices [data-action="edit-planning"]').click();await page.locator('.planning-task>summary').first().click();await page.locator('[data-action="enable-plan"]').first().click();await page.locator('[data-field="mode"]').first().selectOption('once');const due=page.locator('[data-field="due_date"]').first();assert.ok(await due.isVisible());assert.equal(await page.locator('[data-field="count"]').count(),0);await due.fill('2026-12-10');assert.equal(await page.evaluate(()=>window.panel.draft.tasks[0].due_date),'2026-12-10');assert.ok(await page.locator('[data-action="save"]').isVisible());await noOverflow(page)}finally{await page.close()}});
 for(const lang of ['de','en'])await test(lang+' Chromium project dashboard, filters and task ownership on mobile',async()=>{const page=await browser.newPage({viewport:{width:320,height:844},isMobile:true,hasTouch:true});try{await open(page,lang,false);await page.evaluate(()=>{const p=window.panel;p.data.tasks=[{id:'t',name:'Garden cleanup',project:'Garden',priority:'high',planned:false}];p.data.projects=[{name:'Garden',done:0,total:1,open:1,unscheduled:0,tasks:[{id:'t',name:'Garden cleanup',priority:'high',scheduled:true,done:false,due_date:p.data.today}]}];p.data.self_person='p';const r={id:'r',task:'t',name:'Garden cleanup',project:'Garden',priority:'high',date:p.data.today,person:'',minutes:20,done:false};p.data.rows=[r];p.data.calendar_rows=p.data.rows;p.render();});await route(page,'projects');assert.ok(await page.locator('.project-card').getByText('Garden',{exact:true}).isVisible());await noOverflow(page);await page.locator('[data-action="project-open"]').click();assert.equal(await page.locator('[data-catalog-project]').inputValue(),'Garden');assert.equal(await page.locator('.catalog-row').count(),1);await page.evaluate(()=>{const p=window.panel;p.tab='week';p.mutate=async v=>{window.claim=v;p.data.rows[0].person='p';p.render()};p.render()});await page.locator('[data-action="claim-task"]').first().click();assert.equal(await page.evaluate(()=>window.claim.action),'self_assign');assert.ok(await page.locator('[data-action="release-task"]').first().isVisible());await noOverflow(page)}finally{await page.close()}});
 for(const lang of ['de','en'])await test(lang+' Chromium demo project checklist and reset on mobile',async()=>{const page=await browser.newPage({viewport:{width:320,height:844},isMobile:true,hasTouch:true,colorScheme:'dark'});try{await open(page,lang,true);const before=await page.evaluate(()=>JSON.stringify(window.panel.data));await page.evaluate(()=>window.panel.startDemo());await demoRoute(page,'projects');const check=page.locator('[data-demo-check="0:4-0"][data-index="0"]');await check.locator('xpath=ancestor::details').locator('summary').click();await check.check();assert.equal(await check.isChecked(),true);await page.locator('[data-demo-toggle="0:4-0"]').check();assert.equal(await check.isDisabled(),true);await noOverflow(page);await demoRoute(page,'calendar');await page.locator('[data-action="demo-next"]').click();assert.equal(await page.locator('[data-demo-toggle="0:once"]').count(),0);assert.equal(await page.locator('[data-demo-check="1:4-0"][data-index="0"]').isChecked(),false);await page.locator('[data-action="demo-today"]').click();assert.equal(await check.isChecked(),true);await page.locator('[data-action="demo-reset"]').click();assert.equal(await check.isChecked(),false);await page.locator('[data-action="demo-exit"]').click();assert.equal(await page.evaluate(()=>JSON.stringify(window.panel.data)),before);assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/change')).length),0)}finally{await page.close()}});
 for(const lang of ['de','en'])await test(lang+' kitchen studio 081 mobile recipe and meal editor',async()=>{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  try{
   await openAI(page,lang,'recipes');
   await page.evaluate(async lang=>{const p=window.panel,{installExperienceUI}=await import('/experience-ui.js');installExperienceUI(p.constructor,lang);p.tab='recipes';p.render()},lang);
   await page.evaluate(async lang=>{const {refreshKitchenFacets}=await import('/kitchen-studio.js');refreshKitchenFacets(window.panel,{statistics:{recipes:4,cooked_recipes:2,recipe_days:5,top:[{title:'Fixture rice',days:3}]}},(de,en)=>lang==='de'?de:en)},lang);
   const stats=page.locator('details.kitchen-statistics');assert.equal(await page.locator('.recipe-library-management > .kitchen-statistics').count(),1);assert.ok(await page.locator('[data-recipe-list]').evaluate(e=>e.nextElementSibling?.classList.contains('recipe-library-management')));await stats.locator('summary').click();assert.equal(await stats.locator('dd').allTextContents().then(x=>x.join(',')),'4,2,5');assert.match(await stats.innerText(),/Fixture rice/);
   await noOverflow(page);if(process.env.ALLTAGSHUB_CAPTURE==='1'){const folder=new URL('../assets/screenshots/',import.meta.url);await mkdir(folder,{recursive:true});await stats.screenshot({path:new URL(lang+'-kitchen-cooking-statistics.png',folder).pathname,animations:'disabled'})}
   await stats.locator('summary').click();
   await page.locator('[data-action="recipe-new"]').filter({visible:true}).first().click();
   await page.locator('[data-recipe-field="title"]').fill('Fixture rice');
   await page.locator('[data-recipe-field="ingredients"]').fill('200 g Rice\nSalt to taste');
   await page.locator('[data-recipe-field="instructions"]').fill('Wash\nCook');
   await page.locator('[data-action="recipe-structure-enable"]').click();
   assert.equal(await page.locator('[data-kitchen-ingredient="name"]').count(),2);
   assert.equal(await page.locator('[data-kitchen-row="0"][data-kitchen-ingredient="quantity"]').inputValue(),'200');
   assert.equal(await page.locator('[data-kitchen-row="1"][data-kitchen-ingredient="name"]').inputValue(),'Salt to taste');
   await page.locator('.kitchen-recipe-metadata:not([data-allergen-editor])>summary').click();
   await page.locator('[data-kitchen-meta="tags"]').fill('Quick, Family');
   await page.locator('[data-kitchen-meta="rating"]').selectOption('4');
   await page.locator('[data-nutrition-source="kind"]').selectOption('estimate');
   await page.locator('[data-nutrition-source="reference"]').fill('Fixture source');
   await page.locator('[data-kitchen-comment]').fill('Shared fixture note');
   await page.locator('[data-allergen-editor]>summary').click();
   await page.locator('[data-allergen-group="contains"][data-allergen-code="milk"]').check();
   await page.locator('[data-allergen-group="may_contain"][data-allergen-code="peanuts"]').check();
   const draft=await page.evaluate(()=>window.panel.recipeDraft);
   assert.deepEqual(draft.tags,['Quick','Family']);assert.equal(draft.rating,4);
   assert.deepEqual(draft.allergens.contains,['milk']);assert.deepEqual(draft.allergens.may_contain,['peanuts']);
   assert.equal(draft.nutrition_source.kind,'estimate');assert.equal(draft.household_comment,'Shared fixture note');
   if(process.env.ALLTAGSHUB_CAPTURE==='1')await page.screenshot({path:new URL('../assets/screenshots/'+lang+'-kitchen-allergens.png',import.meta.url).pathname,animations:'disabled'});
   assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/change')).length),0);
   for(const width of [320,390,768,1280]){await page.setViewportSize({width,height:900});await noOverflow(page)}
   await page.evaluate(()=>{const p=window.panel;p.recipeEditing=false;p.recipeDraft=p.recipeBlank();p.tab='meals';p.mealWeek=p.data.week;p.mealRows=[{...p.mealBlank(p.mealWeek),id:'copy-fixture',title:'Rice',slot:'dinner',recipe_available:false}];p.mealDraft=null;p.render()});
   await page.locator('[data-action="meal-toggle-extras"]').click();
   assert.ok(await page.locator('[data-meal-drop-slot="breakfast"]').count()>0);
   await page.locator('.meal-entry .meal-options>summary').click();
   await page.locator('[data-action="meal-copy"][data-id="copy-fixture"]').click();
   assert.equal(await page.evaluate(()=>window.panel.mealDraft.id),'');
   assert.equal(await page.evaluate(()=>window.panel.mealDraft.title),'Rice');
   assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/change')).length),0);
   await page.evaluate(()=>{const p=window.panel;p.mealDraft={...p.mealBlank(p.data.today),title:'Curry',prep_kind:'side',prep_date:p.data.today,prep_side:'Reis / Rice'};p.render()});
   await page.locator('[data-meal-field="prep_side"]').waitFor();
   await page.setViewportSize({width:1280,height:1100});await settledNavigation(page);
   assert.ok(await page.locator('[data-meal-field="prep_kind"]').evaluate(n=>n.offsetWidth>=255));
   if(process.env.ALLTAGSHUB_CAPTURE==='1')await page.locator('.meal-editor').screenshot({path:new URL('../assets/screenshots/'+lang+'-meal-prep.png',import.meta.url).pathname,animations:'disabled'});
   await page.setViewportSize({width:320,height:900});await settledNavigation(page);
   await noOverflow(page);
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])await test(lang+' kitchen studio 081 monthly meal overview',async()=>{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  try{
   await openAI(page,lang,'meals');
   await page.evaluate(async lang=>{const p=window.panel,{installExperienceUI}=await import('/experience-ui.js');installExperienceUI(p.constructor,lang);p.tab='meals';p.mealDraft=null;p.mealWeek=p.data.week;const original=p.request.bind(p);p.request=async(type,payload)=>{if(type==='meal_read'&&!payload.action)return {items:[{id:'m'+payload.week,date:payload.week,title:lang==='de'?'Kürbissuppe':'Pumpkin soup',slot:'dinner'}]};return original(type,payload)};p.render()},lang);
   await page.locator('[data-action="meal-month-open"]').click();
   await page.locator('.meal-month-grid').waitFor();
   assert.ok(await page.locator('.meal-month-day').count()>=28);
   assert.ok(await page.locator('.meal-month-entry').count()>=3);
   for(const width of [320,390,768,1280]){await page.setViewportSize({width,height:900});await noOverflow(page)}
   if(process.env.ALLTAGSHUB_CAPTURE==='1'){const folder=new URL('../assets/screenshots/',import.meta.url);await mkdir(folder,{recursive:true});await page.setViewportSize({width:430,height:1000});await phonePicture(page,lang);await page.screenshot({path:new URL(lang+'-meal-month-mobile.png',folder).pathname,animations:'disabled'})}
   await page.locator('[data-action="meal-month-next"]').click();await page.locator('.meal-month-grid').waitFor();await page.locator('[data-action="meal-month-week"]:not([disabled])').first().click();await page.locator('[data-action="meal-month-open"]').waitFor();assert.equal(await page.locator('.meal-month-grid').count(),0);
   assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/change')).length),0);
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])await test(lang+' kitchen studio 081 lock and regenerate meal drafts',async()=>{
  const page=await browser.newPage({viewport:{width:390,height:900}});
  try{
   await openAI(page,lang,'meals');
   await page.evaluate(()=>{const p=window.panel;p.data.preferences.ai_enabled=false;p.tab='meals';p.mealWeek=p.data.week;p.mealDraft=null;p.mealRows=[];p.mealEvents=[];window.draftRequests=[];const original=p.request.bind(p);p.request=async(type,payload)=>{if(type==='meal_read'&&payload.action==='suggest_week'){window.draftRequests.push(payload);const days=['2026-11-29','2026-11-28'];const items=days.map((date,i)=>({date,slot:payload.slot,servings:payload.servings,recipe_id:payload.rules.fixed_drafts?.[date]||((payload.rules.avoid_drafts?.[date]?'new':'r')+i),title:'Recipe '+i,covered:1,missing:0,unknown:0}));return {items,unfilled:[],week:payload.week,revision:p.data.revision,fixed_dates:Object.keys(payload.rules.fixed_drafts||{})}}return original(type,payload)};p.render()});
   await page.locator('[data-action="meal-week-suggest"]').click();await page.locator('[data-weekly-lock]').first().waitFor();
   await page.locator('[data-weekly-lock]').first().check();
   await page.locator('[data-action="meal-week-regenerate"]').click();await page.waitForFunction(()=>window.draftRequests.length===2&&!window.panel.busy);
   const payload=await page.evaluate(()=>window.draftRequests[1]);assert.deepEqual(payload.rules.fixed_drafts,{'2026-11-29':'r0'});assert.deepEqual(payload.rules.avoid_drafts,{'2026-11-28':'r1'});
   assert.ok(await page.locator('[data-weekly-lock]').first().isChecked());assert.equal(await page.evaluate(()=>window.panel.weeklySuggestion.items[1].recipe_id),'new1');
   assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/change')).length),0);await noOverflow(page)
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])await test(lang+' global quick create matches task page and calendar filter labels',async()=>{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  try{
   await openAI(page,lang,'week');
   await page.evaluate(async lang=>{const p=window.panel,{installExperienceUI}=await import('/experience-ui.js');installExperienceUI(p.constructor,lang);p.tab='week';p.render()},lang);
   await page.locator('.r5-calendar-filter summary').click();
   assert.equal(await page.locator('[data-r5-person-filter] option[value=""]').textContent(),lang==='de'?'Personen':'People');
   assert.equal(await page.locator('[data-r5-room-filter] option[value=""]').textContent(),lang==='de'?'Räume':'Rooms');
   assert.equal(await page.locator('[data-r5-focus-filter] option[value="all"]').textContent(),lang==='de'?'Fokus':'Focus');
   const plus=page.locator('header [data-action="quick-create"]');
   await plus.click();assert.equal(await page.locator('dialog [data-dialog-choice="task"]').count(),1);
   assert.equal(await page.locator('dialog [data-dialog-choice="quick-task"]').count(),0);
   await page.locator('dialog [data-dialog-choice="task"]').click();
   const form=page.locator('.quick-task-editor');await form.waitFor();
   const fields=await form.locator('input,button').evaluateAll(nodes=>nodes.map(el=>[el.tagName,el.dataset.field||el.dataset.action||el.type,el.textContent]));
   await noOverflow(page);
   await page.evaluate(()=>{window.panel.closeTaskEditor();window.panel.tab='my-tasks';window.panel.render()});
   await page.locator('[data-action="quick-task-today"]').click();await form.waitFor();
   assert.deepEqual(await form.locator('input,button').evaluateAll(nodes=>nodes.map(el=>[el.tagName,el.dataset.field||el.dataset.action||el.type,el.textContent])),fields);
   await form.locator('[data-action="quick-task-details"]').click();assert.ok(await page.locator('.task-core-fields [data-field="fixed"]').isVisible());assert.ok(await page.locator('.task-core-fields [data-field="due_date"]').isVisible());await page.locator('[data-task-detail-section="description"]>summary').click();assert.ok(await page.locator('.single-task-editor [data-field="description"]').isVisible());
   assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/change')).length),0);
   await noOverflow(page);
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])await test(lang+' Chromium global quick create and safe draft navigation',async()=>{const page=await browser.newPage({viewport:{width:320,height:844},isMobile:true,hasTouch:true,colorScheme:'dark'});try{await open(page,lang,true);const plus=page.locator('[data-action="quick-create"]'),dialog=page.locator('dialog.app-dialog');assert.ok(await plus.evaluate(el=>{const b=el.getBoundingClientRect();return b.width>=44&&b.height>=44}));await plus.click();assert.equal(await dialog.locator('[data-dialog-choice]').count(),5);await noOverflow(page);await dialog.locator('[data-dialog-choice="shopping"]').click();const name=page.locator('[data-shopping-field="name"]');assert.ok(await name.isVisible());assert.ok(await name.evaluate(el=>el.getRootNode().activeElement===el));await name.fill('Milk');await plus.click();await dialog.locator('[data-dialog-choice="recipes"]').click();assert.equal(await page.evaluate(()=>window.panel.tab),'shopping');assert.equal(await name.inputValue(),'Milk');await name.fill('');await plus.click();await dialog.locator('[data-dialog-choice="recipes"]').click();assert.ok(await page.locator('[data-recipe-field="title"]').isVisible());await page.locator('[data-recipe-field="title"]').fill('Pasta');await plus.click();await dialog.locator('[data-dialog-choice="recipes"]').click();assert.equal(await page.locator('[data-recipe-field="title"]').inputValue(),'Pasta');await page.locator('[data-action="recipe-cancel"]').click();await dialog.locator('[data-dialog-confirm]').click();await plus.click();await dialog.locator('[data-dialog-choice="task"]').click();assert.equal(await page.evaluate(()=>window.panel.tab),'my-tasks');assert.equal(await page.locator('.single-task-editor .task-library-card').count(),1);assert.equal(await page.locator('.settings-tabs').count(),0);assert.ok(await page.locator('[data-action="save"]').isVisible());assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/change')).length),0);await noOverflow(page)}finally{await page.close()}});
 for(const lang of ['de','en'])await test(lang+' Chromium personal tasks and filters on mobile',async()=>{const page=await browser.newPage({viewport:{width:320,height:844},isMobile:true,hasTouch:true});try{await open(page,lang,false);await page.evaluate(()=>{const p=window.panel;p.data.self_person='p';const r={id:'mine',task:'t',person:'p',person_name:'Alex',name:'Vacuum',date:p.data.today,minutes:20,done:false};p.data.rows=[r,{...r,id:'other',person:'q',name:'Other task'},{...r,id:'done',done:true,name:'Done task'}];p.data.overdue=[{...r,id:'old',date:'2026-11-20',name:'Old task'}];p.render()});await route(page,'my-tasks');assert.equal(await page.locator('[data-toggle]').count(),3);assert.equal(await page.locator('[data-toggle="other"]').count(),0);await page.locator('[data-action="my-filter"][data-id="today"]').click();assert.equal(await page.locator('[data-toggle]').count(),1);await page.locator('[data-action="my-filter"][data-id="done"]').click();assert.ok(await page.locator('[data-toggle="done"]').isChecked());await noOverflow(page);assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/change')).length),0)}finally{await page.close()}});
 for(const lang of ['de','en'])await test(lang+' Chromium global search filters and opens result without writes',async()=>{const page=await browser.newPage({viewport:{width:320,height:844},isMobile:true,hasTouch:true,colorScheme:'dark'});try{await open(page,lang,true);await page.evaluate(()=>{const p=window.panel,original=p.hass.callWS;p.hass.callWS=async v=>{if(v.type.endsWith('/search')){window.calls.push(v);return {groups:[{kind:'tasks',total:1,items:[{id:'t',title:'Test task',detail:'Kitchen',date:''}]}]}}return original(v)}});await route(page,'search');const input=page.locator('[data-global-search]');await input.fill('Test');await page.locator('.search-result').waitFor({state:'visible'});assert.ok(await input.evaluate(el=>el.getRootNode().activeElement===el));await noOverflow(page);await page.locator('[data-global-kind]').selectOption('tasks');await page.locator('.search-result').waitFor({state:'visible'});assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/search')).at(-1).payload.kind),'tasks');const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.evaluate(()=>{window.searchClickTrace=[];const p=window.panel;p.shadowRoot.addEventListener('click',e=>window.searchClickTrace.push({target:e.target.tagName,action:e.target.closest('[data-action]')?.dataset.action,id:e.target.closest('[data-action]')?.dataset.id}),true)});await page.locator('.search-result').click();try{await page.locator('[data-search-target="t"]').waitFor({state:'visible',timeout:5000});assert.equal(await page.evaluate(()=>window.panel.tab),'catalog')}catch(e){const state=await page.evaluate(()=>{const p=window.panel;return {tab:p.tab,busy:p.busy,groups:p.searchGroups,clicks:window.searchClickTrace,tasks:p.data.tasks,notice:p.notice,dialog:!!p.activeDialog,targets:[...p.shadowRoot.querySelectorAll('[data-search-target]')].map(x=>x.dataset.searchTarget)}});throw Error(JSON.stringify({state,errors}),{cause:e})}assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/change')).length),0);await noOverflow(page)}finally{await page.close()}});
for(const lang of ['de','en'])await test(lang+' compact mobile header retains full brand and module settings',async()=>{const page=await browser.newPage({viewport:{width:320,height:844},isMobile:true,hasTouch:true,colorScheme:'dark'});try{await open(page,lang,true);const brand=page.locator('.brand h1');assert.equal(await brand.textContent(),'Alltagshub');assert.ok(await brand.evaluate(el=>el.scrollWidth<=el.clientWidth+1));await noOverflow(page);await page.locator('.header-more summary').click();assert.ok(await page.locator('.header-more-menu .brand-version').isVisible());assert.ok(await page.locator('.header-more-menu .support-link[href="https://buymeacoffee.com/christophht"]').isVisible());await page.keyboard.press('Escape');assert.equal(await page.locator('.header-more').getAttribute('open'),null);await route(page,'edit-general');await page.locator('[data-settings-group="modules"]').evaluate(n=>{n.open=true});assert.ok(await page.locator('[data-pref="projects_enabled"]').isVisible());await noOverflow(page)}finally{await page.close()}});
for(const lang of ['de','en'])await test(lang+' shared challenges and XP profile mobile',async()=>{const page=await browser.newPage({viewport:{width:320,height:844},isMobile:true,hasTouch:true,colorScheme:'dark'});try{await open(page,lang,true);await page.evaluate(()=>{const p=window.panel,v={points:4,target:5,possible:6,completed:1,goal_met:false};p.data.preferences.challenges_enabled=true;p.data.challenges={household:v,personal:{...v,achievements:['first']},profile:{name:'Alex',xp:104,level:2,level_xp:4,next_level_xp:100,completed:3},team:[{id:'p',name:'Alex',...v}],goals:[{id:'xp',current:4,target:5,complete:false}],history:[]};p.render()});await route(page,'challenges');assert.ok(await page.locator('.challenge-profile').isVisible());assert.ok(await page.locator('.challenge-goal').first().isVisible());await noOverflow(page)}finally{await page.close()}});
for(const lang of ['de','en'])await test(lang+' personal reward shop mobile and editor',async()=>{const page=await browser.newPage({viewport:{width:320,height:844},isMobile:true,hasTouch:true,colorScheme:'dark'});try{await open(page,lang,true);await page.evaluate(()=>{const p=window.panel;p.data.preferences.challenges_enabled=true;p.data.preferences.rewards_enabled=true;p.data.self_person='p';const original=p.hass.callWS;p.hass.callWS=async v=>v.type.endsWith('/reward')?{available:40,earned:40,spent:0,deficit:0,rewards:[{id:'r',title:'Coffee',cost:50}],redemptions:[],revision:1}:original(v);p.render()});await route(page,'rewards');await page.locator('[data-action="reward-edit"]').waitFor({state:'visible'});assert.ok(await page.locator('[data-action="reward-redeem"]').isDisabled());await noOverflow(page);await page.locator('[data-action="reward-new"]').click();assert.ok(await page.locator('[data-reward-field="title"]').isVisible());await noOverflow(page)}finally{await page.close()}});
for(const lang of ['de','en'])await test(lang+' compact demo navigation and sample rewards on mobile',async()=>{const page=await browser.newPage({viewport:{width:320,height:844},isMobile:true,hasTouch:true,colorScheme:'dark'});try{await open(page,lang,true);const before=await page.evaluate(()=>JSON.stringify(window.panel.data));await page.evaluate(()=>window.panel.startDemo());assert.equal(await page.locator('.demo-nav details').count(),4);await noOverflow(page);await demoRoute(page,'challenges');assert.ok(await page.locator('.challenge-profile').isVisible());await noOverflow(page);await demoRoute(page,'rewards');const balance=await page.evaluate(()=>window.panel.demoRewardBalance());await page.locator('[data-action="demo-redeem"][data-id="coffee"]').click();assert.equal(await page.evaluate(()=>window.panel.demoRewardBalance()),balance-25);await noOverflow(page);await page.locator('[data-action="demo-reset"]').click();assert.equal(await page.evaluate(()=>window.panel.demoRewardBalance()),balance);await page.locator('[data-action="demo-exit"]').click();assert.equal(await page.evaluate(()=>JSON.stringify(window.panel.data)),before);assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/reward')).length),0)}finally{await page.close()}});
for(const lang of ['de','en'])await test(lang+' demo analytics and notification preview stay local',async()=>{const page=await browser.newPage({viewport:{width:320,height:844},isMobile:true,hasTouch:true,colorScheme:'dark'});try{await open(page,lang,true);const before=await page.evaluate(()=>JSON.stringify(window.panel.data));await page.evaluate(()=>window.panel.startDemo());await demoRoute(page,'challenges');assert.equal(await page.locator('.challenge-analysis').count(),2);await noOverflow(page);await demoRoute(page,'settings');await page.locator('[data-demo-setting="gamification"]').check();await page.locator('[data-action="demo-notify"]').click();assert.ok((await page.locator('.notice').textContent()).includes(lang==='de'?'Missionen:':'Missions:'));await page.locator('[data-action="demo-exit"]').click();assert.equal(await page.evaluate(()=>JSON.stringify(window.panel.data)),before);assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/change')||v.type.endsWith('/reward')).length),0)}finally{await page.close()}});
await test('Production panel host isolates account and role changes and guards reward drafts',async()=>{const page=await browser.newPage({viewport:{width:390,height:844}});try{await page.goto(url);await page.evaluate(async ({fixture})=>{await import('/panel.js');const h=document.createElement('haushalt-planer-panel-v049');window.host=h;window.makeHA=(id,admin,language='de')=>({user:{id,is_admin:admin},locale:{language},themes:{darkMode:false},states:{},services:{notify:{}},callWS:async v=>{if(v.type.endsWith('/get'))return {...structuredClone(fixture),self_person:id,settings_unlocked:admin};if(v.type.endsWith('/dashboard'))return {order:[],visible:[],person:'',start:'dashboard'};if(v.type.endsWith('/reward'))return {available:0,rewards:[],redemptions:[],revision:1};throw Error(v.type)}});h.hass=window.makeHA('a',true);document.getElementById('mount').append(h)},fixture);await page.waitForFunction(()=>window.host.innerPanel?.data&&!window.host.innerPanel.busy);await page.evaluate(()=>{window.panel=window.host.innerPanel});await page.evaluate(()=>{const h=window.host,p=h.innerPanel;window.oldPanel=p;p.token='old-token';p.rewardDraft={title:'private',cost:'5'};h.hass=window.makeHA('a',true,'en')});assert.equal(await page.evaluate(()=>window.host.innerPanel===window.oldPanel),true);await page.evaluate(()=>window.host.hass=window.makeHA('b',false,'en'));await page.waitForFunction(()=>window.host.innerPanel?.data?.self_person==='b'&&!window.host.innerPanel.busy);assert.deepEqual(await page.evaluate(()=>{const h=window.host,p=h.innerPanel;return {newPanel:p!==window.oldPanel,token:!!p.token,draft:p.rewardDraft,locale:h.locale,unlocked:p.data.settings_unlocked}}),{newPanel:true,token:false,draft:null,locale:'en',unlocked:false});await page.evaluate(()=>{const h=window.host;window.oldPanel=h.innerPanel;h.hass=window.makeHA('b',true,'en')});await page.waitForFunction(()=>window.host.innerPanel?.data?.settings_unlocked===true&&!window.host.innerPanel.busy);assert.equal(await page.evaluate(()=>window.host.innerPanel!==window.oldPanel),true)}finally{await page.close()}});
await test('Production host requests only selected language and rejects stale language loads',async()=>{const page=await browser.newPage();try{const requests=[];page.on('request',r=>{if(/panel_(de|en)\.js/.test(r.url()))requests.push(r.url())});await page.goto(url);await page.evaluate(async ({fixture})=>{await import('/panel.js');const h=document.createElement('haushalt-planer-panel-v049');window.host=h;window.makeHA=(id,language)=>({user:{id,is_admin:false},locale:{language},themes:{darkMode:false},states:{},services:{notify:{}},callWS:async v=>{if(v.type.endsWith('/get'))return {...structuredClone(fixture),self_person:id};if(v.type.endsWith('/dashboard'))return {order:[],visible:[],person:'',start:'dashboard'};throw Error(v.type)}});h.hass=window.makeHA('a','de');document.getElementById('mount').append(h)},fixture);await page.waitForFunction(()=>window.host.innerPanel?.data?.self_person==='a');assert.equal(requests.filter(u=>u.includes('panel_de.js')).length,1);assert.equal(requests.filter(u=>u.includes('panel_en.js')).length,0);let release;const gate=new Promise(r=>release=r);await page.route('**/panel_en.js*',async route=>{await gate;await route.continue()});await page.evaluate(()=>{window.host.hass=window.makeHA('b','en')});assert.equal(await page.evaluate(()=>window.host.innerPanel===null),true);await page.evaluate(()=>{window.host.hass=window.makeHA('c','de')});release();await page.waitForFunction(()=>window.host.innerPanel?.data?.self_person==='c');assert.equal(await page.evaluate(()=>window.host.locale),'de');}finally{await page.close()}});
for(const lang of ['de','en'])for(const dark of [false,true])await test(lang+' shared design tokens and accessible controls '+(dark?'dark':'light'),async()=>{const page=await browser.newPage({viewport:{width:390,height:844},colorScheme:dark?'dark':'light'});try{await open(page,lang,dark);const values=await page.evaluate(()=>{const p=window.panel,s=p.shadowRoot,host=getComputedStyle(p),style=s.querySelector('style');const sample=document.createElement('button');sample.textContent='Test';s.append(sample);const button=getComputedStyle(sample);const result={radius:host.getPropertyValue('--radius-control').trim(),height:button.minHeight,scheme:host.colorScheme,css:style.textContent.includes('--radius-card-mobile')};sample.remove();return result});assert.deepEqual(values,{radius:'8px',height:'44px',scheme:dark?'dark':'light',css:true});await noOverflow(page)}finally{await page.close()}});
 for(const lang of ['de','en'])await test(lang+' navigation focus survives rerender and closed menus',async()=>{
  const page=await browser.newPage({viewport:{width:1024,height:900}});
  try{
   await open(page,lang,false);
   const summary=page.locator('nav.group-nav .nav-group>summary').first();
   await summary.focus();await page.evaluate(()=>window.panel.render());
   assert.ok(await summary.evaluate(el=>el.getRootNode().activeElement===el));
   await page.keyboard.press('ArrowDown');
   assert.ok(await page.locator('nav.group-nav .nav-group').first().locator('.nav-dropdown button').first().evaluate(el=>el.getRootNode().activeElement===el));
   await page.evaluate(()=>window.panel.render());
   assert.ok(await summary.evaluate(el=>el.getRootNode().activeElement===el&&!el.parentElement.open));
   const more=page.locator('.header-more>summary');
   await more.focus();await page.evaluate(()=>window.panel.render());
   assert.ok(await more.evaluate(el=>el.getRootNode().activeElement===el));
  }finally{await page.close()}
 });

for(const lang of ['de','en'])await test(lang+' header and toolbar indicators are purposeful',async()=>{const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});try{await open(page,lang,false);for(const width of [320,390,768,1280]){await page.setViewportSize({width,height:844});const more=page.locator('.header-more>summary');assert.ok(await more.evaluate(el=>{const before=getComputedStyle(el,'::before');return before.display==='none'&&before.content==='none'}));await more.click();assert.ok(await page.locator('.header-more-menu').isVisible());await page.keyboard.press('Escape');assert.equal(await page.locator('.header-more').getAttribute('open'),null);const group=page.locator('nav.group-nav .nav-group>summary').first();assert.ok(await group.evaluate(el=>getComputedStyle(el,'::before').display==='none'&&getComputedStyle(el.querySelector('.nav-chevron')).display!=='none'));await noOverflow(page)}await route(page,'shopping');const disclosure=page.locator('.shopping-extra>summary');assert.ok(await disclosure.evaluate(el=>getComputedStyle(el,'::before').display!=='none'));await disclosure.click();assert.equal(await page.locator('.shopping-extra').getAttribute('open'),'')}finally{await page.close()}});
for(const lang of ['de','en'])await test(lang+' mobile navigation keyboard, exclusive menus and outside dismissal',async()=>{const page=await browser.newPage({viewport:{width:320,height:640}});try{await open(page,lang,false);const nav=page.locator('nav.group-nav'),group=nav.locator('.nav-group').first(),summary=group.locator('summary'),items=group.locator('.nav-dropdown button');await summary.focus();await page.keyboard.press('ArrowDown');assert.equal(await group.getAttribute('open'),'');assert.ok(await items.first().evaluate(el=>el.getRootNode().activeElement===el));await page.keyboard.press('End');assert.ok(await items.last().evaluate(el=>el.getRootNode().activeElement===el));await page.keyboard.press('Escape');assert.equal(await group.getAttribute('open'),null);assert.ok(await summary.evaluate(el=>el.getRootNode().activeElement===el));await summary.click();await page.locator('.header-more summary').click();assert.equal(await group.getAttribute('open'),null);await summary.click();await page.evaluate(()=>{const el=document.createElement('button');el.id='outside';el.textContent='Outside';document.body.prepend(el);el.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,composed:true}));el.remove()});assert.equal(await group.getAttribute('open'),null);await summary.click();const bounds=await group.locator('.nav-dropdown').evaluate(el=>({left:el.getBoundingClientRect().left,right:el.getBoundingClientRect().right,height:el.clientHeight,view:innerWidth,viewport:innerHeight}));assert.ok(bounds.left>=0&&bounds.right<=bounds.view&&bounds.height<=bounds.viewport*.48+2);await noOverflow(page)}finally{await page.close()}});
for(const lang of ['de','en'])await test(lang+' unified editor prevents unchanged writes and accidental navigation',async()=>{const page=await browser.newPage({viewport:{width:320,height:844},isMobile:true,hasTouch:true});try{await open(page,lang,false);await route(page,'shopping');const edit=page.locator('[data-action="shopping-edit"]').first(),name=page.locator('[data-shopping-field="name"]'),save=page.locator('[data-action="shopping-save"]'),cancel=page.locator('[data-action="shopping-cancel"]');await edit.click();const before=await page.evaluate(()=>window.calls.filter(x=>x.type.endsWith('/change')).length);await save.click();assert.equal(await page.evaluate(()=>window.calls.filter(x=>x.type.endsWith('/change')).length),before);await name.fill('Unsaved item');await route(page,'week');assert.equal(await page.evaluate(()=>window.panel.tab),'shopping');assert.equal(await name.inputValue(),'Unsaved item');await cancel.click();const modal=page.locator('dialog.app-dialog');await modal.locator('[data-dialog-cancel]').click();assert.equal(await name.inputValue(),'Unsaved item');await cancel.click();await modal.locator('[data-dialog-confirm]').click();assert.equal(await name.inputValue(),'');assert.equal(await page.evaluate(()=>window.calls.filter(x=>x.type.endsWith('/change')).length),before);await noOverflow(page)}finally{await page.close()}});

for(const lang of ['de','en'])await test(lang+' module empty states recover filters on small screens',async()=>{const page=await browser.newPage({viewport:{width:320,height:844},isMobile:true,hasTouch:true,colorScheme:'dark'});try{await open(page,lang,true);await route(page,'pantry');const query=page.locator('[data-pantry-query]');await query.fill('not-found');const empty=page.locator('[data-pantry-results] .module-empty');await empty.waitFor({state:'visible'});await empty.locator('[data-action="pantry-reset"]').click();assert.equal(await query.inputValue(),'');assert.match(await page.locator('[data-pantry-results]').textContent(),/Rice/);await noOverflow(page);await route(page,'recipes');assert.equal(await page.locator('.recipe-pagination').count(),0);await page.locator('[data-recipe-query]').fill('not-found');const recipes=page.locator('[data-recipe-list] .module-empty');await recipes.locator('[data-action="recipe-reset"]').click();assert.equal(await page.locator('[data-recipe-query]').inputValue(),'');assert.ok(await recipes.locator('[data-action="recipe-new"]').isVisible());await noOverflow(page);await route(page,'maintenance');assert.ok(await page.locator('.module-empty').isVisible());const maintenanceNew=page.locator('[data-action="maintenance-new"]');assert.equal(await maintenanceNew.count(),1);assert.ok(await maintenanceNew.isVisible());await maintenanceNew.click();assert.ok(await page.locator('[data-maintenance-field="name"]').isVisible());await page.locator('[data-action="maintenance-cancel"]').click();await noOverflow(page);await route(page,'catalog');assert.ok(await page.locator('.pageintro h2').isVisible());await noOverflow(page);await route(page,'stats');assert.ok(await page.locator('.pageintro h2').isVisible());assert.ok(await page.locator('.module-empty').isVisible());await noOverflow(page);}finally{await page.close()}});

for(const lang of ['de','en'])await test(lang+' dashboard and gamification hierarchy at small viewport',async()=>{const page=await browser.newPage({viewport:{width:320,height:844},isMobile:true,hasTouch:true,colorScheme:'dark'});try{await open(page,lang,true);await page.evaluate(()=>{const p=window.panel,v={points:4,target:5,possible:6,completed:1,goal_met:false};p.data.preferences.challenges_enabled=true;p.data.challenges={household:v,personal:{...v,achievements:['first']},profile:{name:'Alex',xp:104,level:2,level_xp:4,next_level_xp:100,completed:3,catalog:[{id:'tasks_1',category:'tasks',rarity:0,current:1,target:1,unlocked:true,date:p.data.today,shared:false},{id:'tasks_5',category:'tasks',rarity:0,current:3,target:5,unlocked:false,date:null,shared:false}]},team:[{id:'p',name:'Alex',...v}],goals:[{id:'xp',current:4,target:5,complete:false}],history:[]};p.data.rows=[{id:'x',date:p.data.today,name:'Today',done:true,person:'p'}];p.render()});assert.ok(await page.locator('.dashboard-card .goal-progress').first().isVisible());await noOverflow(page);await route(page,'challenges');assert.ok(await page.locator('.challenge-profile .level-pill').isVisible());assert.match(await page.locator('.challenge-profile').textContent(),/96 Hubits/);assert.ok(await page.locator('.badge-shelf [data-badge=tasks_1] .hub-badge[data-earned=true]').isVisible());assert.match(await page.locator('.badge-shelf [data-badge=tasks_5]').innerText(),/3 \/ 5/);await noOverflow(page);}finally{await page.close()}});

for(const lang of ['de','en'])await test(lang+' setup stepper, isolated demo search and safe defer on mobile',async()=>{const page=await browser.newPage({viewport:{width:320,height:844},isMobile:true,hasTouch:true,colorScheme:'dark'});try{await open(page,lang,true);const before=await page.evaluate(()=>JSON.stringify(window.panel.data));await page.evaluate(()=>{window.panel.wizard=true;window.panel.openSettings('edit-general')});assert.equal(await page.locator('.setup-steps button').count(),4);assert.equal(await page.locator('[data-action="save"]').count(),0);await noOverflow(page);await page.locator('.setup-demo [data-action="demo-start"]').click();await demoRoute(page,'search');const query=await page.evaluate(()=>window.panel.demoName('rice'));await page.locator('[data-demo-field="searchQuery"]').fill(query);await page.locator('[data-action="demo-search"]').click();assert.ok(await page.locator('.demo-row [data-action="demo-page"][data-id="pantry"]').isVisible());await noOverflow(page);await page.locator('[data-action="demo-exit"]').click();assert.ok(await page.locator('.setup-progress').isVisible());assert.equal(await page.evaluate(()=>JSON.stringify(window.panel.data)),before);await page.locator('[data-action="guide-next"]').click();assert.equal(await page.evaluate(()=>window.panel.editTab),'people');await page.locator('[data-action="guide-next"]').click();await page.locator('[data-action="guide-next"]').click();assert.ok(await page.locator('[data-action="save"]').isVisible());await page.evaluate(()=>{window.panel.draft.preferences.planned_time=false;window.panel.render()});await page.locator('[data-action="guide-later"]').click();const modal=page.locator('dialog.app-dialog');await modal.locator('[data-dialog-cancel]').click();assert.equal(await page.evaluate(()=>window.panel.wizard),true);await page.locator('[data-action="guide-later"]').click();await modal.locator('[data-dialog-confirm]').click();assert.equal(await page.evaluate(()=>window.panel.wizard),false);assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/change')).length),0);}finally{await page.close()}});

await test('Production host defers locale replacement during demo and cooking but not account changes',async()=>{const page=await browser.newPage({viewport:{width:320,height:844},isMobile:true,hasTouch:true});try{await page.goto(url);await page.evaluate(async ({fixture})=>{await import('/panel.js');const h=document.createElement('haushalt-planer-panel-v049');window.host=h;window.makeHA=(id,language)=>({user:{id,is_admin:false},locale:{language},themes:{darkMode:false},states:{},services:{notify:{}},callWS:async v=>{if(v.type.endsWith('/get'))return {...structuredClone(fixture),self_person:id};if(v.type.endsWith('/dashboard'))return {order:[],visible:[],person:'',start:'dashboard'};throw Error(v.type)}});h.hass=window.makeHA('a','de');document.getElementById('mount').append(h)},fixture);await page.waitForFunction(()=>window.host.innerPanel?.data&&!window.host.innerPanel.busy);await page.evaluate(()=>{window.panel=window.host.innerPanel});await page.evaluate(()=>{const h=window.host;window.oldPanel=h.innerPanel;h.innerPanel.startDemo();h.innerPanel.demoClick('demo-page','shopping');h.hass=window.makeHA('a','en')});assert.equal(await page.evaluate(()=>window.host.innerPanel===window.oldPanel&&window.host.innerPanel.demoPage==='shopping'),true);await page.evaluate(()=>{const h=window.host;h.innerPanel.endDemo();h.innerPanel.recipeCooking=true;h.hass=window.makeHA('a','en')});assert.equal(await page.evaluate(()=>window.host.innerPanel===window.oldPanel),true);await page.evaluate(()=>window.host.hass=window.makeHA('b','en'));await page.waitForFunction(()=>window.host.innerPanel?.data?.self_person==='b'&&!window.host.innerPanel.busy);assert.deepEqual(await page.evaluate(()=>({locale:window.host.locale,demo:window.host.innerPanel.demoActive,cooking:window.host.innerPanel.recipeCooking})),{locale:'en',demo:false,cooking:false});}finally{await page.close()}});
for(const lang of ['de','en'])await test(lang+' centered add icon and accessible import controls',async()=>{const page=await browser.newPage({viewport:{width:320,height:844},isMobile:true,hasTouch:true});try{await open(page,lang,false);const plus=page.locator('.quick-create');assert.ok(await plus.evaluate(el=>{const a=el.getBoundingClientRect(),b=el.querySelector('svg').getBoundingClientRect();return Math.abs(a.x+a.width/2-b.x-b.width/2)<1&&Math.abs(a.y+a.height/2-b.y-b.height/2)<1}));await route(page,'recipes');await page.locator('.recipe-import-card summary').click();assert.ok(await page.locator('[data-recipe-import]').isVisible());assert.ok(await page.locator('[data-recipe-source]').isVisible());assert.ok(await page.locator('[data-action="recipe-source-url"]').isVisible());assert.ok(await page.locator('[data-recipe-document]').isVisible());await noOverflow(page)}finally{await page.close()}});
for(const lang of ['de','en'])await test(lang+' audit demo tomorrow across week and year boundaries; shopping reconciliation',async()=>{const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});try{await open(page,lang,false);for(const [today,week,expected] of [['2026-12-06','2026-11-30','2026-12-07'],['2026-12-31','2026-12-28','2027-01-01'],['2028-02-28','2028-02-28','2028-02-29']]){await page.evaluate(({today,week})=>{const p=window.panel;if(p.demoActive)p.endDemo();p.data.today=today;p.data.week=week;p.startDemo();p.demoState.meals=[];p.demoState.pantry=[];p.demoState.servings=1;p.demoExtraClick('demo-recipe-plan','rice');p.render()},{today,week});const result=await page.evaluate(()=>{const p=window.panel,s=p.demoState,day=s.meals[0].day,d=new Date(p.demoWeekStart()+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+day);return {date:d.toISOString().slice(0,10),offset:s.mealWeekOffset,selected:s.mealDay,day}});assert.equal(result.date,expected);assert.equal(result.offset,Math.floor(result.day/7));assert.equal(result.selected,result.day);assert.equal(await page.locator('[data-demo-field="mealDay"]').inputValue(),String(result.day));await page.evaluate(()=>{const p=window.panel;p.demoAddShopping('rice',50,'g');p.demoSyncIngredients();p.demoState.meals[0].servings=4;p.demoSyncIngredients();p.demoSyncIngredients();p.render()});assert.deepEqual(await page.evaluate(()=>window.panel.demoState.shopping.filter(x=>x.key==='rice').map(x=>x.qty)),[50,400]);await noOverflow(page)}}finally{await page.close()}});
for(const lang of ['de','en'])await test(lang+' compact demo calendar keeps days aligned and checklists collapsed',async()=>{const page=await browser.newPage({viewport:{width:1280,height:920}});try{await open(page,lang,false);await page.evaluate(()=>window.panel.startDemo());await demoRoute(page,'calendar');const cards=page.locator('.week-grid .day-card');assert.equal(await cards.count(),7);assert.equal(await page.locator('.week-grid .demo-checklist[open]').count(),0);const rects=await cards.evaluateAll(els=>els.map(e=>({x:e.offsetLeft,y:e.offsetTop,h:e.offsetHeight})));assert.equal(rects[0].y,rects[1].y);assert.ok(rects[2].y>rects[0].y);await page.setViewportSize({width:320,height:844});await noOverflow(page)}finally{await page.close()}});
 for(const lang of ['de','en'])await test(lang+' school organization profile responsive and private fields visible',async()=>{const page=await browser.newPage({viewport:{width:320,height:844},isMobile:true,hasTouch:true});try{await open(page,lang,false);await page.evaluate(lang=>{const p=window.panel;p.tab='family';p.data.preferences.family_enabled=true;const local=lang==='de',tr=(a,b)=>local?a:b,when='2026-12-01T10:00:00+01:00';const event=(id,kind,fields)=>({id,kind,start:when,end:when,note:'',...fields});p.privateId='school';p.privateItems=[{id:'school',name:'Leo',profile_type:'child'},{id:'parent',name:'Erika',profile_type:'senior'},{id:'personal',name:tr('Meine Aufgaben','My tasks'),profile_type:'personal'}];const grade=event('g1','grade',{subject:tr('Mathematik','Mathematics'),title:tr('Klassenarbeit','Exam'),grade:local?'2+':'B+'}),todo=event('t1','homework',{title:tr('Lesetagebuch fertigstellen','Finish reading journal'),subject:tr('Deutsch','English'),done:false}),meeting=event('e1','parent_meeting',{title:tr('Elternabend','Parent meeting'),occurrence:'2026-12-03T19:00:00+01:00'});p.privateRecord={id:'school',name:'Leo',profile_type:'child',can_manage:true,revision:0,organization:{open_count:1,overdue_count:0,open_todos:[todo],recent_grades:[grade],grade_count:1,homework_plan:{total:1,overdue:0,planned_minutes:25,items:[{...todo,due_day:'2026-12-01',study_day:'2026-11-30',study_minutes:25}]}},rows:[grade,todo,meeting],upcoming:[meeting],page:0,page_size:40,total:3};p.render()},lang);assert.equal(await page.locator('[data-private-select]').inputValue(),'school');assert.ok(await page.getByRole('heading',{name:'Leo',exact:true}).isVisible());assert.ok(await page.locator('[data-homework-plan]').isVisible());assert.match(await page.locator('[data-homework-plan]').innerText(),/25/);assert.ok(await page.locator('[data-action="private-toggle-todo"]').first().isVisible());assert.ok(await page.locator('[data-action="private-new-event"][data-id="grade"]').isVisible());await noOverflow(page)}finally{await page.close()}});
 for(const lang of ['de','en'])await test(lang+' family calendar automatically loads, deduplicates and never copies without review',async()=>{const page=await browser.newPage({viewport:{width:320,height:844},isMobile:true,hasTouch:true});try{await openFamilyCalendar(page,lang);await page.locator('.family-calendar-selection>summary').click();await page.locator('[data-family-calendar="calendar.school"]').check();assert.equal(await page.locator('[data-family-calendar-auto]').count(),0);await page.locator('.family-calendar-row').first().waitFor();assert.equal(await page.locator('.family-calendar-row').count(),1);assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/calendar_read')).length),2);
 const familySelection=await page.evaluate(()=>JSON.stringify(Object.entries(localStorage).filter(([k])=>k.startsWith('alltagshub:family-calendars:'))));
 await page.locator('.family-calendar-filter>summary').click();
 await page.locator('[data-family-filter-source]').selectOption('calendar.school');
 await page.locator('[data-family-filter-query]').fill('no matching fixture');
 await page.locator('[data-family-filter-apply]').click();
 assert.equal(await page.locator('.family-calendar-row').count(),0);
 await page.locator('[data-family-filter-query]').fill(lang==='de'?'elternabend':'parent meeting');
 await page.locator('[data-family-filter-apply]').click();
 assert.equal(await page.locator('.family-calendar-row').count(),1);
 assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/calendar_read')).length),2);
 assert.equal(await page.evaluate(()=>JSON.stringify(Object.entries(localStorage).filter(([k])=>k.startsWith('alltagshub:family-calendars:')))),familySelection);
 await noOverflow(page);
 if(process.env.ALLTAGSHUB_CAPTURE==='1'){await page.setViewportSize({width:430,height:1000});await noOverflow(page);await page.screenshot({path:new URL('../assets/screenshots/'+lang+'-family-calendar-filter-mobile.png',import.meta.url).pathname,animations:'disabled'});await page.setViewportSize({width:320,height:844});}
 await page.locator('[data-family-filter-reset]').click();await page.locator('.family-calendar-filter>summary').click();

 await page.evaluate(()=>{const p=window.panel,old=p._hass.callWS;window.familyConnection={connected:false};p.platformClient.adapter.connection=()=>window.familyConnection;p._hass.callWS=async v=>{if(v.type.endsWith('/calendar_read')&&!window.familyReleased){window.familyBlocked=true;await new Promise(r=>window.familyRelease=r)}return old(v)};p.render()});
 assert.equal(await page.locator('[data-family-calendar-load]').isDisabled(),true);assert.equal(await page.locator('.family-calendar-row').count(),1);assert.equal(await page.locator('[data-family-calendar-copy]').isDisabled(),true);assert.equal(await page.locator('[data-family-calendar-homework]').isDisabled(),true);
 await page.evaluate(()=>{window.familyConnection.connected=true;window.panel.render()});await page.waitForFunction(()=>window.familyBlocked);
 assert.equal(await page.locator('.family-calendar-row').count(),1);await page.evaluate(()=>{window.familyReleased=true;window.familyRelease()});
 await page.waitForFunction(()=>window.calls.filter(v=>v.type.endsWith('/calendar_read')).length===4);await page.waitForFunction(()=>!window.panel.shadowRoot.querySelector('[data-family-calendar-load]').disabled);
 await noOverflow(page);assert.equal(await page.locator('[data-family-calendar-copy]').isEnabled(),true);await page.locator('[data-family-calendar-copy]').click();await page.locator('[data-dialog-confirm]').click();await page.waitForFunction(()=>window.panel.privateDraft?.kind==='school_event');assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/private')&&!['list','detail'].includes(v.payload?.action)).length),0);assert.equal(await page.evaluate(()=>window.panel.privateDraft.title),lang==='de'?'Elternabend · Beispiel':'Parent meeting · sample');await page.evaluate(()=>{window.panel.privateDraft=null;window.panel.render()});await page.locator('[data-family-calendar-homework]').click();await page.locator('[data-dialog-confirm]').click();await page.waitForFunction(()=>window.panel.privateDraft?.kind==='homework');assert.equal(await page.evaluate(()=>window.panel.privateDraft.end),'');await page.evaluate(()=>{const p=window.panel;p.privateDraft=null;p.privateId='other';p.privateRecord={id:'other',name:'Other',profile_type:'personal',rows:[],upcoming:[],organization:{},page:0,page_size:40,total:0};p.render()});assert.equal(await page.locator('.family-calendar-row').count(),0);assert.equal(await page.locator('[data-family-calendar="calendar.school"]').isChecked(),false);assert.equal(await page.evaluate(()=>Object.values(localStorage).some(x=>x.includes('Elternabend · Beispiel')||x.includes('Parent meeting · sample'))),false)}finally{await page.close()}});
 for(const lang of ['de','en'])for(const tab of ['recipes','meals','shopping'])await test(lang+' AI '+tab+' consent, preview, editable draft only',async()=>{const page=await browser.newPage({viewport:{width:320,height:844},isMobile:true,hasTouch:true});try{await openAI(page,lang,tab);await page.locator('.alltagshub-ai .ai-main').evaluate(d=>{d.open=true});await page.locator('[data-ai-text]').fill('Explicit sample text');await page.locator('[data-ai-generate]').click();await page.locator('[data-dialog-cancel]').click();assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/ai_draft')).length),0);await page.locator('[data-ai-generate]').click();await page.locator('[data-dialog-confirm]').click();await page.locator('[data-ai-adopt]').first().waitFor();await noOverflow(page);{const sent=await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/ai_draft'))[0].payload.text);if(tab==='meals'){assert.ok(sent.startsWith('Explicit sample text\n\n'));assert.doesNotMatch(sent,/Eigene Rezepte des Haushalts|own recipes/);assert.match(sent,lang==='de'?/Jahreszeit: (Winter|Frühling|Sommer|Herbst) – bevorzugt saisonale Zutaten/:/Season: (winter|spring|summer|autumn) – prefer seasonal ingredients/)}else assert.equal(sent,'Explicit sample text')}await page.locator('[data-ai-adopt]').first().click();const draft=await page.evaluate(tab=>{const p=window.panel;return ({recipes:p.recipeDraft,meals:p.mealDraft,shopping:p.shoppingDraft,family:p.privateDraft})[tab]},tab);assert.ok(draft);if(tab==='recipes'){assert.equal(draft.yield,'2');assert.match(draft.title,/Pasta|pasta/);assert.equal(draft.id,'')}if(tab==='meals'){assert.equal(draft.recipe_id,'');assert.equal(draft.generated_recipe.ingredients,'200 g Rice');assert.equal(draft.servings,2);assert.ok(await page.locator('.meal-generated-recipe').isVisible())}if(tab==='shopping')assert.equal(draft.quantity,'2');if(tab==='family'){assert.equal(draft.kind,'todo');assert.equal(draft.start,'')}assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/change')||v.type.endsWith('/private')&&!['list','detail'].includes(v.payload?.action)).length),0);assert.equal(await page.evaluate(()=>Object.values(localStorage).some(x=>x.includes('Explicit sample text'))),false)}finally{await page.close()}});
 for(const lang of ['de','en'])await test(lang+' family view has no generic AI and native date fields stay inside cards',async()=>{
  const page=await browser.newPage({viewport:{width:320,height:844},isMobile:true,hasTouch:true});
  try{await openAI(page,lang,'family');assert.equal(await page.locator('.alltagshub-ai,.ai-context-trigger').count(),0);
   await page.evaluate(()=>{const p=window.panel;p.privateOpenDraft('record',{name:'Test',birth:'1976-02-04',profile_type:'adult'})});
   const date=page.locator('.private-form input[type=date]');await date.waitFor();assert.ok(await date.evaluate(e=>{const a=e.getBoundingClientRect(),b=e.closest('.private-form').getBoundingClientRect();return a.left>=b.left&&a.right<=b.right-8}));await noOverflow(page);
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])for(const dark of [false,true])await test(lang+' Today wide layout and mobile regression '+(dark?'dark':'light'),async()=>{
  const page=await browser.newPage({viewport:{width:1440,height:950},colorScheme:dark?'dark':'light'});
  try{
   await openAI(page,lang,'dashboard');
   await page.evaluate(async({lang,dark})=>{const p=window.panel,{installExperienceUI}=await import('/experience-ui.js');installExperienceUI(p.constructor,lang);p.hass.themes={darkMode:dark};p.data.self_person='p';p.data.rows=[{id:'one',date:p.data.today,name:'Long household task with a descriptive title',person:'p',done:false},{id:'two',date:p.data.today,name:'Other account task',person:'other',done:false}];p.data.today_meals={items:[],total:0};p.data.preferences.meals_enabled=true;p.data.preferences.shopping_enabled=true;p.render()},{lang,dark});
   const grid=page.locator('.experience-today-grid'),tasks=grid.locator('.experience-today-tasks');
   const geometry=()=>grid.evaluate(e=>({width:e.parentElement.clientWidth,cols:getComputedStyle(e).gridTemplateColumns.split(' ').length,cards:[...e.children].map(c=>{const r=c.getBoundingClientRect(),s=getComputedStyle(c);return {x:r.x,y:r.y,w:r.width,h:r.height,border:s.borderTopWidth,radius:s.borderTopLeftRadius}})}));
   assert.equal(await grid.getAttribute('data-card-count'),'3');assert.equal(await grid.getAttribute('data-layout'),'designstudio');let g=await geometry();assert.equal(g.cols,3,JSON.stringify(g));assert.ok(g.cards.length===3&&Math.abs(g.cards[0].w-g.cards[1].w)<2&&Math.abs(g.cards[0].y-g.cards[1].y)<2&&Math.abs(g.cards[1].y-g.cards[2].y)<2,JSON.stringify(g));assert.ok(await page.locator('.workspace-sidebar').isVisible());assert.equal(await page.locator('.workspace-greeting').count(),0);assert.equal(await page.locator('.workspace-week-strip').count(),0);assert.equal(await page.locator('.workspace-dial').count(),0);assert.ok(await page.locator('.premium-today-progress progress').isVisible());assert.equal(await page.locator('.experience-today-quick').count(),0);assert.equal(await page.locator('.today-more-details').count(),0);assert.ok(await page.locator('.today-primary .experience-today-tasks').evaluate(e=>parseFloat(getComputedStyle(e).borderTopLeftRadius)>=12));
   assert.equal(await tasks.getByText('Other account task').count(),0);
   assert.equal(await page.locator('.experience-today-counts strong').first().textContent(),'1');
   assert.equal(await page.locator('.experience-today-counts .premium-metric-icon').count(),3);assert.ok(await page.locator('.experience-today-counts .premium-metric-icon').evaluateAll(icons=>icons.every(icon=>getComputedStyle(icon).display==='none')));
   const visual=await page.locator('.experience-today-counts > div').first().evaluate(e=>{const s=getComputedStyle(e);return {background:s.backgroundColor,radius:parseFloat(s.borderTopLeftRadius),revision:getComputedStyle(e.getRootNode().host).getPropertyValue('--premium-visual-version').trim()}});
   assert.equal(visual.revision,'3');assert.ok(visual.radius>=12,JSON.stringify(visual));assert.notEqual(visual.background,'rgba(0, 0, 0, 0)');assert.equal(await page.locator('.experience-today-counts > div').nth(1).evaluate(e=>getComputedStyle(e).borderInlineStartWidth),'0px');assert.ok(await page.locator('.today-attention').evaluate(e=>e.compareDocumentPosition(e.parentElement.querySelector('.experience-today-grid'))&Node.DOCUMENT_POSITION_FOLLOWING));assert.equal(await page.locator('.experience-today-counts strong').first().evaluate(e=>getComputedStyle(e).fontVariantNumeric),'tabular-nums');
   assert.equal(await page.locator('.premium-today-progress progress').evaluate(e=>e.value),0);
   assert.ok(await page.locator('.experience-today-calendar').isVisible());
   assert.equal(await page.locator('.intelligent-row').count(),2);
   assert.ok(await page.locator('.intelligent-row').first().evaluate(e=>{const p=e.parentElement,s=getComputedStyle(p),left=parseFloat(s.paddingLeft)||0,right=parseFloat(s.paddingRight)||0,box=e.getBoundingClientRect(),parent=p.getBoundingClientRect(),border=parseFloat(s.borderLeftWidth)||0;return Math.abs(box.width-(p.clientWidth-left-right))<4&&Math.abs(box.left-(parent.left+border+left))<4&&e.scrollWidth<=e.clientWidth+2}));
   await page.evaluate(()=>{window.panel.data.pantry=[];window.panel.render()});assert.equal(await page.locator('.intelligent-row').count(),1);assert.ok(await page.locator('.intelligent-row').first().evaluate(e=>{const p=e.parentElement,s=getComputedStyle(p),left=parseFloat(s.paddingLeft)||0,right=parseFloat(s.paddingRight)||0,box=e.getBoundingClientRect(),parent=p.getBoundingClientRect(),border=parseFloat(s.borderLeftWidth)||0;return Math.abs(box.width-(p.clientWidth-left-right))<4&&Math.abs(box.left-(parent.left+border+left))<4&&e.scrollWidth<=e.clientWidth+2}));
   await page.setViewportSize({width:900,height:950});g=await geometry();assert.equal(g.cols,2,JSON.stringify(g));assert.ok(Math.abs(g.cards[0].w-g.cards[1].w)<2&&Math.abs(g.cards[1].y-g.cards[0].y)<2&&g.cards[2].w>g.cards[0].w,JSON.stringify(g));assert.equal(await page.locator('.workspace-sidebar').isVisible(),false);await noOverflow(page);
   // A narrow HA content region on a wide viewport behaves like a phone.
   await page.setViewportSize({width:1440,height:950});await page.evaluate(()=>window.panel.style.maxWidth='540px');
   g=await geometry();assert.equal(g.cols,1,JSON.stringify(g));assert.equal(await page.locator('.workspace-sidebar').isVisible(),false);await noOverflow(page);
   await page.evaluate(()=>{window.panel.style.maxWidth='';window.panel.data.today_meals={items:[{title:'Vegetable pasta',slot:'dinner'}],total:1};window.panel.render()});
   g=await geometry();assert.equal(await grid.getAttribute('data-card-count'),'4');assert.equal(g.cols,3,JSON.stringify(g));assert.ok(await page.locator('.experience-today-meals').getByText('Vegetable pasta').isVisible());
   for(const width of [320,390,430,768,1024,1440]){await page.setViewportSize({width,height:950});await noOverflow(page);if(width<=430){g=await geometry();assert.equal(g.cols,1);assert.equal(await page.locator('.experience-calendar-disabled').isVisible(),false)}}
   await page.setViewportSize({width:390,height:950});assert.equal(await page.locator('.experience-today-quick').count(),0);assert.ok(await page.locator('header [data-action="quick-create"]').isVisible());
   assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/change')).length),0);
  }finally{await page.close()}
 });


 for(const lang of ['de','en'])await test(lang+' member cards and food fields remain separate and aligned',async()=>{
  const page=await browser.newPage({viewport:{width:1280,height:950},colorScheme:'dark'});
  try{
   await openAI(page,lang,'dashboard');
   await page.evaluate(()=>{const p=window.panel;p.data.preferences.family_enabled=true;p.data.people=[{id:'one',name:'Alex',days:[0,1,2],budget:120,absences:[],food:{avoid:'Peanuts'}},{id:'two',name:'Sam',days:[3,4],budget:90,absences:[],food:{dislike:'Mushrooms'}}];p.openSettings('edit-people')});
   const cards=page.locator('.person-editor-card');assert.equal(await cards.count(),2);
   assert.match(await cards.first().locator('.person-card-heading').innerText(),/Alex/);
   assert.match(await cards.last().locator('.person-card-heading').innerText(),/Sam/);
   assert.equal(await cards.first().locator('[data-food-field="avoid"]').inputValue(),'Peanuts');
   assert.equal(await cards.last().locator('[data-food-field="dislike"]').inputValue(),'Mushrooms');
   const geometry=()=>cards.evaluateAll(nodes=>nodes.map(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e),fields=[...e.querySelectorAll('.food-profile-fields textarea')].map(x=>{const b=x.getBoundingClientRect();return {x:b.x,y:b.y,w:b.width,h:b.height}});return {top:r.top,bottom:r.bottom,border:parseFloat(s.borderTopWidth),fields}}));
   let g=await geometry();assert.ok(g.every(x=>x.border>=1));assert.ok(g[1].top-g[0].bottom>=12);assert.ok(Math.abs(g[0].fields[0].y-g[0].fields[1].y)<2);
   await cards.first().locator('[data-kind="people"][data-field="name"]').fill('Alex updated');assert.match(await cards.first().locator('.person-card-heading').innerText(),/Alex updated/);
   await page.setViewportSize({width:320,height:844});await noOverflow(page);g=await geometry();assert.ok(g[0].fields.every(x=>Math.abs(x.x-g[0].fields[0].x)<2));assert.ok(g[0].fields[1].y>=g[0].fields[0].y+g[0].fields[0].h);
   assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/change')).length),0);
   const names=await page.evaluate(()=>window.panel.navigationGroups().flatMap(g=>g[3]).filter(x=>['people-view','family'].includes(x[0])).map(x=>x[1]));assert.equal(names.length,2);assert.notEqual(names[0],names[1]);
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])await test(lang+' UX system: unique routes, task card separation and inline planning',async()=>{
  const page=await browser.newPage({viewport:{width:320,height:844},isMobile:true,hasTouch:true,colorScheme:'dark'});
  try{
   await openAI(page,lang,'dashboard');
   const groups=await page.evaluate(()=>{const p=window.panel;p.data.preferences.family_enabled=true;p.data.preferences.finance_enabled=true;return p.navigationGroups().map(g=>[g[0],g[3].map(x=>x[0])])});
   const keys=groups.flatMap(g=>g[1]);assert.equal(keys.length,new Set(keys).size);assert.ok(groups.find(g=>g[0]==='family')[1].includes('family'));assert.ok(groups.find(g=>g[0]==='kitchen')[1].includes('shopping'));
   await page.evaluate(()=>{const p=window.panel;p.openSettings('edit-tasks');const template=p.draft.tasks[0];p.draft.tasks=[{...template,id:'a',name:'First',planned:false},{...template,id:'b',name:'Second',planned:false}];p.render()});
   const cards=page.locator('.task-editor-card');assert.equal(await cards.count(),2);assert.ok(await cards.evaluateAll(nodes=>{const a=nodes[0].getBoundingClientRect(),b=nodes[1].getBoundingClientRect();return b.top-a.bottom>=12&&nodes.every(x=>parseFloat(getComputedStyle(x).borderTopWidth)>=1)}));
   await cards.first().locator('details').filter({has:page.locator('[data-action="enable-plan"]')}).locator(':scope > summary').click();await cards.first().locator('[data-action="enable-plan"]').click();assert.ok(await cards.first().locator('[data-action="disable-plan"]').isVisible());
   assert.equal(await page.evaluate(()=>window.panel.draft.tasks[1].planned),false);assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/change')).length),0);
   await noOverflow(page);
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])await test(lang+' unified large-title module headings across screen sizes and themes',async()=>{
  for(const dark of [false,true]){
   const page=await browser.newPage({viewport:{width:1280,height:950},colorScheme:dark?'dark':'light'});
   try{
    await openAI(page,lang,'dashboard');
    const verify=async()=>{const heading=page.locator('.pageintro').first();await heading.waitFor();const geometry=await heading.evaluate(e=>{const s=getComputedStyle(e),host=getComputedStyle(e.getRootNode().host);return {border:parseFloat(s.borderTopWidth),title:parseFloat(getComputedStyle(e.querySelector('h2')).fontSize),background:s.backgroundColor,hero:host.getPropertyValue('--hero').trim(),width:e.getBoundingClientRect().width,scroll:e.scrollWidth,client:e.clientWidth}});assert.ok(geometry.border===0&&geometry.title>=24,JSON.stringify(geometry));assert.equal(geometry.background,'rgba(0, 0, 0, 0)');assert.ok(geometry.scroll<=geometry.client+2,JSON.stringify(geometry));await noOverflow(page);return geometry.background};
    const hero=await verify();
    for(const tab of ['shopping','pantry','meals','recipes','search','week','family']){
     await page.evaluate(tab=>{const p=window.panel;p.tab=tab;p.render()},tab);
     assert.equal(await verify(),hero,tab);
    }
    await page.evaluate(()=>window.panel.openSettings('edit-general'));assert.equal(await verify(),hero);
    await page.setViewportSize({width:320,height:844});assert.equal(await verify(),hero);
    await page.evaluate(()=>{window.panel.draft=null;window.panel.tab='shopping';window.panel.render()});assert.equal(await verify(),hero);
   }finally{await page.close()}
  }
 });
 for(const lang of ['de','en'])await test(lang+' visual meal cards and planned cooking portions',async()=>{
  const page=await browser.newPage({viewport:{width:390,height:950},colorScheme:'dark'});
  try{
   await openAI(page,lang,'dashboard');
   await page.evaluate(async lang=>{const p=window.panel,{installExperienceUI}=await import('/experience-ui.js');installExperienceUI(p.constructor,lang);p.data.preferences.meals_enabled=true;p.data.preferences.recipes_enabled=true;p.data.preferences.pantry_enabled=true;
    const c=document.createElement('canvas');c.width=40;c.height=40;const ctx=c.getContext('2d');ctx.fillStyle='#729a72';ctx.fillRect(0,0,40,40);const image=c.toDataURL('image/jpeg').split(',')[1];
    const request=p.request.bind(p);p.request=async(type,payload)=>{if(type==='recipe_read'&&payload.action==='meal_cards')return {items:[{id:'r',time:'25 min',image}]};if(type==='recipe_read'&&payload.action==='detail')return {...p.recipeBlank(),id:'r',title:'Pasta',yield:'2',ingredients:'200 g pasta',instructions:'Cook'};if(type==='meal_read'&&payload.action==='today_ingredients')return {missing:1,manual:0,matched:2};return request(type,payload)};
    p.data.today_meals={items:[{id:'m',title:'Pasta',slot:'dinner',servings:4,recipe_id:'r',recipe_available:true,base_servings:0}],total:1};p.render()
   },lang);
   await page.locator('.today-meal-featured .today-meal-picture img').waitFor();
   assert.match(await page.locator('.today-meal-copy').innerText(),/25 min/);
   assert.match(await page.locator('.today-ingredient-summary').innerText(),/1/);
   await noOverflow(page);
   await page.evaluate(()=>{const p=window.panel;p.data.today_meals={items:[...p.data.today_meals.items,{id:'m2',title:'Soup',slot:'lunch',servings:2,recipe_available:false}],total:2};p.render()});
   assert.equal(await page.locator('.today-meal-card').count(),2);assert.equal(await page.locator('.today-meal-featured').count(),0);
   await noOverflow(page);
   await page.locator('.today-meal-actions button').last().click();await page.locator('.cook-mode').waitFor();
   assert.equal(await page.evaluate(()=>window.panel.recipeServings),4);
   assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/change')).length),0);
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])for(const dark of [false,true])await test(lang+' iPhone orientation roundtrip preserves recipe layout '+(dark?'dark':'light'),async()=>{
  const page=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true,colorScheme:dark?'dark':'light'});
  try{
   await openAI(page,lang,'recipes');await page.evaluate(async({lang,dark})=>{const p=window.panel,{installMobileUI}=await import('/mobile-ui.js'),{installExperienceUI}=await import('/experience-ui.js');installMobileUI(p.constructor,lang);installExperienceUI(p.constructor,lang);p._hass.themes={darkMode:dark};p.recipeQuery='Pasta';p.recipeCategory='Dinner';p.recipeCategoryList=['Dinner'];p.recipeFavorites=true;p.recipeItems=[{id:'pasta',title:'Pasta',yield:'2',categories:['Dinner'],images:[],favorite:true,totalTime:'20 min'}];p.recipeTotal=1;p.render()},{lang,dark});
   const dock=page.locator('.mobile-dock'),nav=page.locator('nav.group-nav'),actions=page.locator('.recipe-library-actions');
   const geometry=()=>actions.evaluate(el=>({height:el.getBoundingClientRect().height,card:el.parentElement.getBoundingClientRect().height}));
   const initial=await geometry();
   for(const size of [{width:852,height:393},{width:393,height:852},{width:852,height:393},{width:393,height:852}]){
    await page.setViewportSize(size);await dock.waitFor();assert.equal(await nav.isVisible(),false);await noOverflow(page);
    const dimensions=await geometry();assert.ok(dimensions.height<=100,JSON.stringify(dimensions));assert.ok(dimensions.card<=230,JSON.stringify(dimensions));
    assert.equal(await page.locator('[data-recipe-query]').inputValue(),'Pasta');assert.equal(await page.locator('[data-recipe-category]').inputValue(),'Dinner');assert.ok(await page.locator('[data-recipe-favorites]').isChecked());assert.equal(await page.locator('.recipe-row').count(),1);
   }
   const final=await geometry();assert.ok(Math.abs(final.card-initial.card)<3,JSON.stringify({initial,final}));
   await page.setViewportSize({width:852,height:393});await page.locator('[data-mobile-more]').click();await page.locator('.mobile-more-panel').waitFor();await page.setViewportSize({width:393,height:852});assert.ok(await page.locator('.mobile-more-panel').isVisible());await page.locator('[data-mobile-close]').click();
   assert.equal(await page.evaluate(()=>window.calls.filter(v=>/\/(change|ai_draft)$/.test(v.type)).length),0);
  }finally{await page.close()}
 });

 for(const lang of ['de','en'])await test(lang+' iPhone orientation roundtrip real HA host and container resizing',async()=>{
  const page=await browser.newPage({viewport:{width:393,height:852},screen:{width:393,height:852},isMobile:true,hasTouch:true,colorScheme:'light'});
  try{
   await page.goto(url);
   await page.evaluate(async({fixture,lang})=>{
    await import('/panel.js');
    const h=document.createElement('haushalt-planer-panel-v049');
    const data={...structuredClone(fixture),preferences:{...fixture.preferences,recipes_enabled:true,family_enabled:true},access:{role:'admin',managed:false,restricted:false,others:true,person_id:'',actions:[]}};
    window.calls=[];h.hass={user:{id:'rotation-host-fixture',is_admin:true},locale:{language:lang},themes:{darkMode:false},states:{},services:{notify:{}},config:{time_zone:'Europe/Berlin'},callWS:async v=>{window.calls.push(v);if(v.type.endsWith('/get'))return structuredClone(data);if(v.type.endsWith('/dashboard'))return {start:'dashboard',order:[],visible:[],person:''};if(v.type.endsWith('/recipe_read'))return {items:[],total:0,page:0};if(v.type.endsWith('/meal_read'))return {items:[]};throw Error('Unexpected mocked request '+v.type)}};
    document.getElementById('mount').append(h);window.host=h;
   },{fixture,lang});
   await page.waitForFunction(()=>window.host.innerPanel?.data&&!window.host.innerPanel.busy);await page.evaluate(()=>{window.panel=window.host.innerPanel});
   await page.evaluate(()=>{const p=window.panel=window.host.innerPanel;p.tab='recipes';p.recipeQuery='Pasta';p.recipeCategoryList=['Dinner'];p.recipeCategory='Dinner';p.recipeFavorites=true;p.recipeItems=Array.from({length:24},(_,i)=>({id:'recipe-'+i,title:i%2?'Allgäuer Käsespätzle':'15-Minuten Spinat-Pilz-Pasta, so schnell & so lecker',yield:i%3?'2':'6',categories:i%3?['Dinner','Vegetarisch']:[],images:i%3===0?['data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a0AAAAABJRU5ErkJggg==']:i%3===1?['media:'+'a'.repeat(64)]:[],favorite:!!(i%2),totalTime:'20 min'}));p.recipeTotal=24;p.render();window.originalInput=p.shadowRoot.querySelector('[data-recipe-query]');window.originalInput.value='Unsaved text'});
   const dock=page.locator('.mobile-dock'),nav=page.locator('nav.group-nav'),more=page.locator('[data-mobile-more]');
   async function layout(expected){
    await page.waitForFunction(mode=>window.panel.getAttribute('data-mobile-layout')===mode,expected==='wide'?null:expected);
    assert.equal(await dock.count(),1);
    assert.equal(await dock.isVisible(),expected!=='wide');
    const sidebar=page.locator('.workspace-sidebar');
    const visibleNav=Number(await nav.isVisible())+Number(await sidebar.isVisible());
    assert.equal(visibleNav,expected==='wide'?1:0,'Exactly one desktop navigation, or the mobile dock');
    if(expected==='wide')return;
    const g=await dock.evaluate(e=>{const b=e.getBoundingClientRect(),p=e.getRootNode().host,r=p.getBoundingClientRect(),buttons=[...e.children];return {left:b.left,right:b.right,width:b.width,height:b.height,bottom:b.bottom,hostLeft:r.left,hostRight:r.right,viewport:Math.min(innerWidth,document.documentElement.clientWidth),display:getComputedStyle(buttons[0]).display,buttonOverflow:buttons.some(x=>x.scrollWidth>x.clientWidth+1),count:buttons.length}});
    assert.ok(g.left>=g.hostLeft-2&&g.right<=Math.min(g.hostRight,g.viewport)+2&&g.width>0&&g.count>=2&&!g.buttonOverflow,JSON.stringify(g));
    assert.equal(g.display,expected==='portrait'?'grid':'flex');
    assert.ok(g.height<=(expected==='portrait'?100:75),JSON.stringify(g));
    await noOverflow(page);
    const rows=await page.locator('[data-recipe-list]>.recipe-row').evaluateAll(nodes=>nodes.map(el=>{const r=el.getBoundingClientRect(),thumb=el.querySelector('.recipe-thumb').getBoundingClientRect(),copy=el.querySelector('.recipe-row-copy').getBoundingClientRect(),star=el.querySelector('.recipe-row-favorite').getBoundingClientRect();return {top:r.top,bottom:r.bottom,height:r.height,thumbHeight:thumb.height,copyHeight:copy.height,starHeight:star.height}}));
    assert.equal(rows.length,24);
    for(let i=0;i<rows.length;i++){const r=rows[i];assert.ok(r.height>=56&&r.height<=Math.max(r.thumbHeight,r.copyHeight,r.starHeight)+26,JSON.stringify({expected,i,r}));assert.ok(r.thumbHeight<=76&&r.height<180,JSON.stringify({expected,i,r}));if(i)assert.ok(Math.abs(r.top-rows[i-1].bottom)<=2,JSON.stringify({expected,i,r,previous:rows[i-1]}));}
   }
   await layout('portrait');
   const original=await dock.boundingBox();
   for(let i=0;i<2;i++){
    await page.setViewportSize({width:852,height:393});await layout('landscape');
    await page.setViewportSize({width:393,height:852});await layout('portrait');
   }
   const final=await dock.boundingBox();assert.ok(Math.abs(final.width-original.width)<=2&&Math.abs(final.height-original.height)<=2,JSON.stringify({original,final}));
   assert.ok(await page.evaluate(()=>window.panel.shadowRoot.querySelector('[data-recipe-query]')===window.originalInput&&window.originalInput.value==='Unsaved text'));
   assert.equal(await page.locator('[data-recipe-category]').inputValue(),'Dinner');assert.ok(await page.locator('[data-recipe-favorites]').isChecked());
   await page.setViewportSize({width:852,height:393});await layout('landscape');
   // Simulate an HA container resize without any browser resize event.
   await page.evaluate(()=>document.getElementById('mount').style.width='393px');await layout('portrait');
   await page.evaluate(()=>document.getElementById('mount').style.width='100%');await layout('landscape');
   await more.click();await page.locator('.mobile-more-panel').waitFor();
   await page.setViewportSize({width:393,height:852});await layout('portrait');
   assert.ok(await page.locator('.mobile-more-panel').isVisible());
   await page.locator('[data-mobile-close]').click();
   assert.equal(await page.locator('main#mount main').evaluate(e=>e.inert),false);
   // Touch tablets up to 1366px intentionally use the bottom dock. Test the wide layout beyond that range.
   await page.setViewportSize({width:1440,height:900});await layout('wide');
   await page.setViewportSize({width:393,height:852});await layout('portrait');
   assert.equal(await page.evaluate(()=>window.calls.filter(v=>/\/(change|ai_draft)$/.test(v.type)).length),0);
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])await test(lang+' family routine and reward examples remain editable drafts',async()=>{
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
  try{await openAI(page,lang,'dashboard');await page.evaluate(async lang=>{const p=window.panel,{installExperienceUI}=await import('/experience-ui.js');installExperienceUI(p.constructor,lang);p.data.settings_unlocked=true;p.data.preferences.challenges_enabled=true;p.data.preferences.rewards_enabled=true;p.data.self_person='p';p.tab='settings';p.editTab='tasks';p.draft=p.beginDraft(p.data);p.templateQuery=lang==='de'?'Morgenroutine':'Morning routine';p.templateGroup='';p.templateSelected=p.templateMatches().find(t=>t.checklist?.length)?.id;p.render()},lang);
   assert.ok(await page.locator('[data-action="template-add"]').isEnabled());await page.locator('[data-action="template-add"]').click();
   const draft=await page.evaluate(()=>window.panel.draft.tasks.find(t=>t.checklist?.length>=4));assert.ok(draft);assert.equal(draft.planned,false);
   await page.evaluate(()=>{const p=window.panel;p.draft=null;p.tab='rewards';p.rewardData={available:0,earned:0,spent:0,deficit:0,rewards:[],redemptions:[],revision:1};p.rewardDraft={id:'',title:'',cost:'100'};p.render()});
   await page.locator('.reward-examples-picker summary').click();await page.locator('.reward-examples-picker select').selectOption('adventure');assert.equal(await page.locator('.reward-example-options button').count(),4);
   for(const width of [320,390,430,1024]){
    await page.setViewportSize({width,height:844});await noOverflow(page);
    const layout=await page.locator('.reward-editor').evaluate(el=>{const field=el.querySelector('[data-reward-field="cost"]').getBoundingClientRect(),footer=el.querySelector('.form-action-row').getBoundingClientRect(),cancel=el.querySelector('[data-action="reward-cancel"]').getBoundingClientRect(),save=el.querySelector('[data-action="reward-save"]').getBoundingClientRect();return {fieldGap:footer.top-field.bottom,buttonGap:save.left-cancel.right,aligned:Math.abs(cancel.top-save.top),heightDiff:Math.abs(cancel.height-save.height),minHeight:Math.min(cancel.height,save.height)}});
    assert.ok(layout.fieldGap>=12&&layout.buttonGap>=8&&layout.aligned<=1&&layout.heightDiff<=1&&layout.minHeight>=44,JSON.stringify(layout));
   }
   await page.setViewportSize({width:390,height:844});
   await page.locator('.reward-example-options button').first().click();assert.equal(await page.locator('[data-reward-field="title"]').inputValue(),lang==='de'?'Vorlesegeschichte aussuchen':'Choose a bedtime story');assert.equal(await page.locator('[data-reward-field="cost"]').inputValue(),'20');
   assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/change')||v.type.endsWith('/reward')&&v.payload?.action==='add').length),0);await noOverflow(page);
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])await test(lang+' child reward requests and protected parent approval are explicit',async()=>{
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
  try{await openAI(page,lang,'dashboard');await page.evaluate(async lang=>{
   const p=window.panel,{installExperienceUI}=await import('/experience-ui.js');installExperienceUI(p.constructor,lang);
   p._hass.user={id:'child-reward-fixture',is_admin:false};
   p.data={today:'2026-12-06',revision:1,access:{role:'child',restricted:true,managed:false,person_id:'p',display_name:'Mila',actions:[],child_dashboard:'adventure'},preferences:{shopping_enabled:false,child_rewards_enabled:true},tasks:[],shopping:[],personal_week:{done:0,total:0}};
   window.childShop={available:100,rewards:[{id:'r',title:'Board game',cost:50}],requests:[],revision:1};
   p.request=async(t,v)=>{window.calls.push({type:'haushalt_planer/'+t,payload:v});const shop=window.childShop;if(v.action==='child_request'){shop.requests=[{id:'req',reward_id:'r',title:'Board game',cost:50,status:'pending'}];shop.revision++}if(v.action==='child_admin_approve'){shop.requests[0].status='approved';shop.available-=50;shop.revision++}return structuredClone(shop)};
   p.render();
  },lang);
  const panel=page.locator('.child-reward-panel');await panel.locator('summary').click();
  assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/reward')).length),0);
  await panel.getByRole('button',{name:lang==='de'?'Belohnungen laden':'Load rewards',exact:true}).click();
  await panel.getByRole('button',{name:lang==='de'?'Anfragen':'Request',exact:true}).click();
  await panel.getByRole('button',{name:lang==='de'?'Angefragt':'Requested',exact:true}).waitFor();assert.ok(await panel.getByRole('button',{name:lang==='de'?'Angefragt':'Requested',exact:true}).isDisabled());assert.match(await panel.innerText(),/100/);
  assert.equal(await panel.getByRole('button',{name:lang==='de'?'Freigeben':'Approve',exact:true}).count(),0);
  assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.payload?.action==='child_request').length),1);
  await page.evaluate(()=>window.panel.render());assert.equal(await panel.getAttribute('open'),'');assert.match(await panel.innerText(),/100/);
  await page.evaluate(()=>{const p=window.panel;p._hass.user={id:'parent-fixture',is_admin:true};p.accessEpoch++;p.data={...p.data,access:{role:'admin',restricted:false},settings_unlocked:true,preferences:{challenges_enabled:true,rewards_enabled:true}};p.accessAdmin={revision:1,profiles:[{id:'child-reward-fixture',name:'Mila',role:'child',avatar:'default',child_dashboard:'adventure'}],devices:[]};p.render()});
  await panel.locator('summary').click();await panel.getByRole('button',{name:lang==='de'?'Belohnungen laden':'Load rewards',exact:true}).click();
  await panel.getByRole('button',{name:lang==='de'?'Freigeben':'Approve',exact:true}).click();
  assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.payload?.action==='child_admin_approve').length),0);
  await panel.getByRole('button',{name:lang==='de'?'Bestätigen':'Confirm',exact:true}).click();
  await page.waitForFunction(()=>window.childShop.available===50);await panel.getByText(lang==='de'?'50 Belohnungspunkte verfügbar':'50 reward points available',{exact:true}).waitFor();
  const approval=await page.evaluate(()=>window.calls.find(v=>v.payload?.action==='child_admin_approve').payload);
  assert.equal(approval.user_id,'child-reward-fixture');assert.equal(approval.confirmation,'APPROVE_CHILD_REWARD');assert.equal(approval.revision,2);
  await noOverflow(page);await page.evaluate(()=>window.panel.accessPurge({role:'blocked'}));assert.equal(await panel.count(),0);
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])await test(lang+' school break pause respects consent and fails open',async()=>{
  const page=await browser.newPage({viewport:{width:320,height:844},hasTouch:true,colorScheme:'dark'});
  try{await openAI(page,lang,'family');await page.evaluate(async lang=>{
   const p=window.panel,{installExperienceUI}=await import('/experience-ui.js');installExperienceUI(p.constructor,lang);
   p.privatePending=false;p.privateId='school';p.privateItems=[{id:'school',name:'School profile',profile_type:'child'}];
   const today=p.data.today,next=new Date(Date.parse(today+'T00:00:00Z')+86400000).toISOString().slice(0,10),when=today+'T09:00:00+01:00';
   const lesson={id:'lesson1',kind:'lesson',title:'Private fixture lesson',subject:'Math',start:when,end:when,occurrence:when,repeat:'weekly',school_break_pause:true},regular={...lesson,id:'lesson2',title:'Holiday workshop',school_break_pause:false},care={...lesson,id:'care',kind:'holiday_care',title:'Childcare fixture',school_break_pause:false};
   p.privateRecord={id:'school',name:'School profile',profile_type:'child',can_manage:true,revision:0,rows:[lesson,regular,care],upcoming:[lesson,regular,care],week_agenda:[lesson,regular,care],week_total:3,organization:{},page:0,page_size:40,total:3};
   window.breakConnection={connected:true};p.platformClient.adapter.connection=()=>window.breakConnection;
   const original=p.request.bind(p);p.request=async(t,v)=>{if(t==='calendar_read'&&v.period==='next7'){window.calls.push({type:'calendar_read',payload:v});return {week:today,region:v.region,kind:'school',events:[{start:today,end:next,kind:'break',summary:'Fixture break'}]}}return original(t,v)};p.render();
  },lang);
  const agenda=page.locator('.experience-family-agenda'),notice=agenda.locator('.school-break-notice');
  await notice.waitFor();assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.payload?.period==='next7').length),0);
  assert.equal(await agenda.locator('[data-school-break-status="unknown"]').count(),1);
  await page.evaluate(()=>{Object.assign(window.panel.data.preferences,{holiday_region:'DE-NW',holiday_school:true,holiday_public:false});window.panel.render()});
  await agenda.locator('[data-school-break-status="paused"]').waitFor();assert.equal(await agenda.locator('[data-school-break-status="paused"]').count(),1);
  assert.equal(await agenda.locator('[data-school-break-status="paused"]').getByText('Private fixture lesson',{exact:true}).count(),1);
  assert.equal(await agenda.getByText('Childcare fixture',{exact:true}).count(),1);
  assert.equal(await agenda.getByText('Holiday workshop',{exact:true}).count(),1);
  const calls=await page.evaluate(()=>window.calls.filter(v=>v.payload?.period==='next7'));
  assert.equal(calls.length,1);assert.deepEqual(Object.keys(calls[0].payload).sort(),['consent','kind','mode','period','region','week']);
  await noOverflow(page);await page.setViewportSize({width:844,height:390});await noOverflow(page);
  await page.evaluate(()=>{window.breakConnection.connected=false;window.panel.render()});
  assert.equal(await agenda.locator('[data-school-break-status="paused"]').count(),0);assert.equal(await agenda.locator('[data-school-break-status="unknown"]').count(),1);
  await page.evaluate(()=>{window.breakConnection.connected=true;Object.assign(window.panel.data.preferences,{holiday_region:'',holiday_school:false});window.panel.render()});
  assert.equal(await agenda.locator('[data-school-break-status="paused"]').count(),0);
  await page.evaluate(()=>{const p=window.panel;p.privateOpenDraft('event',{kind:'lesson',title:'New lesson',start:p.data.today+'T09:00',repeat:'weekly',school_break_pause:'off'})});
  const field=page.locator('.private-form [data-private-field="school_break_pause"]');await field.waitFor();assert.equal(await field.inputValue(),'off');await field.selectOption('on');
  assert.equal(await page.evaluate(()=>window.panel.privateDraft.school_break_pause),'on');
  await page.evaluate(()=>window.panel.accessPurge({role:'blocked'}));assert.equal(await agenda.count(),0)
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])await test(lang+' family life shared occasions trips and packing controls',async()=>{
  const page=await browser.newPage({viewport:{width:390,height:900}});
  try{await openAI(page,lang,'dashboard');await page.evaluate(async lang=>{
   const p=window.panel,{installExperienceUI}=await import('/experience-ui.js');installExperienceUI(p.constructor,lang);
   p.data.settings_unlocked=true;p.data.preferences.family_enabled=true;
   const today=p.data.today;window.life={revision:1,goals:[{id:'family-goal',title:(lang==='de'?'Zusammen eine Stunde lesen':'Read together for an hour'),target:60,current:60,unit:'minutes',reward:lang==='de'?'Spieleabend':'Game night'}],activities:[],notices:[{id:'notice',title:'Fixture family notice',message:'Bring lunch',pinned:true,child_visible:true,expires:today}],milestones:[{id:'m',title:'Fixture anniversary',kind:'anniversary',date:'2000-11-29',next:today}],trips:[{id:'t',title:'Fixture trip',start:today,end:today,packing:[{id:'i',template:'water',done:false}]}],week:[{id:'m',title:'Fixture anniversary',kind:'anniversary',date:today},{id:'t',title:'Fixture trip',kind:'trip',date:today}]};
   const original=p.request.bind(p);p.request=async(t,v)=>{if(t==='platform'&&v.action.startsWith('family_')){window.calls.push({type:'platform',payload:v});if(v.action==='family_trip_pack_toggle'){window.life.trips[0].packing[0].done=v.done;window.life.revision++}if(v.action==='family_trip_pack_add'){window.life.trips[0].packing.push({id:'j',title:v.title,done:false});window.life.revision++}if(v.action==='family_goal_reward'){window.life.goals[0].rewarded_on=today;window.life.revision++}return structuredClone(window.life)}return original(t,v)};p.render();
  },lang);
  const shortcut=page.locator('.family-plan-shortcut');assert.ok(await shortcut.isVisible());assert.equal(await page.locator('.shared-family-plan').count(),0);await shortcut.locator('[data-family-plan-open]').click();await page.waitForFunction(()=>window.panel.tab==='family');const plan=page.locator('.shared-family-plan');await plan.waitFor();
  await plan.locator('.family-trip-card').waitFor();
  assert.ok(await plan.locator('.family-life-day').first().isVisible());
  assert.ok(await plan.locator('[data-family-noticeboard]').getByText('Bring lunch',{exact:true}).isVisible());
  if(process.env.ALLTAGSHUB_CAPTURE==='1'){await plan.locator('[data-family-noticeboard]').scrollIntoViewIfNeeded();await page.screenshot({path:new URL('../assets/screenshots/'+lang+'-family-noticeboard.png',import.meta.url).pathname,animations:'disabled'})}
  const trip=plan.locator('.family-trip-card');await trip.locator('summary').click();await trip.locator('input[type=checkbox]').check();
  await page.waitForFunction(()=>window.life.trips[0].packing[0].done);
  assert.equal(await trip.locator('details').getAttribute('open'),'');
  await trip.getByLabel(lang==='de'?'Eigener Packlisteneintrag':'Custom packing item',{exact:true}).fill('Custom fixture item');
  await trip.getByRole('button',{name:lang==='de'?'Hinzufügen':'Add',exact:true}).click();await trip.getByText('Custom fixture item',{exact:true}).waitFor();
  const writes=await page.evaluate(()=>window.calls.filter(v=>v.payload?.action?.startsWith('family_trip_pack_')).map(v=>({action:v.payload.action,revision:v.payload.revision})));
  assert.deepEqual(writes,[{action:'family_trip_pack_toggle',revision:1},{action:'family_trip_pack_add',revision:2}]);
  const goal=plan.locator('.child-reward-row').filter({hasText:(lang==='de'?'Zusammen eine Stunde lesen':'Read together for an hour')});await goal.getByRole('button',{name:lang==='de'?'Belohnung bestätigen':'Confirm reward',exact:true}).click();
  assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.payload?.action==='family_goal_reward').length),0);
  await goal.getByRole('button',{name:lang==='de'?'Bestätigen':'Confirm',exact:true}).click();await page.waitForFunction(()=>!!window.life.goals[0].rewarded_on);
  assert.equal(await goal.getByRole('button',{name:lang==='de'?'Belohnung bestätigen':'Confirm reward',exact:true}).count(),0);
  if(process.env.ALLTAGSHUB_CAPTURE==='1'){await goal.scrollIntoViewIfNeeded();await page.screenshot({path:new URL('../assets/screenshots/'+lang+'-family-goal-reward.png',import.meta.url).pathname,animations:'disabled'})}
  for(const width of [320,390,768,1280]){await page.setViewportSize({width,height:900});await noOverflow(page)}
  assert.ok(await plan.locator('.family-plan-add').count()>=4);assert.equal(await plan.locator('.family-plan-add[open]').count(),0);
  await plan.locator('[data-family-plan-close]').last().click();assert.equal(await plan.getAttribute('open'),null);
  await plan.locator(':scope > summary').click();assert.equal(await plan.getAttribute('open'),'');
  await plan.getByRole('button',{name:lang==='de'?'Zur Startseite':'Back to Today',exact:true}).last().click();await page.waitForFunction(()=>window.panel.tab==='dashboard');assert.equal(await plan.count(),0);
  await page.evaluate(()=>window.panel.accessPurge({role:'blocked'}));assert.equal(await plan.count(),0)
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])await test(lang+' child wallet and family plan show scoped data and explicit controls',async()=>{
  const page=await browser.newPage({viewport:{width:320,height:844},hasTouch:true,colorScheme:'dark'});
  try{await openAI(page,lang,'dashboard');await page.evaluate(async lang=>{
   const p=window.panel,{installExperienceUI}=await import('/experience-ui.js');installExperienceUI(p.constructor,lang);
   p._hass.user={id:'wallet-fixture',is_admin:false};
   p.data={today:'2026-12-06',revision:1,access:{role:'child',restricted:true,managed:false,person_id:'p',display_name:'Mila',actions:[],child_dashboard:'explorer',child_wallet:true},preferences:{shopping_enabled:false,child_rewards_enabled:false,child_family_plan_enabled:true},tasks:[],shopping:[],personal_week:{done:0,total:0}};
   window.wallet={revision:1,balance_cents:500,schedule:{cents:250,period:'weekly'},period_key:'2026-W49',due:true,entries:[],entry_count:0,wishes:[]};
   window.plan={revision:1,goals:[{id:'goal',title:'Family walks',current:1,target:4}],activities:[{id:'trip',title:'Walk',date:'2026-12-07',kind:'walk',done:false}]};
   p.request=async(t,v)=>{window.calls.push({type:'haushalt_planer/'+t,payload:v});if(t==='reward'){if(v.action==='wallet_wish_add'){window.wallet.wishes.push({id:'wish',title:v.title,target_cents:v.cents,status:'open'});window.wallet.revision++}if(v.action==='wallet_admin_period'){window.wallet.balance_cents+=250;window.wallet.due=false;window.wallet.revision++}return structuredClone(window.wallet)}if(t==='platform'){const plan=structuredClone(window.plan);if(p.hass.user.is_admin)plan.activities[0].route='https://www.komoot.com/tour/123';return plan}throw Error(t)};
   p.render();
  },lang);
  const wallet=page.locator('.child-wallet-panel'),plan=page.locator('.shared-family-plan');
  await wallet.locator('summary').click();await wallet.getByRole('button',{name:lang==='de'?'Taschengeld laden':'Load pocket money',exact:true}).click();
  assert.ok(await wallet.getByText(lang==='de'?'5,00 €':'€5.00',{exact:true}).isVisible());
  assert.equal(await wallet.getByRole('button',{name:lang==='de'?'Gutschrift erfassen':'Record credit',exact:true}).count(),0);
  await wallet.getByLabel(lang==='de'?'Mein Wunsch':'Wish',{exact:true}).fill('Book');
  await wallet.getByLabel(lang==='de'?'Sparziel (€)':'Savings target (€)',{exact:true}).fill('12,50');
  await wallet.getByRole('button',{name:lang==='de'?'Wunsch hinzufügen':'Add wish',exact:true}).click();
  await wallet.getByText('Book',{exact:true}).waitFor();
  assert.equal(await page.evaluate(()=>window.calls.find(v=>v.payload?.action==='wallet_wish_add').payload.cents),1250);
  assert.match(await wallet.locator('.savings-jar').first().getAttribute('aria-label'),/ \d+ % /);assert.equal(await wallet.locator('progress').count(),0,'children see a savings jar');
  await plan.locator('summary').click();await plan.getByRole('button',{name:lang==='de'?'Familienplan laden':'Load family plan',exact:true}).click();await plan.getByText('Family walks',{exact:true}).waitFor();
  assert.equal(await plan.locator('a').count(),0);assert.equal(await plan.getByRole('button',{name:lang==='de'?'Ziel hinzufügen':'Add goal',exact:true}).count(),0);
  for(const width of [320,390,844]){await page.setViewportSize({width,height:844});await noOverflow(page)}
  await page.evaluate(()=>{const p=window.panel;p._hass.user={id:'wallet-parent',is_admin:true};p.accessEpoch++;p.data={...p.data,access:{role:'admin',restricted:false},settings_unlocked:true,preferences:{family_enabled:true}};p.accessAdmin={revision:1,profiles:[{id:'wallet-fixture',name:'Mila',role:'child',avatar:'default',child_dashboard:'explorer',child_wallet:true}],devices:[]};p.render()});
  await wallet.locator('summary').click();await wallet.getByRole('button',{name:lang==='de'?'Taschengeld laden':'Load pocket money',exact:true}).click();
  await wallet.getByRole('button',{name:lang==='de'?'Aktuelles Taschengeld verbuchen':'Record current allowance',exact:true}).click();
  assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.payload?.action==='wallet_admin_period').length),0);
  await wallet.getByRole('button',{name:lang==='de'?'Bestätigen':'Confirm',exact:true}).click();await page.waitForFunction(()=>window.wallet.balance_cents===750);
  const booking=await page.evaluate(()=>window.calls.find(v=>v.payload?.action==='wallet_admin_period').payload);
  assert.equal(booking.user_id,'wallet-fixture');assert.equal(booking.confirmation,'RECORD_MONEY');assert.equal(booking.period_key,'2026-W49');
  await noOverflow(page);await page.evaluate(()=>window.panel.accessPurge({role:'blocked'}));assert.equal(await wallet.count(),0);assert.equal(await plan.count(),0);
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])await test(lang+' child dashboard opt-in, age views and routine writes stay restricted',async()=>{
  const page=await browser.newPage({viewport:{width:320,height:844},hasTouch:true,colorScheme:'dark'});
  try{
   await openAI(page,lang,'dashboard');
   await page.evaluate(async lang=>{
    const p=window.panel,{installExperienceUI}=await import('/experience-ui.js');installExperienceUI(p.constructor,lang);
    const today='2026-12-06';p._hass.user={id:'child-fixture',is_admin:false};
    p.data={today,revision:1,access:{role:'child',restricted:true,managed:false,others:false,person_id:'p',display_name:'Mila',actions:['toggle','checklist_toggle','shopping_add','shopping_toggle'],child_dashboard:'adventure'},preferences:{shopping_enabled:true},tasks:[{id:'one',name:'Brush teeth',date:today,done:false,checklist:['Brush','Rinse'],checklist_done:['Brush']},{id:'two',name:'Make bed',date:today,done:true}],shopping:[{id:'milk',name:'Milk',quantity:'1 l',done:false}],personal_week:{done:3,total:7}};
    const original=p.request.bind(p);p.request=async(t,v)=>{if(t==='change'){window.calls.push({type:'haushalt_planer/change',payload:v});const next=structuredClone(p.data);next.revision++;const row=next.tasks.find(x=>x.id===v.id);if(v.action==='checklist_toggle'){if(v.done)row.checklist_done.push(v.item);else row.checklist_done=row.checklist_done.filter(x=>x!==v.item)}if(v.action==='toggle')row.done=v.done;return next}return original(t,v)};p.render();
   },lang);
   assert.equal(await page.locator('.child-dashboard').getAttribute('data-child-dashboard'),'adventure');
   assert.equal(await page.locator('.child-task-card').count(),2);assert.equal(await page.locator('[data-kid-item]').count(),2);
   assert.match(await page.locator('.child-progress').innerText(),/1 \/ 2/);assert.match(await page.locator('.child-week-card').innerText(),/3 \/ 7/);
   assert.equal(await page.locator('[data-action="finance"],[data-action="settings"],.alltagshub-ai,.family-progress,.reward-balance').count(),0);
   assert.equal(await page.locator('.child-shopping').getAttribute('open'),null);
   await page.locator('.child-shopping summary').click();assert.ok(await page.getByText('Milk',{exact:true}).isVisible());
   await page.locator('[data-action="access-routine-next"]').click();await page.waitForFunction(()=>window.panel.data.tasks[0].checklist_done.length===2&&!window.panel.accessWorking);
   const writes=await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/change')).map(v=>v.payload));assert.deepEqual(writes,[{action:'checklist_toggle',id:'one',item:'Rinse',done:true,expected_revision:1}]);
   await page.locator('[data-action="access-routine-undo"]').click();await page.waitForFunction(()=>window.panel.data.tasks[0].checklist_done.length===1&&!window.panel.accessWorking);assert.deepEqual(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/change')).at(-1).payload),{action:'checklist_toggle',id:'one',item:'Rinse',done:false,expected_revision:2});
   assert.equal(await page.locator('.child-shopping').getAttribute('open'),'');
   for(const mode of ['explorer','teen']){await page.evaluate(mode=>{window.panel.data.access.child_dashboard=mode;window.panel.render()},mode);assert.equal(await page.locator('.child-dashboard').getAttribute('data-child-dashboard'),mode);assert.equal(await page.locator('.child-star-trail').count(),0);assert.equal(await page.locator('.child-task-icon').count(),mode==='teen'?0:2);for(const width of [320,390,844]){await page.setViewportSize({width,height:844});await noOverflow(page)}}
   await page.evaluate(()=>{window.panel.data.access.child_dashboard='classic';window.panel.render()});assert.equal(await page.locator('.child-dashboard').count(),0);assert.equal(await page.locator('.child-week-progress').count(),1);
   await page.evaluate(()=>window.panel.accessPurge({role:'blocked'}));assert.equal(await page.locator('.child-dashboard,.child-task-card').count(),0);assert.equal(await page.getByText('Brush teeth',{exact:true}).count(),0);
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])await test(lang+' child help explicit workflow and local-only speech',async()=>{
  const page=await browser.newPage({viewport:{width:320,height:844},hasTouch:true});
  try{await openAI(page,lang,'dashboard');await page.evaluate(async lang=>{
   const p=window.panel,{installExperienceUI}=await import('/experience-ui.js');installExperienceUI(p.constructor,lang);
   p._hass.user={id:'help-fixture',is_admin:false};
   p.data={today:'2026-12-06',revision:1,access:{role:'child',restricted:true,managed:false,person_id:'p',actions:['toggle','checklist_toggle'],child_dashboard:'adventure',child_help:true},preferences:{shopping_enabled:false,child_family_plan_enabled:true},tasks:[{id:'one',name:'Brush teeth',done:false,checklist:['Rinse'],checklist_done:[]}],shopping:[]};
   window.help={pending:false,status:'none',revision:0};window.speechCalls=[];
   Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{getVoices:()=>[{lang:lang+'-DE',localService:false},{lang:lang+'-DE',localService:true}],speak:u=>window.speechCalls.push({text:u.text,local:u.voice.localService}),cancel:()=>{}}});
   window.SpeechSynthesisUtterance=class{constructor(text){this.text=text}};
   p.request=async(t,v)=>{window.calls.push({type:t,payload:v});if(v.action==='child_help_request')window.help={pending:true,status:'pending',revision:1};if(v.action==='child_help_cancel')window.help={pending:false,status:'cancelled',revision:2};return structuredClone(window.help)};
   p.render();
  },lang);
  const help=page.locator('[data-child-help="child"]');await help.getByRole('button',{name:lang==='de'?'Hilfe-Status prüfen':'Check help status'}).click();
  await help.getByRole('button',{name:lang==='de'?'Ich brauche Hilfe':'I need help'}).click();
  await help.getByRole('button',{name:lang==='de'?'Anfrage zurückziehen':'Withdraw request'}).waitFor();
  await page.locator('[data-child-read-aloud]').click();assert.deepEqual(await page.evaluate(()=>window.speechCalls),[{text:'Brush teeth. Rinse',local:true}]);
  await noOverflow(page);if(process.env.ALLTAGSHUB_CAPTURE==='1'){await help.scrollIntoViewIfNeeded();await page.screenshot({path:new URL('../assets/screenshots/'+lang+'-child-help.png',import.meta.url).pathname,animations:'disabled'})}
  await help.getByRole('button',{name:lang==='de'?'Anfrage zurückziehen':'Withdraw request'}).click();
  await help.getByRole('button',{name:lang==='de'?'Ich brauche Hilfe':'I need help'}).waitFor();
  await page.evaluate(()=>window.panel.accessPurge({role:'blocked'}));assert.equal(await help.count(),0);
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])await test(lang+' family progress uses only account projection',async()=>{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  try{await openAI(page,lang,'dashboard');await page.evaluate(async lang=>{const p=window.panel,{installExperienceUI}=await import('/experience-ui.js');installExperienceUI(p.constructor,lang);p.data.preferences.rewards_enabled=true;p.data.family_focus={personal:{done:2,total:5,upcoming:2,reward_points:11},goals:[{id:'tasks',current:4,target:8}]};p.render()},lang);
    assert.equal(await page.locator('[data-experience-disclosure="progress-dashboard"]').count(),0);const details=page.locator('main'),progress=page.locator('.family-progress');
    await progress.waitFor();assert.equal(await progress.count(),1);assert.ok(await progress.isVisible());
   assert.doesNotMatch(await progress.innerText(),/2 \/ 5/);assert.match(await progress.innerText(),/4 \/ 8/);assert.match(await progress.innerText(),/11/);await noOverflow(page);
   await page.evaluate(()=>{const p=window.panel;p.data={today:p.data.today,revision:1,access:{role:'child',restricted:true,actions:[]},preferences:{shopping_enabled:false},tasks:[],shopping:[],personal_week:{done:1,total:3}};p.render()});
   assert.equal(await page.locator('.family-progress').count(),0);assert.match(await page.locator('.child-week-progress').innerText(),/1 \/ 3/);
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])await test(lang+' intelligent household preview: weekly load, stock review and stale confirmation',async()=>{
  const page=await browser.newPage({viewport:{width:390,height:900}});
  try{
   await openAI(page,lang,'meals');
   await page.evaluate(async lang=>{
    const p=window.panel,{installExperienceUI}=await import('/experience-ui.js');installExperienceUI(p.constructor,lang);
    Object.assign(p.data.preferences,{pantry_enabled:true,shopping_enabled:true,recipes_enabled:true,meals_enabled:true});
    p.data.rows=[{id:'weekly-fixture',name:'Test task',date:p.data.today,person:'p',minutes:25,done:false}];p.data.self_person='p';
    p.data.pantry=[{id:'rice',name:'Rice',quantity:100,minimum:200,target:500,unit:'g'}];
    p.data.shopping=[{id:'shop-rice',name:'Rice',quantity:'1 g',done:false}];p.tab='dashboard';p.render();
   },lang);
   const week=page.locator('.smart-week-outlook');await week.locator('summary').click();assert.match(await week.innerText(),/25 min/i);await noOverflow(page);
   await page.evaluate(()=>{const p=window.panel;p.tab='pantry';p.render()});
   const stock=page.locator('.smart-stock-review');await stock.locator('summary').click();assert.match(await stock.innerText(),/400 g/);assert.match(await stock.innerText(),/Rice/);await noOverflow(page);
   const result=await page.evaluate(async()=>{
    const p=window.panel;p.tab='meals';p.mealWeek=p.data.week;p.ingredientReport={revision:p.data.revision,items:[],manual:[],manual_count:0,missing_recipes:[]};
    const original=p.askDialog,request=p.request.bind(p);p.request=async(type,payload)=>payload?.action==='preview_shopping'?{revision:p.data.revision,week:p.mealWeek,list_id:payload.list_id,added:[{name:'Rice',quantity:'100 g'}],updated:[],removed:[],added_count:1,updated_count:0,removed_count:0}:request(type,payload);let prompted=false;p.askDialog=async()=>{prompted=true;p.data.revision++;return true};
    try{await p.ingredientShop()}finally{p.askDialog=original;p.request=request}
    return {prompted,writes:window.calls.filter(v=>v.payload?.action==='meal_shop').length};
   });
   assert.deepEqual(result,{prompted:true,writes:0});
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])await test(lang+' every area renders without errors, overflow or undersized controls',async()=>{
  for(const [width,height] of [[390,844],[1280,900]]){
   const live=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,colorScheme:'light'}),errors=[];live.on('pageerror',e=>errors.push(e.message));
   try{
       await live.goto(url);
       await live.evaluate(async ({fixture,lang})=>{
         await import('/panel.js');
         const h=document.createElement('haushalt-planer-panel-v049'),de=lang==='de',tr=(a,b)=>de?a:b;
         const now=new Date(),date=n=>{const d=new Date(now);d.setDate(d.getDate()+n);return d.toISOString().slice(0,10)};
         const data={...fixture,today:date(0),calendar_meals:[{id:'sample-agenda-meal',date:'2026-11-25',title:tr('Gemüsesuppe','Vegetable soup'),slot:'dinner'}],inventory:[{id:'sample1',name:tr('Kaffeemaschine','Coffee machine'),category:'appliance',room_id:'r',room_name:tr('Küche','Kitchen'),brand:'Example',model:'A100',serial:'DEMO-001',purchase_date:'2026-01-15',warranty_until:date(20),note:tr('Regelmäßig entkalken','Descale regularly'),documents:[{name:tr('Rechnung','Invoice'),reference:tr('Ordner Haushalt','Home folder')}],version:1}],household_reminders:[{id:'rem1',title:tr('Pakete abholen','Collect parcels'),date:date(0),time:'18:00',note:'',done:false,version:1},{id:'rem2',title:tr('Filter bestellen','Order filters'),date:date(4),time:'',note:'',done:false,version:1}],access:{role:'admin',managed:false,restricted:false,others:true,person_id:'',actions:['configure','toggle','actual','move','reassign','swap','skip','inventory_add','inventory_edit','inventory_delete','inventory_maintenance','reminder_add','reminder_edit','reminder_delete','reminder_done']}};
         data.rows=[{id:'docs-task1',name:tr('Pflanzen gießen','Water plants'),date:date(0),person:'p',minutes:10,done:true},{id:'docs-task2',name:tr('Küche aufräumen','Tidy the kitchen'),date:date(0),person:'p',minutes:15,done:false},{id:'docs-task3',name:tr('Wäsche zusammenlegen','Fold laundry'),date:date(0),person:'p',minutes:10,done:false}];
         data.shopping=[{id:'docs-shop1',name:tr('Milch','Milk'),quantity:'1 l',category:'dairy',note:'',done:false},{id:'docs-shop2',name:tr('Tomaten','Tomatoes'),quantity:'500 g',category:'produce',note:'',done:false},{id:'docs-shop3',name:tr('Nudeln','Pasta'),quantity:'500 g',category:'pantry',note:'',done:false}];
         const recipes=[{id:'pasta',title:tr('Spinat-Pilz-Pasta','Spinach mushroom pasta'),yield:'2',totalTime:'15 min',categories:['Pasta'],images:[],favorite:true},{id:'soup',title:tr('Tomatensuppe mit Basilikum','Tomato and basil soup'),yield:'4',totalTime:'30 min',categories:[tr('Suppe','Soup')],images:[],favorite:false},{id:'rice',title:tr('Gemüsereis','Vegetable rice'),yield:'2',totalTime:'25 min',categories:[],images:[],favorite:false}];
         data.today_meals={items:[{id:'sample-meal',title:recipes[0].title,slot:'dinner',servings:2,base_servings:0,recipe_id:'pasta',recipe_available:true}],total:1};
         h.hass={user:{id:'docs-fixture',is_admin:true},locale:{language:lang},themes:{darkMode:false},states:{'calendar.home':{entity_id:'calendar.home',state:'off',attributes:{friendly_name:tr('Familie','Family')}},'calendar.work':{entity_id:'calendar.work',state:'off',attributes:{friendly_name:tr('Termine','Appointments')}}},services:{notify:{}},config:{time_zone:'Europe/Berlin'},callWS:async v=>{if(v.type.endsWith('/get'))return structuredClone(data);if(v.type.endsWith('/dashboard'))return {start:'dashboard',order:[],visible:[],person:''};if(v.type.endsWith('/recipe_read')){if(v.payload.action==='detail'){const recipe=recipes.find(x=>x.id===v.payload.id);if(!recipe)throw Error('Unknown fixture recipe');return structuredClone({text:'',ingredients:'200 g pasta',instructions:'Cook',notes:'',link:'',prepTime:'',cookTime:'',nutrition:'',wantToCook:false,...recipe})}if(v.payload.action==='meal_cards')return {items:recipes.filter(x=>v.payload.ids.includes(x.id)).map(x=>({id:x.id,time:x.totalTime,image:''}))};return {items:recipes,total:recipes.length,page:0}};if(v.type.endsWith('/meal_read')){if(v.payload.action==='today_ingredients')return {missing:1,manual:0,matched:2};return {items:[]}};if(v.type.endsWith('/calendar_read'))return {events:[{calendar:'calendar.home',start:'2026-11-25',end:'2026-11-26',summary:tr('Familienausflug','Family outing')},{calendar:'calendar.work',start:'2026-11-26T08:00:00+01:00',end:'2026-11-26T09:00:00+01:00',summary:tr('Termin','Appointment')}],failed:[]};throw Error('Unexpected mocked request '+v.type)}};
         document.getElementById('mount').append(h);window.host=h;
       },{fixture,lang});
       await live.waitForFunction(()=>window.host.innerPanel?.data&&!window.host.innerPanel.busy);
       await live.evaluate(()=>window.panel=window.host.innerPanel);
       const routes=await live.evaluate(()=>[...new Set(window.panel.navigationGroups().flatMap(g=>g[3].map(x=>x[0])))]);
       assert.ok(routes.length>=12,JSON.stringify(routes));
       for(const key of routes){
        await live.evaluate(k=>{const p=window.panel,b=p.shadowRoot.querySelector('nav [data-action="'+k+'"]');if(b)b.click();else{p.tab=k;p.render()}},key);
        await live.waitForFunction(()=>!window.panel.busy);
        assert.deepEqual(errors,[],key);
        await noOverflow(live);
        const small=await live.evaluate(()=>[...window.panel.shadowRoot.querySelectorAll('main button, main select, main summary')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(e).visibility!=='hidden'&&r.height<40}).map(e=>(e.dataset.action||e.className||e.tagName)+':'+Math.round(e.getBoundingClientRect().height)+':'+e.textContent.trim().slice(0,100)));
        assert.deepEqual(small,[],key+' '+width);
        if(['recipes','pantry'].includes(key))assert.equal(await live.locator('.org-external-import').count(),0,key+' imports belong in settings');
        if(key==='edit-ai'){const group=live.locator('[data-settings-group="external-imports"]');assert.equal(await group.count(),1);if(await group.getAttribute('open')===null)await group.locator(':scope > summary').click();const disclosures=group.locator('.org-external-import > details > summary');assert.equal(await disclosures.count(),2);for(const d of await disclosures.all())assert.ok(await d.evaluate(e=>e.getBoundingClientRect().height>=44),key+' '+width+' import target below 44px');assert.equal(await live.locator('[data-import-source="tandoor"]').count(),1);assert.equal(await live.locator('[data-import-source="grocy"]').count(),1);await noOverflow(live);}
        if(key==='dashboard')assert.equal(await live.locator('.org-layout-recovery').count(),0);
        if(key==='week'){assert.equal(await live.locator('.calendar-settings').count(),0);assert.equal(await live.locator('[data-calendar-manage]').count(),1);}
        if(key==='shopping'){assert.equal(await live.locator('.store-management').count(),0);assert.equal(await live.locator('[data-store-settings]').count(),1);}
        if(key==='edit-ai'){assert.equal(await live.locator('[data-settings-group="calendar-link"] .calendar-settings-inline').count(),1);}
        if(key==='edit-general'){assert.equal(await live.locator('[data-settings-group="backup"] .org-layout-recovery').count(),1);assert.equal(await live.locator('[data-settings-group="calendar"] .calendar-settings').count(),0);assert.equal(await live.locator('[data-settings-group="shopping"] .store-management').count(),1);}
       }
   }finally{await live.close()}
  }
 });
 for(const lang of ['de','en'])await test(lang+' 0.48 meal delete and external meal calendar on Today',async()=>{
  const page=await browser.newPage({viewport:{width:1280,height:900}});
  try{
   await openAI(page,lang,'meals');
   const sent=await page.evaluate(async()=>{const p=window.panel;Object.assign(p.data.preferences,{meals_enabled:true});p.mealWeek=p.data.week;p.mealRows=[{id:'fixture-meal',date:p.data.week,slot:'dinner',title:'Fixture dish',servings:2,recipe_id:'',base_servings:0,note:''}];const original=p.confirmDialog;p.confirmDialog=async()=>true;p.mealLoad=async()=>{};try{p.render();p.shadowRoot.querySelector('[data-action="meal-delete"][data-id="fixture-meal"]').click();await new Promise(r=>setTimeout(r,50))}finally{p.confirmDialog=original}return window.calls.filter(v=>v.type.endsWith('/change')).map(v=>v.payload.action)});
   assert.deepEqual(sent,['meal_delete']);
   await page.evaluate(async lang=>{const p=window.panel,{installExperienceUI}=await import('/experience-ui.js');installExperienceUI(p.constructor,lang);Object.assign(p.data.preferences,{meals_enabled:true,pantry_enabled:false,shopping_enabled:false,maintenance_enabled:false});p.data.meal_calendar='calendar.fixture_meals';p.data.today_meals={items:[],total:0};p.hass.states['calendar.fixture_meals']={entity_id:'calendar.fixture_meals',state:'off',attributes:{}};const original=p.request.bind(p);p.request=async(t,v)=>t==='calendar_read'?{events:[{calendar:'calendar.fixture_meals',start:p.data.today,end:p.data.today,summary:'Fixture external dish'},{calendar:'calendar.fixture_meals',start:'2000-01-01',end:'2000-01-01',summary:'Old dish'}],failed:[]}:original(t,v);p.tab='dashboard';p.render()},lang);
   const meal=page.locator('.today-meal-external');await meal.first().waitFor();
   assert.match(await meal.innerText(),/Fixture external dish/);assert.doesNotMatch(await page.locator('.experience-today-meals').innerText(),/Old dish/);
   assert.equal(await page.locator('[data-suggestion="meal"]').count(),0);await noOverflow(page);
   // #142 follow-up: the Reminders widget of customized pages and the wall tile use the same calendar.
   const reused=await page.evaluate(async()=>{const p=window.panel,{studioHelpers}=await import('/experience-ui.js');const box=studioHelpers.hintsBox(p,(de,en)=>en);const external=studioHelpers.externalTodayMeals(p,p.data);return {hints:[...box.querySelectorAll('[data-intelligent-action],[data-suggestion]')].map(x=>x.dataset.intelligentAction||x.dataset.suggestion),external:external.items.map(x=>x.title)}});
   assert.ok(!reused.hints.includes('meal'),JSON.stringify(reused));assert.deepEqual(reused.external,['Fixture external dish']);
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])await test(lang+' 0.80 repeat after completion editor (#186)',async()=>{
  const page=await browser.newPage({viewport:{width:390,height:844}});
  try{
   await open(page,lang,false);
   const out=await page.evaluate(()=>{const p=window.panel,t={id:'x',name:'Filter',planned:true,mode:'after',after_every:3,after_unit:'weeks',days:[0,1,2,3,4,5,6],start_date:p.data.today};const box=document.createElement('div');box.innerHTML=p.interval(t);return {options:[...box.querySelectorAll('[data-field="mode"] option')].map(o=>o.value),every:box.querySelector('[data-field="after_every"]')?.value,unit:box.querySelector('[data-field="after_unit"]')?.value,summary:p.recurrence(t)}});
   assert.ok(out.options.includes('after'));assert.equal(out.every,'3');assert.equal(out.unit,'weeks');
   assert.equal(out.summary,lang==='de'?'Nach Erledigung · 3 Wochen':'After completion · 3 weeks');
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])await test(lang+' 0.80 Home Assistant dashboard tile (#183)',async()=>{
  const page=await browser.newPage({viewport:{width:1280,height:900}});
  try{
   await open(page,lang,false);
   const out=await page.evaluate(async()=>{const {haDashboards,openHomeAssistant}=await import('/dashboard-studio.js');const hass={panels:{lovelace:{component_name:'lovelace',url_path:'lovelace',title:null},wall:{component_name:'lovelace',url_path:'dashboard-wall',title:'Wall'},cfg:{component_name:'config',url_path:'config'},bad:{component_name:'lovelace',url_path:'Bad Path'}}};const list=haDashboards(hass,(de,en)=>en);const events=[];const win={history:{pushState:(a,b,url)=>events.push(url)},dispatchEvent:e=>events.push(e.type)};openHomeAssistant(win,'/dashboard-wall');openHomeAssistant(win,'https://example.com');return {list,events}});
   assert.deepEqual(out.list,[['/lovelace','Overview'],['/dashboard-wall','Wall']]);
   assert.deepEqual(out.events,['/dashboard-wall','location-changed','/','location-changed']);
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])await test(lang+' intelligent household preview and protected task advice',async()=>{
  const page=await browser.newPage({viewport:{width:390,height:900}});
  try{
   await openAI(page,lang,'meals');await page.evaluate(async lang=>{const p=window.panel,{installExperienceUI}=await import('/experience-ui.js');installExperienceUI(p.constructor,lang);p.data.preferences.pantry_enabled=true;p.data.preferences.recipes_enabled=true;p.data.people[0].food={avoid:'fixture exclusion'};p.mealWeek=p.data.week;const original=p.request.bind(p);p.request=async(t,v)=>{if(t==='meal_read'&&v.action==='suggest_week'){window.calls.push({type:'haushalt_planer/meal_read',payload:v});return {week:v.week,revision:p.data.revision,items:[{date:'2026-11-29',slot:v.slot,servings:v.servings,recipe_id:'sample',title:'Rice with vegetables',covered:2,missing:1,unknown:0,diet_review:true}],unfilled:[],unresolved_meals:0,shopping_preview:{total:1,manual:0,items:[{name:'Rice',missing:100,unit:'g'}]}}}if(t==='platform'&&v.action==='household_advice'){window.calls.push({type:'haushalt_planer/platform',payload:v});return {revision:p.data.revision,items:[{id:'sample',title:'Clean',date:p.data.today,minutes:20,priority:'high',timing:'today',suggested:{id:'p',name:'Alex',before:0,after:20,budget:100}}],devices:v.include_devices?[{title:'Clean',entity:'sensor.fixture',status:'matches'}]:undefined}}return original(t,v)};p.render()},lang);
   await page.evaluate(()=>{const p=window.panel;p.tab='week';p.render()});
   const advice=page.locator('.household-advice');
   assert.equal(await advice.getAttribute('open'),null);
   assert.equal(await page.locator('[data-action="household-advice-load"]').isVisible(),false);
   assert.equal(await page.evaluate(()=>window.calls.some(v=>v.payload?.action==='household_advice')),false);
   assert.ok(await page.evaluate(()=>{const s=window.panel.shadowRoot;return !!(s.querySelector('.week-grid').compareDocumentPosition(s.querySelector('.household-advice'))&Node.DOCUMENT_POSITION_FOLLOWING)}));
   await advice.locator(':scope>summary').click();assert.equal(await page.locator('[data-advice-devices]').isVisible(),false);
   await advice.locator('.household-advice-options>summary').click();await page.locator('[data-advice-devices]').check();
   await page.locator('[data-action="household-advice-load"]').click();await advice.locator('.advice-row').first().waitFor();assert.match(await advice.innerText(),/sensor.fixture/);await noOverflow(page);
   await page.locator('[data-action="household-advice-close"]').click();assert.equal(await advice.getAttribute('open'),null);assert.equal(await advice.locator('.advice-row').first().isVisible(),false);
   await page.evaluate(()=>window.panel.render());assert.equal(await advice.getAttribute('open'),null);
   assert.equal(await page.locator('[data-action="household-advice-load"]').isVisible(),false);
   assert.equal(await page.evaluate(()=>window.calls.find(v=>v.payload?.action==='household_advice').payload.include_devices),true);
   await page.evaluate(()=>{const p=window.panel;p.data.settings_unlocked=false;p.render()});assert.equal(await page.locator('.household-advice').count(),0);
   assert.equal(await page.evaluate(()=>window.calls.filter(v=>/\/(change|ai_draft)$/.test(v.type)).length),0);
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])await test(lang+' AI meal ideas include own recipes and link a matching one instead of a generated copy',async()=>{
  const page=await browser.newPage({viewport:{width:390,height:900}});
  try{
   await openAI(page,lang,'meals');
   await page.evaluate(lang=>{const p=window.panel,orig=p.hass.callWS,title=lang==='de'?'Gemüsereis':'Vegetable rice';p.hass.callWS=async v=>{if(v.type.endsWith('/recipe_read')){window.calls.push(v);return v.payload.favorites?{items:[],total:0,page:0,page_size:24}:{items:[{id:'own',title,yield:'3'}],total:1,page:0,page_size:24}}return orig(v)};p.mealWeek=p.data.week;p.mealRows=[];p.render()},lang);
   await page.locator('.alltagshub-ai .ai-main').evaluate(d=>{d.open=true});
   const own=page.locator('[data-ai-own-recipes]');assert.equal(await own.isChecked(),false);await own.check();
   await page.locator('[data-ai-text]').fill('Explicit sample text');await page.locator('[data-ai-generate]').click();await page.locator('[data-dialog-confirm]').click();await page.locator('[data-ai-adopt]').first().waitFor();
   const sent=await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/ai_draft'))[0].payload.text);
   assert.match(sent,lang==='de'?/Eigene Rezepte des Haushalts .*: Gemüsereis/:/own recipes .*: Vegetable rice/);
   assert.match(await page.locator('.ai-result').first().innerText(),lang==='de'?/Aus deinen Rezepten/:/From your recipes/);
   assert.equal(await page.locator('.ai-result .ai-result-field').count(),0);
   await page.locator('[data-ai-adopt]').first().click();
   const draft=await page.evaluate(()=>window.panel.mealDraft);assert.equal(draft.recipe_id,'own');assert.equal(draft.generated_recipe,undefined);
   assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/change')).length),0);
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])await test(lang+' meal page has one suggest-week card: own recipes always, AI greyed until set up',async()=>{
  const page=await browser.newPage({viewport:{width:390,height:900}});
  try{
   await openAI(page,lang,'meals');await page.evaluate(async lang=>{const p=window.panel,{installExperienceUI}=await import('/experience-ui.js');installExperienceUI(p.constructor,lang);p.data.preferences.ai_enabled=false;p.mealWeek=p.data.week;p.mealRows=[];p.render()},lang);
   const weekly=page.locator('section.weekly-suggestions');await weekly.waitFor();
   const locked=weekly.locator('.ai-locked');await locked.waitFor();assert.match(await locked.innerText(),lang==='de'?/KI eingerichtet/:/AI needs to be set up/);
   assert.equal(await page.locator('section.ai-locked').count(),0);
   assert.equal(await weekly.locator('[data-meal-suggest-mode="ai"]').isDisabled(),true);
   assert.equal(await weekly.locator('[data-action="meal-week-suggest"]').count(),1);
   await page.evaluate(()=>{const p=window.panel;p.data.preferences.ai_enabled=true;p.render()});assert.equal(await page.locator('.ai-locked').count(),0);
   await page.locator('section.alltagshub-ai').waitFor({state:'visible'});assert.equal(await page.locator('section.weekly-suggestions').isVisible(),false);
   await page.locator('section.alltagshub-ai [data-meal-suggest-mode="local"]').click();
   await page.locator('section.weekly-suggestions').waitFor({state:'visible'});assert.equal(await page.locator('section.alltagshub-ai').isVisible(),false);
   await weekly.locator('[data-meal-suggest-mode="ai"]').click();
   await page.locator('section.alltagshub-ai').waitFor({state:'visible'});await noOverflow(page);
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])await test(lang+' daily AI briefing uses consent and aggregate counts only',async()=>{
  const page=await browser.newPage({viewport:{width:390,height:900}});
  try{
   await openAI(page,lang,'dashboard');
   await page.evaluate(async lang=>{const p=window.panel,{installExperienceUI}=await import('/experience-ui.js');installExperienceUI(p.constructor,lang);p.data.self_person='p';p.data.rows=[{id:'secret-task',person:'p',date:p.data.today,name:'PRIVATE_TITLE',minutes:20,done:false}];p.dashboardLayout=p.dashboardDefault();p.dashboardLoaded=true;p.render()},lang);
   assert.equal(await page.locator('.ai-daily-brief').count(),0);
   await page.evaluate(()=>{const p=window.panel;const items=[{id:'ai-brief',size:'m'}];p.dashboardLayout={...p.dashboardLayout,studio:{mobile:items,desktop:items,tablet:items,kiosk:items}};p.render()});
   await page.locator('[data-ai-daily-brief]').click();
   assert.doesNotMatch(await page.locator('#app-dialog-description').innerText(),/PRIVATE_TITLE|Alex/);
   await page.locator('[data-dialog-cancel]').click();assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/ai_draft')).length),0);
   await page.locator('[data-ai-daily-brief]').click();await page.locator('[data-dialog-confirm]').click();
   await page.locator('.ai-daily-brief .ai-brief-results').getByText('Fixture briefing').waitFor();assert.equal(await page.locator('.ai-weekly-brief[open]').count(),0);
   const payload=await page.evaluate(()=>window.calls.find(v=>v.payload?.mode==='daily_brief').payload);
   assert.equal(payload.consent,true);assert.equal(JSON.parse(payload.text).open_tasks,1);assert.equal(JSON.parse(payload.text).known_task_minutes,20);assert.doesNotMatch(payload.text,/PRIVATE_TITLE|Alex|secret-task/);
   await noOverflow(page);assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/change')).length),0);
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])await test(lang+' pantry meal suggestions preserve portions and require explicit save',async()=>{
  const page=await browser.newPage({viewport:{width:390,height:900}});
  try{
   await openAI(page,lang,'meals');await page.evaluate(async lang=>{const p=window.panel,{installExperienceUI}=await import('/experience-ui.js');installExperienceUI(p.constructor,lang);p.data.preferences.pantry_enabled=true;p.data.preferences.recipes_enabled=true;p.mealDraft=p.mealBlank(p.data.today);p.mealDraft.servings=4;p.mealPickerOpen=true;const original=p.request.bind(p);p.request=async(t,v)=>{if(t==='meal_read'&&v.action==='suggest_recipes'){window.calls.push({type:'haushalt_planer/meal_read',payload:v});return {revision:p.data.revision,items:[{id:'sample',title:'Rice with vegetables',yield:'2',covered:2,missing:1,unknown:1}]}}return original(t,v)};p.render()},lang);
   await page.locator('[data-action="meal-pantry-suggest"]').click();const suggestion=page.locator('[data-action="meal-suggest-pick"]');await suggestion.waitFor();assert.match(await suggestion.innerText(),/Rice with vegetables/);await noOverflow(page);
   assert.equal(await page.evaluate(()=>window.calls.find(v=>v.payload?.action==='suggest_recipes').payload.servings),4);
   await suggestion.click();assert.equal(await page.evaluate(()=>window.panel.mealDraft.recipe_id),'sample');assert.equal(await page.evaluate(()=>window.panel.mealDraft.servings),4);assert.equal(await page.evaluate(()=>window.calls.filter(v=>/\/(change|ai_draft)$/.test(v.type)).length),0);
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])await test(lang+' meal profiles, generated recipe preview and explicit save',async()=>{
  const page=await browser.newPage({viewport:{width:1280,height:950}});
  try{
   await openAI(page,lang,'meals');await page.evaluate(async lang=>{const p=window.panel,{installExperienceUI}=await import('/experience-ui.js');installExperienceUI(p.constructor,lang);p.data.people[0].food={avoid:'fixture exclusion',dislike:'fixture dislike'};p.render()},lang);
   await page.locator('.alltagshub-ai .ai-main').evaluate(d=>{d.open=true});await page.locator('[data-ai-text]').fill('Dinner');
   await page.locator('.ai-food-profiles>summary').click();await page.locator('.ai-food-profiles input[type=checkbox]').first().check();assert.equal(await page.locator('[data-ai-text]').inputValue(),'Dinner');
   assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/ai_draft')).length),0);
   await page.locator('[data-ai-generate]').click();const preview=await page.locator('#app-dialog-description').innerText();assert.ok(preview.includes('fixture exclusion'));assert.ok(!preview.includes('Alex'));await page.locator('[data-dialog-confirm]').click();await page.locator('[data-ai-adopt]').first().click();
   assert.equal(await page.locator('.meal-editor-fields').count(),1);assert.equal(await page.locator('.meal-generated-recipe').count(),1);await page.locator('[data-meal-diner]').first().check();
   assert.equal(await page.evaluate(()=>window.panel.mealDraft.diners[0]),'p');
   for(const width of [320,390,768,1280]){await page.setViewportSize({width,height:950});await noOverflow(page)}
   await page.locator('[data-action="meal-save"]').click();await page.locator('[data-dialog-cancel]').click();assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/change')).length),0);
   await page.evaluate(()=>{const p=window.panel,original=p.request.bind(p);p.request=async(t,v)=>{if(t==='change'){window.calls.push({type:'haushalt_planer/change',payload:v});return structuredClone(p.data)}return original(t,v)}});
   await page.locator('[data-action="meal-save"]').click();await page.locator('[data-dialog-confirm]').click();await page.waitForFunction(()=>!window.panel.mealDraft&&!window.panel.busy);
   const writes=await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/change')));assert.equal(writes.length,1);assert.equal(writes[0].payload.action,'meal_recipe_add');assert.equal(writes[0].payload.generated_recipe.ingredients,'200 g Rice');
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])for(const dark of [false,true])await test(lang+' recipe meal workspace and settings routes '+(dark?'dark':'light'),async()=>{
  const page=await browser.newPage({viewport:{width:1440,height:950},colorScheme:dark?'dark':'light'});
  try{
   await openAI(page,lang,'recipes');await page.evaluate(async({lang,dark})=>{const p=window.panel,{installExperienceUI}=await import('/experience-ui.js');installExperienceUI(p.constructor,lang);p._hass.themes={darkMode:dark};p.recipeSelected='sample';p.recipeDetail={...p.recipeBlank(),id:'sample',title:'Tomato pasta',yield:'2',categories:['Pasta'],ingredients:'200 g pasta',instructions:'Cook pasta.',images:[]};p.recipeServings=2;p.render()},{lang,dark});
   const article=page.locator('.recipe-detail'),toolbar=page.locator('.recipe-toolbar');
   assert.equal(await article.evaluate(e=>getComputedStyle(e).gridTemplateColumns.split(' ').length),2);
   assert.ok(await toolbar.evaluate(e=>Math.abs(e.getBoundingClientRect().width-e.nextElementSibling.getBoundingClientRect().width)<2));
   assert.equal(await toolbar.locator('.ai-context-trigger').count(),0);
   assert.ok(await page.locator('.recipe-detail-extras .ai-main>summary').isVisible());
   await page.locator('[data-action="recipe-plus"]').click();assert.equal(await page.locator('[data-portion-label]').textContent(),'3');
   await page.setViewportSize({width:390,height:900});await noOverflow(page);assert.equal(await article.evaluate(e=>getComputedStyle(e).display),'block');
   await page.setViewportSize({width:1440,height:950});await page.locator('[data-action="recipe-close"]').click();await route(page,'meals');
   assert.equal(await page.locator('.meal-workspace .meal-grid .meal-day').count(),7);assert.equal(await page.locator('.meal-workspace').evaluate(e=>getComputedStyle(e).gridTemplateColumns.split(' ').length),2);
   assert.ok(await page.locator('.meal-workspace-side .meal-templates').isVisible());assert.ok(await page.locator('.meal-workspace-side .ai-main').isVisible());assert.equal(await page.locator('.pageintro .ai-context-trigger').count(),0);
   for(const width of [320,390,768,1024,1440]){await page.setViewportSize({width,height:950});await noOverflow(page)}
   await route(page,'edit-general');assert.equal(await page.locator('[data-settings-group="ai"]').count(),0);assert.ok(await page.locator('[data-settings-group="modules"]').isVisible());assert.deepEqual(await page.locator('[data-settings-area]').evaluateAll(nodes=>nodes.map(e=>[e.dataset.settingsArea,...[...e.querySelectorAll('[data-settings-group]')].map(x=>x.dataset.settingsGroup)].join(' '))),['household modules rooms shopping home sources','dates vacations calendar notifications','access access wall','data backup import security danger','help help support']);assert.equal(await page.locator('[data-settings-hierarchy] > [data-settings-group]').count(),0,'every group belongs to an area');
   const draft=await page.evaluate(()=>window.panel.draftFingerprint(window.panel.draft));
   await route(page,'edit-ai');assert.equal(await page.evaluate(()=>window.panel.editTab),'ai');assert.equal(await page.locator('nav [data-action="edit-ai"][aria-current="page"]').count(),1);
   assert.equal(await page.locator('[data-settings-group="modules"]').count(),0);assert.ok(await page.locator('[data-settings-group="ai"]').isVisible());assert.ok(await page.locator('[data-settings-group="integration"]').isVisible());
   assert.equal(await page.locator('[data-settings-group="ai"]').getAttribute('open'),'');
   await route(page,'edit-general');assert.equal(await page.evaluate(()=>window.panel.editTab),'general');assert.equal(await page.evaluate(()=>window.panel.draftFingerprint(window.panel.draft)),draft);assert.equal(await page.locator('nav [data-action="edit-general"][aria-current="page"]').count(),1);await noOverflow(page);
   assert.equal(await page.evaluate(()=>window.calls.filter(v=>/\/(change|ai_draft)$/.test(v.type)).length),0);
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])for(const dark of [false,true])await test(lang+' kitchen redesign responsive and draft preservation '+(dark?'dark':'light'),async()=>{
  const page=await browser.newPage({viewport:{width:1440,height:950},colorScheme:dark?'dark':'light'});
  try{
   await openAI(page,lang,'shopping');await page.evaluate(async({lang,dark})=>{const p=window.panel,{installExperienceUI}=await import('/experience-ui.js');installExperienceUI(p.constructor,lang);p._hass.themes={darkMode:dark};p.data.shopping=[];p.data.pantry=[];p.data.preferences.shopping_enabled=true;p.data.preferences.pantry_enabled=true;p.render()},{lang,dark});
   const workspace=page.locator('.shopping-workspace'),mode=page.locator('[data-shopping-focus]'),source=page.locator('.experience-shopping-source'),input=page.locator('[data-shopping-field="name"]');
   assert.equal(await workspace.evaluate(e=>getComputedStyle(e).gridTemplateColumns.split(' ').length),2);
   assert.equal(await page.locator('.experience-shopping-batch .alltagshub-ai').count(),1);
   assert.equal(await page.locator('.experience-shopping-batch .ai-main>summary').count(),1);assert.equal(await page.locator('[data-ai-entity]').count(),0);
   assert.equal(await page.locator('.pageintro .ai-context-trigger,.pageintro [data-shopping-focus]').count(),0);
   assert.equal(await page.locator('.shopping-empty-actions button').count(),2);
   await page.evaluate(()=>{const p=window.panel;p.data.shopping_stores=[{id:'market',name:'Fixture market',order:p.shoppingCategories().map(x=>x[0])}];p.render()});
   assert.equal(await page.locator('.shopping-workflow-toolbar>.shopping-store-choice').count(),0);
   await source.locator(':scope > summary').click();
   await source.locator('[data-store-select]').selectOption('market');
   assert.match(await source.locator(':scope > summary').textContent(),/Fixture market/);
   if(await source.getAttribute('open')!==null)await source.locator(':scope > summary').click();
   await page.locator('.experience-shopping-batch>summary').click();await page.locator('.experience-shopping-batch .ai-main>summary').click();assert.ok(await page.locator('[data-ai-text]').isVisible());
   assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/ai_draft')).length),0);
   await page.locator('.experience-shopping-batch .ai-main>summary').click();await page.locator('.experience-shopping-batch>summary').click();
   for(const width of [320,390,768,1024,1440]){
    await page.setViewportSize({width,height:950});await noOverflow(page);
    const [a,b]=await Promise.all([source.boundingBox(),mode.boundingBox()]);assert.ok(Math.abs((a.y+a.height/2)-(b.y+b.height/2))<3&&b.x>a.x,JSON.stringify([a,b]));
    if(width<=768)assert.equal(await workspace.evaluate(e=>getComputedStyle(e).gridTemplateColumns.split(' ').length),1);
   }
   await input.fill('Unsent fixture');await mode.click();assert.equal(await mode.getAttribute('aria-pressed'),'true');assert.equal(await input.inputValue(),'Unsent fixture');assert.equal(await page.locator('.shopping-workspace-side').isVisible(),false);await mode.click();assert.equal(await input.inputValue(),'Unsent fixture');await page.locator('[data-action="shopping-cancel"]').click();await page.locator('[data-dialog-confirm]').click();await page.locator('dialog.app-dialog').waitFor({state:'detached'});assert.equal(await input.inputValue(),'');
   await route(page,'pantry');const advanced=page.locator('.pantry-advanced'),history=page.locator('.pantry-history details');assert.equal(await advanced.getAttribute('open'),null);assert.equal(await history.getAttribute('open'),null);
   assert.deepEqual(await page.locator('.pantry-core-fields [data-pantry-field]').evaluateAll(nodes=>nodes.map(x=>x.dataset.pantryField)),['name','quantity','unit','category']);assert.equal(await advanced.locator('[data-pantry-field="storage"]').count(),1);assert.equal(await advanced.locator('[data-pantry-field]').count(),9);
   await page.locator('[data-pantry-field="name"]').fill('Fixture stock');await advanced.locator('summary').click();await page.locator('[data-pantry-field="minimum"]').fill('3');await page.locator('[data-pantry-field="auto_restock"]').check();
   await page.evaluate(()=>window.panel.render());assert.equal(await page.locator('[data-pantry-field="name"]').inputValue(),'Fixture stock');assert.equal(await page.locator('[data-pantry-field="minimum"]').inputValue(),'3');assert.equal(await page.locator('[data-pantry-field="auto_restock"]').isChecked(),true);
   for(const width of [320,390,768,1024,1440]){await page.setViewportSize({width,height:950});await noOverflow(page)}
   const pantry=page.locator('.pantry-workspace'),inventory=pantry.locator('.pantry-inventory');
   const columns=()=>pantry.evaluate(e=>getComputedStyle(e).gridTemplateColumns.split(' ').length);
   assert.equal(await columns(),1);
   assert.equal(await inventory.isVisible(),false);
   await page.evaluate(()=>{const p=window.panel;p.data.pantry=[{id:'rice',name:'Rice',quantity:100,minimum:0,unit:'g',category:'pantry'}];p.render()});
   assert.ok(await inventory.isVisible());
   assert.equal(await columns(),2);
   await noOverflow(page);
   assert.equal(await page.evaluate(()=>window.calls.filter(v=>/\/(change|ai_draft)$/.test(v.type)).length),0);
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])await test(lang+' experience overview, quick create, private profile switch and cooking timer',async()=>{const page=await browser.newPage({viewport:{width:375,height:720},isMobile:true,hasTouch:true});try{await openAI(page,lang);await page.evaluate(async lang=>{const p=window.panel;const {installExperienceUI}=await import('/experience-ui.js');installExperienceUI(p.constructor,lang);p.tab='dashboard';p.data.self_person='p';p.data.rows=[{id:'one',date:p.data.today,name:'Mine',person:'p',done:false},{id:'two',date:p.data.today,name:'Not mine',person:'other',done:false}];p.render()},lang);assert.equal(await page.locator('.experience-today-counts strong').first().textContent(),'1');assert.equal(await page.locator('.experience-next').getByText('Not mine').count(),0);assert.equal(await page.locator('.experience-today-quick').count(),0);await page.locator('header [data-action="quick-create"]').click();await page.locator('[data-dialog-choice="shopping"]').click();assert.equal(await page.evaluate(()=>window.panel.tab),'shopping');assert.ok(await page.locator('[data-shopping-field="name"]').evaluate(el=>el.getRootNode().activeElement===el));await page.evaluate(()=>{const p=window.panel;p.tab='family';p.privateItems=[{id:'p1',name:'Alex',profile_type:'personal'},{id:'p2',name:'Sam',profile_type:'child'}];p.privateId='p1';p.privateRecord={id:'p1',name:'Alex',profile_type:'personal',can_manage:true,revision:0,rows:[],upcoming:[],organization:{}};p.privateFetch=async()=>{p.privateRecord={id:p.privateId,name:'Sam',profile_type:'child',can_manage:true,revision:0,rows:[],upcoming:[],organization:{}};p.render();return true};p.render()});await page.locator('.experience-family-profiles>summary').click();await page.locator('[data-experience-profile="p2"]').click();assert.equal(await page.evaluate(()=>window.panel.privateId),'p2');assert.equal(await page.locator('[data-experience-profile="p2"]').getAttribute('aria-pressed'),'true');assert.equal(await page.locator('.experience-family-profiles').getAttribute('open'),null);assert.ok(await page.locator('.experience-family-agenda').isVisible());assert.equal(await page.locator('[data-family-quick]').count(),3);await page.evaluate(()=>{const p=window.panel;p.tab='recipes';p.recipeSelected='recipe';p.recipeDetail={...p.recipeBlank(),id:'recipe',title:'Soup',ingredients:'2 carrots',instructions:'Cook for 7 minutes'};p.recipeCooking=true;p.render()});await page.locator('[data-step-timer-suggestion="7"]').click();assert.ok(await page.locator('[data-cook-timer-start]').isDisabled());await page.locator('[data-cook-timer-reset]').click();await page.locator('[data-cook-timer-minutes]').selectOption('1');assert.equal(await page.locator('[data-cook-timer-display]').textContent(),'01:00');await page.locator('[data-cook-timer-start]').click();assert.equal(await page.locator('[data-cook-timer-start]').isDisabled(),true);await page.locator('[data-cook-timer-reset]').click();assert.equal(await page.locator('[data-cook-timer-start]').isDisabled(),false);await noOverflow(page);assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/change')).length),0)}finally{await page.close()}});
 for(const lang of ['de','en'])await test(lang+' experience shopping batch and whole library category filter',async()=>{const page=await browser.newPage({viewport:{width:375,height:720},isMobile:true,hasTouch:true});try{await openAI(page,lang,'shopping');await page.evaluate(async lang=>{const p=window.panel;const {installExperienceUI}=await import('/experience-ui.js');installExperienceUI(p.constructor,lang);p.data.access.actions=['shopping_add_many'];const original=p._hass.callWS;p._hass.callWS=async v=>{if(v.type.endsWith('/change')){window.calls.push(v);return structuredClone(p.data)}if(v.type.endsWith('/recipe_read')&&v.payload.action==='list'){window.calls.push(v);return {items:[],total:0,page:0,categories:['Lunch','Dinner']}}return original(v)};p.render()},lang);await page.locator('.experience-shopping-batch>summary').click();await page.locator('[data-shopping-batch]').fill('Milk | 2 l\nBread');await page.locator('[data-shopping-batch-submit]').click();await page.locator('[data-dialog-cancel]').click();assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/change')).length),0);await page.locator('[data-shopping-batch-submit]').click();await page.locator('[data-dialog-confirm]').click();await page.waitForFunction(()=>window.calls.some(v=>v.payload?.action==='shopping_add_many'));const payload=await page.evaluate(()=>window.calls.find(v=>v.payload?.action==='shopping_add_many').payload);assert.deepEqual(payload.items.map(x=>[x.name,x.quantity]),[['Milk','2 l'],['Bread','']]);await route(page,'recipes');await page.locator('[data-recipe-category]').selectOption('Dinner');await page.waitForFunction(()=>window.calls.some(v=>v.payload?.category==='Dinner'));await noOverflow(page)}finally{await page.close()}});
 for(const lang of ['de','en'])await test(lang+' AI settings saved provider and structured meal request',async()=>{
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
  try{await openAI(page,lang,'meals');
   await page.evaluate(()=>{const p=window.panel;p.data.preferences.ai_text_entity='';p.render()});
   await page.locator('.alltagshub-ai .ai-main').evaluate(d=>{d.open=true});assert.equal(await page.locator('[data-ai-generate]').count(),0);
   await route(page,'edit-ai');
   await page.evaluate(()=>{const p=window.panel;p.mutate=async payload=>{window.calls.push({type:'haushalt_planer/change',payload});p.data.preferences=structuredClone(payload.preferences);p.draft=null;p.tab='week';p.render();return true};p.validateSettings=()=>true});
   await page.locator('[data-ai-default]').selectOption('ai_task.example');assert.equal(await page.evaluate(()=>window.panel.data.preferences.ai_text_entity),'');
   await page.locator('[data-ai-save-activation]').click();await page.locator('[data-dialog-confirm]').click();
   await page.locator('[data-ai-default]').waitFor();assert.equal(await page.evaluate(()=>window.panel.data.preferences.ai_text_entity),'ai_task.example');
   await route(page,'meals');assert.equal(await page.locator('.alltagshub-ai .ai-main>summary').count(),1);assert.equal(await page.locator('[data-ai-entity],.ai-context-trigger').count(),0);
   await page.locator('.alltagshub-ai .ai-main').evaluate(d=>{d.open=true});const options=page.locator('.ai-plan-constraints');await options.locator('summary').click();await options.locator('input').nth(0).fill('3');await options.locator('input').nth(1).fill('25');
   await page.locator('[data-ai-generate]').click();const preview=await page.locator('#app-dialog-description').innerText();assert.ok(preview.includes('25'));await page.locator('[data-dialog-cancel]').click();assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/ai_draft')).length),0);
   await page.locator('[data-ai-generate]').click();await page.locator('[data-dialog-confirm]').click();await page.locator('[data-ai-adopt]').first().waitFor();const call=await page.evaluate(()=>window.calls.find(v=>v.type.endsWith('/ai_draft')));assert.equal(call.payload.entity,'ai_task.example');assert.match(call.payload.text,/25/);assert.match(call.payload.text,/3/);await noOverflow(page)
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])await test(lang+' mobile dock keyboard focus survives refresh',async()=>{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  try{await openAI(page,lang);await page.evaluate(async lang=>{const p=window.panel;const {installMobileUI}=await import('/mobile-ui.js');installMobileUI(p.constructor,lang);p.render()},lang);
   const more=page.locator('[data-mobile-more]'),shopping=page.locator('[data-mobile-nav="shopping"]');
   await shopping.focus();await page.evaluate(()=>window.panel.render());assert.ok(await shopping.evaluate(e=>e.getRootNode().activeElement===e));
   await page.evaluate(()=>{window.panel.data.preferences.shopping_enabled=false;window.panel.render()});assert.equal(await shopping.count(),0);assert.ok(await more.evaluate(e=>e.getRootNode().activeElement===e));
   await more.focus();await page.evaluate(()=>window.panel.render());assert.ok(await more.evaluate(e=>e.getRootNode().activeElement===e));
   await page.keyboard.press('Enter');assert.ok(await page.locator('.mobile-more-panel').isVisible());await page.keyboard.press('Escape');assert.equal(await page.locator('.mobile-more-panel').count(),0);assert.ok(await more.evaluate(e=>e.getRootNode().activeElement===e));
   await noOverflow(page)
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])await test(lang+' mobile settings keep dock and compact exit',async()=>{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  try{await openAI(page,lang);await page.evaluate(async lang=>{const p=window.panel;const {installMobileUI}=await import('/mobile-ui.js');installMobileUI(p.constructor,lang);p.render()},lang);
   await route(page,'edit-ai');const dock=page.locator('.mobile-dock'),exit=page.locator('.settings-pageintro [data-action="cancel"]');
   assert.ok(await dock.isVisible());assert.equal(await page.locator('nav.group-nav').isVisible(),false);
   assert.ok(await exit.evaluate(e=>e.getBoundingClientRect().width<e.closest('.pageintro').clientWidth*.75));
   await page.evaluate(()=>{window.panel.error='Not authorized';window.panel.render()});
   assert.ok(await page.locator('.error-actionable').isVisible());await page.locator('[data-action="dismiss-error"]').click();assert.equal(await page.locator('.error-actionable').count(),0);
   await page.evaluate(()=>{const p=window.panel;p.draft.preferences.ai_enabled=!p.draft.preferences.ai_enabled;p.updateSettingsSavebar();window.confirmCount=0;p.confirmDialog=async()=>{window.confirmCount++;return window.confirmCount>1}});
   assert.equal(await exit.textContent(),lang==='de'?'Abbrechen':'Cancel');await page.locator('[data-mobile-nav="dashboard"]').click();await page.waitForFunction(()=>window.confirmCount===1);assert.equal(await page.evaluate(()=>window.panel.tab),'settings');assert.ok(await page.evaluate(()=>window.panel.settingsDirty()));
   await page.locator('[data-mobile-nav="dashboard"]').click();await page.waitForFunction(()=>window.panel.tab==='dashboard');assert.equal(await page.evaluate(()=>window.confirmCount),2);
   assert.ok(await dock.isVisible());await noOverflow(page)
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])await test(lang+' AI settings default and connectivity test require consent',async()=>{const page=await browser.newPage({viewport:{width:375,height:720},isMobile:true,hasTouch:true});try{await openAI(page,lang);await page.evaluate(()=>{const p=window.panel,old=p._hass.callWS;p._hass.callWS=async v=>{if(v.type.endsWith('/ai_draft')&&v.payload.mode==='test'){window.calls.push(v);return {mode:'test',draft:{status:'ok'}}}return old(v)}});await route(page,'edit-ai');assert.equal(await page.locator('[data-settings-group="ai"]').getAttribute('open'),'');await page.locator('[data-ai-default]').selectOption('ai_task.example');assert.equal(await page.evaluate(()=>window.panel.data.preferences.ai_text_entity),'ai_task.example');await page.locator('[data-ai-test]').click();await page.locator('[data-dialog-cancel]').click();assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/ai_draft')).length),0);await page.locator('[data-ai-test]').click();await page.locator('[data-dialog-confirm]').click();await page.locator('[data-ai-test-status="ok"]').waitFor();assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/ai_draft'))[0].payload.text),'Alltagshub connectivity check');await route(page,'recipes');await page.locator('.alltagshub-ai .ai-main').evaluate(d=>{d.open=true});assert.equal(await page.locator('[data-ai-entity]').count(),0);assert.ok(await page.locator('[data-ai-text]').isVisible());await noOverflow(page)}finally{await page.close()}});
 for(const lang of ['de','en'])await test(lang+' AI module disabled or restricted does not render',async()=>{const page=await browser.newPage({viewport:{width:390,height:844}});try{await openAI(page,lang);assert.equal(await page.locator('.alltagshub-ai').count(),1);await page.evaluate(()=>{window.panel.data.preferences.ai_enabled=false;window.panel.render()});assert.equal(await page.locator('.alltagshub-ai').count(),0);await page.evaluate(()=>{window.panel.data.preferences.ai_enabled=true;window.panel.data.access.restricted=true;window.panel.render()});assert.equal(await page.locator('.alltagshub-ai').count(),0)}finally{await page.close()}});
 for(const lang of ['de','en'])await test(lang+' AI demo uses only fictional local examples',async()=>{const page=await browser.newPage({viewport:{width:390,height:844}});try{await openAI(page,lang);const before=await page.evaluate(()=>JSON.stringify(window.panel.data));await page.evaluate(()=>window.panel.startDemo());await demoRoute(page,'recipes');await page.locator('.alltagshub-ai-demo summary').click();await page.locator('[data-ai-demo]').click();assert.ok(await page.locator('.alltagshub-ai-demo h3').isVisible());assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/ai_draft')).length),0);assert.equal(await page.evaluate(()=>JSON.stringify(window.panel.data)),before);await noOverflow(page)}finally{await page.close()}});
 for(const lang of ['de','en'])await test(lang+' Lovelace dashboard cards and visual editors',async()=>{
  const page=await browser.newPage({viewport:{width:1180,height:580}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(5000);
  try{
   const timetable=JSON.parse(await readFile(new URL('fixtures/timetable-cards.json',import.meta.url),'utf8'))[lang];
   await page.goto(url);
   await page.evaluate(async([lang,timetable])=>{
    await import('/overview-card.js');
    const t=(de,en)=>lang==='de'?de:en,day='2026-12-18';
    const data={today:day,linked:true,tasks:[{name:t('Post abholen','Collect mail'),date:day,done:false},{name:t('Küche aufräumen','Tidy kitchen'),date:'2026-12-19',done:false}],
      calendar:['calendar.home'],meals:[{title:'Risotto',date:day,slot:'dinner'},{title:'Pancakes',date:'2026-12-19',slot:'breakfast'}],
      shopping:[{name:t('Brot','Bread'),quantity:'500 g',list_id:'local'},{name:t('Äpfel','Apples'),quantity:'1 kg',list_id:'local'}],lists:[{id:'local',name:t('Wochenmarkt','Market')}],
      progress:{done:4,total:7},members:[{name:'Alex',done:3,total:4,open_today:1},{name:'Sam',done:1,total:3,open_today:2}],
      pantry:[{name:t('Mehl','Flour'),quantity:200,unit:'g',low:true,expiry:'2027-01-15'}],
      maintenance:[{name:t('Luftfilter wechseln','Change air filter'),due:'2026-12-20',room_name:t('Küche','Kitchen'),status:'soon'}]};
    // The timetable speaks of a week in January, so its days move to the day of the other cards.
    const move=(d,n)=>new Date(Date.parse(d+'T12:00:00Z')+n*864e5).toISOString().slice(0,10);data.timetable=timetable.map(x=>({...x,days:x.days.map(y=>({...y,date:move(y.date,-28)})) }));
    window.calls=[];window.h={language:lang,user:{id:'fixture'},connection:{connected:true},config:{time_zone:'Europe/Berlin'},
      states:{'calendar.home':{attributes:{friendly_name:t('Familie','Family')}}},callWS:async m=>{
       calls.push(m);
       if(m.type.endsWith('/calendar_read'))return {events:[{calendar:'calendar.home',summary:t('Schulfest','School fair'),start:day+'T14:30:00Z',end:day+'T16:30:00Z'}],failed:[]};
       if(m.payload.action!=='cards')throw Error('Unexpected request');return data;
      }};
    const style=document.createElement('style');style.textContent='body{--primary-color:#126451;--primary-text-color:#1b2926;--secondary-text-color:#4b615c;--card-background-color:white;background:#eef3f1;color:#1b2926}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,255px),1fr));gap:16px;padding:20px}';document.head.append(style);
    window.cards=customCards.filter(x=>x.type!=='alltagshub-overview-card').map(({type})=>{
        const el=document.createElement(type);el.setConfig({type:'custom:'+type,...el.constructor.getStubConfig()});el.hass=h;mount.append(el);return el;
    });
   },[lang,timetable]);
   await page.getByText('Risotto',{exact:true}).waitFor();await page.getByText(/15:30/).waitFor();
   assert.equal(await page.locator('ha-card').count(),9);
   assert.equal(await page.evaluate(()=>calls.filter(m=>m.payload.action==='cards').length),1);
   assert.equal(await page.evaluate(()=>cards.every(c=>c.shadowRoot.querySelector('a').href.includes('alltagshub_view='))),true);
   if(process.env.ALLTAGSHUB_CAPTURE==='1')await page.screenshot({path:new URL('../assets/screenshots/'+lang+'-dashboard-cards.png',import.meta.url).pathname,fullPage:true});
   await page.setViewportSize({width:320,height:900});
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=320),true);
   for(let index=0;index<9;index++){
    await page.evaluate(index=>{
        window.editor?.remove();const card=cards[index];window.editor=card.constructor.getConfigElement();
        editor.setConfig(card.source);editor.hass=h;window.changes=[];
        editor.addEventListener('config-changed',ev=>{window.changes.push(ev.detail.config);card.setConfig(ev.detail.config);editor.setConfig(ev.detail.config)});
        mount.prepend(editor);
    },index);
    const editor=page.locator('alltagshub-card-editor');
    await editor.locator('input[name=title]').fill('Test <b> &');
    await editor.locator('input[name=compact]').check();
    if(index===8){
        await editor.locator('select[name=filter]').selectOption('week');await editor.locator('select[name=plan]').selectOption({label:'Mila'});
        await page.waitForFunction(()=>cards[8].shadowRoot.querySelectorAll('thead th').length===5);assert.equal(await page.evaluate(()=>cards[8].shadowRoot.querySelectorAll('.plan').length),1);
    }else{
        await editor.locator('input[name=limit]').fill('1');
        assert.equal(await page.evaluate(()=>changes.at(-1).limit),1);
    }
    assert.equal(await page.evaluate(()=>changes.at(-1).compact),true);
    if(index===1){
        await editor.locator('fieldset input').check();
        assert.deepEqual(await page.evaluate(()=>changes.at(-1).calendars),['calendar.home']);
    }
    if(index===3){
        await editor.locator('select[name=list_id]').selectOption('local');
        assert.equal(await page.evaluate(()=>changes.at(-1).list_id),'local');
    }
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=320),true);
    assert.equal(await page.evaluate(i=>cards[i].shadowRoot.querySelector('h2').textContent,index),'Test <b> &');
    assert.equal(await page.locator('ha-card b').count(),0);
   }
   await page.evaluate(()=>{editor.remove();for(const card of cards)card.hass={...h,user:{id:'blocked'},callWS:async()=>{throw {code:'unauthorized'}}}});
   await page.waitForFunction(()=>cards.every(c=>/gesperrt|restricted/.test(c.shadowRoot.querySelector('section').textContent)));
   assert.equal(await page.getByText('Risotto',{exact:true}).count(),0);assert.deepEqual(errors,[]);
  }finally{await page.close()}
 });
 await test('durable offline shopping queue across closed tabs with a new session',async()=>{
  const context=await browser.newContext();
  try{
    let page=await context.newPage();await page.goto(url);
    await page.evaluate(async()=>{
        const {PlatformClient}=await import('/platform-client.js');
        const p={hass:{user:{id:'alex'}},accessSession:'old-session',data:{access:{role:'member'},shopping:[]},isConnected:true};
        const c=new PlatformClient(p,{connection:()=>({connected:false})});
        await c.request('change',{action:'shopping_add',name:'Brot'});
    });
    await page.close();page=await context.newPage();await page.goto(url);
    const result=await page.evaluate(async()=>{
        const {PlatformClient}=await import('/platform-client.js');
        const p={hass:{user:{id:'alex'}},data:{access:{role:'member'},shopping:[]},isConnected:true,accessSession:'fresh',async load(){}};
        const sent=[],c=new PlatformClient(p,{connection:()=>({connected:true}),send:async m=>sent.push(m)});
        const saved=JSON.stringify(localStorage);c.start();
        while(c.draining)await new Promise(r=>setTimeout(r,5));
        return {saved,sent,left:localStorage.length};
    });
    assert.doesNotMatch(result.saved,/old-session/);assert.equal(result.left,0);assert.equal(result.sent.length,1);
    assert.equal(result.sent[0].session,'fresh');assert.equal(result.sent[0].payload.name,'Brot');
  }finally{await context.close()}
 });

 // Safari now and then leaves the reader hanging, while it starts or while it reads. A second one has to take over.
 for(const stuck of ['start','reading'])await test('0.91 a receipt is read although the first reader hangs: '+stuck,async()=>{
  const page=await browser.newPage();
  try{
   await page.goto('http://127.0.0.1:'+server.address().port+'/');
   const seen=await page.evaluate(async stuck=>{
    const Real=window.Worker;let made=0,ended=0;
    window.Worker=function(...args){
     const real=new Real(...args),first=!made++,post=real.postMessage.bind(real),end=real.terminate.bind(real);
     if(first){real.postMessage=(x,...more)=>{if(stuck==='reading'&&x?.action!=='recognize')post(x,...more)};real.terminate=()=>{ended++;end()}}
     return real;
    };
    const {photoText}=await import('/photo-text.js');
    const c=document.createElement('canvas');c.width=700;c.height=240;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,700,240);x.fillStyle='#222';x.font='36px monospace';x.fillText('VOLLMILCH   2,38',60,90);x.fillText('ROGGENBROT  2,49',60,160);
    const file=await new Promise(done=>c.toBlob(done,'image/png'));
    try{return {text:await photoText(document,file,()=>{},()=>1,true,2500),made,ended}}finally{window.Worker=Real}
   },stuck);
   assert.match(seen.text,/VOLLMILCH\s+2,38/);assert.match(seen.text,/ROGGENBROT\s+2,49/);assert.equal(seen.made,2);assert.equal(seen.ended,stuck==='reading'?1:0);
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])await test(lang+' kitchen studio 081 household tools and receipts',async()=>{
  const page=await browser.newPage({viewport:{width:430,height:1000}}),errors=[];
  page.setDefaultTimeout(5000);page.on('pageerror',e=>errors.push(e.message));
  const t=(de,en)=>lang==='de'?de:en;
  const shot=async key=>{
   await noOverflow(page);
   assert.ok(await page.locator('dialog').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
   if(process.env.ALLTAGSHUB_CAPTURE==='1')await page.screenshot({path:new URL('../assets/screenshots/'+lang+'-'+key+'.png',import.meta.url).pathname});
  };
  try{
   await openAI(page,lang,'shopping');
   await page.evaluate(async lang=>{
    const p=window.panel,{installHouseholdTools}=await import('/household-tools.js');
    installHouseholdTools(p.constructor,lang);
    const t=(de,en)=>lang==='de'?de:en,old=p._hass.callWS;window.toolsCalls=[];
    const name=t('Joghurt','Yogurt'),recipe={id:'r',title:t('Beerenmüsli','Berry cereal'),votes:2},finance=year=>({year,booked_income:350000,booked_expense:240000,planned_income:0,planned_expense:25000,months:[]});
    p._hass.callWS=async m=>{
     const x=m.payload||{};window.toolsCalls.push(x);
     if(x.action==='ledger')return {projects:[{id:'p',name:t('Garten','Garden'),budget:35000,booked:12000,planned:4000}],annual:finance(2026),prior:finance(2025),expenses:[],receipts:[],groups:{[t('Lebensmittel','Groceries')]:[18000,14900]}};
     if(x.action!=='household_tools')return old(m);
     const items=[{name,quantity:'2',cents:240}];
     return {today:'2026-11-29',revision:1,prices:[{store:null,total:240,unknown:0,items}],lists:[],stores:[],spend:[],products:[{id:'p1',name,barcode:'12345678'}],
      rows:x.area==='meals'?[]:[{id:'f',storage:'fridge',name,location:t('Oben','Top'),expiry:'2026-12-04',quantity:2,unit:'piece'}],history:[],monthly:{},
      devices:[{id:'h',name:t('Waschmaschine','Washer'),total:55000,purchase:45000,events:[{task:t('Wasserzulauf','Water inlet'),provider:'Service',date:'2026-11-20',cents:10000}],parts:[],files:[]}],tasks:[],
      recipes:[recipe],templates:[],packs:[{name,size:'500 g',unit:'g',packs:1,surplus:100,uses:[{date:'2026-11-29',title:recipe.title,quantity:200},{date:'2026-11-29',title:'Smoothie',quantity:200}]}],leftovers:[]};
    };
    p.data.preferences.finance_enabled=true;p.render();
   },lang);
   const main=page.locator('dialog.hp-dialog');
   async function launch(area){
    await page.evaluate(area=>{const p=window.panel;p.tab=area;p.data.preferences.finance_enabled=true;p.render()},area);
    const tool=page.locator('[data-household-tools="'+area+'"]');if(!await tool.isVisible())await page.locator('.page-more>summary').click();await tool.click();
    await main.locator('.hp-body details').first().waitFor();
   }
   const close=()=>main.getByText(t('Schließen','Close'),{exact:true}).click();
   await page.locator('[data-scan-section="2"]').click();
   await main.locator('details[open] input[inputmode="numeric"]').first().waitFor();
   await close();
   await launch('shopping');
   await main.getByText(t('Kassenbon übernehmen','Import receipt')).click();
   // A made-up receipt as a photo, read by the real reader on this device. Nothing may go to Home Assistant.
   const receipt=await page.evaluate(()=>{
    const c=document.createElement('canvas');c.width=900;c.height=760;const x=c.getContext('2d');x.fillStyle='#e9e6df';x.fillRect(0,0,900,760);x.fillStyle='#222';x.font='32px monospace';
    ['       MUSTERMARKT','  Beispielweg 1, 12345 Ort','','VOLLMILCH            2,38 B','2 Stk x    1,19','ROGGENBROT           2,49 B','PFAND                0,25 A *','','SUMME       EUR      5,12','Kartenzahlung        5,12','Datum: 27.11.2026'].forEach((line,i)=>x.fillText(line,60,80+i*58));
    return c.toDataURL('image/jpeg',.9).split(',')[1];
   });
   const asked=await page.evaluate(()=>window.toolsCalls.length);
   await main.locator('input[type=file][accept="image/jpeg,image/png"]').first().setInputFiles({name:'bon.jpg',mimeType:'image/jpeg',buffer:Buffer.from(receipt,'base64')});
   await main.getByText(t('3 Artikel erkannt. Bitte prüfen.','3 items found. Please check them.')).waitFor({timeout:60000});
   assert.deepEqual(await main.locator('article').evaluateAll(rows=>rows.map(r=>[...r.querySelectorAll('input')].slice(0,3).map(x=>x.value))),[['VOLLMILCH','2','2.38'],['ROGGENBROT','1','2.49'],['PFAND','1','0.25']]);
   assert.equal(await main.locator('input[type=date]').first().inputValue(),'2026-11-27');
   assert.equal(await page.evaluate(()=>window.toolsCalls.length),asked);
   await main.locator('textarea').fill(t('REWE 28.11.2026\n2 x Joghurt 2,40 A\nSUMME 2,30','REWE 28.11.2026\n2 x Yogurt 2.40 A\nTOTAL 2.30'));
   await main.getByText(t('Entwurf aus Text erstellen','Make draft from text')).click();
   // The message follows the text, not the photo read before.
   await main.getByText(t('1 Artikel erkannt. Bitte prüfen.','1 item found. Please check it.')).waitFor();
   await main.getByText(t('Berechnet','Calculated'),{exact:false}).scrollIntoViewIfNeeded();
   const item=main.locator('.hp-receipt-item'),head=item.locator('summary');
   assert.equal(await item.evaluate(x=>x.open),false);assert.match(await head.innerText(),t(/Joghurt[^]*2 Stk\.[^]*2,40/,/Yogurt[^]*2 pcs[^]*2\.40/));
   await head.click();await main.getByRole('button',{name:/^(Zuordnen|Match) · /}).click();
   // The article number can be read and changed. A wrong one opens the item again and says why.
   const article=main.getByLabel(t('Artikelnummer (optional)','Article number (optional)'));await article.fill('12');await head.click();
   await main.getByText(t('Einkauf bestätigen','Confirm purchase')).click();
   await main.getByText(t('Eine Artikelnummer hat 4 bis 14 Ziffern.','An article number has 4 to 14 digits.')).waitFor();
   await page.waitForFunction(()=>{let x=document.activeElement;while(x?.shadowRoot)x=x.shadowRoot.activeElement;return x?.value==='12'});assert.equal(await item.evaluate(x=>x.open),true);
   await article.fill('400 123');assert.match(await head.innerText(),/400123/);
   // A long receipt stays short: one line per item, the details open on tap.
   const long=t(['Vollmilch 1,19 A','400555 Glasreiniger 0,85 B','Roggenbrot 2,49 A','Bananen 1,56 A','Tomaten 1,99 A','Butter 2,29 A','Kaffee 5,99 A','Nudeln 0,99 A','Zahnpasta 1,45 B','Äpfel 2,69 A'],['Milk 1.19 A','400555 Glass cleaner 0.85 B','Rye bread 2.49 A','Bananas 1.56 A','Tomatoes 1.99 A','Butter 2.29 A','Coffee 5.99 A','Pasta 0.99 A','Toothpaste 1.45 B','Apples 2.69 A']),text=await main.locator('textarea').inputValue();
   await main.locator('textarea').fill('REWE 28.11.2026\n'+long.join('\n')+t('\nSUMME 21,49','\nTOTAL 21.49'));
   await main.getByText(t('Entwurf aus Text erstellen','Make draft from text')).click();await main.getByText(t('10 Artikel erkannt.','10 items found.'),{exact:false}).waitFor();
   assert.equal(await item.count(),10);assert.equal(await main.locator('.hp-receipt-item[open]').count(),0);
   assert.ok(await main.locator('.hp-receipt-items').evaluate(x=>x.offsetHeight)<=700,'ten items fit on one phone screen');
   await item.nth(1).locator('summary').click();assert.equal(await article.nth(1).inputValue(),'400555');
   await item.nth(1).evaluate(x=>x.closest('.hp-receipt-items').scrollIntoView());await shot('receipt-review-mobile');
   await main.locator('textarea').fill(text);await main.getByText(t('Entwurf aus Text erstellen','Make draft from text')).click();await main.getByText(t('1 Artikel erkannt.','1 item found.'),{exact:false}).waitFor();
   await head.click();await article.fill('400123');await main.getByRole('button',{name:/^(Zuordnen|Match) · /}).click();
   // The tap itself ends the edit. Safari drops it when the button changes meanwhile, and the choice stays after a later change.
   await article.dispatchEvent('change');assert.equal(await main.locator('.hp-receipt-item select').last().inputValue(),'p1');
   await main.getByText(t('Einkauf bestätigen','Confirm purchase')).click();
   await page.waitForFunction(()=>window.toolsCalls.some(x=>x.op==='checkout'&&x.cents===230&&x.adjustment===-10&&x.lines[0].product_id==='p1'&&x.lines[0].code==='400123'&&x.note==='REWE'&&x.date==='2026-11-28'&&Number(x.lines[0].quantity)===2));
   await main.getByText(t('Einkauf gespeichert.','Purchase saved.'),{exact:true}).waitFor();
   await main.getByText(t('Mehrere Produkte scannen','Scan multiple products')).click();
   const code=main.locator('[inputmode=numeric]:visible').last();
   for(let i=0;i<2;i++){await code.fill('12345678');await code.press('Enter')}
   await main.getByText(/× 2/).first().waitFor();await close();
   await launch('pantry');await shot('stock-count-mobile');await close();
   await launch('maintenance');await shot('device-costs-mobile');await close();
   await launch('meals');await main.getByText(t('Packungen und Reste','Packs and leftovers')).click();
   await main.getByText(/Smoothie/).first().waitFor();await shot('menu-packs-mobile');await close();
   await launch('recipes');await main.getByText(t('Mehrere Rezeptlinks einlesen','Import multiple recipe links')).click();await shot('recipe-tools-mobile');await close();
   await launch('finance');await shot('ledger-review-mobile');await close();
   await page.evaluate(()=>{window.panel.data.access.restricted=true;window.panel.render()});
   assert.equal(await page.locator('[data-household-tools]').count(),0);assert.deepEqual(errors,[]);
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])await test(lang+' household workbench circles and child display',async()=>{
  const page=await browser.newPage({viewport:{width:950,height:900}}),errors=[];
  page.setDefaultTimeout(4500);page.on('pageerror',e=>errors.push(e.message));
  const t=(de,en)=>lang==='de'?de:en;
  const shot=async key=>{
   if(process.env.ALLTAGSHUB_CAPTURE==='1')await page.screenshot({path:new URL('../assets/screenshots/'+lang+'-'+key+'.png',import.meta.url).pathname});
  };
  try{
   await openAI(page,lang,'my-tasks');
   await page.evaluate(async lang=>{
    const p=window.panel,{installHouseholdPlanning}=await import('/household-planning.js');
    const t=(de,en)=>lang==='de'?de:en;
    installHouseholdPlanning(p.constructor,lang);
    const old=p._hass.callWS;window.planCalls=[];
    const row={id:'a',name:t('Schultasche packen','Pack school bag'),date:'2026-12-14',minutes:15,person:'p',person_name:'Alex',reason:'fair',files:[],slot:['09:20','09:35'],allocation_info:{choices:3,day_before:10,week_before:40,budget:90}};
    const group={name:t('Schule und Betreuung','School and childcare'),id:'family',revision:1,permission:'owner',now:'2026-12-14T08:30:00+01:00',today:'2026-12-14',grants:{},contacts:[{name:t('Schulbüro','School office'),relation:t('Schule','School')}],messages:[{id:'m',body:t('Ich hole euch heute um 15 Uhr ab.','I will pick you up at 3 pm.'),sender:'Sam',at:'2026-12-14T07:30:00Z'}],files:[],dates:[]};
    p._hass.callWS=async m=>{
     const x=m.payload||{};window.planCalls.push(x);
     if(x.action==='work')return x.op==='view'?{revision:4,today:row.date,rows:[row,{...row,id:'b',name:t('Wäsche aufhängen','Hang laundry'),slot:null,person:'',reason:'unassigned'}],edges:[],bundles:[],links:[]}: {saved:true};
     if(x.action==='circle'){
      if(x.op==='list')return {circles:[{id:'family',name:group.name}]};
      if(x.op==='upload')group.files.push({id:'doc',name:x.name});
      if(p.data.access.role==='child')return {...group,permission:'child',wall:{wake:'07:00',morning:[t('Zähne putzen','Brush teeth')],evening:[t('Lesen','Read')]},checked:{date:group.today,morning:x.op==='check'?[0]:[]}};
      return group;
     }
     return old(m);
    };
    p.render();
   },lang);
   const modal=page.locator('.hp-dialog'),click=name=>modal.getByRole('button',{name,exact:true}).click();
   await page.locator('[data-household-plan=tasks]').click();
   await modal.getByText(t('Schultasche packen','Pack school bag'),{exact:true}).waitFor();
   for(const pair of await modal.locator('.hp-pair').all()){
    const control=await pair.locator('input,select').boundingBox(),button=await pair.locator('button').boundingBox();
    assert.ok(Math.abs(control.y+control.height-button.y-button.height)<2&&button.x-control.x-control.width>=8);
   }
   await modal.locator('summary').first().click();await shot('task-planning');
   await click(t('Eingang','Inbox'));await modal.locator('article input[type=checkbox]').check();
   await click(t('Erledigen','Complete'));
   assert.deepEqual(await page.evaluate(()=>planCalls.find(x=>x.op==='complete').ids),['b']);
   await click(t('Schließen','Close'));
   await page.waitForFunction(()=>!window.panel.busy);
   await page.evaluate(()=>{const p=window.panel;p.tab='family';p.data.preferences.family_enabled=true;p.render()});
   await page.locator('[data-household-plan=family]').click();await click(t('Schule und Betreuung','School and childcare'));
   await modal.getByText('Sam',{exact:false}).first().waitFor();
   await shot('family-circles');
   await click(t('Als gelesen bestätigen','Confirm read'));
   await click(t('Dokumente','Documents'));
   await modal.locator('summary').first().click();
   await modal.locator('input[type=text]').first().fill('Plan');
   await modal.locator('input[type=file]').setInputFiles({name:'original.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.6 test')});
   for(const input of await modal.locator('input[type=password]').all())await input.fill('fictional-passphrase-2026');
   await click(t('Verschlüsseln und speichern','Encrypt and save'));
   await page.waitForFunction(()=>window.planCalls.some(x=>x.op==='upload'));
   const upload=await page.evaluate(()=>planCalls.find(x=>x.op==='upload'));
   assert.equal(upload.document.cipher,'AES-256-GCM');
   assert.doesNotMatch(JSON.stringify(upload),/original\.pdf|fictional-passphrase|%PDF/);
   await click(t('Schließen','Close'));
   await page.setViewportSize({width:320,height:780});
   await page.evaluate(()=>{const p=window.panel;p.tab='dashboard';p.data={...p.data,tasks:[],shopping:[],circles_enabled:true,access:{role:'child',restricted:true,actions:[]}};p.render()});
   await page.locator('[data-household-plan=family]').click();
   await modal.locator('.hp-face').waitFor();
   assert.equal(await modal.getByText(t('Dokumente','Documents')).count(),0);
   await modal.getByRole('button',{name:t('Zähne putzen','Brush teeth')}).click();
   await modal.getByText('✓ '+t('Zähne putzen','Brush teeth'),{exact:true}).waitFor();
   assert.equal(await modal.evaluate(d=>d.scrollWidth<=d.clientWidth+1&&d.getBoundingClientRect().right<=innerWidth),true);
   await shot('child-clock');
   await page.evaluate(()=>panel.accessPurge({role:'blocked'}));
   assert.equal(await modal.count(),0);assert.deepEqual(errors,[]);
  }finally{await page.close()}
 });

 await test('durable offline shopping in the actual panel reloads and reconciles a conflict',async()=>{
  const page=await browser.newPage({viewport:{width:390,height:850}});
  page.setDefaultTimeout(4500);
  try{
   await openAI(page,'de','shopping');
   await page.evaluate(async()=>{
    const p=window.panel;
    p.data.access.actions=['shopping_add','shopping_toggle'];p._hass.connection={connected:false};
    p.data.shopping=[{id:'m',name:'Milch',quantity:'1 l',done:false}];
    await p.shoppingWrite('shopping_add',{...p.blankShopping(),name:'Brot'});
    await p.shoppingWrite('shopping_toggle',{id:'m',done:true});
   });
   assert.equal(await page.evaluate(()=>panel.platformClient.pendingCount()),2);
   await page.locator('.offline-queue').first().waitFor();
   await page.reload();await openAI(page,'de','shopping');
   await page.evaluate(()=>{
    const p=window.panel,old=p._hass.callWS;window.sends=[];
    p.data.access.actions=['shopping_add','shopping_toggle'];p._hass.connection={connected:false};
    p.data.shopping=[{id:'m',name:'Milch',quantity:'2 l',done:false}];
    p._hass.callWS=async m=>{
     if(m.type.endsWith('/change')){
      sends.push(m.payload);
      if(m.payload.action==='shopping_toggle')throw {code:'conflict'};
      return {};
     }
     if(m.type.endsWith('/get'))return {...p.data,shopping:[{id:'b',name:'Brot',done:false},{id:'m',name:'Milch',quantity:'2 l',done:false}]};
     return old(m);
    };
    p.platformClient.start();p.render();
   });
   assert.equal(await page.evaluate(()=>panel.data.shopping.find(x=>x.id==='m').done),false);
   assert.equal(await page.evaluate(()=>panel.data.shopping.filter(x=>x.name==='Brot').length),1);
   await page.evaluate(async()=>{panel.hass.connection.connected=true;await panel.platformClient.drain()});
   assert.equal(await page.evaluate(()=>sends.length),2);
   await page.locator('[data-outbox-dismiss]').click();
   assert.equal(await page.evaluate(()=>panel.platformClient.rejectedCount()),0);
   assert.equal(await page.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('alltagshub:shopping:v1:')).length),0);
  }finally{await page.close()}
 });

}finally{for(const lang of ['de','en'])for(const width of [320,390,768,1440])await test(lang+' private demo responsive '+width,async()=>{const page=await browser.newPage({viewport:{width,height:844},colorScheme:width<600?'dark':'light'});try{await open(page,lang,width<600);await page.evaluate(()=>window.panel.startDemo());await demoRoute(page,'family');assert.ok(await page.getByText('Mila',{exact:false}).first().isVisible());await page.locator('[data-action="demo-private-diaper"]').click();await noOverflow(page);await demoRoute(page,'finance');await page.locator('[data-action="demo-private-expense"]').click();await noOverflow(page);assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/private')).length),0)}finally{await page.close()}});
for(const lang of ['de','en'])await test(lang+' managed kiosk registration, approval, lock and responsive access',async()=>{const page=await browser.newPage({viewport:{width:320,height:844},colorScheme:'dark'});try{await open(page,lang,true);await page.evaluate(async()=>{const p=window.panel;p._hass.user={id:'kiosk',is_admin:false};p.data=null;p.dashboardLoaded=false;window.approved=false;window.sessionValid=false;window.reg=false;const access={role:'kiosk',managed:true,restricted:true,others:false,person_id:'',actions:['shopping_add','shopping_toggle']};let shopping=[{id:'s',name:'Milk',quantity:'1',done:false}];p._hass.callWS=async v=>{window.calls.push(v);const a=v.payload?.action;if(v.type.endsWith('/access')){if(a==='status')return {...access,session_valid:window.sessionValid,has_password:true};if(a==='register'){window.reg=true;return {id:'device',credential:'x'.repeat(43),status:'pending'}}if(a==='device_status')return {status:window.approved?'approved':'pending'};if(a==='open'){if(!window.approved||v.payload.password!=='test-password')throw {code:'unauthorized'};window.sessionValid=true;return {session:'s'.repeat(43)}}if(a==='lock'){window.sessionValid=false;return {locked:true}}if(a==='touch')return {session_valid:window.sessionValid}}if(!window.sessionValid||!v.session)throw {code:'session_required',message:'Personal session required'};if(v.type.endsWith('/change')&&a==='shopping_toggle')shopping=shopping.map(x=>({...x,done:!x.done}));return {version:'0.9.3',today:'2026-12-01',access,revision:1,preferences:{shopping_enabled:true},tasks:[{id:'t',name:'Shared chore',date:'2026-12-01',done:false}],shopping}};await p.load()});await page.locator('[data-access-name]').fill('Kitchen tablet');await page.locator('[data-action="access-register"]').click();await page.waitForFunction(()=>window.panel.accessDeviceState==='pending'&&!window.panel.accessWorking);await page.evaluate(()=>window.approved=true);await page.locator('[data-action="access-check"]').click();await page.locator('[data-access-password]').fill('test-password');await page.locator('[data-action="access-open"]').click();await page.waitForFunction(()=>window.panel.data?.access?.role==='kiosk'&&!window.panel.accessWorking);assert.ok(await page.getByText('Shared chore').isVisible());assert.equal(await page.locator('[data-action="finance"]').count(),0);await noOverflow(page);await page.setViewportSize({width:1024,height:768});await noOverflow(page);await page.locator('[data-action="access-shop-toggle"]').click();await page.waitForFunction(()=>window.panel.data.shopping[0].done);await page.locator('[data-action="access-lock"]').click();await page.locator('[data-access-password]').waitFor();assert.equal(await page.getByText('Shared chore').count(),0);assert.equal(await page.evaluate(()=>window.panel.accessSession),'')}finally{await page.close()}});
for(const lang of ['de','en'])await test(lang+' kitchen lists, custom categories and product editor on mobile',async()=>{const page=await browser.newPage({viewport:{width:320,height:844},isMobile:true,hasTouch:true,colorScheme:'dark'});try{await open(page,lang,true);await route(page,'shopping');await page.evaluate(()=>{const p=window.panel;p.data.shopping_lists=[{id:'store',name:'Local store',order:p.shoppingCategories().map(x=>x[0])}];p.data.shopping.push({id:'b',name:'Store bread',category:'bakery',custom_category:'Breakfast section',list_id:'store',done:false});p.data.shopping_products=[];p.render()});await page.locator('[data-kitchen-list]').selectOption('store');assert.ok(await page.getByText('Store bread',{exact:true}).isVisible());assert.equal(await page.getByText('Milk',{exact:true}).count(),0);await page.locator('[data-shopping-management="products"]>summary').click();await page.locator('[data-action="kitchen-product-new"]').click();await page.locator('[data-kitchen-product="name"]').fill('New product');await page.locator('[data-kitchen-product="barcode"]').fill('3017620422003');await noOverflow(page);assert.equal(await page.evaluate(()=>window.panel.kitchenProductDraft.barcode),'3017620422003');await page.locator('[data-action="kitchen-product-cancel"]').click();await page.evaluate(()=>{const p=window.panel;p.data.shopping_products=[{id:'priced',name:'Price fixture',quantity:'1 l',category:'drinks',favorite:true,price_cents:139,price_history:[{date:'2026-12-01',price_cents:125,quantity:'1 l',list_name:'Fixture store'}]}];p.shoppingManagementProducts=true;p.render()});await page.locator('[data-action="kitchen-product-edit"]').click();await page.locator('[data-product-price-history]').getByText(/1 l · Fixture store$/).waitFor({state:'visible'});await noOverflow(page);await page.locator('[data-action="kitchen-product-cancel"]').click();await noOverflow(page);await route(page,'pantry');assert.equal(await page.locator('[data-pantry-field="auto_restock"]').count(),1);await page.evaluate(()=>{const p=window.panel;p.data.pantry=[{id:'lot1',name:'Fixture rice',unit:'kg',category:'pantry',quantity:0.5,minimum:1,stock_quantity:1.2}];p.render()});assert.ok(await page.locator('[data-pantry-total]').isVisible());assert.equal(await page.locator('[data-action="pantry-restock"][data-id="lot1"]').count(),0);await page.evaluate(()=>{const p=window.panel;p.data.pantry.push({id:'frozen-lot',name:'Frozen fixture peas',unit:'g',category:'frozen',quantity:250,minimum:0,storage:'freezer',frozen_on:'2026-12-01'});p.render()});await page.locator('[data-pantry-filter]').selectOption('freezer');assert.ok(await page.getByText('Frozen fixture peas',{exact:true}).isVisible());assert.equal(await page.getByText('Fixture rice',{exact:true}).count(),0);await noOverflow(page);if(process.env.ALLTAGSHUB_CAPTURE==='1'){await phonePicture(page,lang);await page.screenshot({path:new URL('../assets/screenshots/'+lang+'-pantry-freezer.png',import.meta.url).pathname,animations:'disabled'})}

}finally{await page.close()}});

 await test('device presentation via the actual host, local storage and restricted view',async()=>{const page=await browser.newPage({viewport:{width:768,height:900}});try{await page.goto(url);await page.evaluate(async ({fixture})=>{await import('/panel.js');const h=document.createElement('haushalt-planer-panel-v049');h.hass={user:{id:'device-test',is_admin:true},locale:{language:'en'},themes:{darkMode:false},states:{},services:{notify:{}},config:{time_zone:'Europe/Berlin'},callWS:async v=>{if(v.type.endsWith('/get'))return {...fixture,access:{role:'admin',restricted:false,managed:false,others:true,person_id:'',actions:['configure','toggle','actual','move','reassign','swap','skip']}};if(v.type.endsWith('/dashboard'))return {start:'dashboard',order:[],visible:[],person:''};throw Error('Unexpected mocked request '+v.type)}};document.getElementById('mount').append(h);window.host=h},{fixture});await page.waitForFunction(()=>window.host.innerPanel?.data&&!window.host.innerPanel.busy);await page.evaluate(()=>{window.panel=window.host.innerPanel});await page.locator('.header-more summary').click();await page.locator('[data-device-settings]').click();await page.locator('[data-device="mode"]').selectOption('tablet');await page.locator('[data-device="theme"]').selectOption('dark');assert.equal(await page.locator('haushalt-panel-en-v049').getAttribute('data-device-mode'),'tablet');assert.equal(await page.locator('haushalt-panel-en-v049').getAttribute('data-theme'),'dark');assert.ok(await page.locator('.device-tools').count()>0);await page.locator('[data-color-choice="sand"]').click();assert.equal(await page.locator('haushalt-panel-en-v049').getAttribute('data-device-accent'),'sand');await page.locator('.device-settings').getByRole('button',{name:'Close',exact:true}).click();await page.evaluate(()=>{window.panel=window.host.innerPanel});await route(page,'edit-general');await page.locator('.local-appearance>summary').click();const info=await page.evaluate(()=>({tab:window.panel.tab,editTab:window.panel.editTab,draft:!!window.panel.draft,settings:!!window.panel.shadowRoot.querySelector('[data-settings-group="modules"]'),appearance:!!window.panel.shadowRoot.querySelector('[data-appearance]')}));assert.equal(info.settings,true,JSON.stringify(info));assert.equal(info.appearance,true,JSON.stringify(info));await page.locator('[data-color-choice="clay"]').click();assert.equal(await page.locator('haushalt-panel-en-v049').getAttribute('data-device-accent'),'clay');assert.equal(await page.locator('[data-color-choice="clay"]').getAttribute('aria-pressed'),'true');assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('alltagshub:device:v1:device-test')).accent),'clay');assert.equal(await page.evaluate(()=>window.panel.settingsDirty()),false);await page.locator('[data-theme-choice="light"]').click();assert.equal(await page.locator('haushalt-panel-en-v049').getAttribute('data-theme'),'light');for(const mode of ['light','dark']){await page.locator('[data-theme-choice="'+mode+'"]').click();const colors=[];for(const theme of ['linen','green','mist','blue','purple','sand','clay','graphite','christmas','newyear','winter','easter','summer','autumn','halloween']){await page.locator('[data-color-choice="'+theme+'"]').click();if(['christmas','newyear','winter','easter','summer','autumn','halloween'].includes(theme)){assert.equal(await page.locator('[aria-pressed="true"][data-color-choice="'+theme+'"] .appearance-motif').count(),1);assert.ok(await page.locator('[aria-pressed="true"][data-color-choice="'+theme+'"] .appearance-active').isVisible());colors.push(theme);continue}const result=await page.evaluate(()=>{const p=window.panel,logo=p.shadowRoot.querySelector('.theme-logo'),preview=p.shadowRoot.querySelector('[aria-pressed="true"][data-color-choice] .appearance-logo');return {bg:getComputedStyle(logo.querySelector('.logo-bg')).fill,fg:getComputedStyle(logo.querySelector('.logo-outline')).stroke,previewBg:getComputedStyle(preview.firstElementChild).fill,previewFg:getComputedStyle(preview.querySelector('path')).stroke}});assert.equal(result.bg,result.previewBg);assert.equal(result.fg,result.previewFg);assert.notEqual(result.bg,result.fg);colors.push(result.bg)}assert.equal(new Set(colors).size,15)}await page.evaluate(()=>{const p=window.host.innerPanel;p.accessPurge({role:'blocked'});});assert.equal(await page.locator('[data-device-settings]').count(),0);assert.equal(await page.locator('.device-settings').count(),0)}finally{await page.close()}});

 for(const lang of ['de','en'])await test(lang+' regional holidays opt-in and household insight dashboard',async()=>{
  const page=await browser.newPage({viewport:{width:390,height:900}});
  try{
   await openAI(page,lang,'week');
   await page.evaluate(async lang=>{
    const p=window.panel,{installCalendarUI}=await import('/calendar-ui.js'),{installExperienceUI}=await import('/experience-ui.js');
    installCalendarUI(p.constructor,lang);installExperienceUI(p.constructor,lang);
    const original=p.request.bind(p);p.request=async(t,v)=>{if(t==='calendar_read'&&v.mode==='regional_holidays'){window.calls.push({type:'calendar_read',payload:v});return {week:v.week,region:v.region,kind:v.kind,events:[{start:p.data.week,end:'2026-11-30',summary:'Fixture regional holiday',kind:v.kind==='school'?'break':'holiday'}]}}return original(t,v)};
    p.data.insights={household:{months:[{month:'2026-11',planned:60,done:1,open:1,recorded:1,actual:40,matched_planned:50}],people:[{id:'p',name:'Alex',planned:60,done:1,actual:40,recorded:1}]},personal:null,kitchen:{shopping:[{category:'produce',open:2,checked:1}],pantry:{expiry_risk:0,monthly_flows:[{unit:'g',consumed:100,discarded:20}],expiry_items:[]}}};p.render()
   },lang);
   assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.payload?.mode==='regional_holidays').length),0);
   assert.equal(await page.locator('.regional-holidays').count(),0);
   await page.evaluate(()=>{Object.assign(window.panel.data.preferences,{holiday_region:'DE-NW',holiday_school:true,holiday_public:false});window.panel.render()});
   await page.locator('.regional-holiday-row').first().waitFor();
   assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.payload?.mode==='regional_holidays').length),1);
   assert.equal(await page.locator('.calendar-date.has-break').count()>=1,true);
   const payload=await page.evaluate(()=>window.calls.find(v=>v.payload?.mode==='regional_holidays').payload);
   assert.deepEqual(Object.keys(payload).sort(),['consent','kind','mode','region','week']);
   assert.equal(payload.region,'DE-NW');assert.equal(payload.consent,true);
   await noOverflow(page);await route(page,'stats');
   await page.locator('.household-insights').waitFor();
   await page.locator('.household-insights summary').click();await page.locator('[data-insight-config="dashboard"]').check();
   for(const width of [320,390,768,1280]){await page.setViewportSize({width,height:900});await noOverflow(page)}
   await route(page,'dashboard');await page.locator('.insights-dashboard').waitFor();
   await page.evaluate(()=>window.panel.accessPurge({role:'blocked'}));assert.equal(await page.locator('.insights-dashboard,.regional-holidays').count(),0)
  }finally{await page.close()}
 });
 await test('multi calendar selection, read-only request and access downgrade',async()=>{const page=await browser.newPage({viewport:{width:768,height:900}});try{const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(url);await page.bringToFront();await page.evaluate(async ({fixture})=>{await import('/panel.js');const h=document.createElement('haushalt-planer-panel-v049');window.calendarCalls=[];h.hass={user:{id:'calendar-test',is_admin:true},locale:{language:'en'},themes:{darkMode:false},states:{'calendar.home':{entity_id:'calendar.home',state:'off',attributes:{friendly_name:'Home events'}},'calendar.work':{entity_id:'calendar.work',state:'off',attributes:{friendly_name:'Work events'}}},services:{notify:{}},config:{time_zone:'Europe/Berlin'},callWS:async v=>{if(v.type.endsWith('/get'))return {...fixture,access:{role:'admin',managed:false,restricted:false,actions:[]}};if(v.type.endsWith('/dashboard'))return {start:'dashboard',order:[],visible:[],person:''};if(v.type.endsWith('/calendar_read')){window.calendarCalls.push(v);return {events:[{calendar:'calendar.home',start:'2026-11-25',end:'2026-11-26',summary:'<Home event>'},{calendar:'calendar.work',start:'2026-11-26T08:00:00+01:00',end:'2026-11-26T09:00:00+01:00',summary:'Work event'},...Array.from({length:35},(_,i)=>({calendar:'calendar.work',start:'2026-11-27T08:00:00+01:00',end:'2026-11-27T09:00:00+01:00',summary:'Extra event '+i}))],failed:[]}};throw Error('Unexpected mocked request '+v.type)}};document.getElementById('mount').append(h);window.host=h},{fixture});await page.waitForFunction(()=>window.host.innerPanel?.data&&!window.host.innerPanel.busy);await page.evaluate(()=>{window.panel=window.host.innerPanel});await page.evaluate(()=>{window.panel=window.host.innerPanel});await route(page,'week');const info=await page.evaluate(()=>{const p=window.panel;p.render();return {tab:p.tab,role:p.data?.access?.role,restricted:p.data?.access?.restricted,hidden:document.hidden,user:p.hass?.user?.id,week:p.data?.calendar_week,wizard:p.wizard,accessGate:p.accessGate,accessAdmin:!!p.accessAdmin,accessPersonal:p.accessPersonal,platformPanel:p.platformPanel,render:p.render.toString().slice(0,350),main:!!p.shadowRoot.querySelector('main'),overlay:!!p.shadowRoot.querySelector('.calendar-quick-tools')}});assert.equal(info.overlay,true,JSON.stringify({info,errors}));assert.equal(await page.locator('.calendar-settings').count(),0);await openCalendarManagement(page);assert.equal(await page.locator('[data-calendar-auto]').count(),0);await page.locator('[data-native-calendar="calendar.home"]').check();assert.ok(await page.locator('[data-native-calendar="calendar.work"]').isVisible());await page.locator('[data-native-calendar="calendar.work"]').check();await closeCalendarManagement(page);await page.getByText('<Home event>',{exact:true}).waitFor();assert.equal(await page.getByText('Work event',{exact:true}).count(),1);assert.equal(await page.locator('.calendar-event').count(),30);await page.locator('[data-calendar-more]').click();assert.equal(await page.locator('.calendar-event').count(),37);
 const savedSelection=await page.evaluate(()=>localStorage.getItem('alltagshub:calendars:v1:'+window.panel.hass.user.id)),requestCount=await page.evaluate(()=>window.calendarCalls.length);
 await page.locator('.calendar-event-filter>summary').click();
 await page.locator('[data-calendar-filter-source]').selectOption('calendar.work');
 await page.locator('[data-calendar-filter-query]').fill('extra event 12');
 await page.locator('[data-calendar-filter-apply]').click();
 assert.equal(await page.locator('.calendar-event').count(),1);
 assert.equal(await page.getByText('Extra event 12',{exact:true}).count(),1);
 assert.equal(await page.getByText('<Home event>',{exact:true}).count(),0);
 assert.equal(await page.evaluate(()=>window.calendarCalls.length),requestCount);
 assert.equal(await page.evaluate(()=>localStorage.getItem('alltagshub:calendars:v1:'+window.panel.hass.user.id)),savedSelection);
 const cardsBefore=await page.locator('.week-grid [data-agenda-date]').count();
 await page.locator('[data-calendar-event-view="agenda"]').click();
 assert.equal(await page.locator('.calendar-event').count(),0);
 assert.equal(await page.locator('.calendar-event-list-row').count(),1);
 assert.equal(await page.getByText('Extra event 12',{exact:true}).count(),1);
 assert.equal(await page.locator('.week-grid [data-agenda-date]').count(),cardsBefore);
 if(!await page.locator('[data-calendar-filter-reset]').isVisible())await page.locator('.calendar-event-filter > summary').click();await page.locator('[data-calendar-filter-reset]').click();
 assert.equal(await page.locator('.calendar-event-list-row').count(),30);
 await page.locator('[data-calendar-list-more]').click();
 assert.equal(await page.locator('.calendar-event-list-row').count(),37);
 await openMoreViews(page);await page.locator('[data-calendar-event-view="sources"]').click();
 assert.deepEqual(await page.locator('.calendar-event-list-group h3').allTextContents(),['Home events','Work events']);
 assert.equal(await page.locator('.calendar-event-list-row').count(),30);
 assert.equal(await page.evaluate(()=>window.calendarCalls.length),requestCount);
 assert.equal(await page.evaluate(()=>localStorage.getItem('alltagshub:calendars:v1:'+window.panel.hass.user.id)),savedSelection);
 await page.locator('[data-calendar-plan-mode="week"]').click();
 await noOverflow(page);
 if(!await page.locator('[data-calendar-filter-reset]').isVisible())await page.locator('.calendar-event-filter > summary').click();await page.locator('[data-calendar-filter-reset]').click();
 await page.locator('[data-calendar-more]').click();
 assert.equal(await page.locator('.calendar-event').count(),37);
 await openCalendarManagement(page);
 await page.locator('[data-calendar-kind="calendar.home"]').selectOption('holiday');await closeCalendarManagement(page);
 if(!await page.locator('[data-calendar-filter-reset]').isVisible())await page.locator('.calendar-event-filter > summary').click();await page.locator('[data-calendar-filter-reset]').click();
 assert.equal(await page.locator('.calendar-special-days [data-kind="holiday"]').count(),1);
 assert.equal(await page.locator('.calendar-event').count(),30);
 assert.match(await page.locator('[data-calendar-more]').innerText(),/30\/36/);
 await page.locator('[data-calendar-more]').click();
 assert.equal(await page.locator('.calendar-event').count(),36);
 assert.equal(await page.locator('[data-calendar-more]').count(),0);
 await openCalendarManagement(page);await page.locator('[data-calendar-kind="calendar.home"]').selectOption('normal');await closeCalendarManagement(page);
 await page.locator('.calendar-event-filter>summary').click();await route(page,'dashboard');await route(page,'week');assert.equal(await page.locator('.calendar-event').count(),37);assert.equal(await page.locator('.calendar-settings').count(),0);await page.evaluate(()=>{const p=window.panel;p.hass={...p.hass,states:{'calendar.home':p.hass.states['calendar.home']}};p.render()});await page.waitForFunction(()=>window.calendarCalls.at(-1)?.payload.calendars.length===1);await page.getByText('<Home event>',{exact:true}).waitFor();assert.equal(await page.getByText('Work event',{exact:true}).count(),0);assert.equal(await page.locator('.calendar-event').count(),1);await openCalendarManagement(page);assert.equal(await page.locator('[data-native-calendar="calendar.work"]').count(),1);await closeCalendarManagement(page);assert.deepEqual(await page.evaluate(()=>window.calendarCalls[0].payload.calendars),['calendar.home','calendar.work']);assert.deepEqual(await page.evaluate(()=>window.calendarCalls.at(-1).payload.calendars),['calendar.home']);await page.evaluate(()=>window.host.innerPanel.accessPurge({role:'blocked'}));assert.equal(await page.getByText('<Home event>',{exact:true}).count(),0);assert.equal(await page.locator('.native-calendar-overlay').count(),0)}finally{await page.close()}});


 await test('inventory and notification centre with authorized snapshot and exact reminders',async()=>{const page=await browser.newPage({viewport:{width:390,height:844}});try{await page.goto(url);await page.evaluate(async ({fixture})=>{await import('/panel.js');const h=document.createElement('haushalt-planer-panel-v049');const data={...fixture,inventory:[],household_reminders:[],access:{role:'admin',managed:false,restricted:false,others:true,person_id:'',actions:['inventory_add','inventory_edit','inventory_delete','inventory_maintenance','reminder_add','reminder_edit','reminder_delete','reminder_done']}};window.orgCalls=[];h.hass={user:{id:'org-test',is_admin:true},locale:{language:'en'},themes:{darkMode:false},states:{},services:{notify:{}},config:{time_zone:'Europe/Berlin'},callWS:async v=>{if(v.type.endsWith('/get'))return structuredClone(data);if(v.type.endsWith('/dashboard'))return {start:'dashboard',order:[],visible:[],person:''};if(v.type.endsWith('/change')){const p=v.payload;window.orgCalls.push(p);if(p.action==='inventory_add')data.inventory.push({...p,id:'item',version:1,room_name:'Kitchen'});if(p.action==='reminder_add')data.household_reminders.push({...p,id:'reminder',version:1});data.revision++;return structuredClone(data)};throw Error('Unexpected mocked request '+v.type)}};document.getElementById('mount').append(h);window.host=h},{fixture});await page.waitForFunction(()=>window.host.innerPanel?.data&&!window.host.innerPanel.busy);await page.evaluate(()=>{window.panel=window.host.innerPanel});await page.evaluate(()=>window.panel=window.host.innerPanel);await route(page,'inventory');const search=page.locator('.org-inventory-search input');assert.equal(await search.count(),0,'an empty inventory shows no search');assert.ok(await page.locator('.org-inventory-empty').isVisible());assert.ok(await page.locator('.org-inventory-empty').evaluate(e=>e.getBoundingClientRect().top-e.closest('.organization-view').querySelector('.pageintro').getBoundingClientRect().bottom>=12));assert.equal(await page.getByRole('button',{name:'+ Item',exact:true}).count(),0,'an empty inventory offers its first step once');assert.equal(await page.locator('[data-household-tools="maintenance"]').isVisible(),false,'rare tools wait in the menu of the page');await page.locator('.page-more>summary').click();assert.equal(await page.locator('.page-more [data-household-tools="maintenance"]').isVisible(),true);await page.keyboard.press('Escape');await noOverflow(page);await page.locator('.org-inventory-empty button').first().click();await page.locator('[data-org-field="name"]').fill('Coffee machine');await page.locator('[data-org-field="room_id"]').selectOption('r');await page.getByRole('button',{name:'Save',exact:true}).click();await page.getByRole('heading',{name:'Coffee machine'}).waitFor();assert.ok(await search.evaluate(e=>Math.abs(e.getBoundingClientRect().width-(e.parentElement.clientWidth-24))<3));await search.fill('missing');await page.getByRole('button',{name:'Clear search',exact:true}).click();assert.equal(await search.inputValue(),'');await page.getByRole('heading',{name:'Coffee machine'}).waitFor();await route(page,'notifications');await page.getByRole('button',{name:'+ Reminder',exact:true}).click();await page.locator('[data-org-field="title"]').fill('Pickup');await page.locator('[data-org-field="time"]').fill('08:30');await page.locator('[data-org-field="repeat"]').selectOption('weekly');await page.getByRole('button',{name:'Save',exact:true}).click();await page.getByText('Pickup',{exact:true}).waitFor();assert.equal(await page.evaluate(()=>window.orgCalls.at(-1).time),'08:30');assert.equal(await page.evaluate(()=>window.orgCalls.at(-1).repeat),'weekly');await page.locator('[data-notification-kind]').selectOption('reminder');assert.ok(await page.getByText('Pickup',{exact:true}).isVisible());for(const width of [320,390,768,1280]){await page.setViewportSize({width,height:844});await noOverflow(page)}await page.evaluate(()=>window.panel.accessPurge({role:'blocked'}));assert.equal(await page.locator('.organization-view').count(),0)}finally{await page.close()}});


 await test('private finance templates and annual overview use only scoped finance writes',async()=>{const page=await browser.newPage({viewport:{width:768,height:900}});try{await page.goto(url);await page.evaluate(async ({fixture})=>{await import('/panel.js');const h=document.createElement('haushalt-planer-panel-v049');const book={id:'a'.repeat(32),name:'Finance book',owner:'fin-test',can_manage:true,revision:0,month:'2026-11',rows:[],total:0,page:0,page_size:40,history:[],categories:[],totals:{booked:{income:0,expense:0,balance:0},planned:{income:0,expense:0,balance:0}},budgets:[],contracts:[],goals:[],templates:[],annual:{year:2026,months:[],booked_income:0,booked_expense:0,planned_income:0,planned_expense:0}};const data={...fixture,preferences:{...fixture.preferences,finance_enabled:true},access:{role:'admin',managed:false,restricted:false,others:true,person_id:'',actions:[]}};window.finCalls=[];h.hass={user:{id:'fin-test',is_admin:true},locale:{language:'en'},themes:{darkMode:false},states:{},services:{notify:{}},config:{time_zone:'Europe/Berlin'},callWS:async v=>{if(v.type.endsWith('/get'))return structuredClone(data);if(v.type.endsWith('/dashboard'))return {start:'dashboard',order:[],visible:[],person:''};if(v.type.endsWith('/private')){const p=v.payload;if(p.action==='list')return [{id:book.id,name:book.name,revision:book.revision,can_manage:true}];if(p.action==='detail')return structuredClone(book);window.finCalls.push(p);if(p.area==='template'&&p.action==='add'){book.templates.push({...p});book.revision++;return {id:book.id,changed:true}}};throw Error('Unexpected mocked request '+v.type)}};document.getElementById('mount').append(h);window.host=h},{fixture});await page.waitForFunction(()=>window.host.innerPanel?.data&&!window.host.innerPanel.busy);await page.evaluate(()=>{window.panel=window.host.innerPanel});await page.evaluate(()=>window.panel=window.host.innerPanel);await route(page,'finance');await page.getByRole('heading',{name:'Annual overview · 2026'}).waitFor();await page.locator('[data-action="private-fin-new"]').click();await page.locator('[data-private-field="title"]').fill('Internet');await page.locator('[data-private-field="amount"]').fill('29.99');await page.locator('[data-private-field="category"]').fill('Utilities');await page.locator('[data-private-field="frequency"]').selectOption('monthly');await page.locator('[data-private-field="automatic"]').selectOption('yes');await page.locator('[data-action="private-save"]').click();await page.getByText('Internet',{exact:true}).waitFor();const payload=await page.evaluate(()=>window.finCalls[0]);assert.equal(payload.module,'finance');assert.equal(payload.amount,2999);assert.equal(payload.automatic,true);assert.equal(payload.area,'template');await page.evaluate(()=>window.panel.accessPurge({role:'blocked'}));assert.equal(await page.getByText('Internet',{exact:true}).count(),0)}finally{await page.close()}});


 for(const lang of ['de','en'])for(const width of [320,375,390,430])await test(lang+' grouped phone sheet fits short viewport '+width,async()=>{const page=await browser.newPage({viewport:{width,height:520},isMobile:true,hasTouch:true,colorScheme:width===320?'dark':'light'});try{await openAI(page,lang);await page.evaluate(async lang=>{const {installMobileUI}=await import('/mobile-ui.js');const p=window.panel;installMobileUI(p.constructor,lang);p.data.preferences={...p.data.preferences,family_enabled:true,finance_enabled:true,challenges_enabled:true,rewards_enabled:true};p.render()},lang);await page.locator('[data-mobile-more]').click();const sheet=page.locator('.mobile-more-panel');assert.equal(await sheet.getAttribute('aria-modal'),'true');assert.equal(await sheet.locator('button[data-mobile-area]:not([aria-current]) .mobile-more-chevron').count(),0);assert.ok(await page.locator('[data-mobile-more]').evaluate(el=>getComputedStyle(el,'::after').display==='none'));assert.equal(await page.locator('main#mount main').evaluate(el=>el.inert),true);assert.ok(await sheet.locator('.mobile-more-group').count()>=3);const semanticIcons=await page.evaluate(async()=>{const {navIconPath,NAV_ICON_PATHS}=await import('/design-system.js');return [...window.panel.shadowRoot.querySelectorAll('[data-mobile-area],[data-mobile-nav]')].map(b=>({key:b.dataset.mobileArea||b.dataset.mobileNav,path:b.querySelector('svg path')?.getAttribute('d'),expected:navIconPath(b.dataset.mobileArea||b.dataset.mobileNav),fallback:NAV_ICON_PATHS.fallback}))});assert.ok(semanticIcons.every(x=>x.path===x.expected&&x.path!==x.fallback),JSON.stringify(semanticIcons));const bounds=await sheet.evaluate(el=>{const h=el.querySelector('.mobile-more-head').getBoundingClientRect(),b=el.getBoundingClientRect(),scroll=el.querySelector('.mobile-more-scroll');return {top:b.top,bottom:b.bottom,headTop:h.top,headBottom:h.bottom,inner:innerHeight,overflow:scroll.scrollWidth-scroll.clientWidth,scrollable:scroll.scrollHeight>scroll.clientHeight}});assert.ok(bounds.top>=0&&bounds.bottom<=bounds.inner&&bounds.headTop>=bounds.top&&bounds.headBottom<=bounds.bottom&&bounds.overflow<=1&&bounds.scrollable,JSON.stringify(bounds));await sheet.locator('[data-mobile-area="edit-general"]').scrollIntoViewIfNeeded();assert.ok(await sheet.locator('[data-mobile-close]').isVisible());assert.ok(await sheet.locator('[data-mobile-area="edit-general"]').evaluate(el=>el.getBoundingClientRect().height>=44));await sheet.locator('[data-mobile-area="edit-general"]').focus();await page.evaluate(()=>window.panel.render());assert.equal(await page.evaluate(()=>window.panel.shadowRoot.activeElement?.dataset.mobileArea),'edit-general');await page.keyboard.press('Escape');assert.equal(await sheet.count(),0);assert.equal(await page.locator('main#mount main').evaluate(el=>el.inert),false);await page.locator('[data-mobile-more]').click();await sheet.locator('[data-mobile-close]').click();assert.equal(await sheet.count(),0);await page.locator('[data-mobile-more]').click();await sheet.locator('[data-mobile-area="recipes"]').click();assert.equal(await sheet.count(),0);await noOverflow(page)}finally{await page.close()}});
 await test('phone dock switches routes, hides disabled modules and keeps account-scoped preferences',async()=>{const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});try{await page.goto(url);await page.evaluate(async ({fixture})=>{await import('/panel.js');const h=document.createElement('haushalt-planer-panel-v049');localStorage.setItem('alltagshub:mobile:v1:phone-test',JSON.stringify({mobile:true,mobileTabs:['dashboard','my-tasks','shopping','week'],awake:false}));h.hass={user:{id:'phone-test',is_admin:true},locale:{language:'en'},themes:{darkMode:false},states:{},services:{notify:{}},config:{time_zone:'Europe/Berlin'},callWS:async v=>{if(v.type.endsWith('/get'))return {...fixture,preferences:{...fixture.preferences,shopping_enabled:false},access:{role:'admin',managed:false,restricted:false,others:true,person_id:'',actions:[]}};if(v.type.endsWith('/dashboard'))return {start:'dashboard',order:[],visible:[],person:''};throw Error('Unexpected mocked request '+v.type)}};document.getElementById('mount').append(h);window.host=h},{fixture});await page.waitForFunction(()=>window.host.innerPanel?.data&&!window.host.innerPanel.busy);await page.evaluate(()=>{window.panel=window.host.innerPanel});await page.evaluate(()=>window.panel=window.host.innerPanel);await page.locator('.mobile-dock').waitFor();assert.equal(await page.locator('nav.group-nav').isVisible(),false);assert.equal(await page.locator('[data-mobile-nav="shopping"]').count(),0);await page.locator('[data-mobile-nav="my-tasks"]').click();assert.equal(await page.evaluate(()=>window.panel.tab),'my-tasks');assert.equal(await page.locator('[data-mobile-nav="my-tasks"]').getAttribute('aria-current'),'page');await page.locator('[data-mobile-more]').click();await page.locator('[data-mobile-area="inventory"]').click();assert.equal(await page.evaluate(()=>window.panel.tab),'inventory');assert.equal(await page.locator('.mobile-more-panel').count(),0);await page.locator('[data-mobile-more]').click();await page.locator('[data-mobile-area="inventory"]').click();assert.equal(await page.locator('.mobile-more-panel').count(),0);await noOverflow(page);await page.locator('.header-more summary').click();await page.locator('[data-device-settings]').click();await page.locator('.device-settings').waitFor({timeout:5000});assert.equal(await page.locator('.organization-view').count(),1);await page.locator('[data-experience-settings="phone"]>summary').click();await page.locator('[data-mobile-slot="2"]').selectOption('recipes');assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('alltagshub:mobile:v1:phone-test')).mobileTabs.includes('shopping')),false);await page.locator('.mobile-options').getByText('Show bottom navigation on phones',{exact:true}).click();assert.equal(await page.locator('.mobile-dock').count(),0);assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('alltagshub:mobile:v1:phone-test')).mobile),false);await page.locator('.device-settings').getByRole('button',{name:'Close',exact:true}).click();await route(page,'notifications');await page.locator('.header-more summary').click();await page.locator('[data-device-settings]').click();assert.equal(await page.locator('.mobile-options').count(),1);await page.evaluate(()=>window.panel.accessPurge({role:'blocked'}));assert.equal(await page.locator('.mobile-dock').count(),0);assert.equal(await page.locator('.mobile-options').count(),0)}finally{await page.close()}});


 for(const lang of ['de','en'])await test(lang+' compact recipe list aligns search and supports independent row and favourite actions',async()=>{const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,colorScheme:'light'});try{await open(page,lang,false);await route(page,'recipes');await page.evaluate(()=>{const p=window.panel;const r={...p.recipeBlank(),id:'pasta',title:'15-Minuten Spinat-Pilz-Pasta, so schnell & so lecker',yield:'2',images:['data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACklEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=']};const other={...p.recipeBlank(),id:'second',title:'Soup',categories:['Soup']};p.recipeItems=[r,other];p.recipeTotal=2;p.recipePage=0;p.recipeOpen=async id=>{window.openedRecipe=id};p.recipeWrite=async(action,payload)=>{window.favouriteAction={action,payload}};p.render()});for(const width of [320,390,768,1280]){await page.setViewportSize({width,height:844});await noOverflow(page);const geometry=await page.locator('.recipe-filterbar').evaluate(el=>{const a=el.querySelector('.recipe-search-field svg').getBoundingClientRect(),b=el.querySelector('input[type=search]').getBoundingClientRect(),f=el.querySelector('.recipe-favorite-filter>span').getBoundingClientRect();return {aligned:Math.abs(a.y+a.height/2-b.y-b.height/2)<2,sideBySide:a.right<b.left&&b.right<=f.left,height:el.getBoundingClientRect().height}});assert.ok(geometry.aligned&&geometry.sideBySide&&geometry.height<=50,JSON.stringify(geometry));const row=page.locator('.recipe-row').first();assert.equal(await row.locator('button').count(),2);assert.ok(await row.evaluate(el=>{const a=el.querySelector('.recipe-open-row').getBoundingClientRect(),b=el.querySelector('.recipe-row-favorite').getBoundingClientRect();return a.right<=b.left&&b.height>=44&&el.getBoundingClientRect().height<150}));}await page.locator('.recipe-row-favorite').first().click();assert.equal(await page.evaluate(()=>window.favouriteAction.payload.id),'pasta');assert.equal(await page.evaluate(()=>window.openedRecipe),undefined);await page.locator('.recipe-open-row').first().click();assert.equal(await page.evaluate(()=>window.openedRecipe),'pasta');assert.ok(await page.locator('.recipe-row').nth(1).locator('.recipe-thumb svg').isVisible());}finally{await page.close()}});


 for(const lang of ['de','en'])await test(lang+' list-first shopping, compact optional controls and aligned mobile menus',async()=>{const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});try{await open(page,lang,false);await route(page,'shopping');const row=page.locator('.shopping-row').first();assert.ok(await row.isVisible());assert.equal(await page.locator('.shopping-extra').getAttribute('open'),null);assert.equal(await page.locator('[data-shopping-management="lists"]').getAttribute('open'),null);assert.equal(await page.locator('[data-shopping-management="products"]').getAttribute('open'),null);assert.ok(await page.evaluate(()=>{const s=window.panel.shadowRoot;return !!(s.querySelector('.shopping-row').compareDocumentPosition(s.querySelector('.shopping-management'))&Node.DOCUMENT_POSITION_FOLLOWING)}));await page.locator('.shopping-extra>summary').click();assert.ok(await page.locator('[data-shopping-field="quantity"]').isVisible());await page.locator('.shopping-extra>summary').click();for(const width of [320,390,430]){await page.setViewportSize({width,height:844});for(const group of await page.locator('nav.group-nav .nav-group').all()){await group.locator('summary').click();const g=await group.locator('.nav-dropdown').evaluate(el=>{const a=el.getBoundingClientRect(),b=el.closest('nav').getBoundingClientRect();return {left:Math.abs(a.left-b.left),right:Math.abs(a.right-b.right),width:a.width}});assert.ok(g.left<=3&&g.right<=3&&g.width>250,JSON.stringify(g));await group.locator('summary').click()}await noOverflow(page)}}finally{await page.close()}});


 for(const lang of ['de','en'])await test(lang+' single task workspace keeps 99 existing tasks and paginates catalog',async()=>{
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
  try{
   await open(page,lang,false);
   await page.evaluate(()=>{const p=window.panel;p.data.tasks=Array.from({length:99},(_,i)=>({id:'task-'+i,name:'Sample task '+String(i).padStart(2,'0'),description:i===28?'Abholtermin: 2027-06-12':'',planned:false,priority:'normal',checklist:[]}));p.data.revision=7;const send=p._hass.callWS;p._hass.callWS=async v=>{if(v.type.endsWith('/change')&&v.payload?.action==='configure'){window.calls.push(v);return structuredClone({...p.data,tasks:v.payload.tasks,revision:8})}return send(v)};p.render()});
   await route(page,'catalog');
   const results=page.locator('[data-catalog-results]');assert.equal(await results.locator('.catalog-row').count(),25);
   await results.locator('[data-action="catalog-page"][data-id="1"]').click();assert.equal(await results.locator('.catalog-row').count(),25);
   assert.ok(await results.getByText(/Abholtermin: 12(\. Juni| Jun) 2027/).isVisible());
   await results.locator('[data-action="task-edit-single"][data-id="task-28"]').click();
   assert.equal(await page.evaluate(()=>window.panel.tab),'my-tasks');assert.equal(await page.locator('.task-library-card').count(),1);
   assert.equal(await page.locator('[data-field="name"][data-kind="tasks"]').inputValue(),'Sample task 28');
   await page.locator('.task-editor-actions [data-action="task-cancel-single"]').click();
   assert.equal(await page.evaluate(()=>window.panel.tab),'catalog');
   await page.locator('[data-action="new-task"]').click();
   assert.equal(await page.locator('.task-library-card').count(),1);assert.equal(await page.locator('.settings-tabs,.catalog-row').count(),0);
   const name=page.locator('.single-task-editor [data-kind="tasks"][data-field="name"]');await name.fill('New single task');
   for(const width of [320,390,768,1280]){await page.setViewportSize({width,height:900});await noOverflow(page)}
   await page.locator('.single-task-editor [data-action="save"]').click();
   await page.waitForFunction(()=>window.calls.some(v=>v.type.endsWith('/change')));
   const payload=await page.evaluate(()=>window.calls.find(v=>v.type.endsWith('/change')).payload);
   assert.equal(payload.action,'configure');assert.equal(payload.revision,7);assert.equal(payload.tasks.length,100);
   assert.deepEqual(payload.tasks.slice(0,99).map(t=>t.id),Array.from({length:99},(_,i)=>'task-'+i));assert.equal(payload.tasks[99].name,'New single task');
   assert.equal(payload.tasks[28].description,'Abholtermin: 2027-06-12');
   await page.waitForFunction(()=>window.panel.tab==='catalog');
   assert.equal(await page.locator('.catalog-row').getByText('New single task',{exact:true}).count(),1);
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])await test(lang+' task editor uses full available width',async()=>{const page=await browser.newPage({viewport:{width:1280,height:844}});try{await open(page,lang,false);await page.evaluate(()=>window.panel.openSettings('edit-tasks'));const card=page.locator('.task-library-card').first();await card.waitFor();for(const width of [320,390,768,1280]){await page.setViewportSize({width,height:844});const result=await card.evaluate(e=>{const name=e.querySelector('[data-field="name"]'),label=name.closest('label'),del=e.querySelector('[data-action="delete-task"]'),style=getComputedStyle(e),inner=e.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight);return {name:name.getBoundingClientRect().width,inner,deleteInHeading:!!del.closest('.task-library-heading'),metadata:e.querySelector('.task-library-metadata').children.length}});assert.ok(result.name>=result.inner-4&&result.deleteInHeading&&result.metadata===3,JSON.stringify(result));await noOverflow(page)}}finally{await page.close()}});
 for(const lang of ['de','en'])await test(lang+' shopping toggle preserves long-list scroll',async()=>{const page=await browser.newPage({viewport:{width:390,height:700},hasTouch:true});try{await openAI(page,lang,'shopping');await page.evaluate(async lang=>{const p=window.panel,{installExperienceUI}=await import('/experience-ui.js');installExperienceUI(p.constructor,lang);p.data.shopping=Array.from({length:80},(_,i)=>({id:'scroll-'+i,name:'Item '+String(i).padStart(2,'0'),category:'produce',quantity:'1 kg',note:'',done:false,list_id:''}));const old=p.request.bind(p);p.request=async(t,v)=>{if(t==='change'&&v.action==='shopping_toggle'){const data=structuredClone(p.data);data.shopping.find(x=>x.id===v.id).done=v.done;return data}return old(t,v)};p.render()},lang);const row=page.locator('[data-shopping-toggle="scroll-40"]');await row.scrollIntoViewIfNeeded();await page.waitForTimeout(150);await row.scrollIntoViewIfNeeded();const before=await page.evaluate(()=>window.scrollY);assert.ok(before>300,'Expected a scrolled document');await row.check();await page.waitForFunction(()=>window.panel.data.shopping.find(x=>x.id==='scroll-40').done&&!window.panel.busy);const after=await page.evaluate(()=>window.scrollY);assert.ok(Math.abs(after-before)<100,JSON.stringify({before,after}));await noOverflow(page)}finally{await page.close()}});
 for(const lang of ['de','en'])await test(lang+' product flow: grouped shopping rows, quantities and actions',async()=>{const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});try{await openAI(page,lang,'shopping');await page.evaluate(async lang=>{const p=window.panel,{installExperienceUI}=await import('/experience-ui.js');installExperienceUI(p.constructor,lang);p.data.shopping=[{id:'a',name:'Onions',category:'produce',quantity:'1 kg',note:'',done:false,list_id:''},{id:'b',name:'Milk',category:'dairy',quantity:'5 l',note:'Sample note',done:false,list_id:''},{id:'c',name:'Rice',category:'pantry',quantity:'2 kg',note:'',done:true,list_id:''}];p.render()},lang);const stack=page.locator('.shopping-group-stack:not(.shopping-completed-stack)');assert.equal(await stack.locator('.shopping-category-group').count(),2);assert.equal(await stack.locator('.shopping-row').count(),2);assert.equal(await page.locator('.shopping-completed-stack .shopping-row').count(),1);assert.equal(await stack.locator('.shopping-item-quantity').last().textContent(),'5 l');assert.equal(await stack.locator('.shopping-item-note').textContent(),'Sample note');for(const width of [320,390,768,1280]){await page.setViewportSize({width,height:844});await noOverflow(page);const geometry=await stack.evaluate(el=>{const rows=[...el.querySelectorAll('.shopping-row')],first=rows[0],button=[...first.querySelectorAll('button')].find(b=>b.checkVisibility());return {border:getComputedStyle(el).borderLeftWidth,groupBorder:getComputedStyle(el.querySelector('section')).borderLeftWidth,buttonBorder:getComputedStyle(button).borderLeftWidth,buttonHeight:button.getBoundingClientRect().height,labelHeight:first.querySelector('label').getBoundingClientRect().height,overflow:el.scrollWidth-el.clientWidth}});assert.ok(geometry.border==='1px'&&geometry.groupBorder==='0px'&&geometry.buttonBorder==='0px'&&geometry.buttonHeight>=44&&geometry.labelHeight>=44&&geometry.overflow<=1,JSON.stringify(geometry))}await stack.locator('[data-action="shopping-edit"]').first().click();assert.equal(await page.locator('[data-shopping-field="name"]').inputValue(),'Onions');assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/change')).length),0)}finally{await page.close()}});
 for(const lang of ['de','en'])await test(lang+' product flow: local grocery autocomplete, categories and explicit save',async()=>{
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
  try{
   await openAI(page,lang,'shopping');await page.evaluate(async lang=>{
    const p=window.panel,{installExperienceUI}=await import('/experience-ui.js');installExperienceUI(p.constructor,lang);
    p.data.access.actions=['shopping_add','shopping_add_many'];
    p.data.shopping_products=[{id:'custom',name:'Fixture custom milk',category:'drinks',favorite:true}];
    const original=p.request.bind(p);p.request=async(t,v)=>{if(t==='change'&&v.action==='shopping_add'){window.calls.push({type:'haushalt_planer/change',payload:v});return structuredClone(p.data)}return original(t,v)};p.render();
   },lang);
   const name=page.locator('[data-shopping-field="name"]'),suggestions=page.locator('.grocery-autocomplete');
   for(const width of [320,390,1280]){await page.setViewportSize({width,height:844});for(const dark of [false,true]){await page.emulateMedia({colorScheme:dark?'dark':'light'});await name.fill(lang==='de'?'Milch':'milk');await suggestions.waitFor();const geometry=await suggestions.evaluate(el=>{const rows=[...el.querySelectorAll('button.grocery-option')],style=getComputedStyle(rows[0]),outer=getComputedStyle(el),b=el.getBoundingClientRect();return {count:rows.length,border:style.borderLeftWidth,radius:style.borderRadius,rowHeight:rows[0].getBoundingClientRect().height,outerBorder:outer.borderLeftWidth,maxHeight:b.height,overflow:el.scrollWidth-el.clientWidth}});assert.ok(geometry.count>1&&geometry.border==='0px'&&geometry.radius==='0px'&&geometry.outerBorder==='1px'&&geometry.rowHeight>=44&&geometry.maxHeight<=262&&geometry.overflow<=1,JSON.stringify(geometry));await name.press('ArrowDown');assert.equal(await suggestions.locator('[aria-selected="true"]').count(),1);await name.press('Escape');assert.equal(await suggestions.isVisible(),false);await name.fill('');await noOverflow(page)}}await page.setViewportSize({width:390,height:844});await page.emulateMedia({colorScheme:'light'});
   await name.fill(lang==='de'?'Moehren':'carrots');await suggestions.waitFor();assert.equal(await name.getAttribute('aria-expanded'),'true');
   await name.press('ArrowDown');assert.ok(await name.getAttribute('aria-activedescendant'));await name.press('Enter');
   assert.equal(await name.inputValue(),lang==='de'?'Karotten':'Carrots');assert.equal(await name.getAttribute('aria-expanded'),'false');
   assert.equal(await page.locator('[data-shopping-field="category"]').inputValue(),'produce');
   assert.equal(await page.evaluate(()=>window.panel.shoppingDraft.category),'produce');
   assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/change')).length),0);
   await name.fill(lang==='de'?'Tom':'Tom');await suggestions.getByText(lang==='de'?'Tomate':'Tomatoes',{exact:true}).tap();
   assert.equal(await name.inputValue(),lang==='de'?'Tomate':'Tomatoes');
   assert.equal(await page.evaluate(()=>window.panel.shoppingDraft.name),lang==='de'?'Tomate':'Tomatoes');
   assert.equal(await page.evaluate(()=>window.panel.shoppingDraft.category),'produce');
   assert.equal(await suggestions.isVisible(),false);
   await name.fill(lang==='de'?'Milch':'milk');await suggestions.getByText(lang==='de'?'Milch':'Milk',{exact:true}).tap();
   assert.equal(await page.locator('[data-shopping-field="category"]').inputValue(),'dairy');
   const amount=page.locator('[data-shopping-field="quantity"]'),stepper=page.locator('.grocery-stepper'),numeric=stepper.locator('input'),unit=page.locator('.grocery-amount-control select');
   assert.equal(await amount.inputValue(),'1 l');assert.equal(await unit.inputValue(),'l');assert.ok(await stepper.isVisible());
   assert.equal(await numeric.evaluate(n=>getComputedStyle(n).borderRadius),'0px');
   if(process.env.ALLTAGSHUB_CAPTURE==='1')await page.screenshot({path:new URL('../assets/screenshots/'+lang+'-shopping-quantity.png',import.meta.url).pathname,animations:'disabled'});
   assert.equal(await page.locator('.shopping-more-details').getAttribute('open'),null);assert.equal(await amount.isVisible(),false);assert.equal(await page.locator('[data-shopping-field="note"]').isVisible(),false);
   for(const width of [320,390,768,1280]){await page.setViewportSize({width,height:844});const form=await page.locator('.shopping-primary-fields').evaluate(el=>{const b=el.getBoundingClientRect(),children=[...el.children].map(c=>c.getBoundingClientRect());return {count:children.length,contained:children.every(c=>c.left>=b.left-1&&c.right<=b.right+1),height:children.map(c=>c.height),overflow:el.scrollWidth-el.clientWidth}});assert.ok(form.count===4&&form.contained&&form.overflow<=1,JSON.stringify(form));await noOverflow(page)}await page.setViewportSize({width:390,height:844});

   await stepper.locator('button').last().tap();assert.equal(await amount.inputValue(),lang==='de'?'1,25 l':'1.25 l');await numeric.fill(lang==='de'?'2,5':'2.5');await numeric.press('Enter');assert.equal(await amount.inputValue(),lang==='de'?'2,5 l':'2.5 l');
   assert.equal(await page.evaluate(()=>window.panel.shoppingDraft.quantity),lang==='de'?'2,5 l':'2.5 l');
   await unit.selectOption('ml');assert.equal(await amount.inputValue(),'2500 ml');
   if(await page.locator('.shopping-extra').getAttribute('open')===null)await page.locator('.shopping-extra>summary').click();await unit.selectOption('custom');assert.equal(await page.locator('.shopping-more-details').getAttribute('open'),'');await amount.fill('3 special packs');assert.equal(await unit.inputValue(),'custom');assert.equal(await stepper.isVisible(),false);
   await name.fill('Fixture custom');await suggestions.locator('[role="option"]').first().click();
   assert.equal(await amount.inputValue(),'3 special packs');
   await name.fill('Fixture custom');await suggestions.locator('[role="option"]').first().click();assert.equal(await name.inputValue(),'Fixture custom milk');
   assert.equal(await page.locator('[data-shopping-field="category"]').inputValue(),'drinks');
   if(await page.locator('.shopping-extra').getAttribute('open')===null)await page.locator('.shopping-extra>summary').click();await page.locator('[data-shopping-field="category"]').selectOption('other');
   await page.locator('[data-shopping-field="supermarket"]').selectOption('REWE');
   await name.fill('Unique manual article xyz');assert.equal(await suggestions.isVisible(),false);for(const width of [320,390,430]){await page.setViewportSize({width,height:844});await noOverflow(page)}
   await page.locator('[data-action="shopping-save"]').click();await page.waitForFunction(()=>window.calls.some(v=>v.payload?.action==='shopping_add'));
   const writes=await page.evaluate(()=>window.calls.filter(v=>v.payload?.action==='shopping_add'));assert.equal(writes.length,1);assert.equal(writes[0].payload.name,'Unique manual article xyz');assert.equal(writes[0].payload.supermarket,'REWE');assert.equal(writes[0].payload.category,'other');assert.equal(writes[0].payload.quantity,'3 special packs');
   assert.equal(await page.evaluate(()=>window.calls.some(v=>v.type.endsWith('/product_lookup'))),false);
   await page.evaluate(()=>{const p=window.panel;
    const request=p.request.bind(p);
    p.request=async(t,v)=>{
     if(t==='change'&&v.action==='shopping_edit'&&v.market_only){
      window.calls.push({type:'haushalt_planer/change',payload:v});
      const data=structuredClone(p.data);data.shopping.find(x=>x.id===v.id).supermarket=v.supermarket;return data
     }
     return request(t,v)
    };
    p.data.shopping_stores=[{id:'m1',name:'Hofladen',order:p.shoppingCategories().map(x=>x[0])}];
    p.data.shopping=['REWE','Aldi Süd','Aldi Süd','Aldi Süd'].map((supermarket,i)=>({id:'item'+i,name:'Item'+i,category:['dairy','frozen','produce','produce'][i],supermarket,quantity:'',note:'',done:false,list_id:''}));p.render()});
   const markets=page.locator('[data-shopping-field="supermarket"] option');
   const choices=await markets.allTextContents();
   for(const name of ['Aldi Nord','Aldi Süd','Hofladen','REWE'])assert.ok(choices.includes(name));
   assert.deepEqual(await page.locator('.shopping-category-group h2').allTextContents(),['Aldi Süd','REWE']);
   const aldi=page.locator('[data-market="Aldi Süd"]');
   assert.equal(await aldi.locator('h3').count(),2);
   assert.deepEqual(await aldi.locator('.shopping-row strong').allTextContents(),['Item2','Item3','Item1']);
   await noOverflow(page);
   // Drag in the middle of the screen, away from the status message and the bottom bar.
   await page.locator('[data-market="REWE"] h2').evaluate(n=>n.scrollIntoView({block:'center'}));
   await aldi.locator('.shopping-row').last().dragTo(page.locator('[data-market="REWE"] h2'));
   await page.locator('[data-market="REWE"] [data-shopping-toggle="item1"]').waitFor({timeout:3500});
   assert.deepEqual(await page.locator('[data-market="REWE"] h3').allTextContents(),lang==='de'?['Milchprodukte & Eier','Tiefkühl']:['Dairy & eggs','Frozen']);
   if(browser.browserType().name()==='chromium'){
    const cdp=await page.context().newCDPSession(page);
    const origin=page.locator('[data-market="REWE"] .market-grip').first();
    await origin.scrollIntoViewIfNeeded();
    const from=await origin.boundingBox(),to=await aldi.locator('h2').boundingBox();
    const touch=(type,box)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:box?[{x:box.x+box.width/2,y:box.y+box.height/2}]:[]});
    await touch('touchStart',from);await touch('touchMove',to);await touch('touchEnd');
    await aldi.locator('[data-shopping-toggle="item0"]').waitFor({timeout:3500});
    await cdp.detach();
   }
   await aldi.locator('.market-grip').first().click();
   await page.locator('.store-sheet [data-market-choice="Hofladen"]').click();
   await page.waitForFunction(()=>window.calls.some(x=>x.payload?.market_only&&x.payload.supermarket==='Hofladen'&&x.payload.id==='item2'));
   if(process.env.ALLTAGSHUB_CAPTURE==='1'){await page.setViewportSize({width:430,height:1000});await page.evaluate(names=>{const p=window.panel;p.data.shopping.forEach((x,i)=>{x.name=names[i%names.length]});p.message=''},lang==='de'?['Milch','Beeren','Äpfel','Salat']:['Milk','Berries','Apples','Salad']);await phonePicture(page,lang);await page.locator('[role="status"] button:visible').first().click({timeout:1500}).catch(()=>{});await page.screenshot({path:new URL('../assets/screenshots/'+lang+'-shopping-markets.png',import.meta.url).pathname,animations:'disabled'})}
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])await test(lang+' product flow: shopping first, import dialog, contextual AI and profile privacy',async()=>{
  const page=await browser.newPage({viewport:{width:375,height:720},isMobile:true,hasTouch:true});
  try{await openAI(page,lang,'shopping');await page.evaluate(async lang=>{const p=window.panel;const {installExperienceUI}=await import('/experience-ui.js');installExperienceUI(p.constructor,lang);p.render()},lang);
   assert.ok(await page.locator('.experience-shopping-source').count());assert.equal(await page.locator('.experience-shopping-source').getAttribute('open'),null);
   assert.ok(await page.evaluate(()=>{const s=window.panel.shadowRoot;return !!(s.querySelector('.shopping-counts').compareDocumentPosition(s.querySelector('.shopping-row'))&Node.DOCUMENT_POSITION_FOLLOWING)}));
   await page.locator('.experience-shopping-source>summary').click();assert.ok(await page.locator('[data-shopping-source]').isVisible());await page.locator('.experience-shopping-source>summary').click();
   await route(page,'recipes');await page.locator('.recipe-import-card summary').click();const modal=page.locator('dialog.experience-import-dialog');
   assert.ok(await modal.isVisible());assert.ok(await modal.locator('[data-recipe-import]').isVisible());assert.ok(await modal.locator('[data-recipe-document]').isVisible());assert.equal(await modal.locator('.localized-file-control').count(),3);assert.equal(await modal.locator('.localized-file-name').first().textContent(),lang==='de'?'Keine Datei ausgewählt':'No file selected');await page.keyboard.press('Escape');await modal.waitFor({state:'detached'});
   assert.ok(await page.locator('.recipe-import-card summary').evaluate(el=>el.getRootNode().activeElement===el));assert.ok(await page.locator('.recipe-import-card').isVisible());await noOverflow(page);
   assert.ok(await page.evaluate(()=>{const s=window.panel.shadowRoot;return !!(s.querySelector('[data-recipe-list]').compareDocumentPosition(s.querySelector('.alltagshub-ai'))&Node.DOCUMENT_POSITION_FOLLOWING)}));await page.locator('.alltagshub-ai .ai-main').evaluate(d=>{d.open=true});assert.ok(await page.locator('[data-ai-text]').isVisible());
   await route(page,'family');await page.locator('.experience-family-admin').waitFor();assert.equal(await page.locator('.experience-family-admin').getAttribute('open'),null);assert.equal(await page.locator('.experience-family-admin .private-actions').isVisible(),false);await page.locator('.experience-family-admin>summary').click();assert.ok(await page.locator('.experience-family-admin .private-actions').isVisible());await noOverflow(page);
  }finally{await page.close()}
 });
 await test('product flow: encrypted private backup uses explicit password and restores only after confirmation',async()=>{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  try{await openAI(page,'en','family');await page.evaluate(async()=>{const p=window.panel;const {installExperienceUI}=await import('/experience-ui.js');const {installPrivateBackupUI}=await import('/private-backup-ui.js');installExperienceUI(p.constructor,'en');installPrivateBackupUI(p.constructor,'en');const request=p.request.bind(p);p.request=(type,payload)=>type==='private'&&payload?.action==='export'?Promise.resolve({version:1,record:{name:'Fictional backup profile',events:{}}}):request(type,payload);p.privateDownload=(data,type,name)=>{window.encryptedDownload={data,type,name}};p.privateWrite=async payload=>{window.restorePayload=payload;return true};p.render()});
   await page.locator('.experience-family-admin>summary').click();await page.locator('[data-private-encrypted-export]').click();const fields=page.locator('dialog.app-dialog input[type=password]');await fields.nth(0).fill('long-demo-password');await fields.nth(1).fill('different-demo-password');await page.locator('dialog.app-dialog').getByRole('button',{name:'Encrypt',exact:true}).click();assert.equal(await fields.count(),2);await fields.nth(1).fill('long-demo-password');await page.locator('dialog.app-dialog').getByRole('button',{name:'Encrypt',exact:true}).click();await page.waitForFunction(()=>window.encryptedDownload);const download=await page.evaluate(()=>window.encryptedDownload);assert.match(download.name,/encrypted\.json$/);assert.doesNotMatch(download.data,/Fictional backup profile|long-demo-password/);
   if(await page.locator('.experience-family-admin').getAttribute('open')===null)await page.locator('.experience-family-admin>summary').click();await page.locator('.experience-family-admin details.points-help>summary').click();await page.locator('[data-private-import]').setInputFiles({name:'encrypted.json',mimeType:'application/json',buffer:Buffer.from(download.data)});
   await page.locator('dialog.app-dialog input[type=password]').fill('long-demo-password');await page.locator('dialog.app-dialog').getByRole('button',{name:'Decrypt',exact:true}).click();await page.locator('[data-dialog-confirm]').waitFor();assert.equal(await page.evaluate(()=>window.restorePayload),undefined);await page.locator('[data-dialog-confirm]').click();await page.waitForFunction(()=>window.restorePayload);const restored=await page.evaluate(()=>window.restorePayload);assert.equal(restored.action,'restore');assert.equal(restored.document.record.name,'Fictional backup profile');assert.equal(await page.evaluate(()=>Object.values(localStorage).some(x=>x.includes('long-demo-password'))),false);
  }finally{await page.close()}
 });


 // Geometry, not just computed styles: catch label-specificity and mobile spacing regressions.
 async function auditCheckboxSpacing(page,context){
  const result=await page.evaluate(()=>{
   const root=window.panel.shadowRoot,issues=[];let checked=0;
   for(const input of root.querySelectorAll('label>input[type=checkbox]')){
    const label=input.parentElement;if(label.matches('.day,.recipe-favorite-filter'))continue;
    const rect=input.getBoundingClientRect(),style=getComputedStyle(input);if(!rect.width||!rect.height||style.visibility==='hidden'||style.opacity==='0'||!input.getClientRects().length)continue;
    const next=[...label.childNodes].find(n=>n!==input&&(n.nodeType===1||n.textContent.trim()));if(!next)continue;
    const range=document.createRange();range.selectNodeContents(next);const text=range.getBoundingClientRect();if(!text.width||!text.height)continue;
    const isSwitch=input.getAttribute('role')==='switch',gap=isSwitch?rect.left-text.right:text.left-rect.right;checked++;if(gap<7.5||rect.width<(isSwitch?44:18)||rect.height<(isSwitch?26:18)||(!isSwitch&&Math.abs(rect.width-rect.height)>2)||rect.right>label.getBoundingClientRect().right+1)issues.push({text:label.textContent.trim().slice(0,100),gap,width:rect.width,height:rect.height});
   }return {checked,issues};
  });assert.deepEqual(result.issues,[],context+' '+JSON.stringify(result));return result.checked;
 }
 for(const lang of ['de','en'])for(const dark of [false,true])await test(lang+' spacing quality '+(dark?'dark':'light')+' device settings and application views',async()=>{
  const page=await browser.newPage({viewport:{width:320,height:844},hasTouch:true,colorScheme:dark?'dark':'light'});
  try{
   await page.goto(url);await page.evaluate(async({fixture,lang,dark})=>{
    await import('/panel.js');const h=document.createElement('haushalt-planer-panel-v049'),user='spacing-'+lang;
    localStorage.setItem('alltagshub:mobile:v1:'+user,JSON.stringify({mobile:true,mobileTabs:['dashboard','my-tasks','shopping','week'],awake:false}));
    const data={...structuredClone(fixture),access:{role:'admin',managed:false,restricted:false,others:true,person_id:'',actions:['configure','toggle','actual','move','reassign','swap','skip']},preferences:{...fixture.preferences,shopping_enabled:true,recipes_enabled:true,pantry_enabled:true,meals_enabled:true,family_enabled:true,finance_enabled:true,ai_enabled:true}};
    h.hass={user:{id:user,is_admin:true},locale:{language:lang},themes:{darkMode:dark},states:{'calendar.home':{entity_id:'calendar.home',state:'off',attributes:{friendly_name:'Family calendar'}}},services:{notify:{}},config:{time_zone:'Europe/Berlin'},callWS:async v=>{if(v.type.endsWith('/get'))return structuredClone(data);if(v.type.endsWith('/dashboard'))return {start:'dashboard',order:[],visible:[],person:''};if(v.type.endsWith('/recipe_read'))return {items:[],total:0,page:0};if(v.type.endsWith('/meal_read'))return {items:[]};if(v.type.endsWith('/calendar_read'))return {events:[],failed:[]};throw Error('Unexpected mocked request '+v.type)}};
    document.getElementById('mount').append(h);window.host=h;
   },{fixture,lang,dark});
   await page.waitForFunction(()=>window.host.innerPanel?.data&&!window.host.innerPanel.busy);await page.evaluate(()=>{window.panel=window.host.innerPanel});
   await page.evaluate(()=>window.panel=window.host.innerPanel);
   await page.locator('.header-more summary').click();await page.locator('[data-device-settings]').click();
   await page.locator('[data-experience-settings="phone"]>summary').click();
   for(const width of [320,390,430,768,1280]){
    await page.setViewportSize({width,height:844});
    const result=await page.locator('.mobile-options').evaluate(box=>{
     const labels=[...box.querySelectorAll('label.mobile-toggle')],headings=[...box.querySelectorAll('h3')];
     return {labels:labels.map(l=>{const a=l.querySelector('input').getBoundingClientRect(),b=l.querySelector('span').getBoundingClientRect(),next=l.nextElementSibling,shown=next&&next.getClientRects().length,help=shown?next.getBoundingClientRect():null,lr=l.getBoundingClientRect();return {gap:a.left-b.right,height:lr.height,helpGap:help?help.top-lr.bottom:null,helpAlignment:help?help.left-b.left:null,role:l.querySelector('input').getAttribute('role')}}),headingGap:headings[1].getBoundingClientRect().top-headings[1].previousElementSibling.getBoundingClientRect().bottom};
    });
    assert.equal(result.labels.length,2);
    for(const l of result.labels){assert.ok(l.role==='switch'&&l.gap>=11.5&&l.height>=43.5&&(l.helpGap===null||l.helpGap>=3.5&&l.helpGap<=16.5),JSON.stringify({width,l}));}
    assert.ok(result.headingGap>=11.5,JSON.stringify(result));
    assert.ok(await auditCheckboxSpacing(page,'device '+width)>=2);await noOverflow(page);
   }
   await page.locator('.device-settings').getByRole('button',{name:lang==='de'?'Schließen':'Close',exact:true}).click();
   await page.setViewportSize({width:390,height:844});
   // Resize delivery may occur on a later browser frame. Assert the real dock is back before using it.
   await page.waitForFunction(()=>window.panel.getAttribute('data-mobile-layout')==='portrait');
   await page.locator('.mobile-dock').waitFor({state:'visible'});
   for(const key of ['dashboard','shopping','pantry','recipes','meals','week','edit-general']){
    await route(page,key);await auditCheckboxSpacing(page,'live '+key);await noOverflow(page);
   }
   await page.evaluate(()=>{const p=window.panel;p.draft=null;p.startDemo()});
   let checked=0;
   for(const key of ['dashboard','calendar','tasks','my-tasks','shopping','pantry','recipes','meals','maintenance','projects','challenges','rewards','family','finance','settings']){
    await demoRoute(page,key);checked+=await auditCheckboxSpacing(page,'demo '+key);await noOverflow(page);
   }
   assert.ok(checked>0,'Expected visible demo checkboxes');
  }finally{await page.close()}
 });


 for(const lang of ['de','en'])await test(lang+' product flow: AI capability filtering, actionable errors and adaptive dashboard geometry',async()=>{
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
  try{await openAI(page,lang);
   await page.evaluate(async lang=>{const p=window.panel;const {installExperienceUI}=await import('/experience-ui.js');installExperienceUI(p.constructor,lang);p._hass.states['ai_task.evaluation']={entity_id:'ai_task.evaluation',state:'unknown',attributes:{friendly_name:'Evaluation only',supported_features:10}};p._hass.states['ai_task.text']={entity_id:'ai_task.text',state:'unknown',attributes:{friendly_name:'Text model',supported_features:7}};const old=p._hass.callWS;p._hass.callWS=async v=>{if(v.type.endsWith('/ai_draft')&&v.payload.mode==='test')throw {code:'timeout'};return old(v)};p.render()},lang);
   await page.bringToFront();await route(page,'edit-ai');const picker=page.locator('[data-ai-default]');await picker.waitFor({state:'visible'});const values=await picker.evaluate(select=>Array.from(select.options,option=>option.value));assert.ok(values.includes('ai_task.text'),JSON.stringify(values));assert.ok(!values.includes('ai_task.evaluation'),JSON.stringify(values));
   await page.evaluate(()=>{const p=window.panel;p.data.preferences.ai_text_entity='ai_task.text';p.draft.preferences.ai_text_entity='ai_task.text';p.draftBaseline=p.draftFingerprint(p.draft);p.render()});await page.locator('[data-ai-test]').click();await page.locator('[data-dialog-confirm]').click();await page.locator('[data-ai-test-status="timeout"]').waitFor();await noOverflow(page);
   await route(page,'dashboard');const grid=page.locator('.experience-today-grid');await grid.waitFor();
   for(const width of [390,768,1280]){await page.setViewportSize({width,height:844});const layout=await grid.evaluate(e=>({columns:getComputedStyle(e).gridTemplateColumns.split(' ').length,width:e.closest('.experience-today').getBoundingClientRect().width}));assert.equal(layout.columns,layout.width<680?1:layout.width<1000?2:3,JSON.stringify(layout));await noOverflow(page)}
  }finally{await page.close()}
 });


 for(const lang of ['de','en'])await test(lang+' product flow: family overview is opt-in, authorized and excludes personal records',async()=>{
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
  try{await openAI(page,lang,'family');await page.evaluate(async lang=>{
   const p=window.panel,{installExperienceUI}=await import('/experience-ui.js');installExperienceUI(p.constructor,lang);
   const list=[{id:'one',name:'Family One',profile_type:'family'},{id:'two',name:'Family Two',profile_type:'child'},{id:'personal',name:'Private Space',profile_type:'personal'}],event=(id,kind,title)=>({id,kind,title,occurrence:p.data.today+'T12:00:00+01:00',note:'SECRET_NOTE'}),details={one:{...list[0],upcoming:[event('a','family_event','Shared Appointment')],rows:[],organization:{},can_manage:true,revision:0},two:{...list[1],upcoming:[event('b','school_event','School Appointment'),event('n','note','SECRET_NOTE'),event('h','bottle','SECRET_HEALTH')],rows:[],organization:{},can_manage:true,revision:0}};
   p.privateItems=list;p.privateId='one';p.privateRecord=details.one;window.overviewCalls=[];const request=p.request.bind(p);p.request=(type,payload)=>{if(type==='private'&&payload?.module==='family'){window.overviewCalls.push(payload);if(payload.action==='list')return Promise.resolve(list);if(payload.action==='agenda')return Promise.resolve({loaded:2,availability:[{profileId:'one',profileName:'Family One',days:[{date:p.data.today,away:true,scheduled:0,holiday_uncertain:false}]},{profileId:'two',profileName:'Family Two',days:[{date:p.data.today,away:false,scheduled:1,holiday_uncertain:true}]}],items:[{id:'a',profileId:'one',profileName:'Family One',kind:'family_event',title:'Shared Appointment',occurrence:p.data.today+'T12:00:00+01:00'},{id:'b',profileId:'two',profileName:'Family Two',kind:'school_event',title:'School Appointment',occurrence:p.data.today+'T12:00:00+01:00'}]});throw Error('Unexpected private read')}return request(type,payload)};p.render()
  },lang);
  const overview=page.locator('.experience-family-overview');await overview.waitFor();assert.equal(await page.evaluate(()=>window.overviewCalls.length),0);
  await overview.locator(':scope > summary').click();await page.locator('[data-family-overview-load]').click();await overview.getByText('School Appointment',{exact:true}).waitFor();assert.equal(await overview.getByText('Shared Appointment',{exact:true}).count(),1);assert.equal(await overview.locator('[data-family-availability] article').count(),2);assert.ok(await overview.locator('[data-family-availability]').getByText(lang==='de'?'Abwesenheit eingetragen':'Absence recorded',{exact:true}).isVisible());assert.doesNotMatch(await overview.textContent(),/SECRET_NOTE|SECRET_HEALTH|Private Space/);assert.deepEqual(await page.evaluate(()=>window.overviewCalls.map(x=>[x.action,x.id||''])),[['agenda',''],['list','']]);await noOverflow(page);
  await page.evaluate(()=>{window.panel.data.access.restricted=true;window.panel.render()});assert.equal(await overview.count(),0)
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])await test(lang+' product flow: guided AI activation saves only after confirmation and returns to setup',async()=>{
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
  try{await openAI(page,lang);await page.evaluate(()=>{const p=window.panel;p.data.preferences.ai_enabled=false;window.aiSaved=null;p.validateSettings=()=>true;p.mutate=async payload=>{window.aiSaved=payload;p.data.preferences.ai_enabled=payload.preferences.ai_enabled;p.draft=null;p.tab='week';p.render();return true};p.render()});
   await route(page,'edit-ai');const save=page.locator('[data-ai-save-activation]');assert.equal(await save.isEnabled(),false);await page.locator('[data-pref="ai_enabled"]').check();assert.equal(await save.isEnabled(),true);await save.click();await page.locator('[data-dialog-cancel]').click();assert.equal(await page.evaluate(()=>window.aiSaved),null);await save.click();await page.locator('[data-dialog-confirm]').click();await page.locator('[data-ai-default]').waitFor();assert.equal(await page.evaluate(()=>window.aiSaved.preferences.ai_enabled),true);assert.equal(await page.evaluate(()=>window.panel.tab),'settings');assert.equal(await save.count(),0);await noOverflow(page)
  }finally{await page.close()}
 });


 for(const lang of ['de','en'])await test(lang+' spacing quality embedded mobile header and privacy-safe feedback link',async()=>{
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
  try{await open(page,lang,false);
   for(const width of [320,390,430]){
    await page.setViewportSize({width,height:844});
    const result=await page.evaluate(()=>{const p=window.panel,h=p.shadowRoot.querySelector('header'),button=h.querySelector('button'),mount=document.getElementById('mount');mount.style.paddingTop='59px';const rect=h.getBoundingClientRect(),host=p.getBoundingClientRect(),control=button.getBoundingClientRect();return {top:rect.top-host.top,padding:parseFloat(getComputedStyle(h).paddingTop),buttonGap:control.top-rect.top,buttonHeight:control.height}});
    assert.ok(Math.abs(result.top)<=1&&result.padding<=10&&result.buttonGap<=12&&result.buttonHeight>=44,JSON.stringify(result));await noOverflow(page);
   }
   await page.locator('.header-more summary').click();const link=page.locator('[data-beta-feedback]');await link.waitFor({state:'visible'});const u=new URL(await link.getAttribute('href'));assert.equal(u.origin,'https://github.com');assert.equal(u.pathname,'/checkner89/alltagshub/issues/new');assert.equal(u.searchParams.get('template'),'beta-feedback.yml');assert.match(u.searchParams.get('version'),/^\d+\.\d+\.\d+(?:-beta\.\d+)?$/);assert.deepEqual([...u.searchParams.keys()].sort(),['template','version']);assert.equal(await link.getAttribute('target'),'_blank');
  }finally{await page.close()}
 });


 for(const lang of ['de','en'])for(const dark of [false,true])await test(lang+' product flow: focused shopping is local, accessible and preserves input '+(dark?'dark':'light'),async()=>{
  const page=await browser.newPage({viewport:{width:320,height:760},hasTouch:true,colorScheme:dark?'dark':'light'});
  try{
   await openAI(page,lang,'shopping');await page.evaluate(async lang=>{const p=window.panel;const {installExperienceUI}=await import('/experience-ui.js');installExperienceUI(p.constructor,lang);p.render()},lang);
   const mode=page.locator('[data-shopping-focus]'),name=page.locator('[data-shopping-field="name"]'),counts=page.locator('.experience-shopping-counts');
   await mode.waitFor({state:'visible'});assert.equal(await mode.getAttribute('aria-pressed'),'false');assert.ok(await counts.isVisible());
   await name.fill('Unsent sample');await mode.click();assert.equal(await mode.getAttribute('aria-pressed'),'true');assert.equal(await name.inputValue(),'Unsent sample');assert.equal(await counts.isVisible(),false);assert.equal(await page.locator('.shopping-management').isVisible(),false);
   assert.ok(await page.locator('.shopping-row .taskcheck').first().evaluate(e=>e.getBoundingClientRect().height>=44));
   await noOverflow(page);await page.setViewportSize({width:430,height:844});await noOverflow(page);
   await page.evaluate(()=>window.panel.render());assert.equal(await mode.getAttribute('aria-pressed'),'true');assert.equal(await name.inputValue(),'Unsent sample');
   await mode.click();assert.equal(await counts.isVisible(),true);assert.equal(await page.locator('.shopping-management').isVisible(),true);
   await mode.click();await page.evaluate(()=>{window.panel.accessEpoch++;window.panel.render()});assert.equal(await mode.getAttribute('aria-pressed'),'false');
   assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/change')).length),0);
   await noOverflow(page);
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])for(const dark of [false,true])await test(lang+' product flow: compact phone shopping list above fold '+(dark?'dark':'light'),async()=>{
  const page=await browser.newPage({viewport:{width:393,height:852},hasTouch:true,colorScheme:dark?'dark':'light'});
  try{
   await openAI(page,lang,'shopping');await page.evaluate(async({lang,dark})=>{const p=window.panel,{installExperienceUI}=await import('/experience-ui.js');installExperienceUI(p.constructor,lang);p._hass.themes={darkMode:dark};p.render()},{lang,dark});
   for(const width of [320,393,430]){
    await page.setViewportSize({width,height:852});await noOverflow(page);
    const geometry=await page.locator('.kitchen-shopping-page').evaluate(m=>{const box=q=>m.querySelector(q).getBoundingClientRect();return {title:box('.pageintro').height,editor:box('.shopping-quick').height,list:box('.shopping-list-content').top-box('.pageintro').top,first:box('.shopping-row').top-box('.pageintro').top,details:box('.shopping-extra>summary').height,batch:box('.experience-shopping-batch>summary').height,total:getComputedStyle(m.querySelector('.shopping-counts section:last-child')).display}});
    assert.ok(geometry.title<=72&&geometry.editor<=190&&geometry.list<=300&&geometry.first<=410,JSON.stringify(geometry));
    assert.ok(geometry.details>=44&&geometry.batch>=44,JSON.stringify(geometry));assert.equal(geometry.total,'none');
   }
   await page.locator('.shopping-extra>summary').click();assert.ok(await page.locator('[data-shopping-field="category"]').isVisible());assert.equal(await page.locator('[data-shopping-field="note"]').isVisible(),false);await page.locator('.shopping-more-details>summary').click();assert.ok(await page.locator('[data-shopping-field="quantity"]').isVisible());
   await page.locator('[data-shopping-field="quantity"]').fill('2');
   await page.setViewportSize({width:852,height:393});await noOverflow(page);
   await page.setViewportSize({width:393,height:852});assert.equal(await page.locator('[data-shopping-field="quantity"]').inputValue(),'2');await noOverflow(page);
   await page.evaluate(()=>{const p=window.panel;p.shoppingDraft=p.blankShopping();p.data.shopping=[];p.render()});
   assert.ok(await page.locator('.shopping-list-content .module-empty').isVisible());
   const empty=await page.locator('.shopping-list-content .module-empty').boundingBox();assert.ok(empty.y<650,JSON.stringify(empty));await noOverflow(page);
   assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/change')).length),0);
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])await test(lang+' product flow: AI prompt hints are localized and never submitted automatically',async()=>{
  const page=await browser.newPage({viewport:{width:375,height:720},hasTouch:true});
  try{await openAI(page,lang,'recipes');await page.locator('.alltagshub-ai .ai-main').evaluate(d=>{d.open=true});
   const field=page.locator('[data-ai-text]');assert.match(await field.getAttribute('placeholder'),lang==='de'?/z\. B\./:/e\.g\./);
   assert.equal(await field.inputValue(),'');assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/ai_draft')).length),0);
   await noOverflow(page);
  }finally{await page.close()}
 });


 for(const lang of ['de','en'])await test(lang+' product flow: local household suggestions route without mutations',async()=>{
  const page=await browser.newPage({viewport:{width:320,height:844},hasTouch:true});
  try{await openAI(page,lang,'dashboard');await page.evaluate(async lang=>{const p=window.panel;const {installExperienceUI}=await import('/experience-ui.js');installExperienceUI(p.constructor,lang);p.render()},lang);
   const low=page.locator('[data-intelligent-action="low"]');await low.waitFor({state:'visible'});assert.equal(await page.locator('[data-intelligent-action="meal"]').count(),1);await noOverflow(page);
   await low.click();await page.waitForFunction(()=>window.panel.tab==='pantry'&&!window.panel.busy);assert.equal(await page.locator('[data-pantry-filter]').inputValue(),'low');await noOverflow(page);assert.equal(await page.locator('.kitchen-followup').count(),0,'the pantry repeats no menu links');await route(page,'meals');await page.waitForFunction(()=>window.panel.tab==='meals'&&!window.panel.busy);await noOverflow(page);
   await route(page,'dashboard');await page.evaluate(()=>{window.panel.data.preferences.pantry_enabled=false;window.panel.render()});assert.equal(await low.count(),0);
   assert.equal(await page.evaluate(()=>window.calls.filter(v=>/\/(change|private|ai_draft)$/.test(v.type)).length),0);
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])await test(lang+' product flow: fixed AI templates preserve user input and require consent',async()=>{
  const page=await browser.newPage({viewport:{width:375,height:844},hasTouch:true});
  try{await openAI(page,lang,'recipes');await page.locator('.alltagshub-ai .ai-main').evaluate(d=>{d.open=true});
   const field=page.locator('[data-ai-text]'),preset=page.locator('[data-ai-preset="quick"]');assert.equal(await field.inputValue(),'');assert.equal(await preset.isEnabled(),true);
   await field.fill('My own text');assert.equal(await preset.isDisabled(),true);assert.equal(await field.inputValue(),'My own text');
   await field.fill('');await preset.click();assert.match(await field.inputValue(),/30/);assert.equal(await preset.isDisabled(),true);assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/ai_draft')).length),0);
   await page.locator('[data-ai-generate]').click();await page.locator('[data-dialog-cancel]').click();assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/ai_draft')).length),0);await noOverflow(page);
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])await test(lang+' product flow: smart-home setup is draft-only and does not create links',async()=>{
  const page=await browser.newPage({viewport:{width:320,height:844},hasTouch:true});
  try{await open(page,lang,false);await page.evaluate(()=>{window.panel.wizard=true;window.panel.openSettings('edit-general')});const before=await page.evaluate(()=>JSON.stringify(window.panel.data));
   await page.locator('[data-action="setup-preset"][data-id="smart"]').click();assert.equal(await page.evaluate(()=>window.panel.draft.preferences.maintenance_enabled),true);
   assert.equal(await page.evaluate(()=>JSON.stringify(window.panel.data)),before);assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/change')).length),0);await noOverflow(page);
  }finally{await page.close()}
 });


 for(const lang of ['de','en'])await test(lang+' collection manual check, saved settings and unified disclosure',async()=>{
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
  try{
   await openAI(page,lang,'week');
   await page.evaluate(async lang=>{
    const p=window.panel,{installCollectionUI}=await import('/collection-ui.js');installCollectionUI(p.constructor,lang);
    p.data.collection={enabled:true,calendar:'calendar.waste',lead_days:1,minutes:5,language:lang};p.hass.states['calendar.waste']={entity_id:'calendar.waste',state:'off',attributes:{friendly_name:'Waste calendar'}};
    const request=p.request.bind(p);p.request=async(t,v)=>{if(t==='platform'&&['collection_status','collection_check'].includes(v.action)){window.calls.push({type:'platform',payload:v});return v.action==='collection_status'?{status:'not_checked'}:{status:'ok',checked_at:'2026-11-29T10:00:00+01:00',found:2,created:1,existing:0,limited:1,preview:[{title:'Paper',date:'2026-12-01',due:'2026-11-30',status:'created'},{title:'Plastic',date:'2026-12-02',due:'2026-12-01',status:'limit'}]}}return request(t,v)};
    p.load=async()=>{};await p.openSettings('edit-general');for(const g of p.shadowRoot.querySelectorAll('[data-settings-group]'))g.open=g.dataset.settingsGroup==='calendar';p.settingAreas=new Set(['dates']);p.settingOpen=['calendar'];p.render();
   },lang);
   assert.equal(await page.locator('[data-settings-group="calendar"] .collection-settings').count(),1);
   const d=page.locator('.collection-disclosure');
   assert.equal(await d.getAttribute('open'),null);assert.equal(await page.locator('.collection-body').isVisible(),false);
   const closed=await d.locator(':scope>summary').evaluate(e=>getComputedStyle(e,'::before').transform);
   await d.locator(':scope>summary').click();await page.locator('.collection-result').waitFor();
   assert.notEqual(await d.locator(':scope>summary').evaluate(e=>getComputedStyle(e,'::before').transform),closed);
   assert.ok(await page.locator('.collection-actions button').first().isDisabled());assert.ok(await page.locator('.collection-actions button').last().isEnabled());
   await page.locator('.collection-actions button').last().click();await page.locator('.collection-preview').waitFor();
   assert.match(await page.locator('.collection-result').innerText(),/2/);
   await page.locator('.collection-preview>summary').click();assert.ok(await page.getByText('Paper',{exact:true}).isVisible());assert.ok(await page.getByText('Plastic',{exact:true}).isVisible());
   assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.payload?.action==='collection_check').length),1);
   await noOverflow(page);await d.locator(':scope>summary').click();assert.equal(await page.locator('.collection-body').isVisible(),false);
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])await test(lang+' product flow: calendar compact selection, automatic refresh, retained events and revoked access',async()=>{
  const page=await browser.newPage({viewport:{width:320,height:844},hasTouch:true,colorScheme:'dark'});
  await noon(page);
  try{
   await page.goto(url);await page.bringToFront();
   await page.evaluate(async({fixture,lang})=>{
    await import('/panel.js');const h=document.createElement('haushalt-planer-panel-v049');window.calendarCalls=[];window.eventsVersion=1;window.pendingCalendar=null;window.blockCalendar=false;window.rejectCalendar=false;
    const id='calendar-auto-'+lang;
    localStorage.setItem('alltagshub:calendars:v1:'+id,JSON.stringify({ids:['calendar.home'],auto:false}));
    h.hass={user:{id,is_admin:true},locale:{language:lang},themes:{darkMode:true},states:{'calendar.home':{entity_id:'calendar.home',state:'off',attributes:{friendly_name:'Home events'}},'calendar.work':{entity_id:'calendar.work',state:'off',attributes:{friendly_name:'Work events'}}},services:{notify:{}},config:{time_zone:'Europe/Berlin'},callWS:async v=>{
     if(v.type.endsWith('/get'))return {...fixture,access:{role:'admin',managed:false,restricted:false,actions:[]}};
     if(v.type.endsWith('/dashboard'))return {start:'dashboard',order:[],visible:[],person:''};
     if(v.type.endsWith('/calendar_read')){
      window.calendarCalls.push(v);if(window.rejectCalendar)throw {code:'unauthorized',message:'Calendar access denied'};
      if(window.blockCalendar)await new Promise(resolve=>window.pendingCalendar=resolve);
      return {events:[{calendar:'calendar.home',start:'2026-11-25',end:'2026-11-26',summary:'Event version '+window.eventsVersion}],failed:[]};
     }throw Error('Unexpected mocked request '+v.type);
    }};document.getElementById('mount').append(h);window.host=h;
   },{fixture,lang});
   await page.waitForFunction(()=>window.host.innerPanel?.data&&!window.host.innerPanel.busy);await page.evaluate(()=>{window.panel=window.host.innerPanel});
   await page.evaluate(()=>window.panel=window.host.innerPanel);
   await route(page,'week');await page.getByText('Event version 1',{exact:true}).waitFor();
   assert.equal(await page.locator('[data-agenda-date="2026-11-25"] .calendar-event').count(),1);assert.equal(await page.locator('.calendar-last-sync').count(),0);assert.equal(await page.locator('.calendar-event-count').count(),1);
   assert.equal(await page.locator('.calendar-event-views button[aria-pressed=true]').count(),1);assert.equal(await page.locator('.calendar-view-toolbar > .calendar-event-views').count(),1);assert.equal(await page.locator('.calendar-view-toolbar > .calendar-event-filter').count(),1);await noOverflow(page);assert.equal(await page.locator('.calendar-event-filter>summary').evaluate(e=>getComputedStyle(e,'::before').display),'none');
   await page.locator('.calendar-event-filter>summary').click();
   await page.locator('[data-calendar-filter-query]').fill('not found');
   await page.locator('[data-calendar-filter-apply]').click();assert.equal(await page.locator('.calendar-event').count(),0);assert.match(await page.locator('.calendar-event-filter>summary').textContent(),/1$/);
   if(process.env.ALLTAGSHUB_CAPTURE==='1'){await page.setViewportSize({width:430,height:1000});await noOverflow(page);await page.screenshot({path:new URL('../assets/screenshots/'+lang+'-calendar-filter-mobile.png',import.meta.url).pathname,animations:'disabled'});await page.setViewportSize({width:320,height:844});}
   if(!await page.locator('[data-calendar-filter-reset]').isVisible())await page.locator('.calendar-event-filter > summary').click();await page.locator('[data-calendar-filter-reset]').click();assert.equal(await page.locator('.calendar-event').count(),1);
   await page.locator('.calendar-event-filter>summary').click();
   await page.locator('[data-calendar-event-view="agenda"]').click();
   assert.equal(await page.locator('.calendar-event-list-row').count(),1);
   assert.equal(await page.locator('.calendar-event').count(),0);
   await noOverflow(page);
   if(process.env.ALLTAGSHUB_CAPTURE==='1'){await page.setViewportSize({width:430,height:1000});await noOverflow(page);await page.screenshot({path:new URL('../assets/screenshots/'+lang+'-calendar-agenda-mobile.png',import.meta.url).pathname,animations:'disabled'});await page.setViewportSize({width:320,height:844});}
   await openMoreViews(page);await page.locator('[data-calendar-event-view="sources"]').click();
   assert.equal(await page.locator('.calendar-event-list-group h3').textContent(),'Home events');
   await noOverflow(page);
   if(process.env.ALLTAGSHUB_CAPTURE==='1'){await page.setViewportSize({width:430,height:1000});await noOverflow(page);await page.screenshot({path:new URL('../assets/screenshots/'+lang+'-calendar-sources-mobile.png',import.meta.url).pathname,animations:'disabled'});await page.setViewportSize({width:320,height:844});}
   await page.locator('[data-calendar-plan-mode="week"]').click();
   assert.equal(await page.locator('.calendar-event-list').count(),0);
   assert.equal(await page.locator('.calendar-event').count(),1);
   assert.equal(await page.locator('.calendar-settings').count(),0);
   assert.equal(await page.locator('[data-native-calendar="calendar.home"]').isVisible(),false);
   assert.ok(await page.locator('.calendar-title-tools .calendar-quick-tools').isVisible());assert.equal(await page.locator('.calendar-settings').count(),0);
   assert.equal(await page.locator('.calendar-view-toolbar').evaluate(e=>e.getBoundingClientRect().top<e.parentElement.querySelector('.calendar-top').getBoundingClientRect().top),true);
   await openMoreViews(page);await page.locator('.calendar-more-row [data-household-plan=tasks]').waitFor();await openMoreViews(page);
   const gap=await page.evaluate(()=>{const root=window.panel.shadowRoot,grid=root.querySelector('.week-grid'),collection=root.querySelector('.collection-settings');return collection&&grid?collection.getBoundingClientRect().top-grid.getBoundingClientRect().bottom:null});
   if(gap!==null)assert.ok(gap>=12,String(gap));
   await noOverflow(page);await route(page,'dashboard');await route(page,'week');await page.getByText('Event version 1',{exact:true}).waitFor();
   assert.equal(await page.evaluate(()=>window.calendarCalls.length),1);
   await page.evaluate(()=>{window.blockCalendar=true;window.eventsVersion=2;const now=Date.now;Date.now=()=>now()+301000;try{window.panel.refreshTick(false)}finally{Date.now=now}});
   await page.waitForFunction(()=>!!window.pendingCalendar);
   assert.equal(await page.getByText('Event version 1',{exact:true}).count(),1);
   await page.evaluate(()=>{window.blockCalendar=false;window.pendingCalendar()});await page.getByText('Event version 2',{exact:true}).waitFor();
   assert.equal(await page.getByText('Event version 1',{exact:true}).count(),0);
   assert.equal(await page.evaluate(()=>Object.values(localStorage).some(x=>x.includes('Event version'))),false);
   await page.evaluate(()=>{const p=window.panel;window.calendarConnection={connected:false};p.platformClient.adapter.connection=()=>window.calendarConnection;p.render()});
   assert.equal(await page.locator('[data-calendar-load]').isDisabled(),true);
   assert.equal(await page.getByText('Event version 2',{exact:true}).count(),1);
   assert.equal(await page.evaluate(()=>window.calendarCalls.length),2);
   await page.evaluate(()=>{window.calendarConnection.connected=true;window.eventsVersion=3;window.panel.render()});
   await page.getByText('Event version 3',{exact:true}).waitFor();assert.equal(await page.evaluate(()=>window.calendarCalls.length),3);
   await openCalendarManagement(page);assert.equal(await page.locator('[data-calendar-auto]').count(),0);await closeCalendarManagement(page);
   await page.evaluate(()=>{window.eventsVersion=4;const now=Date.now;Date.now=()=>now()+301000;try{window.panel.refreshTick(false)}finally{Date.now=now}});
   await page.getByText('Event version 4',{exact:true}).waitFor();assert.equal(await page.evaluate(()=>window.calendarCalls.length),4);
   await page.evaluate(()=>window.rejectCalendar=true);await page.locator('.calendar-more-menu>summary').click();await page.locator('[data-calendar-load]').click();
   await page.locator('.calendar-status').waitFor();await page.waitForFunction(()=>!window.panel.shadowRoot.querySelector('[data-calendar-load]').disabled);
   assert.equal(await page.getByText('Event version 4',{exact:true}).count(),0);
   assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('alltagshub:calendars:v1:'+window.panel.hass.user.id)).version),4);
   await noOverflow(page);
  }finally{await page.close()}
 });


 for(const lang of ['de','en'])await test(lang+' product flow: daily agenda, focused actions and platform safety',async()=>{
  const page=await browser.newPage({viewport:{width:320,height:844},hasTouch:true,colorScheme:'dark'});
  await noon(page);
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  try{
   await openAI(page,lang,'dashboard');
   await page.evaluate(async lang=>{const p=window.panel;const {installExperienceUI}=await import('/experience-ui.js');const {installCalendarUI}=await import('/calendar-ui.js');installCalendarUI(p.constructor,lang);installExperienceUI(p.constructor,lang);
    p.data={...p.data,calendar_meals:[{id:'meal-1',date:'2026-11-25',title:'Sample dinner',slot:'dinner'}]};p._hass.states['calendar.home']={state:'off',attributes:{friendly_name:'Test calendar'}};const old=p._hass.callWS;p._hass.callWS=async v=>{if(v.type.endsWith('/calendar_read')){window.calls.push(v);return {events:[{calendar:'calendar.home',start:'2026-11-25',end:'2026-11-27',summary:'Sample trip'},{calendar:'calendar.home',start:'2026-11-29',end:'2026-11-30',summary:'Sample today'}],failed:[]}}if(v.type.endsWith('/get'))return p.data;return old(v)};
    localStorage.setItem('alltagshub:calendars:v1:ai-fixture',JSON.stringify({version:2,ids:['calendar.home'],auto:true}));p.render();
   },lang);
   assert.ok(await page.locator('.intelligent-row').count()<=3);assert.equal(await page.locator('[data-intelligent-action="shopping"]').count(),0);
   assert.equal(await page.locator('.experience-today-quick').count(),0);assert.equal(await page.locator('.today-more-details').count(),0);
   await route(page,'week');await page.locator('[data-agenda-date="2026-11-25"] .calendar-event').waitFor();
   assert.equal(await page.locator('[data-agenda-date="2026-11-26"] .calendar-event').count(),1);assert.equal(await page.locator('[data-agenda-date="2026-11-27"] .calendar-event').count(),0);
   assert.equal(await page.locator('[data-agenda-date="2026-11-25"] .agenda-meal').getByText('Sample dinner').count(),1);
   await page.locator('[data-action="select-day"][data-id="2026-11-26"]').click();assert.equal(await page.locator('.calendar-event').count(),1);assert.equal(await page.locator('.agenda-meal').count(),0);
   await noOverflow(page);await openCalendarManagement(page);assert.deepEqual(errors,[]);await page.locator('[data-calendar-dashboard]').check();await closeCalendarManagement(page);await route(page,'dashboard');await page.locator('.experience-today-calendar').getByText('Sample today',{exact:true}).waitFor();await route(page,'week');await openCalendarManagement(page);await page.locator('[data-calendar-dashboard]').uncheck();await closeCalendarManagement(page);await route(page,'dashboard');assert.equal(await page.locator('.experience-today-calendar').getByText('Sample today',{exact:true}).count(),0);await page.locator('.calendar-setup-action').click();const setup=page.locator('.dashboard-calendar-setup');await setup.waitFor();assert.equal(await page.evaluate(()=>window.panel.tab),'dashboard');await setup.locator('[data-preview-save]').click();await page.locator('.experience-today-calendar').getByText('Sample today',{exact:true}).waitFor();assert.equal(await setup.count(),0);await page.locator('.calendar-setup-edit').click();await setup.getByRole('button',{name:lang==='de'?'Vorschau deaktivieren':'Disable preview',exact:true}).click();assert.equal(await page.locator('.experience-today-calendar').getByText('Sample today',{exact:true}).count(),0);await page.waitForFunction(()=>window.panel.tab==='dashboard'&&!window.panel.busy&&!window.panel.activeDialog);await route(page,'shopping');assert.equal(await page.evaluate(()=>window.panel.tab),'shopping','Shopping navigation must complete');await page.locator('[data-shopping-focus]').click();
   const row=page.locator('.shopping-row').first();assert.equal(await row.locator('[data-action="shopping-edit"]').isVisible(),false);await row.locator('.focused-row-actions summary').click();assert.equal(await row.locator('[data-action="shopping-edit"]').isVisible(),true);
   assert.ok(await row.locator('.focused-row-actions').evaluate(n=>n.offsetHeight<=48));
   if(process.env.ALLTAGSHUB_CAPTURE==='1')await page.screenshot({path:new URL('../assets/screenshots/'+lang+'-shopping-actions.png',import.meta.url).pathname,animations:'disabled'});
   await row.locator('.focused-row-actions summary').click();
   await page.locator('[data-shopping-focus]').click();assert.equal(await row.locator('[data-action="shopping-edit"]').isVisible(),true);
   assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/change')).length),0);await noOverflow(page);assert.deepEqual(errors,[]);
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])await test(lang+' Today calendar setup replaces five removed sources only after confirmation',async()=>{
  const page=await browser.newPage({viewport:{width:390,height:844}});
  try{
   await openAI(page,lang,'dashboard');
   const removed=Array.from({length:5},(_,i)=>'calendar.removed_'+i);
   await page.evaluate(async({lang,removed})=>{
    const p=window.panel,{installCalendarUI}=await import('/calendar-ui.js'),{installExperienceUI}=await import('/experience-ui.js');
    p._hass.states['calendar.home']={state:'off',attributes:{friendly_name:'Replacement calendar'}};
    const old=p._hass.callWS;p._hass.callWS=async v=>v.type.endsWith('/calendar_read')?{events:[],failed:[]}:old(v);
    localStorage.setItem('alltagshub:calendars:v1:'+p.hass.user.id,JSON.stringify({version:4,ids:removed,dashboard:false,view:'week',kinds:{}}));
    installCalendarUI(p.constructor,lang);installExperienceUI(p.constructor,lang);p.render();
   },{lang,removed});
   const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('alltagshub:calendars:v1:'+window.panel.hass.user.id)));
   await page.locator('.calendar-setup-action').click();
   const setup=page.locator('.dashboard-calendar-setup'),option=setup.locator('[data-preview-calendar="calendar.home"]'),save=setup.locator('[data-preview-save]');
   assert.ok(await save.isDisabled());assert.ok(await option.isEnabled());await option.check();assert.ok(await save.isEnabled());
   await setup.getByRole('button',{name:lang==='de'?'Abbrechen':'Cancel',exact:true}).click();
   assert.deepEqual((await saved()).ids,removed);assert.equal((await saved()).dashboard,false);
   await page.locator('.calendar-setup-action').click();await option.check();await save.click();
   assert.deepEqual((await saved()).ids,['calendar.home']);assert.equal((await saved()).dashboard,true);await noOverflow(page);
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])await test(lang+' Today has one customization entry with start view and widgets (AH-026)',async()=>{
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
  try{
   await openAI(page,lang,'dashboard');
   await page.evaluate(async lang=>{const p=window.panel,{installExperienceUI}=await import('/experience-ui.js');installExperienceUI(p.constructor,lang);p.data.preferences.shopping_enabled=true;p.render()},lang);
   // The older start options are folded into the studio; only one entry stays visible.
   assert.equal(await page.locator('[data-today-customize]').isVisible(),false);assert.equal(await page.locator('.today-card-settings').isVisible(),false);
   const entry=page.locator('[data-studio-edit]');assert.equal(await entry.count(),1);assert.match(await entry.textContent(),lang==='de'?/Startseite anpassen/:/Customize start page/);
   assert.equal(await page.locator('.experience-today-shopping').count(),1);
   await entry.click();await page.locator('[data-studio-panel="more"]').click();
   const start=page.locator('[data-studio-start-options]');await start.waitFor();
   assert.equal(await start.locator('[data-home-layout="start"]').count(),1);assert.equal(await start.locator('[data-home-layout="person"]').count(),1);
   await page.locator('[data-studio-panel="library"]').click();assert.ok(await page.locator('[data-studio-add="shopping"]').count()>=1);
   for(const width of [320,844,1280,390]){await page.setViewportSize({width,height:900});await noOverflow(page)}
   await page.locator('[data-studio-cancel]').click();assert.equal(await page.locator('.studio-editbar').count(),0);
   assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/change')).length),0);
   await page.evaluate(()=>window.panel.accessPurge({role:'blocked'}));assert.equal(await page.locator('[data-studio-edit]').count(),0);
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])await test(lang+' product flow: observed device state changes draft only',async()=>{
  const page=await browser.newPage({viewport:{width:375,height:844},hasTouch:true});
  try{await openAI(page,lang,'dashboard');await page.evaluate(()=>{const p=window.panel;p._hass.states['sensor.washer']={entity_id:'sensor.washer',state:'running',attributes:{friendly_name:'Washer test'}};p.openSettings('edit-planning');Object.assign(p.draft.tasks[0],{planned:true,mode:'weekly',days:[0,1,2,3,4,5,6],minutes:10,fixed:'',device:{entity:'sensor.washer',from:'',to:''}});p.render()});
   await page.locator('[data-settings-group="plan-t"]>summary').click();await page.locator('[data-settings-group="task-device-t"]>summary').click();
   await page.locator('[data-action="device-capture-from"][data-id="t"]').click();assert.equal(await page.evaluate(()=>window.panel.draft.tasks[0].device.from),'running');
   await page.locator('[data-action="device-capture-to"][data-id="t"]').click();assert.equal(await page.evaluate(()=>window.panel.draft.tasks[0].device.to),'');
   await page.evaluate(()=>window.panel._hass.states['sensor.washer'].state='finished');await page.locator('[data-action="device-capture-to"][data-id="t"]').click();assert.equal(await page.evaluate(()=>window.panel.draft.tasks[0].device.to),'finished');
   assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/change')).length),0);await noOverflow(page);
  }finally{await page.close()}
 });

 for(const lang of ['de','en'])await test(lang+' Android module shortcuts follow server permissions and only navigate',async()=>{
  const page=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true});
  try{
   await openAI(page,lang,'dashboard');
   await page.evaluate(async()=>{const p=window.panel;history.replaceState(null,'','/haushalt_planer?alltagshub_view=recipes&keep=yes#test');await p.load()});
   await page.waitForFunction(()=>window.panel.tab==='recipes'&&!window.panel.busy);
   assert.equal(await page.evaluate(()=>location.search),'?keep=yes');assert.equal(await page.evaluate(()=>location.hash),'#test');
   assert.ok(await page.evaluate(()=>window.calls.some(v=>v.type.endsWith('/recipe_read'))));
   await page.evaluate(async()=>{const p=window.panel;p.tab='dashboard';const original=p._hass.callWS;p._hass.callWS=async v=>{const out=await original(v);if(v.type.endsWith('/get'))out.preferences.finance_enabled=false;return out};history.replaceState(null,'','/haushalt_planer?alltagshub_view=finance');await p.load()});
   assert.equal(await page.evaluate(()=>window.panel.tab),'dashboard');assert.equal(await page.evaluate(()=>location.search),'');
   await page.evaluate(async()=>{const p=window.panel;p._hass.user.is_admin=false;history.replaceState(null,'','/haushalt_planer?alltagshub_view=edit-general');await p.load()});
   assert.equal(await page.evaluate(()=>window.panel.tab),'dashboard');
   for(const route of ['change','recipes&alltagshub_view=finance','shopping_toggle']){
    await page.evaluate(async route=>{history.replaceState(null,'','/haushalt_planer?alltagshub_view='+route);await window.panel.load()},route);
    assert.equal(await page.evaluate(()=>window.panel.tab),'dashboard');assert.equal(await page.evaluate(()=>location.search),'');
   }
   await page.evaluate(async()=>{history.replaceState(null,'','/haushalt_planer?alltagshub_view=shopping');await window.panel.load()});
   await page.waitForFunction(()=>window.panel.tab==='shopping'&&!window.panel.busy);await noOverflow(page);
   assert.equal(await page.evaluate(()=>window.calls.filter(v=>/\/(change|ai_draft)$/.test(v.type)).length),0);
  }finally{await page.close()}
 });

 for(const lang of ['de','en'])await test(lang+' premium design viewport actual host layout and seasonal themes 076',async()=>{
  const page=await browser.newPage({viewport:{width:1440,height:950},colorScheme:'light'});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  try{
   await page.goto(url);await page.evaluate(async({fixture,lang})=>{await import('/panel.js');const h=document.createElement('haushalt-planer-panel-v049');const user={id:'designstudio-'+lang,name:'Alex',is_admin:true};const data={...structuredClone(fixture),access:{role:'admin',managed:false,restricted:false,others:true,person_id:'',actions:['configure','toggle','shopping_toggle']}};data.preferences={...data.preferences,shopping_enabled:true,family_enabled:true};data.rows=[{id:'sample',name:'Sample task',date:data.today,person:'p',minutes:15,done:false}];h.hass={user,locale:{language:lang},themes:{darkMode:false},states:{},services:{notify:{}},config:{time_zone:'Europe/Berlin'},callWS:async v=>{if(v.type.endsWith('/get'))return structuredClone(data);if(v.type.endsWith('/dashboard'))return {start:'dashboard',order:[],visible:[],person:''};if(v.type.endsWith('/change'))throw Error('Unexpected change during design preview');throw Error('Unexpected mocked request '+v.type)}};document.getElementById('mount').append(h);window.host=h},{fixture,lang});
   await page.waitForFunction(()=>window.host.innerPanel?.data&&!window.host.innerPanel.busy);await page.evaluate(()=>{window.panel=window.host.innerPanel});
   await page.evaluate(()=>{window.panel=window.host.innerPanel});
   const p=page.locator('haushalt-panel-'+lang+'-v049');
   assert.equal(await p.getAttribute('data-device-accent'),'linen');
   assert.equal(await p.getAttribute('data-theme'),'light');
   await page.locator('.experience-today-tasks').waitFor();
   assert.ok(await page.locator('.workspace-sidebar').isVisible());assert.equal(await page.locator('.experience-today-grid').evaluate(e=>getComputedStyle(e).gridTemplateColumns.split(' ').length),3);
   assert.equal(await page.locator('nav.group-nav').isVisible(),false);
   const activeNav=page.locator('.workspace-sidebar button[aria-current="page"]');
   assert.equal(await activeNav.count(),1);
   const activeStyle=await activeNav.evaluate(e=>{const s=getComputedStyle(e);return {shadow:s.boxShadow,background:s.backgroundColor,left:s.borderLeftWidth,right:s.borderRightWidth}});
   assert.equal(activeStyle.shadow,'none');assert.equal(activeStyle.left,activeStyle.right);assert.notEqual(activeStyle.background,'rgba(0, 0, 0, 0)');
   // All tasks is reached through the switch on the task page.
   const routes=await page.evaluate(()=>{const p=window.panel;return {expected:p.navigationGroups().flatMap(g=>g[3].map(([key])=>key)).filter(key=>key!=='catalog').sort(),actual:[...p.shadowRoot.querySelectorAll('[data-workspace-route]')].map(b=>b.dataset.workspaceRoute).sort()}});
   assert.deepEqual(routes.actual,routes.expected);
   const icons=await page.evaluate(async()=>{const {navIconPath,NAV_ICON_PATHS}=await import('/design-system.js');return [...window.panel.shadowRoot.querySelectorAll('.workspace-sidebar [data-workspace-route]')].map(b=>({key:b.dataset.workspaceRoute,actual:b.querySelector('svg path')?.getAttribute('d'),expected:navIconPath(b.dataset.workspaceRoute),fallback:NAV_ICON_PATHS.fallback}))});
   assert.ok(icons.every(x=>x.actual===x.expected&&x.actual!==x.fallback),JSON.stringify(icons));assert.equal(new Set(icons.map(x=>x.actual)).size,icons.length);
   assert.ok(await page.locator('header').evaluate(el=>{const b=el.getBoundingClientRect(),host=el.getRootNode().host.getBoundingClientRect();return Math.abs(b.left-host.left)<2&&Math.abs(b.right-host.right)<2}));

   const taskCard=await page.locator('.experience-today-tasks').evaluate(e=>{const s=getComputedStyle(e);return {background:s.backgroundColor,shadow:s.boxShadow,radius:parseFloat(s.borderTopLeftRadius)}});assert.equal(taskCard.background,'rgb(255, 254, 250)');assert.equal(taskCard.shadow,'none');assert.ok(taskCard.radius>=15);
   assert.equal(await page.locator('.workspace-greeting').count(),0);assert.equal(await page.locator('.dashboard-hero h2').count(),1);
   const compact=page.locator('[data-sidebar-toggle]');const initial=await page.locator('.workspace-sidebar').evaluate(e=>e.getBoundingClientRect().width);await compact.click();assert.equal(await compact.getAttribute('aria-expanded'),'false');assert.ok(await page.locator('.workspace-sidebar').evaluate(e=>e.getBoundingClientRect().width)<initial);assert.equal(await page.locator('[data-workspace-route="dashboard"]').getAttribute('aria-label'),lang==='de'?'Heute':'Today');await noOverflow(page);await page.evaluate(()=>window.panel.render());assert.equal(await compact.getAttribute('aria-expanded'),'false');await compact.click();assert.equal(await compact.getAttribute('aria-expanded'),'true');
   assert.equal(await page.locator('.workspace-sidebar-label').first().evaluate(e=>getComputedStyle(e).textTransform),'none');
   assert.equal(await page.locator('.experience-today-counts strong').first().evaluate(e=>getComputedStyle(e).fontVariantNumeric),'tabular-nums');
   await page.locator('.workspace-header-theme').click();assert.equal(await p.getAttribute('data-theme'),'dark');
   await page.locator('[data-workspace-route="edit-general"]').click();await page.locator('.local-appearance>summary').click();await page.locator('[data-color-choice="linen"]').waitFor();assert.equal(await page.locator('[data-color-choice]').count(),15);
   for(const mode of ['light','dark']){await page.locator('[data-theme-choice="'+mode+'"]').click();for(const key of ['linen','green','mist','blue','purple','sand','clay','graphite','christmas','newyear','winter','easter','summer']){await page.locator('[data-color-choice="'+key+'"]').click();assert.equal(await p.getAttribute('data-device-accent'),key);assert.equal(await p.getAttribute('data-theme'),mode)}}
   const {PALETTES,SEASONAL_PALETTE_KEYS}=await import('../custom_components/haushalt_planer/static/appearance.js');
   const folder=new URL('../assets/screenshots/',import.meta.url);await mkdir(folder,{recursive:true});
   for(const mode of ['light','dark']){
    await page.locator('[data-theme-choice="'+mode+'"]').click();
    for(const key of SEASONAL_PALETTE_KEYS){
     await page.locator('[data-color-choice="'+key+'"]').click();assert.equal(await page.locator('[data-color-choice="'+key+'"]').getAttribute('aria-pressed'),'true');
     assert.equal(await p.evaluate(e=>getComputedStyle(e).getPropertyValue('--accent').trim()),PALETTES[key][mode][7]);
     assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('alltagshub:device:v1:designstudio-'+window.host.locale)).accent),key);
     await route(page,'dashboard');
     for(const [width,height] of [[1440,950],[390,844]]){
      await page.setViewportSize({width,height});await settledNavigation(page);await noOverflow(page);
      if(process.env.ALLTAGSHUB_CAPTURE==='1')await page.screenshot({path:new URL(lang+'-seasonal-'+key+'-'+mode+'-'+width+'.png',folder).pathname,animations:'disabled'});
     }
     await page.setViewportSize({width:1440,height:950});await settledNavigation(page);await route(page,'edit-general');await page.locator('[data-color-choice="'+key+'"]').waitFor();assert.equal(await page.locator('[data-color-choice="'+key+'"]').getAttribute('aria-pressed'),'true');
    }
   }
   await page.locator('[data-theme-choice="system"]').click();assert.equal(await p.getAttribute('data-theme'),'light');assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('alltagshub:device:v1:designstudio-'+window.host.locale)).theme),'system');
   await page.locator('[data-color-choice="linen"]').click();assert.equal(await page.evaluate(()=>window.panel.settingsDirty()),false);
   for(const [width,height] of [[1440,950],[900,950],[390,844],[844,390],[390,844],[320,760]]){await page.setViewportSize({width,height});await settledNavigation(page);await noOverflow(page);if(width<=900)assert.equal(await page.locator('.workspace-sidebar').isVisible(),false)}
   // 0.39 design audit: exercise the real panel and actual computed styles, not a mockup.
   for(const width of [1440,768,390,320]){
    await page.setViewportSize({width,height:900});await settledNavigation(page);
    const audit=await page.evaluate(()=>{
     const p=window.panel,main=p.shadowRoot.querySelector('main'),style=getComputedStyle(main);
     const visible=e=>e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden';
     const actions=[...main.querySelectorAll('.settings-group>summary,.settings-password-actions>button,.settings-integration-actions>button')].filter(visible);
     return {gap:style.getPropertyValue('--ah-ui-gap').trim(),radius:style.getPropertyValue('--ah-ui-card').trim(),actions:actions.map(e=>({label:e.textContent.trim(),height:e.getBoundingClientRect().height}))};
    });
    assert.ok(['10px','12px'].includes(audit.gap),JSON.stringify(audit));
    assert.ok(['15px','17px'].includes(audit.radius),JSON.stringify(audit));
    assert.ok(audit.actions.length>0,JSON.stringify(audit));
    for(const action of audit.actions)assert.ok(action.height>=43.5,JSON.stringify(action));
    await noOverflow(page);
   }
   assert.deepEqual(errors,[]);
  }finally{await page.close()}
 });

 for(const lang of ['de','en'])for(const dark of [false,true])await test(lang+' premium design viewport and theme regression '+(dark?'dark':'light'),async()=>{
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,colorScheme:dark?'dark':'light',reducedMotion:'reduce'});
  try{
   await open(page,lang,dark);
   await page.evaluate(()=>window.panel.startDemo());
   for(const width of [320,844,390,1440]){
    await page.setViewportSize({width,height:width===844?390:900});
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    await noOverflow(page);
    const result=await page.evaluate(()=>{const p=window.panel,s=getComputedStyle(p);return {border:s.getPropertyValue('--premium-border').trim(),radius:s.getPropertyValue('--premium-radius').trim(),focus:s.getPropertyValue('--premium-focus').trim(),bg:s.getPropertyValue('--bg').trim()}});
    assert.ok(result.border&&result.focus&&result.bg,JSON.stringify(result));assert.equal(result.radius,'20px');
   }
  }finally{await page.close()}
 });

 for(const lang of ['de','en'])await test(lang+' setup assistant turns an empty household into a plan in five steps',async()=>{
const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2});
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.goto(url);
 await page.evaluate(async({fixture,lang})=>{
  await import('/panel.js');const h=document.createElement('haushalt-planer-panel-v049');
  const data={...structuredClone(fixture),people:[],tasks:[],rows:[],calendar_rows:[],overdue:[],access:{role:'admin',managed:false,restricted:false,others:true,person_id:'',actions:['configure','toggle','actual','move','reassign','swap','skip']},preferences:{...fixture.preferences,guide_done:false}};
  window.calls=[];
  h.hass={user:{id:'setup-fixture',is_admin:true},locale:{language:lang},themes:{darkMode:false},states:{'person.alex':{entity_id:'person.alex',state:'home',attributes:{friendly_name:'Alex'}},'person.sam':{entity_id:'person.sam',state:'home',attributes:{friendly_name:'Sam'}},'calendar.familie':{entity_id:'calendar.familie',state:'off',attributes:{friendly_name:'Familie'}},'calendar.arbeit':{entity_id:'calendar.arbeit',state:'off',attributes:{friendly_name:'Arbeit'}}},services:{notify:{}},config:{time_zone:'Europe/Berlin'},callWS:async v=>{window.calls.push(v);
   if(v.type.endsWith('/get'))return structuredClone(data);if(v.type.endsWith('/dashboard'))return v.payload?.action==='save'?v.payload.layout:{start:'dashboard',order:[],visible:[],person:''};
   if(v.type.endsWith('/change')&&v.payload.action==='configure'){Object.assign(data,{people:v.payload.people,tasks:v.payload.tasks,preferences:v.payload.preferences,revision:(data.revision||0)+1});return structuredClone(data)}
   if(v.type.endsWith('/calendar_read'))return {events:[],failed:[]};
   return {items:[],total:0}}};
  document.getElementById('mount').append(h);window.host=h;
 },{fixture,lang});
 await page.waitForFunction(()=>window.host.innerPanel?.data&&!window.host.innerPanel.busy);await page.evaluate(()=>{window.panel=window.host.innerPanel});
 await page.waitForTimeout(600);
 const shot=async n=>{await noOverflow(page);assert.equal(await page.evaluate(()=>window.host.innerPanel.tab),n==='5-done'?'dashboard':'setup',n)};
 await shot('0-welcome');await page.locator('.setup-later').click();await page.locator('.setup-resume').waitFor();assert.equal(await page.evaluate(()=>window.host.innerPanel.tab),'dashboard');await page.locator('.setup-resume button').click();await page.locator('.setup-assistant').waitFor();
 await page.locator('.setup-next').click();await shot('1-people');
 await page.locator('.setup-add input').fill('Mia');await page.locator('.setup-add button').click();await shot('1b-people');
 await page.locator('.setup-next').click();await shot('2-modules');
 if(process.env.ALLTAGSHUB_CAPTURE==='1'){const folder=new URL('../assets/screenshots/',import.meta.url);await mkdir(folder,{recursive:true});await page.setViewportSize({width:430,height:1000});await page.screenshot({path:new URL(lang+'-setup-mobile.png',folder).pathname,scale:'css',animations:'disabled'});await page.setViewportSize({width:390,height:844})}
 await page.locator('.setup-next').click();await shot('3-tasks');
 await page.locator('.setup-chip').nth(7).click();await shot('3b-tasks');
 await page.locator('.setup-next').click();await page.locator('.setup-field select').first().selectOption('DE-NW');
 // Who owns which calendar is asked right here, so the plan and the room display know it from the start.
 const owners=page.locator('.setup-owners select');assert.equal(await owners.count(),3);await owners.nth(1).selectOption('calendar.arbeit');await shot('4b-owners');
 if(process.env.ALLTAGSHUB_CAPTURE==='1'){await page.setViewportSize({width:430,height:1000});await page.evaluate(()=>scrollTo(0,0))}
 if(process.env.ALLTAGSHUB_CAPTURE==='1')await page.screenshot({path:new URL('../assets/screenshots/'+lang+'-setup-calendars.png',import.meta.url).pathname,scale:'css',animations:'disabled'});
 for(const width of [320,390]){await page.setViewportSize({width,height:844});await noOverflow(page)}
 await shot('4-calendar');
 await page.locator('.setup-next').click();await page.waitForTimeout(800);await shot('5-done');
 const cfg=await page.evaluate(()=>window.calls.filter(c=>c.payload?.action==='configure').map(c=>({people:c.payload.people.map(p=>p.name+'|'+p.entity),tasks:c.payload.tasks.map(t=>t.name+'|'+t.count+'/'+t.every),prefs:Object.fromEntries(Object.entries(c.payload.preferences).filter(([k])=>/enabled|holiday|guide/.test(k)))})));
 assert.equal(cfg.length,1);assert.deepEqual(cfg[0].people,['Alex|person.alex','Sam|person.sam','Mia|']);assert.equal(cfg[0].tasks.length,7);assert.ok(cfg[0].tasks.includes((lang==='de'?'Küche aufräumen':'Tidy the kitchen')+'|7/1'));assert.equal(cfg[0].prefs.guide_done,true);assert.equal(cfg[0].prefs.holiday_region,'DE-NW');assert.equal(cfg[0].prefs.pantry_enabled,false);
 assert.deepEqual(await page.evaluate(()=>window.calls.filter(c=>c.payload?.action==='save').map(c=>c.payload.layout.calendars?.ids).pop()),['calendar.arbeit']);
 // The first steps follow the chosen modules: shopping and meals are on, pantry and finance are off.
 const first=page.locator('.first-steps');await first.waitFor();
 assert.equal(await first.locator('.first-steps-list .first-step').count(),3,'only the next three steps are shown');
 await first.locator('.first-steps-all>summary').click();
 const ids=await first.locator('.first-steps-all .first-step').evaluateAll(x=>x.map(n=>n.dataset.firstStep));
 for(const id of ['availability','tasks','shop-item','meal','recipe'])assert.ok(ids.includes(id),id);
 for(const id of ['pantry','finance','vehicle','family','mission'])assert.equal(ids.includes(id),false,id);
 await noOverflow(page);
 if(process.env.ALLTAGSHUB_CAPTURE==='1'){await first.locator('.first-steps-all>summary').click();await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:new URL('../assets/screenshots/'+lang+'-first-steps.png',import.meta.url).pathname});await first.locator('.first-steps-all>summary').click()}
 await first.locator('.first-steps-all [data-first-step="shop-item"]').click();
 await page.waitForFunction(()=>window.host.innerPanel.tab==='shopping'&&window.host.innerPanel.shadowRoot.activeElement?.closest('.shopping-quick'));
 await page.evaluate(()=>{const p=window.host.innerPanel;p.data.shopping=[{id:'milk',name:'Milch',quantity:1,unit:'pcs',category:'dairy',done:false}];p.tab='dashboard';p.render()});
 assert.equal(await page.locator('.first-steps-all [data-first-step="shop-item"]').getAttribute('data-ready'),'true','a real entry completes the step');
 await page.locator('[data-first-steps-hide]').click();assert.equal(await page.locator('.first-steps').count(),0);
 assert.equal(await page.evaluate(()=>window.calls.filter(c=>c.payload?.action==='configure').length),1,'first steps never write');
 assert.deepEqual(errors,[]);
  await page.close();
 });

 // 0.88: the live wall editor works on the settings draft and offers the same actions by pointer, touch and keyboard.
 async function openSettingsPanel(page,lang,extra={},states={}){
  await page.goto(url);
  await page.evaluate(async({fixture,lang,extra,states})=>{
   await import('/panel.js');const h=document.createElement('haushalt-planer-panel-v049');
   const day=fixture.today,data={...structuredClone(fixture),people:[{id:'a',name:'Alex',days:[0,1,2,3,4,5,6]},{id:'s',name:'Sam',days:[0,1,2,3,4,5,6]}],self_person:'a',
    rows:[{id:'w1',name:lang==='de'?'Küche aufräumen':'Tidy the kitchen',date:day,person:'a',minutes:5,done:false},{id:'w2',name:lang==='de'?'Wäsche aufhängen':'Hang up the laundry',date:day,person:'s',minutes:10,done:false}],
    shopping:[{id:'x1',name:lang==='de'?'Milch':'Milk',quantity:'2 l',done:false,list_id:''}],today_meals:{items:[{id:'m',title:lang==='de'?'Kürbissuppe':'Pumpkin soup',slot:'lunch'}],total:1},
    preferences:{...fixture.preferences,guide_done:true,challenges_enabled:true,rewards_enabled:true,shopping_enabled:true,meals_enabled:true,...extra},
    access:{role:'admin',managed:false,restricted:false,others:true,person_id:'a',actions:['configure','toggle']}};
   let points=3;window.calls=[];
   h.hass={user:{id:'live-fixture',is_admin:true},locale:{language:lang},themes:{darkMode:false},states,services:{notify:{}},config:{time_zone:'Europe/Berlin'},callWS:async v=>{
    window.calls.push(structuredClone(v));const p=v.payload||{};const own=window.answer?.(v,data);if(own!==undefined)return own;
    if(v.type.endsWith('/get'))return structuredClone(data);
    if(v.type.endsWith('/change')&&p.action==='configure'){Object.assign(data.preferences,p.preferences);if(window.answer&&p.tasks)data.tasks=structuredClone(p.tasks);data.revision++;return structuredClone(data)}
    if(v.type.endsWith('/reward')){if(p.action==='adjust'){points+=p.amount;data.revision++}return {revision:data.revision,available:points,earned:points,spent:0,rewards:[],redemptions:[],adjustments:[]}}
    if(v.type.endsWith('/dashboard'))return {start:'dashboard',order:[],visible:[],person:'',...(Object.keys(states).length?{calendars:{ids:Object.keys(states),kinds:{},dashboard:true,people:{}}}:{})};
    if(v.type.endsWith('/wall'))return {pin:false,wait:0};
    return {items:[],total:0}}};
   document.getElementById('mount').append(h);window.host=h},{fixture,lang,extra,states});
  await page.waitForFunction(()=>window.host.innerPanel?.data&&!window.host.innerPanel.busy);
  await page.evaluate(()=>{window.panel=window.host.innerPanel;window.panel.openSettings('edit-general')});await openAreas(page)
 }
 const openGroup=async(page,key)=>{const group=page.locator('[data-settings-group="'+key+'"]');if(await group.getAttribute('open')===null)await group.locator(':scope > summary').click();return group};
 for(const lang of ['de','en'])for(const phone of [false,true])await test(lang+' 0.88 live wall editor '+(phone?'phone':'desktop'),async()=>{
  const page=await browser.newPage({viewport:phone?{width:390,height:844}:{width:1280,height:900},hasTouch:phone,isMobile:phone});
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  try{
   await openSettingsPanel(page,lang);
   const wall=await openGroup(page,'wall');
   await wallPages(wall,'default');await wall.locator('.wall-setup-preview .wall-card').first().waitFor({state:'attached'});
   await wall.locator('[data-wall-live]').click();
   const editor=page.locator('dialog.wall-editor');await editor.waitFor();
   const layout=()=>page.evaluate(()=>window.panel.draft.preferences.wall_layout||{});
   const card=id=>editor.locator('[data-wall-item="'+id+'"]');
   assert.equal(await card('progress').count(),0);
   await editor.locator('[data-wall-show="wall_progress"]').check();await card('progress').waitFor();
   assert.equal(await page.evaluate(()=>window.panel.draft.preferences.wall_progress),true);
   const place=async id=>card(id).evaluate(n=>n.closest('.wall-side')?'side':'main');
   const from=await place('shopping'),target=from==='side'?'.wall-main':'.wall-side';
   // Pointer: drag a card into the other area. Phones use real touch events.
   await card('shopping').scrollIntoViewIfNeeded();
   const a=await card('shopping').boundingBox(),b=await editor.locator('.wall-stage '+target+', '+target).first().boundingBox();
   const start=[a.x+a.width/2,a.y+a.height/2],end=[b.x+b.width/2,Math.min(b.y+b.height-6,b.y+b.height*.8)];
   if(phone){
    const cdp=await page.context().newCDPSession(page),touch=(type,p)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:p?[{x:p[0],y:p[1]}]:[]});
    await touch('touchStart',start);await touch('touchMove',[(start[0]+end[0])/2,(start[1]+end[1])/2]);await touch('touchMove',end);await touch('touchEnd');await cdp.detach();
   }else{await page.mouse.move(...start);await page.mouse.down();await page.mouse.move((start[0]+end[0])/2,(start[1]+end[1])/2,{steps:4});await page.mouse.move(...end,{steps:4});await page.mouse.up()}
   await page.waitForFunction(from=>{const n=window.panel.shadowRoot.querySelector('dialog.wall-editor [data-wall-item="shopping"]');return n&&(n.closest('.wall-side')?'side':'main')!==from},from);
   assert.equal((await layout()).zones.shopping,from==='side'?'main':'side');
   await editor.locator('[data-wall-undo]').click();assert.equal(await place('shopping'),from);
   // Keyboard: size and hide work without a pointer.
   await card('shopping').focus();await page.keyboard.press('+');
   assert.equal((await layout()).card_sizes?.shopping,'large');
   await card('shopping').focus();await page.keyboard.press('Delete');
   assert.equal(await card('shopping').count(),0);assert.equal(await page.evaluate(()=>window.panel.draft.preferences.wall_shopping),false);
   await editor.locator('[data-wall-undo]').click();await card('shopping').waitFor();
   // Tasks on the wall picture are never ticked off from the editor.
   assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/change')).length),0);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   if(process.env.ALLTAGSHUB_CAPTURE==='1')await page.screenshot({path:new URL('../assets/screenshots/'+lang+'-wall-live-editor'+(phone?'-mobile':'')+'.png',import.meta.url).pathname,animations:'disabled'});
   await editor.locator('[data-wall-done]').click();await editor.waitFor({state:'detached'});
   assert.equal(await page.evaluate(()=>window.panel.settingsDirty()),true);
   await page.evaluate(()=>window.panel.shadowRoot.querySelector('[data-action="save"]').click());
   await page.waitForFunction(()=>window.calls.some(v=>v.payload?.action==='configure'));
   const saved=await page.evaluate(()=>window.calls.find(v=>v.payload?.action==='configure').payload.preferences);
   assert.equal(saved.wall_progress,true);assert.equal(saved.wall_layout.card_sizes.shopping,'large');
   assert.deepEqual(errors,[]);
  }finally{await page.close()}
 });
 // 0.90.4: the switch of the pets page was missing here. Every area of the assistant needs one, and the search finds it while it is off.
 for(const lang of ['de','en'])for(const phone of [false,true])await test(lang+' 0.90 every module has its switch '+(phone?'phone':'desktop'),async()=>{
  const page=await browser.newPage({viewport:phone?{width:390,height:844}:{width:1280,height:900},hasTouch:phone,isMobile:phone}),errors=[];page.setDefaultTimeout(8000);page.on('pageerror',e=>errors.push(String(e)));const de=lang==='de';
  try{
   const own=['medicine','pets','cycle','todos','messages','connected'],all=[...[...(await readFile(new URL('../custom_components/haushalt_planer/static/setup-ui.js',import.meta.url),'utf8')).matchAll(/'([a-z]+_enabled)'/g)].map(x=>x[1])];assert.ok(all.length>=16);
   await openSettingsPanel(page,lang,Object.fromEntries(own.map(k=>[k+'_enabled',false])));
   const group=page.locator('[data-settings-group="modules"]');await group.waitFor();
   assert.deepEqual(await page.evaluate(keys=>keys.filter(k=>window.panel.shadowRoot.querySelectorAll('[data-settings-group="modules"] .module-settings [data-pref="'+k+'"]').length!==1),[...new Set(all)]),[],'every area has exactly one switch');
   const field=page.locator('[data-settings-search]'),results=page.locator('.settings-result:visible');
   for(const [word,key] of [[de?'hund':'dog','pets'],[de?'läufig':'heat','pets'],[de?'tabletten':'pills','medicine'],['chat','messages']]){
    await field.fill(word);const hit=results.filter({hasText:de?'Ausgeschaltet · Hier einschalten':'Switched off · Switch it on here'}).first();await hit.click();
    await page.waitForFunction(k=>{const n=window.panel.shadowRoot.querySelector('[data-pref="'+k+'"]'),r=n?.closest('label').getBoundingClientRect();return n?.checkVisibility()&&r.bottom>0&&r.top<innerHeight},key+'_enabled');
   }
   const pets=group.locator('label:has([data-pref="pets_enabled"])');assert.match((await pets.innerText()).trim(),de?/^Haustiere$/:/^Pets$/);await pets.click();
   assert.equal(await page.evaluate(()=>window.panel.draft.preferences.pets_enabled),true);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await page.evaluate(()=>window.panel.shadowRoot.querySelector('[data-action="save"]').click());await page.waitForFunction(()=>window.calls.some(v=>v.payload?.action==='configure'));
   assert.equal(await page.evaluate(()=>window.calls.find(v=>v.payload?.action==='configure').payload.preferences.pets_enabled),true);
   // The whole way a person takes: menu, page, first pet, then the card for the start page.
   await page.waitForFunction(()=>!window.panel.busy&&window.panel.data.preferences.pets_enabled===true);await page.locator('dialog.app-dialog-success button').last().click();await route(page,'pets');
   await page.locator('[data-pet-add]').first().waitFor();assert.ok(await page.locator('[data-pet-add]').first().isVisible());
   await route(page,'edit-general');const wall=await openGroup(page,'wall');await wallPages(wall,'default');await wall.locator('[data-wall-live]').click();await page.locator('dialog.wall-editor [data-wall-show="wall_pets"]').first().waitFor({state:'attached'});
   assert.deepEqual(errors,[]);
  }finally{await page.close()}
 });
 // 0.88: every setting can be found by an everyday word and is reached with one click.
 for(const lang of ['de','en'])for(const phone of [false,true])await test(lang+' 0.88 settings search '+(phone?'phone':'desktop'),async()=>{
  const page=await browser.newPage({viewport:phone?{width:390,height:844}:{width:1280,height:900},hasTouch:phone,isMobile:phone}),errors=[];page.on('pageerror',e=>errors.push(String(e)));const de=lang==='de';
  try{
   await openSettingsPanel(page,lang,{vehicles_enabled:true});
   const field=page.locator('[data-settings-search]'),results=page.locator('.settings-result:visible');await field.waitFor();
   assert.equal(await results.count(),0);
   assert.deepEqual(await page.locator('[data-settings-group]').evaluateAll(nodes=>nodes.filter(n=>!n.querySelector(':scope>summary small')?.textContent.trim()).map(n=>n.dataset.settingsGroup)),[],'every group explains itself in one sentence');
   const find=async(word,selector)=>{await field.fill(word);await results.first().waitFor();assert.ok(await results.count()<=8);await results.first().click();await page.waitForFunction(s=>{const n=window.panel.shadowRoot.querySelector(s);if(!n?.checkVisibility())return false;const r=n.getBoundingClientRect();return r.bottom>0&&r.top<innerHeight},selector);assert.equal(await results.count(),0)};
   await find('pin','[data-wall-pin]');
   await find(de?'ferien':'school holidays','[data-pref="holiday_region"]');
   await find(de?'bildschirmschoner':'screensaver','select[data-wall-set="idle"]');
   await find(de?'bonus':'bonus','details[data-part="bonus"][open]');
   await field.fill('zzzz');assert.equal(await results.count(),0);assert.ok(await page.locator('.settings-search').getByText(de?'Nichts gefunden':'Nothing found').isVisible());
   await page.evaluate(()=>window.panel.render());assert.equal(await page.evaluate(()=>window.panel.settingsDirty()),false,'searching changes nothing');
   await field.fill(de?'kalender':'calendar');await results.first().waitFor();await field.scrollIntoViewIfNeeded();
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   if(process.env.ALLTAGSHUB_CAPTURE==='1'&&!phone){await page.evaluate(()=>window.scrollTo(0,0));await page.screenshot({path:new URL('../assets/screenshots/'+lang+'-settings-search.png',import.meta.url).pathname,animations:'disabled'})}
   assert.deepEqual(errors,[]);
  }finally{await page.close()}
 });

 // Fields and their labels keep the same distance everywhere, open disclosures included.
 for(const lang of ['de','en'])await test(lang+' 0.88 spacing between labels, fields and dropdowns',async()=>{
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  try{
   await openSettingsPanel(page,lang);
   for(const tab of ['settings','meals','recipes','shopping','task']){
    if(tab!=='settings')await page.evaluate(tab=>{const p=window.panel;p.draft=null;p.tab=tab;p.render()},tab);
    await page.waitForFunction(()=>!window.panel.busy);await page.evaluate(()=>{for(const d of window.panel.shadowRoot.querySelectorAll('main details'))d.open=true});
    const wrong=await page.evaluate(()=>{const out=[];for(const c of window.panel.shadowRoot.querySelectorAll('main label>select,main label>textarea,main label>input:not([type=checkbox],[type=radio],[type=hidden],[type=file],[type=color],[type=range])')){
      if(!c.checkVisibility())continue;const label=c.parentElement,text=[...label.childNodes].find(n=>n!==c&&n.textContent.trim()&&(n.compareDocumentPosition(c)&4));if(!text)continue;
      const r=document.createRange();r.selectNodeContents(text);const a=r.getBoundingClientRect(),b=c.getBoundingClientRect();if(!a.width||a.bottom>b.top+8)continue;const gap=b.top-a.bottom;if(gap<3||gap>12)out.push([label.textContent.trim().slice(0,30),Math.round(gap)]);
      const next=label.nextElementSibling;if(next?.checkVisibility()&&/^(LABEL|SELECT|BUTTON|DETAILS)$/.test(next.tagName)){const n=next.getBoundingClientRect(),l=label.getBoundingClientRect();if(n.top>=b.bottom-1&&n.top-l.bottom<4&&n.top-b.bottom<8)out.push([label.textContent.trim().slice(0,30),'next',Math.round(n.top-b.bottom)])}}
     return out});
    assert.deepEqual(wrong,[],tab);
   }
  }finally{await page.close()}
 });

 // Wall display: own picture, calendar-only view, profile choice next to Exit.
 for(const lang of ['de','en'])await test(lang+' 0.88 wall background, calendar view and profile choice',async()=>{
  const page=await browser.newPage({viewport:{width:1280,height:800},timezoneId:'Europe/Berlin'}),errors=[];page.on('pageerror',e=>errors.push(String(e)));const de=lang==='de';
  try{
   await page.clock.install({time:new Date('2026-11-29T10:20:00')});
   await openSettingsPanel(page,lang,{wall_calendar:true,wall_idle:0});
   await page.evaluate(async({de})=>{
    const p=window.panel,tr=(a,b)=>de?a:b,cal=(id,name)=>({entity_id:id,state:'off',attributes:{friendly_name:name}});
    window.pictures=[];window.reads=[];const old=p._hass.callWS;
    const shot=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#9cc4d8');g.addColorStop(.55,'#dfe9e2');g.addColorStop(1,'#7f9c74');x.fillStyle=g;x.fillRect(0,0,w,h);x.fillStyle='#5f7f62';x.beginPath();x.moveTo(0,h*.75);x.quadraticCurveTo(w*.3,h*.5,w*.6,h*.72);x.quadraticCurveTo(w*.8,h*.85,w,h*.6);x.lineTo(w,h);x.lineTo(0,h);x.fill();return c.toDataURL('image/jpeg').split(',')[1]};
    const at=(day,time)=>'2026-11-'+day+'T'+time+':00+01:00';
    const events=[{calendar:'calendar.alex',summary:tr('Zahnarzt','Dentist'),start:at(29,'11:00'),end:at(29,'12:00')},{calendar:'calendar.sam',summary:tr('Fußball','Football'),start:at(29,'15:00'),end:at(29,'16:30')},{calendar:'calendar.family',summary:tr('Adventskaffee','Advent coffee'),start:at(29,'14:00'),end:at(29,'16:00')},{calendar:'calendar.family',summary:'Secret gift',start:at(29,'18:00'),end:at(29,'19:00'),hide:['everyone']},{calendar:'calendar.sam',summary:tr('Schulausflug','School trip'),start:'2026-11-27',end:'2026-11-28'},{calendar:'calendar.sam',summary:tr('Musikschule','Music lesson'),start:at(23,'16:00'),end:at(23,'17:00')},{calendar:'calendar.alex',summary:tr('Yoga','Yoga'),start:at(24,'18:30'),end:at(24,'19:30')},{calendar:'calendar.family',summary:tr('Essen bei Oma','Dinner at Grandma’s'),start:at(25,'17:30'),end:at(25,'19:30')},{calendar:'calendar.alex',summary:tr('Elternabend','Parents’ evening'),start:at(26,'19:30'),end:at(26,'21:00')},{calendar:'calendar.family',summary:tr('Plätzchen backen','Baking cookies'),start:at(28,'10:00'),end:at(28,'12:00')}];
    const hass={...p._hass,states:{'calendar.alex':cal('calendar.alex','Alex'),'calendar.sam':cal('calendar.sam','Sam'),'calendar.family':cal('calendar.family',tr('Familie','Family'))},callWS:async v=>{
     const x=v.payload||{};
     if(v.type.endsWith('/calendar_read')){window.reads.push(structuredClone(x));return {events:events.filter(e=>x.calendars.includes(e.calendar)&&!(x.wall_view&&e.hide)),failed:[]}}
     if(v.type.endsWith('/wall')){
      const list=()=>({items:window.pictures.map(id=>({id,thumb:shot(160,100)}))});
      if(x.action==='background_list')return list();
      if(x.action==='background_add'){window.uploaded=x.image;window.pictures.push('a'.repeat(64));return {...list(),id:'a'.repeat(64)}}
      if(x.action==='background_read')return {image:shot(1280,800)};
      if(x.action==='verify')return {ok:x.pin==='2468',wait:0};
      if(x.action==='status')return {pin:true,wait:0};
     }
     return old(v)}};window.host.hass=hass;
    p.dashboardLayout={...p.dashboardDefault(),calendars:{ids:Object.keys(hass.states),kinds:{},dashboard:true,people:{}}};
   },{de});
   const wall=await openGroup(page,'wall');
   // Upload: the browser shrinks the picture, the settings only keep its name.
   await wallPages(wall,'default','look');const picker=wall.locator('.wall-background-picker');await picker.locator('[data-wall-background-mode]').selectOption('image');
   const png=Buffer.from((await page.evaluate(()=>{const c=document.createElement('canvas');c.width=3200;c.height=2000;c.getContext('2d').fillRect(0,0,9,9);return c.toDataURL('image/png').split(',')[1]})),'base64');
   await picker.locator('[data-wall-background-upload]').setInputFiles({name:'holiday.png',mimeType:'image/png',buffer:png});
   await picker.locator('[data-wall-background-image][aria-pressed=true]').waitFor();
   assert.equal(await page.evaluate(async()=>{const i=new Image();i.src='data:image/jpeg;base64,'+window.uploaded;await i.decode();return i.naturalWidth}),2560);
   assert.deepEqual(await page.evaluate(()=>window.panel.draft.preferences.wall_background),{mode:'image',image:'a'.repeat(64),dim:30});
   // Calendar only, chosen in the live editor.
   await wall.locator('[data-wall-back]').click();await wall.locator('[data-wall-live]').click();const editor=page.locator('dialog.wall-editor');await editor.waitFor();
   await editor.locator('[data-wall-choice="calendar"]').click();await editor.locator('.wall-calendar').waitFor();
   await editor.locator('[data-wall-calendar-owner="calendar.alex"]').selectOption('a');await editor.locator('[data-wall-calendar-owner="calendar.sam"]').selectOption('s');
   const view=await page.evaluate(()=>window.panel.draft.preferences.wall_calendar_view);assert.equal(view.mode,'calendar');assert.equal(view.calendars['calendar.alex'],'a');assert.equal(view.calendars['calendar.sam'],'s');
   await editor.locator('.wall-cal-event').filter({hasText:de?'Zahnarzt':'Dentist'}).first().waitFor();assert.equal(await editor.getByText('Secret gift').count(),0,'the preview shows what the wall will show');
   await editor.locator('[data-wall-done]').click();await editor.waitFor({state:'detached'});
   await page.evaluate(()=>window.panel.shadowRoot.querySelector('[data-action="save"]').click());await page.waitForFunction(()=>window.calls.some(v=>v.payload?.action==='configure'));await page.waitForFunction(()=>!window.panel.busy);
   // The running display.
   await page.evaluate(()=>{const p=window.panel;Element.prototype.requestFullscreen=async()=>{};p.shadowRoot.querySelector('dialog[open] [data-dialog-confirm]')?.click();p.draft=null;p.data.preferences.wall_profiles=[{id:'kids',name:'Kids',accessibility:{privacy:'discreet'}},{id:'hall',name:'Hall',accessibility:{}}];p.tab='dashboard';p.render()});
   await page.locator('.wall-launch').click();const live=page.locator('.wall');await live.locator('.wall-calendar').waitFor();
   const press=selector=>page.evaluate(s=>window.panel.shadowRoot.querySelector('.wall '+s).click(),selector),range=()=>live.locator('.wall-calendar').getAttribute('data-wall-calendar');
   await live.locator('.wall-cal-event').filter({hasText:de?'Zahnarzt':'Dentist'}).first().waitFor();await page.waitForFunction(()=>window.panel.shadowRoot.querySelector('.wall[data-wall-picture=true]'));
   assert.equal(await live.locator('.wall-cal-person').count(),3,'two people and everyone');assert.equal(await live.locator('.wall-person').count(),0,'no cards in the calendar view');
   if(process.env.ALLTAGSHUB_CAPTURE==='1')await page.screenshot({path:new URL('../assets/screenshots/'+lang+'-wall-calendar.png',import.meta.url).pathname,animations:'disabled'});
   await press('[data-wall-focus="cal-day"]');assert.equal(await range(),'day');
   await live.locator('.wall-cal-event').filter({hasText:de?'Fußball':'Football'}).waitFor();if(process.env.ALLTAGSHUB_CAPTURE==='1')await page.screenshot({path:new URL('../assets/screenshots/'+lang+'-wall-calendar-day.png',import.meta.url).pathname,animations:'disabled'});
   await page.evaluate(()=>[...window.panel.shadowRoot.querySelectorAll('.wall .wall-cal-person')].find(n=>n.textContent.includes('Sam')).click());assert.equal(await live.locator('.wall-cal-event').filter({hasText:de?'Fußball':'Football'}).count(),0);assert.ok(await live.locator('.wall-cal-event').filter({hasText:de?'Zahnarzt':'Dentist'}).count());
   await press('[data-wall-focus="cal-month"]');assert.equal(await range(),'month');assert.ok(await page.evaluate(()=>window.reads.every(x=>(x.days??7)<=42)&&window.reads.at(-1).wall_view===true));
   // The profile choice sits in one row with Exit. Showing more needs the PIN, showing less does not.
   const pick=live.locator('.wall-session .wall-display-pick'),value=()=>page.evaluate(()=>window.panel.wallProfileId||'');
   const place=await live.locator('.wall-session').evaluate(n=>{const a=n.querySelector('.wall-display-choice').getBoundingClientRect(),b=n.querySelector('.wall-exit').getBoundingClientRect();return {middle:Math.abs(a.top+a.height/2-b.top-b.height/2),gap:Math.max(b.left-a.right,a.left-b.right)}});assert.ok(place.middle<=2&&place.gap>=6&&place.gap<=24,JSON.stringify(place));
   await pick.selectOption('kids');assert.equal(await value(),'kids');
   await pick.selectOption('hall');await live.locator('.wall-pin').waitFor();assert.equal(await value(),'kids');
   for(const digit of '2468')await page.evaluate(d=>[...window.panel.shadowRoot.querySelectorAll('.wall-pin-keys button')].find(b=>b.textContent.trim()===d).click(),digit);await page.evaluate(()=>window.panel.shadowRoot.querySelector('.wall-pin-keys button:last-child').click());await page.waitForFunction(()=>window.panel.wallProfileId==='hall');assert.equal(await page.evaluate(()=>window.panel.wallMode),true,'the wall keeps running');
   await page.evaluate(()=>{window.panel.data.preferences.wall_profile_switch=false;window.panel.render()});assert.equal(await pick.count(),0);assert.ok(await live.locator('.wall-exit').count());
   // Cards on the same own picture.
   await page.evaluate(()=>{const p=window.panel;p.data.preferences.wall_calendar_view={mode:'cards'};p.render()});await live.locator('.wall-person').first().waitFor();
   if(process.env.ALLTAGSHUB_CAPTURE==='1')await page.screenshot({path:new URL('../assets/screenshots/'+lang+'-wall-background.png',import.meta.url).pathname,animations:'disabled'});
   assert.deepEqual(errors,[]);
  }finally{await page.close()}
 });

 // Drawn scenes, the captioned layout choice, pictures for diners and equal distances.
 // 0.89: appointments, dinner, shopping and chores for tomorrow on one card, planned with one tap.
 for(const lang of ['de','en'])for(const phone of [false,true])await test(lang+' 0.89 tomorrow at a glance '+(phone?'phone':'desktop'),async()=>{
  const page=await browser.newPage({viewport:phone?{width:390,height:844}:{width:1280,height:900},hasTouch:phone,isMobile:phone,timezoneId:'Europe/Berlin'}),errors=[];page.on('pageerror',e=>errors.push(String(e)));const de=lang==='de';
  try{
   await page.clock.install({time:new Date('2026-11-29T16:20:00+01:00')});
   await openSettingsPanel(page,lang,{pantry_enabled:true,recipes_enabled:true},{'calendar.family':{state:'off',attributes:{friendly_name:de?'Familie':'Family'}}});
   await page.evaluate(de=>{
    let busy=2,planned=false;window.tomorrowCalls=[];
    window.answer=(v,data)=>{const p=v.payload||{};data.access.actions=['configure','toggle','meal_add','shopping_add'];
     if(v.type.endsWith('/calendar_read')&&p.rolling){if(busy-->0)throw {code:'busy',message:'Calendar request already running'};return {events:[{calendar:'calendar.family',summary:de?'Training':'Football practice',start:'2026-11-30T17:00:00+01:00',end:'2026-11-30T18:00:00+01:00'},{calendar:'calendar.family',summary:'Later',start:'2026-12-02T17:00:00+01:00',end:'2026-12-02T18:00:00+01:00'}],failed:[]}}
     if(!v.type.endsWith('/home'))return;
     window.tomorrowCalls.push(p);
     if(p.action==='tomorrow_plan'){planned=true;data.revision++;return {planned:true,added:1}}
     const other=p.skip?.includes('r1'),dish=other?{recipe_id:'r2',title:de?'Kürbissuppe':'Pumpkin soup',minutes:35,servings:2,quick:false}:{recipe_id:'r1',title:de?'Spinatnudeln':'Spinach pasta',minutes:20,servings:2,quick:p.quick};
     return {date:'2026-11-30',revision:data.revision,vacation:false,meals:planned?[{id:'m9',slot:'dinner',title:dish.title,recipe_id:'r1',minutes:20}]:[],suggestion:planned?null:dish,more:!other,missing:[{name:de?'Sahne':'Cream',quantity:'200',unit:'ml',on_list:planned}],check:0,expiring:[{name:de?'Spinat':'Spinach',expiry:'2026-11-30',used:true}],tasks:[{id:'t1',name:de?'Müll rausbringen':'Take out the bins',person:'a',person_name:'Alex',minutes:5},{id:'t2',name:de?'Bad putzen':'Clean the bathroom',person:'',person_name:'',minutes:20}],open_today:1,away_tasks:0}};
    const p=window.panel;p.draft=null;p.tab='dashboard';p.load(true)},de);
   await page.waitForFunction(()=>!window.panel.busy);assert.equal(await page.locator('[data-tomorrow]').count(),0,'not before the evening');
   await page.clock.setFixedTime(new Date('2026-11-29T18:20:00+01:00'));await page.evaluate(()=>window.panel.render());assert.equal(await page.locator('main [data-tomorrow]').count(),0,'only on request');
   // Switched on the way a person does it: Customize start page, More, tick, cancel the untouched layout draft.
   const switchOn=async()=>{
    for(let i=0;i<20&&await page.evaluate(()=>window.panel.busy);i++)await page.clock.runFor(200);
    await page.getByRole('button',{name:de?'Startseite anpassen':'Customize start page'}).filter({visible:true}).first().click();await page.locator('[data-studio-focus=panel-more]').click();
    const box=page.locator('[data-studio-evening]');assert.equal(await box.isChecked(),false,'off until asked for');await box.check();
    await page.getByRole('button',{name:de?'Abbrechen':'Cancel',exact:true}).filter({visible:true}).first().click();await page.clock.runFor(300)};
   page.setDefaultTimeout(8000);await switchOn();
   const card=page.locator('main [data-tomorrow]');await card.waitFor();
   for(let i=0;i<14&&!await card.locator('[data-tomorrow-idea]').count();i++)await page.clock.runFor(500);
   await card.locator('[data-tomorrow-idea]').waitFor();
   const text=await card.innerText();for(const word of de?['Morgen im Blick','Training','17:00','Spinatnudeln','Sahne','Spinat','Müll rausbringen','Noch offen, wer es macht','Abends steht etwas an']:['Tomorrow at a glance','Football practice','17:00','Spinach pasta','Cream','Spinach','Take out the bins','Not assigned yet','Something is on in the evening'])assert.ok(text.includes(word),word);
   assert.ok(!text.includes('Later'));assert.equal(await page.evaluate(()=>window.tomorrowCalls.at(-1).quick),true,'an early evening appointment asks for a quick dish');
   assert.ok(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/calendar_read')&&v.payload.rolling).length)>=3,'a busy calendar is asked again');
   await noOverflow(page);await card.evaluate(n=>n.scrollIntoView({block:'center'}));
   if(process.env.ALLTAGSHUB_CAPTURE==='1')await page.screenshot({path:new URL('../assets/screenshots/'+lang+'-tomorrow'+(phone?'-phone':'')+'.png',import.meta.url).pathname,animations:'disabled'});
   await card.getByRole('button',{name:de?'Anderer Vorschlag':'Another suggestion'}).click();
   for(let i=0;i<8&&await card.locator('[data-tomorrow-idea="r2"]').count()===0;i++)await page.clock.runFor(400);
   assert.equal(await card.locator('[data-tomorrow-idea]').getAttribute('data-tomorrow-idea'),'r2');
   const go=card.locator('[data-tomorrow-go]');assert.equal(await go.innerText(),de?'Alles übernehmen':'Plan it all');assert.ok((await go.boundingBox()).height>=44);await go.click();
   for(let i=0;i<8&&await card.locator('.tomorrow-message').count()===0;i++)await page.clock.runFor(400);
   const sent=await page.evaluate(()=>window.tomorrowCalls.find(p=>p.action==='tomorrow_plan'));assert.equal(sent.recipe_id,'r2');assert.equal(sent.shop,true);assert.equal(sent.date,'2026-11-30');
   assert.match(await card.innerText(),de?/Eingeplant, der Einkauf steht auf der Liste/:/Planned, the shopping is on the list/);
   // An own arrangement keeps the evening card, unless it is switched off or the widget is placed.
   const shown=layout=>page.evaluate(layout=>{const p=window.panel,d=innerWidth<900?'mobile':'desktop';p.dashboardLayout={...(p.dashboardLayout||{order:[],visible:[],person:'',start:'dashboard'}),studio:{[d]:layout}};p.render();return p.shadowRoot.querySelectorAll('main [data-tomorrow]').length},layout);
   assert.equal(await shown([{id:'tasks',size:'l'}]),1);assert.equal(await shown([{id:'tasks',size:'l'},{id:'tomorrow',size:'l'}]),1,'never twice');await shown([{id:'tasks',size:'l'}]);
   // The next suggestion is still loading after planning. A redraw between press and release would swallow the click.
   const calls=()=>page.evaluate(()=>window.tomorrowCalls.length);for(let before=-1,i=0;i<8&&before!==(before=await calls());i++)for(let k=0;k<3;k++)await page.clock.runFor(400);
   for(let i=0;i<20&&await page.evaluate(()=>window.panel.busy);i++)await page.clock.runFor(200);
   const more=card.locator('details.row-more');await more.locator('summary').click();const hide=more.locator('[data-tomorrow-hide]');assert.equal(await hide.innerText(),de?'Ausblenden':'Hide');assert.equal(await hide.locator('svg').count(),1);await hide.click();
   assert.equal(await page.locator('main [data-tomorrow]').count(),0,'hidden at the card');await switchOn();await card.waitFor();
   page.setDefaultTimeout(5000);await page.getByRole('button',{name:de?'Startseite anpassen':'Customize start page'}).filter({visible:true}).first().click();
   await page.locator('[data-studio-focus=panel-more]').click();const evening=page.locator('[data-studio-evening]');assert.equal(await evening.isChecked(),true);await evening.uncheck();
   await page.getByRole('button',{name:de?'Abbrechen':'Cancel',exact:true}).filter({visible:true}).first().click();await page.clock.runFor(300);assert.equal(await page.locator('main [data-tomorrow]').count(),0,'switched off');
   assert.deepEqual(errors,[]);
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])await test(lang+' 0.89 tomorrow on the wall keeps private titles out',async()=>{
  const page=await browser.newPage({viewport:{width:1280,height:800},timezoneId:'Europe/Berlin'}),errors=[];page.on('pageerror',e=>errors.push(String(e)));const de=lang==='de';
  try{
   await page.clock.install({time:new Date('2026-11-29T18:20:00+01:00')});await openSettingsPanel(page,lang,{wall_tomorrow:true,wall_idle:0},{'calendar.family':{state:'off',attributes:{}}});
   await page.evaluate(()=>{Element.prototype.requestFullscreen=async()=>{};window.answer=(v,data)=>{const p=v.payload||{};data.access.actions=['configure','toggle','meal_add','shopping_add'];if(v.type.endsWith('/calendar_read'))return {events:[{calendar:'calendar.family',summary:'Secret party',start:'2026-11-30T12:00:00+01:00',end:'2026-11-30T13:00:00+01:00'}],failed:[]};if(v.type.endsWith('/home'))return {date:'2026-11-30',revision:data.revision,vacation:false,meals:[{id:'m',slot:'dinner',title:'Soup',recipe_id:'r',minutes:20}],suggestion:null,missing:[{name:'Cream',quantity:'1',unit:'',on_list:false}],check:0,expiring:[],tasks:[],open_today:0,away_tasks:0}};const p=window.panel;p.draft=null;p.tab='dashboard';p.data.access.actions=['configure','toggle','meal_add','shopping_add'];p.render();p.shadowRoot.querySelector('.wall-launch').click()});
   const card=page.locator('.wall [data-wall-widget=tomorrow]');await card.waitFor();for(let i=0;i<8&&!/Soup/.test(await card.innerText());i++)await page.clock.runFor(400);
   assert.match(await card.innerText(),/Secret party/);assert.equal(await card.locator('[data-tomorrow-go]').count(),1);
   // One more redraw of the page keeps the display standing and draws only the wall.
   const kept=await page.evaluate(()=>{const p=window.panel,sr=p.shadowRoot,main=sr.querySelector('main');main.dataset.kept='1';p.render();return [sr.querySelector('main')?.dataset.kept,!!sr.querySelector('.wall [data-wall-widget]'),sr.querySelectorAll('style[data-wall-mode]').length]});assert.deepEqual(kept,['1',true,1]);
   // Discreet mode keeps the time and hides what it is about, and nothing can be planned from there.
   await page.evaluate(()=>{const p=window.panel;p.data.preferences={...p.data.preferences,wall_accessibility:{...p.data.preferences.wall_accessibility,privacy:'discreet'}};p.render()});
   for(let i=0;i<8&&!/12:00/.test(await card.innerText());i++)await page.clock.runFor(400);
   assert.doesNotMatch(await card.innerText(),/Secret/);assert.match(await card.innerText(),/12:00/);assert.equal(await card.locator('[data-tomorrow-go]').count(),0);
   assert.deepEqual(errors,[]);
  }finally{await page.close()}
 });

 // 0.90.1: the look back on the year, every year around New Year's Eve.
 const yearData=de=>({year:2026,until:'2026-12-31',final:true,ready:true,
  household:{total:1284,months:[88,94,101,97,110,104,92,85,113,121,146,133],best:{date:'2026-11-14',count:14},first:'2026-01-02',goals:7,since:'',tasks:[{name:de?'Spülmaschine ausräumen':'Empty the dishwasher',count:212},{name:de?'Müll rausbringen':'Take out the bins',count:98},{name:de?'Bad putzen':'Clean the bathroom',count:51}]},
  personal:{total:412,months:[30,31,33,32,38,34,31,28,36,40,42,37],best:null,first:'2026-01-02',goals:7,since:'',tasks:[]},
  kitchen:{planned_days:246,cooked:131,recipes:38,top:{name:de?'Spinatnudeln':'Spinach pasta',count:17}},shopping:{count:96,cents:512340,store:{name:de?'Wochenmarkt':'Farmers market',count:41},item:{name:de?'Milch':'Milk',count:58}},vehicles:{stops:24,cents:153200,km:11840}});
 for(const lang of ['de','en'])for(const phone of [false,true])await test(lang+' 0.90 year in review '+(phone?'phone':'desktop'),async()=>{
  const page=await browser.newPage({viewport:phone?{width:390,height:844}:{width:1280,height:900},hasTouch:phone,isMobile:phone}),errors=[];page.on('pageerror',e=>errors.push(String(e)));const de=lang==='de';
  const capture=name=>process.env.ALLTAGSHUB_CAPTURE==='1'?page.screenshot({path:new URL('../assets/screenshots/'+lang+'-'+name+'.png',import.meta.url).pathname,animations:'disabled'}):null;
  try{
   await openSettingsPanel(page,lang);
   await page.evaluate(data=>{window.day='2026-12-30';window.yearCalls=0;window.year=data;window.answer=(v,d)=>{d.today=window.day;if(v.type.endsWith('/home')&&v.payload.action==='year_review'){window.yearCalls++;return structuredClone(window.year)}}},yearData(de));
   const open=async(day,tab='dashboard')=>{await page.evaluate(async([day,tab])=>{window.day=day;const p=window.panel;p.draft=null;p.tab=tab;await p.load(true);p.render()},[day,tab]);await page.waitForTimeout(80)};
   const card=page.locator('main [data-year-card]');
   for(const [day,tab,count] of [['2026-11-30','stats',0],['2026-12-30','dashboard',0],['2026-12-30','stats',1],['2027-01-07','dashboard',0],['2027-01-06','dashboard',1],['2026-12-31','dashboard',1]]){await open(day,tab);assert.equal(await card.count(),count,day+' '+tab)}
   const asked=await page.evaluate(()=>window.yearCalls);await page.evaluate(()=>{window.panel.render();window.panel.render()});assert.equal(await card.count(),1,'one card however often the page is drawn');assert.equal(await page.evaluate(()=>window.yearCalls),asked);
   assert.match(await card.innerText(),de?/Euer Jahr 2026/:/Your year together 2026/);await noOverflow(page);if(!phone)await capture('year-review-card');
   const start=card.locator('[data-year-open]');assert.ok((await start.boundingBox()).height>=44);await start.click();
   const story=page.locator('dialog.year-review');await story.waitFor();assert.match(await story.innerText(),de?/2026\s*Das war euer Jahr\./:/2026\s*That was your year together\./);
   await page.addScriptTag({path:new URL('../node_modules/axe-core/axe.min.js',import.meta.url).pathname});
   const seen=[],next=story.locator('.year-next');
   for(let i=0;i<12;i++){
    const id=await story.getAttribute('data-page');seen.push(id);await page.waitForTimeout(750);
    const state=await story.evaluate(n=>({wide:n.scrollWidth-n.clientWidth,stage:n.querySelector('.year-stage').scrollWidth-n.querySelector('.year-stage').clientWidth,focus:n.getRootNode().activeElement?.className}));assert.deepEqual([state.wide<=1,state.stage<=1],[true,true],id);assert.equal(state.focus,i?'year-head':'year-head',id);
    // axe measures against the page behind a modal dialog, so the contrast is worked out here: white text on the lightest spot of the gradient.
    const contrast=await story.evaluate(n=>{const c=getComputedStyle(n),rgb=k=>c.getPropertyValue(k).trim().match(/[0-9a-f]{2}/gi).map(x=>parseInt(x,16)/255),a=rgb('--glow'),b=rgb('--tone'),l=a.map((v,i)=>v*.6+b[i]*.4).map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4),text=[...n.querySelectorAll('.year-page,.year-page *')];
     return {ratio:1.05/(l[0]*.2126+l[1]*.7152+l[2]*.0722+.05),white:text.every(x=>getComputedStyle(x).color==='rgb(255, 255, 255)'),clear:text.filter(x=>!x.matches('.year-months i')).every(x=>getComputedStyle(x).backgroundColor==='rgba(0, 0, 0, 0)')}});
    assert.ok(contrast.ratio>=4.5,id+' '+contrast.ratio);assert.deepEqual([contrast.white,contrast.clear],[true,true],id);
    const bad=await page.evaluate(async()=>(await axe.run(document,{runOnly:{type:'rule',values:['button-name','list','listitem','definition-list','dlitem','empty-heading']}})).violations.map(v=>v.id+' '+v.nodes.map(n=>n.target.flat().join(' ')+' '+n.failureSummary).join()));assert.deepEqual(bad,[],id);
    if(!phone&&id==='months')await capture('year-review-'+id);
    if(id==='end')break;await next.click();
   }
   assert.deepEqual(seen,['start','tasks','months','habits','kitchen','shopping','car','end']);
   // Keys, swipe and tap do what the buttons do.
   await page.keyboard.press('ArrowLeft');assert.equal(await story.getAttribute('data-page'),'car');assert.match(await story.innerText(),de?/11\.840 km/:/11,840 km/);
   const box=await story.locator('.year-stage').boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;
   await page.mouse.move(x-60,y);await page.mouse.down();await page.mouse.move(x+60,y);await page.mouse.up();assert.equal(await story.getAttribute('data-page'),'shopping');await page.mouse.click(x,y);assert.equal(await story.getAttribute('data-page'),'car');
   // A change in the household does not close the story.
   await page.evaluate(()=>window.panel.render());assert.equal(await story.count(),1);await page.keyboard.press('Escape');await story.waitFor({state:'detached'});assert.equal(await page.evaluate(()=>window.panel.shadowRoot.activeElement?.dataset.yearOpen),'');
   // Hidden on the start page for this year, still in the statistics, and back next year.
   await card.locator('details.row-more>summary').click();await card.locator('[data-year-hide]').click();assert.equal(await card.count(),0);await open('2027-01-02');assert.equal(await card.count(),0);await open('2027-01-02','stats');assert.equal(await card.count(),1);
   await page.evaluate(()=>{window.year={...window.year,year:2027}});await open('2027-12-31');assert.equal(await card.count(),1,'comes back every year');
   // Nothing worth telling and somebody else's year: no card.
   await page.evaluate(()=>{window.year={...window.year,ready:false,year:2028}});await open('2028-12-31');assert.equal(await card.count(),0);
   assert.deepEqual(errors,[]);
  }finally{await page.close()}
 });
 await test('de 0.90 year in review leaves out what did not happen, for one person and long names',async()=>{
  const page=await browser.newPage({viewport:{width:320,height:568},hasTouch:true,isMobile:true});
  try{
   await openSettingsPanel(page,'de');
   const r=await page.evaluate(async()=>{const {reviewPages,reviewSeason}=await import('/year-review.js?v='+new URL([...performance.getEntriesByType('resource')].find(x=>x.name.includes('/year-review.js')).name).searchParams.get('v')),t=a=>a,p=window.panel;
    const personal={total:12,months:[0,0,0,0,0,0,0,0,0,0,0,12],best:null,first:'2026-12-01',goals:0,since:'2026-10-05',tasks:[{name:'Waschmaschinenflusensieb gründlich reinigen',count:3}]},pages=reviewPages(p,t,{year:2026,final:false,household:null,personal,kitchen:null,shopping:null,vehicles:null});
    return {ids:pages.map(x=>x.id),start:pages[0],habit:pages[2],seasons:['2026-12-01','2026-12-31','2027-01-31','2027-02-01','',undefined].map(d=>reviewSeason(d))}});
   assert.deepEqual(r.ids,['start','tasks','habits','end']);assert.equal(r.start.title,'Das war dein Jahr.');assert.equal(r.start.lines.length,2);assert.equal(r.habit.note[1],'5. Oktober');
   assert.deepEqual(r.seasons,[{year:2026,home:false,stats:true},{year:2026,home:true,stats:true},{year:2026,home:false,stats:true},null,null,null]);
   const data=yearData(true);data.household.tasks[0].name='Waschmaschinenflusensieb gründlich reinigen und trocknen';
   await page.evaluate(async data=>{window.answer=(v,d)=>{d.today='2026-12-31';if(v.type.endsWith('/home'))return data};const p=window.panel;p.draft=null;p.tab='dashboard';await p.load(true);p.render()},data);
   await page.locator('[data-year-open]').click();const story=page.locator('dialog.year-review');for(let i=0;i<8;i++){assert.ok(await story.evaluate(n=>[n,...n.querySelectorAll('.year-stage,.year-foot')].every(x=>x.scrollWidth-x.clientWidth<=1)),'page '+i);assert.ok((await story.locator('.year-next').boundingBox()).y+44<=568);await story.locator('.year-next').click()}
   await story.waitFor({state:'detached'});
   // A child gets the look back on the own dashboard, only with what they did themselves.
   await page.evaluate(async personal=>{window.answer=(v,d)=>{if(v.type.endsWith('/home'))return {year:2026,until:'2026-12-31',final:true,ready:true,household:null,personal,kitchen:null,shopping:null,vehicles:null};if(v.type.endsWith('/get'))return {today:'2026-12-31',revision:9,access:{role:'child',restricted:true,managed:false,person_id:'s',display_name:'Mila',actions:[],child_dashboard:'adventure'},preferences:{shopping_enabled:false},tasks:[],shopping:[],personal_week:{done:0,total:0}}};
    const p=window.panel;p._hass.user={id:'child-year-fixture',is_admin:false};await p.load(true);p.render()},{...data.household,goals:0,tasks:[{name:'Tisch decken',count:40}]});
   const card=page.locator('main.child-dashboard [data-year-card]');await card.waitFor();assert.match(await card.innerText(),/Dein Jahr 2026/);await card.locator('[data-year-open]').click();assert.match(await story.innerText(),/Das war dein Jahr/);
   for(let i=0;i<4;i++)await story.locator('.year-next').click();assert.match(await story.innerText(),/Danke\s*Mila/);await page.keyboard.press('Escape');await story.waitFor({state:'detached'});assert.equal(await card.locator('details').count(),0,'no menu that only gets in the way');
  }finally{await page.close()}
 });

 // 0.89: devices, lights and rewards in everyday words.
 const homeStates=de=>({'sensor.washer_status':{state:'running',attributes:{friendly_name:de?'Waschmaschine Status':'Washing machine status',options:['running','finished']}},'sensor.dryer_power':{state:'640',attributes:{friendly_name:de?'Trockner Leistung':'Dryer power',unit_of_measurement:'W',device_class:'power'}},'light.living':{state:'on',attributes:{friendly_name:de?'Wohnzimmer':'Living room'}},'light.hall':{state:'off',attributes:{friendly_name:de?'Flur':'Hallway'}},'media_player.kitchen':{state:'idle',attributes:{friendly_name:de?'Küche':'Kitchen'}},'tts.local':{state:'unknown',attributes:{friendly_name:'Piper'}},'switch.tv':{state:'off',attributes:{friendly_name:de?'Fernseher':'TV'}}});
 for(const lang of ['de','en'])for(const phone of [false,true])await test(lang+' 0.89 devices, lights and voice '+(phone?'phone':'desktop'),async()=>{
  const page=await browser.newPage({viewport:phone?{width:390,height:844}:{width:1280,height:1000},hasTouch:phone,isMobile:phone}),errors=[];page.on('pageerror',e=>errors.push(String(e)));const de=lang==='de';
  const capture=name=>process.env.ALLTAGSHUB_CAPTURE==='1'&&!phone?page.screenshot({path:new URL('../assets/screenshots/'+lang+'-'+name+'.png',import.meta.url).pathname,animations:'disabled'}):null;
  try{
   await openSettingsPanel(page,lang,{},homeStates(de));await page.evaluate(()=>{window.answer=v=>v.type.endsWith('/home')?{started:true}:undefined;window.panel.hass={...window.panel.hass,themes:{darkMode:false}}});
   // Found by an everyday word.
   await page.locator('[data-settings-search]').fill(de?'Waschmaschine':'washing machine');await page.locator('.settings-result:not([hidden])').first().click();
   const group=page.locator('[data-settings-group=home]');await group.locator('[data-device-task-add]').waitFor();await group.locator('[data-device-task-add]').click();
   const dialog=page.locator('.device-task-dialog');await dialog.waitFor();const field=k=>dialog.locator('[data-device-task="'+k+'"]');
   assert.equal(await field('entity').inputValue(),'sensor.washer_status','the likeliest device is chosen');assert.equal(await field('to').inputValue(),'finished');assert.equal(await field('name').inputValue(),de?'Wäsche aufhängen':'Hang up the laundry');assert.equal(await field('who').inputValue(),'@home');
   const fit=await dialog.evaluate(n=>({scroll:n.scrollWidth,client:n.clientWidth,box:n.offsetWidth,tall:[n.scrollHeight,n.clientHeight],wide:[...n.querySelectorAll('*')].filter(x=>x.getBoundingClientRect().right>n.getBoundingClientRect().left+n.clientWidth-20||x.scrollWidth>x.clientWidth+1&&x.clientWidth).map(x=>[x.localName,x.className,x.dataset.deviceTask||'',Math.round(x.getBoundingClientRect().width),x.scrollWidth,x.clientWidth].join(' '))}));assert.ok(fit.scroll<=fit.client+1,JSON.stringify(fit));for(const b of await dialog.locator('[data-device-kind]').all())assert.ok(await b.evaluate(n=>n.scrollWidth<=n.clientWidth+1&&n.getBoundingClientRect().height>=44));await capture('device-task');
   // A power reading asks for a limit in place of a state.
   await dialog.locator('[data-device-kind=dryer]').click();assert.equal(await field('entity').inputValue(),'sensor.dryer_power');assert.equal(await field('name').inputValue(),de?'Wäsche zusammenlegen':'Fold the laundry');
   await field('hold').fill('0');await dialog.locator('button[type=submit]').click();assert.match(await dialog.locator('[role=alert]').innerText(),/120/);await field('hold').fill('4');await field('below').fill('5');await field('who').selectOption('s');await dialog.locator('button[type=submit]').click();await dialog.waitFor({state:'detached'});
   await page.waitForFunction(()=>window.calls.some(v=>v.payload?.action==='configure'));const saved=await page.evaluate(()=>window.calls.findLast(v=>v.payload?.action==='configure').payload.tasks.at(-1));
   assert.deepEqual(saved.create_trigger,{kind:'below',entity:'sensor.dryer_power',below:5,hold:4});assert.equal(saved.event_only,true);assert.equal(saved.planned,true);assert.equal(saved.fixed,'s');assert.equal(saved.event_repeat,true);assert.equal(saved.event_notify,true);
   await page.waitForFunction(()=>!window.panel.busy);const done=page.locator('dialog.app-dialog button');if(await done.count())await done.last().click();
   await group.locator('[data-device-task-row]').waitFor();
   // Celebrations: off by default, names off by default.
   await group.locator('[data-celebration=enabled]').click();assert.equal(await group.locator('[data-celebration=names]').isChecked(),false);
   await group.locator('details[data-part="celebration-lights"]>summary').click();await group.locator('[data-celebration="lights:light.living"]').click();await group.locator('[data-celebration=tts]').selectOption('tts.local');await group.locator('details[data-part="celebration-speakers"]>summary').click();await group.locator('[data-celebration="speakers:media_player.kitchen"]').click();
   const c=await page.evaluate(()=>window.panel.draft.preferences.celebrations);assert.deepEqual([c.enabled,c.lights,c.tts,c.speakers,c.names,c.occasions],[true,['light.living'],'tts.local',['media_player.kitchen'],false,['day','reward']]);
   assert.equal(await page.locator('[data-settings-savebar]').isVisible(),true);await group.locator('[data-celebration-test]').click();assert.match(await group.locator('[data-home-devices=celebrations] [role=status]').innerText(),de?/zuerst speichern/:/save first/);
   await group.locator('[data-home-devices=celebrations]').evaluate(n=>n.scrollIntoView({block:'start'}));await capture('celebrations');await noOverflow(page);
   assert.equal(await group.locator('[data-pref=reward_events]').isChecked(),false,'names never leave Alltagshub without a choice');assert.deepEqual(errors,[]);
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])await test(lang+' 0.89 a reward unlocks a device for a while',async()=>{
  const page=await browser.newPage({viewport:{width:1280,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(String(e)));const de=lang==='de';
  try{
   await openSettingsPanel(page,lang,{child_rewards_enabled:true},homeStates(de));
   await page.evaluate(()=>{const shop={available:80,rewards:[],archived:[],requests:[],sessions:[],revision:1};window.rewardCalls=[];
    window.answer=v=>{if(!v.type.endsWith('/reward'))return;const p=v.payload;window.rewardCalls.push(p);if(p.action==='child_admin_add')shop.rewards=[{id:'r',title:p.title,cost:p.cost,kind:p.kind,device:p.device,device_minutes:p.device.minutes}],shop.sessions=[{id:'x',title:p.title,minutes:p.device.minutes,until:new Date(Date.now()+18*60000).toISOString()}];if(p.action==='child_admin_stop')shop.sessions=[];return structuredClone(shop)};
    const p=window.panel;p.draft=null;p.accessAdmin={revision:1,profiles:[{id:'live-fixture',name:'Alex',role:'admin',person_id:'a',modules:[]},{id:'kid',name:'Mia',role:'child',child_dashboard:'explorer',person_id:'s',modules:[]}],devices:[],people:[],modules:[]};p.render()});
   const panel=page.locator('[data-access-user=kid] .child-reward-panel');await panel.evaluate(n=>{for(let d=n;d;d=d.parentElement)if(d.localName==='details')d.open=true});await panel.getByRole('button',{name:de?'Belohnungen laden':'Load rewards'}).click();
   await panel.locator('input[maxlength="120"]').first().fill(de?'30 Minuten Fernsehen':'30 minutes of TV');const minutes=panel.locator('[data-reward-minutes]').first();assert.equal(await minutes.isVisible(),false);
   await panel.locator('[data-reward-device]').first().selectOption('switch.tv');assert.equal(await minutes.isVisible(),true);await minutes.fill('0');const add=panel.getByRole('button',{name:de?'Belohnung hinzufügen':'Add reward'});await add.click();assert.equal(await page.evaluate(()=>window.rewardCalls.some(p=>p.action==='child_admin_add')),false,'0 minutes are not accepted');
   await minutes.fill('30');await add.click();await panel.locator('.reward-running').waitFor();
   assert.deepEqual(await page.evaluate(()=>window.rewardCalls.find(p=>p.action==='child_admin_add').device),{entity:'switch.tv',minutes:30});assert.match(await panel.locator('.reward-running').innerText(),/18/);
   if(process.env.ALLTAGSHUB_CAPTURE==='1'){await panel.locator('.reward-running').evaluate(n=>n.scrollIntoView({block:'center'}));await page.screenshot({path:new URL('../assets/screenshots/'+lang+'-reward-device.png',import.meta.url).pathname,animations:'disabled'})}
   await panel.locator('[data-reward-stop]').click();await page.waitForFunction(()=>window.rewardCalls.some(p=>p.action==='child_admin_stop'&&p.id==='x'));await panel.locator('.reward-running').waitFor({state:'detached'});assert.deepEqual(errors,[]);
  }finally{await page.close()}
 });
 // A guest network behind a reward: parents store it with the switch, the child gets it while the time runs.
 const GUEST_QR='iVBORw0KGgoAAAANSUhEUgAAAPYAAAD2AQAAAADNaUdlAAAB5UlEQVR4nO2ZwY7iMBBEX7YjcWz+YD7F/Nn8WvNHneNIjWoPToC9sGhGWmItVoQi6uCyqa4um0k8GpdfD2F44298ZBypV0ArKJqyWaIEMKleze8Z3CQlB4UpLkfKNdPWde2B31/xZZrhMn2ynEwxHc/ANJ12w+8p3BI4z8tUy+kV8/8U/zqe5/W11Qvm/wHuKjDF15GizR6AFLvh92hc/cfy/oEx/AdtA5oUlkhh25dD8DdJ2aBBM4WSohUMwz8xxbVm+4uNs//lUq4FWy6T6gq9mt+T/Wv6WDsvywnOswvabvg9GpJ62gHKozy0lcAo/lM0SVJwE1IbyH+UWN6WAK08BvIfaOXCA5etqxiJv20teJNQK5cpBuJvinL1w4tJtSaiMfhDs8SSTfZR0LW0e/79/BV4XD7ikHQtHRS1THvh93D0/KlsWxBCSXl0R9r9/m/6kfDeCFYJ4TGCfnr9BlAeaxB1SSofx39WzqHE1k8N5P+9W9kaJKL/HIP4zx/nL1OUR28B/RmCP9CbrxTl6ubDOPrpZVseReux2dZD2SD8E8tWNMB6OTOS/jt/5Zale/4cw/9v+OUIPTMsJ5bP+V/P/z38Tv/bnYMl23XQ/vf/7v5NKg88LMFjkPw/vf+/e+P/Mf4bhzILsgIo6pkAAAAASUVORK5CYII=';
 for(const lang of ['de','en'])await test(lang+' 0.89.2 parents connect the guest Wi-Fi to a reward',async()=>{
  const page=await browser.newPage({viewport:{width:1280,height:1000}}),errors=[];page.setDefaultTimeout(8000);page.on('pageerror',e=>errors.push(String(e)));const de=lang==='de';
  try{
   await openSettingsPanel(page,lang,{child_rewards_enabled:true},{...homeStates(de),'switch.guest_wifi':{state:'off',attributes:{friendly_name:de?'Gäste-WLAN':'Guest Wi-Fi'}}});
   await page.evaluate(()=>{const shop={available:80,rewards:[],archived:[],requests:[],sessions:[],networks:{},revision:1};window.rewardCalls=[];
    window.answer=v=>{if(!v.type.endsWith('/reward'))return;const p=v.payload;window.rewardCalls.push(p);if(p.action==='child_admin_add')shop.rewards=[{id:'r',title:p.title,cost:p.cost,kind:p.kind,device:p.device,device_minutes:p.device.minutes}];if('network' in p)shop.networks=p.network.ssid?{[p.device.entity]:p.network.ssid}:{};return structuredClone(shop)};
    const p=window.panel;p.draft=null;p.accessAdmin={revision:1,profiles:[{id:'live-fixture',name:'Alex',role:'admin',person_id:'a',modules:[]},{id:'kid',name:'Mia',role:'child',child_dashboard:'explorer',person_id:'s',modules:[]}],devices:[],people:[],modules:[]};p.render()});
   const panel=page.locator('[data-access-user=kid] .child-reward-panel');await panel.evaluate(n=>{for(let d=n;d;d=d.parentElement)if(d.localName==='details')d.open=true});await panel.getByRole('button',{name:de?'Belohnungen laden':'Load rewards'}).click();
   await panel.locator('input[maxlength="120"]').first().fill(de?'1 Stunde Gäste-WLAN':'1 hour of guest Wi-Fi');const wifi=panel.locator('[data-reward-network]').first();assert.equal(await wifi.isVisible(),false);
   await panel.locator('[data-reward-device]').first().selectOption('light.hall');assert.equal(await wifi.isVisible(),false,'a lamp is no network');await panel.locator('[data-reward-device]').first().selectOption('switch.guest_wifi');assert.equal(await wifi.isVisible(),true);await panel.locator('[data-reward-minutes]').first().fill('60');
   await wifi.locator('summary').click();assert.equal(await wifi.locator('[data-network-remove]').isVisible(),false);await wifi.locator('[data-network=ssid]').fill(de?'Beispiel Gast':'Example guest');await wifi.locator('[data-network=password]').fill('short');
   const add=panel.getByRole('button',{name:de?'Belohnung hinzufügen':'Add reward'}),sent=()=>page.evaluate(()=>window.rewardCalls.filter(p=>p.action==='child_admin_add'));await add.click();assert.equal((await sent()).length,0,'a password needs 8 characters');
   await wifi.locator('[data-network=password]').fill('fictional-pass');
   if(process.env.ALLTAGSHUB_CAPTURE==='1'){await wifi.evaluate(n=>n.scrollIntoView({block:'center'}));await page.screenshot({path:new URL('../assets/screenshots/'+lang+'-reward-wifi-setup.png',import.meta.url).pathname,animations:'disabled'})}
   await add.click();await page.waitForFunction(()=>window.rewardCalls.some(p=>p.action==='child_admin_add'));assert.deepEqual((await sent())[0].network,{ssid:de?'Beispiel Gast':'Example guest',password:'fictional-pass',auth:'WPA',hidden:false});
   // Editing shows the stored name, never the password, and sends nothing new unless something was typed.
   await panel.getByRole('button',{name:de?'Bearbeiten':'Edit',exact:true}).click();const edit=panel.locator('.child-reward-confirm'),stored=edit.locator('[data-reward-network]');assert.match(await stored.innerText(),de?/Hinterlegt: Beispiel Gast/:/Stored: Example guest/);assert.equal(await stored.locator('[data-network=password]').inputValue(),'');
   await edit.getByRole('button',{name:de?'Speichern':'Save',exact:true}).click();await page.waitForFunction(()=>window.rewardCalls.some(p=>p.action==='child_admin_edit'));assert.equal(await page.evaluate(()=>'network' in window.rewardCalls.find(p=>p.action==='child_admin_edit')),false);
   await panel.getByRole('button',{name:de?'Bearbeiten':'Edit',exact:true}).click();await stored.locator('[data-network-remove]').check();assert.equal(await stored.locator('[data-network=ssid]').isVisible(),false);await edit.getByRole('button',{name:de?'Speichern':'Save',exact:true}).click();
   await page.waitForFunction(()=>window.rewardCalls.filter(p=>p.action==='child_admin_edit').length===2);assert.deepEqual(await page.evaluate(()=>window.rewardCalls.at(-1).network),{});await noOverflow(page);assert.deepEqual(errors,[]);
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])await test(lang+' 0.89.2 a child sees the guest Wi-Fi only while its reward runs',async()=>{
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true}),errors=[];page.on('pageerror',e=>errors.push(String(e)));const de=lang==='de';
  try{await openAI(page,lang,'dashboard');await page.evaluate(async([lang,qr])=>{
    const p=window.panel,{installExperienceUI}=await import('/experience-ui.js');installExperienceUI(p.constructor,lang);const de=lang==='de';p._hass.user={id:'child-wifi-fixture',is_admin:false};
    p.data={today:'2026-12-06',revision:1,access:{role:'child',restricted:true,managed:false,person_id:'p',display_name:'Mila',actions:[],child_dashboard:'explorer'},preferences:{shopping_enabled:false,child_rewards_enabled:true},tasks:[],shopping:[],personal_week:{done:0,total:0}};
    window.wifiCalls=[];window.until=new Date(Date.now()+3600000).toISOString();
    p.request=async(t,v)=>{if(v.action==='wifi_read'){window.wifiCalls.push(v);if(window.over)throw {code:'unauthorized'};return {ssid:de?'Beispiel Gast':'Example guest',password:'fictional-pass',qr}}return {available:40,rewards:[],requests:[],revision:1,sessions:[{id:'w',title:de?'1 Stunde Gäste-WLAN':'1 hour of guest Wi-Fi',minutes:60,until:window.until,wifi:true},{id:'tv',title:de?'30 Minuten Fernsehen':'30 minutes of TV',minutes:30,until:window.until}]}};p.render()},[lang,GUEST_QR]);
   const panel=page.locator('.child-reward-panel');await panel.locator('summary').first().click();await panel.getByRole('button',{name:de?'Belohnungen laden':'Load rewards',exact:true}).click();
   const box=panel.locator('[data-reward-wifi]');await box.waitFor();assert.equal(await box.count(),1,'only the reward with a network');assert.equal(await page.evaluate(()=>window.wifiCalls.length),0,'nothing is loaded before the tap');
   await box.locator('[data-reward-wifi-show]').click();const code=box.locator('img');await code.waitFor();assert.ok(await box.locator('[data-reward-wifi-hide]').evaluate(n=>n===n.getRootNode().activeElement),'keyboard and screen reader stay at the shown access');assert.ok(await code.evaluate(async n=>{await n.decode();return n.naturalWidth>100}));const size=await code.boundingBox();assert.ok(size.width>=180&&Math.abs(size.width-size.height)<2);
   assert.match(await box.innerText(),/fictional-pass/);assert.deepEqual(await page.evaluate(()=>window.wifiCalls),[{action:'wifi_read',id:'w'}]);await noOverflow(page);
   for(const b of await box.locator('button').all())assert.ok((await b.boundingBox()).height>=44);
   assert.equal(await page.evaluate(()=>JSON.stringify({...localStorage,...sessionStorage}).includes('fictional-pass')),false);
   if(process.env.ALLTAGSHUB_CAPTURE==='1'){await box.evaluate(n=>n.scrollIntoView({block:'center'}));await page.screenshot({path:new URL('../assets/screenshots/'+lang+'-reward-wifi.png',import.meta.url).pathname,animations:'disabled'})}
   // A redraw keeps it, hiding removes it, another account never inherits it.
   await page.evaluate(()=>window.panel.render());await code.waitFor();await box.locator('[data-reward-wifi-hide]').click();assert.equal(await code.count(),0);assert.doesNotMatch(await box.innerText(),/fictional/);
   await page.evaluate(()=>{window.over=true});await box.locator('[data-reward-wifi-show]').click();await box.getByRole('alert').waitFor();assert.equal(await code.count(),0);assert.ok(await box.locator('[data-reward-wifi-show]').evaluate(n=>n===n.getRootNode().activeElement),'the button can be used again after a failure');
   // When the time is up it disappears by itself.
   await page.evaluate(()=>{window.over=false;window.until=new Date(Date.now()+2500).toISOString()});await panel.getByRole('button',{name:de?'Aktualisieren':'Refresh',exact:true}).click();await box.locator('[data-reward-wifi-show]').click();await code.waitFor();await box.waitFor({state:'detached',timeout:8000});
   assert.deepEqual(errors,[]);
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])await test(lang+' 0.89 calm display for slow tablets',async()=>{
  const page=await browser.newPage({viewport:{width:1024,height:768}});const de=lang==='de';
  try{
   await openSettingsPanel(page,lang);await page.evaluate(()=>{const p=window.panel;p.draft=null;p.tab='dashboard';p.render()});
   const effects=()=>page.evaluate(()=>window.panel.getAttribute('data-effects')||'full');
   assert.equal(await effects(),'full');
   // Measured as slow: automatic turns calm, and the settings say so.
   // The values are stored on the empty page: an open panel would write its own last measurement over them.
   await page.reload();await page.evaluate(()=>localStorage.setItem('alltagshub:speed:v1',JSON.stringify([400,420,390,410,405,400])));
   await openSettingsPanel(page,lang);await page.evaluate(()=>{const p=window.panel;p.draft=null;p.tab='dashboard';p.render()});
   assert.equal(await effects(),'light');
   await page.evaluate(()=>window.panel.openDeviceSettings());const note=page.locator('[data-effects-note]');await note.waitFor();assert.match(await note.innerText(),de?/gerade aus/:/off on this device/);
   await page.locator('.device-settings select:has(option[value=light]):has(option[value=full])').selectOption('full');assert.equal(await effects(),'full','the own choice wins');
   const {slowDevice}=await page.evaluate(async()=>{const m=await import('/device-ui.js');return {slowDevice:[m.slowDevice([400,410,420,390,400]),m.slowDevice([400,410]),m.slowDevice([40,60,50,900,45])]}});assert.deepEqual(slowDevice,[true,false,false]);
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])await test(lang+' 0.89 task editor: gap between repetitions and whoever is home',async()=>{
  const page=await browser.newPage({viewport:{width:1280,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(String(e)));const de=lang==='de';
  try{
   await openSettingsPanel(page,lang);await page.waitForFunction(()=>window.panel.draft&&!window.panel.busy);await page.evaluate(()=>{const p=window.panel;p.data.tasks=[{id:'t',name:'Vacuum',description:'',planned:true,priority:'normal',checklist:[],days:[0,1,2,3,4,5,6],count:1,minutes:10,mode:'weekly',every:1,fixed:''}];p.draft=null;p.tab='my-tasks';p.render()});await page.evaluate(()=>window.panel.openTaskEditor('t'));await page.waitForFunction(()=>window.panel.draft&&window.panel.taskFocusId==='t');
   await page.evaluate(()=>window.panel.shadowRoot.querySelectorAll('main details').forEach(d=>d.open=true));
   const gap=page.locator('[data-field=min_gap_days][data-id=t]');await gap.fill('3');assert.equal(await page.evaluate(()=>window.panel.draft.tasks[0].min_gap_days),3);
   const mode=page.locator('main select:has(option[value=home])');await mode.selectOption('home');assert.equal(await page.evaluate(()=>window.panel.draft.tasks[0].allocation),'home');assert.match(await mode.textContent(),de?/Wer gerade zu Hause ist/:/Whoever is home/);
   await page.evaluate(()=>{const p=window.panel;p.draft=null;p.taskFocusId=null;p.tab='my-tasks';p.openSettings('edit-people')});await page.waitForFunction(()=>window.panel.draft&&window.panel.editTab==='people');await page.evaluate(()=>{const p=window.panel;p.shadowRoot.querySelectorAll('main details').forEach(d=>d.open=true)});
   const tick=page.locator('[data-reminder-tomorrow]').first();await tick.click();assert.equal(await page.evaluate(()=>window.panel.draft.people[0].reminder.tomorrow),true);assert.deepEqual(errors,[]);
  }finally{await page.close()}
 });

 for(const lang of ['de','en'])for(const phone of [false,true])await test(lang+' 0.88.1 wall scenes and faces '+(phone?'phone':'desktop'),async()=>{
  const page=await browser.newPage({viewport:phone?{width:390,height:844}:{width:1280,height:800},hasTouch:phone,isMobile:phone,timezoneId:'Europe/Berlin'}),errors=[];page.on('pageerror',e=>errors.push(String(e)));const de=lang==='de';
  const capture=name=>process.env.ALLTAGSHUB_CAPTURE==='1'&&!phone?page.screenshot({path:new URL('../assets/screenshots/'+lang+'-'+name+'.png',import.meta.url).pathname,animations:'disabled'}):null;
  try{
   await page.clock.install({time:new Date('2026-11-29T10:20:00')});
   await openSettingsPanel(page,lang,{wall_idle:0});
   const wall=await openGroup(page,'wall');
   await wallPages(wall,'default','look');
   // The parts of a page keep one distance.
   const gaps=await wall.evaluate(n=>{const parts=[...n.querySelectorAll('.wall-setup-form>.wall-setup-part')].filter(x=>x.getClientRects().length).map(x=>x.getBoundingClientRect());return parts.slice(1).map((r,i)=>Math.round(r.top-parts[i].bottom))});
   assert.ok(gaps.length>=2);assert.ok(gaps.every(x=>x===gaps[0]&&x>=0&&x<=32),JSON.stringify(gaps));
   const editor=wall.locator('[data-wall-background-editor]');
   await editor.locator('[data-wall-background-mode]').selectOption('scene');
   const scenes=editor.locator('[data-wall-background-scene]');assert.equal(await scenes.count(),6);
   for(const image of await scenes.locator('img').all())assert.ok(await image.evaluate(async n=>{await n.decode();return n.naturalWidth>0}));
   assert.deepEqual(await page.evaluate(()=>window.panel.draft.preferences.wall_background),{mode:'scene',scene:'hills',dim:0});
   await scenes.nth(2).focus();await page.keyboard.press('Enter');assert.equal(await editor.locator('[aria-pressed=true]').getAttribute('aria-label'),de?'Meer':'Sea');
   assert.equal(await page.evaluate(()=>window.panel.shadowRoot.activeElement?.dataset.wallBackgroundScene),'sea','the focus stays on the scene');
   await editor.evaluate(n=>n.scrollIntoView({block:'center'}));await capture('wall-scenes');
   await editor.locator('[data-wall-background-dim]').evaluate(n=>{n.value='20';n.dispatchEvent(new Event('change',{bubbles:true}))});
   assert.deepEqual(await page.evaluate(()=>window.panel.draft.preferences.wall_background),{mode:'scene',scene:'sea',dim:20});
   // The running display.
   await page.evaluate(phone=>{const p=window.panel;Element.prototype.requestFullscreen=async()=>{};p.draft=null;const c=document.createElement('canvas');c.width=c.height=8;p.data.people[0].avatar=c.toDataURL('image/png').split(',')[1];p.data.preferences.wall_background={mode:'scene',scene:'hills',dim:0};p.data.preferences.wall_profiles=[{id:'kids',name:phone?'A rather long name for the display in the hallway':'Kids',accessibility:{}}];p.data.today_meals={items:[{id:'m1',title:'Pumpkin soup',slot:'lunch',diners:['a','s']},{id:'m2',title:'Bread',slot:'dinner',diners:[]}],total:2};p.tab='dashboard';p.render();p.shadowRoot.querySelector('.wall-launch').click()},phone);
   const live=page.locator('.wall');await live.waitFor();
   assert.equal(await live.getAttribute('data-wall-picture'),'true');const picture=()=>live.evaluate(n=>getComputedStyle(n).getPropertyValue('--wall-picture'));assert.match(await picture(),/data:image\/svg\+xml/);
   const meals=live.locator('[data-wall-widget=meals]'),faces=meals.locator('.person-stack');assert.equal(await faces.count(),1);
   assert.equal(await faces.getAttribute('aria-label'),(de?'Isst mit':'Eating')+': Alex, Sam');assert.equal(await faces.locator('.person-face').count(),2);assert.equal(await faces.locator('img').count(),1);
   assert.doesNotMatch(await meals.locator('.wall-list').innerText(),/Alex|Sam/);
   const choice=live.locator('.wall-display-choice');assert.match(await choice.innerText(),de?/Anzeige/:/Layout/);assert.ok(await choice.locator('svg').count());
   const row=await live.locator('.wall-session').evaluate(n=>{const a=n.querySelector('.wall-display-choice').getBoundingClientRect(),b=n.querySelector('.wall-exit').getBoundingClientRect(),s=n.querySelector('.wall-display-pick').getBoundingClientRect();return {middle:Math.abs(a.top+a.height/2-b.top-b.height/2),gap:Math.round(b.left-a.right),height:Math.round(a.height),inside:s.right<=a.right&&s.left>=a.left,whole:(()=>{const pick=n.querySelector('.wall-display-pick'),c=getComputedStyle(pick),x=document.createElement('canvas').getContext('2d');x.font=c.font;return s.width-parseFloat(c.paddingInlineEnd)-8-x.measureText(pick.selectedOptions[0].textContent).width})()}});
   // On a phone the choice is one round button next to the exit. The list with the full names opens from every point of it.
   if(phone){assert.ok(row.middle<=2&&row.gap===8&&row.height>=48&&row.inside,JSON.stringify(row));assert.ok(await choice.evaluate(n=>{const a=n.getBoundingClientRect(),b=n.querySelector('select').getBoundingClientRect();return b.width>=a.width-4&&b.height>=a.height-4&&!!n.querySelector('select').getAttribute('aria-label')}))}
   else assert.ok(row.middle<=2&&row.gap===12&&row.height>=48&&row.inside&&row.whole>=-.5,JSON.stringify(row));
   await noOverflow(page);
   assert.equal(await page.evaluate(()=>window.panel.shadowRoot.activeElement?.className.split(' ')[0]),'wall','nothing is marked at the start');
   await page.keyboard.press('Tab');assert.ok(await page.evaluate(()=>!!window.panel.shadowRoot.activeElement?.closest('.wall')&&window.panel.shadowRoot.activeElement!==window.panel.shadowRoot.querySelector('.wall')));
   // The dark theme brings the night picture, e-ink none.
   const day=await picture();await page.evaluate(()=>{const p=window.panel;p.setAttribute('data-theme','dark');p.hass={...p.hass,themes:{darkMode:true}};p.render()});assert.notEqual(await picture(),day);
   await page.evaluate(()=>{const p=window.panel;p.data.preferences.wall_accessibility={...p.data.preferences.wall_accessibility,eink:true};p.render()});assert.equal(await live.getAttribute('data-wall-picture'),null);
   assert.deepEqual(errors,[]);
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])for(const width of [390,1440])await test(lang+' 0.88.1 meal plan and shopping distances '+width,async()=>{
  const page=await browser.newPage({viewport:{width,height:900},timezoneId:'Europe/Berlin'}),errors=[];page.on('pageerror',e=>errors.push(String(e)));const de=lang==='de';
  try{
   await openSettingsPanel(page,lang);
   await page.evaluate(()=>{const p=window.panel;p.draft=null;p.data.shopping_budget={spent_cents:0,budget_cents:60000,remaining_cents:60000,entries:[]};p.data.shopping.push({id:'x2',name:'Rice',quantity:'1',done:true,list_id:''});p.tab='meals';p.render()});
   await page.locator('.meal-workspace .meal-day').first().waitFor();await page.waitForTimeout(100);
   await page.evaluate(()=>{const p=window.panel,date=p.shadowRoot.querySelector('[data-meal-drop-day]').dataset.mealDropDay;p.mealShowPast=true;p.mealRows=[{id:'m1',date,slot:'lunch',title:'Soup',servings:2,cook_id:'s',diners:['a','s']}];p.render()});
   const slot=page.locator('.meal-people');await slot.waitFor();assert.deepEqual(await slot.locator('.person-stack').evaluateAll(n=>n.map(x=>x.getAttribute('aria-label'))),de?['Kocht: Sam','Isst mit: Alex, Sam']:['Cooking: Sam','Eating: Alex, Sam']);
   if(width>1000){const tops=await page.locator('.meal-workspace').evaluate(n=>[n.querySelector('.meal-day'),n.querySelector('.meal-workspace-side>*')].map(x=>x.getBoundingClientRect().top));assert.ok(Math.abs(tops[0]-tops[1])<=1,JSON.stringify(tops))}
   await noOverflow(page);
   await page.evaluate(()=>{const p=window.panel;p.shoppingSource='local';p.tab='shopping';p.render()});await page.locator('.shopping-budget:not(.shopping-stats)').waitFor();
   // Every card keeps its distance, also right after shopping mode was switched on.
   const between=()=>page.evaluate(()=>{const m=window.panel.shadowRoot.querySelector('main'),budget=m.querySelector('.shopping-budget').getBoundingClientRect(),done=[...m.querySelectorAll('.shopping-completed-stack')].at(-1).getBoundingClientRect(),last=[...m.children].slice(0,[...m.children].indexOf(m.querySelector('.shopping-budget'))).reverse().find(n=>n.getClientRects().length);return {gap:Math.round(budget.top-Math.max(done.bottom,getComputedStyle(last).position==='sticky'?done.bottom:last.getBoundingClientRect().bottom)),before:last.className,radius:getComputedStyle(m.querySelector('.shopping-budget')).borderRadius}});
   const normal=await between();assert.ok(normal.gap>=12,JSON.stringify(normal));
   await page.locator('[data-shopping-focus]').click();const focus=await between();assert.match(focus.before,/shopping-quick/);assert.ok(focus.gap>=12,JSON.stringify(focus));assert.equal(focus.radius,width>600?'20px':'16px');
   await page.evaluate(()=>window.panel.render());assert.deepEqual(await between(),focus,'the same order after an update');
   assert.deepEqual(errors,[]);
  }finally{await page.close()}
 });

 // Cards that lie directly on the page share one corner size and never touch or drift apart.
 for(const width of [390,1440])await test('de 0.88.1 cards share corners and distances '+width,async()=>{
  const page=await browser.newPage({viewport:{width,height:900},timezoneId:'Europe/Berlin'}),errors=[];page.on('pageerror',e=>errors.push(String(e)));
  try{
   await openSettingsPanel(page,'de',{maintenance_enabled:true,projects_enabled:true,pantry_enabled:true,vehicles_enabled:true,inventory_enabled:true});
   for(const tab of ['dashboard','my-tasks','week','shopping','meals','recipes','pantry','maintenance','projects','challenges','rewards','stats']){
    await page.evaluate(tab=>{const p=window.panel;p.draft=null;if(tab==='shopping')p.shoppingSource='local';p.tab=tab;p.render()},tab);await page.waitForTimeout(120);
    const wrong=await page.evaluate(want=>{
     const main=window.panel.shadowRoot.querySelector('main'),out=[],shown=n=>n.getClientRects().length&&n.getBoundingClientRect().height>4;
     const cards=[...main.querySelectorAll(':scope>section:not(.segmented),:scope>details,.week-grid>.day-card,.meal-grid>.meal-day,.my-task-groups>section,.project-grid>.project-card,.shopping-category-group[data-market],.shopping-completed-stack')].filter(shown);
     for(const n of cards){const c=getComputedStyle(n);if(c.borderTopLeftRadius!==want)out.push([n.className||n.localName,c.borderTopLeftRadius])}
     for(const n of cards){const next=n.nextElementSibling;if(!next||!cards.includes(next))continue;const a=n.getBoundingClientRect(),b=next.getBoundingClientRect();if(b.top<a.bottom-1)continue;if(Math.abs(a.width-b.width)<2&&Math.abs(a.left-b.left)<2){const gap=b.top-a.bottom;if(gap<7.5||gap>20)out.push([n.className||n.localName,next.className||next.localName,Math.round(gap)])}}
     return out},width>600?'20px':'16px');
    assert.deepEqual(wrong,[],tab);
   }
   assert.deepEqual(errors,[]);
  }finally{await page.close()}
 });

 // Small phones: an open menu stays on screen, nothing is wider than the page and words stay whole.
 for(const lang of ['de','en'])await test(lang+' 0.88 small phones keep menus and words on screen',async()=>{
  const page=await browser.newPage({viewport:{width:390,height:844},timezoneId:'Europe/Berlin',hasTouch:true,isMobile:true}),errors=[];page.on('pageerror',e=>errors.push(String(e)));const de=lang==='de';
  try{
   await openSettingsPanel(page,lang);
   await page.evaluate(({de})=>{const p=window.panel;p.draft=null;p.data.preferences.assignment_mode='claim';p.data.rows=p.data.rows.map((x,i)=>({...x,person:i?'':'a',claimed_by:i?'':'a',claimable:true,room:de?'Badezimmer':'Bathroom'}));p.data.calendar_rows=p.data.rows;p.tab='assigned';p.render()},{de});
   for(const width of [320,390]){
    await page.setViewportSize({width,height:844});await settledNavigation(page);
    const menus=page.locator('main .task-options:visible');assert.ok(await menus.count());
    // Worst case: the button beside the dots leaves neither edge enough room.
    await menus.first().evaluate(n=>{const row=n.parentElement;if(!row.querySelector('.claim-button')){const b=document.createElement('button');b.className='claim-button';b.textContent='Freigeben';row.append(b)}});
    await menus.first().locator('summary').click();const list=menus.first().locator('.task-menu');await list.waitFor();await page.waitForTimeout(250);
    const box=await list.evaluate(n=>{const r=n.getBoundingClientRect();return [r.left,r.right,document.documentElement.scrollWidth]});
    assert.ok(box[0]>=0&&box[1]<=width&&box[2]<=width,JSON.stringify([width,box]));
    await page.keyboard.press('Escape');
   }
   // Long words of other languages stay on one line and inside their button in the bottom bar.
   await page.setViewportSize({width:320,height:844});
   for(const word of ['Boodschappen','Calendario','Aufgaben']){
    const fit=await page.locator('.mobile-dock button>span').nth(2).evaluate((n,word)=>{n.textContent=word;const range=document.createRange();range.selectNodeContents(n);const r=range.getBoundingClientRect(),b=n.parentElement.getBoundingClientRect();return [range.getClientRects().length,r.left-b.left,b.right-r.right,parseFloat(getComputedStyle(n).fontSize),n.closest('.mobile-dock').scrollWidth-n.closest('.mobile-dock').clientWidth]},word);
    assert.ok(fit[0]===1&&fit[1]>=0&&fit[2]>=0&&fit[3]>=11&&fit[4]<=0,word+' '+JSON.stringify(fit));
   }
   await page.setViewportSize({width:390,height:844});await page.evaluate(()=>{window.panel.tab='shopping';window.panel.render()});
   const source=page.locator('.shopping-workflow-toolbar>.experience-shopping-source');await source.locator(':scope>summary').click();await settledNavigation(page);
   assert.ok(await source.evaluate(n=>n.offsetWidth>=n.parentElement.clientWidth-8),'the open list choice uses the whole row');
   assert.deepEqual(errors,[]);
  }finally{await page.close()}
 });

 // The calendar views in the real panel, with a believable month.
 for(const lang of ['de','en'])await test(lang+' 0.88 calendar views in the real panel',async()=>{
  const page=await browser.newPage({viewport:{width:393,height:852},timezoneId:'Europe/Berlin',deviceScaleFactor:2}),errors=[];page.on('pageerror',e=>errors.push(String(e)));const de=lang==='de',tr=(a,b)=>de?a:b;
  const picture=async(name,scale='device')=>{await page.evaluate(()=>window.scrollTo(0,0));await settledNavigation(page);await noOverflow(page);if(process.env.ALLTAGSHUB_CAPTURE==='1'){const folder=new URL('../assets/screenshots/',import.meta.url);await mkdir(folder,{recursive:true});await page.screenshot({path:new URL(lang+'-'+name+'.png',folder).pathname,animations:'disabled',scale})}};
  try{
   const calendar=(id,name)=>['calendar.'+id,{entity_id:'calendar.'+id,state:'off',attributes:{friendly_name:name}}];
   await noon(page);
   await openSettingsPanel(page,lang,{},Object.fromEntries([calendar('family',tr('Familie','Family')),calendar('school',tr('Schule','School'))]));
   await page.evaluate(({events})=>{
    const p=window.panel,old=p._hass.callWS,can={create:true,update:true,delete:true};
    p.dashboardLayout={...p.dashboardLayout,calendars:{ids:['calendar.family','calendar.school'],kinds:{},dashboard:false,people:{a:['calendar.family'],s:['calendar.school']}}};
    window.host.hass={...p._hass,callWS:async v=>{const x=v.payload||{};
     if(v.type.endsWith('/calendar_read'))return {events:structuredClone(events),failed:[]};
     if(v.type.endsWith('/calendar_plan'))return {start:x.start,end:x.end,events:events.filter(e=>e.end.slice(0,10)>=x.start&&e.start.slice(0,10)<x.end),tasks:[],incomplete:[],capabilities:{'calendar.family':can,'calendar.school':can}};
     return old(v)}};
    p.draft=null;p.tab='week';p.render();
   },{events:[['03','16:00','17:00','school',tr('Fußball','Football')],['05','18:30','20:00','family',tr('Yoga','Yoga')],['11','17:00','18:00','school',tr('Laternenumzug','Lantern walk')],['14','15:00','18:00','family',tr('Besuch bei Oma','Visit grandma')],['18','19:00','20:30','school',tr('Elternabend','Parent evening')],['20','09:30','10:00','family',tr('Zahnarzt','Dentist')],['24','16:00','17:00','school',tr('Fußball','Football')],['26','18:30','20:00','family',tr('Yoga','Yoga')],['27','15:00','17:00','school',tr('Plätzchen backen','Baking cookies')],['29','09:00','10:00','family',tr('Familienfrühstück','Family breakfast')],['29','15:00','16:30','school',tr('Schwimmen','Swimming')]].map(([d,a,b,c,summary],i)=>({calendar:'calendar.'+c,uid:'e'+i,recurrence_id:'',rrule:'',summary,start:`2026-11-${d}T${a}:00+01:00`,end:`2026-11-${d}T${b}:00+01:00`,description:'',location:''}))});
   await page.locator('.week-grid>.day-card').first().waitFor();await page.locator('.calendar-title-tools .calendar-more-menu>summary').click();await page.locator('.calendar-title-tools').getByRole('button',{name:tr('Aktualisieren','Refresh'),exact:true}).click();await page.getByText(tr('Familienfrühstück','Family breakfast')).first().waitFor();await picture('calendar-week-phone');
   await page.locator('[data-calendar-plan-mode="month"]').click();await page.locator('[data-calendar-plan-day="2026-11-29"] [data-calendar-plan-open-day]').click();
   await page.locator('.month-agenda').getByText(tr('Schwimmen','Swimming')).first().waitFor();await picture('month-phone');
   await page.setViewportSize({width:1280,height:900});await page.locator('[data-calendar-plan-day="2026-11-29"] [data-calendar-plan-event]').first().waitFor();await picture('calendar-planner-month');
   await openMoreViews(page);await page.locator('[data-calendar-plan-mode="people"]').click();await page.locator('.calendar-plan-person').first().getByText(tr('Familienfrühstück','Family breakfast')).waitFor();
   assert.ok(await page.locator('.calendar-plan-person').nth(1).getByText(tr('Schwimmen','Swimming')).isVisible());await picture('calendar-planner-people');
   await page.setViewportSize({width:393,height:852});
   await page.evaluate(({de})=>{const p=window.panel,row=(id,name,planned,actual,done,open)=>({id,name,planned,actual,recorded:done,done,open,skipped:0}),people=[row('a','Alex',210,190,9,2),row('s','Sam',165,175,7,3)],total=row('','',375,365,16,5);
    p.data.statistics=Object.fromEntries(['1','4','12'].map(k=>[k,{start:'2026-11-23',end:'2026-11-29',weeks_recorded:4,total,people,history:[],history_total:0}]));
    p.data.insights={household:{months:[['2026-08',31,6],['2026-09',38,5],['2026-10',42,4],['2026-11',45,5]].map(([month,done,open])=>({...row('','',done*18,done*17,done,open),month,matched_planned:done*18})),people}};p.tab='stats';p.render()},{de});
   await page.locator('.insight-row').first().waitFor();await page.setViewportSize({width:430,height:1000});await picture('stats-mobile','css');
   if(!de)assert.doesNotMatch(await page.locator('main').last().innerText(),/erledigt|Ist-Zeit/);
   await page.evaluate(({de})=>{const p=window.panel,v={points:14,target:20,possible:25,completed:3,goal_met:false};
    p.data.challenges={mode:'family',household:{...v,points:31,target:45,completed:7},personal:{...v,achievements:['first']},
     profile:{name:'Alex',xp:148,earned_points:212,level:2,level_xp:48,next_level_xp:100,completed:31,series:{current:3,best:5,target:3},bonuses:[],history:[{week:'2026-11-23',points:14,xp:8,level:2}]},
     shared:{level:4,xp:376,level_xp:76,next_level_xp:100},team:[],goals:[],missions:[{id:'m',title:de?'Küche organisieren':'Organise the kitchen',current:3,target:5,start:'2026-11-23',end:'2026-11-29',status:'active'}]};p.tab='challenges';p.render()},{de});
   await page.locator('.challenge-profile').getByText(/148/).first().waitFor();await picture('progress-mobile','css');
   // Tasks without a person carry one fixed text from the server; it is shown in the user's language.
   await page.evaluate(()=>{const p=window.panel;p.data.rows=p.data.rows.map(x=>({...x,person:'',person_name:'Nicht zugeteilt'}));p.tab='dashboard';p.render()});
   await page.getByText(tr('Nicht zugeteilt','Unassigned')).first().waitFor();if(!de)assert.doesNotMatch(await page.locator('main').last().innerText(),/Nicht zugeteilt/);
   assert.deepEqual(errors,[]);
  }finally{await page.close()}
 });

 // Hidden events in the real panel: the editor, the label and the list in the settings.
 for(const lang of ['de','en'])await test(lang+' 0.88 hidden events for one person',async()=>{
  const page=await browser.newPage({viewport:{width:900,height:900},timezoneId:'Europe/Berlin'}),errors=[];page.on('pageerror',e=>errors.push(String(e)));const de=lang==='de';
  try{
   await openSettingsPanel(page,lang,{},{'calendar.family':{entity_id:'calendar.family',state:'off',attributes:{friendly_name:de?'Familie':'Family'}}});
   await page.evaluate(({de})=>{
    const p=window.panel,old=p._hass.callWS,tr=(a,b)=>de?a:b;let rules=[];window.privacy=[];
    const event={calendar:'calendar.family',uid:'gift',recurrence_id:'',rrule:'',summary:tr('Geschenk abholen','Pick up the present'),start:'2026-11-30T16:00:00+01:00',end:'2026-11-30T17:00:00+01:00',description:'',location:''};
    const hass={...p._hass,callWS:async v=>{
     const x=v.payload||{},events=()=>[{...event,...(rules[0]?{hide:rules[0].hide,hide_scope:'event'}:{})}];
     if(v.type.endsWith('/calendar_read'))return {events:events(),failed:[]};
     if(v.type.endsWith('/calendar_plan')){
      if(x.action==='privacy'){window.privacy.push(structuredClone(x));if(x.op==='set')rules=[{id:'r1',scope:x.scope,calendar:x.calendar,title:x.title,hide:x.hide}];if(x.op==='remove')rules=[];return {rules:structuredClone(rules),others:[{owner:'other',name:'Sam',count:2}]}}
      return {start:x.start,end:x.end,events:events(),tasks:[],incomplete:[],capabilities:{'calendar.family':{create:true,update:true,delete:true}}}}
     return old(v)}};window.host.hass=hass;p.draft=null;p.tab='week';p.render()},{de});
   await page.locator('[data-calendar-plan-mode="month"]').click();await page.locator('[data-calendar-plan-day="2026-11-30"] [data-calendar-plan-event]').click();
   const box=page.locator('.calendar-planner-editor .calendar-visibility');await box.locator('summary').click();await box.locator('[data-calendar-hide="s"]').check();
   const gaps=await box.evaluate(n=>{const rows=[...n.querySelector(':scope>div').children].filter(x=>x.checkVisibility()&&x.getBoundingClientRect().height).map(x=>x.getBoundingClientRect());return rows.slice(1).map((r,i)=>Math.round(r.top-rows[i].bottom))});assert.ok(gaps.every(g=>g>=6),JSON.stringify(gaps));
   const below=await page.locator('.calendar-planner-editor').evaluate(n=>n.querySelector('.calendar-planner-actions').getBoundingClientRect().top-n.querySelector('.calendar-visibility').getBoundingClientRect().bottom);assert.ok(below>=10,String(below));
   if(process.env.ALLTAGSHUB_CAPTURE==='1')await page.locator('.calendar-planner-editor').screenshot({path:new URL('../assets/screenshots/'+lang+'-calendar-visibility.png',import.meta.url).pathname,animations:'disabled'});
   await box.locator('[data-calendar-hide-save]').click();await page.waitForFunction(()=>window.privacy.some(x=>x.op==='set'));await page.locator('[data-calendar-plan-cancel]').click();
   await page.evaluate(()=>{const p=window.panel;p.openSettings('edit-ai')});await page.locator('[data-settings-search]').fill(de?'termine ausblenden':'hide events');await page.locator('.settings-result:visible').first().click();
   const list=page.locator('[data-calendar-privacy]');await list.waitFor();if(!await list.evaluate(n=>n.open))await list.locator(':scope>summary').click();
   await list.locator('.calendar-hidden-row').getByText(de?'Geschenk abholen':'Pick up the present').waitFor();assert.ok(!(await list.innerText()).includes('undefined'));
   await list.locator('.calendar-hidden-row button').first().click();await page.waitForFunction(()=>window.privacy.some(x=>x.op==='remove'&&x.id==='r1'));
   assert.deepEqual(errors,[]);
  }finally{await page.close()}
 });

 for(const lang of ['de','en'])await test(lang+' points start again at zero for one person or everyone',async()=>{
  const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[],de=lang==='de';page.on('pageerror',e=>errors.push(String(e)));
  try{
   await openSettingsPanel(page,lang,{progress_mode:'family'});
   await page.evaluate(()=>{const people=[{id:'a',name:'Alex',xp:340,points:120,reset:''},{id:'s',name:'Sam',xp:95,points:40,reset:''}],team={id:'',name:'',xp:435,points:0,reset:''},was=structuredClone([...people,team]);
    window.answer=(v,data)=>{const p=v.payload||{};if(!v.type.endsWith('/home')||!String(p.action).startsWith('points_'))return;
     if(p.action==='points_reset'){if(p.confirmation!=='RESET_POINTS'||p.revision!==data.revision)throw Error('refused');data.revision++;for(const x of [...people,team])if(p.ids.includes(x.id)){if(p.what.includes('xp'))x.xp=0;if(p.what.includes('points'))x.points=0;x.reset='2026-12-06'}}
     if(p.action==='points_restore'){data.revision++;for(const x of [...people,team])if(p.ids.includes(x.id))Object.assign(x,was.find(y=>y.id===x.id))}
     return structuredClone({people,team,rewards:true,revision:data.revision})}});
   const group=await openGroup(page,'progress'),box=group.locator('[data-points-reset]');await box.locator('summary').click();await box.getByText('340 Hubits').waitFor();
   const sent=()=>page.evaluate(()=>window.calls.filter(v=>/^points_re(set|store)$/.test(v.payload?.action)).map(v=>v.payload));
   const go=box.locator('[data-points="go"]');await go.click();await box.getByRole('alert').getByText(de?'Bitte mindestens eine Person auswählen.':'Please choose at least one person.').waitFor();
   await box.locator('[data-points="person-a"]').check();assert.equal(await box.getByRole('alert').count(),0);
   if(process.env.ALLTAGSHUB_CAPTURE==='1'){await page.setViewportSize({width:390,height:1100});await box.evaluate(n=>n.scrollIntoView({block:'end'}));await box.screenshot({path:new URL('../assets/screenshots/'+lang+'-points-reset.png',import.meta.url).pathname,animations:'disabled'});await page.setViewportSize({width:390,height:844})}
   assert.ok(await box.evaluate(n=>n.scrollWidth<=n.clientWidth+1),'nothing is cut off');
   await go.click();await page.locator('[data-dialog-cancel]').click();assert.deepEqual(await sent(),[],'cancelling keeps the points');
   await box.locator('[data-points="what-xp"]').uncheck();await go.click();await page.locator('[data-dialog-confirm]').click();await box.getByRole('status').waitFor();
   assert.deepEqual((await sent()).map(x=>[x.ids,x.what]),[[['a'],['points']]]);assert.match(await box.innerText(),/340 Hubits · 0 /);assert.equal(await page.evaluate(()=>window.panel.settingsDirty()),false);
   await box.locator('[data-points="what-xp"]').check();await box.locator('[data-points="all"]').check();await go.click();await page.locator('[data-dialog-confirm]').click();await page.waitForFunction(()=>window.calls.filter(v=>v.payload?.action==='points_reset').length===2);
   await box.getByRole('status').waitFor();assert.deepEqual((await sent())[1].ids,['a','s','']);assert.doesNotMatch(await box.innerText(),/(340|95|435) Hubits/);
   await box.getByRole('button',{name:/Sam/}).click();await page.locator('[data-dialog-confirm]').click();await box.getByText('95 Hubits').waitFor();
   await group.locator('.setting-switch').first().click();await page.waitForFunction(()=>window.panel.settingsDirty());assert.equal(await go.isDisabled(),true,'an open draft comes first');
   assert.deepEqual(errors,[]);
  }finally{await page.close()}
 });

 for(const lang of ['de','en'])await test(lang+' 0.88 balance correction lives in the settings and needs a clean draft',async()=>{
  const page=await browser.newPage({viewport:{width:390,height:844}});
  try{
   await openSettingsPanel(page,lang);
   const group=await openGroup(page,'progress');
   await group.locator('[data-action="reward-reload"]').click();
   await group.locator('[data-points-amount]').fill('2');await group.locator('[data-points-reason]').fill('Fixture');
   await group.locator('[data-action="reward-adjust"]').click();
   assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.payload?.action==='adjust').length),0);
   await page.locator('[data-dialog-confirm]').click();
   await page.waitForFunction(()=>window.panel.rewardData?.available===5&&!window.panel.busy);
   assert.equal(await page.evaluate(()=>window.panel.settingsDirty()),false);
   await group.locator('.setting-switch').first().click();
   assert.equal(await group.locator('[data-action="reward-adjust"]').isDisabled(),true);
   await page.evaluate(()=>{const p=window.panel;p.draft=null;p.tab='rewards';p.render()});
   assert.equal(await page.locator('[data-action="reward-adjust"]').count(),0);
   await noOverflow(page);
  }finally{await page.close()}
 });

 for(const lang of ['de','en'])await test(lang+' wall display: people columns, photo frame and child lock',async()=>{
  const page=await browser.newPage({viewport:{width:1280,height:800},deviceScaleFactor:1});
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.clock.install({time:new Date('2026-12-11T17:30:00')});
  await page.goto(url);
  await page.evaluate(async({fixture,lang})=>{
   await import('/panel.js');const h=document.createElement('haushalt-planer-panel-v049');const de=lang==='de',tr=(a,b)=>de?a:b;
   const day='2026-12-11';
   const data={...structuredClone(fixture),today:day,week:'2026-12-07',calendar_week:'2026-12-07',people:[{id:'a',name:'Alex'},{id:'s',name:'Sam'},{id:'m',name:'Mia'}],
    rows:[{id:'w1',name:tr('Müll rausbringen','Take out the trash'),date:day,person:'a',minutes:5,done:false},{id:'w2',name:tr('Spülmaschine ausräumen','Empty the dishwasher'),date:day,person:'a',minutes:10,done:true},{id:'w3',name:tr('Bad putzen','Clean the bathroom'),date:day,person:'s',minutes:30,done:false},{id:'w4',name:tr('Zimmer aufräumen','Tidy your room'),date:day,person:'m',minutes:15,done:false},{id:'w5',name:tr('Pflanzen gießen','Water the plants'),date:day,person:'m',minutes:5,done:false},{id:'w6',name:tr('Staubsaugen','Vacuum'),date:'2026-12-12',person:'s',minutes:30,done:false}],
    today_meals:{items:[{id:'tm',title:tr('Kürbissuppe','Pumpkin soup'),slot:'lunch'},{id:'tm2',title:tr('Pizza vom Blech','Sheet pan pizza'),slot:'dinner'}],total:2},
    shopping:[{id:'x1',name:tr('Milch','Milk'),quantity:'2 l',done:false},{id:'x2',name:tr('Äpfel','Apples'),quantity:'1 kg',done:false},{id:'x3',name:tr('Brot','Bread'),quantity:'',done:false}],
    preferences:{...fixture.preferences,guide_done:true,warning_entities:['sensor.alert','binary_sensor.clear'],wall_idle:1,wall_photos:'media-source://media_source/local/fotos',wall_night:true},access:{role:'admin',managed:false,restricted:false,others:true,person_id:'',actions:['configure','toggle']}};
   window.calls=[];window.pinSet=true;window.failWallStatus=false;window.deferWallCalendar=false;
   const photo='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1000"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4a261"/><stop offset="1" stop-color="#264653"/></linearGradient></defs><rect width="1600" height="1000" fill="url(#g)"/><circle cx="1180" cy="300" r="140" fill="#ffe8a3" opacity=".8"/><path d="M0 760 Q400 600 800 760 T1600 720 V1000 H0Z" fill="#1d3a43"/></svg>');
   h.hass={user:{id:'wall-fixture',is_admin:true},locale:{language:lang},themes:{darkMode:false},states:{'sensor.alert':{state:'1',attributes:{warning_1_level:2,warning_1_headline:'Sturm'}},'binary_sensor.clear':{state:'off',attributes:{title:'Clear'}},'calendar.home':{entity_id:'calendar.home',state:'off',attributes:{friendly_name:'Familie'}}},services:{notify:{}},config:{time_zone:'Europe/Berlin'},hassUrl:u=>u,callWS:async v=>{window.calls.push(v);
    if(v.type.endsWith('/get'))return structuredClone(data);
    if(v.type.endsWith('/access'))return {...structuredClone(data.access),session_valid:true};
    if(v.type.endsWith('/dashboard'))return {start:'dashboard',order:[],visible:[],person:'',calendars:{ids:['calendar.home'],kinds:{},dashboard:true}};
    if(v.type.endsWith('/calendar_read')){if(window.deferWallCalendar)return new Promise(resolve=>{window.resolveOldWallCalendar=resolve});return {events:[{calendar:'calendar.home',summary:tr('Fußballtraining Mia','Football practice Mia'),start:day+'T16:00:00+01:00',end:day+'T17:30:00+01:00'},{calendar:'calendar.home',summary:tr('Elternabend','Parents evening'),start:day+'T19:30:00+01:00',end:day+'T21:00:00+01:00'}],failed:[]};}
    if(v.type.endsWith('/wall')){if(v.payload.action==='status'){if(window.failWallStatus)throw Error('offline fixture');return {pin:window.pinSet,wait:0}}if(v.payload.action==='verify')return {ok:v.payload.pin==='2468',wait:0};if(v.payload.action==='privacy_verify'||v.payload.action==='kiosk_login')return v.payload.pin==='2468'||v.payload.action==='kiosk_login'&&!('pin' in v.payload)&&!(window.panel.data.kiosk_pin_people||[]).includes(v.payload.person)?{ok:true,lease:'fixture-'+v.payload.action+'-'+(v.payload.person||''),seconds:60}:{ok:false,wait:0};if(v.payload.action==='wall_logout')return {ok:true};if(v.payload.action==='secret_read'){if(v.payload.pin!=='2468')return {ok:false,wait:0};if(v.payload.id==='private-note')return {ok:true,text:'protected-fixture-text'};if(v.payload.id==='generated-wifi'){const c=document.createElement('canvas');c.width=c.height=64;const ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,64,64);ctx.fillStyle='black';ctx.fillRect(12,12,24,24);return {ok:true,qr:c.toDataURL('image/png').split(',')[1]}}}}
    if(v.type.endsWith('/change')&&v.payload.action==='toggle'){const r=data.rows.find(x=>x.id===v.payload.id);r.done=v.payload.done;data.revision++;return structuredClone(data)}
    if(v.type==='call_service'&&v.domain==='weather'&&v.service==='get_forecasts')return {response:{'weather.home':{forecast:[{datetime:'2026-12-12T12:00:00+01:00',temperature:6,templow:1,condition:'rainy'},{datetime:'2026-12-13T12:00:00+01:00',temperature:7,templow:2,condition:'cloudy'}]}}};
    if(v.type==='media_source/browse_media')return {children:[{media_content_id:'media-source://media_source/local/fotos/a.jpg',media_class:'image',can_expand:false}]};
    if(v.type==='media_source/resolve_media')return {url:photo};
    return {items:[],total:0}}};
   document.getElementById('mount').append(h);window.host=h;
  },{fixture,lang});
  await page.waitForFunction(()=>window.host.innerPanel?.data&&!window.host.innerPanel.busy);await page.evaluate(()=>{window.panel=window.host.innerPanel});
  // Safari may leave the fullscreen request unanswered. The wall display must appear anyway.
  await page.evaluate(()=>{window.nativeFullscreen=Element.prototype.requestFullscreen;Element.prototype.requestFullscreen=()=>new Promise(()=>{})});
  await page.locator('.wall-launch').click();
  await page.locator('.wall').waitFor({timeout:5000});
  await page.evaluate(()=>{Element.prototype.requestFullscreen=window.nativeFullscreen});
  assert.equal(await page.locator('.wall-person').count(),3);
  // What is done makes room for what is left: one line says how much, a tap brings it back.
  assert.equal(await page.locator('.wall-task').count(),4);const done=page.locator('.wall-person').first().locator('.wall-done');assert.match(await done.innerText(),/^\s*1/);
  await done.click();assert.equal(await page.locator('.wall-task').count(),5);await page.locator('.wall-person').first().locator('.wall-task.is-done').waitFor();await done.click();assert.equal(await page.locator('.wall-task').count(),4);
  assert.deepEqual(await page.locator('.wall-top [role=alert]').allTextContents(),['2 · Sturm']);
  await page.locator('.wall-row').filter({hasText:lang==='de'?'Fußballtraining':'Football'}).waitFor();
  assert.ok((await page.locator('.wall-top .wall-clock').textContent()).includes('17:30'));
  if(process.env.ALLTAGSHUB_CAPTURE==='1')await page.screenshot({path:new URL('../assets/screenshots/'+lang+'-wall.png',import.meta.url).pathname,animations:'disabled'});
  await page.locator('.wall-task').filter({hasText:lang==='de'?'Bad putzen':'Clean the bathroom'}).click();
  await page.waitForFunction(()=>window.calls.some(c=>c.payload?.action==='toggle'&&c.payload.id==='w3'&&c.payload.done===true));
  await page.locator('.wall-person').nth(1).locator('.wall-done').click();await page.locator('.wall-person').nth(1).locator('.wall-task.is-done').waitFor();
  const wallEpoch=await page.evaluate(()=>window.panel.accessEpoch);
  await page.clock.fastForward(75000);
  assert.equal(await page.evaluate(()=>window.panel.accessEpoch),wallEpoch,'Valid access polling must not invalidate the wall session');
  await page.locator('.wall-saver').waitFor();
  await page.clock.fastForward(16000);
  await page.locator('.wall-saver-photo').waitFor();
  if(process.env.ALLTAGSHUB_CAPTURE==='1')await page.screenshot({path:new URL('../assets/screenshots/'+lang+'-wall-photo.png',import.meta.url).pathname,animations:'disabled'});
  await page.locator('.wall-saver').click();
  await page.locator('.wall-saver').waitFor({state:'detached'});
  await page.locator('.wall-exit').click();
  await page.locator('.wall-pin').waitFor();
  await page.locator('[data-wall-focus="pin-1"]').waitFor();
  assert.equal(await page.locator('.wall-pin').getAttribute('aria-labelledby'),'wall-pin-heading');
  // Escape is reserved by browsers for leaving native fullscreen first.
  // Leaving fullscreen must not itself unlock or dismiss the wall.
  await page.evaluate(async()=>{if(document.fullscreenElement)await document.exitFullscreen()});
  assert.ok(await page.locator('.wall').isVisible());
  assert.ok(await page.locator('.wall-pin').isVisible());
  await page.locator('[data-wall-focus="pin-1"]').focus();
  await page.locator('[data-wall-focus="pin-1"]').press('Escape');
  await page.locator('.wall-pin').waitFor({state:'detached'});
  assert.equal(await page.evaluate(()=>window.panel.shadowRoot.activeElement?.dataset.wallFocus),'exit');
  await page.locator('.wall-exit').click();
  await page.locator('[data-wall-focus="pin-1"]').waitFor();
  await page.keyboard.press('1');await page.keyboard.press('2');await page.keyboard.press('Backspace');
  assert.match(await page.locator('.wall-pin-dots').getAttribute('aria-label'),/^1 /);
  await page.keyboard.press('Backspace');
  for(const k of '1111')await page.locator('.wall-key',{hasText:new RegExp('^'+k+'$')}).click();
  await page.locator('.wall-key',{hasText:'OK'}).click();
  await page.locator('.wall-pin-error').waitFor();
  for(const k of '2468')await page.locator('.wall-key',{hasText:new RegExp('^'+k+'$')}).click();
  await page.locator('.wall-key',{hasText:'OK'}).click();
  await page.locator('.wall').waitFor({state:'detached'});
  assert.equal(await page.evaluate(()=>window.panel.wallMode),false);
  // A window in real fullscreen cannot be resized. The rest of this test is about sizes.
  await page.evaluate(()=>{Element.prototype.requestFullscreen=async()=>{}});
  await page.setViewportSize({width:390,height:844});await page.evaluate(()=>window.panel.startWall());await page.locator('.wall').waitFor();
  assert.ok(await page.evaluate(()=>{const w=window.panel.shadowRoot.querySelector('.wall-body');return w.scrollWidth<=w.clientWidth+1}));
  // A failed status request must not be interpreted as "no PIN".
  await page.evaluate(()=>{window.failWallStatus=true});
  await page.locator('.wall-exit').click();
  await page.locator('[data-wall-pin-retry]').waitFor();
  assert.ok(await page.locator('.wall').isVisible());
  assert.equal(await page.locator('.wall-key').filter({hasText:/^OK$/}).count(),0);
  await page.setViewportSize({width:844,height:390});
  assert.ok(await page.evaluate(()=>{const modal=window.panel.shadowRoot.querySelector('.wall-pin');return modal.scrollWidth<=modal.clientWidth+1}));
  await page.setViewportSize({width:390,height:844});
  if(process.env.ALLTAGSHUB_CAPTURE==='1')await page.screenshot({path:new URL('../assets/screenshots/'+lang+'-wall-lock-offline.png',import.meta.url).pathname,animations:'disabled'});
  // Recover by querying the server again, not from stale state.
  await page.evaluate(()=>{window.failWallStatus=false;window.pinSet=false});
  await page.locator('[data-wall-pin-retry]').click();
  await page.locator('.wall').waitFor({state:'detached'});
  // Named profiles filter visible data, never grant permissions, and keep the standard wall intact.
  await page.evaluate(()=>{const p=window.panel;p.data.preferences.wall_profiles=[{id:'kitchen',name:'Kitchen',settings:{wall_clock:false,wall_season:true,wall_tasks:true,wall_weather:true,wall_weather_entity:'weather.home',wall_shopping:false,wall_calendar:false},people:['a'],calendars:[],order:['weather','meals','calendar','shopping'],size:'widgets',width_percent:42,card_sizes:{weather:'large'},density:'compact'}];const canvas=document.createElement('canvas');canvas.width=canvas.height=128;const ctx=canvas.getContext('2d');ctx.fillStyle='#336699';ctx.fillRect(0,0,128,128);p.data.people.find(x=>x.id==='a').avatar=canvas.toDataURL('image/png').split(',')[1];p.hass.states['weather.home']={entity_id:'weather.home',state:'partlycloudy',attributes:{temperature:4,temperature_unit:'°C',friendly_name:'Test weather'}};p.wallProfileId='kitchen';p.startWall()});
  await page.locator('.wall [data-wall-weather]').waitFor();
  assert.equal(await page.locator('.wall-top .wall-clock').count(),0);
  assert.equal(await page.locator('.wall [data-wall-experience-editor]').count(),0);
  assert.equal(await page.locator('.wall [data-wall-profiles]').count(),0);
  assert.equal(await page.locator('.wall-person').count(),1);
  assert.equal(await page.locator('.wall-task').count(),1);assert.match(await page.locator('.wall-done').innerText(),/^\s*1/);
  assert.equal(await page.locator('.wall-side > .wall-card').count(),2);
  assert.equal(await page.locator('.wall-side > .wall-card').first().getAttribute('data-wall-widget'),'weather');
  assert.match(await page.locator('.wall-weather-temp').textContent(),/4 °C/);
  assert.equal(await page.locator('.wall-body').getAttribute('data-wall-size'),'widgets');
  await page.locator('.wall-forecast-day').first().waitFor();
  assert.equal(await page.locator('.wall-forecast-day').count(),2);
  assert.equal(await page.locator('.wall [data-wall-weather]').getAttribute('data-wall-card-size'),'large');
  assert.equal(await page.locator('.wall-body').getAttribute('data-wall-density'),'compact');
  await page.locator('.wall .wall-avatar-photo').waitFor();
  assert.ok(await page.evaluate(()=>{const w=window.panel.shadowRoot.querySelector('.wall-body');return w.scrollWidth<=w.clientWidth+1}));
  if(process.env.ALLTAGSHUB_CAPTURE==='1')await page.screenshot({path:new URL('../assets/screenshots/'+lang+'-wall-profile.png',import.meta.url).pathname,animations:'disabled'});
  await page.locator('.wall-exit').click();await page.locator('.wall').waitFor({state:'detached'});
  await page.evaluate(()=>{const p=window.panel;p.wallProfileId='';p.data.preferences.wall_experience={mode:'clock',source:'',position:'top-right',fit:'contain',scale:80,overlays:['clock','weather'],actions:[{id:'emergency',kind:'contacts',title:'Emergency',content:'Fixture: 112'},{id:'wifi',kind:'wifi',title:'Guest Wi-Fi',content:'image.guest_wifi'},{id:'private-note',kind:'private',title:'Protected note',content:''},{id:'generated-wifi',kind:'wifi_local',title:'Generated QR',content:''}]};p.startWall()});
  await page.locator('.wall-quick-actions').waitFor();
  await page.locator('.wall').getByRole('button',{name:'Emergency',exact:true}).click();
  await page.locator('.wall-action-overlay').waitFor();
  assert.match(await page.locator('.wall-action-text').textContent(),/Fixture: 112/);
  assert.equal(await page.locator('.wall-body').getAttribute('inert'),'');
  await page.keyboard.press('Escape');
  await page.locator('.wall-action-overlay').waitFor({state:'detached'});
  assert.equal(await page.locator('.wall').count(),1);
  await page.locator('.wall').getByRole('button',{name:'Emergency',exact:true}).click();
  await page.locator('.wall-action-overlay').waitFor();
  // Simulate native fullscreen moving keyboard focus outside the shadow root.
  await page.evaluate(()=>document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true})));
  await page.locator('.wall-action-overlay').waitFor({state:'detached'});
  assert.equal(await page.locator('.wall').count(),1);
  await page.locator('.wall').getByRole('button',{name:'Guest Wi-Fi',exact:true}).click();
  await page.locator('.wall-action-overlay').waitFor();
  assert.equal(await page.locator('.wall-qr-image').count(),0);
  await page.locator('[data-wall-focus="action-close"]').click();
  await page.locator('.wall').getByRole('button',{name:'Protected note',exact:true}).click();
  await page.locator('[data-wall-focus="action-pin"]').waitFor();
  assert.equal(await page.getByText('protected-fixture-text',{exact:true}).count(),0);
  await page.locator('[data-wall-focus="action-pin"]').fill('1111');
  await page.locator('[data-wall-focus="action-pin"]').press('Enter');
  await page.locator('.wall-action-panel [role="alert"]').waitFor();
  assert.equal(await page.getByText('protected-fixture-text',{exact:true}).count(),0);
  await page.locator('[data-wall-focus="action-pin"]').fill('2468');
  await page.locator('[data-wall-focus="action-pin"]').press('Enter');
  await page.getByText('protected-fixture-text',{exact:true}).waitFor();
  await page.clock.fastForward(61000);
  await page.locator('[data-wall-focus="action-pin"]').waitFor();
  assert.equal(await page.getByText('protected-fixture-text',{exact:true}).count(),0);
  await page.locator('[data-wall-focus="action-close"]').click();
  await page.locator('.wall').getByRole('button',{name:'Generated QR',exact:true}).click();
  await page.locator('[data-wall-focus="action-pin"]').fill('2468');
  await page.locator('[data-wall-focus="action-pin"]').press('Enter');
  await page.locator('.wall-qr-image').waitFor();
  assert.match(await page.locator('.wall-qr-image').getAttribute('src'),/^data:image\/png;base64,/);
  await page.locator('[data-wall-focus="action-close"]').click();
  assert.equal(await page.locator('.wall-qr-image').count(),0);
  await page.clock.fastForward(75000);
  await page.locator('.wall-saver').waitFor();
  assert.equal(await page.locator('.wall-saver').getAttribute('data-position'),'top-right');
  assert.equal(await page.locator('.wall-saver-media').count(),0);
  if(process.env.ALLTAGSHUB_CAPTURE==='1')await page.screenshot({path:new URL('../assets/screenshots/'+lang+'-wall-experience.png',import.meta.url).pathname,animations:'disabled'});
  await page.locator('.wall-saver').click();
  await page.evaluate(()=>{const p=window.panel;p.data.preferences.wall_experience={...p.data.preferences.wall_experience,mode:'camera',source:'camera.fixture'};p.hass.states['camera.fixture']={entity_id:'camera.fixture',state:'streaming',attributes:{entity_picture:'/api/camera_proxy/camera.fixture?token=fixture-only'}};p.render()});
  await page.route('**/api/camera_proxy_stream/camera.fixture?*',async route=>route.fulfill({contentType:'image/png',body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR/0AAAAASUVORK5CYII=','base64')}));
  await page.clock.fastForward(75000);await page.locator('.wall-saver').waitFor();
  await page.locator('[data-wall-live-camera]').waitFor();
  assert.equal(await page.locator('[data-wall-live-camera]').getAttribute('data-wall-live-camera'),'mjpeg');
  assert.match(await page.locator('[data-wall-live-camera]').getAttribute('src'),/\/api\/camera_proxy_stream\/camera\.fixture\?token=fixture-only/);
  await page.locator('.wall-saver').click();
  assert.equal(await page.locator('[data-wall-live-camera]').count(),0);
  await page.locator('.wall-exit').click();await page.locator('.wall').waitFor({state:'detached'});
  await page.evaluate(()=>{const p=window.panel;p.data.preferences.wall_accessibility={privacy:'locked',kiosk:true,idle_lock:1,eink:true,patterns:true,text_scale:140,large_targets:true};p.startWall()});
  await page.locator('.wall-identity-lock').waitFor();
  assert.equal(await page.locator('.wall-body').count(),0);
  assert.equal(await page.locator('.wall-task').count(),0);
  assert.equal(await page.locator('.wall-quick-actions').count(),0);
  assert.equal(await page.locator('.wall').getAttribute('data-wall-eink'),'true');
  await page.locator('[data-wall-focus="identity-pin"]').fill('1111');
  await page.locator('[data-wall-focus="identity-pin"]').press('Enter');
  await page.locator('.wall-identity-panel [role="alert"]').waitFor();
  await page.locator('[data-wall-focus="identity-pin"]').fill('2468');
  await page.locator('[data-wall-focus="identity-pin"]').press('Enter');
  await page.locator('[data-wall-focus="identity-a"]').waitFor();
  await page.locator('[data-wall-focus="identity-a"]').click();
  await page.locator('[data-wall-focus="identity-pin"]').fill('2468');
  await page.locator('[data-wall-focus="identity-pin"]').press('Enter');
  await page.locator('.wall-body').waitFor();
  assert.equal(await page.locator('.wall').getAttribute('data-wall-motion'),'true');
  await page.locator('[data-wall-focus="privacy-lock"]').click();
  await page.locator('.wall-identity-lock').waitFor();
  assert.equal(await page.locator('.wall-task').count(),0);
  if(process.env.ALLTAGSHUB_CAPTURE==='1')await page.screenshot({path:new URL('../assets/screenshots/'+lang+'-wall-privacy.png',import.meta.url).pathname,animations:'disabled'});
  // 0.84: quick profile switch. People without a personal PIN sign in with one tap; a PIN still protects the others.
  await page.evaluate(()=>{const p=window.panel;p.data.kiosk_pin_people=['a'];p.data.preferences.wall_accessibility={privacy:'off',kiosk:true,kiosk_quick:true,idle_lock:5};p.render()});
  await page.locator('.wall-identity-lock').waitFor();
  await page.locator('[data-wall-focus="identity-s"]').click();
  await page.locator('.wall-body').waitFor();
  const quickLogin=await page.evaluate(()=>window.calls.filter(x=>x.type?.endsWith("/wall")&&x.payload?.action==='kiosk_login').at(-1).payload);
  assert.equal(quickLogin.person,'s');assert.equal('pin' in quickLogin,false);
  const switcher=page.locator('.wall-profile-switch');await switcher.waitFor();
  const profileBox=await switcher.boundingBox(),exitBox=await page.locator('.wall-exit').boundingBox();
  assert.ok(Math.abs(profileBox.x+profileBox.width+8-exitBox.x)<1,'the profile stays next to the exit');
  assert.ok(Math.abs(profileBox.y+profileBox.height/2-exitBox.y-exitBox.height/2)<1);
  if(process.env.ALLTAGSHUB_CAPTURE==='1')await page.screenshot({path:new URL('../assets/screenshots/'+lang+'-wall-switch.png',import.meta.url).pathname,animations:'disabled'});
  assert.match(await switcher.getAttribute('aria-label'),lang==='de'?/Profil wechseln, aktiv: Sam/:/Switch profile, active: Sam/);
  const toggle=page.locator('.wall-task').first();await toggle.click();
  const credited=await page.evaluate(()=>window.calls.filter(x=>x.payload?.action==='toggle').at(-1).payload);
  assert.equal(credited.wall_kiosk_token,'fixture-kiosk_login-s');
  await page.waitForFunction(()=>!window.panel.busy);
  await page.evaluate(()=>{const p=window.panel;p.data.kiosk_pin_people=['a'];p.data.preferences.wall_accessibility={privacy:'off',kiosk:true,kiosk_quick:true,idle_lock:5};p.render()});
  await switcher.click();await page.locator('.wall-identity-lock').waitFor();
  await page.locator('[data-wall-focus="identity-a"]').click();
  await page.locator('[data-wall-focus="identity-pin"]').waitFor();
  assert.equal(await page.locator('.wall-body').count(),0);
  await page.evaluate(()=>{const p=window.panel;p.data.preferences.wall_accessibility={privacy:'discreet',patterns:true};p.render()});
  await page.locator('[data-wall-discreet="true"]').waitFor();
  await page.locator('[data-wall-discreet="true"] .wall-event-marker').first().waitFor();
  assert.equal(await page.locator('.wall [data-wall-discreet="true"]').getByText(lang==='de'?'Elternabend':'Parents evening',{exact:true}).count(),0);
  await page.locator('.wall-exit').click();await page.locator('.wall').waitFor({state:'detached'});
  await page.evaluate(()=>{window.panel.data.preferences.wall_accessibility={privacy:'off'}});
  // A response from a previous access epoch must not reopen the wall or
  // display calendar content after an access change.
  await page.evaluate(()=>{window.deferWallCalendar=true;window.panel.startWall()});
  await page.locator('.wall').waitFor();
  await page.waitForFunction(()=>typeof window.resolveOldWallCalendar==='function');
  await page.evaluate(()=>{const p=window.panel;p.accessEpoch++;p.render();window.resolveOldWallCalendar({events:[{calendar:'calendar.home',summary:'obsolete-private-fixture',start:'2026-12-11T19:00:00+01:00',end:'2026-12-11T20:00:00+01:00'}],failed:[]})});
  await page.locator('.wall').waitFor({state:'detached'});
  assert.equal(await page.evaluate(()=>!!window.panel.wallMode),false);
  assert.equal(await page.getByText('obsolete-private-fixture',{exact:true}).count(),0);
  assert.deepEqual(errors,[]);
  await page.close();
 });

 await test('import settings send HA lists, pasted lines and Mealie requests',async()=>{
  const page=await browser.newPage({viewport:{width:1280,height:900}});
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.goto(url);
  await page.evaluate(async({fixture})=>{
   await import('/panel.js');const h=document.createElement('haushalt-planer-panel-v049');
   const data={...structuredClone(fixture),preferences:{...fixture.preferences,guide_done:true},access:{role:'admin',managed:false,restricted:false,others:true,person_id:'',actions:['configure']}};
   window.calls=[];
   h.hass={user:{id:'import-fixture',is_admin:true},locale:{language:'de'},themes:{darkMode:false},states:{'todo.bring_einkauf':{entity_id:'todo.bring_einkauf',state:'3',attributes:{friendly_name:'Bring Einkauf'}},'todo.alltagshub_einkaufsliste':{entity_id:'todo.alltagshub_einkaufsliste',state:'1',attributes:{friendly_name:'Alltagshub'}}},services:{notify:{}},config:{time_zone:'Europe/Berlin'},callWS:async v=>{window.calls.push(v);
    if(v.type.endsWith('/get'))return structuredClone(data);if(v.type.endsWith('/dashboard'))return {start:'dashboard',order:[],visible:[],person:''};
    if(v.type.endsWith('/import'))return v.payload.source==='mealie'?{added:12,duplicates:0,failed:0,found:12}:{added:2,found:3};
    if(v.type.endsWith('/wall'))return {pin:false,wait:0};
    return {items:[],total:0}}};
   document.getElementById('mount').append(h);window.host=h;
  },{fixture});
  await page.waitForFunction(()=>window.host.innerPanel?.data&&!window.host.innerPanel.busy);await page.evaluate(()=>{window.panel=window.host.innerPanel;window.panel.openSettings('edit-general')});await openAreas(page);
  const group=page.locator('[data-settings-group="import"]');await group.locator('summary').click();
  assert.equal(await group.locator('[data-import-list] option').count(),2);
  await group.locator('[data-import-list]').selectOption('todo.bring_einkauf');await group.locator('[data-import-todo]').click();
  await page.waitForFunction(()=>window.calls.some(c=>c.type.endsWith('/import')&&c.payload.entity==='todo.bring_einkauf'));
  await page.locator('[data-settings-group="import"] [data-import-text]').fill('2 l Milch\nBrot');await page.locator('[data-settings-group="import"] [data-import-paste]').click();
  await page.waitForFunction(()=>window.calls.some(c=>c.type.endsWith('/import')&&c.payload.source==='text'&&c.payload.text.includes('Brot')));
  await page.locator('[data-settings-group="import"] [data-import-url]').fill('http://mealie.local:9000');await page.locator('[data-settings-group="import"] [data-import-token]').fill('abcdefgh123');await page.locator('[data-settings-group="import"] [data-import-mealie]').click();
  await page.waitForFunction(()=>window.calls.some(c=>c.type.endsWith('/import')&&c.payload.source==='mealie'&&c.payload.token==='abcdefgh123'));
  const wall=page.locator('[data-settings-group="wall"]');if(await wall.getAttribute('open')===null)await wall.locator(':scope > summary').click();
  const draft=()=>page.evaluate(()=>window.panel.draft.preferences.wall_profiles||[]),title=wall.locator('.wall-setup-head h2'),add=async kind=>{await wall.locator('[data-wall-new]').click();await wall.locator('[data-wall-template="'+kind+'"]').click();await wall.locator('[data-wall-next]').click();await wall.locator('[data-wall-open="content"]').waitFor()};
  const rename=async name=>{await wall.locator('.row-more>summary').click();await wall.getByRole('button',{name:'Umbenennen',exact:true}).click();const box=page.locator('dialog[open]').last();await box.locator('input').fill(name);await box.getByRole('button',{name:'Übernehmen',exact:true}).click();await box.waitFor({state:'detached'})};
  const remove=async()=>{await wall.locator('.row-more>summary').click();await wall.getByRole('button',{name:'Display entfernen',exact:true}).click();await page.locator('dialog[open]').last().locator('button').last().click();await wall.locator('[data-wall-new]').waitFor()};
  await wallPages(wall,'default');assert.ok(await wall.locator('[data-wall-start]').isVisible());await wallPages(wall,'rest');assert.ok(await wall.locator('select[data-wall-set="idle"]').isVisible());
  await wall.locator('[data-wall-back]').click();await wall.locator('[data-wall-back]').click();
  // Two displays: the first keeps its name when the second one comes and goes.
  await add('kitchen');const [{id:first}]=await draft();await rename('Küche 2');assert.match(await title.innerText(),/Küche 2/);
  await wall.locator('[data-wall-back]').click();await add('calendar');assert.equal((await draft()).length,2);await noOverflow(page);await remove();
  assert.deepEqual((await draft()).map(x=>x.name),['Küche 2']);await wallPages(wall,first);assert.match(await title.innerText(),/Küche 2/);
  for(const [key,name] of [['look','contrast'],['lock','kiosk'],['rest','night']]){
   await wallPages(wall,key);const box=wall.locator('input[data-wall-set="'+name+'"]');await box.scrollIntoViewIfNeeded();await box.setChecked(!await box.isChecked());await noOverflow(page);await wall.locator('[data-wall-back]').click();
  }
  assert.equal((await draft())[0].accessibility.contrast,true);assert.equal((await draft())[0].accessibility.kiosk,true);
  // A card that is switched off stays off, and size changes are taken back by "undo".
  await wallPages(wall,'content');await wall.locator('input[data-wall-show="wall_tasks"]').uncheck();assert.equal((await draft())[0].settings.wall_tasks,false);
  await wall.locator('[data-wall-back]').click();await wallPages(wall,'content');assert.equal(await wall.locator('input[data-wall-show="wall_tasks"]').isChecked(),false);
  await wall.locator('.wall-setup-fold>summary').last().click();
  await wall.getByRole('button',{name:'Button hinzufügen',exact:true}).click();
  assert.equal(await wall.locator('.wall-quick-editor').count(),1);
  await wall.getByRole('button',{name:'Button entfernen',exact:true}).click();assert.equal(await wall.locator('.wall-quick-editor').count(),0);
  await wall.locator('[data-wall-back]').click();await remove();assert.deepEqual(await draft(),[]);
  await noOverflow(page);
  assert.deepEqual(errors,[]);
  await page.close();
 });

 for(const [lang,expect] of [['fr',{dock:'Accueil',tasks:'Mes tâches',filter:'En retard',settings:'Réglages'}],['nl',{dock:'Start',tasks:'Mijn taken',filter:'Te laat',settings:'Instellingen'}],['pl',{dock:'Start',tasks:'Moje zadania',filter:'Zaległe',settings:'Ustawienia'}],['da',{dock:'Hjem',tasks:'Mine opgaver',filter:'Forsinket',settings:'Indstillinger'}],['es',{dock:'Inicio',tasks:'Mis tareas',filter:'Atrasadas',settings:'Ajustes'}],['it',{dock:'Calendario',tasks:'Le mie attività',filter:'In ritardo',settings:'Impostazioni'}],['sv',{dock:'Hem',tasks:'Mina uppgifter',filter:'Försenade',settings:'Inställningar'}]])await test(lang+' interface is fully translated, including late module content',async()=>{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.goto(url);
  await page.evaluate(async({fixture,lang})=>{
   await import('/panel.js');const h=document.createElement('haushalt-planer-panel-v049');
   const data={...structuredClone(fixture),self_person:'p',rows:[{id:'r1',task:'t',name:'Test task',date:fixture.today,person:'p',person_name:'Alex',minutes:10,done:false}],preferences:{...fixture.preferences,guide_done:true},access:{role:'admin',managed:false,restricted:false,others:true,person_id:'p',actions:['configure','toggle']}};
   h.hass={user:{id:'i18n-fixture',is_admin:true},locale:{language:lang},themes:{darkMode:false},states:{},services:{notify:{}},config:{time_zone:'Europe/Berlin'},callWS:async v=>{if(v.type.endsWith('/get'))return structuredClone(data);if(v.type.endsWith('/dashboard'))return {start:'dashboard',order:[],visible:[],person:''};if(v.type.endsWith('/calendar_read'))return {events:[],failed:[]};return {items:[],total:0}}};
   document.getElementById('mount').append(h);window.host=h;
  },{fixture,lang});
  await page.waitForFunction(()=>window.host.innerPanel?.data&&!window.host.innerPanel.busy);
  const panel=()=>page.locator('haushalt-planer-panel-v049');
  await page.waitForFunction(t=>window.host.innerPanel.shadowRoot.textContent.includes(t),expect.dock);
  await page.evaluate(()=>{const p=window.host.innerPanel;p.tab='my-tasks';p.render()});
  await page.waitForFunction(t=>window.host.innerPanel.shadowRoot.textContent.includes(t),expect.tasks);
  await page.waitForFunction(t=>[...window.host.innerPanel.shadowRoot.querySelectorAll('[data-action="my-filter"]')].some(b=>b.textContent===t),expect.filter);
  await page.evaluate(()=>window.host.innerPanel.openSettings('edit-general'));await openAreas(page);
  await page.waitForFunction(t=>window.host.innerPanel.shadowRoot.textContent.includes(t),expect.settings);
  const leftovers=await page.evaluate(()=>{const out=[];const w=document.createTreeWalker(window.host.innerPanel.shadowRoot,NodeFilter.SHOW_TEXT);for(let n=w.nextNode();n;n=w.nextNode()){if(['STYLE','SCRIPT'].includes(n.parentElement?.tagName))continue;const v=n.nodeValue.trim();if(/^(Settings|My tasks|Overdue|Today|Shopping list|Save|Cancel|Calendar|Tasks|Meal plan|Household members)$/.test(v))out.push(v)}return out});
  assert.deepEqual(leftovers,[]);
  assert.equal(await page.evaluate(()=>window.host.innerPanel.constructor.name.length>0),true);
  assert.deepEqual(errors,[]);
  await page.close();
 });

 // 0.77.0: audit fixes, page studio, own pages and seasonal scenes on the production host.
 async function openHost077(page,lang,{device=null,data:extra={},layout=null,finance=null}={}){
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.pageErrors077=errors;
  await page.goto(url);
  await page.evaluate(async({fixture,lang,device,extra,layout,finance})=>{
   const user={id:'release077-'+lang,name:'Alex',is_admin:true};
   if(device)localStorage.setItem('alltagshub:device:v1:'+user.id,JSON.stringify(device));
   await import('/panel.js');const h=document.createElement('haushalt-planer-panel-v049');
   const data={...structuredClone(fixture),access:{role:'admin',managed:false,restricted:false,others:true,person_id:'',actions:['configure','toggle','shopping_toggle','shopping_add','shopping_edit','shopping_delete','maintenance_add','inventory_add']},...extra};
   data.preferences={...fixture.preferences,shopping_enabled:true,family_enabled:true,finance_enabled:true,...(extra.preferences||{})};
   let stored=layout||{start:'dashboard',order:[],visible:[],person:''};window.calls=[];window.saved=[];
   const book=finance&&{id:'book',name:'Haushalt',profile_type:'finance',currency:'EUR',can_manage:true,revision:3,rows:[],budgets:[],contracts:[],goals:[],templates:[],totals:{booked:{income:0,expense:0,balance:0},planned:{income:0,expense:0,balance:0}},history:[],categories:[],rules:[],month:'2026-11',page:0,page_size:40,total:0,...finance};
   h.hass={user,locale:{language:lang},themes:{darkMode:false},states:{},services:{notify:{}},config:{time_zone:'Europe/Berlin'},callWS:async v=>{window.calls.push(v);const type=v.type.split('/').pop();
    if(type==='get')return structuredClone(data);
    if(type==='dashboard'){if(v.payload.action==='save'){stored=structuredClone(v.payload.layout);window.saved.push(stored)}return structuredClone(stored)}
    if(type==='private'&&book){if(v.payload.action==='list')return [{id:'book',name:'Haushalt',profile_type:'finance'}];if(v.payload.action==='detail')return structuredClone(book);return {id:'book',changed:true}}
    if(type==='bank')return {configured:false,admin:false,links:[]};
    if(type==='recipe_read')return {items:[],total:0,page:0};if(type==='meal_read')return {items:[]};
    throw Error('Unexpected mocked request '+v.type)}};
   document.getElementById('mount').append(h);window.host=h;
  },{fixture,lang,device,extra,layout,finance});
  await page.waitForFunction(()=>window.host.innerPanel?.data&&!window.host.innerPanel.busy&&window.host.innerPanel.dashboardLoaded);
  await page.evaluate(()=>{window.panel=window.host.innerPanel});
 }

 for(const lang of ['de','en'])await test(lang+' single task workspace 075 task rhythm preview and checklist spacing',async()=>{
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  page.setDefaultTimeout(5000);
  try{
   const task={id:'t',name:lang==='de'?'Handtücher waschen':'Wash towels',planned:true,mode:'weekly',start_date:'2026-11-30',days:[0,1,2,3,4,5,6],count:1,every:1,minutes:10,fixed:'p',checklist:lang==='de'?['Waschen','Trocknen']:['Wash','Dry']};
   const rows=['a','b'].map(id=>({...task,id,task:'t',date:fixture.today,person:'p',person_name:'Alex',done:false,checklist_done:[]}));
   await openHost077(page,lang,{data:{tasks:[task],rows,calendar_rows:rows,self_person:'p',conditions:{a:{weather:false,sensor:null,next:'2026-12-03'}}}});
   await route(page,'my-tasks');
   const list=page.locator('.task-checklist').first();
   await list.waitFor();
   assert.match(await page.locator('[data-advice]').first().innerText(),/Wetter|Weather/);
   for(const width of [1440,1024,390]){
    await page.setViewportSize({width,height:width===1440?900:768});
    await settledNavigation(page);
    assert.ok(await list.evaluate(e=>e.nextElementSibling.getBoundingClientRect().top-e.getBoundingClientRect().bottom>=10));
    await noOverflow(page);
   }
   await page.locator('.task-pages [data-action="catalog"]').click();
   await page.locator('[data-catalog-results]').waitFor();
   await page.evaluate(()=>{window.panel.startTaskEditor('t','catalog');window.panel.render()});
   const field=key=>page.locator('.task-editor-card [data-field="'+key+'"]'),hint=page.locator('.task-rhythm');
   await field('mode').selectOption('daily');
   await field('every').fill('2');
   assert.match(await hint.textContent(),/Jeden 2\. Tag|Every 2 days/);
   const before=await hint.textContent();
   await field('start_date').fill('2026-12-01');
   assert.notEqual(await hint.textContent(),before);
   await field('start_date').blur();
   await page.locator('.task-primary-plan [data-day="3"]').uncheck();
   assert.match(await hint.textContent(),/entfallen|skipped/);
   await page.locator('.task-primary-plan [data-day="3"]').check();
   for(const width of [390,1024,1440]){
    await page.setViewportSize({width,height:width===1440?900:768});
    await settledNavigation(page);
    await hint.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));
    await noOverflow(page);
   }
   if(process.env.ALLTAGSHUB_CAPTURE==='1')await page.screenshot({path:new URL('../assets/screenshots/'+lang+'-task-rhythm.png',import.meta.url).pathname});
   if(process.env.ALLTAGSHUB_CAPTURE==="1"){const conditions=page.locator("[data-condition=event]");await conditions.evaluate(i=>{i.closest("details").open=true;i.scrollIntoView({block:"start"})});await page.screenshot({path:new URL("../assets/screenshots/"+lang+"-task-conditions.png",import.meta.url).pathname});await conditions.evaluate(i=>i.closest("details").open=false)}
   await field('mode').selectOption('weekly');
   await field('every').fill('2');
   assert.match(await hint.textContent(),/Jede 2\. Woche|Every 2 weeks/);
   await field('count').fill('2');
   assert.match(await hint.textContent(),/2×/);
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])await test(lang+' 0.81.4 multi-room editor, checklist and settings polish',async()=>{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  page.setDefaultTimeout(5000);
  try{
   const rooms=[{id:'r',name:'Bathroom'},{id:'r2',name:'Guest WC'}];
   const task={id:'t',name:'Towels',planned:true,mode:'weekly',days:[0,1,2,3,4,5,6],count:1,every:1,minutes:10,fixed:'p',room_id:'r',room_name:'Bathroom',checklist:['Wash','Dry']};
   const row={...task,id:'row',task:'t',date:fixture.today,person:'p',person_name:'Alex',done:false,room_ids:['r','r2'],room_names:['Bathroom','Guest WC'],checklist_done:[]};
   await openHost077(page,lang,{data:{rooms,tasks:[task],rows:[row],calendar_rows:[row],self_person:'p'}});
   await route(page,'my-tasks');
   const summary=page.locator('.task-checklist>summary').first();
   await summary.waitFor();assert.equal(await summary.locator('.task-checklist-count').textContent(),'0/2');
   assert.ok(await summary.evaluate(el=>el.getBoundingClientRect().height>=44));
   assert.equal(await page.locator('.room-tag').getByText('Guest WC',{exact:true}).count(),1);
   await summary.click();await page.locator('.task-checklist-items label').first().waitFor();await noOverflow(page);
   const library=page.locator('.task-pages [data-action="catalog"]');
   assert.ok(await library.evaluate(el=>el.closest('.segmented')&&el.getBoundingClientRect().height>=44),'the switch is a full touch target');
   await library.click();await page.locator('[data-catalog-results]').waitFor();
   await page.evaluate(()=>{window.panel.startTaskEditor('t','catalog');window.panel.render()});
   await page.locator('[data-task-detail-section="metadata"]>summary').click();
   await page.locator('.task-room-picker>summary').click();
   await page.locator('[data-task-room="r2"]').check();
   assert.deepEqual(await page.evaluate(()=>window.panel.draft.tasks.find(t=>t.id==='t').room_ids),['r','r2']);
   assert.match(await page.locator('[data-task-room-summary]').textContent(),/Bathroom, Guest WC/);
   await page.locator('[data-task-room="r"]').uncheck();
   assert.deepEqual(await page.evaluate(()=>window.panel.draft.tasks.find(t=>t.id==='t').room_ids),['r2']);
   await noOverflow(page);
   await page.evaluate(()=>{const p=window.panel;p.closeTaskEditor();p.data.tasks[0].room_ids=['r','r2'];p.data.tasks[0].room_names=['Bathroom','Guest WC'];p.tab='catalog';p.catalogRoom='r2';p.render()});
   assert.equal(await page.evaluate(()=>window.panel.catalogMatches().length),1);
   await route(page,'edit-ai');const chooser=page.locator('.r5-settings-switcher>summary');
   assert.equal(await chooser.evaluate(el=>getComputedStyle(el,'::before').display),'none');
   const group=page.locator('[data-settings-group="calendar-link"]');
   if(await group.getAttribute('open')===null)await group.locator(':scope > summary').click();await group.locator('.calendar-settings-inline').waitFor();
   assert.equal(await group.locator('[data-action="open-calendar-settings"]').count(),0);
   assert.equal(await page.evaluate(()=>window.panel.editTab),'ai');
   await noOverflow(page);assert.deepEqual(page.pageErrors077,[]);
  }finally{await page.close()}
 });
 for(const [width,height] of [[1440,900],[1024,768]])await test('settings date changes and touch help '+width,async()=>{
  const page=await browser.newPage({viewport:{width,height},hasTouch:width===1024});
  try{
   await openHost077(page,'de');
   await route(page,'edit-general');
   const group=page.locator('[data-settings-group="vacations"]');
   await group.locator(':scope > summary').click();
   const help=group.locator('.setting-info button');
   if(width===1024)await help.tap();else await help.press('Enter');
   assert.equal(await help.getAttribute('aria-expanded'),'true');
   assert.ok(await group.locator('.setting-info p').isVisible());
   assert.equal(await page.evaluate(()=>window.panel.settingsDirty()),false);
   await group.locator('[data-action="vacation-add"]').click();
   await group.locator('[data-action="person-absence-add"]').click();
   const cards=group.locator('.vacation-period');
   assert.equal(await cards.count(),2);
   for(const card of await cards.all()){
    const start=card.locator('[data-part=start]'),end=card.locator('[data-part=end]');
    await start.fill('2027-01-03');
    assert.equal(await end.getAttribute('min'),'2027-01-03');
    assert.equal(await card.locator('[data-action=absence-preview-load]').count(),0);
    await end.fill('2027-01-07');
    const simulate=card.locator('[data-action=absence-preview-load]');
    assert.equal(await simulate.getAttribute('data-start'),'2027-01-03');
    assert.equal(await simulate.getAttribute('data-end'),'2027-01-07');
    const calendar=await card.locator('[data-action=absence-range-open]').boundingBox(),preview=await simulate.boundingBox();
    assert.ok(Math.abs(calendar.y-preview.y)<1&&Math.abs(calendar.height-preview.height)<1);
    assert.ok(Math.abs((await start.boundingBox()).y-(await end.boundingBox()).y)<1);
   }
   await page.evaluate(()=>{
    const panel=window.panel,request=panel.request.bind(panel);
    panel.request=async(type,payload,...args)=>{
     if(payload?.action!=='absence_preview')return request(type,payload,...args);
     window.preview=payload;
     return {total:0,changes:[]};
    };
   });
   await cards.last().locator('[data-action=absence-preview-load]').click();
   assert.deepEqual(await page.evaluate(()=>window.preview),{action:'absence_preview',start:'2027-01-03',end:'2027-01-07',person:'p'});
   await noOverflow(page);
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])await test(lang+' 0.81.5 absence range and demo recovery controls',async()=>{
  const page=await browser.newPage({viewport:{width:430,height:1000},isMobile:true,hasTouch:true});
  page.setDefaultTimeout(5000);
  try{
   const people=[...structuredClone(fixture.people),{...structuredClone(fixture.people[0]),id:'sam',name:'Sam'}];
   await openHost077(page,lang,{data:{people}});
   await route(page,'edit-general');
   const group=page.locator('[data-settings-group="vacations"]');
   if(await group.getAttribute('open')===null)await group.locator(':scope > summary').click();
   await group.locator('[data-action="vacation-add"]').click();
   await group.locator('[data-action="absence-range-open"][data-key="family::0"]').click();
   const day=date=>group.locator('[data-action="absence-range-day"][data-day="'+date+'"]');
   await day('2026-11-29').click();
   assert.equal(await day('2026-11-29').getAttribute('aria-pressed'),'true');
   if(process.env.ALLTAGSHUB_CAPTURE==='1'){
    const folder=new URL('../assets/screenshots/',import.meta.url);await mkdir(folder,{recursive:true});
    await group.locator('[role="group"]').scrollIntoViewIfNeeded();
    await page.screenshot({path:new URL(lang+'-absence-range-mobile.png',folder).pathname,animations:'disabled'});
   }
   await group.locator('[data-action="absence-range-month"]').last().click();
   await day('2026-12-03').click();
   assert.deepEqual(await page.evaluate(()=>window.panel.draft.preferences.vacations),[{start:'2026-11-29',end:'2026-12-03'}]);
   await group.locator('[data-absence-person]').selectOption('sam');
   await group.locator('[data-action="person-absence-add"]').click();
   await group.locator('[data-action="absence-range-open"][data-key="person:sam:0"]').click();
   await day('2026-11-28').click();await day('2026-11-26').click();
   assert.deepEqual(await page.evaluate(()=>window.panel.draft.people.find(p=>p.id==='sam').absences),[{start:'2026-11-26',end:'2026-11-28'}]);
   assert.equal(await page.evaluate(()=>window.panel.draft.people.find(p=>p.id==='p').absences.length),0);
   assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/change')).length),0);
   await page.evaluate(()=>window.panel.startDemo());
   const before=await page.evaluate(()=>JSON.stringify(window.panel.data));
   await demoRoute(page,'settings');
   await page.locator('[data-demo-absence-person]').selectOption('1');
   await page.locator('[data-demo-absence-start]').fill('2026-12-04');
   await page.locator('[data-demo-absence-end]').fill('2026-12-06');
   await page.locator('[data-action="absence-range-open"][data-key="demo"]').click();
   assert.equal(await page.locator('[data-demo-absence-person]').inputValue(),'1');
   await page.locator('[data-action="absence-range-day"][data-day="2026-12-05"]').click();
   await page.locator('[data-action="absence-range-day"][data-day="2026-12-08"]').click();
   await page.locator('[data-action="demo-absence-add"]').click();
   assert.deepEqual(await page.evaluate(()=>window.panel.demoState.absences),[{start:'2026-12-05',end:'2026-12-08',person:'1'}]);
   await page.evaluate(()=>window.panel.demoClick('demo-quick-create',''));
   await page.locator('[data-demo-task-field="name"]').fill('Sample recovery');
   await page.locator('[data-demo-task-field="repeat"]').selectOption('weekly');
   await page.locator('[data-demo-task-field="overdue_policy"]').selectOption('redistribute');
   await page.locator('[data-action="demo-task-save"]').click();
   const task=await page.evaluate(()=>window.panel.demoState.newTasks.at(-1));
   assert.equal(task.repeat,'weekly');assert.equal(task.overdue_policy,'redistribute');
   await page.locator('[data-action="demo-exit"]').click();
   assert.equal(await page.evaluate(()=>JSON.stringify(window.panel.data)),before);
   assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/change')).length),0);
   assert.deepEqual(page.pageErrors077,[]);
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])await test(lang+' 0.81.3 settings retain nested scroll position and discard stays in place',async()=>{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  try{
   await openHost077(page,lang);
   await route(page,'edit-general');
   await page.evaluate(()=>{const p=window.panel,m=document.getElementById('mount');Object.assign(m.style,{height:'560px',overflow:'auto'});for(const key of ['modules','vacations','calendar','wall','rooms','notifications']){const group=p.shadowRoot.querySelector('[data-settings-group="'+key+'"]');if(group)group.open=true}p.render();});await openAreas(page);await wallPages(page.locator('[data-settings-group="wall"]'),'default','content');
   const field=page.locator('[data-settings-group="wall"] input[data-wall-show="wall_tasks"]');
   await field.scrollIntoViewIfNeeded();
   // WebKit can scroll an outer viewport instead of the nested mount. Set the intended scroll container explicitly.
   await field.evaluate(e=>{const mount=e.ownerDocument.getElementById('mount');mount.scrollTop+=e.getBoundingClientRect().top-mount.getBoundingClientRect().top-180;});
   const before=await page.evaluate(()=>document.getElementById('mount').scrollTop);
   assert.ok(before>100,before);
   await field.evaluate(e=>{e.click()});
   await settledNavigation(page);
   const after=await page.evaluate(()=>document.getElementById('mount').scrollTop);
   assert.ok(Math.abs(after-before)<4,JSON.stringify({before,after}));
   assert.equal(await page.locator('[data-action="discard-settings"]').isVisible(),true);
   assert.equal(await page.evaluate(()=>window.panel.settingsDirty()),true);
   assert.deepEqual(page.pageErrors077,[]);
  }finally{await page.close()}
 });
 for(const lang of ['de','en'])await test(lang+' 0.78.1 mobile polish: header, metric rows and meal controls',async()=>{
  const page=await browser.newPage({viewport:{width:430,height:1000},isMobile:true,hasTouch:true,colorScheme:'light'});
  try{
   const rows=[{id:'one',task:'t',name:'Sample task',date:'2026-11-29',person:'p',person_name:'Alex',minutes:15,done:false},{id:'two',task:'t',name:'Second task',date:'2026-11-29',person:'p',person_name:'Alex',minutes:10,done:true}];
   await openHost077(page,lang,{device:{theme:'light',accent:'linen'},data:{rows,calendar_rows:rows,preferences:{meals_enabled:true,rewards_enabled:true},family_focus:{personal:{done:1,total:3,reward_points:4},goals:[{id:'xp',current:0,target:4},{id:'tasks',current:0,target:3},{id:'team',current:0,target:2}]}}});
   const toggle=page.locator('header .workspace-header-theme');
   const capture=async name=>{if(process.env.ALLTAGSHUB_CAPTURE==='1'){const folder=new URL('../assets/screenshots/',import.meta.url);await mkdir(folder,{recursive:true});await page.screenshot({path:new URL(lang+'-'+name+'-mobile.png',folder).pathname,animations:'disabled'})}};
   const aligned=async(selector,value)=>{const boxes=await page.locator(selector).evaluateAll((nodes,value)=>nodes.map(n=>{const b=n.getBoundingClientRect(),v=n.querySelector(value).getBoundingClientRect();return {x:b.x,y:b.y,bottom:b.bottom,value:v.y}}),value);assert.ok(boxes.length>=2);for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){const a=boxes[i],b=boxes[j];if(Math.abs(a.y-b.y)<2){assert.ok(Math.abs(a.bottom-b.bottom)<=2,JSON.stringify(boxes));assert.ok(Math.abs(a.value-b.value)<=2,JSON.stringify(boxes))}}};
   for(const width of [430,390,375,320]){
    await page.setViewportSize({width,height:width===430?1000:844});await settledNavigation(page);
    assert.ok(await toggle.isVisible(),'theme toggle at '+width);
    assert.ok(await toggle.evaluate(b=>{const r=b.getBoundingClientRect(),h=b.closest('header').getBoundingClientRect();return r.width>=44&&r.height>=44&&r.left>=h.left&&r.right<=h.right}));
    await noOverflow(page);await aligned('.family-progress-grid>.family-progress-item','strong');
   }
   await toggle.click();assert.equal(await page.evaluate(()=>window.panel.getAttribute('data-theme')),'dark');
   await aligned('.family-progress-grid>.family-progress-item','strong');await noOverflow(page);
   await toggle.click();assert.equal(await page.evaluate(()=>window.panel.getAttribute('data-theme')),'light');
   await page.setViewportSize({width:430,height:1000});await settledNavigation(page);await capture('goals-polish');
   await route(page,'week');await page.locator('.calendar-metrics').waitFor();
   const filter=page.locator('.r5-calendar-filter>summary');assert.equal(await filter.locator('span').count(),1,'one label beside the icon');
   assert.equal(await filter.evaluate(e=>getComputedStyle(e,'::before').display),'none');
   for(const width of [430,390,320]){await page.setViewportSize({width,height:width===430?1000:844});await settledNavigation(page);await aligned('.calendar-metrics>section','b');await noOverflow(page)}
   await filter.click();assert.ok(await page.locator('[data-r5-person-filter]').isVisible());await page.locator('[data-action="calendar-filter-reset"]').click();await noOverflow(page);
   await page.setViewportSize({width:430,height:1000});await settledNavigation(page);await capture('calendar-polish');
   await route(page,'meals');const past=page.locator('[data-action="meal-toggle-past"]');
   // The Sunday fixture defaults to next week; verify that no past-day toggle appears there.
   assert.equal(await past.count(),0);await page.locator('[data-action="meal-today"]').click();
   const menu=page.locator('.page-more>summary');await past.waitFor({state:'attached'});const before=await page.locator('.meal-day').count();await menu.click();await past.click();assert.equal(await past.getAttribute('aria-pressed'),'true');assert.ok(await page.locator('.meal-day').count()>before);await menu.click();await past.click();assert.equal(await page.locator('.meal-day').count(),before);await noOverflow(page);
   assert.deepEqual(page.pageErrors077,[]);
  }finally{await page.close()}
 });

 for(const lang of ['de','en'])await test(lang+' 0.79 guided tour: safe practice, responsive spotlight, resume and keyboard',async()=>{
  const page=await browser.newPage({viewport:{width:430,height:1000},isMobile:true,hasTouch:true});
  try{
   await openHost077(page,lang,{device:{theme:'light',accent:'linen'},data:{preferences:{meals_enabled:true,recipes_enabled:true,shopping_enabled:true}}});
   const open=page.locator('[data-ah-tour-open]');await open.waitFor();await open.click();
   let dialog=page.locator('.ah-tour-dialog');await dialog.waitFor();
   if(process.env.ALLTAGSHUB_CAPTURE==='1'){const folder=new URL('../assets/screenshots/',import.meta.url);await mkdir(folder,{recursive:true});await page.screenshot({path:new URL(lang+'-guided-tour-center-mobile.png',folder).pathname,animations:'disabled'})}
   await dialog.locator('[data-ah-faq-open]').click();
   const faq=dialog.locator('.ah-faq');await faq.waitFor();const search=faq.locator('input[type=search]');await search.fill(lang==='de'?'Portionszahl':'servings');
   assert.ok(await faq.locator('details').count()>0);await faq.locator('summary').first().click();assert.ok(await faq.locator('details[open] .ah-faq-answer').first().isVisible());assert.ok(await faq.locator('details[open] ol li').count()>=3);assert.ok(await faq.locator('details[open] [data-ah-faq-tour]').first().isVisible());
   await search.fill('zzzz-no-faq-match');assert.equal(await faq.locator('details').count(),0);await search.fill('');await faq.locator('select').selectOption('kitchen');assert.ok(await faq.locator('details').count()>0);
   if(process.env.ALLTAGSHUB_CAPTURE==='1'){const folder=new URL('../assets/screenshots/',import.meta.url);await mkdir(folder,{recursive:true});await page.screenshot({path:new URL(lang+'-faq-mobile.png',folder).pathname,animations:'disabled'})}
   await dialog.getByRole('button',{name:lang==='de'?'Zurück zu Tutorials':'Back to tutorials'}).click();
   await dialog.getByRole('button',{name:lang==='de'?/^Geführter Einstieg/:/^Guided introduction/}).click();
   await dialog.getByRole('heading',{name:lang==='de'?'Willkommen in Alltagshub':'Welcome to Alltagshub'}).waitFor();assert.equal(await dialog.locator('h2').evaluate(e=>e.getRootNode().activeElement===e),true);assert.equal(await dialog.locator('h2').evaluate(e=>getComputedStyle(e).outlineStyle),'none');
   const next=()=>dialog.getByRole('button',{name:lang==='de'?'Weiter':'Next',exact:true});
   await next().click();await next().click();
   await dialog.getByRole('heading',{name:lang==='de'?'Deine erste Aufgabe':'Your first task'}).waitFor();
   const practice=lang==='de'?'Wäsche aufhängen':'Hang up the laundry';
   const input=dialog.getByRole('textbox');await input.fill(practice);await dialog.getByRole('button',{name:lang==='de'?'Hinzufügen':'Add',exact:true}).click();
   await dialog.getByRole('button',{name:lang==='de'?'✓ Erledigt':'✓ Complete',exact:true}).click();
   assert.equal(await dialog.locator('output').textContent(),'✓ '+practice);
   assert.equal(await page.evaluate(name=>window.panel.data.tasks.some(t=>t.name===name),practice),false);
   for(const width of [430,375,320,768,1280]){await page.setViewportSize({width,height:844});await settledNavigation(page);await dialog.waitFor();assert.ok(await dialog.locator('.ah-tour-card').evaluate(e=>{const b=e.getBoundingClientRect();return b.left>=0&&b.right<=innerWidth+1&&b.top>=0&&b.bottom<=innerHeight+1}));}
   if(process.env.ALLTAGSHUB_CAPTURE==='1'){const folder=new URL('../assets/screenshots/',import.meta.url);await mkdir(folder,{recursive:true});await page.setViewportSize({width:1280,height:800});await settledNavigation(page);await dialog.waitFor();await page.screenshot({path:new URL(lang+'-guided-tour-desktop.png',folder).pathname,animations:'disabled'})}
   await page.setViewportSize({width:430,height:1000});await settledNavigation(page);
   if(process.env.ALLTAGSHUB_CAPTURE==='1'){const folder=new URL('../assets/screenshots/',import.meta.url);await mkdir(folder,{recursive:true});await page.screenshot({path:new URL(lang+'-guided-tour-mobile.png',folder).pathname,animations:'disabled'})}
   await page.keyboard.press('Escape');await dialog.waitFor({state:'detached'});
   await route(page,'dashboard');await open.click();await dialog.getByRole('button',{name:lang==='de'?'Rundgang fortsetzen':'Resume tour'}).click();
   await dialog.getByRole('heading',{name:lang==='de'?'Deine erste Aufgabe':'Your first task'}).waitFor();
   await dialog.getByRole('button',{name:lang==='de'?'Tour pausieren und schließen':'Pause and close tour'}).click();
   assert.equal(await page.evaluate(()=>window.calls.some(x=>x.type.endsWith('/change')||x.type==='call_service')),false);
   assert.deepEqual(page.pageErrors077,[]);
  }finally{await page.close()}
 });

 for(const lang of ['de','en'])await test(lang+' 0.88 page explanation: one short card without step counter on every page',async()=>{
  const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
  try{
   await openHost077(page,lang,{data:{preferences:{meals_enabled:true,recipes_enabled:true,shopping_enabled:true,pantry_enabled:true}}});
   for(const tab of ['dashboard','shopping','week','pantry','stats']){
    await route(page,tab);await page.locator('.header-more>summary').click();await page.locator('[data-ah-tour-context]').click();
    const help=page.locator('.page-help');await help.waitFor();
    assert.ok(await help.locator('li').count()>=2,tab);assert.equal(/\d+ \/ \d+/.test(await help.innerText()),false,'no step counter');
    assert.equal(await help.locator('h2').evaluate(e=>e.getRootNode().activeElement===e),true);
    if(tab==='shopping'&&process.env.ALLTAGSHUB_CAPTURE==='1'){const folder=new URL('../assets/screenshots/',import.meta.url);await mkdir(folder,{recursive:true});await page.screenshot({path:new URL(lang+'-page-help.png',folder).pathname,animations:'disabled'})}
    if(tab==='week')await page.keyboard.press('Escape');else await help.getByRole('button',{name:lang==='de'?'Verstanden':'Got it',exact:true}).click();
    await help.waitFor({state:'detached'});
   }
   assert.equal(await page.evaluate(()=>window.calls.some(x=>x.type.endsWith('/change')||x.type==='call_service')),false);
   assert.deepEqual(page.pageErrors077,[]);
  }finally{await page.close()}
 });

 for(const lang of ['de','en'])await test(lang+' 0.79 guided tour: complete walkthrough and optional module availability',async()=>{
  const page=await browser.newPage({viewport:{width:1280,height:900}});
  try{
   await openHost077(page,lang,{data:{preferences:{shopping_enabled:false,recipes_enabled:false,meals_enabled:false,pantry_enabled:false,finance_enabled:false,ai_enabled:false,challenges_enabled:false,rewards_enabled:false}}});
   await page.locator('[data-ah-tour-open]').click();const dialog=page.locator('.ah-tour-dialog');await dialog.waitFor();
   assert.equal(await dialog.getByRole('button',{name:lang==='de'?/^Küche & Einkauf/:/^Kitchen & shopping/}).count(),0);
   assert.equal(await dialog.getByRole('button',{name:lang==='de'?/^Finanzen/:/^Finances/}).count(),0);
   assert.equal(await dialog.getByRole('button',{name:lang==='de'?/^KI-Assistent/:/^AI assistant/}).count(),0);
   await dialog.getByRole('button',{name:lang==='de'?/^Geführter Einstieg/:/^Guided introduction/}).click();
   let done=false;for(let i=0;i<20;i++){await dialog.waitFor();const finished=dialog.getByRole('button',{name:lang==='de'?'Fertig':'Done',exact:true});if(await finished.isVisible()){await finished.click();done=true;break}const forward=dialog.getByRole('button',{name:lang==='de'?/^(Weiter|Abschließen)$/:/^(Next|Finish)$/});await forward.click()}
   assert.ok(done);assert.equal(await dialog.count(),0);assert.equal(await page.evaluate(()=>{const key=Object.keys(localStorage).find(k=>k.startsWith('alltagshub:tour:v1:'));return JSON.parse(localStorage.getItem(key)).achievement}),true);
   assert.equal(await page.evaluate(()=>window.calls.some(x=>x.type.endsWith('/change')||x.type==='call_service')),false);
   assert.deepEqual(page.pageErrors077,[]);
  }finally{await page.close()}
 });

 for(const lang of ['de','en'])await test(lang+' 0.79 guided tour: child mission stays isolated and adapts to teen mode',async()=>{
  const page=await browser.newPage({viewport:{width:320,height:844},hasTouch:true,colorScheme:'dark'});
  try{
   await openAI(page,lang,'dashboard');
   await page.evaluate(async lang=>{
    const p=window.panel,{installExperienceUI}=await import('/experience-ui.js'),{installGuidedTour}=await import('/guided-tour.js');installExperienceUI(p.constructor,lang);installGuidedTour(p.constructor,lang);
    p._hass.user={id:'guided-child-fixture',is_admin:false};
    p.data={today:'2026-12-06',revision:1,access:{role:'child',restricted:true,managed:false,others:false,person_id:'p',display_name:'Mila',actions:['toggle'],child_dashboard:'adventure'},preferences:{shopping_enabled:false},tasks:[{id:'one',name:'Brush teeth',date:'2026-12-06',done:false}],shopping:[],personal_week:{done:0,total:1}};
    p.render();
   },lang);
   const open=page.locator('[data-ah-tour-open]');await open.click();const d=page.locator('.ah-tour-dialog');await d.waitFor();
   assert.equal(await d.getByRole('button',{name:lang==='de'?/^Geführter Einstieg/:/^Guided introduction/}).count(),0);
   await d.getByRole('button',{name:lang==='de'?/^Kinder-Mission/:/^Kids mission/}).click();await d.getByRole('heading',{name:lang==='de'?'Deine Mission':'Your mission'}).waitFor();
   assert.ok(await d.evaluate(x=>x.classList.contains('ah-tour-child')));
   await d.getByRole('button',{name:lang==='de'?'✓ Mission erledigt':'✓ Mission complete'}).click();assert.match(await d.locator('output').textContent(),/★/);
   assert.equal(await page.evaluate(()=>window.panel.data.tasks[0].done),false);
   await page.evaluate(()=>{window.panel.data.access.child_dashboard='teen';window.panel.render()});await d.waitFor();assert.equal(await d.evaluate(x=>x.classList.contains('ah-tour-child')),false);
   await d.getByRole('button',{name:lang==='de'?'Tour pausieren und schließen':'Pause and close tour'}).click();
   assert.equal(await page.evaluate(()=>window.calls.some(x=>x.type.endsWith('/change')||x.type==='call_service')),false);
  }finally{await page.close()}
 });
 async function finance077(page){await route(page,'finance');await page.locator('[data-action="private-new-entry"]').first().waitFor()}

 for(const lang of ['de','en'])await test(lang+' 0.77 finance booking opens alone, validates at the field and returns focus',async()=>{
  const page=await browser.newPage({viewport:{width:360,height:800},isMobile:true,hasTouch:true});
  try{
   await openHost077(page,lang,{finance:{}});await finance077(page);
   // AH-003: book name and booking action are in the first view on a 360 px phone.
   const add=page.locator('[data-action="private-new-entry"][data-id="top"]');
   assert.ok(await add.evaluate(e=>{const b=e.getBoundingClientRect();return b.top>=0&&b.bottom<=innerHeight-90}));
   assert.ok(await page.locator('[data-private-select]').evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight-90));
   assert.equal(await page.locator('[data-private-select] option[value="__new__"]').count(),1);
   // AH-008: an empty book shows one start hint instead of empty charts.
   assert.equal(await page.locator('.finance-start').count(),1);assert.equal(await page.locator('.private-chart').count(),0);
   // AH-005: add actions have their own accessible names.
   const names=await page.locator('[data-action^="private-new-"],[data-action="private-fin-new"]').evaluateAll(list=>list.map(b=>b.getAttribute('aria-label')||b.textContent.trim()));
   for(const name of (lang==='de'?['Budget hinzufügen','Vertrag hinzufügen','Sparziel hinzufügen','Regelmäßige Buchung hinzufügen']:['Add budget','Add contract','Add savings goal','Add recurring booking']))assert.ok(names.includes(name),name+' '+names.join('|'));
   // AH-001, AH-004: the booking form stands alone with its own title and focus in the first field.
   await add.click();
   assert.equal(await page.locator('.private-form h2').textContent(),lang==='de'?'Buchung hinzufügen':'Add booking');
   for(const action of ['private-export','private-csv','private-share','private-delete-record'])assert.equal(await page.locator('[data-action="'+action+'"]').count(),0,action);
   assert.equal(await page.locator('[data-private-encrypted-export]').count(),0);
   assert.equal(await page.evaluate(()=>window.panel.shadowRoot.activeElement?.dataset.privateField),'direction');
   // AH-007: an untouched form closes without a question and focus returns.
   await page.locator('[data-action="private-cancel"]').click();assert.equal(await page.locator('dialog[open]').count(),0);
   assert.equal(await page.evaluate(()=>{const a=window.panel.shadowRoot.activeElement;return a?.dataset.action+'/'+a?.dataset.id}),'private-new-entry/top');
   // AH-089, AH-012: errors appear at the amount, focus moves there, other input stays.
   await add.click();await page.locator('[data-private-field="category"]').fill(lang==='de'?'Lebensmittel':'Groceries');
   for(const bad of ['12,345','abc']){
    await page.locator('[data-private-field="amount"]').fill(bad);await page.locator('[data-action="private-save"]').click();
    const error=page.locator('[data-private-field-error="amount"]');await error.waitFor();
    assert.ok(await error.evaluate(e=>{const b=e.getBoundingClientRect();return b.top>=0&&b.bottom<=innerHeight}),bad);
    assert.equal(await page.locator('[data-private-field="amount"]').getAttribute('aria-invalid'),'true');
    assert.equal(await page.evaluate(()=>window.panel.shadowRoot.activeElement?.dataset.privateField),'amount');
    assert.equal(await page.locator('[data-private-field="category"]').inputValue(),lang==='de'?'Lebensmittel':'Groceries');
   }
   await page.locator('[data-private-field="amount"]').fill('12,34');assert.equal(await page.locator('[data-private-field-error="amount"]').count(),0);
   assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/private')&&v.payload.action==='add').length),0);
   // A touched form asks exactly once.
   await page.locator('[data-action="private-cancel"]').click();await page.locator('dialog[open]').waitFor();await page.locator('dialog [data-dialog-cancel]').click();
   assert.equal(await page.locator('[data-private-field="amount"]').inputValue(),'12,34');
   await noOverflow(page);
   assert.deepEqual(page.pageErrors077||[],[]);
  }finally{await page.close()}
 });

 for(const lang of ['de','en'])await test(lang+' 0.77 budget and contract open without ledger administration',async()=>{
  const page=await browser.newPage({viewport:{width:1280,height:900}});
  try{
   await openHost077(page,lang,{finance:{rows:[{id:'e1',amount:1234,direction:'expense',status:'booked',date:'2026-11-10',category:'Food',note:''}],total:1,categories:[{name:'Food',amount:1234}],history:[{month:'2026-11',income:0,expense:1234}],contracts:[{id:'c1',title:'Internet',amount:2999,interval:'monthly',next_date:'2026-12-01',cancellation_date:'2027-03-31',provider:'Net',reference:'',note:''}]}});
   await finance077(page);
   assert.match(await page.locator('.private-row').filter({hasText:'Internet'}).textContent(),lang==='de'?/Spätestens kündigen am 31\. ?(März|Mär)/:/Cancel by 31 Mar/);
   const filters=page.locator('.finance-filter-disclosure');assert.equal(await filters.count(),1);assert.equal(await filters.getAttribute('open'),null);await filters.locator('summary').click();assert.ok(await filters.locator('[data-private-filter="query"]').isVisible());await filters.locator('summary').click();assert.equal(await page.locator('.finance-booked-balance').count(),1);assert.equal(await page.locator('.finance-planned-balance').count(),1);await noOverflow(page);
   for(const [kind,title] of [['budgets',lang==='de'?'Budget hinzufügen':'Add budget'],['contracts',lang==='de'?'Vertrag hinzufügen':'Add contract']]){
    await page.locator('[data-action="private-new-'+kind+'"]').click();
    assert.equal(await page.locator('.private-form h2').textContent(),title);
    assert.equal(await page.locator('.private-management,[data-action="private-export"]').count(),0);
    if(kind==='contracts')assert.match(await page.locator('.private-form').textContent(),lang==='de'?/Spätestens kündigen am/:/Cancel by/);
    await page.locator('[data-action="private-cancel"]').click();
   }
   assert.ok(await page.locator('.private-chart').count()>0,'charts return once there is data');
   assert.deepEqual(page.pageErrors077||[],[]);
  }finally{await page.close()}
 });

 for(const lang of ['de','en'])await test(lang+' 0.77 cleared product search releases navigation; own quantity stays protected',async()=>{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  try{
   await openHost077(page,lang);await route(page,'shopping');
   const name=page.locator('.shopping-add-line [data-shopping-field="name"]');
   for(const q of ['Milch','Apfelsaft','Hafermilch']){await name.fill(q);await page.locator('.grocery-option').first().click()}
   await name.fill('');
   assert.deepEqual(await page.evaluate(()=>{const p=window.panel,d=p.shoppingDraft;return [d.category,d.quantity,p.hasActiveEditor()]}),['other','',false]);
   await route(page,'dashboard');assert.equal(await page.evaluate(()=>window.panel.tab),'dashboard');
   await route(page,'shopping');await name.fill('Milch');await page.locator('.grocery-option').first().click();
   await page.locator('.grocery-stepper button').last().click();await name.fill('');
   assert.equal(await page.evaluate(()=>window.panel.hasActiveEditor()),true);
   // AH-093: a milk search does not offer fruit juice as a dairy product.
   await name.fill('milch');const options=await page.locator('.grocery-option').allTextContents();
   assert.equal(options.some(x=>/Frucht- und Milchsäfte|Fruit and milk beverages/.test(x)),false);
   assert.deepEqual(page.pageErrors077||[],[]);
  }finally{await page.close()}
 });

 for(const lang of ['de','en'])await test(lang+' 0.77 areas open at the top, maintenance and inventory forms stand alone',async()=>{
  const page=await browser.newPage({viewport:{width:1280,height:700}});
  try{
   await openHost077(page,lang,{data:{pantry:Array.from({length:40},(_,i)=>({id:'p'+i,name:'Item '+i,quantity:1,minimum:0,unit:'piece',category:'pantry',location:'',expiry:'',note:''}))}});
   await route(page,'pantry');await page.evaluate(()=>{scrollTo(0,document.body.scrollHeight);window.panel.shadowRoot.querySelector('main').scrollTop=9999});
   await route(page,'edit-general');
   assert.ok(await page.evaluate(()=>scrollY<=1&&window.panel.shadowRoot.querySelector('main').scrollTop<=1));
   // AH-027: Inventory before Finances in the sidebar and in the navigation data.
   const order=await page.evaluate(()=>window.panel.navigationGroups().find(g=>g[0]==='household')[3].map(x=>x[0]));
   assert.ok(order.indexOf('inventory')<order.indexOf('finance'),order.join());
   const side=await page.locator('.workspace-sidebar [data-workspace-route]').evaluateAll(l=>l.map(b=>b.dataset.workspaceRoute));
   assert.ok(side.indexOf('inventory')<side.indexOf('finance'));
   // AH-092: while a maintenance is created, other create actions and the empty state disappear.
   await route(page,'maintenance');await page.locator('[data-action="maintenance-new"]').first().click();
   assert.equal(await page.locator('[data-action="maintenance-new"]').filter({visible:true}).count(),0);
   assert.equal(await page.locator('main .module-empty').filter({visible:true}).count(),0);
   await page.locator('[data-action="maintenance-cancel"]').click();
   // AH-091: an untouched inventory form closes without a question.
   await route(page,'inventory');await page.locator('.organization-view .pageintro button.active, .organization-view button.active').first().click();
   await page.locator('.org-actions button').last().click();assert.equal(await page.locator('dialog[open]').count(),0);
   assert.deepEqual(page.pageErrors077||[],[]);
  }finally{await page.close()}
 });

 for(const lang of ['de','en'])await test(lang+' 0.77 every page can be customized and own pages are created like the start page',async()=>{
  const page=await browser.newPage({viewport:{width:1280,height:900}});
  try{
   await openHost077(page,lang);await route(page,'pantry');
   const before=await page.evaluate(()=>[...window.panel.shadowRoot.querySelector('main').children].filter(n=>n.matches('section,div:not(.pageintro):not(.studio-toolbar)')&&!n.matches('.workspace-sidebar,nav')).map(n=>n.className));
   await page.locator('[data-studio-edit]').click();
   const cards=page.locator('.studio-section-card');assert.ok(await cards.count()>=3);
   const first=await cards.first().getAttribute('data-studio-key');
   await cards.first().locator('[data-studio-section-toggle]').click();
   await page.locator('.studio-section-card').nth(1).locator('.studio-step').last().click();
   await page.locator('[data-studio-panel="library"]').click();await page.locator('[data-studio-add="notes"]').click();
   if(process.env.ALLTAGSHUB_CAPTURE==='1'){const folder=new URL('../assets/screenshots/',import.meta.url);await mkdir(folder,{recursive:true});await page.locator('[data-studio-panel="library"]').click();await page.screenshot({path:new URL(lang+'-page-studio.png',folder).pathname,animations:'disabled'})}
   await page.locator('[data-studio-done]').click();await page.waitForFunction(()=>!window.panel.busy);
   const saved=await page.evaluate(()=>window.saved.at(-1).pages.pantry.desktop);
   assert.deepEqual(saved[0],{id:'section',key:first,size:'xl',settings:{hidden:true}});
   assert.ok(saved.some(x=>x.id==='notes'));assert.ok(saved.every(x=>x.id!=='section'||/^section-[a-z0-9]+$/.test(x.key)&&x.key.length<=24));
   assert.equal(await page.locator('.page-studio-widgets .studio-widget[data-studio-id="notes"]').count(),1);
   assert.equal(await page.locator('[data-page-studio-hidden]').count()>=1,true);
   await noOverflow(page);
   // A page that holds focus is never reordered under the cursor.
   await page.locator('[data-pantry-field="name"],.shopping-editor input').first().focus();await page.evaluate(()=>window.panel.render());
   // Own page: name, widgets, navigation entry.
   await page.locator('[data-workspace-route="mypage-new"]').click();await page.locator('dialog input').fill(lang==='de'?'Garten':'Garden');await page.locator('dialog [data-dialog-confirm]').click();
   await page.locator('[data-studio-add="tasks"]').waitFor();await page.locator('[data-studio-add="tasks"]').click();await page.locator('[data-studio-done]').click();await page.waitForFunction(()=>!window.panel.busy);
   const custom=await page.evaluate(()=>window.saved.at(-1).custom_pages);
   assert.equal(custom.length,1);assert.equal(custom[0].title,lang==='de'?'Garten':'Garden');assert.deepEqual(custom[0].studio.desktop,[{id:'tasks',size:'l'}]);
   assert.equal(await page.locator('.custom-page-hero h2').textContent(),lang==='de'?'Garten':'Garden');
   if(process.env.ALLTAGSHUB_CAPTURE==='1'){const folder=new URL('../assets/screenshots/',import.meta.url);await page.screenshot({path:new URL(lang+'-custom-page.png',folder).pathname,animations:'disabled'})}
   const routeKey='mypage:'+custom[0].id;assert.equal(await page.locator('[data-workspace-route="'+routeKey+'"]').getAttribute('aria-current'),'page');
   await route(page,'dashboard');await page.locator('[data-workspace-route="'+routeKey+'"]').click();assert.equal(await page.locator('.studio-widget[data-studio-id="tasks"]').count(),1);
   // Delete from the More panel.
   await page.locator('[data-studio-edit]').click();await page.locator('[data-studio-panel="more"]').click();await page.locator('[data-custom-page-delete]').click();await page.locator('dialog [data-dialog-confirm]').click();
   await page.waitForFunction(()=>window.panel.tab==='dashboard');assert.deepEqual(await page.evaluate(()=>window.saved.at(-1).custom_pages),[]);
   assert.equal(await page.evaluate(()=>window.calls.filter(v=>v.type.endsWith('/change')).length),0);
   assert.deepEqual(page.pageErrors077||[],[]);
  }finally{await page.close()}
 });

 for(const lang of ['de','en'])await test(lang+' 0.77 seasonal scenes are playful, decorative only and calm with reduced motion',async()=>{
  for(const motion of ['no-preference','reduce']){
   const page=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:motion});
   try{
    await openHost077(page,lang,{device:{accent:'christmas',decor:'playful'}});
    const hero=page.locator('.dashboard-hero');await hero.waitFor();
    assert.equal(await hero.getAttribute('data-season-stage'),'christmas');
    assert.equal(await page.locator('.season-art .scene-santa').count(),1);assert.ok(await page.locator('.scene-bulb').count()>=12);
    assert.equal(await page.locator('header .season-strip').count(),1);
    for(const node of ['.season-scene','.season-art'])assert.equal(await page.locator(node).evaluate(e=>getComputedStyle(e).pointerEvents+'/'+e.getAttribute('aria-hidden')),'none/true');
    // The greeting and every hero action stay clickable above the decoration.
    for(const button of await page.locator('.dashboard-hero button').filter({visible:true}).all()){const ok=await button.evaluate(b=>{const r=b.getBoundingClientRect();const top=b.getRootNode().elementFromPoint(r.left+r.width/2,r.top+r.height/2);return top===b||b.contains(top)});assert.ok(ok)}
    // 0.77.1: greeting text and actions never run under the artwork, wide or narrow.
    for(const width of [1440,1100,760,390]){await page.setViewportSize({width,height:800});await page.waitForTimeout(60);
     const overlaps=await page.locator('.dashboard-hero').evaluate(h=>{const a=h.querySelector('.season-art').getBoundingClientRect();return [...h.querySelectorAll('h2,p,button')].filter(e=>e.getClientRects().length).filter(e=>{const r=e.getBoundingClientRect();return r.right>a.left+2&&r.left<a.right-2&&r.bottom>a.top+2&&r.top<a.bottom-2}).map(e=>e.textContent.trim())});
     assert.deepEqual(overlaps,[],'width '+width);
     // The actions stand side by side below the greeting, starting where the greeting starts.
     const spots=await page.locator('.dashboard-hero').evaluate(h=>{const box=n=>n.getBoundingClientRect(),title=box(h.querySelector('h2'));return {left:title.left,bottom:title.bottom,rows:[...h.querySelectorAll('.page-actions>button')].filter(n=>n.offsetWidth).map(n=>({left:box(n).left,top:box(n).top}))}});
     assert.ok(spots.rows.length);assert.ok(Math.abs(spots.rows[0].left-spots.left)<=4,JSON.stringify(spots));assert.ok(spots.rows[0].top>=spots.bottom);assert.equal(new Set(spots.rows.map(r=>Math.round(r.top))).size,1,JSON.stringify(spots))}
    // The design stays in place between redraws, and a field that redraws while it loses focus does no harm.
    assert.deepEqual(await page.evaluate(()=>{const p=window.panel,root=p.shadowRoot,design=root.firstElementChild,field=document.createElement('input');root.querySelector('main').append(field);field.focus();let nested=0;field.addEventListener('blur',()=>{nested++;p.render()});p.render();
     return {nested,same:root.firstElementChild===design,mains:root.querySelectorAll('main').length,headers:root.querySelectorAll('header').length}}),{nested:1,same:true,mains:1,headers:1});
    // Safari keeps wrong row heights after turning. Every settled change of width measures all text once, and leaves nothing behind.
    await page.evaluate(()=>{const p=window.panel;window.measured=0;new MutationObserver(rows=>{window.measured+=rows.filter(r=>/letter-spacing/.test(r.oldValue||'')).length}).observe(p,{attributes:true,attributeFilter:['style'],attributeOldValue:true})});
    await page.setViewportSize({width:844,height:390});await page.waitForFunction(()=>window.measured===1);await page.setViewportSize({width:390,height:844});await page.waitForFunction(()=>window.measured===2);
    assert.equal(await page.evaluate(()=>window.panel.style.letterSpacing),'');
    await page.setViewportSize({width:1280,height:800});await settledNavigation(page);
    assert.equal(await page.evaluate(()=>window.panel.navigationGroups().some(g=>g[0]==='mine')),false,'no extra group without own pages');
    assert.ok(await page.evaluate(()=>window.panel.navigationGroups().find(g=>g[0]==='admin')[3].some(x=>x[0]==='mypage-new')));
    const animated=await page.locator('.scene-bulb').first().evaluate(e=>e.getAnimations().length);
    assert.equal(animated>0,motion==='no-preference');
    // Theme switch replaces the scene; New Year bursts once per session and continues across re-renders.
    await route(page,'edit-general');await page.locator('.local-appearance>summary').click();for(const key of ['christmas','newyear','winter','easter','summer','autumn','halloween']){await page.locator('[data-color-choice="'+key+'"]').click();assert.equal(await page.locator('[data-color-choice="'+key+'"] .appearance-motif').count(),1);assert.ok(await page.locator('[data-color-choice="'+key+'"] .appearance-active').isVisible())}
    await page.locator('[data-color-choice="newyear"]').click();await page.locator('[data-decor-choice="festive"]').click();
    assert.equal(await page.locator('[data-decor-choice="festive"]').getAttribute('aria-pressed'),'true');
    await route(page,'dashboard');assert.equal(await page.locator('.scene-santa').count(),0);assert.equal(await page.locator('.scene-burst').count(),2);
    if(motion==='no-preference'){assert.equal(await hero.getAttribute('data-season-burst'),'true');const progress=()=>page.locator('.scene-spark').first().evaluate(e=>{const t=e.getAnimations()[0].effect.getComputedTiming();return t.currentIteration+t.progress});const a=await progress();await page.waitForTimeout(300);await page.evaluate(()=>window.panel.render());assert.ok(await progress()>=a,'motion continues after a data update')}
    // Animations can be switched off separately; the motifs stay.
    await route(page,'edit-general');await page.locator('input[data-scene-motion]').uncheck();await route(page,'dashboard');
    assert.equal(await page.locator('.scene-spark').first().evaluate(e=>e.getAnimations().length),0);assert.equal(await page.locator('.scene-burst').count(),2);
    await page.setViewportSize({width:360,height:760});await settledNavigation(page);await noOverflow(page);
    for(const decor of ['subtle','playful']){await route(page,'edit-general');await page.locator('[data-decor-choice="'+decor+'"]').click();await route(page,'dashboard');assert.equal(await page.locator('header .season-strip').count(),decor==='subtle'?0:1);await noOverflow(page)}
    if(process.env.ALLTAGSHUB_CAPTURE==='1'&&motion==='reduce'){const folder=new URL('../assets/screenshots/',import.meta.url);await mkdir(folder,{recursive:true});await page.setViewportSize({width:1280,height:800});await settledNavigation(page);for(const key of ['christmas','newyear','winter','easter','summer','autumn','halloween']){await route(page,'edit-general');await page.locator('[data-color-choice="'+key+'"]').click();await route(page,'dashboard');await page.screenshot({path:new URL(lang+'-season-'+key+'-playful.png',folder).pathname,clip:{x:0,y:0,width:1280,height:380},animations:'disabled'})}
     // Marketing source images for tools/readme-showcase.mjs: one desktop and one phone per theme, dark for the night themes.
     for(const key of ['christmas','newyear','winter','easter','summer','autumn','halloween']){const mode=['newyear','winter','halloween'].includes(key)?'dark':'light';await page.setViewportSize({width:1280,height:800});await settledNavigation(page);await route(page,'edit-general');await page.locator('[data-theme-choice="'+mode+'"]').click();await page.locator('[data-color-choice="'+key+'"]').click();if(key==='christmas'){await route(page,'dashboard');await page.screenshot({path:new URL(lang+'-season-christmas-desktop.png',folder).pathname,animations:'disabled'})}await page.setViewportSize({width:390,height:844});await settledNavigation(page);await route(page,'dashboard');await page.screenshot({path:new URL(lang+'-season-'+key+'-phone.png',folder).pathname,animations:'disabled'})}
     await route(page,'edit-general');await page.locator('[data-theme-choice="system"]').click()}
    assert.deepEqual(page.pageErrors077||[],[]);
  }finally{await page.close()}
  }
 });

 async function auditProgressAndCalendar(page){
  await page.addScriptTag({path:new URL('../node_modules/axe-core/axe.min.js',import.meta.url).pathname});
  const findings=await page.evaluate(async()=>{
   document.title='Alltagshub';document.documentElement.lang=window.panel.getAttribute('lang')||'de';
   const report=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}});
   return report.violations.map(v=>[v.id,v.nodes.slice(0,2).map(n=>[n.target,n.failureSummary])]);
  });
  assert.deepEqual(findings,[]);
 }

 for(const lang of ['de','en'])await test(lang+' calendar planner month people editing availability and reviewed import',async()=>{
  const page=await browser.newPage({viewport:{width:1280,height:950}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  try{
   await openAI(page,lang,'week');
   await page.evaluate(async({lang})=>{
    const p=window.panel,{installCalendarUI}=await import('/calendar-ui.js'),data={...p.data,today:'2026-11-29',week:'2026-11-23',calendar_week:'2026-11-23',people:[{id:'p',name:'Alex',absences:[]},{id:'q',name:'Sam',absences:[]}]};p.data=data;
    p._hass.states={'calendar.home':{entity_id:'calendar.home',state:'off',attributes:{friendly_name:lang==='de'?'Familie':'Family'}},'calendar.school':{entity_id:'calendar.school',state:'off',attributes:{friendly_name:lang==='de'?'Schule':'School'}}};
    p.dashboardLayout={...p.dashboardDefault(),calendars:{ids:['calendar.home','calendar.school'],kinds:{},dashboard:false,people:{p:['calendar.home'],q:['calendar.school']}}};p.dashboardLoaded=true;p.dashboardInitialized=true;
    let events=[{calendar:'calendar.home',uid:'event-1',recurrence_id:'20261129T090000',rrule:'FREQ=WEEKLY',start:'2026-11-29T09:00:00+01:00',end:'2026-11-29T10:00:00+01:00',summary:lang==='de'?'Familienfrühstück':'Family breakfast',description:'',location:''},{calendar:'calendar.school',uid:'',recurrence_id:'',rrule:'',start:'2026-11-30',end:'2026-12-01',summary:lang==='de'?'Schulfest':'School event',description:'',location:''}];
    window.calendarPlanCalls=[];const old=p._hass.callWS;p._hass.callWS=async v=>{
     if(v.type.endsWith('/get'))return structuredClone(data);if(v.type.endsWith('/dashboard'))return v.payload?.layout||p.dashboardLayout;if(v.type.endsWith('/calendar_read'))return {events,failed:[]};
     if(v.type.endsWith('/calendar_plan')){
      const x=v.payload;window.calendarPlanCalls.push(structuredClone(x));
      if(x.action==='read')return {start:x.start,end:x.end,events:events.filter(e=>e.end.slice(0,10)>=x.start&&e.start.slice(0,10)<x.end),incomplete:[],capabilities:{'calendar.home':{create:true,update:true,delete:true},'calendar.school':{create:false,update:false,delete:false}}};
      if(x.action==='privacy'){events=events.map(e=>e.uid===x.uid?{...e,hide:x.hide,hide_scope:'event'}:e);return {rules:[],others:[]}}
      if(x.action==='import')return {text:x.text,drafts:[{summary:'Imported meeting',start:'2026-11-29T13:00',end:'2026-11-29T14:00',warnings:['review_extracted_text']}]};
      if(x.action==='create'){events=[...events,{...x.event,start:x.event.start.length===16?x.event.start+'+01:00':x.event.start,end:x.event.end.length===16?x.event.end+'+01:00':x.event.end,calendar:x.calendar,uid:'new-event',recurrence_id:'',rrule:x.event.rrule||''}];return {saved:true}}
      if(x.action==='update'){events=events.map(e=>e.uid===x.uid?{...e,...x.event,start:x.event.start.length===16?x.event.start+'+01:00':x.event.start,end:x.event.end.length===16?x.event.end+'+01:00':x.event.end}:e);return {saved:true}}
     }return old(v)
    };installCalendarUI(p.constructor,lang);p.render();
   },{lang});
   await page.setViewportSize({width:393,height:852});
   await page.evaluate(async lang=>{const p=window.panel,{installMobileUI}=await import('/mobile-ui.js');installMobileUI(p.constructor,lang);p.render()},lang);
   assert.equal(await page.locator('.calendar-title-tools .calendar-quick-tools .calendar-more-list button').count(),2);
   const weekTools=page.locator('.calendar-title-tools .calendar-quick-tools>.calendar-more-menu>summary');
   assert.equal(await weekTools.count(),1);
   for(const width of [320,393,768,1024]){
    await page.setViewportSize({width,height:852});await noOverflow(page);
    const centers=await weekTools.evaluateAll(nodes=>nodes.map(n=>{const r=n.getBoundingClientRect();return Math.round(r.y+r.height/2)}));
    assert.equal(new Set(centers).size,1,'Calendar actions stay in one heading row');
   }
   await page.setViewportSize({width:393,height:852});
   const emptyDays=page.locator('.week-grid>.day-card.day-card-empty:not(.current-day)');
   assert.ok(await emptyDays.count()>0);
   assert.ok((await emptyDays.evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().height))).every(h=>h<=38),'Empty dates remain visible but compact');
   await page.setViewportSize({width:1280,height:950});
   await page.locator('[data-calendar-plan-mode="month"]').click();await page.locator('[data-calendar-plan-day="2026-11-29"] [data-calendar-plan-event]').waitFor();
   assert.equal(await page.locator('[data-calendar-plan-day]').count(),42);
   // 0.88: hide an event from someone. The choice is stored on its own and labels the event.
   await page.locator('[data-calendar-plan-day="2026-11-29"] [data-calendar-plan-event]').click();const hide=page.locator('.calendar-planner-editor .calendar-visibility');await hide.locator('summary').click();
   await hide.locator('[data-calendar-hide="q"]').check();assert.ok(await hide.locator('[data-calendar-hide="wall"]').isChecked());assert.ok(await hide.locator('[data-calendar-hide="wall"]').isDisabled(),'the shared wall never shows what one person must not see');
   await hide.locator('[data-calendar-hide-save]').click();await page.waitForFunction(()=>window.calendarPlanCalls.some(x=>x.action==='privacy'));
   assert.deepEqual(await page.evaluate(()=>{const x=window.calendarPlanCalls.find(x=>x.action==='privacy');return [x.op,x.scope,x.calendar,x.uid,[...x.hide].sort()]}),['set','event','calendar.home','event-1',['q','wall']]);
   await page.locator('[data-calendar-plan-cancel]').click();
   await page.locator('[data-calendar-plan-day="2026-11-30"] [data-calendar-plan-event]').click();assert.ok(await page.locator('[data-calendar-plan-save]').isDisabled());assert.equal(await page.locator('[data-calendar-plan-delete]').count(),0);await page.locator('[data-calendar-plan-cancel]').click();await noOverflow(page);
   await page.setViewportSize({width:393,height:852});
   await page.evaluate(async lang=>{const p=window.panel,{installMobileUI}=await import('/mobile-ui.js');installMobileUI(p.constructor,lang);p.render()},lang);
   await auditProgressAndCalendar(page);
   const titleTools=page.locator('.calendar-title-tools');assert.ok(await titleTools.isVisible());
   assert.ok(await titleTools.locator('.calendar-more-menu>summary svg').isVisible());
   // 0.88: refresh, import and calendar settings share the menu, each exactly once.
   await titleTools.locator('.calendar-more-menu>summary').click();
   assert.deepEqual((await titleTools.locator('.calendar-more-list button').allInnerTexts()).map(x=>x.trim()),lang==='de'?['Aktualisieren','Importieren','Kalender verwalten']:['Refresh','Import','Calendar settings']);
   assert.equal(await titleTools.getByRole('button',{name:lang==='de'?'Aktualisieren':'Refresh',exact:true}).count(),1);
   await titleTools.locator('.calendar-more-menu>summary').click();
   for(const width of [320,393,768,1024]){await page.setViewportSize({width,height:852});await noOverflow(page)}
   await page.setViewportSize({width:393,height:852});
   const firstWeek=await page.locator('[data-calendar-plan-day]').evaluateAll(nodes=>nodes.slice(0,7).map(n=>n.getBoundingClientRect().top));
   assert.equal(new Set(firstWeek).size,1);
   await page.locator('[data-calendar-plan-day="2026-11-30"] [data-calendar-plan-open-day]').click();
   await page.locator('.month-agenda').getByText(/Schulfest|School/).first().waitFor({timeout:3000});
   await noOverflow(page);
   await page.setViewportSize({width:1280,height:900});
   await page.locator('[data-calendar-plan-day="2026-11-29"] [data-calendar-plan-event]').click();
   const form=page.locator('[data-calendar-planner-editor]');await form.locator('input[maxlength="250"]').fill('Updated breakfast');
   assert.equal(await page.evaluate(()=>window.calendarPlanCalls.filter(x=>x.action==='update').length),0);
   await form.locator('[data-calendar-plan-save]').click();await page.getByText('Updated breakfast',{exact:true}).waitFor();assert.equal(await page.evaluate(()=>window.calendarPlanCalls.find(x=>x.action==='update').scope),'single');
   await page.locator('[data-calendar-plan-day="2026-11-29"] [data-calendar-plan-event]').dragTo(page.locator('[data-calendar-plan-day="2026-11-28"]'));
   await page.locator('[data-calendar-planner-editor]').waitFor();assert.match(await page.locator('[data-calendar-planner-editor] input[type="datetime-local"]').first().inputValue(),/^2026-11-28T09:00/);await page.locator('[data-calendar-plan-cancel]').click();

   if(!await page.locator('[data-calendar-plan-mode="people"]').isVisible())await openMoreViews(page);await openMoreViews(page);await page.locator('[data-calendar-plan-mode="people"]').click();await page.locator('.calendar-plan-person').first().getByText('Updated breakfast',{exact:true}).waitFor();assert.equal(await page.locator('.calendar-plan-person').count(),3);
   await openMoreViews(page);await page.locator('[data-calendar-plan-mode="availability"]').click();await page.locator('.calendar-plan-availability input[type=checkbox]').first().check();await page.locator('.calendar-plan-availability input[type=checkbox]').nth(1).check();
   await page.locator('.calendar-plan-availability button').first().click();await page.locator('[data-calendar-plan-cancel]').click();
   assert.deepEqual(await page.locator('.calendar-family-row [data-calendar-plan-mode]').evaluateAll(n=>n.map(b=>b.getAttribute('aria-pressed'))),['false','true','false'],'Sibling family views stay one tap away');
   await page.locator('.calendar-more-menu>summary').click();
   await page.getByRole('button',{name:lang==='de'?'Importieren':'Import',exact:true}).click();
   await page.locator('.calendar-plan-import textarea').fill('Meeting 29.11.2026 13:00 - 14:00');await page.locator('.calendar-plan-import button[type=submit]').click();await page.getByText('Imported meeting',{exact:true}).waitFor();
   assert.equal(await page.evaluate(()=>window.calendarPlanCalls.filter(x=>x.action==='create').length),0);
   await page.locator('.calendar-plan-import-row button').click();assert.equal(await page.locator('[data-calendar-planner-editor] input[maxlength="250"]').inputValue(),'Imported meeting');
   await page.locator('[data-calendar-plan-save]').click();await page.waitForFunction(()=>window.calendarPlanCalls.some(x=>x.action==='create'));
   await page.setViewportSize({width:390,height:844});await noOverflow(page);
   await page.evaluate(()=>{window.panel.data.access={...window.panel.data.access,restricted:true,role:'child'};window.panel.render()});assert.equal(await page.locator('.calendar-planner-content').count(),0);assert.deepEqual(errors,[]);
  }finally{await page.close()}
 });

 for(const lang of ['de','en'])await test(lang+' 0.81.7 progress modes with tasks-only calendar and agreed reward requests',async()=>{
  const page=await browser.newPage({viewport:{width:393,height:852}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  try{
   await openAI(page,lang,'week');
   await page.evaluate(async lang=>{
    const p=window.panel,{installCalendarUI}=await import('/calendar-ui.js');
    p.data.today='2026-11-29';p.data.week=p.data.calendar_week='2026-11-23';p._hass.states={};
    p.dashboardLayout={...p.dashboardDefault(),calendars:{ids:[],kinds:{}}};
    p.dashboardLoaded=true;p.dashboardInitialized=true;
    const task={id:'saved',name:'Saved household task',person:'p',date:'2026-11-29',done:false,minutes:20};
    p.data.calendar_rows=[task];p.filter='';p.roomFilter='';p.focusFilter='all';
    p.request=async(t,v)=>{
     window.calls.push({type:t,payload:v});
     if(t==='calendar_plan')return {start:v.start,end:v.end,events:[],tasks:[{...task,id:'future',date:'2026-12-01',name:'Saved next week'}],capabilities:{},incomplete:[]};
     if(t==='dashboard')return p.dashboardLayout;
     return p.data;
    };
    installCalendarUI(p.constructor,lang);p.render();
   },lang);
   await page.locator('[data-calendar-event-view="agenda"]').click();
   await page.locator('.calendar-task-list-row').getByText('Saved household task',{exact:true}).waitFor();
   await openMoreViews(page);await page.locator('[data-calendar-event-view="sources"]').click();
   assert.equal(await page.locator('.calendar-task-list-group .calendar-task-list-row').count(),1);
   await page.locator('[data-calendar-plan-mode="month"]').click();
   await page.locator('[data-calendar-plan-day="2026-12-01"] [data-calendar-plan-open-day][data-has-events="true"]').waitFor();
   assert.match(await page.locator('[data-calendar-plan-day="2026-12-01"] [data-calendar-plan-open-day]').getAttribute('aria-label'),/\b1$/);
   await page.locator('[data-calendar-plan-day="2026-12-01"] [data-calendar-plan-open-day]').click();
   await page.locator('.month-agenda').getByText(/Saved next week/).waitFor();
   if(process.env.ALLTAGSHUB_CAPTURE==='1')await page.screenshot({path:new URL('../assets/screenshots/'+lang+'-calendar-tasks-month.png',import.meta.url).pathname,animations:'disabled'});
   assert.equal(await page.evaluate(()=>window.calls.some(x=>x.type==='calendar_plan'&&x.payload.include_tasks===true&&x.payload.calendars.length===0)),true);
   await page.locator('.calendar-event-filter summary').click();
   await page.locator('[data-calendar-filter-query]').fill('No such task');
   await page.locator('[data-calendar-filter-apply]').click();
   assert.equal(await page.locator('.month-task-count').count(),0);
   await noOverflow(page);
   await page.evaluate(()=>{
    const p=window.panel;p.data.self_person='p';p.data.preferences.challenges_enabled=true;p.data.preferences.rewards_enabled=true;p.data.preferences.progress_mode='family';
    window.shop={available:100,earned:100,spent:0,rewards:[{id:'agreed',title:'Movie night',cost:50,managed:true,approval_required:true}],redemptions:[],requests:[],revision:1};
    const old=p.request.bind(p);p.request=async(t,v)=>{
     if(t!=='reward')return old(t,v);
     window.calls.push({type:t,payload:v});
     if(v.action==='adult_request'){window.shop.requests=[{id:'rq',reward_id:'agreed',title:'Movie night',cost:50,status:'pending'}];window.shop.revision++}
     if(v.action==='adult_cancel'){window.shop.requests[0].status='cancelled';window.shop.revision++}
     return structuredClone(window.shop);
    };p.render();
   });
   await route(page,'rewards');
   await page.locator('[data-action="reward-request"]').waitFor();assert.equal(await page.locator('[data-action="reward-edit"],[data-action="reward-redeem"]').count(),0);
   await page.locator('[data-action="reward-request"]').click();
   await page.locator('[data-action="reward-withdraw"]').waitFor();
   if(process.env.ALLTAGSHUB_CAPTURE==='1'){await page.locator('[data-action="reward-withdraw"]').scrollIntoViewIfNeeded();await page.screenshot({path:new URL('../assets/screenshots/'+lang+'-reward-approval-phone.png',import.meta.url).pathname,animations:'disabled'})}
   assert.equal(await page.evaluate(()=>window.shop.available),100);
   await page.locator('[data-action="reward-withdraw"]').click();
   await page.waitForFunction(()=>window.shop.requests[0].status==='cancelled');
   await noOverflow(page);assert.deepEqual(errors,[]);
  }finally{await page.close()}
 });

 for(const lang of ['de','en'])await test(lang+' 0.81.7 progress modes and admin-managed adult reward offer',async()=>{
  const page=await browser.newPage({viewport:{width:393,height:852}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  try{
   await openAI(page,lang,'dashboard');
   await page.evaluate(async lang=>{
    const p=window.panel,{installExperienceUI}=await import('/experience-ui.js');installExperienceUI(p.constructor,lang);
    p.data.settings_unlocked=true;p.data.preferences.challenges_enabled=true;p.data.preferences.rewards_enabled=true;
    p.data.access={role:'admin',restricted:false};p.accessAdmin={revision:1,profiles:[{id:'member-fixture',name:'Alex',role:'member',avatar:'default'}],devices:[]};
    window.managedShop={rewards:[],requests:[],archived:[],revision:1};p.request=async(t,v)=>{
     window.calls.push({type:t,payload:v});const shop=window.managedShop;
     if(v.action==='adult_admin_add'){shop.rewards=[{id:'offer',title:v.title,cost:v.cost,managed:true,approval_required:v.approval_required,kind:v.kind}];shop.revision++}
     if(v.action==='adult_admin_archive'){shop.archived=shop.rewards;shop.rewards=[];shop.revision++}
     if(v.action==='catalog_group_add'){shop.rewards=[{id:'group-offer',title:v.title,cost:v.cost,managed:true,catalog_group:'group',approval_required:true,kind:v.kind}];shop.revision++}
     return structuredClone(shop);
    };p.render();
   },lang);
   const panel=page.locator('.child-reward-panel');await panel.locator('summary').click();
   await panel.getByRole('button',{name:lang==='de'?'Belohnungen laden':'Load rewards',exact:true}).click();
   await panel.getByRole('textbox',{name:lang==='de'?'Belohnung':'Reward',exact:true}).fill('Movie night');
   await panel.getByRole('combobox',{name:lang==='de'?'Art':'Type',exact:true}).selectOption('family');
   await panel.getByRole('checkbox',{name:lang==='de'?'Freigabe erforderlich':'Approval required'}).uncheck();
   await panel.getByRole('button',{name:lang==='de'?'Belohnung hinzufügen':'Add reward',exact:true}).click();
   await panel.getByText('Movie night',{exact:true}).waitFor();
   const add=await page.evaluate(()=>window.calls.find(x=>x.payload?.action==='adult_admin_add').payload);
   assert.equal(add.user_id,'member-fixture');assert.equal(add.approval_required,false);assert.equal(add.kind,'family');
   assert.equal(await panel.locator('strong').getByText(/available|verfügbar/i).count(),0);
   await panel.getByRole('button',{name:lang==='de'?'Archivieren':'Archive',exact:true}).click();
   await panel.getByText(lang==='de'?'Archiv':'Archive',{exact:true}).click();
   await panel.getByRole('button',{name:lang==='de'?'Wiederherstellen':'Restore',exact:true}).waitFor();
   await page.evaluate(()=>{const p=window.panel;p.accessAdmin.profiles.push({id:'child-fixture',name:'Mia',role:'child',child_dashboard:'adventure',avatar:'default'});p.render()});
   const group=page.locator('[data-access-user="member-fixture"] .child-reward-panel');
   if(await group.getAttribute('open')===null)await group.locator('summary').first().click();
   await group.getByRole('textbox',{name:lang==='de'?'Belohnung':'Reward',exact:true}).fill('Family trip');
   await group.getByRole('combobox',{name:lang==='de'?'Art':'Type',exact:true}).selectOption('family');
   await group.getByText(lang==='de'?'Weitere Personen aus dem Haushalt auswählen':'Choose additional household members',{exact:true}).click();
   await group.getByRole('checkbox',{name:'Mia',exact:true}).check();
   await group.getByRole('button',{name:lang==='de'?'Belohnung hinzufügen':'Add reward',exact:true}).click();
   await group.getByText('Family trip',{exact:true}).waitFor();
   const batch=await page.evaluate(()=>window.calls.find(x=>x.payload?.action==='catalog_group_add').payload);
   assert.deepEqual(batch.target_ids,['member-fixture','child-fixture']);assert.equal(batch.kind,'family');
   await noOverflow(page);assert.deepEqual(errors,[]);
  }finally{await page.close()}
 });

 for(const lang of ['de','en'])await test(lang+' 0.81.7 progress modes and task missions',async()=>{
  const page=await browser.newPage({viewport:{width:430,height:1000},reducedMotion:'reduce'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  try{
   await open(page,lang,false);
   await page.evaluate(lang=>{
    const p=window.panel,v={points:14,target:20,possible:25,completed:3,goal_met:false};
    p.data.self_person='p';p.data.preferences.challenges_enabled=true;
    p.data.preferences.progress_mode='family';
    p.data.challenges={mode:'family',household:v,personal:{...v,achievements:['first']},
     profile:{name:'Alex',xp:148,earned_points:212,level:2,level_xp:48,next_level_xp:100,completed:31,series:{current:3,best:5,target:3},bonuses:[{kind:'weekly',day:'2026-11-23',amount:10,active:true}],history:[{week:'2026-11-23',points:14,xp:8,level:2}]},
     shared:{level:4,xp:376,level_xp:76,next_level_xp:100},team:[],goals:[],
     missions:[{id:'m',title:lang==='de'?'Küche organisieren':'Organise the kitchen',current:3,target:5,start:'2026-11-23',end:'2026-11-29',status:'active'}]};
    p.render();
   },lang);
   await route(page,'challenges');
   await auditProgressAndCalendar(page);
   assert.match(await page.locator('.challenge-profile').innerText(),/148 Hubits/);
   assert.match(await page.locator('.progress-detail').nth(1).innerText(),/376 Hubits/);
   await noOverflow(page);
   await page.locator('[data-mission-editor] summary').click();
   await page.setViewportSize({width:320,height:844});await noOverflow(page);
   if(process.env.ALLTAGSHUB_CAPTURE==='1'){
    const original=page.viewportSize();
    await page.setViewportSize({width:430,height:1230});
    await page.locator('[data-mission-editor]').evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
    await page.locator('[data-mission-editor]').screenshot({path:new URL('../assets/screenshots/'+lang+'-mission-editor.png',import.meta.url).pathname});
    await page.setViewportSize(original);
   }
   await page.locator('[data-mission="title"]').fill('Weekend');
   await page.locator('[data-mission="repeatable"]').check();
   await page.locator('[data-op="create"]').click();
   await page.waitForFunction(()=>window.calls.some(c=>c.payload?.action==='mission'));
   assert.equal(await page.evaluate(()=>window.calls.find(c=>c.payload?.action==='mission').payload.title),'Weekend');
   assert.equal(await page.evaluate(()=>window.calls.find(c=>c.payload?.action==='mission').payload.repeatable),true);
   await page.evaluate(()=>{const p=window.panel;p.data.challenges.mode='minimal';p.render()});
   assert.equal(await page.locator('.challenge-profile,[data-mission-editor]').count(),0);
   await route(page,'edit-general');
   await page.evaluate(()=>{window.panel.shadowRoot.querySelector('[data-settings-group="progress"]').open=true});
   await page.locator('[data-progress-mode]').selectOption('motivation');
   assert.equal(await page.evaluate(()=>window.panel.draft.preferences.progress_mode),'motivation');
   assert.equal(await page.evaluate(()=>window.panel.data.preferences.progress_mode),'family');
   // Mode and switches come first, the details stay folded until someone needs them.
   assert.equal(await page.locator('[data-pref="level_growth"]').isVisible(),false);
   const unfold=()=>page.evaluate(()=>{for(const d of window.panel.shadowRoot.querySelectorAll('[data-settings-group="progress"] details[data-part]'))d.open=true});await unfold();
   await page.locator('[data-pref="level_growth"]').fill('25');await page.locator('[data-pref="level_growth"]').blur();
   assert.equal(await page.evaluate(()=>Number(window.panel.draft.preferences.level_growth)),25);
   await unfold();await page.locator('[data-pref="xp_difficulty"]').check();
   await unfold();await page.locator('[data-pref="xp_responsibility"]').check();
   await unfold();await page.locator('[data-pref="weekly_bonus"]').fill('250');await page.locator('[data-pref="weekly_bonus"]').blur();
   await unfold();await page.locator('[data-pref="series_bonus"]').fill('100');await page.locator('[data-pref="series_bonus"]').blur();
   await unfold();await page.locator('[data-pref="streak_frequency"]').selectOption('daily');
   await unfold();await page.locator('details').filter({has:page.locator('[data-level-title]')}).last().locator('summary').first().click();
   await page.locator('[data-level-title="0"][data-title-field="1"]').fill('Alltagsprofi');
   assert.equal(await page.evaluate(()=>window.panel.draft.preferences.level_titles[0][1]),'Alltagsprofi');
   assert.equal(await page.evaluate(()=>Number(window.panel.draft.preferences.weekly_bonus)),250);
   assert.equal(await page.evaluate(()=>Number(window.panel.draft.preferences.series_bonus)),100);
   assert.equal(await page.evaluate(()=>window.panel.draft.preferences.streak_frequency),'daily');

   assert.equal(await page.evaluate(()=>window.panel.draft.preferences.xp_difficulty&&window.panel.draft.preferences.xp_responsibility),true);
   assert.equal(await page.evaluate(()=>Boolean(window.panel.data.preferences.xp_difficulty)),false);
   await noOverflow(page);
   assert.deepEqual(errors,[]);
  }finally{await page.close()}
 });

 for(const lang of ['de','en'])await test(lang+' 0.81.7 progress modes in Dashboard Studio',async()=>{
  const page=await browser.newPage({viewport:{width:1280,height:1000}});
  try{
   await openAI(page,lang,'dashboard');
   await page.evaluate(async lang=>{
    const p=window.panel,{installMobileUI}=await import('/mobile-ui.js'),{installExperienceUI}=await import('/experience-ui.js');
    installMobileUI(p.constructor,lang);installExperienceUI(p.constructor,lang);
    const d=p.data;d.preferences.challenges_enabled=true;d.preferences.rewards_enabled=true;
    d.self_person='p';d.family_focus={personal:{reward_points:67}};
    d.challenges={mode:'family',profile:{xp:148,level:2,level_xp:48,next_level_xp:100,completed:31,series:{current:3,best:5},catalog:[['tasks_10',1,31,10,'2026-01-05'],['full_week',2,1,1,'2026-01-11'],['morning',1,1,1,'2026-01-12'],['tasks_50',1,31,50,null]].map(([id,rarity,current,target,date])=>({id,category:'tasks',rarity,current:Math.min(current,target),target,unlocked:current>=target,date,shared:false}))},
     shared:{level:4,xp:376,level_xp:76,next_level_xp:100},personal:{points:14,target:20},household:{points:35,target:50},
     missions:[{shared:false,title:lang==='de'?'Küche':'Kitchen',status:'active',current:3,target:5},
      {shared:true,title:lang==='de'?'Frühjahrsputz':'Spring clean',status:'active',current:8,target:10}]};
    const items=['my-level','my-xp','weekly-goal','my-mission','household-level','my-badges','reward-balance','shared-mission','my-streak'].map(id=>({id,size:'m'}));
    p.dashboardLayout={...p.dashboardDefault(),studio:{desktop:items,mobile:items,tablet:items}};p.render();
   },lang);
   assert.equal(await page.locator('.studio-widget').count(),9);
   assert.equal(await page.locator('.studio-empty-text').count(),0);
   assert.match(await page.locator('[data-studio-id="reward-balance"]').innerText(),/67/);
   assert.deepEqual(await page.locator('[data-studio-id="my-badges"] li strong').allInnerTexts(),lang==='de'?['Guter Morgen','Volle Woche','10 Aufgaben']:['Good morning','Full week','10 tasks']);assert.equal(await page.locator('[data-studio-id="my-badges"] .hub-badge[data-earned=true]').count(),3);
   await noOverflow(page);
   if(process.env.ALLTAGSHUB_CAPTURE==='1')await page.screenshot({path:new URL('../assets/screenshots/'+lang+'-progress-studio.png',import.meta.url).pathname,animations:'disabled'});
   await page.setViewportSize({width:320,height:844});await settledNavigation(page);await noOverflow(page);
   await page.evaluate(()=>{const p=window.panel;p.data.preferences.challenges_enabled=false;p.render()});
   assert.equal(await page.locator('[data-studio-id="reward-balance"],[data-studio-id="my-xp"]').count(),0);
  }finally{await page.close()}
 });

 for(const lang of ['de','en'])await test(lang+' 0.81.7 progress modes and calendar demo stay offline',async()=>{
  const page=await browser.newPage({viewport:{width:393,height:852}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  try{
   await openAI(page,lang,'week');
   await page.evaluate(async lang=>{
    const p=window.panel,{installCalendarUI}=await import('/calendar-ui.js'),{installExperienceUI}=await import('/experience-ui.js');
    installCalendarUI(p.constructor,lang);installExperienceUI(p.constructor,lang);p.startDemo();p.demoPage='calendar';p.render();
    window.initialDemo=JSON.stringify(p.data);window.demoRequests=[];
    p.request=async key=>{window.demoRequests.push(key);throw Error('Live request')};
   },lang);
   await page.locator('[data-calendar-event-view="agenda"]').click({timeout:4000});
   assert.equal(await page.locator('.calendar-event-list-row').count(),3);
   await page.locator('.calendar-event-filter summary').click();
   await page.locator('[data-calendar-filter-source]').selectOption('calendar.school');
   assert.equal(await page.locator('.calendar-event-list-row').count(),3);
   await page.locator('[data-calendar-filter-cancel]').click();
   assert.equal(await page.locator('.calendar-event-list-row').count(),3);
   await page.locator('[data-calendar-plan-mode="month"]').click();
   await page.locator('.calendar-plan-day').first().waitFor({timeout:3000});await noOverflow(page);
   assert.equal(await page.locator('.calendar-planner-actions').getByText(lang==='de'?'Importieren':'Import',{exact:true}).count(),0);
   await page.evaluate(()=>{const p=window.panel;p.demoPage='challenges';p.render()});
   const settings=page.locator('[data-progress-settings] summary'),target=page.locator('[data-progress-option="weekly_target"]');
   await settings.click();
   await target.fill('11');
   await page.locator('[data-op="discard"]').click();
   await settings.click();
   assert.equal(await target.inputValue(),'0');
   await target.fill('6');
   await page.locator('[data-progress-option="grace"]').check();
   await noOverflow(page);
   if(process.env.ALLTAGSHUB_CAPTURE==='1'){
    const original=page.viewportSize();
    await page.setViewportSize({width:430,height:1230});
    await page.locator('[data-progress-settings]').evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
    await page.locator('[data-progress-settings]').screenshot({path:new URL('../assets/screenshots/'+lang+'-profile-settings.png',import.meta.url).pathname});
    await page.setViewportSize(original);
   }
   await page.locator('[data-op="profile"]').click();
   await page.waitForFunction(()=>window.panel.demoState.progressOptions?.weekly_target===6,null,{timeout:3500});
   assert.equal(await page.evaluate(()=>window.panel.demoState.progressOptions.grace),true);
   await page.locator('[data-op="season"]').click({timeout:3000});
   assert.ok(await page.locator('[data-mission="title"]').inputValue());
   await page.locator('[data-mission="title"]').fill('Demo only');
   await page.locator('[data-op="create"]').click();
   assert.equal(await page.getByText('Demo only',{exact:true}).count(),1);
   await page.locator('[data-mission-editor] summary').click();
   await page.locator('[data-mission="title"]').fill('Second goal');
   await page.locator('[data-mission="replace"]').selectOption({index:2});
   const replacement=page.locator('[data-op="create"]').click();
   await page.locator('[data-dialog-confirm]').last().click({timeout:3000});
   await replacement;
   await page.getByText('Second goal',{exact:true}).waitFor({timeout:3000});
   assert.equal(await page.evaluate(()=>window.panel.demoState.missions.find(m=>m.title==='Demo only').status),'cancelled');
   await page.evaluate(()=>{window.panel.demoPage='family';window.panel.render()});
   const child=page.locator('.demo-child-preview');await child.locator('summary').first().click();
   await child.locator('.child-hero').waitFor();
   await child.getByLabel(lang==='de'?'Kinderdashboard-Darstellung':'Child dashboard style').selectOption('teen');
   await child.locator('[data-child-dashboard="teen"]').waitFor();
   await child.getByLabel(lang==='de'?'Mein Avatar':'My avatar').selectOption('house');
   await child.getByRole('button',{name:lang==='de'?'Avatar speichern':'Save avatar'}).click();
   assert.equal(await page.evaluate(()=>window.panel.demoState.childSample.icon),'house');
   const shop=child.locator('.child-reward-panel');await shop.locator('summary').first().click();
   await shop.getByRole('button',{name:lang==='de'?'Belohnungen laden':'Load rewards'}).click();
   await shop.getByRole('button',{name:lang==='de'?'Anfragen':'Request',exact:true}).click();
   await shop.getByRole('button',{name:lang==='de'?'Angefragt':'Requested',exact:true}).waitFor();
   assert.equal(await page.evaluate(()=>window.panel.demoState.childSample.requests[0].status),'pending');
   await noOverflow(page);
   await page.evaluate(()=>{window.panel.demoPage='settings';window.panel.render()});
   await page.locator('[data-demo-progress-mode]').selectOption('off');
   assert.equal(await page.evaluate(()=>window.panel.demoPages().some(([id])=>id==='challenges'||id==='rewards')),false);
   await page.evaluate(()=>{window.panel.demoPage='dashboard';window.panel.render()});
   assert.equal(await page.locator('.demo-dashboard-grid [data-id="challenges"],.demo-dashboard-grid [data-id="rewards"]').count(),0);
   await page.evaluate(()=>{window.panel.demoPage='settings';window.panel.render()});
   await page.locator('[data-demo-progress-mode]').selectOption('minimal');
   await page.evaluate(()=>{window.panel.demoPage='challenges';window.panel.render()});
   assert.ok(await page.getByText(lang==='de'?'Mein Wochenziel':'My weekly goal',{exact:true}).isVisible());
   assert.equal(await page.locator('[data-mission-editor]').count(),0);
   await page.evaluate(()=>{window.panel.demoPage='settings';window.panel.render()});
   await page.locator('[data-demo-progress-mode]').selectOption('motivation');
   await page.evaluate(()=>{window.panel.demoPage='challenges';window.panel.render()});
   assert.ok(await page.locator('[data-mission-editor]').isVisible());
   assert.equal(await page.getByRole('heading',{name:lang==='de'?'Unser Haushalt':'Our household',exact:true}).count(),0);
   assert.deepEqual(await page.evaluate(()=>window.demoRequests),[]);
   assert.equal(await page.evaluate(()=>JSON.stringify(window.panel.data)===window.initialDemo),true);
   assert.deepEqual(errors,[]);
  }finally{await page.close()}
 });

 for(const lang of ['de','en'])await test(lang+' 0.81.7 progress modes, private receipts and local avatars',async()=>{
  const page=await browser.newPage({viewport:{width:393,height:852},reducedMotion:'reduce'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  try{
   await open(page,lang,false,true);
   await page.evaluate(async lang=>{
    const p=window.panel,{installExperienceUI}=await import('/experience-ui.js');
    installExperienceUI(p.constructor,lang);
    const v={points:14,target:20,possible:25,completed:3,goal_met:false};
    p.data.self_person='p';p.data.preferences.challenges_enabled=true;p.data.preferences.progress_mode='family';
    p.data.challenges={mode:'family',household:v,personal:v,goals:[],team:[],missions:[],goal_types:['recipes','menu','stock'],
     profile:{name:'Alex',level:2,xp:140,level_xp:40,next_level_xp:100,completed:20,earned_points:190,
       options:{icon:'leaf',badges:true,feedback:true,frame:'sage'},icons:['photo','house','leaf'],
       receipts:[{day:'2026-11-25',name:'<b>Kitchen</b>',xp:2,points:12,pooled:true}],
       catalog:[{id:'tasks_10',category:'tasks',rarity:1,target:10,current:20,unlocked:true,date:'2026-11-25'},
        {id:'project',category:'home',rarity:2,current:0,target:1,unlocked:false,shared:true}]},
     shared:{level:4,xp:376,level_xp:76,next_level_xp:100}};
    p.render();
   },lang);
   await route(page,'challenges');
   assert.equal(await page.locator('svg.progress-photo[data-frame="sage"]').count(),1);
   const detail=page.locator('.progress-detail').first();
   await detail.locator('summary').first().click();
   await noOverflow(page);
   assert.equal(await detail.getByText(/Legendär|Legendary/).count(),0);
   await detail.locator('summary').nth(1).click();
   assert.equal(await detail.locator('b').count(),0);
   assert.ok(await detail.getByText('<b>Kitchen</b>',{exact:false}).isVisible());
   await page.locator('[data-progress-settings] summary').click();
   await page.locator('[data-progress-option="featured"]').selectOption('tasks_10');
   await page.locator('[data-progress-option="icon"]').selectOption('house');
   await page.locator('[data-op="discard"]').click();
   assert.equal(await page.locator('[data-progress-option="icon"]').inputValue(),'leaf');
   await page.locator('[data-mission-editor] summary').click();
   await page.locator('[data-mission="metric"]').selectOption('recipes');
   await page.locator('[data-mission="badge"]').fill('Chef');
   await noOverflow(page);
   await page.evaluate(()=>{const p=window.panel;p.data.challenges.profile.level=3;p.render()});
   await page.locator('.progress-feedback').waitFor({timeout:3000});
   await page.evaluate(()=>window.panel.render());
   assert.equal(await page.locator('.progress-feedback').count(),0);
   assert.deepEqual(errors,[]);
  }finally{await page.close()}
 });

for(const [lang,width] of [['de',1280],['en',1280],['de',430],['en',430]])await test(lang+' '+width+' GitHub star support block and one-time hint',async()=>{
  const page=await browser.newPage({viewport:{width,height:width<600?1000:900},hasTouch:width<600});
  try{
   await open(page,lang,false,width<600);
   await page.addScriptTag({path:new URL('../node_modules/axe-core/axe.min.js',import.meta.url).pathname});
   await route(page,'edit-general');
   await page.locator('[data-settings-group="support"]>summary').click();
   const block=page.locator('[data-star-support]');await block.scrollIntoViewIfNeeded();
   assert.match(await block.innerText(),lang==='de'?/Gefällt dir Alltagshub\?[\s\S]*Weitere Möglichkeiten/:/Enjoying Alltagshub\?[\s\S]*More ways to help/);
   assert.equal(await block.locator('a.support-star').getAttribute('href'),'https://github.com/checkner89/alltagshub');
   assert.equal(await block.locator('a').count(),5);
   assert.ok(await block.locator('a.support-star').evaluate(a=>getComputedStyle(a).whiteSpace==='nowrap'&&a.getBoundingClientRect().height<=48));
   await noOverflow(page);
   if(process.env.ALLTAGSHUB_CAPTURE==='1'&&width>=600){const b=await block.boundingBox();await page.screenshot({path:new URL('../assets/screenshots/'+lang+'-support-star.png',import.meta.url).pathname,animations:'disabled',clip:{x:Math.max(0,b.x-32),y:Math.max(0,b.y-40),width:b.width+64,height:Math.max(320,b.height+80)}})}
   // Seed four weeks of use for this HA user, then open the start page.
   await page.evaluate(async lang=>{const p=window.panel,{installStarHint}=await import('/star-hint.js');installStarHint(p.constructor,lang);p._hass.user={...(p._hass.user||{}),id:'star-fixture'};localStorage.setItem('alltagshub:star:v1:star-fixture',JSON.stringify({first:'2026-10-01',last:'2026-11-20',active:12}));p.tab='dashboard';p.render()},lang);
   const hint=page.locator('[data-ah-star-hint]');await hint.waitFor();
   assert.equal(await hint.locator('a[data-ah-star-go]').getAttribute('target'),'_blank');
   assert.ok(await hint.locator('a[data-ah-star-go],[data-ah-star-dismiss]').evaluateAll(list=>list.every(n=>n.scrollWidth<=n.clientWidth+1)),'hint labels fit');
   await noOverflow(page);
   const violations=await page.evaluate(async()=>(await axe.run(document.querySelector('alltagshub-test').shadowRoot.querySelector('[data-ah-star-hint]'),{runOnly:{type:'tag',values:['wcag2a','wcag2aa']}})).violations.map(v=>v.id));
   assert.deepEqual(violations,[]);
   await page.evaluate(()=>window.scrollTo(0,0));await hint.evaluate(n=>n.scrollIntoView({block:'center'}));
   if(process.env.ALLTAGSHUB_CAPTURE==='1')await page.screenshot({path:new URL('../assets/screenshots/'+lang+'-star-hint'+(width<600?'-mobile':'')+'.png',import.meta.url).pathname,animations:'disabled'});
   await hint.locator('[data-ah-star-dismiss]').click();
   assert.equal(await hint.count(),0);
   await page.evaluate(()=>window.panel.render());
   assert.equal(await page.locator('[data-ah-star-hint]').count(),0);
   assert.equal(JSON.parse(await page.evaluate(()=>localStorage.getItem('alltagshub:star:v1:star-fixture'))).done,true);
   // Children and wall displays never see it.
   await page.evaluate(()=>{localStorage.setItem('alltagshub:star:v1:star-fixture',JSON.stringify({first:'2026-10-01',last:'2026-11-20',active:12}));const p=window.panel;p.data.access={...(p.data.access||{}),role:'child'};p.render()});
   assert.equal(await page.locator('[data-ah-star-hint]').count(),0);
  }finally{await page.close()}
 });


for(const lang of ['de','en'])await test(lang+' 0.89 seasonal greeting on the start page and for children, switched off in the settings',async()=>{
 const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 try{await open(page,lang);const de=lang==='de',title=()=>page.evaluate(()=>{const p=window.panel;p.tab='dashboard';p.render();return p.shadowRoot.querySelector('.dashboard-hero h2').textContent});
  await page.evaluate(()=>{const p=window.panel;p.data.today='2026-12-24';p.data.self_person='p';p.data.preferences={...p.data.preferences,seasonal_greetings:true}});
  assert.equal(await title(),de?'Frohe Weihnachten, Alex':'Merry Christmas, Alex');
  await page.evaluate(()=>window.panel.data.today='2027-01-01');assert.equal(await title(),de?'Frohes neues Jahr, Alex':'Happy New Year, Alex');
  await page.evaluate(()=>window.panel.data.today='2027-01-12');assert.match(await title(),de?/^(Guten|Hallo)/:/^(Good|Hello)/);
  await page.evaluate(()=>{const p=window.panel;p.data.today='2026-12-24';p.data.preferences.seasonal_greetings=false});assert.match(await title(),de?/^(Guten|Hallo)/:/^(Good|Hello)/);
  // The switch lives with the other household switches and changes the draft.
  await page.evaluate(()=>window.panel.openSettings('edit-general'));await openAreas(page);
  const box=page.locator('[data-pref="seasonal_greetings"]');assert.equal(await box.isChecked(),false);
  await page.evaluate(()=>{const x=window.panel.shadowRoot.querySelector('[data-pref="seasonal_greetings"]');x.closest('details')&&(x.closest('details').open=true);x.click()});
  assert.equal(await page.evaluate(()=>window.panel.draft.preferences.seasonal_greetings),true);
  // A child account gets the same greeting.
  await page.evaluate(async lang=>{const {installExperienceUI}=await import('/experience-ui.js');const p=window.panel;installExperienceUI(p.constructor,lang);p._hass={...p._hass,user:{id:'greeting-child',is_admin:false}};p.draft=null;p.tab='dashboard';p.data={today:'2026-12-25',revision:1,access:{role:'child',restricted:true,managed:false,others:false,person_id:'p',display_name:'Mia',child_dashboard:'adventure',actions:[]},preferences:{seasonal_greetings:true},tasks:[],shopping:[],rewards:null};p.accessGate=false;p.render()},lang);
  assert.equal(await page.locator('.child-greeting h2').textContent(),de?'Frohe Weihnachten, Mia':'Merry Christmas, Mia');
  assert.deepEqual(errors,[]);
 }finally{await page.close()}
});

await test('0.83 live audit: task menus, greeting, catalog and header rows',async()=>{
 for(const lang of ['de','en']){
  const page=await browser.newPage({viewport:{width:803,height:1000}});
  try{
   await page.goto(url);
   await page.evaluate(async ({fixture,lang})=>{await import('/panel.js');const h=document.createElement('haushalt-planer-panel-v049');
    const task=(id,name,extra)=>({id,name,description:'',priority:'normal',project:'',checklist:[],planned:true,room_id:'',room_name:'',days:[0],count:1,minutes:10,fixed:'p',mode:'weekly',every:1,monthday:1,anchor:'2026-11-23',device:{},...extra});
    const data={...fixture,self_person:'p',access:{role:'admin',managed:false,restricted:false,others:true,person_id:'',actions:[]},
     people:[...fixture.people,{id:'q',name:'Sam',days:[0,1,2,3,4,5,6],budget:120,absences:[],reminder:{enabled:false}}],
     tasks:[task('late','Towels',{days:[5],fixed:''}),task('monthly','Descale',{mode:'monthly',monthly_unit:'months'}),task('after','Filter',{mode:'after',after_every:1,after_unit:'weeks'}),task('collection-old','Prepare waste: Paper',{mode:'once',due_date:'2026-11-20',days:[4],fixed:''}),task('collection-new','Prepare waste: Bio',{mode:'once',due_date:'2026-12-01',days:[1],fixed:''})],
     rows:[{id:'late:1',task:'late',name:'Towels',description:'',priority:'normal',project:'',checklist:[],checklist_done:[],room_id:'',room_name:'',minutes:10,date:'2026-11-28',person:'p',person_name:'Alex',done:false}]};
    h.hass={user:{id:'audit-083',is_admin:true},locale:{language:lang},themes:{darkMode:false},states:{},services:{notify:{}},config:{time_zone:'Europe/Berlin'},callWS:async v=>{if(v.type.endsWith('/get'))return structuredClone(data);if(v.type.endsWith('/dashboard'))return {start:'dashboard',order:[],visible:[],person:''};if(v.type.endsWith('/meal_read'))return {items:[]};if(v.type.endsWith('/recipe_read'))return {items:[],total:0,page:0};return structuredClone(data)}};
    document.getElementById('mount').append(h);window.host=h},{fixture,lang});
   await page.waitForFunction(()=>window.host.innerPanel?.data&&!window.host.innerPanel.busy);
   await page.evaluate(()=>window.panel=window.host.innerPanel);
   const de=lang==='de';
   const summary=await page.evaluate(()=>window.panel.daySummary());
   assert.match(summary,de?/1 überfällig/:/1 overdue/,'the greeting counts overdue tasks');
   assert.doesNotMatch(summary,de?/Keine offenen Aufgaben/:/No open tasks/);
   assert.equal(await page.evaluate(()=>[...window.panel.shadowRoot.querySelectorAll('nav.group-nav .nav-label')].every(l=>{const c=l.querySelector('.nav-chevron');if(!c)return true;const a=c.getBoundingClientRect(),b=l.getBoundingClientRect();return a.top>=b.top-1&&a.bottom<=b.bottom+1&&a.left>b.left})),true,'nav chevrons stay beside their label');
   await route(page,'my-tasks');
   const head=await page.evaluate(()=>{const s=window.panel.shadowRoot,gear=s.querySelector('main .pageintro>.page-studio-actions'),title=s.querySelector('main .pageintro h2');return gear&&title?Math.abs(gear.getBoundingClientRect().top-title.getBoundingClientRect().top)<40:true});
   assert.ok(head,'page settings sit on the title row');
   const options=page.locator('details.task-options:not(.task-overdue)').first();
   const summaryLabel=await options.locator('summary').getAttribute('aria-label');
   assert.match(summaryLabel,/Towels/);
   const before=await options.locator('summary').boundingBox();
   await options.locator('summary').click();
   const menu=options.locator('.task-menu');await menu.waitFor();
   const after=await options.locator('summary').boundingBox();
   assert.ok(Math.abs(before.x-after.x)<2&&Math.abs(before.y-after.y)<2,'opening the menu keeps the trigger in place');
   assert.equal(await page.evaluate(()=>getComputedStyle(window.panel.shadowRoot.querySelector('.task-options .task-menu')).position),'absolute');
   assert.equal(await options.locator('[data-action="skip"]').count(),0,'overdue rows skip through Catch up only');
   await page.locator('main h2').first().click();
   assert.equal(await options.evaluate(d=>d.open),false,'a click outside closes the menu');
   // Giving a task back belongs behind the dots, not under Catch up, and the row does not grow for it.
   assert.equal(await page.locator('main .task-overdue [data-action="release-task"]').count(),0);assert.equal(await options.locator('.task-menu [data-action="release-task"]').count(),1);
   const wide=page.viewportSize();await page.setViewportSize({width:390,height:844});
   const phone=await page.evaluate(()=>{const row=window.panel.shadowRoot.querySelector('main .task:has(>.task-overdue)'),box=x=>row.querySelector(x).getBoundingClientRect();return {row:row.clientWidth,text:box('.taskcheck').width,below:box('.task-overdue').top>=box('.taskcheck').bottom-1}});
   assert.ok(phone.text>phone.row*.7&&phone.below,'the text of an overdue task keeps the width on phones: '+JSON.stringify(phone));
   // A title never breaks inside a word, even beside the round buttons.
   for(const tab of ['people-view','notifications']){await route(page,tab);for(const width of [320,360,390,430]){await page.setViewportSize({width,height:844});
    const title=await page.locator('main .pageintro h2').first().evaluate(h=>{const range=document.createRange();range.selectNodeContents(h);return {text:h.textContent,lines:new Set([...range.getClientRects()].map(r=>Math.round(r.top))).size}});assert.ok(/\s/.test(title.text)||title.lines===1,width+' '+JSON.stringify(title));if(de)assert.doesNotMatch(title.text,/\s/)}}
   await page.setViewportSize(wide);
   await route(page,'catalog');
   const text=await page.evaluate(()=>window.panel.shadowRoot.querySelector('[data-catalog-results]').innerText);
   assert.doesNotMatch(text,/Paper/,'past automatic pickups leave the catalog');
   assert.match(text,/Bio/);
   assert.match(text,de?/Jeden Monat/:/Every month/);
   assert.match(text,de?/Nach Erledigung · 1 Woche/:/After completion · 1 week/);
   assert.doesNotMatch(text,de?/Alle 1 /:/Every 1 /);
   assert.equal(await page.evaluate(()=>[...window.panel.shadowRoot.querySelectorAll('.catalog-row')].find(r=>r.innerText.includes('Bio')).querySelector('.mini-days')),null,'one-time tasks show no weekday chips');
   await noOverflow(page);
  }finally{await page.close()}
 }
});


await test('0.84 child dashboards: big pictures, routine mode, photo proof and savings jar',async()=>{
 for(const lang of ['de','en']){
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
  try{
   await page.goto(url);
   await page.evaluate(async ({lang})=>{await import('/panel.js');const h=document.createElement('haushalt-planer-panel-v049');
    const de=lang==='de';
    const data={today:'2026-12-14',revision:1,access:{role:'child',restricted:true,managed:true,others:false,person_id:'kid',display_name:'Mila',actions:['toggle','checklist_toggle'],child_dashboard:'adventure',child_wallet:true},preferences:{shopping_enabled:false},shopping:[],personal_week:{done:0,total:2},
     tasks:[{id:'morning',name:de?'Morgenroutine':'Morning routine',date:'2026-12-14',done:false,checklist:[de?'Zähne putzen':'Brush teeth',de?'Anziehen':'Get dressed',de?'Schuhe anziehen':'Shoes on'],checklist_done:[]},
            {id:'room',name:de?'Zimmer aufräumen':'Tidy room',date:'2026-12-14',done:false,checklist:[],checklist_done:[],photo_proof:true}]};
    window.kidCalls=[];window.kidData=data;
    const wallet={balance_cents:1200,schedule:{cents:0,period:'weekly'},due:false,period_key:'',wishes:[{id:'w',title:'Lego',target_cents:3000,status:'open'}],entries:[],entry_count:0,revision:1};
    h.hass={user:{id:'kid-fixture',is_admin:false},locale:{language:lang},themes:{darkMode:false},states:{},services:{notify:{}},config:{time_zone:'Europe/Berlin'},callWS:async v=>{window.kidCalls.push(v);const d=window.kidData;
     if(v.type.endsWith('/get'))return structuredClone(d);
     if(v.type.endsWith('/reward'))return structuredClone(wallet);
     if(v.type.endsWith('/change')){const x=v.payload,t=d.tasks.find(y=>y.id===x.id);if(x.action==='checklist_toggle'){t.checklist_done=x.done?[...t.checklist_done,x.item]:t.checklist_done.filter(i=>i!==x.item)}if(x.action==='toggle'){if(t.photo_proof)t.review_pending=true;else t.done=x.done}d.revision++;return structuredClone(d)}
     if(v.type.endsWith('/dashboard'))return {start:'dashboard',order:[],visible:[],person:''};
     return structuredClone(d)}};
    document.getElementById('mount').append(h);window.host=h},{lang});
   await page.waitForFunction(()=>window.host.innerPanel?.data?.access&&!window.host.innerPanel.busy);
   await page.evaluate(()=>window.panel=window.host.innerPanel);
   const de=lang==='de';
   await page.locator('main.child-dashboard.child-picture-mode').waitFor();
   const say=page.locator('.child-task-card .kid-say').first();
   assert.match(await say.getAttribute('aria-label'),de?/Vorlesen: Morgenroutine/:/Read aloud: Morning routine/);
   assert.ok((await say.boundingBox()).width>=100,'pictures are big for children who cannot read yet');
   await page.locator('[data-kid-pictures]').click();
   await page.waitForFunction(()=>!window.panel.shadowRoot.querySelector('main.child-picture-mode'));
   await page.locator('[data-kid-pictures]').click();
   await page.locator('main.child-picture-mode').waitFor();
   if(process.env.ALLTAGSHUB_CAPTURE==='1')await page.screenshot({path:new URL('../assets/screenshots/'+lang+'-child-picture-mode.png',import.meta.url).pathname,fullPage:true});
   await page.locator('[data-kid-routine="morning"]').click();
   if(process.env.ALLTAGSHUB_CAPTURE==='1')await page.screenshot({path:new URL('../assets/screenshots/'+lang+'-child-routine-step.png',import.meta.url).pathname});
   const overlay=page.locator('.kid-routine');await overlay.waitFor();
   assert.match(await overlay.innerText(),de?/Zähne putzen/:/Brush teeth/);
   for(let i=0;i<3;i++){await overlay.locator('.kid-routine-main').click();await page.waitForFunction(n=>(window.kidData.tasks[0].checklist_done.length===n),i+1)}
   await page.waitForFunction(()=>window.panel.shadowRoot.querySelector('.kid-routine .kid-routine-main')?.dataset.action==='access-task-toggle');
   if(process.env.ALLTAGSHUB_CAPTURE==='1')await page.screenshot({path:new URL('../assets/screenshots/'+lang+'-child-routine-mode.png',import.meta.url).pathname});
   await overlay.locator('.kid-routine-main').click();
   await page.waitForFunction(()=>window.kidData.tasks[0].done===true);
   await overlay.getByRole('button',{name:de?'Fertig':'Done',exact:true}).click();
   assert.equal(await page.locator('.kid-routine').count(),0);
   const room=page.locator('.child-task-card').nth(1).locator('[data-action="access-task-toggle"]');
   await room.click();
   const dialog=page.locator('.photo-proof-dialog');await dialog.waitFor();
   await dialog.getByRole('button',{name:de?'Abbrechen':'Cancel',exact:true}).click();
   assert.equal(await page.evaluate(()=>window.kidCalls.filter(v=>v.payload?.action==='toggle'&&v.payload.id==='room').length),0,'no submission without a photo');
   await room.click();await dialog.waitFor();
   const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAACgAAAAeCAIAAADRv8uKAAAAO0lEQVR4Xu3QUQ0AMAyE0K6SqmliJ2upCe6HZ4CE8+5UQieiyzDG1RhXY1yNcTXG1RhXY1yNcTUmtvoDGYsBmuB5WFEAAAAASUVORK5CYII=','base64');
   await page.locator('.photo-proof-dialog input[type=file]').setInputFiles({name:'room.png',mimeType:'image/png',buffer:png});
   await page.waitForFunction(()=>window.kidCalls.some(v=>v.payload?.action==='toggle'&&v.payload.id==='room'&&v.payload.proof));
   assert.match(await page.evaluate(()=>window.kidCalls.find(v=>v.payload?.proof).payload.proof),/^\/9j\//,'the photo is sent as a small JPEG');
   const wallet=page.locator('.child-wallet-panel');await wallet.locator('summary').click();
   await wallet.getByRole('button',{name:de?'Taschengeld laden':'Load pocket money',exact:true}).click();
   const jar=wallet.locator('.savings-jar');await jar.waitFor();
   assert.match(await jar.getAttribute('aria-label'),/Lego: 40 %/);
   await noOverflow(page);
  }finally{await page.close()}
 }
});


await test('0.88 child designs: choose a design per child, growing picture, readable colours',async()=>{
 for(const [lang,width] of [['de',390],['en',820]]){
  const page=await browser.newPage({viewport:{width,height:900},hasTouch:true,deviceScaleFactor:2});
  // Guide pictures are always taken at phone width.
  const shot=async name=>{if(process.env.ALLTAGSHUB_CAPTURE!=='1')return;await page.setViewportSize({width:390,height:844});await page.evaluate(()=>scrollTo(0,0));await page.waitForTimeout(120);await page.screenshot({path:new URL('../assets/screenshots/'+lang+'-child-design-'+name+'.png',import.meta.url).pathname,animations:'disabled'});await page.setViewportSize({width,height:900})};
  try{
   await page.goto(url);
   await page.evaluate(async ({lang})=>{await import('/panel.js');const h=document.createElement('haushalt-planer-panel-v049'),de=lang==='de';
    const names=de?['Zähne putzen','Bett machen','Tisch decken','Blumen gießen','Hausaufgaben']:['Brush teeth','Make the bed','Set the table','Water the flowers','Homework'];
    const data={today:'2026-12-14',revision:1,access:{role:'child',restricted:true,managed:true,others:false,person_id:'kid',display_name:'Mila',actions:['toggle'],child_dashboard:'adventure'},preferences:{shopping_enabled:false},shopping:[],personal_week:{done:9,total:21},
     tasks:names.map((name,i)=>({id:'t'+i,name,date:'2026-12-14',done:i<3,checklist:[],checklist_done:[]}))};
    window.kidData=data;
    h.hass={user:{id:'kid-designs',is_admin:false},locale:{language:lang},themes:{darkMode:false},states:{},services:{notify:{}},config:{time_zone:'Europe/Berlin'},callWS:async v=>v.type.endsWith('/dashboard')?{start:'dashboard',order:[],visible:[],person:''}:structuredClone(window.kidData)};
    document.getElementById('mount').append(h);window.host=h},{lang});
   await page.waitForFunction(()=>window.host.innerPanel?.data?.access&&!window.host.innerPanel.busy);
   await page.evaluate(()=>window.panel=window.host.innerPanel);
   const main=page.locator('main.child-dashboard'),de=lang==='de';await main.waitFor();
   assert.equal(await main.getAttribute('data-kid-theme'),'classic');
   assert.equal(await page.locator('[data-kid-item="done"]').count(),3,'one picture per finished task');
   assert.equal(await page.locator('[data-kid-item="open"]').count(),2);
   await page.locator('[data-kid-pictures]').click();
   await page.locator('[data-kid-design]').click();
   const ids=await page.locator('[data-kid-design-id]').evaluateAll(x=>x.map(n=>n.dataset.kidDesignId));
   assert.deepEqual(ids,['classic','space','ocean','jungle','forest','rainbow','sport']);
   await shot('picker');
   for(const box of await page.locator('[data-kid-design-id]').all())assert.ok((await box.boundingBox()).height>=100,'design tiles are easy to hit');
   for(const id of ids){
    await page.locator('[data-kid-design-id="'+id+'"]').click();
    assert.equal(await main.getAttribute('data-kid-theme'),id);
    assert.equal(await page.locator('[data-kid-design-id="'+id+'"]').getAttribute('aria-pressed'),'true');
    await noOverflow(page);
    await page.locator('[data-kid-design]').click();
    await shot(id);
    await page.locator('[data-kid-design]').click();
   }
   // The choice survives a new render and stays next to the picture setting.
   assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('alltagshub:kids:v1:kid-designs'))),{pictures:false,design:'sport'});
   await page.evaluate(()=>{for(const x of window.kidData.tasks)x.done=true;window.panel.data=structuredClone(window.kidData);window.panel.render()});
   assert.equal(await page.locator('.kid-buddy').getAttribute('data-mood'),'2');
   // Teenagers get their own, calmer set without a companion.
   await page.evaluate(()=>{window.panel.data.access.child_dashboard='teen';window.panel.render()});
   assert.equal(await main.getAttribute('data-kid-theme'),'calm');
   assert.deepEqual(await page.locator('[data-kid-design-id]').evaluateAll(x=>x.map(n=>n.dataset.kidDesignId)),['calm','retro','night','nature']);
   assert.equal(await page.locator('.kid-buddy,.kid-scene').count(),0);
   for(const id of ['retro','night','nature']){await page.locator('[data-kid-design-id="'+id+'"]').click();assert.equal(await main.getAttribute('data-kid-theme'),id);await shot(id)}
   await noOverflow(page);
  }finally{await page.close()}
 }
});

await test('0.88 child designs keep text and buttons readable',async()=>{
 const {KIDS_THEMES}=await import('data:text/javascript;base64,'+Buffer.from(await readFile(new URL('../custom_components/haushalt_planer/static/kids-themes.js',import.meta.url))).toString('base64'));
 const lum=h=>{const c=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2]};
 const ratio=(a,b)=>{const [x,y]=[lum(a),lum(b)].sort((m,n)=>n-m);return (x+.05)/(y+.05)};
 for(const [id,k] of Object.entries(KIDS_THEMES)){
  for(const c of [k.a,k.b])assert.ok(ratio('#ffffff',c)>=4.5,id+' button '+c);
  for(const c of [k.card,k.paper,...k.bg]){assert.ok(ratio(k.ink,c)>=7,id+' text on '+c);assert.ok(ratio(k.muted,c)>=4.5,id+' small text on '+c)}
  assert.ok(ratio(k.strong||k.b,k.card)>=4.5,id+' highlight');
 }
});


for(const lang of ['de','en'])await test(lang+' 0.91 leased car: enter the contract, see where the pace leads and prepare the return',async()=>{
 const page=await browser.newPage({viewport:{width:lang==='de'?1100:390,height:900}}),de=lang==='de';
 try{
  await page.goto(url);
  await page.evaluate(async({fixture,lang})=>{await import('/panel.js');const h=document.createElement('haushalt-planer-panel-v049');
   const car={id:'car',version:1,name:'Kombi',plate:'K-AB 1',fuel:'electric',unit:'kWh',odometer_entity:'',finance:false,spritmonitor:{},odometer:21510,average_per_100:null,year_cost_cents:0,average_price_cents:null,fueling_count:0,fuelings:[],services:[],readings:[{id:'r1',date:'2026-05-01',odometer:12000},{id:'r2',date:'2026-08-20',odometer:17000},{id:'r3',date:fixture.today,odometer:21510}]};
   const data={...fixture,access:{role:'admin',managed:false,restricted:false,others:true,person_id:'',actions:[]},preferences:{...fixture.preferences,vehicles_enabled:true},vehicles:[car]};window.cCalls=[];window.cData=data;
   h.hass={user:{id:'contract-test',is_admin:true},locale:{language:lang},themes:{darkMode:false},states:{},services:{notify:{}},config:{time_zone:'Europe/Berlin'},callWS:async v=>{if(v.type.endsWith('/access'))return {...data.access,session_valid:true};if(v.type.endsWith('/dashboard'))return {start:'dashboard',order:[],visible:[],person:''};if(v.type.endsWith('/meal_read'))return {items:[]};if(v.type.endsWith('/recipe_read'))return {items:[],total:0,page:0};
    if(v.type.endsWith('/change')){const x=v.payload;window.cCalls.push(x);if(x.action==='vehicle_contract')car.contract={...x.contract,checks:[]};if(x.action==='vehicle_contract_check')car.contract.checks=x.done?[...car.contract.checks,x.key]:car.contract.checks.filter(k=>k!==x.key);if(x.action==='vehicle_odometer'){car.readings=[...car.readings.filter(r=>r.date!==x.date),{id:'r9',date:x.date,odometer:x.odometer}];car.odometer=x.odometer}car.version+=1}
    return structuredClone(data)}};
   document.getElementById('mount').append(h);window.host=h},{fixture,lang});
  await page.waitForFunction(()=>window.host.innerPanel?.data&&!window.host.innerPanel.busy);await page.evaluate(()=>window.panel=window.host.innerPanel);
  await route(page,'vehicles');const view=page.locator('.vehicles-view');await view.waitFor();
  await view.locator('[data-contract-open]').click();
  const form=page.locator('[data-contract-editor]'),f=key=>form.locator('[data-contract-field="'+key+'"]');
  assert.equal(await form.locator('[data-contract-kind="lease"]').getAttribute('aria-pressed'),'true');
  // Months fill the last day, and the last day fills the months. Switching the kind keeps what was typed.
  await f('start').fill('2025-03-01');await f('months').fill('24');assert.equal(await f('end').inputValue(),'2027-02-28');
  await f('end').fill('2028-02-29');await f('end').dispatchEvent('change');assert.equal(await f('months').inputValue(),'36');
  await f('partner').fill('Autohaus Beispiel');await form.locator('[data-contract-kind="finance"]').click();
  await f('final').waitFor();assert.equal(await f('partner').inputValue(),'Autohaus Beispiel');await form.locator('[data-contract-kind="lease"]').click();
  await f('km').fill('10000');await f('start_odometer').fill('10');await f('tolerance').fill('2500');await f('extra').fill(de?'0,125':'0.125');await f('rate').fill(de?'299,00':'299.00');
  const fits=await form.evaluate(n=>n.scrollWidth<=n.clientWidth+1);assert.equal(fits,true);
  const save=form.getByRole('button',{name:de?'Speichern':'Save',exact:true});
  await f('rate').fill('x');await save.click();await page.locator('.vehicles-view .error').waitFor();assert.equal(await f('km').inputValue(),'10000');
  await f('rate').fill(de?'299,00':'299.00');await save.click();
  const box=page.locator('[data-vehicle-contract]');await box.waitFor();
  const sent=await page.evaluate(()=>window.cCalls[0]);assert.equal(sent.action,'vehicle_contract');assert.deepEqual([sent.contract.kind,sent.contract.end,sent.contract.km,sent.contract.km_per,sent.contract.extra_cents,sent.contract.rate_cents,sent.contract.share_costs],['lease','2028-02-29',10000,'year',12.5,29900,false]);
  const text=await box.innerText();assert.match(text,de?/Am Ende etwa zu viel: \d/:/Too much at the end, about: \d/);assert.match(text,de?/Hochrechnung am Ende/:/Forecast at the end/);assert.match(text,de?/21\.500 \/ 30\.000 km/:/21,500 \/ 30,000 km/);assert.match(text,/299[.,]00/);
  assert.equal(await box.locator('progress').count(),2);
  await box.locator('.contract-return summary').click();await box.locator('[data-contract-check="keys"]').check();await page.waitForFunction(()=>window.cCalls.at(-1).key==='keys'&&!window.panel.busy);
  assert.equal(await box.locator('.contract-return').getAttribute('open'),'','the list stays open after a tick');assert.equal(await box.locator('[data-contract-check="keys"]').isChecked(),true);
  if(process.env.ALLTAGSHUB_CAPTURE==='1'){await page.evaluate(()=>window.scrollTo(0,0));await settledNavigation(page)}
  if(process.env.ALLTAGSHUB_CAPTURE==='1')await page.screenshot({path:new URL('../assets/screenshots/'+lang+'-vehicle-contract.png',import.meta.url).pathname,fullPage:true,animations:'disabled'});
  // Close to the end there is one reminder. It stays quiet after somebody has seen it.
  await page.evaluate(()=>{const c=window.cData.vehicles[0].contract;c.end=new Date(Date.parse(window.cData.today+'T12:00:00Z')+40*864e5).toISOString().slice(0,10);c.remind_days=90;return window.panel.load(true)});
  await box.locator('.contract-note').waitFor();await box.locator('.contract-note button').click();await page.waitForFunction(()=>window.cCalls.at(-1).key==='noted'&&!window.panel.busy);assert.equal(await box.locator('.contract-note').count(),0);
  // Without the amounts, as a member sees it, nothing about money is claimed.
  await page.evaluate(()=>{const c=window.cData.vehicles[0].contract;for(const k of ['rate_cents','down_cents','final_cents','extra_cents','credit_cents'])delete c[k];c.costs_hidden=true;window.host.hass={...window.host.hass,user:{id:'contract-test',is_admin:false}};return window.panel.load(true)});
  await page.waitForFunction(()=>!/299|€/.test(window.panel.shadowRoot.querySelector('[data-vehicle-contract]')?.innerText||'299'));assert.equal(await box.locator('[data-contract-open]').count(),0);
 }finally{await page.close()}
});
await test('0.84 vehicles: fuel log, maintenance and notifications',async()=>{
 for(const [lang,width] of [['de',1100],['en',390]]){
  const page=await browser.newPage({viewport:{width,height:900}});
  try{
   await page.goto(url);
   await page.evaluate(async ({fixture,lang})=>{await import('/panel.js');const h=document.createElement('haushalt-planer-panel-v049');
    const vehicle={id:'car',version:1,name:'Passat',plate:'K-AB 1',fuel:'petrol',unit:'l',odometer_entity:'sensor.passat_odometer',finance:false,spritmonitor:{},odometer:29500,average_per_100:6.4,year_cost_cents:131000,average_price_cents:175,fueling_count:2,
     fuelings:[{id:'f2',version:1,date:'2026-11-20',odometer:29500,quantity:40,price_cents:7000,fill:'full',station:'Aral',note:'',synced:false,per_100:6.4},{id:'f1',version:1,date:'2026-11-01',odometer:28875,quantity:41,price_cents:7200,fill:'first',station:'',note:'',synced:true}],
     services:[{id:'s1',version:1,title:'Ölwechsel',interval_months:12,interval_km:15000,last_date:'2026-01-10',last_odometer:15000,next_date:'2027-01-10',next_odometer:30000,note:'',template:'oil',state:'soon',days_left:42,km_left:500}]};
    const data={...fixture,access:{role:'admin',managed:false,restricted:false,others:true,person_id:'',actions:[]},preferences:{...fixture.preferences,vehicles_enabled:true},vehicles:[vehicle]};
    window.vCalls=[];
    h.hass={user:{id:'vehicle-test',is_admin:true},locale:{language:lang},themes:{darkMode:false},states:{'sensor.passat_odometer':{state:'29610',attributes:{unit_of_measurement:'km',friendly_name:'Passat Kilometerstand'}}},services:{notify:{}},config:{time_zone:'Europe/Berlin'},callWS:async v=>{window.vCalls.push(v);if(v.type.endsWith('/access'))return {...data.access,session_valid:true};if(v.type.endsWith('/dashboard'))return v.payload.action==='save'?(window.savedVehiclePage=v.payload.layout):window.savedVehiclePage||{start:'dashboard',order:[],visible:[],person:''};if(v.type.endsWith('/meal_read'))return {items:[]};if(v.type.endsWith('/recipe_read'))return {items:[],total:0,page:0};
     if(v.type.endsWith('/spritmonitor')){const a=v.payload.action;if(a==='status')return {enabled:!!window.smOn,app_id_builtin:true,app_id_set:!!window.smOn};if(a==='configure'){window.smOn=true;return {enabled:true,app_id_builtin:true,app_id_set:true}}if(a==='vehicles')return {vehicles:[{id:5,name:'VW Passat',tanks:[{id:1,name:'Benzin'}]}]};if(a==='link'){data.vehicles[0].spritmonitor={vehicle:5,tank:1};return {enabled:true}}if(a==='sync')return {imported:3,sent:1,failed:0}}
     if(v.type.endsWith('/change')&&v.payload.action==='fuel_add'){data.vehicles[0].fuelings.unshift({id:'f3',version:1,date:v.payload.date,odometer:v.payload.odometer,quantity:v.payload.quantity,price_cents:v.payload.price_cents,fill:v.payload.fill,station:v.payload.station,note:'',synced:false});data.vehicles[0].fueling_count=3}
     return structuredClone(data)}};
    document.getElementById('mount').append(h);window.host=h},{fixture,lang});
   await page.waitForFunction(()=>window.host.innerPanel?.data&&!window.host.innerPanel.busy);
   await page.evaluate(()=>window.panel=window.host.innerPanel);
   const de=lang==='de';
   await route(page,'vehicles');
   const view=page.locator('.vehicles-view');await view.waitFor();
   const text=await view.innerText();
   assert.match(text,/29[.,]610 km/,'the live odometer from Home Assistant wins');
   assert.match(text,de?/Bald fällig/:/Due soon/);
   assert.match(text,de?/Tankbuch/:/Fuel log/);
   if(process.env.ALLTAGSHUB_CAPTURE==='1')await page.screenshot({path:new URL('../assets/screenshots/'+lang+'-vehicles.png',import.meta.url).pathname,fullPage:true,animations:'disabled'});
   await view.locator('[data-studio-edit]').click();
   const blocks=view.locator('.studio-section-card');
   assert.equal(await blocks.count(),4,'overview, maintenance, history and fuel log');
   for(const size of await blocks.first().locator('.studio-eye,.studio-step').evaluateAll(nodes=>nodes.map(b=>[b.offsetWidth,b.offsetHeight])))assert.deepEqual(size,[44,44]);
   await blocks.last().locator('[data-studio-section-toggle]').click();
   await view.locator('[data-studio-done]').click();
   await page.waitForFunction(()=>window.savedVehiclePage?.pages?.vehicles&&!window.panel.busy);
   await route(page,'dashboard');await route(page,'vehicles');
   assert.equal(await view.locator('.vehicle-log').isVisible(),false);
   await view.locator('[data-studio-edit]').click();
   await blocks.last().locator('[data-studio-section-toggle]').click();
   await view.locator('[data-studio-done]').click();
   await view.locator('.vehicle-log').waitFor();
   await view.locator('.vehicle-card .head button').first().click();
   await page.locator('[data-vehicle-entity="profile_entity"]').selectOption('sensor.passat_odometer');
   assert.equal(await page.evaluate(()=>window.panel.shadowRoot.querySelector('[data-vehicle-entity="profile_entity"]').value),'sensor.passat_odometer');
   await page.locator('.vehicle-editor').getByRole('button',{name:de?'Abbrechen':'Cancel',exact:true}).click();
   // Connecting happens once in the settings, next to the other services. The vehicle only leads there.
   assert.equal(await page.locator('.vehicle-sm input,.vehicle-sm select').count(),0);
   await page.locator('[data-sm-settings]').click();
   const smBox=page.locator('[data-spritmonitor]');await smBox.waitFor();
   assert.equal(await page.evaluate(()=>window.panel.tab+'|'+window.panel.editTab),'settings|ai');
   await smBox.getByRole('button',{name:de?'Verbinden':'Connect',exact:true}).waitFor();
   const smInputs=smBox.locator('input');await smInputs.nth(0).fill('t'.repeat(40));
   await page.evaluate(async()=>{
    Object.defineProperty(document,'hidden',{configurable:true,value:true});
    document.dispatchEvent(new Event('visibilitychange'));
    delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
    await window.panel.accessPolling;
    window.panel.render();
   });
   assert.equal(await smInputs.first().inputValue(),'t'.repeat(40));await smInputs.nth(1).check();
   await smBox.getByRole('button',{name:de?'Verbinden':'Connect',exact:true}).click();
   // The vehicle list loads by itself after connecting.
   await smBox.locator('[data-sm-link="car"]').selectOption('5:1');
   await page.waitForFunction(()=>window.panel.data.vehicles[0].spritmonitor.vehicle===5&&!window.panel.busy);
   assert.equal(await smBox.locator('[data-sm-link="car"]').inputValue(),'5:1');
   await smBox.getByRole('button',{name:de?'Zu den Fahrzeugen':'Go to the vehicles',exact:true}).click();
   await page.locator('.vehicle-sm').getByRole('button',{name:de?'Jetzt abgleichen':'Sync now',exact:true}).click();
   await page.waitForFunction(()=>window.panel.shadowRoot.querySelector('.vehicle-sm')?.innerText.includes('3'));
   const smCalls=await page.evaluate(()=>window.vCalls.filter(v=>v.type.endsWith('/spritmonitor')).map(v=>v.payload.action));
   assert.deepEqual(smCalls.filter(a=>a!=='status'),['configure','vehicles','link','sync']);
   assert.equal(await page.evaluate(()=>window.vCalls.find(v=>v.payload?.action==='configure').payload.confirmed),true);
   await page.getByRole('button',{name:de?'+ Tankung':'+ Fuel up',exact:true}).click();
   const editor=page.locator('.vehicle-editor');await editor.waitFor();
   await editor.locator('details summary').first().click();
   await editor.locator('textarea').fill('Shell\n20.11.2026\n38,20 L\nSUMME 65,99 EUR');
   await editor.getByRole('button',{name:de?'Werte übernehmen':'Apply values'}).click();
   const inputs=editor.locator('input');
   assert.equal(await inputs.nth(2).inputValue(),'38,20');
   assert.equal(await inputs.nth(3).inputValue(),'65,99');
   await editor.locator('details summary').first().click();
   await editor.locator('details summary').last().click();
   await editor.locator('[data-fuel-field="tires"]').selectOption('wintertires');
   await editor.locator('[data-fuel-flag="city"]').check();
   await noOverflow(page);
   if(process.env.ALLTAGSHUB_CAPTURE==='1')await editor.screenshot({path:new URL('../assets/screenshots/'+lang+'-fuel-details.png',import.meta.url).pathname,animations:'disabled'});
   await inputs.nth(1).fill('30100');await inputs.nth(2).fill(de?'38,2':'38.2');await inputs.nth(3).fill(de?'65,99':'65.99');await inputs.nth(4).fill('Shell');
   await editor.getByRole('button',{name:de?'Speichern':'Save',exact:true}).click();
   await page.waitForFunction(()=>window.vCalls.some(v=>v.payload?.action==='fuel_add'));
   const sent=await page.evaluate(()=>window.vCalls.find(v=>v.payload?.action==='fuel_add').payload);
   assert.equal(sent.details.tires,'wintertires');assert.deepEqual(sent.details.streets,['city']);
   assert.deepEqual([sent.vehicle,sent.odometer,sent.quantity,sent.price_cents,sent.fill,sent.station],['car',30100,38.2,6599,'full','Shell']);
   await page.locator('.vehicle-log').waitFor();
   assert.match(await page.locator('.vehicle-log').innerText(),/Shell/);
   await noOverflow(page);
   await route(page,'notifications');
   assert.match(await page.locator('main.workspace-main').innerText(),/Passat: Ölwechsel/);
  }finally{await page.close()}
 }
});



for(const lang of ['de','en','sv'])await test(lang+' 0.89 shopping budget: total on top, one line per entry and the monthly amount folded',async()=>{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 try{
  await page.goto(url);
  await page.evaluate(async ({fixture,lang})=>{await import('/panel.js');document.documentElement.style.setProperty('--safe-area-inset-bottom','34px');const h=document.createElement('haushalt-planer-panel-v049');window.sent=[];
   const budget=(spent,limit)=>({month:fixture.today.slice(0,7),spent_cents:spent,budget_cents:limit,remaining_cents:limit?limit-spent:null,entries:[{id:'e1',date:fixture.today,cents:spent,actor:'Alex'}],count:1});
   const data={...fixture,shopping_budget:budget(12166,60000),access:{role:'admin',managed:false,restricted:false,others:true,person_id:'p',actions:['configure','shopping_edit']}};window.budgetOf=budget;
   h.hass={user:{id:'budget-test',is_admin:true},locale:{language:lang},themes:{darkMode:false},states:{},services:{notify:{}},config:{time_zone:'Europe/Berlin'},callWS:async v=>{if(v.type.endsWith('/change')){window.sent.push(v.payload??v);return structuredClone(data)}if(v.type.endsWith('/get'))return structuredClone(data);if(v.type.endsWith('/dashboard'))return {start:'dashboard',order:[],visible:[],person:''};return {items:[],total:0}}};
   document.getElementById('mount').append(h);window.host=h},{fixture,lang});
  await page.waitForFunction(()=>window.host.innerPanel?.data&&!window.host.innerPanel.busy);await page.evaluate(()=>{window.panel=window.host.innerPanel;window.panel.tab='shopping';window.panel.render()});
  const box=page.locator('.shopping-budget:has(>.shopping-budget-body)'),amount=box.locator('[data-budget-amount]'),log=box.locator('.shopping-budget-log button');
  await box.locator(':scope>summary').click();await amount.waitFor();
  assert.match(await box.locator('.shopping-budget-total').textContent(),/121[.,]66.*600[.,]00/);assert.match(await box.locator('.shopping-budget-state p').textContent(),/478[.,]34/);
  // Nothing sticks together: blocks keep a clear distance and the title line has no hole below it.
  const gaps=await box.evaluate(n=>{const r=[...n.querySelector('.shopping-budget-body').children].map(x=>x.getBoundingClientRect()),head=n.querySelector('summary').getBoundingClientRect();return {first:r[0].top-head.bottom,rest:r.slice(1).map((x,i)=>x.top-r[i].bottom)}});
  assert.ok(gaps.first<=12,JSON.stringify(gaps));assert.ok(gaps.rest.every(x=>x>=12),JSON.stringify(gaps));
  if(lang==='de'){const a=await amount.boundingBox(),b=await log.boundingBox();assert.ok(Math.abs(a.y+a.height-b.y-b.height)<2,'field and button share a line')}
  for(const width of [320,390]){await page.setViewportSize({width,height:844});await noOverflow(page)}
  const limit=box.locator('.shopping-budget-limit');assert.equal(await limit.evaluate(n=>n.open),false);
  await amount.fill('10,00');await amount.press('Enter');await page.waitForFunction(()=>window.sent.length===1);assert.deepEqual(await page.evaluate(()=>[window.sent[0].action,window.sent[0].cents]),['shopping_spend_add',1000]);
  await limit.locator('summary').click();await limit.locator('input').fill('500');await limit.locator('button').click();await page.waitForFunction(()=>window.sent.length===2);assert.deepEqual(await page.evaluate(()=>[window.sent[1].action,window.sent[1].monthly_cents]),['shopping_budget_set',50000]);
  await page.waitForFunction(()=>window.panel.shadowRoot.querySelector('.shopping-budget-limit')?.open===false);
  // Over budget and without a budget.
  await page.evaluate(()=>{window.panel.data.shopping_budget=window.budgetOf(65000,60000);window.panel.render()});assert.match(await box.locator('.pantry-warning').textContent(),/50[.,]00/);
  await page.evaluate(()=>{window.panel.data.shopping_budget=window.budgetOf(0,0);window.panel.render()});assert.equal(await box.locator('progress').count(),0);
  // Home Assistant keeps the screen edge free; the page colour continues there.
  assert.match(await page.evaluate(()=>getComputedStyle(window.panel).boxShadow),/ 0px 34px 0px 0px/);
  assert.deepEqual(errors,[]);
 }finally{await page.close()}
});
for(const lang of ['de','en','fr'])await test(lang+' 0.89 task over several days: choice of the counted day and hint at checklist points',async()=>{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 const words={de:['Zuletzt vor 3 Tagen','Beginn der Aufgabe','Abschluss der Aufgabe'],en:['Last done 3 days ago','Start of the task','Completion of the task'],fr:['Dernière fois il y a 3 jours','Début de la tâche','Fin de la tâche']}[lang];
 try{
  await page.goto(url);
  await page.evaluate(async ({fixture,lang})=>{await import('/panel.js');const h=document.createElement('haushalt-planer-panel-v049');
   const task={...fixture.tasks[0],id:'bath',name:'Bathroom',planned:true,mode:'after',after_every:7,after_unit:'days',days:[0,1,2,3,4,5,6],checklist:['Shower','Mirror']},today=fixture.today;
   const three=new Date(Date.parse(today)-3*86400000).toISOString().slice(0,10);
   const row={...fixture.rows[0],id:'r-bath',minutes:30,task:'bath',name:'Bathroom',date:today,person:'p',done:false,skipped:false,checklist:['Shower','Mirror'],checklist_done:[],checklist_recent:{Mirror:three}};
   const plain={...task,id:'plain',name:'Filter',checklist:[]},gap={...task,id:'gap',name:'Floor',mode:'weekly',count:1,every:1};
   const data={...fixture,tasks:[task,plain,gap],rows:[row],calendar_rows:[row],access:{role:'admin',managed:false,restricted:false,others:true,person_id:'p',actions:['configure','toggle','checklist_toggle']},self_person:'p'};
   h.hass={user:{id:'days-test',is_admin:true},locale:{language:lang},themes:{darkMode:false},states:{},services:{notify:{}},config:{time_zone:'Europe/Berlin'},callWS:async v=>{if(v.type.endsWith('/get'))return structuredClone(data);if(v.type.endsWith('/dashboard'))return {start:'dashboard',order:[],visible:[],person:''};return {items:[],total:0}}};
   document.getElementById('mount').append(h);window.host=h},{fixture,lang});
  await page.waitForFunction(()=>window.host.innerPanel?.data&&!window.host.innerPanel.busy);await page.evaluate(()=>{window.panel=window.host.innerPanel;window.panel.openChecklists=['r-bath'];window.panel.tab='my-tasks';window.panel.render()});
  const points=page.locator('[data-checklist-open="r-bath"] .task-checklist-items label');await points.first().waitFor();
  const hint=points.nth(1).locator('.checklist-recent');await page.waitForFunction(text=>window.panel.shadowRoot.querySelector('.checklist-recent').innerText===text,words[0]);
  assert.equal(await points.nth(0).locator('.checklist-recent').count(),0);assert.ok((await hint.boundingBox()).y>(await points.nth(1).locator('input').boundingBox()).y);
  for(const width of [320,390]){await page.setViewportSize({width,height:844});await noOverflow(page)}
  await page.evaluate(()=>window.panel.openSettings('edit-planning'));await page.locator('.planning-task').first().waitFor();
  const from=id=>page.locator(`[data-field=count_from][data-id=${id}]`);
  await page.locator('[data-settings-group="plan-bath"]>summary').click();assert.equal(await from('bath').inputValue(),'start');
  await page.waitForFunction(([a,b])=>[...window.panel.shadowRoot.querySelectorAll('[data-field=count_from] option')].slice(0,2).map(x=>x.textContent).join()===[a,b].join(),words.slice(1));
  await from('bath').selectOption('done');assert.equal(await page.evaluate(()=>window.panel.draft.tasks[0].count_from),'done');
  assert.equal(await from('plain').count(),0,'without a checklist there is nothing to choose');
  // With a fixed rhythm the choice belongs to the minimum gap.
  assert.equal(await from('gap').count(),0);await page.locator('[data-settings-group="plan-gap"]>summary').click();const gap=page.locator('[data-field=min_gap_days][data-id=gap]');
  await gap.fill('3');await gap.blur();await from('gap').waitFor();assert.equal(await gap.inputValue(),'3');await noOverflow(page);
  await gap.fill('0');await gap.blur();await from('gap').waitFor({state:'detached'});
  assert.deepEqual(errors,[]);
 }finally{await page.close()}
});
for(const lang of ['de','en'])await test(lang+' 0.89 shorter pages: setting areas, planning list, one task page and the meal plan menu',async()=>{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true}),errors=[],de=lang==='de';page.on('pageerror',e=>errors.push(e.message));
 try{
  await page.goto(url);
  await page.evaluate(async ({fixture,lang})=>{await import('/panel.js');const h=document.createElement('haushalt-planer-panel-v049');
   const tasks=Array.from({length:12},(_,i)=>({...fixture.tasks[0],id:'t'+i,name:'Task '+i,planned:i!==3,fixed:i===1?'p':'',minutes:10+i,mode:'weekly',days:[0,1,2,3,4,5,6],count:1}));
   const data={...fixture,tasks,access:{role:'admin',managed:false,restricted:false,others:true,person_id:'p',actions:['configure','toggle']},self_person:'p'};
   h.hass={user:{id:'short-test',is_admin:true},locale:{language:lang},themes:{darkMode:false},states:{},services:{notify:{}},config:{time_zone:'Europe/Berlin'},callWS:async v=>{if(v.type.endsWith('/get'))return structuredClone(data);if(v.type.endsWith('/dashboard'))return {start:'dashboard',order:[],visible:[],person:''};return {items:[],total:0}}};
   document.getElementById('mount').append(h);window.host=h},{fixture,lang});
  await page.waitForFunction(()=>window.host.innerPanel?.data&&!window.host.innerPanel.busy);await page.evaluate(()=>{window.panel=window.host.innerPanel});
  const settings=key=>page.evaluate(key=>window.panel.openSettings(key),key);
  // General: six rows. An area shows its groups, stays open after a change and is closed again on the next visit.
  await settings('edit-general');const areas=page.locator('[data-settings-area]');await areas.first().waitFor();
  assert.deepEqual(await areas.evaluateAll(n=>n.map(x=>[x.dataset.settingsArea,x.open])),['household','dates','access','data','help'].map(x=>[x,false]));
  assert.equal(await page.locator('[data-settings-hierarchy]>details').count(),6);
  // Ask the browser itself: in WebKit, ':visible' counts a closed box inside a closed box as visible.
  assert.equal(await page.locator('[data-settings-group]').evaluateAll(n=>n.filter(x=>x.checkVisibility()).length),0);
  await page.locator('[data-settings-area=household]>summary').click();await page.locator('[data-settings-group=modules]>summary').click();await page.locator('[data-pref=planned_time]').waitFor();
  await page.evaluate(()=>window.panel.render());assert.equal(await page.locator('[data-pref=planned_time]').isVisible(),true,'area and group stay open');
  for(const width of [320,390]){await page.setViewportSize({width,height:844});await noOverflow(page)}
  // The search opens the area around the setting.
  await page.locator('[data-settings-search]').fill(de?'Ferien':'public holidays');await page.locator('.settings-result:visible').first().click();await page.locator('[data-pref=holiday_region]').waitFor();
  await page.evaluate(()=>{const p=window.panel;p.tab='week';p.render()});await settings('edit-general');assert.equal(await page.locator('[data-settings-area][open]').count(),0);
  // Planning: one row per task, the rules open on tap and an invalid field brings its row back.
  await settings('edit-planning');const rows=page.locator('.planning-task');assert.equal(await rows.count(),12);assert.equal(await page.locator('.planning-task[open]').count(),0);
  assert.ok(await page.evaluate(()=>window.panel.shadowRoot.querySelector('main').scrollHeight)<1700,'the list stays short');
  assert.match(await rows.nth(1).locator('summary small').textContent(),/11 [Mm]in\.? · Alex/);assert.equal(await rows.nth(3).locator('summary small').textContent(),de?'Nicht eingeplant':'Not scheduled');
  await rows.nth(1).locator('summary').first().click();const minutes=rows.nth(1).locator('[data-field=minutes]').first();await minutes.fill('25');await rows.nth(1).locator('summary').first().click();
  await page.waitForFunction(()=>/25 /.test(window.panel.shadowRoot.querySelectorAll('.planning-task>summary small')[1].textContent));
  await rows.nth(1).locator('summary').first().click();await rows.nth(1).locator('[data-field=minutes]').first().fill('0');await rows.nth(1).locator('summary').first().click();
  assert.equal(await page.evaluate(()=>window.panel.validateSettings()),false);assert.equal(await rows.nth(1).evaluate(n=>n.open),true);
  await page.evaluate(()=>{window.panel.draft=null;window.panel.tab='my-tasks';window.panel.render()});
  // One task page: the switch sits below the title, the menus list the page once.
  const pages=page.locator('.task-pages button');assert.deepEqual(await pages.allTextContents(),de?['Meine Aufgaben','Alle Aufgaben']:['My tasks','All tasks']);
  assert.deepEqual(await page.locator('main .pageintro h2').allTextContents(),[de?'Aufgaben':'Tasks']);
  await pages.nth(1).click();await page.locator('[data-catalog-results]').waitFor();assert.deepEqual(await pages.evaluateAll(n=>n.map(x=>x.getAttribute('aria-pressed'))),['false','true']);
  assert.equal(await page.locator('.mobile-dock [aria-current=page]').getAttribute('data-mobile-nav'),'my-tasks');
  await page.locator('.page-more>summary').click();assert.equal(await page.locator('.page-more [data-action=edit-planning]').isVisible(),true);await page.keyboard.press('Escape');
  await page.locator('[data-mobile-more]').click();assert.equal(await page.locator('[data-mobile-area=catalog]').count(),0);await page.locator('[data-mobile-close]').click();
  await page.setViewportSize({width:1280,height:844});await page.evaluate(()=>window.panel.render());assert.equal(await page.locator('.workspace-sidebar [data-workspace-route=catalog]').count(),0);assert.equal(await page.locator('.workspace-sidebar [aria-current=page]').getAttribute('data-workspace-route'),'my-tasks');
  // Meal plan: view options are in the menu, a tick shows what is on and the focus returns to the menu.
  await page.evaluate(()=>{const p=window.panel;p.tab='meals';p.render()});await page.locator('.meal-view-tools').waitFor();assert.equal(await page.locator('.meal-view-tools [data-action^=meal-toggle]').count(),0);
  await page.locator('.page-more>summary').click();const extras=page.locator('.page-more [data-action=meal-toggle-extras]');assert.equal(await extras.getAttribute('aria-pressed'),'false');await extras.click();
  assert.equal(await page.evaluate(()=>window.panel.mealShowExtras),true);assert.equal(await page.locator('.page-more [data-action=meal-toggle-extras]').getAttribute('aria-pressed'),'true');assert.equal(await page.evaluate(()=>window.panel.shadowRoot.activeElement?.closest('.page-more')!=null),true);
  assert.deepEqual(errors,[]);
 }finally{await page.close()}
});
for(const lang of ['de','en'])await test(lang+' 0.89 quieter pages: page head, fuel history, cooking mode, calendar filter and settings list',async()=>{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true}),errors=[],de=lang==='de';page.on('pageerror',e=>errors.push(e.message));
 try{
  await page.goto(url);
  await page.evaluate(async ({fixture,lang})=>{await import('/panel.js');const h=document.createElement('haushalt-planer-panel-v049');
   const fuel=(i,date,per_100)=>({id:'f'+i,version:1,date,odometer:20000+i*600,quantity:40,price_cents:6800+i*100,fill:'full',station:'',note:'',synced:false,per_100});
   const vehicle={id:'car',version:1,name:'Kombi',plate:'',fuel:'petrol',unit:'l',odometer_entity:'',finance:false,spritmonitor:{},odometer:23000,average_per_100:6.4,year_cost_cents:28600,average_price_cents:178,fueling_count:4,fuelings:[fuel(4,'2026-11-20',6.8),fuel(3,'2026-10-18',6.2),fuel(2,'2026-09-12',6.5),fuel(1,'2026-08-10',null)],services:[]};
   const data={...fixture,access:{role:'admin',managed:false,restricted:false,others:true,person_id:'p',actions:['configure','reward_edit']},preferences:{...fixture.preferences,vehicles_enabled:true,rewards_enabled:true,challenges_enabled:true},vehicles:[vehicle]};
   h.hass={user:{id:'quiet-test',is_admin:true},locale:{language:lang},themes:{darkMode:false},states:{},services:{notify:{}},config:{time_zone:'Europe/Berlin'},callWS:async v=>{if(v.type.endsWith('/get'))return structuredClone(data);if(v.type.endsWith('/dashboard'))return {start:'dashboard',order:[],visible:[],person:'',studio:{mobile:[{id:'fuel',size:'m',settings:{metric:'price'}},{id:'tasks',size:'m'}]}};if(v.type.endsWith('/reward'))return {revision:1,available:0,earned:0,spent:0,rewards:[],redemptions:[],adjustments:[]};return {items:[],total:0}}};
   document.getElementById('mount').append(h);window.host=h},{fixture,lang});
  await page.waitForFunction(()=>window.host.innerPanel?.data&&!window.host.innerPanel.busy);await page.evaluate(()=>{window.panel=window.host.innerPanel});
  // The start page widget shows the chosen measure.
  await page.locator('[data-studio-id="fuel"] .fuel-chart[data-fuel-metric="price"] svg').waitFor();
  // Vehicles: one chart, switched by a segmented control, readable by touch, keyboard and as a table.
  await route(page,'vehicles');const chart=page.locator('.vehicles-view .fuel-chart');await chart.locator('svg').waitFor();
  assert.equal(await chart.getAttribute('data-fuel-metric'),'consumption');
  await chart.locator('svg').focus();await page.keyboard.press('ArrowLeft');assert.equal(await chart.locator('.fuel-chart-tip').isVisible(),true);assert.match(await chart.locator('.fuel-chart-tip strong').textContent(),/6[.,]\d l\/100 km/);
  const table=page.locator('.vehicles-view details:has(table)').first();await table.locator('summary').click();assert.equal(await table.locator('tbody tr').count(),3);
  for(const width of [320,390]){await page.setViewportSize({width,height:844});await noOverflow(page)}
  // One page action: a round button in the title line that keeps its name.
  const add=page.locator('.pageintro .page-single button'),heading=page.locator('main .pageintro h2');
  for(const key of ['vehicles','projects']){
   await page.evaluate(key=>{const p=window.panel;p.tab=key;p.render()},key);await add.waitFor({timeout:4000}).catch(async()=>{throw Error(key+': '+await page.locator('main .pageintro').first().evaluate(n=>n.outerHTML))});
   const box=await add.boundingBox(),title=await heading.first().boundingBox();assert.equal(Math.round(box.height),44,key);
   // Round without room for words, with its name as soon as title and label fit in one line.
   if(await page.locator('main .page-labelled').count())assert.ok(box.width>60,key);else assert.equal(Math.round(box.width),44,key);assert.ok(box.y<title.y+title.height&&box.y+box.height>title.y,key+': the button sits beside the title');assert.match(await add.textContent(),/^\+ /);
  }
  await page.setViewportSize({width:1280,height:900});assert.ok((await add.boundingBox()).width>80,'large screens show the text');await page.setViewportSize({width:390,height:844});
  // Calendar: the filter is the fourth field of the switcher.
  await route(page,'week');const filter=page.locator('.calendar-event-filter>summary');await filter.waitFor();
  const list=page.locator('[data-calendar-mode="list"],[data-calendar-view="list"]').first();if(await list.count()){const a=await list.boundingBox(),b=await filter.boundingBox();assert.ok(Math.abs(a.y-b.y)<=4&&b.x>=a.x+a.width-1,'filter sits right of the list button')}
  // Cooking mode: step and ingredients only, everything else folded.
  await page.evaluate(()=>{const p=window.panel;p.tab='recipes';p.recipeSelected='r';p.recipeDetail={...p.recipeBlank(),id:'r',title:'Reispfanne für 4 Personen',ingredients:'250 g Reis\n1 Zwiebel',instructions:'Reis 15 Minuten kochen.\nServieren.'};p.render()});
  assert.equal(await page.locator('[data-recipe-base]').count(),0,'the servings in the title are recognised');
  await page.evaluate(()=>window.panel.recipeClick('recipe-cook-start','r'));
  const extra=page.locator('.cook-mode .cook-extra');await extra.first().waitFor();assert.equal(await extra.count(),2);
  for(const open of await extra.evaluateAll(x=>x.map(d=>d.open)))assert.equal(open,false);
  assert.equal(await page.locator('.mobile-dock').isVisible(),false);assert.ok(await page.locator('.cook-ingredients').isVisible());
  await page.locator('.cook-suggestions button').click();await page.locator('.cook-main + .experience-cook-timer').waitFor();
  await page.locator('[data-action="recipe-cook-next"]').click();assert.match(await page.locator('.cook-step').innerText(),/Servieren/);
  for(const width of [320,390]){await page.setViewportSize({width,height:844});await noOverflow(page)}
  // Settings: the section list floats over the page and marks the current entry.
  await page.evaluate(()=>{const p=window.panel;p.recipeCooking=false;p.openSettings('edit-ai')});
  const chooser=page.locator('.r5-settings-switcher'),below=page.locator('main form').first();await chooser.locator('summary').click();
  assert.equal(await chooser.locator('.r5-settings-choices').evaluate(n=>getComputedStyle(n).position),'absolute');
  // Every entry starts at the same edge and has the same height; an icon on a single entry once pushed its text aside.
  const entries=await chooser.locator('.r5-settings-choices>button').evaluateAll(n=>n.map(x=>{const r=document.createRange();r.selectNodeContents(x);return [Math.round(r.getBoundingClientRect().left),Math.round(x.getBoundingClientRect().height),x.querySelectorAll('svg').length]}));
  assert.ok(entries.length>=5&&entries.every(x=>String(x)===String(entries[0])&&x[2]===0),JSON.stringify(entries));
  assert.deepEqual(await page.locator('header>button[data-action=menu],header .header-more>summary,header .workspace-header-theme').evaluateAll(n=>[...new Set(n.map(x=>getComputedStyle(x).backgroundColor))]),['rgba(0, 0, 0, 0)']);assert.equal(await chooser.locator('[aria-current="page"]').count(),1);
  const before=(await below.boundingBox()).y;await page.keyboard.press('Escape');assert.equal(await chooser.getAttribute('open'),null);assert.equal((await below.boundingBox()).y,before,'the page does not move');
  await chooser.locator('summary').click();await chooser.locator('[data-action="edit-general"]').click();assert.equal(await page.evaluate(()=>window.panel.editTab),'general');
  assert.deepEqual(errors,[]);
 }finally{await page.close()}
});

const shoot=(page,name,options={})=>process.env.ALLTAGSHUB_CAPTURE==='1'?page.screenshot({path:new URL('../assets/screenshots/'+name+'.png',import.meta.url).pathname,animations:'disabled',...options}):null;
for(const lang of ['de','en'])await test(lang+' 0.89 shopping statistics: average, stores, items and purchases from receipts',async()=>{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true}),errors=[],de=lang==='de';page.on('pageerror',e=>errors.push(e.message));
 try{
  await page.goto(url);
  await page.evaluate(async ({fixture,lang})=>{await import('/panel.js');const h=document.createElement('haushalt-planer-panel-v049');window.statCalls=[];window.statFail=false;
   const data={...fixture,access:{role:'admin',managed:false,restricted:false,others:true,person_id:'p',actions:[]},preferences:{...fixture.preferences,shopping_enabled:true},shopping:[],shopping_lists:[],shopping_budget:{month:'2026-12',spent_cents:4200,budget_cents:0,remaining_cents:null,entries:[],count:2}};
   const items=Array.from({length:12},(_,i)=>({name:(lang==='de'?'Artikel ':'Item ')+(i+1),count:i+1,cents:2400-i*100,unit:'g',quantity:500,per_unit:480,stores:['Markt am Park'],last:'2026-12-05',price_unit:'g',prices:i===10?[{store:'Markt am Park',points:[{date:'2026-02-03',cents:400},{date:'2026-07-11',cents:440},{date:'2026-12-05',cents:480}]},{store:'Hofladen',points:[{date:'2026-05-02',cents:520}]}]:[{store:'Markt am Park',points:[{date:'2026-12-05',cents:480}]}]}));
   const answer=months=>({months,spent_cents:4200,refund_cents:0,count:2,average_cents:2100,receipts:1,monthly:Array.from({length:months},(_,i)=>({month:'2026-'+String(12-months+1+i).padStart(2,'0'),cents:i*100})),stores:[{name:'Markt am Park',count:1,cents:2400,average_cents:2400},{name:'',count:1,cents:1800,average_cents:1800}],items,item_count:12,purchases:[{id:'b',date:'2026-12-05',store:'Markt am Park',cents:2400,adjustment:0,lines:[{name:lang==='de'?'Käse':'Cheese',quantity:500,unit:'g',cents:2400}]},{id:'a',date:'2026-12-01',store:'',cents:1800,adjustment:0,lines:[]}]});
   h.hass={user:{id:'stats-test',is_admin:true},locale:{language:lang},themes:{darkMode:false},states:{},services:{notify:{}},config:{time_zone:'Europe/Berlin'},callWS:async v=>{if(v.type.endsWith('/get'))return structuredClone(data);if(v.type.endsWith('/dashboard')){if(v.payload.op==='stats'){window.statCalls.push(v.payload.months);if(window.statFail)throw Error('offline');return answer(v.payload.months)}return {start:'dashboard',order:[],visible:[],person:''}}return {items:[],total:0}}};
   document.getElementById('mount').append(h);window.host=h},{fixture,lang});
  await page.waitForFunction(()=>window.host.innerPanel?.data&&!window.host.innerPanel.busy);await page.evaluate(()=>{window.panel=window.host.innerPanel});
  await route(page,'shopping');const box=page.locator('.shopping-stats');await box.waitFor();assert.deepEqual(await page.evaluate(()=>window.statCalls),[],'nothing loads before it is opened');
  await box.locator(':scope>summary').click();await box.locator('.shopping-stats-facts').waitFor();
  assert.match(await box.locator('.shopping-stats-facts').innerText(),de?/42,00[\s\S]*2[\s\S]*21,00/:/42\.00[\s\S]*2[\s\S]*21\.00/);
  const text=await box.innerText();assert.match(text,/Markt am Park/);assert.match(text,de?/Ohne Markt/:/No store/);assert.match(text,de?/Aus Einkäufen mit Bon: 1 \/ 2/:/From purchases with a receipt: 1 \/ 2/);assert.match(text,de?/Ø 4,80\s€ \/ kg/:/Ø €4\.80 \/ kg/);
  // Sorting works without another request, the rest of the items unfolds.
  const first=()=>box.locator('.shopping-stats-row strong').nth(3).textContent();assert.match(await first(),/ 1$/);
  // The one article with a new price is named, with the change in one shop.
  assert.match(text,de?/Größte Preisänderungen in 12 Monaten[\s\S]*Artikel 11[\s\S]*4,00\s€ → 4,80\s€ \/ kg[\s\S]*\+20 %/:/Biggest price changes in 12 months[\s\S]*Item 11[\s\S]*€4\.00 → €4\.80 \/ kg[\s\S]*\+20 %/);
  await box.getByRole('button',{name:de?'Nach Häufigkeit':'By frequency',exact:true}).click();assert.match(await first(),/ 12$/);
  await box.getByRole('button',{name:de?'Mehr anzeigen':'Show more',exact:true}).click();assert.equal(await box.getByText(de?'Artikel 1':'Item 1',{exact:true}).count(),1);assert.deepEqual(await page.evaluate(()=>window.statCalls),[3]);
  // It opens its price over time, the others have nothing to open.
  const course=box.locator('.shopping-stats-price');assert.equal(await course.count(),1);await course.locator(':scope>summary').click();await course.locator('.fuel-chart svg').waitFor();
  assert.match(await course.innerText(),de?/Preisverlauf · Markt am Park[\s\S]*Hofladen[\s\S]*5,20\s€ \/ kg/:/Price over time · Markt am Park[\s\S]*Hofladen[\s\S]*€5\.20 \/ kg/);
  await page.setViewportSize({width:390,height:900});await course.evaluate(x=>x.scrollIntoView({block:'center'}));await shoot(page,lang+'-price-history');await page.setViewportSize({width:390,height:844});
  await course.locator(':scope>summary').click();
  await box.locator('.shopping-stats-purchase:not(.shopping-stats-price)>summary').click();assert.equal(await box.getByText(de?'Käse':'Cheese',{exact:true}).isVisible(),true);
  // One month has nothing to compare, so it shows no chart.
  assert.equal(await box.locator('.shopping-stats-body>.fuel-chart svg').count(),1);await box.getByRole('button',{name:de?'Dieser Monat':'This month',exact:true}).click();await box.locator('.shopping-stats-facts').waitFor();assert.equal(await box.locator('.shopping-stats-body>.fuel-chart').count(),0);
  await page.evaluate(()=>{window.statFail=true});await box.getByRole('button',{name:de?'12 Monate':'12 months',exact:true}).click();const retry=box.getByRole('button',{name:de?'Erneut versuchen':'Try again',exact:true});await retry.waitFor();await page.evaluate(()=>{window.statFail=false});await retry.click();await box.locator('.shopping-stats-body>.fuel-chart svg').waitFor();
  for(const width of [320,390,1280]){await page.setViewportSize({width,height:844});await noOverflow(page)}
  // The household keeps its budget and statistics from restricted accounts.
  await page.evaluate(()=>{const p=window.panel;p.data.access={...p.data.access,restricted:true,role:'guest'};p.render()});assert.equal(await box.count(),0);
  assert.deepEqual(errors,[]);
 }finally{await page.close()}
});

// A made-up receipt, small in a large photo, turned and half in the shadow on a table. Read by the real reader.
await test('0.89 receipts are read from a distance, with article numbers and a cancelled item',async()=>{
 const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 try{
  await page.goto(url);
  const result=await page.evaluate(async()=>{
   const rows=[['MUSTERMARKT',''],['Beispielweg 1',''],['',''],['400111 Bio-Reis Flakes','0,85 A'],['400222 Spülmittel 50','0,75 B'],['400111 Bio-Reis Flakes','0,85 A'],['400555 Glasreiniger','1,99 B'],['400333 Birnen lose','1,20 A'],['   0,928 kg x  1,29 EUR/kg',''],['Sofortstorno',''],['   400333 Birnen lose','-1,20 A'],['400444 Birnen regional','1,56 A'],['   0,922 kg x  1,69 EUR/kg',''],['',''],['Bezahlung Karte',''],['Betrag','6,00 EUR'],['05.12.2026   12:39','']];
   const paper=document.createElement('canvas');paper.width=900;paper.height=1500;const a=paper.getContext('2d');a.fillStyle='#e9e8e4';a.fillRect(0,0,900,1500);a.fillStyle='#4a4a4a';a.font='38px monospace';
   rows.forEach(([left,right],i)=>{a.fillText(left,60,140+i*70);if(right)a.fillText(right,850-a.measureText(right).width,140+i*70)});
   const photo=document.createElement('canvas');photo.width=3200;photo.height=2400;const c=photo.getContext('2d');c.fillStyle='#6b5138';c.fillRect(0,0,3200,2400);c.fillStyle='#5d4630';for(let y=0;y<2400;y+=120)c.fillRect(0,y,3200,14);
   c.save();c.translate(1700,1150);c.rotate(.16);c.imageSmoothingQuality='high';c.drawImage(paper,-240,-400,480,800);c.restore();
   const shade=c.createLinearGradient(1400,0,2000,0);shade.addColorStop(0,'rgba(0,0,0,0)');shade.addColorStop(1,'rgba(0,0,0,.4)');c.fillStyle=shade;c.fillRect(0,0,3200,2400);
   const file=await new Promise(done=>photo.toBlob(done,'image/jpeg',.9)),{photoText}=await import('/photo-text.js'),{parseReceipt,receiptQuality}=await import('/household-tools.js');
   const text=await photoText(document,file,()=>{},receiptQuality,true);return {text,...parseReceipt(text)};
  });
  assert.equal(result.total,600,result.text);assert.equal(result.lines.reduce((n,x)=>n+x.cents,result.adjustment),600,result.text);
  assert.equal(result.lines.some(x=>/lose/.test(x.name)),false,'the cancelled item is gone');assert.ok(result.lines.some(x=>x.code==='400444'),result.text);assert.equal(result.lines.find(x=>/regional/.test(x.name))?.unit,'kg',result.text);
  assert.deepEqual(errors,[]);
 }finally{await page.close()}
});

// Shared by the tests for medicines, the display in a room and the new widgets: a household with fictional people.
async function careHousehold(page,lang,{role='admin',data:extra={},care={}}={}){
 await page.goto(url);
 await page.evaluate(async ({fixture,lang,role,extra,care})=>{await import('/panel.js');const h=document.createElement('haushalt-planer-panel-v049'),de=lang==='de';window.careCalls=[];
  const child=role==='child',people=[{...fixture.people[0],id:'p',name:'Alex'},{...fixture.people[0],id:'m',name:'Mila'},{...fixture.people[0],id:'g',name:de?'Oma Ruth':'Grandma Ruth'}];
  const data={...fixture,today:'2026-12-06',week:'2026-11-30',calendar_week:'2026-11-30',people:child?[]:people,access:{role,managed:false,restricted:child,others:true,person_id:child?'m':'p',actions:child?['toggle']:['toggle','reminder_done'],...(child?{child_dashboard:'explorer',display_name:'Mila'}:{})},settings_unlocked:!child,preferences:{...fixture.preferences,medicine_enabled:true},...extra};
  const med=(id,name,m)=>({id,person:'m',person_name:'Mila',name,dose:'',note:'',kind:'daily',weekdays:[],every:2,start:'',end:'',times:['08:00'],gap_hours:0,max_day:0,stock:null,per_dose:1,refill_days:7,carers:['p'],self_take:true,remind:true,again:15,missed:60,show_name:false,paused:false,mine:true,today:[],needed:null,days_left:null,low:false,...m});
  window.careData=data;window.careState={phones:['p'],person:'p',medicines:[med('v','Vitamin D',{dose:de?'1 Tropfen':'1 drop',note:de?'zum Frühstück':'with breakfast',stock:5,days_left:5,low:true,today:[{slot:data.today+'T08:00',time:'08:00',status:'open'}]}),med('a',de?'Allergietablette':'Allergy tablet',{person:'p',person_name:'Alex',dose:de?'1 Tablette':'1 tablet',times:['20:00'],stock:40,days_left:40,today:[{slot:data.today+'T20:00',time:'20:00',status:'open'}]}),med('f',de?'Hustensaft':'Cough syrup',{dose:'5 ml',kind:'needed',times:[],gap_hours:6,max_day:3,needed:{last:data.today+'T07:30:00+01:00',count:1,ready:data.today+'T23:30:00+01:00'}})],
   rooms:{},room:null,...care};
  const st=window.careState,list=()=>structuredClone({medicines:child?st.medicines.filter(m=>m.person==='m'&&m.kind!=='needed').map(({id,person,name,dose,note,kind,today})=>({id,person,name,dose,note,kind,today})):st.medicines,...(child?{}:{phones:st.phones,person:st.person})});
  h.hass={user:{id:'care-'+role,is_admin:!child},locale:{language:lang},themes:{darkMode:false},states:{'calendar.family':{attributes:{friendly_name:'Family'}}},services:{notify:{}},config:{time_zone:'Europe/Berlin'},callWS:async v=>{
   const a=v.payload?.action;if(v.type.endsWith('/access'))return {...structuredClone(data.access),session_valid:true};
   if(v.type.endsWith('/get'))return structuredClone(data);if(v.type.endsWith('/dashboard'))return {order:[],hidden:[],calendars:{ids:child?[]:['calendar.family'],dashboard:true,people:{}},studio:window.careStudio||{}};
   if(v.type.endsWith('/calendar_read'))return {events:[{calendar:'calendar.family',start:data.today,end:'2026-12-07',summary:de?'Adventskaffee':'Advent coffee'},{calendar:'calendar.family',start:'2026-12-07T10:00:00+01:00',end:'2026-12-07T11:00:00+01:00',summary:de?'Friseur':'Hairdresser'}],failed:[]};
   if(v.type.endsWith('/recipe_read'))return {items:[{id:'r1',title:de?'Kürbissuppe':'Pumpkin soup'},{id:'r2',title:de?'Pfannkuchen':'Pancakes'}],total:2,page_size:24};
   if(v.type.endsWith('/change')){window.careCalls.push(v.payload);return structuredClone(data)}
   if(v.type.endsWith('/care')){window.careCalls.push(structuredClone(v.payload));const find=id=>st.medicines.find(m=>m.id===id);
    if(a==='take'){const m=find(v.payload.id);if(m.kind==='needed'){if(v.payload.confirm!==true)throw {message:'too_early'};m.needed={...m.needed,count:2}}else for(const d of m.today)if(d.slot===v.payload.slot)Object.assign(d,{status:v.payload.status||'taken',entry:'e',at:data.today+'T08:02:00+01:00',by:'Alex'});
     if(v.payload.room){for(const x of st.room.medicines)for(const d of x.today)d.status='taken';return structuredClone(st.room)}return list()}
    if(a==='undo'){for(const d of find(v.payload.id).today)Object.assign(d,{status:'open'});return list()}
    if(a==='save'){const m=v.payload.medicine,old=find(v.payload.id);if(old)Object.assign(old,m);else st.medicines.push(med('n'+st.medicines.length,m.name,{...m,person_name:'Alex',today:[]}));return list()}
    if(a==='restock'){const m=find(v.payload.id);m.stock+=v.payload.amount;m.low=false;m.days_left=m.stock;return list()}
    if(a==='delete'){st.medicines=st.medicines.filter(m=>m.id!==v.payload.id);return list()}
    if(a==='history')return {log:[{id:'e',slot:'',at:data.today+'T07:30:00+01:00',status:'taken',by_name:'Alex'}]};
    if(a==='room_list')return structuredClone({rooms:st.rooms,phones:st.phones});
    if(a==='room_save'){st.rooms[v.payload.person]=v.payload.room;return structuredClone({rooms:st.rooms,phones:st.phones})}
    if(a==='room_delete'){delete st.rooms[v.payload.person];return structuredClone({rooms:st.rooms,phones:st.phones})}
    if(a==='room_read'){if(st.offline)throw {message:'offline'};return structuredClone(st.room)}
    if(a==='help'){st.room.call=st.nobody?{at:new Date(Date.now()-9000).toISOString(),sent:[],coming:''}:{at:new Date().toISOString(),sent:['Alex'],coming:''};return structuredClone(st.room)}
    if(a==='help_done'){st.room.call=null;return structuredClone(st.room)}
    return list()}
   return {}}};
  document.getElementById('mount').append(h);window.host=h},{fixture,lang,role,extra,care});
 await page.waitForFunction(()=>window.host.innerPanel?.data&&!window.host.innerPanel.busy);await page.evaluate(()=>{window.panel=window.host.innerPanel});
}

for(const lang of ['de','en'])await test(lang+' 0.89 medicines: tick off, when needed, stock, history and editor',async()=>{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true}),errors=[],de=lang==='de',tr=(a,b)=>de?a:b;page.on('pageerror',e=>errors.push(e.message));
 try{
  await page.clock.install({time:new Date('2026-12-06T08:30:00+01:00')});await careHousehold(page,lang);
  await route(page,'medicine');const view=page.locator('.care-view'),today=view.locator('.care-today');await today.waitFor();
  assert.equal(await today.locator('.care-row').count(),2);assert.match(await today.innerText(),de?/Noch offen/:/Still open/);await noOverflow(page);
  await page.setViewportSize({width:430,height:1560});await shoot(page,lang+'-medicine');await page.setViewportSize({width:390,height:844});
  const calls=()=>page.evaluate(()=>window.careCalls.filter(x=>!['list'].includes(x.action)));
  await today.getByRole('button',{name:tr('Genommen: Vitamin D','Taken: Vitamin D')}).click();await today.locator('.is-done').waitFor();
  assert.deepEqual((await calls()).at(-1),{action:'take',id:'v',slot:'2026-12-06T08:00'});assert.match(await today.locator('.is-done').innerText(),/08:02 · Alex/);
  await today.getByRole('button',{name:tr('Rückgängig: Vitamin D','Undo: Vitamin D')}).click();await page.waitForFunction(()=>!window.panel.shadowRoot.querySelector('.care-today .is-done'));
  // The three dots skip a dose without counting it as taken.
  await today.locator('summary').first().click();await page.getByRole('button',{name:tr('Diesmal auslassen','Skip this dose')}).or(page.getByRole('menuitem',{name:tr('Diesmal auslassen','Skip this dose')})).first().click();await today.locator('.is-done').waitFor();
  assert.equal((await calls()).at(-1).status,'skipped');
  // Sooner than the household's own limit: asks first and only then records.
  const needed=view.locator('.care-needed');assert.match(await needed.innerText(),/23:30/);await needed.getByRole('button').click();await needed.locator('input[type=time]').fill('08:15');
  await needed.locator('button[type=submit]').click();const ask=page.locator('dialog[open]');await ask.waitFor();assert.equal((await calls()).at(-1).confirm,undefined);
  await ask.locator('button').last().click();await page.waitForFunction(()=>window.careCalls.some(x=>x.confirm===true));assert.equal((await calls()).at(-1).time,'08:15');
  // Stock and history sit behind the three dots.
  const plan=view.locator('[data-care-medicine=v]'),menu=async name=>{await plan.locator('summary').click();await page.getByRole('button',{name}).or(page.getByRole('menuitem',{name})).first().click()};
  assert.match(await plan.innerText(),de?/reicht noch 5 Tage/:/lasts 5 more days/);await menu(tr('Vorrat auffüllen','Add stock'));await plan.locator('.care-stock input').fill('30');await plan.locator('.care-stock button[type=submit]').click();
  await page.waitForFunction(()=>window.careCalls.some(x=>x.action==='restock'&&x.amount===30));await menu(tr('Verlauf','History'));await plan.locator('.care-log small').first().waitFor();assert.match(await plan.locator('.care-log').innerText(),/07:30 · .* · Alex/);
  // Editor: errors in plain words, weekday choice, a hint when somebody has no phone.
  await page.locator('.page-more-menu summary,[data-care-add]').first().isVisible();await page.evaluate(()=>window.panel.shadowRoot.querySelector('[data-care-add]').click());
  const edit=page.locator('.care-editor');await edit.waitFor();await edit.getByRole('button',{name:tr('Speichern','Save'),exact:true}).click();assert.match(await edit.locator('.error').innerText(),de?/Namen eintragen/:/enter a name/);
  await edit.locator('[data-care=name]').fill(tr('Eisen','Iron'));await edit.locator('[data-care=kind]').selectOption('weekdays');assert.equal(await edit.locator('.care-part [data-care-chip]').count()>=7,true);
  await edit.locator('[data-care-chip="0"]').click();await edit.locator('[data-care-chip="3"]').click();await edit.locator('[data-care-chip=g]').click();assert.match(await edit.locator('.care-note').innerText(),/Ruth/);
  await edit.locator('[data-care-add-time]').click();assert.equal(await edit.locator('[data-care-time]').count(),2);
  for(const width of [320,390,1280]){await page.setViewportSize({width,height:844});await noOverflow(page)}
  assert.equal(await edit.locator('.error').count(),0,'a corrected mistake is no longer shown');await page.setViewportSize({width:430,height:1700});await page.evaluate(()=>scrollTo(0,0));await shoot(page,lang+'-medicine-editor');await page.setViewportSize({width:1280,height:844});
  await edit.getByRole('button',{name:tr('Speichern','Save'),exact:true}).click();await edit.waitFor({state:'detached'});
  const saved=(await calls()).at(-1);assert.deepEqual([saved.action,saved.medicine.kind,saved.medicine.weekdays,saved.medicine.times,saved.medicine.carers,saved.medicine.person],['save','weekdays',[0,3],['08:00','20:00'],['g'],'p']);
  // Switched off, the page disappears again.
  await page.evaluate(()=>{const p=window.panel;p.data.preferences.medicine_enabled=false;p.render()});assert.equal(await view.count(),0);assert.equal(await page.evaluate(()=>window.panel.tab),'dashboard');
  assert.deepEqual(errors,[]);
 }finally{await page.close()}
});

const cycleExample=JSON.parse(await readFile(new URL('./fixtures/cycle-example.json',import.meta.url),'utf8'));
// The medicines household with answers for the two personal areas.
async function personalHousehold(page,lang,{cycle={},lists=[],prefs={}}={}){
 await careHousehold(page,lang);
 await page.evaluate(({cycle,lists,prefs,de})=>{
  const p=window.panel;Object.assign(p.data.preferences,{cycle_enabled:true,todos_enabled:true,...prefs});p.data.shopping=[{id:'s1',name:de?'Bananen':'Bananas',quantity:'1',category:'produce',done:false,list_id:''},{id:'s2',name:de?'Haferflocken':'Oats',quantity:'1',category:'pantry',done:false,list_id:''}];
  const st=window.personal={calls:[],cycle:{person:'p',people:['m','g'],phones:['p'],today:'2026-12-06',shared:[],diary:null,...cycle},lists},was=p.request.bind(p);
  p.request=async(kind,x)=>{
   if(kind!=='cycle'&&kind!=='todos')return was(kind,x);st.calls.push(structuredClone({kind,...x}));const a=x.action;
   if(kind==='cycle'){const d=st.cycle.diary;
    if(a==='start')st.cycle.diary=st.example;if(a==='day'&&d){if(Object.keys(x.entry).length)d.days[x.date]=x.entry;else delete d.days[x.date]}if(a==='import'&&d)d.days={...x.days,...d.days};if(a==='erase'&&d)for(const [day,e] of Object.entries(d.days))if(!x.before||day<x.before){for(const k of x.kinds)delete e[k];if(!Object.keys(e).length)delete d.days[day]}if(a==='shares'&&d)d.shares=x.shares;if(a==='settings'&&d)d.settings={...d.settings,...x.settings};
    if(a==='pin'){st.pin=x.pin;d.pin=!!x.pin;return structuredClone({...st.cycle,...(x.pin?{key:'k'}:{})})}
    if(a==='unlock'){if(x.pin!==st.pin)throw {message:'Die PIN stimmt nicht.'};return structuredClone({...st.cycle,key:'k'})}
    if(st.pin&&(x.key!=='k'||a==='lock')){const {diary,...rest}=st.cycle;return structuredClone({...rest,locked:true,reset_at:''})}
    if(a==='delete')st.cycle.diary=null;return structuredClone(st.cycle)}
   const list=st.lists.find(l=>l.id===x.list);
   if(a==='list_save'){const old=st.lists.find(l=>l.id===x.id);if(old)Object.assign(old,x.list);else st.lists.push({id:'n'+st.lists.length,mine:true,owner_name:'Alex',shared:[],shared_names:[],items:[],workdays:false,...x.list})}
   if(a==='item_save'){const old=list.items.find(i=>i.id===x.id);if(old)Object.assign(old,x.item);else list.items.push({id:'i'+list.items.length+st.calls.length,note:'',due:'',time:'',repeat:'',star:false,remind:false,done:'',by:'',...x.item})}
   if(a==='item_done')Object.assign(list.items.find(i=>i.id===x.id),{done:x.on?'2026-12-06T08:30:00+01:00':'',by:'Alex'});if(a==='item_delete')list.items=list.items.filter(i=>i.id!==x.id);if(a==='clear_done')list.items=list.items.filter(i=>!i.done);
   if(a==='item_order')list.items.sort((m,n)=>x.order.indexOf(m.id)-x.order.indexOf(n.id));
   return structuredClone({lists:st.lists,person:'p',people:['m','g'],phones:['p'],...(a==='list_save'?{id:x.id||st.lists.at(-1).id}:{})})};
  p.render()},{cycle,lists,prefs,de:lang==='de'});
 await page.evaluate(example=>{window.personal.example=example},cycleExample);
}
const connectedExample=JSON.parse(await readFile(new URL('./fixtures/connected-example.json',import.meta.url),'utf8'));
// The medicines household with two connected homes. The answers come from the real rules, see tests/connected_example.py.
async function connectedHousehold(page,lang,{empty=false,change='',role='admin'}={}){
 const people=['Alex','Kim','Mila'].map((name,i)=>({...fixture.people[0],id:'pkm'[i],name}));
 await careHousehold(page,lang,{role,data:role==='child'?{}:{people}});
 await page.evaluate(async({example,empty,change,de,role})=>{
  const p=window.panel,st=window.far={calls:[],files:{},...structuredClone(example)};p.token='settings';for(const d of [p.data,window.careData]){Object.assign(d.preferences,{connected_enabled:true,messages_enabled:true,shopping_enabled:true});d.access.actions=['toggle','reminder_done','shopping_add_many'];if(role==='child')d.access.child_messages=true}
  if(empty)Object.assign(st.connected,{links:[]});if(change)(0,eval)('('+change+')')(st);
  const photo=()=>{const c=document.createElement('canvas');c.width=900;c.height=600;const g=c.getContext('2d');g.fillStyle='#e9d8bd';g.fillRect(0,0,900,600);g.fillStyle='#8a5a33';g.fillRect(0,430,900,170);for(let i=0;i<9;i++){const x=130+(i%5)*160,y=300+(i>4?95:0);g.fillStyle='#c98b4b';g.beginPath();g.arc(x,y,58,0,7);g.fill();g.fillStyle='#fff6e6';g.beginPath();g.arc(x-12,y-14,26,0,7);g.fill()}return c.toDataURL('image/jpeg',.9).split(',')[1]};
  const sound=()=>{const n=8000,b=new DataView(new ArrayBuffer(44+n));[...'RIFF'].forEach((c,i)=>b.setUint8(i,c.charCodeAt(0)));b.setUint32(4,36+n,true);[...'WAVEfmt '].forEach((c,i)=>b.setUint8(8+i,c.charCodeAt(0)));b.setUint32(16,16,true);b.setUint16(20,1,true);b.setUint16(22,1,true);b.setUint32(24,8000,true);b.setUint32(28,8000,true);b.setUint16(32,1,true);b.setUint16(34,8,true);[...'data'].forEach((c,i)=>b.setUint8(36+i,c.charCodeAt(0)));b.setUint32(40,n,true);for(let i=0;i<n;i++)b.setUint8(44+i,128);return btoa(String.fromCharCode(...new Uint8Array(b.buffer)))};
  st.file=row=>st.files[row.media.id]||(row.media.kind==='photo'?{mime:'image/jpeg',data:photo()}:{mime:'audio/wav',data:sound()});
  const was=p.request.bind(p),clone=x=>structuredClone(x);
  p.request=async(kind,x)=>{
   if(kind!=='connected'&&kind!=='messages')return was(kind,x);const {token,...payload}=x;st.calls.push(clone({kind,...payload}));if(st.fail){const message=st.fail;st.fail='';throw {message}}const a=x.action;
   if(kind==='connected'){const link=st.connected.links.find(l=>l.id===x.link),list=link?.lists.find(l=>l.id===x.id),item=list?.items.find(i=>i.id===(x.item_id||x.item));
    if(a==='list_done')item.done=x.on;if(a==='list_remove')list.items=list.items.filter(i=>i!==item);if(a==='list_clear')list.items=list.items.filter(i=>!i.done);
    if(a==='list_item'){if(item)Object.assign(item,{who:'',due:'',...x.item});else list.items.push({id:'n'+st.calls.length,who:'',due:'',done:false,by:'Alex',...x.item})}
    if(a==='list_save'){if(list)list.name=x.name;else link.lists.push({id:'l'+st.calls.length,name:x.name,kind:x.kind,people:['p'],to:x.to,items:[]})}if(a==='list_delete')link.lists=link.lists.filter(l=>l!==list);
    if(a==='stay_swap_answer')link.stays[0].swaps=[];if(a==='answer')for(const l of st.connected.links)for(const c of l.calls)Object.assign(c,{coming:'Alex',kind:x.kind});if(a==='nudge')for(const i of link.inbox)if(i.id===x.id)i.nudged=new Date().toISOString();
    if(a==='invite')st.connected.invite={id:'i',text:'AH1.aHR0cHM6Ly9iZXJnLmV4YW1wbGU',code:'K7QM-2XTR-9FWD',until:'2026-12-06T08:45:00+01:00',qr:'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='};
    if(a==='share_save')link.shares.push({id:'s'+st.calls.length,name:'Alex',person:'p',review:false,paused:'',...x.share});return clone(st.connected)}
   const room=st.messages.rooms.find(r=>r.id===x.room),open=st.open[x.room],row=open?.rows.find(r=>r.id===x.id);
   if(a==='media')return clone({...st.messages,media:st.file(row)});
   if(a==='send'){const id='m'+st.calls.length,m=x.media&&{id:'f'+id,kind:x.media.kind,w:1600,h:1067,secs:Math.round(x.media.secs||0),have:true};if(m)st.files[m.id]={mime:x.media.mime||'image/jpeg',data:x.media.data};const q=open.rows.find(r=>r.id===x.reply);
    open.rows.push({id,at:new Date().toISOString(),sent:'',mine:true,name:'Alex',text:x.text||'',media:m||null,gone:false,reply:q?{id:q.id,name:q.name,text:q.text,media:'',gone:false}:null,re:[],state:'',read:[]});room.last={at:new Date().toISOString(),text:x.text||'',media:m?.kind||'',gone:false,mine:true,name:'Alex'}}
   if(a==='react')row.re=x.emoji?[{emoji:x.emoji,mine:true,name:'Alex'}]:[];if(a==='delete')Object.assign(row,{gone:true,text:'',media:null});if(a==='again')row.state='wait';if(a==='seen')room.unread=0;if(a==='circle_answer')Object.assign(room,{asked:false});
   if(a==='start'){const id='new';st.messages.rooms.unshift({id,kind:x.far?.length&&(x.far.length>1||x.people.length)?'circle':'group',title:x.name||'Kim',names:[],people:['p'],home:'',link:'',unread:0,muted:false,closed:false,keep:90,last:null,asked:false,keeper:true,circle:[]});st.open[id]={id,rows:[],more:false};return clone({...st.messages,room:id,open:st.open[id]})}
   return clone({...st.messages,...(open?{open}:{}),...(a==='search'?{found:[{room:'home',id:'x',at:'2026-12-05T10:00:00+01:00',name:'Kim',text:de?'Der Kuchen ist bestellt.':'The cake is ordered.'}]}:{})})};
  p.render()},{example:connectedExample[lang],empty,change:change?String(change):'',de:lang==='de',role});
}
const farPage=(name,run,size={width:390,height:844})=>{for(const lang of ['de','en'])test(lang+' '+name,async()=>{
 const page=await browser.newPage({viewport:size,hasTouch:true,isMobile:size.width<600}),errors=[],de=lang==='de',tr=(a,b)=>de?a:b;page.on('pageerror',e=>errors.push(e.message));
 try{await page.clock.install({time:new Date('2026-12-06T08:30:00+01:00')});await run(page,lang,tr,action=>page.evaluate(a=>window.far.calls.filter(x=>x.action===a).at(-1),action));assert.deepEqual(errors,[])}finally{await page.close()}
})};
const pick=async(page,row,name)=>{await row.locator('summary').first().click();await page.getByRole('button',{name,exact:true}).or(page.getByRole('menuitem',{name,exact:true})).first().click()};
farPage('connected households: overview, medicines and shared list',async(page,lang,tr,last)=>{
 await connectedHousehold(page,lang);await route(page,'connected');const view=page.locator('.connected-view'),care=view.locator('.link-care');await care.waitFor();
 for(const width of [320,1280,390]){await page.setViewportSize({width,height:844});await noOverflow(page)}
 await page.setViewportSize({width:430,height:1500});await shoot(page,lang+'-connected');await page.setViewportSize({width:390,height:844});
 assert.match(await care.innerText(),lang==='de'?/Noch offen[\s\S]*Genommen 08:06[\s\S]*Steht noch an/:/Still open[\s\S]*Taken 08:06[\s\S]*Still to come/);assert.match(await care.innerText(),/3 (Tage|more days)/);
 await care.getByRole('button',{name:tr('Freundlich erinnern','Send a friendly reminder')}).click();await care.getByRole('button',{name:tr('Erinnerung gesendet','Reminder sent')}).waitFor();assert.equal((await last('nudge')).action,'nudge');
 await care.locator('summary').click();await care.locator('.care-more select').selectOption('120');assert.equal((await last('tell')).tell.open,120);
 const list=view.locator('.link-list');await list.locator('[data-list-item]').fill('Milch');await list.locator('[data-list-item]').press('Enter');await list.getByText('Milch').waitFor();assert.deepEqual((await last('list_item')).item,{text:'Milch'});assert.equal(await page.evaluate(()=>window.panel.shadowRoot.activeElement?.dataset.listItem!==undefined),true,'the next entry can be typed right away');
 await list.getByRole('checkbox',{name:'Milch'}).click();await list.locator('.is-done').waitFor();assert.equal((await last('list_done')).on,true);
 await pick(page,list.locator('.todo-head'),tr('Offenes auf unsere Einkaufsliste','Open items to our shopping list'));await page.waitForFunction(()=>window.careCalls.some(x=>x.action==='shopping_add_many'));assert.deepEqual((await page.evaluate(()=>window.careCalls.find(x=>x.action==='shopping_add_many'))).items.map(x=>x.name),lang==='de'?['Sahne','Kerzen']:['Cream','Candles']);
 await view.getByRole('button',{name:tr('+ Liste','+ List')}).click();const form=view.locator('.link-form');await form.locator('[data-link-field=name]').fill(tr('Urlaub','Holiday'));await form.getByRole('button',{name:tr('Aufgaben','Tasks')}).click();await noOverflow(page);await form.getByRole('button',{name:tr('Liste anlegen','Create list')}).click();await form.waitFor({state:'detached'});const made=await last('list_save');assert.deepEqual([made.kind,made.name,made.to.length],['tasks',tr('Urlaub','Holiday'),1]);
 // A mistake is told in the form and nothing typed is lost.
 await view.getByRole('button',{name:tr('+ Etwas teilen','+ Share something')}).click();await form.waitFor();await noOverflow(page);await page.evaluate(()=>{window.far.fail='Bitte mindestens ein Medikament auswählen.'});await form.getByRole('button',{name:tr('Teilen','Share'),exact:true}).click();await form.locator('.error').waitFor();if(lang==='en')assert.doesNotMatch(await form.locator('.error').innerText(),/Bitte/);
 await form.getByRole('button',{name:tr('Teilen','Share'),exact:true}).click();await form.waitFor({state:'detached'});const shared=await last('share_save');assert.deepEqual([shared.share.kind,shared.share.person,shared.share.options.names],['care','p',true]);
});
farPage('connected households: care plan, swap and desktop',async(page,lang,tr,last)=>{
 await connectedHousehold(page,lang);await route(page,'connected');const view=page.locator('.connected-view');await view.locator('.todo-lists button').nth(1).click();const plan=view.locator('.stay-card');await plan.waitFor();for(const width of [320,390]){await page.setViewportSize({width,height:844});await noOverflow(page)}await page.setViewportSize({width:430,height:1250});await shoot(page,lang+'-connected-family');await page.setViewportSize({width:1280,height:1000});await noOverflow(page);await shoot(page,lang+'-connected-desktop');
 assert.equal(await plan.locator('.stay-day').count(),28);assert.equal(await plan.locator('.stay-day[data-us=true]').count(),14);await plan.getByRole('button',{name:tr('Einverstanden','Agree')}).click();await page.waitForFunction(()=>window.far.calls.some(x=>x.action==='stay_swap_answer'&&x.answer==='yes'));
 await view.getByRole('button',{name:tr('+ Betreuungsplan','+ Care plan')}).click();const form=view.locator('.link-form');await form.locator('[data-link-chip=visit]').click();assert.equal(await form.locator('.stay-day[data-us=true]').count(),2);await form.locator('.stay-day').nth(2).click();await form.locator('[data-link-field=child]').fill('Mila');await form.getByRole('button',{name:tr('Vorschlag senden','Send proposal')}).click();await form.waitFor({state:'detached'});assert.equal((await last('stay_save')).plan.pattern,'gghghhgggggggg');
},{width:1280,height:900});
farPage('connected households: first connection and invitation',async(page,lang,tr,last)=>{
 await connectedHousehold(page,lang,{empty:true});await route(page,'connected');const view=page.locator('.connected-view');await view.locator('.link-facts').waitFor();await noOverflow(page);
 // On a phone the two ways in sit side by side, and the text says who has to be reachable.
 const row=async(...names)=>{const b=await Promise.all(names.map(name=>view.getByRole('button',{name,exact:true}).boundingBox()));assert.ok(b.every(x=>x.height===44&&Math.abs(x.y-b[0].y)<1),names.join(' | '));assert.ok(b[1].x>b[0].x)};
 await row(tr('Einladen','Invite'),tr('Einladung annehmen','Accept invitation'));assert.match(await view.locator('.link-facts').innerText(),lang==='de'?/Nur wer einlädt, muss von außen erreichbar sein/:/Only the household that invites/);await shoot(page,lang+'-connected-start');
 await view.getByRole('button',{name:tr('Einladen','Invite'),exact:true}).click();await row(tr('Abbrechen','Cancel'),tr('Einladung erstellen','Create invitation'));await view.locator('.link-form').getByRole('button',{name:tr('Einladung erstellen','Create invitation')}).click();await view.locator('.link-invite').waitFor();assert.deepEqual([(await last('invite')).url,(await last('invite')).private],['https://berg.example',false]);await noOverflow(page);
 // Withdrawing sits at the top beside the title, away from copying.
 const back=view.getByRole('button',{name:tr('Einladung zurückziehen','Withdraw invitation')});assert.ok((await back.boundingBox()).y<(await view.locator('.link-invite img').boundingBox()).y);assert.equal(await view.locator('.link-invite .danger').count(),0);
 // Before the first connection counts, both homes compare a number.
 await page.evaluate(lang=>{const c=window.far.connected;c.invite=null;c.links=[{id:'x',name:'Tal',own_name:'',peer_name:'Tal',state:'pending',me_ok:false,peer_ok:false,online:true,number:'271 828',peers:[],members:[],shares:[],about:[],inbox:[],log:[],stays:[],lists:[],calls:[],joined:false,since:'',last:''}];window.panel.constructor.connectedNews(window.panel)},lang);
 await view.locator('.link-check').waitFor();assert.match(await view.locator('.link-check').innerText(),/271 828/);await row(tr('Zahl ist anders','Number differs'),tr('Zahl stimmt','Number matches'));await view.getByRole('button',{name:tr('Zahl stimmt','Number matches')}).click();assert.equal((await last('confirm')).yes,true);
});
farPage('connected households: without an address from outside being invited comes first',async(page,lang,tr)=>{
 await connectedHousehold(page,lang,{empty:true,change:st=>{st.connected.self={...st.connected.self,url:'',kind:''}}});await route(page,'connected');const view=page.locator('.connected-view');await view.locator('.care-note').waitFor();
 assert.match(await view.locator('.care-note').innerText(),lang==='de'?/lädt euch der andere Haushalt ein/:/let the other household invite you/);assert.equal(await view.locator('.care-footer .active').innerText(),tr('Einladung annehmen','Accept invitation'));
});
farPage('connected households: the invitation can be scanned in the app',async(page,lang,tr,last)=>{
 await connectedHousehold(page,lang,{empty:true});await route(page,'connected');const view=page.locator('.connected-view'),join=view.getByRole('button',{name:tr('Einladung annehmen','Accept invitation')}),go=view.locator('[data-link-scan]');
 // Without a scanner there is a hint instead of a button that does nothing.
 await page.evaluate(()=>{delete window.BarcodeDetector;Object.defineProperty(window,'BarcodeDetector',{value:undefined,configurable:true})});await join.click();await view.locator('.link-form').waitFor();assert.equal(await go.count(),0);assert.match(await view.innerText(),/Home-Assistant-App|Home Assistant app/);await view.getByRole('button',{name:tr('Abbrechen','Cancel')}).click();
 await page.evaluate(()=>{window.bus=[];window.other=[];window.externalBus=m=>{window.other.push(m)};window.panel._hass.auth={external:{config:{hasBarCodeScanner:1},fireMessage:m=>window.bus.push(m)}}});
 await join.click();await go.waitFor();assert.equal(await page.evaluate(()=>window.bus.length),0,'nothing starts by itself');await noOverflow(page);await shoot(page,lang+'-connected-join');
 const sent=type=>page.evaluate(type=>window.bus.filter(x=>x.type===type).length,type),answer=(command,payload)=>page.evaluate(m=>window.externalBus(m),{id:7,type:'command',command,payload}),text=view.locator('textarea');
 // Closing the scanner changes nothing, and the text field is still there.
 await go.click();assert.equal(await sent('bar_code/scan'),1);await answer('bar_code/aborted',{reason:'canceled'});await page.waitForFunction(()=>!window.panel.shadowRoot.querySelector('[data-link-scan]').disabled);assert.equal(await text.inputValue(),'');
 // Another code is refused in the scanner. Messages about something else reach Home Assistant.
 await go.click();await answer('bar_code/scan_result',{rawValue:'https://example.com',format:'qr_code'});assert.equal(await sent('bar_code/notify'),1);assert.equal(await text.inputValue(),'');await page.evaluate(()=>window.externalBus({type:'result',id:3}));assert.equal(await page.evaluate(()=>window.other.length),1);
 await answer('bar_code/scan_result',{rawValue:'AH1.aHR0cHM6Ly9iZXJnLmV4YW1wbGU',format:'qr_code'});await page.waitForFunction(()=>window.panel.shadowRoot.querySelector('.link-form textarea')?.value.startsWith('AH1.'));assert.equal(await sent('bar_code/close'),2);
 await page.evaluate(()=>window.externalBus({type:'command',id:9,command:'bar_code/scan_result',payload:{}}));assert.equal(await page.evaluate(()=>window.other.length),2,'the listener is gone');
 assert.equal(await last('join'),undefined,'connecting stays a step of its own');await view.getByRole('button',{name:tr('Verbinden','Connect'),exact:true}).click();await page.waitForFunction(()=>window.far.calls.some(x=>x.action==='join'));assert.equal((await last('join')).invite,'AH1.aHR0cHM6Ly9iZXJnLmV4YW1wbGU');
});
farPage('connected households: the invitation can be scanned with the camera of the browser',async(page,lang,tr)=>{
 await connectedHousehold(page,lang,{empty:true});
 await page.evaluate(()=>{window.seen='';window.tracks=[];Object.defineProperty(window,'BarcodeDetector',{configurable:true,value:class{async detect(){return window.seen?[{rawValue:window.seen}]:[]}}});Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{getUserMedia:async()=>{if(window.denied)throw Error('denied');const c=document.createElement('canvas');c.width=c.height=64;c.getContext('2d').fillRect(0,0,64,64);const s=c.captureStream(5);window.tracks.push(...s.getTracks());return s}}})});
 // Safari does not recognise codes itself and plays a still canvas only late. There the picture is taken as running.
 if(process.env.ALLTAGSHUB_BROWSER==='webkit')await page.evaluate(()=>{HTMLMediaElement.prototype.play=async()=>{}});
 // The camera starts in real time, the page looks for a code in page time. So both move on until it has seen it.
 const until=async done=>{for(let i=0;i<40&&!await done();i++){await page.clock.runFor(400);await new Promise(r=>setTimeout(r,50))}};
 await route(page,'connected');const view=page.locator('.connected-view'),go=view.locator('[data-link-scan]'),live=()=>page.evaluate(()=>window.tracks.filter(x=>x.readyState==='live').length);await view.getByRole('button',{name:tr('Einladung annehmen','Accept invitation')}).click();
 await go.click();await view.locator('.qr-scan video').waitFor();await page.waitForFunction(()=>window.tracks.length===1);await noOverflow(page);await view.getByRole('button',{name:tr('Kamera aus','Stop camera')}).click();await view.locator('.qr-scan').waitFor({state:'detached'});assert.equal(await live(),0);
 await go.click();await page.waitForFunction(()=>window.tracks.length===2);await page.evaluate(()=>{window.seen='something else'});const other=/keine Einladung|not an Alltagshub/;await until(async()=>other.test(await view.locator('.qr-scan').innerText()));assert.match(await view.locator('.qr-scan').innerText(),other);
 await page.evaluate(()=>{window.seen='AH1.aHR0cHM6Ly9iZXJnLmV4YW1wbGU'});const filled=()=>page.evaluate(()=>!!window.panel.shadowRoot.querySelector('.link-form textarea')?.value.startsWith('AH1.'));await until(filled);assert.equal(await filled(),true);assert.equal(await live(),0);
 // Leaving the form switches the camera off, and a refused camera says what to do instead.
 await page.evaluate(()=>{window.seen=''});await go.click();await page.waitForFunction(()=>window.tracks.length===3);await view.getByRole('button',{name:tr('Abbrechen','Cancel')}).click();assert.equal(await live(),0);
 await page.evaluate(()=>{window.denied=true});await view.getByRole('button',{name:tr('Einladung annehmen','Accept invitation')}).click();await go.click();await page.waitForFunction(()=>/füge den Text ein|paste the text/.test(window.panel.shadowRoot.querySelector('.qr-scan')?.textContent||''));
});
for(const [tab,kind,ready,wrong] of [['connected','connected','.link-home',''],['medicine','care','.care-row',/Noch kein Medikament|No medicine yet/]])farPage(tab+' page: a short break after waking up shows no error and heals by itself',async(page,lang)=>{
 await connectedHousehold(page,lang);await page.evaluate(kind=>{const p=window.panel,was=p.request.bind(p);window.cut=false;p.platformClient.isOnline=()=>!window.cut;p.request=(k,x)=>window.cut&&['get',kind].includes(k)?Promise.reject(Object.assign(Error('Offline. Request not sent.'),{code:'offline'})):was(k,x)},kind);
 await route(page,tab);await page.locator(ready).first().waitFor();const main=page.locator('main.workspace-main'),draw=()=>page.evaluate(()=>window.panel.render());
 const wake=async()=>{await page.evaluate(()=>{window.cut=true;document.activeElement?.blur?.();window.panel.shadowRoot.activeElement?.blur();return window.panel.load(true)});await draw();await page.clock.runFor(3000)};
 await wake();assert.equal(await main.locator('.error').count(),0,'no red message');assert.equal(await page.locator(ready).first().isVisible(),true);
 await page.evaluate(()=>{window.cut=false});await page.clock.runFor(2000);assert.equal(await main.locator('.error,.offline-note').count(),0,'back without a word');
 // An hour in the pocket is not an hour of waiting.
 await wake();await page.clock.fastForward(3600000);await draw();await page.clock.runFor(1600);assert.equal(await main.locator('.error,.offline-note').count(),0,'nothing right after sleeping');await page.evaluate(()=>{window.cut=false});await page.clock.runFor(2000);
 // Only when it lasts, a calm line says that this is the last known state.
 await wake();await page.clock.runFor(12000);const note=main.locator('.offline-note,.error');await note.waitFor();assert.equal(await note.count(),1,'said once');assert.match(await note.innerText(),/letzten Stand|last known state/);assert.equal(await main.locator('.error').count(),0,'calm, not red');if(wrong)assert.doesNotMatch(await main.innerText(),wrong);
 await page.evaluate(()=>{window.cut=false});await page.clock.runFor(2000);await note.waitFor({state:'detached'});assert.equal(await page.locator(ready).first().isVisible(),true);
});
farPage('connected households: outage is unknown, a call for help is on every page',async(page,lang,tr,last)=>{
 await connectedHousehold(page,lang,{change:st=>{const l=st.connected.links[0];l.online=false;l.since='2026-12-06T07:20:00+01:00';l.last=l.since;for(const d of l.inbox[0].doses)if(d.state!=='taken')d.state='unknown';l.calls=[{id:'c',token:'t0',name:'Ruth',at:'2026-12-06T08:29:00+01:00',coming:'',kind:'',late:false}]}});await route(page,'dashboard');
 const call=page.locator('.far-call');await call.waitFor();assert.match(await call.innerText(),lang==='de'?/Ruth[\s\S]*braucht Hilfe/:/Ruth[\s\S]*needs help/);await noOverflow(page);await call.getByRole('button',{name:tr('Ich komme','I am coming')}).click();await page.waitForFunction(()=>/Alex/.test(window.panel.shadowRoot.querySelector('.far-call')?.textContent||''));assert.deepEqual(await last('answer'),{kind:'coming',action:'answer',call:'t0'});
 await route(page,'connected');const care=page.locator('.link-care');await care.waitFor();const text=await care.innerText();assert.match(text,lang==='de'?/Keine Verbindung seit 07:20[\s\S]*Unbekannt/:/No connection since 07:20[\s\S]*Unknown/);assert.doesNotMatch(text,/Noch offen|Still open/);
});
farPage('connected households: leaving shows what ends, crossed answers and an unsure state are told',async(page,lang,tr,last)=>{
 await connectedHousehold(page,lang,{change:st=>{const [ruth,robin]=st.connected.links,plan=robin.stays[0],swap=plan.swaps[0];ruth.members[0].ends={shares:[{kind:'care',name:'Alex'},{kind:'help',name:'Alex'}],plans:[],lists:['Sonntag']};
  Object.assign(robin,{online:false,since:'2026-12-06T07:20:00+01:00',last:'2026-12-06T07:20:00+01:00'});plan.waiting=true;plan.swaps=[{...swap,id:'s1',mine:false,state:'said'},{...swap,id:'s2',mine:true,state:'clash'}];robin.lists[0].stuck=true}});
 await route(page,'connected');const view=page.locator('.connected-view'),dialog=page.locator('dialog[open]'),me=view.locator('[data-link-member=p]');await me.waitFor();
 // When the other home was last heard is always there, also while everything is fine.
 assert.match(await view.locator('.link-home').innerText(),lang==='de'?/Verbunden[\s\S]*Letzter Abgleich 08:\d\d/:/Connected[\s\S]*Last sync 0?8:\d\d/);assert.equal((await view.innerText()).split(lang==='de'?'Letzter Abgleich':'Last sync').length,2,'said once');
 await me.click();await dialog.waitFor();const text=await dialog.innerText();for(const x of [tr('Diese Freigaben enden sofort','These shares end right away'),tr('Medikamente · Alex','Medicines · Alex'),tr('Hilferuf · Alex','Call for help · Alex'),'Sonntag'])assert.ok(text.includes(x),x);await noOverflow(page);
 await dialog.locator('[data-dialog-cancel]').click();await dialog.waitFor({state:'detached'});assert.equal(await me.isChecked(),true,'still taking part');assert.equal(await last('member'),undefined);
 await me.click();await dialog.waitFor();await dialog.locator('[data-dialog-confirm]').click();await page.waitForFunction(()=>window.far.calls.some(x=>x.action==='member'));const sent=await last('member');assert.deepEqual([sent.person,sent.on,sent.confirmation],['p',false,'LEAVE_HOUSEHOLD']);
 await view.locator('.todo-lists button').nth(1).click();const plan=view.locator('.stay-card');await plan.waitFor();for(const width of [320,1280,390]){await page.setViewportSize({width,height:844});await noOverflow(page)}
 await page.evaluate(()=>{window.panel.notice='';window.panel.render()});await plan.waitFor();await page.setViewportSize({width:430,height:1250});await shoot(page,lang+'-connected-unsure');await page.setViewportSize({width:390,height:844});
 const words=await plan.innerText();assert.match(words,lang==='de'?/noch nicht drüben angekommen[\s\S]*Ihr habt zugestimmt[\s\S]*überschnitten[\s\S]*bisherige Plan/:/has not arrived over there yet[\s\S]*You agreed[\s\S]*answers crossed[\s\S]*previous plan/);assert.equal(await plan.getByRole('button',{name:tr('Einverstanden','Agree')}).count(),0);
 await plan.getByRole('button',{name:tr('Neu vorschlagen','Suggest again')}).click();const form=view.locator('.link-form');await form.waitFor();assert.equal(await form.locator('[data-link-field=from]').inputValue(),'2026-12-24');await form.getByRole('button',{name:tr('Vorschlag senden','Send proposal')}).click();await form.waitFor({state:'detached'});assert.equal((await last('stay_swap')).again,'s2');
 await plan.getByRole('button',{name:tr('Verstanden','Got it')}).click();await page.waitForFunction(()=>window.far.calls.some(x=>x.action==='stay_seen'&&x.swap==='s2'));
 const list=view.locator('.link-list');assert.match(await list.innerText(),lang==='de'?/konnte den letzten Stand nicht übernehmen/:/could not take over the latest state/);await list.getByRole('button',{name:tr('Neu abgleichen','Sync afresh')}).click();await page.waitForFunction(()=>window.far.calls.some(x=>x.action==='list_sync'));
});
farPage('connected households: a lost connection shows by itself within a minute',async(page,lang)=>{
 await connectedHousehold(page,lang);await route(page,'connected');const care=page.locator('.link-care');await care.waitFor();assert.match(await care.innerText(),lang==='de'?/Noch offen/:/Still open/);
 // Only the time moves on: the page follows without being drawn again.
 await page.evaluate(()=>{window.kept=window.panel.shadowRoot.querySelector('.link-home');for(const l of window.far.connected.links)l.last='2026-12-06T08:31:00+01:00'});await page.clock.runFor(61000);await page.waitForFunction(()=>/8:31/.test(window.kept.textContent)&&window.kept.isConnected);
 await page.evaluate(()=>{const l=window.far.connected.links[0];l.online=false;l.since=l.last;for(const d of l.inbox[0].doses)if(d.state!=='taken')d.state=d.state==='open'?'last':'unknown'});await page.clock.runFor(61000);await page.waitForFunction(()=>/Zuletzt offen|Last seen open/.test(window.panel.shadowRoot.querySelector('.link-care').textContent));assert.doesNotMatch(await care.innerText(),/Noch offen|Still open/);
});
// The whole area in the other seven languages: nothing stays English and nothing runs out of a small phone.
for(const target of ['fr','nl','pl','da','es','it','sv'])test(target+' connected households: every text is translated and fits a small phone',async()=>{
 const page=await browser.newPage({viewport:{width:320,height:844},hasTouch:true,isMobile:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 try{
  await page.clock.install({time:new Date('2026-12-06T08:30:00+01:00')});await connectedHousehold(page,'en',{change:st=>{const [ruth,robin]=st.connected.links,plan=robin.stays[0],swap=plan.swaps[0];ruth.members[0].ends={shares:[{kind:'care',name:'Alex'},{kind:'help',name:'Alex'},{kind:'calendar',name:''}],plans:[],lists:['Sonntag']};
   Object.assign(robin,{online:false,since:'2026-12-06T07:20:00+01:00',last:'2026-12-06T07:20:00+01:00'});plan.waiting=true;plan.swaps=[swap,{...swap,id:'s1',mine:false,state:'said'},{...swap,id:'s2',mine:true,state:'clash'},{...swap,id:'s3',mine:true,state:'no'}];robin.lists[0].stuck=true}});
  await page.evaluate(async target=>{window.panel.hass={...window.panel.hass,locale:{language:target}};const i=await import('/i18n.js'),raw=(await import('/i18n-'+target+'.js')).default;i.attachTranslator(window.panel.shadowRoot,await i.loadDictionary(target));
   // A visible text that is still a known English phrase was missed, unless the word is the same in this language.
   window.english=()=>{const root=window.panel.shadowRoot,scope=root.querySelector('dialog[open]')||root.querySelector('main'),out=[],w=document.createTreeWalker(scope,NodeFilter.SHOW_TEXT);
    for(let n=w.nextNode();n;n=w.nextNode()){const v=n.nodeValue.trim(),e=n.parentElement;if(!v||!e||e.closest('[data-no-i18n],style,script,textarea')||!e.getClientRects().length)continue;
     if(raw.strings[v]!==undefined&&raw.strings[v]!==v||(target==='nl'?/(?<!\p{L})(the|your|you|and|this|with|has|have|are|not|yet|to|for|who|what)(?!\p{L})/iu:target==='pl'?/(?<!\p{L})(the|your|you|and|this|with|has|have|is|are|not|yet|of|for|who|what)(?!\p{L})/iu:/(?<!\p{L})(the|your|you|and|this|with|has|have|is|are|not|yet|to|of|for|who|what)(?!\p{L})/iu).test(v)&&!Object.values(raw.strings).some(x=>x.includes(v)))out.push(v)}return [...new Set(out)]}},target);
  await route(page,'connected');const view=page.locator('.connected-view');await view.locator('[data-link-member=p]').waitFor();
  const check=async where=>{await page.waitForTimeout(60);assert.deepEqual(await page.evaluate(()=>window.english()),[],where);await noOverflow(page)};
  await check('overview');
  await view.getByRole('button',{name:/^\+ /}).first().click();await view.locator('.link-form').waitFor();await check('share');await view.locator('.link-form .care-footer button').first().click();await view.locator('.link-form').waitFor({state:'detached'});
  await view.locator('[data-link-member=p]').click();await page.locator('dialog[open]').waitFor();await check('leaving');await page.locator('dialog[open] [data-dialog-cancel]').click();await page.locator('dialog[open]').waitFor({state:'detached'});
  await view.locator('.todo-lists button').nth(1).click();await view.locator('.stay-card').waitFor();await check('care plan');
  // The way in, with both ways of scanning.
  await page.evaluate(()=>{window.kept=window.far.connected;window.far.connected={...structuredClone(window.kept),links:[],self:{...window.kept.self,url:'',kind:''}};window.panel.constructor.connectedNews(window.panel)});await view.locator('.link-facts').waitFor();await check('start');
  const buttons=view.locator('.care-empty .care-footer button');await buttons.nth(1).click();await view.locator('.link-form').waitFor();await check('accept');await view.locator('.link-form .care-footer button').first().click();await buttons.first().click();await view.locator('.link-form').waitFor();await check('invite');await view.locator('.link-form .care-footer button').last().click();await view.locator('.link-invite').waitFor();await check('invitation');
  await page.evaluate(()=>{window.far.connected={...window.kept,invite:null};window.panel.constructor.connectedNews(window.panel)});await view.locator('.todo-lists').waitFor();
  await route(page,'messages');await page.locator('main .chat-side').waitFor();await check('messages');await page.locator('main .chat-entry').first().click();await page.locator('main .chat-room').waitFor();await check('conversation');assert.deepEqual(errors,[]);
 }finally{await page.close()}
});
farPage('messages: conversation, photo, voice message and answer',async(page,lang,tr,last)=>{
 await connectedHousehold(page,lang);await route(page,'messages');const view=page.locator('.messages-view'),entry=view.locator('.chat-entry');await entry.first().waitFor();await noOverflow(page);assert.equal(await view.locator('.pageintro>.page-single button').count(),1);assert.equal(await view.locator('.pageintro>.page-more .row-more-list button').count(),2);await shoot(page,lang+'-messages');assert.equal(await entry.count(),4);
 await page.evaluate(()=>{const r=window.far.messages.rooms.find(x=>x.kind==='link'&&x.title.includes('Ruth'));window.panel.shadowRoot.querySelector('[data-chat-entry="'+r.id+'"]').click()});const photo=view.locator('.chat-photo');await photo.locator('img[src]').waitFor();await page.waitForFunction(()=>window.far.calls.some(x=>x.action==='seen'));
 for(const width of [320,1280,390]){await page.setViewportSize({width,height:844});await noOverflow(page)}await shoot(page,lang+'-messages-chat');await page.setViewportSize({width:1280,height:900});await shoot(page,lang+'-messages-desktop');await page.setViewportSize({width:390,height:844});
 // Nothing hides behind the navigation at the bottom.
 assert.equal(await page.evaluate(()=>{const r=window.panel.shadowRoot,a=r.querySelector('.chat-write').getBoundingClientRect(),b=r.querySelector('nav.mobile-dock,.mobile-dock,nav[data-mobile-dock]')?.getBoundingClientRect();return b?Math.max(0,Math.round(a.bottom-b.top)):0}),0);
 await photo.click();const big=page.locator('.chat-viewer');await big.waitFor();await page.keyboard.press('Escape');await big.waitFor({state:'detached'});
 // A photo becomes small in the browser and only goes out with a tap on send.
 const png=await page.evaluate(async()=>{const c=document.createElement('canvas');c.width=2400;c.height=1200;const g=c.getContext('2d');g.fillStyle='#336655';g.fillRect(0,0,2400,1200);return c.toDataURL('image/png').split(',')[1]});await view.locator('input[type=file]').setInputFiles({name:'a.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});await view.locator('.chat-attach img').waitFor();assert.equal(await last('send'),undefined);await noOverflow(page);
 await view.locator('.chat-write textarea').fill(tr('Schau mal','Look'));await view.getByRole('button',{name:tr('Senden','Send'),exact:true}).click();await page.waitForFunction(()=>window.far.calls.some(x=>x.action==='send'));const sent=await last('send');assert.deepEqual([sent.text,sent.media.kind],[tr('Schau mal','Look'),'photo']);
 assert.deepEqual(await page.evaluate(async d=>{const b=await createImageBitmap(await (await fetch('data:image/jpeg;base64,'+d)).blob());return [b.width,b.height]},sent.media.data),[1600,800]);await page.waitForFunction(()=>!window.panel.shadowRoot.querySelector('.chat-attach img'));
 // Recording: a dot, the time, throw away or keep. The microphone is off afterwards.
 // WebKit on Linux has no recorder, unlike Safari. There the button must not appear at all.
 const mic=view.getByRole('button',{name:tr('Sprachnachricht aufnehmen','Record a voice message')});const records=await page.evaluate(()=>['audio/mp4','audio/webm','audio/ogg;codecs=opus'].some(x=>window.MediaRecorder?.isTypeSupported(x)===true));
 if(process.env.ALLTAGSHUB_BROWSER!=='webkit')assert.equal(records,true);assert.equal(await mic.count(),records?1:0);
 if(records){
 await page.evaluate(()=>{const ctx=new AudioContext();navigator.mediaDevices.getUserMedia=async()=>{const o=ctx.createOscillator(),d=ctx.createMediaStreamDestination();o.connect(d);o.start();window.micStream=d.stream;return d.stream}});
 await mic.click();await view.locator('.chat-rec-time').waitFor();await noOverflow(page);await view.getByRole('button',{name:tr('Verwerfen','Discard')}).click();await mic.waitFor();await page.waitForFunction(()=>window.micStream.getTracks().every(x=>x.readyState==='ended'));
 await mic.click();await view.locator('.chat-rec-time').waitFor();await page.waitForTimeout(1200);await view.getByRole('button',{name:tr('Fertig','Done')}).click();await view.locator('.chat-attach .chat-voice').waitFor();await view.getByRole('button',{name:tr('Senden','Send'),exact:true}).click();await page.waitForFunction(()=>window.far.calls.filter(x=>x.action==='send').length===2);const voice=await last('send');assert.equal(voice.media.kind,'voice');assert.ok(voice.media.secs>=1&&voice.media.secs<20&&voice.media.data.length>200,JSON.stringify(voice.media).slice(0,120));assert.match(voice.media.mime,/^audio\/(mp4|webm|ogg)$/);assert.equal(voice.media.url,undefined);
 }
 // React, answer, and send again what did not arrive.
 await view.locator('.chat-bubble').nth(1).click();await view.locator('.chat-emoji button').first().click();await page.waitForFunction(()=>window.far.calls.some(x=>x.action==='react'));
 await page.evaluate(()=>{const r=window.far.open[window.far.calls.findLast(x=>x.action==='send').room];r.rows.at(-1).state='failed';window.panel.constructor.connectedNews;return 0});await view.locator('.chat-bubble').nth(1).click();await view.locator('.chat-emoji button').nth(1).click();const again=view.getByRole('button',{name:tr('Noch einmal senden','Send again')});await again.click();assert.equal((await last('again')).action,'again');
});
farPage('messages: group across homes, invitation, search and settings',async(page,lang,tr,last)=>{
 await connectedHousehold(page,lang);await route(page,'messages');const view=page.locator('.messages-view');await view.locator('.chat-entry').first().waitFor();
 await view.getByRole('button',{name:tr('+ Gespräch','+ Conversation')}).click();const form=view.locator('.care-editor');await form.waitFor();for(const name of ['Kim','Ruth','Robin'])await form.getByRole('button',{name,exact:true}).click();await form.locator('input').fill(tr('Ostern','Easter'));assert.match(await form.innerText(),lang==='de'?/zuerst gefragt/:/asked first/);for(const width of [320,390]){await page.setViewportSize({width,height:844});await noOverflow(page)}await form.getByRole('button',{name:tr('Gespräch öffnen','Open conversation')}).click();await view.locator('.chat-room').waitFor();const made=await last('start');assert.deepEqual([made.people,made.far.length,made.name],[['k'],2,tr('Ostern','Easter')]);
 await view.locator('.chat-back').click();await view.locator('.chat-entry').filter({hasText:tr('Heiligabend','Christmas Eve')}).click();await pick(page,view.locator('.chat-head'),tr('Wer ist dabei?','Who takes part?'));await form.waitFor();assert.match(await form.innerText(),lang==='de'?/Robin[\s\S]*Noch keine Antwort/:/Robin[\s\S]*No answer yet/);await noOverflow(page);await shoot(page,lang+'-messages-group');await form.getByRole('button',{name:tr('Aus der Gruppe nehmen: Robin','Remove from the group: Robin')}).click();await form.getByRole('button',{name:'Mila'}).click();await form.getByRole('button',{name:tr('Speichern','Save')}).click();await form.waitFor({state:'detached'});const edit=await last('circle_edit');assert.deepEqual([edit.remove.length,edit.people,edit.far],[1,['m'],[]]);
 // Somebody who is asked sees the names first and decides.
 await page.evaluate(()=>{const r=window.far.messages.rooms.find(x=>x.kind==='circle'&&x.circle.length);Object.assign(r,{asked:true,keeper:false,last:null})});await view.locator('.chat-back').click();await page.clock.fastForward(40000);await page.evaluate(()=>{const p=window.panel;p.tab='dashboard';p.render();p.tab='messages';p.render()});await view.locator('.chat-entry').filter({hasText:tr('Einladung in diese Gruppe','Invitation to this group')}).click();await form.waitFor();assert.equal(await view.locator('.chat-write').count(),0);await form.getByRole('button',{name:tr('Mitmachen','Take part')}).click();assert.equal((await last('circle_answer')).yes,true);await view.locator('.chat-write').waitFor();
 await view.locator('.chat-back').click();await pick(page,view.locator('.pageintro'),tr('Suchen','Search'));await form.waitFor();assert.equal(await view.locator('.pageintro .row-more[open]').count(),0,'the menu closes after a choice');await form.locator('input').fill(tr('Kuchen','cake'));await form.locator('button[type=submit]').click();await form.locator('.chat-entry').waitFor();await form.getByRole('button',{name:tr('Schließen','Close')}).click();
 await pick(page,view.locator('.pageintro'),tr('Einstellungen','Settings'));await form.locator('[data-chat-push=text]').click();await form.locator('textarea').fill('Ja\nBin da');await noOverflow(page);await form.getByRole('button',{name:tr('Speichern','Save')}).click();await form.waitFor({state:'detached'});assert.deepEqual((await last('prefs')).prefs,{push:'text',receipts:false,quick:['Ja','Bin da']});
});
farPage('messages: accessible in light and dark, simple for children',async(page,lang,tr,last)=>{
 const audit=async()=>{await page.waitForTimeout(400);assert.deepEqual(await page.evaluate(async()=>{document.title='Alltagshub';document.documentElement.lang='de';return (await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})).violations.map(v=>[v.id,v.nodes.slice(0,3).map(n=>[n.target,n.failureSummary])])}),[])};
 await connectedHousehold(page,lang);await page.addScriptTag({path:new URL('../node_modules/axe-core/axe.min.js',import.meta.url).pathname});
 for(const mode of ['light','dark']){if(mode==='dark')await page.locator('.workspace-header-theme').click();assert.equal(await page.evaluate(()=>window.panel.getAttribute('data-theme')||'light'),mode);
  await route(page,'connected');await page.locator('.link-care').waitFor();await audit();if(mode==='dark')await shoot(page,lang+'-connected-dark');
  await route(page,'messages');await page.locator('.chat-entry').first().waitFor();await audit();await page.locator('.chat-entry').nth(1).click();await page.locator('.chat-photo img[src]').waitFor();await audit();if(mode==='dark')await shoot(page,lang+'-messages-dark');await page.locator('.chat-back').click()}
});
farPage('messages: child view',async(page,lang,tr,last)=>{
 await connectedHousehold(page,lang,{role:'child'});const box=page.locator('.child-messages');await box.locator('.chat-entry').first().waitFor();await noOverflow(page);await box.scrollIntoViewIfNeeded();await shoot(page,lang+'-messages-child');
 await box.locator('.chat-entry').first().click();await box.locator('.chat-write textarea').fill(tr('Bis gleich','See you'));await box.getByRole('button',{name:tr('Senden','Send'),exact:true}).click();await page.waitForFunction(()=>window.far.calls.some(x=>x.action==='send'));assert.equal((await last('send')).text,tr('Bis gleich','See you'));await noOverflow(page);
});
farPage('display in a room: message with a photo, quick answer, help across homes',async(page,lang,tr)=>{
 const example=connectedExample[lang],ruth=lang==='de'?'Oma Ruth':'Grandma Ruth',letter=(id,x)=>({room:'l-x',id,at:'2026-12-06T07:00:00+00:00',name:'Mila',home:tr('Familie Berg','Berg family'),text:tr('Guten Morgen! Wir kommen heute um drei. Sollen wir Kuchen mitbringen?','Good morning! We will be there at three. Shall we bring cake?'),media:null,...x});assert.ok(example.waiting.length);
 const room={person:'g',name:ruth,style:'care',sleep:'22:00',winddown:0,help:true,eink:false,messages_on:true,wake_today:'07:00',wake_tomorrow:'07:00',date:'2026-12-06',call:null,medicines:[],messages:[letter('m1')],quick:[tr('Ja, gerne','Yes, please'),tr('Bitte anrufen','Please call me')],nudges:[{name:'Alex',at:'2026-12-06T07:20:00+00:00'}],shared:[tr('Familie Berg','Berg family')]};
 await page.goto(url);await careHousehold(page,lang,{data:{room_display:'g'},care:{room}});await page.evaluate(()=>{Element.prototype.requestFullscreen=async()=>{};const p=window.panel,was=p.request.bind(p),st=window.careState;window.roomCalls=[];p.request=async(kind,x)=>{if(kind==='care'){window.roomCalls.push(structuredClone(x));if(x.action==='room_reply'||x.action==='room_seen'){st.room.messages=[];return structuredClone(st.room)}if(x.action==='room_media'){const c=document.createElement('canvas');c.width=600;c.height=400;const g=c.getContext('2d');g.fillStyle='#7aa36f';g.fillRect(0,0,600,400);return {mime:'image/jpeg',data:c.toDataURL('image/jpeg').split(',')[1]}}}return was(kind,x)};p.wallRoom='g';p.wallMode=true;p.render()});
 const box=page.locator('.room-letter');await box.waitFor();for(const size of [{width:1280,height:800},{width:390,height:844},{width:1024,height:1100}]){await page.setViewportSize(size);assert.equal(await page.evaluate(()=>{const n=window.panel.shadowRoot.querySelector('.room');return n.scrollWidth<=n.clientWidth+1}),true)}
 assert.match(await page.locator('.room').innerText(),lang==='de'?/Alex erinnert dich freundlich[\s\S]*Geteilt mit: Familie Berg/:/Alex kindly reminds you[\s\S]*Shared with: Berg family/);await shoot(page,lang+'-room-message');
 const tall=await box.locator('.room-letter-actions button').evaluateAll(b=>Math.min(...b.map(x=>x.getBoundingClientRect().height)));assert.ok(tall>=60,String(tall));await box.getByRole('button',{name:tr('Ja, gerne','Yes, please')}).click();await box.waitFor({state:'detached'});assert.deepEqual(await page.evaluate(()=>window.roomCalls.find(x=>x.action==='room_reply')),{action:'room_reply',person:'g',room:'l-x',text:tr('Ja, gerne','Yes, please')});
 await page.evaluate(m=>{const p=window.panel;window.careState.room.messages=[m];p.roomState.at=0;p.render()},letter('m2',{text:'',media:{id:'f',kind:'photo',w:600,h:400,secs:0,have:true}}));await box.locator('.chat-photo img[src]').waitFor();
 await box.getByRole('button',{name:tr('Gesehen','Seen')}).click();await box.waitFor({state:'detached'});
 // Help reached the family elsewhere, even when nobody here has a phone.
 await page.evaluate(()=>{const st=window.careState;st.room.call={at:new Date(Date.now()-3000).toISOString(),sent:[],coming:'',kind:'',far:[{name:'Berg',state:'got',to:['Mila']}]};window.panel.roomState.at=0;window.panel.render()});const help=page.locator('.room-help.is-called');await help.waitFor();assert.match(await help.innerText(),/Mila/);
 await page.evaluate(()=>{const st=window.careState;Object.assign(st.room.call,{coming:'Mila',kind:'calling'});window.panel.roomState.at=0;window.panel.render()});await page.waitForFunction(de=>window.panel.shadowRoot.querySelector('.room-help')?.textContent.includes(de?'Mila ruft dich an':'Mila is calling you'),lang==='de');
 // Not delivered within 20 seconds: say so plainly.
 await page.evaluate(()=>{const st=window.careState;st.room.call={at:new Date(Date.now()-30000).toISOString(),sent:['Alex'],coming:'',kind:'',far:[{name:'Tal',state:'wait',to:[]}]};window.panel.roomState.at=0;window.panel.render()});await page.locator('.room-missed').waitFor();assert.match(await page.locator('.room-missed').innerText(),/^Tal .*112/);
},{width:1280,height:800});
farPage('call for help: doorbell and a real button from Home Assistant',async(page,lang,tr)=>{
 await careHousehold(page,lang);await page.evaluate(()=>{const p=window.panel,st=window.careState;Object.assign(p.hass.states,{'switch.doorbell':{entity_id:'switch.doorbell',attributes:{friendly_name:'Doorbell'}},'button.bed':{entity_id:'button.bed',attributes:{friendly_name:'Bed button'}},'light.hall':{entity_id:'light.hall',attributes:{friendly_name:'Hall'}}});st.alarm={run:[],buttons:{}};const was=p.request.bind(p);p.request=async(kind,x)=>{if(kind==='care'&&['alarm_save','room_list'].includes(x.action)){window.careCalls.push(structuredClone(x));if(x.alarm)st.alarm=x.alarm;return structuredClone({rooms:st.rooms,alarm:st.alarm,far:['g'],phones:st.phones})}return was(kind,x)};p.settingOpen=['wall'];p.openSettings('edit-general')});await openAreas(page);await wallPages(page.locator('[data-settings-group="wall"]'),'all');
 const box=page.locator('[data-room-alarm]');await box.waitFor();await noOverflow(page);await box.locator('[data-room=alarm-run]').selectOption('switch.doorbell');await box.getByRole('button',{name:/Doorbell/}).waitFor();
 const last=()=>page.evaluate(()=>window.careCalls.filter(x=>x.action==='alarm_save').at(-1).alarm);assert.deepEqual((await last()).run,['switch.doorbell']);
 await box.locator('[data-room-button=g] button').click();await box.getByRole('button',{name:tr('Speichern','Save'),exact:true}).click();assert.match(await box.locator('.error').innerText(),lang==='de'?/Knopf auswählen/:/choose a button/);await box.locator('[data-room=press-entities]').selectOption('button.bed');await box.locator('[data-room=press-p]').click();await noOverflow(page);await box.scrollIntoViewIfNeeded();await shoot(page,lang+'-room-alarm');await box.getByRole('button',{name:tr('Speichern','Save'),exact:true}).click();await page.waitForFunction(()=>window.careCalls.some(x=>x.alarm?.buttons?.g));assert.deepEqual((await last()).buttons,{g:{entities:['button.bed'],contacts:['p']}});
});
const petsExample=JSON.parse(await readFile(new URL('./fixtures/pets-example.json',import.meta.url),'utf8'));
// The medicines household with two pets. The records come from the real rules, see tests/pets_example.py.
async function petsHousehold(page,lang,{state='now',role='admin',prefs={},data={}}={}){
 await careHousehold(page,lang,{role,data});
 await page.evaluate(({example,state,prefs,role})=>{
  const p=window.panel,st=window.pets={calls:[],example,fed:false},child=role==='child',at=p.data.today+'T08:30+01:00';
  Object.assign(p.data.preferences,{medicine_enabled:false,pets_enabled:true,...prefs});p.data.pets=structuredClone(state?example[child?'child':state]:[]);if(child)p.data.access.actions=['toggle','pet_log','pet_log_delete'];
  const keep=d=>Object.assign(window.careData,{pets:structuredClone(d.pets),preferences:structuredClone(p.data.preferences)});keep(p.data);
  const was=p.request.bind(p);p.request=async(kind,x)=>{
   if(kind==='private'){st.calls.push(structuredClone({kind,...x}));return structuredClone(st.areas||[])}
   if(kind!=='change'||!String(x.action).startsWith('pet_'))return was(kind,x);st.calls.push(structuredClone(x));const d=structuredClone(p.data),pet=d.pets.find(y=>y.id===x.id),a=x.action;d.pets=d.pets||[];
   if(a==='pet_log'){if(x.kind==='food'&&!x.confirm&&!st.fed){st.fed=true;throw {message:'fed_recently'}}const duty=pet.today.find(y=>y.id===x.slot),entry='e'+st.calls.length;if(duty)Object.assign(duty,{entry,at,by:child?'Mila':'Alex'});pet.log?.unshift({id:entry,kind:x.kind,slot:x.slot||'',date:d.today,at,by:'Alex',note:x.note||''})}
   if(a==='pet_log_delete'){for(const y of pet.today)if(y.entry===x.entry)for(const k of ['entry','at','by'])delete y[k];if(pet.log)pet.log=pet.log.filter(y=>y.id!==x.entry)}
   if(a==='pet_add'){const {action,...rest}=x;d.pets.push({...structuredClone(example.plain[1]),...rest,id:'new',plan:[],today:[],log:[],care:[],weights:[],heats:[],foods:[],costs:[],heat:x.sex==='female'&&x.species==='dog'&&!x.neutered?{now:null,next:null,after:null,gap:null,length:null,count:0}:null,spent:{year:2026,total:0,last:0,kinds:[]}})}
   if(a==='pet_edit')Object.assign(pet,x,{version:x.version+1});if(a==='pet_delete')d.pets=d.pets.filter(y=>y!==pet);if(a==='pet_plan'){pet.plan=x.plan.map((y,i)=>({id:'p'+i,...y}));pet.today=pet.plan.map(({until,...y})=>y)}
   if(a==='pet_heat_start')d.pets=structuredClone(example.now);if(a==='pet_heat_end')d.pets=structuredClone(example.after);if(a==='pet_heat_note'){const heat=pet.heats.find(y=>y.id===x.heat_id);heat.notes=[...heat.notes.filter(y=>y.date!==x.date),{date:x.date,bleeding:x.bleeding,signs:x.signs,note:x.note}]}
   if(a==='pet_weight_add')pet.weights=[...pet.weights.filter(y=>y.date!==x.date),{date:x.date,grams:x.grams}];if(a==='pet_remind')pet.remind=x.remind;if(a==='pet_triggers')pet.triggers=x.triggers;if(a==='pet_food_shop')pet.foods.find(y=>y.id===x.food_id).listed=true;
   keep(d);return d};
  p.render()},{example:petsExample[lang],state,prefs,role});
}
const wcag=page=>page.evaluate(async()=>(await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa']}})).violations.filter(v=>!['document-title','html-has-lang'].includes(v.id)).map(v=>v.id+': '+v.nodes.slice(0,3).map(n=>JSON.stringify(n.target)+' '+n.failureSummary).join(' | ')));
// Distances in the order of the page: 12 px below the heading, 16 px between cards, on every own page.
const cardGaps=page=>page.evaluate(()=>{const view=window.panel.shadowRoot.querySelector('.care-view'),shown=box=>[...box.children].filter(e=>e.getBoundingClientRect().height>4),gaps=box=>shown(box).slice(1).map((e,i)=>Math.round(e.getBoundingClientRect().top-shown(box)[i].getBoundingClientRect().bottom));
 return {page:gaps(view),cards:[...view.querySelectorAll('.cyc-column')].flatMap(gaps)}});
const evenCards=async page=>{const x=await cardGaps(page);assert.equal(x.page[0],12,JSON.stringify(x));assert.ok([...x.page.slice(1),...x.cards].every(g=>g===16),JSON.stringify(x))};
for(const lang of ['de','en'])await test(lang+' 0.90 pets: first profile, today, food, health, costs and the card for a sitter',async()=>{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true}),errors=[],de=lang==='de',tr=(a,b)=>de?a:b;page.on('pageerror',e=>errors.push(e.message));
 const last=()=>page.evaluate(()=>window.pets.calls.at(-1)),done=action=>page.waitForFunction(a=>window.pets.calls.at(-1)?.action===a&&!window.panel.busy,action),named=(root,name)=>root.getByRole('button',{name,exact:true}),menu=async name=>{await page.locator('.page-more>summary').click();await page.locator('.page-more').getByRole('button',{name}).click()};
 const view=page.locator('.pets-view'),tab=x=>view.locator('[data-pet-tab='+x+']').click(),picture=async(name,height)=>{await page.setViewportSize({width:430,height});await page.evaluate(()=>{scrollTo(0,0);for(const x of window.panel.shadowRoot.querySelectorAll('.notice'))x.hidden=true});await shoot(page,lang+'-'+name);await page.setViewportSize({width:390,height:844})};
 try{
  await page.clock.install({time:new Date('2026-12-06T08:30:00+01:00')});await petsHousehold(page,lang,{state:''});await route(page,'pets');await view.locator('.care-empty').waitFor();
  // The first pet needs a name and nothing else. The heat area is offered for a female dog that is not neutered.
  await view.locator('.care-empty button').first().click();await named(view,tr('Speichern','Save')).click();await view.locator('.error').waitFor();assert.equal(await page.evaluate(()=>window.pets.calls.length),0);
  await view.locator('[data-pet-field=name]').fill('Luna');await named(view,tr('Hündin','Female')).click();await noOverflow(page);await named(view,tr('Speichern','Save')).click();await done('pet_add');const made=await last();assert.deepEqual([made.name,made.species,made.sex,made.neutered,made.interval_months],['Luna','dog','female',false,7]);
  await view.locator('[data-pet-tab=heat]').waitFor();
  // A household in full swing: one tap ticks a duty, food twice within three hours is asked about.
  await page.evaluate(()=>{const p=window.panel;p.data.pets=structuredClone(window.pets.example.plain);p.render()});await tab('today');const duties=view.locator('.pet-duty');assert.equal(await duties.count(),5);
  await picture('pets',1240);await duties.filter({hasText:'08:00'}).getByRole('button').click();await done('pet_log');assert.deepEqual([(await last()).kind,'date' in (await last())],['walk',true]);
  await duties.filter({hasText:'18:00'}).getByRole('button').click();const ask=page.locator('dialog[open]');await ask.waitFor();assert.match(await ask.innerText(),/Mila/);await ask.getByRole('button').last().click();await page.waitForFunction(()=>window.pets.calls.at(-1).confirm===true);
  await duties.filter({hasText:'08:00'}).getByRole('button').click();await done('pet_log_delete');
  // Fixed times: a food keeps its amount, a tablet may have a last day.
  await menu(tr('Feste Zeiten','Fixed times'));await named(view,tr('+ Uhrzeit','+ Time')).click();await noOverflow(page);await view.locator('[data-pet-field=kind5]').selectOption('medicine');await view.locator('[data-pet-field=until5]').fill('2026-12-10');await named(view,tr('Speichern','Save')).click();await done('pet_plan');
  const plan=(await last()).plan;assert.deepEqual([plan.length,plan[0].amount,plan[5].kind,plan[5].until],[6,'180 g','medicine','2026-12-10']);
  // Food, health and costs say what is coming up.
  assert.match(await view.innerText(),de?/Reicht noch: 6 Tage/:/Lasts for: 6 days/);await tab('health');assert.match(await view.innerText(),de?/Überfällig seit/:/Overdue since/);assert.equal(await view.locator('.fuel-chart svg').count(),1);await picture('pets-health',1240);
  await named(view,tr('+ Gewicht','+ Weight')).click();await view.locator('[data-pet-field=grams]').fill(tr('27,8','27.8'));await noOverflow(page);await view.locator('[data-pet-field=grams]').press('Enter');await done('pet_weight_add');assert.deepEqual([(await last()).grams,(await last()).date],[27800,'2026-12-06']);
  await tab('costs');assert.match(await view.innerText(),de?/442,23/:/442\.23/);await noOverflow(page);
  // A photo afterwards: one tap on the picture, also when the page is drawn again while the photo library is open.
  const shot=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=1200;c.height=900;const x=c.getContext('2d');x.fillStyle='#b5651d';x.fillRect(0,0,1200,900);return c.toDataURL('image/jpeg').split(',')[1]}),file={name:'dog.jpg',mimeType:'image/jpeg',buffer:Buffer.from(shot,'base64')};
  const library=async open=>{const [chooser]=await Promise.all([page.waitForEvent('filechooser'),open.click()]);await page.evaluate(()=>window.panel.render());return chooser},face=name=>named(view.locator('.pet-hero'),name);
  const was=await page.evaluate(()=>window.panel.data.pets[0]);await (await library(face(tr('Foto hinzufügen','Add a photo')))).setFiles(file);await done('pet_edit');const sent=await last();assert.match(sent.photo,/^\/9j/);assert.equal('own' in sent,false);
  for(const k of ['name','species','breed','sex','neutered','birthday','interval_months','archived','card'])assert.deepEqual(sent[k],was[k],k);await face(tr('Foto ändern','Change photo')).waitFor();
  await (await library(face(tr('Foto ändern','Change photo')))).setFiles({name:'broken.jpg',mimeType:'image/jpeg',buffer:Buffer.from('nothing')});await page.waitForFunction(text=>window.panel.shadowRoot.textContent.includes(text),tr('Das Foto lässt sich nicht lesen.','The photo cannot be read.'));assert.equal(await page.evaluate(()=>window.pets.calls.filter(x=>x.action==='pet_edit').length),1);
  await menu(tr('Profil bearbeiten','Edit profile'));await view.locator('[data-pet-field=breed]').fill('Labrador');await (await library(named(view,tr('Anderes Foto','Another photo')))).setFiles(file);await view.locator('.pet-picture img').waitFor();assert.equal(await view.locator('[data-pet-field=breed]').inputValue(),'Labrador');
  await named(view,tr('Speichern','Save')).click();await page.waitForFunction(()=>window.pets.calls.at(-1).breed==='Labrador');assert.equal(await page.locator('body>input[data-pet-picture]').count(),0);
  // The vet: phone, address and emergency number are one tap away, and everybody can change them.
  await tab('health');const vet=view.locator('[data-pet-vet]');assert.ok(await vet.locator('a[href^="tel:"]').count()>=1);assert.equal(await vet.locator('a[href*="map"],a[href^="geo:"]').count(),1);await picture('pets-vet',1240);
  await named(vet,tr('Praxis bearbeiten','Edit vet')).click();for(const width of [320,1280,390]){await page.setViewportSize({width,height:844});await noOverflow(page)}await view.locator('[data-pet-field=address]').fill(tr('Musterweg 5\n12345 Beispielstadt','5 Sample Lane\nExample Town'));await named(view,tr('Speichern','Save')).click();await done('pet_vet');assert.match((await last()).address,/^(Musterweg 5|5 Sample Lane)/);
  // The card: chip number and insurance stay off until they are wanted.
  await view.locator('.pet-card-link').click();const sheet=view.locator('.pet-sheet');assert.match(await sheet.innerText(),/180 g/);assert.doesNotMatch(await sheet.innerText(),/276 0000/);await picture('pets-card',1180);await named(view,tr('Chipnummer','Chip number')).click();assert.match(await sheet.innerText(),/276 0000/);
  await noOverflow(page);await named(view,tr('Zurück','Back')).click();
  // Every screen fits on small and large windows and can be read by everyone.
  await page.addScriptTag({path:new URL('../node_modules/axe-core/axe.min.js',import.meta.url).pathname});
  for(const x of ['today','heat','health','costs']){await tab(x);await page.setViewportSize({width:320,height:844});await noOverflow(page);assert.deepEqual(await wcag(page),[],x);await page.setViewportSize({width:1280,height:900});await noOverflow(page);await page.setViewportSize({width:390,height:844})}
  for(const name of [tr('Profil bearbeiten','Edit profile'),tr('Erinnerungen','Reminders'),tr('Knöpfe und Sensoren','Buttons and sensors')]){await menu(name);await page.setViewportSize({width:320,height:844});await noOverflow(page);assert.deepEqual(await wcag(page),[],name);await page.setViewportSize({width:390,height:844});await named(view,tr('Abbrechen','Cancel')).click()}
  await page.evaluate(()=>{const p=window.panel;p.data.preferences.pets_enabled=false;p.render()});assert.equal(await view.count(),0);assert.deepEqual(errors,[]);
 }finally{await page.close()}
});
for(const lang of ['de','en'])await test(lang+' 0.90 pets: heat with the lead note for everyone, daily notes, end and the weeks after',async()=>{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true}),errors=[],de=lang==='de',tr=(a,b)=>de?a:b;page.on('pageerror',e=>errors.push(e.message));
 const last=()=>page.evaluate(()=>window.pets.calls.at(-1)),done=action=>page.waitForFunction(a=>window.pets.calls.at(-1)?.action===a&&!window.panel.busy,action),named=(root,name)=>root.getByRole('button',{name,exact:true}),view=page.locator('.pets-view'),leash=page.locator('.pet-leash');
 try{
  await page.clock.install({time:new Date('2026-12-06T08:30:00+01:00')});await petsHousehold(page,lang,{state:'plain'});assert.equal(await leash.count(),0);await route(page,'pets');await evenCards(page);await view.locator('[data-pet-tab=heat]').click();await evenCards(page);
  assert.match(await view.innerText(),de?/Nächste Läufigkeit ungefähr/:/Next heat around/);assert.match(await view.innerText(),/204/);
  await named(view,tr('Läufigkeit hat begonnen','The heat has started')).click();await named(view,tr('Gestern','Yesterday')).click();await done('pet_heat_start');assert.equal((await last()).start,'2026-12-05');
  assert.match(await view.locator('.pet-heat').innerText(),de?/Tag 6/:/Day 6/);assert.match(await view.locator('.pet-heat').innerText(),de?/Vor den Stehtagen/:/Before the fertile days/);
  await page.setViewportSize({width:430,height:1500});await page.evaluate(()=>{for(const x of window.panel.shadowRoot.querySelectorAll('.notice'))x.hidden=true});await shoot(page,lang+'-pets-heat');await page.setViewportSize({width:390,height:844});
  // Answers fill whole rows, and the explanation sits in a card like everything else.
  const boxes=async n=>n.evaluateAll(x=>x.map(y=>{const r=y.getBoundingClientRect();return [Math.round(r.left),Math.round(r.right)]})),level=await boxes(view.locator('.pet-level>button'));assert.equal(level.length,5);assert.equal(level[2][1],level[4][1]);assert.equal(level[0][0],level[3][0]);
  await view.locator('.pet-how summary').click();const [card]=await boxes(view.locator('.pet-how'));for(const [a,b] of await boxes(view.locator('.pet-how :is(summary,p,a)')))assert.ok(a>=card[0]+12&&b<=card[1]-12,String([a,b,card]));
  // A note for one day: bleeding, behaviour and a few words.
  const day=view.locator('.cyc-entry');await day.locator('[data-pet-chip=light]').click();await day.locator('[data-pet-chip=accepts]').click();await day.locator('[data-pet-field=note]').fill(tr('Ist anhänglich','Is clingy'));await named(day,tr('Speichern','Save')).click();await done('pet_heat_note');
  assert.deepEqual([(await last()).date,(await last()).bleeding,(await last()).signs],['2026-12-06','light',['accepts']]);
  // Everybody sees the note about the lead on the start page and may hide it on this device.
  await route(page,'dashboard');await leash.waitFor();assert.match(await leash.innerText(),de?/an der Leine/:/on the lead/);await noOverflow(page);await leash.locator('.pet-leash-close').click();assert.equal(await leash.count(),0);await page.evaluate(()=>window.panel.render());assert.equal(await leash.count(),0);
  // The end takes the note away for everyone. Some weeks later the warning signs are named.
  await route(page,'pets');await view.locator('[data-pet-tab=heat]').click();await named(view,tr('Läufigkeit ist vorbei','The heat is over')).click();await named(view.locator('.cyc-ask'),tr('Heute','Today')).click();await done('pet_heat_end');assert.equal((await last()).end,'2026-12-06');
  assert.match(await view.innerText(),de?/Nach der Läufigkeit/:/After the heat/);await page.evaluate(()=>{const p=window.panel;p.data.pets=structuredClone(window.pets.example.watch);p.render()});assert.match(await view.innerText(),de?/Das ist ein Notfall/:/That is an emergency/);
  assert.deepEqual(errors,[]);
 }finally{await page.close()}
});
for(const lang of ['de','en'])await test(lang+' 0.90 pets: start page card, wall display and child view',async()=>{
 const page=await browser.newPage({viewport:{width:1280,height:800}}),errors=[],de=lang==='de';page.on('pageerror',e=>errors.push(e.message));const calls=()=>page.evaluate(()=>window.pets.calls.length);
 try{
  await page.clock.install({time:new Date('2026-12-06T08:30:00+01:00')});await petsHousehold(page,lang);
  await page.evaluate(()=>{const p=window.panel,mk=()=>[{id:'pets',size:'m'},{id:'pets',key:'pets-2',size:'l',settings:{pet:p.data.pets[1].id}}];p.dashboardLayout={...p.dashboardLayout,studio:{desktop:mk(),tablet:mk(),mobile:mk()}};p.render()});
  const card=page.locator('.studio-widget[data-studio-id=pets]');await card.first().waitFor();assert.equal(await card.count(),2);assert.match(await card.first().innerText(),/Luna/);assert.doesNotMatch(await card.last().innerText(),/Luna/);if(process.env.LOOK)await page.screenshot({path:process.env.LOOK+lang+'-card.png'});
  await card.first().locator('.pet-duty button').first().click();await page.waitForFunction(()=>window.pets.calls.at(-1)?.action==='pet_log');for(const width of [320,1280]){await page.setViewportSize({width,height:800});await noOverflow(page)}
  // Whoever customizes the start page finds the card in the library and can place it once more.
  await page.locator('[data-studio-edit]').click();await page.locator('[data-studio-panel="library"]').click();await page.locator('.studio-panel [data-studio-search]').fill(lang==='de'?'Haustiere':'Pets');await page.locator('[data-studio-add="pets"]').click();await page.waitForFunction(()=>window.panel.shadowRoot.querySelectorAll('.studio-widget[data-studio-id=pets]').length===3);await page.locator('.studio-panel-close').click();await page.locator('[data-studio-undo]').click();await page.locator('[data-studio-done]').click();await page.waitForFunction(()=>!window.panel.shadowRoot.querySelector('.studio-editbar'));
  // The wall shows the lead note next to the clock and ticks a duty with one tap.
  const before=await calls();await page.evaluate(()=>{Element.prototype.requestFullscreen=async()=>{};const p=window.panel;Object.assign(p.data.preferences,{wall_pets:true,wall_idle:0});p.data.access.actions=['toggle','pet_log'];p.wallMode=true;p.render()});
  const wall=page.locator('.wall [data-wall-widget=pets]');await wall.waitFor();assert.match(await page.locator('.wall-leash').innerText(),de?/an der Leine/:/on the lead/);await wall.locator('.pet-wall-duty:not([disabled])').first().click();await page.waitForFunction(n=>window.pets.calls.length>n,before);
  await page.evaluate(()=>{const p=window.panel;p.wallMode=false;p.data.preferences.wall_pets=false;p.render()});assert.equal(await page.locator('.wall-leash').count(),0);
  // A child sees what is to do and nothing about health, costs or the heat.
  await petsHousehold(page,lang,{role:'child'});await page.setViewportSize({width:390,height:844});const mine=page.locator('.child-pets');await mine.waitFor();assert.match(await mine.innerText(),/Luna[\s\S]*Momo/);assert.match(await page.locator('.pet-leash').innerText(),de?/an der Leine/:/on the lead/);
  assert.doesNotMatch(await page.locator('main.child-dashboard').innerText(),de?/Läufig|Tierarzt|€/:/In heat|Vet|€/);await noOverflow(page);await mine.locator('.pet-duty button.active').first().click();await page.waitForFunction(()=>window.pets.calls.at(-1)?.action==='pet_log');
  assert.deepEqual(errors,[]);
 }finally{await page.close()}
});
for(const lang of ['de','en'])await test(lang+' 0.90 cycle diary: record a period, bring in another app, delete some of it',async()=>{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true}),errors=[],de=lang==='de',tr=(a,b)=>de?a:b;page.on('pageerror',e=>errors.push(e.message));
 const last=()=>page.evaluate(()=>window.personal.calls.filter(x=>x.action!=='read').at(-1)),named=(root,name)=>root.getByRole('button',{name,exact:true}),menu=async name=>{await page.locator('.page-more>summary').click();await page.locator('.page-more').getByRole('button',{name}).click()},done=action=>page.waitForFunction(a=>window.personal.calls.at(-1).action===a,action);
 try{
  await page.clock.install({time:new Date('2026-12-06T08:30:00+01:00')});await personalHousehold(page,lang,{cycle:{diary:structuredClone(cycleExample)}});await route(page,'cycle');const view=page.locator('.cycle-view');await view.locator('.cyc-today').waitFor();await evenCards(page);
  // In the middle of the cycle one quiet button is enough. It leads to today, yesterday or any other day.
  await view.locator('[data-cycle-ask=open]').click();await named(view,tr('Anderer Tag','Another day')).click();await noOverflow(page);
  await page.evaluate(()=>{const d=window.personal.cycle.diary;d.state={day:3,phase:'period',late:0,start:'2026-12-04'};d.days['2026-12-04']={flow:3};delete d.days['2026-12-06']});await view.locator('.cyc-ask [data-cycle-day="2026-12-04"]').click();await done('period');
  assert.deepEqual([(await last()).start,(await last()).end],['2026-12-04','2026-12-06']);
  // While bleeding: a question that one tap answers.
  await named(view,tr('Nein, sie ist vorbei','No, it is over')).click();await done('day');assert.deepEqual([(await last()).date,(await last()).entry],['2026-12-06',{flow:0}]);
  // An earlier period: first day, last day.
  await named(view.locator('.segmented'),tr('Auswertung','Evaluation')).click();await named(view,tr('Tage auswählen','Choose days')).click();const past=view.locator('.cyc-past');await past.locator('.cyc-day').first().waitFor();
  const month=await past.locator('[data-cycle-day]').first().getAttribute('data-cycle-day').then(x=>x.slice(0,7));assert.equal(await named(past,tr('Nachtragen','Add')).isDisabled(),true);await past.locator('[data-cycle-day="'+month+'-02"]').click();await past.locator('[data-cycle-day="'+month+'-05"]').click();await named(past,tr('Nachtragen','Add')).click();await done('period');assert.deepEqual([(await last()).start,(await last()).end],[month+'-02',month+'-05']);
  // The own table can be saved and brought back in, in the words of this language.
  await menu(tr('Einstellungen','Settings'));const [saved]=await Promise.all([page.waitForEvent('download'),view.locator('[data-cycle-export]').click()]),csv=await readFile(await saved.path());
  const before=await page.evaluate(()=>{const d=window.personal.cycle.diary,was=structuredClone(d.days);d.days={};return was});
  await menu(tr('Aus anderer App übernehmen','Bring in from another app'));await view.locator('[data-cycle-file]').setInputFiles({name:'table.csv',mimeType:'text/csv',buffer:csv});await view.locator('.cyc-found').waitFor();
  await page.setViewportSize({width:430,height:1300});await page.evaluate(()=>{const p=window.panel;for(const x of p.shadowRoot.querySelectorAll('.notice'))x.hidden=true});await shoot(page,lang+'-cycle-import');await page.setViewportSize({width:320,height:844});await noOverflow(page);await page.setViewportSize({width:390,height:844});
  await named(view.locator('.cyc-found'),tr('Übernehmen','Bring in')).click();await done('import');const back=(await last()).days;
  for(const [day,e] of Object.entries(before))for(const key of ['flow','feel','energy','body','temp','note'])assert.deepEqual(back[day]?.[key],e[key],day+' '+key);
  // Something else than cycle data is refused with a reason.
  await menu(tr('Aus anderer App übernehmen','Bring in from another app'));await view.locator('[data-cycle-file]').setInputFiles({name:'x.json',mimeType:'application/json',buffer:Buffer.from('{"a":1}')});await view.locator('.error').waitFor();assert.match(await view.locator('.error').innerText(),de?/keine Zyklusdaten/:/No cycle data/);
  // Only one kind of entry goes, and only after a question.
  await menu(tr('Daten löschen','Delete data'));const go=named(view,tr('Auswahl löschen','Delete selection'));assert.equal(await go.isDisabled(),true);await view.locator('.cyc-erase [data-cycle-chip=body]').click();await noOverflow(page);await go.click();await page.locator('dialog[open]').getByRole('button').last().click();await done('erase');
  assert.deepEqual([(await last()).kinds,(await last()).confirmation,(await last()).before],[['body'],'ERASE',undefined]);
  // One single day.
  await named(view,tr('Zurück zum Kalender','Back to the calendar')).click();await view.locator('[data-cycle-day="2026-12-04"]').click();await named(view,tr('Eintrag dieses Tages löschen','Delete the entry of this day')).click();await page.locator('dialog[open]').getByRole('button').last().click();await done('day');assert.deepEqual([(await last()).date,(await last()).entry],['2026-12-04',{}]);
  assert.deepEqual(errors,[]);
 }finally{await page.close()}
});
for(const lang of ['de','en'])await test(lang+' 0.89 cycle diary: start, daily entry, evaluation, sharing in parts and PIN',async()=>{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true}),errors=[],de=lang==='de',tr=(a,b)=>de?a:b;page.on('pageerror',e=>errors.push(e.message));
 const last=()=>page.evaluate(()=>window.personal.calls.filter(x=>x.action!=='read').at(-1)),named=(root,name)=>root.getByRole('button',{name,exact:true}),menu=async name=>{await page.locator('.page-more>summary').click();await page.locator('.page-more').getByRole('button',{name}).click()};
 try{
  await page.clock.install({time:new Date('2026-12-06T08:30:00+01:00')});await personalHousehold(page,lang);
  await route(page,'cycle');const view=page.locator('.cycle-view');await view.locator('.cyc-start').waitFor();await noOverflow(page);
  // The first day is tapped in a calendar, also in a month that has passed.
  await view.locator('.cyc-start .cyc-step').first().click();await view.locator('.cyc-start [data-cycle-day="2026-11-18"]').click();assert.equal(await view.locator('.cyc-start [data-cycle-day="2026-11-18"]').getAttribute('aria-pressed'),'true');await named(view,tr('Tagebuch beginnen','Start the diary')).click();await view.locator('.cyc-today').waitFor();
  const started=await last();assert.deepEqual([started.action,started.last,started.settings],['start','2026-11-18',{cycle:28,period:5}]);
  assert.match(await view.locator('.cyc-big').innerText(),/19/);assert.match(await view.locator('.cyc-today').innerText(),de?/Nächste Periode/:/Next period/);
  assert.match(await view.locator('.care-note').last().innerText(),de?/nicht zur Verhütung/:/not suitable as contraception/);
  // Every day says in words what its colours mean.
  assert.match(await view.locator('[data-cycle-day="2026-12-01"]').getAttribute('aria-label'),/1/);await view.locator('.cyc-month .cyc-step').first().click();assert.match(await view.locator('[data-cycle-day="2026-11-18"]').getAttribute('aria-label'),de?/Periode/:/Menstrual period/);await view.locator('.cyc-month .cyc-step').last().click();
  await page.setViewportSize({width:430,height:1500});await page.evaluate(()=>{const p=window.panel;for(const x of p.shadowRoot.querySelectorAll('.notice'))x.hidden=true});await shoot(page,lang+'-cycle');await page.setViewportSize({width:390,height:844});
  // How she feels, bleeding and symptoms with three levels. A tap never moves the page.
  const part=key=>view.locator('[data-cycle-part='+key+']'),stays=async node=>{await node.evaluate(n=>n.scrollIntoView({block:'center'}));await page.waitForTimeout(50);const y=()=>page.evaluate(()=>Math.round(scrollY)),before=await y();assert.ok(before>200);await node.click();await page.clock.runFor(400);assert.ok(Math.abs(await y()-before)<3,'jumped from '+before+' to '+await y())};
  await stays(part('feel').locator('[data-cycle-chip="4"]'));await part('body').locator('summary').click();await stays(part('body').locator('[data-cycle-chip=cramps]'));await stays(part('body').locator('[data-cycle-level=cramps2]'));
  assert.match(await part('body').locator('summary').innerText(),de?/Krämpfe \(mittel\)/:/Cramps \(moderate\)/);assert.equal(await part('body').locator('[data-cycle-level=cramps2]').getAttribute('aria-pressed'),'true');
  assert.match(await part('flow').innerText(),de?/zählt der Tag zur Periode/:/the day belongs to the period/);await stays(part('flow').locator('[data-cycle-chip="0"]'));assert.match(await part('flow').locator('.cyc-said').innerText(),de?/Periode vorbei/:/period is over/);
  await page.setViewportSize({width:430,height:1500});await page.evaluate(()=>scrollTo(0,0));await view.locator('.cyc-day-head').evaluate(n=>scrollTo(0,n.getBoundingClientRect().top+scrollY-90));await page.evaluate(()=>{const p=window.panel;for(const x of p.shadowRoot.querySelectorAll('.notice'))x.hidden=true});await shoot(page,lang+'-cycle-day');await page.setViewportSize({width:390,height:844});
  // Leaving with unsaved input is not silent.
  await part('note').locator('summary').click();await view.locator('[data-cycle=note]').fill(tr('Spaziergang tat gut','A walk helped'));assert.equal(await page.evaluate(()=>window.panel.hasActiveEditor()),true);
  await named(view.locator('.cyc-entry'),tr('Speichern','Save')).click();await page.waitForFunction(()=>window.personal.calls.at(-1).action==='day');
  assert.deepEqual((await last()).entry,{flow:0,feel:4,body:{cramps:2},note:tr('Spaziergang tat gut','A walk helped')});assert.equal(await page.evaluate(()=>window.panel.hasActiveEditor()),false);
  // Evaluation: averages, curve with keyboard and table, past cycles.
  await named(view.locator('.segmented'),tr('Auswertung','Evaluation')).click();await view.locator('.cyc-tiles').waitFor();assert.match(await view.locator('.cyc-tiles').innerText(),/28/);
  const chart=view.locator('.fuel-chart svg');await chart.focus();await page.keyboard.press('ArrowLeft');assert.match(await view.locator('.fuel-chart-tip').innerText(),de?/Zyklustag/:/Cycle day/);await chart.blur();
  assert.equal(await view.locator('.cyc-cycle').count(),4);await noOverflow(page);await page.setViewportSize({width:430,height:1700});await page.evaluate(()=>{const p=window.panel;for(const x of p.shadowRoot.querySelectorAll('.notice'))x.hidden=true});await shoot(page,lang+'-cycle-evaluation');await page.setViewportSize({width:390,height:844});
  // Sharing: part by part, and what always stays private is said.
  await menu(tr('Teilen','Share'));const ruth=view.locator('[data-cycle-share=g]');await ruth.waitFor();assert.equal(await ruth.locator('[data-cycle-chip=period]').getAttribute('aria-pressed'),'true');
  await page.setViewportSize({width:430,height:1500});await page.evaluate(()=>{const p=window.panel;for(const x of p.shadowRoot.querySelectorAll('.notice'))x.hidden=true});await shoot(page,lang+'-cycle-share');await page.setViewportSize({width:390,height:844});
  await ruth.locator('[data-cycle-chip=feeling]').click();await named(view,tr('Speichern','Save')).click();await page.waitForFunction(()=>window.personal.calls.at(-1).action==='shares');
  assert.deepEqual((await last()).shares,[{person:'g',tell:false,parts:['period']}]);
  // PIN: the diary closes, a wrong PIN is refused in the language of the page.
  await menu(tr('Einstellungen','Settings'));await view.locator('[data-cycle-pin=new]').fill('4711');await view.locator('[data-cycle-pin=new]').press('Enter');await page.waitForFunction(()=>window.personal.calls.at(-1).action==='pin');
  await menu(tr('Jetzt sperren','Lock now'));const pin=view.locator('[data-cycle-pin=open]');await pin.fill('0000');await pin.press('Enter');await view.locator('.error').waitFor();assert.match(await view.locator('.error').innerText(),de?/stimmt nicht/:/not correct/);
  assert.equal(await page.evaluate(()=>JSON.stringify(Object.values(localStorage)).includes('cramps')),false);
  await pin.fill('4711');await pin.press('Enter');await view.locator('.segmented').first().waitFor();
  for(const width of [320,390,1280]){await page.setViewportSize({width,height:844});await noOverflow(page)}
  await page.evaluate(()=>{const p=window.panel;p.data.preferences.cycle_enabled=false;p.render()});assert.equal(await view.count(),0);assert.equal(await page.evaluate(()=>window.panel.tab),'dashboard');
  assert.deepEqual(errors,[]);
 }finally{await page.close()}
});
for(const lang of ['de','en'])await test(lang+' 0.89 to-dos: first list, quick entry, today, sharing and done',async()=>{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true}),errors=[],de=lang==='de',tr=(a,b)=>de?a:b;page.on('pageerror',e=>errors.push(e.message));
 const last=()=>page.evaluate(()=>window.personal.calls.filter(x=>x.action!=='read').at(-1)),named=(root,name)=>root.getByRole('button',{name,exact:true});
 try{
  await page.clock.install({time:new Date('2026-12-06T08:30:00+01:00')});await personalHousehold(page,lang);
  await route(page,'todos');const view=page.locator('.todos-view');await view.locator('.care-empty').waitFor();await named(view,tr('Arbeit','Work')).click();const quick=view.locator('[data-todo-quick]');await quick.waitFor();
  assert.deepEqual((await last()).list,{name:tr('Arbeit','Work'),colour:'blue',workdays:true});
  // Several entries in a row without touching the mouse again.
  await quick.fill(tr('Angebot prüfen','Check the offer'));await quick.press('Enter');await page.waitForFunction(()=>window.personal.lists[0].items.length===1);await quick.fill(tr('Schulung buchen','Book the training'));await quick.press('Enter');await page.waitForFunction(()=>window.personal.lists[0].items.length===2);
  assert.equal(await quick.evaluate(n=>n.getRootNode().activeElement===n),true);
  // Date, time and repeat appear once there is a day.
  const row=view.locator('.todo-row').first();await row.locator('.row-more>summary').click();await row.locator('.row-more').getByRole('button',{name:tr('Bearbeiten','Edit')}).click();const form=view.locator('.todo-edit');await form.waitFor();assert.equal(await form.locator('[data-todo=time]').count(),0);
  await form.locator('[data-todo=due]').fill('2026-12-07');await form.locator('[data-todo=time]').fill('14:00');await form.locator('[data-todo=repeat]').selectOption('weekly');await form.locator('[data-todo=note]').fill(tr('Zahlen vom letzten Monat','Figures from last month'));await noOverflow(page);await named(form,tr('Speichern','Save')).click();await form.waitFor({state:'detached'});
  const saved=await last();assert.deepEqual([saved.item.due,saved.item.time,saved.item.repeat],['2026-12-07','14:00','weekly']);
  await view.locator('.todo-row').nth(1).locator('.todo-star').click();await page.waitForFunction(()=>window.personal.lists[0].items[1].star);assert.match(await view.locator('.todo-row').first().innerText(),de?/Schulung/:/training/,'important entries come first');
  // A work list rests on Sunday, and the day after it is back.
  await view.locator('[data-todo-tab=today]').click();assert.equal(await view.locator('.todo-row').count(),0);await page.evaluate(()=>{const p=window.panel;p.data.today='2026-12-07';p.render()});assert.equal(await view.locator('.todo-row').count(),2);
  await view.locator('[data-todo-tab]').nth(1).click();await page.setViewportSize({width:430,height:900});await shoot(page,lang+'-todos');await page.setViewportSize({width:390,height:844});
  await view.locator('.todo-check').first().click();await view.locator('.todo-done').waitFor();assert.equal((await last()).on,true);
  // Sharing with one person.
  await view.getByRole('button',{name:tr('Liste bearbeiten','Edit list')}).click();await view.locator('.todo-list-form [data-todo-chip=g]').click();await named(view,tr('Speichern','Save')).click();await view.locator('.todo-list-form').waitFor({state:'detached'});assert.deepEqual((await last()).list.shared,['g']);
  for(const width of [320,390,1280]){await page.setViewportSize({width,height:844});await noOverflow(page)}
  assert.deepEqual(errors,[]);
 }finally{await page.close()}
});
// Moving from another household app. The preview is what moving.py answers, with fictional people.
const movingPreview=de=>({id:'kidschores:kidschores_data',app:'KidsChores',stamp:'s1',done:3,about:1,
 people:[{id:'k1',name:'Mila',points:42,adult:false,choice:'new',moved:false},{id:'k2',name:'Ben',points:0,adult:false,choice:'new',moved:false},{id:'p1',name:'Robin',points:0,adult:true,choice:'skip',moved:false}],
 tasks:[{id:'c1',name:de?'Tisch decken':'Set the table',who:['k1'],people:['Mila'],share:'one',points:5,task:{planned:true,mode:'daily',days:[0,1,2,3,4,5,6],every:1},state:'new'},
  {id:'c2',name:de?'Zimmer aufräumen':'Tidy the room',who:['k2'],people:['Ben'],share:'one',points:10,task:{planned:true,mode:'weekly',days:[5],count:1,every:1,start_date:'2026-12-05'},state:'new'},
  {id:'c3',name:de?'Altglas wegbringen':'Take the glass out',who:['k1','k2'],people:['Mila','Ben'],share:'rotation',points:3,task:{planned:true,mode:'weekly',days:[0],count:1,every:2,start_date:'2026-12-07'},state:'new'},
  {id:'c4',name:de?'Staubsaugen':'Vacuuming',who:[],people:[],share:'pool',points:0,task:{planned:true,mode:'monthly',days:[0,1,2,3,4,5,6],every:1,monthly_unit:'months',monthday:12,start_date:'2026-12-12'},state:'known'},
  {id:'c5',name:de?'Fahrrad putzen':'Clean the bike',who:['k2'],people:['Ben'],share:'one',points:0,task:{planned:false},state:'new'},
  {id:'c6',name:de?'Schon drüben':'Already moved',who:['k2'],people:['Ben'],share:'one',points:0,task:{planned:false},state:'moved'}],
 rewards:[{id:'r1',title:de?'Kinoabend':'Movie night',cost:80,new:true}],recipes:0,recipes_new:0,switch_on:['rewards_enabled']});
async function movingHousehold(page,lang,{data={},sources=[{id:'kidschores:kidschores_data',app:'KidsChores'}]}={}){
 await page.goto(url);
 await page.evaluate(async({fixture,lang,extra,preview,sources})=>{
  await import('/panel.js');const h=document.createElement('haushalt-planer-panel-v049');window.moves=[];
  const data={...structuredClone(fixture),rows:[],overdue:[],next_rows:[],preferences:{...fixture.preferences,guide_done:true},access:{role:'admin',managed:false,restricted:false,others:true,person_id:'',actions:['configure','toggle']},...extra};
  h.hass={user:{id:'moving-fixture',is_admin:true},locale:{language:lang},themes:{darkMode:false},states:{},services:{notify:{}},config:{time_zone:'Europe/Berlin'},callWS:async v=>{
   if(v.type.endsWith('/get'))return structuredClone(data);if(v.type.endsWith('/dashboard'))return {start:'dashboard',order:[],visible:[],person:''};if(v.type.endsWith('/wall'))return {pin:false,wait:0};
   if(v.type.endsWith('/import')&&v.payload.source==='move'){window.moves.push(structuredClone(v.payload));
    if(v.payload.action==='sources')return {sources};if(v.payload.action==='preview')return structuredClone(preview);
    if(window.moveError){const m=window.moveError;window.moveError='';throw Error(m)}return {people:2,tasks:3,rewards:1,points:1,recipes:0}}
   return {items:[],total:0}}};
  document.getElementById('mount').append(h);window.host=h;
 },{fixture,lang,extra:data,preview:movingPreview(lang==='de'),sources});
 await page.waitForFunction(()=>window.host.innerPanel?.data&&!window.host.innerPanel.busy);await page.evaluate(()=>{window.panel=window.host.innerPanel});
}
for(const lang of ['de','en'])await test(lang+' 0.89 moving from another app: preview, people, single tasks and result',async()=>{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true}),errors=[],de=lang==='de',tr=(a,b)=>de?a:b;page.on('pageerror',e=>errors.push(e.message));
 try{
  await movingHousehold(page,lang);await page.evaluate(()=>window.panel.openSettings('edit-general'));await openAreas(page);
  const group=page.locator('[data-settings-group="import"]');await group.locator(':scope>summary').click();const box=group.locator('[data-moving]');
  await box.getByRole('button',{name:tr('Vorschau: KidsChores','Preview: KidsChores')}).click();await box.locator('.moving-person').first().waitFor();
  // Parents are not added by themselves, known tasks are left out, moved ones are not offered again.
  assert.deepEqual(await box.locator('.moving-person select').evaluateAll(n=>n.map(x=>x.value)),['new','new','skip']);
  assert.match(await box.locator('.moving-tasks>summary').innerText(),/4 \/ 5/);await page.setViewportSize({width:360,height:844});assert.ok(await box.locator('.moving-person select').first().evaluate(n=>{const c=document.createElement('canvas').getContext('2d'),s=getComputedStyle(n);c.font=s.font;return c.measureText(n.selectedOptions[0].text).width<=n.clientWidth-parseFloat(s.paddingLeft)-parseFloat(s.paddingRight)+1}),'the choice is readable on a small phone');await page.setViewportSize({width:390,height:844});await box.locator('.moving-tasks>summary').click();
  assert.deepEqual(await box.locator('[data-moving-task]').evaluateAll(n=>n.map(x=>[x.dataset.movingTask,x.checked])),[['c1',true],['c2',true],['c3',true],['c4',false],['c5',true]]);
  const text=await box.innerText();for(const x of de?['42 Punkte','im Wechsel','Wer Zeit hat','Schon vorhanden','Ohne Termin','Jeden Tag','Sa','Missionen und Belohnungen werden eingeschaltet.','bleiben drüben: 3']:['42 points','taking turns','Whoever has time','Already there','No date','Every day','Sat','Missions and rewards will be switched on.','stay behind: 3'])assert.ok(text.includes(x),x+' in '+text);
  assert.doesNotMatch(text,/undefined|NaN|null/);
  for(const width of [320,390,1280]){await page.setViewportSize({width,height:900});await noOverflow(page)}
  await page.setViewportSize({width:430,height:1100});await box.evaluate(x=>{x.style.scrollMarginTop='80px';x.scrollIntoView({block:'start'})});assert.deepEqual(await box.locator('.moving-person').evaluateAll(n=>n.map(x=>{const a=x.getBoundingClientRect(),b=x.querySelector('select').getBoundingClientRect();return Math.abs(a.top+a.height/2-b.top-b.height/2)<1.5})),[true,true,true],'the choice sits in the middle of its row');await shoot(page,lang+'-moving');await page.setViewportSize({width:390,height:844});
  // Leaving Ben out leaves his own tasks out, the shared one stays.
  await box.locator('[data-moving-person=k2]').selectOption('skip');assert.deepEqual(await box.locator('[data-moving-task]').evaluateAll(n=>n.map(x=>[x.dataset.movingTask,x.checked,x.disabled])),[['c1',true,false],['c2',false,true],['c3',true,false],['c4',false,false],['c5',false,true]]);
  await box.locator('[data-moving-task=c1]').uncheck();assert.match(await box.locator('.moving-tasks>summary').innerText(),/1 \/ 5/);await box.locator('[data-moving-part=rewards]').click();
  await page.evaluate(()=>{window.moveError='Die andere App hat ihre Daten geändert. Bitte noch einmal prüfen.'});const go=box.locator('[data-moving-apply]');await go.click();
  assert.equal(await box.locator('.moving-error').innerText(),tr('Die andere App hat ihre Daten geändert. Bitte noch einmal prüfen.','The other app has changed its data. Please check again.'));
  await go.click();await box.locator('.moving-done').waitFor();const sent=await page.evaluate(()=>window.moves.at(-1));
  assert.deepEqual({...sent,skip_tasks:[...sent.skip_tasks].sort()},{source:'move',unlock:'',action:'apply',id:'kidschores:kidschores_data',stamp:'s1',people:{k1:'new',k2:'skip',p1:'skip'},parts:['tasks','points'],skip_tasks:['c1','c4'],confirmed:true,language:lang});
  assert.match(await box.locator('.moving-done').innerText(),de?/Übernommen · Personen: 2 · Aufgaben: 3/:/Brought over · People: 2 · Tasks: 3/);
  await page.waitForTimeout(400);assert.equal(await box.locator('.moving-done').evaluate(n=>{const r=n.getBoundingClientRect();return r.top>=60&&r.bottom<=innerHeight-90}),true,'the result is in view');
  // Unsaved settings are never thrown away by moving.
  await box.getByRole('button',{name:tr('Vorschau: KidsChores','Preview: KidsChores')}).click();await box.locator('[data-moving-apply]').waitFor();const before=await page.evaluate(()=>{const n=window.moves.length;window.panel.draft.preferences.planned_time=!window.panel.draft.preferences.planned_time;return n});
  await box.locator('[data-moving-apply]').click();assert.match(await box.locator('.moving-error').innerText(),de?/offenen Änderungen/:/open changes/);assert.equal(await page.evaluate(()=>window.moves.length),before);
  assert.deepEqual(errors,[]);
 }finally{await page.close()}
});
for(const lang of ['de','en'])await test(lang+' 0.89 moving from the setup assistant and nothing to move',async()=>{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true}),errors=[],de=lang==='de',tr=(a,b)=>de?a:b;page.on('pageerror',e=>errors.push(e.message));
 try{
  await movingHousehold(page,lang,{data:{people:[],tasks:[]}});await page.evaluate(()=>{window.panel.setupState=null;window.panel.tab='setup';window.panel.render()});
  const start=page.locator('.setup-moving');await start.waitFor();assert.match(await start.innerText(),/KidsChores/);await noOverflow(page);await start.click();
  const box=page.locator('[data-moving]');await box.getByRole('button',{name:tr('Vorschau: KidsChores','Preview: KidsChores')}).click();await box.locator('[data-moving-apply]').click();await box.locator('.moving-done').waitFor();
  await page.locator('.setup-foot button').click();assert.equal(await page.evaluate(()=>window.panel.setupState.step),1);
  await movingHousehold(page,lang,{sources:[]});await page.evaluate(()=>window.panel.openSettings('edit-general'));await openAreas(page);await page.locator('[data-settings-group="import"]>summary').click();
  await page.locator('[data-moving]').getByText(tr('Nichts gefunden.','Nothing found.')).waitFor();
  assert.deepEqual(errors,[]);
 }finally{await page.close()}
});
for(const lang of ['de','en'])await test(lang+' 0.89 shopping mode starts from the start page and hides nothing below the add field',async()=>{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true}),errors=[],de=lang==='de',tr=(a,b)=>de?a:b;page.on('pageerror',e=>errors.push(e.message));
 try{
  await page.clock.install({time:new Date('2026-12-06T08:30:00+01:00')});await personalHousehold(page,lang);await route(page,'dashboard');
  await page.locator('main').getByRole('button',{name:tr('Einkauf starten','Start shopping'),exact:true}).first().click();const bar=page.locator('.shopping-mode-bar');await bar.waitFor();assert.equal(await page.evaluate(()=>window.panel.tab),'shopping');assert.match(await bar.innerText(),/0 \/ 2/);
  // A card behind the add field, as the budget is. The cover for passing rows must not lie on top of it.
  const covered=await page.evaluate(()=>{const root=window.panel.shadowRoot,add=root.querySelector('main>.shopping-quick');let card=add.nextElementSibling;if(!card){card=document.createElement('section');card.textContent='Budget';card.style.minHeight='80px';add.after(card)}card.scrollIntoView({block:'center'});const b=card.getBoundingClientRect(),cover=getComputedStyle(add,'::after').content;return {cover,above:Number(getComputedStyle(card).zIndex)>Number(getComputedStyle(add).zIndex),height:b.height}});
  assert.notEqual(covered.cover,'none');assert.equal(covered.above,true,JSON.stringify(covered));
  // The page never moves sideways, and the cover below the head ends at its edges.
  assert.equal(await page.evaluate(()=>getComputedStyle(window.panel.shadowRoot.querySelector('main')).overflowX),'clip');await noOverflow(page);
  await bar.getByRole('button').click();assert.equal(await bar.isVisible(),false);await noOverflow(page);
  assert.deepEqual(errors,[]);
 }finally{await page.close()}
});

for(const lang of ['de','en'])await test(lang+' 0.89 room display: getting up, bedtime, large view, medicines and help',async()=>{
 const page=await browser.newPage({viewport:{width:1024,height:768}}),errors=[],de=lang==='de',tr=(a,b)=>de?a:b;page.on('pageerror',e=>errors.push(e.message));
 const base={person:'m',name:'Mila',style:'child',sleep:'19:30',winddown:30,help:true,eink:false,wake_today:'08:00',wake_tomorrow:'06:45',date:'2026-12-06',call:null,medicines:[{id:'v',person:'m',name:'Vitamin D',dose:tr('1 Tropfen','1 drop'),note:'',kind:'daily',today:[{slot:'2026-12-06T08:00',time:'08:00',status:'open'}]}]};
 const show=async(at,room,person='m')=>{await page.clock.setSystemTime(new Date('2026-12-06T'+at+':00+01:00'));await page.evaluate(([room,person])=>{const p=window.panel;window.careState.room=room;p.roomState=null;p.startWall(person);p.render()},[room,person]);await page.locator('.room[data-room-phase]').waitFor()};
 const phase=()=>page.locator('.room').getAttribute('data-room-phase');
 try{
  await page.clock.install({time:new Date('2026-12-06T06:00:00+01:00')});await careHousehold(page,lang);await page.evaluate(()=>{Element.prototype.requestFullscreen=async()=>{}});
  await show('06:00',base);assert.equal(await phase(),'sleep');assert.match(await page.locator('.room-copy').innerText(),de?/Noch schlafen\s+Aufstehen um 08:00/:/Keep sleeping\s+Get up at 08:00/);
  assert.equal(await page.locator('.room-card').count(),0,'nothing to look at during the night');assert.equal(await page.locator('.wall').evaluate(n=>getComputedStyle(n).backgroundColor),'rgb(0, 0, 0)');
  await shoot(page,lang+'-room-night');
  await show('07:50',base);assert.equal(await phase(),'soon');assert.match(await page.locator('.room-more').innerText(),/10/);
  await show('08:05',base);assert.equal(await phase(),'up');assert.match(await page.locator('.room-says').innerText(),de?/Du darfst aufstehen/:/You can get up/);
  // The child ticks the medicine off on this display, in its own name.
  await page.locator('.room-button.is-take').click();await page.locator('.room-done').waitFor();const taken=await page.evaluate(()=>window.careCalls.at(-1));assert.deepEqual([taken.action,taken.room,taken.id],['take','m','v']);
  await show('19:10',base);assert.equal(await phase(),'evening');assert.match(await page.locator('.room-more').innerText(),/20/);await page.getByText(tr('Friseur','Hairdresser')).waitFor();await noOverflow(page);await shoot(page,lang+'-room-child');
  // Large view for older people: today and tomorrow, medicines and help with a moment to change one's mind.
  const care={...base,person:'g',name:tr('Oma Ruth','Grandma Ruth'),style:'care',sleep:'22:00',winddown:0,wake_today:'07:00',wake_tomorrow:'07:00'};
  await show('10:00',care,'g');assert.equal(await page.locator('.room-card').count(),3);assert.ok(Number.parseFloat(await page.locator('.room-clock').evaluate(n=>getComputedStyle(n).fontSize))>=120);
  await page.getByText(tr('Adventskaffee','Advent coffee')).first().waitFor();await noOverflow(page);await shoot(page,lang+'-room-care');
  const help=page.locator('[data-wall-focus=room-help]');assert.ok((await help.boundingBox()).height>=60);await help.click();await page.locator('.room-help-count').waitFor();
  await page.locator('[data-wall-focus=room-cancel]').click();assert.equal(await page.evaluate(()=>window.careCalls.some(x=>x.action==='help')),false,'nobody is told after changing one\'s mind');
  await help.click();await page.clock.runFor(5500);await page.locator('.room-help.is-called').waitFor();assert.match(await page.locator('.room-help').innerText(),/Alex/);
  await page.evaluate(()=>{window.careState.room.call.coming='Alex'});await page.clock.runFor(6000);await page.waitForFunction(de=>new RegExp(de?'Alex kommt zu dir':'Alex is coming').test(window.panel.shadowRoot.querySelector('.room-help')?.innerText||''),de);
  await page.locator('[data-wall-focus=room-help-done]').click();await help.waitFor();
  // Nobody reached is said openly.
  await page.evaluate(()=>{window.careState.nobody=true});await help.click();await page.clock.runFor(5500);await page.locator('.room-help.is-failed').waitFor();assert.match(await page.locator('.room-help').innerText(),de?/Niemand wurde erreicht/:/Nobody could be reached/);
  // E-ink: pure black and white, and no motion.
  await show('10:00',{...care,call:null,eink:true},'g');assert.deepEqual(await page.locator('.wall').evaluate(n=>[n.dataset.wallEink,getComputedStyle(n).backgroundColor,getComputedStyle(n.querySelector('.room-clock')).color]),['true','rgb(255, 255, 255)','rgb(0, 0, 0)']);
  await page.setViewportSize({width:800,height:600});await noOverflow(page);
  // The clock keeps running without a connection and says so.
  await page.evaluate(()=>{window.careState.offline=true});await page.clock.runFor(80000);await page.locator('.room-offline').waitFor();assert.equal(await page.locator('.room-clock').innerText(),'10:01');
  assert.deepEqual(errors,[]);
 }finally{await page.close()}
});

for(const lang of ['de','en'])await test(lang+' 0.89 room display settings and the start from a child account',async()=>{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true}),errors=[],de=lang==='de',tr=(a,b)=>de?a:b;page.on('pageerror',e=>errors.push(e.message));
 try{
  await careHousehold(page,lang);await page.evaluate(()=>{const p=window.panel;p.settingOpen=['wall'];p.openSettings('edit-general')});await openAreas(page);
  // A bedroom is a kind of display: new display, template, then the person.
  const wall=page.locator('[data-settings-group="wall"]');await wall.locator('[data-wall-new]').click();await wall.locator('[data-wall-template="bed"]').click();await wall.locator('[data-wall-next]').click();await wallPages(wall,'person-g');
  const box=page.locator('[data-room-settings]'),ruth=box;await ruth.locator('[data-room=style-care]').waitFor();
  await ruth.locator('[data-room=style-care]').click();assert.equal(await ruth.locator('[data-room=winddown]').count(),0);assert.equal(await ruth.locator('[data-room=help]').isChecked(),true);
  await ruth.getByRole('button',{name:tr('Anzeige speichern','Save display')}).click();assert.match(await ruth.locator('.error').innerText(),de?/mindestens eine Person/:/at least one person/);
  await ruth.locator('[data-room=to-m]').click();assert.match(await ruth.locator('.care-note').innerText(),/Mila/,'Mila has no phone yet');await ruth.locator('[data-room=to-p]').click();
  for(const width of [320,390]){await page.setViewportSize({width,height:844});await noOverflow(page)}
  if(process.env.ALLTAGSHUB_CAPTURE==='1'){await page.setViewportSize({width:430,height:1300});await box.evaluate(n=>n.scrollIntoView({block:'center'}));await shoot(page,lang+'-room-settings');await page.setViewportSize({width:390,height:844})}
  await ruth.getByRole('button',{name:tr('Anzeige speichern','Save display')}).click();await ruth.locator('[data-wall-start]').waitFor();
  assert.deepEqual(await page.evaluate(()=>window.careState.rooms.g),{style:'care',sleep:'22:00',wake:'07:00',wake_free:'07:00',winddown:0,help:true,contacts:['m','p'],eink:false,messages:false});
  await ruth.getByRole('button',{name:tr('QR-Code zeigen','Show QR code')}).click();assert.match(await wall.locator('[data-wall-address]').inputValue(),/\?wall=1&wall_room=g$/);await noOverflow(page);
  // A child's account finds its own display and its own medicines, nothing else.
  await page.setViewportSize({width:390,height:844});
  await careHousehold(page,lang,{role:'child',data:{room_display:'m',tasks:[{id:'t1',name:tr('Zähne putzen','Brush teeth'),date:'2026-12-06',done:false}],shopping:[]},care:{room:{person:'m',name:'Mila',style:'child',sleep:'19:30',winddown:30,help:true,eink:false,wake_today:'00:01',wake_tomorrow:'06:45',date:'2026-12-06',call:null,medicines:[]}}});
  await page.locator('main.child-dashboard').waitFor();await page.locator('.child-medicine').waitFor();assert.match(await page.locator('.child-medicine').innerText(),/Vitamin D/);assert.doesNotMatch(await page.locator('.child-medicine').innerText(),/Allerg/);await noOverflow(page);
  await page.locator('.child-room-start').click();await page.locator('.wall.is-room .room-clock').waitFor();await noOverflow(page);
  await page.locator('.wall-exit').click();await page.locator('main.child-dashboard').waitFor();
  await page.evaluate(()=>{const p=window.panel;p.startWall('p')});assert.equal(await page.locator('.wall').count(),0,'not for another person');
  assert.deepEqual(errors,[]);
 }finally{await page.close()}
});

for(const lang of ['de','en'])await test(lang+' 0.89 widgets for medicines, reminders, rooms, recipes, meals, inventory, vehicles and who does what',async()=>{
 const page=await browser.newPage({viewport:{width:1024,height:900}}),errors=[],de=lang==='de',tr=(a,b)=>de?a:b;page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{window.sizeErrors=[];addEventListener('error',e=>window.sizeErrors.push(e.message))});
 const ids=['medicine','reminders','approvals','balance','meal-week','recipe-idea','rooms','inventory','vehicles'];
 try{
  await page.clock.install({time:new Date('2026-12-06T08:30:00+01:00')});
  await page.goto(url);const row=x=>({task:'t',description:'',room_id:'k',room_name:tr('Küche','Kitchen'),room_ids:['k'],room_names:[tr('Küche','Kitchen')],person:'p',person_name:'Alex',minutes:10,done:false,priority:'normal',project:'',checklist:[],checklist_done:[],date:'2026-12-06',...x});
  const rows=[row({id:'a',name:tr('Spülmaschine ausräumen','Empty dishwasher')}),row({id:'b',name:tr('Zimmer aufräumen','Tidy room'),room_ids:['z'],room_names:[tr('Kinderzimmer','Child’s room')],person:'m',person_name:'Mila',review_pending:true})];
  await careHousehold(page,lang,{data:{rows,rooms:[{id:'k',name:tr('Küche','Kitchen')},{id:'z',name:tr('Kinderzimmer','Child’s room')}],recipe_count:2,household_reminders:[{id:'q',title:tr('Paket abholen','Collect parcel'),date:'2026-12-06',time:'18:00',note:'',done:false,repeat:'none',snooze_date:'',version:1}],household_timers:[],
   inventory:[{id:'i',name:tr('Waschmaschine','Washing machine'),category:'appliance',warranty_until:'2027-01-20',care:[],parts:[],documents:[],room_id:''}],calendar_meals:[{id:'x',date:'2026-12-06',title:tr('Kürbissuppe','Pumpkin soup'),slot:'dinner'}],
   vehicles:[{id:'c',version:1,name:tr('Familienauto','Family car'),fuel:'petrol',unit:'l',odometer:45210,fuelings:[],fueling_count:0,services:[{id:'s',title:tr('Hauptuntersuchung','Inspection'),next_date:'2026-12-20',state:'soon'}]}],
   statistics:{1:fixture.statistics?.[1],4:{people:[{id:'p',name:'Alex',planned:90},{id:'m',name:'Mila',planned:30}]},12:fixture.statistics?.[12]},tasks:[{...(fixture.tasks?.[0]||{}),id:'t',name:'x',reviewer:'p'}]}});
  await page.evaluate(ids=>{const p=window.panel;p.data.preferences={...p.data.preferences,vehicles_enabled:true,inventory_enabled:true,maintenance_enabled:true,recipes_enabled:true,meals_enabled:true};const mk=size=>ids.map(id=>({id,size}));p.dashboardLayout={...p.dashboardLayout,studio:{desktop:mk('m'),tablet:mk('m'),mobile:mk('m')}};p.render()},ids);
  await page.locator('.studio-widget[data-studio-id=recipe-idea] .studio-action').first().waitFor();const box=id=>page.locator('.studio-widget[data-studio-id="'+id+'"]');
  assert.deepEqual((await page.locator('.studio-widget').evaluateAll(n=>n.map(x=>x.dataset.studioId))).filter(x=>ids.includes(x)),ids);
  assert.match(await box('medicine').innerText(),/Vitamin D/);assert.match(await box('approvals').innerText(),/Mila/);assert.match(await box('balance').innerText(),/75 %[\s\S]*25 %/);assert.match(await box('rooms').innerText(),de?/Küche/:/Kitchen/);
  assert.match(await box('inventory').innerText(),/2027/);assert.match(await box('vehicles').innerText(),de?/Hauptuntersuchung/:/Inspection/);assert.match(await box('meal-week').innerText(),de?/Kürbissuppe/:/Pumpkin soup/);
  await noOverflow(page);await shoot(page,lang+'-studio-modules',{fullPage:true});
  const idea=()=>box('recipe-idea').locator('.studio-metric strong').textContent(),before=await idea();await box('recipe-idea').getByRole('button',{name:tr('Andere Idee','Another idea')}).click();assert.notEqual(await idea(),before);
  await box('reminders').getByRole('button',{name:tr('Erledigt: ','Done: ')}).click();await page.waitForFunction(()=>window.careCalls.some(x=>x.action==='reminder_done'&&x.id==='q'));
  // Small cards keep their titles whole.
  await page.evaluate(()=>{const p=window.panel;for(const k of Object.keys(p.dashboardLayout.studio))p.dashboardLayout.studio[k]=p.dashboardLayout.studio[k].map(x=>({...x,size:'s'}));p.render()});
  for(const width of [320,390,1024]){await page.setViewportSize({width,height:844});
   // The grid follows the new size one frame later. Measuring before that sees the old columns in the new window.
   await page.waitForFunction(device=>window.panel.shadowRoot.querySelector('.studio-grid')?.dataset.studioDevice===device,width<768?'mobile':'desktop');
   await noOverflow(page);assert.deepEqual(await page.locator('.studio-widget h3').evaluateAll(n=>n.filter(x=>x.scrollWidth>x.clientWidth+1).map(x=>x.textContent)),[])}
  // Safari reports a redraw inside a size observer as a page error, Chromium only as a window error.
  assert.deepEqual(await page.evaluate(()=>window.sizeErrors),[]);assert.deepEqual(errors,[]);
 }finally{await page.close()}
});

// 0.89.5: currency and units follow Home Assistant or the own choice, on every page and without touching stored values.
for(const lang of ['de','en','fr'])await test(lang+' 0.89.5 currency and vehicle units',async()=>{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true}),errors=[];page.on('pageerror',e=>errors.push(String(e)));const de=lang==='de';
 try{
  await openSettingsPanel(page,lang,{vehicles_enabled:true,shopping_budget_enabled:true});
  await page.locator('[data-settings-search]').fill(de?'gallonen':'gallons');await page.locator('.settings-result:visible').first().click();
  const units=page.locator('[data-pref="units"]'),currency=page.locator('[data-pref="currency"]');await units.waitFor();
  assert.equal(await units.inputValue(),'');assert.equal(await currency.inputValue(),'');
  assert.equal(await units.locator('option').first().textContent(),'Home Assistant (km)');
  const names=await currency.locator('option').allTextContents();assert.ok(names.length>60);
  assert.ok(names.includes({de:'Schwedische Krone (SEK)',en:'Swedish Krona (SEK)',fr:'couronne suédoise (SEK)'}[lang]),names.join());assert.ok(names.some(x=>x.endsWith('(AUD)')));
  await noOverflow(page);
  const box=await units.evaluate(n=>{const a=n.closest('label').getBoundingClientRect(),b=n.getBoundingClientRect(),c=n.closest('label').nextElementSibling.getBoundingClientRect(),o=n.getRootNode().querySelector('[data-pref="currency"]').getBoundingClientRect();return {height:b.height,width:b.width,left:b.left,other:o.width,otherLeft:o.left,gap:c.top-a.bottom,above:a.top-n.getRootNode().querySelector('[data-pref="currency"]').closest('.setting-choice').getBoundingClientRect().bottom}});
  assert.ok(box.height>=44&&box.gap>=8&&box.above>=20&&Math.abs(box.width-box.other)<1&&Math.abs(box.left-box.otherLeft)<1,JSON.stringify(box));
  if(process.env.ALLTAGSHUB_CAPTURE==='1'&&lang!=='fr'){await page.evaluate(()=>{const root=window.panel.shadowRoot;root.querySelectorAll('.is-found').forEach(n=>n.classList.remove('is-found'));root.activeElement?.blur();root.querySelector('[data-pref="currency"]').scrollIntoView({block:'center'})});await page.screenshot({path:new URL('../assets/screenshots/'+lang+'-currency-units.png',import.meta.url).pathname,animations:'disabled'})}
  await units.selectOption('us');await currency.selectOption('USD');
  await page.locator('[data-action="save"]:visible').first().click();await page.waitForFunction(()=>window.calls.some(v=>v.payload?.action==='configure'));
  const saved=await page.evaluate(()=>window.calls.find(v=>v.payload?.action==='configure').payload.preferences);assert.deepEqual([saved.units,saved.currency],['us','USD']);
  assert.deepEqual(errors,[]);
 }finally{await page.close()}
});
for(const lang of ['de','en','fr'])await test(lang+' 0.89.5 vehicles in miles and gallons',async()=>{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true}),errors=[];page.on('pageerror',e=>errors.push(String(e)));const de=lang==='de',decimal=x=>de?x.replace('.',','):x;
 try{
  await openSettingsPanel(page,lang,{vehicles_enabled:true},{'sensor.car':{state:'20000',attributes:{unit_of_measurement:'mi',friendly_name:'Odometer'}}});
  await page.evaluate(()=>{
   const p=window.panel;p.hass={...p.hass,config:{...p.hass.config,currency:'USD',country:'US',unit_system:{length:'mi'}}};
   p.data.vehicles=[{id:'car',version:1,name:'Car',plate:'',fuel:'petrol',unit:'l',odometer_entity:'sensor.car',finance:false,start_odometer:10001,spritmonitor:{},odometer:32000,average_per_100:8,year_cost_cents:13100,average_price_cents:100,fueling_count:2,
    fuelings:[{id:'f2',version:1,date:'2026-11-20',odometer:32001,quantity:40.01,price_cents:4000,fill:'full',station:'',note:'',synced:false,per_100:8,details:{trip:500.5}},{id:'f1',version:1,date:'2026-11-01',odometer:31500,quantity:41,price_cents:4200,fill:'first',station:'',note:'',synced:false}],
    services:[{id:'s1',version:1,title:'Service',interval_months:12,interval_km:15001,last_date:'2026-01-10',last_odometer:18001,next_date:'',next_odometer:33002,note:'',state:'soon',days_left:null,km_left:900}]}];
   const cars=structuredClone(p.data.vehicles);window.answer=(v,data)=>{data.vehicles=structuredClone(cars);if(v.type.endsWith('/change'))return structuredClone(data)};
  });
  await route(page,'vehicles');const view=page.locator('.vehicles-view');await view.waitFor();const text=(await view.innerText()).replace(/\u00a0|\u202f/g,' ');
  for(const part of [/20[., ]000 mi/,/29[.,]4 mpg/,/3[.,]79/,/\/gal/,/10[.,]57 gal/])assert.match(text,part);
  assert.doesNotMatch(text,/\d km|l\/100|€|\d l\b/);await noOverflow(page);
  const last=()=>page.evaluate(()=>window.calls.filter(v=>/^(fuel|vehicle)_/.test(v.payload?.action||'')).at(-1)?.payload);
  const save=async action=>{await page.locator('.vehicle-editor .vehicle-actions .active').click();await page.waitForFunction(a=>window.calls.some(v=>v.payload?.action===a),action);return last()};
  // Opening and saving keeps the stored kilometres and litres to the last digit.
  await page.locator('.vehicle-log .vehicle-row button').first().click();let sent=await save('fuel_edit');
  assert.deepEqual([sent.odometer,sent.quantity,sent.details.trip],[32001,40.01,500.5]);
  await page.locator('.vehicle-services .vehicle-row-actions button').last().click();sent=await save('vehicle_service_edit');
  assert.deepEqual([sent.interval_km,sent.last_odometer,sent.next_odometer],[15001,18001,33002]);
  await page.locator('.vehicle-card .head button').first().click();sent=await save('vehicle_edit');assert.equal(sent.start_odometer,10001);
  // A new entry starts with the sensor in miles and is stored in kilometres and litres.
  await page.locator('.vehicles-view,.module-head,main').getByRole('button',{name:de?'+ Tankung':lang==='fr'?/\+ /:'+ Fuel up'}).first().click();const editor=page.locator('.vehicle-editor');await editor.waitFor();
  const numbers=editor.locator('.vehicle-fields').first().locator('input');assert.equal(await numbers.nth(1).inputValue(),'20000');
  await numbers.nth(1).fill('20100');await numbers.nth(2).fill(decimal('10.5'));await numbers.nth(3).fill(decimal('$36.75'));sent=await save('fuel_add');
  assert.deepEqual([sent.odometer,sent.quantity,sent.price_cents],[32348,39.747,3675]);
  assert.deepEqual(errors,[]);
 }finally{await page.close()}
});

for(const [lang,currency,sign] of [['de','SEK',/SEK|kr/],['en','AUD',/A?\$/]])await test(lang+' 0.89.5 no euro sign is left in '+currency,async()=>{
 const page=await browser.newPage({viewport:{width:1280,height:900}}),errors=[];page.on('pageerror',e=>errors.push(String(e)));
 try{
  const on=Object.fromEntries(['vehicles','finance','family','inventory','maintenance','pantry','projects','shopping_budget','recipes','medicines','allowance'].map(k=>[k+'_enabled',true]));
  await openSettingsPanel(page,lang,on);
  await page.evaluate(currency=>{const p=window.panel;p.hass={...p.hass,config:{...p.hass.config,currency}};p.startDemo()},currency);await page.waitForFunction(()=>window.panel.demoActive&&!window.panel.busy);
  const found=[];let shown=false;
  for(const tab of ['dashboard','calendar','tasks','shopping','pantry','meals','maintenance','projects','challenges','rewards','family','finance']){
   await demoRoute(page,tab);
   const text=await page.evaluate(()=>{const root=window.panel.shadowRoot;for(const d of root.querySelectorAll('main details'))d.open=true;const main=root.querySelector('main').cloneNode(true);main.querySelectorAll('style').forEach(n=>n.remove());return main.textContent+[...root.querySelectorAll('main [aria-label],main [placeholder]')].map(n=>(n.getAttribute('aria-label')||'')+' '+(n.placeholder||'')).join('\n')});
   const euro=text.match(/.{0,30}(?:€|\bEUR\b|\b[Ee]uros?\b).{0,20}/);if(euro)found.push(tab+': '+euro[0]);shown||=sign.test(text)&&/\d[.,]\d\d/.test(text);
  }
  assert.deepEqual(found,[]);assert.ok(shown,'amounts are shown in '+currency);assert.deepEqual(errors,[]);
 }finally{await page.close()}
});

// Everyday examples for the README pictures: prices of a household and one car in two countries. Fictional like every fixture.
for(const lang of ['de','en'])await test(lang+' 0.89.5 price and vehicle stories',async()=>{
 const page=await browser.newPage({viewport:{width:430,height:1000},hasTouch:true,isMobile:true,deviceScaleFactor:2}),errors=[],de=lang==='de';page.on('pageerror',e=>errors.push(String(e)));
 try{
  await openSettingsPanel(page,lang,{vehicles_enabled:true});
  await page.evaluate(de=>{
   const names=de?['Butter','Kaffee','Käse','Vollmilch','Äpfel','Brot','Nudeln']:['Butter','Coffee','Cheese','Whole milk','Apples','Bread','Pasta'];
   const items=names.map((name,i)=>({name,count:14-i,cents:6400-i*640,unit:'g',quantity:500,per_unit:[956,1398,1190,119,249,398,196][i],stores:[de?'Markt am Park':'Park Market'],last:'2026-11-27',price_unit:'g',prices:[{store:de?'Markt am Park':'Park Market',points:i?[{date:'2026-11-27',cents:[0,1398,1190,119,249,398,196][i]}]:[['2026-01-16',756],['2026-03-06',796],['2026-05-15',876],['2026-07-10',836],['2026-09-04',916],['2026-11-27',956]].map(([date,cents])=>({date,cents}))},...(i?[]:[{store:de?'Hofladen':'Farm shop',points:[{date:'2026-10-02',cents:1036}]}])]}));
   window.answer=(v,data)=>{
    data.vehicles=window.cars||[];data.shopping_budget={month:'2026-11',spent_cents:42660,budget_cents:50000,remaining_cents:7340,entries:[],count:8};
    if(v.type.endsWith('/dashboard')&&v.payload?.op==='stats'){const n=v.payload.months;return {months:n,spent_cents:128640,refund_cents:0,count:24,average_cents:5360,receipts:21,monthly:Array.from({length:n},(_,i)=>({month:'2026-'+String(12-n+i).padStart(2,'0'),cents:[41200,44780,42660][i%3]})),stores:[{name:de?'Markt am Park':'Park Market',count:17,cents:94210,average_cents:5542},{name:de?'Hofladen':'Farm shop',count:7,cents:34430,average_cents:4919}],items,item_count:7,purchases:[{id:'b',date:'2026-11-27',store:de?'Markt am Park':'Park Market',cents:6385,adjustment:0,lines:[{name:names[0],quantity:250,unit:'g',cents:239}]}]}}
    if(v.type.endsWith('/change'))return structuredClone(data);
   };
  },de);
  await page.evaluate(()=>{window.panel.data.shopping_budget={month:'2026-11',spent_cents:42660,budget_cents:50000,remaining_cents:7340,entries:[],count:8};window.panel.render()});
  await route(page,'shopping');const box=page.locator('.shopping-stats');await box.waitFor();await box.locator(':scope>summary').click();
  const course=box.locator('.shopping-stats-price');await course.first().waitFor();assert.equal(await course.count(),1,'only an article with a new price opens');
  await course.locator(':scope>summary').click();await course.locator('.fuel-chart svg').waitFor();
  await box.locator('.shopping-stats-facts').evaluate(x=>window.scrollTo(0,x.getBoundingClientRect().top+scrollY-150));await shoot(page,lang+'-prices-overview');
  await course.evaluate(x=>window.scrollTo(0,x.getBoundingClientRect().top+scrollY-150));await shoot(page,lang+'-prices-article');
  await page.evaluate(de=>{
   const dates=['2026-11-20','2026-10-24','2026-09-26','2026-08-29','2026-07-25','2026-06-27','2026-05-30','2026-04-25','2026-03-28','2026-02-28'],used=[7.1,6.8,6.4,6.2,6.1,6.3,6.5,6.9,7.3,7.6];
   const fuelings=dates.map((date,i)=>({id:'f'+i,version:1,date,odometer:42180-i*640,quantity:Math.round(used[i]*64)/10,price_cents:Math.round(used[i]*6.4*(178-i%4*3)),fill:'full',station:i%2?'':'Shell',note:'',synced:false,per_100:used[i]}));
   window.cars=[{id:'car',version:1,name:de?'Familienauto':'Family car',plate:'',fuel:'petrol',unit:'l',odometer_entity:'',finance:false,spritmonitor:{},odometer:42180,average_per_100:6.7,year_cost_cents:fuelings.reduce((n,x)=>n+x.price_cents,0),average_price_cents:174,fueling_count:10,fuelings,services:[{id:'s1',version:1,title:'Service',interval_months:12,interval_km:15000,last_date:'2026-03-10',last_odometer:32000,next_date:'2027-03-10',next_odometer:47000,note:'',state:'ok',days_left:110,km_left:4820}]}];
   window.panel.data.vehicles=structuredClone(window.cars);
  },de);
  for(const [name,config,seen] of [['chf',{currency:'CHF',country:'CH',unit_system:{length:'km'}},/CHF[\s\S]*l\/100 km|l\/100 km[\s\S]*CHF/],['usd',{currency:'USD',country:'US',unit_system:{length:'mi'}},/mpg[\s\S]*\$/]]){
   await page.evaluate(config=>{const p=window.panel;p.hass={...p.hass,config:{...p.hass.config,...config}};p.render()},config);
   await route(page,'vehicles');await page.locator('.fuel-chart svg').waitFor();assert.match(await page.locator('.vehicles-view').innerText(),seen);await page.evaluate(()=>window.scrollTo(0,0));await shoot(page,lang+'-vehicles-'+name);
  }
  assert.deepEqual(errors,[]);
 }finally{await page.close()}
});

// The frame around the magnifier and the field is the focus ring. The field itself must not add a second one.
for(const scheme of ['light','dark'])await test('recipe search shows a single focus ring '+scheme,async()=>{
 const page=await browser.newPage({viewport:{width:1100,height:800},colorScheme:scheme});
 try{
  await openSettingsPanel(page,'de',{recipes_enabled:true});await page.evaluate(()=>{window.panel.data.recipes=[{id:'r',name:'Pfannkuchen',ingredients:[],instructions:'',tags:[]}];window.panel.render()});
  await route(page,'recipes');const field=page.locator('.recipe-search-field'),input=field.locator('input');await input.click();
  const rings=()=>field.evaluate(n=>{const i=n.querySelector('input'),f=getComputedStyle(n),g=getComputedStyle(i);return {frame:f.outlineStyle!=='none'&&parseFloat(f.outlineWidth),field:g.outlineStyle==='none'?0:parseFloat(g.outlineWidth),shadow:g.boxShadow,border:parseFloat(g.borderTopWidth)}});
  const mouse=await rings();assert.ok(mouse.frame>=2,'the frame shows the focus');assert.deepEqual([mouse.field,mouse.shadow,mouse.border],[0,'none',0]);
  await input.press('Shift+Tab');await page.keyboard.press('Tab');const keys=await rings();assert.ok(keys.frame>=2);assert.equal(keys.field,0);
  if(process.env.LOOK)await page.screenshot({path:process.env.LOOK+scheme+'.png',clip:{x:0,y:0,width:1100,height:500}});
 }finally{await page.close()}
});

// The new look is a second appearance of the same pages: off by default, per browser, and nothing may get lost in it.
const lookData={tasks:[{id:'a',name:'Spülmaschine',minutes:10,enabled:true},{id:'b',name:'Müll',minutes:5,enabled:true}],preferences:{recipes_enabled:true,meals_enabled:true,pantry_enabled:true,maintenance_enabled:true,projects_enabled:true,inventory_enabled:true,vehicles_enabled:true}};
const lookFinance={totals:{booked:{income:320000,expense:185000,balance:135000},planned:{income:0,expense:0,balance:0}},total:2,rows:[{id:'e1',amount:6480,direction:'expense',status:'booked',date:'2026-11-27',category:'Lebensmittel',note:'Wochenmarkt'},{id:'e2',amount:3200,direction:'expense',status:'booked',date:'2026-11-24',category:'Freizeit',note:'Schwimmbad'}]};
const actions=page=>page.evaluate(()=>[...new Set([...window.panel.shadowRoot.querySelectorAll('header [data-action],main [data-action],main [data-experience-action],main [data-family-action],main form,main select')].map(n=>n.localName==='form'?'form '+(n.name||n.dataset.form||''):n.localName==='select'?'select '+(n.getAttribute('aria-label')||n.name||''):n.dataset.action||n.dataset.experienceAction||n.dataset.familyAction))].sort());
for(const lang of ['de','en'])await test(lang+' 0.91 new look is off by default, belongs to this browser and can be switched back',async()=>{
 const page=await browser.newPage({viewport:{width:390,height:844}});
 try{
  await openHost077(page,lang,{data:lookData});const de=lang==='de',tryIt=de?'Neues Design testen':'Try the new look',back=de?'Bisheriges Design':'Previous look';
  const look=()=>page.evaluate(()=>window.panel.getAttribute('data-look'));assert.equal(await look(),null);assert.equal(await page.locator('.look-home').count(),0);
  await page.locator('.header-more>summary').click();await page.getByRole('button',{name:tryIt,exact:true}).or(page.getByRole('menuitem',{name:tryIt,exact:true})).first().click();
  assert.equal(await look(),'new');await page.locator('.look-home .look-house svg').waitFor();
  assert.equal(await page.evaluate(()=>window.calls.filter(v=>/change|save/.test(v.type)||v.payload?.action==='save').length),0,'the choice stays in the browser');
  await page.evaluate(()=>window.panel.render());assert.equal(await look(),'new');assert.equal(await page.locator('.look-home').count(),1);await noOverflow(page);
  await page.locator('.header-more>summary').click();await page.getByRole('button',{name:back,exact:true}).or(page.getByRole('menuitem',{name:back,exact:true})).first().click();
  assert.equal(await look(),null);assert.equal(await page.locator('.look-home,.look-house').count(),0);
  // The same switch sits next to the colours in the settings.
  await page.evaluate(()=>window.panel.openSettings('edit-general'));const choice=page.locator('.look-choice');await choice.waitFor({state:'attached'});assert.equal(await choice.count(),1);
  assert.deepEqual(page.pageErrors077,[]);
 }finally{await page.close()}
});
for(const [width,scheme] of [[390,'light'],[1280,'dark']])await test('0.91 every page keeps its functions in the new look '+width+' '+scheme,async()=>{
 const page=await browser.newPage({viewport:{width,height:844},colorScheme:scheme});
 try{
  await openHost077(page,'de',{data:lookData,finance:lookFinance});await page.addScriptTag({path:new URL('../node_modules/axe-core/axe.min.js',import.meta.url).pathname});
  const show=async(key,value)=>{await page.evaluate(([key,value])=>{if(value)localStorage.setItem('alltagshub:look:v1',value);else localStorage.removeItem('alltagshub:look:v1');window.panel.tab=key;window.panel.render()},[key,value]);await page.waitForFunction(()=>!window.panel.busy);await page.waitForTimeout(150)};
  for(const key of ['dashboard','my-tasks','week','shopping','meals','recipes','pantry','maintenance','projects','inventory','vehicles','finance','family','challenges','rewards','stats','search']){
   await show(key,'');const before=await actions(page);await show(key,'new');const after=await actions(page);
   assert.deepEqual(before.filter(x=>!after.includes(x)),[],key+' lost a function');await noOverflow(page);
   const bad=await page.evaluate(async()=>(await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa']}})).violations.filter(v=>!['document-title','html-has-lang'].includes(v.id)).map(v=>v.id+' '+v.nodes.slice(0,2).map(n=>n.target.flat().at(-1)+' '+n.failureSummary.slice(0,160))));
   assert.deepEqual(bad,[],key);
  }
  assert.deepEqual(page.pageErrors077,[]);
 }finally{await page.close()}
});
for(const lang of ['de','en'])await test(lang+' 0.91 finances and family show the important part first',async()=>{
 const page=await browser.newPage({viewport:{width:390,height:844}}),de=lang==='de';
 try{
  await openHost077(page,lang,{data:lookData,finance:lookFinance});await page.evaluate(()=>localStorage.setItem('alltagshub:look:v1','new'));
  await page.evaluate(()=>window.panel.render());await page.evaluate(de=>{const p=window.panel,today=p.data.today,row=(id,name,done)=>({id,task_id:id,name,date:today,done,minutes:10,person:'p',person_name:'Alex',checklist:[],checklist_done:[]});p.data.rows=[row('a',de?'Frühstück wegräumen':'Clear breakfast',true),row('b',de?'Wäsche aufhängen':'Hang up laundry',true),row('c',de?'Müll rausbringen':'Take out the rubbish',false),row('d',de?'Hausaufgaben ansehen':'Look at homework',false)];p.render()},de);await page.locator('.look-home').waitFor();await page.waitForTimeout(200);await shoot(page,lang+'-look-today');
  await route(page,'finance');const band=page.locator('.look-band');await band.waitFor();assert.match(await band.innerText(),de?/bleiben bis Monatsende/:/left until the end of the month/);assert.match(await band.innerText(),/1[.,]350/);
  const fold=page.locator('.look-fold').first();assert.equal(await fold.evaluate(n=>n.open),false);await fold.locator(':scope>summary').click();assert.equal(await fold.evaluate(n=>n.open),true);
  await page.evaluate(()=>window.panel.render());assert.equal(await page.locator('.look-fold').first().evaluate(n=>n.open),true,'an opened row stays open');
  await page.locator('.look-fold').first().locator(':scope>summary').click();await page.evaluate(()=>window.scrollTo(0,0));await shoot(page,lang+'-look-finance');
  await noOverflow(page);assert.deepEqual(page.pageErrors077,[]);
 }finally{await page.close()}
});
for(const lang of ['de','en'])await test(lang+' 0.91 children see one task first and the house lights up',async()=>{
 const page=await browser.newPage({viewport:{width:390,height:844}});
 try{
  await openHost077(page,lang);
  await page.evaluate(de=>{const p=window.panel,today=p.data.today;localStorage.setItem('alltagshub:look:v1','new');p.data={...p.data,access:{role:'child',restricted:true,managed:false,others:false,person_id:'p',display_name:'Mila',actions:['toggle','checklist_toggle'],child_dashboard:'adventure'},tasks:[{id:'b',name:de?'Bett machen':'Make bed',date:today,done:true},{id:'one',name:de?'Zähne putzen':'Brush teeth',date:today,done:false},{id:'c',name:de?'Tisch decken':'Set the table',date:today,done:false}],shopping:[],personal_week:{done:3,total:7}};p.tab='dashboard';window.toggled=[];
   p.request=async(type,v)=>{if(v?.action!=='toggle')return p.data;window.toggled.push(v.id);const next=structuredClone(p.data);next.tasks.find(x=>x.id===v.id).done=v.done;return next};p.render()},lang==='de');
  const now=page.locator('.look-now');await now.waitFor();assert.equal(await now.count(),1);assert.match(await now.innerText(),lang==='de'?/Zähne putzen/:/Brush teeth/);
  assert.ok((await now.boundingBox()).y<700,'the first task is visible without scrolling');await shoot(page,lang+'-look-child');
  const lit=()=>page.locator('.look-scene .kid-scene').innerHTML();const before=await lit();
  await now.locator('[data-action="access-task-toggle"]').first().click();await page.waitForFunction(()=>window.toggled.length===1&&!window.panel.accessWorking);
  assert.deepEqual(await page.evaluate(()=>window.toggled),['one']);assert.match(await page.locator('.look-now').innerText(),lang==='de'?/Tisch decken/:/Set the table/);assert.notEqual(await lit(),before);
  for(const width of [320,844]){await page.setViewportSize({width,height:800});await noOverflow(page)}
  assert.deepEqual(page.pageErrors077,[]);
 }finally{await page.close()}
});

// Everything on a page shares one left and one right edge, with the same gap between the panels.
for(const width of [320,390,1180])await test('0.91 one edge and one gap on every page '+width,async()=>{
 const page=await browser.newPage({viewport:{width,height:844}});
 try{
  await openHost077(page,'de',{data:lookData,finance:lookFinance});await page.evaluate(()=>{localStorage.setItem('alltagshub:look:v1','new');window.panel.render()});
  for(const key of ['dashboard','my-tasks','week','shopping','meals','recipes','pantry','maintenance','projects','vehicles','finance','challenges','stats','notifications','search']){
   await page.evaluate(key=>{window.panel.tab=key;window.panel.render()},key);await page.waitForFunction(()=>!window.panel.busy);await page.waitForTimeout(120);
   const bad=await page.evaluate(()=>{
    const root=window.panel.shadowRoot,main=root.querySelector('main'),phone=innerWidth<740,out=[],box=n=>n.getBoundingClientRect(),shown=n=>n.checkVisibility()&&box(n).width>0;
    const probe=document.createElement('i');probe.style.color='var(--surface)';main.append(probe);const paper=getComputedStyle(probe).color;probe.remove();
    const all=[...main.querySelectorAll('section,details,div')].filter(n=>shown(n)&&getComputedStyle(n).backgroundColor===paper&&box(n).width>240&&!n.closest('nav,.segmented,aside.workspace-sidebar')),panels=all.filter(n=>!all.some(o=>o!==n&&o.contains(n))).sort((a,b)=>box(a).top-box(b).top),name=n=>n.localName+'.'+n.className;
    if(!root.querySelector('header .brand').checkVisibility({visibilityProperty:true}))out.push('no name in the header');
    const title=main.querySelector('.pageintro h2,.look-home h2');if(phone&&title&&Math.abs(box(title).left-16)>1)out.push('title at '+box(title).left);
    for(const n of panels){if(phone&&(Math.abs(box(n).left)>1||Math.abs(box(n).right-innerWidth)>1))out.push(name(n)+' reaches '+box(n).left+' to '+box(n).right);
     const head=n.querySelector('h2,h3');if(phone&&head&&shown(head)&&!head.closest('details,[class*=empty],[class*=hero],.market-head,.recipe-card,.year-card')&&box(head).left<60&&Math.abs(box(head).left-16)>1)out.push(name(n)+' heading at '+box(head).left)}
    for(let i=1;i<panels.length;i++){const gap=box(panels[i]).top-box(panels[i-1]).bottom;if(Math.abs(box(panels[i]).left-box(panels[i-1]).left)<2&&gap>1&&gap<26&&Math.abs(gap-(phone?8:12))>1.5)out.push('gap '+gap+' above '+name(panels[i]))}
    return out});
   assert.deepEqual(bad,[],key);
  }
  assert.deepEqual(page.pageErrors077,[]);
 }finally{await page.close()}
});
// Every page starts alike: title, at most one main action, then the three dots at the far right. Rare actions wait in there.
for(const width of [320,393,1180])await test('0.91 every page has the same head '+width,async()=>{
 const page=await browser.newPage({viewport:{width,height:844}});
 try{
  await openHost077(page,'de',{data:lookData,finance:lookFinance});await page.evaluate(()=>{localStorage.setItem('alltagshub:look:v1','new');window.panel.render()});
  const seen={};
  for(const key of ['my-tasks','week','shopping','meals','recipes','pantry','maintenance','projects','inventory','vehicles','finance','stats','notifications','search']){
   await page.evaluate(key=>{window.panel.tab=key;window.panel.render()},key);await page.waitForFunction(()=>!window.panel.busy);await page.waitForTimeout(120);
   seen[key]=await page.evaluate(()=>{
    const main=window.panel.shadowRoot.querySelector('main'),b=n=>n.getBoundingClientRect(),head=main.querySelector('.pageintro.look-head');const h2=head.querySelector('h2'),range=document.createRange();range.selectNodeContents(h2);
    const line=range.getClientRects()[0],dots=[...head.querySelectorAll('.row-more>summary,.calendar-more-menu>summary')].filter(n=>n.checkVisibility()),mid=r=>r.top+r.height/2,shown=[...main.querySelectorAll('.metrics')].filter(n=>n.checkVisibility()&&n.matches('.look-tally'));
    return {dots:dots.length,right:Math.round(innerWidth-b(dots[0]).right),level:Math.abs(mid(line)-mid(b(dots[0])))<3,top:Math.round(mid(line)),gear:[...main.querySelectorAll('.page-studio-customize')].filter(n=>n.checkVisibility()).length,zeros:shown.filter(n=>[...n.querySelectorAll('b')].every(x=>/^0\D*$/.test(x.textContent.trim()))).length,tall:shown.filter(n=>b(n).height>(innerWidth<360?80:60)).length};
   });
  }
  const first=seen['my-tasks'];
  for(const [key,x] of Object.entries(seen))assert.deepEqual({key,dots:x.dots,right:x.right,level:x.level,top:Math.abs(x.top-first.top)<=1,gear:x.gear,zeros:x.zeros,tall:x.tall},{key,dots:1,right:first.right,level:true,top:true,gear:0,zeros:0,tall:0});
  assert.deepEqual(page.pageErrors077,[]);
 }finally{await page.close()}
});
// Beside the main action nothing floats around as a grey button. It is a row: name on the left, arrow on the right.
await test('0.91 further actions are rows and settings explain themselves',async()=>{
 const page=await browser.newPage({viewport:{width:393,height:844}});
 try{
  await openHost077(page,'de',{data:lookData});await page.evaluate(()=>{localStorage.setItem('alltagshub:look:v1','new');window.panel.tab='meals';window.panel.render()});
  await page.locator('.meal-templates').waitFor();
  const rows=await page.evaluate(()=>{const main=window.panel.shadowRoot.querySelector('main'),clear='rgba(0, 0, 0, 0)';return [...main.querySelectorAll('.meal-templates button,.ingredient-panel .experience-journey button')].map(n=>{const r=n.getBoundingClientRect(),s=getComputedStyle(n);return {text:n.textContent.trim(),ok:Math.round(r.left)===16&&Math.round(r.right)===innerWidth-16&&r.height>=44&&s.backgroundColor===clear}})});
  assert.ok(rows.length>=2,JSON.stringify(rows));assert.deepEqual(rows.filter(x=>!x.ok),[]);
  await page.evaluate(()=>{window.panel.draft=null;window.panel.openSettings('edit-general')});
  const info=await page.evaluate(()=>{const main=window.panel.shadowRoot.querySelector('main');for(const d of main.querySelectorAll('.settings-area,.settings-group'))d.open=true;return {buttons:[...main.querySelectorAll('.setting-info>button')].filter(n=>n.checkVisibility()).length,texts:[...main.querySelectorAll('.setting-info>p')].filter(n=>n.checkVisibility()).length}});
  assert.equal(info.buttons,0);assert.ok(info.texts>0);await noOverflow(page);
  const tiles=await page.evaluate(()=>[...window.panel.shadowRoot.querySelectorAll('main .appearance-choice')].map(n=>{const r=n.getBoundingClientRect(),a=n.firstElementChild.getBoundingClientRect(),z=[...n.children].filter(x=>x.checkVisibility()&&x.getBoundingClientRect().height).at(-1).getBoundingClientRect();return Math.abs((a.top-r.top)-(r.bottom-z.bottom))}));
  assert.ok(tiles.length>8);assert.deepEqual(tiles.filter(x=>x>4),[],'symbol and name sit in the middle of their tile');
  assert.deepEqual(page.pageErrors077,[]);
 }finally{await page.close()}
});
// The bar on top stays below the clock and battery of a phone.
await test('0.91 header stays below the status bar',async()=>{
 const page=await browser.newPage({viewport:{width:393,height:852}});
 try{
  await openHost077(page,'de',{data:lookData});await page.evaluate(()=>{localStorage.setItem('alltagshub:look:v1','new');document.documentElement.style.setProperty('--safe-area-inset-top','59px');document.body.style.paddingTop='59px';window.panel.tab='my-tasks';window.panel.render();window.panel.style.minHeight='3000px'});
  await page.evaluate(()=>{const s=document.createElement('div');s.style.height='2400px';window.panel.shadowRoot.querySelector('main').append(s);window.scrollTo(0,500)});await page.waitForTimeout(100);
  const at=await page.evaluate(()=>{const h=window.panel.shadowRoot.querySelector('header');return {scrolled:window.scrollY,top:h.getBoundingClientRect().top,shadow:getComputedStyle(h).boxShadow}});
  assert.ok(at.scrolled>300);assert.equal(Math.round(at.top),59);assert.match(at.shadow,/-59px/,'the area behind the clock is covered');
 }finally{await page.close()}
});
// The wall display can be found: a labelled link in the greeting, on a narrow phone an entry behind the three dots.
for(const [width,height] of [[844,390],[393,852]])await test('0.91 wall display starts from the greeting '+width,async()=>{
 const page=await browser.newPage({viewport:{width,height}});
 try{
  await openHost077(page,'de',{data:lookData});await page.evaluate(()=>{localStorage.setItem('alltagshub:look:v1','new');Element.prototype.requestFullscreen=async()=>{};window.panel.render()});
  const home=page.locator('.look-home');await home.waitFor();const link=home.locator('.wall-launch');
  if(width>767){assert.equal((await link.innerText()).trim(),'Wandmodus');assert.equal(await link.evaluate(n=>getComputedStyle(n).backgroundColor),'rgba(0, 0, 0, 0)');assert.ok((await link.boundingBox()).height>=44);await home.locator('.page-more>summary').click();assert.equal(await home.locator('[data-wall-launch]').isVisible(),false);await page.keyboard.press('Escape');await link.click()}
  else{assert.equal(await link.isVisible(),false);assert.equal(await home.locator('.page-more').isVisible(),false,'one row of dots on a phone');const menu=page.locator('.header-more'),entry=menu.locator('[data-look-start]');await menu.locator(':scope>summary').click();assert.deepEqual(await entry.allInnerTexts(),['Wandmodus','Startseite anpassen']);await entry.last().click();await page.locator('.studio-toolbar').waitFor();await page.getByRole('button',{name:'Abbrechen',exact:true}).click();await menu.locator(':scope>summary').click();await entry.first().click()}
  await page.locator('.wall').waitFor();
 }finally{await page.close()}
});
// The child view, too: medicines, messages and every other part start and end where the tasks do.
for(const width of [320,390,820])await test('0.91 child view keeps one edge '+width,async()=>{
 const page=await browser.newPage({viewport:{width,height:844}});
 try{
  await connectedHousehold(page,'de',{role:'child'});await page.evaluate(()=>{localStorage.setItem('alltagshub:look:v1','new');window.panel.render()});await page.locator('.look-kids .chat-entry').first().waitFor();
  const bad=await page.evaluate(()=>{const main=window.panel.shadowRoot.querySelector('main'),head=main.querySelector('.child-tasks h2').getBoundingClientRect(),tasks={left:head.left,right:head.right};
   return [...main.querySelectorAll('section:not(.child-hero) :is(h2,h3,.chat-entry,.medicine-row),section:not(.child-hero)>*')].filter(n=>n.checkVisibility()).filter(n=>{const r=n.getBoundingClientRect();return r.width&&(r.left<tasks.left-1||r.right>tasks.right+1||(n.localName==='h2'&&Math.abs(r.left-tasks.left)>1))}).map(n=>n.localName+'.'+n.className+' '+n.getBoundingClientRect().left+' to '+n.getBoundingClientRect().right)});
  assert.deepEqual(bad,[]);await noOverflow(page);
 }finally{await page.close()}
});
// A menu of the bar above opens over the greeting, not under it.
await test('0.91 menus open above the greeting',async()=>{
 const page=await browser.newPage({viewport:{width:803,height:1000}});
 try{
  await openHost077(page,'de',{data:lookData});await page.evaluate(()=>{localStorage.setItem('alltagshub:look:v1','new');window.panel.render()});await page.locator('.look-home').waitFor();
  assert.equal(await page.locator('.look-home').evaluate(n=>getComputedStyle(n).isolation),'isolate');
  await page.locator('.header-more>summary').click();
  assert.deepEqual(await page.evaluate(()=>{const r=window.panel.shadowRoot;return [...r.querySelectorAll('.header-more button')].filter(n=>n.checkVisibility()).filter(n=>{const b=n.getBoundingClientRect(),top=r.elementFromPoint(b.left+b.width/2,b.top+b.height/2);return !(top===n||n.contains(top))}).map(n=>n.textContent)}),[]);
 }finally{await page.close()}
});
// The greeting keeps its room with an own arrangement, every seasonal decoration and on every width.
for(const [width,lang] of [[320,'de'],[320,'en'],[390,'de'],[390,'en'],[820,'de'],[1280,'en']])await test('0.91 greeting, house and season never collide '+width+' '+lang,async()=>{
 const page=await browser.newPage({viewport:{width,height:844},reducedMotion:'reduce'});
 try{
  await openHost077(page,lang,{data:lookData});
  await page.evaluate(()=>{const p=window.panel,today=p.data.today,row=(id,done)=>({id,task_id:id,name:id,date:today,done,minutes:10,person:'p',person_name:'Alex',checklist:[],checklist_done:[]});localStorage.setItem('alltagshub:look:v1','new');window.lookRows=[row('a',true),row('b',false)];p.hass={...p.hass,user:{...p.hass.user,name:'Maximiliane'}};const w=[{id:'tasks',size:'m'},{id:'shopping',size:'s'},{id:'meals',size:'s'}];const mix=l=>({...l,studio:{desktop:w,tablet:w,mobile:w,kiosk:w}}),ask=p.request.bind(p);p.request=async(kind,x)=>{const r=await ask(kind,x);return kind==='dashboard'&&r?mix(r):r};p.dashboardLayout=mix(p.dashboardLayout||p.dashboardDefault());p.render()});
  const found=[];for(const key of ['','christmas','newyear','winter','easter','summer','autumn','halloween']){
   if(key){await route(page,'edit-general');await page.locator('.local-appearance').evaluate(n=>{n.open=true});await page.locator('[data-color-choice="'+key+'"]').click()}
   await route(page,'dashboard');await page.evaluate(()=>{window.panel.data.rows=structuredClone(window.lookRows);window.panel.render()});await page.locator('.look-home .look-house svg').waitFor();await page.locator('main .studio-grid').waitFor();
   const seen=await page.evaluate(()=>{const r=window.panel.shadowRoot,hero=r.querySelector('.look-home'),b=n=>n.getBoundingClientRect(),h=b(hero),words=[...hero.querySelectorAll('h2,.look-words>p,.studio-customize')].filter(n=>n.checkVisibility()),house=b(hero.querySelector('.look-house>svg')),art=hero.querySelector('.season-art'),hit=(x,y)=>x.left<y.right-1&&y.left<x.right-1&&x.top<y.bottom-1&&y.top<x.bottom-1;
    const range=n=>{const g=document.createRange();g.selectNodeContents(n);return g.getBoundingClientRect()},t=words.map(range),bad=[];
    for(let i=1;i<t.length;i++)if(hit(t[i-1],t[i]))bad.push('text '+i+' overlaps');for(const [i,x] of t.entries())if(hit(x,house))bad.push('text '+i+' runs into the house');
    if(b(words[0]).width<h.width*.7)bad.push('greeting squeezed to '+b(words[0]).width);if(b(words[0]).height>80)bad.push('greeting too tall');if(h.height>300)bad.push('greeting area '+h.height);
    if(art&&art.checkVisibility())for(const [i,x] of t.entries())if(i&&hit(x,b(art)))bad.push('art covers text '+i+' '+[b(art).left,x.right,b(art).width].map(Math.round));
    const grid=r.querySelector('main .studio-grid'),under=[...r.querySelectorAll('main section,main .progress-detail')].filter(n=>n.checkVisibility()&&!grid.contains(n)&&!n.contains(grid)&&b(n).height&&b(n).top>=b(grid).bottom-1).sort((x,y)=>b(x).top-b(y).top)[0];if(under&&b(under).top-b(grid).bottom<7)bad.push('no gap below the arrangement '+under.className);
    if(!hero.querySelector('.lit'))bad.push('no light');return bad.map(x=>(hero.dataset.seasonStage||'')+' '+x)});
   found.push(...seen);await noOverflow(page);
  }
  assert.deepEqual(found,[]);
  assert.deepEqual(page.pageErrors077,[]);
 }finally{await page.close()}
});
// A phone held sideways has little height, so the head of the wall display is one line.
for(const [width,height] of [[844,390],[667,375]])await test('0.91 wall display on a phone held sideways '+width,async()=>{
 const page=await browser.newPage({viewport:{width,height}});
 try{
  await openHost077(page,'de',{data:lookData});
  for(const mode of ['cards','calendar']){
   await page.evaluate(mode=>{Element.prototype.requestFullscreen=async()=>{};const p=window.panel;Object.assign(p.data.preferences,{wall_idle:0,wall_season:true,wall_calendar_view:{mode},wall_profiles:[{id:'a1',name:'Flur',people:null,settings:{}}]});p.wallMode=true;p.render()},mode);
   const top=page.locator('.wall-top');await top.waitFor();const seen=await page.evaluate(()=>{const r=window.panel.shadowRoot,b=n=>n.getBoundingClientRect(),parts=[...r.querySelector('.wall-top').children].filter(n=>n.checkVisibility()).map(b).sort((x,y)=>x.left-y.left);return {height:b(r.querySelector('.wall-top')).height,right:Math.max(...parts.map(x=>x.right)),apart:parts.every((x,i)=>!i||x.left>=parts[i-1].right-1),body:b(r.querySelector('.wall-body')).height}});
   assert.ok(seen.height<=64,mode+' head '+seen.height);assert.ok(seen.right<=width);assert.ok(seen.apart,mode+' parts overlap');assert.ok(seen.body>height*.7,mode+' body '+seen.body);
  }
  assert.deepEqual(page.pageErrors077,[]);
 }finally{await page.close()}
});
// The timetable is drawn from what the real rules answer (tests/timetable_example.py). Both looks, phone and desktop.
const timetableExample=JSON.parse(await readFile(new URL('./fixtures/timetable-example.json',import.meta.url),'utf8'));
const switchLook=async(page,lang)=>{await page.locator('.header-more>summary').click();const name=lang==='de'?'Neues Design testen':'Try the new look';await page.getByRole('button',{name,exact:true}).or(page.getByRole('menuitem',{name,exact:true})).first().click();await page.waitForFunction(()=>window.panel.getAttribute('data-look')==='new')};
const bothLooks=async(page,lang,sizes,check)=>{for(const look of ['','new']){if(look)await switchLook(page,lang);for(const width of sizes){await page.setViewportSize({width,height:900});await check(look,width);await noOverflow(page)}}};
const timetableHousehold=(page,lang,options={})=>careHousehold(page,lang,{role:options.role,data:{today:'2027-01-12',week:'2027-01-11',calendar_week:'2027-01-11',self_person:'p',...(options.role==='child'?{}:{access:{role:'admin',managed:false,restricted:false,others:true,person_id:'p',actions:['toggle','configure','homeoffice_set','homeoffice_tasks','timetable_edit','timetable_change','timetable_work','timetable_work_done']}}),timetables:options.role==='child'?timetableExample[lang].child:timetableExample[lang].timetables,free_days:{school:[],public:[]},...options.data,preferences:{...fixture.preferences,timetable_enabled:true,...options.prefs}}});
for(const lang of ['de','en'])await test(lang+' 0.91 timetable: week, day, changes, tests with study plan, grades and semester',async()=>{
 const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[],de=lang==='de',tr=(a,b)=>de?a:b;page.on('pageerror',e=>errors.push(e.message));
 const view=page.locator('.timetable-view'),named=(root,name)=>root.getByRole('button',{name,exact:true}),last=()=>page.evaluate(()=>window.careCalls.at(-1)),sent=action=>page.waitForFunction(a=>window.careCalls.at(-1)?.action===a&&!window.panel.busy,action),menu=async name=>{await page.locator('.page-more>summary').click();await page.locator('.page-more').getByRole('button',{name,exact:true}).click()};
 const picture=async(name,width,height)=>{await page.setViewportSize({width,height});await page.evaluate(()=>{scrollTo(0,0);for(const x of window.panel.shadowRoot.querySelectorAll('.notice'))x.hidden=true});await shoot(page,lang+'-'+name)};
 try{
  await page.clock.install({time:new Date('2027-01-12T07:30:00+01:00')});await timetableHousehold(page,lang);await route(page,'timetable');
  // Mila's school week. The cancelled last lesson and the day out are changes of single days, the usual week stays.
  await view.locator('[data-tt-plan]').filter({hasText:'Mila'}).click();const mila=timetableExample[lang].timetables.find(x=>x.person==='m'),alex=timetableExample[lang].timetables.find(x=>x.person==='p');
  await view.locator('[data-tt-mode=week]').click();await view.locator('[data-tt-cell]').first().waitFor();assert.match(await view.innerText(),de?/Wandertag/:/Hiking day/);
  await bothLooks(page,lang,[320,390,820,1280],async()=>{await view.locator('[data-tt-cell]').first().waitFor();assert.ok(await view.locator('[data-tt-cell]').first().isVisible())});
  await picture('timetable',1280,1000);await page.setViewportSize({width:390,height:844});
  await view.locator('[data-tt-mode=day]').click();await view.locator('[data-tt-day="2027-01-12"]').click();const day=await view.innerText();assert.match(day,de?/Sachkunde/:/Science/);assert.match(day,de?/Schulschluss um 11:30/:/School ends at 11:30/);await picture('timetable-phone',430,1000);await page.setViewportSize({width:390,height:844});
  // What is coming up: the fields that are missing are named, then the entry is sent.
  await view.locator('[data-tt-tab=work]').click();await view.locator('[data-tt-work]').first().waitFor();assert.match(await view.innerText(),de?/Bruchrechnung/:/Fractions/);await noOverflow(page);await picture('timetable-tests',430,1100);await page.setViewportSize({width:390,height:844});
  await page.locator('[data-tt-change]').click();await view.locator('[data-kit=title]').waitFor();await view.locator('[data-kit=subject]').selectOption('');await named(view,tr('Speichern','Save')).click();await view.locator('.error').waitFor();
  const before=await page.evaluate(()=>window.careCalls.length);await view.locator('[data-kit-chip=exam]').click();await view.locator('[data-kit=subject]').selectOption(mila.subjects[0].id);await view.locator('[data-kit=title]').fill(tr('Geometrie','Geometry'));await view.locator('[data-kit=date]').fill('2027-01-29');await noOverflow(page);await named(view,tr('Speichern','Save')).click();await sent('timetable_work');
  const work=await last();assert.equal(await page.evaluate(()=>window.careCalls.length),before+1);assert.deepEqual([work.id,work.work.kind,work.work.subject,work.work.date],[mila.id,'exam',mila.subjects[0].id,'2027-01-29']);
  // Grades count as entered: a 2 twice and a 1.3 once.
  await route(page,'timetable');if(await view.locator('.care-editor').count())await named(view,tr('Abbrechen','Cancel')).click();
  await view.locator('[data-tt-tab=grades]').click();assert.match(await view.innerText(),de?/1,77|1,8/:/1\.77|1\.8/);await noOverflow(page);
  // A lesson that does not take place, entered with two taps from the week.
  await view.locator('[data-tt-tab=plan]').click();await view.locator('[data-tt-mode=week]').click();await view.locator('[data-tt-cell="2027-01-13|s0"]').click();await view.locator('.care-editor').waitFor();await view.locator('[data-kit-chip=cancelled]').click();await noOverflow(page);await named(view,tr('Speichern','Save')).click();await sent('timetable_change');
  const change=await last();assert.deepEqual([change.id,change.change.kind,change.change.date,change.change.slot],[mila.id,'cancelled','2027-01-13','s0']);
  // Every page of the menu opens and closes without sending anything.
  const count=await page.evaluate(()=>window.careCalls.length);for(const name of [tr('Stunden eintragen','Fill in the lessons'),tr('Stunden und Pausen','Lessons and breaks'),tr('Angaben, Sichtbarkeit und Erinnerungen','Details, visibility and reminders'),tr('Tabelle einfügen','Paste a table'),tr('Kalenderdatei übernehmen','Bring in a calendar file'),tr('Plan kopieren','Copy the plan')]){
   if(await view.locator('.care-editor').count())await named(view,tr('Abbrechen','Cancel')).click();await menu(name);await view.locator('.care-editor').waitFor();await noOverflow(page);await named(view,tr('Abbrechen','Cancel')).click();await view.locator('[data-tt-tab=plan]').waitFor()}
  assert.equal(await page.evaluate(()=>window.careCalls.length),count);
  // The semester: exams, credit points and the average.
  await view.locator('[data-tt-plan]').filter({hasText:'Alex'}).click();await view.locator('[data-tt-tab=work]').click();const semester=await view.innerText();assert.match(semester,de?/Statistik II/:/Statistics II/);assert.match(semester,de?/Projektarbeit/:/Project/);await picture('timetable-study',430,1000);await page.setViewportSize({width:390,height:844});
  await view.locator('[data-tt-tab=grades]').click();assert.match(await view.innerText(),/\b6\b[\s\S]*180/);await noOverflow(page);assert.equal(alex.type,'study');
  assert.deepEqual(errors,[]);
 }finally{await page.close()}
});
const badgeHousehold=(page,lang)=>page.evaluate(()=>{const p=window.panel,mk=(id,rarity,current,target,date,shared=false)=>({id,category:'tasks',rarity,current:Math.min(current,target),target,unlocked:current>=target,date,shared}),v={points:4,target:5,possible:6,completed:1,goal_met:false};p.load=async()=>{};p.data=structuredClone(p.data);p.data.preferences.challenges_enabled=true;
  p.data.challenges={mode:'family',features:{badges:true},household:v,personal:{...v,achievements:[]},history:[],goals:[],team:[{id:'p',name:'Alex',...v}],
   profile:{name:'Alex',xp:104,level:2,level_xp:4,next_level_xp:100,completed:63,badges_enabled:true,options:{featured:'full_week',badges:true,participating:true},catalog:[...[1,5,10,50,100,250,500,1000].map((n,i)=>mk('tasks_'+n,[0,0,1,1,2,3,3,4][i],63,n,63>=n?'2026-12-0'+(i+1):null)),mk('full_week',2,1,1,'2026-12-05'),mk('routine',2,3,4,null),mk('morning',1,1,1,'2026-12-06'),mk('evening',1,0,1,null)]},
   shared:{level:3,xp:300,level_xp:20,next_level_xp:100,completed:40,options:{},history:[],badges:[['shopping_list',1,1],['shopping_routine',3,5],['cook',1,1],['rooms',0,1]].map(([id,current,target])=>({id,current,target,date:current>=target?'2026-12-02':null}))}};p.render()});
for(const lang of ['de','en'])await test(lang+' 0.91 badges: own pictures, the latest and the next ones, and the whole collection',async()=>{
 const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[],de=lang==='de';page.on('pageerror',e=>errors.push(e.message));
 try{
  await careHousehold(page,lang);await badgeHousehold(page,lang);await route(page,'challenges');const shelf=page.locator('.badge-shelf').first();await shelf.waitFor();
  const text=await page.locator('main').last().innerText();for(const x of de?['Zuletzt erreicht','Als Nächstes','Guter Morgen','Volle Woche']:['Latest badges','Up next','Good morning','Full week'])assert.ok(text.includes(x),x);
  await bothLooks(page,lang,[320,390,1280],async()=>{for(const box of await page.locator('.badge-shelf .hub-badge').evaluateAll(n=>n.filter(x=>x.getClientRects().length).map(x=>x.getBoundingClientRect().width)))assert.ok(box>=32&&box<=96,'badge '+box)});
  // Every badge of the collection has a name, a reason and a picture that the reader hears only once.
  await page.evaluate(()=>{for(const d of window.panel.shadowRoot.querySelectorAll('.progress-detail details,details.progress-detail'))d.open=true});const rows=page.locator('.milestone-grid>*');assert.equal(await rows.count()>=12,true);
  assert.deepEqual(await rows.evaluateAll(n=>n.filter(x=>!x.querySelector('.hub-badge')||!x.querySelector('strong')?.textContent.trim()||x.querySelector('.hub-badge').getAttribute('aria-hidden')!=='true').map(x=>x.outerHTML.slice(0,120))),[]);
  await noOverflow(page);await page.setViewportSize({width:1000,height:900});await page.evaluate(()=>scrollTo(0,0));await shoot(page,lang+'-badges');assert.deepEqual(errors,[]);
 }finally{await page.close()}
});
for(const lang of ['de','en'])await test(lang+' 0.91 school dates, a day off for several children and who stands in for whom',async()=>{
 const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[],de=lang==='de',tr=(a,b)=>de?a:b;page.on('pageerror',e=>errors.push(e.message));
 const view=page.locator('.timetable-view'),named=name=>view.getByRole('button',{name,exact:true}),last=()=>page.evaluate(()=>window.careCalls.at(-1)),sent=n=>page.waitForFunction(n=>window.careCalls.length===n&&!window.panel.busy,n),calls=()=>page.evaluate(()=>window.careCalls.length);
 try{
  await page.clock.install({time:new Date('2027-01-12T07:30:00+01:00')});const plans=structuredClone(timetableExample[lang].timetables),mila=plans.find(x=>x.person==='m'),other={...structuredClone(mila),id:'f'.repeat(32),person:'g',name:tr('Klasse 1','Class 1'),work:[],changes:[]};
  await timetableHousehold(page,lang,{data:{timetables:[...plans,other]}});await route(page,'timetable');await view.locator('[data-tt-plan]').filter({hasText:'Mila'}).click();
  // The parents' evening stands above the lessons of its day, and the lessons are still there.
  await view.locator('[data-tt-mode=week]').click();await view.locator('[data-tt-step="1"]').click();const evening=view.locator('[data-tt-date]').filter({hasText:de?/Eltern/:/Parents/});await evening.waitFor();assert.ok(await view.locator('[data-tt-cell^="2027-01-21|"]').count()>3);
  await bothLooks(page,lang,[320,390,820,1280],async()=>assert.ok(await evening.isVisible()));await page.setViewportSize({width:1280,height:1000});await page.evaluate(()=>scrollTo(0,0));await shoot(page,lang+'-timetable-dates');await page.setViewportSize({width:390,height:844});
  await view.locator('[data-tt-mode=day]').click();await view.locator('[data-tt-day="2027-01-21"]').click();const day=await view.innerText();assert.match(day,de?/Elternabend[\s\S]*19:00 – 20:30 · Aula/:/Parents’ evening[\s\S]*19:00 – 20:30 · Main hall/);assert.match(day,de?/Mathe|Deutsch/:/Maths|German/);
  // Who stands in for whom, although this plan does not show its teachers otherwise.
  await view.locator('[data-tt-step="-1"]').click();for(let i=0;i<8&&!await view.locator('[data-tt-day="2027-01-13"]').count();i++)await view.locator('[data-tt-step="-1"]').click();await view.locator('[data-tt-day="2027-01-13"]').click();assert.match(await view.innerText(),de?/Vertretung: Frau Vogel für Herr Winter/:/Substitute: Frau Vogel for Herr Winter/);
  // A new date from the plan: one tap more than a change, and it needs no name.
  let n=await calls();await page.locator('[data-tt-change]').click();await view.locator('[data-kit-chip=school]').click();await view.locator('[data-kit=until]').waitFor();assert.equal(await view.locator('[data-kit=subject]').count(),0);await view.locator('[data-kit=date]').fill('2027-01-26');await view.locator('[data-kit=start]').fill('18:30');await view.locator('[data-kit=room]').fill('Aula');await noOverflow(page);await named(tr('Speichern','Save')).click();await sent(++n);
  let x=await last();assert.deepEqual([x.action,x.id,x.work.kind,x.work.title,x.work.date,x.work.start,x.work.room],['timetable_work',mila.id,'parents','','2027-01-26','18:30','Aula']);
  await page.locator('[data-tt-change]').click();await view.locator('[data-kit-chip=school]').click();await view.locator('[data-kit-chip=trip]').click();await view.locator('[data-kit=date]').fill('2027-02-01');await view.locator('[data-kit=until]').fill('2027-01-30');await named(tr('Speichern','Save')).click();await view.locator('.error').waitFor();await view.locator('[data-kit=until]').fill('2027-02-03');await named(tr('Speichern','Save')).click();await sent(++n);x=await last();assert.deepEqual([x.work.kind,x.work.date,x.work.until],['trip','2027-02-01','2027-02-03']);
  // A closing day is entered once for both children. The semester is not offered.
  await page.locator('[data-tt-change]').click();await view.locator('[data-kit-chip=free]').click();const who=view.getByRole('group',{name:tr('Für wen gilt das?','Who is it for?')});assert.deepEqual((await who.getByRole('button').allInnerTexts()).map(x=>x.trim()).sort(),[tr('Oma Ruth','Grandma Ruth'),'Mila'].sort());await who.getByRole('button',{name:'Ruth'}).click();await view.locator('[data-kit=date]').fill('2027-01-29');await named(tr('Speichern','Save')).click();await sent(++n);x=await last();assert.deepEqual([x.action,x.plans.slice().sort(),x.change.kind,x.change.date],['timetable_change',[mila.id,other.id].sort(),'free','2027-01-29']);
  assert.deepEqual(errors,[]);
 }finally{await page.close()}
});
for(const lang of ['de','en'])await test(lang+' 0.91 the family calendar shows days off, exams and school dates of the timetables',async()=>{
 const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[],de=lang==='de';page.on('pageerror',e=>errors.push(e.message));
 try{
  await page.clock.install({time:new Date('2027-01-12T07:30:00+01:00')});const plans=structuredClone(timetableExample[lang].timetables),mila=plans.find(x=>x.person==='m'),off={id:'o1',group:'g1',date:'2027-01-15',until:'',kind:'free',slot:'',subject:'',title:'Fortbildung',room:'',teacher:'',note:'',bring:'',start:'',end:''};
  mila.changes.push(off);mila.work.push({...mila.work.find(x=>x.kind==='parents'),id:'w9',date:'2027-01-13'});const other={...structuredClone(mila),id:'f'.repeat(32),person:'g',work:[],changes:[{...off,id:'o2'}]};
  await timetableHousehold(page,lang,{data:{timetables:[...plans,other]}});await route(page,'week');const card=day=>page.locator('.week-grid [data-agenda-date="'+day+'"]');await card('2027-01-13').locator('.calendar-event').waitFor();
  assert.match(await card('2027-01-13').innerText(),de?/19:00[\s\S]*Elternabend[\s\S]*Mila · Aula/:/19:00[\s\S]*Parents’ evening[\s\S]*Mila · Main hall/);
  // One day off for two children is one line with both names, and homework is not in the calendar.
  assert.equal(await card('2027-01-15').locator('[data-school]').count(),1);assert.match(await card('2027-01-15').innerText(),de?/Schulfrei[\s\S]*Fortbildung · Mila, Oma Ruth/:/No school[\s\S]*Fortbildung · Mila, Grandma Ruth/);assert.ok(await page.locator('.calendar-date[data-id="2027-01-15"]').evaluate(n=>n.classList.contains('has-break')));assert.doesNotMatch(await page.locator('.week-grid').innerText(),de?/Buch S\. 42/:/Book p\. 42/);
  await bothLooks(page,lang,[320,390,1280],async()=>assert.ok(await card('2027-01-13').locator('.calendar-event').isVisible()));
  await page.setViewportSize({width:390,height:844});await page.locator('[data-calendar-event-view=agenda]').click();assert.match(await page.locator('.calendar-event-list').innerText(),/Fortbildung/);
  // Only one person: the other child's entries go.
  await page.evaluate(()=>{window.panel.filter='g';window.panel.render()});const list=await page.locator('.calendar-event-list').innerText();assert.match(list,/Fortbildung[\s\S]*Ruth/);assert.doesNotMatch(list,de?/Elternabend/:/Parents/);
  // Whoever does not want them there switches them off for a plan.
  await page.evaluate(()=>{window.panel.filter='';for(const x of window.panel.data.timetables)x.show.family=false;window.panel.render()});assert.equal(await page.locator('.calendar-event-list').innerText().then(x=>/Fortbildung/.test(x)),false);
  assert.deepEqual(errors,[]);
 }finally{await page.close()}
});
for(const lang of ['de','en'])await test(lang+' 0.91 timetable in the child view shows only the own plan',async()=>{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true}),errors=[],de=lang==='de';page.on('pageerror',e=>errors.push(e.message));
 try{
  await page.clock.install({time:new Date('2027-01-12T07:30:00+01:00')});await timetableHousehold(page,lang,{role:'child'});const main=page.locator('main.child-dashboard');await main.waitFor();
  await page.waitForFunction(de=>window.panel.shadowRoot.querySelector('main.child-dashboard')?.textContent.includes(de?'Sachkunde':'Science'),de);const text=await main.innerText();assert.doesNotMatch(text,/Statisti/);assert.match(text,de?/Sportbeutel/:/Sports bag/);
  await noOverflow(page);assert.equal(await page.evaluate(()=>window.careCalls.some(x=>x.action?.startsWith('timetable'))),false);assert.deepEqual(errors,[]);
 }finally{await page.close()}
});
for(const lang of ['de','en'])await test(lang+' 0.91 working from home: usual days, a different week, every week new and the tasks for it',async()=>{
 const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[],de=lang==='de',tr=(a,b)=>de?a:b;page.on('pageerror',e=>errors.push(e.message));
 const view=page.locator('.homeoffice-view'),named=(root,name)=>root.getByRole('button',{name,exact:true}),last=()=>page.evaluate(()=>window.careCalls.at(-1)),sent=n=>page.waitForFunction(n=>window.careCalls.length===n&&!window.panel.busy,n);
 try{
  await page.clock.install({time:new Date('2027-01-12T07:30:00+01:00')});
  const task=(id,de,en)=>({...fixture.tasks[0],id,name:tr(de,en),minutes:20,enabled:true,planned:true,allocation:'fair',fixed:''});
  await timetableHousehold(page,lang,{prefs:{homeoffice_enabled:true},data:{tasks:[task('w','Wäsche waschen','Do the laundry'),task('d','Spülmaschine ausräumen','Empty the dishwasher'),{...task('v','Müll rausbringen','Take out the trash'),allocation:'pool'}]}});
  await route(page,'homeoffice');await view.locator('[data-home-start]').click();
  await page.evaluate(()=>{const p=window.panel,was=p.request.bind(p),d=window.careData;p.request=async(kind,x)=>{const out=await was(kind,x);if(kind==='change'&&x.action==='homeoffice_set'){const who=d.people.find(y=>y.id===x.person);if(x.week){who.homeoffice_weeks={...who.homeoffice_weeks};if(x.days)who.homeoffice_weeks[x.week]=x.days;else delete who.homeoffice_weeks[x.week]}else Object.assign(who,{homeoffice_mode:x.mode,homeoffice:x.days,homeoffice_ask:x.ask});return structuredClone(d)}if(kind==='change'&&x.action==='time_off_set'){const key={away:'absences',home:'leave'},cut=({start,end})=>({start,end});for(const id of x.people){const who=d.people.find(y=>y.id===id);if(x.old)who[key[x.old.kind]]=who[key[x.old.kind]].filter(y=>y.start!==x.old.start||y.end!==x.old.end);if(x.new)who[key[x.new.kind]]=[...(who[key[x.new.kind]]||[]),cut(x.new)]}return structuredClone(d)}if(kind==='change'&&x.action==='homeoffice_tasks'){for(const y of d.tasks)y.prefer_home=x.ids.includes(y.id);return structuredClone(d)}return out}});
  // Always the same: Tuesday and Thursday.
  await view.locator('[data-kit-chip=day1]').click();await view.locator('[data-kit-chip=day3]').click();await noOverflow(page);await named(view,tr('Speichern','Save')).click();await sent(1);
  assert.deepEqual(await last().then(({person,mode,days,ask})=>({person,mode,days,ask})),{person:'p',mode:'fixed',days:[1,3],ask:false});
  const day=(who,n)=>view.locator('[data-home-day="'+who+'|'+n+'"]'),on=async who=>view.locator('[data-home-day^="'+who+'|"]').evaluateAll(all=>all.map((n,i)=>n.getAttribute('aria-pressed')==='true'?i:-1).filter(i=>i>=0));
  assert.deepEqual(await on('p'),[1,3]);assert.ok(await day('p',0).isDisabled(),'yesterday is over');
  // Next week Friday comes on top. Two quick taps become one change, and one tap brings the usual days back.
  await view.locator('[data-home-step="1"]').click();await day('p',4).click();await day('p',1).click();await page.clock.runFor(1500);await sent(2);
  assert.deepEqual(await last().then(({person,week,days})=>({person,week,days})),{person:'p',week:'2027-01-18',days:[3,4]});assert.deepEqual(await on('p'),[3,4]);assert.match(await view.innerText(),de?/anders als sonst/:/different from usual/);
  await view.locator('[data-home-step="-1"]').click();assert.deepEqual(await on('p'),[1,3],'the other weeks stay');
  // Ruth chooses anew every week, and is asked on Sunday.
  await view.locator('[data-home-add]').selectOption('g');await view.locator('[data-kit-chip=weekly]').click();await view.locator('[data-kit=ask]').check();await named(view,tr('Speichern','Save')).click();await sent(3);
  assert.deepEqual(await last().then(({person,mode,ask})=>({person,mode,ask})),{person:'g',mode:'weekly',ask:true});assert.match(await view.innerText(),de?/Noch nicht eingetragen/:/Not entered yet/);
  // Only planned tasks for a person can go to whoever is at home.
  await view.locator('[data-home-tasks]').click();assert.equal(await view.locator('[data-home-task]').count(),2);await view.locator('[data-home-task=w]').check();await noOverflow(page);await named(view,tr('Speichern','Save')).click();await sent(4);assert.deepEqual((await last()).ids,['w']);
  await view.locator('.ho-tasks').getByText(tr('Wäsche waschen','Do the laundry')).waitFor();
  await view.locator('[data-home-step="1"]').click();await bothLooks(page,lang,[320,390,820,1280],async()=>{const tops=await view.locator('[data-home-day^="p|"]').evaluateAll(all=>all.map(n=>Math.round(n.getBoundingClientRect().top)));assert.equal(new Set(tops).size,1,'seven days stay in one row')});
  await page.setViewportSize({width:430,height:1000});await page.evaluate(()=>{scrollTo(0,0);for(const x of window.panel.shadowRoot.querySelectorAll('.notice'))x.hidden=true});await shoot(page,lang+'-homeoffice');
  await view.locator('.ho-undo').click();await sent(5);assert.equal((await last()).days,null);
  // Time off: at home there is no work, away there is nothing at all. Both days can no longer be tapped, and the days come back afterwards.
  const kit=x=>view.locator('[data-kit='+x+']'),chip=x=>view.locator('[data-kit-chip='+x+']');await view.locator('[data-home-leave-new]').click();assert.equal(await chip('p').getAttribute('aria-pressed'),'true','it starts with the person who taps');
  await kit('start').fill('2027-01-19');await kit('end').fill('2027-01-19');for(const width of [320,820,1280,390]){await page.setViewportSize({width,height:844});await noOverflow(page)}if(process.env.LOOKAT)await page.screenshot({path:process.env.LOOKAT+'/'+lang+'-leave-form.png',fullPage:true});await named(view,tr('Speichern','Save')).click();await sent(6);
  assert.deepEqual(await last().then(({people,old,new:n})=>({people,old,n})),{people:['p'],old:undefined,n:{kind:'home',start:'2027-01-19',end:'2027-01-19'}});assert.deepEqual(await on('p'),[3]);assert.ok(await day('p',1).isDisabled());assert.match(await view.locator('.ho-person').first().innerText(),de?/Frei, zu Hause: Di/:/Off, at home: Tue/);
  await view.locator('[data-home-leave-new]').click();await chip('g').click();await chip('away').click();await kit('end').fill('2027-01-01');await kit('start').fill('2027-01-21');assert.equal(await kit('end').inputValue(),'2027-01-21','the last day follows the first');await kit('end').fill('2027-01-24');await named(view,tr('Speichern','Save')).click();await sent(7);assert.deepEqual((await last()).people,['p','g']);
  assert.deepEqual(await on('p'),[]);assert.equal(await view.locator('[data-home-day^="p|"][data-off=away]').count(),4);assert.equal(await view.locator('[data-home-leave=p]').count(),2);
  for(const look of ['','new']){await page.evaluate(look=>{localStorage.setItem('alltagshub:look:v1',look);window.panel.render()},look);for(const width of [320,820,1280,390]){await page.setViewportSize({width,height:900});await noOverflow(page)}}await page.setViewportSize({width:430,height:1000});await page.evaluate(()=>{scrollTo(0,0);for(const x of window.panel.shadowRoot.querySelectorAll('.notice'))x.hidden=true});await shoot(page,lang+'-homeoffice-leave');
  await view.locator('[data-home-leave=p]').first().click();await named(view,tr('Löschen','Delete')).click();await page.locator('[data-dialog-confirm]').click();await sent(8);assert.equal((await last()).new,undefined);assert.equal(await view.locator('[data-home-leave=p]').count(),1);assert.ok(await day('p',1).isEnabled());
  assert.deepEqual(errors,[]);
 }finally{await page.close()}
});
// Setting up a wall display: a list, a template, and one page for every question.
for(const lang of ['de','en'])await test(lang+' 0.91 wall display setup: templates, pages, cards by the time of day and the address for the tablet',async()=>{
 const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[],de=lang==='de',tr=(a,b)=>de?a:b;page.on('pageerror',e=>errors.push(e.message));
 try{
  await openSettingsPanel(page,lang,{wall_idle:0,timetable_enabled:true});const group=()=>page.locator('[data-settings-group="wall"]');if(await group().getAttribute('open')===null)await group().locator(':scope > summary').click();
  const wall=group(),list=()=>page.evaluate(()=>window.panel.draft.preferences.wall_profiles||[]),back=()=>wall.locator('[data-wall-back]').click();
  await wall.locator('[data-wall-open="default"]').waitFor();assert.equal(await page.evaluate(()=>window.panel.settingsDirty()),false,'looking changes nothing');
  // Every template makes a display that starts with sensible cards.
  await wall.locator('[data-wall-new]').click();const kinds=await wall.locator('[data-wall-template]').evaluateAll(all=>all.map(n=>n.dataset.wallTemplate));assert.ok(kinds.includes('kids')&&kinds.includes('bed')&&kinds.length>=6);await noOverflow(page);
  await page.setViewportSize({width:430,height:1000});await wall.evaluate(n=>n.scrollIntoView({block:'start'}));await shoot(page,lang+'-wall-setup-new');await page.setViewportSize({width:390,height:844});
  await wall.locator('[data-wall-template="kids"]').click();await wall.locator('[data-wall-next]').click();await wall.locator('[data-wall-open="content"]').waitFor();const [{id,name}]=await list();assert.ok(name);assert.equal((await list()).length,1);
  await page.setViewportSize({width:430,height:1000});await wall.evaluate(n=>n.scrollIntoView({block:'start'}));await shoot(page,lang+'-wall-setup');await page.setViewportSize({width:390,height:844});
  // Each page opens in both looks and on every width, and leads back to the display.
  for(const look of ['','new']){if(look){await switchLook(page,lang);await wall.locator('[data-wall-open="content"]').waitFor()}
   const space=await wall.locator('.wall-setup-head .row-more>summary').evaluate(n=>{const r=n.getBoundingClientRect();return n.closest('.settings-group').getBoundingClientRect().right-(r.left+r.width/2+9)});assert.ok(space>=0,(look||'old look')+': the three dots are cut off by '+-space);
   for(const key of ['content','look','rest','lock','tablet']){await wall.locator('[data-wall-open="'+key+'"]').click();for(const width of [320,820,1280,390]){await page.setViewportSize({width,height:844});await adapted(page);await noOverflow(page)}await back();await wall.locator('[data-wall-open="content"]').waitFor()}}
  // Switched off means off, and the draft says so before anything is saved.
  await wall.locator('[data-wall-open="content"]').click();const card=wall.locator('input[data-wall-show="wall_shopping"]'),was=await card.isChecked();await card.setChecked(!was);assert.equal((await list())[0].settings.wall_shopping,!was);await back();
  await wall.locator('[data-wall-open="rest"]').click();await wall.locator('select[data-wall-set="idle"]').selectOption('5');assert.equal((await list())[0].options.idle,5);await back();
  // The address names this display. A display that is not saved yet is saved with the button on this page.
  assert.equal(await page.evaluate(()=>window.panel.settingsDirty()),true);assert.equal(await page.evaluate(()=>window.calls.filter(x=>x.payload?.action==='configure').length),0,'nothing is saved without a button');
  await wall.locator('[data-wall-open="tablet"]').click();assert.equal(await wall.locator('[data-wall-address]').count(),0);await wall.locator('[data-wall-keep]').click();await wall.locator('[data-wall-address]').waitFor();const kept=await page.evaluate(()=>window.calls.find(x=>x.payload?.action==='configure').payload.preferences.wall_profiles);assert.deepEqual([kept.length,kept[0].id,kept[0].options.idle],[1,id,5]);const address=await wall.locator('[data-wall-address]').inputValue();assert.ok(address.endsWith('?wall=1&wall_profile='+id),address);
  // The code says that it is loading, says when it does not come, can be asked for again and leaves the address in reach the whole time.
  await back();await page.evaluate(()=>{const p=window.panel,was=p.request.bind(p);window.qr=0;p.request=(kind,x,...more)=>x?.action==='address_qr'?new Promise((yes,no)=>{window.qr++;window.answer=ok=>ok?yes({qr:'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='}):no(Error('x'))}):was(kind,x,...more)});
  await wall.locator('[data-wall-open="tablet"]').click();const code=wall.locator('.wall-setup-code'),retry=wall.locator('[data-wall-code-retry]');await code.locator('[role=status]').waitFor();assert.ok(await wall.locator('[data-wall-address]').isVisible());
  await page.evaluate(()=>window.answer(false));await code.locator('[role=alert]').waitFor();for(const look of ['new','old']){await page.evaluate(look=>window.panel.toggleAttribute('data-look',look==='new'),look);for(const width of [320,820,390]){await page.setViewportSize({width,height:844});await noOverflow(page)}}if(process.env.LOOKAT)await code.screenshot({path:process.env.LOOKAT+'/'+lang+'-qr.png'});
  assert.equal(await wall.locator('[data-wall-address]').inputValue(),address);await retry.click();await code.locator('[role=status]').waitFor();await page.evaluate(()=>window.answer(false));await retry.waitFor();await retry.click();await page.evaluate(()=>window.answer(true));await code.locator('img').waitFor();assert.equal(await page.evaluate(()=>window.qr),3);
  await back();await wall.locator('[data-wall-open="tablet"]').click();await code.locator('img').waitFor();assert.equal(await page.evaluate(()=>window.qr),3,'known codes come at once');await back();await back();
  assert.equal(await wall.locator('[data-wall-open]').filter({hasText:name}).count(),1);await wall.locator('[data-wall-open="all"]').click();await wall.locator('[data-wall-pin]').waitFor();await noOverflow(page);await back();
  assert.equal(await page.evaluate(()=>window.panel.settingsDirty()),false);
  assert.deepEqual(errors,[]);
 }finally{await page.close()}
});

// Events over several days: one bar per week in the month and on the wall, pulled longer at its end.
// Dictation with the speech recognition of Home Assistant: a made-up microphone, the real recorder, answers like Assist gives them.
const withVoice=page=>page.evaluate(()=>{
 const sent=window.voiceSent=[];window.voiceRuns=[];window.plans=[];
 const media={getUserMedia:async()=>{if(window.voiceDenied)throw Object.assign(Error('no'),{name:'NotAllowedError'});const c=new AudioContext(),o=c.createOscillator(),d=c.createMediaStreamDestination();o.connect(d);o.start();window.voiceTracks=[...(window.voiceTracks||[]),...d.stream.getTracks()];return d.stream}};
 Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:media});
 let answer=null;const socket={send:b=>{sent.push([b[0],b.length]);if(sent.filter(x=>x[1]>1).length>=3||b.length===1)answer?.()}};
 const connection={connected:true,socket,subscribeMessage:async(cb,m)=>{window.voiceRuns.push(m);sent.length=0;let told=false;answer=()=>{if(told)return;told=true;setTimeout(()=>{cb({type:'stt-vad-end',data:{}});setTimeout(()=>{if(window.voiceText)cb({type:'stt-end',data:{stt_output:{text:window.voiceText}}});else cb({type:'error',data:{code:'stt-no-text-recognized'}})},window.voiceWait||20)})};setTimeout(()=>cb({type:'run-start',data:{runner_data:{stt_binary_handler_id:7}}}),60);return ()=>{}}};
 const h=window.host.hass,old=h.callWS;window.host.hass={...h,connection,states:{'calendar.home':{entity_id:'calendar.home',state:'off',attributes:{friendly_name:'Familie'}}},callWS:async v=>{
  if(v.type==='assist_pipeline/pipeline/list')return {pipelines:[{id:'other',stt_engine:'stt.y',stt_language:'xx'},{id:'mine',stt_engine:'stt.x',stt_language:h.locale.language}],preferred_pipeline:'other'};
  if(v.type.endsWith('/calendar_plan')){window.plans.push(structuredClone(v.payload));return v.payload.action==='read'?{start:v.payload.start,end:v.payload.end,events:[],capabilities:{'calendar.home':{create:true}},incomplete:[]}:{saved:true}}
  if(v.type.endsWith('/calendar_read'))return {events:[],failed:[]};if(v.type.endsWith('/change')){window.plans.push(structuredClone(v.payload));return structuredClone(window.panel.data)}
  return old(v)}};window.panel.render();
});
for(const lang of ['de','en'])await test(lang+' 0.91 dictation fills the field, needs no saving by voice and turns the microphone off',async()=>{
 const page=await browser.newPage({viewport:{width:390,height:844}}),de=lang==='de';
 try{
  await openHost077(page,lang);await route(page,'shopping');assert.equal(await page.locator('[data-dictate]').count(),0,'no recognition, no button');
  await withVoice(page);const field=page.locator('[data-shopping-field="name"]'),mic=page.locator('.shopping-quick [data-dictate]');await mic.waitFor();
  assert.ok(await mic.evaluate(n=>{const a=n.getBoundingClientRect(),b=n.parentElement.querySelector('input').getBoundingClientRect();return a.width>=44&&a.height>=44&&a.right<=b.right+1&&a.left>=b.left&&Math.abs(a.bottom-b.bottom)<2}),'inside the field and large enough');
  await page.evaluate(de=>{window.voiceText=de?'Hafermilch.':'Oat milk.';window.voiceWait=400},de);await mic.click();
  await page.locator('.dictate[data-phase=listening]').waitFor();if(process.env.ALLTAGSHUB_CAPTURE)await page.screenshot({path:`assets/screenshots/${lang}-dictation.png`});if(process.env.LOOKAT)await page.screenshot({path:process.env.LOOKAT+'/'+lang+'-listen.png'});
  await page.waitForFunction(()=>!window.panel.activeDialog);assert.equal(await field.inputValue(),de?'Hafermilch':'Oat milk');
  const seen=await page.evaluate(()=>({run:window.voiceRuns[0],sent:window.voiceSent.every(x=>x[0]===7),n:window.voiceSent.length,live:window.voiceTracks.some(x=>x.readyState==='live'),draft:window.panel.shoppingDraft.name,plans:window.plans.length,focus:window.panel.shadowRoot.activeElement?.dataset.shoppingField}));
  assert.equal(seen.run.pipeline,'mine');assert.equal(seen.run.end_stage,'stt');assert.ok(seen.sent&&seen.n>=3);assert.equal(seen.live,false,'microphone is off again');assert.equal(seen.draft,de?'Hafermilch':'Oat milk');assert.equal(seen.plans,0);assert.equal(seen.focus,'name');
  // Nothing understood, then a blocked microphone: both say what to do and leave the text alone.
  await page.evaluate(()=>{window.voiceText='';window.voiceWait=20});await mic.click();await page.getByRole('button',{name:de?'Noch einmal':'Once more'}).waitFor();await page.evaluate(()=>{window.voiceDenied=true});await page.getByRole('button',{name:de?'Noch einmal':'Once more'}).click();
  await page.locator('.dictate').getByText(de?'Das Mikrofon ist für diese Seite gesperrt.':'The microphone is blocked for this page.').waitFor();await page.keyboard.press('Escape');assert.equal(await field.inputValue(),de?'Hafermilch':'Oat milk');
  assert.equal(await page.evaluate(()=>window.voiceTracks.some(x=>x.readyState==='live')),false);assert.deepEqual(page.pageErrors077,[]);
 }finally{await page.close()}
});
for(const lang of ['de','en'])for(const width of [390,1280])await test(lang+' 0.91 dictation on the wall display '+width,async()=>{
 const page=await browser.newPage({viewport:{width,height:844}}),de=lang==='de';
 try{
  await openHost077(page,lang,{layout:{start:'dashboard',order:[],visible:[],person:'',calendars:{ids:['calendar.home'],kinds:{},dashboard:true,people:{}}}});await withVoice(page);
  await page.evaluate(()=>{Element.prototype.requestFullscreen=async()=>{};localStorage.setItem('alltagshub:look:v1','new');window.panel.startWall()});
  const mic=page.locator('.wall [data-dictate]');await mic.waitFor();await page.evaluate(de=>{window.voiceText=de?'Zahnarzt morgen um 15 Uhr.':'Dentist tomorrow at 3 pm.'},de);await mic.click();
  await page.locator('[data-dictate-to=event]').waitFor();if(process.env.LOOKAT)await page.screenshot({path:process.env.LOOKAT+'/'+lang+width+'-where.png'});
  await page.locator('[data-dictate-to=event]').click();const save=page.getByRole('button',{name:de?'Termin speichern':'Save appointment'});await page.waitForFunction(()=>window.panel.shadowRoot.querySelector('.dictate-fields select'));if(process.env.LOOKAT)await page.screenshot({path:process.env.LOOKAT+'/'+lang+width+'-event.png'});
  if(process.env.ALLTAGSHUB_CAPTURE&&width>1000)await page.screenshot({path:`assets/screenshots/${lang}-dictation-wall.png`});
  await noOverflow(page);await save.click();await page.locator('.dictate-orb.is-done').waitFor();
  const plan=await page.evaluate(()=>[window.plans.at(-1),window.panel.data.today]),next=new Date(plan[1]+'T12:00:00Z');next.setUTCDate(next.getUTCDate()+1);const day=next.toISOString().slice(0,10);
  assert.deepEqual(plan[0],{action:'create',calendar:'calendar.home',event:{summary:de?'Zahnarzt':'Dentist',start:day+'T15:00',end:day+'T16:00',description:'',location:'',rrule:''}});await page.waitForFunction(()=>!window.panel.activeDialog);
  // Several things at once for the shopping list.
  await page.evaluate(de=>{window.voiceText=de?'Milch, Eier und Brot':'Milk, eggs and bread'},de);await mic.click();await page.locator('[data-dictate-to=shopping]').click();assert.equal(await page.locator('.dictate-items>li').count(),3);
  if(process.env.LOOKAT)await page.screenshot({path:process.env.LOOKAT+'/'+lang+width+'-shop.png'});await page.locator('.dictate .active').click();await page.waitForFunction(()=>window.plans.at(-1).action==='shopping_add_many');
  assert.deepEqual(await page.evaluate(()=>window.plans.at(-1).items.map(x=>x.name)),de?['Milch','Eier','Brot']:['Milk','Eggs','Bread']);assert.deepEqual(page.pageErrors077,[]);
 }finally{await page.close()}
});
for(const lang of ['de','en'])await test(lang+' 0.91 events over several days are one bar and can be pulled longer',async()=>{
 const page=await browser.newPage({viewport:{width:1280,height:950}}),errors=[],de=lang==='de';page.on('pageerror',e=>errors.push(e.message));
 try{
  await openAI(page,lang,'week');
  await page.evaluate(async lang=>{
   const p=window.panel,{installCalendarUI}=await import('/calendar-ui.js'),de=lang==='de',data={...p.data,today:'2026-11-18',week:'2026-11-16',calendar_week:'2026-11-16',people:[{id:'p',name:'Alex',absences:[]},{id:'q',name:'Sam',absences:[]}]};p.data=data;
   p._hass.config={...p._hass.config,time_zone:'Europe/Berlin'};p._hass.states={'calendar.home':{entity_id:'calendar.home',state:'off',attributes:{friendly_name:de?'Familie':'Family'}},'calendar.school':{entity_id:'calendar.school',state:'off',attributes:{friendly_name:de?'Schule':'School'}}};
   p.dashboardLayout={...p.dashboardDefault(),calendars:{ids:['calendar.home','calendar.school'],kinds:{},dashboard:false,people:{p:['calendar.home'],q:['calendar.school']}}};p.dashboardLoaded=true;p.dashboardInitialized=true;
   const event=(uid,calendar,start,end,summary)=>({calendar,uid,recurrence_id:'',rrule:'',start,end,summary,description:'',location:''});
   window.plans=[];let events=[event('trip','calendar.home','2026-11-13','2026-11-19',de?'Urlaub an der See':'Holiday by the sea'),event('visit','calendar.home','2026-11-17','2026-11-20',de?'Besuch von Oma':'Grandma visits'),event('camp','calendar.school','2026-11-25','2026-11-28',de?'Klassenfahrt':'School trip'),
    event('fair','calendar.home','2026-11-10T08:00:00+01:00','2026-11-12T17:00:00+01:00',de?'Messe':'Trade fair'),event('party','calendar.home','2026-11-20T20:00:00+01:00','2026-11-21T01:00:00+01:00',de?'Feier':'Party'),event('photo','calendar.home','2026-11-24','2026-11-25',de?'Fototag':'Photo day')];
   const old=p._hass.callWS;p._hass.callWS=async v=>{
    if(v.type.endsWith('/get'))return structuredClone(data);if(v.type.endsWith('/dashboard'))return v.payload?.layout||p.dashboardLayout;if(v.type.endsWith('/calendar_read'))return {events,failed:[]};
    if(v.type.endsWith('/calendar_plan')){const x=v.payload;window.plans.push(structuredClone(x));if(x.action==='read')return {start:x.start,end:x.end,events,incomplete:[],capabilities:{'calendar.home':{create:true,update:true,delete:true},'calendar.school':{create:false,update:false,delete:false}}};if(x.action==='update'){events=events.map(e=>e.uid===x.uid?{...e,...x.event}:e);return {saved:true}}}
    return old(v)};
   installCalendarUI(p.constructor,lang);p.render();
  },lang);
  await page.locator('[data-calendar-plan-mode="month"]').click();const bars=page.locator('.calendar-plan-bar'),bar=(text,n=0)=>bars.filter({hasText:text}).nth(n),box=x=>x.boundingBox(),day=d=>page.locator('[data-calendar-plan-day="'+d+'"]');await bars.first().waitFor();
  // The holiday runs over a week end, so it has one bar in each week. A party after midnight stays an entry of its days.
  const trip=de?'Urlaub':'Holiday',visit=de?'Besuch':'Grandma',camp=de?'Klassenfahrt':'School trip';assert.equal(await bars.count(),5);assert.equal(await bars.filter({hasText:trip}).count(),2);assert.equal(await bars.filter({hasText:de?'Feier':'Party'}).count(),0);
  assert.ok(await bar(trip).evaluate(n=>n.classList.contains('goes-on')&&!n.classList.contains('came-before')));assert.ok(await bar(trip,1).evaluate(n=>n.classList.contains('came-before')&&!n.classList.contains('goes-on')));
  const inside=async(x,from,to)=>{const b=await box(x),a=await box(day(from)),z=await box(day(to));assert.ok(b.x>=a.x-1&&b.x<a.x+a.width/2&&b.x+b.width<=z.x+z.width+1&&b.x+b.width>z.x+z.width/2,JSON.stringify([b,a,z]));assert.ok(b.y>a.y+30&&b.y+b.height<=a.y+a.height+1,'the bar lies inside the row of its week')};
  await inside(bar(trip),'2026-11-13','2026-11-15');await inside(bar(trip,1),'2026-11-16','2026-11-18');await inside(bar(visit),'2026-11-17','2026-11-19');await inside(bar(camp),'2026-11-25','2026-11-27');
  const one=await box(bar(trip,1)),two=await box(bar(visit));assert.ok(two.y>=one.y+one.height,'two bars at the same time never cover each other');
  const under=await box(day('2026-11-18').locator('.calendar-plan-space'));assert.ok(under.height>=two.y+two.height-one.y-1);assert.equal(await day('2026-11-18').locator('[data-calendar-plan-event]').count(),0,'a bar replaces the entry in each day');
  await noOverflow(page);
  // Pulling opens a draft with the new last day. Nothing is saved on the way.
  assert.equal(await bar(camp).locator('.calendar-plan-grow').count(),0,'a calendar that cannot be changed has no handle');
  const pull=async(x,to)=>{const g=await box(x.locator('.calendar-plan-grow')),z=await box(day(to));await page.mouse.move(g.x+g.width/2,g.y+g.height/2);await page.mouse.down();await page.mouse.move(z.x+z.width/2,z.y+z.height/2,{steps:6})};
  await pull(bar(visit),'2026-11-21');assert.ok(await day('2026-11-20').evaluate(n=>n.classList.contains('is-planned')));await page.mouse.up();const form=page.locator('[data-calendar-planner-editor]');await form.waitFor();
  const last=form.getByLabel(de?'Letzter Tag':'Last day');assert.equal(await last.inputValue(),'2026-11-21');assert.equal(await page.evaluate(()=>window.plans.filter(x=>x.action==='update').length),0);
  await form.locator('[data-calendar-plan-save]').click();await page.waitForFunction(()=>window.plans.some(x=>x.action==='update'));assert.deepEqual(await page.evaluate(()=>{const x=window.plans.find(x=>x.action==='update').event;return [x.start,x.end]}),['2026-11-17','2026-11-22']);
  await bars.first().waitFor();await inside(bar(visit),'2026-11-17','2026-11-21');
  // A single day grows into a bar the same way, and a tap still only opens the event.
  await pull(day('2026-11-24').locator('[data-calendar-plan-event]'),'2026-11-26');await page.mouse.up();await form.waitFor();assert.equal(await last.inputValue(),'2026-11-26');await page.locator('[data-calendar-plan-cancel]').click();
  await bar(de?'Messe':'Trade').click();await form.waitFor();assert.equal(await form.locator('input[type=datetime-local]').first().inputValue(),'2026-11-10T08:00');await page.locator('[data-calendar-plan-cancel]').click();
  if(process.env.LOOKAT)await page.screenshot({path:process.env.LOOKAT+'/'+lang+'-month.png',fullPage:true});
  // Phones show thin bars. A tap on the day still opens the day with every name.
  await page.setViewportSize({width:390,height:844});await noOverflow(page);assert.ok((await box(bar(trip))).height<=8);await day('2026-11-18').locator('[data-calendar-plan-open-day]').click();await page.locator('.month-agenda').getByText(de?'Besuch von Oma':'Grandma visits').waitFor();
  if(process.env.LOOKAT)await page.screenshot({path:process.env.LOOKAT+'/'+lang+'-month-phone.png',fullPage:true});
  // The wall: month, week together and week by person.
  for(const [range,group] of [['month','all'],['week','all'],['week','person']]){
   await page.setViewportSize({width:1280,height:800});const state=await page.evaluate(async({range,group,lang})=>{
    const p=window.panel,{wallCalendar}=await import('/wall-calendar.js'),{WALL_STYLE}=await import('/wall-ui.js'),{POLISH088_CSS}=await import('/design-rules.js'),plan=await p._hass.callWS({type:'x/calendar_plan',payload:{action:'read',start:'2026-11-01',end:'2026-12-01'}}),host=p.shadowRoot.querySelector('.wall-test')||document.createElement('div');host.className='wall wall-test';host.style.cssText='position:fixed;inset:0;z-index:99;display:flex;background:var(--bg)';
    host.replaceChildren(wallCalendar(p,(a,b)=>lang==='de'?a:b,{locale:lang,view:{mode:'calendar',range,group,tasks:false},now:null,today:'2026-11-18',people:p.data.people,tones:[['a','#115e55'],['b','#a8562c']],events:plan.events,error:false,tasks:[],discreet:false,avatar(){},change(){},owners:{'calendar.home':'p','calendar.school':'q'},height:800,minute:600}));const style=document.createElement('style');style.textContent=WALL_STYLE+POLISH088_CSS;host.append(style);p.shadowRoot.append(host);
    const all=[...host.querySelectorAll('.wall-cal-bar-event')],hit=(a,b)=>a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1,boxes=all.map(n=>n.getBoundingClientRect());
    return {names:all.map(n=>n.querySelector('.wall-cal-name').textContent),overlap:boxes.some((a,i)=>boxes.some((b,j)=>i<j&&hit(a,b))),styled:getComputedStyle(host.querySelector('.wall-cal-bar-event')).position==='relative',covers:[...host.querySelectorAll('.wall-cal-event:not(.wall-cal-bar-event)')].some(n=>boxes.some(b=>hit(n.getBoundingClientRect(),b))),small:boxes.some(b=>b.height<18||b.width<60)};
   },{range,group,lang});
   assert.equal(state.names.length,range==='month'?4:2,range+' '+group+' '+state.names);assert.ok(state.styled);assert.equal(state.overlap,false);assert.equal(state.covers,false,'nothing lies below a bar');assert.equal(state.small,false);
   if(process.env.LOOKAT)await page.screenshot({path:process.env.LOOKAT+'/'+lang+'-wall-'+range+'-'+group+'.png'});
  }
  assert.deepEqual(errors,[]);
 }finally{await page.close()}
});

// A choice draws the task form again. What was opened stays open and the field stays where the finger is.
for(const look of ['','new'])await test('0.91 the task form stays in place after a choice '+(look||'old look'),async()=>{
 const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 try{
  await openHost077(page,'de',{data:lookData,finance:lookFinance});await page.evaluate(look=>{if(look)localStorage.setItem('alltagshub:look:v1',look);window.panel.render()},look);
  await page.evaluate(()=>{const p=window.panel;p.data={...p.data,tasks:p.data.tasks.map((x,i)=>i?x:{...x,planned:true,mode:x.mode||'weekly',days:x.days||[0,1,2,3,4,5,6]})};return p.openTaskEditor(p.data.tasks[0].id)});await page.locator('main .task-editor-card').first().waitFor();
  await page.evaluate(()=>window.panel.shadowRoot.querySelectorAll('main details:not(.task-options,.page-more)').forEach(d=>d.open=true));
  const open=()=>page.evaluate(()=>[...window.panel.shadowRoot.querySelectorAll('main details')].filter(d=>d.open).length),before=await open();assert.ok(before>1);
  for(const [name,value] of [['[data-condition=event]','frost'],['[data-field=assignment_kind]','device']]){
   const field=page.locator('main '+name).first();await field.evaluate(n=>n.scrollIntoView({block:'center'}));const top=(await field.boundingBox()).y;await field.focus();await field.selectOption(value);await page.waitForTimeout(80);
   assert.ok(Math.abs((await field.boundingBox()).y-top)<3,name+' moved');assert.ok(await open()>=before-1,name+' closed a part');assert.ok(await field.evaluate(n=>n===window.panel.shadowRoot.activeElement),name+' lost the focus');
  }
  assert.deepEqual(errors,[]);
 }finally{await page.close()}
});

// The bar at the bottom may cover nothing one wants to tap: whatever is brought into view stands above it, and a tap reaches what one sees.
const underBar=page=>page.evaluate(async()=>{
 const p=window.panel,root=p.shadowRoot,dock=root.querySelector('.mobile-dock'),main=root.querySelector('main'),bad=[],rest=()=>new Promise(r=>requestAnimationFrame(()=>r()));if(!dock?.getBoundingClientRect().height)return ['no bar'];
 const seen=n=>{const b=n.getBoundingClientRect();return b.width>1&&b.height>1&&n.checkVisibility({visibilityProperty:true})},name=n=>(n.getAttribute('aria-label')||n.textContent||n.tagName).trim().slice(0,40);
 const hits=n=>{const b=n.getBoundingClientRect(),x=Math.min(innerWidth-2,Math.max(2,b.left+b.width/2)),y=b.top+b.height/2,at=root.elementFromPoint(x,y);return !at||at===n||n.contains(at)||at.contains(n)||n.labels&&[...n.labels].some(l=>l.contains(at))};
 const all=()=>[...main.querySelectorAll('button,a[href],input,select,textarea,summary')].filter(n=>seen(n)&&!n.closest('.row-more-list,.calendar-more-list'));
 const end=document.scrollingElement.scrollHeight;for(let y=0;y<end;y+=211){scrollTo(0,y);await rest();const bar=dock.getBoundingClientRect(),head=root.querySelector('header').getBoundingClientRect();for(const n of all()){const b=n.getBoundingClientRect(),mid=b.top+b.height/2;if(mid>head.bottom+60&&mid<bar.top-46&&b.left>=0&&b.right<=innerWidth&&!hits(n))bad.push('covered at '+y+': '+name(n))}}
 const last=all().at(-1);if(last){scrollTo(0,end);await rest();if(last.getBoundingClientRect().bottom>dock.getBoundingClientRect().top+1)bad.push('last one stays under the bar: '+name(last))}
 return [...new Set(bad)];
});
// Walking through a page with the Tab key: whatever has the focus stands above the bar.
async function tabbedUnderBar(page){
 const bad=new Set();await page.evaluate(()=>{scrollTo(0,0);const main=window.panel.shadowRoot.querySelector('main');[...main.querySelectorAll('button,a[href],input,select,textarea,summary')].find(n=>n.checkVisibility()&&!n.disabled).focus({preventScroll:true})});let steps=0;
 for(;steps<140;steps++){
  await page.keyboard.press('Tab');const seen=await page.evaluate(async()=>{for(let i=0;i<2;i++)await new Promise(r=>requestAnimationFrame(()=>r()));const root=window.panel.shadowRoot,n=root.activeElement;if(!n?.closest('main'))return null;const b=n.getBoundingClientRect(),top=root.querySelector('.mobile-dock').getBoundingClientRect().top;return b.height<innerHeight/2&&b.bottom>top+1?(n.getAttribute('aria-label')||n.textContent||n.tagName).trim().slice(0,40):''});
  if(seen===null)break;if(seen)bad.add('under the bar: '+seen);
 }
 // Safari leaves buttons out of the Tab order unless its owner wants them, so there may be few steps.
 if(process.env.ALLTAGSHUB_BROWSER!=='webkit')assert.ok(steps>5,'only '+steps+' controls');return [...bad];
}
for(const look of ['','new'])await test('0.91 the bottom bar covers no control at 320 px '+(look||'old look'),async()=>{
 const page=await browser.newPage({viewport:{width:320,height:844}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 try{
  await openHost077(page,'de',{data:lookData,finance:lookFinance});await page.evaluate(look=>{if(look)localStorage.setItem('alltagshub:look:v1',look);window.panel.render()},look);
  for(const tab of ['dashboard','my-tasks','week','shopping','meals','recipes','pantry','rewards','finance']){await page.evaluate(async tab=>{const p=window.panel;p.tab=tab;p.render();await new Promise(r=>setTimeout(r,120))},tab);assert.deepEqual(await underBar(page),[],tab);if(['dashboard','shopping','meals','pantry'].includes(tab))assert.deepEqual(await tabbedUnderBar(page),[],tab);await noOverflow(page)}
  assert.deepEqual(errors,[]);
 }finally{await page.close()}
});
for(const lang of ['de','en'])await test(lang+' 0.91 timetable keeps the day, the part and the keyboard, and takes a grade directly',async()=>{
 const page=await browser.newPage({viewport:{width:320,height:844}}),errors=[],de=lang==='de',tr=(a,b)=>de?a:b;page.on('pageerror',e=>errors.push(e.message));
 const view=page.locator('.timetable-view'),plan=name=>view.locator('[data-tt-plan]').filter({hasText:name}),title=()=>view.locator('.tt-title').innerText(),focused=()=>page.evaluate(()=>window.panel.shadowRoot.activeElement?.dataset.ttStep||'');
 try{
  await page.clock.install({time:new Date('2027-01-12T07:30:00+01:00')});await timetableHousehold(page,lang);await route(page,'timetable');
  const mila=timetableExample[lang].timetables.find(x=>x.person==='m'),alex=timetableExample[lang].timetables.find(x=>x.person==='p');
  for(const look of ['','new']){
   if(look){await switchLook(page,lang);await route(page,'timetable');await view.locator('[data-tt-tab=plan]').click()}
   await plan('Mila').click();await view.locator('[data-tt-mode=day]').click();if(await view.locator('[data-tt-today]').count())await view.locator('[data-tt-today]').click();
   // Forward with the keyboard, three days in a row. The page does not move and the focus stays on the arrow.
   await page.evaluate(()=>scrollTo(0,120));const y=await page.evaluate(()=>scrollY);await view.locator('[data-tt-step="1"]').evaluate(n=>n.focus({preventScroll:true}));for(let i=0;i<3;i++){await page.keyboard.press('Enter');assert.equal(await focused(),'1')}
   assert.equal(await page.evaluate(()=>scrollY),y);assert.match(await title(),/15/);const day=await title();
   // The other person shows the same day.
   await plan('Alex').click();assert.equal((await title()).split('\n')[0],day.split('\n')[0]);await plan('Mila').click();assert.equal(await title(),day);
   await view.locator('[data-tt-mode=week]').click();await plan('Alex').click();assert.equal(await view.locator('[data-tt-mode=week]').getAttribute('aria-pressed'),'true');await view.locator('[data-tt-mode=day]').click();await plan('Mila').click();
   // Back to today from the middle of a long day, without going up first.
   await page.setViewportSize({width:320,height:480});await view.locator('[data-tt-step="-1"]').click();await page.evaluate(()=>{const n=window.panel.shadowRoot.querySelector('.tt-week');scrollTo(0,scrollY+n.getBoundingClientRect().top+Math.max(0,n.getBoundingClientRect().height-260))});await page.waitForTimeout(60);
   const place=await view.locator('[data-tt-today]').evaluate(n=>{const b=n.getBoundingClientRect(),at=n.getRootNode().elementFromPoint(b.left+b.width/2,b.top+b.height/2);return {top:b.top,bottom:b.bottom,hit:n.contains(at)}});assert.ok(place.top>=0&&place.bottom<360&&place.hit,JSON.stringify(place));
   await view.locator('[data-tt-today]').evaluate(n=>n.focus({preventScroll:true}));await page.keyboard.press('Enter');assert.equal(await focused(),'1');assert.match(await title(),/12/);assert.equal(await view.locator('[data-tt-today]').count(),0);await page.setViewportSize({width:320,height:844});
   // Title, plus, dots and gear share one line on the smallest phones.
   const rows=await page.evaluate(()=>{const all=[...window.panel.shadowRoot.querySelector('.pageintro').children].slice(1).map(n=>n.getBoundingClientRect()).filter(b=>b.width);return Math.max(...all.map(b=>b.top+b.height/2))-Math.min(...all.map(b=>b.top+b.height/2))});assert.ok(rows<12,'head in one line '+rows);await noOverflow(page);
   // The part stays open for everybody who has it.
   await view.locator('[data-tt-tab=grades]').click();await plan('Alex').click();assert.equal(await view.locator('[data-tt-tab=grades]').getAttribute('aria-pressed'),'true');
  }
  // Plus on the grades asks for a grade and nothing else.
  await page.locator('[data-tt-change]').click();await view.locator('[data-kit=grade]').waitFor();assert.equal(await view.locator('[data-kit=ahead],[data-kit=note],[data-kit-chip]').count(),0);await noOverflow(page);
  await view.getByRole('button',{name:tr('Speichern','Save'),exact:true}).click();await view.locator('.error').waitFor();
  await view.locator('[data-kit=subject]').selectOption(alex.subjects[0].id);await view.locator('[data-kit=grade]').fill(de?'1,7':'1.7');await view.locator('[data-kit=weight]').fill('2');await view.locator('[data-kit=date]').fill('2027-01-11');
  await view.getByRole('button',{name:tr('Speichern','Save'),exact:true}).click();await page.waitForFunction(()=>window.careCalls.at(-1)?.action==='timetable_work'&&!window.panel.busy);
  const sent=await page.evaluate(()=>window.careCalls.at(-1));assert.deepEqual([sent.id,sent.work_id,sent.work.subject,sent.work.grade,sent.work.weight,sent.work.date,sent.work.kind],[alex.id,undefined,alex.subjects[0].id,1.7,2,'2027-01-11','exam']);
  assert.ok(mila);assert.deepEqual(errors,[]);
 }finally{await page.close()}
});

// Safari moves to the top while a page is drawn from scratch. Every page has to put itself back where it stood.
for(const look of ['','new'])await test('0.91 every page stays in place when it is drawn again '+(look||'old look'),async()=>{
 const page=await browser.newPage({viewport:{width:390,height:480}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 try{
  await openHost077(page,'de',{data:lookData,finance:lookFinance});await page.evaluate(look=>{if(look)localStorage.setItem('alltagshub:look:v1',look);window.panel.render()},look);
  const seen=[];
  for(const tab of ['dashboard','my-tasks','week','shopping','meals','recipes','pantry','vehicles','statistics','settings']){
   await page.evaluate(tab=>{const p=window.panel;p.draft=tab==='settings'?structuredClone(p.data):null;p.tab=tab;p.render()},tab);await page.waitForFunction(()=>!window.panel.busy);await page.waitForTimeout(400);
   const [before,after]=await page.evaluate(async()=>{const frame=()=>new Promise(r=>requestAnimationFrame(()=>r())),p=window.panel;p.render();await frame();scrollTo(0,Math.min(400,document.documentElement.scrollHeight-innerHeight));await frame();const y=scrollY;p.render();await frame();await frame();return [y,scrollY]});
   if(before>50)seen.push(tab);assert.equal(after,before,tab+' stays');
  }
  assert.ok(seen.length>=6,'only '+seen);
  // Another page still opens at its top.
  await page.evaluate(()=>{scrollTo(0,300);const p=window.panel;p.draft=null;p.tab='shopping';p.render()});assert.equal(await page.evaluate(()=>scrollY),0);
  assert.deepEqual(errors,[]);
 }finally{await page.close()}
});

// 500 items: quick to draw, quick to tick, and the place on the page stays.
const longShopping=(page,n,markets=false)=>page.evaluate(({n,markets})=>{const p=window.panel,c=['produce','dairy','bakery','frozen','drinks','household','other'];p.tab='shopping';p.shoppingSource='local';p.data={...p.data,shopping:Array.from({length:n},(_,i)=>({id:'long'+i,name:i%11?'Artikel '+i:'Artikel mit einem besonders langen Namen '+i,quantity:i%3?'':'2 Stück',category:c[i%7],custom_category:'',note:i%5?'':'Bio',done:i%10===0,list_id:p.kitchenListId(),supermarket:markets&&i%2?'Aldi':''}))};p.render()},{n,markets});
for(const look of ['','new'])await test('0.91 a shopping list with 500 items stays quick and in place '+(look||'old look'),async()=>{
 const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 try{
  await openHost077(page,'de',{data:lookData,finance:lookFinance});await page.evaluate(look=>{if(look)localStorage.setItem('alltagshub:look:v1',look);window.panel.render()},look);await longShopping(page,500);
  // Safari's engine takes several times as long for the same rules on a machine without a graphics card.
  const median=async f=>{const all=[];for(let i=0;i<5;i++)all.push(await page.evaluate(f));return all.sort((a,b)=>a-b)[2]};
  const draw=await median(async()=>{const a=performance.now();window.panel.render();window.panel.shadowRoot.querySelector('main').getBoundingClientRect();return performance.now()-a}),limit=Number(process.env.ALLTAGSHUB_SLOW||1)*(process.env.CI?500:200)*(process.env.ALLTAGSHUB_BROWSER==='webkit'?3:1);
  console.log('500 items '+(look||'old look')+': '+Math.round(draw)+' ms');assert.ok(draw<limit,'drawn in '+draw);
  // Far down the list nothing moves when the page is drawn again.
  await page.evaluate(async()=>{for(let y=0;y<9000;y+=600){scrollTo(0,y);await new Promise(r=>requestAnimationFrame(()=>r()))}scrollTo(0,7000);await new Promise(r=>requestAnimationFrame(()=>r()))});
  const near=()=>page.evaluate(()=>{const n=[...window.panel.shadowRoot.querySelectorAll('.shopping-row')].find(x=>x.getBoundingClientRect().top>200);return [n.querySelector('[data-shopping-toggle]').dataset.shoppingToggle,Math.round(n.getBoundingClientRect().top),scrollY]});
  const before=await near();await page.evaluate(async()=>{window.panel.render();await new Promise(r=>requestAnimationFrame(()=>r()))});assert.deepEqual(await near(),before);
  // Ticking moves this one row. What the page then shows is exactly what a full redraw shows.
  for(const [mode,markets] of [['list',false],['list',true],['shop',false],['shop',true]]){
   await longShopping(page,120,markets);const on=await page.evaluate(()=>window.panel.shadowRoot.querySelector('main').classList.contains('experience-shopping-focus'));if(on!==(mode==='shop'))await page.locator('[data-shopping-focus]').click();await page.evaluate(()=>window.panel.render());
   const state=await page.evaluate(async()=>{const p=window.panel,root=p.shadowRoot,all=()=>{const main=root.querySelector('main').cloneNode(true);for(const n of main.querySelectorAll('.kitchen-statistics,.shopping-management'))n.remove();return main.textContent.replace(/\s+/g,' ')},order=()=>[...root.querySelectorAll('.shopping-row')].map(x=>x.querySelector('[data-shopping-toggle]').dataset.shoppingToggle+x.className+!!x.querySelector('.market-grip')).join(),row=id=>root.querySelector('[data-shopping-toggle="'+id+'"]').closest('.shopping-row');
    const other=row('long24'),mine=row('long17'),a=performance.now();mine.querySelector('input').click();const ms=performance.now()-a,kept=row('long24')===other&&row('long17')===mine;const shown=[all(),order()];await new Promise(r=>setTimeout(r,1500));const later=[all(),order()];p.render();return {ms,kept,done:p.data.shopping.find(x=>x.id==='long17').done,redrawn:row('long24')!==other,shown,later,full:[all(),order()]}});
   assert.ok(state.done&&state.kept,mode+' only this row moved');assert.deepEqual(state.shown,state.full,mode+' '+markets);assert.deepEqual(state.later,state.full);assert.ok(state.redrawn,'drawn again once it is quiet');assert.ok(state.ms<limit/2,'ticked in '+state.ms);
  }
  assert.deepEqual(errors,[]);
 }finally{await page.close()}
});

// Small phones: the list and the meals come first, every control is big enough, and one button leads.
for(const look of ['','new'])await test('0.91 shopping and meals are compact on phones '+(look||'old look'),async()=>{
 const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 try{
  await openHost077(page,'de',{data:lookData,finance:lookFinance});await page.evaluate(look=>{if(look)localStorage.setItem('alltagshub:look:v1',look);window.panel.render()},look);await longShopping(page,14,true);
  for(const width of [320,390]){
   await page.setViewportSize({width,height:844});await settledNavigation(page);await page.evaluate(()=>scrollTo(0,0));
   const seen=await page.evaluate(()=>{const root=window.panel.shadowRoot,main=root.querySelector('main'),box=n=>n.getBoundingClientRect(),shown=n=>n.checkVisibility({visibilityProperty:true});
    const small=[...main.querySelectorAll('button,summary,.taskcheck')].filter(n=>shown(n)&&box(n).width&&(box(n).width<43.5||box(n).height<43.5)).map(n=>n.className+' '+(n.dataset.action||n.textContent.trim().slice(0,20))+' '+Math.round(box(n).width)+'x'+Math.round(box(n).height));
    const probe=document.createElement('i');probe.style.color='var(--accent)';main.append(probe);const accent=getComputedStyle(probe).color;probe.remove();
    const filled=[...main.querySelectorAll('button')].filter(n=>shown(n)&&getComputedStyle(n).backgroundColor===accent).map(n=>n.textContent.trim()),input=main.querySelector('.shopping-quick input'),label=input.labels?.[0]?.textContent.trim()||input.getAttribute('aria-label');
    return {first:Math.round(box(main.querySelector('.shopping-row')).top),small,filled:filled.length,label,tools:[...main.querySelectorAll('.shopping-tools>button')].map(n=>n.getAttribute('aria-label')||n.textContent.trim())}});
   assert.ok(seen.first<570,width+' first item at '+seen.first);assert.deepEqual(seen.small,[],String(width));assert.equal(seen.filled,1,width+' one main action');assert.ok(seen.label);assert.ok(seen.tools.every(Boolean));await noOverflow(page);
  }
  // Once something is typed, adding is the main action.
  await page.locator('.shopping-quick input').first().fill('Milch');await page.waitForTimeout(250);
  assert.notEqual(await page.locator('.shopping-add-line button.active').first().evaluate(n=>getComputedStyle(n).backgroundColor),await page.evaluate(()=>{const n=document.createElement('i');n.style.color='var(--accent-soft)';window.panel.shadowRoot.querySelector('main').append(n);const c=getComputedStyle(n).color;n.remove();return c}));
  await page.locator('.shopping-quick input').first().fill('');
  // A meal keeps its picture, name and people on one side and the recipe beside them.
  await page.evaluate(()=>{const p=window.panel;p.tab='meals';p.render()});await page.locator('.meal-workspace .meal-day').first().waitFor();await page.waitForTimeout(150);
  await page.evaluate(()=>{const p=window.panel,date=p.shadowRoot.querySelector('[data-meal-drop-day]').dataset.mealDropDay,who=p.data.people.map(x=>x.id);p.mealShowPast=true;p.mealRows=[{id:'m1',date,slot:'lunch',title:'Lasagne',servings:4,recipe_id:'r1',cook_id:who[0],diners:who}];p.render()});await page.locator('.meal-entry').first().waitFor();
  for(const width of [320,390]){await page.setViewportSize({width,height:844});await settledNavigation(page);
   const meal=await page.evaluate(()=>{const root=window.panel.shadowRoot,e=root.querySelector('.meal-entry'),b=x=>{const n=e.querySelector(x);if(!n||!n.checkVisibility())return null;const r=document.createRange();r.selectNodeContents(n);const c=(x==='.meal-entry-main'?r:n).getBoundingClientRect();return {l:c.left,r:c.right,t:c.top,b:c.bottom}};return {height:e.getBoundingClientRect().height,title:b('.meal-entry-main strong'),menu:b('.meal-options'),recipe:b('.meal-recipe-link')}});
   const apart=(a,b)=>!a||!b||a.r<=b.l+1||b.r<=a.l+1||a.b<=b.t+1||b.b<=a.t+1;assert.ok(meal.height<135,width+' meal '+meal.height);assert.ok(apart(meal.title,meal.menu)&&apart(meal.title,meal.recipe)&&apart(meal.menu,meal.recipe),JSON.stringify(meal));await noOverflow(page)}
  // Tables wider than the phone show that they go on, and stop showing it at the end.
  await page.evaluate(()=>{const main=window.panel.shadowRoot.querySelector('main');main.insertAdjacentHTML('beforeend','<div class="tt-scroll" data-wide><div style="width:900px;height:60px">x</div></div>')});
  await page.evaluate(async()=>{const {scrollHints}=await import('/scroll-hint.js?v='+[...performance.getEntriesByType('resource')].map(r=>/scroll-hint\.js\?v=([^&]+)/.exec(r.name)?.[1]).find(Boolean));scrollHints(window.panel)});
  const wide=page.locator('[data-wide]');await page.waitForFunction(()=>window.panel.shadowRoot.querySelector('[data-wide]').dataset.moreSideways==='end');
  await wide.evaluate(n=>{n.scrollLeft=200});await page.waitForFunction(()=>window.panel.shadowRoot.querySelector('[data-wide]').dataset.moreSideways==='startend');
  await wide.evaluate(n=>{n.scrollLeft=9999});await page.waitForFunction(()=>window.panel.shadowRoot.querySelector('[data-wide]').dataset.moreSideways==='start');
  assert.deepEqual(errors,[]);
 }finally{await page.close()}
});

// What the first screen does not need comes after it, and a page that did not arrive says so.
for(const lang of ['de','en'])await test(lang+' 0.91 pages that are not needed at once load later',async()=>{
 const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[],asked=[];page.on('pageerror',e=>errors.push(e.message));let blocked=true;
 await page.route(/\/(pets-ui|timetable-ui|homeoffice-ui|grocery-catalog-off)\.js/,async(route)=>{const name=/\/([\w-]+)\.js/.exec(route.request().url())[1];asked.push(name);if(name==='pets-ui'&&blocked)await route.abort();else await route.continue()});
 try{
  await careHousehold(page,lang,{data:{pets:[],preferences:{...fixture.preferences,pets_enabled:true,timetable_enabled:true}}});await page.waitForFunction(()=>window.panel?.data);assert.deepEqual(asked,[],'the first screen waits for none of them');
  await route(page,'pets');const box=page.locator('.later-page');await box.getByRole('button').waitFor();await noOverflow(page);blocked=false;
  await box.getByRole('button').click();await page.locator('.pets-view').waitFor();
  await page.waitForFunction(()=>performance.getEntriesByType('resource').some(r=>/grocery-catalog-off/.test(r.name)),null,{timeout:15000});await page.waitForTimeout(300);
  assert.ok(asked.includes('timetable-ui'),'switched on, so it is fetched quietly');assert.ok(!asked.includes('homeoffice-ui'),'switched off, so it is never fetched');
  assert.deepEqual(errors,[]);
 }finally{await page.close()}
});

// Changing the page costs one layout. Measuring in the middle of a redraw doubles it, most of all on older phones.
if(process.env.ALLTAGSHUB_BROWSER!=='webkit')for(const look of ['','new'])await test('0.91 every page is laid out once '+(look||'old look'),async()=>{
 const page=await browser.newPage({viewport:{width:390,height:844}});
 try{
  await openHost077(page,'de',{device:{accent:'christmas',decor:'festive'},data:lookData,finance:lookFinance});await page.evaluate(look=>{if(look)localStorage.setItem('alltagshub:look:v1',look);window.panel.render()},look);await page.waitForTimeout(2500);
  const c=await page.context().newCDPSession(page),times=[];
  for(const tab of ['dashboard','my-tasks','week','shopping','meals','recipes','pantry','vehicles','statistics']){
   await page.evaluate(async tab=>{const p=window.panel;for(const x of [tab,'rewards']){p.tab=x;p.render();await new Promise(r=>setTimeout(r,120))}},tab);
   const events=[],keep=e=>events.push(...e.value);c.on('Tracing.dataCollected',keep);await c.send('Tracing.start',{traceConfig:{includedCategories:['devtools.timeline','disabled-by-default-devtools.timeline','disabled-by-default-devtools.timeline.stack']},transferMode:'ReportEvents'});
   const ms=await page.evaluate(async tab=>{const p=window.panel,a=performance.now();p.tab=tab;p.render();const script=performance.now()-a;await new Promise(r=>requestAnimationFrame(()=>setTimeout(r,0)));return [script,performance.now()-a]},tab);
   const done=new Promise(r=>c.once('Tracing.tracingComplete',r));await c.send('Tracing.end');await done;c.off('Tracing.dataCollected',keep);
   const early=events.filter(e=>e.name==='Layout'&&(e.args.endData?.layoutRoots||[]).some(x=>x.depth===1||x.depth===0)&&e.dur>1500&&e.args.beginData?.stackTrace?.some(x=>x.functionName==='Panel.render')).map(e=>e.args.beginData.stackTrace.slice(0,3).map(x=>x.functionName+' '+x.url.split('/').pop().split('?')[0]+':'+x.lineNumber).join(' < '));
   assert.deepEqual(early,[],tab+' is measured while it is still being built');times.push(tab+' '+Math.round(ms[1]));assert.ok(ms[1]<Number(process.env.ALLTAGSHUB_SLOW||1)*(process.env.CI?600:300),tab+' took '+ms[1]);
  }
  console.log('page changes '+(look||'old look')+' in ms: '+times.join(', '));
 }finally{await page.close()}
});

// Small helpers on the task page: a short break, the reason behind a task, calling in sick and tasks nobody can do right now.
for(const lang of ['de','en'])await test(lang+' 0.91 tasks: a short break, why me, ill and help wanted',async()=>{
 const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[],de=lang==='de',tr=(a,b)=>de?a:b;page.on('pageerror',e=>errors.push(e.message));
 const last=()=>page.evaluate(()=>window.careCalls.at(-1)),sent=n=>page.waitForFunction(n=>window.careCalls.length===n&&!window.panel.busy,n),day='2026-12-06',main=page.locator('main');
 try{
  await page.clock.install({time:new Date('2026-12-06T08:30:00+01:00')});
  const task=(id,name,x={})=>({...fixture.tasks[0],id,name,minutes:10,enabled:true,planned:true,allocation:'fair',fixed:'',...x}),row=(id,task,name,x={})=>({...fixture.rows[0],id,task,name,date:day,person:'p',person_name:'Alex',minutes:10,done:false,skipped:false,room_ids:[],room_names:[],...x});
  const tasks=[task('t','Tisch'),task('b','Bad',{minutes:35}),task('w','Wäsche'),task('a','Altpapier',{fixed:'m'})],names=de?['Tisch abwischen','Bad putzen','Wäsche falten','Altpapier rausbringen']:['Wipe the table','Clean the bathroom','Fold the laundry','Take out the paper'];
  const info={week_before:25,day_before:10,rotations:1,choices:2},rows=[row('1','t',names[0],{allocation_info:info}),row('2','b',names[1],{minutes:35,allocation_info:info}),row('3','w',names[2],{date:'2026-12-06',minutes:15,allocation_info:info}),row('4','a',names[3],{person:'',person_name:tr('Nicht zugeteilt','Unassigned'),minutes:5})];
  await careHousehold(page,lang,{data:{self_person:'p',tasks,rows,calendar_rows:rows,overdue:[],access:{role:'admin',managed:false,restricted:false,others:true,person_id:'p',actions:['toggle','configure','time_off_set','self_assign']}}});await route(page,'my-tasks');
  // What fits into half an hour. Ticking keeps the choice as it is.
  await page.getByRole('button',{name:tr('30 Min.','30 min'),exact:true}).click();const box=page.locator('.task-break-list');await box.waitFor();
  assert.deepEqual(await box.locator('.task').evaluateAll(all=>all.map(x=>x.querySelector('strong,b')?.textContent.trim())),[names[0],names[2]]);assert.equal(await page.locator('.task-break [aria-pressed=true]').count(),1);
  for(const width of [320,390]){await page.setViewportSize({width,height:844});await noOverflow(page)}
  await page.getByRole('button',{name:tr('30 Min.','30 min'),exact:true}).click();await box.waitFor({state:'detached'});
  // The reason stands in the menu of the task.
  const own=page.locator('main .task').filter({has:page.locator('[data-action="why-task"][data-id="1"]')});await own.locator('.task-options>summary').click();await own.locator('[data-action="why-task"]').click();const why=page.locator('.task-why');await why.waitFor();
  assert.match(await why.innerText(),de?/am wenigsten vor[\s\S]*25 Min\./:/least to do[\s\S]*25 min/);await why.getByRole('button').click();await why.waitFor({state:'detached'});
  // Somebody is ill: their task is offered to the others with a button that can be seen.
  assert.equal(await page.locator('.task-help-wanted').count(),0);
  await page.evaluate(()=>{const p=window.panel,d=window.careData,was=p.request.bind(p);d.people[1].sick=[{start:d.today,end:'2026-12-08'}];p.data=structuredClone(d);p.request=async(kind,x)=>{const out=await was(kind,x);if(x?.action==='time_off_set'){const who=d.people.find(y=>y.id===x.people[0]);who.sick=x.new?[{start:x.new.start,end:x.new.end}]:[];return structuredClone(d)}return out};p.render()});
  const help=page.locator('.task-help-wanted');await help.waitFor();assert.match(await help.innerText(),new RegExp(names[3]));assert.ok((await help.locator('.claim-button').boundingBox()).height>=43.5);
  await page.setViewportSize({width:430,height:1060});await page.evaluate(()=>scrollTo(0,0));await shoot(page,lang+'-tasks-help');await page.setViewportSize({width:390,height:844});
  // Calling in sick for oneself, and back again.
  await main.locator('.page-more>summary,[data-action="sick-report"]').first().click();if(await page.getByRole('button',{name:tr('Krank melden','Call in sick')}).first().isVisible())await page.getByRole('button',{name:tr('Krank melden','Call in sick')}).first().click();
  const dialog=page.locator('dialog[open]');await dialog.getByRole('button',{name:'Alex'}).click();await dialog.getByRole('button',{name:tr('Bis morgen','Until tomorrow')}).click();await sent(1);
  assert.deepEqual(await last(),{action:'time_off_set',people:['p'],new:{kind:'sick',start:day,end:'2026-12-07'}});await page.getByText(tr('Gute Besserung!','Get well soon!'),{exact:true}).waitFor();
  for(const x of ['','new']){await page.evaluate(x=>{localStorage.setItem('alltagshub:look:v1',x);window.panel.render()},x);for(const width of [320,820,1280,390]){await page.setViewportSize({width,height:900});await noOverflow(page)}}
  await page.evaluate(()=>{localStorage.removeItem('alltagshub:look:v1');window.panel.render()});
  await page.locator('[data-action="sick-over"][data-id="p"]').click();await sent(2);assert.deepEqual(await last(),{action:'time_off_set',people:['p'],old:{kind:'sick',start:day,end:'2026-12-07'}});
  assert.deepEqual(errors,[]);
 }finally{await page.close()}
});

// Deleting needs no question when it can be taken back. A tap during a quiet refresh is not lost, and a message stays on its page.
for(const look of ['','new'])await test('0.91 deleting can be undone, also while the page refreshes '+(look||'old look'),async()=>{
 const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 try{
  const items=['Milch','Brot','Äpfel'].map((name,i)=>({id:'i'+i,name,quantity:'',category:'other',custom_category:'',note:'',done:false,list_id:'',supermarket:''}));
  await careHousehold(page,'de',{data:{shopping:items,shopping_lists:[],access:{role:'admin',managed:false,restricted:false,others:true,person_id:'p',actions:['toggle','shopping_toggle','shopping_add','shopping_edit','shopping_delete']},preferences:{...fixture.preferences,shopping_enabled:true}}});
  await page.evaluate(look=>{if(look)localStorage.setItem('alltagshub:look:v1',look);const p=window.panel,d=window.careData,was=p.hass.callWS,all=[...d.shopping];window.slow=0;
   p.hass={...p.hass,callWS:async v=>{const out=await was(v),x=v.payload;if(v.type.endsWith('/get')&&window.slow)await new Promise(r=>setTimeout(r,window.slow));
    if(v.type.endsWith('/change')){d.revision=(d.revision||0)+1;if(x.action==='shopping_delete'){d.shopping=d.shopping.filter(y=>y.id!==x.id);return {...structuredClone(d),undo:'token-'+x.id}}if(x.action==='undo'){d.shopping=[...all];return structuredClone(d)}}return out}};p.render()},look);
  await route(page,'shopping');const names=()=>page.evaluate(()=>window.panel.data.shopping.length),undo=page.locator('.notice [data-action="undo-task"]');
  await page.locator('[data-action="shopping-delete"][data-id="i1"]').first().evaluate(n=>n.click());await undo.waitFor();assert.equal(await page.locator('dialog[open]').count(),0);assert.equal(await names(),2);
  // The tap comes in the middle of a refresh.
  await page.evaluate(()=>{window.slow=400;window.panel.load(true)});assert.equal(await page.evaluate(()=>window.panel.busy),true);await undo.click();await page.evaluate(()=>{window.slow=0});await page.waitForFunction(()=>window.panel.data.shopping.length===3);
  assert.deepEqual(await page.evaluate(()=>window.careCalls.filter(x=>x.action).map(x=>[x.action,x.token||x.id])),[['shopping_delete','i1'],['undo','token-i1']]);
  await page.getByText('Rückgängig gemacht.').waitFor();assert.equal(await undo.count(),0,'one step back, not two');
  await page.evaluate(()=>{const p=window.panel;p.tab='my-tasks';p.render()});assert.equal(await page.locator('.notice[role=status]').count(),0,'the message belongs to its page');
  assert.deepEqual(errors,[]);
 }finally{await page.close()}
});

// Nothing jumps while the app builds up, and it opens within its limit.
if(process.env.ALLTAGSHUB_BROWSER!=='webkit')for(const look of ['','new'])await test('0.91 the first screen comes quickly and stays in place '+(look||'old look'),async()=>{
 const page=await browser.newPage({viewport:{width:390,height:844}});
 try{
  await page.addInitScript(look=>{if(look)localStorage.setItem('alltagshub:look:v1',look);window.shifts=[];new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput)window.shifts.push(e.value)}).observe({type:'layout-shift',buffered:true})},look);
  const starts=[];for(let i=0;i<4;i++){const a=Date.now();await openHost077(page,'de',{data:lookData,finance:lookFinance});await page.waitForFunction(()=>window.panel?.data&&window.panel.shadowRoot.querySelector('main section'));starts.push(Date.now()-a);if(!i)continue;
   await page.waitForTimeout(400);assert.ok(await page.evaluate(()=>window.shifts.reduce((a,b)=>a+b,0))<0.1,'the page moves while it opens')}
  const warm=starts.slice(1).sort((a,b)=>a-b)[1];console.log('warm start '+(look||'old look')+': '+warm+' ms');assert.ok(warm<Number(process.env.ALLTAGSHUB_SLOW||1)*(process.env.CI?3000:1500),'opened in '+warm);
 }finally{await page.close()}
});

// A tick counts at once, also without a connection, and swapping a task needs the other person's yes.
for(const lang of ['de','en'])await test(lang+' 0.91 tasks: ticked at once, sent later, and swapped when both agree',async()=>{
 const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[],de=lang==='de',tr=(a,b)=>de?a:b;page.on('pageerror',e=>errors.push(e.message));const day='2026-12-06';
 try{
  await page.clock.install({time:new Date('2026-12-06T08:30:00+01:00')});
  const row=(id,name,x={})=>({...fixture.rows[0],id,task:'t'+id,name,date:day,person:'p',person_name:'Alex',minutes:10,done:false,skipped:false,room_ids:[],room_names:[],...x}),names=de?['Tisch abwischen','Bad putzen','Wäsche falten']:['Wipe the table','Clean the bathroom','Fold the laundry'];
  const rows=[row('1',names[0]),row('2',names[1],{minutes:35}),row('3',names[2],{person:'m',person_name:'Mila'})],tasks=rows.map(r=>({...fixture.tasks[0],id:r.task,name:r.name,minutes:r.minutes,enabled:true,planned:true,fixed:''}));
  await careHousehold(page,lang,{data:{self_person:'p',tasks,rows,calendar_rows:rows,overdue:[],swaps:[],access:{role:'admin',managed:false,restricted:false,others:true,person_id:'p',actions:['toggle','configure','self_assign','swap_ask','swap_answer','swap_cancel']}}});
  await page.evaluate(()=>{const p=window.panel,d=window.careData,was=p.hass.callWS;d.people.forEach((x,i)=>{x.entity='person.'+x.id});const states=Object.fromEntries(d.people.map(x=>['person.'+x.id,{state:'home',attributes:{user_id:'user-'+x.id,friendly_name:x.name}}]));window.sent=[];window.away=false;
   p.platformClient.isOnline=()=>!window.away;
   p.hass={...p.hass,states:{...p.hass.states,...states},callWS:async v=>{const x=v.payload;if(!v.type.endsWith('/change'))return was(v);if(window.away)throw Error('offline');window.sent.push(x);d.revision=(d.revision||0)+1;
    if(x.action==='toggle'){for(const r of d.rows)if(r.id===x.id)r.done=x.done;return {revision:d.revision}}
    if(x.action==='swap_ask')d.swaps=[{id:'s1',row:x.id,mine:true,name:'Mila',state:'open',give:{name:d.rows.find(r=>r.id===x.id).name,date:d.today,minutes:35},get:x.other?{name:d.rows.find(r=>r.id===x.other).name,date:d.today,minutes:10}:null}];
    if(x.action==='swap_cancel'||x.action==='swap_answer')d.swaps=[];return structuredClone(d)}};p.data=structuredClone(d);p.render()});
  await route(page,'my-tasks');const box=id=>page.locator('main [data-toggle="'+id+'"]').first(),undo=page.locator('.notice [data-action="undo-task"]');
  // Without a connection: ticked at once, kept on the device, sent when it is back.
  await page.evaluate(()=>{window.away=true;window.panel.render()});await box('1').check();assert.equal(await page.evaluate(()=>window.panel.data.rows[0].done&&!window.panel.busy),true);await undo.waitFor();assert.equal(await page.evaluate(()=>window.sent.length),0);
  await page.locator('.offline-queue').waitFor();await noOverflow(page);
  // Taking it back costs nothing, ticking again neither.
  await undo.click();assert.equal(await page.evaluate(()=>window.panel.data.rows[0].done),false);assert.equal(await page.evaluate(()=>window.panel.platformClient.pendingCount()),0);await box('1').check();
  await page.evaluate(()=>{window.away=false;return window.panel.platformClient.drain()});await page.waitForFunction(()=>window.sent.length===1&&!window.panel.platformClient.pendingCount());
  assert.deepEqual(await page.evaluate(()=>{const {action,id,done,offline_base}=window.sent[0];return {action,id,done,offline_base}}),{action:'toggle',id:'1',done:true,offline_base:{done:false}});await page.clock.runFor(2000);assert.equal(await page.locator('.offline-queue').count(),0);
  // Asking Mila to swap.
  const own=page.locator('main .task').filter({has:page.locator('[data-action="swap-ask"][data-id="2"]')});await own.locator('.task-options>summary').click();await own.locator('[data-action="swap-ask"]').click();const dialog=page.locator('dialog[open]');
  await dialog.getByRole('button',{name:'Mila'}).click();await dialog.getByRole('button',{name:names[2]}).click();
  const swaps=page.locator('.task-swaps');await swaps.waitFor();assert.deepEqual(await page.evaluate(()=>window.sent.at(-1)),{action:'swap_ask',id:'2',to:'m',other:'3'});assert.match(await swaps.innerText(),de?/Du wartest auf Mila/:/You are waiting for Mila/);assert.equal(await page.locator('[data-action="swap-ask"][data-id="2"]').count(),0,'one request for one task');
  await swaps.getByRole('button').click();await swaps.waitFor({state:'detached'});
  // Mila asks. The request also stands on the start page.
  await page.evaluate(([a,b])=>{const p=window.panel,d=window.careData;d.swaps=[{id:'s2',row:'3',mine:false,name:'Mila',state:'open',give:{name:a,date:d.today,minutes:35},get:{name:b,date:d.today,minutes:10}}];p.notice='';p.data=structuredClone(d);p.render()},[names[1],names[2]]);await swaps.waitFor();
  await page.setViewportSize({width:430,height:1000});await page.evaluate(()=>scrollTo(0,0));await shoot(page,lang+'-tasks-swap');
  for(const x of ['','new']){await page.evaluate(x=>{localStorage.setItem('alltagshub:look:v1',x);window.panel.render()},x);for(const width of [320,820,1280,390]){await page.setViewportSize({width,height:900});await noOverflow(page);for(const b of await swaps.getByRole('button').all())assert.ok((await b.boundingBox()).height>=43.5)}}
  await page.evaluate(()=>{localStorage.removeItem('alltagshub:look:v1');const p=window.panel;p.tab='dashboard';p.render()});await swaps.waitFor();await swaps.getByRole('button',{name:tr('Tauschen','Swap')}).click();await swaps.waitFor({state:'detached'});assert.deepEqual(await page.evaluate(()=>window.sent.at(-1)),{action:'swap_answer',id:'s2',yes:true});
  // A tick somebody else has overtaken is named once.
  await page.evaluate(()=>{const p=window.panel,was=p.hass.callWS;p.hass={...p.hass,callWS:async v=>{if(v.payload?.action==='toggle')throw Object.assign(Error('changed'),{code:'conflict'});return was(v)}};p.tab='my-tasks';p.render()});await box('2').evaluate(n=>n.click());
  const lost=page.locator('.task-lost');await page.clock.runFor(3000);await lost.waitFor();assert.match(await lost.innerText(),new RegExp(names[1]));await noOverflow(page);await lost.getByRole('button').click();await lost.waitFor({state:'detached'});
  assert.deepEqual(errors,[]);
 }finally{await page.close()}
});

// A week that gets too full is said early, once, and with a way to look at it.
for(const lang of ['de','en'])await test(lang+' 0.91 tasks: a full week is announced early',async()=>{
 const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[],de=lang==='de',tr=(a,b)=>de?a:b;page.on('pageerror',e=>errors.push(e.message));
 try{
  await page.clock.install({time:new Date('2026-12-06T08:30:00+01:00')});
  const heavy=[{person:'m',name:'Mila',mine:false,week:'2026-12-07',next:true,planned:200,limit:100,budget:false,day:'2026-12-10',day_minutes:90},{person:'p',name:'Alex',mine:true,week:'2026-12-07',next:true,planned:260,limit:180,budget:true,day:'2026-12-09',day_minutes:120},{person:'',name:'',mine:false,week:'2026-12-07',next:true,tasks:2,planned:45}];
  await careHousehold(page,lang,{data:{self_person:'p',week:'2026-11-30',insights:{heavy,durations:[],household:{months:[],people:[]},personal:null,kitchen:{}},access:{role:'admin',managed:false,restricted:false,others:true,person_id:'p',actions:['toggle','configure']}}});await route(page,'my-tasks');
  const box=page.locator('.task-heavy');await box.waitFor();assert.equal(await box.locator('.care-row').count(),3);assert.match(await box.locator('.care-row').first().innerText(),de?/wird voll für dich[\s\S]*260 Min\.[\s\S]*Vorgesehen 180 Min\./:/getting full for you[\s\S]*260 min[\s\S]*Intended 180 min/);assert.match(await box.innerText(),/Mila/);
  await page.setViewportSize({width:430,height:1000});await page.evaluate(()=>scrollTo(0,0));await shoot(page,lang+'-tasks-heavy');
  for(const x of ['','new']){await page.evaluate(x=>{localStorage.setItem('alltagshub:look:v1',x);window.panel.render()},x);for(const width of [320,820,1280,390]){await page.setViewportSize({width,height:900});await noOverflow(page);for(const b of await box.getByRole('button').all())assert.ok((await b.boundingBox()).height>=43.5)}}
  await page.evaluate(()=>{localStorage.removeItem('alltagshub:look:v1');const p=window.panel;p.tab='dashboard';p.render()});await box.waitFor();assert.equal(await box.locator('.care-row').count(),1,'the start page only speaks of the own week');
  await box.getByRole('button',{name:tr('Verstanden','Got it')}).click();await box.waitFor({state:'detached'});await page.evaluate(()=>{const p=window.panel;p.tab='my-tasks';p.render()});assert.equal(await box.locator('.care-row').count(),2,'said once');
  await box.getByRole('button',{name:tr('Woche ansehen','View week')}).first().click();await page.waitForFunction(()=>window.panel.tab==='week'&&window.panel.weekStart==='2026-12-07');
  assert.deepEqual(errors,[]);
 }finally{await page.close()}
});
// Children answer a request for a swap on their own page.
for(const lang of ['de','en'])await test(lang+' 0.91 tasks: a child is asked to swap',async()=>{
 const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[],de=lang==='de',tr=(a,b)=>de?a:b;page.on('pageerror',e=>errors.push(e.message));
 try{
  await page.clock.install({time:new Date('2027-01-12T07:30:00+01:00')});await timetableHousehold(page,lang,{role:'child'});await page.locator('main.child-dashboard').waitFor();
  await page.evaluate(x=>{const p=window.panel,was=p.hass.callWS;window.childCalls=[];p.hass={...p.hass,callWS:async v=>{if(v.payload?.action==='swap_answer'){window.childCalls.push(v.payload);return {...p.data,swaps:[]}}return was(v)}};p.data={...p.data,...x};p.render()},{swaps:[{id:'s',row:'3',mine:false,name:'Alex',state:'open',give:null,get:{name:de?'Tisch decken':'Set the table',date:'2026-12-06',minutes:10}}]});
  const box=page.locator('main.child-dashboard .task-swaps');await box.waitFor();assert.match(await box.innerText(),de?/Alex bittet dich um Hilfe[\s\S]*Tisch decken/:/Alex asks for your help[\s\S]*Set the table/);
  for(const width of [320,820,390]){await page.setViewportSize({width,height:844});await noOverflow(page)}
  await box.getByRole('button',{name:tr('Übernehmen','Take over')}).click();await page.waitForFunction(()=>window.childCalls.some(x=>x.action==='swap_answer'));assert.deepEqual(await page.evaluate(()=>window.childCalls.find(x=>x.action==='swap_answer')),{action:'swap_answer',id:'s',yes:true});
  assert.deepEqual(errors,[]);
 }finally{await page.close()}
});

// What the list costs stands below it, and one tap says whether a second shop is worth it.
for(const lang of ['de','en'])await test(lang+' 0.91 shopping: what the list costs and where it is cheaper',async()=>{
 const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[],de=lang==='de',tr=(a,b)=>de?a:b;page.on('pageerror',e=>errors.push(e.message));
 try{
  const names=de?['Milch','Brot','Käse','Salz']:['Milk','Bread','Cheese','Salt'],items=names.map((name,i)=>({id:'i'+i,name,quantity:'',category:'other',custom_category:'',note:'',done:false,list_id:'',supermarket:''})),shops=de?['Laden um die Ecke','Markt am Park']:['Corner shop','Park Market'];
  await careHousehold(page,lang,{data:{shopping:items,shopping_prices:{i0:119,i1:249,i2:329},shopping_lists:[],access:{role:'admin',managed:false,restricted:false,others:true,person_id:'p',actions:['toggle','shopping_toggle','shopping_add','shopping_edit','shopping_delete']},preferences:{...fixture.preferences,shopping_enabled:true}}});
  await page.evaluate(([names,shops])=>{const p=window.panel,d=window.careData,was=p.hass.callWS,row=(i,cents)=>({name:names[i],quantity:'',cents});
   p.hass={...p.hass,callWS:async v=>{const x=v.payload||{};if(x.action==='household_tools')return {today:d.today,revision:1,prices:[{store:null,total:697,unknown:1,items:names.map((name,i)=>row(i,[119,249,329,null][i]))}],basket:{count:4,home:{store:shops[0],total:737,items:[row(0,119),row(1,249),row(2,369)]},split:{saving:70,parts:[{store:shops[0],total:368,items:[row(0,119),row(1,249)]},{store:shops[1],total:299,items:[row(2,299)]}]}},lists:[],stores:[],spend:[],products:[]};
    if(x.action==='shopping_toggle'){d.shopping=d.shopping.map(y=>y.id===x.id?{...y,done:x.done}:y);return {revision:2}}return was(v)}}},[names,shops]);
  await route(page,'shopping');const line=page.locator('.basket-line');await line.waitFor();const said=async()=>(await line.innerText()).replace(/\s+/g,' ');
  assert.match(await said(),de?/Noch etwa 6,97 € Artikel ohne Preis 1/:/About €6\.97 Items without a price 1/);
  await page.locator('[data-shopping-toggle="i0"]').check();await page.waitForFunction(()=>/1[.,]19/.test(window.panel.shadowRoot.querySelector('.basket-line').textContent));assert.match(await said(),/5[.,]78/);
  await page.setViewportSize({width:430,height:1100});await page.evaluate(()=>scrollTo(0,0));await shoot(page,lang+'-shopping-value');
  for(const x of ['','new']){await page.evaluate(x=>{localStorage.setItem('alltagshub:look:v1',x);window.panel.render()},x);for(const width of [320,820,1280,390]){await page.setViewportSize({width,height:900});await settledNavigation(page);await noOverflow(page);assert.ok((await line.getByRole('button').boundingBox()).height>=43.5)}}
  await page.evaluate(()=>{localStorage.removeItem('alltagshub:look:v1');window.panel.render()});await line.getByRole('button').click();const plan=page.locator('.basket-plan');await plan.waitFor();
  assert.match((await plan.innerText()).replace(/\s+/g,' '),de?/Zwei Läden sparen 0,70 €.*Alles in einem Laden: Laden um die Ecke 7,37 €/:/Two shops save €0\.70.*Everything in one shop: Corner shop €7\.37/);assert.equal(await plan.locator('details').count(),2);
  await plan.locator('details').last().locator('summary').click();assert.match(await plan.locator('details').last().innerText(),new RegExp(names[2]));
  for(const width of [320,820,390]){await page.setViewportSize({width,height:844});const box=await page.locator('.hp-dialog').evaluate(n=>[n.scrollWidth-n.clientWidth,...[...n.querySelectorAll('.basket-plan summary')].map(x=>x.getBoundingClientRect().height)]);assert.ok(box[0]<=1&&box.slice(1).every(h=>h>=43.5),JSON.stringify(box))}
  await page.setViewportSize({width:430,height:900});await shoot(page,lang+'-shopping-compare');
  // Without any price nothing is claimed.
  await page.locator('.hp-dialog').getByRole('button',{name:tr('Schließen','Close')}).click();await page.evaluate(()=>{const p=window.panel;p.data={...p.data,shopping_prices:{}};p.render()});assert.equal(await line.isVisible(),false);
  assert.deepEqual(errors,[]);
 }finally{await page.close()}
});

// Rice, sauce and salad are ready at the same time, because the plan says when to start which one.
for(const lang of ['de','en'])await test(lang+' 0.91 cooking: everything ready together',async()=>{
 const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[],de=lang==='de',tr=(a,b)=>de?a:b;page.on('pageerror',e=>errors.push(e.message));
 try{
  await page.clock.install({time:new Date('2026-11-23T17:00:00Z')});
  const meal=(id,title)=>({id,date:fixture.today,slot:'dinner',title,recipe_id:id,recipe_available:true,servings:4,base_servings:4,note:'',diners:[]}),items=[meal('r1',tr('Ofenkartoffeln','Baked potatoes')),meal('r2',tr('Kräuterquark','Herb dip'))];
  await careHousehold(page,lang,{data:{today_meals:{items,total:2},access:{role:'member',managed:true,restricted:false,others:true,person_id:'p',actions:['timer_plan','timer_start']},preferences:{...fixture.preferences,meals_enabled:true,recipes_enabled:true}}});
  await page.evaluate(()=>{const p=window.panel,was=p.hass.callWS;window.cooked=[];p.hass={...p.hass,config:{...p.hass.config,time_zone:'UTC'},callWS:async v=>{const x=v.payload||{};if(x.action==='meal_cards')return {items:x.ids.map(id=>({id,time:'',minutes:{r1:50,r2:10}[id],image:''}))};if(x.action==='timer_plan'){window.cooked.push(x.items);return {...window.careData,revision:9}}return was(v)}};p.render()});
  await route(page,'dashboard');await page.getByRole('button',{name:tr('Alles gleichzeitig fertig','Everything ready together')}).click();const box=page.locator('.cook-plan');await box.waitFor();
  const order=()=>box.locator('li').evaluateAll(n=>n.map(x=>x.querySelector('b').textContent+' '+x.querySelector('span').textContent));
  await page.waitForFunction(()=>window.panel.shadowRoot.querySelectorAll('.cook-plan li').length===2);assert.deepEqual(await order(),['17:00 '+items[0].title,'17:40 '+items[1].title]);assert.equal(await box.locator('input[type=time]').inputValue(),'17:50');
  await box.locator('input[type=time]').fill('18:30');assert.deepEqual(await order(),['17:40 '+items[0].title,'18:20 '+items[1].title]);
  await box.getByRole('button',{name:tr('Weiteres Gericht','Another dish')}).click();const last=box.locator('.cook-plan-dish').last();await last.locator('input').first().fill(tr('Salat','Salad'));await last.locator('input[type=number]').fill('15');
  assert.deepEqual((await order())[1],'18:15 '+tr('Salat','Salad'));await page.setViewportSize({width:430,height:900});await shoot(page,lang+'-cook-plan');
  for(const x of ['','new']){await page.evaluate(x=>{localStorage.setItem('alltagshub:look:v1',x);window.panel.toggleAttribute('data-look',false)},x);for(const width of [320,820,1280,390]){await page.setViewportSize({width,height:844});const bad=await box.evaluate(n=>[n.scrollWidth-n.clientWidth>1,...[...n.querySelectorAll('button:not([hidden]),input')].map(b=>b.getBoundingClientRect().height<43.5&&b.textContent)].filter(Boolean));assert.deepEqual(bad,[])}}
  await box.locator('input[type=time]').fill('17:20');assert.match(await box.locator('.cook-plan-late').innerText(),/17:50/);await box.locator('.cook-plan-late button').click();assert.equal(await box.locator('input[type=time]').inputValue(),'17:50');
  await box.locator('input[type=time]').fill('18:30');await box.getByRole('button',{name:tr('Erinnere mich','Remind me')}).click();await box.waitFor({state:'detached'});
  const sent=(await page.evaluate(()=>window.cooked))[0];assert.deepEqual(sent.map(x=>x.title),[items[0].title,tr('Salat','Salad'),items[1].title]);assert.ok(sent[0].seconds>2300&&sent[0].seconds<=2400,JSON.stringify(sent));
  assert.deepEqual(errors,[]);
 }finally{await page.close()}
});

// Everybody taps the own stars, the recipe shows what the household thinks on average.
for(const lang of ['de','en'])await test(lang+' 0.91 recipes: everybody gives stars',async()=>{
 const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[],de=lang==='de',tr=(a,b)=>de?a:b;page.on('pageerror',e=>errors.push(e.message));
 try{
  await careHousehold(page,lang,{data:{access:{role:'member',managed:true,restricted:false,others:true,person_id:'p',actions:['recipe_rate','recipe_favorite','recipe_edit']},preferences:{...fixture.preferences,recipes_enabled:true}}});
  await page.evaluate(title=>{const p=window.panel,was=p.hass.callWS;window.rated=[];const dish={...p.recipeBlank(),id:'r1',title,totalTime:'30 min',ingredients:'200 g Couscous',instructions:'1. '+title,favorite:false,rating:2,ratings:{g:4},rate_for:['p','m']};
   const mean=()=>{const v=Object.values(dish.ratings);return Math.round(v.reduce((a,b)=>a+b,0)/v.length*10)/10};
   p.hass={...p.hass,callWS:async v=>{const x=v.payload||{};if(v.type.endsWith('/recipe_read')){if(x.action==='detail')return structuredClone(dish);if(x.action==='list')return {items:[{...structuredClone(dish),rating:mean()}],total:1,page:0,page_size:20,categories:[],tags:[],cookbooks:[]};return {items:[],entries:[]}}
    if(x.action==='recipe_rate'){window.rated.push([x.person,x.stars]);if(x.stars)dish.ratings[x.person]=x.stars;else delete dish.ratings[x.person];return {...window.careData,revision:9}}return was(v)}}},tr('Bunter Couscous','Colourful couscous'));
  await route(page,'recipes');await page.locator('.recipe-row').waitFor();assert.match(await page.locator('.recipe-row small').first().innerText(),/^★ 4 · 30 min/);
  await page.locator('[data-action="recipe-open"]').click();const box=page.locator('.recipe-stars');await box.waitFor();
  assert.deepEqual(await box.locator('.star-name').allInnerTexts(),['Alex','Mila',tr('Oma Ruth','Grandma Ruth')]);assert.equal(await box.locator('.star-row').last().locator('button').count(),0);assert.match(await box.locator('.star-sum').innerText(),/4/);
  const star=(who,n)=>box.locator('[data-id="'+who+'|'+n+'"]');
  await star('p',5).click();await page.waitForFunction(()=>window.panel.shadowRoot.querySelectorAll('.star-row:first-of-type .is-on,.star-row [data-id^="p|"].is-on').length===5);await star('m',4).click();await page.waitForFunction(()=>/4[.,]3/.test(window.panel.shadowRoot.querySelector('.star-sum').textContent));
  await page.setViewportSize({width:430,height:900});await box.scrollIntoViewIfNeeded();await shoot(page,lang+'-recipe-stars');
  for(const x of ['','new']){await page.evaluate(x=>{localStorage.setItem('alltagshub:look:v1',x);window.panel.render()},x);for(const width of [320,820,1280,390]){await page.setViewportSize({width,height:900});await settledNavigation(page);await noOverflow(page);const b=await star('p',5).boundingBox();assert.ok(b.width>=43.5&&b.height>=43.5,JSON.stringify(b))}}
  await star('m',4).click();await page.waitForFunction(()=>window.rated.length===3);assert.deepEqual(await page.evaluate(()=>window.rated),[['p',5],['m',4],['m',0]]);
  assert.deepEqual(errors,[]);
 }finally{await page.close()}
});

// The display wakes with movement, goes black without it, and follows who is home.
for(const lang of ['de','en'])await test(lang+' 0.91 wall display: movement, who is home and burn-in',async()=>{
 const page=await browser.newPage({viewport:{width:1280,height:800}}),errors=[],de=lang==='de',tr=(a,b)=>de?a:b;page.on('pageerror',e=>errors.push(e.message));
 try{
  await page.clock.install({time:new Date('2026-11-23T10:00:00Z')});await openHost077(page,lang);
  await page.evaluate(()=>{Element.prototype.requestFullscreen=async()=>{};const p=window.panel,today=p.data.today,row=(id,person,name)=>({id,name,person,date:today,done:false,task:id});
   p.data={...p.data,people:[{id:'a',name:'Alex',entity:'person.alex'},{id:'m',name:'Mila',entity:'person.mila'}],rows:[row('r1','a','Staubsaugen'),row('r2','m','Tisch decken')],shopping:[{id:'s1',name:'Milch',quantity:'1 l',done:false,list_id:''}],
    preferences:{...p.data.preferences,wall_idle:5,wall_night:false,wall_tasks:true,wall_shopping:true,shopping_enabled:true,wall_profiles:[],wall_experience:{mode:'clock',source:'',position:'center',fit:'cover',scale:100,overlays:['clock'],actions:[]},wall_options:{motion:['binary_sensor.flur'],motion_dark:10,burn_in:true,home_only:true,home_cards:{shopping:['person.alex']}}}};
   window.state=(id,state)=>{window.host.hass={...window.host.hass,states:{...window.host.hass.states,[id]:{entity_id:id,state,attributes:{}}}};if(p.hass!==window.host.hass)p.hass=window.host.hass};
   window.state('binary_sensor.flur','off');window.state('person.alex','home');window.state('person.mila','home');p.startWall()});
  const wall=page.locator('.wall'),saver=page.locator('.wall-saver'),names=()=>wall.locator('.wall-person-name').allInnerTexts(),card=wall.locator('[data-wall-widget=shopping]');await wall.waitFor();assert.deepEqual(await names(),['Alex','Mila']);assert.equal(await card.count(),1);
  await page.evaluate(()=>window.state('person.alex','not_home'));await card.waitFor({state:'detached'});assert.deepEqual(await names(),['Mila']);
  await page.evaluate(()=>window.state('person.mila','not_home'));await page.waitForFunction(()=>window.panel.shadowRoot.querySelectorAll('.wall-person-name').length===2);
  await page.evaluate(()=>window.state('person.alex','home'));await card.waitFor();
  assert.ok(await wall.evaluate(n=>n.hasAttribute('data-wall-drift')&&n.scrollWidth<=n.clientWidth));const first=await wall.evaluate(n=>getComputedStyle(n.querySelector('.wall-body')).translate);
  await page.clock.runFor(4*60000);assert.notEqual(await wall.evaluate(n=>getComputedStyle(n.querySelector('.wall-body')).translate),first);
  await page.clock.runFor(80000);await saver.waitFor();const place=await saver.getAttribute('data-position');assert.equal(await saver.locator('.wall-clock').count(),1);await page.clock.runFor(150000);assert.notEqual(await saver.getAttribute('data-position'),place);
  await page.clock.runFor(4*60000);await page.locator('.wall-saver.is-dark').waitFor();assert.equal((await saver.innerText()).trim(),'');assert.equal(await saver.evaluate(n=>getComputedStyle(n).backgroundColor),'rgb(0, 0, 0)');
  await page.evaluate(()=>window.state('binary_sensor.flur','on'));await saver.waitFor({state:'detached'});await page.clock.runFor(12*60000);assert.equal(await saver.count(),0,'somebody is still there');
  await page.evaluate(()=>window.state('binary_sensor.flur','unavailable'));await page.clock.runFor(12*60000);await saver.waitFor();assert.equal(await page.locator('.wall-saver.is-dark').count(),0,'without a sensor nothing goes black');
  await page.evaluate(()=>window.state('binary_sensor.flur','off'));await page.clock.runFor(10000);await page.locator('.wall-saver.is-dark').waitFor();await page.evaluate(()=>window.state('binary_sensor.flur','unavailable'));await page.clock.runFor(10000);await saver.waitFor({state:'detached'});
  assert.deepEqual(errors,[]);
 }finally{await page.close()}
});
for(const lang of ['de','en'])await test(lang+' 0.91 wall display setup: movement and who is home',async()=>{
 const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[],de=lang==='de',tr=(a,b)=>de?a:b;page.on('pageerror',e=>errors.push(e.message));
 try{
  await openSettingsPanel(page,lang,{wall_idle:5,shopping_enabled:true});await page.evaluate(name=>{const p=window.panel,h=p.hass,s=(id,a,state='off')=>[id,{entity_id:id,state,attributes:a}];p.draft.people=p.draft.people.map((x,i)=>({...x,entity:'person.p'+i}));p.hass={...h,states:{...h.states,...Object.fromEntries([s('binary_sensor.hall',{friendly_name:name,device_class:'motion'}),s('binary_sensor.door',{friendly_name:'Door',device_class:'door'})])}};p.render()},tr('Flur Bewegung','Hall motion'));
  const wall=page.locator('[data-settings-group="wall"]'),options=()=>page.evaluate(()=>window.panel.draft.preferences.wall_options||{});if(await wall.getAttribute('open')===null)await wall.locator(':scope > summary').click();
  await wall.locator('[data-wall-open="default"]').click();await wall.locator('[data-wall-open="rest"]').click();const motion=wall.locator('select[data-wall-set="motion"]');assert.equal(await motion.locator('option').count(),2,'only motion sensors');
  await motion.selectOption('binary_sensor.hall');await wall.locator('select[data-wall-set="motion_dark"]').selectOption('10');await wall.locator('input[data-wall-set="burn_in"]').check();assert.deepEqual(await options(),{motion:['binary_sensor.hall'],motion_dark:10,burn_in:true});
  const sizes=async()=>{for(const look of ['','new']){await page.evaluate(look=>window.panel.toggleAttribute('data-look',look==='new'),look);for(const width of [320,820,1280,390]){await page.setViewportSize({width,height:844});await adapted(page);await noOverflow(page)}}await page.evaluate(()=>window.panel.removeAttribute('data-look'))};await sizes();
  await page.setViewportSize({width:430,height:1000});await wall.locator('input[data-wall-set="burn_in"]').scrollIntoViewIfNeeded();await wall.locator('.wall-setup-device').first().evaluate(n=>n.scrollIntoView({block:'center'}));await shoot(page,lang+'-wall-motion');
  await wall.locator('[data-wall-back]').click();await wall.locator('[data-wall-open="content"]').click();await wall.locator('input[data-wall-set="home_only"]').check();await wall.locator('select[data-wall-set="home-card"]').selectOption('shopping');
  const who=wall.locator('[data-wall-set^="home-shopping-"]');assert.ok(await who.count()>=2);await who.first().click();const now=await options();assert.equal(now.home_only,true);assert.equal(now.home_cards.shopping.length,await who.count()-1);assert.equal(await who.first().getAttribute('aria-pressed'),'false');await sizes();
  await page.setViewportSize({width:430,height:1000});await who.first().evaluate(n=>n.scrollIntoView({block:'center'}));await shoot(page,lang+'-wall-home');
  await wall.locator('.wall-setup-device button').first().click();assert.deepEqual((await options()).home_cards,{});assert.deepEqual(errors,[]);
 }finally{await page.close()}
});

// When nothing can be loaded the page says so in plain words, and the menu still looks like a menu.
for(const lang of ['de','en'])await test(lang+' 0.91 start problem: clear words, retry and a tidy menu',async()=>{
 const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[],de=lang==='de',tr=(a,b)=>de?a:b;page.on('pageerror',e=>errors.push(e.message));
 try{
  await page.clock.install({time:new Date('2026-11-23T10:00:00Z')});await openHost077(page,lang);
  await page.evaluate(()=>{const p=window.panel,was=p.hass.callWS;window.gets=0;window.failure={code:'unknown_error',message:'Unknown error'};p.hass={...p.hass,callWS:async v=>{if(v.type==='haushalt_planer/get'){window.gets++;if(window.failure)throw window.failure}return was(v)}};p.data=null;return p.load()});
  const box=page.locator('main .start-problem');await box.waitFor();
  assert.equal(await box.locator('h2').innerText(),tr('Alltagshub lässt sich gerade nicht öffnen','Alltagshub cannot open right now'));assert.match(await box.innerText(),tr(/Eure Daten sind sicher/,/Your data is safe/));
  assert.equal(await page.locator('main .error').count(),0);assert.doesNotMatch(await page.locator('main:has(> .start-problem)').innerText(),/wird geladen|Loading household/);
  await box.locator('details summary').click();assert.match(await box.locator('details').innerText(),/Unknown error/);
  for(const look of ['','new']){await page.evaluate(look=>{localStorage.setItem('alltagshub:look:v1',look);window.panel.render()},look);
   for(const width of [320,820,1280,390]){await page.setViewportSize({width,height:844});await noOverflow(page);const b=await box.locator('button').first().boundingBox();assert.ok(b.height>=43.5)}
   await page.locator('.header-more>summary').click();const item=page.locator('.header-more-menu [data-look-toggle]');await item.waitFor();
   const seen=await item.evaluate(n=>{const icon=n.querySelector('svg')?.getBoundingClientRect(),menu=[...n.parentElement.children];return {icon:icon&&[icon.width,icon.height],row:n.getBoundingClientRect().height,at:menu.indexOf(n),version:menu.findIndex(x=>x.matches('small,.header-version-row')),widths:menu.filter(x=>x.localName==='button').map(x=>Math.round(x.getBoundingClientRect().left))}});
   if(process.env.SP)await page.screenshot({path:process.env.SP+'/sp-'+lang+look+'.png'});
   assert.deepEqual(seen.icon,[20,20]);assert.ok(seen.row<=56);assert.ok(seen.at<seen.version);
   await page.keyboard.press('Escape')}
  // While Home Assistant is still starting the page waits and opens by itself.
  await page.evaluate(()=>{window.failure={code:'unknown_command',message:'Unknown command.'};return window.panel.load()});await page.waitForFunction(t=>window.panel.shadowRoot.querySelector('.start-problem h2').textContent===t,tr('Alltagshub startet noch','Alltagshub is still starting'));
  const before=await page.evaluate(()=>window.gets);await page.clock.runFor(16000);assert.ok(await page.evaluate(()=>window.gets)>before);
  await page.evaluate(()=>{window.failure=null});await box.locator('button').first().click();await page.waitForFunction(()=>window.panel.data&&!window.panel.shadowRoot.querySelector('.start-problem'));
  const after=await page.evaluate(()=>window.gets);await page.clock.runFor(40000);assert.ok(await page.evaluate(()=>window.gets)-after<=2,'no retry once it works');assert.deepEqual(errors,[]);
 }finally{await page.close()}
});

await browser.close();await new Promise(r=>server.close(r))}
