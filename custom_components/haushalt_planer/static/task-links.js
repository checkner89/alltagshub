// Tasks that belong together: first the dust, then the floor, and mopping only on a day somebody vacuums as well.
// The order lives in depends_on of the later task, the shared day in same_day of either one. The planner reads both, see planner.py.
const has=(task,key,id)=>(task?.[key]||[]).includes(id);
const put=(task,key,id,on)=>{const rest=(task[key]||[]).filter(x=>x!==id);if(on)rest.push(id);if(rest.length||task[key])task[key]=rest};
/** What connects two tasks, seen from the first one. Empty without a link. */
export function relation(task,other){
 const day=has(task,'same_day',other.id)||has(other,'same_day',task.id),order=has(task,'depends_on',other.id)?'before':has(other,'depends_on',task.id)?'after':'';
 return order?order+(day?'-day':''):day?'day':'';
}
export function setRelation(task,other,value){
 const order=value.replace(/-day$/,''),day=value==='day'||value.endsWith('-day');
 put(task,'depends_on',other.id,order==='before');put(other,'depends_on',task.id,order==='after');put(task,'same_day',other.id,day);put(other,'same_day',task.id,false);
}
/** Would this order run in a circle, so that nobody could ever start? */
export function circles(tasks,task,other,value){
 const order=value.replace(/-day$/,'');if(!['before','after'].includes(order))return false;
 const [later,first]=order==='before'?[task.id,other.id]:[other.id,task.id],known=new Map(tasks.map(x=>[x.id,x])),seen=new Set(),open=[first];
 while(open.length){const id=open.pop();if(id===later)return true;if(seen.has(id))continue;seen.add(id);for(const next of known.get(id)?.depends_on||[])if(!(id===first&&next===later))open.push(next)}
 return false;
}
const DUST=/staub ?(?:wisch|putz)|\bdust|poussi|spolver|\bpolvo\b|\bstof afn|afstof|kurz(?:e|y|u)\b|støv ?(?:af|tør)|tørre støv|damma(?! ?sug)/i,VACUUM=/saug|vacuum|hoover|aspira[td]|aspirapolv|stofzuig|odkurz|støvsug|dammsug/i,MOP=/wisch|\bmop|serpill|lavare (?:i )?pavim|dweil|mopow|myci[ea] podł|vaske? gulv|gulvvask|fregar|svabba|moppa/i;
const kind=name=>DUST.test(name)?'dust':VACUUM.test(name)?'vacuum':MOP.test(name)?'mop':'';
/** Dust falls down and a floor is only mopped once the crumbs are gone: the usual order as an offer, never set by itself. */
export function suggestions(tasks,task){
 const fits={mop:{vacuum:'before-day',dust:'before'},vacuum:{dust:'before',mop:'after-day'},dust:{vacuum:'after',mop:'after'}}[kind(task.name||'')]||{},out=[],taken=new Set();
 for(const other of tasks){const what=kind(other.name||''),value=fits[what];if(!value||taken.has(what)||other.id===task.id||other.planned===false||relation(task,other)||circles(tasks,task,other,value))continue;taken.add(what);out.push({other,value})}
 // One offer at a time, the closest pair first: the floor needs the vacuum more than the dusting.
 return out.sort((a,b)=>Object.keys(fits).indexOf(kind(a.other.name))-Object.keys(fits).indexOf(kind(b.other.name))).slice(0,1);
}
export function relationWords(t){return [
 ['before-day',t('ist vorher dran, am selben Tag','comes first, on the same day')],['before',t('ist vorher dran','comes first')],['after-day',t('ist danach dran, am selben Tag','comes afterwards, on the same day')],['after',t('ist danach dran','comes afterwards')],['day',t('am selben Tag, Reihenfolge egal','on the same day, in any order')]]}
