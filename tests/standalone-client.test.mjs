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


test('offline shopping addition remains local until fresh review and explicit commit',async()=>{
 let online=true,revision=1;const calls=[];
 const c=new StandaloneClient({online:()=>online,request:async(_,operation,payload)=>{
  calls.push([operation,payload]);if(operation==='change')revision++;return {revision,shopping:[]};
 }},'synthetic-session');
 await c.read();online=false;
 assert.equal(c.stageShoppingAdd(' Milk ','1 l').name,'Milk');
 await assert.rejects(c.commitShoppingDraft(1),e=>e.code==='review_required');
 await assert.rejects(c.reviewShoppingDraft(),e=>e.code==='offline');
 assert.equal(calls.length,1);online=true;
 const draft=await c.reviewShoppingDraft();assert.equal(draft.state,'ready');
 await c.commitShoppingDraft(draft.reviewedRevision);
 assert.equal(c.shoppingDraft(),null);assert.equal(calls.filter(x=>x[0]==='change').length,1);
 assert.equal(calls.at(-1)[1].expected_revision,1);
});
test('conflict needs explicit rebase and another review; late conflict is not retried',async()=>{
 let revision=1,changes=0;
 const c=new StandaloneClient({online:()=>true,request:async(_,op)=>{
  if(op==='change'){changes++;throw Object.assign(Error('conflict'),{code:'conflict'});}
  return {revision,shopping:[]};
 }},'synthetic-session');
 await c.read();c.stageShoppingAdd('Bread');revision=2;
 assert.equal((await c.reviewShoppingDraft()).state,'conflict');
 await assert.rejects(c.commitShoppingDraft(1),e=>e.code==='review_required');
 assert.throws(()=>c.rebaseShoppingDraft(3),e=>e.code==='review_required');
 c.rebaseShoppingDraft(2);
 await assert.rejects(c.commitShoppingDraft(2),e=>e.code==='review_required');
 await c.reviewShoppingDraft();await assert.rejects(c.commitShoppingDraft(2),e=>e.code==='conflict');
 assert.equal(changes,1);assert.equal(c.shoppingDraft().state,'conflict');
});
test('lost acknowledgement is uncertain; no rebase, retry or retained data after close',async()=>{
 let revision=1,changes=0;
 const c=new StandaloneClient({online:()=>true,request:async(_,op)=>{
  if(op==='change'){changes++;revision++;throw Error('connection lost');}
  return {revision,shopping:[]};
 }},'synthetic-session');
 await c.read();c.stageShoppingAdd('Apples');await c.reviewShoppingDraft();
 await assert.rejects(c.commitShoppingDraft(1),e=>e.code==='transport_error');
 assert.equal((await c.reviewShoppingDraft()).state,'uncertain');
 assert.throws(()=>c.rebaseShoppingDraft(2),e=>e.code==='review_required');
 await assert.rejects(c.commitShoppingDraft(1),e=>e.code==='review_required');
 assert.equal(changes,1);c.close();assert.equal(c.shoppingDraft(),null);
});
