import test from 'node:test';
import assert from 'node:assert/strict';
import {askEarly,earlyAsked,earlyAnswers,sendFirst,download,fetchNext,watchVersion} from '../custom_components/haushalt_planer/static/early-data.js';

const GET={type:'haushalt_planer/get'},LAYOUT={type:'haushalt_planer/dashboard',payload:{action:'get'}};
const link=(answer=async m=>({from:m.type}))=>{const sent=[];return {sent,connected:true,sendMessagePromise(m){sent.push(m);return answer(m)}}};
const never=()=>assert.fail('the early answer should be used');

test('the first answers are asked for once and used once',async()=>{
 const conn=link();askEarly(conn,true);askEarly(conn,true);
 assert.deepEqual(conn.sent,[GET,LAYOUT]);assert.ok(earlyAsked(conn));
 await earlyAnswers(conn,1000);
 assert.deepEqual(await sendFirst(conn,{...GET},never),{from:GET.type});
 assert.equal(earlyAsked(conn),false);
 let again=0;assert.equal(await sendFirst(conn,{...GET},async()=>{again++;return 'new'}),'new');assert.equal(again,1);
 assert.deepEqual(await sendFirst(conn,{...LAYOUT},never),{from:LAYOUT.type});
});

test('another connection, a break, an unlocked session or a failure use the normal way',async()=>{
 const normal=async m=>['normal',m];
 let conn=link();askEarly(conn);assert.equal((await sendFirst(link(),{...GET},normal))[0],'normal');
 conn=link();askEarly(conn);assert.equal((await sendFirst(conn,{...GET,token:'x'},normal))[1].token,'x');
 conn.connected=false;assert.equal(earlyAsked(conn),false);assert.equal((await sendFirst(conn,{...GET},normal))[0],'normal');
 conn=link(async()=>{throw Error('no')});askEarly(conn);await earlyAnswers(conn,1000);assert.equal((await sendFirst(conn,{...GET},normal))[0],'normal');
 const real=Date.now;try{conn=link();askEarly(conn);Date.now=()=>real()+20001;assert.equal((await sendFirst(conn,{...GET},normal))[0],'normal')}finally{Date.now=real}
 askEarly(null);askEarly({});
});

test('who is no administrator is not asked for an own start page before the first answer says who they are',async()=>{
 const memory=new Map(),old=Object.getOwnPropertyDescriptor(globalThis,'localStorage');Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)}});
 try{let conn=link();askEarly(conn);assert.deepEqual(conn.sent,[GET],'a child must not run into a refusal');await earlyAnswers(conn,1000);
  memory.set('alltagshub:own-layout:v1','1');conn=link();askEarly(conn);assert.deepEqual(conn.sent,[GET,LAYOUT],'this device knows an own start page');
  memory.set('alltagshub:no-layout:v1','1');conn=link();askEarly(conn,true);assert.deepEqual(conn.sent,[GET])}finally{old?Object.defineProperty(globalThis,'localStorage',old):delete globalThis.localStorage}
});

test('a slow answer does not hold up the page',async()=>{
 const conn=link(()=>new Promise(()=>{}));askEarly(conn);const start=Date.now();await earlyAnswers(conn,30);assert.ok(Date.now()-start<1000);
});

test('a new version is fetched in the background, only from the own folder and only once',async()=>{
 const got=[],files=v=>({de:['/haushalt_planer_static/panel.js?v='+v],en:[]});
 const server=(version,list=files(version))=>async url=>{got.push(url);return {ok:true,text:async()=>'const FILES='+JSON.stringify(list)+";const VERSION='"+version+"'",arrayBuffer:async()=>null}};
 assert.equal(await fetchNext('1.0.0','de',server('1.0.0')),'');assert.equal(got.length,1);
 assert.equal(await fetchNext('1.0.0','de',server('1.0.1')),'1.0.1');assert.equal(got.at(-1),'/haushalt_planer_static/panel.js?v=1.0.1');
 got.length=0;assert.equal(await fetchNext('1.0.0','de',server('1.0.1')),'');assert.equal(got.length,1);
 for(const bad of ['https://example.org/x.js?v=1.0.2','/api/x','/haushalt_planer_static/../x.js?v=1.0.2'])assert.equal(await fetchNext('1.0.0','de',server('1.0.2',{de:[bad],en:[]})),'');
 assert.equal(await download([]),false);assert.equal(await download(files('1').de,async()=>({ok:false,arrayBuffer:async()=>null})),false);
 assert.equal(await fetchNext('1.0.0','de',async()=>({ok:false})),'');
});

test('the look for a new version starts when the connection comes back',t=>{
 t.mock.timers.enable({apis:['setTimeout']});const calls=[],original=globalThis.fetch;globalThis.fetch=async url=>{calls.push(url);return {ok:false}};
 try{let ready;watchVersion({addEventListener:(type,run)=>{assert.equal(type,'ready');ready=run}},'1.0.0','de');t.mock.timers.tick(100000);assert.equal(calls.length,0);
  ready();ready();t.mock.timers.tick(20000);assert.equal(calls.length,1);t.mock.timers.tick(70000);assert.equal(calls.length,2);t.mock.timers.tick(900000);assert.equal(calls.length,2)}finally{globalThis.fetch=original}
});
