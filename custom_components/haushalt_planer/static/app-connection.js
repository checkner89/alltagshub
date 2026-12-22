// Connection of the Alltagshub app page to the household's own server. It offers exactly what the
// panel uses of Home Assistant's connection object. Tokens stay in memory and are asked for per connect.
const lost=()=>Object.assign(Error('Connection lost'),{transport:true});
export class AppConnection {
 constructor({url,token,socket=address=>new WebSocket(address),wait=attempt=>Math.min(30000,1000*2**Math.min(attempt,5)),timers=globalThis,ping=25000,answer=10000}){
  Object.assign(this,{url,token,socket,wait,timers,ping,answer});
  this.connected=false;this.closed=false;this.ws=null;this.next=1;this.attempt=0;this.refused=false;
  this.requests=new Map();this.streams=new Set();this.listeners=new Map();this.retry=null;this.beat=null;
 }
 addEventListener(type,run){if(!this.listeners.has(type))this.listeners.set(type,new Set());this.listeners.get(type).add(run)}
 removeEventListener(type,run){this.listeners.get(type)?.delete(run)}
 emit(type){for(const run of [...(this.listeners.get(type)||[])])try{run(this,type)}catch(error){globalThis.reportError?.(error)}}
 async open(){
  this.timers.clearTimeout(this.retry);this.retry=null;
  if(this.closed||this.ws||this.opening)return;
  this.opening=true;let access=null;
  try{access=await this.token(this.refused)}catch{}
  this.opening=false;
  if(this.closed)return;
  if(!access){this.later();return}
  let ws;try{ws=this.socket(this.url)}catch{this.later();return}
  this.ws=ws;
  const guard=this.timers.setTimeout(()=>this.drop(ws),this.answer);
  ws.onmessage=event=>{
   if(ws!==this.ws)return;
   let rows;try{rows=JSON.parse(event.data)}catch{return}
   for(const row of Array.isArray(rows)?rows:[rows]){
    if(row?.type==='auth_required')ws.send(JSON.stringify({type:'auth',access_token:access}));
    else if(row?.type==='auth_invalid'){this.refused=true;this.drop(ws)}
    else if(row?.type==='auth_ok'){this.timers.clearTimeout(guard);this.start()}
    else this.receive(row);
   }
  };
  ws.onclose=ws.onerror=()=>{this.timers.clearTimeout(guard);this.drop(ws)};
 }
 start(){
  this.refused=false;this.attempt=0;this.connected=true;this.next=1;
  for(const stream of this.streams)this.listen(stream);
  this.schedulePing();this.emit('ready');
 }
 schedulePing(){this.timers.clearTimeout(this.beat);this.beat=this.timers.setTimeout(()=>void this.check(),this.ping)}
 /** Asks for a sign of life. A silent connection is replaced, for example after changing networks. */
 async check(limit=this.answer){
  const ws=this.ws;
  if(!this.connected){this.attempt=0;void this.open();return}
  let timer;
  try{
   await Promise.race([this.request({type:'ping'}),new Promise((_,no)=>{timer=this.timers.setTimeout(()=>no(lost()),limit)})]);
   if(ws===this.ws)this.schedulePing();
  }catch{this.drop(ws)}finally{this.timers.clearTimeout(timer)}
 }
 drop(ws){
  if(!ws||ws!==this.ws)return;
  this.ws=null;ws.onmessage=ws.onclose=ws.onerror=null;try{ws.close()}catch{}
  const was=this.connected;this.connected=false;this.timers.clearTimeout(this.beat);
  // Nothing is repeated here: only the panel knows whether a change may be sent again.
  const open=[...this.requests.values()];this.requests.clear();for(const one of open)one.no(lost());
  for(const stream of this.streams)stream.id=null;
  if(was)this.emit('disconnected');
  this.later();
 }
 later(){if(this.closed||this.retry)return;this.retry=this.timers.setTimeout(()=>{this.retry=null;void this.open()},this.wait(this.attempt++))}
 close(){this.closed=true;this.timers.clearTimeout(this.retry);this.drop(this.ws)}
 receive(row){
  if(row?.type==='event'){for(const stream of this.streams)if(stream.id===row.id){stream.run(row.event);break}return}
  const one=this.requests.get(row?.id);if(!one)return;
  this.requests.delete(row.id);
  if(row.type==='pong')one.yes();
  else if(row.success)one.yes(row.result);
  else one.no(row.error||lost());
 }
 request(message){
  if(!this.connected||!this.ws)return Promise.reject(lost());
  const id=this.next++;
  return new Promise((yes,no)=>{this.requests.set(id,{yes,no});this.ws.send(JSON.stringify({...message,id}))});
 }
 sendMessagePromise(message){return this.request(message)}
 async listen(stream){
  stream.id=this.next;
  try{await this.request(stream.message)}catch(error){if(!error?.transport)this.streams.delete(stream);throw error}
 }
 /** Stays subscribed over reconnects until the returned function is called. */
 async subscribeMessage(run,message){
  const stream={run,message,id:null};this.streams.add(stream);
  try{await this.listen(stream)}catch(error){this.streams.delete(stream);throw error}
  return async()=>{
   if(!this.streams.delete(stream)||stream.id===null||!this.connected)return;
   await this.request({type:'unsubscribe_events',subscription:stream.id}).catch(()=>{});
  };
 }
}
const time=seconds=>new Date(seconds*1000).toISOString();
/** Applies one update of Home Assistant's compact state stream. Unchanged entities keep their object. */
export function applyStates(states,event){
 const next={...states};
 for(const [id,row] of Object.entries(event?.a||{}))
  next[id]={entity_id:id,state:row.s,attributes:row.a||{},context:typeof row.c==='string'?{id:row.c,parent_id:null,user_id:null}:row.c,last_changed:time(row.lc),last_updated:time(row.lu??row.lc)};
 for(const id of event?.r||[])delete next[id];
 for(const [id,change] of Object.entries(event?.c||{})){
  const old=next[id];if(!old)continue;
  const add=change['+']||{},attributes={...old.attributes,...add.a};for(const key of change['-']?.a||[])delete attributes[key];
  next[id]={...old,attributes,state:add.s??old.state,context:add.c?{...old.context,...(typeof add.c==='string'?{id:add.c}:add.c)}:old.context,
   last_changed:add.lc?time(add.lc):old.last_changed,last_updated:add.lc||add.lu?time(add.lc||add.lu):old.last_updated};
 }
 return next;
}
