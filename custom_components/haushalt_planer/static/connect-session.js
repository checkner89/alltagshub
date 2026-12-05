// Future Connect runtime. Authentication is injected; no credentials are stored here.
// Do not use this facade as a server authorization boundary.
import {negotiatePlatformProtocol,effectiveModules} from './platform-client.js?v=0.25.10';
const fail=code=>Object.assign(Error(code),{code});
const readOnly=new Set(['get','recipe_read','meal_read','search','maintenance_history','calendar_read']);
const guarded=new Set([...readOnly,'change','private','reward','dashboard','ai_draft','product_lookup']);
export class ConnectSession {
 constructor(transport){this.transport=transport;this.epoch=0;this.ready=null;this.pending=false;}
 invalidate(){this.epoch++;this.ready=null;this.pending=false;}
 scope(){return this.transport.identity?.();}
 valid(epoch,identity){return this.epoch===epoch&&typeof identity==='string'&&identity.length>0&&this.scope()===identity&&this.transport.online?.()===true;}
 async connect(){
  this.invalidate();const epoch=this.epoch,identity=this.scope();
  if(!this.valid(epoch,identity))throw fail('session_unavailable');
  this.pending=true;
  try{
   const status=await this.transport.send('platform',{action:'status'});
   if(!this.valid(epoch,identity))throw fail('stale_session');
   const protocol=negotiatePlatformProtocol(status);
   const modules=effectiveModules(await this.transport.send('platform',{action:'capabilities'}),this.transport.localCapabilities?.()||{});
   if(!this.valid(epoch,identity))throw fail('stale_session');
   this.ready=Object.freeze({identity,protocol,modules});return this.ready;
  }finally{if(this.epoch===epoch)this.pending=false;}
 }
 async request(type,payload){
  const epoch=this.epoch,identity=this.scope();
  if(!this.ready||this.ready.identity!==identity||!this.valid(epoch,identity)){this.invalidate();throw fail('session_unavailable');}
  if(!guarded.has(type))throw fail('unsupported_endpoint');
  try{
   const result=await this.transport.send(type,payload);
   if(!this.valid(epoch,identity))throw fail('stale_session');
   return result;
  }catch(e){if(epoch===this.epoch&&['unauthorized','session_required','invalid_auth','stale_session','offline'].includes(e?.code))this.invalidate();throw e;}
 }
 // Reconnection deliberately requires a new handshake. Never replay a mutation.
 disconnect(){this.invalidate();}
}
