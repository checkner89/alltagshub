// Prototype transport contract, separate from HA UI and authentication.
// A trusted host supplies a bridge. No network URL, persistent secrets or queue.
const allowed=new Set(['shopping_add','shopping_add_many','shopping_edit','shopping_toggle','shopping_delete','shopping_clear']);
const failure=code=>Object.assign(Error(code),{code});
export class StandaloneClient {
 #bridge; #session; #generation=0; #revision=null; #draft=null; #draftBusy=false;
 constructor(bridge,session){
  if(typeof bridge?.request!=='function'||typeof bridge?.online!=='function'||typeof session!=='string'||!session)throw failure('invalid_transport');
  this.#bridge=bridge;this.#session=session;
 }
 close(){this.#generation++;this.#session=null;this.#revision=null;this.#draft=null;this.#draftBusy=false}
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
 async read(){const generation=this.#generation;const data=await this.#request('get');if(generation!==this.#generation)throw failure('stale_session');if(!Number.isSafeInteger(data?.revision)||data.revision<0)throw failure('invalid_snapshot');this.#revision=data.revision;return data}
 // In-memory offline draft, scoped to this client. Only an addition is supported.
 // No device persistence, automatic replay or cross-account transfer.
 stageShoppingAdd(name,quantity=''){
  if(!this.#session)throw failure('session_required');
  if(this.#draft||this.#draftBusy)throw failure('draft_exists');
  if(!Number.isSafeInteger(this.#revision))throw failure('snapshot_required');
  if(typeof name!=='string'||!name.trim()||Array.from(name.trim()).length>120||
     typeof quantity!=='string'||Array.from(quantity.trim()).length>60)throw failure('invalid_input');
  this.#draft={name:name.trim(),quantity:quantity.trim(),revision:this.#revision,state:'pending'};
  return this.shoppingDraft();
 }
 shoppingDraft(){return this.#draft?Object.freeze({...this.#draft}):null}
 discardShoppingDraft(){
  if(this.#draftBusy)throw failure('draft_busy');
  this.#draft=null;
 }
 async reviewShoppingDraft(){
  if(!this.#draft||this.#draftBusy)throw failure('draft_unavailable');
  const draft=this.#draft;this.#draftBusy=true;
  try{
   const data=await this.read();
   if(this.#draft!==draft)throw failure('stale_session');
   draft.reviewedRevision=data.revision;
   if(draft.state!=='uncertain')draft.state=data.revision===draft.revision?'ready':'conflict';
   return this.shoppingDraft();
  }finally{this.#draftBusy=false}
 }
 // Call only after displaying the conflict and receiving explicit user approval.
 rebaseShoppingDraft(reviewedRevision){
  const draft=this.#draft;
  if(this.#draftBusy||!draft||draft.state!=='conflict'||reviewedRevision!==draft.reviewedRevision||reviewedRevision!==this.#revision)throw failure('review_required');
  draft.revision=reviewedRevision;draft.state='pending';delete draft.reviewedRevision;return this.shoppingDraft();
 }
 async commitShoppingDraft(reviewedRevision){
  const draft=this.#draft;
  if(this.#draftBusy||!draft||draft.state!=='ready'||reviewedRevision!==draft.reviewedRevision||reviewedRevision!==draft.revision||
     reviewedRevision!==this.#revision)throw failure('review_required');
  if(this.#bridge.online()!==true)throw failure('offline');
  const requestId=newRequestId();
  this.#draftBusy=true;
  try{
   const data=await this.change({action:'shopping_add',name:draft.name,quantity:draft.quantity,
    expected_revision:draft.revision,request_id:requestId});
   if(this.#draft!==draft)throw failure('stale_session');
   if(!Number.isSafeInteger(data?.revision)||data.revision<=draft.revision)throw failure('invalid_snapshot');
   this.#revision=data.revision;this.#draft=null;return data;
  }catch(error){
   // A missing acknowledgement may mean that the server wrote successfully.
   // Preserve the draft for manual reconciliation; never silently retry or rebase it.
   if(this.#draft===draft)draft.state=error?.code==='conflict'?'conflict':'uncertain';
   throw error;
  }finally{this.#draftBusy=false}
 }
 change(payload){
  if(!payload||!allowed.has(payload.action)||!Number.isSafeInteger(payload.expected_revision)||payload.expected_revision<0||typeof payload.request_id!=='string'||!(/^[a-f0-9]{32}$/).test(payload.request_id))throw failure('invalid_input');
  return this.#request('change',payload);
 }
}
export function newRequestId(){
 if(!globalThis.crypto?.getRandomValues)throw failure('secure_random_unavailable');
 return Array.from(globalThis.crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
}