export function taskLinks(panel,t,editor,task){
 const plan=editor?.querySelector('.task-primary-plan');if(!plan||!task||task.planned===false||!panel.hass?.user?.is_admin||editor.classList.contains('quick-task-editor')||plan.querySelector('.task-links'))return;
 const doc=panel.ownerDocument,make=(tag,text,name)=>{const n=doc.createElement(tag);if(text)n.textContent=text;if(name)n.className=name;return n},title=x=>{const n=make('strong',x.name||t('Ohne Namen','Untitled'));n.dataset.noI18n='';return n};
 const box=make('div','','task-links'),all=()=>panel.draft?.tasks||[],words=relationWords(t);let warning='';
 const draw=focus=>{
  const others=all().filter(x=>x.id!==task.id&&x.planned!==false),linked=others.filter(x=>relation(task,x)),free=others.filter(x=>!relation(task,x));
  box.replaceChildren(make('h4',t('Gehört zusammen mit','Belongs Together With')));box.hidden=!others.length;
  const set=(other,value)=>{
   if(circles(all(),task,other,value)){warning=t('So würden beide Aufgaben aufeinander warten. Wähle eine andere Reihenfolge.','Both tasks would wait for each other this way. Choose another order.');draw(other.id);return}
   warning='';setRelation(task,other,value);panel.updateSettingsSavebar?.();draw(value?other.id:'add');
  };
  for(const other of linked){
   const row=make('div','','task-link'),pick=make('select'),off=make('button','×','task-link-off');pick.dataset.taskLink=other.id;pick.setAttribute('aria-label',t('Zusammenhang','How they relate'));
   for(const [value,label] of words){const o=make('option',label);o.value=value;pick.append(o)}
   pick.value=relation(task,other);pick.addEventListener('input',e=>e.stopPropagation());pick.addEventListener('change',e=>{e.stopPropagation();set(other,pick.value)});
   off.type='button';off.setAttribute('aria-label',t('Verknüpfung lösen','Remove the link'));off.addEventListener('click',e=>{e.stopPropagation();set(other,'')});row.append(title(other),pick,off);box.append(row);
  }
  if(!linked.length)box.append(make('p',t('Zum Beispiel erst Staub wischen, dann saugen. Oder gewischt wird nur an einem Tag, an dem auch gesaugt wird.','For example first dusting, then vacuuming. Or mopping only on a day somebody vacuums as well.'),'task-links-hint'));
  if(warning){const p=make('p',warning,'task-links-warning');p.setAttribute('role','alert');box.append(p)}
  for(const {other,value} of suggestions(all(),task)){
   const row=make('div','','task-link-offer'),text=make('span'),yes=make('button',t('Übernehmen','Apply'));text.append(make('small',t('Vorschlag','Suggestion')),title(other),make('span',words.find(x=>x[0]===value)[1]));
   yes.type='button';yes.dataset.taskLinkOffer=other.id;yes.addEventListener('click',e=>{e.stopPropagation();set(other,value)});row.append(text,yes);box.append(row);
  }
  if(free.length&&linked.length<20){
   const label=make('label',t('Aufgabe verknüpfen','Link a task')),add=make('select');add.dataset.taskLinkAdd='';const none=make('option',t('Aufgabe wählen','Choose a task'));none.value='';add.append(none);
   for(const other of [...free].sort((a,b)=>String(a.name).localeCompare(String(b.name)))){const o=make('option',other.name||t('Ohne Namen','Untitled'));o.value=other.id;o.dataset.noI18n='';add.append(o)}
   add.addEventListener('input',e=>e.stopPropagation());add.addEventListener('change',e=>{e.stopPropagation();const other=free.find(x=>x.id===add.value);if(other)set(other,suggestions(all(),task).find(x=>x.other.id===other.id)?.value||'before-day')});label.append(add);box.append(label);
  }
  if(focus)(box.querySelector('[data-task-link="'+CSS.escape(focus)+'"]')||box.querySelector('[data-task-link-add]'))?.focus({preventScroll:true});
 };
 draw();const more=plan.querySelector('.task-more-rules');if(more)more.before(box);else plan.append(box);
}
