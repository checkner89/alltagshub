import {setCurrency,currencyFor} from './money.js?v=0.91.0-beta.15';
import {setUnits,unitsFor} from './units.js?v=0.91.0-beta.15';
import {measureViewport} from './mobile-ui.js?v=0.91.0-beta.15';
import {wallStands,redrawWall} from './wall-ui.js?v=0.91.0-beta.15';
import {holdScroll} from './page-studio.js?v=0.91.0-beta.15';
import {resetScroll,drawnNow} from './design-system.js?v=0.91.0-beta.15';
import {holdForm,holdFocus} from './form-place.js?v=0.91.0-beta.15';
import {keepRows} from './shopping-tick.js?v=0.91.0-beta.15';
import {scrollHints} from './scroll-hint.js?v=0.91.0-beta.15';
import {noteRedraw} from './device-ui.js?v=0.91.0-beta.15';
// Installed last, so it surrounds every other render step. It keeps one redraw cheap:
// sizes are measured once before anything changes, and a standing wall display is drawn on its own.
// Full redraws are timed on this device only, at most once every ten seconds, for the automatic calm mode.
export function installRenderPass(Panel,locale){
 const render=Panel.prototype.render;
 let timed=0;
 Panel.prototype.render=function(...args){
  if(this.renderPass)return render.apply(this,args);
  drawnNow(this);
  setUnits(unitsFor(this.data?.preferences?.units,this.hass?.config));
  setCurrency(currencyFor(this.data?.preferences?.currency,this.hass?.config?.currency));
  if(wallStands(this)&&redrawWall(this,locale))return;
  const win=this.ownerDocument?.defaultView,now=()=>win.performance.now();
  const time=this.isConnected&&this.data&&!this.ownerDocument.hidden&&win?.requestAnimationFrame&&win.performance&&(!timed||now()-timed>10000);
  // Same page, same part of it: it stays where it is. Another part of the page opens at its top.
  // Safari goes to the top while the new page is still empty, other browsers only when it ends up shorter.
  const place=this.pagePlace||'',tab=this.tab,route=this._renderedRoute,back=this.isConnected?holdScroll(this):null,form=this.isConnected?holdForm(this):null,focus=this.isConnected?holdFocus(this):null;
  keepRows(this);
  const start=time?now():0;if(time)timed=start||1;
  // Before the very first page there is no design yet and the empty element has no size of its own.
  const bare=this.isConnected&&!this.clientWidth&&!this.shadowRoot?.firstElementChild&&!this.style.display;
  if(bare)this.style.display='block';
  this.renderPass=this.isConnected&&this.clientWidth>0?{width:this.getBoundingClientRect().width,geometry:measureViewport(this)}:{};
  if(bare)this.style.display='';
  try{return render.apply(this,args)}
  finally{
   this.renderPass=null;
   if(back&&this.tab===tab&&!this.activeDialog){if((this.pagePlace||'')===place){if(place||this._renderedRoute===route)back()}else if(this.pagePlace)resetScroll(this)}
   form?.();focus?.();scrollHints(this);
   if(time)win.requestAnimationFrame(()=>win.setTimeout(()=>{if(this.isConnected&&!this.ownerDocument.hidden)noteRedraw(this,now()-start)}));
  }
 };
}
