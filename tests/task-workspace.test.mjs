import test from 'node:test';
import assert from 'node:assert/strict';
import {quickTaskDate,quickTaskValues,filterProjects,projectPreviewTasks,projectDeadline,projectDeadlineCounts,sortProjectTasks,projectVisibleCount,installTaskWorkspace} from '../custom_components/haushalt_planer/static/task-workspace.js';
const data={today:'2026-12-14',people:[{id:'p',name:'Alex'}],self_person:'p',tasks:[],access:{actions:['task_add']},projects:[]};
test('quick task uses a one-time date, linked person and bounded project',()=>{
 assert.deepEqual(quickTaskValues(data,' Kitchen '),{planned:true,mode:'once',due_date:data.today,minutes:15,days:[],count:1,fixed:'p',project:'Kitchen'});
 assert.equal(quickTaskValues({...data,self_person:'missing'}).fixed,'');
 assert.equal(quickTaskValues(data,'x'.repeat(101)).project.length,100);
 assert.throws(()=>quickTaskValues({}));
});
test('project filters include unfinished unscheduled tasks and search task names',()=>{
 const groups=[{name:'Kitchen',total:2,done:0,open:0,unscheduled:2,tasks:[{name:'Clean oven'}]},{name:'Garden',total:1,done:1,open:0,unscheduled:0,tasks:[]}];
 assert.deepEqual(filterProjects(groups,'OVEN','open'),[groups[0]]);
 assert.deepEqual(filterProjects(groups,'','unscheduled'),[groups[0]]);
 assert.deepEqual(filterProjects(groups,'','done'),[groups[1]]);
 assert.deepEqual(filterProjects(groups,'missing'),[]);
 assert.equal(filterProjects([{name:'<script>',total:0,done:0}],'','done').length,0);
});
test('project search reveals matches beyond the first five tasks',()=>{
 const group={name:'Kitchen',tasks:Array.from({length:20},(_,i)=>({name:'Task '+i,done:i===19,scheduled:i===19}))};
 assert.deepEqual(projectPreviewTasks(group,'task 18').map(x=>x.name),['Task 18']);
 assert.equal(projectPreviewTasks(group,'Kitchen','open').length,19);
 assert.equal(projectPreviewTasks(group,'','done')[0].name,'Task 19');
 assert.equal(projectPreviewTasks(group,'','unscheduled').length,19);
});
class Panel{
 constructor(){this._hass={user:{id:'u',is_admin:true}};this.data=structuredClone(data);this.tab='dashboard';this.accessEpoch=1;this.shadowRoot={querySelector(){return null}}}
 get hass(){return this._hass}
 canAddTask(){return this.data.access.actions.includes('task_add')}
 hasActiveEditor(){return !!this.taskFocusId}
 editorNotice(){this.blocked=true}
 async openTaskEditor(){if(this.data.protected&&!this.data.settings_unlocked){this.tab='locked';return}this.startTaskEditor('',this.tab);this.render()}
 startTaskEditor(id='',returnTab){this.taskFocusReturn=returnTab;this.taskFocusId=id||'new';this.draft={tasks:[{id:this.taskFocusId,name:'',planned:false}]};this.tab='my-tasks'}
 closeTaskEditor(){this.taskFocusId=null;this.draft=null;this.tab='dashboard'}
 render(){}
 taskRoomsField(){return '<fieldset class="task-room-field"></fieldset>'}
 singleTaskView(){return 'full editor'}
 interval(){return '<div class="task-repeat"></div>'}
 myTasksView(){return ''}
 catalog(){return '<p></p>'}
 click(){}
 input(){}
 quickOptions(){return [['task','Task']]}
 quickCreate(){}
 field(task){return '<input data-field="name" value="'+task.name+'">'}
}
installTaskWorkspace(Panel,'en');
test('quick editor expands without losing content or planning',async()=>{
 const p=new Panel();await p.openQuickTask('Kitchen');p.draft.tasks[0].name='Clean oven';
 assert.match(p.taskEditorBaseline,/"mode":"once"/);assert.match(p.taskEditorBaseline,/"name":""/);
 assert.match(p.singleTaskView(),/quick-task-editor/);assert.equal(p.draft.tasks[0].due_date,data.today);
 const button={dataset:{action:'quick-task-details'}};await p.click({composedPath:()=>[button]});
 assert.match(p.singleTaskView(),/data-action="quick-task-back".*full editor$/);assert.equal(p.draft.tasks[0].name,'Clean oven');assert.equal(p.draft.tasks[0].project,'Kitchen');
});
test('locked settings retain quick task intent and project until unlock',async()=>{
 const p=new Panel();p.data.protected=true;await p.openQuickTask('Garden');assert.equal(p.tab,'locked');
 p.data.settings_unlocked=true;p.startTaskEditor('','dashboard');assert.equal(p.draft.tasks[0].project,'Garden');assert.equal(p.draft.tasks[0].mode,'once');
});
test('active editors, restricted users and changed accounts cannot inherit quick task intent',async()=>{
 const p=new Panel();p.taskFocusId='existing';await p.openQuickTask();assert.ok(p.blocked);assert.equal(p.draft,undefined);
 const restricted=new Panel();restricted.data.access.restricted=true;await restricted.openQuickTask();assert.equal(restricted.draft,undefined);
 const changed=new Panel();changed.data.protected=true;await changed.openQuickTask('Private project');changed._hass.user.id='other';changed.data.settings_unlocked=true;changed.startTaskEditor('','dashboard');assert.equal(changed.draft.tasks[0].project,undefined);
});
test('member quick tasks and full project drafts reuse existing creation rights',async()=>{
 const p=new Panel();p._hass.user.is_admin=false;await p.openQuickTask();assert.equal(p.draft.tasks[0].fixed,'p');
 const denied=new Panel();denied._hass.user.is_admin=false;denied.data.access.actions=[];await denied.openQuickTask();assert.equal(denied.draft,undefined);
 const full=new Panel();await full.openQuickTask('Kitchen',false);assert.equal(full.draft.tasks[0].project,'Kitchen');assert.equal(full.draft.tasks[0].planned,false);assert.equal(full.singleTaskView(),'full editor');
});

