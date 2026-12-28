// Fuel history as a chart: consumption, price and cost per month of one vehicle.
// Used on the vehicles page and as a widget. One measure at a time, so there is one scale and one colour.
import {formatMoney} from './money.js?v=0.92.0-beta.11';
import {economy,economyUnit,meanEconomy,perVolume,volumeUnit} from './units.js?v=0.92.0-beta.11';
import {displayDate} from './design-system.js?v=0.92.0-beta.11';

export const FUEL_METRICS=Object.freeze(['consumption','price','cost']);
const NS='http://www.w3.org/2000/svg';
const shift=(iso,months)=>{const [y,m]=iso.split('-').map(Number),n=y*12+m-1+months;return Math.floor(n/12)+'-'+String(n%12+1).padStart(2,'0')};

// The last twelve months. Consumption and price fall back to the latest entries when the year is too quiet.
export function fuelSeries(vehicle,metric,today){
 const rows=[...(vehicle?.fuelings||[])].filter(f=>/^\d{4}-\d{2}-\d{2}$/.test(f.date||'')).sort((a,b)=>a.date.localeCompare(b.date)||a.odometer-b.odometer);
 if(metric==='cost'){
  if(!rows.length)return [];
  const months=Array.from({length:12},(_,i)=>shift(today,i-11)),sums=new Map(months.map(m=>[m,0]));
  for(const f of rows){const m=f.date.slice(0,7);if(sums.has(m))sums.set(m,sums.get(m)+(f.price_cents||0))}
  // The page receives the latest entries only: months that are not complete stay out.
  const cut=(vehicle.fueling_count||0)>rows.length?rows[0].date.slice(0,7):'';
  return months.filter(m=>m>cut).map(m=>({at:m,value:sums.get(m)/100}));
 }
 const all=rows.map(f=>({at:f.date,value:metric==='price'?(f.quantity>0?perVolume(f.price_cents/f.quantity/100,vehicle.unit):null):economy(f.per_100,vehicle.unit)??null})).filter(x=>Number.isFinite(x.value));
 const start=(Number(today.slice(0,4))-1)+today.slice(4),recent=all.filter(x=>x.at>=start);
 return recent.length>1?recent:all.slice(-12);
}

export function fuelSummary(vehicle,metric,rows){
 if(!rows.length)return null;
 if(metric==='cost')return rows.reduce((n,x)=>n+x.value,0);
 if(metric==='consumption')return meanEconomy(rows.map(x=>x.value));
 return rows.reduce((n,x)=>n+x.value,0)/rows.length;
}

export function chartTicks(low,high,count=3){
 const span=(high-low)||Math.abs(high)||1,raw=span/count,power=10**Math.floor(Math.log10(raw)),step=[1,2,2.5,5,10].map(x=>x*power).find(x=>x>=raw-1e-9);
 const from=Math.floor(low/step+1e-9),to=Math.ceil(high/step-1e-9),ticks=[];
 for(let i=from;i<=Math.max(to,from+1);i++)ticks.push(Number((i*step).toFixed(6)));
 return ticks;
}

