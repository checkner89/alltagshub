// Where the trip goes: a small map, the way there in the map app of your choice, and looking up an address.
// The pictures come through Home Assistant itself (its own map service since 2026.12), so no device asks a map service.
import {el,button} from './wall-widgets.js?v=0.93.0-beta.2';
import {label,own} from './flat-cards.js?v=0.93.0-beta.2';
import {uiLanguage} from './i18n.js?v=0.93.0-beta.2';
import {distance,distanceUnit} from './units.js?v=0.93.0-beta.2';

const SIZE=256,MIN=3,MAX=18,START=15;
const PIN='<svg viewBox="0 0 32 42" aria-hidden="true"><path d="M16 1C7.7 1 1 7.6 1 15.8 1 27 16 41 16 41s15-14 15-25.2C31 7.6 24.3 1 16 1Z"/><circle cx="16" cy="15.5" r="5.6"/></svg>';
const ARROW='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 3.5 3.8 10.4l7 2.8 2.8 7Z"/></svg>';
/** "51.4818, 8.1324" typed or pasted instead of an address. */
export function coordinates(text){
 const m=/^\s*(-?\d{1,2}(?:\.\d+)?)\s*[,;\s]\s*(-?\d{1,3}(?:\.\d+)?)\s*$/.exec(String(text||''));if(!m||!/\./.test(m[0]))return null;const lat=Number(m[1]),lon=Number(m[2]);return Math.abs(lat)<=85&&Math.abs(lon)<=180?[lat,lon]:null;
}
/** Position of a place in the picture of the whole world at this zoom, in pixels. */
export function worldPixel([lat,lon],z){const n=SIZE*2**z,s=Math.sin(lat*Math.PI/180);return [(lon+180)/360*n,(.5-Math.log((1+s)/(1-s))/(4*Math.PI))*n]}
/** As the crow flies, in km. Worked out on the device. */
export function airline([a,b],[c,d]){const r=Math.PI/180,x=Math.sin((c-a)*r/2)**2+Math.cos(a*r)*Math.cos(c*r)*Math.sin((d-b)*r/2)**2;return 12742*Math.asin(Math.sqrt(x))}
const homeSpot=p=>{const c=p.hass?.config,ok=Number.isFinite(c?.latitude)&&Number.isFinite(c?.longitude)&&(c.latitude||c.longitude);return ok?[c.latitude,c.longitude]:null};
export function awayText(p,t,geo){const home=homeSpot(p);if(!geo||!home)return '';const km=airline(home,geo);if(km<3)return '';const n=distance(km);return t('Luftlinie von zu Hause: ','As the crow flies from home: ')+(n<100?Math.round(n):Math.round(n/10)*10)+' '+distanceUnit()}

