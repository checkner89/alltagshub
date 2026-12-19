// One calendar for a consecutive, inclusive range or a single day.
const DAY=86400000;
export function dateStamp(value){if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return null;const t=Date.parse(value+'T00:00:00Z');return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===value?t:null}
const iso=t=>new Date(t).toISOString().slice(0,10);
export function rangeSelection(state,value,{single=false,maxDays=366}={}){
 const stamp=dateStamp(value);if(stamp===null)return state;
 if(single)return {start:value,end:value};
 if(!state.start||state.end)return {start:value,end:''};
 const a=dateStamp(state.start);if(a===null||Math.abs(stamp-a)>maxDays*DAY)return state;
 return {start:iso(Math.min(a,stamp)),end:iso(Math.max(a,stamp))};
}
export function monthGrid(value){
 const t=dateStamp(value);if(t===null)return [];
 const d=new Date(t),first=Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),1),offset=(new Date(first).getUTCDay()+6)%7;
 const end=Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,1);
 return [...Array(offset).fill(''),...Array.from({length:(end-first)/DAY},(_,i)=>iso(first+i*DAY))];
}
export function mountDateRange(dialog,options,confirm,t,language){
 const doc=dialog.ownerDocument,root=doc.createElement('div');root.className='date-range-picker';root.dataset.dateRangePicker='';
 const earliest=options.min||'1900-01-01',latest=options.max||'2200-12-31',single=!!options.single;
 let selection=options.start&&options.end?{start:options.start,end:options.end}:{start:'',end:''},month=(options.start||options.today||earliest).slice(0,7)+'-01';
 const full=new Intl.DateTimeFormat(language,{dateStyle:'full',timeZone:'UTC'}),short=new Intl.DateTimeFormat(language,{year:'numeric',month:'2-digit',day:'2-digit',timeZone:'UTC'}),heading=new Intl.DateTimeFormat(language,{year:'numeric',month:'long',timeZone:'UTC'});
 const el=(tag,copy,cls)=>{const e=doc.createElement(tag);if(copy!=null)e.textContent=copy;if(cls)e.className=cls;return e};
 const controls=el('div',null,'date-range-controls'),prev=el('button','‹'),next=el('button','›'),title=el('strong');prev.type=next.type='button';prev.setAttribute('aria-label',t('Vorheriger Monat','Previous month'));next.setAttribute('aria-label',t('Nächster Monat','Next month'));controls.append(prev,title,next);
 const grid=el('div',null,'date-range-grid'),status=el('p',null,'date-range-status');status.setAttribute('aria-live','polite');root.append(controls,grid,status);
 dialog.querySelector('.dialog-actions').before(root);
 const valid=value=>value>=earliest&&value<=latest;
 function changeMonth(step){const d=new Date(dateStamp(month));d.setUTCMonth(d.getUTCMonth()+step);month=iso(d.getTime());render()}
 prev.addEventListener('click',()=>changeMonth(-1));next.addEventListener('click',()=>changeMonth(1));
 function render(focus=''){
  title.textContent=heading.format(dateStamp(month));
  const d=new Date(dateStamp(month)),nextMonth=Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,1);
  prev.disabled=month<=earliest.slice(0,7)+'-01';next.disabled=iso(nextMonth)>latest;grid.replaceChildren();
  const wd=new Intl.DateTimeFormat(language,{weekday:'short',timeZone:'UTC'});for(let i=0;i<7;i++)grid.append(el('span',wd.format(Date.UTC(2026,0,5+i)),'date-range-weekday'));
  for(const stamp of monthGrid(month)){
   if(!stamp){grid.append(el('span'));continue}
   const day=el('button',String(Number(stamp.slice(-2))),'date-range-day');day.type='button';day.dataset.rangeDay=stamp;day.setAttribute('aria-label',full.format(dateStamp(stamp)));
   const selected=!!selection.start&&stamp>=selection.start&&stamp<=(selection.end||selection.start);
   day.setAttribute('aria-pressed',String(selected));if(selected)day.classList.add('in-range');if(stamp===selection.start||stamp===selection.end)day.classList.add('range-endpoint');
   day.disabled=!valid(stamp)||!!(selection.start&&!selection.end&&!single&&Math.abs(dateStamp(stamp)-dateStamp(selection.start))>(options.maxDays??366)*DAY);
   day.addEventListener('click',()=>{selection=rangeSelection(selection,stamp,{single,maxDays:options.maxDays??366});render(stamp)});grid.append(day)
  }
  status.textContent=selection.end?(single?short.format(dateStamp(selection.start)):t('Von ','From ')+short.format(dateStamp(selection.start))+t(' bis ',' through ')+short.format(dateStamp(selection.end))):selection.start?t('Enddatum wählen.','Choose the end date.'):single?t('Datum wählen.','Choose a date.'):t('Startdatum wählen.','Choose the start date.');
  confirm.disabled=!selection.end;
  if(focus)grid.querySelector('[data-range-day="'+focus+'"]')?.focus({preventScroll:true});
 }
 render();return ()=>selection.end?{...selection}:null;
}