export function fuelLabels(t){return {consumption:t('Verbrauch','Consumption'),price:t('Preis','Price'),cost:t('Kosten pro Monat','Cost per month')}}
export function fuelFormat(p,vehicle,metric){
 const locale=p.getAttribute('lang')==='en'?'en-GB':'de-DE',unit=volumeUnit(vehicle?.unit);
 const number=(v,digits)=>new Intl.NumberFormat(locale,{maximumFractionDigits:digits,minimumFractionDigits:digits}).format(v),euro=(v,digits=2)=>formatMoney(v,locale,{maximumFractionDigits:digits,minimumFractionDigits:digits});
 return {
  value:v=>metric==='consumption'?number(v,1)+' '+economyUnit(vehicle?.unit):metric==='price'?euro(v)+'/'+unit:euro(v),
  tick:(v,ticks)=>{const step=ticks[1]-ticks[0],digits=step>=1?0:step>=.1?1:2;return metric==='consumption'?number(v,digits):metric==='price'?euro(v,2):euro(v,0)},
  date:(x,short)=>x.length===7?new Intl.DateTimeFormat(p.hass?.locale?.language||locale,{month:short?'short':'long',...(short?{}:{year:'numeric'}),timeZone:'UTC'}).format(new Date(x+'-15T12:00:00Z')):short?new Intl.DateTimeFormat(p.hass?.locale?.language||locale,{day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(x+'T12:00:00Z')):displayDate(x)
 };
}

// Draws again whenever the width changes, so text keeps its size on every device.
// Other pages pass their own rows and label, for example the shopping statistics.
export function fuelChart(p,t,vehicle,metric,{height=190,rows=fuelSeries(vehicle,metric,p.data.today),label=fuelLabels(t)[metric],format=fuelFormat(p,vehicle,metric),scale=null,summary=''}={}){
 const doc=p.ownerDocument;
 const box=doc.createElement('div');box.className='fuel-chart';box.dataset.fuelMetric=metric;
 if(rows.length<2){const none=doc.createElement('p');none.className='caption';none.textContent=metric==='consumption'?t('Ab drei Volltankungen siehst du hier den Verlauf.','After three full fill ups you see the history here.'):t('Ab zwei Tankungen siehst du hier den Verlauf.','After two fuel ups you see the history here.');box.append(none);return box}
 const make=(tag,attrs={},text)=>{const n=doc.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);if(text!=null)n.textContent=text;return n};
 const tip=doc.createElement('div');tip.className='fuel-chart-tip';tip.hidden=true;const tipValue=doc.createElement('strong'),tipDate=doc.createElement('small');tip.append(tipValue,tipDate);
 const live=doc.createElement('span');live.className='sr-only';live.setAttribute('aria-live','polite');
 const values=rows.map(x=>x.value),bars=metric==='cost',low=Math.min(...values),high=Math.max(...values),pad=(high-low)*.15;
 const ticks=scale||chartTicks(bars?0:Math.max(0,low-pad),bars?(high||1):high+pad),bottom=ticks[0],top=ticks.at(-1);
 let current=-1,show=()=>{},drawn=0,xs=[];
 // The drawing stays the same element when the width changes, so the focus and the chosen value survive it.
 const svg=make('svg',{role:'img',tabindex:'0','aria-label':summary?label+': '+summary:label+': '+t('zuletzt ','latest ')+format.value(values.at(-1))+' · '+t('niedrigster Wert ','lowest value ')+format.value(low)+' · '+t('höchster Wert ','highest value ')+format.value(high)});
 const draw=width=>{
  if(width===drawn)return;drawn=width;svg.replaceChildren();
  const labels=ticks.map(v=>format.tick(v,ticks)),left=Math.max(...labels.map(x=>x.length))*7+10,right=12,up=12,down=26,w=width-left-right,h=height-up-down;
  const stamp=x=>Date.parse(x+'T12:00:00Z'),first=stamp(rows[0].at),last=stamp(rows.at(-1).at),band=w/rows.length;
  xs=rows.map((x,i)=>bars?left+band*(i+.5):left+(last>first?(stamp(x.at)-first)/(last-first):i/(rows.length-1))*w);const y=v=>up+h-(v-bottom)/(top-bottom)*h;
  for(const [k,v] of Object.entries({viewBox:`0 0 ${width} ${height}`,width,height}))svg.setAttribute(k,v);
  ticks.forEach((v,i)=>{svg.append(make('line',{x1:left,x2:width-right,y1:y(v),y2:y(v),class:'fuel-grid'}),make('text',{x:left-8,y:y(v)+4,'text-anchor':'end'},labels[i]))});
  // As many dates as fit side by side, always with the first and the last one.
  const room=bars?44:72,count=Math.max(2,Math.min(rows.length,Math.floor(w/room)));let edge=-Infinity;
  if(bars){const step=Math.ceil(rows.length/count);rows.forEach((x,i)=>{if((rows.length-1-i)%step===0)svg.append(make('text',{x:xs[i],y:height-8,'text-anchor':'middle'},format.date(x.at,true)))})}
  else{const end=xs.at(-1);svg.append(make('text',{x:left,y:height-8},format.date(rows[0].at,true)),make('text',{x:end,y:height-8,'text-anchor':'end'},format.date(rows.at(-1).at,true)));edge=left+room*1.5;
   for(let i=1;i<rows.length-1;i++)if(xs[i]>edge&&xs[i]<end-room*1.5){svg.append(make('text',{x:xs[i],y:height-8,'text-anchor':'middle'},format.date(rows[i].at,true)));edge=xs[i]+room}}
  const cross=make('line',{class:'fuel-cross',y1:up,y2:up+h,visibility:'hidden'}),marks=[];
  if(bars){const size=Math.min(24,Math.max(3,band-4));rows.forEach((x,i)=>{const tall=up+h-y(x.value),r=Math.min(4,size/2,tall),a=xs[i]-size/2,b=a+size,base=up+h;const bar=make('path',{class:'fuel-bar',d:tall>0?`M${a} ${base}V${y(x.value)+r}Q${a} ${y(x.value)} ${a+r} ${y(x.value)}H${b-r}Q${b} ${y(x.value)} ${b} ${y(x.value)+r}V${base}Z`:''});marks.push(bar);svg.append(bar)})}
  else{const path=rows.map((x,i)=>(i?'L':'M')+xs[i].toFixed(1)+' '+y(x.value).toFixed(1)).join('');
   svg.append(make('path',{class:'fuel-area',d:path+`L${xs.at(-1)} ${up+h}L${xs[0]} ${up+h}Z`}),cross,make('path',{class:'fuel-line',d:path}));
   const dot=make('circle',{class:'fuel-dot',r:4.5,cx:xs.at(-1),cy:y(values.at(-1))});marks.push(dot);svg.append(dot)}
  show=i=>{
   current=i;const on=i>=0;tip.hidden=!on;
   if(bars)marks.forEach((m,k)=>m.classList.toggle('is-off',on&&k!==i));
   else{const k=on?i:rows.length-1;marks[0].setAttribute('cx',xs[k]);marks[0].setAttribute('cy',y(values[k]));cross.setAttribute('visibility',on?'visible':'hidden');if(on){cross.setAttribute('x1',xs[i]);cross.setAttribute('x2',xs[i])}}
   if(!on)return;tipValue.textContent=format.value(values[i]);tipDate.textContent=format.date(rows[i].at);
   const wide=tip.offsetWidth;tip.style.left=Math.max(0,Math.min(width-wide,xs[i]-wide/2))+'px';
  };
  if(current>=0)show(current);
 };
 const near=e=>{const x=(e.clientX-svg.getBoundingClientRect().left);let best=0;for(let i=1;i<xs.length;i++)if(Math.abs(xs[i]-x)<Math.abs(xs[best]-x))best=i;show(best)};
 svg.addEventListener('pointermove',near);svg.addEventListener('pointerdown',near);svg.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')show(-1)});svg.addEventListener('blur',()=>show(-1));
 svg.addEventListener('keydown',e=>{const next={ArrowLeft:current<0?rows.length-1:current-1,ArrowRight:current<0?0:current+1,Home:0,End:rows.length-1}[e.key];if(e.key==='Escape'){show(-1);return}if(next===undefined)return;e.preventDefault();e.stopPropagation();show(Math.max(0,Math.min(rows.length-1,next)));live.textContent=tipDate.textContent+': '+tipValue.textContent});
 box.append(svg,tip,live);draw(320);
 const Observer=doc.defaultView?.ResizeObserver;
 if(Observer)new Observer(([entry])=>{const width=Math.floor(entry.contentRect.width);if(width>=160)draw(width)}).observe(box);
 return box;
}

