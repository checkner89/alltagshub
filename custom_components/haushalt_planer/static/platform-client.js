// Shared transport for both localizations. No persistent secrets.
// Offline: only shopping adds and check-offs are queued, in memory, and sent with request ids once the
// connection is back, so a retry never applies twice. Nothing is written to browser storage.
// An injected adapter is a transport seam, not an authorization boundary.
export class HAPlatformAdapter {
    constructor(panel){this.panel=panel;}
    send(message){return this.panel.hass.callWS(message);}
    connection(){return this.panel.hass?.connection;}
    entityStates(domain){
        if(!/^[a-z][a-z0-9_]*$/.test(domain))return {};
        return Object.fromEntries(Object.entries(this.panel.hass?.states||{}).filter(([id])=>id.startsWith(domain+'.')));
    }
    timeZone(){return this.panel.hass?.config?.time_zone||'UTC';}
    supports(capability){return capability==='areas'||capability==='deviceLinks';}
}
export function platformCapabilities(adapter){
    const read=typeof adapter?.entityStates==='function';
    const available=domain=>read&&Object.values(adapter.entityStates(domain)||{}).some(s=>s&&s.state!=='unavailable');
    return Object.freeze({transport:typeof adapter?.send==='function',live:typeof adapter?.connection==='function'&&!!adapter.connection()?.subscribeMessage,calendar:available('calendar'),ai:available('ai_task'),nativeShopping:available('todo'),areas:adapter?.supports?.('areas')===true,deviceLinks:adapter?.supports?.('deviceLinks')===true});
}
export const PLATFORM_PROTOCOL=Object.freeze({min:1,max:1});
// Explicit compatibility probe; never treats API availability as authorization.
export function negotiatePlatformProtocol(status,supported=PLATFORM_PROTOCOL){
    const valid=range=>range&&Number.isSafeInteger(range.min)&&Number.isSafeInteger(range.max)&&range.min>=1&&range.max>=range.min;
    const failure=code=>Object.assign(Error(code),{code});
    if(!valid(supported))throw failure('invalid_client_protocol');
    if(!status||typeof status!=='object'||Array.isArray(status))throw failure('invalid_server_status');
    if(!Object.hasOwn(status,'protocol'))throw failure('protocol_unknown');
    if(!valid(status.protocol)||!Number.isSafeInteger(status.storage_schema)||status.storage_schema<1||typeof status.version!=='string'||!/^\d+\.\d+\.\d+$/.test(status.version))throw failure('invalid_server_status');
    const min=Math.max(supported.min,status.protocol.min),max=Math.min(supported.max,status.protocol.max);
    if(min>max)throw failure('protocol_incompatible');
    return Object.freeze({protocol:max,serverVersion:status.version,storageSchema:status.storage_schema,live:status.live===true});
}
export const MODULE_KEYS=Object.freeze(['tasks','shopping','recipes','pantry','meals','maintenance','family','finance','rewards','challenges','projects','ai','calendar','areas']);
export function effectiveModules(status,local={}){
    const modules=status?.modules;
    if(!modules||typeof modules!=='object'||Array.isArray(modules))throw Object.assign(Error('Invalid capability response'),{code:'invalid_capabilities'});
    return Object.freeze(Object.fromEntries(MODULE_KEYS.map(key=>[key,Object.hasOwn(modules,key)&&modules[key]===true&&local[key]!==false])));
}
export class PlatformClient {
    constructor(panel,adapter=new HAPlatformAdapter(panel)) {
        this.panel=panel; this.adapter=adapter; this.pending=new Map(); this.pendingScope=null; this.generation=0; this.unsubscribe=null;
        this.connection=null; this.subscriptionScope=null; this.starting=false; this.dirty=false; this.timer=null;
        this.status='polling'; this.recoveryEpoch=0; this.online=()=>this.reconnect(); this.offline=()=>this.setStatus('offline');
    }
    async request(type,payload,offlineMessage) {
        const p=this.panel;
        if(p.demoActive)throw Error('Demo is isolated');
        // Never submit a new request to a known-disconnected transport. In particular,
        // do not let an HA websocket library queue a private mutation until reconnect.
        if(!this.isOnline()){this.setStatus('offline');const queued=type==='change'&&this.enqueue(payload);if(queued)return queued;throw Object.assign(Error(offlineMessage||'Offline. Request not sent.'),{code:'offline'});}
        const scope=this.requestScope(),token=p.token||'';
        const current=()=>scope===this.requestScope()&&token===(p.token||'');
        const mutation=type==='change'&&payload?this.mutation(payload):{key:null,payload};
        payload=mutation.payload;
        try {
            const result=await this.adapter.send({type:'haushalt_planer/'+type,...(type==='get'&&p.weekStart?{week:p.weekStart}:{}),...(['get','lock'].includes(type)&&p.token?{token:p.token}:{}),...(p.accessSession?{session:p.accessSession}:{}),...(payload?{payload:{...payload,...(type==='change'&&p.token?{token:p.token}:{})}}:{})});
            if(!current())throw Error('Stale session');
            if(result?.access&&p.data?.access&&p.accessChanged(p.data.access,result.access)){const session=p.accessSession;p.accessPurge(result.access);p.accessSession=session;p.accessGate=null;}
            this.settle(mutation.key,null,mutation.payload?.request_id);
            return result;
        }catch(e){
            // A response from a previous user/permission epoch must not settle a new session's retry or purge its data.
            if(current()){
                this.settle(mutation.key,e,mutation.payload?.request_id);
                if(e?.code==='session_required'||type==='get'&&e?.code==='unauthorized'){p.accessPurge({role:'member',managed:true});await p.accessGateRefresh()}
            }
            throw e;
        }
    }
    async negotiateProtocol(supported=PLATFORM_PROTOCOL){return negotiatePlatformProtocol(await this.request('platform',{action:'status'}),supported);}
    async moduleCapabilities(){const local=this.capabilities();return effectiveModules(await this.request('platform',{action:'capabilities'}),{ai:local.ai,calendar:local.calendar,areas:local.areas});}
    capabilities(){return platformCapabilities(this.adapter);}
    entityStates(domain){return this.adapter.entityStates?.(domain)||{};}
    timeZone(){return this.adapter.timeZone?.()||'UTC';}
    isOnline(){return globalThis.navigator?.onLine!==false&&this.adapter.connection?.()?.connected!==false;}
    setStatus(value) {
        if(this.status===value)return;
        if(this.status==='offline'&&value!=='offline'&&this.isOnline())this.recoveryEpoch++;
        this.status=value;
        // Update status without destroying a focused form.
        const el=this.panel.shadowRoot?.querySelector('[data-platform-status]');
        if(el){el.textContent=this.panel.platformStatusLabel();el.dataset.state=value;}
    }
    start() {
        const p=this.panel,conn=this.adapter.connection?.();
        if(!p.isConnected||p.demoActive||!p.data?.access||p.accessGate||!conn?.subscribeMessage)return;
        if(globalThis.navigator?.onLine===false||conn.connected===false){this.setStatus('offline');return;}
        const scope=this.requestScope();
        if(this.connection===conn&&this.subscriptionScope===scope&&(this.starting||this.unsubscribe)){
            if(this.status==='offline'&&this.unsubscribe){this.setStatus('live');this.dirty=true;this.schedule();}
            return;
        }
        this.stop(this.subscriptionScope!==null&&this.subscriptionScope!==scope);this.connection=conn;this.subscriptionScope=scope;this.starting=true;
        const gen=++this.generation,epoch=p.accessEpoch,user=p.hass?.user?.id;
        const valid=()=>gen===this.generation&&epoch===p.accessEpoch&&user===p.hass?.user?.id&&scope===this.requestScope()&&p.isConnected&&!p.demoActive&&!p.accessGate;
        const connected=()=>globalThis.navigator?.onLine!==false&&conn.connected!==false;
        globalThis.addEventListener?.('online',this.online);globalThis.addEventListener?.('offline',this.offline);
        conn.addEventListener?.('ready',this.online);conn.addEventListener?.('disconnected',this.offline);
        const msg={type:'haushalt_planer/platform',payload:{action:'subscribe'},...(p.accessSession?{session:p.accessSession}:{})};
        Promise.resolve().then(()=>conn.subscribeMessage(event=>{if(valid()&&connected()&&event?.refresh){this.setStatus('live');this.dirty=true;this.schedule();}},msg)).then(cancel=>{
            if(!valid()){cancel?.();return}this.unsubscribe=cancel;this.starting=false;this.setStatus(connected()?'live':'offline');
        }).catch(()=>{if(valid()){this.starting=false;this.setStatus(connected()?'polling':'offline')}});
    }
    stop(clear=true) {
        ++this.generation;clearTimeout(this.timer);this.timer=null;
        const cancel=this.unsubscribe;this.unsubscribe=null;this.starting=false;
        if(cancel)Promise.resolve().then(()=>cancel()).catch(()=>{});
        this.connection?.removeEventListener?.('ready',this.online);
        this.connection?.removeEventListener?.('disconnected',this.offline);
        globalThis.removeEventListener?.('online',this.online);globalThis.removeEventListener?.('offline',this.offline);
        this.connection=null;this.subscriptionScope=null;this.dirty=false;if(clear){this.pending.clear();this.pendingScope=null;this.queue=[];this.queueScope=null;this.queueRejected=0;}this.setStatus('polling');
    }
    reconnect() {
        const p=this.panel,conn=this.adapter.connection?.();
        if(!p.isConnected||p.demoActive||!p.data?.access||p.accessGate)return;
        if(globalThis.navigator?.onLine===false||conn?.connected===false){this.setStatus('offline');return;}
        if(this.queue?.length)void this.drain();
        // HA's websocket client restores its existing subscription after reconnect.
        this.setStatus(this.connection===conn&&this.unsubscribe?'live':'polling');
        this.start();this.dirty=true;this.schedule();
    }
    schedule() {
        if(this.timer!==null)return;
        this.timer=setTimeout(()=>{this.timer=null;this.flush();},250);
    }
    flush() {
        const p=this.panel;
        if(!this.dirty||p.isConnected===false||globalThis.navigator?.onLine===false||this.adapter.connection?.()?.connected===false||p.demoActive||p.accessGate||p.accessAdmin||p.accessPersonal||p.platformPanel||p.ownerDocument?.hidden||p.busy||p.activeDialog||p.accessWorking)return;
        if(!p.data?.access?.restricted&&!p.canAutoRefresh())return;
        if(p.data?.access?.restricted&&p.shadowRoot.activeElement)return;
        if(['family','finance'].includes(p.tab))return;
        if(p.tab==='shopping'&&p.shoppingSource!=='local')return;
        this.dirty=false;p.load(true);
    }
    // Offline queue for the shopping list (AH-027).
    enqueue(payload){
        const p=this.panel,scope=this.requestScope();
        if(!payload||!['shopping_add','shopping_toggle'].includes(payload.action)||!p.data?.access||!Array.isArray(p.data.shopping)||!globalThis.crypto?.getRandomValues)return null;
        if(this.queueScope!==scope){this.queue=[];this.queueScope=scope;this.queueRejected=0;}
        this.queue=this.queue||[];
        if(this.queue.length>=100)return null;
        const id=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
        const data={...p.data,shopping:p.data.shopping.map(x=>({...x}))};
        if(payload.action==='shopping_add'){
            const list_id=p.data.access.role==='guest'?(p.data.access.guest_list_id||''):(payload.list_id||'');
            data.shopping.push({id:'pending-'+id,name:String(payload.name||''),quantity:String(payload.quantity||''),category:payload.category||'other',note:payload.note||'',list_id,custom_category:payload.custom_category||'',done:false,pending:true});
            this.queue.push({payload:{...payload,list_id,request_id:id},temp:'pending-'+id});
        }else{
            const item=data.shopping.find(x=>x.id===payload.id);if(!item)return null;
            const prior=this.queue.find(q=>q.payload.action==='shopping_toggle'&&q.payload.id===payload.id);
            const base=prior?.payload.offline_base||{done:item.done===true,name:String(item.name||''),quantity:String(item.quantity||'')};
            item.done=payload.done===true;
            const added=this.queue.findIndex(q=>q.temp===payload.id);
            // Added and checked off before the connection came back: nothing to send.
            if(added>=0&&item.done){this.queue.splice(added,1);data.shopping=data.shopping.filter(x=>x.id!==payload.id);}
            else if(added<0){this.queue=this.queue.filter(q=>!(q.payload.action==='shopping_toggle'&&q.payload.id===payload.id));if(item.done!==base.done)this.queue.push({payload:{action:'shopping_toggle',id:payload.id,done:item.done,request_id:id,offline_base:base}});}
        }
        return data;
    }
    pendingCount(){return this.queueScope===this.requestScope()?(this.queue||[]).length:0;}
    rejectedCount(){return this.queueScope===this.requestScope()?(this.queueRejected||0):0;}
    async drain(){
        const p=this.panel;if(this.draining||!this.queue?.length||!this.isOnline()||this.queueScope!==this.requestScope())return;
        this.draining=true;const scope=this.queueScope,queue=this.queue;let sent=0;
        try{
            while(queue.length&&this.queue===queue&&this.isOnline()&&scope===this.requestScope()){
                const next=queue[0];
                try{await this.adapter.send({type:'haushalt_planer/change',...(p.accessSession?{session:p.accessSession}:{}),payload:next.payload});sent++}
                catch(e){if(!this.isOnline()||!e?.code)break;if(scope!==this.requestScope()||this.queue!==queue)break;this.queueRejected=(this.queueRejected||0)+1;}
                if(scope!==this.requestScope()||this.queue!==queue)break;
                queue.shift();
            }
        }finally{this.draining=false;if(scope===this.requestScope()&&this.queue===queue&&(sent||!queue.length||this.queueRejected)){try{await p.load(true)}catch(_){}p.render?.()}}
    }
    requestScope(){const p=this.panel;return JSON.stringify([p.accessEpoch,p.hass?.user?.id,p.hass?.user?.is_admin===true,p.accessSession||'']);}
    mutation(payload) {
        const p=this.panel,scope=this.requestScope();
        if(this.pendingScope!==scope){this.pending.clear();this.pendingScope=scope;}
        // Explicit retry only, for a small allowlist. No credentials or private data.
        if(!p.data?.access||!['shopping_add','shopping_toggle','toggle'].includes(payload.action)||!globalThis.crypto?.getRandomValues)return {payload,key:null};
        const key=JSON.stringify(payload),now=Date.now();
        for(const [k,v] of this.pending)if(now-v.at>300000)this.pending.delete(k);
        let row=this.pending.get(key);
        if(!row){
            const request_id=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
            row={at:now,request_id,...(payload.action!=='shopping_add'&&Number.isInteger(p.data.revision)?{expected_revision:p.data.revision}:{})};
            this.pending.set(key,row);
            while(this.pending.size>20)this.pending.delete(this.pending.keys().next().value);
        }
        const {at,...fields}=row;
        return {key,payload:{...payload,...fields}};
    }
    settle(key,error=null,requestId=null) {
        if(!key||requestId&&this.pending.get(key)?.request_id!==requestId)return;
        if(!error||['invalid_input','unauthorized','session_required','conflict','not_ready'].includes(error?.code))this.pending.delete(key);
        if(error?.code==='conflict'){this.dirty=true;this.schedule();}
        else if(error&&!error.code)this.setStatus(this.isOnline()?'polling':'offline');
    }
}
