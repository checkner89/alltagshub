// One record per change so another tab never overwrites unrelated entries.
// Never serialize a request envelope, panel snapshot or access session.
const LIMIT=100;
const categories=new Set('produce bakery dairy meat pantry frozen drinks household pets other'.split(' '));
function field(value='',max=100,required=false){
    if(typeof value!=='string'||value.length>max||required&&!value.trim())throw Error('Invalid field');
    return value;
}
export function newRequestId(){return Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');}
/** Where the waiting changes of this account are kept on the device. Null when it must not keep any. */
export function outboxScope(panel,kind,roles){
    const user=panel.hass?.user,a=panel.data?.access;
    if(!user?.id||!a||panel.demoActive||panel.accessGate||panel.isConnected===false||!roles.includes(a.role))return null;
    return 'alltagshub:'+kind+':v1:'+JSON.stringify([user.id,user.is_admin===true,a.role,
        a.managed===true,a.person_id||'',a.guest_list_id||''])+':';
}
export function shoppingScope(panel){
    if(!Array.isArray(panel.data?.shopping)||panel.data.preferences?.shopping_enabled===false)return null;
    return outboxScope(panel,'shopping',['member','admin','guest','child','legacy','kiosk']);
}
function clean(p,access){
    const {action,request_id}=p;
    if(!/^[a-f0-9]{32}$/.test(field(request_id,32,true))||
        Array.isArray(access.actions)&&!access.actions.includes(action))throw Error('Invalid action');
    if(action==='shopping_add'){
        const list_id=field(p.list_id),category=field(p.category??'other',20);
        if(!categories.has(category)||access.role==='guest'&&list_id!==(access.guest_list_id||''))throw Error('Invalid list');
        return {action,request_id,list_id,category,name:field(p.name,120,true),quantity:field(p.quantity,60),
            note:field(p.note,500),custom_category:field(p.custom_category,80),...(p.supermarket?{supermarket:field(p.supermarket,60)}:{})};
    }
    const b=p.offline_base;
    if(action!=='shopping_toggle'||typeof p.done!=='boolean'||typeof b?.done!=='boolean'||
        field(p.id,100,true).startsWith('pending-'))throw Error('Invalid check-off');
    return {action,request_id,id:p.id,done:p.done,offline_base:{name:field(b.name,120,true),
        quantity:field(b.quantity,60),done:b.done,...(b.list_id!==undefined?{list_id:field(b.list_id)}:{})}};
}
export class ShoppingOutbox {
    constructor(panel,scope){
        this.panel=panel;this.scope=scope;this.rows=[];this.rejected=[];this.warning=false;
        this.read();
    }
    clean(payload,access){return clean(payload,access);}
    read(){
        try{
            const storage=globalThis.localStorage;
            if(!storage&&typeof window==='undefined')return; // Non-browser transport adapters
            const rows=[];this.warning=false;
            for(let i=0;i<storage.length;i++){
                const key=storage.key(i);
                if(!key?.startsWith(this.scope))continue;
                try{
                    const record=JSON.parse(storage.getItem(key));
                    const payload=this.clean(record.payload,this.panel.data.access);
                    if(key!==this.scope+payload.request_id||!Number.isSafeInteger(record.at))throw Error();
                    rows.push({payload,at:record.at,rejected:record.rejected===true,...(record.sent===true?{sent:true}:{}),...(typeof record.label==='string'?{label:record.label.slice(0,200)}:{})});
                }catch{this.warning=true;}
            }
            rows.sort((a,b)=>a.at-b.at);
            this.rows=rows.filter(x=>!x.rejected);
            this.rejected=rows.filter(x=>x.rejected);
        }catch{this.warning=true;}
    }
    write(row,remove=false){
        try{
            const key=this.scope+row.payload.request_id,storage=globalThis.localStorage;
            if(storage||typeof window!=='undefined'){
                if(remove)storage.removeItem(key);
                else storage.setItem(key,JSON.stringify(row));
            }
        }catch{this.warning=true;return false;}
        // Compared by id: reading the storage again in between creates new objects.
        const other=x=>x.payload.request_id!==row.payload.request_id;
        this.rows=this.rows.filter(other);
        this.rejected=this.rejected.filter(other);
        if(!remove)(row.rejected?this.rejected:this.rows).push(row);
        this.rows.sort((a,b)=>a.at-b.at);
        return true;
    }
    settle(row,rejected){
        if(!rejected)return this.write(row,true);
        return this.write({...row,rejected:true});
    }
    /** From here on the server may know this change, even if its answer never arrives. */
    mark(row){return row.sent||this.write({...row,sent:true});}
    project(data,confirmed=[]){
        const rows=[...confirmed,...this.rows].filter(x=>x.payload.action!=='toggle');
        if(!rows.length)return data;
        const shopping=data.shopping.map(x=>({...x}));
        for(const {payload:p} of rows){
            if(p.action==='shopping_add'){
                const id='pending-'+p.request_id;
                if(!shopping.some(x=>x.id===id)){
                    const {action,request_id,...fields}=p;
                    shopping.push({...fields,id,done:false,pending:true});
                }
            }else{
                const item=shopping.find(x=>x.id===p.id),b=p.offline_base;
                if(item&&item.name===b.name&&(item.quantity||'')===b.quantity&&
                    (b.list_id===undefined||(item.list_id||'')===b.list_id))item.done=p.done;
            }
        }
        return {...data,shopping};
    }
    /** Nothing more can wait here before the first changes have reached Home Assistant. */
    get full(){return this.rows.length+this.rejected.length>=LIMIT;}
    enqueue(input){
        const {data}=this.panel,access=data.access;
        const request_id=newRequestId();
        let payload;
        if(input.action==='shopping_add'){
            payload={...input,request_id,list_id:access.role==='guest'?access.guest_list_id||'':input.list_id||''};
        }else{
            const item=data.shopping.find(x=>x.id===input.id);
            if(!item||typeof input.done!=='boolean')return null;
            const added=this.rows.find(x=>x.payload.action==='shopping_add'&&'pending-'+x.payload.request_id===item.id);
            if(added){
                if(!input.done)return data;
                if(added.sent)return null;
                return this.write(added,true)?{...data,shopping:data.shopping.filter(x=>x!==item)}:null;
            }
            const prior=this.rows.filter(x=>x.payload.action==='shopping_toggle'&&x.payload.id===item.id).at(-1);
            if(prior?.payload.done===input.done)return this.project(data);
            // A change that is already on its way cannot be taken back, only followed by another one.
            if(prior&&!prior.sent){
                if(!this.write(prior,true))return null;
                return {...data,shopping:data.shopping.map(x=>x===item?{...x,done:input.done}:x)};
            }
            if(!prior&&item.done===input.done)return data;
            payload={action:input.action,request_id,id:item.id,done:input.done,
                offline_base:{done:prior?prior.payload.done:item.done===true,name:item.name,quantity:item.quantity||'',
                    ...(access.restricted||access.role==='guest'?{}:{list_id:item.list_id||''})}};
        }
        if(this.full)return null;
        try{payload=clean(payload,access);}catch{return null;}
        return this.write({payload,at:Math.max(Date.now(),(this.rows.at(-1)?.at||0)+1)})?this.project(data):null;
    }
}
