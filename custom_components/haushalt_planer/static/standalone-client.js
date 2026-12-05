// Prototype transport contract, separate from HA UI and authentication.
// A trusted host supplies a bridge. No network URL, persistent secrets or queue.
const allowed=new Set(['shopping_add','shopping_add_many','shopping_edit','shopping_toggle','shopping_delete','shopping_clear']);
const failure=code=>Object.assign(Error(code),{code});
export class StandaloneClient {
 #bridge; #session; #generation=0;
 constructor(bridge,session){
  if(typeof bridge?.request!=='function'||typeof bridge?.online!=='function'||typeof session!=='string'||!session)throw failure('invalid_transport');
  this.#bridge=bridge;this.#session=session;
 }
 close(){this.#generation++;this.#session=null}
 async #request(operation,payload={}){
  if(!this.#session)throw failure('session_required');
  if(this.#bridge.online()!==true)throw failure('offline');
  const generation=this.#generation,session=this.#session;
  try{
   const result=await this.#bridge.request(session,operation,structuredClone(payload));
   if(generation!==this.#generation)throw failure('stale_session');
   return result;
  }catch(error){
   if(generation!==this.#generation)throw failure('stale_session');
   // Drop transport messages and payloads; do not surface credentials or URLs.
   const code=error?.code;
   if(code==='session_required')this.close();
   throw failure(['offline','session_required','conflict','invalid_input','unsupported','storage_incompatible'].includes(code)?code:'transport_error');
  }
 }
 status(){return this.#request('platform',{action:'status'})}
 capabilities(){return this.#request('platform',{action:'capabilities'})}
 read(){return this.#request('get')}
 change(payload){
  if(!payload||!allowed.has(payload.action)||!Number.isSafeInteger(payload.expected_revision)||payload.expected_revision<0||typeof payload.request_id!=='string'||!(/^[a-f0-9]{32}$/).test(payload.request_id))throw failure('invalid_input');
  return this.#request('change',payload);
 }
}
export function newRequestId(){
 if(!globalThis.crypto?.getRandomValues)throw failure('secure_random_unavailable');
 return Array.from(globalThis.crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
}
