// Ticks on tasks that count at once and reach Home Assistant a moment later, also after a break in the connection.
// The same rules as for the shopping list: one record per change, no snapshot and no session on the device.
import {ShoppingOutbox,outboxScope,newRequestId} from './shopping-outbox.js?v=0.91.0-beta.11';
const LISTS=['rows','overdue','calendar_rows'],LIMIT=100;
const text=(value,max)=>typeof value==='string'&&value.length<=max;

export function taskScope(panel){
    return panel.data?.access?.restricted||!Array.isArray(panel.data?.rows)?null:outboxScope(panel,'tasks',['member','admin','child','legacy']);
}
export function findTaskRow(data,id){
    for(const list of LISTS){const row=(data?.[list]||[]).find(x=>x.id===id);if(row)return row;}
    return null;
}
/** Only a plain tick is safe to show before Home Assistant has seen it. Approvals, photos and blocked tasks wait for the answer. */
export function instantTick(data,payload){
    const row=findTaskRow(data,payload.id),task=(data.tasks||[]).find(x=>x.id===row?.task);
    return !!row&&row.done!==payload.done&&!row.skipped&&!row.review_pending&&!row.dependency_blockers?.length&&
        !task?.reviewer&&!task?.photo_proof&&!payload.proof&&!('wall_kiosk_token' in payload)&&!('wall_privacy_token' in payload);
}
function ticked(row,done,at){
    const points=row.checklist||[],closed=row.checklist_done||[];
    if(done)return {...row,done,completed_at:new Date(at).toISOString(),...(points.length?{checklist_done:[...points],checklist_auto:points.filter(x=>!closed.includes(x))}:{})};
    const {completed_at,done_by,done_by_name,actual_minutes,completion_source,completion_entity,checklist_auto,...rest}=row;
    return {...rest,done,...(checklist_auto?.length?{checklist_done:closed.filter(x=>!checklist_auto.includes(x))}:{})};
}
export class TaskOutbox extends ShoppingOutbox {
    clean(p){
        const b=p?.offline_base;
        if(p?.action!=='toggle'||!/^[a-f0-9]{32}$/.test(p.request_id)||!text(p.id,200)||!p.id||typeof p.done!=='boolean'||typeof b?.done!=='boolean'||
            p.offline_at!==undefined&&!text(p.offline_at,40)||p.wall_profile!==undefined&&!text(p.wall_profile,100))throw Error('Invalid check-off');
        return {action:'toggle',request_id:p.request_id,id:p.id,done:p.done,offline_base:{done:b.done},...(p.offline_at?{offline_at:p.offline_at}:{}),
            ...(p.wall_view===true?{wall_view:true}:{}),...(p.wall_profile!==undefined?{wall_profile:p.wall_profile}:{})};
    }
    project(data,confirmed=[]){
        const rows=[...confirmed,...this.rows].filter(x=>x.payload.action==='toggle');
        if(!rows.length)return data;
        const out={...data};
        for(const {payload:p,at} of rows)for(const list of LISTS){
            if(out[list]?.some(x=>x.id===p.id&&x.done!==p.done))out[list]=out[list].map(x=>x.id===p.id&&x.done!==p.done?ticked(x,p.done,at):x);
        }
        return out;
    }
    enqueue(input){
        const {data}=this.panel,row=findTaskRow(data,input.id);
        if(!row||typeof input.done!=='boolean')return null;
        const now=Date.now(),at=Math.max(now,(this.rows.at(-1)?.at||0)+1),shown=()=>this.project(data,[{payload:{action:'toggle',id:input.id,done:input.done},at}]);
        const prior=this.rows.filter(x=>x.payload.id===input.id).at(-1);
        // A change that is already on its way cannot be taken back, only followed by another one.
        if(prior&&!prior.sent&&prior.payload.done!==input.done)return this.write(prior,true)?shown():null;
        if(prior?.payload.done===input.done)return this.project(data);
        if(this.rows.length+this.rejected.length>=LIMIT)return null;
        let payload;
        try{payload=this.clean({...input,request_id:newRequestId(),offline_base:{done:prior?prior.payload.done:row.done===true},...(input.done?{offline_at:new Date(now).toISOString()}:{})});}catch{return null;}
        return this.write({payload,at,label:String(row.name||'').slice(0,200)})?shown():null;
    }
}
