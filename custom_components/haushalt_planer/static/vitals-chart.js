// Blood sugar as a line with its target band, blood pressure as bars from the lower to the upper value, pulse as a line.
// One measure per chart, so there is one scale and one colour. Values can be read with a finger, the mouse or the arrow keys.
import {chartTicks} from './fuel-chart.js?v=0.92.0-beta.11';
import {uiLanguage} from './i18n.js?v=0.92.0-beta.11';

const NS='http://www.w3.org/2000/svg',GAP=3*36e5,DAY=864e5;
export const ms=at=>Date.parse((at.length===10?at+'T12:00':at)+':00Z');
/** rows: [{at,value}] or [{at,low,high,value?}] in the unit shown. lines: [[value,label]]. band: [low,high]. */
export function vitalChart(p,rows,{label,format,from,to,band=null,lines=[],height=200,empty='',room=0}){
 const doc=p.ownerDocument,box=doc.createElement('div');box.className='fuel-chart vital-chart';
 if(rows.length<2){const n=doc.createElement('p');n.className='caption';n.textContent=empty;box.append(n);return box}
 const make=(tag,attrs={},text)=>{const n=doc.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);if(text!=null)n.textContent=text;return n},lang=uiLanguage(p.hass);
 const ranged=rows[0].low!==undefined,lows=rows.map(x=>ranged?x.low:x.value),highs=rows.map(x=>ranged?x.high:x.value),marks=[...(band||[]),...lines.map(x=>x[0])],low=Math.min(...lows,...marks),high=Math.max(...highs,...marks),pad=Math.max((high-low)*.1,room)||1,ticks=chartTicks(Math.max(0,low-pad),high+pad,4),bottom=ticks[0],top=ticks.at(-1);
 const tip=doc.createElement('div'),tipValue=doc.createElement('strong'),tipDate=doc.createElement('small'),live=doc.createElement('span');tip.className='fuel-chart-tip';tip.hidden=true;tip.append(tipValue,tipDate);live.className='sr-only';live.setAttribute('aria-live','polite');
 const start=ms(from),end=Math.max(ms(to),start+36e5),days=(end-start)/DAY,time=x=>new Date(x).toISOString().slice(11,16),date=(x,opt)=>new Intl.DateTimeFormat(lang,{...opt,timeZone:'UTC'}).format(new Date(x));
 const axis=x=>days<=1.5?time(x):date(x,{day:'numeric',month:'short'}),full=x=>date(ms(x.at),{weekday:'short',day:'numeric',month:'short'})+(x.at.length>10?' · '+x.at.slice(11):'');
 let current=-1,show=()=>{},drawn=0,xs=[];
 // The drawing stays the same element when the width changes, so the focus and the chosen value survive it.
 const svg=make('svg',{role:'img',tabindex:'0','aria-label':label+': '+format.value(rows.at(-1))+' · '+full(rows.at(-1))});
 const draw=width=>{
  if(width===drawn)return;drawn=width;svg.replaceChildren();
  const names=ticks.map(v=>format.tick(v)),left=Math.max(...names.map(x=>x.length))*7+10,right=10,up=12,down=26,w=width-left-right,h=height-up-down,y=v=>up+h-(v-bottom)/(top-bottom)*h;
  xs=rows.map(x=>left+Math.max(0,Math.min(1,(ms(x.at)-start)/(end-start)))*w);for(const [k,v] of Object.entries({viewBox:`0 0 ${width} ${height}`,width,height}))svg.setAttribute(k,v);
  if(band)svg.append(make('rect',{x:left,y:y(band[1]),width:w,height:y(band[0])-y(band[1]),class:'vital-band',rx:4}));
  ticks.forEach((v,i)=>svg.append(make('line',{x1:left,x2:width-right,y1:y(v),y2:y(v),class:'fuel-grid'}),make('text',{x:left-8,y:y(v)+4,'text-anchor':'end'},names[i])));
  for(const [v] of lines)svg.append(make('line',{x1:left,x2:width-right,y1:y(v),y2:y(v),class:'vital-limit'}));
  const count=Math.max(2,Math.min(days<=1.5?7:8,Math.floor(w/76)));for(let i=0;i<count;i++){const x=start+(end-start)*i/(count-1);svg.append(make('text',{x:left+w*i/(count-1),y:height-8,'text-anchor':i===0?'start':i===count-1?'end':'middle'},axis(x)))}
  const cross=make('line',{class:'fuel-cross',y1:up,y2:up+h,visibility:'hidden'}),dots=[];
  if(ranged){const near=xs.slice(1).map((x,i)=>x-xs[i]).sort((a,b)=>a-b),size=Math.max(1.5,Math.min(10,(near[near.length>>2]||20)*.62));rows.forEach((x,i)=>{const a=y(x.high),b=y(x.low),n=make('rect',{class:'vital-range',x:xs[i]-size/2,y:a,width:size,height:Math.max(size,b-a),rx:size/2});svg.append(n);if(x.value!==undefined)svg.append(make('circle',{class:'vital-mean',cx:xs[i],cy:y(x.value),r:Math.max(1.5,size/2-1.5)}));dots.push(n)});svg.append(cross)}
  else{
   // A line only where values follow each other. A night without a value stays a gap.
   const gap=Math.max(GAP,(end-start)/12);let path='';rows.forEach((x,i)=>{path+=(i&&ms(x.at)-ms(rows[i-1].at)<=gap?'L':'M')+xs[i].toFixed(1)+' '+y(x.value).toFixed(1)});
   svg.append(cross,make('path',{class:'fuel-line',d:path}));if(rows.length<=w/14)rows.forEach((x,i)=>svg.append(make('circle',{class:'fuel-dot',r:4,cx:xs[i],cy:y(x.value)})));const dot=make('circle',{class:'fuel-dot',r:5,cx:xs.at(-1),cy:y(rows.at(-1).value)});dots.push(dot);svg.append(dot);
  }
  show=i=>{
   current=i;const on=i>=0;tip.hidden=!on;cross.setAttribute('visibility',on&&!ranged?'visible':'hidden');if(ranged)dots.forEach((m,k)=>m.classList.toggle('is-off',on&&k!==i));else{const k=on?i:rows.length-1;dots[0].setAttribute('cx',xs[k]);dots[0].setAttribute('cy',y(rows[k].value))}
   if(!on)return;cross.setAttribute('x1',xs[i]);cross.setAttribute('x2',xs[i]);tipValue.textContent=format.value(rows[i]);tipDate.textContent=full(rows[i]);const wide=tip.offsetWidth;tip.style.left=Math.max(0,Math.min(width-wide,xs[i]-wide/2))+'px';
  };
  if(current>=0)show(current);
 };
 const near=e=>{const x=e.clientX-svg.getBoundingClientRect().left;let best=0;for(let i=1;i<xs.length;i++)if(Math.abs(xs[i]-x)<Math.abs(xs[best]-x))best=i;show(best)};
 svg.addEventListener('pointermove',near);svg.addEventListener('pointerdown',near);svg.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')show(-1)});svg.addEventListener('blur',()=>show(-1));
 svg.addEventListener('keydown',e=>{const next={ArrowLeft:current<0?rows.length-1:current-1,ArrowRight:current<0?0:current+1,Home:0,End:rows.length-1}[e.key];if(e.key==='Escape'){show(-1);return}if(next===undefined)return;e.preventDefault();e.stopPropagation();show(Math.max(0,Math.min(rows.length-1,next)));live.textContent=tipDate.textContent+': '+tipValue.textContent});
 box.append(svg,tip,live);draw(320);const Observer=doc.defaultView?.ResizeObserver;if(Observer)new Observer(([entry])=>{const width=Math.floor(entry.contentRect.width);if(width>=160)draw(width)}).observe(box);return box;
}
/** Blood pressure per day: the averages of the upper and the lower value. */
export function pressurePerDay(readings){
 const out=new Map();for(const x of readings){const at=x.at.slice(0,10),d=out.get(at)||{at,s:0,d:0,n:0};d.s+=x.s;d.d+=x.d;d.n++;out.set(at,d)}
 return [...out.values()].map(x=>({at:x.at,low:Math.round(x.d/x.n),high:Math.round(x.s/x.n)}));
}
/** Sugar per day as smallest, average and largest value. Days a sensor filled long ago come folded from the server. */
export function perDay(readings,days){
 const out=new Map(Object.entries(days||{}).map(([at,x])=>[at,{at,low:x.min,high:x.max,sum:x.sum,n:x.n}]));
 for(const x of readings){if(x.g===undefined)continue;const at=x.at.slice(0,10),d=out.get(at)||{at,low:x.g,high:x.g,sum:0,n:0};d.low=Math.min(d.low,x.g);d.high=Math.max(d.high,x.g);d.sum+=x.g;d.n++;out.set(at,d)}
 return [...out.values()].map(d=>({at:d.at,low:d.low,high:d.high,value:d.sum/d.n,n:d.n})).sort((a,b)=>a.at.localeCompare(b.at));
}