export function fuelTable(p,t,vehicle,metric,{rows=fuelSeries(vehicle,metric,p.data.today),label=fuelLabels(t)[metric],format=fuelFormat(p,vehicle,metric),axis=metric==='cost'?t('Monat','Month'):t('Datum','Date')}={}){
 const doc=p.ownerDocument,details=doc.createElement('details');details.className='fuel-table';
 const summary=doc.createElement('summary');summary.textContent=t('Werte als Tabelle','Values as a Table');const table=doc.createElement('table'),head=table.createTHead().insertRow(),body=table.createTBody();
 for(const text of [axis,label]){const th=doc.createElement('th');th.scope='col';th.textContent=text;head.append(th)}
 for(const x of [...rows].reverse()){const tr=body.insertRow();tr.insertCell().textContent=format.date(x.at);tr.insertCell().textContent=format.value(x.value)}
 details.append(summary,table);return details;
}

export const FUEL_CHART_CSS=String.raw`
:host .fuel-chart .sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
:host .fuel-chart{position:relative;min-width:0;width:100%}
:host .fuel-chart svg{display:block;max-width:100%;touch-action:pan-y;border-radius:8px}
:host .fuel-chart svg:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
:host .fuel-chart text{fill:var(--muted);font-size:12px;font-variant-numeric:tabular-nums}
:host .fuel-grid{stroke:var(--line);stroke-width:1}
:host .fuel-cross{stroke:var(--muted);stroke-width:1}
:host .fuel-line{fill:none;stroke:var(--accent);stroke-width:2;stroke-linejoin:round;stroke-linecap:round}
:host .fuel-area{fill:var(--accent);opacity:.1}
:host .fuel-dot{fill:var(--accent);stroke:var(--surface);stroke-width:2}
:host .fuel-bar{fill:var(--accent)}:host .fuel-bar.is-off{opacity:.45}
:host .fuel-chart-tip{position:absolute;top:0;display:grid;gap:2px;padding:6px 10px;border:1px solid var(--line);border-radius:10px;background:var(--surface);color:var(--ink);box-shadow:0 4px 14px rgba(0,0,0,.14);pointer-events:none;white-space:nowrap}
:host .fuel-chart-tip[hidden]{display:none}
:host .fuel-chart-tip strong{font-size:14px}:host .fuel-chart-tip small{font-size:12px;color:var(--muted)}
:host main .fuel-history{display:grid;gap:12px}:host main .fuel-history>*:not(#x#y){margin-block:0}
:host main .fuel-history .fuel-total{margin:0;display:flex;flex-wrap:wrap;gap:4px 10px;align-items:baseline}
:host main .fuel-history .fuel-total strong{font-size:22px;color:var(--ink)}:host main .fuel-history .fuel-total small{color:var(--muted)}
:host main .fuel-table summary{min-height:44px;display:flex;align-items:center;cursor:pointer;font-weight:600}
:host main .fuel-table table{width:100%;border-collapse:collapse;font-size:14px}
:host main .fuel-table th,:host main .fuel-table td{padding:8px 0;border-top:1px solid var(--line);text-align:start}
:host main .fuel-table th:last-child,:host main .fuel-table td:last-child{text-align:end;font-variant-numeric:tabular-nums}
`;