// ---- the way there ------------------------------------------------------------------------------------------------------------
/** A street says more to a map app than two numbers. Without a house number the pin is the exact one. */
const goal=x=>x.geo&&!/\d/.test(coordinates(x.address)?'':x.address||'')?x.geo.join(','):x.address||x.place||'';
export function routes(p,t,x,{home=false}={}){
 const spot=home?homeSpot(p)?.join(','):goal(x);if(!spot)return [];const q=encodeURIComponent(spot),google={car:'driving',train:'transit',bike:'bicycling'}[x.transport],apple={car:'d',train:'r'}[x.transport];
 const all=[['google','Google Maps','https://www.google.com/maps/dir/?api=1&destination='+q+(google?'&travelmode='+google:'')],['apple',t('Apple Karten','Apple Maps'),'https://maps.apple.com/?daddr='+q+(apple?'&dirflg='+apple:'')]];
 if(/iPhone|iPad|Macintosh/.test(p.ownerDocument.defaultView.navigator.userAgent))all.reverse();
 if(!['train','plane'].includes(x.transport))all.push(['waze','Waze','https://waze.com/ul?'+(home||x.geo&&spot===x.geo.join(',')?'ll=':'q=')+q+'&navigate=yes']);return all;
}
const APP='alltagshub:map-app:v1';
const chosen=()=>{try{return globalThis.localStorage?.getItem(APP)||''}catch{return ''}},choose=id=>{try{globalThis.localStorage?.setItem(APP,id)}catch{}};
/** The map app of this device first. */
export const byChoice=ways=>{const id=chosen();return [...ways.filter(w=>w[0]===id),...ways.filter(w=>w[0]!==id)]};
/** One button for the way, the other apps behind it. Whoever takes another one gets that one first from then on. */
export function routeBox(p,t,ways){
 const [first,...rest]=byChoice(ways);if(!first)return null;const g=el(p,'div',null,'trip-routes');g.setAttribute('role','group');label(g,t('Route starten','Start the Route'));g.append(routeLink(p,first,t,'is-main'));
 if(rest.length){const box=el(p,'details',null,'row-more look-pick trip-maps'),list=el(p,'div',null,'row-more-list');box.append(el(p,'summary',t('Andere Karten-App','Another Map App')),list);for(const w of rest){const a=routeLink(p,w,t);a.className='';a.addEventListener('click',()=>{choose(w[0]);p.ownerDocument.defaultView.setTimeout(()=>{if(p.isConnected&&!p.activeDialog)p.render()},0)});list.append(a)}g.append(box)}
 return g;
}
/** Home, every place in order, and home again. */
export function wholeRoute(p,places,transport){
 const home=homeSpot(p)?.join(','),all=places.map(goal);if(!home||all.some(x=>!x)||all.length>9)return '';const mode={car:'driving',train:'',bike:'bicycling'}[transport];
 return 'https://www.google.com/maps/dir/?api=1&origin='+encodeURIComponent(home)+'&destination='+encodeURIComponent(home)+'&waypoints='+encodeURIComponent(all.join('|'))+(mode?'&travelmode='+mode:'');
}
export function openLink(p,url){const a=el(p,'a');a.href=url;a.target='_blank';a.rel='noopener noreferrer';p.shadowRoot.append(a);a.click();a.remove()}
export function routeLink(p,[id,name,url],t,cls=''){const a=el(p,'a',null,'trip-route '+cls);a.innerHTML=ARROW;a.append(el(p,'span',name));a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.dataset.route=id;label(a,t('Route: ','Route: ')+name);return a}

// ---- the places of a trip --------------------------------------------------------------------------------------------------------------
const STAY=['stay','place','address','geo','phone','link','booking','host','email','host_address','arrive_at','pause','checkin','checkout'];
/** Every place in the order in which they get there. What the main stay is called stands on the trip itself. */
export const stationsOf=x=>(x.stations||[{id:'main',stop:false,start:x.start,end:x.end,nights:x.nights}]).map(y=>y.stop?y:{...y,...Object.fromEntries(STAY.map(k=>[k,x[k]]))});
export const legsOf=x=>x.legs||[{id:'main',day:x.start,from:null,to:'main'},{id:'back',day:x.end,from:'main',to:null}];
/** The way they take next, with the map apps for it. */
export function nextLeg(p,t,x){const leg=legsOf(x).find(y=>y.day>=p.data.today),to=leg&&stationsOf(x).find(y=>y.id===leg.to);return leg?{leg,ways:to?routes(p,t,{...to,transport:x.transport}):routes(p,t,x,{home:true})}:null}

// ---- looking up an address ------------------------------------------------------------------------------------------------------
export async function findPlace(p,words){const spot=coordinates(words);if(spot)return [{name:'',address:words.trim(),geo:spot}];return (await p.request('home',{action:'place_find',words,lang:String(uiLanguage(p.hass)||'en').slice(0,2)}))?.places||[]}

