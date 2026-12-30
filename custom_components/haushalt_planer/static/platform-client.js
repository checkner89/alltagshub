import {sendFirst} from './early-data.js?v=0.93.0-beta.7';
import {ShoppingOutbox,shoppingScope} from './shopping-outbox.js?v=0.93.0-beta.7';
import {TaskOutbox,taskScope,instantTick} from './task-outbox.js?v=0.93.0-beta.7';
// What this device may keep and send later. Each kind has its own queue, so one never holds up the other.
const BOXES={shopping:[ShoppingOutbox,shoppingScope,['shopping_add','shopping_toggle']],tasks:[TaskOutbox,taskScope,['toggle']]},KINDS=Object.keys(BOXES);
// An injected adapter is a transport seam, not an authorization boundary.
export class HAPlatformAdapter {
    constructor(panel){this.panel=panel;}
    send(message){const hass=this.panel.hass;return sendFirst(hass.connection,message,m=>hass.callWS(m));}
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
        this.connection=null; this.boxes={}; this.subscriptionScope=null; this.starting=false; this.dirty=false; this.timer=null;
        this.status='polling'; this.recoveryEpoch=0; this.away=0; this.seen=0; this.wake=null; this.calm=null; this.clock=0; this.confirmed=[]; this.drainAt=0; this.failures=0; this.retry=null; this.late=null; this.lateShown=false; this.online=()=>this.reconnect(); this.offline=()=>this.setStatus('offline');
    }
    async request(type,payload,offlineMessage) {
        const p=this.panel;
        if(p.demoActive)throw Error('Demo is isolated');
        // Never submit a new request to a known-disconnected transport. In particular,
        // do not let an HA websocket library queue a private mutation until reconnect.
        if(type==='change'&&payload?.action==='shopping_toggle'&&this.isOnline()){
            const shown=this.toggleShopping(payload);
            if(shown)return shown;
        }else if(type==='change'&&this.pendingCount('shopping')&&payload?.action?.startsWith('shopping_')&&this.isOnline()){
            await this.drain();
            const queued=this.pendingCount('shopping')&&payload.action==='shopping_add'&&this.enqueue(payload);
            if(queued)return queued;
            if(this.pendingCount('shopping'))throw Error(this.queueMessage('Bitte zuerst die Synchronisierung abwarten.','Wait for the pending changes to sync.'));
        }
        if(!this.isOnline()){this.setStatus('offline');const queued=type==='change'&&this.enqueue(payload);if(queued)return queued;throw Object.assign(Error(offlineMessage||'Offline. Request not sent.'),{code:'offline'});}
        const scope=this.requestScope(),token=p.token||'',began=this.clock;
        const current=()=>scope===this.requestScope()&&token===(p.token||'');
        const mutation=type==='change'&&payload?this.mutation(payload):{key:null,payload};
        payload=mutation.payload;
        try {
            const result=await this.adapter.send({type:'haushalt_planer/'+type,...(type==='get'&&p.weekStart?{week:p.weekStart}:{}),...(['get','lock'].includes(type)&&p.token?{token:p.token}:{}),...(p.accessSession?{session:p.accessSession}:{}),...(payload?{payload:{...payload,...(type==='change'&&p.token?{token:p.token}:{})}}:{})});
            if(!current())throw Error('Stale session');
            if(result?.access&&p.data?.access&&p.accessChanged(p.data.access,result.access)){const session=p.accessSession;p.accessPurge(result.access);p.accessSession=session;p.accessGate=null;}
            this.settle(mutation.key,null,mutation.payload?.request_id);
            if(!result?.access)return result;
            // An answer that was on its way before a tap must not undo it on the screen.
            const later=this.confirmed.filter(x=>x.at>began).map(x=>({...x,at:x.time}));
            return KINDS.reduce((data,kind)=>Array.isArray(data[kind==='tasks'?'rows':'shopping'])&&this.currentOutbox(kind)?.project(data,later)||data,result);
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
        if(!p.isConnected||p.demoActive||!p.data?.access||p.accessGate)return;
        if(this.subscriptionScope!==null&&this.subscriptionScope!==this.requestScope())this.stop();
        if(!this.draining){
            const waiting=KINDS.map(kind=>this.restore(kind)).filter(box=>box?.rows.length);
            for(const box of waiting)p.data=box.project(p.data);
            if(waiting.length&&this.isOnline()&&Date.now()>=this.drainAt)void this.drain();
        }
        if(!conn?.subscribeMessage)return;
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
        const msg={type:'haushalt_planer/platform',payload:{action:'subscribe',...(Number.isSafeInteger(p.data.revision)?{revision:p.data.revision}:{})},...(p.accessSession?{session:p.accessSession}:{})};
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
        clearTimeout(this.wake);this.away=0;this.calm=null;globalThis.removeEventListener?.('online',this.online);globalThis.removeEventListener?.('offline',this.offline);
        this.connection=null;this.subscriptionScope=null;this.dirty=false;if(clear){this.pending.clear();this.pendingScope=null;this.boxes={};this.confirmed=[];}clearTimeout(this.retry);clearTimeout(this.late);this.setStatus('polling');
    }
    reconnect() {
        const p=this.panel,conn=this.adapter.connection?.();
        if(!p.isConnected||p.demoActive||!p.data?.access||p.accessGate)return;
        if(globalThis.navigator?.onLine===false||conn?.connected===false){this.setStatus('offline');return;}
        // HA's websocket client restores its existing subscription after reconnect.
        this.setStatus(this.connection===conn&&this.unsubscribe?'live':'polling');
        this.drainAt=0;this.start();this.dirty=true;this.schedule();
    }
    // Right after the phone wakes up the connection is often a moment away. A refresh nobody asked for then
    // shows no error: it is repeated, and only when the connection stays away does the page say so.
    waitOut(error) {
        const p=this.panel;
        if(error?.code!=='offline'&&error?.code!==3||!p.data)return false;
        // The time the phone slept or showed something else does not count as waiting.
        const awake=()=>{const now=Date.now();if(!this.away||this.calm===null&&(p.ownerDocument?.hidden||now-this.seen>5000))this.away=now;this.seen=now;};
        awake();clearTimeout(this.wake);
        const look=()=>{
            if(p.isConnected===false||!this.away)return;
            awake();
            const free=!p.ownerDocument?.hidden&&!p.busy&&!p.demoActive&&!p.activeDialog&&(p.data?.access?.restricted?!p.shadowRoot.activeElement:p.canAutoRefresh());
            if(free&&this.isOnline()){this.away=0;this.calm=null;p.load(true);return;}
            const text=this.queueMessage('Keine Verbindung zu Home Assistant. Du siehst den letzten Stand.','No connection to Home Assistant. You see the last known state.');
            if(free&&this.calm===null&&Date.now()-this.away>=8000&&!this.isOnline()&&!p.error){p.error=this.calm=text;p.render();}
            this.wake=setTimeout(look,1500);
        };
        this.wake=setTimeout(look,1500);return true;
    }
    schedule(wait=250) {
        if(this.timer!==null)return;
        this.timer=setTimeout(()=>{this.timer=null;this.flush();},wait);
    }
    flush() {
        const p=this.panel;
        // While taps are being sent, one refresh at the end is enough.
        if(!this.dirty||this.draining||p.isConnected===false||globalThis.navigator?.onLine===false||this.adapter.connection?.()?.connected===false||p.demoActive||p.accessGate||p.accessAdmin||p.accessPersonal||p.platformPanel||p.ownerDocument?.hidden||p.busy||p.activeDialog||p.accessWorking)return;
        if(!p.data?.access?.restricted&&!p.canAutoRefresh())return;
        if(p.data?.access?.restricted&&p.shadowRoot.activeElement)return;
        if(['family','finance'].includes(p.tab))return;
        if(p.tab==='shopping'&&p.shoppingSource!=='local')return;
        this.dirty=false;p.load(true);
    }
    queueMessage(de,en){return String(this.panel.hass?.locale?.language||this.panel.hass?.language||'en').startsWith('de')?de:en;}
    get outbox(){return this.boxes.shopping?.box||null;}
    currentOutbox(kind='shopping'){
        const kept=this.boxes[kind];
        return kept&&kept.scope===this.requestScope()&&kept.box.scope===BOXES[kind][1](this.panel)?kept.box:null;
    }
    restore(kind='shopping'){
        const [Box,scopeOf]=BOXES[kind],key=scopeOf(this.panel);
        if(!key){delete this.boxes[kind];return null;}
        if(!this.currentOutbox(kind))this.boxes[kind]={box:new Box(this.panel,key),scope:this.requestScope()};
        else this.boxes[kind].box.read();
        return this.boxes[kind].box;
    }
    enqueue(payload){
        const kind=KINDS.find(x=>BOXES[x][2].includes(payload?.action));
        if(!kind||!globalThis.crypto?.getRandomValues||kind==='tasks'&&!instantTick(this.panel.data,payload))return null;
        const box=this.restore(kind);
        if(!box)return null;
        const data=box.enqueue(payload);
        if(!data&&box.full)throw Error(this.queueMessage('Das ist noch nicht gespeichert. Ohne Verbindung können höchstens 100 Änderungen warten. Sie werden übertragen, sobald du wieder verbunden bist. Danach geht es weiter.','This is not saved yet. Without a connection, at most 100 changes can wait. They are sent as soon as you are connected again. After that you can go on.'));
        if(!data)throw Error(this.queueMessage('Offline nicht gespeichert. Speicherplatz, Artikel und Warteschlange prüfen.','Not saved offline. Check storage space, item and pending changes.'));
        return data;
    }
    /** Shows a tick at once and sends it in the background. Null when this device cannot keep it safe. */
    toggleShopping(payload){return this.tick({...payload,action:'shopping_toggle'});}
    toggleTask(payload){return this.tick({...payload,action:'toggle'});}
    tick(payload){
        let data=null;
        try{data=this.enqueue(payload);}catch{return null;}
        if(data&&this.isOnline()){
            this.watchLate();
            // After a failed attempt the retry decides when to try again.
            if(Date.now()>=this.drainAt)void this.drain(true);
        }
        return data;
    }
    /** Pending changes are only worth a notice when they take long. */
    pendingLate(){return !!this.pendingCount()&&(!this.isOnline()||this.lateShown);}
    watchLate(){
        if(this.lateShown)return;
        clearTimeout(this.late);
        this.late=setTimeout(()=>{if(this.pendingCount()){this.lateShown=true;this.redraw();}},4000);
        this.late?.unref?.();
    }
    redraw(){const p=this.panel;if(p.isConnected!==false&&!p.hasActiveEditor?.()&&!p.activeDialog)p.render?.();}
    sum(kind,part){return (kind?[kind]:KINDS).reduce((n,x)=>n+(this.currentOutbox(x)?.[part].length||0),0);}
    /** The list cannot take another change without a connection. */
    queueFull(kind='shopping'){return !this.isOnline()&&!!this.currentOutbox(kind)?.full;}
    pendingCount(kind){return this.sum(kind,'rows');}
    rejectedCount(kind){return this.sum(kind,'rejected');}
    dismissRejected(kind='shopping'){
        const box=this.currentOutbox(kind);
        for(const row of box?.rejected||[])box.write(row,true);
    }
    /** Sends what waits, in order. `calm` leaves the refresh for the moment when nobody taps any more. */
    drain(calm=false){
        if(!this.draining){
            if(!this.pendingCount()||!this.isOnline())return Promise.resolve();
            this.draining=this.sendPending(calm).then(emptied=>{
                this.draining=null;
                // A tap during the refresh at the end came too late for the round before.
                if(emptied&&this.pendingCount())void this.drain(true);
            },()=>{this.draining=null;});
        }
        return this.draining;
    }
    async deliver(payload){
        const p=this.panel;let timer;
        // A dead connection often looks alive for minutes. The same id makes another attempt safe.
        const limit=new Promise((_,no)=>{timer=setTimeout(()=>no(Error('No answer')),20000);timer?.unref?.();});
        try{return await Promise.race([this.adapter.send({type:'haushalt_planer/change',...(p.accessSession?{session:p.accessSession}:{}),payload:{...payload,brief:true}}),limit]);}
        finally{clearTimeout(timer);}
    }
    async sendPending(calm){
        const p=this.panel,scope=this.requestScope(),same=()=>scope===this.requestScope();
        const boxes=KINDS.map(kind=>[kind,this.currentOutbox(kind)]).filter(([,box])=>box?.rows.length);
        let changed=false,sessionExpired=false,anyRejected=false,failed=false,emptied=true;
        const send=async(kind,box)=>{
            const current=()=>this.currentOutbox(kind)===box;
            let done=false;
            while(current()&&this.isOnline()){
                box.read();
                const row=box.rows[0];
                if(!row){done=true;break;}
                box.mark(row);
                let rejected=false;
                try{
                    await this.deliver(row.payload);
                }catch(e){
                    if(!current()||!this.isOnline())break;
                    if(e?.code==='session_required'){sessionExpired=true;break;}
                    if(!['conflict','invalid_input','unauthorized'].includes(e?.code)){failed=true;break;}
                    rejected=anyRejected=true;p.tickStop?.();
                }
                if(!current()||!box.settle(row,rejected))break;
                if(!rejected&&row.payload.action!=='shopping_add')this.confirmed=[...this.confirmed.slice(-99),{payload:row.payload,at:++this.clock,time:row.at}];
                changed=true;
            }
            if(!done)emptied=false;
        };
        try{
            const locks=globalThis.navigator?.locks;
            for(const [kind,box] of boxes){
                if(failed||sessionExpired){emptied=false;break;}
                if(locks)await locks.request(box.scope,()=>send(kind,box));
                else await send(kind,box);
            }
        }finally{
            this.failures=failed?this.failures+1:0;
            this.drainAt=failed?Date.now()+Math.min(60000,2000*2**this.failures):0;
            clearTimeout(this.retry);
            if(failed){this.retry=setTimeout(()=>{this.drainAt=0;void this.drain(true);},this.drainAt-Date.now());this.retry?.unref?.();}
            try{
                if(same()&&sessionExpired){
                    p.accessPurge({role:'member',managed:true});await p.accessGateRefresh();
                }else if(same()&&(changed||!this.pendingCount())){
                    if(!this.pendingCount()){
                        clearTimeout(this.late);
                        if(this.lateShown){this.lateShown=false;this.redraw();}
                    }
                    if(p.busy||p.activeDialog||calm&&!anyRejected){this.dirty=true;clearTimeout(this.timer);this.timer=null;this.schedule(calm?1500:250);}
                    else{this.dirty=false;await p.load(true);}
                }
            }catch{this.dirty=true;}
        }
        return emptied;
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
