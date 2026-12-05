import test from 'node:test';
import assert from 'node:assert/strict';
import {ConnectSession} from '../custom_components/haushalt_planer/static/connect-session.js';
const status={version:'0.27.9',storage_schema:1,protocol:{min:1,max:1}};
test('same account after reconnect needs fresh handshake and drops old results',async()=>{
 let generation=1,resolve;let calls=0;
 const session=new ConnectSession({identity:()=> 'account',generation:()=>generation,online:()=>true,
  send:async(type,payload)=>{if(type==='platform')return payload.action==='status'?status:{modules:{shopping:true}};calls++;return new Promise(r=>resolve=r);}});
 await session.connect();
 const pending=session.request('change',{action:'shopping_toggle'});
 generation++;
 resolve({private:'old'});
 await assert.rejects(pending,e=>e.code==='stale_session');
 assert.equal(session.ready,null);
 await assert.rejects(session.request('change',{}),e=>e.code==='session_unavailable');
 assert.equal(calls,1);
 await session.connect();assert.ok(session.ready);
});
test('late transport error cannot invalidate a new session or expose raw details',async()=>{
 let generation=1,reject;
 const session=new ConnectSession({identity:()=> 'account',generation:()=>generation,online:()=>true,
 send:async(type,payload)=>{if(type==='platform')return payload.action==='status'?status:{modules:{shopping:true}};return new Promise((_,j)=>reject=j);}});
 await session.connect();const old=session.request('get');
 generation++;await session.connect();
 reject(Object.assign(Error('secret URL and credentials'),{code:'unauthorized'}));
 await assert.rejects(old,e=>e.code==='stale_session'&&!e.message.includes('secret'));
 assert.ok(session.ready);
});
test('transport errors are allowlisted and payloads are cloned',async()=>{
 let payload;
 const session=new ConnectSession({identity:()=> 'account',online:()=>true,send:async(type,body)=>{
  if(type==='platform')return body.action==='status'?status:{modules:{shopping:true}};
  payload=body;throw Error('private transport message');
 }});
 await session.connect();const input={action:'shopping_add',name:'test'};
 await assert.rejects(session.request('change',input),e=>e.code==='transport_error'&&!e.message.includes('private'));
 assert.notEqual(payload,input);assert.deepEqual(payload,input);
});
