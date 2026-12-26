// What a leased or financed car needs: how long the contract runs, how far it may drive, and where
// today's pace leads. Only numbers in here, no page, so every answer can be checked by a test.
const DAY=864e5,at=iso=>Date.parse(iso+'T12:00:00Z'),days=(a,b)=>Math.round((at(b)-at(a))/DAY);
const valid=iso=>/^\d{4}-\d{2}-\d{2}$/.test(iso||'')&&Number.isFinite(at(iso));
const iso=time=>new Date(time).toISOString().slice(0,10);
export const CHECKS=['appointment','damage','papers','keys','wheels','next'];

/** The last day of a contract over so many months, one day before the same date. */
export function endAfter(start,months){
 if(!valid(start)||!(months>0))return '';
 const [y,m,d]=start.split('-').map(Number),n=y*12+m-1+Number(months),year=Math.floor(n/12),month=n%12;
 // A month without that day ends on its last one: from 31 August six months lead to 28 February.
 const last=new Date(Date.UTC(year,month+1,0)).getUTCDate();
 return d>last?iso(Date.UTC(year,month,last,12)):iso(Date.UTC(year,month,d,12)-DAY);
}
/** Whole months between two days, the last day included. */
export function monthsBetween(start,end){
 if(!valid(start)||!valid(end)||end<start)return 0;
 const next=iso(at(end)+DAY),[a,b,c]=start.split('-').map(Number),[x,y,z]=next.split('-').map(Number);
 return (x-a)*12+y-b-(z<c&&z<new Date(Date.UTC(x,y,0)).getUTCDate()?1:0);
}
/** Kilometres for the whole contract. */
export function allowance(c){
 if(!c?.km)return null;if(c.km_per==='total')return c.km;
 const months=monthsBetween(c.start,c.end),full=endAfter(c.start,months)===c.end;
 return Math.round(c.km*(full?months/12:(days(c.start,c.end)+1)/365.25));
}
/** Every odometer reading with a date, the oldest first. A live sensor counts as today. */
export function readings(v,today,live=null){
 const rows=[...(v?.fuelings||[]),...(v?.readings||[])].map(x=>({date:x.date,km:x.odometer}));
 if(v?.reported_on)rows.push({date:v.reported_on,km:v.reported_odometer});
 if(live!=null)rows.push({date:today,km:live});
 return rows.filter(x=>valid(x.date)&&Number.isFinite(x.km)&&x.date<=today).sort((a,b)=>a.date.localeCompare(b.date)||a.km-b.km);
}

/** State of the contract on one day. Distances in km, amounts in cents, null where nothing can be said yet. */
export function contractView(v,today,live=null){
 const c=v?.contract;if(!c?.start||!valid(c.start)||!valid(c.end))return null;
 const total=days(c.start,c.end)+1,gone=Math.min(total,Math.max(0,days(c.start,today))),left=Math.max(0,days(today,c.end));
 const months=monthsBetween(c.start,c.end),state=today<c.start?'before':today>c.end?'ended':'running';
 const remind=c.remind_days>0&&state==='running'&&left<=c.remind_days;
 const out={kind:c.kind,state,total,gone,left,months,percent:Math.round(gone/total*100),remind,noted:(c.checks||[]).includes('noted'),limit:allowance(c)};
 // Leasing is paid at the beginning of a month, a loan at its end.
 if(c.rate_cents!=null){
  const passed=state==='before'?0:monthsBetween(c.start,today),paid=state==='ended'?months:Math.min(months,passed+(c.kind==='lease'&&state!=='before'?1:0));
  out.rates_left=months-paid;out.open_cents=out.rates_left*c.rate_cents+(state==='ended'?0:c.final_cents||0);
 }
 if(out.limit==null||c.start_odometer==null)return out;
 out.allowed=Math.round(out.limit*gone/total);
 const inside=readings(v,today,live).filter(x=>x.date>=c.start&&x.date<=c.end&&x.km>=c.start_odometer),last=inside.reduce((a,b)=>!a||b.km>=a.km?b:a,null);
 if(!last)return out;
 const driven=last.km-c.start_odometer,since=days(c.start,last.date);
 out.driven=driven;out.on=last.date;out.stale=state==='running'&&days(last.date,today)>45;
 out.month_left=left>0?Math.max(0,(out.limit-driven)/(left/30.4375)):null;
 // During the first month one holiday would turn everything upside down.
 const rate=state==='ended'?null:since>=30?driven/since:null;
 if(state==='ended')out.end=driven;else if(rate!=null)out.end=Math.round(driven+rate*days(last.date,c.end));
 if(out.end!=null){
  out.over=out.end-out.limit;const free=c.tolerance||0;
  out.charged=Math.max(0,out.over-free);out.spared=Math.max(0,-out.over-free);
  if(c.extra_cents!=null&&out.charged)out.extra_cents=Math.round(out.charged*c.extra_cents);
  if(c.credit_cents!=null&&out.spared)out.credit_cents=Math.round(out.spared*c.credit_cents);
  out.verdict=out.charged?'over':out.over>0?'close':'ok';
 }
 // The last three months on their own, when the whole contract is older than that.
 if(state==='running'&&since>=180){
  const from=iso(at(last.date)-90*DAY),old=inside.filter(x=>x.date<=from).at(-1);
  if(old&&days(old.date,last.date)<=200){const pace=(last.km-old.km)/days(old.date,last.date);out.recent_month=Math.round(pace*30.4375);out.recent_end=Math.round(last.km-c.start_odometer+pace*days(last.date,c.end))}
 }
 return out;
}
