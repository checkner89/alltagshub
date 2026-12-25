import test from 'node:test';
import assert from 'node:assert/strict';
import {PlatformClient} from '../custom_components/haushalt_planer/static/platform-client.js';
import {instantTick,taskScope} from '../custom_components/haushalt_planer/static/task-outbox.js';

class Storage{constructor(){this.m=new Map()}get length(){return this.m.size}key(i){return [...this.m.keys()][i]??null}getItem(k){return this.m.get(k)??null}setItem(k,v){this.m.set(k,String(v))}removeItem(k){this.m.delete(k)}}
const wait=(ms=0)=>new Promise(r=>setTimeout(r,ms));
const row=(id,more={})=>({id,task:'t-'+id,name:'Task '+id,date:'2026-12-20',done:false,minutes:5,...more});
function client(send,data={}){
 const panel={isConnected:true,accessEpoch:1,hass:{user:{id:'u',is_admin:false},language:'en'},loads:0,shadowRoot:{},canAutoRefresh:()=>true,accessChanged:()=>false,load(){this.loads++},render(){},
  data:{access:{role:'member'},revision:3,shopping:[],rows:[row('a'),row('b',{checklist:['x','y'],checklist_done:['x']})],overdue:[row('old')],calendar_rows:[row('a')],tasks:[{id:'t-a'},{id:'t-b'},{id:'t-old'}],...data}};
 const connection={connected:true};
 const adapter={connection:()=>connection,send:async m=>send(m)};
 return {panel,connection,c:new PlatformClient(panel,adapter),tick(id,done=true){const next=this.c.toggleTask({id,done});if(next)this.panel.data=next;return next}};
}
test('a tick shows at once in every list and is sent once, without the state of the household',async()=>{
 globalThis.localStorage=new Storage();const calls=[];const a=client(m=>{calls.push(m);return {revision:4}});
 assert.ok(a.tick('a'));assert.equal(a.panel.data.rows[0].done,true);assert.equal(a.panel.data.calendar_rows[0].done,true);assert.ok(a.panel.data.rows[0].completed_at);
 await wait();assert.equal(calls.length,1);const p=calls[0].payload;assert.deepEqual([p.action,p.id,p.done,p.brief,p.offline_base],['toggle','a',true,true,{done:false}]);assert.equal(p.expected_revision,undefined);assert.ok(Date.parse(p.offline_at));
 assert.equal(a.c.pendingCount(),0);assert.equal(localStorage.length,0);a.c.stop();
});
test('offline ticks wait on the device, survive a restart and go out in order',async()=>{
 globalThis.localStorage=new Storage();const calls=[];const a=client(m=>{calls.push(m.payload);return {revision:4}});a.connection.connected=false;
 a.tick('b');a.tick('old');assert.equal(a.c.pendingCount('tasks'),2);assert.equal(a.c.pendingCount('shopping'),0);assert.equal(calls.length,0);
 assert.deepEqual(a.panel.data.rows[1].checklist_done,['x','y']);assert.equal(a.panel.data.overdue[0].done,true);
 const b=client(m=>{calls.push(m.payload);return {revision:4}});b.c.start();await wait();await wait();
 assert.equal(b.panel.data.rows[1].done,true);assert.deepEqual(calls.map(x=>x.id),['b','old']);assert.equal(localStorage.length,0);b.c.stop();
});
test('taking an unsent tick back leaves nothing to send, also in the checklist',async()=>{
 globalThis.localStorage=new Storage();const calls=[];const a=client(m=>calls.push(m));a.connection.connected=false;
 a.tick('b');a.tick('b',false);assert.equal(a.c.pendingCount(),0);assert.equal(a.panel.data.rows[1].done,false);assert.deepEqual(a.panel.data.rows[1].checklist_done,['x']);assert.equal(calls.length,0);
});
test('a tick that is on its way is followed by the opposite one',async()=>{
 globalThis.localStorage=new Storage();const calls=[];const a=client(m=>new Promise(yes=>calls.push([m.payload,yes])));
 a.tick('a');await wait();a.tick('a',false);assert.equal(a.panel.data.rows[0].done,false);calls[0][1]({});await wait();await wait();
 assert.deepEqual(calls.map(([p])=>[p.done,p.offline_base.done]),[[true,false],[false,true]]);calls[1][1]({});await wait();assert.equal(a.c.pendingCount(),0);a.c.stop();
});
test('a refused tick is kept as a notice with the name of the task until somebody has read it',async()=>{
 globalThis.localStorage=new Storage();const a=client(()=>{throw Object.assign(Error('x'),{code:'conflict'})});
 a.tick('a');await wait();await wait();assert.equal(a.c.pendingCount(),0);assert.equal(a.c.rejectedCount('tasks'),1);assert.equal(a.c.currentOutbox('tasks').rejected[0].label,'Task a');
 a.c.dismissRejected('tasks');assert.equal(localStorage.length,0);a.c.stop();
});
test('an answer from before the tap does not undo it on the screen',async()=>{
 globalThis.localStorage=new Storage();let answer;const a=client(m=>m.type.endsWith('/get')?new Promise(yes=>answer=yes):{revision:4}),before=structuredClone(a.panel.data);
 const get=a.c.request('get');await wait();a.tick('a');await wait();answer(before);assert.equal((await get).rows[0].done,true);a.c.stop();
});
test('approvals, photos, blocked tasks and people at the kiosk wait for Home Assistant',()=>{
 const a=client(()=>({}),{tasks:[{id:'t-a',reviewer:'@admin'},{id:'t-b',photo_proof:true},{id:'t-old'}]}).panel.data,ok=(id,more={})=>instantTick(a,{id,done:true,...more});
 assert.equal(ok('a'),false);assert.equal(ok('b'),false);assert.equal(ok('old'),true);assert.equal(ok('old',{proof:'x'}),false);assert.equal(ok('old',{wall_kiosk_token:'x'}),false);assert.equal(ok('gone'),false);
 a.overdue[0].dependency_blockers=['Task a'];assert.equal(ok('old'),false);
 assert.equal(taskScope({...client(()=>({})).panel,data:{access:{role:'kiosk'},rows:[]}}),null);
});
test('a full or blocked storage falls back to the normal way',()=>{
 globalThis.localStorage=Object.assign(new Storage(),{setItem(){throw Error('full')}});const a=client(()=>({}));assert.equal(a.tick('a'),null);assert.equal(a.panel.data.rows[0].done,false);
});
