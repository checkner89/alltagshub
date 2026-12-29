// Two people change settings at the same time, or somebody ticks a task meanwhile: what does not touch each other goes together.
const STALE='Plan wurde geändert.';
const stable=v=>Array.isArray(v)?'['+v.map(stable).join()+']':v&&typeof v==='object'?'{'+Object.keys(v).sort().filter(k=>v[k]!==undefined).map(k=>JSON.stringify(k)+':'+stable(v[k])).join()+'}':JSON.stringify(v)??'';
const same=(a,b)=>stable(a)===stable(b);
class Clash extends Error{}
const pick=(base,mine,theirs)=>{if(same(mine,base))return theirs;if(same(theirs,base)||same(mine,theirs))return mine;throw new Clash()};
// Every field for itself. A task stays one piece, because its days, its rhythm and its dates belong together.
const fields=(base={},mine={},theirs={})=>{const out={};for(const k of new Set([...Object.keys(theirs),...Object.keys(mine)])){const value=pick(base[k],mine[k],theirs[k]);if(value!==undefined)out[k]=value}return out};
const rows=(base=[],mine=[],theirs=[],join=pick)=>{
 const by=list=>new Map(list.map(x=>[x.id,x])),b=by(base),m=by(mine),t=by(theirs),out=new Map;
 for(const id of new Set([...m.keys(),...t.keys()])){
  const value=b.has(id)&&m.has(id)&&t.has(id)?join(b.get(id),m.get(id),t.get(id)):pick(b.get(id),m.get(id),t.get(id));
  if(value!==undefined)out.set(id,value);
 }
 // My order counts when I changed it, otherwise the one that is stored. Anything new comes last.
 const order=list=>list.map(x=>x.id).filter(id=>b.has(id)),lead=same(order(mine),order(base).filter(id=>m.has(id)))?theirs:mine;
 return [...new Set([...lead.map(x=>x.id),...out.keys()])].filter(id=>out.has(id)).map(id=>out.get(id));
};
// Returns the draft on top of what is stored now, or null when both changed the same thing.
export function mergeSettings(base,mine,theirs){
 try{return {people:rows(base.people,mine.people,theirs.people,fields),tasks:rows(base.tasks,mine.tasks,theirs.tasks),rooms:rows(base.rooms,mine.rooms,theirs.rooms),
  preferences:fields(base.preferences,mine.preferences,theirs.preferences),meal_calendar:pick(base.meal_calendar,mine.meal_calendar,theirs.meal_calendar)}}
 catch(e){if(e instanceof Clash)return null;throw e}
}
export function installSettingsMerge(Panel){
 Panel.prototype.sendChange=async function(payload){
  const base=payload.action==='configure'&&this.draftBaseline;
  try{return await this.request('change',payload)}catch(e){
   if(!base||!String(e?.message||e).includes(STALE)||!payload.people||!payload.preferences)throw e;
   const now=await this.request('get');
   // Without the full picture nothing is put together: a locked view leaves out parts that would then be lost.
   if(now.protected&&!now.settings_unlocked)throw e;
   const joined=mergeSettings(JSON.parse(base),payload,this.makeDraft(now));if(!joined)throw e;
   return this.request('change',{...payload,...joined,revision:now.revision});
  }
 };
}