// ---- the picture ----------------------------------------------------------------------------------------------------------------
const pass={token:'',at:0,none:false,run:null};
function ticket(p,again=false){
 if(!again&&pass.token&&Date.now()-pass.at<15e5)return Promise.resolve(pass.token);
 return pass.run||=Promise.resolve().then(()=>p.hass.callWS({type:'map_tiles/access_token'})).then(x=>{pass.token=x?.token||'';pass.at=Date.now();pass.none=!pass.token;return pass.token},()=>{Object.assign(pass,{token:'',at:Date.now(),none:true});return ''}).finally(()=>{pass.run=null});
}
/** view: {zoom,x,y} of the page, so that the picture stays where it is when the page is drawn again. */
export function mapView(p,t,geo,name,view){
 const box=el(p,'div',null,'trip-map'),layer=el(p,'div',null,'trip-tiles'),pin=el(p,'span',null,'trip-pin'),key=geo.join();if(view.key!==key)Object.assign(view,{key,zoom:START,x:0,y:0});
 layer.setAttribute('role','img');label(layer,t('Karte: ','Map: ')+name);own(layer);pin.innerHTML=PIN;box.append(layer,pin);
 const none=()=>{box.classList.add('is-none');layer.replaceChildren();box.querySelector('.trip-zoom')?.remove();box.querySelector('.trip-credit')?.remove();if(!box.querySelector('p'))box.append(el(p,'p',t('Kartenbilder gibt es ab Home Assistant 2026.12. Die Route geht trotzdem.','Map pictures need Home Assistant 2026.12 or later. The route works anyway.')))};
 let tries=0;
 const paint=token=>{
  const w=box.clientWidth,h=box.clientHeight;if(!w||!h||!token)return;const z=view.zoom,[cx,cy]=worldPixel(geo,z),left=cx+view.x-w/2,top=cy+view.y-h/2,n=2**z,old=new Map([...layer.children].map(i=>[i.dataset.tile,i])),keep=new Set();
  for(let y=Math.floor(top/SIZE);y<=Math.floor((top+h)/SIZE);y++)for(let x=Math.floor(left/SIZE);x<=Math.floor((left+w)/SIZE);x++){
   if(y<0||y>=n)continue;const id=z+'/'+((x%n)+n)%n+'/'+y+'@'+x;keep.add(id);let i=old.get(id);
   if(!i){i=el(p,'img');i.alt='';i.draggable=false;i.decoding='async';i.dataset.tile=id;i.addEventListener('error',()=>{i.remove();if(tries++<2)ticket(p,true).then(paint)});i.src='/api/map_tiles/raster/'+id.split('@')[0]+'.png?token='+encodeURIComponent(token);layer.append(i)}
   i.style.transform='translate('+Math.round(x*SIZE-left)+'px,'+Math.round(y*SIZE-top)+'px)';
  }
  for(const [id,i] of old)if(!keep.has(id))i.remove();pin.style.transform='translate('+Math.round(w/2-view.x)+'px,'+Math.round(h/2-view.y)+'px)';minus.disabled=z<=MIN;plus.disabled=z>=MAX;
 };
 const zoom=by=>{const z=Math.min(MAX,Math.max(MIN,view.zoom+by)),f=2**(z-view.zoom);view.zoom=z;view.x*=f;view.y*=f;ticket(p).then(paint)};
 const tools=el(p,'div',null,'trip-zoom'),plus=button(p,'+',()=>zoom(1)),minus=button(p,'−',()=>zoom(-1)),credit=el(p,'a','© OpenStreetMap','trip-credit');label(plus,t('Näher heran','Zoom In'));label(minus,t('Weiter weg','Zoom Out'));tools.append(plus,minus);
 credit.href='https://www.openstreetmap.org/copyright';credit.target='_blank';credit.rel='noopener noreferrer';box.append(tools,credit);
 // A finger scrolls the page as everywhere else. With a mouse the picture can be moved.
 let from=null;layer.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'||e.button)return;from=[e.clientX+view.x,e.clientY+view.y];layer.setPointerCapture?.(e.pointerId)});
 layer.addEventListener('pointermove',e=>{if(!from)return;view.x=from[0]-e.clientX;view.y=from[1]-e.clientY;paint(pass.token)});for(const type of ['pointerup','pointercancel'])layer.addEventListener(type,()=>{from=null});
 if(pass.none){none();if(Date.now()-pass.at>6e4)ticket(p).then(x=>{if(x)p.render()})}
 const Watch=p.ownerDocument.defaultView.ResizeObserver,seen=new Watch(()=>{if(pass.none)none();else ticket(p).then(x=>x?paint(x):none())});seen.observe(box);return box;
}
