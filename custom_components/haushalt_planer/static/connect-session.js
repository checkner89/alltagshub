// Future Connect runtime. Authentication is injected; no credentials are stored here.
// Do not use this facade as a server authorization boundary.
import {negotiatePlatformProtocol,effectiveModules} from './platform-client.js?v=0.91.0-beta.14';
const fail=code=>Object.assign(Error(code),{code});
const readOnly=new Set(['get','recipe_read','meal_read','search','maintenance_history','calendar_read']);
const guarded=new Set([...readOnly,'change','private','reward','dashboard','ai_draft','product_lookup']);
const terminal=new Set(['unauthorized','session_required','invalid_auth','stale_session','offline']);
const publicErrors=new Set([...terminal,'session_unavailable','unsupported_endpoint','invalid_capabilities','protocol_incompatible','invalid_client_protocol','invalid_server_status','protocol_unknown','invalid_input','conflict','unsupported','transport_error']);
const safeError=error=>fail(publicErrors.has(error?.code)?error.code:'transport_error');
export class ConnectSession {
 constructor(transport){this.transport=transport;this.epoch=0;this.ready=null;this.pending=false;this.generation=null;}
 invalidate(){this.epoch++;this.ready=null;this.pending=false;this.generation=null;}
 scope(){return this.transport.identity?.();}
 // Optional trusted transport generation must change on every authentication or socket replacement,
 // including reconnects for the same account. Existing injected test transports remain compatible.
 transportGeneration(){return this.transport.generation?.()??null;}
 valid(epoch,identity,generation){return this.epoch===epoch&&typeof identity==='string'&&identity.length>0&&this.scope()===identity&&this.transportGeneration()===generation&&this.transport.online?.()===true;}
 async connect(){
  this.invalidate();const epoch=this.epoch,identity=this.scope(),generation=this.transportGeneration();
  if(!this.valid(epoch,identity,generation))throw fail('session_unavailable');
  this.pending=true;
  try{
   const status=await this.transport.send('platform',{action:'status'});
   if(!this.valid(epoch,identity,generation))throw fail('stale_session');
   const protocol=negotiatePlatformProtocol(status);
   const modules=effectiveModules(await this.transport.send('platform',{action:'capabilities'}),this.transport.localCapabilities?.()||{});
   if(!this.valid(epoch,identity,generation))throw fail('stale_session');
   this.generation=generation;
   this.ready=Object.freeze({identity,protocol,modules});return this.ready;
  }catch(error){
   if(!this.valid(epoch,identity,generation)){if(this.epoch===epoch)this.invalidate();throw fail('stale_session');}
   if(this.epoch===epoch)this.invalidate();
   throw safeError(error);
  }finally{if(this.epoch===epoch)this.pending=false;}
 }
 async request(type,payload){
  const epoch=this.epoch,identity=this.scope(),generation=this.generation;
  if(!this.ready||this.ready.identity!==identity||!this.valid(epoch,identity,generation)){this.invalidate();throw fail('session_unavailable');}
  if(!guarded.has(type))throw fail('unsupported_endpoint');
  let body;try{body=structuredClone(payload);}catch{throw fail('invalid_input');}
  try{
   const result=await this.transport.send(type,body);
   if(!this.valid(epoch,identity,generation))throw fail('stale_session');
   return result;
  }catch(error){
   if(!this.valid(epoch,identity,generation)){if(this.epoch===epoch)this.invalidate();throw fail('stale_session');}
   if(terminal.has(error?.code))this.invalidate();
   throw safeError(error);
  }
 }
 // Reconnection deliberately requires a new handshake. Never replay a mutation.
 disconnect(){this.invalidate();}
}
