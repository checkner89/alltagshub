import test from 'node:test';
import assert from 'node:assert/strict';
import {AppConnection,applyStates} from '../custom_components/haushalt_planer/static/app-connection.js';

/** A made-up server: answers sign-in and remembers what it was sent. */
function home({good='good'}={}){
 const sockets=[];
 const socket=()=>{
  const ws={sent:[],closed:false,close(){this.closed=true},say(row){this.onmessage?.({data:JSON.stringify(row)})},
   send(text){
    const row=JSON.parse(text);this.sent.push(row);
    if(row.type==='auth')queueMicrotask(()=>this.say({type:row.access_token===good?'auth_ok':'auth_invalid'}));
    else if(row.type==='ping'&&!this.silent)queueMicrotask(()=>this.say({id:row.id,type:'pong'}));
    else if(row.type.startsWith('subscribe')||row.type==='unsubscribe_events')queueMicrotask(()=>this.say({id:row.id,type:'result',success:true,result:null}));
   }};
  sockets.push(ws);queueMicrotask(()=>ws.say({type:'auth_required'}));return ws;
 };
 return {sockets,socket};
}
const settle=()=>new Promise(done=>setTimeout(done,5));
const connect=async(options={},server=home())=>{
 const asked=[],connection=new AppConnection({url:'wss://home.example.org/api/websocket',socket:server.socket,wait:()=>1,token:async force=>{asked.push(force);return 'good'},...options});
 await connection.open();await settle();return {connection,server,asked};
};

test('signs in, answers requests and passes errors of the server on',async()=>{
 const {connection,server,asked}=await connect();assert.equal(connection.connected,true);assert.deepEqual(asked,[false]);
 const ws=server.sockets[0],good=connection.sendMessagePromise({type:'haushalt_planer/get'}),bad=connection.sendMessagePromise({type:'haushalt_planer/change'});
 const [first,second]=ws.sent.slice(-2);assert.ok(second.id>first.id);
 ws.say([{id:second.id,type:'result',success:false,error:{code:'conflict',message:'x'}},{id:first.id,type:'result',success:true,result:{today:1}}]);
 assert.deepEqual(await good,{today:1});await assert.rejects(bad,{code:'conflict'});connection.close();
});
test('asks for a fresh session after a refused one and waits without a session',async()=>{
 const server=home(),asked=[],values=[null,'old','good'];
 const connection=new AppConnection({url:'x',socket:server.socket,wait:()=>1,token:async force=>{asked.push(force);return values.shift()}});
 await connection.open();for(let i=0;i<10&&!connection.connected;i++)await settle();
 assert.deepEqual(asked,[false,false,true]);assert.equal(connection.connected,true);connection.close();
});
test('a break fails open requests, never repeats them and restores subscriptions',async()=>{
 const {connection,server}=await connect(),events=[],seen=[];
 connection.addEventListener('disconnected',()=>seen.push('off'));connection.addEventListener('ready',()=>seen.push('on'));
 const stop=await connection.subscribeMessage(event=>events.push(event),{type:'subscribe_entities'});
 const change=connection.sendMessagePromise({type:'haushalt_planer/change'});
 server.sockets[0].onclose();
 await assert.rejects(change,error=>error.code===undefined&&error.message==='Connection lost');
 await assert.rejects(connection.sendMessagePromise({type:'x'}));await settle();await settle();
 assert.deepEqual(seen,['off','on']);
 const sent=server.sockets[1].sent;assert.deepEqual(sent.map(x=>x.type),['auth','subscribe_entities']);
 server.sockets[1].say({id:sent[1].id,type:'event',event:{a:1}});server.sockets[1].say({id:99,type:'event',event:{a:2}});assert.deepEqual(events,[{a:1}]);
 await stop();assert.equal(server.sockets[1].sent.at(-1).type,'unsubscribe_events');assert.equal(connection.streams.size,0);connection.close();
});
test('a silent connection is replaced and a closed one stays closed',async()=>{
 const {connection,server}=await connect();await connection.check(5);assert.equal(server.sockets.length,1);
 server.sockets[0].silent=true;await connection.check(5);await settle();await settle();
 assert.equal(server.sockets[0].closed,true);assert.equal(server.sockets.length,2);assert.equal(connection.connected,true);
 connection.close();await settle();assert.equal(server.sockets.length,2);assert.equal(connection.connected,false);
});
test('compact states: add, change, remove',()=>{
 let states=applyStates({},{a:{'sensor.a':{s:'1',a:{unit:'°C',old:1},c:'ctx',lc:10},'sensor.b':{s:'on',a:{},c:'c',lc:5,lu:6}}});
 assert.equal(states['sensor.a'].last_changed,'1970-01-01T00:00:10.000Z');assert.equal(states['sensor.b'].last_updated,'1970-01-01T00:00:06.000Z');
 const same=states['sensor.b'],before=states;
 states=applyStates(states,{c:{'sensor.a':{'+':{s:'2',a:{unit:'K'},lc:20},'-':{a:['old']}},'sensor.unknown':{'+':{s:'x'}}}});
 assert.deepEqual(states['sensor.a'].attributes,{unit:'K'});assert.equal(states['sensor.a'].state,'2');assert.equal(before['sensor.a'].state,'1');assert.equal(states['sensor.b'],same);assert.equal(states['sensor.unknown'],undefined);
 assert.deepEqual(Object.keys(applyStates(states,{r:['sensor.a']})),['sensor.b']);
});