test('project search intersects task status, handles accents and mixed project/task terms',()=>{
 const g={name:'Küche',total:3,done:1,unscheduled:1,tasks:[{name:'Öfen putzen',done:true,scheduled:true},{name:'Spüle reinigen',done:false,scheduled:false},{name:'Straße kehren',done:false,scheduled:true}]};
 assert.deepEqual(filterProjects([g],'ofen','open'),[]);
 assert.deepEqual(filterProjects([g],'spule','unscheduled'),[g]);
 assert.deepEqual(filterProjects([g],'kuche strasse','open'),[g]);
 assert.equal(projectPreviewTasks(g,'kuche strasse','open')[0].name,'Straße kehren');
 assert.deepEqual(filterProjects([g],'strasse','unscheduled'),[]);
 assert.deepEqual(filterProjects([g],'kuche','done'),[]);
});
test('project previews grow by five and never exceed available tasks',()=>{
 assert.equal(projectVisibleCount(undefined,99),5);
 assert.equal(projectVisibleCount(10,99),10);
 assert.equal(projectVisibleCount(10,7),7);
 assert.equal(projectVisibleCount(-1,3),3);
 assert.equal(projectVisibleCount(10,0),0);
});

test('project task sorting is stable, non-mutating and keeps completed tasks last for urgency',()=>{
 const rows=[{name:'Task 10',priority:'high'},{name:'Task 2',priority:'low',due_date:'2027-01-02'},{name:'Done',priority:'high',due_date:'2026-01-01',done:true},{name:'Task 1',priority:'high',due_date:'2027-01-02'}];
 const names=sort=>sortProjectTasks(rows,sort,'en').map(t=>t.name);
 assert.deepEqual(names('due'),['Task 1','Task 2','Task 10','Done']);
 assert.deepEqual(names('priority'),['Task 1','Task 10','Task 2','Done']);
 assert.deepEqual(names('name'),['Done','Task 1','Task 2','Task 10']);
 assert.deepEqual(names('invalid'),rows.map(t=>t.name));
 assert.deepEqual(rows.map(t=>t.name),['Task 10','Task 2','Done','Task 1']);
});

