// Shared transport for both localizations. No offline writes or persistent secrets.
// An injected adapter is a transport seam, not an authorization boundary.
export function normalizeEntityStates(value,domain){
    if(!/^[a-z][a-z0-9_]*$/.test(domain)||!value||typeof value!=='object')return {};
    return Object.fromEntries(Object.entries(value).filter(([id,state])=>id.startsWith(domain+'.')&&/^[a-z][a-z0-9_]*\.[a-z0-9_]+$/.test(id)&&state&&typeof state==='object'&&typeof state.state==='string').map(([id,state])=>[id,{...state,entity_id:id,attributes:state.attributes&&typeof state.attributes==='object'?{...state.attributes}:{}}]));
}
export class HAPlatformAdapter {
    constructor(panel){this.panel=panel;}
    send(message){return this.panel.hass.callWS(message);}
    connection(){return this.panel.hass?.connection;}
    entityStates(domain){
        if(!/^[a-z][a-z0-9_]*$/.test(domain))return {};
        return normalizeEntityStates(this.panel.hass?.states,domain);
    }
    serviceNames(domain){return Object.keys(this.panel.hass?.services?.[domain]||{});}
    timeZone(){return this.panel.hass?.config?.time_zone||'UTC';}
    supports(capability){return capability==='areas'||capability==='deviceLinks';}
}
export function platformCapabilities(adapter){
    const read=typeof adapter?.entityStates==='function';
    const available=domain=>read&&Object.values(adapter.entityStates(domain)||{}).some(s=>s&&s.state!=='unavailable');
    return Object.freeze({transport:typeof adapter?.send==='function',live:typeof adapter?.connection==='function'&&!!adapter.connection()?.subscribeMessage,calendar:available('calendar'),ai:available('ai_task'),nativeShopping:available('todo'),areas:adapter?.supports?.('areas')===true,deviceLinks:adapter?.supports?.('deviceLinks')===true});
}
export const CLIENT_PROTOCOL=1;
// Protocol and storage versions are different contracts. Legacy servers can
// still be used by the HA frontend, but are not advertised as Connect-ready.
export function protocolCompatibility(status,client=CLIENT_PROTOCOL){
    const p=status?.protocol;
    if(!p)return 'legacy';
    if(!Number.isSafeInteger(client)||client<1||!Number.isSafeInteger(p.minimum)||!Number.isSafeInteger(p.maximum)||p.minimum<1||p.minimum>p.maximum)return 'invalid';
    return client>=p.minimum&&client<=p.maximum?'compatible':'incompatible';
}
export class PlatformClient {
    constructor(panel,adapter=new HAPlatformAdapter(panel)) {
        this.panel=panel; this.adapter=adapter; this.pending=new Map(); this.generation=0; this.unsubscribe=null;
        this.connection=null; this.starting=false; this.dirty=false; this.timer=null;
        this.status='polling'; this.online=()=>this.reconnect(); this.offline=()=>this.setStatus('offline');
    }
    async request(type,payload,offlineMessage) {
        const p=this.panel;
        if(p.demoActive)throw Error('Demo is isolated');
        if(type==='change'&&globalThis.navigator?.onLine===false)throw Error(offlineMessage);
        const epoch=p.accessEpoch,user=p.hass?.user?.id;
        const mutation=type==='change'&&payload?this.mutation(payload):{key:null,payload};
        payload=mutation.payload;
        try {
            const result=await this.adapter.send({type:'haushalt_planer/'+type,...(type==='get'&&p.weekStart?{week:p.weekStart}:{}),...(['get','lock'].includes(type)&&p.token?{token:p.token}:{}),...(p.accessSession?{session:p.accessSession}:{}),...(payload?{payload:{...payload,...(type==='change'&&p.token?{token:p.token}:{})}}:{})});
            if(epoch!==p.accessEpoch||user!==p.hass?.user?.id)throw Error('Stale session');
            if(result?.access&&p.data?.access&&p.accessChanged(p.data.access,result.access)){const session=p.accessSession;p.accessPurge(result.access);p.accessSession=session;p.accessGate=null;}
            this.settle(mutation.key);
            return result;
        }catch(e){
            this.settle(mutation.key,e);
            if(epoch===p.accessEpoch&&(e?.code==='session_required'||type==='get'&&e?.code==='unauthorized')){p.accessPurge({role:'member',managed:true});await p.accessGateRefresh()}
            throw e;
        }
    }
    capabilities(){return platformCapabilities(this.adapter);}
    compatibility(status){return protocolCompatibility(status);}
    entityStates(domain){return normalizeEntityStates(this.adapter.entityStates?.(domain),domain);}
    entityState(id){if(typeof id!=='string'||!id.includes('.'))return undefined;return this.entityStates(id.split('.')[0])[id];}
    entities(domains){return [...new Set(domains)].flatMap(domain=>Object.values(this.entityStates(domain)));}
    serviceNames(domain){return /^[a-z][a-z0-9_]*$/.test(domain)?(this.adapter.serviceNames?.(domain)||[]).filter(x=>typeof x==='string'&&/^[a-z0-9_]+$/.test(x)):[];}
    timeZone(){return this.adapter.timeZone?.()||'UTC';}
    async handshake(){const report=await this.request('platform',{action:'status'});return {compatibility:protocolCompatibility(report),version:typeof report?.version==='string'?report.version:'',protocol:report?.protocol,storage_schema:report?.storage_schema};}
    async nativeService(domain,service,entity,data={},response=false){
        const p=this.panel,allowed={calendar:['get_events'],todo:['get_items','add_item','update_item','remove_item']};
        if(p.demoActive||p.data?.access?.restricted||p.accessGate||!Object.hasOwn(allowed,domain)||!allowed[domain].includes(service)||typeof entity!=='string'||!entity.startsWith(domain+'.')||!this.entityState(entity))throw Error('Native service unavailable');
        if(globalThis.navigator?.onLine===false)throw Error('Offline');
        const epoch=p.accessEpoch,user=p.hass?.user?.id;
        const result=await this.adapter.send({type:'call_service',domain,service,service_data:data,target:{entity_id:entity},...(response?{return_response:true}:{})});
        if(epoch!==p.accessEpoch||user!==p.hass?.user?.id||p.data?.access?.restricted||p.accessGate)throw Error('Stale session');
        return result;
    }
    setStatus(value) {
        if(this.status===value)return;
        this.status=value;
        // Update status without destroying a focused form.
        const el=this.panel.shadowRoot?.querySelector('[data-platform-status]');
        if(el){el.textContent=this.panel.platformStatusLabel();el.dataset.state=value;}
    }
    start() {
        const p=this.panel,conn=this.adapter.connection?.();
        if(!p.isConnected||p.demoActive||!p.data?.access||p.accessGate||!conn?.subscribeMessage)return;
        if(this.connection===conn&&(this.starting||this.unsubscribe))return;
        if(globalThis.navigator?.onLine===false||conn.connected===false){this.setStatus('offline');return;}
        this.stop(false);this.connection=conn;this.starting=true;
        const gen=++this.generation,epoch=p.accessEpoch,user=p.hass?.user?.id;
        const valid=()=>gen===this.generation&&epoch===p.accessEpoch&&user===p.hass?.user?.id&&p.isConnected;
        globalThis.addEventListener?.('online',this.online);globalThis.addEventListener?.('offline',this.offline);
        conn.addEventListener?.('ready',this.online);conn.addEventListener?.('disconnected',this.offline);
        const msg={type:'haushalt_planer/platform',payload:{action:'subscribe'},...(p.accessSession?{session:p.accessSession}:{})};
        Promise.resolve().then(()=>conn.subscribeMessage(event=>{if(valid()&&event?.refresh){this.setStatus('live');this.dirty=true;this.schedule();}},msg)).then(cancel=>{
            if(!valid()){cancel?.();return}this.unsubscribe=cancel;this.starting=false;this.setStatus('live');
        }).catch(()=>{if(valid()){this.starting=false;this.setStatus(globalThis.navigator?.onLine===false?'offline':'polling')}});
    }
    stop(clear=true) {
        ++this.generation;clearTimeout(this.timer);this.timer=null;
        const cancel=this.unsubscribe;this.unsubscribe=null;this.starting=false;
        if(cancel)Promise.resolve().then(()=>cancel()).catch(()=>{});
        this.connection?.removeEventListener?.('ready',this.online);
        this.connection?.removeEventListener?.('disconnected',this.offline);
        globalThis.removeEventListener?.('online',this.online);globalThis.removeEventListener?.('offline',this.offline);
        this.connection=null;this.dirty=false;if(clear)this.pending.clear();this.setStatus('polling');
    }
    reconnect() {
        this.setStatus('polling');this.start();this.dirty=true;this.schedule();
    }
    schedule() {
        if(this.timer!==null)return;
        this.timer=setTimeout(()=>{this.timer=null;this.flush();},250);
    }
    flush() {
        const p=this.panel;
        if(!this.dirty||globalThis.navigator?.onLine===false||this.adapter.connection?.()?.connected===false||p.demoActive||p.accessGate||p.accessAdmin||p.accessPersonal||p.platformPanel||p.ownerDocument?.hidden||p.busy||p.activeDialog||p.accessWorking)return;
        if(!p.data?.access?.restricted&&!p.canAutoRefresh())return;
        if(p.data?.access?.restricted&&p.shadowRoot.activeElement)return;
        if(['family','finance'].includes(p.tab))return;
        if(p.tab==='shopping'&&p.shoppingSource!=='local')return;
        this.dirty=false;p.load(true);
    }
    mutation(payload) {
        const p=this.panel;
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
    settle(key,error=null) {
        if(!key)return;
        if(!error||['invalid_input','unauthorized','session_required','conflict','not_ready'].includes(error?.code))this.pending.delete(key);
        if(error?.code==='conflict'){this.dirty=true;this.schedule();}
        else if(error&&!error.code)this.setStatus(globalThis.navigator?.onLine===false?'offline':'polling');
    }
}
