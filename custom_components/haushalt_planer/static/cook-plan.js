// When to start which dish, so that everything is ready at the same time.
const el=(p,tag,text,cls)=>{const n=p.ownerDocument.createElement(tag);if(text!==undefined&&text!==null)n.textContent=text;if(cls)n.className=cls;return n};
const button=(p,text,fn,cls)=>{const b=el(p,'button',text,cls);b.type='button';b.addEventListener('click',e=>{e.preventDefault();fn(e)});return b};
const DAY=1440,LIMIT=8,pad=n=>String(n).padStart(2,'0');
export const clock=n=>{const x=((n%DAY)+DAY)%DAY;return pad(Math.floor(x/60))+':'+pad(x%60)};
const parse=v=>{const m=/^(\d\d):(\d\d)$/.exec(v||'');return m?Number(m[1])*60+Number(m[2]):null};
/** The next even time at which even the longest dish can be ready. */
export const earliest=(now,dishes)=>Math.ceil((now+Math.max(0,...dishes.map(x=>x.minutes||0)))/5)*5;
/** Starts in order. `late` says that the first dish should already be on the stove. */
export function startTimes(ready,now,dishes){
 let left=((ready-now)%DAY+DAY)%DAY;if(left>DAY/2)left-=DAY;
 const rows=dishes.filter(x=>x.title&&x.minutes>0).map(x=>({...x,in:left-x.minutes,at:clock(ready-x.minutes)})).sort((a,b)=>a.in-b.in||a.title.localeCompare(b.title));
 return {rows,late:rows.length>0&&rows[0].in<0};
}
const houseNow=p=>{const parts=new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23',timeZone:p.hass?.config?.time_zone||undefined}).formatToParts(new Date()),get=k=>Number(parts.find(x=>x.type===k).value);return {minute:get('hour')*60+get('minute'),second:get('second')}};
export const cookPlanButton=(p,tr)=>`<button data-action="recipe-plan-cooking">${tr('Alles gleichzeitig fertig','Everything ready together')}</button>`;

export function cookPlan(p,t,meals){
 if(p.activeDialog||p.busy||p.demoActive||!p.isConnected)return Promise.resolve(false);
 return new Promise(resolve=>{
  const doc=p.ownerDocument,dialog=el(p,'dialog',null,'app-dialog cook-plan'),before=p.shadowRoot.activeElement,user=p.hass.user.id;let done=false,touched=false,busy=false;
  const finish=value=>{if(done)return;done=true;clearInterval(tick);p.activeDialog=null;try{dialog.close()}catch{}dialog.remove();if(p.dialogRenderPending){p.dialogRenderPending=false;if(p.isConnected)p.render()}if(before?.isConnected)before.focus({preventScroll:true});resolve(value)};
  p.activeDialog={element:dialog,finish};dialog.setAttribute('aria-labelledby','cook-plan-title');
  for(const type of ['click','input','change','keydown'])dialog.addEventListener(type,e=>e.stopPropagation());
  dialog.addEventListener('cancel',e=>{e.preventDefault();finish(false)});dialog.addEventListener('close',()=>finish(false));
  const dishes=meals.slice(0,LIMIT).map(x=>({title:String(x.title||''),recipe:x.recipe_id||'',minutes:0}));
  const head=el(p,'h2',t('Alles gleichzeitig fertig','Everything ready together'));head.id='cook-plan-title';
  const ready=el(p,'input');ready.type='time';ready.required=true;const when=el(p,'label',t('Essen um','Eat at'),'cook-plan-time');when.append(ready);
  const list=el(p,'div',null,'cook-plan-dishes'),out=el(p,'div',null,'cook-plan-result'),status=el(p,'p','','cook-plan-status');out.setAttribute('role','status');status.setAttribute('role','alert');status.hidden=true;
  const add=button(p,t('Weiteres Gericht','Another dish'),()=>{dishes.push({title:'',recipe:'',minutes:0});rows();list.querySelector('.cook-plan-dish:last-child input')?.focus()});
  const tell=button(p,t('Erinnere mich','Remind me'),send,'active'),actions=el(p,'div',null,'dialog-actions');actions.append(button(p,t('Schließen','Close'),()=>finish(false)));
  const may=p.data?.access?.actions?p.accessAllowed?.('timer_plan')!==false:true;if(may)actions.append(tell);
  const suggest=()=>{if(!touched)ready.value=clock(earliest(houseNow(p).minute,dishes))};
  function draw(){
   const target=parse(ready.value),now=houseNow(p),plan=target===null?{rows:[]}:startTimes(target,now.minute,dishes);out.replaceChildren();
   if(plan.rows.length){
    out.append(el(p,'h3',t('So geht es auf','This is the order')));const ol=el(p,'ol');
    for(const x of plan.rows){const li=el(p,'li'),b=el(p,'b',x.at),name=el(p,'span',x.title);b.dataset.noI18n='';name.dataset.noI18n='';li.append(b,name);if(x.in<=0)li.append(el(p,'small',t('jetzt anfangen','start now')));ol.append(li)}out.append(ol);
    if(plan.late){const first=clock(earliest(now.minute,dishes)),box=el(p,'div',null,'cook-plan-late');const text=el(p,'p');text.append(el(p,'span',t('Das wird knapp. Frühestens fertig um','That is too soon. Ready at the earliest at')),' ',el(p,'b',first));box.append(text,button(p,t('Uhrzeit übernehmen','Use this time'),()=>{ready.value=first;touched=true;draw()}));out.append(box)}
   }else out.append(el(p,'p',t('Trag ein, wie viele Minuten jedes Gericht braucht.','Enter how many minutes each dish takes.')));
   tell.disabled=busy||!plan.rows.some(x=>x.in>0);return plan;
  }
  function rows(){
   list.replaceChildren(...dishes.map((x,i)=>{
    const row=el(p,'div',null,'cook-plan-dish'),name=el(p,'input'),label=el(p,'label'),min=el(p,'input');name.type='text';name.maxLength=80;name.value=x.title;name.placeholder=t('z. B. Reis','e.g. rice');name.setAttribute('aria-label',t('Gericht','Dish'));name.addEventListener('input',()=>{x.title=name.value.trim();draw()});
    min.type='number';min.inputMode='numeric';min.min='1';min.max='720';min.value=x.minutes||'';min.setAttribute('aria-label',t('Minuten','Minutes')+(x.title?': '+x.title:''));min.addEventListener('input',()=>{const n=Number(min.value);x.minutes=Number.isInteger(n)&&n>0&&n<=720?n:0;suggest();draw()});
    label.append(min,el(p,'span',t('Min.','min')));const drop=button(p,'×',()=>{dishes.splice(i,1);rows();add.focus()},'cook-plan-drop');drop.setAttribute('aria-label',t('Entfernen','Remove')+(x.title?': '+x.title:''));drop.disabled=dishes.length<2;row.append(name,label,drop);return row}));
   add.hidden=dishes.length>=LIMIT;suggest();draw();
  }
  async function send(){
   const plan=draw(),second=houseNow(p).second,items=plan.rows.filter(x=>x.in>0).map(x=>({title:x.title.slice(0,80),seconds:Math.max(1,x.in*60-second)}));if(!items.length||busy)return;busy=true;tell.disabled=true;status.hidden=true;
   try{const data=await p.request('change',{action:'timer_plan',items});if(done||p.hass?.user?.id!==user)return;p.data=data;p.notice=t('Gestellt. Du bekommst Bescheid, wenn ein Gericht dran ist.','All set. You will be told when it is time for a dish.');p.dialogRenderPending=true;finish(true)}
   catch(e){busy=false;tell.disabled=false;status.textContent=/timer limit/i.test(e?.message||'')?t('Es laufen schon zu viele Timer. Beende zuerst welche unter Familie.','Too many timers are running. End some under Family first.'):e?.message||String(e);status.hidden=false}
  }
  ready.addEventListener('input',()=>{touched=true;draw()});
  dialog.append(head,when,list,add,out,status,actions);rows();const tick=setInterval(()=>{if(!dialog.isConnected||p.hass?.user?.id!==user){finish(false);return}if(!list.contains(p.shadowRoot.activeElement))suggest();draw()},20000);
  p.shadowRoot.append(dialog);try{dialog.showModal()}catch{finish(false);return}ready.focus({preventScroll:true});
  // The recipes know how long they take. What somebody has typed already stays.
  const ids=[...new Set(dishes.map(x=>x.recipe).filter(Boolean))];
  if(ids.length&&p.data.preferences?.recipes_enabled!==false)p.request('recipe_read',{action:'meal_cards',ids}).then(r=>{if(done)return;const known=new Map((r?.items||[]).map(x=>[x.id,x.minutes]));let news=false;for(const x of dishes)if(!x.minutes&&known.get(x.recipe)){x.minutes=known.get(x.recipe);news=true}if(news&&!list.contains(p.shadowRoot.activeElement))rows()}).catch(()=>{});
 });
}