test('project deadlines use household date and exclude completed or unscheduled tasks',()=>{
 const today='2026-12-14',g={name:'Kitchen',total:6,done:1,unscheduled:2,tasks:[{name:'Late',scheduled:true,due_date:'2026-12-13'},{name:'Now',scheduled:true,due_date:today},{name:'Next',scheduled:true,due_date:'2026-12-15'},{name:'Done',scheduled:true,done:true,due_date:'2026-12-12'},{name:'Unscheduled',scheduled:false,due_date:'2026-12-12'},{name:'No date',scheduled:true}]};
 assert.deepEqual(projectDeadlineCounts(g,today),{overdue:1,today:1});
 assert.equal(projectDeadline(g.tasks[2],today),'upcoming');
 assert.deepEqual(projectPreviewTasks(g,'','overdue',today).map(t=>t.name),['Late']);
 assert.deepEqual(projectPreviewTasks(g,'','today',today).map(t=>t.name),['Now']);
 assert.deepEqual(filterProjects([g],'Kitchen','today',today),[g]);
 assert.deepEqual(filterProjects([g],'Late','today',today),[]);
 assert.deepEqual(filterProjects([g],'','overdue',''),[]);
 assert.deepEqual(projectDeadlineCounts(g,'2026-12-15'),{overdue:2,today:1});
});

test('quick dates follow the household date across month, year and leap-day boundaries',()=>{
 assert.equal(quickTaskDate('2026-12-31','tomorrow'),'2027-01-01');
 assert.equal(quickTaskDate('2028-02-28','tomorrow'),'2028-02-29');
 assert.equal(quickTaskDate('2028-02-29','tomorrow'),'2028-03-01');
 assert.equal(quickTaskDate('2026-03-29','tomorrow'),'2026-03-30');
 assert.throws(()=>quickTaskDate('2026-02-30','tomorrow'));
 assert.throws(()=>quickTaskDate('2026-12-31','next-week'));
});
test('quick date switch preserves task title, project and original cancellation baseline',async()=>{
 const p=new Panel();await p.openQuickTask('Kitchen');const task=p.draft.tasks[0];task.name='Clean oven';const baseline=p.taskEditorBaseline;
 const click=key=>p.click({composedPath:()=>[{dataset:{action:'quick-task-date',id:key}}]});
 await click('tomorrow');assert.equal(task.due_date,'2026-12-15');assert.equal(task.name,'Clean oven');assert.equal(task.project,'Kitchen');assert.equal(p.taskEditorBaseline,baseline);const html=p.singleTaskView();assert.match(html,/Save task/);assert.match(html,/data-id="tomorrow" aria-pressed="true"/);assert.match(html,/type="date" data-quick-task-custom-date value="2026-12-15"/);assert.doesNotMatch(html,/Save for tomorrow/);
 p.conflict=true;await click('today');assert.equal(task.due_date,'2026-12-15');p.conflict=false;
 await click('today');assert.equal(task.due_date,data.today);await click('tomorrow');
 await p.click({composedPath:()=>[{dataset:{action:'quick-task-details'}}]});assert.equal(task.due_date,'2026-12-15');assert.match(p.singleTaskView(),/quick-task-back.*full editor$/);
 // AH-094: back to the quick task keeps title and date.
 await p.click({composedPath:()=>[{dataset:{action:'quick-task-back'}}]});assert.match(p.singleTaskView(),/quick-task-editor/);assert.equal(task.due_date,'2026-12-15');
});
