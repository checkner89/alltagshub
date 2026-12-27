import test from 'node:test';
import assert from 'node:assert/strict';
import {PlatformClient} from '../custom_components/haushalt_planer/static/platform-client.js';

class Storage {
    entries=new Map();
    get length(){return this.entries.size}
    key(i){return [...this.entries.keys()][i]}
    getItem(k){return this.entries.get(k)??null}
    setItem(k,v){this.entries.set(k,v)}
    removeItem(k){this.entries.delete(k)}
}
test.beforeEach(()=>Object.defineProperty(globalThis,'localStorage',{configurable:true,value:new Storage()}));
function client({user='u',role='member',list='',online=false,send=async()=>({}),session='login-secret'}={}){
    const panel={isConnected:true,hass:{user:{id:user}},token:'settings-secret',accessSession:session,accessEpoch:1,
        data:{access:{role,guest_list_id:list},shopping:[{id:'m',name:'Milch',quantity:'1 l',list_id:'local',done:false}]},
        async load(){this.loaded=true}};
    const connection={connected:online};
    const c=new PlatformClient(panel,{send,connection:()=>connection});
    return {c,panel,connection,change:async p=>panel.data=await c.request('change',p)};
}
const bread={action:'shopping_add',name:'Brot',list_id:'local',note:'Vollkorn',token:'untrusted',extra:'private'};
const tick={action:'shopping_toggle',id:'m',done:true};
const wait=()=>new Promise(resolve=>setImmediate(resolve));

test('reload restores additions and check-offs, then replays with the new login and original ids',async()=>{
    const a=client();
    await a.change(bread);await a.change(tick);
    const saved=JSON.stringify([...localStorage.entries]);
    assert.doesNotMatch(saved,/secret|untrusted|private/);
    const ids=a.c.outbox.rows.map(r=>r.payload.request_id);
    a.c.stop();
    const seen=[],b=client({session:'new',send:async m=>seen.push(m)});
    b.c.start();b.c.start();
    assert.equal(b.panel.data.shopping.length,2);
    assert.equal(b.panel.data.shopping[0].done,true);
    assert.equal(b.panel.data.shopping[1].note,'Vollkorn');
    b.connection.connected=true;b.c.start();await wait();
    assert.deepEqual(seen.map(m=>m.payload.request_id),ids);
    assert.equal(seen[1].payload.offline_base.list_id,'local');
    assert.ok(seen.every(m=>m.session==='new'));
    assert.equal(localStorage.length,0);
});
test('retries lost acknowledgements with stable IDs and pauses on transient codes',async()=>{
    const seen=[],a=client({send:async m=>{seen.push(m.payload);throw {code:'not_ready'}}});
    await a.change(bread);a.connection.connected=true;await a.c.drain();
    assert.equal(localStorage.length,1);
    const b=client({online:true,send:async m=>seen.push(m.payload)});
    b.c.start();await wait();
    assert.deepEqual(seen[1],seen[0]);assert.equal(localStorage.length,0);
});
test('guest shares, role, identity, demo, access gate and disabled modules stay isolated',async()=>{
    const a=client({role:'guest',list:'family'});await a.change(bread);
    for(const override of [{role:'guest',list:'other'},{user:'b'},{role:'member'},{role:'display'}]){
        const b=client({role:'guest',list:'family',...override});
        b.c.start();assert.equal(b.c.pendingCount(),0);
    }
    for(const flag of ['accessGate','demoActive']){
        a.panel[flag]=true;a.c.start();assert.equal(a.c.pendingCount(),0);a.panel[flag]=false;
    }
    a.panel.data.preferences={shopping_enabled:false};assert.equal(a.c.pendingCount(),0);
    assert.equal(localStorage.length,1);
});
test('two tabs keep separate adds, reversal and cancellation survive refresh',async()=>{
    const a=client(),b=client();
    await a.change(bread);await b.change({...bread,name:'Käse'});await a.change(tick);
    await a.change({...tick,done:false});
    await a.change({...tick,id:a.panel.data.shopping[1].id});
    const c=client();c.c.start();assert.equal(c.c.pendingCount(),1);
    assert.equal(c.panel.data.shopping.at(-1).name,'Käse');
});
test('conflicts remain reviewable after restart and are never silently replayed',async()=>{
    const a=client({send:async()=>{throw {code:'conflict'}}});
    await a.change(tick);a.connection.connected=true;await a.c.drain();
    const b=client();b.c.start();assert.equal(b.c.rejectedCount(),1);assert.equal(b.c.pendingCount(),0);
    b.c.dismissRejected();assert.equal(localStorage.length,0);
});
test('corrupt and forged storage cannot send unrelated actions',async()=>{
    const a=client();await a.change(bread);
    const key=localStorage.key(0),val=JSON.parse(localStorage.getItem(key));
    val.payload.action='configure';localStorage.setItem(key,JSON.stringify(val));localStorage.setItem(key+'x','{');
    const seen=[],b=client({online:true,send:async m=>seen.push(m)});
    b.c.start();await wait();assert.deepEqual(seen,[]);assert.ok(b.c.outbox.warning);
});
test('blocked storage fails explicitly and leaves the visible list unchanged',async()=>{
    const a=client();localStorage.setItem=()=>{throw Error('quota')};
    await assert.rejects(a.change(bread),/Not saved offline/);
    assert.equal(a.panel.data.shopping.length,1);assert.equal(a.c.pendingCount(),0);
    Object.defineProperty(globalThis,'localStorage',{get(){throw Error('privacy')}});
    await assert.rejects(a.change(tick),/Not saved offline/);
    assert.equal(a.panel.data.shopping[0].done,false);
});
test('the hundred and first change says why it cannot wait',async()=>{
    const a=client();for(let i=0;i<100;i++)await a.change({...bread,name:'Item '+i});
    assert.equal(a.c.queueFull(),true);assert.equal(a.c.pendingCount(),100);await assert.rejects(a.change({...bread,name:'One more'}),/at most 100 changes/);assert.equal(a.c.pendingCount(),100);
});
test('old account response cannot clear durable work, even after tab closes',async()=>{
    let finish;
    const a=client({send:()=>new Promise(resolve=>finish=resolve)});
    await a.change(bread);a.connection.connected=true;const done=a.c.drain();
    a.panel.hass.user.id='someone-else';finish({});await done;
    assert.equal(localStorage.length,1);assert.equal(a.c.pendingCount(),0);
});

