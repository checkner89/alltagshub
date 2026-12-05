import test from 'node:test';
import assert from 'node:assert/strict';
import {StandaloneClient} from '../custom_components/haushalt_planer/static/standalone-client.js';
test('explicit bridge requests, no offline replay, restricted feature scope',async()=>{
 const calls=[];let online=true;
 const bridge={online:()=>online,request:async(...args)=>{calls.push(args);return {revision:0,shopping:[]}}};
 const c=new StandaloneClient(bridge,'test-session');
 await c.read();assert.deepEqual(calls,[['test-session','get',{}]]);
 online=false;await assert.rejects(c.read(),e=>e.code==='offline');
 const payload={action:'shopping_add',name:'Milk',expected_revision:0,request_id:'a'.repeat(32)};
 await assert.rejects(c.change(payload),e=>e.code==='offline');
 online=true;assert.equal(calls.length,1);await c.change(payload);assert.equal(calls.length,2);
 assert.throws(()=>c.change({...payload,action:'toggle'}),e=>e.code==='invalid_input');
 c.close();await assert.rejects(c.read(),e=>e.code==='session_required');
});
test('late response discarded, raw transport error not exposed',async()=>{
 let resolve;const c=new StandaloneClient({online:()=>true,request:()=>new Promise(r=>resolve=r)},'test-session');
 const pending=c.read();c.close();resolve({secret:'old account'});await assert.rejects(pending,e=>e.code==='stale_session');
 const other=new StandaloneClient({online:()=>true,request:async()=>{throw Error('secret URL')}},'test-session');
 await assert.rejects(other.read(),e=>e.code==='transport_error'&&!e.message.includes('secret'));
});
