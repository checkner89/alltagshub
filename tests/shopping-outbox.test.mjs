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
test('old account response cannot clear durable work, even after tab closes',async()=>{
    let finish;
    const a=client({send:()=>new Promise(resolve=>finish=resolve)});
    await a.change(bread);a.connection.connected=true;const done=a.c.drain();
    a.panel.hass.user.id='someone-else';finish({});await done;
    assert.equal(localStorage.length,1);assert.equal(a.c.pendingCount(),0);
});