/** A server that only answers when the test says so. */
function slow(){
    const calls=[],{c,panel,connection,change}=client({online:true,send:m=>new Promise((yes,no)=>calls.push({m,yes,no}))});
    panel.loads=0;panel.load=async()=>{panel.loads++};
    return {c,panel,connection,change,calls};
}
test('a tick shows at once while the server is still silent, and the next taps are not blocked',async()=>{
    const {c,panel,change,calls}=slow();panel.data.shopping.push({id:'k',name:'Käse',quantity:'',list_id:'local',done:false});
    await change(tick);assert.equal(panel.data.shopping[0].done,true);
    await change({...tick,id:'k'});assert.equal(panel.data.shopping[1].done,true);
    await wait();assert.equal(calls.length,1);assert.equal(calls[0].m.payload.brief,true);assert.equal(c.pendingCount(),2);
    assert.equal(c.pendingLate(),false);
    calls[0].yes({revision:2});await wait();assert.equal(calls[1].m.payload.id,'k');calls[1].yes({revision:3});await wait();
    assert.equal(c.pendingCount(),0);assert.equal(localStorage.length,0);assert.equal(panel.loads,0);assert.equal(c.dirty,true);c.stop();
});
test('changing your mind while the first tap is on its way sends both, in order',async()=>{
    const {c,panel,change,calls}=slow();
    await change(tick);await wait();await change({...tick,done:false});
    assert.equal(panel.data.shopping[0].done,false);assert.equal(c.pendingCount(),2);
    calls[0].yes({});await wait();
    assert.equal(calls[1].m.payload.done,false);assert.equal(calls[1].m.payload.offline_base.done,true);
    calls[1].yes({});await wait();assert.equal(c.pendingCount(),0);assert.equal(panel.data.shopping[0].done,false);c.stop();
});
test('an answer from before the tap does not undo it',async()=>{
    const {c,panel,change,calls}=slow(),old=c.request('get');
    await change(tick);await wait();calls[1].yes({});await wait();assert.equal(c.pendingCount(),0);
    calls[0].yes({access:{role:'member',guest_list_id:''},shopping:[{id:'m',name:'Milch',quantity:'1 l',list_id:'local',done:false}]});
    panel.accessChanged=()=>false;assert.equal((await old).shopping[0].done,true);
    const next=c.request('get');calls[2].yes({access:{role:'member'},shopping:[{id:'m',name:'Milch',quantity:'1 l',list_id:'local',done:false}]});
    assert.equal((await next).shopping[0].done,false);c.stop();
});
test('a dead connection is given up, waits, and repeats the same id',async t=>{
    t.mock.timers.enable({apis:['setTimeout','Date'],now:1_800_000_000_000});
    const {c,change,calls}=slow();await change(tick);await wait();
    t.mock.timers.tick(4000);assert.equal(c.pendingLate(),true);
    t.mock.timers.tick(16000);await wait();assert.equal(c.pendingCount(),1);assert.equal(c.draining,null);
    c.start();await wait();assert.equal(calls.length,1);
    t.mock.timers.tick(4000);await wait();assert.equal(calls.length,2);assert.deepEqual(calls[1].m,calls[0].m);
    calls[1].yes({});await wait();assert.equal(c.pendingCount(),0);assert.equal(c.pendingLate(),false);c.stop();
});
test('a rejected tick reloads the list at once and stays visible as a notice',async()=>{
    const {c,panel,change,calls}=slow();await change(tick);await wait();calls[0].no({code:'conflict'});await wait();
    assert.equal(c.rejectedCount(),1);assert.equal(c.pendingCount(),0);assert.equal(panel.loads,1);c.stop();
});
test('deleting waits for the ticks before it',async()=>{
    const {c,change,calls}=slow();await change(tick);await wait();
    const gone=c.request('change',{action:'shopping_delete',id:'m'});await wait();assert.equal(calls.length,1);
    calls[0].yes({});await wait();assert.equal(calls[1].m.payload.action,'shopping_delete');calls[1].yes({ok:1});assert.deepEqual(await gone,{ok:1});c.stop();
});
test('a tick during the refresh at the end is sent as well',async()=>{
    const {c,panel,change,calls}=slow();panel.data.shopping.push({id:'k',name:'Käse',quantity:'',list_id:'local',done:false});
    let release;panel.load=()=>new Promise(r=>{release=r});
    await change(tick);await wait();calls[0].no({code:'conflict'});await wait();assert.ok(release);
    await change({...tick,id:'k'});await wait();assert.equal(calls.length,1);
    release();await wait();assert.equal(calls.length,2);assert.equal(calls[1].m.payload.id,'k');calls[1].yes({});await wait();assert.equal(c.pendingCount(),0);c.stop();
});
