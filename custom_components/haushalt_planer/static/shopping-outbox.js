// One record per change so another tab never overwrites unrelated entries.
// Never serialize a request envelope, panel snapshot or access session.
const LIMIT=100;
const categories=new Set('produce bakery dairy meat pantry frozen drinks household pets other'.split(' '));
function field(value='',max=100,required=false){
    if(typeof value!=='string'||value.length>max||required&&!value.trim())throw Error('Invalid field');
    return value;
}
export function shoppingScope(panel){
    const user=panel.hass?.user,a=panel.data?.access;
    if(!user?.id||!a||panel.demoActive||panel.accessGate||panel.isConnected===false||
        !Array.isArray(panel.data.shopping)||panel.data.preferences?.shopping_enabled===false||
        !['member','admin','guest','child','legacy','kiosk'].includes(a.role))return null;
    return 'alltagshub:shopping:v1:'+JSON.stringify([user.id,user.is_admin===true,a.role,
        a.managed===true,a.person_id||'',a.guest_list_id||''])+':';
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
                    const payload=clean(record.payload,this.panel.data.access);
                    if(key!==this.scope+payload.request_id||!Number.isSafeInteger(record.at))throw Error();
                    rows.push({payload,at:record.at,rejected:record.rejected===true});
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
        this.rows=this.rows.filter(x=>x!==row);
        this.rejected=this.rejected.filter(x=>x!==row);
        if(!remove)(row.rejected?this.rejected:this.rows).push(row);
        return true;
    }
    settle(row,rejected){
        if(!rejected)return this.write(row,true);
        const copy={...row,rejected:true};
        if(!this.write(copy))return false;
        this.rows=this.rows.filter(x=>x!==row);
        return true;
    }
    project(data){
        if(!this.rows.length)return data;
        const shopping=data.shopping.map(x=>({...x}));
        for(const {payload:p} of this.rows){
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
    enqueue(input){
        const {data}=this.panel,access=data.access;
        const request_id=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
        let payload;
        if(input.action==='shopping_add'){
            payload={...input,request_id,list_id:access.role==='guest'?access.guest_list_id||'':input.list_id||''};
        }else{
            const item=data.shopping.find(x=>x.id===input.id);
            if(!item||typeof input.done!=='boolean')return null;
            const added=this.rows.find(x=>x.payload.action==='shopping_add'&&'pending-'+x.payload.request_id===item.id);
            if(added){
                if(!input.done)return data;
                return this.write(added,true)?{...data,shopping:data.shopping.filter(x=>x!==item)}:null;
            }
            const prior=this.rows.find(x=>x.payload.action==='shopping_toggle'&&x.payload.id===item.id);
            if(prior){
                if(prior.payload.done===input.done)return this.project(data);
                if(!this.write(prior,true))return null;
                return {...data,shopping:data.shopping.map(x=>x===item?{...x,done:input.done}:x)};
            }
            if(item.done===input.done)return data;
            payload={action:input.action,request_id,id:item.id,done:input.done,
                offline_base:{done:item.done===true,name:item.name,quantity:item.quantity||'',
                    ...(access.restricted||access.role==='guest'?{}:{list_id:item.list_id||''})}};
        }
        if(this.rows.length+this.rejected.length>=LIMIT)return null;
        try{payload=clean(payload,access);}catch{return null;}
        return this.write({payload,at:Date.now()})?this.project(data):null;
    }
}
