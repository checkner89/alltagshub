import {seasonalGreeting} from '../custom_components/haushalt_planer/static/seasonal-greetings.js';
import {servingsOf} from '../custom_components/haushalt_planer/static/recipe-yield.js';
import {holidayRegions} from '../custom_components/haushalt_planer/static/holiday-regions.js';
import {findFaq} from '../custom_components/haushalt_planer/static/faq-center.js';
import * as kitchenStudio from '../custom_components/haushalt_planer/static/kitchen-studio.js';
import * as money from '../custom_components/haushalt_planer/static/money.js';
import * as startState from '../custom_components/haushalt_planer/static/start-state.js';
import * as taskHelp from '../custom_components/haushalt_planer/static/task-help.js';
import * as accessDevices from '../custom_components/haushalt_planer/static/access-devices.js';
import * as tripDue from '../custom_components/haushalt_planer/static/trip-due.js';
import * as recipeStars from '../custom_components/haushalt_planer/static/recipe-stars.js';
import * as householdWords from '../custom_components/haushalt_planer/static/household-words.js';
import * as ownerUi from '../custom_components/haushalt_planer/static/owner-ui.js';
import * as cookPlan from '../custom_components/haushalt_planer/static/cook-plan.js';
import * as taskSwap from '../custom_components/haushalt_planer/static/task-swap.js';
import {findTaskRow} from '../custom_components/haushalt_planer/static/task-outbox.js';
import {unitsField} from '../custom_components/haushalt_planer/static/units.js';
import {taskMutationNotice} from '../custom_components/haushalt_planer/static/task-feedback.js';
import {activeRules,followStart,refreshRepeat,repeatClick,repeatFields,repeatRules,setEvery} from '../custom_components/haushalt_planer/static/repeat-ui.js';
import {ambiguousRecipeNumbers,normalizeRecipeNumber,isPackagedIngredient} from '../custom_components/haushalt_planer/static/recipe-quantity.js';
import './task-workspace.test.mjs';
import {NAV_ICON_PATHS,navIconPath,navIconMarkup,displayDate,displayDates,formatVisibleDates} from '../custom_components/haushalt_planer/static/design-system.js';
import './theme.test.mjs';
import './organization-ui.test.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {byStore} from '../custom_components/haushalt_planer/static/shopping-view.js';
import {supportBlockMarkup} from '../custom_components/haushalt_planer/static/star-hint.js';
import {consumeAndroidRoute} from '../custom_components/haushalt_planer/static/android-route.js';
import {PlatformClient} from '../custom_components/haushalt_planer/static/platform-client.js';
import {upcomingFamilyEvents,familyEventTiming} from '../custom_components/haushalt_planer/static/family-calendar-ui.js';
test('family calendar relative timing respects all-day boundaries and expired events',()=>{const today='2026-12-06',now=Date.parse('2026-12-06T09:00:00Z');assert.deepEqual(familyEventTiming({start:'2026-12-06T09:15:00Z',end:'2026-12-06T10:00:00Z'},today,now),{kind:'relative',value:15,unit:'minute'});assert.deepEqual(familyEventTiming({start:'2026-12-06T08:30:00Z',end:'2026-12-06T09:30:00Z'},today,now),{kind:'now'});assert.equal(familyEventTiming({start:'2026-12-06T08:00:00Z',end:'2026-12-06T09:00:00Z'},today,now),null);assert.deepEqual(familyEventTiming({start:'2026-12-07',end:'2026-12-08'},today,now),{kind:'relative',value:1,unit:'day'});assert.deepEqual(familyEventTiming({start:'2026-12-05',end:'2026-12-07'},today,now),{kind:'today'});assert.equal(familyEventTiming({start:'2026-12-05',end:'2026-12-06'},today,now),null)});
test('family calendar filters expired events and deduplicates overlapping weeks',()=>{const future={calendar:'calendar.school',start:'2026-12-03',end:'2026-12-04',summary:'Parent Meeting'},timed={calendar:'calendar.care',start:'2026-12-02T10:00:00Z',end:'2026-12-02T11:00:00Z',summary:'Care'};assert.deepEqual(upcomingFamilyEvents([future,future,timed,{...future,end:'2026-12-01'},{...timed,end:'2026-11-30T10:00:00Z'}],'2026-12-01',Date.parse('2026-12-01T10:00:00Z')),[timed,future])});
import {recipeInput,aiEntityStatus,aiErrorKey} from '../custom_components/haushalt_planer/static/ai-ui.js';
test('AI recipe input copies only explicit recipe text and never images, source URL or internal IDs',()=>{const result=recipeInput({title:'Pasta',yield:'2',ingredients:'200 g pasta',instructions:'Cook',notes:'Note',id:'SECRET_ID',link:'https://example.com/secret',images:['PRIVATE_IMAGE'],nutrition:'Unverified'});assert.match(result,/Pasta/);assert.match(result,/Servings: 2/);assert.doesNotMatch(result,/SECRET_ID|PRIVATE_IMAGE|https:|Unverified/);assert.equal(recipeInput({title:'a'.repeat(12001)}).length,12001)});
import {todaySummary,timerRemaining,shoppingBatch,coalescedRead,familyAgenda,householdAgenda} from '../custom_components/haushalt_planer/static/experience-ui.js';
test('personal today summary deduplicates tasks, excludes skipped and unrelated members',()=>{const data={today:'2026-12-01',self_person:'a',people:[{id:'a',name:'Alex'}],rows:[{id:'1',person:'a',name:'A',date:'2026-12-01'},{id:'2',person:'b',name:'B',date:'2026-12-01'},{id:'3',person:'a',name:'Done',date:'2026-12-01',done:true},{id:'4',person:'a',date:'2026-12-01',skipped:true}],overdue:[{id:'5',person:'a',name:'Older',date:'2026-11-30'},{id:'5',person:'a',name:'Older',date:'2026-11-30'}]};const s=todaySummary(data);assert.equal(s.person,'Alex');assert.equal(s.open,1);assert.equal(s.done,1);assert.equal(s.overdue,1);assert.deepEqual(s.next.map(x=>x.id),['5','1'])});
test('timer uses absolute deadline rather than interval drift',()=>{assert.equal(timerRemaining(10500,1000),10);assert.equal(timerRemaining(1000,2000),0)});
test('batch shopping is bounded, deduplicated and scoped to chosen list',()=>{assert.deepEqual(shoppingBatch('Milk | 2 l\nmilk | 2 l\n- Bread','store'),[{name:'Milk',quantity:'2 l',category:'other',list_id:'store'},{name:'Bread',quantity:'',category:'other',list_id:'store'}]);for(const input of ['','a'.repeat(121),Array.from({length:51},(_,i)=>'item '+i).join('\n'),'Milk | 2 | 3'])assert.throws(()=>shoppingBatch(input))});
test('AI entities require text generation when features are advertised and errors stay classified',()=>{assert.equal(aiEntityStatus('ai_task.text',{state:'unknown',attributes:{supported_features:7}}),'available');assert.equal(aiEntityStatus('ai_task.evaluation',{state:'unknown',attributes:{supported_features:10}}),'unsupported');assert.equal(aiEntityStatus('ai_task.text',{state:'unavailable',attributes:{supported_features:7}}),'unavailable');assert.equal(aiEntityStatus('conversation.example',{state:'unknown'}),'other');assert.equal(aiEntityStatus('ai_task.legacy',{state:'unknown'}),'available');assert.equal(aiErrorKey({code:'timeout',message:'PRIVATE'}),'timeout');assert.equal(aiErrorKey({code:'arbitrary',message:'PRIVATE'}),'unavailable')});
test('family weekly agenda uses HA timezone, bounds dates and deduplicates occurrences',()=>{const e={id:'a',kind:'exam',title:'Exam',occurrence:'2026-12-01T23:30:00Z'},late={id:'late',kind:'appointment',occurrence:'2026-12-09T12:00:00Z'},old={id:'old',kind:'appointment',occurrence:'2026-12-01T12:00:00Z'};assert.deepEqual(familyAgenda({upcoming:[e,e,late,old]},'2026-12-02','Europe/Berlin').map(x=>[x.day,x.rows.map(y=>y.id)]),[['2026-12-02',['a']]])});
test('shared family agenda excludes personal spaces, notes and health logs and omits notes from events',()=>{const event={id:'a',kind:'school_event',title:'School',occurrence:'2026-12-02T12:00:00Z',note:'SECRET_NOTE'};const profiles=[{id:'family',name:'Fictional family',profile_type:'family',upcoming:[event,{...event,id:'n',kind:'note',title:'SECRET_NOTE'},{...event,id:'m',kind:'bottle',title:'SECRET_HEALTH'}]},{id:'personal',name:'SECRET_PERSON',profile_type:'personal',upcoming:[event]}];const rows=householdAgenda(profiles,'2026-12-02','Europe/Berlin');assert.equal(rows.length,1);assert.equal(rows[0].profileId,'family');assert.doesNotMatch(JSON.stringify(rows),/SECRET/);const many=Array.from({length:8},(_,i)=>({id:String(i),profile_type:'family',upcoming:Array.from({length:12},(_,j)=>({...event,id:String(j)}))}));assert.equal(householdAgenda(many,'2026-12-02').length,40)});
import {webcrypto} from 'node:crypto';
import {encryptPrivateBackup,decryptPrivateBackup,BACKUP_FORMAT} from '../custom_components/haushalt_planer/static/private-backup-ui.js';
test('concurrent media reads share only the same owner and scope; rejection is retryable',async()=>{const owner={},other={};let runs=0;const read=async()=>++runs;const a=coalescedRead(owner,'a',read),b=coalescedRead(owner,'a',read);assert.equal(a,b);assert.equal(await a,1);assert.equal(await coalescedRead(other,'a',read),2);assert.equal(await coalescedRead(owner,'b',read),3);await assert.rejects(coalescedRead(owner,'c',()=>{throw Error('fail')}));assert.equal(await coalescedRead(owner,'c',read),4)});
test('encrypted private backup roundtrip authenticates content, randomizes ciphertext and rejects wrong password',async()=>{const doc={version:1,record:{name:'Fictional private profile',events:{a:{note:'Demo note'}}}},password='long-demo-password';const a=await encryptPrivateBackup(doc,password,webcrypto),b=await encryptPrivateBackup(doc,password,webcrypto);assert.equal(a.format,BACKUP_FORMAT);assert.notEqual(a.salt,b.salt);assert.notEqual(a.iv,b.iv);assert.doesNotMatch(JSON.stringify(a),/Fictional|Demo note|long-demo-password/);assert.deepEqual(await decryptPrivateBackup(a,password,webcrypto),doc);await assert.rejects(decryptPrivateBackup(a,'wrong-demo-password',webcrypto));const bytes=Buffer.from(a.data,'base64');bytes[0]^=1;await assert.rejects(decryptPrivateBackup({...a,data:bytes.toString('base64')},password,webcrypto));await assert.rejects(decryptPrivateBackup({...a,iterations:1},password,webcrypto));await assert.rejects(encryptPrivateBackup(doc,'short',webcrypto))});
import {installSettingsMerge,mergeSettings} from '../custom_components/haushalt_planer/static/settings-merge.js';
import * as demoHomes from '../custom_components/haushalt_planer/static/demo-homes.js';
import {demoProgressPanel,personalProgressSettings,missionPanel,missionAction,progressSettings,progressDetails,DESIGN_CSS,displayDateTime,displayMonth,formatDuration,setDateLanguage,drawPage,dayFormat} from '../custom_components/haushalt_planer/static/design-system.js';
class FakeElement {
  attachShadow(){this.shadowRoot={innerHTML:'',addEventListener(){},querySelector(){return null},querySelectorAll(){return []}}}
  setAttribute(){} removeAttribute(){}
}
const data={today:'2026-11-29',week:'2026-11-23',calendar_week:'2026-11-23',calendar_mode:'current',calendar_rows:[],rows:[],overdue:[],people:[],tasks:[{id:'t',name:'Staubsaugen <test>',description:'Beschreibung',planned:false}],next_rows:[],revision:1,preferences:{planned_time:true,actual_time:true,guide_done:true},protected:false,settings_unlocked:true};
for(const lang of ['de','en']){
  const src=readFileSync(new URL('../custom_components/haushalt_planer/static/panel_'+lang+'.js',import.meta.url),'utf8');
  const Panel=new Function('holidayRegions','demoProgressPanel','personalProgressSettings','missionPanel','missionAction','progressSettings','progressDetails','taskMutationNotice','activeRules','followStart','refreshRepeat','repeatClick','repeatFields','repeatRules','setEvery','ambiguousRecipeNumbers','normalizeRecipeNumber','isPackagedIngredient','HTMLElement','DESIGN_CSS','PlatformClient','consumeAndroidRoute','navIconMarkup','displayDate','displayDates','formatVisibleDates','displayDateTime','displayMonth','formatDuration','setDateLanguage','drawPage','dayFormat','supportBlockMarkup','seasonalGreeting','servingsOf',...Object.keys(kitchenStudio),...Object.keys(money),...Object.keys(demoHomes),...Object.keys(taskHelp),...Object.keys(accessDevices),...Object.keys(tripDue),...Object.keys(startState),...Object.keys(taskSwap),...Object.keys(recipeStars),...Object.keys(cookPlan),'findTaskRow','unitsField','byStore',...Object.keys(householdWords),...Object.keys(ownerUi),src.replace(/^import .*?;\n/gm,'').replace('export {HaushaltPanel};','return HaushaltPanel;'))(holidayRegions,demoProgressPanel,personalProgressSettings,missionPanel,missionAction,progressSettings,progressDetails,taskMutationNotice,activeRules,followStart,refreshRepeat,repeatClick,repeatFields,repeatRules,setEvery,ambiguousRecipeNumbers,normalizeRecipeNumber,isPackagedIngredient,FakeElement,DESIGN_CSS,PlatformClient,consumeAndroidRoute,navIconMarkup,displayDate,displayDates,formatVisibleDates,displayDateTime,displayMonth,formatDuration,setDateLanguage,drawPage,dayFormat,supportBlockMarkup,seasonalGreeting,servingsOf,...Object.values(kitchenStudio),...Object.values(money),...Object.values(demoHomes),...Object.values(taskHelp),...Object.values(accessDevices),...Object.values(tripDue),...Object.values(startState),...Object.values(taskSwap),...Object.values(recipeStars),...Object.values(cookPlan),findTaskRow,unitsField,byStore,...Object.values(householdWords),...Object.values(ownerUi));
  installSettingsMerge(Panel);
  const make=()=>{const p=new Panel();p._hass={user:{is_admin:true},states:{},services:{notify:{}}};p.data=structuredClone(data);return p};
  test(lang+' completed occurrence has an undo action and next date',async()=>{
    const p=make();p.tab='week';
    p.request=async()=>({...p.data,rows:[{id:'one',task:'t',done:true,date:'2026-11-23'},{id:'two',task:'t',date:'2026-11-25'}]});
    await p.mutate({action:'toggle',id:'one',done:true});
    assert.equal(p.undoTask.id,'one');assert.match(p.notice,/25/);
    assert.match(p.shadowRoot.innerHTML,/data-action="undo-task"/);
  });
  test(lang+' R5 task deletion uses correct notice, persists response and never reports failed writes as successful',async()=>{
    const p=make();p.tab='my-tasks';p.taskFocusId='t';p.taskFocusReturn='catalog';p.draft={tasks:[]};p.render=()=>{};p.askDialog=async()=>{throw new Error('Task success must not block')};
    p.request=async()=>({...p.data,tasks:[]});await p.mutate({action:'configure',tasks:[]});
    assert.equal(p.notice,lang==='de'?'Aufgabe gelöscht.':'Task deleted.');assert.equal(p.data.tasks.length,0);assert.equal(p.tab,'catalog');
    const q=make();q.taskFocusId='t';q.taskFocusReturn='catalog';q.draft={tasks:[]};q.render=()=>{};q.notice='Old success';q.request=async()=>{throw Error('Network failed')};
    await q.mutate({action:'configure',tasks:[]});assert.equal(q.notice,'');assert.equal(q.error,'Network failed');assert.equal(q.data.tasks.length,1);assert.equal(q.taskFocusId,'t');
  });
  test(lang+' R5 explicit numeric interpretation and original packaging weights',()=>{
    const p=make();assert.deepEqual(ambiguousRecipeNumbers('1.000 g Mehl\n1,234 kg Reis'),['1.000','1,234']);
    assert.equal(p.recipeScaled('1.000 g Mehl',2,4),'1.000 g Mehl');
    assert.equal(p.recipeScaled(normalizeRecipeNumber('1.000 g Mehl','1.000','group'),2,4),'2000 g Mehl');
    assert.equal(normalizeRecipeNumber('1.234 kg Reis','1.234','decimal'),'1.2340 kg Reis');
    assert.equal(isPackagedIngredient('2 Dosen Tomaten (400 g)'),true);
    assert.match(p.recipeScaled('2 Dosen Tomaten (400 g)',2,4,true),/^4 Dosen Tomaten \((?:à |each )?400 g\)$/);
  });
  test(lang+' setup preset is opt-in and changes only the draft',()=>{const p=make();p.wizard=true;p.editTab='general';p.draft={preferences:{family_enabled:false,ai_enabled:false,finance_enabled:false}};p.render=()=>{};p.applySetupPreset('family');assert.equal(p.draft.preferences.family_enabled,true);assert.equal(p.draft.preferences.shopping_enabled,true);assert.equal(p.draft.preferences.ai_enabled,false);assert.equal(p.draft.preferences.finance_enabled,false);assert.equal(p.data.preferences.family_enabled,undefined);p.applySetupPreset('constructor');p._hass.user.is_admin=false;p.applySetupPreset('kitchen');assert.equal(p.draft.preferences.recipes_enabled,undefined)});
  test(lang+' local shopping destinations, custom categories and product editor',async()=>{const p=make();p.tab='shopping';p.data.shopping_lists=[{id:'store',name:'Local store',order:p.shoppingCategories().map(x=>x[0]).reverse()}];p.data.shopping=[{id:'a',name:'Default milk',category:'other',done:false},{id:'b',name:'Store bread',category:'bakery',custom_category:'Breakfast section',list_id:'store',done:false}];p.data.shopping_products=[];assert.match(p.shoppingView(),/Default milk/);assert.doesNotMatch(p.shoppingView(),/Store bread/);p.kitchenList='store';p.shoppingDraft=p.blankShopping();assert.match(p.shoppingView(),/Store bread/);assert.match(p.shoppingView(),/Breakfast section/);assert.doesNotMatch(p.shoppingView(),/Default milk/);assert.equal(p.shoppingDraft.list_id,'store');await p.kitchenAct('kitchen-product-new');assert.ok(p.hasActiveEditor());assert.match(p.shoppingView(),/data-kitchen-product="barcode"/);await p.kitchenAct('kitchen-product-cancel');assert.equal(p.kitchenProductDraft,null);});
  test(lang+' kitchen templates and local stock history are escaped',()=>{const p=make();p.data.meal_templates=[{id:'x',name:'<template>',rows:[{}]}];assert.match(p.kitchenMealTools(),/&lt;template&gt;/);p.data.pantry=[{id:'stock',name:'<stock>'}];p.data.pantry_history=[{stock_id:'stock',date:'2026-11-29',before:3,after:2,unit:'kg',kind:'consume'}];assert.match(p.kitchenHistory(),/&lt;stock&gt;/);assert.match(p.kitchenHistory(),/3 → 2/);assert.equal(p.kitchenRecipes().length,3);});
  test(lang+' platform retry retains request ID and original revision',()=>{const p=make();p.data.access={role:'member',actions:['shopping_toggle']};const payload={action:'shopping_toggle',id:'s',done:true};const a=p.platformClient.mutation(payload);assert.match(a.payload.request_id,/^[0-9a-f]{32}$/);assert.equal(a.payload.expected_revision,1);p.platformClient.settle(a.key,Error('disconnected'));p.data.revision=2;const b=p.platformClient.mutation(payload);assert.deepEqual(a.payload,b.payload);p.platformClient.settle(b.key);const c=p.platformClient.mutation(payload);assert.notEqual(c.payload.request_id,a.payload.request_id);assert.equal(c.payload.expected_revision,2);p.platformClient.stop();});
  test(lang+' shared live subscription invalidation and cleanup',async()=>{const p=make();p.isConnected=true;p.data.access={role:'member',restricted:false};let emit,unsub=0,loads=0;p.load=()=>{loads++};p._hass.connection={connected:true,subscribeMessage:async(cb,msg)=>{emit=cb;assert.equal(msg.type,'haushalt_planer/platform');return ()=>{unsub++}}};p.platformClient.start();await new Promise(r=>setImmediate(r));assert.equal(p.platformClient.status,'live');emit({refresh:true});emit({refresh:true});assert.equal(p.platformClient.dirty,true);p.platformClient.flush();assert.equal(loads,1);p.platformClient.stop();await new Promise(r=>setImmediate(r));assert.equal(unsub,1);emit({refresh:true});assert.equal(p.platformClient.dirty,false);});
  test(lang+' live invalidation preserves active drafts',()=>{const p=make();p.tab='shopping';p.shoppingDraft.name='Unsaved';let loads=0;p.load=()=>{loads++};p.platformClient.dirty=true;p.platformClient.flush();assert.equal(loads,0);assert.equal(p.platformClient.dirty,true);p.shoppingDraft=p.blankShopping();p.platformClient.flush();assert.equal(loads,1);assert.equal(p.platformClient.dirty,false);});
  test(lang+' old session status and lock responses cannot purge a renewed session',async()=>{
    const p=make();p._hass.user.id='account';p.data.access={role:'member',managed:true,restricted:false};p.accessSession='old';p.render=()=>{};
    let resolve,reject,purges=0;p.accessPurge=()=>{purges++};p.accessGateRefresh=async()=>{};
    p._hass.callWS=()=>new Promise((yes,no)=>{resolve=yes;reject=no});
    const old=p.accessPoll();p.accessSession='renewed';resolve({session_valid:false,role:'blocked'});await old;
    assert.equal(purges,0);assert.equal(p.accessSession,'renewed');
    const lock=p.accessAct('access-lock');p.accessSession='newest';reject(Object.assign(Error('Denied'),{code:'unauthorized'}));await lock;
    assert.equal(purges,0);assert.equal(p.accessError,'');assert.equal(p.accessSession,'newest');
  });
  test(lang+' access gate ignores an older concurrent status response',async()=>{
    const p=make();p._hass.user.id='account';p.render=()=>{};p.accessDevice=()=>null;
    const pending=[];p._hass.callWS=()=>new Promise(resolve=>pending.push(resolve));
    const first=p.accessGateRefresh(),second=p.accessGateRefresh();
    pending[1]({managed:true,role:'member',session_valid:false});await second;
    pending[0]({managed:true,role:'blocked',session_valid:false});await first;
    assert.equal(p.accessGate.role,'member');
  });
  test(lang+' member task permissions and restricted projection',()=>{const p=make();p.data.access={role:'member',managed:false,others:false,person_id:'p',actions:['toggle','actual','checklist_toggle']};assert.ok(p.accessAllowed('toggle',{person:'p'}));assert.equal(p.accessAllowed('toggle',{person:'other'}),false);assert.equal(p.accessAllowed('recipe_delete'),false);p.data={today:'2026-12-01',access:{role:'kiosk',restricted:true,managed:false,actions:['shopping_add','shopping_toggle']},preferences:{shopping_enabled:true},tasks:[{id:'a',name:'Shared task',done:false}],shopping:[{id:'s',name:'Milk',done:false,quantity:'1'}]};p.render();assert.match(p.shadowRoot.innerHTML,/Shared task/);assert.match(p.shadowRoot.innerHTML,/access-shop-add/);assert.doesNotMatch(p.shadowRoot.innerHTML,/data-action="access-task-toggle"|data-action="finance"|data-action="private-/);});
  test(lang+' snapshot downgrade removes previous private caches',async()=>{const p=make();p._hass.user.id='u';p.data.access={role:'member',managed:false,others:false,person_id:'p',actions:[]};p.privateRecord={name:'Secret'};p.recipeDetail={title:'Secret'};const next={access:{role:'kiosk',restricted:true,managed:false,others:false,person_id:'p',actions:[]},tasks:[],shopping:[],preferences:{shopping_enabled:true},today:'2026-12-01'};p._hass.callWS=async()=>next;p.data=await p.request('get');assert.equal(p.data.access.role,'kiosk');assert.equal(p.privateRecord,null);assert.equal(p.recipeDetail,null);assert.equal(p.accessGate,null);p.render();assert.doesNotMatch(p.shadowRoot.innerHTML,/Secret/);});
  test(lang+' session purge invalidates pending requests and private views',async()=>{const p=make();p._hass.user.id='u';p.accessSession='session';p.privateRecord={name:'Private record'};p.recipeDetail={title:'Secret recipe'};let resolve;p._hass.callWS=()=>new Promise(r=>resolve=r);const pending=p.request('private',{action:'detail'});p.accessPurge({role:'member',managed:true});resolve({name:'Secret response'});await assert.rejects(pending,/Stale session/);assert.equal(p.privateRecord,null);assert.equal(p.recipeDetail,null);assert.equal(p.accessSession,'');assert.equal(p.data,null);assert.doesNotMatch(p.shadowRoot.innerHTML,/Private record|Secret recipe|Secret response/);});
  test(lang+' password confirmation blocks mismatches and submits exact match',async()=>{const p=make(),a={value:'valid-password'},b={value:'wrong-password',setCustomValidity(v){this.validity=v},reportValidity(){return false}};p.shadowRoot.querySelector=selector=>selector==='[data-new-password]'?a:selector==='[data-confirm-password]'?b:null;p.render=()=>{};p.confirmDialog=async()=>true;let sent=null;p.request=async(t,v)=>{sent=v;return p.data};await p.changePassword('set');assert.equal(sent,null);assert.ok(b.validity);b.value=a.value;await p.changePassword('set');assert.equal(sent.password,sent.password_confirmation);assert.equal(a.value,'');assert.equal(b.value,'');p.notice='';});
  test(lang+' school and personal family views separate grades, tasks and baby care',async()=>{const p=make();p.tab='family';p.data.preferences.family_enabled=true;p.privateRecord={id:'school',name:'School',profile_type:'child',can_manage:true,revision:3,rows:[],upcoming:[],page:0,page_size:40,total:0,organization:{open_count:1,overdue_count:0,open_todos:[{id:'todo',kind:'todo',title:'<Task>',start:'2026-12-01T10:00:00+00:00',end:'2026-12-01T10:00:00+00:00',done:false}],recent_grades:[{id:'grade',kind:'grade',subject:'Math <x>',grade:'2+',start:'2026-11-30T10:00:00+00:00',end:'2026-11-30T10:00:00+00:00'}],grade_count:1}};p.privateItems=[{id:'school',name:'School',profile_type:'child'}];p.privateId='school';assert.match(p.privateView(),/Math &lt;x&gt;/);assert.match(p.privateView(),/data-action="private-toggle-todo"/);assert.match(p.privateView(),/&lt;Task&gt;/);assert.doesNotMatch(p.privateView(),/data-action="private-quick"/);let sent;p.privateWrite=async payload=>{sent=payload;return true};await p.privateAct('private-toggle-todo','todo');assert.equal(sent.action,'toggle_todo');assert.equal(sent.done,true);await p.privateAct('private-edit-event','grade');assert.equal(p.privateDraft.subject,'Math <x>');assert.equal(p.privateDraft.grade,'2+');assert.match(p.privateForm(),/data-private-field="grade"/);p.privateDraft=null;p.privateRecord={...p.privateRecord,profile_type:'personal',organization:{}};assert.doesNotMatch(p.privateView(),/data-action="private-share"/);await p.privateAct('private-share');assert.equal(p.privateDraft,null);p.privateRecord={...p.privateRecord,profile_type:'baby',daily:{},running:[]};assert.match(p.privateFamilyView(p.privateRecord),/data-action="private-quick"/);});
  test(lang+' extended family demo toggles only local sample todo',()=>{const p=make(),before=JSON.stringify(p.data);p.startDemo();p.demoClick('demo-page','family');assert.match(p.demoView(),/Leo/);assert.match(p.demoView(),/Erika/);p.demoClick('demo-private-todo');assert.equal(p.demoState.privateSample.todoDone,true);p.demoClick('demo-private-todo');assert.equal(p.demoState.privateSample.todoDone,false);p.endDemo();assert.equal(JSON.stringify(p.data),before);});
  test(lang+' private modules opt-in, exact cents and demo isolation',()=>{const p=make();assert.equal(p.privateEnabled('family'),false);assert.equal(p.privateEnabled('finance'),false);assert.equal(p.privateCents('12,34'),1234);assert.throws(()=>p.privateCents('1.001'));p.data.preferences.family_enabled=true;p.data.preferences.finance_enabled=true;assert.ok(p.navigationGroups().flatMap(g=>g[3]).some(x=>x[0]==='family'));const before=JSON.stringify(p.data);p.startDemo();p.demoClick('demo-page','family');assert.match(p.demoView(),/Mila/);p.demoClick('demo-private-diaper');assert.equal(p.demoState.privateSample.diapers,4);p.demoClick('demo-page','finance');p.demoClick('demo-private-expense');assert.equal(p.demoState.privateSample.expenses,5500);p.endDemo();assert.equal(JSON.stringify(p.data),before);});
  test(lang+' late private response cannot expose data after navigation',async()=>{const p=make();p.tab='family';p.data.preferences.family_enabled=true;p._hass.user.id='u';let resolve;p.request=()=>new Promise(r=>resolve=r);const pending=p.privateFetch();p.privateClear();p.tab='dashboard';resolve([{id:'secret',name:'Private child'}]);assert.equal(await pending,false);assert.equal(p.privateItems.length,0);assert.equal(p.privateRecord,null);});
  test(lang+' website recipe import is local, bounded and draft-only',async()=>{const p=make();p.tab='recipes';p.render=()=>{};let calls=0;p.request=async()=>{calls++};const recipe={'@type':'Recipe',name:'Pasta <b>test</b>',recipeYield:'4 portions',recipeIngredient:['200 g pasta','Salt'],recipeInstructions:[{'@type':'HowToSection',itemListElement:[{'@type':'HowToStep',text:'Boil water'},{'@type':'HowToStep',text:'Cook pasta'}]}],url:'https://example.com/recipe'};const html='<script type="application/ld+json">'+JSON.stringify({'@graph':[recipe]})+'</script>';await p.recipeSourceFile({name:'recipe.html',size:html.length,text:async()=>html});assert.equal(calls,0);assert.equal(p.recipeEditing,true);assert.equal(p.recipeDraft.title,'Pasta test');assert.equal(p.recipeDraft.ingredients,'200 g pasta\nSalt');assert.equal(p.recipeDraft.instructions,'Boil water\nCook pasta');assert.equal(p.recipeDraft.yield,'4 portions');assert.equal(p.recipeDraft.link,'https://example.com/recipe');assert.throws(()=>p.recipeSourceDraft(JSON.stringify([recipe,recipe])));assert.throws(()=>p.recipeSourceDraft('<html>No recipe</html>'));assert.equal(p.recipeSourceDraft(JSON.stringify({...recipe,url:'javascript:alert(1)'})).link,'');assert.equal(p.recipeSourceDraft(JSON.stringify({...recipe,recipeYield:undefined})).yield,'');p.notice='';});
  test(lang+' URL recipe import explicitly confirms and never saves automatically',async()=>{const p=make();p.tab='recipes';p.render=()=>{};p.askDialog=async()=>null;let calls=[];p.request=async(t,v)=>{calls.push([t,v]);return {source:JSON.stringify({'@type':'Recipe',name:'Soup',recipeYield:'4',recipeIngredient:['2 carrots'],recipeInstructions:['Cook']})}};await p.recipeSourceURL();assert.equal(calls.length,0);p.askDialog=async()=>'https://example.com/soup';await p.recipeSourceURL();assert.deepEqual(calls,[['recipe_source',{url:'https://example.com/soup',consent:true}]]);assert.equal(p.recipeDraft.link,'https://example.com/soup');assert.equal(p.recipeDraft.title,'Soup');assert.equal(p.recipeEditing,true);p.notice='';});
  test(lang+' document import requires consent and creates editable draft without saving',async()=>{const p=make();p.tab='recipes';p.render=()=>{};p.confirmDialog=async()=>false;const file={name:'recipe.pdf',size:4,arrayBuffer:async()=>new Uint8Array([37,80,68,70]).buffer};let calls=[];p.request=async(t,v)=>{calls.push([t,v]);return {text:'Pasta\nFür 4 Personen\nZutaten:\n200 g Pasta\nSalz\nZubereitung:\nWasser kochen\nPasta garen'}};await p.recipeDocumentFile(file);assert.equal(calls.length,0);p.confirmDialog=async()=>true;await p.recipeDocumentFile(file);assert.equal(calls.length,1);assert.equal(calls[0][0],'recipe_document');assert.equal(calls[0][1].consent,true);assert.equal(p.recipeDraft.title,'Pasta');assert.equal(p.recipeDraft.yield,'4');assert.equal(p.recipeDraft.ingredients,'200 g Pasta\nSalz');assert.equal(p.recipeDraft.instructions,'Wasser kochen\nPasta garen');assert.equal(p.recipeEditing,true);assert.equal(p.recipeDocumentDraft('Unstructured text\nSecond line').instructions,'Unstructured text\nSecond line');assert.equal(p.recipeDocumentDraft('Unstructured text').yield,'');p.notice='';});
  test(lang+' recipe favourites toggle in both directions after successful writes',async()=>{const p=make();p.tab='recipes';p.recipeItems=[{id:'r',favorite:true}];p.recipeSearch=async()=>{};p.render=()=>{};const writes=[];p.request=async(type,payload)=>{writes.push(payload);return p.data};await p.recipeClick('recipe-favorite','r');assert.equal(p.recipeItems[0].favorite,false);await p.recipeClick('recipe-favorite','r');assert.equal(p.recipeItems[0].favorite,true);assert.deepEqual(writes.map(x=>x.favorite),[false,true]);p.notice='';});
  test(lang+' notices are replaced and clearable without changing errors',()=>{const p=make();p.error='persistent';p.notice='first';const timer=p.noticeTimer;assert.ok(timer);p.notice='second';assert.notEqual(p.noticeTimer,timer);assert.equal(p.notice,'second');p.notice='';assert.equal(p.notice,'');assert.equal(p.noticeTimer,null);assert.equal(p.error,'persistent');});
  test(lang+' fractional portions keep originals and meal plan exact',async()=>{const p=make();p.tab='recipes';p.recipeSelected='r';p.recipeDetail={...p.recipeBlank(),id:'r',yield:'2',ingredients:'600 g Rice'};assert.equal(p.portionLabel(7/3),'2 ⅓');assert.equal(p.portionLabel(2.5),'2 ½');assert.equal(p.portionTicks(2.1),0);await p.recipeClick('recipe-third');assert.equal(p.recipeServings,7/3);assert.match(p.recipeIngredientRows(p.recipeDetail),/700 g Rice/);await p.recipeClick('recipe-half');assert.equal(p.recipeServings,17/6);assert.match(p.recipeIngredientRows(p.recipeDetail),/850 g Rice/);p.mealReload=async()=>{};await p.recipePlan();assert.equal(p.mealDraft.servings,17/6);assert.equal(p.recipeDetail.yield,'2');});
  test(lang+' demo invalidates late reward responses even after exit',async()=>{const p=make();p.tab='rewards';p.data.preferences.challenges_enabled=true;p.data.preferences.rewards_enabled=true;p.data.self_person='a';p.rewardData={available:4,rewards:[],redemptions:[],revision:1};const before=JSON.stringify(p.rewardData);let resolve;p.request=()=>new Promise(r=>resolve=r);const pending=p.rewardLoad();p.startDemo();assert.equal(p.demoActive,true);p.endDemo();resolve({available:999,rewards:[],revision:2});assert.equal(await pending,false);assert.equal(JSON.stringify(p.rewardData),before);});
  test(lang+' demo prevents generic mutations and stale recipe picker errors',async()=>{const p=make();p.tab='meals';p.mealDraft={title:'Draft'};let reject;p.request=()=>new Promise((yes,no)=>reject=no);const pending=p.mealRecipeSearch();p.startDemo();p.endDemo();const result={textContent:'unchanged'};p.shadowRoot.querySelector=selector=>selector==='[data-meal-results]'?result:null;reject(Error('Late error'));await pending;assert.equal(result.textContent,'unchanged');p.startDemo();let calls=0;p.request=async()=>{calls++};await p.mutate({action:'configure'});assert.equal(calls,0);assert.equal(p.demoActive,true);p.endDemo();});

  test(lang+' setup step order, final save and protected defer',async()=>{const p=make();p.wizard=true;p.openSettings('edit-general');assert.match(p.wizardProgress(),/aria-current="step"/);assert.match(p.settings(),/setup-demo/);assert.doesNotMatch(p.settings(),/data-action="save"/);const click=a=>p.click({target:{closest:s=>s==='[data-action]'?{dataset:{action:a}}:null}});let writes=0;p.mutate=()=>{writes++};await click('save');assert.equal(writes,0);await click('guide-next');assert.equal(p.editTab,'people');await click('guide-next');assert.equal(p.editTab,'tasks');await click('guide-next');assert.equal(p.editTab,'planning');assert.match(p.settings(),/data-action="save"/);p.draft.preferences.planned_time=false;p.confirmDialog=async()=>false;await click('guide-later');assert.equal(p.wizard,true);assert.equal(p.settingsDirty(),true);p.confirmDialog=async()=>true;await click('guide-later');assert.equal(p.wizard,false);assert.equal(p.draft,null);assert.equal(writes,0);});
  test(lang+' demo local search and archived XP are consistent',async()=>{const p=make();const before=JSON.stringify(p.data);p.startDemo();const initial=p.demoChallengeData().profile,history=p.demoAnalytics();assert.equal(history.weeks.reduce((n,w)=>n+w.personal_xp,0),initial.xp);assert.equal(history.weeks.reduce((n,w)=>n+w.personal_tasks,0),initial.completed);assert.equal(history.weeks.at(-1).level,initial.level);p.demoClick('demo-page','my-tasks');assert.match(p.demoView(),/Alex/);p.demoClick('demo-page','people');assert.match(p.demoView(),/Sam/);p.demoClick('demo-page','search');p.demoInput({dataset:{demoField:'searchQuery'},value:p.demoName('rice')});p.demoClick('demo-search');assert.match(p.demoView(),/data-id="pantry"/);p.demoClick('demo-page','meals');p.demoInput({dataset:{demoField:'servings'},value:'5'});p.demoClick('demo-meal-add');assert.equal(p.demoState.meals.at(-1).servings,5);await assert.rejects(p.request('change',{}));p.demoClick('demo-reset');assert.equal(p.demoState.searchQuery,'');p.endDemo();assert.equal(JSON.stringify(p.data),before);});

  test(lang+' dashboard deduplicates overdue and reports true daily progress',()=>{const p=make(),old={id:'old',date:'2026-11-28',name:'Old',done:false,person:'a'},today={id:'today',date:p.data.today,name:'Today',done:true,person:'a'};p.data.rows=[old,today];p.data.overdue=[old];const before=JSON.stringify(p.data);assert.equal(p.dashboardModel('overdue').count,1);assert.equal(p.dashboardModel('today').progress.current,1);assert.equal(p.dashboardModel('today').progress.target,1);p.data.today_meals={total:8,items:[{title:'Dinner',slot:'dinner',servings:2},{title:'Lunch',slot:'lunch',servings:2},{title:'Breakfast',slot:'breakfast',servings:2},{title:'Snack',slot:'snack',servings:1},{title:'Soup',slot:'lunch',servings:2}]};assert.equal(p.dashboardModel('meals').remaining,3);delete p.data.today_meals;assert.equal(JSON.stringify(p.data),before);assert.match(p.goalProgress(12,10,'Goal'),/max="10" value="10"/);assert.match(p.goalProgress(5,0,'Goal'),/max="1" value="0"/);});
  test(lang+' reward balance and missing XP communicate affordability without changing level',()=>{const p=make();p.tab='rewards';p.data.preferences.challenges_enabled=true;p.data.preferences.rewards_enabled=true;p.data.self_person='a';p.rewardData={available:4,earned:10,spent:6,deficit:0,rewards:[{id:'r',title:'Tea',cost:5}],redemptions:[],revision:1};const before=JSON.stringify(p.rewardData);assert.match(p.rewardView(),/reward-balance/);assert.match(p.rewardView(),/1 (Punkte|points)/);assert.match(p.rewardView(),/data-action="reward-redeem"[^>]*disabled/);assert.match(p.challengeProfile({name:'A',level:2,xp:104,level_xp:4,next_level_xp:100,completed:3}),/96 Hubits/);assert.equal(JSON.stringify(p.rewardData),before);});

  test(lang+' consistent empty states distinguish filtering, roles and paging',async()=>{const p=make();p.tab='pantry';p.data.pantry=[];assert.match(p.pantryView(),/module-empty/);assert.doesNotMatch(p.pantryView(),/data-action="pantry-reset"/);p.data.pantry=[{...p.pantryBlank(),name:'Rice',id:'r',quantity:1,minimum:0}];p.pantryQuery='no-match';assert.match(p.pantryView(),/data-action="pantry-reset"/);await p.click({target:{closest:s=>s==='[data-action]'?{dataset:{action:'pantry-reset'}}:null}});assert.equal(p.pantryQuery,'');assert.match(p.pantryView(),/Rice/);p.tab='recipes';p.recipeTotal=0;assert.doesNotMatch(p.recipePageMarkup(),/recipe-pagination/);p.recipeQuery='no-match';assert.match(p.recipePageMarkup(),/data-action="recipe-reset"/);p.recipeTotal=25;assert.match(p.recipePageMarkup(),/recipe-pagination/);p.data.people=[];assert.match(p.peopleView(),/module-empty/);assert.match(p.peopleView(),/data-action="edit-people"/);p._hass.user.is_admin=false;assert.doesNotMatch(p.peopleView(),/data-action="edit-people"/);assert.match(p.statisticsView(),/pageintro/);assert.match(p.catalog(),/pageintro/);assert.ok(!p.emptyState('<img>','<script>').includes('<script>'));});
  test(lang+' dirty settings cannot be hidden behind demo',async()=>{const p=make();p.openSettings('edit-general');p.draft.preferences.planned_time=false;assert.equal(p.settingsDirty(),true);await p.click({target:{closest:s=>s==='[data-action]'?{dataset:{action:'demo-start'}}:null}});assert.equal(p.demoActive,false);assert.equal(p.settingsDirty(),true);});

  test(lang+' unified editor comparison, unchanged save and navigation guard',async()=>{const p=make();p.tab='shopping';p.data.shopping=[{...p.blankShopping(),id:'s',name:'Milk',quantity:'1',done:false}];p.shoppingDraft={...p.data.shopping[0]};let writes=0;p.shoppingWrite=()=>{writes++};const click=(a,id)=>p.click({target:{closest:s=>s==='[data-action]'?{dataset:{action:a,id}}:null}});assert.equal(p.editorState().dirty,false);await click('shopping-save');assert.equal(writes,0);assert.equal(p.shoppingDraft.id,'');p.shoppingDraft.name='Changed';await click('week');assert.equal(p.tab,'shopping');assert.equal(p.shoppingDraft.name,'Changed');p.confirmDialog=async()=>false;await click('shopping-cancel');assert.equal(p.shoppingDraft.name,'Changed');p.confirmDialog=async()=>true;await click('shopping-cancel');assert.equal(p.shoppingDraft.name,'');p.tab='pantry';p.data.pantry=[{...p.pantryBlank(),id:'p',name:'Rice',quantity:1,minimum:0}];p.pantryDraft={...p.data.pantry[0],quantity:'1',minimum:'0'};assert.equal(p.editorState().dirty,false);p.pantryDraft.quantity='2';assert.equal(p.editorState().dirty,true)});
  test(lang+' optional challenges preserve data and show only when enabled',async()=>{const p=make();assert.ok(!p.navigationGroups().flatMap(g=>g[3]).some(x=>x[0]==='challenges'));p.data.preferences.challenges_enabled=true;const v={points:3,target:4,possible:5,completed:1,goal_met:false};p.data.challenges={household:v,personal:{...v,achievements:['first']},history:[{...v,week:'2026-11-30'}]};assert.ok(p.navigationGroups().flatMap(g=>g[3]).some(x=>x[0]==='challenges'));const before=JSON.stringify(p.data);p.tab='challenges';p.render();assert.ok(p.shadowRoot.innerHTML.includes('3 / 4'));assert.equal(JSON.stringify(p.data),before);p.openSettings('edit-general');assert.ok(p.challengesSettings().includes('data-pref="challenges_enabled"'));assert.equal(p.draft.preferences.challenges_enabled,true)});
  test(lang+' optional modules hide navigation, search and dashboard without deleting data',()=>{const p=make();p.data.projects=[{name:'Garden'}];p.data.preferences.projects_enabled=false;assert.ok(!p.navigation().includes('data-action="projects"'));assert.ok(!p.searchKinds().some(x=>x[0]==='projects'));assert.equal(p.dashboardEnabled('projects'),false);assert.equal(p.data.projects.length,1);p.openSettings('edit-general');assert.ok(p.moduleSettings().includes('data-pref="projects_enabled"'));assert.ok(p.shadowRoot.innerHTML.includes('header-more'));p.data.preferences.projects_enabled=true;assert.ok(p.navigation().includes('data-action="projects"'))});
  test(lang+' team challenge profile and escaped names',()=>{const p=make(),v={points:4,target:5,possible:6,completed:1,goal_met:false};p.data.preferences.challenges_enabled=true;p.data.challenges={household:v,personal:{...v,achievements:['first']},profile:{name:'<Alex>',xp:104,level:2,level_xp:4,next_level_xp:100,completed:3},team:[{id:'p',name:'<Alex>',...v}],goals:[{id:'xp',current:4,target:5,complete:false}],history:[]};p.tab='challenges';p.render();assert.ok(p.shadowRoot.innerHTML.includes(lang==='de'?'Alltagslevel 2':'Everyday Level 2'));assert.ok(p.shadowRoot.innerHTML.includes('&lt;Alex&gt;'));assert.ok(p.shadowRoot.innerHTML.includes('104 Hubits'));assert.ok(p.shadowRoot.innerHTML.includes('challenge-goal'))});
  test(lang+' private optional reward shop and escaped names',()=>{const p=make();p.data.preferences.challenges_enabled=true;assert.ok(!p.navigation().includes('data-action="rewards"'));p.data.preferences.rewards_enabled=true;assert.ok(p.navigation().includes('data-action="rewards"'));p.data.self_person='a';p.rewardData={available:4,earned:10,spent:6,deficit:0,rewards:[{id:'r',title:'<Coffee>',cost:5}],redemptions:[],revision:1};p.tab='rewards';assert.ok(p.rewardView().includes('&lt;Coffee&gt;'));assert.match(p.rewardView(),/data-action="reward-redeem"[^>]*disabled/);p.rewardDraft={id:'',title:'',cost:'100'};assert.match(p.rewardView(),/<h2>(Belohnung anlegen|Add Reward)<\/h2>/);p.rewardDraft={id:'r',title:'Coffee',cost:'5'};assert.match(p.rewardView(),/<h2>(Belohnung bearbeiten|Edit Reward)<\/h2>/);p.rewardDraft=null;p.data.self_person='';assert.ok(!p.rewardView().includes('&lt;Coffee&gt;'));p.clearRewards();assert.equal(p.rewardData,null)});
  test(lang+' grouped demo navigation and reward redemption are isolated',()=>{const p=make(),before=JSON.stringify(p.data);p.startDemo();const groups=p.demoNavigationGroups();assert.deepEqual(groups.map(g=>g[0]),['home','kitchen','household','family','admin']);assert.deepEqual(groups.map(g=>g[3].map(([key])=>key)),[['dashboard','my-tasks','tasks','calendar','search','wall'],['shopping','meals','recipes','pantry'],['maintenance','projects','finance','trips'],['family','people','pets','challenges','rewards','stats'],['settings']]);assert.equal(new Set(groups.flatMap(g=>g[3].map(([key])=>key))).size,p.demoPages().length);assert.ok(p.demoView().includes('group-nav demo-nav'));p.demoClick('demo-page','challenges');assert.ok(p.demoView().includes(lang==='de'?'Alltagslevel 2':'Everyday Level 2'));p.demoClick('demo-page','rewards');const balance=p.demoRewardBalance();p.demoClick('demo-redeem','coffee');assert.equal(p.demoRewardBalance(),balance-25);p.demoClick('demo-redeem','day');assert.equal(p.demoRewardBalance(),balance-25);p.demoClick('demo-reset');assert.equal(p.demoRewardBalance(),balance);p.endDemo();assert.equal(JSON.stringify(p.data),before)});
  test(lang+' gamification dashboard is optional and shows personal progress',()=>{const p=make();assert.equal(p.dashboardEnabled('challenges'),false);p.data.preferences.challenges_enabled=true;assert.equal(p.dashboardEnabled('challenges'),true);p.data.challenges={household:{points:8,target:10},goals:[{complete:true},{complete:false}],profile:{level:2,xp:104}};assert.equal(p.dashboardModel('challenges').count,1);assert.ok(p.dashboardView().includes('104 Hubits'));p.openSettings('edit-general');assert.ok(p.reminder({...p.draft.people[0],reminder:{enabled:true}}).includes('data-reminder="gamification"'))});
  test(lang+' demo analytics remain isolated and future weeks do not earn XP',()=>{const p=make(),before=JSON.stringify(p.data);p.startDemo();const initial=p.demoChallengeData().profile.xp;p.demoClick('demo-next');p.demoChange({dataset:{demoToggle:'1:0-0'},checked:true});assert.equal(p.demoChallengeData().profile.xp,initial);p.demoClick('demo-today');const a=p.demoAnalytics();assert.equal(a.weeks.length,12);assert.ok(p.challengeAnalyticsView(a).includes('challenge-analysis'));p.demoClick('demo-page','rewards');assert.ok(p.demoRewardsView().includes(lang==='de'?'40 Punkte':'40 points'));p.endDemo();assert.equal(JSON.stringify(p.data),before)});
  test(lang+' demo mission Hubits are separate from rewards and match history',async()=>{const p=make(),before=JSON.stringify(p.data);p.startDemo();const initial=p.demoChallengeData().profile,week=p.demoWeekStart();const sample=demoProgressPanel(p,(de,en)=>lang==='de'?de:en,(day,offset)=>{const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+offset);return d.toISOString().slice(0,10)});await sample.request('change',{op:'create',start:week,end:week,title:'Sample mission',participants:['0'],target:1,metric:'tasks',bonus_xp:25,bonus_points:10});const earned=p.demoChallengeData().profile;assert.equal(earned.xp,initial.xp+25);assert.equal(earned.earned_points,initial.earned_points+10);assert.equal(p.demoAnalytics().weeks.reduce((n,w)=>n+w.personal_xp,0),earned.xp);assert.equal(p.demoChallengeData().profile.xp,earned.xp);p.endDemo();assert.equal(JSON.stringify(p.data),before)});
  test(lang+' Alltagshub brand and palette',()=>{const p=make();p.render();assert.ok(p.shadowRoot.innerHTML.includes('<h1>Alltagshub</h1>'));assert.ok(p.shadowRoot.innerHTML.includes('--accent:#7f6029'));assert.ok(p.shadowRoot.innerHTML.includes('--accent:#d3b575'));});
  test(lang+' demo isolated',async()=>{const p=make();p.openSettings('edit-general');const before=JSON.stringify(p.data),draft=JSON.stringify(p.draft);p.startDemo();assert.ok(p.demoActive);assert.ok(p.demoView().includes(lang==='de'?'Demo · Änderungen bleiben hier':'Demo · Changes Stay Here'));await assert.rejects(p.request('change',{}));p.demoClick('demo-next');assert.equal(p.demoWeek,1);p.change({target:{dataset:{demoToggle:'1:0-0'},checked:true}});assert.ok(p.demoDone.includes('1:0-0'));p.endDemo();assert.equal(JSON.stringify(p.data),before);assert.equal(JSON.stringify(p.draft),draft);});
  test(lang+' templates search and adoption',()=>{const p=make();p.openSettings('edit-tasks');p.templateQuery='hund';assert.ok(p.templateMatches().some(t=>t.id==='3-1'));p.templateQuery='rasen';assert.ok(p.templateMatches().some(t=>t.id==='4-0'));p.templateSelected='3-1';assert.equal(p.addTemplate(),true);assert.equal(p.draft.tasks.at(-1).planned,false);assert.ok(p.draft.tasks.at(-1).description);p.templateSelected='3-1';assert.equal(p.addTemplate(),false);assert.equal(p.data.tasks.length,1);});
  test(lang+' shopping view and escaped content',()=>{const p=make();p.data.shopping=[{id:'m',name:'<Milch>',quantity:'2 l',note:'',category:'dairy',done:false}];p.tab='shopping';p.render();assert.ok(p.shadowRoot.innerHTML.includes('&lt;Milch&gt;'));assert.ok(p.shadowRoot.innerHTML.includes('2 l'));p.data.preferences.shopping_enabled=false;assert.equal(p.shoppingNav(),'');});
  test(lang+' local shopping save',async()=>{const p=make();p.tab='shopping';let payload;p.request=async(_,v)=>{payload=v;return {...p.data,shopping:[{id:'m',name:v.name,quantity:v.quantity,category:v.category,done:false}]}};p.shoppingDraft={id:'',name:'Milch',quantity:'2 l',category:'dairy',note:''};assert.equal(await p.shoppingWrite('shopping_add',p.shoppingDraft),true);assert.equal(payload.name,'Milch');assert.equal(p.shoppingDraft.name,'');});
  test(lang+' native list selected explicitly',async()=>{const p=make();p._hass.states={'todo.test':{entity_id:'todo.test',state:'1',attributes:{friendly_name:'Test'}}};const calls=[];p._hass.callWS=async v=>{calls.push(v);return {response:{'todo.test':{items:[{uid:'x',summary:'Milk',status:'needs_action'}]}}}};p.shoppingSource='todo.test';await p.refreshNativeShopping();assert.equal(p.shoppingNative[0].name,'Milk');assert.equal(calls[0].service,'get_items');await p.shoppingWrite('shopping_toggle',{id:'x',done:true});assert.equal(calls[1].service,'update_item');assert.equal(calls[1].target.entity_id,'todo.test');assert.equal(calls[1].service_data.status,'completed');});
  test(lang+' native list ticks show at once, are sent in order and jump back when refused',async()=>{
   const p=make(),state={x:'needs_action',y:'needs_action'},calls=[],open=[];
   p._hass.states={'todo.test':{entity_id:'todo.test',state:'2',attributes:{friendly_name:'Test'}}};
   p._hass.callWS=v=>{calls.push(v);if(v.service==='get_items')return Promise.resolve({response:{'todo.test':{items:Object.entries(state).map(([uid,status])=>({uid,summary:uid,status}))}}});return new Promise((yes,no)=>open.push([()=>{state[v.service_data.item]=v.service_data.status;yes({})},no]))};
   const wait=()=>new Promise(r=>setTimeout(r,5));p.tab='shopping';p.shoppingSource='todo.test';await p.refreshNativeShopping();
   assert.equal(await p.shoppingWrite('shopping_toggle',{id:'x',done:true}),true);await p.shoppingWrite('shopping_toggle',{id:'y',done:true});
   assert.deepEqual(p.shoppingNative.map(x=>x.done),[true,true]);await wait();assert.equal(open.length,1);
   await p.fetchNativeShopping();assert.deepEqual(p.shoppingNative.map(x=>x.done),[true,true]);
   open[0][0]();await wait();open[1][1](Error('No'));await wait();
   assert.deepEqual(p.shoppingNative.map(x=>x.done),[true,false]);assert.equal(p.error,'No');assert.equal(p.busy,false);
  });
  test(lang+' pantry rendering and module toggle',()=>{const p=make();p.tab='pantry';p.data.pantry=[{id:'p',name:'<Reis>',quantity:1,minimum:2,unit:'kg',category:'pantry',location:'Küche',expiry:p.data.today}];p.render();assert.ok(p.shadowRoot.innerHTML.includes('&lt;Reis&gt;'));assert.ok(p.shadowRoot.innerHTML.includes('data-action="pantry-restock"'));p.data.preferences.pantry_enabled=false;assert.equal(p.pantryNav(),'');});
  test(lang+' pantry write',async()=>{const p=make();p.tab='pantry';let payload;p.request=async(_,v)=>{payload=v;return p.data};p.pantryDraft={...p.pantryBlank(),name:'Reis',quantity:'1',minimum:'2',unit:'kg'};assert.ok(await p.pantryWrite('pantry_add',p.pantryDraft));assert.equal(payload.unit,'kg');assert.equal(p.pantryDraft.name,'');});
  test(lang+' recipe view and support',()=>{const p=make();p.tab='recipes';p.recipeItems=[{...p.recipeBlank(),id:'x',title:'<Pasta>',yield:'2',ingredients:'250 g Nudeln'}];p.recipeTotal=1;p.render();assert.ok(p.shadowRoot.innerHTML.includes('&lt;Pasta&gt;'));assert.ok(p.shadowRoot.innerHTML.includes('support-link'));assert.equal(p.recipeScaled('250 g Nudeln',2,4),'500 g Nudeln');p.data.preferences.recipes_enabled=false;assert.equal(p.recipeNav(),'');});
  test(lang+' grouped navigation and permissions',()=>{const p=make();p.tab='week';assert.equal(new Set(p.navigationGroups().flatMap(g=>g[3]).map(x=>x[0])).size,p.navigationGroups().flatMap(g=>g[3]).length);assert.ok(p.navigation().includes('data-action="catalog"'));assert.ok(p.navigation().includes('data-action="edit-general"'));p._hass.user.is_admin=false;assert.ok(!p.navigation().includes('data-action="edit-general"'));p.data.preferences.shopping_enabled=false;p.data.preferences.pantry_enabled=false;assert.ok(!p.navigationGroups().flatMap(g=>g[3]).some(x=>['shopping','pantry'].includes(x[0])));assert.ok(p.navigationGroups().flatMap(g=>g[3]).some(x=>x[0]==='recipes'));});
  test(lang+' recipe paging and authenticated reads',async()=>{const p=make();p.tab='recipes';p.request=async(t,v)=>{assert.equal(t,'recipe_read');assert.equal(v.action,'list');assert.equal(v.page,1);return {items:[{...p.recipeBlank(),id:'x',title:'Pasta'}],total:49,page:1,page_size:24}};await p.recipeSearch(1);assert.equal(p.recipePage,1);assert.ok(p.recipePageMarkup().includes('25–48 / 49'));assert.ok(p.recipePageMarkup().includes('Pasta'));});
  test(lang+' meal plan view, settings and module toggle',()=>{const p=make();p.tab='meals';p.mealWeek=p.data.week;assert.equal(p.mealDefaultWeek(),'2026-11-30');p.mealRows=[{id:'m',date:p.data.today,slot:'dinner',title:'<Pasta>',servings:2,recipe_available:true,recipe_id:'r'}];p.render();assert.ok(p.shadowRoot.innerHTML.includes('&lt;Pasta&gt;'));assert.ok(p.shadowRoot.innerHTML.includes('data-action="meal-open-recipe"'));p.mealDraft=p.mealBlank(p.data.today);p.render();assert.ok(p.shadowRoot.innerHTML.includes('data-meal-servings'));p.openSettings('edit-general');assert.ok(p.shadowRoot.innerHTML.includes('data-meal-calendar'));p.data.preferences.meals_enabled=false;assert.ok(!p.navigation().includes('data-action="meals"'));});
   test(lang+' meal calendar read only and timezone',async()=>{const p=make();p.mealWeek=p.data.week;p.data.meal_calendar='calendar.meals';p._hass.config={time_zone:'Europe/Berlin'};p._hass.states={'calendar.meals':{entity_id:'calendar.meals',state:'off'}};const calls=[];let denied=false;p._hass.callWS=async()=>{throw Error('Direct calendar service must not be used')};p.request=async(t,v)=>{calls.push([t,v]);assert.equal(v.week,p.data.week);if(t==='meal_read')return {items:[]};assert.equal(t,'calendar_read');assert.deepEqual(v.calendars,['calendar.meals']);if(denied)throw Object.assign(Error('Not authorized'),{code:'unauthorized'});return {events:[{calendar:'calendar.meals',start:'2026-11-28T23:30:00Z',summary:'<Dinner>'},{calendar:'calendar.meals',start:'2026-11-29',summary:'Lunch'},{calendar:'calendar.other',start:'2026-11-29',summary:'Private other calendar'}],failed:[]}};await p.mealLoad();assert.deepEqual(calls.map(x=>x[0]),['meal_read','calendar_read']);assert.equal(p.mealEvents[0].date,'2026-11-29');assert.equal(p.mealEvents.length,2);assert.ok(p.mealView().includes('&lt;Dinner&gt;'));denied=true;await p.mealLoad();assert.equal(p.mealEvents.length,0);assert.match(p.mealExternalError,/Lesezugriff|read access/);});
  test(lang+' meal recipe selection and write',async()=>{const p=make();p.mealDraft=p.mealBlank(p.data.today);p.mealRecipes=[{id:'r',title:'Pasta',yield:'4'}];p.mealClick('meal-pick','r');assert.equal(p.mealDraft.recipe_id,'r');assert.equal(p.mealDraft.servings,4);let payload;p.request=async(t,v)=>{if(t==='change'){payload=v;return p.data}return {items:[]}};assert.ok(await p.mealWrite('meal_add',p.mealDraft));assert.equal(payload.recipe_id,'r');assert.equal(p.mealDraft,null);});
  test(lang+' room templates and room filtering',()=>{const p=make();p.data.rooms=[{id:'a',name:'Küche'},{id:'b',name:'Bad'}];p.openSettings('edit-tasks');p.templateRoom='a';p.templateSelected='0-0';assert.ok(p.addTemplate());p.templateRoom='b';p.templateSelected='0-0';assert.ok(p.addTemplate());assert.equal(p.draft.tasks.at(-1).room_id,'b');p.templateSelected='0-0';assert.equal(p.addTemplate(),false);p.roomFilter='a';assert.ok(p.roomVisible({room_id:'a'}));assert.ok(!p.roomVisible({room_id:'b'}));assert.ok(p.roomFilterOptions().includes('Küche'));});
  test(lang+' ingredient report escaped and preview',async()=>{const p=make();p.tab='meals';p.request=async(t,v)=>{assert.equal(t,'meal_read');assert.equal(v.action,'ingredients');return {items:[{name:'<Reis>',needed:250,stock:100,missing:150,unit:'g',on_list:false}],manual:[{recipe:'Test',line:'<Salz>'}],manual_count:1,missing_recipes:[]}};await p.ingredientCheck();assert.ok(p.shadowRoot.innerHTML.includes('&lt;Reis&gt;'));assert.ok(p.shadowRoot.innerHTML.includes('&lt;Salz&gt;'));assert.ok(p.shadowRoot.innerHTML.includes('data-action="ingredient-shop"'));});
  test(lang+' refresh respects active editors and ingredient revision',()=>{const p=make();p.tab='shopping';assert.ok(p.canAutoRefresh());p.shoppingDraft.name='Milch';assert.ok(!p.canAutoRefresh());p.shoppingDraft=p.blankShopping();p.tab='pantry';p.pantryDraft.name='Reis';assert.ok(!p.canAutoRefresh());p.tab='recipes';p.recipeEditing=true;assert.ok(!p.canAutoRefresh());p.tab='meals';p.mealDraft=p.mealBlank(p.data.today);assert.ok(!p.canAutoRefresh());p.mealDraft=null;p.ingredientReport={revision:p.data.revision};p.syncIngredientReport();assert.ok(p.ingredientReport);p.data.revision++;p.syncIngredientReport();assert.equal(p.ingredientReport,null);});
  test(lang+' meal picker requests no thumbnails',async()=>{const p=make();p.mealDraft=p.mealBlank(p.data.today);p.request=async(t,v)=>{assert.equal(t,'recipe_read');assert.equal(v.thumbnails,false);return {items:[],total:0,page:0}};await p.mealRecipeSearch();assert.equal(p.mealRecipeTotal,0);});
  test(lang+' maintenance editor and status filters',()=>{const p=make();p.tab='maintenance';p.data.maintenance=[{id:'m',name:'<Filter>',category:'filter',unit:'months',interval:3,due:'2026-11-28',room_id:'a',room_name:'Bad',status:'overdue',version:1}];p.render();assert.ok(p.shadowRoot.innerHTML.includes('&lt;Filter&gt;'));assert.ok(p.navigation().includes('data-action="maintenance"'));p.maintenanceClick('maintenance-complete','m');assert.equal(p.maintenanceCompletion.version,1);assert.ok(!p.canAutoRefresh());p.maintenanceClick('maintenance-cancel');p.maintenanceClick('maintenance-new');assert.ok(p.shadowRoot.innerHTML.includes('data-maintenance-template'));p.maintenanceClick('maintenance-cancel');p.maintenanceFilter='completed';p.render();assert.ok(!p.shadowRoot.innerHTML.includes('&lt;Filter&gt;'));p.data.preferences.maintenance_enabled=false;assert.ok(!p.navigation().includes('data-action="maintenance"'));});
  test(lang+' maintenance completion and history',async()=>{const p=make();p.tab='maintenance';let payload;p.request=async(t,v)=>{payload=v;return t==='maintenance_history'?{items:[{completed_on:p.data.today,name:'<Filter>',note:'<Note>',scheduled_due:p.data.today}],total:1}:p.data};p.maintenanceCompletion={id:'m',version:2,completed_on:p.data.today,completion_note:'OK'};assert.ok(await p.maintenanceWrite('maintenance_complete',p.maintenanceCompletion));assert.equal(payload.version,2);assert.equal(p.maintenanceCompletion,null);await p.maintenanceShowHistory({id:'m',name:'Filter'});assert.ok(p.shadowRoot.innerHTML.includes('&lt;Note&gt;'));});
  test(lang+' backup controls and preview',()=>{const p=make();p.openSettings('edit-general');assert.ok(p.shadowRoot.innerHTML.includes('data-backup-file'));assert.deepEqual(Array.from(p.backupScopes(),x=>x[0]),['all','shopping','pantry','kitchen','maintenance','avatars']);p.backupPreview={scope:'avatars',counts:{avatars:2}};p.render();assert.ok(p.shadowRoot.innerHTML.includes(p.backupLabels().avatars));p.backupPreview={scope:'kitchen',counts:{recipes:20,meals:3}};p.render();assert.ok(p.shadowRoot.innerHTML.includes('data-action="backup-restore"'));});
  test(lang+' backup upload previews before restore',async()=>{const p=make();p.openSettings('edit-general');const calls=[];p.request=async(t,v)=>{calls.push(v);assert.equal(t,'backup');if(v.action==='import')return {session:'s',size:3};if(v.action==='chunk')return {received:3};if(v.action==='preview')return {scope:'shopping',counts:{shopping:2}};return {}};const bytes=new Uint8Array([1,2,3]);await p.backupImport({size:3,slice:()=>({arrayBuffer:async()=>bytes.buffer})});assert.equal(p.backupPreview.scope,'shopping');assert.deepEqual(calls.map(x=>x.action),['import','chunk','preview']);await p.backupCancel();assert.equal(p.backupPreview,null);assert.equal(calls.at(-1).action,'close');});
  test(lang+' dashboard cards, person filter and disabled modules',()=>{const p=make();p.data.people=[{id:'a',name:'A'},{id:'b',name:'B'}];p.data.rows=[{id:'x',date:p.data.today,name:'<Task>',person:'a',person_name:'A',done:false},{id:'y',date:p.data.today,name:'Done',person:'a',done:true},{id:'z',date:p.data.today,name:'Other',person:'b',done:false}];p.dashboardLayout.person='a';assert.equal(p.dashboardModel('today').count,1);p.data.shopping=[{name:'Milk',done:false}];p.data.preferences.shopping_enabled=false;p.render();assert.ok(p.shadowRoot.innerHTML.includes('&lt;Task&gt;'));assert.ok(!p.shadowRoot.innerHTML.includes('data-id="shopping"'));assert.ok(p.navigation().includes('data-action="dashboard"'));});
  test(lang+' dashboard personalization saves only layout',async()=>{const p=make();p.dashboardClick('dashboard-edit');p.dashboardClick('dashboard-down','today');assert.equal(p.dashboardDraft.order[1],'today');p.change({target:{dataset:{dashboardVisible:'pantry'},checked:false}});p.change({target:{dataset:{dashboardStart:''},value:'week'}});assert.ok(!p.canAutoRefresh());const before=JSON.stringify(p.data);p.request=async(t,v)=>{assert.equal(t,'dashboard');assert.equal(v.action,'save');assert.equal(v.layout.start,'week');assert.ok(!v.layout.visible.includes('pantry'));return v.layout};await p.dashboardSave();assert.equal(p.dashboardDraft,null);assert.equal(JSON.stringify(p.data),before);});
  test(lang+' dashboard startup preference',async()=>{const p=make();p.request=async(t,v)=>{assert.equal(t,'dashboard');assert.equal(v.action,'get');return {...p.dashboardDefault(),start:'week'}};await p.dashboardFetch();assert.equal(p.tab,'week');p.tab='dashboard';await p.dashboardFetch();assert.equal(p.tab,'dashboard');});
  test(lang+' native entity guide in settings',()=>{const p=make();p.openSettings('edit-ai');assert.ok(p.shadowRoot.innerHTML.includes(lang==='de'?'Home-Assistant-Entitäten':'Home Assistant Entities'));});
  test(lang+' native areas link existing rooms and group devices',()=>{const p=make();p.data.rooms=[{id:'r',name:'Küche'}];p.openSettings('edit-general');p.areaCatalog=[{id:'k',name:'Küche',ha_floor_name:'EG'},{id:'b',name:'Bad',ha_floor_name:'OG'}];assert.equal(p.roomImport('k'),false);assert.ok(p.roomLink(p.draft.rooms[0],'k'));assert.equal(p.draft.rooms[0].id,'r');assert.ok(p.roomImport('b'));assert.equal(p.roomImport('b'),false);p._hass.states={'sensor.local':{entity_id:'sensor.local'},'sensor.other':{entity_id:'sensor.other'}};p.areaEntities={k:['sensor.local']};const html=p.roomDeviceOptions('r','sensor.other',/^sensor\./);assert.ok(html.includes('optgroup'));assert.ok(html.indexOf('sensor.local')<html.indexOf('sensor.other'));assert.ok(html.includes('value="sensor.other" selected'));p.render();assert.ok(p.shadowRoot.innerHTML.includes('data-room-link'));assert.ok(p.roomLink(p.draft.rooms[0],''));assert.equal(p.draft.rooms[0].ha_area_id,undefined);});
  test(lang+' native area read uses settings token',async()=>{const p=make();p.openSettings('edit-general');p.token='test';p.request=async(t,v)=>{assert.equal(t,'room_catalog');assert.equal(v.action,'catalog');assert.equal(v.token,'test');return {areas:[{id:'r',name:'<Room>'}],entities:{}}};await p.roomFetch(true);assert.ok(p.shadowRoot.innerHTML.includes('&lt;Room&gt;'));});
  test(lang+' central notifications opt in and quiet controls',()=>{const p=make();p.data.people=[{id:'p',name:'<Person>',days:[0],reminder:{enabled:true,service:'mobile_app_test',quiet:true}}];p.openSettings('edit-general');const html=p.notificationSettings();assert.ok(html.includes('&lt;Person&gt;'));assert.ok(html.includes('data-reminder="quiet_start"'));assert.ok(html.includes('data-reminder="daily_tasks" checked'));assert.ok(!html.includes('data-reminder="maintenance" checked'));p.input({target:{dataset:{id:'p',reminder:'maintenance'},type:'checkbox',checked:true}});assert.equal(p.draft.people[0].reminder.maintenance,true);assert.ok(p.notificationSettings().includes('data-reminder="maintenance" checked'));});
  test(lang+' all demo modules of the family and cross-module actions',()=>{const p=make();p._hass.user.is_admin=false;const before=JSON.stringify(p.data);p.startDemo();assert.equal(p.demoPage,'dashboard');assert.equal(p.demoPages().length,21);for(const [key] of p.demoPages()){p.demoClick('demo-page',key);assert.ok(p.demoView().includes('demo-exit'))}p.demoClick('demo-page','shopping');p.input({target:{dataset:{demoField:'newItem'},value:'<Sample>'}});p.demoClick('demo-shop-add','');assert.ok(p.demoView().includes('&lt;Sample&gt;'));p.demoClick('demo-page','recipes');p.demoClick('demo-recipe-open','rice');p.change({target:{dataset:{demoField:'servings'},value:'4'}});p.demoClick('demo-recipe-plan','rice');assert.equal(p.demoState.meals.at(-1).servings,4);p.demoClick('demo-ingredients');p.demoClick('demo-ingredients-shop');assert.ok(p.demoState.shopping.some(x=>x.key==='rice'));const count=p.demoState.shopping.length;p.demoClick('demo-ingredients-shop');assert.equal(p.demoState.shopping.length,count);p.demoClick('demo-maintenance-done','filter');assert.equal(p.demoState.maintenance[0].due,90);assert.equal(p.demoState.maintenance[0].history.length,1);p.demoClick('demo-reset');assert.equal(p.demoState.shopping.length,8);assert.equal(p.demoItems().length,18);assert.equal(p.demoRecipes().length,5);p.endDemo();assert.equal(p.demoState,null);assert.equal(JSON.stringify(p.data),before);});
  test(lang+' demo blocks real interactions',async()=>{const p=make();let calls=0;p._hass.callWS=async()=>{calls++;throw Error('real call')};p.startDemo();await assert.rejects(p.request('change',{}));await p.shoppingWrite('shopping_add',{name:'Real'});await p.pantryWrite('pantry_add',{});await p.recipeWrite('recipe_add',{});await p.mealWrite('meal_add',{});await p.maintenanceWrite('maintenance_add',{});await p.backupExport();await p.roomFetch(true);await p.load();p.demoClick('backup-export','');p.demoClick('demo-notify','');p.demoClick('demo-backup','');assert.equal(calls,0);assert.ok(!p.canAutoRefresh());p.endDemo();});
  test(lang+' settings render with keyed HA states without redundant entity_id',()=>{const p=make();p.data.people=[{id:'p',name:'Alex',days:[0,1,2,3,4,5,6],budget:120,absences:[]}];p._hass.states={'calendar.home':{state:'off',attributes:{friendly_name:'Test calendar'}},'person.sam':{state:'home',attributes:{friendly_name:'Sam'}},'sensor.partial':{state:'unknown'}};p.openSettings('edit-general');assert.ok(!p.shadowRoot.innerHTML.includes('data-calendar-source-settings'));assert.ok(p.shadowRoot.innerHTML.includes('value="calendar.home"'));assert.ok(p.shadowRoot.innerHTML.includes('value="person.sam"'));assert.ok(p.shadowRoot.innerHTML.includes('Test calendar'));assert.ok(p.shadowRoot.innerHTML.includes('Sam'));});
  test(lang+' grouped settings and additional draft guards',()=>{const p=make();p.openSettings('edit-general');const groups=(p.shadowRoot.innerHTML.match(/data-settings-group="/g)||[]).length,progressOn=p.draft.preferences.challenges_enabled===true;assert.equal(groups,progressOn?17:16);assert.equal(p.shadowRoot.innerHTML.includes('data-settings-group="progress"'),progressOn);assert.ok(!p.shadowRoot.querySelector('.module-settings fieldset.progress-settings'));p.draft.preferences.challenges_enabled=true;p.render();assert.ok(p.shadowRoot.innerHTML.includes('data-settings-group="progress"'));p.draft.preferences.challenges_enabled=progressOn;p.render();assert.ok(p.shadowRoot.innerHTML.includes('data-settings-group="shopping"'));assert.ok(!p.shadowRoot.innerHTML.includes('data-calendar-source-settings'));assert.ok(p.shadowRoot.innerHTML.includes('data-settings-group="vacations"'));assert.ok(p.shadowRoot.innerHTML.includes('data-settings-group="support"'));assert.ok(p.shadowRoot.innerHTML.includes('https://github.com/sponsors/checkner89'));assert.ok(p.shadowRoot.innerHTML.includes('data-pref="holiday_region"'));p.change({target:{dataset:{pref:'holiday_region'},type:'select-one',value:'DE-BY'}});assert.equal(p.draft.preferences.holiday_region,'DE-BY');assert.equal(p.draft.preferences.holiday_school,true);assert.equal(p.draft.preferences.holiday_public,true);p.change({target:{dataset:{pref:'holiday_region'},type:'select-one',value:''}});assert.equal(p.draft.preferences.holiday_school,false);assert.doesNotMatch(p.shadowRoot.innerHTML,/data-settings-group="[a-z-]+" open/,'settings start as a short list');assert.ok(!p.shadowRoot.innerHTML.includes('data-settings-group="ai"'));p.openSettings('edit-ai');assert.ok(p.shadowRoot.innerHTML.includes('data-settings-group="ai"'));for(const key of ['tandoor','grocy','spritmonitor','integration','automations'])assert.ok(p.shadowRoot.innerHTML.includes('data-settings-group="'+key+'"'),key);assert.doesNotMatch(p.shadowRoot.innerHTML,/data-settings-group="[a-z-]+" open/,'integrations start as a short list');assert.ok(p.shadowRoot.innerHTML.includes('data-settings-group="calendar-link"'));assert.ok(p.shadowRoot.innerHTML.includes('data-calendar-source-settings'));p.tab='pantry';p.pantryDraft.expiry='2026-12-01';assert.ok(!p.canAutoRefresh());p.pantryDraft=p.pantryBlank();p.pantryDraft.quantity='3';assert.ok(!p.canAutoRefresh());p.pantryDraft=p.pantryBlank();p.tab='shopping';p.shoppingDraft.category='dairy';assert.ok(!p.canAutoRefresh());});
  test(lang+' 0.93 every page of the three sample households has a name, something to do and something that changes',()=>{
   const p=make(),before=JSON.stringify(p.data);let calls=0;p._hass.callWS=async()=>{calls++;throw Error('real call')};
   const tap=(a,k='')=>()=>p.demoClick(a,k),set=(data,on=true)=>()=>p.demoChange({dataset:data,checked:on}),tick=()=>set({demoToggle:'0:7-2'},!p.demoDone.includes('0:7-2'))();
   // The main action of each page. A page that is new and not listed here fails.
   const act={dashboard:tick,'my-tasks':tick,tasks:tick,calendar:tick,wall:tick,projects:()=>set({demoToggle:'0:4-0'})(),stats:tick,people:tap('demo-person','0'),challenges:tick,search:()=>{p.demoState.searchQuery=lang==='de'?'müll':'rubbish'},shopping:set({demoShop:'milk'}),pantry:tap('demo-stock-plus','rice'),recipes:tap('demo-recipe-open','rice'),
    meals:tap('demo-ingredients'),maintenance:tap('demo-maintenance-done','filter'),settings:tap('demo-notify'),rewards:tap('demo-redeem','coffee'),family:tap('demo-private-todo'),finance:tap('demo-private-expense'),
    pets:tap('demo-pet-fed','1'),trips:tap('demo-trip-paid'),kitty:tap('demo-kitty-settle','2-0'),polls:tap('demo-vote','sat')};
   p.startDemo();
   for(const home of ['family','flat','single']){
    p.demoClick('demo-home',home);const groups=p.demoNavigationGroups();assert.ok(groups.every(g=>g[3].length),'no empty menu');assert.equal(groups.flatMap(g=>g[3]).length,p.demoPages().length,home);
    const names={family:['Alex','Sam','Mia'],flat:['Alex','Sam','Robin'],single:['Alex']}[home];
    for(const [page,title] of p.demoPages()){
     p.demoClick('demo-page',page);assert.equal(p.demoPage,page);assert.ok(title);const was=p.demoView();assert.match(was,/<h[23]/,home+' '+page);assert.ok(!/undefined|NaN/.test(was),home+' '+page);
     if(home!=='family')assert.ok(!/Mia|Leo|Bruno|Rasen|lawn/.test(was),home+' '+page);if(home==='single')assert.ok(!/\bSam\b|Robin/.test(was),page);
     assert.ok(act[page],'no main action for '+page);act[page]();assert.notEqual(p.demoView(),was,home+' '+page+' does not change');p.demoState.taskPerson='all';
    }
    assert.ok(p.demoItems(0).every(x=>x.person<names.length));
   }
   // Back in the first household the tick is still there, and starting over takes it away there only.
   p.demoClick('demo-home','family');assert.equal(p.demoState.trip.paid,true);p.demoClick('demo-reset');assert.equal(p.demoState.trip.paid,false);p.demoClick('demo-home','flat');assert.equal(p.demoState.poll.mine,'sat');
   p.endDemo();assert.equal(calls,0);assert.equal(JSON.stringify(p.data),before);
  });
  test(lang+' 0.93 one tick in the demo is seen on every page, and undo takes it back',()=>{
   const p=make();p.startDemo();const row=p.demoItems(0).find(x=>x.day===6),count=()=>['dashboard','my-tasks','tasks','calendar','wall'].map(page=>{p.demoClick('demo-page',page);const at=p.demoView().split('data-demo-toggle="'+row.key+'"')[1];return /^ checked/.test(at)});
   assert.deepEqual(count(),[false,false,false,false,false]);const xp=p.demoChallengeData().household.points;p.demoChange({dataset:{demoToggle:row.key},checked:true});assert.deepEqual(count(),[true,true,true,true,true]);assert.equal(p.demoChallengeData().household.points,xp+Math.ceil(row.minutes/5));
   p.demoClick('demo-undo',row.key);assert.deepEqual(count(),[false,false,false,false,false]);assert.equal(p.demoChallengeData().household.points,xp);
  });
  test(lang+' 0.93 the sample kitty is settled to the cent',()=>{
   const p=make();p.startDemo('flat');const {demoBalances,demoDebts}=demoHomes,sum=x=>x.reduce((a,b)=>a+b,0);assert.deepEqual(demoBalances(p),[1800,0,-1800]);
   p.demoState.kitty.push({name:'x',by:1,cents:1000});assert.equal(sum(demoBalances(p)),0);assert.deepEqual(demoBalances(p),[1466,667,-2133]);for(let i=0;i<5&&demoDebts(p).length;i++){const d=demoDebts(p)[0];p.demoClick('demo-kitty-settle',d.from+'-'+d.to)}assert.deepEqual(demoBalances(p),[0,0,0]);
  });
  test(lang+' demo assignee and shared filters remain local',()=>{const p=make(),before=JSON.stringify(p.data);p.startDemo();p.demoChange({dataset:{demoField:'taskPerson'},value:'1'});p.demoClick('demo-quick-create');assert.equal(p.demoState.taskDraft.person,1);assert.match(p.demoView(),/data-demo-task-field="person"/);p.demoInput({dataset:{demoTaskField:'name'},value:'Sample Mia'});p.demoChange({dataset:{demoTaskField:'person'},value:'2'});p.demoChange({dataset:{demoTaskField:'person'},value:'99'});p.demoClick('demo-task-save');assert.equal(p.demoItems(0).find(x=>x.task.name==='Sample Mia').person,2);assert.ok(!p.demoFilteredTasks(p.demoItems(0)).some(x=>x.task.name==='Sample Mia'));p.demoChange({dataset:{demoField:'taskPerson'},value:'2'});p.demoClick('demo-page','tasks');assert.match(p.demoView(),/Sample Mia/);p.demoClick('demo-page','dashboard');assert.match(p.demoView(),/Sample Mia/);p.demoClick('demo-reset');assert.equal(p.demoState.taskPerson,'all');assert.equal(p.demoState.newTasks.length,0);p.endDemo();assert.equal(JSON.stringify(p.data),before);});
  test(lang+' R3 demo quick tasks stay isolated and reset',()=>{const p=make(),before=JSON.stringify(p.data);p.startDemo();p.demoClick('demo-quick-create');p.demoInput({dataset:{demoTaskField:'name'},value:'R3 sample'});p.demoClick('demo-task-save');assert.equal(p.demoState.newTasks.length,1);assert.ok(p.demoItems(0).some(x=>x.task.name==='R3 sample'));p.demoClick('demo-reset');assert.equal(p.demoState.newTasks.length,0);p.endDemo();assert.equal(JSON.stringify(p.data),before);});
  test(lang+' demo invalidates pending recipe searches',async()=>{const p=make();let resolve;p.request=()=>new Promise(r=>resolve=r);const pending=p.recipeSearch();p.startDemo();resolve({items:[{id:'real'}],total:1,page:0});await pending;assert.equal(p.recipeItems.length,0);p.endDemo();});
  test(lang+' hidden tab polling and security timeout',async()=>{const p=make();let calls=0;p.load=async background=>{assert.equal(background,true);calls++};await p.refreshTick(true);assert.equal(calls,0);await p.refreshTick(false);assert.equal(calls,1);p.data.protected=true;p.token='expired';p.unlockUntil=0;let locked=0;p.lockSettings=()=>{locked++};await p.refreshTick(true);assert.equal(locked,1);assert.equal(calls,1)});
  test(lang+' background refresh repaints when the last render was busy',async()=>{const p=make();p.tab='week';p.dashboardLoaded=true;p.platformClient={request:async()=>structuredClone(p.data),start(){},requestScope:()=>'s'};p.request=async()=>{p.render();return structuredClone(p.data)};const real=p.render.bind(p);let renders=0;p.render=()=>{renders++;real()};await p.load(true);assert.equal(p.busy,false);assert.equal(p.busyRendered,false);assert.equal(renders,2)});
  test(lang+' unchanged background refresh skips rendering',async()=>{const p=make();p.tab='week';p.dashboardLoaded=true;let renders=0;p.render=()=>{renders++};p.request=async()=>structuredClone(p.data);await p.load(true);assert.equal(renders,0);await p.load();assert.equal(renders,1);p.request=async()=>({...p.data,revision:2});await p.load(true);assert.equal(renders,2);assert.equal(p.data.revision,2);p.request=async()=>{throw Error('offline')};await p.load(true);assert.equal(renders,3);assert.equal(p.busy,false)});
  test(lang+' native list refresh skips identical data',async()=>{const p=make();p.shoppingSource='todo.test';p.shoppingNativeLoaded=true;let renders=0;p.render=()=>{renders++};p.fetchNativeShopping=async()=>{};await p.refreshNativeShopping(true);assert.equal(renders,0);p.fetchNativeShopping=async()=>{p.shoppingNative=[{id:'x',name:'Milk'}]};await p.refreshNativeShopping(true);assert.equal(renders,1);await p.refreshNativeShopping();assert.equal(renders,2)});
  test(lang+' demo cancels late meal failure and image response',async()=>{const p=make();p.tab='recipes';p.recipeSelected='r';const ref='media:'+'a'.repeat(64);p.recipeDetail={...p.recipeBlank(),id:'r',title:'Test recipe',images:[ref]};let resolve,reject;let serviceCalls=0;p.data.meal_calendar='calendar.test';p._hass.states={'calendar.test':{}};p._hass.callWS=async()=>{serviceCalls++;return {}};p.request=type=>new Promise((yes,no)=>{if(type==='recipe_read')resolve=yes;else reject=no});const pictures=p.loadRecipePictures('r');const meals=p.mealLoad();p.startDemo();reject(Error('late'));resolve({image:'late image'});await Promise.all([pictures,meals]);assert.deepEqual(p.recipePictures,{});assert.equal(serviceCalls,0);assert.equal(p.mealError,'');p.endDemo()});
  test(lang+' transfer retries exactly once and never retries authorization failure',async()=>{const p=make();let calls=0;assert.equal(await p.transferBlock(async()=>{if(++calls===1)throw Error('connection lost');return 42}),42);assert.equal(calls,2);calls=0;await assert.rejects(p.transferBlock(async()=>{calls++;throw Object.assign(Error('denied'),{code:'unauthorized'})}));assert.equal(calls,1);calls=0;await assert.rejects(p.transferBlock(async()=>{calls++;throw Error('offline')}));assert.equal(calls,2)});
  test(lang+' paused Mela upload resumes at last acknowledged offset',async()=>{const p=make();p.tab='recipes';p._hass.user.id='u';const file=new Blob([new Uint8Array(256*1024+3)]);let starts=0,finishes=0,cancels=0,offline=true;const offsets=[];p.transferBlock=send=>send();p.request=async(t,v)=>{if(t==='get')return p.data;if(t==='recipe_read')return {items:[],total:0,page:0};if(v.action==='start'){starts++;return {session:'s'}}if(v.action==='chunk'){offsets.push(v.offset);if(v.offset&&offline)throw Error('offline');return {received:v.offset+Buffer.from(v.chunk,'base64').length}}if(v.action==='cancel'){cancels++;return {}}if(v.action==='finish'){finishes++;return {added:1,duplicates:0,skipped_images:0,skipped_recipes:0}}throw Error('Unexpected request')};await p.recipeFile(file);assert.equal(p.importResume.offset,256*1024);assert.equal(p.importResume.file,file);assert.ok(p.shadowRoot.innerHTML.includes('data-action="recipe-import-resume"'));assert.equal(cancels,0);await p.recipeFile(new Blob(['other']));assert.equal(starts,1);offline=false;await p.recipeFile(file,false,true);assert.equal(p.importResume,null);assert.deepEqual(offsets,[0,256*1024,256*1024]);assert.equal(starts,1);assert.equal(finishes,1);assert.equal(p.importReport.added,1)});
  test(lang+' uncertain Mela finish is not retried and paused session can be discarded',async()=>{const p=make();p.tab='recipes';p._hass.user.id='u';const file=new Blob(['abc']);let finishes=0,cancels=0;p.request=async(t,v)=>{if(v.action==='start')return {session:'s'};if(v.action==='chunk')return {received:3};if(v.action==='finish'){finishes++;throw Error('connection lost')}if(v.action==='cancel'){cancels++;return {}}throw Error('Unexpected request')};await p.recipeFile(file);assert.equal(finishes,1);assert.equal(cancels,0);assert.equal(p.importResume,null);p.importResume={file,session:'s2',offset:0,user:'u'};await p.discardRecipeImport();assert.equal(cancels,1);assert.equal(p.importResume,null);p.importResume={file,session:'s3',offset:0,user:'u'};p.hass={...p._hass,user:{id:'other',is_admin:true}};assert.equal(p.importResume,null)});
  test(lang+' paused backup upload resumes from acknowledged offset without restoring',async()=>{const p=make();p.openSettings('edit-general');p._hass.user.id='u';const file=new Blob([new Uint8Array(256*1024+3)]);let starts=0,previews=0,offline=true;const offsets=[];p.transferBlock=send=>send();p.backupCall=async(a,v)=>{if(a==='import'){starts++;return {session:'b'}}if(a==='chunk'){offsets.push(v.offset);if(v.offset&&offline)throw Error('offline');return {received:v.offset+Buffer.from(v.chunk,'base64').length}}if(a==='preview'){previews++;return {scope:'shopping',counts:{shopping:2}}}throw Error('Unexpected '+a)};await p.backupImport(file);assert.equal(p.backupResume.offset,256*1024);assert.equal(p.backupResume.file,file);assert.ok(p.backupSettings().includes('data-action="backup-resume"'));await p.backupImport(new Blob(['other']));assert.equal(starts,1);offline=false;await p.backupImport(file,true);assert.equal(p.backupResume,null);assert.deepEqual(offsets,[0,256*1024,256*1024]);assert.equal(starts,1);assert.equal(previews,1);assert.equal(p.backupPreview.scope,'shopping');assert.equal(p.backupBytes,null)});
  test(lang+' paused backup can be discarded and remains account-bound',async()=>{const p=make();p.openSettings('edit-general');p._hass.user.id='u';const file=new Blob(['abc']);p.backupResume={file,session:'b',offset:0,user:'u'};p.backupSession='b';const calls=[];p.backupCall=async(a,v)=>{calls.push([a,v.session]);return {}};await p.discardBackupImport();assert.deepEqual(calls,[['close','b']]);assert.equal(p.backupResume,null);assert.equal(p.backupSession,null);p.backupResume={file,session:'b2',offset:0,user:'u'};p.backupSession='b2';p.hass={...p._hass,user:{id:'other',is_admin:true}};assert.equal(p.backupResume,null);assert.equal(p.backupSession,null);assert.match(p.transferLabel(1048576,3145728),/MiB/);assert.match(p.transferLabel(1048576,3145728),lang==='de'?/verbleibend/:/remaining/)});
  test(lang+' unchanged settings never save or prompt; reverted settings become clean',()=>{const p=make();p.tab='meals';p.openSettings('edit-general');assert.equal(p.settingsDirty(),false);assert.match(p.settings(),/data-settings-savebar hidden/);let writes=0;p.mutate=()=>{writes++};const click=a=>p.click({target:{closest:s=>s==='[data-action]'?{dataset:{action:a}}:null}});click('save');assert.equal(writes,0);p.draft.preferences.planned_time=false;assert.equal(p.settingsDirty(),true);assert.ok(!p.settings().includes('data-settings-savebar hidden'));p.draft.preferences.planned_time=true;assert.equal(p.settingsDirty(),false);click('cancel');assert.equal(p.tab,'meals');assert.equal(writes,0);p.openSettings('edit-general');p.data.revision++;assert.equal(p.settingsDirty(),false);p.draft.tasks[0].name='Changed';assert.equal(p.settingsDirty(),true)});
  test(lang+' catalog combines text, room and scheduling filters without changing calendar or data',()=>{const p=make();p.tab='catalog';p.data.rooms=[{id:'k',name:'Küche'},{id:'b',name:'Bad'}];p.data.tasks=[{id:'t',name:'Staubsaugen <test>',description:'Boden',room_id:'k',planned:true,days:[0],minutes:20},{id:'u',name:'Spiegel',description:'Reinigen',room_id:'b',planned:false},{id:'v',name:'Fenster',description:'Boden prüfen',planned:false}];p.roomFilter='b';const before=JSON.stringify(p.data);p.catalogQuery='KÜCHE boden';assert.deepEqual(p.catalogMatches().map(x=>x.id),['t']);assert.ok(p.catalogRows().includes('&lt;test&gt;'));p.catalogStatus='unplanned';assert.equal(p.catalogMatches().length,0);assert.ok(p.catalogRows().includes(lang==='de'?'Keine passenden Aufgaben':'No matching tasks'));p.catalogQuery='';p.catalogRoom='__none';assert.deepEqual(p.catalogMatches().map(x=>x.id),['v']);p.catalogRoom='b';assert.deepEqual(p.catalogMatches().map(x=>x.id),['u']);assert.equal(p.roomFilter,'b');assert.equal(JSON.stringify(p.data),before);p.catalogRoom='';p.catalogStatus='all';assert.equal(p.catalogMatches().length,3);p.data.tasks=[];assert.ok(p.catalogRows().includes(lang==='de'?'Noch keine Aufgaben':'No tasks yet'))});
  test(lang+' audit 070 scales bracketed ingredient amounts and retains original',()=>{const p=make(),line='2 EL Sojasauce (ca. 30 ml)';assert.equal(p.recipeScaled(line,4,2,true),'1 EL Sojasauce (ca. 15 ml)');assert.equal(p.recipeScaled(line,4,4,true),line);assert.equal(p.recipeScaled('1 Paprika (180 g)',4,2,true),'½ Paprika (90 g)');assert.equal(p.recipeScaled('250 g Reis',4,13/3,true),'271 g Reis');assert.equal(p.recipeScaled('5 l Milch',4,10,true),'12 ½ l Milch');assert.equal(p.recipeScaled('1/2 TL Salz',4,13/3,true),'½ TL Salz');assert.match(p.recipeScaled('1/2 TL Salz',4,13/3,false),/^0[.,]542 TL Salz/);});
  test(lang+' kitchen fractions affect display only and preserve exact calculation input',()=>{const p=make(),text='2 Tomatoes\n1 tbsp oil';assert.equal(p.recipeScaled(text,2,7/3,true),'2 ⅓ Tomatoes\n1 ⅙ tbsp oil');assert.equal(p.recipeScaled(text,2,2,true),text);assert.match(p.recipeScaled(text,2,7/3),/^2[.,]333 Tomatoes/);assert.equal(p.recipeScaled('1/0 TL Salz',2,4,true),'1/0 TL Salz')});
  test(lang+' recipe quantities support approximations, ranges, fractions and explicit serving base',()=>{const p=make(),text='etwa 250 g Penne\n1 Knoblauchzehe\n½ TL Salz\n1 1/2 EL Öl\n2–3 Tomaten\n0500 g Pilze\nPfeffer';assert.equal(p.recipeScaled(text,2,4),'etwa 500 g Penne\n2 Knoblauchzehe\n1 TL Salz\n3 EL Öl\n4–6 Tomaten\n1000 g Pilze\nPfeffer');assert.equal(p.recipeScaled(text,2,2),text);assert.equal(p.recipeScaled(text,0,4),text);assert.equal(p.recipeScaled('1/0 TL Salz',2,4),'1/0 TL Salz');assert.equal(p.recipeBase({yield:'für 2 Personen'}),2);assert.equal(p.recipeBase({yield:'Serves 4'}),4);assert.equal(p.recipeBase({yield:'2–3 Personen'}),0);assert.equal(p.recipeBase({yield:''}),0);assert.equal(p.recipeBase({yield:'1 loaf'}),0)});
  test(lang+' recipe view scales and checks ingredients without mutating original',async()=>{const p=make();p.tab='recipes';p.recipeSelected='r';p.recipeDetail={...p.recipeBlank(),id:'r',title:'<Pasta>',yield:'',ingredients:'250 g Nudeln\n1 Zwiebel',instructions:'Step one\nStep two',link:'javascript:alert(1)'};const before=JSON.stringify(p.recipeDetail);let writes=[];p.request=async(type,payload)=>{writes.push({type,payload});return p.data};p.recipeSearch=async()=>{};assert.ok(p.recipeView().includes('data-recipe-base'));assert.ok(p.recipeView().includes('data-recipe-servings aria-label'));assert.ok(!p.recipeView().includes('href="javascript:'));assert.ok(!p.recipeView().includes('data-recipe-import'));await p.change({target:{dataset:{recipeBase:''},value:'2'}});await p.recipeClick('recipe-plus');assert.equal(p.recipeServings,3);assert.ok(p.recipeIngredientRows(p.recipeDetail).includes('375 g Nudeln'));await p.change({target:{dataset:{recipeCheck:'0'},checked:true}});assert.ok(p.recipeIngredientRows(p.recipeDetail).includes('data-recipe-check="0" checked'));assert.deepEqual(p.recipeDetail,{...JSON.parse(before),yield:'2'});assert.deepEqual(writes,[{type:'change',payload:{action:'recipe_yield',id:'r',servings:2}}]);p.recipeDetail.link='https://example.com/recipe';assert.ok(p.recipeView().includes('href="https://example.com/recipe"'));assert.ok(p.recipeView().includes('&lt;Pasta&gt;'));});
  test(lang+' cook mode and remaining ingredient batch preserve original recipe',async()=>{const p=make();p.tab='recipes';p.recipeSelected='r';p.recipeDetail={...p.recipeBlank(),id:'r',title:'Pasta',yield:'2',ingredients:'250 g Nudeln\n1 Zwiebel\nSalz',instructions:'Step one\nStep two'};p.recipeServings=4;p.recipeChecked=[1];const before=JSON.stringify(p.recipeDetail);await p.recipeClick('recipe-cook-start');assert.equal(p.recipeCooking,true);assert.ok(!p.canAutoRefresh());assert.ok(p.recipeView().includes('Step one'));await p.recipeClick('recipe-cook-next');assert.ok(p.recipeView().includes('Step two'));await p.recipeClick('recipe-cook-next');assert.equal(p.recipeCookStep,1);let released=0;p.wakeLock={release:()=>{released++}};await p.recipeClick('recipe-cook-close');assert.equal(released,1);assert.equal(p.recipeCooking,false);assert.deepEqual(p.recipeShoppingRows(),[{name:'Nudeln',quantity:'500 g',category:'other'},{name:'Salz',quantity:'',category:'other'}]);let calls=0;p.request=async(t,v)=>{calls++;assert.equal(t,'change');assert.equal(v.action,'shopping_add_many');assert.equal(v.items.length,2);return p.data};p.askDialog=async()=>null;await p.recipeShop();assert.equal(calls,0);p.askDialog=async(_m,o)=>{assert.equal(o.checks.length,2);return ['0','1']};await p.recipeShop();assert.equal(calls,1);await p.recipeClick('recipe-cook-start');assert.equal(p.recipeCookStep,1);await p.recipeClick('recipe-cook-close');assert.equal(JSON.stringify(p.recipeDetail),before)});
  test(lang+' recipe planning keeps selected servings and unknown original quantity',async()=>{const p=make();p.tab='recipes';p.recipeSelected='r';p.recipeDetail={...p.recipeBlank(),id:'r',title:'Pasta',yield:'',ingredients:'250 g Nudeln'};p.recipeBaseOverride=2;p.recipeServings=4;p.mealReload=async()=>p.render();await p.recipePlan();assert.equal(p.tab,'meals');assert.equal(p.mealDraft.recipe_id,'r');assert.equal(p.mealDraft.servings,4);assert.equal(p.mealDraft.base_servings,2);p.mealDraft=null;p.mealRows=[{id:'m',recipe_id:'r',recipe_available:true,servings:4,base_servings:2}];let args;p.recipeOpen=async(...v)=>{args=v};await p.mealClick('meal-open-recipe','m');assert.deepEqual(args,['r',4,2]);assert.equal(p.tab,'recipes')});
  test(lang+' settings success popup only after acknowledged save',async()=>{const p=make();p.openSettings('edit-general');p.draft.preferences.planned_time=false;let shown=0;p.askDialog=async(message,options)=>{shown++;assert.equal(options.success,true);assert.equal(options.label,'OK');assert.equal(p.busy,false);assert.equal(p.tab,'settings');assert.ok(p.draft)};p.request=async()=>{throw Error('offline')};assert.equal(await p.mutate({action:'configure',...p.draft}),false);assert.equal(shown,0);assert.ok(p.draft);p.request=async()=>p.data;assert.equal(await p.mutate({action:'configure',...p.draft}),true);assert.equal(shown,1);await p.mutate({action:'toggle',id:'t',done:true});assert.equal(shown,1)});
  test(lang+' task priority and checklist editor are dirty only after changes',()=>{const p=make();p.openSettings('edit-tasks');const t=p.draft.tasks[0];assert.equal(t.priority,'normal');assert.deepEqual(t.checklist,[]);assert.equal(p.settingsDirty(),false);let validity='';p.input({target:{dataset:{taskChecklist:'',id:t.id},value:'Mirror\nFloor',setCustomValidity:v=>validity=v}});assert.equal(validity,'');assert.deepEqual(t.checklist,['Mirror','Floor']);assert.equal(p.settingsDirty(),true);p.input({target:{dataset:{taskChecklist:'',id:t.id},value:'Mirror\nMirror',setCustomValidity:v=>validity=v}});assert.ok(validity);assert.ok(p.taskExtraFields(t).includes('data-task-checklist'));p.catalogPriority='high';p.data.tasks[0].priority='high';assert.equal(p.catalogMatches().length,1);p.catalogPriority='low';assert.equal(p.catalogMatches().length,0)});
  test(lang+' occurrence checklist sends item value not array index and preserves open state',async()=>{const p=make();const r={id:'r',name:'Task',priority:'high',checklist:['<Mirror>','Floor'],checklist_done:[],date:p.data.today,done:false};p.data.rows=[r];assert.ok(p.checklistMarkup(r).includes('&lt;Mirror&gt;'));let sent;p.mutate=async v=>{sent=v;r.checklist_done=[v.item]};await p.change({target:{dataset:{occurrenceCheck:'r',checkIndex:'0'},checked:true}});assert.deepEqual(sent,{action:'checklist_toggle',id:'r',item:'<Mirror>',done:true});assert.ok(p.checklistMarkup(r).includes('1/2'));assert.ok(p.openChecklists.includes('r'));r.done=true;assert.ok(p.checklistMarkup(r).includes('disabled'))});
  test(lang+' the last checklist point completes the task, also an overdue one',async()=>{
    for(const [extra,expected] of [[{},['checklist_toggle','toggle']],[{review_pending:true},['checklist_toggle']],[{dependency_blockers:['Shop']},['checklist_toggle']],[{checklist:['A','B','C']},['checklist_toggle']]]){
      const p=make(),r={id:'r',name:'Task',checklist:['A','B'],checklist_done:['A'],date:'2026-11-20',done:false,...extra},sent=[];p.data.overdue=[r];
      p.mutate=async v=>{sent.push(v);if(v.action==='checklist_toggle')r.checklist_done=v.done?['A','B']:['A']};
      await p.change({target:{dataset:{occurrenceCheck:'r',checkIndex:'1'},checked:true}});assert.deepEqual(sent.map(v=>v.action),expected);if(expected[1])assert.deepEqual(sent[1],{action:'toggle',id:'r',done:true});
      sent.length=0;await p.change({target:{dataset:{occurrenceCheck:'r',checkIndex:'1'},checked:false}});assert.deepEqual(sent.map(v=>v.action),['checklist_toggle']);
    }
    // A failed save never completes the task, and open points of an overdue task are asked about.
    const p=make(),r={id:'r',checklist:['A','B'],checklist_done:['A','B'],date:'2026-11-20'};p.data.overdue=[r];p.error='offline';p.mutate=async()=>assert.fail();await p.finishChecklist('r');
    p.error='';r.checklist_done=['A'];p.confirmDialog=async()=>false;const el={dataset:{toggle:'r'},checked:true};await p.change({target:el});assert.equal(el.checked,false)});
  test(lang+' one-time task exposes due date and retains it in settings',async()=>{const p=make();p.openSettings('edit-planning');const t=p.draft.tasks[0];Object.assign(t,{planned:true,mode:'weekly',days:[0,1],count:1,minutes:20});await p.click({target:{closest:s=>s==='[data-action]'?{dataset:{action:'repeat-choice',id:t.id,value:'once'}}:null}});assert.equal(t.mode,'once');assert.equal(t.due_date,p.data.today);assert.ok(p.interval(t).includes('data-field="due_date"'));assert.ok(!p.interval(t).includes('data-field="count"'));assert.ok(p.settingsDirty());assert.ok(p.recurrence(t).includes(lang==='de'?'Einmalig':'One Time'))});
  test(lang+' projects, project filter and dashboard cards',async()=>{const p=make();p.data.tasks[0].project='Garden';p.data.projects=[{name:'Garden',total:1,done:0,open:1,unscheduled:0,tasks:[{id:'t',name:'<Task>',priority:'high',done:false,scheduled:true,due_date:p.data.today}]}];p.data.rows=[{id:'r',task:'t',name:'Task',date:p.data.today,person:'',priority:'high',done:false}];assert.ok(p.projectView().includes('&lt;Task&gt;'));assert.equal(p.dashboardModel('projects').count,1);assert.equal(p.dashboardModel('priority').count,1);assert.equal(p.dashboardModel('unassigned').count,1);p.catalogProject='Garden';assert.equal(p.catalogMatches().length,1);p.catalogProject='Other';assert.equal(p.catalogMatches().length,0);p.catalogProject='';p.openSettings('edit-tasks');assert.equal(p.settingsDirty(),false);assert.ok(p.taskExtraFields(p.draft.tasks[0]).includes('data-field="project"'));p.input({target:{dataset:{kind:'tasks',id:'t',field:'project'},value:'New Project'}});assert.equal(p.settingsDirty(),true)});
  test(lang+' self assignment action only for linked person and open task',async()=>{const p=make();p.data.self_person='a';p.data.tasks[0].fixed='';const row={id:'r',task:'t',date:p.data.today,person:'',done:false};assert.ok(p.claimButton(row).includes('claim-task'));row.person='a';assert.ok(p.claimButton(row).includes('release-task'));row.person='b';assert.equal(p.claimButton(row),'');row.person='';row.done=true;assert.equal(p.claimButton(row),'');row.done=false;p.data.self_person='';assert.equal(p.claimButton(row),'');p.data.self_person='a';let payload;p.mutate=async v=>{payload=v};await p.click({target:{closest:s=>s==='[data-action]'?{dataset:{action:'claim-task',id:'r'}}:null}});assert.deepEqual(payload,{action:'self_assign',id:'r',release:false})});
  test(lang+' demo projects, checklist occurrences and one-time date remain isolated',async()=>{const p=make();p.openSettings('edit-general');const before=JSON.stringify(p.data),draft=JSON.stringify(p.draft);p.startDemo();p.demoClick('demo-page','projects');assert.ok(p.demoView().includes('data-demo-check="0:4-0"'));assert.ok(p.demoView().includes('data-demo-toggle="0:once"'));p.demoChange({dataset:{demoCheck:'0:4-0',index:'0'},checked:true});assert.deepEqual(p.demoState.checks['0:4-0'],[0]);p.demoChange({dataset:{demoCheck:'0:4-0',index:'999'},checked:true});assert.deepEqual(p.demoState.checks['0:4-0'],[0]);p.demoChange({dataset:{demoToggle:'0:4-0'},checked:true});p.demoChange({dataset:{demoCheck:'0:4-0',index:'1'},checked:true});assert.deepEqual(p.demoState.checks['0:4-0'],[0]);p.demoClick('demo-next');assert.ok(!p.demoItems().some(x=>x.id==='once'));assert.equal(p.demoState.checks['1:4-0'],undefined);p.demoChange({dataset:{demoCheck:'1:4-0',index:'1'},checked:true});assert.deepEqual(p.demoState.checks['1:4-0'],[1]);p.demoClick('demo-today');assert.deepEqual(p.demoState.checks['0:4-0'],[0]);p.demoClick('demo-reset');assert.deepEqual(p.demoState.checks,{});await assert.rejects(p.request('change',{}));p.endDemo();assert.equal(JSON.stringify(p.data),before);assert.equal(JSON.stringify(p.draft),draft)});
  test(lang+' quick create respects modules, admin access and draft safety',async()=>{const p=make();p.tab='week';assert.deepEqual(p.quickOptions().map(x=>x[0]),['task','shopping','recipes','meals','maintenance']);p._hass.user.is_admin=false;p.data.preferences.recipes_enabled=false;assert.deepEqual(p.quickOptions().map(x=>x[0]),['shopping','meals','maintenance']);await p.quickCreate('task');assert.equal(p.tab,'week');await p.quickCreate('recipes');assert.equal(p.tab,'week');p._hass.user.is_admin=true;p.data.preferences.recipes_enabled=true;p.openSettings('edit-general');p.draft.preferences.planned_time=false;const before=JSON.stringify(p.draft);await p.quickCreate('shopping');assert.equal(p.tab,'settings');assert.equal(JSON.stringify(p.draft),before);await p.quickCreate('task');assert.equal(p.tab,'settings');assert.equal(JSON.stringify(p.draft),before);p.draft=null;p.tab='week';await p.quickCreate('task');assert.equal(p.tab,'my-tasks');assert.equal(p.draft.tasks.length,2);assert.equal(p.draft.tasks[0].id,'t');assert.equal(p.data.tasks.length,1);assert.equal(p.hasActiveEditor(),true);assert.match(p.myTasksView(),/single-task-editor/);p.closeTaskEditor();p.tab='week';p.data.protected=true;p.data.settings_unlocked=false;await p.quickCreate('task');assert.equal(p.tab,'locked');assert.equal(p.pendingEdit,'new-task');assert.equal(p.quickOptions().length,0)});
  test(lang+' quick create reuses existing module drafts and never saves',async()=>{const p=make();p.tab='week';let requests=0;p.request=async()=>{requests++;throw Error('unexpected write')};p.shoppingDraft.name='Milk';await p.quickCreate('shopping');assert.equal(p.tab,'shopping');assert.equal(p.shoppingDraft.name,'Milk');await p.quickCreate('recipes');assert.equal(p.tab,'shopping');p.shoppingDraft=p.blankShopping();await p.quickCreate('recipes');assert.equal(p.tab,'recipes');assert.equal(p.recipeEditing,true);p.recipeDraft.title='Pasta';await p.quickCreate('recipes');assert.equal(p.recipeDraft.title,'Pasta');assert.equal(requests,0);p.startDemo();assert.equal(p.quickOptions().length,0);await p.quickCreate('maintenance');assert.equal(p.maintenanceDraft,null);p.endDemo()});
  test(lang+' personal tasks use linked identity, deduplicate and exclude skipped',()=>{const p=make();p.data.people=[{id:'a',name:'Alex'},{id:'b',name:'Sam'}];p.data.self_person='a';const own={id:'a1',person:'a',name:'<Vacuum>',date:p.data.today,minutes:20,done:false};p.data.rows=[own,{...own,id:'b1',person:'b',name:'Other'},{...own,id:'a2',done:true},{...own,id:'a3',skipped:true}];p.data.overdue=[{...own,id:'old',date:'2026-11-20'},own];assert.deepEqual(p.myTaskRows().map(r=>r.id),['old','a1','a2']);assert.ok(p.myTasksView().includes('&lt;Vacuum&gt;'));const page=p.myTasksView(),others=page.indexOf('data-my-fold="others"');assert.ok(others>0&&page.indexOf('data-toggle="b1"')>others&&!/data-my-fold="others" open/.test(page),'what others do today stays in its own closed group');p.data.rows.push({...own,id:'b2',person:'b',date:'2026-11-20'});assert.ok(!p.myTasksView().includes('data-toggle="b2"'));p.data.rows.pop();p.myTaskFilter='done';assert.equal((p.myTasksView().match(/data-toggle=/g)||[]).length,1);p.data.self_person='';assert.equal(p.myTaskRows().length,0);p.hass={...p.hass,user:{...p.hass?.user,is_admin:true}};assert.ok(p.myTasksView().includes('data-action="edit-people"'),'an admin can assign the profile');p.hass={...p.hass,user:{...p.hass.user,is_admin:false}};assert.ok(!p.myTasksView().includes('data-action="edit-people"')&&/Home[ -]Assistant/.test(p.myTasksView()),'everybody else reads whom to ask')});
  test(lang+' global search rejects stale responses and respects enabled modules',async()=>{const p=make();p.tab='search';let release;const result={groups:[{kind:'tasks',total:1,items:[{id:'t',title:'<Vacuum>',detail:'Kitchen',date:''}]}]};p.request=async()=>new Promise(r=>release=r);p.searchQuery='old';const pending=p.runGlobalSearch();p.cancelGlobalSearch();p.searchQuery='new';release(result);await pending;assert.deepEqual(p.searchGroups,[]);p.request=async(t,v)=>{assert.equal(t,'search');assert.equal(v.query,'new');return result};await p.runGlobalSearch();assert.ok(p.searchResultsMarkup().includes('&lt;Vacuum&gt;'));p.data.preferences.recipes_enabled=false;assert.ok(!p.searchKinds().some(x=>x[0]==='recipes'));await p.openGlobalResult('tasks:0');assert.equal(p.tab,'catalog');assert.equal(p.catalogQuery,'');assert.ok(p.catalogRows().includes('data-search-target="t"'));assert.equal(p.searchGroups.length,0)});
  test(lang+' search preserves destination recipe draft and blocks demo calls',async()=>{const p=make();p.tab='search';p.searchQuery='Pasta';p.searchGroups=[{kind:'recipes',total:1,items:[{id:'r',title:'Pasta',date:''}]}];p.recipeEditing=true;p.recipeDraft.title='Draft';await p.openGlobalResult('recipes:0');assert.equal(p.tab,'search');assert.equal(p.recipeDraft.title,'Draft');p.startDemo();let calls=0;p.request=async()=>{calls++};await p.runGlobalSearch();assert.equal(calls,0);p.endDemo()});
  test(lang+' ISO weeks',()=>{const p=make();for(const [date,week] of [['2020-12-28',53],['2021-01-04',1],['2021-01-11',2],['2026-12-28',53],['2027-01-04',1]])assert.equal(p.weekNumber(date),week)});
  test(lang+' task data unchanged and escaped',()=>{const p=make();p.tab='catalog';p.render();assert.ok(p.shadowRoot.innerHTML.includes('Staubsaugen &lt;test&gt;'));assert.ok(p.shadowRoot.innerHTML.includes(lang==='de'?'Nicht eingeplant':'Not scheduled'))});
  test(lang+' calendar navigation',()=>{const p=make();p.load=()=>{};p.click({target:{closest(){return {dataset:{action:'week-next'}}}}});assert.equal(p.weekStart,'2026-11-30')});
  test(lang+' stale draft preserved',async()=>{const p=make();p.tab='settings';p.draft=p.makeDraft(p.data);p.request=async()=>{throw new Error('Plan wurde geändert. Bitte neu laden.')};await p.mutate({action:'configure'});assert.equal(p.conflict,true);assert.equal(p.draft.revision,1);assert.ok(p.shadowRoot.innerHTML.includes('data-action="reload-draft"'))});
  test(lang+' protected settings',()=>{const p=make();p.data.protected=true;p.data.settings_unlocked=false;p.openSettings('edit-general');assert.equal(p.tab,'locked');assert.ok(p.shadowRoot.innerHTML.includes('data-unlock-password'));});
  test(lang+' reset button and preferences',()=>{const p=make();p.openSettings('edit-general');assert.ok(p.shadowRoot.innerHTML.includes('data-action="reset-data"'));assert.ok(p.shadowRoot.innerHTML.includes('data-pref="planned_time"'));assert.ok(p.shadowRoot.innerHTML.includes('data-pref="actual_time"'));});
  test(lang+' explicit reload',async()=>{const p=make();p.tab='settings';p.conflict=true;p.draft={people:[],tasks:[],revision:1};p.request=async()=>({...data,revision:2});await p.reloadDraft();assert.equal(p.draft.revision,2);assert.equal(p.conflict,false)});
}

import {cleanDevice,moveShortcut} from '../custom_components/haushalt_planer/static/device-ui.js';
test('device preferences reject arbitrary properties and duplicate shortcuts',()=>{assert.deepEqual(cleanDevice({mode:'kiosk',theme:'dark',accent:'blue',size:120,start:'secret-page',shortcuts:['week','week','finance','shopping','admin'],session:'secret',decor:'loud',motion:0}),{mode:'kiosk',theme:'dark',accent:'blue',size:120,start:'dashboard',shortcuts:['week','finance','shopping'],wallDiscreet:false,wallWeather:'',decor:'festive',motion:true,effects:'auto',surface:'panels',scene:'garden',light:'theme',tick:'off',tick_days:true});assert.equal(cleanDevice({scene:'castle',light:'moon'}).scene,'garden');assert.equal(cleanDevice({scene:'house',light:'sun'}).light,'sun');assert.equal(cleanDevice({decor:'playful',motion:false}).decor,'playful');assert.equal(cleanDevice({motion:false}).motion,false);assert.deepEqual(moveShortcut(['dashboard','week','shopping'],'shopping','dashboard'),['shopping','dashboard','week']);assert.deepEqual(moveShortcut(['week'],'finance','week'),['week']);});

import {cleanSelection,sortEvents,eventTime} from '../custom_components/haushalt_planer/static/calendar-ui.js';
test('calendar selection is limited and events sorted without interpreting markup',()=>{assert.deepEqual(cleanSelection(['calendar.a','calendar.a','calendar.b','sensor.x','calendar.c','calendar.d','calendar.e','calendar.f']),['calendar.a','calendar.b','calendar.c','calendar.d','calendar.e','calendar.f']);assert.equal(cleanSelection(Array.from({length:21},(_,i)=>'calendar.'+i)).length,20);const rows=[{calendar:'calendar.a',start:'2026-12-03T08:00:00+01:00',summary:'<event>'},{calendar:'calendar.b',start:'2026-12-01'}];assert.deepEqual(sortEvents(rows),[rows[1],rows[0]]);assert.match(eventTime(rows[1],'en','Europe/Berlin'),/1\.? (Dez|Dec)/)});

import {calendarPage,calendarSources,CALENDAR_PAGE_SIZE} from '../custom_components/haushalt_planer/static/calendar-ui.js';
test('large calendar output is progressive and unavailable selections remain separate from active sources',()=>{const rows=Array.from({length:1250},(_,i)=>i);assert.equal(CALENDAR_PAGE_SIZE,30);assert.equal(calendarPage(rows).length,30);assert.equal(calendarPage(rows,60).length,60);assert.equal(calendarPage(rows,-1).length,30);const ids=['calendar.a','calendar.b','calendar.c'];assert.deepEqual(calendarSources(ids,{'calendar.a':{state:'on'},'calendar.b':{state:'unavailable'}}),['calendar.a']);assert.deepEqual(ids,['calendar.a','calendar.b','calendar.c']);});
test('new household modules and finances are valid local device shortcuts (AH-028)',()=>{assert.deepEqual(cleanDevice({start:'inventory',shortcuts:['inventory','notifications','maintenance','finance','family']}).shortcuts,['inventory','notifications','maintenance','finance']);assert.equal(cleanDevice({start:'inventory'}).start,'inventory')});

import {cleanMobile,mobileTabs,syncWake} from '../custom_components/haushalt_planer/static/mobile-ui.js';
test('phone shortcuts are deduplicated and limited, invalid keys and hidden modules excluded',()=>{assert.deepEqual(cleanMobile({mobile:'no',mobileTabs:['week','week','family','shopping','finance','inventory','search','pantry'],awake:1}),{mobile:true,mobileTabs:['week','shopping','finance','inventory'],awake:false});assert.deepEqual(mobileTabs({mobileTabs:['week','shopping']},new Set(['week'])),['week']);assert.deepEqual(mobileTabs({mobileTabs:['finance','week']},new Set(['week'])),['week'],'finance disappears without access');assert.equal(cleanMobile({mobile:false}).mobile,false)});
test('wake lock releases immediately on hidden document and ignores obsolete acquisition',async()=>{let releases=0,resolve;const sentinel={released:false,release:async()=>{releases++},addEventListener(){}};const p={isConnected:true,hass:{user:{id:'x'}},data:{access:{restricted:false}},tab:'dashboard',getAttribute:()=> 'tablet',ownerDocument:{hidden:false,defaultView:{navigator:{wakeLock:{request:()=>new Promise(r=>resolve=r)}}}}};const r={pref:{awake:true},generation:0,pending:false,sentinel:null};const pending=syncWake(p,r,true);p.ownerDocument.hidden=true;await syncWake(p,r,true);resolve(sentinel);await pending;assert.equal(releases,1);assert.equal(r.sentinel,null)});

import {householdSuggestions} from '../custom_components/haushalt_planer/static/experience-ui.js';
import {automationRecipe} from '../custom_components/haushalt_planer/static/experience-ui.js';
import {aiPromptTemplates} from '../custom_components/haushalt_planer/static/ai-ui.js';
test('intelligent household suggestions are bounded, local, role and module aware',()=>{
 const data={today:'2026-12-03',access:{restricted:false},preferences:{},self_person:'p',people:[{id:'p',name:'Alex'}],overdue:[{id:'a',person:'p',date:'2026-12-01'},{id:'a',person:'p',date:'2026-12-01'},{id:'b',person:'other',date:'2026-12-01'}],maintenance:[{status:'overdue'},{status:'archived'}],pantry:[{quantity:1,minimum:2,expiry:'2026-12-10',name:'PRIVATE_SAMPLE'},{quantity:3,warning:4,minimum:2,expiry:'2026-12-11'},{quantity:4,minimum:2,expiry:'2026-11-30'}],today_meals:{items:[]},shopping:[{done:false},{done:true}],private:{name:'PRIVATE_PROFILE'}};
 const allowed=new Set(['my-tasks','maintenance','pantry','meals','shopping']);const before=JSON.stringify(data);
 assert.deepEqual(householdSuggestions(data,allowed),[{key:'overdue',target:'my-tasks',count:1},{key:'maintenance',target:'maintenance',count:1},{key:'low',target:'pantry',count:2},{key:'expiry',target:'pantry',count:2},{key:'meal',target:'meals',count:0},{key:'shopping',target:'shopping',count:1}]);
 assert.equal(JSON.stringify(data),before);assert.doesNotMatch(JSON.stringify(householdSuggestions(data,allowed)),/PRIVATE/);
 assert.deepEqual(householdSuggestions({...data,access:{restricted:true}},allowed),[]);
 assert.deepEqual(householdSuggestions({...data,preferences:{pantry_enabled:false,meals_enabled:false}},new Set(['pantry','meals'])),[]);
 assert.deepEqual(householdSuggestions({...data,today_meals:undefined},new Set(['meals'])),[]);
});
test('fixed AI templates are localized, bounded and do not depend on household records',()=>{
 for(const mode of ['recipe','meals','shopping','todos']){const de=aiPromptTemplates(mode,'de'),en=aiPromptTemplates(mode,'en');assert.equal(de.length,2);assert.deepEqual(de.map(x=>x[0]),en.map(x=>x[0]));assert.notEqual(de[0][2],en[0][2]);for(const x of [...de,...en])assert.ok(x[2].length>0&&x[2].length<12000)}
 assert.deepEqual(aiPromptTemplates('finance','de'),[]);
});

import {HAPlatformAdapter,platformCapabilities} from '../custom_components/haushalt_planer/static/platform-client.js';
import {eventAgendaDays,calendarLocalDate} from '../custom_components/haushalt_planer/static/calendar-ui.js';
import {prioritizedSuggestions} from '../custom_components/haushalt_planer/static/experience-ui.js';
test('platform adapter capability detection and injected transport never imply authorization',async()=>{
 const panel={hass:{user:{id:'u'},states:{'calendar.a':{state:'off'},'calendar.b':{state:'unavailable'},'ai_task.a':{state:'unknown'},'sensor.x':{state:'on'}},config:{time_zone:'Europe/Berlin'}},accessEpoch:1,accessSession:'test-session',weekStart:'2026-11-30'};
 const ha=new HAPlatformAdapter(panel);
 assert.deepEqual(Object.keys(ha.entityStates('calendar')),['calendar.a','calendar.b']);assert.deepEqual(ha.entityStates('x.*'),{});
 const cap=platformCapabilities(ha);assert.equal(cap.calendar,true);assert.equal(cap.ai,true);assert.equal(cap.nativeShopping,false);assert.equal(cap.live,false);
 assert.deepEqual(platformCapabilities({send(){}}),{transport:true,live:false,calendar:false,ai:false,nativeShopping:false,areas:false,deviceLinks:false});
 assert.ok(Object.isFrozen(cap));const sent=[];const adapter={send:async msg=>{sent.push(msg);return {value:'test'}}};const client=new PlatformClient(panel,adapter);
 assert.deepEqual(await client.request('get'),{value:'test'});assert.deepEqual(sent[0],{type:'haushalt_planer/get',week:'2026-11-30',session:'test-session'});
 panel.demoActive=true;await assert.rejects(client.request('get'),/Demo is isolated/);assert.equal(sent.length,1);
 panel.demoActive=false;const pending=new PlatformClient(panel,{send:async()=>{panel.accessEpoch++;return {value:'old'}}});await assert.rejects(pending.request('get'),/Stale session/);
});
test('calendar agenda respects local day, exclusive all-day ends, continuation and midnight',()=>{
 const days=['2026-12-01','2026-12-02','2026-12-03','2026-12-04'];
 assert.equal(calendarLocalDate('2026-12-01T23:15:00Z','Europe/Berlin'),'2026-12-02');
 assert.deepEqual(eventAgendaDays({start:'2026-12-01',end:'2026-12-03'},days),days.slice(0,2));
 assert.deepEqual(eventAgendaDays({start:'2026-11-30',end:'2026-12-03'},['2026-12-02']),['2026-12-02']);
 assert.deepEqual(eventAgendaDays({start:'2026-12-01T22:30:00Z',end:'2026-12-01T23:00:00Z'},days,'Europe/Berlin'),['2026-12-01']);
 assert.deepEqual(eventAgendaDays({start:'invalid'},days),[]);
});
test('prioritized dashboard avoids duplicate shopping and overdue metrics and limits suggestions',()=>{
 const data={today:'2026-12-03',access:{restricted:false},people:[],rows:[],overdue:[{id:'a',date:'2026-12-01'}],preferences:{},maintenance:[{status:'overdue'}],pantry:[{quantity:1,minimum:2,expiry:'2026-12-04'}],today_meals:{items:[]},shopping:[{done:false}]};
 const items=prioritizedSuggestions(data,new Set(['week','maintenance','pantry','meals','shopping']));
 assert.equal(items.length,3);assert.deepEqual(items.map(x=>x.key),['maintenance','low','expiry']);assert.deepEqual(prioritizedSuggestions({...data,access:{restricted:true}},new Set(['pantry'])),[]);
});

test('live reconnect restores status without duplicate subscription and ignores offline events',async()=>{
 const listeners=new Map();let emit,subscriptions=0,loads=0;
 const conn={connected:true,addEventListener:(name,cb)=>listeners.set(name,cb),removeEventListener:(name)=>listeners.delete(name),subscribeMessage:async cb=>{emit=cb;subscriptions++;return ()=>{}}};
 const panel={hass:{user:{id:'u'}},accessEpoch:1,isConnected:true,data:{access:{restricted:false}},canAutoRefresh:()=>true,load:()=>{loads++}};
 const client=new PlatformClient(panel,{connection:()=>conn});
 try {
  client.start();await new Promise(r=>setImmediate(r));assert.equal(client.status,'live');
  conn.connected=false;listeners.get('disconnected')();assert.equal(client.status,'offline');
  emit({refresh:true});assert.equal(client.dirty,false);
  client.start();assert.equal(client.status,'offline');
  client.reconnect();assert.equal(client.status,'offline');
  conn.connected=true;listeners.get('ready')();assert.equal(client.status,'live');assert.equal(subscriptions,1);
  panel.activeDialog=true;client.flush();assert.equal(loads,0);assert.equal(client.dirty,true);
  panel.activeDialog=false;client.flush();assert.equal(loads,1);
 }finally{client.stop();}
});
test('late request failure cannot settle retry or purge data in a new permission epoch',async()=>{
 let reject,purges=0;
 const panel={hass:{user:{id:'old'}},accessEpoch:1,data:{access:{},revision:1},accessPurge:()=>{purges++},accessGateRefresh:async()=>{}};
 const client=new PlatformClient(panel,{send:()=>new Promise((_,r)=>reject=r)});
 const payload={action:'shopping_toggle',id:'s',done:true};
 const pending=client.request('change',payload);
 panel.accessEpoch++;panel.hass.user.id='new';client.pending.clear();
 const key=JSON.stringify(payload);const retry={at:Date.now(),request_id:'new',expected_revision:2};client.pending.set(key,retry);
 reject(Object.assign(Error('Expired old session'),{code:'session_required'}));
 await assert.rejects(pending,/Expired old session/);
 assert.equal(purges,0);assert.equal(client.pending.get(key),retry);client.stop();
});

import {observeCalendarConnection,calendarRefreshDue} from '../custom_components/haushalt_planer/static/calendar-ui.js';
test('calendar refresh is deferred offline, then due on reconnect without dropping cache',()=>{
 let online=true;const c={isOnline:()=>online,recoveryEpoch:0};
 const s={loaded:true,busy:false,expires:1000,events:[{summary:'Fixture'}]};
 assert.equal(observeCalendarConnection(s,c),true);assert.equal(calendarRefreshDue(s,100),false);
 online=false;assert.equal(observeCalendarConnection(s,c),false);assert.equal(calendarRefreshDue(s,2000),false);
 online=true;c.recoveryEpoch++;assert.equal(observeCalendarConnection(s,c),true);assert.equal(calendarRefreshDue(s,100),true);
 assert.equal(s.stale,true);assert.equal(s.events.length,1);
 s.busy=true;assert.equal(calendarRefreshDue(s,100),false);
 s.busy=false;s.expires=1000;observeCalendarConnection(s,c);assert.equal(calendarRefreshDue(s,100),false);
 c.recoveryEpoch++;observeCalendarConnection(s,c);assert.equal(calendarRefreshDue(s,100),true);
});
test('transport recovery epoch advances once after observed disconnection',()=>{
 const conn={connected:true};const p={hass:{user:{id:'u'}}};
 const c=new PlatformClient(p,{connection:()=>conn});
 conn.connected=false;c.setStatus('offline');assert.equal(c.isOnline(),false);assert.equal(c.recoveryEpoch,0);
 conn.connected=true;c.setStatus('polling');c.setStatus('live');assert.equal(c.isOnline(),true);assert.equal(c.recoveryEpoch,1);
});

test('known disconnected adapter sends neither reads nor mutations and creates no retry entry',async()=>{
 const p={hass:{user:{id:'u'}},accessEpoch:1,data:{access:{},revision:1}};
 let sent=0;const conn={connected:false};
 const c=new PlatformClient(p,{connection:()=>conn,send:async()=>{sent++;return {ok:true}}});
 for(const type of ['get','change','private','ai_draft','calendar_read']){
  await assert.rejects(c.request(type,{action:'shopping_toggle',id:'s'},'Offline'),e=>e.code==='offline');
 }
 assert.equal(sent,0);assert.equal(c.pending.size,0);assert.equal(c.status,'offline');
 conn.connected=true;assert.deepEqual(await c.request('get'),{ok:true});assert.equal(sent,1);c.stop();
});
test('wake lock reacquires after visibility returns during obsolete request',async()=>{
 const resolvers=[];let releases=0;
 const obsolete={released:false,release:async()=>{releases++},addEventListener(){}};
 const current={released:false,release:async()=>{},addEventListener(){}};
 const p={isConnected:true,hass:{user:{id:'u'}},data:{access:{restricted:false}},tab:'dashboard',getAttribute:()=> 'tablet',ownerDocument:{hidden:false,defaultView:{navigator:{wakeLock:{request:()=>new Promise(r=>resolvers.push(r))}}}}};
 const r={pref:{awake:true},generation:0,pending:false,sentinel:null};
 const pending=syncWake(p,r,true);p.ownerDocument.hidden=true;await syncWake(p,r,true);
 p.ownerDocument.hidden=false;await syncWake(p,r,true);resolvers[0](obsolete);await pending;
 assert.equal(releases,1);assert.equal(resolvers.length,2);resolvers[1](current);await new Promise(r=>setImmediate(r));
 assert.equal(r.sentinel,current);assert.equal(r.status,'active');
 p.ownerDocument.hidden=true;await syncWake(p,r,true);
});
test('calendar day projection handles DST and repeated timezone lookup',()=>{
 for(let i=0;i<20;i++){
  assert.equal(calendarLocalDate('2026-03-29T22:30:00Z','Europe/Berlin'),'2026-03-30');
  assert.equal(calendarLocalDate('2026-03-29T22:30:00Z','America/New_York'),'2026-03-29');
 }
 assert.equal(calendarLocalDate('2026-03-29T22:30:00Z','Invalid/Zone'),'');
});

import {negotiatePlatformProtocol} from '../custom_components/haushalt_planer/static/platform-client.js';
test('explicit protocol negotiation selects the highest common version and rejects unknown or malformed ranges',()=>{
 const status={version:'0.16.0',storage_schema:1,live:true,protocol:{min:1,max:2}};
 assert.deepEqual(negotiatePlatformProtocol(status),{protocol:1,serverVersion:'0.16.0',storageSchema:1,live:true});
 assert.equal(negotiatePlatformProtocol(status,{min:1,max:3}).protocol,2);
 assert.throws(()=>negotiatePlatformProtocol(status,{min:3,max:4}),e=>e.code==='protocol_incompatible');
 assert.throws(()=>negotiatePlatformProtocol({version:'0.15.9',storage_schema:1}),e=>e.code==='protocol_unknown');
 for(const protocol of [null,{min:2,max:1},{min:0,max:1},{min:1,max:'2'},{min:1,max:Infinity}]){
  assert.throws(()=>negotiatePlatformProtocol({...status,protocol}),e=>e.code==='invalid_server_status');
 }
 assert.ok(Object.isFrozen(negotiatePlatformProtocol(status)));
});
test('compatibility probe sends only an authorized platform status read',async()=>{
 const p={hass:{user:{id:'u'}},accessEpoch:1,accessSession:'synthetic-session'};
 const requests=[];
 const client=new PlatformClient(p,{send:async m=>{requests.push(m);return {version:'0.16.0',storage_schema:1,live:true,protocol:{min:1,max:1}}}});
 assert.equal((await client.negotiateProtocol()).protocol,1);
 assert.deepEqual(requests,[{type:'haushalt_planer/platform',session:'synthetic-session',payload:{action:'status'}}]);
 client.stop();
});

import {effectiveModules} from '../custom_components/haushalt_planer/static/platform-client.js';
import {ConnectSession} from '../custom_components/haushalt_planer/static/connect-session.js';
test('capability contract is conservative, explicit and allowlisted',()=>{
 const modules=effectiveModules({modules:{shopping:true,family:true,ai:true,calendar:'true',unknown:true}},{family:false});
 assert.equal(modules.shopping,true);assert.equal(modules.family,false);assert.equal(modules.ai,true);
 assert.equal(modules.calendar,false);assert.equal(modules.finance,false);assert.equal(modules.unknown,undefined);
 assert.ok(Object.isFrozen(modules));assert.throws(()=>effectiveModules({modules:[]}),e=>e.code==='invalid_capabilities');
});
test('Connect session requires authenticated handshake, never replays requests, and invalidates on auth loss',async()=>{
 let user='fixture-instance/user',online=true,deny=false;
 const calls=[];
 const session=new ConnectSession({identity:()=>user,online:()=>online,send:async(type,payload)=>{
  calls.push([type,payload]);
  if(type==='platform')return payload.action==='status'?{version:'0.16.0',storage_schema:1,live:true,protocol:{min:1,max:1}}:{modules:{shopping:true}};
  if(deny)throw Object.assign(Error('denied'),{code:'session_required'});return {ok:true};
 }});
 await assert.rejects(session.request('change',{}),e=>e.code==='session_unavailable');assert.equal(calls.length,0);
 await session.connect();assert.deepEqual(calls.map(x=>x[1].action),['status','capabilities']);
 await session.request('change',{action:'shopping_toggle'});online=false;
 await assert.rejects(session.request('change',{}),e=>e.code==='session_unavailable');
 online=true;await assert.rejects(session.request('change',{}),e=>e.code==='session_unavailable');
 await session.connect();deny=true;await assert.rejects(session.request('change',{}),e=>e.code==='session_required');
 assert.equal(session.ready,null);assert.equal(calls.filter(x=>x[0]==='change').length,2);
});
test('Connect discards late results after account change or disconnect',async()=>{
 let identity='a';let resolve;
 const session=new ConnectSession({identity:()=>identity,online:()=>true,send:async(type,payload)=>{
  if(type==='platform')return payload.action==='status'?{version:'0.16.0',storage_schema:1,protocol:{min:1,max:1}}:{modules:{tasks:true}};
  return new Promise(r=>resolve=r);
 }});
 await session.connect();const pending=session.request('get');identity='b';resolve({private:'fixture'});
 await assert.rejects(pending,e=>e.code==='stale_session');assert.equal(session.ready,null);
 await session.connect();const second=session.request('get');session.disconnect();resolve({private:'fixture'});
 await assert.rejects(second,e=>e.code==='stale_session');assert.equal(session.ready,null);
});

import {mealPreviewIds,ingredientSummary} from '../custom_components/haushalt_planer/static/experience-ui.js';
import {imageEntityStatus} from '../custom_components/haushalt_planer/static/ai-ui.js';
test('meal previews bounded and ingredients only accept known counts',()=>{assert.deepEqual(mealPreviewIds([{recipe_available:true,recipe_id:'r'},{recipe_available:true,recipe_id:'r'},{recipe_available:false,recipe_id:'hidden'}]),['r']);assert.equal(mealPreviewIds(Array.from({length:20},(_,i)=>({recipe_available:true,recipe_id:String(i)}))).length,16);assert.equal(ingredientSummary({missing:-1,manual:0,matched:1}),null);assert.deepEqual(ingredientSummary({missing:1,manual:2,matched:3}),{missing:1,manual:2,matched:3})});
test('image provider must advertise image feature',()=>{assert.equal(imageEntityStatus('ai_task.image',{state:'unknown',attributes:{supported_features:4}}),true);assert.equal(imageEntityStatus('ai_task.text',{state:'unknown',attributes:{supported_features:1}}),false);assert.equal(imageEntityStatus('ai_task.image',{state:'unavailable',attributes:{supported_features:4}}),false)});

import {composeMealRequest} from '../custom_components/haushalt_planer/static/ai-ui.js';
test('AI structured planning builds exact consent preview without optional blanks',()=>{assert.equal(composeMealRequest('  Pasta  ',{},'','de'),'Pasta');assert.equal(composeMealRequest('',{},'','en'),'');const s=composeMealRequest('',{count:3,minutes:25,budget:'30 EUR',stock:''},'Strictly exclude: peanuts','en');assert.match(s,/Meals: 3/);assert.match(s,/Maximum cooking time \(min\): 25/);assert.match(s,/Budget: 30 EUR/);assert.match(s,/Strictly exclude: peanuts/);assert.ok(!s.includes('Available ingredients'))});

test('same connection renewed session replaces subscription and ignores old events',async()=>{
 const events=[],cancellations=[];let loads=0;
 const conn={connected:true,subscribeMessage:async(cb,msg)=>{const i=events.length;events.push({cb,msg});return ()=>cancellations.push(i)}};
 const p={hass:{user:{id:'u'}},accessEpoch:1,accessSession:'old',isConnected:true,data:{access:{restricted:false}},canAutoRefresh:()=>true,load:()=>{loads++}};
 const client=new PlatformClient(p,{connection:()=>conn});
 try{
  client.start();await new Promise(r=>setImmediate(r));assert.equal(events.length,1);
  p.accessSession='renewed';events[0].cb({refresh:true});assert.equal(client.dirty,false);
  client.start();await new Promise(r=>setImmediate(r));assert.equal(events.length,2);
  assert.deepEqual(cancellations,[0]);assert.equal(events[1].msg.session,'renewed');
  events[0].cb({refresh:true});assert.equal(client.dirty,false);
  events[1].cb({refresh:true});assert.equal(client.dirty,true);client.flush();assert.equal(loads,1);
 }finally{client.stop()}
});
test('renewed session rejects late read and ignores old authorization failure',async()=>{
 let resolve,reject,purges=0;
 const p={hass:{user:{id:'u'}},accessEpoch:1,accessSession:'old',accessPurge:()=>{purges++},accessGateRefresh:async()=>{}};
 const client=new PlatformClient(p,{send:()=>new Promise((r,j)=>{resolve=r;reject=j})});
 const old=client.request('private',{action:'detail'});p.accessSession='renewed';resolve({name:'Old private view'});
 await assert.rejects(old,/Stale session/);
 const second=client.request('get');p.accessSession='newer';reject(Object.assign(Error('Expired'),{code:'session_required'}));
 await assert.rejects(second,/Expired/);assert.equal(purges,0);
});

test('mutation retry identifiers are isolated across session renewal and user changes',()=>{
 const p={hass:{user:{id:'u',is_admin:false}},accessEpoch:1,accessSession:'old',data:{access:{},revision:1}};
 const c=new PlatformClient(p);const payload={action:'shopping_toggle',id:'s',done:true};
 const a=c.mutation(payload);assert.match(a.payload.request_id,/^[0-9a-f]{32}$/);
 assert.equal(c.mutation(payload).payload.request_id,a.payload.request_id);
 p.accessSession='new';const b=c.mutation(payload);assert.notEqual(b.payload.request_id,a.payload.request_id);
 p.hass.user.id='other';const d=c.mutation(payload);assert.notEqual(d.payload.request_id,b.payload.request_id);
 p.hass.user.is_admin=true;const e=c.mutation(payload);assert.notEqual(e.payload.request_id,d.payload.request_id);
 c.stop();
});
test('late completion of a prior retry cannot delete a replacement retry',()=>{
 const p={hass:{user:{id:'u'}},accessEpoch:1,data:{access:{},revision:1}};
 const c=new PlatformClient(p);const payload={action:'shopping_toggle',id:'s',done:true};
 const a=c.mutation(payload);c.settle(a.key);const b=c.mutation(payload);
 c.settle(a.key,null,a.payload.request_id);assert.equal(c.pending.get(b.key).request_id,b.payload.request_id);
 c.settle(b.key,null,b.payload.request_id);assert.equal(c.pending.size,0);
});
test('late privileged response after settings lock is rejected',async()=>{
 let resolve;const p={hass:{user:{id:'u',is_admin:true}},accessEpoch:1,token:'unlocked'};
 const c=new PlatformClient(p,{send:()=>new Promise(r=>resolve=r)});
 const pending=c.request('get');p.token='';resolve({settings_unlocked:true,people:[{food:'private'}]});
 await assert.rejects(pending,/Stale session/);
});

test('calendar agenda and source views preserve exclusive end and keep sources separate',async()=>{
 const {calendarGroups}=await import('../custom_components/haushalt_planer/static/calendar-ui.js');
 const rows=[{calendar:'calendar.a',start:'2026-12-06',end:'2026-12-08',summary:'A'},{calendar:'calendar.b',start:'2026-12-07T10:00:00Z',end:'2026-12-07T11:00:00Z',summary:'B'}];
 const days=['2026-12-06','2026-12-07','2026-12-08'];
 assert.deepEqual(calendarGroups(rows,days,'Europe/Berlin','agenda').map(([key,v])=>[key,v.map(x=>x.row.summary)]),[['2026-12-06',['A']],['2026-12-07',['A','B']]]);
 assert.deepEqual(calendarGroups(rows,days,'Europe/Berlin','sources').map(([key,v])=>[key,v.length]),[['calendar.a',1],['calendar.b',1]]);
});

test('calendar timeline separates ongoing and upcoming timed appointments from all-day events',async()=>{
 const {calendarTimeline}=await import('../custom_components/haushalt_planer/static/calendar-ui.js');
 const rows=[{calendar:'calendar.a',start:'2026-12-06',end:'2026-12-07',summary:'Holiday'},{calendar:'calendar.a',start:'2026-12-06T08:30:00Z',end:'2026-12-06T10:00:00Z',summary:'Now'},{calendar:'calendar.a',start:'2026-12-06T12:00:00Z',end:'2026-12-06T13:00:00Z',summary:'Next'}];
 const result=calendarTimeline(rows,'2026-12-06','Europe/Berlin',Date.parse('2026-12-06T09:00:00Z'));
 assert.equal(result.ongoing.title,'Now');assert.equal(result.next.title,'Next');assert.equal(result.allDayCount,1);
});

test('special days require explicit source category and all-day event',async()=>{
 const {cleanCalendarKinds,specialCalendarDays}=await import('../custom_components/haushalt_planer/static/calendar-ui.js');
 const kinds=cleanCalendarKinds({'calendar.a':'holiday','calendar.b':'absence','calendar.secret':'birthday'},['calendar.a','calendar.b']);
 assert.deepEqual(kinds,{'calendar.a':'holiday','calendar.b':'absence'});
 const rows=[{calendar:'calendar.a',start:'2026-12-06',end:'2026-12-08',summary:'Holiday'},{calendar:'calendar.b',start:'2026-12-06T09:00:00Z',end:'2026-12-06T10:00:00Z',summary:'Timed'},{calendar:'calendar.secret',start:'2026-12-06',end:'2026-12-07',summary:'Hidden'}];
 const result=specialCalendarDays(rows,['2026-12-06','2026-12-07','2026-12-08'],'Europe/Berlin',kinds);
 assert.deepEqual([...result].map(([day,values])=>[day,values.map(x=>x.row.summary)]),[['2026-12-06',['Holiday']],['2026-12-07',['Holiday']]]);
});

test('wall view stores explicit safe preferences and projects counts only',async()=>{
 const {wallCounts}=await import('../custom_components/haushalt_planer/static/experience-ui.js');
 assert.equal(cleanDevice({wallDiscreet:true,wallWeather:'weather.home'}).wallWeather,'weather.home');
 assert.equal(cleanDevice({wallDiscreet:true,wallWeather:'person.secret'}).wallWeather,'');
 assert.deepEqual(wallCounts({today:'2026-12-06',rows:[{id:'a',date:'2026-12-06',name:'SECRET',done:false}],shopping:[{name:'PRIVATE',done:false}],today_meals:{items:[{title:'HIDDEN'}]}}),{tasks:1,shopping:1,meals:1});
});


test('native HA shopping copy imports only unique valid open names, without private descriptions',async()=>{
 const {nativeImportRows}=await import('../custom_components/haushalt_planer/static/experience-ui.js');
 const result=nativeImportRows([{name:' Milk ',done:false,note:'private'},{name:'milk',done:false},{name:'Bread',done:true},{name:'',done:false}], 'store');
 assert.deepEqual(result,{rows:[{name:'Milk',quantity:'',note:'',category:'other',list_id:'store'}],skipped:2});
});


import {householdWeekOutlook,stockReview} from '../custom_components/haushalt_planer/static/experience-ui.js';
test('smart week: current week only, deduplicated, personal projection and known minutes',()=>{
 const data={access:{role:'admin',others:true},today:'2026-12-05',week:'2026-11-30',self_person:'a',people:[{id:'a'},{id:'b'}],rows:[
  {id:'1',date:'2026-12-05',person:'a',minutes:20},{id:'1',date:'2026-12-05',person:'a',minutes:25},
  {id:'2',date:'2026-12-05',person:'b',minutes:90},{id:'3',date:'2026-12-06',person:'a',minutes:10,done:true},
  {id:'4',date:'2026-12-06',person:'a'},{id:'5',date:'2026-12-06',person:'a',minutes:60,skipped:true},
  {id:'6',date:'2026-12-07',person:'a',minutes:100},{id:'7',date:'2026-12-04',person:'a',minutes:100},
  {id:'8',date:'2026-02-30',person:'a',minutes:100}],next_rows:[{id:'9',date:'2026-12-07',person:'a',minutes:100}]};
 const before=JSON.stringify(data);
 assert.deepEqual(householdWeekOutlook(data),{personal:true,days:[{date:'2026-12-05',open:1,minutes:25,unassigned:0,unknown:0},{date:'2026-12-06',open:1,minutes:0,unassigned:0,unknown:1}]});
 assert.equal(householdWeekOutlook({...data,access:{restricted:true}}),null);
 assert.equal(householdWeekOutlook({...data,self_person:'',access:{role:'member',others:false}}),null);
 assert.equal(householdWeekOutlook({...data,self_person:'missing'}),null);
 assert.equal(householdWeekOutlook({...data,today:'2026-12-07'}),null);
 assert.equal(JSON.stringify(data),before);
});
test('restocking review uses reorder threshold, target and open name matches without claiming coverage',()=>{
 const data={access:{role:'admin'},preferences:{},pantry:[
  {id:'a',name:'Rice',quantity:100,minimum:200,target:500,unit:'g'},
  {id:'b',name:'Milk',quantity:0.1,minimum:0.3,target:1,unit:'l'},
  {id:'c',name:'Tea',quantity:2,minimum:2,target:5,unit:'pack'},
  {id:'d',name:'Flour',quantity:NaN,minimum:2,unit:'kg'},
  {id:'e',name:'Salt',quantity:0,minimum:1,target:0,unit:'pack'}],
  shopping:[{name:'  RICE ',quantity:'1 g',done:false},{name:'Milk',quantity:'1 l',done:true}]};
 const before=JSON.stringify(data);
 assert.deepEqual(stockReview(data).map(x=>[x.name,x.shortfall,x.onList]),[['Milk',0.9,false],['Salt',1,false],['Rice',400,true]]);
 // Expired milk is no milk: the list says "below minimum", so the review has to agree.
 assert.deepEqual(stockReview({...data,pantry:[{id:'m',name:'Milk',quantity:1000,stock_quantity:0,minimum:500,unit:'g'},{id:'r',name:'Rice',quantity:100,stock_quantity:900,minimum:500,unit:'g'}]}).map(x=>[x.name,x.stock,x.shortfall]),[['Milk',0,500]]);
 assert.deepEqual(stockReview({...data,access:{restricted:true}}),[]);
 assert.deepEqual(stockReview({...data,preferences:{shopping_enabled:false}}),[]);
 assert.deepEqual(stockReview({...data,shopping:undefined}),[]);
 assert.equal(JSON.stringify(data),before);
});


import {grocerySearch,groceryCatalogSize,loadGroceries} from '../custom_components/haushalt_planer/static/experience-ui.js';
test('local grocery vocabulary has broad coverage, bilingual aliases and bounded suggestions',async()=>{
 // The basic words are there at once, the extended catalogue follows after the start.
 assert.deepEqual(grocerySearch('milch','de')[0],{name:'Milch',category:'dairy',saved:false});assert.ok(groceryCatalogSize()>800);await loadGroceries();
 assert.equal(groceryCatalogSize(),5000);
 assert.deepEqual(grocerySearch('möhren')[0],{name:'Karotten',category:'produce',saved:false});
 assert.deepEqual(grocerySearch('moehren')[0],{name:'Karotten',category:'produce',saved:false});
 assert.deepEqual(grocerySearch('carrots','en')[0],{name:'Carrots',category:'produce',saved:false});
 assert.deepEqual(grocerySearch('milch','de')[0],{name:'Milch',category:'dairy',saved:false});
 assert.deepEqual(grocerySearch('spuelmittel')[0],{name:'Spülmittel',category:'household',saved:false});
 assert.deepEqual(grocerySearch('frozen peas','en')[0],{name:'Frozen peas',category:'frozen',saved:false});
 assert.equal(grocerySearch('tofu')[0].category,'dairy');
 assert.equal(grocerySearch('hundeleckerlis')[0].category,'pets');
 assert.equal(grocerySearch('basmatireis')[0].category,'pantry');
 assert.deepEqual(grocerySearch('x'),[]);
 assert.deepEqual(grocerySearch('nonexistent fixture xyz'),[]);
 assert.ok(grocerySearch('mil','de',[],2).length<=2);
 const saved=[{name:'Milch',category:'drinks',favorite:true},{name:'Milch Spezial',category:'dairy'},{name:'Milch',category:'unknown'}];
 assert.deepEqual(grocerySearch('milch','de',saved)[0],{name:'Milch',category:'drinks',saved:true});
 assert.equal(grocerySearch('milch','de',saved).filter(x=>x.name==='Milch').length,1);
});


test('local grocery search reuses only completed entries passed from the selected list',()=>{
 const rows=[{name:'Milch Spezial',category:'drinks',done:true},{name:'Milch',category:'drinks',done:true},{name:'Milch offen',category:'dairy',done:false}];
 assert.deepEqual(grocerySearch('milch','de',[],8,rows)[0],{name:'Milch',category:'drinks',saved:false,history:true});
 assert.equal(grocerySearch('milch','de',[],8,rows).some(x=>x.name==='Milch offen'),false);
 assert.deepEqual(grocerySearch('milch','de',[{name:'Milch',category:'dairy'}],8,rows)[0],{name:'Milch',category:'dairy',saved:true});
});


import {groceryDefaultAmount,parseShoppingAmount,shoppingAmountText} from '../custom_components/haushalt_planer/static/experience-ui.js';
import {OFF_GROCERY_CATALOG} from '../custom_components/haushalt_planer/static/grocery-catalog-off.js';
test('expanded open grocery vocabulary has 4181 bilingual entries with recognized categories and quantity presets',()=>{
 assert.equal(OFF_GROCERY_CATALOG.length,4181);
 assert.equal(new Set(OFF_GROCERY_CATALOG.map(x=>x[1].toLowerCase())).size,4181);
 for(const row of OFF_GROCERY_CATALOG){assert.ok(row[1]&&row[2]);assert.ok(groceryDefaultAmount(row[1],row[0]));}
 assert.ok(grocerySearch('abalone','en').some(x=>x.external&&x.category==='meat'));
});
test('shopping amount defaults and legacy free text are locale aware',()=>{
 assert.deepEqual(groceryDefaultAmount('Milch','dairy'),{unit:'l',value:1});
 assert.deepEqual(groceryDefaultAmount('Eggs','dairy'),{unit:'piece',value:6});
 assert.deepEqual(groceryDefaultAmount('Karotten','produce'),{unit:'kg',value:1});
 assert.deepEqual(groceryDefaultAmount('Sahne','dairy'),{unit:'ml',value:200});
 assert.deepEqual(groceryDefaultAmount('Spaghetti','pantry'),{unit:'g',value:500});
 assert.deepEqual(groceryDefaultAmount('Basilikum','produce'),{unit:'bunch',value:1});
 assert.equal(groceryDefaultAmount('Unique custom item','other'),null);
 assert.deepEqual(parseShoppingAmount('1,5 Liter'),{unit:'l',value:1.5});
 assert.deepEqual(parseShoppingAmount('500 g'),{unit:'g',value:500});
 assert.deepEqual(parseShoppingAmount('2 Stk.'),{unit:'piece',value:2});
 assert.deepEqual(parseShoppingAmount('2 packs'),{unit:'pack',value:2});
 assert.equal(parseShoppingAmount('2 x 500 g'),null);
 assert.equal(parseShoppingAmount('3 special packs'),null);
 assert.equal(shoppingAmountText(1.5,'l','de'),'1,5 l');
 assert.equal(shoppingAmountText(1.5,'l','en'),'1.5 l');
 assert.equal(shoppingAmountText(0,'g','de'),'');
 assert.deepEqual(grocerySearch('milch','de',[{name:'Milch',category:'dairy',quantity:'2 x 500 ml'}])[0],{name:'Milch',category:'dairy',saved:true,quantity:'2 x 500 ml'});
});


import {childDashboardSummary} from '../custom_components/haushalt_planer/static/experience-ui.js';
test('child presentation requires an opted-in child projection, counts actual own tasks and tolerates empty data',()=>{
 const data={today:'2026-12-06',access:{role:'child',restricted:true,person_id:'p',child_dashboard:'adventure'},tasks:[
 {id:'one',date:'2026-12-06',done:true},{id:'one',date:'2026-12-06',done:true},
 {id:'two',date:'2026-12-06',done:false},{id:'other-day',date:'2026-12-07',done:false}],personal_week:{done:3,total:7,secret:'not copied'},private:{secret:'not copied'}};
 const original=JSON.stringify(data);
 assert.deepEqual(childDashboardSummary(data),{mode:'adventure',total:2,done:1,open:1,weekly:{done:3,total:7},linked:true});
 for(const mode of ['explorer','teen'])assert.equal(childDashboardSummary({...data,access:{...data.access,child_dashboard:mode}}).mode,mode);
 for(const role of ['guest','kiosk','display','member','admin'])assert.equal(childDashboardSummary({...data,access:{...data.access,role}}),null);
 for(const mode of ['classic','unknown',null])assert.equal(childDashboardSummary({...data,access:{...data.access,child_dashboard:mode}}),null);
 assert.equal(childDashboardSummary({...data,access:{...data.access,restricted:false}}),null);
 assert.deepEqual(childDashboardSummary({...data,tasks:[],personal_week:{total:1,done:2},access:{...data.access,person_id:''}}),{mode:'adventure',total:0,done:0,open:0,weekly:null,linked:false});
 assert.equal(JSON.stringify(data),original);
});


import {walletCents} from '../custom_components/haushalt_planer/static/experience-ui.js';
test('wallet amount parsing is exact integer cents with German and English decimal separators',()=>{
 for(const [text,expected] of [['1,25',125],['1.25',125],['0,01',1],['0',0],['12',1200],[' 2,5 ',250],['1000000',100000000]])assert.equal(walletCents(text),expected);
 for(const text of ['','-1','1,234','1.234,56','1e3','1 €','Infinity','1000000,01'])assert.equal(walletCents(text),null);
});

import {calendarConflicts} from '../custom_components/haushalt_planer/static/calendar-ui.js';
test('calendar conflict intervals ignore adjacent, all-day and mirrored events',()=>{const a={calendar:'calendar.a',summary:'A',start:'2026-12-07T10:00:00Z',end:'2026-12-07T11:00:00Z'},b={calendar:'calendar.b',summary:'B',start:'2026-12-07T10:30:00Z',end:'2026-12-07T11:00:00Z'},c={calendar:'calendar.a',summary:'C',start:a.end,end:'2026-12-07T12:00:00Z'};const rows=[a,b,c,{...a,calendar:'calendar.copy'},{calendar:'calendar.holiday',summary:'Holiday',start:'2026-12-07',end:'2026-12-08'}];assert.deepEqual(calendarConflicts(rows,['2026-12-07']).map(x=>[x.first.summary,x.second.summary]),[['A','B']]);assert.equal(calendarConflicts(rows,['2026-12-08']).length,0)});

import {dailyBriefCounts} from '../custom_components/haushalt_planer/static/ai-ui.js';
test('AI daily counts omit all titles, names, private records and other member tasks',()=>{const d={access:{role:'member',others:false},self_person:'p',people:[{id:'p',name:'SECRET'}],today:'2026-12-07',rows:[{id:'a',person:'p',date:'2026-12-07',minutes:15,name:'SECRET'},{id:'b',person:'x',date:'2026-12-07',minutes:50}],shopping:[{name:'SECRET',done:false}],private:{name:'SECRET'}};assert.deepEqual(dailyBriefCounts(d),{open_tasks:1,overdue_tasks:0,completed_tasks:0,known_task_minutes:15,open_shopping:1});assert.equal(dailyBriefCounts({...d,self_person:''}),null);assert.equal(dailyBriefCounts({...d,access:{restricted:true}}),null);assert.doesNotMatch(JSON.stringify(dailyBriefCounts(d)),/SECRET/)});
test('unassigned tasks are flagged only when household view is authorized',()=>{const d={access:{role:'admin',others:true},today:'2026-12-07',week:'2026-12-07',rows:[{id:'a',date:'2026-12-08',minutes:20,person:''}],people:[]};assert.deepEqual(householdSuggestions(d,new Set(['week'])),[{key:'unassigned',target:'week',count:1}]);assert.deepEqual(householdSuggestions({...d,access:{role:'member',others:false}},new Set(['week'])),[])});

import {regionalOptions,regionalDays} from '../custom_components/haushalt_planer/static/calendar-ui.js';
import {insightRecommendations} from '../custom_components/haushalt_planer/static/experience-ui.js';
test('regional calendar selection is opt-in and inclusive provider dates are projected as exclusive app intervals',()=>{assert.deepEqual(regionalOptions({region:'DE-NW',school:true,public:false}),{region:'DE-NW',school:true,public:false});assert.deepEqual(regionalOptions({region:'https://example.com',school:true}),{region:'',school:false,public:false});const row={kind:'break',summary:'Fixture',start:'2026-12-23',end:'2027-01-07'};const map=regionalDays([row,row],['2027-01-06','2027-01-07']);assert.equal(map.size,1);assert.equal(map.get('2027-01-06').length,1)});
test('insight guidance distinguishes missing actual records, expiry risk and optional meal planning',()=>{assert.deepEqual(insightRecommendations({months:[{done:2,recorded:1}],people:[{id:'',open:1}]},{pantry:{expiry_risk:2},meals:{elapsed_days:3,planned_days:1}}),['record_time','assign','expiry','meal_plan']);assert.deepEqual(insightRecommendations(null,{}),[])});

import {familyWeekGroups} from '../custom_components/haushalt_planer/static/experience-ui.js';
test('shared family week groups explicitly shared occasions and trips without private records',()=>{const rows=[{date:'2026-12-08',title:'Trip',kind:'trip'},{date:'2026-12-07',title:'Birthday',kind:'birthday'},{date:'2026-12-07',title:'PRIVATE',kind:'lesson'}];const groups=familyWeekGroups(rows);assert.deepEqual(groups.map(([day,items])=>[day,items.map(x=>x.title)]),[['2026-12-07',['Birthday']],['2026-12-08',['Trip']]])});

import {schoolBreakStatus} from '../custom_components/haushalt_planer/static/experience-ui.js';
test('school breaks cancel only explicit lessons and only within confirmed rolling coverage',()=>{
 const opted={kind:'lesson',school_break_pause:true},period={start:'2026-12-22',end:'2026-12-29',rows:[{kind:'break',start:'2026-12-23',end:'2026-12-28'},{kind:'holiday',start:'2026-12-22',end:'2026-12-23'}]};
 assert.equal(schoolBreakStatus(opted,'2026-12-23',period),'paused');
 assert.equal(schoolBreakStatus({kind:'lesson',manually_cancelled:true},'2026-12-23',null),'cancelled');
 assert.equal(schoolBreakStatus({...opted,manually_cancelled:true},'2026-12-23',period),'cancelled');
 assert.equal(schoolBreakStatus(opted,'2026-12-27',period),'paused');
 assert.equal(schoolBreakStatus(opted,'2026-12-28',period),'scheduled');
 assert.equal(schoolBreakStatus(opted,'2026-12-22',period),'scheduled');
 assert.equal(schoolBreakStatus(opted,'2026-12-29',period),'unknown');
 assert.equal(schoolBreakStatus(opted,'2026-12-23',null),'unknown');
 assert.equal(schoolBreakStatus({kind:'lesson'},'2026-12-23',period),'not_applicable');
 assert.equal(schoolBreakStatus({kind:'holiday_care',school_break_pause:true},'2026-12-23',period),'not_applicable');
});

 test('navigation icon registry covers all routes with distinct semantic outlines',()=>{const keys=['dashboard','my-tasks','week','search','shopping','pantry','meals','recipes','catalog','family','people-view','finance','rewards','maintenance','inventory','notifications','projects','challenges','stats','edit-ai','edit-general'];const paths=keys.map(navIconPath);assert.equal(new Set(paths).size,keys.length);assert.ok(paths.every(path=>path!==NAV_ICON_PATHS.fallback));assert.equal(navIconPath('tasks'),navIconPath('catalog'));assert.equal(navIconPath('calendar'),navIconPath('week'));assert.equal(navIconPath('people'),navIconPath('people-view'));assert.equal(navIconPath('settings'),navIconPath('edit-general'));assert.equal(navIconPath('constructor'),NAV_ICON_PATHS.fallback);assert.match(navIconMarkup('edit-ai'),/stroke-width="1.8"/);assert.match(navIconMarkup('edit-ai'),/aria-hidden="true"/)});

test('Today card preferences are allowlisted, only explicit false hides a card and the evening preview is opt-in',async()=>{
 const {cleanTodayCards}=await import('../custom_components/haushalt_planer/static/experience-ui.js');
 assert.deepEqual(cleanTodayCards({shopping:false,meals:0,family:null,quick:'false',hints:false,tasks:false}),{evening:false,shopping:false,meals:true,family:true,hints:false});
 assert.deepEqual(cleanTodayCards(null),{evening:false,shopping:true,meals:true,family:true,hints:true});
 // Older versions stored tomorrow:true along with every other choice. That was never a decision.
 assert.equal(cleanTodayCards({tomorrow:true}).evening,false);assert.equal(cleanTodayCards({evening:'yes'}).evening,false);assert.equal(cleanTodayCards({evening:true}).evening,true);
});
test('Today agenda limits display to three relevant entries without hiding total count',async()=>{
 const {calendarTimeline}=await import('../custom_components/haushalt_planer/static/calendar-ui.js');
 const rows=[{calendar:'calendar.a',start:'2026-12-06',end:'2026-12-07',summary:'Holiday'},{calendar:'calendar.a',start:'2026-12-06T08:30:00Z',end:'2026-12-06T10:00:00Z',summary:'Now'},{calendar:'calendar.a',start:'2026-12-06T12:00:00Z',end:'2026-12-06T13:00:00Z',summary:'Next'},{calendar:'calendar.a',start:'2026-12-06T06:00:00Z',end:'2026-12-06T07:00:00Z',summary:'Past'}];
 const result=calendarTimeline(rows,'2026-12-06','Europe/Berlin',Date.parse('2026-12-06T09:00:00Z'));
 assert.equal(result.count,4);assert.deepEqual(result.entries.map(x=>[x.title,x.status]),[['Now','ongoing'],['Next','upcoming'],['Holiday','all-day']]);
});

test('ISO date presentation preserves invalid dates and does not change original value',async()=>{
 const {displayDate,displayDates,displayMonth,formatDuration,setDateLanguage}=await import('../custom_components/haushalt_planer/static/design-system.js');
 setDateLanguage('de');
 assert.equal(displayDate('2031-06-12'),'12. Juni 2031');
 assert.equal(displayDate('2032-02-29'),'29. Feb. 2032');
 assert.equal(displayDate('2031-02-29'),'2031-02-29');
 const thisYear=new Date().getFullYear()+'-12-10';
 assert.equal(displayDate(thisYear),new Intl.DateTimeFormat('de-DE',{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(thisYear+'T12:00:00Z')));
 const original='Abholtermin: 2031-12-10';
 assert.equal(displayDates(original),'Abholtermin: 10. Dez. 2031');
 assert.equal(original,'Abholtermin: 2031-12-10');
 assert.equal(displayDates('Mittwoch · 2031-12-10'),'10. Dez. 2031');
 assert.equal(displayDates('Monat 2031-12 und Version 0.69.0'),'Monat Dez. 2031 und Version 0.69.0');
 assert.equal(displayMonth('2031-13'),'2031-13');
 assert.deepEqual([formatDuration(25),formatDuration(90),formatDuration(120)],['25 Min.','1 Std. 30 Min.','2 Std.']);
 setDateLanguage('en');
 assert.equal(displayDate('2031-06-12'),'12 Jun 2031');
 assert.equal(formatDuration(90),'1 h 30 min');
 setDateLanguage('de');
});
test('0.47.21 write actions send backend action names, not hyphenated UI action names (#141)',()=>{for(const name of ['panel_de.js','panel_en.js']){const source=readFileSync(new URL('../custom_components/haushalt_planer/static/'+name,import.meta.url),'utf8');assert.doesNotMatch(source,/[A-Za-z]Write\(a[,)]/);assert.match(source,/this\.mealWrite\('meal_delete',\{id:k\}\)/);assert.match(source,/this\.recipeWrite\('recipe_delete',\{id:k\}\)/);assert.match(source,/this\.maintenanceWrite\('maintenance_archive',\{id:x\.id,version/)}});
test('0.47.21 external meal calendar entries suppress the empty-meal hint on Today (#142)',()=>{const data={today:'2026-12-09',week:'2026-12-07',preferences:{},rows:[],today_meals:{items:[],total:0}},allowed=new Set(['meals']);assert.deepEqual(householdSuggestions(data,allowed).map(x=>x.key),['meal']);assert.deepEqual(householdSuggestions(data,allowed,1),[]);assert.deepEqual(householdSuggestions(data,allowed,0).map(x=>x.key),['meal'])});

test('offline shopping changes are queued in memory and sent once with request ids',async()=>{
 const sent=[];let online=false;
 const panel={isConnected:true,demoActive:false,accessEpoch:1,accessSession:'',token:'',hass:{user:{id:'u',is_admin:false}},data:{revision:3,access:{role:'member'},shopping:[{id:'milk',name:'Milk',done:false}]},loads:0,async load(){this.loads++}};
 const adapter={send:async msg=>{sent.push(msg);return {}},connection:()=>({connected:online})};
 const client=new PlatformClient(panel,adapter);
 const a=await client.request('change',{action:'shopping_add',name:'Bread',quantity:'',category:'other',note:''});
 assert.equal(a.shopping.at(-1).pending,true);panel.data=a;
 const b=await client.request('change',{action:'shopping_toggle',id:'milk',done:true});
 assert.equal(b.shopping[0].done,true);panel.data=b;
 const temp=b.shopping.at(-1).id;const c=await client.request('change',{action:'shopping_toggle',id:'milk',done:true});panel.data=c;
 assert.equal(client.pendingCount(),2);
 await assert.rejects(client.request('change',{action:'recipe_add',title:'x'}),/Offline/);
 const d=await client.request('change',{action:'shopping_toggle',id:temp,done:true});panel.data=d;
 assert.equal(client.pendingCount(),1);assert.equal(d.shopping.some(x=>x.id===temp),false);
 assert.equal(sent.length,0);
 online=true;await client.drain();
 assert.equal(sent.length,1);assert.equal(sent[0].payload.action,'shopping_toggle');assert.match(sent[0].payload.request_id,/^[0-9a-f]{32}$/);assert.equal(sent[0].payload.expected_revision,undefined);
 assert.equal(client.pendingCount(),0);assert.equal(panel.loads,1);
});

test('offline queue keeps original list and reports rejected conflicts without losing other writes',async()=>{
 const sent=[];let online=false;
 const panel={isConnected:true,demoActive:false,accessEpoch:1,accessSession:'',token:'',hass:{user:{id:'guest',is_admin:false}},data:{revision:3,access:{role:'guest',guest_list_id:'shared'},shopping:[{id:'milk',name:'Milk',quantity:'1 l',done:false}]},loads:0,async load(){this.loads++}};
 const client=new PlatformClient(panel,{connection:()=>({connected:online}),send:async msg=>{sent.push(msg);if(msg.payload.action==='shopping_toggle')throw Object.assign(Error('Changed'),{code:'conflict'});return {}}});
 panel.data=await client.request('change',{action:'shopping_toggle',id:'milk',done:true});
 panel.data=await client.request('change',{action:'shopping_add',name:'Bread'});
 assert.equal(panel.data.shopping.at(-1).list_id,'shared');
 online=true;await client.drain();
 assert.equal(sent[0].payload.offline_base.quantity,'1 l');
 assert.equal(sent[1].payload.list_id,'shared');
 assert.equal(client.rejectedCount(),1);assert.equal(client.pendingCount(),0);
 panel.accessEpoch++;assert.equal(client.rejectedCount(),0);
});

test('automation recipes are previews with trigger, effect and undo, quoting user text',()=>{
 const t=(de,en)=>en;
 const nfc=automationRecipe('nfc','tag.door','Bins: "out"',t);
 assert.match(nfc.yaml,/action: haushalt_planer\.complete_task/);assert.match(nfc.yaml,/task: "Bins: \\"out\\""/);assert.match(nfc.yaml,/tag_id: "tag\.door"/);
 assert.ok(nfc.trigger&&nfc.effect&&nfc.undo);
 assert.match(automationRecipe('washer','sensor.washer_power','Hang laundry',t).yaml,/below: 5/);
 assert.match(automationRecipe('vacuum','','Vacuum',t).yaml,/entity_id: vacuum\.saugroboter/);
 assert.match(automationRecipe('button','event.kitchen','',t).yaml,/haushalt_planer\.add_shopping_item[\s\S]*name: "Milk"/);
 const notification=automationRecipe('progress_notification','notify.mobile_app_phone','private task',t);
 assert.match(notification.yaml,/event_type: alltagshub_household_milestone/);assert.match(notification.yaml,/action: notify\.mobile_app_phone/);assert.match(notification.yaml,/after: "07:00:00"/);assert.doesNotMatch(notification.yaml,/private task|person_id/);
 const scene=automationRecipe('progress_scene','scene.celebration','',t);assert.match(scene.yaml,/action: scene\.turn_on[\s\S]*entity_id: scene\.celebration/);
 assert.doesNotMatch(automationRecipe('progress_notification','notify.bad\ninjected','',t).yaml,/injected/);
});

import {studioTransferItems,studioTransferExport,studioTransferImport,studioPreset} from '../custom_components/haushalt_planer/static/experience-ui.js';
test('dashboard layout transfer excludes personal and household data',()=>{
 const raw=[{id:'tasks',size:'xl',settings:{person:'private-person',limit:5,range:'week'},data:['private-task']},{id:'tasks',key:'tasks-2',size:'s'},{id:'shopping',size:'s',name:'private-name'}];
 const encoded=studioTransferExport(raw);
 assert.doesNotMatch(encoded,/private|person|data":|name":/);
 assert.deepEqual(studioTransferImport(encoded),[{id:'tasks',size:'xl',settings:{range:'week',limit:5}},{id:'tasks',key:'tasks-2',size:'s'},{id:'shopping',size:'s'}]);
 assert.deepEqual(studioTransferImport(encoded,new Set(['tasks'])).map(x=>x.key||x.id),['tasks','tasks-2']);
 assert.deepEqual(studioTransferItems([],new Set()),[]);
 assert.deepEqual(studioPreset('kitchen',new Set(['tasks'])),[{id:'tasks',size:'m'}]);
 assert.deepEqual(studioTransferImport(JSON.stringify({format:'alltagshub-dashboard-layout',version:1,widgets:[{id:'calendar',size:'l'}]})),[{id:'calendar',size:'l'}]);
});
test('dashboard layout transfer rejects duplicates, invalid sizes, versions, unknown widgets and oversized payloads',()=>{
 const wrap=widgets=>JSON.stringify({format:'alltagshub-dashboard-layout',version:2,widgets});
 for(const value of ['invalid',' '.repeat(16385),'{}',JSON.stringify({format:'alltagshub-dashboard-layout',version:3,widgets:[]}),wrap([null]),wrap([{id:'unknown',size:'m'}]),wrap([{id:'tasks',size:'huge'}]),wrap([{id:'tasks',size:'s'},{id:'tasks',size:'l'}]),wrap([{id:'calendar',key:'calendar-2',size:'m'}]),wrap([{id:'tasks',key:'shopping-2',size:'m'}]),wrap(Array.from({length:25},(_,i)=>({id:'tasks',key:'tasks-'+(i+2),size:'s'})))])assert.throws(()=>studioTransferImport(value));
});
test('dashboard studio adapts layouts per device and filters task rows',async()=>{
 const {studioAdapt,studioTaskRows}=await import('../custom_components/haushalt_planer/static/dashboard-studio.js');
 assert.deepEqual(studioAdapt([{id:'tasks',size:'xl'},{id:'shopping',size:'s'}],'mobile'),[{id:'tasks',size:'l'},{id:'shopping',size:'s'}]);
 assert.deepEqual(studioAdapt([{id:'shopping',size:'s'}],'kiosk'),[{id:'shopping',size:'m'}]);
 const data={today:'2026-11-29',rows:[{id:'a',person:'p',date:'2026-11-29',done:false,name:'A'},{id:'b',person:'q',date:'2026-11-30',done:false,name:'B'},{id:'c',person:'p',date:'2026-11-29',done:true,name:'C'}],overdue:[{id:'d',person:'p',date:'2026-11-27',done:false,name:'D'}]};
 assert.deepEqual(studioTaskRows(data,{person:'p'}).map(x=>x.id),['d','a','c']);
 assert.deepEqual(studioTaskRows(data,{range:'week'}).map(x=>x.id),['d','a','b','c']);
 assert.deepEqual(studioTaskRows(data,{overdueOnly:true}).map(x=>x.id),['d']);
});

 test('calendar filters are a temporary projection of allowed sources with accent-insensitive search',async()=>{
 const {filterCalendarEvents}=await import('../custom_components/haushalt_planer/static/calendar-ui.js');
 const rows=[{calendar:'calendar.home',summary:'Ärztlicher Termin'},{calendar:'calendar.work',summary:'Team Termin'},{calendar:'calendar.private',summary:'Private Termin'}],allowed=['calendar.home','calendar.work'];
 assert.deepEqual(filterCalendarEvents(rows,{query:'arztlicher'},allowed),[rows[0]]);
 assert.deepEqual(filterCalendarEvents(rows,{source:'calendar.work',query:'termin'},allowed),[rows[1]]);
 assert.deepEqual(filterCalendarEvents(rows,{source:'calendar.private'},allowed),rows.slice(0,2));
 assert.deepEqual(filterCalendarEvents(rows,{query:'missing'},allowed),[]);
 assert.equal(rows.length,3);
 });

test('R5 task feedback distinguishes creation, removal, completion and reopening',()=>{assert.equal(taskMutationNotice({action:'configure'},{focused:true,deleted:true}),'Task deleted.');assert.equal(taskMutationNotice({action:'toggle',done:false}),'Task reopened.');assert.equal(taskMutationNotice({action:'toggle',done:true}),'Task completed.');assert.equal(taskMutationNotice({action:'configure'},{}),'');});


test('kitchen 081 explicit imperial conversion preserves source and matches stock',()=>{
 const panel={recipePortionBase:()=>2,recipeServings:2,recipeChecked:[],data:{pantry:[{name:'Flour',unit:'g',quantity:500}]}};
 const r={title:'Bread',ingredient_rows:[{name:'Flour',quantity:'1',unit:'lb'},{name:'Milk',quantity:'2',unit:'US fl oz'},{name:'Oil',quantity:'1',unit:'cup'}]};
 const markup=kitchenStudio.structuredIngredientMarkup(panel,r,(a,b)=>b,'en');
 assert.match(markup,/1 lb Flour/);assert.match(markup,/453\.5924 g/);assert.match(markup,/59\.1471 ml/);
 const missing=kitchenStudio.structuredShopping(panel,r);assert.deepEqual(missing.map(x=>x.name),['Milk','Oil']);assert.equal(missing[1].quantity,'1 cup');assert.equal(r.ingredient_rows[0].unit,'lb');
});


test('FAQ accent-insensitive search, topics, permission filter and language fallback',()=>{
 const groups=new Set(['kitchen','finance']);const allowed=new Set(['recipes']);
 const query={groups,allowed,language:'de'};
 assert.ok(findFaq({...query,query:'portionszahl'}).some(x=>x.question.includes('Portionszahl')));
 assert.ok(findFaq({...query,query:'kuche'}).length>0);
 assert.equal(findFaq({...query,group:'finance'}).length,0);
 assert.equal(findFaq({...query,query:'zzzzz'}).length,0);
 assert.ok(findFaq({...query,language:'fr',query:'servings'}).some(x=>x.question.includes('servings')));
});


test('kitchen statistics escape labels and use only current shopping rows',()=>{
 const html=kitchenStudio.shoppingStatisticsMarkup([{category:'dairy',done:false,recipe_sources:[{title:'Soup'}]},{category:'dairy',done:true},{custom_category:'<script>',done:false}],[['dairy','Dairy']],(a,b)=>b);
 assert.match(html,/1 open · 1 in cart/);assert.match(html,/&lt;script&gt;/);assert.match(html,/<strong>1<\/strong> items linked to recipes/);assert.doesNotMatch(html,/<script>/);
});

test('meal month uses Monday weeks, handles leap years and bounds requests',()=>{
 assert.deepEqual(kitchenStudio.mealMonthWeeks('2026-12','2026-12-17'),['2026-11-30','2026-12-07','2026-12-14','2026-12-21','2026-12-28']);
 assert.equal(kitchenStudio.shiftMealMonth('2026-12',1),'2027-01');
 assert.equal(kitchenStudio.shiftMealMonth('2024-03',-1),'2024-02');
 assert.equal(kitchenStudio.mealMonthWeeks('2024-02','2024-02-29').length,5);
 assert.deepEqual(kitchenStudio.mealMonthWeeks('2029-01','2026-12-17'),[]);
});

test('cooking voice accepts only bounded explicit step and timer commands',async()=>{const {cookingVoiceCommand}=await import('../custom_components/haushalt_planer/static/experience-ui.js');assert.deepEqual(cookingVoiceCommand('Weiter!'),{action:'next'});assert.deepEqual(cookingVoiceCommand('Timer 7 Minuten'),{action:'start',minutes:7});assert.deepEqual(cookingVoiceCommand('start timer for 12 minutes'),{action:'start',minutes:12});assert.deepEqual(cookingVoiceCommand('Timer stoppen'),{action:'reset'});assert.equal(cookingVoiceCommand('timer 99 minutes'),null);assert.equal(cookingVoiceCommand('delete recipe'),null)});

test('video metadata extraction is inert and bounded',()=>{
 const raw=JSON.stringify({'@graph':[{'@type':'VideoObject',name:'Soup',description:'Ingredients: tomato',transcript:'Instructions: cook'}]});
 assert.equal(kitchenStudio.videoRecipeText(raw),'Soup\n\nIngredients: tomato\n\nInstructions: cook');
 assert.equal(kitchenStudio.videoRecipeText('<script>alert(1)</script>'),'');
});
test('HA recipe display escapes entity labels and never renders unconfigured actions',()=>{
 const panel={hass:{states:{'sensor.oven':{state:'180',attributes:{unit_of_measurement:'°C'}},'script.kitchen':{state:'off'}}},data:{}};
 const html=kitchenStudio.recipeHAView(panel,{ha_device_links:[{entity_id:'sensor.oven',label:'<Oven>'}],ha_recipe_actions:[{entity_id:'script.kitchen',label:'Start'}]},(a,b)=>b);
 assert.match(html,/&lt;Oven&gt;/);assert.match(html,/180 °C/);assert.match(html,/recipe-ha-run/);assert.doesNotMatch(html,/<Oven>/);
});

test('step-linked timer suggestions only accept explicit durations',async()=>{const {stepTimerSuggestions}=await import('../custom_components/haushalt_planer/static/experience-ui.js');assert.deepEqual(stepTimerSuggestions('Bei 180 °C 15 Minuten backen.'),[15]);assert.deepEqual(stepTimerSuggestions('10–15 Minuten ruhen lassen.'),[]);assert.deepEqual(stepTimerSuggestions('1 Stunde 30 Minuten garen.'),[90]);assert.deepEqual(stepTimerSuggestions('Rest 2.5 minutes'),[]);assert.deepEqual(stepTimerSuggestions('Cook for 5 minutes, rest 10 minutes'),[5,10]);assert.deepEqual(stepTimerSuggestions('500 Minuten'),[])});
test('nutrition provenance and declared allergens are shown without a safety claim',()=>{const t=(de,en)=>en;const html=kitchenStudio.recipeDetailMetadata({allergens:{contains:['milk'],may_contain:['peanuts'],source:'Label'},nutrition_values:{fat_g:'4'},nutrition_source:{kind:'estimate',reference:'Manual'},household_comment:'Less salt'},t,2,3);assert.match(html,/Milk/);assert.match(html,/Peanuts/);assert.match(html,/Not independently verified/);assert.match(html,/Estimate/);assert.match(html,/Less salt/);assert.match(html,/may be incomplete/)});

test('receipt review separates totals, quantities, discounts and payment',async()=>{
 const {parseReceipt,schemaRecipe}=await import('../custom_components/haushalt_planer/static/household-tools.js');
 const draft=parseReceipt('2 x Joghurt 2,40 A\n0,5 kg Äpfel 1,20 B\nRabatt -0,20\nSumme 3,40\nVisa 3,40');
 assert.deepEqual(draft.lines,[{name:'Joghurt',quantity:2,unit:'piece',cents:240},{name:'Äpfel',quantity:.5,unit:'kg',cents:120}]);
 assert.equal(draft.total,340);assert.equal(draft.adjustment,-20);
 const ocr=parseReceipt('2 xX Yogurt 2.40 A\nRice 3.50 B\nTOTAL 5.90\nCARD 5.90');
 assert.equal(ocr.lines[0].quantity,2);assert.equal(ocr.lines[0].name,'Yogurt');
 assert.equal(ocr.lines.length,2);assert.equal(ocr.total,590);
 const recipe=schemaRecipe({title:'Rice',ingredients:'Rice\nWater',instructions:'Wash\nCook',totalTime:'15 min',link:'javascript:bad'});
 assert.equal(recipe['@type'],'Recipe');assert.equal(recipe.totalTime,'PT15M');
 assert.equal(recipe.url,undefined);assert.equal(recipe.recipeInstructions[1].text,'Cook');
});

test('receipts of common shops: amounts below the item, deposits, subtotals and article numbers',async()=>{
 const {parseReceipt}=await import('../custom_components/haushalt_planer/static/household-tools.js');
 const first=parseReceipt('MARKT\nBIO BANANEN              1,79 B\n0,898 kg x   1,99 EUR/kg\nVOLLMILCH 3,5%           2,38 B\n2 Stk x    1,19\nPFAND 0,25 EURO          0,25 A *\nLEERGUT                -1,50 A *\nSUMME            EUR     2,92\nGeg. Mastercard EUR     2,92\nA= 19,0% -0,25   -0,05 -0,30');
 assert.deepEqual(first.lines,[{name:'BIO BANANEN',quantity:.898,unit:'kg',cents:179},{name:'VOLLMILCH 3,5%',quantity:2,unit:'piece',cents:238},{name:'PFAND 0,25 EURO',quantity:1,unit:'piece',cents:25}]);
 assert.equal(first.adjustment,-150);assert.equal(first.total,292);
 const second=parseReceipt('800123 Tomaten    1,99 A\n800456 Haferdrink       285 0A\n3 x 0,95\nWasser 0,49 x 6   2,94 A\nZwischensumme          7,78\nSumme                 7,78\nKartenzahlung EUR 7,78');
 assert.deepEqual(second.lines,[{name:'Tomaten',quantity:1,unit:'piece',cents:199,code:'800123'},{name:'Haferdrink',quantity:3,unit:'piece',cents:285,code:'800456'},{name:'Wasser',quantity:6,unit:'piece',cents:294}]);
 // A lost comma is only repaired when the sum of the receipt proves it.
 assert.equal(parseReceipt('Tomaten 1,99 A\nHaferdrink 285\nSumme 9,99').lines.length,1);
 // A quantity in front of its item, and one that fits nothing.
 assert.deepEqual(parseReceipt('2 x 1,45\nSeife 2,90\n7 x 3,33\nReis 1,00').lines,[{name:'Seife',quantity:2,unit:'piece',cents:290},{name:'Reis',quantity:1,unit:'piece',cents:100}]);
 assert.deepEqual(parseReceipt('').lines,[]);
});
test('a cancelled item leaves the receipt together with its cancellation',async()=>{
 const {parseReceipt,receiptQuality}=await import('../custom_components/haushalt_planer/static/household-tools.js');
 const names=x=>x.lines.map(l=>[l.name,l.quantity,l.cents,l.code]);
 // The shape of a discounter receipt: article numbers, a weighed item that is cancelled at once, the sum only with the payment.
 const text='MUSTERMARKT\n400111 Bio-Reis Flakes 0,85 A\n400222 Müllbeutel 50 L 0,75 B\n400111 Bio-Reis Flakes 0,85 A\n400333 Birnen lose 1,20 A\n0,928 kg x 1,29 EUR/kg\nSofortstorno\n400333 Birnen lose -1,20 A\n400444 Birnen regional 1,56 A\n0,922 kg x 1,69 EUR/kg\nK-U-N-D-E-N-B-E-L-E-G\nBetrag 4,01 EUR\n00 GEN.NR: 99 4,01';
 const x=parseReceipt(text);assert.deepEqual(names(x),[['Bio-Reis Flakes',2,170,'400111'],['Müllbeutel 50 L',1,75,'400222'],['Birnen regional',.922,156,'400444']]);
 assert.deepEqual([x.total,x.adjustment,receiptQuality(text)],[401,0,1]);
 // The minus got lost: after the word, and without it when only the sum proves it.
 assert.deepEqual(names(parseReceipt('Seife 2,00\nTee 1,50\nStorno\nTee 1,50\nSumme 2,00')),[['Seife',1,200,undefined]]);
 assert.deepEqual(names(parseReceipt('Seife 2,00\nTee 1,50\nTee 1,50\nSumme 2,00')),[['Seife',1,200,undefined]]);
 assert.deepEqual(names(parseReceipt('Seife 2,00\nTee 1,50\nTee 1,50\nSumme 5,00')),[['Seife',1,200,undefined],['Tee',2,300,undefined]]);
 // The word in the same line, one of several pieces, and a cancellation behind the price.
 assert.deepEqual(names(parseReceipt('Tee 1,50\nStorno Tee 1,50-\nSeife 2,00\nSumme 2,00')),[['Seife',1,200,undefined]]);
 assert.deepEqual(names(parseReceipt('Tee 4,50\n3 x 1,50\nTee -1,50\nSumme 3,00')),[['Tee',2,300,undefined]]);
 // A discount is no cancellation, and a cancellation without its item stays visible as a deduction.
 const discount=parseReceipt('Tee 1,50\nRabatt Tee -0,30\nSumme 1,20');assert.deepEqual([discount.lines.length,discount.adjustment],[1,-30]);
 const lonely=parseReceipt('Tee 1,50\nSeife 2,00\nStorno\nKaffee -3,00\nSumme 0,50');assert.deepEqual([lonely.lines.length,lonely.adjustment],[2,-300]);
});
// What a reader really made of a photo: two prices with a wrong first digit and a day that does not exist.
const MISREAD='MUSTERMARKT\nBeispielweg 1\n400111 Bio-Reis Flakes          0,85 A\n400222 Spülmittel 50            9,75 B\n400111 Bio-Reis Flakes          9,85 A\n400555 Glasreiniger             1,99 B\n400333 Birnen lose              1,20 A\n09,928 kg x 1,29 EUR/kg\nSofortstorno\n400333 Birnen lose          -1,20 A\n400444 Birnen regional          1,56 A\n0,922 kg x 1,69 EUR/kg\nBezahlung Karte\nBetrag                        6,00 EUR\n95.12.2026   12:39\n';
test('a receipt with misread prices is not balanced, the doubtful ones are named',async()=>{
 const {parseReceipt,receiptSuspects,receiptFarOff}=await import('../custom_components/haushalt_planer/static/household-tools.js');
 const x=parseReceipt(MISREAD),sum=x.lines.reduce((n,l)=>n+l.cents,x.adjustment);assert.deepEqual([x.total,x.adjustment,sum],[600,0,2400]);
 assert.deepEqual(x.lines.map(l=>[l.name,l.cents]),[['Bio-Reis Flakes',85],['Spülmittel 50',975],['Bio-Reis Flakes',985],['Glasreiniger',199],['Birnen regional',156]]);
 assert.ok(receiptFarOff(600-sum,600));const doubts=receiptSuspects(x.lines,x.adjustment,x.total);assert.deepEqual(doubts,[{i:1,fits:75},{i:2,fits:85}]);
 const right=x.lines.map((l,i)=>({...l,cents:doubts.find(d=>d.i===i)?.fits||l.cents}));assert.equal(right.reduce((n,l)=>n+l.cents,0),600);assert.deepEqual(receiptSuspects(right,0,600),[]);
 // More than one way to explain it: the rows are named, a price is not.
 assert.deepEqual(receiptSuspects([{cents:911},{cents:911},{cents:100}],0,322).map(d=>d.fits),[0,0]);
 // Whole cents all the way, also where fractions of a euro would not add up.
 assert.equal(parseReceipt('Reis 0,10\nSalz 0,20\nSUMME 0,30').lines.reduce((n,l)=>n+l.cents,0),30);
});
test('small slips of the reader in the name of an item are repaired',async()=>{
 const {parseReceipt}=await import('../custom_components/haushalt_planer/static/household-tools.js');
 const name=line=>parseReceipt('400111 Reis 1,00\n400222 Salz 1,00\n'+line).lines.at(-1);
 assert.equal(name('400333 Laugenbreze! 0,39 A').name,'Laugenbrezel');assert.deepEqual([name('400333 Kraftspüler 450m1 1,29').quantity,name('400333 Kraftspüler 450m1 1,29').unit],[450,'ml']);
 assert.equal(name('9/488 Laugenbrezel 0,39 A').name,'Laugenbrezel');assert.equal(name('400333 Müullbeutel 0,75').name,'Müllbeutel');
 // Without article numbers on the receipt, a number in front belongs to the name.
 assert.equal(parseReceipt('100 Servietten 1,00\nSalz 1,00').lines[0].name,'100 Servietten');
});
test('the paper is found in the photo, pulled straight and freed from shadows',async()=>{
 const {findPaper,straighten,evenPaper}=await import('../custom_components/haushalt_planer/static/photo-text.js');
 const w=400,h=300,rgba=new Uint8ClampedArray(w*h*4).fill(255),angle=.25,cos=Math.cos(angle),sin=Math.sin(angle);
 const inside=(x,y)=>{const u=(x-210)*cos+(y-150)*sin,v=-(x-210)*sin+(y-150)*cos;return Math.abs(u)<35&&Math.abs(v)<110};
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4,on=inside(x,y);rgba[i]=on?225:70;rgba[i+1]=on?224:52;rgba[i+2]=on?220:40}
 const paper=findPaper(rgba,w,h);assert.ok(paper);assert.ok(Math.abs(paper.wide-70)<4,String(paper.wide));assert.ok(Math.abs(paper.length-220)<14,String(paper.length));
 const wanted=[[-35,-110],[35,-110],[35,110],[-35,110]].map(([u,v])=>[210+u*cos-v*sin,150+u*sin+v*cos]);
 paper.corners.forEach(([x,y],i)=>assert.ok(Math.hypot(x-wanted[i][0],y-wanted[i][1])<14,i+': '+x+','+y));
 // An evenly light or dark picture has no sheet in it.
 for(const value of [240,40])assert.equal(findPaper(new Uint8ClampedArray(w*h*4).fill(value),w,h),null);
 const grey=new Float32Array(w*h);for(let i=0;i<grey.length;i++)grey[i]=rgba[i*4];
 const flat=straighten(grey,w,h,paper.corners,140,440);assert.ok(flat[220*140+70]>220);assert.ok(flat.reduce((n,v)=>n+(v>200),0)/flat.length>.93);
 // Print stays dark on a sheet that lies half in the shadow, and both halves become white.
 const W=280,H=120,sheet=new Float32Array(W*H);for(let y=0;y<H;y++)for(let x=0;x<W;x++)sheet[y*W+x]=(x<W/2?230:120)*(y%20===5&&x%4<2?.4:1);
 const even=evenPaper(sheet,W,H);for(const x of [40,240]){assert.ok(even[15*W+x]>240);assert.ok(even[25*W+x]<60)}
});
test('a changed price is measured in one shop and between two days',async()=>{
 const {priceChange,priceChanges}=await import('../custom_components/haushalt_planer/static/shopping-stats.js');
 const item=(name,...cents)=>({name,prices:[{store:'Markt',points:cents.map((c,i)=>({date:'2026-0'+(i+1)+'-01',cents:c}))}]});
 assert.deepEqual(priceChange(item('Reis',200,210,250)),{store:'Markt',from:200,to:250,percent:25});assert.equal(priceChange(item('Reis',200)),null);assert.equal(priceChange({name:'x'}),null);
 assert.deepEqual(priceChanges([item('A',100,100),item('B',100,90),item('C',100,150)]).map(x=>[x.item.name,x.percent]),[['C',50],['B',-10]]);
});
test('a receipt that does not add up is worth a second look',async()=>{
 const {receiptQuality:q}=await import('../custom_components/haushalt_planer/static/household-tools.js');
 assert.equal(q('Milch 2,38 B\nBrot 2,49 B\nLEERGUT -0,50\nSumme 4,37'),1);
 assert.ok(q('Milch 2,38 B\nSumme 4,87')<1);assert.ok(q('Milch 2,38 B')<q('Milch 2,38 B\nSumme 4,87'));assert.equal(q('nichts'),0);
});
test('photos for reading keep small print but fit into the memory of a phone',async()=>{
 const {readingSize}=await import('../custom_components/haushalt_planer/static/photo-text.js');
 assert.deepEqual(readingSize(1000,2000),[1000,2000]);
 const [w,h]=readingSize(4000,12000);assert.ok(w*h<=6_010_000&&w>1400);assert.ok(Math.abs(h/w-3)<.01);
});

import {productCode,packSize,evenLine} from '../custom_components/haushalt_planer/static/product-scan.js';
test('a product number needs the right last digit, a pack size a clear amount',()=>{
 assert.equal(productCode('2 000000 000015'),'2000000000015');for(const wrong of ['2000000000016','123','','abc','20000000000151'])assert.equal(productCode(wrong),'');
 for(const [text,amount,unit] of [['500 g',500,'g'],['1,5 l',1.5,'l'],['6 x 1,5 L',9,'l'],['4 × 125g e',500,'g'],['75 cl',750,'ml'],['2 dl',200,'ml'],['10 Stück',10,'piece'],['3',3,'piece'],['1 kg.',1,'kg']])assert.deepEqual(packSize(text),{amount,unit},text);
 for(const text of ['','500 g (abgetropft 250 g)','ca. 3 Portionen','0 g','2 Liter Kanister'])assert.equal(packSize(text),null,text);
});
test('a barcode is read in uneven light',()=>{
 const L=['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'],R=x=>[...x].map(b=>b==='1'?'0':'1').join(''),code='2000000000015';
 const bits='0'.repeat(12)+'101'+[...code.slice(1,7)].map((n,i)=>'LLGGLG'[i]==='L'?L[n]:[...R(L[n])].reverse().join('')).join('')+'01010'+[...code.slice(7)].map(n=>R(L[n])).join('')+'101'+'0'.repeat(12);
 // Paper goes from bright to dark, the darkest paper is darker than half of the brightest.
 const line=Uint8Array.from({length:bits.length*6},(_,x)=>{const light=250-190*x/(bits.length*6);return bits[Math.floor(x/6)]==='1'?light*.35:light});
 assert.equal(readEanLine(evenLine(line)),code);
});
import {readEanLine} from '../custom_components/haushalt_planer/static/household-tools.js';
import {mendAmounts} from '../custom_components/haushalt_planer/static/photo-text.js';
import {parseFuelReceipt} from '../custom_components/haushalt_planer/static/vehicles-ui.js';
test('EAN scan accepts both directions and checks the final digit',()=>{
 const line=last=>[...('000000000101'+'0001101'+'0100111'+'0101111'+'0111101'+'0001001'+'0110011'+'01010'+'1000010'.repeat(3)+'1110100'+'1000010'+last+'101000000000')].flatMap(b=>Array(3).fill(b==='1'?0:255));
 const pixels=line('1100110');
 assert.equal(readEanLine(pixels),'4006381333931');
 assert.equal(readEanLine(pixels.reverse()),'4006381333931');
 assert.equal(readEanLine(line('1110010')),'');
});
test('a fuel receipt over 100 keeps its first digit',()=>{
 for(const total of ['1 00,42','100 ,42','1O0,42','I00,42','00,42','0,42'])assert.equal(parseFuelReceipt('60,49 L\n1,660 EUR/L\nSumme EUR '+total).price,'100,42',total);
 assert.deepEqual(parseFuelReceipt('60,49 L 1,660 EUR/L\nSumme 42,10 EUR'),{quantity:'60,49',price:'42,10',unsure:true});
 assert.equal(parseFuelReceipt('Summe 00,42 EUR').unsure,true);
 assert.equal(parseFuelReceipt('Kunde 1 05.12.2026\nSumme 50,00 EUR').date,'2026-12-05');
 assert.equal(mendAmounts('Milch 2 x 0,99 1,98 A\nTeil 7 0,50'),'Milch 2 x 0,99 1,98 A\nTeil 7 0,50');
});
test('fuel receipt separates total from unit price and ignores invalid dates',()=>{
 assert.deepEqual(parseFuelReceipt('Aral\n21.12.26\n32,48 L x 1,599 EUR/L\nSumme EUR 51,94\nKM-Stand: 45678'),{station:'Aral',date:'2026-12-21',quantity:'32,48',price:'51,94',odometer:'45678'});
 assert.deepEqual(parseFuelReceipt('31.02.2026\n1,59 EUR/L'),{});
});

import {receiptMatch} from '../custom_components/haushalt_planer/static/household-tools.js';
test('receipt suggestions need a tap and remembered names stay store-specific',()=>{
 const milk={id:'a',name:'Milch'},name='JA H-MILCH 1,5%',aliases=[['m',name,'a']];
 assert.equal(receiptMatch(name,'m',[milk],aliases).known,milk);
 assert.deepEqual(receiptMatch(name,'n',[milk],aliases),{suggestion:milk});
});

test('writing and ticking work the same way in the German and the English file',()=>{
 const line=(name,start)=>readFileSync(new URL('../custom_components/haushalt_planer/static/'+name,import.meta.url),'utf8').split('\n').find(x=>x.startsWith(start)).replace(/tr\('(?:[^'\\]|\\.)*','(?:[^'\\]|\\.)*'\)/g,'TEXT');
 for(const start of [' taskTick(',' async mutate(',' offerUndone('])assert.equal(line('panel_en.js',start),line('panel_de.js',start),start);
 // The names of the tasks there before are only known while something is being saved, not for a tick.
 assert.doesNotMatch(line('panel_en.js',' taskTick('),/known/);assert.equal(line('panel_en.js',' async mutate(').split('newTaskNotice(').length,3);
});
test('payments of a trip stand with the tasks only for whom the server names, never on a display',()=>{
 const pay=(id,due,more={})=>({id,kind:'rest',name:'',cents:100,due,paid:'',method:'',...more}),trip=(id,pays,yours=true)=>({id,title:id,people:['a'],yours,pays});
 const p={data:{today:'2027-01-10',self_person:'a',preferences:{trips_enabled:true},trips:{rows:[trip('x',[pay('late','2027-01-02'),pay('now','2027-01-10'),pay('soon','2027-01-11'),pay('done','2027-01-01',{paid:'2027-01-01'}),pay('open','')]),trip('y',[pay('others','2027-01-03')],false)]}}},ids=(...who)=>tripDue.tripDues(p,...who).map(x=>x.id);
 assert.deepEqual([ids(),ids(''),ids('b')],[['late','now'],['late','now'],[]]);p.getAttribute=()=>'kiosk';assert.deepEqual(ids(),[]);delete p.getAttribute;p.data.preferences.trips_enabled=false;assert.deepEqual(ids(),[]);delete p.data.trips;p.data.preferences.trips_enabled=true;assert.deepEqual(ids(),[]);
});

test('Two people save settings at the same time: what does not touch each other goes together',()=>{
  const base={people:[{id:'a',name:'Alex',calendars:[]},{id:'b',name:'Sam'}],tasks:[{id:'1',name:'Bins'},{id:'2',name:'Plants'}],rooms:[],preferences:{theme:'sage',week:1},meal_calendar:''},copy=()=>structuredClone(base);
  const mine=copy(),theirs=copy();mine.preferences.theme='sea';mine.tasks.shift();theirs.people[0].calendars=['calendar.family'];theirs.tasks.push({id:'3',name:'Windows'});
  const both={people:[{id:'a',name:'Alex',calendars:['calendar.family']},{id:'b',name:'Sam'}],tasks:[{id:'2',name:'Plants'},{id:'3',name:'Windows'}],rooms:[],preferences:{theme:'sea',week:1},meal_calendar:''};
  // The result is the same, whoever saves first.
  assert.deepEqual(mergeSettings(base,mine,theirs),both);assert.deepEqual(mergeSettings(base,theirs,mine),both);
  // The same field, or a task that one person removed and the other one changed: this is never decided alone.
  theirs.preferences.theme='rose';assert.equal(mergeSettings(base,mine,theirs),null);
  theirs.preferences.theme='sage';theirs.tasks[0].name='Bins and paper';assert.equal(mergeSettings(base,mine,theirs),null);
  // My order stays when only I changed it.
  const order=copy();order.tasks.reverse();const later=copy();later.tasks.push({id:'3',name:'Windows'});assert.deepEqual(mergeSettings(base,order,later).tasks.map(x=>x.id),['2','1','3']);
});
